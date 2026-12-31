import { CELL, X, Z, clamp, dist2, type Kind, type Point, type Side } from './arsenal';
import { HANG, IGNITION, attitude, level, type Attitude, type Flight as Path } from './ballistic';
import { STEP, alive, aloft, seenBy, type Actor, type Battle } from './battle';
import { expose, wound } from './combat';
import { submerged } from './sight';

// The two trucks with ballistic missiles. They have no gun and never fire by
// themselves. The player picks a point, the truck stands still, raises its
// missiles, lets go of them and folds up again.

// What it is up to: where the missiles are to land, how many are still to go
// and when the next one does. Without any left it waits for the last one to
// get clear.
export type Siege = Point & { left: number; next: number };
// A missile in the air belongs to nobody. It lands whatever becomes of its truck.
// `sighted` tells whether the player has got to see one of the enemy yet.
export type Flight = Path & { id: number; side: Side; kind: Kind; source: Actor; damage: number; pierce: number; splash: number; lit: boolean; warned: boolean; sighted?: boolean };

// Everybody else sees what is fired out in the dark. A launch would tell where
// the truck stands long before the missile has done any harm, and everybody
// would be gone by the time it comes down: whoever cannot see the truck gets to
// see nothing of it before it flies over ground in his sight or is about to hit
// something there.
export const unseen = (f: Flight) => !!f.side && !f.sighted;
const RIDE = level();
const spot = (b: Battle, f: Flight) => {
  if (!f.side || f.sighted) return;
  if (b.time >= f.end-FOREWARNING && b.lit({ x:f.tx, z:f.tz }) || b.lit(poised(f,b.time,1,RIDE))) f.sighted = true;
};

// Whoever is below hears of it this many seconds before the impact and no sooner.
export const FOREWARNING = 3;
// Seconds the launcher stays up after the last missile has left.
const CLEAR = 1.7;

// Where the tubes stand once raised, as metres behind the middle of the truck
// and to its left, and how high the foot of a missile is.
const TUBES: Partial<Record<Kind, readonly (readonly [back: number, side: number, y: number])[]>> = {
  scud: [[-2.7,0,.76]], eagle: [[-3.04,.316,1.02],[-3.04,-.316,1.02]],
};
// Half the length of a missile.
export const HALVES: Partial<Record<Kind, number>> = { scud:2.29, eagle:1.97 };
// Seen from far away the truck is drawn larger than it is. So is its missile,
// which has to leave the tube where that is drawn: this moves the foot of one
// that has only just left and is `fit` times its size.
export function seated<P extends Point & { y: number; way: number }>(f: Flight, p: P, fit: number) {
  const k = (fit-1)*clamp(1-p.way/9,0,1), a = f.source;
  p.x += (f.x-a.x)*k; p.y += (f.y-a.ground)*k; p.z += (f.z-a.z)*k;
  return p;
}
export const poised = (f: Flight, now: number, fit: number, out: Attitude) => seated(f,attitude(f,now,out),fit);
export function tubeOf(a: Actor, i: number) {
  const list = TUBES[a.kind]!, [back,side,y] = list[i%list.length], sin = Math.sin(a.yaw), cos = Math.cos(a.yaw);
  return { x:a.x+sin*back+cos*side, z:a.z+cos*back-sin*side, y:a.ground+y };
}

// From the tube to the ground, over so many metres.
export function flightTime(a: Actor, far: number) {
  const {quick,long,span} = a.spec.launcher!;
  return Math.max(quick-1.1,quick+(far/CELL-10)/(span-10)*(long-quick));
}

// Raised, on the way up or down: nobody drives off with a missile in the air.
export const deployed = (a: Actor) => !!a.spec.launcher && (!!a.siege || a.posture > 0);
// Raising it can still be called off as long as nothing has left.
export const pending = (a: Actor) => !!a.siege && a.siege.left === a.spec.rounds;
export const charged = (a: Actor) => !!a.spec.launcher && alive(a) && !a.cooldown && !a.stun && !a.aboard && (!a.siege || pending(a));

export function siegeError(b: Battle, a: Actor, p: Point) {
  if (a.noFire) return 'Đang ngừng bắn';
  if (a.stun) return 'Đang bị choáng';
  if (a.cooldown) return 'Còn ' + Math.ceil(a.cooldown) + ' giây nạp tên lửa';
  if (!charged(a)) return 'Đang phóng';
  if (Math.abs(p.x) > X || Math.abs(p.z) > Z) return 'Ngoài biên chiến trường';
  if (dist2(a,p) > a.spec.range**2) return 'Ngoài tầm bắn';
  return b.charted(p,a.side) ? '' : 'Cần trinh sát vùng tối trước khi phóng';
}
// Chosen again before the launch, the point just moves.
export function besiege(b: Battle, a: Actor, p: Point) {
  const error = siegeError(b,a,p);
  if (error) return error;
  a.siege = { x:p.x, z:p.z, left:a.spec.rounds, next:0 };
  a.order = a.next = a.detour = a.quest = a.anchor = a.board = null;
  if (a.stance === 'silent') a.stance = 'free';
  a.moving = false;
  return '';
}
export function abandon(a: Actor) { if (pending(a)) a.siege = null; }

function launch(b: Battle, a: Actor, s: Siege) {
  const {spec} = a, tube = spec.rounds-s.left, p = tubeOf(a,tube), far = Math.sqrt(dist2(p,s));
  b.flights.push({ ...p, tx:s.x, tz:s.z, start:b.time, end:b.time+flightTime(a,far), tube:spec.rounds > 1 ? tube : -1, yaw:a.yaw,
    id:++b.serial, side:a.side, kind:a.kind, source:a, damage:spec.damage/spec.rounds*(1+a.fury), pierce:spec.pierce, splash:spec.splash, lit:false, warned:false, sighted:seenBy(a,0) });
  a.hidden = false;
  expose(b,a);
  if (seenBy(a,0)) b.effects.push({ type:'shot', ...p, gun:'ballistic', kind:a.kind, side:a.side, arm:tube, size:1, bearing:a.yaw, open:true });
  if (s.left === spec.rounds) a.cooldown = spec.cycle;
  s.left--;
  s.next = b.time+(s.left ? spec.gap : CLEAR);
}

// Runs the launcher. True while it keeps the truck where it is.
export function operate(b: Battle, a: Actor) {
  const {launcher} = a.spec, s = a.siege;
  if (!launcher) return false;
  // Nothing on board works. Whatever is still in its tube stays there.
  if (a.stun) { if (s && !pending(a)) a.siege = null; return true; }
  if (!s && !a.posture) return false;
  a.posture = clamp(a.posture+STEP/(s ? launcher.erect : -launcher.erect),0,1);
  if (!s) return a.posture > 0;
  if (a.noFire && pending(a)) a.siege = null;
  else if (a.posture === 1 && b.time >= s.next) { if (s.left) launch(b,a,s); else a.siege = null; }
  return true;
}

export function advanceFlights(b: Battle) {
  if (!b.flights.length) return;
  for (const f of b.flights) {
    spot(b,f);
    if (!f.lit && b.time >= f.start+IGNITION) {
      f.lit = true;
      const p = tubeSpot(f);
      if (!unseen(f)) b.effects.push({ type:'ignite', ...p, gun:'ballistic', kind:f.kind, side:f.side, size:1, open:true });
    }
    if (!f.warned && b.time >= f.end-FOREWARNING) {
      f.warned = true;
      const mark = { x:f.tx, z:f.tz };
      // One siren is enough for a pair.
      if (f.side && b.explored(mark) && !b.flights.some(o => o !== f && o.side && o.warned && Math.abs(o.tx-f.tx)+Math.abs(o.tz-f.tz) < 1)) {
        b.effects.push({ type:'alarm', ...mark, y:0, size:f.splash, side:f.side, seen:true, open:true });
        b.notify('Tên lửa địch sắp rơi xuống!',FOREWARNING);
      }
    }
    if (b.time >= f.end) land(b,f);
  }
  b.flights = b.flights.filter(f => b.time < f.end);
}
const tubeSpot = (f: Flight) => ({ x:f.x, z:f.z, y:f.y+HANG });

// Everything within the first part of the blast takes all of it. From there on
// it falls off, down to half of it at the edge.
const CORE = .4, EDGE = .5;
export const share = (d: number, splash: number) => d >= splash ? 0 : 1-(1-EDGE)*clamp((d/splash-CORE)/(1-CORE),0,1);
export function land(b: Battle, f: Flight) {
  const p = { x:f.tx, z:f.tz }, wet = b.field.afloat(p.x,p.z);
  b.land.batter(p,f.splash*.85,1,.5,b.time);
  b.effects.push({ type:'impact', ...p, y:wet ? .1 : .25+b.field.height(p.x,p.z), gun:'ballistic', kind:f.kind, side:f.side, size:f.splash, wet, force:1, open:!unseen(f) });
  for (const u of [...b.actors]) {
    if (!alive(u) || aloft(u) || submerged(u) || !f.source.spec.hits[u.spec.group] && !u.spec.air) continue;
    const power = share(Math.max(0,Math.sqrt(dist2(u,p))-u.radius),f.splash);
    if (power) wound(b,u,f.source,f.damage*power,f.pierce,null,true);
  }
}

// What this would do to somebody, for whoever weighs up a shot.
export const toll = (a: Actor, u: Actor, d: number) => a.spec.damage*share(Math.max(0,d-u.radius),a.spec.splash)*100/(100+u.spec.armor*(1-a.spec.pierce));
