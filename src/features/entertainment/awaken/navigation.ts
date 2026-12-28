import type { Actor } from './battle';
import type { Landscape } from './landscape';
import { MOUND_HEIGHT, type Field } from './fields';
import { SPECS, X, Z, clamp, dist2, isShip, type Kind, type Point } from './arsenal';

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

const BROAD: ReadonlySet<Kind> = new Set<Kind>(['jaguar','mammoth','salamander','zeus','apollo','atlas']);
export const broad = (kind: Kind) => BROAD.has(kind);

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

// `gone` tells where a superweapon has taken the obstacle away.
function block(mask: Uint8Array, p: Point, r: number, gone?: ((x: number, z: number) => boolean) | null) {
  for (let x=Math.floor(p.x-r)+.5;x<p.x+r;x++) for (let z=Math.floor(p.z-r)+.5;z<p.z+r;z++)
    if (dist2({x,z},p) < r*r && !gone?.(x,z)) mask[cell(x,z)] = SOLID;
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

  // Which island a cell belongs to, on maps cut up by the sea.
  private zones: Uint8Array | null = null;

  // The margin is what the middle of a hull has to keep from a wall. `high`
  // marks the upper half of the hills one can climb.
  constructor(private terrain: Uint8Array, private trees: readonly Point[] = [], private margin = .85, private high: Uint8Array | null = null) {
    this.reform(terrain);
    this.rebuild([]);
  }

  // The land itself has changed. Buildings follow with the next rebuild.
  reform(terrain: Uint8Array) {
    this.terrain = terrain;
    this.zones = null;
    const zones = new Uint8Array(SIZE);
    let count = 0;
    for (let i=0;i<SIZE && count<250;i++) {
      if (terrain[i] === SOLID || zones[i]) continue;
      const steps = survey(terrain,i);
      count++;
      for (let j=i;j<SIZE;j++) if (steps[j]) zones[j] = count;
    }
    if (count > 1) this.zones = zones;
    for (let i=0;i<SIZE;i++) {
      if (terrain[i] === SOLID) continue;
      for (const step of AROUND) if (terrain[i+step] === SOLID) { terrain[i] = TIGHT; break; }
    }
  }

  rebuild(bases: Obstacle[]) {
    for (const field of this.fields.values()) spare.push(field);
    this.fields.clear();
    this.solid.set(this.terrain);
    for (const t of this.trees) {
      for (let z=Math.floor(t.z-2);z<=t.z+2;z++) for (let x=Math.floor(t.x-2);x<=t.x+2;x++) {
        const d = Math.hypot(x+.5-t.x,z+.5-t.z), i = cell(x,z);
        if (d < 1) this.solid[i] = SOLID;
        else if (d < 2 && !this.solid[i]) this.solid[i] = TIGHT;
      }
    }
    for (const b of bases) {
      const r = b.radius + this.margin, edge = r + 1;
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
    // The brow of a hill belongs to its top, never to the foot of the cliff.
    return this.high?.[i] && this.seek(i,12,this.high) || this.seek(i,24) || this.sweep(i);
  }

  // The closest open cell however far away it is: a fleet may be sent to a
  // place deep inland.
  private sweep(i: number) {
    const x = i%W, z = Math.floor(i/W);
    let best = Infinity, k = i;
    for (let j=0;j<SIZE;j++) {
      if (this.solid[j] === SOLID) continue;
      const d = (j%W-x)**2+(Math.floor(j/W)-z)**2;
      if (d < best) { best = d; k = j; }
    }
    return k;
  }

  private seek(i: number, limit: number, among?: Uint8Array) {
    let best = Infinity, k = 0;
    for (let r = 1; r <= limit && best > (r - 1) ** 2; r++) {
      for (let z = -r; z <= r; z++) {
        for (let x = -r; x <= r; x++) {
          if (Math.abs(x) !== r && Math.abs(z) !== r) continue;
          const j = cell(cx(i) + x, cz(i) + z), d = x * x + z * z;
          if (d < best && this.solid[j] !== SOLID && (!among || among[j])) { best = d; k = j; }
        }
      }
    }
    return k;
  }

  // Whether one can travel from a to b.
  linked(a: Point, b: Point) {
    const {zones} = this;
    return !zones || zones[this.nearest(a)] === zones[this.nearest(b)];
  }

  // Tells which places near somebody have a way out to a goal, past all the
  // buildings. When none of them does, any will have to do.
  reach(goal: Point, from: Point) {
    const end = this.landfall(goal,this.zones ? from : undefined);
    if (!this.fields.has(end)) this.flood(end);
    const field = this.fields.get(end)!, at = cell(from.x,from.z);
    let some = false;
    for (let z=-9;z<=9 && !some;z++) for (let x=-9;x<=9;x++) if (field[clamp(at+x+W*z,0,SIZE-1)]) { some = true; break; }
    return some ? (p: Point) => !!field[cell(p.x,p.z)] : null;
  }

  // How far it is to walk from one point to others, or Infinity.
  walk(to: Point) {
    const end = this.nearest(to);
    if (!this.fields.has(end)) this.flood(end);
    const field = this.fields.get(end)!;
    return (p: Point) => (field[cell(p.x,p.z)] || Infinity)/STRAIGHT;
  }

  // The closest open cell, on the same island as the traveller if one is given.
  private landfall(p: Point, from?: Point) {
    const i = this.nearest(p), {zones} = this;
    if (!zones || !from) return i;
    const zone = zones[this.nearest(from)];
    if (zones[i] === zone) return i;
    let best = Infinity, k = i;
    for (let j=0;j<SIZE;j++) {
      if (zones[j] !== zone || this.solid[j] === SOLID) continue;
      const d = (cx(j)-p.x)**2 + (cz(j)-p.z)**2;
      if (d < best) { best = d; k = j; }
    }
    return k;
  }

  snap(p: Point, from?: Point): Point {
    const i = this.landfall(p,from);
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
      // Somebody parked across the way takes up more of it.
      const r = Math.min(a.box.width,a.box.length)+(u.moving ? Math.min(u.box.width,u.box.length) : (u.box.width+u.box.length)/2)+.1;
      for (let z=Math.max(0,Math.ceil(dz-r));z<=Math.min(LOCAL-1,dz+r);z++)
        for (let x=Math.max(0,Math.ceil(dx-r));x<=Math.min(LOCAL-1,dx+r);x++)
          if ((x-dx)**2+(z-dz)**2<r*r) prev[z*LOCAL+x]=-2;
    }
    // Distance along the route where one is known, else as the crow flies.
    const here = cell(a.x,a.z), known = a.spec.air ? -1 : this.known(this.landfall(goal,a),here,Math.min(6,.2*Math.sqrt(dist2(a,goal))));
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
      // One that is close by but has a cliff or a wall in between leads
      // round the wrong side.
      if (d <= reach && field[from] && field[goal] && field[goal] <= 9*Math.sqrt(d)+10) { best = g; reach = d; }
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

  // Whether the way to a point is free and well clear of any wall.
  straight(p: Point, to: Point) { return this.open(to.x,to.z) && this.clear(p,cell(to.x,to.z),TIGHT); }

  // The next point to steer for. A patient traveller already has one, and
  // gets null when this step has no time left for another flood.
  waypoint(p: Point, target: Point, patient = false): Point | null {
    const from = cell(p.x,p.z);
    if (this.solid[from] === SOLID) return this.snap(p);
    const end = this.landfall(target,p);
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

// Every cell that can be reached from any of the starting points.
function reachable(mask: Uint8Array, starts: readonly Point[]) {
  const seen = new Uint16Array(SIZE);
  for (const p of starts) {
    const i = cell(p.x,p.z);
    if (seen[i] || mask[i] === SOLID) continue;
    const steps = survey(mask,i);
    for (let j=0;j<SIZE;j++) if (steps[j]) seen[j] ||= steps[j];
  }
  return seen;
}

// Aircraft bypass the ground grid.
export class Paths {
  private readonly common: Ground;
  private readonly ranger: Ground;
  // Broad hulls do not fit through every gap between two buildings.
  private readonly broad: Ground;
  // Ships keep to deep water. The amphibious tank only minds hills and woods.
  private readonly naval: Ground | null = null;
  private readonly swimmer: Ground;
  // Whether an army can walk from one base to the other.
  readonly linked: boolean;
  private readonly field: Field;
  // Water and the border of the map, on foot, for the amphibious tank and
  // for ships. None of it ever changes.
  private readonly banks = new Uint8Array(SIZE);
  private readonly rim = new Uint8Array(SIZE);
  private readonly high: Uint8Array | null;
  private readonly seeds: readonly Point[];

  constructor(private land: Landscape) {
    const {field} = land, {banks,rim} = this;
    this.field = field;
    this.high = field.mounds.length ? new Uint8Array(SIZE) : null;
    this.seeds = [...field.homes,...field.camps,...field.sites];
    const sea = field.sea && new Uint8Array(SIZE);
    for (let i = 0; i < SIZE; i++) {
      const x = cx(i), z = cz(i), edge = Math.abs(x) > X - 1 || Math.abs(z) > Z - 1;
      const bank = field.bank(x,z);
      if (edge || (bank < 1 && !field.crossed(z))) banks[i] = SOLID;
      if (edge) rim[i] = SOLID;
      if (sea && (Math.abs(x) > X - 2 || Math.abs(z) > Z - 2 || bank > -2)) sea[i] = SOLID;
    }
    const [bare] = this.outline();
    const {homes} = field, start = cell(homes[0].x,homes[0].z);
    const plain = survey(bare,start);
    this.linked = !!plain[cell(homes[1].x,homes[1].z)];
    let reach = survey(this.plant(bare),start);
    // Trees must not seal off a place both armies fight over. Fell the ones
    // across the shortest way in, before anything is drawn.
    const places = [homes[1],...field.sites,...field.crates,...field.camps,...field.entries];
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
      reach = survey(this.plant(bare),start);
    }
    const [ranger,common,swimmer] = this.chart();
    this.ranger = new Ground(ranger,[],.85,this.high);
    this.broad = new Ground(common.slice(),land.trees,1.4,this.high);
    this.common = new Ground(common,land.trees,.85,this.high);
    this.swimmer = field.wet ? new Ground(swimmer,land.trees,.85,this.high) : this.common;
    if (sea) {
      // Ponds and creeks that lead nowhere are closed to ships.
      const deep = reachable(sea,[...field.moorings,...field.gates]);
      for (let i=0;i<SIZE;i++) if (!deep[i]) sea[i] = SOLID;
      this.naval = new Ground(sea,[],1.4);
    }
  }

  // Inside a crater nothing is in the way, up to `gap` from its rim.
  private gone(gap: number) { return this.land.blasts.length ? (x: number, z: number) => this.land.levelled(x,z,0,gap) : null; }

  // Everything but the woods, on foot and for whoever can swim.
  private outline() {
    const {land,field,high} = this, bare = this.banks.slice(), open = this.rim.slice();
    const gone = this.gone(.9);
    for (const h of land.ridges) for (const mask of [bare,open]) block(mask,h,h.radius+.9,h.rank === 'hill' ? gone : null);
    for (const w of land.walls) for (const mask of [bare,open]) block(mask,w,w.radius+.6);
    if (high) this.climb(high);
    for (const i of this.steep) bare[i] = open[i] = SOLID;
    return [bare,open] as const;
  }

  // The sides of a hill are too steep. Its ramps and its top are not.
  private steep: number[] = [];
  private craters = -1;
  private climb(high: Uint8Array) {
    const {field} = this;
    if (this.craters === field.craters.length) return;
    this.craters = field.craters.length;
    this.steep = [];
    high.fill(0);
    for (const m of field.mounds) for (let z=Math.floor(m.z-m.reach)+.5;z<m.z+m.reach;z++) for (let x=Math.floor(m.x-m.reach)+.5;x<m.x+m.reach;x++) {
      const i = cell(x,z);
      if (field.height(x,z) > MOUND_HEIGHT*.5) high[i] = 1;
      if (Math.abs(field.height(x+.5,z)-field.height(x-.5,z)) > .62 || Math.abs(field.height(x,z+.5)-field.height(x,z-.5)) > .62) this.steep.push(i);
    }
  }
  private plant(mask: Uint8Array) {
    const wooded = mask.slice(), gone = this.gone(.8);
    for (const grove of this.land.groves) for (const p of grove.patches) block(wooded,p,p.radius+.8,gone);
    return wooded;
  }

  // Clearings nobody can walk to count as part of the obstacle round them,
  // so an order into one leads to the nearest ground outside. An island
  // with a base or a camp of its own stays open to whoever stands there.
  private chart() {
    const [bare,open] = this.outline();
    return [bare,this.plant(bare),this.plant(open)].map(mask => this.enclose(mask));
  }
  private enclose(mask: Uint8Array) {
    const seen = reachable(mask,this.seeds);
    for (let i=0;i<SIZE;i++) if (!seen[i]) mask[i] = SOLID;
    return mask;
  }

  // Rocks, ruins, hills or woods have been destroyed. All of it at once would
  // hold up the picture, so it is done one part at a time. The new maps count
  // from the next rebuild on.
  *reform() {
    const [bare,open] = this.outline();
    yield;
    const common = this.plant(bare);
    this.enclose(common);
    yield;
    const swimmer = this.swimmer === this.common ? null : this.plant(open);
    if (swimmer) { this.enclose(swimmer); yield; }
    this.enclose(bare);
    yield;
    this.ranger.reform(bare);
    yield;
    this.broad.reform(common.slice());
    yield;
    this.common.reform(common);
    if (swimmer) { yield; this.swimmer.reform(swimmer); }
  }

  of(kind: Kind) {
    return isShip(kind) ? this.naval ?? this.common : kind === 'armadillo' ? this.swimmer : woodsman(kind) ? this.ranger : broad(kind) ? this.broad : this.common;
  }

  rebuild(bases: Obstacle[]) {
    this.common.rebuild(bases);
    this.ranger.rebuild(bases);
    this.broad.rebuild(bases);
    if (this.swimmer !== this.common) this.swimmer.rebuild(bases);
    this.naval?.rebuild(bases);
  }

  // Called once per step, so a burst of new orders spreads its work out.
  refresh() {
    this.common.budget = 2;
    this.ranger.budget = this.swimmer.budget = this.broad.budget = 1;
    if (this.swimmer === this.common) this.common.budget = 2;
    if (this.naval) this.naval.budget = 1;
  }

  // On top of a hill, with solid ground all round.
  aloft(p: Point) {
    const {field} = this;
    return field.height(p.x,p.z) > MOUND_HEIGHT*.9 && (!field.craters.length || this.hills.some(m => dist2(m,p) < (m.radius+2)**2));
  }
  // Those that are still whole.
  private get hills() { return this.field.mounds.filter(m => !m.broken); }
  // Anywhere on a hill, its ramps included.
  raised(p: Point) { return this.field.height(p.x,p.z) > 0; }
  // The way up a hill and the space before it. Nobody parks there.
  ramp(p: Point) {
    return this.field.mounds.some(m => !m.broken && dist2(m,p) < (m.reach+6)**2 && !this.aloft(p) && m.ramps.some(turn => {
      const u = (p.x-m.x)*Math.sin(turn)+(p.z-m.z)*Math.cos(turn), v = (p.x-m.x)*Math.cos(turn)-(p.z-m.z)*Math.sin(turn);
      return u > m.radius-1 && u < m.reach+4 && Math.abs(v) < 4.4;
    }));
  }
  // Close to where a ramp comes out on top.
  brink(p: Point, gap: number) {
    const m = this.mound(p);
    return m.ramps.some(turn => Math.hypot(m.x+Math.sin(turn)*m.radius-p.x,m.z+Math.cos(turn)*m.radius-p.z) < gap);
  }
  private mound(p: Point) { const {hills} = this; return (hills.length ? hills : this.field.mounds).reduce((a,b) => dist2(a,p) < dist2(b,p) ? a : b); }
  hill(p: Point): Point { const {x,z} = this.mound(p); return {x,z}; }
  // Beside the ramp nearest to a point on a hill, on the side turned away
  // from those still on their way there.
  foot(p: Point, from: Point): Point {
    const m = this.mound(p), turn = Math.atan2(p.x-m.x,p.z-m.z);
    const way = m.ramps.reduce((a,b) => Math.cos(a-turn) > Math.cos(b-turn) ? a : b);
    const [near,far] = [.8,-.8].map(d => ({ x:m.x+Math.sin(way+d)*(m.reach+3), z:m.z+Math.cos(way+d)*(m.reach+3) })).sort((a,b) => dist2(a,from)-dist2(b,from));
    return this.common.linked(far,p) && Math.abs(far.x) < X-6 && Math.abs(far.z) < Z-6 ? far : near;
  }
  // Close to a hill whose top is where somebody is going.
  climbing(p: Point, to: Point) {
    return this.aloft(to) && this.field.mounds.some(m => !m.broken && dist2(m,to) < (m.radius+2)**2 && dist2(m,p) < (m.reach+5)**2);
  }

  // Inside the trees, where only some of the troops can follow.
  covert(p: Point) { return this.ranger.open(p.x,p.z) && !this.common.open(p.x,p.z); }
  // Shallows and rivers only the amphibious tank gets into.
  wades(p: Point) { return this.swimmer.open(p.x,p.z) && !this.common.open(p.x,p.z); }
  // Water a ship can sail on.
  sails(p: Point) { return !!this.naval?.open(p.x,p.z); }
}
