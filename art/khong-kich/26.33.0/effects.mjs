// Offline timing and particle choreography. All coordinates are in a 160px cell.
import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';
const out='public/assets/khong-kich/26.33.0/', meta='src/assets/khong-kich/26.33.0/';
await Promise.all([out,meta].map(dir=>mkdir(dir,{recursive:true})));
const counts={contact:8,normal:14,heavy:20,elite:24,boss:32};
const clamp=x=>Math.max(0,Math.min(1,x));
const stops=(id,colors)=>'<radialGradient id="'+id+'">'+colors.map(([at,c,a])=>`<stop offset="${at}" stop-color="#${c}" stop-opacity="${a}"/>`).join('')+'</radialGradient>';
const defs=stops('flash',[[0,'ffffff',1],[.22,'fffce2',1],[.56,'ffce43',.84],[1,'ff6421',0]])+
 stops('fire',[[0,'fffedf',1],[.35,'fff26f',1],[.66,'ff9a0d',.97],[.89,'eb4416',.85],[1,'ff3b0c',0]])+
 stops('hot',[[0,'fffcd8',1],[.42,'ffb547',1],[.72,'c44927',.84],[1,'891719',0]])+
 stops('ash',[[0,'2d3146',.87],[.54,'4e4950',.82],[.79,'8a7272',.53],[1,'96746e',0]])+
 stops('light',[[0,'ffffff',.94],[.42,'ffffff',.45],[1,'ffffff',0]]);
const oval=(x,y,rx,ry,fill,a)=>rx>0&&ry>0&&a>0?`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#${fill})" opacity="${clamp(a)}"/>`:'';
function burst(t,k){
 const hot=clamp(1-t*1.55), reach=1-Math.pow(1-t,4), size=[14,28,34,37,43][k];
 let back='',mid='',front='';
 if(k>0){
  const radius=(48+5*k)*reach;
  back+=`<circle r="${radius}" stroke="#ffda8c" fill="none" stroke-width="${(1-reach)*5+1}" opacity="${clamp(1-t*2.1)*.8}"/>`;
  if(k>=3)back+=`<ellipse rx="${radius}" ry="${radius*.42}" stroke="#fff0ce" fill="none" stroke-width="2" opacity="${clamp(1-t*1.54)*.66}"/>`;
  for(let i=0;i<4+3*k;i++){
   const a=i*2.4+k,h=Math.sin(i*97)*.22+.76;
   const d=reach*size*h*.85,r=(6+reach*size*.48)*h;
   const x=d*Math.cos(a),y=d*Math.sin(a)-t*t*16;
   back+=oval(x,y,r*1.26,r,'ash',clamp((t-.13)*6)*(1-t)**.82);
   mid+=oval(x*.8,y*.76,r*.94,r*(k===2?1.43:1),i%3?'fire':'hot',clamp((.77-t)*3+h-.8));
  }
 }
 for(let i=0;i<5+k*6;i++){
  const a=i*137.51+k*25, m=.52+Math.sin(i*83)*.23+(i%4)*.085;
  const d=(k?74:61)*reach*m, length=(k?23:46)*m*hot+1;
  front+=`<g transform="rotate(${a})" opacity="${clamp((.96-t)*1.7)}"><path d="M${d} 0l${-length} -1.7v3.4z" fill="${i%3?'#ffbc3e':'#fff7cf'}"/>`;
  if(k>1&&i%3===0)front+=`<path transform="translate(${d} 0) rotate(${i*71+t*283})" d="M-4 0L1 -2L4 1L0 3Z" fill="#4d343a" stroke="#ff9240" stroke-width=".9"/>`;
  front+='</g>';
 }
 const r=size*(.6+reach*.75);
 mid+=oval(0,0,r,r,'fire',hot*2)+oval(0,0,36+6*k,36+6*k,'flash',1-t*4);
 if(k===4||k===0)front+=oval(0,0,74,5+6*hot,'flash',1-t*2.5);
 if(k===3)front+=oval(0,0,6,68,'flash',1-t*2.2);
 return back+mid+front;
}
const cells=[],index={};
function cell(content){
 const pos=cells.length;
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="-80 -80 160 160"><defs>${defs}</defs>${content}</svg>`;
 cells.push({input:Buffer.from(svg),left:pos%10*328+4,top:Math.floor(pos/10)*328+4});
}
for(const [i,[id,count]] of Object.entries(counts).entries()){
 index[id]={first:cells.length,count};
 for(let j=0;j<count;j++)cell(burst(j/count,i));
}
cell(oval(0,0,79,79,'light',1));
cell(oval(-10,-6,62,44,'light',.65)+oval(24,4,52,34,'light',.65)+oval(-35,12,43,33,'light',.6));
await sharp({create:{width:3280,height:3280,channels:4,background:'#0000'}}).composite(cells).png().toBuffer()
 .then(input=>sharp(input).resize(1640).webp({quality:89,alphaQuality:96}).toFile(out+'bursts.webp'));
await writeFile(meta+'bursts.json',JSON.stringify(index,null,2)+'\n');
