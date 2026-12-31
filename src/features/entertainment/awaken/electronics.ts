import { clamp, dist2, shortTurn, heading, type Point, type Side } from './arsenal';
import { alive, aloft, overt, seenBy, visible, type Actor, type Battle } from './battle';
import { dps } from './career';
import { expose, reachOf, wound } from './combat';

// The two command vehicles of the third tier. Neither has a gun: one lends its
// own side a shield and a pair of eyes, the other takes the enemy's electronics
// apart with waves that go through everybody in their way.

// ---- The C4ISR of the Federation ----

// Whoever stands or swims inside the shield is hit less hard and hits harder.
// It covers neither aircraft nor buildings, and two of them side by side do no
// more than one.
export function shield(posts: readonly Actor[], a: Actor) {
  a.ward = a.fury = 0;
  if (a.spec.size || a.spec.air) return;
  for (const p of posts) {
    const {aura} = p.spec;
    if (!aura || p.side !== a.side || dist2(p,a) > (p.spec.range+a.radius)**2) continue;
    a.ward = Math.max(a.ward,aura.guard);
    a.fury = Math.max(a.fury,aura.fury);
  }
}

export const tagged = (b: Battle, a: Actor) => a.tagged > b.time;
// The drone picks out the most dangerous enemies it can see. Whoever does the
// most damage a second comes first, buildings after everybody else, and chance
// decides between equals. Each round of marks starts from nothing.
export function spot(b: Battle, a: Actor) {
  const {tags} = a.spec;
  if (!tags) return;
  if (a.tagEnd) {
    if (a.tagEnd > b.time && b.actors.some(u => u.tagger === a.id && tagged(b,u) && alive(u))) return;
    a.tagEnd = 0;
    a.nextSpecial = b.time+tags.pause;
  }
  if (a.nextSpecial > b.time || a.stun || a.aboard || b.tick%5) return;
  const list: { u: Actor; worth: number }[] = [];
  for (const u of b.actors) if (u.side !== a.side && alive(u) && !u.sealed && seenBy(u,a.side) && dist2(a,u) <= (a.spec.sight+u.radius)**2)
    list.push({ u, worth:(u.spec.size ? 0 : 1e6)+dps(u.spec)+Math.random()*.5 });
  if (!list.length) return;
  list.sort((p,q) => q.worth-p.worth);
  for (const {u} of list.slice(0,tags.count)) {
    u.tagged = b.time+tags.hold;
    u.tagWeight = tags.extra;
    u.tagger = a.id;
    u.tagSide = a.side;
  }
  a.tagEnd = b.time+tags.hold;
  // Only his own side is ever told.
  if (!a.side) b.effects.push({ type:'tag', x:a.x, z:a.z, y:a.ground, size:1, side:a.side });
}

// ---- The jammer of the Resistance ----

// A wave on its way out: a fan of 45 degrees with every pull of the trigger, or
// a full circle now and then. It hits everybody on the ground and at sea once,
// as its front goes by.
export type Pulse = Point & {
  at: number; side: Side; source: Actor; speed: number;
  // How far its front has come and how far it gets.
  reach: number; far: number; passed: number[];
  // Which way a fan opens and how wide. A circle has neither.
  bearing?: number; arc?: number;
  damage: number;
  // Seen through any fog, see Shot.
  open?: boolean;
};

// Nothing on board works any more, and the rest of a volley never leaves.
export function stun(b: Battle, u: Actor, seconds: number) {
  if (!alive(u) || u.sealed) return;
  if (u.stun < b.time+.3 && visible(u)) b.effects.push({ type:'spark', x:u.x, z:u.z, y:u.ground+u.spec.height*.6, size:u.radius, side:u.side, on:seconds, open:true });
  u.stun = Math.max(u.stun,b.time+seconds);
  u.burst = null;
  u.salvoEnd = u.locked = 0;
  if (b.shots.some(s => s.source === u && s.age < 0)) b.shots = b.shots.filter(s => s.source !== u || s.age >= 0);
}
// Its guns load slower and its plates hold less for a while. Waves that follow
// each other renew that, they do not add up.
export const numbed = (b: Battle, a: Actor) => a.numbed > b.time;
function numb(b: Battle, u: Actor, {slow,strip,hold}: NonNullable<Actor['spec']['wave']>) {
  if (!numbed(b,u)) u.numbSlow = u.numbStrip = 0;
  u.numbed = Math.max(u.numbed,b.time+hold);
  u.numbSlow = Math.max(u.numbSlow,slow);
  u.numbStrip = Math.max(u.numbStrip,strip);
}

// One pull of the trigger.
export function emit(b: Battle, a: Actor, target: Point, damage: number, mouth: Point & { y: number }) {
  const {wave} = a.spec;
  if (!wave) return;
  const bearing = heading(a,target);
  b.pulses.push({ x:mouth.x, z:mouth.z, at:b.time, side:a.side, source:a, speed:wave.speed, reach:0, far:reachOf(a,a.spec), passed:[], bearing, arc:wave.arc, damage, open:overt(a) });
  expose(b,a);
  b.effects.push({ type:'shot', x:mouth.x, y:mouth.y, z:mouth.z, side:a.side, gun:'beam', kind:a.kind, arm:0, size:1, bearing, open:overt(a) });
}

const inside = (p: Pulse, u: Actor) => !p.arc || dist2(p,u) < u.radius**2 ||
  Math.abs(shortTurn(heading(p,u)-p.bearing!)) <= p.arc/2+Math.asin(Math.min(1,u.radius/Math.sqrt(dist2(p,u))));

// How much a fan aimed at somebody is worth: everybody else in it counts too.
export function catches(b: Battle, a: Actor, target: Actor) {
  const {wave} = a.spec, turn = heading(a,target);
  let n = 0;
  if (wave) for (const u of b.actors) if (u.side !== a.side && alive(u) && !aloft(u) && seenBy(u,a.side) && dist2(a,u) <= (a.spec.range+u.radius)**2 &&
    Math.abs(shortTurn(heading(a,u)-turn)) <= wave.arc/2) n += u.spec.gun ? .4+Math.min(1,u.spec.cost/400) : .15;
  return n;
}

// The big one goes out by itself once it is charged and there is somebody to
// hit. Until then the charge is held.
export function surge(b: Battle, a: Actor) {
  const {surge:s} = a.spec;
  if (!s) return;
  a.nextSpecial ||= b.time+s.every;
  if (a.nextSpecial > b.time || a.stun || a.noFire || a.aboard || a.stance === 'silent' || b.tick%3) return;
  const far = reachOf(a,a.spec);
  if (!b.actors.some(u => u.side !== a.side && alive(u) && !u.sealed && !aloft(u) && seenBy(u,a.side) && dist2(a,u) <= (far+u.radius)**2)) return;
  a.nextSpecial = b.time+s.every;
  a.hidden = false;
  expose(b,a);
  b.pulses.push({ x:a.x, z:a.z, at:b.time, side:a.side, source:a, speed:s.speed, reach:0, far, passed:[], damage:0, open:overt(a) });
  b.effects.push({ type:'emp', x:a.x, z:a.z, y:a.ground+a.spec.height*.8, size:far, side:a.side, open:overt(a) });
}

export function advancePulses(b: Battle) {
  if (!b.pulses.length) return;
  for (const p of b.pulses) {
    const from = p.reach, to = p.reach = clamp((b.time-p.at)*p.speed,0,p.far);
    for (const u of [...b.actors]) {
      if (u.side === p.side || !alive(u) || u.sealed || p.passed.includes(u.id)) continue;
      const d = Math.sqrt(dist2(p,u));
      if (d-u.radius > to) continue;
      // Somebody who has only just come out behind the front.
      if (d+u.radius < from-.5) { p.passed.push(u.id); continue; }
      // Whoever flies is above it.
      if (aloft(u) || !inside(p,u)) continue;
      p.passed.push(u.id);
      if (!p.arc) stun(b,u,p.source.spec.surge?.stun ?? 0);
      else {
        if (p.source.spec.wave) numb(b,u,p.source.spec.wave);
        wound(b,u,p.source,p.damage,p.source.spec.pierce,p.source);
      }
    }
  }
  b.pulses = b.pulses.filter(p => p.reach < p.far);
}
