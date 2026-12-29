import { X, Z, clamp, type Point } from './arsenal';

export const PITCH = Math.PI * .29;
export const SIN = Math.sin(PITCH), COS = Math.cos(PITCH);
const CELL_SCALE = 1.65;
// How much further out than a comfortable overview the view can go.
const OVERVIEW_FACTOR = 1.95;
// The zoom the player left the last match with opens the next one.
const KEY = 'ql2.awaken.view.v1';
export function lastZoom(): number | undefined {
  try {
    const zoom: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null')?.zoom;
    if (typeof zoom === 'number' && zoom > 0 && zoom < 10) return zoom;
  } catch { /* Opens as it always did. */ }
}
export function keepZoom(zoom: number) {
  try { localStorage.setItem(KEY,JSON.stringify({ zoom:+zoom.toFixed(4) })); } catch { /* Only this match knows it. */ }
}
export class View {
  x = 0;
  z = 0;
  width = 1;
  height = 1;
  // Opens wide enough to show the whole base and what comes at it.
  zoom = .42;
  scale = 1;
  // Height of the ground, on maps with hills to climb.
  relief: ((x: number, z: number) => number) | null = null;
  shakeX = 0;
  shakeZ = 0;

  // Matches the portrait media query of the stylesheet.
  get upright() { return this.height >= this.width; }

  resize(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.updateZoom(this.zoom);
  }

  // The furthest out this screen lets the view go.
  get widest() {
    const baseScale = Math.min(this.width / 21, this.height / 17.4);
    // An upright screen trades width for depth. Under the limit meant for wide
    // screens it could never zoom out far enough to be of use.
    return (this.upright ? Math.max(this.height / (SIN * 140), .4 * baseScale) :
      Math.max(this.width / 100, this.height / (SIN * 76), .3 * baseScale)) / OVERVIEW_FACTOR / baseScale;
  }

  updateZoom(value: number, sx = this.width / 2, sy = this.height / 2) {
    const before = this.ground(sx, sy);
    const baseScale = Math.min(this.width / 21, this.height / 17.4);
    this.zoom = clamp(value, this.widest, 2.75);
    this.scale = CELL_SCALE * this.zoom * baseScale;
    const after = this.ground(sx, sy);
    this.pan(this.x + before.x - after.x, this.z + before.z - after.z);
  }

  pan(x: number, z: number) {
    // Wide and tall views stop short of the end of the modelled ground.
    const span = this.width / this.scale, xMax = X - Math.max(span * .21, span / 2 - 22);
    const depth = this.height / (this.scale * SIN), zMax = Z - Math.max(depth * .21, depth / 2 - 18);
    this.x = clamp(x, -xMax, xMax);
    this.z = clamp(z, -zMax, zMax);
  }

  screenX(x: number) { return (x - this.x - this.shakeX) * this.scale + this.width / 2; }
  screenY(z: number, y = 0) { return ((z - this.z - this.shakeZ) * SIN - y * COS) * this.scale + this.height / 2; }
  ground(sx: number, sy: number): Point {
    return { x: this.x + (sx - this.width / 2) / this.scale, z: this.z + (sy - this.height / 2) / (this.scale * SIN) };
  }
  // What a finger on the screen really touches. The top of a hill covers the
  // plain behind it.
  touch(sx: number, sy: number): Point {
    const p = this.ground(sx,sy);
    if (this.relief) for (let h=3.2;h>0;h-=.1) {
      const z = p.z+h*COS/SIN;
      if (this.relief(p.x,z) >= h) return { x:p.x, z };
    }
    return p;
  }
  inView = (x: number, z: number) =>
    Math.abs(x - this.x) < this.width / (2 * this.scale) + 5 &&
    Math.abs(z - this.z) < this.height / (2 * this.scale * SIN) + 7;
}
