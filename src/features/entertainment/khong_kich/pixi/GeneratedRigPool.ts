import { Container, Graphics, Rectangle, Sprite } from 'pixi.js';
import { generatedTextureRig, type RigTexture } from './GeneratedArtTextures';
import { combatGraphicsQuality } from '../airCombatGraphics';

export interface RigPose {
 charge?:number; recoil?:number; phase?:number; hit?:number; progress?:number;
 damage?:number; elite?:boolean; bank?:number; entrance?:number;
}
const poses=new WeakMap<Sprite,RigPose>();
export const setGeneratedRigPose=(sprite:Sprite,pose:RigPose)=>poses.set(sprite,pose);
const rest:RigPose={};
interface Joint { part:Sprite; side:number; pivot:number }
interface Rig { root:Container; parts:Joint[]; light:Sprite; art:RigTexture; scars?:Graphics; reflection?:Sprite }
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const isCrown=(id:string)=>id==='tempest_crown'||id==='tempest_weakpoint';

/** Local coordinates only. The renderer owns world position, reflection, heading and clock. */
export class GeneratedRigPool {
 private root=new Container();
 private live=new Map<number,Rig>();
 private free:Rig[]=[];
 private seen=new Set<number>();
 private breaking:{rig:Rig;at:number;alpha:number}[]=[];
 private now=0;
 constructor(parent:Container,private limit=96){parent.addChild(this.root);}
 begin(now=0,_reduced=true){this.now=now;this.seen.clear();}
 shatter(id:number,now:number,reduced:boolean){
  const rig=this.live.get(id);if(!rig||reduced)return;
  this.live.delete(id);
  this.breaking.push({rig,at:now,alpha:rig.root.alpha});
 }
 private create(art:RigTexture):Rig {
  const root=new Container(),n=art.subject.size,boss=art.subject.kind==='bosses';
  root.boundsArea=new Rectangle(-n*.65,-n*.65,n*1.3,n*1.3);
  let reflection:Sprite|undefined,scars:Graphics|undefined;
  if(art.subject.id==='parallax_zero'){
   reflection=new Sprite(art.layers.flat);reflection.anchor.set(.5);reflection.tint=0xae68de;
   root.addChild(reflection);
  }
  const parts=['port','starboard','core'].map((name,i)=>{
   const part=new Sprite(art.layers[name]),side=i===0?-1:i===1?1:0;
   const pivot=side*n*(isCrown(art.subject.id)?0:.11);
   part.anchor.set(.5+pivot/n,.5);root.addChild(part);
   return {part,side,pivot};
  });
  const light=new Sprite(art.layers.light);light.anchor.set(.5);light.blendMode='add';root.addChild(light);
  if(boss){
   scars=new Graphics();
   scars.moveTo(-n*.22,-8).lineTo(-n*.15,9).lineTo(-n*.17,26).lineTo(-n*.095,49)
    .moveTo(n*.22,-36).lineTo(n*.14,-12).lineTo(n*.18,-2).lineTo(n*.11,13).stroke({width:6,color:0x211424});
   scars.moveTo(-n*.22,-8).lineTo(-n*.15,9).lineTo(-n*.17,26).lineTo(-n*.095,49).stroke({width:2,color:0xffad58});
   root.addChild(scars);
  }
  this.root.addChild(root);return {root,parts,light,art,scars,reflection};
 }
 draw(id:number,sprite:Sprite,now:number,reduced:boolean):boolean {
  const art=generatedTextureRig.get(sprite.texture);
  if(!art||!sprite.visible||sprite.alpha<=0)return false;
  const {size:n,kind,id:key}=art.subject,quality=combatGraphicsQuality();
  const hero=kind==='aircraft',boss=kind==='bosses',important=boss||hero;
  if(!important&&(Math.max(sprite.width,sprite.height)<28||quality==='low'))return false;
  let rig=this.live.get(id);
  if(rig&&rig.art!==art){rig.root.visible=false;this.free.push(rig);this.live.delete(id);rig=undefined;}
  if(!rig){
   if(this.live.size>=this.limit&&!important)return false;
   const index=this.free.findIndex(r=>r.art===art);
   rig=index>=0?this.free.splice(index,1)[0]:this.create(art);this.live.set(id,rig);
  }
  this.seen.add(id);
  const pose=poses.get(sprite)??rest,animated=!reduced&&quality!=='low';
  const charge=clamp(pose.charge??0),phase=pose.phase??1,bank=pose.bank??0,damage=pose.damage??0;
  const crown=isCrown(key),omega=key==='stormbreaker_omega',parallax=key==='parallax_zero';
  const clock=now+(Math.abs(id)%17)*.13;
  const rate=key==='terra'?1.45:pose.elite?3.8:art.subject.mode==='fluid'?5:2.7;
  const beat=animated?Math.sin(clock*rate):0;
  const {root,light,reflection,scars}=rig;
  root.visible=true;root.position.copyFrom(sprite.position);root.rotation=sprite.rotation;
  root.blendMode=sprite.blendMode;root.filters=sprite.filters;
  root.scale.set(sprite.width/n,sprite.height/n);root.alpha=sprite.alpha;root.tint=sprite.tint;
  const x=(.5-sprite.anchor.x)*n,y=(.5-sprite.anchor.y)*n;
  for(const {part,side,pivot} of rig.parts){
   const wing=side!==0;
   const deployment=animated&&wing?(charge*.009+(phase-1)*.0018):0;
   const amplitude=hero?key==='sylva'?.049:key==='riptide'?.04:.012:pose.elite?.055:omega?.047:.023;
   part.position.set(x+pivot+side*n*deployment,y+(wing&&animated?(pose.recoil??0)*n*.014:0));
   part.rotation=side*(crown?.108*beat:amplitude*beat+deployment+bank*side*.044);
   part.scale.set(1-(wing?Math.max(0,bank*side)*.094:0),1);
   part.tint=wing&&bank*side>.12?0xcdd6ed:0xffffff;
   part.alpha=1;
   if(animated&&parallax&&wing)part.y+=side*beat*n*.016;
  }
  if(reflection){reflection.x=beat*n*.037;reflection.alpha=animated?.24:0;}
  if(scars)scars.alpha=clamp((damage-.21)*1.45);
  light.position.set(x,y);light.scale.set(1);
  light.alpha=!animated?.11:Math.min(.65,.18+charge*.18+(pose.hit??0)*.12+(phase-1)*.036+beat*(key==='terra'?.14:.07)+(1-(pose.entrance??1))*.22);
  sprite.renderable=false;return true;
 }
 end(){
  for(let i=this.breaking.length-1;i>=0;i--){
   const entry=this.breaking[i],{rig}=entry,{id,size,kind}=rig.art.subject;
   const boss=kind==='bosses',crown=isCrown(id),omega=id==='stormbreaker_omega',parallax=id==='parallax_zero';
   const t=clamp((this.now-entry.at)/(boss?.82:.38)),split=clamp((t-(boss?.24:0))*(boss?1.5:1));
   rig.root.alpha=entry.alpha*clamp((1-t)*2.4);
   if(rig.reflection)rig.reflection.alpha=clamp(1-5*t)*.52;
   if(rig.scars)rig.scars.alpha=1-t;
   rig.light.alpha=omega?1-t:clamp(1.15-t*1.55);
   rig.light.scale.set(omega?1-t*.88:1);
   for(const {part,side,pivot} of rig.parts){
    part.x=pivot+side*size*split*(crown?.31:omega?.11:.2);
    part.y=size*(side===0?-.06:side===1?.14:-.17)*split*split;
    part.rotation=side*split*(crown?(side===1?1.53:.85):parallax?1.05:.53);
    part.alpha=side?clamp((1-t)*1.63):clamp((.88-t)*3);
    if(!side&&id==='leviathan')part.tint=0xff8952;
   }
   if(t>=1){rig.root.visible=false;this.free.push(rig);this.breaking.splice(i,1);}
  }
  for(const [id,rig] of this.live)if(!this.seen.has(id)){rig.root.visible=false;this.live.delete(id);this.free.push(rig);}
  while(this.free.length>this.limit)this.free.shift()!.root.destroy({children:true});
 }
 destroy(){this.root.destroy({children:true});this.live.clear();this.free.length=0;this.breaking.length=0;}
}
