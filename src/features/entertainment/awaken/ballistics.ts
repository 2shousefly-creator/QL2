import { SPECS, clamp, world, type Gun, type Kind } from './arsenal';
import type { Shot } from './battle';

// How every round gathers or loses speed on its way, from what real ones do.
// A shell gets all of its speed in the barrel. From the muzzle on the air only
// slows it down and gravity bends its path, so it never surges ahead again. A
// missile leaves its tube slowly and its motor pushes until the air pushes
// back as hard. All of them take as long as the battle reckons with over the
// usual distance of their weapon, so nothing here makes a gun stronger.

// `out` is the speed a missile leaves with, as a share of its top speed. It
// coasts for `wait` until the motor lights. The motor pushes hardest at first
// and brings it close to full speed within another `burn`. Both are shares of
// the time a usual flight takes.
interface Thrust { out: number; wait: number; burn: number }
const boost = (out: number, wait: number, burn: number): Thrust => ({ out, wait, burn });
const THRUST: Partial<Record<Kind, Thrust>> = {
  // Thrown out by a charge, then the rocket motor cuts in.
  scorpion:boost(.34,.1,.4), tyr:boost(.2,.2,.42),
  // Off a rail under their own power, heavy or in a flash.
  porcupine:boost(.16,0,.68), artemis:boost(.3,0,.3), sam:boost(.14,.06,.6),
  // Let go first and lit once clear of the wing.
  hawk:boost(.22,.12,.45), horus:boost(.26,.08,.45), dragonfly:boost(.36,0,.36),
  // The heaviest of all hardly wants to leave its launcher.
  salamander:boost(.07,0,1), octopus:boost(.24,0,.4), apollo:boost(.2,0,.5),
  atlas:boost(.22,.06,.5), neptune:boost(.16,.1,.45), bastion:boost(.14,.08,.62), seraphim:boost(.2,0,.8),
};
const PLAIN = boost(.22,.05,.5), SWIM = boost(.5,0,.6), BUZZ = boost(.3,0,.7), COLD = boost(.16,.16,.6);
const MOTORS: ReadonlySet<Gun> = new Set<Gun>(['rocket','plasma','salvo','fusion','cruise','nova','drone','torpedo']);
const thrust = (kind: Kind, gun: Gun) => gun === 'torpedo' ? SWIM : gun === 'drone' ? BUZZ : gun === 'cruise' ? COLD : THRUST[kind] ?? PLAIN;

// The distance over which a missile keeps the average speed of its weapon.
function usual(kind: Kind, gun: Gun) {
  const {range,airDefense,cruise,tubes,gun:main} = SPECS[kind];
  return .75*(gun === 'drone' ? world(9) : gun === main || kind === 'tower' ? range : gun === 'cruise' ? cruise?.range ?? range :
    gun === 'torpedo' ? tubes?.range ?? range : airDefense?.range ?? range);
}

// The way covered after `u`, both as shares of a usual flight at top speed.
// Thrust against drag: what is missing from the top speed dies away.
const run = ({out,wait,burn}: Thrust, u: number) => {
  const v = u-wait, b = burn/2;
  return v <= 0 ? out*u : out*wait+v-(1-out)*b*(1-Math.exp(-v/b));
};
const until = (t: Thrust, way: number) => {
  const {out,wait,burn} = t;
  if (way <= out*wait) return way/out;
  // It only ever gets faster, so this closes in from above.
  let u = way+(1-out)*(wait+burn/2);
  for (let i=0;i<6;i++) u -= (run(t,u)-way)/(1-(1-out)*Math.exp(-(u-wait)/(burn/2)));
  return u;
};

// Metres flown `age` seconds after launch by a round that averages `speed`.
export function travel(kind: Kind, gun: Gun, speed: number, age: number) {
  const t = thrust(kind,gun), far = usual(kind,gun);
  return far*run(t,Math.max(0,age)*speed/far)/run(t,1);
}
export function timeFor(kind: Kind, gun: Gun, speed: number, distance: number) {
  if (!MOTORS.has(gun)) return distance/speed;
  const t = thrust(kind,gun), far = usual(kind,gun);
  return far/speed*until(t,distance/far*run(t,1));
}

// How much the air slows a round down on its way: it arrives with e^-drag of
// the speed it had at the muzzle. Light bullets lose the most.
const DRAG: Partial<Record<Gun, number>> = { burst:.5, sniper:.24, cannon:.34, pulse:.2, naval:.34, grenade:.3, howitzer:.5 };
// The curve of a shell under gravity and drag, as a share of its height. `t`
// is the ground it has covered, which is also how its height above the line
// from the muzzle to the target follows from the time: it climbs in a long
// slant and comes down steeper, at the pace gravity gives it.
interface Bow { drag: number; first: number; top: number }
const BOWS = new Map<Gun, Bow>();
function bow(gun: Gun): Bow {
  let b = BOWS.get(gun);
  if (!b) {
    const drag = DRAG[gun] ?? .02, first = (1-Math.exp(-drag))/drag;
    BOWS.set(gun,b = { drag, first, top:(1-first)/(1-Math.exp(-drag))+Math.log(first)/drag });
  }
  return b;
}
const lobbed = (s: Shot) => !MOTORS.has(s.gun);
// Height above the straight line, and how fast it changes along the way.
export function loft(s: Shot, t: number) {
  if (!s.arc) return 0;
  if (!lobbed(s)) return s.arc*4*t*(1-t);
  const {drag,top} = bow(s.gun);
  return s.arc*(t+Math.log(1-t*(1-Math.exp(-drag)))/drag)/top;
}
export function climb(s: Shot, t: number) {
  if (!s.arc) return 0;
  if (!lobbed(s)) return s.arc*4*(1-2*t);
  const {drag,first,top} = bow(s.gun);
  return s.arc*(1-first/(1-t*(1-Math.exp(-drag))))/top;
}

// The bow of a cruise missile: straight up out of the hull, over and down.
export const cruise = (t: number) => {
  const v = 1-t, rise = v*v*v, bend = 3*v*v*t, dive = 3*v*t*t, end = t*t*t;
  return { far:dive*.74+end, from:rise+bend, to:dive+end, up:bend+dive };
};
// Under its own power a missile is as fast through a bend as on the straight,
// so its pace is measured along the curve, not over the ground. Gives the
// place on the path at which a share of its length lies behind.
const PARTS = 24;
interface Path { wide: number; low: number; high: number; arc: number; way: Float32Array }
const paths = new WeakMap<Shot, Path>();
function measured(s: Shot) {
  const wide = Math.hypot(s.toX-s.fromX,s.toZ-s.fromZ), {fromY:low,toY:high,arc} = s;
  let p = paths.get(s);
  if (p && p.wide === wide && p.low === low && p.high === high && p.arc === arc) return p.way;
  if (!p) paths.set(s,p = { wide, low, high, arc, way:new Float32Array(PARTS+1) });
  Object.assign(p,{ wide, low, high, arc });
  let x = 0, y = low;
  for (let i=1;i<=PARTS;i++) {
    const t = i/PARTS, c = s.gun === 'cruise' ? cruise(t) : null;
    const u = wide*(c ? c.far : t), v = c ? low*c.from+high*c.to+arc*c.up : low+(high-low)*t+loft(s,t);
    p.way[i] = p.way[i-1]+Math.hypot(u-x,v-y);
    x = u; y = v;
  }
  return p.way;
}
function along(s: Shot, share: number) {
  const way = measured(s), far = share*way[PARTS];
  let i = 1;
  while (i < PARTS && way[i] < far) i++;
  return (i-1+(far-way[i-1])/(way[i]-way[i-1] || 1))/PARTS;
}

// How far along its path a round is.
export function progress(s: Shot, age: number) {
  const x = clamp(age/s.duration,0,1), {gun,source:{kind}} = s;
  if (MOTORS.has(gun)) {
    const t = thrust(kind,gun), k = s.speed/usual(kind,gun), share = run(t,x*s.duration*k)/run(t,s.duration*k);
    return s.arc && share > 0 && share < 1 ? along(s,share) : share;
  }
  const drag = DRAG[gun];
  return drag ? (1-Math.exp(-drag*x))/(1-Math.exp(-drag)) : x;
}

// How much faster than its average a round flies at the moment.
const STEP = .004;
export function haste(s: Shot, age: number) {
  if (s.mode === 'guided') return (travel(s.source.kind,s.gun,s.speed,age+STEP)-travel(s.source.kind,s.gun,s.speed,Math.max(0,age-STEP)))/((Math.min(age,STEP)+STEP)*s.speed);
  const a = clamp(age-STEP,0,s.duration-2*STEP), b = Math.max(a+STEP,Math.min(s.duration,age+STEP));
  return (progress(s,b)-progress(s,a))/(b-a)*s.duration;
}

// Seconds from the launch to the moment the motor lights.
export const ignition = (s: Shot) => MOTORS.has(s.gun) ? thrust(s.source.kind,s.gun).wait*usual(s.source.kind,s.gun)/s.speed : 0;
// How hard the motor burns: not at all while the missile coasts, hardest right
// after it has lit.
export function burning(s: Shot, age: number) {
  const t = age-ignition(s);
  return t < 0 ? 0 : 1+.55*Math.exp(-t*7);
}
