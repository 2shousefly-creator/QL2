import * as T from 'three';
import { MINE_RADIUS, MINE_TIME } from './arsenal';
import type { Battle } from './battle';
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

// The player's own mines, and markers where one is still to be laid.
export class Minefield {
  private charges: T.InstancedMesh;
  private rings: T.InstancedMesh;
  private at = new T.Matrix4();
  private tint = new T.Color();

  constructor(scene: T.Scene, material: T.Material) {
    this.charges = new T.InstancedMesh(charge(),material,LIMIT);
    this.charges.castShadow = this.charges.receiveShadow = true;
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
    for (const mesh of [this.charges,this.rings]) {
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.setColorAt(0,this.tint.setRGB(1,1,1));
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
    const {charges,rings} = this;
    charges.count = rings.count = 0;
    // Readable from the overview without growing past the size of a wheel.
    const size = Math.min(2.1,Math.max(1.15,26/view.scale));
    for (const m of b.mines) if (!m.side && !m.blown && view.inView(m.x,m.z) && charges.count < LIMIT) {
      charges.setMatrixAt(charges.count,this.at.makeScale(size,size,size).setPosition(m.x,.16+b.field.height(m.x,m.z),m.z));
      charges.setColorAt(charges.count++,this.tint.setRGB(1,1,1));
      this.mark(m.x,b.field.height(m.x,m.z),m.z,true,0);
    }
    for (const a of b.actors) if (!a.side && a.digs.length)
      for (const [i,p] of a.digs.entries()) if (view.inView(p.x,p.z)) this.mark(p.x,b.field.height(p.x,p.z),p.z,false,i ? 0 : a.digging/MINE_TIME);
    (rings.material as T.ShaderMaterial).uniforms.clock.value = now;
    for (const mesh of [charges,rings]) {
      mesh.visible = !!mesh.count;
      if (mesh.visible) mesh.instanceMatrix.needsUpdate = mesh.instanceColor!.needsUpdate = true;
    }
  }
}
