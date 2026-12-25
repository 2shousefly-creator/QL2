import * as T from 'three';
import { clamp, type Faction, type Side } from './arsenal';
import type { Actor } from './battle';
import type { View } from './view';

type Army = Faction | 'guard';
export const armyOf = (side: Side, faction: Faction): Army => side === 2 ? 'guard' : faction;
// Ink round a silhouette, light along its edge and the ring at its feet.
const COLOURS: Record<Army, { ink: number[]; rim: number[]; ring: number[] }> = {
  kc: { ink:[.1,.03,.015], rim:[1,.66,.42], ring:[1,.42,.3] },
  ld: { ink:[.015,.045,.1], rim:[.5,.78,1], ring:[.36,.76,1] },
  guard: { ink:[.095,.065,.01], rim:[1,.84,.42], ring:[1,.8,.32] },
};
const vector = (c: number[]) => new T.Vector3(...c as [number, number, number]);
// Close up the models speak for themselves, so the extra passes are skipped.
const NEAR = .15;

// Panels keep hard edges, which would tear the outline open at every corner.
// Give all vertices in one place the same direction.
function shell(source: T.BufferGeometry) {
  const at = source.getAttribute('position'), facing = source.getAttribute('normal'), n = at.count;
  const first = new Map<number, number>(), twin = new Uint16Array(n), out = new Float32Array(n*3);
  const grid = (v: number) => Math.round(v*400)+8192;
  for (let i=0;i<n;i++) {
    const key = (grid(at.getX(i))*16384+grid(at.getY(i)))*16384+grid(at.getZ(i));
    let k = first.get(key);
    if (k == null) first.set(key,k=i);
    twin[i] = k;
    out[k*3] += facing.getX(i); out[k*3+1] += facing.getY(i); out[k*3+2] += facing.getZ(i);
  }
  for (let i=0;i<n;i++) if (twin[i] !== i) out.copyWithin(i*3,twin[i]*3,twin[i]*3+3);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position',at);
  geo.setAttribute('normal',new T.BufferAttribute(out,3));
  geo.setIndex(source.index);
  return geo;
}

// Lifts troops off the ground as the camera pulls back: brighter paint with
// a lit edge, a dark outline and a ring in the colour of the army.
export class Emphasis {
  // 0 close to the ground, 1 in the overview.
  private far = { value:0 };
  private width = { value:new T.Vector2() };
  private inks = new Map<Army, T.ShaderMaterial>();
  private outlines: { mesh: T.InstancedMesh; source: T.InstancedMesh }[] = [];
  private rings: T.InstancedMesh;
  private spot = new T.Matrix4();
  private tint = new T.Color();

  // `lift` says how badly the paint needs help against this climate's soil.
  constructor(private scene: T.Scene, private lift: number) {
    const paint = new T.ShaderMaterial({
      transparent:true, depthWrite:false, uniforms:{ far:this.far },
      vertexShader: `
        varying vec2 at;
        varying vec3 tint;
        void main(){
          at=position.xz;
          tint=instanceColor;
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
        }`,
      fragmentShader: `
        uniform float far;
        varying vec2 at;
        varying vec3 tint;
        void main(){
          float d=length(at), px=fwidth(d);
          float ring=1.-smoothstep(px*.4,px*1.4,abs(d-.84)-.03);
          float edge=1.-smoothstep(px*.8,px*2.4,abs(d-.84)-.03);
          float pool=1.-smoothstep(.5,.96,d);
          float alpha=max(max(pool*.4,edge*.38),ring*.72)*far;
          if(alpha<.01) discard;
          gl_FragColor=vec4(mix(vec3(.02,.024,.03),tint,ring),alpha);
        }`,
    });
    const rings = this.rings = new T.InstancedMesh(new T.PlaneGeometry(2,2).rotateX(-Math.PI/2),paint,320);
    rings.instanceMatrix.setUsage(T.DynamicDrawUsage);
    rings.setColorAt(0,this.tint);
    rings.instanceColor!.setUsage(T.DynamicDrawUsage);
    rings.frustumCulled = false;
    rings.count = 0;
    // Over the shadows and under the leaves.
    rings.renderOrder = -1.5;
    scene.add(rings);
  }

  private ink(army: Army) {
    let ink = this.inks.get(army);
    if (!ink) {
      ink = new T.ShaderMaterial({
        side:T.BackSide, uniforms:{ width:this.width, tone:{ value:vector(COLOURS[army].ink) } },
        vertexShader: `
          uniform vec2 width;
          void main(){
            mat4 view=modelViewMatrix*instanceMatrix;
            vec2 away=(mat3(view)*normal).xy;
            gl_Position=projectionMatrix*view*vec4(position,1.);
            gl_Position.xy+=away/max(length(away),.0001)*width;
            gl_Position.z+=.0012;
          }`,
        fragmentShader: 'uniform vec3 tone;\nvoid main(){ gl_FragColor=vec4(tone,1.); }',
      });
      this.inks.set(army,ink);
    }
    return ink;
  }

  // The outline follows the instances of the mesh it surrounds.
  outline(source: T.InstancedMesh, army: Army) {
    const mesh = new T.InstancedMesh(shell(source.geometry),this.ink(army),1);
    mesh.instanceMatrix = source.instanceMatrix;
    mesh.frustumCulled = false;
    mesh.count = 0;
    mesh.visible = false;
    this.scene.add(mesh);
    this.outlines.push({mesh,source});
  }

  // Dark paint gains the most, so white panels keep their detail.
  brighten(material: T.MeshStandardMaterial, army: Army) {
    const paint = material.onBeforeCompile, key = material.customProgramCacheKey();
    const lift = this.lift, {far} = this;
    material.onBeforeCompile = (shader,renderer) => {
      paint.call(material,shader,renderer);
      Object.assign(shader.uniforms,{ far, lift:{ value:lift }, rim:{ value:vector(COLOURS[army].rim) } });
      shader.fragmentShader = 'uniform float far, lift;\nuniform vec3 rim;\n' + shader.fragmentShader
        .replace('#include <color_fragment>',`#include <color_fragment>
          float bold=.3+.7*far;
          float tone=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
          vec3 rich=max(vec3(0.),mix(vec3(tone),diffuseColor.rgb,1.+.35*bold));
          diffuseColor.rgb=rich*(1.+lift*bold)/(1.+lift*bold*min(rich,vec3(1.)));`)
        .replace('#include <opaque_fragment>',`
          float edge=1.-abs(normal.z);
          outgoingLight+=diffuseColor.rgb*(.05+.1*lift)*bold+rim*edge*edge*edge*(.12+.3*lift)*bold;
          #include <opaque_fragment>`);
    };
    material.customProgramCacheKey = () => key + '-troop';
  }

  begin(view: View) {
    this.far.value = clamp((46-view.scale)/24,0,1);
    const width = .15+1.25*this.far.value;
    this.width.value.set(2*width/view.width,2*width/view.height);
    this.rings.count = 0;
  }

  mark(a: Actor, x: number, z: number, radius: number) {
    const {rings} = this;
    if (this.far.value < NEAR || rings.count >= rings.instanceMatrix.count) return;
    const [r,g,b] = COLOURS[armyOf(a.side,a.faction)].ring;
    rings.setColorAt(rings.count,this.tint.setRGB(r,g,b));
    rings.setMatrixAt(rings.count++,this.spot.makeScale(radius,1,radius).setPosition(x,.158,z));
  }

  // Call once every unit of the frame has been placed.
  finish() {
    const {rings} = this, shown = this.far.value >= NEAR;
    for (const {mesh,source} of this.outlines) {
      mesh.count = source.count;
      mesh.visible = shown && !!source.count;
    }
    rings.visible = !!rings.count;
    if (rings.visible) {
      rings.instanceMatrix.needsUpdate = true;
      rings.instanceColor!.needsUpdate = true;
    }
  }
}
