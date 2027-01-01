import * as T from 'three';
import { X, Z, covers, dist2, isShip, type Point } from './arsenal';
import type { Battle } from './battle';
import { arrival, FIRM } from './gale';
import type { Landscape } from './landscape';
import { Kit, seed } from './mesh';
import { SIN, type View } from './view';

// What an army leaves behind: drums, a cable reel, tyres, sandbags, a burnt-out
// truck. It lies where the wind and the last war would have left it, at the
// foot of cliffs and ruins and best of all in the corner between two of them.
// The ground both armies fight over stays bare, so that troops, rounds and
// fire are what stands out. None of it is in anybody's way: it lies closer to
// the rock than any hull can come.
const RUST = 0x7c4a2d, SCALE = 0x5e3a28, OLIVE = 0x5c6644, BLUE = 0x4b5c66, TYRE = 0x57534e, TREAD = 0x47433f, SACK = 0x948663, SACK2 = 0x837654, PLANK = 0x8d7046, PALE = 0xa3845a, CONCRETE = 0x9b968b, SOOT = 0x34302d, IRON = 0x55524d, DARKER = 0x6b5433;
const TAU = Math.PI*2, NONE = new T.Matrix4().makeScale(0,0,0), AXIS = new T.Vector3(), TIP = new T.Quaternion();

const shapes: readonly { reach: number; rare?: true; apart?: number; build: (m: Kit) => void }[] = [
  // Oil drums, one of them lying on its side.
  { reach:1.1, build: m => {
    const drum = (c: number, x: number, z: number) => {
      m.tube(c,x,.5,z,.34,1,10).tube(IRON,x,.33,z,.365,.05,10).tube(IRON,x,.67,z,.365,.05,10).tube(SOOT,x,1.005,z,.29,.03,10);
    };
    drum(OLIVE,-.38,-.22); drum(RUST,.36,-.34);
    m.tube(BLUE,.12,.34,.56,.34,1,10,.34,Math.PI/2,1.15).tube(SOOT,.12+.5*Math.sin(1.15),.34,.56+.5*Math.cos(1.15),.27,.04,10,.27,Math.PI/2,1.15);
  } },
  // A reel that once held cable, and a broken pallet. No crates: those are
  // worth something out here and must not be mistaken for scenery.
  { reach:1.15, apart:75, build: m => {
    for (const y of [.09,.71]) m.tube(PLANK,-.3,y,-.1,.74,.1,14).tube(PALE,-.3,y+.055,-.1,.5,.012,14).tube(SOOT,-.3,y+.062,-.1,.12,.02,8);
    m.tube(DARKER,-.3,.4,-.1,.38,.54,12).tube(SOOT,-.3,.32,-.1,.46,.3,12);
    for (let i=0;i<4;i++) m.box(i%2 ? PLANK : DARKER,.72+i*.05,.14+i*.006,.12+i*.24,1,.05,.17,.35+(i === 2 ? .16 : 0));
    for (const x of [-.34,.34]) m.box(DARKER,.8+x*.94,.06,.48-x*.34,.1,.09,.95,.35);
  } },
  // Tyres: hollow rings, for a solid disc is a black lump from up here.
  { reach:1, build: m => {
    const tyre = (x: number, y: number, z: number, lean = 0, turn = 0) => {
      const at = (i: number) => {
        const a = i*TAU/10, u = Math.sin(a)*.36, v = Math.cos(a)*.36, w = v*Math.cos(lean);
        return [x+u*Math.cos(turn)+w*Math.sin(turn),y+v*Math.sin(lean),z-u*Math.sin(turn)+w*Math.cos(turn)] as const;
      };
      for (let i=0;i<10;i++) m.rod(i%2 ? TREAD : TYRE,...at(i),...at(i+1.12),.135,6);
    };
    tyre(-.36,.14,-.16); tyre(-.29,.4,-.21); tyre(-.38,.65,-.12); tyre(.62,.14,.1); tyre(.3,.43,.68,1.12,.5);
  } },
  // A bend of sandbags.
  { reach:1.5, build: m => {
    for (let row=0;row<3;row++) for (let i=0;i<7-row;i++) {
      const a = -.95+(i+row*.5)*.315, r = 1.75;
      m.plate((i+row)%3 ? SACK : SACK2,Math.sin(a)*r,.13+row*.23,Math.cos(a)*r-1.35,.56,.25,.36,.8,a);
    }
  } },
  // Concrete barriers, chipped, with the steel showing.
  { reach:1.5, build: m => {
    m.plate(CONCRETE,-.62,.38,-.1,1.7,.76,.56,.62,.16).box(SOOT,-.62,.05,-.1,1.74,.1,.62,.16);
    m.plate(0x8a857b,.86,.27,.36,1.3,.54,.56,.7,-.7,.32);
    for (let i=0;i<3;i++) m.rod(RUST,.32+i*.05,.62,.05+i*.1,.1+i*.02,.98-i*.1,.2+i*.12,.025,4);
    m.box(0xc9a23c,-.62,.5,.17,1.2,.12,.02,.16,-.24);
  } },
  // A truck that burned out long ago.
  { reach:2, rare:true, build: m => {
    m.box(SCALE,0,.62,0,1.3,.2,3.5).box(SOOT,0,.46,.1,1,.18,3);
    m.plate(RUST,0,1.08,1.32,1.34,.8,.9,.86).box(SOOT,0,1.28,1.62,1.04,.34,.4).box(SCALE,0,.86,1.86,1.2,.36,.3);
    for (const s of [-1,1]) m.box(RUST,s*.62,.96,-.62,.07,.5,2.1).box(SCALE,s*.45,1.62,1.2,.06,.42,.06,0,s*.1);
    m.box(SCALE,0,.98,-1.66,1.28,.5,.07);
    for (let i=0;i<3;i++) m.rod(IRON,-.6,1.2,-1.4+i*.72,-.42+i*.1,1.86-i*.14,-1.4+i*.72,.035,4).rod(IRON,.6,1.2,-1.4+i*.72,.36,1.8,-1.4+i*.72,.035,4);
    for (const [x,z] of [[-.66,1.2],[.66,1.2],[-.66,-1.1]]) m.tube(SOOT,x,.36,z,.36,.2,10,.36,0,0,Math.PI/2);
    m.tube(TREAD,1.25,.12,-1.2,.4,.22,11).tube(SOOT,1.25,.235,-1.2,.2,.01,11).box(RUST,-1.15,.07,.4,.9,.05,.6,.5,.06);
  } },
];
// Along the fields and the beach: a length of fence, a haystack, a well and
// a jetty. What breaks, and how, is in FATES.
const LOG = 0x6b5236, LOG2 = 0x7f6444, HAY = 0xb99a55, HAY2 = 0x9c7f42;
export const RAIL = 2.6;
const farmyard = {
  fence: (m: Kit) => {
    for (const x of [-RAIL/2,0]) m.tube(LOG,x,.46,0,.075,.92,6);
    m.rod(LOG2,-RAIL/2,.72,.05,RAIL/2,.7,.04,.05,5).rod(LOG,-RAIL/2,.42,-.03,RAIL/2,.4,.05,.045,5);
  },
  stack: (m: Kit) => {
    m.tube(HAY2,0,.34,0,1,.68,12,1.06).tube(HAY,0,.98,0,.98,.66,12,.56).tube(HAY,0,1.46,0,.5,.36,10,.1).tube(LOG,0,1.72,0,.05,.5,5);
  },
  well: (m: Kit) => {
    m.tube(0x8f897c,0,.32,0,.72,.64,12).tube(SOOT,0,.645,0,.55,.02,12).tube(0xa09a8d,0,.62,0,.76,.1,12).tube(SOOT,0,.68,0,.56,.02,12);
    for (const s of [-1,1]) m.box(LOG,s*.7,1.05,0,.11,1.5,.11);
    m.rod(LOG2,-.7,1.5,0,.7,1.5,0,.07,6);
    for (const s of [-1,1]) m.box(DARKER,0,1.92,s*.34,1.9,.06,.84,0,s*.62);
  },
  // Laid out along +z, from the sand into the water.
  pier: (m: Kit) => {
    for (let i=0;i<17;i++) m.box(i%3 ? PLANK : i%2 ? DARKER : PALE,(i%4-1.5)*.03,.44,-2.4+i*.52,1.7+(i%3)*.08,.07,.47,(i%5-2)*.012);
    for (let i=0;i<5;i++) for (const s of [-1,1]) m.tube(LOG,s*.86,.36,-1.8+i*1.95,.1,i === 4 ? 1.5 : 1,6);
    for (const s of [-1,1]) m.box(LOG,s*.72,.37,1.75,.12,.1,8.6);
    // A dinghy lies alongside.
    m.plate(0x4d6a72,1.75,.16,4.1,.95,.3,2.7,1.16,.12).box(0x8a6a45,1.75,.31,4.1,.72,.02,2.2,.12);
    for (const v of [3.5,4.6]) m.box(PALE,1.75,.35,v,.9,.05,.24,.12);
  },
} as const;
type Yard = keyof typeof farmyard;

// What becomes of a thing once somebody has driven into it, or a round has gone
// off next to it: how much is left of its height and width, how far it tips over,
// how dark it gets and how long that takes.
type Fate = { high: number; wide: number; tip: number; dark: number; seconds: number; of: Debris };
export type Debris = 'rail' | 'hay' | 'stones' | 'drums' | 'tyres' | 'planks' | 'sacks' | 'pole';
type Kind = Yard | 'drums' | 'reel' | 'tyres' | 'sacks' | 'barrier' | 'truck';
const ORDER: readonly Kind[] = ['drums','reel','tyres','sacks','barrier','truck'];
const FATES: Partial<Record<Kind, { under?: Fate; fire?: Fate }>> = {
  fence: { under:{ high:1, wide:1, tip:1.44, dark:1, seconds:.34, of:'rail' }, fire:{ high:1, wide:1, tip:1.47, dark:.62, seconds:.3, of:'rail' } },
  stack: { under:{ high:.13, wide:1.5, tip:.03, dark:.94, seconds:.4, of:'hay' }, fire:{ high:.14, wide:1.12, tip:.06, dark:.2, seconds:9, of:'hay' } },
  well: { under:{ high:.3, wide:1.16, tip:.2, dark:.86, seconds:.4, of:'stones' }, fire:{ high:.34, wide:1.16, tip:.2, dark:.7, seconds:.4, of:'stones' } },
  drums: { fire:{ high:.86, wide:1.04, tip:1.2, dark:.3, seconds:.4, of:'drums' } },
  reel: { fire:{ high:.5, wide:1.1, tip:.35, dark:.5, seconds:.35, of:'planks' } },
  tyres: { fire:{ high:.62, wide:1.16, tip:.5, dark:.45, seconds:.4, of:'tyres' } },
  sacks: { fire:{ high:.42, wide:1.18, tip:.08, dark:.8, seconds:.3, of:'sacks' } },
};
// Somebody saw it happen. `by` is 0 for people on foot, 1 for a vehicle and 2
// for a round that went off.
export type Smash = Point & { of: Debris; yaw: number; by: 0 | 1 | 2 };
type Spot = Point & { turn: number; size: number };
type Fall = { lot: Lot; i: number; fate: Fate | null; yaw: number; by: 0 | 1 | 2; at: number; seen: number; dark: number };

// All things of one kind. They lie all over the map, but only those in the
// picture are handed on, which spares a frame tens of thousands of triangles
// and as many again for their shadows.
class Lot {
  private readonly place: Float32Array;
  private readonly tint: Float32Array;
  // Once it is down, and how much of what it takes it has had.
  readonly done: Uint8Array;
  readonly wear: Float32Array;
  private shown: string | null = null;
  private x = Infinity;
  private z = 0;
  private wide = 0;
  constructor(readonly mesh: T.InstancedMesh, readonly spots: readonly Spot[], readonly kind: Kind) {
    this.place = mesh.instanceMatrix.array.slice() as Float32Array;
    this.tint = mesh.instanceColor!.array.slice() as Float32Array;
    this.done = new Uint8Array(spots.length);
    this.wear = new Float32Array(spots.length);
    mesh.frustumCulled = false;
  }
  move(i: number, m: T.Matrix4) { m.toArray(this.place,i*16); this.shown = null; this.x = Infinity; }
  shade(i: number, from: number, to: number) { for (let k=0;k<3;k++) this.tint[i*3+k] *= to/from; }
  show(x: number, z: number, wide: number, deep: number) {
    // Looked through again once the view has moved a little.
    if (Math.abs(x-this.x) < 1 && Math.abs(z-this.z) < 1 && Math.abs(wide-this.wide) < 1) return;
    this.x = x; this.z = z; this.wide = wide;
    const {mesh,spots} = this, list: number[] = [];
    spots.forEach((p,i) => { if (this.done[i] !== 2 && Math.abs(p.x-x) < wide && Math.abs(p.z-z) < deep) list.push(i); });
    const key = list.join();
    if (key === this.shown) return;
    this.shown = key;
    list.forEach((i,k) => {
      mesh.instanceMatrix.array.set(this.place.subarray(i*16,i*16+16),k*16);
      mesh.instanceColor!.array.set(this.tint.subarray(i*3,i*3+3),k*3);
    });
    mesh.count = list.length;
    mesh.visible = !!list.length;
    mesh.instanceMatrix.needsUpdate = mesh.instanceColor!.needsUpdate = true;
  }
}

export class Litter {
  private readonly lots: Lot[] = [];
  // What can break, by squares of four metres.
  private readonly squares = new Map<number, [Lot, number][]>();
  // On their way down, and those that nobody has seen going yet.
  private falls: Fall[] = [];
  // For whoever draws and sounds the breaking.
  readonly smashed: Smash[] = [];
  private seen = 0;
  private waves = 0;
  private readonly o = new T.Object3D();

  constructor(scene: T.Scene, material: T.Material, private land: Landscape) {
    const {field} = land, rand = seed(2203+field.seed), o = new T.Object3D(), tint = new T.Color(), taken: Point[] = [];
    const feet = [...land.ridges.filter(r => r.radius > 1.5).map(r => ({ ...r, wall:false })), ...land.ruins.flatMap(r => r.patches.map(p => ({ ...p, wall:true })))];
    const found: { p: Point; turn: number; worth: number; wall: boolean }[] = [];
    for (const f of feet) for (let i=0;i<7;i++) {
      // On the side one looks at: behind a cliff nobody would see it.
      const a = (rand()-.5)*2.5, d = f.radius+(f.wall ? 1.1 : .5), p = { x:f.x+Math.sin(a)*d, z:f.z+Math.cos(a)*d };
      if (Math.abs(p.x) > X-3 || Math.abs(p.z) > Z-3 || feet.some(q => dist2(q,p) < (q.radius+(q.wall ? .95 : .2))**2)) continue;
      if (field.height(p.x,p.z) > 0 || field.wet && field.bank(p.x,p.z) < 3 || land.wooded(p.x,p.z)) continue;
      if (field.roads.some(r => r.points.some(q => dist2(q,p) < (r.width+1.4)**2)) || field.crossings.some(c => Math.abs(p.x-c.x) < 13 && Math.abs(p.z-c.z) < field.span(c)+3)) continue;
      if (field.sites.some(s => dist2(s,p) < 9**2) || field.homes.some(h => dist2(h,p) < 15**2) || land.trees.some(t => dist2(t,p) < 3)) continue;
      // A corner counts for more than an open wall.
      const nook = feet.filter(q => q !== f && dist2(q,p) < (q.radius+2.2)**2).length;
      found.push({ p, turn:a, worth:Math.min(nook,2)+rand()*1.6, wall:f.wall });
    }
    found.sort((p,q) => q.worth-p.worth);
    const lots: { spots: Point[]; turns: number[]; sizes: number[]; shades: number[] }[] = shapes.map(() => ({ spots:[], turns:[], sizes:[], shades:[] }));
    let last = -1, hulks = 0;
    // Some things one notices at once, and twice in one view is once too often.
    const again = (kind: number, p: Point) => lots[kind].spots.some(q => dist2(q,p) < (shapes[kind].apart ?? 0)**2);
    const lay = (kind: number, p: Point, turn: number, size: number) => {
      const lot = lots[kind];
      lot.spots.push(p); lot.turns.push(turn); lot.sizes.push(size); lot.shades.push(.74+rand()*.34);
      taken.push(p);
    };
    for (const {p,turn,wall} of found) {
      if (taken.length > 126 || taken.some(q => dist2(q,p) < 7.5**2)) continue;
      let kind = Math.floor(rand()*shapes.length);
      if (shapes[kind].rare && (wall || ++hulks > 4) || kind === last || again(kind,p)) kind = (kind+1)%(shapes.length-1);
      if (again(kind,p)) kind = (kind+1)%(shapes.length-1);
      last = kind;
      // Long things lie along the foot of the rock.
      lay(kind,p,turn+(shapes[kind].rare ? Math.PI/2 : 0)+(rand()-.5)*.7,.92+rand()*.2);
      const side = rand() < .5 ? -1 : 1, off = shapes[kind].reach+.85, q = { x:p.x+Math.cos(turn)*side*off, z:p.z-Math.sin(turn)*side*off };
      if (rand() < .62 && feet.some(f => dist2(f,q) < (f.radius+1.3)**2) && !feet.some(f => dist2(f,q) < (f.radius+(f.wall ? .9 : .1))**2)) lay(rand() < .5 ? 0 : 2,q,rand()*TAU,.72+rand()*.2);
    }
    // The farms, with gaps in their fences.
    const yards: Record<Yard, (Point & { turn: number })[]> = { fence:[], stack:[], well:[], pier:[...field.piers] };
    const clear = (p: Point) => !field.roads.some(r => r.points.some(q => dist2(q,p) < (r.width+1.1)**2)) && !feet.some(q => dist2(q,p) < (q.radius+.7)**2) && !land.wooded(p.x,p.z) && !land.trees.some(t => dist2(t,p) < 1.4**2);
    for (const f of field.farms) {
      const sin = Math.sin(f.turn), cos = Math.cos(f.turn), at = (u: number, v: number) => ({ x:f.x+u*cos+v*sin, z:f.z-u*sin+v*cos });
      const side = (long: number, off: number, across: boolean, skip: number) => {
        const n = Math.round(long/RAIL);
        for (let i=0;i<n;i++) {
          const run = (i-(n-1)/2)*RAIL, p = across ? at(off,run) : at(run,off);
          if (i === skip || rand() < .1 || !clear(p)) continue;
          yards.fence.push({ ...p, turn:f.turn+(across ? Math.PI/2 : 0)+(rand()-.5)*.05 });
        }
      };
      side(f.wide+1.6,-f.deep/2-.8,false,Math.floor(rand()*4)); side(f.wide+1.6,f.deep/2+.8,false,1);
      side(f.deep+1.6,-f.wide/2-.8,true,-1); side(f.deep+1.6,f.wide/2+.8,true,Math.floor(rand()*3));
      for (const [kind,u,v] of [['stack',.5,-.62],['well',-.72,-.5]] as const) {
        const p = at(f.wide*u+(kind === 'stack' ? 2.6 : 0),f.deep*v-(kind === 'stack' ? 1.8 : 1.6));
        if (clear(p) && rand() < .8) yards[kind].push({ ...p, turn:rand()*TAU });
      }
    }
    for (const kind of Object.keys(farmyard) as Yard[]) {
      const spots = yards[kind];
      if (!spots.length) continue;
      const kit = new Kit();
      farmyard[kind](kit);
      const mesh = new T.InstancedMesh(kit.geometry(),material,spots.length), sized: Spot[] = [];
      spots.forEach((p,k) => {
        const size = kind === 'stack' ? .85+rand()*.35 : 1;
        sized.push({ ...p, size });
        o.position.set(p.x,.02,p.z);
        o.rotation.set(0,p.turn,0);
        o.scale.setScalar(size);
        o.updateMatrix();
        mesh.setMatrixAt(k,o.matrix);
        mesh.setColorAt(k,tint.setScalar(.8+rand()*.3));
      });
      mesh.castShadow = mesh.receiveShadow = true;
      scene.add(mesh);
      this.add(new Lot(mesh,sized,kind));
    }
    lots.forEach(({spots,turns,sizes,shades},i) => {
      if (!spots.length) return;
      const kit = new Kit();
      shapes[i].build(kit);
      const mesh = new T.InstancedMesh(kit.geometry(),material,spots.length);
      spots.forEach((p,k) => {
        o.position.set(p.x,.02,p.z);
        o.rotation.set(0,turns[k],0);
        o.scale.setScalar(sizes[k]);
        o.updateMatrix();
        mesh.setMatrixAt(k,o.matrix);
        mesh.setColorAt(k,tint.setScalar(shades[k]));
      });
      mesh.castShadow = mesh.receiveShadow = true;
      scene.add(mesh);
      this.add(new Lot(mesh,spots.map((p,k) => ({ ...p, turn:turns[k], size:sizes[k] })),ORDER[i]));
    });
  }

  private static square(x: number, z: number) { return Math.floor(x/4)*1000+Math.floor(z/4); }
  private add(lot: Lot) {
    this.lots.push(lot);
    if (!FATES[lot.kind]) return;
    lot.spots.forEach((p,i) => {
      const key = Litter.square(p.x,p.z), list = this.squares.get(key);
      if (list) list.push([lot,i]); else this.squares.set(key,[[lot,i]]);
    });
  }
  private *near(x: number, z: number, reach: number) {
    for (let u=Math.floor((x-reach)/4);u<=Math.floor((x+reach)/4);u++) for (let v=Math.floor((z-reach)/4);v<=Math.floor((z+reach)/4);v++)
      for (const one of this.squares.get(u*1000+v) ?? []) if (!one[0].done[one[1]]) yield one;
  }
  private take(lot: Lot, i: number, fate: Fate | null, yaw: number, by: 0 | 1 | 2, at: number) {
    lot.done[i] = 1;
    this.falls.push({ lot, i, fate, yaw, by, at, seen:-1, dark:1 });
  }

  // Whoever has tracks or wheels goes straight through a fence, a haystack or a
  // well. People push a fence over and walk round the rest. A building takes the
  // place of all of it for good. Half of them are looked at in every frame.
  private turn = 0;
  private trample(b: Battle, time: number) {
    const part = this.turn ^= 1;
    for (const a of b.actors) {
      const {spec} = a, man = !spec.size && spec.group === 0;
      if ((a.id&1) !== part || spec.air || a.hp <= 0 || isShip(a.kind) || a.rope || !spec.size && (!spec.speed || !a.moving)) continue;
      // An enemy nobody has noticed climbs over without a sound.
      if (a.hidden && a.side) continue;
      const r = spec.size ? a.radius+.5 : a.box.bound;
      for (const [lot,i] of this.near(a.x,a.z,r+RAIL/2)) {
        const p = lot.spots[i], fence = lot.kind === 'fence', fate = FATES[lot.kind]!.under;
        if (spec.size) { if (Math.abs(a.x-p.x) < r && Math.abs(a.z-p.z) < r) this.take(lot,i,null,0,1,time); continue; }
        if (!fate || man && !fence) continue;
        const sin = Math.sin(p.turn), cos = Math.cos(p.turn);
        // Five points along the rails.
        const hit = fence ? [0,-.42,.42,-.22,.22].some(t => covers(a,{ x:p.x+cos*t*RAIL, z:p.z-sin*t*RAIL },man ? .1 : .05)) : covers(a,p,p.size*.45);
        if (hit) this.take(lot,i,fate,a.yaw,man ? 0 : 1,time);
      }
    }
  }
  // A round goes off. Light things are blown over, straw and oil catch fire.
  pound(x: number, z: number, size: number, force: number, time: number) {
    const reach = .7+size*.42;
    for (const [lot,i] of this.near(x,z,reach+1.3)) {
      const p = lot.spots[i], {fire} = FATES[lot.kind]!, d = Math.sqrt(dist2(p,{x,z}));
      if (!fire || d > reach+(lot.kind === 'fence' ? 1 : .5) || (lot.wear[i] += force*(lot.kind === 'fence' ? 2 : 1)) < .999) continue;
      this.take(lot,i,fire,Math.atan2(p.x-x,p.z-z),2,time);
    }
  }

  update(b: Battle, time: number) {
    this.trample(b,time);
    const {blasts,gales} = this.land;
    // Nothing of it is left where a superweapon has struck.
    if (this.seen !== blasts.length) {
      this.seen = blasts.length;
      for (const lot of this.lots) lot.spots.forEach((p,i) => { if (lot.done[i] !== 2 && blasts.some(q => dist2(q,p) < (q.radius*1.2)**2)) { lot.done[i] = 2; lot.move(i,NONE); } });
    }
    // Further out the wall of air lays the rest flat as it arrives.
    for (const g of gales) if (g.at > this.waves) {
      this.waves = g.at;
      for (const lot of this.lots) lot.spots.forEach((p,i) => {
        const d = Math.sqrt(dist2(p,g)), fate = FATES[lot.kind]?.under ?? FATES[lot.kind]?.fire;
        if (!lot.done[i] && fate && d < g.radius*(FIRM+.6)) this.take(lot,i,fate,Math.atan2(p.x-g.x,p.z-g.z),1,g.at+arrival(g.radius,d));
      });
    }
    if (!this.falls.length) return;
    this.falls = this.falls.filter(f => {
      const {lot,i,fate,yaw,by,at} = f, p = lot.spots[i];
      if (lot.done[i] === 2) return false;
      // What happens in the fog is only found out later, and then it lies there.
      if (f.seen < 0) {
        if (time < at || !b.lit(p)) return true;
        f.seen = time-at < .5 ? time : time-99;
        if (f.seen === time && fate) this.smashed.push({ x:p.x, z:p.z, of:fate.of, yaw, by });
        if (!fate) { lot.done[i] = 2; lot.move(i,NONE); return false; }
      }
      const long = fate!.seconds*(by ? 1 : 1.9), t = Math.min(1,(time-f.seen)/long);
      this.pose(lot,i,fate!,yaw,t,by);
      const dark = 1+(fate!.dark-1)*t;
      lot.shade(i,f.dark,dark);
      f.dark = dark;
      return t < 1;
    });
  }
  // Tips over the way it was pushed, faster and faster, and comes to rest.
  private pose(lot: Lot, i: number, fate: Fate, yaw: number, t: number, by: 0 | 1 | 2) {
    const {o} = this, p = lot.spots[i], k = fate.seconds > 2 ? t : t*t, fence = lot.kind === 'fence';
    // A fence can only fall to one side or the other.
    const way = fence ? p.turn+(Math.cos(yaw-p.turn) < 0 ? Math.PI : 0) : yaw, slide = fence && by ? .45*k : 0;
    o.position.set(p.x+Math.sin(yaw)*slide,.02+(fence ? .03*k : 0),p.z+Math.cos(yaw)*slide);
    o.scale.set(p.size*(1+(fate.wide-1)*k),p.size*(1+(fate.high-1)*k),p.size*(1+(fate.wide-1)*k));
    TIP.setFromAxisAngle(AXIS.set(Math.cos(way),0,-Math.sin(way)),(fate.tip+(i%5-2)*.02)*k*(by || !fence ? 1 : .94));
    o.quaternion.setFromAxisAngle(AXIS.set(0,1,0),p.turn+(by ? (i%5-2)*.1*k : 0)).premultiply(TIP);
    o.updateMatrix();
    lot.move(i,o.matrix);
  }

  // With a margin for the longest piece and its shadow.
  show(v: View) {
    const wide = v.width/v.scale/2+10, deep = v.height/v.scale/2/SIN+14;
    for (const lot of this.lots) lot.show(v.x,v.z,wide,deep);
  }
}
