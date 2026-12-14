export type Ctx = CanvasRenderingContext2D;
type Paint = string | CanvasGradient;
export const ink = '#192f37';
export function ramp(c: Ctx, y: number, h: number, ...colors: string[]) {
  const g = c.createLinearGradient(0, y, 0, y + h);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}
export function box(
  c: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  color: Paint,
  border = 0,
  radius = 0,
) {
  c.fillStyle = color;
  if (!border && !radius) return c.fillRect(x, y, w, h);
  c.beginPath();
  c.roundRect(x, y, w, h, radius);
  c.fill();
  if (border) {
    c.strokeStyle = ink;
    c.lineWidth = border;
    c.stroke();
  }
}
export function poly(c: Ctx, color: Paint, p: number[], border = 0) {
  c.beginPath();
  for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  c.closePath();
  c.fillStyle = color;
  c.fill();
  if (border) {
    c.lineWidth = border;
    c.strokeStyle = ink;
    c.stroke();
  }
}
export function line(c: Ctx, color: Paint, w: number, ...p: number[]) {
  c.beginPath();
  for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  c.strokeStyle = color;
  c.lineWidth = w;
  c.stroke();
}
export function oval(c: Ctx, x: number, y: number, rx: number, ry: number, color: Paint) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fill();
}
export function star(c: Ctx, x: number, y: number, r: number, color = '#ffe374') {
  const p: number[] = [];
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI * i) / 5,
      d = i % 2 ? r * 0.44 : r;
    p.push(x + Math.sin(a) * d, y - Math.cos(a) * d);
  }
  poly(c, color, p);
}
export function sprite(w: number, h: number, paint: (c: Ctx) => void, scale = 2) {
  const canvas = document.createElement('canvas');
  canvas.width = w * scale;
  canvas.height = h * scale;
  const c = canvas.getContext('2d')!;
  c.scale(scale, scale);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  paint(c);
  return canvas;
}
export function chevrons(c: Ctx, x: number, y: number, n: number, h: number) {
  box(c, x, y, n * 10 + 4, h, '#ffb527');
  for (let i = x; i < x + n * 10; i += 10) poly(c, ink, [i, y + h, i + 4, y, i + 9, y, i + 5, y + h]);
}
