import type { CombatWorld } from './airCombatRuntime';
import { combatGraphicsQuality } from './airCombatGraphics';

// Static apertures keep the reflected sky inside the outer 36px on either side.
export const mirrorFacets = [
 [0,18,28,80,12,170,2,93], [6,202,36,146,19,273], [0,384,31,288,17,445],
 [9,464,35,516,0,630], [360,22,328,130,347,158], [359,182,325,216,345,318],
 [350,340,327,400,357,466], [360,502,325,599,349,630],
];
// Two soft alpha brushes baked beside the burst frames. All motion uses the world clock.
export type WeatherBrush=(cell:number,x:number,y:number,w:number,h:number,angle:number,alpha:number,color:number)=>void;
export function paintWeather(w:CombatWorld,brush:WeatherBrush,reduced:boolean){
 const q=combatGraphicsQuality();
 if(w.duel||reduced||q==='low')return;
 const t=w.elapsed,high=q==='high',count=high?18:9;
 switch(w.stageId){
  case 1:
   for(let i=0;i<(high?4:2);i++){
    const y=(i*257+47+t*17)%1028-165;
    brush(99,65+i*83,y,300,155,-.16,.22,0x081329);
    brush(99,45+i*83,y-23,290,135,-.16,.13,0xfffae6);
   }
   break;
  case 2:
   for(let i=0;i<4;i++)brush(98,i%2?362:0,90+i*145+Math.sin(t*.29+i)*46,94,565,
    Math.sin(t*.24+i)*.24,.21+.045*Math.sin(t*.38+i),i%2?0xc565fa:0x4af8e9);
   for(let i=0;i<count;i++)brush(98,19+((i*83)%321)+13*Math.sin(i+t*.5),(i*83+t*8)%670-15,3,6,.28,.55,0x9fd5ed);
   break;
  case 3:
   for(let i=0;i<(high?4:2);i++)brush(99,52+((i*223)%320),(i*220+t*(6+i*3))%900-130,423,240,.12,
    .19+.06*Math.sin(i+t*.97),i%2?0x08102c:0x86a8ed);
   for(let i=0;i<count*2;i++)brush(98,(i*83+430-t*47%430)%430-30,(i*121+t*176)%720-40,1.6,26,.26,.34,0xddeaff);
   break;
  case 4:
   // Paired, misregistered glints stay in the two edge strips, outside the central flight path.
   for(let i=0;i<(high?9:5);i++){
    const x=i%2?341:19,y=(i*179+16*t)%790-75,a=.33*Math.sin(t*.32+i),offset=4*Math.cos(t*.64+i);
    brush(98,x+offset,y,33,115,a,.27,0x9977ee);
    brush(98,x-offset,y+4,2.5,108,-a,.52,0xcde9ff);
    brush(98,x-offset,y+28,2,48,a+.84,.45,0xf599de);
   }
   break;
  case 5:
   for(let i=0;i<6;i++){
    const x=i%2?339:21,y=(i*138+t*22)%800-80;
    brush(98,x,y,40,70,0,.42,0x15151e);
    brush(98,x,y-16,35,6,0,.38,0xfa974e);
    if(i%2===0||high)brush(99,x+Math.sin(i+t)*19,y-47,120,74,.35,.21,0xc8cbcc);
   }
   for(let i=0;i<count;i++)brush(98,(i%2?310:10)+i*13%49,670-(i*67+t*28)%710,3,8,.24,.74,0xff9c38);
   break;
  case 6:
   for(let i=0;i<5;i++){
    const y=(i*196+t*7)%980-170;
    brush(99,i%2?350:12,y,229,210,.2,.41,0x091e26);
    brush(99,(i*137)%360,(y+180+t*4)%980-180,400,139,.18,.19,0x96b1ca);
    if(high||i<2)brush(98,45+i*67+Math.cos(t*.19+i)*23,212,42,630,.45,.105,0xffeabd);
   }
   for(let i=0;i<count;i++){
    const x=(i*113)%350+8*Math.cos(t*.49+i),y=666-(i*87+t*9)%691;
    brush(98,x,y,i%2?3:8,i%2?4:8,0,.52+.23*Math.sin(i+t*1.5),i%2?0xc3cddb:0xffbd65);
   }
 }
}
