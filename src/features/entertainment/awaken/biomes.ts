import type { Biome } from './fields';

type Rgb = readonly [number, number, number];
type Mix = readonly [Rgb, Rgb];
// How one climate paints the ground, water, light and radar. The sprites of
// each climate are different files with the same names.
export type Look = {
  floor: { lawn: Mix; dry: Rgb; leaves: Rgb; earth: Mix; thin: Rgb; shade: Rgb };
  water: { shallow: Rgb; bed: Rgb; far: Rgb; sky: Rgb; glint: Rgb; silt: Rgb; foam: Rgb; lap: number };
  light: { sun: number; power: number; sky: number; ground: number; fill: number; exposure: number; shade: number };
  // Horizon, zenith and ground of the reflected sky.
  dome: readonly [Rgb, Rgb, Rgb];
  soil: { dust: number; dirt: number; scar: number };
  // Extra light for troops, who would sink into dark ground.
  lift: number;
  radar: { ground: string; road: string; water: string; hill: string; wood: string };
  // Plants per unit of forest, then meadow drifts and loose rocks per map.
  flora: { crowns: Mix[0]; canopy: number; middle: number; edge: number; fringe: number; meadow: number; rocks: number;
    // Share of cliffs and of trees in the wall around the arena.
    rim: readonly [cliff: number, tree: number] };
};

export const LOOKS: Record<Biome, Look> = {
  jungle: {
    floor: { lawn:[[.6,.74,.56],[.98,1,.76]], dry:[1.26,1.05,.74], leaves:[.78,.82,.72], earth:[[.5,.43,.34],[.78,.7,.57]],
      thin:[1.08,.92,.72], shade:[.2,.255,.34] },
    water: { shallow:[.105,.1,.038], bed:[.013,.036,.022], far:[.008,.02,.008], sky:[.075,.12,.125], glint:[.8,.72,.5],
      silt:[.022,.024,.01], foam:[.27,.28,.19], lap:.4 },
    light: { sun:0xffdfb8, power:3.7, sky:0xb9d0f0, ground:0x77784a, fill:1.1, exposure:1.02, shade:.43 },
    dome: [[1.5,1.12,.74],[.34,.56,.95],[.2,.24,.09]],
    lift: 1.25,
    soil: { dust:0xc2a27a, dirt:0x6d5230, scar:0x33241a },
    radar: { ground:'#4a5630', road:'#8a7650', water:'#24525a', hill:'#77705f', wood:'#22381c' },
    flora: { crowns:[.16,.3,0], canopy:3, middle:2.2, edge:3.4, fringe:9, meadow:1500, rocks:60, rim:[.16,1] },
  },
  desert: {
    floor: { lawn:[[.62,.56,.5],[.84,.8,.74]], dry:[1.08,.94,.8], leaves:[.7,.66,.6], earth:[[.5,.42,.36],[.74,.66,.58]],
      thin:[.94,.86,.76], shade:[.3,.26,.32] },
    water: { shallow:[.1,.2,.17], bed:[.012,.085,.105], far:[.012,.03,.03], sky:[.1,.17,.2], glint:[.9,.82,.62],
      silt:[.03,.026,.012], foam:[.5,.5,.42], lap:.5 },
    light: { sun:0xffdfad, power:3.9, sky:0xc6d2e8, ground:0xa98055, fill:1.15, exposure:.98, shade:.46 },
    dome: [[1.7,1.24,.78],[.42,.62,.95],[.5,.35,.2]],
    lift: .3,
    soil: { dust:0xdcb584, dirt:0xa87a4c, scar:0x5a3c26 },
    radar: { ground:'#b08d5e', road:'#d0af7d', water:'#2f7480', hill:'#7c5b3f', wood:'#667043' },
    flora: { crowns:[.2,.35,0], canopy:1.15, middle:.8, edge:1.1, fringe:4, meadow:520, rocks:130, rim:[.42,.34] },
  },
  snow: {
    floor: { lawn:[[.56,.62,.7],[.82,.86,.9]], dry:[.95,.97,1], leaves:[.66,.68,.72], earth:[[.52,.5,.5],[.8,.79,.8]],
      thin:[.9,.91,.94], shade:[.26,.33,.46] },
    water: { shallow:[.12,.2,.24], bed:[.01,.045,.075], far:[.02,.035,.05], sky:[.17,.24,.3], glint:[.95,.95,.95],
      silt:[.035,.045,.055], foam:[.62,.7,.76], lap:.85 },
    light: { sun:0xffeedb, power:3.25, sky:0xc3daff, ground:0x9aa6b8, fill:1.3, exposure:.95, shade:.36 },
    dome: [[1.35,1.2,1.05],[.42,.62,1],[.62,.68,.78]],
    lift: .15,
    soil: { dust:0xe3ebf3, dirt:0x8d8478, scar:0x4d4a4c },
    radar: { ground:'#c3ccd6', road:'#9b9389', water:'#3a627c', hill:'#737b87', wood:'#3b5448' },
    flora: { crowns:[.2,.25,0], canopy:2.6, middle:1, edge:1, fringe:3.4, meadow:560, rocks:90, rim:[.22,1] },
  },
  plains: {
    floor: { lawn:[[.66,.72,.58],[.96,.98,.8]], dry:[1.2,1.02,.72], leaves:[.72,.76,.68], earth:[[.52,.46,.38],[.8,.72,.6]],
      thin:[1.06,.93,.74], shade:[.22,.27,.36] },
    water: { shallow:[.085,.135,.085], bed:[.01,.05,.07], far:[.012,.03,.025], sky:[.1,.17,.215], glint:[.9,.86,.7],
      silt:[.02,.026,.018], foam:[.42,.47,.44], lap:.45 },
    light: { sun:0xffe5c0, power:3.8, sky:0xbcd6f7, ground:0x86864e, fill:1.12, exposure:1.02, shade:.42 },
    dome: [[1.5,1.18,.84],[.34,.58,1],[.28,.32,.12]],
    lift: 1.1,
    soil: { dust:0xcdb083, dirt:0x7b6038, scar:0x3b2a1b },
    radar: { ground:'#7b8a45', road:'#b89a68', water:'#2f6a86', hill:'#807a68', wood:'#3d5c2a' },
    flora: { crowns:[.04,.16,0], canopy:2.1, middle:1.7, edge:2.6, fringe:8, meadow:1650, rocks:34, rim:[.05,.8] },
  },
};
export const glsl = (c: Rgb) => `vec3(${c.map(n => n.toFixed(4)).join(',')})`;
