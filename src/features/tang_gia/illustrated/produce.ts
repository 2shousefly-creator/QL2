import type { CropId, SeasonType } from '../farmTypes';
import type { MobilePlot } from '../mobile/mobileTypes';
import { paper, Brush, cream, gold, glint, ink, mix, TAU, dice, clamp } from './brush';

const fruit: Record<CropId, string> = {
  carrot: '#ff8238',
  cabbage: '#9ad94c',
  potato: '#e8ab51',
  tomato: '#e3402e',
  strawberry: '#ed3849',
  corn: '#ffcf38',
  pumpkin: '#fc8023',
  watermelon: '#64b347',
  pineapple: '#ffc633',
  banana: '#ffe34c',
  orange: '#ff9223',
  mango: '#ffba24',
  apple: '#ef3c36',
  pear: '#cce459',
  grape: '#9f5fca',
  dragon_fruit: '#ff438c',
  avocado: '#5c9d3a',
  durian: '#c5b637',
  mangosteen: '#743d72',
};
const greens = '#365e2c';
export function harvest(b: Brush, id: CropId) {
  const f = fruit[id],
    rim = mix(f, ink, 0.6),
    skin = b.wash(-10, 19, mix(f, glint, 0.37), f, mix(f, ink, 0.19));
  switch (id) {
    case 'carrot':
      b.path('M-7 -6Q-5 -12 6 -7Q10 -4 -2 11Q-9 0 -7 -6Z', skin, rim, 1.4);
      for (let i = 0; i < 3; i++) b.line(-5 + i, -4 + i * 4, -2 + i, -3 + i * 4, '#bf5125', 1.2);
      for (let i = -1; i <= 1; i++) b.leaf(0, -6, 8, 13, 0.63 * i, '#68b63a');
      break;
    case 'cabbage':
      b.oval(0, -1, 11, 10, skin, greens, 1.4);
      for (const side of [-1, 1])
        b.at(
          0,
          0,
          () => {
            b.path('M-11 -5Q-15 5 0 10Q0 1 -11 -5', '#63ad37', greens, 1);
            b.path('M-9 -3Q-7 3 -1 7', null, '#d4ed83', 1.4);
          },
          side,
          1,
        );
      b.path('M-6 -6Q-1 -9 6 -4Q2 -9 -4 -1', null, '#e8fcaa', 2);
      break;
    case 'pumpkin':
      b.line(0, -4, 2, -12, greens, 3);
      for (const i of [-2, 2, -1, 1, 0]) b.oval(i * 4, 1, 5, 9 - Math.abs(i), skin, rim, 1.2);
      break;
    case 'watermelon':
      b.oval(0, 0, 12, 9, skin, greens, 1.5);
      for (const i of [-1, 0, 1]) b.path('M' + i * 5 + ' -8q' + (i * 6 + 2) + ' 8 0 16', null, '#277342', 1.7);
      break;
    case 'pineapple':
    case 'corn':
    case 'durian':
      b.oval(0, 0, id === 'durian' ? 10 : 7, 11, skin, rim, 1.4);
      for (let j = -1; j <= 1; j++)
        for (let k = -1; k <= 1; k++) b.path('M' + (j * 4 - 2) + ' ' + k * 5 + 'l2 -3l2 3', null, rim, 1);
      for (let j = -1; j <= 1; j++)
        b.leaf(0, id === 'corn' ? 10 : -9, 7, id === 'corn' ? 19 : 10, j * 0.62, '#64a237');
      break;
    case 'grape':
      for (let k = 0; k < 4; k++)
        for (let j = 0; j <= 3 - k; j++) {
          const x = (j - (3 - k) * 0.5) * 5,
            y = -6 + 4 * k;
          b.oval(x, y, 3.7, 3.9, f, rim, 1);
          b.oval(x - 1, y - 1, 1.2, 1.2, '#edcfff');
        }
      b.leaf(0, -8, 12, 11, 0.91, '#5d9f3f');
      break;
    case 'banana':
      for (let j = -1; j <= 1; j++)
        b.at(j * 4, 0, () => b.path('M-4 -9Q0 4 9 3Q-3 17 -4 -9Z', skin, rim, 1.1), 1, 1, j * 0.56);
      break;
    case 'pear':
    case 'avocado':
      b.path('M-4 -7Q-1 -14 4 -8C5 -3 12 2 7 8Q0 14 -7 8C-12 2 -5 -3 -4 -7Z', skin, rim, 1.4);
      b.leaf(0, -8, 7, 8, 1, '#79ac41');
      break;
    case 'strawberry':
      b.path('M-8 -5Q0 -12 8 -5Q10 1 0 11Q-10 1 -8 -5Z', skin, rim, 1.5);
      for (const x of [-4, 0, 4]) b.oval(x, x ? -1 : 4, 1, 1.3, glint);
      b.path('M-9 -5L-3 -9H6L10 -4L4 -6L1 -3L-3 -6Z', '#80bc45', greens, 1);
      break;
    case 'apple':
      b.path('M0 -7C11 -14 15 4 5 9Q1 10 0 8Q-8 13 -10 2Q-13 -11 0 -7Z', skin, rim, 1.4);
      b.line(0, -6, 2, -11, ink, 2);
      b.leaf(0, -8, 7, 8, -1, '#7cbc3c');
      break;
    default:
      b.oval(0, 0, id === 'mango' ? 7.4 : 9, id === 'mango' ? 11 : 8.7, skin, rim, 1.4, 0.44);
      if (id === 'potato') {
        for (let j = -1; j <= 1; j++) b.oval(j * 4, j % 2 ? 2 : -2, 1, 1, rim);
      } else if (id === 'dragon_fruit') {
        for (const i of [-1, 1]) for (let j = -1; j < 2; j++) b.leaf(i * 6, j * 5, 5, 8, i * 0.74, '#79b842');
      } else for (let j = -1; j <= 1; j++) b.leaf(0, -7, id === 'mangosteen' ? 8 : 6, 8, j * 1.08, '#7fba38');
  }
  b.oval(-3.5, -4.1, 2.9, 1.45, '#fff7cb98', undefined, 1, -0.6);
}
export function bed(b: Brush, p: MobilePlot, s: SeasonType, next: boolean) {
  const rng = dice(p.index + 376),
    winter = s === 'winter';
  b.shade(1, 24, 48, 6);
  if (p.status === 'locked') {
    b.box(-48, -26, 96, 54, 13, winter ? '#94b4d152' : '#445c2630');
    b.box(-46, -25, 92, 49, 12, winter ? '#e2eff6' : '#fffca219');
    for (let i = 0; i < 23; i++) {
      const x = rng() * 82 - 41,
        y = rng() * 38 - 18;
      b.leaf(x, y + 3, 8, 10, rng() * 2 - 1, winter ? '#b3ceda' : '#6a9a37', false);
      if (i % 4 === 0) b.flower(x, y, 3, winter ? glint : i % 3 ? '#fff6a7' : '#fff7ed');
    }
    b.at(
      0,
      1,
      () => {
        b.oval(0, 1, 13, 13, next ? '#82552c' : '#46372c64');
        b.path('M-4 1V-4Q-4 -11 0 -11Q4 -11 4 -4V1', null, cream, 2.8);
        b.box(-7, -3, 14, 11, 2, next ? gold : cream, ink, 1);
        b.oval(0, 1.5, 1.35, 2.3, ink);
      },
      next ? 1 : 0.69,
    );
    return;
  }
  const soil = mix('#ce8b51', '#753f2c', clamp(p.moisture / 110, 0, 1));
  b.box(-49, -27, 98, 56, 9, '#875232', '#654028', 2.3);
  b.box(
    -48,
    -29,
    96,
    52,
    8,
    b.wash(-29, 52, '#83502f', soil, mix(soil, gold, 0.2)),
    winter ? glint : '#e19654',
    2,
  );
  for (const j of [-16, 2, 17]) {
    b.line(-40, j, 40, j, '#57291953', 6);
    b.line(-39, j - 3, 39, j - 3, '#ffca8359', 2);
  }
  for (let i = 0; i < 39; i++)
    b.oval(rng() * 87 - 44, rng() * 46 - 24, rng() * 2 + 0.6, 1.1, i % 3 ? '#47241564' : '#ffcc8166');
  for (const x of [-46, 46])
    for (const y of [-26, 23]) {
      b.oval(x, y, 4.2, 4, '#c58147', ink, 1.3);
      b.oval(x, y - 1, 2.7, 2.2, '#f5ba73');
    }
  if (p.status === 'empty') {
    b.line(-6, -1, 6, -1, '#ffedbeac', 3);
    b.line(0, -7, 0, 5, '#ffedbeac', 3);
  }
}
const trees: CropId[] = ['banana', 'orange', 'mango', 'apple', 'pear', 'avocado', 'durian', 'mangosteen'];
export function plants(b: Brush, p: MobilePlot) {
  const id = p.cropId;
  if (!id) return;
  const mature = p.status === 'ready',
    k = mature ? 1 : clamp(p.growth ?? 0.2, 0, 0.99);
  const tree = trees.includes(id),
    high = tree || ['corn', 'grape', 'dragon_fruit', 'pineapple'].includes(id);
  const count = high ? 3 : 4,
    rows = high ? 1 : 2;
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < count; i++) {
      const x = (i - (count - 1) / 2) * (high ? 29 : 22),
        y = high ? 15 : j * 22 - 7;
      b.shade(x, y, high ? 13 : 9, 4);
      if (k < 0.035) {
        b.oval(x, y - 2, 3, 2, '#f2d694', ink, 1);
        continue;
      }
      const size =
        (0.19 + 0.81 * Math.sqrt(Math.min(1, k * 1.45))) * (1 + 0.045 * Math.sin(p.index + i * 6.9 + j));
      b.at(
        x,
        y,
        () => {
          if (tree) {
            b.path('M-4 0L-2 -11L-9 -20L-2 -17L2 -28L4 -16L10 -19L3 -9L4 0Z', '#a56435', ink, 1.6);
            b.oval(0, -25, 16, 14, '#38823e', greens, 1.7);
            b.oval(-5, -31, 11, 9, '#87c445');
            b.oval(5, -29, 9, 8, '#6db43b');
          } else if (high) {
            b.line(0, 0, 0, -33, greens, 3);
            for (let a = 0; a < 4; a++)
              b.leaf(0, -a * 7, 12, 19, (a % 2 ? 1 : -1) * 0.83, a % 2 ? '#83c035' : '#409345');
          } else
            for (let a = -1; a <= 1; a++)
              b.leaf(
                0,
                -3,
                11,
                15 + Math.cos(a * 2) * 4,
                a * 0.99,
                a === -1 ? '#a4d93d' : a === 1 ? '#4fa63f' : '#74c638',
              );
          if (k >= 0.5) {
            const r = clamp((k - 0.46) * 2.1, 0.13, 1) * (high ? 0.77 : 0.86);
            if (tree) {
              b.at(-6, -29, () => harvest(b, id), r * 0.85);
              b.at(6, -20, () => harvest(b, id), r * 0.79);
            } else b.at(0, high ? -19 : -6, () => harvest(b, id), r, r, (i % 2 ? 1 : -1) * 0.14);
          } else if (k > 0.34) b.flower(3, high ? -29 : -14, 3, cream);
        },
        size,
      );
    }
}
export function bedMarks(b: Brush, p: MobilePlot, selected: boolean, t: number) {
  const ready = p.status === 'ready';
  if (ready || selected) {
    const f = selected
      ? '#fffbd6'
      : p.quality === 'hiem'
        ? '#f4c0ff'
        : p.quality === 'tot'
          ? '#bcff89'
          : '#ffda59';
    b.box(-51, -31, 102, 62, 11, null, selected ? '#654537' : '#bb803a', 4);
    b.box(-51, -31, 102, 62, 11, null, f, selected ? 3.2 : 2.2);
    if (ready) b.star(31, -20, 6 + 2 * Math.sin(t * 3 + p.index), glint);
  }
  if (p.fertilizer) {
    b.leaf(39, 22, 10, 16, 0.64, '#bdee53');
    b.leaf(39, 22, 8, 11, -0.5, '#84bf3a');
  }
  if (p.pest) {
    b.oval(-35, -19, 6, 8, '#604568', cream, 1.3);
    b.line(-39, -20, -31, -20, gold, 2);
    for (const i of [-1, 1]) b.line(-35 + i * 2, -25, -35 + i * 5, -29, ink, 1.4);
  }
  if (p.thirsty)
    b.at(-37, 15, () => b.path('M0 -11C-2 -6 -8 0 -6 4Q0 12 6 4C8 0 2 -6 0 -11Z', '#4abaf6', cream, 1.7));
}

// Keep the soil and foliage separate, so growth never repaints the terrain.
// Each plot owns one small surface; finished harvests cannot grow an unbounded cache.
export class GardenArt {
  private entries = new Map<number, { sheet: Brush; scale: number; soil: string; crop: string }>();
  prepare(p: MobilePlot, s: SeasonType, next: boolean, pixels: number) {
    const scale = pixels > 2 ? 3 : pixels > 1 ? 2 : 1.25;
    let e = this.entries.get(p.index);
    if (!e || e.scale !== scale) {
      if (e) e.sheet.c.canvas.width = 0;
      const sheet = paper(120 * scale, 180 * scale);
      sheet.c.scale(scale, scale);
      e = { sheet, scale, soil: '', crop: '' };
      this.entries.set(p.index, e);
    }
    const soil = [s, p.status, next, Math.round(p.moisture)].join('|');
    const crop = [p.status, p.cropId, Math.floor((p.growth ?? 0) * 180)].join('|');
    if (e.soil !== soil) {
      e.sheet.c.clearRect(0, 0, 120, 76);
      e.sheet.at(60, 36, () => bed(e!.sheet, p, s, next));
      e.soil = soil;
    }
    if (e.crop !== crop) {
      e.sheet.c.clearRect(0, 76, 120, 104);
      if (p.cropId) e.sheet.at(60, 148, () => plants(e!.sheet, p));
      e.crop = crop;
    }
    return e;
  }
  dispose() {
    this.entries.forEach((e) => (e.sheet.c.canvas.width = 0));
    this.entries.clear();
  }
}
