import { sieged } from './goals';
import { BUILD_LIMIT, ROSTER, SPECS, WARHEAD, seaborne, type Unit } from './arsenal';
import { REPAIR_COST, ready, repairWait, requiredHQ, seenBy, upgradeOf, type Actor } from './battle';
import { profile } from './career';
import type { Enemy } from './enemy';
import { supplied } from './tempo';

// More of everything for a match that goes on: a second line of workshops
// first, then guns.
const GROWTH = [['barracks',2,260],['factory',2,330],['special',2,420],['sam',2,450],['airfield',2,480],['bunker',2,520],['yard',3,560],['tower',4,640],['sam',4,760],['bunker',4,820]] as const;
// The superweapon is for matches that have gone on for this long, whatever the
// commander would like.
const LAST_WORD = 720;
// Most units an army fields at once, to keep a long match playable.
// It fills up quickly at first and at a steady pace from then on.
const CROWD = 140, LONG = 330;

// Every so often the enemy turns its supplies into a larger, better equipped
// army that is trained faster, and the next draft comes sooner or later. There
// is no last one. Commanders without a base are sent theirs.
export function mobilise(e: Enemy) {
  const {b} = e, hq = b.hqs[1], team = b.armies[1], {draft} = b.tempo;
  if (b.time < e.nextDraft) return;
  const price = 200+e.drafts*50;
  if (hq) { if (team.cash < price) return; team.cash -= price; }
  e.drafts++;
  // Whoever has more than it can spend does not wait as long.
  e.nextDraft = b.time+draft/b.ai.ease/(b.ai.ease < 1 ? 1 : 1+Math.min(1,Math.max(0,team.cash-4000)/12000));
  b.refit();
  if (!sieged(b.goal)) b.notify('⚠ Địch nhận thêm viện trợ · Cấp '+e.drafts,3);
}

export function develop(e: Enemy, hq: Actor) {
  const {b,style} = e, team = b.armies[1], growing = b.tempo.surge > 0;
  const own = b.actors.filter(a => a.side === 1 && ready(a));
  const level = hq.tier, pace = 1 + b.ai.tech * .09;
  const elapsed = b.time * pace + (level > 1 && b.plan.level >= 18 ? 70 : 0);
  // Damaged buildings are mended once it has been quiet for a while and there
  // is something to spare.
  if (growing && team.cash > 150) for (const a of own)
    if (!a.spec.speed && a.hp < a.spec.hp*.7 && !a.repairing && !repairWait(a,b.time) && b.time-a.lastHit > (b.plan.level < 5 ? 45 : 18) && team.cash > (a.spec.hp-a.hp)*REPAIR_COST*.5) b.repair(a);
  // A base without an army fills its ranks before it saves for anything.
  const troops = own.reduce((n,a) => n + (a.spec.speed ? a.spec.qs : 0),0);
  if (b.time > (b.tempo.host > 1 ? 4 : 40) && troops < (growing ? Math.min(20+b.plan.level*.35+e.drafts*2,6+b.time/(24-b.plan.level*.12))*b.ai.ease*Math.sqrt(b.tempo.host) : Math.min(16,5+b.time/35))*style.reserve && recruit(e,own,0)) return;
  // A shot for the superweapon is worth waiting for once there is an army.
  const silo = own.find(a => a.kind === 'super' && a !== b.prize && !a.armed);
  if (silo && !b.arm(silo)) return;
  let reserve = silo && troops > Math.min(45,b.cap(1)*.4) ? WARHEAD.cost : 0;
  const next = upgradeOf(hq), summit = Math.min(5,b.tempo.summit+Math.floor(e.drafts/4));
  if (!reserve && next && level < summit && !hq.upgrading && elapsed > [0,130,340,615,850][level]) {
    reserve = next[0];
    if (!b.upgrade(hq)) return;
  }
  if (!reserve) for (const [kind, count, after] of growing ? [...style.plan,...GROWTH] : style.plan) {
    const s = SPECS[kind], gun = s.gun && kind !== 'super';
    if (elapsed < after/(growing ? b.ai.ease : 1) || growing && kind === 'super' && b.time < LAST_WORD || level < s.hq || seaborne(kind) && !b.field.sea || !b.paths.linked && s.production && !seaborne(kind) && kind !== 'airfield' && count > 1 ||
        gun && b.time > b.tempo.wane || b.count(1,kind) >= Math.min(count,s.limit!,gun ? b.tempo.works+Math.floor(e.drafts/4) : 9)) continue;
    if (team.cash < s.cost) { reserve = s.cost; break; }
    if (team.count + s.qs > b.cap(1)) continue;
    if (b.actors.filter(a => a.side === 1 && a.build > 0).length >= BUILD_LIMIT) break;
    // Sea works and the yard that makes room for them go to the coast.
    const mooring = b.field.moorings[1], coast = !!mooring && (seaborne(kind) || kind === 'yard' && !own.some(a => a.kind === 'yard'));
    const zone = kind === 'yard' && !coast ? profile(kind,b.tech[1].yard,b.factions[1]).zone : 0;
    // Guns go up on the side the player comes from.
    const ahead = gun ? 11 : 0;
    const from = coast ? mooring : hq;
    const p = b.grid.suggest(kind,{x:from.x+ahead*b.field.facing(1),z:from.z},1,zone);
    if (!b.build(1,kind,p)) return;
  }
  const producers = own.filter(a => !a.queue.length && !a.upgrading && a.spec.production);
  if (!reserve) {
    const workshop = producers.filter(a => upgradeOf(a) && level >= requiredHQ(a)).sort((a,b) => a.tier - b.tier)[0];
    if (workshop) {
      reserve = upgradeOf(workshop)![0];
      if (!b.upgrade(workshop)) return;
    }
  }
  // A rich commander keeps all of its workshops busy at once.
  for (let i = 0; i <= e.drafts/2; i++) {
    const {cash} = team;
    if (!recruit(e,own,reserve) || team.cash === cash) break;
  }
}

// Trains the next unit on the list. Says whether it is worth waiting for.
function recruit(e: Enemy, own: Actor[], reserve: number) {
  const {b,style} = e, team = b.armies[1], level = b.hqs[1]!.tier;
  const producers = own.filter(a => !a.queue.length && !a.upgrading && a.spec.production);
  // When its supplies ran out in earlier editions, the home guard and a few
  // more were what remained.
  const guard = b.tempo.surge ? 0 : own.reduce((n,a) => n+(a.guardPost ? a.spec.qs : 0),0);
  const {ai,tempo} = b, long = tempo.surge ? Math.max(0,b.time-LONG)*.7 : 0;
  const ranks = Math.max((ai.reserve*style.reserve + (Math.min(b.time,tempo.wane)-long)/ai.growth*(tempo.surge ? ai.ease : 1))*Math.min(1,supplied(tempo,b.time))*tempo.host+e.drafts*1.2,guard+ai.reserve*.7);
  if ((tempo.surge ? b.reserved(1)-b.magazine(1) : team.count) >= Math.min(b.cap(1),CROWD,Math.floor(ranks))) return false;
  const units: readonly Unit[] = ROSTER[b.factions[1]], n = style.roster.length;
  const aa = b.actors.some(a => !a.side && seenBy(a,1) && a.spec.air) && b.count(1,units[6]) < 3+Math.floor(e.drafts/3);
  const menu = style.roster.map((_,j) => style.roster[(e.choice + j) % n]);
  // What the scouts saw decides which of the next few comes first.
  if (b.plan.level > 1) menu.splice(0,4,...menu.slice(0,4).map((slot,j) => [slot,e.intel.answer(units[slot])-j*.06]).sort((p,q) => q[1]-p[1]).map(([slot]) => slot));
  if (aa) menu.unshift(6);
  // The first troops of each kind keep any style moving before it tiers up.
  // Riflemen are no use to an island base.
  menu.push(...(b.paths.linked ? [0,3] : [12,9]));
  for (const slot of menu) {
    const k = units[slot], s = SPECS[k], producer = producers.find(a => a.kind === s.producer && a.tier >= s.tier);
    if (!producer || b.unitLimit(1,k) || s.group === 4 && b.fighters(1) >= b.capacity(1) ||
        b.reserved(1) + s.qs > b.cap(1) - (own.some(a => a.kind === 'super' && a !== b.prize && !a.armed) ? WARHEAD.qs : 0)) continue;
    if (team.cash < reserve + s.cost) return true;
    if (b.train(producer,k)) continue;
    e.choice = (e.choice+1) % n;
    return true;
  }
  return false;
}
