import * as T from 'three';
import { CAPTURE_TIME, SITE_RADIUS, clamp } from './arsenal';
import type { Battle } from './battle';
import { DESCENT, WARNING } from './drops';
import type { Effects } from './effects';
import { CARGOES, type Cargo } from './goals';
import { Kit } from './mesh';
import type { View } from './view';

// What both armies of a gathering mission are after: the crate itself, the
// parachute it comes down on, and the ring on the ground that says where and
// when it lands and who is about to take it.
type Model = { solid: Kit; light: Kit };
const TAU = Math.PI*2;

const WOOD = 0x9a6b3c, PALE = 0xb98a54, DEEP = 0x5b3d22, ROPE = 0xd9c08c, STEEL = 0x8f999e, IRON = 0x3c444a, GOLD = 0xe9b536;

function pallet(m: Kit, w: number, d: number) {
  for (const x of [-1,0,1]) m.box(DEEP,x*(w/2-.12),.09,0,.2,.18,d);
  for (let i=0;i<7;i++) m.box(i%2 ? WOOD : PALE,0,.215,(i/6-.5)*(d-.24),w,.07,d/8.4);
}

// A sheaf of ripe rice, tied in the middle, with the ears hanging over.
function sheaf(m: Kit, x: number, y: number, z: number, lean: number, turn: number, size = 1) {
  const tx = Math.sin(turn)*lean, tz = Math.cos(turn)*lean;
  for (let i=0;i<19;i++) {
    const a = i*2.4, r = Math.sqrt(i/19), u = Math.cos(a)*r, v = Math.sin(a)*r;
    const nx = x+tx*.75*size, ny = y+.78*size, nz = z+tz*.75*size;
    const hx = nx+tx*.6*size+u*.4*size, hy = y+(1.5-r*.22)*size, hz = nz+tz*.6*size+v*.4*size;
    m.rod(i%3 ? 0xd6a83c : 0xbf9a3a,x+u*.2*size,y,z+v*.2*size,nx+u*.1*size,ny,nz+v*.1*size,.035*size,4);
    m.rod(i%3 ? 0xe0b144 : 0xc9a645,nx+u*.1*size,ny,nz+v*.1*size,hx,hy,hz,.03*size,4);
    const bx = hx+(u*.22+tx*.16)*size, by = hy+.02*size, bz = hz+(v*.22+tz*.16)*size;
    m.rod(i%2 ? GOLD : 0xf4cb58,hx,hy,hz,bx,by,bz,.05*size,5,.062*size);
    m.rod(i%2 ? 0xf4cb58 : GOLD,bx,by,bz,bx+(u*.2+tx*.18)*size,by-.24*size,bz+(v*.2+tz*.18)*size,.06*size,5,.018*size);
  }
  m.tube(ROPE,x+tx*.75*size,y+.78*size,z+tz*.75*size,.17*size,.13*size,8,.17*size,Math.cos(turn)*lean*.8,-Math.sin(turn)*lean*.8);
}

function sack(m: Kit, x: number, y: number, z: number, turn: number, tilt = 0) {
  m.shell(0xc8ac7c,x,y+.42,z,.82,.96,.62,turn,tilt,10);
  m.shell(0xb79a69,x,y+.12,z,.88,.4,.68,turn,tilt,10);
  const u = Math.sin(turn)*tilt, v = Math.cos(turn)*tilt;
  m.tube(0x8d3f2a,x+u*.86,y+.86,z+v*.86,.12,.08,7);
  m.tube(0xd4bb8d,x+u*.94,y+.96,z+v*.94,.1,.18,7,.2);
}

function rice(m: Kit) {
  pallet(m,2.7,2.5);
  m.box(0x6e4826,0,.72,0,2.2,.96,2);
  m.box(0xd9a93d,0,1.22,0,2.14,.08,1.94);
  for (const [sx,sz] of [[-1,-1],[1,-1],[1,1],[-1,1]]) m.box(DEEP,sx*1.13,.8,sz*1.03,.17,1.14,.17);
  for (let i=0;i<4;i++) {
    const y = .4+i*.27, c = i%2 ? PALE : WOOD;
    for (const s of [-1,1]) {
      m.box(c,0,y,s*1.05,2.16,.21,.08);
      m.box(c,s*1.15,y,0,.08,.21,1.96);
    }
  }
  // Two braces and a plate with the painted ear on the side the camera sees.
  m.box(DEEP,-.72,.8,1.11,.12,1.04,.05).box(DEEP,.72,.8,1.11,.12,1.04,.05);
  m.box(0xf0e2bb,0,.8,1.11,.76,.58,.05);
  m.box(0x5d7f2e,0,.77,1.145,.05,.42,.03);
  for (let i=0;i<3;i++) for (const s of [-1,1]) m.box(0xc98a1c,s*.1,.74+i*.13,1.145,.17,.07,.03,0,0,s*.7);
  sheaf(m,-.62,1.1,-.42,.42,-2.4);
  sheaf(m,.6,1.1,-.45,.45,2.3);
  sheaf(m,-.66,1.1,.42,.46,-.9);
  sheaf(m,.64,1.1,.42,.42,.8);
  sheaf(m,0,1.16,0,.08,0,1.12);
  sack(m,-1.72,0,.55,1.2,-.16);
  sack(m,-1.6,0,-.42,1.8,-.12);
  sack(m,1.7,0,.62,-1.3,-.16);
}

// The green cross of a pharmacy, seen from above and from the front.
function cross(m: Kit, x: number, y: number, z: number, size: number, flat: boolean, back = 0xf2f4ee) {
  const h = .03, put = (c: number, u: number, v: number, lift: number) => flat ? m.box(c,x,y+lift,z,u,h,v) : m.box(c,x,y,z+lift,u,v,h);
  put(back,size*1.45,size*1.45,0);
  put(0x14994f,size,size*.34,.02);
  put(0x14994f,size*.34,size,.02);
}

function relief(m: Kit) {
  pallet(m,2.9,2.5);
  for (const [x,z,c] of [[-.72,-.55,0xc49a63],[.72,-.55,0xb98d57],[-.72,.55,0xb98d57],[.72,.55,0xc49a63]] as const) {
    m.box(c,x,.72,z,1.36,.92,1.04);
    m.box(0xe8dcc0,x,.72,z,1.37,.09,1.05);
  }
  m.box(0xc49a63,-.35,1.58,-.2,1.9,.78,1.5);
  // The tarpaulin over the upper layer and the straps around all of it.
  m.plate(0x2f7f86,-.35,2,-.2,2.14,.14,1.72,.94);
  for (const s of [-1,1]) m.box(0x276d74,-.35,1.82,-.2+s*.85,2.08,.32,.05).box(0x276d74,-.35+s*1.05,1.82,-.2,.05,.32,1.66);
  for (const x of [-.95,.25]) {
    m.box(0xf0b429,x,2.09,-.2,.12,.03,1.74);
    for (const s of [-1,1]) m.box(0xf0b429,x,1.2,-.2+s*(s > 0 ? 1.3 : .9),.12,1.76,.03);
  }
  cross(m,-.35,2.12,-.2,.74,true);
  cross(m,-.72,.74,1.09,.5,false);
  // Blankets, water and a lamp.
  for (let i=0;i<5;i++) m.plate([0xd9573f,0xf1ead8,0x3f72b8,0xf1ead8,0xe09a2f][i],1.08,1.27+i*.15,.52,.86,.14,.8,.97);
  for (let i=0;i<3;i++) {
    const x = -1.78, z = -.6+i*.52;
    m.plate(0x2f6fc4,x,.42,z,.4,.72,.44,.92).tube(0xf3f6f8,x,.84,z,.09,.12,8).box(0x255aa0,x,.83,z+.12,.07,.08,.2);
  }
  m.tube(0x3b4348,1.78,.12,.7,.2,.16,10,.15).tube(0xffdf8c,1.78,.33,.7,.13,.26,10).tube(0x3b4348,1.78,.5,.7,.17,.1,10,.05);
}

function medicine(m: Kit) {
  pallet(m,2.7,2.3);
  const crate = (x: number, y: number, z: number, w: number, h: number, d: number, c = 0xe9eeec) => {
    m.plate(c,x,y+h/2,z,w,h,d,.98);
    m.plate(0x9aa7ac,x,y+h*.66,z,w+.03,.07,d+.03,1);
    for (const s of [-1,1]) {
      m.box(0x59666c,x+s*w*.3,y+h*.62,z+d/2+.02,.12,.18,.05);
      for (const q of [-1,1]) m.tube(0x59666c,x+s*(w/2-.09),y+h/2,z+q*(d/2-.09),.1,h+.03,6);
    }
  };
  crate(-.68,.25,0,1.26,.86,1.9);
  crate(.68,.25,0,1.26,.86,1.9);
  crate(-.3,1.11,-.15,1.7,.74,1.4);
  cross(m,-.3,1.87,-.15,.78,true,0xf7faf8);
  cross(m,-.68,.62,.96,.44,false,0xf7faf8);
  cross(m,.68,.62,.96,.44,false,0xf7faf8);
  // A cold box for vaccines and a rack of bottles.
  m.plate(0x3b9ed0,.98,1.38,-.1,.66,.54,.82,.95).plate(0xd6f1fb,.98,1.68,-.1,.68,.1,.84,.92).box(0x23627f,.98,1.78,-.1,.08,.08,.44);
  for (let i=0;i<4;i++) m.tube([0xb35b22,0x2f8f6b,0xb35b22,0xc2a23a][i],-.96+i*.27,1.24,.76,.1,.26,8).tube(0xf5f5ef,-.96+i*.27,1.41,.76,.07,.08,8);
}

// A transformer and spare parts in an open steel frame.
function parts(m: Kit) {
  for (const s of [-1,1]) {
    m.box(IRON,0,.12,s*1.02,2.9,.2,.26).box(0xe2a71e,s*1.36,.12,0,.22,.2,2.3);
    for (const q of [-1,1]) m.box(0xe2a71e,s*1.36,1.12,q*1.05,.14,1.9,.14);
    m.box(0xe2a71e,0,2.05,s*1.05,2.86,.13,.13).box(0xe2a71e,s*1.36,2.05,0,.13,.13,2.1);
  }
  for (let i=0;i<5;i++) m.box(i%2 ? 0x22262a : 0xf1b521,-1.02+i*.51,.12,1.17,.5,.19,.03);
  m.plate(0x6b777d,0,.92,-.1,1.5,1.36,1.16,.97).plate(0x4f5a60,0,1.64,-.1,1.62,.12,1.28,.96);
  for (let i=0;i<7;i++) for (const s of [-1,1]) m.box(0x566269,-.6+i*.2,.92,-.1+s*.72,.07,1.08,.3);
  for (const x of [-.5,0,.5]) {
    for (let i=0;i<4;i++) m.tube(i%2 ? 0x9a4a2c : 0xb85c38,x,1.78+i*.13,-.1,.2-i*.028,.09,10,.15-i*.028);
    m.tube(0xd98a3a,x,2.36,-.1,.05,.22,7).shell(0xe9a24c,x,2.5,-.1,.17,.15,.17);
  }
  m.rod(0xd98a3a,-.5,2.5,-.1,.5,2.5,-.1,.03,5);
  // A drum of copper wire and two gears.
  for (const s of [-1,1]) m.tube(WOOD,.72+s*.27,.62,.82,.42,.07,14,.42,0,Math.PI/2);
  m.tube(0xc8692e,.72,.62,.82,.31,.48,14,.31,0,Math.PI/2);
  const gear = (x: number, y: number, z: number, r: number, c: number) => {
    m.tube(c,x,y,z,r,.13,16,r,Math.PI/2);
    for (let i=0;i<12;i++) m.box(c,x+Math.cos(i*TAU/12)*r*1.08,y+Math.sin(i*TAU/12)*r*1.08,z,r*.27,r*.24,.12,0,0,i*TAU/12);
    m.tube(0x30363a,x,y,z+.02,r*.36,.14,10,r*.36,Math.PI/2);
  };
  gear(-.76,.72,.96,.4,0xb7bfc3);
  gear(-.2,.46,1.02,.24,0xc79a4a);
}

// What is left of a satellite after the fall: gold foil, one bent wing, the
// other one torn off, and a dish that no longer points anywhere.
function satellite(m: Kit) {
  const turn = .5, tip = .26, cos = Math.cos(turn), sin = Math.sin(turn);
  const at = (u: number, v: number) => [u*cos+v*sin,-u*sin+v*cos] as const;
  for (let i=0;i<9;i++) { const a = i*TAU/9+.3; m.shell(i%2 ? 0x4b4037 : 0x5d5044,Math.cos(a)*(1.45+i%3*.2),.1,Math.sin(a)*(1.3+i%2*.3),.8,.42,.6,a); }
  m.plate(0xd39a2c,0,.95,0,1.7,1.4,1.4,.96,turn,tip);
  m.plate(0xefc25a,0,1.62,.18,1.5,.12,1.2,.9,turn,tip);
  for (let i=0;i<4;i++) { const [x,z] = at(-.56+i*.38,.74); m.box(i%2 ? 0xb67f1f : 0xf3cf74,x,.92,z+.02,.3,.96,.06,turn,tip); }
  { const [x,z] = at(.87,0); m.box(0xdfe5e7,x,.95,z,.06,.96,.96,turn,tip); }
  m.box(0x23201e,-.42,.42,.62,.8,.5,.5,turn,tip);
  const wing = (u: number, v: number, y: number, n: number, ry: number, rx: number, rz: number) => {
    for (let i=0;i<n;i++) {
      const [x,z] = at(u+(u < 0 ? -1 : 1)*i*.86,v), h = y-i*.2;
      m.box(0xaab4ba,x,h,z,.84,.05,1.24,ry,rx,rz);
      for (let j=0;j<2;j++) for (let k=0;k<3;k++) {
        const [dx,dz] = [(j-.5)*.4,(k-1)*.4], c = Math.cos(ry), s = Math.sin(ry);
        m.box((i+j+k)%4 ? 0x1f3f8c : 0x3460bf,x+dx*c+dz*s,h+.03-Math.sin(rz)*-dx,z-dx*s+dz*c,.36,.05,.36,ry,rx,rz);
      }
    }
  };
  wing(1.42,.05,1.1,3,turn+.1,.1,-.24);
  wing(-1.7,-.5,.34,2,turn-.5,-.12,.14);
  m.rod(0xc6ced2,-.5,1.5,-.3,-1.1,2.3,-.7,.06,6);
  m.tube(0xeef1f0,-1.18,2.42,-.74,.18,.3,16,.78,.6,0,-2.2);
  m.rod(0x8d979c,-1.18,2.42,-.74,-1.46,2.86,-.98,.035,5);
  m.rod(0xd9dfe2,.5,1.6,-.4,1,2.7,-.9,.035,5).rod(0xd9dfe2,.3,1.6,-.5,.1,2.6,-1.2,.03,5);
}

// A capsule of the prototype in its cradle. What glows is drawn on its own.
function prototype(m: Kit, light: Kit) {
  m.plate(0x39424a,0,.14,0,2.9,.26,1.9,.94).plate(0x5b6871,0,.32,0,2.5,.12,1.5,.94);
  for (const s of [-1,1]) {
    m.box(0xd8dfe3,s*.86,.62,0,.22,.62,1.5).plate(0x8f9ba3,s*.86,.95,0,.26,.16,1.66,1);
    m.tube(0x2d353c,s*1.4,1.18,0,.62,.34,16,.52,0,s*-Math.PI/2).tube(0xe6ebee,s*1.17,1.18,0,.7,.2,18,.7,0,Math.PI/2);
    m.tube(0xf08a24,s*1.04,1.18,0,.66,.07,18,.66,0,Math.PI/2);
    light.tube(0x4fe9ff,s*1.6,1.18,0,.24,.05,12,.24,0,Math.PI/2);
  }
  for (let i=0;i<4;i++) { const a = i*TAU/4+.5; m.rod(0xc3ccd1,-1.1,1.18+Math.cos(a)*.6,Math.sin(a)*.6,1.1,1.18+Math.cos(a)*.6,Math.sin(a)*.6,.045,6); }
  light.tube(0x2ec4e8,0,1.18,0,.36,1.96,14,.36,0,Math.PI/2);
  for (let i=0;i<5;i++) {
    light.tube(i%2 ? 0x9ff8ff : 0x57e4ff,-.76+i*.38,1.18,0,.47,.09,14,.47,0,Math.PI/2);
    m.tube(0x4a555d,-.57+i*.38,1.18,0,.54,.05,14,.54,0,Math.PI/2);
  }
  m.box(0x2a3138,0,.44,.86,1.1,.34,.16,0,-.35);
  for (let i=0;i<4;i++) light.box([0x57ff9e,0x4fe9ff,0xffc04a,0x57ff9e][i],-.36+i*.24,.5,.93,.14,.09,.05,0,-.35);
}

const MODELS: Record<Cargo, (m: Kit, light: Kit) => void> = { rice, relief, medicine, parts, satellite, prototype };

function build(cargo: Cargo): Model {
  const solid = new Kit(), light = new Kit();
  MODELS[cargo](solid,light);
  // A lamp on a mast, to be found among the smoke of a battle.
  if (cargo !== 'satellite') {
    solid.rod(0x2f373c,1.3,.2,-.98,1.3,2.5,-.98,.05,6).tube(0x2f373c,1.3,2.52,-.98,.13,.1,8);
    light.shell(0xffa42e,1.3,2.7,-.98,.28,.32,.28);
  } else light.box(0xff6a1f,-.42,.62,.72,.5,.1,.3,.5,.26).box(0xffb03a,.3,.4,.66,.3,.08,.2,.4);
  return { solid, light };
}

// Two inflated floats and a frame, for the crates that land on water.
function floats() {
  const m = new Kit();
  for (const s of [-1,1]) {
    m.tube(0xf07c22,0,.06,s*1.45,.42,3.1,12,.42,0,Math.PI/2);
    for (const q of [-1,1]) m.shell(0xf07c22,q*1.55,.06,s*1.45,.86,.84,.84,0,0,12).tube(0x2b3137,q*.8,.06,s*1.45,.44,.12,12,.44,0,Math.PI/2);
    m.box(IRON,s*1,.26,0,.16,.1,2.9);
  }
  return m.geometry();
}

// Gores in two colours, drawn in a little at the seams.
function canopy() {
  const gores = 16, rings = 6, R = 4.1, at: number[] = [], tint: number[] = [], c = new T.Color();
  const point = (i: number, j: number) => {
    const a = i/3*TAU/gores, up = j/rings*1.36, seam = 1-.05*(i%3 ? 0 : 1)*Math.sin(up);
    return [Math.cos(a)*Math.sin(up)*R*seam,Math.cos(up)*R*.72*(i%3 ? 1.03 : 1),Math.sin(a)*Math.sin(up)*R*seam];
  };
  for (let i=0;i<gores*3;i++) for (let j=0;j<rings;j++) {
    c.setHex(Math.floor(i/3)%2 ? 0xf4f0e4 : 0xf07f2b);
    const [p,q,r,s] = [point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1)];
    for (const v of [p,q,r,p,r,s]) { at.push(...v); tint.push(c.r,c.g,c.b); }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(at,3));
  g.setAttribute('color',new T.Float32BufferAttribute(tint,3));
  g.computeVertexNormals();
  return g;
}

function lines() {
  const m = new Kit();
  for (let i=0;i<8;i++) { const a = i*TAU/8; m.rod(0xe9e2d0,Math.cos(a)*3.98,.62,Math.sin(a)*3.98,Math.cos(a)*.2,-4.6,Math.sin(a)*.2,.03,3); }
  return m.geometry();
}

const SHORT = 1.5, CHUTE = 7.2;
const amber = new T.Color('#ffc24d'), sides = { kc: new T.Color('#ff5b48'), ld: new T.Color('#4fb4ff') };

// The ring somebody has to stand in to take what lies in the middle.
export const ringMaterial = () => new T.ShaderMaterial({
  transparent:true, depthWrite:false,
  uniforms:{ clock:{ value:0 }, left:{ value:0 }, done:{ value:0 }, warn:{ value:0 }, hot:{ value:0 }, dim:{ value:1 }, tint:{ value:new T.Color() }, other:{ value:new T.Color() } },
  vertexShader:'varying vec2 at; void main(){ at=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader:`
    uniform float clock, left, done, warn, hot, dim;
    uniform vec3 tint, other;
    varying vec2 at;
    void main(){
      float d=length(at), px=fwidth(d), turn=atan(at.x,-at.y)/6.28318+.5;
      turn=fract(.5-turn);
      if(d>1.08) discard;
      float beat=.5+.5*sin(clock*5.);
      float dash=smoothstep(.34,.4,abs(fract(turn*24.+clock*.35)-.5)*2.);
      float rim=(1.-smoothstep(px,px*2.2,abs(d-.985)-.011))*mix(1.,dash,warn);
      float haze=smoothstep(.55,1.,d)*step(d,.985)*.2;
      float band=1.-smoothstep(px,px*2.,abs(d-.9)-.022);
      // The end of the arc is a soft pixel, so it glides instead of ticking.
      float gone=mix(done,left,warn), end=px/(6.28318*max(d,.5)), arc=band*smoothstep(-end,end,gone*(1.+2.*end)-end-turn), rail=band*.2*max(warn,step(.001,done));
      float leaf=abs(fract(turn*4.+.5)-.5);
      float wing=step(leaf*d,.075)*smoothstep(.3,.36,d)*(1.-smoothstep(.78,.84,d));
      float chevron=(1.-smoothstep(.1,.16,abs(fract(d*4.2+clock*.9-leaf*d*5.)-.5)))*wing*warn;
      vec2 q=vec2(at.x+at.y,at.x-at.y)*.7071;
      float spot=(1.-smoothstep(px,px*2.,min(abs(q.x),abs(q.y))-.022))*step(d,.2)*warn;
      vec3 c=mix(tint,other,hot*step(.5,fract(turn*12.+clock*.5)));
      float a=rim*.95+haze*(1.+hot*beat)+arc+rail+chevron*.8+spot*(.55+.45*beat);
      if(a<.01) discard;
      gl_FragColor=vec4(c*(1.+arc*.25),min(1.,a)*.92*dim);
      #include <colorspace_fragment>
    }`,
});
// Its colours: amber while nobody has it, else of whoever is about to take it.
export function paintRing({uniforms:u}: T.ShaderMaterial, b: Battle, now: number, side: 0 | 1 | null, done: number, contested: boolean) {
  const own = sides[b.factions[0]], foe = sides[b.factions[1]];
  u.clock.value = now;
  u.done.value = side == null ? 0 : clamp(done,0,1);
  u.hot.value = Number(contested);
  u.tint.value.copy(contested ? own : side == null ? amber : side ? foe : own);
  u.other.value.copy(foe);
}

export class Shipment {
  private crate = new T.Group();
  private raft: T.Mesh;
  private chute = new T.Group();
  private lamp: T.MeshBasicMaterial;
  private ring: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>;
  private smoke = 0;
  private seen = 0;

  constructor(scene: T.Scene, material: T.Material, private cargo: Cargo, private sea: number, private chime: () => void) {
    const {solid,light} = build(cargo), cloth = new T.MeshLambertMaterial({ vertexColors:true, side:T.DoubleSide });
    this.lamp = new T.MeshBasicMaterial({ vertexColors:true });
    const mesh = (g: T.BufferGeometry, m: T.Material, to: T.Object3D, shadow = true) => {
      const out = new T.Mesh(g,m);
      out.castShadow = shadow;
      out.receiveShadow = shadow;
      to.add(out);
      return out;
    };
    mesh(solid.geometry(),material,this.crate);
    mesh(light.geometry(),this.lamp,this.crate,false);
    this.raft = mesh(floats(),material,this.crate);
    mesh(canopy(),cloth,this.chute);
    mesh(lines(),material,this.chute,false);
    // Warning, waiting, being taken or fought over. Lies on the ground below
    // everybody who stands on it.
    this.ring = new T.Mesh(new T.PlaneGeometry(2.2,2.2).rotateX(-Math.PI/2),ringMaterial());
    this.ring.renderOrder = -1.4;
    this.ring.frustumCulled = false;
    this.ring.scale.set(SITE_RADIUS,1,SITE_RADIUS);
    for (const part of [this.crate,this.chute,this.ring]) { part.visible = false; scene.add(part); }
  }

  draw(b: Battle, now: number, v: View, fx: Effects) {
    const {crate,chute,ring} = this, s = b.drops!.state, last = b.drops!.taken, over = b.winner != null || !!b.secured;
    crate.visible = chute.visible = ring.visible = false;
    this.lamp.color.setScalar(.75+.55*Math.max(0,Math.sin(now*6)));
    const size = clamp(17/v.scale,1.05,1.5), floor = s.wet ? this.sea : .17;
    this.raft.visible = s.wet;
    crate.rotation.set(0,.35,0);
    crate.scale.setScalar(size);
    // Whoever took the last one carries it off.
    const since = last ? now-last.at : 9;
    if (last && since < .75) {
      const t = since/.75;
      crate.visible = true;
      crate.position.set(last.x,floor+t*t*4.2,last.z);
      crate.rotation.y += t*t*4;
      crate.scale.multiplyScalar(Math.max(.01,1+.18*Math.sin(t*Math.PI)-t*t*.95));
      return;
    }
    if (!s.live || over) return;
    const until = s.at-now, wait = until > 0, u = ring.material.uniforms;
    if (this.seen !== s.n) { this.seen = s.n; if (until > WARNING-1) this.chime(); }
    // The place on the ground.
    ring.visible = true;
    ring.position.set(s.x,floor+(s.wet ? .14 : .02),s.z);
    const own = sides[b.factions[0]], foe = sides[b.factions[1]], side = s.contested ? null : s.contender;
    u.warn.value = Number(wait);
    u.left.value = clamp(until/WARNING,0,1);
    paintRing(ring.material,b,now,side,(s.seconds+now-b.time)/CAPTURE_TIME,s.contested);
    const near = v.inView(s.x,s.z);
    if (now > this.smoke) {
      this.smoke = now+(wait ? .13 : .3);
      if (near) fx.signal(s.x-.9,floor,s.z-1.3,side == null ? 0xb866e8 : (side ? foe : own).getHex(),wait ? 1 : .62);
    }
    if (until > DESCENT) return;
    crate.visible = true;
    crate.position.set(s.x,floor,s.z);
    if (CARGOES[this.cargo].meteor) {
      // Too fast for a parachute, and burning all the way down.
      const t = Math.max(0,until/SHORT);
      crate.visible = t < 1;
      if (t > 0 && t < 1) {
        crate.position.set(s.x-t*30,floor+t*46,s.z-t*12);
        crate.rotation.set(t*9,t*7,t*5);
        if (near) fx.comet(crate.position.x,crate.position.y,crate.position.z);
      }
      return;
    }
    const t = Math.max(0,until/DESCENT), h = 31*(t*.6+t*t*.4), sway = Math.sin(now*1.5)*.13*Math.min(1,t*4);
    const bump = wait ? 0 : Math.max(0,1+until*3.2);
    crate.position.y += h+(s.wet && !wait ? Math.sin(now*1.7)*.12-bump*.35 : 0);
    crate.position.x += sway*3.4*t;
    crate.rotation.z = sway+(s.wet && !wait ? Math.sin(now*1.3)*.04 : 0);
    crate.scale.y *= 1-.16*bump*Math.sin(bump*Math.PI);
    // The parachute drops to the side and is gone.
    const fall = wait ? 0 : -until/1.5;
    if (fall >= 1) return;
    chute.visible = true;
    const open = Math.min(1,.25+(1-t)*5), limp = fall*fall*(3-2*fall);
    chute.scale.set(size*open*(1-limp*.25),size*(1.3-open*.3)*(1-limp*.86),size*open*(1-limp*.25)).multiplyScalar(fall > .72 ? Math.max(.01,1-(fall-.72)/.28) : 1);
    chute.position.set(crate.position.x+limp*4.6-sway*4,crate.position.y+CHUTE*size*(1-limp*.93),crate.position.z-limp*2.6);
    chute.rotation.set(-limp*.35,0,sway*.8-limp*.4);
  }
}
