import { box, chevrons, ink, line, oval, poly, ramp, sprite, star, type Ctx } from './paint';

// All modules share the same deck (144 x 62). The outer lips are cosmetic.
const schemes = [
  ['#bbd477', '#728d44', '#405c36', 'A1'],
  ['#f4d79a', '#c69760', '#8c503b', 'B2'],
  ['#9fb8ac', '#5b826f', '#35554b', 'K3'],
  ['#eab565', '#c77838', '#814535', 'HC'],
  ['#91c6d1', '#538899', '#34576b', 'TT'],
  ['#91ae70', '#526e48', '#2d493e', 'CH'],
  ['#ece5c9', '#b4ad88', '#737967', 'TM'],
  ['#fff185', '#ffb128', '#b45e1b', 'VIP'],
];
function windowBay(c: Ctx, x: number, y: number, w: number, h: number, lit = false) {
  box(c, x - 1, y - 1, w + 2, h + 3, '#fff6c68c', 0, 2);
  box(
    c,
    x,
    y,
    w,
    h,
    ramp(c, y, h, ...(lit ? ['#f89b33', '#fff59c'] : ['#15374b', '#397697', '#9ce7eb'])),
    2,
    1,
  );
  poly(c, '#ffffff38', [x + 1, y + 1, x + w * 0.6, y + 1, x + 1, y + h * 0.75]);
  box(c, x + w / 2 - 1, y, 2, h, ink);
  box(c, x, y + h * 0.3, w, 1.5, ink);
  box(c, x - 2, y + h, w + 4, 2, ink);
}
function moduleArt(c: Ctx, k: number) {
  const [hi, mid, lo, code] = schemes[k];
  const gold = k === 7;
  box(c, 3, 5, 138, 54, ramp(c, 6, 52, lo, hi, mid), 2, 2);
  box(c, 4, 7, 136, 9, '#172f3855');
  box(c, 4, 47, 136, 10, lo);
  for (let j = 0; j < 11; j++) box(c, 8 + j * 12, 13, 1, 41, '#172d341c');
  for (const x of [5, 131]) {
    box(c, x, 7, 8, 49, lo, 1.5);
    box(c, x + 1, 10, 2, 43, hi);
    for (const y of [14, 50]) oval(c, x + 4, y, 1.4, 1.4, '#fbdea1');
  }
  // Recessed rolling doors and individually braced supply crates.
  if (k === 2 || k === 3) {
    for (const x of k === 2 ? [18, 75] : [17]) {
      box(c, x, 15, 51, 41, ink, 1, 2);
      box(c, x + 3, 18, 45, 36, ramp(c, 18, 36, '#3a545c', '#9daba4'));
      for (let y = 19; y < 53; y += 5) line(c, '#203843', 1, x + 3, y, x + 48, y);
      chevrons(c, x + 3, 14, 4, 5);
      box(c, x + 19, 42, 12, 3, ink);
    }
    if (k === 3) windowBay(c, 81, 17, 39, 20);
    for (const x of k === 2 ? [16, 34] : [74, 92, 110]) {
      const y = 38;
      box(c, x, y, 16, 16, '#c78342', 1.7);
      box(c, x + 3, y + 3, 10, 10, '#90502c');
      line(c, '#ffcc76', 2, x + 2, y + 2, x + 14, y + 14);
      line(c, '#ffc970', 2, x + 2, y + 14, x + 14, y + 2);
    }
  } else {
    const balcony = k === 1 || k === 6;
    for (const x of [18, 91]) {
      windowBay(c, x, 17, 35, balcony ? 29 : 23, gold || k === 1);
      if (balcony) {
        box(c, x - 3, 46, 41, 5, lo, 1.5);
        for (let j = 0; j < 7; j++) box(c, x + j * 5.5, 35, 1.7, 12, ink);
        box(c, x - 2, 34, 39, 3, ink);
        box(c, x - 1, 34, 37, 1, '#ffeec2');
      } else {
        box(c, x - 2, 13, 39, 4, gold ? '#e75528' : lo, 1.5, 1);
        box(c, x, 14, 35, 1, hi);
      }
    }
    box(c, 58, 13, 28, 43, lo, 1.5);
    if (k === 4) {
      box(c, 59, 15, 26, 37, '#1f4852');
      for (let j = 0; j < 4; j++) {
        box(c, 61, 18 + 8 * j, 22, 6, ink);
        box(c, 63, 20 + 8 * j, 9, 2, '#4d999e');
        oval(c, 79, 21 + 8 * j, 1.6, 1.6, '#70ffce');
      }
    } else {
      box(c, 61, 24, 22, 32, ramp(c, 22, 33, '#16303a', '#40616a'), 1.5);
      box(c, 71, 25, 2, 30, ink);
      for (const x of [63, 74]) box(c, x, 28, 7, 12, '#8dbbc0');
      box(c, 56, 51, 32, 5, '#a4aea1', 1.5);
      box(c, 58, 51, 28, 1, '#fff3c3');
      box(c, 58, 11, 28, 14, gold || k === 5 ? '#c63821' : ink, 1, 2);
      if (k === 5 || gold || k === 0) star(c, 72, 18, 7);
      else {
        c.fillStyle = '#fff5cc';
        c.font = '900 10px Arial';
        c.textAlign = 'center';
        c.fillText(code, 72, 22);
      }
    }
    if (k === 6) {
      for (const x of [15, 52, 87, 124]) {
        box(c, x, 11, 5, 40, '#ffefc8', 1);
        box(c, x - 1, 11, 7, 4, '#e6c280', 1);
        box(c, x - 1, 47, 7, 5, '#bd9c71', 1);
      }
    }
    if (k === 4) {
      for (const x of [20, 94]) {
        box(c, x, 43, 30, 8, ink, 1, 1);
        for (let i = 0; i < 6; i++)
          box(c, x + 2 + i * 4.5, 48 - (i % 3) * 1.5, 3, 2 + (i % 3) * 1.5, '#75ebe5');
      }
    }
    if (gold) {
      for (const x of [19, 92]) {
        box(c, x, 41, 33, 9, '#994227', 1, 2);
        for (const dx of [7, 16, 25]) star(c, x + dx, 45.5, 4);
      }
    }
    if (k === 5 || gold) {
      for (const x of [16, 117]) {
        poly(c, '#b52523', [x, 8, x + 10, 8, x + 10, 46, x + 5, 42, x, 46], 1);
        star(c, x + 5, 19, 4);
      }
    }
  }
  box(
    c,
    1,
    54,
    142,
    7,
    ramp(c, 54, 7, gold ? '#fffcb1' : '#c8d6bb', gold ? '#de8729' : '#52706c', ink),
    2,
    2,
  );
  box(c, 1, 1, 142, 8, ramp(c, 1, 8, gold ? '#ffe256' : hi, lo), 2, 2);
  box(c, 4, 2, 136, 2, gold ? '#fffad0' : '#fffad8ae');
  for (const x of [3, 117]) chevrons(c, x, 55, 2, 4);
  for (const x of [8, 38, 106, 136]) oval(c, x, 6, 1.4, 1.4, ink);
}

function foundation(c: Ctx) {
  box(c, 4, 6, 136, 55, ramp(c, 6, 51, '#273f45', '#81948a', '#425456'), 2, 3);
  for (let x = 10; x < 137; x += 22) {
    box(c, x, 16, 14, 34, '#263f45', 1, 2);
    box(c, x + 2, 19, 10, 31, '#50635f');
  }
  box(c, 0, 1, 144, 12, ramp(c, 1, 12, '#fff4c9', '#959d8c', '#445759'), 2, 2);
  box(c, 2, 1, 140, 3, '#fff9c8');
  for (const x of [4, 96]) chevrons(c, x, 5, 4, 6);
  box(c, 49, 16, 46, 38, ink, 2, 6);
  poly(c, '#feb42f', [56, 20, 88, 20, 86, 39, 72, 49, 58, 39]);
  poly(c, '#b63622', [59, 22, 85, 22, 83, 37, 72, 45, 61, 37]);
  star(c, 72, 32, 11);
  box(c, 1, 54, 142, 7, '#213740', 2, 2);
}
export const makeDecks = () => [
  sprite(144, 62, foundation),
  ...schemes.map((_, i) => sprite(144, 62, (c) => moduleArt(c, i))),
];
