import { clamp, type XY } from './brush';
import { H, W } from './plan';

type Frame = XY & { zoom: number };
export class MapCamera {
  width = 1;
  height = 1;
  view: Frame = { x: W / 2, y: H / 2, zoom: 1 };
  goal = { ...this.view };
  left = 0;
  top = 0;
  right = 0;
  bottom = 0;
  private previous?: Frame;
  private ready = false;
  private get fit() {
    return Math.min(this.width / W, this.height / H);
  }
  get base() {
    // Fill a phone with one walkable section. A wide viewport opens on the whole homestead.
    return Math.max(this.fit, Math.min(this.width / 535, this.height / 790));
  }
  get scale() {
    return this.view.zoom * this.base;
  }
  get settling() {
    return this.view.zoom !== this.goal.zoom || this.view.x !== this.goal.x || this.view.y !== this.goal.y;
  }
  intersects(x: number, y: number, rx: number, ry = rx) {
    return x + rx >= this.left && x - rx <= this.right && y + ry >= this.top && y - ry <= this.bottom;
  }
  get percent() {
    return Math.round(this.view.zoom * 100);
  }
  resize(w: number, h: number) {
    this.width = w;
    this.height = h;
    if (!this.ready) {
      this.ready = true;
      this.goal.x = this.width / this.base < W * 0.81 ? 327 : W / 2;
      this.goal.y = H / 2;
      this.view = { ...this.goal };
    }
  }
  screen(p: XY) {
    return {
      x: (p.x - this.view.x) * this.scale + this.width / 2,
      y: (p.y - this.view.y) * this.scale + this.height / 2,
    };
  }
  local(p: XY) {
    return {
      x: (p.x - this.width / 2) / this.scale + this.view.x,
      y: (p.y - this.height / 2) / this.scale + this.view.y,
    };
  }
  private limit(f: Frame) {
    f.zoom = clamp(f.zoom, this.fit / this.base, Math.max(3.5, 1.85 / this.base));
    const mx = Math.min(W / 2, Math.max(0, (this.width / 2 - 18) / (this.base * f.zoom)));
    const my = Math.min(H / 2, Math.max(0, (this.height / 2 - 110) / (this.base * f.zoom)));
    f.x = clamp(f.x, mx, W - mx);
    f.y = clamp(f.y, my, H - my);
  }
  pan(dx: number, dy: number) {
    // Several pointer updates can arrive before the next animation frame.
    const scale = this.base * this.goal.zoom;
    this.goal.x -= dx / scale;
    this.goal.y -= dy / scale;
    this.limit(this.goal);
  }
  zoom(ratio: number, p?: XY) {
    const before = this.base * this.goal.zoom;
    this.goal.zoom *= ratio;
    this.limit(this.goal);
    if (p) {
      const k = 1 / before - 1 / (this.base * this.goal.zoom);
      this.goal.x += (p.x - this.width / 2) * k;
      this.goal.y += (p.y - this.height / 2) * k;
      this.limit(this.goal);
    }
  }
  focus(p: XY, scale?: number) {
    this.goal.x = p.x;
    this.goal.y = p.y;
    if (scale) this.goal.zoom = scale / this.base;
    this.limit(this.goal);
  }
  overview() {
    this.focus({ x: W / 2, y: H / 2 }, this.fit);
  }
  explore(active: boolean, closeup: number) {
    if (active && !this.previous) this.previous = { ...this.goal };
    if (!active && this.previous) {
      this.goal = this.previous;
      this.previous = undefined;
    } else if (active) this.goal.zoom = Math.max(this.base, closeup) / this.base;
  }
  tick(dt: number, instant: boolean) {
    this.limit(this.goal);
    const r = instant ? 1 : 1 - Math.exp(-dt * 10);
    for (const k of ['x', 'y', 'zoom'] as const) {
      const delta = this.goal[k] - this.view[k];
      const epsilon = k === 'zoom' ? 0.00005 : 0.05 / this.scale;
      this.view[k] = instant || Math.abs(delta) < epsilon ? this.goal[k] : this.view[k] + delta * r;
    }
    this.limit(this.view);
    const halfW = this.width / (2 * this.scale), halfH = this.height / (2 * this.scale);
    this.left = this.view.x - halfW;
    this.right = this.view.x + halfW;
    this.top = this.view.y - halfH;
    this.bottom = this.view.y + halfH;
  }
  apply(c: CanvasRenderingContext2D) {
    c.translate(this.width / 2, this.height / 2);
    c.scale(this.scale, this.scale);
    c.translate(-this.view.x, -this.view.y);
  }
}

export function gestures(
  canvas: HTMLCanvasElement,
  camera: MapCamera,
  input: {
    enabled(): boolean;
    tap(p: XY): void;
    drag(): boolean;
    pet(p: XY): number | undefined;
    stroke(id: number): void;
  },
) {
  const pointers = new Map<number, XY>();
  // All events target the canvas, including captured pointers outside the viewport.
  const pos = (e: PointerEvent | WheelEvent) => ({ x: e.offsetX, y: e.offsetY });
  let drag = 0,
    pinch = false,
    stroke: number | undefined,
    stroked = false;
  function down(e: PointerEvent) {
    if (!input.enabled() || e.button !== 0) return;
    const p = pos(e);
    pointers.set(e.pointerId, p);
    canvas.setPointerCapture(e.pointerId);
    if (pointers.size === 1) {
      drag = 0;
      pinch = false;
      stroke = input.pet(camera.local(p));
      stroked = false;
    } else pinch = true;
  }
  function move(e: PointerEvent) {
    const a = pointers.get(e.pointerId);
    if (!a) return;
    const b = pos(e);
    pointers.set(e.pointerId, b);
    if (!input.enabled()) return;
    const dx = b.x - a.x,
      dy = b.y - a.y;
    if (pointers.size === 2) {
      const q = [...pointers.values()].find((p) => p !== b)!;
      const d = Math.hypot(q.x - a.x, q.y - a.y);
      if (input.drag()) camera.pan(dx * 0.5, dy * 0.5);
      if (d > 8)
        camera.zoom(clamp(Math.hypot(q.x - b.x, q.y - b.y) / d, 0.8, 1.25), {
          x: (q.x + b.x) / 2,
          y: (q.y + b.y) / 2,
        });
    } else if (!pinch) {
      drag += Math.hypot(dx, dy);
      if (drag <= 6) return;
      if (stroke !== undefined) {
        if (!stroked) input.stroke(stroke);
        stroked = true;
      } else if (input.drag()) camera.pan(dx, dy);
    }
  }
  function end(e: PointerEvent) {
    if (!pointers.delete(e.pointerId)) return;
    if (!pointers.size && !pinch && drag <= 6 && e.type === 'pointerup' && input.enabled())
      input.tap(camera.local(pos(e)));
  }
  function wheel(e: WheelEvent) {
    if (!input.enabled()) return;
    e.preventDefault();
    // Trackpads send many fractional deltas. Keep one wheel notch near 15%.
    const unit = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? camera.height : 1;
    const sensitivity = e.ctrlKey ? 0.008 : 0.0014;
    camera.zoom(Math.exp(clamp(-e.deltaY * unit * sensitivity, -0.2, 0.2)), pos(e));
  }
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('lostpointercapture', end);
  canvas.addEventListener('wheel', wheel, { passive: false });
  return {
    get active() {
      return !!pointers.size;
    },
    dispose() {
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', end);
      canvas.removeEventListener('pointercancel', end);
      canvas.removeEventListener('lostpointercapture', end);
      canvas.removeEventListener('wheel', wheel);
    },
  };
}
