import { X, Z, clamp, type Point } from './arsenal';

export const PITCH = Math.PI * .29;
export const SIN = Math.sin(PITCH), COS = Math.cos(PITCH);
const CELL_SCALE = 1.65;
const OVERVIEW_FACTOR = 1.3;
export class View {
  x = 0;
  z = 0;
  width = 1;
  height = 1;
  // Opens wide enough to show the whole base and what comes at it.
  zoom = .42;
  scale = 1;
  shakeX = 0;
  shakeZ = 0;

  resize(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.updateZoom(this.zoom);
  }

  updateZoom(value: number, sx = this.width / 2, sy = this.height / 2) {
    const before = this.ground(sx, sy);
    const baseScale = Math.min(this.width / 21, this.height / 17.4);
    const overviewScale = Math.max(this.width / 100, this.height / (SIN * 76), .3 * baseScale) / OVERVIEW_FACTOR;
    this.zoom = clamp(value, overviewScale / baseScale, 2.75);
    this.scale = CELL_SCALE * this.zoom * baseScale;
    const after = this.ground(sx, sy);
    this.pan(this.x + before.x - after.x, this.z + before.z - after.z);
  }

  pan(x: number, z: number) {
    const xMax = X - this.width / this.scale * .21;
    const zMax = Z - this.height / (this.scale * SIN) * .21;
    this.x = clamp(x, -xMax, xMax);
    this.z = clamp(z, -zMax, zMax);
  }

  screenX(x: number) { return (x - this.x - this.shakeX) * this.scale + this.width / 2; }
  screenY(z: number, y = 0) { return ((z - this.z - this.shakeZ) * SIN - y * COS) * this.scale + this.height / 2; }
  ground(sx: number, sy: number): Point {
    return { x: this.x + (sx - this.width / 2) / this.scale, z: this.z + (sy - this.height / 2) / (this.scale * SIN) };
  }
  inView = (x: number, z: number) =>
    Math.abs(x - this.x) < this.width / (2 * this.scale) + 5 &&
    Math.abs(z - this.z) < this.height / (2 * this.scale * SIN) + 7;
}
