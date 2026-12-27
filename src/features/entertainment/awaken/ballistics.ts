import { SPECS, clamp, world, type Gun, type Kind } from './arsenal';
import type { Shot } from './battle';

// How every round gathers or loses speed on its way. A missile leaves its tube
// slowly, its motor lights and it surges ahead. A shell is fastest at the
// muzzle. Both take as long as the battle reckons with over the usual distance
// of their weapon, so nothing here makes a gun stronger or weaker.

// `out` is the speed a missile leaves with, as a share of its top speed. It
// coasts for `wait` until the motor lights and is at full speed after another
// `burn`. Both are shares of the time a usual flight takes.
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
const run = ({out,wait,burn}: Thrust, u: number) => {
  const v = u-wait;
  return out*u+(1-out)*(v <= 0 ? 0 : v < burn ? v*v/(2*burn) : v-burn/2);
};
const until = ({out,wait,burn}: Thrust, way: number) => {
  if (way <= out*wait) return way/out;
  const a = (1-out)/(2*burn), v = (Math.sqrt(out*out+4*a*(way-out*wait))-out)/(2*a);
  return v <= burn ? wait+v : way+(1-out)*(wait+burn/2);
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

// How far along its path a round is. The air slows a shell down from the
// moment it leaves the barrel; one that is lobbed hangs near the top of its
// arc and comes down hard.
const DRAG: Partial<Record<Gun, number>> = { burst:.24, cannon:.3, sniper:.16, naval:.12 };
const HANG: Partial<Record<Gun, number>> = { howitzer:.55, grenade:.4, naval:.24 };
export function progress(s: Shot, age: number) {
  const x = clamp(age/s.duration,0,1), {gun,source:{kind}} = s;
  if (MOTORS.has(gun)) {
    const t = thrust(kind,gun), k = s.speed/usual(kind,gun);
    return run(t,x*s.duration*k)/run(t,s.duration*k);
  }
  return x+(DRAG[gun] ?? 0)*x*(1-x)+(HANG[gun] ?? 0)/(2*Math.PI)*Math.sin(2*Math.PI*x);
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
