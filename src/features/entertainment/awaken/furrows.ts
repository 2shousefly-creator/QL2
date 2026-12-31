import * as T from 'three';
import { clamp } from './arsenal';
import { glsl, type Look } from './biomes';
import type { Biome } from './fields';
import { ARRIVAL, SPREAD, SWEEP } from './gale';
import { fogFragment, fogVertex, type Shared } from './terrain';
import { ring } from './wasteland';

// What the shock wave of a superweapon does to the ground it has passed over.
// It ploughs furrows that all point away from the blast: close by, hardly any
// turf is left, and further out only streaks are torn out of it. On snow the
// heat bares wet earth, in patches that grow for a while.
//
// Like the wound itself it is worked out once, square by square, while the
// warhead is on its way. The picture holds, in this order: the light on the
// furrows, how much soil lies open, where snow goes first, and soot.
const LIMIT = 3, FRESH = 120, GONE = 180, SIDE = 44, PARTS = 6, REACH = SPREAD;

interface Apron {
  mesh: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>;
  sheet: T.WebGLRenderTarget;
  x: number; z: number; radius: number;
  asked: number; start: number; done: number;
}

export class Furrows {
  private list: Apron[] = [];
  private stage = new T.Scene();
  private lens = new T.Camera();
  private brush: T.ShaderMaterial;
  private readonly size = window.matchMedia('(pointer: coarse)').matches ? 1024 : 1536;
  constructor(private scene: T.Object3D, private track: T.Texture, private shared: Shared, private wound: Look['wound'], private biome: Biome,
    private height: (x: number, z: number) => number) {
    this.brush = new T.ShaderMaterial({
      depthTest:false, depthWrite:false, blending:T.NoBlending,
      uniforms:{ noise:shared.noise, middle:{ value:new T.Vector3() } },
      vertexShader:`varying vec2 p; void main(){ p=vec2(position.x,-position.y)*${REACH.toFixed(2)}; gl_Position=vec4(position.xy,0.,1.); }`,
      fragmentShader:`
        varying vec2 p;
        uniform sampler2D noise;
        uniform vec3 middle;
        // Gouges along the way of the wind. They start and end anywhere, no two
        // are of one width, and clods lie between them.
        float plough(vec2 q){
          float r=length(q)+.0001;
          vec2 at=middle.xy+q*middle.z;
          vec3 bend=texture2D(noise,at/37.).rgb-.5, lump=texture2D(noise,at/6.1+.27).rgb;
          vec2 way=q/r+bend.xy*.16;
          float a=texture2D(noise,way*1.7+vec2(r*.42,.3)+bend.zz*.1).r, b=texture2D(noise,way*5.3+vec2(.6,r*1.1)).g, c=texture2D(noise,way*13.+vec2(r*2.3,.1)).b;
          return a*.36+b*.27+c*.15+lump.g*.14+lump.b*.08;
        }
        void main(){
          float r=length(p);
          gl_FragColor=vec4(.5,0.,0.,0.);
          if(r>${REACH.toFixed(2)} || r<.7) return;
          vec2 at=middle.xy+p*middle.z;
          vec3 wide=texture2D(noise,at/23.3+.13).rgb, close=texture2D(noise,at/4.1+.41).rgb;
          float h=plough(p), e=.17/middle.z;
          vec2 fall=vec2(plough(p+vec2(e,0.))-plough(p-vec2(e,0.)),plough(p+vec2(0.,e))-plough(p-vec2(0.,e)));
          float light=clamp(.5+dot(fall,vec2(.8,-.6))*3.4+(h-.5)*1.3,0.,1.);
          // How hard the wind still was when it got here.
          float force=clamp((${REACH.toFixed(2)}-r)/${(REACH-1).toFixed(2)},0.,1.);
          float bite=(h-.5)*2.6+(wide.r-.5)*1.7+(close.g-.5)*.5;
          float torn=clamp(.5+bite*.5+(pow(force,.9)*1.02-.62),0.,1.)*smoothstep(0.,.12,force);
          float melt=clamp(wide.g*.55+close.r*.25+h*.35-.08,0.,1.);
          float soot=smoothstep(1.9,.95,r+(h-.5)*1.6)*.85;
          gl_FragColor=vec4(light,torn,melt,soot);
        }`,
    });
    const all = new T.Mesh(new T.PlaneGeometry(2,2),this.brush);
    all.frustumCulled = false;
    this.stage.add(all);
  }

  private apron(): Apron {
    const sheet = new T.WebGLRenderTarget(this.size,this.size,{ depthBuffer:false }), {earth,ash} = this.wound, snow = this.biome === 'snow';
    const paint = new T.ShaderMaterial({
      defines:snow ? { SNOW:'' } : {},
      transparent:true, depthWrite:false, side:T.DoubleSide, blending:T.CustomBlending, blendSrc:T.OneFactor, blendDst:T.OneMinusSrcAlphaFactor,
      uniforms:{ ...this.shared, sheet:{ value:sheet.texture }, soil:{ value:this.track }, middle:{ value:new T.Vector3() }, age:{ value:0 }, fade:{ value:0 } },
      vertexShader: fogVertex + `
        void main(){
          mapXZ=position.xz;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
          gl_Position.z-=position.y>.06 ? .005*gl_Position.w : 0.;
        }`,
      fragmentShader: fogFragment + `
        uniform sampler2D sheet, soil, noise;
        uniform vec3 middle;
        uniform float age, fade;
        ${ARRIVAL}
        void main(){
          vec2 off=(mapXZ-middle.xy)/middle.z;
          float r=length(off);
          if(r>${REACH.toFixed(2)} || r<.8) discard;
          // The front has long passed everywhere.
          float since=age>${(SWEEP+.5).toFixed(1)} ? age-1.5 : age-arrival(r);
          if(since<0.) discard;
          vec4 a=texture2D(sheet,off/${(REACH*2).toFixed(3)}*vec2(1.,-1.)+.5);
          // Sharp clods come from close by, however large the picture is.
          float grit=texture2D(noise,mapXZ/1.7+.31).g-.5;
          float open=smoothstep(.42,.6,a.g+grit*.34)*min(1.,since*6.);
          #ifndef SNOW
            if(open<.01) discard;
          #endif
          float light=.42+1.25*a.r+grit*.5;
          vec3 dirt=texture2D(soil,mapXZ/5.1).rgb;
          vec3 c=${glsl(earth)}*(.42+1.35*dot(dirt,vec3(.3333)))*light;
          #ifdef SNOW
            // Snow holds out longest where it lay deepest. Around the bare
            // patches it turns to grey slush.
            float warm=(1.-smoothstep(.9,${REACH.toFixed(2)},r))*1.02*(1.-exp(-since*.5));
            float bare=smoothstep(-.02,.05,warm-a.b+grit*.16), slush=smoothstep(-.16,.02,warm-a.b+grit*.2);
            c*=mix(1.,.62,bare);
            c=mix(vec3(.5,.55,.62)*(.5+.6*a.r),c,max(open,bare));
            // Meltwater stands in the hollows and mirrors the sky.
            float pool=bare*smoothstep(.44,.3,a.r+grit*.12)*smoothstep(.4,.7,a.b+.3);
            c=mix(c,vec3(.2,.26,.33),pool*.62);
            open=max(open,max(bare,slush*.8));
          #endif
          c=mix(c,${glsl(ash)}*(1.+a.r*2.),a.a*.62);
          float cover=open*fade*.94;
          if(cover<.01) discard;
          gl_FragColor=vec4(veil(c),1.);
          #include <colorspace_fragment>
          gl_FragColor=vec4(gl_FragColor.rgb*cover,cover);
        }`,
    });
    const mesh = new T.Mesh(ring(SIDE,.8,REACH),paint);
    // Beneath the wound itself, the soot of later rounds and the water.
    mesh.renderOrder = -3.6;
    mesh.frustumCulled = mesh.visible = false;
    this.scene.add(mesh);
    return { mesh, sheet, x:NaN, z:NaN, radius:0, asked:0, start:Infinity, done:0 };
  }

  private at(x: number, z: number, radius: number, now: number) {
    let one = this.list.find(m => m.x === x && m.z === z && m.radius === radius && (m.start === Infinity || now < m.start+1));
    if (one) { one.asked = now; return one; }
    one = this.list.find(m => isNaN(m.x) || now > (m.start < Infinity ? m.start+GONE : m.asked+2));
    if (!one && this.list.length < LIMIT) this.list.push(one = this.apron());
    one ??= this.list.reduce((a,b) => b.start < a.start ? b : a);
    one.mesh.visible = false;
    return Object.assign(one,{ x, z, radius, asked:now, start:Infinity, done:0 });
  }

  // Somewhere a warhead is about to come down.
  await(x: number, z: number, radius: number, now: number) { this.at(x,z,radius,now); }

  add(x: number, z: number, radius: number, now: number) {
    const one = this.at(x,z,radius,now), at = one.mesh.geometry.attributes.position, n = SIDE+1;
    for (let i=0;i<at.count;i++) {
      const u = x+((i%n)/SIDE*2-1)*REACH*radius, v = z+(Math.floor(i/n)/SIDE*2-1)*REACH*radius;
      at.setXYZ(i,u,this.height(u,v)+.03,v);
    }
    at.needsUpdate = true;
    one.mesh.material.uniforms.middle.value.set(x,z,radius);
    one.start = now;
  }

  // One square of whatever is being worked on, three when it is late.
  paint(renderer: T.WebGLRenderer) {
    const one = this.list.find(m => m.done < PARTS*PARTS && !isNaN(m.x) && m.start < Infinity) ?? this.list.find(m => m.done < PARTS*PARTS && !isNaN(m.x));
    if (!one) return;
    const {sheet} = one, step = Math.ceil(this.size/PARTS), clear = renderer.autoClear;
    this.brush.uniforms.middle.value.set(one.x,one.z,one.radius);
    renderer.autoClear = false;
    sheet.scissorTest = true;
    for (let i=0;i<(one.start < Infinity ? 3 : 1) && one.done < PARTS*PARTS;i++) {
      sheet.scissor.set(one.done%PARTS*step,Math.floor(one.done/PARTS)*step,step,step);
      one.done++;
      renderer.setRenderTarget(sheet);
      renderer.render(this.stage,this.lens);
    }
    renderer.setRenderTarget(null);
    renderer.autoClear = clear;
  }

  // While a mission loads, everything is built and drawn once.
  warm(renderer: T.WebGLRenderer) {
    const one = this.apron();
    this.list.push(one);
    Object.assign(one,{ x:0, z:0, radius:1 });
    this.paint(renderer);
    one.x = NaN;
    one.done = 0;
    one.mesh.visible = true;
  }

  update(now: number) {
    for (const {mesh,start,done} of this.list) {
      const age = now-start, {uniforms} = mesh.material;
      mesh.visible = age >= 0 && age < GONE && done === PARTS*PARTS;
      if (!mesh.visible) continue;
      const k = clamp((age-FRESH)/(GONE-FRESH),0,1);
      uniforms.age.value = age;
      uniforms.fade.value = 1-k*k*(3-2*k);
    }
  }

  dispose() { for (const {sheet} of this.list) sheet.dispose(); this.brush.dispose(); }
}
