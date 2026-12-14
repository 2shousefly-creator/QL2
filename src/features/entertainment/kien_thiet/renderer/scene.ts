import { clamp, rules as r } from '../config';
import type { Tower } from '../engine';
import { makeDecks } from './buildings';
import { Crane } from './crane';
import { Landscape } from './landscape';
import { box, ink, line, oval, ramp, star, type Ctx } from './paint';

const labels = { Perfect: 'PERFECT', Great: 'RẤT TỐT', Good: 'TỐT', Dangerous: 'CHÊNH VÊNH', Miss: 'TRƯỢT' };

export class Scene {
  private landscape = new Landscape();
  private crane = new Crane();
  private decks = makeDecks();
  private c: Ctx;
  private h = 800;
  private slow = 0;
  lite = (navigator.hardwareConcurrency || 8) <= 4;
  constructor(private canvas: HTMLCanvasElement) {
    this.c = canvas.getContext('2d', { alpha: false })!;
    this.resize();
  }
  resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!w || !h) return;
    const scale = Math.min(devicePixelRatio, this.lite ? 1.5 : 2);
    this.canvas.width = Math.round(w * scale);
    this.canvas.height = Math.round(h * scale);
    this.h = (400 * h) / w;
    this.c.setTransform(this.canvas.width / 400, 0, 0, this.canvas.height / this.h, 0, 0);
    this.c.lineJoin = 'round';
    this.c.lineCap = 'round';
  }
  budget(dt: number) {
    if (this.lite) return;
    this.slow = clamp(this.slow + (dt > 0.024 ? 1 : -0.25), 0, 45);
    if (this.slow === 45) {
      this.lite = true;
      this.resize();
    }
  }
  private deck(x: number, y: number, k: number, boost = false) {
    const c = this.c;
    if (y > this.h || x < -76 || x > 476) return;
    if (boost) {
      c.save();
      if (!this.lite) {
        c.shadowColor = '#ffb000';
        c.shadowBlur = 17;
      }
      box(c, x - 74, y - 2, 148, 66, '#ffe35b', 0, 4);
      c.restore();
    }
    c.drawImage(this.decks[k + 1], x - 72, y, 144, 62);
  }
  menu(t: number) {
    const h = this.h,
      c = this.c;
    this.landscape.draw(c, h, 0, 0, t, 0, true);
    const x = 76 * Math.sin(t * 0.92),
      y = h * 0.47 - (x * x) / 420;
    const base = h * 0.635;
    oval(c, 200, base + 180, 105, 11, '#1b354450');
    this.deck(200, base + 124, -1);
    this.deck(200, base + 62, 1);
    this.deck(200, base, 0);
    this.crane.draw(c, h * 0.275, x, y, t, 1, true);
    this.deck(200 + x, y, 5);
    box(c, 0, h * 0.72, 400, h * 0.28, ramp(c, h * 0.72, h * 0.28, '#0c283300', '#102f36af', '#071c27'));
  }
  play(g: Tower, reduced: boolean) {
    const c = this.c,
      h = this.h,
      s = g.stats;
    const t = reduced ? 0 : s.seconds;
    const { impact, progress } = g;
    const since = s.seconds - g.impactTime;
    const missed = impact?.grade === 'Miss';
    const lift = missed ? 0 : 1 - progress;
    const f = s.floors - lift;
    const target = Math.max(h * 0.64, h - 165 - f * r.height);
    const scroll = target - (h - 165 - f * r.height);
    const pan = g.top - (impact?.dx || 0) * lift;
    const shake = reduced ? 0 : Math.sin(since * 71) * Math.exp(-since * 13) * (missed ? 6 : 3.8);
    this.landscape.draw(c, h, f, scroll, t, Math.sin(pan / 100) * 90, false);
    c.save();
    c.translate(shake * 0.6, shake);
    const landing = target - r.height * lift;
    const hang = Math.max(h * 0.372, 265);
    const travel = (target - r.height - hang) / r.dropDistance;
    const topX = 200 + g.top - pan + g.sway;
    if (f < 5) oval(c, 200 - pan, landing + s.floors * r.height + 57, 105, 12, '#19373b55');
    const first = g.layers.length - 1;
    for (let i = 0; i <= first; i++) {
      const level = g.layers[i],
        depth = first - i;
      const jolt = reduced ? 0 : Math.sin(since * 27) * Math.exp(-since * 6) * (impact?.dx || 0) * 0.092;
      const x = 200 + level.x - pan + (g.sway + jolt) * Math.max(0, 1 - depth * 0.23);
      const bounce =
        reduced || missed || depth ? 0 : -Math.abs(Math.sin(since * 20)) * 9 * Math.exp(-since * 8);
      this.deck(x, landing + depth * r.height + bounce, level.kind, s.boost > 0);
    }
    if (g.phase === 'swing' || g.phase === 'fall') {
      // Short edge beacons keep the landing surface visible on bright clouds.
      for (const dir of [-1, 1]) {
        const edge = topX + dir * 71;
        line(c, ink, 6, edge - dir * 13, target, edge, target, edge, target - 9);
        line(c, '#fff272', 3, edge - dir * 13, target, edge, target, edge, target - 9);
      }
      const fall = g.phase === 'fall';
      const deckY = hang + travel * g.y;
      const ext = fall ? 1 - clamp(g.age * 2.8) : 1;
      const shiver = reduced || fall ? 0 : Math.sin(g.age * 63) * Math.exp(-g.age * 11) * 2;
      this.crane.draw(c, 122 + shiver, g.x * ext, deckY, t, ext, !fall);
      this.deck(200 + g.x, deckY, g.kind, s.boost > 0);
    } else {
      const x = (s.attempts % 2 ? 1 : -1) * g.level.amplitude;
      const deckY = hang - (travel * x * x) / 420;
      const feed = clamp((progress - 0.45) / 0.55);
      const nextX = x * clamp(progress / 0.65);
      const extension = s.lives ? clamp((progress - 0.25) / 0.45) : 0;
      const nextY = deckY - (1 - feed) * Math.min(28, Math.max(0, deckY - 236));
      this.crane.draw(c, 122, nextX, nextY, t, extension, extension === 1);
      if (s.lives && extension === 1) {
        c.save();
        c.globalAlpha = clamp((feed - 0.45) * 3);
        this.deck(200 + nextX, nextY, g.kind, s.boost > 0);
        c.restore();
      }
      if (missed && since < 0.65) {
        c.save();
        c.translate(200 + g.x + Math.sign(g.x) * since * 170, target - 31 + since * since * 1160);
        c.rotate(Math.sign(g.x) * since * (reduced ? 0 : 4));
        this.deck(0, -31, impact?.kind ?? g.kind);
        c.restore();
      }
    }
    if (impact && since < 1.07) {
      const perfect = impact.grade === 'Perfect';
      const y = missed ? landing : landing + 62;
      if (!reduced && since < 0.58 && !missed) {
        const u = since / 0.58;
        c.globalAlpha = 1 - u;
        for (let i = 0; i < (this.lite ? 8 : 22); i++) {
          const dx = (i % 2 ? 1 : -1) * (50 + ((i * 31) % 73) * u);
          oval(c, topX + dx, y - ((i * 13) % 47) * u * (1 - u) * 3, 3 + u * 9, 2 + u * 6, '#ffefd1aa');
        }
        if (perfect) {
          box(c, topX - 72, y - 8, 144, 16, ramp(c, y - 8, 16, '#ffce3200', '#fffde1', '#ffcc3300'));
          star(c, topX - 70 + u * 140, y, 13, 'white');
        }
      }
      if (missed) box(c, 0, 0, 400, h, 'rgba(255,60,24,' + Math.max(0, 0.22 - since * 0.64) + ')');
      c.globalAlpha = clamp((1.07 - since) * 3);
      const labelY = landing - 33 - (reduced ? 0 : since * 49);
      if (!reduced && (perfect || impact.record || (r.milestones.includes(s.floors) && !missed))) {
        const count = this.lite ? 8 : Math.min(38, 12 + s.combo * 4);
        for (let i = 0; i < count; i++) {
          const angle = i * 2.4;
          star(
            c,
            topX + Math.cos(angle) * (76 + since * 89),
            y + Math.sin(angle) * 54 - since * (67 + (i % 6) * 19),
            3 + (i % 5),
            i % 3 ? '#ffef84' : 'white',
          );
        }
      }
      const label = labels[impact.grade] + (missed ? '  −1' : '  +' + impact.points);
      c.font = 'italic 1000 ' + (perfect ? 29 : 23) + 'px Arial, sans-serif';
      c.textAlign = 'center';
      c.strokeStyle = ink;
      c.lineWidth = 6;
      c.strokeText(label, 200, labelY);
      c.fillStyle = missed ? '#ff9379' : perfect ? '#ffe970' : '#fffce6';
      c.fillText(label, 200, labelY);
    }
    c.restore();
  }
}
