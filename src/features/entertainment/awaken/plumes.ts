import * as T from 'three';
import { seed } from './mesh';

// Smoke that a round draws behind it. The path flown is kept as one string
// of marks and drawn as a single ribbon that faces the camera, so the trail
// never falls apart into puffs. It leaves the nozzle thin and dense and has
// no outline anywhere: the air rolls it over, spreads it and thins it out
// until nothing is left of the tail.
const ROOM = 20000, N = 128;

export type Fume = {
  // Half the width at the nozzle, what age adds to it, and how long it hangs.
  size: number; swell: number; life: number;
  tint: number; opacity: number;
  // Fire right behind the nozzle, blue when negative, and whether the trail
  // shines by itself.
  heat?: number; shine?: boolean;
  // Foam lies flat on the water it was made in.
  flat?: boolean;
  // How far behind the middle of the round, as seen on the screen, its nozzle is.
  back?: number;
  // Thins out all the way back from the round and from the first moment on,
  // instead of standing there as one white line that then goes out.
  soft?: boolean;
  // Nothing is left of the first two fifths of the way it has come.
  late?: boolean;
  // More transparent, with less grain in it, and slower to go out at its end.
  // When the round strikes, what is left of it drifts apart to all sides.
  sheer?: boolean;
  // The flame of the engine. It burns along the very path the smoke takes, so
  // the two stay in one line through every turn.
  fire?: { long: number; wide: number; tint: number };
};
// `load` is how hard the engine burnt when the nozzle went by. A mark that is
// `dim` lies over ground nobody has explored: the trail goes on, but unseen.
export interface Mark { x: number; y: number; z: number; time: number; way: number; load: number; dim?: boolean }
// `grow` is how much larger than its design the round is drawn.
interface Plume { marks: Mark[]; fume: Fume; start: number; grow: number }

// Noise that repeats without a seam: two fields with fine detail and two
// smooth ones.
const DETAIL = [[.46,.28,.17,.09],[.46,.28,.17,.09],[.6,.3,.1,0],[.6,.3,.1,0]];
function billows() {
  const data = new Uint8Array(N*N*4), roll = seed(4127);
  const layers = [4,9,19,41].map(cells => ({ cells, at:Float32Array.from({ length:cells*cells*4 },roll) }));
  const read = ({cells,at}: typeof layers[number], u: number, v: number, c: number) => {
    const x = u*cells, y = v*cells, i = Math.floor(x), j = Math.floor(y);
    const p = (x-i)**2*(3-2*(x-i)), q = (y-j)**2*(3-2*(y-j)), k = (a: number, b: number) => at[((b%cells)*cells+a%cells)*4+c];
    return (k(i,j)*(1-p)+k(i+1,j)*p)*(1-q)+(k(i,j+1)*(1-p)+k(i+1,j+1)*p)*q;
  };
  for (let i=0;i<N*N;i++) for (let c=0;c<4;c++) {
    const u = (i%N)/N, v = Math.floor(i/N)/N;
    const n = layers.reduce((sum,layer,l) => sum+(DETAIL[c][l] && read(layer,u,v,c)*DETAIL[c][l]),0);
    data[i*4+c] = 255*Math.min(1,Math.max(0,(n-.22)/.56));
  }
  const map = new T.DataTexture(data,N,N,T.RGBAFormat);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.minFilter = map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

// The ribbon is wider than the smoke looks, for its soft rims to run out in.
const SOFT = 1.8;
// How long that takes a sheer trail, in seconds, and how far it gets, in metres.
const LINGER = .3, STRAY = .2;

export class Plumes {
  private of = new WeakMap<object, Plume>();
  private list: Plume[] = [];
  private clock = 0;
  // How steeply the camera looks down.
  private cos = 1;
  private sin = 0;
  private total = 0;
  private count = 0;
  private fill = 0;
  private spot = new Float32Array(ROOM*3);
  private flow = new Float32Array(ROOM*4);
  private look = new Float32Array(ROOM*4);
  private tone = new Float32Array(ROOM*4);
  private index = new Uint16Array(ROOM*3);
  private geometry = new T.BufferGeometry();

  constructor(scene: T.Object3D) {
    for (const [name,data,size] of [['position',this.spot,3],['flow',this.flow,4],['look',this.look,4],['tone',this.tone,4]] as const)
      this.geometry.setAttribute(name,new T.BufferAttribute(data,size).setUsage(T.DynamicDrawUsage));
    this.geometry.setIndex(new T.BufferAttribute(this.index,1).setUsage(T.DynamicDrawUsage));
    const mesh = new T.Mesh(this.geometry,new T.ShaderMaterial({
      uniforms: { noise: { value: billows() } },
      vertexShader: `
        // flow: across, way flown, share of its life gone, breadth of the grain
        //       or, in a flame, how many times its own width from the nozzle
        // look: light on the rim, seconds since the nozzle, fire, how far from an end
        //       and 4 more on a sheer trail
        // tone: colour and density, which is negative on a trail that shines
        attribute vec4 flow, look, tone;
        varying vec4 f, k, c;
        void main(){ f=flow; k=look; c=tone; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `
        varying vec4 f, k, c;
        uniform sampler2D noise;
        void main(){
          float across=f.x, age=f.z;
          if(k.z>9.){
            // The flame: a white core in a coloured sheath that narrows to a
            // point where the smoke takes over.
            float s=age, lick=texture2D(noise,vec2(f.y*.35-k.y*2.,across*.3)).g-.5;
            // It leaves the nozzle no wider than that is, swells as the gas meets
            // the air and burns on in it, and is widest a third of the way out.
            float wide=mix(.34,1.,smoothstep(0.,.3,s))*pow(max(0.,1.-s),.6)*(1.+lick*.9*s);
            float r=abs(across)/max(wide,.02), edge=1.-smoothstep(.7,1.,abs(across));
            float sheath=exp(-r*r*2.6)*(1.-s*s)*edge, core=exp(-r*r*11.)*(1.-smoothstep(.12,.72,s));
            // Shock waves stand in the jet as a string of bright knots.
            core*=1.+.45*cos(f.w*5.2)*exp(-f.w*.3);
            vec3 glow=c.rgb*sheath*1.08+mix(c.rgb,vec3(1.,.97,.86),.85)*core*1.05;
            if(sheath+core<.01) discard;
            // It covers what is behind it, or it would drown in bright snow.
            gl_FragColor=vec4(min(glow,vec3(1.3)),clamp(sheath*.78+core*.6,0.,1.));
            return;
          }
          // The air rolls it over, sideways and along, the longer the more.
          float open=1.-exp(-4.*age);
          vec4 lazy=texture2D(noise,vec2(f.y*.045-k.y*.015,across*.15+f.y*.009));
          float x=across+(lazy.b-.5)*.95*open, y=f.y+(lazy.a-.5)*2.2*open;
          // Fresh smoke is drawn out along the flight. It curls once it stands.
          float drawn=texture2D(noise,vec2(f.y*.04,across*.4)).b;
          float curl=texture2D(noise,vec2(y*.13-k.y*.02,x*f.w*1.2+y*.021)).a;
          float wisp=texture2D(noise,vec2(y*.31+k.y*.03,x*f.w*2.7-y*.03)).b;
          float grain=mix(drawn,curl*.66+wisp*.34,smoothstep(0.,.28,age));
          // Dense along the middle, and gone well before the ribbon ends.
          float sheer=step(2.5,k.w);
          float rim=1.-across*across, tip=smoothstep(0.,1.,clamp(k.w-4.*sheer,0.,1.));
          float deep=exp(-x*x*3.6)*rim*rim*(3.-2.*rim);
          // A thin trail has no billows. With the full grain in it, it would come
          // apart into a row of puffs as it fades.
          float rough=mix(.16,1.,smoothstep(.35,1.25,abs(c.a)))*(1.-.2*sheer);
          float thick=deep*mix(1.,.18+1.6*grain,(.3+.55*open)*rough);
          float left=1.-age, alpha=(1.-exp(-thick*abs(c.a)*2.6))*tip*smoothstep(0.,.55+.11*sheer,left)*(1.-.15*sheer);
          if(alpha<.003) discard;
          vec3 rgb=c.rgb*(.84+.17*k.x*x+.3*(grain-.5)+.07*deep);
          float burn=abs(k.z)*exp(-k.y*30.)*(.3+.7*deep);
          vec3 fire=vec3(1.25,.6,.19)*burn+vec3(.7,.62,.4)*burn*burn*deep;
          if(k.z<0.) fire=fire.bgr;
          gl_FragColor=vec4(min(rgb+fire,vec3(1.2))*alpha,alpha*(c.a<0. ? .1 : 1.));
        }`,
      transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending,
      blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
    }));
    mesh.frustumCulled = false;
    mesh.renderOrder = 3.8;
    scene.add(mesh);
  }

  clear() { this.list.length = 0; this.of = new WeakMap(); this.total = 0; }

  // How far apart the marks may be. Many trails at once make do with fewer.
  gap(fume: Fume) { return (.26+fume.size*1.3)*(1+3*Math.max(0,this.total/(ROOM/2)-.4)); }

  has(owner: object) { return this.of.has(owner); }

  // The marks a trail has left once it comes out of the nozzle, which sits
  // on the path as well, one length of the tail behind the round.
  private shown({marks,fume,grow}: Plume): Mark[] {
    const back = (fume.back ?? 0)*grow, last = marks[marks.length-1];
    if (!back) return marks;
    let near = 0;
    for (let i=marks.length-2;i>=0;i--) {
      const m = marks[i], far = Math.hypot(last.x-m.x,(last.y-m.y)*this.cos-(last.z-m.z)*this.sin);
      if (far >= back) {
        const o = marks[i+1], k = (far-back)/(far-near || 1), mix = (a: number, b: number) => a+(b-a)*k;
        const tail = { x:mix(m.x,o.x), y:mix(m.y,o.y), z:mix(m.z,o.z), time:mix(m.time,o.time), way:mix(m.way,o.way), load:mix(m.load,o.load), dim:o.dim };
        const list = marks.slice(0,i+1), long = fume.fire ? fume.fire.long*.9*grow : back;
        // The jet leaves straight out of the nozzle and only then eases over
        // into the curve that was flown.
        const ax = last.x-tail.x, ay = last.y-tail.y, az = last.z-tail.z, length = Math.hypot(ax,ay,az) || 1;
        for (let j=i;j>=0;j--) {
          const p = list[j], d = tail.way-p.way;
          if (d >= long) break;
          const w = (1-d/long)**2, e = d/length;
          list[j] = { ...p, x:p.x+(tail.x-ax*e-p.x)*w, y:p.y+(tail.y-ay*e-p.y)*w, z:p.z+(tail.z-az*e-p.z)*w };
        }
        list.push(tail);
        return list;
      }
      near = far;
    }
    return [];
  }

  // Where the nozzle of a round is. A round that is not all the way out yet
  // gives the place it came from and how long ago that was.
  nozzle(owner: object) {
    const q = this.of.get(owner);
    if (!q) return null;
    const tail = this.shown(q).at(-1);
    return tail ? { at:tail, ago:-1 } : { at:q.marks[0], ago:this.clock-q.marks[0].time };
  }

  // The middle of a round was here `ago` seconds before now.
  trace(owner: object, fume: Fume, x: number, y: number, z: number, ago = 0, load = 1, grow = 1, dim = false) {
    const time = this.clock-ago;
    let q = this.of.get(owner), last = q?.marks.at(-1);
    // It was out of sight for a while: the trail starts again.
    if (!q || !last || time-last.time > .25) {
      q = { marks:[], fume, start:Math.random()*60, grow };
      last = undefined;
      this.of.set(owner,q);
      this.list.push(q);
    }
    const prior = q.marks.at(-2), step = last ? Math.hypot(x-last.x,y-last.y,z-last.z) : 0;
    // The last mark rides along with the nozzle until it is far enough out.
    if (last && prior && Math.hypot(last.x-prior.x,last.y-prior.y,last.z-prior.z) < this.gap(fume)) {
      last.x = x; last.y = y; last.z = z; last.time = time; last.way += step; last.load = load; last.dim = dim;
    } else if (!last || step > .01) q.marks.push({ x, y, z, time, way:(last?.way ?? q.start)+step, load, dim });
  }

  update(dt: number, pitch: number) {
    this.clock += dt;
    this.cos = Math.cos(pitch); this.sin = Math.sin(pitch);
    this.total = 0;
    for (let i=this.list.length-1;i>=0;i--) {
      const {marks,fume} = this.list[i], end = marks[marks.length-1].time, now = fume.sheer ? end : this.clock;
      let gone = 0;
      // The mark that has just faded still ends the last visible stretch.
      while (gone < marks.length-1 && now-marks[gone+1].time > fume.life) gone++;
      if (gone) marks.splice(0,gone);
      if (this.clock-end > (fume.sheer ? LINGER : fume.life)) this.list.splice(i,1);
      else this.total += marks.length;
    }
  }

  // A trail whose whole line is known: it takes the place of the one drawn
  // for this owner before. The marks go from the oldest to the nozzle.
  lay(owner: object, fume: Fume, marks: Mark[], grow = 1) {
    let q = this.of.get(owner);
    if (!q || !this.list.includes(q)) {
      q = { marks, fume, start:marks[0].way, grow };
      this.of.set(owner,q);
      this.list.push(q);
    }
    for (const m of marks) m.time = this.clock-m.time;
    q.marks = marks;
  }

  draw() {
    this.count = this.fill = 0;
    for (const q of this.list) this.ribbon(q);
    this.geometry.setDrawRange(0,this.fill);
    if (!this.fill) return;
    for (const [name,size] of [['position',3],['flow',4],['look',4],['tone',4]] as const) {
      const attr = this.geometry.getAttribute(name) as T.BufferAttribute;
      attr.clearUpdateRanges();
      attr.addUpdateRange(0,this.count*size);
      attr.needsUpdate = true;
    }
    const index = this.geometry.getIndex()!;
    index.clearUpdateRanges();
    index.addUpdateRange(0,this.fill);
    index.needsUpdate = true;
  }

  // The strip along one trail, `half` wide on either side of each mark.
  private strip(marks: readonly Mark[], from: number, flat: boolean, put: (m: Mark, at: number, light: number) => readonly [half: number, sway: number]) {
    const {spot,look,index,cos,sin} = this, n = marks.length;
    let sx = 1, sy = 0, sz = 0;
    for (let i=from;i<n;i++) {
      const m = marks[i], p = marks[Math.max(0,i-1)], o = marks[Math.min(n-1,i+1)];
      const tx = o.x-p.x, ty = o.y-p.y, tz = o.z-p.z;
      // Across the flight as the camera sees it. A round that comes straight
      // at the camera keeps the last side.
      const ax = flat ? -tz : ty*cos-tz*sin, ay = flat ? 0 : -tx*cos, az = flat ? tx : tx*sin;
      const long = Math.hypot(ax,ay,az);
      if (long > .12*Math.hypot(tx,ty,tz)) { sx = ax/long; sy = ay/long; sz = az/long; }
      const at = this.count, light = flat ? 0 : (sy*cos-sz*sin)*.88-sx*.47;
      const [half,sway] = put(m,at,light), age = look[at*4+1];
      // In a tight turn a broad trail would fold over itself on the inside, so
      // it never gets wider than the turn has room for.
      let room = 1e3;
      if (!flat && n > 4) {
        const j = Math.min(n-3,Math.max(2,i)), c = marks[j], q = marks[j-2], r = marks[j+2];
        const u1 = c.x-q.x, v1 = (c.y-q.y)*cos-(c.z-q.z)*sin, u2 = r.x-c.x, v2 = (r.y-c.y)*cos-(r.z-c.z)*sin, l1 = Math.hypot(u1,v1), l2 = Math.hypot(u2,v2);
        if (l1 > .2 && l2 > .2) room = .42*(l1+l2)/Math.max(1e-3,Math.abs(Math.atan2(u1*v2-v1*u2,u1*u2+v1*v2)));
      }
      const fits = room*(1-Math.exp(-half/room));
      this.count += 2;
      // The air carries it off and bends it slowly.
      const up = flat ? 0 : .34*age, wind = flat ? 0 : .32*age;
      for (let v=0;v<2;v++) {
        const d = (v ? fits : -fits)+sway, k = (at+v)*3;
        spot[k] = m.x+sx*d+wind; spot[k+1] = m.y+sy*d+up; spot[k+2] = m.z+sz*d;
      }
      if (i > from) {
        const e = at+1;
        index[this.fill++] = e-3; index[this.fill++] = e-2; index[this.fill++] = e-1;
        index[this.fill++] = e-1; index[this.fill++] = e-2; index[this.fill++] = e;
      }
    }
  }

  private flame({fume,start,grow}: Plume, marks: readonly Mark[]) {
    const {long,wide,tint} = fume.fire!, n = marks.length, last = marks[n-1], {flow,look,tone} = this;
    if (last.load < .05 || last.dim) return;
    const reach = long*grow*(.3+.7*last.load)*(1+.13*Math.sin(this.clock*61+start)+.07*Math.sin(this.clock*97+start*3));
    let from = n-1;
    while (from > 0 && last.way-marks[from].way < reach) from--;
    if (this.count+(n-from)*2 > ROOM) return;
    this.strip(marks,from,false,(m,at) => {
      for (let v=0;v<2;v++) {
        const k = (at+v)*4;
        flow[k] = v*2-1; flow[k+1] = m.way; flow[k+2] = (last.way-m.way)/reach; flow[k+3] = (last.way-m.way)/(wide*grow);
        look[k] = 0; look[k+1] = last.time-m.time; look[k+2] = 10; look[k+3] = 1;
        tone[k] = (tint>>16)/255; tone[k+1] = ((tint>>8)&255)/255; tone[k+2] = (tint&255)/255; tone[k+3] = 1;
      }
      return [wide*grow*(.6+.4*last.load),0];
    });
  }

  private ribbon(q: Plume) {
    const {fume,start} = q, marks = this.shown(q), n = marks.length;
    if (n < 2 || this.count+n*2 > ROOM) return;
    const {swell,life,tint,opacity,heat = 0,shine,soft,late,sheer,flat = false,fire} = fume, size = fume.size*q.grow, {flow,look,tone} = this;
    const r = (tint>>16)/255, g = ((tint>>8)&255)/255, b = (tint&255)/255, fineness = 1/(size+swell*.6+.12);
    // Smoke is as old as the time since the nozzle went by.
    const last = marks[n-1], end = q.marks[q.marks.length-1].time, now = this.clock-(end-last.time);
    // From the strike on all of a sheer trail goes out together.
    const since = sheer ? this.clock-end : 0, out = Math.min(1,since/LINGER), apart = (STRAY+swell*3)*q.grow*out*(2-out);
    const spent = (m: Mark) => { const t = Math.min(1,Math.max(0,now-since-m.time)/life); return t+(1-t)*out**1.7; };
    const broad = (m: Mark) => {
      const t = spent(m);
      return size*(.5+Math.min(1,t*life*9)*.5)+swell*(1-Math.exp(-3*t));
    };
    // Both ends are round once the round that drew the trail is gone.
    const full = last.way-start || 1, loose = Math.min(1,(this.clock-end)*5), first = broad(marks[0])*2.4, final = broad(last)*2.4*loose;
    this.strip(marks,0,flat,(m,at,light) => {
      const age = Math.max(0,now-m.time), t = spent(m), open = 1-Math.exp(-3*t);
      const wide = broad(m), half = wide*SOFT*(1+(.13*Math.sin(m.way*1.1)+.08*Math.sin(m.way*2.7))*open)+apart*(1+.45*Math.sin(m.way*1.9));
      // The same smoke in more room is thinner.
      const thin = (size/Math.max(size,wide))**.45*Math.min(1.15,.3+.7*m.load);
      const rim = Math.min((m.way-start)/first,final > 0 ? (last.way-m.way)/final : 1);
      // Fire turns into smoke along its length, not before.
      const come = Math.min(1,(m.way-start)/full), pale = m.dim ? 0 : (soft ? (1-t)**.6*(.42+.58*come) : 1)*(late ? T.MathUtils.smoothstep(come,.27,.63) : 1);
      const born = fire ? Math.max(loose,Math.min(1,Math.max(0,(last.way-m.way)/(fire.long*q.grow)-.12)*1.5)) : 1;
      for (let v=0;v<2;v++) {
        const k = (at+v)*4;
        flow[k] = v*2-1; flow[k+1] = m.way*fineness; flow[k+2] = t; flow[k+3] = .15*half*fineness+.04;
        look[k] = light; look[k+1] = age; look[k+2] = heat*Math.min(1,m.load); look[k+3] = Math.min(1,rim)+(sheer ? 4 : 0);
        tone[k] = r; tone[k+1] = g; tone[k+2] = b; tone[k+3] = (shine ? -opacity : opacity)*born*thin*pale;
      }
      return [half,flat ? 0 : (Math.sin(m.way*.61)+.6*Math.sin(m.way*1.37))*(swell*.24*open+apart*.4)];
    });
    if (fire && this.clock-end < .02) this.flame(q,marks);
  }
}
