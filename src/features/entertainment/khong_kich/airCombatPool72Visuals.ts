import { GAMEPLAY_SAFE_RECT as FIELD } from "./airCombatConfig";
import { isElite } from "./airCombatWaves";
import { isHostileToPlayer, type CombatWorld } from "./airCombatRuntime";
import { PHANTOM_LASER_WIDTH } from "./airCombatPhantom";
import { getPlayerAirframe } from "./airCombatArtwork";
import { generatedFrame } from "./airCombatGeneratedArt";
import { POOL72_FRAMES as F } from "./airCombatPool72Art";
import { pool72Has, type Pool72Fx } from "./airCombatPool72Common";
import { POOL_FIELD_RADIUS, poolBulletFrozen, poolVoidField } from "./airCombatPool72Defense";
import {
  poolOffenseCompanions, poolOffenseDistance, poolOffenseMarks, poolOffenseOf, poolOffenseReturns,
} from "./airCombatPool72Offense";
import { poolSkillDecoy } from "./airCombatPool72Skills";
import { RIPTIDE_FRAMES } from "./airCombatRiptideArt";
import { TERRA_FRAMES } from "./airCombatTerraArt";
import { ULTIMATE_FRAMES } from "./airCombatUltimateArt";
import type { TacticalPainter } from "./airCombatTacticalVisuals";
import type { AtlasFrame } from "./pixi/airCombatPixiTypes";

export const POOL72_SPRITE_BUDGET = 32;
type PoolSprite = (slot: number, frame: AtlasFrame, x: number, y: number, width: number, height: number,
  angle: number, alpha: number, add: boolean, tint: number, anchor: number) => void;

const lifetime: Record<Pool72Fx, number> = {
  "purge-beam": .14, "purge-contact": .12, impact: .16, muzzle: .1, target: .24, fire: .33,
  resource: .42, heal: .42, shield: .36, ring: .34, afterimage: .2, portal: .36, void: .38,
  phoenix: .72, titan: .44, star: .24, freeze: .25, seismic: .4, conversion: .56,
};
const white = 0xffffff;
const cyan = 0x94f5ff;
const gold = 0xffdb80;
const sides = [-1, 1] as const;
const clamp = (n: number) => Math.max(0, Math.min(1, n));

function brackets(p: TacticalPainter, x: number, y: number, radius: number, color: number, alpha: number) {
  for (const a of sides) for (const b of sides) {
    const u = x + radius * a, v = y + radius * b, length = Math.min(5, radius * .4);
    p.line(u, v, u - a * length, v, color, alpha, 1.4);
    p.line(u, v, u, v - b * length, color, alpha, 1.4);
  }
}

/** One renderer for both backends. Coordinates are actor-local even in Solo and mirrored encounters.
 * Slots are frame-local, not event IDs: a new volley can never wait behind an expired sprite. */
export function paintPool72(w: CombatWorld, p: TacticalPainter, draw: PoolSprite, reduced: boolean) {
  if (w.ended || !w.aircraft.selectedCores.length) return;
  const events = w.visualEvents, now = w.elapsed, c = w.aircraft.coreState;
  const alive = !w.destruction && w.aircraft.currentHp > 0;
  const px = w.playerX, py = w.playerY;
  const limit = reduced ? 16 : POOL72_SPRITE_BUDGET;
  let slot = 0;
  const sprite = (frame: AtlasFrame, x: number, y: number, width: number, height = width,
    angle = 0, alpha = 1, add = false, tint = white, anchor = .5) => {
    if (slot < limit && alpha > 0) draw(slot++, frame, x, y, width, height, angle, alpha, add, tint, anchor);
  };

  // Main, mirrored rear, clone and Phantom echo beams each keep their newest pulse. No interpolation of
  // muzzle positions or simulated contacts: both endpoints belong to the firing volley.
  let beamMask = 0, lastMain = -1;
  for (let i = events.length - 1; i >= 0 && beamMask !== 15; i--) {
    const e = events[i];
    if (e.kind !== "pool_core" || e.poolFx !== "purge-beam" || e.toX == null || e.toY == null) continue;
    const age = now - (e.at ?? now), duration = e.ttl ?? lifetime["purge-beam"];
    if (age < 0 || age >= duration) continue;
    const dx = e.toX - e.x, dy = e.toY - e.y, length = Math.hypot(dx, dy);
    const echo = e.size === PHANTOM_LASER_WIDTH;
    const lane = echo ? 8 : dy > 0 ? 2 : e.size < 10 ? 4 : 1;
    if (length < .5 || (beamMask & lane)) continue;
    beamMask |= lane;
    if (lane === 1) lastMain = i;
    const angle = Math.atan2(dx, -dy), alpha = (1 - age / duration) ** .75;
    const parts = reduced || echo ? 1 : Math.min(lane === 1 ? 5 : 3, Math.ceil(length / 100));
    for (let n = 0; n < parts; n++) {
      const f = (n + .5) / parts;
      sprite(F.beam, e.x + dx * f, e.y + dy * f, e.size * 1.45, length / parts, angle,
        alpha * (echo ? .5 : .9), false, echo ? cyan : white);
    }
    if (!echo && (!reduced || lane === 1)) sprite(F.muzzle, e.x, e.y, e.size * 2, e.size * 2, angle, alpha);
  }
  // Hits arrive nearest-first. Keep that order on low-end devices, attenuating by the runtime's size.
  if (lastMain >= 0) {
    let contacts = 0;
    for (let i = lastMain + 1; i < events.length && contacts < (reduced ? 1 : 5); i++) {
      const e = events[i];
      if (e.kind !== "pool_core" || e.poolFx !== "purge-contact") continue;
      const t = (now - (e.at ?? now)) / (e.ttl ?? lifetime["purge-contact"]);
      if (t < 0 || t >= 1) continue;
      const d = e.size * 1.75;
      sprite(F.contact, e.x, e.y, d, d, reduced ? 0 : t * .5, (1 - t) * clamp(e.size / 16));
      contacts++;
    }
  }

  if (alive) {
    if (pool72Has(w, 44)) p.circle(px, py, POOL_FIELD_RADIUS, cyan, .4, false, 1);
    const field = poolVoidField(w);
    if (field && field.until > c.time) {
      const d = field.radius * 2;
      sprite(F.vortex, field.x, field.y, d, d, reduced ? 0 : now * 1.7, .42);
      p.circle(field.x, field.y, field.radius, 0xc4a2ff, .6, false, 1);
    }
    if (c.timers.pool65Active > c.time) sprite(F.titan, px, py, 82, 82, 0, .74);
    if (c.timers.pool40Charge > c.time) sprite(F.charge, px, py - 19, 13, 13, 0, .85, true, cyan);
    if (c.timers.pool73Charge > c.time) {
      const fraction = clamp((c.timers.pool73Charge - c.time) / 5);
      p.line(px - 10, py + 22, px - 10 + fraction * 20, py + 22, gold, .86, 2);
    }
    const decoy = poolSkillDecoy(w);
    const ghost = (x: number, y: number, alpha: number, tint: number) => {
      const body = getPlayerAirframe(w, reduced);
      sprite(generatedFrame(w.aircraft.aircraftId), x, y, body.width * .85, body.height * .85,
        0, alpha, false, tint, body.anchorX);
    };
    if (decoy) {
      ghost(decoy.x, decoy.y, .38 * clamp(decoy.remaining * 4), 0x7ef4ff);
      brackets(p, decoy.x, decoy.y, 17, cyan, .46);
    }
    for (const ship of poolOffenseCompanions(w)) {
      if (ship.row === 57) ghost(ship.x, ship.y, .58, 0xc7b5ff);
      else {
        const d = ship.row === 28 ? 24 : 20;
        sprite(ULTIMATE_FRAMES.ultimateHawk, ship.x, ship.y, d, d, 0, .9, false, ship.row === 28 ? gold : cyan);
      }
    }
    for (const b of poolOffenseReturns(w)) {
      const angle = Math.atan2(b.x - b.previousX, b.previousY - b.y), color = b.returning ? cyan : gold;
      p.line(b.previousX, b.previousY, b.x, b.y, color, .8, 2);
      if (slot < limit - 4) sprite(F.tracer, b.x, b.y, 8, 16, angle, .95, true, color);
    }
  }

  // Rare defensive feedback takes precedence over rapid muzzle and hit effects.
  let count = 0;
  const max = reduced ? 5 : 13;
  for (let pass = 0; pass < 2 && count < max; pass++) for (let i = events.length - 1; i >= 0 && count < max; i--) {
    const e = events[i];
    if (e.kind !== "pool_core" || !e.poolFx || e.poolFx === "purge-beam" || e.poolFx === "purge-contact") continue;
    const fx = e.poolFx;
    const priority = fx === "phoenix" || fx === "portal" || fx === "conversion" || fx === "seismic" || fx === "titan";
    if (priority !== (pass === 0)) continue;
    const t = (now - (e.at ?? now)) / (e.ttl ?? lifetime[fx]);
    if (!(t >= 0 && t < 1)) continue;
    count++;
    const { x, y, size } = e, a = 1 - t, s = reduced ? .8 : Math.sqrt(t);
    const d = size * (.6 + .55 * s), r = size * (.2 + .8 * s);
    switch (fx) {
      case "portal": {
        const width = Math.min(36, size), height = width * 5 / 3;
        if (e.toX == null || e.toY == null) {
          // A skill reset opens in place, not at a fictitious opposite boundary.
          for (const side of sides) sprite(F.gate, x + side * 16, y, width, height, side < 0 ? 0 : Math.PI, a);
        } else {
          sprite(F.gate, x, y, width, height, x < e.toX ? 0 : Math.PI, a);
          sprite(F.gate, e.toX, e.toY, width, height, x < e.toX ? Math.PI : 0, a);
        }
        break;
      }
      case "phoenix": {
        const h = 50 + 26 * s;
        // Original 192x128 sprite attaches at (96,84), not the center of the wings.
        sprite(F.phoenix, x, y - h * 20 / 128, 1.5 * h, h, 0, Math.min(1, a * 2));
        p.circle(x, y, r, gold, .7 * a, false, 1.6);
        break;
      }
      case "titan": sprite(F.titan, x, y, d * 2, d * 2, 0, a); break;
      case "conversion": sprite(F.split, x, y - 38 - s * 7, d * 1.5, d, 0, Math.min(1, a * 2)); break;
      case "void": p.circle(x, y, size * (1 - s * .6), 0xdbbcff, .8 * a, false, 2); break;
      case "ring":
      case "seismic": {
        const quake = fx === "seismic";
        if (quake && e.toX != null && e.toY != null) {
          const dx = e.toX - x, dy = e.toY - y;
          sprite(TERRA_FRAMES.terra_cannon, x + dx / 2, y + dy / 2, size, Math.hypot(dx, dy),
            Math.atan2(dx, -dy), .72 * a);
          p.line(x, y, e.toX, e.toY, gold, .78 * a, 2);
          break;
        }
        if (size <= 160) sprite(quake ? TERRA_FRAMES.terra_cannonImpact : RIPTIDE_FRAMES.riptide_ring, x, y, r * 2, r * 2, 0, a * .52);
        p.circle(x, y, r, quake ? gold : cyan, a * .82, false, 1.6);
        break;
      }
      case "target":
        if (e.toX != null && e.toY != null) p.line(x, y, e.toX, e.toY, gold, .7 * a, 1.4);
        brackets(p, e.toX ?? x, e.toY ?? y, Math.max(6, size * (.78 - .25 * s)), gold, a);
        break;
      case "shield": p.circle(x, y, Math.min(42, r), cyan, a, false, 2); break;
      case "freeze":
        for (const side of sides) p.line(x + side * 3, y - 5, x + side * 3, y + 5, cyan, .9 * a, 2);
        if (size > 25) p.circle(x, y, r, cyan, a, false, 1);
        break;
      case "heal":
        p.line(x - 5, y - 20, x + 5, y - 20, 0x68ffa4, a, 3);
        p.line(x, y - 25, x, y - 15, 0x68ffa4, a, 3);
        break;
      case "resource": {
        const v = y - 22 - 6 * s;
        sprite(F.charge, x, v, 19, 19, 0, a * .6, true, cyan);
        p.line(x + 2, v - 6, x - 3, v, cyan, a, 2);
        p.line(x - 3, v, x + 3, v, white, a, 2);
        p.line(x + 3, v, x - 2, v + 6, cyan, a, 2);
        break;
      }
      case "star": {
        const dx = (e.toX ?? x) - x, dy = (e.toY ?? y) - y;
        if (size >= 20 && e.toX != null && e.toY != null) {
          p.line(x, y, e.toX, e.toY, gold, a, 1.8);
          sprite(F.star, e.toX, e.toY, d, d, 0, a);
          break;
        }
        const u = x + dx * t, v = y + dy * t;
        if (dx || dy) p.line(x + dx * Math.max(0, t - .1), y + dy * Math.max(0, t - .1), u, v, gold, a, 1.6);
        sprite(F.star, u, v, size, size, reduced ? 0 : t * .85, Math.min(1, 2 * a));
        break;
      }
      case "muzzle": sprite(F.flash, x, y, d, d, 0, a, true); break;
      case "afterimage": sprite(F.contact, x, y, d, d, 0, a, true, cyan); break;
      case "fire":
        if (size > 130) p.circle(x, y, size * t / 2, 0xff9136, a * .8, false, 2);
        else sprite(F.fire, x, y - s * 5, d, d, 0, a * .8);
        break;
      case "impact": {
        if (e.toX != null && e.toY != null) p.line(x, y, e.toX, e.toY, cyan, a, 1.6);
        sprite(F.sparks, e.toX ?? x, e.toY ?? y, d, d, 0, a, true);
        break;
      }
    }
  }
}

/** Small foreground details only. Never paint a solid layer over an incoming projectile. */
export function paintPool72Marks(w: CombatWorld, p: TacticalPainter, reduced: boolean) {
  if (w.ended || !w.aircraft.selectedCores.length) return;
  const frozen = pool72Has(w, 67), long = pool72Has(w, 23), heavy = pool72Has(w, 6);
  if (frozen || long || heavy || pool72Has(w, 2)) {
    let ice = reduced ? 14 : 40, trails = reduced ? 4 : 12;
    for (const b of w.projectiles) {
      if (b.lifetime <= 0) continue;
      if (b.owner === "enemy") {
        if (frozen && ice > 0 && poolBulletFrozen(w, b)) {
          p.circle(b.x, b.y, Math.max(4, b.radius + 1.5), 0xb4f6ff, .87, false, 1);
          ice--;
        }
        continue;
      }
      if (!trails || b.owner !== "player") continue;
      const launch = poolOffenseOf(b);
      if (!launch) continue;
      const far = long && poolOffenseDistance(b, b) >= FIELD.height / 3;
      if (!far && !heavy && !launch.pierce) continue;
      const time = (launch.pierce ? 14 : far ? 10 : 6) / Math.max(1, Math.hypot(b.vx, b.vy));
      p.line(b.x, b.y, b.x - b.vx * time, b.y - b.vy * time, far ? gold : cyan, .66, heavy ? 3.2 : 1.6);
      trails--;
    }
  }
  const execution = pool72Has(w, 58);
  if (!execution && !markRows.some(row => pool72Has(w, row))) return;
  let marked = 0;
  for (const e of w.enemies) {
    if (e.hp <= 0 || !isHostileToPlayer(w, e)) continue;
    const { x, y, radius } = e, m = poolOffenseMarks(w, e);
    const ordinary = !e.aircraftTarget && e.type !== "boss" && !isElite(e.type);
    const low = execution && e.hp < e.maxHp * (ordinary ? .2 : .35);
    if (!low && !m.lock && !m.burn && !m.armor && !m.mine && !m.mark) continue;
    if (++marked > (reduced ? 6 : 12)) break;
    if (m.lock > 0) brackets(p, x, y, radius + 3 + (1 - m.lock) * 8, cyan, .76);
    if (m.mark > 0) {
      const top = y - radius - 8;
      for (const side of sides) {
        p.line(x, top - 5, x + side * 4, top, gold, .95, 1.6);
        p.line(x, top + 5, x + side * 4, top, gold, .95, 1.6);
      }
    }
    if (low) {
      const v = y + radius + 4, color = ordinary ? 0xff6684 : 0xffb366;
      for (const side of sides) p.line(x + side * 6, v, x, v + 5, color, .96, 2);
    }
    if (m.mine > 0) p.circle(x, y, 4 + 18 * m.mine, 0xffbc54, .9, false, 1.5);
    for (let i = 0; i < m.armor; i++) p.line(x + radius + 2, y + i * 3, x + radius + 6, y + i * 3 - 1, 0xaffc63, .92, 1.5);
    for (let i = 0; i < Math.min(3, m.burn); i++) p.circle(x - radius - 2, y + i * 4, 1.5, 0xff812a, .95, true);
  }
}
const markRows = [4, 9, 29, 30, 32, 50];
