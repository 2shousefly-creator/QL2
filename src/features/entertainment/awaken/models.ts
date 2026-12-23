import * as T from 'three';
import { SPECS, type Kind, type Side } from './arsenal';
import { Kit } from './mesh';

export const TEAM = [0x05cddd, 0xf3452a];
const ink = 0x18212b, rubber = 0x242b32, steel = 0x586472, edge = 0xb5c1c4, silver = 0xe3e7db;
const gold = 0xffb634, lamp = 0xbbfcff, glass = 0x1f4856, olive = 0x7f8562;
const halfPi = Math.PI / 2;
const signs = [-1, 1];

function barrel(m: Kit, x: number, y: number, base: number, length: number, r: number, pitch = 0) {
  const section = (c: number, pos: number, size: number, radius: number) =>
    m.tube(c, x, y + Math.sin(pitch) * pos, base + Math.cos(pitch) * pos, radius, size, 8, radius, halfPi - pitch);
  section(ink, length * .5, length, r);
  section(steel, length * .18, length * .4, r * 1.55);
  section(edge, length * .36, .07, r * 1.6);
  section(steel, length * .91, length * .2, r * 1.4);
  section(rubber, length * 1.015, .024, r);
}

function infantry(body: Kit, leg: Kit, team: number, armor: number, rocket: boolean) {
  body.plate(armor, 0, .77, 0, .49, .51, .34, 1.15);
  body.box(ink, 0, .61, 0, .52, .11, .4);
  body.plate(olive, 0, .82, -.21, .43, .39, .26);
  body.box(team, 0, .92, -.35, .34, .1, .035);
  body.tube(ink, 0, 1.12, .03, .19, .24, 8);
  body.box(lamp, 0, 1.16, .204, .29, .065, .04);
  body.tube(armor, 0, 1.28, 0, .246, .19, 9, .17);
  body.box(team, 0, 1.38, 0, .11, .016, .29);
  for (const s of signs) {
    body.box(team, s * .28, .96, .03, .155, .17, .23);
    body.box(steel, s * .22, .86, .23, .17, .16, .43, -.4 * s);
    body.box(ink, s * .16, .88, .42, .15, .15, .14);
  }
  if (rocket) {
    body.tube(olive, -.27, 1.12, .12, .124, 1.22, 8, .124, halfPi);
    body.tube(ink, -.27, 1.12, -.44, .14, .18, 8, .14, halfPi);
    body.tube(gold, -.27, 1.12, .76, .13, .26, 8, .028, halfPi);
  } else {
    body.box(ink, -.08, .99, .35, .14, .2, .72);
    body.box(edge, -.08, 1.1, .4, .08, .05, .21);
    barrel(body, -.08, 1, .55, .39, .044);
  }
  leg.box(armor, 0, -.2, 0, .17, .46, .2);
  leg.box(ink, 0, -.45, .04, .19, .16, .3);
}

function vehicle(m: Kit, t: Kit, kind: Kind, team: number, armor: number) {
  const light = kind === 'scout', track = kind === 'tank' || kind === 'guns';
  const w = light ? 1.23 : 1.78, d = light ? 1.86 : 2.52;
  m.plate(rubber, 0, .38, 0, w * .9, .45, d, .96);
  m.plate(armor, 0, .67, 0, w, .48, d, .81);
  m.plate(steel, 0, .69, d * .41, w * .75, .2, .46, .84, 0, .41);
  for (const s of signs) {
    const x = s * (w / 2 - .1);
    if (track) {
      m.plate(rubber, x, .32, 0, .42, .6, d * 1.02, .95);
      m.box(armor, x, .67, 0, .46, .12, d * .94);
      for (let i = -2; i <= 2; i++) {
        m.tube(steel, x + s * .198, .3, i * .45, .198, .08, 8, .19, 0, halfPi);
        m.box(i === 1 ? team : armor, x + s * .19, .55, i * .45, .12, .36, .4);
        m.box(i === 1 ? team : steel, x, .75, i * .45, .34, .054, .4);
      }
    } else {
      for (const pos of light ? [-.31, .31] : [-.35, -.05, .33]) {
        m.tube(rubber, x, .32, pos * d, .32, .36, 10, .32, 0, halfPi);
        m.tube(steel, x + s * .177, .32, pos * d, .19, .06, 8, .14, 0, halfPi);
      }
    }
    m.box(team, s * w * .28, .928, d * .28, .13, .043, .54, -.19 * s);
    m.box(lamp, s * w * .32, .68, d * .49, .21, .095, .08);
    m.box(0xff5432, s * w * .32, .63, -d * .48, .18, .1, .07);
  }
  for (let j = 0; j < 4; j++) m.box(ink, 0, .921, -d * .405 + j * .09, w * .45, .035, .06);
  if (light) {
    m.plate(glass, 0, 1, .06, .98, .32, .78, .7);
    m.box(team, 0, 1.18, .06, .76, .06, .55);
    m.tube(ink, -.36, 1.38, -.57, .024, .96, 5);
    t.box(ink, 0, 1.29, .1, .28, .21, .53);
    barrel(t, 0, 1.31, .35, .52, .048);
    return;
  }
  t.tube(ink, 0, .96, 0, .61, .18, 12);
  t.plate(armor, 0, 1.22, -.05, 1.44, .46, 1.43, .76);
  t.plate(team, 0, 1.467, -.18, 1.04, .044, .49, .94);
  t.tube(steel, .23, 1.53, -.22, .26, .11, 10, .21);
  t.box(lamp, -.28, 1.47, .22, .27, .09, .12);
  t.tube(ink, .48, 1.73, -.48, .022, .95, 5);
  if (kind === 'aa') {
    for (const s of signs) {
      t.box(team, .57 * s, 1.37, .07, .28, .46, 1);
      barrel(t, s * .57, 1.43, .43, .94, .068, .3);
    }
    t.box(edge, 0, 1.83, -.49, .77, .38, .085, 0, .3);
  } else {
    const artillery = kind === 'guns';
    t.plate(steel, 0, 1.26, .57, .59, .42, .58);
    barrel(t, 0, 1.28, .6, artillery ? 2.23 : 1.58, artillery ? .121 : .096, artillery ? .48 : .035);
    for (const s of signs) {
      t.box(team, .644 * s, 1.21, -.34, .15, .26, .49);
      t.box(steel, .667 * s, 1.28, .19, .17, .24, .39);
    }
  }
}

function aircraft(m: Kit, rotor: Kit, team: number, armor: number, heli: boolean) {
  m.plate(armor, 0, .65, .22, 1.05, .75, 2.68, .64);
  m.plate(glass, 0, .9, .79, .83, .53, 1.29, .63, 0, .19);
  m.box(lamp, 0, .85, 1.43, .33, .073, .066);
  m.box(team, 0, 1.145, -.21, .56, .08, .49);
  for (const s of signs) {
    const span = heli ? 1.35 : 1.99;
    m.plate(armor, span * .55 * s, .58, 0, span, .16, heli ? .61 : .93, .85, .32 * s);
    m.box(team, span * .85 * s, .67, -.12, .26, .07, heli ? .53 : .89, .32 * s);
    m.tube(steel, span * .77 * s, .39, .06, .16, 1.11, 8, .16, halfPi);
    m.tube(ink, span * .77 * s, .39, .64, .14, .1, 8, .14, halfPi);
    m.tube(gold, span * .77 * s, .39, .69, .068, .11, 6, .012, halfPi);
    if (heli) {
      m.box(ink, s * .47, .07, .2, .09, .09, 2);
      for (const z of [-.43, .89]) m.box(steel, s * .38, .29, z, .065, .52, .07, 0, 0, s * .36);
    } else {
      m.tube(ink, s * 1.78, .69, -.21, .47, .16, 12);
      m.tube(team, s * 1.78, .79, -.21, .39, .05, 12);
      m.tube(steel, s * 1.78, .825, -.21, .31, .05, 12);
      m.box(armor, s * .56, .76, -1.11, .14, .83, .68, 0, .19, -s * .31);
      m.box(0xff8833, .29 * s, .64, -1.14, .34, .27, .21);
    }
  }
  if (!heli) return;
  m.tube(armor, 0, .85, -1.65, .116, 2.35, 8, .34, halfPi + .14);
  m.box(team, 0, 1.24, -2.58, .14, .91, .43, 0, -.28);
  m.box(steel, 0, 1.04, -2.22, 1.11, .12, .28);
  m.tube(ink, 0, 1.29, 0, .096, .48, 8);
  rotor.tube(steel, 0, 1.54, 0, .235, .13, 8);
  for (const s of signs) {
    rotor.box(ink, s * 1.28, 1.53, 0, 2.54, .05, .163);
    rotor.box(ink, 0, 1.53, s * 1.28, .163, .05, 2.54);
    rotor.box(gold, s * 2.44, 1.56, 0, .22, .034, .167);
    rotor.box(gold, 0, 1.56, s * 2.44, .167, .034, .22);
  }
}

function building(m: Kit, t: Kit, kind: Kind, team: number, armor: number) {
  const r = SPECS[kind].radius;
  m.plate(steel, 0, .13, 0, r * 2.14, .26, r * 1.86, .96);
  m.plate(ink, 0, .28, 0, r * 2.02, .1, r * 1.78);
  for (const s of signs) {
    m.box(team, s * r * .94, .34, 0, .12, .11, r * .91);
    for (const z of signs) m.box(gold, s * r * .81, .33, z * r * .65, .38, .16, .15, s * z * .73);
  }
  if (kind === 'tower') {
    m.tube(armor, 0, .98, 0, 1.08, 1.43, 8, .68);
    m.tube(team, 0, 1.58, 0, .83, .21, 8);
    m.tube(ink, 0, 1.81, 0, .99, .25, 10);
    t.plate(armor, 0, 2.26, -.18, 1.9, .76, 1.71, .72);
    t.box(team, 0, 2.66, -.33, 1.22, .09, .42);
    t.tube(steel, 0, 2.78, -.33, .34, .23, 9);
    t.box(lamp, 0, 2.45, .57, .49, .15, .2);
    for (const s of signs) barrel(t, .47 * s, 2.34, .49, 1.42, .11, .15);
    return;
  }
  if (kind === 'yard') {
    // Open repair bays, travelling crane and counterweight.
    m.plate(steel, 0, .6, 0, 3.38, .54, 2.72);
    for (const s of signs) {
      m.box(armor, s * 1.24, 1.11, .06, .83, 1.39, 2.62);
      m.box(team, s * 1.24, 1.83, .06, .57, .09, 2.46);
      m.box(silver, s * 1.24, 1.91, .31, .47, .07, .15);
      m.box(silver, s * 1.24, 1.91, .31, .15, .07, .47);
      m.box(gold, s * .25, 2.06, -.11, .14, 2.73, .29);
    }
    for (let j = 0; j < 6; j++) m.box(gold, 0, .98 + j * .42, -.12, .61, .08, .14);
    t.tube(ink, 0, 3.4, 0, .47, .26, 8);
    t.box(gold, .38, 3.67, 0, 3.32, .33, .32);
    for (let j = -2; j <= 4; j++) t.box(steel, .4 * j, 3.67, 0, .14, .345, .335, 0, 0, .34);
    t.box(ink, -1.21, 3.57, 0, .63, .68, .62);
    t.box(ink, 1.83, 3.01, 0, .05, 1.16, .05);
    t.box(gold, 1.83, 2.4, 0, .21, .29, .21);
    return;
  }
  if (kind === 'airfield') {
    m.tube(steel, -.26, .39, .21, 1.78, .15, 20);
    m.tube(silver, -.26, .485, .21, 1.52, .052, 24);
    m.tube(rubber, -.26, .52, .21, 1.415, .04, 24);
    for (const s of signs) m.box(gold, -.26 + s * .49, .55, .21, .24, .04, 1.67);
    m.box(gold, -.26, .55, .21, 1, .04, .24);
    m.plate(armor, 1.62, 1, -1.1, 1.25, 1.53, 1.58);
    m.plate(glass, 1.62, 1.8, -1.1, 1.28, .48, 1.63);
    m.plate(team, 1.62, 2.09, -1.1, 1.33, .13, 1.7);
    for (let i = 0; i < 7; i++) m.box(lamp, 2.02, .44, .17 + i * .26, .14, .19, .14);
    return;
  }
  if (kind === 'mine') {
    for (const s of signs) {
      m.tube(armor, s * .87, 1.04, .44, .74, 1.5, 12);
      m.tube(team, s * .87, 1.47, .44, .762, .24, 12);
      m.tube(edge, s * .87, 1.93, .44, .75, .33, 12, .42);
      m.tube(steel, s * .87, 2.15, .44, .28, .19, 9);
      m.box(gold, s * .87, .63, -.71, .21, .22, 1.4);
    }
    m.box(steel, 0, 1, -1.08, 2.73, 1.43, .82);
    for (let i = -1; i <= 1; i++) {
      const y = 2.8 + i * .39;
      m.tube(edge, i * .79, y / 2 + .24, -1.08, .35, y, 9, .29);
      m.tube(ink, i * .79, y + .27, -1.08, .32, .12, 9);
      m.tube(gold, i * .79, y, -1.08, .314, .23, 9);
    }
    return;
  }
  const hq = kind === 'hq', factory = kind === 'factory';
  const height = hq ? 2.4 : factory ? 2 : 1.47;
  m.plate(armor, 0, height / 2 + .31, 0, r * 1.8, height, r * 1.52, .92);
  m.plate(ink, 0, height + .35, 0, r * 1.69, .19, r * 1.44, .98);
  m.plate(edge, 0, height + .49, 0, r * 1.65, .13, r * 1.38, .96);
  for (const s of signs) {
    m.box(team, s * r * .61, height + .57, 0, .31, .036, r * 1.16);
    m.box(team, s * r * .63, height * .57, r * .705, .38, height * .9, .35);
    m.box(ink, s * r * .62, height + .66, -r * .31, .72, .26, .99);
    for (let j = -2; j <= 2; j++) {
      m.box(steel, s * r * .62, height + .81, -r * .31 + j * .166, .61, .083, .084);
      m.box(steel, s * r * .86, height * .56, j * .23 * r, .26, height * .95, .19);
    }
    m.box(lamp, s * r * .54, height, r * .765, .21, .11, .21);
  }
  m.box(ink, 0, height * .45 + .3, r * .74, r * .9, height * .89, .21);
  for (let j = 1; j <= 5; j++) m.box(steel, 0, .35 + j * height * .14, r * .786, r * .82, .113, .08);
  m.box(gold, 0, height + .11, r * .764, r * .87, .12, .18);
  if (hq) {
    m.plate(steel, 0, 3.42, -.28, 3.63, 1.13, 3.02, .83);
    m.plate(glass, 0, 3.82, -.28, 3.62, .54, 2.85, .88);
    m.plate(team, 0, 4.15, -.28, 3.67, .18, 2.91, .91);
    m.tube(steel, 0, 4.44, 0, .54, .57, 10, .28);
    t.box(rubber, 0, 5.01, 0, 2.49, .85, .35, 0, -.23);
    t.box(edge, 0, 5.03, .15, 2.31, .72, .12, 0, -.23);
    for (let i = -3; i <= 3; i++) t.box(steel, i * .32, 5.04, .22, .053, .73, .063, 0, -.23);
    t.box(0xff4927, 1.21, 5.48, 0, .141, .16, .14);
    for (const s of signs) {
      m.tube(ink, 2.12 * s, 3.92, -1, .057, 2.81, 6);
      m.tube(gold, 2.12 * s, 5.34, -1, .08, .18, 6);
    }
  } else if (factory) {
    for (const s of signs) {
      m.tube(steel, s * .61, 2.71, -.61, .537, .32, 12);
      m.tube(ink, s * .61, 2.91, -.61, .427, .12, 12);
      for (let j = 0; j < 3; j++) m.box(edge, s * .61, 2.99, -.61, .73, .05, .052, j * 1.04);
      m.box(gold, s * .85, 2.76, .73, .32, .42, 1.12);
    }
    m.box(gold, 0, 3.01, .73, 2, .18, .32);
  } else {
    m.plate(armor, 0, 2.09, 0, 1.89, .32, 2.43);
    m.box(team, 0, 2.27, 0, .4, .055, 1.78);
    m.box(team, 0, 2.27, 0, 1.19, .055, .38);
  }
}

export type Model = { body: T.BufferGeometry; part?: T.BufferGeometry };

function refit(m: Kit, r: number, tier: number, team: number) {
  // Modular side armour at II, sensor masts and illuminated shielding at III.
  for (const s of signs) {
    const x = r * .88 * s;
    for (let j = -1; j <= 1; j++) {
      m.plate(tier === 2 ? steel : silver, x, .77, j * r * .41, r * .28, 1.07, r * .38, .83);
      m.box(team, x, 1.32, j * r * .41, r * .22, .065, r * .29);
    }
    if (tier >= 3) {
      m.tube(ink, x, 1.91, -r * .57, .09, 2.91, 6);
      m.tube(edge, x, 2.59, -r * .57, .18, .91, 8);
      m.tube(team, x, 3.21, -r * .57, .15, .41, 8);
      m.box(lamp, x, 3.5, -r * .57, .21, .14, .21);
      m.box(team, 0, .42, s * r * .87, r * 1.48, .14, .15);
    }
  }
}

export function model(kind: Kind, side: Side, tier: number): Model {
  const body = new Kit(), part = new Kit();
  const armor = side ? [0x99745c, 0xb3674a, 0x613e3b][tier - 1] : [0x507786, 0x44628b, 0x193853][tier - 1];
  const color = TEAM[side];
  if (!SPECS[kind].speed) building(body, part, kind, color, armor);
  else if (kind === 'rifle' || kind === 'rpg') infantry(body, part, color, armor, kind === 'rpg');
  else if (kind === 'heli' || kind === 'drone') aircraft(body, part, color, armor, kind === 'heli');
  else vehicle(body, part, kind, color, armor);
  if (tier > 1) refit(body, SPECS[kind].radius, tier, color);
  const result: Model = { body: body.geometry() };
  if (['hq','yard','tower','tank','scout','aa','guns','rifle','rpg','heli'].includes(kind)) result.part = part.geometry();
  return result;
}
