import { CAPTURE_TIME, GUARD, X, Z, dist2, world, type Point } from './arsenal';
import { STEP, alive, type Actor, type Battle } from './battle';
import { nudge, clearOf } from './drops';
import { LIT } from './recon';

// Crates of supplies that turn up all over the field. Nobody is told where:
// they have to be found. A few come down close to one of the two bases, most
// of them anywhere else, no matter how far from either army. A crate stays
// until somebody has its ring to himself for five seconds.
export const EVERY = 30, WORTH = 350, REACH = world(2);
// Steps of the battle between two looks at who stands where, and in seconds.
// Not worked out from STEP, which is not there yet when this file is read.
const BEAT = 6, LOOK = .2;
// Half the width of a crate, how far apart two of them lie, and the share of
// those that come down near a base.
const GIRTH = 1.3, APART = 17, NEAR = .3;
// More than anybody could still be looking for. The rest is left out.
export const MOST = 40;

export interface Stock extends Point {
  at: number; contender: 0 | 1 | null; seconds: number; contested: boolean;
  // Which side has come across it, one bit for each.
  known: number;
}

export class Supplies {
  // Plain values only: all of it goes into a saved match. `n` counts all that
  // ever came down and `near` those next to a base.
  readonly state = { n: 0, near: 0, next: EVERY, list: [] as Stock[] };
  // Taken a moment ago, for whoever draws it.
  taken: (Point & { side: 0 | 1; at: number })[] = [];
  private readonly spots: readonly Point[];

  // In a mission about crates of its own there are no others.
  constructor(private b: Battle, private open: boolean) { this.spots = open ? survey(b) : []; }

  get list(): readonly Stock[] { return this.state.list; }

  // How long a crate has been held at the moment `now` of a picture. The count
  // itself goes up in lumps, once a look, and what is drawn must not.
  held(c: Stock, now: number) {
    const {b} = this;
    if (c.contender == null || b.secured || b.winner != null) return c.seconds;
    return Math.min(CAPTURE_TIME,c.seconds+b.tick%BEAT*STEP+Math.max(0,now-b.time));
  }

  around(places: Map<Actor, Point>) { for (const c of this.list) clearOf(this.b,c,GIRTH,places); }

  // Every step, for whoever drives into one.
  part() { for (const c of this.list) if (c.contender != null || c.contested) nudge(this.b,c,GIRTH); }

  look() {
    const {b,state:s} = this, {time} = b;
    if (!this.open || b.secured || b.winner != null) return;
    if (time >= s.next) { s.next += EVERY; this.place(); }
    if (this.taken.length) this.taken = this.taken.filter(t => time-t.at < 2);
    for (const c of [...s.list]) {
      for (const side of [0,1] as const) if (b.scouts[side].state(c) === LIT) c.known |= 1 << side;
      let mask = 0;
      for (const a of b.actors) if (a.side !== GUARD && a.spec.speed && !a.spec.air && alive(a) && dist2(a,c) <= REACH**2) mask |= 1 << a.side;
      c.contested = mask === 3;
      const side = mask === 1 ? 0 : mask === 2 ? 1 : null;
      if (side == null || side !== c.contender) { c.contender = side; c.seconds = 0; continue; }
      c.seconds += LOOK;
      if (c.seconds >= CAPTURE_TIME-1e-6) this.take(c,side);
    }
  }

  private take(c: Stock, side: 0 | 1) {
    const {b,state} = this;
    state.list.splice(state.list.indexOf(c),1);
    this.taken.push({ x:c.x, z:c.z, side, at:b.time });
    if (!side) b.tally.crates++;
    if (b.hqs[side]) {
      b.armies[side].cash += WORTH;
      if (!side) b.notify('Đã nhặt hòm tiếp tế • +'+WORTH);
      return;
    }
    // Without a base there is nothing to spend it on. It patches up whoever is
    // standing around.
    for (const a of b.actors) if (a.side === side && a.spec.speed && dist2(a,c) < 16**2) a.hp = Math.min(a.spec.hp,a.hp+a.spec.hp*.3);
    if (!side) b.notify('Đã nhặt hòm tiếp tế • +30% máu');
  }

  // Dice of its own, so that nothing else in the battle changes with it.
  private roll(salt: number) {
    let n = Math.imul(this.b.setup.seed*37+this.state.n*6271+salt*92821,2654435761);
    n = Math.imul(n^n>>>15,2246822519);
    n = Math.imul(n^n>>>13,3266489917);
    return ((n^n>>>16)>>>0)/4294967296;
  }

  private place() {
    if (this.list.length >= MOST) return;
    const {b,state:s} = this, {homes} = b.field, sites = b.actors.filter(a => a.spec.size && alive(a));
    s.n++;
    // There are thousands of places, so what keeps them apart is listed once.
    const keep = [...s.list.map(c => [c.x,c.z,APART**2]),...sites.map(a => [a.x,a.z,(a.radius+4)**2])];
    const free = this.spots.filter(({x,z}) => {
      for (const [u,v,r] of keep) if ((u-x)*(u-x)+(v-z)*(v-z) < r) return false;
      return true;
    });
    // Those near a base go to one side and to the other by turns.
    const near = this.roll(1) < NEAR, home = homes[s.near%2];
    let pool = near ? free.filter(p => dist2(p,home) > 15**2 && dist2(p,home) < 36**2) : free.filter(p => homes.every(h => dist2(p,h) > 42**2));
    if (near && pool.length) s.near++;
    if (!pool.length) pool = free;
    const p = pool[Math.floor(this.roll(2)*pool.length)];
    if (p) s.list.push({ x:p.x, z:p.z, at:b.time, contender:null, seconds:0, contested:false, known:0 });
  }
}

// Every flat place a tank of either side can drive to.
function survey(b: Battle): Point[] {
  const {field,paths} = b, dry = paths.of('abrams'), ways = field.homes.map(h => dry.walk(h)), spots: Point[] = [];
  for (let z=9-Z;z<=Z-9;z+=2) for (let x=9-X;x<=X-9;x+=2) {
    const p = { x:x+.5, z:z+.5 };
    if (field.height(p.x,p.z) > 0 || field.afloat(p.x,p.z) || field.sites.some(s => dist2(s,p) < 15**2)) continue;
    if (!dry.open(p.x,p.z) || ![0,1,2,3,4,5].every(i => dry.open(p.x+2.4*Math.cos(i*Math.PI/3),p.z+2.4*Math.sin(i*Math.PI/3)))) continue;
    if (ways.some(way => way(p) < Infinity)) spots.push(p);
  }
  return spots;
}
