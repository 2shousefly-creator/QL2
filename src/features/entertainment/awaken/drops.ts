import { CAPTURE_TIME, SITE_RADIUS, X, Z, clamp, dist2, isShip, type Point } from './arsenal';
import { STEP, alive, type Actor, type Battle } from './battle';
import { CARGOES, type Cargo } from './goals';

// What a gathering mission is about. Its crates come down one after the other,
// each as far from one base as from the other, and the place is marked for
// both armies before anything lands there. Whoever has the place to himself
// for a while takes the crate, the way a flag is taken.
export const WARNING = 15;
// The first one, the pause after each, and how long one lies there that
// nobody comes for.
const FIRST = 42, PAUSE = 3, FORGOTTEN = 80;
// Seconds on its way down, in the sight of everybody.
export const DESCENT = 4.5;

export const capital = (s: string) => s[0].toUpperCase()+s.slice(1);

type Spot = Point & { wet: boolean };
// Half the width of a crate.
const GIRTH = 1.7;
// How far apart two crates in a row land, and how far from a flag.
const APART = [27,75], OFF_FLAG = 8;

// Moves whoever would come to stand on a crate at `s` to a free place beside it.
export function clearOf(b: Battle, s: Point, girth: number, places: Map<Actor, Point>) {
  for (const [a,p] of places) {
    const clear = girth+a.box.bound*.85;
    if (a.spec.air || dist2(p,s) >= clear**2) continue;
    const ground = b.paths.of(a.kind), from = dist2(p,s) > .2 ? p : a, turn = Math.atan2(from.x-s.x,from.z-s.z);
    let best: Point | null = null, room = -1;
    for (let i=0;i<16;i++) {
      const t = turn+(i%2 ? -1 : 1)*Math.ceil(i/2)*Math.PI/8, q = { x:s.x+Math.sin(t)*(clear+.3), z:s.z+Math.cos(t)*(clear+.3) };
      if (!ground.open(q.x,q.z)) continue;
      let gap = Infinity;
      for (const [u,at] of places) if (u !== a) gap = Math.min(gap,Math.sqrt(dist2(at,q))-u.radius-a.radius);
      if (gap > .2) { best = q; break; }
      if (gap > room) { room = gap; best = q; }
    }
    if (best) places.set(a,{ ...p, ...best });
  }
}

// And whoever is in its way steps aside.
export function nudge(b: Battle, s: Point, girth: number) {
  for (const a of b.actors) {
    if (!a.spec.speed || a.spec.air || !alive(a) || Math.abs(a.x-s.x) > 7) continue;
    const d = Math.sqrt(dist2(a,s)), over = girth-.3+a.box.bound*.7-d;
    if (over <= 0) continue;
    const t = d > .05 ? Math.atan2(a.x-s.x,a.z-s.z) : a.id, push = Math.min(over,.07), x = a.x+Math.sin(t)*push, z = a.z+Math.cos(t)*push;
    if (b.paths.of(a.kind).open(x,z)) { a.x = x; a.z = z; }
  }
}

export class Drops {
  // Plain values only: all of it goes into a saved match. `at` is the moment
  // the crate touches the ground. Its place is known once it is `live`.
  readonly state = { n: 0, live: false, x: 0, z: 0, wet: false, at: FIRST, contender: null as 0 | 1 | null, seconds: 0, contested: false, idle: 0 };
  // The one that was taken last, for whoever draws it.
  taken: (Point & { side: 0 | 1; at: number }) | null = null;
  private readonly spots: readonly Spot[];

  constructor(private b: Battle, readonly cargo: Cargo) {
    this.spots = survey(b);
    const [home,foe] = b.field.homes, mid = { x:(home.x+foe.x)/2, z:(home.z+foe.z)/2 }, d = Math.sqrt(dist2(mid,foe)) || 1;
    const back = (far: number) => b.paths.of('abrams').snap({ x:mid.x+(foe.x-mid.x)*far/d, z:mid.z+(foe.z-mid.z)*far/d },foe);
    this.camps = [back(33),back(66)];
  }

  get name() { return CARGOES[this.cargo].name; }
  // The crate or the mark where it is going to be.
  get spot(): Point | null { return this.state.live ? this.state : null; }
  get landed() { return this.state.live && this.b.time >= this.state.at; }

  // Where the enemy waits for the next mark, and where it falls back to.
  readonly camps: readonly [Point, Point];
  // Whether somebody is any use here. On a lagoon the navy is.
  takes(a: Actor) { return !!a.spec.speed && !a.spec.air && (!isShip(a.kind) || this.wet); }
  private get wet() { return this.spots.some(p => p.wet); }

  // Whether somebody can get close enough to take this one.
  within(a: Actor) {
    const {b,state} = this;
    return !!a.spec.speed && !a.spec.air && dist2(b.paths.of(a.kind).snap(state,a),state) < (SITE_RADIUS-3)**2;
  }

  // Nobody loads a crate unseen.
  exposes(a: Actor) { return this.landed && dist2(a,this.state) <= SITE_RADIUS**2; }

  // Nobody is sent to stand where the crate is, or is going to be.
  around(places: Map<Actor, Point>) { if (this.state.live) clearOf(this.b,this.state,GIRTH,places); }

  step() {
    const {b,state:s} = this, {time} = b;
    if (!s.live) {
      if (time < s.at-WARNING) return;
      this.choose();
      b.notify(capital(this.name)+' sắp xuất hiện',3.5);
    }
    if (time < s.at) return;
    if (time-STEP < s.at) this.land();
    nudge(b,s,GIRTH);
    let mask = 0;
    for (const a of b.actors) if ((a.side === 0 || a.side === 1) && a.spec.speed && !a.spec.air && alive(a) && dist2(a,s) <= SITE_RADIUS**2) mask |= 1 << a.side;
    s.contested = mask === 3;
    const side = mask === 1 ? 0 : mask === 2 ? 1 : null;
    s.idle = mask ? 0 : s.idle+STEP;
    if (side == null || s.contender !== side) {
      s.contender = side;
      s.seconds = 0;
      if (s.idle > FORGOTTEN) {
        b.notify('Không ai lấy '+this.name,2.4);
        this.next();
      }
      return;
    }
    s.seconds += STEP;
    if (s.seconds < CAPTURE_TIME-1e-6) return;
    b.score[side]++;
    this.taken = { x:s.x, z:s.z, side, at:time };
    b.notify((side ? 'Địch đã lấy ' : 'Đã lấy ')+this.name+' • '+b.score.join(' : '),2.6);
    if (!side) b.effects.push({ type:'built', x:s.x, y:0, z:s.z, size:1.5, side });
    this.next();
  }

  private next() {
    Object.assign(this.state,{ live:false, at:this.b.time+PAUSE+WARNING, contender:null, seconds:0, contested:false, idle:0 });
  }

  private land() {
    const {b,cargo,state:{x,z,wet}} = this;
    if (CARGOES[cargo].meteor) b.effects.push({ type:'impact', x, y:.3, z, gun:'howitzer', side:2, size:3, wet, quiet:true });
    else if (!wet) for (const d of [-.8,.8]) b.effects.push({ type:'crush', x:x+d, y:.2, z, size:1, side:2 });
  }

  // Dice of its own, so that nothing else in the battle changes with it.
  private roll(salt: number) {
    let n = Math.imul(this.b.setup.seed*31+this.state.n*7919+salt*104729,2654435761);
    n = Math.imul(n^n>>>15,2246822519);
    n = Math.imul(n^n>>>13,3266489917);
    return ((n^n>>>16)>>>0)/4294967296;
  }

  private choose() {
    const {b,state:s} = this;
    const sites = b.actors.filter(a => a.spec.size && alive(a));
    const free = this.spots.filter(p => !sites.some(a => dist2(a,p) < (a.radius+5)**2));
    const fresh = s.n ? free.filter(p => dist2(p,s) > APART[0]**2 && dist2(p,s) < APART[1]**2) : free;
    let pool = fresh.length ? fresh : free.length ? free : this.spots;
    // On a lagoon half of them drift on the water, where the navies meet.
    const wet = this.roll(1) < .5, part = pool.filter(p => p.wet === wet);
    if (part.length) pool = part;
    const p = pool[Math.floor(this.roll(2)*pool.length)] ?? { x:0, z:0, wet:false };
    Object.assign(s,{ n:s.n+1, live:true, x:p.x, z:p.z, wet:p.wet });
    b.grid.keep(p);
  }
}

// Every place that is as far from either base, both as the crow flies and by
// the way there, with room around it for tanks to fight.
function survey(b: Battle): Spot[] {
  const {field,paths} = b, [home,foe] = field.homes, spots: Spot[] = [];
  const dry = paths.of('abrams'), sea = field.sea ? paths.of('lcs') : null, [port,dock] = field.moorings;
  const ways = [dry.walk(home),dry.walk(foe)], lanes = sea && port && dock ? [sea.walk(port),sea.walk(dock)] : null;
  const even = ([p,q]: ((p: Point) => number)[], at: Point, part: number) => { const u = p(at), v = q(at); return u < Infinity && v < Infinity && Math.abs(u-v) <= part*(u+v)/2; };
  const room = (open: (x: number, z: number) => boolean, x: number, z: number) => open(x,z) && [0,1,2,3,4,5].every(i => open(x+2.6*Math.cos(i*Math.PI/3),z+2.6*Math.sin(i*Math.PI/3)));
  for (let z=10-Z;z<=Z-10;z+=2) for (let x=10-X;x<=X-10;x+=2) {
    const p = { x, z };
    if (Math.abs(Math.sqrt(dist2(p,home))-Math.sqrt(dist2(p,foe))) > 6 || field.height(x,z) > 0 || field.sites.some(s => dist2(s,p) < OFF_FLAG**2)) continue;
    if (room((u,v) => dry.open(u,v) && !field.afloat(u,v),x,z) && even(ways,p,.08)) spots.push({ ...p, wet:false });
    else if (sea && lanes && room((u,v) => sea.open(u,v),x,z) && even(lanes,p,.12)) spots.push({ ...p, wet:true });
  }
  // No map without a place for it, whatever its shape.
  return spots.length ? spots : [{ ...paths.of('marine').snap({ x:clamp((home.x+foe.x)/2,-X,X), z:(home.z+foe.z)/2 }), wet:false }];
}
