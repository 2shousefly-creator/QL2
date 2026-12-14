import { burstKeys, burstIndex, type Burst } from '../airCombatBursts';
import { combatGraphicsQuality } from '../airCombatGraphics';
import { paintSkillRadiance, SKILL_RADIANCE_BUDGET } from '../airCombatSkillRadiance';
import { paintUltimates, ultimateBody } from "../airCombatUltimateArt";
import { paintRankSkills } from "../airCombatRankArt";
import type { CombatWorld } from "../airCombatRuntime";
import { AirCombatSpritePool } from "./AirCombatSpritePool";
import { Container, Sprite } from "pixi.js";
import type { AirCombatAssets, VisualKey } from "./AirCombatPixiAssets";
import { AIR_COMBAT_WORLD } from "../airCombatConfig";
import { healingCrossPlacement, lightningPath } from "../airCombatProcVisuals";

interface Effect { burst?:Burst; key?:VisualKey; startX?:number; startY?:number; targetX?:number; targetY?:number; sprite: Sprite; age: number; duration: number; size: number; drift: number; smoke: boolean; aspect: number; important: boolean; opacity: number }
export class AirCombatVfx {
  private active: Effect[] = [];
  private free: Effect[] = [];
  private ultimates: AirCombatSpritePool;
  private ranked: AirCombatSpritePool;
  private radiance: AirCombatSpritePool;
  constructor(private root: Container, private assets: AirCombatAssets) {
    // Two extra recycled highlights per projectile; retain the existing body/effect budget.
    const spriteBudget = 640 + AIR_COMBAT_WORLD.maxPlayerProjectiles * 2;
    this.ultimates = new AirCombatSpritePool(root, spriteBudget);
    this.ranked = new AirCombatSpritePool(root, spriteBudget);
    this.radiance = new AirCombatSpritePool(root, SKILL_RADIANCE_BUDGET);
  }
  renderRankSkills(world: CombatWorld, reducedMotion: boolean) {
    this.radiance.begin(world.elapsed,reducedMotion);
    paintSkillRadiance(world,(id,frame,x,y,width,height,rotation,alpha,additive)=>{
      const sprite=this.radiance.get(id,this.assets.texture(frame));if(!sprite)return;
      sprite.position.set(x,y);sprite.width=width;sprite.height=height;sprite.rotation=rotation;sprite.alpha=alpha;
      sprite.blendMode=additive?'add':'normal';
    },reducedMotion);
    this.radiance.end();
    this.ranked.begin(world.elapsed,reducedMotion);
    paintRankSkills(world, (id,key,x,y,width,height,rotation,alpha,additive) => {
      const sprite=this.ranked.get(id,['rankMicroMissile','rankTwinShot','rankMiniLance'].includes(key)?this.assets.projectile(key):this.assets.effect(key));if(!sprite)return;
      sprite.position.set(x,y);sprite.width=width;sprite.height=height;sprite.rotation=rotation;sprite.alpha=alpha;
      sprite.blendMode=additive?"add":key==="rankAnchor"||key==="rankCrystal"||key==="rankMicroMissile"?"normal":"add";
    }, reducedMotion);
    this.ranked.end();
    this.ultimates.begin(world.elapsed,reducedMotion);
    paintUltimates(world,(id,key,x,y,width,height,rotation,alpha,additive)=>{
      const sprite=this.ultimates.get(id,['ultimateViperMissile','ultimateTitanShell','ultimateHawkBolt'].includes(key)?this.assets.projectile(key):this.assets.effect(key));if(!sprite)return;
      sprite.position.set(x,y);sprite.width=width;sprite.height=height;sprite.rotation=rotation;sprite.alpha=alpha;
      sprite.blendMode=additive?"add":ultimateBody(key)?"normal":"add";
    },reducedMotion);
    this.ultimates.end();
  }
  spawn(key: VisualKey, x: number, y: number, size: number, duration = .45, tint = 0xffffff, drift = 0, delay = 0, rotation = 0, aspect = 1, opacity = 1, primaryImpact = false) {
    const important = primaryImpact || key === "shield" || key === "shockwave" || key === "laser" || key.endsWith("Explosion");
    const decorativeLimit=combatGraphicsQuality()==='low'?24:combatGraphicsQuality()==='high'?80:52;
    if(!important&&this.active.length>=decorativeLimit)return;
    if (this.active.length >= 80) {
      if (!important) return;
      let index = this.active.findIndex(effect => !effect.important);
      if(index<0 && (key==='bossExplosion'||key==='largeExplosion'))index=this.active.findIndex(e=>e.burst!=='boss'&&e.burst!=='elite');
      if(index<0 && (primaryImpact || key==="smallExplosion" && duration<=.18)) {
        // A new direct contact always gets its primary flash, even when every
        // slot is occupied by important effects; recycle the oldest burst.
        index=this.active.findIndex(effect=>effect.key==="smallExplosion" && effect.duration<=.18);
        if(index<0)index=this.active.findIndex(e=>e.burst!=='boss');
      }
      if (index < 0) return;
      const replaced = this.active.splice(index, 1)[0];
      replaced.sprite.visible = false; this.free.push(replaced);
    }
    const effect = this.free.pop() || { sprite: new Sprite(), age: 0, duration: 0, size: 0, drift: 0, smoke: false, aspect: 1, important: false, opacity: 1 };
    const smoke = key === "smoke" || key === "damageSmoke";
    const burst=key==='smallExplosion'&&duration<=.18?'contact':burstKeys[key];
    Object.assign(effect, { burst, age: -delay, duration, size, drift, smoke, aspect, important, opacity, key, targetX:undefined,targetY:undefined,startX:x,startY:y });
    const sprite = effect.sprite;
    sprite.texture = burst ? this.assets.bursts[burstIndex(burst,0)] : this.assets.effect(key);
    sprite.anchor.set(.5); sprite.position.set(x, y); sprite.rotation = rotation;
    sprite.tint = tint; sprite.alpha = (smoke ? .5 : 1) * opacity; sprite.visible = delay === 0;
    sprite.blendMode = smoke || burst && burst!=="contact" ? "normal" : "add";
    sprite.width = size; sprite.height = size * aspect;
    this.root.addChild(sprite); this.active.push(effect);
  }
  impact(x:number,y:number,size:number,tint:number,reducedMotion:boolean) {
    // Always admit the short primary flash; optional layers never evict it.
    this.spawn("smallExplosion",x,y,size*1.55,.12,tint,0,0,0,1,1,true);
    if(!reducedMotion && combatGraphicsQuality()==='high' && this.active.length<78) {
      this.spawn("sparks",x,y,size*1.25,.16,tint);
      this.spawn("shockwave",x,y,size*.95,.14,tint,0,0,0,1,.45);
    }
  }
  attract(key:VisualKey,x:number,y:number,targetX:number,targetY:number,size:number,duration:number,tint:number) {
    const count=this.active.length;
    this.spawn(key,x,y,size,duration,tint);
    if(this.active.length>count){const e=this.active[this.active.length-1];e.targetX=targetX;e.targetY=targetY;}
  }
  streak(x: number, y: number, fromX: number, fromY: number, tint = 0xa5f3fc, size = 3, duration = .16, opacity = 1) {
    const length = Math.hypot(x - fromX, y - fromY);
    if (length < 1) return;
    this.spawn("laser", (x + fromX) / 2, (y + fromY) / 2, size, duration, tint, 0, 0,
      Math.atan2(y - fromY, x - fromX) + Math.PI / 2, length / size, opacity);
  }
  /** Reserve a complete proc so pool saturation cannot drop just its inner core. */
  private reserveProc(count: number) {
    while (this.active.length + count > 80) {
      const index = this.active.findIndex(effect => !effect.important);
      const victim=index<0?this.active.findIndex(e=>e.burst!=='boss'):index;
      if(victim<0)return;
      const removed = this.active.splice(victim, 1)[0];
      removed.sprite.visible = false; this.free.push(removed);
    }
  }
  lanceImpact(x:number,y:number,size:number,reducedMotion:boolean) {
    this.reserveProc(reducedMotion?3:4);
    this.spawn("charge",x,y,size*.6,.08,0xfff5df);
    this.spawn("smallExplosion",x,y,size,.18,0xffc37c);
    this.spawn("shockwave",x,y,size,.2,0xffdcb0);
    if(!reducedMotion)this.spawn("sparks",x,y,size*.9,.19,0xffe4b9);
  }
  lightning(id: number, fromX: number, fromY: number, x: number, y: number, reducedMotion: boolean) {
    const path = lightningPath(id, fromX, fromY, x, y, reducedMotion);
    this.reserveProc((path.length - 1) * 2 + 3);
    for (const core of [false, true]) for (let i = 1; i < path.length; i++) {
      const a = path[i - 1], b = path[i];
      this.streak(b.x, b.y, a.x, a.y, core ? 0xeaffff : 0x22bfff, core ? 2.7 : 6.5, .23, core ? 1 : .65);
    }
    this.spawn("charge", x, y, 16, .18, 0xeaffff);
    this.spawn("sparks", x, y, reducedMotion ? 16 : 24, .23, 0x67e8f9);
    this.spawn("charge", fromX, fromY, 10, .12, 0xa5f3fc);
  }
  healing(id: number, x: number, y: number, reducedMotion: boolean) {
    const count = reducedMotion ? 1 : 3;
    this.reserveProc(count);
    for (let i = 0; i < count; i++) {
      const placement = healingCrossPlacement(id, i, reducedMotion);
      this.spawn("healingCross", x + placement.x, y + placement.y, placement.size, .7, 0xffffff, placement.drift);
    }
  }
  update(delta: number, reduced=false) {
    for (let i = this.active.length - 1; i >= 0; i--) {
      const effect = this.active[i];
      effect.age += delta;
      if (effect.age < 0) continue;
      effect.sprite.visible = true;
      const t = Math.min(1, effect.age / effect.duration);
      if(effect.burst)effect.sprite.texture=this.assets.bursts[burstIndex(effect.burst,t,reduced)];
      if(effect.targetX!==undefined && effect.targetY!==undefined){const ease=t*t;effect.sprite.x=effect.startX!+(effect.targetX-effect.startX!)*ease;effect.sprite.y=effect.startY!+(effect.targetY-effect.startY!)*ease;}
      effect.sprite.alpha = (effect.burst ? (reduced?.72:1)*Math.min(1,(1-t)*6) : effect.smoke ? Math.min(1, t * 8) * (1 - t) * .65 : (1 - t) ** 1.4) * effect.opacity;
      const scale = effect.burst || effect.aspect !== 1 || effect.key === "laser" || effect.key === "healingCross" ? 1 : effect.smoke ? .35 + t * 1.5 : .6 + Math.sqrt(t) * .65;
      effect.sprite.width = effect.size * scale;
      effect.sprite.height = effect.size * effect.aspect * scale;
      effect.sprite.y += effect.drift * delta;
      if (t >= 1) {
        effect.sprite.visible = false; this.active.splice(i, 1); this.free.push(effect);
      }
    }
  }
  clear() {
    for (const effect of this.active) {
      effect.sprite.visible = false;
      this.free.push(effect);
    }
    this.active.length = 0;
  }
  destroy() {
    this.ranked.destroy();this.ultimates.destroy();this.radiance.destroy();
    [...this.active, ...this.free].forEach(e => e.sprite.destroy());
    this.active.length = 0; this.free.length = 0;
  }
}
