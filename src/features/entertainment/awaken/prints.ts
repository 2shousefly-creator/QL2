import * as T from 'three';
import { clamp, isShip, stature, type Kind } from './arsenal';
import { STEP, alive, type Battle } from './battle';
import { glsl, type Rgb } from './biomes';
import type { Biome, Field } from './fields';
import { DEPTH, EXTENT, OVER, fogFragment, fogVertex, type Shared } from './terrain';

// Where vehicles and men have been: ruts of tracks and tyres and the prints of
// boots, in snow, in sand and in the mud along the water and on bare earth.
// Grass and bridges keep none. Each print fades on its own and has gone half a
// minute after it was made.
//
// A trail is made of stretches, a few metres long and shorter through a bend.
// One stretch is one instance with a strip on each side, so the ground between
// two ruts costs nothing. What a strip shows is worked out from the way that
// has been covered, link by link or step by step, and not drawn one by one.
const MOST = 4096, LIVE = 260, MAX = MOST+LIVE;
const LONG = 3, BEND = .13, FRESH = 6, GONE = 30;
// Further from the water's edge the ground is dry.
const DAMP = 9;

const TRACK = 0, TYRE = 1, BOOT = 2;
// Middle and half the breadth of one rut and how far behind the middle of the
// vehicle it is left, all measured where the models touch the ground.
type Rut = readonly [kind: number, middle: number, half: number, behind: number];
const RUTS: Partial<Record<Kind, Rut>> = {
  t90:[TRACK,.905,.185,1.2], shilka:[TRACK,.635,.125,.95], xcb01:[TRACK,.605,.125,.88],
  abrams:[TRACK,.925,.21,1.4], bradley:[TRACK,.6,.11,.88],
  xtc02:[TYRE,.51,.11,.64], pth152:[TYRE,.695,.145,1.44], jammer:[TYRE,.6,.13,1.26], scud:[TYRE,.756,.17,1.7], truck:[TYRE,.54,.09,.95],
  jltv:[TYRE,.5,.11,.71], himars:[TYRE,.795,.155,1.53], laser:[TYRE,.585,.105,1.03], c4isr:[TYRE,.6,.12,1.26], eagle:[TYRE,.69,.13,2.62],
};
export const tracked = (k: Kind) => RUTS[k]?.[0] === TRACK;
const FEET: Rut = [BOOT,.105,.105,0], VAN: Rut = [TYRE,.5,.1,.7];

// Colour at the bottom of a rut and of what it has pushed up beside it, and how
// much of the ground either hides.
const TONES: Record<Biome, readonly [low: Rgb, high: Rgb, hide: number]> = {
  snow:[[.24,.315,.47],[.95,.98,1.03],.84],
  desert:[[.25,.135,.062],[.95,.7,.44],.76],
  que:[[.05,.034,.019],[.25,.17,.095],.86],
  jungle:[[.05,.034,.019],[.25,.17,.095],.86],
  plains:[[.062,.042,.024],[.29,.2,.115],.86],
};

interface Trail { x: number; z: number; y: number; yaw: number; time: number; way: number; soft: number;
  // The latest place, and when the actor was last seen to move.
  px: number; pz: number; pyaw: number; pway: number; psoft: number; moved: number; long: number; seen: number; rut: Rut; fit: number }

export class Prints {
  private geo = new T.InstancedBufferGeometry();
  private from = this.attribute('from',4);
  private to = this.attribute('to',4);
  // When and after what way each end was made.
  private made = this.attribute('made',4);
  private form = this.attribute('form',3);
  private soft = this.attribute('soft',2);
  private all = [this.from,this.to,this.made,this.form,this.soft];
  private now = { value:0 };
  private trails = new Map<number, Trail>();
  private next = 0;
  private used = 0;
  private frame = 0;
  private open: boolean;

  private attribute(name: string, size: number) {
    const attr = new T.InstancedBufferAttribute(new Float32Array(MAX*size),size).setUsage(T.DynamicDrawUsage);
    this.geo.setAttribute(name,attr);
    return attr;
  }

  constructor(scene: T.Object3D, private field: Field, guide: T.Texture, shared: Shared) {
    const {biome} = field, [low,high,hide] = TONES[biome];
    this.open = biome === 'snow' || biome === 'desert';
    // Across, along and which of the two strips.
    this.geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1].flatMap((_,k) => [[-1,0],[1,0],[-1,1],[1,1]].flatMap(([u,v]) => [u,v,k*2-1])),3));
    this.geo.setIndex([0,2,1,1,2,3, 4,6,5,5,6,7]);
    this.geo.instanceCount = 0;
    const mat = new T.ShaderMaterial({
      defines:{ ...this.open ? { OPEN:'' } : {}, ...biome === 'snow' ? { SNOW:'' } : {} },
      transparent:true, depthWrite:false, ...OVER, side:T.DoubleSide, blending:T.CustomBlending, blendSrc:T.OneFactor, blendDst:T.OneMinusSrcAlphaFactor,
      uniforms:{ ...shared, guide:{ value:guide }, now:this.now },
      vertexShader: fogVertex + `
        attribute vec4 from, to, made;
        attribute vec3 form;
        attribute vec2 soft;
        uniform float now;
        // u, way in half breadths or steps, age and how well the ground takes it
        varying vec4 at;
        // Metres a step and half a strip, which strip, and what made it.
        flat varying vec4 mold;
        varying vec2 turn;
        void main(){
          vec4 p=mix(from,to,position.y);
          float s=sin(p.z), c=cos(p.z), k=position.y, wide=form.y*1.55;
          at=vec4(position.x*1.55,mix(made.y,made.w,k),now-mix(made.x,made.z,k),mix(soft.x,soft.y,k));
          mold=vec4(distance(from.xy,to.xy)/max(made.w-made.y,.001),form.y,position.z,form.z);
          turn=vec2(s,c);
          float off=position.z*form.x+position.x*wide;
          // Nothing is left of the old ones.
          if(now-made.z>${GONE}.) off=0.;
          mapXZ=p.xy+vec2(c,-s)*off;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(mapXZ.x,p.w+.025,mapXZ.y,1.);
          gl_Position.z-=p.w>.01 ? .006*gl_Position.w : 0.;
        }`,
      fragmentShader: fogFragment + `
        uniform sampler2D guide, noise;
        varying vec4 at;
        flat varying vec4 mold;
        varying vec2 turn;
        void main(){
          float left=1.-smoothstep(${FRESH}.,${GONE}.,at.z), u=at.x, k=at.w;
          if(left<=0.) discard;
          vec3 grit=texture2D(noise,mapXZ/2.7).rgb;
          #ifndef OPEN
            // Bare earth takes a print as well, only not as deep.
            float bare=texture2D(guide,vec2(mapXZ.x/${(EXTENT*2).toFixed(1)}+.5,.5-mapXZ.y/${(DEPTH*2).toFixed(1)})).r;
            k=max(k,smoothstep(.42,.72,bare+(grit.r-.5)*.4)*.7);
          #endif
          float rice=smoothstep(1.2,1.8,k);
          k=min(k,1.);
          if(k<.02) discard;
          // Depth of the print and height of its rim, and how the ground falls
          // across and along it.
          float deep=0., rim=0., du=0., dv=0., fine=fwidth(u);
          if(mold.w<1.5){
            float v=at.y+(grit.r-.5)*.5, a=abs(u)+(grit.g-.5)*.34;
            float soft=max(.16,fine);
            deep=1.-smoothstep(1.-soft,1.+soft*.6,a);
            // What the wheel pushes aside lies in crumbs, thicker here than there.
            rim=smoothstep(.95,1.12,a)*(1.-smoothstep(1.12,1.5,a))*(.35+1.1*smoothstep(.35,.65,grit.b));
            du=sign(u)*(smoothstep(.72,1.,a)*(1.-smoothstep(1.,1.16,a))-rim*.5);
            // The links of a track press bar after bar into the ground, broken
            // where the guides run. A tyre leaves slanted lugs and a rib.
            float bars=mold.w<.5 ? v*1.55 : v*1.25+abs(u)*.55, clear=1.-smoothstep(.28,.62,fwidth(bars));
            float w=fract(bars)-.5, bar=smoothstep(.34,.2,abs(w));
            float solid=mold.w<.5 ? 1.-.8*smoothstep(.15,.07,abs(abs(u)-.42)) : smoothstep(.08,.16,abs(u));
            deep*=mix(.86,.62+.46*bar*solid,clear)*(.8+.4*smoothstep(.3,.6,grit.b));
            dv=sign(w)*smoothstep(.13,.2,abs(w))*smoothstep(.42,.3,abs(w))*solid*clear*(1.-smoothstep(.8,.95,a))*.8;
          } else {
            // One foot after the other, half a step apart, none quite in line.
            float n=at.y+.25*mold.z, step_=floor(n), r=fract(sin(step_*12.99+mold.z*4.1)*437.58), y=(fract(n)-.5)*mold.x/mold.y, x=u+(r-.5)*.3+mold.z*.13*y;
            float ball=length(vec2(x/.62,(y-.42)/.86)), heel=length(vec2(x/.5,(y+.88)/.5)), a=min(ball,heel), soft=max(.14,fine*1.4);
            deep=1.-smoothstep(1.-soft,1.+soft,a);
            rim=smoothstep(.98,1.2,a)*(1.-smoothstep(1.2,1.6,a))*.55*smoothstep(.3,.7,grit.b);
            du=sign(x)*smoothstep(.6,1.,a)*(1.-smoothstep(1.,1.3,a))*min(1.,abs(x)*2.2);
            dv=sign(y+.2)*smoothstep(.7,1.,a)*(1.-smoothstep(1.,1.3,a))*min(1.,abs(y)*.7);
            #ifdef SNOW
              // The toe drags a groove in deep snow.
              deep=max(deep,.42*smoothstep(.3,.1,abs(x))*smoothstep(1.,1.5,y)*smoothstep(3.2,1.6,y));
            #endif
          }
          // The low sun in the west lights the far side of a rut.
          vec2 fall=du*vec2(turn.y,-turn.x)+dv*turn;
          float light=clamp(1.+dot(fall,vec2(.8,-.6))*.95,.38,1.7);
          float wear=left*(.72+.56*grit.b)*k, low=min(1.,deep*wear*1.1), high=rim*wear*(.35+.65*grit.r);
          vec3 c=mix(${glsl(high)},${glsl(low)}*(.86+.3*grit.r),low/max(low+high,.001))*light;
          // Only as long as somebody sees the place.
          float cover=min(1.,low+high*.7)*${hide.toFixed(2)};
          if(rice>0.) {
            // Stalks lie flat on both sides of the rut and show their pale undersides.
            float lane=smoothstep(1.5,.95,abs(u)+(grit.g-.5)*.5)*left*(mold.w<1.5 ? .78 : .5);
            c=mix(c,mix(vec3(.44,.4,.16),vec3(.12,.09,.04),low*.6)*(.7+.6*grit.b)*light,rice);
            cover=mix(cover,max(cover*.8,lane),rice);
          }
          cover*=smoothstep(.4,.95,veil(vec3(1.)).g);
          if(cover<.008) discard;
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
          gl_FragColor=vec4(gl_FragColor.rgb*cover,cover);
        }`,
    });
    const mesh = new T.Mesh(this.geo,mat);
    mesh.frustumCulled = false;
    // Beneath every wound, the water and all shadows.
    mesh.renderOrder = -3.55;
    scene.add(mesh);
  }

  // How well the ground takes a print, not counting bare earth.
  yields(x: number, z: number) {
    const {field} = this, {soil} = field;
    // Rice is pressed into the mud it grows in, which 2 stands for.
    if (soil && soil.depth(x,z) > .15) return 2;
    if (!field.wet) return this.open ? 1 : 0;
    const bank = field.bank(x,z);
    if (bank < .25) return -1;
    // The ramps of a bridge are planks as well.
    if (bank < 2.2 && field.crossed(z)) return -1;
    return this.open ? 1 : clamp(1-(bank-1)/(DAMP-1),0,1);
  }

  private write(i: number, t: Trail) {
    const h = this.field.height(t.px,t.pz), [kind,middle,half] = t.rut;
    this.from.setXYZW(i,t.x,t.z,t.yaw,t.y);
    this.to.setXYZW(i,t.px,t.pz,t.pyaw,h);
    this.made.setXYZW(i,t.time,t.way,t.moved,t.pway);
    this.form.setXYZ(i,middle*t.fit,half*t.fit,kind);
    this.soft.setXY(i,t.soft,t.psoft);
    return h;
  }
  // The stretch is done and the next one starts where it ends.
  private lay(t: Trail) {
    if (t.long > .04) {
      const i = LIVE+this.next, h = this.write(i,t);
      this.next = (this.next+1)%MOST;
      this.used = Math.max(this.used,i+1);
      for (const attr of this.all) attr.addUpdateRange(i*attr.itemSize,attr.itemSize);
      t.y = h;
    }
    t.x = t.px; t.z = t.pz; t.yaw = t.pyaw; t.way = t.pway; t.soft = t.psoft; t.time = t.moved; t.long = 0;
  }

  update(b: Battle, delay: number, scale: number) {
    const now = this.now.value = b.time+delay, part = delay/STEP, {trails,field} = this, frame = ++this.frame;
    let live = 0;
    for (const a of b.actors) {
      const {spec} = a;
      if (!spec.speed || spec.air || isShip(a.kind) || !alive(a)) continue;
      const man = spec.group === 0, rut = man ? FEET : RUTS[a.kind] ?? VAN;
      const yaw = a.oldYaw+(a.yaw-a.oldYaw)*part, fit = stature(a.kind,scale)*a.giant, back = rut[3]*fit;
      const x = a.oldX+(a.x-a.oldX)*part-Math.sin(yaw)*back, z = a.oldZ+(a.z-a.oldZ)*part-Math.cos(yaw)*back;
      let t = trails.get(a.id);
      const d = t ? Math.hypot(x-t.px,z-t.pz) : 0;
      // Out of sight for a while, dropped by an aircraft or gone round in one go.
      if (!t || d > 3) {
        if (t) this.lay(t);
        const soft = Math.max(0,this.yields(x,z));
        trails.set(a.id,t = { x, z, y:field.height(x,z), yaw, time:now, way:Math.random(), soft, px:x, pz:z, pyaw:yaw, pway:0, psoft:soft, moved:now, long:0, seen:frame, rut, fit });
        t.pway = t.way;
        continue;
      }
      t.seen = frame;
      if (d > .012) {
        const soft = this.yields(x,z);
        // Whoever wades, hangs on a rope or hides from the player leaves nothing.
        if (soft < 0 || a.wading || a.rope || a.hidden && a.side) {
          this.lay(t);
          Object.assign(t,{ x, z, y:field.height(x,z), yaw, time:now, soft:Math.max(0,soft), px:x, pz:z, pyaw:yaw, psoft:Math.max(0,soft), moved:now });
          continue;
        }
        // The next stretch starts afresh after a halt, or it would fade as a whole.
        if (now-t.moved > .8) { this.lay(t); t.time = now; }
        // A step is as long as the legs of the model make it.
        const step = man ? clamp(.72+spec.speed/fit*.44,.8,2.05)*fit : rut[2]*fit;
        // The bearing only ever turns the short way.
        const bend = Math.atan2(Math.sin(yaw-t.yaw),Math.cos(yaw-t.yaw));
        t.px = x; t.pz = z; t.pyaw = t.yaw+bend; t.pway += d/step; t.psoft = soft; t.moved = now; t.long += d; t.fit = fit;
        if (t.long > (a.ground > .02 ? .9 : LONG) || Math.abs(bend) > BEND && t.long > .2) this.lay(t);
      }
      if (t.long > .04 && live < LIVE) this.write(live++,t);
    }
    // The last bit of a trail stays when its owner is gone.
    for (const [id,t] of trails) if (t.seen !== frame) { this.lay(t); trails.delete(id); }
    // The strips that are not in use lie on one spot, out of sight.
    for (let i=live;i<LIVE;i++) if (this.made.getZ(i) > -99) this.made.setZ(i,-999); else break;
    for (const attr of this.all) { attr.addUpdateRange(0,Math.min(LIVE,live+LIVE*Number(attr === this.made))*attr.itemSize); attr.needsUpdate = true; }
    this.geo.instanceCount = this.used || live;
  }
}
