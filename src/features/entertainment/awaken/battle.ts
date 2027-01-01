import {
  BUILDINGS, CELL, HQ_CAP, HQ_INCOME, HQ_RESERVE, baysOf, drawOf, limitOf, GUARD, ROSTER, SITE_RADIUS, SITE_SIGHT, SITE_INCOME, CAPTURE_TIME, SPECS, WARHEAD, X, Z,
  CHARGES, MINE_RADIUS, afloat, artillery, mountsOf, PERISCOPE, WOODS, altitude, SUPPORT_RANGE, clamp, dist2, heading, shortTurn, isAA, isShip, seaborne, world,
  hoist, rivalOf, type Base, type Faction, type Gun, type Kind, type Mover, type Point, type Profile, type Side, type Unit, type Weapon,
} from './arsenal';
import { suits } from './worth';
import { difficulty, gradeOf, hqIncome, profile, spread, type Research } from './career';
import { fieldOf, missionOf, type Goal, type MissionPlan } from './campaign';
import { Drops } from './drops';
import { REACH, Supplies } from './supplies';
import { Enemy } from './enemy';
import type { Field, Patch } from './fields';
import { CHASE, WATCH, keepPosts } from './garrison';
import { LEASH, astray, confine, harmless, keepRounds, pauses, type Tour } from './patrol';
import { Task, told } from './objectives';
import { blankTally, merits, watch } from './feats';
import { deploy, judge } from './rules';
import { thaw, type Frozen } from './snapshot';
import { CALM, supplied, tempoOf, type Tempo } from './tempo';
import { canCease, canCommand, divert, flightCost, reserveBay, rollOut, sortie } from './aviation';
import { climbRopes, dangle, hooked } from './ropes';
import { Contacts, arrive, footprint, formation, layerOf, perch, type Footprint } from './contacts';
import { ConstructionGrid, snapBuilding, zoneText } from './construction';
import { DARK, LIT, Recon } from './recon';
import { NEAR, POST, Sight, submerged, uphill, type Wall } from './sight';
import { ROLLING, STANDING, Paths, broad } from './navigation';
import { arch, bendOf, loft, progress } from './ballistics';
import { Landscape } from './landscape';
import { advanceWaves, type Wave } from './shockwave';
import { advancePulses, catches, shield, type Pulse } from './electronics';
import { abandon, advanceFlights, type Flight } from './launcher';
import {
  FLAT, STURDY, blended, advanceBurn, advanceCombat, advanceMines, advanceShots, arcOf, bared, cloaked, combatState, destroy, discovery, fire, fixed, flat, letGo, pick, plant, promote, raise, rangeOf, suppress, swims, under,
  type CombatState, type Mine,
} from './combat';

export const STEP = 1 / 30;
// What is left of the speed of a vehicle in wet rice. People walk on as usual.
const BOG = .8;
// How fast heavy mounts traverse, in radians per second. Everything in HEAVY
// comes round at half the pace it had up to version 3.0.
const SLEW: Partial<Record<Kind, number>> = {
  xtc02:6, xcb01:2.1, t90:1.9, jltv:6, bradley:1.8, abrams:.85, shilka:3, laser:3, pth152:.85, himars:.85, jammer:1.7, bunker:1.5, kilo:.4,
  mi171:1.2, apache:2.8, ac130:1.2, vuc2:2.3, gepard:2.3, lcs:1.8, burke:1.3, zumwalt:.9,
};
type Army = { cash: number; income: number; count: number; kills: number; losses: number };
export type Relay = Point & {
  guards: Actor[]; owner: Side | null;
  contender: Side | null; seconds: number; contested: boolean;
};
// A fortified post away from the enemy base. It is cleared once its troops
// and guns are gone.
export type Camp = Point & { garrison: Actor[]; cleared: boolean };
// Everything needed to rebuild the same match.
// The edition says which version of the campaign the mission belongs to.
export type Setup = { mission: number; seed: number; faction: Faction; rank: number; research: Research; edition?: number;
  // All the points for research the player has been given. The enemy gets as
  // many.
  fund?: number };
export const REPAIR_COST = .16;
export const PEACE_TIME = 6;
export const repairWait = (a: Actor, time: number) => Math.max(0,Math.ceil(a.lastHit+PEACE_TIME-time-1e-6));
// Seconds a gun stays on a target that has just gone behind something.
const HOLD = .35;
// Longer than any wreck lies about and any round is in the air.
const GONE = 30;
// How far a unit walks for a clear shot, and how many looks round the whole
// field affords in one step.
const DETOURS = [1.6,3,4.6,6.6,9,12], SEARCHES = 3;
export const sightOf = (a: Actor) => a.spec.sight*(uphill(a) ? 1.2 : 1)*(a.wooded ? WOODS : submerged(a) ? PERISCOPE : 1);
export type StopOrder = 'hold' | 'silent';
// A plain move is a rush: it stops for nobody, and whoever cannot fire on the
// move holds its fire until it has arrived. Any other order to a place is an
// attack: it takes on every enemy it meets on the way, then goes on. With a
// focus it goes for that one target and nothing else turns it aside.
export type Order = Point & { focus: Actor | null; rush: boolean; route?: Point[]; approach?: Point; center?: Point;
  // A target that has slipped out of sight, to be taken up again on sight.
  quarry?: Actor; seen?: number;
  // The top speed of a column that stays together.
  pace?: number;
  // On the way up a hill it was sent to the top of. Members of a squad pick
  // their place once they get there.
  climbs?: boolean; squad?: boolean; perched?: boolean };
export type Actor = Point & CombatState & {
  id: number; side: Side; faction: Faction; kind: Kind; spec: Profile; radius: number; box: Footprint;
  // Sent to the top of a hill by the player, to stay there.
  crest?: boolean;
  tier: number; stance: 'free' | StopOrder; assisting: boolean; guardPost: Point | null; upgrading: number; buildTime: number;
  hp: number; build: number; queue: Unit[]; production: number; rally: Point | null;
  oldX: number; oldZ: number; stepX: number; stepZ: number; yaw: number; aim: number; oldYaw: number; oldAim: number; moving: boolean;
  stride: number; kick: number; hit: number; reload: number; vision: number; repairing: boolean;
  order: Order | null; target: Actor | null; next: Point | null; navigateAt: number;
  scanAt: number; pushX: number; pushZ: number;
  dodge: number; stuck: number; detour: Point | null; detourUntil: number;
  // Ground covered in the last step, and how fast the hull is turning.
  pace: number; spin: number;
};
export type Shot = Point & {
  gun: Gun; side: Side; fromX: number; fromZ: number; fromY: number; y: number;
  toX: number; toZ: number; toY: number; arc: number; age: number; duration: number;
  damage: number; splash: number; target: Actor | null;
  source: Actor; pierce: number; bend: number;
  mode: 'aimed' | 'guided' | 'area'; speed: number; launchRange: number;
  // Which weapon of its unit fired it, counted from the main one, and what it
  // takes to burn it out of the sky. A round that comes down from above may
  // look for its target itself.
  arm: number; hull?: number; seeks?: boolean;
  // Set when something stands in the way. The round ends there.
  wall?: Wall;
  // Which barrel of that weapon it left.
  tube?: number;
  // Bearing of the tube a torpedo leaves, or of the fighter that lets go of a
  // missile, before it turns to its target.
  swing?: number;
  // Set as it is fired: the player sees all of it, through any fog. Either it is
  // his own or he can see where it comes from.
  open?: boolean;
  // A later round of a volley, aimed afresh when its turn comes.
  late?: boolean;
  // Where a homing round was at the last few steps, the latest first.
  track?: number[];
};
export type Impact = Point & {
  type: 'shot' | 'impact' | 'ground' | 'ruin' | 'built' | 'shield' | 'flare' | 'zap' | 'crush' | 'plant' | 'era' | 'smoke' | 'emp' | 'spark' | 'tag' | 'ignite' | 'alarm'; y: number; gun?: Gun; size: number; side: Side; wreck?: Actor; bearing?: number; wet?: boolean;
  // Who fired, what class of target was struck and where a beam came from.
  kind?: Kind; arm?: number; on?: number; from?: Point;
  // How far the skin of what was struck is from its middle.
  girth?: number;
  // What stopped a round short of its target.
  wall?: Wall;
  // How much of what it takes to flatten something small it does.
  force?: number;
  // The round that a muzzle flash belongs to.
  round?: Shot;
  // Fired where there is no ground to stir up.
  bare?: boolean;
  // To be seen in the grey fog as well.
  seen?: boolean;
  // Seen through any fog, see Shot. Without it only what is the player's own.
  open?: boolean;
  // Nobody's fire, and therefore only seen by those who have an eye on it.
  quiet?: boolean;
};
export const alive = (a: Actor) => a.hp > 0;
export const ready = (a: Actor) => a.hp > 0 && a.build <= 0;
// Finished and supplied with electricity.
export const running = (a: Actor) => a.hp > 0 && a.build <= 0 && !a.dark;
// High up in the air, not parked on the ground.
export const aloft = (a: Actor) => a.spec.air && !a.landed && a.lift > -3.7;
export const seenBy = (a: Actor, side: Side) => a.side === side || !!(a.vision & (1 << side));
// Whoever has just drawn blood shows where it is, wherever that may be. Nobody
// can aim at it for that: only what is in sight can be a target.
export const GIVEN = 8;
export const shownTo = (a: Actor, side: 0 | 1) => seenBy(a,side) || !!(a.vision & (GIVEN << side));
export const visible = (a: Actor) => shownTo(a,0);
// How far beyond its hull that rim goes.
export const RIM = world(.1);
function beside(a: Actor, p: Point) {
  const x = p.x-a.x, z = p.z-a.z, sin = Math.sin(a.yaw), cos = Math.cos(a.yaw);
  return Math.hypot(Math.max(0,Math.abs(x*sin+z*cos)-a.box.length),Math.max(0,Math.abs(x*cos-z*sin)-a.box.width)) < RIM;
}
// Fire in the fog. The player sees all of his own, and all that comes from
// somebody who is in sight or has just given itself away by drawing blood. Of
// everybody else's only what gets into the light is seen.
export const overt = (a: Actor) => !a.side || visible(a);
export const plain = (b: Battle, e: Impact) => (e.open ?? !e.side) || b.glimpsed(e);
// Where something on its way from one place to another first comes to light.
export function emerge(b: Battle, from: Point, to: Point): Point | null {
  const n = Math.ceil(Math.sqrt(dist2(from,to))/1.5) || 1;
  for (let i=0;i<=n;i++) {
    const p = { x:from.x+(to.x-from.x)*i/n, z:from.z+(to.z-from.z)*i/n };
    if (b.glimpsed(p)) return p;
  }
  return null;
}
// Whoever drops out of the player's sight fades away within so many seconds.
export const VANISH = .8;
export const fading = (b: Battle, a: Actor) => seenBy(a,0) ? 1 : Math.max(0,1-(b.time-a.seenAt)/VANISH);
export const showing = (b: Battle, a: Actor) => visible(a) ? 1 : Math.max(0,1-(b.time-Math.max(a.seenAt,a.betrayed[0]))/VANISH);
// Under water, where only torpedoes reach it, seen or not.
// Whether a weapon can do anything to a target, wherever that is.
export const strikes = (w: Weapon, b: Actor) => !!w.gun && !b.sealed && (w.hits[b.spec.group] || b.spec.air && !aloft(b) && w.hits[1]) && (w.gun === 'torpedo' ? afloat(b.kind) : !submerged(b));
export const canHit = (a: Actor, b: Actor) => a.kind !== 'super' && (strikes(a.spec,b) || a.spec.arms.some(w => strikes(w,b)));
// Worth going after. Machine guns on the roof only take what comes close.
const hunts = (a: Actor, b: Actor) => strikes(a.spec,b) || a.spec.arms.some(w => w.gun !== 'burst' && strikes(w,b));
export const elevation = (a: Actor) => a.landed ? .16 : altitude(a.kind) + a.lift + a.ground;
export const aimHeight = (a: Actor) => elevation(a) + a.spec.height * .56;
// Support for setting up. For the first minute supplies come in, buildings go up
// and rise a level, and troops are trained at twice the pace, on both sides.
export const SETUP = 60;
const HASTE = 2;
// A yard this close to the headquarters lets the base there go on growing.
const NEARBY = 14*CELL;
const team = (): Army => ({ cash: 580, income: HQ_INCOME[0], count: 0, kills: 0, losses: 0 });

export const upgradeOf = (a: Actor) => a.spec.upgrades?.[a.tier - 1];
// A building that is still going up takes this part of what it will take once it
// stands. `hp` always counts for the finished one, so what is left of it when the
// works are done stays the same share.
export const FRAME = .25;
export const lifeOf = (a: Actor) => a.build > 0 ? a.hp*FRAME : a.hp;
// What stands comes first, then what is going up, then what has only been
// marked out and waits for electricity.
const turn = (a: Actor) => a.build <= 0 ? 0 : a.build < a.buildTime ? 1 : 2;
// How far the works on a building have come, from 0 to 1. Null if there are none.
export function progressOf(a: Actor) {
  if (a.build > 0) return 1-a.build/a.buildTime;
  const job = a.upgrading > 0 && upgradeOf(a);
  return job ? 1-a.upgrading/job[1] : null;
}
export const requiredHQ = (a: Actor) => a.tier + (a.kind === 'airfield' || a.kind === 'shipyard' ? 2 : a.spec.hq);
// The electricity a building takes, the level it is being raised to included.
export const demandOf = (a: Actor) => drawOf(a.kind,a.tier+(a.upgrading ? 1 : 0));
export const supplyOf = (a: Actor) => !a.spec.power || !ready(a) ? 0 : a.kind === 'hq' ? a.spec.power+HQ_RESERVE[a.tier-1]-HQ_RESERVE[0] : a.spec.power;
export const productionLeft = (a: Actor) => a.queue.length
  ? Math.max(0, (SPECS[a.queue[0]].seconds - a.production) * 100 / a.spec.production) : 0;

// A homing round is reckoned in steps. Between them it flies a curve that
// leaves every place in the direction it came from, so there are no corners.
// A picture that takes longer than a step looks further back.
function glide(s: Shot, delay: number) {
  const at = s.age+delay-STEP, track = s.track ?? [];
  let end = s.age, i = 0;
  while (at < end-STEP && end > STEP && track.length > i*3+3) { end -= STEP; i++; }
  const span = Math.max(1e-6,Math.min(end,STEP)), t = clamp((at-end+span)/span,0,1);
  const node = (n: number, axis: 0 | 1 | 2) => n < 1 ? [s.toX,s.toY,s.toZ][axis] : n < 2 ? [s.fromX,s.fromY,s.fromZ][axis] : track[(n-2)*3+axis];
  const steps = [0,0,0], before = [0,0,0], start = [0,0,0], known = track.length >= i*3+3;
  let long = 0, last = 0;
  for (const axis of [0,1,2] as const) {
    start[axis] = node(i+1,axis);
    steps[axis] = node(i,axis)-start[axis];
    before[axis] = known ? start[axis]-node(i+2,axis) : steps[axis];
    long += steps[axis]**2; last += before[axis]**2;
  }
  const fit = last > 1e-9 ? Math.sqrt(long/last) : 0;
  // The curve starts along the step before and ends along this one.
  const a = t*(1-t)*(1-t), b = t*t*(3-2*t)+t*t*(t-1);
  s.x = start[0]+before[0]*fit*a+steps[0]*b;
  s.y = start[1]+before[1]*fit*a+steps[1]*b;
  s.z = start[2]+before[2]*fit*a+steps[2]*b;
}

// How old a round looks. The picture shows what happened in the last step, like
// it does for everybody else. A round is gone in the step in which it strikes,
// so its time is stretched to fit what there is to see of it: even the fastest
// one crosses the screen all the way from the barrel to the target.
export function moment(s: Shot, delay: number) {
  const age = s.age+delay-STEP;
  if (s.mode === 'guided' || age <= 0) return age;
  const first = s.age-Math.floor((s.age-1e-6)/STEP)*STEP, seen = first+(Math.ceil((s.duration-first)/STEP-1e-6)-1)*STEP;
  return seen > 1e-6 ? age*s.duration/seen : s.duration;
}

export function flight(shot: Shot, delay: number) {
  if (shot.mode === 'guided') { glide(shot,delay); return; }
  const t = progress(shot,moment(shot,delay));
  const dx = shot.toX - shot.fromX, dz = shot.toZ - shot.fromZ;
  const bend = bendOf(shot);
  if (bend) {
    const {far,from,to,up} = arch(t,bend);
    shot.x = shot.fromX+dx*far;
    shot.z = shot.fromZ+dz*far;
    shot.y = shot.fromY*from+shot.toY*to+shot.arc*up;
    return;
  }
  const turn = shot.bend ? shot.bend * 4 * t * (1 - t) / (Math.hypot(dx, dz) || 1) : 0;
  shot.x = shot.fromX + dx * t - turn * dz;
  shot.z = shot.fromZ + dz * t + turn * dx;
  // A bomb is let go and falls faster and faster.
  shot.y = shot.fromY + (shot.toY - shot.fromY) * (shot.gun === 'bomb' ? t*(.2+.8*t) : t) + loft(shot,t);
}

// Set on its way, whatever else is about. So is a hunter that has lost sight
// of the target it was sent after.
const bound = (a: Actor) => !!a.order && (a.order.rush || !!a.order.quarry && !a.side);
// How far a unit goes for a target while the place it was sent to is a flag
// or a crate somebody has to stand at, and the seconds of quiet before it
// walks back to where it was sent. Anywhere else it goes as far as it would
// for a friend. Whoever is to stay put whatever happens is told to hold.
const TETHER = world(2), QUIET = 2.5;

// How long a place out in the black can be aimed at after somebody there has
// given itself away, and how far around.
const TIP_TIME = 12, TIP_REACH = world(3);

export class Battle {
  readonly scouts = [new Recon(),new Recon()] as const;
  readonly recon = this.scouts[0];
  explored(p: Point, side: Side = 0) {
    return side !== GUARD && this.scouts[side].state(p) !== DARK;
  }
  lit(p: Point) { return this.recon.state(p) === LIT; }
  // Whoever gives itself away to the player in the fog brings a narrow rim of
  // ground to light with it. One sees what lies there, and no more than that:
  // it counts neither as scouted nor as in sight.
  private bare: Actor[] = [];
  glimpsed(p: Point) { return this.lit(p) || this.bare.some(a => beside(a,p)); }
  // Rounds and what they strike can be seen in the grey fog as well, whoever
  // fired them, but never in the black. Anything else that happens there stays
  // unseen unless it is the player's own.
  shows(p: Point, side: Side) { return this.lit(p) || !side && this.explored(p); }
  // Where somebody out in the black has given itself away lately. What is aimed
  // at a place on the map can be sent there as well.
  private tips: (Point & { side: Side; until: number })[] = [];
  tip({x,z}: Point, side: Side) {
    if (this.explored({x,z},side)) return;
    this.tips = this.tips.filter(t => t.until > this.time && (t.side !== side || dist2(t,{x,z}) > 9));
    this.tips.push({ x, z, side, until:this.time+TIP_TIME });
  }
  charted(p: Point, side: Side = 0) { return this.explored(p,side) || this.tips.some(t => t.side === side && t.until > this.time && dist2(t,p) < TIP_REACH**2); }
  // A building stays where it was seen, so one that lies in the grey fog can be
  // shelled without anybody looking at it. This is for orders of the player.
  known(a: Actor, side: Side) { return seenBy(a,side) || side === 0 && !a.spec.speed && this.recon.buildings.has(a.id); }

  readonly plan: MissionPlan;
  readonly goal: Goal;
  readonly tempo: Tempo;
  readonly field: Field;
  readonly land: Landscape;
  readonly paths: Paths;
  readonly sight: Sight;
  readonly grid: ConstructionGrid;
  private contacts = new Contacts();
  readonly armies = [team(), team()];
  // A raid has no headquarters, and some missions have no enemy base.
  readonly hqs: (Actor | null)[] = [null,null];
  readonly factions: readonly [Faction, Faction];
  readonly rankBonus: number;
  readonly relays: Relay[];
  readonly camps: Camp[];
  readonly supplies: Supplies;
  // The crates of a gathering mission, which take the place of ordinary ones.
  readonly drops: Drops | null;
  // What a mission about more than bases and flags keeps track of.
  readonly task: Task | null;
  actors: Actor[] = [];
  shots: Shot[] = [];
  mines: Mine[] = [];
  effects: Impact[] = [];
  time = 0;
  winner: Side | null = null;
  // Set at the fall of the enemy headquarters. The mission is won then, and
  // the player may stay for what is left of the base.
  secured: { time: number; medals: [boolean, boolean, boolean]; works: number } | null = null;
  alert = '';
  alertUntil = 0;
  readyMessage = '';
  readyUntil = 0;
  // Upgrades that have just been finished. Other messages never replace them.
  news: { id: number; text: string; until: number }[] = [];
  readonly attacked = new Set<Actor>();
  // Seconds in control, crates of the mission taken or units evacuated.
  score: [number, number] = [0,0];
  // What the stars of the mission ask for, and which of them are settled.
  tally = blankTally();
  settled: number[] | null = null;
  // The enemy superweapon in a hunt.
  prize: Actor | null = null;
  private spotters: Actor[] = [];
  serial = 0;
  tick = 0;
  readonly ai: ReturnType<typeof difficulty>;
  readonly enemy: Enemy;
  tech: Research[];
  captured = false;
  globalRally: Point | null = null;
  // The rounds the player's troops are on.
  tours: Tour[] = [];

  constructor(readonly setup: Setup, saved?: Frozen) {
    const plan = this.plan = missionOf(setup);
    this.goal = plan.goal;
    this.tempo = (setup.edition ?? 1) > 4 ? tempoOf(plan,setup.edition!,setup.faction === 'kc' ? 'ld' : 'kc') : CALM;
    this.field = fieldOf(plan,setup.edition ?? 1);
    this.land = new Landscape(this.field,setup.seed);
    this.paths = new Paths(this.land);
    this.sight = new Sight(this.land);
    this.grid = new ConstructionGrid(this.land);
    this.relays = this.field.sites.map(p => ({ ...p, guards: [], owner: null, contender: null, seconds: 0, contested: false }));
    this.camps = this.field.camps.map(p => ({ ...p, garrison: [], cleared: false }));
    this.drops = plan.goal.type === 'supply' && plan.goal.cargo ? new Drops(this,plan.goal.cargo) : null;
    this.supplies = new Supplies(this,!this.drops);
    this.factions = [setup.faction, setup.faction === 'kc' ? 'ld' : 'kc'];
    this.rankBonus = setup.rank * 3;
    this.ai = difficulty(gradeOf(plan.index));
    const {sea} = this.field, works = BUILDINGS.filter(k => (sea || !seaborne(k)) && (!plan.loose || SPECS[k].gun && k !== 'super'));
    this.tech = [setup.research, spread([...ROSTER[this.factions[1]].filter(k => sea || !isShip(k)),...works],setup.fund ?? 8,setup.rank)];
    this.enemy = new Enemy(this);
    this.task = told(plan.goal) ? new Task(this,plan.goal) : null;
    if (saved) thaw(this,saved);
    else deploy(this);
    this.reshape();
    while (this.redraw) this.survey();
    this.grid.mend(Infinity);
    this.obstacles();
    this.updateVision();
    if (!saved?.whole) this.updateIncome();
  }

  // How much of that minute is left, and how fast work goes at this moment. The
  // clocks of buildings and units show the work itself, so they run twice as
  // fast until the minute is over and at their usual pace from then on.
  get support() { return Math.max(0,SETUP-this.time); }
  get haste() { return this.time <= SETUP+STEP/2 ? HASTE : 1; }
  // What the clock would show without the support: how far a base has come.
  get stage() { return this.time+Math.min(this.time,SETUP)*(HASTE-1); }

  buildTime(side: Side, kind: Kind) {
    const yards = this.actors.filter(a => a.side === side && a.kind === 'yard' && running(a)).length;
    return SPECS[kind].seconds * (1 - .15 * Math.min(3, yards));
  }

  // The player brings lobby research. The enemy has been given just as many
  // points, and has spent all of them on what it can field here.
  levels(side: 0 | 1, kind: Kind) { return this.tech[side][kind]; }

  spawn(kind: Kind, side: Side, x: number, z: number, building = false) {
    const faction = side === GUARD ? SPECS[kind].faction! : this.factions[side];
    const spec = profile(kind, side === GUARD ? undefined : this.levels(side,kind), faction);
    const yaw = kind === 'shipyard' ? this.field.seaward(x,z) : (side === GUARD ? -1 : this.field.facing(side)) * Math.PI / 2;
    const buildTime = building ? this.buildTime(side, kind) : 0;
    const actor: Actor = {
      box: footprint(kind,spec.radius), ...combatState(kind, spec), faction, buildTime, upgrading: 0,
      id: ++this.serial, side, kind, spec, x, z, oldX: x, oldZ: z, stepX:0, stepZ:0, radius: spec.radius,
      tier: 1, stance: 'free', assisting: false, guardPost: null, hp: spec.hp, build: buildTime,
      yaw, aim: yaw, oldYaw: yaw, oldAim: yaw, stride: 0, moving: false, kick: 0, hit: 0, reload: 0, vision: 0, repairing: false,
      rally: !side && spec.production ? this.globalRally : null, queue: [], production: 0, target: null, order: null, next: null,
      navigateAt: 0, scanAt: 0, pushX: 0, pushZ: 0, dodge: 0, stuck: 0, detour: null, detourUntil: 0, pace: 0, spin: 0,
    };
    actor.ground = actor.oldGround = this.field.height(x,z);
    this.actors.push(actor);
    if (side !== GUARD) this.armies[side].count += spec.qs;
    return actor;
  }

  // A kind without any research.
  standard(kind: Kind) { return SPECS[kind]; }

  obstacles() {
    for (const a of this.actors) if (a.spec.size && alive(a)) this.land.clear(a,a.radius+1);
    this.contacts.rebuild(this.actors,this.paths);
    this.sight.rebuild(this.actors.filter(a => a.spec.size && alive(a)));
    this.grid.rebuild(this.actors);
  }

  // Trees, rocks, ruins or hills have come down, or a tree has grown back.
  // The maps everybody finds their way by are drawn up again.
  private redraw: Iterator<void> | null = null;
  private reshape() {
    const {land} = this;
    if (land.torn && !this.redraw) {
      this.redraw = this.chart();
      land.torn = false;
    }
    if (!land.spots.length) return false;
    for (const spot of land.spots) this.grid.reform(spot);
    land.spots = [];
    return true;
  }
  private *chart() {
    yield* this.paths.reform();
    yield;
    yield* this.sight.reform();
  }
  // One part of that work. Tells when all of it is done.
  private survey() {
    if (!this.redraw?.next().done) return false;
    this.redraw = null;
    return true;
  }

  // A superweapon has gone off. Hills it hits collapse under whoever is on them.
  // The wall of air it sends out does the rest.
  waves: Wave[] = [];
  // Electromagnetic waves on their way.
  pulses: Pulse[] = [];
  // Ballistic missiles in the air.
  flights: Flight[] = [];
  devastate({x,z,side,source,damage}: Shot, radius: number) {
    const p = { x, z, radius }, slid = this.land.blast(p,this.time);
    this.land.gale(p,this.time);
    this.waves.push({ ...p, at:this.time, side, source, damage, reach:0, passed:[] });
    if (!slid.length) return;
    for (const a of this.actors) {
      if (a.spec.air || !slid.some(m => dist2(m,a) < (m.reach+2)**2)) continue;
      a.ground = a.oldGround = this.field.height(a.x,a.z);
      a.crest = false;
      a.quest = null;
      if (a.order) { a.order.climbs = a.order.perched = undefined; a.navigateAt = 0; }
    }
  }

  notify(message: string, duration = 2.4) {
    this.alert = message;
    this.alertUntil = this.time + duration;
  }

  private announce(text: string) {
    this.news = [...this.news.filter(n => n.until > this.time).slice(-2),{ id:this.tick*4+this.news.length, text, until:this.time+5 }];
  }

  cap(side: Side) { return HQ_CAP[(this.hqs[side]?.tier ?? 1) - 1] + this.rankBonus + (side ? this.enemy.drafts*4 : 0); }

  count(side: Side, kind: Kind) {
    let total = 0;
    for (const a of this.actors) if (a.side === side && kind === a.kind && alive(a)) total++;
    return total;
  }

  reserved(side: Side) {
    let total = this.armies[side].count;
    for (const a of this.actors) if (a.side === side) for (const k of a.queue) total += SPECS[k].qs;
    return total+this.magazine(side);
  }

  // The part of the army that a superweapon ties up, from the order until the
  // shot has gone off or its building is lost.
  // What the buildings of an army take from its power stations, and what those
  // supply. Those under construction have their share set aside already.
  readonly energy: [{ used: number; max: number }, { used: number; max: number }] = [{ used:0, max:0 },{ used:0, max:0 }];
  // What an army gets on top because its match was begun when buildings took
  // half as much, so that nothing goes dark when it is opened again.
  grant: [number, number] = [0,0];
  // Not enough to go round: whatever was built last goes dark first, until the
  // rest can be supplied. An army without headquarters needs none. Sites go
  // before anything that works, so one that is put up without electricity just
  // waits for it and begins by itself.
  private energize() {
    for (const side of [0,1] as const) {
      const grid = this.energy[side], own = this.actors.filter(a => a.side === side && a.spec.size && alive(a));
      const wired = this.hqs[side] ? own.filter(a => !a.guardPost && a !== this.prize && demandOf(a)) : [];
      grid.max = own.reduce((n,a) => n+supplyOf(a),this.grant[side]);
      grid.used = wired.reduce((n,a) => n+demandOf(a),0);
      let over = grid.used-grid.max, fell = 0;
      const lost = new Set<Actor>();
      if (over > 0) for (const a of wired.sort((u,v) => turn(v)-turn(u) || v.id-u.id)) { if (over <= 0) break; lost.add(a); over -= demandOf(a); }
      // What is left over once a large site waits is enough for a small one.
      if (over < 0 && [...lost].every(a => a.build > 0)) for (const a of [...lost].reverse()) if (demandOf(a) <= -over) { lost.delete(a); over += demandOf(a); }
      for (const a of own) {
        const dark = lost.has(a);
        if (dark === a.dark) continue;
        a.dark = dark;
        if (!dark) {
          if (!side && turn(a) > 1) this.notify('Đủ điện • Bắt đầu xây ' + a.spec.name);
          continue;
        }
        if (turn(a) < 2) fell++;
        a.target = a.mark = a.prey = a.menace = a.lost = a.burst = a.ray = null;
        a.locked = 0;
        for (const kit of a.kits) kit.target = null;
      }
      if (fell && !side) this.notify('Thiếu điện • ' + [...lost].filter(a => turn(a) < 2).length + ' công trình ngừng hoạt động',4);
    }
  }
  // What a building still lacks to be put up, or raised by one level.
  lacks(side: 0 | 1, more: number) {
    const {used,max} = this.energy[side];
    return Math.max(0,used+more-max);
  }

  magazine(side: Side) {
    let total = 0;
    for (const a of this.actors) if (a.side === side && a.armed && !a.guardPost && alive(a)) total += WARHEAD.qs;
    return total;
  }

  armError(a: Actor) {
    if (a.kind !== 'super' || !ready(a)) return 'Chưa sẵn sàng';
    if (a.dark) return 'Thiếu điện';
    if (a.armed) return 'Đã đăng ký';
    if (this.reserved(a.side) + WARHEAD.qs > this.cap(a.side)) return 'Không đủ quân số';
    if (this.armies[a.side].cash < WARHEAD.cost) return 'Thiếu tiếp tế';
    return '';
  }

  // Order a shot for a superweapon. It is loaded over the next minutes.
  arm(a: Actor) {
    const error = this.armError(a);
    if (error) return error;
    this.armies[a.side].cash -= WARHEAD.cost;
    a.armed = true;
    a.cooldown = a.spec.cycle;
    return '';
  }

  // Take the order back while it is still being loaded: all it cost returns,
  // and with it the part of the army it tied up. Once the shot is ready there
  // is no way back.
  loading(a: Actor) { return a.armed && !a.cast && a.cooldown > 0 && a !== this.prize; }
  unload(a: Actor) {
    if (!this.loading(a)) return false;
    this.armies[a.side].cash += WARHEAD.cost;
    a.armed = false;
    a.cooldown = 0;
    return true;
  }

  blueprint(kind: Base) {
    return profile(kind,this.tech[0][kind],this.factions[0]);
  }

  buildError(side: Side, kind: Base) {
    const spec = SPECS[kind];
    if ((this.hqs[side]?.tier ?? 0) < spec.hq) return 'Cần HQ ' + spec.hq;
    if (seaborne(kind) && !this.field.sea) return 'Bản đồ này không có biển';
    if (spec.qs && this.reserved(side) + spec.qs > this.cap(side)) return 'Cần ' + spec.qs + ' QS trống';
    if (this.count(side, kind) >= limitOf(kind,this.hqs[side]?.tier ?? 1)) return 'Đã đủ số lượng';
    if (this.armies[side].cash < spec.cost) return 'Thiếu tiếp tế';
    return '';
  }

  siteError(side: Side, kind: Base, p: Point) {
    const error = this.buildError(side,kind);
    if (error) return error;
    const blocked = this.grid.footprintError(side,kind,p);
    // Dragging the preview through uncharted territory must not report
    // whether a base, river or forest is underneath the pointer.
    if (blocked && !this.explored(p,side)) return 'Không thể xây tại đây';
    // Filled up to the last plot, the base could never grow again. A yard on a
    // far shore that came with the mission does nothing for the headquarters.
    const hq = this.hqs[side];
    if (!blocked && hq && kind !== 'yard' && !this.actors.some(a => a.kind === 'yard' && a.side === side && alive(a) && dist2(a,hq) < NEARBY**2) && this.grid.roomForYard(hq) && !this.grid.roomForYard(hq,kind,p)) return 'Chừa chỗ cho Xưởng Xây Dựng';
    // One that nobody has found yet must not be given away either.
    if (!blocked && this.supplies.list.some(c => c.known >> side & 1 && dist2(c,p) < (SPECS[kind].radius+1.4)**2)) return 'Vướng hòm tiếp tế';
    return blocked;
  }

  build(side: Side, kind: Base, point: Point) {
    const p = snapBuilding(kind, point);
    const error = this.siteError(side, kind, p);
    if (error) return error;
    this.armies[side].cash -= SPECS[kind].cost;
    this.spawn(kind, side, p.x, p.z, true);
    this.energize();
    this.obstacles();
    return '';
  }

  setRally(point: Point, source?: Actor) {
    const dest = this.field.sea ? { x:point.x, z:point.z } : this.paths.of(ROSTER[this.factions[0]][0]).snap(point);
    if (source) source.rally = dest;
    else {
      this.globalRally = dest;
      for (const a of this.actors) if (!a.side && a.spec.production) a.rally = dest;
    }
  }

  capacity(side: Side) {
    return this.actors.reduce((n,a) => n+(a.side === side && a.kind === 'airfield' && ready(a) ? baysOf(a.tier) : 0),0);
  }

  fighters(side: Side) {
    let n = 0;
    for (const a of this.actors) if (a.side === side && alive(a)) {
      if (a.spec.group === 4) n++;
      for (const k of a.queue) if (SPECS[k].group === 4) n++;
    }
    return n;
  }

  // A live unit or a reservation at any factory consumes the same slot.
  // Queue cancellation and destroyed factories release it automatically.
  unitLimit(side: Side, kind: Unit) {
    const limit = SPECS[kind].limit;
    if (!limit) return '';
    const rival = this.rival(side,kind);
    if (rival) return 'Đã chọn ' + SPECS[rival].short;
    let active = 0, queued = 0;
    for (const a of this.actors) if (a.side === side && alive(a)) {
      if (a.kind === kind) active++;
      for (const k of a.queue) if (k === kind) queued++;
    }
    if (active >= limit) return 'Đã có ' + active + '/' + limit;
    return active + queued >= limit ? 'Đã xếp hàng' : '';
  }

  // An army has either a helper or a launcher, whichever it ordered first, for
  // as long as that one is alive or on order.
  rival(side: Side, kind: Unit) {
    const other = rivalOf(kind);
    return other && this.actors.some(a => a.side === side && alive(a) && (a.kind === other || a.queue.includes(other))) ? other : undefined;
  }

  trainError(side: Side, kind: Unit, a?: Actor) {
    const spec = SPECS[kind];
    if (spec.faction !== this.factions[side]) return 'Khác phe';
    const limit = this.unitLimit(side,kind);
    if (limit) return limit;
    if (spec.hq > (this.hqs[side]?.tier ?? 0)) return 'Cần HQ ' + spec.hq;
    if (!a || a.side !== side || a.kind !== spec.producer || !ready(a) || a.tier < spec.tier)
      return 'Cần ' + SPECS[spec.producer!].name + ' ' + spec.tier;
    if (a.dark) return 'Thiếu điện';
    if (spec.group === 4 && this.fighters(side) >= this.capacity(side)) return 'Hết chỗ đỗ tiêm kích';
    if (this.reserved(side) + spec.qs > this.cap(side)) return 'Không đủ quân số';
    if (this.armies[side].cash < spec.cost) return 'Thiếu tiếp tế';
    return '';
  }

  train(a: Actor, kind: Unit) {
    const error = this.trainError(a.side, kind, a);
    if (error) return error;
    this.armies[a.side].cash -= SPECS[kind].cost;
    a.queue.push(kind);
    return '';
  }

  cancel(a: Actor, index = a.queue.length-1) {
    const [k] = a.queue.splice(index,1);
    if (!k) return;
    this.armies[a.side].cash += SPECS[k].cost;
    if (!index) a.production = 0;
  }

  // Half of the price of a building and its upgrades, scaled by its health.
  salvage(a: Actor) {
    let paid = a.spec.cost;
    for (let i = 0; i < a.tier-1; i++) paid += a.spec.upgrades?.[i]?.[0] ?? 0;
    return Math.round(paid * .5 * clamp(a.hp/a.spec.hp,0,1));
  }

  demolish(a: Actor) {
    if (a.side || a.spec.speed || a.kind === 'hq' || !alive(a) || this.task?.marks.includes(a)) return 'Không thể phá dỡ';
    const refund = this.salvage(a);
    while (a.queue.length) this.cancel(a);
    this.unload(a);
    this.armies[0].cash += refund;
    destroy(this,a);
    // Taken down in good order, the plot is clear at once.
    this.grid.wreck(a,0);
    this.armies[0].losses--;
    this.tally.ruins--;
    this.clearAway();
    this.energize();
    this.obstacles();
    this.updateVision();
    return '';
  }

  repair(a: Actor) {
    if (!ready(a) || a.spec.speed || a.repairing || a.hp >= a.spec.hp) return 'Không thể sửa chữa';
    if (repairWait(a,this.time)) return 'Đợi 6 giây sau khi trúng đạn';
    if (this.armies[a.side].cash < REPAIR_COST) return 'Thiếu tiếp tế';
    a.repairing = true;
    return '';
  }

  // The dead leave the field at once, and memory a while later.
  private fallen: { a: Actor; at: number }[] = [];
  private clearAway() {
    for (const a of this.actors) if (!alive(a)) for (const u of [a,...a.cargo]) { letGo(u,false); this.fallen.push({ a:u, at:this.time }); }
    this.actors = this.actors.filter(alive);
  }
  private forget() {
    const {fallen} = this;
    let n = 0;
    while (n < fallen.length && this.time-fallen[n].at > GONE) letGo(fallen[n++].a,true);
    if (n) fallen.splice(0,n);
  }

  private recover(a: Actor) {
    if (a.landed) return;
    if (a.hp >= a.spec.hp) { a.repairing = false; return; }
    if (a.repairing) {
      const team = this.armies[a.side];
      const hp = Math.min(a.spec.hp-a.hp, a.spec.hp*.15*STEP, team.cash/REPAIR_COST);
      team.cash = Math.max(0,team.cash-hp*REPAIR_COST);
      a.hp += hp;
      if (a.hp >= a.spec.hp || team.cash < 1e-6) a.repairing = false;
    } else if (this.time-Math.max(a.lastFire,a.lastHit,a.lastDamage) >= PEACE_TIME-1e-6 && !a.cast) {
      a.hp = Math.min(a.spec.hp,a.hp+a.spec.hp*.01*STEP);
    }
  }

  upgradeError(a: Actor) {
    const job = upgradeOf(a);
    if (!ready(a) || !job || a.upgrading) return 'Không thể nâng cấp';
    if (a.kind !== 'hq' && (this.hqs[a.side]?.tier ?? 0) < requiredHQ(a)) return 'Cần HQ ' + requiredHQ(a);
    if (a.dark || a.side !== GUARD && this.lacks(a.side,drawOf(a.kind,a.tier+1)-drawOf(a.kind,a.tier))) return 'Thiếu điện';
    if (this.armies[a.side].cash < job[0]) return 'Thiếu tiếp tế';
    return '';
  }

  upgrade(a: Actor) {
    const error = this.upgradeError(a);
    if (error) return error;
    const job = upgradeOf(a)!;
    this.armies[a.side].cash -= job[0];
    a.upgrading = job[1];
    this.energize();
    return '';
  }

  private disarm(a: Actor) {
    if (a.cast) { a.cast = null; a.cooldown = 0; }
    abandon(a);
    a.target = a.next = a.detour = null;
    a.assisting = false;
    a.locked = a.salvoEnd = a.kick = 0;
  }

  ceasefire(units: Actor[], enable: boolean) {
    for (const a of units) {
      if (a.side || !a.spec.speed || (enable && !canCease(a))) continue;
      a.noFire = enable;
      a.scanAt = 0;
      if (!enable) continue;
      if (a.order?.focus) a.order = null;
      this.disarm(a);
    }
    if (enable) this.shots = this.shots.filter(s => s.age > 0 || !s.source.noFire);
  }

  halt(units: Actor[], stance: StopOrder) {
    for (const a of units) {
      if (a.side || !a.spec.speed || !alive(a) || a.spec.group === 4 || hooked(a)) continue;
      a.stance = stance;
      a.duty = null;
      a.detour = a.order = a.next = a.anchor = a.prey = null;
      a.digs = [];
      a.digging = 0;
      a.assisting = a.moving = false;
      a.oldX = a.x; a.oldZ = a.z;
      a.pushX = a.pushZ = a.stepX = a.stepZ = 0;
      a.scanAt = a.navigateAt = a.passUntil = 0;
      a.board = null;
      if (stance === 'silent' || !a.target || dist2(a,a.target) > (rangeOf(a,a.target)+a.target.radius)**2) {
        a.target = null;
        a.locked = 0;
      }
      if (stance === 'silent') this.disarm(a);
    }
    // A queued rocket can still be stopped. A projectile in flight cannot.
    if (stance === 'silent') this.shots = this.shots.filter(s => s.age > 0 || s.source.stance !== 'silent');
  }

  // Calls off a stop order. They fight and follow again as they see fit, from
  // where they are now.
  release(units: Actor[]) {
    for (const a of units) if (!a.side && a.spec.speed && alive(a) && a.stance !== 'free') {
      a.stance = 'free';
      a.scanAt = a.navigateAt = 0;
    }
  }

  command(units: Actor[], p: Point, focus: Actor | null = null, rush = false) {
    units = units.filter(a => a.side !== GUARD && a.spec.speed && canCommand(a) && !(focus && a.noFire));
    if (!units.length) return;
    // A formation shares the long route. Individual destinations become
    // relevant only near arrival, avoiding a full flood per soldier.
    const shared = units.length > 5;
    // A relocation or a new focus cancels only the unlaunched part of
    // a volley. Never emit rockets from the old launch position.
    for (const a of units) if (a.salvoEnd > this.time && !a.spec.mobile && (!focus || focus !== a.target)) {
      this.shots = this.shots.filter(s => s.age > 0 || s.source !== a);
      a.salvoEnd = 0;
    }
    const destinations = formation(units,p,this.paths,this.actors);
    this.drops?.around(destinations);
    this.supplies.around(destinations);
    for (const a of units) {
      const point = destinations.get(a)!;
      a.detour = a.board = a.duty = null;
      a.digs = [];
      a.stuck = a.dodge = a.passUntil = a.digging = a.waitUntil = a.waits = 0;
      if (a.spec.group === 4) { a.patrol = { x:p.x, z:p.z }; divert(a); }
      else a.patrol = null;
      if (!a.side && a.cast && a.stance === 'hold') {
        a.cast = null;
        a.cooldown = 0;
      }
      abandon(a);
      a.stance = 'free';
      a.crest = !focus && !a.side && !a.spec.air && this.paths.aloft(point);
      a.assisting = false;
      a.anchor = a.prey = null;
      a.order = { x:point.x, z:point.z, focus: focus && canHit(a, focus) ? focus : null, rush,
        approach: shared ? this.paths.of(a.kind).snap(p,a) : undefined,
        center: focus ? undefined : { x:p.x, z:p.z }, squad: units.length > 1 || undefined };
      // Discard the previous path and aiming setup when switching orders.
      // Repeating the same attack must not restart artillery deployment.
      a.next = null;
      if (!focus || a.target !== focus) {
        a.target = null;
        a.locked = 0;
      }
      a.navigateAt = a.scanAt = 0;
    }
  }

  // Whoever of a group still has a charge to spare takes it to a place, or to
  // the hostile vehicle or building that stands there. Set against a boulder it
  // goes off by itself and opens the way.
  charge(units: Actor[], point: Point, on: Actor | null = null) {
    const crew = units.filter(a => CHARGES[a.kind] && !a.side && alive(a) && !hooked(a)), rock = on ? null : this.land.boulder(point);
    const spare = crew.filter(u => u.mines > u.digs.length && (on || rock ? !CHARGES[u.kind]!.wet : CHARGES[u.kind]!.waits));
    if (!spare.length) return crew.some(u => u.mines > u.digs.length) ? on ? 'Thủy lôi chỉ thả xuống nước' : 'Chọn xe, công trình địch hoặc tảng đá' : 'Đã hết, đang nạp thêm';
    if (on && (!on.spec.size && on.spec.group !== 1 && on.spec.group !== 2 || on.sealed)) return 'Chỉ gài được lên xe và công trình';
    if (rock) {
      const a = spare.map(u => [u,this.beside(u,rock)] as const).filter(([,p]) => p).sort(([u],[v]) => dist2(u,rock)-dist2(v,rock))[0];
      if (!a) return 'Không tới được chỗ này';
      if (this.mines.some(m => m.rock && !m.side && !m.blown && dist2(m,rock) < (rock.radius+2)**2) || this.actors.some(u => !u.side && u.digs.some(q => q.rock && dist2(q,rock) < (rock.radius+2)**2))) return 'Đã có ở đây';
      this.assign(a[0],a[1]!);
      return '';
    }
    const p = { x:point.x, z:point.z }, close = (q: Point) => dist2(p,q) < world(.6)**2;
    const a = spare.filter(u => on || CHARGES[u.kind]!.wet === this.field.afloat(p.x,p.z) && this.paths.of(u.kind).open(p.x,p.z) && this.paths.of(u.kind).linked(p,u))
      .sort((u,v) => dist2(u,p)-dist2(v,p))[0];
    if (!a) return 'Không đặt được tại đây';
    if (!on && (this.mines.some(m => !m.side && !m.blown && close(m)) || this.actors.some(u => !u.side && u.digs.some(close)))) return 'Đã có ở đây';
    this.assign(a,on ? { ...p, on } : p);
    return '';
  }
  // Where somebody puts a charge against a boulder: on his side of it.
  beside(a: Actor, rock: Patch): (Point & { rock: true }) | null {
    const ground = this.paths.of(a.kind), turn = heading(rock,a);
    for (const off of [0,.6,-.6,1.2,-1.2,1.9,-1.9,Math.PI]) for (const gap of [1.3,2.2]) {
      const p = { x:rock.x+Math.sin(turn+off)*(rock.radius+gap), z:rock.z+Math.cos(turn+off)*(rock.radius+gap) };
      if (ground.open(p.x,p.z) && ground.linked(p,a)) return { ...p, rock:true };
    }
    return null;
  }
  assign(a: Actor, p: Point & { on?: Actor; rock?: true }) {
    if (!a.digs.length) {
      a.order = a.next = a.detour = a.target = a.board = a.duty = null;
      a.stance = 'free';
      a.assisting = false;
      a.locked = a.digging = a.stuck = 0;
    }
    a.digs.push(p);
  }

  private dig(a: Actor) {
    const p = a.digs[0], {on} = p, work = CHARGES[a.kind]!;
    a.target = null;
    a.locked = 0;
    // Whatever drives out of sight is looked for where it was last seen.
    const seen = !on || !!on.spec.size || seenBy(on,a.side), reach = on ? on.radius*(on.spec.size ? 1.25 : 1)+a.radius : 0;
    if (on && (!alive(on) || !seen && dist2(a,p) < (reach+world(1))**2) || !a.mines) { a.digs.shift(); a.digging = 0; a.order = a.next = null; return; }
    if (on && seen) { p.x = on.x; p.z = on.z; }
    const d = dist2(a,p);
    // Settle for a spot beside the mark when someone else stands on it.
    if (d > (reach+(a.digging ? 1.9 : a.stuck > .3 ? 1.6 : on ? 1.1 : work.wet ? 1.4 : .6))**2) {
      a.digging = 0;
      if (on && seen) { a.order = null; this.walk(a,on); }
      else {
        if (!a.order || a.order.x !== p.x || a.order.z !== p.z) {
          a.order = { x:p.x, z:p.z, focus: null, rush: true };
          a.next = a.detour = null;
          a.navigateAt = 0;
        }
        this.walk(a,null);
      }
      this.track(a,a.yaw);
      return;
    }
    a.order = a.next = a.detour = null;
    this.pose(a,true);
    if (on) this.track(a,heading(a,on));
    a.digging += STEP;
    if (a.digging < work.seconds) return;
    a.digging = 0;
    a.digs.shift();
    // Stuck to the side of a building, in front of whoever has put it there.
    const far = on?.spec.size ? on.radius*.96 : 0, turn = on ? heading(on,a) : 0;
    plant(this,a,on ? { x:on.x+Math.sin(turn)*far, z:on.z+Math.cos(turn)*far, on } : p);
    if (!a.side) this.updateVision();
    // Nobody waits next to a burning fuse.
    if (!a.digs.length && (on || p.rock || !work.waits)) this.scatter(a,p);
  }
  private scatter(a: Actor, p: Point) {
    const turn = heading(p,a), far = CHARGES[a.kind]!.radius+world(.6);
    this.command([a],this.paths.of(a.kind).snap({ x:clamp(p.x+Math.sin(turn)*far,3-X,X-3), z:clamp(p.z+Math.cos(turn)*far,3-Z,Z-3) },a),null,true);
  }

  // The enemy uses its charges on whatever comes close enough, and leaves
  // mines in the water where it meets a fleet.
  private sabotage(a: Actor, target: Actor | null) {
    const work = CHARGES[a.kind];
    if (!work || !a.mines || a.stance !== 'free' || !target || target.sealed || (this.tick+a.id)%15 || a.wading) return false;
    if (work.wet) {
      if (!isShip(target.kind) || dist2(a,target) > world(6)**2 || this.mines.some(m => m.side === a.side && !m.blown && dist2(m,a) < world(1.5)**2)) return false;
      plant(this,a,{ x:a.x, z:a.z });
      return false;
    }
    if (!target.spec.size && target.spec.group !== 1 && target.spec.group !== 2 || target.hp < 500 ||
      dist2(a,target) > (world(3)+target.radius)**2 || this.mines.some(m => m.on === target && !m.blown)) return false;
    this.assign(a,{ x:target.x, z:target.z, on:target });
    return true;
  }

  // The nearest three men come to a transport helicopter, or whoever is on
  // board gets off where it is now.
  ferry(a: Actor) {
    if (a.kind !== 'mi171' || !ready(a)) return '';
    // One lift at a time: the ropes are still out.
    if (this.actors.some(u => u.rope?.ship === a)) return 'Dây đang thả';
    if (a.cargo.length) {
      const ashore = !this.field.afloat(a.x,a.z);
      let left = 0;
      for (const u of [...a.cargo]) {
        const p = (ashore || u.spec.swim) && this.vacancy(u.kind as Unit,a,0,1);
        if (!p) { left++; continue; }
        a.cargo.splice(a.cargo.indexOf(u),1);
        dangle(this,u,a,p,false);
        this.actors.push(u);
      }
      if (a.order) a.next = null;
      this.updateVision();
      return left ? 'Không có chỗ thả quân ở đây' : '';
    }
    const called = this.actors.filter(u => u.board === a);
    if (called.length) { for (const u of called) u.board = null; return ''; }
    const near = this.actors.filter(u => u.side === a.side && u.spec.group === 0 && u.spec.gun && alive(u) && !u.board && !hooked(u) && dist2(u,a) < world(9)**2)
      .sort((u,v) => dist2(u,a)-dist2(v,a)).slice(0,3);
    if (!near.length) return 'Không có lính trong 9 ô';
    this.halt([a],'hold');
    a.stance = 'free';
    for (const u of near) {
      u.order = u.next = u.detour = u.target = u.anchor = u.duty = null;
      u.digs = [];
      u.stance = 'free';
      u.board = a;
      u.navigateAt = 0;
    }
    return '';
  }
  private embark(u: Actor, a: Actor) {
    if (!alive(a) || a.cargo.length >= 3 || dist2(u,a) > world(14)**2) { u.board = null; return; }
    if (dist2(u,a) > 2.1**2) { this.walk(u,a); this.track(u,u.yaw); return; }
    u.board = u.target = u.mark = u.menace = null;
    dangle(this,u,a,{ x:u.x, z:u.z },true);
  }

  // Round a target, or the place where it is waiting, with that on the left.
  private circle(a: Actor, foe: Actor | null) {
    const mid = foe ?? (a.patrol ??= { x:a.x, z:a.z }), r = foe ? a.spec.range*.62 : world(2.6);
    if (foe) a.patrol = null;
    const out = heading(mid,a), d = Math.sqrt(dist2(a,mid));
    // Ahead on the circle, and in or out towards it.
    const turn = d < .5 ? a.yaw : out+clamp(6/r,.2,.9), far = r+(d-r)*.35;
    this.fly(a,{ x:clamp(mid.x+Math.sin(turn)*far,2-X,X-2), z:clamp(mid.z+Math.cos(turn)*far,2-Z,Z-2) });
  }
  private fly(a: Actor, p: Point) {
    const turn = heading(a,p), speed = a.spec.speed*.8*STEP;
    a.next = null;
    a.pushX = Math.sin(turn)*speed;
    a.pushZ = Math.cos(turn)*speed;
    a.moving = true;
  }
  // Is there a unit on the bench right now? An upgrade takes the whole
  // workshop, and a new fighter waits for a free bay.
  working(a: Actor) {
    const k = a.queue[0];
    return !!k && !a.build && !a.upgrading && !a.dark && !(SPECS[k].group === 4 && this.count(a.side,k) >= this.capacity(a.side));
  }

  private produce(a: Actor) {
    const k = a.queue[0];
    if (!this.working(a) || (a.production += STEP * this.haste * a.spec.production / 100 * (a.side ? this.enemy.drive : 1)) < SPECS[k].seconds) return;
    if (SPECS[k].group === 4) {
      const slot = reserveBay(this,a.side,a);
      if (!slot) return;
      const jet = this.spawn(k,a.side,a.x,a.z);
      rollOut(this,jet,a,slot.runway,slot.bay);
      a.queue.shift();
      a.production = 0;
      if (!a.side) this.notify(jet.spec.short + ' đang lăn bánh ra đường băng');
      return;
    }
    const face = this.field.facing(a.side ? 1 : 0);
    // Distribute exits around each factory and prefer the front of the base.
    const home = this.field.homes[a.side ? 1 : 0];
    const goal = a.rally ?? (a.kind === 'shipyard' ? { x:a.x+Math.sin(a.yaw)*14, z:a.z+Math.cos(a.yaw)*14 } : { x:home.x+face*26, z:home.z });
    const p = this.vacancy(k,a,a.radius,face,goal);
    if (!p) return;
    const unit = this.spawn(k, a.side, p.x, p.z);
    a.queue.shift();
    a.production = 0;
    if (a.kind === 'shipyard') unit.yaw = unit.oldYaw = unit.aim = unit.oldAim = a.yaw;
    if (a.rally) this.command([unit], a.rally);
    else if (a.kind === 'shipyard') this.command([unit],goal);
    else this.command([unit], { x: goal.x, z: goal.z + (unit.id % 9 - 4) * 1.85 });
    if (a.side === 0) this.notify(SPECS[k].short + ' đã sẵn sàng', 1.5);
  }

  // Nearest free ground around a point for a new unit.
  // With a goal the place has to lie on a way out to it, wide enough for the
  // hull, and rather on the side that faces it. A gap between two buildings
  // that leads nowhere is no use to anybody.
  vacancy(kind: Mover, from: Point, clear = 0, face = 1, goal: Point | null = null) {
    const box = footprint(kind,SPECS[kind].radius), ground = this.paths.of(kind), {air} = SPECS[kind];
    box.sin = face;
    box.cos = 0;
    const front = goal && dist2(goal,from) > 9 ? heading(from,goal) : Math.atan2(face,0);
    const way = goal && !air ? ground.reach(goal,from) : null;
    for (let ring = 0; ring < (goal ? 12 : 6); ring++) {
      const rad = clear + Math.max(1.85,box.bound) + ring * 1.7;
      for (let i = 0; i < 16; i++) {
        // Front first, then to either side by turns.
        const theta = front + (i%2 ? 1 : -1)*Math.ceil(i/2)*Math.PI/8;
        const p = { x: from.x + rad * Math.sin(theta), z: from.z + rad * Math.cos(theta) };
        if (Math.abs(p.x) > X - 1.5 || Math.abs(p.z) > Z - 1.5 || !(ground.open(p.x, p.z) || air && this.field.afloat(p.x, p.z)) ||
            way && !way(p) || !this.contacts.vacant(this.actors,p,box,layerOf(SPECS[kind]))) continue;
        return p;
      }
    }
    return null;
  }

  // What one flag brings in per minute.
  get levy() { return Math.round(SITE_INCOME*this.tempo.income); }

  // A headquarters is gone. The enemy's decides the match without ending it.
  // After that nothing can be lost any more.
  topple(side: Side) {
    this.hqs[side] = null;
    if (this.winner != null) return;
    if (side) {
      this.secured ??= { time:this.time, medals:merits(this), works:Math.max(1,this.works.length) };
      this.enemy.disband();
    } else if (!this.secured) this.winner = 1;
    this.updateIncome();
  }
  // Every building the enemy still has, finished or not.
  get works() { return this.actors.filter(a => a.side === 1 && a.spec.size && alive(a)); }

  updateIncome() {
    for (const side of [0, 1] as const) {
      const hq = this.hqs[side];
      let income = hq && ready(hq) ? hqIncome(hq.spec,hq.tier) : 0;
      for (const r of this.relays) if (r.owner === side) income += SITE_INCOME;
      income *= this.tempo.income*(side && !this.tempo.fair ? supplied(this.tempo,this.time)*this.ai.wealth*this.tempo.purse : 1);
      this.armies[side].income = Math.round(income);
    }
  }

  private supportHealing() {
    for (const side of [0, 1] as const) {
      const workshops = this.actors.filter(a => a.side === side && a.spec.heal && running(a) && (a.kind !== 'airfield' || a.tier > 1));
      for (const a of this.actors) {
        if (a.side !== side || !ready(a)) continue;
        if (a.spec.group === 4 || a.repairing || a.hp >= a.spec.hp || (a.spec.speed && !a.spec.air)) continue;
        let heal = 0;
        for (const w of workshops) {
          if (a === w || (a.spec.air ? w.kind !== 'airfield' : w.kind !== 'yard')) continue;
          if (dist2(a, w) <= w.spec.repairRange ** 2) heal = Math.max(heal, w.spec.heal);
        }
        a.hp = Math.min(a.spec.hp, a.hp + heal * STEP * 6);
      }
    }
  }

  private capture() {
    for (const site of this.relays) {
      // Require an uninterrupted five seconds of exclusive presence.
      // Recapture uses the same timer and replaces the owner atomically.
      if (site.guards.some(alive)) continue;
      let mask = 0;
      for (const a of this.actors) if (a.side !== GUARD && a.spec.speed && alive(a) && !isShip(a.kind) &&
          dist2(a,site) <= SITE_RADIUS**2) mask |= 1 << a.side;
      site.contested = mask === 3;
      const side = mask === 1 ? 0 : mask === 2 ? 1 : null;
      if (side == null || site.owner === side || site.contender !== side) {
        site.contender = side === site.owner ? null : side;
        site.seconds = 0;
        continue;
      }
      site.seconds += STEP;
      if (site.seconds < CAPTURE_TIME-1e-6) continue;
      const observed = this.lit(site) || site.owner === 0;
      site.owner = side;
      this.updateIncome();
      this.updateVision();
      site.contender = null;
      site.seconds = 0;
      if (side === 0) this.captured = true;
      if (!side || observed) this.notify(side ? 'Địch chiếm cứ điểm' : 'Đã chiếm cứ điểm' + (this.hqs[0] ? ' • +' + this.levy + '/phút' : ''));
    }
  }

  updateVision() {
    this.lightUp(0);
    this.lightUp(1);
    this.discern();
  }

  // What one side lights up. With two full armies this is the heaviest work
  // there is, so during play each side has a step of its own.
  private lightUp(side: 0 | 1) {
    const {sight} = this, map = this.scouts[side];
    map.begin();
    for (const a of this.actors) if (a.side === side && ready(a))      sight.look(map,a,a,sightOf(a),sight.eyes(a),a.radius+NEAR);
    for (const site of this.relays) if (site.owner === side) sight.look(map,site,site,SITE_SIGHT,POST);
    for (const m of this.mines) if (m.side === side) map.reveal(m,MINE_RADIUS);
  }

  // Who hides, who is noticed, and who covers whom.
  private discern() {
    const {sight} = this;
    const guards = this.actors.filter(a => a.side === GUARD && ready(a));
    const ranks = this.actors.filter(a => a.kind === 'marine' && ready(a));
    const posts = this.actors.filter(a => a.spec.aura && ready(a));
    for (const a of this.actors) {
      a.camo = !!a.spec.camo && blended(this,a) && !this.drops?.exposes(a);
      a.hidden = (a.camo || cloaked(this,a)) && !this.drops?.exposes(a);
      // Three or more marines in close order cover each other.
      if (a.kind === 'marine') a.guarded = ranks.filter(u => u.side === a.side && dist2(a,u) <= world(2.5)**2).length >= 3;
      else if (a.spec.swim) a.wading = this.field.afloat(a.x,a.z);
      a.wooded = a.spec.cloak?.where === 'forest' && this.land.inForest(a.x,a.z);
      a.vision = a.spotted = 0;
      shield(posts,a);
      const {air} = a.spec;
      for (const observer of a.hidden || air ? this.actors : guards) {
        if (seenBy(a,observer.side) || !ready(observer)) continue;
        const reach = a.hidden ? Math.min(discovery(observer,a),sightOf(observer)) : sightOf(observer);
        if (!reach || !sight.notices(observer,a,reach)) continue;
        // Caught by a heat sensor, he has to lie still again to vanish.
        if (a.camo) a.exposed = this.time+3;
        a.vision |= 1 << observer.side;
        // The sky is in plain view even over ground nobody can see.
        if (air) a.spotted |= 1 << observer.side;
      }
    }
    this.recordSightings();
  }

  private recordSightings() {
    // Use the current position between mask refreshes. Fast aircraft can
    // cross the boundary in a single step and buildings may finish or die.
    for (const a of this.actors) {
      for (const side of [0,1] as const) {
        const bit = 1 << side;
        if (this.scouts[side].state(a) !== LIT && !(a.spotted & bit)) a.vision &= ~bit;
        else if (!a.hidden) a.vision |= bit;
        if (bared(this,a,side)) a.vision |= GIVEN << side; else a.vision &= ~(GIVEN << side);
      }
      if (seenBy(a,0)) a.seenAt = this.time;
      if (a.side !== 1 || !a.spec.size || !seenBy(a,0)) continue;
      if (alive(a)) this.recon.remember(a,this.time);
      else this.recon.buildings.delete(a.id);
    }
    this.recon.forgetVisible(this.time);
    this.bare = this.actors.filter(a => a.side && bared(this,a,0) && !seenBy(a,0));
  }

  // Share only first-hand sightings. Hearing a report does not turn the
  // recipient into a new scout eight cells farther down the line.
  private nearbySpotters(a: Actor) {
    const list = this.spotters;
    list.length = 0;
    for (const ally of this.actors) {
      if (ally !== a && ally.side === a.side && ready(ally) && dist2(a,ally) <= SUPPORT_RANGE**2)
        list.push(ally);
    }
    return list;
  }

  // Whether nothing solid stands between a flat-firing gun and its target.
  // Shells and missiles pass over whatever is in the way.
  aims(a: Actor, target: Actor) {
    const w = strikes(a.spec,target) ? a.spec : a.spec.arms.find(w => strikes(w,target)) ?? a.spec;
    if (w.gun === 'torpedo') return swims(this,a,target);
    return a.spec.air || target.spec.air || !(w === a.spec ? flat(a) : FLAT.has(w.gun!)) || this.sight.open(a,target);
  }

  // Cover that has just swallowed a round will take the next one as well,
  // unless the unit has moved since.
  private fouled(a: Actor, target: Actor) {
    const {foul} = a;
    if (!foul) return false;
    if (foul.until < this.time || !alive(foul.foe) || dist2(a,foul) > 1) { a.foul = null; return false; }
    return foul.foe === target;
  }

  // The same for the current target, looked up a few times a second.
  private clears(a: Actor, target: Actor) {
    if (this.fouled(a,target)) { a.line = false; a.lineOn = target; a.lineSeen = -Infinity; a.lineAt = 0; return false; }
    if (a.lineOn !== target || a.lineAt <= this.time) {
      if (a.lineOn !== target) a.lineSeen = -Infinity;
      a.lineOn = target;
      a.line = this.aims(a,target);
      a.lineAt = this.time+.15;
    }
    if (a.line) a.lineSeen = this.time;
    return a.line;
  }

  private acquire(a: Actor) {
    const quarry = a.order?.quarry;
    if (quarry && (!alive(quarry) || this.known(quarry,a.side))) Object.assign(a.order!,{ focus:quarry, quarry:undefined });
    const focus = a.order?.focus;
    if (focus && !alive(focus)) {
      // Job done. Never drive on into the spot where the target stood.
      const next = a.order!.route?.shift();
      if (next) Object.assign(a.order!,this.paths.of(a.kind).snap(next,a),{ focus:null, approach:undefined });
      else a.order = null;
      a.target = a.next = a.detour = null;
      a.navigateAt = a.scanAt = 0;
    } else if (focus && this.known(focus,a.side)) a.order!.seen = this.time;
    else if (focus && this.time-(a.order!.seen ?? -9) > .5) {
      // Lost from sight. Go after it, the way it was heading.
      const ahead = { x:clamp(focus.x+focus.stepX/STEP*2,2-X,X-2), z:clamp(focus.z+focus.stepZ/STEP*2,2-Z,Z-2) };
      Object.assign(a.order!,this.paths.of(a.kind).snap(ahead,a),{ focus:null, quarry:focus, approach:undefined });
      a.target = null;
      a.scanAt = 0;
    }
    const rush = bound(a);
    // Troops lying in ambush let the enemy come to them, unless friends close
    // by are already in a fight.
    const ambush = a.hidden && !a.order && !a.duty && a.spec.cloak?.where !== 'deep' && !this.hailed(a);
    const pursue = !!a.spec.speed && a.stance === 'free' && !rush && !ambush && !this.keeps(a);
    const airFirst = isAA(a.kind);
    if (a.order?.focus && (!a.side || !airFirst)) return a.order.focus;
    if (rush && !a.spec.mobile) return null;
    const sight = sightOf(a);
    const current = a.target;
    if (current) {
      const range = rangeOf(a,current);
      const reach = pursue ? Math.max(sight,range) : range;
      const d = dist2(a,current);
      if (!alive(current) || !seenBy(current,a.side) ||
          (!(pursue && a.assisting) && d > (reach + current.radius)**2) || (!pursue && !this.clears(a,current)) ||
          d > (range+current.radius)**2 && this.strays(a,current) || a.duty?.shun === current) {
        if (alive(current) && !seenBy(current,a.side) && this.time-a.lastFire < 3 && flat(a) && strikes(a.spec,current))
          this.seek(a,current,pursue && !a.order);
        a.target = null;
        a.assisting = false;
        a.scanAt = 0;
      } else if (artillery(a.kind) && d <= (range+current.radius)**2 && !under(a,current)) {
        // Do not keep resetting a valid firing solution as enemies cross.
        return current;
      }
    }
    if (a.scanAt <= this.time) {
      a.scanAt = this.time + .2 + (a.id % 5) * .023;
      let best = Infinity, chosen: Actor | null = null, assist = false;
      let spotters: Actor[] | undefined;
      for (const b of this.actors) {
        if (a.side === b.side || !seenBy(b,a.side) || !alive(b) || !canHit(a,b)) continue;
        if (a.guardPost && b.target?.guardPost !== a.guardPost &&
            dist2(a.guardPost,b) > (a.roused ? CHASE : WATCH)**2) continue;
        const d = dist2(a,b);
        if (under(a,b) || a.duty?.shun === b) continue;
        const inRange = d <= (rangeOf(a,b) + b.radius)**2 && this.aims(a,b) && !this.fouled(a,b);
        if (!inRange && (!pursue || !hunts(a,b) || this.strays(a,b))) continue;
        const ownSight = b.hidden ? Math.min(sight,discovery(a,b)) : sight;
        const needsScout = !inRange && d > ownSight**2;
        if (needsScout && !(a.assisting && a.target === b)) {
          spotters ??= this.nearbySpotters(a);
          if (!spotters.some(u => {
            const r = b.hidden ? Math.min(sightOf(u),discovery(u,b)) : sightOf(u);
            return r > 0 && dist2(u,b) <= r*r;
          }) && (b.hidden || !this.relays.some(r => r.owner === a.side &&
            dist2(a,r) <= SUPPORT_RANGE**2 && dist2(r,b) <= SITE_SIGHT**2))) continue;
        }
        // Stay with the foe it is already firing at unless another one is
        // clearly closer, or the gun swings to and fro between the two.
        const near = d / (CELL * CELL) * (b === current && inRange ? .55 : 1);
        let score = near + (b.spec.gun ? 0 : 130) + (inRange ? 0 : 600)
          // What only a lesser weapon reaches comes after what the main one is
          // good for.
          + (strikes(a.spec,b) ? (100-suits(a.kind)[b.spec.group])*.09 : 300);
        // The target the enemy commander has given to those around here.
        if (a.side === 1 && inRange) score -= this.enemy.drill.bonus(b);
        // A fan of waves goes to where it catches the most.
        if (a.spec.wave && inRange) score = near*.25-catches(this,a,b)*(b === current ? 26 : 20)-(b === a.order?.focus ? 1e4 : 0);
        if (score < best) { best = score; chosen = b; assist = !inRange && (needsScout || (a.assisting && a.target === b)); }
      }
      a.target = chosen;
      a.assisting = assist;
    }
    if (a.order?.focus && !(a.target?.spec.air && dist2(a,a.target) <= (rangeOf(a,a.target) + a.target.radius) ** 2))
      return a.order.focus;
    return a.target;
  }

  // Too far from the place it was sent to.
  private strays(a: Actor, b: Actor) {
    if (a.duty) return harmless(b) || astray(this,a,b) > rangeOf(a,b)+b.radius+LEASH;
    return !!a.anchor && dist2(a.anchor,b) > (rangeOf(a,b)+b.radius+this.leash(a,a.anchor))**2;
  }
  private leash(a: Actor, anchor: Point) {
    const post = this.relays.some(r => r.owner !== a.side && dist2(r,anchor) <= SITE_RADIUS**2) || !!this.drops?.spot && dist2(this.drops.spot,anchor) <= SITE_RADIUS**2 || this.supplies.list.some(c => dist2(c,anchor) <= REACH**2);
    return post ? TETHER : SUPPORT_RANGE;
  }

  // Whether somebody within call of those who lie in ambush is under fire or
  // shooting himself. Looked up a few times a second.
  private hailed(a: Actor) {
    if ((this.tick+a.id)%8 === 0) {
      const call = this.actors.some(u => u !== a && u.side === a.side && u.spec.speed && !u.hidden && alive(u) &&
        this.time-Math.max(u.lastFire,u.lastHit) < 1.5 && dist2(a,u) <= SUPPORT_RANGE**2);
      if (call) this.calls.add(a); else this.calls.delete(a);
    }
    return this.calls.has(a);
  }
  private readonly calls = new WeakSet<Actor>();

  // On a long march the members of a group keep abreast of each other in the
  // order they will stand in at the end, where there is room for it. All of
  // them making for the same point would only squeeze into a single file.
  private lane(a: Actor, step: Point) {
    const order = a.order!, dx = step.x-a.x, dz = step.z-a.z, d = Math.hypot(dx,dz);
    if (!order.center || d < 5 || this.paths.climbing(a,order.center)) return step;
    const across = ((order.x-order.center.x)*dz-(order.z-order.center.z)*dx)/d;
    const ground = this.paths.of(a.kind);
    for (const share of [1,.5]) {
      const off = clamp(across*share,-8,8)*Math.min(1,d/14), p = { x:step.x+dz/d*off, z:step.z-dx/d*off };
      if (Math.abs(p.x) < X-3 && Math.abs(p.z) < Z-3 && ground.straight(a,p)) return p;
    }
    return step;
  }

  private walk(a: Actor, target: Point | null) {
    // It hovers for as long as somebody hangs on its ropes.
    if (a.kind === 'mi171' && a.roped) return;
    // Get up, or fold the launcher, before moving off.
    if (!a.spec.mobile && !this.pose(a,false)) return;
    const goal = target ?? a.order!, ground = this.paths.of(a.kind);
    if (a.toward !== goal && target) a.snags.length = 0;
    a.toward = goal;
    if (!target && a.order?.route?.length && dist2(a, goal) < 3.4 ** 2) {
      const dest = a.order.route.shift()!;
      Object.assign(a.order, a.spec.air ? dest : ground.snap(dest,a));
      a.navigateAt = 0;
    }
    if (!target && !a.order?.route?.length && dist2(a, goal) < .55 ** 2) { arrive(a); a.detour = null; return; }
    if (!a.next || a.navigateAt <= this.time || dist2(a, a.next) < .22) {
      // Once the group reaches the approach, let each member spread to its
      // own destination even if its slot lies outside the approach radius.
      if (!target && a.order?.approach && dist2(a,a.order.approach) <= 18**2)
        a.order.approach = undefined;
      const dest = target ?? a.order?.approach ?? goal;
      const step = a.spec.air ? goal : ground.waypoint(a, dest, a.next ? ROLLING : STANDING);
      // Busy with other routes in this step. Hold the course and ask again.
      if (step) {
        a.next = !target && a.order?.approach ? this.lane(a,step) : step;
        a.navigateAt = this.time + .3 + (a.id % 5) * .02;
      }
    }
    // Round the others it goes all the way, and does not turn back to where it
    // was stuck after the first corner.
    if (a.detour && (this.time >= a.detourUntil || dist2(a,a.detour) < (a.trail.length ? .6+a.box.length*.25 : .6)**2)) {
      a.detour = this.time < a.detourUntil && a.trail.shift() || null;
      if (a.detour) a.detourUntil = this.time+1.5+2*Math.sqrt(dist2(a,a.detour))/a.spec.speed;
      else a.navigateAt = 0;
    }
    const next = a.detour ?? a.next;
    if (!next) return;
    const turn = heading(a, next);
    // Ease up over the last stretch instead of stopping dead.
    const last = target || a.order?.route?.length ? 1 : clamp(.4 + Math.sqrt(dist2(a, goal)) * .4, .4, 1);
    // Off in a hurry after a shot, slower while the big gun is at work.
    const boost = (a.boost > this.time ? 1.35 : 1)*(this.time-a.lastFire < 1.2 ? a.spec.drag : 1);
    const speed = Math.min(Math.min(a.spec.speed, target && a.duty ? Infinity : a.order?.pace ?? Infinity) * boost * (a.slow > this.time ? .7 : 1) * (a.wading ? a.spec.swim : 1) *
      (a.spec.group && !a.spec.air && this.field.boggy(a.x,a.z) ? BOG : 1) * last * STEP, Math.sqrt(dist2(a, next)));
    // Only the wish. Contacts turns the hull and moves it.
    a.pushX = Math.sin(turn) * speed;
    a.pushZ = Math.cos(turn) * speed;
    a.moving = true;
  }

  // Where the weapon has to point, seen from the ring it turns on.
  private bearing(a: Actor, p: Point) {
    const ring = fixed(a.kind) ? 0 : mountsOf(a.kind,a.faction)?.[0].pivot ?? 0;
    return ring ? heading({ x:a.x+Math.sin(a.yaw)*ring, z:a.z+Math.cos(a.yaw)*ring },p) : heading(a,p);
  }

  // With nothing to aim at the weapon stays where it points for a moment, then
  // swings back to the front.
  private rest(a: Actor) {
    if (!a.moving && a.spec.group !== 0 && !fixed(a.kind) && this.time-Math.max(a.lastHit,a.lastFire) < 3) return a.aim;
    return a.station && a.stance === 'hold' ? a.station.aim : a.yaw;
  }

  // Swing the weapon towards a bearing. Returns how far off it still is. A
  // hull that has to point the way itself comes round on the spot.
  private track(a: Actor, bearing: number) {
    const stuck = fixed(a.kind), arc = arcOf(a.kind);
    // Rails and tubes all round need not point anywhere.
    if (arc > 3) { a.aim = a.yaw; return 0; }
    if (stuck && a.moving) a.aim = a.yaw;
    const turn = shortTurn(bearing - a.aim), rate = (stuck && a.moving ? 0 : SLEW[a.kind] ?? (a.spec.group === 0 ? 8 : 4.6));
    const swing = clamp(turn, -STEP * rate, STEP * rate);
    a.aim += swing;
    if (stuck) a.yaw = a.aim;
    // What homes in finds the way from a rough bearing.
    return Math.max(0,Math.abs(turn-swing)-arc);
  }

  // The nearest spot from which nothing stands between the gun and its target.
  // It lies within range, on ground the unit can reach, and not on top of a
  // comrade.
  private vantage(a: Actor, foe: Actor): Point | null {
    const ground = this.paths.of(a.kind), bars = this.sight.bars(a), range = rangeOf(a,foe)+foe.radius;
    const bearing = heading(a,foe), leash = a.anchor ? this.leash(a,a.anchor) : 0;
    let best = Infinity, spot: Point | null = null;
    for (const far of DETOURS) {
      if (best < Infinity && far > best) break;
      for (let i=0;i<14;i++) {
        const turn = bearing+Math.PI*2*(i+.5*(far > 4 ? 1 : 0))/14, x = a.x+Math.sin(turn)*far, z = a.z+Math.cos(turn)*far;
        if (Math.abs(x) > X-2 || Math.abs(z) > Z-2 || !ground.open(x,z)) continue;
        const d = Math.hypot(foe.x-x,foe.z-z);
        if (d > range*.96 || d < foe.radius+a.radius+1) continue;
        // Sidestep rather than run at the enemy.
        const cost = far+Math.max(0,range*.75-d)*.5+(a.post && Math.hypot(a.post.x-x,a.post.z-z) < 1.5 ? 6 : 0);
        if (cost >= best || a.duty && astray(this,a,{x,z}) > LEASH || a.anchor && Math.hypot(a.anchor.x-x,a.anchor.z-z) > leash || this.sight.trace({x,z},foe,bars,a.radius+.4,foe.radius+.7)) continue;
        // Both flanks of the muzzle need to be clear, or it hits the corner.
        const side = heading({x,z},foe), sx = Math.cos(side)*.55, sz = -Math.sin(side)*.55;
        if (this.sight.trace({x:x+sx,z:z+sz},foe,bars,.4,foe.radius+.7) || this.sight.trace({x:x-sx,z:z-sz},foe,bars,.4,foe.radius+.7)) continue;
        if (this.actors.some(u => u !== a && u.side === a.side && !u.spec.air && alive(u) && (u.x-x)**2+(u.z-z)**2 < (u.radius+a.radius*.8)**2 ||
          u !== a && u.side === a.side && u.post && (u.post.x-x)**2+(u.post.z-z)**2 < (u.radius+a.radius)**2)) continue;
        if (!ground.linked(a,{x,z})) continue;
        best = cost; spot = {x,z};
      }
    }
    return spot;
  }
  private searches = 0;

  // A foe has just gone behind something. Step round until the place where it
  // disappeared comes into view, or keep it under fire for a moment.
  private seek(a: Actor, foe: Actor, free: boolean) {
    const {x,z} = foe, last = Object.assign(Object.create(foe) as Actor,{x,z});
    const spot = free && a.spec.speed && !a.spec.air && this.searches++ < SEARCHES ? this.vantage(a,last) : null;
    if (spot && dist2(a,spot) < 7**2) a.quest = { ...spot, until:this.time+1.2+2*Math.sqrt(dist2(a,spot))/Math.max(.5,a.spec.speed) };
    else a.lost = { x, z, until:this.time+.9 };
  }

  // Something blocks the shot. Go to where nothing does. False when the unit
  // knows no such place and should simply close in.
  private flank(a: Actor, foe: Actor) {
    if (a.spec.air || !flat(a)) return false;
    const {post} = a;
    if (post && (post.foe !== foe || post.until < this.time || dist2(a,post) < .5)) {
      // Arrived, and still no clear shot.
      if (post.foe === foe) a.misses++;
      a.post = null;
      a.next = null;
      a.navigateAt = 0;
    }
    if (!a.post) {
      if (a.postAt > this.time || this.searches >= SEARCHES || a.misses > 3) return false;
      this.searches++;
      a.postAt = this.time+.8+(a.id%5)*.07;
      const spot = this.vantage(a,foe);
      if (!spot) return false;
      a.post = { ...spot, foe, until:this.time+1.5+2.2*Math.sqrt(dist2(a,spot))/Math.max(.5,a.spec.speed) };
      a.next = a.detour = null;
      a.navigateAt = 0;
    }
    this.walk(a,a.post);
    return true;
  }

  // Kneel, lie down, raise a barrel or open a launcher, and the way back, which
  // takes just as long.
  // True once the weapon is fully deployed, or fully stowed.
  private pose(a: Actor, up: boolean) {
    const {brace} = a.spec;
    if (!brace) return true;
    a.posture = clamp(a.posture + STEP/(up ? brace : -brace),0,1);
    return up ? a.posture === 1 : a.posture === 0;
  }

  // The nearest armed enemy within reach, whatever the weapon is aimed at.
  private threat(a: Actor) {
    a.menace = a.shun = null;
    let best = Infinity, near = Infinity;
    for (const b of this.actors) {
      if (b.side === a.side || !alive(b) || !seenBy(b,a.side)) continue;
      const d = Math.sqrt(dist2(a,b))-b.radius;
      // A weapon that can do nothing to a building or a vehicle has no
      // business next to it.
      if (!b.spec.air && !a.spec.air && d < near && d < rangeOf(a) && !canHit(a,b)) { near = d; a.shun = b; }
      if (!b.spec.gun || b.kind === 'super') continue;
      if (d < best && d < rangeOf(a,b)*1.05 && canHit(a,b) && this.aims(a,b)) { best = d; a.menace = b; }
    }
  }

  // A unit the player has sent up a hill stays on top, where it sees and
  // shoots further. It does not run down after every foe.
  private keeps(a: Actor) { return !!a.crest && !a.order && this.paths.raised(a); }

  // The nearest foe is just out of range from up here. A step or two towards
  // the edge may do, as long as nobody stands there.
  private brow(a: Actor) {
    const sight = sightOf(a), ground = this.paths.of(a.kind);
    let step = Infinity, foe: Actor | null = null;
    for (const b of this.actors) {
      if (b.side === a.side || !alive(b) || !seenBy(b,a.side) || !canHit(a,b)) continue;
      const d = Math.sqrt(dist2(a,b)), short = d-b.radius-rangeOf(a,b)*.96;
      if (d < sight+b.radius && short < step) { step = short; foe = b; }
    }
    if (!foe || step < 0 || step > 12) return null;
    const turn = heading(a,foe), x = a.x+Math.sin(turn)*(step+.5), z = a.z+Math.cos(turn)*(step+.5);
    if (!this.paths.aloft({x,z}) || !ground.open(x,z) || this.actors.some(u => u !== a && alive(u) && !u.spec.air &&
      ((u.x-x)**2+(u.z-z)**2 < (u.radius+a.radius)**2 || u.quest && (u.quest.x-x)**2+(u.quest.z-z)**2 < (u.radius+a.radius)**2))) return null;
    return { x, z, until:this.time+1.5+2*step/a.spec.speed };
  }

  // On an attack, somebody whose weapon can do nothing to what lies ahead
  // waits for the others to deal with it instead of walking into it alone.
  private halts(a: Actor, target: Actor | null) {
    const {order,shun} = a;
    return !!order && !!shun && !target && !order.focus && !order.rush && !order.climbs && alive(shun) && !(a.guardPost && !a.roused) &&
      Math.sqrt(dist2(a,shun))-shun.radius < rangeOf(a)*.98 && Math.cos(heading(a,a.next ?? order)-heading(a,shun)) > .15;
  }

  // Back to the place it was sent to hold, once nothing is left to shoot at.
  // After a few vain attempts it holds the one where it stands.
  private regroup(a: Actor) {
    const {anchor} = a;
    if (!anchor || a.duty || a.order || a.target || a.quest || this.time-Math.max(a.lastFire,a.lastHit) < QUIET || dist2(a,anchor) < 1.6**2) return;
    if (anchor.back++ > 2) { a.anchor = { x:a.x, z:a.z, back:0 }; return; }
    a.order = { x:anchor.x, z:anchor.z, focus:null, rush:false };
    a.next = a.detour = null;
    a.navigateAt = 0;
  }

  // Nobody fires a rifle while swimming. Men in the water only make for where
  // they were sent, or after the target they were given.
  private paddle(a: Actor) {
    const focus = a.order?.focus;
    a.target = a.mark = a.prey = a.quest = a.post = null;
    a.locked = 0;
    if (focus && !alive(focus)) a.order = null;
    if (a.order) this.walk(a,focus && alive(focus) && this.known(focus,a.side) ? focus : null);
    this.track(a,a.yaw);
  }

  private engage(a: Actor): void {
    const s = a.spec;
    if (s.group === 4) { sortie(this,a); return; }
    if (a.mark && !alive(a.mark)) a.mark = null;
    if (a.digs.length) { a.mark = null; this.dig(a); return; }
    if (a.board) { a.mark = null; this.embark(a,a.board); return; }
    if (a.wading && !s.group) { this.paddle(a); return; }
    if (a.stance === 'silent' || a.noFire) {
      if (a.order && a.stance !== 'silent') this.walk(a,null);
      else this.pose(a,false);
      a.mark = null;
      if (a.noFire) this.track(a,a.yaw);
      if (a.kind === 'ac130' && !a.moving) this.circle(a,null);
      return;
    }
    if (a.salvoEnd > this.time && !s.mobile) {
      if (a.mark) this.track(a,this.bearing(a,a.mark));
      return;
    }
    const previous = a.target;
    const target = this.acquire(a);
    if (previous !== target) {
      a.next = a.detour = null;
      a.navigateAt = 0;
      a.locked = 0;
    }
    a.target = target;
    if (previous !== target || !target) { a.post = null; a.misses = 0; }
    // Keep any foe that is still about until the next look round.
    if (s.speed && (this.tick+a.id)%6 === 0) this.threat(a);
    if (a.menace && (!alive(a.menace) || !seenBy(a.menace,a.side))) a.menace = null;
    const order = a.order, going = bound(a);
    // Halfway up a hill is no place to stop. It fights from the top.
    if (order && (this.tick+a.id)%12 === 0) order.climbs = !s.air && !order.focus && !order.route?.length &&
      this.paths.climbing(a,order) && !(a.menace && this.paths.aloft(a.menace) && this.paths.climbing(a.menace,order)) || undefined;
    if (order?.climbs && !order.perched && order.squad && order.center && this.paths.aloft(a)) {
      Object.assign(order,perch(a,order.center,this.paths,this.actors) ?? this.paths.hill(a),{ perched:true, approach:undefined });
      a.next = a.detour = null;
      a.navigateAt = 0;
    }
    if (a.side && this.sabotage(a,target)) return;
    // A foe that slips behind cover still draws fire for a moment, and the
    // cover takes it. Only then does the unit look for a better angle.
    const open = !!target && (this.clears(a,target) || !order && this.time-a.lineSeen < HOLD);
    // After one that is walking off, it goes a little further than it has to.
    const near = target && s.brace && Math.hypot(target.stepX,target.stepZ) > .01 ? .94 : 1;
    const inRange = open && dist2(a, target!) <= (rangeOf(a,target!)*near + target!.radius) ** 2;
    // Hit from somewhere it was not looking, a unit turns round. As long as the
    // enemy is a beginner it also goes to see who that was, all by itself.
    if (a.alarm && (target || a.alarm.until < this.time)) a.alarm = null;
    if (a.alarm && a.side === 1 && !this.enemy.drill.keen && s.speed && a.stance === 'free' && !a.guardPost && (!order || order.route) && !going) {
      const {x,z} = a.alarm;
      a.alarm = null;
      this.command([a],this.paths.of(a.kind).snap({x,z},a));
    }
    let steady = true;
    // Fired on up there by something out of its reach, it goes after that.
    if (a.crest && !order && !target && this.time-a.lastHit < 1) a.crest = false;
    if (this.keeps(a) && a.stance === 'free') {
      const up = this.paths.aloft(a);
      if (a.quest && (a.quest.until < this.time || dist2(a,a.quest) < .3 || target && !a.quest.firm)) a.quest = null;
      else if (!a.quest && a.postAt <= this.time) {
        a.postAt = this.time+.8+(a.id%5)*.07;
        // Pushed over the edge by the others, it goes back up.
        const spot = up ? null : perch(a,this.paths.hill(a),this.paths,this.actors);
        a.quest = up ? target ? null : this.brow(a) : spot && { ...spot, until:this.time+4, firm:true };
        a.next = a.detour = null;
        a.navigateAt = 0;
        if (!up && !spot) {
          a.crest = false;
          a.order = { ...this.paths.of(a.kind).snap(this.paths.foot(a,a),a), focus:null, rush:false };
        }
      }
      if (a.quest) { this.walk(a,a.quest); steady = false; }
    } else if (s.speed && a.stance === 'free') {
      // On its rounds it walks on past what is only worth a shot in passing.
      const halt = a.duty ? pauses(a,this.time) : this.halts(a,target), passing = !!a.duty && !!target && harmless(target);
      if (target || order || a.quest && a.quest.until < this.time) a.quest = null;
      // A move goes on whatever happens, an attack only as long as there is
      // nobody to fight. Nobody ever gives ground of its own accord.
      if (order && !order.focus && (going || order.climbs || (!target || passing) && !halt)) { this.walk(a,null); steady = false; }
      // On the way to a clear shot nothing but an order turns a unit round.
      else if (target && !passing && !going && (!inRange || a.post) && this.blocked(a,target,open) && this.flank(a,target)) steady = false;
      else if (a.quest) {
        if (dist2(a,a.quest) < .5) a.quest = null; else { this.walk(a,a.quest); steady = false; }
      }
      else if (target && !passing && !inRange) {
        // Stuck behind its own side, it looks for another place to fire from.
        if (a.waits >= 2 && !a.post && !s.air && this.searches < SEARCHES) {
          this.searches++;
          a.waits = 0;
          const spot = this.vantage(a,target);
          if (spot) a.post = { ...spot, foe:target, until:this.time+1.5+2.2*Math.sqrt(dist2(a,spot))/s.speed };
        }
        const goal = a.duty ? confine(this,a,target) : target;
        if (goal === target || dist2(a,goal) > .6**2) { this.walk(a,goal); steady = false; }
      }
      else this.regroup(a);
    }
    // A gunship never stands still. It goes round and round, and the turrets
    // under its belly look towards the middle.
    if (a.kind === 'ac130' && !a.moving) { this.circle(a,target && inRange && !a.duty ? target : null); steady = false; }
    // On its way to the one target it was sent after, or while only another
    // weapon reaches that, the main gun takes on whatever else is close.
    const busy = !!target && strikes(s,target);
    a.prey = target && (!busy || s.mobile && order?.focus && target === order.focus && !inRange) ?
      a.prey && (this.tick+a.id)%6 && alive(a.prey) && strikes(s,a.prey) && seenBy(a.prey,a.side) && dist2(a,a.prey) <= (rangeOf(a,a.prey)+a.prey.radius)**2 ? a.prey : pick(this,a,s,a.prey) : null;
    const gunTarget = a.prey ?? (busy ? target : null);
    const foe = gunTarget ?? (a.kind === 'bastion' || a.kind === 'kilo' ? null : target);
    if (a.lost && (foe || a.moving || a.lost.until < this.time || dist2(a,a.lost) > rangeOf(a)**2)) a.lost = null;
    const spot = a.lost;
    // A turret that may not fire on the move still covers the nearest threat.
    if (a.burst && (a.burst.until < this.time || !alive(a.burst.foe))) a.burst = null;
    a.mark = a.burst?.foe ?? foe ?? (s.group !== 0 && !spot && !fixed(a.kind) ? a.menace : null);
    const point = a.mark ?? spot ?? a.alarm, turn = this.track(a,point ? this.bearing(a,point) : this.rest(a));
    // Guns keep firing for a moment at a foe that has just slipped away.
    const fits = !!gunTarget && !under(a,gunTarget) && dist2(a,gunTarget) <= (rangeOf(a,gunTarget)+gunTarget.radius)**2 &&
      (gunTarget === a.lineOn || gunTarget === target ? this.clears(a,gunTarget) || this.time-a.lineSeen < HOLD : this.aims(a,gunTarget));
    // Stay down between shots, then rise once the field is quiet.
    if (steady || s.mobile) this.pose(a,fits || !!spot || this.time-a.lastFire < 1.6);
    if (spot) {
      if (a.reload <= 0 && (!s.brace || a.posture === 1) && turn < .05) suppress(this,a,spot);
      return;
    }
    if (!fits || (a.moving && !s.mobile)) {
      a.locked = 0;
      return;
    }
    a.locked += STEP;
    // A stable target can be aimed at during the last part of a reload.
    // Men need a moment to bring the weapon to the shoulder.
    if (a.reload <= 0 && a.locked >= Math.max(s.lock,s.group === 0 ? .16 : this.steep(a,gunTarget)) && (!s.brace || a.posture === 1) && turn < .05) fire(this,a,gunTarget);
  }

  // A barrel that was level has to come up before it can fire at the sky.
  private steep(a: Actor, foe: Actor) {
    return a.spec.gun === 'burst' && aloft(foe) && !a.spec.air && this.time-a.lastFire > 2.5 ? .95/hoist(a.kind) : 0;
  }

  // With nobody to fire at, a command post would drive on into the enemy by
  // itself where the others have stopped to fight. On the attack it stays among
  // them, a little behind their middle, until they move on.
  private flock(a: Actor) {
    if (!a.spec.aura || !a.order || a.order.rush) return false;
    if ((this.tick+a.id)%10) return this.flocks.has(a);
    let n = 0, x = 0, z = 0;
    for (const u of this.actors) if (u !== a && u.side === a.side && u.spec.gun && u.spec.speed && !u.spec.air && !isShip(u.kind) && alive(u) && this.time-u.lastFire < 2.5 && dist2(u,a) <= SUPPORT_RANGE**2) {
      n++;
      x += u.x-Math.sin(u.aim)*3; z += u.z-Math.cos(u.aim)*3;
    }
    if (!n) { this.flocks.delete(a); a.quest = null; return false; }
    const p = { x:x/n, z:z/n };
    this.flocks.add(a);
    if (dist2(a,p) < (a.quest ? 1.2 : 3.2)**2) a.quest = null;
    else if (!a.quest || dist2(a.quest,p) > 2) a.quest = { ...this.paths.of(a.kind).snap(p,a), until:this.time+4 };
    else a.quest.until = this.time+4;
    return true;
  }
  private readonly flocks = new WeakSet<Actor>();

  // Whoever carries no weapon only walks.
  private roam(a: Actor) {
    if (a.quest && (a.quest.until < this.time || dist2(a,a.quest) < .5)) a.quest = null;
    if (a.board) this.embark(a,a.board);
    else if (this.flock(a)) { if (a.quest) this.walk(a,a.quest); else a.next = null; }
    else if (a.order && !pauses(a,this.time)) this.walk(a,null);
    else if (a.quest) this.walk(a,a.quest);
    else if (a.moving) a.next = null;
    this.track(a,a.yaw);
  }

  // Within reach, but behind something. A unit that has found a clear spot
  // walks on until its whole hull is there.
  private blocked(a: Actor, target: Actor, open: boolean) {
    const {post} = a;
    if (open && post && dist2(a,post) < 1.2) a.post = null;
    return (!open || !!a.post) && dist2(a,target) <= (rangeOf(a,target)*1.25+target.radius)**2;
  }

  step() {
    this.searches = 0;
    this.time += STEP;
    this.grid.now = this.time;
    this.paths.refresh();
    for (const building of this.attacked) if (this.time - building.lastHit >= 4) this.attacked.delete(building);
    const beat = ++this.tick % 6;
    if (beat === 2) this.lightUp(0);
    else if (beat === 4) this.lightUp(1);
    else if (!beat) {
      this.supplies.look();
      this.supportHealing();
      this.discern();
      keepPosts(this);
      keepRounds(this);
    }
    if (this.time > Math.min(this.tempo.wane,this.tempo.heat) && this.tick % 300 === 0) this.updateIncome();
    this.energize();
    climbRopes(this);
    this.enemy.beat();
    for (const army of this.armies) army.cash += army.income * STEP * this.haste / 60;
    for (const a of this.actors) {
      if (!alive(a)) continue;
      a.oldX = a.x; a.oldZ = a.z;
      a.oldAim = a.aim; a.oldYaw = a.yaw; a.oldGround = a.ground; a.oldLift = a.lift;
      a.pushX = a.pushZ = 0;
      a.moving = false;
      a.hit = Math.max(0, a.hit - STEP);
      a.kick = Math.max(0, a.kick - STEP * 4);
      a.reload = a.reload > 0 ? a.reload - STEP : 0;
      if (a.stun && a.stun <= this.time) a.stun = 0;
      for (const u of a.cargo) { u.x = u.oldX = a.x; u.z = u.oldZ = a.z; u.ground = a.ground; }
      if (a.burner) {
        advanceBurn(this,a);
        if (!alive(a)) continue;
      }
      if (a.dark && !a.cast) { if (!a.build) this.recover(a); continue; }
      if (a.build || a.upgrading) {
        if (a.build > 0) {
          a.build = Math.max(0, a.build - STEP*this.haste);
          if (!a.build && a.spec.zone) {
            this.grid.rebuild(this.actors);
            if (!a.side) this.notify('Xưởng Xây Dựng sẵn sàng • Vùng xây ' + zoneText(a.spec.zone));
          }
        } else {
          a.upgrading = Math.max(0, a.upgrading - STEP*this.haste);
          if (!a.upgrading) {
            raise(a,a.tier+1);
            if (a.kind === 'hq') this.updateIncome();
            if (!a.side) this.announce(a.spec.name[0] + a.spec.name.slice(1).toLowerCase() + ' đã được nâng lên cấp ' + a.tier + ' · Máu, giáp +' + STURDY*100 + '%');
          }
        }
        if (!a.build && !a.upgrading && visible(a))
          this.effects.push({ type: 'built', x: a.x, y: 0, z: a.z, size: a.radius, side: a.side });
        if (a.build) continue;
      }
      this.recover(a);
      if (advanceCombat(this,a) || a.stun) continue;
      if (a.queue.length) this.produce(a);
      if (a.rope) continue;
      if (a.spec.gun) { if (a.kind !== 'super') this.engage(a); }
      else if (a.spec.speed) this.roam(a);
    }
    this.contacts.move(this.actors,this.paths,this.time,STEP);
    this.contacts.slide(this.actors,this.paths,this.time,STEP);
    for (const a of this.actors) {
      a.stepX = a.x-a.oldX;
      a.stepZ = a.z-a.oldZ;
      if (a.spec.group === 4) flightCost(a);
      // Aircraft ease over a hill, everybody else follows the slope.
      if (a.spec.air) a.ground += (this.field.height(a.x,a.z)-a.ground)*.09;
      if (Math.abs(a.stepX)+Math.abs(a.stepZ) > .003) {
        a.movedAt = this.time;
        if (!a.spec.air) a.ground = this.field.height(a.x,a.z);
      }
    }
    advanceShots(this);
    advanceMines(this);
    advanceWaves(this);
    advancePulses(this);
    advanceFlights(this);
    this.recordSightings();
    this.capture();
    if (!this.secured && this.winner == null) this.drops?.step();
    this.supplies.part();
    if (this.tick % 6 === 0) judge(this,6*STEP);
    if (this.tick % 30 === 0) { watch(this); this.forget(); }
    let dead = false, changed = false;
    for (const a of this.actors) if (!alive(a)) {
      dead = true;
      if (!a.spec.speed) changed = true;
    }
    if (dead) {
      this.clearAway();
      // The dark closes in on a fallen soldier within a fifth of a second.
      if (changed) this.updateVision();
    }
    // Trees grow back where nobody is about. What a barrage brings down is
    // dealt with twice a second, and a superweapon at once.
    for (const a of this.actors) if ((this.tick+a.id)%3 === 0 && a.moving && broad(a.kind) && alive(a))
      this.land.crush(a,this.time);
    if (this.tick % 20 === 0) this.land.sprout(this.time,(t,gap) => this.actors.some(a => !a.spec.air && dist2(a,t) < (a.radius+gap+(a.spec.size ? 2.4 : 1.9))**2));
    if ((this.tick % 10 === 0 || this.land.blasts.at(-1)?.at === this.time) && this.reshape()) changed = true;
    else if (this.redraw && this.survey()) changed = true;
    if (changed) this.obstacles();
    this.grid.mend(60);
  }
}
