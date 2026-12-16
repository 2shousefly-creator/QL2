import type { RegionId } from './model';

// Original editable vector scenery, in a 720×1140 stage. Each layer has a distinct
// horizon and can be composited independently without requesting network assets.
const colors = {
  gate:   ['#17365a','#93bdcd','#ffdd9d','#486b85','#213f59','#102c42','#35546a','#172e46','#efb552'],
  forest: ['#0a343f','#67b79d','#f6ef9d','#32776c','#1a5250','#0b3336','#306254','#102e35','#cbff7f'],
  harbor: ['#1c2954','#579bb2','#ffd092','#315477','#163c5a','#0a253e','#33515e','#102538','#ffc463'],
  ash:    ['#3d1d38','#dd5841','#ffe49a','#823845','#522a3a','#2b1b31','#533341','#24162d','#ff9b42'],
} as const;
const list = (n:number, paint:(i:number)=>string) => Array.from({length:n},(_,i)=>paint(i)).join('');
const path = (d:string, fill:string, extra='') => `<path d="${d}" fill="${fill}" ${extra}/>`;
const at = (x:number,y:number,scale:number,content:string,mirror=false) =>
  `<g transform="translate(${x} ${y}) scale(${mirror?-scale:scale} ${scale})">${content}</g>`;
const line = (d:string, color:string,width=2,opacity=1) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-linecap="round" stroke-width="${width}" opacity="${opacity}"/>`;

function defs(region: RegionId) {
  const [night, sky, sun, , , , stone, deep, light] = colors[region];
  return `<defs>
    <linearGradient id="sky" x2="0" y2="1"><stop stop-color="${night}"/><stop offset=".64" stop-color="${sky}"/><stop offset="1" stop-color="${sun}"/></linearGradient>
    <linearGradient id="road" x2="0.07" y2="1"><stop stop-color="${stone}"/><stop offset="1" stop-color="${deep}"/></linearGradient>
    <linearGradient id="flag" x2=".7" y2="1"><stop stop-color="#25698a"/><stop offset="1" stop-color="#192d5a"/></linearGradient>
    <linearGradient id="beam" x2=".6" y2="1"><stop stop-color="${sun}" stop-opacity=".3"/><stop offset="1" stop-color="${sun}" stop-opacity="0"/></linearGradient>
    <radialGradient id="glow"><stop stop-color="${light}" stop-opacity=".8"/><stop offset=".45" stop-color="${light}" stop-opacity=".22"/><stop offset="1" stop-color="${light}" stop-opacity="0"/></radialGradient>
    <radialGradient id="shade" rx=".66" r=".66"><stop offset=".38" stop-color="${deep}" stop-opacity="0"/><stop offset="1" stop-color="#070d20" stop-opacity=".57"/></radialGradient>
  </defs>`;
}

function distant(region: RegionId) {
  const [, , sun, ridge, rock, edge] = colors[region];
  return `<rect width="720" height="1140" fill="${edge}"/><rect width="720" height="420" fill="url(#sky)"/>
    <circle cx="433" cy="152" r="154" fill="url(#glow)"/><circle cx="433" cy="152" r="57" fill="${sun}"/>
    <g opacity=".34" fill="${sun}"><path d="M121 140q61-15 104-2q28-34 63-13q67-5 121 18Z"/><path d="M386 171q46-10 83-8q40-39 100-8l119 20Z"/></g>
    ${path('M-15 191 62 103 89 111 123 56 167 98 180 90 238 146 258 129 290 164 348 107 374 121 459 202 512 180 549 117 570 115 614 52 699 132 735 108V420H-15Z',ridge)}
    ${path('M90 128 124 56 176 106 133 87 116 115 116 97ZM572 123 614 52 681 119 615 78 608 104 593 93Z',sun,'opacity=".27"')}
    ${path('M-20 126 68 165 106 161 158 213 190 180 233 219 279 204 311 219 362 206 404 229 459 209 518 192 539 166 578 180 670 110 746 156V370H-20Z',rock)}
    ${list(9,i=>at((i*73+33)%700,70 + (i*19)%80,.6+i%3*.15,line('M0 0q8-2 11 6q5-7 13-5',edge,2,.64)))}
    ${path('M0 310Q146 251 287 273T721 235L721 415H0Z',edge)}`;
}
function pine(c:string) {
  return path('M-5 0 0-93 6 0ZM-37-14-14-42-25-39-9-64-18-61 0-109 17-66 9-68 28-39 12-43 40-14 8-24 19-14-3-19Z',c);
}
function roof(region:RegionId) {
  const [, , sun, ridge, rock, edge, stone] = colors[region];
  return `<g>${path('M-111-9Q-57 3-16-28L0-39 16-28Q64 2 111-9L89 14H-89Z',edge)}
    ${path('M-93-3Q-39-5 0-34Q43-5 93-3L77 3H-79Z',stone)}
    ${line('M-111-10Q-70 7 0-39Q70 7 111-10',sun,2.4,.69)}
    ${line('M-103-2Q-63 9 0-31Q64 9 103-2',ridge,3)}
    ${list(9,i=>line(`M${(i-4)*10} ${Math.abs(i-4)*4-24}l${(i-4)*8} ${24-Math.abs(i-4)*4}`,edge,2,.54))}
    ${path('M-88 7H88L77 18H-77Z',rock)}
    ${line('M-86 8H86',sun,2,.46)}
    ${path('M-5-35 0-51 5-35 0-30Z',sun)}</g>`;
}
function fortress(region:RegionId, boss:boolean) {
  const [, ,sun,,rock,edge,stone,deep,light] = colors[region];
  const gate = `<rect x="-87" y="-157" width="174" height="158" rx="3" fill="${rock}"/>
    <rect x="-76" y="-170" width="152" height="63" fill="${deep}"/>
    ${list(7,i=>`<rect x="${-65+i*19}" y="-149" width="14" height="22" fill="${i===3?light:stone}"/>`)}
    ${at(0,-168,.93,roof(region))}${at(0,-112,1.22,roof(region))}
    ${path('M-53 0V-45A53 53 0 0 1 53-45V0Z',stone)}
    ${path('M-40 0V-41A40 40 0 0 1 40-41V0Z',edge)}
    ${line('M-39-3V-42A39 39 0 0 1 39-42V-3',sun,3,.45)}
    ${list(6,i=>line(`M${i*11-27}-67v66`,rock,3))}
    ${line('M-85-90v90M85-90v90',stone,5)}
    ${boss?at(0,-55,.95,`<circle r="53" fill="url(#glow)"/><path d="M0-31 27 0 0 31-27 0ZM0-17-14 0 0 17 14 0Z" fill="${light}" fill-rule="evenodd"/>`):''}`;
  const wall=`${path('M0 335V192L350 239V335Z',rock)}${list(8,i=>at(i*42,170+i*6,1,`<path d="M0 0 29 4 29 34H0Z" fill="${rock}"/>${line('M0 0 29 4',stone,3)}`))}
    ${list(5,i=>line(`M0 ${215+i*25}l350 36`,edge,3,.55))}
    ${list(4,i=>line(`M${35+i*73} ${220+i*8}v27m-35 0v27`,edge,3,.5))}`;
  return wall + at(720,0,1,wall,true) + at(122,270,.63,gate)+at(598,270,.63,gate)+at(360,320,boss?1.38:1.18,gate);
}

function bamboo(ink:string, tip:string) {
  return `<g>${line('M0 0Q-20-139 34-358',ink,12)}
    ${list(5,i=>at((i-1)**2*1.4-6,-57-i*58,.9,
      `${line('M-7-2 7 3',tip,3,.75)}${line('M0 0Q30-34 82-30',ink,3)}${path('M20-15Q26-50 55-63Q44-33 20-15M38-22Q66-23 80 10Q51-2 38-22M54-28Q70-48 109-40Q89-30 54-28M68-30Q101-30 117-8Q96-8 68-30',ink)}`,!!(i%2)))}</g>`;
}
function mushroom(c:string){
  return `${path('M-3 0Q3-12-5-24L4-25Q5-13 7 0Z','#a7cdc6')}
    ${path('M-26-19Q-3-57 25-24Q8-13-26-19Z',c)}${line('M-24-20Q0-42 22-24','#daf6c5',2,.8)}
    <circle cx="3" cy="-28" r="3" fill="#e1eba2"/>`;
}
function forest(boss:boolean) {
  const tree = `${path('M-40 30Q61-105 48-214L9-455 73-423Q89-321 123-314L236-451 249-409Q141-270 114-209Q75-65 178-12L225 14Q146 24 102-15L79-32 110 7Q82 12 64-20L35 16Z','#123f3e')}
  ${line('M64-333Q128-235 73-159T86-33','#2b6353',9)}
  ${line('M4-384 117-344Q209-345 275-417','#113c39',24)}
  ${list(7,i=>`<ellipse fill="${i%2?'#1b5144':'#246451'}" cx="${i*44}" cy="${-333+(i*33)%51}" rx="64" ry="43"/>`)}
  ${list(6,i=>line(`M${50+i*39} -322 q-12 81 28 ${80+(i*29)%96}`,'#295e43',3))}`;
  return `<path d="M0 200 215 120 369 166 616 82 720 136V352H0Z" fill="#276452"/>
    ${list(19,i=>at(i*44-31,293+i*17%41,.85+(i*37%113)/100,pine('#1a5347')))}
    ${at(3,341,1.14,tree)}${at(719,328,1.08,tree,true)}
    ${path('M285 0H420L100 508H-102ZM531 0H585L308 485H218Z','url(#beam)')}
    ${boss?at(362,258,1,`<circle r="118" fill="url(#glow)"/>${list(8,i=>`<path transform="rotate(${i*45})" d="M0 0Q-66-39 0-107Q61-38 0 0" fill="#b44a79" stroke="#e8af95" stroke-width="3"/>`)}<circle r="20" fill="#f9e9a2"/>`):''}
    ${list(15,i=>at((i*79)%720,323+i*31%44,.45+(i*23%50)/50,mushroom(i%2?'#bf5f84':'#90ae68')))}`;
}

function sail(){
  return `${line('M0 0V-165M-72-14V-121M49-2V-89','#3f3441',5)}
    ${path('M0-151Q-75-100-16-28L51-33Q31-62 33-110Z','#ac6351')}
    ${path('M-72-118Q-103-85-89-42L-44-40-57-105Z','#ce9161')}
    ${list(5,i=>line(`M${i===0?-16:-27} ${-116+i*19}l${46+i*5} 7`,'#703e42',3))}
    ${path('M-137-38Q-44-7 121-42L87-4-85 0Z','#192f44')}
    ${line('M-135-38Q-48-8 118-42','#dda264',4)}
    ${list(7,i=>`<rect x="${-92+i*28}" y="${-19-Math.abs(i-3)*2}" width="10" height="7" fill="#f3bb72"/>`)}`;
}
function harbor(boss:boolean){
  return `<rect x="0" y="226" width="720" height="914" fill="#175068"/>
    ${list(40,i=>line(`M${(i*181)%720} ${228+(i*51)%242}l${24+(i*13)%65} -1`,i%3?'#6cacbc':'#ffd790',i%3?2:4,.43))}
    ${at(94,267,.57,sail())}${at(340,249,.36,sail())}${at(625,320,boss?1.47:.92,sail(),true)}
    ${at(12,382,1.04,sail())}
    ${boss?line('M-9 53Q146 211 356 113T755 59','#142639',11):''}
    ${boss?list(29,i=>`<ellipse cx="${i*26}" cy="${95+47*Math.sin((i-3)*.23)}" rx="20" ry="9" stroke="#9b7855" stroke-width="5" fill="none"/>`):''}`;
}
function furnace(boss:boolean) {
  const cliff=`${path('M-20 360V155L33 140 51 59 109 125 127 217 166 174 243 233 330 194 396 322 422 392Z','#54273a')}
    ${path('M13 355 51 59 71 191 98 270 147 312 129 322 78 254 40 324Z','#301a2d')}
    ${line('M76 131L91 190 84 226 182 319','#fd8c48',6,.78)}`;
  return `${cliff}${at(720,0,1,cliff,true)}
    ${at(360,332,boss?1.18:.94,`${path('M-136 0-109-176-62-156 0-250 62-156 109-176 136 0Z','#341d31')}
    ${path('M-84 0V-115L0-188 84-115V0Z','#a84235')}
    ${line('M-91 0V-125L0-205 91-125V0','#cf8453',5)}
    ${path('M-42 0V-94L0-151 42-94V0Z','#ff8b42')}
    ${list(8,i=>line(`M${-43+12*i} -102 v120`,'#331e2d',4))}
    <circle cy="-31" r="125" fill="url(#glow)"/>`)}
    ${boss?at(360,142,1,`${path('M-33-31-12-11 0-54 12-11 33-31 18 3H-18Z','#fad279')}<circle r="82" fill="url(#glow)"/>`):''}
    ${list(40,i=>at((i*71)%720,(i*127)%341,1,path('M0 0 6-13 5-3Z','#ffbf71','opacity=".73"')))}`;
}

function court(region:RegionId,boss:boolean) {
  const [, ,sun, ridge, rock, edge, stone, deep, light]=colors[region];
  const plank=region==='harbor';
  const rim = region==='forest' ? '#245841' : deep;
  const bank = region==='forest' ? 'M102 304Q190 505 68 673T6 1140H714Q708 928 638 796T614 304Z' : 'M127 304H593L848 1140H-128Z';
  return `${path(bank, 'url(#road)',`stroke="${rim}" stroke-width="14"`)}
    ${region==='forest'?list(34,i=>`<ellipse cx="${162+(i*97)%415}" cy="${321+(i*53)%740}" rx="${6+i%4*6}" ry="${3+i%3*2}" fill="${i%2?rock:ridge}" opacity=".2"/>`):
      `<g opacity=".57">${list(plank?20:11,i=>{
        const t=i/(plank?20:11), y=Math.round(306+815*(.55*t+.45*t*t)), x=Math.round(127-(y-304)*.306);
        return line(`M${x} ${y} H${720-x}`,edge,plank?3:2)+line(`M${x} ${y+3} H${720-x}`,ridge,1.4)+
        (plank?line(`M${x+24} ${y+11}l${185+(i*79)%300} -1`,sun,1,.24):
        list(6,j=>line(`M${x+((j+(i%2?.9:.4))/6)*(720-2*x)} ${y} l${(j-2.5)*9} ${38+i*5}`,edge,1.6,.8)));
      })}</g>`}
    ${line('M134 307 0 748M586 307 720 748',sun,3,.3)}
    ${at(360,625,1,`<g transform="scale(1 .56)" opacity="${boss?.45:.24}">
      <circle r="225" stroke="${light}" stroke-width="3" fill="${stone}" fill-opacity=".57"/>
      <circle r="215" stroke="${light}" stroke-dasharray="19 6" stroke-width="5" fill="none"/>
      <circle r="166" stroke="${light}" stroke-width="2" fill="none"/>
      ${list(12,i=>`<g transform="rotate(${i*30})">${path('M0-208 13-171 0-182-13-171Z',light)}${path('M0-147 9-45 0-24-9-45Z',light)}</g>`)}
      <circle r="54" fill="${deep}" stroke="${light}" stroke-width="3"/>
      ${boss?path('M0-48 32-29 37 8 0 43-37 8-32-29ZM0-30-19 0 0 27 19 0Z',sun,'fill-rule="evenodd"'):path('M-22 0 0-22 22 0 0 22Z',light)}
    </g>`)}
    ${region==='ash'?line('M0 770 73 720 48 665 104 626 125 558 84 515M720 930 603 857 647 797 616 746 671 665 659 569',light,4,.63):''}`;
}

function prop(region:RegionId) {
  const [, ,sun, ,rock, edge, stone, deep, light]=colors[region];
  if(region==='forest')return bamboo(edge,stone)+at(25,4,1.1,mushroom('#b54872'))+at(60,1,.86,mushroom('#96b94b'));
  if(region==='gate')return `${line('M0 0V-219',deep,8)}${line('M-5-202H76',sun,4)}
    ${path('M4-199H70L69-98 42-110 4-78Z','url(#flag)',`stroke="${light}" stroke-width="3"`)}
    ${path('M21-162 37-182 55-162 37-136Z',sun)}${path('M27-162 37-174 48-162 37-146Z',edge)}
    ${path('M-7-214 0-234 7-214 0-205Z',sun)}
    ${path('M-22 0-15-29 17-29 24 0Z',rock)}${line('M-16-24H16',stone,4)}`;
  if(region==='harbor')return `${line('M0 0V-175H63',edge,13)}${line('M48-175v24',sun,3)}
    <circle cx="48" cy="-128" r="72" fill="url(#glow)"/>
    <rect x="30" y="-146" width="36" height="43" rx="10" fill="${light}"/>
    ${line('M32-148H64M32-101H64',edge,7)}${line('M48-145v39',sun,8)}
    ${line('M-13-67 16-71M-13-59 16-63M-13-51 16-55','#a48864',6)}`;
  return `${path('M-27 0-18-126 7-175 27-120 21 0Z',edge)}
    ${path('M-29-96-43-141 0-126 44-141 24-96Z',rock)}
    ${line('M-31-121 0-110 31-121',light,4)}
    ${path('M-28-135Q-36-173-6-214Q-12-176 5-169L20-194Q43-141 21-135Z',light)}
    ${path('M-12-137 2-165 12-137Z',sun)}
    <circle cy="-152" r="109" fill="url(#glow)"/>`;
}
function near(region:RegionId) {
  const [, , ,ridge, rock, edge, , deep]=colors[region];
  const frond = `${path('M-33 0 7-51 72-70 88-35 130-28 163 17Z',edge)}${path('M11-50 71-69 87-36 60-46 28-39Z',rock)}${line('M23-43 35-61 63-58',ridge,2,.5)}`;
  return `${at(37,454,.69,prop(region))}${at(683,454,.69,prop(region),true)}
    ${at(13,909,1.07,prop(region))}${at(707,958,.97,prop(region),true)}
    ${at(0,1140,1.42,frond)}${at(720,1140,1.13,frond,true)}
    ${region==='forest'?at(33,1165,1.23,bamboo(deep,rock))+at(712,1220,1.55,bamboo(deep,rock),true):''}
    <rect width="720" height="1140" fill="url(#shade)"/>`;
}
function structure(region:RegionId,boss:boolean) {
  return region==='gate'?fortress(region,boss):region==='forest'?forest(boss):region==='harbor'?harbor(boss):furnace(boss);
}
function survey(region:RegionId) {
  const [, , sun,ridge,rock,edge,stone, deep, light]=colors[region];
  const hills=list(17,i=>{
    const mirrored=i%2===1;
    return at(mirrored?747:-27,395+(i>>1)*104,.74+((i*23)%38)/100,
      `${path('M-32-57 85-158 124-143 157-69 194-108 251-23 317 25H-32Z',edge)}
       ${path('M-12-51 84-158 100-113 85-123 33-46Z',stone)}
       ${line('M24-53 90-134 112-109',ridge,4)}
       ${at(78,-3,1.04,pine(rock))}${at(130,15,.72,pine(deep))}${at(160,5,.97,pine(rock))}
       ${i%4===0?at(188,11,.39,prop(region)):''}`,mirrored);
  });
  return `<rect width="720" height="1140" fill="url(#road)"/>${distant(region)}${structure(region,true)}
    <rect y="303" width="720" height="837" fill="url(#road)"/>
    ${path('M310 1139Q418 1004 188 880T342 690Q579 623 408 520T396 302H550Q362 443 535 520T466 743Q134 818 336 920T520 1142Z',region==='ash'?'#b24d3d':region==='harbor'?'#237892':'#4e988f','opacity=".77"')}
    ${hills}
    ${list(5,i=>at(180+(i%2)*354,1017-i*151,.4+i*.025,`${path('M-66 0V-70H66V0Z',edge)}${path('M-18 0V-36H18V0Z',light)}
      ${at(0,-70,1,roof(region))}${line('M-74 3H73',sun,2,.5)}`))}
    <rect width="720" height="1140" fill="url(#shade)"/>`;
}
const cached = new Map<string,string>();
function source(region:RegionId,boss:boolean,layer:'distant'|'court'|'near'|'map'|'scene') {
  const key = [region, boss, layer].join(':');
  const found = cached.get(key);
  if (found) return found;
  const markup = layer==='map' ? survey(region) :
    (layer==='scene'||layer==='distant'?distant(region)+structure(region,boss):'') +
    (layer==='scene'||layer==='court'?court(region,boss):'') +
    (layer==='scene'||layer==='near'?near(region):'');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="1140" viewBox="0 0 720 1140" preserveAspectRatio="none">${defs(region)}${markup}</svg>`;
  const result='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  cached.set(key,result);
  return result;
}
export const sceneArt=(region:RegionId,boss=false)=>source(region,boss,'scene');
export const mapArt=(region:RegionId)=>source(region,false,'map');
export const sceneLayers=(region:RegionId,boss=false)=>
  [source(region,boss,'distant'),source(region,boss,'court'),source(region,boss,'near')] as const;
