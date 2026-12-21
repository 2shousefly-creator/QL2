import { clamp } from '../config';
import { box, line, oval, poly, ramp, sprite, star, type Ctx } from './paint';

function cloud(c: Ctx) {
  for (const [x, y, r] of [
    [94, 41, 36],
    [56, 50, 25],
    [129, 48, 26],
    [32, 62, 16],
    [155, 64, 13],
    [75, 58, 28],
  ]) {
    oval(c, x, y, r, r, '#deeefa');
    oval(c, x - 2, y - 3, r - 2, r - 2, '#fffef1');
  }
  oval(c, 94, 75, 91, 8, '#e2f3ff');
  oval(c, 102, 78, 77, 3, '#cee4f5');
}
function ridges(c: Ctx) {
  for (const [x, y, w] of [
    [95, 40, 121],
    [337, 9, 135],
    [235, 61, 112],
    [405, 53, 105],
    [22, 72, 102],
  ]) {
    poly(c, ramp(c, y, 155, '#629fc0', '#b1dfd8'), [
      x - w,
      y + 152,
      x - w * 0.28,
      y + 34,
      x,
      y,
      x + w * 0.16,
      y + 21,
      x + w * 0.32,
      y + 23,
      x + w,
      y + 152,
    ]);
    poly(c, '#4889ac', [
      x,
      y,
      x + w * 0.16,
      y + 21,
      x + w * 0.32,
      y + 23,
      x + w,
      y + 152,
      x + w * 0.18,
      y + 105,
      x - w * 0.13,
      y + 93,
      x + w * 0.09,
      y + 62,
    ]);
    poly(c, '#ddf3ed', [
      x - w * 0.43,
      y + 59,
      x - w * 0.28,
      y + 34,
      x,
      y,
      x + w * 0.16,
      y + 21,
      x + w * 0.32,
      y + 23,
      x + w * 0.46,
      y + 50,
      x + w * 0.22,
      y + 39,
      x + w * 0.15,
      y + 45,
      x,
      y + 24,
      x - w * 0.1,
      y + 44,
      x - w * 0.16,
      y + 37,
    ]);
  }
  for (let j = 0; j < 3; j++) {
    const pts = [0, 300];
    for (let x = 0; x <= 480; x += 12)
      pts.push(x, 123 + j * 35 + 23 * Math.sin(x / 63 + j * 2.4) + 6 * Math.cos(x / 23));
    poly(c, ramp(c, 100, 160, ['#428e9f', '#338685', '#23746a'][j], '#a9d399'), [...pts, 480, 300]);
  }
}
function pine(c: Ctx, x: number, y: number, h: number, fg: boolean) {
  box(c, x - h * 0.038, y - h * 0.36, h * 0.076, h * 0.39, '#4b6450');
  for (let i = 0; i < 3; i++) {
    const w = h * (0.14 + i * 0.053),
      tip = y - h + h * 0.19 * i;
    poly(c, fg ? '#1c574d' : '#337268', [x, tip, x + w, tip + h * 0.53, x - w, tip + h * 0.53]);
    poly(c, fg ? '#4f9158' : '#68a66a', [x, tip, x - h * 0.04, tip + h * 0.4, x - w, tip + h * 0.53]);
  }
}
function barracks(c: Ctx, x: number, y: number) {
  box(c, x, y, 120, 48, '#fff0ba');
  box(c, x, y, 120, 8, '#bca17b');
  box(c, x + 95, y, 25, 48, '#be9d70');
  for (let j = 0; j < 2; j++)
    for (let k = 0; k < 6; k++) {
      box(c, x + 6 + 15 * k, y + 9 + 19 * j, 9, 12, '#c09664');
      box(c, x + 6 + 15 * k, y + 9 + 19 * j, 8, 10, '#395464');
      box(c, x + 6 + 15 * k, y + 14 + 19 * j, 8, 4, '#66949b');
    }
  box(c, x, y + 22, 96, 3, '#f9fbce');
  poly(c, '#834437', [x - 6, y + 3, x + 7, y - 16, x + 104, y - 16, x + 125, y + 3]);
  poly(c, '#d96139', [x - 6, y, x + 7, y - 16, x + 87, y - 16, x + 100, y]);
  for (let i = 0; i < 10; i++) line(c, '#ff9756', 1, x + 9 * i, y - 1, x + 9 + 8 * i, y - 15);
  line(c, '#ffcb73', 3, x + 8, y - 16, x + 102, y - 16);
}
function camp(c: Ctx) {
  const ground = 220;
  box(c, 0, ground, 480, 240, ramp(c, ground, 170, '#afc857', '#639347', '#284f4c'));
  for (let x = 0; x < 500; x += 8) pine(c, x, ground, 54 + 29 * Math.sin(x * 0.85), false);
  // Water tower on lattice legs
  for (let i = 0; i < 3; i++) {
    line(c, '#47685f', 3, 377, 124 + i * 27, 404, 151 + i * 27);
    line(c, '#47685f', 3, 404, 124 + i * 27, 377, 151 + i * 27);
  }
  for (const x of [376, 405]) line(c, '#344c50', 5, x, 122, x, 216);
  box(c, 370, 94, 41, 35, '#8caa96', 1.5);
  box(c, 372, 95, 8, 31, '#cbd6a9');
  box(c, 402, 96, 8, 31, '#567878');
  box(c, 368, 102, 45, 3, '#496968');
  box(c, 368, 122, 45, 4, '#496968');
  poly(c, '#496467', [364, 94, 391, 80, 417, 94], 1);
  poly(c, '#81a098', [364, 93, 391, 80, 384, 93]);
  barracks(c, 10, 170);
  barracks(c, 325, 177);
  for (const x of [31, 47, 130, 146, 339, 361, 442, 460]) pine(c, x, 230 + (x % 5), 53 + (x % 40), true);
  box(c, 0, 235, 480, 6, '#eae3aa');
  poly(c, '#ca7e50', [88, 247, 392, 247, 490, 308, -10, 308]);
  for (let i = 0; i < 3; i++)
    line(
      c,
      '#ffe2a2',
      1.5,
      15 + i * 14,
      301 - i * 5,
      90 + i * 5,
      251 + i * 4,
      390 - i * 5,
      251 + i * 4,
      462 - i * 14,
      301 - i * 5,
    );
  poly(c, '#859f48', [108, 263, 372, 263, 411, 288, 69, 288]);
  for (let x = 10; x < 480; x += 29) line(c, '#c0cf62', 2, x, 321 + (x % 13), x + 4, 317 + (x % 13));
  for (const x of [35, 422]) {
    box(c, x, 233, 27, 15, '#496449', 1);
    box(c, x + 3, 235, 20, 10, '#799148');
    line(c, '#4a623b', 2, x + 3, 235, x + 24, 246);
  }
  box(c, 99, 95, 4, 147, '#475854');
  box(c, 99, 95, 1.5, 146, '#f8f5cf');
  oval(c, 101, 94, 3, 3, '#ffc94b');
  box(c, 91, 233, 20, 8, '#919a7e');
  box(c, 86, 239, 30, 5, '#647965');
}
const colors = [
  [0, 0x248bcd, 0x80d6f6, 0xffedbc],
  [23, 0x196fc7, 0x6cd6fc, 0xfff7e2],
  [45, 0x295bb0, 0x88c4ff, 0xffdfcd],
  [63, 0x513c91, 0xf08173, 0xffdd82],
  [81, 0x131945, 0x374b99, 0xc781af],
  [98, 0x070d32, 0x183776, 0x457db8],
  [116, 0x080f33, 0x154960, 0x60c3bf],
];
function sky(f: number) {
  const i = colors.findIndex((s) => s[0] >= Math.min(f, 116));
  const b = colors[Math.max(i, 1)],
    a = colors[Math.max(i - 1, 0)];
  const u = clamp((f - a[0]) / (b[0] - a[0]));
  return [1, 2, 3].map(
    (j) =>
      'rgb(' +
      [16, 8, 0].map((s) => Math.round(((a[j] >> s) & 255) * (1 - u) + ((b[j] >> s) & 255) * u)).join(',') +
      ')',
  );
}
export class Landscape {
  cloud = sprite(188, 85, cloud);
  hills = sprite(480, 300, ridges);
  base = sprite(480, 460, camp);
  draw(c: Ctx, h: number, f: number, scroll: number, t: number, pan: number, menu: boolean, windTravel = 0) {
    const palette = sky(f);
    box(c, 0, 0, 400, h, ramp(c, 0, h, ...palette));
    const night = clamp((f - 63) / 19);
    const sunY = (menu ? 0.43 : 0.39) * h + clamp((f - 35) / 36) * h * 0.46;
    const glow = c.createRadialGradient(308, sunY, 16, 308, sunY, 155);
    glow.addColorStop(0, '#fff9cdde');
    glow.addColorStop(1, '#ffed9600');
    c.globalAlpha = 1 - night;
    box(c, 0, 0, 400, h, glow);
    oval(c, 308, sunY, 29, 29, '#fffcd9');
    if (night) {
      c.globalAlpha = night;
      c.beginPath();
      c.arc(85, h * 0.35, 25, 0.2, 4.35);
      c.bezierCurveTo(65, h * 0.35 - 2, 90, h * 0.35 + 16, 110, h * 0.35 + 5);
      c.fillStyle = '#fffbe0';
      c.fill();
      for (let i = 0; i < 92; i++) {
        c.globalAlpha = night * (0.6 + 0.35 * Math.sin(t * 2 + i));
        const x = (i * 257) % 400,
          y = (i ** 2 * 1.743) % h;
        if (i % 8) oval(c, x, y, 1, 1, 'white');
        else star(c, x, y, 3, 'white');
      }
    }
    const aurora = clamp((f - 97) / 14);
    if (aurora) {
      const curtain = ramp(c, -160, 180, '#a955ff00', '#6575ff55', '#36ffc9', '#36ffc900');
      for (let x = 0; x < 400; x += 2) {
        c.globalAlpha = aurora * (0.26 + 0.13 * Math.sin(x * 1.4));
        const y = h * 0.39 + 60 * Math.sin(x * 0.02 + t * 0.65) + 20 * Math.sin(x * 0.047 + t);
        c.translate(0, y);
        box(c, x, -160, 2, 180, curtain);
        c.translate(0, -y);
      }
    }
    for (let i = 0; i < 11; i++) {
      const k = ((i * 73) % 41) / 41,
        w = 83 + k * 158;
      c.globalAlpha = (0.42 + 0.47 * k) * (1 - night * 0.83) * (i < 6 ? 1 : clamp((f - 17) / 13));
      const drift = t * (4 + 8 * k) + windTravel * (0.16 + k * 0.12);
      const x = ((i * 247 + 66 + drift) % 685 + 685) % 685 - 250;
      const y = ((i * 167 + h * 0.23 + Math.min(f, 50) * (4 + k * 4)) % (h + 175)) - 116;
      c.drawImage(this.cloud, x - pan * 0.13, y, w, w * 0.452);
    }
    c.globalAlpha = 1;
    const hillY = h - (menu ? 345 : 424) + f * 13;
    if (hillY < h) {
      c.drawImage(this.hills, -40 - pan * 0.19, hillY, 480, 300);
      box(c, 0, hillY + 298, 400, h, '#a9d399');
    }
    const baseY = h - (menu ? 306 : 355) + scroll + f * 11;
    if (baseY < h) {
      c.save();
      c.translate(-40 - pan * 0.34, baseY);
      c.drawImage(this.base, 0, 0, 480, 460);
      const wave = Math.sin(t * 3) * 4;
      poly(c, '#e63324', [103, 98, 125, 101 + wave, 149, 97, 146, 112, 149, 126, 125, 130 + wave, 103, 127]);
      star(c, 123, 114 + wave * 0.6, 10);
      c.restore();
    }
  }
}
