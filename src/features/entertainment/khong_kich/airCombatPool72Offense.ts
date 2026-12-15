import { GAMEPLAY_SAFE_RECT as FIELD } from "./airCombatConfig";
import { isSquadMother } from "./airCombatForestCatalog";
import { createHitResult, getEnemyHitbox, segmentVsAircraft } from "./airCombatHitboxes";
import { playerBasicProjectileSpeed } from "./airCombatPhantom";
import { pool72Has, pool72RawRow, type Pool72IO } from "./airCombatPool72Common";
import { poolOrdinaryBullet } from "./airCombatPool72Defense";
import type { CombatWorld, EnemyEntity, ProjectileEntity } from "./airCombatRuntime";
import { canTargetEnemy } from "./airCombatTargetability";
import { recordCoreMetric } from "./airCombatTelemetry";
import { isElite } from "./airCombatWaves";

type Point = { x: number; y: number };
type Copy = { dx: number; dy: number; vx: number; vy: number; damage: number; radius: number };
type Echo = { at: number; shots: Copy[]; beam: boolean };
type ReturnShot = Point & {
    previousX: number; previousY: number; vx: number; vy: number;
    returning: boolean; expires: number; raw: number; hits: Set<number>;
};
interface Burn { row: 9 | 29; at: number; count: number; raw: number }
interface TargetState {
    id: number;
    opened?: boolean;
    slowedUntil?: number;
    rootedUntil?: number;
    markedUntil?: number;
    armor?: { base: number; stacks: number; until: number };
    burnCount?: number;
    lastBurn?: number;
    igniteReady?: number;
    burns?: Burn[];
    mine?: { at: number; raw: number };
}
interface OffenseState {
    targets: WeakMap<EnemyEntity, TargetState>;
    pending: Set<EnemyEntity>;
    echoes: Echo[];
    returns: ReturnShot[];
    nextThird: number;
    nextFourth: number;
    nextReturn: number;
    volleyTimes: number[];
    recentStars: number[];
    spentStars: WeakMap<ProjectileEntity, number>;
    mineCasts: WeakSet<object>;
    focus?: { id: number; since: number; last: number };
    droneFocus?: { id: number; until: number };
    cloneSide: number;
    lastX: number;
    escortCharge: number;
    squadCharge: number;
}

// Player-local bookkeeping also separates co-op owners of marks on one target.
// Engine entities are pooled. Always match the allocation ID, not just the object.
const worlds = new WeakMap<CombatWorld, OffenseState>();
function state(world: CombatWorld): OffenseState {
    let s = worlds.get(world);
    if (!s) {
        s = {
            targets: new WeakMap(), pending: new Set(), echoes: [], returns: [],
            nextThird: 0, nextFourth: 0, nextReturn: 0,
            volleyTimes: [], recentStars: [], spentStars: new WeakMap(), mineCasts: new WeakSet(),
            cloneSide: -1, lastX: world.playerX, escortCharge: 0, squadCharge: 0,
        };
        worlds.set(world, s);
    }
    return s;
}
function targetState(s: OffenseState, target: EnemyEntity): TargetState {
    const existing = s.targets.get(target);
    if (existing?.id === target.id) return existing;
    const fresh = { id: target.id };
    s.targets.set(target, fresh);
    return fresh;
}
function readTarget(world: CombatWorld, enemy: EnemyEntity) {
    const m = worlds.get(world)?.targets.get(enemy);
    return m?.id === enemy.id ? m : undefined;
}
function heavy(e: EnemyEntity) {
    return !!e.aircraftTarget || e.type === "boss" || isElite(e.type);
}
function ordinary(e: EnemyEntity) {
    return !heavy(e) && !isSquadMother(e.type) && e.type !== "satellite" && e.type !== "storm_node"
        && e.type !== "omega_storm_node" && e.type !== "storm_conductor" && e.type !== "forest_web_node";
}
// Armor, roots and slows affect the hull, not just the owner who applied them.
// In squad modes the host also owns all enemy movement and status clocks.
function sharedTarget(world: CombatWorld, target: EnemyEntity) {
    return targetState(state(world.hiveHost ?? world), target);
}
function distance(a: Point, b: Point) {
    return Math.hypot(a.x - b.x, a.y - b.y);
}
function nearest(targets: readonly EnemyEntity[], point: Point) {
    let best: EnemyEntity | undefined, d = Infinity;
    for (const enemy of targets) {
        if (enemy.hp <= 0) continue;
        const r = distance(point, enemy);
        if (r < d) { best = enemy; d = r; }
    }
    return best;
}
function trigger(io: Pool72IO, row: number) {
    recordCoreMetric(io.world.aircraft, pool72RawRow(row), "procs", 1);
}
function ready(io: Pool72IO, row: number, cooldown: number) {
    const timers = io.world.aircraft.coreState.timers, key = "poolReady" + row;
    if ((timers[key] ?? 0) > io.now + 1e-8) return false;
    timers[key] = io.now + cooldown;
    if (row !== 53 && row !== 54) trigger(io, row);
    return true;
}
// Half-open rolling interval, not a reset at integer wall-clock seconds.
function available(times: number[], now: number, limit: number) {
    while (times.length && times[0] <= now - 1 + 1e-8) times.shift();
    if (times.length >= limit) return false;
    times.push(now);
    return true;
}

export interface PoolOffenseVolley {
    at: number;
    proc: boolean;
    scale: number;
    pierce: boolean;
    side: boolean;
    returnShot: boolean;
    aim?: Point;
    speed: number;
    firstId?: number;
    triples?: Map<number, number>;
    tripleSpent?: boolean;
    shots: Copy[];
}
export interface PoolOffenseInput {
    raw: number;
    basic: boolean;
    skill: boolean;
    regular?: boolean;
    cast?: object;
    volley?: PoolOffenseVolley;
    distance?: number;
}
const launches = new WeakMap<ProjectileEntity, { id: number; origin: Point; volley: PoolOffenseVolley }>();
export function poolOffenseOf(p: ProjectileEntity) {
    const launch = launches.get(p);
    return launch?.id === p.id ? launch.volley : undefined;
}
export function poolOffenseDistance(p: ProjectileEntity, contact: Point) {
    const launch = launches.get(p);
    return launch?.id === p.id ? distance(launch.origin, contact) : 0;
}

export function poolOffenseCast(io: Pool72IO) {
    if (!io.has(8)) return;
    const c = io.world.aircraft.coreState;
    c.stacks.poolFollowUp = 3;
    c.timers.poolFollowUpUntil = io.now + 4;
    trigger(io, 8);
    io.emit("muzzle", io.world.playerX, io.world.playerY - 17, 18);
}

// One record per original volley, shared across the fan or every contact of one beam.
export function poolOffenseBegin(io: Pool72IO, firedAt: number, bulletSpeed: number): PoolOffenseVolley {
    const s = state(io.world);
    const proc = !io.has(54) || available(s.volleyTimes, firedAt, 12);
    const target = io.has(53) && !io.has(56)
        ? nearest(io.targets(), { x: io.world.playerX, y: io.world.playerY }) : undefined;
    const c = io.world.aircraft.coreState;
    const at = io.now - Math.max(0, io.world.elapsed - firedAt);
    const empowered = proc && io.has(8) && c.stacks.poolFollowUp > 0 && at < c.timers.poolFollowUpUntil;
    if (empowered) {
        if (--c.stacks.poolFollowUp === 0) c.timers.poolFollowUpUntil = 0;
        recordCoreMetric(io.world.aircraft, 308, "shots", 1);
    }
    const scale = (io.has(6) ? 1.30 : 1) * (io.has(7) ? .85 : 1) * (io.has(54) ? .90 : 1)
        * (target ? .85 : 1) * (empowered ? 1.45 : 1);
    const pierce = proc && io.has(2) && ++s.nextThird % 3 === 0;
    const side = proc && io.has(3) && ++s.nextFourth % 4 === 0;
    const returnShot = proc && io.has(25) && ++s.nextReturn % 4 === 0;
    if (pierce) trigger(io, 2);
    if (target && ready(io, 53, .18)) io.emit("target", target.x, target.y, 16);
    if (pierce || empowered || (io.has(54) && ready(io, 54, .18))) {
        io.emit("muzzle", io.world.playerX, io.world.playerY - 17, pierce ? 18 : 13);
    }
    return {
        at, proc, scale, pierce, side, returnShot, speed: bulletSpeed, shots: [],
        aim: target ? { x: target.x, y: target.y } : undefined,
    };
}

export function poolOffenseShot(io: Pool72IO, v: PoolOffenseVolley, p: ProjectileEntity) {
    launches.set(p, { id: p.id, origin: { x: p.x, y: p.y }, volley: v });
    let angle = Math.atan2(p.vy, p.vx);
    if (v.aim) {
        // Snapshot only: no target ID, steering, or correction after leaving the barrel.
        if (v.aim.x !== p.x || v.aim.y !== p.y) angle = Math.atan2(v.aim.y - p.y, v.aim.x - p.x);
        p.homing = false;
        p.targetId = null;
        p.aimCorrectionUntil = undefined;
    } else if (io.has(26)) {
        angle = -Math.PI / 2 + (angle + Math.PI / 2) * .55;
    }
    if (v.aim || io.has(26) || io.has(6)) {
        const speed = Math.hypot(p.vx, p.vy) * (io.has(6) ? .75 : 1);
        p.vx = Math.cos(angle) * speed;
        p.vy = Math.sin(angle) * speed;
    }
    // Copies use the authored volley rather than consuming the player's buffs twice.
    // In particular, row 7 must not reduce damage dealt by a core.
    const copyDamage = p.rawDamage;
    p.initialDamage *= v.scale;
    p.rawDamage *= v.scale;
    if (p.bounceBasis !== undefined) p.bounceBasis *= v.scale;
    if (v.pierce) p.penetrationRemaining++;
    if (v.proc && (io.has(55) || io.has(57))) {
        v.shots.push({ dx: p.x - io.world.playerX, dy: p.y - io.world.playerY,
            vx: p.vx, vy: p.vy, damage: copyDamage, radius: p.radius });
    }
}

function player(world: CombatWorld) {
    return { x: world.playerX, y: world.playerY };
}
type Companion = Point & { row: 28 | 57 | 59 };
function wing(world: CombatWorld, row: Companion["row"], side: number, offset: number, dy: number): Companion {
    let x = world.playerX + side * offset;
    if (x < FIELD.left || x > FIELD.right) x = world.playerX - side * offset;
    return { row, x, y: Math.min(FIELD.bottom, world.playerY + dy) };
}
function clone(world: CombatWorld): Companion {
    return wing(world, 57, worlds.get(world)?.cloneSide ?? -1, 39, -3);
}
export function poolOffenseCompanions(world: CombatWorld): Companion[] {
    const companions: Companion[] = [];
    if (pool72Has(world, 57)) companions.push(clone(world));
    if (pool72Has(world, 28)) companions.push(wing(world, 28, 1, 31, 17));
    if (pool72Has(world, 59)) {
        // Fold into a staggered formation at the screen edges, never overlap both wingmen.
        const left = world.playerX < FIELD.left + 54;
        const right = world.playerX > FIELD.right - 54;
        companions.push(wing(world, 59, -1, left ? 76 : 54, 26),
            wing(world, 59, 1, right ? 76 : 54, 26));
    }
    return companions;
}
export function poolOffenseReturns(world: CombatWorld): readonly ReturnShot[] {
    return worlds.get(world)?.returns ?? [];
}

function copyVolley(io: Pool72IO, from: Point, shots: Copy[], beam: boolean, row: 55 | 57) {
    const sign = row === 55 ? -1 : 1;
    const factor = row === 55 ? .5 : .45;
    const volleyHits = shots.length > 1 ? new Map<number, number>() : undefined;
    for (const shot of shots) {
        const x = from.x + sign * shot.dx, y = from.y + sign * shot.dy;
        if (beam) {
            const end = sign === 1 ? FIELD.top : FIELD.bottom;
            if (sign * (y - end) <= 0) continue;
            const hits = io.targets().flatMap(enemy => {
                const hit = segmentVsAircraft(x, y, x, end, 6, getEnemyHitbox(enemy), createHitResult());
                return hit.hit ? [{ enemy, t: hit.t }] : [];
            }).sort((a, b) => a.t - b.t || a.enemy.id - b.enemy.id);
            io.emit("purge-beam", x, y, 7, x, end, .1);
            hits.forEach(({ enemy }, index) => io.damage(enemy, shot.damage * factor * .85 ** index, row));
            continue;
        }
        io.spawn({
            owner: "player", source: "core", procFree: true, telemetryCore: pool72RawRow(row),
            x, y, vx: sign * shot.vx, vy: sign * shot.vy, radius: shot.radius,
            rawDamage: shot.damage * factor, volleyHits, color: row === 55 ? "#ffac76" : "#9bddff",
        });
    }
    io.emit(row === 57 ? "afterimage" : "muzzle", from.x, from.y - 14 * sign, 14);
}

export function poolOffenseVolley(io: Pool72IO, v: PoolOffenseVolley) {
    if (!v.proc) return;
    const w = io.world, from = player(w), s = state(w);
    const x = from.x, y = from.y - 17;
    const angle = v.aim && (v.aim.y !== y || v.aim.x !== x)
        ? Math.atan2(v.aim.y - y, v.aim.x - x) : -Math.PI / 2;
    if (v.side) {
        trigger(io, 3);
        for (const side of [-1, 1]) {
            const direction = angle + side * Math.PI / 4;
            io.spawn({ owner: "player", source: "core", procFree: true, telemetryCore: pool72RawRow(3),
                x: x + side * 8, y, vx: Math.cos(direction) * v.speed, vy: Math.sin(direction) * v.speed,
                rawDamage: io.stats.firepower * .45, radius: 3, color: "#8aeaff" });
        }
        io.emit("muzzle", x, y, 27);
    }
    if (v.returnShot) {
        trigger(io, 25);
        s.returns.push({ x, y, previousX: x, previousY: y, returning: false, hits: new Set(),
            vx: Math.cos(angle) * v.speed, vy: Math.sin(angle) * v.speed, raw: io.stats.firepower * 1.1, expires: io.now + 2 });
        io.emit("star", x, y, 12);
    }
    if (!io.has(55) && !io.has(57)) return;
    const beam = !v.shots.length && io.has(56);
    if (beam) {
        v.shots.push({ dx: 0, dy: -17, vx: 0, vy: -v.speed, damage: .9 * io.stats.firepower, radius: 6 });
    }
    if (io.has(55)) copyVolley(io, from, v.shots, beam, 55);
    if (io.has(57)) s.echoes.push({ at: v.at + .25, shots: v.shots, beam });
}

function tickReturns(io: Pool72IO, s: OffenseState, dt: number) {
    if (!s.returns.length) return;
    const targets = io.targets(), home = player(io.world), contact = createHitResult();
    for (let i = s.returns.length - 1; i >= 0; i--) {
        const p = s.returns[i];
        if (io.now >= p.expires) { s.returns.splice(i, 1); continue; }
        p.previousX = p.x;
        p.previousY = p.y;
        let arrived = false, turn = false;
        if (p.returning) {
            const step = Math.hypot(p.vx, p.vy) * dt;
            const d = distance(p, home);
            arrived = d <= step;
            const ratio = arrived ? 1 : step / d;
            p.x += (home.x - p.x) * ratio;
            p.y += (home.y - p.y) * ratio;
        } else {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            turn = p.x <= FIELD.left || p.x >= FIELD.right || p.y <= FIELD.top || p.y >= FIELD.bottom;
        }
        for (const target of targets) {
            if (target.hp <= 0 || p.hits.has(target.id)) continue;
            if (!segmentVsAircraft(p.previousX, p.previousY, p.x, p.y, 4, getEnemyHitbox(target), contact).hit) continue;
            p.hits.add(target.id);
            io.damage(target, p.raw, 25);
            io.emit("star", contact.x, contact.y, 13);
        }
        if (turn) {
            p.hits.clear();
            p.returning = true;
        }
        if (arrived) s.returns.splice(i, 1);
    }
}

export function poolOffenseArmor(io: Pool72IO, target: EnemyEntity, baseArmor: number) {
    const host = io.world.hiveHost ?? io.world;
    const armor = readTarget(host, target)?.armor;
    return armor && armor.until > host.aircraft.coreState.time ? baseArmor - armor.base * .05 * armor.stacks : baseArmor;
}
export function poolOffenseMove(world: CombatWorld, target: EnemyEntity) {
    const host = world.hiveHost ?? world;
    const m = readTarget(host, target), now = host.aircraft.coreState.time;
    if ((m?.rootedUntil ?? 0) > now) return 0;
    return (m?.slowedUntil ?? 0) > now ? .7 : 1;
}
function direct(input: PoolOffenseInput) {
    return input.basic ? !!input.volley?.proc : input.skill;
}
export function poolOffenseAdjustRaw(io: Pool72IO, target: EnemyEntity, input: PoolOffenseInput): number {
    if (!direct(input)) return input.raw;
    let result = input.raw;
    if (input.basic && input.volley) {
        const focus = worlds.get(io.world)?.focus;
        if (io.has(4) && focus?.id === target.id && io.now - focus.last < 1 && io.now - focus.since >= 1.5) result *= 1.22;
        if (io.has(23) && (input.distance ?? 0) >= FIELD.height / 3) result *= 1.28;
        if (io.has(26) && (input.volley.firstId ?? target.id) === target.id) result *= 1.18;
    }
    if (!input.basic && input.skill && io.has(50) && (readTarget(io.world, target)?.markedUntil ?? 0) > io.now) result *= 1.4;
    if (io.has(58) && heavy(target) && target.hp < target.maxHp * .35) result *= 1.6;
    return result;
}
// The engine commits an execution only after immunity & shields and before its own HP floors.
export function poolOffenseExecute(io: Pool72IO, target: EnemyEntity, input: PoolOffenseInput) {
    return direct(input) && io.has(58) && ordinary(target) && target.hp < target.maxHp * .2;
}

function burst(io: Pool72IO, target: EnemyEntity, row: 24 | 29) {
    const others = io.targets().filter(e => e !== target && distance(e, target) <= 90)
        .sort((a, b) => distance(a, target) - distance(b, target) || a.id - b.id).slice(0, 4);
    const damage = io.stats.firepower * (row === 24 ? 1 : 1.4);
    io.emit(row === 24 ? "impact" : "fire", target.x, target.y, 90);
    if (target.hp > 0) io.damage(target, damage, row);
    for (const e of others) if (e.hp > 0) io.damage(e, damage, row);
}
function ignite(io: Pool72IO, e: EnemyEntity, m: TargetState, row: 9 | 29) {
    (m.burns ??= []).push({
        row, at: io.now + 1, count: row === 9 ? 4 : 3,
        raw: io.stats.firepower * (row === 9 ? .35 : .5),
    });
    state(io.world).pending.add(e);
    io.emit("fire", e.x, e.y, 23);
}
// This is the only intentional secondary interaction: real burn ticks feed the fuse.
// The explosion itself goes through proc-free core damage, never through the burn hook.
export function poolOffenseBurn(io: Pool72IO, e: EnemyEntity) {
    if (!io.has(29)) return;
    const m = targetState(state(io.world), e);
    if (io.now - (m.lastBurn ?? -Infinity) >= 6) m.burnCount = 0;
    m.lastBurn = io.now;
    m.burnCount = Math.min(3, (m.burnCount ?? 0) + 1);
    if (m.burnCount < 3 || (m.igniteReady ?? 0) > io.now + 1e-8) return;
    m.burnCount = 0;
    m.igniteReady = io.now + 3;
    burst(io, e, 29);
}
function rapidEscorts(io: Pool72IO) {
    io.world.aircraft.coreState.timers.poolEscortRapidUntil = io.now + 5;
    trigger(io, 59);
    io.emit("muzzle", io.world.playerX, io.world.playerY, 43);
}
function markFirstHit(io: Pool72IO, s: OffenseState, e: EnemyEntity, m: TargetState) {
    if (io.has(4)) {
        if (!s.focus || s.focus.id !== e.id || io.now - s.focus.last >= 1) {
            s.focus = { id: e.id, since: io.now, last: io.now };
        } else {
            if (s.focus.last - s.focus.since < 1.5 && io.now - s.focus.since >= 1.5) {
                io.emit("target", e.x, e.y, 24);
            }
            s.focus.last = io.now;
        }
    }
    if (io.has(28)) s.droneFocus = { id: e.id, until: io.now + 3 };
    if (io.has(30)) {
        const hull = sharedTarget(io.world, e), prev = hull.armor;
        const now = (io.world.hiveHost ?? io.world).aircraft.coreState.time;
        const stacks = prev && prev.until > now ? Math.min(4, prev.stacks + 1) : 1;
        hull.armor = { base: prev?.base ?? Math.max(0, e.armor), until: now + 5, stacks };
        if (stacks !== prev?.stacks) io.emit("target", e.x, e.y, 10 + 3 * stacks);
    }
    if (io.has(50) && ready(io, 50, 7)) {
        m.markedUntil = io.now + 3;
        io.emit("target", e.x, e.y, 34);
    }
    if (io.has(9) && ready(io, 9, 5)) ignite(io, e, m, 9);
    if (io.has(29) && ready(io, 29, 4)) ignite(io, e, m, 29);
    if (io.has(24) && ready(io, 24, 2.5)) burst(io, e, 24);
}

// Called once per confirmed original hit, including shield contacts. Return true
// exactly once per proc-eligible volley for other mechanics (e.g. charged shots).
export function poolOffenseHit(io: Pool72IO, e: EnemyEntity, input: PoolOffenseInput, hpBefore: number, hpLost: number): boolean {
    if (!direct(input)) return false;
    const s = state(io.world), m = targetState(s, e);
    if (io.has(59) && e.type === "boss" && !e.aircraftTarget && hpLost > 0 &&
        [.75, .5, .25].some(ratio => hpBefore > e.maxHp * ratio && hpBefore - hpLost <= e.maxHp * ratio)) {
        rapidEscorts(io);
    }
    if (!input.basic && input.skill && input.regular && io.has(32) && (!input.cast || !s.mineCasts.has(input.cast))) {
        if (input.cast) s.mineCasts.add(input.cast);
        if (ready(io, 32, 5)) {
            m.mine = { at: io.now + .5, raw: io.stats.firepower * 1.6 };
            s.pending.add(e);
            io.emit("target", e.x, e.y, 19, undefined, undefined, .5);
        }
    }
    const v = input.volley;
    if (!input.basic || !v?.proc) return false;
    const first = v.firstId === undefined;
    if (first) {
        v.firstId = e.id;
        markFirstHit(io, s, e, m);
    }
    if (io.has(21) && ordinary(e)) {
        const hull = sharedTarget(io.world, e);
        if (hull.slowedUntil === undefined) {
            trigger(io, 21);
            hull.slowedUntil = (io.world.hiveHost ?? io.world).aircraft.coreState.time + 2;
            io.emit("freeze", e.x, e.y, 18);
        }
    }
    if (io.has(17) && !m.opened && ready(io, 17, 1)) {
        m.opened = true;
        if (e.hp > 0) io.damage(e, .75 * io.stats.firepower, 17);
        io.emit("impact", e.x, e.y, 20);
    }
    if (io.has(5) && !v.tripleSpent) {
        const triples = v.triples ??= new Map();
        const count = (triples.get(e.id) ?? 0) + 1;
        triples.set(e.id, count);
        if (count >= 3) {
            v.tripleSpent = true;
            if (ready(io, 5, 2.5)) {
                if (e.hp > 0) io.damage(e, io.stats.firepower * 1.4, 5);
                io.emit("impact", e.x, e.y, 35);
            }
        }
    }
    return first;
}

export function poolOffenseKill(io: Pool72IO, e: EnemyEntity, input: PoolOffenseInput, actualOverkill: number) {
    if (!direct(input)) return;
    if (io.has(59) && isElite(e.type) && !e.aircraftTarget) rapidEscorts(io);
    if (!io.has(31) || actualOverkill <= 0) return;
    const target = io.targets().filter(other => other !== e && other.hp > 0)
        .sort((a, b) => b.hp - a.hp || a.id - b.id)[0];
    if (!target) return;
    trigger(io, 31);
    io.emit("impact", e.x, e.y, 20, target.x, target.y);
    io.damage(target, Math.min(actualOverkill, io.stats.firepower * 3.5), 31);
}

export function poolOffenseDroneRate(world: CombatWorld) {
    const c = world.aircraft.coreState;
    return (c.timers.poolEscortRapidUntil ?? 0) > c.time ? 2 : 1;
}
export function poolOffenseDroneTarget(world: CombatWorld) {
    const focus = worlds.get(world)?.droneFocus;
    if (!focus || focus.until <= world.aircraft.coreState.time) return undefined;
    return world.enemies.find(e => e.id === focus.id && (e.hackedUntil ?? 0) <= world.elapsed
        && e.attackAllegiance !== "friendly_hacked" && e.inheritedAllegiance !== "friendly_hacked"
        && canTargetEnemy(world, e));
}
function tickEscorts(io: Pool72IO, s: OffenseState, dt: number) {
    if (!io.has(28) && !io.has(59)) return;
    const progress = dt * poolOffenseDroneRate(io.world);
    if (io.has(28)) s.escortCharge = Math.min(1, s.escortCharge + progress);
    if (io.has(59)) s.squadCharge = Math.min(1, s.squadCharge + progress);
    if (Math.max(s.escortCharge, s.squadCharge) < 1 - 1e-8) return;
    const targets = io.targets();
    if (!targets.length) return;
    const focus = poolOffenseDroneTarget(io.world);
    for (const ally of poolOffenseCompanions(io.world)) {
        if (ally.row === 57) continue;
        if ((ally.row === 28 ? s.escortCharge : s.squadCharge) < 1 - 1e-8) continue;
        const target = focus && targets.includes(focus) ? focus : nearest(targets, ally);
        if (!target) continue;
        const speed = playerBasicProjectileSpeed(io.world.aircraft);
        const angle = Math.atan2(target.y - ally.y, target.x - ally.x);
        io.spawn({ owner: "drone", source: "core", telemetryCore: pool72RawRow(ally.row), procFree: true,
            x: ally.x, y: ally.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
            rawDamage: io.stats.firepower * (ally.row === 28 ? .60 : .65), radius: 2.8, color: "#bde4ff" });
        io.emit("muzzle", ally.x, ally.y, 10);
    }
    if (s.escortCharge >= 1 - 1e-8) s.escortCharge = 0;
    if (s.squadCharge >= 1 - 1e-8) s.squadCharge = 0;
}

// Snapshots for mirrored bullets still must represent ordinary hostile ammunition.
export function poolOffenseRemoved(io: Pool72IO, projectile: ProjectileEntity) {
    if (!io.has(66) || !poolOrdinaryBullet(projectile)) return;
    const s = state(io.world);
    if (s.spentStars.get(projectile) === projectile.id) return;
    s.spentStars.set(projectile, projectile.id);
    if (!available(s.recentStars, io.now, 6)) return;
    const target = nearest(io.targets(), projectile);
    const angle = target ? Math.atan2(target.y - projectile.y, target.x - projectile.x) : -Math.PI / 2;
    const speed = 580;
    io.emit("star", projectile.x, projectile.y, 14, target?.x, target?.y);
    io.spawn({ owner: "player", source: "core", procFree: true, telemetryCore: pool72RawRow(66),
        x: projectile.x, y: projectile.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        homing: true, turnRate: 18, targetId: target?.id ?? null, rawDamage: io.stats.firepower * .75,
        radius: 4, color: "#ffe08c", lifetime: 2.5 });
}
function tickPending(io: Pool72IO, s: OffenseState) {
    for (const e of s.pending) {
        const m = readTarget(io.world, e);
        if (!m || e.hp <= 0 || !io.world.enemies.includes(e)) { s.pending.delete(e); continue; }
        if (m.mine && m.mine.at <= io.now + 1e-8) {
            const raw = m.mine.raw;
            m.mine = undefined;
            if (ordinary(e)) sharedTarget(io.world, e).rootedUntil = (io.world.hiveHost ?? io.world).aircraft.coreState.time + 1;
            io.damage(e, raw, 32);
            io.emit("freeze", e.x, e.y, 47);
        }
        if (m.burns) {
            for (const fire of m.burns) {
                while (fire.count > 0 && e.hp > 0 && fire.at <= io.now + 1e-8) {
                    fire.count--;
                    fire.at += 1;
                    const shield = e.shield;
                    const dealt = io.damage(e, fire.raw, fire.row);
                    if (dealt > 0 || e.shield < shield) poolOffenseBurn(io, e);
                    io.emit("fire", e.x, e.y, 17);
                }
            }
            m.burns = m.burns.filter(b => b.count > 0);
        }
        if (!m.mine && !m.burns?.length) s.pending.delete(e);
    }
}

export function poolOffenseTick(io: Pool72IO, dt: number) {
    const s = state(io.world), w = io.world;
    const c = w.aircraft.coreState;
    if (io.has(29)) c.timers.poolReady29 ??= io.now + 4;
    if (io.has(8) && c.timers.poolFollowUpUntil <= io.now) c.stacks.poolFollowUp = 0;
    if (io.has(18) && (c.timers.poolReady18 ?? 0) <= io.now) {
        const target = nearest(io.targets().filter(e => e.y >= w.playerY - e.radius), player(w));
        if (target && ready(io, 18, 4)) {
            io.emit("impact", w.playerX, w.playerY, 18, target.x, target.y);
            io.damage(target, 2 * io.stats.firepower, 18);
        }
    }
    if (io.has(57)) {
        if (w.playerX > s.lastX + .01) s.cloneSide = -1;
        else if (w.playerX < s.lastX - .01) s.cloneSide = 1;
        while (s.echoes.length && s.echoes[0].at <= io.now + 1e-8) {
            const echo = s.echoes.shift()!;
            copyVolley(io, clone(w), echo.shots, echo.beam, 57);
        }
    }
    s.lastX = w.playerX;
    tickEscorts(io, s, dt);
    tickPending(io, s);
    tickReturns(io, s, dt);
}

export function poolOffenseMarks(world: CombatWorld, enemy: EnemyEntity) {
    const m = readTarget(world, enemy), now = world.aircraft.coreState.time;
    const host = world.hiveHost ?? world, armor = readTarget(host, enemy)?.armor;
    const focus = worlds.get(world)?.focus;
    return {
        lock: focus?.id === enemy.id && now - focus.last < 1 ? Math.min(1, (now - focus.since) / 1.5) : 0,
        burn: now - (m?.lastBurn ?? -Infinity) < 6 ? m?.burnCount ?? 0 : 0,
        armor: armor && armor.until > host.aircraft.coreState.time ? armor.stacks : 0,
        mine: Math.max(0, (m?.mine?.at ?? 0) - now),
        mark: Math.max(0, (m?.markedUntil ?? 0) - now),
    };
}
