import * as T from 'three';
import { CHARGES, MINE_RADIUS } from './arsenal';
import { alive, type Battle, type Mine } from './battle';
import { Kit } from './mesh';
import type { View } from './view';

const LIMIT = 96;

// A buried anti-tank mine with its lid, handles and fuse above the soil.
function charge() {
  const m = new Kit();
  m.tube(0x4b3a26,0,.015,0,.74,.03,14,.52);
  m.tube(0x59613b,0,.09,0,.43,.15,16,.4);
  m.tube(0x3a4029,0,.17,0,.36,.03,16,.33);
  m.tube(0x6d7647,0,.2,0,.24,.05,12,.21);
  m.tube(0x2b2d2c,0,.24,0,.09,.05,8,.07);
  for (let i=0;i<6;i++) {
    const a = i*Math.PI/3;
    m.box(0x2f3326,Math.sin(a)*.35,.175,Math.cos(a)*.35,.05,.04,.13,a);
    m.box(0xb52a1f,Math.sin(a+.5)*.29,.19,Math.cos(a+.5)*.29,.05,.025,.09,a+.5);
  }
  for (const s of [-1,1]) m.box(0x23262a,s*.44,.1,0,.05,.05,.2);
  return m.geometry();
}

// A bundle of sticks tied to a board with a canvas strap, carried by hand and
// lit with a cord.
function satchel() {
  const m = new Kit();
  m.box(0x5b4a2f,0,.05,0,.62,.07,.44);
  for (let i=0;i<4;i++) for (const y of [.15,.29]) m.box(i%2 === Number(y > .2) ? 0x6f7a45 : 0x5f6a3a,-.225+i*.15,y,0,.135,.135,.38);
  for (const x of [-.17,.17]) { m.box(0x2d2a22,x,.225,.2,.05,.3,.02); m.box(0x2d2a22,x,.225,-.2,.05,.3,.02); m.box(0x2d2a22,x,.375,0,.05,.02,.42); }
  m.tube(0xb8331f,0,.4,0,.07,.07,8,.06);
  m.box(0xe6d9b0,.02,.45,.05,.035,.035,.14,.5);
  m.box(0xe6d9b0,.09,.44,.14,.035,.035,.14,1.2);
  return m.geometry();
}
// Two bricks of plastic explosive with a timer taped on top.
function brick() {
  const m = new Kit();
  for (const x of [-.16,.16]) m.box(0xcfc7ad,x,.11,0,.27,.2,.5);
  for (const z of [-.14,.14]) m.box(0x1f2a33,0,.13,z,.64,.2,.05);
  m.box(0x26323c,0,.25,0,.3,.09,.22);
  m.box(0x59e0ff,0,.3,.02,.2,.012,.09);
  for (const x of [-.11,.11]) m.box(x < 0 ? 0x2f7dff : 0xd9452f,x,.24,.17,.025,.025,.2);
  return m.geometry();
}
// A horned contact mine. It rides low, with only its top above the waves.
function horned() {
  const m = new Kit();
  const shell = 0x3b4347;
  m.tube(shell,0,-.36,0,.4,.16,14,.52); m.tube(shell,0,-.2,0,.52,.18,14,.6); m.tube(0x8f2c22,0,-.04,0,.605,.13,14,.605);
  m.tube(shell,0,.12,0,.6,.18,14,.5); m.tube(shell,0,.28,0,.5,.13,14,.32); m.tube(0x23292c,0,.37,0,.2,.06,10,.17);
  m.tube(0x6d7679,0,.43,0,.06,.09,8,.05);
  for (let i=0;i<7;i++) {
    const a = i*Math.PI*2/7;
    m.tube(0x23292c,Math.sin(a)*.42,.31,Math.cos(a)*.42,.075,.1,8,.06);
    m.tube(0xc99a4a,Math.sin(a)*.42,.41,Math.cos(a)*.42,.04,.12,6,.03);
  }
  return m.geometry();
}
const SHAPES = [charge,satchel,brick,horned];
const shapeOf = (m: Mine) => m.work.wet ? 3 : !m.on ? 0 : m.owner.kind === 'seal' ? 2 : 1;

// The player's own mines, and markers where one is still to be laid. Charges
// stuck to something can be seen by either side.
export class Minefield {
  private charges: T.InstancedMesh[];
  private rings: T.InstancedMesh;
  private at = new T.Matrix4();
  private turn = new T.Euler();
  private tint = new T.Color();
  private scale = new T.Vector3();

  constructor(scene: T.Scene, material: T.Material) {
    this.charges = SHAPES.map(shape => new T.InstancedMesh(shape(),material,LIMIT));
    for (const mesh of this.charges) mesh.castShadow = mesh.receiveShadow = true;
    // Red carries the state: waiting, digging or armed. Green is progress.
    const paint = new T.ShaderMaterial({
      transparent:true, depthWrite:false, uniforms:{ clock:{ value:0 } },
      vertexShader:`
        varying vec2 at;
        varying vec3 state;
        void main(){
          at=position.xz;
          state=instanceColor;
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        uniform float clock;
        varying vec2 at;
        varying vec3 state;
        void main(){
          float d=length(at), px=fwidth(d), turn=atan(at.x,-at.y)/6.2832+.5;
          if(d>1.) discard;
          float beat=.5+.5*sin(clock*4.5);
          float rim=1.-smoothstep(px*.5,px*1.6,abs(d-.955)-.018);
          float lamp=1.-smoothstep(.02,.09,d);
          if(state.r>.5){
            float dash=step(.42,fract(turn*28.));
            vec3 c=vec3(1.,.36,.2);
            float a=rim*dash*.55+lamp*beat*.95+(1.-smoothstep(.2,1.,d))*.05;
            if(a<.01) discard;
            gl_FragColor=vec4(mix(c,vec3(1.,.8,.6),lamp*.5),a);
            return;
          }
          float ring=1.-smoothstep(px*.5,px*1.6,abs(d-.3)-.022);
          float done=step(turn,state.g);
          float cross=(1.-smoothstep(px*.4,px*1.4,min(abs(at.x),abs(at.y))-.012))*step(.12,d)*step(d,.24);
          float a=ring*(.45+.55*done)+cross*.9+rim*.3*step(.5,fract(turn*20.+clock*.4));
          if(a<.01) discard;
          gl_FragColor=vec4(mix(vec3(1.,.72,.28),vec3(1.,.95,.6),done),a*(.72+.28*beat));
        }`,
    });
    this.rings = new T.InstancedMesh(new T.PlaneGeometry(2,2).rotateX(-Math.PI/2),paint,LIMIT);
    this.rings.renderOrder = -1.4;
    for (const mesh of [...this.charges,this.rings]) {
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      for (let i=0;i<LIMIT;i++) mesh.setColorAt(i,this.tint.setRGB(1,1,1));
      mesh.frustumCulled = false;
      mesh.count = 0;
      scene.add(mesh);
    }
  }

  private mark(x: number, y: number, z: number, armed: boolean, progress: number) {
    const {rings} = this, i = rings.count;
    if (i >= LIMIT) return;
    rings.setMatrixAt(i,this.at.makeScale(MINE_RADIUS,1,MINE_RADIUS).setPosition(x,.17+y,z));
    rings.setColorAt(i,this.tint.setRGB(armed ? 1 : 0,progress,0));
    rings.count++;
  }

  draw(b: Battle, now: number, view: View) {
    const {charges,rings} = this, meshes = [...charges,rings];
    for (const mesh of meshes) mesh.count = 0;
    // Readable from the overview without growing past the size of a wheel.
    const size = Math.min(2.1,Math.max(1.15,26/view.scale));
    for (const m of b.mines) {
      if (m.blown || m.side && !(m.on && b.lit(m)) || !view.inView(m.x,m.z)) continue;
      const shape = shapeOf(m), mesh = charges[shape], ground = b.field.height(m.x,m.z), host = m.on && alive(m.on) ? m.on : null;
      if (mesh.count >= LIMIT) continue;
      const wet = m.work.wet, sway = wet ? Math.sin(now*1.3+m.x) : 0;
      this.at.makeRotationFromEuler(this.turn.set(sway*.12,host && !host.spec.size ? host.yaw : m.x*2.1,wet ? Math.cos(now*1.1+m.z)*.14 : 0)).scale(this.scale.setScalar(wet ? size*.9 : shape ? size*.72 : size));
      this.at.setPosition(m.x,wet ? .1+sway*.07 : ground+(host && !host.spec.size ? host.spec.height*.82 : .16),m.z);
      mesh.setMatrixAt(mesh.count++,this.at);
      if (!shape) this.mark(m.x,ground,m.z,true,0);
      else if (wet) this.mark(m.x,0,m.z,true,0);
    }
    for (const a of b.actors) if (!a.side && a.digs.length)
      for (const [i,p] of a.digs.entries()) if (view.inView(p.x,p.z)) this.mark(p.x,b.field.height(p.x,p.z),p.z,false,i ? 0 : a.digging/CHARGES[a.kind]!.seconds);
    (rings.material as T.ShaderMaterial).uniforms.clock.value = now;
    for (const mesh of meshes) {
      mesh.visible = !!mesh.count;
      if (mesh.visible) mesh.instanceMatrix.needsUpdate = mesh.instanceColor!.needsUpdate = true;
    }
  }
}
