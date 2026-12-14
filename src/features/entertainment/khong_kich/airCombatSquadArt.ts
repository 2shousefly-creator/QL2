import { GENERATED_ART, generatedEnemyId } from './airCombatGeneratedArt';
import type { HiveFrame,HivePainter } from './airCombatHiveArt';
import type { CombatWorld,EnemyEntity } from './airCombatRuntime';
import { combatGraphicsQuality } from './airCombatGraphics';
import { burstCell,burstUrl } from './airCombatBursts';
import { paintWeather } from './airCombatWeather';
import { isElite } from './airCombatWaves';

const layers=new Map<string,Record<string,HiveFrame>>();
function parts(id:string) {
 let result=layers.get(id);
 if(!result){
  result={};
  for(const [key,f] of Object.entries(GENERATED_ART.items[id].frames)){
   const page=GENERATED_ART.pages[f.page],[x,y,w,h]=f.rect;
   result[key]={url:page.url,rect:[x/page.width,y/page.height,w/page.width,h/page.height]};
  }
  layers.set(id,result);
 }
 return result;
}
export const squadPage=(stage:number)=>GENERATED_ART.pages['stage-'+stage+'.webp'].url;
const brushes=[98,99].map(i=>({url:burstUrl,rect:burstCell(i).map(x=>x/1640)}));
export function squadWeather(w:CombatWorld,p:HivePainter,reduced:boolean){
 if (w.stageId===5 && !reduced && combatGraphicsQuality()!=='low') {
  for (const side of [-1,1]) {
   const x=180+side*169;
   p.line(x,0,x,640,19,0x140f19,.24);
   p.line(x-side*10,0,x-side*10,640,1.5,0xe4aa6a,.23);
   for(let i=0;i<14;i++){
    const y=((i*52+w.elapsed*22)%728)-44;
    p.line(x-8,y,x+8,y+4,4,0x081524,.45);
    p.line(x-8,y+2,x+8,y+6,1,0xffb66d,.32);
   }
  }
 }
 paintWeather(w,(i,x,y,width,height,angle,alpha,color)=>p.sprite(brushes[i-98],x,y,width,height,angle,alpha,false,false,color),reduced);
}
const cadence:Record<string,number>={
 swarm_needler:21,razor_glider:9,aegis_beetle:4,siege_spitter:6,signal_weaver:8,repair_wasp:19,
 razor_marshal:11,aegis_regent:3,bombard_prelate:4,disruptor_monarch:7,forge_matron:5,brood_ark:2.6,crucible_ark:1.4,
 forest_mantis:7,forest_stinger:28,forest_fae_moth:12,forest_acid_bat:10,forest_web_spider:6,forest_spirit_firefly:19,
 forest_mantis_lord:4,forest_moth_queen:6,forest_bat_lord:5,forest_weaver_matriarch:3,forest_firefly_ancient:8,
 forest_brood_queen:4,forest_ancient_cocoon:1.8,nyxara:3.2,hive_tyrant:4.3
};
const clamp=(t:number)=>Math.min(1,Math.max(0,t));
function wing(p:HivePainter,f:HiveFrame,x:number,y:number,size:number,heading:number,side:number,open:number,spread:number,alpha=1){
 // Rotate each detached plate about its root, then transform the whole assembly.
 const hinge=side*size*.112,a=side*open;
 const u=hinge*(1-Math.cos(a))+side*spread,v=-hinge*Math.sin(a);
 p.sprite(f,x+u*Math.cos(heading)-v*Math.sin(heading),y+v*Math.cos(heading)+u*Math.sin(heading),size,size,heading+a,alpha);
}
export function paintSquadHull(w:CombatWorld,p:HivePainter,e:EnemyEntity,size:number,reduced:boolean){
 const id=generatedEnemyId(e.type,w),art=parts(id),now=w.elapsed,boss=e.type==='boss',f=e.forest;
 const heading=f?e.airframeRotation??0:0,quality=combatGraphicsQuality(),animate=!reduced&&quality!=='low'&&e.stun<=0;
 const exposed=!!e.hive?.coreOpen,damage=1-e.hp/e.maxHp;
 const phase=boss?w.bossPhase:1,entrance=boss?clamp(e.age/.8):1;
 const shifting=!!f&&boss&&now>=f.phaseAt&&now<f.phaseAt+1.6;
 const casting=!!f&&now<f.castUntil;
 const cast=shifting?Math.sin(Math.PI*(now-f!.phaseAt)/1.6):casting?
  Math.sin(Math.PI*clamp((now-f!.castAt)/Math.max(.01,f!.castUntil-f!.castAt))):0;
 const beat=animate?Math.sin(now*(cadence[id]??5)+e.id*.73):0;
 if(boss){
  p.sprite(brushes[0],e.x+4,e.y+9,size*1.3,size*1.12,0,.57,false,false,0x030514);
  p.sprite(brushes[0],e.x,e.y,size*1.45,size*1.2,0,.12+(reduced?0:1-entrance)*.46,true,false,f?0xdba7fe:0xff9032);
 }
 if(!art.core||!animate||quality==='medium'&&!isElite(e.type)&&size<39){
  p.sprite(art.flat,e.x,e.y,size,size,heading,1);
 }else{
  const organic=f&&!id.includes('cocoon'),flap=organic?.107:id==='brood_ark'?.047:id==='crucible_ark'?.018:.054;
  const gesture=shifting?.17:!casting?0:[.14,-.09,.052][f!.castKind%3];
  const spread=(exposed?.015:0)*size+(boss?cast*.012*size:0);
  const roll=casting&&f!.castKind%3===1?cast*.085:0;
  wing(p,art.port,e.x,e.y,size,heading,-1,beat*flap+cast*gesture+roll,spread);
  wing(p,art.starboard,e.x,e.y,size,heading,1,beat*flap+cast*gesture-roll,spread);
  p.sprite(art.core,e.x,e.y,size,size,heading);
 }
 if(art.light&&(boss||exposed||casting||quality==='high'&&animate))
  p.sprite(art.light,e.x,e.y,size,size,heading,reduced?.1:Math.min(.72,.16+beat*.09+phase*.036+cast*.28+(exposed?.2:0)),true);
 if(boss&&damage>.22){
  const x=e.x-size*.19,y=e.y+size*.04;
  p.line(x,y,x+7,y-10,1.8,0x221824,.8);p.line(x+7,y-10,x+4,y-16,1.4,0xffc490,damage);
  if(animate)for(let i=0;i<(quality==='high'?3:1);i++){
   const t=(now*1.3+i*.33)%1;
   p.sprite(brushes[1],x+beat*2,y-t*34,19+t*19,18+t*19,0,(1-t)*damage,false,false,0x393046);
  }
 }
}

// Presentation clock continues through the existing result delay even if combat time has stopped.
export class SquadDebris {
 private last=0;
 private age=1;
 private x=0; private y=0; private size=0;
 draw(w:CombatWorld,p:HivePainter,dt:number,reduced:boolean){
  this.age+=dt;
  for(const event of w.visualEvents)if(event.id>this.last){
   this.last=event.id;
   if(event.kind==='explosion'&&event.killTier==='boss'){
    this.x=event.x;this.y=event.y;this.age=0;
    this.size=w.stageId===6?180:Math.min(192,Math.max(160,event.size*2.8/3));
   }
  }
  if(reduced||this.age>=.82||combatGraphicsQuality()==='low')return;
  const {x,y,size}=this,t=this.age/.82,forest=w.stageId===6,art=parts(generatedEnemyId('boss',w));
  const split=clamp((t-.23)*1.6),fade=clamp((1-t)*2);
  for(let side=-1;side<=1;side+=2){
   const a=split*(side===1?.83:.62);
   wing(p,side===1?art.starboard:art.port,x,y+split*size*.17,size,0,side,a,split*size*.21,fade);
   if(forest){
    if(t<.3)p.line(x+side*18,y,x+side*size*(.37-t),y+37,1,0xc9faff,1-t/.3);
    for(let i=0;i<6;i++)p.sprite(brushes[0],x+side*size*split*(i+2)/14,y+Math.sin(i*4)*split*72,7,7,0,split*fade,true,false,0xffd2fd);
   }else for(let i=0;i<3;i++)p.sprite(brushes[0],x+side*(i+1)*14,y-18+i*11,19,19,0,clamp(1+i*.35-t*3),true,false,0xffb93e);
  }
  p.sprite(art.core,x,y,size,size,0,clamp((.73-t)*3));
  p.sprite(art.light,x,y,size,size,0,clamp(1-t*3),true);
 }
}
