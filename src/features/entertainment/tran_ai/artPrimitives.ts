/** Original layered vector drawings for Trấn Ải. No remote artwork, raw IDs or
 * user-supplied text go into the SVG. Separate local paint servers per image. */
import type { CombatUnit } from './model';
export type Pose = CombatUnit['pose'];
export type Palette = readonly [string,string,string,string,string];
export const ink = '#16172b', gold = 'url(#gold)', steel = 'url(#steel)', cloth = 'url(#cloth)', hair = 'url(#hair)';
export const palettes: Palette[] = [
  ['#3262ce','#17265c','#161d35','#44639b','#8feaff'],
  ['#ae3634','#5e1531','#291320','#772735','#ffd362'],
  ['#288880','#124b5f','#c9e5ff','#5277ab','#92fff6'],
  ['#7c3348','#2c1b37','#1d1925','#62232d','#ff8b41'],
  ['#ce6d26','#6a3030','#472335','#bd6938','#ffda78'],
  ['#b04728','#4f1226','#cfc3aa','#776976','#ffe2a4'],
  ['#73894b','#293b33','#362e30','#705546','#bef668'],
  ['#217d95','#162c52','#271b25','#593042','#53edff'],
  ['#2b9669','#0e4852','#222039','#514683','#c1ff70'],
  ['#8953e1','#371a72','#3c266e','#9865df','#78faff'],
  ['#76abd9','#27416d','#d1f8ff','#629ec6','#efffff'],
  ['#d74a32','#641a34','#6f1829','#f77b36','#ffef8a'],
  ['#3fada6','#13546a','#1c333e','#347675','#a2fff5'],
  ['#dc8540','#782541','#652434','#df7847','#fff69a'],
  ['#ed4d63','#721e45','#32243a','#84506d','#ffca76'],
  ['#6259bf','#1c1746','#dde3ff','#7c80c9','#b2faff'],
];
export function path(d:string,fill:string,stroke=ink,w=3) {
  return '<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'"/>';
}
export const flat=(d:string,fill:string)=>path(d,fill,'none',0);
export const line=(d:string,stroke=ink,w=3)=>path(d,'none',stroke,w);
export const oval=(x:number,y:number,rx:number,ry:number,fill:string,stroke='none',w=2)=>
  '<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'"/>';
export const group=(transform:string,children:string)=>
  '<g transform="'+transform+'">'+children+'</g>';
export const mirror=(children:string)=>children+group('translate(256 0) scale(-1 1)',children);
export const spark=(x:number,y:number,r:number,color:string)=>group('translate('+x+' '+y+') scale('+(r/12)+')',flat('M0-12 3-3 12 0 3 3 0 12-3 3-12 0-3-3Z',color));
function gradient(id:string,...colors:string[]){
  return '<linearGradient id="'+id+'" x1="0" y1="0" x2="0.55" y2="1">'+colors.map((color,i)=>'<stop offset="'+(i/(colors.length-1))+'" stop-color="'+color+'"/>').join('')+'</linearGradient>';
}
export function frame(palette:Palette,body:string,box='0 0 256 256',size=256){
  const [base,deep,locks,shine,glow]=palette;
  const defs=gradient('gold','#fffcc4','#ffc363','#95502b','#ffd687')+
    gradient('steel','#f6faff','#a9cde7','#506388','#2a3356','#b3daf4')+
    gradient('cloth',base,deep)+gradient('hair',shine,locks,locks)+gradient('light','#ffffff',glow,base)+
    gradient('skin','#ffefd1','#ffd5a3','#e99474')+gradient('dark','#48516e','#15162b');
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+size+'" height="'+size+'" viewBox="'+box+'" stroke-linejoin="round" stroke-linecap="round"><defs>'+defs+'</defs>'+body+'</svg>';
  return 'data:image/svg+xml;charset=UTF-8,'+encodeURIComponent(svg);
}
/** Limit retained strings to the finite set of art keys, no animated SVG clocks. */
const drawings=new Map<string,string>();
export function memoArt(key:string,draw:()=>string) {
  let url=drawings.get(key);
  if(!url) {
    url=draw();
    if(drawings.size>=288) drawings.delete(drawings.keys().next().value!);
    drawings.set(key,url);
  }
  return url;
}
export const artIndex=(id:string,n:number)=>{
  const index=Number(id.slice(1))-1;
  return Number.isInteger(index)&&index>=0&&index<n ? index : 0;
};

