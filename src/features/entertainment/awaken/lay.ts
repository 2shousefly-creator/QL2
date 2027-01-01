import { X, Z, dist2, heading, type Point } from './arsenal';
import type { Battle } from './battle';
import type { Mound, Ridge } from './fields';

// The lay of the land, as somebody sees it who studies the map before the
// first shot: where a road is so narrow that a few can hold it, which heights
// look down on it, where trees come close enough to lie in wait, and which
// gap nothing but a few rocks keeps closed. The enemy commander looks it up
// once per match, one piece after the other while it thinks, so nobody has to
// wait for it. What it makes of all this is in enemy.ts.

// A bridge or a pass. `roads` are those that lead through it and `turn` is the
// way they go there, from the first base to the second. An army gathers at the
// `mouths`, one on either side.
export type Gate = Point & { roads: number[]; turn: number; width: number; bridge: boolean; mouths: [Point, Point] };
// The top of a hill, or a stretch of a dyke next to a road.
export type Height = Point & { radius: number; mound?: Mound };
// Among trees, a few steps from a road.
export type Hide = Point & { watch: Point; roads: number[] };
// The rocks that close a gap, and the ground on either side of them.
export type Plug = Point & { rocks: Ridge[]; mouths: [Point, Point] };

// Up to this wide a place can be held by a few, and this far to either side of
// the road it is looked for. Between high walls it may be wider.
const NARROW = 12, SIDE = 15;
// How long the walls on both sides have to be, and how far apart two of them.
const WALL = 15, APART = 26;
// How far in front of a narrow place there is room for everybody, and how far
// from a base none of this matters.
const MOUTH = 17, YARD = 50;

type Step = Point & { road: number; turn: number; at: number };

export class Lay {
  readonly gates: Gate[] = [];
  readonly heights: Height[] = [];
  readonly hides: Hide[] = [];
  readonly plugs: Plug[] = [];
  ready = false;
  private readonly ways: Step[][] = [];
  constructor(private b: Battle) {}

  *study(): Generator<void> {
    const {b} = this, {field,paths} = b;
    for (const list of [this.gates,this.heights,this.hides,this.plugs,this.ways]) list.length = 0;
    if (!paths.linked) { this.ready = true; return; }
    const ground = paths.of('abrams'), [first,second] = field.homes;
    for (const [road,lane] of field.lanes.entries()) {
      // From one base to the other, a step every two metres and a half.
      const steps: Step[] = [], stops = [first,...lane,second];
      for (let i = 1; i < stops.length; i++) {
        const corners = ground.path(stops[i-1],stops[i]);
        for (let k = 1; k < corners.length; k++) {
          const p = corners[k-1], q = corners[k], far = Math.sqrt(dist2(p,q)), turn = Math.atan2(q.x-p.x,q.z-p.z);
          for (let d = 0; d < far; d += 2.5) steps.push({ x:p.x+(q.x-p.x)*d/far, z:p.z+(q.z-p.z)*d/far, road, turn, at:steps.length });
        }
        yield;
      }
      this.ways.push(steps);
      this.narrow(steps);
      yield;
    }
    for (const m of field.mounds) this.heights.push({ x:m.x, z:m.z, radius:m.radius, mound:m });
    for (const way of this.ways) this.crowns(way);
    yield;
    for (const way of this.ways) { this.thickets(way); yield; }
    this.stoppers();
    this.ways.length = 0;
    this.ready = true;
  }

  // Whether the rocks in a gap are gone.
  open(p: Plug) { return !p.rocks.some(r => this.b.land.ridges.includes(r)); }

  // The hill from which a flag can be held, unless somebody is up there.
  top(flag: Point, intel: { threat(p: Point, r: number, age?: number): number }): Height | null {
    return this.heights.filter(h => h.mound && !h.mound.broken && dist2(h,flag) < 48**2).sort((p,q) => dist2(p,flag)-dist2(q,flag)).find(h => !intel.threat(h,14,15)) ?? null;
  }

  // Behind a house next to a flag, out of sight of whoever comes from there.
  nook(flag: Point, from: Point): Point | null {
    const {land,paths} = this.b, old = this.nooks.get(flag);
    if (old && old.at === land.version) return old.spot;
    const ground = paths.of('marine'), spots: { p: Point; worth: number }[] = [];
    for (const w of land.walls) {
      if (w.radius < 1.2 || dist2(w,flag) > 11**2) continue;
      const turn = heading(from,w), p = { x:w.x+Math.sin(turn)*(w.radius+1.9), z:w.z+Math.cos(turn)*(w.radius+1.9) };
      if (ground.open(p.x,p.z)) spots.push({ p, worth:w.radius*4-Math.sqrt(dist2(p,flag)) });
    }
    const spot = spots.sort((a,b) => b.worth-a.worth)[0]?.p ?? null;
    this.nooks.set(flag,{ at:land.version, spot });
    return spot;
  }
  private readonly nooks = new WeakMap<Point, { at: number; spot: Point | null }>();

  // How much room there is to the left and right of a road, and whether
  // something keeps anybody from simply driving round.
  private room({x,z,turn}: Step) {
    const {b} = this, ground = b.paths.of('abrams'), u = Math.cos(turn), v = -Math.sin(turn);
    let wide = 0, least = 1;
    for (const s of [1,-1]) {
      let d = 1;
      while (d <= SIDE && ground.open(x+u*s*d,z+v*s*d)) d++;
      if (d > SIDE) return Infinity;
      wide += d-1;
      let shut = 0;
      for (let k = 0; k < WALL; k++) if (!ground.open(x+u*s*(d+k),z+v*s*(d+k))) shut++;
      least = Math.min(least,shut/WALL);
    }
    return least > (wide < NARROW ? .7 : .92) ? wide+1 : Infinity;
  }

  private narrow(steps: Step[]) {
    const {b:{field}} = this, {homes} = field;
    const list = steps.filter(p => homes.every(h => dist2(p,h) > YARD**2)).map(p => ({ p, width:this.room(p) })).filter(({width}) => width < Infinity).sort((a,b) => a.width-b.width);
    for (const {p,width} of list) {
      const same = this.gates.find(g => dist2(g,p) < APART**2);
      if (same) { if (!same.roads.includes(p.road)) same.roads.push(p.road); continue; }
      this.enter(steps,p,width,field.crossings.some(c => dist2(c,p) < 13**2));
    }
    // A bridge is one, however wide it is.
    for (const c of field.crossings) {
      const p = steps.find(q => dist2(q,c) < 3**2);
      if (!p) continue;
      const same = this.gates.find(g => dist2(g,p) < APART**2);
      if (!same) this.enter(steps,p,field.span(c)*2,true); else if (!same.roads.includes(p.road)) same.roads.push(p.road);
    }
  }
  private enter(steps: Step[], p: Step, width: number, bridge: boolean) {
    this.gates.push({ x:p.x, z:p.z, roads:[p.road], turn:p.turn, width, bridge, mouths:[this.mouth(steps,p,-1),this.mouth(steps,p,1)] });
  }

  // Where the road opens up again. Between two dykes nobody stops in the open:
  // whoever is about to cross waits on top of his own.
  private mouth(steps: Step[], p: Step, way: 1 | -1): Point {
    const {field} = this.b;
    let out: Step | null = null;
    for (let i = p.at, n = 0; i >= 0 && i < steps.length && n < 30; i += way, n++) {
      const q = steps[i], far = dist2(p,q);
      if (!field.dykes.length) { if (far > MOUTH**2 && this.room(q) === Infinity) { out = q; break; } }
      else if (far < 60**2 && field.rampart(q.x,q.z) > 2.6) { out = q; break; }
    }
    const q = out ?? steps[Math.max(0,Math.min(steps.length-1,p.at+way*8))];
    return { x:q.x, z:q.z };
  }

  // The top of a dyke, on either side of where a road goes over it.
  private crowns(steps: Step[]) {
    const {field,paths} = this.b, ground = paths.of('abrams');
    for (const line of field.dykes) {
      const over = steps.find(p => line.some(q => dist2(p,q) < 2**2));
      if (!over) continue;
      const k = line.reduce((best,q,i) => dist2(q,over) < dist2(line[best],over) ? i : best,0);
      for (const way of [-15,15]) {
        const p = line[k+way];
        if (p && ground.open(p.x,p.z) && !this.heights.some(h => dist2(h,p) < 9**2)) this.heights.push({ x:p.x, z:p.z, radius:5 });
      }
    }
  }

  // Trees that only people on foot get into, with the road in range of a rifle.
  private thickets(steps: Step[]) {
    const {b:{field,paths},hides} = this, {homes} = field;
    for (const [i,p] of steps.entries()) {
      if (i%2 || homes.some(h => dist2(p,h) < (YARD+8)**2)) continue;
      const u = Math.cos(p.turn), v = -Math.sin(p.turn);
      for (const d of [9,-9,12,-12,15,-15,18,-18]) {
        const q = { x:p.x+u*d, z:p.z+v*d };
        if (Math.abs(q.x) > X-6 || Math.abs(q.z) > Z-6 || ![[0,0],[2,0],[-2,0],[0,2],[0,-2]].every(([a,c]) => paths.covert({ x:q.x+a, z:q.z+c }))) continue;
        const same = hides.find(h => dist2(h,q) < 20**2);
        if (!same) hides.push({ ...q, watch:{ x:p.x, z:p.z }, roads:[p.road] }); else if (!same.roads.includes(p.road)) same.roads.push(p.road);
      }
    }
  }

  // Rocks somebody has put in a gap on purpose. They stand in line, and the
  // way through is across it.
  private stoppers() {
    const {field,paths} = this.b, ground = paths.of('abrams');
    for (const rocks of field.plugs) {
      const [a,c] = [rocks[0],rocks[rocks.length-1]], x = (a.x+c.x)/2, z = (a.z+c.z)/2, turn = Math.atan2(c.x-a.x,c.z-a.z)+Math.PI/2;
      const [p,q] = [-13,13].map(d => ground.snap({ x:x+Math.sin(turn)*d, z:z+Math.cos(turn)*d }));
      this.plugs.push({ x, z, rocks, mouths:[p,q] });
    }
  }
}
