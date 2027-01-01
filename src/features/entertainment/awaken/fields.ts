import { CELL, SITE_RADIUS, X, Z, clamp, dist2, heading, type Point } from './arsenal';
import { seed as dice } from './mesh';
import { COUNTRY, Soil, stamp, type Stand, type Tract } from './country';

export type Biome = 'jungle' | 'desert' | 'snow' | 'plains' | 'que';
export const BIOMES: Record<Biome, string> = { jungle: 'Rừng núi', desert: 'Sa mạc', snow: 'Núi tuyết', plains: 'Đồng bằng', que: 'Miền quê' };
export type Patch = Point & { radius: number };
// Loose rock breaks under heavy fire. A single hill only gives way to a
// superweapon and a mountain range to nothing at all.
export type Ridge = Patch & { rank: 'rock' | 'hill' | 'range' };
export type Crossing = Point & { wide: boolean };
export type Road = { points: Point[]; width: number };
// A hill one can climb: steep all round apart from its ramps, flat on top.
// A broken one has lost part of its top. What is left is just rough ground.
export type Mound = Point & { radius: number; reach: number; ramps: readonly number[]; broken?: boolean;
  // Drawn before the fourteenth edition: as round as a plate.
  round?: boolean };
// Remains of the war to hide behind, and the discs that make up each.
const RUINS = {
  house: [[-1.55,-.95,1.6],[1.55,-.95,1.6],[-1.55,1,1.6],[1.55,1,1.6]],
  wall: [[-3,0,.95],[-1.5,0,.95],[0,0,.95],[1.5,0,.95],[3,0,.95]],
  wreck: [[0,-.95,1.15],[0,.95,1.15]],
  crates: [[-1.9,0,1.3],[0,0,1.3],[1.9,0,1.3]],
  // A store built of planks.
  shed: [[-1.35,0,1.5],[1.35,0,1.5]],
  // A ship that ran aground and never came off again.
  hulk: [[0,-4.3,1.15],[0,-2.2,1.5],[0,0,1.6],[0,2.2,1.5],[0,4.3,1.15]],
} as const satisfies Record<string, readonly (readonly [x: number, z: number, radius: number])[]>;
export type RuinKind = keyof typeof RUINS;
export const RUIN_KINDS = Object.keys(RUINS) as RuinKind[];
export type Ruin = Point & { kind: RuinKind; turn: number; patches: Patch[] };
const ruinAt = (kind: RuinKind, x: number, z: number, turn: number): Ruin => {
  const sin = Math.sin(turn), cos = Math.cos(turn);
  return { kind, x, z, turn, patches:RUINS[kind].map(([u,v,radius]) => ({ x:x+u*cos+v*sin, z:z-u*sin+v*cos, radius })) };
};
// A field that somebody still ploughs, with a fence round most of it. It is in
// nobody's way.
export type Farm = Point & { turn: number; wide: number; deep: number };
// Where a boat could tie up, and the way it points: out to sea.
export type Pier = Point & { turn: number };
type Pair = readonly [x: number, z: number];

// The layouts are drawn on a map 162 by 80 from its middle to its borders.
// Everything in them moves apart to fill the map as it is now.
const SPREAD = X/162;

// A layout is authored for one half of the map. With `mirror` the hills,
// woods, clearings and sites repeat through the centre, so both sides are fair.
export type Layout = {
  homes: readonly [Pair, Pair];
  // How far from the middle the bases really stand, if it is not `OUT`.
  out?: number;
  // Bridges from north to south. The river winds from one to the next.
  river?: readonly (readonly [x: number, z: number, wide?: 1])[];
  sites: readonly Pair[];
  // Hill chains from one end to the other, and single hills.
  chains?: readonly (readonly [x: number, z: number, x2: number, z2: number, radius: number])[];
  // Places walled in by rock all the way round. Only aircraft get in.
  rings?: readonly Pair[];
  hills?: readonly (readonly [x: number, z: number, radius: number])[];
  // Open ground that stays free of trees and rocks.
  clearings: readonly Pair[];
  // Centre, half-length and direction of a belt of trees.
  woods: readonly (readonly [x: number, z: number, length: number, angle: number])[];
  // Routes from side 0 to side 1. Bridges provide them when there is a river.
  lanes?: readonly (readonly Pair[])[];
  // Where reinforcements arrive on maps without an enemy base.
  entries?: readonly Pair[];
  // Fortified enemy camps, strongest first.
  camps?: readonly Pair[];
  exit?: Pair;
  mirror?: boolean;
  // Ground worth fighting for, put there by hand: hills to climb with the ways
  // their ramps point in degrees (0 is south, 90 is east), belts of trees that
  // stay as they are, villages, cover, and rocks that close a gap until
  // somebody blasts them away.
  bumps?: readonly (readonly [x: number, z: number, radius: number, ...ramps: number[]])[];
  belts?: readonly (readonly [x: number, z: number, length: number, angle: number, width?: number])[];
  towns?: readonly (readonly [x: number, z: number, turn: number, rows?: number])[];
  cover?: readonly (readonly [kind: RuinKind, x: number, z: number, turn: number])[];
  plugs?: readonly (readonly [x: number, z: number, radius: number])[];
  // The countryside, see country.ts. Fields, ditches, ponds as ellipses, dykes
  // by their distance from the middle of the river, footpaths, houses, single
  // trees and rows of them, and the ground round a farmhouse.
  tracts?: readonly Tract[];
  ditches?: readonly (readonly Pair[])[];
  ponds?: readonly (readonly [x: number, z: number, wide: number, deep: number])[];
  dykes?: readonly number[];
  paths?: readonly (readonly Pair[])[];
  houses?: readonly (readonly [kind: RuinKind, x: number, z: number, turn: number])[];
  stands?: readonly (readonly [x: number, z: number, look: string, size: number])[];
  rows?: readonly (readonly [x: number, z: number, x2: number, z2: number, look: string, gap: number])[];
  yards?: readonly (readonly [x: number, z: number, wide: number, deep: number])[];
  // Its woods are bamboo, and its river was dug with a ruler.
  bamboo?: boolean;
  canal?: boolean;
  // Open water as basins with land left standing in them, and the anchorage
  // in front of either base. `gates` is where enemy ships sail in.
  sea?: { basins: readonly Shape[]; lands?: readonly Shape[]; moorings: readonly [Pair, Pair]; gates?: readonly Pair[] };
};
// A disc, a rounded beam from one point to another, or an upright rectangle
// with its corners.
type Shape = readonly ['disc', x: number, z: number, radius: number]
  | readonly ['beam', x: number, z: number, x2: number, z2: number, radius: number]
  | readonly ['rect', x: number, z: number, x2: number, z2: number];

// The bases stand near either end of the map, with room behind them for a
// yard and the whole field in between. Whatever a layout has between them is
// drawn out to match, and what it has behind them moves up. A place to hold in
// the middle and the ways in along the border stay where they are.
const OUT = 130;
function widen(plan: Layout): Layout {
  const {out = OUT, homes, sea} = plan;
  const [west,east] = homes.map(([x]) => { const d = Math.abs(x); return d > 20 && d < out ? d : out; });
  const far = (x: number) => {
    const d = Math.abs(x), home = x < 0 ? west : east;
    return Math.sign(x)*(d < home ? d*out/home : d < 162 ? out+(d-home)*(162-out)/(162-home) : d);
  };
  const move = <P extends readonly [number, ...unknown[]]>(p: P) => [far(p[0]),...p.slice(1)] as unknown as P;
  const shape = (s: Shape): Shape => s[0] === 'disc' ? ['disc',far(s[1]),s[2],s[3]] :
    s[0] === 'rect' ? ['rect',far(s[1]),s[2],far(s[3]),s[4]] : ['beam',far(s[1]),s[2],far(s[3]),s[4],s[5]];
  return {
    ...plan, homes:[move(homes[0]),move(homes[1])], river:plan.river?.map(move), sites:plan.sites.map(move), hills:plan.hills?.map(move),
    chains:plan.chains?.map(([x,z,x2,z2,radius]) => [far(x),z,far(x2),z2,radius] as const), clearings:plan.clearings.map(move), woods:plan.woods.map(move),
    lanes:plan.lanes?.map(lane => lane.map(move)), entries:plan.entries?.map(move), camps:plan.camps?.map(move), exit:plan.exit && move(plan.exit),
    sea:sea && { basins:sea.basins.map(shape), lands:sea.lands?.map(shape), moorings:[move(sea.moorings[0]),move(sea.moorings[1])], gates:sea.gates?.map(move) },
  };
}

// A wall of rock all the way round a place. Only aircraft get in.
const ring = ([x,z]: Pair, fresh: boolean, wide = 17, thick = 4.8): [number, number, number, number, number][] => fresh ? Array.from({ length:11 },(_,i) => {
  const at = (k: number) => { k %= 11; const a = k/11*6.283+.39, r = wide*(1+.2*Math.sin(a*2+x)+.13*Math.sin(a*3+z*1.7)+.07*Math.sin(a*5+x*.7)); return [x+Math.cos(a)*r*1.12,z+Math.sin(a)*r*.96] as const; };
  return [...at(i),...at(i+1),thick*(.82+.34*Math.abs(Math.sin(i*1.9+x)))];
}) : Array.from({ length:8 },(_,i) => {
  const at = (k: number) => [x+Math.cos(k*Math.PI/4+.39)*wide,z+Math.sin(k*Math.PI/4+.39)*wide] as const;
  return [...at(i),...at(i+1),thick];
});

export const layouts = {
  ...COUNTRY,
  steppe2: {
    homes: [[-130,0],[130,0]],
    sites: [[0,0],[-42,-50],[42,50]],
    lanes: [[[-84,-44],[-42,-50],[0,-44],[44,-50],[84,-38]],[[-70,2],[0,0],[70,-2]],[[-84,38],[-44,50],[0,44],[42,50],[84,44]]],
    chains: [[-6,-82,2,-58,5.6],[-64,-78,-58,-64,4],[-43,-27,-29.5,-30.5,4],[-11.5,-31,0,-28,4]],
    clearings: [[-60,8],[-100,20]],
    woods: [],
    bumps: [[-27,16,8.2,-90,60],[-66,-24,7,-90,60],[-70,58,6.2,-120,120]],
    belts: [[-26,-68,9,.15,.9],[-92,-64,9,.2,.9],[-46,34,8,-.15,.85],[-96,30,7,.9,.8]],
    towns: [[-6,-7,0,2]],
    plugs: [[-16,-31,2.3],[-20.4,-30,2.5],[-24.6,-31,2.1]],
    cover: [['wreck',-40,-7,1.3],['wreck',-46,8,1.8],['crates',-17,-9,1.57],['wall',-14,31,.2],['wreck',-20,-43,1.4]],
    mirror: true,
  },
  valleys2: {
    homes: [[-130,0],[130,0]],
    sites: [[0,0],[-34,-54],[34,54]],
    chains: [[-92,-27,-58,-25,4.8],[-40,-25,-14,-27,4.6],[-92,27,-62,25,4.6],[-42,26,-14,24,4.8]],
    lanes: [[[-84,-48],[-34,-54],[20,-50],[80,-46]],[[-80,0],[0,0],[80,0]],[[-80,46],[-20,50],[34,54],[84,48]]],
    clearings: [[-52,46],[0,-26],[-51,26]],
    woods: [],
    bumps: [[-52,11,7,-90,90],[-8,-39,6.2,-60,120],[-74,64,6.4,60,200]],
    belts: [[-60,-68,10,.05,.95],[-28,38,7,.1,.8],[-104,46,8,.9,.8]],
    plugs: [[-53.5,-25.5,2.5],[-49.2,-24.6,2.7],[-45,-25.6,2.4]],
    cover: [['wall',-9,-9,.8],['wreck',-16,7,1.2],['crates',-9,11,-.7],['wreck',-30,-5,1.5],['wall',-36,-44,1.4],['wreck',-60,-44,1.4]],
    mirror: true,
  },
  corners2: {
    homes: [[-130,-44],[130,44]],
    sites: [[0,0],[-60,46],[60,-46]],
    chains: [[-40,-82,-30,-62,4.8],[-70,-4,-50,10,4.4],[-34,20,-20,32,4]],
    lanes: [[[-76,-50],[-10,-46],[60,-46],[90,-10]],[[-80,-24],[-40,-12],[0,0],[40,12],[80,24]],[[-90,10],[-60,46],[10,46],[76,50]]],
    clearings: [[-96,-20]],
    woods: [],
    bumps: [[-15,14,8.2,-60,120],[-50,-30,6.4,-90,40],[-98,32,6.6,-10,150],[2,-27,6.4,0,180]],
    belts: [[-60,-66,9,.1,.9],[-34,62,9,.05,.9],[-112,8,7,1.3,.8],[-26,-28,6,.5,.8]],
    towns: [[-74,56,1.5708,2]],
    cover: [['wall',-11,-10,.9],['wreck',-22,-2,.9],['wreck',-34,-42,1.5],['wall',-46,38,1.2]],
    mirror: true,
  },
  narrows2: {
    homes: [[-130,0],[130,0]],
    river: [[-10,-54],[0,0,1],[10,54]],
    sites: [[0,0],[-50,36],[50,-36]],
    chains: [[-62,-26,-40,-16,4.6]],
    clearings: [[-92,8]],
    woods: [],
    bumps: [[-27,17,7.6,-90,130],[-36,-42,7,-90,40],[-82,56,6.6,20,200]],
    belts: [[-26,-26,6,.9,.8],[-24,44,7,1.2,.85],[-96,-34,9,.5,.9],[-64,66,9,.1,.9]],
    towns: [[-26,-7,0,2]],
    cover: [['crates',-13,9,1.57],['wall',-15,-8,1.57],['wreck',-26,-58,1.5],['wall',-17,-47,1.57],['wreck',-40,4,1.3]],
    mirror: true,
  },
  // Five bridges, three of them wide enough to fight on.
  delta: {
    homes: [[-120,0],[120,0]],
    river: [[0,-60,1],[0,-30],[0,0,1],[0,30],[0,60,1]],
    sites: [[0,-60],[0,0],[0,60]],
    hills: [[20,12.5,3.8],[20,-12.5,3.8],[8.5,38,2.6],[8.5,-38,2.6],[40,37,3.3],[40,-37,3.3],[46,12,3.7],[46,-12,3.7],
      [74,47,5.3],[74,-47,5.3],[98,36,4.4],[98,-36,4.4],[135,55,5.7],[135,-55,5.7],[18,70,4.2],[18,-70,4.2],[59,68,3.1],[59,-68,3.1]],
    clearings: [[105,6],[105,-6],[47,25],[47,-25],[20,53],[20,-53],[24,3],[24,-3]],
    woods: [[14,6,5,.09],[32,19,9,.41],[56,8,8,-.13],[60,36,9,.43],[91,13,8,-.65],[116,51,11,.34],[16,46,6,-.54],[49,53,10,.28],
      [14,-6,5,-.09],[32,-19,9,-.41],[56,-8,8,.13],[60,-36,9,-.43],[91,-13,8,.65],[116,-51,11,-.34],[16,-46,6,.54],[49,-53,10,-.28]],
    mirror: true,
  },
  // A river in two long bends with one bridge in the open middle.
  bend: {
    homes: [[-104,0],[104,0]],
    river: [[10,-50],[0,0,1],[-10,50]],
    sites: [[0,0],[-46,-42],[46,42]],
    chains: [[-88,-70,-66,-62,4],[30,-76,32,-60,4.2]],
    hills: [[-34,20,3.6],[-58,34,4],[24,-22,3.2],[-128,44,5]],
    clearings: [[-90,8],[-40,-6],[-26,56],[-66,-24],[26,-60]],
    woods: [[-30,-24,9,.5],[-58,12,8,-.4],[-88,40,11,.3],[-40,64,9,.1],[62,-62,10,.2],[70,-30,8,-.6],[20,-34,6,.9]],
    mirror: true,
  },
  // A mountain wall across the middle with three passes.
  gorge: {
    homes: [[-116,0],[116,0]],
    sites: [[0,-47],[0,0],[0,47]],
    chains: [[-3,-80,2,-58,5.4],[-4,-36,4,-12,5.2],[30,-70,46,-54,3.8]],
    hills: [[-26,8,3.4],[-48,-52,4.2],[-66,44,3.8],[-90,-52,5],[-30,-62,3.2],[-84,58,4.6]],
    clearings: [[-98,6],[-44,2],[-24,-28],[-22,34],[-66,-60],[-60,52]],
    woods: [[-40,18,9,.4],[-72,-24,10,-.3],[-30,-44,7,.8],[-50,62,10,.1],[-104,46,10,-.4],[-18,-12,5,1.2],[-80,26,7,.5]],
    lanes: [[[-14,-47],[0,-47],[14,-47]],[[-14,0],[0,0],[14,0]],[[-14,47],[0,47],[14,47]]],
    mirror: true,
  },
  // Two parallel ridges split the map into three long valleys.
  valleys: {
    homes: [[-122,0],[122,0]],
    sites: [[0,0],[-30,-54],[30,54]],
    chains: [[-78,-27,-14,-25,4.6],[-78,27,-14,25,4.6]],
    hills: [[-6,-70,3.6],[-50,-68,4],[-52,-9,3],[-96,-52,4.6],[-96,54,4.6]],
    clearings: [[-104,8],[-34,8],[-62,-10],[-56,46],[-8,48],[-72,-52]],
    woods: [[-44,-10,8,.1],[-26,12,6,-.3],[-60,50,10,.2],[-20,-44,7,.5],[-84,-60,9,-.2],[-10,64,7,.1],[-100,30,7,.7]],
    lanes: [[[-80,-52],[0,-48],[80,-46]],[[-80,0],[0,0],[80,0]],[[-80,46],[0,48],[80,52]]],
    mirror: true,
  },
  // Open country. Armour and aircraft decide the day.
  steppe: {
    homes: [[-96,0],[96,0]],
    sites: [[0,0],[-28,-48],[28,48]],
    hills: [[-38,16,3.8],[-64,-12,4.2],[-14,30,3],[-74,52,5],[-118,-46,5.4],[-20,-70,3.4],[20,-14,2.8]],
    clearings: [[-82,8],[-42,0],[-16,-18],[-50,40],[-8,62],[-66,-58]],
    woods: [[-52,34,8,.2],[-26,-26,6,-.5],[-90,-40,9,.4],[-34,64,9,.1],[-120,30,10,1.1],[16,-60,8,-.2]],
    lanes: [[[-40,-44],[0,-46],[40,-40]],[[-40,4],[0,0],[40,-4]],[[-40,40],[0,46],[40,44]]],
    mirror: true,
  },
  // The enemy sits behind a wall with two gates.
  fortress: {
    homes: [[-112,0],[120,0]],
    sites: [[18,-50],[18,50]],
    chains: [[74,-80,72,-40,5.4],[74,-14,74,14,5.6],[72,40,74,80,5.4],[-34,-26,-26,-6,4],[-26,18,-36,34,4]],
    hills: [[36,-8,3.8],[36,20,3.6],[-64,-52,4.8],[-64,54,4.8],[0,-26,3.4],[2,24,3.4],[44,-60,3.6],[44,62,3.6]],
    clearings: [[-96,8],[-96,-8],[-40,0],[-14,-52],[-14,54],[52,-28],[52,30],[34,0],[104,14],[104,-14]],
    woods: [[-52,14,9,.3],[-54,-18,8,-.4],[10,2,7,.9],[-6,-66,10,.1],[-8,68,10,-.1],[50,-46,8,.5],[52,48,8,-.5],[96,46,9,.2],[96,-48,9,-.2],[-92,50,10,.3],[-90,-52,10,-.3]],
    lanes: [[[-40,-46],[20,-40],[73,-27]],[[-40,46],[20,40],[73,27]]],
    camps: [[60,-27],[60,27]],
  },
  // The player holds the centre and is attacked from every side.
  bastion: {
    homes: [[0,0],[146,0]],
    sites: [[-72,-38],[72,38]],
    chains: [[-46,-34,-24,-44,4.2],[24,-44,46,-34,4.2],[46,34,24,44,4.2],[-24,44,-46,34,4.2]],
    hills: [[-52,-10,3.4],[-52,12,3.4],[52,-12,3.4],[52,10,3.4],[-104,30,5],[104,-30,5],[-8,-60,3.6],[10,60,3.6],[-124,-54,5.4],[124,54,5.4]],
    clearings: [[-28,0],[28,0],[0,-32],[0,32],[-72,10],[72,-10],[-40,-62],[40,62]],
    woods: [[-74,56,10,.2],[74,-56,10,.2],[-86,-10,9,1.1],[86,12,9,1.1],[-30,64,8,0],[30,-66,8,0],[-120,-20,9,1.4],[120,20,9,1.4],[-60,-60,8,.4],[60,62,8,.4]],
    lanes: [[[70,0]]],
    entries: [[-152,0],[152,0],[-60,-74],[60,74],[60,-74],[-60,74]],
  },
  // Mountains funnel every attack into two passes in front of the base.
  redoubt: {
    homes: [[-116,0],[148,0]],
    sites: [[-6,-34],[-6,36]],
    chains: [[-66,-80,-64,-42,5.4],[-64,-14,-64,14,5.6],[-64,42,-66,80,5.4]],
    hills: [[-34,0,4],[-20,-60,4.4],[-20,62,4.4],[24,-12,4],[26,16,4],[58,-46,5],[58,48,5],[96,-14,4.6],[98,20,4.6]],
    clearings: [[-98,-10],[-98,10],[-84,-34],[-84,36],[-36,-30],[-36,32],[12,0],[46,0],[80,-56],[80,58]],
    woods: [[-46,-54,9,.4],[-46,56,9,-.4],[6,-10,8,.9],[34,-36,9,.2],[34,40,9,-.2],[72,0,10,1.2],[104,-50,11,.2],[104,54,11,-.2],[-92,56,10,.1],[-92,-56,10,-.1]],
    lanes: [[[-64,-28],[0,-20],[70,-26]],[[-64,28],[0,20],[70,30]]],
    entries: [[152,-52],[152,0],[152,52],[60,-74],[60,74]],
  },
  // Staggered walls force a winding march.
  maze: {
    homes: [[-120,0],[120,0]],
    sites: [[-39,42],[39,-42],[0,0]],
    chains: [[-62,-80,-62,14,4.6],[-22,-14,-22,80,4.6]],
    hills: [[-42,-26,3.6],[-90,46,4.6],[-94,-50,4.6],[-2,-48,3.4],[-42,66,3.6]],
    clearings: [[-102,8],[-78,40],[-42,14],[-40,-56],[-6,-24],[-84,-26]],
    woods: [[-80,-10,9,1.3],[-44,-8,7,.3],[-74,62,9,.1],[-10,-64,8,.1],[-96,28,7,.6],[-34,30,6,1],[-6,30,6,1.4]],
    lanes: [[[-62,42],[-42,20],[-22,-36],[22,36],[42,-20],[62,-42]]],
    mirror: true,
  },
  // Bases in opposite corners with a broken ridge between them.
  corners: {
    homes: [[-116,-44],[116,44]],
    sites: [[0,0],[-52,42],[52,-42]],
    chains: [[-36,-76,-20,-60,4.6],[-46,8,-22,22,4]],
    hills: [[-92,22,4],[-84,48,5],[-10,56,3.6],[-128,20,4.6],[-58,-30,3.6]],
    clearings: [[-98,-28],[-74,-52],[-52,-8],[-28,50],[-16,-8],[-96,30]],
    woods: [[-62,-60,8,.2],[-70,30,8,.6],[-32,64,9,.1],[-34,-18,7,.9],[-104,62,9,.1],[-6,34,6,-.4],[-130,2,7,1.3]],
    lanes: [[[-60,-44],[0,-44],[60,-20]],[[-44,-10],[0,0],[44,10]],[[-60,20],[0,44],[60,44]]],
    mirror: true,
  },
  // The river runs close to the enemy, so every attack must cross it.
  fords: {
    homes: [[-112,0],[122,0]],
    river: [[34,-46],[42,0,1],[34,46]],
    sites: [[42,0],[-22,-50],[-22,50]],
    chains: [[70,-70,64,-56,4.4],[70,72,64,58,4.4],[-56,-28,-44,-16,4],[-56,30,-44,18,4]],
    hills: [[10,-22,3.8],[10,24,3.8],[-20,0,3.6],[76,-22,3.8],[76,22,3.8],[-90,-56,5],[-90,58,5],[2,-68,4],[2,70,4]],
    clearings: [[-96,8],[-96,-8],[-36,-6],[-6,34],[-6,-34],[18,-60],[18,62],[60,-34],[60,34],[108,12]],
    woods: [[-74,14,8,.4],[-72,-16,8,-.4],[-36,28,7,.2],[-36,-30,7,-.2],[14,2,7,1.1],[8,48,8,.6],[8,-50,8,-.6],[92,46,10,.2],[92,-48,10,-.2],[-46,64,10,.1],[-46,-64,10,-.1],[62,8,5,1.2]],
  },
  // Three walled camps, one behind the other.
  camps: {
    homes: [[-118,0],[148,0]],
    sites: [[14,-46],[52,4],[14,50]],
    chains: [[-6,-72,-4,-58,4.2],[30,-66,34,-44,4.2],[34,-10,34,12,4.4],[70,-14,72,16,4.4],[-4,62,-6,74,4.2],[30,46,34,68,4.2]],
    hills: [[-44,-10,4],[-44,18,4],[-70,-50,5],[-70,54,5],[6,2,3.8],[100,-40,5],[100,44,5],[-24,-28,3.6],[-24,30,3.6],[-3,-32,4],[-3,36,4]],
    clearings: [[-100,8],[-100,-8],[-58,4],[-30,-52],[-30,58],[-14,4],[52,-34],[54,42],[92,0]],
    woods: [[-62,28,9,.3],[-60,-28,9,-.3],[-22,12,7,.8],[-36,68,9,.1],[-38,-68,9,-.1],[54,-60,10,.2],[60,64,10,-.2],[94,20,9,1.1],[118,-20,10,1.3],[-92,50,9,.4],[-90,-52,9,-.4]],
    lanes: [[[-50,-40],[-20,-48],[14,-46]],[[-50,4],[12,12],[32,26],[52,4]],[[-50,46],[-20,50],[14,50]]],
    entries: [[152,-50],[152,0],[152,52]],
    camps: [[14,-46],[52,4],[14,50]],
  },
  // A long road through enemy posts. Used by raids without a base.
  trek: {
    homes: [[-142,-34],[148,40]],
    sites: [],
    chains: [[-96,-80,-94,-30,4.8],[-96,6,-94,80,4.8],[-40,-16,-38,80,4.8],[16,-80,18,18,4.8],[70,-14,72,80,4.8]],
    hills: [[-66,-56,4],[-68,20,4],[-10,-34,4.2],[-12,42,3.8],[56,18,4],[44,56,4],[96,-52,4.6],[104,16,4.6],[126,-10,4]],
    clearings: [[-118,28],[-68,-14],[-66,60],[-12,-60],[-10,8],[44,-50],[44,28],[92,-28],[118,58]],
    woods: [[-120,-60,9,.2],[-74,-34,8,.8],[-62,40,9,1.2],[-18,-12,7,.4],[-14,66,9,.1],[30,-30,8,1],[52,-66,9,.1],[36,42,7,.5],[90,36,9,1.2],[110,-32,8,.3],[132,-60,9,.1],[-124,58,9,.1]],
    lanes: [[[-95,-12],[-39,-40],[17,44],[71,-40]]],
    entries: [[152,-56],[152,0]],
    camps: [[-66,-14],[-10,14],[44,-28],[44,28],[100,-28],[118,34]],
    exit: [146,44],
  },
  // Two far bridges and a river that wanders the whole width between them.
  narrows: {
    homes: [[-108,0],[108,0]],
    river: [[-8,-52],[8,52]],
    sites: [[-44,34],[44,-34]],
    chains: [[-52,-20,-28,-12,4.4]],
    hills: [[-26,14,3.8],[-66,20,4.2],[-36,-36,3.8],[-78,-54,5],[-70,58,4.8],[-22,66,3.6],[-126,46,5]],
    clearings: [[-92,8],[-92,-10],[-46,2],[-26,-64],[-14,38],[-62,-34],[-44,58]],
    woods: [[-40,18,7,.3],[-58,-2,8,-.2],[-90,-36,9,.5],[-50,-64,9,.1],[-96,46,9,-.4],[-20,-26,6,.8],[-16,22,5,1.2]],
    mirror: true,
  },
  // One long beach. The armies meet on the dunes while the fleets fight
  // offshore between two small islands.
  coast: {
    homes: [[-112,6],[112,6]],
    sites: [[0,-46],[0,4]],
    chains: [[-34,-64,-24,-28,4.4],[34,-64,24,-28,4.4]],
    hills: [[-62,-20,4],[62,-20,4],[-86,-58,5],[86,-58,5],[-52,8,3.2],[52,8,3.2],[-134,-44,5],[134,-44,5],[0,-22,3.6]],
    clearings: [[-94,-8],[94,-8],[-40,2],[40,2],[-56,-46],[56,-46],[-30,48],[30,48],[0,64],[-86,52],[86,52]],
    woods: [[-74,2,8,.3],[74,2,8,-.3],[-52,-62,9,.2],[52,-62,9,-.2],[-20,12,6,.1],[20,12,6,-.1],[-110,-44,10,.2],[110,-44,10,-.2],[-66,-40,7,.8],[66,-40,7,-.8]],
    lanes: [[[-46,-44],[0,-46],[46,-44]],[[-40,-6],[0,4],[40,-6]]],
    sea: { basins: [['rect',-220,28,220,140]], lands: [['disc',-52,58,8],['disc',52,58,8]], moorings: [[-104,40],[104,40]] },
  },
  // A wide bay bites into the coast between the two bases.
  bay: {
    homes: [[-101,7],[101,7]],
    sites: [[0,-50],[-52,-46],[52,-46]],
    hills: [[-26,-34,4],[26,-34,4],[-78,-34,4.6],[78,-34,4.6],[-132,34,5],[132,34,5],[-132,-52,5],[132,-52,5],[0,-70,3.6],[-104,54,4.6],[104,54,4.6]],
    clearings: [[-88,-14],[88,-14],[-28,-54],[28,-54],[0,-30],[-40,20],[40,20],[0,62],[-112,36],[112,36]],
    woods: [[-88,-54,9,.3],[88,-54,9,-.3],[-40,-68,8,.1],[40,-68,8,-.1],[-126,4,8,1.2],[126,4,8,-1.2],[-92,40,8,.6],[92,40,8,-.6],[-52,-22,6,.2],[52,-22,6,-.2]],
    lanes: [[[-70,-24],[-40,-44],[0,-46],[40,-44],[70,-24]]],
    sea: { basins: [['beam',-58,26,58,26,30],['rect',-68,36,68,140]], lands: [['disc',0,30,11]], moorings: [[-68,18],[68,18]] },
  },
  // A channel from shore to shore. Causeways at either end carry the tanks.
  strait: {
    homes: [[-96,-46],[96,46]],
    out: 108,
    sites: [[0,-46],[0,46]],
    chains: [[-52,-74,-46,-56,4.2]],
    hills: [[-62,-36,4],[-28,-30,3.4],[30,-34,3.6],[62,-58,5],[-126,-62,5],[112,-34,4.4],[84,-64,4]],
    clearings: [[-78,-34],[-34,-54],[34,-56],[70,-34],[-122,-26],[-40,4],[0,-10],[132,-50]],
    woods: [[-74,-62,8,.3],[-44,-36,7,.2],[18,-66,9,.1],[50,-38,7,-.3],[98,-52,9,.3],[126,-30,8,.9],[-126,-40,7,.4]],
    lanes: [[[-134,-34],[-148,0],[-134,34],[0,46],[70,46]],[[-70,-46],[0,-46],[134,-34],[148,0],[134,34]]],
    sea: { basins: [['beam',-116,0,116,0,20]], moorings: [[-90,-8],[90,8]] },
    mirror: true,
  },
  // A headland divides the northern sea. Whoever holds its tip watches both
  // halves of the water.
  cape: {
    homes: [[-110,26],[110,26]],
    sites: [[0,-22],[0,52]],
    hills: [[-14,24,3.6],[14,24,3.6],[-52,44,4.4],[52,44,4.4],[-34,66,4],[34,66,4],[-134,58,5],[134,58,5],[-76,62,4.4],[76,62,4.4]],
    clearings: [[-92,40],[92,40],[-34,40],[34,40],[0,4],[-60,-20],[60,-20],[-30,-52],[30,-52],[0,70]],
    woods: [[-70,38,8,.3],[70,38,8,-.3],[-22,46,6,.8],[22,46,6,-.8],[-12,-4,5,1.3],[12,-4,5,-1.3],[-104,62,9,.1],[104,62,9,-.1],[-52,68,8,.1],[52,68,8,-.1]],
    lanes: [[[-70,50],[0,52],[70,50]],[[-70,30],[-24,36],[0,38],[24,36],[70,30]]],
    sea: { basins: [['rect',-220,-140,220,6]], lands: [['beam',0,40,0,-22,19]], moorings: [[-100,-10],[100,-10]] },
  },
  // Two islands with nothing but water between them.
  islands: {
    homes: [[-116,0],[116,0]],
    out: 124,
    sites: [],
    hills: [[-140,-30,5],[-138,32,4.6],[-112,-38,3.8]],
    clearings: [[-100,-16],[-130,18],[-62,-34],[-58,30],[-24,0],[-10,-58],[-84,52]],
    woods: [[-142,2,9,1.4],[-122,38,8,.2],[-118,-32,7,.4],[-104,24,5,.8]],
    lanes: [[[-60,0],[0,0],[60,0]],[[-60,-40],[0,-46],[60,-40]]],
    sea: { basins: [['rect',-220,-140,220,140]], lands: [['beam',-124,-20,-124,20,27],['disc',-46,-52,8],['disc',-30,26,7]], moorings: [[-84,0],[84,0]] },
    mirror: true,
  },
  // A lake with dry land all the way round. Guns on the water reach both roads.
  lagoon: {
    homes: [[-102,0],[102,0]],
    sites: [[0,-54],[0,54]],
    chains: [[-34,-76,-26,-64,3.8]],
    hills: [[-62,-46,4],[-34,-42,3.4],[-128,-34,5],[-126,40,5],[-72,58,4.4],[36,-44,3.4]],
    clearings: [[-90,-22],[-54,-58],[-24,-50],[24,-58],[-92,24],[-26,0],[0,-16],[-58,46]],
    woods: [[-84,-50,8,.4],[-48,-34,6,.2],[-16,-68,8,.1],[20,-44,6,-.2],[-132,2,8,1.3],[-94,48,8,-.3],[60,-62,9,.2]],
    lanes: [[[-74,-34],[0,-50],[74,-34]],[[-74,34],[0,50],[74,34]]],
    sea: { basins: [['beam',-58,0,58,0,29]], lands: [['disc',0,0,7]], moorings: [[-70,0],[70,0]] },
    mirror: true,
  },
  // Cold inlets cut deep into the mountains and leave one narrow road.
  fjord: {
    homes: [[-112,2],[112,2]],
    sites: [[0,-56],[-46,-52],[46,-52]],
    chains: [[-74,-72,-66,-44,4.4],[74,-72,66,-44,4.4],[-26,-76,-22,-64,4],[26,-76,22,-64,4]],
    hills: [[-74,-8,4.4],[74,-8,4.4],[-24,-4,4.6],[24,-4,4.6],[-136,-40,5],[136,-40,5],[-100,-54,4.6],[100,-54,4.6],[-22,-26,3.6],[22,-26,3.6]],
    clearings: [[-94,-16],[94,-16],[-58,-30],[58,-30],[0,-34],[-48,8],[48,8],[0,50],[-90,48],[90,48]],
    woods: [[-88,-34,8,.3],[88,-34,8,-.3],[-134,-10,8,1.3],[134,-10,8,-1.3],[-54,-68,7,.2],[54,-68,7,-.2],[-10,-20,5,.9],[10,-20,5,-.9],[-120,-60,9,.1],[120,-60,9,-.1]],
    lanes: [[[-84,-28],[-46,-44],[0,-48],[46,-44],[84,-28]]],
    sea: { basins: [['rect',-220,24,220,140],['beam',-50,40,-50,-8,10],['beam',50,40,50,-8,10],['beam',0,40,0,10,9]],
      lands: [['disc',-26,56,7],['disc',26,56,7]], moorings: [[-104,36],[104,36]] },
  },
  // Three forts guard an enemy harbour. They can be taken from the road or
  // softened up from the sea first.
  port: {
    homes: [[-118,-14],[148,-27]],
    sites: [[-10,-34],[54,-6],[104,-40]],
    chains: [[-52,-74,-48,-46,4.6],[20,-72,26,-50,4.4],[72,-70,74,-40,4.4]],
    hills: [[-66,-22,4],[-30,-14,3.6],[12,-12,3.6],[82,-14,3.6],[-128,-56,5],[-88,-52,4.6],[134,-62,5],[126,-10,4]],
    clearings: [[-98,-26],[-74,-38],[-40,-34],[-26,-58],[22,-30],[54,-42],[90,-60],[-60,26],[0,34],[60,40],[-100,42]],
    woods: [[-100,-40,8,.3],[-54,-12,7,-.2],[-10,-62,9,.1],[38,-24,6,.5],[56,-62,9,.1],[118,-62,9,.2],[-136,-14,8,1.3],[88,-2,6,.2]],
    lanes: [[[-60,-34],[-10,-34],[26,-34],[54,-6],[88,-28],[104,-40]]],
    entries: [[152,-52],[152,-30],[132,-72]],
    camps: [[-10,-34],[54,-6],[104,-40]],
    sea: { basins: [['rect',-220,8,220,140],['beam',138,12,220,12,13]], lands: [['beam',54,20,54,0,17],['disc',-30,56,7],['disc',104,58,8]], moorings: [[-110,22],[128,24]], gates: [[156,30],[156,64]] },
  },
  // A run through hostile waters. Every island on the way carries guns.
  convoy: {
    homes: [[-142,30],[148,-40]],
    sites: [],
    hills: [[-84,-42,3.6],[-34,38,3.6],[24,-38,3.6],[82,34,3.6]],
    clearings: [[-112,-10],[-78,8],[-52,-26],[-8,2],[20,34],[44,-6],[72,-40],[100,8],[124,44]],
    woods: [[-78,-34,6,.4],[-40,46,6,.2],[30,-46,6,.3],[76,42,6,.6]],
    lanes: [[[-80,0],[0,0],[80,0]]],
    entries: [[152,0]],
    camps: [[-78,-46],[-34,46],[24,-46],[82,44]],
    exit: [146,-40],
    sea: { basins: [['rect',-220,-140,220,140]], lands: [['beam',-86,-50,-70,-46,16],['beam',-42,50,-26,48,16],['beam',16,-50,32,-48,16],['beam',74,48,92,46,16]],
      moorings: [[-142,30],[148,-40]], gates: [[154,40],[154,0],[40,74]] },
  },
  // The player holds a lone island. Everything comes by sea or by air.
  citadel: {
    homes: [[0,0],[150,0]],
    sites: [],
    hills: [[-33,-13,3.6],[33,13,3.6],[-31,15,3.2],[31,-15,3.2]],
    clearings: [[-24,0],[24,0],[0,-19],[0,19],[-64,-20],[64,20],[-20,52],[24,-52]],
    woods: [[-39,2,4,1.3],[39,-2,4,1.3],[-13,-22,4.4,.1],[13,22,4.4,.1],[19,-20,4,.5],[-19,20,4,.5]],
    lanes: [[[40,0]]],
    entries: [[-154,0],[154,0]],
    sea: { basins: [['rect',-220,-140,220,140]], lands: [['beam',-18,0,18,0,27],['disc',-96,-44,9],['disc',96,44,9]],
      moorings: [[-54,0],[54,0]], gates: [[-154,-30],[154,30],[-150,40],[150,-40],[0,-74],[0,74]] },
  },
  // Installations on high ground with cliffs all round. The way in is through
  // the air.
  mesa: {
    homes: [[-116,0],[126,0]],
    sites: [[-24,-6],[34,2]],
    rings: [[14,-49],[16,51],[76,-46],[78,48]],
    hills: [[-54,-44,4.4],[-56,46,4.4],[-34,20,3.6],[46,-20,3.4],[48,26,3.4],[-84,-58,5],[-84,58,5],[112,-56,4.6],[112,56,4.6]],
    clearings: [[-98,8],[-98,-8],[-56,2],[-20,-34],[-20,34],[8,2],[56,0],[98,12]],
    woods: [[-70,22,9,.3],[-70,-22,9,-.3],[-34,-60,9,.1],[-34,62,9,-.1],[46,-62,7,.3],[46,64,7,-.3],[-6,14,6,.8],[96,-22,8,.5],[96,24,8,-.5]],
    lanes: [[[-60,-14],[-24,-6],[34,2],[70,-4]],[[-60,20],[-10,16],[40,14],[80,10]]],
    entries: [[152,-24],[152,0],[152,24]],
    camps: [[14,-49],[16,51],[76,-46],[78,48]],
  },
  // Works on four islands. Whoever wants them needs a fleet or wings.
  atoll: {
    homes: [[-122,0],[126,-4]],
    out: 122,
    sites: [],
    hills: [[-146,-24,4.4],[-144,26,4.4],[148,20,4.4]],
    clearings: [[-104,14],[-104,-14],[-66,0],[-34,-18],[-30,24],[14,0],[56,6],[92,-30]],
    woods: [[-146,2,8,1.4],[-128,30,7,.2],[-126,-28,7,.3],[148,-6,8,1.4]],
    lanes: [[[-60,0],[0,0],[60,0]]],
    entries: [[152,-8]],
    camps: [[2,-46],[26,46],[74,-40],[86,42]],
    sea: { basins: [['rect',-220,-140,220,140]], lands: [['beam',-130,-14,-130,14,28],['beam',136,-14,136,8,28],['disc',2,-46,17],['disc',26,46,17],['disc',74,-40,16],['disc',86,42,16],['disc',-52,-40,7],['disc',-48,42,7]],
      moorings: [[-88,0],[92,-2]], gates: [[40,-74],[50,74],[108,-72],[110,72]] },
  },
  // Basins between steep ridges, each with only two ways in.
  highland: {
    homes: [[-118,-30],[120,30]],
    sites: [[-24,42],[24,-42],[0,0]],
    chains: [[-78,-4,-46,-14,4.8],[-50,-16,-34,-40,4.8],[-6,-80,2,-52,5],[-10,18,16,26,4.8],[46,14,78,4,4.8],[34,40,50,18,4.8]],
    hills: [[-84,30,4.4],[-62,58,4.4],[84,-30,4.4],[62,-58,4.4],[-128,34,5],[128,-34,5],[-14,-26,3.6],[34,-14,3.6]],
    clearings: [[-100,-22],[-96,-44],[-58,-34],[-54,20],[-34,62],[4,46],[40,0],[62,-34],[98,18]],
    woods: [[-92,8,9,.4],[-66,-58,9,.1],[-30,18,7,.6],[-30,-64,8,.3],[14,66,9,.1],[56,48,9,-.3],[96,-8,9,.4],[24,-68,8,.2],[70,24,7,.5]],
    lanes: [[[-70,-40],[-20,-50],[24,-42],[70,-16]],[[-80,14],[-24,42],[30,56],[70,40]]],
    entries: [[152,-20],[152,30],[70,-74]],
  },
  // Green land round four ponds, in the middle of nowhere.
  oasis: {
    homes: [[-114,20],[114,-20]],
    sites: [[0,-2],[-34,-48],[34,48]],
    chains: [[-66,-72,-60,-52,4.4]],
    hills: [[-80,-14,4],[-14,30,3.8],[-54,62,4.2],[-132,-34,5],[-20,-70,3.6],[-92,58,4.6]],
    clearings: [[-96,28],[-78,48],[-50,-4],[-40,30],[-6,-32],[-88,-40],[-18,12]],
    woods: [[-62,-20,8,.5],[-56,36,8,-.3],[-22,-20,7,.4],[-26,52,7,.1],[-106,-20,9,.8],[-74,8,6,.2],[-4,64,8,.1]],
    lanes: [[[-74,-34],[-34,-48],[14,-42],[74,-40]],[[-64,14],[0,-2],[64,-14]],[[-74,40],[-14,42],[34,48],[74,34]]],
    sea: { basins: [['disc',-46,-24,9],['disc',-36,14,8]], moorings: [[-46,-24],[46,24]] },
    mirror: true,
  },
  // The whole war on one map: a broad front, three roads and an open sea.
  verdict: {
    homes: [[-126,0],[126,0]],
    sites: [[0,-52],[0,-12],[0,26]],
    chains: [[-36,-34,-14,-30,4.4],[14,-30,36,-34,4.4],[-60,-78,-54,-62,4.6],[54,-78,60,-62,4.6]],
    hills: [[-62,-30,4],[62,-30,4],[-38,8,3.8],[38,8,3.8],[-90,-66,4.6],[-150,-60,4],[150,-60,4],[-64,24,3.4],[64,24,3.4]],
    clearings: [[-104,-24],[104,-24],[-70,-8],[70,-8],[-30,-60],[30,-60],[-24,20],[24,20],[-40,58],[40,58],[0,68],[0,-34]],
    woods: [[-80,-44,8,.3],[80,-34,7,-.3],[-22,-70,8,.1],[22,-70,8,-.1],[-48,-12,6,.8],[48,-12,6,-.8],[-16,6,6,.3],[16,6,6,-.3],[-150,10,7,1.2],[150,10,7,-1.2]],
    lanes: [[[-80,-52],[0,-52],[80,-52]],[[-70,-16],[0,-12],[70,-16]],[[-80,16],[0,26],[80,16]]],
    entries: [[152,-60],[152,-16],[152,14]],
    camps: [[88,-60],[80,-14],[90,20]],
    sea: { basins: [['rect',-220,42,220,140],['beam',-134,46,-116,46,19],['beam',116,46,134,46,19]], lands: [['disc',-46,62,7],['disc',46,62,7]], moorings: [[-116,54],[116,54]], gates: [[154,56],[60,74]] },
  },
} satisfies Record<string, Layout>;
export type LayoutName = keyof typeof layouts;

// The sea is stored as the distance to the nearest shore, one sample per
// world unit, negative over water. It reaches past the border of the map.
export const SEA_X = X+24, SEA_Z = Z+20;
export const SEA_W = SEA_X*2, SEA_H = SEA_Z*2;

function depth(x: number, z: number, shape: Shape, turn: number, s: number) {
  const [kind,a,b,c,d = 0,r = 0] = shape as readonly [string, ...number[]];
  const u = x*turn/SPREAD, v = z*turn*s/SPREAD;
  if (kind === 'disc') return (Math.hypot(u-a,v-b)-c)*SPREAD;
  if (kind === 'rect') {
    const dx = Math.max(a-u,u-c), dz = Math.max(b-v,v-d);
    return (Math.hypot(Math.max(dx,0),Math.max(dz,0))+Math.min(0,Math.max(dx,dz)))*SPREAD;
  }
  const vx = c-a, vz = d-b, t = clamp(((u-a)*vx+(v-b)*vz)/(vx*vx+vz*vz || 1),0,1);
  return (Math.hypot(u-a-vx*t,v-b-vz*t)-r)*SPREAD;
}

function flood({basins,lands = []}: NonNullable<Layout['sea']>, mirror: boolean, s: number, start: number) {
  const map = new Float32Array(SEA_W*SEA_H), a = start%7, b = start%11, turns = mirror ? [1,-1] : [1];
  // How far a coast this size may swing out. A pond keeps its shape.
  const swing = basins.map(([kind,...n]) => kind === 'rect' ? 1 : Math.min(1,n[n.length-1]/26)*.8);
  for (let j=0;j<SEA_H;j++) for (let i=0;i<SEA_W;i++) {
    const x = i+.5-SEA_X, z = j+.5-SEA_Z;
    let sea = Infinity, land = Infinity;
    // Bays and spits, the same on both halves of a mirrored map.
    const u = mirror ? Math.abs(x) : x, v = mirror ? z*Math.sign(x || 1) : z, bay = 4.6*Math.sin(u*.043+a*1.7+.6*Math.sin(v*.03))*Math.cos(v*.036+b);
    for (const t of turns) {
      for (const [i,shape] of basins.entries()) sea = Math.min(sea,depth(x,z,shape,t,s)+bay*swing[i]);
      for (const shape of lands) land = Math.min(land,depth(x,z,shape,t,s));
    }
    const wave = 1.7*Math.sin(u*.071+a)*Math.cos(v*.093+b)+1.15*Math.sin(u*.19+v*.13+b)+.5*Math.sin(u*.41-v*.37+a);
    map[j*SEA_W+i] = Math.max(sea,-land)+wave;
  }
  return map;
}

const ease = (t: number) => t*t*(3-2*t);

// Height of the climbable hills, the width of their steep sides, and the
// length and half width of a ramp.
export const MOUND_HEIGHT = 3;
const SIDE = 1.7, RAMP = 7.8, LANE = 2.5;
// Half the width of the slope at the edge of a crater, and how steep it is.
const RUBBLE = 3, SCREE = .5;
// Half the width of the top of a dyke, and the width of either side.
export const DYKE_TOP = 2.3, DYKE_SIDE = 6.4;
// How far a hill reaches on one side, compared to a round one. It never
// bulges where a ramp comes up, or there would be a cliff across the ramp.
export function bulge(m: Pick<Mound,'x' | 'z' | 'ramps'>, way: number) {
  const out = 1+.13*Math.sin(way*2+m.x)+.08*Math.sin(way*3+m.z*1.3)+.045*Math.sin(way*5+m.x*.6);
  let free = 1;
  if (out > 1) for (const turn of m.ramps) free = Math.min(free,ease(clamp((Math.acos(Math.cos(way-turn))-.5)/.5,0,1)));
  return out > 1 ? 1+(out-1)*free : out;
}
function climb(m: Mound, x: number, z: number) {
  const dx = x-m.x, dz = z-m.z, d = Math.hypot(dx,dz);
  if (d > m.reach) return 0;
  // No hill is as round as a plate, nor equally steep all the way round.
  const way = Math.atan2(dx,dz), out = m.round ? m.radius : m.radius*bulge(m,way), side = m.round ? SIDE : SIDE*(1.25+.55*Math.sin(way+m.z));
  let h = ease(clamp((out+side-d)/side,0,1));
  for (const turn of m.ramps) {
    const u = dx*Math.sin(turn)+dz*Math.cos(turn), v = Math.abs(dx*Math.cos(turn)-dz*Math.sin(turn));
    if (u > 0 && v < LANE+1) h = Math.max(h,clamp((m.radius+RAMP-u)/(RAMP+.5),0,1)*clamp(LANE+1-v,0,1));
  }
  return h*MOUND_HEIGHT;
}

// Where a mission needs posts of its own: near the enemy base, spread over
// the map, on the coast, along the road or round the player's base.
export type Posts = { n: number; where: 'rear' | 'lair' | 'wide' | 'shore' | 'road' | 'own' };

// Everything fixed about a battlefield. The same recipe always gives the
// same field, so a saved match can rebuild it.
export class Field {
  readonly homes: readonly [Point, Point];
  readonly crossings: Crossing[];
  readonly sites: Point[];
  readonly ridges: Ridge[] = [];
  readonly clearings: Point[];
  // `width` is how broad a wood is compared with one that stands by itself.
  readonly woods: { x: number; z: number; length: number; angle: number; width: number }[];
  readonly lanes: Point[][];
  readonly entries: Point[];
  readonly camps: Point[];
  readonly exit: Point | null;
  readonly roads: Road[] = [];
  readonly sea: Float32Array | null;
  readonly moorings: Point[];
  readonly gates: Point[];
  readonly mounds: Mound[] = [];
  readonly ruins: Ruin[] = [];
  readonly farms: Farm[] = [];
  readonly piers: Pier[] = [];
  // Gaps that nothing but a row of rocks keeps closed.
  readonly plugs: Ridge[][] = [];
  soil: Soil | null = null;
  readonly ponds: { x: number; z: number; wide: number; deep: number }[] = [];
  // The middle of every dyke, and how far it is to one from each cell.
  readonly dykes: Point[][] = [];
  private levee: Float32Array | null = null;
  readonly stands: Stand[] = [];
  readonly yards: { x: number; z: number; wide: number; deep: number }[] = [];
  readonly bamboo: boolean;
  private readonly canal: boolean;
  // Where superweapons have levelled the ground.
  readonly craters: Patch[] = [];

  // Since the fourteenth edition mountains and hills have a shape of their own,
  // and people live in villages.
  readonly fresh: boolean;

  // A match goes on with the land as it was when it was saved. Before the third
  // edition there was no cover on the maps.
  constructor(layout: LayoutName, readonly biome: Biome, readonly seed: number, flip = false, edition = Infinity, posts?: Posts) {
    const fresh = this.fresh = edition > 13, drawn: Layout = layouts[layout], s = flip ? -1 : 1, roll = dice(seed || 1);
    const plan = widen(drawn.rings ? { ...drawn, chains:[...drawn.chains ?? [],...drawn.rings.flatMap(at => ring(at,fresh))] } : drawn), cover = edition > 2;
    const at = (p: Pair): Point => ({x:p[0]*SPREAD, z:p[1]*s*SPREAD || 0});
    const both = <V,>(list: readonly V[], turn: (v: V) => V) => plan.mirror ? [...list,...list.map(turn)] : [...list];
    const opposite = ([x,z]: Pair): Pair => [-x,-z];
    // Headquarters stand on the construction grid. They are five cells wide, so
    // their middle is that of a cell.
    const middle = (v: number) => (Math.floor(v/CELL)+.5)*CELL;
    const grid = (p: Pair): Point => { const q = at(p); return { x:middle(q.x), z:middle(q.z) }; };
    this.homes = [grid(plan.homes[0]),grid(plan.homes[1])];
    this.sea = plan.sea ? flood(plan.sea,!!plan.mirror,s,seed) : null;
    this.moorings = (plan.sea?.moorings ?? []).map(at);
    this.gates = (plan.sea?.gates ?? plan.sea?.moorings.slice(1) ?? []).map(at);
    this.crossings = (plan.river ?? []).map(([x,z,wide]) => ({...at([x,z]),wide:!!wide})).sort((a,b) => a.z-b.z);
    this.canal = !!plan.canal;
    this.bamboo = !!plan.bamboo;
    const halves = plan.mirror ? [1,-1] : [1];
    for (const t of halves) {
      for (const [x,z,wide,deep] of plan.ponds ?? []) this.ponds.push({ x:x*t*SPREAD, z:z*t*s*SPREAD, wide, deep });
      for (const [x,z,wide,deep] of plan.yards ?? []) this.yards.push({ x:x*t*SPREAD, z:z*t*s*SPREAD, wide:wide*SPREAD, deep:deep*SPREAD });
      for (const [x,z,look,size] of plan.stands ?? []) this.stands.push({ x:x*t*SPREAD, z:z*t*s*SPREAD, look, size });
      for (const [x,z,x2,z2,look,gap] of plan.rows ?? []) {
        const n = Math.floor(Math.hypot(x2-x,z2-z)*SPREAD/gap);
        for (let i=0;i<=n;i++) {
          const u = (i+.5*Math.sin(i*2.3))/n;
          this.stands.push({ x:(x+(x2-x)*u)*t*SPREAD+.7*Math.sin(i*1.7), z:(z+(z2-z)*u)*t*s*SPREAD, look:i%4 === 2 ? 'palm1' : look, size:.86+.24*Math.abs(Math.sin(i*3.1)) });
        }
      }
    }
    // A dyke keeps its distance from the river, and wavers a little.
    for (const off of plan.dykes ?? []) {
      const line: Point[] = [];
      for (let z=-Z-4;z<=Z+4;z+=.8) {
        const lean = (this.course(z+1)-this.course(z-1))/2, k = Math.hypot(1,lean);
        line.push({ x:this.course(z)+off/k+2.2*Math.sin(z*.05+off), z:z-off*lean/k });
      }
      this.dykes.push(line);
    }
    if (this.dykes.length) {
      const far = this.levee = new Float32Array(4*X*Z).fill(30);
      for (const line of this.dykes) for (const p of line) stamp(far,p.x,p.z,0,14);
    }
    this.sites = plan.sites.map(at);
    this.clearings = both(plan.clearings,opposite).map(at);
    this.camps = (plan.camps ?? []).map(at);
    this.exit = plan.exit ? at(plan.exit) : null;
    this.entries = (plan.entries ?? [[152,-40],[152,0],[152,40]] as Pair[]).map(at);
    if (this.sea && cover) this.shoal(dice(seed*13+41),!!plan.mirror);
    this.woods = both(plan.woods,([x,z,length,angle]) => [-x,-z,length,angle] as const)
      .map(([x,z,length,angle]) => ({x:x*SPREAD,z:z*s*SPREAD,length:length*1.08,angle:angle*s,width:1}));
    // Hills give way to the tracks, so every lane is always open.
    this.lanes = plan.lanes ? plan.lanes.map(lane => lane.map(at)) :
      this.crossings.map(c => [this.fork(0,c),{x:c.x-6.5,z:c.z},{x:c.x+6.5,z:c.z},this.fork(1,c)]);
    this.pave(halves.flatMap(t => (plan.paths ?? []).map(way => way.map(([x,z]) => ({ x:x*t*SPREAD, z:z*t*s*SPREAD })))));
    this.uplift(plan,s);
    if (posts) this.settle(posts,dice(seed*29+3));
    this.grow(dice(seed*23+11),!!plan.mirror);
    for (const t of halves) for (const [x,z,length,angle,width = 1] of plan.belts ?? []) this.woods.push({ x:x*t*SPREAD, z:z*t*s*SPREAD, length, angle:angle*s, width });
    if (cover) this.furnish(dice(seed*17+5),!!plan.mirror,plan,s);
    if (plan.tracts) this.till(plan,s);
  }

  // Lays the fields out over whatever is left open in the country they cover.
  private till(plan: Layout, s: number) {
    const soil = this.soil = new Soil(plan.tracts!,plan.mirror ? [1,-1] : [1],s,SPREAD,z => this.course(z));
    for (const r of this.roads) for (const p of r.points) soil.bar(p.x,p.z,r.width+.7,6);
    for (const h of this.homes) for (const [u,v] of [[0,0],[-14,0],[14,0],[0,10],[0,-10]]) soil.bar(h.x+u,h.z+v,24);
    for (const p of this.sites) soil.bar(p.x,p.z,11.5);
    for (const p of this.camps) soil.bar(p.x,p.z,13);
    for (const r of this.ridges) soil.bar(r.x,r.z,r.radius+1.6);
    for (const r of this.ruins) for (const p of r.patches) soil.bar(p.x,p.z,p.radius+2);
    for (const m of this.mounds) { soil.bar(m.x,m.z,m.radius+4.2); for (const a of m.ramps) soil.bar(m.x+Math.sin(a)*(m.radius+6),m.z+Math.cos(a)*(m.radius+6),5); }
    for (const c of this.crossings) for (const d of [-9,9]) soil.bar(c.x+d,c.z,this.span(c)+3);
    for (const w of this.woods) for (let t=-w.length;t<=w.length;t+=2) soil.bar(w.x+Math.cos(w.angle)*t,w.z+Math.sin(w.angle)*t,2+3.2*w.width);
    for (const line of this.dykes) for (const p of line) soil.bar(p.x,p.z,DYKE_TOP+DYKE_SIDE+1.4,4);
    soil.lay(this.wet ? (x,z) => this.bank(x,z) : null);
    for (const t of plan.mirror ? [1,-1] : [1]) for (const way of plan.ditches ?? []) {
      // A ditch is dug straight and only wavers where it has to.
      const pts = way.map(([x,z]) => ({ x:x*t*SPREAD, z:z*t*s*SPREAD }));
      for (let i=1;i<pts.length;i++) {
        const a = pts[i-1], b = pts[i], n = Math.ceil(Math.sqrt(dist2(a,b))/.6);
        for (let k=0;k<=n;k++) {
          const u = k/n, p = { x:a.x+(b.x-a.x)*u, z:a.z+(b.z-a.z)*u };
          p.x += .7*Math.sin(p.z*.11+i);
          p.z += .6*Math.sin(p.x*.09+i);
          if (soil.barred(p.x,p.z) >= .3 && !(this.wet && this.bank(p.x,p.z) < -.5)) stamp(soil.ditch,p.x,p.z,0,8);
        }
      }
    }
  }

  // Whether the map has something of its own in mind for this ground.
  private planned(plan: Layout, x: number, z: number, gap: number) {
    const s = plan.homes[0][1] && Math.sign(this.homes[0].z*plan.homes[0][1]) || 1, turns = plan.mirror ? [1,-1] : [1];
    const spots = [...(plan.bumps ?? []).map(b => [b[0],b[1]]),...(plan.cover ?? []).map(c => [c[1],c[2]]),...(plan.towns ?? []).map(t => [t[0]-Math.sin(t[2])*11,t[1]-Math.cos(t[2])*11])];
    return turns.some(t => spots.some(([a,b]) => Math.hypot(a*t*SPREAD-x,b*t*s*SPREAD-z) < gap));
  }

  // The same thing for the other army, where the map is fair.
  private twin(p: Point, mirror: boolean): Point | null {
    const {homes} = this;
    return mirror ? { x:-p.x, z:-p.z } : homes[0].z === homes[1].z && homes[0].x === -homes[1].x ? { x:-p.x, z:p.z } : null;
  }

  // What makes the open sea dangerous: rocks just under the surface, islands
  // too small and steep to land on, and ships that found them. They lie clear
  // of both harbours and of each other, so a fleet always gets through.
  private shoal(rand: () => number, mirror: boolean) {
    const sea = this.sea!, taken: Patch[] = [];
    // Land comes up to `v` at a distance from the middle of something.
    const lift = (p: Point, reach: number, v: (d: number, a: number) => number) => {
      for (let j=Math.max(0,Math.floor(p.z-reach+SEA_Z));j<=Math.min(SEA_H-1,p.z+reach+SEA_Z);j++) for (let i=Math.max(0,Math.floor(p.x-reach+SEA_X));i<=Math.min(SEA_W-1,p.x+reach+SEA_X);i++) {
        const dx = i+.5-SEA_X-p.x, dz = j+.5-SEA_Z-p.z, k = j*SEA_W+i;
        const d = Math.hypot(dx,dz);
        if (d < reach) sea[k] = Math.max(sea[k],v(d,Math.atan2(dx,dz)));
      }
    };
    const round = (p: Point, r: number, depth: number) => Array.from({ length:12 },(_,i) => i*Math.PI/6).every(a => this.bank(p.x+Math.sin(a)*r,p.z+Math.cos(a)*r) < -depth);
    const free = (p: Point, r: number, gap: number) => Math.abs(p.x) < X-r-7 && Math.abs(p.z) < Z-r-7 && !taken.some(t => dist2(t,p) < (t.radius+r+gap)**2) &&
      ![...this.moorings,...this.gates].some(m => dist2(m,p) < (r+30)**2) && !this.homes.some(h => dist2(h,p) < (r+64)**2) && !this.sites.some(s => dist2(s,p) < (r+22)**2) && !this.camps.some(s => dist2(s,p) < (r+30)**2);
    // Off a coast, how far it is out to deep water, and which way.
    const seaward = (p: Point) => {
      const x = this.bank(p.x-3,p.z)-this.bank(p.x+3,p.z), z = this.bank(p.x,p.z-3)-this.bank(p.x,p.z+3), d = Math.hypot(x,z) || 1;
      return { x:x/d, z:z/d };
    };
    const both = (p: Point, build: (p: Point, flip: -1 | 1) => void) => {
      const q = this.twin(p,mirror);
      build(p,1);
      if (q && dist2(p,q) > 40**2) build(q,-1);
    };
    const roll = () => ({ x:(rand()*2-1)*(X-10), z:(rand()*2-1)*(Z-10) }), fair = !!this.twin({ x:1, z:1 },mirror);
    for (let i=0,n=0;i<500 && n<(fair ? 2 : 4);i++) {
      const p = roll(), radius = 2.7+rand()*1.9, lean = rand()*6.283, small = radius*(.5+rand()*.2);
      if (this.bank(p.x,p.z) > -radius-9 || !free(p,radius,26) || !round(p,radius+9,3)) continue;
      n++;
      both(p,(o,flip) => {
        const a = mirror && flip < 0 ? lean+Math.PI : lean*flip;
        lift(o,radius+20,(d,b) => radius+1.5+.5*Math.sin(b*3+a)-d);
        this.ridges.push({ ...o, radius, rank:'range' },{ x:o.x+Math.sin(a)*radius*.95, z:o.z+Math.cos(a)*radius*.95, radius:small, rank:'range' });
        lift({ x:o.x+Math.sin(a)*radius*.95, z:o.z+Math.cos(a)*radius*.95 },small+20,d => small+1.1-d);
        taken.push({ ...o, radius:radius+3 });
      });
    }
    // A reef is a broken line of teeth, most of them off a headland.
    for (let i=0,n=0;i<700 && n<(fair ? 3 : 5);i++) {
      const p = roll(), d = this.bank(p.x,p.z);
      if (d > -5 || d < (n%2 ? -30 : -9) || !free(p,5,18)) continue;
      const out = seaward(p);
      if (this.bank(p.x+out.x*13,p.z+out.z*13) > -9) continue;
      n++;
      const along = Math.atan2(out.x,out.z)+(rand() < .6 ? Math.PI/2 : 0)+(rand()-.5)*.8, teeth = Array.from({ length:3+Math.floor(rand()*4) },(_,k) => ({ at:(k-1.5)*(2+rand()*.8), off:(rand()-.5)*2.6, r:.75+rand()*.8 }));
      both(p,(o,flip) => {
        const a = mirror && flip < 0 ? along+Math.PI : along*flip;
        for (const {at,off,r} of teeth) {
          const q = { x:o.x+Math.sin(a)*at+Math.cos(a)*off*flip, z:o.z+Math.cos(a)*at-Math.sin(a)*off*flip };
          lift(q,r+20,s => Math.min(.3,r+.2-s));
          this.ridges.push({ ...q, radius:r, rank:'range' });
        }
        taken.push({ ...o, radius:6 });
      });
    }
    for (let i=0,n=0;i<500 && n<(fair ? 1 : 2);i++) {
      const p = roll(), d = this.bank(p.x,p.z);
      if (d > -4.6 || d < -8 || !free(p,6,20)) continue;
      const out = seaward(p), turn = Math.atan2(out.x,out.z)+.5+rand()*.9;
      if (this.bank(p.x+out.x*15,p.z+out.z*15) > -11) continue;
      n++;
      both(p,(o,flip) => {
        this.ruins.push(ruinAt('hulk',o.x,o.z,mirror && flip < 0 ? turn+Math.PI : turn*flip));
        taken.push({ ...o, radius:7 });
      });
    }
    // Fishermen built out from quiet stretches of the beach.
    for (let i=0,n=0;i<400 && n<(fair ? 2 : 3);i++) {
      const p = roll(), d = this.bank(p.x,p.z);
      if (d > -.4 || d < -1.6 || this.piers.some(q => dist2(q,p) < 50**2) || !free(p,3,10)) continue;
      const out = seaward(p);
      if (this.bank(p.x+out.x*7,p.z+out.z*7) > -5 || this.bank(p.x-out.x*7,p.z-out.z*7) < 4.5) continue;
      n++;
      both(p,(o,flip) => { const a = Math.atan2(out.x,out.z); this.piers.push({ ...o, turn:mirror && flip < 0 ? a+Math.PI : a*flip }); });
    }
  }

  // Mountains rise where the layout has its chains and hills. No chain is an
  // even wall: it bends, swells into peaks, sends spurs down into the plain
  // and leaves scree at its foot. A hill is a few tops grown together. Both
  // halves of a fair map roll the same dice.
  private uplift(plan: Layout, s: number) {
    const {seed,fresh} = this, [own,foe] = plan.homes, turns = plan.mirror ? [1,-1] : [1];
    const level = !plan.mirror && own[1] === foe[1] && own[0] === -foe[0];
    const face = (x: number) => level && x > 0 ? -1 : 1;
    const same = (x: number, z: number) => dice(1+Math.floor(Math.abs(Math.abs(x)*977+z*131+seed*41)));
    const raise = (x: number, z: number, radius: number, rank: Ridge['rank'], gap = 0) => {
      const p: Ridge = { x, z, radius, rank };
      if (this.clips(p,gap)) return false;
      this.ridges.push(p);
      return true;
    };
    const scree = (rand: () => number, x: number, z: number, from: number, turn: number, hand: number) => {
      for (let n=Math.floor(rand()*2.6);n--;) {
        const a = turn+(rand()-.5)*1.1*hand, radius = 1.05+rand()*.75, d = from+radius+rand()*1.4;
        raise(x+Math.sin(a)*d,z+Math.cos(a)*d,radius,'rock',2.4);
      }
    };
    for (const [px,pz,size] of plan.hills ?? []) for (const turn of turns) {
      const rand = same(px,pz), hand = face(px), x = px*turn*SPREAD, z = pz*turn*s*SPREAD, main = size*(1.02+rand()*.18);
      // The mirror image of a direction, for the other half or another side.
      const way = (a: number) => Math.atan2(Math.sin(a)*turn*hand,Math.cos(a)*turn*s);
      const start = rand()*6.283, tops = 1+Math.floor(rand()*2.2);
      // Fewer of them than there used to be, but whole ones.
      if (rand() < .26 || !raise(x,z,main,'hill')) continue;
      for (let i=0,a=start;i<tops;i++,a+=1.5+rand()*1.2) {
        const radius = main*(.46+rand()*.3), d = main+radius*(.15+rand()*.3), b = way(a);
        raise(x+Math.sin(b)*d,z+Math.cos(b)*d,radius,radius < 2 ? 'rock' : 'hill',2.4);
      }
      scree(rand,x,z,main,way(start-1.4),turn*hand*s);
    }
    for (const [ax,az,bx,bz,size] of plan.chains ?? []) for (const turn of turns) {
      const rand = same(ax+bx,az+bz), hand = face(ax+bx), dx = (bx-ax)*SPREAD, dz = (bz-az)*SPREAD, length = Math.hypot(dx,dz) || 1;
      const n = Math.max(1,Math.round(length/(size*.95))), phase = rand()*6.283, bow = (rand()-.5)*(fresh ? Math.min(length*.3,size*4.6) : Math.min(length*.17,size*2.4));
      const put = (t: number, off: number): Pair => [turn*(ax*SPREAD+dx*t-dz/length*off),turn*s*(az*SPREAD+dz*t+dx/length*off)];
      // It runs out into the plain at either end, unless that is the border.
      const inner = (x: number, z: number, far: number) => Math.abs(z) < 72 && Math.abs(x) < 150 ? clamp(far/(size*3.2),0,1) : 1;
      for (let i=0;i<=n;i++) {
        const t = i/n, run = t*length;
        const sway = (bow*Math.sin(Math.PI*t)+size*(fresh ? .62 : .3)*Math.sin(run*(fresh ? .16 : .23)+phase)*Math.min(1,4*t,4-4*t))*hand;
        const radius = fresh ? size*(.5+.5*Math.min(inner(ax,az,run),inner(bx,bz,length-run)))*(.68+.62*Math.abs(Math.sin(run*.085+phase*1.7))**1.6+rand()*.16) : size*(.8+.3*Math.abs(Math.sin(run*.12+phase*1.7))+rand()*.12);
        const [x,z] = put(t,sway), up = raise(x,z,radius,'range');
        const spur = rand() < (fresh ? .62 : .3), side = (rand() < .5 ? -1 : 1)*hand, low = size*(.42+rand()*.3), far = rand();
        if (!up || !spur) continue;
        const d = radius+low*(.1+far*.35), [u,v] = put(t+(far-.5)*low/length,sway+side*d);
        if (!raise(u,v,low,low < 2 ? 'rock' : 'range',2.8)) continue;
        if (far < .5) continue;
        const less = low*(.5+far*.2), [p,q] = put(t+(.5-far)*low/length,sway+side*(d+low+less*.3));
        raise(p,q,less,'rock',2.8);
      }
    }
    // Small ranges of their own stand in the country between the roads.
    const wild = dice(seed*47+19), paths = this.roads.flatMap(r => r.points.filter((_,i) => i%4 === 0)), fair = plan.mirror || level;
    for (let i=0,n=0;i<260 && n<(this.sea ? 1 : 2)*(fair ? 1 : 2);i++) {
      const x = (wild()*2-1)*(X-16), z = (wild()*2-1)*(Z-14), turn = wild()*3.142, size = 2.7+wild()*1.7, peaks = 4+Math.floor(wild()*3);
      if (this.homes.some(h => Math.hypot(h.x-x,h.z-z) < 58) || paths.some(p => (p.x-x)**2+(p.z-z)**2 < 19**2) || this.ridges.some(r => (r.x-x)**2+(r.z-z)**2 < (r.radius+22)**2)) continue;
      if (this.wet && this.bank(x,z) < 20 || plan.tracts || this.planned(plan,x,z,24)) continue;
      n++;
      // It bends, its peaks differ, and here and there a spur stands out.
      const bow = (wild() < .5 ? -1 : 1)*(4+wild()*6), high = Math.floor(wild()*peaks), tops: { at: number; off: number; r: number }[] = [];
      for (let k=0,at=-peaks*size*.62;k<peaks;k++) {
        const r = size*(k === high ? 1.35 : .55+wild()*.5), off = bow*Math.cos((k/(peaks-1)-.5)*3.1)+(wild()-.5)*3;
        tops.push({ at:at += r*.8, off, r });
        if (wild() < .55) { const low = r*(.4+wild()*.3); tops.push({ at:at+(wild()-.5)*r, off:off+(wild() < .5 ? -1 : 1)*(r+low*.35), r:low }); }
        at += r*(.55+wild()*.35);
      }
      for (const [u,v] of [[1,1],...plan.mirror ? [[-1,-1]] : level ? [[-1,1]] : []]) {
        for (const {at:d,off,r} of tops) raise(u*(x+Math.sin(turn)*d+Math.cos(turn)*off),v*(z+Math.cos(turn)*d-Math.sin(turn)*off),r,'range');
        scree(dice(7+n),u*x,v*z,size+1,turn+Math.PI/2,u);
      }
    }
    // Here and there a spur of the country outside reaches in over the border.
    const rand = dice(seed*31+17), around = 4*(X+Z);
    if (!plan.tracts) for (let walk=rand()*30;walk<around;walk+=38+rand()*76) {
      const radius = 3+rand()*4.4, deep = rand()*2.4-1, size = .5+rand()*.25, slide = (rand() < .5 ? -1 : 1)*(radius+size*2), long = 2*X, tall = 2*Z;
      const edge = (at: number, inward: number): Pair => at < long ? [at-X,-Z+inward] : at < long+tall ? [X-inward,at-long-Z] : at < 2*long+tall ? [X-(at-long-tall),Z-inward] : [-X+inward,Z-(at-2*long-tall)];
      const [x,z] = edge(walk,deep);
      if (plan.mirror ? x > 0 || !x && z > 0 : level && x > 0) continue;
      for (const [u,v] of [[1,1],...plan.mirror ? [[-1,-1]] : level ? [[-1,1]] : []]) {
        if (!raise(x*u,z*v,radius,'range',4)) continue;
        const [p,q] = edge(Math.max(1,Math.min(around-1,walk+slide)),deep*.3);
        raise(p*u,q*v,radius*size,'range',4);
      }
    }
  }

  // Woods stand where the ground is damp and out of the wind: along a river,
  // behind a beach and at the foot of the mountains. Deserts keep them to the
  // water.
  private grow(rand: () => number, mirror: boolean) {
    const {homes,ridges,woods,biome} = this, level = !mirror && homes[0].z === homes[1].z && homes[0].x === -homes[1].x;
    const near = (p: Point, gap: number) => woods.some(w => {
      const u = Math.cos(w.angle), v = Math.sin(w.angle), t = clamp((p.x-w.x)*u+(p.z-w.z)*v,-w.length,w.length);
      return dist2({ x:w.x+t*u, z:w.z+t*v },p) < gap*gap;
    });
    const add = (x: number, z: number, length: number, angle: number, width: number) => {
      if (full()) return;
      const spots = [[x,z,angle],...mirror ? [[-x,-z,angle]] : level ? [[-x,z,-angle]] : []];
      for (const [u,v,a] of spots) {
        if (this.blocked({ x:u, z:v, radius:2.4 },1.2) || near({ x:u, z:v },length*.6+7) || homes.some(h => dist2(h,{ x:u, z:v }) < 38**2)) return;
        woods.push({ x:u, z:v, length, angle:a, width });
      }
    };
    const dry = biome === 'desert';
    // The forest outside reaches in over the border in places.
    const rim = (p: Point, length: number, angle: number, width: number) => {
      if (!this.blocked({ ...p, radius:1.6 },1) && !homes.some(h => dist2(h,p) < 30**2)) woods.push({ ...p, length, angle, width });
    };
    // Half of those that stand anywhere at all make way for them.
    const half = mirror ? woods.length >> 1 : 0, keep = woods.map(() => rand() < .56);
    woods.splice(0,woods.length,...woods.filter((w,i) => {
      if (mirror) return keep[i%half];
      const twin = level ? woods.findIndex(v => Math.abs(v.x+w.x) < .1 && Math.abs(v.z-w.z) < .1) : i;
      return keep[twin < 0 ? i : Math.min(i,twin)];
    }));
    // Room for the armies comes first: only so much of the map is forest.
    const most = { jungle:.043, plains:.04, snow:.05, desert:.03, que:.03 }[biome]*(this.sea ? .55 : 1)*4*X*Z;
    const full = () => woods.reduce((sum,w) => sum+(Math.abs(w.x) > X-7 || Math.abs(w.z) > Z-7 ? 0 : w.length*w.width*12),0) > most;
    for (let walk=rand()*20;walk<4*(X+Z);walk+=(dry ? 95 : 56)+rand()*62) {
      const length = 4+rand()*7, width = .55+rand()*.45, inward = 4.2+rand()*1.6, along = walk%(2*(X+Z)), far = walk > 2*(X+Z) ? -1 : 1;
      const p = along < 2*X ? { x:(along-X)*far, z:(inward-Z)*far } : { x:(X-inward)*far, z:(along-2*X-Z)*far };
      if (mirror && p.x > 0 || level && p.x > 0) continue;
      const angle = along < 2*X ? 0 : Math.PI/2;
      rim(p,length,angle,width);
      if (mirror) rim({ x:-p.x, z:-p.z },length,angle,width); else if (level) rim({ x:-p.x, z:p.z },length,-angle,width);
    }
    // Along the river, now on one bank and now on the other.
    if (this.crossings.length && !this.soil && !this.dykes.length && !this.canal) for (let z=-Z+6;z<Z-6;z+=11+rand()*12) {
      if (this.crossed(z,7)) continue;
      const side = rand() < .5 ? -1 : 1, lean = this.course(z+3)-this.course(z-3);
      add(this.course(z)+side*(this.shore(z)+7.5+rand()*2.5),z,5+rand()*4,Math.atan2(6,lean),.8+rand()*.3);
    }
    if (this.sea) for (let i=0,n=0;i<260 && n<(dry ? 7 : 5);i++) {
      const x = (rand()*2-1)*(X-8), z = (rand()*2-1)*(Z-8), d = this.bank(x,z);
      if (d < 9.5 || d > 15) continue;
      const e = 2, gx = this.bank(x+e,z)-this.bank(x-e,z), gz = this.bank(x,z+e)-this.bank(x,z-e), before = woods.length;
      add(x,z,4.5+rand()*4,Math.atan2(gx,-gz),.7+rand()*.3);
      if (woods.length > before) n++;
    }
    // At the foot of rock, mostly on the side out of the sun.
    const feet = ridges.filter(r => r.rank !== 'rock' && r.radius > 3 && (r.x <= 0 || !mirror && !level));
    for (let n=0;n<105 && feet.length && !dry;n++) {
      const r = feet[Math.floor(rand()*feet.length)];
      const a = .8+(rand()-.5)*3.4, length = 4+rand()*4.5, d = r.radius+4.6+rand()*2;
      add(r.x+Math.sin(a)*d,r.z+Math.cos(a)*d,length,-a,.75+rand()*.4);
    }
  }

  // Find room for posts the map was not drawn with. Those it does have come
  // first.
  private settle({n,where}: Posts, rand: () => number) {
    const {homes,camps} = this, [own,foe] = homes, own2 = where === 'own';
    if (own2) camps.length = 0;
    else if (where !== 'road' || camps.length >= n) camps.length = Math.min(camps.length,n);
    const spots: (Point & { worth: number })[] = [], across = Math.hypot(foe.x-own.x,foe.z-own.z);
    const deep = (p: Point) => Math.min(...this.crossings.map(c => Math.abs(p.x-c.x)+Math.abs(p.z-c.z)*.5),99);
    for (let z=-Z+14;z<=Z-14;z+=4) for (let x=-X+16;x<=X-16;x+=4) {
      const p = { x:x+rand()*2, z:z+rand()*2 }, near = Math.sqrt(dist2(p,own)), far = Math.sqrt(dist2(p,foe));
      if (this.wet && this.bank(p.x,p.z) < 9 || deep(p) < 16) continue;
      if (Math.abs(p.x-foe.x) < 30 && Math.abs(p.z-foe.z) < 29 || Math.abs(p.x-own.x) < 26 && Math.abs(p.z-own.z) < 25) continue;
      if (this.ridges.some(r => dist2(r,p) < (r.radius+8.5)**2) || this.sites.some(s => dist2(s,p) < 21**2) || this.clearings.some(c => dist2(c,p) < 5**2)) continue;
      const road = Math.sqrt(Math.min(...this.roads.flatMap(r => r.points.map(q => dist2(q,p)))));
      if (road < 6) continue;
      let worth = rand()*5;
      if (own2) worth -= Math.abs(near-38)*1.2+road*.2;
      else {
        if (near < 72) continue;
        if (where === 'rear') worth -= Math.abs(far-44)*.55+road*.25;
        // Whoever is hunted keeps clear of the guns of the base.
        else if (where === 'lair') worth -= Math.abs(far-62)*.55+road*.2;
        else if (where === 'road') worth -= Math.abs(road-13)*1.4+Math.abs(near/across-.55)*8;
        else if (where === 'shore') worth -= Math.abs((this.wet ? this.bank(p.x,p.z) : 60)-12)*2+far*.06;
        else worth -= road*.25;
      }
      spots.push({ ...p, worth });
    }
    // The best of all, then whatever is good and well away from the others.
    while (camps.length < n && spots.length) {
      let best = -1, value = -Infinity;
      for (const [i,p] of spots.entries()) {
        const gap = Math.sqrt(Math.min(...camps.map(c => dist2(c,p)),90**2));
        if (gap < (own2 ? 26 : 34)) continue;
        const v = p.worth+Math.min(gap,where === 'wide' ? 90 : 52)*.42;
        if (v > value) { value = v; best = i; }
      }
      if (best < 0) break;
      camps.push({ x:spots[best].x, z:spots[best].z });
    }
  }

  // The sides of a dyke are so gentle that anything can drive up anywhere.
  rampart(x: number, z: number) {
    const {levee} = this;
    if (!levee) return 0;
    const u = clamp(x+X-.5,0,2*X-1.001), v = clamp(z+Z-.5,0,2*Z-1.001), i = Math.floor(u), j = Math.floor(v), a = u-i, b = v-j, k = j*2*X+i;
    const d = (levee[k]*(1-a)+levee[k+1]*a)*(1-b)+(levee[k+2*X]*(1-a)+levee[k+2*X+1]*a)*b, t = clamp((DYKE_TOP+DYKE_SIDE-d)/DYKE_SIDE,0,1);
    return MOUND_HEIGHT*(t < .15 ? t*t/.3 : t > .85 ? .85-(1-t)**2/.3 : t-.075)/.85;
  }
  // Whether a dyke still rises above this height here. A superweapon takes a
  // piece out of it like out of a hill.
  bermed(x: number, z: number, h = 0) { return !!this.levee && this.rampart(x,z) > h && (!this.craters.length || this.height(x,z) > h); }
  // Wet rice: vehicles sink in and lose a fifth of their speed, people on foot
  // know how to walk in it.
  boggy(x: number, z: number) { return !!this.soil?.flooded(x,z); }
  // Height of the ground above the plain.
  height(x: number, z: number) {
    let h = this.rampart(x,z);
    for (const m of this.mounds) h = Math.max(h,climb(m,x,z));
    // A slope of rubble leads out of the crater to whatever is left.
    if (h) for (const c of this.craters) h = Math.min(h,Math.max(0,Math.hypot(x-c.x,z-c.z)-c.radius+RUBBLE)*SCREE);
    return h;
  }

  // The same for one corner of the map, where most hills are out of reach.
  relief({x,z,radius}: Patch) {
    const near = this.mounds.filter(m => dist2(m,{x,z}) < (m.reach+radius)**2), craters = this.craters.filter(c => dist2(c,{x,z}) < (c.radius+radius+RUBBLE+MOUND_HEIGHT/SCREE)**2);
    return (x: number, z: number) => {
      let h = this.rampart(x,z);
      for (const m of near) h = Math.max(h,climb(m,x,z));
      if (h) for (const c of craters) h = Math.min(h,Math.max(0,Math.hypot(x-c.x,z-c.z)-c.radius+RUBBLE)*SCREE);
      return h;
    };
  }

  // Levels the hills inside a blast. Returns those that have changed.
  level(crater: Patch) {
    this.craters.push(crater);
    return this.mounds.filter(m => {
      const d = Math.sqrt(dist2(m,crater));
      if (d > crater.radius+RUBBLE+m.radius+SIDE+RAMP) return false;
      m.broken ||= d < crater.radius+RUBBLE+m.radius*.45;
      return true;
    });
  }

  // Hills to climb, rocks and ruins to hide behind. They keep to the edges
  // of the tracks and leave a way through on every side.
  private furnish(rand: () => number, mirror: boolean, plan: Layout, s: number) {
    const {homes,roads,ridges,mounds,ruins,fresh} = this;
    const level = homes[0].z === homes[1].z && homes[0].x === -homes[1].x;
    const twin = (p: Point) => this.twin(p,mirror);
    const paths = roads.flatMap(r => r.points.filter((_,i) => i%2 === 0));
    const near = (p: Point) => {
      let best = Infinity, at = p;
      for (const q of paths) { const d = dist2(p,q); if (d < best) { best = d; at = q; } }
      return { gap:Math.sqrt(best), at };
    };
    const home = (p: Point) => Math.min(...homes.map(h => Math.sqrt(dist2(h,p))));
    const solid: Patch[] = [...ridges], belts = this.woods.map(w => ({ w, u:Math.cos(w.angle), v:Math.sin(w.angle) }));
    const clear = (p: Patch, gap: number) => !this.blocked(p,.5) && !solid.some(s => dist2(s,p) < (s.radius+p.radius+gap)**2);
    // Woods grow later. Small things stay out of them, big ones replace them.
    const wooded = (p: Patch) => belts.some(({w,u,v}) => {
      const t = clamp((p.x-w.x)*u+(p.z-w.z)*v,-w.length,w.length);
      return dist2({x:w.x+t*u,z:w.z+t*v},p) < (p.radius+5.4)**2;
    });
    const spot = () => ({ x:(rand()*2-1)*(X-6), z:(rand()*2-1)*(Z-6) });

    const raise = (x: number, z: number, radius: number, turns: readonly number[]) => {
      if (!clear({x,z,radius:radius+SIDE+.4},3.4)) return null;
      const ramps = turns.filter(turn => [2,5,RAMP].every(d => {
        const at = radius+d, foot = { x:x+Math.sin(turn)*at, z:z+Math.cos(turn)*at, radius:LANE+1 };
        return !solid.some(s => dist2(s,foot) < (s.radius+foot.radius+2.6)**2) && Math.abs(foot.x) < X-6 && Math.abs(foot.z) < Z-6 &&
          (!this.wet || this.bank(foot.x,foot.z) > LANE+2) && !this.sites.some(s => dist2(s,foot) < (SITE_RADIUS+LANE)**2);
      }));
      return ramps.length ? { x, z, radius, reach:radius+RAMP+2, ramps, ...fresh ? {} : { round:true } } as Mound : null;
    };
    const settle = (m: Mound) => {
      mounds.push(m);
      solid.push({ x:m.x, z:m.z, radius:m.radius+SIDE });
      for (const turn of m.ramps) solid.push({ x:m.x+Math.sin(turn)*(m.radius+5), z:m.z+Math.cos(turn)*(m.radius+5), radius:3.4 });
    };
    for (const [x,z,radius,...turns] of plan.bumps ?? []) for (const t of mirror ? [1,-1] : [1]) {
      const m = raise(x*t*SPREAD,z*t*s*SPREAD,radius,turns.map(d => { const a = d*Math.PI/180; return Math.atan2(Math.sin(a)*t,Math.cos(a)*t*s); }));
      if (m) settle(m);
    }
    for (const t of plan.plugs ? mirror ? [1,-1] : [1] : []) this.plugs.push(plan.plugs!.map(([x,z,radius]) => {
      const r: Ridge = { x:x*t*SPREAD, z:z*t*s*SPREAD, radius, rank:'rock' };
      solid.push(r);
      ridges.push(r);
      return r;
    }));
    const goal = plan.tracts ? 0 : plan.bumps ? plan.bumps.length*(mirror ? 2 : 1) >= 6 ? 0 : 2 : mirror || level ? 4 : 7;
    for (let n=0;n<goal;n++) {
      let best: [Mound, Mound | null] | null = null, score = -Infinity;
      for (let i=0;i<340;i++) {
        const p = spot(), way = near(p);
        if (way.gap < 9 || way.gap > 26 || home(p) < 34 || mounds.some(m => dist2(m,p) < 46**2)) continue;
        const radius = 5.4+rand()*2.9, turn = heading(p,way.at)+(rand()-.5)*.9, turns = [turn,turn+Math.PI*(.75+rand()*.5)];
        const m = raise(p.x,p.z,radius,turns);
        if (!m) continue;
        const q = twin(p), other = q && dist2(p,q) > 40**2 ? raise(q.x,q.z,radius,turns.map(t => mirror ? t+Math.PI : -t)) : null;
        // Worth climbing: close to a track and near the middle of the map.
        const value = -Math.abs(way.gap-13)*.7-Math.abs(home(p)-62)*.12+radius*1.5+(other ? 9 : 0)+m.ramps.length*2;
        if (value > score) { score = value; best = [m,other]; }
      }
      if (!best) break;
      settle(best[0]);
      if (best[1]) settle(best[1]);
    }

    // Broken lines of rock, most of them across the way an army comes.
    const place = (p: Point, turn: number, build: (p: Point, turn: number) => Patch[], add: (list: Patch[], p: Point, turn: number) => void) => {
      const list = build(p,turn);
      if (!list.every(q => clear(q,4.2) && !wooded(q) && !(fresh && this.ploughed(q,q.radius+.8)))) return false;
      add(list,p,turn);
      solid.push(...list);
      return true;
    };
    const both = (p: Point, turn: number, build: (p: Point, turn: number) => Patch[], add: (list: Patch[], p: Point, turn: number) => void) => {
      if (!place(p,turn,build,add)) return false;
      const q = twin(p);
      if (q && dist2(p,q) > 14**2) place(q,mirror ? turn+Math.PI : -turn,build,add);
      return true;
    };
    // Where everything comes down one road, the open country gets its share.
    // They have come off the mountains, so most lie within sight of one, the
    // biggest in the middle.
    const spread = this.lanes.length === 1 && !this.wet ? 3 : 1;
    const boulders = () => {
      const wanted = plan.tracts ? 0 : (mirror || level ? 10 : 20)+(spread > 1 ? 7 : 0), peaks = ridges.filter(r => r.rank !== 'rock');
      for (let i=0,n=0;i<2100 && n<wanted;i++) {
        const p = spot(), way = near(p);
        if (way.gap < 4 || way.gap > 19*spread || home(p) < 28 || n%4 && peaks.length && i < 1000 && !peaks.some(r => dist2(r,p) < (r.radius+15)**2)) continue;
        const count = 2+Math.floor(rand()*3), sizes = Array.from({length:count},(_,k) => (k === count >> 1 ? 1.75 : 1.05)+rand()*.75), turn = heading(p,way.at)+(rand()-.5)*1.3;
        const line = (o: Point, angle: number) => {
          let d = 0;
          return sizes.map((radius,k) => {
            if (k) d += (sizes[k-1]+radius)*.86;
            const sway = (k%2 ? .5 : -.4)*radius;
            return { x:o.x+Math.sin(angle)*d+Math.cos(angle)*sway, z:o.z+Math.cos(angle)*d-Math.sin(angle)*sway, radius };
          });
        };
        if (both(p,turn,line,list => { ridges.push(...list.map(r => ({ ...r, rank:'rock' as const }))); })) n++;
      }
    };
    if (!fresh) boulders();
    // Ruins. People lived in hamlets by the road: a few houses round a yard
    // with a piece of its wall and what they left behind. Between them stand
    // checkpoints, and wrecks lie where they were hit, right by the track.
    const ruin = (kind: RuinKind, p: Point, turn: number) => both(p,turn,(o,angle) => ruinAt(kind,o.x,o.z,angle).patches,(_list,o,angle) => { ruins.push(ruinAt(kind,o.x,o.z,angle)); });
    const half = mirror || level, hamlets: Point[] = [];
    // Ploughed land needs a level patch that nothing stands on.
    const farm = (f: Farm) => {
      const reach = Math.hypot(f.wide,f.deep)/2, sin = Math.sin(f.turn), cos = Math.cos(f.turn), inside = (p: Point, gap: number) => {
        const u = (p.x-f.x)*cos-(p.z-f.z)*sin, v = (p.x-f.x)*sin+(p.z-f.z)*cos;
        return Math.abs(u) < f.wide/2+gap && Math.abs(v) < f.deep/2+gap;
      };
      if (home(f) < 40 || solid.some(s => dist2(s,f) < (s.radius+reach)**2 && inside(s,s.radius+.6)) || this.blocked({ x:f.x, z:f.z, radius:1 },2)) return false;
      for (const u of [-.5,0,.5]) for (const v of [-.5,0,.5]) {
        const p = { x:f.x+cos*u*f.wide+sin*v*f.deep, z:f.z-sin*u*f.wide+cos*v*f.deep, radius:.6 };
        if (this.blocked(p,.5) || wooded(p)) return false;
      }
      const q = twin(f);
      if (fresh) {
        // Fields do not run into each other, and no road leads through one.
        if (q && dist2(q,f) < (Math.max(f.wide,f.deep)+3)**2 || paths.some(r => inside(r,1.4))) return false;
        for (let u=-.5;u<=.5;u+=.125) for (let v=-.5;v<=.5;v+=.25) if (this.ploughed({ x:f.x+cos*u*f.wide+sin*v*f.deep, z:f.z-sin*u*f.wide+cos*v*f.deep },2)) return false;
      }
      this.farms.push(f);
      if (q) this.farms.push({ ...f, ...q, turn:mirror ? f.turn+Math.PI : -f.turn });
      return true;
    };
    for (const [kind,x,z,turn] of plan.cover ?? []) ruin(kind,{ x:x*SPREAD, z:z*s*SPREAD },turn*s);
    for (const [kind,x,z,turn] of plan.houses ?? []) for (const t of mirror ? [1,-1] : [1]) {
      const lean = turn+.13*Math.sin(x*7.3+z*3.1), r = ruinAt(kind,(x+.6*Math.sin(z*5.7+x))*t*SPREAD,(z+.5*Math.sin(x*4.1+z))*t*s*SPREAD,Math.atan2(Math.sin(lean)*t,Math.cos(lean)*t*s));
      if (r.patches.some(p => this.blocked(p,-.6) || solid.some(o => dist2(o,p) < (o.radius+p.radius+.2)**2))) continue;
      ruins.push(r); solid.push(...r.patches);
    }
    // A village grows along a lane that turns off the road: the houses face it,
    // stores stand in the yards behind them and the fields lie outside. Those
    // the map was drawn with come first, and then there are no others.
    const fixed = [...plan.towns ?? []], own = fixed.length;
    if (!plan.tracts && fresh) for (let i=0;i<1600 && (fixed.length || !own && hamlets.length<(half ? 3 : 6));i++) {
      const set = fixed.shift(), p = set ? { x:set[0]*SPREAD, z:set[1]*s*SPREAD } : spot(), way = near(p);
      if (!set && (way.gap < 8 || way.gap > 13*spread || home(p) < 40 || hamlets.some(h => dist2(h,p) < 50**2) || twin(p) && dist2(p,twin(p)!) < 46**2)) continue;
      const turn = set ? Math.atan2(Math.sin(set[2]),Math.cos(set[2])*s) : heading(p,way.at), ux = -Math.sin(turn), uz = -Math.cos(turn), vx = Math.cos(turn), vz = -Math.sin(turn), sway = (rand()-.5)*5;
      const on = (d: number, off: number): Point => { const b = sway*Math.sin(clamp(d/30,0,1)*3.14); return { x:p.x+ux*d+vx*(off+b), z:p.z+uz*d+vz*(off+b) }; };
      const homesteads: [number, number, RuinKind, number][] = [], deep = set?.[3] ?? 3;
      for (const s of [-1,1]) for (let k=0;k<deep;k++) {
        if (rand() < (set ? .05 : .14)) continue;
        const d = 1.5+k*9.2+(s > 0 ? 3.4 : 0)+(rand()-.5)*1.6;
        homesteads.push([d,s*(6.6+rand()*1.3),'house',turn+(s > 0 ? -1 : 1)*Math.PI/2+(rand()-.5)*.2]);
        if (rand() < .5) homesteads.push([d+(rand()-.5)*2,s*(13.4+rand()*1.6),'shed',turn+(rand() < .5 ? Math.PI/2 : 0)+(rand()-.5)*.25]);
      }
      homesteads.push([deep*9.2+(set ? 1 : 0),(rand()-.5)*3,'wall',turn+(rand()-.5)*.2]);
      const fits = homesteads.filter(([d,off,kind,t]) => { const q = on(d,off); return ruinAt(kind,q.x,q.z,t).patches.every(o => clear(o,2.6) && !wooded(o)); });
      if (fits.filter(f => f[2] === 'house').length < (set ? 2 : 4)) continue;
      hamlets.push(p);
      const lane = (flip: (q: Point) => Point) => {
        const points: Point[] = [], from = flip(way.at);
        const first = flip(on(0,0));
        for (let t=0;t<1;t+=1/12) points.push({ x:from.x+(first.x-from.x)*t, z:from.z+(first.z-from.z)*t });
        for (let d=0;d<=25;d+=1) points.push(flip(on(d,0)));
        this.roads.push({ points, width:.72 });
      };
      for (const [d,off,kind,t] of fits) ruin(kind,on(d,off),t);
      lane(q => q);
      if (twin(p)) lane(q => twin(q)!);
      for (const s of [-1,1]) for (const d of [5,18]) if (rand() < .8) { const q = on(d,s*(23+rand()*2)); farm({ ...q, turn, wide:12+rand()*3, deep:11+rand()*2 }); }
      farm({ ...on(36,0), turn, wide:22+rand()*5, deep:11+rand()*3 });
    }
    else if (!plan.tracts) for (let i=0;i<1000 && hamlets.length<(half ? 3 : 6);i++) {
      const p = spot(), way = near(p);
      if (way.gap < 7 || way.gap > 12*spread || home(p) < 36 || hamlets.some(h => dist2(h,p) < 52**2) || twin(p) && dist2(p,twin(p)!) < 30**2) continue;
      // The first house faces the road. The others stand behind and beside it.
      const turn = heading(p,way.at)+(rand()-.5)*.3, side = rand() < .5 ? -1 : 1, away = (along: number, back: number): Point =>
        ({ x:p.x+Math.cos(turn)*along*side-Math.sin(turn)*back, z:p.z-Math.sin(turn)*along*side-Math.cos(turn)*back });
      if (!ruin('house',p,turn)) continue;
      hamlets.push(p);
      let more = 0;
      for (const [along,back,kind] of [[11.5,1.5,'house'],[4.5,11.5,i%3 ? 'house' : 'shed'],[-10.5,2,'wall'],[14.5,11,i%2 ? 'shed' : 'crates'],[-8,11,'shed']] as const) {
        const q = away(along+(rand()-.5)*1.6,back+(rand()-.5)*1.6);
        if (more < 4+(i&1) && ruin(kind,q,turn+(kind === 'house' ? (rand()-.5)*.4 : kind === 'wall' ? Math.PI/2+(rand()-.5)*.4 : rand()*3))) more++;
      }
      // Behind the houses lie the fields.
      const wide = 9+rand()*4, deep = 7+rand()*3;
      for (const [along,back] of [[4,20],[-13,14],[21,14],[-6,24]]) if (farm({ ...away(along,back), turn, wide, deep })) break;
    }
    if (fresh) boulders();
    // Goods wait in rows by the road until a truck comes for them, with the
    // store they belong to at one end.
    const yards: Point[] = [];
    for (let i=0;i<700 && !plan.tracts && yards.length<(half ? 1 : 2);i++) {
      const p = spot(), way = near(p);
      if (way.gap < 7 || way.gap > 13*spread || home(p) < 40 || [...yards,...hamlets].some(h => dist2(h,p) < 44**2) || twin(p) && dist2(p,twin(p)!) < 34**2) continue;
      const turn = heading(p,way.at)+(rand()-.5)*.2, side = rand() < .5 ? -1 : 1, away = (along: number, back: number): Point =>
        ({ x:p.x+Math.cos(turn)*along*side-Math.sin(turn)*back, z:p.z-Math.sin(turn)*along*side-Math.cos(turn)*back });
      if (!ruin('crates',p,turn+Math.PI/2)) continue;
      yards.push(p);
      for (const [along,back,kind] of [[6.6,0,'crates'],[13.2,.4,'crates'],[1.4,11.5,'shed'],[10,11.5,'crates'],[-7.4,1,'wreck']] as const) ruin(kind,away(along,back+(rand()-.5)*.8),turn+(kind === 'crates' ? Math.PI/2 : 0)+(rand()-.5)*.14);
    }
    const single = fresh ? ['wreck','wreck','wall'] as const : ['wreck','crates','wall','wreck','shed','house'] as const;
    for (let i=0,n=0;i<1300 && n<(plan.tracts ? 1 : plan.cover ? 2 : fresh ? half ? 4 : 7 : half ? 7 : 13)+(spread > 1 ? 6 : 0);i++) {
      const p = spot(), way = near(p), kind = single[n % single.length];
      if (way.gap < 4 || way.gap > (kind === 'wreck' ? 6 : 13)*spread || home(p) < 28 || ruins.some(r => dist2(r,p) < 21**2)) continue;
      const turn = heading(p,way.at)+(kind === 'house' || kind === 'shed' ? 0 : rand() < .5 ? Math.PI/2 : 0)+(rand()-.5)*.6;
      if (ruin(kind,p,turn)) n++;
    }
  }

  private fork(side: 0 | 1, c: Crossing): Point {
    const home = this.homes[side];
    return { x:c.x+(home.x-c.x)*.62, z:c.z*.92+home.z*.08 };
  }

  // The river flows straight under each bridge and bends in between.
  course(z: number) {
    const list = this.crossings;
    if (!list.length) return 0;
    const flat = (c: Crossing) => c.wide ? SITE_RADIUS+2 : 5;
    if (this.canal) return list[0].x;
    const first = list[0], last = list[list.length-1];
    if (z <= first.z) return first.x+4*(1-Math.cos(Math.max(0,first.z-flat(first)-z)*.07));
    if (z >= last.z) return last.x-4*(1-Math.cos(Math.max(0,z-last.z-flat(last))*.07));
    const i = list.findIndex(c => c.z >= z), a = list[i-1], b = list[i];
    const from = a.z+flat(a), to = b.z-flat(b);
    // On the way it swings out to one side and then to the other.
    const t = clamp((z-from)/Math.max(1,to-from),0,1);
    return a.x+(b.x-a.x)*ease(t)+Math.min(4.6,Math.max(0,to-from)*.1)*Math.sin(t*6.283)*Math.sin(t*3.1416);
  }

  // Half the width of the water. It opens into a basin between two bridges.
  shore(z: number) {
    const list = this.crossings;
    if (!list.length) return -1000;
    if (this.canal) return 4.5+.22*Math.sin(z*.6);
    let basin = 0;
    for (let i=1;i<list.length;i++) {
      const gap = (list[i].z-list[i-1].z)/2, middle = (list[i].z+list[i-1].z)/2;
      if (gap > 11) basin = Math.max(basin,1-((z-middle)/Math.min(gap*.5,14))**2);
    }
    return 3.6+.55*Math.sin(z*.47)+.3*Math.sin(z*1.42)+4.2*Math.max(0,basin)**2;
  }

  get wet() { return !!this.sea || !!this.crossings.length || !!this.ponds.length; }

  // Distance from the water's edge, negative over the river and the sea.
  bank(x: number, z: number) {
    const {sea} = this;
    if (!sea) {
      let d = this.crossings.length ? Math.abs(x-this.course(z))-this.shore(z) : 1000;
      for (const p of this.ponds) { const u = (x-p.x)/p.wide, v = (z-p.z)/p.deep, a = Math.atan2(v,u); d = Math.min(d,(Math.hypot(u,v)-1-.1*Math.sin(a*2+p.x)-.07*Math.sin(a*3+p.z))*Math.min(p.wide,p.deep)); }
      return d;
    }
    const u = clamp(x+SEA_X-.5,0,SEA_W-1.001), v = clamp(z+SEA_Z-.5,0,SEA_H-1.001);
    const i = Math.floor(u), j = Math.floor(v), a = u-i, b = v-j, k = j*SEA_W+i;
    return (sea[k]*(1-a)+sea[k+1]*a)*(1-b)+(sea[k+SEA_W]*(1-a)+sea[k+SEA_W+1]*a)*b;
  }

  // Over open water, away from any bridge.
  afloat(x: number, z: number) { return this.wet && this.bank(x,z) < 0 && !this.crossed(z); }

  // The side of a shore building that faces the water, as a quarter turn.
  seaward(x: number, z: number) {
    const d = 6, px = this.bank(x-d,z)-this.bank(x+d,z), pz = this.bank(x,z-d)-this.bank(x,z+d);
    return Math.abs(px) > Math.abs(pz) ? Math.sign(px)*Math.PI/2 : pz > 0 ? 0 : Math.PI;
  }
  span(c: Crossing) { return c.wide ? SITE_RADIUS : 2.9; }
  crossed(z: number, gap = 0) { return this.crossings.some(c => Math.abs(z-c.z) < this.span(c)+gap); }

  // Whether a point lies in a field, or that close to its edge.
  ploughed({x,z}: Point, gap = 0) {
    if (this.soil && (this.soil.depth(x,z) > -gap || this.soil.brook(x,z) < 2.4+gap*.4)) return true;
    return this.farms.some(f => {
      const sin = Math.sin(f.turn), cos = Math.cos(f.turn);
      return Math.abs((x-f.x)*cos-(z-f.z)*sin) < f.wide/2+gap && Math.abs((x-f.x)*sin+(z-f.z)*cos) < f.deep/2+gap;
    });
  }

  // Which way an army faces when it leaves its base.
  facing(side: 0 | 1) {
    return Math.sign(this.homes[side ? 0 : 1].x-this.homes[side].x) || (side ? -1 : 1);
  }

  // Tracks wander between the points they must connect. They take a corner in
  // a wide curve, as anything with wheels does, and meet a bridge head on.
  private pave(paths: Point[][] = []) {
    const line = (stops: Point[], width: number, phase: number) => {
      const way: Point[] = [stops[0]], span = (a: Point, b: Point) => Math.sqrt(dist2(a,b));
      for (let i=1;i<stops.length;i++) {
        const a = stops[i-1], b = stops[i], c = stops[i+1];
        if (!c) { way.push(b); break; }
        const d = Math.min(20,span(a,b)*.46), e = Math.min(20,span(b,c)*.46), from = span(a,b) || 1, to = span(b,c) || 1;
        const p = { x:b.x+(a.x-b.x)/from*d, z:b.z+(a.z-b.z)/from*d }, q = { x:b.x+(c.x-b.x)/to*e, z:b.z+(c.z-b.z)/to*e };
        for (let k=0;k<=8;k++) { const t = k/8, u = 1-t; way.push({ x:u*u*p.x+2*u*t*b.x+t*t*q.x, z:u*u*p.z+2*u*t*b.z+t*t*q.z }); }
      }
      const length = way.reduce((sum,p,i) => i ? sum+span(way[i-1],p) : 0,0);
      if (length < 2) return;
      const n = Math.ceil(length/1.1), points: Point[] = [];
      for (let i=0,k=1,done=0;i<=n;i++) {
        const run = length*i/n;
        while (k < way.length-1 && done+span(way[k-1],way[k]) < run) done += span(way[k-1],way[k++]);
        const a = way[k-1], b = way[k], step = span(a,b) || 1, t = Math.min(1,(run-done)/step), fade = Math.min(1,run/12,(length-run)/12);
        const off = fade*(1.2*Math.sin(run*.13+phase)+.5*Math.sin(run*.31+phase*2.3)+1.5*Math.sin(run*.052+phase*1.4));
        const p = { x:a.x+(b.x-a.x)*t-(b.z-a.z)/step*off, z:a.z+(b.z-a.z)*t+(b.x-a.x)/step*off };
        if (!this.sea || this.bank(p.x,p.z) > 1.5) points.push(p);
      }
      if (points.length) this.roads.push({points,width});
    };
    this.lanes.forEach((lane,i) => {
      const width = i%2 ? 1.35 : 1.75;
      const gate = (side: 0 | 1, next: Point) => {
        const home = this.homes[side], d = Math.hypot(next.x-home.x,next.z-home.z) || 1;
        return {x:home.x+(next.x-home.x)/d*7, z:home.z+(next.z-home.z)/d*7};
      };
      let run = [gate(0,lane[0])];
      for (const [j,p] of [...lane,gate(1,lane[lane.length-1])].entries()) {
        const a = run[run.length-1], c = this.crossings.find(c => Math.abs(a.z-c.z)+Math.abs(p.z-c.z) < .1 && (a.x-c.x)*(p.x-c.x) < 0);
        if (!c) { run.push(p); continue; }
        // A bridge deck brings its own surface.
        const out = Math.sign(a.x-c.x)*9;
        run.splice(-1,0,{ x:a.x+out, z:a.z });
        line(run,width,a.z*.21+j*1.7+1.3);
        run = [p,{ x:p.x-out, z:p.z }];
      }
      line(run,width,run[0].z*.21+i*1.7+3);
    });
    for (const [i,p] of paths.entries()) line(p,.95,i*2.1);
    // Somebody has always walked along the top of a dyke.
    for (const way of this.dykes) this.roads.push({ points:way.filter((p,i) => i%2 === 0 && Math.abs(p.z) < Z-1), width:1 });
  }

  // Where a tree drawn on the map may stand: off the roads, the water, the
  // bases and the sites.
  clear(p: Point, gap: number) {
    return Math.abs(p.x) < X-3 && Math.abs(p.z) < Z-3 && !(this.wet && this.bank(p.x,p.z) < gap+.4) && !this.crossings.some(c => Math.abs(p.x-c.x) < 12 && Math.abs(p.z-c.z) < this.span(c)+gap+1) &&
      !this.homes.some(h => Math.abs(p.x-h.x) < 24 && Math.abs(p.z-h.z) < 22) && !this.sites.some(o => dist2(o,p) < (SITE_RADIUS+gap+.5)**2) && !this.camps.some(o => dist2(o,p) < (8+gap)**2) &&
      !this.roads.some(r => r.points.some(q => dist2(q,p) < (r.width+gap+.5)**2));
  }
  // Keep hills and trees off anything the armies need. `yard` scales the
  // ground kept free for a base.
  blocked(p: Patch, gap = 0, yard = 1) {
    const r = p.radius+gap;
    return Math.abs(p.x)+r > X-2 || Math.abs(p.z)+r > Z-2 || this.clips(p,gap,yard);
  }

  private clips(p: Patch, gap = 0, yard = 1) {
    const r = p.radius+gap;
    if (this.wet && this.bank(p.x,p.z) < r+2) return true;
    if (this.crossings.some(c => Math.abs(p.x-c.x) < r+11 && Math.abs(p.z-c.z) < this.span(c)+r)) return true;
    if (this.homes.some(h => Math.abs(p.x-h.x) < r+26*yard && Math.abs(p.z-h.z) < r+24*yard)) return true;
    if (this.sites.some(s => dist2(s,p) < (r+SITE_RADIUS+1)**2)) return true;
    if (this.camps.some(c => dist2(c,p) < (r+9)**2)) return true;
    if (this.entries.some(e => dist2(e,p) < (r+6)**2)) return true;
    if (this.bermed(p.x,p.z)) return true;
    if (this.exit && dist2(this.exit,p) < (r+9)**2) return true;
    if (this.clearings.some(c => dist2(c,p) < (r+2.4)**2)) return true;
    return this.roads.some(road => road.points.some(q => dist2(q,p) < (r+2.1)**2));
  }
}
