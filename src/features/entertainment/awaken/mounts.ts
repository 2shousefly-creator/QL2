import type { Mount } from './arsenal';

const one = (height: number, forward: number, pivot = 0): Mount => ({ side:[0], height, forward, pivot });
const two = (offset: number, height: number, forward: number, pivot = 0): Mount => ({ side:[-offset,offset], height, forward, pivot });

// Where the weapons of every unit and building sit, the main one first. The
// units are read off their models by art/awaken/blender/mounts.mjs.
export const MOUNTS: Partial<Record<string, readonly Mount[]>> = {
  'kc-tower':[one(4.53,3.04)], 'ld-tower':[one(2.06,2.96)],
  'kc-bunker':[two(.85,2.42,5.26)], 'ld-bunker':[two(.77,2.33,5.06)],
  sam:[two(.997,3.04,1.61)], bastion:[two(1.5,.75,1.5),two(.55,2.6,.7)],
  rifleman:[one(1.08,.86)], b41:[one(1.12,.72)], sapper:[one(1.06,.82)],
  marine:[one(1.08,.9)], javelin:[one(1.3,.66)], seal:[one(1.06,.84)],
  // Units.
  cb90:[{ side:[0], height:.985, forward:.85, pivot:.02 }],
  gepard:[{ side:[.57,-.57,.57,-.57,.57,-.57,.57,-.57], rise:[0,0,0,0,.135,.135,.135,.135], reach:[0,-.312,-.135,-.447,0,-.312,-.135,-.447], height:1.03, forward:-.686 }, { side:[0], height:.957, forward:.884, pivot:1.56 }, { side:[.156,-.156], height:1.165, forward:.302, pivot:.874 }],
  jammer:[{ side:[0], height:2.2, forward:.66, pivot:-.86 }],
  kilo:[{ side:[.138,-.138,.212,-.212], rise:[0,0,-.18,-.18], height:.074, forward:3.265 }, { side:[.106,-.106,.106,-.106], reach:[0,0,-.339,-.339], height:.7, forward:-.127 }],
  mi171:[{ side:[.666,-.666,1.008,-1.008], rise:[0,0,-.09,-.09], height:-.198, forward:.45 }, { side:[0,0], height:-.103, forward:1.107, pivot:.603 }],
  pth152:[{ side:[0], height:1.54, forward:4.42, pivot:-.86 }],
  shilka:[{ side:[-.143,.143,.143,-.143], rise:[0,.153,0,.153], height:.974, forward:1.867, pivot:-.102 }],
  su30:[{ side:[1.585,-1.585,1.12,-1.12], rise:[0,0,-.115,-.115], reach:[0,0,.38,.38], height:.055, forward:-.3 }, { side:[.76,-.76,.36,-.36], rise:[0,0,-.255,-.255], reach:[0,0,.1,.1], height:-.13, forward:.36 }],
  t90:[{ side:[0], height:1.137, forward:3.445, pivot:.07 }, { side:[0], height:1.56, forward:.847, pivot:-.186, across:.255, on:true }],
  vuc2:[{ side:[.546,-.546,.998,-.998,1.47,-1.47], rise:[0,0,.016,.016,.032,.032], height:-.054, forward:.483 }],
  xcb01:[{ side:[0], height:.996, forward:1.389 }, { side:[0], height:1.272, forward:.551 }],
  xtc02:[{ side:[0], height:1.325, forward:.998, pivot:-.192 }],
  abrams:[{ side:[0], height:1.378, forward:3.816, pivot:-.085 }, { side:[0], height:2.067, forward:1.018, pivot:-.085, across:-.424, on:true }],
  ac130:[{ side:[1.352], height:-.153, forward:-.593 }, { side:[0], height:-.213, forward:.655, pivot:1.217, across:.416 }],
  apache:[{ side:[-.937,.937,-.524,.524,-.937,.937,-.524,.524], rise:[0,0,0,0,.114,.114,.114,.114], height:-.211, forward:.352 }, { side:[0], height:-.387, forward:.854, pivot:.862 }],
  bradley:[{ side:[0], height:1.241, forward:1.748, pivot:-.188, across:-.075 }],
  burke:[{ side:[0], height:.97, forward:1, pivot:1.98 }, { side:[-.21,-.07,-.07,.07,.21,.21], rise:[0,0,-.009,0,0,-.009], reach:[0,0,-.31,0,0,-.31], height:.763, forward:1.4 }, { side:[-.24,.24], height:.98, forward:-1.94 }],
  f35:[{ side:[.135,-.135,.07,-.07], reach:[0,0,-.16,-.16], height:-.3, forward:.57 }, { side:[.215,-.215], height:-.32, forward:0 }],
  himars:[{ side:[.265,-.265,0,.265,-.265,0], rise:[0,0,0,-.235,-.235,-.235], height:1.254, forward:1.029, pivot:-.784 }],
  jltv:[{ side:[-.163], height:1.502, forward:1.2, pivot:-.134 }],
  laser:[{ side:[0], height:1.411, forward:.451, pivot:-.451 }],
  lcs:[{ side:[0], height:.97, forward:.67, pivot:1.5 }, { side:[1.27,-1.27,1.27,-1.27], reach:[0,0,-.12,-.12], height:.9, forward:-.98 }],
  zumwalt:[{ side:[0,0], rise:[0,.031], reach:[0,-1.144], height:1.165, forward:1.29, pivot:3.172 }, { side:[0], height:2.392, forward:.655, pivot:-1.612 }],
};
