import * as T from 'three';
import { altitude, type Gun } from './arsenal';
import { flight, visible, type Battle, type Impact, type Shot } from './battle';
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
const hot = (g: Gun | undefined) => g === 'burst' || g === 'flak';

export class Effects {
  private sprites: Sprites;
  private pool = Array.from({ length: MAX }, fresh);
  private count = 0;
  private recycle = 0;
  private last = -1;
  shake = 0;
  constructor(scene: T.Scene) { this.sprites = new Sprites(scene); }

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

  private blast(x: number, y: number, z: number, size: number, ruin: boolean) {
    const rand = Math.random;
    this.emit(HALO, x, y + .35, z, size * 5, size * 3, .38, 0xff8329, 1, 1);
    this.emit(FIRE, x, y + .5, z, size * 1.55, size * 1.3, .22, 0xfff9cf, 1, .88);
    if (y < 3.2) {
      this.emit(WAVE, x, .25, z, size * .9, size * 4.2, .52, 0xffdd92, .73, .59);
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

  private trigger(e: Impact) {
    const { x, y, z, gun, type } = e;
    if (type === 'built') {
      this.emit(WAVE, x, .29, z, e.size * 2.7, 3, .8, 0x56faff, .9, .6);
    } else if (type === 'ruin') {
      this.blast(x, y, z, .54 + e.size * 1.05, true);
    } else if (type === 'shot') {
      const r = hot(gun) ? .62 : 1.44;
      this.emit(HALO, x, y, z, r * 2.5, 0, .16, 0xffa139, 1, 1);
      this.emit(FIRE, x, y, z, r, .3, .13, 0xffefbb, 1, .7);
      this.emit(CLOUD, x, y, z, r * .58, r * 1.24, .66, 0xc0ad96, .54, 0, .48, .69);
      if (gun === 'cannon' || gun === 'howitzer') {
        this.emit(CRATER, x, .25, z, 5.3, 1.7, .17, 0xffb24a, .8, 1);
        for (let i = 0; i < 5; i++) {
          this.emit(CLOUD, x, .42, z, 1.15, .97, .75, 0xcfaa7e, .49, 0, Math.sin(i * 1.26) * 3, .43, Math.cos(i * 1.26) * 3);
        }
      }
    } else if (hot(gun)) {
      this.emit(HALO, x, y, z, 1.74, 0, .19, 0xffc561, .91, .85);
      this.emit(CLOUD, x, y, z, .52, .65, .47, 0x8d7464, .66, 0, .15, .9);
      this.sparks(x, y, z, 4, 3.7);
    } else this.blast(x, y, z, e.size * .48 + .48, false);
  }

  private projectile(s: Shot, dt: number, delay: number, pitch: number) {
    const rocket = s.gun === 'rocket', bullet = hot(s.gun);
    flight(s, delay);
    const dx = s.toX - s.fromX, dz = s.toZ - s.fromZ;
    const dy = s.toY - s.fromY + 4 * s.arc * (1 - 2 * (s.age + delay) / s.duration);
    const v = dy * Math.cos(pitch) - dz * Math.sin(pitch);
    const angle = Math.atan2(v, dx);
    const length = Math.min(2.85, Math.hypot(dx, v) / s.duration * (bullet ? .044 : .065));
    const color = s.side ? 0xff6c31 : 0xffdd76;
    if (rocket || s.gun === 'bomb') {
      const ux = Math.cos(angle), uy = Math.sin(angle);
      // The body sits ahead of the exhaust. Project its offset onto the
      // camera plane so a descending round turns with its trajectory.
      this.sprites.draw(BEAM, s.x + .3 * ux, s.y + .3 * uy * Math.cos(pitch), s.z - .3 * uy * Math.sin(pitch),
        .83, .36, angle, 0x252528, 1);
      if (rocket) this.sprites.draw(HALO, s.x, s.y, s.z, 2, 1.1, angle, 0xff7924, .93, 1);
    }
    this.sprites.draw(BEAM, s.x, s.y, s.z, length, bullet ? .115 : .205, angle, color, 1, .89);
    this.sprites.draw(HALO, s.x, s.y, s.z, .9, .9, angle, color, .9, 1);
    this.sprites.draw(SPARK, s.x, s.y, s.z, bullet ? .2 : .41, .14, angle, 0xfff6cf, 1, .6);
    if (bullet || dt <= 0) return;
    // Sample the curve between frames. Smoke stays in world space after impact.
    const n = Math.min(5, Math.ceil(dt * (rocket ? 68 : 40)));
    for (let i = 0; i < n; i++) {
      flight(s, delay - dt * i / n);
      this.emit(CLOUD, s.x, s.y, s.z, rocket ? .45 : .22, rocket ? .95 : .42, rocket ? .9 : .42,
        rocket ? 0xe6e1d7 : 0xb19a86, rocket ? .55 : .39, 0, .34, .34);
    }
  }

  update(b: Battle, dt: number, delay: number, pitch: number,
    inView: (x: number, z: number) => boolean, sound: (e: Impact) => void) {
    this.shake *= Math.exp(-11 * dt);
    for (const e of b.effects) if (inView(e.x, e.z)) { this.trigger(e); sound(e); }
    b.effects.length = 0;
    if (b.time - this.last >= .09) {
      this.last = b.time;
      for (const a of b.actors) {
        if (!visible(a) || !inView(a.x, a.z)) continue;
        const { x, z, radius: r } = a;
        if (a.kind === 'heli' && this.count < MAX * .75) {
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
          this.sparks(x + (Math.random() - .5) * r, a.spec.height * (1 - a.build / a.spec.seconds), z + r * .76, 2, 1.7);
        } else if (a.hp < a.spec.hp * .49 && r > .6) {
          const y = altitude(a.kind) + a.spec.height * .87;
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
      if (!s.visible) continue;
      flight(s, delay);
      if (inView(s.x, s.z)) this.projectile(s, dt, delay, pitch);
    }
    this.sprites.flush();
  }
}
