import { gridToWorld, TILE_SIZE } from '../three/FarmThreeCoords';
import { farmWalkable, plotWorldPoint } from '../farmWorldLayout';
export type Point = { x: number; z: number };
export const spot = (x: number, z: number) => ({ x, z });
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
export const porch = spot(-0.675, -9.45),
  pond = gridToWorld(9.35, 11.55),
  pavilion = spot(4.725, -9.45);
export const seat = spot(2.025, -10.125),
  hammock = spot(-7.425, -10.125);
const h = TILE_SIZE / 2;
const points: Point[] = [];
const beds = Array.from({ length: 24 }, (_, index) => {
  const { x, y } = plotWorldPoint(index);
  return gridToWorld(x, y);
});
// Timber borders extend past half a tile. Reserve space for paws on either side.
function onBed(p: Point) {
  return beds.some((b) => Math.abs(p.x - b.x) < 1.08 && Math.abs(p.z - b.z) < 1.08);
}
const lookup = new Map<string, Point>();
function valid(u: number, v: number) {
  if (v >= 0 && !farmWalkable(Math.round(u), Math.round(v))) return false;
  if (u > 10 && v >= 6.5) return false;
  const p = gridToWorld(u, v);
  if (onBed(p)) return false;
  if (
    distance(p, gridToWorld(9, 5)) < 0.99 ||
    distance(p, gridToWorld(9, 7)) < 0.58 ||
    (u >= 8.6 && u <= 10 && v >= 10.5 && v <= 13.2) ||
    distance(p, gridToWorld(16, 6)) < 0.94
  )
    return false;
  if (u >= 9.5 && u <= 15.5 && v >= 0.5 && v <= 3.5) return false;
  if (p.x > -1.91 && p.x < 0.49 && p.z < -9.74) return false;
  if (v > 10 && Math.abs(p.x - pond.x) < 1.16 && Math.abs(p.z - pond.z) < 2.36) return false;
  if (p.z < -9.9 && Math.abs(p.x - hammock.x) < 1.68) return false;
  return true;
}
for (let a = 0; a <= 34; a++)
  for (let b = -3; b <= 27; b++) {
    if (!valid(a / 2, b / 2)) continue;
    const p = gridToWorld(a / 2, b / 2);
    points.push(p);
    lookup.set(a + ',' + b, p);
  }
const links = new Map<Point, Point[]>();
for (const p of points) {
  const a = Math.round(p.x / h) + 17,
    b = Math.round(p.z / h) + 14;
  links.set(
    p,
    [
      [a + 1, b],
      [a - 1, b],
      [a, b + 1],
      [a, b - 1],
    ]
      .map(([x, y]) => lookup.get(x + ',' + y))
      .filter((v): v is Point => !!v),
  );
}
export function near(p: Point) {
  let best = points[0],
    d = Infinity;
  for (const q of points) {
    const v = (p.x - q.x) ** 2 + (p.z - q.z) ** 2;
    if (v < d) {
      best = q;
      d = v;
    }
  }
  return best;
}
export function pass(p: Point) {
  return !onBed(p) && lookup.has(Math.round(p.x / h) + 17 + ',' + (Math.round(p.z / h) + 14));
}
export function route(a: Point, b: Point) {
  const from = near(a),
    to = near(b),
    queue = [from],
    prev = new Map<Point, Point | null>([[from, null]]);
  for (let i = 0; i < queue.length; i++) {
    const p = queue[i];
    if (p === to) {
      const path: Point[] = [];
      let cur: Point | null = to;
      while (cur && cur !== from) {
        path.unshift(cur);
        cur = prev.get(cur) ?? null;
      }
      if (path.length && distance(path[0], a) > h * 1.09) path.unshift(from);
      if (!path.length && distance(a, to) > 0.01) path.push(to);
      return path;
    }
    for (const q of links.get(p)!)
      if (!prev.has(q)) {
        prev.set(q, p);
        queue.push(q);
      }
  }
  return [];
}
export function beside(p: Point, index = 0) {
  const center = near(p),
    around = links.get(center)!;
  if (!around.length) return center;
  if (index < around.length) return around[index];
  const next = links.get(around[index % around.length])!.filter((p) => p !== center);
  return next[0] ?? around[index % around.length];
}
export function wander(p: Point, radius: number) {
  return near(spot(p.x + (Math.random() - 0.5) * radius * 2, p.z + (Math.random() - 0.5) * radius * 2));
}
