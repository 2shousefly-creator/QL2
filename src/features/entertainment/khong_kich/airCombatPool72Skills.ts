import type { AircraftCombatState, EffectiveAircraftStats, SkillId } from './airCombatTypes';
import type { CombatWorld, EnemyEntity, ProjectileEntity } from './airCombatRuntime';
import { pool72RawRow, type Pool72IO, type Pool72Projectile } from './airCombatPool72Common';
import { finishAbsorbShield, observeExpansionResource, type ExpansionCast } from './airCombatExpansion';
import { isUltimate, rankValues, skillRank, STELLAR_LANCE_FIRST_DAMAGE, STELLAR_LANCE_LATER_DAMAGE } from './airCombatSkillRanks';
import { reduceRunningSkillCooldown } from './airCombatCooldowns';
import { recordCoreMetric } from './airCombatTelemetry';
import { isElite } from './airCombatWaves';
import { GAMEPLAY_SAFE_RECT as arena } from './airCombatConfig';
import { SKILL_BASE_VALUES as B, SKILL_CORE_VALUES as V } from './airCombatSkillCores';
import { circleVsAircraft, createHitResult, getEnemyHitbox, rectVsAircraft, segmentVsAircraft } from './airCombatHitboxes';
import { phantomLaserBounds } from './airCombatPhantom';
import { gravityAnchorValues } from './airCombatGravityAnchor';
import { ARGENT, argentValues } from './airCombatArgentConfig';
import { argentState } from './airCombatArgentRuntime';
import { cinderValues } from './airCombatCinderConfig';
import { cinderStacks, cinderWaveRadius } from './airCombatCinderRuntime';
import { RIPTIDE, riptideValues } from './airCombatRiptideConfig';
import { riptideBladePoints } from './airCombatRiptideRuntime';
import { sylvaValues } from './airCombatSylvaConfig';
import { sylvaState } from './airCombatSylvaRuntime';
import { TERRA, terraCannonDamage, terraValues } from './airCombatTerraConfig';
import { terraState } from './airCombatTerraRuntime';
import { poolDefenseVoid } from './airCombatPool72Defense';

type Point = { x:number; y:number };
type Replay = (io:Pool72IO, elapsed:number, previous:number) => boolean;
type RecordedShot = { delay:number; template:Pool72Projectile; later?:number };
type Echo = {
  id:SkillId; cast:ExpansionCast; at:number; rank:number; power:number;
  shots:RecordedShot[]; recall?:Point[]; pressure?:number; cannonMultiplier?:number;
  temper?:number; crit?:number; used?:number; replay?:Replay; previous:number;
};
type Insurance = {
  id:SkillId; spent:number; cast:ExpansionCast; live:Set<number>;
  launched:boolean; invalid:boolean; hit:boolean;
};
type SkillRun = {
  first:WeakSet<ExpansionCast>;
  insured:Map<ExpansionCast,Insurance>;
  shieldBonus:WeakMap<ExpansionCast,number>;
  pendingReset:Set<SkillId>;
  volleys:WeakSet<object>;
  decoy?:Point & { until:number };
  echo?:Echo;
  supplies:number;
};
const runs = new WeakMap<AircraftCombatState,SkillRun>();
function run(s:AircraftCombatState):SkillRun {
  let data = runs.get(s);
  if (!data) {
    data = { first:new WeakSet(), insured:new Map(), shieldBonus:new WeakMap(),
      pendingReset:new Set(), volleys:new WeakSet(), supplies:0 };
    runs.set(s,data);
  }
  return data;
}
const owns = (s:AircraftCombatState,row:number) => s.selectedCores.includes('core_' + pool72RawRow(row));
const ready = (io:Pool72IO,row:number) => io.has(row) && (io.world.aircraft.coreState.timers['poolReady' + row] ?? 0) <= io.now;
function trigger(io:Pool72IO,row:number,seconds:number) {
  const s = io.world.aircraft;
  s.coreState.timers['poolReady' + row] = io.now + seconds;
  recordCoreMetric(s,pool72RawRow(row),'procs',1);
}
function restore(io:Pool72IO,amount:number,row:number) {
  const s = io.world.aircraft, before = s.currentResource;
  s.currentResource = Math.min(io.stats.maxResource,before + amount);
  observeExpansionResource(s,io.stats.maxResource);
  recordCoreMetric(s,pool72RawRow(row),'resource',s.currentResource - before);
  if (row !== 49) io.emit('resource',io.world.playerX,io.world.playerY,32);
}
function nearest(io:Pool72IO,x = io.world.playerX,y = io.world.playerY) {
  const distance = (e:EnemyEntity) => (e.x - x) ** 2 + (e.y - y) ** 2;
  return io.targets().sort((a,b) => distance(a) - distance(b) || a.id - b.id);
}

/** Total multipliers apply before the common fire-rate cap. */
export function pool72SkillStats(s:AircraftCombatState,stats:EffectiveAircraftStats,includeTemporary = true) {
  if (owns(s,16)) { stats.maxHp *= .88; stats.firepower *= 1.21; }
  if (includeTemporary && owns(s,33) && (s.coreState.timers.poolSalvoUntil ?? 0) > s.coreState.time)
    stats.totalFireRateMultiplier *= 1.4;
}
export function pool72SkillValues(s:AircraftCombatState,id:SkillId,v:{ cost:number; cooldown:number; upkeepPerSecond:number }) {
  if (isUltimate(id)) return;
  const sealed = owns(s,62), factor = (owns(s,34) ? 1.25 : 1) * (sealed ? .75 : 1);
  v.cost *= factor;
  v.upkeepPerSecond *= factor;
  // Change base only. Stage haste, minimum and debt still resolve downstream.
  v.cooldown *= (owns(s,35) ? .78 : 1) * (sealed ? .70 : 1);
}
export const pool72UltimateDisabled = (s:AircraftCombatState,id:SkillId) => owns(s,62) && isUltimate(id);
export const pool72SkillIncoming = (s:AircraftCombatState) => owns(s,71) ? 1.3 : 1;
function combatBonus(io:Pool72IO) {
  return !io.has(71) ? 1 : io.world.aircraft.currentHp < .30 * io.stats.maxHp ? 1.70 : 1.50;
}
const directBonus = (io:Pool72IO) => (io.has(34) ? 1.4 : 1) * (io.has(62) ? 1.45 : 1);

function spendShield(io:Pool72IO) {
  const s = io.world.aircraft, c = s.coreState, cap = .10 * io.stats.maxHp;
  let left = cap;
  const layers:{ until:number; spend:(n:number) => number }[] = [];
  for (const [key,sh] of Object.entries(c.shields)) {
    if (sh.amount <= 0 || sh.until <= io.now || sh.settled) continue;
    layers.push({ until:sh.until, spend:n => {
      const spent = Math.min(n,sh.amount);
      sh.amount -= spent;
      if (sh.amount <= 0) {
        // Settle as expired, never as an enemy breaking the shield.
        sh.until = c.time;
        finishAbsorbShield(s,sh);
        delete c.shields[key];
      }
      return spent;
    }});
  }
  const armor = s.aircraftId === 'terra' ? terraState(io.world).armor : undefined;
  if (armor && armor.until > io.world.elapsed && armor.reserve > 0) {
    layers.push({ until:io.now + armor.until - io.world.elapsed, spend:n => {
      const spent = Math.min(n,armor.reserve);
      armor.reserve -= spent;
      c.stacks.terraReserve = armor.reserve;
      return spent;
    }});
  }
  for (const layer of layers.sort((a,b) => a.until - b.until)) {
    left -= layer.spend(left);
    if (left <= 0) break;
  }
  return cap > 0 ? .50 * (cap - left) / cap : 0;
}

// Pure defense, passive triggers, status damage and summons are not direct casts.
const directSkills = new Set<SkillId>([
  'terra_seismic_cannon','terra_strata_clamp','sylva_acid_burst','sylva_parasitic_seed',
  'argent_blade_cast','argent_blade_recall','riptide_tidal_blades','riptide_confluence',
  'cinder_heat_wave','predator_lock','heavy_bomb','gravity_anchor','focus_laser',
  'electronic_interference','stellar_lance','orbit_reversal'
]);
const projectileSkills = new Set<SkillId>([
  'stellar_lance','orbit_reversal','predator_lock','sylva_acid_burst','sylva_parasitic_seed',
  'argent_blade_cast','argent_blade_recall','riptide_tidal_blades'
]);
function armEcho(io:Pool72IO,id:SkillId,cast:ExpansionCast):Echo {
  const w = io.world, s = w.aircraft, rank = skillRank(s,id);
  const echo:Echo = { id,cast,rank,at:io.now,power:io.stats.firepower * directBonus(io) * combatBonus(io) * .65,shots:[],previous:-1 };
  if (id === 'terra_seismic_cannon') {
    const t = terraState(w);
    echo.pressure = t.pressure;
    echo.cannonMultiplier = t.ultimate && t.ultimate.until > w.elapsed ? terraValues('terra_geocore_overdrive',t.ultimate.rank).cannonMultiplier : 1;
  }
  if (id === 'argent_blade_recall') {
    const a = argentState(w);
    echo.recall = a.blades.filter(b => b.phase === 'wait').map(b => ({ x:b.x,y:b.y }));
    echo.temper = a.temperUntil > w.elapsed ? a.temper : 0;
    echo.crit = rank >= 5 ? 1 + .75 * Math.min(1,io.stats.criticalChance) : 1;
  }
  s.coreState.timers.poolEchoUntil = io.now + 3;
  trigger(io,60,18);
  io.emit('portal',w.playerX,w.playerY,40);
  return echo;
}

function restartSkills(io:Pool72IO) {
  const s = io.world.aircraft, data = run(s);
  for (const id of Object.keys(s.skillRanks) as SkillId[]) {
    if (!skillRank(s,id) || isUltimate(id)) continue;
    if (s.coreState.deferredCooldowns[id] !== undefined) {
      // Keep the active channel; consume its cooldown when it would have started.
      data.pendingReset.add(id);
    } else {
      const saved = reduceRunningSkillCooldown(s,id,s.cooldowns[id] ?? 0);
      recordCoreMetric(s,pool72RawRow(61),'cooldown',saved);
    }
  }
  restore(io,.40 * io.stats.maxResource,61);
  trigger(io,61,22);
  io.emit('ring',io.world.playerX,io.world.playerY,80);
}
export function pool72ResetDeferred(s:AircraftCombatState,id:SkillId):boolean {
  if (!runs.get(s)?.pendingReset.delete(id)) return false;
  recordCoreMetric(s,pool72RawRow(61),'cooldown',s.cooldowns[id] ?? 0);
  return true;
}
export function pool72AfterCast(io:Pool72IO,id:SkillId,spent:number,cast:ExpansionCast) {
  const w = io.world, s = w.aircraft, c = s.coreState, data = run(s), ultimate = isUltimate(id);
  const max = io.stats.maxResource, remaining = s.currentResource;
  if (spent > 0 && max > 0) {
    if (!ultimate && (cast.resourceRatio ?? (remaining + spent) / max) >= 1 - 1e-8 && ready(io,10)) {
      trigger(io,10,7); restore(io,.50 * spent,10);
    }
    if (remaining < .20 * max && ready(io,11)) {
      trigger(io,11,14); restore(io,.20 * max,11);
    }
    if (io.has(37)) {
      let charge = (c.stacks.poolShockCharge ?? 0) + spent;
      if (charge + 1e-8 >= .40 * max) {
        charge = Math.max(0,charge - .40 * max);
        io.emit('seismic',w.playerX,w.playerY,110);
        for (const e of nearest(io).slice(0,5)) {
          io.emit('impact',e.x,e.y,26); io.damage(e,2.3 * io.stats.firepower,37);
        }
        recordCoreMetric(s,pool72RawRow(37),'procs',1);
      }
      c.stacks.poolShockCharge = charge;
    }
  }
  if (ultimate) {
    if (io.has(33)) {
      c.timers.poolSalvoUntil = c.time + 7;
      c.stacks.poolSalvos = 4;
      io.emit('muzzle',w.playerX,w.playerY,46);
      recordCoreMetric(s,pool72RawRow(33),'procs',1);
    }
    if (ready(io,61)) restartSkills(io);
    return;
  }
  if (ready(io,48)) {
    data.decoy = { x:w.playerX,y:w.playerY,until:io.now + 2.5 };
    trigger(io,48,9);
    io.emit('afterimage',w.playerX,w.playerY,44,undefined,undefined,.2);
  }
  if (!directSkills.has(id)) return;
  if (ready(io,39)) {
    const bonus = spendShield(io);
    if (bonus > 0) {
      data.shieldBonus.set(cast,bonus);
      trigger(io,39,6);
      io.emit('shield',w.playerX,w.playerY,42);
    }
  }
  if (io.has(51) && projectileSkills.has(id)) {
    data.insured.set(cast,{ id,spent,cast,live:new Set(),launched:false,invalid:false,hit:false });
  }
  if (ready(io,60)) data.echo = armEcho(io,id,cast);
}

export function pool72SalvoHit(io:Pool72IO,enemy:EnemyEntity,volley:object) {
  if (!io.has(33)) return;
  const s = io.world.aircraft, c = s.coreState;
  if ((c.timers.poolSalvoUntil ?? 0) <= c.time || !(c.stacks.poolSalvos > 0)) return;
  const seen = run(s).volleys;
  if (!volley || seen.has(volley)) return;
  seen.add(volley);
  c.stacks.poolSalvos--;
  restore(io,.05 * io.stats.maxResource,33);
  io.emit('impact',enemy.x,enemy.y,28);
  io.damage(enemy,.65 * io.stats.firepower,33);
  recordCoreMetric(s,pool72RawRow(33),'shots',1);
}

export function poolSkillDecoy(world:CombatWorld) {
  const d = runs.get(world.aircraft)?.decoy, now = world.aircraft.coreState.time;
  if (!d || d.until <= now || !owns(world.aircraft,48)) return;
  return { x:d.x,y:d.y,remaining:d.until-now };
}
export function pool72Decoy(world:CombatWorld,enemy?:EnemyEntity) {
  if (!enemy || enemy.aircraftTarget || enemy.type === 'boss' || isElite(enemy.type)) return;
  const d = poolSkillDecoy(world);
  if (d && Math.hypot(enemy.x-d.x,enemy.y-d.y) <= 300) return d;
}


/** Called for non-core damage only. The first contact belongs to its cast, not
 * to the most recently pressed skill or to every target along a piercing ray. */
export function pool72SkillDamage(
  io: Pool72IO, enemy: EnemyEntity, raw: number, basic: boolean, skillHit: boolean,
  id: SkillId | undefined, cast: ExpansionCast | undefined, direct: boolean
): number {
  if ((!basic && !skillHit) || raw <= 0) return 1;
  const total = combatBonus(io);
  if (!direct || !skillHit || !id || isUltimate(id) || !directSkills.has(id)) return total;
  // Persistent floor damage, status ticks and triggered secondary pulses are not direct hits.
  if (id === 'sylva_acid_burst' && sylvaState(io.world).zones.some(z => z.at <= io.world.elapsed)) return total;
  if (id === 'cinder_heat_wave' && !((io.world.aircraft.activeEffects[id] ?? 0) > 0)) return total;
  if (id === 'gravity_anchor' && raw <= io.stats.firepower * gravityAnchorValues(skillRank(io.world.aircraft,id)).tickDamage + 1e-6) return total;
  const normal = total * directBonus(io);
  if (!cast) return normal;
  const data = runs.get(io.world.aircraft);
  if (!data) return normal;
  const miss = data.insured.get(cast);
  if (miss) miss.hit = true;
  if (data.first.has(cast)) return normal;
  data.first.add(cast);
  if (ready(io,69)) {
    trigger(io,69,12);
    poolDefenseVoid(io,enemy);
  }
  const charge = data.shieldBonus.get(cast) ?? 0;
  data.shieldBonus.delete(cast);
  return normal * (1 + charge);
}

export function pool72SkillShot(world: CombatWorld, p: ProjectileEntity) {
  if (p.owner !== 'player' || p.source !== 'skill' || !p.skillId || !p.expansionCast || p.telemetryCore) return;
  const s = world.aircraft, data = runs.get(s);
  if (!data) return;
  const insured = data.insured.get(p.expansionCast);
  if (insured) {
    insured.launched = true;
    insured.live.add(p.id);
  }
  const echo = data.echo;
  if (!echo || echo.cast !== p.expansionCast || (echo.used === undefined && s.coreState.time >= echo.at + 3)) return;
  // Copy only damaging kinematics. Never retain a reference to a pooled projectile,
  // an ability's hit list, or any control/healing/summon side effect.
  const later = p.skillId === 'stellar_lance'
    ? p.rawDamage * STELLAR_LANCE_LATER_DAMAGE[echo.rank - 1] / STELLAR_LANCE_FIRST_DAMAGE[echo.rank - 1]
    : undefined;
  echo.shots.push({
    delay:s.coreState.time - echo.at, later,
    template:{ owner:'player',source:'core',procFree:true,telemetryCore:pool72RawRow(60),
      x:p.x - world.playerX,y:p.y - world.playerY,vx:p.vx,vy:p.vy,radius:p.radius,
      rawDamage:p.rawDamage,homing:p.homing,turnRate:p.turnRate,targetId:p.targetId,
      lifetime:p.lifetime,color:p.color,ammoVisualKey:p.ammoVisualKey,penetrationRemaining:p.penetrationRemaining }
  });
}
export function pool72ShotEnd(world: CombatWorld, p: ProjectileEntity) {
  if (p.owner !== 'player' || !p.expansionCast) return;
  const miss = runs.get(world.aircraft)?.insured.get(p.expansionCast);
  if (!miss || !miss.live.delete(p.id)) return;
  if (p.hitIds.length > 0) miss.hit = true; // Includes contact with a projectile-blocking shield.
  if (p.homing && (p.targetId == null || !world.enemies.some(e => e.id === p.targetId && e.hp > 0))) miss.invalid = true;
}
function settleInsurance(io: Pool72IO, data: SkillRun) {
  const w = io.world, s = w.aircraft;
  for (const [cast,m] of data.insured) {
    if (m.hit || m.invalid || !io.has(51)) { data.insured.delete(cast); continue; }
    // These native aircraft represent their missiles as custom flight entities
    // rather than ProjectileEntity. Wait for the whole outgoing/returning group.
    if (m.id === 'sylva_acid_burst' || m.id === 'sylva_parasitic_seed') {
      const a = sylvaState(w);
      if (a.flights.some(f => f.skill === m.id)) { m.launched = true; continue; }
      if (m.id === 'sylva_acid_burst' && a.zones.length > 0) m.launched = true;
    } else if (m.id === 'argent_blade_cast' || m.id === 'argent_blade_recall') {
      const a = argentState(w);
      if (m.id === 'argent_blade_cast' ? a.launch : a.recall) { m.launched = true; continue; }
    } else if (m.id === 'riptide_tidal_blades') {
      m.launched = true;
      if ((s.activeEffects[m.id] ?? 0) > 0) continue;
    } else {
      if (m.live.size) continue;
      if (m.id === 'orbit_reversal' && w.astra?.orbitReleases?.some(r => r.expansionCast === cast)) continue;
      if (m.id === 'stellar_lance' && w.astra?.meteorSpears?.some(b => b.expansionCast === cast)) continue;
      if (s.coreState.deferredCooldowns[m.id] !== undefined) continue;
    }
    data.insured.delete(cast);
    if (!m.launched || !ready(io,51)) continue;
    // If another reset allowed a later cast while these bullets were still
    // airborne, never reduce that second cast's cooldown.
    if (s.coreState.expansion?.casts[m.id] === cast) {
      const deferred = s.coreState.deferredCooldowns[m.id];
      if (deferred !== undefined) {
        // Sylva's projectile can miss while its acid field is still active.
        // Halve that cast's pending cooldown, without ending the field.
        s.coreState.deferredCooldowns[m.id] = deferred * .50;
      } else {
        const saved = reduceRunningSkillCooldown(s,m.id,(s.cooldowns[m.id] ?? 0) * .50);
        recordCoreMetric(s,pool72RawRow(51),'cooldown',saved);
      }
    }
    restore(io,.35 * m.spent,51);
    trigger(io,51,10);
  }
}

export function pool72EchoReady(s: AircraftCombatState, id: SkillId) {
  const e = runs.get(s)?.echo;
  return !!e && e.id === id && e.used === undefined && s.coreState.time < e.at + 3 && owns(s,60);
}
function singleBurst(delay: number, action: (io: Pool72IO) => void): Replay {
  return (io,t) => {
    if (t + 1e-8 < delay) return false;
    action(io);
    return true;
  };
}
const player = (io: Pool72IO) => ({ x:io.world.playerX,y:io.world.playerY });
function burst(io: Pool72IO, center: Point, radius: number, raw: number) {
  io.emit('ring',center.x,center.y,radius);
  for (const e of io.targets()) if (circleVsAircraft(center.x,center.y,radius,getEnemyHitbox(e))) io.damage(e,raw,60);
}
function cluster(io: Pool72IO, radius: number) {
  const targets = nearest(io), focus = targets.find(e => e.id === io.world.playerTargetId);
  if (focus) return { x:focus.x,y:focus.y };
  let center = { x:io.world.playerX,y:io.world.playerY - 140 }, best = -1;
  for (const e of targets) {
    const n = targets.filter(t => Math.hypot(t.x-e.x,t.y-e.y) <= radius + t.radius).length;
    if (n > best) { center = { x:e.x,y:e.y }; best = n; }
  }
  return center;
}
function replayShots(echo: Echo): Replay {
  let cursor = 0;
  return (io,t) => {
    const s = io.world.aircraft;
    while (cursor < echo.shots.length && echo.shots[cursor].delay <= t + 1e-8) {
      const { template:p,later } = echo.shots[cursor++];
      const mult = .65 * directBonus(io) * combatBonus(io);
      const target = p.homing ? io.targets().find(e => e.id === p.targetId) ?? nearest(io)[0] : undefined;
      const shot = io.spawn({ ...p,x:io.world.playerX + p.x,y:io.world.playerY + p.y,
        targetId:target?.id ?? null,rawDamage:p.rawDamage * mult });
      if (shot && later !== undefined) shot.astraLance = { later:later * mult };
    }
    const originalActive = s.coreState.expansion?.casts[echo.id] === echo.cast && s.coreState.deferredCooldowns[echo.id] !== undefined;
    return cursor >= echo.shots.length && !originalActive && !io.world.astra?.orbitReleases?.some(r => r.expansionCast === echo.cast);
  };
}
function replayArgent(io: Pool72IO, echo: Echo): Replay {
  const origin = player(io), { id,rank,power } = echo, recall = id === 'argent_blade_recall';
  const speed = recall ? ARGENT.recallSpeed * (rank >= 2 ? ARGENT.recallUpgrade : 1) : ARGENT.speed;
  const points = recall ? (echo.recall ?? []) : ARGENT.fan.map(deg => ({
    x:origin.x + Math.sin(deg * Math.PI/180) * ARGENT.range,
    y:origin.y - Math.cos(deg * Math.PI/180) * ARGENT.range
  }));
  const raw = power * argentValues(recall ? 'argent_blade_recall' : 'argent_blade_cast',rank).damageMultiplier * (echo.crit ?? 1);
  const hits = new Map<number,number>();
  const paths = points.map(p => {
    const a = recall ? p : origin, b = recall ? origin : p, seconds = Math.max(.001,Math.hypot(b.x-a.x,b.y-a.y) / speed);
    io.emit('star',a.x,a.y,12,b.x,b.y,seconds);
    return { a,b,seconds,seen:new Set<number>() };
  });
  return (step,t,last) => {
    const targets = step.targets(), hit = createHitResult();
    for (const { a,b,seconds,seen } of paths) {
      if (last >= seconds) continue;
      const from = Math.max(0,last / seconds), to = Math.min(1,t / seconds);
      const x = a.x + (b.x-a.x)*from, y = a.y + (b.y-a.y)*from;
      const ex = a.x + (b.x-a.x)*to, ey = a.y + (b.y-a.y)*to;
      for (const e of targets) {
        if (seen.has(e.id) || !segmentVsAircraft(x,y,ex,ey,ARGENT.width/2,getEnemyHitbox(e),hit).hit) continue;
        const n = (hits.get(e.id) ?? 0) + 1;
        hits.set(e.id,n);
        const falloff = !recall && rank < 3 && seen.size ? .75 : 1;
        seen.add(e.id);
        const extra = recall && n === 1 ? (echo.temper ?? 0) * ARGENT.temperBonus : !recall && rank >= 5 && n === 2 ? 1 : 0;
        step.damage(e,raw * falloff + power * extra,60);
      }
    }
    return paths.every(p => t >= p.seconds);
  };
}


function replayBlades(echo: Echo): Replay {
  const seen = [new Set<number>(),new Set<number>()];
  const raw = echo.power * riptideValues('riptide_tidal_blades',echo.rank).damageMultiplier;
  return (io,t,previous) => {
    const hit = createHitResult(), targets = io.targets(), { x,y } = player(io);
    for (let pass=0;pass<2;pass++) {
      const start = Math.max(0,previous,pass*RIPTIDE.bladePass), end = Math.min(t,(pass+1)*RIPTIDE.bladePass);
      if (end < start) continue;
      if (previous < pass*RIPTIDE.bladePass) io.emit('ring',x,y,RIPTIDE.bladeRadius);
      const steps = Math.max(1,Math.ceil((end-start)/.006));
      for (let j=0;j<=steps;j++) for (let side=0;side<2;side++) {
        const pts = riptideBladePoints(x,y,start+(end-start)*j/steps,side);
        for (const e of targets) {
          if (seen[pass].has(e.id) || e.hp <= 0) continue;
          const box = getEnemyHitbox(e);
          for (let k=1;k<pts.length;k++) {
            if (!segmentVsAircraft(pts[k-1].x,pts[k-1].y,pts[k].x,pts[k].y,RIPTIDE.bladeHalfWidth,box,hit).hit) continue;
            seen[pass].add(e.id);
            io.damage(e,raw * (pass === 1 && echo.rank >= 3 && seen[0].has(e.id) ? 1.2 : 1),60);
            break;
          }
        }
      }
    }
    return t >= 2*RIPTIDE.bladePass;
  };
}
/** No second call to castSkill. This scheduler owns only the damage portion:
 * independent geometry and hit lists, no CC, summons, heals, resets or refunds. */
function makeReplay(io: Pool72IO, echo: Echo): Replay {
  const { id,rank,power } = echo;
  const origin = player(io);
  switch (id) {
    case 'predator_lock':
    case 'orbit_reversal':
    case 'stellar_lance':
      return replayShots(echo);
    case 'argent_blade_cast':
    case 'argent_blade_recall':
      return replayArgent(io,echo);
    case 'riptide_tidal_blades':
      return replayBlades(echo);
    case 'riptide_confluence': {
      const v = riptideValues(id,rank);
      return (step,t,last) => {
        if (t >= RIPTIDE.pullDuration && last < RIPTIDE.pullDuration) burst(step,player(step),RIPTIDE.confluenceRadius,power * v.damageMultiplier);
        if (t >= v.duration && rank >= 5) burst(step,player(step),RIPTIDE.secondRadius,power * RIPTIDE.secondDamage);
        return t >= v.duration;
      };
    }
    case 'terra_seismic_cannon': {
      const v = terraValues(id,rank);
      const raw = terraCannonDamage(power,(echo.pressure ?? 0) * .65 * directBonus(io) * combatBonus(io),rank,echo.cannonMultiplier);
      return singleBurst(v.duration,step => {
        const { x,y } = player(step);
        step.emit('seismic',x,y,TERRA.cannonWidth,x,y - TERRA.cannonRange);
        for (const e of step.targets()) if (e.y <= y && y-e.y <= TERRA.cannonRange && Math.abs(e.x-x) <= TERRA.cannonWidth/2) step.damage(e,raw,60);
      });
    }
    case 'terra_strata_clamp': {
      const v = terraValues(id,rank), center = cluster(io,TERRA.clampRadius);
      return singleBurst(v.duration,step => burst(step,center,TERRA.clampRadius,power * v.damageMultiplier));
    }
    case 'sylva_acid_burst':
    case 'sylva_parasitic_seed': {
      const center = cluster(io,170), v = sylvaValues(id,rank);
      const travel = Math.max(.12,Math.hypot(center.x-origin.x,center.y-origin.y)/600);
      io.emit('star',origin.x,origin.y,16,center.x,center.y,travel);
      return singleBurst(travel,step => burst(step,center,170,power * v.damageMultiplier));
    }
    case 'cinder_heat_wave': {
      const v = cinderValues(id,rank), radius = cinderWaveRadius(origin.x,origin.y), seen = new Set<number>();
      io.emit('fire',origin.x,origin.y,radius*2,undefined,undefined,v.duration);
      return (step,t) => {
        for (const e of step.targets()) {
          if (seen.has(e.id) || !circleVsAircraft(origin.x,origin.y,radius * Math.min(1,t/v.duration),getEnemyHitbox(e))) continue;
          seen.add(e.id);
          step.damage(e,power * (v.damageMultiplier + v.perStack * cinderStacks(step.world,e.id)),60);
        }
        return t >= v.duration;
      };
    }
    case 'heavy_bomb': {
      const v = rankValues(io.world.aircraft,id);
      const mid = { x:(arena.left + arena.right)/2,y:(arena.top + arena.bottom)/2 };
      const flash = (step: Pool72IO, ratio: number) => {
        step.emit('seismic',mid.x,mid.y,360);
        for (const e of step.targets()) if (e.x+e.radius>=arena.left && e.x-e.radius<=arena.right && e.y+e.radius>=arena.top && e.y-e.radius<=arena.bottom) step.damage(e,power * ratio,60);
      };
      return (step,t,last) => {
        if (last < B.bombFuse && t >= B.bombFuse) flash(step,'damageMultiplier' in v ? v.damageMultiplier : 0);
        if (rank >= 3 && t >= B.bombFuse + V.aftershockDelay) flash(step,V.aftershockDamage);
        return t >= B.bombFuse + (rank >= 3 ? V.aftershockDelay : 0);
      };
    }
    case 'gravity_anchor': {
      const v = gravityAnchorValues(rank), center = cluster(io,v.radius);
      // The pull, slow and projectile destruction are never repeated.
      return singleBurst(5,step => burst(step,center,v.radius,power * v.collapse));
    }
    case 'focus_laser': {
      const v = rankValues(io.world.aircraft,id);
      const charge = 'charge' in v ? v.charge : 0, ticks = Math.round(('duration' in v ? v.duration : 0)/B.laserTick);
      const raw = power * ('damageMultiplier' in v ? v.damageMultiplier : 0);
      let fired = 0;
      return (step,t) => {
        const pos = player(step), beam = phantomLaserBounds(pos.x,pos.y);
        while (fired < ticks && t + 1e-8 >= charge + (fired+1) * B.laserTick) {
          fired++;
          step.emit('purge-beam',pos.x,pos.y,beam.right-beam.left,pos.x,beam.top,B.laserTick);
          for (const e of step.targets()) if (rectVsAircraft(beam.left,beam.top,beam.right,beam.bottom,getEnemyHitbox(e))) step.damage(e,raw,60);
        }
        return fired >= ticks;
      };
    }
    case 'electronic_interference': {
      const waves = (rank >= 5 ? [0,.8,1.6] : rank >= 2 ? [0,1] : [0]).map(at => ({ at,seen:new Set<number>() }));
      const range = Math.hypot(arena.width,arena.height);
      return (step,t,last) => {
        for (const wave of waves) {
          if (t < wave.at) continue;
          if (last < wave.at) step.emit('ring',origin.x,origin.y,range);
          const radius = (t-wave.at)*720, inner = (last-wave.at)*720 - 32;
          for (const e of step.targets()) {
            const d = Math.hypot(e.x-origin.x,e.y-origin.y);
            if (wave.seen.has(e.id) || d < inner-e.radius || d > radius+e.radius) continue;
            wave.seen.add(e.id);
            step.damage(e,power * (wave.at === 0 ? 1 : .70),60);
          }
        }
        return t >= waves[waves.length-1].at + (range+32)/720;
      };
    }
    default:
      return () => true;
  }
}
export function pool72TryEcho(io: Pool72IO, id: SkillId): boolean {
  const s = io.world.aircraft, echo = runs.get(s)?.echo;
  if (!echo || !pool72EchoReady(s,id)) return false;
  echo.used = io.now;
  delete s.coreState.timers.poolEchoUntil;
  echo.replay = makeReplay(io,echo);
  io.emit('portal',io.world.playerX,io.world.playerY,54);
  recordCoreMetric(s,pool72RawRow(60),'successes',1);
  return true;
}

function supply(io: Pool72IO) {
  const w = io.world, { x,y } = player(io);
  const result = Math.min(2,Math.floor(w.random()*3));
  w.aircraft.coreState.timers.poolSupplyUntil = io.now + 2;
  w.aircraft.coreState.stacks.poolSupplyResult = result + 1;
  io.emit(result === 0 ? 'resource' : result === 1 ? 'shield' : 'star',x,y-35,32,undefined,undefined,1);
  if (result === 0) restore(io,.25 * io.stats.maxResource,49);
  else if (result === 1) io.shield('poolSupply',.12 * io.stats.maxHp,5,49);
  else {
    for (let i=0;i<3;i++) {
      const enemies = nearest(io), target = enemies.length ? enemies[i % enemies.length] : undefined;
      const ex = target?.x ?? x + (i-1)*90, ey = target?.y ?? arena.top;
      io.emit('star',x+(i-1)*10,y,24,ex,ey,.4);
      if (target) io.damage(target,io.stats.firepower,49);
    }
  }
  recordCoreMetric(w.aircraft,pool72RawRow(49),'rewards',1);
}
export function pool72SkillsTick(io: Pool72IO, dt: number) {
  const w = io.world, s = w.aircraft;
  if (!(dt > 0) || w.ended || w.destruction || w.aftermath || s.currentHp <= 0 || w.waveState !== 'combat') return;
  const data = runs.get(s) ?? (io.has(49) ? run(s) : undefined);
  if (!data) return;
  if (io.has(49)) {
    data.supplies += dt;
    if (data.supplies >= 10 - 1e-8) { data.supplies = Math.max(0,data.supplies-10); supply(io); }
  } else data.supplies = 0;
  if (data.decoy && data.decoy.until <= io.now) data.decoy = undefined;
  if (data.insured.size) settleInsurance(io,data);
  const echo = data.echo;
  if (!echo) return;
  if (!io.has(60) || (echo.used === undefined && io.now >= echo.at + 3)) { data.echo = undefined; return; }
  if (echo.used !== undefined && echo.replay) {
    const age = io.now - echo.used;
    if (echo.replay(io,age,echo.previous)) data.echo = undefined;
    echo.previous = age;
  }
}
/** Interrupted casts are retired silently; no ghost shot, cooldown credit or refund. */
export function pool72CancelSkills(world: CombatWorld) {
  const s = world.aircraft, data = runs.get(s);
  if (!data) return;
  data.insured.clear();
  data.pendingReset.clear();
  data.echo = undefined;
  data.decoy = undefined;
  delete s.coreState.timers.poolEchoUntil;
  delete s.coreState.timers.poolSalvoUntil;
  delete s.coreState.stacks.poolSalvos;
}

