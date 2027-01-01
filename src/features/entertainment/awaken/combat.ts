import {
  AA_SPEED, CHARGES, FUSE, GUARD, JET_ENERGY, LOB, LOFT, MINE_GLOW, MINE_RADIUS, PADDING, SHELL_SPEED, SHIP, SPECS, STRIKE_WARNING, VOLLEY_COST, X, Z,
  afloat, altitude, arsenalOf, bazooka, clamp, dist2, gunOf, heading, hoist, isAA, isShip, mountsOf, padded, shortTurn, storey, world, type Arm, type Charge, type Gun, type Kind, type Mount, type Point, type Profile, type Side, type Weapon,
} from './arsenal';
import type { Leg } from './aviation';
import type { Rope } from './ropes';
import { provoke, type Grudge } from './garrison';
import type { Duty } from './patrol';
import { footprint } from './contacts';
import { facing, submerged, uphill, wallOf } from './sight';
import { timeFor, travel } from './ballistics';
import { CLIMB, airtime, poseOf } from './warhead';
import { emit, numbed, spot, surge, tagged } from './electronics';
import { operate, type Siege } from './launcher';
import { reckon } from './feats';
import { RUBBLE_TIME } from './construction';
import { LIT } from './recon';
import { FRAME, GIVEN, alive, aimHeight, aloft, canHit, elevation, emerge, flight, overt, ready, running, seenBy, sightOf, STEP, strikes, visible, type Actor, type Battle, type Shot } from './battle';

type Cast = Point & { end: number; radius: number };
// What the crew of a further weapon is up to. It turns relative to the hull.
export type Kit = { turn: number; reload: number; kick: number; fired: number; target: Actor | null };
// A charge in the ground, in the water or stuck to something. One with a fuse
// goes off by itself.
export type Mine = Point & { side: Side; owner: Actor; born: number; blown: number; work: Charge; damage: number; fuse?: number; on?: Actor; rock?: true; seen?: number };
// Where a beam ends, drawn until it goes out.
export type Ray = Point & { y: number; until: number; foe: Actor | null };
const MISSILE_LIFE = 8;
// Tubes on deck stay this far off the bow, clear of the bridge.
const TORPEDO_SPEED = world(6.5), CLEAR = .41, DRONE_SPEED = world(6);
// Cells a second. Shells and bullets are over in a flash, missiles slow enough
// for the eye to follow.
const SPEEDS: Partial<Record<Gun, number>> = {
  cruise:11, burst:95, cannon:135, pulse:216, rocket:15, plasma:24, naval:100, bomb:9.5,
};
// Shells of the Shilka are slow enough to watch the whole stream go up.
const FLAK = world(30);
const PACE: Partial<Record<Kind, number>> = { b41:12, xcb01:9.5, javelin:10.5, apache:16, gepard:12, su30:15 };
// Guns that throw a shell much slower than a tank does.
const LAZY: Partial<Record<Kind, number>> = { xcb01:78, ac130:72 };
const flightSpeed = (a: Actor, gun: Gun, air: boolean) => gun === 'torpedo' ? TORPEDO_SPEED : gun === 'drone' ? DRONE_SPEED :
  gun === 'burst' && a.kind === 'shilka' ? FLAK : gun === 'howitzer' ? SHELL_SPEED : gun === 'salvo' ? a.kind === 'himars' ? world(13) : world(18) :
  gun === 'cannon' && LAZY[a.kind] ? world(LAZY[a.kind]!) : gun === 'rocket' ? air ? AA_SPEED : world(PACE[a.kind] ?? 13) : world(SPEEDS[gun] ?? 48);
// Missiles that look for their target themselves. Those that climb high and
// come down on it follow a curve of their own.
const tops = (a: Actor, gun: Gun) => a.kind === 'javelin' || a.kind === 'himars' && gun === 'salvo' || gun === 'cruise';
const homes = (a: Actor, gun: Gun) => gun === 'drone' || gun === 'torpedo' || gun === 'plasma' || gun === 'bomb' || gun === 'rocket' && a.kind !== 'b41' && a.kind !== 'javelin';
const MISSILES: ReadonlySet<Gun> = new Set<Gun>(['rocket','plasma','cruise','salvo']);
// What an active protection system, flares or a seeker gone blind can stop.
const steered = (s: Shot) => MISSILES.has(s.gun) && (s.mode === 'guided' || !!s.seeks);
// How far off its nose a weapon that is part of the hull may fire.
const ARC: Partial<Record<Kind, number>> = { kilo:.3, mi171:.1, apache:.6, gepard:9, vuc2:9 };
export const arcOf = (k: Kind) => ARC[k] ?? 0;
// Whoever has to point the whole hull at the target.
export const fixed = (k: Kind) => k === 'kilo' || k === 'mi171' || k === 'apache';
export const combatState = (kind: Kind, s: Profile) => ({
  fired: 0, barrel: 0, salvoEnd: 0, lastFire: -Infinity, locked: 0, lastHit: -Infinity, lastDamage: -Infinity,
  hidden: false, exposed: 0,
  burnUntil: 0, burn: 0, nextBurn: 0, burner: null as Actor | null, slow: 0,
  boost: 0, lift: 0, energy: JET_ENERGY, returning: false, landed: false,
  runway: null as Actor | null, bay: 0, patrol: null as Point | null, lastVictim: null as Actor | null, passUntil: 0,
  noFire: false, cast: null as Cast | null, armed: false, cooldown: 0,
  ...laterState(kind,s),
});
// Fields added after matches could already be saved. An older save starts
// from these values.
export const laterState = (kind: Kind, s: Profile) => ({
  // From 0 on the march to 1 once kneeling, prone or with the barrel up.
  // Out of power, blended in with the ground, on a rope between a helicopter
  // and the ground, and whether anybody hangs on the ropes of this one.
  dark: false, camo: false, rope: null as Rope | null, roped: false,
  posture: 0, movedAt: -Infinity, wading: false, wooded: false,
  // Height of the ground below, and which armies see it against the sky.
  ground: 0, oldGround: 0, spotted: 0,
  // Until when each army sees whoever has just hit it, wherever that one is,
  // and when the player last saw it.
  betrayed: [-9,-9] as [number, number], seenAt: -Infinity,
  // Whether the line to the current target is free, and when it last was.
  lineOn: null as Actor | null, line: true, lineAt: 0, lineSeen: -Infinity,
  // Where a shot from out of sight came from.
  alarm: null as (Point & { until: number }) | null,
  // How far it has swung off its course to pass somebody, since when the way
  // ahead has been free again, and a pause in a jam that nobody gets through.
  veer: 0, freeAt: 0, waitUntil: 0, waits: 0,
  // Where it is walking to right now, the corners still to come on the way
  // round the others, where it got stuck lately, when it last looked ahead
  // and until when it sticks to the side on which it passes somebody.
  toward: null as Point | null, trail: [] as Point[], snags: [] as (Point & { until: number })[], scoutAt: 0, holdUntil: 0,
  // When it last had to queue behind somebody.
  queuedAt: -9,
  // For the keepers of a post: where each belongs, who has shot at it, and
  // whether it is out to get them.
  station: null as (Point & { aim: number }) | null, grudge: null as Grudge | null, roused: false,
  // Where a foe went out of sight, worth a few more rounds.
  lost: null as (Point & { until: number }) | null,
  // The closest armed foe in reach, whatever the weapon is aimed at, and what
  // it fires at in passing while it goes after another target.
  menace: null as Actor | null, prey: null as Actor | null,
  // Whom the rest of a burst is meant for. The gun stays on them until then.
  burst: null as { foe: Actor; until: number } | null,
  // The round the player has sent it on, see patrol.ts.
  duty: null as Duty | null,
  // Where the player has moved it to, and how often it has walked back there.
  anchor: null as (Point & { back: number }) | null,
  // A foe whose cover swallowed the last round, and from where it was fired.
  foul: null as (Point & { foe: Actor; until: number }) | null,
  // A better firing position the unit is on its way to.
  post: null as (Point & { foe: Actor; until: number }) | null, postAt: 0, misses: 0,
  // From where it hopes to see a foe again that slipped behind something.
  quest: null as (Point & { until: number; firm?: boolean }) | null,
  // The closest thing in reach that the weapon can do nothing to.
  shun: null as Actor | null,
  // What the main weapon is laid on, whether or not it may fire yet.
  mark: null as Actor | null,
  // The crews of its further weapons, and where a laser or microwave points.
  kits: s.arms.map((): Kit => ({ turn: 0, reload: 0, kick: 0, fired: 0, target: null })), ray: null as Ray | null,
  // Until when a screen of smoke hides it, and when the next one is ready.
  smoke: 0, smokeAt: 0,
  // Until when nothing on board works, and until when electromagnetic waves
  // slow its guns down and weaken its armour, by which shares.
  stun: 0, numbed: 0, numbSlow: 0, numbStrip: 0,
  // Reactive bricks left, when the fight began, and until when a laser marks it.
  era: 3, opened: -99, lased: 0,
  // Inside the shield of a command post: the share of a hit it turns away and
  // what it adds to the damage of whoever stands there.
  ward: 0, fury: 0,
  // Marked by the drone of a command post: until when, how much more it takes,
  // by whom and for which side. And until when the marks of this one last.
  tagged: 0, tagWeight: 0, tagger: 0, tagSide: 0 as Side, tagEnd: 0,
  // Where a ballistic missile is to go, while its launcher is being raised.
  siege: null as Siege | null,
  // Troops on board, and the helicopter somebody is on the way to.
  cargo: [] as Actor[], board: null as Actor | null, aboard: false,
  // Speed, rate of climb and what a fighter is up to. A negative speed means
  // it was already on its way when the match was saved.
  airspeed: -1, vario: 0, oldLift: 0, leg: '' as Leg, legAt: 0, approach: 0, recalled: false,
  ambush: 0, fresh: true, guarded: false, nextSpecial: 0,
  // Where somebody goes on their own account, how far and when a shock wave
  // has thrown them back, and the end of the way they
  // were last sent on. A driver has been waiting since the last danger.
  errand: null as Point | null, shove: null as (Point & { at: number }) | null, goalX: 1e9, goalZ: 1e9, waited: -9,
  // How much stronger than others of its kind it is, whether nothing can hurt
  // it and whether it came as a guest that takes up no quarters.
  // How much bigger than its kind it was built.
  elite: 1, giant: 1, sealed: false, guest: false,
  // Charges it carries, the time until the next one, and where they are to go.
  mines: CHARGES[kind]?.count ?? 0, refill: 0, digs: [] as (Point & { on?: Actor; rock?: true })[], digging: 0,
});
export type CombatState = ReturnType<typeof combatState>;
// Some are more than their kind. Their profile follows from it.
export const promote = (s: Profile, elite: number, giant = 1): Profile => elite === 1 && giant === 1 ? s :
  { ...s, hp:Math.round(s.hp*elite), damage:Math.round(s.damage*(1+(elite-1)*.35)), height:s.height*giant };
export function exalt(a: Actor, elite: number) {
  a.elite = elite;
  a.spec = promote(a.spec,elite);
  a.hp = a.spec.hp;
}
// Built to frighten: the same machine, half as big again.
export function enlarge(a: Actor, giant: number) {
  a.giant = giant;
  a.spec = { ...a.spec, height:a.spec.height*giant };
  outgrow(a);
}
// Each level a building is raised to makes it sturdier: this share of the
// health and the armour of a plain one comes on top of whatever it has.
export const STURDY = .3;
export const sturdy = (s: Profile, kind: Kind, tier: number): Profile => tier < 2 || !s.size ? s :
  { ...s, hp:s.hp+Math.round(SPECS[kind].hp*STURDY*(tier-1)), armor:s.armor+SPECS[kind].armor*STURDY*(tier-1) };
export function raise(a: Actor, tier: number) {
  if (tier === a.tier) return a;
  const more = STURDY*(tier-a.tier), {hp,armor} = SPECS[a.kind];
  if (a.spec.size) {
    a.spec = { ...a.spec, hp:a.spec.hp+Math.round(hp*more), armor:a.spec.armor+armor*more };
    a.hp = Math.min(a.spec.hp,a.hp+hp*more);
  }
  a.tier = tier;
  return a;
}
export function outgrow(a: Actor) {
  a.radius = a.spec.radius*a.giant;
  a.box = footprint(a.kind,a.radius);
  if (a.giant === 1) return;
  a.box.width *= a.giant;
  a.box.length *= a.giant;
  a.box.bound *= a.giant;
}
// Guns whose rounds fly straight and stop at the first thing in the way.
export const FLAT: ReadonlySet<Gun> = new Set<Gun>(['burst','cannon','pulse']);
// A rocket from the shoulder flies as straight as a shell.
const level = (kind: Kind, gun: Gun) => FLAT.has(gun) || gun === 'rocket' && kind === 'b41';
export const flat = (a: Actor) => level(a.kind,a.spec.gun!);
// How far one weapon reaches a target. A stealthy hull lets radar lock on late.
const STEALTH = world(7);
export function reachOf(a: Actor, w: Weapon, b?: Actor) {
  let far = w.range*(uphill(a) ? 1.1 : 1);
  if (b?.kind === 'f35' && !b.landed) far = Math.min(far,STEALTH);
  else if (b?.kind === 'zumwalt' && MISSILES.has(w.gun!)) far *= .75;
  return far;
}
// The distance from which a unit takes on a target: that of its main weapon,
// or of the best other one that can hurt it.
export function rangeOf(a: Actor, b?: Actor) {
  if (!b || strikes(a.spec,b)) return reachOf(a,a.spec,b);
  let far = 0;
  for (const w of a.spec.arms) if (strikes(w,b)) far = Math.max(far,reachOf(a,w,b));
  return far;
}
// Too close for a weapon that throws its rounds in a high curve.
export const under = (a: Actor, b: Actor) => a.spec.dead > 0 && dist2(a,b) < a.spec.dead**2;
export const detectionOf = (a: Actor) => a.stun || a.dark ? 0 : a.spec.detect;
// Heat sensors look ahead, over a third of the circle.
const HEAT_ARC = Math.PI/3;
const heatOn = (o: Actor, a: Actor) => o.spec.infrared && !o.stun && Math.abs(shortTurn(heading(o,a)-facing(o))) <= HEAT_ARC ? sightOf(o)*o.spec.infrared : 0;
// How close somebody has to come to notice a unit in camouflage. Anybody who
// all but walks into it does, though not into a submarine, which only sonar
// finds, and late at that.
export const discovery = (o: Actor, a: Actor) => {
  const deep = a.spec.cloak?.where === 'deep', heat = deep ? 0 : heatOn(o,a);
  if (a.camo) return heat;
  return Math.max(heat,deep ? isShip(o.kind) || o.kind === 'bastion' ? detectionOf(o)*.6 : 0 : detectionOf(o),deep ? 0 : world(1.5));
};
export const skillName = (a: Actor) => a.spec.launcher ? a.spec.short : a.kind === 'super' ? a.spec.name : '';
export const skillRadius = (a: Actor) => a.spec.splash;
// How fast its guns are reloaded compared to usual.
const tempo = (b: Battle, a: Actor) => numbed(b,a) ? 1-a.numbSlow : 1;

// Whoever draws blood gives itself away to the army it has hit, in the fog and
// in the black alike, for two seconds after every hit. That only tells where it
// is: nobody can aim at it before it comes into sight. A round that misses, and
// a fight with somebody else, tell that army nothing. Superweapons never do.
const BARED = 2;
export const bared = (b: Battle, a: Actor, side: 0 | 1) => a.betrayed[side] >= b.time && a.kind !== 'super';
export function wound(b: Battle, unit: Actor, source: Actor, amount: number, pierce = 0, from: Point | null = null, above = false) {
  const {hp,side} = unit;
  hurt(b,unit,source,amount,pierce,from,above);
  if (side === GUARD || side === source.side || unit.hp >= hp || source.kind === 'super') return;
  source.betrayed[side] = b.time+BARED;
  // Nor can it go into hiding before that is over.
  if (source.spec.cloak) source.exposed = Math.max(source.exposed,b.time+BARED);
  source.hidden = false;
  source.vision |= GIVEN << side;
  b.tip(source,side);
  if (side && !unit.guardPost) b.enemy.hit(unit,source);
}
// A round has just left it. Whoever has an eye on the place sees who fired it.
export function expose(b: Battle, a: Actor) {
  a.lastFire = b.time;
  if (a.kind !== 'super') for (const side of [0,1] as const) if (b.scouts[side].state(a) === LIT) a.vision |= 1 << side;
}

// Whether a unit has melted out of sight, before anyone looks for it.
export function cloaked(b: Battle, a: Actor) {
  const c = a.spec.cloak;
  // A post is held in the open. Launchers that only fire at aircraft would
  // otherwise never give themselves away, and the post could not be taken.
  if (!c || a.side === GUARD || a.guardPost && isAA(a.kind)) return false;
  // Under water the clock runs from the moment the hull is down again.
  if (b.time < a.exposed || b.time - a.lastFire < (c.where === 'deep' ? 2 : c.after) || a.digging) return false;
  return c.where === 'deep' || b.land.inForest(a.x,a.z);
}

// Lying still anywhere, out in the open too.
export const blended = (b: Battle, a: Actor) => a.side !== GUARD && !a.digging && !a.wading && !a.rope && !a.shove &&
  b.time-Math.max(a.movedAt,a.lastFire,a.exposed-a.spec.camo) >= a.spec.camo;

// Whether a superweapon has a shot ordered that is ready to go.
export const loaded = (a: Actor) => a.kind === 'super' && running(a) && a.armed && !a.cast && a.cooldown <= 0 && !a.stun;

// The superweapon is the only weapon the player aims and fires by hand.
export function cast(b: Battle, a: Actor, p: Point) {
  if (!loaded(a)) return 'Chưa sẵn sàng';
  if (Math.abs(p.x) > X || Math.abs(p.z) > Z) return 'Ngoài biên chiến trường';
  if (a !== b.prize && !b.charted(p,a.side)) return 'Cần trinh sát vùng tối trước khi khai hỏa';
  a.cast = { x: p.x, z: p.z, end: b.time + STRIKE_WARNING, radius: skillRadius(a) };
  if (!a.side) b.readyUntil = 0;
  b.notify('Cảnh báo • ' + a.spec.name + ' sẽ đánh sau ' + STRIKE_WARNING + ' giây', STRIKE_WARNING);
  return '';
}

// The rounds of an unguided volley always land in the same pattern round the
// point it was laid on: short, left, right and long.
const SPREAD = [[-.45,0],[0,-.5],[0,.5],[.45,0]] as const;
function strew(a: Point, p: Point, i: number) {
  const turn = heading(a,p), [long,wide] = SPREAD[i%4], x = Math.sin(turn), z = Math.cos(turn);
  return { x:p.x+world(x*long+z*wide), z:p.z+world(z*long-x*wide) };
}
// A full load of guided rockets covers the ground round its target: one of them
// lands close to it, the others anywhere further out, each in a sector of its
// own, so that a volley never comes down in one heap.
const COVER = world(2.5);
function blanket(p: Point, i: number, n: number, turn: number) {
  const angle = turn+(i+Math.random())*Math.PI*2/(n-1), r = COVER*(i ? Math.sqrt(.12+.88*Math.random()) : .3*Math.random());
  return { x:p.x+Math.sin(angle)*r, z:p.z+Math.cos(angle)*r };
}
function scatter(p: Point, radius: number) {
  const angle = Math.random()*Math.PI*2, r = Math.sqrt(Math.random())*radius;
  return { x:p.x+Math.sin(angle)*r, z:p.z+Math.cos(angle)*r };
}

// The bearing on which one of its weapons points.
export const bearingOf = (a: Actor, i: number) => {
  const arm = i ? a.spec.arms[i-1] : null;
  return arm?.seat === 'ring' ? a.yaw+a.kits[i-1].turn : arm?.seat === 'hull' ? a.yaw : a.aim;
};
// Where the ring of a weapon is right now.
export function ringOf(a: Actor, mount: Mount, main: Mount) {
  const sin = Math.sin(a.yaw), cos = Math.cos(a.yaw), big = a.giant, pivot = (mount.pivot ?? 0)*big, across = (mount.across ?? 0)*big;
  if (!mount.on) return { x:a.x+sin*pivot+cos*across, z:a.z+cos*pivot-sin*across };
  const u = Math.sin(a.aim), v = Math.cos(a.aim), base = (main.pivot ?? 0)*big;
  return { x:a.x+sin*base+u*pivot+v*across, z:a.z+cos*base+v*pivot-u*across };
}
// Where a round leaves its weapon.
function muzzle(a: Actor, arm: number, tube: number) {
  const list = mountsOf(a.kind,a.faction), mount = list?.[arm] ?? list?.[0];
  const base = a.spec.air || a.spec.group === 0 ? elevation(a) : .16+a.ground;
  if (!mount) return { x:a.x, z:a.z, y:base+a.spec.height*.74, lateral:0 };
  // The guns shrink along with a building. The models stand on plots 6 metres
  // wide, that of the anti-tank tower on 9.
  const fit = a.spec.size ? a.spec.trim*a.radius/(a.kind === 'bunker' ? 4.5 : 3) : a.giant, tall = a.spec.size ? storey(fit) : a.giant;
  const {x,z} = ringOf(a,mount,list![0]), aim = bearingOf(a,arm), n = tube%mount.side.length;
  const lateral = fit*mount.side[n], forward = fit*(mount.forward+(mount.reach?.[n] ?? 0));
  return { x:x+Math.sin(aim)*forward+Math.cos(aim)*lateral, z:z+Math.cos(aim)*forward-Math.sin(aim)*lateral,
    y:base+tall*(mount.height+(mount.rise?.[n] ?? 0)), lateral };
}

// How far above its launcher a cruise missile runs along: low, but clear of any
// hill on the way.
function cruising(b: Battle, a: Point, p: Point, y: number) {
  let top = 0;
  for (let i=3;i<=17;i++) top = Math.max(top,b.field.height(a.x+(p.x-a.x)*i/20,a.z+(p.z-a.z)*i/20));
  return clamp(top+3.4-y,3,11);
}

type Launch = { arm?: number; delay?: number; pierce?: number; tube?: number; swing?: number };
function launch(b: Battle, a: Actor, p: Point, target: Actor | null, gun: Gun, damage: number, radius: number, extra: Launch = {}) {
  b.shots.push(round(b,a,p,target,gun,damage,radius,extra));
}
function round(b: Battle, a: Actor, p: Point, target: Actor | null, gun: Gun,
  damage: number, radius: number, {arm = 0, delay = 0, pierce = 0, tube = 0, swing}: Launch): Shot {
  const {x,y,z,lateral} = muzzle(a,arm,tube);
  // A fighter can only ever let go of something straight ahead.
  if (a.spec.group === 4) swing = a.yaw;
  const guided = !!target && homes(a,gun), top = tops(a,gun);
  const mode = !target || top ? 'area' : guided ? 'guided' : 'aimed';
  const distance = Math.sqrt(dist2(a,p));
  const speed = flightSpeed(a,gun,!!target?.spec.air);
  let arc = a.kind === 'javelin' ? Math.max(1.4,distance*LOB) : a.kind === 'himars' ? clamp(distance*.42,5,15) : gun === 'salvo' ? 0 :
    gun === 'howitzer' ? clamp(distance*.31,3,15) : gun === 'naval' ? clamp(distance*.1,.4,2.6) : gun === 'cruise' ? cruising(b,a,p,y) : 0;
  let duration = Math.max(.05,(gun === 'cruise' ? .75 : 0)+timeFor(a.kind,gun,speed,Math.hypot(distance,arc*1.6)));
  let toX = p.x, toZ = p.z;
  let toY = target ? aimHeight(target) : .34+b.field.height(p.x,p.z);
  let wall: Shot['wall'];
  if (target && mode === 'aimed') {
    // Commit the line of fire once. Lead steady motion but never curve
    // around a turn made after launch.
    const lead = (delay+duration)/STEP;
    toX += target.stepX*lead;
    toZ += target.stepZ*lead;
  }
  if (guided && a.spec.group === 4) { toX = x+Math.sin(a.yaw)*distance; toZ = z+Math.cos(a.yaw)*distance; toY = y; }
  const straight = level(a.kind,gun);
  if (!guided && !top && !a.spec.air && !(target && aloft(target)) && straight) {
    const hit = b.sight.trace({x,z},{x:toX,z:toZ},b.sight.bars(a),.4,(target?.radius ?? 0)+.7);
    if (hit) {
      // The wall takes the round instead.
      toX = x+(toX-x)*hit.t; toZ = z+(toZ-z)*hit.t; toY = y+(toY-y)*hit.t;
      duration = Math.max(.05,duration*hit.t);
      wall = wallOf(hit.bit);
      if (target && a.spec.speed && !arm) a.foul = { x:a.x, z:a.z, foe:target, until:b.time+3 };
    }
  }
  return {
    wall, late:delay > STEP || undefined, gun, arm, source:a, side:a.side, fromX:x, fromZ:z, fromY:y, x,z,y, toX,toZ,toY,
    tube, arc, bend:gun === 'salvo' && !top ? lateral*.5 : 0, pierce, age:-delay, seeks:top && !!target || undefined,
    mode, speed, launchRange:distance, duration:guided ? MISSILE_LIFE : duration,
    damage, splash:radius, target, swing, hull:gun === 'drone' ? 60 : undefined,
  };
}

// The later rounds of a volley leave from wherever their weapon is by then,
// for wherever their target has got to. False if they never get to leave.
function renew(b: Battle, s: Shot) {
  const {source:a} = s;
  if (!alive(a) || a.stun > b.time) return false;
  let {target} = s;
  if (a.spec.group === 4 && target) {
    // A fighter that has swept past its victim turns to the next one ahead.
    const off = (u: Actor) => Math.abs(shortTurn(heading(a,u)-a.yaw)), air = target.spec.air, w = gunOf(a.spec,s.arm);
    if (!alive(target) || off(target) > 1.2) {
      let best = w.range*1.1;
      target = null;
      for (const u of b.actors) {
        const d = Math.sqrt(dist2(a,u))-u.radius;
        if (d < best && u.side !== a.side && u.spec.air === air && alive(u) && seenBy(u,a.side) && strikes(w,u) && off(u) < .7) { best = d; target = u; }
      }
      if (!target) return false;
    }
  }
  const {age} = s;
  Object.assign(s,round(b,a,target && alive(target) ? target : { x:s.toX, z:s.toZ },target,s.gun,s.damage,s.splash,s),{ age });
  if (FLAT.has(s.gun) && !s.arm) a.kick = 1;
  return true;
}

// The best target for one weapon by itself, whatever the unit is busy with.
// What the player has pointed out comes first, then what the weapon is for.
export function pick(b: Battle, a: Actor, w: Weapon | Arm, held: Actor | null = null) {
  const prefer = 'prefer' in w ? w.prefer : w.hits, focus = a.order?.focus;
  let best = Infinity, chosen: Actor | null = null;
  for (const u of b.actors) {
    if (u.side === a.side || !alive(u) || !strikes(w,u) || !seenBy(u,a.side)) continue;
    const d = dist2(a,u);
    if (d > (reachOf(a,w,u)+u.radius)**2 || d < w.dead**2) continue;
    const score = (u === focus ? -1e5 : 0)+d*(u === held ? .55 : 1)+(u.spec.gun ? 0 : world(5)**2)+(prefer[u.spec.group] ? 0 : world(9)**2);
    if (score >= best || !(w.gun === 'torpedo' ? swims(b,a,u) : !FLAT.has(w.gun!) || a.spec.air || u.spec.air || b.sight.open(a,u))) continue;
    best = score; chosen = u;
  }
  return chosen;
}

// Whatever leaves a tube on deck drops into the water ahead first, clear of the
// hull on the side of its target, and only then turns towards it.
const starboard = (yaw: number, course: number) => shortTurn(course-yaw) >= 0;
// Open water all the way from one ship to the other.
export function swims(b: Battle, a: Point, p: Actor) {
  const n = Math.ceil(Math.sqrt(dist2(a,p))/1.5), end = n-p.radius/1.5;
  for (let i=1;i<end;i++) if (b.field.bank(a.x+(p.x-a.x)*i/n,a.z+(p.z-a.z)*i/n) > 0) return false;
  return true;
}

// Hatches take a moment to open before the first missile leaves.
const HATCH = .35;
// One pull of the trigger of any weapon.
function shoot(b: Battle, a: Actor, arm: number, target: Actor, power = 1) {
  const w = gunOf(a.spec,arm), gun = w.gun!, kit = arm ? a.kits[arm-1] : null;
  const n = kit ? ++kit.fired : ++a.fired, open = gun === 'cruise' ? HATCH : 0;
  if (!kit) a.barrel = a.fired;
  const right = starboard(a.yaw,heading(a,target));
  const extra = { arm, pierce:w.pierce, swing:gun === 'torpedo' && arm ? a.yaw+(right ? CLEAR : -CLEAR) : undefined };
  const damage = w.damage*power*(1+a.fury)/w.rounds;
  if (gun === 'laser') { ray(b,a,target,damage,w); return; }
  if (gun === 'beam') { emit(b,a,target,damage,muzzle(a,arm,0)); return; }
  const turn = Math.random()*Math.PI*2;
  for (let i=0;i<w.rounds;i++) {
    // The gunners of a transport stand at the doors on either side.
    const tube = kit && a.kind === 'mi171' ? Number(kit.turn < 0) : kit && gun === 'torpedo' ? (n%2)*2+Number(!right) : w.rounds > 1 ? n*w.rounds+i : n, delay = open+i*w.gap;
    // Unguided rockets are laid on where the target will be.
    if (a.kind === 'himars' && gun === 'salvo') {
      const lead = (delay+Math.sqrt(dist2(a,target))/flightSpeed(a,gun,false)*1.25)/STEP;
      launch(b,a,blanket({ x:target.x+target.stepX*lead, z:target.z+target.stepZ*lead },i,w.rounds,turn),null,gun,damage,w.splash,{ ...extra, delay, tube });
    } else if (gun === 'salvo') {
      const lead = Math.sqrt(dist2(a,target))/world(15)/STEP;
      launch(b,a,strew(a,{ x:target.x+target.stepX*lead, z:target.z+target.stepZ*lead },i),null,gun,damage,w.splash,{ ...extra, delay, tube });
    } else launch(b,a,target,target,gun,damage,w.splash,{ ...extra, delay, tube });
  }
}

export function fire(b: Battle, a: Actor, target: Actor) {
  const s = a.spec;
  // A fighter has one kind of missile for the sky and another for the ground.
  const arm = strikes(s,target) ? 0 : Math.max(0,s.arms.findIndex(w => strikes(w,target))+1), w = gunOf(s,arm);
  if (a.noFire || (s.group === 4 && a.energy < VOLLEY_COST)) return;
  if (a.kind === 'rifleman' && a.hidden) a.ambush = b.time + 2;
  if (b.time-a.lastFire > 6) a.opened = b.time;
  if (s.group === 4) a.energy -= VOLLEY_COST;
  shoot(b,a,arm,target,a.ambush > b.time ? 1.35 : 1);
  if (w.rounds > 1 && !s.mobile) a.salvoEnd = b.time+(w.rounds-1)*w.gap;
  if (w.rounds > 1 && s.group !== 4) a.burst = { foe:target, until:b.time+(w.rounds-1)*w.gap };
  if (a.kind === 'pth152') a.boost = b.time+3;
  a.reload = w.cycle/(tempo(b,a)*(a.kind === 't90' && b.time-a.opened < 5 ? 1.25 : 1))+Math.max(-STEP,a.reload);
  a.kick = 1;
  a.lastFire = b.time;
  a.hidden = false;
}

// Rounds at the spot where a foe took cover. Whatever hides it takes them.
export function suppress(b: Battle, a: Actor, p: Point) {
  const s = a.spec;
  a.fired++;
  a.barrel = a.fired;
  launch(b,a,scatter(p,.8),null,s.gun!,s.damage*(1+a.fury)/s.rounds,s.splash,{ tube:a.fired, pierce:s.pierce });
  a.reload = s.cycle/tempo(b,a)+Math.max(-STEP,a.reload);
  a.kick = 1;
  a.lastFire = b.time;
  a.hidden = false;
}

// How fast a ring with a machine gun or a launcher comes round.
const RINGS: Partial<Record<Kind, number>> = { t90:3, abrams:3, gepard:1.5, zumwalt:1.7, bastion:1.5, ac130:1.5, xcb01:4.5 };
// Every further weapon picks, tracks and fires at a target of its own, on the
// move as well.
function advanceArms(b: Battle, a: Actor) {
  if (a.stun > b.time) return;
  const {arms} = a.spec, silent = a.noFire || a.stance === 'silent' || a.landed || a.spec.group === 4;
  for (const [i,w] of arms.entries()) {
    const kit = a.kits[i];
    kit.reload = kit.reload > 0 ? kit.reload-STEP*tempo(b,a) : 0;
    kit.kick = Math.max(0,kit.kick-STEP*4);
    const held = kit.target;
    if (silent) kit.target = null;
    else if (!held || !alive(held) || (b.tick+a.id+i*3)%9 === 0) kit.target = pick(b,a,w,held);
    const target = kit.target;
    // The barrel of a machine gun has to come up first as well.
    if (target && !held && target.spec.air && w.gun === 'burst' && !a.spec.air) kit.reload = Math.max(kit.reload,.95/hoist(a.kind));
    if (w.seat === 'ring') {
      const turn = shortTurn((target ? heading(a,target)-a.yaw : a.kind === 'bastion' ? Math.PI : 0)-kit.turn);
      const step = STEP*(RINGS[a.kind] ?? 6);
      kit.turn = shortTurn(kit.turn+clamp(turn,-step,step));
      if (!target || Math.abs(turn) > (w.gun === 'rocket' ? .25 : .1)) continue;
    // Next to the main gun it has to make do with where that one points.
    } else if (!target || w.seat === 'turret' && Math.abs(shortTurn(heading(a,target)-a.aim)) > .9) continue;
    if (kit.reload > 1e-6) continue;
    shoot(b,a,i+1,target);
    kit.reload = w.cycle+Math.max(-STEP,kit.reload);
    kit.kick = 1;
    a.lastFire = b.time;
    a.hidden = false;
  }
}

// One pull of a trigger at a practice target.
export function drill(b: Battle, a: Actor, weapon: number, target: Actor) {
  a.energy = JET_ENERGY;
  shoot(b,a,weapon,target);
  if (weapon) a.kits[weapon-1].kick = 1; else a.kick = 1;
  a.lastFire = b.time;
}

// A round from above goes round the thick plates in front.
export function hurt(b: Battle, unit: Actor, source: Actor, amount: number, pierce = 0, from: Point | null = null, above = false) {
  if (amount <= 0 || !alive(unit)) return;
  if (unit.sealed) {
    b.effects.push({ type:'shield', x:unit.x,z:unit.z,y:1, size:unit.radius, side:unit.side, open:overt(source) });
    return;
  }
  // Nothing is plated before it stands, and it can take no more than a part of
  // what it will. Its health is that part of the whole from the first moment.
  let damage = amount * 100/(100 + (unit.build > 0 ? 0 : unit.spec.armor)*(numbed(b,unit) ? 1-unit.numbStrip : 1)*(1-pierce));
  if (unit.build > 0) damage /= FRAME;
  if (unit.guarded) damage *= .85;
  damage *= 1-unit.ward;
  if (unit.lased > b.time) damage *= 1.15;
  if (tagged(b,unit)) damage *= 1+unit.tagWeight;
  // Frontal plating covers an arc of 120 degrees ahead of the hull.
  if (unit.spec.front && from && !above && Math.cos(heading(unit,from)-unit.yaw) > .5) damage *= 1-unit.spec.front;
  if (unit.kind === 't90' && unit.era > 0 && amount >= 150 && !above) {
    unit.era--;
    damage *= .55;
    b.effects.push({ type:'era', x:unit.x, z:unit.z, y:1.1+unit.ground, size:1, side:unit.side, bearing:from ? heading(unit,from) : unit.yaw, open:overt(source) });
  }
  if (unit.kind === 'su30' && source.spec.air && dist2(unit,source) < world(8)**2) damage *= .8;
  unit.hp -= damage;
  // Under steady fire it blinks. Lit up all the time it would change its colour.
  if (unit.hit < .2 || amount >= 100) unit.hit = .5;
  unit.repairing = false;
  unit.lastHit = source.lastDamage = b.time;
  // The keepers of a post cannot tell where a ballistic missile has come from.
  if (unit.guardPost && !source.spec.launcher && source.kind !== 'super') provoke(b,unit,source);
  // Under fire from several sides it keeps looking at the first of them.
  if (from && unit.spec.speed && !unit.spec.air && !unit.target) {
    if (!unit.alarm || unit.alarm.until < b.time) unit.alarm = { x:source.x, z:source.z, until:b.time+3.5 };
    else if (dist2(unit.alarm,source) < 10**2) unit.alarm.until = b.time+3.5;
  }
  if (!unit.side && unit.spec.size) b.attacked.add(unit);
  if (unit.hp > 0) return;
  destroy(b,unit,source);
}

// Light is there at once. It burns for as long as the trigger is held, and one
// pulse follows the other.
function ray(b: Battle, a: Actor, target: Actor, damage: number, w: Weapon) {
  a.ray = { x:target.x, y:aimHeight(target), z:target.z, until:b.time+w.cycle*1.6, foe:target };
  wound(b,target,a,damage,w.pierce);
}
// The laser goes for suicide drones first. Each takes two or three pulses.
function burn(b: Battle, a: Actor) {
  if (a.noFire || a.stance === 'silent' || a.stun > b.time || a.reload > 0) return;
  let near: Shot | null = null, best = a.spec.range**2;
  for (const s of b.shots) if (s.hull && s.side !== a.side && s.age > 0) { const d = dist2(a,s); if (d < best) { best = d; near = s; } }
  if (!near) return;
  const off = shortTurn(heading(a,near)-a.aim);
  a.aim += clamp(off,-STEP*3.5,STEP*3.5);
  if (Math.abs(off) > .2) return;
  a.ray = { x:near.x, y:near.y, z:near.z, until:b.time+a.spec.cycle*1.6, foe:null };
  a.reload = a.spec.cycle/tempo(b,a);
  a.lastFire = b.time;
  near.hull! -= a.spec.damage*(1+a.fury);
  if (near.hull! > 0) return;
  b.effects.push({ type:'impact', x:near.x, y:near.y, z:near.z, gun:'drone', kind:'vuc2', side:near.side, size:world(.8), on:4, open:near.open || overt(a) });
  b.shots.splice(b.shots.indexOf(near),1);
}

// The fallen point at whoever they dealt with last, and those at others in turn.
// Unless these links are cut, nobody who ever fell leaves the memory, and every
// one of them is written into the saved match. What a wreck still needs to be
// drawn goes with `all`, once it has long been cleared away.
export function letGo(a: Actor, all: boolean) {
  a.lineOn = a.menace = a.shun = a.prey = a.lastVictim = null;
  a.grudge = a.foul = a.post = null;
  a.toward = null;
  if (!all) return;
  a.target = a.mark = a.burner = a.board = a.runway = null;
  a.order = a.duty = a.burst = a.ray = null;
  a.digs = [];
  // What the player remembers of a building shares these with it.
  a.kits = a.kits.map(kit => ({ ...kit, target:null }));
}

export function destroy(b: Battle, unit: Actor, source?: Actor) {
  unit.hp = 0;
  if (unit.spec.size) b.grid.wreck(unit,b.time+RUBBLE_TIME);
  // A building that comes down under fire the player can see is seen to go
  // wherever it is. After that nobody takes it for standing any more.
  const open = visible(unit) || !!source && overt(source), seen = !!unit.spec.size && !visible(unit) && open && b.recon.buildings.delete(unit.id);
  if (open) b.effects.push({type:'ruin', x:unit.x,z:unit.z,y:aimHeight(unit),side:unit.side,size:unit.radius,wreck:unit,seen,open});
  reckon(b,unit,source);
  if (source && source.side !== GUARD && source.side !== unit.side) b.armies[source.side].kills++;
  if (unit.side !== GUARD) {
    b.armies[unit.side].losses++;
    // Garrisons and mission targets never took part in the population.
    if (!unit.guardPost && !unit.guest) b.armies[unit.side].count -= unit.spec.qs;
    if (unit.kind === 'hq') b.topple(unit.side);
    else if (unit === b.prize && !b.secured) b.winner ??= 0;
  }
  // Without its silo a missile in the air has nobody to guide it.
  if (unit.cast && unit.spec.gun === 'nuke') {
    const p = poseOf(unit,unit.cast,b.time);
    if (p.way > CLIMB) b.effects.push({ type:'impact', x:p.x, y:p.y, z:p.z, gun:'bomb', side:unit.side, size:world(2), on:4, open });
  }
  b.task?.fallen(unit);
  // Whoever is on board goes down with it.
  for (const u of unit.cargo) if (alive(u)) destroy(b,u,source);
  if (unit.kind === 'depot') cookOff(b,unit,open);
}

// A store of ammunition goes up with everything that stands close by.
const COOK = world(4.6);
function cookOff(b: Battle, depot: Actor, open: boolean) {
  const {x,z} = depot;
  for (let i=0;i<4;i++) {
    const turn = i*2.4+depot.id, far = i ? 3.6 : 0;
    b.effects.push({ type:'impact', x:x+Math.sin(turn)*far, z:z+Math.cos(turn)*far, y:1.2+b.field.height(x,z), gun:i ? 'howitzer' : 'bomb', side:depot.side, size:world(i ? 1.6 : 2.6), on:5, open });
  }
  b.land.batter({x,z},COOK*.7,1,.5,b.time);
  for (const u of [...b.actors]) {
    const d = Math.max(0,Math.sqrt(dist2(u,depot))-u.radius);
    if (u !== depot && alive(u) && !u.spec.air && d < COOK) hurt(b,u,depot,1500*(1-.65*d/COOK),.3);
  }
}

function onTarget(s: Shot, u: Actor) {
  const dx = s.x-u.x, dz = s.z-u.z, box = u.box;
  return Math.abs(dx*box.cos-dz*box.sin) <= box.width+.06 &&
    Math.abs(dx*box.sin+dz*box.cos) <= box.length+.06 &&
    Math.abs(s.y-aimHeight(u)) <= u.spec.height*.6+.16;
}

// How much of what it takes to bring down a small and a large obstacle one
// round does: four or eight missiles, three or six shells, one or three bombs.
const ROCKETRY: ReadonlySet<Gun> = new Set<Gun>(['rocket','salvo','cruise','drone']);
const HEAVY: ReadonlySet<Gun> = new Set<Gun>(['cannon','howitzer','pulse','naval']);
const BOMB = [1,1/3] as const, MISSILE = [1/4,1/8] as const, SHELL = [1/3,1/6] as const, LIGHT_SHELL = [1/3,0] as const;
export function might({gun,source:{spec}}: Pick<Shot, 'gun' | 'source'>): readonly [small: number, large: number] | null {
  if (gun === 'bomb' || gun === 'mine') return BOMB;
  if (ROCKETRY.has(gun)) return MISSILE;
  // Only the third tier has a machine gun with the punch of a cannon.
  if (!HEAVY.has(gun) && !(gun === 'burst' && spec.tier > 2)) return null;
  if (spec.size) return LIGHT_SHELL;
  return spec.tier < 2 ? null : spec.tier < 3 && (spec.group === 1 || spec.group === 2) ? LIGHT_SHELL : SHELL;
}
// How far a charge set against a boulder brings down everything of its kind:
// one of them opens a gap that a row of rocks has kept closed.
const BREACH = 6.5;
// It counts as a hit within this part of the reach of the blast.
const TOUCH = .55;
function shake(b: Battle, s: Shot) {
  const power = s.target?.spec.air || s.y-b.field.height(s.x,s.z) > 3 ? null : might(s);
  if (power) b.land.batter(s,.5+s.splash*TOUCH*(s.gun === 'bomb' ? 1.6 : 1),...power,b.time);
  return power?.[0];
}

function resolve(b: Battle, s: Shot) {
  const a = s.source, strategic = a.kind === 'super', w = gunOf(a.spec,s.arm), above = !!s.seeks || s.gun === 'bomb' || s.gun === 'howitzer' || a.spec.air;
  if (strategic) b.devastate(s,s.splash);
  const force = strategic ? undefined : shake(b,s), wet = b.field.afloat(s.x,s.z), bearing = Math.atan2(s.toX-s.fromX,s.toZ-s.fromZ);
  if (s.wall) {
    const {wall} = s;
    b.effects.push({ type:'impact', x:s.x, y:s.y, z:s.z, gun:s.gun, kind:a.kind, arm:s.arm, side:s.side, size:s.splash, wall, bearing, force, open:s.open });
    // Whoever hides behind a hostile building lets it take the damage.
    const house = wall === 'house' && b.actors.find(u => u.spec.size && alive(u) && Math.max(Math.abs(u.x-s.x),Math.abs(u.z-s.z)) < u.radius+.7);
    if (house && house.side !== s.side && w.hits[5]) wound(b,house,a,s.damage,s.pierce,a);
    return;
  }
  // Shells of an anti-aircraft gun go off by themselves close to an aircraft.
  // They never turn after it: far enough off the line they burst in empty air.
  const fuse = a.kind === 'shilka', burst = fuse && !!s.target && alive(s.target) && dist2(s,s.target) <= (s.splash+s.target.radius*.5)**2;
  if (fuse && !burst) {
    b.effects.push({ type:'impact', x:s.x, y:s.y, z:s.z, gun:s.gun, kind:a.kind, arm:s.arm, side:s.side, size:s.splash, on:4, bearing, open:s.open });
    return;
  }
  // Whoever turned away in time is not hit, and there is no splash either.
  if (s.mode === 'aimed' && !burst && (!s.target || !alive(s.target) || !onTarget(s,s.target))) {
    // It still lands somewhere. Rounds fired at aircraft fly on into the sky.
    if (!s.target?.spec.air) b.effects.push({ type:'ground', x:s.x, y:.3+b.field.height(s.x,s.z), z:s.z, gun:s.gun, kind:a.kind, arm:s.arm, side:s.side, size:s.splash,
      wet, force, bearing, open:s.open });
    return;
  }
  b.effects.push({ type:'impact', x:s.x, y:s.y, z:s.z, gun:s.gun, kind:a.kind, arm:s.arm, side:s.side, size:s.splash,
    wet:wet && !s.target?.spec.air, force, on:s.target?.spec.group, girth:s.target && s.target.radius*s.target.spec.trim, bearing, open:s.open });
  const {pierce} = s, sky = !!s.target && aloft(s.target);
  for (const u of b.actors) {
    if (s.side === u.side && !strategic || !alive(u) || u === a && strategic) continue;
    if (strategic ? u.spec.group === 4 && !u.landed : aloft(u) !== sky || !strikes(w,u)) continue;
    // A gun burst at a helicopter cannot splash a passing fighter.
    const direct = s.target === u;
    let power = 1;
    if (!direct) {
      const d = Math.max(0,Math.sqrt(dist2(u,s)) - u.radius);
      if (d >= s.splash) continue;
      // What goes into piercing armour is missing from the blast.
      if (!strategic) power = (s.gun === 'salvo' ? 1 : 1 - .8*d/s.splash)*(1-s.pierce);
    }
    if (direct && u.smoke > b.time && FLAT.has(s.gun)) power *= .5;
    if (u.kind === 't90' && direct && steered(s)) power *= .7;
    if (bazooka(a.spec) && padded(u.spec)) power *= 1-PADDING;
    wound(b,u,a,s.damage*power,pierce,strategic ? null : a,above);
    if (a.kind === 'seal') u.lased = b.time+4;
    if (direct && a.spec.group === 4 && !a.returning && !a.landed) a.lastVictim = u;
  }
  if (a.kind === 'zumwalt' && !s.arm) skewer(b,s,w);
}

// The slug of a railgun goes on through whatever it hits, and has gone through
// everything on its way there.
const BEYOND = world(3);
function skewer(b: Battle, s: Shot, w: Weapon) {
  const dx = s.toX-s.source.x, dz = s.toZ-s.source.z, d = Math.hypot(dx,dz) || 1, x = dx/d, z = dz/d;
  for (const u of b.actors) {
    if (u === s.target || u.side === s.side || !alive(u) || u.spec.air || !strikes(w,u)) continue;
    const ux = u.x-s.source.x, uz = u.z-s.source.z, along = ux*x+uz*z;
    if (along < 0 || along > d+BEYOND || Math.abs(ux*z-uz*x) > u.box.width+.5 || dist2(u,s) < (s.splash+u.radius)**2) continue;
    b.effects.push({ type:'impact', x:u.x, y:aimHeight(u), z:u.z, gun:'pulse', kind:s.source.kind, arm:0, side:s.side, size:world(.6), on:u.spec.group, girth:u.radius, bearing:Math.atan2(x,z), open:s.open });
    wound(b,u,s.source,s.damage*.6,s.pierce,s.source);
  }
}

// Shoots one incoming missile out of the air.
function screen(b: Battle, a: Actor, pause: number, reach: number, fits: (s: Shot) => boolean) {
  if (a.noFire || a.nextSpecial > b.time || a.stun > b.time) return;
  let caught: Shot | null = null;
  for (const s of b.shots) if (s.side !== a.side && s.age > 0 && fits(s) && dist2(s,a) < reach**2 && (!caught || s.damage > caught.damage)) caught = s;
  if (!caught) return;
  const s = caught;
  const open = overt(a), from = open ? { x:a.x, z:a.z } : emerge(b,a,s);
  if (from) b.effects.push({ type:'zap', x:s.x, y:s.y, z:s.z, from, size:1, side:a.side, kind:a.kind, open });
  b.shots.splice(b.shots.indexOf(s),1);
  a.nextSpecial = b.time+pause;
}
// Burning flares draw off one missile. Shells are not fooled by them.
function dazzle(b: Battle, a: Actor) {
  const s = b.shots.find(s => s.target === a && s.age > 0 && steered(s) && dist2(s,a) < world(3)**2);
  if (!s) return;
  s.target = null;
  a.nextSpecial = b.time+6;
  b.effects.push({ type:'flare', x:a.x, z:a.z, y:elevation(a), size:1, side:a.side, bearing:a.yaw, open:overt(a) });
}
// Grenades throw up a wall of smoke as soon as somebody fires a missile or a
// tank shell. Seekers lose their target in it.
function veil(b: Battle, a: Actor) {
  if (a.smokeAt > b.time || a.stun > b.time) return;
  if (!b.shots.some(s => s.target === a && s.age > 0 && (steered(s) || s.gun === 'cannon' || s.gun === 'rocket' || s.gun === 'pulse'))) return;
  a.smoke = b.time+2.5;
  a.smokeAt = b.time+(a.kind === 'xtc02' ? 14 : 16);
  b.effects.push({ type:'smoke', x:a.x, z:a.z, y:.8+a.ground, size:a.radius, side:a.side, bearing:a.aim, open:overt(a) });
  for (const s of b.shots) if (s.target === a && steered(s)) s.target = null;
}

// Clears charges that somebody else has left, one at a time.
function sweep(b: Battle, a: Actor, reach: number, pause: number) {
  if (a.nextSpecial > b.time || !b.mines.length) return;
  const m = b.mines.find(m => m.side !== a.side && !m.blown && m.fuse === undefined && m.work.wet === (a.kind === 'lcs') && dist2(m,a) < reach**2);
  if (!m) return;
  a.nextSpecial = b.time+pause;
  m.blown = b.time;
  b.effects.push({ type:'impact', x:m.x, y:m.work.wet ? .1 : .3+b.field.height(m.x,m.z), z:m.z, gun:'mine', side:m.side, size:world(.9), wet:m.work.wet });
}

function blast(b: Battle, m: Mine) {
  const {work} = m, y = m.work.wet ? .1 : .25+b.field.height(m.x,m.z);
  m.blown = b.time;
  if (!work.wet) b.land.batter(m,1+work.radius*.5,...BOMB,b.time);
  if (m.rock) b.land.breach(m,BREACH,b.time);
  b.effects.push({ type:'impact', x:m.x, y, z:m.z, gun:'mine', side:m.side, size:work.radius, force:work.wet ? undefined : BOMB[0], wet:work.wet, on:m.on?.spec.group });
  for (const u of b.actors) {
    if (u.side === m.side || !alive(u) || u.spec.air || work.wet && !afloat(u.kind)) continue;
    const d = Math.max(0,Math.sqrt(dist2(u,m))-u.radius);
    if (u !== m.on && d >= work.radius) continue;
    hurt(b,u,m.owner,m.damage*(u === m.on ? 1 : 1-.7*d/work.radius),work.pierce);
    if (work.wet) u.slow = b.time+3;
  }
}
// Puts a charge down, or on something.
export function plant(b: Battle, a: Actor, p: Point & { on?: Actor; rock?: true }) {
  const work = CHARGES[a.kind]!;
  a.mines--;
  // Research on the weapon goes into the charges as well.
  const damage = work.damage*(1+a.fury)*a.spec.damage/b.standard(a.kind).damage;
  b.mines.push({ x:p.x, z:p.z, side:a.side, owner:a, born:b.time, blown:0, work, damage, on:p.on, rock:p.rock, fuse:p.on || p.rock || !work.waits ? b.time+FUSE : undefined });
  if (overt(a)) b.effects.push({ type:'plant', x:p.x, z:p.z, y:.1+b.field.height(p.x,p.z), size:1, side:a.side, wet:work.wet, open:true });
}

// Buried charges wait for a vehicle and those in the water for a ship. They
// light up the surroundings for a moment after the blast and are gone.
export function advanceMines(b: Battle) {
  if (!b.mines.length) return;
  for (const m of b.mines) {
    if (m.blown) continue;
    if (m.on && alive(m.on)) { m.x += m.on.stepX; m.z += m.on.stepZ; }
    if (m.fuse !== undefined) { if (m.fuse <= b.time) blast(b,m); continue; }
    const {wet} = m.work, prey = (u: Actor) => u.side !== m.side && alive(u) && !u.spec.air && (wet ? isShip(u.kind) && !submerged(u) : u.spec.group === 1 || u.spec.group === 2);
    if (b.actors.some(u => prey(u) && dist2(u,m) <= (MINE_RADIUS+(wet ? u.box.width : 0))**2 && b.field.afloat(u.x,u.z) === wet)) blast(b,m);
  }
  if (b.mines.some(m => m.blown && b.time-m.blown > MINE_GLOW)) b.mines = b.mines.filter(m => !m.blown || b.time-m.blown <= MINE_GLOW);
}

// Construction sites can burn too, before they have an active weapon.
export function advanceBurn(b: Battle, a: Actor) {
  if (!a.burner) return;
  if (a.nextBurn <= b.time+1e-6 && a.nextBurn <= a.burnUntil+1e-6) {
    hurt(b,a,a.burner,a.burn,.25);
    a.nextBurn += .5;
  }
  if (b.time+1e-6 >= a.burnUntil) { a.burn = 0; a.burner = null; }
}

export function advanceCombat(b: Battle, a: Actor) {
  if (a.kits.length) advanceArms(b,a);
  const work = CHARGES[a.kind];
  if (work && a.mines < work.count && (a.refill += STEP) >= work.every) { a.refill = 0; a.mines++; }
  switch (a.kind) {
    case 'xtc02': case 'xcb01': veil(b,a); break;
    case 't90': if (a.era < 3 && b.time-Math.max(a.lastHit,a.lastFire) >= 12) a.era = 3; break;
    case 'bradley': screen(b,a,8,world(2),s => s.gun === 'rocket' && s.target === a); break;
    case 'burke': screen(b,a,6,world(3.4),s => MISSILES.has(s.gun) && !!s.target && isShip(s.target.kind) && dist2(s.target,a) < world(3)**2); break;
    case 'ac130': if (a.nextSpecial <= b.time) dazzle(b,a); break;
    case 'laser': burn(b,a); break;
    case 'jltv': sweep(b,a,world(5),1.6); break;
    case 'seal': sweep(b,a,world(3),1.2); break;
    case 'lcs': sweep(b,a,a.spec.detect,1); break;
    case 'c4isr': spot(b,a); break;
    case 'jammer': surge(b,a); break;
  }
  if (a.cooldown > 0) {
    a.cooldown = a.cooldown <= STEP+1e-6 ? 0 : a.cooldown-STEP;
    if (!a.cooldown && !a.side && a.kind === 'super') {
      b.readyMessage = a.faction === 'kc' ? 'Tên lửa hạt nhân sẵn sàng phóng' : 'Hệ thống không gian sẵn sàng kích hoạt';
      b.readyUntil = b.time + 4;
    }
    if (!a.cooldown && !a.side && a.spec.launcher) b.notify(a.spec.short + ' đã nạp xong tên lửa');
  }
  if (operate(b,a)) return true;
  const p = a.cast;
  if (!p) return false;
  if (p.end > b.time) {
    // The moment the engines of the missile light.
    if (a.spec.gun === 'nuke' && Math.abs(p.end-b.time-airtime(a,p)) <= STEP/2)
      b.effects.push({ type:'shot', x:a.x, z:a.z, y:1, gun:'nuke', side:a.side, kind:a.kind, size:1, open:overt(a) });
    return true;
  }
  a.lastFire = b.time;
  resolve(b,{x:p.x,z:p.z,y:.25,gun:a.spec.gun!,source:a,side:a.side,open:!a.side || b.explored(p),
    fromX:a.x,fromY:0,fromZ:a.z,toX:p.x,toY:0,toZ:p.z,duration:5,age:5,bend:0,arc:0,
    mode:'area',speed:0,arm:0,launchRange:0,damage:a.spec.damage,splash:p.radius,target:null,pierce:a.spec.pierce});
  a.cast = null;
  // The launcher is empty again and its share of the army free. The one that
  // is hunted never runs out.
  if (a === b.prize && b.tempo.relaunch) a.cooldown = b.tempo.relaunch*Math.max(.5,1-b.enemy.drafts*.04);
  else { a.armed = false; a.cooldown = 0; }
  return true;
}

// How far an interceptor swings out to the side and up as it leaves, in radians.
const SWAY = .95, RISE = .5;
// How high above the line of sight a missile climbs. Those meant for ships skim
// the water, bombs only ever fall.
const lofts: Partial<Record<Kind, number>> = { gepard:.05, vuc2:.1, f35:.02, su30:.03, apache:.2, xcb01:.16 };
// What goes for the ground from the air does not slide into it along a straight
// slope. It stays up, `crest` above where it was let go if it has a motor for
// that, and then bows down ever more steeply until it strikes at `steep`, the
// tangent of the angle.
const DIVERS: Partial<Record<Kind, { crest: number; steep: number }>> = { f35:{ crest:0, steep:1.1 }, su30:{ crest:1, steep:.8 }, apache:{ crest:1.6, steep:.75 }, vuc2:{ crest:.9, steep:.95 } };
function bow(from: number, aim: number, left: number, all: number, {crest,steep}: { crest: number; steep: number }) {
  const q = clamp(1-left/all,0,1), c = clamp(q/.45,0,1), high = from+crest*c*c*(3-2*c);
  const n = steep*all/Math.max(.8,from+crest-aim);
  // A bomb has nothing to hold it up and sags from the start.
  return aim+(high-aim)*(1-(crest ? q**Math.max(1.6,n) : .35*q**2.2+.65*q**Math.max(2.2,(n-.77)/.65)));
}
// A drone whose target is gone looks for another one close by.
function reassign(b: Battle, s: Shot) {
  let best = world(5)**2;
  for (const u of b.actors) if (u.side !== s.side && alive(u) && seenBy(u,s.side) && canHit(s.source,u)) { const d = dist2(s,u); if (d < best) { best = d; s.target = u; } }
}
// The integrator owns from/to. The renderer may sample x/y/z repeatedly for
// interpolation and exhaust trails without changing the missile's course.
function guide(b: Battle, s: Shot) {
  if (s.gun === 'drone' && (!s.target || !alive(s.target))) reassign(b,s);
  const target = s.target && alive(s.target) ? s.target : null, {kind} = s.source;
  // How far it has come, and what it adds in this step. The first step may be
  // fractional.
  const flown = travel(kind,s.gun,s.speed,s.age), step = flown-travel(kind,s.gun,s.speed,s.age-STEP);
  let dx = s.toX-s.fromX, dy = s.toY-s.fromY, dz = s.toZ-s.fromZ;
  if (s.age > STEP+1e-6) {
    s.track = [s.fromX,s.fromY,s.fromZ,...(s.track ?? []).slice(0,9)];
    s.fromX = s.toX;
    s.fromY = s.toY;
    s.fromZ = s.toZ;
  }
  if (target) {
    const swims = s.gun === 'torpedo';
    dx = target.x-s.fromX;
    dy = (swims ? .1 : aimHeight(target))-s.fromY;
    dz = target.z-s.fromZ;
    // Pitch above the line of sight on launch. The bias falls quadratically
    // with distance, so the final approach converges on the moving model.
    const horizontal = Math.hypot(dx,dz), diver = !target.spec.air && !(kind === 'su30' && isShip(target.kind)) ? DIVERS[kind] : undefined;
    if (diver) {
      // Heads for where its bow will have taken it a little further on.
      const all = Math.max(6,s.launchRange), look = Math.min(horizontal,1.5), aim = aimHeight(target), from = Math.max(aim+1,altitude(kind)+s.source.ground-.3);
      if (look > .3) dy = (bow(from,aim,horizontal-look,all,diver)-s.fromY)/look*horizontal;
    }
    if (swims) {
      // Off the deck and into the water at once, on along the tube, then round.
      if (s.fromY > .2) dy = Math.min(dy,-.5*horizontal);
      const free = s.swing == null ? 0 : clamp(1.2-1.7*flown/Math.max(3,s.launchRange),0,1);
      if (free > 0 && horizontal > 1) {
        const course = Math.atan2(dx,dz), way = course+shortTurn(s.swing!-course)*free;
        dx = Math.sin(way)*horizontal; dz = Math.cos(way)*horizontal;
      }
      if (s.fromY > .2 && s.fromY-.5*step <= .2)
        b.effects.push({ type:'ground', x:s.fromX, y:.1, z:s.fromZ, gun:'torpedo', side:s.side, size:.6, wet:true, open:s.open });
    }
    // Off the rails of a fighter it dashes on along the nose. Only then does
    // it bend round, in one curve, until it points at its own target.
    else if (s.swing != null && horizontal > 1e-3) {
      const u = clamp((flown/Math.max(6,s.launchRange)-.14)/.5,0,1), free = (1-u*u*(3-2*u))*clamp((horizontal-1.5)/4,0,1);
      const course = Math.atan2(dx,dz), way = course+shortTurn(s.swing-course)*free;
      dx = Math.sin(way)*horizontal; dz = Math.cos(way)*horizontal;
      if (!diver) dy *= 1-free;
    }
    // A sea skimmer drops to the waves and only rises to the hull at the end.
    else if (kind === 'gepard' && !target.spec.air) { if (horizontal > 7) dy = (.75-s.fromY)*Math.min(1,horizontal/5)*2; }
    else if (!diver) dy += Math.min(12, (lofts[kind] ?? LOFT) * horizontal * Math.min(1,horizontal / Math.max(1,s.launchRange)));
    // Off the rail an interceptor winds its way up in a bend to one side and
    // back again while its seeker finds the aircraft. Then it dashes at it.
    // Out of the cells of a destroyer it goes straight up first.
    const w = !swims && s.gun === 'rocket' && target.spec.air && !s.source.spec.air ? (flown-step*.5)/clamp(s.launchRange*.55,7,17) : 1;
    if (w < 1) {
      const n = s.tube ?? 0, side = n%2 ? 1 : -1, wide = .82+.36*((n*.618+s.source.id*.37)%1);
      const near = Math.min(1,horizontal/8), sway = side*wide*SWAY*Math.sin(Math.PI*2*w)*(1-w)*near, rise = kind === 'burke' ? 1.35*(1-w)**1.6 : wide*RISE*Math.sin(Math.PI*w)*(1-w)*near;
      const cos = Math.cos(sway), sin = Math.sin(sway), pitch = Math.min(1.45,Math.atan2(dy,horizontal)+rise), long = Math.hypot(horizontal,dy);
      const ux = dx/(horizontal || 1), uz = dz/(horizontal || 1), flat = Math.cos(pitch)*long;
      dx = (ux*cos+uz*sin)*flat; dz = (uz*cos-ux*sin)*flat;
      dy = Math.sin(pitch)*long;
    }
  // Blinded, it flies on and into the ground.
  } else if (s.gun !== 'torpedo') dy = Math.min(dy,-.12*Math.hypot(dx,dz));
  const d = Math.hypot(dx,dy,dz);
  const share = target && d <= step ? 1 : step/Math.max(d,1e-6);
  s.x = s.toX = s.fromX+dx*share;
  s.y = s.toY = s.fromY+dy*share;
  s.z = s.toZ = s.fromZ+dz*share;
  if (target && d <= step) { resolve(b,s); return true; }
  if (!target && s.gun !== 'torpedo' && s.y < b.field.height(s.x,s.z)+.1) { s.mode = 'area'; resolve(b,s); return true; }
  if (s.age < MISSILE_LIFE-1e-6) return false;
  b.effects.push({type:'impact',x:s.x,y:s.y,z:s.z,gun:s.gun,kind:s.source.kind,arm:s.arm,side:s.side,size:s.splash,wet:s.y < 1 && b.field.afloat(s.x,s.z),open:s.open});
  return true;
}

export function advanceShots(b: Battle) {
  for (let i=b.shots.length-1; i>=0; i--) {
    const s = b.shots[i];
    const launchFrame = s.age <= 0;
    s.age += STEP;
    if (s.age <= 0) continue;
    if (launchFrame && s.late && !renew(b,s)) {
      b.shots[i] = b.shots[b.shots.length-1];
      b.shots.pop();
      continue;
    }
    if (launchFrame) {
      expose(b,s.source);
      s.open = overt(s.source);
      // One muzzle flash per launch, even for a multi-missile volley.
      b.effects.push({type:'shot',round:s,x:s.fromX,y:s.fromY,z:s.fromZ,side:s.side,gun:s.gun,kind:s.source.kind,arm:s.arm,size:1,wet:!s.source.spec.air && b.field.afloat(s.fromX,s.fromZ),
        bearing:Math.atan2(s.toX-s.fromX,s.toZ-s.fromZ),open:s.open});
    }
    if (s.mode === 'guided') {
      if (!guide(b,s)) continue;
    } else {
      // One that comes down from above keeps its nose on whatever it was sent
      // after, until it loses sight of it.
      if (s.seeks && s.target && alive(s.target)) Object.assign(s,{ toX:s.target.x, toZ:s.target.z, toY:aimHeight(s.target) });
      if (s.age < s.duration) continue;
      flight(s,STEP);
      resolve(b,s);
    }
    b.shots[i] = b.shots[b.shots.length-1];
    b.shots.pop();
  }
}
