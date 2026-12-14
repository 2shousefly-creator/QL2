import { Brush, glint, ink, cream, red, jade, gold, TAU, dice, mix, clamp, type XY } from './brush';
import type { AnimalTypeId } from '../farmTypes';
import type { MobileAnimal } from '../mobile/mobileTypes';

const feathers: Record<AnimalTypeId, [string, string, number]> = {
  chicken: ['#fff4cd', '#da883c', 1],
  duck: ['#fffaec', '#357668', 1],
  goose: ['#fff9dd', '#f1e3c7', 1.12],
  quail: ['#b88d60', '#7c5338', 0.78],
  muscovy_duck: ['#414453', '#fff9dc', 1.05],
  turkey: ['#81402d', '#bd5943', 1.13],
  guinea_fowl: ['#62687a', '#486c81', 0.96],
  pheasant: ['#db803a', '#2f635d', 1.04],
  peafowl: ['#23688c', '#2566a7', 1.12],
  ostrich: ['#424056', '#efb993', 1.23],
};
export type Bird = XY & {
  animal: MobileAnimal;
  dir: number;
  seed: number;
  walking: boolean;
  peck: boolean;
  size: number;
};
type Entry = Bird & { next: number; dest: XY; random: () => number; rain: boolean };
export class Flock {
  private flock = new Map<string, Entry>();
  update(animals: readonly MobileAnimal[], t: number, dt: number, rain: boolean, feed: number, reduced: boolean) {
    const ids = new Set(animals.map((a) => a.id));
    for (const id of this.flock.keys()) if (!ids.has(id)) this.flock.delete(id);
    for (const [i, animal] of animals.entries()) {
      let f = this.flock.get(animal.id);
      if (!f) {
        const seed = Array.from(animal.id).reduce((s, c) => (Math.imul(s, 31) + c.charCodeAt(0)) | 0, 17);
        const random = dice(seed);
        const x = 831 + (i % 6) * 54 + random() * 15,
          y = 628 + (Math.floor(i / 6) % 3) * 41 + random() * 13;
        f = {
          animal,
          x,
          y,
          dir: random() > 0.5 ? 1 : -1,
          next: t + random() * 4,
          dest: { x, y },
          walking: false,
          seed: random() * 40,
          size: 1,
          peck: false,
          random,
          rain: false,
        };
        this.flock.set(animal.id, f);
      }
      f.animal = animal;
      f.size = feathers[animal.species][2] * clamp(animal.scale, 0.65, 1.16) * (animals.length > 18 ? 0.78 : 1);
      if (reduced || animal.dead) {
        f.walking = false;
        f.peck = false;
        continue;
      }
      if (f.next < t || rain !== f.rain) {
        const r = f.random;
        f.rain = rain;
        f.dest = rain
          ? { x: 903 + r() * 227, y: 607 + r() * 50 }
          : feed > 0 && r() < 0.21
            ? { x: 820 + r() * 44, y: 603 + r() * 60 }
            : { x: 821 + r() * 322, y: 581 + r() * 171 };
        if (f.dest.x > 1015) f.dest.y = clamp(f.dest.y, 633, 703);
        f.next = t + 5 + r() * 5;
      }
      let dx = f.dest.x - f.x,
        dy = f.dest.y - f.y;
      const d = Math.hypot(dx, dy);
      f.walking = d > 3;
      if (!f.walking) f.peck = Math.sin(t * 1.7 + f.seed) > 0.04;
      else {
        f.peck = false;
        if (Math.abs(dx) > 1) f.dir = dx < 0 ? -1 : 1;
        const k = Math.min(1, (dt * (animal.weak ? 12 : 32)) / d);
        f.x += dx * k;
        f.y += dy * k;
      }
      for (const other of this.flock.values()) {
        if (other === f) continue;
        dx = f.x - other.x;
        dy = f.y - other.y;
        const sep = Math.hypot(dx, dy / 0.82);
        if (sep < 33 * f.size && sep > 0) {
          const k = (Math.min(0.25, dt * 3.5) * (33 * f.size - sep)) / sep;
          f.x += dx * k;
          f.y += dy * k;
        }
      }
      f.x = clamp(f.x, 816, 1150);
      f.y = clamp(f.y, f.x > 1018 ? 622 : 565, f.x > 1021 ? 713 : 762);
    }
    return this.flock.values();
  }
}
export function fowl(
  b: Brush,
  f: Pick<Bird, 'dir' | 'peck' | 'walking' | 'seed' | 'size'> & {
    animal: Pick<MobileAnimal, 'species'> & Partial<MobileAnimal>;
  },
  time: number,
  selected: boolean,
  bounce: number,
) {
  const a = f.animal,
    k = a.species,
    t = time + f.seed;
  const [body, head] = feathers[k],
    duck = k === 'duck' || k === 'muscovy_duck' || k === 'goose';
  const long = k === 'ostrich' || k === 'goose',
    stride = f.walking ? Math.sin(t * 10) : 0;
  const step = long ? 7 : 4;
  const peck = f.peck ? (1 + Math.sin(t * 9)) * 0.5 : 0;
  b.shade(0, 1, 19 * f.size, 6 * f.size);
  if (selected) b.oval(0, 0, 24 * f.size, 9 * f.size, null, '#fff5a5', 2.5);
  b.at(
    0,
    -bounce * 9,
    () => {
      if (a.dead) {
        b.box(-13, -26, 26, 26, 7, '#afa599', ink);
        b.path('M-5 -19L5 -9M5 -19L-5 -9', null, '#67534f', 3);
        b.flower(10, -3, 5, cream);
        return;
      }
      for (const s of [-1, 1]) {
        const x = s * 4 + s * step * stride;
        b.line(s * 4, -11, x, -1, '#984f29', 2.5);
        b.line(x - 1, -1, x + 4, -1, '#f5a338', 3);
      }
      b.at(
        0,
        -(long ? 17 : 13) - Math.abs(stride) * 2,
        () => {
          if (k === 'peafowl' || k === 'turkey') {
            for (let i = -3; i <= 3; i++)
              b.at(
                -9,
                0,
                () => {
                  b.oval(0, -15, 5.4, 15, k === 'turkey' ? '#994832' : '#3f9768', ink, 1.2);
                  b.oval(0, -24, 3, 4, gold);
                  b.oval(0, -24, 1.8, 2.6, k === 'peafowl' ? '#255696' : '#8c4e2b');
                },
                1,
                1,
                i * 0.37 - 0.68,
              );
          } else
            b.path(
              k === 'pheasant' ? 'M-8 5L-40 -5L-10 -5Z' : 'M-7 4L-21 -11L-13 -8L-11 -13L-3 -4Z',
              body,
              ink,
              1.6,
            );
          b.oval(
            0,
            0,
            15,
            duck ? 9 : 11,
            b.wash(-10, 21, mix(body, glint, 0.4), body, mix(body, ink, 0.2)),
            ink,
            1.9,
          );
          b.at(
            -1,
            0,
            () => {
              b.path('M-12 -3Q-6 -8 3 -4 Q8 1 2 5Q-5 9 -12 -3Z', mix(body, head, 0.44), mix(body, ink, 0.48), 1.3);
              if (k === 'guinea_fowl' || k === 'quail')
                for (let j = 0; j < 4; j++) b.oval(j * 3 - 7, j % 2 ? 2 : -2, 1, 1.2, cream);
            },
            1,
            1,
            bounce * Math.sin(t * 18),
          );
          b.at(
            10,
            -4,
            () => {
              const h = long ? -16 : -4;
              if (long) {
                b.line(0, 4, 1, h, ink, 8);
                b.line(0, 4, 1, h, head, 5);
              }
              b.at(1, h, () => {
                b.oval(0, 0, 8, 8, head, ink, 1.7);
                if (k === 'muscovy_duck' || k === 'turkey') b.oval(3, 0, 5, 6, red);
                if (k === 'chicken' || k === 'turkey' || k === 'pheasant') {
                  for (const j of [-1, 0, 1]) b.oval(j * 3, -8, 2.7, j ? 3 : 4.5, red, '#933827', 0.75);
                  b.oval(4, 6, 2.4, 3.5, red);
                }
                if (k === 'peafowl' || k === 'guinea_fowl')
                  for (let i = -1; i <= 1; i++) {
                    b.line(0, -6, i * 4, -12, ink, 1.1);
                    b.oval(i * 4, -12, 1.7, 1.7, jade);
                  }
                b.path(duck ? 'M6 0L16 1Q18 6 6 5Z' : 'M6 -1L14 2L6 5Z', gold, '#864127', 1.35);
                b.oval(2, -1, 2.5, 2.9, glint);
                b.oval(3, -1, 1.65, 2.15, '#352028');
                b.oval(3, -2, 0.6, 0.6, glint);
              });
            },
            1,
            1,
            peck * 1.91,
          );
        },
        1,
        1,
        peck * 0.47 + 0.08 * stride,
      );
    },
    f.dir * f.size,
    f.size,
  );
  if (a.weak && !a.dead) b.text(0, -38, '!', 14, cream, '#b14e38');
  if (a.storedEggs && !a.dead) b.oval(-15, 1, 4, 5.2, glint, '#aa774c', 1.2);
}
