import type { MapCamera } from './camera';
import { farmHour } from '../farmClock';
import { Brush, cream, ink, glint, jade, red, gold, TAU, clamp } from './brush';
import { lamps, lights, W, H, pondCenter, trough, beds } from './plan';
import { harvest } from './produce';
import type { FarmMobileSnapshot } from '../mobile/mobileTypes';
import type { FarmVisualEvent } from '../pixi/farmPixiTypes';

export function toy(b: Brush, id: string, angle: number, t: number) {
  switch (id) {
    case 'ball':
    case 'yarn':
      b.at(
        0,
        0,
        () => {
          b.oval(0, 0, 8, 8, id === 'ball' ? red : '#c98cdd', ink, 1.6);
          b.path('M-7 -3 Q1 4 7 -3', null, cream, 2);
          if (id === 'yarn') b.path('M-6 4Q0 -1 3 -7M-5 -5Q4 -2 6 4 M-4 6Q4 0 7 3', null, '#8e55ae', 1.4);
          b.oval(-2, -5, 2, 1.3, glint);
        },
        1,
        1,
        angle,
      );
      break;
    case 'disc':
      b.oval(0, 0, 13, 5, red, ink, 1.8);
      b.oval(0, -1, 9, 3, gold);
      break;
    case 'carrot':
      harvest(b, 'carrot');
      break;
    case 'leaf':
      b.leaf(0, 0, 10, 15, 0.81, '#a7d843');
      break;
    case 'tunnel':
      b.box(-17, -22, 34, 23, 9, '#5eaca0', ink, 1.5);
      for (let x = -9; x < 11; x += 6) b.line(x, -21, x, -1, gold, 2);
      b.oval(14, -11, 6, 11, ink, cream, 2);
      break;
    case 'feed':
      b.box(-10, -7, 20, 9, 4, red, ink, 1.5);
      b.oval(0, -7, 10, 4, '#dda351', ink, 1.4);
      break;
    case 'rope':
      b.path('M-16 -3Q0 9 16 -3', null, ink, 5);
      b.path('M-16 -3Q0 9 16 -3', null, '#eba054', 3);
      for (const x of [-16, 16]) b.oval(x, -3, 4, 5, red, ink, 1.4);
      break;
    case 'wand':
      b.line(-10, 0, 10, -20, ink, 2);
      b.leaf(10, -20, 8, 11, Math.sin(t * 6), red);
      break;
    case 'heart':
      b.path('M0 7C-19 -5 -5 -15 0 -7C7 -16 18 -5 0 7Z', '#fb6274', glint, 1.6);
  }
}
// Keep the warm wash out of the map bitmap. Quantize to normal 8-bit opacity,
// so daytime (including very small positive tails of the curve) has no overlay.
export function twilightOpacity(now: number) {
  if (!Number.isFinite(now)) return 0;
  const hour = farmHour(now);
  const strength = Math.exp(-Math.pow((hour - 17.6) / 0.93, 2)) + Math.exp(-Math.pow((hour - 6.1) / 0.84, 2));
  return Math.round(clamp(strength, 0, 1) * 66) / 255;
}

export function weather(b: Brush, s: FarmMobileSnapshot, t: number, night: number, fx: number, motion: boolean, camera: MapCamera) {
  const rain = s.weather === 'rain',
    winter = s.season === 'winter';
  const c = b.c;
  if (rain || night > 0.01) {
    // Tint only the physical viewport, independent of the zoom or map bounds.
    c.save();
    c.resetTransform();
    if (rain) {
      c.fillStyle = 'rgba(53,85,116,0.26)';
      c.fillRect(0, 0, c.canvas.width, c.canvas.height);
    }
    if (night > 0.01) {
      c.fillStyle = 'rgba(19,34,63,' + 0.77 * clamp(night, 0, 1) + ')';
      c.fillRect(0, 0, c.canvas.width, c.canvas.height);
    }
    c.restore();
  }
  if (night > 0.01) {
    c.save();
    c.globalAlpha = clamp(night, 0, 1);
    c.globalCompositeOperation = 'screen';
    for (const [x, y] of lights) {
      if (!camera.intersects(x, y, 60)) continue;
      b.halo(x, y, 58, ['#ffbb5de3', '#ff994f55', '#ff9a3300']);
      b.box(x - 5, y - 5, 10, 11, 2, '#ffd46d');
    }
    for (const [x, y] of lamps) {
      if (!camera.intersects(x, y - 22, 100)) continue;
      const radius = 95 + Math.cos(x + t * 3) * 2;
      b.halo(x, y - 10, radius, ['#ffbd5096', '#fca63351', '#ffcc5500'], 0.65);
      b.halo(x, y - 58, 48, ['#ffeb7fc3', '#ffbe4b5a', '#ffbb3300']);
      b.box(x - 7, y - 66, 14, 17, 3, '#ffe69c');
    }
    b.c.restore();
  }
  if (!motion) return;
  // Ambient motion remains in map space so panning never moves a raindrop relative to the ground.
  if (rain || winter) {
    const snow = winter && !rain;
    // All visible drops share a single stroke (or fill for snow).
    c.beginPath();
    for (let i = 0; i < (snow ? 255 : 495) * fx; i++) {
      const x = (i * 179.94 + W - ((t * (snow ? 13 : 118)) % W) + Math.sin(i + t) * 6 + 21) % W;
      const y = (i * 79.34 + t * (snow ? 27 + (i % 14) : 430 + (i % 65))) % H;
      if (!camera.intersects(x, y, 12)) continue;
      if (snow) {
        const radius = 1 + (i % 3) * 0.51;
        c.moveTo(x + radius, y);
        c.arc(x, y, radius, 0, TAU);
      } else {
        c.moveTo(x, y);
        c.lineTo(x - 3, y + 11);
      }
    }
    if (snow) {
      c.fillStyle = '#ffffffc4';
      c.fill();
    } else {
      c.strokeStyle = '#d5efffa3';
      c.lineWidth = 1.4;
      c.stroke();
      for (let j = 0; j < 74 * fx; j++) {
        const x = (j * 217) % W, y = (j * 137) % H;
        if (!camera.intersects(x, y, 7)) continue;
        const k = (t * 1.75 + j * 0.47) % 1;
        b.oval(x, y, k * 6, k * 2.6, null, 'rgba(230,252,255,' + (1 - k) * 0.57 + ')', 1);
      }
    }
  } else if (night > 0.3) {
    for (let i = 0; i < 38 * fx; i++) {
      const x = ((i * 183) % W) + Math.sin(t + i) * 13,
        y = 232 + ((i * 59) % 574) + 12 * Math.cos(t * 0.7 + i);
      if (!camera.intersects(x, y, 10)) continue;
      b.halo(x, y, 6 + 4 * Math.cos(t * 2 + i), ['#fffba7', '#faff7200']);
    }
  } else
    for (let i = 0; i < 48 * fx; i++) {
      const x = (i * 61 + t * 22 + 15 * Math.sin(t + i)) % W,
        y = (i * 138 + t * 19) % H;
      if (!camera.intersects(x, y, 9)) continue;
      if (s.season === 'summer') {
        if (i % 6 === 0)
          for (const side of [-1, 1])
            b.oval(x + side * 3, y, 2 + 1.9 * Math.sin(t * 15), 4, i % 2 ? gold : glint, ink, 0.7, side * 0.55);
      } else b.oval(x, y, 3.4, 1.75, s.season === 'spring' ? '#ffd8d8' : '#eb782a', undefined, 1, i + t * 2);
    }
}
export function daily(b: Brush, s: FarmMobileSnapshot, t: number, motion: boolean, camera: MapCamera) {
  const { x, y } = pondCenter;
  const showPond = camera.intersects(x, y, 85, 50);
  if (motion && showPond) {
    for (let i = 0; i < 15; i++) {
      const px = x + Math.sin(t * 0.4 + i * 3) * 69,
        py = y + Math.cos(i * 5.44) * 34;
      b.line(px - 4, py, px + 2 + Math.sin(t * 3 + i) * 4, py, '#e2fff8c7', 1.5);
    }
    if (s.season !== 'winter')
      for (let i = 0; i < 3; i++) {
        const a = t * 0.46 + i * 2,
          px = x + Math.sin(a) * 53,
          py = y + Math.cos(a) * 22;
        b.at(
          px,
          py,
          () => {
            b.oval(0, 0, 8, 3, '#1d698a9f');
            b.path('M-6 0L-12 -4V4Z', '#14658299');
          },
          1,
          1,
          Math.atan2(-22 * Math.sin(a), 53 * Math.cos(a)),
        );
      }
  }
  if (motion && camera.intersects(242, 0, 35, 50)) {
    for (let j = 0; j < 6; j++) {
      const k = (t * 0.31 + j / 6) % 1;
      b.oval(
        234 + 16 * k + 4 * Math.sin(k * 8),
        30 - 56 * k,
        4 + 11 * k,
        5 + 8 * k,
        'rgba(255,251,221,' + (1 - k) * 0.57 + ')',
      );
    }
  }
  if (showPond && s.season !== 'winter') {
    // The two wild mallards belong to the pond, outside the livestock paddock.
    for (let i = 0; i < 2; i++) {
      const phase = t * 0.37 + i * Math.PI;
      const x0 = x + Math.sin(phase) * 32 + (i ? 17 : -15),
        y0 = y + Math.sin(phase * 2) * 6 + (i ? 12 : -13);
      b.oval(x0, y0 + 1, 19 + Math.sin(t * 3), 5, null, '#c0f5ffae', 1.6);
      b.at(
        x0,
        y0,
        () => {
          b.path('M-9 -1L-16 -9L-9 -7Q-3 -12 6 -7L10 -3Q5 6 -9 -1', i ? '#d49656' : cream, ink, 1.45);
          b.oval(-3, -4, 6, 2.7, i ? '#966138' : glint);
          b.oval(7, -10, 5.8, 6, i ? '#a97247' : '#216859', ink, 1.4);
          b.path('M11 -9L18 -8L12 -6Z', gold, ink, 0.9);
          b.oval(8, -11, 1.25, 1.45, ink);
        },
        Math.cos(phase) < 0 ? -0.91 : 0.91,
        0.91,
      );
    }
  }
  const feed = clamp(s.feed / 100, 0, 1);
  if (feed > 0 && camera.intersects(trough.x, trough.y - 31, 38, 10)) {
    b.oval(trough.x, trough.y - 31, 34 * Math.sqrt(feed), 5, gold);
    for (let i = 0; i < feed * 15; i++)
      b.oval(
        trough.x + Math.sin(i * 2.4) * 29 * Math.sqrt(feed),
        trough.y - 32 + Math.cos(i) * 3,
        2,
        1.1,
        i % 2 ? glint : '#be7225',
      );
  }
  for (const [x, y, key] of [
    [632, 472, 'well'],
    [trough.x, trough.y - 15, 'trough'],
    [821, 388, 'warehouse'],
    [875, 248, 'boots'],
  ] as const) {
    const count = s.upgrades?.[key] ?? 0;
    for (let i = 0; i < count; i++) b.oval(x + (i - (count - 1) / 2) * 7, y, 3, 3, gold, ink, 1);
  }
  if (s.eggs) b.star(1100, 478, 7 + Math.sin(t * 4) * 2);
}
export function effect(b: Brush, event: FarmVisualEvent, now: number) {
  const p = event.kind === 'feed' ? trough : event.kind === 'egg' ? { x: 1091, y: 502 } : beds[event.plotIndex];
  if (!p) return;
  const k = (now - event.startedAt) / 1050;
  if (k < 0 || k > 1) return;
  b.at(p.x, p.y, () => {
    b.c.globalAlpha = clamp((1 - k) * 2, 0, 1);
    for (let i = 0; i < 12; i++) {
      const x = Math.cos((i * TAU) / 12) * k * 41,
        y = Math.sin((i * TAU) / 12) * k * 20 - Math.sin(k * Math.PI) * 25;
      if (event.kind === 'water') b.oval(x, y, 2, 4, '#8ce2f9', glint, 0.8);
      else if (event.kind === 'pest' || event.kind === 'sow') b.leaf(x, y, 7, 10, k * 5, '#a6ed62');
      else b.star(x, y, 5 * (1 - k), i % 2 ? glint : gold);
    }
    if (event.kind === 'harvest' && event.cropId) b.at(0, -32 - 31 * k, () => harvest(b, event.cropId!), 1.4);
    if (event.label) b.text(0, -44 - k * 29, event.label, 13, cream, ink);
  });
}
