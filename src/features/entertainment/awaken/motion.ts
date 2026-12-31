import { LAUNCH_TIME, LOB, LOFT, SPECS, clamp, gunOf, heading, hoist, mountsOf, shortTurn, type Faction, type Gun, type Kind, type Mount } from './arsenal';
import { DEEP, TALL, craneAt, rising, works } from './warhead';
import { elevation, progressOf, type Actor } from './battle';
import { Armature, RISING, STANDING, type Ends, type Rig, type Spans, type Vec } from './rig';

// How a unit is drawn right now. Everything here is in model space, with the
// muzzle towards +z, the left hand towards +x and the ground at y 0.
export type Frame = { now: number; yaw: number; aim: number; fit: number; dying: number; low?: boolean };

// What the picture remembers between frames: distances rolled, springs, how
// far each change of posture has come and, for each weapon, when its tubes
// last fired, how its ring is turned and how high it points.
const LOG = 24;
export const memory = () => ({
  at: -1, x: 0, z: 0, yaw: 0, facing: 0, speed: 0, accel: 0, turn: 0, left: 0, right: 0, cycle: 0,
  run: 0, aimed: 0, dig: 0, tip: 0, open: 0, depth: 0, lift: 0, low: 0, still: 0, pitch: 0, pitching: 0, roll: 0, rolling: 0,
  fired: [0, 0, 0], shots: [0, 1, 2].map(() => new Float64Array(LOG).fill(-1e3)), rings: [0, 0, 0], tilts: [0, 0, 0],
  doors: [Math.PI / 2, -Math.PI / 2], spin: 0, loaded: 1, tilt: 0, mast: 0, work: 0, rise: 0, wet: 0, dish: 0, drone: 0, eye: 0, prone: 0,
  rest: 0, act: 0, acting: 0, played: 0, hang: 0, land: 9, trail: 0,
  // On the turntable: how far each missile has come out of its tube.
  flown: undefined as number[] | undefined,
});
export type Memory = ReturnType<typeof memory>;
// Whoever can melt into any ground lies down flat to do so.
const lies = (a: Actor) => !!a.spec.camo && (a.camo || a.hidden) && !a.moving && !a.rope && !a.wading && !a.digs.length;
const ease = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const towards = (from: number, to: number, dt: number, rate: number) => from + (to - from) * (1 - Math.exp(-dt * rate));
const wrap = (n: number) => n - Math.floor(n);

// Weight of a shot on the vehicle that fires it.
const SHOVE: Partial<Record<Kind, number>> = {
  xtc02: .1, xcb01: .55, t90: 1.2, shilka: .05, pth152: 2.1, jltv: .14, bradley: .1, abrams: 2.1,
  himars: .5, lcs: .1, burke: .7, gepard: .2, cb90: .06, zumwalt: .5, apache: .2, mi171: .15, vuc2: .12, ac130: .5,
};
// Outriggers bite first and the barrel rises after them. Packing up runs the
// other way round.
const dug = (lift: number) => ease(clamp(lift / .38, 0, 1));
const raised = (lift: number) => ease(clamp((lift - .26) / .74, 0, 1));
// How far a carriage raises its barrel or launcher to fire. It stays locked
// in line with the hull on the march.
const RAISE: Partial<Record<Kind, number>> = { pth152: .82, himars: .9, scud: Math.PI / 2, eagle: Math.PI / 2 };
// How far a mounting lets its main weapon dip and rise.
const SWING: Partial<Record<Kind, readonly [low: number, high: number]>> = {
  t90: [-.1, .3], xcb01: [-.1, .5], xtc02: [-.15, 1.2], shilka: [-.08, 1.42], jammer: [-.1, .5], cb90: [-.2, 1.2],
  abrams: [-.14, .34], bradley: [-.15, 1.1], jltv: [-.3, 1.2], laser: [-.1, 1.2], lcs: [-.12, 1.2], burke: [-.1, .9], zumwalt: [0, .9],
  ac130: [-1.2, .1], sam: [.3, 1.15], bunker: [-.3, .4], javelin: [.1, .85],
};
// Naval shells leave in a bow and missiles climb off the rail, so the weapon
// points above the target by a share of the distance.
const BOW = .357;
const HIGH: Partial<Record<Kind, number>> = { sam: LOFT, lcs: BOW, burke: BOW, javelin: 4 * LOB };
// How launchers wait for the next aircraft.
const REST: Partial<Record<Kind, number>> = { sam: .72 };
// The angle at which a weapon at some height looks at a point. Long barrels
// of a post tip about an axle well ahead of its middle.
function angle(a: Actor, x: number, y: number, z: number, height: number, high = 0) {
  const flat = Math.max(1.5, Math.hypot(x - a.x, z - a.z) - (a.kind === 'bunker' ? 1.95 : a.kind === 'tower' ? 1 : 0));
  return Math.atan2(y - elevation(a) - height + Math.min(10, high * flat), flat);
}
// A gun on the ground that fires at an aircraft looks up at it as steeply as in
// real life, not along the flat line there would be to a machine that hovers a
// few metres over the board. Its rounds fly straight though, so it must not
// rise so far that they seem to leave the barrel at an angle.
const SKY = [.4, .6] as const;
const skyward = (a: Actor, u: Actor, gun: Gun | undefined, at: number) => gun !== 'burst' || !u.spec.air || u.landed || a.spec.air ? at :
  Math.max(at, SKY[0] + (SKY[1] - SKY[0]) * clamp(1 - Math.hypot(u.x - a.x, u.z - a.z) / 30, 0, 1));
const over = (u: Actor) => elevation(u) + u.spec.height * .5;
// Gears turn at one pace, up as well as down, and come to rest gently.
const crank = (from: number, to: number, dt: number, rate: number) => from + clamp((to - from) * (1 - Math.exp(-dt * 9)), -dt * rate, dt * rate);
function tilt(a: Actor, now: number) {
  const [low, high] = SWING[a.kind] ?? (a.spec.air ? [-1.3, 1.15] : [-.6, 1.15]), u = a.mark, beam = a.ray;
  const height = mountsOf(a.kind, a.faction)?.[0].height ?? a.spec.height * .7;
  if (u) return clamp(skyward(a, u, a.spec.gun, angle(a, u.x, over(u), u.z, height, HIGH[a.kind])), low, high);
  // A laser that burns drones out of the sky.
  return beam && beam.until > now ? clamp(angle(a, beam.x, beam.y, beam.z, height), low, high) : REST[a.kind] ?? 0;
}
// The same for a weapon that picks its own targets.
function climb(a: Actor, n: number) {
  const u = a.kits[n - 1].target, post = a.kind === 'bastion';
  if (!u) return post ? .5 : 0;
  const height = mountsOf(a.kind, a.faction)?.[n]?.height ?? a.spec.height * .7;
  const [low, high] = post ? [.1, 1.15] : a.spec.air ? [-1.2, .2] : a.kind === 'xcb01' ? [-.1, .5] : [-.2, 1.25];
  const { gun } = gunOf(a.spec, n);
  return clamp(skyward(a, u, gun, angle(a, u.x, over(u), u.z, height, post ? LOFT : gun === 'naval' ? BOW : 0)), low, high);
}
// Which tubes let go when a trigger is pulled for the `n`th time, and when.
function log(m: Memory, a: Actor, weapon: number, n: number, now: number) {
  const w = gunOf(a.spec, weapon), hatch = w.gun === 'cruise' ? .35 : 0, door = a.kind === 'mi171' && weapon ? Number(a.kits[0].turn < 0) : -1;
  for (let i = 0; i < w.rounds; i++) m.shots[weapon][door >= 0 ? door : (w.rounds > 1 ? n * w.rounds + i : n) % LOG] = now + hatch + i * w.gap;
}

function observe(m: Memory, a: Actor, x: number, z: number, f: Frame) {
  const { kits } = a;
  if (m.at < 0 || f.now < m.at || f.now - m.at > 1.5) {
    m.at = f.now; m.x = x; m.z = z; m.yaw = f.yaw; m.facing = a.moving ? f.yaw : f.aim;
    m.speed = m.accel = m.turn = m.pitching = m.rolling = m.pitch = m.roll = 0;
    m.run = Number(a.moving); m.aimed = Number(!!a.target); m.dig = Number(a.digging > 0); m.fired[0] = a.fired;
    for (const [i, kit] of kits.entries()) { m.fired[i + 1] = kit.fired; m.rings[i + 1] = kit.turn; m.tilts[i + 1] = climb(a, i + 1); }
    m.depth = Number(a.hidden); m.lift = a.posture; m.tilt = tilt(a, f.now); m.wet = Number(a.wading); m.still = m.low = m.drone = 0;
    m.prone = Number(lies(a));
    m.open = Number(a.kind === 'c4isr' && !a.moving);
    return 0;
  }
  const dt = Math.min(.1, f.now - m.at), rate = hoist(a.kind);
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
  if (a.fired !== m.fired[0]) {
    log(m, a, 0, a.fired, f.now);
    m.fired[0] = a.fired;
    const push = SHOVE[a.kind] ?? 0, side = f.aim - f.yaw;
    m.pitching -= push * Math.cos(side);
    m.rolling += push * Math.sin(side);
  }
  for (const [i, kit] of kits.entries()) {
    const n = i + 1;
    if (kit.fired !== m.fired[n]) { log(m, a, n, kit.fired, f.now); m.fired[n] = kit.fired; }
    m.rings[n] += shortTurn(kit.turn - m.rings[n]) * (1 - Math.exp(-dt * 22));
    m.tilts[n] = crank(m.tilts[n], climb(a, n), dt, rate);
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
  m.aimed = towards(m.aimed, engaged && !a.digs.length ? 1 : 0, dt, 9);
  // Weapons follow a target smoothly and sink back once there is none, at the
  // same pace both ways.
  m.tilt = crank(m.tilt, a.mark || a.ray || !engaged ? tilt(a, f.now) : m.tilt, dt, rate);
  m.eye = towards(m.eye, a.mark ? clamp(shortTurn(heading(a, a.mark) - f.yaw), -2.6, 2.6) : .8 * Math.sin(f.now * .6 + a.id), dt, a.mark ? 8 : 2);
  m.dig = clamp(m.dig + (a.digging > 0 ? dt : -dt) / .5, 0, 1);
  m.depth = towards(m.depth, a.hidden ? 1 : 0, dt, 1.7);
  m.lift = towards(m.lift, a.posture, dt, 14);
  m.wet = clamp(m.wet + (a.wading ? dt : -dt) / .7, 0, 1);
  // Riflemen who hold their ground in a fight go down on one knee, every
  // other man, so a squad fires in two ranks.
  m.still = a.moving ? 0 : m.still + dt;
  const kneels = (a.kind === 'rifleman' || a.kind === 'marine') && a.id % 2 === 1 && !!a.target && m.still > .5;
  m.low = clamp(m.low + (kneels ? dt / .6 : -dt / (a.moving ? .25 : .5)), 0, 1);
  // Down without haste, up in no time.
  m.prone = clamp(m.prone + (lies(a) && !f.dying ? dt / 1.15 : -dt / .5), 0, 1);
  // Seconds he has had nothing to do, and how far he is into passing the time.
  // Whoever hides or lies camouflaged keeps still.
  const idle = !a.spec.group && !a.moving && !engaged && !a.hidden && !a.camo && !a.wading && !a.rope && !a.digs.length && a.posture < .02 && !a.hit && !f.dying;
  m.rest = idle ? m.rest + dt : 0;
  const since = m.rest - 5 - a.id % 7 * .45;
  let wish = 0;
  if (since > 0) {
    const n = Math.floor(since / TURN), t = since - n * TURN, act = Math.floor(wrap(Math.sin(a.id * 12.9898 + n * 78.233) * 43758.5453) * ACTS.length), { long } = ACTS[act];
    if (m.act !== act && m.acting < .02) m.act = act;
    if (m.act === act && t < long) { m.played = t; wish = ease(clamp(Math.min(t, long - t) / .7, 0, 1)); }
  }
  m.acting = m.rest ? towards(m.acting, wish, dt, 14) : Math.max(0, m.acting - dt / .28);
  // On a rope, and the bend of the knees that takes up the landing.
  m.hang = clamp(m.hang + (a.rope ? dt / .2 : -dt / .16), 0, 1);
  m.land = a.rope ? 0 : m.land + dt;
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
type Style = { idle: Stance; run: Stance; aim: Stance; down?: Track; low?: Track };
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
// Whoever was held prisoner carries what is left to them in both arms.
const burden: Style = {
  idle: stance({ chest: [.08, .06, 0], head: [.06, .1], gun: [0, .86, .27, 0, 0, 0], hands: [1, .13, .86, .27, 1, -.13, .86, .27] }, STAND),
  run: stance({ chest: [.24, .02, 0], gun: [0, .92, .28, -.1, 0, 0], hands: [1, .13, .92, .28, 1, -.13, .92, .28] }, STAND),
  aim: stance({ gun: [0, .86, .27, 0, 0, 0], hands: [1, .13, .86, .27, 1, -.13, .86, .27] }, STAND),
};
const STYLES: Partial<Record<Kind, Style>> = { b41: launcher, javelin: launcher, captive: burden };
// Kneeling over a hole with the weapon slung across the back.
const DIG = stance({ hip: [-.41, -.06, .5, 0, 0], chest: [.62, 0, 0], left: [.15, .13, -.46, 1.2], right: [-.15, .13, -.44, 1.2],
  knees: [.15, -1, .6, -.15, -1, .6], head: [.75, 0], gun: [.02, .78, -.24, -.35, 1.3, 0], hands: [1, .13, .1, .5, 1, -.13, .1, .5] });
const DIGGING: Track = [[.45, DIP], [1, DIG]];
// Flat on his belly behind the weapon, legs apart and heels down: from a knee
// and one hand on the ground to his full length.
const PRONE: Track = [[.3, DIP],
  [.62, stance({ hip: [-.42, -.12, 1.02, -.12, 0], chest: [.1, 0, 0], left: [.2, .1, -.42, 1.1], right: [-.2, .1, -.62, 1.25],
    knees: [.35, -.6, .8, -.35, -.6, .8], head: [.25, 0], gun: [-.1, .3, .6, .1, .1, 0], hands: [1, .24, .06, .55, 0, 0, 0, 0] })],
  [1, stance({ hip: [-.645, -.14, 1.52, -.06, 0], chest: [-.16, .04, 0], left: [.17, .06, -.86, 1.45], right: [-.34, .06, -.62, 1.4],
    knees: [.7, -.4, 0, -1, -.05, .3], head: [.62, .04], gun: [-.09, .15, .72, 0, .03, 0] })]];
// In deep water a man slings his weapon across his back and swims the crawl:
// flat on the surface, one arm reaching over the water while the other pulls
// below it. Where he stops he treads water upright and sculls with both hands.
const SWIM = stance({ hip: [-.7, -.16, 1.42, 0, 0], chest: [-.1, 0, 0], left: [.1, .02, -1.02, 1.35], right: [-.1, .02, -1.02, 1.35],
  knees: [.12, -1, 0, -.12, -1, 0], head: [.1, 0], gun: [.03, .26, .1, -.05, .32, 1.35], hands: [1, .22, .02, .7, 1, -.22, .02, -.1] });
const TREAD = stance({ hip: [-1.02, 0, .14, 0, 0], chest: [.04, 0, 0], left: [.2, -.86, .1, .5], right: [-.2, -.82, -.12, .7],
  knees: [.6, 0, .8, -.6, 0, .8], head: [-.08, 0], gun: [.03, .12, -.2, 1.2, .4, 0], hands: [1, .42, .02, .22, 1, -.42, .02, .22] });
// On the rope: arms stretched up, the line between the boots.
const CLIMBING = stance({ hip: [.02, -.08, -.04, 0, 0], chest: [-.06, 0, 0], head: [-.45, 0], left: [.07, .3, .2, .55], right: [-.07, .22, .22, .55],
  knees: [.4, .1, 1, -.4, .1, 1], gun: [.05, 1.06, -.19, 1.2, .35, 0], hands: [1, .035, 1.62, .2, 1, -.035, 1.36, .2] });
const SLIDING = stance({ hip: [.04, -.1, .16, 0, 0], chest: [.02, 0, 0], head: [.3, .15], left: [.08, .14, .22, .3], right: [-.08, .1, .24, .3],
  knees: [.45, .1, 1, -.45, .1, 1], hands: [1, .03, 1.5, .2, 1, -.03, 1.3, .2] }, CLIMBING);
const LANDED = stance({ hip: [-.3, 0, .3, 0, 0], chest: [.25, 0, 0], left: [.2, .09, .12, 0], right: [-.2, .09, -.14, .2], knees: [.4, 0, 1, -.4, 0, 1] }, STAND);

// What men do who have been standing about for a while: one thing at a time,
// each for so many seconds of a turn, everybody in an order of his own.
const TURN = 11;
type Act = { long: number; tube?: Stance; pose: Stance; move: (p: Stance, w: number, t: number) => void };
const PORT = stance({ hip: [-.02, .02, 0, .2, .02], chest: [.02, .05, 0], gun: [-.03, 1.1, .25, -1.05, .5, .1] }, STAND);
const ACTS: readonly Act[] = [
  // Down on one knee with the weapon across the thigh, wiping it down.
  { long: 8.5, pose: stance({ ...KNEE, hip: [-.335, -.05, .1, -.2, 0], chest: [.34, .05, 0], head: [.55, .1], gun: [-.12, .6, .34, .06, 1.3, .25], hands: [0, 0, 0, 0, 1, .02, .7, .36] }, STAND),
    tube: stance({ ...KNEE, chest: [.2, .1, 0], head: [.5, -.3], gun: [-.16, .8, .3, -1.05, .1, 0], hands: [0, 0, 0, 0, 1, -.12, 1, .34] }, STAND),
    move: (p, w, t) => { const wipe = Math.sin(t * 5.2) * Math.min(1, t); p[HANDS + 5] += w * .15 * wipe; p[HANDS + 6] += w * .02 * Math.cos(t * 5.2); p[HANDS + 7] += w * .02 * wipe; p[CHEST + 1] += w * .06 * wipe; p[HEAD + 1] += w * .16 * Math.sin(t * .9); } },
  // One hand tugs at the collar, sets the helmet straight and hitches the belt.
  { long: 5.4, pose: stance({ chest: [.02, 0, 0], gun: [.09, .84, .23, .8, .35, 0], hands: [0, 0, 0, 0, 1, -.05, 1.3, .17] }, STAND),
    tube: stance({ gun: [-.18, 1.34, .27, -.36, .06, 0], hands: [1, .06, 1.3, .18, 0, 0, 0, 0] }, STAND),
    move: (p, w, t) => {
      const arm = p[HANDS] > p[HANDS + 4] ? HANDS : HANDS + 4, side = arm === HANDS ? 1 : -1, up = ease(clamp((t - 1.7) / .5, 0, 1)) * (1 - ease(clamp((t - 3.1) / .5, 0, 1))), low = ease(clamp((t - 3.3) / .6, 0, 1));
      p[arm + 1] += w * side * (.09 * up + .12 * low); p[arm + 2] += w * (.31 * up - .37 * low + .018 * Math.sin(t * 9)); p[arm + 3] += w * (-.06 * up - .02 * low);
      p[HEAD] += w * (.18 * up - .1 + .3 * low); p[HEAD + 1] += w * .2 * Math.sin(t * 2.1) * (1 - up);
    } },
  // The weapon from one hold to another, and a roll of the shoulders.
  { long: 6, pose: PORT, tube: stance({ hip: [-.03, .02, 0, .15, .03], gun: [-.16, 1.3, .3, -.75, -.05, 0] }, STAND),
    move: (p, w, t) => { const swap = ease(clamp((t - 2.6) / .8, 0, 1)); p[GUN + 3] += w * .75 * swap; p[GUN + 1] -= w * .1 * swap; p[GUN + 4] += w * .25 * swap; p[CHEST + 1] += w * .16 * Math.sin(t * 1.6); p[HIP + 4] += w * .03 * Math.sin(t * 1.1); p[HEAD + 1] += w * .3 * Math.sin(t * .8); } },
  // A long look round, the weapon half up.
  { long: 7, pose: stance({ hip: [-.03, .02, .02, -.1, .02], gun: [-.08, 1, .24, .16, .3, 0], left: [.16, .09, .14, 0] }, STAND), tube: stance({ hip: [-.03, .02, .02, -.1, .02], gun: [-.18, 1.3, .29, -.1, .04, 0] }, STAND),
    move: (p, w, t) => { const look = Math.sin((t - .5) * 1.05); p[HEAD + 1] += w * .95 * look; p[CHEST + 1] += w * .4 * look; p[HIP + 3] += w * .14 * look; p[HEAD] -= w * .12 * Math.max(0, Math.sin(t * .7)); } },
];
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
    if (m.acting > .01 && this.kind !== 'captive') {
      const act = ACTS[m.act];
      blend(p, style === launcher && act.tube ? act.tube : act.pose, m.acting);
      act.move(p, m.acting, m.played);
    }
    follow(p, PRONE, m.prone > .995 ? 1 : m.prone);
    const w = ease(m.wet), swims = w * m.run, stroke = t * 5.4;
    if (w > 0) {
      const beat = t * 13, tread = w * (1 - m.run), pull = t * 3.4;
      blend(p, TREAD, w);
      blend(p, SWIM, m.run);
      p[HIP] += w * .03 * Math.sin(t * 1.9);
      // The legs flutter from the hips, or tread round and round.
      p[LEFT + 1] += swims * .1 * Math.sin(beat); p[RIGHT + 1] -= swims * .1 * Math.sin(beat);
      p[LEFT] += tread * .12 * Math.cos(pull * 1.6); p[RIGHT] += tread * .12 * Math.cos(pull * 1.6 + 2);
      p[LEFT + 2] += tread * .16 * Math.sin(pull * 1.6); p[RIGHT + 2] += tread * .16 * Math.sin(pull * 1.6 + 2);
      for (const [q, side, phase] of [[HANDS, 1, stroke], [HANDS + 4, -1, stroke + Math.PI]] as const) {
        // Forward above the surface, back below it, in towards the middle.
        const high = -Math.sin(phase);
        p[q + 1] = mix(p[q + 1], side * (.25 + .05 * high), swims);
        p[q + 2] = mix(p[q + 2], high > 0 ? .06 + .3 * high : .06 + .36 * high, swims);
        p[q + 3] = mix(p[q + 3], .22 + .52 * Math.cos(phase), swims);
        p[q + 1] += tread * side * .14 * Math.sin(pull); p[q + 2] += tread * .05 * Math.cos(pull);
      }
      // He rolls into every stroke and turns his head out to breathe.
      p[HIP + 4] += swims * .3 * Math.cos(stroke); p[CHEST + 1] += swims * .12 * Math.cos(stroke);
      p[HEAD + 1] += swims * .8 * Math.max(0, Math.sin(stroke * .5)) ** 3;
    }
    if (m.hang > 0 && !f.dying) {
      const r = a.rope, up = r ? r.up : false, since = r ? Math.max(0, f.now - r.at) : 1, waits = r && f.now < r.at;
      if (!waits) blend(p, up ? CLIMBING : SLIDING, ease(m.hang));
      if (r && !waits && up) {
        // Hand over hand. The knees come up, grip and push the body after them.
        const c = Math.cos(since * 10), draw = Math.sin(since * 10) * m.hang;
        p[HANDS + 2] += m.hang * .13 * c; p[HANDS + 6] -= m.hang * .13 * c;
        p[LEFT + 1] += .13 * draw; p[RIGHT + 1] += .13 * draw; p[HIP] -= .04 * draw; p[HIP + 4] += .06 * c * m.hang;
      } else if (r && !waits) p[HIP + 4] += .05 * Math.sin(since * 6 + a.id);
    } else if (m.land < .5) blend(p, LANDED, Math.sin(Math.PI * clamp((m.land + .1) / .6, 0, 1)));
    // Recoil shoves the weapon and the shoulder behind it.
    const kick = a.kick * a.kick, heavy = this.kind === 'b41' || this.kind === 'javelin' ? 1.8 : .7;
    p[GUN + 2] -= .055 * kick * heavy; p[GUN + 3] -= .05 * kick * heavy; p[CHEST] -= .06 * kick * heavy;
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
    let turned = twist * (1 - m.dig) * (1 - w) * (1 - m.hang);
    // The weapon swings up or down about the shoulder and the back leans
    // after it, so the muzzle looks straight at the target.
    const up = clamp(m.tilt, -.5, 1.05) * m.aimed * (1 - m.dig) * (1 - w) * (1 - m.hang) * (1 - m.prone) * (f.dying ? 0 : 1);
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
      arm.reach(limb, x, y, z, side * .75, mix(mix(-.8, .9, swims), .12, m.prone), -.45, at);
      arm.put(this.hands[i], at[0], at[1], at[2], p[GUN + 3] * (1 - free) + free, (p[GUN + 4] + turned) * (1 - free));
    }
    const melt = ease(m.prone);
    if (melt) for (let i = 0; i < arm.rig.bones.length; i++) arm.raise(i, melt, 0);
    if (this.mine >= 0) { if (m.dig > .5) arm.put(this.mine, 0, .06, .5 * k + hip[2]); else arm.hide(this.mine); }
    if (this.round >= 0 && m.loaded < .98) arm.set(this.round, 0, 0, 0, 0, 0, 0, Math.max(.001, m.loaded));
  }
}

// ---------------------------------------------------------------- machines
// Quick snap back and a slower return to battery.
const recoil = (t: number, back = .05, out = .5) => t < 0 ? 0 : t < back ? t / back : Math.max(0, 1 - (t - back) / out) ** 2;

// Where a round leaves a model: a point at rest, the part that carries it and
// the way it points there.
type Outlet = { bone: number; at: Vec; way: Vec };
export type Muzzle = { x: number; y: number; z: number; ux: number; uy: number; uz: number };
// A barrel that runs back, or a round that sits in its rail or tube: which
// weapon it belongs to, which of its tubes it is and how far back it is now.
type Piece = { bone: number; arm: number; tube: number; of: number; way: Vec; back: number };
const AHEAD: Vec = [0, 0, 1];

export class Puppet {
  readonly arm: Armature;
  private soldier: Soldier | null = null;
  private body: number; private turret: number; private gun: number; private part: number;
  private wheels: number[]; private belts: [number, number]; private rounds: number[]; private jacks: number[];
  private aerials: number[]; private spinners: number[]; private props: number[]; private dish: number;
  private at: Vec = [0, 0, 0];
  private named = new Map<string, number>();
  private marks: number[][]; private pipes: Piece[] = []; private loads: Piece[] = []; private rams: number[] = [];
  private outlets = new Map<number, Outlet>();
  private tail: Vec = [0, 0, 0];
  // How far the hull leans forward and to its right just now.
  private nose = 0; private heel = 0;
  constructor(readonly rig: Rig, readonly kind: Kind, private ends: Ends, private spans: Spans = []) {
    const arm = this.arm = new Armature(rig), { bones } = rig;
    this.body = rig.find('body'); this.turret = rig.find('turret'); this.gun = rig.find('gun'); this.part = rig.find('part');
    this.wheels = rig.series('w'); this.belts = [rig.find('beltL'), rig.find('beltR')];
    this.rounds = rig.series('round'); this.jacks = rig.series('jack'); this.rams = rig.series('ram');
    this.aerials = rig.series('aerial'); this.spinners = rig.series('rotor'); this.props = rig.series('prop'); this.dish = rig.find('dish');
    // Every tube of every weapon is marked in the model.
    this.marks = [0, 1, 2].map(n => rig.series(`m${n}-`));
    for (const [n, list] of this.marks.entries()) for (const [tube, i] of list.entries()) {
      const pipe = bones[i].parent, load = rig.find(`load${n}-${tube}`), piece = { arm: n, tube, of: list.length, way: bones[i].d ?? AHEAD, back: 0 };
      if (pipe >= 0 && /^(barrel|pipe)/.test(bones[pipe].name)) this.pipes.push({ ...piece, bone: pipe });
      if (load >= 0) this.loads.push({ ...piece, bone: load });
    }
    // Whatever stands on the hull rocks along with it.
    if (this.turret > this.body && this.body > 0 && !bones[this.turret].parent) bones[this.turret].parent = this.body;
    if (SPECS[kind].group === 0 && rig.find('hips') >= 0) this.soldier = new Soldier(arm, kind);
  }
  private bone(name: string) {
    let i = this.named.get(name);
    if (i == null) this.named.set(name, i = this.rig.find(name));
    return i;
  }

  // The first tier of a building as it leaves the drawing board.
  still() {
    this.arm.begin();
    if (this.kind === 'super') this.vault(0, 0, 0, 0, 0);
    for (let tier = 2; tier <= 5; tier++) this.arm.hide(this.bone('tier' + tier));
  }
  // Everything but one part hidden.
  only(name: string) {
    this.arm.begin();
    this.rig.bones.forEach((b, i) => { if (i && b.name !== name) this.arm.hide(i); });
    // Its own parents are among the hidden.
    const i = this.bone(name);
    if (i >= 0) this.arm.put(i, ...this.rig.bones[i].at);
  }

  // Returns how the whole model turns about the ground: its heading.
  pose(a: Actor, m: Memory, x: number, z: number, f: Frame, frozen = false) {
    const { arm } = this;
    arm.begin();
    const dt = frozen ? 0 : observe(m, a, x, z, f);
    if (a.spec.size) { this.building(a, m, f, frozen, dt); return f.yaw; }
    if (this.soldier) { this.soldier.pose(a, m, f, dt); return m.facing; }
    if (a.spec.air) this.flyer(a, m, f, dt);
    else if (a.spec.group === 6) this.ship(a, m, f, dt);
    else this.vehicle(a, m, f, dt);
    // Barrels and rounds ride on the turret, so they come after it.
    this.common(a, m, f, dt);
    return a.spec.air && a.kind !== 'ac130' ? f.aim : f.yaw;
  }

  private outlet(faction: Faction, weapon: number, tube: number): Outlet {
    const { rig, kind, ends } = this, { bones } = rig, weaponBone = rig.find('weapon');
    const tip = (part: number, bone = bones[part].parent): Outlet => ({ bone, at: ends[part][0], way: AHEAD });
    const seat = (name: string, mount: Mount, rise = 0): Outlet => {
      const n = tube % mount.side.length;
      return { bone: Math.max(0, rig.find(name)), at: [mount.side[n], mount.height + (mount.rise?.[n] ?? 0), (mount.pivot ?? 0) + mount.forward + (mount.reach?.[n] ?? 0)], way: [0, Math.sin(rise), Math.cos(rise)] };
    };
    const list = this.marks[weapon].length ? this.marks[weapon] : this.marks[0];
    if (list.length) { const i = list[tube % list.length]; return { bone: i, at: [...bones[i].at], way: bones[i].d ?? AHEAD }; }
    if (weaponBone >= 0) return tip(weaponBone, weaponBone);
    const mounts = mountsOf(kind, faction);
    if (kind === 'bastion') return weapon ? tip(this.rounds[(tube & 1) * (this.rounds.length >> 1)] ?? this.part) : seat('ring', mounts![0]);
    if (kind === 'tower') return seat('gun', mounts![0]);
    if (kind === 'sam') return seat('gun', mounts![0], REST.sam);
    if (kind === 'bunker') return tip(rig.find('tube' + tube % 2));
    if (this.gun >= 0) return tip(this.gun, this.gun);
    return { bone: Math.max(0, this.body), at: [0, SPECS[kind].height * .7, 0], way: AHEAD };
  }

  // The mouth of a barrel in the pose just struck, in model space, and which
  // way it points. Recoil and an empty launch tube do not move it.
  muzzle(faction: Faction, weapon: number, tube: number, out: Muzzle) {
    const key = weapon * LOG + tube % LOG, { arm, at, tail } = this;
    let o = this.outlets.get(key);
    if (!o) this.outlets.set(key, o = this.outlet(faction, weapon, tube));
    const pivot = this.rig.bones[o.bone].at, [u, v, w] = o.way, back = this.pipes.find(p => p.arm === weapon && p.tube === tube % p.of)?.back ?? 0;
    const x = o.at[0] - pivot[0] + u * back, y = o.at[1] - pivot[1] + v * back, z = o.at[2] - pivot[2] + w * back;
    arm.spot(o.bone, at, x, y, z);
    arm.spot(o.bone, tail, x - u, y - v, z - w);
    out.x = at[0]; out.y = at[1]; out.z = at[2];
    out.ux = at[0] - tail[0]; out.uy = at[1] - tail[1]; out.uz = at[2] - tail[2];
    return out;
  }

  // Where a point of the hull is in the pose just drawn.
  hull([x, y, z]: Vec, out: Vec) {
    const i = Math.max(0, this.body), { at } = this.rig.bones[i];
    this.arm.spot(i, out, x - at[0], y - at[1], z - at[2]);
    return out;
  }

  // Where the pivot of a part that moves by itself has got to.
  place(name: string, out: Vec) { return this.arm.spot(this.bone(name), out); }

  // Seconds since a tube last let go. Those of a volley do so one by one.
  private since(m: Memory, f: Frame, weapon: number, tube: number, of: number) {
    let t = Infinity;
    for (let s = tube; s < LOG; s += of) {
      const past = f.now - m.shots[weapon][s];
      if (past >= 0 && past < t) t = past;
    }
    return t;
  }

  private common(a: Actor, m: Memory, f: Frame, dt: number) {
    const { arm } = this, { bones } = this.rig;
    for (const p of this.pipes) {
      const { cycle, gun } = gunOf(a.spec, p.arm), t = this.since(m, f, p.arm, p.tube, p.of);
      p.back = recoil(t, .045, Math.min(.55, cycle * p.of * .7)) * (bones[p.bone].k ?? .2);
      arm.set(p.bone, -p.way[0] * p.back, -p.way[1] * p.back, -p.way[2] * p.back);
      // The rails of a railgun stay hot for a while.
      arm.glow(p.bone, gun === 'pulse' ? 1.3 * Math.exp(-t * 1.5) : .34 * Math.exp(-t * 3) * (cycle > 1 ? 1 : .5));
    }
    if (a.spec.launcher) this.battery(a, m);
    // A missile leaves its own tube empty until the next one slides in.
    else for (const p of this.loads) {
      const w = gunOf(a.spec, p.arm), t = this.since(m, f, p.arm, p.tube, p.of);
      const ready = clamp((t - w.cycle * p.of / w.rounds * .55) / .35, 0, 1);
      if (ready < .98) arm.set(p.bone, 0, 0, 0, 0, 0, 0, Math.max(.001, ready));
    }
    for (const i of this.aerials) arm.set(i, 0, 0, 0, clamp(m.pitch * 2.2 - m.speed * .02, -.4, .3) + .03 * Math.sin(f.now * 7 + i), 0, clamp(m.roll * 2.2, -.3, .3) + .025 * Math.sin(f.now * 5.3 + i));
    if (this.dish >= 0) {
      // Search radars go round and round. One that lays guns looks ahead as
      // soon as they have a target, and the panel has a drive of its own.
      if (a.kind === 'c4isr') this.outpost(a, m, f, dt);
      else if (a.kind === 'shilka' && m.aimed > .3) m.dish -= shortTurn(m.dish) * (1 - Math.exp(-dt * 7));
      else m.dish += dt * (a.kind === 'shilka' ? 2.6 : 1.6);
      arm.set(this.dish, 0, 0, 0, 0, m.dish);
    }
    for (const i of this.jacks) arm.set(i, 0, -(bones[i].k ?? .2) * dug(m.lift), 0);
    // Charges on the stern are gone once they have been laid.
    if (a.kind === 'cb90') for (let i = a.mines; i < 4; i++) arm.hide(this.bone('charge' + i));
  }

  // A ballistic missile stands on its launcher until it has left, and the next
  // one is there in the last second of the reload. Shortly before the launch
  // the clamps let go and the lids over the tubes spring open. They shut again
  // on the way down.
  // On the turntable a missile that has left is still part of the model.
  private battery(a: Actor, m: Memory) {
    const { arm } = this, { flown } = m, gone = a.cooldown > 0 ? a.spec.rounds - (a.siege?.left ?? 0) : 0, open = ease(clamp((m.lift - .84) / .13, 0, 1));
    for (const p of this.loads) if (p.tube < gone) if (flown?.[p.tube]) arm.set(p.bone, 0, 0, flown[p.tube]); else arm.set(p.bone, 0, 0, 0, 0, 0, 0, Math.max(.001, ease(clamp(1 - a.cooldown, 0, 1))));
    for (let i = 0; i < 2; i++) arm.set(this.bone('cap' + i), 0, 0, 0, -2.3 * open);
    arm.set(this.bone('clampL'), 0, 0, 0, 0, 0, -1.25 * open); arm.set(this.bone('clampR'), 0, 0, 0, 0, 0, 1.25 * open);
  }

  // The radar of a command post stands up and searches as soon as it halts and
  // lies flat on the roof on the march. The drone takes off once and for all: it
  // circles over the vehicle, falls a little behind when that drives off and
  // leans into the way. On the turntable it stays low enough to be seen.
  private outpost(a: Actor, m: Memory, f: Frame, dt: number) {
    const { arm } = this, off = shortTurn(m.dish), drone = this.bone('drone'), wreck = !!f.dying;
    if (a.moving) m.dish = Math.abs(off) > .04 ? off - Math.sign(off) * Math.min(Math.abs(off), dt * 3.6) : 0;
    else if (m.open > .97) m.dish += dt * 1.1;
    if (!a.moving || Math.abs(off) < .05) m.open = clamp(m.open + (a.moving ? -dt : dt) / 1.1, 0, 1);
    arm.set(this.bone('panel'), 0, 0, 0, -1.42 * (1 - ease(m.open)));
    m.drone = clamp(m.drone + (wreck ? -dt * 1.6 : dt) / 1.6, 0, 1);
    m.trail = towards(m.trail, clamp(m.speed * .2, -.6, 1.4), dt, 1.7);
    const up = ease(m.drone), wide = up * up, t = f.now * .55 + a.id, pull = clamp(Math.abs(m.trail), 0, 1), size = 1 + up * (f.low ? .15 : .75);
    const turn = shortTurn(t + Math.PI / 2) * (1 - pull);
    arm.set(drone, wide * (1.05 - .5 * pull) * Math.sin(t), up * (f.low ? 1.25 : 3.1) + wide * .1 * Math.sin(f.now * 2.3), wide * (.25 + (.95 - .5 * pull) * Math.cos(t) - 1.5 * m.trail),
      wide * (.1 * Math.sin(t) + .3 * m.trail), up * turn, -wide * (.16 * (1 - pull) + .12 * Math.sin(f.now * 1.3)), size);
    for (let i = 0; i < 4; i++) arm.set(this.bone('spin' + i), 0, 0, 0, 0, m.drone > 0 ? f.now * (i % 2 ? -41 : 41) : 0);
  }

  // How far the deck dips on a bearing off the bow.
  private lean(yaw: number) { return this.nose * Math.cos(yaw) - this.heel * Math.sin(yaw); }

  // The bearing and elevation of the main weapon.
  private lay(a: Actor, m: Memory, f: Frame) {
    const { arm } = this, raise = RAISE[a.kind], turn = shortTurn(f.aim - f.yaw);
    if (raise != null) {
      // The clamp lets go of the barrel, it rises, and only then it comes round.
      const lift = raise * raised(m.lift);
      arm.set(this.turret, 0, 0, 0, 0, turn * ease(clamp((m.lift - .24) / .5, 0, 1)));
      arm.set(this.gun, 0, 0, 0, -lift);
      arm.set(this.bone('lock'), 0, 0, 0, -1.5 * ease(clamp(m.lift / .3, 0, 1)));
      this.push(lift);
      return;
    }
    const [low, high] = SWING[a.kind] ?? [-.6, 1.15], rise = clamp(m.tilt + this.lean(turn), low, high);
    const both = [this.turret, this.gun, this.bone('hood0'), this.bone('turret2'), this.bone('gun2'), this.bone('hood1')];
    for (let i = 0; i < 6; i += 3) {
      if (both[i] >= 0) arm.set(both[i], 0, 0, 0, 0, turn);
      if (both[i + 1] >= 0) arm.set(both[i + 1], 0, 0, 0, -rise, both[i] >= 0 ? 0 : turn);
      // Stealth housings open over the gun before it fires.
      if (both[i + 2] >= 0) arm.set(both[i + 2], 0, 0, 0, -.5 * ease(m.open) - rise);
    }
  }
  // Hydraulic rams between the carriage and the barrel. The shell turns about
  // its foot and the rod about its head, so they stay in line at any height.
  private push(lift: number) {
    const { bones } = this.rig, t = bones[this.gun].at, cos = Math.cos(lift), sin = Math.sin(lift);
    for (const [n, i] of this.rams.entries()) {
      const a = bones[i].at, rod = this.bone('rod' + n), b = bones[rod].at;
      const y = b[1] - t[1], z = b[2] - t[2], turned = Math.atan2(b[1] - a[1], b[2] - a[2]) - Math.atan2(t[1] + y * cos + z * sin - a[1], t[2] + z * cos - y * sin - a[2]);
      this.arm.set(i, 0, 0, 0, turned);
      this.arm.set(rod, 0, 0, 0, turned + lift);
    }
  }

  // Weapons on a ring of their own, on the hull or on top of the turret.
  private rings(a: Actor, m: Memory, f: Frame) {
    const { arm } = this, { bones } = this.rig;
    for (let n = 1; n <= a.kits.length; n++) {
      const ring = this.bone('ring' + n), tilt = this.bone('tilt' + n), turn = m.rings[n];
      if (tilt < 0) continue;
      const aloft = ring >= 0 && bones[ring].parent === this.turret && this.turret >= 0;
      if (ring >= 0) arm.set(ring, 0, 0, 0, 0, shortTurn(turn - (aloft ? f.aim - f.yaw : 0)));
      arm.set(tilt, 0, 0, 0, -clamp(m.tilts[n] + this.lean(ring < 0 ? f.aim - f.yaw : turn), -1.2, 1.3));
    }
  }
  // The gunners at the doors of a transport look out to their own side.
  private doors(a: Actor, m: Memory, dt: number) {
    const { target, turn } = a.kits[0];
    for (const [i, name] of ['1', '1R'].entries()) {
      const side = i ? -1 : 1, mine = !!target && (turn >= 0) === (side > 0), yaw = mine ? side * clamp(turn * side, .25, 2.9) : side * Math.PI / 2;
      m.doors[i] = towards(m.doors[i], yaw, dt, mine ? 14 : 4);
      this.arm.set(this.bone('ring' + name), 0, 0, 0, 0, m.doors[i]);
      this.arm.set(this.bone('tilt' + name), 0, 0, 0, mine ? -clamp(m.tilts[1] + this.lean(m.doors[i]), -1.2, .3) : .12);
    }
  }

  private vehicle(a: Actor, m: Memory, f: Frame, dt: number) {
    const { arm } = this, { bones } = this.rig, wreck = f.dying, blown = clamp(wreck / .9, 0, 1), wet = ease(m.wet);
    const hum = wreck ? 0 : (.005 * Math.sin(f.now * 38 + a.id) + .012 * Math.min(1, Math.abs(m.speed) / 2) * Math.sin((m.left + m.right) * 1.9)) * (1 - wet);
    // On its outriggers the hull stands a hand higher. In the water it floats
    // with the deck just clear and the bow up as it pushes on.
    const jacked = this.jacks.length ? .05 * clamp((m.lift - .2) / .2, 0, 1) : 0, t = f.now * 1.5 + a.id * 1.3;
    this.nose = m.pitch + (wreck ? -.05 : 0) + wet * (.02 * Math.sin(t * .8 + 1) - .05 * m.run);
    this.heel = m.roll + (wreck ? .06 * (a.id % 2 ? 1 : -1) : 0) + wet * .03 * Math.sin(t * .73);
    const sunk = wet * (.4 + .03 * Math.sin(t));
    arm.set(this.body, 0, hum + jacked - sunk, 0, this.nose, 0, this.heel);
    // A tractor turns into the bend ahead of its trailer.
    const tow = this.bone('tow');
    if (tow >= 0) arm.set(tow, 0, 0, 0, 0, wreck ? .22 : clamp(m.turn * (m.speed < -.1 ? -.7 : .7), -.34, .34));
    for (const i of this.wheels) {
      const { at, r = .3, k = 0 } = bones[i], roll = (at[0] > 0 ? m.left : m.right) / r;
      const bump = wreck ? 0 : .014 * Math.sin(roll * 1.3 + i * 2) * Math.min(1, Math.abs(m.speed) / 2) * (1 - wet);
      arm.set(i, 0, bump - sunk, 0, roll, k * clamp(m.turn * (m.speed < -.1 ? -.45 : .45), -.55, .55));
    }
    for (const [n, i] of this.belts.entries()) if (i >= 0) { arm.set(i, 0, -sunk); arm.belt(i, wrap((n ? m.right : m.left) / (bones[i].r ?? .15))); }
    this.lay(a, m, f);
    this.rings(a, m, f);
    if (blown > 0 && this.turret >= 0) {
      // The ammunition throws the turret clear.
      const up = 2.3 * Math.sin(Math.PI * Math.min(1, blown * 1.04)), side = a.id % 2 ? 1 : -1;
      arm.set(this.turret, side * .5 * blown, Math.max(up, -.12), -.45 * blown, .5 * Math.sin(blown * 3.1) + .16 * blown, f.aim - f.yaw + blown * 1.7 * side, .34 * blown * side);
    }
    if (a.kind === 'bradley') for (const i of [0, 1]) {
      // The launchers of the active protection system jump as they throw.
      const kick = recoil(a.nextSpecial > 0 ? f.now - a.nextSpecial + 8 : Infinity, .04, .7);
      arm.set(this.bone('fist' + i), 0, -.05 * kick, 0, -.35 * kick, (i ? -1 : 1) * (.5 * Math.sin(f.now * .8 + a.id) * (1 - m.aimed)));
    }
  }

  private flyer(a: Actor, m: Memory, f: Frame, dt: number) {
    const { arm } = this, { bones } = this.rig, jet = a.spec.group === 4, big = a.kind === 'vuc2' || a.kind === 'ac130';
    const v = clamp(m.speed / Math.max(.5, a.spec.speed / f.fit), -1, 1), fall = f.dying;
    // Nose up in a climb and in the flare, and up on the wheels it is level.
    const aloft = jet ? clamp(1 + a.lift / 4.11, 0, 1) : 1;
    if (jet) m.tip = towards(m.tip, clamp(a.vario * (a.vario > 0 ? .1 : .035), -.12, .36), dt, 6);
    const pitch = a.landed ? 0 : jet ? (a.target ? .07 : .02) * aloft - m.tip : big ? .05 * v + .012 * Math.sin(f.now * .7 + a.id) : .24 * v + .02 * Math.sin(f.now * 1.5 + a.id);
    const roll = a.landed ? 0 : clamp(-m.turn * (jet ? .46 * aloft : big ? .16 : .24), -.75, .75) + (jet ? 0 : .022 * Math.sin(f.now * 1.9 + a.id * 2));
    this.nose = pitch + m.pitch; this.heel = roll + m.roll;
    arm.set(this.body, 0, 0, 0, this.nose + fall * .7, fall * (big ? .5 : 2.6), this.heel + fall * (a.id % 2 ? .8 : -.8));
    for (const [n, i] of this.spinners.entries()) {
      // Main rotors turn level, tail rotors turn sideways.
      const w = (f.now * 23 + n) * (n % 2 ? -1 : 1);
      if (bones[i].k) arm.set(i, 0, 0, 0, w * 1.4); else arm.set(i, 0, 0, 0, 0, w);
    }
    for (const [n, i] of this.props.entries()) arm.set(i, 0, 0, 0, 0, 0, f.now * (a.kind === 'ac130' ? 27 : 15 + 9 * Math.abs(v)) * (n % 2 ? -1 : 1));
    // The turret of the flying battery points wherever its target is.
    if (a.kind === 'ac130') this.lay(a, m, f);
    if (a.kind === 'mi171') this.doors(a, m, dt); else this.rings(a, m, f);
    const eye = this.bone('eye');
    if (eye >= 0) arm.set(eye, 0, 0, 0, .35 * m.aimed + .12 * Math.sin(f.now * .8), m.eye);
    const gear = this.bone('gear'), burner = this.bone('burner'), bay = this.bone('bayL');
    if (gear >= 0 && (jet || big) && !a.landed && a.lift > -2.6) arm.hide(gear);
    if (burner >= 0) arm.glow(burner, (a.landed || a.leg === 'bench' ? 0 : a.leg === 'spool' ? 2.2 * clamp(1 - (a.legAt - f.now) / .5, 0, 1) :
      a.leg === 'run' ? 2.6 : a.leg === 'final' ? .5 : 1.6) * (1 + .22 * Math.sin(f.now * 47)));
    if (bay >= 0) {
      // The doors open just before a launch and shut right after it.
      const open = f.now - a.lastFire < .75 || !!a.target && a.reload < .3 && !a.landed && aloft === 1;
      m.open = towards(m.open, open ? 1 : 0, dt, open ? 16 : 6);
      arm.set(bay, 0, 0, 0, 0, 0, m.open * 1.5); arm.set(this.bone('bayR'), 0, 0, 0, 0, 0, -m.open * 1.5);
    }
  }

  private ship(a: Actor, m: Memory, f: Frame, dt: number) {
    const { arm } = this, t = f.now * 1.1 + a.id * 1.3, size = a.box.length, way = clamp(m.speed / Math.max(.5, a.spec.speed), -1, 1);
    const sinking = clamp(f.dying / 3.4, 0, 1), sub = a.kind === 'kilo';
    const dive = sub ? .62 * m.depth : 0, plane = size < 2.2 ? .1 : .025;
    this.nose = m.pitch * .6 - way * plane + .03 * Math.sin(t * .8 + 1) * 1.6 / size - sinking * .42;
    this.heel = m.roll * .8 + clamp(m.turn * way * .3, -.2, .2) + .05 * Math.sin(t * .73) * Math.min(1, 2.4 / size) + sinking * .7 * (a.id % 2 ? 1 : -1);
    arm.set(this.body, 0, .045 * Math.sin(t) - dive - sinking ** 2 * (1.4 + size * .5) + Math.max(0, way) * plane, 0, this.nose, 0, this.heel);
    for (const [n, i] of this.props.entries()) arm.set(i, 0, 0, 0, 0, 0, f.now * (4 + 16 * Math.abs(way)) * (n % 2 ? -1 : 1));
    if (!sub) m.open = towards(m.open, a.target || f.now - a.lastFire < 1.5 ? 1 : 0, dt, 5);
    this.lay(a, m, f);
    this.rings(a, m, f);
    if (!sub) return;
    arm.set(this.bone('mast'), 0, .5 * m.depth, 0, 0, .8 * Math.sin(f.now * .5 + a.id));
    // The lid of a launch cell flies open, lets its missile out and shuts.
    for (let i = 0; i < 4; i++) {
      let left = -Infinity;
      for (let s = i; s < LOG; s += 4) left = Math.max(left, m.shots[1][s]);
      const past = f.now - left + .35;
      arm.set(this.bone('lid' + i), 0, 0, 0, 0, 0, (i % 2 ? 1 : -1) * 2 * ease(clamp(past / .26, 0, 1)) * (1 - ease(clamp((past - 1.5) / .7, 0, 1))));
    }
  }

  // Torpedo ring and missile launcher look for their own targets.
  private bastion(a: Actor, m: Memory, f: Frame) {
    const { arm } = this, t = f.now * .9 + a.id, kit = a.kits[0];
    arm.set(this.body, 0, .05 * Math.sin(t), 0, .012 * Math.sin(t * .8), 0, .014 * Math.sin(t * .63 + 1));
    arm.set(this.bone('ring'), 0, 0, 0, 0, f.aim - f.yaw);
    arm.set(this.part, 0, 0, 0, 0, m.rings[1]);
    arm.set(this.gun, 0, 0, 0, a.build ? 0 : -m.tilts[1] - .03 * Math.sin(f.now * .7 + a.id));
    arm.set(this.dish, 0, 0, 0, 0, f.now * 1.4);
    // The cell that has just fired stays empty for a moment.
    if (kit.reload > .5) arm.hide(this.rounds[(kit.fired & 1) * (this.rounds.length >> 1)] ?? -1);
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

  // Turns a part that hangs on a hinge at this place of a round rim, inwards
  // over the middle or the other way.
  private fold(i: number, place: number, by: number) {
    const x = Math.cos(place), z = -Math.sin(place), s = Math.sin(by), c = Math.cos(by), t = 1 - c;
    this.arm.set(i, 0, 0, 0, Math.asin(clamp(s * x, -1, 1)), Math.atan2(t * x * z, t * z * z + c), Math.atan2(s * z, c));
  }
  // The shaft of a superweapon: how far it is shut, how far the mast stands
  // out of it and how busy the works are. The missile is placed by itself.
  private vault(shut: number, mast: number, work: number, spin: number, now: number, power = 0) {
    const { arm } = this, lid = this.bone('lidL');
    if (lid >= 0) {
      const open = 1.95 * (1 - ease(shut));
      arm.set(lid, 0, 0, 0, 0, 0, -open); arm.set(this.bone('lidR'), 0, 0, 0, 0, 0, open);
      // The crane works over the closed doors and swings aside for the rest.
      arm.set(this.bone('boom'), 0, .05 * work * Math.sin(now * 1.7), 0, 0, 1.75 * (1 - work) + craneAt(now) * work);
      for (const i of [0, 1]) {
        arm.set(this.bone('fan' + i), 0, 0, 0, 0, spin * (i ? -1 : 1));
        arm.set(this.bone('pump' + i), 0, .15 * work * Math.sin(now * 4.2 + i * Math.PI), 0);
      }
      if (!mast) arm.hide(this.part);
      return;
    }
    const wide = ease(clamp((mast - .55) / .45, 0, 1));
    for (let k = 0; k < 6; k++) {
      this.fold(this.bone('iris' + k), (k + .5) * Math.PI / 3, 2 * (1 - ease(shut)));
      this.fold(this.bone('petal' + k), (k + .5) * Math.PI / 3, -(1 - wide));
    }
    for (const i of [0, 1]) arm.set(this.bone('coil' + i), 0, work * (i ? .55 : 1) + work * .06 * Math.sin(now * 2.1 + i * 2) + power * (i ? .5 : 1.1), 0,
      .12 * work * Math.sin(now * 1.3 + i), spin * (i ? -.62 : 1), .12 * work * Math.cos(now * 1.1 + i));
    // The mast turns faster and faster until the beam goes out.
    arm.set(this.part, 0, -3.7 * (1 - mast) + .012 * power * Math.sin(now * 60), 0, 0, now * .3 + 11 * power * power);
  }

  private building(a: Actor, m: Memory, f: Frame, frozen: boolean, dt: number) {
    const { arm } = this;
    this.works(a);
    if (a.kind === 'bastion') { this.bastion(a, m, f); return; }
    if (this.body >= 0 && this.rig.find('hips') < 0) arm.set(this.body);
    const { part } = this;
    if (part < 0) return;
    if (a.kind === 'super') {
      // Doors that are told to do something else on the way turn back slowly.
      const w = works(a), slow = dt > 0 ? dt * .45 : 1;
      m.open += clamp(w.shut - m.open, -slow, slow);
      m.mast += clamp((a.armed ? w.risen : .35) - m.mast, -slow * 1.4, slow * 1.4);
      m.work += clamp(w.work - m.work, dt > 0 ? -dt * .8 : -1, dt > 0 ? dt * .8 : 1);
      // One that is on its way up when the order is taken back sinks again.
      m.rise = a.armed ? a.cast ? 0 : w.risen : Math.max(0, m.rise - dt * .35);
      const left = a.cast ? a.cast.end - f.now : Infinity, power = a.faction === 'ld' ? clamp((LAUNCH_TIME - left) / 2.2, 0, 1) : 0;
      m.spin += dt * (.6 + 9 * m.work * (.45 + .55 * w.made) + 16 * power);
      this.vault(m.open, m.mast, m.work, m.spin, f.now, power);
      if (a.faction === 'ld') return;
      const lift = rising(a, a.cast, f.now) / TALL, up = a.armed ? w.risen : m.rise;
      if (lift === Infinity || up <= 0) arm.hide(part); else arm.set(part, 0, lift - DEEP - (1 - up) * 3.5, 0);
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
