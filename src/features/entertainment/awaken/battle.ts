import {
  BRIDGES, BUILD_LIMIT, CELL, CRATES, HOME, HQ_CAP, HQ_INCOME, GUARD, SITE_RADIUS, SITE_SIGHT, SITE_INCOME, CAPTURE_TIME, RELAYS, ROSTER, SPECS, X, Z,
  altitude, artillery, ARTILLERY_AIM, SUPPORT_RANGE, clamp, dist2, heading, hqX, shortTurn, isAA, world,
  type Base, type Faction, type Gun, type Kind, type Point, type Profile, type Side, type Unit,
} from './arsenal';
import { difficulty, hqIncome, profile, rankOf, statsOf, type Career, type Levels } from './career';
import { Contacts, footprint, type Footprint } from './contacts';
import { ConstructionGrid, snapBuilding, zoneText } from './construction';
import { DARK, LIT, Recon } from './recon';
import { Paths } from './navigation';
import { Landscape } from './landscape';
import { advanceBurn, advanceCombat, advanceShots, batteryTarget, cast, combatState, detectionOf, domeActive, fire, rangeOf, type CombatState } from './combat';

export const STEP = 1 / 30;
const MAX_QUEUE = 5;
type Army = { atlas: Actor | null; cash: number; income: number; count: number; kills: number; losses: number };
export type Relay = Point & {
  guards: Actor[]; owner: Side | null;
  contender: Side | null; seconds: number; contested: boolean;
};
export const REPAIR_COST = .16;
export const PEACE_TIME = 6;
export const repairWait = (a: Actor, time: number) => Math.max(0,Math.ceil(a.lastHit+PEACE_TIME-time-1e-6));
export const sightOf = (a: Actor, moving = a.moving) => a.spec.sight + (a.kind === 'dragonfly' && !moving ? world(3) : 0);
export type StopOrder = 'hold' | 'silent';
export type Order = Point & { focus: Actor | null; rush: boolean; route?: Point[]; approach?: Point };
export type Actor = Point & CombatState & {
  id: number; side: Side; faction: Faction; kind: Kind; spec: Profile; radius: number; box: Footprint;
  tier: number; stance: 'free' | StopOrder; assisting: boolean; guardPost: Point | null; upgrading: number; buildTime: number;
  hp: number; build: number; queue: Unit[]; production: number; rally: Point | null;
  oldX: number; oldZ: number; stepX: number; stepZ: number; yaw: number; aim: number; oldYaw: number; oldAim: number; moving: boolean;
  stride: number; kick: number; hit: number; reload: number; vision: number; repairing: boolean;
  order: Order | null; target: Actor | null; next: Point | null; navigateAt: number;
  scanAt: number; pushX: number; pushZ: number;
};
export type Shot = Point & {
  gun: Gun; side: Side; fromX: number; fromZ: number; fromY: number; y: number;
  toX: number; toZ: number; toY: number; arc: number; age: number; duration: number;
  damage: number; splash: number; target: Actor | null;
  source: Actor; pierce: number; bend: number;
  mode: 'aimed' | 'guided' | 'area'; miss: boolean; speed: number; launchRange: number;
};
export type Impact = Point & {
  type: 'shot' | 'impact' | 'ruin' | 'built' | 'shield' | 'flare' | 'jump'; y: number; gun?: Gun; size: number; side: Side; wreck?: Actor; bearing?: number; vertical?: boolean;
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
  const t = clamp(shot.mode === 'guided' ? delay/STEP : (shot.age + delay) / shot.duration, 0, 1);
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

  readonly land = new Landscape();
  readonly paths = new Paths(this.land);
  readonly grid = new ConstructionGrid(this.land);
  private contacts = new Contacts();
  readonly armies = [team(), team()];
  readonly hqs: Actor[] = [];
  readonly factions: Faction[];
  readonly rankBonus: number;
  readonly relays: Relay[] = RELAYS.map(p => ({
    ...p, guards: [], owner: null, contender:null, seconds:0, contested:false,
  }));
  readonly crates = CRATES.map(p => ({ ...p, control: 0, respawn: 0 }));
  actors: Actor[] = [];
  shots: Shot[] = [];
  effects: Impact[] = [];
  time = 0;
  winner: Side | null = null;
  alert = '';
  alertUntil = 0;
  readonly attacked = new Set<Actor>();
  private spotters: Actor[] = [];
  private serial = 0;
  private tick = 0;
  private wave = 0;
  private firstLane: number;
  private nextWave: number;
  readonly ai: ReturnType<typeof difficulty>;
  private tech: Career['upgrades'][];
  captured = false;
  globalRally: Point | null = null;
  private aiChoice = 0;

  constructor(career: Career) {
    this.firstLane = career.wins % BRIDGES.length;
    this.factions = [career.faction, career.faction === 'kc' ? 'ld' : 'kc'];
    const rank = rankOf(career.stars).index;
    this.rankBonus = rank * 3;
    this.ai = difficulty(rank);
    this.tech = [career.upgrades, {}];
    this.nextWave = this.ai.opening;
    for (const side of [0, 1] as const) {
      const sign = side ? -1 : 1, units = ROSTER[this.factions[side]];
      const put = (k: Kind, offset: number, z: number) => {
        const p = { x: (offset - HOME) * sign, z: z * sign };
        const at = SPECS[k].size ? snapBuilding(k as Base,p) : p;
        return this.spawn(k,side,at.x,at.z);
      };
      this.hqs.push(put('hq', 0, 0));
      put('barracks', 0, -6);
      put('tower', 12, 0);
      put(units[3], 6, -2);
      put(units[3], 8, -5);
      put(units[0], 6, 2);
      put(units[0], 5, 3.5);
      put(units[0], 7, 4);
    }
    // A mirrored garrison per objective. These units share neither
    // population nor upgrades nor orders with either army.
    for (const site of this.relays) {
      const guard = (kind: Unit,x: number,z: number) => {
        const a = this.spawn(kind,GUARD,x,site.z+z);
        a.stance = 'hold';
        a.guardPost = site;
        a.aim = a.oldAim = a.yaw = a.oldYaw = x < 0 ? -Math.PI/2 : Math.PI/2;
        site.guards.push(a);
      };
      for (const dir of [-1,1]) {
        guard('ares',dir*5.3,-3.3);
        guard('scorpion',dir*5.3,3.3);
        guard('armadillo',dir*4,0);
      }
      guard('zeus',0,-4.8);
      guard('porcupine',0,4.8);
      guard('dragonfly',0,0);
    }
    this.obstacles();
    this.updateVision();
    this.updateIncome();
  }

  buildTime(side: Side, kind: Kind) {
    const yards = this.actors.filter(a => a.side === side && a.kind === 'yard' && ready(a)).length;
    return SPECS[kind].seconds * (1 - .15 * Math.min(3, yards));
  }

  private spawn(kind: Kind, side: Side, x: number, z: number, building = false) {
    if (side === 1 && !this.tech[side][kind]) {
      const levels: Levels = {};
      for (const key of statsOf(kind)) levels[key] = this.ai.tech;
      this.tech[side][kind] = levels;
    }
    const faction = side === GUARD ? SPECS[kind].faction! : this.factions[side];
    const spec = profile(kind, this.tech[side]?.[kind], faction);
    const yaw = side ? -Math.PI / 2 : Math.PI / 2;
    const buildTime = building ? this.buildTime(side, kind) : 0;
    const actor: Actor = {
      box: footprint(kind,spec.radius), ...combatState(kind, spec), faction, buildTime, upgrading: 0,
      id: ++this.serial, side, kind, spec, x, z, oldX: x, oldZ: z, stepX:0, stepZ:0, radius: spec.radius,
      tier: 1, stance: 'free', assisting: false, guardPost: null, hp: spec.hp * (building ? .2 : 1), build: buildTime,
      yaw, aim: yaw, oldYaw: yaw, oldAim: yaw, stride: 0, moving: false, kick: 0, hit: 0, reload: 0, vision: 0, repairing: false,
      rally: !side && spec.production ? this.globalRally : null, queue: [], production: 0, target: null, order: null, next: null,
      navigateAt: 0, scanAt: 0, pushX: 0, pushZ: 0,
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

  private obstacles() {
    this.contacts.rebuild(this.actors,this.paths);
    this.grid.rebuild(this.actors);
  }

  notify(message: string, duration = 2.4) {
    this.alert = message;
    this.alertUntil = this.time + duration;
  }

  cap(side: Side) { return HQ_CAP[this.hqs[side].tier - 1] + this.rankBonus; }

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
    if (this.hqs[side].tier < spec.hq) return 'Cần HQ ' + spec.hq;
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
    const dest = this.paths.snap(point);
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
  private unitLimit(side: Side, kind: Unit) {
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
    if (spec.hq > this.hqs[side].tier) return 'Cần HQ ' + spec.hq;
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

  cancel(a: Actor) {
    const k = a.queue.pop();
    if (!k) return;
    this.armies[a.side].cash += SPECS[k].cost;
    if (!a.queue.length) a.production = 0;
  }

  repair(a: Actor) {
    if (!ready(a) || a.spec.speed || a.repairing || a.hp >= a.spec.hp) return 'Không thể sửa chữa';
    if (repairWait(a,this.time)) return 'Đợi 6 giây sau khi trúng đạn';
    if (this.armies[a.side].cash < REPAIR_COST) return 'Thiếu tiếp tế';
    a.repairing = true;
    return '';
  }

  private recover(a: Actor) {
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

  upgrade(a: Actor) {
    const job = upgradeOf(a);
    if (!ready(a) || !job || a.upgrading) return 'Không thể nâng cấp';
    if (a.kind !== 'hq' && this.hqs[a.side].tier < requiredHQ(a)) return 'Cần HQ ' + requiredHQ(a);
    if (a.queue.length) return 'Chờ sản xuất xong hoặc hủy hàng chờ';
    if (this.armies[a.side].cash < job[0]) return 'Thiếu tiếp tế';
    this.armies[a.side].cash -= job[0];
    a.upgrading = job[1];
    return '';
  }

  halt(units: Actor[], stance: StopOrder) {
    for (const a of units) {
      if (a.side || !a.spec.speed || !alive(a)) continue;
      a.stance = stance;
      a.order = a.next = null;
      a.assisting = a.moving = false;
      a.oldX = a.x; a.oldZ = a.z;
      a.pushX = a.pushZ = a.stepX = a.stepZ = 0;
      a.scanAt = a.navigateAt = a.passUntil = 0;
      if (a.kind === 'vulcan') a.boost = a.lift = 0;
      if (stance === 'silent' || !a.target || dist2(a,a.target) > (rangeOf(a,a.target)+a.target.radius)**2) {
        a.target = null;
        a.locked = 0;
      }
      if (stance === 'silent') {
        if (a.cast) { a.cast = null; a.cooldown = 0; }
        a.flameEnd = a.flameTick = a.salvoEnd = 0;
        a.kick = 0;
        a.gunElevated = false;
      }
    }
    // A queued rocket can still be stopped. A projectile in flight cannot.
    if (stance === 'silent') this.shots = this.shots.filter(s => s.age > 0 || s.source.stance !== 'silent');
  }

  command(units: Actor[], p: Point, focus: Actor | null = null, rush = false) {
    // A formation shares the long route. Individual destinations become
    // relevant only near arrival, avoiding a full flood per soldier.
    const approach = units.length > 5 ? this.paths.snap(p) : undefined;
    // A relocation or a new focus cancels only the unlaunched part of
    // an Apollo volley. Never emit rockets from the old launch position.
    for (const a of units) if (a.salvoEnd > this.time && (!focus || focus !== a.target)) {
      this.shots = this.shots.filter(s => s.age > 0 || s.source !== a);
      a.salvoEnd = 0;
    }
    const spacing = [0,0], counts = [0,0];
    for (const a of units) if (a.spec.speed) {
      const layer = Number(a.spec.air);
      spacing[layer] = Math.max(spacing[layer],Math.max(a.box.width,a.box.length)*1.25 + .18);
    }
    for (const a of units) {
      if (a.side === GUARD || !a.spec.speed || !alive(a)) continue;
      const layer = Number(a.spec.air), index = counts[layer]++;
      const angle = index * 2.4, dist = spacing[layer] * Math.sqrt(index);
      const point = {
        x: clamp(p.x + Math.cos(angle) * dist, -X + 1.6, X - 1.6),
        z: clamp(p.z + Math.sin(angle) * dist, -Z + 1.6, Z - 1.6),
      };
      if (!a.side && a.cast && a.stance === 'hold') {
        a.cast = null;
        a.cooldown = 0;
      }
      a.stance = 'free';
      a.assisting = false;
      a.order = { ...(a.spec.air ? point : this.paths.snap(point)), focus: focus && canHit(a, focus) ? focus : null, rush, approach };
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
    const box = footprint(k,SPECS[k].radius);
    box.sin = a.side ? -1 : 1;
    box.cos = 0;
    // Distribute exits around each factory and prefer the front of the base.
    for (let i = 0; i < 48; i++) {
      const rad = a.radius + Math.max(1.85,box.bound) + Math.floor(i / 12) * 1.7;
      const theta = i * 2.4;
      const p = { x: a.x + (a.side ? -1 : 1) * rad * Math.cos(theta), z: a.z + rad * Math.sin(theta) };
      if (Math.abs(p.x) > X - 1.5 || Math.abs(p.z) > Z - 1.5 || !this.paths.open(p.x, p.z) ||
          !this.contacts.vacant(this.actors,p,box,SPECS[k].air)) continue;
      const unit = this.spawn(k, a.side, p.x, p.z);
      a.queue.shift();
      a.production = 0;
      if (a.rally) this.command([unit], a.rally);
      else {
        const dz = (unit.id % 9 - 4) * 1.85;
        this.command([unit], { x: hqX(a.side) + (a.side ? -13 : 13), z: dz });
      }
      if (a.side === 0) this.notify(SPECS[k].name + ' đã sẵn sàng', 1.5);
      return;
    }
  }

  private updateIncome() {
    for (const side of [0, 1] as const) {
      const hq = this.hqs[side];
      let income = ready(hq) ? hqIncome(hq.spec,hq.tier) : 0;
      for (const r of this.relays) if (r.owner === side) income += SITE_INCOME;
      this.armies[side].income = income;
    }
  }

  private supportHealing() {
    for (const side of [0, 1] as const) {
      const workshops = this.actors.filter(a => a.side === side && a.spec.heal && ready(a));
      for (const a of this.actors) {
        if (a.side !== side || !ready(a)) continue;
        if (a.repairing || a.hp >= a.spec.hp || (a.spec.speed && !a.spec.air)) continue;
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
      c.control += (side ? -1 : 1) * (ready(this.hqs[side]) ? 1.2 : 1) * .1;
      if (Math.abs(c.control) < 1 - 1e-6) continue;
      this.armies[side].cash += 120;
      c.control = 0;
      c.respawn = this.time + 120;
      if (!side) this.notify('Thu gom thùng • +120 tiếp tế');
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
      if (!side || observed) this.notify(side ? 'Địch chiếm cứ điểm' : 'Đã chiếm cứ điểm • +' + SITE_INCOME + '/phút');
    }
  }

  private updateVision() {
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
    const fighter = a.spec.group === 4;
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
          - (airFirst && b.spec.air && inRange ? 2000 : 0)
          - (fighter ? b.spec.air ? 1200 : b.spec.group === 1 || b.spec.group === 2 ? 550 : 0 : 0);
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
    const goal = target ?? a.order!;
    if (!target && a.order?.route?.length && dist2(a, goal) < 3.4 ** 2) {
      const dest = a.order.route.shift()!;
      Object.assign(a.order, a.spec.air ? dest : this.paths.snap(dest));
      a.navigateAt = 0;
    }
    if (!target && !a.order?.route?.length && dist2(a, goal) < (.4 + a.radius * .86) ** 2) { a.order = null; return; }
    if (!a.next || a.navigateAt <= this.time || dist2(a, a.next) < .22) {
      // Once the group reaches the approach, let each member spread to its
      // own destination even if its slot lies outside the approach radius.
      if (!target && a.order?.approach && dist2(a,a.order.approach) <= 18**2)
        a.order.approach = undefined;
      const dest = target ?? a.order?.approach ?? goal;
      a.next = a.spec.air ? goal : this.paths.waypoint(a, dest);
      a.navigateAt = this.time + .35;
    }
    const turn = heading(a, a.next);
    a.yaw += clamp(shortTurn(turn - a.yaw), -STEP * 6, STEP * 6);
    const boost = a.boost > this.time+1e-6 ? a.kind === 'vulcan' ? 12 : a.kind === 'salamander' ? 1.25 : 1.2 : 1;
    const speed = Math.min(a.spec.speed * boost * (a.slow > this.time ? .85 : 1) * STEP, Math.sqrt(dist2(a, a.next)));
    a.pushX += Math.sin(turn) * speed;
    a.pushZ += Math.cos(turn) * speed;
    a.stride += speed;
    a.moving = true;
  }

  private sortie(a: Actor, target: Actor | null) {
    if (a.stance !== 'free' && !a.landed) {
      // Stationary fighters can pivot but cannot start an attack pass
      // or leave for a runway until given a new order.
      if (target && a.ammo && a.stance === 'hold') {
        const turn = shortTurn(heading(a,target)-a.yaw);
        a.yaw += clamp(turn,-STEP*3,STEP*3);
        a.aim = a.yaw;
        if (Math.abs(turn) < .21 && a.reload <= 0 && dist2(a,target) <= (a.spec.range+target.radius)**2) {
          fire(this,a,target);
          a.ammo--;
        }
      }
      return;
    }
    if (!a.ammo) {
      // Reserve two separate parking spots per surviving runway. An excess
      // fighter waits until a strip is rebuilt or another slot is released.
      let slot = 0;
      for (const unit of this.actors) {
        if (unit === a) break;
        if (unit.side === a.side && unit.spec.group === 4 && alive(unit)) slot++;
      }
      const strip = this.actors.filter(b => b.kind === 'runway' && b.side === a.side && ready(b))[slot >> 1];
      if (!strip) { a.landed = false; a.lift = 0; a.rearming = 0; return; }
      const point = { x: strip.x + (slot % 2 ? 1.35 : -1.35), z: strip.z };
      const remaining = Math.sqrt(dist2(a, point));
      // Approach along the strip, so a plane returning from the side
      // doesn't have to taxi through its parked neighbour.
      const across = (point.x-strip.x)*(a.x-strip.x) < 0;
      const gate = across
        ? {x:point.x, z:strip.z + (a.z<strip.z ? -5 : 5)} : point;
      a.lift = gate === point ? -4.11 * clamp(1 - remaining / 6,0,1) : 0;
      if (remaining > .16) {
        a.landed = false;
        a.yaw = a.aim = heading(a,gate);
        const rate = Math.min(1,STEP * a.spec.speed / Math.sqrt(dist2(a,gate)));
        a.pushX = (gate.x-a.x)*rate;
        a.pushZ = (gate.z-a.z)*rate;
        a.moving = true;
      } else {
        a.landed = true;
        a.x = point.x;
        a.z = point.z;
        a.lift = -4.11;
        a.aim = a.yaw = a.side ? Math.PI : 0;
        a.rearming += STEP * strip.spec.heal / SPECS.runway.heal;
        if (a.rearming >= 12) {
          a.ammo = 4;
          a.landed = false;
          a.rearming = 0;
          a.scanAt = 0;
        }
      }
      return;
    }
    a.lift = Math.min(0,a.lift+STEP*3.6);
    if (!target) {
      if (a.order) this.walk(a,null);
      a.aim = a.yaw;
      return;
    }
    const d = dist2(a,target);
    // Fly through the attack line, bank out, then turn in for another pass.
    if (d < 2.2 ** 2 && this.time >= a.passUntil) a.passUntil = this.time + 1.25;
    const run = a.passUntil > this.time;
    const waypoint = a.order && !a.order.focus && (a.order.rush || (!a.side && !a.assisting));
    if (waypoint) this.walk(a,null);
    else this.fly(a,run ? { x: a.x + Math.sin(a.yaw) * 5, z: a.z + Math.cos(a.yaw) * 5 } : target);
    a.aim = a.yaw;
    if (!run && a.reload <= 0 && d <= (a.spec.range + target.radius) ** 2 &&
        Math.abs(shortTurn(heading(a,target) - a.yaw)) < .48) {
      fire(this,a,target);
      a.ammo--;
    }
  }

  private fly(a: Actor, p: Point) {
    a.yaw += clamp(shortTurn(heading(a,p) - a.yaw), -STEP * 3, STEP * 3);
    a.pushX += Math.sin(a.yaw) * a.spec.speed * STEP;
    a.pushZ += Math.cos(a.yaw) * a.spec.speed * STEP;
    a.moving = true;
  }

  private engage(a: Actor, previousMove: boolean) {
    if (a.stance === 'silent') {
      if (a.landed) this.sortie(a,null);
      return;
    }
    if (a.salvoEnd > this.time) return;
    const previous = a.target;
    const target = a.ammo ? this.acquire(a,previousMove) : null;
    if (previous !== target) {
      a.next = null;
      a.navigateAt = 0;
      a.locked = 0;
    }
    a.target = target;
    if (a.spec.group === 4) { this.sortie(a, target); return; }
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
    const turn = shortTurn((facing ? heading(a,facing) : a.yaw) - a.aim);
    a.aim += clamp(turn, -STEP * 7, STEP * 7);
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

  private develop() {
    const hq = this.hqs[1], team = this.armies[1];
    const own = this.actors.filter(a => a.side === 1 && ready(a));
    const level = hq.tier, pace = 1 + this.ai.tech * .09;
    const elapsed = this.time * pace;
    const plan: [Base, number, number][] = [
      ['factory', 1, 10], ['yard', 1, 80],
      ['special', 1, 175], ['yard', 2, 181], ['bunker', 1, 200], ['yard', 3, 220], ['airfield', 1, 245],
      ['sam', 1, 280], ['yard', 4, 345], ['runway', 1, 390], ['super', 1, 860],
    ];
    let reserve = 0;
    const next = upgradeOf(hq);
    if (next && !hq.upgrading && elapsed > [0,130,340,615,850][level]) {
      reserve = next[0];
      if (!this.upgrade(hq)) return;
    }
    if (!reserve) for (const [kind, count, after] of plan) {
      const s = SPECS[kind];
      if (elapsed < after || level < s.hq || this.count(1,kind) >= count) continue;
      if (team.cash < s.cost) { reserve = s.cost; break; }
      if (team.count + s.qs > this.cap(1)) continue;
      if (this.actors.filter(a => a.side === 1 && a.build > 0).length >= BUILD_LIMIT) break;
      const zone = kind === 'yard' ? profile(kind,this.tech[1].yard,this.factions[1]).zone : 0;
      const p = this.grid.suggest(kind,hq,1,zone);
      if (!this.build(1,kind,p)) return;
    }
    const producers = own.filter(a => !a.queue.length && !a.upgrading && a.spec.production);
    if (!reserve) {
      const workshop = producers.filter(a => upgradeOf(a) && level >= requiredHQ(a)).sort((a,b) => a.tier - b.tier)[0];
      if (workshop) {
        reserve = upgradeOf(workshop)![0];
        if (!this.upgrade(workshop)) return;
      }
    }
    if (team.count >= Math.min(this.cap(1), this.ai.reserve + Math.floor(this.time / 10))) return;
    const roster = ROSTER[this.factions[1]];
    const aa = this.actors.some(a => !a.side && seenBy(a,1) && a.spec.air) && this.count(1,roster[6]) < 3;
    for (let j = aa ? -1 : 0; j < roster.length; j++) {
      const k = roster[j < 0 ? 6 : (j + this.aiChoice) % roster.length];
      const s = SPECS[k], producer = producers.find(a => a.kind === s.producer && a.tier >= s.tier);
      if (!producer || this.unitLimit(1,k) || s.group === 4 && this.fighters(1) >= this.capacity(1) ||
          this.reserved(1) + s.qs > this.cap(1) - (level === 5 && !this.count(1,'super') ? SPECS.super.qs : 0)) continue;
      if (team.cash < reserve + s.cost) break;
      if (!this.train(producer,k)) this.aiChoice = (this.aiChoice + Math.max(0,j) + 1) % roster.length;
      break;
    }
  }

  private takeObjective(army: Actor[]) {
    // Send a full patrol to unexplored sites. Only scout reports can
    // reduce the escort or prioritise a flag held by the other side.
    const patrol = army.filter(a => !a.order && !a.cast && a.spec.group !== 4 && a.x > HOME-28);
    if (patrol.length < 4) return false;
    const sites = this.relays.filter(site => site.owner !== 1 && !army.some(a =>
      dist2(a,site) <= SITE_RADIUS**2 || (a.order && dist2(a.order,site) <= SITE_RADIUS**2)));
    const observed = (r: Relay) => this.scouts[1].state(r) === LIT;
    const defenders = (r: Relay) => observed(r) ? r.guards.filter(a => alive(a) && seenBy(a,1)).length : r.guards.length;
    const score = (r: Relay) => defenders(r)*10 + (observed(r) && r.owner === 0 ? -3 : 0) + Math.abs(r.z)/Z;
    const site = sites.sort((a,b) => score(a)-score(b))[0];
    if (!site) return false;
    const guards = defenders(site);
    const size = guards ? Math.max(4,guards-1) : site.owner === 0 ? 4 : 2;
    if (patrol.length < size+2) return false;
    // Include anti-air and anti-vehicle fire before filling in the squad.
    const escort = patrol.find(a => isAA(a.kind)) ?? patrol.find(a => a.spec.factors[3]);
    const armor = patrol.find(a => a.spec.factors[1] >= 100 && a !== escort);
    if (guards && (!escort || !armor)) return false;
    const squad = new Set<Actor>();
    if (escort) squad.add(escort);
    if (armor) squad.add(armor);
    for (const unit of patrol) {
      if (squad.size >= size) break;
      squad.add(unit);
    }
    this.command([...squad],site);
    return true;
  }

  private brain() {
    const ai = this.ai;
    this.develop();
    for (const a of this.actors) if (a.side === 1 && ready(a) && !a.cast && a.cooldown <= 0) {
      if (a.kind === 'super') {
        const target = this.actors.find(b => !b.side && seenBy(b,1) && !b.spec.speed)
          ?? this.actors.find(b => !b.side && seenBy(b,1) && !b.spec.air);
        if (target) cast(this, a, target);
      } else if (a.spec.qs === 15 && a.target && !a.target.spec.air) cast(this, a, a.target);
    }
    const army = this.actors.filter(a => a.side === 1 && a.spec.speed);
    const intruder = this.actors.find(a => !a.side && seenBy(a,1) && a.x > HOME - 22);
    if (intruder) {
      const defense = army.filter(a => a.x > HOME - 31 && !a.order?.focus && canHit(a, intruder));
      this.command(defense, intruder, intruder);
      return;
    }
    if (this.time > 22 - ai.tech*2 && this.takeObjective(army)) return;
    if (this.time >= this.nextWave && army.length >= 4) {
      const group = army.filter(a => a.x > 5 && !a.order && !a.cast).slice(0, Math.min(army.length - 2, ai.size + this.wave * 2));
      if (group.length >= 2) {
        // Alternate crossings between missions and waves. Seasoned armies
        // split off a second approach. Sight-driven combat interrupts the
        // route without overwriting the next waypoint.
        const lanes = [1, 3];
        for (const [i,site] of this.relays.entries()) if (site.owner === 1) lanes.push(i*2);
        for (const [index, unit] of group.entries()) {
          const flank = ai.tech >= 3 && index % 3 === 2 ? 1 : 0;
          const lane = lanes[(this.firstLane + this.wave + flank) % lanes.length];
          const z = BRIDGES[lane] + (index % 3 - 1) * 1.45;
          this.command([unit], { x: 7, z });
          unit.order!.route = [{ x: -7, z }, { x: -HOME, z: 0 }];
        }
        this.wave++;
        this.nextWave = this.time + Math.max(22, ai.interval - this.wave * 2);
      }
    }
  }

  step() {
    if (this.winner != null) return;
    this.time += STEP;
    for (const building of this.attacked) if (this.time - building.lastHit >= 4) this.attacked.delete(building);
    if (++this.tick % 6 === 0) {
      this.gather();
      this.supportHealing();
      this.updateVision();
    }
    if (this.tick % this.ai.cadence === 0) this.brain();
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
    this.contacts.move(this.actors,this.paths);
    for (const a of this.actors) {
      a.stepX = a.x-a.oldX;
      a.stepZ = a.z-a.oldZ;
    }
    advanceShots(this);
    this.recordSightings();
    this.capture();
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
