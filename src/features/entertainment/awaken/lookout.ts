import { GUARD, X, Z, artillery, dist2, isAA, type Point } from './arsenal';
import { canCommand } from './aviation';
import { alive, type Actor, type Battle } from './battle';
import type { Enemy } from './enemy';
import { grip, strength } from './intel';
import { DARK, LIT } from './recon';
import { REACH, type Stock } from './supplies';

// Cars that comb the map for the enemy, like anybody does who has understood
// what the crates are worth. The map is cut into sectors, each of which knows
// when somebody last had a look at it. A car drives to the one that promises
// the most for the way there, takes every crate it finds, gets out of the way
// of whatever is stronger than itself, and tells its commander about all of it
// simply by seeing it.
const COLS = Math.round(X/9), ROWS = Math.round(Z/8), W = X*2/COLS, H = Z*2/ROWS;
// A sector is worth another look after so many seconds, and one that nobody
// has ever seen counts as this old.
const STALE = 45, UNKNOWN = 270;
type Car = { a: Actor; crate: Stock | null; sector: number; until: number };

export class Lookout {
  private readonly b: Battle;
  private readonly sectors: (Point & { seen: number })[] = [];
  cars: Car[] = [];
  private next = 12;
  // Asks the workshops for another car.
  short = false;

  constructor(private e: Enemy) {
    this.b = e.b;
    for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) this.sectors.push({ x:(i+.5)*W-X, z:(j+.5)*H-Z, seen:-1 });
  }

  // Once per round: which sectors are in sight right now.
  watch() {
    const map = this.b.scouts[1], {time} = this.b;
    for (const s of this.sectors) {
      const state = map.state(s);
      if (state === LIT) s.seen = time; else if (s.seen < 0 && state !== DARK) s.seen = 0;
    }
  }

  // Whether one of the cars is already on its way to a crate.
  claims(c: Stock) { return this.cars.some(u => u.crate === c); }

  // Fills up the ranks and gives everybody something to do.
  send(idle: Actor[], home: Point) {
    const {b,e} = this, {cars:most} = e.wits;
    this.cars = this.cars.filter(({a}) => {
      if (alive(a) && canCommand(a)) return true;
      this.next = Math.max(this.next,b.time+18-e.wits.part*10);
      return false;
    });
    const want = b.drops || b.time < 10 ? 0 : e.sky.pinned ? 1 : most+Number(e.brain.opening === 'eyes' && b.time < 300);
    if (this.cars.length < want && b.time > this.next) {
      const a = idle.filter(u => u.spec.cost < 200 && u.spec.group < 2 && !artillery(u.kind) && !isAA(u.kind) && !u.target && !u.digs.length && !u.cast)
        .sort((p,q) => q.spec.speed-p.spec.speed || dist2(p,home)-dist2(q,home))[0];
      // Best of all in something on wheels. Without any, somebody has to walk.
      this.short = a?.spec.group !== 1;
      if (a && idle.length > 2+this.cars.length && (!this.short || b.time > this.next+22)) { this.cars.push({ a, crate:null, sector:-1, until:0 }); this.next = b.time+7; this.short = false; }
    } else this.short = false;
    for (const car of this.cars) this.steer(car,home);
    return this.cars.map(c => c.a);
  }

  private steer(car: Car, home: Point) {
    const {b,e} = this, {a} = car, {intel} = e;
    if (a.digs.length) return;
    // Nobody fights a tank with a jeep. Off, towards its own side.
    const near = intel.threat(a,28,5), hot = near > strength(a)*1.4 || near > 0 && a.hp < a.spec.hp*.5 || a.hp < a.spec.hp*.8 && b.time-a.lastHit < 1.5;
    if (hot && !(car.crate && car.crate.contender === 1 && car.crate.seconds > 2.5)) {
      if (car.sector >= 0) this.sectors[car.sector].seen = b.time;
      if (car.sector !== -2 || !a.order) {
        const d = Math.sqrt(dist2(a,home)) || 1, step = Math.min(36,d*.7);
        car.sector = -2;
        car.crate = null;
        car.until = b.time+7;
        e.hands.order([a],b.paths.of(a.kind).snap({ x:a.x+(home.x-a.x)*step/d, z:a.z+(home.z-a.z)*step/d },a),null,true);
      }
      return;
    }
    if (car.sector === -2 && a.order && b.time < car.until) return;
    if (car.crate) {
      if (b.supplies.list.includes(car.crate)) {
        if (!a.order && dist2(a,car.crate) > (REACH-1)**2 && b.time > car.until) { e.hands.order([a],car.crate); car.until = b.time+5; }
        return;
      }
      car.crate = null;
      car.sector = -1;
    }
    let best = 100**2;
    for (const c of b.supplies.list) if (c.known&2 && !this.cars.some(u => u !== car && u.crate === c) && dist2(c,a) < best && !this.guarded(c) &&
      intel.threat(c,28) <= strength(a) && dist2(c,b.field.homes[0]) > 44**2 && b.paths.of(a.kind).linked(a,c)) { best = dist2(c,a); car.crate = c; }
    if (car.crate) { car.sector = -1; car.until = b.time+5; e.hands.order([a],car.crate); return; }
    if (a.order && car.sector >= 0 && b.time < car.until && b.time-this.sectors[car.sector].seen > 3) return;
    this.roam(car,home);
  }

  // Which sectors somebody who moves like that cannot get to, and until when
  // that is taken for granted.
  private readonly shut = new WeakMap<object, number[]>();

  private guarded(p: Point) { return this.b.actors.some(u => u.side === GUARD && u.spec.gun && alive(u) && dist2(u,p) < grip(u)**2); }

  private roam(car: Car, home: Point) {
    const {b,e} = this, {a} = car, {intel} = e, ground = b.paths.of(a.kind), foe = b.field.homes[0];
    let shut = this.shut.get(ground);
    if (!shut) this.shut.set(ground,shut = []);
    const list: { i: number; worth: number }[] = [];
    for (const [i,s] of this.sectors.entries()) {
      const age = s.seen < 0 ? UNKNOWN : Math.min(240,b.time-s.seen);
      if (age < STALE || dist2(s,foe) < 50**2 || dist2(s,home) < 24**2) continue;
      let worth = age-Math.sqrt(dist2(s,a))*1.15-Math.sqrt(dist2(s,home))*.25;
      // Everybody looks somewhere else.
      for (const u of this.cars) if (u !== car && dist2(u.sector >= 0 ? this.sectors[u.sector] : u.a,s) < 44**2) worth -= 130;
      list.push({ i, worth });
    }
    // Whether it can get there and live is looked into for the best only, until
    // one of them will do.
    const at = car.sector = list.sort((p,q) => q.worth-p.worth).find(({i}) => {
      const s = this.sectors[i];
      if (b.time < (shut[i] ?? 0) || intel.threat(s,30) > 60 || this.guarded(s)) return false;
      // Where there is only water or rock all around, finding that out takes a
      // long search, so nobody asks again for a while.
      if (ground.linked(a,s) && dist2(ground.snap(s,a),s) <= 9**2) return true;
      shut[i] = b.time+90;
      return false;
    })?.i ?? -1;
    if (at < 0) { if (dist2(a,home) > 34**2 && !a.order) e.hands.order([a],home,null,true); return; }
    const s = this.sectors[at];
    car.until = b.time+8+Math.sqrt(dist2(s,a))*1.8/a.spec.speed;
    e.hands.order([a],ground.snap(s,a),null,true);
  }
}
