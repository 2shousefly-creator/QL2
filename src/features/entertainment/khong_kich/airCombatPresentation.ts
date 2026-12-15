import { forestStatuses } from './airCombatForestStatus';
import { hiveCoreDescription } from './airCombatHiveTooltips';
import { statusDuration } from './airCombatStatusTiming';
import { terraPressureLimit, terraCannonDamage, terraValues } from './airCombatTerraConfig';
import { terraHud, terraState } from './airCombatTerraRuntime';
import { sylvaHud, sylvaState, sylvaMovement } from './airCombatSylvaRuntime';
import { ARGENT } from './airCombatArgentConfig';
import { RIPTIDE } from './airCombatRiptideConfig';
import { argentRecallSnapshot } from './airCombatArgentRuntime';
import { argentHud, argentArmorMultiplier, argentState, argentMovement } from './airCombatArgentRuntime';
import { riptideState, riptideMovement, riptideSuppressed } from './airCombatRiptideRuntime';
import { gravityAnchorValues } from "./airCombatGravityAnchor";
import { resolveTooltipValues } from "./airCombatTooltipValues";
import { getRecoveryReceivedMultiplier } from "./airCombatRecovery";
import { resolveSkillCooldown } from "./airCombatStatResolvers";
import { skillRank, SKILL_RANKS, isUltimate, ultimateCastDisabled } from "./airCombatSkillRanks";
import { astraOrbitProtectionActive } from "./airCombatAstra";
import { equipmentStatuses } from "./airCombatEquipmentPresentation";
import type { EquipmentRewardId } from "./airCombatEquipmentState";
import { canSkillsCrit, getTempestJewelledCritDamageBonus } from "./airCombatEquipmentStats";
import { CORE_METRIC_LABELS, type CoreMetric } from "./airCombatTelemetry";
import { isActiveCoreId } from "./airCombatCoreCatalog";
import { SKILL_BASE_VALUES as B, SKILL_CORE_VALUES as V } from "./airCombatSkillCores";
import { getEffectiveAircraftStats, getSkillRuntimeValues } from "./airCombatAircraft";
import { AIRCRAFT_CONFIGS, SKILL_CONFIGS, getCoreDefinition } from "./airCombatConfig";
import { hasCore, negativeStatusDuration } from "./airCombatCoreEffects";
import type { AircraftCombatState, CoreId, SkillId, PassiveId } from "./airCombatTypes";
import type { CombatWorld } from "./airCombatRuntime";

export function formatCooldownSeconds(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded}s` : `${rounded.toFixed(1).replace(".", ",")}s`;
}

export function formatSkillCellCooldown(seconds:number):string {
  const safe=Math.max(0,seconds);
  if(safe>=1)return `${Math.max(1,Math.round(safe))}s`;
  return `${Math.max(.1,Math.round(safe*10)/10).toFixed(1).replace(".",",")}s`;
}

const amount = (value:number) => Math.round(value).toLocaleString("vi-VN");
const number = (value: number) => value.toLocaleString("vi-VN", { maximumFractionDigits: 2 });
export function hawkEyeDuration(state: AircraftCombatState) {
  const stats = getEffectiveAircraftStats(state);
  const netDrain = getSkillRuntimeValues(state, "escort_drone").upkeepPerSecond - stats.resourceRegen;
  const energy = Math.max(0, state.currentResource);
  const estimate = netDrain > 0 ? energy / netDrain : null;
  const deploying = state.dronePhase === 'deploying' ? state.droneTransitionRemaining ?? 0 : 0;
  const remaining = estimate !== null && Number.isFinite(estimate) ? estimate + deploying : Infinity;
  const elapsed = Math.max(0, state.coreState.time - (state.droneActivatedAt ?? state.coreState.time));
  const duration = Number.isFinite(remaining) ? Math.max(.001, elapsed + remaining) : Infinity;
  return { remaining, duration, progress: Number.isFinite(remaining) ? remaining / duration : 1 };
}
function hawkEyeTimeLabel(remaining: number | null) {
  return remaining === null || !Number.isFinite(remaining) ? "Duy trì: Không giới hạn với mức hồi Điện hiện tại" : `Duy trì ước tính: ${number(remaining)}s`;
}
export function getSkillTooltipModel(state: AircraftCombatState, id: SkillId) {
 const config=SKILL_CONFIGS[id],v=getSkillRuntimeValues(state,id),rank=skillRank(state,id),rows=SKILL_RANKS[id];
 const stats=getEffectiveAircraftStats(state);
 const castMultiplier=state.coreState.deferredCooldowns[id]??1;
 const cooldown=resolveSkillCooldown(v.cooldown,stats.skillHaste,castMultiplier);
 const resource=AIRCRAFT_CONFIGS[state.aircraftId].resourceKind==="mana"?"Mana":"Điện";
 const detailRows=[isUltimate(id)?"Kỹ Năng Tối Thượng":"Kỹ Năng Cơ Bản",
  `Yêu cầu Tài Nguyên: ${number(v.cost)} ${resource}`,
  "Giá trị quy đổi theo chỉ số hiện tại, trước chí mạng, Giáp mục tiêu và các hệ số sát thương theo tình huống."];
 if(id==='argent_blade_recall'&&rank>=5){
  const cast=argentRecallSnapshot(state),crit=cast?.critSnapshot??stats.criticalChance,multiplier=cast?.critMultiplier??(1+.75*crit);
  detailRows.push((cast?'Lượt thu hiện tại':'Dự kiến khi kích hoạt')+': tỷ lệ chí mạng '+number(crit*100)+'%; tăng '+number((multiplier-1)*100)+'% sát thương mỗi Phiến; '+number(v.damageMultiplier*multiplier*100)+'% Hỏa lực ('+number(stats.firepower*v.damageMultiplier*multiplier)+' sát thương trước giảm trừ).');
 }
 const coreRows:string[]=[];
 if(ultimateCastDisabled(state,id))coreRows.push("Phong Ấn Chiêu Cuối: không thể dùng chiêu cuối. Cấp kỹ năng và nội tại vẫn được giữ nguyên.");
 if(hasCore(state,362)&&!isUltimate(id))coreRows.push("Phong Ấn Chiêu Cuối: kỹ năng thường gây thêm 45% sát thương trực tiếp, tiêu hao ít hơn 25% tài nguyên và giảm 30% hồi chiêu cơ bản.");
 if(canSkillsCrit(state))coreRows.push("Kỹ năng có thể chí mạng.");
 if(hasCore(state,334)&&!isUltimate(id))coreRows.push("Buồng Đốt Quá Tải: kỹ năng thường gây thêm 40% sát thương trực tiếp và tiêu hao thêm 25% tài nguyên.");
 if(hasCore(state,335)&&!isUltimate(id))coreRows.push("Bộ Nén Thời Gian: giảm 22% hồi chiêu cơ bản của kỹ năng thường.");
 const rankRows=rows.map(row=>({...row,displayDescription:resolveTooltipValues(row.upgradeDescription,
  {stats,currentHp:state.currentHp,skillCost:v.cost})}));
 return {title:config.name,description:rank?effectiveSkillDescription(state,id):"Chưa học kỹ năng. Có thể giữ Điểm Kỹ Năng để đầu tư sau.",detailRows,coreRows,rank,rankRows,
  cooldown};
}
function effectiveSkillDescription(s:AircraftCombatState,id:SkillId):string {
 const rank=skillRank(s,id), stats=getEffectiveAircraftStats(s);
 const description=resolveTooltipValues(SKILL_RANKS[id][rank-1].description, {stats,currentHp:s.currentHp,
   skillCost:getSkillRuntimeValues(s,id).cost});
 if(id!=='terra_seismic_cannon')return description;
 const cap=terraPressureLimit(stats.maxHp,s.level);
 const ultimateActive=(s.coreState.timers.terraUltimate??0)>s.coreState.time;
 const ultimateRank=s.coreState.stacks.terraUltimateRank??skillRank(s,'terra_geocore_overdrive');
 const multiplier=ultimateActive?terraValues('terra_geocore_overdrive',ultimateRank).cannonMultiplier:1;
 const maximum=terraCannonDamage(stats.firepower,cap,rank,multiplier);
 return description+` Sát thương tối đa khi kích hoạt với đầy Địa Áp (${amount(cap)}): ${amount(maximum)}`
   +(ultimateActive?` (đã gồm +${number((multiplier-1)*100)}% từ Cường Hóa Địa Tâm đang bật)`:'')
   +'. Giá trị trước chí mạng, Giáp mục tiêu và các hệ số sát thương theo tình huống.';
}

export function getActiveSkillDuration(world: CombatWorld, id: SkillId) {
  const state = world.aircraft;
  if (id === "escort_drone") {
    if (!state.droneActive) return null;
    if(state.dronePhase==="returning")return {remaining:state.droneTransitionRemaining??0,duration:.38,progress:undefined,timeLabel:"Đang thu hồi · hồi chiêu sau docking"};
    const energy = hawkEyeDuration(state);
    return { remaining: energy.remaining, duration: energy.duration, progress: energy.progress,
      timeLabel: hawkEyeTimeLabel(energy.remaining) };
  }
  if(id.startsWith('terra_')){const t=terraHud(world),remaining=state.activeEffects[id]??0;if(!t||remaining<=0)return null;const duration=state.activeEffectDurations?.[id]??remaining;return {remaining,duration,progress:remaining/duration,timeLabel:id==='terra_reactive_rock_armor'?'Dự trữ '+Math.ceil(t.reserve)+' / '+Math.ceil(t.initialReserve):id==='terra_seismic_cannon'?'Lập thế · '+remaining.toFixed(1)+'s':id==='terra_geocore_overdrive'?'Cường hóa · '+Math.ceil(remaining)+'s':'Kẹp Sơn · Đang ép'};}
  if(id==='sylva_symbiosis'){const a=sylvaHud(world);return a?{remaining:a.remaining,duration:6,progress:a.remaining/6,timeLabel:'Sinh Lực: '+Math.round(a.storedVitality)+' · Hồi phục: '+Math.round(a.heal)}:null;}
  if(id==='argent_guard_stance'){
    const g=argentHud(world).guard;if(!g)return null;
    const active=g.beatUntil>world.elapsed;
    return {remaining:active?g.beatUntil-world.elapsed:Infinity,duration:active?.75:Infinity,progress:active?(g.beatUntil-world.elapsed)/.75:0,timeLabel:active?'Nhịp đỡ 99%':'Thế chờ đòn · '+g.remaining+' lượt'};
  }
  if(id==='argent_heavenly_blade_array'){const a=argentHud(world).array;return a?{remaining:a.until-world.elapsed,duration:ARGENT.arrayDuration,progress:(a.until-world.elapsed)/ARGENT.arrayDuration,timeLabel:'Kiếm trận · '+a.fireCount+'/4'}:null;}
  if(id==='argent_blade_recall'&&argentState(world).recall)return {remaining:Infinity,duration:Infinity,progress:undefined,timeLabel:'Đang thu Phiến'};
  const v = getSkillRuntimeValues(state, id);
  let remaining = state.activeEffects[id] || 0;
  let duration = state.activeEffectDurations?.[id] ?? v.duration + (id === "focus_laser" ? v.charge : 0);
  if (id === "decoy") {
    // The last surviving mồi / pending volley is authoritative, including early destruction.
    duration = .45 + v.duration + (v.count - 1) * B.decoyVolleyInterval;
    remaining = Math.max(0, ...world.decoys.filter(d => !d.clone).map(d => d.remaining + (d.active ? 0 : Math.max(0, .45-d.flightAge))),
      world.decoyVolleys > 0 ? world.decoyVolleyCd + (world.decoyVolleys - 1) * B.decoyVolleyInterval + .45 + v.duration : 0);
  }
  if (id === "focus_laser") remaining = world.laserCharge + world.laserRemaining;
  if (id === "heavy_bomb") {
    const bomb=world.bigBang;
    if(bomb&&!bomb.resolved){remaining=Math.max(0,bomb.impactAt-world.elapsed);duration=3;}
  }
  if (id === "missile_swarm" && state.coreState.deferredCooldowns[id]!==undefined) {
    const salvo=world.skillCores.salvos.find(s=>s.pending>0);
    if(salvo)return {remaining:Infinity,duration:Infinity,progress:salvo.pending/salvo.total,timeLabel:"Đang phóng loạt tên lửa chính"};
  }
  if (id === "stellar_lance" && !world.astra?.charge && state.coreState.deferredCooldowns[id]!==undefined)
    return {remaining:Infinity,duration:Infinity,progress:undefined,timeLabel:"Đòn Thương chính đang bay"};
  return remaining > 0 && duration > 0 && Number.isFinite(duration)
    ? { remaining, duration: Math.max(duration, remaining), progress: Math.min(1, remaining / duration), timeLabel: undefined } : null;
}

export interface StatusPresentation {
  id: string;
  group: "buff" | "debuff";
  name: string;
  icon: {kind:"forest";id:string} | { kind: "equipment" | "item"; id: EquipmentRewardId } | { kind: "skill"; id: SkillId | PassiveId } | { kind: "core"; id: CoreId } | { kind: "status"; id: "acid" | "burn" | "stun" | "armor" | "shield" | "skill_lock" | "resource_jam" | "regen_off" | "mark" | "radar" | "supply_charge" | "supply_rays" };
  description: string;
  source: string;
  stacks: number;
  /** Explicit mechanic semantics, independent of whether the current value is 1. */
  badgeText?: string;
  badgeKind?: "stack" | "progress" | "charge" | "percent" | "bonus" | "shield";
  remaining: number;
  duration: number;
  progress?: number;
  timeLabel?: string;
  priority: number;
  timerKind?: "active" | "cooldown";
  timer?: { phase:"active"|"cooldown"|"indefinite"; remaining:number; total:number };
  showNumericTimer?: boolean;
  rewardMessage?: string;
}

// Skill ranks outlived the old core catalog. Keep their status metadata on the
// skill itself; no dependency on retired core IDs or their presentation strings.
const TIMED_STATUSES = [
  { key: "decoyCounter", skill: "decoy", duration: 5 },
  { key: "shieldArmor", skill: "armor_shield", duration: 6 },
  { key: "hawkRage", skill: "escort_drone", duration: 3 },
  { key: "whiteHole", skill: "orbit_reversal", duration: 5 },
] as const;

// Only show the active window, or its actual remaining cooldown. Every timer
// comes from gameplay; rendering and opening an inventory never advance a proc.
const CORE_COOLDOWNS: Readonly<Record<number, number>> = {
  5: 2.5, 9: 5, 10: 7, 11: 14, 13: 9, 14: 7, 17: 1, 18: 4, 24: 2.5,
  27: 3, 29: 4, 32: 5, 36: 6, 39: 6, 40: 5, 41: 10, 43: 60, 45: 3, 46: 6,
  48: 9, 50: 7, 51: 10, 60: 18, 61: 22, 65: 24, 66: 5, 67: 14, 68: 10,
  69: 12, 70: 4, 73: 7,
};
const CORE_WINDOWS: Readonly<Record<number, [key: string, duration: number, charges?: string]>> = {
  8: ["poolFollowUpUntil", 4, "poolFollowUp"],
  33: ["poolSalvoUntil", 7, "poolSalvos"],
  40: ["pool40Charge", 4],
  49: ["poolSupplyUntil", 2],
  59: ["poolEscortRapidUntil", 5],
  60: ["poolEchoUntil", 3],
  65: ["pool65Active", 6],
  73: ["pool73Charge", 5],
};
const SUPPLY_RESULTS = [
  { icon: "supply_charge", label: "Hồi 25% tài nguyên tối đa", badge: "25%" },
  { icon: "shield", label: "Nhận lá chắn bằng 12% HP tối đa", badge: "12%" },
  { icon: "supply_rays", label: "Phóng 3 tia", badge: "×3" },
] as const;

function coreCooldownStatuses(world: CombatWorld): StatusPresentation[] {
  const s = world.aircraft, { timers, stacks, time, shields } = s.coreState;
  const result: StatusPresentation[] = [];
  for (const id of s.selectedCores) {
    if (!isActiveCoreId(id)) continue;
    const row = Number(id.slice(5)) - 300;
    const window = CORE_WINDOWS[row];
    let active = window ? (timers[window[0]] ?? 0) - time : 0;
    if (row === 14) active = stacks.pool14Remaining ?? 0;
    const charges = window?.[2] ? stacks[window[2]] ?? 0 : undefined;
    // Cosmetic throttles share the timer store but are not gameplay cooldowns.
    let cooldown = CORE_COOLDOWNS[row] ? Math.max(timers["poolReady" + row] ?? 0, timers["pool" + row] ?? 0) - time : 0;
    if (row === 12 && !(shields.pool12?.amount > 0 && shields.pool12.until > time)) cooldown = 5 - (stacks.pool12 ?? 0);
    const progress = row === 15 ? (stacks.pool15 ?? 0) / 5
      : row === 70 ? (stacks.pool70 ?? 0) / Math.max(1, getEffectiveAircraftStats(s).maxHp * .08) : 0;
    if (active <= 0 && cooldown <= 0 && progress <= 0) continue;
    const core = getCoreDefinition(id);
    const reward = row === 49 && active > 0 ? SUPPLY_RESULTS[stacks.poolSupplyResult - 1] : undefined;
    const counter = row === 15 ? `${stacks.pool15}/5` : row === 70 ? `${Math.min(100, Math.floor(progress * 100))}%` : undefined;
    const badgeText = reward?.badge ?? (active > 0 && charges !== undefined && charges > 0 ? String(charges) : counter);
    const remaining = active > 0 ? active : cooldown > 0 ? cooldown : Infinity;
    const duration = active > 0 ? window?.[1] ?? 2 : row === 12 ? 5 : CORE_COOLDOWNS[row] ?? remaining;
    result.push({
      id, group: "buff", name: core.name, icon: reward ? { kind: "status", id: reward.icon } : { kind: "core", id },
      description: core.description, source: "Lõi", stacks: charges ?? 1, badgeText, rewardMessage: reward?.label,
      badgeKind: counter ? "progress" : badgeText ? "charge" : undefined, remaining, duration,
      timerKind: active > 0 ? "active" : "cooldown", showNumericTimer: Number.isFinite(remaining),
      timeLabel: active <= 0 && cooldown > 0 ? "Hồi chiêu: " + formatCooldownSeconds(cooldown) : undefined,
      priority: reward ? 135 : active > 0 ? 98 : 48,
    });
  }
  return result;
}

export function getStatusPresentations(world: CombatWorld): StatusPresentation[] {
  const s = world.aircraft, c = s.coreState, result: StatusPresentation[] = [];
  const terra=terraHud(world);
  if(terra){
   const add=(id:string,name:string,description:string,remaining:number,duration:number)=>{if(remaining>0)result.push({id:'terra:'+id,group:'buff',name,description,icon:{kind:'skill',id},source:'Terra',stacks:1,remaining,duration,priority:112});};
   add('terra_reactive_rock_armor','Nham Giáp · '+Math.ceil(terra.reserve)+' / '+Math.ceil(terra.initialReserve),'Dự trữ hấp thu một phần sát thương; hồi chiêu bắt đầu khi giáp kết thúc.',terra.armorRemaining,6);
   add('terra_seismic_cannon','Pháo Địa Chấn · Lập thế','Địa Áp và Khiên đã chốt. Địa Áp mới được giữ cho phát tiếp theo.',terra.windup,1);
   add('terra_geocore_overdrive','Cường Hóa Địa Tâm','Hồi Máu mỗi 0,5 giây, giữ Địa Áp và cường hóa Pháo Địa Chấn.',terra.ultimate,20);
  }
  const life=sylvaHud(world);
  if(life)result.push({id:'sylva:symbiosis',group:'buff',name:'Cộng Sinh · Sinh Lực: '+Math.round(life.storedVitality),description:'Máu Xám là Sinh Lực Tích Trữ; sát thương vẫn trừ Máu ngay. Hồi phục cơ sở: '+Math.round(life.heal)+'. Tái Kích Hoạt sau 0,5 giây hoặc tự kết thúc sau 6 giây.',icon:{kind:'skill',id:'sylva_symbiosis'},source:'Sylva',stacks:1,badgeText:String(Math.round(life.storedVitality)),remaining:life.remaining,duration:6,priority:112});
  const sylva=sylvaState(world);
  if(sylva.outgoingUntil>world.elapsed)result.push({id:'sylva:outgoing',group:'buff',name:'Sinh Lực Bùng Nở',description:'Tăng 25% toàn bộ sát thương Sylva gây ra.',icon:{kind:'skill',id:'sylva_symbiosis'},source:'Cộng Sinh cấp 5',stacks:1,remaining:sylva.outgoingUntil-world.elapsed,duration:life?6:4,priority:105});
  const argent=argentState(world),guard=argentHud(world).guard;
  if(guard)result.push({id:'argent:guard',group:'buff',name:guard.beatUntil>world.elapsed?'Nhịp đỡ 99%':'Thế Đỡ · Chờ đòn',description:'Đòn hợp lệ mở một nhịp 0,75 giây; không giảm damage liên tục toàn bộ thế. Còn '+guard.remaining+' lượt. Không đỡ DoT/sát thương chuẩn và không miễn khống chế.',icon:{kind:'skill',id:'argent_guard_stance'},source:'Thế Đỡ',stacks:guard.remaining,badgeText:guard.remaining+' lượt',remaining:guard.until-world.elapsed,duration:8,priority:110});
  if(argent.temper>0&&argent.temperUntil>world.elapsed)result.push({id:'argent:temper',group:'buff',name:'Tôi Kim',description:'S3 hợp lệ kế tiếp tiêu toàn bộ tầng; Phiến đầu trúng mỗi mục tiêu thêm 40% Hỏa Lực mỗi tầng, tối đa 120%.',icon:{kind:'skill',id:'argent_guard_stance'},source:'Thế Đỡ',stacks:argent.temper,badgeText:argent.temper+'/3',remaining:argent.temperUntil-world.elapsed,duration:6,priority:109});
  const water=riptideState(world).waterform;
  if(water)result.push({id:'riptide:charge',group:'buff',name:'Thủy áp',description:'Nhịp gây sát thương hợp lệ tích sức mạnh nổ; hồi Máu theo sát thương vùng thực tế lên Máu, không giới hạn tổng hồi theo lần dùng.',icon:{kind:'skill',id:'riptide_waterform'},source:'Thủy Thể',stacks:water.charge,badgeText:water.charge+'/'+RIPTIDE.maxCharge,remaining:water.until-world.elapsed,duration:RIPTIDE.waterDuration,priority:110});
  const rival=world.duel?.opponent??world.mirage?.mirror?.context.world??world.duelOpponent?.context.world;
  const target=rival?.enemies.find(e=>e.aircraftTarget?.world===world);
  if(rival&&target){
   const earth=terraState(rival).targets.get(target.id);
   if(earth?.entity===target)for(const [key,name,text,duration] of [['rootUntil','Trói','Bị Kẹp Sơn giữ vị trí.',2],['stunUntil','Choáng','Không thể di chuyển hoặc hành động theo luật khống chế.',2],['suppressUntil','Trấn Sơn','Giảm 20% toàn bộ sát thương gây ra.',5],['markUntil','Rạn Địa','Pháo Địa Chấn của Terra đặt dấu trúng sẽ tiêu dấu và hồi Máu cho Terra.',3]] as const){const remaining=earth[key]-rival.elapsed;if(remaining>0)result.push({id:'terra:'+key,group:'debuff',name,description:text,icon:{kind:'skill',id:'terra_strata_clamp'},source:'Terra đối phương',stacks:1,remaining,duration:statusDuration(earth,key,duration),priority:112});}

   const d=sylvaState(rival).targets.get(target.id),now=rival.elapsed;
   if(d?.entity===target){
    if(d.flatUntil>now||d.acidUntil>now)result.push({id:'sylva:acid',group:'debuff',name:'Ăn mòn Giáp',description:(d.acidUntil>now?'Giảm 25% Giáp, sau đó ':'')+'trừ '+(d.flatUntil>now?d.flat:0)+' Giáp; không dưới 0.',icon:{kind:'skill',id:'sylva_acid_rounds'},source:'Sylva đối phương',stacks:1,remaining:Math.max(d.flatUntil,d.acidUntil)-now,duration:statusDuration(d,d.flatUntil>d.acidUntil?'flatUntil':'acidUntil',5),priority:111});
    if(d.markUntil>now)result.push({id:'sylva:mark',group:'debuff',name:'Dấu Ký Sinh',description:'Nhận thêm '+(10+2*d.markRank)+'% toàn bộ sát thương từ Sylva đặt dấu.',icon:{kind:'skill',id:'sylva_parasitic_seed'},source:'Sylva đối phương',stacks:1,remaining:d.markUntil-now,duration:statusDuration(d,'markUntil',5),priority:110});
    if(d.rootUntil>now)result.push({id:'sylva:root',group:'debuff',name:'Trói',description:'Không thể di chuyển hoặc dash; vẫn bắn và dùng kỹ năng theo luật chung.',icon:{kind:'skill',id:'sylva_parasitic_seed'},source:'Ký Sinh',stacks:1,remaining:d.rootUntil-now,duration:statusDuration(d,'rootUntil',2),priority:112});
    if(d.slowUntil>now)result.push({id:'sylva:slow',group:'debuff',name:'Độc Trệ',description:'Giảm '+Math.round((1-d.slow)*100)+'% tốc độ di chuyển; kéo dài thêm 1 giây sau khi rời vùng.',icon:{kind:'skill',id:'sylva_acid_burst'},source:'Nổ Axit',stacks:1,remaining:d.slowUntil-now,duration:statusDuration(d,'slowUntil',1),priority:108});
    if(d.suppressUntil>now)result.push({id:'sylva:suppress',group:'debuff',name:'Sinh Trưởng Áp Chế',description:'Giảm 50% tốc độ di chuyển và 25% tổng tốc độ bắn.',icon:{kind:'skill',id:'sylva_deathbloom'},source:'Đại Thụ Diệt Sinh',stacks:1,remaining:d.suppressUntil-now,duration:statusDuration(d,'suppressUntil',3),priority:110});
   }

   const mark=argentState(rival).armorMarks.get(target.id);
   if(mark&&argentArmorMultiplier(rival,target)<1)result.push({id:'argent:mark',group:'debuff',name:'Kim Ấn',description:'Giảm 15% Giáp trong 4 giây; đợt đủ ba Phiến làm mới thời gian, không cộng dồn.',icon:{kind:'skill',id:'argent_heavenly_blade_array'},source:'Ngũ Kiếm Đồng Tâm',stacks:1,remaining:mark.until-rival.elapsed,duration:mark.duration,priority:110});
   const metal=argentState(rival).controls.get(target.id);
   if(metal&&argentMovement(rival,target)<1){const root=metal.rootUntil>rival.elapsed;result.push({id:'argent:control',group:'debuff',name:'Ghim Chặt',description:root?'Tạm giữ vị trí; vẫn có thể bắn và dùng kỹ năng theo luật chung.':'Giảm '+Math.round((1-metal.slow)*100)+'% tốc độ di chuyển.',icon:{kind:'skill',id:'argent_blade_recall'},source:'Argent đối phương',stacks:1,remaining:(root?metal.rootUntil:metal.slowUntil)-rival.elapsed,duration:statusDuration(metal,root?'rootUntil':'slowUntil',root?.8:1),priority:110});}

   const slow=riptideState(rival).slows.get(target.id);
   if(slow&&riptideMovement(rival,target)<1)for(const [id,value] of slow.sources)if(value.until>rival.elapsed)result.push({id:'riptide:slow:'+id,group:'debuff',name:'Dòng nước làm chậm',description:'Giảm '+Math.round((1-value.multiplier)*100)+'% tốc độ di chuyển; áp dụng slow mạnh nhất, không cộng dồn.',icon:{kind:'skill',id},source:'Riptide đối phương',stacks:1,remaining:value.until-rival.elapsed,duration:value.duration,priority:100});
   if(riptideSuppressed(rival,target))result.push({id:'riptide:pressure',group:'debuff',name:'Áp Chế Thủy Lực',description:'Gây ít hơn 25% sát thương lên Riptide sở hữu Hội Thủy khi còn trong bán kính 170.',icon:{kind:'skill',id:'riptide_confluence'},source:'Riptide đối phương',stacks:1,remaining:riptideState(rival).confluence!.until-rival.elapsed,duration:riptideState(rival).confluence!.until-riptideState(rival).confluence!.at,priority:100});
  }
  result.push(...coreCooldownStatuses(world), ...skillRankStatuses(world), ...equipmentStatuses(world));
  if (world.duel) {
    const addDuelStatus = (id: string, name: string, description: string, icon: StatusPresentation["icon"], remaining = Infinity, group: "buff" | "debuff" = "debuff", total = Infinity) => {
      result.push({ id, name, description, icon, group, source: "SOLO", stacks: 1, remaining, duration: total, priority: 115 });
    };
    if (world.duel.multiplier > 1) addDuelStatus("duel:damage", world.duel.multiplier >= 2 ? "TỬ CHIẾN" : "CUỒNG CHIẾN", `Sát thương hai bên tăng ${Math.round((world.duel.multiplier - 1) * 100)}%.`, { kind: "status", id: "mark" }, Infinity, "buff");
    if (s.duel?.healingBlocked) addDuelStatus("duel:no-heal", "SUDDEN DEATH", "Không thể hồi Máu trong hiệp phụ.", { kind: "status", id: "regen_off" });
    const opponent = world.duel.opponent;
    const target = opponent?.enemies.find(e => e.aircraftTarget?.world === world);
    if (opponent && target) {
      const interference = opponent.rankRuntime?.interference.get(target.id);
      if (interference && interference.until > opponent.elapsed) addDuelStatus("duel:interference", "Nhiễu Điện Tử", `Di chuyển -${Math.round((1 - interference.movement) * 100)}% · Tốc độ bắn -${Math.round((1 - interference.firing) * 100)}%.`, { kind: "skill", id: "electronic_interference" }, interference.until - opponent.elapsed, "debuff", 3);
      if (target.burn > 0) addDuelStatus("duel:burn", "Thiêu đốt", "Đang nhận sát thương thiêu đốt từ đối thủ.", { kind: "status", id: "burn" }, target.burn, "debuff", statusDuration(target,"burn",5));
      const anchor = opponent.rankRuntime?.anchor;
      if (anchor && Math.hypot(target.x - anchor.x, target.y - anchor.y) <= gravityAnchorValues(anchor.rank).radius) addDuelStatus("duel:anchor", "Neo Trọng Lực", "Giảm tốc độ di chuyển và bị hút về tâm vùng ảnh hưởng.", { kind: "skill", id: "gravity_anchor" }, Math.max(0, anchor.until - opponent.elapsed), "debuff", opponent.aircraft.activeEffectDurations?.gravity_anchor ?? 5);
      const laserArmor = opponent.skillCores.enemyEffects.get(target.id)?.armorUntil ?? 0;
      if (laserArmor > opponent.elapsed) addDuelStatus("duel:laser-armor", "Giáp bị suy yếu", "Giảm Giáp do Focus Laser của đối thủ.", { kind: "status", id: "armor" }, laserArmor - opponent.elapsed, "debuff", V.laserArmorDuration);
    }
  }
  for (const id of AIRCRAFT_CONFIGS[s.aircraftId].skillIds) {
    const timer = getActiveSkillDuration(world, id);
    if (timer) {
      const model = getSkillTooltipModel(s, id);
      result.push({ id: `skill:${id}`, group: "buff", name: model.title, icon: { kind: "skill", id },
        description: [model.description, ...model.detailRows.slice(1), ...model.coreRows].join(" "), source: "Kỹ năng", stacks: 1,
        remaining: timer.remaining, duration: timer.duration, progress: timer.progress, timeLabel: timer.timeLabel, priority: 100 });
    }
  }
  for (const entry of TIMED_STATUSES) {
    const remaining = (c.timers[entry.key] || 0) - c.time;
    if (remaining <= 0) continue;
    const model = getSkillTooltipModel(s, entry.skill);
    result.push({ id: entry.key, group: "buff", name: model.title, icon: {kind:"skill",id:entry.skill},
      description:model.description, source:"Kỹ năng", stacks: 1, remaining, duration: entry.duration, priority: 80 });
  }
  const shields = Object.entries(c.shields).filter(([key])=>key!=="overheal").filter(([, v]) => v.amount > 0 && v.until > c.time);
  if (shields.length) {
    const first = shields.reduce((a, b) => a[1].until < b[1].until ? a : b);
    result.push({ id: "shield", group: "buff", name: "Lá chắn", icon: { kind: "status", id: "shield" },
      description: `Lá chắn còn hấp thụ được ${amount(shields.reduce((n, [, v]) => n + v.amount, 0))} sát thương.`, source: "Lá chắn",
      stacks: 1, remaining: first[1].until - c.time, duration: first[1].duration ?? (first[0] === "reserve" ? 4 : 3), priority: 95 });
  }
  const acid = (c.timers.acidArmor || 0) - c.time;
  if (acid > 0) result.push({ id: "acidArmor", group: "debuff", name: "Ăn mòn", icon: { kind: "status", id: "acid" },
    description: "Giảm 30% Giáp của chiến đấu cơ.", source: "Địch · vùng axit", stacks: 1, remaining: acid,
    duration: negativeStatusDuration(s, 1.1), priority: 110 });
  // Aggregate the same status across live targets; show the earliest expiry, never sum timers.
  const enemyStates = [
    { id: "burn" as const, name: "Địch bị thiêu đốt", description: "90% Hỏa lực/s trong 5s; trúng mới làm mới thời gian.", key:"burn", duration:5, read: (e: CombatWorld["enemies"][number]) => e.burn },
    { id: "armor" as const, name: "Địch bị suy yếu", description: "Giảm 8% Giáp của địch.", key:"weakUntil", duration:4, read: (e: CombatWorld["enemies"][number]) => e.weakUntil - c.time },
    { id: "armor" as const, name: "Giáp địch bị nung chảy", description: "Giảm 20% Giáp trong 6s; trúng mới làm mới thời gian.", key:"burnArmorUntil", duration:6, read: (e: CombatWorld["enemies"][number]) => e.burnArmorUntil - c.time },
    { id: "armor" as const, name: "Điểm yếu bị khai thác", description: "Giảm 15% Giáp trong 5s.", key:"weakDebuffUntil", duration:5, read: (e: CombatWorld["enemies"][number]) => e.weakDebuffUntil - c.time },
    { id: "stun" as const, name: "Địch bị choáng", description: "Tạm ngừng hành động của địch.", key:"stun", duration:4, read: (e: CombatWorld["enemies"][number]) => e.stun },
  ];
  for (const entry of enemyStates) {
    const targets = world.enemies.filter(e=>e.hp>0&&entry.read(e)>0).sort((a,b)=>entry.read(a)-entry.read(b));
    const timers=targets.map(entry.read);
    if (timers.length) result.push({ id: `enemy:${entry.id}:${entry.name}`, group: "debuff", name: entry.name, icon: { kind: "status", id: entry.id },
      description: `${entry.description} Số địch đang chịu hiệu ứng: ${timers.length}.`, source: "Hiệu ứng trên địch",
      stacks: timers.length, badgeText: `×${timers.length}`, badgeKind: "stack", remaining: Math.min(...timers), duration: statusDuration(targets[0],entry.key,entry.duration), priority: 50 });
  }
  const status=s.status;
  const timed = [
    ["stunnedUntil","Choáng","stun","Không thể di chuyển, dùng kỹ năng hoặc bắn thường."],
    ["skillLockedUntil","Khóa kỹ năng","skill_lock","Tạm khóa kỹ năng; vẫn di chuyển và bắn thường."],
    ["resourceJammedUntil","Nhiễu tài nguyên","resource_jam","Giảm hồi tài nguyên; giữ nguyên tài nguyên đang có."],
    ["armorBrokenUntil","Vỡ giáp","armor","-35% Giáp."],
    ["regenDisabledUntil","Ngừng tái tạo","regen_off","Hồi HP theo thời gian bị vô hiệu."],
  ] as const;
  if(world.stageId!==6&&status.healingReceivedUntil>c.time) result.push({id:status.healingReceivedMultiplier===0?"healing_block":"healing_reduction",group:"debuff",name:status.healingReceivedMultiplier===0?"HỒI MÁU BỊ CHẶN":"HỒI MÁU -60%",icon:{kind:"status",id:"regen_off"},description:"Mưa Axit giảm mọi hồi máu nhận vào, kể cả lượng chuyển thành khiên dư.",source:"Tempest Crown · Mưa Axit",stacks:1,remaining:status.healingReceivedUntil-c.time,duration:status.durations.healingReceivedUntil??4,priority:115});
  for(const [key,name,icon,description] of timed) if(status[key]>c.time&&!(world.stageId===6&&["skillLockedUntil","resourceJammedUntil"].includes(key))) result.push({id:key,group:"debuff",name,icon:{kind:"status",id:icon},description,source:"Đòn địch",stacks:1,remaining:status[key]-c.time,duration:status.durations[key]??4,priority:110});
  const markNames={hunterMark:"Dấu săn mồi",suppression:"Áp chế",corrosion:"Ăn mòn",targetLock:"Khóa radar",hunted:"Bị truy sát"};
  // All five player marks accumulate hits via addStatusMark. Trigger/reset at a
  // threshold (including Hunted at 2) is not a hard single-instance status.
  for(const [key,mark] of Object.entries(status.marks)) if(mark && mark.until>c.time) result.push({id:key,group:"debuff",name:markNames[key as keyof typeof markNames],icon:{kind:"status",id:key==="corrosion"?"acid":key==="targetLock"?"radar":"mark"},description:`Dấu hiện tại: ${mark.count}. Tiếp tục trúng đòn có thể kích hoạt đòn trừng phạt.`,source:"Đòn địch",stacks:mark.count,badgeText:`×${mark.count}`,badgeKind:"stack",remaining:mark.until-c.time,duration:mark.window,priority:100});
  result.push(...forestStatuses(world));
    return result.filter(status=>status.remaining>0).map(status=>({ ...status, description:hiveCoreDescription(world.aircraft,status.icon.id,status.description),
    timer: Number.isFinite(status.remaining)&&Number.isFinite(status.duration)&&status.duration>0
      ? {phase:status.timerKind??'active',remaining:Math.max(0,status.remaining),total:Math.max(status.remaining,status.duration)}
      : {phase:'indefinite',remaining:Infinity,total:Infinity},
  } as StatusPresentation)).sort((a, b) => b.priority - a.priority || a.id.localeCompare(b.id));
}

function skillRankStatuses(world:CombatWorld):StatusPresentation[] {
  const s=world.aircraft,c=s.coreState,r=world.skillCores,result:StatusPresentation[]=[];
  const add=(row:number,id:SkillId,values:Partial<StatusPresentation>)=>{
    const model=getSkillTooltipModel(s,id);
    result.push({id:`skill-rank:${row}`,group:"buff",name:model.title,icon:{kind:"skill",id},description:model.description,source:"Kỹ năng",
      stacks:1,remaining:Infinity,duration:Infinity,priority:85,showNumericTimer:false,...values});
  };
  if(astraOrbitProtectionActive(world))add(153,"orbit_reversal",{badgeText:"−35%",badgeKind:"percent",timeLabel:world.astra?.orbit?"Bảo hộ · bắt giữ Tinh Đạn":"Bảo hộ · hội tụ và bắn trả"});
  const activeDecoys=world.decoys.some(d=>!d.clone&&d.active&&d.remaining>0);
  const cover=(c.timers.thermalCover||0)-c.time;
  if((skillRank(s, "decoy") >= 4)&&(activeDecoys||cover>0))add(124,"decoy",{remaining:activeDecoys?Infinity:cover,duration:V.thermalTail,badgeText:`−${V.thermalReduction*100}%`,badgeKind:"percent",showNumericTimer:!activeDecoys,timeLabel:activeDecoys?"Duy trì bởi mồi đang hoạt động":undefined});
  if((skillRank(s, "decoy") >= 3))for(const [id,cast] of r.decoyCasts)add(122,"decoy",{id:`core_122:${id}`,badgeText:`${number(cast.restored/getEffectiveAircraftStats(s).maxResource*100)}%`,badgeKind:"progress",progress:cast.restored/(getEffectiveAircraftStats(s).maxResource*V.decoyRefundCap),timeLabel:`Hồi Mana / giới hạn ${V.decoyRefundCap*100}% mỗi lần dùng`});
  if((skillRank(s, "armor_shield") >= 4)&&(s.activeEffects.armor_shield||0)>0)add(132,"armor_shield",{remaining:s.activeEffects.armor_shield!,duration:getSkillRuntimeValues(s,"armor_shield").duration,
    badgeText:`${number((c.stacks.shieldRefund||0)/getEffectiveAircraftStats(s).maxResource*100)}%`,badgeKind:"progress",showNumericTimer:true});
  if((skillRank(s, "missile_swarm") >= 3)){
    for(const salvo of r.salvos)add(130,"missile_swarm",{id:`core_130:${salvo.id}`,badgeText:`${salvo.data}/${V.dataLimit}`,badgeKind:"stack",progress:salvo.data/V.dataLimit,timeLabel:"Salvo đang bay",description:`${getSkillTooltipModel(s,"missile_swarm").description} Còn ${salvo.pending+salvo.live.size} tên lửa chưa kết thúc.`});
    const remaining=(c.timers.tacticalData||0)-c.time;
    if(remaining>0)add(130,"missile_swarm",{remaining,duration:V.dataDuration,badgeText:`+${number((c.stacks.tacticalData||0)*V.dataCrit*100)}%`,badgeKind:"percent",showNumericTimer:true,description:getSkillTooltipModel(s,"missile_swarm").description});
  }
  const reappearance=(c.timers.reappearanceBuff||0)-c.time;
  if((skillRank(s, "invisibility") >= 5)&&reappearance>0)add(142,"invisibility",{remaining:reappearance,duration:V.reappearanceDuration,showNumericTimer:true,timeLabel:"Cửa sổ bắn cường hóa"});
  const linger=world.decoys.filter(d=>d.clonePhase==="linger").reduce((n,d)=>Math.max(n,d.remaining),0);
  if((skillRank(s, "invisibility") >= 4)&&linger>0)add(141,"invisibility",{remaining:linger,duration:V.cloneLinger,showNumericTimer:true});
  return result;
}

/** Snapshot for the paused core inventory; no timers or React combat-frame updates. */
export function getCoreTelemetryPresentation(state: AircraftCombatState, id: CoreId): string[] {
  if (!isActiveCoreId(id)) return [];
  // A new core can emit different metrics depending on the build. Display only
  // observed values; a large ID must not fall through to legacy equipment counts.
  const values = state.coreState.telemetry?.[id] ?? {};
  const lines: string[] = [];
  for (const metric of Object.keys(values) as CoreMetric[]) {
    const value = values[metric];
    const label = CORE_METRIC_LABELS[metric];
    if (!label || !value || !Number.isFinite(value)) continue;
    lines.push(`${label}: ${number(value)}${metric === "cooldown" ? " giây" : ""}`);
  }
  return lines;
}
