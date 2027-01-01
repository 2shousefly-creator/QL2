import { X, Z, clamp, type Point } from './arsenal';
import type { Actor } from './battle';
import type { Field } from './fields';
import type { Landscape } from './landscape';
import { DARK, FOG_H as H, FOG_W as W, LIT, REMEMBERED, type Recon } from './recon';

// What stands in the way of eyes and bullets, on the grid of the fog. Each
// kind of cover is one bit, so a lookout is a mask of what stops it.
export const LEAF = 1, ROCK = 2, HOUSE = 4, CREST = 8, PEAK = 16, BRICK = 32, IRON = 64;
const HARD = ROCK | HOUSE | CREST | PEAK | BRICK | IRON, ALL = LEAF | HARD;
// Buildings of either side hide nothing from anybody. They only take the bullets
// that are fired through them.
export const POST = ALL & ~HOUSE;
export type Wall = 'leaf' | 'rock' | 'house' | 'brick' | 'iron' | 'earth';
export const wallOf = (bit: number): Wall => bit & HOUSE ? 'house' : bit & BRICK ? 'brick' : bit & IRON ? 'iron' : bit & LEAF ? 'leaf' : bit & CREST ? 'earth' : 'rock';
// Mountains stop a view from a hilltop too. Lesser rocks do not.
export const MOUNTAIN = 2.8;
// From this height a unit looks over woods and rocks.
const CREST_HEIGHT = 1.6;
export const uphill = (a: Actor) => a.ground > CREST_HEIGHT && !a.spec.air;

const density = 2;
const TILE = 16, TILES_W = Math.ceil(W/TILE), TILES_H = Math.ceil(H/TILE);
// Leaves hide what lies deeper than this many samples.
const THICK = 8;
// How much of the first obstacle in a line of sight is lit up, enough to show
// all of a mountain.
const face = (bit: number) => bit & CREST ? 2 : bit & PEAK ? 14 : 9;

// Every sample within reach of a viewer, sorted into narrow sectors and by
// distance inside each. A look fills whole sectors up to the first obstacle.
const SECTORS = 480, REACH = 152, TURN = Math.PI*2;
// `upto` counts the samples of a sector within each whole distance, `offset`
// and `path` are the same steps as `step` and `ray` as distances in the grid.
let fan: { start: Uint32Array; step: Int32Array; far: Float32Array; ray: Int16Array; upto: Uint32Array; offset: Int32Array; path: Int32Array } | null = null;
function sectors() {
  if (fan) return fan;
  const lists: { x: number; y: number; d: number }[][] = Array.from({length:SECTORS},() => []);
  for (let y=-REACH;y<=REACH;y++) for (let x=-REACH;x<=REACH;x++) {
    const d = Math.hypot(x,y);
    if (d <= REACH) lists[Math.floor((Math.atan2(x,y)/TURN+1)*SECTORS) % SECTORS].push({x,y,d});
  }
  const start = new Uint32Array(SECTORS+1), total = lists.reduce((n,list) => n+list.length,0);
  const step = new Int32Array(total*2), far = new Float32Array(total), ray = new Int16Array(SECTORS*REACH*2);
  const upto = new Uint32Array(SECTORS*(REACH+1)), offset = new Int32Array(total), path = new Int32Array(SECTORS*REACH);
  let n = 0;
  lists.forEach((list,i) => {
    start[i] = n;
    for (const {x,y,d} of list.sort((a,b) => a.d-b.d)) { step[n*2] = x; step[n*2+1] = y; offset[n] = y*W+x; far[n++] = d; }
    for (let d=0,j=start[i];d<=REACH;d++) { while (j < n && far[j] <= d) j++; upto[i*(REACH+1)+d] = j; }
    const a = (i+.5)/SECTORS*TURN;
    for (let k=1;k<=REACH;k++) {
      ray[(i*REACH+k-1)*2] = Math.round(Math.sin(a)*k);
      ray[(i*REACH+k-1)*2+1] = Math.round(Math.cos(a)*k);
      path[i*REACH+k-1] = ray[(i*REACH+k-1)*2+1]*W+ray[(i*REACH+k-1)*2];
    }
  });
  start[SECTORS] = n;
  return fan = {start,step,far,ray,upto,offset,path};
}
// How far the full circle of a view reaches to either side in each row, taken
// from the very same distances.
const discs = new Map<number, Int16Array>();
function discOf(reach: number) {
  let disc = discs.get(reach);
  if (disc) return disc;
  const {step,far} = sectors();
  disc = new Int16Array(reach*2+1).fill(-1);
  for (let j=0;j<far.length;j++) if (far[j] <= reach) { const row = step[j*2+1]+reach; if (step[j*2] > disc[row]) disc[row] = step[j*2]; }
  discs.set(reach,disc);
  return disc;
}

const lit = new Int32Array(74000);
// Open ground is crossed in leaps. Each of these small squares knows how many
// squares it is from there to the next cover of a kind, or to the edge.
const PATCH = 8, PATCHES_W = W/PATCH, PATCHES_H = H/PATCH;
type View = { x: number; y: number; reach: number; mask: number; version: number; cells: Int32Array | null; bits: Uint32Array | null };

export class Sight {
  private solid = new Uint8Array(W*H);
  private draft = new Uint8Array(W*H);
  private readonly cover = new Uint8Array(W*H);
  private version = 0;
  // When each square of the grid last changed. Whoever looks elsewhere sees
  // the same as before.
  private readonly coverWords = new Uint32Array(this.cover.buffer);
  private readonly beforeWords = new Uint32Array(W*H/4);
  private readonly stamps = new Uint32Array(TILES_W*TILES_H);
  // The crests of every hill, and how many craters there were by then.
  private readonly crests = new Map<Field['mounds'][number], number[]>();
  private craters = 0;
  // How far the top of a hill can be made out in the sector just looked at.
  private hill = 0;
  // Buildings and resting troops look at the same ground every time.
  private views = new WeakMap<object, View>();

  constructor(private land: Landscape) {
    for (const _ of this.reform()) void _;
    this.cover.set(this.solid);
  }

  // Draws up woods, rocks, ruins and hills as they are now, one part at a time.
  // The new sheet counts from the next rebuild after the last part.
  *reform() {
    const {land,draft:solid} = this, {field} = land;
    solid.fill(0);
    let n = 0;
    for (const g of land.groves) for (const p of g.patches) { this.disc(solid,p,p.radius,LEAF); if (++n%60 === 0) yield; }
    for (const r of land.ridges) if (r.rank === 'hill') this.disc(solid,r,r.radius*.94,r.radius < MOUNTAIN ? ROCK : PEAK);
    for (const b of land.blasts) this.disc(solid,b,b.radius,0,0);
    for (const r of land.ridges) if (r.rank !== 'hill') this.disc(solid,r,r.radius*.94,r.radius < MOUNTAIN ? ROCK : PEAK);
    for (const r of land.ruins) for (const p of r.patches) this.disc(solid,p,p.radius,r.kind === 'house' || r.kind === 'wall' ? BRICK : IRON);
    yield;
    const fresh = field.craters.slice(this.craters);
    this.craters = field.craters.length;
    for (const m of field.mounds) {
      let crest = this.crests.get(m);
      if (!crest || fresh.some(c => Math.hypot(c.x-m.x,c.z-m.z) < c.radius+m.reach+12)) {
        const list = crest = [] as number[];
        this.each(m,m.reach,(x,z,i) => { if (field.height(x,z) > CREST_HEIGHT) list.push(i); });
        this.crests.set(m,crest);
        yield;
      }
      for (const i of crest) solid[i] |= CREST;
    }
    for (const line of field.dykes) for (const [k,p] of line.entries()) if (k%3 === 0)
      this.each(p,4,(x,z,i) => { if (!(solid[i]&CREST) && field.rampart(x,z) > CREST_HEIGHT) solid[i] |= CREST; });
    this.draft = this.solid;
    this.solid = solid;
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
      this.each(b,half,(x,z,i) => { if (Math.abs(x-b.x) <= half && Math.abs(z-b.z) <= half) this.cover[i] = HOUSE; });
    }
    this.version++;
    // Four samples at a time: they always lie in the same square of either size.
    const {stamps,kinds,version} = this, then = this.beforeWords, now = this.coverWords;
    this.leaps.clear();
    kinds.fill(0);
    for (let v=0,i=0;v<H;v++) {
      const tiles = (v/TILE|0)*TILES_W, patches = (v/PATCH|0)*PATCHES_W;
      for (let u=0;u<W;u+=4,i++) {
        const four = now[i];
        if (four !== then[i]) stamps[tiles+(u/TILE|0)] = version;
        if (four) kinds[patches+(u/PATCH|0)] |= four | four >>> 8 | four >>> 16 | four >>> 24;
      }
    }
    then.set(now);
  }
  // The kinds of cover in each small square, and for every set of kinds asked
  // for since the last change how far it is to the next one.
  private readonly kinds = new Uint8Array(PATCHES_W*PATCHES_H);
  private readonly leaps = new Map<number, Uint8Array>();
  private leap(mask: number) {
    let near = this.leaps.get(mask);
    if (near) return near;
    const {kinds} = this, w = PATCHES_W, h = PATCHES_H;
    near = new Uint8Array(w*h);
    for (let v=0,i=0;v<h;v++) for (let u=0;u<w;u++,i++) {
      if (kinds[i] & mask) continue;
      near[i] = 1+(u && v ? Math.min(near[i-1],near[i-w],near[i-w-1],u < w-1 ? near[i-w+1] : 0) : 0);
    }
    for (let v=h-1,i=w*h-1;v>=0;v--) for (let u=w-1;u>=0;u--,i--) if (near[i])
      near[i] = Math.min(near[i],1+(u < w-1 && v < h-1 ? Math.min(near[i+1],near[i+w],near[i+w+1],u ? near[i+w-1] : 0) : 0));
    this.leaps.set(mask,near);
    return near;
  }
  // Whether nothing has changed round here since a view was worked out.
  private same(x: number, y: number, reach: number, since: number) {
    if (since === this.version) return true;
    const left = Math.max(0,Math.floor((x-reach)/TILE)), right = Math.min(TILES_W-1,Math.floor((x+reach)/TILE));
    const top = Math.max(0,Math.floor((y-reach)/TILE)), bottom = Math.min(TILES_H-1,Math.floor((y+reach)/TILE));
    for (let v=top;v<=bottom;v++) for (let u=left;u<=right;u++) if (this.stamps[v*TILES_W+u] > since) return false;
    return true;
  }

  // What stops the view of a unit. A drone overhead looks down on everything.
  eyes(a: Actor) { return a.spec.air || a.spec.tags ? 0 : uphill(a) ? PEAK : POST; }
  // What stops its bullets. Towers fire out between the buildings around them.
  bars(a: Actor) { return a.spec.air || a.spec.tags ? 0 : uphill(a) ? PEAK : a.spec.size ? POST : ALL; }

  private depth(from: number, x: number, y: number, sector: number, reach: number, mask: number, near: Uint8Array, clear: boolean, open: number) {
    const {ray,path} = sectors(), {cover} = this, line = sector*REACH;
    let leaves = 0, inside = 0, kind = 0, k = 0;
    this.hill = 0;
    // Away from the edge the first cover on the way is a matter of one glance
    // a step, and most views never get any further.
    if (clear) for (k=open;;k++) {
      let bits = 0;
      while (k < reach && !(bits = cover[from+path[line+k]] & mask)) k++;
      if (k >= reach) return reach;
      if (!(bits & HARD)) { if (++leaves > THICK) return k; }
      else if (k > 1) break;
    }
    for (;k<reach;k++) {
      const at = (line+k)*2, u = x+ray[at], v = y+ray[at+1];
      if (!clear && (u < 0 || v < 0 || u >= W || v >= H)) return k;
      if (!inside) {
        const gap = near[(v/PATCH|0)*PATCHES_W+(u/PATCH|0)];
        if (gap) { k += (gap-1)*PATCH; continue; }
      }
      const bits = cover[from+path[line+k]] & mask;
      if (inside) {
        if (bits & kind && ++inside <= face(kind)) continue;
        if (kind === CREST) for (this.hill = k;this.hill<reach;this.hill++) {
          const on = (line+this.hill)*2, i = x+ray[on], j = y+ray[on+1];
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

  // Light up what somebody sees all round. This is the heaviest work of a
  // battle, so whole rows and whole sectors are lit at a time.
  look(map: Recon, who: object, p: Point, radius: number, mask: number, near = 0) {
    const x = clamp(Math.floor((p.x+X)*density),0,W-1), y = clamp(Math.floor((p.z+Z)*density),0,H-1);
    const reach = Math.min(REACH,Math.round(radius*density)), old = this.views.get(who);
    const still = !!old && old.x === x && old.y === y && old.reach === reach && old.mask === mask, same = still && this.same(x,y,reach,old.version);
    const grid = map.mask;
    if (same && old.cells) {
      const {cells} = old, bits = old.bits!, {words} = map;
      old.version = this.version;
      for (let i=0;i<cells.length;i++) words[cells[i]] |= bits[i];
      return;
    }
    const {start,step,far,upto,offset} = sectors(), close = near*density, from = y*W+x;
    // Nowhere near the edge of the map nothing has to be checked against it.
    const span = Math.ceil(Math.max(reach,close)), clear = x >= span && y >= span && x+span < W && y+span < H;
    const gaps = mask ? this.leap(mask) : null;
    // As far as this there is nothing in the way in any direction.
    const open = gaps ? Math.max(0,(gaps[(y/PATCH|0)*PATCHES_W+(x/PATCH|0)]-1)*PATCH) : reach, wide = close <= reach && (!gaps || clear && open >= reach);
    let n = 0;
    if (wide) {
      // Nothing in the way at all.
      const disc = discOf(reach);
      for (let v=Math.max(0,y-reach),last=Math.min(H-1,y+reach);v<=last;v++) {
        const half = disc[v-y+reach];
        grid.fill(LIT,v*W+Math.max(0,x-half),v*W+Math.min(W,x+half+1));
      }
    } else for (let s=0;s<SECTORS;s++) {
      let hill = 0, limit = reach;
      if (gaps) { limit = this.depth(from,x,y,s,reach,mask,gaps,clear,open); hill = this.hill; }
      limit = Math.max(close,limit);
      // Someone below knows the hill is there, but not who stands on it.
      const known = Math.max(limit,hill), end = start[s+1];
      let j = start[s];
      if (clear) {
        let to = upto[s*(REACH+1)+Math.min(REACH,Math.floor(limit))];
        while (to < end && far[to] <= limit) to++;
        if (still) for (;j<to;j++) { const i = from+offset[j]; grid[i] = LIT; lit[n++] = i; }
        else for (;j<to;j++) grid[from+offset[j]] = LIT;
        for (;j<end && far[j] <= known;j++) { const i = from+offset[j]; if (grid[i] === DARK) grid[i] = REMEMBERED; }
        continue;
      }
      for (;j<end && far[j] <= known;j++) {
        const u = x+step[j*2], v = y+step[j*2+1];
        if (u < 0 || v < 0 || u >= W || v >= H) continue;
        const i = v*W+u;
        if (far[j] <= limit) { grid[i] = LIT; if (still) lit[n++] = i; }
        else if (grid[i] === DARK) grid[i] = REMEMBERED;
      }
    }
    // Only remember the view of somebody who has been here before.
    const view: View = old ?? { x,y,reach,mask, version:0, cells:null, bits:null };
    view.x = x; view.y = y; view.reach = reach; view.mask = mask; view.version = this.version;
    view.cells = view.bits = null;
    if (still && !wide) this.keep(view,n);
    if (!old) this.views.set(who,view);
  }

  // Four samples side by side are lit in one go: the places of those that hold
  // any light, and which of the four do.
  private keep(view: View, n: number) {
    const {full,used} = this;
    let k = 0;
    for (let i=0;i<n;i++) {
      const w = lit[i] >> 2;
      if (!full[w]) used[k++] = w;
      full[w] |= this.quarter[lit[i]&3];
    }
    const cells = view.cells = used.slice(0,k), bits = view.bits = new Uint32Array(k);
    for (let i=0;i<k;i++) { bits[i] = full[cells[i]]; full[cells[i]] = 0; }
  }
  private readonly full = new Uint32Array(W*H/4);
  private readonly used = new Int32Array(74000);
  private readonly quarter = [0,1,2,3].map(i => new Uint32Array(new Uint8Array([0,1,2,3].map(j => i === j ? LIT : 0)).buffer)[0]);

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

  // A clear line between two units, for a flat trajectory unless told otherwise.
  open(a: Actor, b: Actor, mask = this.bars(a)) {
    return b.spec.air || !this.trace(a,b,mask,a.radius+.4,b.radius+.9);
  }

  // Whether somebody notices a unit within a given distance, on any side of it.
  notices(o: Actor, a: Actor, reach: number) {
    const d = (a.x-o.x)**2+(a.z-o.z)**2;
    if (d > reach*reach) return false;
    return d < (o.radius+NEAR)**2 || this.open(o,a,this.eyes(o));
  }
}

export const submerged = (a: Actor) => a.hidden && a.spec.cloak?.where === 'deep';
// Everybody notices what stands right next to them.
export const NEAR = 1.6;
// Where the front of a unit is: troops and turrets have it along their weapon,
// aircraft and ships ahead.
export const facing = (a: Actor) => a.spec.air || a.spec.group === 6 ? a.yaw : a.aim;
