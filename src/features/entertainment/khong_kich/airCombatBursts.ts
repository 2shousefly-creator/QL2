import frames from '../../../assets/khong-kich/26.33.0/bursts.json';
import { combatGraphicsQuality } from './airCombatGraphics';
import { isSquadMother } from './airCombatForestCatalog';
import type { CombatVisualEvent } from './airCombatRuntime';

export type Burst = keyof typeof frames;
export const burstUrl='/assets/khong-kich/26.33.0/bursts.webp';
export const burstDuration={contact:.12,normal:.30,heavy:.50,elite:.70,boss:1.10};
export const burstKeys:Record<string,Burst>={
  smallExplosion:'normal', mediumExplosion:'heavy', largeExplosion:'elite', bossExplosion:'boss'
};
export const burstCell=(i:number)=>[i%10*164+2,Math.floor(i/10)*164+2,160,160] as const;
export function burstIndex(key:Burst,t:number,reduced=false){
  const quality=combatGraphicsQuality(),{first,count}=frames[key];
  const steps=Math.min(count,reduced||quality==='low'?8:quality==='medium'?16:32);
  const step=Math.min(steps-1,Math.floor(Math.max(0,t)*steps));
  return first+Math.round(step*(count-1)/(steps-1));
}
const heavy=new Set(['attacker','bomber','sniper','jammer','siege_spitter','aegis_beetle','brood_ark','crucible_ark',
 'forest_brood_queen','forest_ancient_cocoon','forest_web_spider']);
// Mother ships already have a radial effect tied to the real destruction radius.
export function hasStageBurst(e:CombatVisualEvent) {
  return e.magneticDeath || (e.destroyedType !== undefined && isSquadMother(e.destroyedType));
}
export function eventBurst(e:CombatVisualEvent):Burst {
  if(e.boss||e.killTier==='boss')return 'boss';
  if(e.killTier==='elite')return 'elite';
  if(e.killTier==='normal')return heavy.has(e.destroyedType??'')?'heavy':'normal';
  return e.kind==='explosion'?'heavy':'contact';
}
export const burstKey={boss:'bossExplosion',elite:'largeExplosion',heavy:'mediumExplosion',normal:'smallExplosion',contact:'smallExplosion'} as const;
