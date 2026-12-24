import {
  BRIDGES, BUILD_LIMIT, CRATES, FORESTS, HOME, HQ_CAP, RELAYS, RIDGES, ROSTER, SPECS, X, Z,
  altitude, clamp, dist2, heading, hqX, shore, shortTurn, isAA,
  type Base, type Faction, type Gun, type Kind, type Point, type Profile, type Side, type Unit,
} from './arsenal';
import { difficulty, profile, rankOf, statsOf, type Career, type Levels } from './career';
import { Paths } from './navigation';
import { advanceCombat, advanceShots, cast, combatState, fire, rangeOf, type CombatState } from './combat';

export const STEP = 1 / 30;
const MAX_QUEUE = 5;
type Army = { cash: number; income: number; count: number; kills: number; losses: number };
export type Relay = Point & { control: number; owner: Side | null };
export type Order = Point & { focus: Actor | null; rush: boolean; route?: Point[]; approach?: Point };
export type Actor = Point & CombatState & {
  id: number; side: Side; faction: Faction; kind: Kind; spec: Profile; radius: number;
  tier: number; hold: boolean; upgrading: number; buildTime: number;
  hp: number; build: number; queue: Unit[]; production: number; rally: Point | null;
  oldX: number; oldZ: number; yaw: number; aim: number; oldYaw: number; oldAim: number; moving: boolean;
  stride: number; kick: number; hit: number; reload: number; seen: boolean;
  order: Order | null; target: Actor | null; next: Point | null; navigateAt: number;
  scanAt: number; pushX: number; pushZ: number;
};
export type Shot = Point & {
  gun: Gun; side: Side; fromX: number; fromZ: number; fromY: number; y: number;
  toX: number; toZ: number; toY: number; arc: number; age: number; duration: number;
  damage: number; splash: number; target: Actor | null; visible: boolean;
  source: Actor; pierce: number; bend: number;
};
export type Impact = Point & {
  type: 'shot' | 'impact' | 'ruin' | 'built' | 'shield' | 'flare' | 'jump'; y: number; gun?: Gun; size: number; side: Side;
};
export const alive = (a: Actor) => a.hp > 0;
export const ready = (a: Actor) => a.hp > 0 && a.build <= 0;
export const visible = (a: Actor) => a.side === 0 || a.seen;
export const canHit = (a: Actor, b: Actor) => a.kind !== 'super' && a.spec.factors[b.spec.group] > 0;
export const elevation = (a: Actor) => a.landed ? .16 : altitude(a.kind) + a.lift;
export const aimHeight = (a: Actor) => elevation(a) + a.spec.height * .56;
const team = (): Army => ({ cash: 580, income: 80, count: 0, kills: 0, losses: 0 });

export function snapBuilding(kind: Base, point: Point) {
  const offset = (SPECS[kind].size % 2) / 2;
  return { x: Math.round(point.x - offset) + offset, z: Math.round(point.z - offset) + offset };
}
export const upgradeOf = (a: Actor) => a.spec.upgrades?.[a.tier - 1];
export const requiredHQ = (a: Actor) => a.spec.hq + a.tier;
export const productionLeft = (a: Actor) => a.queue.length
  ? Math.max(0, (SPECS[a.queue[0]].seconds - a.production) * 100 / a.spec.production) : 0;

export function flight(shot: Shot, delay: number) {
  const t = clamp((shot.age + delay) / shot.duration, 0, 1);
  const dx = shot.toX - shot.fromX, dz = shot.toZ - shot.fromZ;
  const curve = 4 * t * (1 - t);
  const turn = shot.bend ? shot.bend * curve / (Math.hypot(dx, dz) || 1) : 0;
  shot.x = shot.fromX + dx * t - turn * dz;
  shot.z = shot.fromZ + dz * t + turn * dx;
  shot.y = shot.fromY + (shot.toY - shot.fromY) * t + shot.arc * curve;
}

export class Battle {
  readonly paths = new Paths();
  readonly armies = [team(), team()];
  readonly hqs: Actor[] = [];
  readonly factions: Faction[];
  readonly rankBonus: number;
  readonly relays: Relay[] = RELAYS.map(p => ({ ...p, control: 0, owner: null }));
  readonly crates = CRATES.map(p => ({ ...p, control: 0, respawn: 0 }));
  actors: Actor[] = [];
  shots: Shot[] = [];
  effects: Impact[] = [];
  time = 0;
  winner: Side | null = null;
  alert = '';
  alertUntil = 0;
  attackUntil = 0;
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
      const put = (k: Kind, offset: number, z: number) => this.spawn(k, side, (offset - HOME) * sign, z * sign);
      this.hqs.push(put('hq', 0, 0));
      put('barracks', .5, -7.5);
      put('mine', -7, 5);
      put('tower', 10, 1);
      put(units[3], 6, -2);
      put(units[3], 8, -5);
      put(units[0], 6, 2);
      put(units[0], 5, 3.5);
      put(units[0], 7, 4);
    }
    this.obstacles();
    this.updateVision();
    this.economy();
  }

  buildTime(side: Side, kind: Kind) {
    const yards = this.actors.filter(a => a.side === side && a.kind === 'yard' && ready(a)).length;
    return SPECS[kind].seconds * (1 - .15 * Math.min(3, yards));
  }

  private spawn(kind: Kind, side: Side, x: number, z: number, building = false) {
    if (side && !this.tech[side][kind]) {
      const levels: Levels = {};
      for (const key of statsOf(kind)) levels[key] = this.ai.tech;
      this.tech[side][kind] = levels;
    }
    const faction = this.factions[side], spec = profile(kind, this.tech[side][kind], faction);
    const yaw = side ? -Math.PI / 2 : Math.PI / 2;
    const buildTime = building ? this.buildTime(side, kind) : 0;
    const actor: Actor = {
      ...combatState(kind, spec), faction, buildTime, upgrading: 0,
      id: ++this.serial, side, kind, spec, x, z, oldX: x, oldZ: z, radius: spec.radius,
      tier: 1, hold: false, hp: spec.hp * (building ? .2 : 1), build: buildTime,
      yaw, aim: yaw, oldYaw: yaw, oldAim: yaw, stride: 0, moving: false, kick: 0, hit: 0, reload: 0, seen: false,
      rally: !side && spec.production ? this.globalRally : null, queue: [], production: 0, target: null, order: null, next: null,
      navigateAt: 0, scanAt: 0, pushX: 0, pushZ: 0,
    };
    this.actors.push(actor);
    this.armies[side].count += spec.qs;
    return actor;
  }

  private obstacles() {
    this.paths.rebuild(this.actors.filter(a => !a.spec.speed && alive(a)));
    for (const a of this.actors) {
      a.navigateAt = 0;
      if (a.spec.speed && !a.spec.air) {
        // A new foundation may cover a corner of a soldier's cell or a
        // previously issued destination. Keep both on the walkable grid.
        if (!this.paths.open(a.x, a.z)) Object.assign(a, this.paths.snap(a));
        if (a.order && !this.paths.open(a.order.x, a.order.z)) Object.assign(a.order, this.paths.snap(a.order));
      }
    }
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

  // The preview, placement check and occupied cells use the same footprint.
  cellError(side: Side, x: number, z: number) {
    if (Math.abs(x) > X - 2 || Math.abs(z) > Z - 2) return 'Ngoài biên chiến trường';
    if (Math.abs(x) < shore(z) + 2) return 'Không thể xây trên sông hoặc cầu';
    const p = { x, z };
    if (RIDGES.some(r => dist2(r, p) < (r.radius + 1.4) ** 2)) return 'Vướng vách núi';
    if (FORESTS.some(r => dist2(r,p) < (r.radius + .5) ** 2)) return 'Vướng rừng';
    if (this.crates.some(c => dist2(c,p) < 2.5 ** 2)) return 'Vướng điểm tiếp tế';
    if (RELAYS.some(r => dist2(r, p) < 5 ** 2)) return 'Cần chừa lối vào trạm tiếp tế';
    let covered = false;
    for (const a of this.actors) {
      if (a.spec.air) continue;
      if (a.side === side && a.spec.zone && ready(a) && dist2(a, p) <= a.spec.zone ** 2) covered = true;
      const distance = Math.max(Math.abs(a.x - x), Math.abs(a.z - z));
      if (!a.spec.speed && distance < a.radius + 2) return 'Cần cách nhà khác ít nhất 2 ô';
      if (a.spec.speed && distance < a.radius + .5) return 'Có quân trên nền xây';
    }
    return covered ? '' : 'Đặt toàn bộ nền trong vùng xây';
  }

  siteError(side: Side, kind: Base, p: Point) {
    const spec = SPECS[kind];
    if (this.hqs[side].tier < spec.hq) return 'Cần HQ ' + spec.hq;
    if (spec.qs && this.reserved(side) + spec.qs > this.cap(side)) return 'Cần 25 QS trống';
    if (this.count(side, kind) >= spec.limit!) return 'Đã đạt giới hạn công trình này';
    if (this.armies[side].cash < spec.cost) return 'Thiếu tiếp tế';
    if (this.actors.filter(a => a.side === side && a.build > 0).length >= BUILD_LIMIT) return 'Hai đội xây dựng đang bận';
    for (let i = 0; i < spec.size; i++) for (let j = 0; j < spec.size; j++) {
      const error = this.cellError(side, p.x - spec.radius + i + .5, p.z - spec.radius + j + .5);
      if (error) return error;
    }
    return '';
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

  trainError(side: Side, kind: Unit, a?: Actor) {
    const spec = SPECS[kind];
    if (spec.faction !== this.factions[side]) return 'Khác phe';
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
    const cost = Math.ceil((a.spec.hp - a.hp) * .16);
    if (a.hit > 0) return 'Đợi công trình ngừng trúng đạn';
    if (!ready(a) || a.spec.speed || this.armies[a.side].cash < cost) return 'Thiếu tiếp tế';
    this.armies[a.side].cash -= cost;
    a.hp = a.spec.hp;
    return '';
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

  command(units: Actor[], p: Point, focus: Actor | null = null, rush = false) {
    // A formation shares the long route. Individual destinations become
    // relevant only near arrival, avoiding a full flood per soldier.
    const approach = units.length > 5 ? this.paths.snap(p) : undefined;
    let index = 0;
    for (const a of units) {
      if (!a.spec.speed || !alive(a)) continue;
      const angle = index * 2.4, dist = 1.14 * Math.sqrt(index++);
      const point = {
        x: clamp(p.x + Math.cos(angle) * dist, -X + 1.6, X - 1.6),
        z: clamp(p.z + Math.sin(angle) * dist, -Z + 1.6, Z - 1.6),
      };
      a.hold = false;
      a.order = { ...(a.spec.air ? point : this.paths.snap(point)), focus: focus && canHit(a, focus) ? focus : null, rush, approach };
      a.target = null;
      a.navigateAt = a.scanAt = 0;
    }
  }

  private produce(a: Actor) {
    const k = a.queue[0];
    if (k && SPECS[k].group === 4 && this.count(a.side,k) >= this.capacity(a.side)) return;
    if (!k || a.upgrading || (a.production += STEP * a.spec.production / 100) < SPECS[k].seconds) return;
    // Distribute exits around each factory and prefer the front of the base.
    for (let i = 0; i < 24; i++) {
      const rad = a.radius + 1.85 + Math.floor(i / 12) * 1.7;
      const theta = i * 2.4;
      const p = { x: a.x + (a.side ? -1 : 1) * rad * Math.cos(theta), z: a.z + rad * Math.sin(theta) };
      if (Math.abs(p.x) > X - 1.5 || Math.abs(p.z) > Z - 1.5 || !this.paths.open(p.x, p.z) ||
          this.actors.some(b => !!b.spec.air === !!SPECS[k].air && dist2(b, p) < (b.radius + SPECS[k].radius) ** 2)) continue;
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

  private economy() {
    for (const side of [0, 1] as const) {
      let income = 0;
      const workshops = this.actors.filter(a => a.side === side && a.spec.heal && ready(a));
      for (const a of this.actors) {
        if (a.side !== side || !ready(a)) continue;
        income += a.spec.income;
        if (a.hp >= a.spec.hp || (a.spec.speed && !a.spec.air)) continue;
        let heal = 0;
        for (const w of workshops) {
          if (a === w || (a.spec.air ? w.kind !== 'runway' : w.kind !== 'yard')) continue;
          if (dist2(a, w) <= w.spec.repairRange ** 2) heal = Math.max(heal, w.spec.heal);
        }
        a.hp = Math.min(a.spec.hp, a.hp + heal * STEP * 6);
      }
      for (const r of this.relays) if (r.owner === side) income += 5 * 60;
      this.armies[side].income = income;
    }
  }

  private gather() {
    const speed = [1, 1];
    for (const a of this.actors) if (a.kind === 'mine' && ready(a)) speed[a.side] = 1.2;
    for (const c of this.crates) {
      if (c.respawn > this.time) continue;
      let mask = 0;
      for (const a of this.actors) if (a.spec.speed && !a.spec.air && dist2(a,c) < 2.5 ** 2)
        mask |= 1 << a.side;
      if (!mask) c.control = 0;
      if (mask !== 1 && mask !== 2) continue;
      const side = mask === 1 ? 0 : 1;
      c.control += (side ? -1 : 1) * speed[side] * .1;
      if (Math.abs(c.control) < 1 - 1e-6) continue;
      this.armies[side].cash += 120;
      c.control = 0;
      c.respawn = this.time + 120;
      if (!side) this.notify('Thu gom thùng • +120 tiếp tế');
    }
  }

  private capture() {
    for (const r of this.relays) {
      let ally = false, enemy = false;
      for (const a of this.actors) {
        if (!a.spec.speed || a.spec.air || dist2(a, r) > 4.4 ** 2) continue;
        if (a.side) enemy = true;
        else ally = true;
      }
      if (ally === enemy) continue;
      const old = r.owner;
      r.control = clamp(r.control + (ally ? 1 : -1) * .05, -1, 1);
      if (r.control >= 1) r.owner = 0;
      else if (r.control <= -1) r.owner = 1;
      else if ((r.control <= 0 && old === 0) || (r.control >= 0 && old === 1)) r.owner = null;
      if (r.owner === 0) this.captured = true;
      if (r.owner !== old) this.notify(r.owner === 0 ? 'Chiếm trạm • +5 tiếp tế/giây' :
        r.owner === 1 ? 'Địch đã chiếm một trạm' : 'Trạm tiếp tế mất quyền kiểm soát');
    }
  }

  private updateVision() {
    const emitters = this.actors.filter(a => a.kind === 'atlas' && ready(a));
    for (const a of this.actors) {
      a.covered = emitters.some(b => a.side === b.side && a !== b && dist2(a,b) <= 16);
      const hide = a.kind === 'lynx' ? 5 : a.kind === 'owl' ? 6 : 0;
      a.hidden = !!hide && this.time - a.lastFire >= hide && this.time >= a.exposed &&
        FORESTS.some(r => dist2(a,r) <= r.radius ** 2);
      a.seen = this.actors.some(b => b.side !== a.side && ready(b) &&
        dist2(a, b) <= (a.hidden ? b.spec.detect : b.spec.sight + a.radius) ** 2)
        || (!a.hidden && this.relays.some(r => r.owner != null && r.owner !== a.side && dist2(r, a) < 11 ** 2));
    }
  }

  private acquire(a: Actor) {
    const focus = a.order?.focus;
    if (focus && (!alive(focus) || !focus.seen)) {
      a.order!.focus = null;
      a.target = null;
    }
    const airFirst = isAA(a.kind) || (a.kind === 'atlas' && !!a.order?.rush);
    const fighter = a.spec.group === 4;
    if (a.order?.rush && !a.spec.mobile && a.kind !== 'atlas') return null;
    if (a.order?.focus && !airFirst) return a.order.focus;
    const range = rangeOf(a);
    const reach = a.spec.speed && !a.hold && !a.order?.rush ? Math.max(a.spec.sight, range) : range;
    if (a.target && (!alive(a.target) || !a.target.seen || dist2(a, a.target) > (reach + a.target.radius) ** 2)) {
      a.target = null;
    }
    if (a.scanAt <= this.time) {
      a.scanAt = this.time + .2 + (a.id % 5) * .023;
      let best = Infinity;
      a.target = null;
      for (const b of this.actors) {
        if (a.side === b.side || !b.seen || !alive(b) || !canHit(a, b)) continue;
        const d = dist2(a, b);
        if (d > (reach + b.radius) ** 2) continue;
        const inRange = d <= (rangeOf(a,b) + b.radius) ** 2;
        if (a.order?.rush && !a.spec.mobile && !b.spec.air) continue;
        if (!inRange && (a.hold || a.order?.rush)) continue;
        const score = d + (b.spec.gun ? 0 : 130) + (inRange ? 0 : 160)
          - (airFirst && b.spec.air && inRange ? 2000 : 0)
          - (fighter ? b.spec.air ? 1200 : b.spec.group === 1 || b.spec.group === 2 ? 550 : 0 : 0);
        if (score < best) { best = score; a.target = b; }
      }
    }
    if (a.order?.focus && !(a.target?.spec.air && dist2(a,a.target) <= (range + a.target.radius) ** 2))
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
      const via = !target && a.order?.approach;
      const dest = via && dist2(a,via) > 18**2 ? via : goal;
      a.next = a.spec.air ? goal : this.paths.waypoint(a, dest);
      a.navigateAt = this.time + .35;
    }
    const turn = heading(a, a.next);
    a.yaw += clamp(shortTurn(turn - a.yaw), -STEP * 6, STEP * 6);
    if (a.kind === 'mammoth' && a.fired && a.boostReady <= this.time) {
      a.boostReady = this.time + 15;
      a.boost = this.time + 3;
      a.fired = 0;
    }
    const boost = a.boost > this.time ? a.kind === 'vulcan' ? 12 : a.kind === 'salamander' ? 1.25 : 1.2 : 1;
    const speed = Math.min(a.spec.speed * boost * (a.slow > this.time ? .85 : 1) * STEP, Math.sqrt(dist2(a, a.next)));
    a.pushX += Math.sin(turn) * speed;
    a.pushZ += Math.cos(turn) * speed;
    a.stride += speed;
    a.moving = true;
  }

  private move() {
    // Soft separation allows vehicles to slide past each other at the bridges.
    const list = this.actors.filter(a => a.spec.speed && !a.landed && alive(a));
    list.sort((a,b) => a.x - b.x);
    let largest = 0;
    for (const a of list) largest = Math.max(largest,a.radius);
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        if (b.x - a.x > a.radius + largest + .16) break;
        if (a.spec.air !== b.spec.air || (a.spec.air && a.spec.group !== b.spec.group)) continue;
        const r = a.radius + b.radius + .16;
        const dx = a.x - b.x, dz = a.z - b.z;
        const d2 = dx * dx + dz * dz;
        if (d2 >= r * r) continue;
        const d = Math.sqrt(d2) || .01;
        const f = (r - d) * .21 / d;
        // Bias head-on traffic to its own right. Opposing flows can pass at
        // narrow crossings instead of pushing directly against one another.
        const pass = a.moving && b.moving && Math.cos(a.yaw - b.yaw) < -.4 ? .53 : 0;
        const x = d2 === 0 ? .1 : (dx - dz * pass) * f, z = (dz + dx * pass) * f;
        a.pushX += x;
        a.pushZ += z;
        b.pushX -= x;
        b.pushZ -= z;
      }
      if (a.cast) continue;
      const x = clamp(a.x + a.pushX, -X + 1.1, X - 1.1);
      const z = clamp(a.z + a.pushZ, -Z + 1.1, Z - 1.1);
      if (a.spec.air || this.paths.open(x, z)) { a.x = x; a.z = z; }
      else if (this.paths.open(x, a.z)) a.x = x;
      else if (this.paths.open(a.x, z)) a.z = z;
      else a.navigateAt = 0;
    }
  }

  private sortie(a: Actor, target: Actor | null) {
    if (!a.ammo) {
      // Reserve two separate parking spots per surviving runway. An excess
      // fighter waits until a strip is rebuilt or another slot is released.
      let slot = 0;
      for (const unit of this.actors) {
        if (unit === a) break;
        if (unit.side === a.side && unit.spec.group === 4 && !unit.ammo) slot++;
      }
      const strip = this.actors.filter(b => b.kind === 'runway' && b.side === a.side && ready(b))[slot >> 1];
      if (!strip) { a.landed = false; a.lift = 0; a.rearming = 0; return; }
      const point = { x: strip.x + (slot % 2 ? 1.35 : -1.35), z: strip.z };
      const remaining = Math.sqrt(dist2(a, point));
      a.lift = -4.11 * clamp(1 - remaining / 6,0,1);
      if (remaining > .16) {
        a.landed = false;
        a.yaw = a.aim = heading(a,point);
        const rate = Math.min(1,STEP * a.spec.speed / remaining);
        a.pushX = (point.x-a.x)*rate;
        a.pushZ = (point.z-a.z)*rate;
        a.moving = true;
      } else {
        a.landed = true;
        a.rearming += STEP * strip.spec.heal / SPECS.runway.heal;
        if (a.rearming >= (a.kind === 'hawk' ? 9 : 12)) {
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
      if (a.order) this.walk(a, null);
      a.aim = a.yaw;
      return;
    }
    const d = dist2(a,target);
    // Fly through the attack line, bank out, then turn in for another pass.
    if (d < 2.2 ** 2 && this.time >= a.passUntil) a.passUntil = this.time + 1.25;
    const run = a.passUntil > this.time;
    const goal = run ? { x: a.x + Math.sin(a.yaw) * 5, z: a.z + Math.cos(a.yaw) * 5 }
      : a.order?.rush ? a.order : target;
    this.fly(a,goal);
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
    const previous = a.target;
    const target = a.ammo ? this.acquire(a) : null;
    if (previous !== target) {
      a.navigateAt = 0;
      a.locked = 0;
    }
    a.target = target;
    if (a.spec.group === 4) { this.sortie(a, target); return; }
    const movingFire = a.spec.mobile || (a.kind === 'atlas' && target?.spec.air);
    const travel = a.order && !a.order.focus && (a.order.rush || (movingFire && !a.side));
    let inRange = target && dist2(a, target) <= (rangeOf(a,target,previousMove) + target.radius) ** 2;
    if (a.spec.speed && !a.hold) {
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
    if (target) inRange = dist2(a,target) <= (rangeOf(a,target) + target.radius) ** 2;
    const turn = shortTurn((target ? heading(a,target) : a.yaw) - a.aim);
    a.aim += clamp(turn, -STEP * 7, STEP * 7);
    if (!target || !inRange || (a.moving && !movingFire) || a.lift > 0) {
      a.locked = 0;
      return;
    }
    a.locked += STEP;
    const setup = a.kind === 'artemis' ? .5 : a.spec.gun === 'howitzer' ? .45 : a.kind === 'owl' ? .25 : 0;
    if (a.reload <= 0 && a.locked >= setup && Math.abs(turn) < .21) fire(this,a,target);
  }

  private develop() {
    const hq = this.hqs[1], team = this.armies[1];
    const own = this.actors.filter(a => a.side && ready(a));
    const level = hq.tier, pace = 1 + this.ai.tech * .09;
    const elapsed = this.time * pace;
    const plan: [Base, number, number][] = [
      ['mine', 2, 0], ['factory', 1, 10], ['mine', 3, 42], ['yard', 1, 80],
      ['mine', 4, 120], ['special', 1, 175], ['bunker', 1, 200], ['airfield', 1, 245],
      ['sam', 1, 280], ['mine', 5, 295], ['runway', 1, 390], ['super', 1, 860],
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
      if (this.actors.filter(a => a.side && a.build > 0).length >= BUILD_LIMIT) break;
      for (const center of own) if (center.spec.zone) {
        for (let j = 0; j < 110; j++) {
          const d = 7 + j % 10;
          const p = snapBuilding(kind, { x: center.x + Math.sin(j * 2.4) * d, z: center.z + Math.cos(j * 2.4) * d });
          if (!this.build(1,kind,p)) return;
        }
      }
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
    const aa = this.actors.some(a => !a.side && a.seen && a.spec.air) && this.count(1,roster[6]) < 3;
    for (let j = aa ? -1 : 0; j < roster.length; j++) {
      const k = roster[j < 0 ? 6 : (j + this.aiChoice) % roster.length];
      const s = SPECS[k], producer = producers.find(a => a.kind === s.producer && a.tier >= s.tier);
      if (!producer || s.group === 4 && this.fighters(1) >= this.capacity(1) ||
          this.reserved(1) + s.qs > this.cap(1) - (level === 5 && !this.count(1,'super') ? 25 : 0)) continue;
      if (team.cash < reserve + s.cost) break;
      if (!this.train(producer,k)) this.aiChoice = (this.aiChoice + Math.max(0,j) + 1) % roster.length;
      break;
    }
  }

  private brain() {
    const ai = this.ai;
    this.develop();
    for (const a of this.actors) if (a.side && ready(a) && !a.cast && a.cooldown <= 0) {
      if (a.kind === 'super') {
        const target = this.actors.find(b => !b.side && b.seen && !b.spec.speed)
          ?? this.actors.find(b => !b.side && b.seen && !b.spec.air);
        if (target) cast(this, a, target);
      } else if (a.spec.qs === 15 && a.target && !a.target.spec.air) cast(this, a, a.target);
    }
    const army = this.actors.filter(a => a.side && a.spec.speed);
    const intruder = this.actors.find(a => !a.side && a.seen && a.x > HOME - 22);
    if (intruder) {
      const defense = army.filter(a => a.x > HOME - 31 && !a.order?.focus && canHit(a, intruder));
      this.command(defense, intruder, intruder);
    } else if (this.time >= this.nextWave && army.length >= 4) {
      const group = army.filter(a => a.x > 5 && !a.order && !a.cast).slice(0, Math.min(army.length - 2, ai.size + this.wave * 2));
      if (group.length >= 2) {
        // Alternate crossings between missions and waves. Seasoned armies
        // split off a second approach. Sight-driven combat interrupts the
        // route without overwriting the next waypoint.
        const lanes = [2, 1, 3, 0, 4];
        for (const [index, unit] of group.entries()) {
          const flank = ai.tech >= 3 && index % 3 === 2 ? 2 : 0;
          const lane = lanes[(this.firstLane + this.wave + flank) % lanes.length];
          const z = BRIDGES[lane] + (index % 3 - 1) * 1.45;
          this.command([unit], { x: 7, z });
          unit.order!.route = [{ x: -7, z }, { x: -HOME, z: 0 }];
        }
        this.wave++;
        this.nextWave = this.time + Math.max(22, ai.interval - this.wave * 2);
      }
    } else if (this.time > 22 - ai.tech * 2) {
      const relay = this.relays.find(r => r.owner !== 1 && !army.some(a => !a.spec.air &&
        (dist2(a, r) < 24 || (a.order && dist2(a.order, r) < 10))));
      const patrol = army.filter(a => !a.spec.air && !a.order && a.x > HOME - 20);
      if (relay && patrol.length >= 4) this.command(patrol.slice(0, 2), relay);
    }
  }

  step() {
    if (this.winner != null) return;
    this.time += STEP;
    if (++this.tick % 6 === 0) {
      this.capture();
      this.gather();
      this.economy();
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
      if (a.build || a.upgrading) {
        if (a.build > 0) {
          a.build = Math.max(0, a.build - STEP);
          a.hp = Math.min(a.spec.hp, a.hp + a.spec.hp * .8 * STEP / a.buildTime);
        } else {
          a.upgrading = Math.max(0, a.upgrading - STEP);
          if (!a.upgrading) {
            a.tier++;
            if (!a.side) this.notify(a.spec.name + ' đã lên cấp ' + a.tier);
          }
        }
        if (!a.build && !a.upgrading && visible(a))
          this.effects.push({ type: 'built', x: a.x, y: 0, z: a.z, size: a.radius, side: a.side });
        if (a.build) continue;
      }
      if (advanceCombat(this,a)) continue;
      if (a.queue.length) this.produce(a);
      if (a.spec.gun && a.kind !== 'super') this.engage(a,moving);
    }
    this.move();
    advanceShots(this);
    let dead = false, changed = false;
    for (const a of this.actors) if (!alive(a)) {
      dead = true;
      if (!a.spec.speed) changed = true;
    }
    if (dead) this.actors = this.actors.filter(alive);
    if (changed) this.obstacles();
  }
}
