import * as T from 'three';
import { cells, world, type Gun } from './arsenal';
import { flight, visible, elevation, type Actor, type Battle, type Impact, type Shot } from './battle';
import { paintCanvas, seed } from './mesh';

const MAX = 1650;
const SHAPES = 8;
const CLOUD = 0, HALO = 1, FIRE = 2, BEAM = 3, WAVE = 4, CRATER = 5, SPARK = 6, TRACK = 7;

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
      radial ** .65,
      Math.abs(x) < .91 && Math.abs(y) < .92 ? (.34 + fbm) * (.6 + .4 * Math.cos(y * 12)) : 0,
    ];
    for (let s = 0; s < SHAPES; s++) {
      const k = ((Math.floor(i / n) * SHAPES + s) * n + i % n) * 4;
      const light = 255 * (.6 + .71 * fbm - .2 * y);
      data.data[k] = data.data[k + 1] = data.data[k + 2] = s === CLOUD ? light : 255;
      data.data[k + 3] = 255 * alpha[s];
    }
  }
  ctx.putImageData(data, 0, 0);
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
  private length = 0;
  private attribute(name: string) {
    const attr = new T.InstancedBufferAttribute(new Float32Array((MAX + 512) * 4), 4);
    attr.setUsage(T.DynamicDrawUsage);
    this.geo.setAttribute(name, attr);
    return attr;
  }

  constructor(scene: T.Scene) {
    this.geo.setAttribute('position', new T.Float32BufferAttribute([-.5,-.5,0, .5,-.5,0, .5,.5,0, -.5,.5,0], 3));
    this.geo.setIndex([0,1,2, 0,2,3]);
    const mat = new T.ShaderMaterial({
      uniforms: { atlas: { value: sprites() } },
      vertexShader: `
        attribute vec4 centerScale, spriteStyle, tint;
        varying vec2 tex;
        varying vec4 color;
        varying float luminous;
        void main() {
          float a=spriteStyle.y;
          vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*(position.xy*vec2(centerScale.w,spriteStyle.x));
          vec4 p=modelViewMatrix*vec4(centerScale.xyz,1.);
          if(spriteStyle.z>3.5 && (spriteStyle.z<5.5 || spriteStyle.z>6.5))
            p+=modelViewMatrix*vec4(q.x,0.,q.y,0.);
          else p.xy+=q;
          tex=vec2((position.x+.5+spriteStyle.z)/8.,position.y+.5);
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

  draw(s: number, x: number, y: number, z: number, w: number, h: number, spin: number, color: number, alpha: number, glow = 0) {
    if (alpha < .01 || this.length >= this.coords.count) return;
    const i = this.length++;
    this.coords.setXYZW(i, x, y, z, w);
    this.style.setXYZW(i, h, spin, s, glow);
    this.tint.setXYZW(i, (color >> 16) / 255, ((color >> 8) & 255) / 255, (color & 255) / 255, alpha);
  }

  flush() {
    this.geo.instanceCount = this.length;
    for (const attr of [this.coords, this.style, this.tint]) {
      attr.clearUpdateRanges();
      attr.addUpdateRange(0, this.length * 4);
      attr.needsUpdate = true;
    }
    this.length = 0;
  }
}

const fresh = () => ({
  x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, turn: 0, age: 0, life: 0,
  shape: 0, size: 0, growth: 0, color: 0, opacity: 0, glow: 0, gravity: 0,
});
const hot = (g: Gun | undefined) => g === 'burst' || g === 'sniper';
const energy = (g?: Gun) => g === 'pulse' || g === 'plasma' || g === 'nova';

// One instanced translucent shell per Atlas. The Fresnel rim and animated
// scan line keep the protected area readable without hiding the units inside.
class Domes {
  private mat = new T.ShaderMaterial({
    uniforms:{clock:{value:0}},
    transparent:true, depthWrite:false, blending:T.AdditiveBlending,
    vertexShader:`
      varying vec3 vN;
      varying vec2 grid;
      void main() {
        vN = normalize(normalMatrix*normal);
        grid = uv;
        gl_Position = projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float clock;
      varying vec3 vN;
      varying vec2 grid;
      void main() {
        float rim = pow(1.-clamp(vN.z,0.,1.),3.);
        float sweep = smoothstep(.9,1.,cos(10.*grid.y-clock*3.));
        vec2 cells = abs(fract(grid*vec2(22.,7.))-.5);
        float edge = smoothstep(.45,.49,max(cells.x,cells.y));
        gl_FragColor = vec4(.2,.74,1.,.018+.31*rim+.024*edge+.036*sweep);
      }`,
  });
  private mesh = new T.InstancedMesh(new T.SphereGeometry(1,24,10,0,Math.PI*2,0,Math.PI/2).scale(1,.42,1),this.mat,44);
  private matrix = new T.Matrix4();
  constructor(scene: T.Scene) {
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
    this.mesh.count = 0;
    scene.add(this.mesh);
  }
  reset(t: number) {
    this.mat.uniforms.clock.value = t;
    this.mesh.count = 0;
  }
  place(x: number,z: number,radius: number) {
    this.mesh.setMatrixAt(this.mesh.count++,this.matrix.makeScale(radius,radius,radius).setPosition(x,.21,z));
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}


export class Effects {
  private sprites: Sprites;
  private pool = Array.from({ length: MAX }, fresh);
  private count = 0;
  private recycle = 0;
  private last = -1;
  shake = 0;
  private domes: Domes;
  constructor(scene: T.Scene) {
    this.sprites = new Sprites(scene);
    this.domes = new Domes(scene);
  }

  private emit(shape: number, x: number, y: number, z: number, size: number, growth: number,
    life: number, color: number, opacity: number, glow = 0, vx = 0, vy = 0, vz = 0, gravity = 0) {
    const p = this.pool[this.count < MAX ? this.count++ : this.recycle++ % MAX];
    p.x = x; p.y = y; p.z = z;
    p.vx = vx; p.vy = vy; p.vz = vz; p.gravity = gravity;
    p.shape = shape; p.size = size; p.growth = growth; p.glow = glow;
    p.age = 0; p.life = life; p.color = color; p.opacity = opacity;
    p.spin = Math.random() * 6.28;
    p.turn = Math.random() * 1.5 - .75;
    return p;
  }

  private sparks(x: number, y: number, z: number, n: number, power: number) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28, v = power * (.28 + Math.random());
      this.emit(SPARK, x, y, z, .083 + Math.random() * .102, 0, .39 + Math.random() * .59,
        i % 2 ? 0xffa531 : 0xffed9c, 1, .92, Math.cos(a) * v, Math.random() * power * 1.45, Math.sin(a) * v, 14);
    }
  }

  private blast(x: number, y: number, z: number, size: number, ruin: boolean, radius = 0) {
    const rand = Math.random;
    this.emit(HALO, x, y + .35, z, size * 5, size * 3, .38, 0xff8329, 1, 1);
    this.emit(FIRE, x, y + .5, z, size * 1.55, size * 1.3, .22, 0xfff9cf, 1, .88);
    if (y < 3.2) {
      this.emit(WAVE, x, .25, z, size * .9, Math.max(size * 4.2,radius * 2.2), .52, 0xffdd92, .73, .59);
      this.emit(CRATER, x, .224, z, size * 2.9, .4, ruin ? 23 : 8, 0x211711, .94);
      this.emit(CRATER, x, .24, z, size * 4.6, size * 1.8, .28, 0xff862a, 1, 1);
      if (ruin && size > 1.15) {
        // A wreck smoulders for a few seconds after the initial blast.
        for (let i = 1; i <= 14; i++) {
          const t = .26 * i;
          const px = x + (rand() - .5) * size, pz = z + (rand() - .5) * size;
          this.emit(CLOUD, px, .48, pz, size * .61, size, 2.5, 0x3f3a36, .63, 0, .88, 1.6, .25).age = -t;
          this.emit(FIRE, px, .45, pz, size * (1 - i / 18), .14, .73, 0xff7417, .97, .5, .16, 1.17).age = -t;
        }
      }
    }
    const n = ruin ? 12 : 6;
    for (let i = 0; i < n; i++) {
      const a = i * 2.4, vx = Math.cos(a) * size, vz = Math.sin(a) * size;
      const life = .4 + rand() * .48;
      const dark = i % 2 ? 0x2d2b2a : 0x575352;
      this.emit(CLOUD, x + vx * .33, y + .23, z + vz * .33, size, size * 1.54,
        ruin ? 3 + rand() * 1.2 : 1.75, dark, .84, 0, .63 + vx * .39, .6 + rand() * 1.12, vz * .46);
      this.emit(FIRE, x, y + .16, z, size * (.57 + rand()), size * .53, life,
        i % 2 ? 0xff6717 : 0xffb524, .98, .4, vx * .96, rand() * 2.3, vz * .96);
      if (y <= 2) this.emit(CLOUD, x, .49, z, size * 1.15, size * 1.7, .94, 0xbd936d, .46, 0, vx * 2, .21, vz * 2);
      if (ruin) {
        this.emit(SPARK, x, y + .3, z, .29, .11, 1.51, 0x342822, 1, 0, vx * 2.4, 3 + rand() * 5, vz * 2.4, 13);
        // Secondary detonations start after the pressure wave has passed.
        if (i % 3 === 0) {
          const p = this.emit(FIRE, x + vx * .45, y, z + vz * .45, size * .72, size, .81, 0xff8a18, .9, .49, 0, 2, 0);
          p.age = -rand() * .46;
        }
      }
    }
    this.sparks(x, y + .16, z, ruin ? 24 : 11, ruin ? 7 : 5);
    this.shake = Math.max(this.shake, Math.min(.21, size * .055));
  }

  private detonate(e: Impact) {
    const {x,y,z} = e;
    // Shock fronts follow the damage radius. Keep the bright core and
    // particle sprites at the same scale as the models on the battlefield.
    const r = cells(e.size);
    const space = e.gun === 'orbital';
    const tint = space ? 0x63ddff : 0xff9231;
    this.shake = .38;
    this.emit(HALO,x,y+1,z,r*3,r,.56,tint,1,1);
    this.emit(CRATER,x,.24,z,r*2,.5,24,0x231a1a,.88);
    for (let i=0;i<3;i++) {
      this.emit(WAVE,x,.31,z,r*.42,e.size*2.4,.91+i*.34,tint,1,.86).age = -i*.16;
    }
    for (let i=0; i<28; i++) {
      const u = Math.sin(i*2.4), v = Math.cos(i*2.4);
      this.emit(CLOUD,x+u,.4,z+v,2.7,3.8,2.1,space?0x788998:0xb69471,.69,0,u*r*.63,.53,v*r*.63);
      this.emit(SPARK,x,y+.6,z,.23,0,1.47,tint,1,1,u*r,Math.random()*10,v*r,8);
    }
    if (space) {
      for (let i=0;i<32;i++) {
        const u = Math.sin(i*2.4), v = Math.cos(i*2.4), d = Math.random()*e.size;
        this.emit(HALO,x+u*d,1,z+v*d,3,1,1.36,0x31a9ff,1,1,-u,3,-v).age = -d*.09;
        this.emit(SPARK,x+u*d,.4,z+v*d,.26,-.12,1.23,0xb9fcff,1,1,.2,7+Math.random()*7,.2).age = -d*.09;
      }
      return;
    }
    // A delayed rising column rolls out into a cap, with the hot core
    // fading first, leaving a longer-lived ash plume.
    for (let i=0;i<22;i++) {
      const h = i*.44;
      this.emit(CLOUD,x+.36*Math.sin(i),h+.3,z,2.55,2.86,3.8,0x55443c,.92,0,.35,.97,.18).age = -i*.046;
      this.emit(FIRE,x,h+.8,z,2.35,1.6,1.56,0xff8025,.92,.59,0,1.39).age = -i*.046;
    }
    for (let i=0;i<34;i++) {
      const u = Math.cos(i*2.4), v = Math.sin(i*2.4), d = 1.6+Math.random()*2.7;
      this.emit(CLOUD,x+u*d,9+Math.random()*2,z+v*d,4,3.1,5.2,i%2?0x443632:0x725b4a,.94,
        0,.46+u*.81,.88,v*.81).age = -.82-d*.08;
      this.emit(FIRE,x+u*d,8.81,z+v*d,3.7,1.4,1.86,i%2?0xffb439:0xff5919,.97,.54,
        u*.9,1.4,v*.9).age = -.74-d*.08;
    }
  }

  private charging(a: Actor, now: number, dt: number, pitch: number, inView: (x:number,z:number)=>boolean) {
    const p = a.cast!, t = p.end-now;
    const cold = a.faction === 'ld', color = cold ? 0x5fe6ff : 0xff9229;
    if (visible(a) && inView(a.x,a.z)) {
      const y = elevation(a) + a.spec.height * .77;
      const radius = 1.43 + .3*Math.sin(now*18);
      this.sprites.draw(HALO,a.x,y,a.z,4,4,0,color,.91,1);
      for (let i=0;i<8;i++) {
        const r = now*5+i*.7854;
        this.sprites.draw(SPARK,a.x+Math.sin(r)*radius,y,a.z+Math.cos(r)*radius,.34,.13,r,color,.96,1);
      }
      if (a.spec.gun === 'nuke' && t>3.65) {
        const h = 3.55+(5-t)**2*14;
        this.sprites.draw(BEAM,a.x,h,a.z,3.33,.78,1.57,0xffeddb,1);
        this.sprites.draw(HALO,a.x,h-2,a.z,3,5,0,color,1,1);
        if (dt>0) this.emit(CLOUD,a.x,h-2,a.z,1.48,2.63,1.86,0xdad0bf,.83,0,.45,-1.91,.23);
      }
    }
    if (a.kind !== 'super' || !inView(p.x,p.z)) return;
    if (cold) {
      const width = t>.68 ? .22 : .52+(1-t/.68)*2.65;
      for (let i=0;i<3;i++) this.sprites.draw(BEAM,p.x,25,p.z,54*Math.cos(pitch),width*(i*2+1),
        Math.PI/2,i ? 0x269fff : 0xdcffff,i ? .45 : 1,1);
      this.sprites.draw(HALO,p.x,.39,p.z,5+width*3,5+width*3,0,color,1,1);
      if (dt>0 && t<1.3) this.sparks(p.x,.39,p.z,2,6);
    } else if (t<1.1) {
      const y=29*t+.45, x=p.x-3*t;
      this.sprites.draw(BEAM,x,y,p.z,3.96,.93,-1.41,0x443735,1);
      this.sprites.draw(HALO,x,y+1,p.z,4,6,0,color,1,1);
      if (dt>0) this.emit(FIRE,x,y+1.3,p.z,1.7,1.81,.53,0xff7026,.99,.81,.2,2.87);
    }
  }

  private ion(x: number,y: number,z: number,r: number) {
    this.emit(HALO,x,y,z,r*3.3,r,.33,0x46baff,1,1);
    this.emit(FIRE,x,y,z,r*.83,r*.45,.24,0xd9ffff,.95,.91);
    this.emit(WAVE,x,.27,z,r*.33,r*1.97,.44,0x4fceff,.87,.91);
    for (let i=0;i<10;i++) {
      const angle=i*2.4;
      this.emit(SPARK,x,y,z,.11,0,.51,0x95faff,1,.98,Math.sin(angle)*4,Math.random()*4,Math.cos(angle)*4,8);
    }
    this.emit(CLOUD,x,y,z,r,r,1.28,0x555e77,.53,0,.62,.94);
  }

  private trigger(e: Impact) {
    const { x, y, z, gun, type } = e;
    if (type === 'shield') {
      this.emit(HALO,x,y,z,3,3,.25,0x53dfff,.97,1);
      this.emit(WAVE,x,y,z,1.2,4.1,.42,0x99eeff,1,1);
    } else if (type === 'flare') {
      for (let i=0;i<14;i++) {
        const u=Math.cos(i*2.4), v=Math.sin(i*2.4);
        this.emit(SPARK,x,y,z,.41,0,1.55,0xfff4ae,1,1,u*4,1.7,v*4,6);
        this.emit(FIRE,x,y,z,.63,-.3,1.1,0xff8a29,.9,.91,u*4,1.7,v*4,6);
      }
    } else if (type === 'jump') {
      this.emit(WAVE,x,.3,z,1,2.4,.49,0xffaf5a,.91,.72);
      this.sparks(x,y,z,7,3.7);
    } else if (gun === 'nuke' || gun === 'orbital') {
      this.detonate(e);
    } else if (type === 'built') {
      this.emit(WAVE, x, .29, z, e.size * 2.7, 3, .8, 0x56faff, .9, .6);
    } else if (type === 'ruin') {
      this.blast(x, y, z, .54 + e.size * 1.05, true);
    } else if (type === 'shot') {
      if (energy(gun)) {
        this.emit(HALO,x,y,z,2.88,0,.22,0x5ecaff,1,1);
        this.emit(SPARK,x,y,z,.67,.15,.13,0xe1ffff,1,.95);
        return;
      }
      const r = hot(gun) || gun === 'salvo' ? .62 : 1.44;
      this.emit(HALO, x, y, z, r * 2.5, 0, .16, 0xffa139, 1, 1);
      this.emit(FIRE, x, y, z, r, .3, .13, 0xffefbb, 1, .7);
      this.emit(CLOUD, x, y, z, r * .58, r * 1.24, .66, 0xc0ad96, .54, 0, .48, .69);
      if (gun === 'cannon' || gun === 'howitzer') {
        this.emit(CRATER, x, .25, z, 5.3, 1.7, .17, 0xffb24a, .8, 1);
        for (let i = 0; i < 5; i++) {
          this.emit(CLOUD, x, .42, z, 1.15, .97, .75, 0xcfaa7e, .49, 0, Math.sin(i * 1.26) * 3, .43, Math.cos(i * 1.26) * 3);
        }
      }
    } else if (gun === 'salvo') {
      // Ten overlapping impacts share the particle budget of a heavy blast.
      this.emit(WAVE,x,.27,z,.55,e.size*2,.44,0xffb14a,.62,.58);
      this.emit(HALO,x,y+.39,z,3.28,1,.29,0xff8329,.87,.93);
      this.emit(FIRE,x,y+.24,z,1.31,1.14,.51,0xffb331,.97,.53,.21,1.78);
      this.emit(CLOUD,x,y+.42,z,1.48,1.64,1.71,0x504b45,.72,0,.58,1.34,.29);
      this.emit(CRATER,x,.224,z,2.46,.31,7,0x231a15,.68);
      this.sparks(x,y,z,3,4.5);
      this.shake = Math.max(this.shake,.068);
    } else if (energy(gun)) {
      this.ion(x,y,z,cells(e.size)*(gun === 'nova' ? .54 : .72));
    } else if (gun === 'flame' || gun === 'napalm') {
      this.emit(CRATER,x,.22,z,cells(e.size)*1.82,1,5,0x4c230b,.73);
      this.emit(HALO,x,y,z,4,1,.34,0xff8312,1,1);
      for (let i=0;i<9;i++) this.emit(FIRE,x,y,z,.91,.84,.67+Math.random()*.52,0xff631b,.91,.6,
        Math.cos(i*2.4)*2,1+Math.random()*1.86,Math.sin(i*2.4)*2);
    } else if (hot(gun)) {
      this.emit(HALO, x, y, z, 1.74, 0, .19, 0xffc561, .91, .85);
      this.emit(CLOUD, x, y, z, .52, .65, .47, 0x8d7464, .66, 0, .15, .9);
      this.sparks(x, y, z, 4, 3.7);
    } else this.blast(x, y, z, cells(e.size) * .48 + .48, false, e.size);
  }

  private projectile(s: Shot, dt: number, delay: number, pitch: number) {
    const rocket = s.gun === 'salvo' || s.gun === 'rocket' || s.gun === 'warhead' || s.gun === 'plasma' || s.gun === 'nova';
    const bullet = hot(s.gun), blue = energy(s.gun);
    const t = (s.age+delay)/s.duration;
    flight(s, delay);
    const dx = s.toX - s.fromX, dz = s.toZ - s.fromZ;
    const dy = s.toY - s.fromY + 4 * s.arc * (1 - 2 * (s.age + delay) / s.duration);
    const bend = 4*s.bend*(1-2*t)/(Math.hypot(dx,dz)||1);
    const v = dy * Math.cos(pitch) - (dz+dx*bend) * Math.sin(pitch);
    const angle = Math.atan2(v, dx-dz*bend);
    if (s.gun === 'flame' || s.gun === 'napalm') {
      const width = s.gun === 'flame' ? s.splash*t : .32;
      for (let i=0; i<(s.gun === 'flame' ? 6 : 2); i++) {
        const k = (Math.random()-.5)*width*1.8/(Math.hypot(dx,dz)||1);
        this.emit(FIRE,s.x-dz*k,s.y,s.z+dx*k,.56+t,.83,.31+t*.29,
          i%2 ? 0xff6d14 : 0xffd147,.98,.61,dx*.37,.87,dz*.37);
      }
      this.sprites.draw(HALO,s.x,s.y,s.z,2.24+width,2.24+width,0,0xff6d10,.89,1);
      return;
    }
    const projectedSpeed = s.mode === 'guided' ? s.speed : Math.hypot(dx,v) / s.duration;
    const length = Math.min(2.85, projectedSpeed * (bullet ? .044 : .065));
    const color = blue ? 0x69e2ff : s.gun === 'sniper' ? 0xfff5d7 : s.source.faction === 'kc' ? 0xff9c51 : 0xffdb75;
    if (s.gun === 'sniper' || s.source.kind === 'zeus') {
      const projection = dy*Math.cos(pitch)-dz*Math.sin(pitch);
      const dist = Math.hypot(dx,projection)*t;
      const offset = s.gun === 'sniper' ? 0 : .25;
      for (let j=0;j<(offset ? 2 : 1);j++) {
        const lateral = j ? -offset : offset;
        this.sprites.draw(BEAM,(s.x+s.fromX)*.5-lateral*Math.sin(angle),(s.y+s.fromY)*.5,
          (s.z+s.fromZ)*.5-lateral*Math.cos(angle),dist,blue ? .16 : .073,angle,color,.97,1);
      }
    }
    if (rocket || s.gun === 'howitzer') {
      const ux = Math.cos(angle), uy = Math.sin(angle);
      // The body sits ahead of the exhaust. Project its offset onto the
      // camera plane so a descending round turns with its trajectory.
      this.sprites.draw(BEAM, s.x + .3 * ux, s.y + .3 * uy * Math.cos(pitch), s.z - .3 * uy * Math.sin(pitch),
        .83, .36, angle, 0x252528, 1);
      if (rocket) this.sprites.draw(HALO, s.x, s.y, s.z, 2, 1.1, angle, blue ? 0x7aeaff : 0xff7924, .93, 1);
      if (rocket) this.sprites.draw(BEAM,s.x-.34*ux,s.y-.34*uy*Math.cos(pitch),s.z+.34*uy*Math.sin(pitch),
        1.26,.38,angle,blue ? 0x99fbff : 0xffd986,1,1);
    }
    this.sprites.draw(BEAM, s.x, s.y, s.z, length, bullet ? .115 : .205, angle, color, 1, .89);
    this.sprites.draw(HALO, s.x, s.y, s.z, .9, .9, angle, color, .9, 1);
    this.sprites.draw(SPARK, s.x, s.y, s.z, bullet ? .2 : .41, .14, angle, 0xfff6cf, 1, .6);
    if (bullet || dt <= 0) return;
    // Sample the curve between frames. Smoke stays in world space after impact.
    const n = Math.min(5, Math.ceil(dt * (s.gun === 'salvo' ? 29 : rocket ? 68 : 40)));
    for (let i = 0; i < n; i++) {
      flight(s, delay - dt * i / n);
      if (blue) {
        this.emit(HALO,s.x,s.y,s.z,.81,.51,.41,0x359dff,.87,1);
        this.emit(SPARK,s.x,s.y,s.z,.18,0,.27,0xa8edff,.76,1,.18,.12);
        continue;
      }
      if (rocket && s.gun !== 'salvo' && i===0) this.emit(SPARK,s.x,s.y,s.z,.16,0,.49,0xff9023,.93,.86,.5,1,-.4,5);
      this.emit(CLOUD, s.x, s.y, s.z, rocket ? .45 : .22, rocket ? .95 : .42, rocket ? .9 : .42,
        rocket ? 0xe6e1d7 : 0xb19a86, rocket ? .55 : .39, 0, .34, .34);
    }
  }

  update(b: Battle, dt: number, delay: number, pitch: number,
    inView: (x: number, z: number) => boolean, sound: (e: Impact) => void) {
    this.shake *= Math.exp(-11 * dt);
    for (const e of b.effects) if (inView(e.x, e.z)) {
      this.trigger(e);
      if (e.type !== 'shield' && e.type !== 'flare' && e.type !== 'jump') sound(e);
    }
    b.effects.length = 0;
    this.domes.reset(b.time);
    for (const a of b.actors) {
      if (a.cast) this.charging(a,b.time+delay,dt,pitch,inView);
      if (!visible(a)) continue;
      if (a.kind === 'atlas') {
        const radius = a.spec.detect, span = radius*2.44;
        this.domes.place(a.x,a.z,radius);
        this.sprites.draw(WAVE,a.x,.27,a.z,span,span*Math.sin(pitch),0,0x67dcff,.54,1);
      }
      if (!inView(a.x,a.z)) continue;
      const now = b.time + delay;
      if (a.flameEnd > now) {
        const dx = Math.sin(a.aim), dz = Math.cos(a.aim);
        const fade = Math.min(1,(a.flameEnd-now)*7);
        for (let i=0;i<16;i++) {
          const t = (i+(now*8)%1)/16, d = 1.05+t*(world(5)-1.05);
          const r = .72+2.3*t, sway = Math.sin(now*19+i*2.7)*.36*t;
          const x = a.x+dx*d+dz*sway, z = a.z+dz*d-dx*sway;
          const y = 1.22+t*(.29*Math.cos(i*5-now*13)-.54);
          this.sprites.draw(FIRE,x,y,z,r,r,i+now*3,t<.25 ? 0xffef9b : i%2 ? 0xff7214 : 0xffac25,fade*.93,.57);
          if (i%3 === 0) this.sprites.draw(HALO,x,y,z,r*2,r*2,0,0xff6610,fade*.58,.85);
        }
      }
      if (a.kind === 'artemis' && a.locked>0 && a.locked<.5 && a.target && visible(a.target)) {
        const width=2.9-a.locked*3;
        this.sprites.draw(WAVE,a.target.x,elevation(a.target)+.31,a.target.z,width,width,0,0xff654b,.91,1);
      }
    }
    if (b.time - this.last >= .09) {
      this.last = b.time;
      for (const a of b.actors) {
        if (!visible(a) || !inView(a.x, a.z)) continue;
        const { x, z, radius: r } = a;
        if (a.burnUntil > b.time) {
          this.emit(FIRE,x+(Math.random()-.5)*r,.72,z,.92+r*.39,.26,.65,0xff701c,.95,.69,.21,1.86,.18);
          this.emit(CLOUD,x,1.01,z,.74,1.34,1.3,0x423734,.64,0,.48,1.9,.26);
        }
        if (a.spec.group===4 && a.moving && this.count < MAX*.8) {
          const dx = Math.sin(a.yaw), dz = Math.cos(a.yaw);
          for (const sign of [-1,1]) {
            const u=x-dx*1.34+dz*sign*.31, v=z-dz*1.34-dx*sign*.31;
            this.emit(HALO,u,elevation(a)+.62,v,1.21,.21,.26,a.kind==='hawk' ? 0xff8231 : 0x75deff,1,1,-dx*2,0,-dz*2);
            this.emit(CLOUD,u,elevation(a)+.58,v,.36,.91,1.08,0xf4faff,.38,0,-dx*.93,.01,-dz*.93);
          }
        }
        if (a.spec.group === 3 && this.count < MAX * .75) {
          const a1 = b.time * 11 + a.id;
          const dx = Math.cos(a1), dz = Math.sin(a1);
          this.emit(CLOUD, x + dx, .35, z + dz, 1.98, 1.94, .77, 0xe4ca98, .33, 0, dx * 3.1, .33, dz * 3.1);
        }
        if (a.moving && !a.spec.air && r > .6 && this.count < MAX * .8) {
          const dx = Math.sin(a.yaw), dz = Math.cos(a.yaw);
          this.emit(CLOUD, x - dx * r, .36, z - dz * r, r, r * 1.8, .91, 0xd5ae7d, .53, 0, -dx * .8, .37, -dz * .8);
          for (const t of [-.74, .74]) {
            const p = this.emit(TRACK, x + t * r * dz, .211, z - t * r * dx, r * .38, 0, 4.3, 0x4a3121, .23);
            p.spin = -a.yaw; p.turn = 0;
          }
        }
        if (a.build > 0) {
          this.sparks(x + (Math.random() - .5) * r, a.spec.height * (1 - a.build / a.buildTime), z + r * .76, 2, 1.7);
        } else if (a.hp < a.spec.hp * .49 && r > .6) {
          const y = elevation(a) + a.spec.height * .87;
          this.emit(CLOUD, x, y, z, .67 * r, 1.75 * r, 2.4, 0x302e2d, .72, 0, .83, 1.79, .21);
          if (a.hp < a.spec.hp * .3) {
            this.emit(FIRE, x, y, z, r * (1 + Math.random() * .6), .17, .59, 0xff8c1c, .92, .58, .39, 2.14);
            this.emit(HALO, x, y + .1, z, r * 2.8, 0, .22, 0xff6b21, .55, 1);
          }
        }
      }
    }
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
      if (!inView(p.x, p.z)) continue;
      const r = p.size + p.growth * t;
      const opacity = p.opacity * (p.shape === CRATER && !p.glow ? 1 - t ** 3 : 1 - t);
      if (p.shape === SPARK) {
        const v = p.vy * Math.cos(pitch) - p.vz * Math.sin(pitch);
        this.sprites.draw(p.shape, p.x, p.y, p.z, r + Math.hypot(p.vx, v) * .042, r, Math.atan2(v, p.vx), p.color, opacity, p.glow);
      } else this.sprites.draw(p.shape, p.x, p.y, p.z, r, p.shape === TRACK ? .58 : r, p.spin, p.color, opacity, p.glow);
    }
    for (const s of b.shots) {
      if (!s.visible || s.age + delay < 0) continue;
      flight(s, delay);
      if (inView(s.x, s.z)) this.projectile(s, dt, delay, pitch);
    }
    this.sprites.flush();
  }
}
