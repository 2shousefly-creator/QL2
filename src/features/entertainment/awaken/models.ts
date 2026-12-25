import * as T from 'three';
import { SPECS, mounts, type Kind, type Faction } from './arsenal';
import { fittings } from './fittings';
import { antiTank, pillbox, watchtower } from './fortifications';
import { Kit } from './mesh';

const TEAM = { kc: 0xe57373, ld: 0x64b5f6 };
const armorBlue = 0x375879;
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

function infantry(body: Kit, leg: Kit, team: number, armor: number, kind: Kind) {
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
  if (kind === 'owl') {
    // A ghillie cape, a low hood and a long scoped rifle.
    body.plate(olive, 0, .84, -.19, .89, .79, .85, .58);
    for (let j = -2; j <= 2; j++) body.box(j%2 ? 0x9da469 : 0x596944,j*.138,1.16,-.27,.15,.16,.61,j*.12);
    body.tube(olive,0,1.32,0,.315,.17,8,.22);
    barrel(body,-.23,1.08,.06,1.61,.053);
    body.tube(team,-.23,1.23,.52,.084,.43,8,.084,halfPi);
    body.tube(ink,-.23,1.08,1.62,.087,.33,7,.087,halfPi);
  } else if (kind === 'scorpion') {
    body.tube(olive, -.27, 1.12, .12, .124, 1.22, 8, .124, halfPi);
    body.tube(ink, -.27, 1.12, -.44, .14, .18, 8, .14, halfPi);
    body.tube(gold, -.27, 1.12, .76, .13, .26, 8, .028, halfPi);
  } else {
    body.box(ink, -.08, .99, .35, .14, .2, .72);
    body.box(edge, -.08, 1.1, .4, .08, .05, .21);
    barrel(body, -.08, 1, .55, .39, .044);
  }
  if (kind === 'lynx') {
    body.tube(team,0,1.35,0,.246,.09,8,.21);
    body.tube(ink,.18,1.37,-.25,.024,.81,5);
  }
  leg.box(armor, 0, -.2, 0, .17, .46, .2);
  leg.box(ink, 0, -.45, .04, .19, .16, .3);
}

// Paired vertical cells on the rotating Atlas torso or the fixed upper
// fuselage. The missile simulation reads the same outlet coordinates.
function launchers(m: Kit, kind: Kind, team: number, armor: number) {
  const rack = SPECS[kind].airDefense;
  if (!rack) return;
  const {height:y, forward:z, offset} = rack;
  for (const side of signs) {
    const x = side*offset;
    if (kind === 'leviathan') {
      m.tube(steel,x,y-.23,z,.31,.34,8,.28);
      m.tube(team,x,y-.12,z,.286,.09,8);
    } else {
      const h = kind === 'atlas' ? .94 : .62;
      m.plate(ink,x,y-h*.55,z,.58,h,.65);
      m.plate(armor,x,y-h*.46,z,.6,h*.71,.71);
      m.plate(silver,x,y-.108,z,.57,.092,.61);
      m.box(team,x+side*.245,y-h*.44,z,.088,.19,.64);
    }
    m.tube(ink,x,y-.045,z,.217,.11,10);
    m.tube(steel,x,y+.009,z,.155,.037,10);
    m.tube(kind === 'leviathan' ? gold : lamp,x,y+.038,z,.112,.067,8,.038);
  }
}

function walker(m: Kit, t: Kit, team: number, leg: Kit, tube: Kit) {
  const gun = mounts.atlas;
  barrel(tube,0,gun.height,.82,gun.forward-.82,.152);
  for (const s of signs) {
    if (s===1) {
      leg.plate(steel,0,-1.09,.06,.78,.36,1.27);
      leg.plate(silver,0,-.54,-.04,.57,1,.83,.84,0,.21);
      leg.tube(ink,0,-.19,.21,.34,.6,9,.31,0,halfPi);
      leg.plate(team,0,0,.01,.68,.67,.77);
      leg.rod(edge,0,-1,-.46,0,-.08,.11,.108,8);
      leg.rod(ink,0,-1.01,-.45,0,-.55,-.23,.151,8);
    }
    t.plate(silver,.96*s,1.88,-.14,.77,1.37,1.32,.88);
    t.plate(team,.96*s,2.59,-.14,.68,.16,1.08);
    t.plate(ink,.96*s,1.85,.59,.62,.63,.89);
    t.box(lamp,.96*s,2.16,.78,.42,.08,.39);
  }
  m.plate(rubber,0,1.36,0,1.52,.41,.98);
  t.plate(armorBlue,0,2.04,0,1.5,1.2,1.2,1.14);
  t.plate(ink,0,2.6,.09,.97,.48,.83);
  t.tube(team,0,2.87,.09,.39,.16,8,.29);
  t.box(lamp,0,2.6,.52,.72,.19,.12);
  t.tube(lamp,0,2.03,.65,.29,.12,10,.2,halfPi);
}

function vehicle(m: Kit, t: Kit, kind: Kind, team: number, armor: number) {
  const light = kind === 'coyote';
  const track = SPECS[kind].group === 1 && !light || SPECS[kind].gun === 'howitzer';
  const compact = kind === 'armadillo';
  const w = light ? 1.23 : compact ? 1.52 : 1.78, d = light ? 1.86 : compact ? 2.15 : 2.52;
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
  if (kind === 'porcupine') {
    for (const s of signs) {
      t.plate(steel, .68*s,1.58,0,.64,.53,1.56,.94,0,-.54);
      for (const j of signs) {
        t.tube(ink,.68*s+j*.155,1.63,.17,.151,1.66,7,.15,halfPi-.54);
        t.tube(gold,.68*s+j*.155,2.09,.93,.147,.37,7,.01,halfPi-.54);
      }
      t.box(team,.96*s,1.57,0,.12,.71,1.05,0,-.54);
    }
    t.box(edge,0,1.98,-.73,1.12,.52,.11,0,.3);
    t.box(team,0,2,-.67,.79,.14,.065,0,.3);
  } else if (kind === 'salamander') {
    for (const s of signs) {
      t.tube(ink,.67*s,1.47,0,.35,1.84,10,.35,halfPi);
      t.tube(0xff741b,.67*s,1.47,0,.36,1.29,10,.36,halfPi);
      for (const j of signs) t.tube(steel,.67*s,1.47,.43*j,.38,.16,10,.38,halfPi);
    }
    barrel(t,0,1.4,.35,1.64,.149,.09);
    t.tube(gold,0,1.54,1.94,.27,.46,9,.13,halfPi-.09);
    t.tube(0xff4c0c,0,1.57,2.17,.113,.11,8,.11,halfPi);
  } else {
    const artillery = kind === 'mammoth';
    const siege = kind === 'jaguar';
    if (artillery) {
      for (const s of signs) {
        t.plate(team, .58*s,1.49,-.2,.32,.76,1.6);
        m.box(steel,s*.91,.61,-1.16,.2,.28,1.45,-.62*s,.35);
      }
    }
    if (siege) for (const s of signs) {
      t.plate(olive,s*.64,1.38,-.45,.63,.42,1.16,.9,.19*s);
      t.box(gold,s*.62,1.61,-.58,.5,.06,.16,.19*s);
    }
    if (kind === 'armadillo') t.tube(team,0,1.57,0,.55,.21,8,.41);
    t.plate(steel,0,1.26,.57,.59,.42,.58);
    if (siege) for (const s of signs) barrel(t,s*.26,1.32,.49,1.98,.122,.035);
    else barrel(t,0,1.28,.6,artillery ? 2.83 : 1.37,artillery ? .175 : .096,artillery ? .57 : .035);
    for (const s of signs) {
      t.box(team, .644 * s, 1.21, -.34, .15, .26, .49);
      t.box(steel, .667 * s, 1.28, .19, .17, .24, .39);
    }
  }
}

function aircraft(m: Kit, rotor: Kit, team: number, armor: number, kind: Kind) {
  const heli = SPECS[kind].group === 3;
  const heavy = kind === 'leviathan';
  if (heavy) {
    m.plate(armor,0,.53,-.3,1.62,1.02,3.24,.86);
    for (const s of signs) {
      m.plate(steel,s*.97,.68,-.09,.74,.97,2.56,.77);
      m.box(team,s*.97,1.18,-.14,.45,.08,1.74);
      m.plate(armor,s*1.61,.74,-.1,1.45,.26,1.06,.95,.24*s);
      m.plate(rubber,1.68*s,.66,0,.84,.81,1.81);
      for (const j of signs) for (const h of signs)
        m.tube(h>0 ? gold : team,1.68*s+j*.17,.66+h*.17,.93,.14,.29,8,.045,halfPi);
      barrel(m,s*.73,.61,1.1,.91,.089);
    }
  }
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
      m.plate(armor,s*1.06,.64,-.37,1.96,.19,1.17,.78,.69*s);
      m.box(team,s*1.31,.77,-.52,1.63,.07,.22,.67*s);
      m.plate(edge,s*.4,.81,1.08,.41,.18,.89,.82,.4*s);
      m.tube(armor,0,.65,1.7,.286,.93,8,.031,halfPi);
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

// Liên Đoàn infantry wear sealed power frames. Broad shoulders, helmet
// crests and the weapon pack remain distinct under the overhead camera.
function exo(body: Kit, leg: Kit, team: number, armor: number, kind: Kind) {
  body.plate(ink,0,.63,0,.43,.32,.36,.94);
  body.plate(silver,0,.94,0,.53,.48,.44,1.19);
  body.plate(armor,0,.99,.18,.48,.33,.2,1.1);
  body.box(lamp,0,1.02,.288,.24,.046,.03);
  body.plate(ink,0,1.26,.05,.42,.34,.41,.8);
  body.plate(team,0,1.41,.01,.48,.17,.54,.63);
  body.box(lamp,0,1.28,.264,.31,.073,.048);
  for (const s of signs) {
    body.plate(team,s*.32,1.06,0,.27,.33,.53,.68,.15*s);
    body.plate(steel,s*.28,.84,.25,.19,.19,.41,.87,-.31*s);
    body.box(silver,s*.184,1.26,.09,.09,.27,.25);
  }
  if (kind === 'ares') {
    // Offset forearm shield and under-barrel grenade cup.
    body.plate(armor,.32,.88,.41,.36,.62,.19,.74,-.35);
    body.box(lamp,.31,.96,.517,.22,.068,.029,-.35);
    body.plate(ink,-.24,1.04,.43,.21,.25,.72,.9);
    body.box(team,-.24,1.15,.55,.14,.09,.35);
    barrel(body,-.24,1.05,.73,.32,.045);
    body.tube(steel,-.24,.91,.74,.091,.29,7,.082,halfPi);
    body.plate(steel,0,.97,-.31,.44,.57,.27);
  } else if (kind === 'tyr') {
    body.plate(armor,0,.93,-.26,.92,.69,.54,.72);
    for (const s of signs) {
      body.plate(silver,.405*s,1.35,.04,.34,.39,1.18,.81);
      body.box(team,.405*s,1.56,.01,.28,.074,.87);
      body.tube(ink,.405*s,1.35,.66,.142,.14,8,.142,halfPi);
      body.tube(lamp,.405*s,1.35,.74,.079,.047,8,.045,halfPi);
      for (let j=0;j<3;j++) body.box(steel,.405*s,1.6,-.31+j*.135,.29,.042,.055);
    }
  } else {
    body.plate(steel,0,.86,-.32,.95,.74,.34,.76);
    for (const s of signs) {
      body.tube(ink,.29*s,1.01,-.32,.213,.94,8);
      body.tube(0xff7923,.29*s,1.01,-.32,.222,.56,8);
      body.tube(gold,.29*s,1.48,-.32,.16,.16,8,.07);
      body.box(ink,s*.47,.83,.08,.07,.1,.7);
    }
    body.box(gold,0,1.26,.29,.38,.12,.065);
    barrel(body,0,.92,.29,.87,.123);
    body.tube(0xff7022,0,.92,1.2,.184,.3,8,.073,halfPi);
  }
  leg.plate(armor,0,-.21,0,.205,.46,.23,.9);
  leg.box(silver,0,-.26,.105,.185,.22,.12);
  leg.plate(ink,0,-.45,.06,.218,.16,.35);
}

function chassis(m: Kit, t: Kit, kind: Kind, team: number, armor: number) {
  const scout = kind === 'heimdall', artillery = kind === 'apollo', flak = kind === 'artemis';
  const w = scout ? .79 : kind === 'mars' ? .92 : 1.06;
  const d = scout ? 1 : kind === 'mars' ? 1.13 : artillery ? 1.5 : 1.29;
  // Split running gear with a recessed spine. Rear engines sit behind the
  // turret on the tracked vehicles and between the pods on the rocket carrier.
  m.plate(ink,0,.39,0,w*1.5,.44,d*1.8,.96);
  m.plate(armor,0,.64,0,w*1.52,.47,d*1.89,.75);
  m.plate(silver,0,.72,d*.67,w*1.23,.33,d*.51,.56,0,.17);
  m.box(glass,0,.9,d*.64,w*.84,.08,.27);
  for (const s of signs) {
    if (scout || artillery) {
      const axles = scout ? 3 : 4;
      for (let i=0;i<axles;i++) {
        const p = (2*i/(axles-1)-1)*(d-.29);
        m.tube(rubber,s*(w-.19),.29,p,.29,.36,9,.29,0,halfPi);
        m.tube(edge,s*(w-.012),.29,p,.16,.055,8,.13,0,halfPi);
      }
      m.plate(silver,s*w*.77,.72,0,w*.48,.29,d*1.93,.77);
      m.box(team,s*w*.77,.89,0,.18,.07,d*1.63);
    } else {
      for (const end of signs) {
        const x = s*w*.78, z = end*d*.519;
        m.plate(rubber,x,.31,z,.44,.59,d*.9);
        m.plate(silver,x,.63,z,.49,.44,d*.95,.86);
        m.box(team,x,.868,z,.22,.066,d*.74);
        for (let j=-1;j<=1;j++) m.box(steel,x+.216*s,.37,z+j*.27,.078,.38,.16);
      }
      m.box(lamp,s*w*.81,.52,0,.29,.14,.18);
    }
    m.box(lamp,s*w*.61,.72,d*.921,.26,.084,.1);
    m.box(0xff662f,s*w*.59,.48,-d*.944,.23,.11,.06);
  }
  for (let i=-2;i<=2;i++) m.box(steel,i*.144,.891,-d*.72,.088,.07,.37);
  m.tube(ink,0,.91,0,w*.63,.19,10);
  if (artillery) {
    // A hinged 5 by 2 rack, with a visible warhead in each launch tube.
    for (const s of signs) {
      m.plate(armor,s*.91,1.18,0,.22,.83,.69,.77);
      m.tube(team,s*.96,1.5,0,.23,.22,10,.2,0,halfPi);
      m.box(edge,s*.61,.95,-1.16,.41,.31,.46);
    }
    t.plate(steel,0,1.5,0,1.86,.82,1.91,.96);
    for (let row=0;row<2;row++) for (let j=-2;j<=2;j++) {
      const x = j*.34, y = 1.33+row*.34;
      t.tube(ink,x,y,.05,.164,2.01,8,.164,halfPi);
      t.tube(silver,x,y,1.061,.14,.11,8,.12,halfPi);
      t.tube(gold,x,y,1.181,.116,.19,8,.022,halfPi);
      t.tube(rubber,x,y,-.97,.13,.12,8,.13,halfPi);
    }
    for (const s of signs) t.box(team,0,1.932,s*.56,1.72,.065,.24);
    for (let i=-2;i<=2;i++) t.box(edge,i*.34,1.92,0,.065,.067,.81);
    return;
  }
  if (flak) {
    t.tube(armor,0,1.17,0,.92,.39,10,.75);
    for (let i=0;i<6;i++) {
      const x = .76*Math.sin(i*Math.PI/3), z = .76*Math.cos(i*Math.PI/3);
      t.tube(silver,x,1.55,z,.217,1.06,6,.19);
      t.tube(ink,x,2.08,z,.17,.11,6);
      t.tube(lamp,x,2.25,z,.13,.32,7,.016);
    }
    t.tube(team,0,1.91,0,.2,1.16,9);
    t.plate(ink,0,2.47,0,1.09,.18,.51,.99,0,-.41);
    t.box(lamp,0,2.54,.052,.97,.053,.35,0,-.41);
    return;
  }
  if (scout) {
    t.plate(steel,0,1.19,-.13,1.04,.53,1.13,.65);
    t.tube(team,0,1.52,-.16,.39,.18,8,.22);
    for (const s of signs) barrel(t,.24*s,1.27,.26,.75,.063);
    t.tube(ink,0,1.06,.69,.162,.7,8,.23,halfPi);
    t.tube(0xff852c,0,1.06,1.04,.15,.085,8,.11,halfPi);
    return;
  }
  const heavy = kind === 'zeus';
  t.plate(armor,0,1.2,-.11,heavy ? 1.7 : 1.39,.55,1.48,.65);
  for (const s of signs) {
    t.plate(silver,(heavy ? .63 : .48)*s,1.48,-.08,.5,.35,heavy ? 1.85 : 1.22,.69,s*.16);
    t.box(team,(heavy ? .63 : .48)*s,1.685,-.08,.2,.065,.93,s*.16);
    if (heavy) {
      barrel(t,.31*s,1.37,.33,2.14,.123);
      t.box(lamp,.31*s,1.5,1.46,.083,.067,1.4);
      t.plate(steel,.31*s,1.37,2.31,.34,.32,.47,.78);
    }
  }
  if (!heavy) {
    t.plate(silver,0,1.45,0,.76,.35,1.19,.69);
    barrel(t,0,1.29,.52,1.57,.099);
    t.box(ink,0,1.31,2.07,.47,.23,.28);
    t.box(lamp,0,1.32,2.22,.34,.055,.045);
  }
  t.box(glass,0,1.52,-.31,.49,.16,.38);
}

// Valkyrie uses a forked delta, Horus a coaxial scout frame, and Seraphim
// a broad lifting body with four ducted fans and six belly launchers.
function airframe(m: Kit, rotor: Kit, kind: Kind, team: number, armor: number) {
  if (kind === 'valkyrie') {
    m.plate(armor,0,.49,.08,.84,.57,2.8,.67);
    m.tube(silver,0,.48,1.25,.37,1.48,7,.035,halfPi);
    m.plate(glass,0,.84,.44,.54,.41,1.37,.54,0,.22);
    for (const s of signs) {
      m.plate(silver,s*.95,.51,-.08,2.32,.22,1.27,.79,s*-.42);
      m.box(team,s*1.12,.64,.04,1.65,.07,.27,-.42*s);
      m.plate(armor,s*1.77,.58,.46,.34,.33,1.45,.79,s*.06);
      m.box(lamp,s*1.77,.76,.62,.11,.06,.77);
      m.tube(ink,s*.59,.46,-.51,.27,1.75,8,.34,halfPi);
      m.tube(lamp,s*.59,.46,-1.44,.19,.17,8,.09,halfPi);
      m.box(team,s*.71,.98,-.98,.14,1.01,.71,0,.34,-.5*s);
      m.tube(steel,s*1.01,.27,.27,.12,1.33,8,.049,halfPi);
    }
    return;
  }
  if (kind === 'horus') {
    m.plate(armor,0,.62,.2,1.15,.92,2.29,.72);
    m.plate(glass,0,.93,.87,.83,.57,1.21,.69,0,.36);
    for (const s of signs) {
      m.plate(silver,.78*s,.77,-.32,.63,.52,1.56,.81,.21*s);
      m.box(team,.78*s,1.06,-.32,.31,.051,1.06,.21*s);
      m.box(steel,s*.5,.81,-1.31,.18,.23,1.39);
      m.plate(team,s*.5,1.02,-1.89,.15,.9,.53,.86,0,-.29);
      m.box(ink,s*.48,.11,.22,.12,.11,1.67);
      for (const z of [-.38,.77]) m.box(steel,.39*s,.32,z,.1,.46,.094,0,0,.31*s);
      barrel(m,s*.5,.48,.52,.91,.079);
    }
    m.box(armor,0,.81,-1.79,1.38,.13,.35);
    m.tube(steel,0,1.48,-.08,.091,.75,8);
    for (let j=0;j<3;j++) {
      const a = j*Math.PI*2/3;
      rotor.box(ink,Math.sin(a),1.67,Math.cos(a),.18,.054,2,a);
      rotor.box(team,Math.sin(a)*1.83,1.7,Math.cos(a)*1.83,.2,.057,.32,a);
      rotor.box(silver,-Math.sin(a)*.73,1.5,-Math.cos(a)*.73,.14,.055,1.46,a);
    }
    rotor.tube(team,0,1.78,0,.245,.2,8,.16);
    return;
  }
  m.plate(ink,0,.61,-.04,2.15,.88,3.44,.78);
  m.plate(armor,0,1.08,0,2.24,.64,2.94,.76);
  m.plate(glass,0,1.22,1.21,1.32,.63,1.14,.72,0,.3);
  m.tube(team,0,1.53,-.16,.64,.26,10,.53);
  rotor.tube(lamp,0,1.73,0,.36,.21,10,.24);
  for (const s of signs) {
    m.plate(silver,s*1.09,1.04,-.13,.84,.68,3.08,.7,s*.25);
    m.box(team,s*1.1,1.4,-.12,.35,.067,2.46,s*.25);
    m.box(steel,s*1.55,.79,0,1.55,.27,2.78);
    for (const j of signs) {
      m.tube(ink,s*1.86,.98,j*.86,.63,.56,12,.67);
      m.tube(team,s*1.86,1.3,j*.86,.56,.11,12);
      m.tube(glass,s*1.86,1.37,j*.86,.42,.07,10);
      m.tube(lamp,s*1.86,1.42,j*.86,.19,.09,8);
    }
    for (let i=0;i<3;i++) {
      const x = (.52+i*.29)*s;
      m.tube(steel,x,.58,1.39,.143,1.14,8,.12,halfPi);
      m.tube(lamp,x,.58,1.98,.1,.14,7,.047,halfPi);
    }
    barrel(m,s*.35,.61,1.08,.96,.088);
    rotor.box(silver,s*.76,1.81,0,.79,.083,.22);
    rotor.box(team,s*1.13,1.86,0,.23,.1,.24);
  }
}

function building(m: Kit, t: Kit, kind: Kind, team: number, armor: number) {
  const r = SPECS[kind].modelSize / 2;
  m.plate(steel, 0, .13, 0, r * 2.14, .26, r * 1.86, .96);
  m.plate(ink, 0, .28, 0, r * 2.02, .1, r * 1.78);
  for (const s of signs) {
    m.box(team, s * r * .94, .34, 0, .12, .11, r * .91);
    for (const z of signs) m.box(gold, s * r * .81, .33, z * r * .65, .38, .16, .15, s * z * .73);
  }
  const advanced = team === TEAM.ld;
  if (kind === 'super') {
    m.tube(ink,0,.64,0,2.46,.61,14,2.22);
    m.tube(team,0,.95,0,2.16,.18,14);
    m.tube(steel,0,1.08,0,1.97,.23,14);
    m.tube(rubber,0,1.22,0,1.6,.12,14);
    if (advanced) {
      m.tube(lamp,0,1.99,0,.62,1.8,10,.32);
      t.tube(edge,0,3.03,0,.34,.94,18,2.12,.34);
      t.tube(armorBlue,0,3.53,.18,1.91,.07,18,1.9,.34);
      t.tube(lamp,0,3.82,.29,.11,1.42,6,.09,.34);
      t.tube(team,0,4.45,.5,.34,.33,9);
    } else {
      m.tube(ink,0,1.34,0,1.01,.18,20);
      m.tube(0x0d1117,0,1.45,0,.84,.07,20);
      // The complete missile leaves the silo as a separate rigid part.
      t.tube(steel,0,1.31,0,.56,.44,12,.4);
      t.tube(edge,0,2.12,0,.54,1.42,16);
      t.tube(team,0,3.01,0,.546,.45,16);
      t.tube(silver,0,3.54,0,.54,.65,16,.32);
      t.tube(team,0,4.05,0,.32,.4,14,.038);
      for (let j=0;j<4;j++) {
        const a=j*halfPi;
        t.plate(steel,Math.sin(a)*.58,1.73,Math.cos(a)*.58,.109,.71,.62,.32,a);
        t.box(ink,Math.sin(a)*.53,2.25,Math.cos(a)*.53,.071,.89,.053,a);
      }
      for (let j=0;j<12;j++) m.box(j%2 ? ink : gold,Math.sin(j*.5236)*1.19,1.32,Math.cos(j*.5236)*1.19,.56,.09,.21,j*.5236);
      for (const s of signs) {
        m.box(steel,s*1.78,1.63,0,1.21,.35,3.01,0,0,s*.47);
        for (let j=-2;j<=2;j++) m.box(gold,s*1.78,1.81,j*.6,1.15,.06,.19,0,0,s*.47);
      }
    }
    return;
  }
  if (kind === 'runway') {
    for (const s of signs) {
      m.plate(advanced ? armorBlue : rubber,1.35*s,.41,0,2.47,.19,5.13,.97);
      for (let i=-3;i<=3;i++) {
        m.box(silver,1.35*s,.52,i*.66,.11,.04,.39);
        m.box(advanced ? lamp : gold,2.46*s,.53,i*.66,.13,.14,.29);
      }
      for (const j of signs) m.box(team,1.35*s+j*.36,.56,1.55,.23,.06,.95,-.7*j);
    }
    m.plate(armor,0,.79,-2.13,.83,1.02,.91);
    m.plate(glass,0,1.4,-2.13,1.09,.49,1.07);
    m.plate(team,0,1.71,-2.13,1.16,.18,1.09);
    return;
  }
  if (kind === 'sam') {
    m.tube(armor,0,.86,0,1.42,1.04,8,1.1);
    m.tube(team,0,1.29,0,1.19,.17,8);
    t.plate(steel,0,1.72,-.1,1.97,.72,1.75);
    for (const s of signs) {
      const angle = .76;
      t.box(team,s*.63,2.14,0,.82,.74,1.87,0,-angle);
      for (const j of signs) t.tube(ink,s*.63+.19*j,2.22,0,.17,2.13,8,.17,halfPi-angle);
      if (!advanced) for (const j of signs) barrel(t,.63*s+.14*j,1.81,.03,1.64,.062,.48);
    }
    t.box(advanced ? lamp : gold,0,2.47,-.41,.33,.69,.49);
    return;
  }
  if (kind === 'special') {
    m.plate(armor,0,1.13,0,4.52,1.64,4.11,.8);
    m.plate(ink,0,1.98,0,3.78,.31,3.22);
    m.tube(steel,0,2.34,-.18,1.16,.46,10,.96);
    m.tube(team,0,2.62,-.18,.86,.24,10);
    for (const s of signs) {
      m.tube(advanced ? lamp : gold,1.46*s,2.13,0,.25,3.68,8,.25,halfPi);
      for (let j=-1;j<=1;j++) m.tube(steel,1.46*s,2.13,j,.32,.19,8,.32,halfPi);
      m.box(rubber,s*.73,1.14,1.98,1.41,1.54,.35);
      m.box(team,s*.73,1.99,2.06,1.41,.16,.15);
    }
    return;
  }
  if (advanced && kind === 'hq') {
    // Three suspended command decks around a luminous reactor.
    m.plate(armor,0,1.01,0,5.34,1.26,4.91,.76);
    m.tube(ink,0,2.1,0,1.74,2.5,8,1.3);
    m.tube(lamp,0,2.63,0,1.34,2.67,10,1.08);
    for (let i=0;i<3;i++) {
      const y = 1.54+i*.91, w = 4.65-i*.64;
      m.plate(silver,0,y,0,w,.29,w*.91,.97);
      m.plate(glass,0,y+.34,0,w*.92,.45,w*.82,.81);
      m.plate(team,0,y+.59,0,w*.81,.081,w*.74);
    }
    for (const s of signs) for (const j of signs) {
      m.plate(silver,s*1.93,2.1,j*1.79,.74,3.51,.83,.61,0,j*.13);
      m.plate(team,s*1.93,3.91,j*1.56,.51,.23,.56);
    }
    m.tube(ink,0,4.12,0,.85,.42,10,.74);
    m.tube(lamp,0,4.48,0,.43,.65,8,.19);
    for (let i=0;i<3;i++) {
      const u = Math.cos(i*2.0944), v = Math.sin(i*2.0944);
      t.plate(team,u*.74,4.66,v*.74,.31,1.04,.32,.66);
      t.tube(lamp,u*.74,5.23,v*.74,.09,.24,6);
    }
    return;
  }
  if (advanced && kind === 'yard') {
    m.plate(armorBlue,0,.71,0,3.52,.72,3.21);
    m.tube(ink,0,1.08,0,1.1,.21,8);
    m.tube(lamp,0,1.23,0,.88,.11,8);
    for (const s of signs) {
      m.box(silver,1.17*s,1.61,0,.41,1.81,.51,0,0,s*.28);
      m.tube(team,s*.96,2.42,0,.34,.62,9,.34,halfPi);
      m.plate(armorBlue,1.16*s,2.88,0,.5,1.13,.64);
      t.plate(silver,0,3.45,s*1.23,.87,.24,.69);
      t.box(team,0,3.6,s*1.23,.36,.07,.49);
      for (const j of signs) t.tube(ink,.44*j,3.48,s*1.23,.23,.1,8);
    }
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
    m.plate(armor,-.57,.93,-1.68,2.66,1.25,1.19,.87);
    m.box(ink,-.57,.91,-1.04,2.16,.91,.13);
    for (let i=-3;i<=3;i++) m.box(advanced ? silver : steel,-.57+i*.32,1.59,-1.68,.26,.09,.96);
    m.box(team,-.57,1.46,-1.12,2.32,.11,.08);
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

export type Model = {
  body: T.BufferGeometry; part?: T.BufferGeometry; leg?: T.BufferGeometry;
  tubes?: { geometry: T.BufferGeometry; offset: number };
};

function refit(m: Kit, r: number, tier: number, team: number) {
  // Modular side armour at II, sensor masts and illuminated shielding at III.
  for (const s of signs) {
    const x = r * .88 * s;
    for (let j = -1; j <= 1; j++) {
      m.plate(tier === 2 ? steel : silver, x, .77, j * r * .41, r * .28, 1.07, r * .38, .83);
      m.box(team, x, 1.32, j * r * .41, r * .22, .065, r * .29);
    }
    if (tier >= 4) {
      m.plate(steel,x,2.32,1,.71,4.12,.98);
      m.plate(team,x,4.43,1,.73,.26,1);
      if (tier === 5) {
        m.tube(edge,x,4.92,1,.18,1.23,8,.07);
        m.tube(lamp,x,5.58,1,.14,.17,8);
        m.box(team,0,3.47,s*1.89,3.82,.29,.37);
      }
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

function decorate(m: Kit, kind: Kind, faction: Faction) {
  const r = SPECS[kind].modelSize / 2, h = kind === 'hq' ? 2.4 : kind === 'factory' ? 2 : 1.47;
  if (kind === 'super' || kind === 'runway' || (kind === 'yard' && faction === 'ld')) return;
  for (const s of signs) {
    if (faction === 'ld') {
      m.plate(silver,s*r*.86,.63,0,r*.25,.62,r*1.49,.84);
      m.box(TEAM.ld,s*r*.86,.96,0,r*.19,.071,r*1.15);
      m.box(lamp,s*r*.86,1.01,0,r*.075,.04,r*.79);
      if (kind === 'hq' || kind === 'factory' || kind === 'barracks') {
        m.plate(glass,s*r*.79,h*.65,0,.48,h,1.34*r,.86);
        m.box(lamp,s*r*.79,h*1.16,0,.33,.08,1.12*r);
      }
      if (kind === 'yard') {
        m.box(silver,s*1.51,2.34,0,.24,1.31,.32,0,0,s*.34);
        m.box(TEAM.ld,s*1.04,2.94,0,.91,.27,.32,0,0,-s*.28);
      }
    } else {
      for (let j = -2; j <= 2; j++) m.plate(j%2 ? 0xb59d76 : 0x917758,s*r*.87,.51,j*r*.29,.36,.34,r*.29);
      if (kind === 'barracks' || kind === 'factory') {
        m.box(0x896047,s*r*.39,h+.73,0,.89*r,.14,1.4*r,0,0,-s*.31);
        for (let i=-3;i<=3;i++) m.box(i%2 ? steel : TEAM.kc,s*r*.39,h+.82,i*r*.19,.89*r,.055,.051,0,0,-s*.31);
      }
    }
  }
}

export function model(kind: Kind, faction: Faction, tier: number, neutral = false): Model {
  const body = new Kit(), part = new Kit(), leg = kind === 'atlas' ? new Kit() : null;
  const armor = neutral ? 0x676455 : faction === 'kc' ? [0x946e50,0xa35e42,0x834438,0x743b32,0x542925][tier-1]
    : [0x517699,0x41659b,0x284879,0x213659,0x162b53][tier-1];
  const color = neutral ? gold : TEAM[faction], spec = SPECS[kind];
  const tube = kind === 'atlas' || kind === 'bunker' ? new Kit() : null;
  if (kind === 'tower') {
    if (faction === 'ld') pillbox(body,part,color);
    else watchtower(body,part,color);
  } else if (kind === 'bunker') {
    antiTank(body,part,tube!,faction,color);
  } else if (spec.size) {
    building(body, part, kind, color, armor);
    decorate(body,kind,faction);
  } else if (spec.faction === 'ld') {
    if (spec.group === 0) exo(body,part,color,armor,kind);
    else if (spec.air) airframe(body,part,kind,color,armor);
    else if (kind === 'atlas') walker(body,part,color,leg!,tube!);
    else chassis(body,part,kind,color,armor);
  } else if (spec.group === 0) infantry(body, part, color, armor, kind);
  else if (spec.air) aircraft(body, part, color, armor, kind);
  else vehicle(body, part, kind, color, armor);
  if (kind !== 'tower' && kind !== 'bunker') fittings(body,part,kind,faction,color,armor);
  if (spec.airDefense) launchers(leg ? part : body,kind,color,armor);
  if (tier > 1) refit(body, spec.modelSize / 2, tier, color);
  const result: Model = { body: body.geometry() };
  if (leg) result.leg = leg.geometry();
  if (tube) result.tubes = {
    geometry:tube.geometry(), offset:kind === 'atlas' ? mounts.atlas.offset : mounts.bunker[faction].offset,
  };
  if ((spec.speed && spec.group !== 4) || ['hq','yard','tower','sam','bunker'].includes(kind)
      || kind === 'super') result.part = part.geometry();
  return result;
}
