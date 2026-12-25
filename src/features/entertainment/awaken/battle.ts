import {
  BUILD_LIMIT, CELL, HQ_CAP, HQ_INCOME, GUARD, ROSTER, SITE_RADIUS, SITE_SIGHT, SITE_INCOME, CAPTURE_TIME, SPECS, X, Z,
  altitude, artillery, ARTILLERY_AIM, SUPPORT_RANGE, clamp, dist2, heading, shortTurn, isAA, world,
  type Base, type Faction, type Gun, type Kind, type Point, type Profile, type Side, type Unit,
} from './arsenal';
import { difficulty, hqIncome, profile, statsOf, type Research, type Levels } from './career';
import { fieldOf, MISSIONS, type Goal, type MissionPlan } from './campaign';
import { Enemy } from './enemy';
import type { Field } from './fields';
import { deploy, judge } from './rules';
import { thaw, type Frozen } from './snapshot';
import { canCease, canCommand, flightCost, park, reserveBay, sortie } from './aviation';
import { Contacts, footprint, formation, layerOf, type Footprint } from './contacts';
import { ConstructionGrid, snapBuilding, zoneText } from './construction';
import { DARK, LIT, Recon } from './recon';
import { Paths } from './navigation';
import { Landscape } from './landscape';
import { advanceBurn, advanceCombat, advanceShots, batteryTarget, cast, combatState, destroy, detectionOf, domeActive, fire, rangeOf, type CombatState } from './combat';

export const STEP = 1 / 30;
const MAX_QUEUE = 5;
type Army = { atlas: Actor | null; cash: number; income: number; count: number; kills: number; losses: number };
export type Relay = Point & {
  guards: Actor[]; owner: Side | null;
  contender: Side | null; seconds: number; contested: boolean;
};
// A fortified post away from the enemy base. It is cleared once its troops
// and guns are gone.
export type Camp = Point & { garrison: Actor[]; cleared: boolean };
// Everything needed to rebuild the same match.
export type Setup = { mission: number; seed: number; faction: Faction; rank: number; research: Research };
export const REPAIR_COST = .16;
export const PEACE_TIME = 6;
export const repairWait = (a: Actor, time: number) => Math.max(0,Math.ceil(a.lastHit+PEACE_TIME-time-1e-6));
export const sightOf = (a: Actor, moving = a.moving) => a.spec.sight + (a.kind === 'dragonfly' && !moving ? world(3) : 0);
export type StopOrder = 'hold' | 'silent';
export type Order = Point & { focus: Actor | null; rush: boolean; route?: Point[]; approach?: Point; center?: Point };
export type Actor = Point & CombatState & {
  id: number; side: Side; faction: Faction; kind: Kind; spec: Profile; radius: number; box: Footprint;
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
  mode: 'aimed' | 'guided' | 'area'; miss: boolean; speed: number; launchRange: number;
};
export type Impact = Point & {
  type: 'shot' | 'impact' | 'ground' | 'ruin' | 'built' | 'shield' | 'flare' | 'jump'; y: number; gun?: Gun; size: number; side: Side; wreck?: Actor; bearing?: number; vertical?: boolean; wet?: boolean;
};
export const alive = (a: Actor) => a.hp > 0;
export const ready = (a: Actor) => a.hp > 0 && a.build <= 0;
export const seenBy = (a: Actor, side: Side) => a.side === side || !!(a.vision & (1 << side));
export const visible = (a: Actor) => seenBy(a,0);
export const canHit = (a: Actor, b: Actor) => a.kind !== 'super' && a.spec.factors[b.spec.group] > 0;
export const elevation = (a: Actor) => a.landed ? .16 : altitude(a.kind) + a.lift;
export const aimHeight = (a: Actor) => elevation(a) + a.spec.height * .56;
const team = (): Army => ({ atlas: null, cash: 580, income: HQ_INCOME[0], count: 0, kills: 0, losses: 0 });

export const upgradeOf = (a: Actor) => a.spec.upgrades?.[a.tier - 1];
export const requiredHQ = (a: Actor) => a.spec.hq + a.tier;
export const productionLeft = (a: Actor) => a.queue.length
  ? Math.max(0, (SPECS[a.queue[0]].seconds - a.production) * 100 / a.spec.production) : 0;

export function flight(shot: Shot, delay: number) {
  // Guided rounds interpolate only the last fixed simulation step.
  const span = clamp(shot.age,1e-6,STEP);
  const elapsed = shot.age + delay - (shot.gun === 'plasma' ? STEP : 0);
  const t = clamp(shot.mode === 'guided' ? 1+(delay-STEP)/span : elapsed/shot.duration, 0, 1);
  const dx = shot.toX - shot.fromX, dz = shot.toZ - shot.fromZ;
  const curve = 4 * t * (1 - t);
  const turn = shot.bend ? shot.bend * curve / (Math.hypot(dx, dz) || 1) : 0;
  shot.x = shot.fromX + dx * t - turn * dz;
  shot.z = shot.fromZ + dz * t + turn * dx;
  shot.y = shot.fromY + (shot.toY - shot.fromY) * t + shot.arc * curve;
}

export class Battle {
  readonly scouts = [new Recon(),new Recon()] as const;
  readonly recon = this.scouts[0];
  explored(p: Point, side: Side = 0) {
    return side !== GUARD && this.scouts[side].state(p) !== DARK;
  }
  lit(p: Point) { return this.recon.state(p) === LIT; }

  readonly plan: MissionPlan;
  readonly goal: Goal;
  readonly field: Field;
  readonly land: Landscape;
  readonly paths: Paths;
  readonly grid: ConstructionGrid;
  private contacts = new Contacts();
  readonly armies = [team(), team()];
  // A raid has no headquarters, and some missions have no enemy base.
  readonly hqs: (Actor | null)[] = [null,null];
  readonly factions: readonly [Faction, Faction];
  readonly rankBonus: number;
  readonly relays: Relay[];
  readonly camps: Camp[];
  readonly crates: (Point & { control: number; respawn: number })[];
  actors: Actor[] = [];
  shots: Shot[] = [];
  effects: Impact[] = [];
  time = 0;
  winner: Side | null = null;
  alert = '';
  alertUntil = 0;
  readyMessage = '';
  readyUntil = 0;
  readonly attacked = new Set<Actor>();
  // Seconds in control, crates gathered or units evacuated.
  score: [number, number] = [0,0];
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

  constructor(readonly setup: Setup, saved?: Frozen) {
    const plan = this.plan = MISSIONS[setup.mission];
    this.goal = plan.goal;
    this.field = fieldOf(plan);
    this.land = new Landscape(this.field,setup.seed);
    this.paths = new Paths(this.land);
    this.grid = new ConstructionGrid(this.land);
    this.relays = this.field.sites.map(p => ({ ...p, guards: [], owner: null, contender: null, seconds: 0, contested: false }));
    this.camps = this.field.camps.map(p => ({ ...p, garrison: [], cleared: false }));
    this.crates = this.field.crates.map(p => ({ ...p, control: 0, respawn: 0 }));
    this.factions = [setup.faction, setup.faction === 'kc' ? 'ld' : 'kc'];
    this.rankBonus = setup.rank * 3;
    this.ai = difficulty(plan.index);
    this.tech = [setup.research, {}];
    this.enemy = new Enemy(this);
    if (saved) thaw(this,saved);
    else deploy(this);
    this.obstacles();
    this.updateVision();
    if (!saved) this.updateIncome();
  }

  buildTime(side: Side, kind: Kind) {
    const yards = this.actors.filter(a => a.side === side && a.kind === 'yard' && ready(a)).length;
    return SPECS[kind].seconds * (1 - .15 * Math.min(3, yards));
  }

  // The player brings lobby research. The enemy has every stat at one level.
  levels(side: 0 | 1, kind: Kind) {
    if (side && !this.tech[1][kind]) {
      const levels: Levels = {};
      for (const key of statsOf(kind)) levels[key] = this.ai.tech;
      this.tech[1][kind] = levels;
    }
    return this.tech[side][kind];
  }

  spawn(kind: Kind, side: Side, x: number, z: number, building = false) {
    const faction = side === GUARD ? SPECS[kind].faction! : this.factions[side];
    const spec = profile(kind, side === GUARD ? undefined : this.levels(side,kind), faction);
    const yaw = (side === GUARD ? -1 : this.field.facing(side)) * Math.PI / 2;
    const buildTime = building ? this.buildTime(side, kind) : 0;
    const actor: Actor = {
      box: footprint(kind,spec.radius), ...combatState(kind, spec), faction, buildTime, upgrading: 0,
      id: ++this.serial, side, kind, spec, x, z, oldX: x, oldZ: z, stepX:0, stepZ:0, radius: spec.radius,
      tier: 1, stance: 'free', assisting: false, guardPost: null, hp: spec.hp * (building ? .2 : 1), build: buildTime,
      yaw, aim: yaw, oldYaw: yaw, oldAim: yaw, stride: 0, moving: false, kick: 0, hit: 0, reload: 0, vision: 0, repairing: false,
      rally: !side && spec.production ? this.globalRally : null, queue: [], production: 0, target: null, order: null, next: null,
      navigateAt: 0, scanAt: 0, pushX: 0, pushZ: 0, dodge: 0, stuck: 0, detour: null, detourUntil: 0, pace: 0, spin: 0,
    };
    this.actors.push(actor);
    if (side !== GUARD) {
      this.armies[side].count += spec.qs;
      if (kind === 'atlas') this.armies[side].atlas = actor;
    }
    return actor;
  }

  // One Atlas per army. Resolve protection at the instant of a hit so
  // moving across the edge and losing the emitter both take effect at once.
  covered(a: Actor) {
    const atlas = this.armies[a.side]?.atlas;
    return !!atlas && atlas !== a && domeActive(atlas,this.time) && dist2(a,atlas) <= atlas.spec.detect**2;
  }

  obstacles() {
    this.contacts.rebuild(this.actors,this.paths);
    this.grid.rebuild(this.actors);
  }

  notify(message: string, duration = 2.4) {
    this.alert = message;
    this.alertUntil = this.time + duration;
  }

  cap(side: Side) { return HQ_CAP[(this.hqs[side]?.tier ?? 1) - 1] + this.rankBonus; }

  count(side: Side, kind: Kind) {
    let total = 0;
    for (const a of this.actors) if (a.side === side && kind === a.kind && alive(a)) total++;
    return total;
  }

  reserved(side: Side) {
    let total = this.armies[side].count;
    for (const a of this.actors) if (a.side === side) for (const k of a.queue) total += SPECS[k].qs;
    return total;
  }

  blueprint(kind: Base) {
    return profile(kind,this.tech[0][kind],this.factions[0]);
  }

  buildError(side: Side, kind: Base) {
    const spec = SPECS[kind];
    if ((this.hqs[side]?.tier ?? 0) < spec.hq) return 'Cần HQ ' + spec.hq;
    if (spec.qs && this.reserved(side) + spec.qs > this.cap(side)) return 'Cần ' + spec.qs + ' QS trống';
    if (this.count(side, kind) >= spec.limit!) return 'Đã đủ số lượng';
    if (this.armies[side].cash < spec.cost) return 'Thiếu tiếp tế';
    if (this.actors.filter(a => a.side === side && a.build > 0).length >= BUILD_LIMIT) return 'Đội xây đang bận';
    return '';
  }

  siteError(side: Side, kind: Base, p: Point) {
    const error = this.buildError(side,kind);
    if (error) return error;
    const blocked = this.grid.footprintError(side,kind,p);
    // Dragging the preview through uncharted territory must not report
    // whether a base, river or forest is underneath the pointer.
    if (blocked && !this.explored(p,side)) return 'Không thể xây tại đây';
    return blocked;
  }

  build(side: Side, kind: Base, point: Point) {
    const p = snapBuilding(kind, point);
    const error = this.siteError(side, kind, p);
    if (error) return error;
    this.armies[side].cash -= SPECS[kind].cost;
    this.spawn(kind, side, p.x, p.z, true);
    this.obstacles();
    return '';
  }

  setRally(point: Point, source?: Actor) {
    const dest = this.paths.of(ROSTER[this.factions[0]][0]).snap(point);
    if (source) source.rally = dest;
    else {
      this.globalRally = dest;
      for (const a of this.actors) if (!a.side && a.spec.production) a.rally = dest;
    }
  }

  capacity(side: Side) {
    return this.actors.filter(a => a.side === side && a.kind === 'runway' && ready(a)).length * 2;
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
    let active = 0, queued = 0;
    for (const a of this.actors) if (a.side === side && alive(a)) {
      if (a.kind === kind) active++;
      for (const k of a.queue) if (k === kind) queued++;
    }
    if (active >= limit) return 'Đã có ' + active + '/' + limit;
    return active + queued >= limit ? 'Đã xếp hàng' : '';
  }

  trainError(side: Side, kind: Unit, a?: Actor) {
    const spec = SPECS[kind];
    if (spec.faction !== this.factions[side]) return 'Khác phe';
    const limit = this.unitLimit(side,kind);
    if (limit) return limit;
    if (spec.hq > (this.hqs[side]?.tier ?? 0)) return 'Cần HQ ' + spec.hq;
    if (!a || a.side !== side || a.kind !== spec.producer || !ready(a) || a.tier < spec.tier)
      return 'Cần ' + SPECS[spec.producer!].name + ' ' + spec.tier;
    if (spec.group === 4 && this.fighters(side) >= this.capacity(side)) return 'Cần thêm Sân Bay';
    if (a.upgrading) return 'Đang nâng cấp xưởng';
    if (a.queue.length >= MAX_QUEUE) return 'Hàng chờ đã đầy';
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
    if (a.side || a.spec.speed || a.kind === 'hq' || !alive(a)) return 'Không thể phá dỡ';
    const refund = this.salvage(a);
    while (a.queue.length) this.cancel(a);
    this.armies[0].cash += refund;
    destroy(this,a);
    this.armies[0].losses--;
    this.actors = this.actors.filter(alive);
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

  private recover(a: Actor) {
    if (a.landed) return;
    if (a.hp >= a.spec.hp) { a.repairing = false; return; }
    // Check before ordinary regeneration, including the first step after
    // cooldown if health has stayed below the threshold.
    if (a.kind === 'salamander') {
      if (a.hp < a.spec.hp*.4 && a.boostReady <= this.time+1e-6) {
        a.boostReady = this.time + 60;
        a.boost = this.time + 5;
      }
      if (a.boost > this.time+1e-6)
        a.hp = Math.min(a.spec.hp,a.hp+a.spec.hp*.35*STEP/5);
    }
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
    if (a.queue.length) return 'Chờ sản xuất xong hoặc hủy hàng chờ';
    if (this.armies[a.side].cash < job[0]) return 'Thiếu tiếp tế';
    return '';
  }

  upgrade(a: Actor) {
    const error = this.upgradeError(a);
    if (error) return error;
    const job = upgradeOf(a)!;
    this.armies[a.side].cash -= job[0];
    a.upgrading = job[1];
    return '';
  }

  private disarm(a: Actor) {
    if (a.cast) { a.cast = null; a.cooldown = 0; }
    a.skillPoint = a.target = a.next = a.detour = null;
    a.assisting = a.gunElevated = false;
    a.locked = a.flameEnd = a.flameTick = a.salvoEnd = a.kick = 0;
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
      if (a.side || !a.spec.speed || !alive(a) || a.spec.group === 4) continue;
      a.stance = stance;
      a.skillPoint = a.detour = a.order = a.next = null;
      a.assisting = a.moving = false;
      a.oldX = a.x; a.oldZ = a.z;
      a.pushX = a.pushZ = a.stepX = a.stepZ = 0;
      a.scanAt = a.navigateAt = a.passUntil = 0;
      if (a.kind === 'vulcan') a.boost = a.lift = 0;
      if (stance === 'silent' || !a.target || dist2(a,a.target) > (rangeOf(a,a.target)+a.target.radius)**2) {
        a.target = null;
        a.locked = 0;
      }
      if (stance === 'silent') this.disarm(a);
    }
    // A queued rocket can still be stopped. A projectile in flight cannot.
    if (stance === 'silent') this.shots = this.shots.filter(s => s.age > 0 || s.source.stance !== 'silent');
  }

  command(units: Actor[], p: Point, focus: Actor | null = null, rush = false) {
    units = units.filter(a => a.side !== GUARD && a.spec.speed && canCommand(a) && !(focus && a.noFire));
    if (!units.length) return;
    // A formation shares the long route. Individual destinations become
    // relevant only near arrival, avoiding a full flood per soldier.
    const shared = units.length > 5;
    // A relocation or a new focus cancels only the unlaunched part of
    // an Apollo volley. Never emit rockets from the old launch position.
    for (const a of units) if (a.salvoEnd > this.time && (!focus || focus !== a.target)) {
      this.shots = this.shots.filter(s => s.age > 0 || s.source !== a);
      a.salvoEnd = 0;
    }
    const destinations = formation(units,p,this.paths,this.actors);
    for (const a of units) {
      const point = destinations.get(a)!;
      a.skillPoint = a.detour = null;
      a.stuck = a.dodge = a.passUntil = 0;
      if (a.spec.group === 4) a.patrol = { x:p.x, z:p.z };
      if (!a.side && a.cast && a.stance === 'hold') {
        a.cast = null;
        a.cooldown = 0;
      }
      a.stance = 'free';
      a.assisting = false;
      a.order = { x:point.x, z:point.z, focus: focus && canHit(a, focus) ? focus : null, rush,
        approach: shared ? this.paths.of(a.kind).snap(p) : undefined,
        center: focus ? undefined : { x:p.x, z:p.z } };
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

  private produce(a: Actor) {
    const k = a.queue[0];
    if (k && SPECS[k].group === 4 && this.count(a.side,k) >= this.capacity(a.side)) return;
    if (!k || a.upgrading || (a.production += STEP * a.spec.production / 100) < SPECS[k].seconds) return;
    if (SPECS[k].group === 4) {
      const slot = reserveBay(this,a.side,a);
      if (!slot) return;
      const jet = this.spawn(k,a.side,slot.runway.x,slot.runway.z);
      park(jet,slot.runway,slot.bay);
      a.queue.shift();
      a.production = 0;
      if (!a.side) this.notify(jet.spec.name + ' sẵn sàng tại Sân Bay');
      return;
    }
    const face = this.field.facing(a.side ? 1 : 0);
    // Distribute exits around each factory and prefer the front of the base.
    const p = this.vacancy(k,a,a.radius,face);
    if (!p) return;
    const unit = this.spawn(k, a.side, p.x, p.z);
    a.queue.shift();
    a.production = 0;
    if (a.rally) this.command([unit], a.rally);
    else {
      const home = this.field.homes[a.side ? 1 : 0];
      this.command([unit], { x: home.x + face*13, z: home.z + (unit.id % 9 - 4) * 1.85 });
    }
    if (a.side === 0) this.notify(SPECS[k].name + ' đã sẵn sàng', 1.5);
  }

  // Nearest free ground around a point for a new unit.
  vacancy(kind: Unit, from: Point, clear = 0, face = 1) {
    const box = footprint(kind,SPECS[kind].radius);
    box.sin = face;
    box.cos = 0;
    for (let i = 0; i < 72; i++) {
      const rad = clear + Math.max(1.85,box.bound) + Math.floor(i / 12) * 1.7;
      const theta = i * 2.4;
      const p = { x: from.x + face * rad * Math.cos(theta), z: from.z + rad * Math.sin(theta) };
      if (Math.abs(p.x) > X - 1.5 || Math.abs(p.z) > Z - 1.5 || !this.paths.of(kind).open(p.x, p.z) ||
          !this.contacts.vacant(this.actors,p,box,layerOf(SPECS[kind]))) continue;
      return p;
    }
    return null;
  }

  updateIncome() {
    for (const side of [0, 1] as const) {
      const hq = this.hqs[side];
      let income = hq && ready(hq) ? hqIncome(hq.spec,hq.tier) : 0;
      for (const r of this.relays) if (r.owner === side) income += SITE_INCOME;
      this.armies[side].income = income;
    }
  }

  private supportHealing() {
    for (const side of [0, 1] as const) {
      const workshops = this.actors.filter(a => a.side === side && a.spec.heal && ready(a));
      for (const a of this.actors) {
        if (a.side !== side || !ready(a)) continue;
        if (a.spec.group === 4 || a.repairing || a.hp >= a.spec.hp || (a.spec.speed && !a.spec.air)) continue;
        let heal = 0;
        for (const w of workshops) {
          if (a === w || (a.spec.air ? w.kind !== 'runway' : w.kind !== 'yard')) continue;
          if (dist2(a, w) <= w.spec.repairRange ** 2) heal = Math.max(heal, w.spec.heal);
        }
        a.hp = Math.min(a.spec.hp, a.hp + heal * STEP * 6);
      }
    }
  }

  private gather() {
    for (const c of this.crates) {
      if (c.respawn > this.time) continue;
      let mask = 0;
      for (const a of this.actors) if (a.side !== GUARD && a.spec.speed && !a.spec.air && dist2(a,c) < 2.5 ** 2)
        mask |= 1 << a.side;
      if (!mask) c.control = 0;
      if (mask !== 1 && mask !== 2) continue;
      const side = mask === 1 ? 0 : 1;
      const hq = this.hqs[side];
      c.control += (side ? -1 : 1) * (hq && ready(hq) ? 1.2 : 1) * .1;
      if (Math.abs(c.control) < 1 - 1e-6) continue;
      c.control = 0;
      c.respawn = this.time + 120;
      if (this.goal.type === 'supply') this.score[side]++;
      if (!hq) {
        // A raid cannot spend supplies. Its crates patch up the column.
        for (const a of this.actors) if (a.side === side && a.spec.speed && dist2(a,c) < 16**2)
          a.hp = Math.min(a.spec.hp,a.hp+a.spec.hp*.3);
        if (!side) this.notify('Thùng quân y • +30% máu');
        continue;
      }
      this.armies[side].cash += 120;
      if (!side) this.notify('Thu gom thùng • +120');
    }
  }

  private capture() {
    for (const site of this.relays) {
      // Require an uninterrupted five seconds of exclusive presence.
      // Recapture uses the same timer and replaces the owner atomically.
      if (site.guards.some(alive)) continue;
      let mask = 0;
      for (const a of this.actors) if (a.side !== GUARD && a.spec.speed && alive(a) &&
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
      if (!side || observed) this.notify(side ? 'Địch chiếm cứ điểm' : 'Đã chiếm cứ điểm' + (this.hqs[0] ? ' • +' + SITE_INCOME + '/phút' : ''));
    }
  }

  updateVision() {
    for (const map of this.scouts) map.begin();
    for (const a of this.actors) if (a.side !== GUARD && ready(a))
      this.scouts[a.side].reveal(a,sightOf(a));
    for (const site of this.relays) if (site.owner === 0 || site.owner === 1)
      this.scouts[site.owner].reveal(site,SITE_SIGHT);
    const guards = this.actors.filter(a => a.side === GUARD && ready(a));
    for (const a of this.actors) {
      const hide = a.kind === 'lynx' ? 5 : a.kind === 'owl' ? 6 : 0;
      a.hidden = !!hide && this.time - a.lastFire >= hide && this.time >= a.exposed &&
        this.land.inForest(a.x,a.z);
      a.vision = 0;
      for (const observer of a.hidden ? this.actors : guards) {
        if (seenBy(a,observer.side) || !ready(observer)) continue;
        const reach = a.hidden ? Math.min(detectionOf(observer,this.time),sightOf(observer)) : sightOf(observer);
        if (reach && dist2(a,observer) <= reach*reach &&
            (observer.side === GUARD || this.scouts[observer.side].state(a) === LIT))
          a.vision |= 1 << observer.side;
      }
    }
    this.recordSightings();
  }

  private recordSightings() {
    // Use the current position between mask refreshes. Fast aircraft can
    // cross the boundary in a single step and buildings may finish or die.
    for (const a of this.actors) {
      if (!this.lit(a)) a.vision &= ~1;
      else if (!a.hidden) a.vision |= 1;
      if (this.scouts[1].state(a) !== LIT) a.vision &= ~2;
      else if (!a.hidden) a.vision |= 2;
      if (a.side !== 1 || !a.spec.size || !visible(a)) continue;
      if (alive(a)) this.recon.remember(a,this.time);
      else this.recon.buildings.delete(a.id);
    }
    this.recon.forgetVisible(this.time);
  }

  // Share only first-hand sightings. Hearing a report does not turn the
  // recipient into a new scout five cells farther down the line.
  private nearbySpotters(a: Actor) {
    const list = this.spotters;
    list.length = 0;
    for (const ally of this.actors) {
      if (ally !== a && ally.side === a.side && ready(ally) && dist2(a,ally) <= SUPPORT_RANGE**2)
        list.push(ally);
    }
    return list;
  }

  private acquire(a: Actor, moving: boolean) {
    const focus = a.order?.focus;
    if (focus && (!alive(focus) || !seenBy(focus,a.side))) {
      a.order!.focus = null;
      a.target = null;
      a.scanAt = 0;
    }
    const rush = !!a.order?.rush;
    const pursue = !!a.spec.speed && a.stance === 'free' && !rush;
    const airFirst = isAA(a.kind);
    if (a.order?.focus && (!a.side || !airFirst)) return a.order.focus;
    if (rush && !a.spec.mobile) return null;
    const sight = sightOf(a,moving);
    const current = a.target;
    if (current) {
      const range = rangeOf(a,current,rush);
      const reach = pursue ? Math.max(sight,range) : range;
      const d = dist2(a,current);
      if (!alive(current) || !seenBy(current,a.side) ||
          (!(pursue && a.assisting) && d > (reach + current.radius)**2)) {
        a.target = null;
        a.assisting = false;
        a.scanAt = 0;
      } else if (artillery(a.kind) && d <= (range+current.radius)**2) {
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
            dist2(a.guardPost,b) > world(8)**2) continue;
        const d = dist2(a,b);
        const inRange = d <= (rangeOf(a,b,rush) + b.radius)**2;
        if (!inRange && !pursue) continue;
        const ownSight = b.hidden ? Math.min(sight,detectionOf(a,this.time)) : sight;
        const needsScout = !inRange && d > ownSight**2;
        if (needsScout && !(a.assisting && a.target === b)) {
          spotters ??= this.nearbySpotters(a);
          if (!spotters.some(u => {
            const r = b.hidden ? Math.min(sightOf(u),detectionOf(u,this.time)) : sightOf(u);
            return r > 0 && dist2(u,b) <= r*r;
          }) && (b.hidden || !this.relays.some(r => r.owner === a.side &&
            dist2(a,r) <= SUPPORT_RANGE**2 && dist2(r,b) <= SITE_SIGHT**2))) continue;
        }
        const score = d / (CELL * CELL) + (b.spec.gun ? 0 : 130) + (inRange ? 0 : 600)
          + (a.spec.airDefense && b.spec.group === 4 ? 1000 : 0)
          - (airFirst && b.spec.air && inRange ? 2000 : 0);
        if (score < best) { best = score; chosen = b; assist = !inRange && (needsScout || (a.assisting && a.target === b)); }
      }
      a.target = chosen;
      a.assisting = assist;
    }
    if (a.order?.focus && !(a.target?.spec.air && dist2(a,a.target) <= (rangeOf(a,a.target,rush) + a.target.radius) ** 2))
      return a.order.focus;
    return a.target;
  }

  private walk(a: Actor, target: Actor | null) {
    const goal = target ?? a.order!, ground = this.paths.of(a.kind);
    if (!target && a.order?.route?.length && dist2(a, goal) < 3.4 ** 2) {
      const dest = a.order.route.shift()!;
      Object.assign(a.order, a.spec.air ? dest : ground.snap(dest));
      a.navigateAt = 0;
    }
    if (!target && !a.order?.route?.length && dist2(a, goal) < .55 ** 2) { a.order = a.detour = null; return; }
    if (!a.next || a.navigateAt <= this.time || dist2(a, a.next) < .22) {
      // Once the group reaches the approach, let each member spread to its
      // own destination even if its slot lies outside the approach radius.
      if (!target && a.order?.approach && dist2(a,a.order.approach) <= 18**2)
        a.order.approach = undefined;
      const dest = target ?? a.order?.approach ?? goal;
      const step = a.spec.air ? goal : ground.waypoint(a, dest, !!a.next);
      // Busy with other routes in this step. Hold the course and ask again.
      if (step) {
        a.next = step;
        a.navigateAt = this.time + .3 + (a.id % 5) * .02;
      }
    }
    if (a.detour && (this.time >= a.detourUntil || dist2(a,a.detour)<.36)) {
      a.detour = null;
      a.navigateAt = 0;
    }
    const next = a.detour ?? a.next!, turn = heading(a, next);
    // Ease up over the last stretch instead of stopping dead.
    const last = target || a.order?.route?.length ? 1 : clamp(.4 + Math.sqrt(dist2(a, goal)) * .4, .4, 1);
    const boost = a.boost > this.time+1e-6 ? a.kind === 'vulcan' ? 12 : a.kind === 'salamander' ? 1.25 : 1.2 : 1;
    const speed = Math.min(a.spec.speed * boost * (a.slow > this.time ? .85 : 1) * last * STEP, Math.sqrt(dist2(a, next)));
    // Only the wish. Contacts turns the hull and moves it.
    a.pushX = Math.sin(turn) * speed;
    a.pushZ = Math.cos(turn) * speed;
    a.moving = true;
  }

  // Swing the weapon towards a bearing. Returns how far off it was.
  private track(a: Actor, bearing: number) {
    const turn = shortTurn(bearing - a.aim);
    a.aim += clamp(turn, -STEP * 7, STEP * 7);
    return turn;
  }

  private engage(a: Actor, previousMove: boolean): void {
    if (a.spec.group === 4) { sortie(this,a); return; }
    if (a.stance === 'silent') return;
    if (a.noFire) {
      if (a.order) this.walk(a,null);
      this.track(a,a.yaw);
      return;
    }
    if (a.skillPoint) {
      const p = a.skillPoint, d = Math.sqrt(dist2(a,p));
      if (d <= a.spec.range) cast(this,a,p);
      else {
        if (a.detour && (this.time >= a.detourUntil || dist2(a,a.detour)<.36)) a.detour = null;
        const toward = a.detour ?? p;
        const step = Math.min(a.spec.speed*STEP,d-a.spec.range+.001);
        const turn = heading(a,toward);
        a.pushX = Math.sin(turn)*step;
        a.pushZ = Math.cos(turn)*step;
        a.moving = true;
        this.track(a,a.yaw);
      }
      return;
    }
    if (a.salvoEnd > this.time) return;
    const previous = a.target;
    const target = this.acquire(a,previousMove);
    if (previous !== target) {
      a.next = a.detour = null;
      a.navigateAt = 0;
      a.locked = 0;
    }
    a.target = target;
    const movingFire = a.spec.mobile;
    // A direct move takes precedence even over a Jaguar's siege bonus.
    const siege = !a.order?.rush && a.kind === 'jaguar' && target && dist2(a,target) <= (rangeOf(a,target,false)+target.radius)**2;
    const travel = a.order && !a.order.focus && (a.order.rush || (movingFire && !a.side && !siege && !a.assisting));
    const inRange = target && dist2(a, target) <= (rangeOf(a,target,!!previousMove && !siege) + target.radius) ** 2;
    if (a.spec.speed && a.stance === 'free') {
      if (travel) this.walk(a,null);
      else if (!inRange && (target || a.order)) {
        if (target && a.kind === 'vulcan' && a.boostReady <= this.time && dist2(a,target) <= (a.spec.sight + target.radius) ** 2) {
          a.boostReady = this.time + 8;
          a.boost = this.time + .55;
          if (visible(a)) this.effects.push({ type: 'jump', x:a.x, z:a.z, y:.3, size:1, side:a.side });
        }
        this.walk(a,target);
      }
    }
    // A focus on a fighter steers the unit and its launcher, but leaves
    // the guns free to engage a different enemy on the ground or in a heli.
    const gunTarget = a.spec.airDefense ? batteryTarget(this,a,false) : target;
    a.gunElevated = !!gunTarget?.spec.air;
    const facing = gunTarget ?? target;
    const turn = this.track(a,facing ? heading(a,facing) : a.yaw);
    if (!gunTarget || dist2(a,gunTarget) > (rangeOf(a,gunTarget)+gunTarget.radius)**2 ||
        (a.moving && !movingFire) || a.lift > 0) {
      a.locked = 0;
      return;
    }
    a.locked += STEP;
    // A stable target can be aimed at during the last part of a reload.
    const setup = artillery(a.kind) ? ARTILLERY_AIM : a.kind === 'artemis' ? .5 : a.kind === 'owl' ? .25 : 0;
    if (a.reload <= 0 && a.locked >= setup && Math.abs(turn) < .21) fire(this,a,gunTarget);
  }

  step() {
    if (this.winner != null) return;
    this.time += STEP;
    this.paths.refresh();
    for (const building of this.attacked) if (this.time - building.lastHit >= 4) this.attacked.delete(building);
    if (++this.tick % 6 === 0) {
      this.gather();
      this.supportHealing();
      this.updateVision();
    }
    if (this.tick % this.ai.cadence === 0) this.enemy.think();
    for (const army of this.armies) army.cash += army.income * STEP / 60;
    for (const a of this.actors) {
      if (this.winner != null) break;
      if (!alive(a)) continue;
      a.oldX = a.x; a.oldZ = a.z;
      a.oldAim = a.aim; a.oldYaw = a.yaw;
      a.pushX = a.pushZ = 0;
      const moving = a.moving;
      a.moving = false;
      a.hit = Math.max(0, a.hit - STEP);
      a.kick = Math.max(0, a.kick - STEP * 4);
      a.reload = a.reload > 0 ? a.reload - STEP : 0;
      if (a.burner) {
        advanceBurn(this,a);
        if (!alive(a)) continue;
      }
      if (a.build || a.upgrading) {
        if (a.build > 0) {
          a.build = Math.max(0, a.build - STEP);
          if (!a.build && a.spec.zone) {
            this.grid.rebuild(this.actors);
            if (!a.side) this.notify('Xưởng Xây Dựng sẵn sàng • Vùng xây ' + zoneText(a.spec.zone));
          }
          a.hp = Math.min(a.spec.hp, a.hp + a.spec.hp * .8 * STEP / a.buildTime);
        } else {
          a.upgrading = Math.max(0, a.upgrading - STEP);
          if (!a.upgrading) {
            a.tier++;
            if (a.kind === 'hq') this.updateIncome();
            if (!a.side) this.notify(a.spec.name + ' đã lên cấp ' + a.tier);
          }
        }
        if (!a.build && !a.upgrading && visible(a))
          this.effects.push({ type: 'built', x: a.x, y: 0, z: a.z, size: a.radius, side: a.side });
        if (a.build) continue;
      }
      this.recover(a);
      if (advanceCombat(this,a)) continue;
      if (a.queue.length) this.produce(a);
      if (a.spec.gun && a.kind !== 'super') this.engage(a,moving);
    }
    this.contacts.move(this.actors,this.paths,this.time,STEP);
    for (const a of this.actors) {
      a.stepX = a.x-a.oldX;
      a.stepZ = a.z-a.oldZ;
      if (a.spec.group === 4) flightCost(a);
    }
    advanceShots(this);
    this.recordSightings();
    this.capture();
    if (this.tick % 6 === 0) judge(this,6*STEP);
    let dead = false, changed = false;
    for (const a of this.actors) if (!alive(a)) {
      dead = true;
      if (a.kind === 'atlas' && a.side !== GUARD) this.armies[a.side].atlas = null;
      if (!a.spec.speed) changed = true;
    }
    if (dead) {
      this.actors = this.actors.filter(alive);
      this.updateVision();
    }
    if (changed) this.obstacles();
  }
}
