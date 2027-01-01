// The countryside. Its fields are not patches laid on grass but the ground
// itself: they run right up to the road, the river and the foot of the
// village, and every plot in one follows the same lie of the land.
import type { Layout } from './fields';
import { X, Z } from './arsenal';

type Pair = readonly [number, number];
// What grows on a stretch of fields: 0 green rice, 1 ripe rice, 2 seedlings in
// water, 3 maize and sweet potatoes on the flats by the river, 4 tea, 5 stubble,
// 6 a kitchen garden. A plot is `long` by `short`.
export type Tract = {
  crop: number; long: number; short: number;
  // Inside an outline, or between two distances from the middle of the river,
  // on one bank only if there is a `side`, and from one row to another.
  ring?: readonly Pair[]; band?: readonly [number, number]; side?: -1 | 1; rows?: readonly [number, number];
  // The way a plot points: an angle in degrees, along the river, or down a valley.
  turn?: number; along?: 'river' | readonly Pair[];
};
export type Stand = { x: number; z: number; look: string; size: number };
export const PADDY = 2;

const W = 2*X, H = 2*Z, FAR = 30;
const clamp = (v: number, a: number, b: number) => Math.min(b,Math.max(a,v));
const edge = (x: number, z: number, a: Pair, b: Pair) => {
  const dx = b[0]-a[0], dz = b[1]-a[1], t = clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz || 1),0,1);
  return { d:Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t), t, side:Math.sign(dx*(z-a[1])-dz*(x-a[0])) || 1, long:Math.hypot(dx,dz) };
};
// Notes on a sheet of the map how far each cell is from a disc.
export function stamp(sheet: Float32Array, x: number, z: number, r: number, far = 9) {
  const reach = Math.ceil(r+far);
  for (let j=Math.max(0,Math.floor(z+Z-reach));j<=Math.min(H-1,z+Z+reach);j++) for (let i=Math.max(0,Math.floor(x+X-reach));i<=Math.min(W-1,x+X+reach);i++) {
    const d = Math.hypot(i+.5-X-x,j+.5-Z-z)-r, k = j*W+i;
    if (d < sheet[k]) sheet[k] = d;
  }
}

export class Soil {
  // How deep inside a field each cell lies, how far it is from the middle of a
  // ditch, and which stretch of fields it belongs to.
  readonly gap = new Float32Array(W*H).fill(-FAR);
  readonly ditch = new Float32Array(W*H).fill(FAR);
  readonly tract = new Uint8Array(W*H).fill(255);
  // Ground that is taken by something else.
  private readonly taken = new Float32Array(W*H).fill(FAR);
  constructor(readonly tracts: readonly Tract[], private turns: readonly number[], private s: number, private spread: number, private course: (z: number) => number) {}

  bar(x: number, z: number, r: number, far = 9) { stamp(this.taken,x,z,r,far); }
  private readonly boxes = new Map<Tract, readonly number[]>();
  private inside(t: Tract, x: number, z: number, wx: number, wz: number, turn: number) {
    let d = FAR;
    if (t.ring) {
      let box = this.boxes.get(t);
      if (!box) { const xs = t.ring.map(p => p[0]), zs = t.ring.map(p => p[1]); this.boxes.set(t,box = [Math.min(...xs)-6,Math.max(...xs)+6,Math.min(...zs)-6,Math.max(...zs)+6]); }
      if (x < box[0] || x > box[1] || z < box[2] || z > box[3]) return -FAR;
    }
    const ox = x, oz = z;
    if (t.crop !== 6) { x += 1.9*Math.sin(oz*.13+t.crop)+.8*Math.sin(oz*.34+ox*.07); z += 1.5*Math.sin(ox*.11+t.crop*2)+.7*Math.sin(ox*.29+oz*.1); }
    if (t.ring) {
      let odd = false;
      for (let i=0,j=t.ring.length-1;i<t.ring.length;j=i++) {
        const a = t.ring[i], b = t.ring[j];
        d = Math.min(d,edge(x,z,a,b).d*this.spread);
        if (a[1] > z !== b[1] > z && x < (b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]) odd = !odd;
      }
      if (!odd) d = -d;
    }
    if (t.band) {
      const off = wx-this.course(wz), far = Math.abs(off);
      d = Math.min(d,far-t.band[0],t.band[1]-far);
      if (t.side && Math.sign(off)*turn !== t.side) d = -FAR;
    }
    if (t.rows) d = Math.min(d,(z-t.rows[0])*this.spread,(t.rows[1]-z)*this.spread);
    return d;
  }
  lay(bank: ((x: number, z: number) => number) | null) {
    const {spread} = this;
    for (let j=0;j<H;j++) for (let i=0;i<W;i++) {
      const wx = i+.5-X, wz = j+.5-Z, k = j*W+i;
      for (const [n,t] of this.tracts.entries()) for (const [m,turn] of this.turns.entries()) {
        const d = this.inside(t,wx*turn/spread,wz*turn*this.s/spread,wx,wz,turn);
        if (d > this.gap[k] && (d > 0 || this.tract[k] === 255)) { this.gap[k] = d; if (d > -4) this.tract[k] = n*2+m; }
      }
      if (this.gap[k] > -FAR) this.gap[k] = Math.min(this.gap[k],this.taken[k],X-2-Math.abs(wx),Z-2-Math.abs(wz),bank ? bank(wx,wz)-3 : FAR);
    }
  }
  // Where a point lies in its stretch of fields: along the plots, then across.
  flow(id: number, x: number, z: number): [number, number] {
    const t = this.tracts[id >> 1], turn = this.turns[id&1], u = x*turn, v = z*turn*this.s;
    if (t.along === 'river') return [Math.abs(x-this.course(z)),v];
    if (t.along) {
      let best = Infinity, run = 0, at: [number, number] = [0,0];
      for (let i=1;i<t.along.length;i++) {
        const e = edge(u/this.spread,v/this.spread,t.along[i-1],t.along[i]);
        if (e.d < best) { best = e.d; at = [e.d*e.side*this.spread,(run+e.t*e.long)*this.spread]; }
        run += e.long;
      }
      return at;
    }
    const a = (t.turn ?? 0)*Math.PI/180, cos = Math.cos(a), sin = Math.sin(a);
    return [u*cos+v*sin,v*cos-u*sin];
  }
  private read(list: Float32Array, x: number, z: number) {
    const i = Math.floor(x+X), j = Math.floor(z+Z);
    return i < 0 || j < 0 || i >= W || j >= H ? null : list[j*W+i];
  }
  barred(x: number, z: number) { return this.read(this.taken,x,z) ?? 0; }
  depth(x: number, z: number) { return this.read(this.gap,x,z) ?? -FAR; }
  // Inside a field that stands under water.
  flooded(x: number, z: number) {
    const i = Math.floor(x+X), j = Math.floor(z+Z), k = j*W+i;
    return i >= 0 && j >= 0 && i < W && j < H && this.gap[k] > 0 && this.tracts[this.tract[k] >> 1]?.crop === PADDY;
  }
  brook(x: number, z: number) { return this.read(this.ditch,x,z) ?? FAR; }
}

const N = Math.PI, E = Math.PI/2;
// A kitchen garden behind a house.
const garden = (x: number, z: number, wide = 7, deep = 4.4, turn = 0): Tract => ({ crop:6, long:5.5, short:2.6, turn, ring:[[x-wide/2,z-deep/2],[x+wide/2,z-deep/2],[x+wide/2,z+deep/2],[x-wide/2,z+deep/2]] });
export const COUNTRY = {
  // One big village out in the fields behind its bamboo, with a pond and a banyan
  // at the gate.
  dongque: {
    homes: [[-130,0],[130,0]],
    sites: [[0,0],[-46,-45],[46,45]],
    lanes: [[[-92,-32],[-46,-45],[8,-43],[50,-53],[92,-38]],[[-84,-4],[-40,3],[0,0],[40,-3],[84,4]],[[-92,38],[-50,53],[-8,43],[46,45],[92,32]]],
    paths: [[[-11,-43],[-8,-32],[-5,-19]],[[-42,2],[-33,-17],[-8,-19.6],[14,-19.6],[32,-17],[42,-3]],[[-78,-38],[-76,-51],[-62,-57]]],
    clearings: [], woods: [],
    bumps: [[-54,25,7.8,-80,140],[-36,-65,6.6,150,-60]],
    belts: [[-36,-17,7,-1.1,.5],[-20,-32.4,6,-.34,.5],[22,-32.6,8,.5,.5],[39,-17,7,1.2,.5],[-98,-62,8,.5,.7]],
    bamboo: true,
    houses: [['house',-21.4,-11.4,0],['house',-12.6,-12.2,.06],['house',8.6,-12.4,0],['house',17.2,-11.6,0],['shed',25,-11,E],['shed',-27.6,-11.6,E],
      ['house',-27,-25.4,0],['house',-18.4,-26.8,0],['house',2.6,-26.6,0],['house',14.6,-26.8,0],['house',23.4,-25.4,0],['shed',-12.4,-28.6,E],['shed',30,-23.6,E],['shed',8.8,-28,E],
      ['house',-84,-45.6,0],['house',-67.4,-48,.2],['shed',-85,-54,E],['house',-70,-62,N],['shed',-60,-64,.3],['house',-79,-60,E]],
    ponds: [[8,-36,9.8,4.6]],
    stands: [[-15,-37,'elder0',1.15],[18.6,-35,'tree1',1.1],[-34,-25,'tree3',1.1],[-9.6,-24,'tree1',1],[19,-22.6,'tree3',.95],[-35,-9,'tree1',1],[-22.6,-22.4,'tree3',.9],[7.4,-22.6,'areca1',1.1],[2.6,-16,'areca1',1.1],[-17,-16.6,'tree1',.9],[-79,-52,'tree1',1.05],[-44,-34,'elder1',.95],[-64,-44,'palm0',1],[24,-12.6,'palm1',.95]],
    yards: [[0,-17,31,13],[-75,-54,14,10]],
    tracts: [
      { crop:0, long:17, short:6.4, turn:76, ring:[[-106,-20],[-92,-34],[-46,-52],[-36,-34],[-40,-20],[-40,4],[-88,0]] },
      { crop:1, long:19, short:6.8, turn:5, ring:[[18,-84],[112,-84],[104,-66],[96,-38],[50,-54],[16,-44]] },
      garden(-22.6,-31,8,3.4), garden(12.6,-16.4,6,2.2), garden(-62,-50,6,5),
    ],
    ditches: [[[-106,-15],[-72,-19],[-48,-25],[-36,-35],[-27,-46],[-20,-82]],[[118,-58],[66,-66],[34,-62],[14,-70],[-20,-82]]],
    mirror: true,
  },
  // A great river between two dykes: maize on the flats inside them, villages and
  // rice outside.
  conde: {
    homes: [[-130,0],[130,0]],
    river: [[17,-52],[0,0,1],[-17,52]],
    sites: [[0,0],[-64,-36],[64,36]],
    dykes: [-36,36],
    paths: [[[-52,1],[-52,12],[-56.6,28],[-64,34]]],
    clearings: [], woods: [],
    bumps: [[-90,57,7.2,-150,20]],
    belts: [[-74,20,9,1.5,.5],[-50,36,6,.35,.45],[-58,70,8,.1,.7],[-98,-66,8,.3,.8]],
    bamboo: true,
    houses: [['house',-46.4,9,E],['house',-47.6,17.6,E],['house',-51.4,26.2,E+.1],['house',-58.6,8.6,-E],['house',-59.6,16.6,-E],['shed',-66,11.6,0],['house',-62.4,25,-E],['shed',-68.6,20.6,.1],
      ['house',-84,-52,.3],['house',-74.6,-56,.2],['shed',-82,-61,E],['house',-94,-54,-.2]],
    ponds: [[-57.6,37.6,7.6,4.6]],
    stands: [[-67,40,'elder0',1.1],[-52.6,21.6,'tree1',1],[-71,31,'tree3',1.1],[-38.6,5,'elder1',.95],[-89,-60,'tree1',1.1],[-63.6,18,'tree3',.95],[-43,13,'areca1',1.1]],
    yards: [[-57,18,14,12],[-83,-56,14,7]],
    tracts: [
      { crop:3, long:60, short:5.2, along:'river', band:[10,26], rows:[-43,-11] },
      { crop:0, long:18, short:6.6, along:'river', band:[48,136], side:-1, rows:[-84,-8] },
      { crop:5, long:18, short:6.6, along:'river', band:[48,112], side:-1, rows:[48,84] },
      garden(-67,15.6,5,4,90), garden(-44.6,28.6,4,5,90),
    ],
    ditches: [[[-38,-84],[-49,-50],[-56,-22],[-60,-6],[-96,-20]]],
    mirror: true,
  },
  // A canal as straight as a ruler. Houses face it, palms line both banks and the
  // long plots run away from it at a right angle.
  bensong: {
    homes: [[-130,0],[130,0]],
    river: [[0,-58],[0,-29],[0,0,1],[0,29],[0,58]], canal: true,
    sites: [[0,0],[-58,-20],[58,20]],
    paths: [[[-17,-80],[-17,-58],[-17.6,-29],[-16.6,0],[-17.4,29],[-17,58],[-17,80]]],
    clearings: [], woods: [],
    bumps: [[-46,15,7.4,-60,150],[-80,64,6.6,-60,160]],
    belts: [[-28,-46,9,1.57,.55],[-27,-14,5,1.57,.5],[-27,48,7,1.57,.5],[-98,-54,9,1.4,.6]],
    houses: [['house',-10.4,-50.4,E],['house',-10.8,-43.4,E],['shed',-10.8,-37.4,E],['house',-10.4,-21,E],['house',-11,-13.8,E],['house',-10.6,13.8,E],['house',-10.8,21.2,E],['shed',-10.8,37,E],['house',-10.4,43.4,E],['house',-10.8,50.6,E],
      ['shed',-23,-38,0],['house',-23.4,-23,-E],['house',-23.6,20,-E],['shed',-23,37.6,0],['house',-10.6,-67,E],['house',-10.8,67,E],['shed',-10.8,-73.6,E]],
    ponds: [],
    rows: [[-6.1,-78,-6.1,78,'palm0',6.4],[-31,-34.6,-96,-32,'palm1',9]],
    stands: [[-22.6,10,'tree1',1.1],[-23,-53,'tree3',1.1],[-36,-2,'elder1',.9],[-22.6,28,'tree1',1],[-14.4,-47,'areca1',1.1],[-14.4,17.6,'areca1',1.1],[-14.6,47,'banana1',1.1]],
    yards: [[-15,-43,8,10],[-15,-17,8,8],[-15,18,8,8],[-15,44,8,10]],
    tracts: [
      { crop:1, long:46, short:5.4, turn:2, ring:[[-112,-84],[-33,-84],[-33,-34],[-98,-31.6]] },
      { crop:0, long:46, short:5.4, turn:-2, ring:[[-66,29],[-33,30.6],[-33,84],[-66,84]] },
      garden(-22.6,-45.6,4,7,90), garden(-22.6,13.6,4,5,90), garden(-22.6,45,4,7,90),
    ],
    ditches: [[[-4,-33.4],[-30,-33],[-106,-29.6]],[[-68,84],[-67,28],[-32,28.4],[-32,84]]],
    mirror: true,
  },
  // Round hills with wet rice in the valleys between them, tea along their feet and
  // houses on one side of the road.
  trungdu: {
    homes: [[-130,-44],[130,44]],
    sites: [[0,0],[-62,46],[62,-46]],
    lanes: [[[-94,-60],[-44,-58],[4,-37],[40,-43],[62,-46],[102,-10]],[[-92,-30],[-56,-15],[0,0],[56,15],[92,30]],[[-102,10],[-62,46],[-40,43],[-4,37],[44,58],[94,60]]],
    paths: [[[-46,-57],[-40,-68],[-24,-70]]],
    clearings: [], woods: [],
    bumps: [[-27,-27,8.6,-20,150],[-66,-40,7.6,20,190],[-23,20,8.2,-150,30],[-77,9,7.4,200,40],[-94,50,6.8,110]],
    belts: [[-42,-35,5,1.3,.6],[-13,-20,4,.9,.55],[-82,-44,5,1.2,.7],[-10,26,4,1.2,.5],[-89,18,5,.9,.6],[-104,66,8,.1,.8],[-10,-66,9,.2,.7],[-66,22,4,1.3,.5]],
    houses: [['house',-66,-68,0],['house',-57,-67.6,.06],['house',-35,-62,.35],['shed',-47,-71,E],['house',-74,-69,-.1],['house',-50,52,N],['house',-40.6,51.6,N-.06],['house',-31,49,N+.1],['shed',-44.6,59,E],['shed',-34.6,57,.2]],
    ponds: [[-68,57,7,4.6]],
    stands: [[-51,-66,'tree1',1.15],[-27,-63,'tree3',1.1],[-36,62,'tree1',1.1],[-72,38,'elder1',.95],[-70,-75,'tree3',1.1],[-54.6,58,'elder0',1],[-26,54,'palm0',1]],
    yards: [[-63,-70,13,6],[-40,54,15,6]],
    tracts: [
      { crop:2, long:15, short:5.2, along:[[-51,-20],[-50,4],[-46,24],[-46,46]], ring:[[-60,-9],[-38,-3],[-36,8],[-37,30],[-42,42],[-56,42],[-59,30],[-62,10]] },
      { crop:2, long:15, short:5.4, along:[[-96,76],[-50,71],[0,68],[50,74]], ring:[[-98,84],[-88,72],[-58,66],[-24,62],[10,58],[36,67],[46,84]] },
      { crop:4, long:200, short:3.1, turn:24, ring:[[-100,-50],[-84,-36],[-56,-23],[-44,-22],[-45,-54],[-60,-55]] },
      garden(-61,-74,7,4), garden(-50,58,6,4),
    ],
    ditches: [[[-51,-12],[-51,4],[-48,18],[-47,42]],[[-100,77],[-50,71],[0,68],[50,76]]],
    mirror: true,
  },
} satisfies Record<string, Layout>;
