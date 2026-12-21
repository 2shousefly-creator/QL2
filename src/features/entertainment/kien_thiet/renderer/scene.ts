import { clamp, rules as r, type DeckSize } from '../config';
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
  private deck(x: number, y: number, k: number, boost = false, size: DeckSize = r) {
    const c = this.c;
    const { width, height } = size;
    const left = x - width / 2;
    if (boost) {
      c.save();
      if (!this.lite) {
        c.shadowColor = '#ffb000';
        c.shadowBlur = 17;
      }
      box(c, left - 2, y - 2, width + 4, height + 4, '#ffe35b', 0, 4);
      c.restore();
    }
    c.drawImage(this.decks[k + 1], left, y, width, height);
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
  private collapse(g: Tower, reduced: boolean, target: number) {
    const c = this.c;
    const { index, edge, direction } = g.balance;
    const support = g.stack[index - 1];
    // A gust may tip the last settled roof, with no new block on top.
    const previous = g.stack[g.stats.floors];
    const height = previous.elevation - support.elevation;
    const pullback = reduced ? 1 : clamp(g.age / 0.42);
    const scale = 1 - pullback * (1 - Math.min(1, (this.h * 0.48) / (height + g.roof.height)));
    const pivotY = target + height * scale;
    const fall = clamp((g.age - 0.28) / (r.collapseTime - 0.28));
    c.save();
    c.translate(200 + (edge - previous.x) * (1 - pullback), pivotY + (this.h * 0.72 - pivotY) * pullback);
    c.scale(scale, scale);
    for (let i = index - 1; i >= 0; i--) {
      const layer = g.stack[i];
      const y = support.elevation - layer.elevation;
      if (y * scale > this.h) break;
      this.deck(layer.x - edge, y, layer.kind, false, layer);
    }
    if (!reduced) {
      for (let i = 0; i < 14; i++) {
        const dx = (i % 2 ? 1 : -1) * (30 + i * 8) * fall;
        oval(c, dx, -fall * (1 - fall) * (60 + i * 10), 6 + fall * 8, 5, '#fff0cba0');
      }
      c.translate(direction * 110 * fall ** 2, this.h * fall ** 4 / scale);
      c.rotate(direction * 1.8 * fall ** 2);
    }
    for (let i = index; i < g.stack.length; i++) {
      const layer = g.stack[i];
      this.deck(layer.x - edge, support.elevation - layer.elevation, layer.kind, false, layer);
    }
    c.restore();
  }
  play(g: Tower, reduced: boolean) {
    const c = this.c,
      h = this.h,
      s = g.stats;
    const t = reduced ? 0 : s.seconds;
    const { impact, progress } = g;
    const since = s.seconds - g.impactTime;
    const missed = impact?.grade === 'Miss';
    const lift = missed || g.collapsed ? 0 : 1 - progress;
    const f = s.floors - lift;
    const elevation = g.stack[s.floors].elevation - g.roof.height * lift;
    const target = Math.max(h * 0.64, h - 165 - elevation);
    const scroll = target - (h - 165 - elevation);
    const pan = g.stack[s.floors].x - (impact?.dx || 0) * lift;
    const shake = reduced ? 0 : Math.sin(since * 71) * Math.exp(-since * 13) * (missed ? 6 : 3.8);
    this.landscape.draw(c, h, f, scroll, t, Math.sin(pan / 100) * 90, false, reduced ? 0 : g.windTravel);
    if (g.collapsed) {
      this.collapse(g, reduced, target);
      return;
    }
    if (!reduced && Math.abs(g.wind) > 0.12) {
      const speed = Math.abs(g.wind);
      c.save();
      c.globalAlpha = speed * 0.65;
      for (let i = 0; i < 6; i++) {
        const x = (g.windTravel * (1 + 0.08 * i) + i * 149) % 540;
        const start = (x + 540) % 540 - 70;
        const y = 165 + (i * 83) % (h * 0.42);
        line(c, '#ffffff', 1.8, start, y, start + g.wind * 60, y);
      }
      c.restore();
    }
    c.save();
    c.translate(shake * 0.6, shake);
    const landing = target - g.roof.height * lift;
    const hang = Math.max(h * 0.372, 265);
    const travel = (target - g.size.height - hang) / r.dropDistance;
    // Tilt the load about the same joint used by the stability calculation.
    const joint = g.stack[g.balance.index - 1];
    const pivotX = 200 + g.balance.edge - pan;
    const lever = g.pivotHeight;
    const tilt = g.tilt;
    const pivotY = landing + lever;
    const reach = g.top - g.balance.edge;
    const topX = 200 + g.top - pan + g.sway;
    const topY = pivotY + reach * Math.sin(tilt) - lever * Math.cos(tilt);
    if (f < 5) oval(c, 200 - pan, landing + g.roof.elevation + 57, 105, 12, '#19373b55');
    const first = g.layers.length - 1;
    c.save();
    let shearing = false;
    let tilting = false;
    for (let i = 0; i <= first; i++) {
      const level = g.layers[i],
        depth = first - i;
      if (!shearing && level.elevation) {
        // Anchor the wind displacement at the foundation. At the roof it
        // matches the offset used for hit detection, even during a tilt.
        const baseY = landing + g.roof.elevation;
        const slope = g.windSway / (baseY - topY);
        c.transform(1, 0, -slope, 1, slope * baseY, 0);
        shearing = true;
      }
      if (!tilting && joint && level.elevation > joint.elevation) {
        c.translate(pivotX, pivotY);
        c.rotate(tilt);
        c.translate(-pivotX, -pivotY);
        tilting = true;
      }
      const jolt = reduced ? 0 : Math.sin(since * 27) * Math.exp(-since * 6) * (impact?.dx || 0) * 0.092;
      const x = 200 + level.x - pan + (level.elevation ? jolt * Math.max(0, 1 - depth * 0.23) : 0);
      const bounce =
        reduced || missed || depth ? 0 : -Math.abs(Math.sin(since * 20)) * 9 * Math.exp(-since * 8);
      const y = landing + g.roof.elevation - level.elevation + bounce;
      this.deck(x, y, level.kind, s.boost > 0, level);
    }
    c.restore();
    if (g.phase === 'swing' || g.phase === 'fall') {
      // Short edge beacons keep the landing surface visible on bright clouds.
      c.save();
      c.translate(topX, topY);
      c.rotate(tilt);
      for (const dir of [-1, 1]) {
        const edge = dir * (g.roof.width / 2 - 1);
        const warning = g.unstable && g.balance.direction === dir;
        line(c, ink, 6, edge - dir * 13, 0, edge, 0, edge, -9);
        line(c, warning ? '#ff542f' : '#fff272', 3, edge - dir * 13, 0, edge, 0, edge, -9);
      }
      c.restore();
      const fall = g.phase === 'fall';
      const deckY = hang + (topY - g.size.height - hang) * g.y / r.dropDistance;
      const ext = fall ? 1 - clamp(g.age * 2.8) : 1;
      const shiver = reduced || fall ? 0 : Math.sin(g.age * 63) * Math.exp(-g.age * 11) * 2;
      this.crane.draw(c, 122 + shiver, g.x * ext, deckY, t, ext, !fall, g.size.width);
      this.deck(200 + g.x, deckY, g.kind, s.boost > 0, g.size);
    } else {
      const x = (s.attempts % 2 ? 1 : -1) * g.level.amplitude;
      const deckY = hang - (travel * x * x) / 420;
      const feed = clamp((progress - 0.45) / 0.55);
      const nextX = x * clamp(progress / 0.65);
      const extension = s.lives ? clamp((progress - 0.25) / 0.45) : 0;
      const nextY = deckY - (1 - feed) * Math.min(28, Math.max(0, deckY - 236));
      this.crane.draw(c, 122, nextX, nextY, t, extension, extension === 1, g.size.width);
      if (s.lives && extension === 1) {
        c.save();
        c.globalAlpha = clamp((feed - 0.45) * 3);
        this.deck(200 + nextX, nextY, g.kind, s.boost > 0, g.size);
        c.restore();
      }
      if (impact && missed && since < 0.65) {
        c.save();
        const halfHeight = impact.size.height / 2;
        c.translate(200 + g.x + Math.sign(g.x) * since * 170, target - halfHeight + since * since * 1160);
        c.rotate(Math.sign(g.x) * since * (reduced ? 0 : 4));
        this.deck(0, -halfHeight, impact.kind, false, impact.size);
        c.restore();
      }
    }
    if (impact && since < 1.07) {
      const perfect = impact.grade === 'Perfect';
      const y = missed ? landing : landing + impact.size.height;
      if (!reduced && since < 0.58 && !missed) {
        const u = since / 0.58;
        c.globalAlpha = 1 - u;
        for (let i = 0; i < (this.lite ? 8 : 22); i++) {
          const dx = (i % 2 ? 1 : -1) * (50 + ((i * 31) % 73) * u);
          oval(c, topX + dx, y - ((i * 13) % 47) * u * (1 - u) * 3, 3 + u * 9, 2 + u * 6, '#ffefd1aa');
        }
        if (perfect) {
          const width = impact.size.width;
          box(c, topX - width / 2, y - 8, width, 16, ramp(c, y - 8, 16, '#ffce3200', '#fffde1', '#ffcc3300'));
          star(c, topX + (u - 0.5) * width, y, 13, 'white');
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
