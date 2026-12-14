import { Brush, glint, cream, ink, jade, red, gold, hex, mix } from './brush';
import { skinColors, breeds, type Look } from '../cozy/companions';
import { RANK_FAMILIES } from '../../../game/rankFamilies';
import { RANK_STEPS } from '../../../game/rankBuilder';
export type Motion = { angle: number; pose: string; happy: boolean; speed: number };
export const workerLook: Look = { outfit: 3, skin: 1, sex: 0, hat: 3, face: 0, hair: 0, autoRain: true };
const hair = '#472930',
  eye = '#312032';
function eyes(b: Brush, gap: number, y: number, h: number, closed: boolean) {
  for (const s of [-1, 1]) {
    b.at(gap * s, y, () => {
      if (closed) b.path('M-2 0 Q0 3 2 0', null, eye, 1.4);
      else {
        b.oval(0, 0, h * 0.66, h, eye);
        b.oval(-h * 0.16, -h * 0.4, h * 0.21, h * 0.25, glint);
      }
      b.oval(s * 1.7, 3.5, 2.6, 1.2, '#ec686270');
    });
  }
}
function hat(b: Brush, id: number, coat: string, uniform = false) {
  if (!id) return;
  const straw = id === 3;
  const f = straw ? '#f1b44f' : coat;
  const w = straw ? 26 : id === 1 ? 20 : 23;
  b.oval(0, 0, w, 5.3, mix(f, ink, 0.29), ink, 1.85);
  if (straw) {
    b.path('M-26 0Q-24 -3 -3 -17Q0 -19 3 -17Q20 -6 26 0Q4 5 -26 0Z', b.wash(-17, 18, '#ffef9e', f), ink, 1.8);
    for (let i = -2; i <= 2; i++) b.line(i * 1.4, -15, i * 8, 0, '#af603864', 1.1);
    b.path('M-20 -3 Q0 0 20 -3', null, '#fff3ae', 1.7);
  } else {
    b.path('M-17 -2Q-17 -17 0 -16Q16 -16 17 -2Q1 3 -17 -2Z', b.wash(-16, 17, mix(f, glint, 0.36), f), ink, 1.7);
    b.path('M-16 -6 Q0 -3 16 -6', null, mix(f, ink, 0.48), 3.2);
    b.path('M-18 -2 Q0 1 18 -2', null, mix(glint, f, 0.32), 1.5);
    if (uniform) {
      b.oval(0, -7, 4, 4, red, ink, 1);
      b.star(0, -7, 3, gold);
    }
  }
}
export function person(b: Brush, look: Look, rank: number, rain: boolean, t: number, m: Motion, worker = false) {
  const { pose, speed, angle } = m,
    walk = speed > 0,
    back = Math.cos(angle) < -0.64,
    side = Math.sin(angle);
  const sit = ['read', 'tea', 'sit'].includes(pose),
    rest = pose === 'nap',
    bend = ['feed', 'stroke', 'tunnel', 'wand', 'water', 'plant', 'harvest', 'pest', 'fertilize', 'rub'].includes(
      pose,
    );
  const skin = hex(skinColors[look.skin]),
    outfit = look.autoRain && rain ? 4 : look.outfit;
  const shirt =
      worker && outfit !== 4
        ? '#358787'
        : ['#527447', '#35855e', '#fff4d4', '#df8454', '#ffbc32', '#588bc0'][outfit],
    pants = outfit === 0 ? '#394e35' : '#385075';
  // One full turn of t is a seamless clip, whatever speed the actor is using.
  const stride = walk ? Math.sin(t) : 0;
  const reach = bend ? (1 - Math.cos(t)) * 0.5 : 0;
  const breath = walk ? 0 : Math.sin(t) * (rest ? 0.48 : 0.95);
  const faceBack = back && !sit && !rest && !bend;
  const top = rest ? -16 : sit ? -21 : bend ? -22 : -28;
  b.at(
    0,
    rest ? -16 : 0,
    () => {
      for (const s of [-1, 1]) {
        const swing = s * stride;
        const lift = walk ? Math.max(0, Math.cos(t) * s) : 0;
        const x = 5 * s + side * swing * 5.6,
          y = top + (sit ? 12 : bend ? 20 : 25) + Math.cos(angle) * swing * 2.8 - lift * 4.5;
        b.box(x - 4, top + 8, 8, Math.max(5, y - top - 7), 3, outfit === 2 ? skin : pants, ink, 1.6);
        b.box(x - 5 + side * 1.5, y - 3, 10, 6, 2.6, '#773f2a', ink, 1.7);
        b.line(x - 2, y - 2, x + 2, y - 2, '#ce9165', 1.2);
      }
      b.at(stride * 1.1 + reach * 1.8, top - Math.abs(stride) * 2.1 + breath + reach * 3.3, () => {
        b.path(
          'M-12 13L-10 -4Q-6 -10 0 -8Q10 -8 11 -3L12 13Q3 17 -12 13Z',
          b.wash(-6, 21, mix(shirt, glint, 0.19), shirt, mix(shirt, ink, 0.26)),
          ink,
          1.85,
        );
        if (outfit === 3) {
          for (const s of [-1, 1]) b.line(s * 7, -4, s * 5, 7, pants, 3.2);
          b.box(-8, 2, 16, 13, 3, pants, ink, 1.4);
          b.box(-5, 6, 10, 6, 2, '#537499');
          for (const s of [-1, 1]) b.oval(s * 5, 4, 1, 1, gold);
        } else {
          b.line(-10, 11, 10, 11, ink, 2.7);
          if (!faceBack) {
            b.box(-2, 9, 4, 4, 1, gold);
            if (outfit === 0) {
              const n = RANK_FAMILIES.find((f) => f.id === RANK_STEPS[rank]?.familyId)?.badge.symbolCount ?? 1;
              b.box(1, 1, 9, 5, 0.5, red);
              for (let i = 0; i < n; i++) b.oval(3 + 1.8 * i, 3, 0.85, 1, gold);
            } else if (outfit !== 2) b.line(0, -4, 0, 9, mix(shirt, ink, 0.65), 1.3);
          }
        }
        for (const s of [-1, 1]) {
          const raised = (['call', 'throw', 'wave'].includes(pose) && s === 1) || pose === 'stretch';
          b.at(
            s * 10,
            -2,
            () => {
              b.oval(0, 12, 3.8, 4.4, skin, ink, 1.5);
              b.box(-3.7, -2, 7.4, 12, 3, outfit === 2 ? skin : shirt, ink, 1.55);
            },
            1,
            1,
            raised
              ? s * (-2.42 + 0.34 * Math.sin(t * 2))
              : bend
                ? s * (0.72 - 0.56 * reach) - 0.17 * Math.sin(t)
                : sit || pose === 'cuddle'
                  ? s * 0.92
                  : stride * 0.7 * s - s * (0.16 + breath * 0.06),
          );
        }
        const hx = side * 3 + reach * 1.6,
          hy = bend ? -14 + reach * 3 : -17 + breath * 0.48;
        b.at(
          hx,
          hy,
          () => {
            if (look.hair === 2 || look.hair === 3)
              b.oval(
                -side * 13 + (look.hair === 2 ? -9 : 0),
                look.hair === 2 ? 4 : -13,
                8,
                look.hair === 2 ? 13 : 8,
                hair,
                ink,
                2,
                0.25,
              );
            if (look.sex) b.oval(0, -2, 17, 16, hair, ink, 2);
            for (const s of [-1, 1]) b.oval(s * 14, 2, 3.1, 4.1, skin, ink, 1.5);
            b.oval(
              0,
              0,
              15.2,
              14.6,
              faceBack ? hair : b.wash(-13, 28, mix(skin, ink, 0.21), skin, mix(skin, glint, 0.18)),
              ink,
              2.1,
            );
            if (!faceBack) {
              b.at(side * 4, 0, () => {
                eyes(b, 6, 2, look.face === 1 ? 3.2 : 2.65, rest || (!walk && t > 5.73 && t < 6.09));
                b.path(look.face === 2 ? 'M-2 8H2' : 'M-2 7Q0 10 2 7', null, '#833e32', 1.45);
                if (look.face === 2) for (const s of [-1, 1]) b.line(s * 4, -2, s * 8, -3, hair, 1.4);
              });
              b.path(
                look.hair === 1
                  ? 'M-15 2Q-20 -18 1 -18Q19 -15 15 2L9 -8Q-1 0 -11 -2L-10 -6Z'
                  : 'M-15 2C-24 -21 19 -27 15 2L10 -6L6 -3L2 -7L-2 -3L-5 -7L-10 -3L-11 -6Z',
                hair,
                ink,
                1.2,
              );
              b.path('M-10 -9Q-5 -14 1 -13', null, '#926048', 2);
            }
            b.at(0, -6, () => hat(b, outfit === 4 ? 2 : look.hat, outfit === 4 ? shirt : '#607b48', outfit === 0));
          },
          1,
          1,
          rest ? -0.22 : -stride * 0.055 + reach * 0.1 + breath * 0.035,
        );
        if (pose === 'read') b.path('M0 4L-11 1V11L0 14L11 11V1Z', cream, cocoa, 1.7);
        if (pose === 'tea') {
          b.box(-6, 5, 12, 8, 2, glint, ink, 1.4);
          b.oval(0, 5, 6, 2, '#87b04c', cream, 1);
        }
        if (pose === 'water') {
          b.at(
            13,
            8,
            () => {
              b.oval(-7, -1, 5, 5, null, jade, 2);
              b.box(-6, -5, 13, 11, 3, '#4eb1b1', ink, 1.5);
              b.line(7, 0, 16, -5, jade, 4);
            },
            1,
            1,
            reach * 0.64,
          );
          for (let j = 0; j < 4 && reach > 0.35; j++) {
            const drop = ((t / (Math.PI * 2)) * 2 + j / 4) % 1;
            b.oval(29 + drop * 6, 8 + drop * drop * 14, 1.2, 2.2, '#9ae5fc', '#48708a', 0.55);
          }
        }
        if (pose === 'feed' || pose === 'plant' || pose === 'fertilize') {
          b.oval(-7, 10, 8, 5, '#ad6438', ink, 1.4);
          b.oval(-7, 8, 7, 2.5, gold, ink, 1);
          for (let j = 0; j < 5; j++) {
            const grain = (t / (Math.PI * 2) + j * 0.06) % 1;
            if (grain > 0.62) continue;
            b.oval(
              8 + grain * (17 + 4 * j),
              9 - 5 * Math.sin(grain * 6) + grain * 15,
              1.7,
              1.2,
              pose === 'plant' ? '#b6df5e' : gold,
              ink,
              0.6,
            );
          }
        }
        if (pose === 'harvest' || pose === 'sell_eggs') {
          b.box(6, 5 + reach * 4, 17, 10, 3, gold, ink, 1.6);
          for (let j = 0; j < 3; j++)
            b.oval(9 + j * 5, 5 + reach * 4, 3, 4, pose === 'harvest' ? red : cream, ink, 0.8);
        }
      });
    },
    1,
    1,
    rest ? -1.4 : 0,
  );
}
const cocoa = '#713e31';
export function companion(b: Brush, id: number, gear: number, season: string, t: number, m: Motion) {
  const p = breeds[id],
    f = hex(p.coat),
    stripe = hex(p.trim),
    cat = p.kind === 'cat',
    dog = p.kind === 'dog',
    bunny = p.kind === 'rabbit',
    bird = p.kind === 'bird',
    turtle = p.kind === 'turtle';
  const nap = ['nap', 'rest'].includes(m.pose),
    happy = m.happy,
    move = m.speed > 0;
  const side = Math.sin(m.angle),
    back = Math.cos(m.angle) < -0.68,
    step = move ? Math.sin(t) : 0;
  const hop = move && bunny ? Math.max(0, Math.sin(t)) * 8 : Math.abs(step) * 2;
  const breathing = move ? 0 : Math.sin(t) * (nap ? 0.48 : 0.86);
  const size = [0.9, 0.83, 1, 0.97, 0.86, 0.88, 0.85, 0.92, 0.76, 0.81, 0.72, 0.72][id];
  b.at(
    0,
    -13 * size - hop + breathing,
    () => {
      if (!bird && !turtle) {
        b.at(
          -10,
          0,
          () => {
            const tail = cat ? 'M0 3Q-17 4 -11 -11Q-9 -16 -14 -16' : 'M0 2Q-9 4 -12 -7';
            if (bunny) b.oval(-5, 1, 5, 5, glint, ink, 1.5);
            else {
              b.path(tail, null, ink, 7);
              b.path(tail, null, f, 4.6);
              b.oval(cat ? -14 : -12, cat ? -16 : -7, 2.4, 2.5, stripe);
            }
          },
          1,
          1,
          Math.sin(t * (happy ? 3 : 1) - 0.3) * (happy ? 0.68 : 0.23),
        );
      }
      const body = b.wash(-10, 21, mix(f, glint, 0.32), f, mix(f, ink, 0.25));
      for (const s of [-1, 1])
        for (const a of [-1, 1]) {
          if (bird && a === -1) continue;
          b.oval(
            s * (8 + a * 2) + step * a * s * 3,
            (nap ? 7 : 10) - (move ? Math.max(0, Math.cos(t) * s * a) * 3.6 : breathing),
            4,
            3.8,
            bird ? gold : a > 0 ? cream : f,
            ink,
            1.45,
          );
        }
      b.oval(-1, 1, turtle ? 17 : 14, nap ? 8 : 11, turtle ? stripe : body, ink, 1.8);
      if (turtle) {
        for (const j of [-1, 0, 1]) b.oval(j * 9 - 1, j ? 1 : -3, 5, 5, '#a6b446', '#574d2b', 1.5);
        b.line(-13, 6, 9, 6, gold, 1.2);
      } else if (bird) {
        for (const s of [-1, 1])
          b.at(
            s * 9,
            -2,
            () => b.oval(3 * s, 3, 6, 10, '#39a798', ink, 1.5),
            1,
            1,
            s * (move ? 1 + Math.sin(t * 2) * 0.68 : 0.38),
          );
      } else {
        b.oval(4, 3, 8, 6, cream);
        if ([4, 5, 6].includes(id))
          for (let j = 0; j < 3; j++) b.oval(j * 6 - 10, -5, 1.8, 4, stripe, undefined, 1, -0.3);
      }
      if (gear === 7) {
        b.box(-14, -11, 13, 16, 3, '#b66536', ink, 1.5);
        b.line(-11, -3, -4, -3, gold, 3);
      }
      if ([1, 2, 3, 6, 8, 9].includes(gear))
        b.box(-8, -2, 22, 7, 3, gear === 1 ? jade : gear === 6 ? gold : red, ink, 1.4);
      if (gear === 8 || gear === 9) b.oval(4, 6, 3, gear === 8 ? 2.6 : 3.5, gold, ink, 1.2);
      if (gear === 2) b.path('M-8 1L-17 7L-15 1L-21 -1L-9 -3Z', red, ink, 1.3);
      const dip = ['sniff', 'feed', 'drink', 'groom'].includes(m.pose) ? 8 + Math.sin(t * 2) * 2 : 0;
      b.at(
        turtle ? 14 : Math.abs(side) * 9,
        turtle ? 2 : (nap ? -2 : -11) + dip + Math.sin(t - 0.7) * 0.7,
        () => {
          for (const s of [-1, 1]) {
            if (turtle || bird) break;
            const floppy = id === 2 || id === 9;
            b.at(
              s * 8,
              -8,
              () => {
                if (bunny || floppy) {
                  b.oval(0, -7, 5.1, bunny ? 13 : 9, f, ink, 1.8);
                  b.oval(0, -7, 2.6, bunny ? 10 : 6, '#f3998b');
                } else {
                  b.path('M-6 1L-3 -11Q0 -15 4 -9L6 3Z', id === 6 && s === 1 ? stripe : f, ink, 1.8);
                  b.path('M-3 0L0 -9L4 1Z', '#f58d85');
                }
              },
              1,
              1,
              s * ((floppy ? 2.72 : bunny ? 0.24 : 0.45) + Math.sin(t - 0.86 + s * 0.4) * (move ? 0.18 : 0.09)),
            );
          }
          b.oval(0, 0, 14, 12.6, b.wash(-12, 27, mix(f, glint, 0.27), f, mix(f, ink, 0.06)), ink, 1.85);
          if (id === 3 || id === 1) b.path('M-12 0Q-6 0 0 -9Q6 0 12 0Q11 12 0 11Q-11 12 -12 0', cream);
          if (id === 4 || id === 5)
            for (let i = -1; i <= 1; i++) b.oval(i * 4, -9, 1.1, 3, stripe, undefined, 1, i * 0.35);
          if (id === 6) {
            b.oval(-7, -6, 6, 5, '#ec903b');
            b.oval(7, -6, 5, 5, stripe);
          }
          if (bird) b.leaf(1, -11, 7, 10, 0.3, gold);
          if (!back || nap)
            b.at(3 * Math.abs(side), 0, () => {
              if (!bird && !turtle) b.oval(0, 5.6, 7.3, 4.9, cream);
              eyes(b, turtle ? 5 : 6, 0.2, 2.35, nap || m.pose === 'stroke' || (!move && t > 5.74 && t < 6.1));
              if (bird) b.path('M-4 3Q0 0 5 3L0 10Z', gold, ink, 1.1);
              else {
                if (!turtle) b.oval(0, 4, dog ? 2.8 : 1.9, dog ? 2 : 1.4, dog ? eye : '#d05552');
                b.path('M-3 6Q-1 8 0 6Q1 8 3 6', null, ink, 1);
                if (happy && dog) b.oval(0, 8, 1.7, 2.3, '#ec786e');
                if (cat)
                  for (const s of [-1, 1])
                    for (const j of [0, 1]) b.line(7 * s, 4 + j * 2, 16 * s, 3 + j * 4, ink, 0.9);
              }
            });
          if (gear === 3) {
            for (const i of [-1, 1]) b.oval(7 + 4 * i, -9, 5, 4, red, ink, 1.1);
            b.oval(7, -9, 2, 2, gold);
          }
          if ([4, 5, 6].includes(gear))
            b.at(0, -7, () => hat(b, gear === 4 ? 3 : 2, gear === 6 ? gold : jade), 0.72);
          if (gear === 10)
            b.flower(
              9,
              -9,
              6,
              (
                { spring: '#ff96af', summer: glint, autumn: '#ff9a37', winter: '#abebf7' } as Record<
                  string,
                  string
                >
              )[season],
            );
        },
        turtle ? 0.69 : 1,
        turtle ? 0.69 : 1,
        happy ? 0.12 * Math.sin(t * 2) : 0.035 * Math.sin(t),
      );
      if (m.pose === 'groom') b.oval(8, -4 + Math.sin(t * 2) * 3, 4, 5, cream, ink, 1.2);
    },
    side < -0.15 ? -size : size,
    size,
    m.pose === 'roll' ? t : 0,
  );
}
