import type { Actor } from './battle';
import { YOUNG, type Landscape, type Tree } from './landscape';
import { MOUND_HEIGHT, type Field } from './fields';
import { SPECS, X, Z, clamp, dist2, isShip, type Kind, type Point } from './arsenal';

// The surroundings somebody looks round in for a way past the others.
const LOCAL = 41, MID = (LOCAL-1)/2, ORIGIN = MID*LOCAL+MID, SHUT = 255;
const NEAR = [1,-1,0,0,1,1,-1,-1].map((x,d) => x+LOCAL*[0,0,1,-1,1,-1,1,-1][d]);
const W = X * 2, H = Z * 2, SIZE = W * H;
const cell = (x: number, z: number) =>
  clamp(Math.floor(x + X), 0, W - 1) + W * clamp(Math.floor(z + Z), 0, H - 1);
const cx = (i: number) => i % W - X + .5;
const cz = (i: number) => Math.floor(i / W) - Z + .5;
type Obstacle = Point & { radius: number };

// Resistance infantry slip between the trees. Every other unit on the
// ground, on either side, has to go round.
export const woodsman = (kind: Kind) => SPECS[kind].group === 0 && SPECS[kind].faction === 'kc';

const BROAD: ReadonlySet<Kind> = new Set<Kind>(['t90','pth152','jammer','abrams','himars','c4isr','scud','eagle']);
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
// How far it is from every cell to one goal. It is worked out from the goal
// outwards and only as far as somebody asks: everything cheaper than `cost` is
// settled, and `rings` holds the cells that wait, one list per cost. There are
// more lists than the dearest step costs. `epoch` is which ground it is about.
interface Flow { at: Uint16Array; rings: number[][]; cost: number; left: number; epoch: number }
// Cells looked at in this step for all routes together, and how many there may
// be before a traveller who still has somewhere to go waits for the next step,
// and one who has not.
let toil = 0;
export const ROLLING = 45_000, STANDING = 90_000;
// Steps without another change until routes make use of ground that has opened.
const SETTLED = 36;
const wheel: number[][] = Array.from({length:64},() => []);
// There are more cells than sixteen bits can count.
const queue = new Uint32Array(SIZE);
const spare: Pick<Flow,'at' | 'rings'>[] = [];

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

// Puts a mark on every cell that can be reached from this one.
function spread(mask: Uint8Array, start: number, marks: Uint8Array, mark: number) {
  queue[0] = start;
  marks[start] = mark;
  for (let head=0,tail=1;head<tail;head++) {
    const i = queue[head];
    for (let d=0;d<4;d++) {
      const j = i+AROUND[d];
      if (mask[j] === SOLID || marks[j]) continue;
      marks[j] = mark;
      queue[tail++] = j;
    }
  }
}

// The ground as one kind of traveller finds it. Reverse distance fields are
// shared across a formation. They stay good for as long as nothing new stands
// in the way. Where something has gone, the old routes only take a detour, so
// new ones can wait until all of it has come down.
export class Ground {
  private solid = new Uint8Array(SIZE);
  private draft = new Uint8Array(SIZE);
  private fields = new Map<number, Flow>();
  private epoch = 0;
  // Whether the last rebuild has shut any cell, and whether there are routes
  // that know nothing of cells that have opened.
  closed = false;
  dated = false;

  // Which island a cell belongs to, on maps cut up by the sea.
  private zones: Uint8Array | null = null;

  // The margin is what the middle of a hull has to keep from a wall. `high`
  // marks the upper half of the hills one can climb.
  constructor(private terrain: Uint8Array, private trees: readonly Tree[] = [], private margin = .85, private high: Uint8Array | null = null) {
    this.reform(terrain);
    this.rebuild([]);
  }

  // The land itself has changed. Buildings follow with the next rebuild.
  reform(terrain: Uint8Array) {
    this.terrain = terrain;
    const zones = new Uint8Array(SIZE);
    let count = 0;
    for (let i=0;i<SIZE && count<250;i++) if (terrain[i] !== SOLID && !zones[i]) spread(terrain,i,zones,++count);
    this.zones = count > 1 ? zones : null;
    this.shores.clear();
    for (let i=0;i<SIZE;i++) {
      if (terrain[i] === SOLID) continue;
      for (const step of AROUND) if (terrain[i+step] === SOLID) { terrain[i] = TIGHT; break; }
    }
  }

  forget() {
    for (const flow of this.fields.values()) spare.push(flow);
    this.fields.clear();
    this.dated = false;
  }

  rebuild(bases: Obstacle[]) {
    const before = this.solid;
    this.shores.clear();
    this.solid = this.draft;
    this.draft = before;
    this.solid.set(this.terrain);
    for (const t of this.trees) {
      // Whoever needs this much room drives right over a sapling.
      if (this.margin > 1 && t.age === YOUNG) continue;
      for (let z=Math.floor(t.z-2);z<=t.z+2;z++) for (let x=Math.floor(t.x-2);x<=t.x+2;x++) {
        const d = (x+.5-t.x)**2+(z+.5-t.z)**2, i = cell(x,z);
        if (d < 1) this.solid[i] = SOLID;
        else if (d < 4 && !this.solid[i]) this.solid[i] = TIGHT;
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
    const {solid} = this;
    let opened = this.closed = false;
    for (let i=0;i<SIZE;i++) if (solid[i] !== before[i]) {
      if (solid[i] === SOLID) { this.closed = true; break; }
      if (before[i] === SOLID) opened = true;
    }
    if (this.closed || opened) this.epoch++;
    if (this.closed) this.forget(); else if (opened) this.dated = this.fields.size > 0;
  }

  open(x: number, z: number) { return this.solid[cell(x, z)] !== SOLID; }

  // Whether buildings have shut a place in: it is small and has no way out.
  pocket(p: Point, limit = 240) {
    const {solid,terrain} = this, seen = new Set([cell(p.x,p.z)]);
    let walled = false;
    for (const i of seen) for (let d=0;d<4;d++) {
      const j = i+AROUND[d];
      if (solid[j] === SOLID) walled ||= terrain[j] !== SOLID;
      else if (seen.add(j).size > limit) return false;
    }
    return walled;
  }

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
    const field = this.whole(end), at = cell(from.x,from.z);
    let some = false;
    for (let z=-9;z<=9 && !some;z++) for (let x=-9;x<=9;x++) if (field[clamp(at+x+W*z,0,SIZE-1)]) { some = true; break; }
    return some ? (p: Point) => !!field[cell(p.x,p.z)] : null;
  }

  // How far it is to walk from one point to others, or Infinity.
  walk(to: Point) {
    const end = this.nearest(to);
    const field = this.whole(end);
    return (p: Point) => (field[cell(p.x,p.z)] || Infinity)/STRAIGHT;
  }

  // The whole way from one place to another, one corner after the next.
  path(from: Point, to: Point) {
    const end = this.snap(to,from), points: Point[] = [{ x:from.x, z:from.z }];
    for (let p=points[0],n=0;n<64 && dist2(p,end)>4;n++) {
      const next = this.waypoint(p,end);
      if (!next || dist2(next,p) < .3) break;
      points.push(p = next);
    }
    return points;
  }

  // The closest open cell, on the same island as the traveller if one is given.
  private landfall(p: Point, from?: Point) {
    const i = this.nearest(p), {zones} = this;
    if (!zones || !from) return i;
    const zone = zones[this.nearest(from)];
    if (zones[i] === zone) return i;
    // The same few places are asked for again and again.
    const key = zone+' '+p.x+' '+p.z, known = this.shores.get(key);
    if (known !== undefined) return known;
    let best = Infinity, k = i;
    for (let j=0;j<SIZE;j++) {
      if (zones[j] !== zone || this.solid[j] === SOLID) continue;
      const d = (cx(j)-p.x)**2 + (cz(j)-p.z)**2;
      if (d < best) { best = d; k = j; }
    }
    if (this.shores.size > 200) this.shores.clear();
    this.shores.set(key,k);
    return k;
  }
  // The answers so far, good until the ground changes.
  private readonly shores = new Map<string, number>();

  snap(p: Point, from?: Point): Point {
    const i = this.landfall(p,from);
    return { x: cx(i), z: cz(i) };
  }

  // Scratch space, separate from the shared terrain fields: how hard each
  // cell of the surroundings is to cross, how far it is to get there and from
  // where one comes.
  private toll = new Uint8Array(LOCAL*LOCAL);
  private far = new Uint16Array(LOCAL*LOCAL);
  private back = new Int16Array(LOCAL*LOCAL);

  // The whole way round whatever stands between a traveller and its goal, one
  // corner after another. Those at rest are walls. Those on the move will be
  // gone by then, and count for a little if they do not go the same way.
  // Places where it got stuck a moment ago are best left alone. A shooter has
  // arrived as soon as it is `within` reach. Null when no way leads nearer.
  bypass(a: Actor, goal: Point, nearby: readonly Actor[], time: number, within = 0): Point[] | null {
    const {toll,far,back} = this, air = a.spec.air;
    const px = (n: number) => a.x+n%LOCAL-MID, pz = (n: number) => a.z+Math.floor(n/LOCAL)-MID;
    for (let n=0;n<toll.length;n++) {
      const x = px(n), z = pz(n);
      toll[n] = Math.abs(x) > X-1.2 || Math.abs(z) > Z-1.2 ? SHUT : air ? 0 : this.solid[cell(x,z)] === SOLID ? SHUT : this.solid[cell(x,z)] ? 3 : 0;
    }
    const mark = (at: Point, reach: number, price: (x: number, z: number) => number) => {
      const u = at.x-a.x+MID, v = at.z-a.z+MID;
      for (let z=Math.max(0,Math.ceil(v-reach));z<=Math.min(LOCAL-1,v+reach);z++) for (let x=Math.max(0,Math.ceil(u-reach));x<=Math.min(LOCAL-1,u+reach);x++) {
        const n = z*LOCAL+x, p = toll[n] === SHUT ? 0 : price(x-u,z-v);
        if (p > toll[n]) toll[n] = p;
      }
    };
    const {width} = a.box, sx = Math.sin(a.yaw), sz = Math.cos(a.yaw);
    for (const b of nearby) {
      const {box} = b;
      if (b.moving || b.waitUntil > time) {
        if (b.moving && b.stepX*sx+b.stepZ*sz > .3*Math.hypot(b.stepX,b.stepZ)) continue;
        mark(b,box.width+width+.3,() => 20);
      } else {
        const gap = (x: number, z: number) => Math.max(Math.abs(box.cos*x-box.sin*z)-box.width,Math.abs(box.sin*x+box.cos*z)-box.length)-width;
        // Already touching, it still has to be able to get away.
        const now = Math.min(.1,gap(a.x-b.x,a.z-b.z)+.2);
        mark(b,box.bound+width+.9,(x,z) => { const over = gap(x,z); return over < now ? SHUT : over < .1 ? 20 : over < .9 ? 4 : 0; });
      }
    }
    for (const s of a.snags) if (s.until > time) mark(s,2.2,() => 45);
    // Distance along the route where one is known, else as the crow flies.
    const here = cell(a.x,a.z), straight = Math.sqrt(dist2(a,goal)), known = air ? -1 : this.known(this.landfall(goal,a),here,Math.min(6,.2*straight));
    const flow = this.fields.get(known), field = flow?.at, walked = !!flow && this.grow(flow,here,STANDING) && !!flow.at[here];
    const left = (n: number) => walked ? (field![cell(px(n),pz(n))] || 0xffff)*10/STRAIGHT : Math.hypot(px(n)-goal.x,pz(n)-goal.z)*10;
    // With the goal in view it gets as close as it can, else to the edge of
    // what it sees, wherever the rest of the way is shortest.
    const close = Math.max(Math.abs(goal.x-a.x),Math.abs(goal.z-a.z)) < MID-1, start = left(ORIGIN);
    const shoot = within && straight > within;
    far.fill(0xffff);
    far[ORIGIN] = 0;
    back[ORIGIN] = ORIGIN;
    wheel[0].push(ORIGIN);
    let best = -1, score = Infinity;
    for (let d=0,rest=1;rest;d++) {
      const batch = wheel[d & 63];
      for (const n of batch) {
        rest--;
        if (far[n] !== d) continue;
        const x = n%LOCAL, z = Math.floor(n/LOCAL), rim = !x || !z || x === LOCAL-1 || z === LOCAL-1;
        if (n !== ORIGIN) {
          const more = left(n);
          if (shoot && Math.hypot(px(n)-goal.x,pz(n)-goal.z) < within-.5) { if (d < score) { score = d; best = n; } }
          else if (more < start-10 && (rim || close)) {
            const total = d+more*(close ? 4 : 1)+(shoot && close ? 400 : 0);
            if (total < score) { score = total; best = n; }
          }
        }
        if (rim) continue;
        for (let k=0;k<8;k++) {
          const j = n+NEAR[k];
          if (toll[j] === SHUT || k > 3 && (toll[n+DX[k]] === SHUT || toll[n+LOCAL*DZ[k]] === SHUT)) continue;
          const c = d+(k > 3 ? 14 : 10)+toll[j];
          if (c >= far[j]) continue;
          far[j] = c;
          back[j] = n;
          wheel[c & 63].push(j);
          rest++;
        }
      }
      batch.length = 0;
    }
    if (best < 0) return null;
    const way: number[] = [];
    for (let n=best;n!==ORIGIN;n=back[n]) way.push(n);
    way.reverse();
    // Cut the corners where nothing is in the way.
    const free = (from: number, to: number) => {
      const x = from%LOCAL, z = Math.floor(from/LOCAL), dx = to%LOCAL-x, dz = Math.floor(to/LOCAL)-z, steps = Math.ceil(Math.hypot(dx,dz)*2);
      for (let i=1;i<=steps;i++) {
        const u = Math.round(x+dx*i/steps), v = Math.round(z+dz*i/steps);
        // Right next to somebody there is nothing for it but to squeeze past.
        if (toll[u+LOCAL*v] > (from === ORIGIN && Math.abs(u-MID) < 2 && Math.abs(v-MID) < 2 ? 20 : 5)) return false;
      }
      return true;
    };
    const trail: Point[] = [];
    for (let from=ORIGIN,i=0;i<way.length;) {
      let to = i;
      while (to+1 < way.length && free(from,way[to+1])) to++;
      from = way[to];
      trail.push({ x:px(from), z:pz(from) });
      i = to+1;
    }
    return trail;
  }

  // A finished field for this goal, or for one close enough to it to serve
  // a traveller who is still far away. -1 when there is none.
  private known(goal: number, from: number, slack: number) {
    if (this.fields.has(goal)) return goal;
    let best = -1, reach = slack*slack;
    for (const [g,{at:field,left}] of this.fields) {
      const d = (cx(g)-cx(goal))**2 + (cz(g)-cz(goal))**2;
      // One that is close by but has a cliff or a wall in between leads
      // round the wrong side.
      if (d <= reach && (field[from] || left) && field[goal] && field[goal] <= 9*Math.sqrt(d)+10) { best = g; reach = d; }
    }
    return best;
  }

  private corner(i: number, d: number) {
    return d > 3 && (this.solid[i+DX[d]] === SOLID || this.solid[i+W*DZ[d]] === SOLID);
  }

  private sow(goal: number) {
    if (this.fields.size >= FIELDS) {
      const oldest = this.fields.keys().next().value!;
      spare.push(this.fields.get(oldest)!);
      this.fields.delete(oldest);
    }
    const {at,rings} = spare.pop() ?? { at:new Uint16Array(SIZE), rings:Array.from({length:16},(): number[] => []) };
    at.fill(0);
    for (const ring of rings) ring.length = 0;
    at[goal] = 1;
    rings[1].push(goal);
    const flow: Flow = { at, rings, cost:1, left:1, epoch:this.epoch };
    this.fields.set(goal,flow);
    return flow;
  }

  // Works a field out until it is settled how far this cell is, or all of it
  // for -1. False when this step has no time left for that.
  private grow(flow: Flow, until: number, limit = Infinity) {
    const {at,rings} = flow, {solid} = this;
    let {cost,left} = flow;
    while (left && !(until >= 0 && at[until] && at[until] <= cost)) {
      if (toil >= limit) { flow.cost = cost; flow.left = left; return false; }
      const batch = rings[cost & 15];
      toil += batch.length;
      for (const i of batch) {
        left--;
        // A cheaper way here was found after this entry was queued.
        if (at[i] !== cost) continue;
        for (let d=0;d<8;d++) {
          const j = i+AROUND[d];
          if (solid[j] === SOLID || this.corner(i,d)) continue;
          const c = cost+(d>3 ? DIAGONAL : STRAIGHT)+(solid[j] ? SQUEEZE : 0);
          if (at[j] && at[j] <= c) continue;
          at[j] = c;
          rings[c & 15].push(j);
          left++;
        }
      }
      batch.length = 0;
      cost++;
    }
    flow.cost = cost;
    flow.left = left;
    return true;
  }
  private whole(goal: number) {
    const flow = this.fields.get(goal) ?? this.sow(goal);
    this.grow(flow,-1);
    return flow.at;
  }

  // The field that leads a traveller to a goal, or null when it has to wait.
  private lead(end: number, from: number, slack: number, limit: number) {
    let goal = this.known(end,from,slack);
    if (goal < 0) { if (toil >= limit) return null; this.sow(goal = end); }
    let flow = this.fields.get(goal)!;
    if (!this.grow(flow,from,limit)) return null;
    // No way from here. The goal next to this one may do better, and so may
    // ground that has opened since.
    if (!flow.at[from] && (goal !== end || flow.epoch !== this.epoch)) {
      const old = this.fields.get(end);
      if (old && old.epoch !== this.epoch) { spare.push(old); this.fields.delete(end); }
      flow = this.fields.get(goal = end) ?? this.sow(end);
      if (!this.grow(flow,from,limit)) return null;
    }
    // Keep the busiest fields at the young end of the cache.
    this.fields.delete(goal);
    this.fields.set(goal,flow);
    return { goal, field:flow.at };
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

  // Whether somebody can still walk straight to where he was going.
  passable(p: Point, to: Point) { return this.open(to.x,to.z) && this.clear(p,cell(to.x,to.z),SOLID); }

  // The next point to steer for. With a limit it is null when this step has
  // done that much work already: the traveller asks again in the next one.
  waypoint(p: Point, target: Point, limit = Infinity): Point | null {
    const from = cell(p.x,p.z);
    if (this.solid[from] === SOLID) return this.snap(p);
    const end = this.landfall(target,p);
    // A direct approach on open ground needs no field at all.
    if (this.clear(p,end,SOLID)) return { x:cx(end), z:cz(end) };
    const led = this.lead(end,from,Math.min(5,.12*Math.sqrt(dist2(p,target))),limit);
    if (!led) return null;
    const {goal,field} = led;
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
  const seen = new Uint8Array(SIZE);
  for (const p of starts) {
    const i = cell(p.x,p.z);
    if (!seen[i] && mask[i] !== SOLID) spread(mask,i,seen,1);
  }
  return seen;
}

// Aircraft bypass the ground grid.
export class Paths {
  private readonly common: Ground;
  private readonly ranger: Ground;
  // Broad hulls do not fit through every gap between two buildings.
  private readonly broad: Ground;
  // Ships keep to deep water. Amphibious vehicles only mind hills and woods,
  // and resistance sappers not even those.
  private readonly naval: Ground | null = null;
  private readonly swimmer: Ground;
  private readonly diver: Ground;
  // Whether an army can walk from one base to the other.
  readonly linked: boolean;
  private readonly field: Field;
  // Water and the border of the map, on foot, for whoever can swim and for
  // ships. None of it ever changes.
  private readonly banks = new Uint8Array(SIZE);
  private readonly rim = new Uint8Array(SIZE);
  private readonly high: Uint8Array | null;
  private readonly seeds: readonly Point[];

  constructor(private land: Landscape) {
    const {field} = land, {banks,rim} = this;
    this.field = field;
    this.high = field.mounds.length || field.dykes.length ? new Uint8Array(SIZE) : null;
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
    const places = [homes[1],...field.sites,...field.clearings,...field.camps,...field.entries];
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
    const [ranger,common,swimmer,diver] = this.chart();
    this.ranger = new Ground(ranger,[],.85,this.high);
    this.broad = new Ground(common.slice(),land.trees,1.4,this.high);
    this.common = new Ground(common,land.trees,.85,this.high);
    this.swimmer = field.wet ? new Ground(swimmer,land.trees,.85,this.high) : this.common;
    this.diver = field.wet ? new Ground(diver,[],.85,this.high) : this.ranger;
    if (sea) {
      // Reefs, islets and wrecks stay where they are, whatever hits them.
      for (const r of [...land.ridges,...land.walls]) if (field.bank(r.x,r.z) < r.radius+2) block(sea,r,r.radius+1);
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

  // The sides of a hill are too steep. Its ramps and its top are not. Only
  // hills that a new crater can have touched are gone over again.
  private steep: number[] = [];
  private slopes = new Map<Field['mounds'][number], { steep: number[]; top: number[] }>();
  private craters = -1;
  private climb(high: Uint8Array) {
    const {field} = this, {craters} = this;
    if (craters === field.craters.length) return;
    const fresh = field.craters.slice(Math.max(0,craters));
    this.craters = field.craters.length;
    this.steep = [];
    high.fill(0);
    if (field.dykes.length) for (let i=0;i<SIZE;i++) if (field.bermed(cx(i),cz(i),MOUND_HEIGHT*.5)) high[i] = 1;
    for (const m of field.mounds) {
      let slope = this.slopes.get(m);
      if (!slope || fresh.some(c => dist2(c,m) < (c.radius+m.reach+12)**2)) {
        this.slopes.set(m,slope = { steep:[], top:[] });
        for (let z=Math.floor(m.z-m.reach)+.5;z<m.z+m.reach;z++) for (let x=Math.floor(m.x-m.reach)+.5;x<m.x+m.reach;x++) {
          const i = cell(x,z);
          if (field.height(x,z) > MOUND_HEIGHT*.5) slope.top.push(i);
          if (Math.abs(field.height(x+.5,z)-field.height(x-.5,z)) > .62 || Math.abs(field.height(x,z+.5)-field.height(x,z-.5)) > .62) slope.steep.push(i);
        }
      }
      for (const i of slope.top) high[i] = 1;
      this.steep.push(...slope.steep);
    }
  }
  // Everybody walks round the sandbags of a guard post.
  private guard(...masks: Uint8Array[]) {
    const gone = this.gone(0);
    for (const p of this.land.outposts) if (p.solid) for (const mask of masks) block(mask,p,p.radius+.8,gone);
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
    this.guard(bare,open);
    return [bare,this.plant(bare),this.plant(open),open].map(mask => this.enclose(mask));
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
    this.guard(bare,open);
    yield;
    const common = this.plant(bare);
    this.enclose(common);
    yield;
    const swimmer = this.swimmer === this.common ? null : this.plant(open);
    if (swimmer) { this.enclose(swimmer); yield; this.enclose(open); yield; }
    this.enclose(bare);
    yield;
    this.ranger.reform(bare);
    yield;
    this.broad.reform(common.slice());
    yield;
    this.common.reform(common);
    if (swimmer) { yield; this.swimmer.reform(swimmer); yield; this.diver.reform(open); }
  }

  of(kind: Kind) {
    return isShip(kind) ? this.naval ?? this.common : SPECS[kind].swim ? woodsman(kind) ? this.diver : this.swimmer : woodsman(kind) ? this.ranger : broad(kind) ? this.broad : this.common;
  }

  rebuild(bases: Obstacle[]) {
    for (const ground of this.grounds) ground.rebuild(bases);
    this.quiet = 0;
  }
  private get grounds() { return new Set([this.common,this.ranger,this.broad,this.swimmer,this.diver,...this.naval ? [this.naval] : []]); }

  // How many more may look for a way past the others in this step.
  plans = 0;

  // Called once per step, so a burst of new orders spreads its work out.
  private quiet = 0;
  refresh() {
    this.plans = 3;
    toil = 0;
    if (++this.quiet === SETTLED) for (const ground of this.grounds) if (ground.dated) ground.forget();
  }

  // On top of a hill, with solid ground all round.
  aloft(p: Point) {
    const {field} = this;
    return field.height(p.x,p.z) > MOUND_HEIGHT*.9 && (!field.craters.length || field.bermed(p.x,p.z,MOUND_HEIGHT*.9) || this.hills.some(m => dist2(m,p) < (m.radius+2)**2));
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
  // Shallows and rivers only swimmers get into.
  wades(p: Point) { return this.swimmer.open(p.x,p.z) && !this.common.open(p.x,p.z); }
  // Water a ship can sail on.
  sails(p: Point) { return !!this.naval?.open(p.x,p.z); }
}
