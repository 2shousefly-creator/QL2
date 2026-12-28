import { clamp } from './arsenal';
import type { Actor } from './battle';

// The plate over a building that goes up or is rebuilt: a dial that fills
// round a moving sign, what it becomes and how long that still takes.
export const BADGE = 34;
const TONES = { kc: ['#ffb02e','#ffe9a8','#5a2d08'], ld: ['#45c6ff','#d5f6ff','#0b3557'] } as const;
const FONT = 'Nunito, sans-serif', FULL = Math.PI*2, TOP = -Math.PI/2;

const clock = (s: number) => { const n = Math.ceil(s); return Math.floor(n/60)+':'+String(n%60).padStart(2,'0'); };

function chevron(ctx: CanvasRenderingContext2D, x: number, y: number, w: number) {
  ctx.beginPath();
  ctx.moveTo(x-w,y+w*.62);
  ctx.lineTo(x,y-w*.38);
  ctx.lineTo(x+w,y+w*.62);
  ctx.stroke();
}

// `room` is how wide the building is on the screen. Small ones get the dial
// and the time alone.
export function badge(ctx: CanvasRenderingContext2D, x: number, y: number, a: Actor, done: number, left: number, time: number, room: number) {
  const [tone,light,deep] = TONES[a.faction], raise = !a.build, wide = room > 64, r = 12.5, h = 25;
  ctx.save();
  ctx.lineJoin = ctx.lineCap = 'round';
  ctx.textAlign = 'left';
  const first = raise ? 'CẤP '+a.tier : 'XÂY DỰNG', second = raise ? String(a.tier+1) : '', rest = clock(left);
  ctx.font = '900 10px '+FONT;
  const lead = wide ? ctx.measureText(first).width : 0, next = wide && second ? ctx.measureText(second).width+17 : 0;
  ctx.font = `900 ${wide ? 12.5 : 11.5}px ${FONT}`;
  const text = Math.max(lead+next,ctx.measureText(rest).width+(wide ? 31 : 0),wide ? 52 : 0), full = r*2+text+15;
  const l = x-full/2, cy = y-h/2-3, cx = l+r+1;
  // The plate, darker towards the bottom, with a rim in the army's colour.
  ctx.beginPath();
  ctx.roundRect(l,cy-h/2,full,h,h/2);
  ctx.fillStyle = '#081016d9';
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = tone+'8c';
  ctx.stroke();
  // Light runs across it now and then.
  const sweep = (time*.6+a.id*.23)%1.6;
  if (sweep < 1) {
    ctx.save();
    ctx.clip();
    const sx = l+sweep*(full+30)-15, g = ctx.createLinearGradient(sx-14,0,sx+14,0);
    g.addColorStop(0,light+'00'); g.addColorStop(.5,light+'3d'); g.addColorStop(1,light+'00');
    ctx.fillStyle = g;
    ctx.fillRect(sx-14,cy-h/2,28,h);
    ctx.restore();
  }
  // A ripple leaves the dial with every beat.
  const beat = (time*.9+a.id*.37)%1;
  ctx.beginPath();
  ctx.arc(cx,cy,r+1+beat*7,0,FULL);
  ctx.lineWidth = 2*(1-beat);
  ctx.strokeStyle = tone+Math.round((1-beat)*130).toString(16).padStart(2,'0');
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx,cy,r+1.6,0,FULL);
  ctx.fillStyle = deep;
  ctx.fill();
  ctx.lineWidth = 3.4;
  ctx.strokeStyle = '#ffffff24';
  ctx.beginPath();
  ctx.arc(cx,cy,r-.4,0,FULL);
  ctx.stroke();
  const end = TOP+FULL*clamp(done,.015,1);
  ctx.strokeStyle = tone;
  ctx.beginPath();
  ctx.arc(cx,cy,r-.4,TOP,end);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(cx+Math.cos(end)*(r-.4),cy+Math.sin(end)*(r-.4),2.3,0,FULL);
  ctx.fill();
  if (raise) {
    // Arrows that keep climbing.
    ctx.lineWidth = 2.5;
    for (let i=0;i<2;i++) {
      const t = (time*.95+i*.5+a.id*.1)%1;
      ctx.globalAlpha = Math.sin(t*Math.PI);
      ctx.strokeStyle = i ? light : '#fff';
      chevron(ctx,cx,cy+5.4-t*10.8,4.8);
    }
    ctx.globalAlpha = 1;
  } else {
    // Blocks that stack up and start again.
    const t = (time*.7+a.id*.1)%1*4;
    for (const [i,[bx,by]] of [[-3.1,3.2],[3.1,3.2],[0,-2.2]].entries()) {
      const p = clamp((t-i*.8)*2,0,1);
      if (!p) continue;
      ctx.globalAlpha = p*(t > 3.6 ? (4-t)*2.5 : 1);
      ctx.fillStyle = i === 2 ? light : tone;
      ctx.fillRect(cx+bx-2.6,cy+by-2.1-(1-p)*5,5.2,4.3);
    }
    ctx.globalAlpha = 1;
  }
  const tx = cx+r+7;
  if (!wide) {
    ctx.fillStyle = '#fff';
    ctx.fillText(rest,tx,cy+4.2);
    ctx.restore();
    return;
  }
  ctx.font = '900 10px '+FONT;
  ctx.fillStyle = '#c6d3da';
  ctx.fillText(first,tx,cy-2.2);
  if (second) {
    ctx.strokeStyle = tone;
    ctx.lineWidth = 1.8;
    for (let i=0;i<2;i++) {
      ctx.globalAlpha = .45+.55*Math.max(0,Math.sin(time*5-i*1.1));
      const ax = tx+lead+4.5+i*4;
      ctx.beginPath();
      ctx.moveTo(ax,cy-8.4); ctx.lineTo(ax+2.8,cy-5.8); ctx.lineTo(ax,cy-3.2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = light;
    ctx.fillText(second,tx+lead+15,cy-2.2);
  }
  ctx.font = '900 12.5px '+FONT;
  ctx.fillStyle = '#fff';
  ctx.fillText(rest,tx,cy+9.3);
  const w = ctx.measureText(rest).width;
  ctx.font = '800 9.5px '+FONT;
  ctx.fillStyle = tone;
  ctx.fillText(Math.floor(done*100)+'%',tx+w+5,cy+8.9);
  ctx.restore();
}

// A short burst over a building whose works have just ended. What it was a
// moment ago is all there is to know, so nothing has to be stored with it.
const known = new WeakMap<Actor, { busy: boolean; tier: number; at: number; text: string }>();
export function applaud(ctx: CanvasRenderingContext2D, x: number, y: number, a: Actor, time: number) {
  const busy = a.build > 0 || a.upgrading > 0;
  let was = known.get(a);
  if (!was) known.set(a,was = { busy, tier:a.tier, at:-9, text:'' });
  if (was.busy && !busy) { was.at = time; was.text = a.tier > was.tier ? 'CẤP '+a.tier : 'HOÀN THÀNH'; }
  was.busy = busy;
  was.tier = a.tier;
  const t = (time-was.at)/2;
  if (t < 0 || t >= 1) return;
  const [tone,light,deep] = TONES[a.faction], pop = t < .12 ? 1.35*(t/.12) : 1.35-.35*Math.min(1,(t-.12)/.1);
  ctx.save();
  ctx.translate(x,y-24-t*16);
  ctx.globalAlpha = Math.min(1,(1-t)*3.4);
  // Rays of light shoot out behind the text.
  const burst = Math.min(1,t/.3);
  ctx.strokeStyle = light;
  ctx.lineCap = 'round';
  ctx.lineWidth = 2.4*(1-burst);
  if (burst < 1) for (let i=0;i<12;i++) {
    const q = i*FULL/12+.2, from = 16+burst*26, to = from+13*(1-burst);
    ctx.beginPath();
    ctx.moveTo(Math.cos(q)*from*1.5,Math.sin(q)*from);
    ctx.lineTo(Math.cos(q)*to*1.5,Math.sin(q)*to);
    ctx.stroke();
  }
  ctx.scale(pop,pop);
  ctx.font = '900 14px '+FONT;
  ctx.textAlign = 'center';
  const w = ctx.measureText(was.text).width+38;
  const g = ctx.createLinearGradient(0,-13,0,13);
  g.addColorStop(0,light); g.addColorStop(1,tone);
  ctx.beginPath();
  ctx.roundRect(-w/2,-13,w,26,13);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#ffffffd0';
  ctx.stroke();
  ctx.fillStyle = deep;
  ctx.fillText(was.text,9,5);
  ctx.strokeStyle = deep;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  chevron(ctx,-w/2+16,-3.4,5);
  chevron(ctx,-w/2+16,2.6,5);
  ctx.restore();
}
