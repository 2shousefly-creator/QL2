import { clamp, type XY } from './brush';
import { H, W } from './plan';

type Frame = XY & { zoom: number };
const overscan = 1.25;
export class MapCamera {
  width = 1;
  height = 1;
  view: Frame = { x: W / 2, y: H / 2, zoom: 1 };
  goal = { ...this.view };
  left = 0;
  top = 0;
  right = 0;
  bottom = 0;
  private drawnX = 0;
  private drawnY = 0;
  private drawnScale = 0;
  private refreshAt = 0;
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
    this.refreshAt = 0;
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
  }

  // A moving view draws a little beyond the viewport using the same canvas.
  // Between scene paints, move that image in the compositor at display cadence.
  // The screen-space HUD, picking and input always use the live camera instead.
  preparePaint(canvas: HTMLCanvasElement, ms: number, reuseMs: number, force: boolean) {
    const scale = this.scale;
    if (reuseMs && !force && ms + 0.75 < this.refreshAt) {
      const ratio = scale / this.drawnScale;
      const dx = (this.drawnX - this.view.x) * scale;
      const dy = (this.drawnY - this.view.y) * scale;
      // Never expose a blank edge on a fast flick, or magnify an old frame too far.
      const margin = (ratio - 1) / 2;
      if (ratio <= 1.5 && Math.abs(dx) + 1 < this.width * margin && Math.abs(dy) + 1 < this.height * margin) {
        canvas.style.transform = `translate3d(${dx}px,${dy}px,0) scale(${ratio})`;
        return false;
      }
    }
    this.drawnX = this.view.x;
    this.drawnY = this.view.y;
    this.drawnScale = reuseMs ? scale / overscan : scale;
    if (reuseMs) {
      this.refreshAt = ms + reuseMs;
      canvas.style.transform = `translate3d(0,0,0) scale(${overscan})`;
    } else {
      this.refreshAt = 0;
      if (canvas.style.transform) canvas.style.removeProperty('transform');
    }
    const halfW = this.width / (2 * this.drawnScale), halfH = this.height / (2 * this.drawnScale);
    this.left = this.view.x - halfW;
    this.right = this.view.x + halfW;
    this.top = this.view.y - halfH;
    this.bottom = this.view.y + halfH;
    return true;
  }
  apply(c: CanvasRenderingContext2D) {
    c.translate(this.width / 2, this.height / 2);
    c.scale(this.drawnScale, this.drawnScale);
    c.translate(-this.view.x, -this.view.y);
  }
}

export function gestures(
  viewport: HTMLElement,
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
  // Read layout at the start of a gesture, not after every HUD write.
  // The viewport stays stationary while its child bitmap is composited.
  let bounds: DOMRect | undefined;
  let wheelAt = -Infinity;
  const pos = (e: PointerEvent | WheelEvent, refresh = false) => {
    if (!bounds || refresh) bounds = viewport.getBoundingClientRect();
    return {
      x: (e.clientX - bounds.left) * camera.width / (bounds.width || camera.width),
      y: (e.clientY - bounds.top) * camera.height / (bounds.height || camera.height),
    };
  };
  let drag = 0,
    pinch = false,
    stroke: number | undefined,
    stroked = false;
  function down(e: PointerEvent) {
    if (!input.enabled() || e.button !== 0) return;
    const p = pos(e, !pointers.size);
    pointers.set(e.pointerId, p);
    viewport.setPointerCapture(e.pointerId);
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
    const center = pos(e, e.timeStamp - wheelAt > 150);
    wheelAt = e.timeStamp;
    camera.zoom(Math.exp(clamp(-e.deltaY * unit * sensitivity, -0.2, 0.2)), center);
  }
  viewport.addEventListener('pointerdown', down);
  viewport.addEventListener('pointermove', move);
  viewport.addEventListener('pointerup', end);
  viewport.addEventListener('pointercancel', end);
  viewport.addEventListener('lostpointercapture', end);
  viewport.addEventListener('wheel', wheel, { passive: false });
  return {
    get active() {
      return pointers.size > 0 && (pinch || (drag > 6 && stroke === undefined));
    },
    dispose() {
      viewport.removeEventListener('pointerdown', down);
      viewport.removeEventListener('pointermove', move);
      viewport.removeEventListener('pointerup', end);
      viewport.removeEventListener('pointercancel', end);
      viewport.removeEventListener('lostpointercapture', end);
      viewport.removeEventListener('wheel', wheel);
    },
  };
}
