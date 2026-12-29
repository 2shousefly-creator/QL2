import { CELL, SITE_RADIUS, X, Z, clamp, dist2, heading, type Point } from './arsenal';
import { seed as dice } from './mesh';

export type Biome = 'jungle' | 'desert' | 'snow' | 'plains';
export const BIOMES: Record<Biome, string> = { jungle: 'Rừng núi', desert: 'Sa mạc', snow: 'Núi tuyết', plains: 'Đồng bằng' };
export type Patch = Point & { radius: number };
// Loose rock breaks under heavy fire. A single hill only gives way to a
// superweapon and a mountain range to nothing at all.
export type Ridge = Patch & { rank: 'rock' | 'hill' | 'range' };
export type Crossing = Point & { wide: boolean };
export type Road = { points: Point[]; width: number };
// A hill one can climb: steep all round apart from its ramps, flat on top.
// A broken one has lost part of its top. What is left is just rough ground.
export type Mound = Point & { radius: number; reach: number; ramps: readonly number[]; broken?: boolean };
// Remains of the war to hide behind, and the discs that make up each.
const RUINS = {
  house: [[-1.55,-.95,1.6],[1.55,-.95,1.6],[-1.55,1,1.6],[1.55,1,1.6]],
  wall: [[-3,0,.95],[-1.5,0,.95],[0,0,.95],[1.5,0,.95],[3,0,.95]],
  wreck: [[0,-.95,1.15],[0,.95,1.15]],
  crates: [[-1.9,0,1.3],[0,0,1.3],[1.9,0,1.3]],
} as const satisfies Record<string, readonly (readonly [x: number, z: number, radius: number])[]>;
export type RuinKind = keyof typeof RUINS;
export const RUIN_KINDS = Object.keys(RUINS) as RuinKind[];
export type Ruin = Point & { kind: RuinKind; turn: number; patches: Patch[] };
const ruinAt = (kind: RuinKind, x: number, z: number, turn: number): Ruin => {
  const sin = Math.sin(turn), cos = Math.cos(turn);
  return { kind, x, z, turn, patches:RUINS[kind].map(([u,v,radius]) => ({ x:x+u*cos+v*sin, z:z-u*sin+v*cos, radius })) };
};
type Pair = readonly [x: number, z: number];

// A layout is authored for one half of the map. With `mirror` the hills,
// woods, clearings and sites repeat through the centre, so both sides are fair.
type Layout = {
  homes: readonly [Pair, Pair];
  // Bridges from north to south. The river winds from one to the next.
  river?: readonly (readonly [x: number, z: number, wide?: 1])[];
  sites: readonly Pair[];
  // Hill chains from one end to the other, and single hills.
  chains?: readonly (readonly [x: number, z: number, x2: number, z2: number, radius: number])[];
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
  // Open water as basins with land left standing in them, and the anchorage
  // in front of either base. `gates` is where enemy ships sail in.
  sea?: { basins: readonly Shape[]; lands?: readonly Shape[]; moorings: readonly [Pair, Pair]; gates?: readonly Pair[] };
};
// A disc, a rounded beam from one point to another, or an upright rectangle
// with its corners.
type Shape = readonly ['disc', x: number, z: number, radius: number]
  | readonly ['beam', x: number, z: number, x2: number, z2: number, radius: number]
  | readonly ['rect', x: number, z: number, x2: number, z2: number];

// A wall of rock all the way round a place. Only aircraft get in.
const ring = (x: number, z: number, wide = 17, thick = 4.8): [number, number, number, number, number][] => Array.from({ length:8 },(_,i) => {
  const at = (k: number) => [x+Math.cos(k*Math.PI/4+.39)*wide,z+Math.sin(k*Math.PI/4+.39)*wide] as const;
  return [...at(i),...at(i+1),thick];
});

export const layouts = {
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
    homes: [[-116,-36],[116,36]],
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
    homes: [[-104,6],[104,6]],
    sites: [[0,-50],[-52,-46],[52,-46]],
    hills: [[-26,-34,4],[26,-34,4],[-78,-34,4.6],[78,-34,4.6],[-132,34,5],[132,34,5],[-132,-52,5],[132,-52,5],[0,-70,3.6],[-104,54,4.6],[104,54,4.6]],
    clearings: [[-88,-14],[88,-14],[-28,-54],[28,-54],[0,-30],[-40,20],[40,20],[0,62],[-112,36],[112,36]],
    woods: [[-88,-54,9,.3],[88,-54,9,-.3],[-40,-68,8,.1],[40,-68,8,-.1],[-126,4,8,1.2],[126,4,8,-1.2],[-92,40,8,.6],[92,40,8,-.6],[-52,-22,6,.2],[52,-22,6,-.2]],
    lanes: [[[-70,-24],[-40,-44],[0,-46],[40,-44],[70,-24]]],
    sea: { basins: [['beam',-54,24,54,24,30],['rect',-62,34,62,140]], lands: [['disc',0,30,11]], moorings: [[-68,18],[68,18]] },
  },
  // A channel from shore to shore. Causeways at either end carry the tanks.
  strait: {
    homes: [[-96,-44],[96,44]],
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
    homes: [[-104,0],[104,0]],
    sites: [[0,-54],[0,54]],
    chains: [[-34,-76,-26,-64,3.8]],
    hills: [[-62,-46,4],[-34,-42,3.4],[-128,-34,5],[-126,40,5],[-72,58,4.4],[36,-44,3.4]],
    clearings: [[-90,-22],[-54,-58],[-24,-50],[24,-58],[-92,24],[-26,0],[0,-16],[-58,46]],
    woods: [[-84,-50,8,.4],[-48,-34,6,.2],[-16,-68,8,.1],[20,-44,6,-.2],[-132,2,8,1.3],[-94,48,8,-.3],[60,-62,9,.2]],
    lanes: [[[-74,-34],[0,-50],[74,-34]],[[-74,34],[0,50],[74,34]]],
    sea: { basins: [['beam',-54,0,54,0,29]], lands: [['disc',0,0,7]], moorings: [[-70,0],[70,0]] },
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
    homes: [[-118,-14],[148,-30]],
    sites: [[-10,-34],[54,-6],[104,-40]],
    chains: [[-52,-74,-48,-46,4.6],[20,-72,26,-50,4.4],[72,-70,74,-40,4.4]],
    hills: [[-66,-22,4],[-30,-14,3.6],[12,-12,3.6],[82,-14,3.6],[-128,-56,5],[-88,-52,4.6],[134,-62,5],[126,-10,4]],
    clearings: [[-98,-26],[-74,-38],[-40,-34],[-26,-58],[22,-30],[54,-42],[90,-60],[-60,26],[0,34],[60,40],[-100,42]],
    woods: [[-100,-40,8,.3],[-54,-12,7,-.2],[-10,-62,9,.1],[38,-24,6,.5],[56,-62,9,.1],[118,-62,9,.2],[-136,-14,8,1.3],[88,-2,6,.2]],
    lanes: [[[-60,-34],[-10,-34],[26,-34],[54,-6],[88,-28],[104,-40]]],
    entries: [[152,-52],[152,-30],[132,-72]],
    camps: [[-10,-34],[54,-6],[104,-40]],
    sea: { basins: [['rect',-220,8,220,140]], lands: [['beam',54,20,54,0,17],['disc',-30,56,7],['disc',104,58,8]], moorings: [[-110,22],[128,24]], gates: [[156,30],[156,64]] },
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
    chains: [...ring(14,-49),...ring(16,51),...ring(76,-46),...ring(78,48)],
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
    homes: [[-126,-16],[126,-16]],
    sites: [[0,-52],[0,-12],[0,26]],
    chains: [[-36,-34,-14,-30,4.4],[14,-30,36,-34,4.4],[-60,-78,-54,-62,4.6],[54,-78,60,-62,4.6]],
    hills: [[-62,-30,4],[62,-30,4],[-38,8,3.8],[38,8,3.8],[-90,-66,4.6],[-150,-60,4],[150,-60,4],[-64,24,3.4],[64,24,3.4]],
    clearings: [[-104,-24],[104,-24],[-70,-8],[70,-8],[-30,-60],[30,-60],[-24,20],[24,20],[-40,58],[40,58],[0,68],[0,-34]],
    woods: [[-80,-44,8,.3],[80,-34,7,-.3],[-22,-70,8,.1],[22,-70,8,-.1],[-48,-12,6,.8],[48,-12,6,-.8],[-16,6,6,.3],[16,6,6,-.3],[-150,10,7,1.2],[150,10,7,-1.2]],
    lanes: [[[-80,-52],[0,-52],[80,-52]],[[-70,-16],[0,-12],[70,-16]],[[-80,16],[0,26],[80,16]]],
    entries: [[152,-60],[152,-16],[152,14]],
    camps: [[88,-60],[80,-14],[90,20]],
    sea: { basins: [['rect',-220,42,220,140]], lands: [['disc',-46,62,7],['disc',46,62,7]], moorings: [[-116,54],[116,54]], gates: [[154,56],[60,74]] },
  },
} satisfies Record<string, Layout>;
export type LayoutName = keyof typeof layouts;

// The sea is stored as the distance to the nearest shore, one sample per
// world unit, negative over water. It reaches past the border of the map.
export const SEA_X = X+24, SEA_Z = Z+20;
export const SEA_W = SEA_X*2, SEA_H = SEA_Z*2;

function depth(x: number, z: number, shape: Shape, turn: number, s: number) {
  const [kind,a,b,c,d = 0,r = 0] = shape as readonly [string, ...number[]];
  const u = x*turn, v = z*turn*s;
  if (kind === 'disc') return Math.hypot(u-a,v-b)-c;
  if (kind === 'rect') {
    const dx = Math.max(a-u,u-c), dz = Math.max(b-v,v-d);
    return Math.hypot(Math.max(dx,0),Math.max(dz,0))+Math.min(0,Math.max(dx,dz));
  }
  const vx = c-a, vz = d-b, t = clamp(((u-a)*vx+(v-b)*vz)/(vx*vx+vz*vz || 1),0,1);
  return Math.hypot(u-a-vx*t,v-b-vz*t)-r;
}

function flood({basins,lands = []}: NonNullable<Layout['sea']>, mirror: boolean, s: number, start: number) {
  const map = new Float32Array(SEA_W*SEA_H), a = start%7, b = start%11, turns = mirror ? [1,-1] : [1];
  for (let j=0;j<SEA_H;j++) for (let i=0;i<SEA_W;i++) {
    const x = i+.5-SEA_X, z = j+.5-SEA_Z;
    let sea = Infinity, land = Infinity;
    for (const t of turns) {
      for (const shape of basins) sea = Math.min(sea,depth(x,z,shape,t,s));
      for (const shape of lands) land = Math.min(land,depth(x,z,shape,t,s));
    }
    // Bays and spits, the same on both halves of a mirrored map.
    const u = mirror ? Math.abs(x) : x, v = mirror ? z*Math.sign(x || 1) : z;
    const wave = 1.7*Math.sin(u*.071+a)*Math.cos(v*.093+b)+1.05*Math.sin(u*.19+v*.13+b)+.5*Math.sin(u*.41-v*.37+a);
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
function climb(m: Mound, x: number, z: number) {
  const dx = x-m.x, dz = z-m.z, d = Math.hypot(dx,dz);
  if (d > m.reach) return 0;
  let h = ease(clamp((m.radius+SIDE-d)/SIDE,0,1));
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
  readonly woods: { x: number; z: number; length: number; angle: number }[];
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
  // Where superweapons have levelled the ground.
  readonly craters: Patch[] = [];

  // A match saved before there was cover on the maps goes on without it.
  constructor(layout: LayoutName, readonly biome: Biome, readonly seed: number, flip = false, cover = true, posts?: Posts) {
    const plan: Layout = layouts[layout], s = flip ? -1 : 1, roll = dice(seed || 1);
    const at = (p: Pair): Point => ({x:p[0], z:p[1]*s || 0});
    const both = <V,>(list: readonly V[], turn: (v: V) => V) => plan.mirror ? [...list,...list.map(turn)] : [...list];
    const opposite = ([x,z]: Pair): Pair => [-x,-z];
    // Headquarters stand on the construction grid.
    const grid = (p: Pair): Point => { const q = at(p); return {x:Math.round(q.x/CELL)*CELL, z:Math.round(q.z/CELL)*CELL}; };
    this.homes = [grid(plan.homes[0]),grid(plan.homes[1])];
    this.sea = plan.sea ? flood(plan.sea,!!plan.mirror,s,seed) : null;
    this.moorings = (plan.sea?.moorings ?? []).map(at);
    this.gates = (plan.sea?.gates ?? plan.sea?.moorings.slice(1) ?? []).map(at);
    this.crossings = (plan.river ?? []).map(([x,z,wide]) => ({...at([x,z]),wide:!!wide})).sort((a,b) => a.z-b.z);
    this.sites = plan.sites.map(at);
    this.clearings = both(plan.clearings,opposite).map(at);
    this.camps = (plan.camps ?? []).map(at);
    this.exit = plan.exit ? at(plan.exit) : null;
    this.entries = (plan.entries ?? [[X-10,-40],[X-10,0],[X-10,40]] as Pair[]).map(at);
    this.woods = both(plan.woods,([x,z,length,angle]) => [-x,-z,length,angle] as const)
      .map(([x,z,length,angle]) => ({x,z:z*s,length,angle:angle*s}));
    // Hills give way to the tracks, so every lane is always open.
    this.lanes = plan.lanes ? plan.lanes.map(lane => lane.map(at)) :
      this.crossings.map(c => [this.fork(0,c),{x:c.x-6.5,z:c.z},{x:c.x+6.5,z:c.z},this.fork(1,c)]);
    this.pave();
    const raise = (p: Ridge) => { if (!this.clips(p)) this.ridges.push(p); };
    for (const [x,z,r] of both(plan.hills ?? [],([x,z,r]) => [-x,-z,r] as const))
      raise({x,z:z*s,radius:r,rank:'hill'});
    const chain = (list: NonNullable<Layout['chains']>, turn: number, rand: () => number) => {
      for (const [x,z,x2,z2,r] of list) {
        const length = Math.hypot(x2-x,z2-z), n = Math.max(1,Math.round(length/(r*1.12)));
        for (let i=0;i<=n;i++) {
          const t = i/n, sway = i && i < n ? (rand()-.5)*r*.44 : 0;
          raise({
            x:turn*(x+(x2-x)*t-(z2-z)/(length || 1)*sway), z:turn*s*(z+(z2-z)*t+(x2-x)/(length || 1)*sway),
            radius:r*(.86+rand()*.26), rank:'range',
          });
        }
      }
    };
    // Both halves roll the same dice, so a mirrored wall is a true mirror.
    const wall = 1+Math.floor(roll()*1e9);
    chain(plan.chains ?? [],1,dice(wall));
    if (plan.mirror) chain(plan.chains ?? [],-1,dice(wall));
    if (posts) this.settle(posts,dice(seed*29+3));
    if (cover) this.furnish(dice(seed*17+5),!!plan.mirror);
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

  // Height of the ground above the plain.
  height(x: number, z: number) {
    let h = 0;
    for (const m of this.mounds) h = Math.max(h,climb(m,x,z));
    // A slope of rubble leads out of the crater to whatever is left.
    if (h) for (const c of this.craters) h = Math.min(h,Math.max(0,Math.hypot(x-c.x,z-c.z)-c.radius+RUBBLE)*SCREE);
    return h;
  }

  // The same for one corner of the map, where most hills are out of reach.
  relief({x,z,radius}: Patch) {
    const near = this.mounds.filter(m => dist2(m,{x,z}) < (m.reach+radius)**2), craters = this.craters.filter(c => dist2(c,{x,z}) < (c.radius+radius+RUBBLE+MOUND_HEIGHT/SCREE)**2);
    return (x: number, z: number) => {
      let h = 0;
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
  private furnish(rand: () => number, mirror: boolean) {
    const {homes,roads,ridges,mounds,ruins} = this;
    const level = homes[0].z === homes[1].z && homes[0].x === -homes[1].x;
    // The same thing for the other army, where the map is fair.
    const twin = (p: Point): Point | null => mirror ? {x:-p.x,z:-p.z} : level ? {x:-p.x,z:p.z} : null;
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
      return ramps.length ? { x, z, radius, reach:radius+RAMP+2, ramps } as Mound : null;
    };
    const settle = (m: Mound) => {
      mounds.push(m);
      solid.push({ x:m.x, z:m.z, radius:m.radius+SIDE });
      for (const turn of m.ramps) solid.push({ x:m.x+Math.sin(turn)*(m.radius+5), z:m.z+Math.cos(turn)*(m.radius+5), radius:3.4 });
    };
    const goal = mirror || level ? 2 : 3;
    for (let n=0;n<goal;n++) {
      let best: [Mound, Mound | null] | null = null, score = -Infinity;
      for (let i=0;i<340;i++) {
        const p = spot(), way = near(p);
        if (way.gap < 9 || way.gap > 26 || home(p) < 34 || mounds.some(m => dist2(m,p) < 46**2)) continue;
        const radius = 5.2+rand()*2, turn = heading(p,way.at)+(rand()-.5)*.9, turns = [turn,turn+Math.PI*(.75+rand()*.5)];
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
      if (!list.every(q => clear(q,4.2) && !wooded(q))) return false;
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
    const spread = roads.length === 1 && !this.wet ? 3 : 1, wanted = (mirror || level ? 8 : 15)+(spread > 1 ? 6 : 0);
    for (let i=0,n=0;i<900 && n<wanted;i++) {
      const p = spot(), way = near(p);
      if (way.gap < 4 || way.gap > 17*spread || home(p) < 26) continue;
      const count = 2+Math.floor(rand()*3), sizes = Array.from({length:count},() => 1.15+rand()*1.1), turn = heading(p,way.at)+(rand()-.5)*1.3;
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
    // Ruins stand by the tracks and around the places worth fighting for.
    for (let i=0,n=0;i<900 && n<(mirror || level ? 6 : 11)+(spread > 1 ? 4 : 0);i++) {
      const p = spot(), way = near(p), kind = RUIN_KINDS[n % RUIN_KINDS.length];
      if (way.gap < 4 || way.gap > 13*spread || home(p) < 27 || ruins.some(r => dist2(r,p) < 20**2)) continue;
      const turn = kind === 'house' ? Math.round(rand()*4)*Math.PI/2+(rand()-.5)*.5 : heading(p,way.at)+(rand() < .5 ? Math.PI/2 : 0)+(rand()-.5)*.6;
      if (both(p,turn,(o,angle) => ruinAt(kind,o.x,o.z,angle).patches,(_list,o,angle) => { ruins.push(ruinAt(kind,o.x,o.z,angle)); })) n++;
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
    const first = list[0], last = list[list.length-1];
    if (z <= first.z) return first.x+4*(1-Math.cos(Math.max(0,first.z-flat(first)-z)*.07));
    if (z >= last.z) return last.x-4*(1-Math.cos(Math.max(0,z-last.z-flat(last))*.07));
    const i = list.findIndex(c => c.z >= z), a = list[i-1], b = list[i];
    const from = a.z+flat(a), to = b.z-flat(b);
    return a.x+(b.x-a.x)*ease(clamp((z-from)/Math.max(1,to-from),0,1));
  }

  // Half the width of the water. It opens into a basin between two bridges.
  shore(z: number) {
    const list = this.crossings;
    if (!list.length) return -1000;
    let basin = 0;
    for (let i=1;i<list.length;i++) {
      const gap = (list[i].z-list[i-1].z)/2, middle = (list[i].z+list[i-1].z)/2;
      if (gap > 11) basin = Math.max(basin,1-((z-middle)/Math.min(gap*.5,14))**2);
    }
    return 3.6+.55*Math.sin(z*.47)+.3*Math.sin(z*1.42)+4.2*Math.max(0,basin)**2;
  }

  get wet() { return !!this.sea || !!this.crossings.length; }

  // Distance from the water's edge, negative over the river and the sea.
  bank(x: number, z: number) {
    const {sea} = this;
    if (!sea) return Math.abs(x-this.course(z))-this.shore(z);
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

  // Which way an army faces when it leaves its base.
  facing(side: 0 | 1) {
    return Math.sign(this.homes[side ? 0 : 1].x-this.homes[side].x) || (side ? -1 : 1);
  }

  // Tracks wander between the points they must connect.
  private pave() {
    const line = (a: Point, b: Point, width: number, phase: number, swing: number) => {
      const length = Math.hypot(b.x-a.x,b.z-a.z);
      if (length < 2) return;
      const n = Math.ceil(length/1.1), points: Point[] = [];
      for (let i=0;i<=n;i++) {
        const t = i/n, fade = Math.min(1,t*5,(1-t)*5);
        const off = fade*swing*(Math.sin(t*length*.13+phase)+.45*Math.sin(t*length*.31+phase*2.3));
        const p = {x:a.x+(b.x-a.x)*t-(b.z-a.z)/length*off, z:a.z+(b.z-a.z)*t+(b.x-a.x)/length*off};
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
      const stops = [gate(0,lane[0]),...lane,gate(1,lane[lane.length-1])];
      for (let j=1;j<stops.length;j++) {
        const a = stops[j-1], b = stops[j];
        // A bridge deck brings its own surface.
        if (this.crossings.some(c => Math.abs(a.z-c.z)+Math.abs(b.z-c.z) < .1 && (a.x-c.x)*(b.x-c.x) < 0)) continue;
        line(a,b,width,a.z*.21+j*1.7+1.3,1.15);
      }
    });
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
    if (this.homes.some(h => Math.abs(p.x-h.x) < r+21*yard && Math.abs(p.z-h.z) < r+20*yard)) return true;
    if (this.sites.some(s => dist2(s,p) < (r+SITE_RADIUS+1)**2)) return true;
    if (this.camps.some(c => dist2(c,p) < (r+9)**2)) return true;
    if (this.entries.some(e => dist2(e,p) < (r+6)**2)) return true;
    if (this.exit && dist2(this.exit,p) < (r+9)**2) return true;
    if (this.clearings.some(c => dist2(c,p) < (r+2.4)**2)) return true;
    return this.roads.some(road => road.points.some(q => dist2(q,p) < (r+2.1)**2));
  }
}
