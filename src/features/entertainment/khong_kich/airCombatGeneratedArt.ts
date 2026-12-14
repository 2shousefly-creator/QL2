
import { loadAircraftExhaustCanvas } from './airCombatExhaustArt';
import { burstKeys,burstUrl,burstCell,burstIndex,type Burst } from './airCombatBursts';
import fleet from '../../../assets/khong-kich/26.33.0/registry.json';
import registryData from '../../../assets/khong-kich/26.25.0/registry.json';
import bindingData from '../../../assets/khong-kich/26.25.0/frame-bindings.json';
import { CLEAN_SKILL_ART } from './airCombatSkillVfxFrames';
import type { AircraftId, EnemyType } from './airCombatTypes';
import type { CombatWorld } from './airCombatRuntime';
import type { AtlasFrame } from './pixi/airCombatPixiTypes';

export interface GeneratedFrame { page: string; rect: number[]; orig: number[]; trim: number[] }
export interface GeneratedSubject {
  id: string; kind: string; owner: string | null; stage: number | null; bundle: string;
  mounts?: {u:number;v:number;width:number}[];
  source: string; size: number; bounds: number[]; pivot: number[];
  mode: 'fluid' | 'mechanical'; thumb: string | null;
  frames: Record<string, GeneratedFrame>;
}
// 26.25 ammunition and utility effects are preserved. Old body pages are never requested.
export const GENERATED_ART = {
  version:fleet.version,
  pages:{...registryData.pages,...fleet.pages},
  items:{...registryData.items,...fleet.items}
} as unknown as {
  version: string; pages: Record<string, {url:string;width:number;height:number;bundle:string}>;
  items: Record<string, GeneratedSubject>;
};
const bindings = bindingData as { frames: Record<string,string>; effects: Record<string,string> };
export const GENERATED_BOSSES = ['leviathan','tempest_crown','stormbreaker_omega','parallax_zero','hive_tyrant','nyxara'] as const;
export const generatedFrameKey = (f: AtlasFrame) => `${f.atlas}:${f.rect.map(v=>Math.round(v*1e6)).join(',')}`;
export const generatedEffectId = (key: string) => burstKeys[key] ? undefined : key==='magneticMine' ? key : bindings.effects[key];
export const generatedFrameId = (f: AtlasFrame) => {
  if(f.generated)return f.generated;
  return bindings.frames[generatedFrameKey(f)];
};
const bodyFrames = new Map<string,AtlasFrame>();
export function generatedFrame(id:string): AtlasFrame {
  let frame = bodyFrames.get(id);
  if (!frame) {
    frame = {atlas:'generated',rect:[0,0,1,1],generated:id};
    bodyFrames.set(id,frame);
  }
  return frame;
}
export const generatedEnemyId = (type:EnemyType,world?:CombatWorld) => type==='boss'
  ? GENERATED_BOSSES[(world?.stageId||1)-1] : type;
export const generatedPortrait = (id:string) => GENERATED_ART.items[id]?.thumb;

/** Stage 4 clones share their owner's bundle; Solo loads both owners before unpausing. */
export function generatedBundles(world?:CombatWorld):Set<string> {
  const owners=new Set<AircraftId>(world?[world.aircraft.aircraftId]:Object.keys(GENERATED_ART.items).filter(id=>GENERATED_ART.items[id].kind==='aircraft') as AircraftId[]);
  const opponent=(world?.duelOpponent??world?.mirage?.mirror)?.context.world;
  if(opponent)owners.add(opponent.aircraft.aircraftId);
  for(const ally of world?.hive?.allies??[])owners.add(ally.world.aircraft.aircraftId);
  // Mirage can summon a different owner later; its roster is preloaded atomically.
  if(world?.mirage)for(const item of Object.values(GENERATED_ART.items))if(item.kind==='aircraft')owners.add(item.id as AircraftId);
  const result=new Set(['shared',...Array.from(owners,id=>`aircraft-${id}`)]);
  if(!world||(!world.duel&&world.stageId<=2))result.add('interceptor');
  if(!world)for(let n=1;n<=6;n++)result.add('stage-'+n);
  else if(!world.duel&&world.stageId<=4)result.add('stage-'+world.stageId);
  return result;
}

export function requiredPages(bundles:Set<string>){
  const pages=new Set<string>();
  for(const item of Object.values(GENERATED_ART.items)){
    if(!bundles.has(item.bundle)||CLEAN_SKILL_ART[item.id])continue;
    for(const frame of Object.values(item.frames))pages.add(frame.page);
  }
  return Object.entries(GENERATED_ART.pages).filter(([key])=>pages.has(key));
}
const canvasPages=new Map<string,HTMLImageElement>();
const canvasTints=new Map<string,HTMLCanvasElement>();
export async function loadGeneratedCanvas(world?:CombatWorld) {
  const bundles=generatedBundles(world);
  await loadAircraftExhaustCanvas(bundles);
  const needed=requiredPages(bundles);
  for(const key of canvasPages.keys())if(GENERATED_ART.pages[key]&&!needed.some(([page])=>page===key))canvasPages.delete(key);
  canvasTints.clear();
  const burst=new Image();burst.src=burstUrl;canvasPages.set(burstUrl,burst);await burst.decode();
  await Promise.all(needed.map(async([key,p])=>{
    let image=canvasPages.get(key);
    if(!image){image=new Image();image.src=p.url;canvasPages.set(key,image);}
    await image.decode();
  }));
  await Promise.all([...new Set(Object.values(CLEAN_SKILL_ART).map(a=>a.url))].map(async url=>{
    let image=canvasPages.get(url);
    if(!image){image=new Image();image.src=url;canvasPages.set(url,image);}
    await image.decode();
  }));
}
/** New raster pose on Canvas; the authoritative caller retains all positions and timing. */
export function paintGeneratedCanvas(ctx:CanvasRenderingContext2D,id:string,x:number,y:number,width:number,height:number,rotation=0,alpha=1,anchorX=.5,tint=0xffffff) {
  const lamp=id.endsWith(':light'),subject=GENERATED_ART.items[lamp?id.slice(0,-6):id];
  const clean=CLEAN_SKILL_ART[id],f=subject?.frames[lamp?'light':'flat'];
  if(!clean&&!f)return false;
  const image=canvasPages.get(clean?.url??f.page);
  if(!image?.complete||!image.naturalWidth)return false;
  let [sx,sy,sw,sh]=clean?.rect??f.rect;
  if(clean){
    const right=Math.round((sx+sw)*image.naturalWidth),bottom=Math.round((sy+sh)*image.naturalHeight);
    sx=Math.round(sx*image.naturalWidth);sy=Math.round(sy*image.naturalHeight);sw=right-sx;sh=bottom-sy;
  }
  ctx.save();ctx.translate(x,y);ctx.rotate(rotation);ctx.globalAlpha*=alpha;
  if(tint===0xffffff)ctx.drawImage(image,sx,sy,sw,sh,-width*anchorX,-height/2,width,height);
  else {
    const key=id+':'+tint;let tile=canvasTints.get(key);
    if(!tile){
      tile=document.createElement('canvas');tile.width=sw;tile.height=sh;
      const c=tile.getContext('2d')!;c.drawImage(image,sx,sy,sw,sh,0,0,sw,sh);
      c.globalCompositeOperation='multiply';c.fillStyle='#'+tint.toString(16).padStart(6,'0');c.fillRect(0,0,sw,sh);
      c.globalCompositeOperation='destination-in';c.drawImage(image,sx,sy,sw,sh,0,0,sw,sh);
      if(canvasTints.size>=128)canvasTints.delete(canvasTints.keys().next().value!);canvasTints.set(key,tile);
    }
    ctx.drawImage(tile,-width*anchorX,-height/2,width,height);
  }
  ctx.restore();return true;
}

export function paintBurstCanvas(ctx:CanvasRenderingContext2D,key:Burst,t:number,x:number,y:number,size:number,reduced:boolean){
  const sheet=canvasPages.get(burstUrl);if(!sheet||t>=1)return;
  const [sx,sy,w,h]=burstCell(burstIndex(key,t,reduced));
  ctx.save();ctx.globalAlpha=(reduced?.72:1)*Math.min(1,(1-t)*6);
  ctx.drawImage(sheet,sx,sy,w,h,x-size/2,y-size/2,size,size);ctx.restore();
}
