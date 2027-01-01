import type { Biome } from './fields';

export type Rgb = readonly [number, number, number];
export type Soil = { dust: number; dirt: number; scar: number; loose?: readonly [light: number, dark: number] };
type Mix = readonly [Rgb, Rgb];
// How one climate paints the ground, water, light and radar. The sprites of
// each climate are different files with the same names.
export type Look = {
  // Turf runs from the hollows over the slopes to the rises. `relief` lights
  // those slopes, `lip` the edge where turf breaks off above bare earth, and
  // `clump` is how much single tussocks differ. `noon` is how much brighter
  // open ground lies in the sun, `shade` what is left of that in the shade.
  floor: { lush: Rgb; lawn: Mix; dry: Rgb; leaves: Rgb; earth: Mix; thin: Rgb; noon: Rgb; shade: Rgb; relief: number; lip: number; clump: number;
    // Bare rock on the sides of hills.
    rock: Rgb };
  water: { shallow: Rgb; bed: Rgb; far: Rgb; sky: Rgb; glint: Rgb; silt: Rgb; foam: Rgb; lap: number };
  // Colour of the open sea from the beach to the deep.
  sea: { sand: Rgb; shallow: Rgb; deep: Rgb };
  // `glow` is what the sun adds to ground and plants, whose light is painted on.
  light: { sun: number; power: number; sky: number; ground: number; fill: number; exposure: number; glow: Rgb };
  // Horizon, zenith and ground of the reflected sky.
  dome: readonly [Rgb, Rgb, Rgb];
  // `loose` is snow or dry sand that anything can throw into the air.
  soil: Soil;
  // Earth that a shell has turned up, and ground burnt black.
  wound: { earth: Rgb; ash: Rgb };
  // Extra light for troops, who would sink into dark ground.
  lift: number;
  radar: { ground: string; road: string; water: string; hill: string; wood: string };
  // Plants per unit of forest, then meadow drifts, thickets, loose rocks and
  // attempts to place trees of their own per map.
  flora: { crowns: Mix[0]; canopy: number; middle: number; edge: number; fringe: number; meadow: number; scrub: number; rocks: number; solo: number;
    // Share of cliffs and of trees in the wall around the arena.
    rim: readonly [cliff: number, tree: number] };
};

export const LOOKS: Record<Biome, Look> = {
  jungle: {
    floor: { lush:[.36,.56,1.05], lawn:[[.48,.71,1.3],[.66,.9,1.55]], dry:[1.12,1,.86], leaves:[.5,.6,.64], earth:[[.3,.33,.4],[.48,.52,.6]],
      thin:[1.04,.94,.82], noon:[1.62,1.56,1.42], shade:[.15,.2,.29], relief:.1, lip:.1, clump:.05, rock:[.92,.84,.72] },
    water: { shallow:[.105,.1,.038], bed:[.013,.036,.022], far:[.008,.02,.008], sky:[.075,.12,.125], glint:[.8,.72,.5],
      silt:[.022,.024,.01], foam:[.27,.28,.19], lap:.4 },
    sea: { sand:[.42,.34,.2], shallow:[.07,.3,.27], deep:[.008,.062,.1] },
    light: { sun:0xffdfb8, power:5.1, sky:0xaecbf5, ground:0x6b6c42, fill:.74, exposure:1, glow:[1.3,1.22,1.04] },
    dome: [[1.5,1.12,.74],[.34,.56,.95],[.2,.24,.09]],
    lift: .62,
    soil: { dust:0xc2a27a, dirt:0x6d5230, scar:0x33241a },
    wound: { earth:[.27,.165,.088], ash:[.014,.012,.01] },
    radar: { ground:'#435229', road:'#8a7650', water:'#24525a', hill:'#77705f', wood:'#22381c' },
    flora: { crowns:[.16,.3,0], canopy:3, middle:2.2, edge:3.4, fringe:4.4, meadow:260, scrub:130, rocks:40, solo:460, rim:[.16,1] },
  },
  // Rice country: the jungle's light over paler earth.
  que: {
    floor: { lush:[.42,.6,1.0], lawn:[[.58,.78,1.25],[.78,.96,1.45]], dry:[1.12,1,.86], leaves:[.5,.6,.64], earth:[[.42,.4,.42],[.66,.62,.62]],
      thin:[1.04,.94,.82], noon:[1.5,1.44,1.32], shade:[.15,.2,.29], relief:.1, lip:.1, clump:.05, rock:[.92,.84,.72] },
    water: { shallow:[.105,.1,.038], bed:[.013,.036,.022], far:[.008,.02,.008], sky:[.075,.12,.125], glint:[.8,.72,.5],
      silt:[.022,.024,.01], foam:[.27,.28,.19], lap:.4 },
    sea: { sand:[.42,.34,.2], shallow:[.07,.3,.27], deep:[.008,.062,.1] },
    light: { sun:0xffdfb8, power:5.1, sky:0xaecbf5, ground:0x6b6c42, fill:.74, exposure:1, glow:[1.3,1.22,1.04] },
    dome: [[1.5,1.12,.74],[.34,.56,.95],[.2,.24,.09]],
    lift: .62,
    soil: { dust:0xc2a27a, dirt:0x6d5230, scar:0x33241a },
    wound: { earth:[.27,.165,.088], ash:[.014,.012,.01] },
    radar: { ground:'#4b5a2c', road:'#9a8154', water:'#24525a', hill:'#6d7148', wood:'#22381c' },
    flora: { crowns:[.3,.2,0], canopy:2.6, middle:3, edge:3, fringe:4, meadow:200, scrub:110, rocks:8, solo:260, rim:[0,.9] },
  },
  desert: {
    floor: { lush:[.54,.47,.4], lawn:[[.63,.565,.49],[.78,.725,.65]], dry:[1.05,.93,.8], leaves:[.58,.53,.47], earth:[[.36,.28,.22],[.6,.48,.38]],
      thin:[.92,.82,.7], noon:[1.12,1.09,1.02], shade:[.24,.2,.27], relief:.13, lip:.16, clump:.05, rock:[1.05,.8,.58] },
    water: { shallow:[.1,.2,.17], bed:[.012,.085,.105], far:[.012,.03,.03], sky:[.1,.17,.2], glint:[.9,.82,.62],
      silt:[.03,.026,.012], foam:[.5,.5,.42], lap:.5 },
    sea: { sand:[.62,.5,.34], shallow:[.1,.4,.38], deep:[.008,.085,.135] },
    light: { sun:0xffdfad, power:5.2, sky:0xb8ccee, ground:0x9a744d, fill:.76, exposure:.96, glow:[1.2,1.13,1] },
    dome: [[1.7,1.24,.78],[.42,.62,.95],[.5,.35,.2]],
    lift: .22,
    soil: { dust:0xdcb584, dirt:0xa87a4c, scar:0x5a3c26, loose:[0xe9c48f,0xb98b58] },
    wound: { earth:[.5,.29,.145], ash:[.034,.021,.013] },
    radar: { ground:'#a58257', road:'#d0af7d', water:'#2f7480', hill:'#7c5b3f', wood:'#667043' },
    flora: { crowns:[.2,.35,0], canopy:1.15, middle:.8, edge:1.1, fringe:4, meadow:170, scrub:130, rocks:60, solo:300, rim:[.42,.34] },
  },
  snow: {
    floor: { lush:[.56,.64,.74], lawn:[[.65,.72,.8],[.81,.855,.91]], dry:[.9,.94,1], leaves:[.55,.58,.63], earth:[[.27,.24,.23],[.5,.47,.45]],
      thin:[.82,.84,.88], noon:[1.06,1.04,1], shade:[.2,.27,.4], relief:.12, lip:.18, clump:.03, rock:[.62,.62,.66] },
    water: { shallow:[.12,.2,.24], bed:[.01,.045,.075], far:[.02,.035,.05], sky:[.17,.24,.3], glint:[.95,.95,.95],
      silt:[.035,.045,.055], foam:[.62,.7,.76], lap:.85 },
    sea: { sand:[.46,.47,.48], shallow:[.13,.29,.35], deep:[.012,.055,.1] },
    light: { sun:0xffeedb, power:4.5, sky:0xb4d0ff, ground:0x8d9aae, fill:.86, exposure:.93, glow:[1.16,1.1,1.02] },
    dome: [[1.35,1.2,1.05],[.42,.62,1],[.62,.68,.78]],
    lift: .12,
    soil: { dust:0xe3ebf3, dirt:0x8d8478, scar:0x4d4a4c, loose:[0xffffff,0xb9cbe2] },
    wound: { earth:[.24,.175,.125], ash:[.03,.03,.034] },
    radar: { ground:'#b4bfcc', road:'#9b9389', water:'#3a627c', hill:'#737b87', wood:'#3b5448' },
    flora: { crowns:[.2,.25,0], canopy:2.6, middle:1, edge:1, fringe:3.4, meadow:150, scrub:120, rocks:50, solo:400, rim:[.22,1] },
  },
  plains: {
    floor: { lush:[.25,.4,.95], lawn:[[.32,.49,1.1],[.46,.65,1.35]], dry:[1.14,1,.84], leaves:[.4,.48,.5], earth:[[.3,.32,.38],[.47,.5,.56]],
      thin:[1.03,.94,.82], noon:[1.5,1.44,1.3], shade:[.16,.21,.31], relief:.1, lip:.1, clump:.05, rock:[1,.93,.82] },
    water: { shallow:[.15,.135,.062], bed:[.021,.041,.03], far:[.012,.026,.012], sky:[.115,.15,.15], glint:[.9,.86,.7],
      silt:[.02,.026,.018], foam:[.42,.47,.44], lap:.45 },
    sea: { sand:[.55,.46,.31], shallow:[.08,.31,.33], deep:[.008,.062,.125] },
    light: { sun:0xffe5c0, power:5.2, sky:0xb0cffa, ground:0x787846, fill:.75, exposure:1, glow:[1.28,1.2,1.03] },
    dome: [[1.5,1.18,.84],[.34,.58,1],[.28,.32,.12]],
    lift: .58,
    soil: { dust:0xcdb083, dirt:0x7b6038, scar:0x3b2a1b },
    wound: { earth:[.29,.185,.1], ash:[.016,.013,.01] },
    radar: { ground:'#5f7036', road:'#b89a68', water:'#2f6a86', hill:'#807a68', wood:'#3d5c2a' },
    flora: { crowns:[.04,.16,0], canopy:2.1, middle:1.7, edge:2.6, fringe:4, meadow:280, scrub:120, rocks:34, solo:440, rim:[.05,.8] },
  },
};
export const glsl = (c: Rgb) => `vec3(${c.map(n => n.toFixed(4)).join(',')})`;
