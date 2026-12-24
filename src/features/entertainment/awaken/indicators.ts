import { CELL, CAPTURE_TIME, SITE_RADIUS, SITE_INCOME, SITE_SIGHT, FORESTS, BRIDGES, RIDGES, SPECS, X, Z, clamp } from './arsenal';
import { inZone, OUTSIDE_ZONE } from './construction';
import { drawPortrait } from './portraits';
import { rangeOf, skillRadius } from './combat';
import { alive, ready, visible, seenBy, sightOf, elevation, upgradeOf } from './battle';
import type { Commander } from './commander';
import { SIN } from './view';

const amber = '#ffd06e', white = '#fff9e6';
const palette = { kc: ['#ff9689','#80ccff',amber], ld: ['#80ccff','#ff9689',amber] };

// Both canvases use the same grid as the final placement check. Draw only
// the intersection with the viewport and batch free cells into one fill.
function paintSites(ctx: CanvasRenderingContext2D, cmd: Commander,
  left: number, top: number, right: number, bottom: number, mini = false) {
  const {kind,point,spec} = cmd.placement!;
  const grid = cmd.b.grid;
  const preview = spec.zone && !grid.footprintError(0,kind,point);
  ctx.fillStyle = mini ? '#ffd36d9c' : '#ffc35348';
  ctx.beginPath();
  for (let z = Math.floor(top/CELL)*CELL; z < bottom; z += CELL) {
    for (let x = Math.floor(left/CELL)*CELL; x < right; x += CELL) {
      const cx = x+CELL/2, cz = z+CELL/2;
      const error = grid.cellError(0,cx,cz);
      if (!error) ctx.rect(x,z,CELL,CELL);
      else if (preview && error === OUTSIDE_ZONE && inZone(point,spec.zone,cx,cz))
        ctx.fillRect(x,z,CELL,CELL);
    }
  }
  ctx.fillStyle = mini ? '#45e4c15c' : '#08d3ab32';
  ctx.fill();
}

export function overlays(ctx: CanvasRenderingContext2D, cmd: Commander) {
  const { b, view: v, selected, marker, placement } = cmd;
  const colors = palette[b.factions[0]], [ally,enemy] = colors;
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
  const name = (x: number, y: number, text: string, color: string, troop = false) => {
    ctx.save();
    ctx.font = troop ? '900 7px Nunito, sans-serif' : '900 7.7px Nunito, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#0c1319e8';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
    ctx.restore();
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

  for (const c of b.crates) if (c.respawn <= b.time && v.inView(c.x,c.z)) {
    const x = v.screenX(c.x), y = v.screenY(c.z,1.1);
    const size = clamp(k*.94,10,26);
    ctx.fillStyle = '#392d21';
    ctx.fillRect(x-size/2-2,y-size/2-2,size+4,size+4);
    ctx.fillStyle = '#db9038';
    ctx.fillRect(x-size/2,y-size/2,size,size);
    ctx.fillStyle = '#ffe7aa';
    ctx.fillRect(x-size*.12,y-size/2,size*.24,size);
    ctx.fillRect(x-size/2,y-size*.12,size,size*.24);
    if (c.control) bar(x,y-size*.7,30,Math.abs(c.control),c.control>0 ? ally : enemy);
  }
  for (const r of b.relays) {
    if (!v.inView(r.x, r.z)) continue;
    const guards = r.guards.filter(alive).length;
    const color = r.owner == null ? amber : colors[r.owner];
    const x = v.screenX(r.x), y = Math.max(23,v.screenY(r.z-SITE_RADIUS)-6);
    ring(r.x, r.z, SITE_RADIUS, color + 'dc', color + '10', 1.6);
    const status = guards ? guards + ' quân gác' : r.contested ? 'Tranh chấp' :
      r.contender != null ? (r.contender ? 'Địch chiếm ' : 'Đang chiếm ') + Math.ceil(CAPTURE_TIME-r.seconds) + 's' :
      r.owner == null ? 'Trung lập' : r.owner ? 'Địch giữ' : 'Đã giữ';
    label(x,y,r.name + '  ·  ' + status + '  ·  +' + SITE_INCOME + '/phút',color);
    if (r.contender != null) bar(x,y+6,116,r.seconds/CAPTURE_TIME,colors[r.contender]);
  }
  for (const a of b.actors) {
    if (!visible(a) || !v.inView(a.x, a.z)) continue;
    const chosen = selected.includes(a);
    const x = v.screenX(a.x);
    const y = v.screenY(a.z - a.radius * .59, elevation(a) + a.spec.height) - 7;
    const color = colors[a.side];
    const base = !a.spec.speed;
    if (chosen || (a.side && selected.some(unit => !unit.side && unit.order?.focus === a))) {
      const above = a.queue.length && !a.side ? clamp(k*.96,16,24)+19 :
        a.upgrading || a.build || (a.kind === 'super' && !a.side) ? 27 : 5;
      name(x,y-above,a.spec.name,color,!base);
    }
    if (chosen && !placement) {
      if (selected.length === 1 && ready(a)) {
        ctx.setLineDash([4, 5]);
        ring(a.x, a.z, sightOf(a), '#8bfbffb8', '', 1);
        if (a.spec.zone) ring(a.x, a.z, a.spec.zone, '#ffdd93ec', '', 1.3);
        if (a.spec.repairRange && a.spec.repairRange !== a.spec.zone) ring(a.x, a.z, a.spec.repairRange, '#70ff77', '#4ff37313', 1.7);
        ctx.setLineDash([]);
      }
      if (selected.length === 1 && a.spec.range && a.kind !== 'super') {
        ctx.setLineDash([5, 6]);
        ring(a.x, a.z, rangeOf(a), '#ffc155ee', '', 1);
        ctx.setLineDash([]);
      }
      const goal = a.order?.focus ?? a.order ?? a.rally;
      if (!a.side && goal && selected.length <= 5) {
        line(x, v.screenY(a.z), v.screenX(goal.x), v.screenY(goal.z), a.order?.focus ? enemy : '#ddffffbd');
        if (a.rally) ring(goal.x, goal.z, .56, ally);
      }
    }
    if (a.hidden && !a.side) bar(x,y+5,14,1,seenBy(a,1) ? '#ffb132' : '#9dea8b');
    if (a.shield) bar(x,y+6,32,a.shield/(a.spec.hp*.2),'#71faff');
    if (a.slow>b.time || a.repairing) {
      ctx.fillStyle = a.repairing ? '#73ffaf' : '#8cf6ff';
      ctx.fillRect(x-9,y+5,18,2.5);
    }
    if (chosen || a.side || base || a.hp < a.spec.hp) {
      const width = base ? 53 : clamp(k * a.radius * 1.62, 18, 32);
      if (a.build > 0) {
        label(x, y - 5, 'XÂY  ' + Math.ceil(a.build) + 's', amber);
        bar(x, y, width, 1 - a.build / a.buildTime, amber);
      } else {
        bar(x, y, width, a.hp / a.spec.hp, a.hp / a.spec.hp < .23 ? '#ff983e' : color);
        const job = upgradeOf(a);
        if (a.upgrading && job && !a.side) {
          bar(x,y-6,width,1-a.upgrading/job[1],amber);
          label(x,y-12,'↑ ' + (a.tier+1) + ' · ' + Math.ceil(a.upgrading) + 's',amber);
        } else if (a.kind === 'super' && !a.side) {
          label(x,y-6,a.cooldown ? 'Nạp · ' + Math.ceil(a.cooldown) + 's' : 'Sẵn sàng',amber);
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
            drawPortrait(ctx, kind, start, top, size);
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
  if (cmd.mode === 'skill' && cmd.aimPoint && cmd.caster) {
    const p = cmd.aimPoint;
    if (cmd.caster.kind !== 'super' && selected.length>1) ring(cmd.caster.x,cmd.caster.z,cmd.caster.spec.range,amber);
    ring(p.x,p.z,skillRadius(cmd.caster),amber,'#ffa43331',2.5);
    ring(p.x,p.z,.35,white);
  }
  for (const a of b.actors) if (a.cast && (!a.side || visible(a) || a.kind === 'super')) {
    const p = a.cast, t = Math.max(0,p.end - b.time);
    if (!v.inView(p.x,p.z)) continue;
    const color = a.side ? '#ff7457' : '#ffe795';
    ring(p.x,p.z,p.radius,color,'#fd421025',2);
    ring(p.x,p.z,p.radius * t / (a.kind === 'super' ? 5 : a.kind === 'leviathan' ? 2.5 : 1.5),color);
    label(v.screenX(p.x),v.screenY(p.z),'⚠ ' + t.toFixed(1) + 's',color);
  }
  if (b.globalRally && !cmd.base && !placement) {
    const p = b.globalRally;
    ring(p.x, p.z, .67, ally);
    label(v.screenX(p.x), v.screenY(p.z) - 14, '⚑  Tập kết', ally);
  }
  if (marker && b.time < marker.until) {
    ring(marker.x, marker.z, .45 + (marker.until - b.time) * 1.45, ally);
    ring(marker.x, marker.z, .31, ally, ally);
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
    const { kind, spec, point } = placement;
    const cell = (x: number, z: number, color: string, stroke: string) => {
      const sx = v.screenX(x), sy = v.screenY(z);
      ctx.fillStyle = color;
      ctx.strokeStyle = stroke;
      ctx.fillRect(sx, sy, CELL * k, CELL * k * SIN);
      ctx.strokeRect(sx, sy, CELL * k, CELL * k * SIN);
    };
    const corner = v.ground(-k,-k), end = v.ground(v.width+k,v.height+k);
    ctx.save();
    ctx.translate(v.screenX(0),v.screenY(0));
    ctx.scale(k,k*SIN);
    paintSites(ctx,cmd,corner.x,corner.z,end.x,end.z);
    ctx.restore();
    ctx.beginPath();
    for (let x = Math.floor(corner.x / CELL) * CELL; x <= end.x; x += CELL) {
      ctx.moveTo(v.screenX(x), 0); ctx.lineTo(v.screenX(x), v.height);
    }
    for (let z = Math.floor(corner.z / CELL) * CELL; z <= end.z; z += CELL) {
      ctx.moveTo(0, v.screenY(z)); ctx.lineTo(v.width, v.screenY(z));
    }
    ctx.lineWidth = .8;
    ctx.strokeStyle = '#fff4';
    ctx.stroke();
    const {size} = spec;
    const x = point.x - spec.radius, z = point.z - spec.radius;
    const invalid = b.grid.footprintError(0,kind,point);
    for (let i = 0; i < size; i++) for (let j = 0; j < size; j++) {
      const blocked = b.grid.cellError(0, x + (i+.5)*CELL, z + (j+.5)*CELL);
      cell(x + i*CELL, z + j*CELL, blocked ? '#ff402965' : '#06bc9939', blocked ? '#ff9b81' : '#7afadc');
    }
    ctx.strokeStyle = invalid ? '#ff9278' : white;
    ctx.lineWidth = 2;
    ctx.strokeRect(v.screenX(x), v.screenY(z), size * CELL * k, size * CELL * k * SIN);
    if (spec.range && kind !== 'super') ring(point.x, point.z, spec.range, amber, '', 1);
    if (spec.zone) ring(point.x, point.z, spec.zone, amber, '', 1.4);
    if (spec.repairRange && !spec.zone) ring(point.x, point.z, spec.repairRange, '#70ff77', '', 1.6);
  }
}

export function minimap(ctx: CanvasRenderingContext2D, cmd: Commander) {
  const { b, view: v } = cmd;
  const colors = palette[b.factions[0]];
  const scale = ctx.canvas.width / (X * 2);
  ctx.setTransform(scale, 0, 0, scale, ctx.canvas.width / 2, ctx.canvas.height / 2);
  ctx.fillStyle = '#3c3934';
  ctx.fillRect(-X, -Z, 2 * X, 2 * Z);
  ctx.fillStyle = '#1f636a';
  ctx.fillRect(-4, -Z, 8, Z * 2);
  ctx.fillStyle = '#ad9675';
  for (const z of BRIDGES) ctx.fillRect(-5, z - 2.4, 10, 4.8);
  for (const r of b.relays) ctx.fillRect(-6,r.z-SITE_RADIUS,12,SITE_RADIUS*2);
  ctx.fillStyle = '#191f23';
  for (const r of RIDGES) {
    ctx.beginPath();
    ctx.arc(r.x, r.z, r.radius, 0, 6.29);
    ctx.fill();
  }
  ctx.fillStyle = '#365c39';
  for (const r of FORESTS) {
    ctx.beginPath();
    ctx.arc(r.x,r.z,r.radius,0,Math.PI*2);
    ctx.fill();
  }
  ctx.fillStyle = amber;
  for (const c of b.crates) if (c.respawn <= b.time) ctx.fillRect(c.x-1.45,c.z-1.45,2.9,2.9);
  ctx.fillStyle = '#e8faff16';
  for (const a of b.actors) if (!a.side && ready(a)) {
    ctx.beginPath();
    ctx.arc(a.x, a.z, sightOf(a), 0, 6.29);
    ctx.fill();
  }
  for (const r of b.relays) if (r.owner === 0) {
    ctx.beginPath();
    ctx.arc(r.x,r.z,SITE_SIGHT,0,Math.PI*2);
    ctx.fill();
  }
  if (cmd.placement) {
    paintSites(ctx,cmd,-X,-Z,X,Z,true);
    const {point,spec} = cmd.placement;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(point.x-spec.radius,point.z-spec.radius,spec.radius*2,spec.radius*2);
  }
  for (const r of b.relays) {
    ctx.strokeStyle = r.owner != null ? colors[r.owner] : amber;
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    ctx.arc(r.x, r.z, SITE_RADIUS, 0, 6.29);
    ctx.stroke();
  }
  for (const a of b.actors) {
    if (!visible(a)) continue;
    const home = a.kind === 'hq' && !a.side;
    const size = home ? 5.4 : a.spec.speed ? 2.38 : 3.5;
    ctx.fillStyle = cmd.selected.includes(a) ? '#fff' : colors[a.side];
    ctx.fillRect(a.x - size / 2, a.z - size / 2, size, size);
    if (home) {
      ctx.strokeStyle = '#fffa';
      ctx.lineWidth = .74;
      ctx.strokeRect(a.x - 3.4, a.z - 3.4, 6.8, 6.8);
    }
  }
  if (b.globalRally) {
    ctx.fillStyle = amber;
    ctx.fillRect(b.globalRally.x - 2, b.globalRally.z - 2, 4, 4);
  }
  for (const a of b.actors) if (a.kind === 'super' && a.cast) {
    ctx.strokeStyle = '#ffcf77';
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.arc(a.cast.x,a.cast.z,a.cast.radius+Math.sin(b.time*10),0,Math.PI*2);
    ctx.stroke();
  }
  const w = v.width / v.scale, h = v.height / (v.scale * SIN);
  ctx.strokeStyle = white;
  ctx.lineWidth = .95;
  ctx.strokeRect(v.x - w / 2, v.z - h / 2, w, h);
}
