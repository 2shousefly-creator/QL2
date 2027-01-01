import * as T from 'three';
import type { Shot } from './battle';
import type { Fume } from './plumes';

// Every launcher has a missile of its own: its airframe, its colours, the
// flame of its engine and the smoke it leaves. Airframes are described from
// the side, in shares of their length: 0 is the nozzle and 1 the tip.
type Knot = readonly [at: number, radius: number];
interface Fins {
  // Where the root and the tip of a fin begin and end, and how far it
  // stands off the axis.
  root: readonly [number, number]; tip: readonly [number, number]; span: number;
  color: number;
  // How many there are around the body, and how far that ring is rolled.
  count?: number; roll?: number;
}
// A tube along the outside of the body: an air intake or a ramjet.
interface Pod { from: number; to: number; radius: number; off: number; turn: number; color: number }
interface Airframe {
  body: readonly Knot[];
  paint: readonly (readonly [from: number, to: number, color: number])[];
  fins: readonly Fins[];
  pods?: readonly Pod[];
}
// `long` and `girth`, half the width of its thickest part, are metres. What
// comes out of a tube or a cell is a fifth thinner than its bore; what hangs on
// a rail or a pylon is a slim round of its own.
interface Round extends Airframe { long: number; girth: number }
// `wake` is half the width its smoke goes by, where that is more than its own.
interface Missile extends Round { fume: Fume; wake?: number }

// The curve of a nose from where it leaves the body to its tip.
const nose = (from: number, radius: number, blunt = .5, to = 1): Knot[] =>
  Array.from({ length:9 },(_,i) => [from+(to-from)*i/8,radius*(1-(i/8)**(1.35+blunt))**(.55+.45*(1-blunt))]);
const tube = (radius: number, from = 0): Knot[] => [[from,radius*.82],[from+.025,radius]];

// The trail is white and dense and hardly spreads: from afar it is what shows
// the course of a missile, while the airframe itself is no more than a dash.
// Its motor burns all the way, with a flame longer than the missile itself that
// runs out into the smoke: smoke without fire in it looks fake. The flame is
// about three times as thick as the body and begins at the nozzle.
const smoke = (long: number, size: number, swell: number, life: number, tint: number, opacity: number,
  fire: readonly [long: number, wide: number, tint: number], heat = .3): Fume =>
  ({ back:long*.5, size, swell, life, tint, opacity, heat:heat+.6, fire:{ long:fire[0]*1.5, wide:fire[1], tint:fire[2] } });

// Service colours: olive drab and bare grey for the Resistance, the pale greys
// of the fleet for the Federation, and thin bands that say what is inside.
const OLIVE = 0x59633d, DRAB = 0x6f7350, STEEL = 0x8d9088, SOOT = 0x2a2d27;
const GREY = 0xaab3b9, PALE = 0xd2d8db, SLATE = 0x46525b, INK = 0x20272d;

export const MISSILES = {
  // --- Kháng Chiến
  // The grenade of a shoulder launcher: a swollen warhead on a thin motor.
  rpg: { long:.6, girth:.036, wake:.042, body:[...tube(.032),[.36,.032],[.4,.046],[.46,.05],[.54,.088],[.64,.1],[.72,.088],[.9,.034],[.92,.03],[.985,.028],[1,.012]],
    paint:[[0,.02,SOOT],[.02,.38,0x6a675a],[.38,.47,0x3a3d33],[.47,.91,0x5d6440],[.91,1,STEEL]],
    fins:[{ root:[.02,.065], tip:[-.03,.005], span:.13, color:0x8a8c84 }],
    fume:smoke(.6,.055,.1,.57,0xe6e0d5,1.05,[.8,.1,0xff8a36]) },
  // Two stages: a fat booster with paddle fins behind a slim dart.
  volga: { long:.98, girth:.045, body:[...tube(.066),[.32,.066],[.37,.044],...nose(.78,.044,.2)],
    paint:[[0,.35,0x6d7459],[0,.02,SOOT],[.33,.336,SOOT],[.35,.8,0xa9aca2],[.8,1,0x7d8176]],
    fins:[{ root:[.02,.2], tip:[.02,.15], span:.15, color:0x4a5436 },{ root:[.46,.6], tip:[.44,.5], span:.11, color:0x6d7064 },
      { root:[.8,.86], tip:[.79,.82], span:.07, color:SOOT }],
    fume:smoke(.98,.125,.24,1.32,0xefe8dc,1.8,[2,.2,0xff7a2a],.42) },
  // Four ramjet ducts around a needle of a nose.
  ramjet: { long:.76, girth:.035, body:[...tube(.05),...nose(.68,.05,.05)],
    paint:[[0,.68,0xbdbcae],[0,.02,SOOT],[.64,.646,0x6b3a2a],[.72,1,0x8a8b80]],
    fins:[{ root:[.03,.15], tip:[0,.08], span:.13, color:DRAB },{ root:[.42,.58], tip:[.42,.48], span:.115, color:DRAB }],
    pods:[0,1,2,3].map(i => ({ from:.1, to:.58, radius:.02, off:.058, turn:.35+i*Math.PI/2, color:STEEL })),
    fume:smoke(.76,.09,.2,1.08,0xf0eadf,1.65,[1.7,.155,0xffb052]) },
  // Steered along a wire from the rail over the gun: a fat warhead on a
  // stubby body with four broad wings.
  malyutka: { long:.58, girth:.046, body:[...tube(.075),[.7,.075],[.75,.088],...nose(.77,.088,.05)],
    paint:[[0,.72,0x6b6f4e],[0,.02,SOOT],[.64,.646,SOOT],[.74,1,0x565b43]],
    fins:[{ root:[.04,.28], tip:[.02,.13], span:.19, color:OLIVE }],
    fume:smoke(.58,.055,.1,.6,0xe8e2d7,1.05,[.75,.095,0xff9a48]) },
  // For whatever stands on the ground: thick and grey, with a glass eye.
  kh29: { long:.7, girth:.044, wake:.05, body:[...tube(.066),...nose(.84,.066,.85)],
    paint:[[0,.84,0xc2c3bb],[0,.03,SOOT],[.62,.628,0x8a6a2c],[.84,.94,STEEL],[.94,1,0x16201f]],
    fins:[{ root:[.02,.34], tip:[0,.14], span:.155, color:0xa3a69f },{ root:[.76,.83], tip:[.75,.79], span:.1, color:0x6b6e68 }],
    fume:smoke(.7,.095,.17,.9,0xf0eadf,1.75,[1.4,.155,0xff8e3a]) },
  // A sea skimmer: a grey cigar with folding wings and a scoop below.
  uran: { long:.96, girth:.047, body:[...tube(.05),...nose(.84,.05,.6)],
    paint:[[0,.84,0xa3a7a3],[0,.09,SOOT],[.09,.096,0x5f645f],[.72,.726,0x6b3a2a],[.84,1,0xc4c5bd]],
    fins:[{ root:[.42,.57], tip:[.43,.5], span:.125, color:0x747870 },{ root:[.1,.18], tip:[.08,.13], span:.095, color:0x747870 }],
    pods:[{ from:.3, to:.5, radius:.018, off:.052, turn:-1.3, color:SOOT }],
    fume:smoke(.96,.095,.17,.9,0xefeae0,1.6,[1.35,.15,0xffa24a]) },
  // A suicide drone: two sets of crossed wings and a propeller at the back.
  lancet: { long:.72, girth:.034, body:[[0,.016],[.03,.03],[.09,.046],[.3,.05],...nose(.86,.05,.98)],
    paint:[[0,.03,SOOT],[.03,.86,0x8c918b],[.3,.305,0x5d625d],[.86,1,0x10181c]],
    fins:[{ root:[.56,.66], tip:[.575,.645], span:.42, color:0x7e847d, roll:.72 },{ root:[.1,.19], tip:[.115,.18], span:.34, color:0x7e847d, roll:.72 }],
    fume:{ back:.33, size:.03, swell:.05, life:.24, tint:0xb9bfad, opacity:.14 } },
  // Unguided, from the pods of a helicopter. They come in such numbers that
  // they leave a dash of light and hardly any smoke.
  hydra: { long:.52, girth:.019, wake:.026, body:[...tube(.036),[.74,.036],[.75,.04],...nose(.84,.04,.1)],
    paint:[[0,.02,SOOT],[.02,.74,0x787c66],[.74,.965,0x50563f],[.965,1,STEEL]],
    fins:[{ root:[0,.06], tip:[-.03,.01], span:.12, color:STEEL, count:6, roll:.3 }],
    fume:smoke(.48,.03,.07,.25,0xd6d0c5,.5,[.95,.09,0xff7a34]) },
  // A dogfight missile: double canards in front of large tail wings.
  archer: { long:.64, girth:.024, wake:.03, body:[...tube(.045),...nose(.87,.045,.8)],
    paint:[[0,.87,0xd4d3c9],[0,.025,SOOT],[.5,.507,0x8a6a2c],[.87,.96,STEEL],[.96,1,0x14181a]],
    fins:[{ root:[.02,.2], tip:[0,.1], span:.17, color:0xb4b6ae },{ root:[.72,.79], tip:[.71,.745], span:.125, color:0x6b6e68 },
      { root:[.82,.87], tip:[.82,.845], span:.08, color:0x6b6e68 }],
    fume:smoke(.62,.07,.13,.75,0xf0ebe2,1.6,[1.2,.125,0xff9a44]) },
  // A cruise missile: a cigar with straight wings and a scoop below.
  kalibr: { long:1.15, girth:.052, wake:.056, body:[[0,.026],[.05,.044],[.11,.052],...nose(.87,.052,.7)],
    paint:[[0,.87,0x767c7a],[0,.05,SOOT],[.18,.184,0x4b504e],[.62,.624,0x4b504e],[.87,1,0x646a67]],
    fins:[{ root:[.43,.52], tip:[.445,.51], span:.27, color:0x6d7371, count:2, roll:1.42 },{ root:[.03,.11], tip:[.01,.06], span:.13, color:0x565c5a }],
    pods:[{ from:.3, to:.44, radius:.018, off:.054, turn:-1.2, color:SOOT }],
    fume:smoke(1.15,.115,.22,1.2,0xeee7db,1.7,[1.6,.185,0xffa24a],.36) },
  // --- Liên Đoàn
  // Man-portable: eight wings around the middle and a glass eye.
  javelin: { long:.54, girth:.038, body:[...tube(.056),...nose(.8,.056,.5)],
    paint:[[0,.8,0x40483f],[0,.025,SOOT],[.16,.17,0x7a4e26],[.6,.61,0xa8842e],[.8,.93,0x2c322d],[.93,1,0x4d6a7a]],
    fins:[{ root:[.42,.54], tip:[.38,.43], span:.12, color:INK },{ root:[.02,.1], tip:[-.01,.04], span:.12, color:GREY }],
    fume:smoke(.54,.05,.09,.57,0xf4f5f5,1,[.75,.09,0xffc27a],.2) },
  // A slim dart with long strakes on a short booster.
  aster: { long:1, girth:.05, wake:.062, body:[...tube(.062),[.42,.062],[.47,.036],...nose(.86,.036,.15)],
    paint:[[0,.03,SOOT],[.03,.45,0xb9c0c4],[.24,.246,INK],[.45,.86,PALE],[.8,.806,0x8a6a2c],[.86,1,0x6a757c]],
    fins:[{ root:[.02,.12], tip:[0,.05], span:.125, color:SLATE },{ root:[.53,.8], tip:[.56,.72], span:.07, color:GREY },
      { root:[.475,.525], tip:[.465,.495], span:.085, color:SLATE }],
    fume:smoke(.98,.1,.18,1.05,0xf6f6f5,1.65,[1.7,.17,0xffcf86],.24) },
  // The close defence of a platform: short and pale, two canards.
  ram: { long:.82, girth:.033, wake:.056, body:[...tube(.044),[.85,.044],[.87,.036],...nose(.9,.036,.9)],
    paint:[[0,.025,SOOT],[.025,.85,0xc9ced0],[.34,.344,INK],[.66,.666,0x8a6a2c],[.85,.93,SLATE],[.93,1,0x1b2328]],
    fins:[{ root:[.015,.085], tip:[0,.035], span:.1, color:SLATE },{ root:[.74,.785], tip:[.73,.75], span:.095, color:INK, count:2, roll:.9 }],
    fume:smoke(.76,.085,.14,.78,0xf6f6f4,1.55,[1.25,.145,0xffc173],.24) },
  // Dark and stubby, a glass eye in front.
  hellfire: { long:.52, girth:.031, wake:.034, body:[...tube(.056),...nose(.9,.056,.97)],
    paint:[[0,.9,0x3b4240],[0,.025,SOOT],[.24,.25,0x7a4e26],[.66,.67,0xa8842e],[.9,1,0x4d6a7a]],
    fins:[{ root:[.02,.2], tip:[.02,.12], span:.125, color:0x2b3130 },{ root:[.71,.78], tip:[.7,.74], span:.085, color:0x2b3130 }],
    fume:smoke(.52,.055,.1,.63,0xf2f3f3,1.2,[1,.11,0xffb06a],.2) },
  // An air-to-air missile with a pale radome and wings around the middle.
  amraam: { long:.64, girth:.021, wake:.027, body:[...tube(.04),...nose(.82,.04,.15)],
    paint:[[0,.82,0xb9c0c3],[0,.025,SOOT],[.2,.206,0x7a4e26],[.66,.666,0xa8842e],[.82,1,0xdcdfdf]],
    fins:[{ root:[.02,.11], tip:[0,.045], span:.155, color:0x8a949a },{ root:[.47,.58], tip:[.47,.5], span:.135, color:0x8a949a }],
    fume:smoke(.62,.062,.115,.69,0xf6f6f6,1.55,[1.25,.115,0xffcf8e],.2) },
  // A guided barrage rocket: a plain grey pipe with small canards behind the tip.
  gmlrs: { long:1.2, girth:.05, wake:.07, body:[...tube(.047),...nose(.86,.047,.1)],
    paint:[[0,.02,SOOT],[.02,.86,0xc6c9bd],[.3,.303,0x6b7068],[.56,.566,0xa8842e],[.86,1,0x6f7569]],
    fins:[{ root:[0,.075], tip:[-.02,.03], span:.1, color:0x6f7569 },{ root:[.89,.93], tip:[.87,.895], span:.07, color:INK }],
    fume:smoke(1.16,.13,.23,1.26,0xf7f5f1,1.8,[1.95,.215,0xffa65a],.36) },
  // The fleet's shield: long strakes and a dark radome.
  standard: { long:.98, girth:.046, wake:.048, body:[...tube(.05),[.2,.05],[.23,.056],...nose(.84,.056,.15)],
    paint:[[0,.025,SOOT],[.025,.84,0xd3d7d8],[.2,.206,INK],[.72,.726,0xa8842e],[.84,1,0x8d979c]],
    fins:[{ root:[.27,.68], tip:[.31,.6], span:.082, color:GREY },{ root:[.02,.12], tip:[-.01,.05], span:.12, color:SLATE }],
    fume:smoke(.98,.1,.18,.99,0xf6f6f5,1.65,[1.65,.16,0xffcb80],.24) },
  // --- What drops or swims
  // Torpedoes on their way from the tube to the water.
  eel: { long:1.1, girth:.05, body:[[0,.012],[.06,.02],[.2,.05],...nose(.88,.05,.97)],
    paint:[[0,.08,0xa07a3c],[.08,.88,0x46503a],[.68,.686,0x2f3728],[.88,1,0x20241f]],
    fins:[{ root:[.08,.18], tip:[.07,.12], span:.075, color:0x3c4429 },{ root:[.01,.035], tip:[.005,.03], span:.055, color:0xd19a48, roll:.2 }],
    fume:{ back:.55, size:.1, swell:.2, life:.3, tint:0xf2fbff, opacity:.3 } },
  mark: { long:.74, girth:.044, body:[[0,.02],[.05,.03],[.16,.058],...nose(.9,.058,.97)],
    paint:[[0,.07,0xa07a3c],[.07,.9,0x4c5a62],[.32,.325,0x2c363c],[.62,.625,0x2c363c],[.9,1,0x23292d]],
    fins:[{ root:[.06,.15], tip:[.05,.1], span:.085, color:0x3c474d }],
    fume:{ back:.51, size:.1, swell:.2, life:.3, tint:0xf2fbff, opacity:.3 } },
  // A gliding bomb with a guidance tail.
  glide: { long:.84, girth:.058, body:[[0,.034],[.03,.05],[.2,.05],[.26,.072],[.4,.095],[.68,.098],...nose(.7,.098,.28)],
    paint:[[0,.24,0xa3aaab],[.24,.95,0x5b6355],[.24,.246,INK],[.72,.726,0xa8842e],[.95,1,0x30363a]],
    fins:[{ root:[.02,.13], tip:[.02,.08], span:.15, color:0x8d9596 },{ root:[.38,.68], tip:[.4,.62], span:.125, color:0x6c7468 }],
    fume:{ back:.39, size:.04, swell:.1, life:.24, tint:0xe8f0f5, opacity:.2 } },
} satisfies Record<string, Missile>;
// What comes out of a barrel. Shells are blunt and heavy with a copper band,
// darts long and thin with fins at the end.
const SHELLS = {
  he: { long:.8, girth:.13, body:[[0,.105],[.07,.13],[.5,.13],...nose(.5,.13,.3)],
    paint:[[0,.09,0x3a3c38],[.09,.16,0xb07438],[.16,.5,0x4d5146],[.5,.9,0x565a4e],[.9,1,0xa9aaa4]], fins:[] },
  ap: { long:.46, girth:.06, body:[[0,.1],[.08,.125],[.52,.125],...nose(.52,.125,.6)],
    paint:[[0,.52,0xc06a34],[.1,.19,0xf0b45a],[.52,1,0xffa45a]], fins:[] },
  dart: { long:.62, girth:.11, body:[[0,.03],[.04,.045],[.7,.045],...nose(.7,.045,0)],
    paint:[[0,.8,0xd9b48e],[.16,.22,0xe0452a],[.8,1,0xffc27a]], fins:[{ root:[0,.18], tip:[-.02,.05], span:.08, color:0xb2622a }] },
  lance: { long:.52, girth:.09, body:[[0,.03],[.04,.045],[.7,.045],...nose(.7,.045,0)],
    paint:[[0,.8,0xe6dccb],[.16,.22,0xc89a5a],[.8,1,0xffe9c4]], fins:[{ root:[0,.18], tip:[-.02,.05], span:.08, color:0xbfa074 }] },
  // What the rails of the great gun throw: a wedge that glows as it goes.
  rail: { long:1.24, girth:.2, body:[[0,.06],[.05,.1],[.42,.1],[.5,.075],...nose(.62,.075,.05)],
    paint:[[0,.42,0xd6e8f6],[.08,.16,0x35c6ff],[.3,.36,0x35c6ff],[.42,.5,0x3d5f86],[.5,1,0xbfeaff]], fins:[{ root:[0,.24], tip:[-.02,.08], span:.15, color:0x5b86bd }] },
  hvp: { long:.56, girth:.07, body:[[0,.09],[.06,.1],[.45,.1],...nose(.45,.1,.1)],
    paint:[[0,.45,0xe6ecf1],[.08,.16,0xe0a92f],[.3,.35,0x2f6fce],[.45,1,0x4a6b94]], fins:[{ root:[0,.12], tip:[-.03,.04], span:.2, color:0x93a5b3 }] },
  // Bullets of every machine gun and rifle, white-hot at the tail.
  slug: { long:.26, girth:.035, body:[[0,.1],[.05,.13],[.5,.13],...nose(.5,.13,.35)],
    paint:[[0,.16,0xfff0c0],[.16,.52,0xc98a3e],[.52,1,0xf2c37c]], fins:[] },
} satisfies Record<string, Round>;
export type Shell = keyof typeof SHELLS;
export type Make = keyof typeof MISSILES;
// How much a shell has to grow to be a fifth wider than the barrel it leaves.
export const caliber = (shell: Shell, bore: number) => 1.2*bore/SHELLS[shell].girth;
export const lengthOf = (shell: Shell, bore: number) => SHELLS[shell].long*caliber(shell,bore);
const ROUNDS: Record<string, Round> = { ...MISSILES, ...SHELLS };
const MAKES = Object.keys(ROUNDS);

const ROCKETS: Partial<Record<Shot['source']['kind'], Make>> = {
  b41:'rpg', xcb01:'malyutka', su30:'kh29', gepard:'uran', javelin:'javelin', apache:'hellfire', burke:'standard',
};
// Which missile a round is, if it is one.
export function makeOf({gun,source:{kind,faction}}: Shot): Make | null {
  const kc = faction === 'kc';
  switch (gun) {
    case 'rocket': return kind === 'bastion' ? kc ? 'ramjet' : 'ram' : ROCKETS[kind] ?? (kc ? 'volga' : 'aster');
    case 'plasma': return kc ? 'archer' : 'amraam';
    case 'salvo': return kc ? 'hydra' : 'gmlrs';
    case 'drone': return 'lancet';
    case 'cruise': return 'kalibr';
    case 'torpedo': return kc ? 'eel' : 'mark';
    case 'bomb': return 'glide';
  }
  return null;
}

// Each airframe is drawn once, lit from above as it lies in the picture: the
// round body, and fins that stand off it at an angle to the viewer.
const W = 256, H = 104, COLUMNS = 4, ROWS = Math.ceil(MAKES.length/COLUMNS);
// How much longer than the missile its picture is, and how high.
const ROOM = 1.12, TALL = ROOM*H/W;
// Seen from high above, true proportions would look like matchsticks.
const STOUT = 1.22;
const LIGHT = [.16,.72,.67] as const;

function shade(rgb: readonly number[], nx: number, ny: number, nz: number, gloss: number, out: number[]) {
  const lit = Math.max(0,nx*LIGHT[0]+ny*LIGHT[1]+nz*LIGHT[2]), facing = Math.max(0,ny*.42+nz*.91), high = facing**4;
  const hot = high*high*high*high*high*high*gloss;
  const k = .36+.72*lit;
  // A little of the sky from above, a little of the ground from below.
  out[0] = Math.min(1,rgb[0]*(k-.03*ny)+hot); out[1] = Math.min(1,rgb[1]*k+hot); out[2] = Math.min(1,rgb[2]*(k+.05*ny)+hot);
}
const split = (hex: number) => [(hex>>16)/255,((hex>>8)&255)/255,(hex&255)/255];

function picture() {
  const data = new Uint8Array(W*COLUMNS*H*ROWS*4), out = [0,0,0], SUB = 2;
  for (const [cell,make] of MAKES.entries()) {
    const {long,girth,body,paint,...rest} = ROUNDS[make], left = cell%COLUMNS*W, top = Math.floor(cell/COLUMNS)*H;
    // Everything across the axis is drawn to the girth it should have.
    const broad = girth/(long*STOUT*Math.max(...body.map(([,r]) => r)));
    const fins = rest.fins.map(f => ({ ...f, span:f.span*broad })), pods = (rest.pods ?? []).map(p => ({ ...p, radius:p.radius*broad, off:p.off*broad }));
    const coats = paint.map(([from,to,color]) => ({ from, to, rgb:split(color) }));
    // Everything around the body: which way it stands, up and to the viewer.
    const blades = fins.flatMap(({root,tip,span,color,count = 4,roll = .52}) => Array.from({ length:count },(_,i) => {
      const turn = roll+i*2*Math.PI/count, up = Math.sin(turn), near = Math.cos(turn), face = up < 0 ? -1 : 1;
      const rgb = split(color);
      // Along its leading edge a fin catches the light.
      return { root, tip, span, up, near, rgb, edge:rgb.map(c => c*1.25), ny:-near*face, nz:Math.abs(up) };
    })).filter(b => Math.abs(b.up) > .08);
    const ducts = pods.map(p => ({ ...p, up:Math.sin(p.turn), near:Math.cos(p.turn), rgb:split(p.color) }));
    const profile = (x: number) => {
      if (x < body[0][0] || x > 1) return [0,0];
      let i = 1;
      while (i < body.length-1 && body[i][0] < x) i++;
      const [a,r] = body[i-1], [b,s] = body[i], k = (x-a)/(b-a || 1);
      return [(r+(s-r)*Math.min(1,Math.max(0,k)))*broad,(s-r)*broad/(b-a || 1)];
    };
    for (let i=0;i<W;i++) {
      const x = ((i+.5)/W-.5)*ROOM+.5, [radius,slope] = profile(x);
      const coat = coats.findLast(c => x >= c.from && x < c.to) ?? coats[0];
      // Seams between two panels are a shade darker.
      const seam = coats.some(c => c.from > .01 && Math.abs(x-c.from) < .0035) ? .72 : 1;
      const rgb = coat.rgb.map(c => c*seam);
      const here = blades.filter(b => x > Math.min(b.root[0],b.tip[0]) && x < Math.max(b.root[1],b.tip[1]));
      const along = ducts.filter(d => x > d.from && x < d.to+d.radius*2);
      // Nothing of it is further off the axis than this.
      const reach = Math.max(radius,...here.map(b => b.span*Math.abs(b.up)),...along.map(d => d.off+d.radius))/TALL*H, rows = Math.min(H/2-6,Math.ceil(reach));
      for (let j=H/2-rows;j<H/2+rows;j++) for (let sy=0;sy<SUB;sy++) {
        const y = -((j+(sy+.5)/SUB)/H-.5)*TALL;
        let depth = -Infinity;
        if (Math.abs(y) < radius) {
          const ny = y/radius, nz = Math.sqrt(1-ny*ny), tilt = 1/Math.hypot(1,slope);
          depth = nz*radius;
          shade(rgb,-slope*tilt,ny*tilt,nz*tilt,.13,out);
        }
        for (const d of along) {
          const from = y-d.off*d.up, r = d.radius*(x > d.to ? Math.max(0,1-(x-d.to)/(d.radius*2)) : 1);
          if (Math.abs(from) >= r) continue;
          const ny = from/r, nz = Math.sqrt(1-ny*ny), z = d.off*d.near+nz*r;
          if (z > depth) { depth = z; shade(d.rgb,0,ny,nz,.3,out); }
        }
        for (const b of here) {
          const far = y/b.up, t = (far-radius*.6)/(b.span-radius*.6);
          if (t < 0 || t > 1 || far*b.near <= depth) continue;
          const back = b.root[0]+(b.tip[0]-b.root[0])*t, front = b.root[1]+(b.tip[1]-b.root[1])*t;
          if (x < back || x > front) continue;
          depth = far*b.near;
          shade(front-x < .012 ? b.edge : b.rgb,0,b.ny,b.nz,.12,out);
        }
        if (depth === -Infinity) continue;
        const k = ((top+H-1-j)*W*COLUMNS+left+i)*4, share = 255/SUB;
        data[k] += out[0]*share; data[k+1] += out[1]*share; data[k+2] += out[2]*share; data[k+3] += share;
      }
    }
  }
  const map = new T.DataTexture(data,W*COLUMNS,H*ROWS,T.RGBAFormat);
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}
let sheet: T.DataTexture | null = null;

// How long the shutter stays open. Whatever moves is drawn at every place it
// was in during that time.
export const SHUTTER = 1/22;
const MOST = 320;

export class Missiles {
  private geometry = new T.InstancedBufferGeometry();
  private place = this.attribute('place');
  private form = this.attribute('form');
  private glow = this.attribute('glow');
  // How much of the body stands out of its own blur.
  private sharp = this.attribute('sharp',1);
  private length = 0;
  private attribute(name: string, size = 4) {
    const attr = new T.InstancedBufferAttribute(new Float32Array(MOST*size),size).setUsage(T.DynamicDrawUsage);
    this.geometry.setAttribute(name,attr);
    return attr;
  }

  constructor(scene: T.Object3D) {
    this.geometry.setAttribute('position',new T.Float32BufferAttribute([-.5,-.5,0, .5,-.5,0, .5,.5,0, -.5,.5,0],3));
    this.geometry.setIndex([0,1,2, 0,2,3]);
    const mesh = new T.Mesh(this.geometry,new T.ShaderMaterial({
      uniforms:{ sheet:{ value:sheet ??= picture() } },
      vertexShader:`
        // place: where the middle is, and the way it points on the screen
        // form: which picture, how long, how far it flew while the shutter
        //       was open, and which side of the picture is up
        attribute vec4 place, form, glow;
        attribute float sharp;
        varying float clear;
        varying vec2 at;
        varying vec4 hue;
        varying float smear;
        flat varying vec2 cell;
        void main(){
          vec2 room=form.y*vec2(${ROOM.toFixed(4)},${(TALL*STOUT).toFixed(4)});
          float x=mix(-.5*room.x-form.z,.5*room.x,position.x+.5), y=position.y*room.y;
          vec2 dir=vec2(cos(place.w),sin(place.w));
          vec4 p=modelViewMatrix*vec4(place.xyz,1.);
          float unit=length(modelViewMatrix[0].xyz);
          p.xy+=(dir*x+vec2(-dir.y,dir.x)*y*form.w)*unit;
          // Fins that reach into the ground would be cut off in a straight line.
          if(projectionMatrix[3][3]>.5) p.z+=.4*unit; else p.xyz*=1.-min(.3,.4*unit/max(.05,-p.z));
          gl_Position=projectionMatrix*p;
          at=vec2(x/room.x,position.y)+.5;
          smear=form.z/room.x;
          cell=vec2(mod(form.x,${COLUMNS}.),floor(form.x/${COLUMNS}.));
          hue=glow; clear=sharp;
        }`,
      fragmentShader:`
        uniform sampler2D sheet;
        varying vec2 at;
        varying vec4 hue;
        varying float smear, clear;
        flat varying vec2 cell;
        const float N=28.;
        void main(){
          vec4 sum=vec4(0.);
          float all=0., grain=fract(52.983*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
          vec2 dx=dFdx(at)/vec2(${COLUMNS}.,${ROWS}.), dy=dFdy(at)/vec2(${COLUMNS}.,${ROWS}.);
          for(float i=0.;i<N;i++){
            // The latest places count most, so one missile can still be told
            // from another while the rest trails off behind it.
            float t=(i+grain)/N, w=pow(1.-t,2.4)+.05, u=at.x+t*t*smear;
            all+=w;
            if(u<.99) sum+=w*textureGrad(sheet,(cell+vec2(max(u,.004),clamp(at.y,.03,.97)))/vec2(${COLUMNS}.,${ROWS}.),dx,dy);
          }
          sum/=all;
          // The eye follows a missile, so its body stays clear of its own blur.
          vec4 body=at.x>0.&&at.x<.99 ? textureGrad(sheet,(cell+vec2(max(at.x,.004),clamp(at.y,.03,.97)))/vec2(${COLUMNS}.,${ROWS}.),dx,dy)*clear : vec4(0.);
          sum=body+sum*(1.-body.a);
          // What trails off behind the nozzle is lit up by the flame.
          float tail=smoothstep(.05,-.03,at.x)*min(hue.a,1.);
          // A shell glows from the heat of its own flight.
          sum.rgb=mix(sum.rgb,vec3(1.,.91,.7)*sum.a,max(0.,hue.a-1.));
          vec3 rgb=mix(sum.rgb,min(hue.rgb*1.25+.12,1.)*sum.a,tail*.85);
          gl_FragColor=vec4(rgb,sum.a*mix(1.,.55,tail));
          if(gl_FragColor.a<.004) discard;
        }`,
      transparent:true, depthWrite:false, side:T.DoubleSide, blending:T.CustomBlending, blendSrc:T.OneFactor, blendDst:T.OneMinusSrcAlphaFactor,
    }));
    mesh.frustumCulled = false;
    mesh.renderOrder = 4.05;
    scene.add(mesh);
  }

  // `angle` is the way it points on the screen, `pace` how fast it crosses the
  // screen in metres a second and `grow` how much larger than life it is. What
  // trails off behind it is lit in `tint`, and at most `smear` lengths long.
  // `hot` is how far the body itself has begun to glow.
  draw(make: Make | Shell, x: number, y: number, z: number, angle: number, pace: number, grow: number, tint: number, smear = 3.8, hot = 0, crisp = 0) {
    if (this.length >= MOST) return;
    const i = this.length++, long = ROUNDS[make].long*grow;
    this.place.setXYZW(i,x,y,z,angle);
    // The light always comes from the upper left.
    this.form.setXYZW(i,MAKES.indexOf(make),long,Math.min(pace*SHUTTER,long*smear),Math.cos(angle)*.88+Math.sin(angle)*.47 < 0 ? -1 : 1);
    this.sharp.setX(i,crisp);
    this.glow.setXYZW(i,(tint>>16)/255,((tint>>8)&255)/255,(tint&255)/255,tint ? 1+hot : 0);
  }

  flush() {
    this.geometry.instanceCount = this.length;
    if (this.length) for (const attr of [this.place,this.form,this.glow,this.sharp]) {
      attr.clearUpdateRanges();
      attr.addUpdateRange(0,this.length*attr.itemSize);
      attr.needsUpdate = true;
    }
    this.length = 0;
  }
}
