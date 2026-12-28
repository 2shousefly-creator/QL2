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
// `long` and `girth`, half the width of its thickest part, are metres. They are
// the size of the round as it lies in the tube or on the rail of its launcher,
// so it always fits the bore it comes out of.
interface Round extends Airframe { long: number; girth: number }
interface Missile extends Round { fume: Fume }

// The curve of a nose from where it leaves the body to its tip.
const nose = (from: number, radius: number, blunt = .5, to = 1): Knot[] =>
  Array.from({ length:9 },(_,i) => [from+(to-from)*i/8,radius*(1-(i/8)**(1.35+blunt))**(.55+.45*(1-blunt))]);
const tube = (radius: number, from = 0): Knot[] => [[from,radius*.82],[from+.025,radius]];

const smoke = (long: number, size: number, swell: number, life: number, tint: number, opacity: number,
  fire: readonly [long: number, wide: number, tint: number], heat = .5): Fume =>
  ({ back:long*.5, size, swell, life, tint, opacity, heat, fire:{ long:fire[0], wide:fire[1], tint:fire[2] } });

export const MISSILES = {
  // --- Kháng Chiến
  // The grenade of a shoulder launcher: a swollen warhead on a thin motor.
  rpg: { long:.82, girth:.056, body:[...tube(.03),[.3,.032],[.42,.036],[.5,.095],[.62,.112],[.72,.092],[.9,.03],[.94,.026],[1,.008]],
    paint:[[0,.42,0x6f6a58],[.4,.5,0x2f3326],[.5,.94,0x7d9440],[.6,.65,0xe0452a],[.93,1,0x3d423a]],
    fins:[{ root:[.02,.1], tip:[0,.05], span:.13, color:0x9a9684 }],
    fume:smoke(.82,.055,.22,1,0xcfc9bd,.62,[1.05,.13,0xff8430]) },
  // A truck battery's heavy round: long narrow wings and big tail fins.
  buk: { long:1.67, girth:.076, body:[...tube(.052),...nose(.74,.052,.25)],
    paint:[[0,.74,0xe6e0d0],[.06,.09,0xd8432a],[.64,.68,0xd8432a],[.75,1,0xe04a2c]],
    fins:[{ root:[.24,.66], tip:[.27,.44], span:.135, color:0x6f7848 },{ root:[.02,.13], tip:[0,.07], span:.16, color:0x6f7848 }],
    fume:smoke(1.67,.095,.44,2,0xdcd3c4,.74,[2.4,.24,0xff8a35]) },
  // Two stages: a fat booster with paddle fins behind a slim dart.
  volga: { long:1.36, girth:.064, body:[...tube(.072),[.34,.072],[.39,.042],...nose(.78,.042,.2)],
    paint:[[0,.36,0x616c44],[.3,.34,0xd9d2bf],[.36,.8,0xb7a26c],[.52,.56,0xe6dcc6],[.8,1,0xd03c22]],
    fins:[{ root:[.02,.22], tip:[.02,.2], span:.19, color:0x525d38 },{ root:[.44,.6], tip:[.43,.49], span:.15, color:0x7d7a4c },
      { root:[.8,.86], tip:[.79,.82], span:.085, color:0x8b2a1e }],
    fume:smoke(1.36,.11,.48,2.1,0xcabdaa,.78,[2.5,.27,0xff7426],.7) },
  // Four ramjet ducts around a needle of a nose.
  ramjet: { long:1, girth:.05, body:[...tube(.05),...nose(.68,.05,.05)],
    paint:[[0,.68,0xe6dfcf],[.03,.08,0xa8321f],[.62,.66,0xa8321f],[.72,1,0xe2502c]],
    fins:[{ root:[.03,.16], tip:[0,.08], span:.17, color:0x7a8352 },{ root:[.4,.6], tip:[.4,.46], span:.16, color:0x7a8352 }],
    pods:[0,1,2,3].map(i => ({ from:.1, to:.58, radius:.022, off:.062, turn:.35+i*Math.PI/2, color:0x9c2f1f })),
    fume:smoke(1,.075,.36,1.7,0xd6cbbb,.64,[2.1,.2,0xffb24e]) },
  // Unguided, from the pods of a helicopter.
  hydra: { long:.66, girth:.036, body:[...tube(.036),[.62,.036],[.66,.042],...nose(.8,.042,.4)],
    paint:[[0,.62,0x75805a],[.1,.13,0x20231c],[.62,1,0x9c3a22],[.95,1,0xc9c3b0]],
    fins:[{ root:[0,.07], tip:[-.02,.02], span:.12, color:0x8d8f80 }],
    fume:smoke(.66,.042,.18,.85,0xbfb9ae,.52,[1,.115,0xff8e3c]) },
  // A dogfight missile: double canards in front of large tail wings.
  archer: { long:.86, girth:.042, body:[...tube(.045),...nose(.84,.045,.8)],
    paint:[[0,.84,0xd5d3c8],[.14,.18,0xb9301e],[.56,.6,0xb9301e],[.84,.95,0x7d2018],[.95,1,0x14181a]],
    fins:[{ root:[.02,.24], tip:[0,.1], span:.17, color:0xb4b2a6 },{ root:[.7,.78], tip:[.69,.73], span:.13, color:0x8b2a1e },
      { root:[.8,.86], tip:[.8,.83], span:.085, color:0x55584e }],
    fume:smoke(.86,.06,.26,1.15,0xdad6cd,.58,[1.5,.16,0xff9340]) },
  // The heaviest warhead of the army, bulging over its motor.
  thermo: { long:2.86, girth:.286, body:[...tube(.066),[.5,.066],[.57,.098],...nose(.8,.098,.55)],
    paint:[[0,.56,0xeae6da],[.06,.1,0xd8432a],[.4,.425,0x26241f],[.425,.45,0xf0b52e],[.45,.475,0x26241f],[.475,.5,0xf0b52e],[.5,.525,0x26241f],[.56,1,0xd63f1f],[.64,.67,0xf0b52e],[.93,1,0x2b2824]],
    fins:[{ root:[.02,.24], tip:[-.02,.1], span:.17, color:0xcf4124 },{ root:[.3,.4], tip:[.29,.33], span:.11, color:0xcf4124 }],
    fume:smoke(2.86,.24,.82,2.7,0xa89a89,.86,[4.2,.58,0xff6418],.85) },
  // Barrage rockets, slender as an arrow, with folded tail blades.
  grad: { long:1.15, girth:.062, body:[...tube(.034),[.66,.034],[.67,.04],...nose(.82,.04,.35)],
    paint:[[0,.66,0x7e8654],[.05,.08,0x1f221a],[.44,.47,0xc9bf9f],[.66,.95,0xa9341f],[.95,1,0x8d9090]],
    fins:[{ root:[0,.1], tip:[-.015,.04], span:.095, color:0x35392a, roll:.9 }],
    fume:smoke(1.15,.07,.3,1.35,0xbdb09c,.56,[1.55,.18,0xff7a26]) },
  // A cruise missile: a cigar with straight wings and a scoop below.
  kalibr: { long:1.6, girth:.08, body:[[0,.026],[.06,.046],[.12,.052],...nose(.86,.052,.75)],
    paint:[[0,.86,0xb8b9ae],[.1,.13,0x8b2a1e],[.6,.64,0x8b2a1e],[.86,1,0xa22e1e]],
    fins:[{ root:[.4,.52], tip:[.32,.39], span:.19, color:0x8f9186, count:2, roll:.62 },{ root:[.03,.12], tip:[0,.06], span:.12, color:0x6d2018 }],
    pods:[{ from:.3, to:.44, radius:.02, off:.056, turn:-1.2, color:0x33352f }],
    fume:smoke(1.6,.095,.42,1.9,0xd0c9be,.56,[1.9,.22,0xffa24a],.6) },
  // --- Liên Đoàn
  // Man-portable: eight wings around the middle, a blue tip.
  javelin: { long:.72, girth:.038, body:[...tube(.056),...nose(.8,.056,.35)],
    paint:[[0,.8,0x55626c],[.12,.17,0x4a9cf0],[.56,.8,0xe8edf0],[.8,1,0x4a9cf0]],
    fins:[{ root:[.4,.54], tip:[.36,.42], span:.15, color:0x39434b },{ root:[.02,.1], tip:[-.02,.04], span:.14, color:0x9fb0bb }],
    fume:smoke(.72,.04,.18,.85,0xeef2f5,.46,[.95,.11,0xffc27a],.35) },
  // An interceptor that hits by itself: a needle with tiny fins.
  patriot: { long:1.08, girth:.05, body:[...tube(.041),...nose(.66,.041,.08)],
    paint:[[0,.66,0xf0f3f5],[.06,.1,0x2f6fce],[.4,.43,0x2f6fce],[.6,.64,0x2c333a],[.66,1,0x86bdee]],
    fins:[{ root:[.02,.12], tip:[0,.05], span:.115, color:0xc9d3da },{ root:[.3,.44], tip:[.31,.36], span:.075, color:0xdfe6ea }],
    fume:smoke(1.08,.07,.35,1.8,0xf6f9fb,.72,[2.4,.19,0xffdc9c],.4) },
  // A slim dart with long strakes on a short booster.
  aster: { long:1.05, girth:.044, body:[...tube(.062),[.24,.062],[.29,.038],...nose(.82,.038,.2)],
    paint:[[0,.27,0xdfe5e9],[.18,.215,0x2f6fce],[.27,.82,0x4a78c8],[.76,.79,0xe8edf0],[.82,1,0x22386b]],
    fins:[{ root:[.02,.11], tip:[0,.05], span:.15, color:0x9fb0bd },{ root:[.33,.7], tip:[.36,.6], span:.09, color:0x6f9be0 },
      { root:[.3,.35], tip:[.28,.31], span:.11, color:0xdfe5e9 }],
    fume:smoke(1.05,.065,.33,1.6,0xeef3f7,.66,[2,.18,0xffcf86],.4) },
  // The close defence of a platform: short, ivory, two canards.
  ram: { long:.82, girth:.042, body:[...tube(.044),...nose(.86,.044,.85)],
    paint:[[0,.86,0xeae6d6],[.3,.34,0x2f6fce],[.68,.71,0x2f6fce],[.86,1,0xf2b152]],
    fins:[{ root:[.02,.1], tip:[0,.04], span:.12, color:0xb7bdbd },{ root:[.72,.77], tip:[.71,.73], span:.11, color:0x4b5a66, count:2, roll:.9 }],
    fume:smoke(.82,.055,.25,1.15,0xf0f2f2,.56,[1.45,.145,0xffc173],.4) },
  // A drone's hunter: dark and stubby, a glass eye in front.
  hellfire: { long:.62, girth:.041, body:[...tube(.056),...nose(.86,.056,.97)],
    paint:[[0,.86,0x3d474f],[.24,.27,0xe0b32f],[.5,.54,0x4aa3ff],[.86,1,0x7fb6d8]],
    fins:[{ root:[.02,.22], tip:[.02,.12], span:.125, color:0x343d44 },{ root:[.7,.77], tip:[.69,.73], span:.095, color:0x55636d }],
    fume:smoke(.62,.038,.16,.8,0xdfe6ea,.4,[1.15,.13,0xffb06a],.35) },
  // An air-to-air missile with a white radome and two intakes.
  meteor: { long:.84, girth:.041, body:[...tube(.044),...nose(.72,.044,.15)],
    paint:[[0,.72,0x9fb1c0],[.1,.13,0x2f6fce],[.64,.72,0x2f6fce],[.72,1,0xf4f7f9]],
    fins:[{ root:[.02,.14], tip:[0,.06], span:.15, color:0x6f8496 }],
    pods:[-.75,.75].map(turn => ({ from:.12, to:.56, radius:.022, off:.052, turn:turn-Math.PI/2, color:0x4e606f })),
    fume:smoke(.84,.045,.2,.95,0xe6f1fa,.42,[1.75,.15,0x9ed2ff],.3) },
  // A guided barrage rocket: white, with small canards behind the tip.
  gmlrs: { long:1.25, girth:.07, body:[...tube(.047),...nose(.78,.047,.12)],
    paint:[[0,.78,0xeef1f3],[.12,.15,0x20272d],[.5,.58,0x2f6fce],[.78,1,0xf2a540]],
    fins:[{ root:[0,.09], tip:[-.02,.03], span:.12, color:0xaab6bf },{ root:[.82,.87], tip:[.8,.83], span:.085, color:0x2f6fce }],
    fume:smoke(1.25,.08,.33,1.4,0xf3f4f3,.6,[1.8,.2,0xffa65a]) },
  // The shoulder missiles of the walker: blunt, with a ring of blue light.
  titan: { long:.62, girth:.041, body:[...tube(.07),[.2,.07],[.24,.058],...nose(.7,.07,.6)],
    paint:[[0,.7,0xe9eef2],[.2,.27,0x55c8ff],[.58,.62,0x55c8ff],[.7,1,0x2b3947]],
    fins:[{ root:[.02,.2], tip:[-.02,.08], span:.15, color:0x3d5872 }],
    fume:smoke(.62,.05,.23,1,0xe4eef7,.5,[1.4,.16,0x7cc4ff],-.35) },
  // The fleet's shield: long strakes and a dark radome.
  essm: { long:1.22, girth:.049, body:[...tube(.05),[.2,.05],[.23,.056],...nose(.8,.056,.2)],
    paint:[[0,.8,0xd3dade],[.05,.09,0x27323b],[.2,.23,0x27323b],[.7,.735,0xe0a92f],[.8,1,0x35434e]],
    fins:[{ root:[.26,.68], tip:[.31,.6], span:.1, color:0xa5b2bb },{ root:[.02,.12], tip:[-.01,.05], span:.15, color:0x4a5b69 }],
    fume:smoke(1.22,.07,.32,1.5,0xf0f4f6,.62,[2,.18,0xffcb80],.4) },
  // --- What drops or swims
  // Torpedoes on their way from the tube to the water.
  eel: { long:1.45, girth:.085, body:[[0,.012],[.06,.02],[.2,.05],...nose(.88,.05,.97)],
    paint:[[0,.08,0xc08a3c],[.08,.88,0x55603a],[.66,.7,0xb9301e],[.88,1,0x7d2018]],
    fins:[{ root:[.08,.18], tip:[.07,.12], span:.075, color:0x3c4429 },{ root:[.01,.035], tip:[.005,.03], span:.055, color:0xd19a48, roll:.2 }],
    fume:{ back:.725, size:.1, swell:.2, life:.5, tint:0xf2fbff, opacity:.3 } },
  mark: { long:1.3, girth:.066, body:[[0,.02],[.05,.03],[.16,.058],...nose(.9,.058,.97)],
    paint:[[0,.07,0x9aa4aa],[.07,.9,0x4b80b8],[.3,.34,0xeef2f4],[.6,.63,0x24435f],[.9,1,0xe8a23a]],
    fins:[{ root:[.06,.15], tip:[.05,.1], span:.085, color:0xd8dfe3 }],
    fume:{ back:.65, size:.1, swell:.2, life:.5, tint:0xf2fbff, opacity:.3 } },
  // A gliding bomb with a guidance tail.
  glide: { long:1.1, girth:.11, body:[[0,.05],[.06,.054],[.2,.05],[.3,.085],[.55,.098],...nose(.62,.098,.2)],
    paint:[[0,.24,0xc9d2d8],[.24,.86,0x5d6b76],[.78,.815,0xe5b62e],[.86,1,0x2b353d]],
    fins:[{ root:[.02,.16], tip:[-.02,.07], span:.17, color:0x3f8fe0 },{ root:[.34,.72], tip:[.38,.6], span:.13, color:0x46535d }],
    fume:{ back:.55, size:.05, swell:.12, life:.4, tint:0xe8f0f5, opacity:.22 } },
} satisfies Record<string, Missile>;
// What comes out of a barrel. Shells are blunt and heavy with a copper band,
// darts long and thin with fins at the end.
const SHELLS = {
  he: { long:.8, girth:.13, body:[[0,.105],[.07,.13],[.5,.13],...nose(.5,.13,.3)],
    paint:[[0,.5,0xa8672f],[0,.09,0xff9a3c],[.09,.17,0xf0b45a],[.42,.47,0xe2492a],[.5,.9,0xc25a24],[.9,1,0xffe08a]], fins:[] },
  ap: { long:.46, girth:.06, body:[[0,.1],[.08,.125],[.52,.125],...nose(.52,.125,.6)],
    paint:[[0,.52,0xc06a34],[.1,.19,0xf0b45a],[.52,1,0xffa45a]], fins:[] },
  dart: { long:.98, girth:.11, body:[[0,.03],[.04,.045],[.8,.045],...nose(.8,.045,0)],
    paint:[[0,.8,0xd9b48e],[.16,.22,0xe0452a],[.8,1,0xffc27a]], fins:[{ root:[0,.18], tip:[-.02,.05], span:.09, color:0xb23a22 }] },
  lance: { long:.9, girth:.09, body:[[0,.03],[.04,.045],[.8,.045],...nose(.8,.045,0)],
    paint:[[0,.8,0xdfe7ee],[.16,.22,0x2f6fce],[.8,1,0x9fd8ff]], fins:[{ root:[0,.18], tip:[-.02,.05], span:.1, color:0x4a78c8 }] },
  // What the rails of the great gun throw: a wedge that glows as it goes.
  rail: { long:1.24, girth:.2, body:[[0,.06],[.05,.1],[.42,.1],[.5,.075],...nose(.62,.075,.05)],
    paint:[[0,.42,0xd6e8f6],[.08,.16,0x35c6ff],[.3,.36,0x35c6ff],[.42,.5,0x3d5f86],[.5,1,0xbfeaff]], fins:[{ root:[0,.24], tip:[-.02,.08], span:.15, color:0x5b86bd }] },
  hvp: { long:.56, girth:.07, body:[[0,.09],[.06,.1],[.45,.1],...nose(.45,.1,.1)],
    paint:[[0,.45,0xe6ecf1],[.08,.16,0xe0a92f],[.3,.35,0x2f6fce],[.45,1,0x4a6b94]], fins:[{ root:[0,.12], tip:[-.03,.04], span:.2, color:0x93a5b3 }] },
  // Bullets of every machine gun and rifle, white-hot at the tail.
  slug: { long:.26, girth:.035, body:[[0,.1],[.05,.13],[.5,.13],...nose(.5,.13,.35)],
    paint:[[0,.16,0xfff0c0],[.16,.52,0xc98a3e],[.52,1,0xf2c37c]], fins:[] },
  egg: { long:.24, girth:.06, body:[[0,.12],[.1,.2],[.5,.25],...nose(.5,.25,.8)],
    paint:[[0,.12,0xc9cfd3],[.12,1,0x3f5568],[.5,.6,0x63c4ff]], fins:[] },
} satisfies Record<string, Round>;
export type Shell = keyof typeof SHELLS;
export type Make = keyof typeof MISSILES;
// How much a shell has to grow to be a fifth wider than the barrel it leaves.
export const caliber = (shell: Shell, bore: number) => 1.2*bore/SHELLS[shell].girth;
const ROUNDS: Record<string, Round> = { ...MISSILES, ...SHELLS };
const MAKES = Object.keys(ROUNDS);

const ROCKETS: Partial<Record<Shot['source']['kind'], Make>> = {
  scorpion:'rpg', porcupine:'buk', dragonfly:'hydra', tyr:'javelin', artemis:'patriot', horus:'hellfire', atlas:'titan', neptune:'essm',
};
// Which missile a round is, if it is one.
export function makeOf({gun,source:{kind,faction}}: Shot): Make | null {
  const kc = faction === 'kc';
  switch (gun) {
    case 'rocket': return kind === 'bastion' ? kc ? 'ramjet' : 'ram' : ROCKETS[kind] ?? (kc ? 'volga' : 'aster');
    case 'plasma': return kc ? 'archer' : 'meteor';
    case 'salvo': return kc ? 'grad' : 'gmlrs';
    case 'fusion': return 'thermo';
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
          shade(rgb,-slope*tilt,ny*tilt,nz*tilt,.34,out);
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
const SHUTTER = 1/25;
const MOST = 320;

export class Missiles {
  private geometry = new T.InstancedBufferGeometry();
  private place = this.attribute('place');
  private form = this.attribute('form');
  private glow = this.attribute('glow');
  private length = 0;
  private attribute(name: string) {
    const attr = new T.InstancedBufferAttribute(new Float32Array(MOST*4),4).setUsage(T.DynamicDrawUsage);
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
          hue=glow;
        }`,
      fragmentShader:`
        uniform sampler2D sheet;
        varying vec2 at;
        varying vec4 hue;
        varying float smear;
        flat varying vec2 cell;
        const float N=18.;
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
          // What trails off behind the nozzle is lit up by the flame.
          float tail=smoothstep(.12,-.06,at.x);
          vec3 rgb=mix(sum.rgb,min(hue.rgb*1.25+.12,1.)*sum.a,tail*.85*hue.a);
          gl_FragColor=vec4(rgb,sum.a*mix(1.,.55,tail*hue.a));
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
  draw(make: Make | Shell, x: number, y: number, z: number, angle: number, pace: number, grow: number, tint: number, smear = 1.24) {
    if (this.length >= MOST) return;
    const i = this.length++, long = ROUNDS[make].long*grow;
    this.place.setXYZW(i,x,y,z,angle);
    // The light always comes from the upper left.
    this.form.setXYZW(i,MAKES.indexOf(make),long,Math.min(pace*SHUTTER,long*smear),Math.cos(angle)*.88+Math.sin(angle)*.47 < 0 ? -1 : 1);
    this.glow.setXYZW(i,(tint>>16)/255,((tint>>8)&255)/255,(tint&255)/255,tint ? 1 : 0);
  }

  flush() {
    this.geometry.instanceCount = this.length;
    if (this.length) for (const attr of [this.place,this.form,this.glow]) {
      attr.clearUpdateRanges();
      attr.addUpdateRange(0,this.length*4);
      attr.needsUpdate = true;
    }
    this.length = 0;
  }
}
