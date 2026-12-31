import * as T from 'three';
import { CAPTURE_TIME, clamp } from './arsenal';
import type { Battle } from './battle';
import { ringMaterial, paintRing } from './cargo';
import { Kit } from './mesh';
import { MOST, REACH } from './supplies';
import type { View } from './view';

// The crates of supplies that lie about the field, each in the ring it is
// taken from: an army crate of rough planks in an iron-bound frame, with an
// ammunition box on its lid and a can of fuel beside it.
const PLANK = [0x9a7646,0x8b683c,0xa58151,0x7f5f37], FRAME = 0x56603b, DARK = 0x3a2a19, IRON = 0x4a4f4c, STEEL = 0x858c88, INK = 0x2a2a20, PALE = 0xe0d8bd, ROPE = 0xc7ae7c;
// Those that lie about and the few that are being carried off.
const ROOM = MOST+8;

function crate() {
  const m = new Kit();
  for (const x of [-.82,0,.82]) m.box(DARK,x,.08,0,.24,.16,1.5);
  m.box(0x5a4326,0,.66,0,2.3,1,1.42);
  // Planks all round, each a little out of line.
  for (let i=0;i<4;i++) {
    const y = .29+i*.245;
    for (const s of [-1,1]) {
      m.box(PLANK[(i+(s > 0 ? 0 : 2))%4],.008*(i%3-1),y,s*.73,2.36,.222,.07);
      m.box(PLANK[(i*3+1)%4],s*1.17,y,0,.07,.222,1.42);
    }
  }
  for (let i=0;i<5;i++) m.box(PLANK[(i*2+(i > 2 ? 1 : 0))%4],.012*(i%2 ? 1 : -1),1.2,-.6+i*.3,2.46,.09,.272);
  // The frame, painted olive, and a brace on the long sides.
  for (const s of [-1,1]) {
    for (const q of [-1,1]) {
      m.box(FRAME,q*1.09,.67,s*.79,.2,1.02,.07).box(FRAME,q*1.225,.67,s*.62,.07,1.02,.2);
      m.box(IRON,q*1.12,1.14,s*.835,.26,.16,.03).box(IRON,q*1.12,.2,s*.835,.26,.16,.03);
      for (const y of [.2,1.14]) m.tube(STEEL,q*1.12,y,s*.855,.03,.03,6,.03,Math.PI/2);
    }
    m.box(FRAME,0,.24,s*.785,2,.13,.06).box(FRAME,0,1.09,s*.785,2,.13,.06);
    // Handles of rope at both ends.
    m.box(FRAME,s*1.225,.86,0,.07,.14,.9);
    m.rod(ROPE,s*1.27,.86,-.3,s*1.37,.62,-.14,.035,6).rod(ROPE,s*1.37,.62,-.14,s*1.37,.62,.14,.035,6).rod(ROPE,s*1.37,.62,.14,s*1.27,.86,.3,.035,6);
  }
  for (const x of [-.66,.66]) {
    m.box(IRON,x,1.255,0,.13,.03,1.56);
    for (const s of [-1,1]) m.box(IRON,x,.95,s*.83,.13,.62,.025).box(STEEL,x,.98,s*.86,.17,.2,.05);
  }
  // Stencils on the front: a lot number, and which way is up.
  m.box(PALE,0,.67,.772,.84,.44,.012);
  for (let i=0;i<6;i++) if (i !== 2) m.box(INK,-.31+i*.12,.76,.782,.075,.13,.01);
  m.box(INK,-.06,.56,.782,.58,.045,.01);
  for (const x of [-.86,.86]) m.box(INK,x*.98,.66,.772,.05,.26,.012).box(INK,x*.98-.05,.77,.772,.05,.15,.012,0,0,-.7).box(INK,x*.98+.05,.77,.772,.05,.15,.012,0,0,.7);
  m.box(PALE,-.1,1.25,.42,.7,.012,.09);
  // An ammunition box on the lid.
  const turn = .42, c = Math.cos(turn), n = Math.sin(turn), at = (u: number, v: number) => [.32+u*c+v*n,-.16-u*n+v*c] as const;
  m.plate(0x5d6840,.32,1.45,-.16,1,.38,.52,.98,turn).plate(0x6a764a,.32,1.67,-.16,1.06,.08,.58,.96,turn);
  { const [x,z] = at(0,.27); m.box(0xd8a93a,x,1.45,z,.42,.09,.02,turn); }
  for (const u of [-.32,.32]) { const [x,z] = at(u,.29); m.box(STEEL,x,1.58,z,.09,.18,.03,turn); }
  { const [x,z] = at(-.22,0), [x2,z2] = at(.22,0); m.rod(IRON,x,1.78,z,x2,1.78,z2,.03,6); }
  // And a jerrycan.
  m.plate(0x4c5636,-1.62,.42,.3,.3,.78,.56,.93,.3).box(0x3f482d,-1.62,.42,.3,.32,.5,.07,.3,.7).box(0x3f482d,-1.62,.42,.3,.32,.5,.07,.3,-.7);
  m.tube(0x3a4229,-1.66,.86,.45,.07,.12,8).rod(0x3a4229,-1.6,.9,.12,-1.63,.9,.36,.032,6);
  return m.geometry();
}

const HEIGHT = .17;

export class Stash {
  private boxes: T.InstancedMesh;
  private rings: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>[] = [];
  private o = new T.Object3D();
  private shade = new T.Color();
  private flat = new T.PlaneGeometry(2.2,2.2).rotateX(-Math.PI/2);

  constructor(private scene: T.Scene, material: T.Material) {
    this.boxes = new T.InstancedMesh(crate(),material,ROOM);
    this.boxes.castShadow = this.boxes.receiveShadow = true;
    this.boxes.frustumCulled = false;
    this.boxes.count = 0;
    this.boxes.setColorAt(0,this.shade.setScalar(1));
    scene.add(this.boxes);
  }

  private ring(i: number) {
    const known = this.rings[i];
    if (known) return known;
    const ring = new T.Mesh(this.flat,ringMaterial());
    ring.renderOrder = -1.4;
    ring.frustumCulled = false;
    ring.scale.set(REACH,1,REACH);
    this.scene.add(ring);
    return this.rings[i] = ring;
  }

  draw(b: Battle, now: number, v: View) {
    const {boxes,o} = this, size = clamp(15/v.scale,.88,1.4);
    let n = 0, rings = 0;
    const put = (x: number, y: number, z: number, turn: number, s: number, light: number) => {
      if (n >= ROOM) return;
      o.position.set(x,y,z);
      o.rotation.set(0,turn,0);
      o.scale.setScalar(s);
      o.updateMatrix();
      boxes.setMatrixAt(n,o.matrix);
      boxes.setColorAt(n++,this.shade.setScalar(light));
    };
    const way = (x: number, z: number) => .25+.5*Math.sin(x*12.9+z*78.2);
    for (const c of b.supplies.list) {
      // Once found, it is remembered like a building.
      const lit = b.glimpsed(c);
      if (!lit && !(c.known&1) || !v.inView(c.x,c.z)) continue;
      const t = clamp((now-c.at)/.35,.01,1);
      put(c.x,HEIGHT,c.z,way(c.x,c.z),size*t*(1+.25*Math.sin(t*Math.PI)),lit ? 1 : .5);
      const ring = this.ring(rings++), side = lit && !c.contested ? c.contender : null;
      ring.visible = true;
      ring.position.set(c.x,HEIGHT+.02,c.z);
      paintRing(ring.material,b,now,side,side == null ? 0 : b.supplies.held(c,now)/CAPTURE_TIME,lit && c.contested);
      ring.material.uniforms.dim.value = lit ? 1 : .4;
    }
    // Whoever took one carries it off.
    for (const g of b.supplies.taken) {
      const t = (now-g.at)/.7;
      if (t < 1 && b.lit(g) && v.inView(g.x,g.z)) put(g.x,HEIGHT+t*t*3.6,g.z,way(g.x,g.z)+t*t*4,size*Math.max(.01,1+.18*Math.sin(t*Math.PI)-t*t*.95),1);
    }
    for (let i=rings;i<this.rings.length;i++) this.rings[i].visible = false;
    boxes.count = n;
    boxes.visible = n > 0;
    if (!n) return;
    boxes.instanceMatrix.needsUpdate = true;
    boxes.instanceColor!.needsUpdate = true;
  }
}
