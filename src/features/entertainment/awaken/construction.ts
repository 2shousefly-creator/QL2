import { CELL, CRATES, FORESTS, RELAYS, RIDGES, SITE_RADIUS, SPECS, X, Z, shore, type Base, type Point, type Side } from './arsenal';
import type { Actor } from './battle';

const half = CELL / 2;
const cols = Math.floor(X / CELL), rows = Math.floor(Z / CELL);
const index = (x: number, z: number) =>
  Math.floor(x / CELL) + cols + (Math.floor(z / CELL) + rows) * (cols * 2);

export const OUTSIDE_ZONE = 'Đặt toàn bộ nền trong vùng xây';
const OUT_OF_BOUNDS = 'Ngoài biên chiến trường';
const OCCUPIED = 4;

export function snapBuilding(kind: Base, point: Point) {
  const offset = (SPECS[kind].size % 2) * half;
  const snap = (v: number) => Math.round((v - offset) / CELL) * CELL + offset;
  return { x: snap(point.x), z: snap(point.z) };
}

// Terrain must clear the entire square. Access, in contrast, is measured
// from a completed building to the centre of each square of the foundation.
function terrainError(x: number, z: number) {
  if (Math.abs(x) + half > X - 1 || Math.abs(z) + half > Z - 1) return OUT_OF_BOUNDS;
  for (let j = .5; j < CELL; j++) {
    if (Math.abs(x) - half < shore(z - half + j) + 1.5) return 'Không thể xây trên sông hoặc cầu';
  }
  const distance = (p: Point) => Math.max(0,Math.abs(x-p.x)-half)**2 + Math.max(0,Math.abs(z-p.z)-half)**2;
  if (RIDGES.some(r => distance(r) < (r.radius + .9) ** 2)) return 'Vướng vách núi';
  if (FORESTS.some(r => distance(r) < r.radius ** 2)) return 'Vướng rừng';
  if (CRATES.some(c => distance(c) < 4)) return 'Vướng điểm tiếp tế';
  if (RELAYS.some(r => distance(r) < (SITE_RADIUS+1) ** 2)) return 'Cần chừa lối vào cứ điểm';
  return '';
}

const terrain = Array.from({ length: 4 * cols * rows }, (_,i) =>
  terrainError((i % (2*cols) - cols)*CELL + half, (Math.floor(i / (2*cols)) - rows)*CELL + half));

export const inZone = (center: Point, radius: number, x: number, z: number) =>
  (x-center.x)**2 + (z-center.z)**2 <= radius**2;

// Occupancy and the two sides' coverage are independent bits. Overlapping
// yards form a union, and losing one never removes another yard's coverage.
export class ConstructionGrid {
  private mask = new Uint8Array(terrain.length);

  rebuild(actors: Actor[]) {
    this.mask.fill(0);
    for (const a of actors) {
      if (!a.spec.size || a.hp <= 0) continue;
      for (let x = a.x-a.radius+half; x < a.x+a.radius; x += CELL)
        for (let z = a.z-a.radius+half; z < a.z+a.radius; z += CELL)
          this.mask[index(x,z)] |= OCCUPIED;
      const r = a.spec.zone;
      if (!r || a.build > 0) continue;
      const left = Math.max(-cols, Math.ceil((a.x-r-half)/CELL));
      const top = Math.max(-rows, Math.ceil((a.z-r-half)/CELL));
      const right = Math.min(cols-1, Math.floor((a.x+r-half)/CELL));
      const bottom = Math.min(rows-1, Math.floor((a.z+r-half)/CELL));
      for (let j = top; j <= bottom; j++) for (let i = left; i <= right; i++) {
        const x = i*CELL+half, z = j*CELL+half;
        if (inZone(a,r,x,z)) this.mask[index(x,z)] |= 1 << a.side;
      }
    }
  }

  cellError(side: Side, x: number, z: number) {
    if (Math.abs(x) + half > X || Math.abs(z) + half > Z) return OUT_OF_BOUNDS;
    const i = index(x,z);
    if (terrain[i]) return terrain[i];
    if (this.mask[i] & OCCUPIED) return 'Trùng nền công trình';
    return this.mask[i] & (1 << side) ? '' : OUTSIDE_ZONE;
  }

  footprintError(side: Side, kind: Base, p: Point) {
    const r = SPECS[kind].radius;
    for (let z = p.z-r+half; z < p.z+r; z += CELL) for (let x = p.x-r+half; x < p.x+r; x += CELL) {
      const error = this.cellError(side,x,z);
      if (error) return error;
    }
    return '';
  }

  addedCells(point: Point, radius: number) {
    let count = 0;
    const span = Math.ceil(radius/CELL);
    for (let i = -span; i <= span; i++) for (let j = -span; j <= span; j++) {
      const x = point.x+i*CELL, z = point.z+j*CELL;
      if (inZone(point,radius,x,z) && this.cellError(0,x,z) === OUTSIDE_ZONE) count++;
    }
    return count;
  }

  // Offer the nearest usable grid position to the camera, including yards
  // placed away from HQ. The player can still move it before committing.
  suggest(kind: Base, center: Point) {
    let best = snapBuilding(kind,center), cost = Infinity;
    const offset = (SPECS[kind].size % 2) * half;
    for (let j = -rows; j < rows; j++) for (let i = -cols; i < cols; i++) {
      const x = i*CELL+offset, z = j*CELL+offset;
      const d = (x-center.x)**2 + (z-center.z)**2;
      if (d >= cost || this.footprintError(0,kind,{x,z})) continue;
      best = {x,z};
      cost = d;
    }
    return best;
  }
}
