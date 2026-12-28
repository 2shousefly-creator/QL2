import { BOW_GUNS, LAUNCH_TIME, LOFT, SPECS, clamp, mounts, racks, shortTurn, volley, type Faction, type Gun, type Kind, type Mount } from './arsenal';
import { TALL, rising } from './warhead';
import { elevation, progressOf, type Actor } from './battle';
import { Armature, RISING, STANDING, type Ends, type Rig, type Spans, type Vec } from './rig';

// How a unit is drawn right now. Everything here is in model space, with the
// muzzle towards +z, the left hand towards +x and the ground at y 0.
export type Frame = { now: number; yaw: number; aim: number; fit: number; dying: number };

// What the picture remembers between frames: distances rolled, springs and
// how far each change of posture has come.
export const memory = () => ({
  at: -1, x: 0, z: 0, yaw: 0, facing: 0, speed: 0, accel: 0, turn: 0, left: 0, right: 0, cycle: 0,
  run: 0, aimed: 0, dig: 0, tip: 0, open: 0, veil: 0, depth: 0, lift: 0, low: 0, still: 0, pitch: 0, pitching: 0, roll: 0, rolling: 0,
  fired: 0, shots: new Float64Array(12).fill(-9), spin: 0, loaded: 1, tilt: 0, sky: 0, climb: 0,
});
export type Memory = ReturnType<typeof memory>;
const ease = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const towards = (from: number, to: number, dt: number, rate: number) => from + (to - from) * (1 - Math.exp(-dt * rate));
const wrap = (n: number) => n - Math.floor(n);

// Weight of a shot on the vehicle that fires it.
const SHOVE: Partial<Record<Kind, number>> = {
  coyote: .1, armadillo: .8, jaguar: 1.2, porcupine: .3, mammoth: 2.1, salamander: 1.1, heimdall: .14, mars: 1.25, zeus: 2.1,
  artemis: .4, apollo: .5, triton: .1, njord: .7, octopus: .4, piranha: .35, horus: .5, dragonfly: .2, atlas: .35, leviathan: .12, seraphim: .3,
};
// Outriggers bite first and the barrel rises after them. Packing up runs the
// other way round.
const dug = (lift: number) => ease(clamp(lift / .38, 0, 1));
const raised = (lift: number) => ease(clamp((lift - .26) / .74, 0, 1));
// How far a carriage raises its barrel or launcher to fire.
const RAISE: Partial<Record<Kind, number>> = { mammoth: .82, apollo: .72, salamander: .5, octopus: .7 };
// Rails for homing missiles point where the round will climb.
const RAILS = new Set<Kind>(['porcupine', 'artemis', 'sam']);
// How launchers wait for the next aircraft.
const REST: Partial<Record<Kind, number>> = { sam: .72, bastion: .5, neptune: .34, atlas: 0 };
// The angle at which a weapon at some height looks at its target. Long
// barrels of a post tip about an axle well ahead of its middle.
function angle(a: Actor, u: Actor, height: number, rails: boolean) {
  const flat = Math.max(1.5, Math.hypot(u.x - a.x, u.z - a.z) - (a.kind === 'bunker' ? 1.95 : a.kind === 'tower' ? 1 : 0));
  const rise = elevation(u) + u.spec.height * .5 - elevation(a) - height + (rails ? Math.min(12, LOFT * flat) : 0);
  return Math.atan2(rise, flat);
}
function tilt(a: Actor) {
  if (!a.mark) return a.kind === 'sam' ? REST.sam! : 0;
  const mount = a.kind === 'tower' ? mounts.towers[a.faction] : a.kind === 'bunker' ? mounts.bunkers[a.faction] : mounts[a.kind];
  // Guns under an aircraft look down as steeply as they have to.
  return clamp(angle(a, a.mark, mount?.height ?? a.spec.height * .7, RAILS.has(a.kind)), a.spec.air ? -1.3 : a.kind === 'sam' ? .3 : a.kind === 'bunker' ? -.3 : -.6, a.kind === 'bunker' ? .4 : 1.15);
}
// The same for a launcher that picks its own targets.
const climb = (a: Actor) => a.flier ? clamp(angle(a, a.flier, racks[a.kind]?.height ?? a.spec.height * .7, true), .1, 1.15) : REST[a.kind] ?? 0;

function observe(m: Memory, a: Actor, x: number, z: number, f: Frame) {
  if (m.at < 0 || f.now < m.at || f.now - m.at > 1.5) {
    m.at = f.now; m.x = x; m.z = z; m.yaw = f.yaw; m.facing = a.moving ? f.yaw : f.aim;
    m.speed = m.accel = m.turn = m.pitching = m.rolling = m.pitch = m.roll = 0;
    m.run = Number(a.moving); m.fired = a.fired; m.aimed = Number(!!a.target); m.dig = Number(a.digging > 0);
    m.depth = Number(a.hidden); m.lift = a.posture; m.veil = 1 - a.posture; m.tilt = tilt(a); m.climb = climb(a); m.sky = a.sky; m.still = m.low = 0;
    return 0;
  }
  const dt = Math.min(.1, f.now - m.at);
  if (dt <= 0) return 0;
  const step = ((x - m.x) * Math.sin(f.yaw) + (z - m.z) * Math.cos(f.yaw)) / f.fit, turned = shortTurn(f.yaw - m.yaw);
  const speed = Math.abs(step) < 3 ? step / dt : 0, before = m.speed;
  m.speed = towards(m.speed, speed, dt, 9);
  m.accel = towards(m.accel, (m.speed - before) / dt, dt, 8);
  m.turn = towards(m.turn, turned / dt, dt, 9);
  const track = turned * a.box.width / f.fit * .9;
  m.left += step - track;
  m.right += step + track;
  m.x = x; m.z = z; m.yaw = f.yaw; m.at = f.now;
  if (a.fired !== m.fired) {
    m.shots[((a.fired % 12) + 12) % 12] = f.now;
    m.fired = a.fired;
    const push = SHOVE[a.kind] ?? 0, side = f.aim - f.yaw;
    m.pitching -= push * Math.cos(side);
    m.rolling += push * Math.sin(side);
  }
  // Springs of the suspension, or the give of a hull in the air or on water.
  const stiff = a.spec.air ? 26 : 90, damp = a.spec.air ? 5 : 9;
  for (let i = 0; i < 3; i++) {
    const h = dt / 3;
    m.pitching += (-stiff * (m.pitch + clamp(m.accel * .012, -.06, .06)) - damp * m.pitching) * h;
    m.rolling += (-stiff * (m.roll + clamp(m.turn * m.speed * .012, -.06, .06)) - damp * m.rolling) * h;
    m.pitch = clamp(m.pitch + m.pitching * h, -.2, .2);
    m.roll = clamp(m.roll + m.rolling * h, -.2, .2);
  }
  const engaged = !!a.target || f.now - a.lastFire < 1.4;
  m.run = towards(m.run, a.moving && Math.abs(m.speed) > .15 ? 1 : 0, dt, 11);
  m.aimed = towards(m.aimed, engaged && !a.digs.length ? 1 : 0, dt, engaged ? 15 : 7);
  // Launchers follow an aircraft smoothly and sink back once the sky is clear.
  m.tilt = towards(m.tilt, a.mark || !engaged ? tilt(a) : m.tilt, dt, a.mark ? 13 : 4);
  m.climb = towards(m.climb, climb(a), dt, a.flier ? 11 : 3);
  m.sky += shortTurn(a.sky - m.sky) * (1 - Math.exp(-dt * 22));
  m.dig = clamp(m.dig + (a.digging > 0 ? dt : -dt) / .5, 0, 1);
  m.depth = towards(m.depth, a.hidden ? 1 : 0, dt, 1.7);
  m.lift = towards(m.lift, a.posture, dt, 14);
  // The disguise comes off while the crew runs to the guns.
  m.veil = m.lift > .995 ? 0 : 1 - m.lift;
  // Riflemen who hold their ground in a fight go down on one knee, every
  // other man, so a squad fires in two ranks.
  m.still = a.moving ? 0 : m.still + dt;
  const kneels = (a.kind === 'lynx' || a.kind === 'ares') && a.id % 2 === 1 && !!a.target && m.still > .5;
  m.low = clamp(m.low + (kneels ? dt / .6 : -dt / (a.moving ? .25 : .5)), 0, 1);
  m.loaded = towards(m.loaded, a.reload < a.spec.cycle * .34 ? 1 : 0, dt, a.reload < a.spec.cycle * .34 ? 6 : 60);
  // A man on the move turns his body as far as it takes to hold the weapon on
  // the target, and his legs carry him sideways or backwards.
  const aside = shortTurn(f.aim - f.yaw), facing = a.moving ? f.yaw + Math.sign(aside) * Math.max(0, Math.abs(aside) - .8) : f.aim;
  m.facing += clamp(shortTurn(facing - m.facing), -dt * 11, dt * 11);
  return dt;
}

// ---------------------------------------------------------------- soldiers
// A stance is one list of numbers, so any two can be blended.
const HIP = 0, CHEST = 5, HEAD = 8, LEFT = 10, RIGHT = 14, KNEES = 18, GUN = 24, HANDS = 30, SIZE = 38;
type Stance = Float64Array;
type Parts = {
  hip?: readonly number[]; chest?: readonly number[]; head?: readonly number[]; left?: readonly number[]; right?: readonly number[];
  knees?: readonly number[]; gun?: readonly number[]; hands?: readonly number[];
};
function stance(p: Parts, base?: Stance): Stance {
  const s = base ? base.slice() : new Float64Array(SIZE);
  for (const [at, list] of [[HIP, p.hip], [CHEST, p.chest], [HEAD, p.head], [LEFT, p.left], [RIGHT, p.right], [KNEES, p.knees], [GUN, p.gun], [HANDS, p.hands]] as const)
    if (list) s.set(list, at);
  return s;
}
function blend(out: Stance, to: Stance, t: number, from = 0, end = SIZE) {
  if (t > 0) for (let i = from; i < end; i++) out[i] += (to[i] - out[i]) * t;
}
// A change of posture passes through the stances a body passes through: a man
// lies down by crouching, kneeling and stretching out his legs. Each entry
// is reached at its share of the time.
type Track = readonly (readonly [at: number, stance: Stance])[];
function follow(p: Stance, track: Track, t: number) {
  if (t <= 0) return;
  let from = 0;
  for (const [n, [at, to]] of track.entries()) {
    if (t < at || n === track.length - 1) {
      if (n) p.set(track[n - 1][1]);
      blend(p, to, ease(clamp((t - from) / (at - from), 0, 1)));
      return;
    }
    from = at;
  }
}
// Lengths are for a figure whose hip joints are .76 above the ground.
// hip: drop, shift, pitch, yaw, roll. feet: x, y, z, pitch.
// gun: x, y, z, pitch, yaw, roll. hands: free, x, y, z for left then right.
const STAND = stance({ hip: [-.015, 0, 0, -.3, 0], chest: [.05, .1, 0], left: [.13, .09, .1, 0], right: [-.14, .09, -.09, 0],
  knees: [.25, 0, 1, -.25, 0, 1], gun: [-.05, .93, .22, .42, .62, 0] });
type Style = { idle: Stance; run: Stance; aim: Stance; down?: Track; low?: Track; high?: Stance };
// Weight on the left foot, the right one sliding back, weapon in both hands.
const DIP = stance({ hip: [-.2, -.03, .14, -.32, 0], chest: [.2, .05, 0], left: [.16, .09, .25, 0], right: [-.16, .13, -.3, .75],
  knees: [.22, .2, 1, -.24, -.3, 1], head: [.1, .05], gun: [-.12, .95, .24, .22, .2, .05] }, STAND);
// Down on the right knee with the left foot planted ahead.
const KNEE: Parts = { hip: [-.335, -.02, .04, -.42, 0], chest: [.05, .1, 0], left: [.17, .09, .3, 0], right: [-.16, .13, -.4, 1.15], knees: [.2, .5, 1, -.1, -1, .7] };
const rifle: Style = {
  idle: STAND,
  run: stance({ chest: [.18, .05, 0], gun: [-.07, .97, .25, -.38, .8, .1] }, STAND),
  aim: stance({ hip: [-.045, 0, .05, -.5, 0], chest: [.12, -.08, 0], left: [.12, .09, .2, 0], right: [-.17, .09, -.2, 0],
    head: [.05, .05], gun: [-.09, 1.13, .23, 0, 0, 0] }, STAND),
  low: [[.45, DIP], [1, stance({ ...KNEE, chest: [.14, -.06, 0], head: [.05, .05], gun: [-.09, .8, .24, 0, 0, 0] })]],
};
const launcher: Style = {
  // The tube rides on the right shoulder. The trigger grip hangs well ahead
  // of it, so the arm has room to bend, and the left shoulder comes forward to
  // bring the other hand to the front grip. At rest that arm hangs down.
  idle: stance({ chest: [.03, -.2, 0], gun: [-.18, 1.34, .27, -.36, .06, 0], hands: [1, .3, .75, .07, 0, 0, 0, 0] }, STAND),
  run: stance({ chest: [.12, -.3, 0], gun: [-.18, 1.3, .29, -.16, .04, 0] }, STAND),
  aim: stance({ chest: [.05, -.24, 0], gun: [-.175, 1.24, .28, 0, 0, 0], head: [.05, .1] }, STAND),
  down: [
    // Step forward and sink with the tube tipped up, touch down with the knee,
    // then bring the sight level.
    [.42, stance({ hip: [-.16, -.02, .12, -.36, 0], chest: [.12, -.22, 0], left: [.17, .12, .27, -.12], right: [-.15, .12, -.26, .6],
      knees: [.22, .3, 1, -.2, -.3, 1], gun: [-.18, 1.17, .42, -.2, .04, 0], head: [.08, .08] })],
    [.76, stance({ ...KNEE, hip: [-.355, -.02, .1, -.42, 0], chest: [.14, -.2, 0], gun: [-.175, .89, .41, .08, .02, 0], head: [.1, .08] })],
    [1, stance({ ...KNEE, chest: [.05, -.2, 0], gun: [-.175, .925, .335, 0, 0, 0], head: [.03, .08] })],
  ],
};
const sniper: Style = {
  idle: stance({ gun: [-.06, .9, .22, .3, .95, .1] }, STAND),
  run: stance({ chest: [.2, .05, 0], gun: [-.06, .93, .25, -.2, 1.05, .1] }, STAND),
  aim: stance({ gun: [-.09, 1.12, .23, 0, 0, 0] }, rifle.aim),
  down: [
    // Crouch and take the rifle in the right hand.
    [.24, stance({ hip: [-.24, -.05, .34, -.25, 0], chest: [.3, .06, 0], left: [.16, .09, .24, 0], right: [-.16, .13, -.3, .85],
      knees: [.3, .4, 1, -.26, -.4, 1], head: [.1, .05], gun: [-.17, .74, .3, .12, .16, .05], hands: [.55, .19, .42, .42, 0, 0, 0, 0] })],
    // Both knees down, the left hand on the ground ahead.
    [.48, stance({ hip: [-.41, -.14, .82, -.08, 0], chest: [.3, .04, 0], left: [.17, .12, -.5, 1.2], right: [-.17, .12, -.52, 1.2],
      knees: [.2, -1, .5, -.2, -1, .5], head: [.12, .05], gun: [-.17, .4, .42, .04, .06, .03], hands: [1, .2, .05, .46, 0, 0, 0, 0] })],
    // Kick the legs back and take the weight on that arm.
    [.76, stance({ hip: [-.5, -.38, 1.28, 0, 0], chest: [-.1, 0, 0], left: [.24, .1, -1.0, 1.4], right: [-.2, .09, -.92, 1.35],
      knees: [.5, -1, 0, -.4, -1, 0], head: [.05, .03], gun: [-.12, .27, .36, -.05, 0, 0], hands: [.9, .22, .05, .3, 0, 0, 0, 0] })],
    // Flat on the ground behind the bipod with the legs spread.
    [1, stance({ hip: [-.6, -.52, 1.5, 0, 0], chest: [-.24, 0, 0], left: [.3, .08, -1.18, 1.45], right: [-.26, .08, -1.16, 1.45],
      knees: [.6, -1, 0, -.6, -1, 0], gun: [-.09, .235, .33, 0, 0, 0], head: [.02, .02] })],
  ],
};
// Nobody shoots at an aircraft lying down.
sniper.high = rifle.low![1][1];
const hipfire: Style = {
  idle: stance({ gun: [-.17, .84, .2, .3, .35, 0] }, STAND),
  run: stance({ chest: [.16, .05, 0], gun: [-.17, .88, .22, .05, .5, 0] }, STAND),
  aim: stance({ hip: [-.09, -.02, -.02, -.45, 0], chest: [-.02, 0, 0], left: [.18, .09, .24, 0], right: [-.21, .09, -.22, 0],
    gun: [-.2, .87, .24, 0, 0, 0] }, STAND),
};
// Whoever was held prisoner carries what is left to them in both arms.
const burden: Style = {
  idle: stance({ chest: [.08, .06, 0], head: [.06, .1], gun: [0, .86, .27, 0, 0, 0], hands: [1, .13, .86, .27, 1, -.13, .86, .27] }, STAND),
  run: stance({ chest: [.24, .02, 0], gun: [0, .92, .28, -.1, 0, 0], hands: [1, .13, .92, .28, 1, -.13, .92, .28] }, STAND),
  aim: stance({ gun: [0, .86, .27, 0, 0, 0], hands: [1, .13, .86, .27, 1, -.13, .86, .27] }, STAND),
};
const STYLES: Partial<Record<Kind, Style>> = { lynx: rifle, ares: rifle, scorpion: launcher, tyr: launcher, owl: sniper, vulcan: hipfire, captive: burden };
// Kneeling over a hole with the weapon slung across the back.
const DIG = stance({ hip: [-.41, -.06, .5, 0, 0], chest: [.62, 0, 0], left: [.15, .13, -.46, 1.2], right: [-.15, .13, -.44, 1.2],
  knees: [.15, -1, .6, -.15, -1, .6], head: [.75, 0], gun: [.02, .78, -.24, -.35, 1.3, 0], hands: [1, .13, .1, .5, 1, -.13, .1, .5] });
const DIGGING: Track = [[.45, DIP], [1, DIG]];
const FALLEN = [
  stance({ hip: [-.62, .1, -1.5, .3, .1], chest: [.05, .2, .1], left: [.2, .08, .86, -.7], right: [-.28, .09, .7, -.9],
    knees: [.8, 1, 0, -1, .8, 0], head: [-1.3, .5], gun: [-.62, .05, .1, 0, .9, 1.5], hands: [1, .62, .06, -.5, 1, -.5, .06, -.72] }),
  stance({ hip: [-.63, -.1, 1.52, -.3, -.1], chest: [.03, -.15, .1], left: [.24, .08, -.8, 1.4], right: [-.2, .08, -.88, 1.4],
    knees: [.9, -.4, 0, -1, -.2, 0], head: [1.35, .6], gun: [.5, .05, .55, 0, -.7, 1.5], hands: [1, .55, .06, .5, 1, -.42, .06, .62] }),
];

class Soldier {
  private hips: number; private chest: number; private head: number; private weapon: number;
  private gripL: number; private gripR: number; private mine: number; private round: number; private hands: [number, number];
  private armL; private armR; private legL; private legR; private feet: [number, number];
  private k: number;
  private now = new Float64Array(SIZE);
  private stride = new Float64Array(SIZE);
  private at: Vec = [0, 0, 0];
  private style: Style;
  constructor(private arm: Armature, private kind: Kind) {
    const { rig } = arm;
    [this.hips, this.chest, this.head, this.weapon, this.gripL, this.gripR, this.mine, this.round] =
      ['hips', 'chest', 'head', 'weapon', 'gripL', 'gripR', 'mine', 'round'].map(n => rig.find(n));
    this.armL = arm.limb('upL', 'foL', 'haL', -1); this.armR = arm.limb('upR', 'foR', 'haR', -1);
    this.legL = arm.limb('thL', 'shL', 'ftL', 1); this.legR = arm.limb('thR', 'shR', 'ftR', 1);
    this.hands = [rig.find('haL'), rig.find('haR')];
    this.feet = [rig.find('ftL'), rig.find('ftR')];
    this.k = this.legL ? rig.bones[this.legL.upper].at[1] / .76 : 1;
    this.style = STYLES[kind] ?? rifle;
  }

  // Feet stay planted while they carry the body and swing through the air on
  // the way back, so they never slide over the ground.
  private walk(m: Memory, f: Frame, dt: number) {
    // Which way the feet travel, seen from the hips.
    let way = shortTurn(f.yaw - m.facing), gear = 1;
    if (Math.abs(way) > 1.75) { way -= Math.sign(way) * Math.PI; gear = -1; }
    const s = this.stride, pace = Math.abs(m.speed) / this.k, jog = clamp((pace - 1.1) / 1.2, 0, 1);
    const length = clamp(.72 + pace * .44, .8, 2.05), planted = mix(.6, .4, jog), half = planted * length / 2;
    m.cycle = wrap(m.cycle + gear * m.speed / this.k * dt / length);
    for (const [at, shift, side] of [[LEFT, 0, 1], [RIGHT, .5, -1]] as const) {
      const p = wrap(m.cycle + shift);
      if (p < planted) {
        const t = p / planted;
        s[at + 1] = .09 + .05 * Math.max(0, t - .7) / .3;
        s[at + 2] = half - 2 * half * t;
        s[at + 3] = Math.max(0, t - .66) * 1.9 - Math.max(0, .14 - t) * 2;
      } else {
        const t = (p - planted) / (1 - planted);
        s[at + 1] = .1 + mix(.13, .34, jog) * Math.sin(Math.PI * t ** .72);
        s[at + 2] = -half + 2 * half * ease(t);
        s[at + 3] = mix(mix(.75, 1.15, jog), -.28, ease(t));
      }
      s[at] = side * mix(.11, .08, jog) + s[at + 2] * Math.sin(way);
      s[at + 2] *= Math.cos(way);
    }
    const swing = Math.sin(m.cycle * 2 * Math.PI + 1);
    s[HIP] = -.035 - .03 * jog + mix(.018, .04, jog) * Math.cos(m.cycle * 4 * Math.PI + .5);
    s[HIP + 1] = 0; s[HIP + 2] = mix(.03, .1, jog); s[HIP + 3] = -.16 * swing; s[HIP + 4] = .05 * swing;
    s.set([.2, 0, 1, -.2, 0, 1], KNEES);
    return swing;
  }

  pose(a: Actor, m: Memory, f: Frame, dt: number) {
    const { arm, now: p, style, k, at } = this;
    if (!this.armL || !this.armR || !this.legL || !this.legR) return;
    const swing = this.walk(m, f, dt), t = f.now + a.id * 1.7, calm = (1 - m.run) * (1 - m.aimed);
    p.set(style.idle);
    blend(p, style.run, m.run, CHEST);
    blend(p, style.aim, m.aimed, CHEST, LEFT);
    blend(p, style.aim, m.aimed, GUN);
    blend(p, style.aim, m.aimed * (1 - m.run), 0, CHEST);
    blend(p, style.aim, m.aimed * (1 - m.run), LEFT, GUN);
    blend(p, this.stride, m.run, 0, CHEST);
    blend(p, this.stride, m.run, LEFT, GUN);
    p[CHEST + 1] += m.run * .28 * swing;
    p[GUN + 1] += m.run * .025 * Math.cos(m.cycle * 4 * Math.PI) + .008 * Math.sin(t * 1.9);
    p[CHEST] += .02 * Math.sin(t * 1.9);
    // Look around while nothing happens.
    p[HEAD + 1] += calm * .75 * Math.sin(t * .43) * Math.max(0, Math.sin(t * .27));
    if (style.down) follow(p, style.down, m.lift > .995 ? 1 : m.lift);
    if (style.low) follow(p, style.low, m.low);
    if (style.high) blend(p, style.high, ease(clamp((m.tilt - .16) / .24, 0, 1)) * m.aimed * m.lift);
    // Recoil shoves the weapon and the shoulder behind it.
    const kick = a.kick * a.kick, heavy = this.kind === 'scorpion' || this.kind === 'tyr' ? 1.8 : this.kind === 'owl' ? 1.5 : .7;
    p[GUN + 2] -= .055 * kick * heavy; p[GUN + 3] -= .05 * kick * heavy; p[CHEST] -= .06 * kick * heavy;
    if (this.kind === 'vulcan' && f.now - a.lastFire < .8) { p[CHEST] += .03 * Math.sin(f.now * 31); p[GUN + 3] += .02 * Math.sin(f.now * 43); }
    p[CHEST] -= .12 * Math.max(0, a.hit - .3);
    // The upper body twists towards the target, the legs keep their course.
    const twist = clamp(shortTurn(f.aim - m.facing), -1.25, 1.25);
    p[HIP + 3] += twist * .2;
    if (m.dig > 0) {
      follow(p, DIGGING, m.dig > .995 ? 1 : m.dig);
      const reach = Math.sin(f.now * 7.5);
      p[HANDS + 2] += m.dig * .07 * reach; p[HANDS + 3] += m.dig * .06 * reach;
      p[HANDS + 6] -= m.dig * .07 * reach; p[HANDS + 7] -= m.dig * .06 * reach;
      p[CHEST] += m.dig * .06 * reach;
    }
    let turned = twist * (1 - m.dig);
    // The weapon swings up or down about the shoulder and the back leans
    // after it, so the muzzle looks straight at the target.
    const up = clamp(m.tilt, -.5, 1.05) * m.aimed * (1 - m.dig) * (f.dying ? 0 : 1);
    if (up) {
      const pivot = 1.18 + p[HIP], high = p[GUN + 1] - pivot, ahead = p[GUN + 2] - p[HIP + 1], sin = Math.sin(up), cos = Math.cos(up);
      p[GUN + 1] = pivot + high * cos + ahead * sin;
      p[GUN + 2] = p[HIP + 1] + ahead * cos - high * sin;
      p[GUN + 3] -= up;
      p[CHEST] -= up * .22;
      p[HEAD] -= up * .7;
    }
    if (f.dying) {
      const fall = clamp(f.dying / .55, 0, 1);
      blend(p, FALLEN[a.id % 2], fall * fall * (2.4 - 1.4 * fall));
      turned *= 1 - fall;
      p[HIP] += .16 * Math.sin(Math.PI * fall);
    }
    const hip = arm.rig.bones[this.hips].at;
    arm.set(this.hips, 0, p[HIP] * k, p[HIP + 1] * k, p[HIP + 2], p[HIP + 3], p[HIP + 4]);
    const flat = Math.cos(p[HIP + 2]);
    arm.set(this.chest, 0, 0, 0, p[CHEST], p[CHEST + 1] - p[HIP + 3] * .6 * flat + turned * .8 * flat, p[CHEST + 2]);
    // The head keeps its own aim whatever the spine does.
    arm.set(this.head, 0, 0, 0, p[HEAD] - (p[HIP + 2] + p[CHEST]) * .95, (p[HEAD + 1] - (p[CHEST + 1] + p[HIP + 3] * .4)) * flat);
    for (const [i, leg] of [this.legL, this.legR].entries()) {
      const q = i ? RIGHT : LEFT, n = KNEES + i * 3;
      arm.reach(leg, p[q] * k, p[q + 1] * k, p[q + 2] * k, p[n], p[n + 1], p[n + 2], at);
      arm.put(this.feet[i], at[0], at[1], at[2], p[q + 3], i ? -.14 : .14);
    }
    const s = Math.sin(turned), c = Math.cos(turned), gx = p[GUN] * k, gz = p[GUN + 2] * k;
    arm.put(this.weapon, gx * c + gz * s, p[GUN + 1] * k, gz * c - gx * s, p[GUN + 3], p[GUN + 4] + turned, p[GUN + 5]);
    for (const [i, limb] of [this.armL, this.armR].entries()) {
      const q = HANDS + i * 4, free = p[q], grip = i ? this.gripR : this.gripL, side = i ? -1 : 1;
      if (free < 1) arm.spot(grip, at); else at[0] = at[1] = at[2] = 0;
      const x = mix(at[0], p[q + 1] * k, free), y = mix(at[1], p[q + 2] * k, free), z = mix(at[2], p[q + 3] * k, free);
      arm.reach(limb, x, y, z, side * .75, -.8, -.45, at);
      arm.put(this.hands[i], at[0], at[1], at[2], p[GUN + 3] * (1 - free) + free, (p[GUN + 4] + turned) * (1 - free));
    }
    if (this.mine >= 0) { if (m.dig > .5) arm.put(this.mine, 0, .06, .5 * k + hip[2]); else arm.hide(this.mine); }
    if (this.round >= 0 && m.loaded < .98) arm.set(this.round, 0, 0, 0, 0, 0, 0, Math.max(.001, m.loaded));
  }
}

// ---------------------------------------------------------------- machines
// Quick snap back and a slower return to battery.
const recoil = (t: number, back = .05, out = .5) => t < 0 ? 0 : t < back ? t / back : Math.max(0, 1 - (t - back) / out) ** 2;

// Where a round leaves a model: a point at rest, the part that carries it
// and whether that part was modelled looking astern.
type Outlet = { bone: number; at: Vec; astern: boolean; rise?: number };
export type Muzzle = { x: number; y: number; z: number; ux: number; uy: number; uz: number };

export class Puppet {
  readonly arm: Armature;
  private soldier: Soldier | null = null;
  private body: number; private turret: number; private gun: number; private part: number;
  private wheels: number[]; private belts: [number, number]; private barrels: number[]; private rounds: number[]; private jacks: number[];
  private aerials: number[]; private spinners: number[]; private props: number[]; private dish: number;
  private at: Vec = [0, 0, 0];
  private named = new Map<string, number>();
  private bore: number[]; private cell: number[];
  private legs;
  private outlets = new Map<string, Outlet>();
  private tail: Vec = [0, 0, 0];
  constructor(readonly rig: Rig, readonly kind: Kind, private ends: Ends, private spans: Spans = []) {
    const arm = this.arm = new Armature(rig);
    this.body = rig.find('body'); this.turret = rig.find('turret'); this.gun = rig.find('gun'); this.part = rig.find('part');
    this.wheels = rig.series('w'); this.belts = [rig.find('beltL'), rig.find('beltR')];
    this.barrels = rig.series('barrel'); this.rounds = rig.series('round'); this.jacks = rig.series('jack');
    this.aerials = rig.series('aerial'); this.spinners = rig.series('rotor'); this.props = rig.series('prop'); this.dish = rig.find('dish');
    this.bore = this.tubes(this.barrels); this.cell = this.tubes(this.rounds);
    if (SPECS[kind].group === 0 && rig.find('hips') >= 0) this.soldier = new Soldier(arm, kind);
    this.legs = kind === 'atlas' ? [arm.limb('thL', 'shL', 'ftL', 1), arm.limb('thR', 'shR', 'ftR', 1)] : [];
  }
  private bone(name: string) {
    let i = this.named.get(name);
    if (i == null) this.named.set(name, i = this.rig.find(name));
    return i;
  }

  // The first tier of a building as it leaves the drawing board.
  still() {
    this.arm.begin();
    for (let tier = 2; tier <= 5; tier++) this.arm.hide(this.bone('tier' + tier));
  }
  // Everything but one part hidden.
  only(name: string) {
    this.arm.begin();
    this.rig.bones.forEach((b, i) => { if (i && b.name !== name) this.arm.hide(i); });
  }

  // Returns how the whole model turns about the ground: its heading.
  pose(a: Actor, m: Memory, x: number, z: number, f: Frame, frozen = false) {
    const { arm } = this;
    arm.begin();
    const dt = frozen ? 0 : observe(m, a, x, z, f);
    if (a.spec.size) { this.building(a, m, f, frozen, dt); return f.yaw; }
    if (this.soldier) { this.soldier.pose(a, m, f, dt); return m.facing; }
    if (this.part >= 0) { arm.set(this.part, 0, 0, 0, 0, a.spec.air ? f.now * 31 : f.aim - f.yaw); return f.yaw; }
    if (a.spec.air) this.flyer(a, m, f);
    else if (a.kind === 'atlas') this.walker(a, m, f, dt);
    else if (a.spec.group === 6) this.ship(a, m, f);
    else this.vehicle(a, m, f);
    // Barrels and rounds ride on the turret, so they come after it.
    this.common(a, m, f);
    return a.spec.air ? f.aim : f.yaw;
  }

  private outlet(faction: Faction, gun: Gun, tube: number, turret?: number): Outlet {
    const { rig, kind, ends } = this, { bones } = rig;
    const tip = (part: number, bone = bones[part].parent, astern = false): Outlet => ({ bone, at: ends[part][astern ? 1 : 0], astern });
    const seat = (name: string, mount: Mount): Outlet => {
      const n = tube % mount.side.length;
      return { bone: Math.max(0, rig.find(name)), at: [mount.side[n], mount.height + (mount.rise?.[n] ?? 0), (mount.pivot ?? 0) + mount.forward + (mount.reach?.[n] ?? 0)], astern: false };
    };
    const second = gun !== SPECS[kind].gun, weapon = rig.find('weapon');
    if (weapon >= 0) return tip(weapon, weapon);
    if (turret != null) return tip(this.bone('barrel' + (2 * turret + tube % 2)), this.bone('gun' + turret), !!bones[this.bone('turret' + turret)].k);
    if (gun === 'drone' || gun === 'nova' || gun === 'bomb') return { bone: this.body, at: [tube % 2 ? .2 : -.2, -.3, 0], astern: false };
    if (kind === 'atlas') return second ? seat(tube & 1 ? 'podL' : 'podR', racks.atlas!) : tip(rig.find(tube & 1 ? 'spinL' : 'spinR'));
    if (kind === 'octopus' && second) return tip(rig.find('bow' + tube % 2));
    if (kind === 'bastion') return second ? tip(this.rounds[tube * (this.rounds.length >> 1)] ?? this.part) : seat('ring', mounts.bastion!);
    // Straight up through the deck.
    if (gun === 'cruise') return { ...seat('body', racks.orca!), rise: Math.PI / 2 };
    if (second && racks[kind]) return seat(kind === 'neptune' ? 'rack' : kind === 'njord' ? 'ring' : 'body', racks[kind]!);
    if (kind === 'tower') return seat('gun', mounts.towers[faction]);
    if (kind === 'sam') return { ...seat('gun', mounts.sam!), rise: REST.sam };
    if (kind === 'bunker') return tip(rig.find('tube' + tube % 2));
    for (const [list, order] of [[this.barrels, this.bore], [this.rounds, this.cell]] as const) if (list.length) {
      const n = tube % list.length, k = order.indexOf(n);
      return tip(list[k < 0 ? n : k]);
    }
    if (this.gun >= 0) return tip(this.gun, this.gun);
    const mount = mounts[kind as keyof typeof mounts] as Mount | undefined;
    return mount ? seat(this.part >= 0 ? 'part' : 'body', mount) : { bone: Math.max(0, this.body), at: [0, SPECS[kind].height * .7, 0], astern: false };
  }

  // The mouth of a barrel in the pose just struck, in model space, and which
  // way it points. Recoil and an empty launch tube do not move it.
  muzzle(faction: Faction, gun: Gun, tube: number, turret: number | undefined, out: Muzzle) {
    const key = gun + tube + ',' + turret, { arm, at, tail } = this;
    let o = this.outlets.get(key);
    if (!o) this.outlets.set(key, o = this.outlet(faction, gun, tube, turret));
    const pivot = this.rig.bones[o.bone].at, x = o.at[0] - pivot[0], y = o.at[1] - pivot[1], z = o.at[2] - pivot[2];
    arm.spot(o.bone, at, x, y, z);
    arm.spot(o.bone, tail, x, y - Math.sin(o.rise ?? 0), z + (o.astern ? 1 : -1) * Math.cos(o.rise ?? 0));
    out.x = at[0]; out.y = at[1]; out.z = at[2];
    out.ux = at[0] - tail[0]; out.uy = at[1] - tail[1]; out.uz = at[2] - tail[2];
    return out;
  }

  // Which muzzle of the simulation each barrel or missile stands for. The
  // nearest one wins, so a model may number its parts in any order.
  private tubes(list: number[]) {
    const mount = mounts[this.kind as keyof typeof mounts] as Mount | undefined, { bones } = this.rig;
    if (!mount || !list.length) return [];
    const cells = mount.cells, spots = cells ? Array.from({ length: list.length }, (_, n) => [(n % cells.row - (cells.row - 1) / 2) * cells.wide, Math.floor(n / cells.row) * cells.high]) :
      mount.side.map((x, n) => [x, mount.rise?.[n] ?? 0]);
    if (spots.length !== list.length) return [];
    const low = Math.min(...list.map(i => bones[i].at[1])), floor = Math.min(...spots.map(s => s[1]));
    return list.map(i => spots.reduce((best, s, n) => {
      const d = Math.hypot(bones[i].at[0] - s[0], bones[i].at[1] - low - s[1] + floor);
      return d < best[0] ? [d, n] : best;
    }, [Infinity, 0])[1]);
  }
  // Seconds since a muzzle last fired. A volley runs through them in turn.
  private since(m: Memory, f: Frame, tube: number, of: number) {
    const [rounds, gap] = volley(this.kind);
    let t = Infinity;
    for (let s = 0; s < 12; s++) if (rounds > 1 || s % of === tube) t = Math.min(t, f.now - m.shots[s]);
    return t < tube * gap && rounds > 1 ? Infinity : t - (rounds > 1 ? tube * gap : 0);
  }

  private common(a: Actor, m: Memory, f: Frame) {
    const { arm } = this, { bones } = this.rig;
    // The battleship runs its three houses in ship().
    if (!a.turrets.length) for (const [n, i] of this.barrels.entries()) {
      const many = this.barrels.length, t = this.since(m, f, this.bore[n] ?? n, many);
      const back = recoil(t, .045, Math.min(.55, a.spec.cycle * many * .7)) * (bones[i].k ?? .2);
      arm.set(i, 0, 0, -back);
      arm.glow(i, .34 * Math.exp(-t * 3) * (a.spec.cycle > 1 ? 1 : .5));
    }
    // A missile leaves its own tube empty until the next one slides in.
    for (const [n, i] of this.rounds.entries()) {
      const tube = this.cell[n], t = tube == null ? 0 : this.since(m, f, tube, this.rounds.length);
      const wait = volley(this.kind)[0] > 1 ? .62 : this.rounds.length * .55;
      const ready = tube == null ? m.loaded : t === Infinity ? 1 : clamp((t - a.spec.cycle * wait) / .35, 0, 1);
      if (ready < .98) arm.set(i, 0, 0, 0, 0, 0, 0, Math.max(.001, ready));
    }
    for (const i of this.aerials) arm.set(i, 0, 0, 0, clamp(m.pitch * 2.2 - m.speed * .02, -.4, .3) + .03 * Math.sin(f.now * 7 + i), 0, clamp(m.roll * 2.2, -.3, .3) + .025 * Math.sin(f.now * 5.3 + i));
    if (this.dish >= 0) arm.set(this.dish, 0, 0, 0, 0, f.now * 1.6 + a.id);
    for (const i of this.jacks) arm.set(i, 0, -(bones[i].k ?? .2) * dug(m.lift), 0);
  }

  // The bearing and elevation of the main weapon. `lean` is how far the body
  // that carries it has pitched forward.
  private lay(a: Actor, m: Memory, yaw: number, lean = 0) {
    const { arm } = this, raise = RAISE[a.kind], up = this.jacks.length ? raised(m.lift) : ease(clamp(m.lift, 0, 1));
    const pitch = raise != null ? -raise * up : a.kind === 'artemis' ? -m.tilt * up : -m.tilt - lean;
    if (this.turret >= 0) arm.set(this.turret, 0, 0, 0, 0, yaw);
    if (this.gun >= 0) arm.set(this.gun, 0, 0, 0, pitch, this.turret >= 0 ? 0 : yaw);
  }

  private vehicle(a: Actor, m: Memory, f: Frame) {
    const { arm } = this, { bones } = this.rig, wreck = f.dying, blown = clamp(wreck / .9, 0, 1);
    const hum = wreck ? 0 : this.props.length ? .045 + .03 * Math.sin(f.now * 2.1 + a.id) : .005 * Math.sin(f.now * 38 + a.id) + .012 * Math.min(1, Math.abs(m.speed) / 2) * Math.sin((m.left + m.right) * 1.9);
    // On its outriggers the hull stands a hand higher.
    const jacked = this.jacks.length ? .05 * clamp((m.lift - .2) / .2, 0, 1) : 0;
    arm.set(this.body, 0, hum + jacked, 0, m.pitch + (wreck ? -.05 : 0), 0, m.roll + (wreck ? .06 * (a.id % 2 ? 1 : -1) : 0));
    for (const i of this.wheels) {
      const { at, r = .3, k = 0 } = bones[i], roll = (at[0] > 0 ? m.left : m.right) / r;
      const bump = wreck ? 0 : .014 * Math.sin(roll * 1.3 + i * 2) * Math.min(1, Math.abs(m.speed) / 2);
      arm.set(i, 0, bump, 0, roll, k * clamp(m.turn * (m.speed < -.1 ? -.45 : .45), -.55, .55));
    }
    for (const [n, i] of this.belts.entries()) if (i >= 0) arm.belt(i, wrap((n ? m.right : m.left) / (bones[i].r ?? .15)));
    this.lay(a, m, shortTurn(f.aim - f.yaw));
    if (blown > 0 && this.turret >= 0) {
      // The ammunition throws the turret clear.
      const up = 2.3 * Math.sin(Math.PI * Math.min(1, blown * 1.04)), side = a.id % 2 ? 1 : -1;
      arm.set(this.turret, side * .5 * blown, Math.max(up, -.12), -.45 * blown, .5 * Math.sin(blown * 3.1) + .16 * blown, f.aim - f.yaw + blown * 1.7 * side, .34 * blown * side);
    }
    const guard = this.bone('sentry');
    if (guard >= 0) arm.set(guard, 0, 0, 0, 0, .9 * Math.sin(f.now * .7 + a.id));
    const spin = this.bone('drum');
    if (spin >= 0) { m.spin += (f.now - a.lastFire < .4 ? .55 : 0); arm.set(spin, 0, 0, 0, 0, 0, m.spin); }
    // A hovercraft rides on air and is pushed by propellers.
    for (const [n, i] of this.props.entries()) arm.set(i, 0, 0, 0, 0, 0, f.now * (13 + 9 * clamp(m.speed / 4, 0, 1)) * (n % 2 ? -1 : 1));
    const shield = this.bone('screen');
    if (shield >= 0) arm.set(shield, 0, 0, 0, 0, f.now * 2.4);
  }

  private flyer(a: Actor, m: Memory, f: Frame) {
    const { arm } = this, { bones } = this.rig, jet = a.spec.group === 4, big = a.kind === 'leviathan' || a.kind === 'seraphim';
    const v = clamp(m.speed / Math.max(.5, a.spec.speed / f.fit), -1, 1), fall = f.dying;
    // Nose up in a climb and in the flare, and up on the wheels it is level.
    const aloft = jet ? clamp(1 + a.lift / 4.11, 0, 1) : 1;
    if (jet) m.tip = towards(m.tip, clamp(a.vario * (a.vario > 0 ? .1 : .035), -.12, .36), 1 / 60, 6);
    const pitch = a.landed ? 0 : jet ? (a.target ? .07 : .02) * aloft - m.tip : big ? .05 * v + .012 * Math.sin(f.now * .7 + a.id) : .24 * v + .02 * Math.sin(f.now * 1.5 + a.id);
    const roll = a.landed ? 0 : clamp(-m.turn * (jet ? .46 * aloft : big ? .16 : .24), -.75, .75) + (jet ? 0 : .022 * Math.sin(f.now * 1.9 + a.id * 2));
    arm.set(this.body, 0, 0, 0, pitch + m.pitch + fall * .7, fall * (big ? .5 : 2.6), roll + fall * (a.id % 2 ? .8 : -.8));
    for (const [n, i] of this.spinners.entries()) {
      // Main rotors turn level, tail rotors turn sideways.
      const w = (f.now * 23 + n) * (n % 2 ? -1 : 1);
      if (bones[i].k) arm.set(i, 0, 0, 0, w * 1.4); else arm.set(i, 0, 0, 0, 0, w);
    }
    for (const [n, i] of this.props.entries()) arm.set(i, 0, 0, 0, 0, 0, f.now * (9 + 9 * Math.abs(v)) * (n % 2 ? -1 : 1));
    // Ducts and nozzles lean into the direction of travel.
    for (let n = 0; n < 4; n++) {
      const duct = this.bone('duct' + n), vane = this.bone('vane' + n);
      if (duct >= 0) arm.set(duct, 0, 0, 0, jet ? 0 : v * (bones[duct].k ?? .5) - pitch * .5, 0, -roll * .4);
      if (vane >= 0) arm.set(vane, 0, 0, 0, bones[vane].k ? clamp(-m.turn * .25 * bones[vane].k!, -.4, .4) : 0, bones[vane].k ? 0 : clamp(-m.turn * .7, -.45, .45));
    }
    this.lay(a, m, 0, pitch + m.pitch);
    const target = a.target, eye = this.bone('eye');
    if (eye >= 0) arm.set(eye, 0, 0, 0, .35 * m.aimed + .12 * Math.sin(f.now * .8), target ? 0 : .8 * Math.sin(f.now * .6 + a.id));
    for (const [side, name] of [[1, 'sideL'], [-1, 'sideR']] as const) {
      const i = this.bone(name);
      if (i < 0) continue;
      let yaw = side * (.35 + .3 * Math.sin(f.now * .5 + a.id)), tilt = .25;
      if (target) {
        const [x, y, z] = bones[i].at, sin = Math.sin(f.aim), cos = Math.cos(f.aim);
        const dx = target.x - (a.x + x * cos + z * sin), dz = target.z - (a.z - x * sin + z * cos);
        yaw = clamp(shortTurn(Math.atan2(dx, dz) - f.aim) * side, -.5, 2.6) * side;
        tilt = clamp(Math.atan2(elevation(a) + y - elevation(target) - 1, Math.hypot(dx, dz)), -.6, 1);
      }
      arm.set(i, 0, 0, 0, tilt, yaw);
    }
    const gear = this.bone('gear'), burner = this.bone('burner'), bay = this.bone('bayL');
    if (gear >= 0 && !a.landed && a.lift > -2.6) arm.hide(gear);
    if (burner >= 0) arm.glow(burner, (a.landed || a.leg === 'bench' ? 0 : a.leg === 'spool' ? 2.2 * clamp(1 - (a.legAt - f.now) / .5, 0, 1) :
      a.leg === 'run' ? 2.6 : a.leg === 'final' ? .5 : 1.6) * (1 + .22 * Math.sin(f.now * 47)));
    if (bay >= 0) {
      const wait = a.nextSpecial - f.now, open = a.nextSpecial > 0 && (wait < .5 && m.aimed > .5 || wait > (a.kind === 'leviathan' ? 6.6 : 10.4));
      m.open = towards(m.open, open || jet && f.now - a.lastFire < .8 ? 1 : 0, 1 / 60, 7);
      arm.set(bay, 0, 0, 0, 0, 0, m.open * 1.5); arm.set(this.bone('bayR'), 0, 0, 0, 0, 0, -m.open * 1.5);
    }
  }

  private ship(a: Actor, m: Memory, f: Frame) {
    const { arm } = this, t = f.now * 1.1 + a.id * 1.3, size = a.box.length, way = clamp(m.speed / Math.max(.5, a.spec.speed), -1, 1);
    const sinking = clamp(f.dying / 3.4, 0, 1), sub = a.kind === 'orca';
    const dive = sub ? .62 * m.depth : 0, plane = size < 2.2 ? .1 : .025;
    arm.set(this.body, 0, .045 * Math.sin(t) - dive - sinking ** 2 * (1.4 + size * .5) + Math.max(0, way) * plane, 0,
      m.pitch * .6 - way * plane + .03 * Math.sin(t * .8 + 1) * 1.6 / size - sinking * .42, 0,
      m.roll * .8 + clamp(m.turn * way * .3, -.2, .2) + .05 * Math.sin(t * .73) * Math.min(1, 2.4 / size) + sinking * .7 * (a.id % 2 ? 1 : -1));
    for (const [n, i] of this.props.entries()) arm.set(i, 0, 0, 0, 0, 0, f.now * (4 + 16 * Math.abs(way)) * (n % 2 ? -1 : 1));
    for (const [i, gun] of a.turrets.entries()) {
      const house = this.bone('turret' + i), barrel = this.bone('gun' + i);
      const target = gun.target, far = target ? Math.hypot(target.x - a.x, target.z - a.z) : 0;
      // A house modelled looking astern turns and lifts the other way round.
      const back = this.rig.bones[house].k ?? 0, flip = back ? -1 : 1;
      arm.set(house, 0, 0, 0, 0, gun.turn - back);
      arm.set(barrel, 0, 0, 0, target ? -clamp(far * .014, 0, .42) * flip : 0);
      const fired = gun.kick ? (1 - gun.kick) / 3 : Infinity, gap = volley(a.kind)[1];
      for (let k = 0; k < 2; k++) {
        const pipe = this.bone('barrel' + (2 * i + k)), t = fired - k * gap;
        arm.set(pipe, 0, 0, -recoil(t < 0 ? Infinity : t, .045, .5) * (this.rig.bones[pipe].k ?? .3));
        arm.glow(pipe, t < 0 || !gun.kick ? 0 : .34 * Math.exp(-t * 3));
      }
    }
    if (!a.turrets.length) this.lay(a, m, shortTurn(f.aim - f.yaw));
    if (a.kind === 'octopus') this.unmask(a, m, f);
    const mast = this.bone('mast');
    if (mast >= 0) arm.set(mast, 0, .5 * m.depth, 0, 0, .8 * Math.sin(f.now * .5 + a.id));
    // The lid of a launch cell flies open, lets its missile out and shuts.
    if (sub) for (let i = 0; i < 4; i++) {
      const lid = this.bone('lid' + i), t = i === a.missileBarrel && a.missileReload ? a.spec.cycle / a.spec.cruise!.rate - a.missileReload : Infinity;
      if (lid >= 0) arm.set(lid, 0, 0, 0, 0, 0, (i % 2 ? -1 : 1) * 2 * ease(clamp(t / .26, 0, 1)) * (1 - ease(clamp((t - 1.3) / .7, 0, 1))));
    }
    // A second weapon turns on a ring of its own: torpedo tubes, or missiles
    // that also climb after their aircraft.
    const ring = this.bone('ring'), rack = this.bone('rack');
    if (ring >= 0) arm.set(ring, 0, 0, 0, 0, shortTurn(m.sky - f.yaw));
    if (rack >= 0) arm.set(rack, 0, 0, 0, -m.climb);
  }

  private walker(a: Actor, m: Memory, f: Frame, dt: number) {
    const { arm, at } = this, { bones } = this.rig, [left, right] = this.legs;
    if (!left || !right) return;
    const hip = bones[left.upper].at, foot = bones[left.end].at, length = 3.1, planted = .62, half = planted * length / 2;
    m.cycle = wrap(m.cycle + m.speed * dt / length);
    const swing = Math.sin(m.cycle * 2 * Math.PI + .9), run = m.run, fall = clamp(f.dying / 1, 0, 1), t = f.now + a.id;
    const kick = a.kick * a.kick, crouch = .06 + .05 * run * Math.cos(m.cycle * 4 * Math.PI) + (1 - run) * .012 * Math.sin(t * 1.4) + fall * fall * hip[1] * .62;
    arm.set(this.bone('hips'), .07 * swing * run, -crouch, -.03 * kick, .04 * run, -.1 * swing * run, .035 * swing * run + fall * .25);
    arm.set(this.bone('chest'), 0, 0, 0, .03 * run - .035 * kick + m.pitch + fall * .5, f.aim - f.yaw + .1 * swing * run, 0);
    for (const [i, leg] of [left, right].entries()) {
      const p = wrap(m.cycle + i * .5), side = i ? -1 : 1;
      let y = foot[1], z = side * .22 * (1 - run), pitch = 0;
      if (p < planted) z += run * (half - 2 * half * p / planted);
      else {
        const s = (p - planted) / (1 - planted);
        y += run * .5 * Math.sin(Math.PI * s);
        z += run * (-half + 2 * half * ease(s));
        pitch = run * .5 * Math.sin(Math.PI * s) * (1 - 1.5 * s);
      }
      arm.reach(leg, side * Math.abs(foot[0]), y, z, side * .15, .1, 1, at);
      arm.put(leg.end, at[0], at[1], at[2], pitch, side * .06);
    }
    const pitch = mix(.32, -clamp(m.tilt, -.7, .9), m.aimed);
    if (f.now - a.lastFire < .5) m.spin += dt * 34;
    for (const [i, name] of ['armL', 'armR'].entries()) {
      const shot = i !== (a.fired & 1) ? kick : 0;
      arm.set(this.bone(name), 0, 0, -.14 * shot, pitch + (i ? -1 : 1) * .05 * swing * run + fall * .7);
      arm.set(this.bone(i ? 'spinR' : 'spinL'), 0, 0, 0, 0, 0, m.spin);
      arm.glow(this.bone(i ? 'spinR' : 'spinL'), Math.exp(-(f.now - a.lastFire) * 2) * (shot ? .7 : .2));
    }
    // The shoulder pods open whenever an aircraft may come into reach.
    m.open = towards(m.open, a.missileReload > 0 || a.flier ? 1 : 0, dt, 6);
    for (const name of ['podL', 'podR']) arm.set(this.bone(name), 0, 0, 0, -m.climb, shortTurn(m.sky - f.aim));
    arm.set(this.bone('lidL'), 0, 0, 0, -1.7 * m.open); arm.set(this.bone('lidR'), 0, 0, 0, -1.7 * m.open);
    arm.set(this.bone('head'), 0, 0, 0, 0, (1 - m.aimed) * .5 * Math.sin(t * .6), 0);
  }

  // A fishing boat drops its boards, nets and wheelhouse, and the bridge and
  // the bow gun of a warship come up from below.
  private unmask(a: Actor, m: Memory, f: Frame) {
    const { arm } = this, show = 1 - m.veil;
    const drop = (name: string, from: number, sink: number, side = 0, fold = 0) => {
      const t = ease(clamp((show - from) / .6, 0, 1)), i = this.bone(name);
      if (t > .985) arm.hide(i); else arm.set(i, side * t * .5, -sink * t * t, 0, fold * t, 0, -side * t * .9, 1, 1 - .6 * t, 1);
    };
    const rise = ease(clamp((show - .3) / .7, 0, 1));
    drop('boardL', 0, .9, 1); drop('boardR', .06, .9, -1);
    drop('mask1', .1, .7); drop('mask0', .22, 1.1); drop('mask2', .02, .3, 0, -1.4);
    arm.set(this.bone('cover'), 0, 0, 0, -1.9 * ease(clamp(show / .7, 0, 1)), 0, 0, m.veil > .02 ? 1 : 0);
    arm.set(this.bone('bridge'), 0, -.25 * (1 - rise), 0, 0, 0, 0, .82 + .18 * rise, .06 + .94 * rise, .82 + .18 * rise);
    const turn = shortTurn(f.aim - f.yaw) * rise, fired = this.since(m, f, 0, 1);
    arm.set(this.bone('fore'), 0, -.3 * (1 - rise), 0, 0, turn, 0, .6 + .4 * rise, .1 + .9 * rise, .6 + .4 * rise);
    arm.set(this.bone('foregun'), 0, 0, -.7 * (1 - rise), -.12 * m.aimed - .05 * rise);
    for (const [i, delay] of BOW_GUNS.entries()) arm.set(this.bone('bow' + i), 0, 0, -.22 * recoil(fired === Infinity ? fired : fired - delay, .045, .5));
  }

  // Torpedo ring and missile launcher look for their own targets.
  private bastion(a: Actor, m: Memory, f: Frame) {
    const { arm } = this, t = f.now * .9 + a.id;
    arm.set(this.body, 0, .05 * Math.sin(t), 0, .012 * Math.sin(t * .8), 0, .014 * Math.sin(t * .63 + 1));
    arm.set(this.bone('ring'), 0, 0, 0, 0, f.aim - f.yaw);
    arm.set(this.part, 0, 0, 0, 0, m.sky - f.yaw);
    arm.set(this.gun, 0, 0, 0, a.build ? 0 : -m.climb - .03 * Math.sin(f.now * .7 + a.id));
    arm.set(this.dish, 0, 0, 0, 0, f.now * 1.4);
    // The cell that has just fired stays empty for a moment.
    if (a.missileReload > .5) arm.hide(this.rounds[a.missileBarrel * (this.rounds.length >> 1)] ?? -1);
  }

  // The top of the model at a tier, and how far the works on it have come.
  // What the next tier adds grows out of the building all along.
  peak(tier: number) {
    return this.spans.reduce((top, [, high], i) => {
      const at = /^tier(\d)$/.exec(this.rig.bones[i].name);
      return at && +at[1] > tier || high === -Infinity ? top : Math.max(top, high);
    }, .5);
  }
  private works(a: Actor) {
    const { arm, rig } = this, done = progressOf(a), next = a.build > 0 ? 0 : a.tier + 1, front = done == null ? 0 : this.peak(a.tier + (next ? 1 : 0)) * done;
    for (let tier = 2; tier <= 5; tier++) if (tier > a.tier && (done == null || tier !== next)) arm.hide(this.bone('tier' + tier));
    if (done == null) return;
    for (let i = 1; i < rig.bones.length; i++) {
      if (!next) arm.raise(i, front + done * .45, RISING);
      else if (rig.bones[i].name !== 'tier' + next) arm.raise(i, front, STANDING);
      else if (this.spans[i]) { const [low, high] = this.spans[i]; arm.raise(i, low + (high - low + .45) * done, RISING); }
    }
  }

  private building(a: Actor, m: Memory, f: Frame, frozen: boolean, dt: number) {
    const { arm } = this;
    this.works(a);
    if (a.kind === 'bastion') { this.bastion(a, m, f); return; }
    if (this.body >= 0 && this.rig.find('hips') < 0) arm.set(this.body);
    const { part } = this;
    if (part < 0) return;
    if (a.spec.gun === 'nuke') {
      const lift = rising(a, a.cast, f.now) / TALL;
      const reload = a.cast ? 1 : a.armed ? clamp(1 - a.cooldown / a.spec.cycle, 0, 1) : 0;
      if (lift === Infinity || !a.armed) arm.hide(part); else arm.set(part, 0, lift - (1 - reload) * 3, 0);
      return;
    }
    if (a.spec.gun === 'orbital') {
      // The aerial never leaves its base: it climbs while the charge builds
      // up and turns faster and faster until the beam goes out.
      const left = a.cast ? a.cast.end - f.now : Infinity, power = clamp((LAUNCH_TIME - left) / 2.2, 0, 1);
      const full = a.cast ? 1 : a.armed ? clamp(1 - a.cooldown / a.spec.cycle, 0, 1) : 0;
      arm.set(part, 0, -.6 * (1 - ease(full)) + .012 * power * Math.sin(f.now * 60), 0, 0, f.now * .3 + 11 * power * power);
      return;
    }
    const gun = a.kind === 'tower' || a.kind === 'bunker' || a.kind === 'sam', since = f.now - a.lastFire;
    const yaw = gun ? f.aim - f.yaw : f.now * (a.kind === 'hq' ? 1.28 : .42), kick = frozen ? 0 : recoil(since, .045, .5);
    const tubes = this.rig.series('tube');
    arm.set(part, 0, a.kind === 'yard' && a.faction === 'ld' ? Math.sin(f.now * 2.6 + a.id * 1.7) * .12 : 0, 0, 0, yaw);
    if (gun && !tubes.length) arm.set(part, -Math.sin(yaw) * kick * .16, 0, -Math.cos(yaw) * kick * .16, 0, yaw);
    // Rails and cells are modelled at the angle at which they wait.
    if (this.gun >= 0) arm.set(this.gun, 0, 0, 0, (REST[a.kind] ?? 0) - m.tilt);
    const spin = this.bone('spin');
    if (spin >= 0) {
      // The motor holds full speed between two rounds and runs down after.
      m.spin = (m.spin + dt * 30 * Math.exp(-Math.max(0, since - .3) * 1.5)) % (Math.PI * 2);
      arm.set(spin, 0, 0, 0, 0, 0, m.spin);
    }
    for (const [i, tube] of tubes.entries()) {
      const mine = i === (a.fired & 1) ? kick : 0;
      arm.set(tube, 0, 0, -mine * .51);
      arm.glow(tube, mine * .8);
    }
  }
}
