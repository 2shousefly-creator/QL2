import { Brush, ink, cream, glint, mix, dice, TAU, gold } from './brush';
import type { SeasonType } from '../farmTypes';
import { H, W, pondCenter as pool } from './plan';

export const seasons = {
  spring: {
    grass: '#95ce62',
    patch: '#69af55',
    shade: '#296847',
    mid: '#57a846',
    tip: '#b0da51',
    path: '#e4b57a',
    petal: '#ffaeae',
  },
  summer: {
    grass: '#91c657',
    patch: '#69ae49',
    shade: '#245e43',
    mid: '#469746',
    tip: '#a7d856',
    path: '#e5b477',
    petal: '#ffee97',
  },
  autumn: {
    grass: '#cab653',
    patch: '#aa953a',
    shade: '#884330',
    mid: '#da7130',
    tip: '#ffba39',
    path: '#e4a766',
    petal: '#ff9a3e',
  },
  winter: {
    grass: '#e1eff4',
    patch: '#b8d6ee',
    shade: '#23526a',
    mid: '#488489',
    tip: '#ceebfb',
    path: '#dcac80',
    petal: '#fffaff',
  },
};
export function foliage(b: Brush, s: SeasonType, seed: number, kind = 'tree') {
  const rng = dice(seed * 5281),
    p = seasons[s],
    snow = s === 'winter',
    bloom = s === 'spring' && seed % 3 === 0;
  const a = bloom ? '#a24565' : p.shade,
    m = bloom ? '#ed8194' : p.mid,
    l = bloom ? '#ffc7bb' : p.tip;
  const bank = kind === 'bush';
  b.shade(8, 1, bank ? 29 : 42, bank ? 8 : 15);
  if (!bank) {
    b.path(
      'M-18 3 Q-3 -6 -8 -36 L-23 -59 L-15 -61 L-2 -46 L8 -80 L16 -79 L8 -39 L23 -50 L27 -45 Q3 -28 12 -5L21 3 L7 1L1 6 L-6 2Z',
      b.wash(-44, 50, '#613824', '#a96838'),
      ink,
      2.5,
    );
    b.path('M-9 0Q-2 -12 -5 -30 M1 -21L4 -6 M10 -39L18 -44', null, '#e59a4f', 2.1);
  }
  b.at(
    0,
    bank ? -16 : -61,
    () => {
      if (kind === 'pine') {
        for (let i = 0; i < 3; i++)
          b.at(
            0,
            -25 * i,
            () => {
              b.path(
                'M-37 20Q-24 6 -10 -24L0 -48Q13 -4 37 20L26 18Q24 26 10 24L0 30L-13 24L-25 25L-21 18Z',
                b.wash(-31, 61, l, m, a),
                '#294d3b',
                2.5,
              );
              b.path('M-27 11Q-9 -18 0 -43Q3 -23 23 7L6 2L11 10L-7 6L-19 15L-13 3Z', snow ? glint : l);
            },
            1 - i * 0.17,
          );
        return;
      }
      const mass =
        'M-39 9 Q-50 -1 -39 -13 Q-41 -28 -24 -29 Q-16 -47 -1 -39 Q12 -44 22 -32 Q36 -31 36 -16 Q53 -3 39 10 Q39 26 24 24 Q13 38 -1 31 Q-16 40 -28 26 Q-43 26 -39 9Z';
      b.path(mass, b.wash(-38, 69, l, m, a), mix(a, ink, 0.42), 2.6);
      b.clip(mass, () => {
        for (let i = 0; i < 37; i++) {
          const x = rng() * 85 - 42,
            y = rng() * 66 - 38,
            r = 7 + rng() * 10;
          b.oval(x, y, r, r * 0.76, y + x * 0.34 > 6 ? a : m);
          b.oval(x - 1, y - 3, r * 0.95, r * 0.71, y + x * 0.41 > 5 ? mix(a, m, 0.42) : mix(m, l, rng() * 0.63));
        }
        for (let i = 0; i < 83; i++) {
          const x = rng() * 84 - 42,
            y = rng() * 62 - 38;
          b.leaf(
            x,
            y,
            5 + rng() * 4,
            5 + rng() * 6,
            rng() * 2.9 - 1.45,
            x * 0.53 + y > 6 ? m : rng() < 0.2 ? mix(l, glint, 0.45) : l,
            false,
          );
        }
        if (snow)
          b.path(
            'M-47 -13Q-26 -6 -22 -12Q-15 -3 -1 -15Q14 -6 15 -16Q28 -9 44 -23L39 -48H-48Z',
            '#fffffa',
            '#a6c8dd',
            1.3,
          );
      });
      if (!snow && (bloom || bank || seed % 4 === 1))
        for (let i = 0; i < 9; i++) {
          const x = Math.sin(i * 2.4) * (12 + rng() * 23),
            y = Math.cos(i * 2.4) * 22;
          if (bank || bloom) b.flower(x, y, bank ? 6 : 4.8, i % 3 ? glint : p.petal);
          else {
            b.oval(x, y, 5, 5.4, '#f07332', '#8f4a26', 1.3);
            b.oval(x - 1.5, y - 2, 1.7, 1.7, gold);
            b.leaf(x, y - 4, 5, 6, 0.8, '#aada45');
          }
        }
    },
    bank ? 0.69 : 1,
    bank ? 0.45 : 1,
  );
}

export function lake(b: Brush, s: SeasonType) {
  const ice = s === 'winter';
  const shape =
    'M-95 1Q-108 -27 -75 -36C-44 -48 -54 -64 -15 -62Q10 -63 21 -49C44 -39 71 -56 83 -29Q86 -20 96 -10C114 12 91 35 69 37Q55 40 48 52Q33 68 7 59Q-14 54 -37 59C-59 68 -72 51 -74 34Q-75 25 -89 20Q-99 15 -95 1Z';
  b.at(pool.x, pool.y, () => {
    b.path(shape, '#9e6741', ice ? '#fffafa' : '#afdc52', 16);
    b.path(shape, '#906341', '#736131', 6);
    b.at(
      0,
      4,
      () =>
        b.path(
          shape,
          b.wash(-61, 117, ice ? '#64a0c4' : '#277899', ice ? '#90cbdf' : '#3ea9ca', ice ? '#bfe4f4' : '#68d4ce'),
          '#fff8bc',
          2,
        ),
      0.99,
      0.94,
    );
    b.clip(shape, () => {
      const rng = dice(396);
      for (let i = 0; i < 60; i++) {
        const x = rng() * 190 - 95,
          y = rng() * 110 - 48;
        b.line(x, y, x + 4 + rng() * 15, y, i % 3 ? '#cbf9ff75' : '#18719946', rng() * 2 + 0.65);
      }
      if (ice) for (const x of [-78, -52, 44]) b.path('M' + x + ' 55l65 -116l9 0l-65 116Z', '#ffffff55');
    });
    for (const [x, y] of [
      [-92, 21],
      [-82, 33],
      [61, -42],
      [77, -29],
      [-50, -54],
      [71, 36],
    ]) {
      b.oval(x, y, 11, 7, '#717a75', '#505953', 1.8);
      b.oval(x - 2, y - 3, 8, 4, ice ? '#fbffff' : '#b2b7a2');
      for (let i = -1; i <= 1; i++) b.leaf(x + 10, y - 4, 7, 18 + i * 4, i * 0.55, '#58923a');
      b.line(x + 6, y - 3, x + 4, y - 27, '#726437', 1.5);
      b.line(x + 4, y - 21, x + 4, y - 30, '#a55c27', 4);
    }
    for (const [x, y] of [
      [-53, 20],
      [-41, 28],
      [39, -22],
      [62, 14],
      [46, 23],
    ]) {
      b.at(x, y, () => {
        b.path('M0 0L7 -4C-3 -12 -17 -1 -7 4Q7 9 11 -1Z', ice ? '#98cec0' : '#83c954', '#316b57', 1.4);
        if (y === 20 || y === -22) b.flower(-2, -4, 5, '#ffbcd3');
      });
    }
  });
}
export function land(b: Brush, s: SeasonType) {
  const p = seasons[s],
    rng = dice(641),
    winter = s === 'winter';
  b.c.fillStyle = p.grass;
  b.c.fillRect(0, 0, W, H);
  for (let i = 0; i < 470; i++) {
    const x = rng() * W,
      y = rng() * H,
      r = 10 + rng() * 67;
    b.oval(x, y, r, r * 0.51, i % 4 ? mix(p.grass, p.patch, 0.31) : mix(p.grass, glint, 0.17));
  }
  // A warm main street, stepped edges worn by feet and small stones along the shoulders.
  for (const d of [
    'M-9 292 Q264 295 535 292 T1280 291',
    'M181 172V291',
    'M1027 187Q1024 263 1042 291',
    'M552 293Q549 438 550 550T550 876',
    'M557 483H1200',
    'M819 407H985Q1015 404 1015 480',
    'M522 292V222',
    'M375 212V292',
    'M704 480V548',
  ]) {
    b.path(d, null, mix(p.grass, p.patch, 0.91), 54);
    b.path(d, null, '#b98958', 46);
    b.path(d, null, p.path, 42);
  }
  for (const d of ['M0 292H1260', 'M550 294V865', 'M552 482H1197']) b.path(d, null, p.path, 39);
  for (let i = 0; i < 4650; i++) {
    const x = rng() * W,
      y = rng() * H;
    if (
      Math.abs(y - 292) < 22 ||
      (Math.abs(x - 550) < 21 && y > 280) ||
      (x > 552 && x < 1200 && Math.abs(y - 482) < 22)
    ) {
      b.oval(x, y, 1 + rng() * 4, 1.4, i % 2 ? '#f6d093' : '#c28c59');
      continue;
    }
    if (
      (y < 295 && [181, 1028, 522, 375].some((v) => Math.abs(v - x) < 24)) ||
      (x > 782 && x < 1050 && y < 495 && y > 313)
    )
      continue;
    if (i % 4 === 0) {
      const c = i % 3 ? p.patch : mix(p.grass, glint, 0.48);
      b.path('M' + x + ' ' + y + 'l-4 -6l5 3l1 -6l2 6l4 -3l-4 6Z', c);
      if (i % 32 === 0 && !winter) {
        b.flower(x, y - 6, 3.1, i % 64 ? glint : p.petal);
        b.flower(x + 6, y - 2, 2.5, gold);
      }
    } else b.oval(x, y, 1.5 + rng() * 2.5, 0.8 + rng(), i % 3 ? p.patch : mix(p.grass, glint, 0.45));
  }
  // Orchard perimeter and distant rows.
  for (let i = 0; i < 24; i++)
    b.at(i * 58 - 20, 35 + rng() * 17, () => foliage(b, s, i + 6, i % 4 ? 'tree' : 'pine'), 1.16);
  for (const x of [17, 1236])
    for (let i = 0; i < 11; i++)
      if (i !== 3)
        b.at(
          x + rng() * 15,
          i * 83 + 77,
          () => foliage(b, s, i + 11, i % 3 ? 'tree' : 'pine'),
          0.94 + rng() * 0.36,
        );
  for (const [x, y, t] of [
    [98, 223, 1],
    [292, 151, 3],
    [441, 198, 4],
    [611, 175, 5],
    [700, 199, 7],
    [795, 142, 8],
    [1184, 212, 9],
    [109, 799, 13],
    [395, 819, 19],
    [51, 398, 17],
    [649, 801, 14],
  ]) {
    b.at(x, y, () => foliage(b, s, t, t % 4 ? 'tree' : 'pine'), 1.05 + rng() * 0.34);
  }
  for (const [x, y] of [
    [308, 220],
    [441, 248],
    [600, 222],
    [629, 235],
    [779, 241],
    [905, 173],
    [1177, 246],
    [451, 801],
    [704, 789],
    [1207, 549],
    [74, 564],
    [58, 613],
    [1149, 403],
  ])
    b.at(x, y, () => foliage(b, s, x, 'bush'));
  lake(b, s);
  // Shelterbelt of grain beside the kitchen garden.
  for (let i = 0; i < 94; i++) {
    const x = 96 + i * 4.25,
      y = 751 + rng() * 14,
      h = rng() * 18 + 16;
    b.line(x, y, x - 1, y - h, winter ? '#a2baca' : '#987232', 1.4);
    b.leaf(x, y - 2, 6, 15, 0.51, winter ? '#ccddeb' : '#849334');
    b.oval(x - 2, y - h, 2.5, 7, winter ? '#fffefa' : '#ffd455', winter ? '#baccd9' : '#b37832', 1, -0.16);
  }
}

// Continue beyond the interactive field on tall phones and ultrawide screens.
// The repeat includes both halves of every tree that crosses a tile boundary.
export function outskirts(b: Brush, s: SeasonType) {
  const tile = b.c.canvas;
  b.box(0, 0, tile.width, tile.height, 0, seasons[s].patch);
  for (let row = -1; row <= 4; row++) {
    for (let col = -1; col <= 6; col++) {
      const index = ((row + 4) % 4) * 6 + ((col + 6) % 6);
      const x = col * 80 + 38 + (row % 2 === 0 ? 22 : -6),
        y = row * 76 + 45 + Math.sin(index * 5) * 8;
      b.at(x, y, () => foliage(b, s, index, index % 3 ? 'tree' : 'pine'), 1.11);
    }
  }
  b.box(0, 0, tile.width, tile.height, 0, '#294d4936');
}
export function riverside(b: Brush, s: SeasonType) {
  const rng = dice(441),
    bank = seasons[s],
    ice = s === 'winter';
  b.box(0, 0, 480, 169, 0, bank.patch);
  b.box(
    0,
    14,
    480,
    137,
    0,
    b.wash(14, 137, ice ? '#95c1cf' : '#328899', ice ? '#bee1ea' : '#53b8cc', ice ? '#98cadc' : '#57c6b7'),
  );
  for (const y of [13, 149]) {
    b.line(0, y, 480, y, ice ? glint : '#ce965e', 12);
    for (let i = 0; i < 36; i++) {
      const x = i * 13 + 9,
        v = y + rng() * 10 - 4;
      b.oval(x, v, 11, 5, i % 3 ? bank.patch : '#b4a388');
      if (i % 3 === 0) b.oval(x - 1, v - 2, 8, 4, ice ? glint : '#cdc2aa');
      if (i % 5 === 0) for (let j = -1; j <= 1; j++) b.leaf(x, v + 3, 7, 13, j * 0.64, bank.mid);
    }
  }
  for (let i = 0; i < 87; i++) {
    const x = rng() * 444,
      y = 27 + rng() * 108;
    b.line(x, y, x + 6 + rng() * 22, y, i % 3 ? '#ffffff52' : '#265e814f', 0.9 + rng() * 1.6);
  }
  if (!ice) {
    for (const x of [88, 105, 114, 361]) {
      const y = x > 300 ? 47 : 115 + Math.cos(x) * 10;
      b.oval(x, y, 10, 5, '#76b544', '#43845a', 1.5);
      if (x % 2) b.flower(x - 1, y - 3, 5, '#ffbda9');
    }
  }
}
