import type { Kit } from './mesh';

const iron=0x485559, rust=0x904934, ochre=0xe5ad51, lamp=0xffefb5;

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
