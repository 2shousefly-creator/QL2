import type { Kit } from './mesh';

const iron=0x485559, rust=0x904934, timber=0x705037, ochre=0xe5ad51, lamp=0xffefb5;

export function truss(m:Kit,z:number,width:number) {
  for (const sign of [-1,1]) {
    const edge=z+sign*(width>3 ? width+.11 : 3.53);
    m.box(iron,0,.57,edge,11.48,.146,.174);
    m.box(0x857867,0,1.16,edge,11.48,.116,.149);
    for (let j=0;j<8;j++) {
      const x=-5.6+j*1.4;
      m.rod(j%2?iron:rust,x,j%2?1.16:.55,edge,x+1.4,j%2 ? .55:1.16,edge,.091,5);
      m.tube(iron,x,.842,edge,.078,.77,6);
      m.tube(ochre,x,1.254,edge,.111,.082,6);
      m.box(0xb5a68a,x+.18,.16,edge-sign*.74,.58,.044,.091);
    }
    for (const s of [-1,1]) {
      const x=s*5.41;
      m.plate(iron,x,.931,edge,.612,1.68,.675,.79);
      m.box(ochre,x,1.641,edge,.549,.221,.662);
      m.tube(iron,x,2.043,edge,.085,.68,6);
      m.tube(lamp,x,2.396,edge,.135,.21,8,.122);
      m.rod(0x504336,x,1.74,edge,0,1.193,edge,.049);
      for (let j=0;j<3;j++) m.box(0xdec999,x-.34*s,.177,edge-sign*(1.117+j*.389),.33,.037,.119,.39*s*sign);
    }
  }
}

// Layered fronds bend twice, allowing a narrow crown with visible gaps
// rather than an opaque roof over troops moving through the grove.
export function palm(m:Kit,x:number,z:number,h:number,a:number) {
  const tx=x+.26*Math.sin(a), tz=z+.26*Math.cos(a);
  m.rod(timber,x,0,z,tx,h,tz,.144,7,.084);
  for (let j=0;j<4;j++)
    m.tube(0xb38b58,x+(tx-x)*j/4,.18+h*j/4,z+(tz-z)*j/4,.133-j*.009,.046,6);
  for (let j=0;j<8;j++) {
    const angle=a+j*2.4, dx=Math.sin(angle), dz=Math.cos(angle), lift=j%2 ? .27:.49;
    const length=.89+(j%3)*.171;
    m.rod(j%2?0x698231:0x496a34,tx,h,tz,tx+dx*.46,h+lift,tz+dz*.46,.069,4,.139);
    m.rod(j%2?0x95a341:0x668235,tx+dx*.46,h+lift,tz+dz*.46,tx+dx*length,h+lift-.516,tz+dz*length,.149,4,.017);
  }
  m.shell(0x78842c,tx,h+.094,tz,.468,.316,.465,0,0,6);
}

// Small abandoned pumping stations sit on rock outcrops already blocked
// by navigation. They do not introduce invisible path or placement costs.
export function hamlet(m:Kit,x:number,y:number,z:number,r:number) {
  for (let j=0;j<2;j++) {
    const u=x+(j ? .29:-.263)*r, v=z+(j ? .24:-.14)*r;
    const w=j?1.421:2.17, h=j?1.135:1.574;
    m.plate(j?0xb5764f:0xd2a477,u,y+.29,v,w,2*h-1+.64,1.678,.97);
    const top=y+h+.12;
    m.box(0x654638,u,top,v,w+.15,.146,1.84);
    for (const s of [-1,1]) {
      m.box(j?0xa35c3b:0x96866c,u+s*w*.246,top+.185,v,w*.58,.118,1.963,0,0,-s*.24);
      for (let k=-2;k<3;k++) m.box(j?0xba7450:0xad9a7f,u+s*w*.246,top+.258,v+k*.378,w*.58,.044,.067,0,0,-s*.24);
      m.box(0x3d3936,u+s*w*.314,top-.458,v+.834,.306,.378,.058);
      m.box(0xf5c877,u+s*w*.314,top-.421,v+.87,.206,.119,.029);
    }
    m.box(timber,u,top-.59,v+.846,.418,1.106,.081);
    m.box(0xcdb89b,u,top-.127,v+.992,.781,.094,.612,0,.13);
    m.tube(iron,u-w*.237,top+.411,v-.382,.11,.95,7);
    m.tube(rust,u-w*.237,top+.92,v-.382,.157,.122,7);
  }
  const u=x+r*.319,v=z-r*.31;
  for (const s of [-1,1]) for (const k of [-1,1])
    m.rod(iron,u+s*.54,y-.677,v+k*.54,u+s*.413,y+1.35,v+k*.413,.074);
  m.tube(iron,u,y+1.72,v,.682,1.17,12);
  m.tube(0xb78259,u,y+1.79,v,.693,.24,12);
  m.tube(rust,u,y+2.44,v,.78,.316,12,.102);
  m.rod(timber,x-r*.448,y-.507,z+r*.294,x-r*.448,y+2.64,z+r*.294,.067);
  m.rod(iron,x-r*.448,y+2.62,z+r*.294,x,y+2.146,z,.024);
  m.rod(iron,x,y+2.146,z,u,y+2.61,v,.024);
}

export function roadside(ctx:CanvasRenderingContext2D,len:number,width:number,rand:()=>number) {
  ctx.save();
  ctx.lineWidth=.086;
  ctx.setLineDash([1.41,2.42]);
  ctx.strokeStyle='#fbe3aa78';
  ctx.beginPath();
  ctx.moveTo(0,0); ctx.lineTo(len,0); ctx.stroke();
  ctx.setLineDash([]);
  for (const side of [-1,1]) {
    for (let j=0;j<len;j+=.61) {
      const z=side*(width*.683+rand()*.434);
      ctx.fillStyle=j%2<1?'#60463260':'#edc08f86';
      ctx.fillRect(j,z,.133+rand()*.673,.077+rand()*.155);
    }
    ctx.lineWidth=.054;
    ctx.strokeStyle='#43250f5c';
    for (let j=2;j<len;j+=3+rand()*5) {
      const z=side*(.64+rand()*1.41);
      ctx.beginPath();ctx.moveTo(j,z);
      ctx.lineTo(j+.27,z-.281);ctx.lineTo(j+.546,z-.196);ctx.lineTo(j+.692,z-.63);
      ctx.stroke();
    }
  }
  ctx.restore();
}
