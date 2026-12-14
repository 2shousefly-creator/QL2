import {contour} from './masks.mjs';
// Optional import step for new artwork. The cleaned, editable masters are in masters/.
// node art/khong-kich/26.33.0/extract.mjs <group 0..7> <raw PNG sheet>
import {mkdir} from 'node:fs/promises';
import sharp from 'sharp';
import {roster,base} from './subjects.mjs';
const g=Number(process.argv[2]),src=process.argv[3],dir=base+'masters/';
await mkdir(dir,{recursive:true});
const {width:w,height:h}=await sharp(src).metadata();
const edges=(size,n)=>Array.from({length:n+1},(_,i)=>Math.round(i*size/n));
const [xs,ys]=[
 [[0,419,833,1254],[0,382,778,1254]],
 [[0,394,724,1100,1448],[0,282,656,1086]],
 [[0,314,627,941,1254],[0,290,573,856,1254]],
 [[0,313,626,940,1254],[0,283,565,835,1254]],
 [[0,314,627,941,1254],[0,313,626,940,1254]],
 [[0,315,628,941,1254],[0,279,570,846,1175]],null,[[14,524,1032,1522],[7,484,974]]
][g]??[edges(w,g===7?3:4),edges(h,g===7?2:4)];
const clamp=x=>Math.min(255,Math.max(0,Math.round(x)));
function matte(d,W,H,index){
 const len=W*H,seed=new Uint8Array(len),labels=new Int32Array(len),queue=new Int32Array(len);
 const rgb=(i)=>d[i*4]*.36+d[i*4+1]*.48+d[i*4+2]*.16;
 const alpha=d[3]===0&&d[(len-1)*4+3]===0;
 const fringe=g===4||g===2?3:1;
 // Use local contrast to separate dark painted recesses from the background.
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const i=y*W+x,c=i*4;
  if(x<fringe||y<fringe||x>=W-fringe||y>=H-fringe)continue;
  const v=rgb(i),e=Math.max(Math.abs(v-rgb(i+1)),Math.abs(v-rgb(i-1)),Math.abs(v-rgb(i+W)),Math.abs(v-rgb(i-W)))||0;
  if(alpha)seed[i]=clamp((d[c+3]-46)*1.29);
  else if(g===4||g===3||g===2||g===7)seed[i]=clamp(Math.max((e-(g===3?12:7))*27,(v-(g===2?60:93))*9));
  else seed[i]=clamp(Math.max((e-3.5)*46,(v-37)*18,(d[c]-d[c+2]-32)*8));
 }
 // Connected material islands retain detached shards, discard compression dust.
 const blobs=[0],shine=[0];let largest=0;
 for(let i=0;i<len;i++){
  if(labels[i]||seed[i]<58)continue;
  const label=blobs.length;
  let tail=1;queue[0]=i;labels[i]=label;
  for(let head=0;head<tail;head++){
   const p=queue[head];
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    const q=p+dy*W+dx;
    if(!labels[q]&&seed[q]>=58){labels[q]=label;queue[tail++]=q;}
   }
  }
  let peak=0;
  for(let j=0;j<tail;j++)peak=Math.max(peak,rgb(queue[j]));
  shine.push(peak);blobs.push(tail);largest=Math.max(largest,tail);
 }
 for(let i=0;i<len;i++)if(!labels[i]||blobs[labels[i]]<Math.max(52,largest*.003)||
   g===1&&blobs[labels[i]]<largest*.04||g===2&&shine[labels[i]]<158||
   g===3&&blobs[labels[i]]<largest*.061&&d[4*i+2]>d[4*i]+30||
   g===4&&shine[labels[i]]<164)seed[i]=0;
 // Close small holes in plate surfaces. Keep true negative space and open rings.
 if(!alpha){
  const density=(mask)=>{const a=new Int32Array(len);for(let y=1;y<H;y++)for(let x=1;x<W;x++){
   const i=y*W+x;a[i]=a[i-1]+a[i-W]-a[i-W-1]+(mask[i]>48?1:0);
  }return a;};
  const a=density(seed);
  for(let y=4;y<H-4;y++)for(let x=4;x<W-4;x++){
   const i=y*W+x;
   for(const r of [2,4,8,13]){
    if(x<=r||x>=W-r||y<=r||y>=H-r)break;
    const area=a[i+r*W+r]-a[i+r*W-r]-a[i-r*W+r]+a[i-r*W-r];
    if(area>4*r*r*(r===2?.38:.48)){seed[i]=255;break;}
   }
  }
 }
 for(let i=0;i<len;i++){const x=i%W,y=Math.floor(i/W);
  if(g===1&&index===3&&Math.abs(x-164)>59)seed[i]=0;
  if(g===2&&((index===6&&Math.abs(x-157)>105)||(index===2&&y<74&&x>248)||(index===9&&y>215&&x<76)||(index===15&&y>327)))seed[i]=0;
  if(g===3&&index===10&&Math.abs(x-158)<100&&y>85&&y<207)seed[i]=255;
  if(g===3&&index===0&&y<62&&(x<98||x>215))seed[i]=0;
  if(g===4&&index===3&&x>256&&y<159)seed[i]=0;
  if(g===2&&(x<5||x>=W-5||y<4||y>=H-4))seed[i]=0;
  if(g===3&&index===12&&y>313&&x>180)seed[i]=0;
  d[i*4+3]=seed[i];}
}
for(const [i,id] of roster[g].entries()){
 const col=i%(xs.length-1),row=Math.floor(i/(xs.length-1));
 let left=xs[col],top=ys[row],width=xs[col+1]-left,height=ys[row+1]-top;
 if(g===7){width=[490,488,490][col];height=row===0?458:490;}
 if(g===3)height-=[26,21,22,20,22,22,7,20,22,36,24,18,47,94,41,32][i];
 if(g===4)height-=[31,19,24,9,34,20,16,23,24,8,19,18,12,12,7,0][i];
 const raw={width,height,channels:4};
 const buf=await sharp(src).extract({left,top,width,height}).ensureAlpha().raw().toBuffer();
 if(g===5||g===6&&i<12||g===7){
  const mask=await sharp(contour(g,i,width,height,left,top)).ensureAlpha().raw().toBuffer();
  for(let p=0;p<width*height;p++){
    const j=4*p,x=p%width,y=Math.floor(p/width),r=buf[j],green=buf[j+1],b=buf[j+2],v=Math.max(r,green,b);
    let a=mask[j+3];
    if(g===5&&x>6&&y>2&&x<width-6&&y<height-2){
      // Neutral smoke is outside the hot enamel. Protect the emerald repair arms.
      if(Math.abs(r-b)<23&&v>65&&i!==5)a*=clamp(255-(v-65)*6)/255;
    }
    if(g===6&&i===8&&(x<17||x>width-17||y<24)){
      if(y<.23*Math.abs(x-width/2)||x<Math.max(0,23-y*.32)||width-x<Math.max(0,23-y*.32))a=0;
    }
    if(g===7){
      if(i===5&&Math.abs(x-251)>203&&y<54&&y<Math.abs(x-251)-203)a=0;
      if(i===3&&Math.abs(x-249)/31+Math.abs(y-193)/53<1)a=0;
      if(i===1||i===5||i===4||i===3){
        const lum=r*.38+green*.45+b*.17;
        if(lum<54&&b>r&&green>r*.92)a*=clamp((lum-25)*10)/255;
      }
    }
    buf[j+3]=Math.round(a);
  }
 }else if(g===6){
   for(let p=0;p<width*height;p++){
    const j=4*p,dx=(p%width)-width/2,dy=Math.floor(p/width)-height*.45;
    buf[j+3]=((i===12&&dx*dx/8100+dy*dy/19200<1)||(i===13&&dx*dx+dy*dy<930))?255:clamp((buf[j+2]-buf[j+1]-12)*7)*clamp((buf[j+2]-64)*3)/255;
   }
 }else matte(buf,width,height,i);
 const result=sharp(buf,{raw}).trim({threshold:14,background:'#0000'});
 await result.webp({quality:95,alphaQuality:100,effort:5}).toFile(dir+id+'.webp');
}
