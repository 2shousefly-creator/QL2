import * as T from 'three';
import { glsl, type Look } from './biomes';
import { fogFragment, fogVertex, type Shared } from './terrain';

// The wound a superweapon leaves: as wide as the blast itself and unlike any
// other mark. A nuclear warhead digs a terraced bowl with a lake of melted
// rock, and burns the land around it in rays, split by glowing cracks. The
// beam from orbit fuses the ground into dark glass in perfect rings, with the
// branching burns of a lightning strike.
const LIMIT = 4, FRESH = 120, GONE = 180, REACH = 1.12, SIDE = 40;

export class Wasteland {
  private marks: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>[] = [];
  private next = 0;
  private last = 0;
  constructor(private scene: T.Object3D, private track: T.Texture, private shared: Shared, private look: Look['wound'], private height: (x: number, z: number) => number) {}

  private mark() {
    const {earth,ash} = this.look;
    const paint = new T.ShaderMaterial({
      transparent:true, depthWrite:false, side:T.DoubleSide, blending:T.CustomBlending, blendSrc:T.OneFactor, blendDst:T.OneMinusSrcAlphaFactor,
      uniforms:{ ...this.shared, track:{ value:this.track }, middle:{ value:new T.Vector3() }, age:{ value:0 }, cold:{ value:0 } },
      vertexShader: fogVertex + `
        void main(){
          mapXZ=position.xz;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
          gl_Position.z-=position.y>.06 ? .006*gl_Position.w : 0.;
        }`,
      fragmentShader: fogFragment + `
        uniform sampler2D track, noise;
        uniform vec3 middle;
        uniform float age, cold;
        vec2 spot(vec2 p){ p=fract(p*vec2(.1031,.1030)+.17); p+=dot(p,p.yx+33.33); return fract((p.xx+p.yx)*p.xy*vec2(7.3,11.9)); }
        // Distance to the nearest seam between cracked plates.
        float seams(vec2 p){
          vec2 cell=floor(p), f=fract(p), nearest=vec2(0.); float best=9., seam=9.;
          for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
            vec2 r=vec2(i,j)+spot(cell+vec2(i,j))-f; float d=dot(r,r);
            if(d<best){ best=d; nearest=r; }
          }
          for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
            vec2 r=vec2(i,j)+spot(cell+vec2(i,j))-f, gap=r-nearest;
            if(dot(gap,gap)>.0001) seam=min(seam,dot((nearest+r)*.5,normalize(gap)));
          }
          return seam;
        }
        // The shape of the ground, in parts of the radius.
        float relief(vec2 p, vec3 wide, vec3 close){
          float r=length(p)+(wide.r-.5)*.07, bump=(close.g-.5)*.05+(close.b-.5)*.028;
          if(cold>.5){
            float ring=sin(r*52.)*.5+.5;
            return -.2*(1.-smoothstep(.05,.24,r))+.05*exp(-pow((r-.27)*20.,2.))+ring*.02*smoothstep(.96,.7,r)*smoothstep(.2,.34,r)+.035*exp(-pow((r-.95)*26.,2.))+bump*.6;
          }
          float bowl=smoothstep(.05,.36,r), steps=floor(bowl*4.+.5*wide.g)/4.;
          return -.34*(1.-mix(bowl,steps,.55))+.12*exp(-pow((r-.4)*13.,2.))+.035*exp(-pow((r-.62)*11.,2.))+bump*(1.2-.5*smoothstep(.5,1.,r));
        }
        float at(vec2 p){
          vec2 q=middle.xy+p*middle.z;
          return relief(p,texture2D(noise,q/13.7+.37).rgb,texture2D(noise,q/3.3+.11).rgb);
        }
        void main(){
          vec2 p=(mapXZ-middle.xy)/middle.z;
          float r=length(p);
          if(r>${REACH}) discard;
          vec3 wide=texture2D(noise,mapXZ/13.7+.37).rgb, close=texture2D(noise,mapXZ/3.3+.11).rgb;
          float angle=atan(p.y,p.x);
          // Rays of soot that reach the rim of the blast and a little beyond.
          vec2 spoke=vec2(cos(angle),sin(angle));
          float rays=texture2D(noise,spoke*.62+vec2(r*.05,.3)).r*.62+texture2D(noise,spoke*1.9+vec2(.5,r*.09)).g*.38;
          float edge=cold>.5 ? .985+(close.r-.5)*.03 : .93+(rays-.5)*.42+(close.r-.5)*.07;
          float inside=1.-smoothstep(edge-(cold>.5 ? .035 : .16),edge,r);
          if(inside<.01) discard;
          float e=.55/middle.z, h=at(p);
          vec2 fall=vec2(at(p+vec2(e,0.))-at(p-vec2(e,0.)),at(p+vec2(0.,e))-at(p-vec2(0.,e)));
          float light=clamp(1.+dot(fall,vec2(.8,-.6))*13.,.22,2.1)*(1.+min(h,0.)*1.5);
          vec3 soil=texture2D(track,mapXZ/6.3).rgb;
          vec3 bare=${glsl(earth)}*(.36+1.3*dot(soil,vec3(.3333)))*(.8+.36*close.r), soot=${glsl(ash)};
          vec3 c; float glow, cover;
          float seam=seams(p*mix(8.5,6.,cold)+(wide.gb-.5)*1.1), split=1.-smoothstep(.0,.05+.03*close.g,seam);
          if(cold>.5){
            // Dark glass, a shade lighter on every ripple, and a pale brim.
            float wave=r+(wide.r-.5)*.07, ripple=sin(wave*52.)*.5+.5;
            vec3 glass=mix(vec3(.01,.018,.03),vec3(.045,.08,.115),wide.g*.6+close.b*.4);
            c=mix(glass,vec3(.2,.27,.32),ripple*ripple*.62*smoothstep(.24,.4,r)*(.45+.8*close.g));
            c=mix(c,vec3(.42,.42,.4)*(.5+close.g),smoothstep(.88,.95,r)*.72);
            c*=1.-split*.8*smoothstep(.2,.34,r);
            // Burns that branch outwards like lightning: few trunks close to
            // the middle, more and finer ones on the way to the brim.
            float drift=(texture2D(noise,spoke*.23+vec2(r*.42,.1)).r-.5)*2.6+(texture2D(noise,spoke*.7+vec2(.3,r*1.3)).g-.5)*.8;
            float a1=angle*1.4324+drift*(.35+r), a2=angle*3.3423+drift*3.1*r+1.7, a3=angle*7.6394+drift*6.*r+.4;
            float w=.010/(r+.05);
            float vein=(1.-smoothstep(0.,w*1.5,abs(fract(a1)-.5)/1.4324*.6))*smoothstep(.2,.3,r)*smoothstep(1.,.72,r);
            vein=max(vein,(1.-smoothstep(0.,w,abs(fract(a2)-.5)/3.3423*.6))*smoothstep(.36,.5,r)*smoothstep(.98,.75,r)*.85);
            vein=max(vein,(1.-smoothstep(0.,w*.7,abs(fract(a3)-.5)/7.6394*.6))*smoothstep(.58,.7,r)*smoothstep(.97,.82,r)*.65);
            float core=1.-smoothstep(.06,.2,r+(wide.b-.5)*.08);
            glow=max(vein,max(core,split*.6*smoothstep(.62,.3,r)));
            c=mix(c,vec3(.6,.72,.8),vein*.42);
            c=mix(c,vec3(.02,.03,.045),core*.7);
            cover=inside*.97;
          } else {
            // Glassy black bowl, grey ash on the rim, bare burnt earth further out.
            float bowl=1.-smoothstep(.34,.46,r+(close.r-.5)*.05), rim=exp(-pow((r-.43+(wide.g-.5)*.05)*12.,2.));
            c=mix(bare*.62,soot*1.5+bare*.1,clamp(.34+(rays-.42)*2.1+smoothstep(.75,.4,r)*.45,0.,.96));
            c=mix(c,vec3(.33,.29,.25)*(.5+close.g*.8),rim*.62);
            c=mix(c,vec3(.024,.022,.021)*(.7+close.b),bowl*.92);
            float lake=1.-smoothstep(.1,.19,r+(wide.b-.5)*.1+(close.g-.5)*.04);
            split*=smoothstep(.86,.42,r+(wide.g-.5)*.3)*smoothstep(.25,.5,wide.b+.12);
            c*=1.-split*.75;
            glow=max(lake*(.62+.5*close.b),split*.9);
            cover=inside*mix(.9,.98,bowl);
          }
          float cool=cold>.5 ? .85*exp(-age*.045) : exp(-age*.034);
          // The melted rock forms a dark skin that breaks up as it cools.
          float skin=smoothstep(.2,.75,close.r*.6+wide.r*.4+cool*.5-.15);
          float heat=glow*cool*mix(skin,1.,smoothstep(.75,1.,cool));
          heat*=.88+.12*sin(age*2.1+wide.g*19.);
          vec3 fire=cold>.5 ? mix(vec3(.01,.12,.62),vec3(.4,.95,1.),smoothstep(.25,.95,heat)) : mix(vec3(.55,.045,.004),vec3(1.,.62,.16),smoothstep(.3,1.,heat));
          float k=1.-smoothstep(${FRESH}.,${GONE}.,age);
          c=veil(c*light+fire*smoothstep(.03,.6,heat)*1.35);
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
          cover*=k;
          gl_FragColor=vec4(gl_FragColor.rgb*cover,cover);
        }`,
    });
    const mesh = new T.Mesh(new T.PlaneGeometry(2,2,SIDE,SIDE).rotateX(-Math.PI/2),paint);
    // Over the soot of smaller rounds, beneath the water and every shadow.
    mesh.renderOrder = -3.4;
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    return mesh;
  }

  add(x: number, z: number, radius: number, cold: boolean, now: number) {
    const mesh = this.marks[this.next] ??= this.mark(), at = mesh.geometry.attributes.position, n = SIDE+1, {uniforms} = mesh.material;
    this.next = (this.next+1)%LIMIT;
    for (let i=0;i<at.count;i++) {
      const u = x+((i%n)/SIDE*2-1)*REACH*radius, v = z+(Math.floor(i/n)/SIDE*2-1)*REACH*radius;
      at.setXYZ(i,u,this.height(u,v)+.035,v);
    }
    at.needsUpdate = true;
    uniforms.middle.value.set(x,z,radius);
    uniforms.cold.value = Number(cold);
    mesh.userData.start = now;
  }

  // The place smoulders for the better part of a minute.
  update(now: number, smoke: (x: number, z: number, cold: boolean) => void) {
    const puff = now-this.last > .16 || now < this.last;
    if (puff) this.last = now;
    for (const mesh of this.marks) {
      const age = now-mesh.userData.start, {middle,cold} = mesh.material.uniforms;
      if (puff && age > 5 && age < 55 && Math.random() < 1-age/60) {
        const a = Math.random()*6.283, d = middle.value.z*.75*Math.sqrt(Math.random());
        smoke(middle.value.x+Math.cos(a)*d,middle.value.y+Math.sin(a)*d,!!cold.value);
      }
      mesh.visible = age >= 0 && age < GONE;
      mesh.material.uniforms.age.value = age;
    }
  }
}
