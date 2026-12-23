import { altitude, BRIDGES, RIDGES, SPECS, X, Z, clamp } from './arsenal';
import { drawPortrait } from './portraits';
import { ready, visible } from './battle';
import type { Commander } from './commander';
import { SIN } from './view';

const ally = '#5cfcff', enemy = '#ff6246', amber = '#ffd06e', white = '#fff9e6';
const colors = [ally, enemy];

export function overlays(ctx: CanvasRenderingContext2D, cmd: Commander, portraits: HTMLImageElement) {
  const { b, view: v, selected, marker, placement } = cmd;
  const k = v.scale;
  ctx.clearRect(0, 0, v.width, v.height);
  const ring = (x: number, z: number, r: number, color: string, fill = '', width = 1.8) => {
    ctx.beginPath();
    ctx.ellipse(v.screenX(x), v.screenY(z), r * k, r * k * SIN, 0, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    ctx.lineWidth = width + 1.6;
    ctx.strokeStyle = '#19201e73';
    ctx.stroke();
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  };
  const label = (x: number, y: number, text: string, color: string) => {
    ctx.font = '800 11px Nunito, sans-serif';
    ctx.textAlign = 'center';
    const w = ctx.measureText(text).width + 14;
    ctx.fillStyle = '#11202ae6';
    ctx.fillRect(x - w / 2, y - 14, w, 18);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y - 1);
  };
  const bar = (x: number, y: number, w: number, pct: number, color: string) => {
    ctx.fillStyle = '#131c20cf';
    ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, 5);
    ctx.fillStyle = color;
    ctx.fillRect(x - w / 2, y, w * clamp(pct, 0, 1), 3);
  };
  const line = (x: number, y: number, x2: number, y2: number, color: string) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.setLineDash([]);
  };

  for (const r of b.relays) {
    if (!v.inView(r.x, r.z)) continue;
    const color = r.owner == null ? amber : colors[r.owner];
    const x = v.screenX(r.x), y = v.screenY(r.z, 3.3);
    ring(r.x, r.z, 4.4, color + 'c2', color + '0d', 1.25);
    label(x, y, '◆  +5', color);
    bar(x, y + 6, 36, Math.abs(r.control), r.control < 0 ? enemy : ally);
  }
  for (const a of b.actors) {
    if (!visible(a) || !v.inView(a.x, a.z)) continue;
    const chosen = selected.includes(a);
    const x = v.screenX(a.x);
    const y = v.screenY(a.z - a.radius * .59, altitude(a.kind) + a.spec.height) - 7;
    const color = colors[a.side];
    const base = !a.spec.speed;
    if (chosen) {
      ring(a.x, a.z, a.radius * 1.19 + .39, color, '#00bbca1a');
      if (selected.length === 1 && ready(a)) {
        ctx.setLineDash([4, 5]);
        ring(a.x, a.z, a.spec.sight, '#8bfbffb8', '', 1);
        if (a.spec.zone && !placement) ring(a.x, a.z, a.spec.zone, '#ffdd93ec', '', 1.3);
        if (a.spec.repairRange) ring(a.x, a.z, a.spec.repairRange, '#70ff77', '#4ff37313', 1.7);
        ctx.setLineDash([]);
      }
      if (selected.length === 1 && a.spec.range) {
        ctx.setLineDash([5, 6]);
        ring(a.x, a.z, a.spec.range, '#ffc155ee', '', 1);
        ctx.setLineDash([]);
      }
      const goal = a.order?.focus ?? a.order ?? a.rally;
      if (!a.side && goal && selected.length <= 5) {
        line(x, v.screenY(a.z), v.screenX(goal.x), v.screenY(goal.z), a.order?.focus ? enemy : '#ddffffbd');
        if (a.rally) ring(goal.x, goal.z, .56, ally);
      }
    }
    if (chosen || a.side || base || a.hp < a.spec.hp) {
      const width = base ? 53 : clamp(k * a.radius * 1.62, 18, 32);
      if (a.build > 0) {
        label(x, y - 5, 'XÂY  ' + Math.ceil(a.build) + 's', amber);
        bar(x, y, width, 1 - a.build / a.spec.seconds, amber);
      } else {
        bar(x, y, width, a.hp / a.spec.hp, a.hp / a.spec.hp < .23 ? '#ff983e' : color);
        if (base && (a.side === 1 || !a.queue.length) && (!a.side || a.kind === 'hq') && !placement && (k > 14 || chosen || a.kind === 'hq')) {
          label(x, y - 6, a.kind === 'hq' && a.side ? 'MỤC TIÊU' : a.spec.name + ' · ' + a.tier, color);
        }
        if (a.queue.length && !a.side) {
          const q = a.queue, n = q.length;
          const size = Math.round(clamp(k * .96, 16, 24));
          const kinds = [...new Set(q)], span = size + 19;
          const left = x - span * kinds.length / 2;
          const top = y - size - 12;
          ctx.fillStyle = '#0a1822ee';
          ctx.fillRect(left - 2, top - 2, span * kinds.length + 4, size + 5);
          ctx.font = '900 11px Nunito, sans-serif';
          ctx.textAlign = 'center';
          kinds.forEach((kind, index) => {
            const start = left + index * span;
            drawPortrait(ctx, portraits, kind, start, top, size);
            ctx.fillStyle = index === 0 ? amber : white;
            ctx.fillText('×' + q.filter(k => k === kind).length, start + size + 9, top + size / 2 + 4);
          });
          const w = Math.max(width, n * 15);
          for (let i = 0; i < n; i++) {
            const segment = w / n;
            bar(x - w / 2 + (i + .5) * segment, y - 7, segment - 2,
              i === 0 ? a.production / SPECS[q[i]].seconds : 0, amber);
          }
        }
      }
    }
  }
  if (b.globalRally && !cmd.base && !placement) {
    const p = b.globalRally;
    ring(p.x, p.z, .67, ally);
    label(v.screenX(p.x), v.screenY(p.z) - 14, '⚑  Tập kết', ally);
  }
  const hq = b.hqs[1];
  if (!visible(hq) && v.inView(hq.x, hq.z) && hq.hp > 0) {
    ring(hq.x, hq.z, 3.4, enemy);
    label(v.screenX(hq.x), v.screenY(hq.z), '◆  SỞ CHỈ HUY ĐỊCH', '#ff9478');
  }
  if (marker && b.time < marker.until) {
    const color = marker.enemy ? enemy : ally;
    ring(marker.x, marker.z, .45 + (marker.until - b.time) * 1.45, color);
    ring(marker.x, marker.z, .31, color, color);
  }
  if (cmd.box) {
    const { start, end } = cmd.box;
    ctx.fillStyle = '#4afaff33';
    ctx.strokeStyle = ally;
    ctx.lineWidth = 1.5;
    ctx.fillRect(start.x, start.y, end.x - start.x, end.y - start.y);
    ctx.strokeRect(start.x, start.y, end.x - start.x, end.y - start.y);
  }
  if (placement) {
    const { kind, point } = placement;
    for (const a of b.actors) {
      if (!a.side && ready(a) && a.spec.zone) ring(a.x, a.z, a.spec.zone, ally, '#10d9f418');
    }
    const cell = (x: number, z: number, color: string, stroke: string) => {
      const sx = v.screenX(x), sy = v.screenY(z);
      ctx.fillStyle = color;
      ctx.strokeStyle = stroke;
      ctx.fillRect(sx, sy, k, k * SIN);
      ctx.strokeRect(sx, sy, k, k * SIN);
    };
    const corner = v.ground(0, 0), end = v.ground(v.width, v.height);
    ctx.beginPath();
    for (let x = Math.floor(corner.x); x <= end.x; x++) {
      ctx.moveTo(v.screenX(x), 0); ctx.lineTo(v.screenX(x), v.height);
    }
    for (let z = Math.floor(corner.z); z <= end.z; z++) {
      ctx.moveTo(0, v.screenY(z)); ctx.lineTo(v.width, v.screenY(z));
    }
    ctx.lineWidth = .8;
    ctx.strokeStyle = '#fff4';
    ctx.stroke();
    if (point) {
      const spec = SPECS[kind], size = spec.size;
      const x = point.x - size / 2, z = point.z - size / 2;
      const invalid = b.siteError(0, kind, point);
      for (let i = 0; i < size; i++) for (let j = 0; j < size; j++) {
        const blocked = b.cellError(0, x + i + .5, z + j + .5);
        cell(x + i, z + j, blocked ? '#ff4029ac' : '#06bc999a', blocked ? enemy : ally);
      }
      ctx.strokeStyle = invalid ? enemy : white;
      ctx.lineWidth = 2;
      ctx.strokeRect(v.screenX(x), v.screenY(z), size * k, size * k * SIN);
      label(v.screenX(point.x), v.screenY(z) - 7, spec.name + '  ' + size + '×' + size, white);
      if (spec.range) ring(point.x, point.z, spec.range, amber, '', 1);
      if (spec.zone) ring(point.x, point.z, spec.zone, amber, '', 1.4);
      if (spec.repairRange) ring(point.x, point.z, spec.repairRange, '#70ff77', '', 1.6);
    }
  }
}

export function minimap(ctx: CanvasRenderingContext2D, cmd: Commander) {
  const { b, view: v } = cmd;
  const scale = ctx.canvas.width / (X * 2);
  ctx.setTransform(scale, 0, 0, scale, ctx.canvas.width / 2, ctx.canvas.height / 2);
  ctx.fillStyle = '#3c3934';
  ctx.fillRect(-X, -Z, 2 * X, 2 * Z);
  ctx.fillStyle = '#1f636a';
  ctx.fillRect(-4, -Z, 8, Z * 2);
  ctx.fillStyle = '#ad9675';
  for (const z of BRIDGES) ctx.fillRect(-5, z - 2.4, 10, 4.8);
  ctx.fillStyle = '#191f23';
  for (const r of RIDGES) {
    ctx.beginPath();
    ctx.arc(r.x, r.z, r.radius, 0, 6.29);
    ctx.fill();
  }
  ctx.fillStyle = '#55e4ee12';
  for (const a of b.actors) if (!a.side && ready(a)) {
    ctx.beginPath();
    ctx.arc(a.x, a.z, a.spec.sight, 0, 6.29);
    ctx.fill();
  }
  for (const r of b.relays) {
    ctx.strokeStyle = r.owner != null ? colors[r.owner] : amber;
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    ctx.arc(r.x, r.z, 2.45, 0, 6.29);
    ctx.stroke();
  }
  for (const a of b.actors) {
    if (!visible(a) && a.kind !== 'hq') continue;
    const size = a.kind === 'hq' ? 5.4 : a.spec.speed ? 2.38 : 3.5;
    ctx.fillStyle = cmd.selected.includes(a) ? '#fff' : colors[a.side];
    ctx.fillRect(a.x - size / 2, a.z - size / 2, size, size);
    if (a.kind === 'hq') {
      ctx.strokeStyle = '#fffa';
      ctx.lineWidth = .74;
      ctx.strokeRect(a.x - 3.4, a.z - 3.4, 6.8, 6.8);
    }
  }
  if (b.globalRally) {
    ctx.fillStyle = amber;
    ctx.fillRect(b.globalRally.x - 2, b.globalRally.z - 2, 4, 4);
  }
  const w = v.width / v.scale, h = v.height / (v.scale * SIN);
  ctx.strokeStyle = white;
  ctx.lineWidth = .95;
  ctx.strokeRect(v.x - w / 2, v.z - h / 2, w, h);
}
