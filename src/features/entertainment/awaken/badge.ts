import { brief, clamp } from './arsenal';
import type { Actor } from './battle';

// The tag on a building that goes up or is rebuilt: a dial that fills round a
// moving sign and how long that still takes. It lies on the building itself and
// is as small as can be read. The rest stands at the edge of the screen.
export const TAG = { w:58, h:19 };
const TONES = { kc: ['#ffb02e','#ffe9a8','#5a2d08'], ld: ['#45c6ff','#d5f6ff','#0b3557'] } as const;
const FONT = 'Nunito, sans-serif', FULL = Math.PI*2, TOP = -Math.PI/2;

function chevron(ctx: CanvasRenderingContext2D, x: number, y: number, w: number) {
  ctx.beginPath();
  ctx.moveTo(x-w,y+w*.62);
  ctx.lineTo(x,y-w*.38);
  ctx.lineTo(x+w,y+w*.62);
  ctx.stroke();
}

// The first minute, when everything at home goes twice as fast, has a look of
// its own: green instead of the army's colour, a spark that races round the
// dial and arrows that run ahead of the time.
export const HASTY = ['#5dff9a','#dcffe7','#04512a'] as const;
const channel = (c: string, i: number) => parseInt(c.slice(i,i+2),16);
export const blend = (a: string, b: string, t: number) => t <= 0 ? a : t >= 1 ? b :
  '#'+[1,3,5].map(i => Math.round(channel(a,i)*(1-t)+channel(b,i)*t).toString(16).padStart(2,'0')).join('');

// `y` is the lower edge of the tag. `fast` goes from 1 to 0 as that minute ends.
export function badge(ctx: CanvasRenderingContext2D, x: number, y: number, a: Actor, done: number, left: number, time: number, fast = 0) {
  const [tone,light,deep] = fast ? TONES[a.faction].map((c,i) => blend(c,HASTY[i],fast)) : TONES[a.faction];
  const raise = !a.build, r = 8.4, {h} = TAG, rest = brief(left), pace = fast ? 2 : 1, arrows = 13*fast;
  ctx.save();
  ctx.lineJoin = ctx.lineCap = 'round';
  ctx.textAlign = 'left';
  ctx.font = '900 11px '+FONT;
  const wide = ctx.measureText(rest).width, full = r*2+wide+14+arrows;
  const l = x-full/2, cy = y-h/2, cx = l+r+1;
  // The plate, darker towards the bottom, with a rim in the army's colour.
  ctx.beginPath();
  ctx.roundRect(l,cy-h/2,full,h,h/2);
  ctx.fillStyle = blend('#081016','#063019',fast)+'d9';
  ctx.fill();
  if (fast) {
    // A soft glow round the plate.
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = tone+Math.round(fast*(46+22*Math.sin(time*9+a.id))).toString(16).padStart(2,'0');
    ctx.stroke();
  }
  ctx.lineWidth = 1+.4*fast;
  ctx.strokeStyle = tone+(fast ? 'd9' : '8c');
  ctx.stroke();
  // Light runs across it now and then.
  const sweep = (time*.6*pace+a.id*.23)%(fast ? 1.15 : 1.6);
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
  const beat = (time*.9*pace+a.id*.37)%1;
  ctx.beginPath();
  ctx.arc(cx,cy,r+1+beat*4,0,FULL);
  ctx.lineWidth = 1.6*(1-beat);
  ctx.strokeStyle = tone+Math.round((1-beat)*130).toString(16).padStart(2,'0');
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx,cy,r+1.1,0,FULL);
  ctx.fillStyle = deep;
  ctx.fill();
  ctx.lineWidth = 2.6;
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
  ctx.arc(cx+Math.cos(end)*(r-.4),cy+Math.sin(end)*(r-.4),1.7,0,FULL);
  ctx.fill();
  if (fast) {
    // The racing spark, with a tail that thins out behind it.
    const head = TOP+(time*1.5+a.id*.13)%1*FULL;
    for (let i=0;i<5;i++) {
      ctx.globalAlpha = fast*(1-i/5)*.8;
      ctx.lineWidth = 2.4-i*.35;
      ctx.strokeStyle = i ? light : '#fff';
      ctx.beginPath();
      ctx.arc(cx,cy,r+1.6,head-(i+1)*.3,head-i*.3);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  if (raise) {
    // Arrows that keep climbing.
    ctx.lineWidth = 1.9;
    for (let i=0;i<2;i++) {
      const t = (time*.95*pace+i*.5+a.id*.1)%1;
      ctx.globalAlpha = Math.sin(t*Math.PI);
      ctx.strokeStyle = i ? light : '#fff';
      chevron(ctx,cx,cy+3.6-t*7.2,3.3);
    }
    ctx.globalAlpha = 1;
  } else {
    // Blocks that stack up and start again.
    const t = (time*.7*pace+a.id*.1)%1*4;
    for (const [i,[bx,by]] of [[-2.1,2.1],[2.1,2.1],[0,-1.6]].entries()) {
      const p = clamp((t-i*.8)*2,0,1);
      if (!p) continue;
      ctx.globalAlpha = p*(t > 3.6 ? (4-t)*2.5 : 1);
      ctx.fillStyle = i === 2 ? light : tone;
      ctx.fillRect(cx+bx-1.75,cy+by-1.5-(1-p)*3.4,3.5,3);
    }
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = blend('#ffffff',light,fast);
  ctx.fillText(rest,cx+r+5,cy+3.9);
  if (fast) {
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = tone;
    for (let i=0;i<2;i++) {
      const t = (time*2+i*.5)%1, ax = cx+r+8+wide+t*8;
      ctx.globalAlpha = fast*Math.sin(t*Math.PI);
      ctx.beginPath();
      ctx.moveTo(ax-1.6,cy-3.1);
      ctx.lineTo(ax+1.4,cy);
      ctx.lineTo(ax-1.6,cy+3.1);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

// A short burst over a building whose works have just ended. What it was a
// moment ago is all there is to know, so nothing has to be stored with it.
const known = new WeakMap<Actor, { busy: boolean; tier: number; at: number; text: string }>();
export function applaud(ctx: CanvasRenderingContext2D, x: number, seat: () => number, a: Actor, time: number) {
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
  ctx.translate(x,seat()-12-t*16);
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
  ctx.scale(pop*.78,pop*.78);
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
