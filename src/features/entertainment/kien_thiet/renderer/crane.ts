import { box, chevrons, ink, line, oval, poly, ramp, sprite, type Ctx } from './paint';
const steel = '#304956',
  yellow = '#ffae20',
  light = '#ffe577';

function truss(c: Ctx) {
  for (let x = 0; x <= 420; x += 42) {
    line(c, ink, 8, x, 30, x + 21, 6, x + 42, 30);
    line(c, '#bf641c', 5, x, 30, x + 21, 6, x + 42, 30);
    line(c, yellow, 3, x, 28, x + 21, 4, x + 42, 28);
  }
  for (const y of [3, 27]) {
    box(c, 0, y, 420, 8, ramp(c, y, 8, light, yellow, '#d36b18'), 2, 1);
    for (let x = 0; x < 420; x += 42) {
      box(c, x + 16, y, 10, 8, '#e89120', 1, 1);
      oval(c, x + 21, y + 4, 1.8, 1.8, steel);
    }
  }
  box(c, 0, 35, 420, 4, ink);
}
function trolley(c: Ctx) {
  for (const x of [16, 76]) {
    oval(c, x, 36, 10, 10, ink);
    oval(c, x, 36, 7, 7, '#799194');
    oval(c, x, 36, 4, 4, ink);
  }
  box(c, 7, 8, 78, 30, ramp(c, 8, 30, light, yellow, '#c95910'), 2.5, 4);
  box(c, 10, 10, 71, 3, '#fff4a2');
  chevrons(c, 14, 24, 6, 10);
  for (const x of [14, 75]) {
    box(c, x, 1, 7, 7, '#ff5634', 1.5, 3);
    box(c, x - 2, 6, 11, 3, ink);
  }
  box(c, 29, 12, 34, 34, steel, 2, 5);
  for (const x of [34, 41, 48, 55]) box(c, x, 16, 3, 14, ink);
  box(c, 34, 34, 24, 9, ramp(c, 34, 9, '#c9dcdb', steel), 1.6, 2);
}
function pulley(c: Ctx) {
  line(c, ink, 6, 16, 21, 16, 28, 21, 32, 20, 37, 14, 40, 9, 36, 9, 34);
  line(c, '#99adac', 2, 15, 21, 15, 28, 20, 33, 18, 37, 14, 38, 10, 35);
  poly(c, yellow, [2, 3, 30, 3, 29, 14, 22, 24, 10, 24, 3, 14], 2);
  box(c, 3, 5, 26, 3, light);
  oval(c, 16, 12, 8, 8, ink);
  oval(c, 16, 12, 5, 5, steel);
  oval(c, 16, 12, 2.6, 2.6, light);
}
export class Crane {
  beam = sprite(420, 42, truss);
  winch = sprite(92, 48, trolley);
  hook = sprite(32, 44, pulley);
  draw(c: Ctx, y: number, x: number, deckTop: number, t: number, extension: number, attached: boolean, width = 144) {
    const cx = 200 + x * 0.36,
      cy = y + 31;
    const hx = cx + (200 + x - cx) * extension,
      hy = cy + 17 + (deckTop - 72 - cy - 17) * extension;
    c.drawImage(this.beam, -10, y - 10, 420, 42);
    for (const s of [-1, 1]) {
      line(c, ink, 3, cx + 8 * s, cy, hx + 8 * s, hy);
      line(c, '#95a4a3', 0.9, cx + 8 * s - 1, cy, hx + 8 * s - 1, hy);
      if (attached) {
        const anchor = hx + (width / 2 - 16) * s;
        line(c, ink, 3, hx, hy + 26, anchor, deckTop + 1);
        line(c, '#dde1ce', 0.85, hx, hy + 25, anchor, deckTop);
        box(c, anchor - 5, deckTop - 4, 10, 5, yellow, 1.5, 1);
      }
    }
    c.drawImage(this.winch, cx - 46, y - 13, 92, 48);
    c.drawImage(this.hook, hx - 16, hy - 10, 32, 44);
    for (const s of [-1, 1]) {
      const active = Math.sin(t * 6) > 0;
      oval(c, cx + s * 30.5, y - 9, 2.5, 2.5, active ? '#fff5af' : '#fc5836');
      if (active) oval(c, cx + s * 30.5, y - 9, 8, 8, '#ff702342');
    }
  }
}
