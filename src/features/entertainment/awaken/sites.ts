import * as T from 'three';
import { clamp } from './arsenal';
import { type Actor } from './battle';

// What stands round a building while it goes up or is rebuilt. The Resistance
// works from a scaffold under a crane that swings its loads in. The League
// lets drones weld along a plane of light between four masts. Everything is
// one of two boxes, so all the sites of a battle cost two draw calls.
const SOLID = 1100, LIGHT = 200;
// Seconds a welder stays at one spot.
const SHIFT = .62;

export type Works = { half: number; top: number; front: number; way: number };
const hash = (n: number) => { const s = Math.sin(n*127.1)*43758.5453; return s-Math.floor(s); };
export const crew = (a: Actor) => a.radius > 4 ? 4 : a.radius > 2 ? 3 : 2;

// Where the n-th welder is at work, on the walls that face the camera most of
// the time. `lit` is false while they move on to the next spot.
export function weld(a: Actor, n: number, now: number, w: Works) {
  const shift = now/SHIFT+n*.37+a.id*.13, k = Math.floor(shift), part = shift-k, seed = k*7.13+n*31.7+a.id*3.1;
  const r = hash(seed), along = (hash(seed+.7)*2-1)*w.half*.86, wall = w.half*.9;
  const inside = hash(seed+2.3) < .3;
  return { x: inside ? along : r < .62 ? along : r < .81 ? wall : -wall, z: inside ? (hash(seed+3.1)*2-1)*wall*.8 : r < .62 ? wall : along,
    y: w.front+hash(seed+1.9)*.25, lit: part < .74 };
}

// The side on which nothing may stand: fighters roll out over it, also while
// their works are being rebuilt. +1 and -1 along z, 0 for everything else.
const gateOf = (a: Actor) => a.kind !== 'airfield' ? 0 : a.side ? -1 : 1;

const settle = (t: number) => { const s = clamp(t,0,1); return s*s*(3-2*s); };
const color = (hex: number) => new T.Color(hex);
const STEEL = color(0x6d625a), RED = color(0xb8432e), PLANK = color(0xa98a62), PLANK2 = color(0x8b6c48), CRANE = color(0xe9a62b), DARK = color(0x33302e), LOAD = color(0x8d5a34);
const WHITE = color(0xe4ecf2), BLUE = color(0x2f6fd0), GREY = color(0x77858f);
const CYAN = color(0x53d3ff), PALE = color(0xc9f4ff), LAMP = color(0xffb04a);

export class Sites {
  private solid: T.InstancedMesh;
  private light: T.InstancedMesh;
  private at = new T.Vector3();
  private size = new T.Vector3();
  private turn = new T.Quaternion();
  private spin = new T.Euler();
  private matrix = new T.Matrix4();
  private shade = new T.Color();
  constructor(scene: T.Scene) {
    const box = new T.BoxGeometry(1,1,1);
    this.solid = new T.InstancedMesh(box,new T.MeshLambertMaterial(),SOLID);
    this.solid.castShadow = true;
    this.light = new T.InstancedMesh(box,new T.MeshBasicMaterial({ transparent:true, depthWrite:false, blending:T.AdditiveBlending, toneMapped:false }),LIGHT);
    this.light.renderOrder = 6;
    for (const mesh of [this.solid,this.light]) {
      mesh.frustumCulled = false;
      mesh.count = 0;
      mesh.setColorAt(0,WHITE);
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.instanceColor!.setUsage(T.DynamicDrawUsage);
      scene.add(mesh);
    }
  }

  begin() { this.solid.count = this.light.count = 0; }
  finish() {
    for (const mesh of [this.solid,this.light]) {
      mesh.visible = mesh.count > 0;
      if (!mesh.count) continue;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor!.needsUpdate = true;
    }
  }

  private put(mesh: T.InstancedMesh, max: number, x: number, y: number, z: number, sx: number, sy: number, sz: number, tint: T.Color, bright = 1) {
    if (mesh.count >= max) return;
    this.matrix.compose(this.at.set(x,y,z),this.turn,this.size.set(sx,sy,sz));
    mesh.setMatrixAt(mesh.count,this.matrix);
    mesh.setColorAt(mesh.count++,bright === 1 ? tint : this.shade.copy(tint).multiplyScalar(bright));
  }
  private box(x: number, y: number, z: number, sx: number, sy: number, sz: number, tint: T.Color, rx = 0, ry = 0, rz = 0) {
    this.turn.setFromEuler(this.spin.set(rx,ry,rz,'YXZ'));
    this.put(this.solid,SOLID,x,y,z,sx,sy,sz,tint);
  }
  private glow(x: number, y: number, z: number, sx: number, sy: number, sz: number, tint: T.Color, bright: number) {
    this.turn.identity();
    this.put(this.light,LIGHT,x,y,z,sx,sy,sz,tint,bright);
  }
  // A thin line of light between two points.
  private ray(x: number, y: number, z: number, u: number, v: number, w: number, wide: number, tint: T.Color, bright: number) {
    this.put(this.light,LIGHT,(x+u)/2,(y+v)/2,(z+w)/2,wide,this.along(u-x,v-y,w-z),wide,tint,bright);
  }
  private strut(x: number, y: number, z: number, u: number, v: number, w: number, wide: number, tint: T.Color) {
    this.put(this.solid,SOLID,(x+u)/2,(y+v)/2,(z+w)/2,wide,this.along(u-x,v-y,w-z),wide,tint);
  }
  private along(dx: number, dy: number, dz: number) {
    const n = Math.hypot(dx,dy,dz) || 1;
    this.turn.setFromUnitVectors(this.size.set(0,1,0),this.at.set(dx/n,dy/n,dz/n));
    return n;
  }

  // `x`, `y` and `z` are the middle of the plot on the ground.
  draw(a: Actor, x: number, y: number, z: number, t: number, now: number, w: Works) {
    // Everything is set up before the first course and cleared at the end.
    const up = settle(t/.05)*settle((1-t)/.045);
    if (up < .02) return;
    if (a.faction === 'kc') this.scaffold(a,x,y,z,now,w,up); else this.yard(a,x,y,z,now,w,up);
  }

  private scaffold(a: Actor, x: number, y: number, z: number, now: number, w: Works, up: number) {
    const half = Math.min(w.half+.32,a.radius-.06), LEVEL = 1.45;
    const tall = Math.min(w.top+.35,w.front+1.5)*up, bays = Math.max(2,Math.round(half*2/2.1)), step = half*2/bays, gate = gateOf(a);
    const deck = Math.max(0,Math.floor((w.front-.35)/LEVEL)), out = half+.02;
    for (let i=0;i<=bays;i++) {
      const p = -half+i*step, odd = i%2 ? .25 : 0;
      for (const [px,pz] of [[p,half],[p,-half],...(i && i < bays ? [[half,p],[-half,p]] : [])]) {
        // The corners stand clear of the runways.
        if (gate && pz === gate*half && i && i < bays) continue;
        this.box(x+px,y+(tall+odd)/2,z+pz,.11,tall+odd,.11,STEEL);
        this.box(x+px,y+.05,z+pz,.34,.1,.34,DARK);
      }
    }
    for (let l=1;l*LEVEL<tall;l++) {
      const h = y+l*LEVEL;
      for (const s of [-1,1]) {
        if (s !== gate) this.box(x,h,z+s*out,half*2+.3,.08,.08,l%2 ? RED : STEEL);
        this.box(x+s*out,h,z,.08,.08,half*2+.3,l%2 ? RED : STEEL);
      }
      // Planks lie on the level under the work and on the one below it.
      if (l > deck || l < deck-1) continue;
      for (const [n,tone] of [[0,PLANK],[1,PLANK2]] as const) {
        const o = half+.12+n*.17, slip = ((a.id*7+l*5+n*3)%5-2)*.09;
        if (gate < 1) this.box(x+slip,h+.07,z+o,half*2-.1,.05,.14,tone);
        this.box(x+o,h+.07,z+slip,.14,.05,half*2-.1,tone);
        this.box(x-o,h+.07,z-slip,.14,.05,half*2-.1,tone);
      }
    }
    // Braces across the front, one way and the other.
    const slope = Math.atan2(LEVEL,step), long = Math.hypot(LEVEL,step);
    if (gate < 1) for (let l=0;(l+1)*LEVEL<tall+.1;l++) for (let i=l%2;i<bays;i+=2)
      this.box(x-half+(i+.5)*step,y+(l+.5)*LEVEL,z+half+.06,long,.06,.06,RED,0,0,l%2 ? slope : -slope);
    if (a.radius < 4) return;
    // The crane stands behind the site. Its load follows the trolley.
    const cx = x-half*.72*(a.id%2 ? 1 : -1), cz = z-(gate || 1)*(half+.1), high = (w.top+3.1)*up, top = y+high;
    this.box(cx,y+high/2,cz,.3,high,.3,CRANE);
    for (let h=.8;h<high;h+=.95) this.box(cx,y+h,cz,.44,.1,.44,DARK);
    const yaw = (a.id%2 ? 1 : -1)*(.5+.62*Math.sin(now*.42+a.id))+(gate < 0 ? Math.PI : 0), dx = Math.sin(yaw), dz = Math.cos(yaw), reach = half*1.75;
    this.box(cx+dx*reach*.42,top+.1,cz+dz*reach*.42,.2,.24,reach*1.16,CRANE,0,yaw,0);
    this.strut(cx,top+.9,cz,cx+dx*reach*.9,top+.2,cz+dz*reach*.9,.05,DARK);
    this.strut(cx,top+.9,cz,cx-dx*reach*.5,top+.2,cz-dz*reach*.5,.05,DARK);
    this.box(cx-dx*reach*.3,top+.1,cz-dz*reach*.3,.2,.24,reach*.5,CRANE,0,yaw,0);
    this.box(cx-dx*reach*.48,top-.12,cz-dz*reach*.48,.62,.62,.5,DARK,0,yaw,0);
    this.box(cx,top+.5,cz,.42,.8,.42,RED,0,yaw,0);
    const d = reach*(.55+.32*Math.sin(now*.31+a.id*2)), drop = Math.max(.7,(high-w.front-1)*(.5+.32*Math.sin(now*.67+a.id)));
    const sway = .06*Math.sin(now*1.9+a.id), hx = cx+dx*d+sway, hz = cz+dz*d;
    this.box(hx,top-drop/2,hz,.045,drop,.045,DARK);
    this.box(hx,top-drop-.2,hz,1.15,.34,.42,LOAD,0,yaw+1.2+sway,0);
    this.box(hx,top-drop-.2,hz,.14,.4,.48,RED,0,yaw+1.2+sway,0);
    // A warning lamp on the tip.
    if (now%1.2 < .6) this.glow(cx+dx*reach,top+.3,cz+dz*reach,.24,.24,.24,LAMP,1.4);
  }

  private yard(a: Actor, x: number, y: number, z: number, now: number, w: Works, up: number) {
    const gate = gateOf(a), half = Math.min(w.half+.34,a.radius-.08), tall = (w.top+1)*up, front = y+w.front+.06, pulse = .8+.2*Math.sin(now*7+a.id);
    for (const s of [-1,1]) for (const q of [-1,1]) {
      this.box(x+s*half,y+.2,z+q*half,.62,.4,.62,GREY);
      this.box(x+s*half,y+tall/2,z+q*half,.2,tall,.2,WHITE);
      this.box(x+s*half,Math.min(front,y+tall),z+q*half,.42,.46,.42,BLUE);
      this.glow(x+s*half,y+tall+.1,z+q*half,.2,.22,.2,CYAN,1.6*pulse);
    }
    // One frame of light marks the height the work has reached, another one
    // keeps measuring everything below it.
    const frame = (h: number, bright: number, thick: number) => {
      for (const s of [-1,1]) {
        if (s !== gate) this.glow(x,h,z+s*half,half*2,thick,.07,CYAN,bright);
        this.glow(x+s*half,h,z,.07,thick,half*2,CYAN,bright);
      }
    };
    frame(front,.8*pulse*up,.06);
    frame(front,.1*up,.3);
    const wave = Math.abs((now*.55+a.id*.31)%2-1);
    frame(y+.15+wave*Math.max(.2,w.front),.28*up,.04);
    for (let n=0,all=crew(a);n<all;n++) {
      const turn = now*(.5+.07*n)+n*6.283/all+a.id, reach = half*(.62+.16*Math.sin(now*.9+n*2));
      const u = x+Math.cos(turn)*reach, v = front+1.7+.22*Math.sin(now*1.7+n*1.9), q = z+Math.sin(turn)*reach*.8, yaw = -turn, tip = .12*Math.sin(now*1.3+n);
      this.box(u,v,q,.58,.2,.42,WHITE,tip,yaw,0);
      this.box(u,v+.02,q,1.24,.06,.12,GREY,tip,yaw+.78,0);
      this.box(u,v+.02,q,1.24,.06,.12,GREY,tip,yaw-.78,0);
      this.box(u,v+.13,q,.3,.1,.26,BLUE,tip,yaw,0);
      const p = weld(a,n,now,w);
      this.glow(u,v-.14,q,.2,.08,.2,CYAN,1.3);
      if (!p.lit) continue;
      const beat = .75+.25*Math.sin(now*61+n*2);
      this.ray(u,v-.12,q,x+p.x,y+p.y,z+p.z,.03,PALE,.95*beat);
      this.ray(u,v-.12,q,x+p.x,y+p.y,z+p.z,.11,CYAN,.22*beat);
    }
  }
}

// The parts of a building that are finished give a little hop.
export const hop = (t: number) => t > .5 ? 0 : Math.sin(t/.5*Math.PI)*(1-t)*.075;
