import * as T from 'three';
import { clamp, type Point } from './arsenal';
import { COS, SIN, type View } from './view';

// What a superweapon leaves of the sky. A flash that blinds, a wall of air
// that races outwards, and a fire as large as the base it fell on that rolls
// up into a cloud and darkens the whole battlefield. The blast of an orbital
// strike burns blue, stays on the ground and tears itself apart.
const LIFE = 13, LIMIT = 3;
type Blast = Point & { y: number; R: number; cold: boolean; start: number };

// The cloud is a real volume that light and smoke travel through. It is worked
// out on a small picture of its own, which is stretched over the screen, so a
// phone has no trouble with it.
const STEPS = 46, GRAIN = .5;
const volumeShader = {
  vertexShader: `
    varying vec2 at; uniform vec2 centre, span;
    void main(){ at=position.xy*.5*span-centre; gl_Position=vec4(position.xy,0.,1.); }`,
  // Lengths are in radii of the blast. The eye looks down at a fixed angle.
  fragmentShader: `
    precision highp float;
    uniform sampler2D grain;
    uniform float t, cold, heat, fade, climb, big, fat, roll, stem, skirt, thin;
    varying vec2 at;
    const vec3 UP=vec3(0.,${COS.toFixed(4)},${(-SIN).toFixed(4)}), AWAY=vec3(0.,${(-SIN).toFixed(4)},${(-COS).toFixed(4)});
    const vec3 SUN=vec3(-.46,.66,.6);
    float noise(vec3 x){
      vec3 p=floor(x), f=fract(x); f=f*f*(3.-2.*f);
      vec2 uv=(p.xy+vec2(37.,17.)*p.z)+f.xy;
      vec2 rg=texture2D(grain,(uv+.5)/256.).yx;
      return mix(rg.x,rg.y,f.z);
    }
    // How deep inside the cloud a place is, and what the smoke there looks like.
    float shape(vec3 p, out vec3 q, out float warm){
      float r=length(p.xz), d; warm=1.;
      vec2 c=vec2(r-big,p.y-climb);
      float away=length(c), a=roll*smoothstep(big+.02,0.,away);
      float cs=cos(a), sn=sin(a);
      vec2 w=vec2(c.x*cs+c.y*sn,c.y*cs-c.x*sn);
      vec2 dir=p.xz/max(r,1e-3);
      q=vec3(dir.x*(big+w.x),climb*.35+w.y,dir.y*(big+w.x));
      // The cap, full above and hollow below.
      float y=p.y-climb;
      d=length(vec2(max(r-big,0.),y*(y<0. ? 1.45-.3*smoothstep(big,0.,r) : .92)))-fat;
      if(cold<.5){
        float body=stem*(.78+1.1*exp(-p.y*5.)+.9*smoothstep(climb*.45,climb,p.y));
        float s=max(r-body,p.y-climb);
        float k=clamp(.5+.5*(s-d)/.16,0.,1.);
        q=mix(vec3(p.x*1.25,p.y-t*.34,p.z*1.25),q,k);
        d=mix(s,d,k)-.16*k*(1.-k);
        // The surge that runs along the ground.
        float g=length(vec2(max(abs(r-skirt)-.12,0.),p.y*1.7))-thin;
        float w2=smoothstep(-.06,.06,d-g);
        q=mix(q,vec3(p.x-dir.x*skirt*.3,p.y+t*.1,p.z-dir.y*skirt*.3)*1.15,w2);
        warm=mix(1.,max(0.,1.15-t*.95),w2);
        d=min(d,g);
      }
      return d;
    }
    float puff(vec3 x){ return abs(noise(x)*2.-1.); }
    float smoke(vec3 p, out float d, out float n, out float warm){
      vec3 q; d=shape(p,q,warm);
      if(d>.2){ n=.5; return 0.; }
      // Folds like a cauliflower: round heads with narrow clefts between them.
      n=noise(q*3.1+11.)*.34+puff(q*5.4+3.)*.34+puff(q*11.7+t*.25)*.2+puff(q*24.+5.)*.12;
      return clamp((-d+(n-.42)*.4)*8.,0.,1.);
    }
    vec3 fire(float k){
      vec3 c=mix(vec3(.2,.014,.0),vec3(1.,.16,.01),smoothstep(.0,.42,k));
      c=mix(c,vec3(1.35,.58,.09),smoothstep(.34,.7,k));
      return mix(c,vec3(1.7,1.36,.82),smoothstep(.62,1.1,k));
    }
    vec3 plasma(float k){
      vec3 c=mix(vec3(.01,.03,.24),vec3(.03,.3,1.2),smoothstep(0.,.42,k));
      c=mix(c,vec3(.25,.95,1.4),smoothstep(.36,.74,k));
      return mix(c,vec3(1.35,1.5,1.6),smoothstep(.66,1.1,k));
    }
    void main(){
      float top=climb+fat+.12;
      vec3 foot=vec3(at.x,0.,0.)+UP*at.y;
      // From the ceiling of the cloud down to the ground.
      float from=(foot.y-top)/${SIN.toFixed(4)}, to=foot.y/${SIN.toFixed(4)};
      float leap=(to-from)/float(${STEPS});
      float s=from+leap*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+floor(t*60.)*.618034);
      vec3 sum=vec3(0.); float left=1.;
      for(int i=0;i<${STEPS+14};i++){
        if(s>to||left<.02) break;
        vec3 p=foot+AWAY*s;
        float d,n,warm, m=smoke(p,d,n,warm);
        m*=smoothstep(-.01,.09,p.y);
        if(m<.005){ s+=max(leap*.8,(d-.16)*.85); continue; }
        // Ragged at the end, thin where it was thin before.
        float dens=m*clamp((fade*1.5-.5+n*1.1)*1.4-.35,0.,1.)*smoothstep(0.,.3,fade);
        float dd,nn,ww, shade=smoke(p+SUN*.075,dd,nn,ww);
        float sun=exp(-shade*1.5-max(0.,-dd)*5.);
        float deep=clamp(-d*3.4,0.,1.), cleft=1.-smoothstep(.2,.5,n);
        // Light from the fire below falls on the underside of the cap.
        float under=smoothstep(climb+.05,climb-fat,p.y)*exp(-length(p.xz)*1.7);
        float k=heat*warm*(.3+cleft*.72+deep*.42+under*.6)-(1.-deep)*.2-n*.42;
        vec3 ash=mix(vec3(.034,.024,.021),mix(vec3(.6,.45,.34),vec3(.36,.47,.63),cold),sun*smoothstep(.12,.74,n));
        ash+=(cold>.5 ? vec3(.02,.12,.32) : vec3(.4,.1,.015))*heat*warm*(.16+under*1.5);
        vec3 glow=cold>.5 ? plasma(k) : fire(k);
        vec3 col=mix(ash,glow,smoothstep(.02,.4,k));
        float a=1.-exp(-dens*leap*21.);
        sum+=col*a*left; left*=1.-a;
        s+=leap;
      }
      gl_FragColor=vec4(sum,1.-left);
    }`,
};
const composite = {
  vertexShader: `varying vec2 at; void main(){ at=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D map; uniform vec2 texel; varying vec2 at;
    void main(){
      vec2 a=texel*.75, b=texel*vec2(.75,-.75);
      gl_FragColor=(texture2D(map,at+a)+texture2D(map,at-a)+texture2D(map,at+b)+texture2D(map,at-b))*.25;
    }`,
};
// Two neighbouring layers of the same noise in the two channels, so that one
// look at the picture gives a value between eight corners.
function grain() {
  const N = 256, a = new Uint8Array(N*N), data = new Uint8Array(N*N*4);
  let h = 90127;
  for (let i=0;i<a.length;i++) { h = Math.imul(h^h>>>15,0x2c1b3c6d)+0x6d2b79f5|0; a[i] = (h^h>>>13)&255; }
  for (let y=0;y<N;y++) for (let x=0;x<N;x++) {
    data[(y*N+x)*4] = a[y*N+x];
    data[(y*N+x)*4+1] = a[((y-17)&255)*N+((x-37)&255)];
  }
  const map = new T.DataTexture(data,N,N,T.RGBAFormat);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.minFilter = map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}
const OVER = { transparent:true, depthTest:false, depthWrite:false, blending:T.CustomBlending, blendEquation:T.AddEquation, blendSrc:T.OneFactor, blendDst:T.OneMinusSrcAlphaFactor } as const;

const shockShader = {
  vertexShader: `varying vec3 vN; varying vec3 p; void main(){ p=position; vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `
    uniform float power; uniform vec3 tint; varying vec3 vN; varying vec3 p;
    void main(){
      float rim=pow(1.-abs(vN.z),2.6), foot=smoothstep(.22,0.,p.y);
      gl_FragColor=vec4(mix(tint,vec3(1.),rim*.55),(rim*.75+foot*.42+.05)*power);
    }`,
};

// Two sheets over the whole picture: smoke that takes the daylight away, with
// a hole of firelight round the blast, and the flash above everything.
const sheetShader = {
  vertexShader: `varying vec2 at; void main(){ at=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `
    uniform vec4 tint; uniform vec2 centre, span; uniform float hole, reach;
    varying vec2 at;
    void main(){
      float d=length((at-centre)*span)/reach;
      float a=tint.a*mix(1.,smoothstep(.55,2.5,d),hole);
      gl_FragColor=vec4(tint.rgb,a);
    }`,
};
const sheet = (order: number) => {
  const mesh = new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({ ...sheetShader, transparent:true, depthTest:false, depthWrite:false,
    uniforms:{ tint:{ value:new T.Vector4() }, centre:{ value:new T.Vector2() }, span:{ value:new T.Vector2() }, hole:{ value:0 }, reach:{ value:1 } } }));
  mesh.renderOrder = order;
  mesh.frustumCulled = false;
  mesh.visible = false;
  return mesh;
};

const ease = (t: number) => 1-(1-clamp(t,0,1))**3;
const ramp = (t: number, from: number, to: number) => { const k = clamp((t-from)/(to-from),0,1); return k*k*(3-2*k); };

// The shape of the cloud at one moment.
function pose(cold: boolean, t: number) {
  const swell = ease(t/.5);
  if (cold) return {
    heat:t < .3 ? 1.9 : 1.9*Math.exp(-(t-.3)*.36), fade:1-ramp(t,1.7,5.4), climb:.03+.05*ease(t/3),
    big:.02+.42*swell+.05*t, fat:.1+.42*swell-.02*t, roll:1.1*ease(t/5), stem:0, skirt:0, thin:0,
  };
  const later = ease((t-.35)/6.5);
  return {
    heat:t < .5 ? 2.1 : 2.1*Math.exp(-(t-.5)*.26), fade:1-ramp(t,7,LIFE-.4),
    climb:.14+.16*swell+.6*ease((t-.3)/5)+.01*t, big:.03+.1*swell+.38*later, fat:.1+.3*swell+.06*later,
    roll:1.25*ease((t-.3)/9), stem:.3*ramp(t,.2,1)*(1-.2*later), skirt:.2+1.15*ease(t/3.8), thin:.19*ramp(t,.05,.5)*(1-ramp(t,1.2,5)),
  };
}
type Pose = ReturnType<typeof pose>;

export class Cataclysm {
  private blasts: Blast[] = [];
  private fronts: T.Mesh<T.BufferGeometry, T.ShaderMaterial>[] = [];
  private stage = new T.Scene();
  private lens = new T.Camera();
  private volumes: T.Mesh<T.BufferGeometry, T.ShaderMaterial>[] = [];
  private canvas?: T.WebGLRenderTarget;
  private noise?: T.Texture;
  private picture = new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({ ...composite, ...OVER, uniforms:{ map:{ value:null }, texel:{ value:new T.Vector2() } } }));
  private dusk = sheet(3.5);
  private flash = sheet(6);
  // How hard the ground shakes at this moment.
  shake = 0;
  constructor(private scene: T.Object3D) {
    this.picture.renderOrder = 4.2;
    this.picture.frustumCulled = this.picture.visible = false;
    scene.add(this.dusk,this.flash,this.picture);
  }

  // The front of the blast outruns the damage and is gone in a second.
  private front(i: number, {x,y,z,R,cold}: Blast, t: number) {
    if (!this.fronts[i]) {
      const mesh = this.fronts[i] = new T.Mesh(new T.SphereGeometry(1,64,20,0,Math.PI*2,0,Math.PI/2),new T.ShaderMaterial({ ...shockShader, transparent:true, depthWrite:false, blending:T.AdditiveBlending,
        uniforms:{ power:{ value:0 }, tint:{ value:new T.Color() } } }));
      mesh.renderOrder = 4.3;
      mesh.frustumCulled = false;
      this.scene.add(mesh);
    }
    const mesh = this.fronts[i], run = t/1.35, size = R*(.3+2.5*run**.72);
    if (!(mesh.visible = run < 1)) return;
    mesh.position.set(x,y,z);
    mesh.scale.set(size,size*.62,size);
    mesh.material.uniforms.power.value = (1-run)**1.5*(cold ? 1.05 : .95);
    mesh.material.uniforms.tint.value.setHex(cold ? 0x49c8ff : 0xffc58a);
  }

  private volume(i: number, b: Blast, t: number, view: View) {
    if (!this.volumes[i]) {
      const uniforms: Record<string,{ value: unknown }> = { grain:{ value:this.noise ??= grain() }, centre:{ value:new T.Vector2() }, span:{ value:new T.Vector2() }, t:{ value:0 }, cold:{ value:0 } };
      for (const key of Object.keys(pose(false,0))) uniforms[key] = { value:0 };
      this.volumes[i] = new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({ ...volumeShader, ...OVER, uniforms }));
      this.volumes[i].frustumCulled = false;
      this.stage.add(this.volumes[i]);
    }
    const mesh = this.volumes[i], u = mesh.material.uniforms, p: Pose = pose(b.cold,t), k = view.scale*b.R;
    mesh.visible = p.fade > .01;
    for (const key of Object.keys(p) as (keyof Pose)[]) u[key].value = p[key];
    u.t.value = t;
    u.cold.value = Number(b.cold);
    u.span.value.set(view.width/k,view.height/k);
    u.centre.value.set((view.screenX(b.x)-view.width/2)/k,(view.height/2-view.screenY(b.z,b.y))/k);
    return mesh.visible;
  }

  start(p: Point & { y: number }, R: number, cold: boolean, now: number) {
    this.blasts = [...this.blasts.slice(1-LIMIT),{ x:p.x, y:p.y, z:p.z, R, cold, start:now }];
  }

  draw(now: number, view: View, reduced: boolean, renderer: T.WebGLRenderer) {
    this.shake = 0;
    for (const m of this.fronts) m.visible = false;
    for (const m of this.volumes) m.visible = false;
    this.dusk.visible = this.flash.visible = this.picture.visible = false;
    this.blasts = this.blasts.filter(b => now >= b.start-1 && now-b.start < LIFE);
    let white = 0, dark = 0;
    this.blasts.forEach((b,i) => {
      const t = Math.max(0,now-b.start), {R,cold} = b;
      this.front(i,b,t);
      // Far away from the camera it is felt more than seen.
      const w = view.width/view.scale, h = view.height/view.scale/SIN;
      const away = Math.max(0,Math.hypot((b.x-view.x)/(w*.5+R*2),(b.z-view.z)/(h*.5+R*2))-.55), near = 1/(1+away*away*6);
      const kick = 1.9*Math.exp(-t*2.6)+.75*ramp(t,.1,.5)*Math.exp(-Math.max(0,t-.7)*.72);
      this.shake = Math.max(this.shake,near*kick*(cold ? .85 : 1));
      const reach = R*2.2*view.scale, sx = view.screenX(b.x), sy = view.screenY(b.z);
      if (sx > -reach && sx < view.width+reach && sy > -reach && sy < view.height+reach && this.volume(i,b,t,view)) this.picture.visible = true;
      const light = (t < .1 ? .75+t*2.5 : Math.exp(-(t-.1)*(cold ? 3.4 : 2.7)))*near*(reduced ? .35 : 1);
      const gloom = ramp(t,.25,1.1)*(1-ramp(t,cold ? 2.4 : 5,cold ? 5 : 10.5))*(cold ? .5 : .62)*near;
      const cx = (view.screenX(b.x))/view.width, cy = 1-view.screenY(b.z,R*(cold ? .1 : .45))/view.height;
      const place = (mesh: typeof this.flash, r: number, g: number, bl: number, a: number, hole: number) => {
        const u = mesh.material.uniforms;
        u.tint.value.set(r,g,bl,a);
        u.centre.value.set(cx,cy);
        u.span.value.set(w,view.height/view.scale);
        u.hole.value = hole;
        u.reach.value = R;
        mesh.visible = true;
      };
      if (light > white && light > .01) {
        white = light;
        const c = clamp((t-.1)*2.6,0,1);
        if (cold) place(this.flash,1-c*.75,1-c*.3,1,Math.min(1,light),0);
        else place(this.flash,1,1-c*.52,1-c*.9,Math.min(1,light),0);
      }
      if (gloom > dark && gloom > .01) {
        dark = gloom;
        if (cold) place(this.dusk,.004,.02,.06,gloom,1); else place(this.dusk,.055,.014,.004,gloom,1);
      }
    });
    if (!this.picture.visible) return;
    const w = Math.ceil(view.width*GRAIN), h = Math.ceil(view.height*GRAIN);
    this.canvas ??= new T.WebGLRenderTarget(w,h,{ depthBuffer:false });
    if (this.canvas.width !== w || this.canvas.height !== h) this.canvas.setSize(w,h);
    this.picture.material.uniforms.map.value = this.canvas.texture;
    this.picture.material.uniforms.texel.value.set(1/w,1/h);
    const was = renderer.getClearColor(new T.Color()), alpha = renderer.getClearAlpha();
    renderer.setRenderTarget(this.canvas);
    renderer.setClearColor(0,0);
    renderer.clear();
    renderer.render(this.stage,this.lens);
    renderer.setRenderTarget(null);
    renderer.setClearColor(was,alpha);
  }

  dispose() { this.canvas?.dispose(); this.noise?.dispose(); }
}
