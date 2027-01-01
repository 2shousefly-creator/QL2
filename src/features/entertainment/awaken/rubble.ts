import * as T from 'three';
import type { Point } from './arsenal';
import type { Ruin, RuinKind } from './fields';
import { seed } from './mesh';

// A house, a wall, a wreck or a stack of containers that comes apart. Its
// model is broken into slabs, each of which drops to the ground on its own,
// tips over onto its flat side and stays there as rubble, too low to be in
// anybody's way.
const SLABS: Record<RuinKind, number> = { house:90, wall:52, wreck:34, crates:44, shed:48, hulk:60 };
// Longest edge of a triangle, so that a break runs through a wall and not
// along its whole length. What lies on the ground stays where it is.
const EDGE = .7, FLOOR = .2;
// How high the heap may be, and how far slabs are thrown.
const HEAP = .46, THROW = 1.2;
type Slab = { corners: number[]; x: number; y: number; z: number; rank: number; thin: number };
type Parts = { fine: T.BufferGeometry; place: Float32Array; lean: Float32Array; slabs: Slab[]; height: number };
type Fall = { slab: Slab; start: number; time: number; turn: T.Quaternion; dx: number; dy: number; dz: number; flat: number };
const STILL = new T.Quaternion(), UP = new T.Vector3(0,1,0);

// The same surface in small triangles.
function shatter(geo: T.BufferGeometry) {
  const attrs = Object.entries(geo.attributes) as [string,T.BufferAttribute][], width = attrs.reduce((n,[,a]) => n+a.itemSize,0), count = geo.attributes.position.count;
  const pool = new Array<number>(count*width), out: number[] = [];
  let shift = 0, from = 0;
  for (const [name,a] of attrs) {
    if (name === 'position') shift = from;
    for (let i=0;i<count;i++) for (let k=0;k<a.itemSize;k++) pool[i*width+from+k] = a.getComponent(i,k);
    from += a.itemSize;
  }
  const far = (a: number, b: number) => {
    const i = a*width+shift, j = b*width+shift;
    return (pool[i]-pool[j])**2+(pool[i+1]-pool[j+1])**2+(pool[i+2]-pool[j+2])**2;
  };
  const split = (a: number, b: number, c: number) => {
    const ab = far(a,b), bc = far(b,c), ca = far(c,a), most = Math.max(ab,bc,ca);
    if (most <= EDGE*EDGE) { out.push(a,b,c); return; }
    if (ab < most) { if (bc === most) split(b,c,a); else split(c,a,b); return; }
    const mid = pool.length/width;
    for (let k=0;k<width;k++) pool.push((pool[a*width+k]+pool[b*width+k])/2);
    split(a,mid,c);
    split(mid,b,c);
  };
  // Without the lighter lists behind the full one, see `field` in skins.ts.
  const {index} = geo, n = index ? geo.userData.lists?.[0][1] ?? index.count : count, id = (i: number) => index ? index.getX(i) : i;
  for (let i=0;i<n;i+=3) split(id(i),id(i+1),id(i+2));
  const fine = new T.BufferGeometry();
  from = 0;
  for (const [name,{itemSize}] of attrs) {
    const data = new Float32Array(out.length*itemSize);
    for (let i=0;i<out.length;i++) for (let k=0;k<itemSize;k++) data[i*itemSize+k] = pool[out[i]*width+from+k];
    fine.setAttribute(name,new T.BufferAttribute(data,itemSize));
    from += itemSize;
  }
  return fine;
}

// Every ruin of a kind breaks along the same lines, worked out once while the
// map loads.
const known = new WeakMap<T.BufferGeometry, Parts>();
function take(geo: T.BufferGeometry, kind: RuinKind) {
  let parts = known.get(geo);
  if (parts) return parts;
  const fine = shatter(geo), p = fine.attributes.position.array as Float32Array, n = p.length/9, rand = seed(7+SLABS[kind]);
  const middle = (t: number, k: number) => (p[t*9+k]+p[t*9+3+k]+p[t*9+6+k])/3;
  const hearts = Array.from({length:SLABS[kind]},() => { const t = Math.floor(rand()*n); return [middle(t,0),middle(t,1),middle(t,2)]; });
  const list = hearts.map((): number[] => []);
  let height = 1;
  for (let t=0;t<n;t++) {
    const x = middle(t,0), y = middle(t,1), z = middle(t,2);
    height = Math.max(height,y);
    if (y < FLOOR) continue;
    let best = 0, near = Infinity;
    for (let i=0;i<hearts.length;i++) {
      const h = hearts[i], d = (h[0]-x)**2+(h[1]-y)**2+(h[2]-z)**2;
      if (d < near) { near = d; best = i; }
    }
    list[best].push(t*3,t*3+1,t*3+2);
  }
  known.set(geo,parts = { fine, place:p, lean:fine.attributes.normal.array as Float32Array, height, slabs:list.filter(c => c.length).map(corners => {
    const low = [Infinity,Infinity,Infinity], high = [-Infinity,-Infinity,-Infinity], mean = [0,0,0];
    for (const i of corners) for (let k=0;k<3;k++) {
      const v = p[i*3+k];
      low[k] = Math.min(low[k],v); high[k] = Math.max(high[k],v); mean[k] += v/corners.length;
    }
    const wide = high.map((h,k) => h-low[k]);
    return { corners, x:mean[0], y:mean[1], z:mean[2], rank:1-mean[1]/height*.7-rand()*.3, thin:wide.indexOf(Math.min(...wide)) };
  }) });
  return parts;
}

export class Rubble {
  private readonly parts: Parts;
  private place: Float32Array;
  private broken = false;
  private readonly down = new Set<Slab>();
  private moving: Fall[] = [];
  private readonly spin = new T.Quaternion();
  private readonly v = new T.Vector3();

  constructor(readonly ruin: Ruin, readonly mesh: T.Mesh<T.BufferGeometry>, readonly dusty: T.Material) {
    this.parts = take(mesh.geometry,ruin.kind);
    this.place = this.parts.place;
  }

  // Every ruin moves its own corners and shares the rest of the model.
  private split() {
    if (this.broken) return;
    this.broken = true;
    const geo = this.mesh.geometry = new T.BufferGeometry();
    for (const [name,attr] of Object.entries(this.parts.fine.attributes) as [string,T.BufferAttribute][])
      geo.setAttribute(name,name === 'position' || name === 'normal' ? attr.clone().setUsage(T.DynamicDrawUsage) : attr);
    geo.boundingSphere = new T.Sphere(new T.Vector3(),this.ruin.radius+4);
  }

  // Lets go of a share of the slabs, those on top first. Without a time they
  // are down already.
  crumble(share: number, push: Point | undefined, time: number | null) {
    this.split();
    const {ruin,place,spin,v,parts:{slabs,height}} = this, sin = Math.sin(ruin.turn), cos = Math.cos(ruin.turn), length = Math.hypot(push?.x ?? 0,push?.z ?? 0) || 1, rand = Math.random;
    // Away from the blast, as seen from the model.
    const u = ((push?.x ?? 0)*cos-(push?.z ?? 0)*sin)/length*Math.sign(this.mesh.scale.x), w = ((push?.x ?? 0)*sin+(push?.z ?? 0)*cos)/length;
    for (const slab of slabs) {
      const {corners,x,y,z,rank,thin} = slab;
      if (rank > share || this.down.has(slab)) continue;
      this.down.add(slab);
      // Its thinnest side ends up facing the sky, more or less.
      const side = new T.Vector3(+(thin === 0),+(thin === 1),+(thin === 2)).multiplyScalar(rand() < .5 && thin !== 1 ? -1 : 1);
      const turn = new T.Quaternion().setFromUnitVectors(side,v.set((rand()-.5)*.75,1,(rand()-.5)*.75).normalize()).premultiply(spin.setFromAxisAngle(UP,(rand()-.5)*1.6));
      let foot = Infinity, head = -Infinity;
      for (const i of corners) {
        v.set(place[i*3]-x,place[i*3+1]-y,place[i*3+2]-z).applyQuaternion(turn);
        foot = Math.min(foot,v.y); head = Math.max(head,v.y);
      }
      const flat = Math.min(1,HEAP*(.5+rand()*.7)/Math.max(.05,head-foot)), out = THROW*(.15+rand());
      this.moving.push({ slab, start:(time ?? -9)+rand()*.22+.18*(1-y/height), time:Math.max(.28,Math.sqrt(2*Math.max(.1,y)/14)), turn, flat,
        dx:u*out+(rand()-.5)*1.1, dz:w*out+(rand()-.5)*1.1, dy:.03+rand()*.05-y-foot*flat });
    }
    // Dust and soot cover all of it once it is down.
    if (share >= 1) this.mesh.material = this.dusty;
    if (time == null) this.settle();
  }

  // Blows away whatever stood inside a crater.
  *carve(at: Point, radius: number) {
    yield;
    this.split();
    this.settle();
    const {ruin,mesh:{scale}} = this, place = this.place = this.place.slice(), sin = Math.sin(ruin.turn), cos = Math.cos(ruin.turn);
    const spot = this.mesh.geometry.attributes.position as T.BufferAttribute;
    for (let i=0;i<spot.count;i+=3) {
      const x = spot.getX(i), y = spot.getY(i), z = spot.getZ(i), p = x*scale.x, q = z*scale.z, u = ruin.x+p*cos+q*sin, v = ruin.z-p*sin+q*cos;
      if (Math.hypot(u-at.x,v-at.z)+.3*Math.sin(u*5.3+v*3.1) > radius) continue;
      for (const j of [i+1,i+2]) {
        spot.setXYZ(j,x,y,z);
        place.copyWithin(j*3,i*3,i*3+3);
      }
    }
    spot.needsUpdate = true;
  }
  private settle() { if (this.moving.length) this.update(Infinity); }

  update(time: number) {
    if (!this.moving.length) return;
    const {place,v,spin,parts:{lean}} = this, {position,normal} = this.mesh.geometry.attributes as Record<string, T.BufferAttribute>;
    for (const {slab:{corners,x,y,z},start,time:span,turn,flat,dx,dy,dz} of this.moving) {
      const t = Math.max(0,Math.min(1,(time-start)/span)), squash = 1+(flat-1)*t*t;
      spin.slerpQuaternions(STILL,turn,t);
      for (const i of corners) {
        v.set(place[i*3]-x,place[i*3+1]-y,place[i*3+2]-z).applyQuaternion(spin);
        position.setXYZ(i,x+v.x+dx*t,y+v.y*squash+dy*t*t,z+v.z+dz*t);
        v.set(lean[i*3],lean[i*3+1],lean[i*3+2]).applyQuaternion(spin);
        normal.setXYZ(i,v.x,v.y,v.z);
      }
    }
    position.needsUpdate = normal.needsUpdate = true;
    this.moving = this.moving.filter(f => time < f.start+f.time);
  }
}
