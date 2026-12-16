import type { Application, Sprite, Texture } from 'pixi.js';
import { heroArt, enemyArt } from './art';
import type { CombatUnit } from './model';

export interface Actor {
  unit:CombatUnit; x:number; y:number; size:number;
  dx:number; dy:number; tilt:number; stretch:number; opacity:number;
}
interface Picture { img:HTMLImageElement; failed:boolean }
type Painting={ actor:Actor; img:HTMLImageElement };
type Accelerated={ render: (w:number,h:number,r:number,figures:Painting[])=>void; release:()=>void };

// One texture cache per encounter. No loader-global aliases: another game may
// unload its resources concurrently, and retries must not retain previous poses.
async function webgl(host:HTMLElement, lost:()=>void, alive:()=>boolean):Promise<Accelerated|undefined>{
  const pixi=await import('pixi.js');
  if(!alive())return;
  const app:Application= new pixi.Application();
  const pictures=new Map<HTMLImageElement,Texture>();
  const sprites:Sprite[]=[];
  let canvas:HTMLCanvasElement|undefined;
  let disposed=false;
  function release() {
    if(disposed)return;
    disposed=true;
    canvas?.removeEventListener('webglcontextlost',lost);
    canvas?.remove();
    try {
      if(app.renderer)app.destroy({removeView:true},{children:true,texture:false,textureSource:false});
      else app.stage?.destroy({children:true});
    } catch { /* a driver may discard the context before teardown */ }
    for (const tex of pictures.values()) {
      try {if(!tex.destroyed)tex.destroy(true);} catch { /* context already lost */ }
    }
    pictures.clear();
  }
  try {
    await app.init({ preference:'webgl',width:32,height:32,autoStart:false,backgroundAlpha:0,antialias:false,resolution:1 });
    if(!alive()){release();return;}
    canvas=app.canvas as HTMLCanvasElement;
    canvas.style.cssText='position:absolute;inset:0;display:block;width:100%;height:100%;pointer-events:none';
    canvas.addEventListener('webglcontextlost',lost);
    host.appendChild(canvas);
    return {release,render:(w,h,r,figures)=>{
      if(disposed)return;
      if(app.renderer.width!==Math.round(w*r)||app.renderer.height!==Math.round(h*r)){
        app.renderer.resize(Math.round(w*r),Math.round(h*r));
      }
      app.stage.scale.set(r);
      figures.forEach(({actor:a,img},i)=>{
        let texture=pictures.get(img);
        if(!texture){
          // Decode the inline SVG at a fixed resolution so SVG rasterization
          // and cross-origin quirks never affect subsequent GPU draws.
          const sheet=document.createElement('canvas');
          sheet.width=sheet.height=256;
          const ctx=sheet.getContext('2d');
          if(!ctx)throw new Error('Canvas unavailable');
          ctx.drawImage(img,0,0,256,256);
          texture=pixi.Texture.from(sheet,true);
          pictures.set(img,texture);
        }
        let sprite=sprites[i];
        if(!sprite){
          sprite=new pixi.Sprite(texture);
          sprite.anchor.set(.5,.92);
          sprites.push(sprite);app.stage.addChild(sprite);
        }
        sprite.visible=true;
        sprite.texture=texture;
        sprite.width=a.size;
        sprite.height=a.size*a.stretch;
        sprite.position.set(a.x+a.dx,a.y+a.dy);
        sprite.rotation=a.tilt;
        sprite.alpha=a.opacity;
      });
      for(let i=figures.length;i<sprites.length;i++)sprites[i].visible=false;
      app.render();
    }};
  } catch(e) { release();throw e; }
}

export function createActors(host:HTMLElement, ready:()=>void) {
  const cache=new Map<string,Picture>();
  const fallback=document.createElement('canvas');
  fallback.style.cssText='position:absolute;inset:0;display:block;width:100%;height:100%;pointer-events:none';
  const ctx=fallback.getContext('2d');
  host.appendChild(fallback);
  let gpu:Accelerated|undefined;
  let ended=false,failed=false;
  function useFallback() {
    failed=true;
    const previous=gpu;
    gpu=undefined;
    fallback.style.visibility='visible';
    previous?.release();
    if(!ended)ready();
  }
  if(typeof WebGLRenderingContext!=='undefined'){
    void webgl(host,useFallback,()=>!ended&&!failed).then(renderer=>{
      if(!renderer)return;
      if(ended||failed){renderer.release();return;}
      gpu=renderer; ready();
    }).catch(()=>{ if(!ended)useFallback(); });
  }
  function image(unit:CombatUnit,pose:CombatUnit['pose']) {
    const key=unit.side+unit.id+pose;
    let picture=cache.get(key);
    if(!picture){
      const img=new Image();
      const value:Picture={img,failed:false};
      img.onload=()=>{if(!ended)ready();};
      img.onerror=()=>{value.failed=true;};
      img.src=unit.side==='hero'?heroArt(unit.id,pose):enemyArt(unit.id,pose);
      cache.set(key,value);picture=value;
    }
    return !picture.failed&&picture.img.complete&&picture.img.naturalWidth>0?picture.img:undefined;
  }
  function paint(w:number,h:number,r:number,actors:Actor[]) {
    const figures:Painting[]=[];
    for(const actor of actors){
      const idle=image(actor.unit,'idle');
      const img=actor.unit.pose==='idle'?idle:(image(actor.unit,actor.unit.pose)??idle);
      if(img)figures.push({actor,img});
    }
    if(gpu){
      try {gpu.render(w,h,r,figures);fallback.style.visibility='hidden';return;}
      catch {useFallback();}
    }
    if (!ctx) return;
    if (fallback.width!==Math.round(w*r)||fallback.height!==Math.round(h*r)){
      fallback.width=Math.round(w*r);
      fallback.height=Math.round(h*r);
    }
    ctx.setTransform(r,0,0,r,0,0);
    ctx.clearRect(0,0,w,h);
    for(const {actor:a,img} of figures){
      ctx.save();ctx.translate(a.x+a.dx,a.y+a.dy);ctx.rotate(a.tilt);ctx.scale(1,a.stretch);ctx.globalAlpha=a.opacity;
      ctx.drawImage(img,-a.size*.5,-a.size*.92,a.size,a.size);ctx.restore();
    }
  }
  return {paint,release(){
    ended=true;
    for(const {img} of cache.values()){img.onload=null;img.onerror=null;}
    cache.clear();gpu?.release();fallback.remove();
  }};
}
