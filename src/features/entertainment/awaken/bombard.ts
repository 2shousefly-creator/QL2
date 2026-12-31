import { CELL, GUARD, clamp, dist2, type Point } from './arsenal';
import { alive, aloft, lifeOf, shownTo, type Actor } from './battle';
import type { Enemy } from './enemy';
import { force, grip } from './intel';
import { besiege, charged, deployed, toll } from './launcher';

// How the enemy uses its truck with ballistic missiles. It goes along behind
// the army, never closer to the front than it has to be, stands where its
// missiles reach something that is worth one, and drives off before anybody
// gets hold of it. What it aims at is what an attack would break its teeth on:
// guns, works and crowds that stand still. By the time a missile comes down
// everybody else has gone somewhere else.
export const HELPER = 8;
const LAUNCHER = 15;
const mix = (a: number, b: number, t: number) => a+(b-a)*t;

// An army has one of the two. The more guns the player hides behind, the more
// likely it is the launcher. A throw of the dice for each match comes on top.
export function finisher(e: Enemy) {
  const {b} = e;
  if (!b.paths.linked) return HELPER;
  const guns = e.intel.buildings.filter(a => a.spec.gun).length, taste = e.leaning === 'siege' ? .3 : e.leaning === 'push' ? -.12 : 0;
  return Math.abs(Math.sin(b.setup.seed*12.9898+4.71)*43758.5453)%1 < .45+taste+Math.min(.25,guns*.05) ? LAUNCHER : HELPER;
}

// What a missile would do at each place that is known, within `far` of the
// truck or anywhere at all.
function mark(e: Enemy, a: Actor, far = Infinity, least = 0): Point | null {
  const {b,intel} = e, radius = a.spec.splash, seen: { u: Actor; worth: number }[] = [], own = b.actors.filter(u => u.side === 1 && alive(u) && !aloft(u));
  for (const u of intel.buildings) if (b.explored(u,1)) {
    let paid = u.spec.cost;
    for (let i = 0; i < u.tier-1; i++) paid += u.spec.upgrades?.[i]?.[0] ?? 0;
    seen.push({ u, worth:(u.kind === 'hq' ? 1600 : paid)*(u.spec.gun ? 1.3 : 1) });
  }
  for (const {a:u} of intel.troops) if (alive(u) && shownTo(u,1) && !aloft(u)) seen.push({ u, worth:u.spec.cost*(b.time-u.movedAt > 4 ? 1 : .15) });
  let best = least, at: Point | null = null;
  for (const {u:mid} of seen) {
    if (dist2(a,mid) > far*far) continue;
    let sum = 0;
    for (const {u,worth} of seen) {
      const d = Math.sqrt(dist2(mid,u));
      if (d >= radius+u.radius) continue;
      // Half of something is still there to shoot back.
      const part = Math.min(1,toll(a,u,d)/lifeOf(u));
      sum += worth*(part < 1 ? part*.6 : 1.1);
    }
    if (sum <= best) continue;
    for (const u of own) if (dist2(mid,u) < (radius+u.radius)**2) sum -= u.spec.cost*1.1;
    if (sum > best) { best = sum; at = { x:mid.x, z:mid.z }; }
  }
  return at;
}

// Whether the way there leads past the guns of a post that nobody has taken.
function barred(e: Enemy, a: Actor, goal: Point, posts: readonly Actor[]) {
  const ground = e.b.paths.of(a.kind);
  let at: Point = a;
  for (let legs = 0; legs < 24 && dist2(at,goal) > 9; legs++) {
    const next = ground.waypoint(at,goal), steps = next ? Math.ceil(Math.sqrt(dist2(at,next))/6) : 0;
    if (!next || !steps) break;
    for (let i = 1; i <= steps; i++) {
      const x = mix(at.x,next.x,i/steps), z = mix(at.z,next.z,i/steps);
      if (posts.some(u => dist2(u,{ x,z }) < (grip(u)+4)**2)) return true;
    }
    at = next;
  }
  return false;
}

export function bombard(e: Enemy) {
  const {b,hands,wits} = e, home = b.field.homes[1], posts = b.actors.filter(u => u.side === GUARD && alive(u) && u.spec.gun);
  for (const a of b.actors) {
    if (a.side !== 1 || !a.spec.launcher || !alive(a) || a.aboard || deployed(a) || e.drill.hurt.has(a)) continue;
    const mates = (p: Point) => force(b.actors.filter(u => u.side === 1 && u !== a && alive(u) && dist2(u,p) < (15*CELL)**2));
    const safe = (p: Point) => e.intel.threat(p,13*CELL,20) <= mates(p)*.75+40, go = (p: Point) => {
      if (dist2(a,p) > 12**2 && !(a.order && dist2(a.order,p) < 12**2)) hands.order([a],p,null,true);
    };
    // Losing it on the way costs more than being late.
    if (!safe(a) && dist2(a,home) > 24**2) { go(home); continue; }
    if (charged(a)) {
      // Once it has got as far as it goes, a poor mark is better than none.
      const p = mark(e,a,a.spec.range-.5,b.time-a.movedAt > 10 ? 110 : mix(520,300,wits.part));
      if (p && !besiege(b,a,p)) { hands.tap(p); continue; }
    }
    const goal = mark(e,a) ?? b.field.homes[0], ground = b.paths.of(a.kind), way = Math.sqrt(dist2(goal,home)) || 1, stand = clamp(1-a.spec.range*.93/way,0,1);
    // As far forward as the army covers it.
    for (const part of [1,.8,.6,.4,.2]) {
      const k = stand*part, p = ground.snap({ x:mix(home.x,goal.x,k), z:mix(home.z,goal.z,k) },a);
      if (!ground.linked(a,p) || part > .2 && !safe(p) || barred(e,a,p,posts)) continue;
      go(p);
      break;
    }
  }
}
