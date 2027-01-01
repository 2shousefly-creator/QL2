import { X, Z, covers, dist2, type Hull, type Point } from './arsenal';
import { LOOKS } from './biomes';
import type { Field, Mound, Patch, Ridge, Ruin, RuinKind } from './fields';
import { FIRM, FRAIL, STURDY, arrival, behind } from './gale';
import { seed } from './mesh';

export type Grove = {
  patches: Patch[]; seed: number;
  // All of it as it was at the start, once a shock wave has felled a part.
  whole?: Patch[];
  minX: number; minZ: number; maxX: number; maxZ: number;
};

// How far a tree of its own has grown. A foundation clears a young one away.
// One that is tall or ancient stands in the way of any building.
export const YOUNG = 0, GROWN = 1, ANCIENT = 2;
// `look` is the sprite of one that the map was drawn with.
export type Tree = Point & { age: number; size: number; look?: string };

// Something heavy fire brings down: a tree in the open, a loose rock or a
// ruin. `wear` counts up to one with every hit. It fell or grew back `at`.
export type Block = Patch & {
  id: number; kind: 'tree' | 'rock' | RuinKind; large: boolean; wear: number; standing: boolean; at: number;
  tree?: Tree; rock?: Ridge; ruin?: Ruin;
  // The side it goes over to, as a direction east and south.
  push?: Point;
  // A building has taken its place, so it never comes back.
  lost?: boolean;
  // A heavy vehicle has driven over it. In the fog nobody sees that.
  crushed?: boolean;
};
// The crater of a superweapon. Nothing but mountains is left inside.
export type Blast = Patch & { at: number };
// A part of a wood that a shock wave lays flat `at` a moment. It comes back.
export type Glade = { grove: Grove; patch: Patch; at: number; down: boolean };
// The guard post at a site. It stands beside the road, where everybody has to
// go round it. On a bridge there is no room for that, so its sandbags line the
// railings instead. Where there is no good place at all it stays in the middle.
export type Outpost = Patch & { bridge?: boolean; solid: boolean };
const GUARDED = 1.75;
// How far from a blast something is still brought down by the wave.
const holds = (b: Block) => b.tree ? [FRAIL,STURDY,FIRM][b.tree.age] : b.rock ? b.large ? STURDY : FRAIL : b.kind === 'house' || b.kind === 'wall' || b.kind === 'hulk' ? FIRM : STURDY;
// Rocks up to this size are small.
const PEBBLE = 1.6;
// How long it takes a tree that has fallen to come back.
export const REGROWTH = 60;

// The woods and loose rocks of one match. Hills and tracks belong to the
// field, so only the greenery changes between two plays of a mission.
export class Landscape {
  // What stands at the moment. The full list from the start of the match is
  // in `rocks` and `flora`, and in the ruins of the field.
  readonly ridges: Ridge[];
  readonly rocks: readonly Ridge[];
  readonly groves: Grove[] = [];
  // Trees out in the open, alone or in small clumps. They offer no cover.
  // Vehicles go round them, but the heavy ones only round those full-grown.
  readonly trees: Tree[] = [];
  readonly flora: readonly Tree[];
  readonly ruins: Ruin[];
  // Everything ruins and climbable hills keep people from, as plain discs.
  walls: readonly Patch[];
  readonly blocks: readonly Block[];
  readonly outposts: Outpost[];
  readonly blasts: Blast[] = [];
  // The shock waves of late, and what they have done to the woods.
  gales: Blast[] = [];
  glades: Glade[] = [];
  // Places that have changed since the maps were last drawn up, and whether
  // anything but single trees was among them.
  spots: Patch[] = [];
  torn = false;
  // Count up with everything that falls or grows back, and with every hit,
  // for whoever keeps a picture of the land.
  version = 0;
  hits = 0;

  constructor(readonly field: Field, start: number, rocky = true) {
    this.ridges = [...field.ridges];
    this.ruins = field.ruins.map(r => ({ ...r }));
    this.walls = this.ruins.flatMap(r => r.patches);
    const rand = seed(start || 1);
    // Trees keep off the hills one can climb, and off the way up.
    const free = (p: Patch) => !field.blocked(p) && !field.ploughed(p,p.radius) && !this.walls.some(w => dist2(w,p) < (p.radius+w.radius+1.6)**2) &&
      !field.mounds.some(m => dist2(m,p) < (m.reach+p.radius+1)**2 && this.climbs(m,p)) && !this.ridges.some(h => dist2(h,p) < (p.radius+h.radius+.34)**2);
    for (const wood of field.woods) {
      const turn = wood.angle + (rand()-.5)*.58;
      const u = Math.cos(turn), v = Math.sin(turn);
      const bend = (rand()-.5)*4.4, phase = rand()*6.28;
      const point = (along: number, across: number, radius: number): Patch => ({
        x:wood.x+along*u-across*v, z:wood.z+along*v+across*u, radius,
      });
      // As broad as it is ragged: a wood has bays, tongues that reach out into
      // the open and here and there a gap where nothing grows.
      const patches: Patch[] = [], steps = Math.max(2,Math.ceil(wood.length/2.1)), ragged = rand()*6.28;
      for (let i=-steps;i<=steps;i++) {
        const t = i/steps, w = Math.sqrt(1-t*t*.94), middle = bend*w+1.1*Math.sin(t*3.6+phase);
        const above = (1.3+2.9*w*(.66+.34*Math.sin(t*wood.length*.42+ragged)))*wood.width, below = (1.3+2.9*w*(.66+.34*Math.sin(t*wood.length*.37+ragged*2.3+1)))*wood.width;
        for (let v=middle-below+rand()*.7;v<middle+above;v+=2.15+rand()*.5) {
          const rim = Math.min(v-middle+below,middle+above-v), radius = 1.35+.32*Math.min(2.6,rim)+rand()*.75;
          if (rand() < .07) continue;
          const patch = point(t*wood.length+(rand()-.5)*1.1,v,radius);
          if (free(patch)) patches.push(patch);
        }
      }
      if (!patches.length) continue;
      // A small outcrop beside some belts. It keeps clear of every other
      // hill, so it can never close a passage.
      if (rocky && rand() < .45) {
        const hill = point((rand()-.5)*wood.length,(rand()<.5 ? -1 : 1)*(6.6+rand()*1.6)*wood.width+bend,1.7+rand()*.8);
        if (!field.blocked(hill,1) && !this.nearRidge(hill,hill.radius+7) &&
            !patches.some(p => dist2(p,hill) < (p.radius+hill.radius-.44)**2)) this.ridges.push({ ...hill, rank:'rock' });
      }
      this.groves.push({patches,seed:1+Math.floor(rand()*0xfffffffe),
        minX:Math.min(...patches.map(p=>p.x-p.radius)), maxX:Math.max(...patches.map(p=>p.x+p.radius)),
        minZ:Math.min(...patches.map(p=>p.z-p.radius)), maxZ:Math.max(...patches.map(p=>p.z+p.radius)),
      });
    }
    this.scatter(seed(start*7+61));
    // Those the map has in places of its own: palms along a canal, a banyan at
    // the gate of a village, fruit trees in the yards.
    for (const t of field.stands) {
      const giant = t.look.startsWith('elder');
      if (!field.clear(t,giant ? 2.2 : 1.1) || this.walls.some(w => dist2(w,t) < (w.radius+(giant ? 2 : 1.1))**2)) continue;
      for (let i=this.trees.length-1;i>=0;i--) if (dist2(this.trees[i],t) < (giant ? 49 : 9)) this.trees.splice(i,1);
      this.trees.push({ x:t.x, z:t.z, age:giant ? ANCIENT : GROWN, size:t.size, look:t.look });
    }
    this.rocks = [...this.ridges];
    this.flora = [...this.trees];
    let id = 0;
    const block = (p: Patch, kind: Block['kind'], large: boolean, part: Partial<Block>): Block =>
      ({ id:id++, x:p.x, z:p.z, radius:p.radius, kind, large, wear:0, standing:true, at:-99, ...part });
    this.blocks = [
      ...this.flora.map(t => block({ ...t, radius:[.7,.9,1.3][t.age] },'tree',t.age !== YOUNG,{ tree:t })),
      ...this.rocks.filter(r => r.rank === 'rock').map(r => block(r,'rock',r.radius > PEBBLE,{ rock:r })),
      ...this.ruins.map(r => block({ x:r.x, z:r.z, radius:Math.max(...r.patches.map(p => Math.sqrt(dist2(p,r))+p.radius)) },r.kind,true,{ ruin:r })),
    ];
    this.outposts = field.sites.map(s => this.station(s));
  }

  // As far from the road as the ring of the site allows, and never so close to
  // anything else that a vehicle could not get through between the two.
  private station(s: Point): Outpost {
    const {field} = this, r = GUARDED;
    if (field.crossings.some(c => Math.abs(c.x-s.x) < 5 && Math.abs(c.z-s.z) < 5)) return { ...s, radius:r, bridge:true, solid:false };
    const roads = field.roads.flatMap(({points,width}) => points.filter(p => dist2(p,s) < 144).map(p => ({ ...p, width })));
    let best: Outpost | null = null, most = 0;
    for (const d of [3.5,4,3]) {
      for (let i=0;i<16;i++) {
        const a = i*Math.PI/8, p = { x:s.x+Math.sin(a)*d, z:s.z+Math.cos(a)*d }, base = field.height(p.x,p.z);
        if (field.wet && field.bank(p.x,p.z) < r+2.6 || [0,1.57,3.14,4.71].some(t => Math.abs(field.height(p.x+Math.cos(t)*r,p.z+Math.sin(t)*r)-base) > .12)) continue;
        const room = Math.min(9,...[...this.ridges,...this.walls].map(h => Math.sqrt(dist2(h,p))-h.radius-r-2.6),...this.trees.map(t => Math.sqrt(dist2(t,p))-r-2.8),
          ...this.groves.flatMap(g => g.patches.map(q => Math.sqrt(dist2(q,p))-q.radius-r-2.2)));
        if (room < 0) continue;
        const way = Math.min(3,...roads.map(q => Math.sqrt(dist2(q,p))-q.width-r));
        // North and south of the middle it is as far for the one side as for the other.
        const score = (way < .2 ? way-3 : way)+Math.min(room,2)*.2+Math.abs(Math.cos(a))*.5+(field.ploughed(p,r) ? 0 : 2)+4;
        if (score > most) { most = score; best = { ...p, radius:r, solid:true }; }
      }
      if (best && most > 5.5) break;
    }
    return best ?? { ...s, radius:r, solid:false };
  }

  // A free lane stays open on every side, so they never close a passage.
  // They roll their own dice and leave the woods of a saved match alone.
  private scatter(rand: () => number) {
    const spots: (Patch & { gap: number })[] = [], {field} = this, a = rand()*6.28, b = rand()*6.28;
    // Trees are thick round woods, water and rock and get fewer the further
    // out one goes, until the open plain has none for a long way.
    const shelter = (p: Point) => {
      let d = 40;
      for (const g of this.groves) for (const q of g.patches) d = Math.min(d,Math.sqrt(dist2(q,p))-q.radius);
      for (const r of this.ridges) if (r.rank !== 'rock') d = Math.min(d,Math.sqrt(dist2(r,p))-r.radius+2);
      return field.wet ? Math.min(d,Math.max(0,field.bank(p.x,p.z)-(field.sea ? 3 : 0))) : d;
    };
    for (let i=0;i<LOOKS[field.biome].flora.solo*3.6;i++) {
      const p: Patch = { x:(rand()*2-1)*(X-5), z:(rand()*2-1)*(Z-5), radius:1.9 };
      // Either a clump of four to eight or, much less often, one by itself.
      const n = !field.fresh ? 1+Math.floor(rand()*3) : rand() < .42 ? 4+Math.floor(rand()*5) : 1, turn = rand()*6.283, luck = rand();
      if (field.blocked(p,1.2,.6) || this.nearRidge(p,4.6) || field.ploughed(p,3)) continue;
      const lush = Math.max(0,1-shelter(p)/26)*.75+.25*(.5+.5*Math.sin(p.x*.047+a)*Math.cos(p.z*.066+b)), gap = (5.6+24*(1-lush)**1.5)*(field.fresh ? 2 : 1);
      if (luck > .05+lush*1.05 || spots.some(s => dist2(s,p) < Math.min(s.gap,gap)**2) ||
          this.groves.some(g => g.patches.some(q => dist2(q,p) < (q.radius+4.6)**2))) continue;
      if (field.fresh && n === 1 && rand() < .72) continue;
      spots.push({ ...p, gap });
      for (let j=0;j<n;j++) {
        const d = field.fresh ? Math.sqrt(j)*(1.7+rand()*.9) : j ? 1.5+rand()*.5 : 0, a = turn+j*(field.fresh ? 2.4 : 2.3);
        const q = { x:p.x+Math.cos(a)*d, z:p.z+Math.sin(a)*d, radius:1 };
        if (field.fresh && j && (field.blocked(q,.6,.6) || this.nearRidge(q,2))) continue;
        // The one in the middle has stood there longest.
        this.trees.push({ x:q.x, z:q.z, age:field.fresh && !j && n > 1 ? GROWN : YOUNG, size:1 });
      }
    }
    this.mature();
  }

  // Some country has kept many of its old trees and some hardly any. The
  // ground next to a base has none, so there is always room to build.
  private mature() {
    const {field,trees} = this, rand = seed(field.seed*13+trees.length+7), share = .34*[1,.45,.75][field.seed%3];
    const old: Point[] = [], near = (p: Point, gap: number) => field.homes.some(h => dist2(h,p) < gap*gap);
    for (const t of trees) {
      const roll = rand(), size = rand();
      // One that has stood alone for centuries.
      if (roll < share && !near(t,24) && !trees.some(u => u !== t && dist2(u,t) < 9) && !old.some(o => dist2(o,t) < 17*17) &&
          !field.ruins.some(r => dist2(r,t) < 81)) {
        old.push(t);
        t.age = ANCIENT;
        t.size = .92+size*.3;
      } else if ((t.age === GROWN || roll > (field.fresh ? .88 : .72)) && !near(t,19)) {
        t.age = GROWN;
        t.size = 1.22+size*.26;
      } else { t.age = YOUNG; t.size = .72+size*.24; }
    }
  }

  // A building levels whatever small grows on its plot, for good. That goes
  // for a tree that would have come back there as well.
  clear(p: Point, half: number) {
    for (const block of this.blocks) {
      const {tree} = block;
      if (!tree || block.lost || Math.max(Math.abs(tree.x-p.x),Math.abs(tree.z-p.z)) >= half) continue;
      block.lost = true;
      this.uproot(tree);
    }
  }
  private uproot(tree: Tree) {
    const i = this.trees.indexOf(tree);
    if (i >= 0) this.trees.splice(i,1);
  }

  // One footprint drives camouflage, foundation clearance and both views.
  inForest(x: number, z: number, half = 0) {
    return this.wooded(x,z,half,true) && !this.levelled(x,z,half);
  }
  // The same before any superweapon went off, or what is left of the woods.
  wooded(x: number, z: number, half = 0, left = false) {
    for (const g of this.groves) {
      if (x+half < g.minX || x-half > g.maxX || z+half < g.minZ || z-half > g.maxZ) continue;
      for (const p of left ? g.patches : g.whole ?? g.patches) {
        const dx = Math.max(0,Math.abs(x-p.x)-half), dz = Math.max(0,Math.abs(z-p.z)-half);
        if (dx*dx+dz*dz < p.radius*p.radius) return true;
      }
    }
    return false;
  }

  // Whether a point, or a whole square, lies inside a crater, at least `gap`
  // away from its rim.
  levelled(x: number, z: number, half = 0, gap = 0) {
    return this.blasts.some(b => (Math.abs(x-b.x)+half)**2+(Math.abs(z-b.z)+half)**2 < Math.max(0,b.radius-gap)**2);
  }

  // Clear the trees along a track. Paths does this while a match is set up,
  // so the ground, the plants and the radar all show the gap.
  fell(track: Point[], gap: number) {
    for (let i=this.groves.length-1;i>=0;i--) {
      const grove = this.groves[i];
      grove.patches = grove.patches.filter(p => !track.some(q => dist2(p,q) < (p.radius+gap)**2));
      if (!grove.patches.length) this.groves.splice(i,1);
    }
  }

  // How far a point is from the outside of an obstacle.
  private gap(b: Block, p: Point) {
    return b.ruin ? Math.min(...b.ruin.patches.map(q => Math.sqrt(dist2(q,p))-q.radius)) : Math.sqrt(dist2(b,p))-b.radius;
  }

  // A round goes off next to trees, rocks or ruins. `small` and `large` are
  // the share it takes of what it needs to bring one of either size down.
  batter(p: Point, reach: number, small: number, large: number, time: number) {
    for (const b of this.blocks) {
      const power = b.large ? large : small;
      if (!power || b.kind === 'hulk' || !b.standing || b.lost || Math.abs(b.x-p.x) > b.radius+reach || Math.abs(b.z-p.z) > b.radius+reach || this.gap(b,p) > reach) continue;
      b.wear += power;
      b.push = { x:b.x-p.x, z:b.z-p.z };
      this.hits++;
      if (b.wear > .999) this.topple(b,time);
    }
  }

  // The large rock at a place, and everything a charge next to one brings down.
  boulder(p: Point): Patch | null {
    return this.blocks.find(b => b.rock && b.large && b.standing && !b.lost && dist2(b,p) < (b.radius+.8)**2) ?? null;
  }
  breach(p: Point, reach: number, time: number) {
    for (const b of this.blocks) {
      if (!b.rock || !b.large || !b.standing || b.lost || this.gap(b,p) > reach) continue;
      b.push = { x:b.x-p.x, z:b.z-p.z };
      this.topple(b,time);
    }
  }

  // Something heavy drives over saplings. They go down the way it was heading.
  crush(a: Hull, time: number) {
    const reach = a.box.bound+.2;
    for (const b of this.blocks) {
      if (b.tree?.age !== YOUNG || !b.standing || b.lost || Math.abs(b.x-a.x) > reach || Math.abs(b.z-a.z) > reach || !covers(a,b,.15)) continue;
      b.push = { x:Math.sin(a.yaw), z:Math.cos(a.yaw) };
      b.crushed = true;
      this.topple(b,time);
    }
  }

  private topple(b: Block, time: number) {
    b.standing = false;
    b.at = time;
    b.wear = 1;
    if (b.tree) this.uproot(b.tree);
    else {
      if (b.rock) this.ridges.splice(this.ridges.indexOf(b.rock),1);
      if (b.ruin) b.ruin.patches = [];
      this.walls = this.ruins.flatMap(r => r.patches);
      this.torn = true;
    }
    this.spots.push({ x:b.x, z:b.z, radius:b.radius });
    this.version++;
  }

  // A superweapon levels everything inside its reach apart from mountains.
  // Whatever stretches past the rim only loses the part inside. Returns the
  // climbable hills that have changed.
  blast(p: Patch, time: number): Mound[] {
    const {radius} = p, crater: Blast = { x:p.x, z:p.z, radius, at:time };
    this.blasts.push(crater);
    for (const b of this.blocks) {
      if (!b.standing || dist2(b,p) > (radius+b.radius)**2) continue;
      if (b.ruin) {
        const left = b.ruin.patches.filter(q => dist2(q,p) > radius*radius);
        if (left.length === b.ruin.patches.length) continue;
        b.ruin.patches = left;
        if (left.length) continue;
      } else if (dist2(b,p) > radius*radius) continue;
      b.push = { x:b.x-p.x, z:b.z-p.z };
      this.topple(b,time);
    }
    this.walls = this.ruins.flatMap(r => r.patches);
    for (let i=this.ridges.length-1;i>=0;i--) {
      const r = this.ridges[i];
      if (r.rank === 'hill' && Math.sqrt(dist2(r,p))+r.radius < radius) this.ridges.splice(i,1);
    }
    this.spots.push(crater);
    this.torn = true;
    this.version++;
    return this.field.level(crater);
  }

  // Everything solid that the shock wave of a blast does not bring down, for
  // whoever takes shelter behind it.
  bulwarks(p: Patch): Patch[] {
    const {radius} = p, far = (q: Point, least: number) => dist2(q,p) > (radius*least)**2;
    return [
      ...this.ridges.filter(r => r.rank !== 'rock' || far(r,r.radius > PEBBLE ? STURDY : FRAIL)).map(r => ({ x:r.x, z:r.z, radius:r.radius*.94 })),
      ...this.ruins.filter(r => far(r,r.kind === 'house' || r.kind === 'wall' ? FIRM : STURDY)).flatMap(r => r.patches),
      ...this.trees.filter(t => t.age === ANCIENT && far(t,FIRM)).map(t => ({ x:t.x, z:t.z, radius:.9 })),
    ];
  }

  // A shock wave sets out. Which parts of the woods will go down is settled
  // at once, so that every tree can fall the moment the front reaches it.
  gale(p: Patch, time: number) {
    const {radius} = p, solid = this.bulwarks(p), reach = radius*STURDY, at = time+arrival(radius,reach);
    this.gales = [...this.gales.filter(g => time-g.at < 200),{ x:p.x, z:p.z, radius, at:time }];
    for (const grove of this.groves) for (const patch of grove.patches)
      if (dist2(patch,p) < reach*reach && !this.glades.some(g => g.patch === patch) && behind(solid,p,patch,patch.radius*.7,this.field) < 1)
        this.glades.push({ grove, patch, at, down:false });
    this.version++;
  }

  // Its front moves on. Whatever is too weak goes over as it passes.
  sweep(p: Patch, from: number, to: number, time: number) {
    let solid: Patch[] | null = null;
    for (const b of this.blocks) {
      if (!b.standing || b.lost || b.kind === 'hulk') continue;
      const d = Math.sqrt(dist2(b,p));
      if (d < from || d >= to || d > p.radius*holds(b)) continue;
      solid ??= this.bulwarks(p);
      if (behind(solid.filter(s => dist2(s,b) > .01),p,b,b.radius*.6,this.field) === 1) continue;
      b.push = { x:b.x-p.x, z:b.z-p.z };
      this.topple(b,time);
    }
    this.fellWoods(time);
  }
  private fellWoods(time: number) {
    for (const g of this.glades) {
      if (g.down || g.at > time) continue;
      const {grove,patch} = g;
      g.down = true;
      grove.whole ??= grove.patches;
      grove.patches = grove.patches.filter(p => p !== patch);
      this.spots.push(patch);
      this.torn = true;
      this.version++;
    }
  }

  // Trees come back a minute after they fell, as soon as nobody is in the way.
  // The woods take as long, a whole part at a time.
  private regrowAt = 0;
  sprout(time: number, occupied: (p: Point, gap: number) => boolean) {
    if (this.glades.length && time >= this.regrowAt) {
      this.regrowAt = time+6;
      const back = this.glades.filter(g => g.down && time >= g.at+REGROWTH && !occupied(g.patch,g.patch.radius));
      for (const {grove,patch} of back) {
        grove.patches = [...grove.patches,patch];
        this.spots.push(patch);
        this.torn = true;
        this.version++;
      }
      if (back.length) this.glades = this.glades.filter(g => !back.includes(g));
    }
    for (const b of this.blocks) {
      if (b.standing || !b.tree || b.lost || time < b.at+REGROWTH || occupied(b.tree,0)) continue;
      this.trees.push(b.tree);
      b.standing = true;
      b.at = time;
      b.wear = 0;
      this.spots.push({ x:b.x, z:b.z, radius:b.radius });
      this.version++;
    }
  }

  // What a saved match has to remember.
  get state() {
    return {
      blasts:this.blasts.map(b => [b.x,b.z,b.radius,b.at]),
      blocks:this.blocks.filter(b => b.wear || !b.standing || b.lost || b.at > 0).map(b => [b.id,b.wear,Number(b.standing),b.at,Number(!!b.lost)]),
      gales:this.gales.map(g => [g.x,g.z,g.radius,g.at]),
      glades:this.glades.map(g => { const i = this.groves.indexOf(g.grove); return [i,(g.grove.whole ?? g.grove.patches).indexOf(g.patch),g.at,Number(g.down)]; }),
    };
  }
  // Matches saved before there were shock waves know nothing of the last two.
  restore({blasts,blocks,gales = [],glades = []}: Pick<Landscape['state'],'blasts' | 'blocks'> & Partial<Landscape['state']>) {
    for (const [x,z,radius,at] of blasts) this.blast({x,z,radius},at);
    this.gales = gales.map(([x,z,radius,at]) => ({x,z,radius,at}));
    const woods = this.groves.map(g => g.patches);
    for (const [i,j,at] of glades) if (woods[i]?.[j]) this.glades.push({ grove:this.groves[i], patch:woods[i][j], at, down:false });
    this.fellWoods(blasts.length ? Math.max(...glades.filter(g => g[3]).map(g => g[2])) : -Infinity);
    for (const [id,wear,standing,at,lost] of blocks) {
      const b = this.blocks[id];
      if (!b) continue;
      if (!standing && b.standing) this.topple(b,at);
      else if (standing && !b.standing && b.tree) { this.trees.push(b.tree); b.standing = true; }
      b.wear = wear;
      b.at = at;
      if (lost && b.tree) { b.lost = true; this.uproot(b.tree); }
    }
    this.version++;
  }

  private climbs(m: Field['mounds'][number], p: Patch) {
    if (dist2(m,p) < (m.radius+2.6+p.radius)**2) return true;
    return m.ramps.some(turn => [3,6,9].some(d =>
      dist2({ x:m.x+Math.sin(turn)*(m.radius+d), z:m.z+Math.cos(turn)*(m.radius+d) },p) < (4.6+p.radius)**2));
  }

  nearRidge(p: Point, gap: number) {
    return this.ridges.some(r => dist2(r,p) < (r.radius+gap)**2) || this.walls.some(r => dist2(r,p) < (r.radius+gap)**2) ||
      this.field.mounds.some(m => this.climbs(m,{ ...p, radius:gap }));
  }
}
