import { altitude, BRIDGES, FORT, RIDGES, SPECS, X, Z, clamp } from './arsenal';
import { ready, visible } from './battle';
import type { Commander } from './commander';
import { SIN } from './view';

const ally = '#5cfcff', enemy = '#ff6246', amber = '#ffd06e', white = '#fff9e6';
const colors = [ally, enemy];

export function overlays(ctx: CanvasRenderingContext2D, cmd: Commander) {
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
    ring(r.x, r.z, 3.71, color + 'c2', color + '0d', 1.25);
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
      ring(a.x, a.z, a.radius * 1.19 + .39, ally, '#00bbca1a');
      if (selected.length === 1 && a.spec.range) {
        ctx.setLineDash([5, 6]);
        ring(a.x, a.z, a.spec.range, '#92fbff9c', '', 1);
        ctx.setLineDash([]);
      }
      const goal = a.order?.focus ?? a.order ?? a.rally;
      if (goal && selected.length <= 5) {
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
        if (base && (!a.side || a.kind === 'hq') && !placement && (k > 14 || chosen || a.kind === 'hq')) {
          label(x, y - 6, a.kind === 'hq' && a.side ? 'MỤC TIÊU' : a.spec.name, color);
        }
        if (a.queue.length && !a.side) bar(x, y + 5, width, a.production / SPECS[a.queue[0]].seconds, amber);
      }
    }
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
    const home = b.hqs[0];
    ring(home.x, home.z, FORT, ally, '#10d9f412');
    for (const a of b.actors) if (!a.side && !a.spec.speed) ring(a.x, a.z, a.radius + 1, '#ffe2a988', '', 1);
    if (point) {
      const c = b.siteError(0, kind, point) ? enemy : ally;
      const r = SPECS[kind].radius;
      ring(point.x, point.z, r + .18, c, c + '63', 2.7);
      label(v.screenX(point.x), v.screenY(point.z), SPECS[kind].name, white);
      if (kind === 'tower') ring(point.x, point.z, SPECS[kind].range, c + 'cc', '', 1);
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
  const w = v.width / v.scale, h = v.height / (v.scale * SIN);
  ctx.strokeStyle = white;
  ctx.lineWidth = .95;
  ctx.strokeRect(v.x - w / 2, v.z - h / 2, w, h);
}
