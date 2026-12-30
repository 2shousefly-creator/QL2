import * as T from 'three';
import { COMMON, PULSE } from './forcefield';
import { COS, SIN } from './view';
import { POSED, POSE_HEAD, troupe, type Troupe } from './rig';

// Light that clings to the hull of a unit: a cool sheen on everybody the shield
// of a C4ISR covers, violet currents on whoever the jammer has switched off.
// The model is simply drawn a second time with the light instead of its paint,
// so it follows every plate, barrel and arm.
export type Coat = {
  ward: number; shock: number; hit: number; at: number;
  // The middle and radius of the shield it stands in.
  x: number; z: number; far: number;
};

export class Sheaths {
  private clock = { value:0 };
  private copies = new Map<T.InstancedMesh, Troupe & { home: T.InstancedBufferAttribute }>();
  private power = new T.Color();
  private paint: T.ShaderMaterial;

  constructor(private scene: T.Object3D, bones: { value: T.Texture }) {
    this.paint = new T.ShaderMaterial({
      transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-4,
      blending:T.CustomBlending, blendSrc:T.OneFactor, blendDst:T.OneMinusSrcAlphaFactor,
      uniforms:{ bones, clock:this.clock },
      vertexShader:POSE_HEAD+`
        attribute vec4 home;
        varying vec3 spot,facet,place,power;
        varying vec4 post;
        void main(){
          assume();
          vec4 q=${POSED};
          spot=q.xyz;
          facet=mat3(instanceMatrix)*(mat3(pose)*normal);
          place=(instanceMatrix*q).xyz;
          power=instanceColor;
          post=home;
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*q;
        }`,
      fragmentShader:`
        uniform float clock;
        varying vec3 spot,facet,place,power;
        varying vec4 post;
        ${COMMON}
        ${PULSE}
        float cloud(vec3 p){ float i=floor(p.y),f=p.y-i; return mix(grain(p.xz+i*17.3),grain(p.xz+(i+1.)*17.3),f*f*(3.-2.*f)); }
        void main(){
          vec3 n=normalize(facet);
          float edge=1.-clamp(abs(dot(n,vec3(0.,${SIN.toFixed(4)},${COS.toFixed(4)}))),0.,1.),rim=edge*edge*(.35+.65*edge);
          vec3 c=vec3(0.);
          float cover=0.;
          if(power.x>0.) {
            // The ring of light that leaves the post washes over the hull.
            float gone=(pulseAt(clock)-length(place.xz-post.xy)/max(1.,post.z))*post.z,wash=gone>0.?exp(-gone*1.5):exp(gone*5.);
            vec2 flat2=abs(n.y)>.6?spot.xz:abs(n.x)>abs(n.z)?spot.zy:spot.xy;
            vec3 cell=comb(flat2/.2);
            float mesh=1.-smoothstep(.04,.1+fwidth(flat2.x)*4.,cell.x),flare=power.z;
            float light=.05+.95*rim+wash*(.12+.5*edge)+flare*(.12+.6*rim+.3*mesh);
            c+=mix(vec3(.2,.56,1.),vec3(.88,.97,1.),clamp(rim*.8+wash*.35+flare*.5,0.,1.))*light*power.x;
            cover+=light*.4*power.x;
          }
          if(power.y>0.) {
            // Dead metal under a violet sheen, with thin currents creeping
            // over it. Whoever is only weakened keeps no more than the sheen.
            float full=smoothstep(.45,.9,power.y),t=clock*2.6+post.w,beat=floor(t),f=t-beat;
            float a=cloud(spot*.85+vec3(beat*3.7,beat*1.9,-beat*2.3)),b=cloud(spot*.85+vec3((beat+1.)*3.7,(beat+1.)*1.9,-(beat+1.)*2.3)),v=mix(a,b,f)+.1*(cloud(spot*6.)-.5);
            float ridge=1.-abs(2.*v-1.),vein=smoothstep(.955,.99,ridge),glow=smoothstep(.55,1.,ridge);
            float light=power.y*(.1+.95*rim)+full*(vein*.6+glow*glow*.24);
            c+=mix(vec3(.46,.24,1.),vec3(.95,.92,1.),clamp(vein*full+rim*.3,0.,1.))*light;
            cover+=light*.35+full*.3;
          }
          gl_FragColor=vec4(c,min(.75,cover));
        }`,
    });
  }

  begin(now: number) {
    this.clock.value = now%600;
    for (const { mesh } of this.copies.values()) { mesh.visible = false; mesh.count = 0; }
  }
  add(source: T.InstancedMesh, matrix: T.Matrix4, base: number, coat: Coat, seed: number) {
    let copy = this.copies.get(source);
    if (!copy) {
      const made = troupe(source.geometry,this.paint,source.instanceMatrix.count);
      const home = new T.InstancedBufferAttribute(new Float32Array(source.instanceMatrix.count*4),4).setUsage(T.DynamicDrawUsage);
      made.mesh.geometry.setAttribute('home',home);
      made.mesh.renderOrder = 1.6;
      this.scene.add(made.mesh);
      this.copies.set(source,copy = { ...made, home });
    }
    const { mesh, address, home } = copy, i = mesh.count++;
    mesh.visible = true;
    address.setX(i,base);
    home.setXYZW(i,coat.x,coat.z,coat.far,seed);
    mesh.setColorAt(i,this.power.setRGB(coat.ward,coat.shock,coat.hit));
    mesh.setMatrixAt(i,matrix);
  }
  // Everything added since `begin` goes to the graphics card.
  finish() {
    for (const { mesh, address, home } of this.copies.values()) if (mesh.count) for (const [attr,size] of [[mesh.instanceMatrix,16],[mesh.instanceColor!,3],[address,1],[home,4]] as const) {
      attr.clearUpdateRanges();
      attr.addUpdateRange(0,mesh.count*size);
      attr.needsUpdate = true;
    }
  }
}
