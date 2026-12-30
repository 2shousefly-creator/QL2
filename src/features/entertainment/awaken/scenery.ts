import type { Kit } from './mesh';

const iron=0x485559, rust=0x904934, ochre=0xe5ad51, lamp=0xffefb5;

// A narrow bridge the villagers built: loose planks over three beams, posts
// and a rail of round timber.
export function timber(m: Kit, z: number) {
  const plank = [0x6f5f4b,0x625240,0x7a6a55,0x574838], post = 0x46392d, rail = 0x64533f;
  const noise = (n: number) => { const s = Math.sin(n*127.1+z)*43758.5; return s-Math.floor(s); };
  for (const s of [-1,0,1]) m.box(post,0,.05,z+s*2.4,11.7,.14,.36);
  for (let i=0;i<27;i++) {
    const x = -5.72+i*.44;
    m.box(plank[Math.floor(noise(i)*4)],x,.13+noise(i+40)*.025,z+(noise(i+80)-.5)*.34,.4,.07,6.7+noise(i+9)*.5,(noise(i+20)-.5)*.045);
  }
  // Two runners take the wheels.
  for (const s of [-1,1]) for (let i=0;i<4;i++) m.box(plank[(i+(s > 0 ? 1 : 3))%4],-4.32+i*2.88,.19,z+s*1.35,2.82,.05,.62,(noise(i+60+s)-.5)*.02);
  for (const s of [-1,1]) {
    const edge = z+s*3.42;
    for (let i=0;i<7;i++) {
      const x = -5.4+i*1.8, tall = i%6 ? 1.02 : 1.5;
      m.tube(post,x,tall/2,edge,i%6 ? .1 : .16,tall,7);
      if (i%6 === 0) m.tube(0x9b7d56,x,tall+.03,edge,.18,.07,7);
      else m.rod(post,x,.9,edge,x,.1,edge+s*.55,.05,5);
      if (i < 6) for (const h of [.52,.94]) m.rod(rail,x,h+noise(i+s*7+h)*.05,edge,x+1.8,h+noise(i+3+s*7+h)*.05,edge,.062,6);
    }
  }
}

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
