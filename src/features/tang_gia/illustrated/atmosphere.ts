// Weather and lighting. Every intensity eases towards its target, so a change of
// weather or daylight fades over a few seconds instead of switching at once.
import type { MapCamera } from './camera';
import { Brush, paper, TAU, clamp, type XY } from './brush';
import { W, H, lamps, lights } from './plan';
import type { FarmMobileSnapshot } from '../mobile/mobileTypes';

export type Sky = { rain: number; snow: number; sun: number; cloud: number; night: number; wet: number; wind: number };

const puddles: [number, number, number, number][] = [
  [255, 297, 34, 9], [468, 291, 22, 6], [551, 420, 14, 22], [549, 650, 15, 26],
  [690, 296, 40, 9], [905, 290, 28, 8], [1085, 297, 36, 8], [552, 790, 13, 18],
];
const hash = (i: number, k = 0) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

export function createAtmosphere(initial: FarmMobileSnapshot) {
  const night0 = initial.phase === 'night' ? 1 : 0;
  const rain0 = initial.weather === 'rain' ? 1 : 0;
  const sky: Sky = {
    rain: initial.season === 'winter' ? 0 : rain0,
    snow: initial.season === 'winter' ? 1 : 0,
    sun: initial.weather === 'sunny' && !night0 ? 1 : 0,
    cloud: rain0 || initial.weather === 'cool' ? 1 : 0,
    night: night0,
    wet: rain0,
    wind: 0,
  };
  // A third of the CSS size is enough for soft light and costs very little to fill.
  const light = paper(1, 1);
  const lightCanvas = light.c.canvas;
  let blob: Brush | undefined;
  let lit = false;

  function update(s: FarmMobileSnapshot, t: number, dt: number) {
    const winter = s.season === 'winter';
    const rain = s.weather === 'rain';
    const night = s.phase === 'night';
    const ease = (from: number, to: number, seconds: number) => from + (to - from) * (1 - Math.exp(-dt / seconds));
    sky.rain = ease(sky.rain, rain && !winter ? 1 : 0, 2.5);
    sky.snow = ease(sky.snow, winter ? 1 : 0, 3);
    sky.sun = ease(sky.sun, s.weather === 'sunny' && !night ? 1 : 0, 2.5);
    sky.cloud = ease(sky.cloud, rain || s.weather === 'cool' ? 1 : 0, 3);
    sky.night = ease(sky.night, night ? 1 : 0, 1.8);
    // Ground dries much more slowly than it gets wet.
    sky.wet = ease(sky.wet, rain && !winter ? 1 : 0, rain ? 5 : 45);
    const base = rain ? 0.75 : s.weather === 'cool' ? 0.6 : s.weather === 'sunny' ? 0.2 : 0.3;
    const gust = Math.sin(t * 0.53) * 0.5 + Math.sin(t * 1.37 + 2) * 0.3 + Math.sin(t * 0.17) * 0.2;
    sky.wind = ease(sky.wind, base * (1 + gust * 0.8), 0.4);
    return sky;
  }

  function cloudSprite() {
    if (blob) return blob.c.canvas;
    blob = paper(256, 128);
    blob.halo(128, 64, 120, ['#1d324aff', '#1d324a99', '#1d324a00'], 0.52);
    return blob.c.canvas;
  }

  // Drawn before the actors: wet ground belongs under their feet.
  function ground(b: Brush, camera: MapCamera) {
    if (sky.wet < 0.04 || sky.snow > 0.5) return;
    const c = b.c;
    c.save();
    const wet = clamp(sky.wet, 0, 1);
    for (const [x, y, rx, ry] of puddles) {
      if (!camera.intersects(x, y, rx, ry)) continue;
      const size = 0.6 + wet * 0.4;
      // A thin film of water: the soil shows through, with one streak of sky on it.
      c.globalAlpha = wet * 0.34;
      b.oval(x, y, rx * size, ry * size, '#4f7f9e');
      c.globalAlpha = wet * 0.6;
      b.line(x - rx * size * 0.45, y - ry * size * 0.25, x + rx * size * 0.1, y - ry * size * 0.4, '#e8f7ff', 1.4);
    }
    c.restore();
  }

  function air(b: Brush, s: FarmMobileSnapshot, t: number, fx: number, motion: boolean, camera: MapCamera) {
    const c = b.c;
    const { width, height } = camera;
    const density = clamp((width * height) / 220000, 0.7, 2.5) * fx;

    if (motion && sky.cloud + sky.sun > 0.05) {
      // Cloud shadows drift across the ground in map space.
      const sprite = cloudSprite();
      c.save();
      c.globalAlpha = (0.2 * sky.cloud + 0.09 * sky.sun) * (1 - sky.night * 0.7);
      for (let i = 0; i < 3; i++) {
        const x = ((i * 590 + t * (14 + i * 3)) % (W + 700)) - 350;
        const y = 150 + i * 260 + Math.sin(t * 0.05 + i) * 40;
        if (camera.intersects(x, y, 260, 130)) c.drawImage(sprite, x - 260, y - 130, 520, 260);
      }
      c.restore();
    }

    if (motion && sky.rain > 0.02) {
      // Splashes land somewhere new on every cycle.
      for (let j = 0; j < 90 * fx; j++) {
        const beat = t * 2.1 + hash(j);
        const n = Math.floor(beat), k = beat - n;
        const x = camera.left + hash(j, n) * (camera.right - camera.left);
        const y = camera.top + hash(j + 41, n) * (camera.bottom - camera.top);
        c.globalAlpha = (1 - k) * 0.6 * sky.rain;
        b.oval(x, y, 1 + k * 7, 0.5 + k * 3, null, '#e6fcff', 1);
      }
      c.globalAlpha = 1;
    }

    // Everything below is drawn in screen space, so zooming never thickens it.
    c.save();
    c.setTransform(c.canvas.width / width, 0, 0, c.canvas.height / height, 0, 0);
    if (motion && sky.rain > 0.02) {
      const slant = 0.12 + sky.wind * 0.32;
      // Far, middle and near layers: longer, faster and brighter towards the viewer.
      for (const [count, length, speed, line, alpha] of [
        [85, 9, 430, 0.9, 0.42],
        [55, 16, 620, 1.3, 0.6],
        [26, 27, 860, 2, 0.72],
      ]) {
        c.beginPath();
        for (let i = 0; i < count * density * sky.rain; i++) {
          const y = ((hash(i, length) * (height + 60) + t * speed * (0.85 + hash(i, 3) * 0.3)) % (height + 60)) - 30;
          const span = width + height * 0.5;
          const x = ((hash(i, speed) * span + y * slant) % span) - height * 0.25;
          c.moveTo(x, y);
          c.lineTo(x + length * slant, y + length);
        }
        c.strokeStyle = 'rgba(214,238,255,' + alpha * sky.rain + ')';
        c.lineWidth = line;
        c.stroke();
      }
    }
    if (motion && sky.snow > 0.02) {
      for (const [count, radius, speed, alpha] of [
        [70, 1.1, 20, 0.55],
        [40, 1.9, 34, 0.75],
        [16, 3.1, 52, 0.85],
      ]) {
        c.beginPath();
        for (let i = 0; i < count * density * sky.snow; i++) {
          const y = ((hash(i, speed) * (height + 30) + t * speed) % (height + 30)) - 15;
          const drift = t * speed * sky.wind * 0.6 + Math.sin(t * (0.6 + hash(i)) + i) * radius * 7;
          const x = (((hash(i, radius) * (width + 40) + drift) % (width + 40)) + width + 40) % (width + 40) - 20;
          c.moveTo(x + radius, y);
          c.arc(x, y, radius, 0, TAU);
        }
        c.fillStyle = 'rgba(255,255,255,' + alpha * sky.snow + ')';
        c.fill();
      }
    }
    if (sky.sun > 0.02) {
      // Soft slanted rays from the upper right, breathing very slowly.
      const glow = c.createLinearGradient(width, 0, width * 0.3, height * 0.75);
      glow.addColorStop(0, 'rgba(255,229,150,' + 0.3 * sky.sun + ')');
      glow.addColorStop(1, 'rgba(255,229,150,0)');
      c.fillStyle = glow;
      for (let i = 0; i < 3; i++) {
        const x = width * (1.05 - i * 0.3) + (motion ? Math.sin(t * 0.23 + i * 2) * 18 : 0);
        c.beginPath();
        c.moveTo(x, -20);
        c.lineTo(x + 46 + i * 14, -20);
        c.lineTo(x - height * 0.45, height * 0.85);
        c.lineTo(x - height * 0.45 - 90, height * 0.85);
        c.fill();
      }
    }
    c.restore();

    if (!motion || sky.rain > 0.4 || sky.snow > 0.4) return;
    if (sky.night > 0.3) return;
    // Petals and leaves ride the same wind that bends the crops.
    if (s.season === 'spring' || s.season === 'autumn') {
      for (let i = 0; i < 44 * fx; i++) {
        const x = (i * 61 + t * (26 + (i % 5) * 7) + 24 * Math.sin(t * 1.3 + i)) % W;
        const y = (i * 138 + t * (17 + (i % 7) * 3) + 9 * Math.cos(t * 2 + i)) % H;
        if (!camera.intersects(x, y, 9)) continue;
        const flip = 0.35 + Math.abs(Math.sin(t * 2.2 + i)) * 0.65;
        b.oval(x, y, 3.6, 2 * flip, s.season === 'spring' ? '#ffd8d8' : '#eb782a', undefined, 1, i + t * (1 + sky.wind));
      }
    }
  }

  // Fireflies and lamp bulbs are light sources, drawn on the actor canvas and
  // left uncovered by the matching holes in the light map.
  function glow(b: Brush, s: FarmMobileSnapshot, t: number, fx: number, motion: boolean, camera: MapCamera) {
    if (sky.night < 0.02) return;
    const c = b.c;
    c.save();
    c.globalAlpha = clamp(sky.night, 0, 1);
    c.globalCompositeOperation = 'screen';
    for (const [x, y] of lights) {
      if (!camera.intersects(x, y, 60)) continue;
      b.halo(x, y, 44, ['#ffbb5dc0', '#ff994f40', '#ff9a3300']);
      b.box(x - 5, y - 5, 10, 11, 2, '#ffd46d');
    }
    for (const [x, y] of lamps) {
      if (!camera.intersects(x, y - 22, 110)) continue;
      const flicker = motion ? Math.sin(t * 7 + x) * 1.2 + Math.sin(t * 13 + y) * 0.8 : 0;
      b.halo(x, y - 8, 88 + flicker * 2, ['#ffbd5070', '#fca63338', '#ffcc5500'], 0.6);
      b.halo(x, y - 58, 40 + flicker, ['#ffeb7fc3', '#ffbe4b5a', '#ffbb3300']);
      b.box(x - 7, y - 66, 14, 17, 3, '#ffe69c');
    }
    if (motion && s.season !== 'winter' && sky.rain < 0.3) {
      for (let i = 0; i < 34 * fx; i++) {
        const x = ((i * 183) % W) + Math.sin(t * 0.7 + i) * 22 + Math.sin(t * 1.9 + i * 3) * 6;
        const y = 232 + ((i * 59) % 574) + 16 * Math.cos(t * 0.6 + i);
        if (!camera.intersects(x, y, 12)) continue;
        const pulse = Math.max(0, Math.sin(t * 1.6 + i * 2.1));
        b.halo(x, y, 4 + 7 * pulse, ['#fffba7', '#faff7200']);
      }
    }
    c.restore();
  }

  function shade(camera: MapCamera) {
    const dark = Math.max(sky.night, sky.rain, sky.cloud * 0.4);
    if (dark < 0.01) {
      if (lit) lightCanvas.style.display = 'none';
      lit = false;
      return;
    }
    if (!lit) lightCanvas.style.display = 'block';
    lit = true;
    const w = Math.max(1, Math.round(camera.width / 3)), h = Math.max(1, Math.round(camera.height / 3));
    if (lightCanvas.width !== w) lightCanvas.width = w;
    if (lightCanvas.height !== h) lightCanvas.height = h;
    const c = light.c;
    c.globalCompositeOperation = 'source-over';
    c.clearRect(0, 0, w, h);
    const wash = (top: string, bottom: string, alpha: number) => {
      if (alpha < 0.005) return;
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, top);
      g.addColorStop(1, bottom);
      c.globalAlpha = alpha;
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      c.globalAlpha = 1;
    };
    wash('#3f5670', '#52708a', Math.max(sky.rain * 0.3, sky.cloud * 0.1));
    wash('#0a1438', '#1b2c55', sky.night * (0.68 - sky.rain * 0.1));
    if (sky.night < 0.02) return;
    // Cut real pools of light out of the darkness.
    c.globalCompositeOperation = 'destination-out';
    const hole = (p: XY, radius: number, strength: number, ratio: number) => {
      const q = camera.screen(p);
      const r = (radius * camera.scale) / 3;
      const x = q.x / 3, y = q.y / 3;
      if (x + r < 0 || x - r > w || y + r < 0 || y - r > h) return;
      c.save();
      c.translate(x, y);
      c.scale(1, ratio);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, 'rgba(0,0,0,' + strength + ')');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g;
      c.fillRect(-r, -r, r * 2, r * 2);
      c.restore();
    };
    for (const [x, y] of lamps) hole({ x, y: y - 24 }, 150, 0.92, 0.85);
    for (const [x, y] of lights) hole({ x, y: y + 6 }, 82, 0.8, 1);
  }

  return {
    canvas: lightCanvas,
    sky,
    update,
    ground,
    air,
    glow,
    shade,
    dispose() {
      lightCanvas.width = 0;
      lightCanvas.remove();
      if (blob) blob.c.canvas.width = 0;
      blob = undefined;
    },
  };
}
