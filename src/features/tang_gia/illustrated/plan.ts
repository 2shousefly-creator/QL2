import { FARM_ANCHORS, plotWorldPoint } from '../farmWorldLayout';
import { gridToWorld, TILE_SIZE } from '../three/FarmThreeCoords';
import type { Point } from '../cozy/trails';
import type { XY } from './brush';

// Broaden the common lane without changing plot IDs, work anchors or save coordinates.
export const W = 1260,
  H = 846;
export const grid = (u: number, v: number) => ({
  x: u <= 8 ? 92 + 54 * u : u <= 10.5 ? 524 + (u - 8) * 108 : 794 + (u - 10.5) * 54,
  y: v <= 0 ? 292 + 40 * v : v <= 1 ? 292 + 60 * v : 318 + 34 * v,
});
export const mapPoint = (p: Point) => grid(p.x / TILE_SIZE + 8.5, p.z / TILE_SIZE + 7);
export const ground = ({ x, y }: XY) =>
  gridToWorld(
    x <= 524 ? (x - 92) / 54 : x <= 794 ? 8 + (x - 524) / 108 : 10.5 + (x - 794) / 54,
    y <= 292 ? (y - 292) / 40 : y <= 352 ? (y - 292) / 60 : (y - 318) / 34,
  );
export const beds = Array.from({ length: 24 }, (_, i) => {
  const p = plotWorldPoint(i);
  return grid(p.x, p.y);
});
export const lamps = [
  [308, 297],
  [574, 305],
  [738, 460],
  [1169, 307],
  [536, 764],
  [1190, 796],
];
export const lights = [
  [181, 165],
  [128, 163],
  [234, 163],
  [524, 220],
  [1026, 152],
  [835, 366],
  [866, 242],
  [1093, 536],
];
export const trough = grid(FARM_ANCHORS.trough.x, FARM_ANCHORS.trough.y),
  coop = grid(16, 8),
  pen = { left: 794, right: 1172, top: 539, bottom: 777 };
export const pondCenter = grid(9.35, 11.55);
export const farmObjects = [
  ['look', 185, 201, 196, 171],
  ['upgrades', 375, 219, 78, 94],
  ['pets', 524, 247, 116, 113],
  ['pen', 1040, 204, 252, 192],
  ['warehouse', 821, 397, 138, 110],
  ['store', 990, 397, 158, 107],
  ['upgrades', 632, 488, 83, 83],
  ['eggs', 1091, 521, 84, 67],
  ['trough', trough.x, trough.y, 82, 48],
  ['pen', 1091, 602, 121, 104],
] as const;
