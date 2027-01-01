import { CELL, CHARGES, JET_ENERGY, STRIKE_WARNING, CAPTURE_TIME, SITE_RADIUS, SPECS, X, Z, clamp, shortOf, type Point, type Profile } from './arsenal';
import { poseOf } from './warhead';
import { LOOKS } from './biomes';
import type { Soil } from './country';
import { OUTSIDE_ZONE } from './construction';
import { drawPortrait } from './portraits';
import { rangeOf, skillRadius } from './combat';
import { SEA_H, SEA_W, SEA_X, SEA_Z, type Field } from './fields';
import { SETUP, alive, fading, progressOf, ready, showing, visible, seenBy, elevation, type Actor, type Battle } from './battle';
import type { Commander } from './commander';
import { WARNING, capital } from './drops';
import { DARK } from './recon';
import type { FogFade } from './fog';
import { SPREAD } from './gale';
import type { Landscape } from './landscape';
import { FLASH } from './sightings';
import { paintCanvas } from './mesh';
import { LEASH, guards, tourOf, type Tour } from './patrol';
import { arrow, flag, hourhand, round, sight, signs, swords, type Sign } from './pointers';
import { LOCK } from './strike';
import { level } from './ballistic';
import { FOREWARNING, poised, unseen } from './launcher';
import { WORTH } from './supplies';
import { targetsOf } from './rules';
import type { Trail } from './objectives';
import { HASTY, TAG, applaud, badge, blend } from './badge';
import { SIN, type View } from './view';

const RIDE = level();

const amber = '#ffd06e', white = '#fff9e6';
const palette = { kc: ['#ff9689','#80ccff',amber], ld: ['#80ccff','#ff9689',amber] };

// Both canvases use the same grid as the final placement check. Draw only
// the intersection with the viewport and batch free cells into one fill.
function paintSites(ctx: CanvasRenderingContext2D, cmd: Commander,
  left: number, top: number, right: number, bottom: number, mini = false) {
  const {kind,point,spec} = cmd.placement!;
  const grid = cmd.b.grid;
  const preview = spec.zone && !grid.footprintError(0,kind,point) ? grid.zone(point,spec.zone,0) : null;
  ctx.fillStyle = mini ? '#ffd36d9c' : '#ffc35348';
  ctx.beginPath();
  for (let z = Math.floor(top/CELL)*CELL; z < bottom; z += CELL) {
    for (let x = Math.floor(left/CELL)*CELL; x < right; x += CELL) {
      const cx = x+CELL/2, cz = z+CELL/2;
      if (cmd.b.recon.at(cx,cz) === DARK) continue;
      const error = grid.cellError(0,cx,cz,kind);
      if (!error) ctx.rect(x,z,CELL,CELL);
      else if (preview && error === OUTSIDE_ZONE && cx>preview.left && cx<preview.right && cz>preview.top && cz<preview.bottom)
        ctx.fillRect(x,z,CELL,CELL);
    }
  }
  ctx.fillStyle = mini ? '#45e4c15c' : '#08d3ab32';
  ctx.fill();
}

// The sign in the middle of a building that has been cut off from power: a
// bolt with an exclamation mark and nothing behind them, so that the building
// can still be seen. They fade in and out together.
const BOLT = new Path2D('M1.6-9.5-5.6 1.4h4.7L-2 9.5 5.6-2H.9z'), MARK = new Path2D('M-1.7-8.4h3.4L.95 2.6h-1.9zM0 8.6a1.75 1.75 0 1 0 0-3.5 1.75 1.75 0 0 0 0 3.5z');
function outage(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, time: number) {
  const beat = .5+.5*Math.sin(time*4.2), s = r*.075;
  ctx.save();
  ctx.translate(x-s*3.1,y);
  ctx.scale(s,s);
  ctx.globalAlpha = .18+.82*beat;
  ctx.lineJoin = 'round';
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = '#0d1317b8';
  ctx.stroke(BOLT);
  ctx.fillStyle = '#ffd257';
  ctx.fill(BOLT);
  ctx.translate(10.2,0);
  ctx.stroke(MARK);
  ctx.fillStyle = '#ff8a5c';
  ctx.fill(MARK);
  ctx.restore();
}

// The special orders a unit of the player stands under, in the order they are
// shown. Any other order shows by itself.
function ordersOf(b: Battle, a: Actor) {
  const list: Sign[] = [];
  if (a.duty) list.push(guards(tourOf(b,a) ?? { stops:[a] }) ? 'guard' : 'round');
  else if (a.stance === 'hold') list.push('hold');
  else if (a.stance === 'silent') list.push('hush');
  else if (a.recalled && !a.landed) list.push('dock');
  if (a.noFire) list.push('cease');
  return list;
}

// Four brackets round a target, a ring that runs out and a wedge above it.
function lock(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, left: number, alpha: number, time: number) {
  const beat = .5+.5*Math.sin(time*9), arm = r*.42;
  ctx.save();
  ctx.translate(x,y);
  ctx.globalAlpha = Math.max(0,alpha);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const brackets = () => { ctx.beginPath(); for (const [u,w] of [[-1,-1],[1,-1],[1,1],[-1,1]]) { ctx.moveTo(u*r,w*(r-arm)); ctx.lineTo(u*r,w*r); ctx.lineTo(u*(r-arm),w*r); } ctx.stroke(); };
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#1a0603a8';
  brackets();
  ctx.lineWidth = 2;
  ctx.strokeStyle = beat > .5 ? '#ff5a3c' : '#ff8a5e';
  brackets();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = '#ffc9a8d0';
  ctx.beginPath();
  ctx.arc(0,0,r*.74,-Math.PI/2,-Math.PI/2+Math.PI*2*clamp(left,0,1));
  ctx.stroke();
  const h = -r-6-beat*2.5;
  ctx.beginPath();
  ctx.moveTo(-5,h-6); ctx.lineTo(5,h-6); ctx.lineTo(0,h+1.5);
  ctx.closePath();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = '#1a0603c0';
  ctx.stroke();
  ctx.fillStyle = '#ff5a3c';
  ctx.fill();
  ctx.restore();
}

// Where the tag of a building lies: at the front of its own plot, so that it
// never hides what stands behind. A roof in front of it that reaches over the
// plot pushes it up, as far as its own building goes.
function seatOf(b: Battle, v: View, a: Actor) {
  const k = v.scale, x = v.screenX(a.x), front = (u: Actor) => v.screenY(u.z+u.radius,u.ground);
  // Room for its life bar included.
  const roof = (u: Actor) => v.screenY(u.z-u.radius*u.spec.trim*.59,u.ground+u.spec.height)-10;
  const low = front(a)-2, near = b.actors.filter(u => u !== a && u.spec.size && alive(u) && u.z > a.z && visible(u) &&
    Math.abs(v.screenX(u.x)-x) < u.radius*k+TAG.w/2 && roof(u) < low);
  let y = low;
  for (const u of near.sort((p,q) => q.z-p.z)) if (roof(u) < y && front(u) > y-TAG.h) y = roof(u);
  return Math.max(y,Math.min(low,roof(a)+TAG.h+4));
}

// The life of a building only shows while it is under fire and a few seconds
// longer, or while the player has chosen it. From 1 to 0 as it fades away.
const SCARE = 5;
// Seconds for which a new round stays plain to see.
const SHOWN = 3;
const alarm = (a: Actor, time: number) => clamp((SCARE-time+a.lastHit)/.4,0,1);

// The way a convoy or somebody on the run takes: dashes that run along it, with
// arrowheads in between. Paler until they set out. `at` puts a place on the
// canvas and `u` is the size of a point there.
const TRAIL = { own:'#7df0b4', foe:'#ff6248' };
function trail(ctx: CanvasRenderingContext2D, t: Trail, at: (p: Point) => readonly [number,number], time: number, u: number, gap: number, width: number) {
  const spots = t.points.map(at), color = t.foe ? TRAIL.foe : TRAIL.own;
  ctx.save();
  ctx.globalAlpha = t.due ? .62 : .95;
  ctx.lineJoin = ctx.lineCap = 'round';
  const run = () => {
    ctx.beginPath();
    ctx.moveTo(...spots[0]);
    // Rounded off at the corners, the way they are driven.
    for (let i=1;i<spots.length-1;i++) ctx.quadraticCurveTo(...spots[i],(spots[i][0]+spots[i+1][0])/2,(spots[i][1]+spots[i+1][1])/2);
    ctx.lineTo(...spots[spots.length-1]);
    ctx.stroke();
  };
  ctx.lineWidth = width*u*2.1;
  ctx.strokeStyle = '#10181c70';
  run();
  ctx.lineWidth = width*u;
  ctx.strokeStyle = color;
  ctx.setLineDash([width*u*3.4,width*u*2.6]);
  ctx.lineDashOffset = -time*width*u*(t.due ? 3 : 9);
  run();
  ctx.setLineDash([]);
  let left = gap*u*.5;
  const s = width*u*2.1;
  ctx.fillStyle = color;
  ctx.strokeStyle = '#10181cc0';
  ctx.lineWidth = width*u*.5;
  for (let i=1;i<spots.length;i++) {
    const [x,y] = spots[i-1], dx = spots[i][0]-x, dy = spots[i][1]-y, l = Math.hypot(dx,dy);
    for (;left<l;left+=gap*u) {
      const c = dx/l, n = dy/l, px = x+dx*left/l, py = y+dy*left/l;
      ctx.beginPath();
      ctx.moveTo(px+c*s*1.5,py+n*s*1.5);
      ctx.lineTo(px-c*s-n*s*1.15,py-n*s+c*s*1.15);
      ctx.lineTo(px-c*s*.35,py-n*s*.35);
      ctx.lineTo(px-c*s+n*s*1.15,py-n*s-c*s*1.15);
      ctx.closePath();
      ctx.stroke();
      ctx.fill();
    }
    left -= l;
  }
  ctx.restore();
}

export function overlays(ctx: CanvasRenderingContext2D, cmd: Commander) {
  const { b, view: v, selected, marker, placement } = cmd;
  const colors = palette[b.factions[0]], [ally,enemy] = colors;
  const k = v.scale, rise = (x: number, z: number) => b.field.height(x,z);
  ctx.clearRect(0, 0, v.width, v.height);
  const ring = (x: number, z: number, r: number, color: string, fill = '', width = 1.8) => {
    ctx.beginPath();
    ctx.ellipse(v.screenX(x), v.screenY(z,rise(x,z)), r * k, r * k * SIN, 0, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    ctx.lineWidth = width + 1.6;
    ctx.strokeStyle = '#19201e73';
    ctx.stroke();
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  };
  const zoneOutline = (p: {x:number;z:number},span:number,side:0|1|2,hq=false) => {
    const bounds = b.grid.zone(p,span,side,hq);
    ctx.strokeStyle = amber;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(v.screenX(bounds.left),v.screenY(bounds.top),(bounds.right-bounds.left)*k,(bounds.bottom-bounds.top)*k*SIN);
  };
  const name = (x: number, y: number, text: string, color: string, troop = false) => {
    ctx.save();
    ctx.font = troop ? '900 5.95px Nunito, sans-serif' : '900 6.54px Nunito, sans-serif';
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
    ctx.font = '800 9.35px Nunito, sans-serif';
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

  if (b.task && b.winner == null) for (const t of b.task.trails) {
    trail(ctx,t,p => [v.screenX(p.x),v.screenY(p.z,rise(p.x,p.z))],b.time,1,150,3);
    const [from] = t.points;
    if (t.due > b.time && v.inView(from.x,from.z)) label(v.screenX(from.x),v.screenY(from.z)-12,(t.foe ? 'Địch xuất phát · ' : 'Xuất phát · ')+Math.ceil(t.due-b.time)+'s',t.foe ? '#ffa493' : '#a9f7cd');
  }
  // Only what happens inside the ring of a crate is written over it.
  for (const c of b.supplies.list) if ((c.contested || c.contender != null) && b.lit(c) && v.inView(c.x,c.z)) {
    const color = c.contested ? '#ffe08a' : colors[c.contender!], x = v.screenX(c.x), y = v.screenY(c.z,2.6)-10, held = b.supplies.held(c,b.time);
    label(x,y,c.contested ? 'Tranh chấp' : (c.contender ? 'Địch lấy ' : 'Đang lấy ')+Math.max(1,Math.ceil(CAPTURE_TIME-held))+'s',color);
    if (!c.contested) bar(x,y+6,84,held/CAPTURE_TIME,color);
  }
  if (b.drops?.spot && !b.secured && b.winner == null) {
    const s = b.drops.state, wait = s.at-b.time, x = v.screenX(s.x), y = wait > 0 ? v.screenY(s.z)-44 : v.screenY(s.z,3.6)-10;
    const color = s.contested ? '#ffe08a' : s.contender == null ? amber : colors[s.contender];
    if (v.inView(s.x,s.z)) {
      label(x,y,capital(b.drops.name)+' · '+(wait > 0 ? Math.ceil(wait)+'s' : s.contested ? 'Tranh chấp' :
        s.contender == null ? 'Chờ thu thập' : (s.contender ? 'Địch lấy ' : 'Đang lấy ')+Math.ceil(CAPTURE_TIME-s.seconds)+'s'),color);
      if (s.contender != null) bar(x,y+6,116,s.seconds/CAPTURE_TIME,color);
    }
  }
  // What a crate was worth rises from where it stood.
  const gain = (got: { x: number; z: number; at: number }, text: string, color: string) => {
    const t = (b.time-got.at)/1.7;
    if (t >= 1 || !v.inView(got.x,got.z)) return;
    ctx.save();
    ctx.globalAlpha = Math.min(1,(1-t)*2.6);
    ctx.font = `900 ${Math.round(22-5*Math.min(1,t*5))}px Nunito, sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#0c1319d0';
    const x = v.screenX(got.x), y = v.screenY(got.z,3)-t*46;
    ctx.strokeText(text,x,y);
    ctx.fillStyle = color;
    ctx.fillText(text,x,y);
    ctx.restore();
  };
  if (b.drops?.taken) gain(b.drops.taken,'+1',colors[b.drops.taken.side]);
  if (b.hqs[0]) for (const got of b.supplies.taken) if (!got.side) gain(got,'+'+WORTH,'#ffe08a');
  for (const r of b.relays) {
    // Only give local feedback for a capture or a held position in sight.
    if (!v.inView(r.x,r.z) || !b.lit(r)) continue;
    const active = r.contested || r.contender != null;
    if (!active && r.owner == null) continue;
    const color = r.owner == null ? amber : colors[r.owner];
    const x = v.screenX(r.x), y = Math.max(23,v.screenY(r.z-SITE_RADIUS)-6);
    if (active) ring(r.x, r.z, SITE_RADIUS, color + 'dc', color + '10', 1.6);
    const status = r.contested ? 'Tranh chấp' :
      r.contender != null ? (r.contender ? 'Địch chiếm ' : 'Đang chiếm ') + Math.ceil(CAPTURE_TIME-r.seconds) + 's' :
      r.owner ? 'Địch giữ' : 'Đã giữ';
    label(x,y,status + (b.hqs[0] ? '  ·  +' + b.levy : ''),color);
    if (r.contender != null) bar(x,y+6,116,r.seconds/CAPTURE_TIME,colors[r.contender]);
  }
  for (const {actor:a} of b.recon.buildings.values()) {
    if (b.lit(a) || !v.inView(a.x,a.z)) continue;
    const x=v.screenX(a.x), y=v.screenY(a.z-a.radius*a.spec.trim*.6,a.spec.height)-8;
    const status = a.tier>1 ? ' · '+a.tier : '';
    name(x,y-5,'◷ '+a.spec.name+status,'#adbbcd');
    ctx.globalAlpha = selected.some(u => u === a || !u.side && u.order?.focus === a) ? 1 : alarm(a,b.time);
    if (ctx.globalAlpha) bar(x,y,46,a.hp/a.spec.hp,'#8593a4');
    ctx.globalAlpha = 1;
  }
  // The rounds of the player's troops: plain to see at first, and faintly
  // whenever somebody on them is selected.
  if (!placement && cmd.mode !== 'skill') {
    const spot = (p: Point) => [v.screenX(p.x),v.screenY(p.z,rise(p.x,p.z))] as const, reach = [LEASH*k,LEASH*k*SIN] as const;
    const mine = new Set(cmd.selected.map(a => a.duty?.tour)), drawn = new Set<number>();
    const show = (t: Tour) => Math.max(clamp((SHOWN-b.time+t.begun)/.5,0,1)*.95,mine.has(t.id) ? .42 : 0);
    for (const t of b.tours) {
      const alpha = show(t);
      // Aircraft sent off along with others go much the same way.
      if (!alpha || t.air && drawn.has(t.band)) continue;
      drawn.add(t.band);
      round(ctx,t.legs.map(way => way.map(spot)),t.stops.map(spot),b.time,alpha,reach);
    }
    const {sketch} = cmd, points = sketch?.points ?? [];
    if (sketch && points.length) {
      const line = points.map(spot);
      round(ctx,line.length > 1 ? [line.length > 2 ? [...line,line[0]] : line] : [],line,b.time,.95);
      hourhand(ctx,...line[line.length-1],sketch.left);
    }
  }
  // One line for everybody who carries the same order, from whoever is nearest
  // to where it leads. It ends at the command marker, not at the places in the
  // formation. Steps a unit takes of its own accord show none.
  if (!placement && cmd.mode !== 'skill') {
    const ways = new Map<string | Actor,{ a: Actor; goal: Point; far: number; color: string }>();
    for (const a of selected) {
      if (a.side || !alive(a) || a.duty) continue;
      const {order} = a, focus = order?.focus, quarry = focus ?? order?.quarry;
      const goal = focus && seenBy(focus,0) ? focus : a.digs[0] ?? order?.center ?? (quarry ? order : a.order ? null : a.rally);
      if (!goal) continue;
      const key = quarry ?? (a.digs.length ? 'dig' : (order ? order.rush ? 'move' : 'attack' : 'rally')+goal.x.toFixed(1)+','+goal.z.toFixed(1));
      // The leader keeps the line until somebody else is clearly nearer.
      const far = Math.hypot(a.x-goal.x,a.z-goal.z)-(cmd.leads.get(key) === a ? 1.5 : 0), best = ways.get(key);
      if (!best || far < best.far) ways.set(key,{ a, goal, far, color: quarry ? enemy : order && !order.rush ? '#ffb48ad0' : '#ddffffbd' });
    }
    cmd.leads.clear();
    for (const [key,{a,goal,color}] of ways) {
      cmd.leads.set(key,a);
      line(v.screenX(a.x),v.screenY(a.z,rise(a.x,a.z)),v.screenX(goal.x),v.screenY(goal.z,rise(goal.x,goal.z)),color);
    }
  }
  // Whoever the drone of the player's own command post has marked. The brackets
  // close in on him, then run down like a clock. The other side is never told,
  // and neither is the player when it is his own troops that are marked.
  for (const a of b.actors) {
    if (a.tagged <= b.time || a.tagSide || !visible(a) || !v.inView(a.x,a.z)) continue;
    const {hold} = SPECS.c4isr.tags!, left = a.tagged-b.time, since = hold-left, shut = 1-clamp(since/.32,0,1), size = clamp(a.radius*(a.spec.size ? a.spec.trim : 1)*k*1.05,11,46)*(1+shut*shut*1.5);
    lock(ctx,v.screenX(a.x),v.screenY(a.z,elevation(a)+a.spec.height*.45),size,left/hold,Math.min(1,since/.1,left/.25),b.time);
  }
  // In a crowd only names with room of their own are written.
  const names: { x: number; y: number; half: number }[] = [];
  const roomy = (x: number, y: number, text: string) => {
    const half = text.length*2.1+1;
    if (names.some(n => Math.abs(n.y-y) < 8 && Math.abs(n.x-x) < n.half+half)) return false;
    names.push({ x, y, half });
    return true;
  };
  // The look of the first minute, until shortly after it has ended.
  const hurry = clamp(1-(b.time-SETUP)/.7,0,1), gold = blend(amber,HASTY[0],hurry);
  for (const a of b.actors) {
    // Whoever only gives itself away shows no more than where it is.
    const clear = fading(b,a);
    if (!clear || !v.inView(a.x, a.z)) continue;
    const chosen = selected.includes(a);
    const x = v.screenX(a.x);
    const y = v.screenY(a.z - a.radius * a.spec.trim * .59, elevation(a) + a.spec.height) - 7;
    const color = colors[a.side];
    const base = !a.spec.speed;
    if (clear < 1) {
      ctx.globalAlpha = clear;
      if (!base) bar(x,y,clamp(k*a.radius*1.62,18,32),a.hp/a.spec.hp,a.hp/a.spec.hp < .23 ? '#ff983e' : color);
      ctx.globalAlpha = 1;
      continue;
    }
    // The open menu of a building already shows its name and progress.
    const framed = a === cmd.base && !a.side && !cmd.mode;
    const wanted = !!a.side && selected.some(unit => !unit.side && unit.order?.focus === a);
    if ((chosen && !framed) || wanted) {
      const above = a.queue.length && !a.side ? clamp(k*.96,16,24)+19 :
        a.kind === 'super' && !a.side ? 27 : 5;
      const title = shortOf(a.kind,a.faction);
      if (base || roomy(x,y-above,title)) name(x,y-above,title,color,!base);
    }
    if (chosen && !placement) {
      if (selected.length === 1 && ready(a)) {
        ctx.setLineDash([4, 5]);
        if (a.spec.zone && !a.side) zoneOutline(a,a.spec.zone,a.side,a.kind === 'hq');
        if (a.spec.repairRange && a.spec.repairRange !== a.spec.zone) ring(a.x, a.z, a.spec.repairRange, '#70ff77', '#4ff37313', 1.7);
        ctx.setLineDash([]);
      }
      if (selected.length === 1 && a.spec.range && a.kind !== 'super') {
        ctx.setLineDash([5, 6]);
        // What a command post reaches is its shield, not a target.
        const main = rangeOf(a);
        ring(a.x, a.z, main, a.spec.gun ? '#ffc155ee' : '#58c8ffee', a.spec.gun ? '' : '#58c8ff0f', 1);
        for (const [reach,tint] of others(a.spec,main)) ring(a.x,a.z,reach,tint,'',1);
        const blind = Math.max(a.spec.dead,...a.spec.arms.map(w => w.dead));
        if (blind) ring(a.x,a.z,blind,'#ff7a5caa','',1);
        ctx.setLineDash([]);
      }
      if (!a.side && a.rally) flag(ctx,v.screenX(a.rally.x),v.screenY(a.rally.z,rise(a.rally.x,a.rally.z)),k,b.time,b.time-cmd.rallied,ally);
    }
    // Nobody is told how far the works of the other side have got, or when they
    // are done. All there is to see of them is the scaffold on the building.
    if (base && !a.side) applaud(ctx,x,() => seatOf(b,v,a),a,b.time);
    if (framed) continue;
    const orders = a.side || base ? [] : ordersOf(b,a);
    if (orders.length) {
      // No larger than it takes to tell them apart, and a little less over a man.
      ctx.globalAlpha = chosen ? 1 : .9;
      signs(ctx,x,y-(chosen ? 18 : 9),clamp(k*.9,10.5,14)*(a.spec.group ? 1 : .9),orders);
      ctx.globalAlpha = 1;
    }
    if (!a.side && a.spec.group===4) bar(x,y+6,32,a.energy/JET_ENERGY,'#53dbff');
    if (a.hidden && !a.side) bar(x,y+5,14,1,seenBy(a,1) ? '#ffb132' : '#9dea8b');
    const shown = !base || chosen || wanted ? 1 : alarm(a,b.time);
    if (a.repairing && !shown) {
      // No bar to go with it, so a small green cross says that it is mended.
      ctx.fillStyle = '#73ffaf';
      ctx.globalAlpha = .6+.4*Math.sin(b.time*4);
      ctx.fillRect(x-4,y,8,2.4);
      ctx.fillRect(x-1.2,y-2.8,2.4,8);
      ctx.globalAlpha = 1;
    } else if (a.slow>b.time || a.stun>b.time || a.repairing) {
      ctx.fillStyle = a.repairing ? '#73ffaf' : a.stun>b.time ? '#ff7a4a' : '#8cf6ff';
      ctx.fillRect(x-9,y+5,18,2.5);
    }
    if (chosen || a.side || base || a.hp < a.spec.hp) {
      const width = base ? 53 : clamp(k * a.radius * 1.62, 18, 32);
      if (shown) {
        ctx.globalAlpha = shown;
        bar(x, y, width, a.hp / a.spec.hp, a.hp / a.spec.hp < .23 ? '#ff983e' : color);
        ctx.globalAlpha = 1;
      }
      // One that waits for electricity shows only that.
      if (a.build > 0) { if (!a.side && !(a.dark && a.build >= a.buildTime)) badge(ctx,x,seatOf(b,v,a),a,1-a.build/a.buildTime,a.build,b.time,hurry); }
      else {
        // A barrel on its way up, a launcher opening, a sapper at work.
        if (chosen && a.digging) bar(x,y+5,width,a.digging/CHARGES[a.kind]!.seconds,amber);
        else if (chosen && a.spec.brace > 1 && a.posture > 0 && a.posture < 1) bar(x,y+5,width,a.posture,amber);
        // The launcher of a truck on its way up or down, and the next load for it: a bar, never words.
        else if (a.spec.launcher && !a.side && (a.siege ? a.posture < 1 : chosen && (a.posture || a.cooldown))) {
          bar(x,y+5,width,a.siege || a.posture > 0 ? a.posture : 1-a.cooldown/a.spec.cycle,amber);
        }
        const job = a.side ? null : progressOf(a);
        if (job != null) badge(ctx,x,seatOf(b,v,a),a,job,a.upgrading,b.time,hurry);
        else if (a.kind === 'super' && !a.side && !a.cast) {
          if (a.cooldown) bar(x,y-6,width,1-a.cooldown/a.spec.cycle,amber);
          label(x,y-(a.cooldown ? 12 : 6),a.cooldown ? 'Nạp · ' + Math.ceil(a.cooldown) + 's' : a.armed ? 'Sẵn sàng' : 'Chưa nạp',a.armed ? amber : '#aeb9c0');
        }
        if (a.queue.length && !a.side) {
          const q = a.queue;
          const size = Math.round(clamp(k * .96, 16, 24));
          const kinds = [...new Set(q)], span = size + 19;
          const left = x - span * kinds.length / 2;
          const top = y - size - 12;
          ctx.fillStyle = '#0a1822ee';
          ctx.fillRect(left - 2, top - 2, span * kinds.length + 4, size + 5);
          ctx.font = '900 9.35px Nunito, sans-serif';
          ctx.textAlign = 'center';
          kinds.forEach((kind, index) => {
            const start = left + index * span;
            drawPortrait(ctx, kind, a.faction, start, top, size);
            ctx.fillStyle = index === 0 ? gold : white;
            ctx.fillText('×' + q.filter(k => k === kind).length, start + size + 9, top + size / 2 + 4);
          });
          if (!a.upgrading) bar(x, y - 7, width, a.production / SPECS[q[0]].seconds, gold);
        }
      }
    }
  }
  if (!placement) for (const a of b.actors) if (a.dark && !a.side && a !== cmd.base && v.inView(a.x,a.z))
    outage(ctx,v.screenX(a.x),v.screenY(a.z,elevation(a)+a.spec.height*.5),clamp(a.radius*k*.4,11,17),b.time);
  if (cmd.mode === 'skill' && cmd.aimPoint && cmd.caster) {
    const p = cmd.aimPoint;
    if (cmd.caster.kind !== 'super' && (selected.length!==1 || selected[0]!==cmd.caster)) ring(cmd.caster.x,cmd.caster.z,cmd.caster.spec.range,amber);
    if (cmd.strike) { if (cmd.caster.kind === 'super') ring(p.x,p.z,cmd.strike.radius*SPREAD,amber+'55','',1); }
    else {
      ring(p.x,p.z,skillRadius(cmd.caster),amber,'#ffa43331',2.5);
      ring(p.x,p.z,.35,white);
    }
  }
  // Ballistic missiles. The player knows when his own arrive, and learns of one
  // of the enemy in the last seconds. The first of a pair speaks for both.
  const told: Point[] = [];
  for (const f of b.flights) {
    const p = { x:f.tx, z:f.tz }, t = Math.max(0,f.end-b.time);
    if (f.side && (t > FOREWARNING || !b.explored(p)) || told.some(q => Math.abs(q.x-p.x)+Math.abs(q.z-p.z) < 1)) continue;
    told.push(p);
    if (v.inView(p.x,p.z)) countdown(ctx,v,p,f.splash,f.side ? '#ff7a68' : amber,t);
    else if (f.side) objective(ctx,v,{ ...p, radius:f.splash },b.time,{ text:Math.ceil(t)+'s', color:'#ff4a33', waiting:true });
  }
  for (const a of b.actors) if (a.cast && (!a.side || visible(a) || a.kind === 'super')) {
    const p = a.cast, t = Math.max(0,p.end - b.time);
    if (a.kind === 'super') {
      if (a.side && !b.explored(p)) continue;
      // How far the shock wave will reach.
      ring(p.x,p.z,p.radius*SPREAD,a.side ? '#ff5a4555' : amber+'55','',1);
      if (v.inView(p.x,p.z)) countdown(ctx,v,p,p.radius,a.side ? '#ff7a68' : amber,t);
      // Far from what the camera shows, but nothing to miss.
      else if (a.side) objective(ctx,v,{ ...p },b.time,{ text:t.toFixed(0)+'s', color:'#ff4a33', waiting:true });
      continue;
    }
    if (!v.inView(p.x,p.z) || !b.explored(p)) continue;
    const color = a.side ? '#ff7457' : '#ffe795';
    ring(p.x,p.z,p.radius,color,'#fd421025',2);
    ring(p.x,p.z,p.radius * t / (STRIKE_WARNING),color);
    label(v.screenX(p.x),v.screenY(p.z),'⚠ ' + t.toFixed(1) + 's',color);
  }
  if (b.globalRally && !cmd.base && !placement) {
    const p = b.globalRally;
    flag(ctx,v.screenX(p.x),v.screenY(p.z,rise(p.x,p.z)),k,b.time,b.time-cmd.rallied,ally);
  }
  if (!placement && b.winner == null) for (const t of targetsOf(b)) {
    if (!t.done) { if (!t.foe || v.inView(t.x,t.z)) objective(ctx,v,t,b.time,b.drops ? dropState(b) : undefined); }
    else if (t.own && v.inView(t.x,t.z)) ring(t.x,t.z,t.radius,'#7df0b4a0','',1.2);
  }
  // Every target somebody has orders to destroy first.
  const wanted = new Set<Actor>();
  for (const a of b.actors) {
    const goal = a.side ? null : a.order?.focus ?? (a.order?.quarry?.spec.size ? a.order.quarry : null);
    if (goal?.side) wanted.add(goal);
  }
  for (const a of wanted) {
    if (a.hp <= 0 || !v.inView(a.x,a.z) || !seenBy(a,0) && !b.recon.buildings.has(a.id)) continue;
    const named = selected.some(u => !u.side && u.order?.focus === a);
    const top = v.screenY(a.z-a.radius*a.spec.trim*.59,elevation(a)+a.spec.height)-(named ? 23 : 14);
    sight(ctx,v.screenX(a.x),top-clamp(k*.72,9.5,15),k,b.time-(cmd.called.get(a) ?? -9),b.time);
  }
  if (marker) {
    const x = v.screenX(marker.x), y = v.screenY(marker.z,rise(marker.x,marker.z)), t = b.time-marker.at;
    if (marker.attack) swords(ctx,x,y,k,t); else arrow(ctx,x,y,k,t,'#37e0a4');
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
      const blocked = b.grid.cellError(0, x + (i+.5)*CELL, z + (j+.5)*CELL, kind);
      cell(x + i*CELL, z + j*CELL, blocked ? '#ff402965' : '#06bc9939', blocked ? '#ff9b81' : '#7afadc');
    }
    ctx.strokeStyle = invalid ? '#ff9278' : white;
    ctx.lineWidth = 2;
    ctx.strokeRect(v.screenX(x), v.screenY(z), size * CELL * k, size * CELL * k * SIN);
    if (spec.range && kind !== 'super') ring(point.x, point.z, spec.range, amber, '', 1);
    for (const [reach,tint] of others(spec,spec.range)) ring(point.x, point.z, reach, tint, '', 1);
    if (spec.zone) zoneOutline(point,spec.zone,0);
    if (spec.repairRange && !spec.zone) ring(point.x, point.z, spec.repairRange, '#70ff77', '', 1.6);
  }
}

// How far the further weapons reach, where that is not as far as the main one:
// blue for those against aircraft, violet for torpedoes, red for the rest.
const others = (spec: Profile, main: number) => spec.arms.filter(w => Math.abs(w.range-main) > .8)
  .map(w => [w.range,w.gun === 'torpedo' ? '#8fb6ffee' : w.hits[4] && !w.hits[1] ? '#75e3ffee' : '#ff8f6bee'] as const);

// The seconds until a superweapon hits, right below the cross in the middle.
function countdown(ctx: CanvasRenderingContext2D, v: View, p: Point, radius: number, color: string, left: number) {
  const x = v.screenX(p.x), y = v.screenY(p.z)+radius*v.scale*LOCK*SIN+9;
  ctx.save();
  ctx.font = '800 12.75px Nunito, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#0b1116b0';
  ctx.strokeText(left.toFixed(1),x,y);
  ctx.fillStyle = left < 3 && left*4%1 > .5 ? '#fff' : color;
  ctx.fillText(left.toFixed(1),x,y);
  ctx.restore();
}

// What the arrow at the edge says about a crate, and who is taking it.
function dropState(b: Battle) {
  const s = b.drops!.state, wait = s.at-b.time;
  return { text: wait > 0 ? Math.ceil(wait)+'s' : s.contested ? '!' : s.contender == null ? '' : Math.ceil(CAPTURE_TIME-s.seconds)+'s',
    color: s.contender == null ? amber : palette[b.factions[0]][s.contender], waiting: wait > 0 };
}

// A bobbing arrow over a place to go. Off screen it slides to the edge.
function objective(ctx: CanvasRenderingContext2D, v: View, t: { x: number; z: number; radius: number; foe?: boolean }, time: number, drop?: ReturnType<typeof dropState>) {
  const x = v.screenX(t.x), y = v.screenY(t.z), w = v.width, h = v.height;
  // Upright the controls line the top and the bottom instead of the sides.
  const [side,top,bottom] = v.upright ? [24,182,86] : [84,72,72], middle = (top+h-bottom)/2;
  // Nothing on the rim of the screen points at what had to be scouted.
  const inside = t.foe || (v.upright ? x > side && x < w-side && y > top && y < h-bottom : x > 40 && x < w-40 && y > 60 && y < h-50);
  // A crate has a ring of its own on the ground.
  if (inside && drop && !drop.waiting) return;
  ctx.save();
  if (inside && drop) ctx.translate(x,y-18-Math.abs(Math.sin(time*2.6))*7);
  else if (inside) {
    ctx.setLineDash([9,7]);
    ctx.lineDashOffset = -time*14;
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#ffd06ed0';
    ctx.beginPath();
    ctx.ellipse(x,y,t.radius*v.scale,t.radius*v.scale*SIN,0,0,Math.PI*2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.translate(x,y-34-Math.abs(Math.sin(time*2.6))*7);
  } else {
    const dx = x-w/2, dy = y-middle, k = Math.min((w/2-side)/Math.max(1,Math.abs(dx)),(middle-top)/Math.max(1,Math.abs(dy)));
    ctx.translate(w/2+dx*k,middle+dy*k);
    if (drop?.text) {
      // Towards the middle of the screen from the arrow.
      const far = Math.hypot(dx,dy) || 1;
      ctx.font = '900 11.05px Nunito, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#0c1319e0';
      ctx.strokeText(drop.text,-dx/far*25,-dy/far*21+4);
      ctx.fillStyle = drop.color;
      ctx.fillText(drop.text,-dx/far*25,-dy/far*21+4);
    }
    ctx.rotate(Math.atan2(dy,dx)-Math.PI/2);
  }
  ctx.beginPath();
  ctx.moveTo(-11,-9);
  ctx.lineTo(0,-4);
  ctx.lineTo(11,-9);
  ctx.lineTo(0,12);
  ctx.closePath();
  ctx.fillStyle = drop?.color ?? amber;
  ctx.strokeStyle = '#3a2508';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fill();
  ctx.restore();
}

// The coast from the shore map, one sample per world unit, with a pale line
// of surf and deeper blue away from the land.
const seas = new WeakMap<Field, HTMLCanvasElement>();
function paintSea(ctx: CanvasRenderingContext2D, field: Field, water: string) {
  const known = seas.get(field);
  if (known) { ctx.drawImage(known,-SEA_X,-SEA_Z,SEA_W,SEA_H); return; }
  const sheet = paintCanvas(SEA_W,SEA_H), image = sheet.createImageData(SEA_W,SEA_H), n = parseInt(water.slice(1),16);
  const base = [n>>16,n>>8&255,n&255];
  field.sea!.forEach((d,i) => {
    if (d > .7) return;
    const surf = Math.max(0,1-Math.abs(d+.4)/1.2), deep = Math.min(1,-d/26);
    base.forEach((c,k) => { image.data[i*4+k] = (c*1.12-c*.38*deep)*(1-surf*.6)+205*surf*.6; });
    image.data[i*4+3] = 255*Math.min(1,.7-d);
  });
  sheet.putImageData(image,0,0);
  seas.set(field,sheet.canvas);
  ctx.drawImage(sheet.canvas,-SEA_X,-SEA_Z,SEA_W,SEA_H);
}

// The terrain only changes when something is destroyed. Cache the curved
// forest footprints so animating fog doesn't redraw hundreds of paths on each
// radar update.
// What grows where, a darker or lighter shade of the ground: rice green, ripe and
// young in water, maize, tea, stubble and gardens.
const FIELDS = [[74,96,40],[150,128,56],[78,110,92],[92,104,44],[58,78,38],[128,112,66],[84,92,46]];
const acres = new WeakMap<Field, HTMLCanvasElement>();
function paintFields(field: Field, soil: Soil) {
  let sheet = acres.get(field);
  if (sheet) return sheet;
  const ctx = paintCanvas(2*X,2*Z), image = ctx.createImageData(2*X,2*Z), {data} = image;
  for (let i=0;i<soil.gap.length;i++) {
    const wet = soil.ditch[i] < .9, colour = wet ? [48,92,92] : FIELDS[soil.tracts[soil.tract[i] >> 1]?.crop ?? 0];
    if (wet || soil.gap[i] > 0) { [data[i*4],data[i*4+1],data[i*4+2]] = colour; data[i*4+3] = 255; }
  }
  ctx.putImageData(image,0,0);
  acres.set(field,sheet = ctx.canvas);
  return sheet;
}
const charts = new WeakMap<Landscape,{ sheet: HTMLCanvasElement; version: number; since: number }>();
// Without its tracks and ramps where a player only wants to see the country,
// not how to cross it.
export function radarTerrain(land: Landscape, tracks = true) {
  const cached = charts.get(land), {version} = land;
  if (cached) {
    if (cached.version === version) { cached.since = 0; return cached.sheet; }
    // Not in the middle of a blast. A moment later nobody minds.
    const now = performance.now();
    cached.since ||= now;
    if (now-cached.since < 700) return cached.sheet;
  }
  const ctx = paintCanvas(X*4,Z*4);
  ctx.setTransform(2,0,0,2,X*2,Z*2);
  const {field} = land, {radar} = LOOKS[field.biome];
  ctx.fillStyle = radar.ground;
  ctx.fillRect(-X, -Z, 2 * X, 2 * Z);
  if (field.soil) ctx.drawImage(paintFields(field,field.soil),-X,-Z,2*X,2*Z);
  ctx.strokeStyle = radar.hill;
  ctx.lineWidth = 9;
  for (const way of field.dykes) { ctx.beginPath(); for (const p of way) ctx.lineTo(p.x,p.z); ctx.stroke(); }
  ctx.strokeStyle = radar.road;
  ctx.lineWidth = 2;
  if (tracks) for (const {points} of field.roads) {
    ctx.beginPath();
    for (const p of points) ctx.lineTo(p.x, p.z);
    ctx.stroke();
  }
  ctx.fillStyle = radar.water;
  if (field.sea) paintSea(ctx,field,radar.water);
  if (field.crossings.length) for (let z=-Z;z<Z;z++) { const width = field.shore(z); ctx.fillRect(field.course(z)-width,z,2*width,1.2); }
  for (const p of field.ponds) { ctx.beginPath(); ctx.ellipse(p.x,p.z,p.wide,p.deep,0,0,6.29); ctx.fill(); }
  ctx.fillStyle = '#c3ae8c';
  for (const c of field.crossings) ctx.fillRect(c.x-6,c.z-(c.wide ? 4 : 2.4),12,c.wide ? 8 : 4.8);
  const disc = (p: Point, r: number) => {
    ctx.beginPath();
    ctx.arc(p.x,p.z,r,0,6.29);
    ctx.fill();
  };
  // Nothing but mountains is left inside the crater of a superweapon.
  ctx.save();
  for (const b of land.blasts) {
    ctx.beginPath();
    ctx.rect(-X,-Z,2*X,2*Z);
    ctx.arc(b.x,b.z,b.radius,0,6.29);
    ctx.clip('evenodd');
  }
  ctx.fillStyle = radar.hill;
  for (const r of land.ridges) if (r.rank === 'hill') disc(r,r.radius);
  ctx.fillStyle = radar.wood;
  for (const grove of land.groves) for (const p of grove.patches) disc(p,p.radius);
  // Hills with a way up are paler, with their ramps showing.
  for (const m of field.mounds) {
    ctx.fillStyle = radar.hill;
    disc(m,m.radius+1.6);
    ctx.fillStyle = radar.road;
    disc(m,m.radius-.6);
    ctx.strokeStyle = radar.road;
    ctx.lineWidth = 3.4;
    if (tracks) for (const turn of m.ramps) {
      ctx.beginPath();
      ctx.moveTo(m.x,m.z);
      ctx.lineTo(m.x+Math.sin(turn)*(m.radius+5),m.z+Math.cos(turn)*(m.radius+5));
      ctx.stroke();
    }
  }
  ctx.restore();
  ctx.fillStyle = radar.hill;
  for (const r of land.ridges) if (r.rank !== 'hill') disc(r,r.radius);
  ctx.fillStyle = '#b9ab96';
  for (const w of land.walls) disc(w,w.radius);
  ctx.fillStyle = radar.wood;
  for (const t of land.trees) disc(t,1);
  charts.set(land,{ sheet:ctx.canvas, version, since:0 });
  return ctx.canvas;
}

// The map is wider than it is deep and the panel is square, so the ground is
// squeezed sideways. Marks keep their shape and a size that can be read.
export function minimap(ctx: CanvasRenderingContext2D, cmd: Commander, fog: FogFade) {
  const { b, view: v } = cmd;
  const colors = palette[b.factions[0]], {width,height} = ctx.canvas;
  const sx = width/(X*2), sz = height/(Z*2), u = width/120;
  const ground = () => ctx.setTransform(sx,0,0,sz,width/2,height/2);
  const at = (p: Point) => ctx.setTransform(u,0,0,u,width/2+p.x*sx,height/2+p.z*sz);
  const dot = (p: Point, size: number) => { at(p); ctx.fillRect(-size/2,-size/2,size,size); };
  const ring = (p: Point, r: number, line: number, color: string) => {
    at(p);
    ctx.strokeStyle = color;
    ctx.lineWidth = line;
    ctx.beginPath();
    ctx.arc(0,0,r,0,Math.PI*2);
    ctx.stroke();
  };
  ground();
  ctx.drawImage(radarTerrain(b.land),-X,-Z,X*2,Z*2);
  ctx.drawImage(fog.radar(),-X,-Z,X*2,Z*2);
  ctx.fillStyle = '#8493a5';
  for (const {actor:a} of b.recon.buildings.values()) if (!b.lit(a)) dot(a,2.8);
  if (cmd.placement) {
    ground();
    paintSites(ctx,cmd,-X,-Z,X,Z,true);
    const {point,spec} = cmd.placement;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(point.x-spec.radius,point.z-spec.radius,spec.radius*2,spec.radius*2);
  }
  if (b.task && b.winner == null) {
    ctx.setTransform(1,0,0,1,width/2,height/2);
    for (const t of b.task.trails) trail(ctx,t,p => [p.x*sx,p.z*sz],b.time,u,26,1.45);
  }
  for (const a of b.actors) {
    const clear = showing(b,a);
    if (!clear) continue;
    const home = a.kind === 'hq' && !a.side;
    ctx.fillStyle = cmd.selected.includes(a) ? '#fff' : colors[a.side];
    ctx.globalAlpha = clear;
    dot(a,home ? 4 : a.spec.speed ? 1.9 : 2.8);
    ctx.globalAlpha = 1;
    if (home) {
      ctx.strokeStyle = '#fffa';
      ctx.lineWidth = .6;
      ctx.strokeRect(-2.6,-2.6,5.2,5.2);
    }
  }
  for (const r of b.relays) {
    // Nobody tells where they are. They appear once scouted.
    if (!b.explored(r)) continue;
    at(r);
    ctx.fillStyle = r.owner != null && (r.owner === 0 || b.lit(r)) ? colors[r.owner] : '#f3e2b0';
    ctx.beginPath();
    ctx.moveTo(0,-3.1); ctx.lineTo(3.1,0); ctx.lineTo(0,3.1); ctx.lineTo(-3.1,0);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = .8;
    ctx.strokeStyle = '#141b20';
    ctx.stroke();
  }
  if (b.drops?.spot && !b.secured && b.winner == null) {
    // Known to everybody, fog or not. The arc runs out until it lands.
    const s = b.drops.state, left = clamp((s.at-b.time)/WARNING,0,1), color = s.contender == null ? amber : colors[s.contender];
    const beat = .5+.5*Math.sin(b.time*(left ? 5 : 8));
    at(s);
    ctx.fillStyle = color+'38';
    ctx.beginPath();
    ctx.arc(0,0,6.4,0,Math.PI*2);
    ctx.fill();
    ctx.strokeStyle = left ? '#ffffff' : color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0,0,left ? 6.4 : 5.6+beat*1.6,-Math.PI/2,-Math.PI/2+Math.PI*2*(left || 1));
    ctx.stroke();
    const r = left ? 1.9+beat*.5 : 2.6;
    ctx.lineWidth = 1.7;
    ctx.fillStyle = ctx.strokeStyle = color;
    if (left) {
      ctx.beginPath();
      ctx.moveTo(-r,-r); ctx.lineTo(r,r); ctx.moveTo(r,-r); ctx.lineTo(-r,r);
      ctx.stroke();
    } else {
      ctx.fillRect(-r,-r,r*2,r*2);
      ctx.fillStyle = '#2b1c0bd0';
      ctx.fillRect(-r,-.45,r*2,.9);
      ctx.fillRect(-.45,-r,.9,r*2);
    }
  } else for (const t of targetsOf(b)) if (t.own) ring(t,3.6,1,'#7df0b4');
  else if (!t.done) ring(t,(b.secured ? 3 : 4.6)+Math.sin(b.time*4)*(b.secured ? .4 : .9),1.1,amber);
  if (b.globalRally) { ctx.fillStyle = amber; dot(b.globalRally,2.2); }
  const target = (p: Point & { radius: number }, foe: boolean, left: number) => {
    // The same cross hairs, small.
    const color = foe ? '#ff2a1c' : amber, r = Math.max(4,p.radius*sz/u);
    at(p);
    ctx.fillStyle = color+(b.time*3%1 < .5 ? '70' : '2c');
    ctx.beginPath();
    ctx.arc(0,0,r,0,Math.PI*2);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = .9;
    ctx.stroke();
    ctx.beginPath();
    for (const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]]) { ctx.moveTo(i*r*.45,j*r*.45); ctx.lineTo(i*(r+4),j*(r+4)); }
    ctx.stroke();
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.arc(0,0,r+2.2,-Math.PI/2,-Math.PI/2+Math.PI*2*left);
    ctx.stroke();
  };
  for (const a of b.actors) if (a.kind === 'super' && a.cast && (!a.side || b.explored(a.cast))) target(a.cast,!!a.side,clamp((a.cast.end-b.time)/STRIKE_WARNING,0,1));
  for (const f of b.flights) if (!f.side || f.end-b.time <= FOREWARNING && b.explored({ x:f.tx, z:f.tz }))
    target({ x:f.tx, z:f.tz, radius:f.splash },!!f.side,clamp((f.end-b.time)/(f.side ? FOREWARNING : f.end-f.start),0,1));
  // A missile on its way, with the path it has left behind.
  const missile = (from: Point, to: Point, p: Point, foe: boolean, traced: boolean, size: number) => {
    const color = foe ? '#ff2a1c' : '#fff2c4';
    ctx.setTransform(1,0,0,1,width/2,height/2);
    ctx.strokeStyle = color+'90';
    ctx.lineWidth = u*1.1;
    ctx.beginPath();
    if (traced) ctx.moveTo(from.x*sx,from.z*sz);
    ctx.lineTo(p.x*sx,p.z*sz);
    ctx.stroke();
    at(p);
    ctx.rotate(Math.atan2((to.z-from.z)*sz,(to.x-from.x)*sx));
    ctx.scale(size,size);
    ctx.fillStyle = color;
    ctx.strokeStyle = '#1a0d08';
    ctx.lineWidth = .8;
    ctx.beginPath();
    ctx.moveTo(6,0); ctx.lineTo(-3.6,-3.4); ctx.lineTo(-1.8,0); ctx.lineTo(-3.6,3.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };
  for (const a of b.actors) if (a.spec.gun === 'nuke' && a.cast) {
    const p = poseOf(a,a.cast,b.time);
    if (p.way && (!a.side || b.explored(p))) missile(a,a.cast,p,!!a.side,!a.side || b.explored(a),1);
  }
  // One of the enemy only when it can be seen.
  for (const f of b.flights) {
    const p = poised(f,b.time,1,RIDE);
    if (!unseen(f)) missile(f,{ x:f.tx, z:f.tz },p,!!f.side,!f.side,.75);
  }
  // Always red, whatever colour the enemy wears on this map.
  for (const p of cmd.sightings.list) {
    const age = b.time-p.at, wave = age/.9%1, fade = Math.min(1,(FLASH-age)*2);
    if (age < 0 || fade <= 0) continue;
    ctx.globalAlpha = fade*(1-wave);
    ring(p,2.4+wave*8.5,1.7,'#ff2a1c');
    ctx.globalAlpha = fade*(age*2.8%1 < .62 ? 1 : .22);
    ctx.fillStyle = '#ff1d10';
    ctx.beginPath();
    ctx.arc(0,0,3,0,Math.PI*2);
    ctx.fill();
    ctx.lineWidth = .9;
    ctx.strokeStyle = '#fff';
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.setTransform(1,0,0,1,width/2,height/2);
  const w = v.width/v.scale*sx, h = v.height/(v.scale*SIN)*sz;
  ctx.strokeStyle = white;
  ctx.lineWidth = u*.85;
  ctx.strokeRect(v.x*sx-w/2,v.z*sz-h/2,w,h);
}
