import * as T from 'three';
import { clamp, type Faction, type Side } from './arsenal';
import type { Actor } from './battle';
import type { View } from './view';

type Army = Faction | 'guard';
export const armyOf = (side: Side, faction: Faction): Army => side === 2 ? 'guard' : faction;
// Light along the edge of a silhouette and the ring at its feet.
const COLOURS: Record<Army, { rim: number[]; ring: number[] }> = {
  kc: { rim:[1,.66,.42], ring:[1,.42,.3] },
  ld: { rim:[.5,.78,1], ring:[.36,.76,1] },
  guard: { rim:[1,.84,.42], ring:[1,.8,.32] },
};
const vector = (c: number[]) => new T.Vector3(...c as [number, number, number]);
// Close up the models speak for themselves, so the rings are skipped.
const NEAR = .15;

// Lifts troops off the ground as the camera pulls back: brighter paint with
// a lit edge, a soft shadow and a ring in the colour of the army.
export class Emphasis {
  // 0 close to the ground, 1 in the overview.
  private far = { value:0 };
  private rings: T.InstancedMesh;
  private spot = new T.Matrix4();
  private tint = new T.Color();

  // `lift` says how badly the paint needs help against this climate's soil.
  constructor(scene: T.Scene, private lift: number) {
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
          float pool=1.-smoothstep(.3,1.,d);
          float alpha=max(pool*.42,ring*.72)*far;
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
    const {rings} = this;
    rings.visible = !!rings.count;
    if (rings.visible) {
      rings.instanceMatrix.needsUpdate = true;
      rings.instanceColor!.needsUpdate = true;
    }
  }
}
