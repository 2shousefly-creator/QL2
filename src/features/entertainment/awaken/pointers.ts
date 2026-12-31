// Marks the player's orders leave on the map: an arrow that drops onto the
// spot to march to, crossed swords where to fight, a sight over the head of
// the target that comes first and a flag where new troops gather.
type Ctx = CanvasRenderingContext2D;
const ARROW_TIME = 1.25;
const TAU = Math.PI*2;
const out = (t: number) => 1-(1-t)**3;

// Two hops, each one lower, and then it is gone.
export function arrow(ctx: Ctx, x: number, y: number, scale: number, t: number, color: string) {
  if (t < 0 || t >= ARROW_TIME) return;
  const h = Math.min(46,Math.max(28,scale*2.5)), w = h*.34;
  let lift: number, press = 0;
  if (t < .2) lift = (1-(t/.2)**2)*h*1.5;
  else {
    const p = (t-.2)/.42, hop = Math.floor(p), at = p-hop;
    lift = hop > 1 ? 0 : 4*at*(1-at)*h*(hop ? .2 : .48);
    press = hop > 1 ? 0 : Math.max(0,1-Math.min(at,1-at)*9)*.2;
  }
  const seen = Math.min(1,t/.1)*Math.min(1,(ARROW_TIME-t)/.28), near = 1-Math.min(1,lift/(h*1.5));
  ctx.save();
  ctx.globalAlpha = seen*(.18+.3*near);
  ctx.fillStyle = '#081012';
  ctx.beginPath();
  ctx.ellipse(x,y,w*(.95-.4*near),w*(.42-.17*near),0,0,TAU);
  ctx.fill();
  ctx.globalAlpha = seen;
  ctx.translate(x,y-1-lift);
  ctx.scale(1+press,1-press);
  const shape = () => {
    ctx.beginPath();
    ctx.moveTo(0,0);
    ctx.lineTo(-w,-h*.46);
    ctx.quadraticCurveTo(-w*.62,-h*.47,-w*.42,-h*.43);
    ctx.lineTo(-w*.36,-h*.97);
    ctx.quadraticCurveTo(0,-h*1.06,w*.36,-h*.97);
    ctx.lineTo(w*.42,-h*.43);
    ctx.quadraticCurveTo(w*.62,-h*.47,w,-h*.46);
    ctx.closePath();
  };
  const paint = ctx.createLinearGradient(-w,0,w,0);
  paint.addColorStop(0,'#fffef2');
  paint.addColorStop(.47,color);
  paint.addColorStop(.53,color);
  paint.addColorStop(1,'#12594a');
  shape();
  ctx.lineJoin = 'round';
  ctx.shadowColor = '#06120fcc';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = paint;
  ctx.fill();
  ctx.shadowColor = '#0000';
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#f4fff4';
  ctx.stroke();
  ctx.restore();
}

// The way of a round, on the ground: dashes that run along it and a stud at
// each place. A single place is a post, with the ground it covers around it.
export const ROUND = '#8ff0e0';
export function round(ctx: Ctx, ways: readonly (readonly (readonly [number,number])[])[], stops: readonly (readonly [number,number])[], time: number, alpha: number, reach?: readonly [number,number]) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineJoin = ctx.lineCap = 'round';
  const run = () => {
    ctx.beginPath();
    for (const way of ways) way.forEach(([x,y],i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
    if (reach && stops.length === 1) ctx.ellipse(stops[0][0],stops[0][1],reach[0],reach[1],0,0,TAU);
    ctx.stroke();
  };
  ctx.lineWidth = 4.4;
  ctx.strokeStyle = '#0b1a1c66';
  run();
  ctx.lineWidth = 2;
  ctx.strokeStyle = ROUND;
  ctx.setLineDash([9,7]);
  ctx.lineDashOffset = -time*13;
  run();
  ctx.setLineDash([]);
  for (const [x,y] of stops) {
    ctx.beginPath();
    ctx.ellipse(x,y,6.4,4.6,0,0,TAU);
    ctx.fillStyle = '#0b1a1cb0';
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(x,y,2.4,1.8,0,0,TAU);
    ctx.fillStyle = '#eafffb';
    ctx.fill();
  }
  ctx.restore();
}
// What is left of the moment in which the next place can still be touched.
export function hourhand(ctx: Ctx, x: number, y: number, part: number) {
  ctx.save();
  ctx.lineCap = 'round';
  for (const [width,color] of [[5,'#0b1a1c90'],[2.6,'#eafffb']] as const) {
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.arc(x,y,15,-Math.PI/2,-Math.PI/2+TAU*Math.max(0,part));
    ctx.stroke();
  }
  ctx.restore();
}
// The small sign over the head of whoever is on his rounds: two arrows that
// chase each other, or an eye for a guard.
const CHASE = new Path2D('M-6.2-1.2A6.4 6.4 0 0 1 5-4M6.2 1.2A6.4 6.4 0 0 1-5 4'), TIPS = new Path2D('M6.9-7.4V-1.9H1.4zM-6.9 7.4V1.9H-1.4z');
const LIDS = new Path2D('M-8 0Q0-8.6 8 0 0 8.6-8 0z'), IRIS = new Path2D('M2.5 0A2.5 2.5 0 1 1-2.5 0 2.5 2.5 0 1 1 2.5 0z');
export function errandMark(ctx: Ctx, x: number, y: number, size: number, guard: boolean) {
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(size/16,size/16);
  ctx.lineCap = ctx.lineJoin = 'round';
  const line = guard ? LIDS : CHASE, solid = guard ? IRIS : TIPS;
  ctx.strokeStyle = '#0a1719d0';
  ctx.lineWidth = 5.4;
  ctx.stroke(line);
  ctx.lineWidth = 3.2;
  ctx.stroke(solid);
  ctx.strokeStyle = ctx.fillStyle = ROUND;
  ctx.lineWidth = 2.2;
  ctx.stroke(line);
  ctx.fill(solid);
  ctx.restore();
}

// Two blades swing in from either side and clash over the spot to attack.
const SWORDS_TIME = 1.7, CLASH = .17;
export function swords(ctx: Ctx, x: number, y: number, scale: number, t: number) {
  if (t < 0 || t >= SWORDS_TIME) return;
  const h = Math.min(50,Math.max(31,scale*2.7)), since = t-CLASH;
  const seen = Math.min(1,t/.07)*Math.min(1,(SWORDS_TIME-t)/.32);
  // They spring apart a little after the blow and come to rest crossed.
  const open = since < 0 ? 1.15*(1-(t/CLASH)**2) : .17*Math.exp(-since*7)*Math.abs(Math.sin(since*15));
  const lift = h*.6+Math.sin(Math.max(0,since)*3.1)*1.3;
  ctx.save();
  ctx.globalAlpha = seen*.42;
  ctx.fillStyle = '#120606';
  ctx.beginPath();
  ctx.ellipse(x,y,h*.36,h*.13,0,0,TAU);
  ctx.fill();
  // The ground it is meant for.
  const ring = Math.min(1,t/.45);
  ctx.globalAlpha = seen*(.85-.5*ring);
  ctx.strokeStyle = '#ff5a36';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x,y,h*(.2+.62*out(ring)),h*(.08+.26*out(ring)),0,0,TAU);
  ctx.stroke();
  ctx.translate(x,y-lift);
  ctx.globalAlpha = seen;
  const glow = ctx.createRadialGradient(0,0,0,0,0,h*.72);
  glow.addColorStop(0,'#ff512cb0');
  glow.addColorStop(1,'#ff512c00');
  ctx.fillStyle = glow;
  ctx.fillRect(-h*.72,-h*.72,h*1.44,h*1.44);
  const w = h*.062;
  for (const side of [-1,1]) {
    ctx.save();
    ctx.translate(side*open*h*.42,-open*h*.2);
    ctx.rotate(side*(Math.PI/4+open*.75));
    ctx.shadowColor = '#160402d0';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 1.5;
    // The blade, one half of it in the light.
    const steel = ctx.createLinearGradient(-w,0,w,0);
    steel.addColorStop(0,'#ffffff');
    steel.addColorStop(.48,'#e3ebf0');
    steel.addColorStop(.52,'#93a2ad');
    steel.addColorStop(1,'#c5d0d8');
    ctx.fillStyle = steel;
    ctx.beginPath();
    ctx.moveTo(0,-h*.62);
    ctx.lineTo(w,-h*.5);
    ctx.lineTo(w*.86,h*.25);
    ctx.lineTo(-w*.86,h*.25);
    ctx.lineTo(-w,-h*.5);
    ctx.closePath();
    ctx.fill();
    // Guard, grip and pommel.
    ctx.fillStyle = '#ffb63c';
    ctx.beginPath(); ctx.roundRect(-h*.145,h*.235,h*.29,h*.06,h*.03); ctx.fill();
    ctx.shadowColor = '#0000';
    ctx.fillStyle = '#7c2a1c';
    ctx.fillRect(-w*.62,h*.29,w*1.24,h*.17);
    ctx.fillStyle = '#ffb63c';
    ctx.beginPath(); ctx.arc(0,h*.48,h*.048,0,TAU); ctx.fill();
    ctx.restore();
  }
  // Sparks where the edges meet.
  if (since > 0 && since < .32) {
    const p = since/.32;
    ctx.globalAlpha = seen*(1-p);
    ctx.strokeStyle = '#ffe9a8';
    ctx.lineCap = 'round';
    ctx.lineWidth = 2*(1-p)+.5;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = i*TAU/8+.3, from = h*(.06+.3*out(p)), to = from+h*.17*(1-p);
      ctx.moveTo(Math.cos(a)*from,Math.sin(a)*from);
      ctx.lineTo(Math.cos(a)*to,Math.sin(a)*to);
    }
    ctx.stroke();
  }
  ctx.restore();
}

// Closes in on the target when the order is given, then hovers over it for
// as long as somebody is under orders to destroy it.
export function sight(ctx: Ctx, x: number, y: number, scale: number, age: number, time: number) {
  const come = out(Math.min(1,Math.max(0,age)/.36)), r = Math.min(15,Math.max(9.5,scale*.72))*(1+(1-come)*2.1);
  const beat = .5+.5*Math.sin(time*5.2);
  ctx.save();
  ctx.translate(x,y-(come < 1 ? 0 : Math.sin(time*2.6)*1.6));
  ctx.globalAlpha = .25+.75*come;
  ctx.lineCap = 'round';
  const lines = (width: number, color: string) => {
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = i*Math.PI/2+(1-come)*2.4+Math.PI/4;
      ctx.moveTo(Math.cos(a-.58)*r,Math.sin(a-.58)*r);
      ctx.arc(0,0,r,a-.58,a+.58);
      const b = a+Math.PI/4, from = r*(1.32+.1*beat), to = r*.56;
      ctx.moveTo(Math.cos(b)*from,Math.sin(b)*from);
      ctx.lineTo(Math.cos(b)*to,Math.sin(b)*to);
    }
    ctx.stroke();
  };
  lines(4.2,'#1c0705a8');
  lines(2,'#ff4a30');
  lines(.7,'#ffd2c4');
  ctx.beginPath();
  ctx.arc(0,0,1.7+beat*.7,0,TAU);
  ctx.fillStyle = '#ffece4';
  ctx.fill();
  ctx.restore();
}

export function flag(ctx: Ctx, x: number, y: number, scale: number, time: number, age: number, color: string) {
  const h = Math.min(34,Math.max(20,scale*1.7)), w = h*.62, fall = 1-out(Math.min(1,Math.max(0,age)/.3));
  ctx.save();
  ctx.globalAlpha = 1-fall;
  ctx.fillStyle = '#08101266';
  ctx.beginPath();
  ctx.ellipse(x+h*.08,y,h*.2,h*.08,0,0,TAU);
  ctx.fill();
  ctx.translate(x,y-fall*h*1.4);
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#1a2320';
  ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(0,-h); ctx.stroke();
  ctx.strokeStyle = '#f2efe2';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  const wave = (s: number) => Math.sin(time*5-s*4.4)*h*.055*s;
  ctx.beginPath();
  ctx.moveTo(.8,-h);
  for (let s = 0; s <= 1.001; s += .125) ctx.lineTo(.8+w*s,-h+wave(s));
  for (let s = 1; s >= -.001; s -= .125) ctx.lineTo(.8+w*s,-h*.56+wave(s));
  ctx.closePath();
  const cloth = ctx.createLinearGradient(0,0,w,0);
  for (let s = 0; s <= 1; s += .25) cloth.addColorStop(s,Math.sin(time*5-s*4.4+1) > 0 ? color : '#ffffff');
  ctx.fillStyle = color;
  ctx.shadowColor = '#06120f99';
  ctx.shadowBlur = 4;
  ctx.fill();
  ctx.shadowColor = '#0000';
  ctx.globalAlpha *= .3;
  ctx.fillStyle = cloth;
  ctx.fill();
  ctx.restore();
}
