import type { CombatWorld, EnemyEntity, ProjectileEntity } from "./airCombatRuntime";
import type { EffectiveAircraftStats } from "./airCombatTypes";
export type Pool72Fx = 'purge-beam'|'purge-contact'|'impact'|'muzzle'|'target'|'fire'|'resource'|'heal'|'shield'|'ring'|'afterimage'|'portal'|'void'|'phoenix'|'titan'|'star'|'freeze'|'seismic'|'conversion';
export type Pool72Projectile = Partial<ProjectileEntity> & Pick<ProjectileEntity, "owner"|"x"|"y"|"vx"|"vy"|"rawDamage">;
export interface Pool72IO {
 world:CombatWorld; now:number; stats:EffectiveAircraftStats;
 has:(row:number)=>boolean;
 targets:()=>EnemyEntity[];
 damage:(target:EnemyEntity,raw:number,row:number)=>number;
 heal:(raw:number,row:number)=>number;
 shield:(key:string,raw:number,duration:number,row:number)=>void;
 spawn:(projectile:Pool72Projectile)=>ProjectileEntity|null;
 emit:(kind:Pool72Fx,x:number,y:number,size?:number,toX?:number,toY?:number,ttl?:number)=>void;
 removeProjectile:(projectile:ProjectileEntity,row?:number)=>boolean;
}
export function pool72Has(world:CombatWorld,row:number):boolean {
 return world.aircraft.selectedCores.includes(`core_${300+row}`);
}
export function pool72RawRow(row:number):number { return 300+row; }
