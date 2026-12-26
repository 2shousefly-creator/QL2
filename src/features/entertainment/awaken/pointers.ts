// Marks the player's orders leave on the map: an arrow that drops onto the
// spot to march to, a sight over the head of the target that comes first and
// a flag where new troops gather.
type Ctx = CanvasRenderingContext2D;
export const ARROW_TIME = 1.25;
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
