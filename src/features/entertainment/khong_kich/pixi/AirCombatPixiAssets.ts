import { burstCell, burstKeys, burstIndex, burstUrl } from '../airCombatBursts';
import { generatedFrame, generatedFrameId, generatedEffectId } from '../airCombatGeneratedArt';
import { SKILL_RADIANCE_SOURCES } from '../airCombatSkillRadiance';
import { POOL72_ART } from '../airCombatPool72Art';
import { loadGeneratedTextures } from './GeneratedArtTextures';
import { FLIGHT_ART, flightBodyFrame } from '../airCombatFlightArt';
import type { CombatWorld } from '../airCombatRuntime';
import { TERRA_SOURCES, TERRA_FRAMES } from '../airCombatTerraArt';
import { SYLVA_SOURCES, SYLVA_FRAMES } from '../airCombatSylvaArt';
import { ARGENT_ART, ARGENT_FRAMES, argentPose, argentShake, paintArgent, ARGENT_SPRITE_BUDGET } from '../airCombatArgentArt';
import { RIPTIDE_ART, RIPTIDE_FRAMES } from '../airCombatRiptideArt';
import { BIGBANG_ART, BIGBANG_FRAMES } from '../airCombatBigBangArt';
import { CINDER_ART, CINDER_FRAMES } from '../airCombatCinderArt';
import soloArenaUrl from "../../../../assets/khong-kich/solo/solo-duel-arena.png";
import { STAGE4_ART_URLS, STAGE4_VFX_ART, PARALLAX_BOSS_ART, MIRAGE_HELPER_ART } from "../airCombatStage4Art";
import { STAGE3_ART_URLS, STAGE3_ENEMY_ART, STAGE3_EMISSIVE_ART, STAGE3_VFX_ART, STORMBREAKER_BOSS_ART } from "../airCombatStage3Art";
import { ULTIMATE_ART, ULTIMATE_FRAMES } from "../airCombatUltimateArt";
import { RANKED_ART, RANKED_VFX_FRAMES } from "../airCombatRankArt";
import { EQUIPMENT_ART } from "../airCombatEquipmentArt";
import { ASTRA_ART, ASTRA_VFX_FRAMES } from "../airCombatAstraArt";
import { ENEMY_VISUALS } from "../airCombatEnemyArt";
import { STAGE2_ART_URLS, STAGE2_ENEMY_ART, STAGE2_VFX_ART, TEMPEST_WEAKPOINT_ART } from "../airCombatStage2Art";
import { PLAYER_STANDARD_AIRFRAME_SIZE } from "../airCombatHitboxes";
import { PLAYER_ARTWORK } from "../airCombatArtwork";
import phantomBeamUrl from "../../../../assets/khong-kich/26.25.0/compat/v2-phantom-firing-beam.png";
import basicAmmoUrl from "../../../../assets/khong-kich/26.25.0/compat/v2-player-basic-ammo-atlas.png";
import healingCrossUrl from "../../../../assets/khong-kich/26.25.0/compat/v2-healing-cross.png";
import bigbangUrl from "../../../../assets/khong-kich/26.25.0/compat/v2-bigbang-missile.png";
import flameUrl from "../../../../assets/khong-kich/26.25.0/compat/v2-missile-engine-flame.png";
import ammoUrl from "../../../../assets/khong-kich/26.25.0/compat/v2-hardcore-ammo-atlas.png";
import { AMMO_VISUALS } from "../airCombatAmmo";
import type { AmmoVisualKey } from "../airCombatAmmo";
import { Assets, Rectangle, Texture } from "pixi.js";
import fortressUrl from "../../../../assets/khong-kich/v2/fortress-clouds-atlas.png";
import vfxUrl from "../../../../assets/khong-kich/v2/vfx-atlas.png";
import type { AircraftId } from "../airCombatTypes";
import type { AircraftVisualDefinition, AtlasFrame } from "./airCombatPixiTypes";

const cell = (atlas: AtlasFrame["atlas"], x: number, y: number): AtlasFrame => ({ atlas, rect: [x / 4, y / 4, 0.25, 0.25] });
function aircraftVisual(id: AircraftId, tint: number): AircraftVisualDefinition {
  const body = generatedFrame(id);
  return { neutral: body, left: body, right: body, size: PLAYER_STANDARD_AIRFRAME_SIZE, artwork: PLAYER_ARTWORK[id], tint };
}
export const AIRCRAFT_VISUALS: Record<AircraftId, AircraftVisualDefinition> = {
  black_eagle: aircraftVisual('black_eagle', 0x67e8f9),
  breaker: aircraftVisual('breaker', 0xfbbf24),
  phantom: aircraftVisual('phantom', 0xc4b5fd),
  astra: aircraftVisual('astra', 0xffa64d),
  cinder: aircraftVisual('cinder', 0xff6418),
  riptide: aircraftVisual('riptide', 0x63e3d6),
  argent: aircraftVisual('argent', 0xe8c878),
  sylva: aircraftVisual('sylva', 0xbdfb67),
  terra: aircraftVisual('terra', 0xf4b544),
};
export { ENEMY_VISUALS } from "../airCombatEnemyArt";
const ammoFrames = Object.fromEntries(Object.entries(AMMO_VISUALS).map(([key,v]) => [key,key.endsWith("_basic_ammo")?{atlas:"basicAmmo",rect:[v.cell[0]/3,0,1/3,1/2]}:cell("ammo",v.cell[0],v.cell[1])])) as Record<AmmoVisualKey,AtlasFrame>;
export const VFX_VISUALS = {
  ...ULTIMATE_FRAMES,
  ...RANKED_VFX_FRAMES,
  ...ASTRA_VFX_FRAMES,
  ...STAGE2_VFX_ART,
  ...STAGE3_VFX_ART,
  healingCross: { atlas: "healingCross", rect: [0, 0, 1, 1] } as AtlasFrame,
  ...ammoFrames,
  ...BIGBANG_FRAMES,
  ...CINDER_FRAMES,
  ...RIPTIDE_FRAMES,
  ...ARGENT_FRAMES,
  ...TERRA_FRAMES,
  ...SYLVA_FRAMES,
  astra_basic_ammo:{atlas:"astraEffects",rect:[0,0,1/3,1]} as AtlasFrame,
  astra_lance:{atlas:"astraEffects",rect:[1/3,0,1/3,1]} as AtlasFrame,
  basicAmmoTrail: { atlas: "basicAmmo", rect: [0, 1/2, 1/3, 1/2] } as AtlasFrame,
  muzzle: cell("vfx", 0, 0), tracer: cell("vfx", 1, 0), enemyTracer: cell("vfx", 2, 0), missile: cell("vfx", 3, 0),
  smallExplosion: cell("vfx", 0, 1), mediumExplosion: cell("vfx", 1, 1), largeExplosion: cell("vfx", 2, 1), bossExplosion: cell("vfx", 3, 1),
  sparks: cell("vfx", 0, 2), smoke: cell("vfx", 1, 2), damageSmoke: cell("vfx", 2, 2), fire: cell("vfx", 3, 2),
  shield: cell("vfx", 0, 3), charge: cell("vfx", 1, 3), laser: cell("vfx", 2, 3), shockwave: cell("vfx", 3, 3),
  drone: cell("aircraft", 3, 0),
  cloud: { atlas: "fortress", rect: [0, 0.51, 0.51, 0.49] } as AtlasFrame,
  haze: { atlas: "fortress", rect: [0.51, 0.51, 0.49, 0.49] } as AtlasFrame,
};
export type VisualKey = keyof typeof VFX_VISUALS;

/** Each renderer owns its frame views. Assets owns cached shared source textures. */
export async function loadAirCombatAssets(world?:CombatWorld) {
  const generated = await loadGeneratedTextures(world);
  const sheet=await Assets.load<Texture>(burstUrl);
  const bursts=Array.from({length:100},(_,i)=>new Texture({source:sheet.source,frame:new Rectangle(...burstCell(i))}));
  const flightVfx=await Assets.load<Texture>(FLIGHT_ART);
  const load=(url:string)=>Assets.load<Texture>(url);
  // A renderer is created for one encounter. Solo and the mirrored owner share the same assets.
  const scene=(stage:number,url:string)=>!world||world.stageId===stage?load(url):undefined;
  const [fortress,vfx,ammo,bigbang,engineFlame,basicAmmo,phantomBeam,healingCross,stage2Vfx,stage2Elite,
    magneticStorm,soloArena,stormbreakerSky,mirageSky,stage3Vfx,stage4Vfx,stage4BossSkills]=await Promise.all([
    load(fortressUrl),load(vfxUrl),load(ammoUrl),load(bigbangUrl),load(flameUrl),load(basicAmmoUrl),
    load(phantomBeamUrl),load(healingCrossUrl),load(STAGE2_ART_URLS.vfx),load(STAGE2_ART_URLS.elite),
    scene(2,STAGE2_ART_URLS.storm),scene(0,soloArenaUrl),scene(3,STAGE3_ART_URLS.sky),scene(4,STAGE4_ART_URLS.sky),
    scene(3,STAGE3_ART_URLS.vfx),scene(4,STAGE4_ART_URLS.vfx),scene(4,STAGE4_ART_URLS.bossSkills)
  ]);
  const [equipmentIcons,riptideIcons,astraEffects,astraVfx,equipmentVfx,rankedVfx,rankedProjectiles,ultimateVfx,
    cinderVfx,cinderProjectiles,cinderFeedback,bigBangVfx,guardianVfx,riptideVfx,argentVfx,
    sylvaAcid,sylvaLife,sylvaDeath,sylvaDeathNew]=await Promise.all([
    EQUIPMENT_ART.icons,RIPTIDE_ART.icons,ASTRA_ART.effects,ASTRA_ART.combatVfx,EQUIPMENT_ART.vfx,RANKED_ART.vfx,RANKED_ART.projectiles,ULTIMATE_ART,
    CINDER_ART.vfx,CINDER_ART.projectiles,CINDER_ART.feedback,BIGBANG_ART,CINDER_ART.guardianVfx,
    RIPTIDE_ART.vfx,ARGENT_ART.vfx,SYLVA_SOURCES.sylvaAcid,SYLVA_SOURCES.sylvaLife,SYLVA_SOURCES.sylvaDeath,SYLVA_SOURCES.sylvaDeathNew
  ].map(load));
  const terraSources=Object.fromEntries(await Promise.all(Object.entries(TERRA_SOURCES)
    .filter(([key])=>!['terraAircraft','terraEmissive','terraPortrait','terraIcons'].includes(key))
    .map(async([key,url])=>[key,await load(url)])));
  const overlaySources=Object.fromEntries(await Promise.all(Object.entries({...SKILL_RADIANCE_SOURCES,...POOL72_ART}).map(async([key,url])=>[key,await load(url)])));
  const [cinderFuel,cinderFuelFlow,cinderFuelSmoke,cinderBeam]=await Promise.all([CINDER_ART.fuel,CINDER_ART.fuelFlow,CINDER_ART.fuelSmoke,CINDER_ART.beamRaster].map(url=>Assets.load<Texture>(url)));
  const sources = {equipmentIcons,riptideIcons,cinderBeam,cinderFuel,cinderFuelFlow,cinderFuelSmoke,...terraSources,sylvaAcid,sylvaLife,
    sylvaDeath,sylvaDeathNew,argentVfx,riptideVfx,guardianVfx,bigBangVfx,cinderFeedback,cinderVfx,cinderProjectiles,
    stage4Vfx,stage4BossSkills,stage3Vfx,ultimateVfx,rankedVfx,rankedProjectiles,equipmentVfx,astraVfx,
    astraEffects,fortress,vfx,ammo,basicAmmo,healingCross,stage2Vfx,stage2Elite};
  const frames = new Map<AtlasFrame, Texture>();
  const texture = (definition: AtlasFrame) => {
    const id=generatedFrameId(definition),replacement=id&&generated.texture(id);
    if(replacement)return replacement;
    const cached = frames.get(definition);
    if (cached) return cached;
    const source = definition.atlas==='flightVfx'?flightVfx:overlaySources[definition.atlas]??sources[definition.atlas as keyof typeof sources];
    if (!source || source.width < 16 || source.height < 16) throw new Error("Missing Không Kích production atlas");
    const [x, y, w, h] = definition.rect;
    const left = Math.round(x * source.width), top = Math.round(y * source.height);
    const frame = new Rectangle(left, top, Math.round((x + w) * source.width) - left, Math.round((y + h) * source.height) - top);
    const result = new Texture({ source: source.source, frame });
    frames.set(definition, result);
    return result;
  };
  // Bake the 1.5x luminance once per projectile frame; no per-sprite WebGL filters.
  const brightFrames=new Map<Texture,Texture>();
  const effect=(key:VisualKey)=>burstKeys[key]?bursts[burstIndex(burstKeys[key],.22)]:flightBodyFrame(key)?texture(flightBodyFrame(key)):generated.texture(generatedEffectId(key))??(key==='bigbang_missile'?bigbang:texture(VFX_VISUALS[key]));
  const projectile=(key:VisualKey)=>{
    const original=effect(key),cached=brightFrames.get(original);if(cached)return cached;
    const f=original.frame,canvas=document.createElement('canvas');canvas.width=Math.ceil(f.width);canvas.height=Math.ceil(f.height);
    const ctx=canvas.getContext('2d');if(!ctx)return original;
    ctx.filter='brightness(150%)';ctx.drawImage(original.source.resource as CanvasImageSource,f.x,f.y,f.width,f.height,0,0,canvas.width,canvas.height);
    const result=Texture.from(canvas);brightFrames.set(original,result);return result;
  };
  return { bursts, projectile, texture, soloArena, mirageSky, magneticStorm, stormbreakerSky, engineFlame:generated.texture('shared_flame')??engineFlame, phantomBeam, generated:(id:string)=>generated.texture(id), effect, destroy: () => { for(const tile of bursts)tile.destroy(false);brightFrames.forEach(t=>t.destroy(true));brightFrames.clear(); frames.forEach(t => t.destroy(false)); frames.clear(); generated.destroy(); } };
}
export type AirCombatAssets = Awaited<ReturnType<typeof loadAirCombatAssets>>;
