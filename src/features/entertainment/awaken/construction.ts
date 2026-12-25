import { CELL, hqX, CRATES, RELAYS, SITE_RADIUS, SPECS, X, Z, shore, type Base, type Point, type Side } from './arsenal';
import type { Actor } from './battle';
import type { Landscape } from './landscape';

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
function terrainError(land: Landscape, x: number, z: number) {
  if (Math.abs(x) + half > X - 1 || Math.abs(z) + half > Z - 1) return OUT_OF_BOUNDS;
  for (let j = .5; j < CELL; j++) {
    if (Math.abs(x) - half < shore(z - half + j) + 1.5) return 'Không thể xây trên sông hoặc cầu';
  }
  const distance = (p: Point) => Math.max(0,Math.abs(x-p.x)-half)**2 + Math.max(0,Math.abs(z-p.z)-half)**2;
  if (land.ridges.some(r => distance(r) < (r.radius + .9) ** 2)) return 'Vướng vách núi';
  if (land.inForest(x,z,half)) return 'Vướng rừng';
  if (CRATES.some(c => distance(c) < 4)) return 'Vướng điểm tiếp tế';
  if (RELAYS.some(r => distance(r) < (SITE_RADIUS+1) ** 2)) return 'Cần chừa lối đi';
  return '';
}

// An 8×8 zone leaves three rows on each side of the centred 2×2 HQ.
// Yards still extend outwards, with both edges aligned to the grid.
export function zoneBounds(p: Point, span: number, side: Side, hq = false) {
  const home = hqX(side), sign = side ? -1 : 1;
  const dx = p.x-home, dz = p.z;
  const odd = Math.round(span/CELL)%2;
  const xMain = Math.abs(dx) >= Math.abs(dz);
  const offset = (delta: number, main: boolean) =>
    (Math.sign(delta) || sign) * (main ? 2-odd*.5 : odd*.5) * CELL;
  const left = p.x + (hq ? 0 : offset(dx,xMain)) - span/2;
  const top = p.z + (hq ? 0 : offset(dz,!xMain)) - span/2;
  return { left, top, right:left+span, bottom:top+span };
}

export const zoneText = (span: number) => (span/CELL) + '×' + (span/CELL) + ' ô';

// Occupancy and the two sides' coverage are independent bits. Overlapping
// yards form a union, and losing one never removes another yard's coverage.
export class ConstructionGrid {
  private mask = new Uint8Array(4*cols*rows);
  private readonly terrain: string[];

  constructor(land: Landscape) {
    this.terrain = Array.from({length:this.mask.length},(_,i) =>
      terrainError(land,(i % (2*cols) - cols)*CELL + half, (Math.floor(i / (2*cols)) - rows)*CELL + half));
  }

  rebuild(actors: Actor[]) {
    this.mask.fill(0);
    for (const a of actors) {
      if (!a.spec.size || a.hp <= 0) continue;
      for (let x = a.x-a.radius+half; x < a.x+a.radius; x += CELL)
        for (let z = a.z-a.radius+half; z < a.z+a.radius; z += CELL)
          this.mask[index(x,z)] |= OCCUPIED;
      const r = a.spec.zone;
      if (!r || a.build > 0) continue;
      const zone = zoneBounds(a,r,a.side,a.kind === 'hq');
      for (let z=zone.top+half;z<zone.bottom;z+=CELL) for (let x=zone.left+half;x<zone.right;x+=CELL) {
        if (Math.abs(x)+half<=X && Math.abs(z)+half<=Z) this.mask[index(x,z)] |= 1 << a.side;
      }
    }
  }

  cellError(side: Side, x: number, z: number) {
    if (Math.abs(x) + half > X || Math.abs(z) + half > Z) return OUT_OF_BOUNDS;
    const i = index(x,z);
    if (this.terrain[i]) return this.terrain[i];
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

  addedCells(point: Point, span: number, side: Side = 0) {
    const zone = zoneBounds(point,span,side);
    let count = 0;
    for (let z=zone.top+half;z<zone.bottom;z+=CELL) for (let x=zone.left+half;x<zone.right;x+=CELL)
      if (this.cellError(side,x,z) === OUTSIDE_ZONE) count++;
    return count;
  }

  // Offer the nearest usable grid position to the camera, including yards
  // placed away from HQ. The player can still move it before committing.
  suggest(kind: Base, center: Point, side: Side = 0, expand = 0) {
    let best = snapBuilding(kind,center), cost = Infinity;
    const offset = (SPECS[kind].size % 2) * half;
    for (let j = -rows; j < rows; j++) for (let i = -cols; i < cols; i++) {
      const x = i*CELL+offset, z = j*CELL+offset;
      let d = (x-center.x)**2 + (z-center.z)**2;
      if ((!expand && d >= cost) || this.footprintError(side,kind,{x,z})) continue;
      if (expand) d -= this.addedCells({x,z},expand,side)*1000;
      if (d >= cost) continue;
      best = {x,z};
      cost = d;
    }
    return best;
  }
}
