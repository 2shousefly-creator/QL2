import { seed, type Kit } from './mesh';
import type { Grove } from './landscape';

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

// Split trunks with spreading acacia crowns leave gaps between branches.
// The thin outer leaves catch the sun above a much darker lower canopy.
function acacia(m: Kit, x: number, z: number, height: number, turn: number, rand: () => number) {
  const u = x+.19*Math.sin(turn), v = z+.19*Math.cos(turn);
  const fork = height*.54;
  m.rod(0x624032,x,0,z,u,fork,v,.157,7,.103);
  const shade = rand() < .5 ? 0x365436 : 0x42582e;
  const leaf = rand() < .5 ? 0x78933e : 0x86a656;
  for (let i=0;i<3;i++) {
    const a = turn+i*2.094+rand()*.28, d = .46+rand()*.44;
    const dx = Math.sin(a), dz = Math.cos(a);
    const px=u+dx*d, pz=v+dz*d, y=height*(.8+rand()*.24);
    m.rod(0x674737,u,fork,v,px,y,pz,.09,5,.035);
    m.rod(0x493629,x,.27,z,x+dx*.39,.034,z+dz*.39,.092,5,.019);
    const r=.68+rand()*.39;
    m.tube(shade,px,y,pz,r*.64,.42,7,r,.09,-.09,a);
    m.tube(i===0 ? 0x628446 : leaf,px,y+.32,pz,r,.36,7,r*.62,.09,-.09,a);
    m.tube(i===1 ? 0xb6bd58 : 0x98b454,px-.18,y+.524,pz-.14,r*.5,.18,6,r*.25,.11,0,a);
  }
}

function cypress(m: Kit, x:number, z:number, height:number, turn:number) {
  m.rod(0x6e4531,x,0,z,x,height*.74,z,.113,6,.05);
  const tones = [0x2c5037,0x426734,0x5d803a,0x89a550];
  for (let i=0;i<4;i++) {
    const r=(.34-i*.056)*height;
    m.tube(tones[i],x,(.41+i*.184)*height,z,r,height*.447,7,r*.088,.033,.02,turn+i*.71);
  }
}

export function woodland(ctx: CanvasRenderingContext2D, m: Kit, grove: Grove) {
  const rand = seed(grove.seed);
  const trunks: {x:number;z:number}[] = [];
  const arid = rand() < .48;
  ctx.save();
  for (const p of grove.patches) {
    const r=p.radius*1.17;
    const earth=ctx.createRadialGradient(p.x,p.z,.1,p.x,p.z,r);
    earth.addColorStop(0,arid ? '#5e602fee' : '#384a2cf5');
    earth.addColorStop(.55,arid ? '#777436cf' : '#516736ed');
    earth.addColorStop(.83,'#75844791');
    earth.addColorStop(1,'#8b8a4100');
    ctx.fillStyle=earth;
    ctx.fillRect(p.x-r,p.z-r,2*r,2*r);
  }
  for (const p of grove.patches) {
    // Ground litter, shaded grass and stones continue past the canopy.
    for (let j=0;j<38;j++) {
      const a=rand()*6.283, d=p.radius*Math.sqrt(rand())*1.11;
      const x=p.x+d*Math.cos(a), z=p.z+d*Math.sin(a);
      ctx.fillStyle=j%3===0 ? '#28341b71' : j%3===1 ? '#c4bf6c7f' : '#a3aa537d';
      ctx.beginPath();
      ctx.ellipse(x,z,.053+rand()*.267,.039+rand()*.068,a,0,Math.PI*2);
      ctx.fill();
      if (!j) m.tube(0x837054,x,.118,z,.22,.31,6,.189,.13,.25,a);
    }
    for (let i=0;i<8;i++) {
      const a=rand()*6.283, d=Math.sqrt(rand())*p.radius*.96;
      const x=p.x+Math.sin(a)*d, z=p.z+Math.cos(a)*d;
      const tree=i<4, spacing=tree ? 1.75 : 1.06;
      if (trunks.some(t => (x-t.x)**2+(z-t.z)**2 < spacing*spacing)) continue;
      trunks.push({x,z});
      ctx.fillStyle='#1f271681';
      ctx.beginPath();
      ctx.ellipse(x+.28,z+.21,tree ? 1.23 : .61,tree ? .92 : .48,.43,0,Math.PI*2);
      ctx.fill();
      if (!tree) {
        const h=.42+rand()*.459;
        m.shell(0x405e31,x,h*.41,z,1.25,h,1.061,a,.08,6);
        m.shell(arid ? 0xb3aa46 : 0x92a93d,x-.13,h*.91,z-.12,.846,h*.56,.744,a,.11,5);
        for (let j=0;j<3;j++)
          m.rod(0xb7b452,x+.394,.13,z,x+.53+j*.11,h*.86,z+(j-1)*.22,.055,3,.011);
        continue;
      }
      const height=1.42+rand()*1.21;
      if (Math.abs(x)<23 && rand()<.44) palm(m,x,z,height+.34,a);
      else if (arid || rand()>.58) acacia(m,x,z,height,a,rand);
      else cypress(m,x,z,height*1.17,a);
    }
  }
  ctx.restore();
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
