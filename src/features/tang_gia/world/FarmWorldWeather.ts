import { Container, Graphics, GraphicsContext } from 'pixi.js';
import type { FarmWorldCamera } from './FarmWorldCamera';
import type { SeasonType } from '../farmTypes';

const SEASON_PARTICLE_COLORS: Record<SeasonType, readonly number[]> = {
  spring: [0xfdb5c8, 0xffd7e5, 0xfbcfe8],
  summer: [0xd9f99d, 0xfef08a, 0xbef264],
  autumn: [0xf59e0b, 0xea580c, 0xfbbf24],
  winter: [0xe0f2fe, 0xffffff, 0xbae6fd],
};

const TILE = 720;
const wrap = (n: number) => n - Math.floor(n / TILE) * TILE;

// The scene owns the transform. The camera only decides which copies of the
// repeating particle field are visible, never the path or phase of a flake.
class ParticleField {
  private pool: Graphics[] = [];
  private used = 0;
  constructor(private parent: Container, private shape: GraphicsContext) {}

  draw(camera: FarmWorldCamera, count: number, emit: (i: number, particle: Graphics) => void) {
    const dx = camera.width / (2 * camera.zoom) + 80;
    const dy = camera.height / (2 * camera.zoom) + 80;
    const left = camera.x - dx, top = camera.y - dy;
    let index = 0;
    for (let i = 0; i < count; i++) {
      const source = this.particle(index);
      emit(i, source);
      const x0 = left + wrap(source.x - left);
      const y0 = top + wrap(source.y - top);
      for (let y = y0; y < camera.y + dy; y += TILE) {
        for (let x = x0; x < camera.x + dx; x += TILE) {
          const item = this.particle(index++);
          if (item !== source) {
            item.scale.copyFrom(source.scale);
            item.rotation = source.rotation;
            item.tint = source.tint;
            item.alpha = source.alpha;
          }
          item.position.set(x, y);
          item.visible = true;
        }
      }
    }
    for (let i = index; i < this.used; i++) this.pool[i].visible = false;
    if (this.pool[index]) this.pool[index].visible = false;
    this.used = index;
  }

  private particle(index: number) {
    return this.pool[index] ??= this.parent.addChild(new Graphics(this.shape));
  }

  destroy() { this.shape.destroy(); }
}

export function farmGust(t: number) {
  return 0.5 + 0.34 * Math.sin(t * 0.84) + 0.16 * Math.sin(t * 1.76);
}

export class FarmWorldWeather {
  readonly root = new Container();
  readonly field = new Container();
  private rain = new ParticleField(this.field, new GraphicsContext()
    .moveTo(0, 0).lineTo(0, 18).stroke({ color: 0xdaf3ff, alpha: 0.73, width: 1.4 }));
  private ripples = new ParticleField(this.field, new GraphicsContext()
    .ellipse(0, 0, 8, 3).stroke({ color: 0xd9f6ff, width: 1.2 })
    .moveTo(-3, -3).lineTo(-5, -6).moveTo(2, -2).lineTo(4, -5)
    .stroke({ color: 0xe5f9ff, width: 1.2 }));
  private snow = new ParticleField(this.field, new GraphicsContext()
    .circle(0, 0, 4.2).fill({ color: 0xb9e4ff, alpha: 0.19 })
    .circle(0, 0, 2.15).fill(0xffffff));
  private seasonal = new ParticleField(this.field, new GraphicsContext()
    .poly([0, -4.2, 3.6, 0, 0, 4.2, -3.6, 0]).fill(0xffffff));
  private breeze = new ParticleField(this.field, new GraphicsContext()
    .moveTo(0, 0).bezierCurveTo(22, -12, 72, 14, 67, -3)
    .bezierCurveTo(65, -12, 53, -4, 61, 0)
    .moveTo(9, 5).quadraticCurveTo(20, 1, 40, 7)
    .stroke({ color: 0xf0ffdc, width: 1.6 }));
  private flash = this.root.addChild(new Graphics().rect(0, 0, 1, 1).fill(0xd5eaff));
  private lightning = this.root.addChild(new Graphics()
    .poly([0, 0, -24, 57, -10, 53, -47, 119, -24, 109, -61, 181, -10, 100, -32, 107, 3, 43, -13, 48, 6, 0])
    .fill(0xe5f6ff)
    .moveTo(-23, 82).lineTo(-52, 97).lineTo(-51, 111).lineTo(-72, 124)
    .stroke({ color: 0xbce2ff, width: 1.4 }));
  private clouds = Array.from({ length: 4 }, () =>
    this.root.addChild(
      new Graphics()
        .poly([-140, 8, -95, -18, -25, -28, 35, -14, 85, -32, 145, -12, 165, 12, 70, 22, -65, 20])
        .fill({ color: 0xf1f8fc, alpha: 0.12 })
        .poly([-140, 8, -65, 20, 70, 22, 165, 12, 95, 28, -80, 26])
        .fill({ color: 0xcbd5e1, alpha: 0.09 })
    )
  );
  private sunbeams = Array.from({ length: 3 }, (_, i) =>
    this.root.addChild(
      new Graphics()
        .poly([0, 0, 120 + i * 30, 0, -90, 560, -250 - i * 25, 560])
        .fill({ color: 0xffe49e, alpha: 0.05 })
    )
  );
  private sun = this.root.addChild(
    new Graphics()
      .poly([0, -68, 48, -48, 68, 0, 48, 48, 0, 68, -48, 48, -68, 0, -48, -48])
      .fill({ color: 0xffe2a1, alpha: 0.06 })
      .poly([0, -40, 28, -28, 40, 0, 28, 28, 0, 40, -28, 28, -40, 0, -28, -28])
      .fill({ color: 0xffe2a1, alpha: 0.12 })
      .poly([0, -22, 16, -16, 22, 0, 16, 16, 0, 22, -16, 16, -22, 0, -16, -16])
      .fill({ color: 0xffec99, alpha: 0.72 })
  );
  private moon = this.root.addChild(
    new Graphics()
      .poly([0, -30, 21, -21, 30, 0, 21, 21, 0, 30, -21, 21, -30, 0, -21, -21])
      .fill({ color: 0xd6e7ff, alpha: 0.08 })
      .poly([-4, -18, 12, -12, 8, -2, 2, 8, 12, 14, -4, 18, -16, 8, -16, -8])
      .fill({ color: 0xe2f0ff, alpha: 0.85 })
  );
  private stars = Array.from({ length: 22 }, (_, i) =>
    this.root.addChild(
      new Graphics()
        .poly(
          i % 4 === 0
            ? [0, -3.2, 1.2, -1.2, 3.2, 0, 1.2, 1.2, 0, 3.2, -1.2, 1.2, -3.2, 0, -1.2, -1.2]
            : [0, -1.8, 1.8, 0, 0, 1.8, -1.8, 0]
        )
        .fill(0xe2f0ff)
    )
  );
  constructor() {
    this.root.eventMode = this.field.eventMode = 'none';
  }

  update(
    now: number,
    width: number,
    height: number,
    weather: string,
    night: boolean,
    reduced: boolean,
    low: boolean,
    season: SeasonType,
    camera: FarmWorldCamera
  ) {
    const t = reduced ? 0 : now / 1000;

    this.sun.visible = !night && weather === 'sunny';
    this.sun.position.set(width * 0.8, 55);
    this.sun.scale.set(1 + Math.sin(t * 0.5) * 0.04);

    this.sunbeams.forEach((beam, i) => {
      beam.visible = !night && weather === 'sunny' && !low;
      if (beam.visible) {
        beam.position.set(width * (0.58 + i * 0.14), 0);
        beam.alpha = 0.6 + Math.sin(t * 0.7 + i * 1.4) * 0.25;
      }
    });

    this.moon.visible = night && weather !== 'rain';
    this.moon.position.set(width * 0.8, 50);

    const raining = weather === 'rain';
    const gust = farmGust(t);
    const wind = weather === 'cool' || raining;
    const density = (low ? 0.5 : 1) * Math.min(1, camera.zoom * 1.25);
    const count = (n: number) => reduced ? 0 : Math.round(n * density);

    this.rain.draw(camera, raining ? count(126) : 0, (i, drop) => {
      const depth = (i % 5) / 4;
      const speed = 360 + depth * 200;
      drop.position.set(i * 137 - speed * t * 0.24 + 20 * Math.sin(t + i * 0.05), i * 89 + t * speed);
      drop.rotation = 0.24 - Math.cos(t + i * 0.05) * 0.05;
      drop.scale.set(0.64 + depth * 0.48, 0.58 + depth * 0.7);
      drop.alpha = 0.38 + depth * 0.43;
    });
    this.ripples.draw(camera, raining && !low ? count(24) : 0, (i, ripple) => {
      const phase = t * 1.46 + i * 0.377;
      const life = phase % 1;
      ripple.position.set(i * 193 + Math.floor(phase) * 77, i * 127 + Math.floor(phase) * 93);
      ripple.scale.set(0.18 + life * 1.03);
      ripple.alpha = (1 - life) * 0.66;
    });

    // A short, low-contrast, single lightning pulse, never a strobe.
    const strike = t % 17;
    this.flash.visible = this.lightning.visible = raining && !reduced && !low && strike < 0.48;
    if (this.flash.visible) {
      const pulse = Math.sin(Math.min(1, strike / 0.065) * Math.PI / 2) * (1 - strike / 0.48) ** 2;
      this.flash.scale.set(width, height);
      this.flash.alpha = pulse * 0.15;
      this.lightning.position.set(width * (0.22 + (Math.floor(t / 17) * 0.381 % 0.6)), 0);
      this.lightning.alpha = pulse * 0.76;
    }

    this.clouds.forEach((cloud, i) => {
      cloud.visible = weather === 'cool' || weather === 'rain';
      cloud.alpha = night ? 0.65 : 1;
      cloud.position.set(
        (i * width / 3 + t * (weather === 'cool' ? 10 : 5)) % (width + 400) - 200,
        height * (0.18 + i * 0.2)
      );
    });

    this.stars.forEach((star, i) => {
      star.visible = night && weather !== 'rain';
      if (star.visible) {
        star.position.set((i * 167 + 21) % width, 20 + (i * 41) % Math.max(40, height * 0.4));
        star.alpha = 0.28 + (Math.sin(t * 0.9 + i * 1.3) + 1) * 0.32;
      }
    });

    this.breeze.draw(camera, wind || weather === 'calm' ? count(wind ? 9 : 4) : 0, (i, streak) => {
      const direction = raining ? -1 : 1;
      streak.position.set(i * 143 + direction * (t * (wind ? 86 : 32) + 18 * Math.sin(t)), i * 83 + Math.sin(t + i) * 9);
      streak.scale.set(direction * (0.65 + gust * 0.6), 0.84);
      streak.alpha = (0.24 + 0.18 * Math.sin(t * 2 + i)) * (wind ? 1 : 0.5);
    });

    this.snow.draw(camera, season === 'winter' && !raining ? count(78) : 0, (i, flake) => {
      const depth = (i % 7) / 6;
      const drift = t * (wind ? 30 : 10) + Math.sin(t * 0.71 + i * 1.6) * 22;
      flake.position.set(i * 131 + drift, i * 97 + t * (20 + 24 * depth));
      flake.scale.set(0.5 + depth * 0.7);
      flake.alpha = 0.46 + depth * 0.41;
    });

    const palette = SEASON_PARTICLE_COLORS[season];
    const fireflies = season === 'summer' && night;
    this.seasonal.draw(camera, raining || season === 'winter' ? 0 : count(season === 'summer' && !night ? 12 : 38), (i, particle) => {
      particle.tint = palette[i % palette.length];
      if (fireflies) {
        particle.position.set(i * 179 + Math.sin(t * 0.75 + i * 1.9) * 26, i * 113 + Math.cos(t * 0.95 + i * 1.3) * 18);
        particle.rotation = 0;
        particle.scale.set(0.65 + (Math.sin(t * 2.4 + i) + 1) * 0.22);
        particle.alpha = 0.25 + (Math.sin(t * 2.2 + i * 0.8) + 1) * 0.36;
        return;
      }
      const fallSpeed = season === 'autumn' ? 28 : season === 'spring' ? 22 : 12;
      particle.position.set(i * 151 + t * (wind ? 42 : 18) + Math.sin(t * 1.1 + i * 0.9) * 22, i * 89 + t * fallSpeed);
      particle.rotation = t * 1.4 + i;
      particle.scale.set(season === 'autumn' ? 1.05 : 0.85);
      particle.alpha = season === 'summer' ? 0.22 : night ? 0.45 : 0.78;
    });
  }

  destroy() {
    this.root.destroy({ children: true });
    this.field.destroy({ children: true });
    for (const layer of [this.rain, this.ripples, this.breeze, this.snow, this.seasonal]) layer.destroy();
  }
}
