import { Graphics } from 'pixi.js';
import type { CombatWorld } from '../airCombatRuntime';
import type { getPlayerAirframe } from '../airCombatArtwork';
import { combatGraphicsQuality } from '../airCombatGraphics';

/** One local graphic per pilot, transformed with the chassis. Never writes a particle to the world. */
export class AirframeAccents extends Graphics {
 paint(w:CombatWorld,pose:ReturnType<typeof getPlayerAirframe>,reduced:boolean,opponent:boolean,visible:boolean){
  this.clear();this.visible=visible;
  if(!visible)return;
  const {x,y,bank,rotation,scale}=pose,now=w.elapsed;
  this.position.set(x,y);this.rotation=rotation;this.scale.set(scale);
  const ally=!!w.hiveHost,wingman=ally||!!w.hive;
  if(opponent||wingman){
   const color=opponent?0xff8596:ally?0x7ddfe9:0xfff5ac;
   this.moveTo(-5,-21).lineTo(0,-24).lineTo(5,-21).stroke({width:1.4,color,alpha:.86});
   if(!ally&&!opponent)this.moveTo(-3,-18).lineTo(0,-20).lineTo(3,-18).stroke({width:1.25,color});
  }
  const q=combatGraphicsQuality();
  if(reduced||ally||q==='low')return;
  const count=q==='high'&&!wingman?3:1;
  switch(w.aircraft.aircraftId){
   case 'black_eagle':
    if(Math.abs(bank)>.08)for(let i=-1;i<=1;i+=2)this.moveTo(14*i,17).lineTo(14*i-bank*4,26).stroke({width:.65,color:0xbaefff,alpha:Math.abs(bank)*.57});
    break;
   case 'breaker':
    for(let i=-1;i<=1;i+=2)this.moveTo(8*i,-4).lineTo(12*i,-5).stroke({width:1.2,color:0xffe69d,alpha:.33+.12*Math.sin(now*3)});
    break;
   case 'astra':
    for(let i=0;i<2;i++){
     const a=now*2.63+Math.PI*i;
     this.circle(10*Math.cos(a),4*Math.sin(a),1).fill({color:0xffedc3,alpha:.86});
    }break;
   case 'riptide':
    for(let i=-1;i<=1;i+=2)this.moveTo(13*i,5).quadraticCurveTo(12*i,13,7*i-bank*5,20).stroke({width:.92,color:0x73fcec,alpha:.28+Math.abs(bank)*.4});
    break;
   case 'argent':{
    const f=(now*.78)%1;
    for(let i=-1;i<=1;i+=2)this.moveTo(i*(5+f*3),-5+f*17).lineTo(i*(9+f*4),-2+f*18).stroke({color:0xfffcda,width:1.15,alpha:.78*Math.sin(Math.PI*f)});
    break;
   }
   case 'sylva':case 'cinder':case 'terra':{
    const ember=w.aircraft.aircraftId==='cinder',seed=w.aircraft.aircraftId==='sylva';
    for(let i=0;i<count;i++){
     const u=(now*(ember?5:seed?2.7:1.45)+i*.33)%1,dx=5*Math.sin(i*4+u*3)-bank*u*4,dy=16+u*(ember?14:9);
     if(ember)this.moveTo(dx,dy).lineTo(dx+Math.sin(now*26),dy+2).stroke({width:1,color:0xff9940,alpha:1-u});
     else if(seed)this.ellipse(dx,dy,.72,1.3).fill({color:0xd1ff76,alpha:.75*(1-u)});
     else this.rect(dx,dy,1.5,1.5).fill({color:0xffcb73,alpha:.6*(1-u)});
    }
   }
  }
 }
}
