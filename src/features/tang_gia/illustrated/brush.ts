// All measurements are in illustration space. Path outlines stay smooth at any zoom.
export type Ctx = CanvasRenderingContext2D;
type Paint = string | CanvasGradient;
export const TAU = Math.PI * 2;
export const ink = '#553728',
  cream = '#fff2cc',
  glint = '#fff9dc',
  jade = '#32705c',
  red = '#d55035',
  gold = '#ffca50';
export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
export const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');
export function mix(c: string, d: string, k: number) {
  const from = parseInt(c.slice(1), 16),
    to = parseInt(d.slice(1), 16);
  const ch = (s: number) => Math.round(((from >> s) & 255) * (1 - k) + ((to >> s) & 255) * k);
  return hex((ch(16) << 16) + (ch(8) << 8) + ch(0));
}
export function dice(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
export class Brush {
  constructor(public c: Ctx) {
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
  }
  at(x: number, y: number, fn: () => void, sx = 1, sy = sx, r = 0) {
    const c = this.c;
    c.save();
    c.translate(x, y);
    if (r) c.rotate(r);
    c.scale(sx, sy);
    fn();
    c.restore();
  }
  wash(y: number, h: number, ...colors: string[]) {
    const g = this.c.createLinearGradient(0, y, 0, y + h);
    colors.forEach((x, i) => g.addColorStop(i / (colors.length - 1), x));
    return g;
  }
  halo(x: number, y: number, r: number, colors: string[], ratio = 1) {
    this.at(
      x,
      y,
      () => {
        const g = this.c.createRadialGradient(0, 0, 0, 0, 0, r);
        colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
        this.oval(0, 0, r, r, g);
      },
      1,
      ratio,
    );
  }
  private finish(f: Paint | null, s?: Paint, w = 2, p?: Path2D) {
    const c = this.c;
    if (f) {
      c.fillStyle = f;
      p ? c.fill(p) : c.fill();
    }
    if (s) {
      c.strokeStyle = s;
      c.lineWidth = w;
      p ? c.stroke(p) : c.stroke();
    }
  }
  path(d: string, f: Paint | null, s?: Paint, w = 2) {
    this.finish(f, s, w, new Path2D(d));
  }
  clip(d: string, fn: () => void) {
    this.c.save();
    this.c.clip(new Path2D(d));
    fn();
    this.c.restore();
  }
  oval(x: number, y: number, a: number, b: number, f: Paint | null, s?: Paint, w = 2, r = 0) {
    this.c.beginPath();
    this.c.ellipse(x, y, a, b, r, 0, TAU);
    this.finish(f, s, w);
  }
  box(x: number, y: number, a: number, b: number, r: number, f: Paint | null, s?: Paint, w = 2) {
    this.c.beginPath();
    this.c.roundRect(x, y, a, b, r);
    this.finish(f, s, w);
  }
  line(x: number, y: number, u: number, v: number, s: Paint, w = 2) {
    const c = this.c;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    this.finish(null, s, w);
  }
  text(x: number, y: number, text: string, size: number, f: Paint = cream, outline?: string) {
    const c = this.c;
    c.font = '800 ' + size + 'px system-ui,sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    if (outline) {
      c.lineWidth = 3;
      c.strokeStyle = outline;
      c.strokeText(text, x, y);
    }
    c.fillStyle = f;
    c.fillText(text, x, y);
  }
  shade(x: number, y: number, w: number, h: number) {
    this.oval(x + 2, y + 2, w, h, '#273e443c');
    this.oval(x, y, w * 0.73, h * 0.75, '#332b3926');
  }
  leaf(x: number, y: number, w: number, h: number, r: number, f: string, detail = true) {
    this.at(
      x,
      y,
      () => {
        this.path('M0 0Q-10 -3 -1 -16Q10 -7 0 0Z', f, detail ? '#324e2ca1' : undefined, 0.8);
        if (detail) this.path('M0 0Q-1 -6 0 -11', null, '#fffaaf8f', 0.95);
      },
      w / 10,
      h / 16,
      r,
    );
  }
  flower(x: number, y: number, r: number, f = glint) {
    for (let i = 0; i < 5; i++)
      this.oval(
        x + Math.sin((i * TAU) / 5) * r * 0.63,
        y + Math.cos((i * TAU) / 5) * r * 0.57,
        r * 0.49,
        r * 0.46,
        f,
      );
    this.oval(x, y, r * 0.45, r * 0.38, '#ffb135');
  }
  star(x: number, y: number, r: number, f = glint) {
    this.at(x, y, () => this.path('M0 -9 Q1.5 -1 7 0Q1 1 0 9Q-1 1 -7 0Q-1 -1 0 -9', f), r / 9);
  }
  plank(x: number, y: number, w: number, h: number, wood = '#bd713e') {
    this.box(x, y, w, h, 2, this.wash(y, h, mix(wood, glint, 0.35), wood, mix(wood, ink, 0.3)), ink, 1.6);
    if (w > 18) {
      this.line(x + 3, y + 2, x + w - 3, y + 2, '#fff6bc8c', 1);
      this.line(x + w * 0.2, y + h * 0.61, x + w * 0.52, y + h * 0.6, '#672f2359', 1);
    } else this.line(x + 2, y + 3, x + 2, y + h - 4, '#ffd7809c', 1.5);
  }
}
export type XY = { x: number; y: number };
export function paper(w: number, h: number, options?: CanvasRenderingContext2DSettings) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(w);
  canvas.height = Math.ceil(h);
  const c = canvas.getContext('2d', options);
  if (!c) throw Error('Canvas 2D unavailable');
  return new Brush(c);
}
