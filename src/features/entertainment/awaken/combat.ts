import {
  AA_SPEED, afloat, APOLLO_SPEED, BURN_SHARE, GUARD, JET_ENERGY, MAMMOTH_SPEED, MINES, MINE_GLOW, MINE_POWER, MINE_RADIUS, STRIKE_WARNING, BOW_GUNS, FLIGHT, LOFT, TURRET_RISE, TURRETS, VOLLEY_COST, X, Z,
  storey, clamp, dist2, heading, isAA, mounts, racks, shortTurn, volley, world, type Gun, type Kind, type Point, type Profile, type Side,
} from './arsenal';
import type { Leg } from './aviation';
import { provoke, type Grudge } from './garrison';
import { uphill, wallOf } from './sight';
import { timeFor, travel } from './ballistics';
import { CLIMB, airtime, poseOf } from './warhead';
import { alive, aimHeight, canHit, cruiseHits, elevation, gunHits, flight, ready, seenBy, STEP, visible, type Actor, type Battle, type Shot } from './battle';

type Cast = Point & { end: number; radius: number };
// One gun house of a battleship, turned relative to the hull.
export type Turret = { turn: number; reload: number; kick: number; target: Actor | null };
export type Mine = Point & { side: Side; owner: Actor; born: number; blown: number };
const MISSILE_LIFE = 8;
// Rounds that home in on aircraft from anything but air defence. Its batteries
// use their own fast round against ground targets as well.
const HOMING_SPEED = world(11);
const guards = (a: Actor) => isAA(a.kind) || !!a.spec.airDefense;
// Tubes on deck stay this far off the bow, clear of the bridge.
const TORPEDO_SPEED = world(6.5), CLEAR = .95, DRONE_SPEED = world(5.6);
const DRONE_RANGE = world(9), DRONE_PAUSE = 8, PUNISH_PAUSE = 12, SCREEN_PAUSE = 6;
const SPEEDS: Partial<Record<Gun, number>> = {
  cruise: 9, burst: 120, sniper: 200, cannon: 60, pulse: 126, rocket: 19, plasma: 19, nova: 19, fusion: 13, grenade: 30, flame: 13, naval: 45, bomb: 6,
};
const MISSILES = new Set<Gun>(['rocket','plasma','nova','cruise','fusion']);
const flightSpeed = (a: Actor, gun: Gun, guided: boolean) => gun === 'torpedo' ? TORPEDO_SPEED : gun === 'drone' ? DRONE_SPEED :
  gun === 'howitzer' ? MAMMOTH_SPEED : gun === 'salvo' && !guided ? APOLLO_SPEED*(a.kind === 'octopus' ? .92 : 1) :
  (guided ? guards(a) ? AA_SPEED : HOMING_SPEED : world(SPEEDS[gun] ?? 48))*(guided || MISSILES.has(gun) ? FLIGHT[a.kind] ?? .7 : 1);
// Rockets of a salvo are in the air longer than they used to be. They are laid
// ahead of a moving target by as much, so it is no easier to walk out of them.
const ahead = (a: Actor, u: Actor) => {
  const lead = Math.sqrt(dist2(a,u))*(1/APOLLO_SPEED-1/world(6))/STEP;
  return { x:u.x+u.stepX*lead, z:u.z+u.stepZ*lead };
};
// A torpedo tube in the bow only points where the hull does.
export const fixed = (k: Kind) => k === 'orca';
export const combatState = (kind: Kind, s: Profile) => ({
  fired: 0, barrel: 0, salvoEnd: 0, lastFire: -Infinity, locked: 0, lastHit: -Infinity, lastDamage: -Infinity,
  missileReload: 0, missileBarrel: 0, lastTargeted: -Infinity,
  hidden: false, exposed: 0, shield: kind === 'atlas' ? s.hp * .2 : 0,
  burnUntil: 0, burn: 0, nextBurn: 0, burner: null as Actor | null, slow: 0,
  boost: 0, boostReady: 0, lift: 0, energy: JET_ENERGY, returning: false, landed: false,
  runway: null as Actor | null, bay: 0, patrol: null as Point | null, lastVictim: null as Actor | null, passUntil: 0,
  noFire: false, cast: null as Cast | null, armed: false, cooldown: 0,
  ...laterState(kind),
});
// Fields added after matches could already be saved. An older save starts
// from these values.
export const laterState = (kind: Kind) => ({
  // From 0 on the march to 1 once kneeling, prone or with the barrel up.
  posture: 0, movedAt: -Infinity, wading: false,
  // Height of the ground below, and which armies see it against the sky.
  ground: 0, oldGround: 0, spotted: 0,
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
  // Bearing of a missile launcher with a mind of its own, and its target.
  sky: 0, flier: null as Actor | null,
  // Speed, rate of climb and what a fighter is up to. A negative speed means
  // it was already on its way when the match was saved.
  airspeed: -1, vario: 0, oldLift: 0, leg: '' as Leg, legAt: 0, approach: 0, recalled: false,
  ambush: 0, fresh: true, guarded: false, nextSpecial: 0, streak: 0, streakOn: null as Actor | null,
  // Where somebody goes on their own account, how far and when a shock wave
  // has thrown them back, and the end of the way they
  // were last sent on. A driver has been waiting since the last danger.
  errand: null as Point | null, shove: null as (Point & { at: number }) | null, goalX: 1e9, goalZ: 1e9, waited: -9,
  // How much stronger than others of its kind it is, whether nothing can hurt
  // it and whether it came as a guest that takes up no quarters.
  elite: 1, sealed: false, guest: false,
  mines: kind === 'scorpion' ? MINES : 0, digs: [] as Point[], digging: 0,
  turrets: kind === 'neptune' ? TURRETS.map((): Turret => ({ turn: 0, reload: 0, kick: 0, target: null })) : [] as Turret[],
});
export type CombatState = ReturnType<typeof combatState>;
// Some are more than their kind. Their profile follows from it.
export const promote = (s: Profile, elite: number): Profile => elite === 1 ? s : { ...s, hp:Math.round(s.hp*elite), damage:Math.round(s.damage*(1+(elite-1)*.35)) };
export function exalt(a: Actor, elite: number) {
  a.elite = elite;
  a.spec = promote(a.spec,elite);
  a.hp = a.spec.hp;
}
// Guns whose rounds fly straight and stop at the first thing in the way.
export const FLAT: ReadonlySet<Gun> = new Set<Gun>(['burst','sniper','cannon','pulse','flame']);
// A rocket from the shoulder flies as straight as a shell.
export const flat = (a: Actor) => FLAT.has(a.spec.gun!) || a.spec.gun === 'rocket' && a.spec.group === 0;
export const rangeOf = (a: Actor, b?: Actor, moving = a.moving) =>
  a.spec.cruise && b && !gunHits(a,b) ? a.spec.cruise.range :
  a.spec.airDefense && b?.spec.air && (b.spec.group === 4 || a.spec.airDefense.only) ? a.spec.airDefense.range :
    (a.spec.range + (a.kind === 'jaguar' && !moving ? world(2) : 0))*(uphill(a) ? 1.1 : 1);
export const domeActive = (a: Actor, now: number) => a.kind === 'atlas' && alive(a) &&
  now - Math.max(a.lastFire,a.lastHit,a.lastTargeted) < 5-1e-6;
export const detectionOf = (a: Actor, now: number) =>
  a.kind === 'atlas' && !domeActive(a,now) ? 0 : a.spec.detect;
// How close somebody has to come to notice a unit in camouflage. Anybody who
// all but walks into it does, though not into a submarine.
export const discovery = (o: Actor, a: Actor, now: number) =>
  Math.max(detectionOf(o,now),a.spec.cloak?.where === 'deep' ? 0 : world(1.5));
export const skillName = (a: Actor) => a.kind === 'super' ? a.spec.name : '';
export const skillRadius = (a: Actor) => a.spec.splash;

// Whether a unit has melted out of sight, before anyone looks for it.
export function cloaked(b: Battle, a: Actor) {
  const c = a.spec.cloak;
  // A post is held in the open. Launchers that only fire at aircraft would
  // otherwise never give themselves away, and the post could not be taken.
  if (!c || a.side === GUARD || a.guardPost && isAA(a.kind)) return false;
  if (b.time < a.exposed || b.time - a.lastFire < c.after || a.digging) return false;
  switch (c.where) {
    case 'forest': return b.land.inForest(a.x,a.z);
    case 'still': return b.time - a.movedAt >= c.after;
    case 'canopy': return b.time - a.movedAt >= c.after && b.land.inForest(a.x,a.z);
    // Nobody takes it for a fishing boat once the boards have come off.
    case 'calm': return a.posture < .35;
    default: return true;
  }
}

// Whether a superweapon has a shot ordered that is ready to go.
export const loaded = (a: Actor) => a.kind === 'super' && ready(a) && a.armed && !a.cast && a.cooldown <= 0;

// The superweapon is the only weapon the player aims and fires by hand.
export function cast(b: Battle, a: Actor, p: Point) {
  if (!loaded(a)) return 'Chưa sẵn sàng';
  if (Math.abs(p.x) > X || Math.abs(p.z) > Z) return 'Ngoài biên chiến trường';
  if (a !== b.prize && !b.explored(p,a.side)) return 'Cần trinh sát vùng tối trước khi khai hỏa';
  a.cast = { x: p.x, z: p.z, end: b.time + STRIKE_WARNING, radius: skillRadius(a) };
  if (!a.side) b.readyUntil = 0;
  b.notify('Cảnh báo • ' + a.spec.name + ' sẽ đánh sau ' + STRIKE_WARNING + ' giây', STRIKE_WARNING);
  return '';
}

function scatter(p: Point, radius: number) {
  const angle = Math.random()*Math.PI*2, r = Math.sqrt(Math.random())*radius;
  return { x:p.x+Math.sin(angle)*r, z:p.z+Math.cos(angle)*r };
}

// Where a round leaves the weapon. Turrets and soldiers point along their
// aim, missile launchers along their own bearing.
function muzzle(a: Actor, gun: Gun, tube: number, turret?: number) {
  const rack = gun !== a.spec.gun ? racks[a.kind] : undefined;
  const mount = rack ?? (a.kind === 'tower' ? mounts.towers[a.faction] : a.kind === 'bunker' ? mounts.bunkers[a.faction] : mounts[a.kind]);
  const base = a.spec.air ? elevation(a) : a.spec.group === 0 && a.kind !== 'owl' ? elevation(a) : .16+a.ground;
  if (!mount) return { x:a.x, z:a.z, y:base+a.spec.height*.74, lateral:0 };
  const house = turret == null ? null : TURRETS[turret], ring = house ?? mount.pivot ?? 0, aim = house == null ? gun === 'cruise' ? a.yaw : rack && (a.spec.airDefense || a.spec.tubes) ? a.sky : a.aim : a.yaw+a.turrets[turret!].turn;
  // The guns shrink along with a building. The models stand on plots 6 metres
  // wide, that of the anti-tank tower on 9.
  const fit = a.spec.size ? a.spec.trim*a.radius/(a.kind === 'bunker' ? 4.5 : 3) : 1, tall = a.spec.size ? storey(fit) : 1;
  const cx = a.x+Math.sin(a.yaw)*ring, cz = a.z+Math.cos(a.yaw)*ring, cells = mount.cells;
  // Salvo racks and missile wings fan their tubes out over the mount.
  const lateral = fit*(cells ? (tube%cells.row-(cells.row-1)/2)*cells.wide : gun === 'plasma' ? (tube%2 ? 1 : -1)*(.62+.42*Math.floor(tube/2)) :
    mount.side[tube % mount.side.length]);
  const forward = fit*(mount.forward+(mount.reach?.[tube % mount.side.length] ?? 0)), rise = mount.rise?.[tube % mount.side.length] ?? 0;
  return { x:cx+Math.sin(aim)*forward+Math.cos(aim)*lateral, z:cz+Math.cos(aim)*forward-Math.sin(aim)*lateral,
    y:base+tall*(mount.height+rise)+(cells ? tall*Math.floor(tube/cells.row)*cells.high : turret == null ? 0 : TURRET_RISE[turret]), lateral };
}

type Launch = { delay?: number; pierce?: number; tube?: number; turret?: number; swing?: number };
function launch(b: Battle, a: Actor, p: Point, target: Actor | null, gun: Gun, damage: number, radius: number, extra: Launch = {}) {
  b.shots.push(round(b,a,p,target,gun,damage,radius,extra));
}
function round(b: Battle, a: Actor, p: Point, target: Actor | null, gun: Gun,
  damage: number, radius: number, {delay = 0, pierce = 0, tube = 0, turret, swing}: Launch): Shot {
  const {x,y,z,lateral} = muzzle(a,gun,tube,turret);
  const guided = !!target && (gun === 'drone' || gun === 'torpedo' || isAA(a.kind) ||
    (target.spec.air && (gun === 'rocket' || gun === 'plasma' || gun === 'salvo')));
  const mode = !target || gun === 'cruise' ? 'area' : guided ? 'guided' : 'aimed';
  const distance = Math.sqrt(dist2(a,p));
  const speed = flightSpeed(a,gun,guided);
  let arc = gun === 'salvo' ? clamp(distance*.34,3,12) + Math.random()*1.5 :
    gun === 'howitzer' ? clamp(distance*.31,3,15) : gun === 'fusion' ? clamp(distance*.16,1,4) : gun === 'naval' ? clamp(distance*.13,.5,3.4) :
    gun === 'grenade' ? 2 : gun === 'nova' ? 1.4 : gun === 'cruise' ? clamp(distance*.34,7,11) : 0;
  // A hard 1.6s flight cap would speed long-range artillery back up.
  let duration = gun === 'bomb' ? .5 : Math.max(.05,(gun === 'cruise' ? .75 : 0)+timeFor(a.kind,gun,speed,distance));
  let toX = p.x, toZ = p.z;
  let toY = target ? aimHeight(target) : .34+b.field.height(p.x,p.z);
  let wall: Shot['wall'];
  const miss = mode === 'aimed' && Math.random() >= .9;
  if (target && mode === 'aimed') {
    // Commit the line of fire once. Lead steady motion but never curve
    // around a turn made after launch. A rolled miss passes beside the hull.
    const lead = (delay+duration)/STEP;
    toX += target.stepX*lead;
    toZ += target.stepZ*lead;
    if (miss) {
      const offset = (target.box.bound+.38)*(Math.random()<.5 ? 1 : -1), side = heading(a,p);
      toX += Math.cos(side)*offset;
      toZ -= Math.sin(side)*offset;
    }
  }
  const level = FLAT.has(gun) || gun === 'rocket' && a.spec.group === 0;
  if (!guided && !a.spec.air && !target?.spec.air && (gun === 'rocket' || gun === 'fusion' || level)) {
    const hit = b.sight.trace({x,z},{x:toX,z:toZ},b.sight.eyes(a),.4,(target?.radius ?? 0)+.7);
    if (hit && level) {
      // The wall takes the round instead.
      toX = x+(toX-x)*hit.t; toZ = z+(toZ-z)*hit.t; toY = y+(toY-y)*hit.t;
      duration = Math.max(.05,duration*hit.t);
      wall = wallOf(hit.bit);
      if (target && a.spec.speed) a.foul = { x:a.x, z:a.z, foe:target, until:b.time+3 };
    } else if (hit) {
      // Missiles climb over it and come down on the far side.
      arc += clamp(distance*.32,3.4,8);
      duration *= 1.2;
    }
  }
  return {
    wall, late:delay > STEP || undefined, gun, source:a, side:a.side, fromX:x, fromZ:z, fromY:y, x,z,y, toX,toZ,toY,
    tube, turret, arc, bend:gun === 'salvo' ? lateral*1.6 : gun === 'nova' ? (tube-2.5)*.84 : 0, pierce, age:-delay,
    mode, speed, miss, launchRange:distance, duration:guided ? MISSILE_LIFE : duration,
    damage, splash:radius, target, swing,
  };
}

// The later rounds of a volley leave from wherever their weapon is by then,
// for wherever their target has got to. False if they never get to leave.
function renew(b: Battle, s: Shot) {
  const {source:a} = s;
  if (!alive(a)) return false;
  let {target} = s;
  if (a.spec.group === 4 && target) {
    // A fighter that has swept past its victim turns to the next one ahead.
    const off = (u: Actor) => Math.abs(shortTurn(heading(a,u)-a.yaw)), air = target.spec.air;
    if (!alive(target) || off(target) > 1.2) {
      let best = a.spec.range*1.1;
      target = null;
      for (const u of b.actors) {
        const d = Math.sqrt(dist2(a,u))-u.radius;
        if (d < best && u.side !== a.side && u.spec.air === air && alive(u) && seenBy(u,a.side) && gunHits(a,u) && off(u) < .7) { best = d; target = u; }
      }
      if (!target) return false;
    }
  }
  const {age} = s;
  Object.assign(s,round(b,a,target && alive(target) ? target : { x:s.toX, z:s.toZ },target,s.gun,s.damage,s.splash,s),{ age });
  if (FLAT.has(s.gun)) a.kick = 1;
  return true;
}

// Navigation follows the ordered target. Each weapon can still pick a
// different visible target in its own range, even during a direct move.
export function batteryTarget(b: Battle, a: Actor, missile: boolean) {
  const range = missile ? a.spec.airDefense!.range : a.spec.range;
  let best: Actor | null = null, bestScore = Infinity, fallback = true;
  for (const u of b.actors) {
    if (u.side === a.side || !alive(u) || !seenBy(u,a.side)) continue;
    if (missile ? !u.spec.air : u.spec.group === 4 || !gunHits(a,u) || a.spec.airDefense?.only && u.spec.air) continue;
    const d = dist2(a,u);
    if (d > (range+u.radius)**2 || !missile && !(a.spec.gun === 'torpedo' ? swims(b,a,u) : b.aims(a,u))) continue;
    if (u === a.order?.focus) return u;
    // Reserve the guns for ground threats and intercept fighters first.
    // Helicopters can be engaged by both batteries at once.
    const heli = u.spec.group === 3;
    if (heli && !fallback) continue;
    const score = d + (u.spec.gun ? 0 : world(5)**2);
    if ((!heli && fallback) || score < bestScore) {
      best = u;
      bestScore = score;
      fallback = heli;
    }
  }
  return best;
}

function intercept(b: Battle, a: Actor) {
  const rack = a.spec.airDefense!;
  a.missileReload = a.missileReload > 0 ? a.missileReload-STEP : 0;
  // The launcher turns on its own, whatever the guns do, and stays on an
  // aircraft while it reloads. With a clear sky it goes back to its rest.
  const ready = !a.noFire && a.stance !== 'silent', armed = a.missileReload <= 1e-6;
  const held = a.flier && ready && alive(a.flier) && seenBy(a.flier,a.side) && dist2(a,a.flier) <= (rack.range+a.flier.radius)**2;
  if (!held || armed || (b.tick+a.id)%9 === 0) a.flier = ready ? batteryTarget(b,a,true) : null;
  const target = a.flier, turn = shortTurn(target ? heading(a,target)-a.sky : a.kind === 'atlas' ? a.aim-a.sky : a.kind === 'neptune' ? a.yaw+Math.PI-a.sky : 0);
  a.sky += clamp(turn,-STEP*4,STEP*4);
  if (!target || !armed || Math.abs(turn) > .25) return;
  a.missileBarrel = (a.missileBarrel+1)%(racks[a.kind]?.side.length ?? 2);
  launch(b,a,target,target,'rocket',a.spec.damage*rack.power,rack.splash ?? a.spec.splash,{ tube:a.missileBarrel });
  a.missileReload += a.spec.cycle / rack.rate;
  a.lastFire = b.time;
}

// The torpedo tubes on deck train over the side nearer to their target. What
// leaves them drops into the water and only then turns towards it.
export const abeam = (yaw: number, course: number) => {
  const off = shortTurn(course-yaw);
  return yaw+(off < 0 ? -1 : 1)*Math.max(CLEAR,Math.abs(off));
};
export function plunge(b: Battle, a: Actor, target: Actor) {
  const {rate,power} = a.spec.tubes!;
  a.missileBarrel = (a.missileBarrel+1)%racks[a.kind]!.side.length;
  launch(b,a,target,target,'torpedo',a.spec.damage*power,a.spec.splash,{ tube:a.missileBarrel, swing:a.sky });
  a.missileReload = Math.max(0,a.missileReload)+a.spec.cycle/rate;
  a.lastFire = b.time;
}
export const tubesHit = (a: Actor, u: Actor) => !u.sealed && !!a.spec.tubes && a.spec.tubes.factors[u.spec.group] > 0;
function trail(b: Battle, a: Actor) {
  const {range} = a.spec.tubes!, idle = a.noFire || a.stance === 'silent';
  a.missileReload = a.missileReload > 0 ? a.missileReload-STEP : 0;
  const fits = (u: Actor | null | undefined): u is Actor => !!u && u.side !== a.side && alive(u) && tubesHit(a,u) && seenBy(u,a.side) && dist2(a,u) <= (range+u.radius)**2;
  if (idle) a.flier = null;
  else if (!fits(a.flier) || (b.tick+a.id)%9 === 0) {
    let best = Infinity, near: Actor | null = null;
    for (const u of b.actors) {
      if (!fits(u) || !swims(b,a,u)) continue;
      const score = u === a.order?.focus ? -1 : dist2(a,u)*(u === a.flier ? .7 : 1)+(u.spec.gun ? 0 : world(4)**2);
      if (score < best) { best = score; near = u; }
    }
    a.flier = near;
  }
  const turn = shortTurn((a.flier ? abeam(a.yaw,heading(a,a.flier)) : a.yaw+Math.PI)-a.sky);
  a.sky += clamp(turn,-STEP*2.6,STEP*2.6);
  if (a.flier && a.missileReload <= 1e-6 && Math.abs(turn) < .16) plunge(b,a,a.flier);
}

// The launch cells of a submarine. They pick, load and fire on their own,
// whatever the torpedo tubes are busy with.
const HATCH = .35;
function loose(b: Battle, a: Actor, target: Actor) {
  const {rate,power} = a.spec.cruise!;
  a.missileBarrel = (a.missileBarrel+1)%4;
  launch(b,a,target,target,'cruise',a.spec.damage*power,a.spec.splash,{ tube:a.missileBarrel, delay:HATCH });
  a.missileReload = a.spec.cycle/rate;
  a.lastFire = b.time;
  a.hidden = false;
}
function salvo(b: Battle, a: Actor) {
  const {range} = a.spec.cruise!;
  a.missileReload = Math.max(0,a.missileReload-STEP);
  a.flier = null;
  if (a.noFire || a.stance === 'silent' || a.missileReload > 0) return;
  const fits = (u: Actor | null | undefined) => !!u && u.side !== a.side && alive(u) && seenBy(u,a.side) && cruiseHits(a,u) && dist2(a,u) <= (range+u.radius)**2;
  let best = Infinity;
  if (fits(a.order?.focus)) a.flier = a.order!.focus;
  else for (const u of b.actors) {
    if (!fits(u)) continue;
    // What the torpedoes cannot reach comes first.
    const score = dist2(a,u)+(u.spec.gun ? 0 : world(5)**2)+(gunHits(a,u) ? world(6)**2 : 0);
    if (score < best) { best = score; a.flier = u; }
  }
  if (a.flier) loose(b,a,a.flier);
}

// Aircraft within reach for a battery that splits its volley.
function flock(b: Battle, a: Actor, first: Actor, count: number) {
  const list = b.actors.filter(u => u !== first && u.side !== a.side && u.spec.air && alive(u) && seenBy(u,a.side) &&
    dist2(a,u) <= (a.spec.range+u.radius)**2).sort((u,v) => dist2(a,u)-dist2(a,v));
  return [first,...list].slice(0,count);
}

// Open water all the way from one ship to the other.
export function swims(b: Battle, a: Point, p: Actor) {
  const n = Math.ceil(Math.sqrt(dist2(a,p))/1.5), end = n-p.radius/1.5;
  for (let i=1;i<end;i++) if (b.field.bank(a.x+(p.x-a.x)*i/n,a.z+(p.z-a.z)*i/n) > 0) return false;
  return true;
}

// Seconds between the missiles and bombs of one volley of a fighter.
const JET_GAP = .2;

export function fire(b: Battle, a: Actor, target: Actor) {
  const s = a.spec;
  if (a.noFire || (s.group === 4 && a.energy < VOLLEY_COST)) return;
  const critical = a.kind === 'owl' && b.time - a.lastFire >= 6;
  if (a.kind === 'lynx' && a.hidden) a.ambush = b.time + 2;
  const gun = s.gun!, [rounds,gap] = volley(a.kind);
  let rate = a.kind === 'jaguar' && !a.moving ? 2 : 1;
  if (a.kind === 'coyote' && (target.spec.group === 0 || target.spec.group === 3) &&
      b.actors.some(c => c !== a && c.side === a.side && c.kind === 'coyote' && c.target === target &&
        dist2(c,target) <= (c.spec.range + target.radius) ** 2)) rate = 1.15;
  a.fired++;
  a.barrel = a.fired;
  const shot = (p: Point, u: Actor | null, damage: number, extra: Launch = {}, as: Gun = gun, radius = s.splash) =>
    launch(b,a,p,u,as,damage,radius,{ tube:a.fired, ...extra });
  if (a.kind === 'hawk') {
    a.energy -= VOLLEY_COST;
    const power = a.fresh && target.spec.air ? 1.5 : 1;
    a.fresh = false;
    for (let i=0;i<6;i++) shot(target,target,s.damage*power/6,{ delay:i*JET_GAP, tube:i });
  } else if (a.kind === 'valkyrie') {
    a.energy -= VOLLEY_COST;
    for (let i=0;i<2;i++) {
      if (target.spec.air) shot(target,target,s.damage/2,{ delay:i*JET_GAP, tube:i },'plasma',world(1.2));
      else shot(scatter({ x:target.x+target.stepX*15, z:target.z+target.stepZ*15 },world(.35)),null,s.damage/2,{ delay:i*JET_GAP, tube:i });
    }
  } else if (gun === 'salvo') {
    const bow = a.kind === 'octopus' ? BOW_GUNS : [], n = rounds+bow.length;
    a.salvoEnd = b.time + (rounds-1)*gap;
    const mark = ahead(a,target);
    // At a helicopter the rockets steer, and the bow guns stay silent.
    if (target.spec.air) for (let i=0;i<rounds;i++) shot(target,target,s.damage/rounds,{ delay:i*gap, tube:i });
    else for (let i=0;i<rounds;i++) shot(scatter(mark,world(.8)),null,s.damage/n,{ delay:i*gap, tube:i });
    if (!target.spec.air) for (const [i,delay] of bow.entries()) shot(scatter(target,world(.6)),null,s.damage/n,{ delay, tube:i },'naval');
  } else if (a.kind === 'artemis') {
    const list = flock(b,a,target,rounds);
    for (let i=0;i<rounds;i++) { const u = list[i%list.length]; shot(u,u,s.damage,{ delay:i*gap, tube:i }); }
    a.salvoEnd = b.time + (rounds-1)*gap;
  } else if (gun === 'torpedo') {
    shot(target,target,s.damage);
    if (a.kind === 'piranha') a.boost = b.time + 3;
  } else if (a.kind === 'jaguar') {
    for (let i=0;i<rounds;i++) shot(target,target,s.damage,{ delay:i*gap, tube:i });
    a.burst = { foe:target, until:b.time+(rounds-1)*gap };
  } else if (a.kind === 'dragonfly' && a.fired%5 === 0) {
    // Every fifth round is a rocket from one of the pods.
    shot(target,target,s.damage,{ tube:a.fired/5 },'rocket');
  } else {
    shot(target,target,s.damage * (critical ? 1.25 : a.ambush > b.time ? 1.5 : 1),{ pierce:critical ? .3 : 0 });
    if (a.kind === 'ares' && a.fired%5 === 0) shot(target,target,s.damage*.3,{},'grenade',world(1.8));
  }
  a.reload = s.cycle / rate + Math.max(-STEP,a.reload);
  a.kick = 1;
  a.lastFire = b.time;
  a.hidden = false;
}

// Rounds at the spot where a foe took cover. Whatever hides it takes them.
export function suppress(b: Battle, a: Actor, p: Point) {
  const s = a.spec, n = a.kind === 'jaguar' ? volley(a.kind)[0] : 1, gap = volley(a.kind)[1];
  a.fired++;
  a.barrel = a.fired;
  for (let i=0;i<n;i++) launch(b,a,scatter(p,.8),null,s.gun!,s.damage,s.splash,{ delay:i*gap, tube:n > 1 ? i : a.fired });
  a.reload = s.cycle+Math.max(-STEP,a.reload);
  a.kick = 1;
  a.lastFire = b.time;
  a.hidden = false;
}

// Three gun houses that each pick, track and shell a target of their own.
export function broadside(b: Battle, a: Actor) {
  for (const [i,gun] of a.turrets.entries()) {
    gun.reload = Math.max(0,gun.reload-STEP);
    gun.kick = Math.max(0,gun.kick-STEP*3);
    const silent = a.noFire || a.stance === 'silent';
    const fits = (u: Actor | null): u is Actor => !!u && alive(u) && seenBy(u,a.side) && u.side !== a.side && !u.spec.air && gunHits(a,u) &&
      dist2(a,u) <= (a.spec.range+u.radius)**2;
    const held = fits(gun.target) && !silent ? gun.target : null;
    if (!held || (b.tick+i*3)%9 === 0) {
      gun.target = null;
      const focus = a.order?.focus ?? null;
      if (!silent && fits(focus)) gun.target = focus;
      else if (!silent) {
        let best = Infinity;
        for (const u of b.actors) {
          if (!fits(u)) continue;
          const taken = a.turrets.some(o => o !== gun && o.target === u);
          // A house only swings round to something clearly better.
          const score = (dist2(a,u) + (taken ? 220 : 0) + (u.spec.gun ? 0 : 160)) * (u === held ? .6 : 1);
          if (score < best) { best = score; gun.target = u; }
        }
      }
    }
    // Out of reach yet, the ship brings all its guns to bear on the way.
    const mark = gun.target ?? (silent || a.target?.spec.air ? null : a.target);
    const aim = mark ? heading({ x:a.x+Math.sin(a.yaw)*TURRETS[i], z:a.z+Math.cos(a.yaw)*TURRETS[i] },mark)-a.yaw : i === 2 ? Math.PI : 0;
    const off = shortTurn(aim-gun.turn);
    gun.turn += clamp(off,-STEP*1.7,STEP*1.7);
    if (!gun.target || gun.reload > 0 || Math.abs(off) > .12) continue;
    const [rounds,gap] = volley(a.kind);
    for (let k=0;k<rounds;k++) launch(b,a,gun.target,gun.target,'naval',a.spec.damage/rounds,a.spec.splash,{ tube:k, turret:i, delay:k*gap });
    gun.reload = a.spec.cycle*(.96+i*.04);
    gun.kick = 1;
    a.kick = 1;
    a.lastFire = b.time;
  }
}

// A full volley from every gun of a unit at a practice target.
export function drill(b: Battle, a: Actor, target: Actor, bird?: Actor) {
  if (bird) {
    a.missileBarrel = (a.missileBarrel+1)%racks[a.kind]!.side.length;
    launch(b,a,bird,bird,'rocket',0,0,{ tube:a.missileBarrel });
  }
  if (a.spec.tubes) plunge(b,a,target);
  if (!a.turrets.length) { fire(b,a,target); if (a.spec.cruise) loose(b,a,target); return; }
  const [rounds,gap] = volley(a.kind);
  for (const [i,gun] of a.turrets.entries()) {
    for (let k=0;k<rounds;k++) launch(b,a,target,target,'naval',0,0,{ tube:k, turret:i, delay:i*.22+k*gap });
    gun.kick = 1;
  }
  a.fired++;
  a.lastFire = b.time;
}

export function hurt(b: Battle, unit: Actor, source: Actor, amount: number, pierce = 0, from: Point | null = null) {
  if (amount <= 0 || !alive(unit)) return;
  if (unit.sealed) {
    if (visible(unit)) b.effects.push({ type:'shield', x:unit.x,z:unit.z,y:1, size:unit.radius, side:unit.side });
    return;
  }
  let damage = amount * 100/(100 + unit.spec.armor*(1-pierce)) * (b.covered(unit) ? .8 : 1);
  if (unit.guarded) damage *= .85;
  // Frontal plating covers an arc of 120 degrees ahead of the hull.
  if (unit.spec.front && from && Math.cos(heading(unit,from)-unit.yaw) > .5) damage *= 1-unit.spec.front;
  if (unit.shield > 0) {
    const absorb = Math.min(damage,unit.shield);
    unit.shield -= absorb;
    damage -= absorb;
    if (visible(unit)) b.effects.push({ type:'shield', x:unit.x,z:unit.z,y:1, size:unit.radius, side:unit.side });
  }
  unit.hp -= damage;
  unit.hit = .5;
  unit.repairing = false;
  unit.lastHit = source.lastDamage = b.time;
  if (unit.side) provoke(b,unit,source);
  // Under fire from several sides it keeps looking at the first of them.
  if (from && unit.spec.speed && !unit.spec.air && !unit.target) {
    if (!unit.alarm || unit.alarm.until < b.time) unit.alarm = { x:source.x, z:source.z, until:b.time+3.5 };
    else if (dist2(unit.alarm,source) < 10**2) unit.alarm.until = b.time+3.5;
  }
  if (!unit.side && unit.spec.size) b.attacked.add(unit);
  if (unit.hp > 0) return;
  destroy(b,unit,source);
}

export function destroy(b: Battle, unit: Actor, source?: Actor) {
  unit.hp = 0;
  if (visible(unit)) b.effects.push({type:'ruin', x:unit.x,z:unit.z,y:aimHeight(unit),side:unit.side,size:unit.radius,wreck:unit});
  if (source && source.side !== GUARD) b.armies[source.side].kills++;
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
    if (p.way > CLIMB) b.effects.push({ type:'impact', x:p.x, y:p.y, z:p.z, gun:'fusion', side:unit.side, size:world(2), on:4 });
  }
  b.task?.fallen(unit);
  if (unit.kind === 'depot') cookOff(b,unit);
}

// A store of ammunition goes up with everything that stands close by.
const COOK = world(4.6);
function cookOff(b: Battle, depot: Actor) {
  const {x,z} = depot;
  if (b.lit(depot) || visible(depot)) for (let i=0;i<4;i++) {
    const turn = i*2.4+depot.id, far = i ? 3.6 : 0;
    b.effects.push({ type:'impact', x:x+Math.sin(turn)*far, z:z+Math.cos(turn)*far, y:1.2+b.field.height(x,z), gun:i ? 'howitzer' : 'nova', side:depot.side, size:world(i ? 1.6 : 2.6), on:5 });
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
const ROCKETRY: ReadonlySet<Gun> = new Set<Gun>(['rocket','salvo','fusion','cruise','drone']);
const HEAVY: ReadonlySet<Gun> = new Set<Gun>(['cannon','howitzer','pulse','naval','nova']);
const BOMB = [1,1/3] as const, MISSILE = [1/4,1/8] as const, SHELL = [1/3,1/6] as const, LIGHT_SHELL = [1/3,0] as const;
export function might({gun,source:{spec}}: Pick<Shot, 'gun' | 'source'>): readonly [small: number, large: number] | null {
  if (gun === 'bomb' || gun === 'mine') return BOMB;
  if (ROCKETRY.has(gun)) return MISSILE;
  // Only the third tier has a machine gun with the punch of a cannon.
  if (!HEAVY.has(gun) && !(gun === 'burst' && spec.tier > 2)) return null;
  if (spec.size) return LIGHT_SHELL;
  return spec.tier < 2 ? null : spec.tier < 3 && (spec.group === 1 || spec.group === 2) ? LIGHT_SHELL : SHELL;
}
// It counts as a hit within this part of the reach of the blast.
const TOUCH = .55;
function shake(b: Battle, s: Shot) {
  const power = s.target?.spec.air || s.y-b.field.height(s.x,s.z) > 3 ? null : might(s);
  if (power) b.land.batter(s,.5+s.splash*TOUCH*(s.gun === 'bomb' ? 1.6 : 1),...power,b.time);
  return power?.[0];
}

function resolve(b: Battle, s: Shot) {
  const a = s.source, strategic = a.kind === 'super';
  if (strategic) b.devastate(s,s.splash);
  const force = strategic ? undefined : shake(b,s);
  const special = strategic || s.gun === 'nova';
  const flame = s.gun === 'flame', wet = b.field.afloat(s.x,s.z);
  if (s.wall) {
    const {wall} = s, bearing = Math.atan2(s.toX-s.fromX,s.toZ-s.fromZ);
    if (b.lit(s) || visible(a)) b.effects.push({ type:'impact', x:s.x, y:s.y, z:s.z, gun:s.gun, kind:a.kind, side:s.side, size:s.splash, wall, bearing, force });
    // Whoever hides behind a hostile building lets it take the damage.
    const house = wall === 'house' && b.actors.find(u => u.spec.size && alive(u) && Math.max(Math.abs(u.x-s.x),Math.abs(u.z-s.z)) < u.radius+.7);
    if (house && house.side !== s.side) hurt(b,house,a,s.damage*a.spec.factors[5]/100,s.pierce,a);
    return;
  }
  // A miss must never trigger splash, burn, slow or a direct damage shortcut.
  if (s.miss || (s.mode === 'aimed' && (!s.target || !alive(s.target) || !onTarget(s,s.target)))) {
    // It still lands somewhere. Rounds fired at aircraft fly on into the sky.
    if (!s.target?.spec.air && b.lit(s)) b.effects.push({type:'ground', x:s.x,y:.3+b.field.height(s.x,s.z),z:s.z,gun:s.gun,kind:a.kind,side:s.side,size:s.splash,
      wet, force, bearing:Math.atan2(s.toX-s.fromX,s.toZ-s.fromZ)});
    return;
  }
  if (strategic ? b.explored(s) : b.lit(s)) b.effects.push({type:'impact', x:s.x,y:s.y,z:s.z,gun:s.gun,kind:a.kind,side:s.side,size:s.splash,
    wet:wet && !s.target?.spec.air, force, on:s.target?.spec.group, girth:s.target && s.target.radius*s.target.spec.trim, bearing:Math.atan2(s.toX-s.fromX,s.toZ-s.fromZ)});
  for (const u of b.actors) {
    if (s.side === u.side || !alive(u)) continue;
    if (strategic ? u.spec.group === 4 && !u.landed : u.spec.air !== !!s.target?.spec.air) continue;
    // A gun burst at a helicopter cannot splash a passing fighter.
    if (a.spec.airDefense && s.gun === 'burst' && u.spec.group === 4) continue;
    const direct = s.target === u;
    if (s.gun === 'cruise' ? !cruiseHits(a,u) : s.gun === 'torpedo' && !afloat(u.kind)) continue;
    let factor = special ? 1 : (s.gun === 'cruise' ? a.spec.cruise! : s.gun === 'torpedo' && a.spec.tubes || a.spec).factors[u.spec.group] / 100;
    if (!factor) continue;
    if (flame) {
      const dx = u.x - s.fromX, dz = u.z - s.fromZ;
      const vx = s.toX - s.fromX, vz = s.toZ - s.fromZ;
      const along = (vx * dx + vz * dz) / (Math.hypot(vx,vz) || 1);
      if (!direct && (along < 0 || along > a.spec.range + u.radius ||
          dx*dx + dz*dz - along*along > (u.radius + s.splash * along / a.spec.range) ** 2)) continue;
      if (u.spec.group === 0) { u.exposed = b.time + 5; u.hidden = false; }
    } else if (!direct) {
      const d = Math.max(0,Math.sqrt(dist2(u,s)) - u.radius);
      if (d >= s.splash) continue;
      if (s.gun !== 'salvo' && !special) factor *= 1 - .8*d/s.splash;
    }
    if (u.kind === 'vulcan' && a.spec.group === 0) factor *= .7;
    if (a.kind === 'valkyrie' && u.spec.group === 5) factor *= 1.4;
    if (a.kind === 'tyr' && direct) {
      a.streak = a.streakOn === u ? Math.min(3,a.streak+1) : 0;
      a.streakOn = u;
      factor *= 1+.15*a.streak;
    }
    if (u.kind === 'seraphim' && direct && !['rocket','plasma','salvo','fusion','drone'].includes(s.gun)) factor *= .8;
    if (u.kind === 'leviathan' && (isAA(a.kind) || (a.spec.airDefense && s.gun === 'rocket'))) {
      if (u.boostReady <= b.time) {
        u.boostReady = b.time + 12; u.boost = b.time + 2.5;
        if (visible(u)) b.effects.push({type:'flare',x:u.x,z:u.z,y:3.6,size:1,side:u.side});
      }
      if (u.boost > b.time) factor *= .55;
    }
    hurt(b,u,a,s.damage * factor,s.pierce,strategic ? null : a);
    if (direct && a.spec.group === 4 && !a.returning && !a.landed) a.lastVictim = u;
    if (a.kind === 'zeus' && (u.spec.group === 1 || u.spec.group === 2)) u.slow = b.time+1.5;
    if (s.gun === 'fusion' && alive(u) && !u.spec.air) {
      // Refresh duration without postponing the next tick. The burn
      // damage is uniform across the blast even at its outer edge.
      if (!u.burner || u.burnUntil < b.time-1e-6) u.nextBurn = b.time + .5;
      u.burnUntil = b.time + 5;
      u.burn = s.damage * BURN_SHARE;
      u.burner = a;
    }
  }
}

// Rounds slow or heavy enough for an active protection system to catch.
const CATCHABLE = new Set<Gun>(['rocket','fusion','cannon','howitzer','salvo','drone','torpedo','cruise','naval','grenade']);
function screen(b: Battle, a: Actor) {
  if (a.noFire || a.nextSpecial > b.time) return;
  let caught = -1, best = 0;
  for (let i=0;i<b.shots.length;i++) {
    const s = b.shots[i];
    if (s.side === a.side || s.age <= 0 || !CATCHABLE.has(s.gun) || s.damage <= best) continue;
    const goal = s.target ?? { x:s.toX, z:s.toZ };
    if (dist2(goal,a) > world(2)**2 || dist2(s,a) > world(2.6)**2 || s.y > 7) continue;
    caught = i;
    best = s.damage;
  }
  if (caught < 0) return;
  const s = b.shots[caught];
  if (visible(a) || b.lit(s)) b.effects.push({ type:'zap', x:s.x, y:s.y, z:s.z, from:{ x:a.x, z:a.z }, size:1, side:a.side });
  b.shots.splice(caught,1);
  a.nextSpecial = b.time+SCREEN_PAUSE;
}

// Tracks roll over any soldier they touch while the tank is under way.
function crush(b: Battle, a: Actor) {
  if (!a.moving || a.pace < a.spec.speed*STEP*.3 || a.nextSpecial > b.time) return;
  const sin = Math.sin(a.yaw), cos = Math.cos(a.yaw);
  for (const u of b.actors) {
    if (u.side === a.side || !alive(u) || u.spec.group !== 0) continue;
    const dx = u.x-a.x, dz = u.z-a.z;
    if (Math.abs(dx*cos-dz*sin) > a.box.width+u.radius+.12 || Math.abs(dx*sin+dz*cos) > a.box.length+u.radius+.3) continue;
    a.nextSpecial = b.time+.5;
    if (visible(u)) b.effects.push({ type:'crush', x:u.x, y:.2, z:u.z, size:1, side:a.side });
    hurt(b,u,a,75);
  }
}

// The airship empties a rack of suicide drones over whatever is in reach.
function swarm(b: Battle, a: Actor) {
  if (a.noFire || a.stance === 'silent' || a.nextSpecial > b.time) return;
  const list = b.actors.filter(u => u.side !== a.side && alive(u) && !u.spec.air && seenBy(u,a.side) && dist2(a,u) <= (DRONE_RANGE+u.radius)**2)
    .sort((u,v) => Number(!u.spec.gun)-Number(!v.spec.gun) || dist2(a,u)-dist2(a,v)).slice(0,4);
  if (!list.length) return;
  for (let i=0;i<4;i++) { const u = list[i%list.length]; launch(b,a,u,u,'drone',a.spec.damage*.6,a.spec.splash,{ delay:i*.22, tube:i }); }
  a.nextSpecial = b.time+DRONE_PAUSE;
  a.lastFire = b.time;
}

// The gunship answers any fight with six warheads on the nearest target.
function punish(b: Battle, a: Actor) {
  if (a.noFire || a.stance === 'silent' || a.nextSpecial > b.time || b.time-Math.max(a.lastFire,a.lastHit) > 3) return;
  let near: Actor | null = null, best = (a.spec.range+world(1))**2;
  for (const u of b.actors) if (u.side !== a.side && alive(u) && !u.spec.air && seenBy(u,a.side) && dist2(a,u) < best) { near = u; best = dist2(a,u); }
  if (!near) return;
  for (let i=0;i<6;i++) launch(b,a,scatter(near,world(1.8)),null,'nova',a.spec.damage*1.2/6,world(1.2),{ delay:i*.15, tube:i });
  a.nextSpecial = b.time+PUNISH_PAUSE;
}

// Buried charges wait for a vehicle, light up its surroundings for a moment
// after the blast and are gone.
export function advanceMines(b: Battle) {
  if (!b.mines.length) return;
  for (const m of b.mines) {
    if (m.blown) continue;
    const prey = (u: Actor) => u.side !== m.side && alive(u) && !u.spec.air && (u.spec.group === 1 || u.spec.group === 2);
    if (!b.actors.some(u => prey(u) && dist2(u,m) <= MINE_RADIUS**2 && !b.field.afloat(u.x,u.z))) continue;
    m.blown = b.time;
    b.land.batter(m,1+MINE_RADIUS*.5,...BOMB,b.time);
    if (b.lit(m)) b.effects.push({ type:'impact', x:m.x, y:.2, z:m.z, gun:'mine', side:m.side, size:MINE_RADIUS, force:BOMB[0] });
    for (const u of b.actors) {
      if (u.side === m.side || !alive(u) || u.spec.air || u.spec.size || dist2(u,m) > (MINE_RADIUS+u.radius)**2) continue;
      hurt(b,u,m.owner,m.owner.spec.damage*MINE_POWER*(prey(u) ? 1 : .35));
    }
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
  if (a.spec.airDefense) intercept(b,a);
  if (a.spec.cruise) salvo(b,a);
  if (a.spec.tubes) trail(b,a);
  switch (a.kind) {
    case 'atlas': if (b.time-Math.max(a.lastHit,a.lastFire,a.lastDamage) >= 8) a.shield = a.spec.hp*.2; break;
    case 'heimdall': screen(b,a); break;
    case 'mars': crush(b,a); break;
    case 'leviathan': swarm(b,a); break;
    case 'seraphim': punish(b,a); break;
    case 'vulcan': a.lift = a.boost > b.time ? 1.65 * Math.sin(Math.PI * (a.boost - b.time) / .55) : 0; break;
  }
  if (a.cooldown > 0) {
    a.cooldown = a.cooldown <= STEP+1e-6 ? 0 : a.cooldown-STEP;
    if (!a.cooldown && !a.side && a.kind === 'super') {
      b.readyMessage = a.faction === 'kc' ? 'Tên lửa hạt nhân sẵn sàng phóng' : 'Hệ thống không gian sẵn sàng kích hoạt';
      b.readyUntil = b.time + 4;
    }
  }
  const p = a.cast;
  if (!p) return false;
  if (p.end > b.time) {
    // The moment the engines of the missile light.
    if (a.spec.gun === 'nuke' && Math.abs(p.end-b.time-airtime(a,p)) <= STEP/2)
      b.effects.push({ type:'shot', x:a.x, z:a.z, y:1, gun:'nuke', side:a.side, kind:a.kind, size:1 });
    return true;
  }
  a.lastFire = b.time;
  resolve(b,{x:p.x,z:p.z,y:.25,gun:a.spec.gun!,source:a,side:a.side,
    fromX:a.x,fromY:0,fromZ:a.z,toX:p.x,toY:0,toZ:p.z,duration:5,age:5,bend:0,arc:0,
    mode:'area',speed:0,miss:false,launchRange:0,damage:a.spec.damage,splash:p.radius,target:null,pierce:0});
  a.cast = null;
  // The launcher is empty again and its share of the army free. The one that
  // is hunted never runs out.
  if (a === b.prize && b.tempo.relaunch) a.cooldown = b.tempo.relaunch*Math.max(.5,1-b.enemy.drafts*.04);
  else { a.armed = false; a.cooldown = 0; }
  return true;
}

// How far an interceptor swings out to the side and up as it leaves, in radians.
const SWAY = .95, RISE = .5;
// The integrator owns from/to. The renderer may sample x/y/z repeatedly for
// interpolation and exhaust trails without changing the missile's course.
function guide(b: Battle, s: Shot) {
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
    const horizontal = Math.hypot(dx,dz);
    if (swims) {
      // Off the deck and into the water at once, on along the tube, then round.
      if (s.fromY > .2) dy = Math.min(dy,-.5*horizontal);
      const free = s.swing == null ? 0 : clamp(1.2-1.7*flown/Math.max(3,s.launchRange),0,1);
      if (free > 0 && horizontal > 1) {
        const course = Math.atan2(dx,dz), way = course+shortTurn(s.swing!-course)*free;
        dx = Math.sin(way)*horizontal; dz = Math.cos(way)*horizontal;
      }
      if (s.fromY > .2 && s.fromY-.5*step <= .2 && (visible(s.source) || b.lit(s)))
        b.effects.push({ type:'ground', x:s.fromX, y:.1, z:s.fromZ, gun:'torpedo', side:s.side, size:.6, wet:true });
    }
    if (!swims) dy += Math.min(12, (s.gun === 'drone' ? .12 : LOFT) * horizontal * Math.min(1,horizontal / Math.max(1,s.launchRange)));
    // Off the rail an interceptor winds its way up in a bend to one side and
    // back again while its seeker finds the aircraft. Then it dashes at it.
    const w = !swims && s.gun === 'rocket' && guards(s.source) ? (flown-step*.5)/clamp(s.launchRange*.55,7,17) : 1;
    if (w < 1) {
      const n = s.tube ?? 0, side = n%2 ? 1 : -1, wide = .82+.36*((n*.618+s.source.id*.37)%1);
      const near = Math.min(1,horizontal/8), sway = side*wide*SWAY*Math.sin(Math.PI*2*w)*(1-w)*near, rise = wide*RISE*Math.sin(Math.PI*w)*(1-w)*near;
      const cos = Math.cos(sway), sin = Math.sin(sway), pitch = Math.min(1.35,Math.atan2(dy,horizontal)+rise), long = Math.hypot(horizontal,dy);
      const ux = dx/(horizontal || 1), uz = dz/(horizontal || 1), flat = Math.cos(pitch)*long;
      dx = (ux*cos+uz*sin)*flat; dz = (uz*cos-ux*sin)*flat;
      dy = Math.sin(pitch)*long;
    }
  }
  const d = Math.hypot(dx,dy,dz);
  const share = target && d <= step ? 1 : step/Math.max(d,1e-6);
  s.x = s.toX = s.fromX+dx*share;
  s.y = s.toY = s.fromY+dy*share;
  s.z = s.toZ = s.fromZ+dz*share;
  if (target && d <= step) { resolve(b,s); return true; }
  if (s.age < MISSILE_LIFE-1e-6) return false;
  if (b.lit(s)) b.effects.push({type:'impact',x:s.x,y:s.y,z:s.z,gun:s.gun,kind:s.source.kind,side:s.side,size:s.splash,wet:s.y < 1 && b.field.afloat(s.x,s.z)});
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
      s.source.lastFire = b.time;
      if (s.target?.kind === 'atlas') s.target.lastTargeted = b.time;
    }
    if (launchFrame && visible(s.source)) {
      // One muzzle flash per launch, even for a multi-missile volley.
      b.effects.push({type:'shot',round:s,x:s.fromX,y:s.fromY,z:s.fromZ,side:s.side,gun:s.gun,kind:s.source.kind,size:1,
        bearing:Math.atan2(s.toX-s.fromX,s.toZ-s.fromZ)});
    }
    if (s.mode === 'guided') {
      if (!guide(b,s)) continue;
    } else {
      // A cruise missile keeps its nose on whatever it was sent after.
      if (s.gun === 'cruise' && s.target && alive(s.target)) Object.assign(s,{ toX:s.target.x, toZ:s.target.z, toY:aimHeight(s.target) });
      if (s.age < s.duration) continue;
      flight(s,STEP);
      resolve(b,s);
    }
    b.shots[i] = b.shots[b.shots.length-1];
    b.shots.pop();
  }
}
