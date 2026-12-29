import { PERISCOPE, X, Z, arsenalOf, clamp, heading, shortTurn, viewAngle, type Point } from './arsenal';
import type { Actor } from './battle';
import type { Field } from './fields';
import type { Landscape } from './landscape';
import { DARK, FOG_H as H, FOG_W as W, LIT, REMEMBERED, type Recon } from './recon';

// What stands in the way of eyes and bullets, on the grid of the fog. Each
// kind of cover is one bit, so a lookout is a mask of what stops it.
export const LEAF = 1, ROCK = 2, HOUSE = 4, CREST = 8, PEAK = 16, BRICK = 32, IRON = 64;
const HARD = ROCK | HOUSE | CREST | PEAK | BRICK | IRON, ALL = LEAF | HARD;
// A lookout among its own buildings.
export const POST = ALL & ~HOUSE;
export type Wall = 'leaf' | 'rock' | 'house' | 'brick' | 'iron' | 'earth';
export const wallOf = (bit: number): Wall => bit & HOUSE ? 'house' : bit & BRICK ? 'brick' : bit & IRON ? 'iron' : bit & LEAF ? 'leaf' : bit & CREST ? 'earth' : 'rock';
// Mountains stop a view from a hilltop too. Lesser rocks do not.
export const MOUNTAIN = 2.8;
// From this height a unit looks over woods, rocks and houses.
const CREST_HEIGHT = 1.6;
export const uphill = (a: Actor) => a.ground > CREST_HEIGHT && !a.spec.air;

const density = 2;
const TILE = 16, TILES_W = Math.ceil(W/TILE), TILES_H = Math.ceil(H/TILE);
// Leaves hide what lies deeper than this many samples.
const THICK = 8;
// How much of the first obstacle in a line of sight is lit up, enough to show
// all of a mountain or a house.
const face = (bit: number) => bit & HOUSE ? 13 : bit & CREST ? 2 : bit & PEAK ? 14 : 9;

// Every sample within reach of a viewer, sorted into narrow sectors and by
// distance inside each. A look fills whole sectors up to the first obstacle.
const SECTORS = 480, REACH = 132, TURN = Math.PI*2;
let fan: { start: Uint32Array; step: Int32Array; far: Float32Array; ray: Int16Array } | null = null;
function sectors() {
  if (fan) return fan;
  const lists: { x: number; y: number; d: number }[][] = Array.from({length:SECTORS},() => []);
  for (let y=-REACH;y<=REACH;y++) for (let x=-REACH;x<=REACH;x++) {
    const d = Math.hypot(x,y);
    if (d <= REACH) lists[Math.floor((Math.atan2(x,y)/TURN+1)*SECTORS) % SECTORS].push({x,y,d});
  }
  const start = new Uint32Array(SECTORS+1), total = lists.reduce((n,list) => n+list.length,0);
  const step = new Int32Array(total*2), far = new Float32Array(total), ray = new Int16Array(SECTORS*REACH*2);
  let n = 0;
  lists.forEach((list,i) => {
    start[i] = n;
    for (const {x,y,d} of list.sort((a,b) => a.d-b.d)) { step[n*2] = x; step[n*2+1] = y; far[n++] = d; }
    const a = (i+.5)/SECTORS*TURN;
    for (let k=1;k<=REACH;k++) {
      ray[(i*REACH+k-1)*2] = Math.round(Math.sin(a)*k);
      ray[(i*REACH+k-1)*2+1] = Math.round(Math.cos(a)*k);
    }
  });
  start[SECTORS] = n;
  return fan = {start,step,far,ray};
}

const lit = new Int32Array(60000);
type View = { x: number; y: number; from: number; count: number; reach: number; mask: number; version: number; cells: Int32Array | null };

export class Sight {
  private readonly solid = new Uint8Array(W*H);
  private readonly cover = new Uint8Array(W*H);
  private version = 0;
  // When each square of the grid last changed. Whoever looks elsewhere sees
  // the same as before.
  private readonly before = new Uint8Array(W*H);
  private readonly stamps = new Uint32Array(TILES_W*TILES_H);
  // The crests of every hill, and how many craters there were by then.
  private readonly crests = new Map<Field['mounds'][number], number[]>();
  private craters = 0;
  // How far the top of a hill can be made out in the sector just looked at.
  private hill = 0;
  // Buildings and resting troops look at the same ground every time.
  private views = new WeakMap<object, View>();

  constructor(private land: Landscape) {
    this.reform();
    this.cover.set(this.solid);
  }

  // Draws up woods, rocks, ruins and hills as they are now.
  reform() {
    const {land,solid} = this, {field} = land;
    solid.fill(0);
    for (const g of land.groves) for (const p of g.patches) this.disc(solid,p,p.radius,LEAF);
    for (const r of land.ridges) if (r.rank === 'hill') this.disc(solid,r,r.radius*.94,r.radius < MOUNTAIN ? ROCK : PEAK);
    for (const b of land.blasts) this.disc(solid,b,b.radius,0,0);
    for (const r of land.ridges) if (r.rank !== 'hill') this.disc(solid,r,r.radius*.94,r.radius < MOUNTAIN ? ROCK : PEAK);
    for (const r of land.ruins) for (const p of r.patches) this.disc(solid,p,p.radius,r.kind === 'house' || r.kind === 'wall' ? BRICK : IRON);
    const fresh = field.craters.slice(this.craters);
    this.craters = field.craters.length;
    for (const m of field.mounds) {
      let crest = this.crests.get(m);
      if (!crest || fresh.some(c => Math.hypot(c.x-m.x,c.z-m.z) < c.radius+m.reach+12)) {
        const list = crest = [] as number[];
        this.each(m,m.reach,(x,z,i) => { if (field.height(x,z) > CREST_HEIGHT) list.push(i); });
        this.crests.set(m,crest);
      }
      for (const i of crest) solid[i] |= CREST;
    }
  }

  private each(p: Point, r: number, act: (x: number, z: number, i: number) => void) {
    const left = Math.max(0,Math.floor((p.x-r+X)*density)), right = Math.min(W-1,Math.ceil((p.x+r+X)*density));
    const top = Math.max(0,Math.floor((p.z-r+Z)*density)), bottom = Math.min(H-1,Math.ceil((p.z+r+Z)*density));
    for (let j=top;j<=bottom;j++) for (let i=left;i<=right;i++) act((i+.5)/density-X,(j+.5)/density-Z,j*W+i);
  }
  private disc(grid: Uint8Array, p: Point, r: number, bit: number, keep = 255) {
    this.each(p,r,(x,z,i) => { if ((x-p.x)**2+(z-p.z)**2 <= r*r) grid[i] = grid[i] & keep | bit; });
  }

  // Trees of their own may have been cleared since. Buildings stand in the way
  // themselves.
  rebuild(buildings: readonly Actor[]) {
    this.cover.set(this.solid);
    for (const t of this.land.trees) this.disc(this.cover,t,1.1,LEAF);
    for (const b of buildings) {
      const half = b.radius*b.spec.trim;
      if (b.kind === 'runway') { this.each(b,b.radius,(_x,_z,i) => { this.cover[i] &= ~LEAF; }); continue; }
      this.each(b,half,(x,z,i) => { if (Math.abs(x-b.x) <= half && Math.abs(z-b.z) <= half) this.cover[i] = HOUSE; });
    }
    this.version++;
    const {before,cover,stamps} = this;
    for (let i=0;i<before.length;i++) if (before[i] !== cover[i]) stamps[Math.floor(i/W/TILE)*TILES_W+Math.floor(i%W/TILE)] = this.version;
    before.set(cover);
  }
  // Whether nothing has changed round here since a view was worked out.
  private same(x: number, y: number, reach: number, since: number) {
    if (since === this.version) return true;
    const left = Math.max(0,Math.floor((x-reach)/TILE)), right = Math.min(TILES_W-1,Math.floor((x+reach)/TILE));
    const top = Math.max(0,Math.floor((y-reach)/TILE)), bottom = Math.min(TILES_H-1,Math.floor((y+reach)/TILE));
    for (let v=top;v<=bottom;v++) for (let u=left;u<=right;u++) if (this.stamps[v*TILES_W+u] > since) return false;
    return true;
  }

  // What stops the view of a unit, or its bullets.
  eyes(a: Actor) { return a.spec.air ? 0 : uphill(a) ? PEAK : a.spec.size ? ALL & ~HOUSE : ALL; }

  private depth(x: number, y: number, sector: number, reach: number, mask: number) {
    const {ray} = sectors(), {cover} = this;
    let leaves = 0, inside = 0, kind = 0;
    this.hill = 0;
    if (!mask) return reach;
    for (let k=0;k<reach;k++) {
      const at = (sector*REACH+k)*2, u = x+ray[at], v = y+ray[at+1];
      if (u < 0 || v < 0 || u >= W || v >= H) return k;
      const bits = cover[v*W+u] & mask;
      if (inside) {
        if (bits & kind && ++inside <= face(kind)) continue;
        if (kind === CREST) for (this.hill = k;this.hill<reach;this.hill++) {
          const on = (sector*REACH+this.hill)*2, i = x+ray[on], j = y+ray[on+1];
          if (i < 0 || j < 0 || i >= W || j >= H || !(cover[j*W+i] & CREST)) break;
        }
        return k;
      } else if (bits & HARD) {
        // Brushing past the edge of something does not blind anybody.
        if (k < 2) continue;
        inside = 1;
        kind = bits & HARD;
      } else if (bits && ++leaves > THICK) return k;
    }
    return reach;
  }

  // Light up what somebody sees. A bearing of null looks all round.
  look(map: Recon, who: object | null, p: Point, radius: number, mask: number, bearing: number | null = null, angle = TURN, near = 0) {
    const x = clamp(Math.floor((p.x+X)*density),0,W-1), y = clamp(Math.floor((p.z+Z)*density),0,H-1);
    const reach = Math.min(REACH,Math.round(radius*density)), round = bearing == null || angle >= TURN;
    const count = round ? SECTORS : Math.max(1,Math.round(angle/TURN*SECTORS));
    const from = round ? 0 : ((Math.round((bearing-angle/2)/TURN*SECTORS) % SECTORS)+SECTORS) % SECTORS;
    const old = who ? this.views.get(who) : undefined, same = !!old && old.x === x && old.y === y && old.from === from && old.count === count &&
      old.reach === reach && old.mask === mask && this.same(x,y,reach,old.version);
    const grid = map.mask;
    if (same && old.cells) { old.version = this.version; for (const i of old.cells) grid[i] = LIT; return; }
    const {start,step,far} = sectors(), close = near*density;
    let n = 0;
    for (let s=0;s<SECTORS;s++) {
      const ahead = (s-from+SECTORS) % SECTORS < count;
      if (!ahead && !close) continue;
      const limit = ahead ? Math.max(close,this.depth(x,y,s,reach,mask)) : close;
      // Someone below knows the hill is there, but not who stands on it.
      const known = ahead ? Math.max(limit,this.hill) : limit;
      for (let j=start[s];j<start[s+1] && far[j] <= known;j++) {
        const u = x+step[j*2], v = y+step[j*2+1];
        if (u < 0 || v < 0 || u >= W || v >= H) continue;
        const i = v*W+u;
        if (far[j] <= limit) { grid[i] = LIT; lit[n++] = i; }
        else if (grid[i] === DARK) grid[i] = REMEMBERED;
      }
    }
    // Only remember a view once it has been asked for twice.
    if (who) this.views.set(who,{ x,y,from,count,reach,mask, version:this.version, cells:same ? lit.slice(0,n) : null });
  }

  // How far along a straight line something gets before it is stopped, from
  // 0 to 1, and by what. Both ends keep a little clearance.
  trace(a: Point, b: Point, mask: number, start = 1, end = 1): { t: number; bit: number } | null {
    if (!mask) return null;
    const dx = b.x-a.x, dz = b.z-a.z, length = Math.hypot(dx,dz), n = Math.ceil(length*density*1.2);
    let leaves = 0;
    for (let i=1;i<n;i++) {
      const t = i/n, d = length*t;
      if (d < start) continue;
      if (length-d < end) return null;
      const u = Math.floor((a.x+dx*t+X)*density), v = Math.floor((a.z+dz*t+Z)*density);
      if (u < 0 || v < 0 || u >= W || v >= H) return null;
      const bits = this.cover[v*W+u] & mask;
      if (bits & HARD) return { t, bit:bits & HARD };
      if (bits && ++leaves > THICK*1.2) return { t, bit:LEAF };
    }
    return null;
  }

  // A clear line between two units, for the eyes or for a flat trajectory.
  open(a: Actor, b: Actor) {
    return b.spec.air || !this.trace(a,b,this.eyes(a),a.radius+.4,b.radius+.9);
  }

  // Whether somebody notices a unit within a given distance. Radar sweeps the
  // sky all round, everybody else has to face the right way.
  notices(o: Actor, a: Actor, reach: number) {
    const d = (a.x-o.x)**2+(a.z-o.z)**2;
    if (d > reach*reach) return false;
    if (d < (o.radius+NEAR)**2) return true;
    const half = viewOf(o)/2;
    if (!(a.spec.air && radar(o)) && !o.spec.size && Math.abs(shortTurn(heading(o,a)-facing(o))) > half &&
      !(steers(o) && Math.abs(shortTurn(heading(o,a)-o.yaw)) <= half)) return false;
    return this.open(o,a);
  }
}

export const submerged = (a: Actor) => a.hidden && a.spec.cloak?.where === 'deep';
// How wide somebody looks at this moment.
export const viewOf = (a: Actor) => submerged(a) ? PERISCOPE.view*Math.PI/180 : viewAngle(a.kind);
// Everybody notices what stands right next to them.
export const NEAR = 1.6;
export const radar = (a: Actor) => !!a.spec.size || !a.spec.air && a.spec.group > 0 && arsenalOf(a.spec).some(w => w.hits[4]);
// Troops and turrets look along their weapon, aircraft and ships ahead.
// The gun may be busy with somebody at the side. The driver watches the way.
export const steers = (a: Actor) => a.moving && !a.spec.air && a.spec.group !== 6 && Math.abs(shortTurn(a.aim-a.yaw)) > .3;
export const facing = (a: Actor) => a.spec.air || a.spec.group === 6 ? a.yaw : a.aim;
