// Run from the checkout root. The masters are not imported by the app.
import sharp from 'sharp';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {roster,base,pub,meta} from './subjects.mjs';
import {sockets,joints,vector} from './attachments.mjs';
import {publish} from './sheets.mjs';
await Promise.all([pub+'thumb/',meta].map(p=>mkdir(p,{recursive:true})));
const pages={},items={},batches=new Map();
const web='/assets/khong-kich/26.33.0/';
const source=id=>base+'masters/'+id+'.webp';
const raw=n=>({width:n,height:n,channels:4});
const blank=(width,height)=>sharp({create:{width,height,channels:4,background:'#0000'}});
const round=x=>Math.round(x*100000)/100000;
function separate(id,flat,n,organic){
 const layers={flat,core:Buffer.alloc(flat.length),port:Buffer.alloc(flat.length),starboard:Buffer.alloc(flat.length),light:Buffer.alloc(flat.length)};
 const cut=joints[id]??joints[id==='tempest_weakpoint'?'tempest_crown':'']??(organic?[.072,.116,.105,.071]:[.081,.137,.151,.089]);
 for(let y=0;y<n;y++){
  const f=3*y/n,k=Math.floor(f),joint=n*(cut[k]+(cut[k+1]-cut[k])*(f-k));
  for(let x=0;x<n;x++){
   const i=(y*n+x)*4,a=flat[i+3];if(!a)continue;
   const crown=id==='tempest_crown'||id==='tempest_weakpoint';
   const d=crown&&Math.abs(x-n*.5)>n*.058 ? Math.hypot(x-n*.5,(y-n*.5)*1.18)-n*.305 : Math.abs(x+.5-n*.5)-joint;
   // Underlap a few pixels beneath each hinge so changes of angle never open a seam.
   if(d<.019*n)flat.copy(layers.core,i,i,i+4);
   if(d>=0)flat.copy(x<n/2?layers.port:layers.starboard,i,i,i+4);
   const r=flat[i],g=flat[i+1],b=flat[i+2],v=Math.max(r,g,b);
   const emission=Math.min(1,Math.max(0,(v-156)/84))*Math.min(1,(v-Math.min(r,g,b)+15)/97);
   flat.copy(layers.light,i,i,i+3);
   layers.light[i+3]=Math.round(a*emission*Math.min(1,Math.max(0,(12-d)/12)));
  }
 }
 return layers;
}
async function add(id,g,stage){
 const boss=g===7||id==='tempest_weakpoint',hero=g===0,extra=['magneticMine','mirage_helper','shieldPanel','escort_drone'].includes(id);
 const bundle=hero?'aircraft-'+id:id==='escort_drone'?'aircraft-phantom':id==='kamikaze'?'interceptor':'stage-'+stage;
 const n=boss?320:hero?256:id.includes('_ark')||id==='forest_ancient_cocoon'||id==='forest_brood_queen'?192:144;
 const insert=id==='tempest_weakpoint',custom=['escort_drone','shieldPanel'].includes(id),owner=insert?'tempest_crown':id;
 const input=custom?vector(id,320):await readFile(source(owner));
 const image=sharp(input),{width:w,height:h}=await image.metadata();
 const ratio=(hero?.866:boss?.917:.88)*n/Math.max(w,h);
 const width=2*Math.round(w*ratio/2),height=2*Math.round(h*ratio/2),left=(n-width)/2,top=(n-height)/2;
 // The capital sheet faces down. Only the first four stages apply PI in the renderer.
 const inverted=g===7&&stage<=4||insert;
 const plate=await image.rotate(inverted?180:0).resize(width,height,{fit:'fill'}).png().toBuffer();
 const overlays=[{input:plate,left,top}];
 if(insert)overlays.push({input:vector(id,n),left:0,top:0});
 const flat=await blank(n,n).composite(overlays).raw().toBuffer();
 const organic=stage===6||id==='sylva'||id==='riptide';
 const layers=extra||id==='forest_web_node'?{flat}:separate(id,flat,n,organic);
 const info=items[id]={id,kind:hero?'aircraft':boss?'bosses':extra?'helpers':'enemies',owner:hero?id:id==='escort_drone'?'phantom':null,
  stage,bundle,source:custom?base+'attachments.mjs':source(owner),size:n,bounds:[left,top,left+width,top+height],pivot:[.5,.5],
  mode:organic?'fluid':'mechanical',thumb:web+'thumb/'+id+'.webp',frames:{}};
 if(hero)info.mounts=sockets[id].map(([u,v,s])=>({u:round((left+width*u)/n),v:round((top+height*v)/n),width:round(width*s/n)}));
 const batch=batches.get(bundle)??[];batches.set(bundle,batch);
 for(const [name,buf] of Object.entries(layers))batch.push({info,name,buf,n});
}
for(const [g,group] of roster.entries())for(const [i,id] of group.entries())await add(id,g,g===7?i+1:g||null);
await add('escort_drone',8,null);await add('shieldPanel',8,4);await add('tempest_weakpoint',8,2);
for(const [bundle,batch] of batches){
 batch.sort((a,b)=>b.n-a.n);
 let x=0,y=0,row=0,width=0,tiles=[],page=bundle+'.webp';
 const max=bundle==='interceptor'?740:bundle.startsWith('aircraft-')?1300:1880;
 for(const {info,name,buf,n} of batch){
  if(x+n+4>max){y+=row;row=0;x=0;}
  const left=x+2,top=y+2;
  tiles.push({input:buf,raw:raw(n),left,top});
  info.frames[name]={page,rect:[left,top,n,n],orig:[n,n],trim:[0,0,n,n]};
  x+=n+4;width=Math.max(width,x);row=Math.max(row,n+4);
 }
 pages[page]={url:web+page,width,height:y+row,bundle};
 await blank(width,y+row).composite(tiles).webp({quality:94,alphaQuality:100,effort:5}).toFile(pub+page);
}
await writeFile(meta+'registry.json',JSON.stringify({version:'26.33.0',pages,items})+'\n');
await publish(pages,items);
