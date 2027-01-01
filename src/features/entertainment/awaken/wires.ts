import * as T from 'three';
import { covers, dist2, type Point } from './arsenal';
import type { Battle } from './battle';
import { arrival, FIRM } from './gale';
import type { Landscape } from './landscape';
import type { Smash } from './litter';
import { Kit } from './mesh';

// A line of wooden power poles along the main road, a few of them leaning. It is
// scenery: it stops nobody and no round. Whatever has tracks or wheels knocks
// down the pole it drives into, and so does a shell that goes off at its foot.
// The wires come down with it.
const HIGH = 4.4, APART = 13, SAG = 1.1, FALL = .9;
type Pole = Point & { turn: number; lean: number;
  // Which way it went over, and when that was seen.
  way?: number; at?: number; gone?: boolean; wear?: number; shoved?: boolean };

const post = () => {
  const m = new Kit();
  m.tube(0x5e4a35,0,HIGH/2,0,.1,HIGH,7,.075);
  m.box(0x54412e,0,HIGH-.35,0,1.3,.09,.11).box(0x54412e,0,HIGH-.8,0,1,.08,.1);
  for (const s of [-.58,-.2,.2,.58]) m.tube(0xd9d6cc,s,HIGH-.24,0,.04,.13,5);
  return m.geometry();
};
// From one pole to the next, as long as they usually stand apart.
const span = () => {
  const m = new Kit(), sag = (t: number) => -SAG*4*t*(1-t);
  for (const s of [-.58,.58]) for (let k=0;k<5;k++) {
    const t = k/5, u = (k+1)/5, long = APART/5, drop = sag(u)-sag(t);
    m.box(0x22201d,s,(sag(t)+sag(u))/2,(t+u)/2*APART,.035,.03,Math.hypot(long,drop)*1.02,0,-Math.atan2(drop,long));
  }
  return m.geometry();
};

export class Wires {
  private readonly poles: Pole[] = [];
  private readonly posts: T.InstancedMesh | null = null;
  private readonly lines: T.InstancedMesh | null = null;
  // The two poles that each length of wire hangs between.
  private readonly spans: (readonly [Pole, Pole])[] = [];
  private readonly moving = new Set<Pole>();
  // For whoever draws and sounds the breaking.
  readonly smashed: Smash[] = [];
  private blasts = 0;
  private turn = 0;
  private readonly o = new T.Object3D();
  private readonly tip = new T.Vector3();

  constructor(scene: T.Scene, material: T.Material, private land: Landscape) {
    const {field} = land, {poles,spans} = this;
    // The road that keeps closest to the middle of the map.
    const off = (points: readonly Point[]) => points.reduce((n,p) => n+Math.abs(p.z),0)/points.length;
    const road = field.roads.filter(r => r.width > .8 && r.points.length > 30).sort((a,b) => off(a.points)-off(b.points))[0];
    if (!road) return;
    const clear = (p: Point) => !field.blocked({ ...p, radius:.3 },.2) && !field.sites.some(s => dist2(s,p) < 49) && !field.height(p.x,p.z) && !land.wooded(p.x,p.z) &&
      ![...land.ridges,...land.walls].some(r => dist2(r,p) < (r.radius+.5)**2) && !land.trees.some(t => dist2(t,p) < 1.4);
    let last: Pole | null = null, run = 99;
    for (let i=1;i<road.points.length-1;i++) {
      const p = road.points[i], q = road.points[i+1];
      run += Math.sqrt(dist2(p,road.points[i-1]));
      if (run < APART || Math.abs(p.x) > 118) continue;
      const turn = Math.atan2(q.x-p.x,q.z-p.z), pole: Pole = { x:p.x-Math.cos(turn)*3.3, z:p.z+Math.sin(turn)*3.3, turn, lean:Math.sin(i*7.3)*.05 };
      if (!clear(pole)) continue;
      // Too wide a gap has lost its wire long ago.
      if (last && dist2(last,pole) < (APART*1.7)**2) spans.push([last,pole]);
      poles.push(last = pole);
      run = 0;
    }
    if (poles.length < 2) return;
    const white = new T.Color(1,1,1), many = (geo: T.BufferGeometry, n: number) => {
      const mesh = new T.InstancedMesh(geo,material,n);
      for (let i=0;i<n;i++) mesh.setColorAt(i,white);
      mesh.frustumCulled = false;
      mesh.receiveShadow = true;
      scene.add(mesh);
      return mesh;
    };
    this.posts = many(post(),poles.length);
    this.posts.castShadow = true;
    if (spans.length) this.lines = many(span(),spans.length);
    this.place(0);
  }

  // Leans, falls or lies there. `tip` is where its wires are tied up.
  private stand(pole: Pole, time: number) {
    const {o} = this, {way,at} = pole;
    o.position.set(pole.x,pole.gone ? -9 : 0,pole.z);
    o.rotation.set(0,pole.turn,pole.lean,'YXZ');
    o.scale.setScalar(1);
    if (at != null && way != null) {
      const t = Math.min(1,Math.max(0,(time-at)/(pole.shoved ? FALL*.6 : FALL)));
      o.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(this.tip.set(Math.cos(way),0,-Math.sin(way)),1.5*t*t));
    }
    o.updateMatrix();
  }
  private place(time: number) {
    const {posts,lines,o,tip} = this;
    this.poles.forEach((pole,i) => { this.stand(pole,time); posts!.setMatrixAt(i,o.matrix); });
    posts!.instanceMatrix.needsUpdate = true;
    if (!lines) return;
    this.spans.forEach(([a,b],i) => {
      if (a.gone || b.gone) { o.matrix.makeScale(0,0,0); lines.setMatrixAt(i,o.matrix); return; }
      this.stand(a,time);
      const from = tip.set(0,HIGH-.2,0).applyMatrix4(o.matrix).clone();
      this.stand(b,time);
      const to = tip.set(0,HIGH-.2,0).applyMatrix4(o.matrix), x = to.x-from.x, y = to.y-from.y, z = to.z-from.z;
      from.y = Math.max(.06,from.y);
      o.position.copy(from);
      o.rotation.set(-Math.atan2(y,Math.hypot(x,z)),Math.atan2(x,z),0,'YXZ');
      // Once one end is down there is little left to sag.
      o.scale.set(1,Math.max(0,Math.min(1,(Math.min(from.y,to.y)-.1)/HIGH*1.05)),Math.hypot(x,y,z)/APART);
      o.updateMatrix();
      lines.setMatrixAt(i,o.matrix);
    });
    lines.instanceMatrix.needsUpdate = true;
  }

  pound(x: number, z: number, size: number, force: number) {
    for (const p of this.poles) {
      if (p.way != null || p.gone || Math.hypot(p.x-x,p.z-z) > .8+size*.5 || (p.wear = (p.wear ?? 0)+force) < .999) continue;
      p.way = Math.atan2(p.x-x,p.z-z);
    }
  }

  update(b: Battle, time: number) {
    if (!this.posts) return;
    const {poles,moving,land} = this;
    let changed = false;
    // Where a superweapon has struck nothing is left. Further out the wave lays
    // them down as it arrives.
    for (const blast of land.blasts.slice(this.blasts)) for (const p of poles) {
      const d = Math.sqrt(dist2(p,blast));
      if (d < blast.radius*1.1) p.gone = changed = true;
      else if (d < blast.radius*(FIRM+.6) && p.way == null) { p.way = Math.atan2(p.x-blast.x,p.z-blast.z); p.at = time+Math.max(0,arrival(blast.radius,d)-(b.time-blast.at)); moving.add(p); }
    }
    this.blasts = land.blasts.length;
    // A few of them are looked at in every frame.
    const part = this.turn = (this.turn+1)%3;
    for (let i=part;i<poles.length;i+=3) {
      const p = poles[i];
      if (p.gone) continue;
      if (p.way == null) for (const a of b.actors) {
        if (a.spec.air || a.hp <= 0 || !a.spec.size && !(a.spec.group > 0 && a.spec.speed)) continue;
        const gap = a.spec.size ? a.radius+.7 : a.box.bound+.4;
        if (Math.abs(a.x-p.x) > gap || Math.abs(a.z-p.z) > gap || !a.spec.size && !covers(a,p,.3)) continue;
        p.way = a.spec.size ? Math.atan2(p.x-a.x,p.z-a.z) : a.yaw;
        p.shoved = !a.spec.size;
        break;
      }
      // What happens in the fog is only seen later, and then it lies there.
      if (p.way == null || p.at != null || !b.lit(p)) continue;
      p.at = time;
      moving.add(p);
      this.smashed.push({ x:p.x, z:p.z, of:'pole', yaw:p.way, by:1 });
    }
    for (const p of moving) { changed = true; if (time > p.at!+FALL+.1) moving.delete(p); }
    if (changed) this.place(time);
  }
}
