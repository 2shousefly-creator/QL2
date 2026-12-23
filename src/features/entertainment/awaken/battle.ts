import {
  BRIDGES, BUILD_LIMIT, HOME, RELAYS, RIDGES, SPECS, TROOPS, UPGRADE, X, Z,
  altitude, clamp, dist2, heading, hqX, shore, shortTurn,
  type Base, type Gun, type Kind, type Point, type Profile, type Side, type Unit,
} from './arsenal';
import { difficulty, profile, rankOf, statsOf, type Career, type Levels } from './career';
import { Paths } from './navigation';

export const STEP = 1 / 30;
const MAX_QUEUE = 5;
type Army = { cash: number; income: number; level: number; count: number; kills: number; losses: number };
export type Relay = Point & { control: number; owner: Side | null };
export type Order = Point & { focus: Actor | null; rush: boolean; route?: Point[] };
export type Actor = Point & {
  id: number; side: Side; kind: Kind; spec: Profile; radius: number;
  tier: number; hold: boolean;
  hp: number; build: number; queue: Unit[]; production: number; rally: Point | null;
  oldX: number; oldZ: number; yaw: number; aim: number; oldYaw: number; oldAim: number; moving: boolean;
  stride: number; kick: number; hit: number; reload: number; seen: boolean;
  order: Order | null; target: Actor | null; next: Point | null; navigateAt: number;
  scanAt: number; pushX: number; pushZ: number;
};
export type Shot = Point & {
  gun: Gun; side: Side; fromX: number; fromZ: number; fromY: number; y: number;
  toX: number; toZ: number; toY: number; arc: number; age: number; duration: number;
  damage: number; splash: number; target: Actor; visible: boolean;
};
export type Impact = Point & {
  type: 'shot' | 'impact' | 'ruin' | 'built'; y: number; gun?: Gun; size: number; side: Side;
};
export const alive = (a: Actor) => a.hp > 0;
export const ready = (a: Actor) => a.hp > 0 && a.build <= 0;
export const visible = (a: Actor) => a.side === 0 || a.seen;
export const canHit = (a: Actor, b: Actor) => !!a.spec.gun && (!b.spec.air || a.spec.antiAir);
export const aimHeight = (a: Actor) => altitude(a.kind) + a.spec.height * .56;
const team = (): Army => ({ cash: 580, income: 6, level: 0, count: 0, kills: 0, losses: 0 });

export function snapBuilding(kind: Base, point: Point) {
  const offset = (SPECS[kind].size % 2) / 2;
  return { x: Math.round(point.x - offset) + offset, z: Math.round(point.z - offset) + offset };
}
export const upgradeCost = (a: Actor) => (a.kind === 'hq' ? UPGRADE : Math.ceil(a.spec.cost * .7)) * a.tier;
export const productionLeft = (a: Actor) => a.queue.length
  ? Math.max(0, (SPECS[a.queue[0]].seconds - a.production) * 100 / a.spec.production) : 0;

export function flight(shot: Shot, delay: number) {
  const t = clamp((shot.age + delay) / shot.duration, 0, 1);
  shot.x = shot.fromX + (shot.toX - shot.fromX) * t;
  shot.z = shot.fromZ + (shot.toZ - shot.fromZ) * t;
  shot.y = shot.fromY + (shot.toY - shot.fromY) * t + shot.arc * t * (1 - t) * 4;
}

export class Battle {
  readonly paths = new Paths();
  readonly armies = [team(), team()];
  readonly hqs: Actor[] = [];
  readonly relays: Relay[] = RELAYS.map(p => ({ ...p, control: 0, owner: null }));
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
  private tech: Career['upgrades'][] = [];
  captured = false;
  globalRally: Point | null = null;
  private aiChoice = 0;

  constructor(career: Career) {
    this.firstLane = career.wins % BRIDGES.length;
    this.ai = difficulty(rankOf(career.stars).index);
    this.tech = [career.upgrades, {}];
    this.nextWave = this.ai.opening;
    for (const side of [0, 1] as const) {
      const sign = side ? -1 : 1;
      const put = (k: Kind, offset: number, z: number) => this.spawn(k, side, (offset - HOME) * sign, z * sign);
      this.hqs.push(put('hq', 0, 0));
      put('barracks', .5, -7.5);
      put('mine', -7, 5);
      put('tower', 10, 1);
      put('tank', 6, -2);
      put('scout', 8, -5);
      put('rifle', 6, 2);
      put('rifle', 5, 3.5);
      put('rpg', 7, 4);
    }
    this.obstacles();
    this.updateVision();
    this.economy();
  }

  private spawn(kind: Kind, side: Side, x: number, z: number, building = false) {
    if (side && !this.tech[side][kind]) {
      const levels: Levels = {};
      for (const key of statsOf(kind)) levels[key] = this.ai.tech;
      this.tech[side][kind] = levels;
    }
    const spec = profile(kind, this.tech[side][kind]), yaw = side ? -Math.PI / 2 : Math.PI / 2;
    const actor: Actor = {
      id: ++this.serial, side, kind, spec, x, z, oldX: x, oldZ: z, radius: spec.radius,
      tier: 1, hold: false, hp: spec.hp * (building ? .2 : 1), build: building ? spec.seconds : 0,
      yaw, aim: yaw, oldYaw: yaw, oldAim: yaw, stride: 0, moving: false, kick: 0, hit: 0, reload: 0, seen: false,
      rally: !side && spec.production ? this.globalRally : null, queue: [], production: 0, target: null, order: null, next: null,
      navigateAt: 0, scanAt: 0, pushX: 0, pushZ: 0,
    };
    this.actors.push(actor);
    if (spec.speed) this.armies[side].count++;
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

  cap(side: Side) { return 26 + this.armies[side].level * 6; }

  count(side: Side, kind: Kind) {
    let total = 0;
    for (const a of this.actors) if (a.side === side && kind === a.kind && alive(a)) total++;
    return total;
  }

  reserved(side: Side) {
    let total = this.armies[side].count;
    for (const a of this.actors) if (a.side === side) total += a.queue.length;
    return total;
  }

  // The preview, placement check and occupied cells use the same footprint.
  cellError(side: Side, x: number, z: number) {
    if (Math.abs(x) > X - 2 || Math.abs(z) > Z - 2) return 'Ngoài biên chiến trường';
    if (Math.abs(x) < shore(z) + 2) return 'Không thể xây trên sông hoặc cầu';
    const p = { x, z };
    if (RIDGES.some(r => dist2(r, p) < (r.radius + 1.4) ** 2)) return 'Vướng vách núi';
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

  train(a: Actor, kind: Unit) {
    const spec = SPECS[kind], army = this.armies[a.side];
    if (spec.producer !== a.kind || !ready(a)) return 'Nhà sản xuất chưa sẵn sàng';
    if (a.queue.length >= MAX_QUEUE) return 'Hàng chờ đã đầy';
    if (this.reserved(a.side) >= this.cap(a.side)) return 'Đã hết chỗ trong quân đoàn';
    if (army.cash < spec.cost) return 'Thiếu tiếp tế';
    army.cash -= spec.cost;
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
    if (!ready(a) || a.spec.speed || a.tier >= 3) return 'Không thể nâng cấp';
    const army = this.armies[a.side], cost = upgradeCost(a);
    if (army.cash < cost) return 'Thiếu tiếp tế';
    army.cash -= cost;
    const old = a.spec;
    a.spec = profile(a.kind, this.tech[a.side][a.kind], ++a.tier);
    a.hp += a.spec.hp - old.hp;
    if (a.kind === 'hq') army.level = 1;
    this.effects.push({ type: 'built', x: a.x, y: 0, z: a.z, size: a.radius, side: a.side });
    return '';
  }

  command(units: Actor[], p: Point, focus: Actor | null = null, rush = false) {
    let index = 0;
    for (const a of units) {
      if (!a.spec.speed || !alive(a)) continue;
      const angle = index * 2.4, dist = 1.14 * Math.sqrt(index++);
      const point = {
        x: clamp(p.x + Math.cos(angle) * dist, -X + 1.6, X - 1.6),
        z: clamp(p.z + Math.sin(angle) * dist, -Z + 1.6, Z - 1.6),
      };
      a.hold = false;
      a.order = { ...(a.spec.air ? point : this.paths.snap(point)), focus: focus && canHit(a, focus) ? focus : null, rush };
      a.target = null;
      a.navigateAt = a.scanAt = 0;
    }
  }

  private produce(a: Actor) {
    const k = a.queue[0];
    if (!k || (a.production += STEP * a.spec.production / 100) < SPECS[k].seconds) return;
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
        if (a.spec.speed || a.side !== side || !ready(a)) continue;
        income += a.spec.income;
        if (a.hp >= a.spec.hp) continue;
        let heal = 0;
        for (const w of workshops) {
          if (a !== w && dist2(a, w) <= w.spec.repairRange ** 2) heal = Math.max(heal, w.spec.heal);
        }
        a.hp = Math.min(a.spec.hp, a.hp + heal * STEP * 6);
      }
      for (const b of this.relays) if (b.owner === side) income += 5;
      this.armies[side].income = income;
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
    for (const a of this.actors) {
      a.seen = this.actors.some(b => b.side !== a.side && ready(b) && dist2(a, b) <= (b.spec.sight + a.radius) ** 2)
        || this.relays.some(r => r.owner != null && r.owner !== a.side && dist2(r, a) < 11 ** 2);
    }
  }

  private acquire(a: Actor) {
    const focus = a.order?.focus;
    if (focus && (!alive(focus) || !focus.seen)) {
      a.order!.focus = null;
      a.target = null;
    }
    if (a.order?.rush) return null;
    if (a.order?.focus) return a.order.focus;
    // Shared spotting lets artillery fire beyond its own vision. Only a
    // personal sighting can trigger movement, and hold suppresses pursuit.
    const reach = a.spec.speed && !a.hold ? Math.max(a.spec.sight, a.spec.range) : a.spec.range;
    if (a.target && (!alive(a.target) || !a.target.seen || dist2(a, a.target) > (reach + a.target.radius) ** 2)) {
      a.target = null;
    }
    if (a.scanAt <= this.time) {
      a.scanAt = this.time + .2 + (a.id % 5) * .023;
      let best = Infinity;
      for (const b of this.actors) {
        if (a.side === b.side || !b.seen || !alive(b) || !canHit(a, b)) continue;
        const d = dist2(a, b);
        if (d > (reach + b.radius) ** 2) continue;
        const score = d + (b.spec.gun ? 0 : 130) + (d <= (a.spec.range + b.radius) ** 2 ? 0 : 160)
          - (b.spec.air && a.kind === 'aa' ? 360 : 0) - (a.target === b ? 24 : 0);
        if (score < best) { best = score; a.target = b; }
      }
    }
    return a.target;
  }

  private fire(a: Actor, b: Actor) {
    const gun = a.spec.gun!;
    const len = a.radius * (gun === 'cannon' || gun === 'howitzer' ? 2 : 1.1);
    const x = a.x + Math.sin(a.aim) * len, z = a.z + Math.cos(a.aim) * len;
    const y = altitude(a.kind) + a.spec.height * (gun === 'howitzer' ? .98 : .74);
    const speed = gun === 'howitzer' ? 12 : gun === 'rocket' ? 19 : gun === 'bomb' ? 11 : gun === 'cannon' ? 31 : 52;
    const duration = clamp(Math.sqrt(dist2(a, b)) / speed, gun === 'bomb' ? .5 : .095, 1.5);
    let mult = 1 + this.armies[a.side].level * .15;
    if (a.kind === 'aa' && b.spec.air) mult *= 2.45;
    if (a.kind === 'rpg' && b.spec.speed && b.radius > .6) mult *= 1.7;
    if (a.kind === 'scout' && b.radius < .6) mult *= 1.55;
    if (a.kind === 'drone' && !b.spec.speed) mult *= 1.55;
    if (gun === 'burst' && (b.kind === 'tank' || !b.spec.speed)) mult *= .55;
    const seen = visible(a) || visible(b);
    this.shots.push({
      gun, side: a.side, fromX: x, fromZ: z, fromY: y, x, z, y, toX: b.x, toZ: b.z, toY: aimHeight(b),
      arc: gun === 'howitzer' ? 5.8 : gun === 'rocket' ? 1.35 : gun === 'cannon' ? .48 : 0,
      age: 0, duration, damage: a.spec.damage * mult, splash: a.spec.splash ?? 0,
      target: b, visible: seen,
    });
    a.reload = a.spec.cycle + Math.max(-STEP, a.reload);
    a.kick = 1;
    if (visible(a)) this.effects.push({ type: 'shot', x, z, y, side: a.side, gun, size: len });
  }

  private hit(s: Shot) {
    if (s.visible) this.effects.push({ type: 'impact', x: s.x, y: s.y, z: s.z, gun: s.gun, side: s.side, size: s.splash });
    for (const b of this.actors) {
      if (s.side === b.side || !alive(b) || (!!b.spec.air !== !!s.target.spec.air)) continue;
      let factor = 1;
      if (b !== s.target || s.gun === 'howitzer' || s.gun === 'bomb') {
        if (!s.splash) continue;
        const d = Math.max(0, Math.sqrt(dist2(b, s)) - b.radius);
        if (d >= s.splash) continue;
        factor = 1 - d / s.splash * .8;
      }
      b.hp -= s.damage * factor * 100 / (100 + b.spec.armor);
      b.hit = .5;
      if (b.side === 0 && !b.spec.speed) this.attackUntil = this.time + 4;
      if (b.hp > 0) continue;
      if (visible(b)) this.effects.push({ type: 'ruin', x: b.x, z: b.z, y: aimHeight(b), side: b.side, size: b.radius });
      this.armies[s.side].kills++;
      this.armies[b.side].losses++;
      if (b.spec.speed) this.armies[b.side].count--;
      if (b.kind === 'hq') this.winner = s.side;
    }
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
      a.next = a.spec.air ? goal : this.paths.waypoint(a, goal);
      a.navigateAt = this.time + .35;
    }
    const turn = heading(a, a.next);
    a.yaw += clamp(shortTurn(turn - a.yaw), -STEP * 6, STEP * 6);
    const speed = Math.min(a.spec.speed * STEP, Math.sqrt(dist2(a, a.next)));
    a.pushX += Math.sin(turn) * speed;
    a.pushZ += Math.cos(turn) * speed;
    a.stride += speed;
    a.moving = true;
  }

  private move() {
    // Soft separation allows vehicles to slide past each other at the bridges.
    const list = this.actors;
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      if (!a.spec.speed) continue;
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        if (!b.spec.speed || !!a.spec.air !== !!b.spec.air) continue;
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
      const x = clamp(a.x + a.pushX, -X + 1.1, X - 1.1);
      const z = clamp(a.z + a.pushZ, -Z + 1.1, Z - 1.1);
      if (a.spec.air || this.paths.open(x, z)) { a.x = x; a.z = z; }
      else if (this.paths.open(x, a.z)) a.x = x;
      else if (this.paths.open(a.x, z)) a.z = z;
      else a.navigateAt = 0;
    }
  }

  private brain() {
    const team = this.armies[1], ai = this.ai;
    // Slots are relative to the HQ. Use the same grid, price, queue and
    // visibility rules as the player; higher ranks coordinate earlier waves.
    const plan: [Base, number, number, number][] = [
      ['barracks', -.5, 7.5, 0], ['factory', -2.5, -9.5, 0], ['mine', 7, 5, 16],
      ['tower', -10, -1, 18], ['tower', -10, 9, 45],
      ['airfield', 9.5, -3.5, 68], ['yard', -11, -9, 82], ['mine', 5, -12, 110],
    ];
    for (const [k, dx, z, after] of plan) {
      const x = HOME + dx;
      if (this.time < after / (1 + ai.tech * .11) ||
          this.actors.some(a => a.side && a.kind === k && a.x === x && a.z === z)) continue;
      if (!this.build(1, k, { x, z })) break;
    }
    if (this.time > 140 - ai.tech * 11 && team.cash > 525) {
      const upgrade = this.actors.find(a => a.side && !a.spec.speed && ready(a) && a.tier < (ai.tech > 3 ? 3 : 2));
      if (upgrade) this.upgrade(upgrade);
    }
    const producers = this.actors.filter(a => a.side && ready(a) && !a.queue.length && a.spec.production);
    const candidates = TROOPS.filter(k => producers.some(a => a.kind === SPECS[k].producer));
    if (candidates.length && team.count < Math.min(this.cap(1), ai.reserve + Math.floor(this.time / 15))) {
      const airThreat = ai.tech >= 2 && this.actors.some(a => !a.side && a.seen && a.spec.air);
      const k = airThreat && this.count(1, 'aa') < 3 && candidates.includes('aa') ? 'aa' : candidates[this.aiChoice % candidates.length];
      const reserve = this.time < 75 ? 145 : 0;
      if (team.cash >= SPECS[k].cost + reserve && !this.train(producers.find(a => a.kind === SPECS[k].producer)!, k)) this.aiChoice++;
    }
    const army = this.actors.filter(a => a.side && a.spec.speed);
    const intruder = this.actors.find(a => !a.side && a.seen && a.x > HOME - 22);
    if (intruder) {
      const defense = army.filter(a => a.x > HOME - 31 && !a.order?.focus && canHit(a, intruder));
      this.command(defense, intruder, intruder);
    } else if (this.time >= this.nextWave && army.length >= 4) {
      const group = army.filter(a => a.x > 5).slice(0, Math.min(army.length - 2, ai.size + this.wave * 2));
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
      this.economy();
      this.updateVision();
    }
    if (this.tick % this.ai.cadence === 0) this.brain();
    for (const army of this.armies) army.cash += army.income * STEP;
    for (const a of this.actors) {
      a.oldX = a.x; a.oldZ = a.z;
      a.oldAim = a.aim; a.oldYaw = a.yaw;
      a.pushX = a.pushZ = 0;
      a.moving = false;
      a.hit = Math.max(0, a.hit - STEP);
      a.kick = Math.max(0, a.kick - STEP * 4);
      a.reload = a.reload > 0 ? a.reload - STEP : 0;
      if (a.build > 0) {
        a.build = Math.max(0, a.build - STEP);
        a.hp = Math.min(a.spec.hp, a.hp + a.spec.hp * .8 * STEP / a.spec.seconds);
        if (!a.build && visible(a)) this.effects.push({ type: 'built', x: a.x, y: 0, z: a.z, size: a.radius, side: a.side });
        continue;
      }
      if (a.queue.length) this.produce(a);
      if (!a.spec.gun) continue;
      const previous = a.target;
      const target = this.acquire(a);
      if (previous !== target) a.navigateAt = 0;
      const firing = target && dist2(a, target) <= (a.spec.range + target.radius) ** 2;
      if (!firing && a.spec.speed && (target || a.order)) this.walk(a, target);
      const turn = shortTurn((target ? heading(a, target) : a.yaw) - a.aim);
      a.aim += clamp(turn, -STEP * 7, STEP * 7);
      if (target && firing && a.reload <= 0 && Math.abs(turn) < .21) this.fire(a, target);
    }
    this.move();
    let dead = false, changed = false;
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i];
      s.age += STEP;
      if (s.gun !== 'howitzer' && s.gun !== 'bomb' && alive(s.target)) {
        s.toX = s.target.x;
        s.toZ = s.target.z;
      }
      if (s.age < s.duration) continue;
      flight(s, 0);
      this.hit(s);
      this.shots[i] = this.shots[this.shots.length - 1];
      this.shots.pop();
      if (this.winner != null) break;
    }
    for (const a of this.actors) if (!alive(a)) {
      dead = true;
      if (!a.spec.speed) changed = true;
    }
    if (dead) this.actors = this.actors.filter(alive);
    if (changed) this.obstacles();
  }
}
