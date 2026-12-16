import { artIndex, cloth, flat, frame, gold, group, ink, line, memoArt, oval, palettes, path, spark, steel } from './artPrimitives';

// All use a 64-unit icon master. Angular outer rim = active; arched = automatic;
// circular = passive; four lobes = equippable seal. Symbols remain legible at 24 px.
const sun='#fff3ba', ray='url(#light)';
const shield=path('M16 15 32 10 48 15 46 34Q45 44 32 53Q19 44 18 34Z',gold,ink,1.5)+flat('M21 19 32 15 43 19 41 34Q39 41 32 46Q24 40 23 34Z',cloth);
const cross=flat('M27 16H37V27H48V37H37V48H27V37H16V27H27Z',sun);
const bolt=path('M33 10 15 36 28 34 23 54 50 25 36 27 45 10Z',ray,ink,1.4);
const arrow=path('M48 12 29 18 34 23 14 43 16 49 22 50 41 29 46 34Z',ray,ink,1.3);
const wing=path('M12 15 50 24 34 30 45 34 30 39 38 44 24 48Z',ray,ink,1.5);
const flare=flat('M33 9Q35 20 45 24L48 17Q58 43 36 52 15 53 12 36L21 20 22 32Z',ray)+flat('M31 33Q24 45 35 49Q43 40 37 30L35 37Z',sun);
const target=oval(32,32,14,14,'none',sun,4)+line('M32 10V23 M32 41V54 M10 32H22 M42 32H54',sun,3)+oval(32,32,4,4,ray);
const crystal=path('M18 29 32 10 46 29 32 54Z',ray,ink,2)+flat('M19 29 32 15 32 31Z',sun);
const hook=oval(32,18,6,6,'none',sun,4)+line('M32 24 32 50 M22 28H42',sun,4)+
  path('M13 28 23 34 19 36Q30 51 45 36L41 34 51 28 50 42 47 40Q32 59 16 40L13 42Z',ray,ink,1);
const leaf=path('M13 43Q6 19 49 13Q52 52 20 50L39 24Z',ray,ink,1.5)+line('M14 50 32 30',sun,3);
const sword=path('M13 48 22 38 15 29 24 32 40 15 52 12 48 25 32 40 34 50 26 43 16 53Z',steel,ink,1)+line('M23 36 31 44 M15 48 21 51',sun,3);
const eye=path('M10 32Q30 5 54 32Q30 57 10 32Z',sun,ink,1)+oval(32,32,9,10,cloth)+spark(33,31,7,'white');
const beat=oval(32,32,18,18,ray,ink,2)+oval(32,32,13,13,cloth,ink,1)+line('M12 12 32 33 M52 12 43 21',sun,4)+spark(31,34,7,sun);
const circle=oval(32,32,17,17,'none',sun,4);
const heart=path('M32 51Q5 35 16 19Q24 11 32 24Q43 9 50 22Q56 35 32 51Z',ray,ink,1.5);
const speed=line('M14 16 32 32 14 48 M32 16 50 32 32 48',sun,6);
const smash=path('M12 24 27 9 49 26 36 40 30 34 17 51 12 46 24 29Z',steel,ink,1.5)+
  line('M38 43 44 41 45 48 52 49',sun,3);
const beam=line('M15 44 44 15 M16 32 30 17 M29 47 47 28',sun,4);
const symbol=(draw:string,x=32,y=32,s=.65,r=0)=>group('translate('+x+' '+y+') scale('+s+') rotate('+r+') translate(-32 -32)',draw);
const ultimates=[
  shield+spark(32,30,11,sun),shield+symbol(bolt,32,29,.75), wing+symbol(shield,36,34,.63),
  shield+symbol(heart,32,30,.65),smash, sword+line('M11 34 31 12 M34 52 51 34',sun,3),
  eye+symbol(arrow,39,25,.65),hook,[-8,0,8].map(n=>symbol(arrow,31+n,32-n/2,.74,145+n)).join(''),
  bolt+spark(15,18,5,sun)+spark(44,45,6,sun),target+symbol(arrow,39,24,.65),
  flare+line('M14 51H50',sun,3), leaf+symbol(cross,37,30,.68),flare+symbol(heart,31,37,.63),
  beat, path('M21 50Q2 24 38 10Q17 37 53 37Q43 57 21 50Z',gold,ink,1.5)+spark(39,23,12,'white'),
];
const autos=[shield,smash,heart,shield,sword,beam,eye,hook,arrow,bolt,target,flare,cross,leaf,speed,heart];
const passives=[heart,bolt,shield,speed,smash,sword,target,bolt,beam,eye,arrow,flare,leaf,shield,beat,cross];
const seals=[symbol(sword,27,36,.84)+spark(47,18,8,sun),shield+symbol(bolt,32,28,.8),leaf+symbol(cross,42,37,.7),shield+symbol(wing,30,31,.62),
  heart+symbol(cross,35,29,.62),bolt+symbol(sword,45,37,.58),shield+symbol(heart,32,29,.65),circle+symbol(bolt,32,32,.87),
  [-10,-3,4,11].map(n=>line('M'+(25+n)+' 45l14-26',sun,3.5)).join(''),
  cross+symbol(shield,37,40,.63),target+symbol(arrow,43,21,.52),symbol(heart,27,30,.8)+symbol(speed,40,37,.6)];
function mark(index:number,shape:'ultimate'|'auto'|'passive'|'seal') {
  const accent=palettes[index][4];
  const field=shape==='passive'?oval(32,32,29,29,cloth,gold,3):
    shape==='seal'?path('M6 16 16 6 26 6 32 2 38 6 48 6 58 16 58 26 62 32 58 38 58 48 48 58 38 58 32 62 26 58 16 58 6 48 6 38 2 32 6 26Z',cloth,gold,2):
    path(shape==='auto'?'M4 22Q32-14 60 22V52L44 60H20L4 52Z':'M3 12 12 3H52L61 12V52L52 61H12L3 52Z',cloth,gold,2.5);
  const disc=field+oval(32,32,23,23,'#09092155',accent,1);
  const art=shape==='ultimate'?ultimates[index]:shape==='seal'?seals[index]:
    shape==='auto'?symbol(autos[index],29,33,.81)+symbol(ultimates[index],46,16,.43):
      symbol(passives[index],30,29,.75)+symbol(ultimates[index],44,44,.45);
  return frame(palettes[index],disc+art,'0 0 64 64',128);
}
export function skillIcon(id:string, skill:'ultimate'|'auto'|'passive'='ultimate'){
  const n=artIndex(id,16);
  return memoArt('skill'+skill+n,()=>mark(n,skill));
}
export function sigilIcon(id:string) {
  const n=artIndex(id,12);
  return memoArt('seal'+n,()=>mark(n,'seal'));
}

