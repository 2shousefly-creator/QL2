import { PLAYER_STANDARD_AIRFRAME_SIZE } from './airCombatHitboxes';
import { exhaustFrame } from './airCombatExhaustArt';
import { GENERATED_ART } from './airCombatGeneratedArt';
import { playerAirframeScale } from "./airCombatReleaseState";
import type { CombatWorld } from "./airCombatRuntime";
import type { AircraftId } from "./airCombatTypes";

export type AirframePose = "neutral" | "left" | "right";
export interface AirframeArtwork {
  /** Width compensation is measured from the clean hull before emissive layers. */
  scaleX: number;
  anchorX: number;
}

// Keep the existing visible width. Both sides of Solo use the same local pose.
const ids=Object.keys(GENERATED_ART.items).filter(id=>GENERATED_ART.items[id].kind==='aircraft') as AircraftId[];
export const PLAYER_ARTWORK=Object.fromEntries(ids.map(id=>{
  const {size,bounds:[left,,right]}=GENERATED_ART.items[id];
  const pose={scaleX:(198/314)*size/(right-left),anchorX:(left+right)/(2*size)};
  return [id,{neutral:pose,left:pose,right:pose}];
})) as Record<AircraftId,Record<AirframePose,AirframeArtwork>>;
export const PLAYER_ENGINE_MOUNTS=Object.fromEntries(ids.map(id=>[id,GENERATED_ART.items[id].mounts!])) as
 Record<AircraftId,readonly {u:number;v:number;width:number}[]>;

interface Bank {id:AircraftId; x:number; at:number; bank:number}
const banks=new WeakMap<CombatWorld,Bank>();
const response:Record<AircraftId,number>={black_eagle:19,breaker:7,phantom:17,astra:11,terra:8,cinder:14,riptide:10,argent:13,sylva:16};
export function getPlayerAirframe(world:CombatWorld,reduced=false) {
  const id=world.aircraft.aircraftId,now=world.elapsed,x=world.playerX;
  const scale=playerAirframeScale(world.aircraft),size=PLAYER_STANDARD_AIRFRAME_SIZE*scale;
  const art=PLAYER_ARTWORK[id].neutral;
  let state=banks.get(world);
  if(!state||state.id!==id||now<state.at||now-state.at>.25||world.ended||world.destruction||world.aircraft.currentHp<=0){
    state={id,x,at:now,bank:0};banks.set(world,state);exhaustStates.delete(world);
  }
  const dt=now-state.at;
  if(dt>0){
    const target=Math.max(-1,Math.min(1,(x-state.x)/(dt*230)));
    state.bank+=(target-state.bank)*(1-Math.exp(-dt*response[id]));
    state.at=now;state.x=x;
  }
  const bank=state.bank*(reduced?.18:1),angle=id==='breaker'||id==='terra'?.054:id==='black_eagle'?.104:.085;
  return {x,y:world.playerY,width:size*art.scaleX,height:size,anchorX:art.anchorX,anchorY:.5,rotation:bank*angle,scale,bank};
}
const exhaustStates=new WeakMap<CombatWorld,{time:number;thrust:number}>();
export function getPlayerExhaust(world:CombatWorld,reducedMotion:boolean) {
  let state=exhaustStates.get(world);
  if(!state||world.elapsed<state.time){state={time:world.elapsed,thrust:0};exhaustStates.set(world,state);}
  const dt=Math.max(0,Math.min(.1,world.elapsed-state.time));state.time=world.elapsed;
  const moving=world.elapsed-world.aircraft.coreState.lastMove<.18 && world.elapsed>.18;
  state.thrust+=((moving?1:0)-state.thrust)*(1-Math.exp(-dt*(reducedMotion?3:7)));
  const pose=getPlayerAirframe(world,reducedMotion),cos=Math.cos(pose.rotation),sin=Math.sin(pose.rotation);
  return PLAYER_ENGINE_MOUNTS[world.aircraft.aircraftId].map((mount,nozzle)=>{
    const localX=(mount.u-pose.anchorX)*pose.width,localY=(mount.v-pose.anchorY)*pose.height;
    return {x:pose.x+localX*cos-localY*sin,y:pose.y+localX*sin+localY*cos,
      width:mount.width*pose.width*4.2,height:(22+state.thrust*(reducedMotion?3:10))*pose.scale,
      rotation:pose.rotation,frame:exhaustFrame(world.aircraft.aircraftId,world.elapsed,reducedMotion,nozzle)};
  });
}
/** Normalized engine socket in the HawkEye artwork; presentation only. */
export const HAWKEYE_EXHAUST_MOUNT = { u: .5, v: .79, width: .18, length: .43 } as const;
export function hawkEyeExhaustTransform(x:number,y:number,width:number,height:number,anchorX:number,anchorY:number,rotation:number) {
  const mount=HAWKEYE_EXHAUST_MOUNT,localX=(mount.u-anchorX)*width,localY=(mount.v-anchorY)*height;
  return {x:x+localX*Math.cos(rotation)-localY*Math.sin(rotation),y:y+localX*Math.sin(rotation)+localY*Math.cos(rotation),
    width:width*mount.width,length:height*mount.length,rotation};
}

