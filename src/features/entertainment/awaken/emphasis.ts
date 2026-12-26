import * as T from 'three';
import { clamp, type Faction, type Side } from './arsenal';
import type { View } from './view';

type Army = Faction | 'guard';
export const armyOf = (side: Side, faction: Faction): Army => side === 2 ? 'guard' : faction;
// Light along the edge of a silhouette.
const RIM: Record<Army, [number, number, number]> = { kc:[1,.66,.42], ld:[.5,.78,1], guard:[1,.84,.42] };
// Close up the models speak for themselves, so the soft shadow is skipped.
const NEAR = .15;

// Lifts troops off the ground as the camera pulls back: brighter paint with
// a lit edge and a soft shadow.
export class Emphasis {
  // 0 close to the ground, 1 in the overview.
  private far = { value:0 };
  private pools: T.InstancedMesh;
  private spot = new T.Matrix4();

  // `lift` says how badly the paint needs help against this climate's soil.
  constructor(scene: T.Scene, private lift: number) {
    const paint = new T.ShaderMaterial({
      transparent:true, depthWrite:false, uniforms:{ far:this.far },
      vertexShader: `
        varying vec2 at;
        void main(){
          at=position.xz;
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
        }`,
      fragmentShader: `
        uniform float far;
        varying vec2 at;
        void main(){
          float alpha=(1.-smoothstep(.15,1.,length(at)))*.42*far;
          if(alpha<.01) discard;
          gl_FragColor=vec4(.02,.024,.03,alpha);
        }`,
    });
    const pools = this.pools = new T.InstancedMesh(new T.PlaneGeometry(2,2).rotateX(-Math.PI/2),paint,320);
    pools.instanceMatrix.setUsage(T.DynamicDrawUsage);
    pools.frustumCulled = false;
    pools.count = 0;
    // Over the shadows and under the leaves.
    pools.renderOrder = -1.5;
    scene.add(pools);
  }

  // Dark paint gains the most, so white panels keep their detail.
  brighten(material: T.MeshStandardMaterial, army: Army) {
    const paint = material.onBeforeCompile, key = material.customProgramCacheKey();
    const lift = this.lift, {far} = this;
    material.onBeforeCompile = (shader,renderer) => {
      paint.call(material,shader,renderer);
      Object.assign(shader.uniforms,{ far, lift:{ value:lift }, rim:{ value:new T.Vector3(...RIM[army]) } });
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
    this.pools.count = 0;
  }

  mark(x: number, z: number, radius: number, ground: number) {
    const {pools} = this;
    if (this.far.value < NEAR || pools.count >= pools.instanceMatrix.count) return;
    pools.setMatrixAt(pools.count++,this.spot.makeScale(radius,1,radius).setPosition(x,.158+ground,z));
  }

  // Call once every unit of the frame has been placed.
  finish() {
    const {pools} = this;
    pools.visible = !!pools.count;
    if (pools.visible) pools.instanceMatrix.needsUpdate = true;
  }
}
