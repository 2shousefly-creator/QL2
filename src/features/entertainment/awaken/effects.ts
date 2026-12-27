import * as T from 'three';
import { LIT } from './recon';
import { domeActive } from './combat';
import { Cataclysm } from './cataclysm';
import { BELLS, NOSE, ascent, descent, LAUNCH_TIME, clamp, isShip, type Gun } from './arsenal';
import { PITCH } from './view';
import type { Muzzle } from './motion';
import { flight, visible, elevation, STEP, type Actor, type Battle, type Impact, type Shot } from './battle';
import { paintCanvas, seed } from './mesh';
import { Plumes, type Fume } from './plumes';
import { isStone, type Card } from './nature';
import type { Block } from './landscape';
import type { Biome } from './fields';
import type { Scar, Scars } from './scars';
import { Debris, Volumes, type Cloud } from './volumes';

const MAX = 1650;
// How high the needle on the aerial of the space system stands.
const AERIAL = 4.5;
const SHAPES = 15;
const CLOUD = 0, HALO = 1, FIRE = 2, BEAM = 3, WAVE = 4, CRATER = 5, SPARK = 6, TRACK = 7, MISSILE = 8, QUAD = 9, BOMB = 10, ARC = 11,
  // A spark in flight, a lump of earth or stone and a leaf.
  NEEDLE = 12, CLOD = 13, LEAF = 14;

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
    const billow = r + .68 * (fbm - .47);
    const radial = Math.max(0, 1 - r);
    const alpha = [
      Math.max(0, .88 - billow) * 2.3 * Math.min(1, radial * 8),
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
    const turn = Math.atan2(y,x), rough = noise(9+Math.cos(turn)*1.7,9+Math.sin(turn)*1.7)*.62+noise(30+Math.cos(turn)*4.3,30+Math.sin(turn)*4.3)*.3;
    alpha[CLOD] = Math.min(1,Math.max(0,(.42+rough*.62-r)*9));
    const rib = Math.abs(y)/Math.max(.02,.5*Math.sqrt(Math.max(0,1-x*x))*(1-.35*x));
    alpha[LEAF] = Math.min(1,Math.max(0,(1-rib)*5));
    for (let s = 0; s < SHAPES; s++) {
      if (s >= MISSILE && s <= ARC) continue;
      const k = ((Math.floor(i / n) * SHAPES + s) * n + i % n) * 4;
      const light = 255 * (s === CLOD ? .66+.5*fbm-.36*y-.22*x : s === LEAF ? .8-.3*y+(Math.abs(y) < .06 ? .2 : 0) : .6 + .71 * fbm - .2 * y);
      data.data[k] = data.data[k + 1] = data.data[k + 2] = s === CLOUD || s === CLOD || s === LEAF ? Math.min(255,light) : 255;
      data.data[k + 3] = 255 * alpha[s];
    }
  }
  ctx.putImageData(data, 0, 0);
  // A slender missile: steel casing lit from above, swept fins, a painted
  // band and a dark seeker. Soft shading instead of outlines.
  ctx.save();
  ctx.translate(MISSILE*n,64);
  const metal = (top: number, dark: string, mid: string, light: string) => {
    const g = ctx.createLinearGradient(0,-top,0,top);
    g.addColorStop(0,mid); g.addColorStop(.28,light); g.addColorStop(.62,mid); g.addColorStop(1,dark);
    return g;
  };
  const shape = (fill: string | CanvasGradient, ...points: number[]) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    for (let i=0;i<points.length;i+=2) ctx.lineTo(points[i],points[i+1]);
    ctx.closePath(); ctx.fill();
  };
  for (const q of [-1,1]) {
    shape(q < 0 ? '#8b959c' : '#4c565e',5,q*13,3,q*38,13,q*38,33,q*13);
    shape(q < 0 ? '#98a2a8' : '#59636b',70,q*13,75,q*27,81,q*27,92,q*13);
  }
  shape(metal(15,'#59646c','#aeb8be','#f2f5f6'),7,-14,94,-14,94,14,7,14);
  shape('#22272b',2,-11,8,-13,8,13,2,11);
  shape(metal(15,'#7c2a18','#c4472a','#ee8a63'),60,-14,69,-14,69,14,60,14);
  shape(metal(15,'#30373c','#626d74','#a4aeb4'),30,-14,33,-14,33,14,30,14);
  ctx.fillStyle = metal(15,'#23282c','#4b555c','#9ba6ad');
  ctx.beginPath(); ctx.moveTo(94,-14); ctx.quadraticCurveTo(114,-11,125,0); ctx.quadraticCurveTo(114,11,94,14); ctx.closePath(); ctx.fill();
  ctx.restore();
  // A suicide drone from above: crossed arms, four rotor discs, a warhead.
  ctx.save();
  ctx.translate(QUAD*n+64,64);
  ctx.strokeStyle = '#1b1f1b';
  ctx.lineWidth = 9;
  for (const a of [.7,2.44]) {
    ctx.beginPath(); ctx.moveTo(-46*Math.cos(a),-46*Math.sin(a)); ctx.lineTo(46*Math.cos(a),46*Math.sin(a)); ctx.stroke();
  }
  for (const a of [.7,2.44,3.84,5.58]) {
    ctx.fillStyle = '#c8d0c288'; ctx.beginPath(); ctx.arc(44*Math.cos(a),44*Math.sin(a),17,0,7); ctx.fill();
    ctx.fillStyle = '#20241f'; ctx.beginPath(); ctx.arc(44*Math.cos(a),44*Math.sin(a),5,0,7); ctx.fill();
  }
  ctx.fillStyle = '#4c5638'; ctx.beginPath(); ctx.ellipse(0,0,27,15,0,0,7); ctx.fill();
  ctx.fillStyle = '#b8402a'; ctx.beginPath(); ctx.ellipse(26,0,12,8,0,0,7); ctx.fill();
  ctx.fillStyle = '#7b875c'; ctx.fillRect(-15,-6,24,5);
  ctx.restore();
  // A guided bomb with cruciform tail.
  ctx.save();
  ctx.translate(BOMB*n,0);
  ctx.fillStyle = '#3b4a58';
  for (const sign of [-1,1]) { ctx.beginPath(); ctx.moveTo(4,64+sign*40); ctx.lineTo(34,64+sign*12); ctx.lineTo(8,64+sign*10); ctx.closePath(); ctx.fill(); }
  const steel = ctx.createLinearGradient(0,44,0,84);
  steel.addColorStop(0,'#9fb0bd'); steel.addColorStop(.4,'#e6eef3'); steel.addColorStop(1,'#46525e');
  ctx.fillStyle = steel; ctx.beginPath(); ctx.ellipse(66,64,56,18,0,0,7); ctx.fill();
  ctx.fillStyle = '#ffce3d'; ctx.fillRect(88,47,7,34);
  ctx.fillStyle = '#26303a'; ctx.beginPath(); ctx.ellipse(114,64,9,9,0,0,7); ctx.fill();
  ctx.restore();
  // Forked electricity from the left edge to the right one.
  ctx.save();
  ctx.translate(ARC*n,0);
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
  const tex = new T.CanvasTexture(ctx.canvas);
  tex.generateMipmaps = false;
  tex.minFilter = T.LinearFilter;
  return tex;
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
    const attr = new T.InstancedBufferAttribute(new Float32Array((MAX + 512) * 4), 4);
    attr.setUsage(T.DynamicDrawUsage);
    this.geo.setAttribute(name, attr);
    return attr;
  }

  constructor(scene: T.Object3D) {
    this.geo.setAttribute('position', new T.Float32BufferAttribute([-.5,-.5,0, .5,-.5,0, .5,.5,0, -.5,.5,0], 3));
    this.geo.setIndex([0,1,2, 0,2,3]);
    const mat = new T.ShaderMaterial({
      uniforms: { atlas: { value: sprites() } },
      vertexShader: `
        attribute vec4 centerScale, spriteStyle, tint, axis;
        varying vec2 tex;
        varying vec4 color;
        varying float luminous;
        void main() {
          float a=spriteStyle.y, unit=length(modelViewMatrix[0].xyz);
          vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*(position.xy*vec2(centerScale.w,spriteStyle.x));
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
            p=mix(a0,a1,position.x+.5);
            p.xy+=(s*position.x*.5*abs(spriteStyle.x)+vec2(-s.y,s.x)*position.y*spriteStyle.x)*unit;
          }
          else if(spriteStyle.z>3.5 && (spriteStyle.z<5.5 || abs(spriteStyle.z-7.)<.5))
            p+=modelViewMatrix*vec4(q.x,0.,q.y,0.);
          else {
            p.xy+=q*unit;
            // A glow faces the camera, so its lower half would end in a
            // straight line where it runs into the ground. Those corners
            // come forward along the line of sight until they clear it.
            float sunk=max(0.,.12-centerScale.y-q.y*viewMatrix[1][1])*unit/max(.2,viewMatrix[1][2]);
            // Never past the camera, that would turn them upside down.
            if(level) p.z+=sunk; else p.xyz*=1.-min(.5,sunk/max(.05,-p.z));
          }
          tex=vec2((position.x+.5+mod(spriteStyle.z,20.))/${SHAPES}.,position.y+.5);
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
});
// Shapes numbered from here lie flat on the ground.
const FLAT = 20;
// What each kind of round leaves in the air.
const FUMES = {
  fusion: { back:1.2, size:.17, swell:.36, life:1.5, tint:0xd6cdc0, opacity:.9, heat:.7, fire:{ long:3.2, wide:.5, tint:0xff7a24 } },
  rocket: { back:.7, size:.095, swell:.19, life:1.15, tint:0xeae7e0, opacity:.84, heat:.5, fire:{ long:1.8, wide:.27, tint:0xff8a2e } },
  // Fired from the shoulder, no longer than the tube it comes out of.
  bazooka: { back:.38, size:.06, swell:.13, life:.85, tint:0xeae7e0, opacity:.8, heat:.45, fire:{ long:1.05, wide:.16, tint:0xff8a2e } },
  cruise: { back:.78, size:.12, swell:.25, life:1.5, tint:0xeeebe4, opacity:.88, heat:.6, fire:{ long:2.2, wide:.32, tint:0xff8a2e } },
  salvo: { back:.5, size:.08, swell:.16, life:1, tint:0xe0dbd2, opacity:.78, heat:.5, fire:{ long:1.3, wide:.2, tint:0xff7d28 } },
  plasma: { back:.45, size:.065, swell:.13, life:.9, tint:0xf4f6f8, opacity:.76, heat:.4, fire:{ long:1.15, wide:.18, tint:0xffa65a } },
  howitzer: { back:.4, size:.05, swell:.13, life:.6, tint:0xcfc7ba, opacity:.42 },
  naval: { back:.1, size:.06, swell:.14, life:.6, tint:0xd6d0c5, opacity:.42, fire:{ long:2.2, wide:.17, tint:0xff9a3e } },
  cannon: { back:1, size:.035, swell:.1, life:.38, tint:0xd4c9b8, opacity:.34 },
  grenade: { size:.035, swell:.09, life:.5, tint:0xd4cfc6, opacity:.42 },
  drone: { back:.4, size:.035, swell:.08, life:.5, tint:0xb9bfad, opacity:.34 },
  nova: { back:.1, size:.16, swell:.12, life:.45, tint:0x3f9dff, opacity:.85, heat:-1, shine:true, fire:{ long:2.4, wide:.3, tint:0x4fb4ff } },
  torpedo: { size:.15, swell:.36, life:1.9, tint:0xf2fbff, opacity:.7, flat:true },
  lift: { size:1, swell:1.5, life:3, tint:0xe0d9ce, opacity:.92, heat:1.8 },
  // A burning fragment thrown out of an explosion.
  ember: { size:.035, swell:.15, life:.7, tint:0x45403c, opacity:.6, heat:.9 },
  dive: { size:.8, swell:.95, life:1.4, tint:0xe6dccc, opacity:.86, heat:1.6 },
} satisfies Record<string, Fume>;
const energy = (g?: Gun) => g === 'pulse' || g === 'nova';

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


type Boom = { dirt?: number; shards?: number; cold?: boolean; linger?: number; heat?: number; smoke?: number; wet?: boolean };
// What each round does to the ground where it lands in the open, and below
// whatever it strikes: kind of mark, width, strength and how often. Shells
// that come in flat plough it up, those from above dig holes.
type Wound = readonly [kind: Scar, width: number, power?: number, chance?: number];
const WOUNDS: Partial<Record<Gun, readonly [open: Wound, hit: Wound]>> = {
  burst: [['pocks',1.9,.95,.3],['pocks',1.7,.9,.08]], sniper: [['pocks',1.6,.95,.8],['pocks',1.6,.9,.3]],
  cannon: [['furrow',3.5],['scorch',2.3,.5]], pulse: [['furrow',4.4],['scorch',3.2,.7]], plasma: [['scorch',1.9,.6],['scorch',1.9,.5]],
  grenade: [['crater',1.6],['crater',1.8,.8]], flame: [['scorch',2.6,.6,.6],['scorch',2.6,.6,.6]],
  rocket: [['crater',2.7],['scorch',3.1,.9]], salvo: [['crater',2.3],['scorch',2.5,.75]], drone: [['crater',2.6],['crater',3]],
  howitzer: [['crater',4],['crater',4.7]], naval: [['crater',4],['crater',4.4]], cruise: [['crater',4],['crater',4.4]], nova: [['crater',3.6],['crater',4]],
  bomb: [['pit',5.6],['pit',6.2]], fusion: [['pit',5.4],['pit',6]], mine: [['pit',5.4],['pit',5.4]],
};
const SOOT = 0x5a534e, STEAM = 0xe9f5ff;

export class Effects {
  // The mouth of the barrel each round left, as it was drawn, and of every
  // flame thrower in sight.
  readonly muzzles = new WeakMap<Shot, Muzzle>();
  readonly nozzles = new WeakMap<Actor, Muzzle>();
  // The chimneys of each workshop on the screen, in world coordinates.
  readonly flues = new WeakMap<Actor, { x: number; y: number; z: number }[]>();
  private sprites: Sprites;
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
  shake = 0;
  private domes: Domes;
  readonly cataclysm: Cataclysm;
  constructor(scene: T.Object3D, private soil: { dust: number; dirt: number; scar: number }, sheet: T.Texture,
    private height: (x: number, z: number) => number, private scars: Scars | null = null, private tilt = PITCH) {
    this.volumes = new Volumes(scene,sheet);
    this.plumes = new Plumes(scene);
    this.sprites = new Sprites(scene);
    this.domes = new Domes(scene);
    this.cataclysm = new Cataclysm(scene);
    this.debris = new Debris(scene,(piece,x,y,z) => this.plumes.trace(piece,FUMES.ember,x,y,z));
  }

  private emit(shape: number, x: number, y: number, z: number, size: number, growth: number,
    life: number, color: number, opacity: number, glow = 0, vx = 0, vy = 0, vz = 0, gravity = 0) {
    const p = this.pool[this.count < MAX ? this.count++ : this.recycle++ % MAX];
    p.x = x; p.y = y+this.base; p.z = z;
    p.vx = vx; p.vy = vy; p.vz = vz; p.gravity = gravity;
    p.shape = shape; p.size = size; p.growth = growth; p.glow = glow;
    p.age = -this.wait; p.life = life; p.color = color; p.opacity = opacity;
    p.wide = p.ux = p.uy = p.uz = 0;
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
    return p;
  }

  // Coloured smoke that marks a place, seen from far away.
  signal(x: number, y: number, z: number, color: number, strength: number) {
    if (this.volumes.load > .85) return;
    this.base = 0;
    this.cloud('puff',x+(Math.random()-.5)*.2,y+.2,z,(.42+Math.random()*.14)*strength,2.5+Math.random()*.9,color,
      { growth:1.75*strength, opacity:.9, vx:.75+Math.random()*.3, vy:2.1+Math.random()*.5, vz:.1, drag:.2 });
  }

  // Smoke out of ground that has not cooled down yet.
  smoulder(x: number, z: number, cold: boolean) {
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

  private ring(x: number, z: number, from: number, to: number, life: number, color: number, opacity = .8, glow = .7) {
    this.emit(WAVE,x,.26,z,from*2,(to-from)*2,life,color,opacity,glow);
  }

  // Marks the ground for the rest of the fight, whether or not anybody has the
  // place on the screen.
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
    const [kind,width,power = 1,chance = 1] = mark;
    if (rand() > chance) return;
    // Masonry takes the blast, so only the ground at its foot is singed. Some
    // of a burst always goes past.
    const side = on === 5 ? -.7*girth : kind === 'pocks' && !open ? .7 : 0;
    scars.add(on === 5 && kind !== 'pocks' ? 'scorch' : kind,x+Math.sin(bearing)*side,z+Math.cos(bearing)*side,width*(.9+rand()*.2),on === 5 ? power*.75 : power,bearing);
  }

  // One full explosion with a visible radius `r` in world units.
  private boom(x: number, y: number, z: number, r: number, {dirt = 1, shards = 0, cold = false, linger = 0, heat = .95, smoke = SOOT, wet = false}: Boom = {}) {
    const low = y < 2.1, size = r/.66, chill = Number(cold), rand = Math.random;
    this.emit(HALO,x,y+.3,z,r*4,r,.1,cold ? 0xd6f3ff : 0xfff1cf,.95,1);
    this.emit(HALO,x,y+.4,z,r*3,r*1.6,.42,cold ? 0x2f8dff : 0xff7422,.6,1);
    if (low) {
      this.emit(CRATER,x,.25,z,r*3.6,r*1.4,.34,cold ? 0x3f9dff : 0xff8a2c,.85,1);
      if (wet) this.spout(x,z,r*1.1);
      else if (dirt > 0) {
        // The earth goes up behind and around the fire, never in front of it.
        this.cloud('dirt',x,.08,z-.35,size*(.95+rand()*.25)*dirt,.8+r*.17,this.soil.dirt,{ growth:size*.16, vx:.2 });
        this.cloud('clods',x,.12,z,size*(.9+rand()*.35)*Math.sqrt(dirt),.75+r*.13,this.soil.dirt,{ growth:size*.12 });
        for (let i=0;i<4;i++) {
          const a = i*1.571+rand(), u = Math.cos(a), v = Math.sin(a);
          this.cloud('puff',x+u*r*.4,.3,z+v*r*.4,r*.34,.95+rand()*.5,this.soil.dust,{ growth:r*.7, opacity:.4, vx:u*r*2.6, vz:v*r*2.6, vy:.3, drag:2.8 });
        }
      }
      this.cloud('blast',x,.12,z,size,.95+r*.25,smoke,{ growth:size*.16, vx:.3, vy:.1, heat, cold:chill });
      if (r > 2) this.ring(x,z,r*.3,r*1.9,.26+r*.04,cold ? 0xa7e6ff : 0xffeed2,.34,.5);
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

  // A shell bursts on armour: a hard flash, a spray of sparks and a rag of
  // smoke that the wind takes. What was hit stays in sight.
  private clash(x: number, y: number, z: number, r: number, bearing: number, cold = false, smoke = 0x77706a) {
    this.emit(HALO,x,y,z,r*2.7,r*.6,.085,cold ? 0xe2f6ff : 0xfff4d8,1,1);
    this.emit(HALO,x,y,z,r*2.4,r,.3,cold ? 0x2f8dff : 0xff7a26,.62,1);
    this.cloud('hit',x,y-.15,z,r*1.7,.52+r*.14,smoke,{ growth:r*.2, vx:.35, vy:.25, heat:1.25, cold:Number(cold), opacity:.92 });
    this.sparks(x,y,z,Math.round(5+r*3),4.4+r*1.8,cold);
    this.ricochet(x,y,z,bearing,r*1.15,cold);
    const p = this.cloud('puff',x,y+.3,z,r*.26,1.1+Math.random()*.5,smoke,{ growth:r*.6, opacity:.34, vx:.6, vy:1.1 });
    p.age -= .3;
    this.shock(Math.min(.08,r*.03));
  }

  private spout(x: number, z: number, r: number) {
    this.cloud('splash',x,.06,z,r/.62,.95+r*.2,STEAM,{ growth:r*.2 });
    for (let i=0;i<2;i++) this.emit(WAVE,x,.09,z,r*.5,r*(2.6+i*1.6),.9+i*.5,0xe6f7ff,.6,.15).age -= i*.14;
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
  // happens on the ground: a wall of dust that outruns the damage, a floor of
  // fire inside it, and embers that keep coming down long after.
  private detonate(e: Impact) {
    const {x,z} = e, R = e.size, space = e.gun === 'orbital', rand = Math.random;
    const tint = space ? 0x58cfff : 0xffa33a, smoke = space ? 0x66788a : 0x5a483c, dust = e.wet ? 0xdbe9ee : this.soil.dust;
    this.emit(HALO,x,3,z,R*5.4,R,.4,0xffffff,1,1);
    this.emit(HALO,x,4,z,R*4,R*1.8,2.4,space ? 0x2a86ff : 0xff5a14,1,1);
    // The ground glows like the bottom of a furnace and cools down slowly.
    this.emit(CRATER,x,.25,z,R*2.4,R*.4,space ? 2.6 : 4,space ? 0x2f9dff : 0xff4a10,1,1);
    this.emit(CRATER,x,.27,z,R*1.5,R*.3,space ? 2 : 3,space ? 0xb6ecff : 0xffb04a,1,1);
    for (let i=0;i<5;i++) this.emit(WAVE,x,.3,z,R*.4,R*(3.1+i*.75),.95+i*.36,i%2 ? tint : 0xffffff,1,.9).age = -i*.12;
    for (let i=0;i<30;i++) {
      const a = i*2.39996, d = R*Math.sqrt((i+1)/31)*.92, s = R*(.2+rand()*.12);
      this.cloud('blast',x+Math.cos(a)*d,.12,z+Math.sin(a)*d,s,1.9+rand()*1.3,i%3 ? smoke : this.soil.dirt,{ growth:s*.45, heat:1.4-.3*d/R, cold:Number(space), age:-.05-.42*d/R });
    }
    // The wall of dust, in two rows that overtake each other.
    for (let i=0;i<60;i++) {
      const a = i*.10472+rand()*.05, u = Math.cos(a), v = Math.sin(a), f = R*(2.3+(i%2)*.9+rand()*.4);
      this.cloud(i%3 || e.wet ? 'puff' : 'dirt',x+u*R*.42,.5,z+v*R*.42,R*(.15+rand()*.07),2.1+rand()*1.3,dust,{ growth:R*.32, opacity:.62, vx:u*f*1.5, vz:v*f*1.5, vy:.9, drag:1.35, age:-.08 });
    }
    // Then the air is drawn back in towards the stem.
    if (!space) for (let i=0;i<26;i++) {
      const a = i*.2417, u = Math.cos(a), v = Math.sin(a), d = R*(1.15+rand()*.5);
      this.cloud('puff',x+u*d,.5,z+v*d,R*(.1+rand()*.05),2.3+rand(),smoke,{ growth:R*.12, opacity:.55, vx:-u*R*.42, vz:-v*R*.42, vy:.5, drag:.2, age:-1.5-rand()*1.2 });
    }
    if (e.wet) for (let i=0;i<14;i++) { const a = i*.449; this.spout(x+Math.cos(a)*R*(.35+(i%2)*.4),z+Math.sin(a)*R*(.35+(i%2)*.4),3.4); }
    for (let i=0;i<(e.wet ? 8 : 30);i++) {
      const a = i*2.4, d = R*(.12+.86*Math.sqrt(rand()));
      this.wait = .5+rand()*.9;
      this.blaze(x+Math.cos(a)*d,.15,z+Math.sin(a)*d,1.7+rand()*2.2,(space ? 3 : 6)+rand()*(space ? 3 : 6),space);
    }
    this.wait = 0;
    for (let i=0;i<80;i++) {
      const a = i*2.4, v = R*(.5+rand()*1.3);
      this.emit(NEEDLE,x,1.2,z,.12+rand()*.12,0,1.5+rand()*1.2,i%3 ? tint : 0xffffff,1,.9,Math.cos(a)*v,8+rand()*20,Math.sin(a)*v,13);
    }
    this.debris.burst(x,1,z,90,16,.6,this.base,9);
    if (space) {
      for (let j=0;j<16;j++) {
        this.emit(WAVE,x,.6+j*1.9,z,R*.74,-R*.36,1.3,0x6fddff,.9,1,0,3).age = -j*.038;
        this.emit(HALO,x,1+j*2.5,z,R*.7,1,1,0x3fcfff,1,1,0,5).age = -j*.019;
      }
      for (let i=0;i<70;i++) {
        const a = rand()*6.28, d = R*(.15+rand()*1.05), p = this.emit(FLAT+ARC,x+Math.cos(a)*d,.4,z+Math.sin(a)*d,3.8+rand()*5,0,.16+rand()*.2,0xaeeaff,1,1);
        p.wide = .34; p.turn = 0; p.age = -rand()*3.4;
      }
    }
    // What was thrown up comes down again, still burning.
    for (let i=0;i<90;i++) {
      const a = rand()*6.28, d = R*1.5*Math.sqrt(rand());
      this.emit(SPARK,x+Math.cos(a)*d,12+rand()*20,z+Math.sin(a)*d,.22+rand()*.26,0,3+rand()*2.4,space ? i%3 ? 0x6fd8ff : 0xe6fbff : i%3 ? 0xff7a22 : 0xffc868,.95,.95,.7+rand()*.8,-3.4-rand()*3,(rand()-.5)*.8).age = -1-rand()*(space ? 2 : 5);
    }
  }

  private charging(a: Actor, now: number, dt: number, pitch: number,
    inView: (x:number,z:number)=>boolean, targetKnown:boolean) {
    const p=a.cast!, t=Math.max(0,p.end-now);
    if (t>LAUNCH_TIME) return;
    const cold=a.faction==='ld', tint=cold?0x56eaff:0xff9d3e;
    if (visible(a) && inView(a.x,a.z)) {
      // The beam leaves the needle of the aerial.
      const y=elevation(a)+(cold && a.kind==='super' ? AERIAL : a.spec.height*.78);
      if (a.spec.gun==='nuke') {
        const lift=ascent(t), h=BELLS+.3+lift, burn=clamp((LAUNCH_TIME-t)*4,0,1)*(1+Math.sin(now*83)*.07);
        if (lift<60) {
          const length=Math.min(12.5*burn,h-.12);
          this.column(a.x,a.z,h-length,h,1.95*burn,0xff5a10,pitch);
          this.column(a.x,a.z,h-length*.55,h,1.05*burn,0xffd890,pitch);
          this.sprites.draw(HALO,a.x,h-.5,a.z,11*burn,11*burn,0,0xff8420,.95,1);
          this.shake=Math.max(this.shake,.16*(1-lift/60));
          if (dt>0) {
            const dx=Math.sin(now*74), dz=Math.cos(now*74);
            for (let i=4;i>=0;i--) this.plumes.trace(p,FUMES.lift,a.x,BELLS-.4+ascent(t+dt*i/5),a.z,dt*i/5);
            if (lift<16) for (const k of [1,-1]) this.volumes.add('puff',a.x+dx*k*1.4,.8,a.z+dz*k*1.4,1.6,2.6,0xc4b7a4,{ growth:3.1, opacity:.88, vx:dx*k*13, vy:.6, vz:dz*k*13, drag:1.3 });
          }
        }
      } else {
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
    }
    if (a.kind!=='super' || !targetKnown || !inView(p.x,p.z)) return;
    if (cold && t<1.95) {
      const power=1-t/1.95, r=(t*.5+.19)*p.radius;
      this.sprites.draw(WAVE,p.x,.37,p.z,r*2,r*2*Math.sin(pitch),0,tint,.78,1);
      this.column(p.x,p.z,Math.max(.24,(t-.68)*33),54,2.5*(t>.72 ? .32 : .53+power**6*4.1),tint,pitch);
      this.sprites.draw(HALO,p.x,.49,p.z,3+power*13,3+power*13,0,tint,1,1);
      if (dt>0 && t<.73) this.sparks(p.x,.44,p.z,3,7);
    } else if (!cold && t<1.65) {
      const h=descent(t)+NOSE-BELLS-.2;
      this.column(p.x,p.z,h,h+13,1.8,0xff7a20,pitch);
      this.sprites.draw(HALO,p.x,h,p.z,8,8,0,0xff7023,.9,1);
      this.sprites.draw(HALO,p.x,.5,p.z,(1-t/1.65)*16,(1-t/1.65)*12,0,0xff4a12,.7*(1-t/1.65),1);
      if (dt>0) for (let i=4;i>=0;i--) this.plumes.trace(a,FUMES.dive,p.x,descent(t+dt*i/5)+NOSE,p.z,dt*i/5);
    }
  }

  private ion(x: number, y: number, z: number, r: number) {
    this.emit(HALO,x,y,z,r*4.4,r,.3,0x46baff,1,1);
    this.cloud(y < 2 ? 'hit' : 'air',x,y < 2 ? y-.2 : y,z,r*1.55,.62+r*.1,0x6a7684,{ heat:1.2, cold:1, growth:r*.2 });
    this.emit(WAVE,x,.27,z,r*.4,r*2.3,.36,0x7fdcff,.87,.91);
    this.sparks(x,y,z,9,4.2,true);
    for (let i=0;i<4;i++) this.arc(x,y,z,Math.random()*6.28,r*(1.1+Math.random()*.9),i*.05);
  }

  private arc(x: number, y: number, z: number, angle: number, length: number, delay = 0) {
    const p = this.emit(ARC,x+Math.cos(angle)*length*.5,y+Math.sin(angle)*length*.32,z,length,0,.09+Math.random()*.12,0xc4f1ff,1,1);
    p.spin = angle; p.turn = 0; p.wide = .42; p.age -= delay;
  }

  // A round that found no target throws up dirt, or a spout over water.
  // The size follows the calibre, so a stray shell reads as a near miss.
  private splash(e: Impact) {
    const {x,z,gun} = e, heading = e.bearing ?? 0, fx = Math.sin(heading), fz = Math.cos(heading);
    const big = gun === 'howitzer' || gun === 'fusion' || gun === 'naval' || gun === 'bomb' || gun === 'nova';
    const shell = big || gun === 'torpedo' || gun === 'cannon' || gun === 'rocket' || gun === 'salvo' || gun === 'drone' || gun === 'pulse';
    if (e.wet) { this.spout(x,z,big ? 1.9 : gun === 'torpedo' ? .75 : shell ? 1.2 : energy(gun) || gun === 'grenade' ? .8 : .42); if (gun === 'fusion') this.boom(x,.3,z,1.6,{ dirt:0 }); return; }
    if (shell) {
      this.boom(x,.3,z,big ? 1.75 : gun === 'salvo' ? 1.05 : 1.15,{ cold:energy(gun), dirt:1.15, heat:big ? 1 : .9 });
      return;
    }
    const size = gun === 'sniper' || gun === 'grenade' ? .85 : .55;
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
    // Ammunition cooks off a moment later.
    this.wait = .28+Math.random()*.25;
    this.boom(x+(Math.random()-.5)*r,1.1,z+(Math.random()-.5)*r,.9+r*.5,{ dirt:0 });
    this.wait = .2;
    this.blaze(x,.55,z,.8+r*.75,4.6);
    this.wait = 0;
    this.smoulder(x,z,.45+r*.35,heavy ? 7 : 5);
  }

  private smoulder(x: number, z: number, size: number, n: number) {
    for (let i=0;i<n;i++) {
      const p = this.cloud('puff',x+(Math.random()-.5)*size,1.1,z+(Math.random()-.5)*size*.6,size*1.05,2.6,0x3b3634,{ growth:size*1.7, opacity:.82, vx:.85, vy:1.75, vz:.15 });
      p.age -= .5+i*.42;
    }
  }

  // Muzzle flash, its glow on the ground and the smoke that drifts away.
  private flash(e: Impact) {
    const {gun} = e, mouth = e.round && this.muzzles.get(e.round), x = mouth?.x ?? e.x, z = mouth?.z ?? e.z, y = mouth ? mouth.y-this.base : e.y;
    if (e.vertical && !mouth) {
      this.emit(HALO,x,y,z,2.1,.4,.18,0xffac40,1,1);
      this.cloud('puff',x,y-.2,z,.42,.9,0xd9d5cc,{ growth:.9, opacity:.7, vy:-.5 });
      this.emit(FIRE,x,y+.12,z,.6,.24,.19,0xfff6c9,1,.91,0,2.17);
      return;
    }
    const angle = e.bearing ?? 0, dx = mouth?.ux ?? Math.sin(angle), dz = mouth?.uz ?? Math.cos(angle), dy = mouth?.uy ?? 0, blue = energy(gun), own = e.round?.source;
    const tint = blue ? 0x74d4ff : 0xffb14a;
    // The flash stays on the barrel of whoever fires on the move.
    const ride = (p: { vx: number; vz: number }) => { if (own) { p.vx = own.stepX/STEP; p.vz = own.stepZ/STEP; } };
    const tongue = (length: number, width: number, life: number, color: number, back = false) => {
      const s = back ? -1 : 1, start = length*.05*s;
      ride(this.jet(x-dx*start,y-dy*start,z-dz*start,dx*s,dy*s,dz*s,length,length*.25,width,life,color,1,.95));
    };
    const star = (size: number, life = .09) => {
      ride(this.emit(HALO,x,y,z,size*3.1,0,life*1.9,tint,1,1));
      ride(this.emit(FIRE,x+dx*size*.3,y+dy*size*.3,z+dz*size*.3,size,size*.3,life,blue ? 0xe4faff : 0xfff3cb,1,.9));
    };
    switch (gun) {
      case 'sniper': star(.8); tongue(2.6,.3,.09,0xfff0c4); this.cloud('puff',x,y,z,.28,.7,0xcfc6b8,{ growth:.5, opacity:.45, vx:dx*1.6, vz:dz*1.6, drag:2 }); break;
      case 'burst': {
        const big = e.kind === 'atlas' || e.kind === 'seraphim' || e.kind === 'leviathan' || e.kind === 'triton' || e.kind === 'tower';
        star(big ? 1.05 : .56,.06);
        tongue(big ? 2.1 : 1.15,big ? .5 : .28,.055,0xffd98a);
        if (big) this.cloud('puff',x+dx*.3,y,z+dz*.3,.3,.7,0xb9b0a4,{ growth:.55, opacity:.4, vx:dx*2, vz:dz*2, drag:2.4 });
        // Spent cases.
        this.emit(NEEDLE,x-dx*.5,y,z-dz*.5,.035,0,.5,0xe0a648,1,.3,dz*2.4,2.2,-dx*2.4,13);
        break;
      }
      case 'cannon': case 'howitzer': case 'naval': case 'pulse': {
        const big = gun !== 'cannon', s = big ? 1.75 : 1.2;
        star(s,.11);
        tongue(3.7*s*.9,.95*s*.7,.12,blue ? 0x8fe0ff : 0xffcf73);
        tongue(1.5*s,1.35*s*.5,.1,0xffffff);
        // Gas also vents sideways through the muzzle brake.
        const flat = Math.hypot(dx,dz) || 1;
        for (const q of [-1,1]) ride(this.jet(x,y,z,dz/flat*q,0,-dx/flat*q,.95*s,.3,.5*s,.09,tint,.85,.95));
        this.emit(CRATER,x,.25,z,5.2*s,1.4,.17,tint,.85,1);
        for (let i=0;i<4;i++) this.cloud('puff',x+dx*(.4+i*.42)*s,y+dy*(.4+i*.42)*s,z+dz*(.4+i*.42)*s,(.34+i*.07)*s,.8+Math.random()*.4,blue ? 0xaebccb : 0xc9c0b2,
          { growth:.8*s, opacity:.62, vx:dx*(5-i)*s, vz:dz*(5-i)*s, vy:.35+dy*(5-i)*s, drag:3.2 });
        if (!e.wet) for (let i=0;i<4;i++) {
          const a = i*1.57+.6;
          this.cloud('puff',x+Math.cos(a)*.6,.35,z+Math.sin(a)*.6,.42*s,.9,this.soil.dust,{ growth:.9*s, opacity:.42, vx:Math.cos(a)*3.4, vz:Math.sin(a)*3.4, drag:2.6 });
        }
        if (blue) for (let i=0;i<3;i++) this.arc(x,y,z,Math.random()*6.28,1.1+Math.random(),i*.03);
        this.shock(big ? .06 : .03);
        break;
      }
      case 'fusion':
        star(2,.14);
        tongue(4.4,1.5,.16,0xff9c3c,true);
        for (let i=0;i<7;i++) this.cloud(i < 3 ? 'air' : 'puff',x-dx*(.5+i*.4),Math.max(.3,y-.1-dy*(.5+i*.4)),z-dz*(.5+i*.4),.5+i*.07,.9+Math.random()*.4,0xcfc5b8,
          { growth:1.1, heat:1.1, opacity:.8, vx:-dx*(6-i*.5), vz:-dz*(6-i*.5), vy:.3, drag:2.8 });
        this.emit(CRATER,x,.25,z,7,2,.25,0xff7a2a,.9,1);
        this.shock(.08);
        break;
      case 'cruise':
        // The booster lights inside the hull and steam rolls over the deck.
        star(1.1,.14);
        for (let i=0;i<8;i++) {
          const a = i*.785+.3;
          this.cloud(i%4 ? 'puff' : 'air',x+Math.cos(a)*.25,Math.max(.3,y+.1),z+Math.sin(a)*.25,.36,1.1+Math.random()*.4,0xe6e2da,
            { growth:.95, heat:.9, opacity:.72, vx:Math.cos(a)*3.2, vz:Math.sin(a)*3.2, vy:.7, drag:2.6 });
        }
        this.emit(CRATER,x,.2,z,5,1.5,.24,0xff8a2e,.85,1);
        this.shock(.05);
        break;
      case 'rocket': case 'salvo': case 'plasma': case 'nova': case 'torpedo': {
        const s = gun === 'salvo' ? .7 : gun === 'plasma' ? .6 : 1;
        star(.72*s);
        tongue(1.9*s,.62*s,.11,blue ? 0xa8e8ff : 0xffb45a,true);
        if (this.volumes.load < .7) for (let i=0;i<(gun === 'rocket' ? 3 : 1);i++) this.cloud('puff',x-dx*(.4+i*.4),Math.max(.2,y-dy*(.4+i*.4)),z-dz*(.4+i*.4),.32*s,.8+Math.random()*.3,0xd6d2ca,
          { growth:.95*s, opacity:.62, vx:-dx*(4.4-i), vz:-dz*(4.4-i), vy:.3, drag:2.8 });
        break;
      }
      case 'drone': case 'bomb': break;
      case 'flame': this.emit(HALO,x,y,z,1.8,.4,.2,0xff8a2c,1,1); break;
      default: star(.6);
    }
  }

  // A round that something stopped on its way: the same blast as on a target,
  // and pieces of whatever took it. They fly back towards the gun.
  private chip(e: Impact) {
    const {x,z,gun,wall} = e, y = Math.max(.35,e.y), rand = Math.random;
    const back = e.bearing ?? 0, bx = -Math.sin(back), bz = -Math.cos(back);
    const shell = gun === 'cannon', ion = gun === 'pulse', torch = gun === 'flame', small = !shell && !ion && !torch;
    const power = shell || ion ? 1 : gun === 'sniper' ? .62 : e.size > 3.6 ? .55 : .34;
    if (torch) { if (rand() < .6) this.blaze(x,.15,z,.6+rand()*.4,1.2+rand()); return; }
    if (shell || ion) this.clash(x,y,z,.95+e.size*.05,back,ion);
    else {
      this.emit(HALO,x,y,z,power*3,0,.09,0xffd08a,1,1);
      if (e.size > 3.6) this.cloud('hit',x,y-.1,z,1,.45,SOOT,{ heat:1.2 });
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
    switch (gun) {
      case 'burst': case 'sniper': {
        const big = size > 3.6 || gun === 'sniper';
        this.emit(HALO,x,y,z,big ? 1.9 : 1.05,0,.075,0xffd493,1,1);
        if (metal) this.ricochet(x,y,z,back,big ? 1.05 : .6+Math.random()*.25);
        if (big) this.cloud('hit',x,y-.1,z,gun === 'sniper' ? .7 : 1.05,.42,0x77706a,{ heat:1.15, opacity:.85 });
        else if (!metal || Math.random() < .3) this.cloud('puff',x,y,z,.15,.45,e.on === 5 ? 0xb7aea0 : e.on === 0 ? this.soil.dust : 0x8d8478,{ growth:.4, opacity:.42, vy:.6 });
        if (e.on === 5) this.lumps(x,y,z,2,2.6,0x8f887d,0x5f5a54,-Math.sin(back),-Math.cos(back));
        return;
      }
      case 'cannon':
        this.clash(x,y,z,.85+size*.06,back);
        if (e.on === 5) this.lumps(x,y,z,8,4.4,0x8f887d,0x5f5a54,-Math.sin(back),-Math.cos(back));
        return;
      case 'howitzer': this.boom(x,y,z,2.3,{ dirt:dirt*1.2, linger:2, heat:1, wet }); return;
      case 'naval': this.boom(x,y,z,2.1,{ dirt:dirt*1.15, linger:1, heat:1, wet }); return;
      case 'bomb':
        this.boom(x,y,z,3,{ dirt:dirt*1.3, linger:3, heat:1.05, wet });
        this.ring(x,z,.6,size*1.15,.4,0xffffff,.6,.6);
        return;
      case 'rocket':
        // A shaped charge: more fire than a shell, and black smoke after it.
        this.clash(x,y,z,1.05,back,false,SOOT);
        this.cloud(y > 2.1 ? 'air' : 'blast',x,y > 2.1 ? y : Math.max(.12,y-.5),z,1.4,.82,SOOT,{ growth:.3, heat:1.05, vx:.3, vy:.4 });
        return;
      case 'cruise':
        this.boom(x,y,z,2.05,{ dirt:dirt*1.15, linger:Number(!wet)*2, heat:1.05, wet });
        if (metal) this.ricochet(x,y+.4,z,back,2);
        this.shock(.1);
        return;
      case 'drone': this.boom(x,y,z,1.55,{ dirt, wet, linger:1 }); return;
      case 'grenade': this.boom(x,y,z,1.2,{ dirt, wet }); return;
      case 'torpedo':
        this.boom(x,.4,z,1.9,{ dirt:0 });
        this.spout(x,z,2.5);
        this.shock(.12);
        return;
      case 'salvo':
        if (metal) this.clash(x,y,z,1.05,back,false,SOOT);
        else this.boom(x,y,z,1.35,{ dirt, wet });
        return;
      case 'mine':
        // Straight up and black, with a skirt of dirt and burning fragments.
        this.boom(x,.3,z,3.1,{ dirt:1.55, linger:4, heat:1.12, smoke:0x494340 });
        this.wait = .07;
        this.cloud('blast',x,1.3,z,2.5,1.5,0x494340,{ vy:3.4, heat:1.45, drag:1.6 });
        this.wait = .12;
        this.cloud('dirt',x,.1,z,4.6,1.5,this.soil.dirt,{ growth:.8 });
        this.wait = 0;
        this.ring(x,z,.4,size,.32,0xffc070,1,.9);
        for (let i=0;i<4;i++) this.blaze(x+(Math.random()-.5)*3,.15,z+(Math.random()-.5)*3,.55+Math.random()*.4,1.6+Math.random()*1.6);
        this.shock(.24);
        return;
      case 'fusion': {
        // A white core, a rolling ring of fire and ground that stays alight.
        this.boom(x,y,z,3.1,{ dirt:dirt*.9, linger:3, heat:1.25, wet });
        this.emit(HALO,x,y+1,z,13,3,.24,0xfff3d6,1,1);
        this.ring(x,z,.6,size*1.25,.42,0xff9a3c,1,.95);
        for (let i=0;i<11;i++) {
          const a = i*2.4, d = size*Math.sqrt((i+1)/11), u = Math.cos(a)*d, v = Math.sin(a)*d;
          this.wait = .08+.2*d/size;
          this.cloud('blast',x+u,.12,z+v,1.35,1.05,SOOT,{ heat:1.4 });
          if (!wet && i%2) this.blaze(x+u*.9,.15,z+v*.9,.95+Math.random()*.5,3.2+Math.random()*1.8);
        }
        this.wait = 0;
        this.shock(.2);
        return;
      }
      case 'pulse':
        if (dirt && !metal) this.cloud('dirt',x,.08,z-.3,1.7,.8,this.soil.dirt);
        this.ion(x,y,z,1.5);
        if (metal) this.ricochet(x,y,z,back,1.4,true);
        this.shock(.07);
        return;
      case 'plasma': this.clash(x,y,z,.85,back,false,SOOT); return;
      case 'nova': this.boom(x,y,z,1.9,{ cold:true, dirt, wet }); return;
      case 'flame':
        if (Math.random() < .6 && !wet) this.blaze(x+(Math.random()-.5)*1.5,.15,z+(Math.random()-.5)*1.5,.6+Math.random()*.4,1.3+Math.random());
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
      case 'flare':
        for (let i=0;i<14;i++) {
          const u = Math.cos(i*2.4), v = Math.sin(i*2.4);
          this.emit(SPARK,x,y,z,.41,0,1.55,0xfff4ae,1,1,u*5,1.7,v*5,6);
          this.emit(HALO,x,y,z,1.3,-.6,1.3,0xff9a3a,.9,1,u*5,1.7,v*5,6);
          if (i%2) this.cloud('puff',x+u,y,z+v,.4,1.5,0xe6e1d8,{ growth:.8, opacity:.6, vx:u*3, vz:v*3, vy:-.6, drag:1 });
        }
        return;
      case 'jump':
        this.ring(x,z,.5,1.8,.4,0xffaf5a,.9,.8);
        this.cloud('air',x,.6,z,.8,.7,0x6e655e,{ heat:1.1 });
        this.sparks(x,y,z,7,3.7);
        return;
      case 'zap': {
        // An interceptor meets the round in mid-air.
        const from = e.from ?? e, dx = x-from.x, dz = z-from.z, dy = y-1.6, n = Math.hypot(dx,dz)+.01, far = Math.hypot(dx,dz,dy)+.01;
        this.jet(from.x,1.6,from.z,dx/far,dy/far,dz/far,far,0,.22,.13,0xffe9b0,1,1);
        this.emit(HALO,from.x,1.7,from.z,1.8,0,.16,0xffc163,1,1);
        this.cloud('puff',from.x,1.7,from.z,.4,.8,0xd2ccc2,{ growth:.7, opacity:.6 });
        this.cloud('air',x,y,z,1.15,.85,0x4a4542,{ heat:1.05, growth:.3 });
        this.emit(HALO,x,y,z,4,.5,.16,0xfff0cc,1,1);
        this.emit(WAVE,x,y,z,.6,3.4,.26,0x9fe4ff,.9,.9);
        for (let i=0;i<9;i++) this.emit(NEEDLE,x,y,z,.06,0,.5,0xffdf94,1,.95,dx/n*6+(Math.random()-.5)*7,(Math.random()-.2)*6,dz/n*6+(Math.random()-.5)*7,10);
        return;
      }
      case 'crush':
        this.cloud('puff',x,.3,z,.5,.7,this.soil.dust,{ growth:.7, opacity:.7 });
        this.cloud('dirt',x,.08,z,.8,.55,this.soil.dirt);
        return;
      case 'plant':
        this.cloud('dirt',x,.08,z,.9,.6,this.soil.dirt,{ opacity:.9 });
        this.ring(x,z,.3,e.size || 3.75,.5,0xffb060,.8,.7);
        return;
      case 'ground': this.splash(e); return;
      case 'built':
        this.emit(WAVE, x, .29, z, e.size * 2.7, 3, .8, 0x56faff, .9, .6);
        for (let i=0;i<8;i++) this.cloud('puff',x+Math.cos(i*.785)*e.size,.3,z+Math.sin(i*.785)*e.size,.6,1,this.soil.dust,{ growth:1, opacity:.5, vx:Math.cos(i*.785)*2.4, vz:Math.sin(i*.785)*2.4, drag:2 });
        return;
      case 'ruin': this.ruin(e); return;
      case 'shot': this.flash(e); return;
    }
    if (e.wall) this.chip(e);
    else if (gun === 'nuke' || gun === 'orbital') this.detonate(e);
    else this.strike(e);
  }

  // Where a round is right now. The battle reckons from the middle of its
  // unit, so the start of the path bends over to the real barrel.
  private place(s: Shot, delay: number) {
    flight(s,delay);
    const o = this.muzzles.get(s);
    if (!o) return;
    const t = s.age+delay;
    if (s.mode === 'guided') {
      // The path of a homing round is made up of short steps.
      const k = Math.exp(-Math.max(0,t)*7);
      if (k < .01) return;
      const h = this.homes.get(s) ?? { x:o.x-s.x, y:o.y-s.y, z:o.z-s.z };
      this.homes.set(s,h);
      s.x += h.x*k; s.y += h.y*k; s.z += h.z*k;
    } else {
      const k = 1-clamp(t/s.duration,0,1);
      s.x += (o.x-s.fromX)*k; s.y += (o.y-s.fromY)*k; s.z += (o.z-s.fromZ)*k;
    }
  }
  private homes = new WeakMap<Shot, { x: number; y: number; z: number }>();

  // One unbroken trail along the flight path. The path is sampled between two
  // frames as well, so a curve stays a curve at any frame rate.
  private fume(s: Shot, dt: number, delay: number, pace: number, fume: Fume) {
    if (dt <= 0) return;
    const n = clamp(Math.ceil(dt*pace/this.plumes.gap(fume)),1,8), mouth = this.muzzles.get(s);
    // However few frames there are, the trail begins at the muzzle.
    if (mouth && s.age+delay < .3 && !this.plumes.has(s)) this.plumes.trace(s,fume,mouth.x,fume.flat ? .1 : mouth.y,mouth.z,Math.min(dt,Math.max(0,s.age+delay)));
    for (let i=n-1;i>=0;i--) {
      if (dt*i/n > s.age+delay) continue;
      this.place(s,delay-dt*i/n);
      this.plumes.trace(s,fume,s.x,fume.flat ? .1 : s.y,s.z,dt*i/n);
    }
  }

  // The body of a round lies on its own trail: it points away from where its
  // nozzle is, so body, flame and smoke stay in one line through every turn.
  private bearing(s: Shot, delay: number, pitch: number, fume: Fume | null) {
    const tail = fume?.back && this.plumes.nozzle(s);
    if (!tail) return null;
    let v = (s.y-tail.at.y)*Math.cos(pitch)-(s.z-tail.at.z)*Math.sin(pitch), h = s.x-tail.at.x;
    if (tail.ago >= 0) {
      // The rest of it is still inside the barrel.
      const {angle} = this.course(s,delay-tail.ago,pitch), rest = Math.max(0,fume.back!-Math.hypot(v,h));
      v += Math.sin(angle)*rest; h += Math.cos(angle)*rest;
    }
    return Math.hypot(v,h) > .01 ? Math.atan2(v,h) : null;
  }

  // Which way a round flies on the screen at a moment of its flight, and how
  // fast it goes.
  private course(s: Shot, delay: number, pitch: number) {
    const {gun} = s, guided = s.mode === 'guided';
    const {x:fromX,y:fromY,z:fromZ} = !guided && this.muzzles.get(s) || { x:s.fromX, y:s.fromY, z:s.fromZ };
    const t = (s.age+delay)/s.duration;
    let dx = s.toX-fromX, dz = s.toZ-fromZ, dy = s.toY-fromY+4*s.arc*(1-2*t);
    if (gun === 'cruise') {
      const {x:ox,y:oy,z:oz} = s;
      this.place(s,delay+.02);
      const {x,y,z} = s;
      this.place(s,delay-.02);
      dx = x-s.x; dy = y-s.y; dz = z-s.z;
      s.x = ox; s.y = oy; s.z = oz;
    }
    const bend = 4*s.bend*(1-2*t)/(Math.hypot(dx,dz) || 1);
    const v = dy*Math.cos(pitch)-(dz+dx*bend)*Math.sin(pitch), h = dx-dz*bend, angle = Math.atan2(v,h);
    return { fromX, fromY, fromZ, dx, dy, dz, t, angle,
      pace:guided ? s.speed : Math.hypot(dx,dz,dy)/(gun === 'cruise' ? .04 : s.duration) };
  }

  private projectile(s: Shot, dt: number, delay: number, pitch: number, showSource: boolean) {
    const draw = this.sprites.draw.bind(this.sprites), {gun} = s;
    const course = this.course(s,delay,pitch), {fromX,fromY,fromZ,dx,dy,dz,pace} = course;
    const light = gun === 'rocket' && s.source.spec.group === 0;
    const fume: Fume | null = light ? FUMES.bazooka : gun && gun in FUMES ? FUMES[gun as keyof typeof FUMES] : null;
    if (fume && !(gun === 'torpedo' && s.y > .2)) this.fume(s,dt,delay,pace,fume);
    const angle = this.bearing(s,delay,pitch,fume) ?? course.angle;
    const ux = Math.cos(angle), uy = Math.sin(angle)*Math.cos(pitch), uz = -Math.sin(angle)*Math.sin(pitch);
    // The way it flies through space, and how far it has come from its barrel.
    const full = Math.hypot(dx,dy,dz) || 1, vx = dx/full, vy = dy/full, vz = dz/full, flown = pace*Math.max(0,s.age+delay);
    // Light that trails behind the point `d` metres ahead of the round. None
    // of it reaches back past the muzzle, wherever the gun points.
    const trail = (d: number, long: number, wide: number, color: number, alpha: number, glow = 1) => {
      const l = Math.min(long,flown+d);
      if (l > .02) this.sprites.line(BEAM,s.x+vx*(d-l*.5),s.y+vy*(d-l*.5),s.z+vz*(d-l*.5),vx,vy,vz,l,wide,color,alpha,glow);
    };
    const glow = (shape: number, d: number, w: number, tall: number, color: number, alpha: number, light: number) =>
      draw(shape,s.x+vx*d,s.y+vy*d,s.z+vz*d,w,tall,angle,color,alpha,light);
    // One straight ray from the barrel to where the round is.
    const ray = (shape: number, wide: number, color: number, alpha: number) => {
      const u = s.x-fromX, v = s.y-fromY, w = s.z-fromZ, l = Math.hypot(u,v,w);
      if (l > .05) this.sprites.line(shape,fromX+u*.5,fromY+v*.5,fromZ+w*.5,u/l,v/l,w/l,l,wide,color,alpha,1);
    };
    // Draw a part of the round at `d` along its axis.
    const part = (shape: number, d: number, w: number, tall: number, color: number, alpha: number, glow: number) =>
      draw(shape,s.x+ux*d,s.y+uy*d,s.z+uz*d,w,tall,angle,color,alpha,glow);
    // The flame itself burns along the trail. Here is only its light.
    const missile = (length: number, flame: number) => {
      part(HALO,-length*.56,length*1.5,length*1.25,flame,.7,1);
      part(MISSILE,0,length*1.15,length*.5,0xffffff,1,0);
    };
    switch (gun) {
      case 'fusion':
        missile(2.5,0xff7a24);
        part(HALO,.2,4.6+.5*Math.sin(s.age*58),4.4,0xff4a1c,.55,1);
        return;
      case 'cruise': missile(1.6,0xff8a2e); return;
      case 'rocket': missile(light ? .76 : 1.45,0xff8a2e); return;
      case 'plasma': missile(.95,0xffa65a); return;
      case 'salvo': missile(1,0xff7d28); return;
      case 'howitzer':
        part(HALO,0,1.5,1.2,0xffa352,.8,1);
        trail(.55,1.1,.42,0x2c2a28,1,0); trail(.52,.8,.16,0xffc27a,1,.8);
        return;
      case 'naval':
        part(HALO,0,2,1.7,0xffb765,.9,1);
        part(SPARK,0,.62,.4,0xfff4cf,1,.8);
        return;
      case 'drone':
        draw(HALO,s.x,s.y,s.z,1.5,1.5,0,0xff5a34,.35+.3*Math.sin(s.age*22),1);
        draw(QUAD,s.x,s.y,s.z,1.45,1.45,angle,0xffffff,1,0);
        return;
      case 'bomb': draw(BOMB,s.x,s.y,s.z,1.5,.62,-1.25,0xffffff,1,0); return;
      case 'torpedo':
        // Nothing but steel until it is in the water.
        if (s.y > .2) { part(MISSILE,0,1.25,.4,0x8d99a6,1,0); return; }
        draw(SPARK,s.x,.09,s.z,.5,.3,0,0xffffff,.7,.4);
        return;
      case 'nova':
        part(HALO,0,2.6,2.2,0x3aa6ff,.95,1); part(SPARK,0,.8,.6,0xffffff,1,1);
        return;
      case 'grenade':
        part(HALO,0,.9,.9,0xffb060,.6,1); part(SPARK,0,.3,.3,0x2f3330,1,0);
        return;
      case 'flame': return;
      case 'sniper': {
        if (showSource) ray(BEAM,.09,0xfff5d7,.9);
        trail(.6,3.4,.2,0xffe7ac,1); glow(HALO,0,1.2,.9,0xffd58a,.9,1);
        return;
      }
      case 'pulse':
        if (showSource) {
          ray(BEAM,.5,0x2f8dff,.55);
          ray(ARC,1.1*(Math.random()<.5 ? 1 : -1),0xbfeeff,.95);
          ray(BEAM,.12,0xeafcff,1);
        }
        part(HALO,0,3,2.4,0x4ab6ff,1,1); part(SPARK,0,1.1,.7,0xffffff,1,1);
        return;
      case 'cannon':
        glow(HALO,0,1.7,1.3,0xffa24a,.95,1); trail(.4,3.1,.4,0xff9c3d,.9); trail(.35,1.7,.17,0xfff6d8,1); glow(SPARK,.1,.5,.3,0xffffff,1,.8);
        return;
    }
    // Machine guns. Friend and foe fire tracers of different colours.
    const own = s.source.faction === 'kc' ? 0xff8f45 : 0xffd45e, big = s.splash > 3.6;
    const long = Math.min(big ? 3.6 : 2.7,pace*.026), wide = big ? .3 : .16;
    // A gatling gun fires faster than the battle counts its rounds. The ones in
    // between follow at even distances, as soon as they have left the barrels.
    const gap = s.source.kind === 'tower' ? pace*s.source.spec.cycle/3 : 0;
    for (let d=0;d<=flown && d<=gap*2;d+=gap || Infinity) {
      trail(.45-d,long*1.3,wide*2.6,own,.55);
      trail(.3-d,long,wide,0xfff3c8,1);
    }
    glow(HALO,0,big ? 1.3 : .8,big ? 1 : .6,own,.9,1);
  }

  update(b: Battle, dt: number, delay: number, pitch: number,
    inView: (x: number, z: number) => boolean, sound: (e: Impact) => void) {
    this.shake *= Math.exp(-(this.shake>.16 ? 6.5 : 11)*dt);
    // Marks that turn up in the fog of a place seen before would tell of a fight.
    for (const e of b.effects) if (b.lit(e) || !b.explored(e)) this.wound(e);
    for (const e of b.effects) if ((e.gun === 'nuke' || e.gun === 'orbital') && e.type !== 'shot' && b.explored(e)) {
      this.cataclysm.start({ x:e.x, y:this.height(e.x,e.z), z:e.z },e.size,e.gun === 'orbital',b.time);
      if (!inView(e.x,e.z)) sound(e);
    }
    for (const e of b.effects) if (inView(e.x,e.z) &&
      ((e.gun === 'nuke' || e.gun === 'orbital' || (!e.side && e.type === 'ruin')) ? b.explored(e) : b.lit(e))) {
      this.trigger(e);
      if (e.type !== 'shield' && e.type !== 'flare' && e.type !== 'jump' && e.type !== 'plant' && e.type !== 'crush') sound(e);
    }
    b.effects.length = 0;
    this.domes.reset(b.time);
    const now = b.time + delay;
    for (const a of b.actors) {
      if (a.cast) this.charging(a,now,dt,pitch,inView,b.explored(a.cast));
      if (!visible(a)) continue;
      if (domeActive(a,b.time)) {
        const radius = a.spec.detect, span = radius*2.44;
        this.domes.place(a.x,a.z,radius,.21+a.ground);
        this.sprites.draw(WAVE,a.x,.27+a.ground,a.z,span,span*Math.sin(pitch),0,0x67dcff,.54,1);
      }
      if (!inView(a.x,a.z)) continue;
      if (b.covered(a)) {
        const t = clamp(delay/STEP,0,1);
        const x = a.oldX+(a.x-a.oldX)*t, z = a.oldZ+(a.z-a.oldZ)*t;
        const radius = Math.max(1,a.radius*a.spec.trim*(a.spec.size ? 1.4 : 1.64));
        const height = (a.spec.height+.23)*(a.spec.group === 0 ? 1.63 : 1.24);
        this.domes.place(x,z,radius,elevation(a)+.17,height,1+a.hit*2);
      }
      if (a.kind === 'vulcan' && now-a.lastFire < 1.5 && dt > 0) this.torch(a,dt,(x,z) => b.recon.at(x,z) === LIT);
      if (a.kind === 'artemis' && a.locked>0 && a.locked<.5 && a.target && visible(a.target)) {
        const width=2.9-a.locked*3;
        this.sprites.draw(WAVE,a.target.x,elevation(a.target)+.31,a.target.z,width,width,0,0xff654b,.91,1);
      }
      if (a.slow > b.time && dt > 0 && Math.random() < dt*9)
        this.arc(a.x+(Math.random()-.5)*a.radius,.7+a.ground+Math.random(),a.z+(Math.random()-.5)*a.radius,Math.random()*6.28,1.1);
    }
    if (b.time - this.last >= .09) {
      this.last = b.time;
      for (const a of b.actors) if (visible(a) && inView(a.x,a.z)) this.exhaust(b,a);
    }
    this.settle(dt,pitch,p => inView(p.x,p.z) && b.explored(p));
    for (const s of b.shots) {
      // It comes into sight together with its flash, never before.
      if (s.age <= 0 || s.age + delay < (s.gun === 'plasma' ? STEP : 0)) continue;
      this.place(s, delay);
      if (b.lit(s) && inView(s.x, s.z)) this.projectile(s, dt, delay, pitch, visible(s.source));
    }
    this.plumes.draw();
    this.sprites.flush();
  }

  // One model at practice with no battlefield around it: the turntable of
  // the research screen.
  solo(a: Actor, shots: readonly Shot[], events: Impact[], now: number, dt: number, delay: number) {
    this.shake = 0;
    for (const e of events) this.trigger(e);
    events.length = 0;
    if (a.kind === 'vulcan' && a.fired && now-a.lastFire < .5 && dt > 0) this.torch(a,dt,() => true);
    this.settle(dt,this.tilt,() => true);
    for (const s of shots) {
      if (s.age <= 0) continue;
      this.place(s,delay);
      this.projectile(s,dt,delay,this.tilt,true);
    }
    this.plumes.draw();
    this.sprites.flush();
  }

  clear() { this.count = 0; this.volumes.clear(); this.plumes.clear(); }

  private settle(dt: number, pitch: number, shown: (p: Point) => boolean) {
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
      const r = p.size + p.growth * t;
      const opacity = p.opacity * (p.shape === CLOD || p.shape === LEAF ? 1-t**5 : 1-t);
      if (p.shape === NEEDLE) {
        const v = p.vy * Math.cos(pitch) - p.vz * Math.sin(pitch);
        this.sprites.draw(p.shape, p.x, p.y, p.z, r*1.5+Math.hypot(p.vx,v)*.075, r*1.7, Math.atan2(v,p.vx), p.color, opacity, p.glow);
      } else if (p.ux || p.uy || p.uz) this.sprites.line(p.shape,p.x+p.ux*r*.5,p.y+p.uy*r*.5,p.z+p.uz*r*.5,p.ux,p.uy,p.uz,r,r*p.wide,p.color,opacity,p.glow);
      else this.sprites.draw(p.shape, p.x, p.y, p.z, r, p.shape === TRACK ? .58 : p.wide ? r*p.wide : r, p.spin, p.color, opacity, p.glow);
    }
    this.volumes.update(dt,shown);
    this.plumes.update(dt,pitch);
    this.debris.update(dt);
  }

  // Burning fuel shot along the aim, widening into rolling flames.
  private torch(a: Actor, dt: number, open: (x: number, z: number) => boolean) {
    const o = this.nozzles.get(a), dx = Math.sin(a.aim), dz = Math.cos(a.aim), reach = a.spec.range+.8;
    const fromX = o?.x ?? a.x+dx*.95, fromZ = o?.z ?? a.z+dz*.95, y = o?.y ?? elevation(a)+1, gap = Math.hypot(fromX-a.x,fromZ-a.z);
    const n = Math.floor(dt*46+Math.random());
    for (let i=0;i<n;i++) {
      const q = Math.random()*.4, side = (Math.random()-.5)*1.6, v = (reach-gap+.95)*(1.9+Math.random()*.5);
      const x = fromX+dx*q, z = fromZ+dz*q;
      if (!open(x,z)) continue;
      this.volumes.add('air',x,y,z,.3,.56+Math.random()*.2,0x4a3d35,{ growth:1.5, heat:1.12, vx:dx*v+dz*side, vz:dz*v-dx*side, vy:-.7+Math.random()*.5, drag:.9, from:.06, to:.78 });
    }
    this.sprites.draw(HALO,fromX+dx*.15,y,fromZ+dz*.15,2.2,1.8,0,0xff8a2e,.9,1);
    // The jet at the nozzle, before it breaks up into rolling fire.
    const flick = .85+Math.random()*.3;
    for (const [long,wide,tint] of [[2.9,.62,0xff7a1e],[2.3,.36,0xffc04a],[1.5,.17,0xfff3c8]] as const)
      this.sprites.line(BEAM,fromX+dx*long*.45*flick,y,fromZ+dz*long*.45*flick,dx,0,dz,long*flick,wide,tint,.95,.9);
    if (Math.random() < dt*9) this.emit(CRATER,a.x+dx*reach*.7,.25+a.ground,a.z+dz*reach*.7,reach*1.3,0,.3,0xff7a22,.7,1);
  }

  // Dust, tracks, wakes, engine glow and the smoke of damaged vehicles.
  private exhaust(b: Battle, a: Actor) {
    this.base = a.ground;
    this.fumes(b,a);
    this.base = 0;
  }

  private fumes(b: Battle, a: Actor) {
    const up = elevation(a)-a.ground;
    const { x, z, radius: r } = a, dx = Math.sin(a.yaw), dz = Math.cos(a.yaw), room = this.count < MAX*.8 && this.volumes.load < .75;
    const ship = isShip(a.kind), floats = ship || a.wading;
    if (a.burnUntil > b.time) {
      this.cloud('flame',x+(Math.random()-.5)*r*1.2,up+.5,z+(Math.random()-.5)*r,.42+r*.34,.55,0x3a3230,{ loop:30, from:Math.random(), heat:.72, vy:.7, spin:0 });
      if (Math.random() < .5) this.cloud('puff',x,1.2,z,.35+r*.2,1.2,0x3f3936,{ growth:.9, opacity:.6, vx:.5, vy:1.7 });
    }
    if (a.kind === 'salamander' && a.moving && a.hp < a.spec.hp*.4 && room)
      this.emit(HALO,x-dx*r,.7,z-dz*r,1.4,-.4,.3,0x66ffbc,.8,1,-dx*2,.3,-dz*2);
    // Tyres on the runway and hot gas over it.
    if (a.spec.group === 4 && a.moving && room && a.lift < -3.4 && a.airspeed > 4 && Math.random() < (a.leg === 'run' ? .75 : .4))
      this.cloud('puff',x-dx*1.2+(Math.random()-.5),.3+a.ground,z-dz*1.2+(Math.random()-.5),.3,.9,a.leg === 'run' ? this.soil.dust : 0xd9dcdc,{ growth:1, opacity:.34, vx:-dx*2.4, vy:.5, vz:-dz*2.4, drag:1.4 });
    if (a.spec.group === 4 && a.moving && a.leg !== 'bench' && a.lift > -4 && room) {
      for (const sign of [-1,1]) {
        const u = x-dx*1.5+dz*sign*.3, v = z-dz*1.5-dx*sign*.3;
        this.emit(HALO,u,up+.42,v,1.1,.1,.2,a.faction === 'kc' ? 0xff8231 : 0x75deff,1,1,-dx*2,0,-dz*2);
        this.emit(CLOUD,u-dx,up+.42,v-dz,.24,.7,1.1,0xf4faff,.3,0,-dx*.9,.01,-dz*.9);
      }
    }
    // Rotor wash. The airship floats and stirs nothing up.
    if (a.spec.group === 3 && a.kind !== 'leviathan' && room) {
      const q = b.time*11+a.id, u = Math.cos(q), v = Math.sin(q), wet = b.field.afloat(x,z);
      if (wet) this.emit(WAVE,x,.09,z,1,r*3.6,.8,0xe6f7ff,.24,.1);
      else this.cloud('puff',x+u,.3,z+v,.6,.8,this.soil.dust,{ growth:1.2, opacity:.26, vx:u*3.4, vz:v*3.4, drag:1.6 });
    }
    if (a.moving && floats && room) {
      const l = a.box.length, w = a.box.width, pace = Math.min(1,a.spec.speed/4.5);
      // The wake itself is part of the water. Only spray flies above it.
      if (!a.hidden || a.kind !== 'orca') for (const s of [-1,1]) if (Math.random() < .3+.6*pace)
        this.cloud('splash',x+dx*l*.8+dz*s*w*.55,.05,z+dz*l*.8-dx*s*w*.55,.3+w*.22,.5,STEAM,{ opacity:.35+.3*pace, vx:dz*s*1.3, vz:-dx*s*1.3 });
      if (pace > .8) this.cloud('splash',x-dx*l,.05,z-dz*l,.55,.5,STEAM,{ opacity:.7 });
    } else if (ship && !a.hidden && Math.random() < .06) this.emit(WAVE,x,.08,z,a.box.length*1.3,1.6,1.6,0xe6f7ff,.2,.05);
    if (a.moving && !a.spec.air && !floats && r > .6 && room) {
      this.cloud('puff',x-dx*r*1.1,.3,z-dz*r*1.1,.34+r*.2,.85,this.soil.dust,{ growth:.55+r*.55, opacity:.42, vx:-dx*.8, vy:.4, vz:-dz*.8 });
      for (const t of [-.74, .74]) {
        const p = this.emit(TRACK, x + t * r * dz, .211, z - t * r * dx, r * .38, 0, 4.3, this.soil.scar, .23);
        p.spin = -a.yaw; p.turn = 0;
      }
    }
    // A busy workshop: coal smoke over the Resistance, steam over the League.
    const flues = this.flues.get(a);
    if (flues && this.volumes.load < .7 && b.working(a)) {
      const p = flues[Math.floor(Math.random()*flues.length)], coal = a.faction === 'kc';
      if (Math.random() < .74) this.cloud('puff',p.x,p.y+.12-this.base,p.z,.4+Math.random()*.12,2.7+Math.random()*1.1,coal ? 0x8b8075 : 0xe6eef4,
        { growth:1.35, opacity:coal ? .86 : .72, vx:.5+Math.random()*.3, vy:1.6+Math.random()*.5, vz:.12, drag:.22 });
    }
    if (a.build > 0) {
      this.sparks(x + (Math.random() - .5) * r, a.spec.height * (1 - a.build / a.buildTime), z + r * .76, 2, 1.7);
    } else if (a.hp < a.spec.hp * .49 && r > .6 && this.volumes.load < .9) {
      const y = up + a.spec.height * .8, s = Math.min(1.5,.3+r*.26);
      if (Math.random() < .7) this.cloud('puff',x,y,z,s,1.9,0x39342f,{ growth:s*1.7, opacity:.72, vx:.83, vy:1.79, vz:.21 });
      if (a.hp < a.spec.hp * .3) this.cloud('flame',x+(Math.random()-.5)*r*.7,y-.2,z,s*1.25,.6,0x2f2927,{ loop:30, from:Math.random(), heat:.72, vx:.3, vy:.8, spin:0 });
    }
  }
}
