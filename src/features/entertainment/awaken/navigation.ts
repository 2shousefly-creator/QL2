import type { Actor } from './battle';
import type { Landscape } from './landscape';
import { SPECS, X, Z, clamp, dist2, type Kind, type Point } from './arsenal';

const LOCAL = 25, MID = (LOCAL-1)/2, ORIGIN = MID*LOCAL+MID;
const W = X * 2, H = Z * 2, SIZE = W * H;
const cell = (x: number, z: number) =>
  clamp(Math.floor(x + X), 0, W - 1) + W * clamp(Math.floor(z + Z), 0, H - 1);
const cx = (i: number) => i % W - X + .5;
const cz = (i: number) => Math.floor(i / W) - Z + .5;
type Obstacle = Point & { radius: number };

// Resistance infantry slip between the trees. Every other unit on the
// ground, on either side, has to go round.
export const woodsman = (kind: Kind) => SPECS[kind].group === 0 && SPECS[kind].faction === 'kc';

// Hulls may brush past the outer cells of an obstacle, but a route keeps
// away from them where there is room to swing wide.
const TIGHT = 1, SOLID = 2;
const STRAIGHT = 5, DIAGONAL = 7, SQUEEZE = 3;
const DX = [1,-1,0,0,1,1,-1,-1], DZ = [0,0,1,-1,1,-1,1,-1];
const AROUND = DX.map((x,d) => x+W*DZ[d]);
// How many cells of a route are searched for the furthest one in sight.
const AHEAD = 26;
const FIELDS = 48;
// Waiting lists of a flood, one per cost. The ring outlasts the dearest step.
const ring: number[][] = Array.from({length:16},() => []);
const queue = new Uint16Array(SIZE);
const spare: Uint16Array[] = [];

function block(mask: Uint8Array, p: Point, r: number) {
  for (let x=Math.floor(p.x-r)+.5;x<p.x+r;x++) for (let z=Math.floor(p.z-r)+.5;z<p.z+r;z++)
    if (dist2({x,z},p) < r*r) mask[cell(x,z)] = SOLID;
}

// Steps from one cell to every other that can be reached. 0 is out of reach.
function survey(mask: Uint8Array, start: number) {
  const steps = new Uint16Array(SIZE);
  queue[0] = start;
  steps[start] = 1;
  for (let head=0,tail=1;head<tail;head++) {
    const i = queue[head];
    for (let d=0;d<4;d++) {
      const j = i+AROUND[d];
      if (mask[j] === SOLID || steps[j]) continue;
      steps[j] = steps[i]+1;
      queue[tail++] = j;
    }
  }
  return steps;
}

// The ground as one kind of traveller finds it. Reverse distance fields are
// shared across a formation. Only a change to the building footprints
// invalidates them.
export class Ground {
  private solid = new Uint8Array(SIZE);
  private fields = new Map<number, Uint16Array>();
  // New floods that can still wait their turn in this step.
  budget = 0;

  constructor(private terrain: Uint8Array, private trees: readonly Point[] = []) {
    for (let i=0;i<SIZE;i++) {
      if (terrain[i] === SOLID) continue;
      for (const step of AROUND) if (terrain[i+step] === SOLID) { terrain[i] = TIGHT; break; }
    }
    this.rebuild([]);
  }

  rebuild(bases: Obstacle[]) {
    for (const field of this.fields.values()) spare.push(field);
    this.fields.clear();
    this.solid.set(this.terrain);
    for (const t of this.trees) {
      // A foundation has cleared the trees it covers.
      if (bases.some(b => Math.max(Math.abs(t.x-b.x),Math.abs(t.z-b.z)) < b.radius+1)) continue;
      for (let z=Math.floor(t.z-2);z<=t.z+2;z++) for (let x=Math.floor(t.x-2);x<=t.x+2;x++) {
        const d = Math.hypot(x+.5-t.x,z+.5-t.z), i = cell(x,z);
        if (d < 1) this.solid[i] = SOLID;
        else if (d < 2 && !this.solid[i]) this.solid[i] = TIGHT;
      }
    }
    for (const b of bases) {
      const r = b.radius + .85, edge = r + 1;
      for (let z = Math.floor(b.z - edge); z <= b.z + edge; z++) {
        for (let x = Math.floor(b.x - edge); x <= b.x + edge; x++) {
          const d = Math.max(Math.abs(x + .5 - b.x), Math.abs(z + .5 - b.z)), i = cell(x, z);
          if (d < r) this.solid[i] = SOLID;
          else if (d < edge && !this.solid[i]) this.solid[i] = TIGHT;
        }
      }
    }
  }

  open(x: number, z: number) { return this.solid[cell(x, z)] !== SOLID; }

  private nearest(p: Point) {
    const i = cell(p.x, p.z);
    if (this.solid[i] !== SOLID) return i;
    let best = Infinity, k = i;
    for (let r = 1; r <= 24 && best > (r - 1) ** 2; r++) {
      for (let z = -r; z <= r; z++) {
        for (let x = -r; x <= r; x++) {
          if (Math.abs(x) !== r && Math.abs(z) !== r) continue;
          const j = cell(cx(i) + x, cz(i) + z), d = x * x + z * z;
          if (d < best && this.solid[j] !== SOLID) { best = d; k = j; }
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
    // Distance along the route where one is known, else as the crow flies.
    const here = cell(a.x,a.z), known = a.spec.air ? -1 : this.known(this.nearest(goal),here,6);
    const field = this.fields.get(known);
    const cost = (x: number, z: number) => field?.[here] ?
      (field[cell(x,z)] || 0xffff)/STRAIGHT : Math.hypot(x-goal.x,z-goal.z);
    // Only leave for somewhere closer. A unit already as near as it can get
    // stays there instead of pacing up and down.
    let head=0, tail=1, best=ORIGIN, score=cost(a.x,a.z)-.5;
    queue[0]=prev[ORIGIN]=ORIGIN;
    const offsets = [-1,1,-LOCAL,LOCAL];
    while (head<tail) {
      const n = queue[head++], c = cost(px(n),pz(n));
      if (n!==ORIGIN && c<score) { best=n; score=c; }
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

  // A finished field for this goal, or for one close enough to it to serve
  // a traveller who is still far away. -1 when there is none.
  private known(goal: number, from: number, slack: number) {
    if (this.fields.has(goal)) return goal;
    let best = -1, reach = slack*slack;
    for (const [g,field] of this.fields) {
      const d = (cx(g)-cx(goal))**2 + (cz(g)-cz(goal))**2;
      if (d <= reach && field[from]) { best = g; reach = d; }
    }
    return best;
  }

  private corner(i: number, d: number) {
    return d > 3 && (this.solid[i+DX[d]] === SOLID || this.solid[i+W*DZ[d]] === SOLID);
  }

  private flood(goal: number) {
    if (this.fields.size >= FIELDS) {
      const oldest = this.fields.keys().next().value!;
      spare.push(this.fields.get(oldest)!);
      this.fields.delete(oldest);
    }
    const field = spare.pop() ?? new Uint16Array(SIZE), {solid} = this;
    field.fill(0);
    field[goal] = 1;
    ring[1].push(goal);
    for (let cost=1,left=1;left;cost++) {
      const batch = ring[cost & 15];
      for (const i of batch) {
        left--;
        // A cheaper way here was found after this entry was queued.
        if (field[i] !== cost) continue;
        for (let d=0;d<8;d++) {
          const j = i+AROUND[d];
          if (solid[j] === SOLID || this.corner(i,d)) continue;
          const c = cost+(d>3 ? DIAGONAL : STRAIGHT)+(solid[j] ? SQUEEZE : 0);
          if (field[j] && field[j] <= c) continue;
          field[j] = c;
          ring[c & 15].push(j);
          left++;
        }
      }
      batch.length = 0;
    }
    this.fields.set(goal,field);
  }

  // Is the straight line to a cell free? A limit of TIGHT also keeps it off
  // the edges of obstacles, apart from any the traveller stands beside.
  private clear(p: Point, i: number, limit: number) {
    const vx = cx(i)-p.x, vz = cz(i)-p.z, length = Math.hypot(vx,vz);
    const samples = Math.ceil(length*2.5);
    for (let s=1;s<=samples;s++) {
      const n = this.solid[cell(p.x+vx*s/samples,p.z+vz*s/samples)];
      if (n >= limit && (n === SOLID || length*s/samples > 1.5)) return false;
    }
    return true;
  }

  // The next point to steer for. A patient traveller already has one, and
  // gets null when this step has no time left for another flood.
  waypoint(p: Point, target: Point, patient = false): Point | null {
    const from = cell(p.x,p.z);
    if (this.solid[from] === SOLID) return this.snap(p);
    const end = this.nearest(target);
    // A direct approach on open ground needs no field at all.
    if (this.clear(p,end,SOLID)) return { x:cx(end), z:cz(end) };
    let goal = this.known(end,from,Math.min(5,.12*Math.sqrt(dist2(p,target))));
    if (goal < 0) {
      if (patient && this.budget <= 0) return null;
      this.budget--;
      this.flood(goal = end);
    }
    const field = this.fields.get(goal)!;
    // Keep the busiest fields at the young end of the cache.
    this.fields.delete(goal);
    this.fields.set(goal,field);
    // Follow the route and aim for its furthest point in plain sight, so a
    // turn starts well ahead of the obstacle instead of against it.
    let i = from, first = from, far = -1, wide = -1, lost = 0;
    for (let n=1;n<=AHEAD && i!==goal && lost<6;n++) {
      const gx = cx(goal)-cx(i), gz = cz(goal)-cz(i);
      let next = -1, low = Infinity, straight = -Infinity;
      for (let d=0;d<8;d++) {
        const j = i+AROUND[d];
        if (!field[j] || this.corner(i,d)) continue;
        const c = field[j]+(d>3 ? DIAGONAL : STRAIGHT);
        const along = (DX[d]*gx+DZ[d]*gz)*(d>3 ? .7071 : 1);
        if (c<low || (c===low && along>straight)) { next = j; low = c; straight = along; }
      }
      if (next < 0 || field[next] >= field[i]) break;
      i = next;
      if (n === 1) first = i;
      if (!this.clear(p,i,SOLID)) { lost++; continue; }
      far = i;
      lost = 0;
      if (n > 2 && this.clear(p,i,TIGHT)) wide = i;
    }
    const best = wide >= 0 ? wide : far >= 0 ? far : first;
    return { x:cx(best), z:cz(best) };
  }
}

// Aircraft bypass the ground grid.
export class Paths {
  private readonly common: Ground;
  private readonly ranger: Ground;

  constructor(land: Landscape) {
    const {field} = land, bare = new Uint8Array(SIZE);
    for (let i = 0; i < SIZE; i++) {
      const x = cx(i), z = cz(i);
      if (Math.abs(x) > X - 1 || Math.abs(z) > Z - 1 || (field.bank(x,z) < 1 && !field.crossed(z))) bare[i] = SOLID;
    }
    for (const h of land.ridges) block(bare,h,h.radius+.9);
    const start = cell(field.homes[0].x,field.homes[0].z), plain = survey(bare,start);
    const plant = () => {
      const mask = bare.slice();
      for (const grove of land.groves) for (const p of grove.patches) block(mask,p,p.radius+.8);
      return mask;
    };
    let wooded = plant(), reach = survey(wooded,start);
    // Trees must not seal off a place both armies fight over. Fell the ones
    // across the shortest way in, before anything is drawn.
    const places = [field.homes[1],...field.sites,...field.crates,...field.camps,...field.entries];
    if (field.exit) places.push(field.exit);
    for (const p of places) {
      let i = cell(p.x,p.z);
      if (reach[i] || !plain[i]) continue;
      const track: Point[] = [];
      while (!reach[i]) {
        track.push({ x:cx(i), z:cz(i) });
        for (let d=0;d<4;d++) if (plain[i+AROUND[d]] === plain[i]-1) { i += AROUND[d]; break; }
      }
      land.fell(track,2.2);
      wooded = plant();
      reach = survey(wooded,start);
    }
    // Clearings nobody can walk to count as part of the obstacle round them,
    // so an order into one leads to the nearest ground outside.
    for (let i=0;i<SIZE;i++) {
      if (!plain[i]) bare[i] = SOLID;
      if (!reach[i]) wooded[i] = SOLID;
    }
    this.ranger = new Ground(bare);
    this.common = new Ground(wooded,land.trees);
  }

  of(kind: Kind) { return woodsman(kind) ? this.ranger : this.common; }

  rebuild(bases: Obstacle[]) {
    this.common.rebuild(bases);
    this.ranger.rebuild(bases);
  }

  // Called once per step, so a burst of new orders spreads its work out.
  refresh() { this.common.budget = 2; this.ranger.budget = 1; }

  // Inside the trees, where only some of the troops can follow.
  covert(p: Point) { return this.ranger.open(p.x,p.z) && !this.common.open(p.x,p.z); }
}
