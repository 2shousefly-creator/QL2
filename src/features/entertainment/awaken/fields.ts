import { CELL, SITE_RADIUS, X, Z, clamp, dist2, type Point } from './arsenal';
import { seed as dice } from './mesh';

export type Biome = 'jungle' | 'desert' | 'snow' | 'plains';
export const BIOMES: Record<Biome, string> = { jungle: 'Rừng núi', desert: 'Sa mạc', snow: 'Núi tuyết', plains: 'Đồng bằng' };
export type Patch = Point & { radius: number };
export type Crossing = Point & { wide: boolean };
export type Road = { points: Point[]; width: number };
type Pair = readonly [x: number, z: number];

// A layout is authored for one half of the map. With `mirror` the hills,
// woods, crates and sites repeat through the centre, so both sides are fair.
type Layout = {
  homes: readonly [Pair, Pair];
  // Bridges from north to south. The river winds from one to the next.
  river?: readonly (readonly [x: number, z: number, wide?: 1])[];
  sites: readonly Pair[];
  // Hill chains from one end to the other, and single hills.
  chains?: readonly (readonly [x: number, z: number, x2: number, z2: number, radius: number])[];
  hills?: readonly (readonly [x: number, z: number, radius: number])[];
  crates: readonly Pair[];
  // Centre, half-length and direction of a belt of trees.
  woods: readonly (readonly [x: number, z: number, length: number, angle: number])[];
  // Routes from side 0 to side 1. Bridges provide them when there is a river.
  lanes?: readonly (readonly Pair[])[];
  // Where reinforcements arrive on maps without an enemy base.
  entries?: readonly Pair[];
  // Fortified enemy camps, strongest first.
  camps?: readonly Pair[];
  exit?: Pair;
  mirror?: boolean;
};

const layouts = {
  // Five bridges, three of them wide enough to fight on.
  delta: {
    homes: [[-120,0],[120,0]],
    river: [[0,-60,1],[0,-30],[0,0,1],[0,30],[0,60,1]],
    sites: [[0,-60],[0,0],[0,60]],
    hills: [[20,12.5,3.8],[20,-12.5,3.8],[8.5,38,2.6],[8.5,-38,2.6],[40,37,3.3],[40,-37,3.3],[46,12,3.7],[46,-12,3.7],
      [74,47,5.3],[74,-47,5.3],[98,36,4.4],[98,-36,4.4],[135,55,5.7],[135,-55,5.7],[18,70,4.2],[18,-70,4.2],[59,68,3.1],[59,-68,3.1]],
    crates: [[105,6],[105,-6],[47,25],[47,-25],[20,53],[20,-53],[24,3],[24,-3]],
    woods: [[14,6,5,.09],[32,19,9,.41],[56,8,8,-.13],[60,36,9,.43],[91,13,8,-.65],[116,51,11,.34],[16,46,6,-.54],[49,53,10,.28],
      [14,-6,5,-.09],[32,-19,9,-.41],[56,-8,8,.13],[60,-36,9,-.43],[91,-13,8,.65],[116,-51,11,-.34],[16,-46,6,.54],[49,-53,10,-.28]],
    mirror: true,
  },
  // A river in two long bends with one bridge in the open middle.
  bend: {
    homes: [[-104,0],[104,0]],
    river: [[10,-50],[0,0,1],[-10,50]],
    sites: [[0,0],[-46,-42],[46,42]],
    chains: [[-88,-70,-66,-62,4],[30,-76,32,-60,4.2]],
    hills: [[-34,20,3.6],[-58,34,4],[24,-22,3.2],[-128,44,5]],
    crates: [[-90,8],[-40,-6],[-26,56],[-66,-24],[26,-60]],
    woods: [[-30,-24,9,.5],[-58,12,8,-.4],[-88,40,11,.3],[-40,64,9,.1],[62,-62,10,.2],[70,-30,8,-.6],[20,-34,6,.9]],
    mirror: true,
  },
  // A mountain wall across the middle with three passes.
  gorge: {
    homes: [[-116,0],[116,0]],
    sites: [[0,-47],[0,0],[0,47]],
    chains: [[-3,-80,2,-58,5.4],[-4,-36,4,-12,5.2],[30,-70,46,-54,3.8]],
    hills: [[-26,8,3.4],[-48,-52,4.2],[-66,44,3.8],[-90,-52,5],[-30,-62,3.2],[-84,58,4.6]],
    crates: [[-98,6],[-44,2],[-24,-28],[-22,34],[-66,-60],[-60,52]],
    woods: [[-40,18,9,.4],[-72,-24,10,-.3],[-30,-44,7,.8],[-50,62,10,.1],[-104,46,10,-.4],[-18,-12,5,1.2],[-80,26,7,.5]],
    lanes: [[[-14,-47],[0,-47],[14,-47]],[[-14,0],[0,0],[14,0]],[[-14,47],[0,47],[14,47]]],
    mirror: true,
  },
  // Two parallel ridges split the map into three long valleys.
  valleys: {
    homes: [[-122,0],[122,0]],
    sites: [[0,0],[-30,-54],[30,54]],
    chains: [[-78,-27,-14,-25,4.6],[-78,27,-14,25,4.6]],
    hills: [[-6,-70,3.6],[-50,-68,4],[-52,-9,3],[-96,-52,4.6],[-96,54,4.6]],
    crates: [[-104,8],[-34,8],[-62,-10],[-56,46],[-8,48],[-72,-52]],
    woods: [[-44,-10,8,.1],[-26,12,6,-.3],[-60,50,10,.2],[-20,-44,7,.5],[-84,-60,9,-.2],[-10,64,7,.1],[-100,30,7,.7]],
    lanes: [[[-80,-52],[0,-48],[80,-46]],[[-80,0],[0,0],[80,0]],[[-80,46],[0,48],[80,52]]],
    mirror: true,
  },
  // Open country. Armour and aircraft decide the day.
  steppe: {
    homes: [[-96,0],[96,0]],
    sites: [[0,0],[-28,-48],[28,48]],
    hills: [[-38,16,3.8],[-64,-12,4.2],[-14,30,3],[-74,52,5],[-118,-46,5.4],[-20,-70,3.4],[20,-14,2.8]],
    crates: [[-82,8],[-42,0],[-16,-18],[-50,40],[-8,62],[-66,-58]],
    woods: [[-52,34,8,.2],[-26,-26,6,-.5],[-90,-40,9,.4],[-34,64,9,.1],[-120,30,10,1.1],[16,-60,8,-.2]],
    lanes: [[[-40,-44],[0,-46],[40,-40]],[[-40,4],[0,0],[40,-4]],[[-40,40],[0,46],[40,44]]],
    mirror: true,
  },
  // The enemy sits behind a wall with two gates.
  fortress: {
    homes: [[-112,0],[120,0]],
    sites: [[18,-50],[18,50]],
    chains: [[74,-80,72,-40,5.4],[74,-14,74,14,5.6],[72,40,74,80,5.4],[-34,-26,-26,-6,4],[-26,18,-36,34,4]],
    hills: [[36,-8,3.8],[36,20,3.6],[-64,-52,4.8],[-64,54,4.8],[0,-26,3.4],[2,24,3.4],[44,-60,3.6],[44,62,3.6]],
    crates: [[-96,8],[-96,-8],[-40,0],[-14,-52],[-14,54],[52,-28],[52,30],[34,0],[104,14],[104,-14]],
    woods: [[-52,14,9,.3],[-54,-18,8,-.4],[10,2,7,.9],[-6,-66,10,.1],[-8,68,10,-.1],[50,-46,8,.5],[52,48,8,-.5],[96,46,9,.2],[96,-48,9,-.2],[-92,50,10,.3],[-90,-52,10,-.3]],
    lanes: [[[-40,-46],[20,-40],[73,-27]],[[-40,46],[20,40],[73,27]]],
    camps: [[60,-27],[60,27]],
  },
  // The player holds the centre and is attacked from every side.
  bastion: {
    homes: [[0,0],[146,0]],
    sites: [[-72,-38],[72,38]],
    chains: [[-46,-34,-24,-44,4.2],[24,-44,46,-34,4.2],[46,34,24,44,4.2],[-24,44,-46,34,4.2]],
    hills: [[-52,-10,3.4],[-52,12,3.4],[52,-12,3.4],[52,10,3.4],[-104,30,5],[104,-30,5],[-8,-60,3.6],[10,60,3.6],[-124,-54,5.4],[124,54,5.4]],
    crates: [[-28,0],[28,0],[0,-32],[0,32],[-72,10],[72,-10],[-40,-62],[40,62]],
    woods: [[-74,56,10,.2],[74,-56,10,.2],[-86,-10,9,1.1],[86,12,9,1.1],[-30,64,8,0],[30,-66,8,0],[-120,-20,9,1.4],[120,20,9,1.4],[-60,-60,8,.4],[60,62,8,.4]],
    lanes: [[[70,0]]],
    entries: [[-152,0],[152,0],[-60,-74],[60,74],[60,-74],[-60,74]],
  },
  // Mountains funnel every attack into two passes in front of the base.
  redoubt: {
    homes: [[-116,0],[148,0]],
    sites: [[-6,-34],[-6,36]],
    chains: [[-66,-80,-64,-42,5.4],[-64,-14,-64,14,5.6],[-64,42,-66,80,5.4]],
    hills: [[-34,0,4],[-20,-60,4.4],[-20,62,4.4],[24,-12,4],[26,16,4],[58,-46,5],[58,48,5],[96,-14,4.6],[98,20,4.6]],
    crates: [[-98,-10],[-98,10],[-84,-34],[-84,36],[-36,-30],[-36,32],[12,0],[46,0],[80,-56],[80,58]],
    woods: [[-46,-54,9,.4],[-46,56,9,-.4],[6,-10,8,.9],[34,-36,9,.2],[34,40,9,-.2],[72,0,10,1.2],[104,-50,11,.2],[104,54,11,-.2],[-92,56,10,.1],[-92,-56,10,-.1]],
    lanes: [[[-64,-28],[0,-20],[70,-26]],[[-64,28],[0,20],[70,30]]],
    entries: [[152,-52],[152,0],[152,52],[60,-74],[60,74]],
  },
  // Staggered walls force a winding march.
  maze: {
    homes: [[-120,0],[120,0]],
    sites: [[-39,42],[39,-42],[0,0]],
    chains: [[-62,-80,-62,14,4.6],[-22,-14,-22,80,4.6]],
    hills: [[-42,-26,3.6],[-90,46,4.6],[-94,-50,4.6],[-2,-48,3.4],[-42,66,3.6]],
    crates: [[-102,8],[-78,40],[-42,14],[-40,-56],[-6,-24],[-84,-26]],
    woods: [[-80,-10,9,1.3],[-44,-8,7,.3],[-74,62,9,.1],[-10,-64,8,.1],[-96,28,7,.6],[-34,30,6,1],[-6,30,6,1.4]],
    lanes: [[[-62,42],[-42,20],[-22,-36],[22,36],[42,-20],[62,-42]]],
    mirror: true,
  },
  // Bases in opposite corners with a broken ridge between them.
  corners: {
    homes: [[-116,-36],[116,36]],
    sites: [[0,0],[-52,42],[52,-42]],
    chains: [[-36,-76,-20,-60,4.6],[-46,8,-22,22,4]],
    hills: [[-92,22,4],[-84,48,5],[-10,56,3.6],[-128,20,4.6],[-58,-30,3.6]],
    crates: [[-98,-28],[-74,-52],[-52,-8],[-28,50],[-16,-8],[-96,30]],
    woods: [[-62,-60,8,.2],[-70,30,8,.6],[-32,64,9,.1],[-34,-18,7,.9],[-104,62,9,.1],[-6,34,6,-.4],[-130,2,7,1.3]],
    lanes: [[[-60,-44],[0,-44],[60,-20]],[[-44,-10],[0,0],[44,10]],[[-60,20],[0,44],[60,44]]],
    mirror: true,
  },
  // The river runs close to the enemy, so every attack must cross it.
  fords: {
    homes: [[-112,0],[122,0]],
    river: [[34,-46],[42,0,1],[34,46]],
    sites: [[42,0],[-22,-50],[-22,50]],
    chains: [[70,-70,64,-56,4.4],[70,72,64,58,4.4],[-56,-28,-44,-16,4],[-56,30,-44,18,4]],
    hills: [[10,-22,3.8],[10,24,3.8],[-20,0,3.6],[76,-22,3.8],[76,22,3.8],[-90,-56,5],[-90,58,5],[2,-68,4],[2,70,4]],
    crates: [[-96,8],[-96,-8],[-36,-6],[-6,34],[-6,-34],[18,-60],[18,62],[60,-34],[60,34],[108,12]],
    woods: [[-74,14,8,.4],[-72,-16,8,-.4],[-36,28,7,.2],[-36,-30,7,-.2],[14,2,7,1.1],[8,48,8,.6],[8,-50,8,-.6],[92,46,10,.2],[92,-48,10,-.2],[-46,64,10,.1],[-46,-64,10,-.1],[62,8,5,1.2]],
  },
  // Three walled camps, one behind the other.
  camps: {
    homes: [[-118,0],[148,0]],
    sites: [[14,-46],[52,4],[14,50]],
    chains: [[-6,-72,-4,-58,4.2],[30,-66,34,-44,4.2],[34,-10,34,12,4.4],[70,-14,72,16,4.4],[-4,62,-6,74,4.2],[30,46,34,68,4.2]],
    hills: [[-44,-10,4],[-44,18,4],[-70,-50,5],[-70,54,5],[6,2,3.8],[100,-40,5],[100,44,5],[-24,-28,3.6],[-24,30,3.6],[-3,-32,4],[-3,36,4]],
    crates: [[-100,8],[-100,-8],[-58,4],[-30,-52],[-30,58],[-14,4],[52,-34],[54,42],[92,0]],
    woods: [[-62,28,9,.3],[-60,-28,9,-.3],[-22,12,7,.8],[-36,68,9,.1],[-38,-68,9,-.1],[54,-60,10,.2],[60,64,10,-.2],[94,20,9,1.1],[118,-20,10,1.3],[-92,50,9,.4],[-90,-52,9,-.4]],
    lanes: [[[-50,-40],[-20,-48],[14,-46]],[[-50,4],[12,12],[32,26],[52,4]],[[-50,46],[-20,50],[14,50]]],
    entries: [[152,-50],[152,0],[152,52]],
    camps: [[14,-46],[52,4],[14,50]],
  },
  // A long road through enemy posts. Used by raids without a base.
  trek: {
    homes: [[-142,-34],[148,40]],
    sites: [],
    chains: [[-96,-80,-94,-30,4.8],[-96,6,-94,80,4.8],[-40,-16,-38,80,4.8],[16,-80,18,18,4.8],[70,-14,72,80,4.8]],
    hills: [[-66,-56,4],[-68,20,4],[-10,-34,4.2],[-12,42,3.8],[56,18,4],[44,56,4],[96,-52,4.6],[104,16,4.6],[126,-10,4]],
    crates: [[-118,28],[-68,-14],[-66,60],[-12,-60],[-10,8],[44,-50],[44,28],[92,-28],[118,58]],
    woods: [[-120,-60,9,.2],[-74,-34,8,.8],[-62,40,9,1.2],[-18,-12,7,.4],[-14,66,9,.1],[30,-30,8,1],[52,-66,9,.1],[36,42,7,.5],[90,36,9,1.2],[110,-32,8,.3],[132,-60,9,.1],[-124,58,9,.1]],
    lanes: [[[-95,-12],[-39,-40],[17,44],[71,-40]]],
    entries: [[152,-56],[152,0]],
    camps: [[-66,-14],[-10,14],[44,-28],[44,28],[100,-28],[118,34]],
    exit: [146,44],
  },
  // Two far bridges and a river that wanders the whole width between them.
  narrows: {
    homes: [[-108,0],[108,0]],
    river: [[-8,-52],[8,52]],
    sites: [[-44,34],[44,-34]],
    chains: [[-52,-20,-28,-12,4.4]],
    hills: [[-26,14,3.8],[-66,20,4.2],[-36,-36,3.8],[-78,-54,5],[-70,58,4.8],[-22,66,3.6],[-126,46,5]],
    crates: [[-92,8],[-92,-10],[-46,2],[-26,-64],[-14,38],[-62,-34],[-44,58]],
    woods: [[-40,18,7,.3],[-58,-2,8,-.2],[-90,-36,9,.5],[-50,-64,9,.1],[-96,46,9,-.4],[-20,-26,6,.8],[-16,22,5,1.2]],
    mirror: true,
  },
} satisfies Record<string, Layout>;
export type LayoutName = keyof typeof layouts;

const ease = (t: number) => t*t*(3-2*t);

// Everything fixed about a battlefield. The same recipe always gives the
// same field, so a saved match can rebuild it.
export class Field {
  readonly homes: readonly [Point, Point];
  readonly crossings: Crossing[];
  readonly sites: Point[];
  readonly ridges: Patch[] = [];
  readonly crates: Point[];
  readonly woods: { x: number; z: number; length: number; angle: number }[];
  readonly lanes: Point[][];
  readonly entries: Point[];
  readonly camps: Point[];
  readonly exit: Point | null;
  readonly roads: Road[] = [];

  constructor(layout: LayoutName, readonly biome: Biome, readonly seed: number, flip = false) {
    const plan: Layout = layouts[layout], s = flip ? -1 : 1, roll = dice(seed || 1);
    const at = (p: Pair): Point => ({x:p[0], z:p[1]*s || 0});
    const both = <V,>(list: readonly V[], turn: (v: V) => V) => plan.mirror ? [...list,...list.map(turn)] : [...list];
    const opposite = ([x,z]: Pair): Pair => [-x,-z];
    // Headquarters stand on the construction grid.
    const grid = (p: Pair): Point => { const q = at(p); return {x:Math.round(q.x/CELL)*CELL, z:Math.round(q.z/CELL)*CELL}; };
    this.homes = [grid(plan.homes[0]),grid(plan.homes[1])];
    this.crossings = (plan.river ?? []).map(([x,z,wide]) => ({...at([x,z]),wide:!!wide})).sort((a,b) => a.z-b.z);
    this.sites = plan.sites.map(at);
    this.crates = both(plan.crates,opposite).map(at);
    this.camps = (plan.camps ?? []).map(at);
    this.exit = plan.exit ? at(plan.exit) : null;
    this.entries = (plan.entries ?? [[X-10,-40],[X-10,0],[X-10,40]] as Pair[]).map(at);
    this.woods = both(plan.woods,([x,z,length,angle]) => [-x,-z,length,angle] as const)
      .map(([x,z,length,angle]) => ({x,z:z*s,length,angle:angle*s}));
    // Hills give way to the tracks, so every lane is always open.
    this.lanes = plan.lanes ? plan.lanes.map(lane => lane.map(at)) :
      this.crossings.map(c => [this.fork(0,c),{x:c.x-6.5,z:c.z},{x:c.x+6.5,z:c.z},this.fork(1,c)]);
    this.pave();
    const raise = (p: Patch) => { if (!this.clips(p)) this.ridges.push(p); };
    for (const [x,z,r] of both(plan.hills ?? [],([x,z,r]) => [-x,-z,r] as const))
      raise({x,z:z*s,radius:r});
    const chain = (list: NonNullable<Layout['chains']>, turn: number, rand: () => number) => {
      for (const [x,z,x2,z2,r] of list) {
        const length = Math.hypot(x2-x,z2-z), n = Math.max(1,Math.round(length/(r*1.12)));
        for (let i=0;i<=n;i++) {
          const t = i/n, sway = i && i < n ? (rand()-.5)*r*.44 : 0;
          raise({
            x:turn*(x+(x2-x)*t-(z2-z)/(length || 1)*sway), z:turn*s*(z+(z2-z)*t+(x2-x)/(length || 1)*sway),
            radius:r*(.86+rand()*.26),
          });
        }
      }
    };
    // Both halves roll the same dice, so a mirrored wall is a true mirror.
    const wall = 1+Math.floor(roll()*1e9);
    chain(plan.chains ?? [],1,dice(wall));
    if (plan.mirror) chain(plan.chains ?? [],-1,dice(wall));
  }

  private fork(side: 0 | 1, c: Crossing): Point {
    const home = this.homes[side];
    return { x:c.x+(home.x-c.x)*.62, z:c.z*.92+home.z*.08 };
  }

  // The river flows straight under each bridge and bends in between.
  course(z: number) {
    const list = this.crossings;
    if (!list.length) return 0;
    const flat = (c: Crossing) => c.wide ? SITE_RADIUS+2 : 5;
    const first = list[0], last = list[list.length-1];
    if (z <= first.z) return first.x+4*(1-Math.cos(Math.max(0,first.z-flat(first)-z)*.07));
    if (z >= last.z) return last.x-4*(1-Math.cos(Math.max(0,z-last.z-flat(last))*.07));
    const i = list.findIndex(c => c.z >= z), a = list[i-1], b = list[i];
    const from = a.z+flat(a), to = b.z-flat(b);
    return a.x+(b.x-a.x)*ease(clamp((z-from)/Math.max(1,to-from),0,1));
  }

  // Half the width of the water. It opens into a basin between two bridges.
  shore(z: number) {
    const list = this.crossings;
    if (!list.length) return -1000;
    let basin = 0;
    for (let i=1;i<list.length;i++) {
      const gap = (list[i].z-list[i-1].z)/2, middle = (list[i].z+list[i-1].z)/2;
      if (gap > 11) basin = Math.max(basin,1-((z-middle)/Math.min(gap*.5,14))**2);
    }
    return 3.6+.55*Math.sin(z*.47)+.3*Math.sin(z*1.42)+4.2*Math.max(0,basin)**2;
  }

  // Distance from the water's edge, negative over the river.
  bank(x: number, z: number) { return Math.abs(x-this.course(z))-this.shore(z); }
  span(c: Crossing) { return c.wide ? SITE_RADIUS : 2.9; }
  crossed(z: number, gap = 0) { return this.crossings.some(c => Math.abs(z-c.z) < this.span(c)+gap); }

  // Which way an army faces when it leaves its base.
  facing(side: 0 | 1) {
    return Math.sign(this.homes[side ? 0 : 1].x-this.homes[side].x) || (side ? -1 : 1);
  }

  // Tracks wander between the points they must connect.
  private pave() {
    const line = (a: Point, b: Point, width: number, phase: number, swing: number) => {
      const length = Math.hypot(b.x-a.x,b.z-a.z);
      if (length < 2) return;
      const n = Math.ceil(length/1.1), points: Point[] = [];
      for (let i=0;i<=n;i++) {
        const t = i/n, fade = Math.min(1,t*5,(1-t)*5);
        const off = fade*swing*(Math.sin(t*length*.13+phase)+.45*Math.sin(t*length*.31+phase*2.3));
        points.push({x:a.x+(b.x-a.x)*t-(b.z-a.z)/length*off, z:a.z+(b.z-a.z)*t+(b.x-a.x)/length*off});
      }
      this.roads.push({points,width});
    };
    this.lanes.forEach((lane,i) => {
      const width = i%2 ? 1.35 : 1.75;
      const gate = (side: 0 | 1, next: Point) => {
        const home = this.homes[side], d = Math.hypot(next.x-home.x,next.z-home.z) || 1;
        return {x:home.x+(next.x-home.x)/d*7, z:home.z+(next.z-home.z)/d*7};
      };
      const stops = [gate(0,lane[0]),...lane,gate(1,lane[lane.length-1])];
      for (let j=1;j<stops.length;j++) {
        const a = stops[j-1], b = stops[j];
        // A bridge deck brings its own surface.
        if (this.crossings.some(c => Math.abs(a.z-c.z)+Math.abs(b.z-c.z) < .1 && (a.x-c.x)*(b.x-c.x) < 0)) continue;
        line(a,b,width,a.z*.21+j*1.7+1.3,1.15);
      }
    });
  }

  // Keep hills and trees off anything the armies need. `yard` scales the
  // ground kept free for a base.
  blocked(p: Patch, gap = 0, yard = 1) {
    const r = p.radius+gap;
    return Math.abs(p.x)+r > X-2 || Math.abs(p.z)+r > Z-2 || this.clips(p,gap,yard);
  }

  private clips(p: Patch, gap = 0, yard = 1) {
    const r = p.radius+gap;
    if (this.crossings.length && this.bank(p.x,p.z) < r+2) return true;
    if (this.crossings.some(c => Math.abs(p.x-c.x) < r+11 && Math.abs(p.z-c.z) < this.span(c)+r)) return true;
    if (this.homes.some(h => Math.abs(p.x-h.x) < r+21*yard && Math.abs(p.z-h.z) < r+20*yard)) return true;
    if (this.sites.some(s => dist2(s,p) < (r+SITE_RADIUS+1)**2)) return true;
    if (this.camps.some(c => dist2(c,p) < (r+9)**2)) return true;
    if (this.entries.some(e => dist2(e,p) < (r+6)**2)) return true;
    if (this.exit && dist2(this.exit,p) < (r+9)**2) return true;
    if (this.crates.some(c => dist2(c,p) < (r+2.4)**2)) return true;
    return this.roads.some(road => road.points.some(q => dist2(q,p) < (r+2.1)**2));
  }
}
