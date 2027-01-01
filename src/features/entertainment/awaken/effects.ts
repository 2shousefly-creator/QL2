import * as T from 'three';
import { Cataclysm } from './cataclysm';
import { GUARD, LAUNCH_TIME, SPECS, clamp, gunOf, heading, isShip, stature, world, type Gun, type Kind, type Point } from './arsenal';
import { PITCH } from './view';
import type { Shared } from './terrain';
import type { Muzzle } from './motion';
import { aimHeight, alive, emerge, flight, moment, plain, running, visible, elevation, STEP, type Actor, type Battle, type Impact, type Shot } from './battle';
import { paintCanvas, seed } from './mesh';
import { Plumes, type Fume, type Mark } from './plumes';
import type { Soil } from './biomes';
import { SHUTTER, MISSILES, Missiles, caliber, lengthOf, makeOf, type Shell } from './missiles';
import { HALF, OPENING, airtime, craneAt, ease, glowOf, passed, poseOf, spotAt, still, wake, works } from './warhead';
import { bendOf, burning, climb, ignition, launching, progress, travel } from './ballistics';
import { EJECT, HANG, IGNITION, level, pathAt, when } from './ballistic';
import { HALVES, poised, seated, tubeOf, unseen, type Flight } from './launcher';
import { isStone, type Card } from './nature';
import type { Block } from './landscape';
import type { Smash } from './litter';
import type { Biome } from './fields';
import { crew, weld, type Works } from './sites';
import type { Scar, Scars } from './scars';
import { OUTLINE, SIDES, measure, octagon } from './outline';
import { Debris, Volumes, type Cloud, type Volume } from './volumes';
import { Forcefields } from './forcefield';
import type { Coat } from './sheath';

const MAX = 1650;
// How high the needle on the aerial of the space system stands.
const AERIAL = 4.5;
const SHAPES = 14;
const CLOUD = 0, HALO = 1, FIRE = 2, BEAM = 3, WAVE = 4, CRATER = 5, SPARK = 6, TRACK = 7, FRONT = 8, ARC = 9,
  // A spark in flight, a lump of earth or stone and a leaf.
  // And the streak a tracer leaves on film: as broad in front as behind.
  NEEDLE = 10, CLOD = 11, LEAF = 12, TRACE = 13;

// Noise is evaluated once, never per-fragment on a phone. Most of the sprites
// are drawn with normal alpha. Hot particles add light in the same draw call.
function sprites() {
  const n = 128, ctx = paintCanvas(SHAPES * n, n);
  const data = ctx.createImageData(SHAPES * n, n);
  const random = seed(739);
  const field = Float32Array.from({ length: 128 * 128 }, random);
  const at = (x: number, y: number) => field[(x & 127) + (y & 127) * 128];
  function noise(x: number, y: number) {
    const i = Math.floor(x), j = Math.floor(y);
    const u = x - i, v = y - j;
    return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) +
      (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
  }
  for (let i = 0; i < n * n; i++) {
    const x = (i % n + .5) / n * 2 - 1, y = (Math.floor(i / n) + .5) / n * 2 - 1;
    const r = Math.hypot(x, y);
    const fbm = noise(x * 3, y * 3) * .46 + noise(x * 7, y * 7) * .3 +
      noise(x * 17, y * 17) * .16 + noise(x * 41, y * 41) * .08;
    // Loose earth, snow and spray: a soft lump without any grain in it.
    const roll = noise(x * 2.3 + 40, y * 2.3 + 40) * .68 + noise(x * 5.1 + 60, y * 5.1 + 60) * .32, puff = Math.max(0, .92 - r - .55 * (roll - .5));
    const billow = r + .68 * (fbm - .47);
    const radial = Math.max(0, 1 - r);
    const alpha = [
      Math.min(1, puff * 1.7) ** 1.5 * Math.min(1, radial * 5),
      radial ** 3.2,
      Math.max(0, .83 - billow) * 2.8 * Math.min(1, radial * 7),
      Math.max(0, 1 - Math.abs(y)) ** 1.6 * Math.max(0, 1 - Math.abs(x) ** 5),
      Math.exp(-Math.abs(r - .82 + (fbm - .5) * .05) * 22),
      Math.max(0, 1 - billow) ** 1.6 * Math.min(1, radial * 8),
      Math.min(1,radial*1.7) ** 1.6,
      Math.abs(x) < .91 && Math.abs(y) < .92 ? (.34 + fbm) * (.6 + .4 * Math.cos(y * 12)) : 0,
    ];
    // The head of a spark is on the right. Its tail thins out behind it.
    const run = (x+1)*.5, tail = run < .9 ? (run/.9)**1.7 : Math.max(0,1-(run-.9)/.1), slim = .1+.34*run;
    alpha[NEEDLE] = Math.exp(-((y/slim)**2)*1.6)*tail*Math.min(1,(1-Math.abs(y))*8);
    const fade = run < .95 ? (run/.95)**1.15 : Math.max(0,1-(run-.95)/.05);
    alpha[TRACE] = Math.exp(-((y/.3)**2)*1.6)*fade*Math.min(1,(1-Math.abs(y))*8);
    const turn = Math.atan2(y,x), rough = noise(9+Math.cos(turn)*1.7,9+Math.sin(turn)*1.7)*.62+noise(30+Math.cos(turn)*4.3,30+Math.sin(turn)*4.3)*.3;
    alpha[CLOD] = Math.min(1,Math.max(0,(.42+rough*.62-r)*9));
    // The front of a wave on its way to the right.
    alpha[FRONT] = Math.exp(-(((Math.hypot(x+1.6,y*1.15)-2.2)*7)**2))*Math.max(0,1-Math.abs(y))**.7;
    const rib = Math.abs(y)/Math.max(.02,.5*Math.sqrt(Math.max(0,1-x*x))*(1-.35*x));
    alpha[LEAF] = Math.min(1,Math.max(0,(1-rib)*5));
    for (let s = 0; s < SHAPES; s++) {
      if (s === ARC) continue;
      const k = ((Math.floor(i / n) * SHAPES + s) * n + i % n) * 4;
      const light = 255 * (s === CLOD ? .66+.5*fbm-.36*y-.22*x : s === LEAF ? .8-.3*y+(Math.abs(y) < .06 ? .2 : 0) : .84 + .26 * roll - .1 * y);
      data.data[k] = data.data[k + 1] = data.data[k + 2] = s === CLOUD || s === CLOD || s === LEAF ? Math.min(255,light) : 255;
      data.data[k + 3] = 255 * alpha[s];
    }
  }
  ctx.putImageData(data, 0, 0);
  // Forked electricity from the left edge to the right one.
  ctx.save();
  ctx.translate(ARC*n,0);
  // Its round ends would spill over into the picture next to it.
  ctx.beginPath(); ctx.rect(0,0,n,n); ctx.clip();
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const [w,alpha] of [[17,.16],[8,.4],[3,1]] as const) {
    const roll = seed(17);
    ctx.lineWidth = w; ctx.strokeStyle = `rgba(255,255,255,${alpha})`;
    ctx.beginPath(); ctx.moveTo(2,64);
    for (let i=1;i<11;i++) ctx.lineTo(i*11.4,64+(roll()-.5)*50*(1-Math.abs(i/11-.5)*1.4));
    ctx.lineTo(126,64); ctx.stroke();
    ctx.lineWidth = w*.6; ctx.beginPath(); ctx.moveTo(46,58); ctx.lineTo(62,34); ctx.lineTo(80,26); ctx.moveTo(74,70); ctx.lineTo(90,94); ctx.lineTo(104,98); ctx.stroke();
  }
  ctx.restore();
  // What is painted in each square, see `outline.ts`.
  const {data:dots} = ctx.getImageData(0,0,SHAPES*n,n), hull = new Float32Array(SHAPES*SIDES);
  for (let s=0;s<SHAPES;s++) measure(hull,s*SIDES,n,(x,y) => dots[(y*SHAPES*n+s*n+x)*4+3] > 0);
  const tex = new T.CanvasTexture(ctx.canvas);
  tex.generateMipmaps = false;
  tex.minFilter = T.LinearFilter;
  return { tex, hull:Array.from({ length:SHAPES*2 },(_,i) => new T.Vector4().fromArray(hull,i*4)) };
}

class Sprites {
  private geo = new T.InstancedBufferGeometry();
  private coords = this.attribute('centerScale');
  private style = this.attribute('spriteStyle');
  private tint = this.attribute('tint');
  // For whatever is long and thin: which way it lies and how long it is, in
  // space and not on the screen. The last figure says whether there is one.
  private axis = this.attribute('axis');
  private length = 0;
  private attribute(name: string) {
    const attr = new T.InstancedBufferAttribute(new Float32Array((MAX + 1500) * 4), 4);
    attr.setUsage(T.DynamicDrawUsage);
    this.geo.setAttribute(name, attr);
    return attr;
  }

  constructor(scene: T.Object3D) {
    octagon(this.geo);
    const {tex,hull} = sprites();
    const mat = new T.ShaderMaterial({
      uniforms: { atlas: { value: tex }, hull: { value: hull } },
      vertexShader: `
        attribute vec4 centerScale, spriteStyle, tint, axis;
        varying vec2 tex;
        varying vec4 color;
        varying float luminous;
        uniform vec4 hull[${SHAPES*2}];
        ${OUTLINE}
        void main() {
          int s=int(mod(spriteStyle.z,20.)+.5)*2;
          vec2 at=corner(hull[s],hull[s+1]), on=at*.5;
          float a=spriteStyle.y, unit=length(modelViewMatrix[0].xyz);
          vec2 size=vec2(centerScale.w,spriteStyle.x), q=mat2(cos(a),sin(a),-sin(a),cos(a))*(on*size);
          vec4 p=modelViewMatrix*vec4(centerScale.xyz,1.);
          bool level=projectionMatrix[3][3]>.5;
          if(axis.w>.5) {
            // A line from one point in space to another, seen from any side.
            // It gets shorter as it turns towards the camera and has round
            // ends, so that a spot of light is left when it points right at it.
            vec4 a0=modelViewMatrix*vec4(centerScale.xyz-axis.xyz*.5,1.), a1=modelViewMatrix*vec4(centerScale.xyz+axis.xyz*.5,1.);
            vec2 s=level ? a1.xy-a0.xy : a1.xy/max(.05,-a1.z)-a0.xy/max(.05,-a0.z);
            float l=length(s);
            s=l>1e-5 ? s/l : vec2(1.,0.);
            p=mix(a0,a1,on.x+.5);
            p.xy+=(s*on.x*.5*abs(spriteStyle.x)+vec2(-s.y,s.x)*on.y*spriteStyle.x)*unit;
          }
          else if(spriteStyle.z>3.5 && (spriteStyle.z<5.5 || abs(spriteStyle.z-7.)<.5))
            p+=modelViewMatrix*vec4(q.x,0.,q.y,0.);
          else {
            p.xy+=q*unit;
            // A glow faces the camera, so its lower half would end in a
            // straight line where it runs into the ground. Those corners
            // come forward along the line of sight until they clear it.
            vec2 u=vec2(sin(a),cos(a))*size*.5;
            float sunk=spread(at,max(vec4(0.),.12-centerScale.y-vec4(-u.x-u.y,u.x-u.y,u.x+u.y,u.y-u.x)*viewMatrix[1][1]))*unit/max(.2,viewMatrix[1][2]);
            // Never past the camera, that would turn them upside down.
            if(level) p.z+=sunk; else p.xyz*=1.-min(.5,sunk/max(.05,-p.z));
          }
          tex=vec2((on.x+.5+mod(spriteStyle.z,20.))/${SHAPES}.,on.y+.5);
          gl_Position=projectionMatrix*p;
          color=tint;
          luminous=spriteStyle.w;
        }`,
      fragmentShader: `
        varying vec2 tex;
        varying vec4 color;
        varying float luminous;
        uniform sampler2D atlas;
        void main() {
          vec4 s=texture2D(atlas,tex);
          float a=s.a*color.a;
          gl_FragColor=vec4(s.rgb*color.rgb*a,a*(1.-luminous));
        }`,
      // What lies on the ground is seen from its other side.
      side: T.DoubleSide, forceSinglePass: true,
      transparent: true, depthWrite: false, blending: T.CustomBlending,
      blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
    });
    const mesh = new T.Mesh(this.geo, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 4;
    scene.add(mesh);
  }

  // A line `long` metres along the direction u, v, w around its middle.
  line(s: number, x: number, y: number, z: number, u: number, v: number, w: number, long: number, wide: number, color: number, alpha: number, glow = 0) {
    const i = this.length;
    this.draw(s,x,y,z,long,wide,0,color,alpha,glow);
    if (this.length > i) this.axis.setXYZW(i,u*long,v*long,w*long,1);
  }

  draw(s: number, x: number, y: number, z: number, w: number, h: number, spin: number, color: number, alpha: number, glow = 0) {
    if (alpha < .01 || this.length >= this.coords.count) return;
    const i = this.length++;
    this.coords.setXYZW(i, x, y, z, w);
    this.axis.setW(i, 0);
    this.style.setXYZW(i, h, spin, s, glow);
    this.tint.setXYZW(i, (color >> 16) / 255, ((color >> 8) & 255) / 255, (color & 255) / 255, alpha);
  }

  flush() {
    this.geo.instanceCount = this.length;
    for (const attr of [this.coords, this.style, this.tint, this.axis]) {
      attr.clearUpdateRanges();
      attr.addUpdateRange(0, this.length * 4);
      attr.needsUpdate = true;
    }
    this.length = 0;
  }
}

const fresh = () => ({
  x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, turn: 0, age: 0, life: 0,
  shape: 0, size: 0, growth: 0, wide: 0, color: 0, opacity: 0, glow: 0, gravity: 0,
  // Which way a jet points in space. It starts where it was placed.
  ux: 0, uy: 0, uz: 0,
  // Races out at first and slows down.
  rush: false,
});
// Shapes numbered from here lie flat on the ground.
const FLAT = 20;
// What each kind of round leaves in the air. Missiles bring their own.
const FUMES = {
  // A thread of it joins the muzzle to the target for a moment and tells who
  // fired at whom. White, thin and faint: smoke, never a beam.
  howitzer: { back:.3, size:.09, swell:.16, life:.78, tint:0xe6e1d8, opacity:.46 },
  naval: { back:.25, size:.085, swell:.14, life:.69, tint:0xe8e4dc, opacity:.43 },
  cannon: { back:.3, size:.075, swell:.12, life:.72, tint:0xe9e5dd, opacity:.42 },
  // Air torn open by a slug at seven times the speed of sound.
  pulse: { back:.6, size:.07, swell:.18, life:.48, tint:0xdcebf6, opacity:.55 },
  torpedo: { size:.09, swell:.26, life:1.9, tint:0xe6f4fa, opacity:.42, flat:true },
  // The nuclear missile: a column of smoke that stands over the whole field.
  doom: { size:1, swell:1.9, life:4.5, tint:0xdfd8cc, opacity:1.5, heat:1.7, fire:{ long:9, wide:1.45, tint:0xff7420 } },
  // Ballistic missiles: a thick white rope of smoke that stands over the field
  // long after they have gone, a little purple where the propellant is solid.
  scud: { size:.4, swell:1.05, life:6.2, tint:0xf0e9dd, opacity:1.65, heat:1.2, fire:{ long:5.4, wide:.62, tint:0xff7a26 } },
  eagle: { size:.3, swell:.82, life:5.6, tint:0xf2eff6, opacity:1.65, heat:1, fire:{ long:5.8, wide:.5, tint:0xffb05a } },
  // A burning fragment thrown out of an explosion.
  ember: { size:.028, swell:.24, life:.3, tint:0x8a8178, opacity:.26, heat:.9 },
  // Magnesium flares and smoke grenades on their way.
  flare: { size:.06, swell:.3, life:.9, tint:0xf0ece4, opacity:.7, heat:.6 },
  canister: { size:.03, swell:.14, life:.3, tint:0xe4e4e0, opacity:.5 },
  // Fighters, and the large ones that take their time: fire out of the engine
  // that turns into a column of smoke along the very line that was flown.
  su30: { size:.12, swell:.38, life:.9, tint:0xd3cdc3, opacity:.85, heat:.7, fire:{ long:2.1, wide:.17, tint:0xff7a2c } },
  f35: { size:.16, swell:.44, life:.9, tint:0xe6ecf0, opacity:.75, heat:-.7, fire:{ long:2.5, wide:.23, tint:0x6fd0ff } },
  vuc2: { size:.13, swell:.42, life:2.3, tint:0xc4bdb1, opacity:.65, heat:.6, fire:{ long:.8, wide:.13, tint:0xff8a35 } },
  ac130: { size:.085, swell:.3, life:2.1, tint:0xdde3e8, opacity:.5, heat:.5, fire:{ long:.6, wide:.08, tint:0xffa04a } },
} satisfies Record<string, Fume>;
// The light of what a gun fires: the glow of its streak, the white heat inside,
// how long and wide the streak is, the size of the glow at its head, the round
// that flies there and half the width of the barrel it comes out of. The
// streak stays short: a round, never a ray. The Resistance burns a deep orange
// red where the Federation is pale gold, as real tracers are. Only the rail gun
// is blue. The heavier the gun, the larger its light.
interface Trail { run: object | null; from: number; puffs: number }
// Infantry against tanks, fighting vehicles and rocket artillery fire so often
// that their smoke has to be gone soon. Their rounds are drawn smaller too.
const BRIEF: ReadonlySet<Kind> = new Set<Kind>(['b41','javelin','xtc02','xcb01','t90','jltv','bradley','abrams','pth152','himars']);
const SLIGHT = .8;
// Who fires darts that leave a sleeve behind.
const SABOT: ReadonlySet<Kind> = new Set<Kind>(['t90','abrams']);
// Theirs, and that of everything that flies or sails, lets the ground shine
// through and clears faster still, except for artillery. A shell out of a gun is
// at its target within three pictures, so that alone would leave a line from the
// muzzle to the target: it draws smoke behind it for the last part of the way only.
const GUNS: ReadonlySet<Kind> = new Set<Kind>(['pth152','himars']);
const sheer = (k: Kind) => BRIEF.has(k) || SPECS[k].air || isShip(k);
// How broad it is goes by the barrel or the tube alone. `half` is half the bore
// of a gun, or half the width of a missile, whose motor smokes all the way. What
// has neither, a bomb or a drone, keeps its own.
const thin = new Map<Fume,Partial<Record<Kind,Fume>>>();
function thinned(f: Fume, kind: Kind, half: number, missile: boolean) {
  let known = thin.get(f);
  if (!known) thin.set(f,known = {});
  if (known[kind]) return known[kind];
  const quick = !GUNS.has(kind), life = f.life*(BRIEF.has(kind) ? .65 : 1)*(quick ? .6 : 1), {size,swell} =
    !missile ? { size:half*.7, swell:half*1.1 } : f.fire ? { size:half*1.6, swell:half*2.9 } : f;
  return known[kind] = { ...f, size, swell, life, soft:true, late:quick && !missile, sheer:true };
}
interface Tracer { tint: number; core: number; long: number; wide: number; head: number; shell: Shell; bore: number }
const streak = (tint: number, core: number, long: number, wide: number, head: number, shell: Shell, bore: number): Tracer => ({ tint, core, long, wide, head, shell, bore });
// How far missiles of each sort swing off their course, in metres, and who
// throws the wilder and the calmer ones.
// Missiles whose motors are old enough to spit sparks. The rest burn clean.
const SOOTY: ReadonlySet<string> = new Set(['rpg','volga','malyutka','kh29','hydra']);
// Once the booster is spent these fly on a small jet engine.
const CRUISING: ReadonlySet<string> = new Set(['uran','kalibr']), BOOST = .28;
const power = (s: Shot, age: number) => {
  const make = makeOf(s), load = burning(s,age);
  return make && CRUISING.has(make) ? load*(1-.86*T.MathUtils.smoothstep(age-ignition(s),BOOST,BOOST+.25)) : load;
};
const WEAVE: Partial<Record<Gun, number>> = { rocket:.95, plasma:1.1, salvo:.5, cruise:.45, drone:.6 };
const WILD: Partial<Record<Kind, number>> = { b41:.3, javelin:.45, himars:1.7, mi171:.7, burke:1.2, sam:.8 };
// The stretch of time over which the course of a round is read off its path.
const BLINK = .016;
// The machine guns of either side, on every hull that has one.
const DSHK = streak(0xff5a26,0xffe8bc,1.4,.19,.92,'slug',.028), M2 = streak(0xffb45a,0xfffbf0,1.35,.18,.88,'slug',.026);
// One for each weapon of a unit, the main one first.
const TRACERS: Partial<Record<Kind, readonly (Tracer | null)[]>> = {
  rifleman: [streak(0xff6a2c,0xfff0cc,1.2,.15,.75,'slug',.016)],
  sapper: [streak(0xc8763c,0xffe2b0,.9,.1,.42,'slug',.014)],
  xtc02: [DSHK], cb90: [DSHK], mi171: [null,DSHK],
  xcb01: [streak(0xff7a2a,0xfff0cc,1.45,.26,1,'ap',.06)],
  t90: [streak(0xff4420,0xffe6bc,1.75,.33,1.25,'dart',.115),DSHK],
  shilka: [streak(0xff5218,0xffefc0,.74,.165,.8,'slug',.034)],
  pth152: [streak(0xff6418,0xffdf9e,1.1,.3,1,'he',.108)],
  gepard: [null,streak(0xff8a34,0xfff0cc,1,.19,.7,'he',.062),streak(0xff5a30,0xffe6b4,1.7,.2,1.05,'slug',.034)],
  marine: [streak(0xffcf8a,0xfffdf2,1.2,.16,.8,'slug',.016)],
  seal: [streak(0xc9a878,0xfff2dc,.9,.1,.42,'slug',.014)],
  jltv: [streak(0xffb347,0xfffbf0,1.4,.21,.9,'slug',.042)],
  bradley: [streak(0xffc061,0xffffff,1.4,.2,.85,'slug',.038)],
  abrams: [streak(0xffcb84,0xfffdf4,1.8,.33,1.25,'lance',.14),M2],
  apache: [null,streak(0xffb648,0xfffdf0,1.4,.21,.9,'slug',.042)],
  ac130: [streak(0xffac3a,0xfffdf0,1.1,.26,.9,'he',.09),streak(0xffc060,0xffffff,1.4,.21,.9,'slug',.042)],
  lcs: [streak(0xffc060,0xffffff,.9,.17,.6,'he',.05)],
  burke: [streak(0xffb648,0xfffbe8,1.1,.25,.9,'he',.08)],
  zumwalt: [streak(0x3f9cff,0xe6f8ff,2.5,.34,1.6,'rail',.13),streak(0xffc060,0xffffff,1.4,.21,.9,'slug',.042)],
};
const TOWER: Record<'kc' | 'ld', Tracer> = { kc: streak(0xff7a2c,0xfff4d4,1.7,.22,.95,'ap',.05), ld: streak(0xffb74a,0xfffbf0,1.32,.19,.9,'slug',.045) };
const BUNKER: Record<'kc' | 'ld', Tracer> = { kc: streak(0xff5a24,0xffe9c4,1.6,.29,1.1,'ap',.1), ld: streak(0xffcb84,0xffffff,1.6,.29,1.1,'lance',.1) };
const DUST = streak(0xffc05a,0xfff3c8,1.26,.17,.85,'slug',.02);
const tracerOf = ({kind,faction}: Actor, arm = 0) => kind === 'tower' ? TOWER[faction] : kind === 'bunker' ? BUNKER[faction] : TRACERS[kind]?.[arm] ?? DUST;
// Weapons with a silencer show next to nothing of their fire.
const quiet = (k?: Kind) => k === 'sapper' || k === 'seal';
// How hard something hits: 0 for bullets, 1 for autocannons, light shells and
// rockets, and 2 for everything a heavy weapon fires.
function gradeOf({kind,gun,arm = 0}: Impact) {
  const spec = SPECS[kind ?? 'rifleman'], w = gunOf(spec,arm);
  if (gun === 'burst') return Number(!spec.size && w.splash > world(1.05));
  return !w.gun || w.damage/w.rounds >= (w.rounds > 1 ? 150 : 200) || w.gun !== gun ? 2 : 1;
}

// The rockets infantry carries against tanks.
const breaker = ({kind,gun}: Impact) => gun === 'rocket' && (kind === 'b41' || kind === 'javelin');

// Atlas and the smaller shields of protected allies share one draw call.
class Domes {
  private ward = new T.InstancedBufferAttribute(new Float32Array(320),1).setUsage(T.DynamicDrawUsage);
  private mat = new T.ShaderMaterial({
    uniforms:{clock:{value:0}},
    transparent:true, depthWrite:false, blending:T.AdditiveBlending,
    vertexShader:`
      attribute float ward;
      varying float protection;
      varying vec3 vN;
      varying vec2 grid;
      void main() {
        vec3 axes = vec3(instanceMatrix[0].x,instanceMatrix[1].y,instanceMatrix[2].z);
        vN = normalize(normalMatrix*(normal/axes));
        protection = ward;
        grid = uv;
        gl_Position = projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float clock;
      varying float protection;
      varying vec3 vN;
      varying vec2 grid;
      void main() {
        float rim = pow(1.-clamp(vN.z,0.,1.),3.);
        float sweep = smoothstep(.9,1.,cos(10.*grid.y-clock*3.));
        float small = step(.5,protection);
        vec2 cells = abs(fract(grid*mix(vec2(22.,7.),vec2(10.,3.),small))-.5);
        float edge = smoothstep(.45,.49,max(cells.x,cells.y));
        float flash = max(0.,protection-1.);
        float alpha = .018+.31*rim+.024*edge+.036*sweep;
        alpha += small*(.035+.36*rim+.054*sweep)+flash*(.13+.2*edge);
        gl_FragColor = vec4(.2+.33*flash,.74+.19*small,1.,alpha);
      }`,
  });
  private mesh = new T.InstancedMesh(new T.SphereGeometry(1,24,10,0,Math.PI*2,0,Math.PI/2),this.mat,this.ward.count);
  private matrix = new T.Matrix4();
  constructor(scene: T.Object3D) {
    this.mesh.geometry.setAttribute('ward',this.ward);
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
    this.mesh.count = 0;
    scene.add(this.mesh);
  }
  reset(t: number) {
    this.mat.uniforms.clock.value = t;
    this.mesh.count = 0;
  }
  place(x: number,z: number,radius: number,y = .21,height = radius*.42,ward = 0) {
    const index = this.mesh.count;
    if (index >= this.ward.count) return;
    this.mesh.setMatrixAt(index,this.matrix.makeScale(radius,height,radius).setPosition(x,y,z));
    this.ward.setX(index,ward);
    if (!index) {
      this.ward.needsUpdate = true;
      this.mesh.instanceMatrix.needsUpdate = true;
    }
    this.mesh.count++;
  }
}


interface Burst { fire?: number; dirt?: number; cold?: boolean; linger?: number; heat?: number; smoke?: number; wet?: boolean; kick?: number; trails?: number; light?: number; veil?: number }
type Boom = { dirt?: number; shards?: number; cold?: boolean; linger?: number; heat?: number; smoke?: number; wet?: boolean };
// What each round does to the ground where it lands in the open, and below
// whatever it strikes: kind of mark, width, strength and how often. Shells
// that come in flat plough it up, those from above dig holes.
type Wound = readonly [kind: Scar, width: number, power?: number, chance?: number];
const WOUNDS: Partial<Record<Gun, readonly [open: Wound, hit: Wound]>> = {
  burst: [['pocks',1.9,.95,.15],['pocks',1.7,.9,.04]],
  cannon: [['furrow',3.5],['scorch',2.3,.5]], pulse: [['furrow',4.4],['scorch',3.2,.7]], plasma: [['scorch',1.9,.6],['scorch',1.9,.5]],
  rocket: [['crater',2.7],['scorch',3.1,.9]], salvo: [['crater',2.3],['scorch',2.5,.75]], drone: [['crater',2.6],['crater',3]],
  howitzer: [['crater',4],['crater',4.7]], naval: [['crater',4],['crater',4.4]], cruise: [['crater',4],['crater',4.4]],
  bomb: [['pit',5.6],['pit',6.2]], ballistic: [['pit',9],['pit',9]], mine: [['pit',5.4],['pit',5.4]],
};
const SOOT = 0x5a534e, STEAM = 0xe9f5ff;
// How many times longer the fire and smoke of a hit last than they were made for.
const LASTING = 2;
// What flies through the air has to come down again in good time.
const FALLING = new Set<Volume>(['dirt','clods','sparks','fan','splash']);

export class Effects {
  // The mouth of the barrel each round left, as it was drawn, and of every
  // laser and microwave dish at work.
  readonly muzzles = new WeakMap<Shot, Muzzle>();
  readonly nozzles = new WeakMap<Actor, Muzzle>();
  // Where the drone of each command post was drawn.
  readonly drones = new WeakMap<Actor, { x: number; y: number; z: number }>();
  // The engines of every aircraft drawn in this frame.
  readonly engines: { a: Actor; grow: number; at: { x: number; y: number; z: number }[] }[] = [];
  // The chimneys of each workshop on the screen, in world coordinates.
  readonly flues = new WeakMap<Actor, { x: number; y: number; z: number }[]>();
  // Buildings that are going up or being rebuilt, as drawn last.
  readonly works = new WeakMap<Actor, Works>();
  private sprites: Sprites;
  private missiles: Missiles;
  private volumes: Volumes;
  private debris: Debris;
  private plumes: Plumes;
  private pool = Array.from({ length: MAX }, fresh);
  private count = 0;
  private recycle = 0;
  private last = -1;
  // Delays everything emitted while it is set, for chains of explosions.
  private wait = 0;
  // Height of the ground under whatever is emitted. Effects count from it.
  private base = 0;
  // Set while something is hit or blown up: its fire and smoke stay longer.
  private lasting = false;
  shake = 0;
  // Share of the dust that weak devices still draw.
  dust = 1;
  // Dust in the air catches more of the sun than the ground it came from.
  private readonly haze: number;
  // Pixels a metre, while a battlefield is drawn. On a turntable everything
  // has its true size.
  scale = 0;
  private domes: Domes;
  private forces: Forcefields;
  readonly cataclysm: Cataclysm;
  constructor(scene: T.Object3D, private soil: Soil, sheet: T.Texture,
    private height: (x: number, z: number) => number, private scars: Scars | null = null, private tilt = PITCH, fog: Shared | null = null) {
    this.haze = [16,8,0].reduce((c,shift) => { const v = soil.dust >> shift & 255; return c | Math.min(255,Math.round(v*[1.12,1.12,1.1][2-shift/8])) << shift; },0);
    this.volumes = new Volumes(scene,sheet);
    this.plumes = new Plumes(scene);
    this.sprites = new Sprites(scene);
    this.missiles = new Missiles(scene);
    this.domes = new Domes(scene);
    this.forces = new Forcefields(scene,height,fog);
    this.cataclysm = new Cataclysm(scene);
    this.debris = new Debris(scene,(piece,x,y,z) => this.plumes.trace(piece,FUMES.ember,x,y,z));
  }

  private emit(shape: number, x: number, y: number, z: number, size: number, growth: number,
    life: number, color: number, opacity: number, glow = 0, vx = 0, vy = 0, vz = 0, gravity = 0) {
    const p = this.pool[this.count < MAX ? this.count++ : this.recycle++ % MAX];
    p.x = x; p.y = y+this.base; p.z = z;
    p.vx = vx; p.vy = vy; p.vz = vz; p.gravity = gravity;
    p.shape = shape; p.size = size; p.growth = growth; p.glow = glow;
    // The flash stays a flash. The glow after it lasts as long as the fire.
    p.age = -this.wait; p.life = this.lasting && life >= .3 && (shape === HALO || shape === CRATER) ? life*LASTING : life; p.color = color; p.opacity = opacity;
    p.wide = p.ux = p.uy = p.uz = 0;
    p.rush = false;
    p.spin = Math.random() * 6.28;
    p.turn = Math.random() * 1.5 - .75;
    return p;
  }

  // A jet of light that starts at a point and reaches `length` metres in a
  // direction, a unit long. It is a line in space, so it stays on its barrel
  // from wherever it is seen.
  private jet(x: number, y: number, z: number, ux: number, uy: number, uz: number, length: number, growth: number, width: number,
    life: number, color: number, opacity: number, glow: number) {
    const p = this.emit(BEAM,x,y,z,length,growth,life,color,opacity,glow);
    p.ux = ux; p.uy = uy; p.uz = uz; p.turn = 0; p.wide = width/length;
    return p;
  }

  private cloud(book: Parameters<Volumes['add']>[0], x: number, y: number, z: number, size: number, life: number, tint: number, extra: Partial<Cloud> = {}) {
    const p = this.volumes.add(book,x,y+this.base,z,size,life,tint,extra);
    p.age -= this.wait;
    if (this.lasting && FALLING.has(book)) p.life *= 1.5;
    else if (this.lasting) {
      p.life *= LASTING; p.slow = 1;
      // It hangs over the place. What climbs or drifts does so more slowly.
      if (!p.drag) { p.vx *= .6; p.vy *= .6; p.vz *= .6; }
    }
    return p;
  }

  // Coloured smoke that marks a place, seen from far away.
  signal(x: number, y: number, z: number, color: number, strength: number) {
    if (this.volumes.load > .85) return;
    this.base = 0;
    this.cloud('puff',x+(Math.random()-.5)*.2,y+.2,z,(.42+Math.random()*.14)*strength,2.5+Math.random()*.9,color,
      { growth:1.75*strength, opacity:.9, vx:.75+Math.random()*.3, vy:2.1+Math.random()*.5, vz:.1, drag:.2 });
  }

  // How much of all the smoke there can be is in the air.
  get load() { return this.volumes.load; }
  // Dust ploughed up behind a vehicle. It stays low, spreads and blows away.
  trail(x: number, z: number, yaw: number, size: number, thick: number) {
    this.base = this.height(x,z);
    const rand = Math.random, out = .6+rand()*.5;
    this.cloud('puff',x+(rand()-.5)*size*.8,.16*size,z+(rand()-.5)*size*.8,size*(.5+rand()*.22),1.3+rand()*.7,this.haze,
      { growth:size*1.05, opacity:thick*(.6+rand()*.4), from:.2, vx:-Math.sin(yaw)*out+.45, vz:-Math.cos(yaw)*out+.1, vy:.24+rand()*.12, drag:1.1 });
  }
  // Wheels and tracks in wet rice: a ring on the water and a few drops of mud.
  splatter(x: number, z: number, yaw: number, size: number) {
    const rand = Math.random, side = (rand()-.5)*size;
    x += Math.cos(yaw)*side; z -= Math.sin(yaw)*side;
    this.emit(WAVE,x,.07,z,size*.3,size*1.5,.8,0xdfeee6,.2,.1);
    for (let i=0;i<3;i++) this.emit(NEEDLE,x,.15,z,.05+rand()*.05,0,.35+rand()*.25,i ? 0x8d7a5c : 0xdfe9e0,.85,.35,(rand()-.5)*2-Math.sin(yaw)*.8,1.5+rand()*1.6,(rand()-.5)*2-Math.cos(yaw)*.8,11);
  }
  // The air under a rotor rolls out over the ground and takes the dust along.
  downwash(x: number, z: number, reach: number, thick: number) {
    this.base = this.height(x,z);
    const rand = Math.random, a = rand()*6.283, d = reach*(.55+rand()*.3);
    this.cloud('puff',x+Math.cos(a)*d,.12,z+Math.sin(a)*d,reach*.42,1+rand()*.5,this.haze,
      { growth:reach*.75, opacity:thick*(.7+rand()*.5), from:.25, vx:Math.cos(a)*reach*1.5, vz:Math.sin(a)*reach*1.5, vy:.16, drag:1.5 });
  }
  // A thread of smoke: dark from a wreck that still smoulders, pale from a hearth.
  wisp(x: number, y: number, z: number, dark: boolean) {
    if (this.volumes.load > .5) return;
    this.base = this.height(x,z);
    const rand = Math.random;
    this.cloud('puff',x+(rand()-.5)*.16,y,z+(rand()-.5)*.16,dark ? .5 : .34,dark ? 6.5 : 6,dark ? 0x2b2725 : 0xb9bcc0,
      { growth:dark ? 2.6 : 1.9, opacity:dark ? .72 : .5, from:.25, vx:.8+rand()*.25, vy:1.15+rand()*.3, vz:.12, drag:.1 });
  }

  // Smoke out of ground that has not cooled down yet.
  seep(x: number, z: number, cold: boolean) {
    if (this.volumes.load > .8) return;
    this.base = this.height(x,z);
    this.cloud('puff',x,.3,z,.8+Math.random()*.7,3+Math.random()*1.6,cold ? 0x7d8d9b : 0x3d3632,{ growth:1.5, opacity:.6, vx:.7, vy:1.5+Math.random()*.7, vz:.1, drag:.25 });
  }

  // Something burning up on its way down.
  comet(x: number, y: number, z: number) {
    this.base = 0;
    this.cloud('air',x+.2,y+.3,z,1.5,.5,0x5a4a40,{ growth:.8, heat:1.5 });
    this.cloud('puff',x+.6,y+.9,z,.8,1.5+Math.random()*.5,0x6a615a,{ growth:1.5, opacity:.7, vx:.4, vy:.6 });
  }

  private shock(power: number) { if (!this.wait) this.shake = Math.max(this.shake,power); }

  // A spray of hair-thin sparks and a few heavier ones that arc on alone.
  private sparks(x: number, y: number, z: number, n: number, power: number, cold = false) {
    if (n > 3) this.cloud('sparks',x,y-.1,z,power*.27*(.85+Math.random()*.3),.42+power*.022,0xffffff,{ heat:1.3, cold:Number(cold) });
    for (let i = 0; i < n*.4; i++) {
      const a = Math.random() * 6.28, v = power * (.35 + Math.random());
      this.emit(NEEDLE, x, y, z, .05 + Math.random() * .035, 0, .35 + Math.random() * .5,
        cold ? i % 2 ? 0x5fc8ff : 0xd9fbff : i % 2 ? 0xffa531 : 0xffe39a, 1, .92, Math.cos(a) * v, Math.random() * power * 1.3, Math.sin(a) * v, 14);
    }
  }

  // Sparks that fly off a plate, back towards where the round came from.
  private ricochet(x: number, y: number, z: number, bearing: number, size: number, cold = false) {
    const a = bearing+Math.PI+(Math.random()-.5)*1.5, spin = this.slant(Math.sin(a),Math.cos(a),.25+Math.random()*.7);
    const d = size*.8, up = Math.sin(spin)*d;
    this.cloud('fan',x+Math.cos(spin)*d,y+up*Math.cos(this.tilt),z-up*Math.sin(this.tilt),size,.3+Math.random()*.12,0xffffff,{ spin, heat:1.35, cold:Number(cold) });
  }

  // Lumps of whatever was struck. `bx` and `bz` point where they fly.
  private lumps(x: number, y: number, z: number, n: number, power: number, first: number, second: number, bx = 0, bz = 0, leaf = false) {
    for (let i=0;i<n;i++) {
      const a = Math.random()*6.28, v = power*(.25+Math.random()*.9), f = leaf ? .5 : 1;
      const p = this.emit(leaf ? LEAF : CLOD,x+Math.cos(a)*.12,y,z+Math.sin(a)*.12,leaf ? .16+Math.random()*.12 : .045+Math.random()**2*.11,0,leaf ? .9+Math.random()*.9 : .45+Math.random()*.5,
        i%2 ? first : second,1,0,(Math.cos(a)*v*.7+bx*v)*f,power*(.35+Math.random()*.9),(Math.sin(a)*v*.7+bz*v)*f,leaf ? 5 : 14);
      p.turn = (Math.random()-.5)*(leaf ? 8 : 16);
      if (leaf) p.wide = .55;
    }
  }

  // Direction of a line on the tilted ground as an angle on the screen.
  private slant(dx: number, dz: number, dy = 0) { return Math.atan2(dy*Math.cos(this.tilt)-dz*Math.sin(this.tilt),dx); }

  // Snow or sand bursts out of the ground: fingers of it shoot up and outwards,
  // break up and rain down again, and the finest of it hangs in the air for a
  // while. `r` is how far it reaches.
  private fountain(x: number, z: number, r: number, bx = 0, bz = 0) {
    const {loose} = this.soil, rand = Math.random;
    if (!loose) return;
    const [pale,dark] = loose, room = clamp(1.3-this.count/MAX,.3,1), n = Math.round(Math.min(13,6+r*2.4)*room), turn = rand()*6.283, g = 12;
    // It comes out from under the fire, never through it.
    this.wait += .045;
    for (let i=0;i<n;i++) {
      const a = turn+(i+rand()*.7)/n*6.283, u = Math.cos(a), v = Math.sin(a), steep = (.55+rand()*.95)*(v > .3 ? .7 : 1.15), power = Math.sqrt(r*g)*(.85+rand()*.6);
      const flat = power/Math.hypot(1,steep), up = flat*steep, from = r*(.1+rand()*.4), late = rand()*.09;
      // The tip of a finger is the fastest and the thinnest part of it.
      for (let k=0;k<6;k++) {
        const s = 1-k*.13, lump = k < 2, p = this.emit(lump ? CLOD : CLOUD,x+u*from,.1,z+v*from,r*(lump ? .04+.016*k : .05+.026*k)*(.6+rand()*.8),lump ? 0 : r*.3,(.85+rand()*.15)*(2*up*s/g)+.16,
          k%2 ? dark : pale,lump ? 1 : .86,0,(u*flat+bx)*s,up*s,(v*flat+bz)*s,g);
        p.turn = (rand()-.5)*6; p.age -= late; p.wide = lump ? 1 : .7+rand()*.5;
      }
    }
    // Clods that tumble on alone.
    this.lumps(x,.15,z,Math.round((5+r*4)*room),2.2+r*1.5,pale,dark,bx*.3,bz*.3);
    this.wait -= .045;
    if (this.volumes.load < .75) for (let i=0;i<2+Math.round(r);i++) {
      const a = rand()*6.283, d = r*(.5+rand()*.5);
      this.cloud('puff',x+Math.cos(a)*d,.45+rand()*r*.4,z+Math.sin(a)*d,r*.36,1.5+rand()*1.1,pale,{ growth:r*.85, opacity:.3, from:.3, vx:.5+Math.cos(a)*r*.5, vy:.35, vz:Math.sin(a)*r*.5, drag:1.6 });
    }
  }
  // A bullet throws up a thin spurt that leans on along its way.
  private spurt(x: number, y: number, z: number, size: number, fx: number, fz: number) {
    const {loose} = this.soil, rand = Math.random;
    if (!loose) return;
    for (let k=0;k<4;k++) {
      const s = 1-k*.2, up = (3.4+rand()*2)*s*size;
      this.emit(k ? CLOUD : CLOD,x,y,z,(.07+k*.045)*size,k ? .3*size : 0,2*up/11*.95+.08,k%2 ? loose[1] : loose[0],k ? .72 : 1,0,fx*1.3*s+(rand()-.5)*.9,up,fz*1.3*s+(rand()-.5)*.9,11);
    }
    this.lumps(x,y,z,2,1.7*size,loose[0],loose[1],fx*.4,fz*.4);
  }

  // Marks the ground for the rest of the fight, whether or not anybody has the
  // place on the screen.
  // Marks of fire that the player knows nothing of yet.
  private unknown: Impact[] = [];
  private looked = 0;
  private wound({x,z,y,gun,type,on,wreck,size,wet,wall,bearing = 0,girth = 0}: Impact) {
    const {scars} = this, rand = Math.random;
    if (!scars || wet || wall) return;
    if (type === 'built') { scars.add('site',x,z,size*2.9,.8); return; }
    if (type === 'ruin') {
      if (!wreck || wreck.spec.group === 0 || isShip(wreck.kind)) return;
      const r = wreck.radius*wreck.spec.trim;
      if (wreck.spec.air && !wreck.landed) scars.add(r > 1.3 ? 'pit' : 'crater',x+wreck.stepX*22,z+wreck.stepZ*22,r > 1.3 ? 5.6 : 4,1,null,1.08);
      else scars.add('scorch',x,z,wreck.spec.size ? r*3.1 : 3.1+r*2.4);
      return;
    }
    if (type !== 'impact' && type !== 'ground' || !gun) return;
    // The scene lays a wound of its own for these.
    if (gun === 'nuke' || gun === 'orbital') return;
    const open = type === 'ground', mark = WOUNDS[gun]?.[open ? 0 : 1];
    if (!mark || y-this.height(x,z) > 2.1) return;
    if (gun === 'ballistic') { scars.add('pit',x,z,size*1.3); scars.add('scorch',x,z,size*1.9,.8); return; }
    const [kind,width,power = 1,chance = 1] = mark;
    if (rand() > chance) return;
    // Masonry takes the blast, so only the ground at its foot is singed. Some
    // of a burst always goes past.
    const side = on === 5 ? -.7*girth : kind === 'pocks' && !open ? .7 : 0;
    scars.add(on === 5 && kind !== 'pocks' ? 'scorch' : kind,x+Math.sin(bearing)*side,z+Math.cos(bearing)*side,width*(.9+rand()*.2),on === 5 ? power*.75 : power,bearing);
  }

  // The very first instant of a blast: a jagged star of white light, as wide as
  // the fire will ever get, and gone within two frames.
  private spike(x: number, y: number, z: number, reach: number, cold = false) {
    const turn = Math.random()*6.283, tint = cold ? 0xe2f7ff : 0xfffaea;
    for (let i=0;i<6;i++) {
      const a = turn+i*1.047+(Math.random()-.5)*.5, up = Math.max(.05,Math.sin(a)*.8+.25), l = reach*(.65+Math.random()*.6);
      this.jet(x,y,z,Math.cos(a),up,Math.random()*.5-.25,l,0,l*.24,.06,tint,1,1);
    }
  }

  // One full explosion with a visible radius `r` in world units.
  private boom(x: number, y: number, z: number, r: number, {dirt = 1, shards = 0, cold = false, linger = 0, heat = .95, smoke = SOOT, wet = false}: Boom = {}) {
    const low = y < 2.1, size = r/.66, chill = Number(cold), rand = Math.random;
    this.spike(x,y+.25,z,r*1.55,cold);
    this.emit(HALO,x,y+.3,z,r*2.8,r*.4,.09,cold ? 0xd6f3ff : 0xfff1cf,.95,1);
    this.emit(HALO,x,y+.4,z,r*2.6,r*1.3,.34,cold ? 0x2f8dff : 0xff7422,.42,1);
    if (low) {
      this.emit(CRATER,x,.25,z,r*3.6,r*1.4,.34,cold ? 0x3f9dff : 0xff8a2c,.85,1);
      if (wet) this.spout(x,z,r*1.1);
      else if (dirt > 0) {
        // The earth goes up behind and around the fire, never in front of it.
        this.cloud('dirt',x,.08,z-.35,size*(.95+rand()*.25)*dirt,.8+r*.17,this.soil.dirt,{ growth:size*.16, vx:.2 });
        this.cloud('clods',x,.12,z,size*(.9+rand()*.35)*Math.sqrt(dirt),.75+r*.13,this.soil.dirt,{ growth:size*.12 });
        this.fountain(x,z,r*1.5*Math.sqrt(dirt));
        // A flat disc of dust shoots out from under it, two or three times as
        // wide as the fire, and hangs there after everything else is gone.
        const n = this.volumes.load > .5 ? 5 : 10, turn = rand()*6.283;
        for (let i=0;i<n;i++) {
          const a = turn+i/n*6.283+rand()*.3, u = Math.cos(a), v = Math.sin(a), far = .7+rand()*.6;
          this.cloud('puff',x+u*r*.45,.24,z+v*r*.45,r*(.34+rand()*.16),1.2+rand()*.9,this.soil.dust,{ growth:r*.95, opacity:.32+rand()*.12, from:.3, vx:u*r*5.6*far, vz:v*r*5.6*far, vy:.18, drag:3.4 });
        }
      }
      this.cloud('blast',x,.12,z,size,.95+r*.25,smoke,{ growth:size*.16, vx:.3, vy:.1, heat, cold:chill });
    } else this.cloud('air',x,y,z,size,.9+r*.25,smoke,{ growth:size*.22, vx:.35, vy:.35, heat, cold:chill });
    this.sparks(x,y+.16,z,Math.round(5+r*3),4.2+r*1.7,cold);
    if (!this.wait) {
      // Burning fragments fly out of the larger ones on trails of smoke.
      const trails = r > 1.9 ? Math.min(5,Math.round(r*1.3)) : 0;
      if (shards || trails) this.debris.burst(x,Math.max(.4,y),z,Math.max(shards,trails),2.6+r*1.3,shards ? .15+r*.05 : .1,this.base,trails);
    }
    for (let i=0;i<linger;i++) {
      const p = this.cloud('puff',x+(rand()-.5)*r,.6+Math.max(0,y-1)+rand()*.4,z+(rand()-.5)*r*.6,r*.4,1.7+rand()*.8,smoke,{ growth:r*.85, opacity:.55, vx:.55, vy:1.25+rand()*.7, vz:.1 });
      p.age -= .45+i*.26;
    }
    this.shock(Math.min(.26,r*.05));
  }

  // A shot on armour. There is nothing in it that burns: a flash, a fan of
  // sparks and splinters, a lick of fire, and thin grey smoke mixed with dust
  // that is gone before the next round.
  private plate(x: number, y: number, z: number, power: number, bearing: number, {metal = true, wet = false, smoke = 0x8b847b, dark = 0, fire = 1, ship = false}: { metal?: boolean; wet?: boolean; smoke?: number; dark?: number; fire?: number; ship?: boolean } = {}) {
    const rand = Math.random, bx = -Math.sin(bearing), bz = -Math.cos(bearing), low = y < 2.1, room = clamp(1.3-this.volumes.load,.4,1), some = (n: number) => Math.max(1,Math.round(n*room));
    this.emit(HALO,x,y+.1,z,power*3.4,0,.07,0xfff1d0,.95,1);
    this.emit(HALO,x,y+.1,z,power*2.4,power*.5,.2,0xff8a3a,.4,1);
    this.emit(SPARK,x,y,z,power*1.5,0,.07,0xffffff,1,1);
    if (power > .8) this.spike(x,y,z,power*1.15);
    if (low && !wet) this.emit(CRATER,x,.25,z,power*3,power*.4,.16,0xff9a45,.45,1);
    // The fire of the charge itself: over in a quarter of a second.
    this.cloud('hit',x+bx*.12,y-.06,z+bz*.12,power*1.02*fire,.36,smoke,{ heat:1.55, opacity:.95, to:.76 });
    if (power > .8) this.cloud('air',x+bx*.2,y+.1,z+bz*.2,power*.56*fire,.3,smoke,{ heat:1.3, growth:power*.42, to:.6, vx:bx*1.2, vz:bz*1.2, vy:.8, drag:2 });
    for (let i=0;i<(metal ? 2 : 1);i++) if (metal || rand() < .4) this.ricochet(x,y,z,bearing+(i ? .5 : -.35),power*(1.15+rand()*.45));
    for (let i=0;i<some(4+power*8);i++) {
      const a = bearing+Math.PI+(rand()-.5)*3.6, v = power*(5+rand()*9);
      this.emit(NEEDLE,x,y,z,.035+rand()*.035,0,.2+rand()*.34,i%3 ? 0xffb04a : 0xfff0c4,1,.95,Math.sin(a)*v,1+rand()*power*6,Math.cos(a)*v,14);
    }
    // Thin smoke that thins out further as it climbs, off to the back.
    for (let i=0;i<some(1.4+power*1.5);i++) {
      const p = this.cloud('puff',x+bx*(.1+i*.14)*power+(rand()-.5)*.4*power,y+.1+i*.12*power,z+bz*(.1+i*.14)*power-.1,power*(.42+rand()*.16),.7+rand()*.4,dark && i%2 ? dark : smoke,
        { growth:power*(.68+rand()*.34), opacity:.68-.05*i, from:.12, vx:bx*1.5+.5, vz:bz*1.5-.3, vy:.7+rand()*.7, drag:1.7 });
      p.age -= .04+i*.05;
    }
    // The blow shakes the dust off the ground around.
    if (low && !wet && !ship) for (let i=0;i<some(2+power*1.3);i++) {
      const a = rand()*6.283, d = power*(.7+rand()*.5);
      this.cloud('puff',x+Math.cos(a)*d,.18,z+Math.sin(a)*d,power*.34,.8+rand()*.4,this.soil.dust,{ growth:power*.8, opacity:.3, from:.2, vx:Math.cos(a)*power*2, vz:Math.sin(a)*power*2, vy:.2, drag:3 });
    }
    if (!this.wait && power > .8) this.debris.burst(x,Math.max(.4,y),z,2+Math.round(power),2.2+power*1.6,.07+power*.02,this.base,0);
    this.shock(power*.03);
  }

  // A missile in the side of a ship. The ball of fire breaks out of a part of
  // the hull, never all of it, and leaves a leaning column of black smoke.
  private hull(x: number, y: number, z: number, power: number, bearing: number) {
    const rand = Math.random;
    this.plate(x,y,z,power*.86,bearing,{ wet:true, ship:true, dark:0x4a433e, fire:1.1 });
    this.cloud('air',x,y+.2,z,power*.62,.5,0x3f3935,{ growth:power*.5, heat:1.2, vy:1.6, vx:.4, drag:1.5, to:.72 });
    for (let i=0;i<5;i++) {
      const p = this.cloud('puff',x+(rand()-.5)*power*.4,y+.3+i*.2,z-.15,power*.3,1.2+rand()*.4,i%2 ? 0x3b3531 : 0x524a44,{ growth:power*.85, opacity:.62, from:.1, vx:.9, vy:1.7+rand()*.5, vz:-.2, drag:.5 });
      p.age -= .16+i*.17;
    }
    if (y < 1.4) for (let i=0;i<3;i++) this.spout(x+(rand()-.5)*power*1.6,z+power*.4+(rand()-.5)*.5,.35+rand()*.25);
  }

  // High explosive on the ground. It burns out within a tenth of a second.
  // What anybody sees of it is the earth it throws up: a dark column in a
  // ragged fan, smoke of the charge in the middle of it, and dust that rolls
  // out flat and hangs on.
  private shell(x: number, y: number, z: number, reach: number, {dirt = 1, fire = 1, smoke = 0x3e3934, bearing = 0, trails = 2, kick = .1}: { dirt?: number; fire?: number; smoke?: number; bearing?: number; trails?: number; kick?: number } = {}) {
    const rand = Math.random, low = y < 2.1, now = performance.now(), {dust} = this.soil, earth = this.soil.dirt;
    this.fires = this.fires.filter(f => now-f.at < 420);
    const crowd = this.fires.filter(f => Math.hypot(f.x-x,f.z-z) < (f.reach+reach)*.42 && Math.abs(f.y-y) < 3).length;
    this.fires.push({ x, y, z, reach, at:now });
    const room = clamp(1.35-this.volumes.load*1.5,.25,1)/(1+crowd*.6), some = (n: number) => Math.round(n*room), dim = 1/(1+crowd), r = reach*.36, bx = Math.sin(bearing), bz = Math.cos(bearing);
    this.emit(HALO,x,y+.3,z,reach*1.5,-reach*.3,.08,0xfff0cc,.9*dim,1);
    this.emit(HALO,x,y+.3,z,reach*1.15,reach*.2,.24,0xff7a2c,.42*dim,1);
    if (low) this.emit(CRATER,x,.25,z,reach*1.5,reach*.1,.22,0xff9440,.55*dim,1);
    if (!crowd) this.spike(x,y+.1,z,reach*.42);
    // The fire: small, white and gone.
    this.cloud('hit',x,low ? .1 : y,z,r*1.2*fire,.4,smoke,{ heat:1.55, growth:r*.25, to:.74 });
    this.cloud(low ? 'blast' : 'air',x,low ? .1 : y,z,r*1.05*fire,.5,smoke,{ heat:1.2, growth:r*.45, to:.46, opacity:.95 });
    this.cloud('sparks',x,y,z,r*1.5,.4,0xffffff,{ heat:1.4 });
    if (low && dirt > 0) {
      this.wait += .025;
      // The column: fast in the middle, so it stands higher than it is wide.
      this.cloud('dirt',x,.06,z-.2,reach*.78*dirt,.85+reach*.05,earth,{ growth:reach*.3, vx:.2 });
      this.cloud('dirt',x+(rand()-.5)*r*.5,.06,z-.3,reach*.6*dirt,1+reach*.05,dust,{ growth:reach*.32, vx:.3 });
      if (crowd < 2) {
        this.cloud('clods',x,.1,z,reach*.6*Math.sqrt(dirt),.8+reach*.03,earth,{ growth:reach*.16 });
        this.fountain(x,z,Math.min(4.4,reach*.5)*Math.sqrt(dirt),bx*.8,bz*.8);
      }
      for (let i=0;i<some(7);i++) {
        const k = i/6;
        this.cloud('puff',x+(rand()-.5)*r*.8,.3+k*r*.22,z+(rand()-.5)*r*.7-.15,r*(.64-.1*k),1.1+rand()*.45+k*.45,i%3 ? smoke : earth,{ growth:r*(.95+.55*k), opacity:.86-.14*k, from:.1, vx:.35+bx*.8, vy:2.2+k*reach*1.95, vz:-.2+bz*.8, drag:2.7 });
      }
      this.wait -= .025;
      // Dust rolls out flat, some of it far and some of it hardly at all, so
      // that it never forms a ring.
      this.wait += .05;
      for (let i=0;i<some(crowd > 1 ? 0 : 8);i++) {
        const a = rand()*6.283, u = Math.cos(a), v = Math.sin(a), far = .35+rand()*.95, d = reach*(.16+rand()*.26);
        this.cloud('puff',x+u*d,.2,z+v*d*.9,reach*(.13+rand()*.1),1.2+rand()*.9,i%4 ? dust : 0x6b6259,{ growth:reach*(.28+rand()*.22), opacity:.26+rand()*.16, from:.2, vx:u*reach*2.1*far, vz:v*reach*2.1*far, vy:.2+rand()*.35, drag:3.2 });
      }
      this.wait -= .05;
    } else for (let i=0;i<some(3);i++) this.cloud('puff',x+(rand()-.5)*r,y+(rand()-.3)*r,z+(rand()-.5)*r*.6,r*.5,1+rand()*.5,smoke,{ growth:r*1.1, opacity:.5, from:.1, vx:.5, vy:.8, drag:1.2 });
    for (let i=0;i<some(9);i++) {
      const a = rand()*6.283, v = reach*(1.5+rand()*2);
      this.emit(NEEDLE,x,y+.2,z,.035+rand()*.035,0,.24+rand()*.26,i%2 ? 0xffa531 : 0xffe9b0,1,.95,Math.cos(a)*v,2+rand()*reach*1.6,Math.sin(a)*v,15);
    }
    if (!this.wait && trails && room > .6) this.debris.burst(x,Math.max(.4,y),z,trails+3,2.6+reach*.55,.09,this.base,trails);
    this.shock(kick);
  }

  // A warhead that goes off beside an aircraft: a white flash, splinters flying
  // out all round, fire for a blink, and a dark ragged puff left hanging in the air.
  private airburst(x: number, y: number, z: number, power: number) {
    const rand = Math.random;
    this.emit(HALO,x,y,z,power*3.4,0,.08,0xfff3d8,.95,1);
    this.emit(HALO,x,y,z,power*2.2,power*.5,.2,0xff8a3a,.38,1);
    this.emit(SPARK,x,y,z,power*1.5,0,.07,0xffffff,1,1);
    this.spike(x,y,z,power*.9);
    this.cloud('hit',x,y-.1,z,power*.95,.32,0x5a5450,{ heat:1.55, opacity:.95, to:.72 });
    this.cloud('air',x,y,z,power*.62,.36,0x5a5450,{ heat:1.25, growth:power*.4, to:.62 });
    for (let i=0;i<14;i++) {
      const u = rand()*6.283, v = power*(6+rand()*9), w = (rand()-.4)*v*.7;
      this.emit(NEEDLE,x,y,z,.035+rand()*.03,0,.16+rand()*.22,i%3 ? 0xffb04a : 0xfff0c4,1,.95,Math.cos(u)*v,w,Math.sin(u)*v,8);
    }
    for (let i=0;i<5;i++) {
      const u = i*1.257+rand()*.8, d = power*(.12+rand()*.24);
      const p = this.cloud('puff',x+Math.cos(u)*d,y+(rand()-.4)*d,z+Math.sin(u)*d-.1,power*(.3+rand()*.14),1.1+rand()*.6,i%2 ? 0x4e4945 : 0x6d6761,
        { growth:power*(.55+rand()*.3), opacity:.72, from:.06, vx:.5+Math.cos(u)*.7, vz:Math.sin(u)*.6, vy:.35, drag:1.1 });
      p.age -= .03+i*.03;
    }
    if (!this.wait) this.debris.burst(x,y,z,3,3+power,.07,this.base,0);
    this.shock(power*.02);
  }

  // A small explosive shell of an automatic cannon: a blink and a puff.
  private pip(x: number, y: number, z: number, power: number, bearing: number, metal: boolean, tint: number, low: boolean) {
    const rand = Math.random;
    this.emit(HALO,x,y,z,1.7*power,0,.06,0xffe0a8,.9,1);
    this.emit(SPARK,x,y,z,.75*power,0,.06,0xffffff,1,1);
    this.cloud('hit',x,y-.05,z,.42*power,.24,tint,{ heat:1.45, opacity:.9, to:.68 });
    if (metal && rand() < .8) this.ricochet(x,y,z,bearing,(.6+rand()*.3)*power);
    this.cloud('puff',x,y+.05,z,.17*power,.5+rand()*.2,tint,{ growth:.55*power, opacity:.4, from:.1, vx:.35, vy:.55 });
    if (low && !metal) this.cloud('clods',x,.06,z,.5*power,.4,this.soil.dirt);
    for (let i=0;i<4;i++) { const a = bearing+Math.PI+(rand()-.5)*3, v = power*(4+rand()*6); this.emit(NEEDLE,x,y,z,.03,0,.16+rand()*.2,i%2 ? 0xffb04a : 0xfff0c4,1,.95,Math.sin(a)*v,1+rand()*4,Math.cos(a)*v,14); }
  }

  // Something goes off under water: the sea lights up and domes, and a white
  // column shoots out of it that falls back as rain. Hardly any fire gets out.
  private geyser(x: number, z: number, power: number, fire = 0) {
    const rand = Math.random;
    this.emit(FLAT+CLOUD,x,.07,z,power*2.4,power*1.4,.16,0xdff6ff,.95,1);
    this.emit(HALO,x,.4,z,power*2.6,0,.09,0xf4fcff,.6,1);
    if (fire) { this.cloud('hit',x,.5,z,power*.62*fire,.34,0x9aa0a2,{ heat:1.4, to:.7 }); this.sparks(x,.6,z,7,5*fire); }
    this.spout(x,z,power);
    for (let i=0;i<4;i++) {
      this.wait = .03+i*.05;
      this.cloud('splash',x+(rand()-.5)*power*.5,.05,z+(rand()-.5)*power*.3,power*(1.28-i*.16),1.15+i*.1,i%2 ? 0xdcebf2 : STEAM,{ growth:power*.3, vy:1.6+i*1.1, drag:1.3 });
    }
    // Mist drifts away from the column when it falls.
    for (let i=0;i<6;i++) {
      this.wait = .42+i*.05;
      const a = i*1.047+rand();
      this.cloud('puff',x+Math.cos(a)*power*.35,.4+rand()*power*.5,z+Math.sin(a)*power*.3,power*.36,.95+rand()*.4,STEAM,{ growth:power*.8, opacity:.24, from:.25, vx:Math.cos(a)*1.4+.5, vz:Math.sin(a)*1.2, vy:.2, drag:1 });
    }
    this.wait = 0;
    this.emit(FLAT+CLOUD,x,.09,z,power*1.7,power*1.5,3.2,0xeefaff,.5,.05);
    this.shock(.05*power);
  }

  // A bullet strikes: a blink of light and a few sparks, or a puff of dust.
  private tap(x: number, y: number, z: number, size: number, bearing: number, metal: boolean, tint: number) {
    if (metal) {
      // Steel on steel: a pin-prick of light and hair-thin sparks.
      this.emit(HALO,x,y,z,.8*size,0,.06,0xffd08a,.8,1);
      this.emit(SPARK,x,y,z,.34*size,0,.06,0xfff4d6,1,1);
      if (Math.random() < .7) this.ricochet(x,y,z,bearing,(.45+Math.random()*.2)*size);
      if (Math.random() < .3) this.cloud('puff',x,y,z,.08*size,.35,tint,{ growth:.24*size, opacity:.34, vy:.5 });
      return;
    }
    // Cloth, flesh, earth and brick do not catch fire. They give off dust.
    this.emit(HALO,x,y,z,.42*size,0,.05,0xffe6c0,.5,1);
    this.cloud('puff',x,y,z,.2*size,.46,0xd9cdb9,{ growth:.62*size, opacity:.9, from:.04, vx:-Math.sin(bearing)*1.1, vz:-Math.cos(bearing)*1.1, vy:.5, drag:2.4 });
    this.lumps(x,y,z,1,1.2*size,tint,this.soil.dirt,-Math.sin(bearing)*.5,-Math.cos(bearing)*.5);
  }

  // A shell, a rocket or a bomb goes off. The front of the blast and the dust
  // it drives come to rest exactly where the damage ends, `reach` metres out.
  // The fire fills a share of that. `veil` is how much of its smoke stays: what
  // was hit by a direct shot has to come into sight again before the next one.
  private fires: { x: number; y: number; z: number; reach: number; at: number }[] = [];
  private burst(x: number, y: number, z: number, reach: number, {fire = .5, dirt = 1, cold = false, linger = 1, heat = 1, smoke = SOOT, wet = false, kick = .06, trails = 3, light = 1, veil = .62}: Burst = {}) {
    // `great` marks what a heavy weapon fires: it burns twice and pushes the air.
    const great = fire > .33, r = reach*fire*(great ? 1.24 : 1.18), size = r/.66, low = y < 2.1, chill = Number(cold), rand = Math.random;
    // Less of everything while half the field is already full of it.
    // So does a round that lands in the fire of the one before it: a salvo
    // burns as one, and would only paint the same place over and over.
    const now = performance.now();
    this.fires = this.fires.filter(f => now-f.at < 420);
    const crowd = this.fires.filter(f => Math.hypot(f.x-x,f.z-z) < (f.reach+reach)*.42 && Math.abs(f.y-y) < 3).length;
    this.fires.push({ x, y, z, reach, at:now });
    const room = clamp(1.35-this.volumes.load*1.5,.25,1)/(1+crowd*.8), some = (n: number) => Math.round(n*room);
    const hot = cold ? 0x2f8dff : 0xff7422, white = cold ? 0xd9f4ff : 0xfff2d2;
    // Light adds up. Shared out like this a salvo stays a fire with smoke in
    // it, however many rounds come in, instead of one white glare.
    const dim = 1/(1+crowd*1.3);
    heat *= Math.max(.5,1-crowd*.14);
    if (!crowd) this.spike(x,y+.15,z,Math.max(r*1.9,reach*.7)*light,cold);
    if (crowd < 3) this.emit(HALO,x,y+.3,z,reach*2.2*light,-reach*.5,.1,white,.95*dim,1);
    if (crowd < 3) this.emit(HALO,x,y+.4,z,reach*1.8*light,reach*.6,.38,hot,.5*dim,1);
    this.emit(FIRE,x,y+.2,z,r*1.3*(.5+.5*dim),r*1.1*dim,.1,cold ? 0xc9f2ff : 0xffe9b0,.4+.6*dim,.95);
    if (low) {
      if (crowd < 4) this.emit(CRATER,x,.25,z,reach*2.4,reach*.2,.42,cold ? 0x3f9dff : 0xff8a2c,.8*light*dim,1);
      if (wet) this.spout(x,z,Math.max(.9,r*1.05));
      else if (dirt > 0) {
        // The earth goes up behind and around the fire, never in front of it.
        this.cloud('dirt',x,.08,z-.35,size*(1+rand()*.25)*dirt,.85+r*.17,this.soil.dirt,{ growth:size*.2, vx:.2 });
        if (crowd < 2) {
          this.cloud('clods',x,.12,z,size*(1+rand()*.35)*Math.sqrt(dirt),.8+r*.13,this.soil.dirt,{ growth:size*.16 });
          this.fountain(x,z,Math.min(5.5,reach*.6)*Math.sqrt(dirt));
        }
      }
      // A skirt of dust, or of spray, that the front drives before it.
      const n = crowd > 1 ? 0 : some(wet ? 8 : reach > 5 ? 13 : 9), turn = rand()*6.283, puff = reach*.24, way = reach*.6;
      for (let i=0;i<n;i++) {
        const a = turn+rand()*6.283, u = Math.cos(a), v = Math.sin(a), far = .4+rand()*.9, d = reach*(.14+rand()*.24);
        this.cloud('puff',x+u*d,.22,z+v*d,puff*(.5+rand()*.4),.9+rand()*.7,wet ? STEAM : this.soil.dust,
          { growth:reach*(.24+rand()*.2), opacity:.18+rand()*.12, from:.28, vx:u*way*3.4*far, vz:v*way*3.4*far, vy:.25, drag:3.4, age:-.05-rand()*.04 });
      }
    }
    // One great ball of fire and smaller ones that break out of its sides.
    const book = low ? 'blast' : 'air', high = low ? .12 : y;
    const long = .3+.7*veil;
    const calm = 1/(1+crowd*.3);
    this.cloud(book,x,high,z,size*1.28*calm,(.85+r*.22)*long,smoke,{ growth:size*.24, vx:.3, vy:low ? .1 : .35, heat:heat*.98, cold:chill, to:veil });
    const turn = rand()*6.283;
    for (let i=0;i<(crowd > 2 ? 0 : crowd ? 1 : some(reach > 5 ? 4 : 3));i++) {
      const a = turn+i*2.4+rand()*.8, d = r*(.5+rand()*.3), u = Math.cos(a), v = Math.sin(a);
      this.cloud(book,x+u*d,high+(low ? 0 : (rand()-.5)*r*.6),z+v*d*.8,size*(.72-i*.12+rand()*.2)*calm,(.6+r*.16+rand()*.25)*long,smoke,
        { growth:size*.22, vx:u*reach*.5, vz:v*reach*.5, vy:low ? 0 : .3, drag:2.4, heat:heat*1.06, cold:chill, to:veil, age:-.02-i*.03 });
    }
    // What had not burnt yet catches fire a blink later and rolls up out of the
    // first ball, brighter than what has turned to smoke around it.
    if (great && crowd < 2 && room > .5) {
      this.wait += .07;
      this.cloud('blast',x+(rand()-.5)*r*.3,high+r*.35,z,size*.86*calm,(.7+r*.2)*long,smoke,{ growth:size*.3, vx:.3, vy:1.6+r*.7, drag:1.7, heat:heat*1.2, cold:chill, to:veil });
      this.wait -= .07;
    }
    this.cloud('sparks',x,y,z,r*1.45,.55+r*.07,0xffffff,{ heat:1.4, cold:chill });
    // Splinters fly as far as they can still hurt anybody.
    for (let i=0;i<some(great ? 12 : 7);i++) {
      const a = rand()*6.283, v = reach*(1.4+rand()*1.7);
      this.emit(NEEDLE,x,y+.2,z,.07+rand()*.06,0,.38+rand()*.36,cold ? i%2 ? 0x5fc8ff : 0xe6fbff : i%2 ? 0xffa531 : 0xffe9b0,1,.95,Math.cos(a)*v,2+rand()*reach*1.5,Math.sin(a)*v,15);
    }
    if (!this.wait && trails && room > .6) this.debris.burst(x,Math.max(.4,y),z,trails+(great ? 2 : 0),3+r*1.6,.12,this.base,trails+(great ? 1 : 0));
    // Smoke goes on standing over the place. It climbs and drifts off to the
    // back, so that whatever was hit comes into sight again.
    for (let i=0;i<some(linger ? linger+2 : 0);i++) {
      const p = this.cloud('puff',x+(rand()-.5)*r,.9+Math.max(0,y-1)+rand()*.5,z-r*.3+(rand()-.5)*r*.6,r*.42,2.2+rand()*1.1,smoke,{ growth:r*.95, opacity:.62, vx:.6, vy:1.7+rand()*.8, vz:-.25 });
      p.age -= .4+i*.24;
    }
    this.shock(kick*1.25);
  }

  private spout(x: number, z: number, r: number) {
    this.cloud('splash',x,.06,z,r/.62,.95+r*.2,STEAM,{ growth:r*.2 });
    for (let i=0;i<2;i++) this.emit(WAVE,x,.09,z,r*.5,r*(2.6+i*1.6),.9+i*.5,0xe6f7ff,.26,.1).age -= i*.14;
    this.emit(FLAT+CLOUD,x,.08,z,r*1.5,r*1.6,1.9,0xe9f8ff,.62,.05);
    for (let i=0;i<Math.min(16,5+r*5);i++) {
      const a = i*2.4, v = r*(.5+Math.random()*1.3);
      this.emit(NEEDLE,x,.3,z,.06+Math.random()*.06,0,.7+Math.random()*.45,0xf2fbff,.95,.35,Math.cos(a)*v,3+r*(1.4+Math.random()*2.2),Math.sin(a)*v,13);
    }
  }

  // A patch of flames that keeps burning, with soot rising from it.
  private blaze(x: number, y: number, z: number, size: number, seconds: number, cold = false) {
    this.cloud('flame',x,y,z,size,seconds,0x3a3230,{ loop:21+Math.random()*7, from:Math.random(), heat:.7, cold:Number(cold), spin:0 });
    this.emit(CRATER,x,.25,z,size*2.5,0,seconds,cold ? 0x2a7cff : 0xff6a1c,.5,1).turn = 0;
  }

  private column(x:number,z:number,bottom:number,top:number,width:number,color:number,pitch:number) {
    const h = Math.max(0,top-bottom);
    if (!h) return;
    for (const k of [5,2,1]) this.sprites.draw(BEAM,x,bottom+h*.5,z,h*Math.cos(pitch),width*k,
      Math.PI*.5,k===1 ? 0xf4ffff : color,k===5 ? .24 : k===2 ? .57 : 1,1);
  }

  // The two superweapons. The sky belongs to the cataclysm, this is what
  // happens on the ground: a floor of fire, and embers that keep coming down
  // long after. The dust that the shock wave drives along is a squall.
  private detonate(e: Impact) {
    const {x,z} = e, R = e.size, space = e.gun === 'orbital', rand = Math.random;
    const tint = space ? 0x58cfff : 0xffa33a, smoke = e.wet ? 0xa9b9c1 : space ? 0x66788a : 0x5a483c, dirt = e.wet ? 0xc9d6db : this.soil.dirt;
    this.emit(HALO,x,3,z,R*5.4,R,.4,0xffffff,1,1);
    this.emit(HALO,x,4,z,R*4,R*1.4,1.7,space ? 0x2a86ff : 0xff5a14,1,1);
    // The ground glows like the bottom of a furnace and cools down slowly.
    this.emit(CRATER,x,.26,z,R*2,R*.4,space ? 2.6 : 4,space ? 0x2f9dff : 0xff4a10,1,1);
    // A few large clouds and not many small ones: each covers a good part of
    // the screen, and every layer has to be painted over the last.
    // What burns in the middle is hidden by the great cloud.
    for (let i=0;i<12;i++) {
      const a = i*2.39996, d = R*(i < 1 ? 0 : Math.sqrt(.3+.7*i/11)*.93), s = R*(.22+rand()*.13);
      this.cloud('blast',x+Math.cos(a)*d,.12,z+Math.sin(a)*d,s,1.9+rand()*1.3,i%3 ? smoke : dirt,{ growth:s*.45, heat:1.4-.3*d/R, cold:Number(space), age:-.05-.42*d/R });
    }
    // Then the air is drawn back in towards the stem.
    if (!space) for (let i=0;i<9;i++) {
      const a = i*.6981, u = Math.cos(a), v = Math.sin(a), d = R*(1.15+rand()*.5);
      this.cloud('puff',x+u*d,.5,z+v*d,R*(.12+rand()*.06),2.3+rand(),smoke,{ growth:R*.13, opacity:.72, vx:-u*R*.42, vz:-v*R*.42, vy:.5, drag:.2, age:-1.5-rand()*1.2 });
    }
    if (e.wet) for (let i=0;i<14;i++) { const a = i*.449; this.spout(x+Math.cos(a)*R*(.35+(i%2)*.4),z+Math.sin(a)*R*(.35+(i%2)*.4),3.4); }
    for (let i=0;i<(e.wet ? 6 : 20);i++) {
      const a = i*2.4, d = R*(.12+.86*Math.sqrt(rand()));
      this.wait = .5+rand()*.9;
      this.blaze(x+Math.cos(a)*d,.15,z+Math.sin(a)*d,1.9+rand()*2.3,(space ? 3 : 6)+rand()*(space ? 3 : 6),space);
    }
    this.wait = 0;
    for (let i=0;i<60;i++) {
      const a = i*2.4, v = R*(.5+rand()*1.3);
      this.emit(NEEDLE,x,1.2,z,.12+rand()*.12,0,1.5+rand()*1.2,i%3 ? tint : 0xffffff,1,.9,Math.cos(a)*v,8+rand()*20,Math.sin(a)*v,13);
    }
    this.debris.burst(x,1,z,64,16,.6,this.base,7);
    if (space) {
      for (let j=0;j<9;j++) this.emit(HALO,x,1+j*4.4,z,R*.75,1,1,0x3fcfff,1,1,0,5).age = -j*.034;
      for (let i=0;i<52;i++) {
        const a = rand()*6.28, d = R*(.15+rand()*1.05), p = this.emit(FLAT+ARC,x+Math.cos(a)*d,.4,z+Math.sin(a)*d,3.8+rand()*5,0,.16+rand()*.2,0xaeeaff,1,1);
        p.wide = .34; p.turn = 0; p.age = -rand()*3.4;
      }
    }
    // What was thrown up comes down again, still burning.
    for (let i=0;i<64;i++) {
      const a = rand()*6.28, d = R*1.5*Math.sqrt(rand());
      this.emit(SPARK,x+Math.cos(a)*d,12+rand()*20,z+Math.sin(a)*d,.22+rand()*.26,0,3+rand()*2.4,space ? i%3 ? 0x6fd8ff : 0xe6fbff : i%3 ? 0xff7a22 : 0xffc868,.95,.95,.7+rand()*.8,-3.4-rand()*3,(rand()-.5)*.8).age = -1-rand()*(space ? 2 : 5);
    }
  }

  // Behind the closed doors of the silo a warhead is made: the seam between
  // them glows, a crane welds on top, beacons turn and the coolers steam. When
  // it is ready the doors let out a wall of steam, and the head comes up red.
  private enrich(a: Actor, now: number, dt: number) {
    const {x,z} = a, y = elevation(a), w = works(a), beat = .5+.5*Math.sin(now*2.6), rand = Math.random, room = this.volumes.load < .7;
    const opening = clamp((OPENING-a.cooldown)/2,0,1), alert = a.cooldown > 0 && (w.shut < 1 || opening > 0);
    for (let i=0;i<4;i++) {
      // Lamps on posts whose beam sweeps round.
      const u = x+(i%2 ? 2.72 : -2.72), v = z+(i < 2 ? 2.3 : -2.3), turn = now*(alert ? 6.5 : 3.4)+i*1.57, lit = Math.max(0,Math.sin(turn))**6;
      const tint = alert || !w.work ? 0xff3a1c : 0xffa42a, power = w.work || alert ? 1 : .55;
      this.sprites.draw(HALO,u,y+1.88,v,(.7+1.5*lit)*power,(.7+1.5*lit)*power,0,tint,.35+.6*lit,1);
      this.sprites.draw(SPARK,u,y+1.88,v,.2+.3*lit,.2+.3*lit,0,0xfff0cc,.6+.4*lit,1);
      if (i%3 === 0) this.shed(u+Math.cos(turn)*1.6,y+.3,v+Math.sin(turn)*1.6,4.2,tint,.4*power);
    }
    if (w.shut > .02 && w.shut < 1 || opening > 0 && a.cooldown > 0) {
      // Light and steam from below, for as long as the doors are on the move.
      const gap = Math.sin(Math.PI*clamp(w.shut,0,1))*.6+.4*opening;
      this.sprites.draw(HALO,x,y+1.2,z,4.4*gap+1,3.6*gap+1,0,0xff7a22,.55*gap,1);
      this.shed(x,y+1.2,z,8,0xff8a34,.5*gap);
      if (dt > 0 && room) for (let n=dt*32*gap+rand();n>=1;n--) {
        const r = rand()*6.283, u = Math.sin(r), v = Math.cos(r), f = 1.6+rand()*2.6;
        this.volumes.add('puff',x+u*1.5,y+1.15+rand()*.3,z+v*1.5,.5+rand()*.5,1.3+rand()*1.1,[0xf2f1ec,0xdedbd2,0xe9e4d8][n%3|0],
          { growth:1.4+rand()*1.1, opacity:.2+rand()*.18, vx:u*f, vy:.5+rand()*.8, vz:v*f, drag:1.5 });
      }
    }
    if (w.work > 0) {
      const heat = w.work*(.45+.55*w.made), throb = heat*(.7+.3*beat);
      // What is being cooked shines through the seam and round the rim.
      this.sprites.line(NEEDLE,x,y+1.64,z-1.75,0,0,1,3.5,.62,0xff9a22,.85*throb,1);
      this.sprites.line(NEEDLE,x,y+1.65,z-1.6,0,0,1,3.2,.2,0xfff2b8,throb,1);
      this.sprites.draw(HALO,x,y+1.5,z,5.4,4.3,0,0xff8a1e,.3*throb,1);
      for (let i=0;i<8;i++) {
        const r = i*Math.PI/4+.39, u = Math.sin(r)*1.84, v = Math.cos(r)*1.84;
        this.sprites.draw(HALO,x+u,y+1.24,z+v,.75,.42,0,0xffb23a,throb*(.35+.65*Math.max(0,Math.sin(now*3-i*Math.PI/4))),1);
      }
      this.shed(x,y+1.6,z,6.5,0xff9a34,.42*throb);
      // The crane's torch, in bouts.
      const c = craneAt(now), u = x+Math.sin(c)*3.05, v = z-3.05+Math.cos(c)*3.05, bout = Math.sin(now*1.9)+Math.sin(now*4.7)*.5 > -.2;
      if (bout) {
        const flick = (.55+rand()*.45)*w.work;
        this.sprites.draw(HALO,u,y+1.75,v,1.9*flick,1.9*flick,0,0x9fd0ff,.9,1);
        this.sprites.draw(SPARK,u,y+1.72,v,.75*flick,.75*flick,0,0xffffff,1,1);
        this.shed(u,y+1.8,v,5,0xa8d4ff,.6*flick);
        if (dt > 0) for (let n=dt*70+rand();n>=1;n--) {
          const q = rand()*6.283, s = .8+rand()*2.4;
          this.emit(NEEDLE,u,y+1.7,v,.05+rand()*.05,0,.35+rand()*.5,n%2 < 1 ? 0xffb24a : 0xfff0c0,1,.95,Math.cos(q)*s,1+rand()*2.6,Math.sin(q)*s,12);
        }
      }
      if (dt > 0 && room) for (let n=dt*9+rand();n>=1;n--) {
        // White clouds over the two coolers, and now and then a vent lets go.
        const s = rand() < .5 ? -1 : 1, vent = rand() < .3, r = rand()*6.283;
        if (vent) this.volumes.add('puff',x+Math.sin(r)*2.6,y+1,z+Math.cos(r)*2.6,.3,1.1+rand()*.6,0xeceae4,{ growth:1.1, opacity:.4, vx:Math.sin(r)*2.6, vy:.9, vz:Math.cos(r)*2.6, drag:1.6 });
        else this.volumes.add('puff',x+s*3.55+(rand()-.5)*.3,y+1.15,z+(rand()-.5)*.3,.42+rand()*.2,2.6+rand()*1.4,0xeef0ee,{ growth:1.5+rand()*.7, opacity:.5, vx:.45+rand()*.2, vy:1.5+rand()*.6, vz:.1, drag:.25 });
      }
    } else if (!a.cooldown) {
      // It stands there, fuelled, and breathes.
      this.sprites.draw(HALO,x,y+1.3,z,3.4,2.7,0,0xff3a14,.3+.2*beat,1);
      if (dt > 0 && room) for (let n=dt*5+rand();n>=1;n--) {
        const r = rand()*6.283, u = Math.sin(r), v = Math.cos(r);
        this.volumes.add('puff',x+u*1.35,y+1.2,z+v*1.35,.32+rand()*.2,1.6+rand()*.8,0xf0f0ec,{ growth:1+rand()*.5, opacity:.26, vx:u*.9, vy:.3+rand()*.3, vz:v*.9, drag:1.1 });
      }
    }
  }

  // The orbital system makes its charge in the open: between the four horns and
  // the spinning rings a ball of plasma grows over the shut iris. In the end it
  // sinks into the well, the iris opens and the mast rises out of the light.
  private accelerate(a: Actor, now: number, dt: number) {
    const {x,z} = a, y = elevation(a), w = works(a), rand = Math.random, blue = 0x46c8ff, sink = clamp((OPENING-a.cooldown)/2.4,0,1);
    const horn = (k: number) => { const r = k*Math.PI/2+Math.PI/4; return [x+Math.sin(r)*1.64,z+Math.cos(r)*1.64] as const; };
    const heat = Math.max(w.work,sink > 0 && sink < 1 ? 1-sink : 0);
    if (heat > 0) {
      const size = heat*(.35+.95*w.made)*(1+.06*Math.sin(now*23)), core = y+2.35-1.1*sink;
      this.sprites.draw(HALO,x,core,z,size*3.4,size*3.4,0,0x1f7dff,.8*heat,1);
      this.sprites.draw(HALO,x,core,z,size*1.7,size*1.7,0,0x8fe8ff,.95*heat,1);
      this.sprites.draw(SPARK,x,core,z,size*1.15,size*1.15,now*2.4,0xffffff,heat,1);
      this.shed(x,core,z,8,blue,(.35+.45*w.made)*heat);
      for (let k=0;k<4;k++) {
        // One horn after the other hands its charge over to the ball.
        const [u,v] = horn(k), t = (now*1.7+k*.25)%1, hot = Math.max(0,1-t*2.2);
        this.sprites.draw(HALO,u,y+3.74,v,(.7+1.3*hot)*heat,(.7+1.3*hot)*heat,0,blue,.5+.5*hot,1);
        const q = Math.min(1,t*1.6), px = u+(x-u)*q, py = y+3.74+(core-y-3.74)*q, pz = v+(z-v)*q, dx = x-u, dy = core-y-3.74, dz = z-v, n = Math.hypot(dx,dy,dz);
        if (q < 1) this.sprites.line(NEEDLE,px-dx/n*.55,py-dy/n*.55,pz-dz/n*.55,dx/n,dy/n,dz/n,1.1,.34,0xc8f6ff,.95*heat,1);
        if (rand() < .1*heat*(dt > 0 ? 1 : 0)) {
          const arc = this.emit(ARC,(u+x)/2,(y+3.74+core)/2,(v+z)/2,n*.95,0,.09+rand()*.07,0xaef0ff,.95,1);
          arc.wide = .3; arc.spin = Math.atan2(dy*Math.cos(.91)-dz*Math.sin(.91),dx); arc.turn = 0;
        }
      }
      for (let i=0;i<10;i++) {
        // Motes that spiral in along the rings.
        const t = (now*.55+i*.1)%1, r = (1-t)*2.1+.2, q = now*2.6+i*2.4+t*3;
        this.sprites.draw(SPARK,x+Math.sin(q)*r,core+(1-t)*.5*Math.sin(i*1.7),z+Math.cos(q)*r,.2*heat,.2*heat,0,0x9feaff,.9*heat*Math.min(1,t*5),1);
      }
    }
    if (w.shut > 0) {
      // Light leaks out between the blades.
      const leak = w.shut*(.25+.4*w.made)*(.8+.2*Math.sin(now*3.1));
      for (let k=0;k<3;k++) { const r = k*Math.PI/3; this.sprites.line(NEEDLE,x-Math.sin(r)*1.2,y+1.54,z-Math.cos(r)*1.2,Math.sin(r),0,Math.cos(r),2.4,.2,0x8fe6ff,leak,1); }
    }
    if (sink > 0) {
      // The well is full of light, and the mast comes up in it.
      const glow = (a.cooldown > 0 ? 1 : .5)*(1-w.shut)*(.8+.2*Math.sin(now*2.2));
      this.sprites.draw(HALO,x,y+1.35,z,4.2,3.3,0,0x2f8dff,.75*glow,1);
      this.sprites.draw(HALO,x,y+1.2,z,2.2,1.7,0,0xaef0ff,.7*glow,1);
      this.shed(x,y+1.6,z,7,blue,.5*glow);
      if (dt > 0) for (let n=dt*(a.cooldown > 0 ? 26 : 7)*(1-w.shut)+rand();n>=1;n--) {
        const r = rand()*6.283, d = .3+rand()*.8;
        this.emit(SPARK,x+Math.sin(r)*d,y+1.2,z+Math.cos(r)*d,.13+rand()*.12,0,.9+rand()*.9,n%2 < 1 ? 0x6fd8ff : 0xe6fbff,.95,1,0,1.6+rand()*2.4,0);
      }
      if (!a.cooldown) {
        this.sprites.draw(HALO,x,y+AERIAL,z,1.3+.25*Math.sin(now*3),1.3+.25*Math.sin(now*3),0,blue,.8,1);
        this.sprites.draw(SPARK,x,y+AERIAL,z,.5,.5,now,0xffffff,.9,1);
        for (let i=0;i<4;i++) {
          // Quiet pulses climb the mast.
          const t = (now*.5+i*.25)%1;
          this.sprites.draw(HALO,x,y+1.5+t*2.9,z,.95-.4*t,.42,0,0x7fe4ff,.55*Math.sin(Math.PI*t),1);
        }
      }
    }
  }

  private charging(a: Actor, now: number, dt: number, pitch: number,
    inView: (x:number,z:number)=>boolean, targetKnown:boolean) {
    const p=a.cast!, t=Math.max(0,p.end-now);
    if (a.spec.gun==='nuke') { this.soar(a,now,dt,pitch,inView,targetKnown); return; }
    if (t>LAUNCH_TIME) return;
    const cold=a.faction==='ld', tint=cold?0x56eaff:0xff9d3e;
    if (visible(a) && inView(a.x,a.z)) {
      // The beam leaves the needle of the aerial.
      const y=elevation(a)+(cold && a.kind==='super' ? AERIAL : a.spec.height*.78);
      const power=clamp((LAUNCH_TIME-t)/2.25,0,1);
      const size=a.kind==='super' ? 2+power*6.8 : 4;
      this.sprites.draw(HALO,a.x,y,a.z,size,size,0,tint,.86,1);
      this.sprites.draw(SPARK,a.x,y,a.z,.46+power,.46+power,0,0xffffff,.98,1);
      for (let i=0;i<14;i++) {
        const r=now*5+i*2.4, d=2.62*(1-(now*1.26+i*.23)%1);
        this.sprites.draw(SPARK,a.x+Math.sin(r)*d,y+.24-d*.6,a.z+Math.cos(r)*d,.43,.11,r,tint,.96,1);
      }
      if (a.kind==='super' && t<3.16) {
        const w=clamp((3.16-t)*4,0,1)*clamp(t-1.32,0,1);
        if (w>0) this.column(a.x,a.z,y,y+Math.min(55,(3.16-t)*85),w*(1.08+Math.sin(30*now)*.15),tint,pitch);
        if (dt>0 && t>1.32) this.emit(NEEDLE,a.x,y,a.z,.12,.04,.89,0xbffcff,1,1,Math.sin(now*71)*3,12,Math.cos(now*71)*3);
      }
    }
    if (a.kind!=='super' || !targetKnown || !inView(p.x,p.z)) return;
    if (cold && t<1.95) {
      const power=1-t/1.95, r=(t*.5+.19)*p.radius;
      this.sprites.draw(WAVE,p.x,.37,p.z,r*2,r*2*Math.sin(pitch),0,tint,.78,1);
      this.column(p.x,p.z,Math.max(.24,(t-.68)*33),54,2.5*(t>.72 ? .32 : .53+power**6*4.1),tint,pitch);
      this.sprites.draw(HALO,p.x,.49,p.z,3+power*13,3+power*13,0,tint,1,1);
      if (dt>0 && t<.73) this.sparks(p.x,.44,p.z,3,7);
    }
  }

  // The nuclear missile from the moment its engines light. Flame and smoke
  // leave the nozzles straight along the body, whichever way it points: the
  // flame first, and out of its end the smoke, still rushing the same way
  // until the air stops it. What it leaves behind stands over the field. The
  // smoke is one column of the same breadth from the pit to the target: only its
  // age makes it wider. The air heats the body until it glows on its way down.
  private soar(a: Actor, now: number, dt: number, pitch: number, inView: (x:number,z:number)=>boolean, targetKnown: boolean) {
    const cast = a.cast!, since = now-cast.end+airtime(a,cast);
    if (since < 0) {
      // It stands fuelled in its pit and vents, more so when it is about to go.
      if (dt > 0 && visible(a) && inView(a.x,a.z)) for (let n=dt*(5+9*clamp(1+since/1.6,0,1))+Math.random();n>=1;n--) {
        const r = Math.random()*6.283, u = Math.sin(r), v = Math.cos(r), f = 1.2+Math.random()*1.6;
        this.volumes.add('puff',a.x+u*1.9,.7,a.z+v*1.9,.45+Math.random()*.35,1.3+Math.random()*.9,0xe8eaea,
          { growth:1.1+Math.random()*.8, opacity:.2+Math.random()*.2, vx:u*f, vy:.5+Math.random()*.6, vz:v*f, drag:1.3 });
      }
      return;
    }
    const p = poseOf(a,cast,now,this.pose), glow = glowOf(a,cast,p.way), burn = clamp(since*3.2,0,1)*(1+Math.sin(now*83)*.05), slant = Math.cos(pitch)/Math.sin(pitch);
    const x = p.x-p.dx*HALF, y = p.y-p.dy*HALF, z = p.z-p.dz*HALF, base = this.height(a.x,a.z);
    const seen = !a.side || this.known(p), room = p.dy > .2 ? Math.max(.6,(y-base-.15)/p.dy) : 99, low = Math.exp(-p.way/9);
    const nozzle = p.way-HALF, trail = this.laid.get(cast), from = spotAt(a,cast,nozzle-6,this.spot);
    // A jet does not bend: in a tight turn it breaks up into smoke sooner.
    const bend = Math.acos(clamp(((x-from[0])*p.dx+(y-from[1])*p.dy+(z-from[2])*p.dz)/(Math.hypot(x-from[0],y-from[1],z-from[2]) || 1),-1,1));
    const long = Math.min(room,(6.6+3*low)*burn*clamp(1.12-bend*1.1,.5,1));
    if (!seen) { if (trail) trail.run = null; }
    else {
      // As long as there is ground below, flame and smoke end there.
      const t: Trail = trail ?? { run:null, from:-HALF, puffs:-HALF };
      if (!t.run) { t.run = {}; if (a.side && trail) t.from = t.puffs = nozzle; }
      this.laid.set(cast,t);
      const smoke: Mark[] = [], load = clamp((long*1.25/9-.3)/.7,.06,1.2);
      wake(a,cast,p,Math.max(t.from,nozzle-230),.8,(px,py,pz,way) => {
        const ago = Math.max(0,now-passed(a,cast,way));
        // How hard the engine burns now is for the flame alone. The smoke behind
        // it never changes with it.
        if (py > base+.2 && ago < FUMES.doom.life) smoke.push({ x:px, y:py, z:pz, time:ago, way, load:way === nozzle ? load : 1 });
      });
      if (smoke.length > 1) this.plumes.lay(t.run,FUMES.doom,smoke);
      // Billows roll in the smoke. Not for a stretch that nobody was there to see.
      if (nozzle-t.puffs > 40) t.puffs = nozzle;
      if (dt > 0) for (;t.puffs < nozzle-long*.75;t.puffs+=.9) {
        const q = spotAt(a,cast,t.puffs,this.spot), sway = () => (Math.random()-.5)*1.1;
        if (q[1] < base+.8) continue;
        // All of one size, and none is gone before the smoke it rolls in.
        const c = this.volumes.add('puff',q[0]+sway(),q[1]+sway()*.6,q[2]+sway(),1.7+Math.random()*.2,FUMES.doom.life*(.92+Math.random()*.08),
          [0xd9d2c6,0xcfc8bc,0xe0dbd1][Math.random()*3|0],
          { growth:2.4+Math.random()*.4, heat:.7, opacity:.4+Math.random()*.08, to:.5, turn:(Math.random()-.5)*.35,
            vx:.32+(Math.random()-.5)*.2, vy:.34+(Math.random()-.5)*.2, vz:(Math.random()-.5)*.2 });
        c.age = Math.max(0,now-passed(a,cast,t.puffs)-.25);
      }
    }
    if (seen && glow > .02 && inView(p.x,p.z-p.y*slant)) {
      // The air in front of it is squeezed until it glows, and streams off along
      // the body in a sheath of fire.
      const nose = HALF*.94, u = p.x+p.dx*nose, v = p.y+p.dy*nose, w = p.z+p.dz*nose, lick = 1+Math.sin(now*71)*.07;
      const sheath = (l: number, wide: number, tint: number, alpha: number) => this.sprites.line(NEEDLE,u-p.dx*l*.46,v-p.dy*l*.46,w-p.dz*l*.46,p.dx,p.dy,p.dz,l*lick,wide,tint,alpha*glow,1);
      sheath(HALF*2+4+13*glow,5.6,0xff4a10,.75); sheath(HALF*2+2+6*glow,4.2,0xff9030,.7); sheath(HALF*1.5,3.4,0xffe0a4,.55);
      this.sprites.draw(HALO,u,v,w,7*glow*lick,6.4*glow*lick,0,0xff6a1c,.85*glow,1);
    }
    if (seen && burn > .03 && inView(x,z-y*slant)) {
      // The glow lies on the flame, which bends a little in a turn.
      const ray = (l: number, wide: number, tint: number, alpha: number) => {
        const q = spotAt(a,cast,nozzle-l,this.spot), w = ease(l), ux = x-q[0]-(x-p.dx*l-q[0])*w, uy = y-q[1]-(y-p.dy*l-q[1])*w, uz = z-q[2]-(z-p.dz*l-q[2])*w, n = Math.hypot(ux,uy,uz) || 1;
        this.sprites.line(NEEDLE,x-ux*.44,y-uy*.44,z-uz*.44,ux/n,uy/n,uz/n,l,wide,tint,alpha,1);
      };
      ray(long*.95,3,0xff5a12,.55); ray(long*.7,1.5,0xffa63e,.8); ray(long*.42,.8,0xfff3cf,1);
      const wide = (5.2+4*low)*burn, off = Math.min(room,wide*.3);
      this.sprites.draw(HALO,x-p.dx*off,y-p.dy*off,z-p.dz*off,wide,wide*.96,0,0xff7a1e,.75,1);
      this.sprites.draw(SPARK,x-p.dx*.55,y-p.dy*.55,z-p.dz*.55,1.5*burn,1.3*burn,0,0xfff2cf,1,1);
      // High up its light no longer reaches the ground.
      this.shed(x,Math.min(y,6.5),z,15,0xff8a34,.75*burn*clamp(1.2-y/30,0,1));
    }
    if (visible(a) && inView(a.x,a.z) && p.way < 15) {
      // The fire beats down into the pit until the missile is well clear.
      const fade = clamp((15-p.way)/7,0,1)*burn;
      this.sprites.draw(HALO,a.x,.9,a.z,12*fade,9*fade,0,0xff8420,.8*fade,1);
      this.shake = Math.max(this.shake,.17*fade);
      // The blast is thrown out of the pit all round, in billows of every
      // size: the fast ones roll out along the ground, the slow ones stay
      // and rise over the rim.
      if (dt > 0) for (let n=dt*90*fade+Math.random();n>=1;n--) {
        const r=Math.random()*6.283, u=Math.sin(r), v=Math.cos(r), far=Math.random()**1.4, f=3+far*12;
        this.volumes.add('puff',a.x+u*1.7,.5+Math.random()*.8,a.z+v*1.7,.9+Math.random()*1.1,1.7+Math.random()*1.7+far*.6,[0xc4b7a4,0xb3a593,0xd2c8b8][n%3|0],
          { growth:2.2+Math.random()*2.2, opacity:.34+Math.random()*.3, vx:u*f, vy:.5+(1-far)*1.9*Math.random(), vz:v*f, drag:1.1+Math.random()*.7 });
      }
    }
    // The ground below lights up red before it hits.
    const left = cast.end-now;
    if (targetKnown && left < 1.5 && inView(cast.x,cast.z)) {
      const near = (1-left/1.5)**2;
      this.sprites.draw(HALO,cast.x,.5,cast.z,5+near*13,4+near*10,0,0xff4a12,.75*near,1);
    }
  }

  // A truck that raises its missiles. The outriggers thump into the ground, the
  // valves at the tail let off gas, more and more of it, and as the lids spring
  // open the last of the cold air pours out of the tubes.
  private raised = new WeakMap<Actor, number>();
  private raising(a: Actor, dt: number) {
    const before = this.raised.get(a) ?? a.posture, up = a.posture, rand = Math.random, fx = Math.sin(a.yaw), fz = Math.cos(a.yaw), eagle = a.kind === 'eagle';
    this.raised.set(a,up);
    this.base = a.ground;
    const puff = (x: number, y: number, z: number, size: number, life: number, tint: number, extra: Partial<Cloud>) => this.cloud('puff',x,y,z,size,life,tint,extra);
    if ((before < .34) !== (up < .34)) for (const along of eagle ? [.1,-3] : [.7,-2.4]) for (const side of [-1,1]) {
      const x = a.x+fx*along+fz*side, z = a.z+fz*along-fx*side;
      for (let i=0;i<4;i++) { const r = i*1.57+rand(); puff(x,.2,z,.24,.8+rand()*.5,this.soil.dust,{ growth:.7, opacity:.5, vx:Math.cos(r)*1.9, vz:Math.sin(r)*1.9, vy:.2, drag:2.6 }); }
    }
    if (a.siege?.left && this.volumes.load < .75) for (let i=a.spec.rounds-a.siege.left;i<a.spec.rounds;i++) {
      const p = tubeOf(a,i), high = eagle ? 3.75 : 0, y = p.y-a.ground;
      for (let n=dt*(2+15*up*up)/a.spec.rounds+rand();n>=1;n--) {
        const r = rand()*6.283, f = .7+rand()*1.3;
        puff(p.x+Math.cos(r)*.22,y-.2,p.z+Math.sin(r)*.22,.2+rand()*.16,.9+rand()*.7,0xeef0f0,{ growth:.7+rand()*.5, opacity:.24+rand()*.16, vx:Math.cos(r)*f, vz:Math.sin(r)*f, vy:-.35, drag:1.7 });
      }
      if (!eagle) continue;
      if (before < .87 && up >= .87) {
        for (let k=0;k<5;k++) this.emit(NEEDLE,p.x,y+high,p.z,.05,0,.3+rand()*.2,0xffd79a,1,.95,(rand()-.5)*5,1.5+rand()*3,(rand()-.5)*5,12);
        for (let k=0;k<7;k++) { const r = k*.9+rand(), f = 1+rand(); puff(p.x,y+high,p.z,.24,.9+rand()*.5,0xf3f5f7,{ growth:.9, opacity:.5, vx:Math.cos(r)*f, vz:Math.sin(r)*f, vy:1.1+rand(), drag:1.8 }); }
      } else if (up > .87 && rand() < dt*13) puff(p.x+(rand()-.5)*.3,y+high,p.z+(rand()-.5)*.3,.18,1.1,0xf3f5f7,{ growth:.7, opacity:.34, vx:.4, vy:.5, vz:(rand()-.5)*.4, drag:.8 });
    }
    this.base = 0;
  }

  // Compressed gas throws a missile out of its tube: a white cloud that rolls
  // off along the ground on all sides and hardly any fire.
  private expel(e: Impact) {
    const {x,z} = e, rand = Math.random, eagle = e.kind === 'eagle', y = Math.max(.2,e.y-.2), mouth = eagle ? y+3.7 : y;
    this.emit(HALO,x,mouth,z,3.4,1,.16,0xfff2d6,.95,1);
    this.emit(HALO,x,mouth+.3,z,4.6,1.2,.4,0xff9a4a,.45,1);
    this.jet(x,mouth-.2,z,0,1,0,eagle ? 2.4 : 1.4,1.4,.9,.14,0xffe3b0,.9,.95);
    const room = clamp(1.3-this.volumes.load,.4,1), n = Math.round(34*room), turn = rand()*6.283;
    for (let i=0;i<n;i++) {
      const a = turn+i*2.4, u = Math.cos(a), v = Math.sin(a), f = 1.5+(i+rand())/n*7.5;
      this.cloud('puff',x+u*.4,.35+rand()*.3,z+v*.4,.75+rand()*.4,1.7+rand()*1.3,i%4 || e.bare ? 0xf0eee9 : this.soil.dust,{ growth:2.3+rand()*1.3, opacity:.3+rand()*.1, vx:u*f, vz:v*f, vy:.25+rand()*.5, drag:1.9+rand()*.6 });
    }
    for (let i=0;i<12*room;i++) {
      const a = rand()*6.283, f = .5+rand()*1.2;
      this.cloud('puff',x+(rand()-.5)*.4,mouth+rand()*.5,z+(rand()-.5)*.4,.45+rand()*.3,1.5+rand()*.9,0xf6f5f2,{ growth:1.5+rand()*.8, opacity:.55, vx:Math.cos(a)*f, vz:Math.sin(a)*f, vy:3+rand()*5.5, drag:2.5 });
    }
    if (!e.bare) this.lumps(x,.2,z,9,3.6,this.soil.dust,this.soil.dirt);
    this.shock(.075);
  }

  // The engine lights in mid-air. The first fire swells up all round before the
  // jet gets hold of it and beats down on the ground below.
  private kindle(e: Impact) {
    const {x,y,z} = e, rand = Math.random, room = clamp(1.3-this.volumes.load,.4,1), tint = e.kind === 'eagle' ? 0xffb45e : 0xff8030;
    this.emit(HALO,x,y,z,10,2,.12,0xffffff,1,1);
    this.emit(HALO,x,y-.4,z,8,3,.6,tint,.75,1);
    this.emit(FIRE,x,y-.3,z,2.6,2.4,.16,0xfff0c4,1,.95);
    this.emit(CRATER,x,.25,z,9,2,.7,tint,.8,1);
    this.jet(x,y,z,0,-1,0,Math.max(2,y),0,1.5,.2,tint,1,.95);
    this.jet(x,y,z,0,-1,0,Math.max(1.5,y*.7),0,.7,.24,0xfff6da,1,1);
    this.cloud('air',x,y-.5,z,2.1,1.2,0xd6cfc4,{ growth:1.2, heat:1.25, vy:-1.5, drag:2 });
    for (let i=0;i<13*room;i++) {
      const a = i*2.4, up = rand()*2-1.3, f = 2.4+rand()*3;
      this.cloud('puff',x,y-.4,z,.6+rand()*.35,2.2+rand()*1.4,0xeee9e0,{ growth:1.9+rand(), opacity:.55, heat:i%3 ? .2 : .9, vx:Math.cos(a)*f, vy:up*f, vz:Math.sin(a)*f, drag:2.1 });
    }
    // It reaches the ground a blink later.
    this.wait = .13;
    for (let i=0;i<18*room;i++) {
      const a = i*.3491+rand()*.3, u = Math.cos(a), v = Math.sin(a), f = 6+rand()*8;
      this.cloud('puff',x+u*.5,.4,z+v*.5,.65+rand()*.4,2+rand()*1.6,i%3 ? 0xe4dccf : this.soil.dust,{ growth:2.3+rand()*1.5, opacity:.5, heat:i%2 ? .5 : 0, vx:u*f, vz:v*f, vy:.3+rand()*.9, drag:1.7 });
    }
    this.wait = 0;
    this.sparks(x,y,z,12,6);
    this.shock(.15);
  }

  // From the tube to the target. It hangs over the truck and lets off gas until
  // the engine lights. After that flame and smoke follow the very path that was
  // flown, from straight below the place where it hung.
  private ride = level();
  private loft(f: Flight, now: number, dt: number, slant: number, inView: (x: number, z: number) => boolean) {
    const t = now-f.start, rand = Math.random;
    if (t < 0) return;
    const fit = this.scale ? stature(f.kind,this.scale)*f.source.giant : 1, p = poised(f,now,fit,this.ride), {x,y,z,dx,dy,dz,way} = p;
    if (unseen(f)) { this.laid.set(f,{ run:null, from:way, puffs:way }); return; }
    const shown = inView(x,z-y*slant), eagle = f.kind === 'eagle';
    if (t < IGNITION) {
      if (!shown) return;
      const hot = clamp(1-t/.4,0,1);
      if (hot) { this.sprites.draw(HALO,x,y-.2,z,2.6*hot+.8,2.2*hot+.8,0,0xffc27a,.75*hot,1); this.shed(x,y,z,6,0xffb46a,.5*hot); }
      if (dt > 0) for (let n=dt*(t < EJECT ? 95 : 42)*clamp(1.4-this.volumes.load,.3,1)+rand();n>=1;n--) {
        const a = rand()*6.283, w = .25+rand()*.9;
        this.volumes.add('puff',x+(rand()-.5)*.24,y-rand()*.5,z+(rand()-.5)*.24,.3+rand()*.2,1.3+rand()*1,0xf4f3f0,{ growth:1.1+rand()*.8, opacity:.4+rand()*.15, vx:Math.cos(a)*w, vy:-2.2-rand()*2.2, vz:Math.sin(a)*w, drag:1.5 });
      }
      // The igniter spits before the engine takes hold.
      const near = clamp(1-(IGNITION-t)/.32,0,1);
      if (near) {
        this.sprites.draw(SPARK,x,y-.1,z,.9*near+.2,.9*near+.2,0,0xffe7b4,near,1);
        if (dt > 0 && rand() < dt*60) this.emit(NEEDLE,x,y-.1,z,.05,0,.3,0xffc46a,1,.95,(rand()-.5)*3.4,-2-rand()*4,(rand()-.5)*3.4,9);
      }
      return;
    }
    const trail = this.laid.get(f), fume = eagle ? FUMES.eagle : FUMES.scud, burn = clamp((t-IGNITION)/.28,.05,1)*(1+Math.sin(now*79+f.id)*.05), lit = f.start+IGNITION;
    const s: Trail = trail ?? { run:null, from:-1e3, puffs:0 };
    s.run ??= {};
    this.laid.set(f,s);
    // Straight down first: the jet that ran ahead of everything else.
    const marks: Mark[] = [], down = Math.min(f.y+HANG-this.height(f.x,f.z)-.5,(t-IGNITION)*24+.6), step = .7;
    const put = (at: number, ago: number, load: number) => {
      const q = pathAt(f,at,this.spot), m = seated(f,{ x:q[0], y:q[1], z:q[2], way:Math.max(0,at) },fit);
      marks.push({ x:m.x, y:m.y, z:m.z, time:ago, way:at, load });
    };
    for (let i=Math.ceil(Math.max(s.from,-down)/step);i*step<way-step*.4;i++) {
      const at = i*step, ago = Math.max(0,now-(at < 0 ? lit : when(f,at)));
      if (ago < fume.life) put(at,ago,1);
    }
    put(way,0,burn);
    if (marks.length > 1) this.plumes.lay(s.run,fume,marks,fit);
    // Billows roll in the smoke. Not for a stretch that nobody was there to see.
    if (way-s.puffs > 30) s.puffs = way;
    // The second of a pair dives through the black cloud of the first, which
    // covers the trail and leaves only the billows to be seen: they are wide
    // from the start and close up, in the colour of the smoke around them.
    const veil = f.end-now < 1.6 && this.hits.some(h => Math.hypot(h.x-f.tx,h.z-f.tz) < f.splash*.7), broad = veil ? 1.75 : 1;
    if (dt > 0 && this.volumes.load < (veil ? .95 : .85)) for (;s.puffs < way-fume.fire.long*.7;s.puffs+=veil ? .8 : 1.35) {
      const q = pathAt(f,s.puffs,this.spot), sway = () => (rand()-.5)*.5*broad;
      const c = this.volumes.add('puff',q[0]+sway(),q[1]+sway(),q[2]+sway(),((eagle ? .58 : .74)+rand()*.16)*broad,fume.life*(.85+rand()*.15),veil ? rand() < .5 ? 0xa79c92 : 0x8d837b : rand() < .5 ? fume.tint : 0xe0dad1,
        { growth:(eagle ? 1.1 : 1.45)+rand()*.4, heat:.6, opacity:(.4+rand()*.1)*(veil ? .8 : 1), to:.5, turn:(rand()-.5)*.4, vx:.32+(rand()-.5)*.24, vy:.32+(rand()-.5)*.2, vz:(rand()-.5)*.24 });
      c.age = Math.max(0,now-when(f,s.puffs)-(veil ? 0 : .2));
    }
    if (shown) {
      const long = fume.fire.long*burn*fit, ray = (l: number, wide: number, tint: number, alpha: number) =>
        this.sprites.line(NEEDLE,x-dx*l*.44,y-dy*l*.44,z-dz*l*.44,dx,dy,dz,l,wide,tint,alpha,1);
      ray(long*.85,1.5*fit,fume.fire.tint,.6); ray(long*.5,.75*fit,0xfff1cc,.95);
      const wide = (3.4+2.2*Math.exp(-way/6))*burn*fit;
      this.sprites.draw(HALO,x-dx*.5,y-dy*.5,z-dz*.5,wide,wide*.95,0,fume.fire.tint,.72,1);
      this.sprites.draw(SPARK,x-dx*.2,y-dy*.2,z-dz*.2,.95*burn*fit,.85*burn*fit,0,0xfff4d4,1,1);
      this.shed(x,Math.min(y,6.5),z,9,0xffa050,.6*burn*clamp(1.2-y/24,0,1));
      // On the way down the air in front of it glows and streams off along it.
      const heat = clamp((-dy-.25)/.55,0,1)*(eagle ? 1 : .5);
      if (heat > .02) {
        const h = HALVES[f.kind]!*2*fit, u = x+dx*h, v = y+dy*h, w = z+dz*h, lick = 1+Math.sin(now*71)*.08;
        const sheath = (l: number, broad: number, tint: number, alpha: number) => this.sprites.line(NEEDLE,u-dx*l*.46,v-dy*l*.46,w-dz*l*.46,dx,dy,dz,l*lick,broad,tint,alpha*heat,1);
        sheath(h+3+4*heat,1.9*fit,0xff5a18,.7); sheath(h+1,1.2*fit,0xffb468,.6);
        this.sprites.draw(HALO,u,v,w,2.8*heat*lick,2.6*heat*lick,0,0xff8a34,.85*heat,1);
      }
      if (way < 7) this.shake = Math.max(this.shake,.07*(1-way/7));
    }
    // The ground lights up in the last moment.
    const left = f.end-now;
    if (left < .6 && inView(f.tx,f.tz)) {
      const near = (1-left/.6)**2, g = this.height(f.tx,f.tz);
      this.sprites.draw(HALO,f.tx,g+.5,f.tz,2+near*7,1.6+near*5,0,0xff7a30,.75*near,1);
    }
  }

  // It comes straight down at many times the speed of sound with a ton in its
  // nose. A blink of white that lights the whole neighbourhood, then a ball of
  // fire that tears itself apart while the ground around it goes up in long
  // black fingers. Whatever it hit goes off as well, burning pieces rain down,
  // and a column as black as oil rolls up far above any house and stands there
  // over a pit that burns for a long time.
  private hits: { x: number; z: number; at: number }[] = [];
  private tremor = 0;
  private crater(e: Impact) {
    const {x,y,z,wet} = e, R = e.size, r = R*.46, rand = Math.random, now = performance.now();
    // The second one of a pair comes down in the fire of the first.
    this.hits = this.hits.filter(h => now-h.at < 3600);
    const again = this.hits.some(h => Math.hypot(h.x-x,h.z-z) < R*.7);
    this.hits.push({ x, z, at:now });
    // Weak devices get by with fewer layers of smoke.
    const room = clamp(1.45-this.volumes.load,.45,1)*(again ? .6 : 1)*[1,.8,.62][this.cataclysm.grade], some = (n: number) => Math.round(n*room);
    const soot = wet ? [0x93a1a8,0x7f8e96,0xaebbc1] : [0x352c26,0x251f1c,0x4a3c31], earth = wet ? STEAM : this.soil.dirt, light = again ? .55 : 1;
    // Light first: it reaches everything around before the fire is there.
    this.emit(HALO,x,y+2,z,R*8,-R*2,.16,0xfff0d0,.5*light,1);
    this.emit(HALO,x,y+1,z,R*3.4,-R*.8,.1,0xffffff,light,1);
    this.emit(HALO,x,y+1.6,z,R*2.8,R*1.2,.36,0xff5a14,.5*light,1);
    this.emit(CRATER,x,.26,z,R*2.9,R*.3,.5,0xffa040,.8*light,1);
    this.emit(CRATER,x,.27,z,R*1.9,R*.2,3,0xff5210,.85*light,1);
    if (!again) this.spike(x,y+.4,z,R*1.9);
    this.burst(x,Math.min(y,1.2),z,R,{ fire:.56, dirt:0, linger:0, heat:1, veil:1, smoke:soot[0], wet, kick:.3, trails:10, light:.8 });
    // Fire breaks out on all sides and is thrown up, one ball after the other.
    for (let i=0;i<some(9);i++) {
      const a = i*2.4+rand()*.5, u = Math.cos(a), v = Math.sin(a), k = i/8;
      this.wait = .03+k*.24;
      this.cloud('blast',x+u*r*(.95-.5*k),.2+k*r*1.1,z+v*r*(.8-.45*k)-.2,r*(1.4+rand()*.45-.35*k),1.25+rand()*.45+k*.35,soot[i%3],
        { growth:r*.7, heat:1.06-.1*k, vx:u*R*.75*(1-k*.6), vz:v*R*.55*(1-k*.6), vy:1.2+k*9, drag:2.1 });
    }
    this.wait = 0;
    if (!wet) this.crown(x,z,R,some(14),earth,this.soil.loose?.[0] ?? soot[2]);
    // The column. Every ball of it is thrown higher than the one before, and
    // the fire goes on glowing in its folds until it is half way up.
    for (let i=0;i<some(20);i++) {
      const k = i/19, a = i*2.4, d = r*(.5-.22*k)*Math.sqrt(rand());
      this.wait = .1+k*.62;
      this.cloud(k < .62 ? 'air' : 'puff',x+Math.cos(a)*d,.8+k*2,z+Math.sin(a)*d*.7-.4,r*(.6+rand()*.22-.1*k),2.3+rand()*.8+k*1.1,soot[i%3],
        { growth:r*(.6+.55*k), heat:k < .62 ? 1.16-1.15*k : 0, opacity:.96, vx:.5+(rand()-.5)*1.3, vy:5+k*21, vz:-.35+(rand()-.5)*.8, drag:1.2 });
    }
    // It opens where it comes to rest.
    for (let i=0;i<some(7);i++) {
      const a = i*.8976+rand()*.4;
      this.wait = .85+rand()*.3;
      this.cloud('puff',x+.6+Math.cos(a)*r*.4,R*1.35+rand()*1.6,z-.8+Math.sin(a)*r*.3,r*(.62+rand()*.2),2.6+rand()*.8,soot[i%2],{ growth:r*.85, opacity:.9, vx:.5+Math.cos(a)*r*.8, vz:Math.sin(a)*r*.5, vy:2.6, drag:1 });
    }
    // The dust it drives out along the ground.
    for (let i=0;i<some(16);i++) {
      const a = i*.3927+rand()*.3, u = Math.cos(a), v = Math.sin(a), f = R*(1.5+rand()*1.3);
      this.wait = .05+rand()*.1;
      this.cloud('puff',x+u*r*.9,.45,z+v*r*.9,r*(.3+rand()*.16),1.1+rand()*.8,wet ? STEAM : i%2 ? this.soil.dust : soot[2],{ growth:r*1.1, opacity:.4, from:.3, vx:u*f, vz:v*f, vy:.5+rand()*.8, drag:2.3 });
    }
    // What stood there goes off in its turn.
    if (!wet) for (let i=0;i<some(5);i++) {
      const a = rand()*6.283, d = R*(.3+rand()*.45), size = 1.3+rand()*1.1;
      this.wait = .22+i*.17+rand()*.1;
      const u = x+Math.cos(a)*d, v = z+Math.sin(a)*d;
      this.boom(u,.5,v,size,{ dirt:0, heat:1.02, smoke:soot[i%2] });
      this.cloud('dirt',u,.08,v-.3,size*1.7,1,earth,{ growth:size*.3 });
    }
    this.wait = 0;
    if (wet) {
      this.spout(x,z,4.2);
      for (let i=0;i<12;i++) { const a = i*.5236, d = R*(.35+(i%2)*.32); this.wait = .06+rand()*.24; this.spout(x+Math.cos(a)*d,z+Math.sin(a)*d,1.5+rand()*1.1); }
      this.wait = 0;
    } else {
      this.lumps(x,.4,z,some(38),11,this.soil.dirt,this.soil.dust);
      this.lumps(x,.4,z,some(20),16,0x3d342d,0x5e5044);
      this.debris.burst(x,.8,z,some(26),R*1.25,.26,this.base,some(9));
      // Burning pieces come down all around and set fire to where they land.
      for (let i=0;i<some(9);i++) {
        const a = i*2.4+rand(), d = R*(.6+rand()*.75), t = .8+rand()*.95, u = Math.cos(a)*d, v = Math.sin(a)*d, drop = 14;
        this.emit(HALO,x,.8,z,.75+rand()*.5,0,t,0xff8a2a,1,1,u/t,drop*t*.5,v/t,drop).life = t;
        this.emit(SPARK,x,.8,z,.3+rand()*.16,0,t,0xffe2a0,1,1,u/t,drop*t*.5,v/t,drop);
        this.wait = t;
        this.blaze(x+u,.12,z+v,.35+rand()*.4,1+rand()*1.6);
        this.cloud('hit',x+u,.1,z+v,.6+rand()*.4,.4,soot[2],{ heat:1.1 });
        this.wait = 0;
      }
      for (let i=0;i<some(9);i++) { const a = i*2.4+rand()*.6, k = Math.sqrt(i/9), d = R*.52*k; this.wait = .25+rand()*.5; this.blaze(x+Math.cos(a)*d,.15,z+Math.sin(a)*d*.8,2.5-1.3*k+rand()*.6,5.5-2*k+rand()*2); }
      this.wait = .5;
      this.smoulder(x,z,r*.8,some(6));
      this.wait = 0;
      // Embers dance up in the heat.
      for (let i=0;i<some(26);i++) {
        const a = rand()*6.283, d = r*Math.sqrt(rand());
        this.wait = .5+rand()*2.4;
        this.emit(SPARK,x+Math.cos(a)*d,.5+rand()*2,z+Math.sin(a)*d,.09+rand()*.1,0,1.1+rand()*1.2,i%2 ? 0xffa03a : 0xffd27a,1,1,.6+(rand()-.5)*2.4,2.6+rand()*3.4,(rand()-.5)*1.6,-.4);
      }
      this.wait = 0;
    }
    this.shock(.62*(again ? .7 : 1));
    this.tremor = Math.max(this.tremor,.2);
  }
  // The ground goes up around a great blast in a ragged crown: sheets of earth
  // that lean outwards, those at the back first, so that the fire stays in
  // front of them.
  private crown(x: number, z: number, R: number, n: number, first: number, second: number) {
    const rand = Math.random, turn = rand()*6.283, wait = this.wait;
    for (let i=0;i<n;i++) {
      const a = turn+(i+rand()*.5)/n*6.283, u = Math.cos(a), v = Math.sin(a), back = v < .2, far = R*(back ? .46 : .6);
      this.wait = wait+(back ? .02 : .1)+rand()*.06;
      this.cloud(i%3 ? 'dirt' : 'clods',x+u*far,.05,z+v*far*(back ? 1 : .9),R*(back ? .95 : .62)*(.8+rand()*.45),1.05+rand()*.4,i%2 ? first : second,
        { growth:R*.2, spin:-u*(.42+rand()*.25), vx:u*R*.5, vz:v*R*.4, drag:1.6 });
    }
    this.wait = wait;
  }
  private pose = still();
  private spot: [number,number,number] = [0,0,0];
  // Each missile's trail since it was last seen, and how far its billows go.
  private laid = new WeakMap<object, Trail>();
  // Which ground the player has seen, for what flies above it.
  private known: (p: Point) => boolean = () => true;
  private humming = new WeakMap<Actor, number>();
  // When a fighter was last seen coming to rest.
  private resting = new WeakMap<Actor, number>();
  // How hard an aircraft burns its fuel, and one trail for each engine.
  private burning = new WeakMap<Actor, { load: number; trails: object[] }>();

  private arc(x: number, y: number, z: number, angle: number, length: number, delay = 0) {
    const p = this.emit(ARC,x+Math.cos(angle)*length*.5,y+Math.sin(angle)*length*.32,z,length,0,.09+Math.random()*.12,0xc4f1ff,1,1);
    p.spin = angle; p.turn = 0; p.wide = .42; p.age -= delay;
  }

  // A round that found no target throws up dirt, or a spout over water.
  // The size follows the calibre, so a stray shell reads as a near miss.
  private splash(e: Impact) {
    const {x,z,gun} = e, heading = e.bearing ?? 0, fx = Math.sin(heading), fz = Math.cos(heading);
    const grade = gradeOf(e), big = gun === 'howitzer' || gun === 'naval' && grade > 1 || gun === 'bomb' || gun === 'cruise';
    const shell = gun !== 'burst' || grade > 0, blue = gun === 'pulse';
    if (e.wet) { this.spout(x,z,big ? 1.9 : gun === 'torpedo' ? .75 : gun === 'burst' ? .42+.3*grade : 1.2); return; }
    if (breaker(e)) { this.shell(x,.3,z,3.4,{ dirt:.95, fire:.95, bearing:heading, trails:1, kick:.06 }); return; }
    if (shell) {
      // It hurt nobody, so the blast is not as wide.
      if (blue) this.plate(x,.35,z,1.9,heading,{ metal:false });
      if (gun === 'burst') { this.pip(x,.2,z,1.4,heading,false,this.soil.dust,true); this.cloud('dirt',x,.06,z,.7,.45,this.soil.dirt,{ vx:fx*.6, vz:fz*.6 }); return; }
      this.shell(x,.3,z,big ? Math.min(7,e.size) : clamp(e.size*[.6,.7,.85][grade],2,3.8),{ dirt:big ? 1.1 : .95, fire:gun === 'cannon' || blue ? .7 : 1, bearing:heading, trails:big ? 2 : 1, kick:big ? .1 : .05 });
      return;
    }
    const size = .55;
    this.spurt(x,.06,z,1,fx,fz);
    // Guns fire fast. Every other round is enough to keep the dust up.
    if (Math.random() < .45) return;
    this.cloud('dirt',x,.06,z,size,.42+Math.random()*.16,Math.random() < .5 ? this.soil.dust : this.soil.dirt,{ vx:fx*.8, vz:fz*.8, opacity:.9 });
    this.cloud('clods',x,.06,z,size*1.05,.5,this.soil.dirt,{ vx:fx*.6, vz:fz*.6 });
  }

  // Loss of a unit or building.
  private ruin(e: Impact) {
    const {x,y,z} = e, a = e.wreck;
    if (!a) { this.boom(x,y,z,1+e.size,{ shards:8, linger:2 }); return; }
    const {spec} = a, r = spec.radius*spec.trim;
    if (spec.group === 0) {
      this.cloud('puff',x,.5,z,.5,.8,this.soil.dust,{ growth:.6, opacity:.55, vy:.4 });
      if (a.burnUntil > 0) this.blaze(x,.15,z,.7,2.2);
      return;
    }
    if (spec.size) {
      // The structure collapses in a chain of blasts under a wall of dust.
      this.boom(x,1,z,r*1.15,{ shards:26, linger:3, heat:1.05 });
      for (let i=0;i<7;i++) {
        this.wait = .12+i*.13;
        const u = (Math.random()-.5)*r*1.7, v = (Math.random()-.5)*r*1.5;
        this.boom(x+u,.8,z+v,1.2+Math.random()*r*.32,{ dirt:.7 });
      }
      this.wait = .1;
      for (let i=0;i<14;i++) {
        const q = i*2.4, u = Math.cos(q), v = Math.sin(q);
        this.cloud('puff',x+u*r*.7,.6,z+v*r*.7,1.2+r*.24,2.2+Math.random()*1.3,this.soil.dust,{ growth:2.4, opacity:.8, vx:u*4, vz:v*4, vy:.5, drag:1.8 });
      }
      for (let i=0;i<5;i++) {
        this.wait = .5+i*.2;
        this.blaze(x+(Math.random()-.5)*r*1.4,.15,z+(Math.random()-.5)*r*1.2,1+Math.random()*.8,4+Math.random()*3);
      }
      this.wait = 0;
      this.smoulder(x,z,r*.6,9);
      this.shock(.34);
      return;
    }
    if (isShip(a.kind)) {
      this.boom(x,.7,z,1.5+r*.8,{ shards:16, dirt:0, linger:4, heat:1.05 });
      const u = Math.sin(a.yaw), v = Math.cos(a.yaw), l = a.box.length;
      for (let i=0;i<4;i++) {
        this.wait = .22+i*.3;
        const d = (Math.random()-.5)*l*1.7;
        this.boom(x+u*d,.7,z+v*d,1+r*.45,{ dirt:0, linger:1 });
        this.spout(x+u*d+(Math.random()-.5)*2,z+v*d+(Math.random()-.5)*2,1.3);
      }
      this.wait = 2.6;
      this.spout(x,z,1.6+r);
      this.wait = 0;
      for (let i=0;i<3;i++) this.blaze(x+u*(i-1)*l*.55,.5,z+v*(i-1)*l*.55,1.1+Math.random()*.5,2.6);
      return;
    }
    if (spec.air && !a.landed) {
      this.boom(x,y,z,1.3+r*.65,{ shards:12, heat:1.05 });
      // It trails fire all the way down, then goes up on the ground.
      const dx = a.stepX*22, dz = a.stepZ*22, big = r > 1.3;
      for (let i=0;i<17;i++) {
        const t = i/17, drift = t*(2-t), h = Math.max(.4,y*(1-1.3*t*t));
        this.wait = t*1.1;
        this.cloud(i%2 ? 'puff' : 'air',x+dx*drift,h,z+dz*drift,.75+r*.25,1.3+Math.random()*.4,0x453f3b,{ growth:.9, heat:1.1, vx:.4, vy:.6 });
      }
      this.wait = 1.08;
      this.boom(x+dx,.5,z+dz,big ? 3.4 : 2.1,{ linger:4 });
      this.blaze(x+dx,.15,z+dz,big ? 2 : 1.3,4.5);
      this.wait = 0;
      return;
    }
    const heavy = r > .95;
    this.boom(x,.6,z,1.35+r*1.05,{ shards:heavy ? 18 : 12, linger:2, heat:1.05 });
    if (spec.group === 1 && spec.tier > 1) {
      // Fire shoots out of the hatches before the rest of its shells go up.
      for (let i=0;i<4;i++) {
        this.wait = .1+i*.11;
        this.jet(x+(Math.random()-.5)*.4,1.1,z+(Math.random()-.5)*.4,(Math.random()-.5)*.2,1,(Math.random()-.5)*.2,3+r+Math.random()*1.5,1.4,.9+r*.3,.26,0xff8f34,1,.95);
        this.cloud('air',x,1.6+i*.5,z,.7+r*.2,.6,0x3c3632,{ heat:1.4, vy:4.5, drag:1.8 });
      }
      this.wait = 0;
    }
    // Ammunition cooks off a moment later.
    this.wait = .28+Math.random()*.25;
    this.boom(x+(Math.random()-.5)*r,1.1,z+(Math.random()-.5)*r,.9+r*.5,{ dirt:0 });
    if (heavy) { this.wait += .34+Math.random()*.2; this.boom(x+(Math.random()-.5)*r*1.4,.8,z+(Math.random()-.5)*r,.7+r*.34,{ dirt:0, linger:1 }); }
    this.wait = .2;
    this.blaze(x,.55,z,.8+r*.75,4.6);
    this.wait = 0;
    this.pyre(x,z,.34+r*.28,heavy ? 22 : 16);
  }

  // A burning wreck: thick black smoke that leaves it narrow, leans with the
  // wind and grows wide and thin on its way up.
  private pyre(x: number, z: number, size: number, n: number) {
    for (let i=0;i<n;i++) {
      // Every puff comes up inside the one before, so that it is one column.
      const p = this.cloud('puff',x+(Math.random()-.5)*size*.35,1,z+(Math.random()-.5)*size*.3,size*(.95+Math.random()*.25),1.9+Math.random()*.7,i%4 ? 0x2f2b28 : 0x46403b,
        { growth:size*(1.5+Math.random()*.5), opacity:.74, from:.16, vx:1.15+Math.random()*.25, vy:2.5+Math.random()*.4, vz:-.1+Math.random()*.16, drag:.16 });
      p.age -= .3+i*.25;
    }
  }

  private smoulder(x: number, z: number, size: number, n: number) {
    for (let i=0;i<n;i++) {
      const p = this.cloud('puff',x+(Math.random()-.5)*size,1.1,z+(Math.random()-.5)*size*.6,size*1.05,2.6,0x3b3634,{ growth:size*1.7, opacity:.82, vx:.85, vy:1.75, vz:.15 });
      p.age -= .5+i*.42;
    }
  }

  // Muzzle flash, its glow on the ground and the smoke that drifts away.
  private flash(e: Impact) {
    const {gun} = e, mouth = e.round && this.muzzles.get(e.round);
    const angle = e.bearing ?? 0, dx = mouth?.ux ?? Math.sin(angle), dz = mouth?.uz ?? Math.cos(angle), dy = mouth?.uy ?? 0;
    // A missile lies with its middle at the mouth. Its fire is at the other end.
    const made = e.round && gun !== 'torpedo' ? makeOf(e.round) : null, tail = made ? MISSILES[made].long*this.grow(e.round!)*.62 : 0;
    const x = (mouth?.x ?? e.x)-dx*tail, z = (mouth?.z ?? e.z)-dz*tail, y = (mouth ? mouth.y-this.base : e.y)-dy*tail, blue = gun === 'pulse', own = e.round?.source;
    const tint = blue ? 0x74d4ff : 0xffb14a, bore = own ? tracerOf(own,e.arm).bore : .03, low = y < 2.9;
    // The flash stays on the barrel of whoever fires on the move.
    const ride = (p: { vx: number; vz: number }) => { if (own) { p.vx = own.stepX/STEP; p.vz = own.stepZ/STEP; } };
    const tongue = (length: number, width: number, life: number, color: number, back = false) => {
      const s = back ? -1 : 1, start = length*.05*s;
      ride(this.jet(x-dx*start,y-dy*start,z-dz*start,dx*s,dy*s,dz*s,length,length*.25,width,life,color,1,.95));
    };
    const star = (size: number, life = .09, wide = 3.1) => {
      ride(this.emit(HALO,x,y,z,size*wide,0,life*1.9,tint,1,1));
      ride(this.emit(FIRE,x+dx*size*.3,y+dy*size*.3,z+dz*size*.3,size,size*.3,life,blue ? 0xe4faff : 0xfff3cb,1,.9));
    };
    switch (gun) {
      case 'burst': {
        if (quiet(e.kind)) {
          // Only the gas that leaks out of the silencer.
          ride(this.emit(HALO,x,y,z,.7,0,.07,0xffc88a,.45,1));
          if (Math.random() < .5) this.cloud('puff',x+dx*.1,y,z+dz*.1,.1,.45,0xc9c6bf,{ growth:.3, opacity:.34, vx:dx*1.4, vz:dz*1.4, drag:2.6 });
        } else {
          // The larger the calibre, the more fire comes out of the barrel. No
          // two flashes of a burst are alike.
          const big = bore > .032, small = bore < .024, s = (.34+bore*10)*(small ? .52 : big ? .9 : .74), roll = .7+Math.random()*.6;
          star(s*.8,.045,2);
          tongue(s*1.9*roll,s*.5,.05,0xff9a3e);
          tongue(s*1.15*roll,s*.32,.045,0xfff0c4);
          if (big) {
            // A lick of burning gas, and smoke that hangs before the barrel. At
            // this rate of fire a part of the rounds is enough to feed it.
            const share = e.kind === 'shilka' ? .2 : .5;
            if (this.volumes.load < .7 && Math.random() < share) this.cloud('puff',x+dx*.45*s,y+dy*.45*s,z+dz*.45*s,.2*s,.24,0xb08a66,{ growth:.4*s, heat:.7, opacity:.4, vx:dx*3, vy:dy*3, vz:dz*3, drag:6 });
            if (Math.random() < share) this.cloud('puff',x+dx*.6*s,y+dy*.6*s,z+dz*.6*s,.24*s,.75,0x9a9694,{ growth:.6*s, opacity:.4, vx:dx*1.6, vy:.25+dy*1.6, vz:dz*1.6, drag:3 });
          }
        }
        // Spent cases.
        if (Math.random() < .5) this.emit(NEEDLE,x-dx*.5,y,z-dz*.5,.035,0,.5,0xe0a648,1,.3,dz*2.4,2.2,-dx*2.4,13);
        break;
      }
      case 'cannon': case 'howitzer': case 'naval': case 'pulse': {
        const s = gun === 'howitzer' ? 1.8 : gun === 'pulse' ? 1.75 : gun === 'naval' ? .75+bore*9 : .7+bore*6;
        // Two frames of white fire at the mouth.
        star(s*.85,.06,2.4);
        tongue(1.9*s,.62*s,.06,blue ? 0x8fe0ff : 0xffb050);
        tongue(1.05*s,.5*s,.05,0xffffff);
        // Gas also vents sideways where there is a muzzle brake.
        const flat = Math.hypot(dx,dz) || 1, full = this.volumes.load > .75;
        if (gun === 'howitzer' || e.kind === 'abrams' || e.kind === 'bunker')
          for (const q of [-1,1]) ride(this.jet(x-dx*.25,y-dy*.25,z-dz*.25,dz/flat*q*.94,.1,-dx/flat*q*.94,.72*s,.4,.5*s,.06,tint,.85,.95));
        if (low && !e.bare) this.emit(CRATER,x+dx*s*.6,.25,z+dz*s*.6,3.6*s,1.2,.14,tint,.6,1);
        // The second flash: gas that lights up again a little way in front of
        // the barrel, longer than it is wide, ragged, and gone in a blink. It is
        // drawn with soft light alone: smoke with folds in it reads as popcorn.
        const lit = blue ? 0xbfeaff : 0xffc274, dull = blue ? 0x5fa8e0 : 0xff8436, veer = (Math.random()-.5)*.16, roll = .85+Math.random()*.3;
        tongue(3*s*roll,.5*s,.075,lit);
        tongue(2.1*s,.3*s,.06,blue ? 0xf0fbff : 0xfff0c8);
        for (let i=0;i<(full ? 1 : 2);i++) {
          const off = veer+(i ? -.13 : .13), c = Math.cos(off), t = Math.sin(off), from = (.5+i*.35)*s;
          ride(this.jet(x+dx*from,y+dy*from,z+dz*from,dx*c+dz*t,dy,dz*c-dx*t,(2.1-.5*i)*s,.9*s,.62*s,.115+i*.02,dull,.5,.95));
        }
        // Thin pale smoke runs out along the line of fire, spreads and is gone.
        const soot = blue ? [0xc6d3df,0xb4c3d1] : [0xc9c0b2,0xb2aba1];
        this.wait = .03;
        for (let i=0;i<(full ? 2 : 4);i++) {
          const k = i/3, d = (.55+k*1.6)*s, side = (Math.random()-.5)*(.2+.3*k)*s;
          this.cloud('puff',x+dx*d+dz*side,y+dy*d-.1*s,z+dz*d-dx*side,(.5+.12*k)*s,.75+Math.random()*.35,soot[i%2],
            { growth:(.62+.3*k)*s, opacity:.46-.13*k, from:.3, vx:dx*(6-3*k)*s, vz:dz*(6-3*k)*s, vy:.25+dy*(6-3*k)*s, drag:4.6 });
        }
        this.wait = 0;
        // The blast slaps the ground under the barrel, or the water.
        if (e.wet && low) this.cloud('splash',x+dx*1.2,.05,z+dz*1.2,.7*s,.6,STEAM,{ opacity:.45, vx:dx*2, vz:dz*2 });
        else if (low && !e.bare && !full) for (let i=0;i<5;i++) {
          // Dust jumps up under the muzzle and is blown forward and aside.
          const a = (i-2)*.6+(Math.random()-.5)*.3, c = Math.cos(a), t = Math.sin(a), u = (dx*c+dz*t)/flat, v = (dz*c-dx*t)/flat, d = (.3+Math.random()*.9)*s;
          this.cloud('puff',x+u*d,.2,z+v*d,(.26+Math.random()*.12)*s,.7+Math.random()*.4,this.soil.dust,{ growth:(.6+Math.random()*.35)*s, opacity:.42, from:.24, vx:u*4.6*s, vz:v*4.6*s, vy:.3, drag:3.4 });
        }
        if (blue) {
          // Metal that has turned to plasma between the rails, thrown out in a
          // fan, and lightning that jumps back to the turret.
          tongue(3.4*s,1.5*s,.13,0x3f9cff);
          for (let i=0;i<6;i++) this.arc(x-dx*i*.25,y,z-dz*i*.25,Math.random()*6.28,1.1+Math.random()*1.2,i*.03);
          for (let i=0;i<9;i++) { const v = 9+Math.random()*13, w = (Math.random()-.5)*9; this.emit(NEEDLE,x,y,z,.07,0,.28+Math.random()*.2,i%2 ? 0xffc27a : 0xcdeeff,1,.95,dx*v+dz*w,(Math.random()-.2)*4,dz*v-dx*w,9); }
        }
        // The sleeves that carried a dart up the barrel let go of it and tumble
        // away to all sides.
        if (gun === 'cannon' && SABOT.has(e.kind!)) for (let i=0;i<3;i++) {
          const a = i*2.094+Math.random()*.5, w = Math.cos(a)*8, v = 24+Math.random()*8, p = this.emit(CLOD,x+dx*1.5,y+dy*1.5,z+dz*1.5,.24,0,.34+Math.random()*.12,0xf2f4f6,1,.25,dx*v+dz/flat*w,dy*v+Math.sin(a)*3.4+1,dz*v-dx/flat*w,12);
          p.wide = .3; p.turn = 22*(Math.random()-.5);
        }
        this.shock(gun === 'cannon' ? .02+bore*.25 : gun === 'naval' ? .02+bore*.4 : .07);
        break;
      }
      case 'cruise':
        // The booster lights inside the hull and steam rolls over the deck. Out
        // of a boat that is under way, the sea bursts open first.
        if (e.wet) this.spout(x,z,1.15);
        star(1.1,.14);
        for (let i=0;i<8;i++) {
          const a = i*.785+.3;
          this.cloud(i%4 ? 'puff' : 'air',x+Math.cos(a)*.25,Math.max(.3,y+.1),z+Math.sin(a)*.25,.36,1.1+Math.random()*.4,0xe6e2da,
            { growth:.95, heat:.9, opacity:.72, vx:Math.cos(a)*3.2, vz:Math.sin(a)*3.2, vy:.7, drag:2.6 });
        }
        this.emit(CRATER,x,.2,z,5,1.5,.24,0xff8a2e,.85,1);
        this.shock(.05);
        break;
      case 'rocket': case 'salvo': case 'plasma': case 'torpedo': {
        const {kind} = e, box = kind === 'himars', up = dy > .8, soft = kind === 'javelin' || gun === 'torpedo';
        const s = gun === 'plasma' || kind === 'mi171' || kind === 'su30' ? .62 : box || kind === 'gepard' || kind === 'sam' ? 1.3 : 1;
        if (soft) {
          // A small charge throws it clear. Nothing burns yet.
          if (gun === 'rocket') ride(this.emit(HALO,x,y,z,1.4,0,.1,0xffc27a,.7,1));
          for (let i=0;i<3;i++) this.cloud('puff',x-dx*i*.1,y,z-dz*i*.1,.2,.7+Math.random()*.2,0xdcd9d2,{ growth:.55, opacity:.5, vx:dx*(1.6-i*2.6), vz:dz*(1.6-i*2.6), vy:.3, drag:2.6 });
          break;
        }
        star(.5*s);
        tongue(1.9*s,.62*s,.11,0xffb45a,true);
        if (this.volumes.load > .7) break;
        if (up) {
          // Out of a cell in the deck: the flame has nowhere to go but up.
          for (let i=0;i<6;i++) {
            const a = i*1.047+.3;
            this.cloud(i%3 ? 'puff' : 'air',x+Math.cos(a)*.2,Math.max(.3,y+.1),z+Math.sin(a)*.2,.3,1+Math.random()*.4,0xeeebe4,{ growth:.8, heat:.9, opacity:.66, vx:Math.cos(a)*2.6, vz:Math.sin(a)*2.6, vy:.8, drag:2.6 });
          }
          break;
        }
        // The blast that comes out at the back is as fierce as the front. It
        // sweeps up the ground behind whoever fired.
        const back = kind === 'b41' ? 1.1 : box ? 1.75 : kind === 'sam' ? .8 : .4, n = kind === 'b41' ? 5 : box ? 6 : 3;
        for (let i=0;i<n;i++) this.cloud(i ? 'puff' : 'air',x-dx*(back+i*.35),Math.max(.25,y-dy*(back+i*.35)),z-dz*(back+i*.35),(.3+i*.03)*s,.8+Math.random()*.5,0xd6d2ca,
          { growth:(.9+i*.1)*s, heat:.9, opacity:.62, vx:-dx*(8-i)*s*.8+(Math.random()-.5), vz:-dz*(8-i)*s*.8+(Math.random()-.5), vy:.3-dy*2, drag:2.8 });
        if (low && !e.wet && !e.bare && (box || kind === 'b41')) for (let i=0;i<4;i++) {
          const w = (i-1.5)*.8;
          this.cloud('puff',x-dx*(back+.8)+dz*w*.5,.28,z-dz*(back+.8)-dx*w*.5,.4*s,1.2,this.soil.dust,{ growth:1.2*s, opacity:.5, vx:-dx*4.4+dz*w*2, vz:-dz*4.4-dx*w*2, vy:.35, drag:2.2 });
        }
        break;
      }
      case 'drone':
        // It drops off its pylon and starts its propeller.
        this.cloud('puff',x,y,z,.16,.5,0xcfd2cc,{ growth:.4, opacity:.34, vy:-.6 });
        break;
      case 'bomb': case 'nuke': break;
      default: star(.6);
    }
  }

  // A round that something stopped on its way: the same blast as on a target,
  // and pieces of whatever took it. They fly back towards the gun.
  private chip(e: Impact) {
    const {x,z,gun,wall} = e, y = Math.max(.35,e.y), rand = Math.random;
    const back = e.bearing ?? 0, bx = -Math.sin(back), bz = -Math.cos(back);
    const shell = gun === 'cannon', ion = gun === 'pulse', small = !shell && !ion;
    const power = shell || ion ? 1 : gradeOf(e) ? .6 : .34;
    if (shell || ion) this.boom(x,y,z,clamp(e.size*(gradeOf(e) > 1 ? .34 : .24),.9,1.9),{ cold:ion, dirt:0, heat:1.05 });
    else {
      this.emit(HALO,x,y,z,power*3,0,.09,0xffd08a,1,1);
      if (gradeOf(e)) this.cloud('hit',x,y-.1,z,1.3,.5,SOOT,{ heat:1.25 });
    }
    // Colours of the dust and of the two kinds of chips.
    const [dust,first,second] = wall === 'leaf' ? [0x6f7a3f,0x5f8a34,0x7a5a38] : wall === 'house' ? [0xb9b0a2,0xa79f92,0x6d6a66] :
      wall === 'brick' ? [0xbfa98f,0xa5614a,0xc2b190] : wall === 'iron' ? [0x6f655c,0x5a4a3e,0x7d4a2e] :
      wall === 'rock' ? [0xaaa294,0x9b9486,0x6f6a60] : [this.soil.dust,this.soil.dirt,this.soil.dust];
    if (wall === 'leaf') this.lumps(x,y+.2,z,small ? 4 : 16,small ? 2.6 : 4.4,first,0x86a548,bx*.6,bz*.6,true);
    // Grit sprays off the face, with a few lumps that can be told apart.
    if (wall !== 'iron') {
      this.cloud('clods',x+bx*.2,y-.1,z+bz*.2,small ? .5+power*.4 : 1.7,small ? .45 : .8,first,{ vx:bx*1.8, vz:bz*1.8 });
      this.lumps(x+bx*.15,y,z+bz*.15,small ? 2 : 11,small ? 2.6 : 4.6,first,second,bx,bz);
    }
    for (let i=0;i<(small ? 1 : 4);i++) this.cloud('puff',x+bx*(.2+i*.25),y+rand()*.3,z+bz*(.2+i*.25),(small ? .2 : .36)*(1+power*.4),.65+rand()*.5,dust,
      { growth:small ? .55 : 1.2, opacity:small ? .5 : .6, vx:bx*(1.4+rand()*2), vz:bz*(1.4+rand()*2), vy:.5+rand()*.7, drag:2.2 });
    if (small && wall !== 'leaf' && wall !== 'earth') this.ricochet(x+bx*.1,y,z+bz*.1,back,(wall === 'iron' ? .75 : .5)+power*.3);
    if (shell || ion) this.shock(.05);
  }

  // A hit on something solid.
  private strike(e: Impact) {
    // It goes off on the side that faced the gun, not in the middle.
    const back = e.bearing ?? Math.random()*6.28, deep = (e.on === 5 ? .7 : .5)*(e.girth ?? 0);
    const x = e.x-Math.sin(back)*deep, z = e.z-Math.cos(back)*deep;
    const {y,gun,size} = e, metal = e.on === 1 || e.on === 2 || e.on === 6, r = Math.min(3.4,.55+size*.24);
    const wet = e.wet, dirt = wet || e.on === 5 ? 0 : 1;
    // Rifles and machine guns leave little behind. Whatever explodes does so
    // as far as it hurts. The fire breaks out on the side that was hit.
    const grade = gradeOf(e), chips = () => { if (e.on === 5) this.lumps(x,y,z,8,4.4,0x8f887d,0x5f5a54,-Math.sin(back),-Math.cos(back)); };
    if (gun === 'burst' && (e.on === 3 || e.on === 4) && tracerOf({ kind:e.kind ?? 'rifleman', faction:SPECS[e.kind ?? 'rifleman'].faction ?? 'kc' } as Actor,e.arm).bore > .03) { this.flak(e); return; }
    if (gun === 'burst' && !grade) {
      this.tap(x,y,z,e.kind === 'tower' ? 1.3 : SPECS[e.kind ?? 'rifleman'].group ? 1.15 : 1,back,metal,e.on === 5 ? 0xb7aea0 : e.on === 0 ? this.soil.dust : 0x8d8478);
      if (e.on === 5) this.lumps(x,y,z,2,2.6,0x8f887d,0x5f5a54,-Math.sin(back),-Math.cos(back));
      return;
    }
    switch (gun) {
      case 'burst': this.pip(x,y,z,1.95,back,metal,e.on === 5 ? 0xb7aea0 : metal ? 0x9a948c : this.soil.dust,!e.on && !wet); if (e.on === 5) this.lumps(x,y,z,3,3,0x8f887d,0x5f5a54,-Math.sin(back),-Math.cos(back)); return;
      case 'cannon':
        // The howitzer of a gunship fires high explosive, everybody else at armour.
        if (e.kind === 'ac130') { this.shell(x,y,z,size,{ dirt, bearing:back, trails:2, kick:.09 }); if (metal) this.ricochet(x,y,z,back,1.5); return; }
        this.plate(x,y,z,(grade > 1 ? 1.95 : 1.3)*(e.kind === 'abrams' || e.kind === 'bunker' ? 1.12 : 1),back,{ metal, wet, smoke:e.on === 5 ? 0xb0a797 : metal ? 0x8b847b : this.soil.dust });
        if (!metal && dirt && grade > 1) this.cloud('dirt',x,.06,z,1.3,.6,this.soil.dirt,{ growth:.3 });
        chips();
        return;
      case 'howitzer': this.shell(x,y,z,size,{ dirt:dirt*1.1, bearing:back, trails:2, kick:.13 }); if (metal) this.ricochet(x,y,z,back,1.6); chips(); return;
      case 'naval': if (e.on === 6 || wet) this.plate(x,y,z,grade > 1 ? 1.9 : 1.35,back,{ wet:true, dark:0x5c554e }); else this.shell(x,y,z,size*(grade > 1 ? 1 : .85),{ dirt, bearing:back, trails:1, kick:grade > 1 ? .1 : .05 }); chips(); return;
      case 'bomb': if (e.on === 6 || wet) this.hull(x,y,z,3,back); else { this.shell(x,y,z,size*1.06,{ dirt:dirt*1.25, fire:1.35, smoke:0x37322e, bearing:back, trails:3, kick:.18 }); if (metal) this.ricochet(x,y+.4,z,back,2); } return;
      case 'rocket':
        if (breaker(e)) {
          // Made to break a tank: a small charge, but the fire and the smoke of
          // a tank shell and more, whatever it hits.
          // As large as a shell from a tank, with a darker smoke.
          this.plate(x,y,z,2.15,back,{ metal, wet, dark:0x4d4640, fire:1.12, smoke:metal ? 0x857d74 : this.soil.dust });
          if (!metal && dirt) this.cloud('dirt',x,.06,z,1.5,.65,this.soil.dirt,{ growth:.35 });
        } else if (e.on === 3 || e.on === 4) this.airburst(x,y,z,grade > 1 ? 2.1 : 1.6);
        else if (e.on === 6 || wet) this.hull(x,y,z,grade > 1 ? 2.5 : 1.7,back);
        // A shaped charge: more fire than a shell, and black smoke after it.
        else { this.plate(x,y,z,grade > 1 ? 2.2 : 1.6,back,{ metal, dark:0x4d4640, fire:1.12 }); if (!metal && dirt) this.shell(x,y,z,size*.8,{ dirt:.8, bearing:back, trails:1, kick:.05 }); }
        if (e.kind === 'javelin' && metal) {
          // Two charges, one behind the other, straight down through the roof.
          // Whatever burns inside comes back out of the hole.
          this.jet(x,y,z,0,1,0,2.3,.7,.5,.12,0xffa03c,1,.95);
          this.jet(x,y,z,0,1,0,1.5,.4,.24,.09,0xffffff,1,.95);
        }
        chips();
        return;
      case 'cruise':
        if (e.on === 6 || wet) this.hull(x,y,z,2.9,back); else { this.shell(x,y,z,size,{ dirt:dirt*1.1, fire:1.25, bearing:back, trails:3, kick:.13 }); if (metal) this.ricochet(x,y+.4,z,back,2); }
        return;
      case 'drone': if (e.on === 4) this.airburst(x,y,z,2); else { this.plate(x,y,z,2.2,back,{ metal, wet, dark:0x4d4640, fire:1.2 }); if (!metal && dirt) this.cloud('dirt',x,.06,z,1.6,.65,this.soil.dirt,{ growth:.35 }); } return;
      case 'torpedo':
        this.geyser(x,z,grade > 1 ? 2.5 : 1.7,grade > 1 ? .8 : .5);
        return;
      case 'salvo': this.shell(x,y,z,size*(grade > 1 ? 1 : .9),{ dirt:grade > 1 ? 1.1 : .9, fire:grade > 1 ? 1.1 : .9, bearing:back, trails:grade > 1 ? 2 : 1, kick:grade > 1 ? .12 : .05 }); if (metal) this.ricochet(x,y,z,back,1.4); return;
      case 'mine':
        if (wet) {
          // Under the keel: the sea domes up white and bursts into a column
          // twice as high as a mast.
          this.geyser(x,z,3,.35);
          this.wait = .5;
          for (let i=0;i<7;i++) { const a = i*.898; this.spout(x+Math.cos(a)*size*.7,z+Math.sin(a)*size*.7,.5+Math.random()*.4); }
          this.wait = 0;
          return;
        }
        // Straight up and black, with a skirt of dirt and burning fragments.
        this.shell(x,.3,z,size*1.12,{ dirt:1.35, fire:1.2, smoke:0x494340, trails:3, kick:.2 });
        this.wait = .05;
        this.cloud('dirt',x,.1,z,size*.62,1.1,this.soil.dirt,{ growth:.9 });
        this.wait = 0;
        return;
      case 'pulse':
        // Blue fire, and lightning that runs out to the edge of the blast.
        this.emit(HALO,x,y,z,size*1.5,0,.09,0xbfe8ff,.8,1);
        for (let i=0;i<4;i++) this.arc(x,y,z,Math.random()*6.28,size*(.3+Math.random()*.25),i*.03);
        if (e.on === 6 || wet) this.hull(x,y,z,2.6,back); else this.plate(x,y,z,2.6,back,{ metal, dark:0x4d4640 });
        return;
      case 'plasma':
        if (e.on === 3 || e.on === 4) this.airburst(x,y,z,1.9);
        else if (e.on === 6 || wet) this.hull(x,y,z,2,back);
        else { this.plate(x,y,z,2.1,back,{ metal, dark:0x4d4640, fire:1.12, smoke:metal ? 0x857d74 : this.soil.dust }); if (!metal && dirt) this.shell(x,y,z,size*.8,{ dirt:.8, bearing:back, trails:1, kick:.05 }); }
        return;
    }
    this.boom(x,y,z,r,{ dirt, wet });
  }

  // A plant or a stone that gives way to a building.
  fell({x,z,sprite,size}: Card, biome: Biome) {
    this.base = this.height(x,z);
    const stone = isStone(sprite), tree = /^(tree|palm|banana)/.test(sprite), rand = Math.random;
    const [leaf,pale] = biome === 'snow' ? [0xd8e2ea,0x6d8068] : biome === 'desert' ? [0xa89a5e,0xc9b27c] : [0x5f8a34,0x86a548];
    this.wait = tree ? .35 : rand()*.15;
    this.cloud('puff',x,.3,z,tree ? .6 : .3,.9+rand()*.4,this.soil.dust,{ growth:tree ? 1.3 : .7, opacity:.5, vx:(rand()-.5)*.8, vy:.6 });
    if (stone) this.lumps(x,.3,z,6,2.8,0x9b9486,0x6f6a60);
    else {
      this.lumps(x,tree ? .9 : .3,z,tree ? 14 : 3,tree ? 3 : 1.8,leaf,pale,0,0,true);
      if (tree) this.lumps(x,.3,z,5,2.6,0x7a5a38,this.soil.dirt);
    }
    this.wait = this.base = 0;
  }

  // Something out in the open breaks: under a boot, under tracks or in a blast.
  smash({x,z,of,yaw,by}: Smash) {
    const rand = Math.random, bx = Math.sin(yaw), bz = Math.cos(yaw), fire = by === 2;
    this.base = this.height(x,z);
    const puff = (size: number, n: number, tint: number, opacity = .55) => {
      for (let i=0;i<n;i++) this.cloud('puff',x+(rand()-.5)*size,.25,z+(rand()-.5)*size,size*(.5+rand()*.3),.8+rand()*.5,tint,{ growth:size, opacity, vx:bx*.7+(rand()-.5), vz:bz*.7+(rand()-.5), vy:.5, drag:1.5 });
    };
    if (of === 'rail') {
      this.lumps(x,.5,z,by ? 12 : 3,by ? 3 : 1.5,0x8a6b47,0x5d452c,bx*(by ? 1 : .4),bz*(by ? 1 : .4));
      if (by) puff(.5,2,this.soil.dust,.4);
    } else if (of === 'pole') {
      this.lumps(x,.5,z,10,2.6,0x7a5f42,0x54412e,bx,bz);
      // It hits the ground with its whole length.
      this.wait = .85;
      for (let i=1;i<=3;i++) this.cloud('puff',x+bx*i*1.35,.15,z+bz*i*1.35,.5,.9+rand()*.4,this.soil.dust,{ growth:1, opacity:.5, vx:(rand()-.5)*1.2, vz:(rand()-.5)*1.2, vy:.4, drag:1.6 });
      this.wait = 0;
    } else if (of === 'hay') {
      this.lumps(x,.8,z,26,2.6,0xc9a95e,0x9c7f42,bx*.5,bz*.5,true);
      puff(.9,3,0xb9a068);
      // Dry straw burns high, and for a while.
      if (fire) {
        for (let i=0;i<4;i++) this.blaze(x+(rand()-.5)*1.1,.45+rand()*.5,z+(rand()-.5)*.9,.95+rand()*.35,7+rand()*3);
        for (let i=0;i<9;i++) { this.wait = i*.85; this.cloud('puff',x+(rand()-.5)*.6,1.3,z,.75,3.4+rand(),i < 5 ? 0x8d857a : 0x4b4540,{ growth:2.1, opacity:.62, vx:.8+rand()*.3, vy:1.7+rand()*.4, vz:.1, drag:.15 }); }
        this.wait = 0;
      }
    } else if (of === 'stones') {
      this.lumps(x,.5,z,18,3,0x9b958a,0x6f6a60,bx*.6,bz*.6);
      puff(.8,4,0xb3aa9a);
    } else if (of === 'drums') {
      // What is left in them goes up.
      this.burst(x,.5,z,1.25,{ fire:.5, dirt:.25, smoke:0x1d1a18 });
      for (let i=0;i<2;i++) this.blaze(x+(rand()-.5)*.9,.35,z+(rand()-.5)*.7,.75,5+rand()*3);
      for (let i=0;i<7;i++) { this.wait = .3+i*.9; this.cloud('puff',x+.1,1,z,.6,3.2+rand(),0x201d1b,{ growth:1.9, opacity:.8, vx:.8, vy:1.6+rand()*.4, vz:.1, drag:.15 }); }
      this.wait = 0;
    } else if (of === 'tyres') {
      this.lumps(x,.4,z,8,2.4,0x47433f,0x2b2826,bx,bz);
      for (let i=0;i<8;i++) { this.wait = .2+i*.9; this.cloud('puff',x,.6,z,.5,3+rand(),0x1e1b1a,{ growth:1.6, opacity:.78, vx:.8, vy:1.5+rand()*.4, vz:.1, drag:.15 }); }
      this.wait = 0;
    } else if (of === 'sacks') {
      this.lumps(x,.3,z,16,2.4,0xb5a67c,0x8d7f5c,bx*.5,bz*.5);
      puff(.9,4,0xc4b184);
    } else this.lumps(x,.5,z,16,3,0x8d7046,0x6b5433,bx*.7,bz*.7);
    this.base = 0;
  }

  // A tree, a rock or a ruin takes a heavy hit, or comes down for good.
  topple(b: Block, biome: Biome, down: boolean) {
    const {x,z,kind,radius} = b, rand = Math.random, size = b.tree ? b.tree.size*[1,1,1.5][b.tree.age] : radius;
    const [leaf,pale] = biome === 'snow' ? [0xd8e2ea,0x6d8068] : biome === 'desert' ? [0xa89a5e,0xc9b27c] : [0x5f8a34,0x86a548];
    this.base = this.height(x,z);
    // Dust that rolls away over the ground on every side.
    const roll = (r: number, n: number, tint: number, big: number, life: number) => {
      for (let i=0;i<n;i++) {
        const a = i/n*6.283+rand()*.6, u = Math.cos(a), v = Math.sin(a);
        this.cloud('puff',x+u*r*.5,.3+rand()*.4,z+v*r*.5,big*(.7+rand()*.5),life*(.7+rand()*.6),tint,{ growth:big*1.5, opacity:.72, vx:u*(1.6+r*.7), vz:v*(1.6+r*.7), vy:.5+rand()*.5, drag:1.7 });
      }
    };
    if (kind === 'tree') {
      this.lumps(x,1.5*size,z,down ? 20 : 9,down ? 3.4 : 2.4,leaf,pale,0,0,true);
      if (down) {
        const lean = b.push?.x ?? 1, length = 2.4*size;
        this.lumps(x,.35,z,9,3,0x8a6844,0x5f4630);
        this.cloud('clods',x,.05,z,.9*size,.6,this.soil.dirt);
        // It hits the ground with its whole length.
        this.wait = b.large ? 1.55 : 1;
        for (let i=1;i<=4;i++) this.cloud('puff',x+lean*length*i/4,.2,z+.2+rand()*.4,.5*size+rand()*.2,1+rand()*.5,this.soil.dust,{ growth:1.2*size, opacity:.6, vx:lean*.6*rand(), vz:(rand()-.3)*1.6, vy:.5, drag:1.6 });
        this.lumps(x+lean*length*.8,.4,z,20,3,leaf,pale,lean*.3,0,true);
        this.lumps(x+lean*length*.5,.2,z,6,2,0x7a5a38,this.soil.dirt);
      }
    } else if (kind === 'rock') {
      const [first,second,dust] = biome === 'snow' ? [0xb9c2cc,0x7c858f,0xd9e2ea] : biome === 'desert' ? [0xb98d62,0x8a6443,0xcfa87c] : [0x9b9486,0x6f6a60,0x8d8678];
      this.lumps(x,.7*size,z,down ? 26 : 8,down ? 5.2 : 3.4,first,second);
      if (down) {
        this.cloud('dirt',x,.05,z,1.5*size,.9,dust);
        for (let i=0;i<3;i++) this.cloud('clods',x+(rand()-.5)*size,.05,z+(rand()-.5)*size,1.3*size,.8,first);
        roll(size,9,dust,.55*size,1.5);
        this.shock(.07);
      } else this.cloud('puff',x,.6*size,z,.5,.9,dust,{ growth:1.1, opacity:.6, vy:.7 });
    } else {
      const metal = kind === 'wreck' || kind === 'crates';
      const [first,second,dust] = metal ? [0x6a5140,0x3f3833,0x8f857a] : [0xa5614a,0xc2b190,0xc4b59d];
      const half = Math.min(3,radius);
      if (!down) {
        this.lumps(x+(rand()-.5)*half,1.6,z+(rand()-.5)*half,12,3.6,first,second);
        for (let i=0;i<3;i++) this.cloud('puff',x+(rand()-.5)*half*1.4,1+rand(),z+(rand()-.5)*half,.7,1.3,dust,{ growth:1.6, opacity:.66, vy:.4 });
      } else {
        for (let i=0;i<5;i++) {
          this.wait = i*.11;
          this.lumps(x+(rand()-.5)*half*1.6,.6+rand()*1.4,z+(rand()-.5)*half*1.4,9,4.4,first,second);
          this.cloud('dirt',x+(rand()-.5)*half*1.5,.05,z+(rand()-.5)*half*1.3,1.6+rand()*.8,1,dust);
        }
        // The cloud swallows the ruin while it goes down.
        this.wait = .12;
        roll(half,16,dust,1.05,2.6);
        for (let i=0;i<5;i++) this.cloud('puff',x+(rand()-.5)*half*1.5,.8+rand(),z+(rand()-.5)*half,1.3,2.4+rand(),dust,{ growth:2.1, opacity:.7, vy:1+rand()*.6, vx:.3, drag:.9 });
        if (metal) { this.wait = 0; this.sparks(x,.9,z,8,5); this.debris.burst(x,.8,z,9,7,.34,this.base,kind === 'wreck' ? 2 : 0); }
        if (kind === 'wreck') { this.wait = .2; this.blaze(x,.15,z,1.1,4); }
        this.wait = 0;
        this.shock(.13);
      }
    }
    this.wait = this.base = 0;
  }

  // The shells of air defence go off next to the aircraft in black puffs, and
  // those that find nothing fill the sky around it.
  private flak({x,y,z,bearing = 0}: Impact) {
    for (let i=0;i<(this.volumes.load < .6 && Math.random() < .35 ? 2 : 1);i++) {
      const wide = i ? 2.6 : .9, u = x+(Math.random()-.5)*wide-Math.sin(bearing)*.4, v = y+(Math.random()-.5)*wide*.6, w = z+(Math.random()-.5)*wide-Math.cos(bearing)*.4;
      this.wait = i*Math.random()*.06;
      this.emit(HALO,u,v,w,1.1,0,.06,0xffe4b4,1,1);
      this.emit(SPARK,u,v,w,.5,0,.06,0xffffff,1,1);
      this.cloud('puff',u,v,w,.2,.85+Math.random()*.4,Math.random() < .5 ? 0x8d8881 : 0xaaa59d,{ growth:.62, opacity:.66, from:.06, vx:.4 });
      for (let k=0;k<3;k++) this.emit(NEEDLE,u,v,w,.045,0,.22,0xffc46a,1,.95,(Math.random()-.5)*13,(Math.random()-.5)*10,(Math.random()-.5)*13,4);
    }
    this.wait = 0;
  }

  // Things thrown clear that go on burning or bursting by themselves.
  private tossed: { sort: 'flare' | 'smoke'; x: number; y: number; z: number; vx: number; vy: number; vz: number; age: number; life: number }[] = [];
  private toss(sort: 'flare' | 'smoke', x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, delay = 0) {
    if (this.tossed.length < 90) this.tossed.push({ sort, x, y:y+this.base, z, vx, vy, vz, age:-delay, life });
  }
  private advance(dt: number, shown: (p: Point & { y: number }) => boolean) {
    if (!this.tossed.length) return;
    this.tossed = this.tossed.filter(p => {
      p.age += dt;
      if (p.age < 0) return true;
      const flare = p.sort === 'flare', slow = Math.exp(-dt*(flare ? 1.3 : .2));
      p.vx *= slow; p.vz *= slow; p.vy = (p.vy-(flare ? 5 : 11)*dt)*slow;
      p.x += p.vx*dt; p.y += p.vy*dt; p.z += p.vz*dt;
      const done = p.age >= p.life || p.y < this.height(p.x,p.z)+.1;
      if (!shown(p)) return !done;
      if (dt > 0) this.plumes.trace(p,flare ? FUMES.flare : FUMES.canister,p.x,p.y,p.z);
      if (flare) {
        const power = Math.min(1,(p.life-p.age)*3)*(.85+Math.random()*.3);
        this.sprites.draw(HALO,p.x,p.y,p.z,2.2*power,2.2*power,0,0xff9a3a,.8,1);
        this.sprites.draw(SPARK,p.x,p.y,p.z,.8*power,.8*power,0,0xfffbe2,1,1);
        this.shed(p.x,p.y,p.z,3,0xffb45a,.5*power);
      } else if (done) {
        this.base = 0;
        this.emit(HALO,p.x,p.y,p.z,1.2,0,.08,0xfff0cc,.8,1);
        for (let i=0;i<3;i++) this.cloud('puff',p.x+(Math.random()-.5)*.8,p.y+(Math.random()-.4)*.4,p.z+(Math.random()-.5)*.8,.7+Math.random()*.3,2.5+Math.random()*.8,[0xf0f0ec,0xdedfda,0xe8e6de][i],
          { growth:2.3+Math.random()*.7, opacity:.72, vx:p.vx*.25+(Math.random()-.5), vz:p.vz*.25+(Math.random()-.5), vy:.15, drag:1.3 });
      }
      return !done;
    });
  }

  // The laser, from its mirror to whatever it burns: a shaft of light with a
  // white core, pulses that race along it and metal that boils where it ends.
  private rays = new WeakMap<Actor, number>();
  private beam(a: Actor, now: number, dt: number, alpha: number) {
    const {ray} = a, mirror = this.nozzles.get(a);
    if (!ray || !mirror || ray.until < now) return;
    this.shaft(a,mirror,now,dt,alpha);
  }
  // Of one that nobody sees only the part over ground in sight.
  private stray(a: Actor, b: Battle, now: number, dt: number, alpha: number) {
    const ray = a.ray!, at = ray.until < now ? null : emerge(b,a,ray), far = Math.hypot(ray.x-a.x,ray.z-a.z) || 1;
    if (at) this.shaft(a,{ ...at, y:aimHeight(a)+(ray.y-aimHeight(a))*Math.hypot(at.x-a.x,at.z-a.z)/far },now,dt,alpha,false);
  }
  private shaft(a: Actor, o: Point & { y: number }, now: number, dt: number, alpha: number, whole = true) {
    const ray = a.ray!, {foe} = ray, fresh = !(now-(this.rays.get(a) ?? -9) < .3);
    this.rays.set(a,now);
    const x = foe ? foe.oldX+(foe.x-foe.oldX)*alpha : ray.x, z = foe ? foe.oldZ+(foe.z-foe.oldZ)*alpha : ray.z, y = foe ? aimHeight(foe) : ray.y;
    const dx = x-o.x, dy = y-o.y, dz = z-o.z, far = Math.hypot(dx,dy,dz) || 1, u = dx/far, v = dy/far, w = dz/far;
    const line = (shape: number, from: number, to: number, wide: number, tint: number, alpha: number) =>
      this.sprites.line(shape,o.x+u*(from+to)/2,o.y+v*(from+to)/2,o.z+w*(from+to)/2,u,v,w,to-from,wide,tint,alpha,1);
    const beat = .85+Math.random()*.3, {sprites} = this;
    const {giant} = a, s = 1.15*giant, rand = Math.random, blue = 0x2f7dff, ice = 0x86dcff;
    // It swells up when it is switched on and hums while it burns.
    const swell = (fresh ? 1.7 : 1)*(.94+.1*Math.sin(now*61)+.06*rand());
    line(BEAM,0,far,2.1*s*swell,blue,.2); line(BEAM,0,far,1.05*s*swell,blue,.5); line(BEAM,0,far,.48*s*swell,ice,.85);
    line(BEAM,0,far,.2*s,0xffffff,1); line(BEAM,0,far,.1*s,0xffffff,1);
    // Pulses run from the mirror to the target.
    for (let d=(now*46)%5.2;d<far;d+=5.2) line(NEEDLE,Math.max(0,d-2.6),d,.62*s,0xe6fbff,.9*Math.min(1,(far-d)/2));
    // The air around it is torn open: thin lightning winds about the shaft.
    if (dt > 0) for (let n=dt*34+rand();n>=1;n--) {
      const l = 1.5+rand()*2.2, d = rand()*Math.max(.1,far-l);
      const p = this.emit(ARC,o.x+u*d,o.y+v*d-this.base,o.z+w*d,l,0,.07+rand()*.06,ice,.85,1);
      p.ux = u; p.uy = v; p.uz = w; p.turn = 0; p.wide = (rand() < .5 ? -1 : 1)*.34;
    }
    // The mirror blazes, with a long flare across it.
    if (whole) sprites.draw(HALO,o.x,o.y,o.z,3.6*s*swell,3.6*s*swell,0,blue,.8,1);
    if (whole) sprites.draw(HALO,o.x,o.y,o.z,1.7*s*beat,1.7*s*beat,0,ice,1,1);
    if (whole) sprites.draw(SPARK,o.x,o.y,o.z,.95*s,.95*s,0,0xffffff,1,1);
    if (whole) sprites.draw(NEEDLE,o.x,o.y,o.z,5.2*s*beat,.3*s,0,ice,.8,1);
    this.shed(o.x,o.y,o.z,5*s,blue,.6*beat);
    // Where it ends, metal turns white, runs and burns.
    sprites.draw(HALO,x,y,z,4.6*s*beat,4.6*s*beat,0,0xff6a22,.6,1);
    sprites.draw(HALO,x,y,z,2.5*s*beat,2.5*s*beat,0,0xffc46a,.95,1);
    sprites.draw(SPARK,x,y,z,1.7*s*beat,1.7*s*beat,now*7,0xffffff,1,1);
    sprites.draw(NEEDLE,x,y,z,4.4*s*beat,.28*s,.5*Math.sin(now*9),0xd9f6ff,.7,1);
    this.shed(x,y,z,4*s,0xff9a4a,.5*beat);
    if (dt > 0) {
      this.base = 0;
      for (let n=dt*85+rand();n>=1;n--)
        this.emit(NEEDLE,x,y,z,.05+rand()*.05,0,.3+rand()*.4,[0xffb45a,0xfff0c8,0xffffff,0xff8a34][n&3],1,.95,(rand()-.5)*10-u*5,1+rand()*5,(rand()-.5)*10-w*5,13);
      if (this.volumes.load < .8) {
        if (rand() < dt*16) this.cloud('air',x+(rand()-.5)*.3,y,z+(rand()-.5)*.3,.34*s,.55,0x4a4542,{ growth:.4, heat:1.2, vy:1.1, vx:.3 });
        if (rand() < dt*14) this.cloud('puff',x,y+.1,z,.22,1.3,0x3f3a37,{ growth:.9, opacity:.66, vy:1.5, vx:.4 });
      }
      if (fresh) {
        this.emit(HALO,o.x,o.y,o.z,6*s,0,.14,ice,1,1);
        this.emit(HALO,x,y,z,5*s,0,.12,0xffffff,.9,1);
        this.cloud('sparks',x,y,z,1.3*s,.5,0xffffff,{ heat:1.35 });
      }
    }
  }

  // How far the shield round each command post is up, and the light that clings
  // to each unit.
  private vaults = new Map<Actor, number>();
  private coats = new WeakMap<Actor, Coat & { struck: number }>();
  private hum = new WeakMap<Actor, number>();
  coat(a: Actor): Coat | undefined { return this.coats.get(a); }
  // The two command vehicles at work: shields, waves and what they do to
  // everybody they reach.
  private fields(b: Battle, now: number, dt: number, delay: number, inView: (x: number, z: number) => boolean) {
    const t = clamp(delay/STEP,0,1), rand = Math.random, {sprites,forces,vaults} = this;
    this.base = 0;
    for (const post of vaults.keys()) if (!alive(post) || !visible(post)) vaults.delete(post);
    for (const a of b.actors) {
      if (!visible(a)) { this.coats.delete(a); continue; }
      const x = a.oldX+(a.x-a.oldX)*t, z = a.oldZ+(a.z-a.oldZ)*t, near = inView(x,z);
      if (a.spec.aura && a.build <= 0) {
        const up = Math.min(1,(vaults.get(a) ?? 0)+dt/.9), R = a.spec.range*(1-(1-up)**3);
        vaults.set(a,up);
        if (inView(x-R,z) || inView(x+R,z) || inView(x,z-R) || inView(x,z+R) || near) forces.shield(x,a.ground,z,Math.max(.1,R),Math.min(1,up*1.6),a.id);
      }
      if (!near) continue;
      let coat = this.coats.get(a);
      const stunned = a.stun > now, weak = a.numbed > now;
      if (a.ward || stunned || weak || coat) {
        // Coming back into the picture it has whatever it should have by now.
        if (!coat || now-coat.at > .5) this.coats.set(a,coat = { ward:coat || now-a.lastHit < .3 ? 0 : Number(!!a.ward), shock:0, hit:0, at:now, x, z, far:1, struck:a.lastHit });
        const ease = (from: number, to: number, pace: number) => from+clamp(to-from,-dt*pace,dt*pace);
        coat.at = now;
        coat.ward = ease(coat.ward,Number(!!a.ward),2.4);
        coat.shock = ease(coat.shock,stunned ? Math.min(1,(a.stun-now)*4) : weak ? .3 : 0,7);
        coat.hit = clamp(a.hit*2,0,1);
        if (a.ward) {
          // The shield it stands in, and where that is being hit.
          let post: Actor | null = null, least = Infinity;
          for (const p of vaults.keys()) if (p.side === a.side) { const d = (p.x-a.x)**2+(p.z-a.z)**2; if (d < least) { least = d; post = p; } }
          if (post) {
            coat.x = post.x; coat.z = post.z; coat.far = post.spec.range;
            if (a.lastHit-coat.struck > .45) {
              coat.struck = a.lastHit;
              let foe: Actor | null = null;
              for (const u of b.actors) if (u.target === a && u.side !== a.side && (!foe || u.lastFire > foe.lastFire)) foe = u;
              const from = foe && Math.hypot(foe.x-post.x,foe.z-post.z) > post.spec.range ? foe : a, turn = (rand()-.5)*.5, u = from.x-post.x, w = from.z-post.z;
              forces.strike(post.id,u*Math.cos(turn)-w*Math.sin(turn),w*Math.cos(turn)+u*Math.sin(turn),now);
            }
          }
        }
        if (!coat.ward && !coat.shock && !a.ward && !stunned && !weak) this.coats.delete(a);
        // A spark now and then jumps off somebody who has been switched off.
        if (stunned && dt > 0 && rand() < dt*2.6) {
          const angle = rand()*6.28, wide = Math.max(.4,a.spec.size ? a.radius*.8 : a.box.width*.9);
          this.arc(x+Math.cos(angle)*wide,elevation(a)+a.spec.height*(.3+rand()*.6),z+Math.sin(angle)*wide,rand()*6.28,.7+wide*.5*rand());
        }
      }
      if (a.spec.surge) this.capacitor(a,b,now,dt);
      if (a.spec.tags) this.scout(a,b,now,dt);
    }
    for (const p of b.pulses) {
      const reach = Math.min(p.far,(now-p.at)*p.speed), y = this.height(p.x,p.z), left = clamp((1-reach/p.far)/.16,0,1);
      const hidden = !(p.open ?? !p.side);
      const start = clamp(reach/2.4,0,1);
      if (p.arc) { forces.wave(p.x,y+.4*(1-start),p.z,p.bearing!,p.arc,reach,9,1+1.6*start,left**.6*start,(p.at*3.7+p.source.id)%17,2.1,hidden); continue; }
      forces.storm(p.x,y,p.z,reach,p.speed,1+1.9*start,left**.6,(p.at*1.9)%17,hidden);
      // Stray bolts crackle over the ground it has just passed.
      if (dt > 0) for (let n=dt*(26+reach*.9)*left+rand();n>=1;n--) {
        const a = rand()*6.283, r = Math.max(0,reach-1-rand()*5), u = p.x+Math.cos(a)*r, v = p.z+Math.sin(a)*r;
        if (!inView(u,v) || hidden && !b.glimpsed({ x:u, z:v })) continue;
        this.base = this.height(u,v);
        if (rand() < .55) {
          const s = this.emit(FLAT+ARC,u,.4,v,2+rand()*2.8,0,.1+rand()*.12,0xc9b8ff,.95,1);
          s.wide = .4; s.turn = 0; s.spin = a+Math.PI/2;
        } else {
          const s = this.emit(ARC,u,.6+rand()*2,v,1.4+rand()*2,0,.08+rand()*.1,0xdcd0ff,1,1);
          s.spin = Math.PI/2+(rand()-.5)*1.2; s.turn = 0; s.wide = .42;
        }
      }
      this.base = 0;
      // The light of it on the ground in the middle dies away.
      sprites.draw(CRATER,p.x,y+.3,p.z,14+reach,14+reach,0,0x5a3cff,.5*Math.exp(-reach*.16),1);
    }
  }

  // Shortly before the big wave the capacitors of a jammer light up. Charged
  // and with nobody to use it on, they only crackle now and then.
  private capacitor(a: Actor, b: Battle, now: number, dt: number) {
    const o = this.nozzles.get(a), {surge} = a.spec, rand = Math.random;
    if (!o || !surge || !a.nextSpecial || a.stun > now) return;
    const left = a.nextSpecial-now, up = clamp(1-left/1.5,0,1)*(left < -.4 ? .4 : 1);
    if (!up) return;
    const beat = .85+.3*rand(), size = 1+2.4*up;
    this.sprites.draw(HALO,o.x,o.y,o.z,size*1.6*beat,size*1.6*beat,0,0x6a35ff,.5*up,1);
    this.sprites.draw(HALO,o.x,o.y,o.z,size*.7*beat,size*.7*beat,0,0xd8c8ff,.75*up,1);
    this.shed(o.x,o.y,o.z,6*up,0x6a45ff,.45*up*beat);
    this.base = 0;
    if (dt > 0) for (let n=dt*(left < -.4 ? 5 : 26)*up+rand();n>=1;n--) this.arc(o.x+(rand()-.5)*1.2,o.y+(rand()-.5)*.8,o.z+(rand()-.5)*1.2,rand()*6.28,.5+rand()*1.1);
  }

  // The drone of a command post: a lamp under its belly, its light wandering
  // over the ground, and a line to everybody it has just marked. Only his own
  // side gets to see that.
  private scout(a: Actor, b: Battle, now: number, dt: number) {
    const o = this.drones.get(a), {sprites} = this;
    if (!o) return;
    const turn = now*.8+a.id, far = 2.6+1.1*Math.sin(now*.53+a.id), x = o.x+Math.sin(turn)*far, z = o.z+Math.cos(turn)*far, y = this.height(x,z)+.25;
    const dx = x-o.x, dy = y-o.y, dz = z-o.z, d = Math.hypot(dx,dy,dz) || 1, blink = now*1.4%1 < .12 ? 1 : 0;
    sprites.line(BEAM,(o.x+x)/2,(o.y+y)/2,(o.z+z)/2,dx/d,dy/d,dz/d,d,1.1,0xbfeaff,.13,1);
    sprites.draw(CRATER,x,y,z,4.2,4.2,0,0xaee4ff,.3,1);
    sprites.draw(HALO,o.x,o.y-.05,o.z,.75,.75,0,0x59c8ff,.75,1);
    if (blink) sprites.draw(HALO,o.x,o.y+.1,o.z,1.1,1.1,0,0xff5a4a,.95,1);
    const {tags} = a.spec;
    if (!a.tagEnd || a.side || !tags) return;
    const since = now-(a.tagEnd-tags.hold);
    if (since < 0 || since > .7) return;
    const fade = Math.min(1,since/.08)*(1-clamp((since-.35)/.35,0,1));
    for (const u of b.actors) if (u.tagger === a.id && u.tagged > now && visible(u)) {
      const v = { x:u.x, y:aimHeight(u), z:u.z }, ex = v.x-o.x, ey = v.y-o.y, ez = v.z-o.z, l = Math.hypot(ex,ey,ez) || 1, run = clamp(since/.16,0,1);
      const beam = (wide: number, tint: number, alpha: number) => sprites.line(BEAM,o.x+ex*run/2,o.y+ey*run/2,o.z+ez*run/2,ex/l,ey/l,ez/l,l*run,wide,tint,alpha*fade,1);
      beam(.8,0xff4a2a,.35); beam(.2,0xffc2a0,.95);
      if (run === 1) sprites.draw(HALO,v.x,v.y,v.z,2+u.radius*2,2+u.radius*2,0,0xff5a36,.6*fade,1);
    }
  }

  private trigger(e: Impact) {
    this.base = this.height(e.x,e.z);
    if (this.base) e.y -= this.base;
    this.play(e);
    this.base = 0;
  }

  private play(e: Impact) {
    const { x, y, z, gun, type } = e;
    switch (type) {
      case 'shield':
        this.emit(HALO,x,y,z,3,3,.25,0x53dfff,.97,1);
        this.emit(WAVE,x,y,z,1.2,4.1,.42,0x99eeff,1,1);
        return;
      case 'flare': {
        // Pairs of flares fan out to both sides and sink away behind it.
        const a = e.bearing ?? 0, fx = Math.sin(a), fz = Math.cos(a);
        for (let i=0;i<9;i++) for (const q of [-1,1]) {
          const out = q*(4+i*.55+Math.random()), back = -1.5-i*.35;
          this.toss('flare',x-fx*.6,y-.2,z-fz*.6,fz*out+fx*back,2.4+Math.random()*.8,-fx*out+fz*back,1.7+Math.random()*.4,i*.055);
        }
        return;
      }
      case 'era': {
        // A brick of explosive in its steel box jumps out to meet the round.
        const a = e.bearing ?? 0, fx = Math.sin(a), fz = Math.cos(a), u = x+fx*1.1, v = z+fz*1.1;
        this.emit(HALO,u,y,v,3.2,0,.08,0xfff0c8,1,1);
        this.jet(u,y,v,fx,.22,fz,1.9,.6,1.3,.08,0xffd08a,1,.95);
        this.cloud('hit',u+fx*.1,y-.05,v+fz*.1,.95,.42,0x9a948b,{ heat:1.5, to:.72, vx:fx*2, vz:fz*2, drag:3 });
        for (let i=0;i<5;i++) this.cloud('puff',u+fx*.2*i,y+.05,v+fz*.2*i+(Math.random()-.5)*.8,.3,.9+Math.random()*.4,i%2 ? 0xa39d94 : 0x7f7971,{ growth:.9, opacity:.36, from:.12, vx:fx*(5-i)+(Math.random()-.5)*2, vz:fz*(5-i)+(Math.random()-.5)*2, vy:.6, drag:3 });
        for (let i=0;i<3;i++) this.ricochet(u,y,v,a+Math.PI,1.7);
        for (let i=0;i<12;i++) {
          const q = a+(Math.random()-.5)*1.7, w = 7+Math.random()*9;
          this.emit(NEEDLE,u,y,v,.07,0,.3+Math.random()*.25,i%2 ? 0xffa531 : 0xffe9b0,1,.95,Math.sin(q)*w,1+Math.random()*4,Math.cos(q)*w,13);
        }
        this.lumps(u,y,v,5,5,0x4d5236,0x2c2f22,fx,fz);
        this.shock(.05);
        return;
      }
      case 'smoke': {
        // A fan of grenades from the tubes on the turret. They burst before
        // they land and stand like a wall.
        const a = e.bearing ?? 0;
        for (let i=0;i<9;i++) {
          const q = a+(i-4)*.38, v = 4.3+Math.random()*1.5;
          this.toss('smoke',x+Math.sin(q)*.5,y+.7,z+Math.cos(q)*.5,Math.sin(q)*v,3.1,Math.cos(q)*v,.42+Math.random()*.1);
          this.cloud('puff',x+Math.sin(q)*.7,y+.7,z+Math.cos(q)*.7,.2,.6,0xe8e8e2,{ growth:.6, opacity:.55, vx:Math.sin(q)*2, vz:Math.cos(q)*2, vy:.6, drag:2 });
        }
        for (let i=0;i<7;i++) {
          this.wait = .1+i*.05;
          const q = i*.898;
          this.cloud('puff',x+Math.cos(q)*e.size*(i%2 ? .45 : .9),.7,z+Math.sin(q)*e.size*(i%2 ? .45 : .9),.9,2.7,i%3 ? 0xe9e9e4 : 0xd9dad6,{ growth:2.4, opacity:.72, vx:Math.cos(q)*.7, vz:Math.sin(q)*.7, vy:.35, drag:1 });
        }
        this.wait = 0;
        return;
      }
      case 'emp': {
        // The capacitors let go all at once: a burst of light that has no fire
        // in it, and lightning all round. The wave itself is drawn as it runs.
        const R = 13;
        this.emit(HALO,x,y,z,R*.62,R*.2,.1,0xefe6ff,.95,1);
        this.emit(HALO,x,y,z,R*.8,R*.6,.45,0x5a35ff,.5,1);
        this.emit(SPARK,x,y,z,R*.2,0,.08,0xffffff,1,1);
        for (let i=0;i<16;i++) {
          const a = i*2.4, d = R*(.1+.6*Math.sqrt((i+1)/16)), p = this.emit(FLAT+ARC,x+Math.cos(a)*d,.35,z+Math.sin(a)*d,2.4+Math.random()*2.6,0,.12+Math.random()*.16,0xc9b8ff,1,1);
          p.wide = .36; p.turn = 0; p.spin = a; p.age = -.2*d/R-Math.random()*.06;
        }
        for (let i=0;i<10;i++) this.arc(x,y+Math.random()*1.4-.4,z,i*.63+Math.random()*.4,2+Math.random()*2.8,i*.02);
        this.sparks(x,y,z,14,7,true);
        this.shock(.12);
        return;
      }
      // Only a sound, and lines the drone draws itself.
      case 'tag': return;
      case 'spark':
        // Every circuit on board gives up.
        for (let i=0;i<6;i++) this.arc(x+(Math.random()-.5)*e.size,y+(Math.random()-.5)*.6,z+(Math.random()-.5)*e.size,Math.random()*6.28,.9+e.size*.8*Math.random(),i*.04);
        this.emit(HALO,x,y,z,1.6+e.size*2,.4,.2,0xa99bff,.9,1);
        this.sparks(x,y,z,6,3.4,true);
        this.cloud('puff',x,y+.3,z,.4,1.6,0x55504c,{ growth:1, opacity:.6, vy:1.3, vx:.3 });
        return;
      case 'zap': {
        // Something meets the round in mid-air: a burst from the gatling guns
        // of a cruiser, or a grenade from the launcher on a turret.
        const from = e.from ?? e, dx = x-from.x, dz = z-from.z, dy = y-1.6, n = Math.hypot(dx,dz)+.01, far = Math.hypot(dx,dz,dy)+.01;
        if (e.kind === 'burke') {
          this.wait = 0;
          for (let i=0;i<7;i++) {
            const p = this.emit(NEEDLE,from.x,1.9,from.z,.1,0,far/46,i%2 ? 0xffc46a : 0xffffff,1,1,dx/far*46,(dy-.3)/far*46,dz/far*46);
            p.age = -i*.03; p.turn = 0;
          }
          this.emit(HALO,from.x,1.9,from.z,2.2,0,.22,0xffc163,1,1);
          this.jet(from.x,1.9,from.z,dx/far,dy/far,dz/far,1.6,0,.4,.2,0xffe0a0,1,1);
          this.wait = far/46;
        } else {
          this.jet(from.x,1.6,from.z,dx/far,dy/far,dz/far,far,0,.1,.09,0xffe9b0,1,1);
          this.emit(HALO,from.x,1.7,from.z,1.8,0,.16,0xffc163,1,1);
          this.cloud('puff',from.x,1.7,from.z,.4,.8,0xd2ccc2,{ growth:.7, opacity:.6, vx:dx/far*2, vz:dz/far*2 });
          this.wait = .05;
        }
        this.cloud('air',x,y,z,.72,.5,0x8a837b,{ heat:1.25, growth:.4, to:.8 });
        this.emit(HALO,x,y,z,2.8,.3,.1,0xfff0cc,1,1);
        for (let i=0;i<9;i++) this.emit(NEEDLE,x,y,z,.06,0,.5,0xffdf94,1,.95,dx/n*6+(Math.random()-.5)*7,(Math.random()-.2)*6,dz/n*6+(Math.random()-.5)*7,10);
        this.wait = 0;
        return;
      }
      case 'crush':
        this.cloud('puff',x,.3,z,.5,.7,this.soil.dust,{ growth:.7, opacity:.7 });
        this.cloud('dirt',x,.08,z,.8,.55,this.soil.dirt);
        return;
      case 'alarm': return;
      case 'ignite': this.kindle(e); return;
      case 'plant':
        if (e.wet) this.spout(x,z,.45);
        else this.cloud('dirt',x,.08,z,.9,.6,this.soil.dirt,{ opacity:.9 });
        return;
      case 'ground': this.lasting = true; this.splash(e); this.lasting = false; return;
      case 'built':
        // The scaffold comes down in a ring of dust and the last sparks fly.
        for (let i=0;i<14;i++) {
          const q = i*.449, s = e.size*.95, u = clamp(Math.cos(q)*1.4,-1,1)*s, v = clamp(Math.sin(q)*1.4,-1,1)*s;
          this.cloud('puff',x+u,.3,z+v,.6+e.size*.08,1.2,this.soil.dust,{ growth:1.3+e.size*.12, opacity:.55, vx:Math.cos(q)*3.2, vz:Math.sin(q)*3.2, vy:.3, drag:1.9 });
          if (i%2) this.emit(NEEDLE,x+u*.8,1.4,z+v*.8,.09,0,.9+Math.random()*.4,i%4 === 1 ? 0xffd25e : 0xfff6d8,1,.95,Math.cos(q)*2.2,7+Math.random()*3,Math.sin(q)*2.2,9);
        }
        return;
      case 'ruin': this.lasting = true; this.ruin(e); this.lasting = false; return;
      case 'shot': {
        if (gun === 'ballistic') { this.expel(e); return; }
        if (gun !== 'beam') { this.flash(e); return; }
        // A short glow in front of the dish as each wave leaves it.
        const a = e.bearing ?? 0, u = Math.sin(a), w = Math.cos(a);
        this.emit(HALO,x+u*.3,y,z+w*.3,2.6,-.8,.16,0x7a45ff,.85,1);
        this.emit(HALO,x+u*.2,y,z+w*.2,1.1,-.4,.1,0xe6dcff,1,1);
        for (let i=0;i<2;i++) this.jet(x+u*(.5+i*.6),y,z+w*(.5+i*.6),u,0,w,.5,.5,1.3+i*.8,.16+i*.05,0xb79bff,.7-.2*i,1).shape = FRONT;
        return;
      }
    }
    if (!e.wall && (gun === 'nuke' || gun === 'orbital')) { this.detonate(e); return; }
    this.lasting = true;
    if (e.wall) this.chip(e); else if (gun === 'ballistic') this.crater(e); else this.strike(e);
    this.lasting = false;
  }

  // Where a round is right now. The battle reckons from the middle of its unit
  // and along the line of sight. What is seen comes out of the real barrel,
  // flies on the way that barrel points and only then eases over onto the path
  // the battle reckons with. Out of a tube that looks aside or straight up it
  // therefore comes round in one long bend. Missiles weave a little besides.
  private place(s: Shot, delay: number) {
    flight(s,delay);
    const o = this.muzzles.get(s), age = this.age(s,delay);
    if (s.mode === 'guided') {
      const far = this.flown(s,delay), long = s.gun === 'torpedo' ? 4 : clamp(s.launchRange*.66,3,17);
      if (o && far < long) {
        const u = far/long, w = (1-u)*(1-u)*(1+2*u);
        // A bomb falls out of its bay and keeps the way of the aircraft. Where
        // its rack points does not matter.
        const drop = s.gun === 'bomb' && s.swing != null, ux = drop ? Math.sin(s.swing!) : o.ux, uy = drop ? -.1 : o.uy, uz = drop ? Math.cos(s.swing!) : o.uz;
        s.x += (o.x+ux*far-s.x)*w; s.y += (o.y+uy*far-s.y)*w; s.z += (o.z+uz*far-s.z)*w;
      }
      // One that has lost its target goes on as it was.
      const {target} = s, dx = target ? target.x-s.x : s.toX-s.fromX, dz = target ? target.z-s.z : s.toZ-s.fromZ;
      const left = target ? Math.hypot(dx,dz) : this.close.get(s) ?? 0;
      this.close.set(s,left);
      this.weave(s,far,dx,dz,left);
      return;
    }
    const t = progress(s,age), dx = s.toX-s.fromX, dz = s.toZ-s.fromZ, bend = bendOf(s);
    if (o) {
      // Bullets are not steered: they fly dead straight from the barrel to where
      // it was pointed. Everything slower eases off the line of its barrel.
      const k = 1-t, w = s.gun === 'burst' ? 0 : t*k*k;
      // The speed it leaves with, along the path and along the barrel.
      const far = bend ? 3*bend[0] : 1, turn = bend ? 0 : 4*s.bend/(Math.hypot(dx,dz) || 1);
      const u = dx*far-turn*dz, v = bend ? launching(bend)*s.arc : (s.toY-s.fromY)*(s.gun === 'bomb' ? .2 : 1)+climb(s,0), q = dz*far+turn*dx, pace = Math.hypot(u,v,q);
      s.x += (o.x-s.fromX)*k+(o.ux*pace-u)*w; s.y += (o.y-s.fromY)*k+(o.uy*pace-v)*w; s.z += (o.z-s.fromZ)*k+(o.uz*pace-q)*w;
    }
    if (WEAVE[s.gun]) { const long = Math.hypot(dx,dz); this.weave(s,t*long,dx,dz,(1-t)*long); }
  }
  // No motor pushes dead straight: a missile swings from side to side and up
  // and down in long, soft waves while its fins bring it back on course. It
  // leaves the tube straight and is calm again when it strikes.
  private close = new WeakMap<Shot, number>();
  private weave(s: Shot, far: number, dx: number, dz: number, left: number) {
    const wide = (WEAVE[s.gun] ?? 0)*(WILD[s.source.kind] ?? 1);
    if (!wide) return;
    const n = Math.hypot(dx,dz) || 1, range = Math.max(9,s.launchRange || n), mine = (s.tube ?? 0)*2.4+s.source.id*1.7;
    const calm = (q: number) => { const c = clamp(q,0,1); return c*c*(3-2*c); };
    const w = Math.min(wide,range*.05)*calm((far-.8)/5.5)*calm(left/8), side = (s.tube ?? s.source.id)%2 ? -1 : 1;
    const a = side*w*Math.sin(far*(5.4+.9*Math.sin(mine))/range+.35*Math.sin(mine*2)), b = s.source.kind === 'gepard' ? 0 : w*.55*Math.sin(far*8.3/range+mine);
    s.x += dz/n*a; s.z -= dx/n*a; s.y += b;
  }
  private age(s: Shot, delay: number) { return Math.max(0,moment(s,delay)); }
  // Metres a homing round has come.
  private flown(s: Shot, delay: number) { return travel(s.source.kind,s.gun,s.speed,this.age(s,delay)); }
  // How much larger than life the model that fired it is drawn.
  private grow(s: Shot) { return (this.scale ? stature(s.source.kind,this.scale) : 1)*s.source.giant; }

  // One unbroken trail along the flight path. The path is sampled between two
  // frames as well, so a curve stays a curve at any frame rate.
  private fume(s: Shot, dt: number, delay: number, pace: number, fume: Fume, grow = 1) {
    if (dt <= 0) return;
    const fresh = !this.plumes.has(s), mouth = this.muzzles.get(s), motor = !!fume.fire;
    // One that comes into the picture already drew its smoke on the way there.
    if (fresh) dt = Math.max(dt,Math.min(.1,this.age(s,delay)));
    const n = clamp(Math.ceil(dt*pace/this.plumes.gap(fume)),1,fresh ? 20 : 12);
    // However few frames there are, the trail begins at the muzzle.
    if (mouth && fresh && moment(s,delay) < .3)
      this.plumes.trace(s,fume,mouth.x,fume.flat ? .1 : mouth.y,mouth.z,Math.min(dt,this.age(s,delay)),motor ? power(s,0) : 1,grow,!this.inSight(s,mouth));
    for (let i=n-1;i>=0;i--) {
      if (dt*i/n > moment(s,delay)) continue;
      this.place(s,delay-dt*i/n);
      this.plumes.trace(s,fume,s.x,fume.flat ? .1 : s.y,s.z,dt*i/n,motor ? power(s,this.age(s,delay-dt*i/n)) : 1,grow,!this.inSight(s,s));
    }
    this.flying.set(s,{ fume, grow });
  }
  // Whether a round can be seen at a place. The fog hides what somebody fires who
  // is not in sight himself.
  private inSight: (s: Shot, p: Point) => boolean = () => true;
  // Everything that draws a trail at the moment. A round strikes between two
  // pictures: without the last stretch its smoke would end metres short of the
  // explosion.
  private flying = new Map<Shot, { fume: Fume; grow: number }>();
  private land(shots: readonly Shot[]) {
    if (!this.flying.size) return;
    const live = new Set(shots);
    for (const [s,{fume,grow}] of this.flying) if (!live.has(s)) {
      this.flying.delete(s);
      this.plumes.trace(s,fume,s.x,fume.flat ? .1 : s.y,s.z,0,1,grow,!this.inSight(s,s));
    }
  }

  // The body of a round lies on its own trail: it points away from where its
  // nozzle is, so body, flame and smoke stay in one line through every turn.
  private bearing(s: Shot, delay: number, pitch: number, fume: Fume | null, grow: number) {
    const tail = fume?.back && this.plumes.nozzle(s);
    if (!tail) return null;
    let v = (s.y-tail.at.y)*Math.cos(pitch)-(s.z-tail.at.z)*Math.sin(pitch), h = s.x-tail.at.x;
    if (tail.ago >= 0) {
      // The rest of it is still inside the barrel.
      const {angle} = this.course(s,delay-tail.ago,pitch), rest = Math.max(0,fume.back!*grow-Math.hypot(v,h));
      v += Math.sin(angle)*rest; h += Math.cos(angle)*rest;
    }
    return Math.hypot(v,h) > .01 ? Math.atan2(v,h) : null;
  }

  // Which way a round flies on the screen at a moment of its flight, how fast
  // it goes and how much of that can be seen from here: from where it was a
  // moment ago to where it is now.
  private course(s: Shot, delay: number, pitch: number) {
    const {x:fromX,y:fromY,z:fromZ} = s.mode !== 'guided' && this.muzzles.get(s) || { x:s.fromX, y:s.fromY, z:s.fromZ };
    const {x:ox,y:oy,z:oz} = s, before = Math.min(BLINK,moment(s,delay)*.9), after = before < BLINK*.5 ? BLINK : 0;
    this.place(s,delay-Math.max(0,before));
    const {x,y,z} = s;
    this.place(s,delay+after);
    const span = Math.max(1e-4,Math.max(0,before)+after), dx = (s.x-x)/span, dy = (s.y-y)/span, dz = (s.z-z)/span;
    s.x = ox; s.y = oy; s.z = oz;
    const v = dy*Math.cos(pitch)-dz*Math.sin(pitch), pace = Math.hypot(dx,dy,dz);
    return { fromX, fromY, fromZ, dx, dy, dz, angle:Math.atan2(v,dx), pace, sweep:Math.hypot(v,dx) };
  }

  // Light that a round throws on the ground below it.
  private shed(x: number, y: number, z: number, size: number, color: number, alpha: number) {
    const ground = this.height(x,z), high = Math.max(0,y-ground);
    if (high < 7) this.sprites.draw(CRATER,x,ground+.25,z,size+high*.7,size+high*.7,0,color,alpha*Math.exp(-high*.42),1);
  }

  // `open` is whether the round itself can be seen. Its smoke goes on either way.
  private projectile(s: Shot, dt: number, delay: number, pitch: number, open = true) {
    const draw = this.sprites.draw.bind(this.sprites), {gun} = s, age = this.age(s,delay), slight = BRIEF.has(s.source.kind), grow = this.grow(s)*(slight ? SLIGHT : 1);
    const course = this.course(s,delay,pitch), {fromX,fromY,fromZ,dx,dy,dz,pace} = course;
    // Once a torpedo is in the water, only its wake is left to see.
    const make = gun === 'torpedo' && s.y <= .2 ? null : makeOf(s), missile: { long: number; girth: number; fume: Fume; wake?: number } | null = make && MISSILES[make];
    const smoke: Fume | null = gun === 'torpedo' && make ? null : missile ? missile.fume : gun && gun in FUMES ? FUMES[gun as keyof typeof FUMES] : null;
    const light = gun === 'cannon' || gun === 'howitzer' || gun === 'naval' || gun === 'pulse' || gun === 'burst' ? tracerOf(s.source,s.arm) : null;
    const fume = smoke && !smoke.flat && sheer(s.source.kind) ? thinned(smoke,s.source.kind,missile?.wake ?? missile?.girth ?? light?.bore ?? .1,!!missile) : smoke;
    if (fume) this.fume(s,dt,delay,pace,fume,missile ? grow : 1);
    if (!open) return;
    const angle = this.bearing(s,delay,pitch,fume,missile ? grow : 1) ?? course.angle;
    const ux = Math.cos(angle), uy = Math.sin(angle)*Math.cos(pitch), uz = -Math.sin(angle)*Math.sin(pitch);
    // The way it flies through space, and how far it has come from its barrel.
    const full = Math.hypot(dx,dy,dz) || 1, vx = dx/full, vy = dy/full, vz = dz/full;
    const flown = s.mode === 'guided' ? this.flown(s,delay) : Math.hypot(s.x-fromX,s.y-fromY,s.z-fromZ);
    // Light that trails behind the point `d` metres ahead of the round. None
    // of it reaches back past the muzzle, wherever the gun points.
    const trail = (d: number, long: number, wide: number, color: number, alpha: number, shape = NEEDLE) => {
      const l = Math.min(long,flown+d);
      if (l > .02) this.sprites.line(shape,s.x+vx*(d-l*.5),s.y+vy*(d-l*.5),s.z+vz*(d-l*.5),vx,vy,vz,l,wide,color,alpha,1);
    };
    const glow = (shape: number, d: number, w: number, tall: number, color: number, alpha: number, light: number) =>
      draw(shape,s.x+vx*d,s.y+vy*d,s.z+vz*d,w,tall,angle,color,alpha,light);
    // Draw a part of the round at `d` along its axis.
    const part = (shape: number, d: number, w: number, tall: number, color: number, alpha: number, glow: number) =>
      draw(shape,s.x+ux*d,s.y+uy*d,s.z+uz*d,w,tall,angle,color,alpha,glow);
    if (make && missile) {
      const long = missile.long*grow, {fire} = missile.fume, load = fire ? power(s,age) : 0;
      if (fire && load) {
        // The flame itself burns along the trail. Here is only its light, which
        // lies behind the nozzle as well: gas leaves a motor backwards, and a
        // round with fire around its body would be a round that is burning up.
        const lick = (.75+.25*load)*(1+.08*Math.sin(s.age*83)), flat = clamp(course.sweep/(pace || 1),.3,1);
        const plume = (l: number, wide: number, tint: number, alpha: number, light: number) =>
          part(NEEDLE,-long*.5-l*.46,l,wide,tint,alpha,light);
        plume(fire.long*grow*lick*flat*1.15*Math.min(1,load),fire.wide*grow*lick*6,fire.tint,.6,.72);
        plume(fire.long*grow*lick*flat*.5*Math.min(1,load),fire.wide*grow*lick*2.6,0xffe9b8,.8,.8);
        this.shed(s.x,s.y,s.z,1+fire.long*.6,fire.tint,.2*load);
        // Grains of burning propellant are blown out with the flame and glow on
        // in the smoke for a moment.
        if (dt > 0 && SOOTY.has(make) && this.volumes.load < .8) for (let n=dt*(slight ? 7 : 12)+Math.random();n>=1;n--) {
          const back = 3+Math.random()*7, off = () => (Math.random()-.5)*2.6;
          this.base = 0;
          this.emit(NEEDLE,s.x-ux*long*.6,s.y-uy*long*.6,s.z-uz*long*.6,.022+Math.random()*.018,0,.1+Math.random()*.16,Math.random() < .5 ? 0xffd48a : fire.tint,.9,1,-vx*back+off(),-vy*back+off(),-vz*back+off(),4);
        }
        const lit = ignition(s);
        if (dt > 0 && lit > 0 && age-dt < lit) this.ignite(s.x-ux*long*.5,s.y-uy*long*.5,s.z-uz*long*.5,vx,vy,vz,fire.long*grow*.9,fire.tint);
      }
      // The disc of its propeller and a small lamp.
      if (gun === 'drone') {
        draw(HALO,s.x-ux*long*.53,s.y-uy*long*.53,s.z-uz*long*.53,.12,.5,angle,0x2a2e2a,.42,0);
        part(HALO,long*.4,.16,.16,0xff4a34,.5+.3*Math.sin(s.age*22),1);
      }
      // Its shadow runs along on the ground, away from the sun.
      const floor = this.height(s.x,s.z), high = s.y-floor;
      if (high > .5 && high < 9 && !(gun === 'torpedo')) {
        const sx = s.x+high*.85, sz = s.z-high*.63, flatly = Math.hypot(vx,vz) || 1;
        this.sprites.line(BEAM,sx,this.height(sx,sz)+.12,sz,vx/flatly,0,vz/flatly,long*1.15*Math.max(.35,flatly),long*.2,0x0c0a08,.34*Math.exp(-high*.16),0);
      }
      // It is a blur from the very first moment, but none of it sticks out
      // behind the muzzle.
      const brisk = gun === 'drone' || gun === 'bomb' ? .35 : Math.max(1,.6*s.speed/(pace || 1));
      this.missiles.draw(make,s.x,s.y,s.z,angle,Math.min(course.sweep*brisk,(flown+long*.4)/SHUTTER),grow,fire && load ? fire.tint : 0,slight ? 2.8 : 2.4,0,gun === 'drone' || gun === 'bomb' ? .9 : clamp(1.05-pace/85,.45,.85));
      return;
    }
    switch (gun) {
      case 'torpedo':
        // A dark shape below the surface. The bubbles come up behind it.
        this.sprites.line(BEAM,s.x+vx*.35,.05,s.z+vz*.35,vx,0,vz,1.35,.3,0x06202e,.55,0);
        this.sprites.line(BEAM,s.x+vx*.3,.06,s.z+vz*.3,vx,0,vz,.95,.13,0x3f5d66,.5,0);
        return;
    }
    if (!light) return;
    const {tint,core,long,wide,head,shell,bore} = light;
    // The faster it goes, the longer the streak the eye keeps of it. That is all
    // there is to see of a round: a soft line of light, brightest in front, that
    // runs out into nothing. No shell can be made out in it.
    if (shell === 'he' || shell === 'hvp') {
      // High explosive flies dark: a grey shell, drawn out by its speed, with
      // nothing but the ember of its base behind it.
      const size = grow*caliber(shell,bore)*.72, body = lengthOf(shell,bore)*grow*.72;
      this.missiles.draw(shell,s.x,s.y,s.z,angle,Math.min(course.sweep,(flown+body*.4)/SHUTTER),size,0,2.2,0,.55);
      const end = -body*.42, l = long*grow*(.85+.15*Math.sin(s.age*91));
      trail(end,l,wide*1.9,tint,.55,TRACE);
      trail(end,l*.5,wide*.8,core,.75,TRACE);
      return;
    }
    const nose = lengthOf(shell,bore)*grow*.5, reach = long*(gun === 'burst' ? 2.1 : 2.3)*clamp(.2+.8*pace/(s.speed || pace),.6,1.35);
    // A gatling gun fires faster than the battle counts its rounds. The ones in
    // between follow at even distances, as soon as they have left the barrels.
    // The four barrels of the Shilka put up a stream of small ones.
    const {kind,faction,spec} = s.source, between = kind === 'tower' && faction === 'ld' ? 2 : Number(kind === 'shilka');
    const gap = between && pace*(kind === 'tower' ? spec.cycle : spec.gap)/(between+1);
    for (let d=0;d<=flown && d<=gap*between+.01;d+=gap || Infinity) {
      trail(nose+.12-d,reach*1.15,wide*2.5,tint,.55,TRACE);
      trail(nose+.07-d,reach*.9,wide*1.15,core,.85,TRACE);
      trail(nose-d,reach*.5,wide*.55,0xffffff,.8,TRACE);
    }
    glow(HALO,-reach*.3,reach*.9,head*.5,tint,.2,1);
    // What a rail gun throws is a dart that glows white, in a skin of plasma.
    if (gun === 'pulse') { trail(nose+.2,.7,.26,0xffffff,1,TRACE); glow(SPARK,nose-.05,.34,.2,0xffffff,.9,1); }
    if (gun !== 'burst') this.shed(s.x,s.y,s.z,head*1.3,tint,gun === 'pulse' ? .3 : .1);
  }

  // The motor of a missile that was thrown out of its tube cuts in: a flash
  // at the nozzle and a gust of hot smoke straight back.
  private ignite(x: number, y: number, z: number, ux: number, uy: number, uz: number, size: number, tint: number) {
    this.base = 0;
    this.emit(HALO,x-ux*size*.6,y-uy*size*.6,z-uz*size*.6,size*1.4,size*.4,.16,tint,1,1).turn = 0;
    this.emit(FIRE,x-ux*size*.3,y-uy*size*.2,z-uz*size*.2,size*.55,size*.35,.12,0xfff3cb,1,.95);
    this.jet(x,y,z,-ux,-uy,-uz,size*1.5,size*.5,size*.34,.13,tint,1,.95);
    if (this.volumes.load < .7) for (let i=0;i<3;i++)
      this.cloud('puff',x-ux*(.2+i*.3)*size,y-uy*(.2+i*.3)*size,z-uz*(.2+i*.3)*size,.16*size+.08,.6+Math.random()*.35,0xdcd6cc,
        { growth:.5*size, opacity:.55, heat:i ? 0 : .8, vx:-ux*(4.5-i)*size, vy:-uy*(4.5-i)*size, vz:-uz*(4.5-i)*size, drag:3.4 });
  }

  update(b: Battle, dt: number, delay: number, pitch: number,
    inView: (x: number, z: number) => boolean, sound: (e: Impact) => void) {
    // After a great blast the ground goes on rumbling.
    this.tremor *= Math.exp(-1.7*dt);
    this.shake = Math.max(this.shake*Math.exp(-(this.shake>.16 ? 6.5 : 11)*dt),this.tremor > .02 ? this.tremor : 0);
    // What happens by itself, a building that is finished or a crate that comes
    // down, tells nothing in the fog. Of fire see `plain`. The marks it leaves on
    // the ground are there when somebody gets to see that ground later on.
    const told = (e: Impact) => e.type === 'built' || e.type === 'crush' || e.quiet ? b.shows(e,e.side) : plain(b,e);
    for (const e of b.effects) if (told(e) || !b.explored(e)) this.wound(e);
      else if (e.type !== 'built' && this.unknown.push(e) > 160) this.unknown.shift();
    if (this.unknown.length && b.time-this.looked > .2) {
      this.looked = b.time;
      this.unknown = this.unknown.filter(e => { if (!b.lit(e)) return true; this.wound(e); return false; });
    }
    for (const e of b.effects) if ((e.gun === 'nuke' || e.gun === 'orbital') && e.type !== 'shot' && told(e)) {
      this.cataclysm.start({ x:e.x, y:this.height(e.x,e.z), z:e.z },e.size,e.gun === 'orbital',b.time);
      if (!inView(e.x,e.z)) sound(e);
    } else if (e.type === 'alarm' && !inView(e.x,e.z)) sound(e);
    // That the enemy has finished a building goes by without a sign.
    for (const e of b.effects) if (inView(e.x,e.z) && !(e.type === 'built' && e.side) && told(e)) {
      this.trigger(e);
      if (e.type !== 'shield' && e.type !== 'plant' && e.type !== 'crush') sound(e);
    }
    b.effects.length = 0;
    // A lit fuse, or the lamp on a timer that blinks faster and faster.
    for (const m of b.mines) {
      if (m.fuse === undefined || m.blown || !inView(m.x,m.z) || m.side && !b.lit(m)) continue;
      const left = m.fuse-b.time, host = m.on, y = this.height(m.x,m.z)+.45+(host && !host.spec.size ? host.spec.height*.85 : 0), cord = m.owner.kind !== 'seal';
      const lit = cord ? .7+Math.random()*.5 : Number(Math.sin((3-left)**2*5) > 0);
      if (lit) { this.sprites.draw(HALO,m.x,y,m.z,1.5*lit,1.5*lit,0,cord ? 0xff9a3a : 0xff2f22,.95,1); this.sprites.draw(SPARK,m.x,y,m.z,.5*lit,.5*lit,0,0xfff0d0,1,1); }
      if (cord && dt > 0 && Math.random() < dt*22) { this.base = 0; this.emit(NEEDLE,m.x,y,m.z,.04,0,.25,0xffc46a,1,.9,(Math.random()-.5)*4,1.5+Math.random()*2,(Math.random()-.5)*4,9); }
    }
    this.domes.reset(b.time);
    const now = b.time + delay;
    for (const a of b.actors) {
      if (a.cast) { this.known = q => b.explored(q); this.charging(a,now,dt,pitch,inView,!a.side || b.explored(a.cast)); }
      else if (a.kind === 'super' && a.armed && visible(a) && inView(a.x,a.z)) { if (a.faction === 'kc') this.enrich(a,now,dt); else this.accelerate(a,now,dt); }
      if (!visible(a)) { if (a.ray && (inView(a.x,a.z) || inView(a.ray.x,a.ray.z))) this.stray(a,b,now,dt,clamp(delay/STEP,0,1)); continue; }
      if (!inView(a.x,a.z)) continue;
      if (a.sealed) {
        const t = clamp(delay/STEP,0,1);
        const x = a.oldX+(a.x-a.oldX)*t, z = a.oldZ+(a.z-a.oldZ)*t;
        const radius = Math.max(1,a.radius*a.spec.trim*(a.spec.size ? 1.4 : 1.64));
        const height = (a.spec.height+.23)*(a.spec.group === 0 ? 1.63 : 1.24);
        this.domes.place(x,z,radius,elevation(a)+.17,height,1+a.hit*2);
      }
      if (a.spec.launcher && a.posture && dt > 0) this.raising(a,dt);
      if (a.ray) {
        this.beam(a,now,dt,clamp(delay/STEP,0,1));
        if (a.ray.until > now && now-(this.humming.get(a) ?? -9) > .3) { this.humming.set(a,now); sound({ type:'shot', gun:a.spec.gun, x:a.x, y:1, z:a.z, side:a.side, size:1 }); }
      }
    }
    this.fields(b,now,dt,delay,inView);
    if (b.time - this.last >= .09) {
      this.last = b.time;
      for (const a of b.actors) if (visible(a) && inView(a.x,a.z)) this.exhaust(b,a);
    }
    // What is high up shows further back on the screen than the ground below it.
    // Judged by that ground alone, smoke in the sky went out and came back.
    const slant = Math.cos(pitch)/Math.sin(pitch);
    this.inSight = (s,p) => (s.open ?? !s.side) || b.glimpsed(p);
    this.settle(dt,pitch,p => inView(p.x,p.z-p.y*slant));
    for (const s of b.shots) {
      // It comes into sight together with its flash, never before.
      if (s.age <= 0 || moment(s,delay) < 0) continue;
      this.place(s, delay);
      // What flies high shows further up the screen than the ground below it.
      const near = inView(s.x,s.z) || inView(s.x,s.z-s.y*slant);
      if (near || this.flying.has(s)) this.projectile(s, dt, delay, pitch, near && this.inSight(s,s));
    }
    this.land(b.shots);
    for (const f of b.flights) this.loft(f,now,dt,slant,inView);
    for (const e of this.engines) this.thrust(e,dt);
    this.engines.length = 0;
    this.plumes.draw();
    this.forces.flush(now);
    this.sprites.flush();
    this.missiles.flush();
  }

  // One model at practice with no battlefield around it: the turntable of
  // the research screen.
  solo(a: Actor, shots: readonly Shot[], pulses: Battle['pulses'], events: Impact[], flights: readonly Flight[], now: number, dt: number, delay: number, edge: number) {
    this.shake = this.tremor = 0;
    for (const e of events) this.trigger(e);
    events.length = 0;
    this.beam(a,now,dt,1);
    // Waves fade away towards the edge of the table.
    for (const p of pulses) {
      const reach = (now-p.at)*p.speed*.4, fade = clamp((1-reach/edge)*2.2,0,1);
      if (fade) this.forces.wave(p.x,0,p.z,p.bearing!,p.arc!,Math.max(.1,reach),3,1.6,fade*.9,(p.at*3.7)%17,.9);
    }
    this.forces.flush(now);
    this.settle(dt,this.tilt,() => true);
    for (const s of shots) {
      if (s.age <= 0 || moment(s,delay) < 0) continue;
      this.place(s,delay);
      this.projectile(s,dt,delay,this.tilt);
    }
    this.land(shots);
    if (a.spec.launcher && a.posture) this.raising(a,dt);
    this.inSight = () => true;
    for (const f of flights) this.loft(f,now,dt,this.tilt,() => true);
    this.plumes.draw();
    this.sprites.flush();
    this.missiles.flush();
  }

  clear() { this.count = this.tossed.length = 0; this.volumes.clear(); this.plumes.clear(); this.flying.clear(); }
  dispose() { this.cataclysm.dispose(); this.forces.dispose(); }

  private settle(dt: number, pitch: number, shown: (p: Point & { y: number }) => boolean) {
    this.advance(dt,shown);
    for (let i = 0; i < this.count;) {
      const p = this.pool[i];
      p.age += dt;
      if (p.age >= p.life || p.y < 0) {
        this.pool[i] = this.pool[--this.count];
        this.pool[this.count] = p;
        continue;
      }
      i++;
      if (p.age < 0) continue;
      const t = p.age / p.life;
      p.vy -= p.gravity * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      p.spin += p.turn * dt;
      if (!shown(p)) continue;
      // A shock front races out, slows down and is gone where it stops.
      const r = p.size + p.growth * (p.rush ? 1-(1-t)**3 : t);
      const opacity = p.opacity * (p.shape === CLOD || p.shape === LEAF ? 1-t**5 : p.rush ? (1-t)**1.4 : 1-t);
      if (p.shape === NEEDLE) {
        const v = p.vy * Math.cos(pitch) - p.vz * Math.sin(pitch);
        this.sprites.draw(p.shape, p.x, p.y, p.z, r*1.5+Math.hypot(p.vx,v)*.075, r*1.7, Math.atan2(v,p.vx), p.color, opacity, p.glow);
      } else if (p.ux || p.uy || p.uz) this.sprites.line(p.shape,p.x+p.ux*r*.5,p.y+p.uy*r*.5,p.z+p.uz*r*.5,p.ux,p.uy,p.uz,r,r*p.wide,p.color,opacity,p.glow);
      else this.sprites.draw(p.shape, p.x, p.y, p.z, r, p.wide ? r*p.wide : r, p.spin, p.color, opacity, p.glow);
    }
    this.volumes.update(dt,shown);
    this.plumes.update(dt,pitch);
    this.debris.update(dt);
  }

  // Dust, tracks, wakes, engine glow and the smoke of damaged vehicles.
  private exhaust(b: Battle, a: Actor) {
    this.base = a.ground;
    this.fumes(b,a);
    this.base = 0;
  }

  // A power station that runs. The Resistance burns coal: dark smoke trails from
  // the stack while a broad white column boils out of the cooling tower. The
  // League cools its storage core, whose vapour rises from the crown and creeps
  // out at the foot. Without current or before it is finished nothing stirs.
  private generate(a: Actor, [high,low,other]: readonly { x: number; y: number; z: number }[]) {
    const wide = Math.random(), turn = Math.random()*6.283, u = Math.cos(turn)*wide, v = Math.sin(turn)*wide, rand = Math.random;
    if (a.faction === 'kc') {
      if (rand() < .62) this.cloud('puff',high.x,high.y+.1-this.base,high.z,.3+rand()*.1,3.4+rand()*1.3,rand() < .3 ? 0x5d554e : 0x787069,
        { growth:1.7, opacity:.74, vx:.75+rand()*.35, vy:1.5+rand()*.4, vz:.16, drag:.16 });
      if (rand() < .72) this.cloud('puff',low.x+u*.5,low.y-this.base,low.z+v*.5,.62+rand()*.2,3.6+rand()*1.4,0xf2f6f8,
        { growth:1.75, opacity:.6, vx:.34+u*.14+rand()*.2, vy:1.15+rand()*.4, vz:.06+v*.14, drag:.18 });
      return;
    }
    if (rand() < .66) this.cloud('puff',high.x+u*.16,high.y-this.base,high.z+v*.16,.3+rand()*.12,2.8+rand()*1.1,0xe9f5fb,
      { growth:1.5, opacity:.56, vx:.42+rand()*.25, vy:1.35+rand()*.45, vz:.1, drag:.2 });
    if (rand() < .3) { const p = rand() < .5 ? low : other; this.cloud('puff',p.x,p.y-this.base,p.z,.2+rand()*.08,1.5+rand()*.6,0xeef7fb,{ growth:.9, opacity:.42, vx:(p.x-a.x)*.5, vy:.35, vz:.5, drag:.7 }); }
  }

  // Welders all over a building: a hard flicker of light where they work, a
  // rain of sparks down the wall and a little smoke. Dust stays round the
  // foundations while the first courses go up.
  private construct(a: Actor, time: number, w: Works, room: boolean) {
    const {x,z} = a, cold = a.faction === 'ld', y0 = a.kind === 'bastion' ? 0 : .16;
    for (let n=0;n<crew(a);n++) {
      const p = weld(a,n,time,w), u = x+p.x, y = y0+p.y, v = z+p.z;
      if (!p.lit) continue;
      const bright = .6+Math.random()*.4;
      this.emit(HALO,u,y,v,(cold ? 1.5 : 2)*bright,.2,.08,cold ? 0x8fe2ff : 0xbfd8ff,1,1);
      this.emit(HALO,u,y,v,.55*bright,0,.08,0xffffff,1,1);
      if (!room) continue;
      if (Math.random() < .8) for (let i=0;i<3;i++) {
        const q = Math.random()*6.283, s = .5+Math.random()*2.1;
        this.emit(NEEDLE,u,y,v,.05+Math.random()*.045,0,.45+Math.random()*.55,cold ? i%2 ? 0x6fd2ff : 0xe2fbff : i%2 ? 0xff9a2b : 0xffe08f,1,.95,
          Math.cos(q)*s,.6+Math.random()*2.6,Math.sin(q)*s+.6,11);
      }
      if (Math.random() < .16) this.cloud('sparks',u,y-.2,v,1.05+Math.random()*.4,.5,0xffffff,{ heat:1.3, cold:Number(cold) });
      if (Math.random() < .3) this.cloud('puff',u,y+.1,v,.26,1.3,cold ? 0xdfe9f0 : 0xa39a90,{ growth:.8, opacity:.42, vx:.4, vy:1.3, drag:.3 });
    }
    if (room && Math.random() < (w.way === 1 ? .75-.5*w.front/w.top : .22)) {
      const q = Math.random()*6.283, s = w.half*1.05;
      this.cloud('puff',x+clamp(Math.cos(q)*1.4,-1,1)*s,.25,z+clamp(Math.sin(q)*1.4,-1,1)*s,.55+Math.random()*.4,1.5,this.soil.dust,{ growth:1.1, opacity:.5, vx:Math.cos(q)*.9, vy:.35, vz:Math.sin(q)*.9, drag:.9 });
    }
  }

  // Fire and smoke behind the engines. Both begin where the engine is in this
  // very frame, so they stay with the aircraft through every turn and bank.
  private thrust({ a, grow, at }: Effects['engines'][number], dt: number) {
    if (dt <= 0 || a.leg === 'bench' || a.leg === 'park') return;
    const fume = FUMES[a.kind as 'su30'], jet = a.spec.group === 4, {tint} = fume.fire, dx = Math.sin(a.yaw), dz = Math.cos(a.yaw);
    const pace = Math.hypot(a.stepX,a.stepZ)/STEP;
    let own = this.burning.get(a);
    if (!own) this.burning.set(a,own = { load:.6, trails:at.map(() => ({})) });
    // Full power to take off and to climb, next to none on the way in.
    const full = !jet ? .85 : a.leg === 'run' ? 1.15 : a.leg === 'final' ? .3 : a.target || a.vario > .6 ? 1 : .8;
    own.load += (full-own.load)*Math.min(1,dt*3);
    this.base = 0;
    for (const [i,{x,y,z}] of at.entries()) {
      // Its light starts at the nozzle too and never lies on the aircraft.
      const l = fume.fire.long*grow*(.4+.7*own.load)*(1+Math.random()*.1), w = fume.fire.wide*grow*(5.4+Math.random()*.6);
      this.sprites.line(NEEDLE,x-dx*l*.46,y,z-dz*l*.46,dx,0,dz,l,w,tint,.6,.72);
      if (pace > .8) this.plumes.trace(own.trails[i],fume,x,y,z,0,own.load,grow);
      else if (Math.random() < dt*6 && this.volumes.load < .75)
        // It hangs in the air. The smoke just drifts off behind it.
        this.cloud('puff',x-dx*.2,y,z-dz*.2,fume.size*1.5,1.1,fume.tint,{ growth:.5, opacity:.34, vx:-dx*1.5, vy:.2, vz:-dz*1.5, drag:.8 });
      if (Math.random() < dt*(jet ? 16*own.load : 5)) {
        const back = 5+Math.random()*5, sway = () => (Math.random()-.5)*2.2;
        this.emit(NEEDLE,x,y,z,.03+Math.random()*.03,0,.22+Math.random()*.2,Math.random() < .5 ? tint : 0xffe3b0,1,.95,-dx*back+sway(),sway(),-dz*back+sway(),5);
      }
    }
  }

  private fumes(b: Battle, a: Actor) {
    const up = elevation(a)-a.ground, dusty = Math.random() < this.dust;
    const { x, z, radius: r } = a, dx = Math.sin(a.yaw), dz = Math.cos(a.yaw), room = this.count < MAX*.8 && this.volumes.load < .75;
    const ship = isShip(a.kind), floats = ship || a.wading;
    if (a.burnUntil > b.time) {
      this.cloud('flame',x+(Math.random()-.5)*r*1.2,up+.5,z+(Math.random()-.5)*r,.42+r*.34,.55,0x3a3230,{ loop:30, from:Math.random(), heat:.72, vy:.7, spin:0 });
      if (Math.random() < .5) this.cloud('puff',x,1.2,z,.35+r*.2,1.2,0x3f3936,{ growth:.9, opacity:.6, vx:.5, vy:1.7 });
    }
    if (a.kind === 'jammer' && a.moving && a.hp < a.spec.hp*.4 && room)
      this.emit(HALO,x-dx*r,.7,z-dz*r,1.4,-.4,.3,0x66ffbc,.8,1,-dx*2,.3,-dz*2);
    // Tyres on the runway and hot gas over it.
    if (a.spec.group === 4 && a.moving && room && dusty && a.lift < -3.4 && a.airspeed > 4 && Math.random() < (a.leg === 'run' ? .75 : .4))
      this.cloud('puff',x-dx*1.2+(Math.random()-.5),.3+a.ground,z-dz*1.2+(Math.random()-.5),.3,.9,a.leg === 'run' ? this.soil.dust : 0xd9dcdc,{ growth:1, opacity:.34, vx:-dx*2.4, vy:.5, vz:-dz*2.4, drag:1.4 });
    // Coming to rest it lets off a little steam under its belly, which spreads
    // over the ground on both sides and thins out once it stands.
    if (a.spec.group === 4 && a.lift < -4) {
      if (a.leg === 'park' || (a.leg === 'final' || a.leg === 'bench') && a.airspeed < 1.8) this.resting.set(a,b.time);
      const calm = 1-(b.time-(this.resting.get(a) ?? -9))/1.2;
      if (calm > 0 && a.leg !== 'spool' && a.leg !== 'run' && room) for (const side of [-1,1]) if (Math.random() < .75) {
        const along = Math.random()*1.1-.65, out = side*(1.2+Math.random()*.8);
        this.cloud('puff',x+dx*along+dz*side*.25,.2,z+dz*along-dx*side*.25,.2+Math.random()*.1,.6+Math.random()*.4,0xe9edee,
          { growth:.6, opacity:.34*Math.min(1,.3+calm), vx:dz*out, vy:.12, vz:-dx*out, drag:1.5 });
      }
    }
    // Rotor wash over water. Whatever flies on wings stirs nothing up. Dust is
    // the business of `Haze`.
    if (a.spec.group === 3 && a.kind !== 'vuc2' && a.kind !== 'ac130' && room && b.field.afloat(x,z)) this.emit(WAVE,x,.09,z,1,r*3.6,.8,0xe6f7ff,.24,.1);
    if (a.moving && floats && room) {
      const l = a.box.length, w = a.box.width, pace = Math.min(1,a.spec.speed/4.5);
      // The wake itself is part of the water. Only spray flies above it.
      if (!a.hidden || a.kind !== 'kilo') for (const s of [-1,1]) if (Math.random() < .3+.6*pace)
        this.cloud('splash',x+dx*l*.8+dz*s*w*.55,.05,z+dz*l*.8-dx*s*w*.55,.3+w*.22,.5,STEAM,{ opacity:.35+.3*pace, vx:dz*s*1.3, vz:-dx*s*1.3 });
      if (pace > .8 && r > .6) this.cloud('splash',x-dx*l,.05,z-dz*l,.55,.5,STEAM,{ opacity:.7 });
    } else if (ship && !a.hidden && Math.random() < .06) this.emit(WAVE,x,.08,z,a.box.length*1.3,1.6,1.6,0xe6f7ff,.2,.05);
    if (a.moving && !a.spec.air && !floats && r > .6 && room && dusty) {
      // Wheels and tracks fling loose ground out behind them.
      const {loose} = this.soil;
      if (loose) for (const s of [-1,1]) this.lumps(x-dx*r*.95+dz*s*r*.6,.12,z-dz*r*.95-dx*s*r*.6,2,1.5,loose[0],loose[1],-dx*.9,-dz*.9);
    }
    // A busy workshop: coal smoke over the Resistance, steam over the League.
    const flues = this.flues.get(a);
    if (flues && this.volumes.load < .7 && b.working(a)) {
      const p = flues[Math.floor(Math.random()*flues.length)], coal = a.faction === 'kc';
      if (Math.random() < .74) this.cloud('puff',p.x,p.y+.12-this.base,p.z,.4+Math.random()*.12,2.7+Math.random()*1.1,coal ? 0x8b8075 : 0xe6eef4,
        { growth:1.35, opacity:coal ? .86 : .72, vx:.5+Math.random()*.3, vy:1.6+Math.random()*.5, vz:.12, drag:.22 });
    }
    if (flues && a.kind === 'power' && running(a) && this.volumes.load < .55) this.generate(a,flues);
    const works = this.works.get(a);
    if (works) this.construct(a,b.time,works,room);
    if (a.hp < a.spec.hp * .49 && r > .6 && this.volumes.load < .9) {
      const y = up + a.spec.height * .8, s = Math.min(1.5,.3+r*.26);
      if (Math.random() < .7) this.cloud('puff',x,y,z,s,1.9,0x39342f,{ growth:s*1.7, opacity:.72, vx:.83, vy:1.79, vz:.21 });
      if (a.hp < a.spec.hp * .3) this.cloud('flame',x+(Math.random()-.5)*r*.7,y-.2,z,s*1.25,.6,0x2f2927,{ loop:30, from:Math.random(), heat:.72, vx:.3, vy:.8, spin:0 });
    }
  }
}
