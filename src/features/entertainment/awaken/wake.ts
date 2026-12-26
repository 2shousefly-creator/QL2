import * as T from 'three';
import { clamp, isShip } from './arsenal';
import { STEP, visible, type Actor, type Battle } from './battle';
import type { View } from './view';

// Whatever moves on water opens it. The bow throws two crests that part
// behind it, the hull drags a rim of foam and the stern leaves a white road
// that slowly breaks up. A hull notes where it has been, so the wake lies
// on the water it was made in and bends through every turn.
//
// All wakes are drawn into one map as the camera sees the water. The sea
// and the rivers read it and shade it as part of their own surface.
//   red: churned foam   green: height of the crests   blue: old, broken foam

const MARKS = 26, ROOM = 9000, SPREAD = .25;
const AFLOAT = .03;

// Shared by every water shader. Needs `noise`, `clock` and `veil`.
export const WAKE_HEAD = `
  uniform sampler2D wakes;
  // One pixel, and one world unit east and north, on the map.
  uniform vec4 stir;
  vec3 wakeAt(vec2 p,out vec2 lean){
    lean=vec2(0.);
    if(stir.x<=0.) return vec3(0.);
    vec2 at=gl_FragCoord.xy*stir.xy;
    vec3 w=texture2D(wakes,at).rgb;
    lean=vec2(w.g-texture2D(wakes,at+vec2(.16*stir.z,0.)).g,w.g-texture2D(wakes,at-vec2(0.,.16*stir.w)).g);
    // Waters out of sight hold still.
    float lit=smoothstep(.35,.95,veil(vec3(1.)).g);
    lean*=lit;
    return w*lit;
  }
  // Foam is a froth of fine bubbles that tears into threads as it ages.
  // x: how much of the water it hides   y: light on the froth
  vec2 wakeFoam(vec2 p,vec3 w,vec2 lean){
    if(w.r+w.b<.01) return vec2(0.);
    float coarse=texture2D(noise,p/2.7+vec2(clock*.012,-clock*.008)).r;
    float fine=texture2D(noise,p.yx/1.07-vec2(clock*.014,clock*.01)).g, dots=texture2D(noise,p/.47+vec2(clock*.02)).b;
    float grain=coarse*.42+fine*.36+dots*.22;
    float thread=1.-abs(coarse*.55+fine*.45-.5)*5.2;
    float churn=smoothstep(.0,.8,w.r*1.7-grain*1.12);
    float lace=clamp(smoothstep(1.-w.b*1.15,1.55-w.b*1.15,thread*.75+dots*.45),0.,1.)*min(1.,w.b*1.8);
    return vec2(clamp(churn*(.72+.36*dots)+lace*.6*(1.-churn),0.,1.),.78+.5*(fine*.6+dots*.4)+lean.y*1.6-lean.x*.7);
  }
`;

export type Stir = { wakes: { value: T.Texture | null }; stir: { value: T.Vector4 } };

// The heading of a mark is the way the hull went, also when it backed off.
interface Mark { x: number; z: number; dx: number; dz: number; way: number; time: number; speed: number; power: number }
interface Trail { marks: Mark[]; head: Mark; way: number; pace: number; deep: number; width: number; length: number; sharp: number; reach: number; astern: boolean }

export class Wakes {
  readonly uniforms: Stir;
  private trails = new Map<Actor, Trail>();
  // Wakes whose ship is gone or has turned back.
  private adrift: Trail[] = [];
  private map = new T.WebGLRenderTarget(1,1,{ depthBuffer:false, generateMipmaps:false });
  private scene = new T.Scene();
  private spot = new Float32Array(ROOM*3);
  private wave = new Float32Array(ROOM*4);
  private hull = new Float32Array(ROOM*4);
  private index = new Uint16Array(ROOM*4);
  private geometry = new T.BufferGeometry();
  private material = new T.ShaderMaterial({
    transparent:true, depthTest:false, depthWrite:false, side:T.DoubleSide,
    blending:T.CustomBlending, blendEquation:T.MaxEquation, blendSrc:T.OneFactor, blendDst:T.OneFactor,
    vertexShader: `
      attribute vec4 wave, hull;
      varying vec4 v, k;
      void main(){ v=wave; k=hull; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `
      // v: across, behind the bow or stern, power, length of the wake
      // k: half beam, half length, bluntness of the bow, part
      varying vec4 v, k;
      float beam(float d){ return k.x*pow(clamp(d/(k.y*.9),0.,1.),k.z); }
      void main(){
        float u=abs(v.x), d=v.y, power=v.z, left=clamp(1.-d/v.w,0.,1.);
        vec3 c=vec3(0.);
        if(k.w<.5){
          // The two bow waves and the short crests that follow them.
          float out_=beam(d)+${SPREAD}*d, a=u-out_, wide=.07+.03*k.x+.05*d;
          float crest=exp(-a*a/(wide*wide));
          float gap=.8+.24*k.y, comb=.5+.5*cos((d-1.43*u)*6.2832/gap);
          float inner=smoothstep(-.8*out_,-.1*out_,a)*(1.-smoothstep(0.,wide,a));
          float across=(.5+.5*cos(d*6.2832/(gap*1.9)))*(1.-smoothstep(.5*out_,.95*out_,u));
          float swell=max(crest,max(comb*comb*inner*.8,across*.3*smoothstep(2.*k.y,2.6*k.y,d)));
          c.g=swell*left*power;
          c.r=crest*power*smoothstep(.7,.0,d/v.w)*(.66+.34*comb)*smoothstep(0.,.35*k.y,d);
          c.b=max(crest*.9,inner*comb*.5)*power*left;
        } else if(k.w<1.5){
          // The road of churned water astern.
          float half_=k.x*(.72+.3*smoothstep(0.,k.y,d))+.09*d, e=u/half_, body=1.-smoothstep(.15,1.,e);
          float rim=smoothstep(.3,.72,e)*(1.-smoothstep(.72,1.,e));
          // Two screws, two streams.
          float jets=.6+.4*smoothstep(0.,.5,e)*(1.-smoothstep(.5,.9,e));
          c.r=(body*jets*1.25*exp(-d/(1.3*k.y+.8))+rim*.5*exp(-d/(2.6*k.y+1.)))*power;
          c.b=max(body*.72,rim)*power*pow(left,.75);
          c.g=(rim*.55+body*.35*(.5+.5*cos(d*6.2832/(.7+.3*k.y))))*power*left;
        } else {
          // Water that climbs the side of the hull.
          float z=v.y, side=max(u-beam(k.y*.9-z),-k.y-z), wide=.12+.16*power;
          float hug=1.-smoothstep(-.05,wide,side), bow=smoothstep(.1*k.y,.7*k.y,z);
          hug*=1.-smoothstep(.82*k.y,mix(1.25,.98,step(.4,k.z))*k.y,z);
          c.r=hug*(.42+.3*power+.35*bow*power);
          c.g=hug*.6*power;
        }
        gl_FragColor=vec4(c,1.);
      }`,
  });
  private count = 0;
  private fill = 0;

  constructor(private still = false) {
    for (const [name,data,size] of [['position',this.spot,3],['wave',this.wave,4],['hull',this.hull,4]] as const)
      this.geometry.setAttribute(name,new T.BufferAttribute(data,size).setUsage(T.DynamicDrawUsage));
    this.geometry.setIndex(new T.BufferAttribute(this.index,1).setUsage(T.DynamicDrawUsage));
    const mesh = new T.Mesh(this.geometry,this.material);
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    this.uniforms = { wakes:{ value:this.map.texture }, stir:{ value:new T.Vector4() } };
  }

  // The map is soft, so it needs fewer pixels than the screen.
  resize(width: number, height: number, ratio: number) {
    const k = ratio > 1.4 ? .5 : .75;
    this.map.setSize(Math.max(1,Math.floor(width*k)),Math.max(1,Math.floor(height*k)));
  }

  update(b: Battle, delay: number, view: View) {
    const now = b.time+delay, alpha = delay/STEP;
    this.count = this.fill = 0;
    if (!b.field.wet) return;
    for (const a of b.actors) {
      if (!isShip(a.kind) && !a.wading) continue;
      // A disguised enemy is seen as a fishing boat, wake included. One that
      // dives leaves nothing to be seen.
      if (!visible(a) && !(a.hidden && a.spec.cloak?.where === 'calm' && b.lit(a))) continue;
      this.follow(a,now,alpha);
    }
    for (const [a,trail] of this.trails) if (!this.show(trail,now,view)) this.trails.delete(a);
    this.adrift = this.adrift.filter(trail => this.show(trail,now,view));
  }

  // Tells whether there is anything left of it.
  private show(trail: Trail, now: number, view: View) {
    const { marks } = trail, live = trail.head.time === now;
    while (marks.length && this.age(trail,marks[0],now) >= trail.reach) marks.shift();
    if (!live && !marks.length) return false;
    const path = marks.slice().reverse();
    if (live) path.unshift(trail.head);
    if (path.some(m => view.inView(m.x,m.z))) this.trace(trail,path,now,live);
    return true;
  }

  private age(trail: Trail, m: Mark, now: number) {
    // A ship that stops lets its waves run on.
    return Math.max(trail.way-m.way,Math.max(m.speed,.35)*(now-m.time));
  }

  private follow(a: Actor, now: number, alpha: number) {
    const x = a.oldX+(a.x-a.oldX)*alpha, z = a.oldZ+(a.z-a.oldZ)*alpha, yaw = a.oldYaw+(a.yaw-a.oldYaw)*alpha;
    let dx = Math.sin(yaw), dz = Math.cos(yaw);
    const ship = isShip(a.kind), sub = a.kind === 'orca' && a.hidden ? 1 : 0;
    let t = this.trails.get(a);
    const moved = t ? Math.hypot(x-t.head.x,z-t.head.z) : 0, dt = t ? now-t.head.time : 0;
    const speed = Math.hypot(a.x-a.oldX,a.z-a.oldZ)/STEP, ahead = ((a.x-a.oldX)*dx+(a.z-a.oldZ)*dz)/STEP;
    const astern = t ? t.astern ? ahead < .3 : ahead < -.3 : false;
    if (!t || moved > 4 || dt > .6 || dt < 0 || astern !== t.astern) {
      if (t?.marks.length) this.adrift.push(t);
      t = { marks:[], head:{ x,z,dx,dz,way:0,time:now,speed:0,power:0 }, way:0, pace:0, deep:sub, width:0, length:0, sharp:ship ? .62 : .12, reach:0, astern };
      this.trails.set(a,t);
    }
    if (astern) { dx = -dx; dz = -dz; }
    t.pace += (speed-t.pace)*(1-Math.exp(-dt*3.2));
    t.deep += (sub-t.deep)*(1-Math.exp(-dt*1.6));
    // Only the tower of a dived submarine cuts the surface.
    t.width = a.box.width*(1-.66*t.deep);
    t.length = a.box.length*(1-.72*t.deep);
    t.reach = (4.4*t.length+4.5)*(ship ? 1 : .8);
    if (dt > 0 || !t.way) t.way += moved;
    const power = clamp((t.pace/Math.max(.5,a.spec.speed*(ship ? 1 : .6))-.08)/.72,0,1)*(1-.4*t.deep);
    t.head = { x,z,dx,dz,way:t.way,time:now,speed:t.pace,power };
    const last = t.marks[t.marks.length-1];
    if (!last || t.way-last.way > t.reach/(MARKS-2)) {
      if (t.marks.length >= MARKS) t.marks.shift();
      t.marks.push(t.head);
    }
  }

  private vertex(x: number, z: number, across: number, behind: number, power: number, trail: Trail, part: number) {
    const i = this.count++;
    this.spot[i*3] = x; this.spot[i*3+1] = AFLOAT; this.spot[i*3+2] = z;
    this.wave[i*4] = across; this.wave[i*4+1] = behind; this.wave[i*4+2] = power; this.wave[i*4+3] = trail.reach;
    this.hull[i*4] = trail.width; this.hull[i*4+1] = trail.length; this.hull[i*4+2] = trail.astern && !part ? .16 : trail.sharp; this.hull[i*4+3] = part;
  }

  private quad(a: number, b: number, c: number, d: number) {
    const k = this.fill, {index} = this;
    index[k] = a; index[k+1] = b; index[k+2] = c; index[k+3] = b; index[k+4] = d; index[k+5] = c;
    this.fill += 6;
  }

  private trace(trail: Trail, path: Mark[], now: number, live: boolean) {
    const n = path.length, { width:w, length:l } = trail;
    if (this.count+n*6+4 > ROOM || this.fill+n*24+6 > this.index.length) return;
    const power = this.still ? .8 : 1;
    if (n > 1) for (const part of [0,1]) {
      const first = this.count, from = part ? -l*.88 : l*.9;
      for (const m of path) {
        const d = this.age(trail,m,now), h = part ? w*.8+.09*d+.05 : w+SPREAD*d+.35+.1*d;
        const x = m.x+m.dx*from, z = m.z+m.dz*from;
        for (const s of [-1,0,1]) this.vertex(x+m.dz*s*h,z-m.dx*s*h,s*h,d,m.power*power,trail,part);
      }
      for (let i=0;i<n-1;i++) for (const s of [0,1]) { const q = first+i*3+s; this.quad(q,q+1,q+3,q+4); }
    }
    if (!live) return;
    const m = path[0], h = w+.4, f = l+.4, q = this.count, turn = trail.astern ? -1 : 1;
    for (const j of [-1,1]) for (const s of [-1,1])
      this.vertex(m.x+m.dx*j*f+m.dz*s*h,m.z+m.dz*j*f-m.dx*s*h,s*h,j*f*turn,m.power*power,trail,2);
    this.quad(q,q+1,q+2,q+3);
  }

  render(renderer: T.WebGLRenderer, camera: T.Camera, view: View, tilt: number) {
    const { stir } = this.uniforms;
    if (!this.fill) { stir.value.x = 0; return; }
    for (const [name,size] of [['position',3],['wave',4],['hull',4]] as const) this.push(this.geometry.getAttribute(name) as T.BufferAttribute,this.count*size);
    this.push(this.geometry.index!,this.fill);
    this.geometry.setDrawRange(0,this.fill);
    renderer.setRenderTarget(this.map);
    renderer.render(this.scene,camera);
    renderer.setRenderTarget(null);
    const buffer = renderer.getDrawingBufferSize(new T.Vector2());
    stir.value.set(1/buffer.x,1/buffer.y,view.scale/view.width,view.scale*tilt/view.height);
  }

  private push(attribute: T.BufferAttribute, count: number) {
    attribute.clearUpdateRanges();
    attribute.addUpdateRange(0,count);
    attribute.needsUpdate = true;
  }

  dispose() {
    this.map.dispose();
    this.geometry.dispose();
    this.material.dispose();
  }
}
