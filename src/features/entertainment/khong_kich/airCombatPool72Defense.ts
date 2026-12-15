import { getEffectiveAircraftStats } from "./airCombatAircraft";
import { AIR_COMBAT_WORLD, GAMEPLAY_SAFE_RECT } from "./airCombatConfig";
import { createAbsorbShield, observeExpansionResource } from "./airCombatExpansion";
import {
    aircraftVsAircraft, circleVsAircraft, clampHitboxToGameplayRect, createHitResult,
    getEnemyHitbox, getPlayerHitbox, segmentVsAircraft, type AircraftHitbox,
} from "./airCombatHitboxes";
import { pool72Has, pool72RawRow, type Pool72IO } from "./airCombatPool72Common";
import { getHealingReceivedMultiplier } from "./airCombatRecovery";
import type { CombatWorld, EnemyEntity, ProjectileEntity } from "./airCombatRuntime";
import { recordCoreMetric } from "./airCombatTelemetry";
import type { AircraftCombatState } from "./airCombatTypes";
import { isElite } from "./airCombatWaves";

// The short axis is fixed in gameplay units, independently of screen aspect ratio.
const PROTECTION = AIR_COMBAT_WORLD.width * .12;
const CLEAR_RADIUS = AIR_COMBAT_WORLD.width * .14;
export const POOL_FIELD_RADIUS = AIR_COMBAT_WORLD.width * .18;
const SEISMIC_RADIUS = AIR_COMBAT_WORLD.width * .25;
const distance2 = (x: number, y: number, p: { x: number; y: number }) =>
    (p.x - x) ** 2 + (p.y - y) ** 2;
const proc = (io: Pool72IO, row: number) =>
    recordCoreMetric(io.world.aircraft, pool72RawRow(row), "procs", 1);

// A projectile entity is pooled: matching the object alone would freeze, repel
// or destroy a new bullet whenever a slot was reused.
const frozen = new WeakMap<ProjectileEntity, { id: number; until: number }>();
const repelled = new WeakMap<ProjectileEntity, number>();
interface VoidField {
    x: number; y: number; radius: number; until: number;
    bullets: Map<ProjectileEntity, number>;
}
const fields = new WeakMap<CombatWorld, VoidField>();
const trapped = new WeakMap<ProjectileEntity, VoidField>();
const narrowed = new WeakMap<CombatWorld, AircraftHitbox>();
const drainWindows = new WeakMap<AircraftCombatState, { at: number; amount: number }[]>();

export function poolOrdinaryBullet(p: ProjectileEntity): boolean {
    return p.owner === "enemy" && p.allegiance !== "friendly_hacked" && p.allegiance !== "player"
        && p.projectileKind === "bullet" && !p.playerContact && p.lifetime > 0 && p.rawDamage > 0
        && (!p.delivery || p.delivery === "direct_projectile") && p.capturable !== false
        && !p.majorBossAttack && p.sourceEnemyType !== "boss" && !p.bigBang && !p.skillId
        && !p.homing && !p.payload && !p.magnetic && !p.mirageOrbit && !p.stormbreakerSplit
        && p.hiveSplitAt === undefined && p.attackTag !== "rail" && p.attackTag !== "elite_execution";
}

export function poolBulletFrozen(world: CombatWorld, p: ProjectileEntity): boolean {
    const tag = frozen.get(p);
    return !!tag && tag.id === p.id && tag.until > world.elapsed;
}

export function poolVoidField(world: CombatWorld): Readonly<VoidField> | undefined {
    return fields.get(world);
}

/** Scale only motion for a magnetic field. A frozen or captured bullet keeps its
 * velocity; the world suspends its normal update while the scale is zero. */
export function poolBulletTimeScale(world: CombatWorld, p: ProjectileEntity): number {
    if (p.owner !== "enemy") return 1;
    if (poolBulletFrozen(world, p) || trapped.get(p)?.bullets.get(p) === p.id) return 0;
    return pool72Has(world, 44) && poolOrdinaryBullet(p)
        && distance2(world.playerX, world.playerY, p) <= POOL_FIELD_RADIUS ** 2 ? .65 : 1;
}

function transformHull(h: AircraftHitbox, scale: number, x = h.x): AircraftHitbox {
    return {
        x, y: h.y, radius: h.radius * scale,
        shapes: h.shapes.map(s => ({
            ...s, ax: x + (s.ax - h.x) * scale, ay: h.y + (s.ay - h.y) * scale,
            bx: x + (s.bx - h.x) * scale, by: h.y + (s.by - h.y) * scale, r: s.r * scale,
        })),
    };
}

/** Shrink the actual capsule geometry for ordinary shots, never the shared
 * hull used by body contacts, area hazards, movement and the renderer. */
export function poolBulletHitbox(world: CombatWorld, p: ProjectileEntity): AircraftHitbox {
    const hull = getPlayerHitbox(world);
    if (!pool72Has(world, 19) || !poolOrdinaryBullet(p)) return hull;
    let scaled = narrowed.get(world);
    if (!scaled || scaled.x !== hull.x || scaled.y !== hull.y || scaled.radius !== hull.radius * .8) {
        scaled = transformHull(hull, .8);
        narrowed.set(world, scaled);
    }
    return scaled;
}

function nearbyShots(world: CombatWorld, x: number, y: number, radius: number): ProjectileEntity[] {
    return world.projectiles.filter(p => poolOrdinaryBullet(p) && distance2(x, y, p) <= radius ** 2)
        .sort((a, b) => distance2(x, y, a) - distance2(x, y, b) || a.id - b.id);
}

function clearShots(io: Pool72IO, row: number, x: number, y: number, radius: number, count: number): number {
    let removed = 0;
    for (const p of nearbyShots(io.world, x, y, radius)) {
        if (io.removeProjectile(p, row) && ++removed >= count) break;
    }
    return removed;
}

export function poolPickupRange(state: AircraftCombatState, normalRange: number): number {
    return state.selectedCores.includes("core_320") ? normalRange * 2 : normalRange;
}

/** Called before applying a life orb, not on general spells or passive healing.
 * The amount already includes healing modifiers: do not amplify it a second
 * time as a shield, or let bonuses raise the converted shield above the cap. */
export function poolDefensePickup(world: CombatWorld, rawHeal: number): void {
    const state = world.aircraft;
    if (!pool72Has(world, 47) || state.currentHp <= 0 || state.duel?.healingBlocked || rawHeal <= 0) return;
    const max = getEffectiveAircraftStats(state).maxHp;
    if (state.currentHp < max) return;
    const surplus = Math.min(max * .10, rawHeal * getHealingReceivedMultiplier(state, max));
    if (surplus <= 0) return;
    const shield = createAbsorbShield(state, "pool47", 0, 5);
    shield.amount = shield.capacity = surplus;
    shield.coreRow = pool72RawRow(47);
    recordCoreMetric(state, shield.coreRow, "shieldCreated", shield.amount);
    recordCoreMetric(state, shield.coreRow, "procs", 1);
    world.visualEvents.push({ kind: "pool_core", poolFx: "shield", x: world.playerX, y: world.playerY,
        size: 36, at: world.elapsed, id: world.nextVisualId++ });
    if (world.visualEvents.length > 96) world.visualEvents.shift();
}

/** Single receipt point for direct healing and regen. Rewind and revival set
 * HP directly and intentionally never contribute to this accumulator. */
export function poolDefenseHealing(state: AircraftCombatState, healing: number, effective: number): void {
    if (healing <= 0 || !state.selectedCores.includes("core_370")) return;
    const stacks = state.coreState.stacks;
    stacks.pool70 = (stacks.pool70 ?? 0) + effective + .5 * Math.max(0, healing - effective);
}

/** Caller supplies actual enemy HP removed, excluding shields, overkill and
 * secondary damage. A sliding window prevents a double payout at second edges. */
export function poolDefenseLeech(io: Pool72IO, hpLoss: number): void {
    const { world, stats, now } = io, state = world.aircraft;
    if (!io.has(42) || hpLoss <= 0 || state.currentHp <= 0 || state.duel?.healingBlocked) return;
    let receipts = drainWindows.get(state);
    if (!receipts) drainWindows.set(state, receipts = []);
    while (receipts.length && receipts[0].at <= now - 1) receipts.shift();
    const room = stats.maxHp * .015 - receipts.reduce((sum, r) => sum + r.amount, 0);
    const boost = Math.max(1, getHealingReceivedMultiplier(state, stats.maxHp));
    const raw = Math.min(hpLoss * .06, room / boost);
    if (raw <= 0) return;
    const last = receipts[receipts.length - 1];
    if (last?.at === now) last.amount += raw * boost;
    else receipts.push({ at: now, amount: raw * boost });
    io.heal(raw, 42);
}

function rescue(io: Pool72IO): void {
    const { world, now, stats } = io, s = world.aircraft, t = s.coreState.timers;
    if (s.currentHp <= 0 || s.currentHp >= stats.maxHp * .30 || (t.pool43 ?? 0) > now) return;
    t.pool43 = now + 60;
    io.heal(stats.maxHp * .16, 43);
    io.shield("pool43", stats.maxHp * .10, 4, 43);
    io.emit("shield", world.playerX, world.playerY, 38);
    proc(io, 43);
}

export function poolDefenseAcquire(io: Pool72IO): void {
    const stacks = io.world.aircraft.coreState.stacks;
    if (io.has(43) && !stacks.pool43Acquired) {
        stacks.pool43Acquired = 1;
        rescue(io);
    }
}

/** The threshold is evaluated on the hit that would land without the cushion,
 * after other damage multipliers but before depleting ordinary shields. */
export function poolDefenseBeforeIncoming(io: Pool72IO, damage: number): number {
    const { world, stats, now } = io, s = world.aircraft, t = s.coreState.timers;
    if (damage <= 0) return 0;
    if (io.has(38)) {
        recordCoreMetric(s, pool72RawRow(38), "prevented", damage * .18);
        damage *= .82;
    }
    if (io.has(13) && (t.pool13 ?? 0) <= now && damage > stats.maxHp * .08) {
        t.pool13 = now + 9;
        damage *= .5;
        recordCoreMetric(s, pool72RawRow(13), "prevented", damage);
        proc(io, 13);
        io.emit("shield", world.playerX, world.playerY, 34);
    }
    return damage;
}

/** Resource protection is neither shield damage nor skill spending. */
export function poolDefenseAfterShields(io: Pool72IO, damage: number): number {
    const { world, stats } = io, s = world.aircraft;
    if (!io.has(64) || damage <= 0 || stats.maxResource <= 0) return damage;
    const floor = stats.maxResource * .2, rate = 2 * stats.maxResource / stats.maxHp;
    const prevented = Math.min(damage * .35, (s.currentResource - floor) / rate);
    if (prevented <= 0) return damage;
    s.currentResource = Math.max(floor, s.currentResource - prevented * rate);
    observeExpansionResource(s, stats.maxResource);
    recordCoreMetric(s, pool72RawRow(64), "prevented", prevented);
    recordCoreMetric(s, pool72RawRow(64), "extraResource", prevented * rate);
    io.emit("resource", world.playerX, world.playerY, 26);
    return damage - prevented;
}

export function poolDefenseInvulnerable(world: CombatWorld): boolean {
    const c = world.aircraft.coreState;
    return (c.timers.poolInvulnerable ?? 0) > c.time;
}

function protect(io: Pool72IO, duration: number): void {
    const { world, now } = io, t = world.aircraft.coreState.timers;
    t.poolInvulnerable = Math.max(t.poolInvulnerable ?? 0, now + duration);
    world.playerInvulnerability = Math.max(world.playerInvulnerability, duration);
}

/** Run after taking the hit, including fully absorbed hits, before registering
 * death. A lethal hit cannot also grant the non-lethal escape or rescue. */
export function poolDefenseAfterIncoming(io: Pool72IO, hpLoss: number, absorbed: number, largeShieldBroken = false): void {
    if (hpLoss <= 0 && absorbed <= 0) return;
    const { world, stats, now } = io, s = world.aircraft, c = s.coreState, t = c.timers;
    const x = world.playerX, y = world.playerY;
    if (hpLoss > 0) {
        if (io.has(12)) c.stacks.pool12 = 0;
        if (io.has(13) && (t.pool13 ?? 0) > now) t.pool13 = now + 9;
    }
    if (s.currentHp <= 0) {
        if (io.has(63) && !c.consumed.has("core_363")) {
            c.consumed.add("core_363");
            s.currentHp = stats.maxHp * .35;
            protect(io, 2);
            clearShots(io, 63, x, y, POOL_FIELD_RADIUS, Infinity);
            io.emit("phoenix", x, y, POOL_FIELD_RADIUS);
            proc(io, 63);
        } else {
            const field = fields.get(world);
            if (field) releaseVoid(world, field);
        }
        return;
    }
    if (io.has(73) && (t.pool73 ?? 0) <= now) t.pool73Charge = now + 5;
    if (absorbed > 0 && io.has(40) && (t.pool40 ?? 0) <= now) {
        t.pool40Charge = now + 4;
        t.pool40 = now + 5;
        io.emit("resource", x, y, 24);
    }
    if (largeShieldBroken && io.has(65) && (t.pool65 ?? 0) <= now) {
        t.pool65 = now + 24;
        t.pool65Active = now + 6;
        io.shield("pool65", stats.maxHp * .28, 6, 65);
        io.emit("titan", x, y, 48);
        proc(io, 65);
    }
    if (hpLoss <= 0) return;
    if (io.has(14) && (t.pool14 ?? 0) <= now) {
        t.pool14 = now + 7;
        c.stacks.pool14Remaining = 2;
        c.stacks.pool14Rate = Math.min(hpLoss * .35, stats.maxHp * .07) / 2;
        proc(io, 14);
    }
    if (io.has(41) && (t.pool41 ?? 0) <= now) {
        t.pool41 = now + 10;
        protect(io, .6);
        clearShots(io, 41, x, y, Infinity, 8);
        io.emit("ring", x, y, POOL_FIELD_RADIUS);
        proc(io, 41);
    }
    if (io.has(43) && s.currentHp + hpLoss >= stats.maxHp * .30) rescue(io);
}

export function poolDefenseBasicMultiplier(world: CombatWorld): number {
    const c = world.aircraft.coreState;
    return pool72Has(world, 65) && (c.timers.pool65Active ?? 0) > c.time ? .85 : 1;
}

export function poolDefenseDischarge(io: Pool72IO): number {
    const t = io.world.aircraft.coreState.timers;
    if (!io.has(40) || (t.pool40Charge ?? 0) <= io.now) return 0;
    t.pool40Charge = 0;
    proc(io, 40);
    return io.stats.firepower * 2;
}

export function poolDefenseKill(io: Pool72IO, enemy: EnemyEntity): void {
    const { world, now, stats } = io, c = world.aircraft.coreState;
    if (world.aircraft.currentHp <= 0) return;
    if (io.has(15)) {
        c.stacks.pool15 = (c.stacks.pool15 ?? 0) + 1;
        if (c.stacks.pool15 >= 5) {
            c.stacks.pool15 -= 5;
            io.heal(stats.maxHp * .05, 15);
            proc(io, 15);
        }
    }
    if (io.has(45) && (c.timers.pool45 ?? 0) <= now
        && clearShots(io, 45, enemy.x, enemy.y, CLEAR_RADIUS, 5)) {
        c.timers.pool45 = now + 3;
        io.emit("ring", enemy.x, enemy.y, CLEAR_RADIUS);
        proc(io, 45);
    }
}

/** Non-ultimate casts only. Repulsion redirects the original projectile and
 * never calls the removal or counter-star path. */
export function poolDefenseSkill(io: Pool72IO, resourceSpent = 0): void {
    const { world, stats, now } = io, t = world.aircraft.coreState.timers;
    const x = world.playerX, y = world.playerY;
    if (io.has(36) && resourceSpent > 0 && (t.pool36 ?? 0) <= now) {
        t.pool36 = now + 6;
        io.shield("pool36", stats.maxHp * .09, 4, 36);
        io.emit("shield", x, y, 34);
        proc(io, 36);
    }
    if (io.has(46) && (t.pool46 ?? 0) <= now) {
        t.pool46 = now + 6;
        let moved = 0;
        for (const p of nearbyShots(world, x, y, PROTECTION)) {
            const dx = p.x - x, dy = p.y - y;
            if (repelled.get(p) === p.id || poolBulletTimeScale(world, p) === 0 ||
                dx * p.vx + dy * p.vy >= 0) continue;
            const ratio = Math.hypot(p.vx, p.vy) / Math.hypot(dx, dy);
            p.vx = dx * ratio;
            p.vy = dy * ratio;
            p.heading = Math.atan2(p.vy, p.vx);
            p.corridorEdge = p.corridorSide = undefined;
            repelled.set(p, p.id);
            if (++moved === 6) break;
        }
        recordCoreMetric(world.aircraft, pool72RawRow(46), "targets", moved);
        io.emit("ring", x, y, PROTECTION);
        proc(io, 46);
    }
    if (io.has(73) && (t.pool73Charge ?? 0) > now && (t.pool73 ?? 0) <= now) {
        t.pool73Charge = 0;
        t.pool73 = now + 7;
        const raw = Math.max(4 * stats.armor, 1.5 * stats.firepower);
        const targets = io.targets().filter(e => circleVsAircraft(x, y, SEISMIC_RADIUS, getEnemyHitbox(e)))
            .sort((a, b) => distance2(x, y, a) - distance2(x, y, b) || a.id - b.id);
        io.emit("seismic", x, y, SEISMIC_RADIUS);
        proc(io, 73);
        for (const enemy of targets.slice(0, 5)) io.damage(enemy, raw, 73);
    }
}

/** Called once the swipe has reached its clamped endpoint. Do not sweep the
 * player across intervening obstacles or grant damage immunity on arrival. */
export function poolDefenseWrap(io: Pool72IO, requestedX: number): boolean {
    const { world, stats, now } = io, c = world.aircraft.coreState;
    if (!io.has(68) || (c.timers.pool68 ?? 0) > now || world.waveState !== "combat"
        || world.aircraft.currentHp <= 0 || world.ended || world.destruction) return false;
    const from = world.playerX, y = world.playerY, hull = getPlayerHitbox(world);
    const left = clampHitboxToGameplayRect(GAMEPLAY_SAFE_RECT.left, y, hull).x;
    const right = clampHitboxToGameplayRect(GAMEPLAY_SAFE_RECT.right, y, hull).x;
    const crossingLeft = requestedX < left - 1e-6 && from <= left + 1e-6;
    const crossingRight = requestedX > right + 1e-6 && from >= right - 1e-6;
    if (!crossingLeft && !crossingRight) return false;
    const to = crossingLeft ? right : left, landing = transformHull(hull, 1, to);
    const targets = io.targets();
    if (right <= left || targets.some(e => aircraftVsAircraft(landing, getEnemyHitbox(e)))) return false;
    for (const p of world.projectiles) {
        if (p.owner !== "enemy" || p.allegiance === "friendly_hacked" || p.allegiance === "player"
            || p.lifetime <= 0 || p.playerContact || p.rawDamage <= 0 || poolBulletTimeScale(world, p) === 0) continue;
        const hitbox = poolBulletHitbox(world, p);
        if (circleVsAircraft(p.x - to + from, p.y, p.radius, hitbox)) return false;
    }
    world.playerX = world.stationaryAnchorX = to;
    world.stationaryAnchorY = y;
    world.moveDirectionX = crossingLeft ? -1 : 1;
    world.moveDirectionY = 0;
    c.lastMove = now;
    c.timers.pool68 = now + 10;
    io.emit("portal", from, y, 24, to, y, .42);
    proc(io, 68);
    const contact = createHitResult();
    for (const e of targets) {
        if (segmentVsAircraft(from, y, to, y, 2, getEnemyHitbox(e), contact).hit) io.damage(e, stats.firepower * 3, 68);
    }
    return true;
}

/** The skill dispatcher performs per-cast first-hit gating and starts the CD. */
export function poolDefenseVoid(io: Pool72IO, target: EnemyEntity): void {
    if (!io.has(69) || fields.has(io.world)) return;
    fields.set(io.world, {
        x: target.x, y: target.y, radius: POOL_FIELD_RADIUS, until: io.now + 2, bullets: new Map(),
    });
    io.emit("void", target.x, target.y, POOL_FIELD_RADIUS, undefined, undefined, .35);
}

function releaseVoid(world: CombatWorld, field: VoidField): void {
    fields.delete(world);
    for (const p of field.bullets.keys()) if (trapped.get(p) === field) trapped.delete(p);
}

function tickVoid(io: Pool72IO, field: VoidField, dt: number): void {
    const { world, stats, now } = io;
    const { x, y, radius, bullets } = field;
    if (!io.has(69)) { releaseVoid(world, field); return; }
    if (now >= field.until) {
        releaseVoid(world, field);
        for (const [p, id] of bullets) {
            if (p.id === id && poolOrdinaryBullet(p)) io.removeProjectile(p, 69);
        }
        io.emit("seismic", x, y, radius);
        for (const e of io.targets()) {
            if (circleVsAircraft(x, y, radius, getEnemyHitbox(e))) io.damage(e, stats.firepower * 3.6, 69);
        }
        return;
    }
    if (bullets.size < 10) {
        for (const p of nearbyShots(world, x, y, radius)) {
            if (bullets.has(p) || poolBulletTimeScale(world, p) === 0) continue;
            bullets.set(p, p.id);
            trapped.set(p, field);
            if (bullets.size >= 10) break;
        }
    }
    const bulletPull = 1 - Math.exp(-6 * dt);
    for (const [p, id] of bullets) {
        if (p.id !== id || !poolOrdinaryBullet(p) || poolBulletFrozen(world, p)) continue;
        p.x += (x - p.x) * bulletPull;
        p.y += (y - p.y) * bulletPull;
    }
    const enemyPull = 1 - Math.exp(-3 * dt);
    for (const e of io.targets()) {
        if (e.type === "boss" || isElite(e.type) || e.aircraftTarget || e.auxiliary || e.riftWait
            || distance2(x, y, e) > radius ** 2) continue;
        const dx = (x - e.x) * enemyPull;
        e.x += dx;
        e.baseX += dx;
        e.y += (y - e.y) * enemyPull;
    }
}

function intercept(io: Pool72IO, dt: number): void {
    const { world, now } = io, t = world.aircraft.coreState.timers;
    const x = world.playerX, y = world.playerY;
    if (io.has(27) && (t.pool27 ?? 0) <= now) {
        // Sweeping the same hitbox as the collision handler avoids consuming a
        // charge on a near miss. Choose the earliest contact, not nearest origin.
        let first: ProjectileEntity | undefined, earliest = Infinity;
        const result = createHitResult();
        for (const p of world.projectiles) {
            if (!poolOrdinaryBullet(p) || distance2(x, y, p) > PROTECTION ** 2) continue;
            const speed = poolBulletTimeScale(world, p);
            if (speed === 0) continue;
            const span = Math.min(.35, p.lifetime);
            segmentVsAircraft(p.x, p.y, p.x + p.vx * span * speed, p.y + p.vy * span * speed,
                p.radius, poolBulletHitbox(world, p), result);
            if (result.hit && result.t * span < earliest) {
                earliest = result.t * span;
                first = p;
            }
        }
        if (first && io.removeProjectile(first, 27)) {
            t.pool27 = now + 3;
            io.emit("target", x, y, 14, first.x, first.y, .16);
            proc(io, 27);
        }
    }
    // Pulse on a five-second cadence. Unlike the predictive turret, an empty
    // pulse is not banked to take the first single bullet that enters later.
    if (io.has(66)) {
        t.pool66 ??= now + 5 - dt;
        if (t.pool66 <= now + 1e-8) {
            t.pool66 = Math.max(t.pool66 + 5, now + 5 - dt);
            if (clearShots(io, 66, x, y, PROTECTION, 3)) proc(io, 66);
            io.emit("ring", x, y, PROTECTION);
        }
    }
    if (io.has(67) && (t.pool67 ?? 0) <= now) {
        let nearby = 0;
        for (const p of world.projectiles) {
            if (poolOrdinaryBullet(p) && distance2(x, y, p) <= POOL_FIELD_RADIUS ** 2 &&
                poolBulletTimeScale(world, p) > 0 && ++nearby === 6) break;
        }
        if (nearby < 6) return;
        t.pool67 = now + 14;
        for (const p of world.projectiles) {
            if (poolOrdinaryBullet(p) && poolBulletTimeScale(world, p) > 0 &&
                p.x >= 0 && p.x <= AIR_COMBAT_WORLD.width && p.y >= GAMEPLAY_SAFE_RECT.top && p.y <= AIR_COMBAT_WORLD.height) {
                frozen.set(p, { id: p.id, until: world.elapsed + 1.5 });
            }
        }
        io.emit("freeze", x, y, POOL_FIELD_RADIUS);
        proc(io, 67);
    }
}

export function poolDefenseTick(io: Pool72IO, dt: number): void {
    const { world, stats, now } = io, state = world.aircraft, c = state.coreState;
    const { timers: t, stacks } = c;
    if (state.currentHp <= 0 || dt <= 0 || world.ended || world.destruction) return;
    if (io.has(43) && !stacks.pool43Acquired) poolDefenseAcquire(io);
    if (io.has(14) && stacks.pool14Remaining > 0) {
        const step = Math.min(dt, stacks.pool14Remaining);
        stacks.pool14Remaining -= step;
        io.heal(stacks.pool14Rate * step, 14);
    }
    const field = fields.get(world);
    if (field) tickVoid(io, field, dt);
    if (world.waveState !== "combat") return;
    if (io.has(12)) {
        const shield = c.shields.pool12;
        if (shield && shield.amount > 0 && shield.until > now) stacks.pool12 = 0;
        else {
            stacks.pool12 = (stacks.pool12 ?? 0) + dt;
            if (stacks.pool12 >= 5 - 1e-8) {
                stacks.pool12 = 0;
                io.shield("pool12", stats.maxHp * .09, Infinity, 12);
                io.emit("shield", world.playerX, world.playerY, 34);
                proc(io, 12);
            }
        }
    }
    if (io.has(70)) {
        io.heal(stats.maxHp * .01 * dt, 70);
        const threshold = stats.maxHp * .08;
        if ((stacks.pool70 ?? 0) >= threshold && (t.pool70 ?? 0) <= now) {
            stacks.pool70 -= threshold;
            t.pool70 = now + 4;
            io.emit("ring", world.playerX, world.playerY, AIR_COMBAT_WORLD.height, undefined, undefined, .6);
            proc(io, 70);
            for (const e of io.targets()) io.damage(e, stats.firepower * 2.75, 70);
        }
    }
    if (world.projectiles.length || io.has(66)) intercept(io, dt);
}
