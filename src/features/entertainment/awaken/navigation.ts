import type { Actor } from './battle';
import type { Landscape } from './landscape';
import { X, Z, clamp, dist2, type Point } from './arsenal';

const LOCAL = 25, MID = (LOCAL-1)/2, ORIGIN = MID*LOCAL+MID;
const W = X * 2, H = Z * 2, SIZE = W * H;
const cell = (x: number, z: number) =>
  clamp(Math.floor(x + X), 0, W - 1) + W * clamp(Math.floor(z + Z), 0, H - 1);
const cx = (i: number) => i % W - X + .5;
const cz = (i: number) => Math.floor(i / W) - Z + .5;
type Obstacle = Point & { radius: number };

// Reverse distance fields are shared across a formation. Only a change to the
// building footprints invalidates them. Aircraft bypass the ground grid.
export class Paths {
  private terrain = new Uint8Array(SIZE);
  private solid = new Uint8Array(SIZE);
  private queue = new Uint16Array(SIZE);
  private fields = new Map<number, Uint16Array>();
  private spare: Uint16Array[] = [];

  constructor(land: Landscape) {
    const {field} = land;
    for (let i = 0; i < SIZE; i++) {
      const x = cx(i), z = cz(i);
      if (Math.abs(x) > X - 1 || Math.abs(z) > Z - 1 || (field.bank(x,z) < 1 && !field.crossed(z))) this.terrain[i] = 1;
    }
    for (const h of land.ridges) {
      const r = h.radius+.9;
      for (let x=Math.floor(h.x-r)+.5;x<h.x+r;x++) {
        for (let z=Math.floor(h.z-r)+.5;z<h.z+r;z++) {
          if (dist2({x,z},h)<r*r) this.terrain[cell(x,z)] = 1;
        }
      }
    }
    this.solid.set(this.terrain);
  }

  rebuild(bases: Obstacle[]) {
    for (const field of this.fields.values()) this.spare.push(field);
    this.fields.clear();
    this.solid.set(this.terrain);
    for (const b of bases) {
      const r = b.radius + .85;
      for (let z = Math.floor(b.z - r); z <= b.z + r; z++) {
        for (let x = Math.floor(b.x - r); x <= b.x + r; x++) {
          if (Math.max(Math.abs(x + .5 - b.x), Math.abs(z + .5 - b.z)) < r) this.solid[cell(x, z)] = 1;
        }
      }
    }
  }

  // Can troops on foot get from one place to the other at all?
  joined(a: Point, b: Point) { return !!this.distances(this.nearest(a))[this.nearest(b)]; }

  open(x: number, z: number) { return !this.solid[cell(x, z)]; }

  nearest(p: Point) {
    const i = cell(p.x, p.z);
    if (!this.solid[i]) return i;
    let best = Infinity, k = i;
    for (let r = 1; r <= 10 && best > (r - 1) ** 2; r++) {
      for (let z = -r; z <= r; z++) {
        for (let x = -r; x <= r; x++) {
          if (Math.abs(x) !== r && Math.abs(z) !== r) continue;
          const j = cell(cx(i) + x, cz(i) + z), d = x * x + z * z;
          if (d < best && !this.solid[j]) { best = d; k = j; }
        }
      }
    }
    return k;
  }

  snap(p: Point): Point {
    const i = this.nearest(p);
    return { x: cx(i), z: cz(i) };
  }

  // Local occupancy is scratch space, separate from the shared terrain
  // fields. Rebuild only for a stalled actor, never per unit per frame.
  private local = new Int16Array(LOCAL*LOCAL);
  private frontier = new Uint16Array(LOCAL*LOCAL);

  detour(a: Actor, goal: Point, nearby: Actor[]): Point | null {
    const prev = this.local, queue = this.frontier;
    const px = (n:number) => a.x+n%LOCAL-MID;
    const pz = (n:number) => a.z+Math.floor(n/LOCAL)-MID;
    prev.fill(-1);
    for (let n=0;n<prev.length;n++) {
      const x = px(n), z = pz(n);
      if (Math.abs(x)>X-1.2 || Math.abs(z)>Z-1.2 || (!a.spec.air && !this.open(x,z))) prev[n]=-2;
    }
    for (const u of nearby) {
      const dx = u.x-a.x+MID, dz = u.z-a.z+MID;
      const r = Math.min(a.box.width,a.box.length)+Math.min(u.box.width,u.box.length);
      for (let z=Math.max(0,Math.ceil(dz-r));z<=Math.min(LOCAL-1,dz+r);z++)
        for (let x=Math.max(0,Math.ceil(dx-r));x<=Math.min(LOCAL-1,dx+r);x++)
          if ((x-dx)**2+(z-dz)**2<r*r) prev[z*LOCAL+x]=-2;
    }
    let head=0, tail=1, best=ORIGIN, score=Infinity;
    queue[0]=prev[ORIGIN]=ORIGIN;
    const offsets = [-1,1,-LOCAL,LOCAL];
    const field = a.spec.air ? null : this.fields.get(this.nearest(goal));
    while (head<tail) {
      const n = queue[head++], x = px(n), z = pz(n);
      const cost = field?.[cell(x,z)] || Math.hypot(x-goal.x,z-goal.z);
      if (n!==ORIGIN && cost<score) { best=n; score=cost; }
      for (const d of offsets) {
        const j=n+d;
        if (prev[j]!==-1 || Math.abs(j%LOCAL-n%LOCAL)>1) continue;
        prev[j]=n;
        queue[tail++]=j;
      }
    }
    if (best===ORIGIN) return null;
    // Return the furthest waypoint we can see without cutting a corner.
    for (let n=best;n!==ORIGIN;n=prev[n]) {
      const dx=px(n)-a.x, dz=pz(n)-a.z, samples=Math.ceil(Math.hypot(dx,dz)*2);
      let clear=true;
      for (let i=1;i<samples;i++) {
        if (prev[ORIGIN+Math.round(dx*i/samples)+LOCAL*Math.round(dz*i/samples)]===-2) {
          clear=false; break;
        }
      }
      if (clear) return { x:px(n), z:pz(n) };
    }
    return null;
  }

  private distances(goal: number) {
    const cached = this.fields.get(goal);
    if (cached) return cached;
    if (this.fields.size >= 48) {
      const oldest = this.fields.keys().next().value!;
      this.spare.push(this.fields.get(oldest)!);
      this.fields.delete(oldest);
    }
    const field = this.spare.pop() ?? new Uint16Array(SIZE);
    field.fill(0);
    this.queue[0] = goal;
    field[goal] = 1;
    let head = 0, tail = 1;
    const steps = [1, -1, W, -W];
    while (head < tail) {
      const i = this.queue[head++];
      for (let d = 0; d < 4; d++) {
        const j = i + steps[d];
        if (!this.solid[j] && !field[j]) {
          field[j] = field[i] + 1;
          this.queue[tail++] = j;
        }
      }
    }
    this.fields.set(goal, field);
    return field;
  }

  private clearPath(p: Point, i: number) {
    const vx = cx(i) - p.x, vz = cz(i) - p.z;
    const samples = Math.ceil((Math.abs(vx) + Math.abs(vz)) * 2);
    for (let s = 1; s <= samples; s++) {
      if (!this.open(p.x + vx * s / samples, p.z + vz * s / samples)) return false;
    }
    return true;
  }

  waypoint(p: Point, target: Point): Point {
    const goal = this.nearest(target);
    let i = cell(p.x, p.z);
    if (this.solid[i]) return this.snap(p);
    // A moving contact changes cells often. A direct approach on open
    // ground avoids flooding the entire map on every retarget.
    if (this.clearPath(p, goal)) return { x: cx(goal), z: cz(goal) };
    const field = this.distances(goal);
    // Skip ahead a few cells when there is line of sight, avoiding stair steps.
    let best = i;
    for (let n = 0; n < 7 && i !== goal; n++) {
      const dx = cx(goal) - cx(i), dz = cz(goal) - cz(i);
      const towardX = Math.sign(dx), towardZ = Math.sign(dz) * W;
      let j = i;
      if (Math.abs(dx) >= Math.abs(dz) && field[i + towardX] === field[i] - 1) j += towardX;
      else if (field[i + towardZ] === field[i] - 1) j += towardZ;
      else if (field[i + 1] === field[i] - 1) j++;
      else if (field[i - 1] === field[i] - 1) j--;
      else if (field[i + W] === field[i] - 1) j += W;
      else if (field[i - W] === field[i] - 1) j -= W;
      if (j === i || !field[j]) break;
      if (!this.clearPath(p, j)) break;
      i = best = j;
    }
    return { x: cx(best), z: cz(best) };
  }
}
