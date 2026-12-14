import { Brush, ink, glint, red, jade, cream, gold, mix, dice } from './brush';
import { lamps, pen, trough } from './plan';
import { foliage } from './orchard';
import type { SeasonType } from '../farmTypes';
const slate = '#325866',
  wall = '#ffe6ac',
  cocoa = '#7e4632';
function pane(b: Brush, x: number, y: number, w = 31, h = 34) {
  b.box(x - w / 2 - 3, y - h / 2 - 3, w + 6, h + 7, 2, glint, ink, 1.9);
  b.box(x - w / 2, y - h / 2, w, h, 1, b.wash(y - h / 2, h, '#325676', '#6bb9cc', '#b8e2d2'), cocoa, 1.3);
  b.line(x - w * 0.41, y + h * 0.07, x - w * 0.11, y - h * 0.38, '#e4f8fcb8', 3);
  b.line(x, y - h / 2, x, y + h / 2, glint, 2.6);
  b.line(x - w / 2, y, x + w / 2, y, glint, 2.5);
  b.plank(x - w / 2 - 6, y + h / 2 + 3, w + 12, 5);
}
function roof(b: Brush, w: number, h: number, f: string, snow: boolean) {
  const d = 'M' + -w * 0.41 + ' ' + -h + 'H' + w * 0.41 + 'L' + w * 0.5 + ' 0H' + -w * 0.5 + 'Z';
  b.path(d, b.wash(-h, h, mix(f, gold, 0.33), f, mix(f, ink, 0.36)), ink, 3);
  b.clip(d, () => {
    const rows = Math.ceil(h / 12),
      step = h / rows;
    for (let i = 0; i < rows; i++) {
      const y = -h + step * i;
      for (let j = 0; j < Math.ceil(w / 16) + 1; j++) {
        const x = j * 16 - w / 2 - (i % 2) * 8;
        b.path(
          'M' + x + ' ' + y + 'v' + (step - 3) + ' q8 5 16 0v-' + (step - 3),
          i % 3 === j % 4 ? '#ffeeaa25' : null,
          '#532c275e',
          1.7,
        );
        b.line(x + 2, y + 1, x + 2, y + step - 4, '#fff5bd55', 1.6);
      }
    }
    if (snow) {
      b.box(-w * 0.5, -h, w, h * 0.36, 5, '#fafffe');
      for (let i = -w * 0.5; i < w * 0.5; i += 18) b.oval(i, -h * 0.65, 15, 5 + 4 * Math.cos(i), '#fafffe');
    }
  });
  b.plank(-w * 0.5 - 1, -2, w + 2, 7, mix(f, ink, 0.5));
  b.plank(-w * 0.41 - 2, -h - 3, w * 0.82 + 4, 7, snow ? '#effaff' : f);
  b.line(-w * 0.41, -h, -w * 0.5, 1, '#fff4b5ab', 3);
  if (snow) b.line(-w * 0.49, -3, w * 0.49, -3, glint, 4);
}
function flowers(b: Brush, x: number, y: number, w: number) {
  b.plank(x - w / 2, y, w, 11);
  for (let j = 0; j < w - 3; j += 5) {
    b.leaf(x - w / 2 + j + 3, y + 4, 10, 14, Math.cos(j) * 1.22, '#68a333');
    b.flower(x - w / 2 + j + 3, y - 3 + Math.sin(j) * 2, 3.9, [glint, gold, '#ff6a67'][j % 3]);
  }
}
function cottage(b: Brush, snow: boolean) {
  b.shade(3, 0, 105, 16);
  b.box(-89, -91, 178, 91, 3, b.wash(-91, 90, '#a45b33', wall, '#f0b973'), ink, 3);
  for (let i = 0; i < 9; i++) b.line(-87, -7 - i * 9, 87, -7 - i * 9, '#af683665', 1.4);
  b.plank(-90, -9, 180, 10, cocoa);
  for (const x of [-85, 78]) b.plank(x, -86, 7, 77, cream);
  for (const x of [-56, 56]) {
    for (const u of [-29, 20]) b.box(x + u, -60, 9, 33, 2, jade, ink, 1.6);
    pane(b, x, -44);
    flowers(b, x, -21, 47);
  }
  b.box(38, -165, 21, 50, 1, '#b46142', ink);
  for (let i = 0; i < 4; i++) b.line(40, -158 + i * 9, 57, -158 + i * 9, '#ed9e67', 2);
  b.plank(34, -170, 29, 10, snow ? glint : '#974c35');
  b.at(0, -78, () => roof(b, 199, 75, '#d65137', snow));
  b.path('M-32 -1V-76L0 -120L32 -76V-1Z', '#ffdfa2', ink, 2.5);
  for (const x of [-31, 23]) b.plank(x, -74, 8, 74, cream);
  b.path('M-40 -66L0 -121L40 -66', null, ink, 12);
  b.path('M-40 -67L0 -122L40 -67', null, snow ? glint : '#ac3930', 8);
  b.path('M-35 -64L0 -112L35 -64', null, cream, 4);
  b.oval(0, -81, 10, 10, slate, ink);
  b.oval(0, -81, 8, 8, null, glint, 2);
  b.line(-7, -81, 7, -81, glint, 2);
  b.line(0, -89, 0, -73, glint, 2);
  b.box(-20, -57, 40, 56, 5, ink);
  b.box(-17, -54, 34, 53, 4, b.wash(-54, 54, '#509a82', '#28645b'));
  for (const x of [-12, -4, 4]) b.line(x, -32, x, -6, '#25524b', 1.5);
  pane(b, 0, -42, 20, 13);
  b.oval(11, -20, 3.2, 3.2, gold, ink, 1);
  for (let i = 0; i < 3; i++) b.plank(-27 - i * 3, -4 + i * 5, 54 + i * 6, 6, '#c5916e');
}
function barn(b: Brush, snow: boolean) {
  b.shade(6, 0, 132, 19);
  // Separate corrugated grain silo
  b.box(73, -128, 57, 128, 7, b.wash(-126, 130, '#f3e5bf', '#fff3d7', '#cab998'), ink, 2.7);
  for (let i = 0; i < 8; i++) b.line(75, -118 + i * 15, 128, -118 + i * 15, '#a58b6c', 1.2);
  b.path('M67 -126 Q69 -160 101 -161 Q132 -161 136 -126Z', b.wash(-161, 35, '#ffad6f', red), ink, 2.5);
  b.plank(66, -129, 71, 7, cocoa);
  for (const x of [110, 120]) b.line(x, -121, x, -7, slate, 2.2);
  for (let i = 0; i < 15; i++) b.line(110, -115 + i * 7.6, 120, -115 + i * 7.6, slate, 1.5);
  b.box(86, -31, 17, 31, 2, cocoa, ink, 1.7);
  if (snow) b.path('M78 -149Q101 -171 124 -149L119 -144L98 -147L90 -141Z', glint);
  b.at(-26, 0, () => {
    b.box(-89, -98, 178, 98, 2, b.wash(-95, 95, '#872937', '#d94b39', '#a52d2b'), ink, 3);
    for (let i = -84; i < 89; i += 11) {
      b.line(i, -91, i, -1, '#751d25', 1.4);
      b.line(i + 2, -85, i + 2, -5, '#ffbd715e', 1.5);
    }
    for (const x of [-88, 80]) b.plank(x, -94, 8, 94, cream);
    for (const x of [-64, 64]) pane(b, x, -53, 23, 29);
    b.at(0, -90, () => roof(b, 204, 79, '#75503e', snow));
    b.path('M-52 -88L-37 -121L0 -142L37 -121L52 -88Z', '#bf3f30', ink, 2.3);
    b.path('M-54 -85L-37 -121L0 -142L37 -121L54 -85', null, ink, 10);
    b.path('M-54 -86L-37 -122L0 -143L37 -122L54 -86', null, snow ? glint : cream, 6);
    b.box(-16, -121, 32, 33, 1, '#3f2630', cream, 4);
    b.line(-11, -91, 11, -91, gold, 5);
    b.box(-41, -77, 82, 76, 1, '#932d27', ink, 4);
    for (const x of [-39, 1]) {
      b.box(x, -74, 38, 71, 1, '#bb392a', cream, 3);
      for (let i = 1; i < 5; i++) b.line(x + i * 7.6, -72, x + i * 7.6, -4, '#8d2b25', 1.6);
      b.line(x + 2, -71, x + 36, -6, cream, 4);
      b.line(x + 2, -6, x + 36, -71, cream, 4);
    }
    b.plank(-47, -83, 94, 8, cream);
  });
}
function stall(b: Brush, snow: boolean, store: boolean) {
  b.shade(1, 1, 74, 11);
  const w = store ? 132 : 113;
  b.box(-w / 2, -64, w, 64, 3, store ? '#82402d' : '#e8af69', ink, 2.6);
  for (let x = -w / 2; x < w / 2; x += 11) b.line(x, -62, x, -3, '#77392188', 1.4);
  if (store) {
    b.plank(-70, -25, 140, 23);
    b.plank(-74, -28, 148, 7, '#db9350');
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 4; j++) {
        const x = i * 27 - 59 + j * 5,
          y = -33 - Math.sin(j) * 5;
        b.oval(x, y, 5, 6, [gold, '#81b23f', '#ff7951', '#a874ba', '#e4e882'][i], ink, 1);
        b.leaf(x, y - 3, 5, 8, 0.5, '#7fb13b');
      }
    for (let i = 0; i < 10; i++) {
      const x = i * 15 - 75,
        f = i % 2 ? glint : '#33937b';
      b.path('M' + x + ' -62v10q7 13 15 0v-10Z', f, ink, 1.5);
    }
  } else {
    b.plank(-48, -50, 40, 51, cocoa);
    b.line(-44, -44, -13, -5, '#ffcf79', 4);
    pane(b, 25, -32, 29, 28);
    flowers(b, 26, -10, 36);
  }
  b.at(0, -61, () => roof(b, w + 19, 39, store ? '#3a8272' : '#bc6940', snow));
  b.box(-19, -101, 38, 29, 7, cream, ink, 2);
  if (store) {
    b.oval(0, -86, 9, 8, red, ink, 1.3);
    b.leaf(0, -92, 8, 9, 0.7, jade);
  } else for (let i = 0; i < 3; i++) b.leaf(-4 + i * 4, -78, 8, 18, (i - 1) * 0.54, '#c79239');
}
function stool(b: Brush, well: boolean, snow: boolean) {
  b.shade(0, 0, well ? 38 : 48, 10);
  if (well) {
    b.box(-32, -36, 64, 36, 8, '#9ba2a2', ink, 2.5);
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 4; j++)
        b.box(j * 15 - 30, -32 + i * 10, 15, 9, 2, (i + j) % 2 ? '#afa99a' : '#d2cbaa', '#625246', 1);
    b.oval(0, -34, 31, 8, slate, cream, 3);
  } else b.plank(-46, -6, 92, 9);
  for (const x of [-31, 25]) b.plank(x, -75, 6, well ? 51 : 71);
  if (well) {
    b.line(-30, -53, 30, -53, ink, 5);
    b.line(3, -52, 3, -32, gold, 2);
    b.box(6, -41, 15, 14, 3, '#ae6e37', ink);
    b.line(6, -37, 21, -37, cream, 2);
  } else {
    b.plank(-27, -19, 54, 8);
    b.plank(-22, -13, 6, 12);
    b.plank(15, -13, 6, 12);
  }
  b.at(0, -65, () => roof(b, well ? 86 : 111, 34, well ? red : jade, snow));
}
export function fence(b: Brush, x: number, y: number, to: number, count: number, vertical = false, snow = false) {
  const len = (to - (vertical ? y : x)) / count;
  for (let i = 0; i < count; i++) {
    for (const offset of [-21, -9]) {
      if (vertical) b.plank(x - 3, y + offset + i * len, 6, len + 4);
      else b.plank(x + i * len, y + offset, len + 4, 7);
    }
  }
  for (let i = 0; i <= count; i++) {
    const u = x + (vertical ? 0 : i * len),
      v = y + (vertical ? i * len : 0);
    b.plank(u - 5, v - 30, 10, 31);
    b.box(u - 6, v - 32, 12, 5, 2, snow ? glint : '#efb05f', ink, 1.5);
    b.oval(u, v - 17, 1.5, 1.5, ink);
  }
}
function bale(b: Brush) {
  b.shade(0, 0, 30, 6);
  b.box(-26, -26, 52, 27, 6, b.wash(-26, 26, '#ffe982', '#d89431'), ink);
  for (let i = 0; i < 13; i++) b.line(i * 4 - 24, -3, i * 4 - 25, -18 - (i % 3) * 3, '#f6ce5c', 1.5);
  for (const x of [-14, 14]) b.line(x, -25, x, -1, '#99602f', 3);
}
function petHome(b: Brush, snow: boolean) {
  b.shade(0, 1, 60, 11);
  b.box(-48, -60, 96, 60, 3, '#ffc679', ink, 2.5);
  for (let i = 0; i < 5; i++) b.line(-46, -6 - i * 11, 46, -6 - i * 11, '#ca783a', 1.4);
  b.path('M-20 0V-25C-20 -50 20 -50 20 -25V0Z', '#54303a', cream, 5);
  b.path('M-11 -4Q0 -13 13 -5V0H-11Z', '#f08a65');
  b.at(0, -54, () => roof(b, 114, 47, '#db593d', snow));
  b.oval(0, -56, 19, 15, cream, ink, 2);
  b.oval(0, -52, 7, 5, cocoa);
  for (let j = -1; j <= 1; j++) b.oval(j * 8, -61 + Math.abs(j) * 3, 3, 3.5, cocoa);
  for (const x of [-38, 38]) {
    b.box(x - 10, -7, 20, 10, 4, x > 0 ? jade : red, ink, 1.5);
    b.oval(x, -7, 9, 3, x > 0 ? '#7ce1dc' : gold, ink, 1);
  }
}
export function village(b: Brush, s: SeasonType) {
  const snow = s === 'winter';
  b.at(185, 201, () => cottage(b, snow));
  b.at(1040, 204, () => barn(b, snow));
  b.at(524, 247, () => petHome(b, snow));
  b.at(375, 219, () => stool(b, true, snow));
  b.at(875, 258, () => stool(b, false, snow));
  b.at(821, 397, () => stall(b, snow, false));
  b.at(990, 397, () => stall(b, snow, true));
  b.at(632, 488, () => stool(b, true, snow), 0.87);
  b.at(1091, 602, () => barn(b, snow), 0.48);
  for (const [x, y] of [
    [960, 234],
    [906, 234],
    [934, 209],
    [1094, 250],
    [1122, 747],
    [1069, 747],
    [1096, 720],
  ])
    b.at(x, y, () => bale(b));
  b.at(1091, 521, () => {
    b.shade(0, 2, 40, 6);
    for (const x of [-24, 24]) b.oval(x, -5, 10, 10, ink, '#d18b42', 3);
    for (let j = 0; j < 9; j++) b.oval(-27 + j * 7, -28 - Math.sin(j) * 6, 6, 9, cream, cocoa, 1.3);
    b.plank(-37, -27, 74, 17);
    b.line(-36, -15, -52, -30, cocoa, 5);
  });
  // Footbridge across the pond's upper bank, aligned with the western paddock gate.
  for (let j = 0; j < 13; j++) {
    const x = 585 + j * 13;
    b.plank(x, 640 - Math.sin((j / 12) * Math.PI) * 4, 13, 23, '#c68b51');
    if (j % 3 === 0) {
      b.plank(x + 3, 632, 6, 12);
      b.oval(x + 6, 632, 4, 2, cream, ink, 1);
    }
  }
  // Hammock, bench, farm mail and the clothesline
  b.at(264, 272, () => {
    for (const x of [-52, 47]) b.plank(x, -48, 6, 49);
    b.path('M-49 -42Q0 -4 50 -42Q1 22 -49 -42Z', '#fff3db', cocoa, 2);
    b.path('M-46 -39Q0 2 46 -39', null, '#e25941', 4);
  });
  for (const x of [712, 767]) b.plank(x, 243, 7, 30);
  b.plank(702, 240, 81, 13);
  b.plank(700, 256, 85, 9);
  b.plank(140, 225, 7, 47);
  b.box(130, 217, 30, 21, 5, slate, ink);
  b.line(157, 224, 157, 208, ink, 2);
  b.box(157, 206, 10, 7, 1, red, ink, 1);
  for (const u of [1110, 1182]) b.plank(u, 325, 6, 54);
  b.path('M1113 329Q1150 341 1185 329', null, ink);
  for (let i = 0; i < 4; i++) {
    const x = i * 16 + 1119,
      y = 331 + 4 * Math.sin(i);
    b.box(x, y, 13, 18 + i, 1, [cream, '#6ba6be', '#ee8064', cream][i], ink, 1.2);
    b.line(x + 3, y - 2, x + 3, y + 2, ink, 2);
  }
  for (const [x, y] of lamps)
    b.at(x, y, () => {
      b.shade(2, 1, 11, 4);
      b.box(-3, -56, 6, 57, 3, slate, ink, 2);
      b.box(-8, -5, 16, 7, 2, slate, ink, 2);
      b.box(-9, -68, 18, 21, 4, '#ffdf83', ink, 3);
      b.line(-4, -64, -4, -53, glint, 3);
      b.path('M-12 -68L0 -78L12 -68Z', jade, ink, 2);
    });
  fence(b, 87, 778, 493, 11, false, snow);
  fence(b, pen.left, pen.top, 1030, 6, false, snow);
  fence(b, 1146, pen.top, pen.right, 1, false, snow);
  fence(b, pen.left, pen.top, 620, 2, true, snow);
  fence(b, pen.left, 691, pen.bottom, 2, true, snow);
  fence(b, pen.right, pen.top, pen.bottom, 6, true, snow);
  b.at(trough.x, trough.y, () => {
    b.shade(0, 0, 40, 6);
    b.plank(-30, -17, 9, 18);
    b.plank(21, -17, 9, 18);
    b.plank(-39, -32, 78, 23);
    b.oval(0, -32, 37, 8, ink, '#d9a160', 2);
  });
  for (const [x, y] of [
    [82, 256],
    [72, 299],
    [403, 291],
    [1136, 299],
    [1192, 699],
    [766, 480],
    [680, 421],
    [940, 246],
  ])
    b.at(x, y, () => foliage(b, s, x, 'bush'), 0.78);
}
