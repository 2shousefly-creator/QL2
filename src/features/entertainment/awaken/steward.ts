import { ROSTER, SPECS, WARHEAD, clamp, dist2, drawOf, isShip, limitOf, seaborne, type Base, type Point, type Unit } from './arsenal';
import { REPAIR_COST, alive, lifeOf, ready, repairWait, requiredHQ, seenBy, shownTo, upgradeOf, type Actor, type Battle } from './battle';
import { profile } from './career';
import type { Opening } from './brains';
import type { Enemy, Tactic } from './enemy';
import { force } from './intel';
import { skillRadius } from './combat';
import { tailor } from './lessons';
import { HELPER, finisher } from './bombard';
import type { Style } from './goals';
import { dice } from './wits';

// An enemy with a base of its own lives by the rules of the player: the same
// supplies at the start and per minute, the same prices, times and limits, and
// nobody who sends it anything. What sets a hard mission apart from an easy one
// is how well its commander plays: how early it invests, how many workshops it
// keeps busy, how closely it looks at what its scouts report and how quickly it
// changes its mind. Until the eighth edition it was sent supplies and drafts
// instead, see economy.ts.

// A way to fight. The slots of the roster it trains, over and over, the ones
// it stands and falls with, and the works it needs with the second at which a
// commander of average skill wants to have them.
type Shop = readonly [Base, number, number];
type Doctrine = { slots: readonly number[]; core: readonly number[]; shops: readonly Shop[]; pet: Tactic; taste: Partial<Record<Style, number>> };
const LAND: readonly Doctrine[] = [
  // All arms together.
  { slots:[0,3,1,4,6,1,5,4,7,9,2,10,5,8], core:[1,4,5,7], pet:'pincer', taste:{ steady:1, turtle:.7, rush:.4, air:.6 },
    shops:[['factory',1,10],['special',1,150],['airfield',1,235],['factory',2,330],['special',2,480],['airfield',2,620]] },
  // Men in large numbers out of two barracks.
  { slots:[0,1,0,3,1,2,1,0,2,6,1,4], core:[0,1,2], pet:'feint', taste:{ rush:1, steady:.6 },
    shops:[['barracks',2,8],['factory',1,45],['special',1,190],['airfield',1,460]] },
  // A fist of tanks.
  { slots:[3,4,1,4,0,5,6,4,5,1,5,8], core:[4,5,8], pet:'push', taste:{ steady:.7, turtle:.9, rush:.5 },
    shops:[['factory',1,8],['factory',2,120],['special',1,185],['special',2,430],['airfield',1,470]] },
  // Artillery behind a screen of those who can take a hit.
  { slots:[1,4,7,0,1,7,6,5,7,1,8,7], core:[7,8,1], pet:'siege', taste:{ turtle:1, steady:.5 },
    shops:[['factory',1,20],['special',1,105],['special',2,260],['airfield',1,480]] },
  // Whoever holds the sky decides where the fight takes place.
  { slots:[9,0,9,3,10,9,1,6,10,4,9,11], core:[9,10,11], pet:'raid', taste:{ air:1, steady:.4 },
    shops:[['factory',1,12],['airfield',1,85],['airfield',2,260],['special',1,290],['airfield',3,520]] },
  // Quick ones that are everywhere at once and never stay.
  { slots:[3,0,3,9,1,3,4,0,9,3,5], core:[3,9,0], pet:'feint', taste:{ rush:1, air:.7 },
    shops:[['factory',1,6],['factory',2,150],['airfield',1,130],['special',1,270]] },
];
const AIR = LAND[4];
// Where only ships and aircraft get to. Boats are for the first few minutes
// and for what only they can do: for the same money the larger ships sink them
// without much of a loss. With nothing but destroyers and fighters the League
// wins seven out of ten matches against somebody who is just as good, so its
// commander sends a bit of everything and only slowly goes by what he sees.
// What goes up there is in COURSE below, and only where there is a way over
// land as well does it go by DOCKS.
const NAVY = { kc:[13,13,10,13,14,9,13,12,13,10,11], ld:[12,9,12,13,12,9,12,14,13,10,12,11] } as const;
const DOCKS: readonly Shop[] = [['shipyard',1,20],['airfield',1,110],['factory',1,150],['shipyard',2,200],['airfield',2,440],['special',1,470]];
const fleet = (kc: boolean, open = false): Doctrine => ({ slots:NAVY[kc ? 'kc' : 'ld'], core:[12,13,14], pet:'pincer', taste:{ steady:1, turtle:1, rush:1, air:.6 }, shops:open ? DOCKS : [] });
const wings = (kc: boolean): Doctrine => ({ slots:kc ? [10,13,9,10,13,10,9,11] : [10,13,10,9,10,13,10,11], core:[9,10,11], pet:'raid', taste:{ air:1, steady:.5, rush:.6, turtle:.4 }, shops:[] });
// Where there is a way over land as well, men win the match: for the same money
// they do more than ships. Every commander who put up a fleet before he had an
// army lost against one who did not. Ships come later, out of what is left.
const afloat = (d: Doctrine): Doctrine => ({ ...d, slots:d.slots.flatMap((slot,i) => i%4 === 1 ? [slot,[13,12,13,14][(i-1)/4%4]] : [slot]), shops:[...d.shops,['shipyard',1,230],['shipyard',2,620]] });

const books = new WeakMap<Battle, readonly Doctrine[]>();
export function doctrines(b: Battle) {
  let list = books.get(b);
  if (!list) {
    const {goal} = b, sea = !!b.field.sea, kc = b.factions[1] === 'kc', open = b.paths.linked;
    // Where the player is after its aircraft or its ships, it lives on them.
    if (goal.type === 'toll') list = goal.prey === 'air' ? [sea && !open ? wings(kc) : AIR] : [fleet(kc,open)];
    else list = open ? sea ? LAND.map(afloat) : LAND : sea ? [fleet(kc),wings(kc)] : [AIR];
    if (b.plan.star) list = list.map(d => ({ ...d, slots:tailor(d.slots,b.plan) }));
    books.set(b,list);
  }
  return list;
}

// Everything besides the workshops: guns, yards and the last word.
const WORKS: Record<Style, readonly Shop[]> = {
  steady: [['yard',1,14],['tower',2,100],['yard',2,140],['bunker',1,215],['sam',1,290],['yard',3,330],['tower',3,390],['bunker',2,470],['sam',2,510],['yard',4,560],['super',1,820]],
  rush: [['yard',1,20],['tower',2,170],['yard',2,200],['sam',1,330],['bunker',1,420],['yard',3,480],['super',1,1000]],
  turtle: [['yard',1,10],['tower',2,45],['bunker',1,110],['yard',2,115],['tower',3,130],['sam',1,215],['bunker',2,260],['tower',4,300],['yard',3,330],['sam',2,370],['bunker',3,420],['sam',3,560],['super',1,640]],
  air: [['yard',1,14],['tower',2,140],['yard',2,150],['sam',1,310],['bunker',1,350],['yard',3,380],['sam',2,470],['super',1,820]],
};
const COAST: readonly Shop[] = [['bastion',1,230],['bastion',2,380]];
// Out at sea there are no flags and hardly any room. What counts is how soon
// the better ships are there: the works, how many of them, and how far each
// has been improved, one thing after the other.
type Step = readonly [Base | 'hq', number, number];
const COURSE: Record<'kc' | 'ld' | 'wings', readonly Step[]> = {
  kc: [['shipyard',1,1],['hq',1,3],['shipyard',1,2],['airfield',1,2],['shipyard',2,2],['hq',1,4],['shipyard',1,3],['airfield',2,2],['shipyard',3,2],['airfield',1,3],['hq',1,5],['super',1,1]],
  // Nothing the Resistance has afloat can stand up to the fighters of the League.
  ld: [['shipyard',1,1],['hq',1,3],['airfield',1,2],['shipyard',1,2],['shipyard',2,2],['hq',1,4],['shipyard',1,3],['airfield',2,2],['shipyard',3,2],['airfield',1,3],['hq',1,5],['super',1,1]],
  wings: [['shipyard',1,1],['hq',1,3],['airfield',1,2],['shipyard',1,2],['hq',1,4],['airfield',2,2],['airfield',1,3],['shipyard',2,2],['airfield',3,2],['hq',1,5],['super',1,1]],
};
// What comes on top of it with the way a commander opens a match.
const OPENINGS: Partial<Record<Opening, readonly Shop[]>> = {
  dig: [['tower',2,45],['bunker',1,95],['tower',3,150]], wings: [['airfield',1,75]], boom: [['yard',2,60],['barracks',2,75]], rush: [['barracks',2,25]],
};
// What somebody who has more than he can spend puts up next.
const SPARE: readonly Shop[] = [['barracks',2,0],['factory',2,0],['special',2,0],['airfield',2,0],['yard',4,0],['bunker',3,0],['sam',3,0],['tower',4,0],['factory',3,0],['special',3,0],['barracks',3,0],['bunker',5,0],['sam',5,0],['tower',6,0]];
// The headquarters earns more and allows more with every step. When a poor
// commander takes the next one, and when a good one does.
const LATE = [0,130,330,570,780], EARLY = [0,4,110,290,520];
// Most units an army fields at once, to keep a long match playable.
const CROWD = 140;

const mix = (a: number, b: number, t: number) => a+(b-a)*t;
// How well it plays: one is a sound player, see wits.ts.
const skillOf = (e: Enemy) => e.wits.skill;

// Chooses how to fight, and thinks again every so often: when its attacks come
// to nothing, or when the scouts have seen an army that something else would
// do better against. No two matches of a mission have to go the same way.
export function decide(e: Enemy) {
  const {b} = e, list = doctrines(b), {grade:level} = e.wits, army = b.armies[1];
  if (b.time < e.review) return;
  const fresh = !e.review, killed = army.kills-e.tally[0], lost = army.losses-e.tally[1], beaten = lost > 7 && killed < lost*.6;
  e.review = b.time+Math.max(95,190-level*2);
  e.tally = [army.kills,army.losses];
  if (list.length < 2) return;
  // Every commander has a way of his own. He begins with that, and what he sees
  // of the player tells him whether it was a good idea.
  const units = ROSTER[b.factions[1]], eye = fresh ? 0 : .5+Math.min(1,skillOf(e))*.9, {arms} = e.brain;
  const worth = list.map((d,i) => {
    const fits = d.core.reduce((n,slot) => n+e.intel.answer(units[slot]),0)/d.core.length-.5, at = list.length > 2 ? arms.indexOf(i) : arms.indexOf(4) >= 0 === (i > 0) ? 0 : -1;
    const liking = (d.taste[b.plan.style] ?? .1)*.3+(at < 0 ? 0 : [.5,.32,.2][at] ?? .1)+dice(b.setup.seed,e.turns,i+80)*.4;
    return liking+fits*eye+(i === e.doctrine && !fresh ? beaten ? -.35 : .3 : 0);
  });
  const best = worth.indexOf(Math.max(...worth));
  // Somebody who changes his mind does not go on making up for the old list.
  if (best !== e.doctrine) { e.doctrine = best; for (const [kind,n] of e.made) e.made.set(kind,n*.3); }
  e.turns++;
}

// Sees to it that there is electricity for something new: puts up one more
// power station if there is not. `more` may be 0 to make good for a loss.
//   'on'    there is enough      'wait'  one is being built already
//   'full'  no more are allowed, or there is no room
//   'done'  the order has just been given, a number is what to save up for it
type Supply = 'on' | 'wait' | 'full' | 'done' | number;
const PLOTS = [[-8,-8],[-8,8],[-11,0],[-3,-13],[-3,13],[-13,-13],[-13,13],[4,-14],[4,14],[-15,5]] as const;
function electrify(e: Enemy, hq: Actor, more: number): Supply {
  const {b} = e, {used,max} = b.energy[1], gap = used+more-max;
  if (gap <= 0) return 'on';
  const plants = b.actors.filter(a => a.side === 1 && a.kind === 'power' && alive(a));
  if (gap <= plants.reduce((n,a) => n+(a.build > 0 ? a.spec.power : 0),0)) return 'wait';
  if (plants.length >= limitOf('power',hq.tier) || b.time < (e.cramped.get('power') ?? 0)) return 'full';
  const {cost} = SPECS.power;
  if (b.armies[1].cash < cost) return cost;
  // Behind the headquarters and well apart, so that no single blow ever puts
  // out all the lights.
  const face = b.field.facing(1);
  const free = PLOTS.map(([u,v]) => ({ x:hq.x+u*face, z:hq.z+v*face })).filter(p => !plants.some(a => dist2(a,p) < 6**2));
  for (const p of free.length ? free.slice(0,3) : [hq]) if (!erect(e,'power',b.grid.suggest('power',p,1))) return 'done';
  e.cramped.set('power',b.time+20);
  return 'full';
}

// The works it has to have where the mission is about its aircraft or its
// ships, as long as it has none and nobody would shoot them down at once. The
// first shipyard is early enough as it is.
const hunted = ({b,cramped,intel}: Enemy): Base | null => {
  if (b.goal.type !== 'toll') return null;
  const kind: Base = b.goal.prey === 'air' ? 'airfield' : 'shipyard', port = b.field.moorings[1];
  return b.count(1,kind) || b.time < (cramped.get(kind) ?? 0) || kind === 'shipyard' && (b.time < 240 || port && intel.threat(port,40) > 300) ? null : kind;
};

// Where the match is decided in the air and it has no runway yet. It gets one
// before anything else that pays off later, also while its army is thinner than
// it should be: those who waited until they had enough men never had any
// aircraft at all. Until then it lives behind its guns.
export const grounded = (e: Enemy) => {
  const {b,brain} = e;
  return b.plan.style === 'air' && brain.arms[0] === 4 && b.goal.type !== 'toll' && b.paths.linked && !b.field.sea && !b.actors.some(a => a.side === 1 && a.kind === 'airfield' && alive(a) && !a.build && a.tier > 1);
};

// Whatever it pays for goes into its books: an army alone wins nothing, and a
// base alone is soon lost.
function erect(e: Enemy, kind: Base, p: Point) {
  const error = e.b.build(1,kind,p);
  if (!error) e.paid.base += SPECS[kind].cost;
  return error;
}
function improved(e: Enemy, a: Actor) {
  const price = upgradeOf(a)?.[0] ?? 0, error = e.b.upgrade(a);
  if (!error) e.paid.base += price;
  return error;
}

// One round of housekeeping: mend, fill the ranks, invest, and keep the
// workshops busy with what is left.
export function* manage(e: Enemy, hq: Actor): Generator<void> {
  const {b,style,brain} = e, team = b.armies[1], {grade:index} = e.wits, {ease,tech} = b.ai, skill = skillOf(e);
  decide(e);
  const doctrine = doctrines(b)[e.doctrine] ?? doctrines(b)[0], own = b.actors.filter(a => a.side === 1 && ready(a)), army = own.filter(a => a.spec.speed);
  // Its clock runs ahead of the average one, or behind it.
  const elapsed = b.stage*mix(.82,1.3,skill)*ease, level = hq.tier;
  const troops = army.reduce((n,a) => n+(a.guardPost ? 0 : a.spec.qs),0);
  // Somebody is at the gates, or on his way there in numbers.
  const siege = e.intel.threat(hq,48,9), pressed = siege > 300 && siege > force(army.filter(a => dist2(a,hq) < 50**2))*.8;
  // Each of these is an order of its own, and takes the time of one.
  const did = () => e.hands.tap(hq);
  // Without electricity nothing else works, so that comes first of all.
  const {used,max} = b.energy[1];
  let reserve = 0;
  if (used > max) {
    const light = electrify(e,hq,0);
    if (light === 'done') return did();
    if (typeof light === 'number' && !pressed) return;
  }
  if (team.cash > 150) for (const a of own)
    if (alive(a) && !a.spec.speed && a.hp < a.spec.hp*(a.kind === 'power' ? .92 : .75) && !a.repairing && !repairWait(a,b.time) && b.time-a.lastHit > mix(40,8,skill) && team.cash > (a.spec.hp-a.hp)*REPAIR_COST*.4 && !b.repair(a)) { did(); yield; }
  if (!b.paths.linked) return yield* seafare(e,hq,own,army,doctrine,pressed);
  // An army comes before everything that pays off later, and it has to grow
  // with the match, and with the one the scouts have seen.
  const crowd = e.intel.troops.reduce((n,{a}) => n+a.spec.qs,0), match = level > 1 ? crowd*mix(.45,.95,Math.min(1,skill)) : 0;
  // Who builds first is thin on the ground for a few minutes, and who means to
  // be there early is not.
  const haste = b.time > 260 ? 1 : brain.opening === 'boom' ? .7 : brain.opening === 'rush' ? 1.3 : 1;
  // Whoever is hunted for his aircraft has to have some: that comes before
  // everything else, or the player waits half the match for the first one.
  const land = b.paths.linked, flight = !!hunted(e), wing = grounded(e);
  // So does a battery where his aircraft do as they like. Somebody who means to
  // fight for the sky himself makes do with one of them until he has a runway.
  // Those the mission has put there count against what it may have, and where
  // there is no room nobody holds everything else back for them.
  const shield = land && !flight && !b.field.sea && level > 1 && b.count(1,'sam') < limitOf('sam',level) && b.time >= (e.cramped.get('sam') ?? 0) && own.filter(a => a.kind === 'sam' && !a.guardPost).length < (wing ? 1 : 4) && e.sky.exposed;
  const next = upgradeOf(hq), due = flight ? level*4 : wing && level < 3 ? (level-1)*mix(150,70,Math.min(1,skill)) : (LATE[level]+(EARLY[level]-LATE[level])*Math.min(1.1,skill))*(brain.opening === 'boom' ? .85 : brain.opening === 'rush' ? 1.15 : 1);
  const floor = (flight ? .4 : 1)*haste*Math.max(Math.min(22+index*.8+Math.max(0,b.time-300)/60*mix(1,4,Math.min(1,skill)),8+b.time/mix(24,7.5,skill)),Math.min(match,16+b.time/6))*ease*Math.sqrt(b.tempo.host)*Math.min(1.25,style.reserve);
  // An army that keeps losing men would take every last coin and the base would
  // never get any further. Unless somebody is at the gates, a part of what it
  // earns goes into the base all the same. At sea the better ships decide the
  // match, so that begins early.
  const {paid} = e, weak = b.time > 30 && troops < Math.min(floor,b.cap(1)*.82), lean = weak && !pressed && (shield || (e.sky.pinned || wing ? b.time > mix(150,80,Math.min(1,skill)) && paid.base < paid.army*brain.thrift*(wing && level > 2 ? 2.4 : 1.5) : b.time > (land ? 300 : 100) && paid.base < paid.army*brain.thrift*(land ? .4 : .75)));
  if (pressed || weak && !lean) {
    for (let i = 0; i < 3+tech; i++) {
      const {cash} = team;
      if (!recruit(e,own,doctrine,0,pressed) || team.cash === cash) break;
      e.hands.tap(hq,i > 0);
      yield;
      if (!alive(hq)) return;
    }
    // Whoever has more than the workshops can take goes on to invest it.
    if (team.cash < 450) return;
  }
  // A shot for the superweapon is worth waiting for once there is an army.
  const silo = own.find(a => a.kind === 'super' && a !== b.prize && !a.armed && !a.dark);
  if (silo) {
    if (!b.arm(silo)) return did();
    if (troops > Math.min(45,b.cap(1)*.4)) reserve = WARHEAD.cost;
  }
  // Whoever has the supplies lying about does not wait for the right moment.
  const rich = !!next && team.cash > next[0]+350;
  if (!reserve && !shield && next && level < b.tempo.summit && !hq.upgrading && (level < 3 || rich || troops > Math.min(floor,b.cap(1)*.82)*.75) && b.stage*ease > due*(rich || e.starved ? .65 : 1)) {
    reserve = next[0];
    if (!improved(e,hq)) return did();
  }
  // The works it stands and falls with are improved before anything else goes
  // up, the others after that. Only one of them stops work at a time.
  const kinds = ROSTER[b.factions[1]], need = new Map<Base, number>();
  for (const slot of doctrine.core) { const {producer,tier} = SPECS[kinds[slot]]; need.set(producer!,Math.max(need.get(producer!) ?? 1,tier)); }
  const improve = (first: boolean) => {
    // On an island there is nothing a better barracks is good for.
    const shops = own.filter(a => a.spec.production && a.kind !== 'hq' && !a.dark && (b.paths.linked || need.has(a.kind as Base)) && (!wing || a.kind === 'airfield'));
    if (reserve || shops.some(a => a.upgrading) && team.cash < 700) return false;
    const shop = shops.filter(a => !a.queue.length && !a.upgrading && upgradeOf(a) && level >= requiredHQ(a) && first === (need.get(a.kind as Base) ?? 0) > a.tier).sort((p,q) => p.tier-q.tier)[0];
    if (!shop) return false;
    const light = electrify(e,hq,drawOf(shop.kind,shop.tier+1)-drawOf(shop.kind,shop.tier));
    if (light === 'done') { did(); return true; }
    if (light !== 'on') { if (typeof light === 'number') reserve = light; return false; }
    if (!improved(e,shop)) { did(); return true; }
    reserve = upgradeOf(shop)![0];
    return false;
  };
  if (!flight && !shield && improve(true)) return;
  if (!reserve) reserve = construct(e,hq,own,works(e,hq,own,doctrine),elapsed,shield);
  if (reserve < 0) return did();
  if (!flight && improve(false)) return;
  // Nobody saves up while the workshops stand idle for want of a few coins.
  for (let i = 0; i < 3+tech; i++) {
    const {cash} = team;
    if (!recruit(e,own,doctrine,reserve,false) || team.cash === cash) break;
    e.hands.tap(hq,i > 0);
    yield;
    if (!alive(hq)) return;
  }
}

// The same where only ships and aircraft get to. A fleet of boats is sunk by
// half as many frigates, so it has as few of them as it dares to until it has
// the workshops for better ones, and spends what it earns on both by turns
// from then on.
function* seafare(e: Enemy, hq: Actor, own: Actor[], army: Actor[], doctrine: Doctrine, pressed: boolean): Generator<void> {
  const {b,paid,style,brain} = e, team = b.armies[1], skill = skillOf(e), {part} = e.wits, did = () => e.hands.tap(hq);
  const fleet = force(army), known = e.intel.sum(a => !!a.spec.speed && (!!a.spec.air || isShip(a.kind))), best = own.reduce((n,a) => a.kind === 'shipyard' || a.kind === 'airfield' ? Math.max(n,a.tier) : n,0);
  // As many as somebody who is out for a quick win could send by now, and
  // enough for what has been seen.
  const floor = (best > 1 ? 1.6 : 1)*Math.max(150+b.time*mix(3.6,2.2,Math.min(1,skill)),Math.min(known,4000)*mix(.5,.8,Math.min(1,skill)))*Math.min(1.25,style.reserve), weak = pressed || fleet < floor;
  // The first good ships and aircraft come before everything else. After that
  // the base gets its share of what the army has cost.
  const course = COURSE[doctrine.core[0] === 9 ? 'wings' : b.factions[1]], turn = paid.base < paid.army*brain.thrift*1.1 || team.cash > 1500;
  let reserve = 0;
  if (!weak || team.cash > 900) {
    const silo = own.find(a => a.kind === 'super' && a !== b.prize && !a.armed && !a.dark);
    if (silo) { if (!b.arm(silo)) return did(); if (fleet > 3000) reserve = WARHEAD.cost; }
    if (!reserve) reserve = advance(e,hq,own,turn ? course : course.slice(0,4));
    if (reserve < 0) return did();
    // Guns and another yard only from what is left over.
    if (!reserve && team.cash > mix(900,600,part) && construct(e,hq,own,works(e,hq,own,doctrine).filter(w => w[0] !== 'factory' && w[0] !== 'special' && w[0] !== 'barracks'),b.stage) < 0) return did();
  }
  for (let i = 0; i < 3+b.ai.tech; i++) {
    const {cash} = team;
    if (!recruit(e,own,doctrine,reserve,pressed) || team.cash === cash) break;
    e.hands.tap(hq,i > 0);
    yield;
    if (!alive(hq)) return;
  }
}

// Takes the next step of a course. Says what has to be saved for it, or less
// than nothing once the order has been given.
function advance(e: Enemy, hq: Actor, own: Actor[], course: readonly Step[]): number {
  const {b} = e, team = b.armies[1];
  for (const [kind,count,tier] of course) {
    const all = b.actors.filter(a => a.side === 1 && a.kind === kind && !a.guardPost && a !== b.prize && alive(a)), at = (a: Actor) => a.tier+Number(!!a.upgrading);
    if (all.filter(a => at(a) >= tier).length >= count) continue;
    // While the headquarters is being improved it saves up for what comes next.
    if (kind !== 'hq' && hq.upgrading && hq.tier < (all.length < count ? SPECS[kind].hq : Math.max(...all.map(requiredHQ)))) return all.length < count ? SPECS[kind].cost : upgradeOf(all[0])?.[0] ?? 0;
    if (kind !== 'hq' && all.length < count) {
      if (hq.tier < SPECS[kind].hq || all.length >= limitOf(kind,hq.tier)) continue;
      const cost = construct(e,hq,own,[[kind,all.length+1,0]],b.stage);
      // No room, or no more electricity: on with the next thing.
      if (!cost && b.time < (e.cramped.get(kind) ?? 0)) continue;
      return cost;
    }
    const a = all.filter(a => ready(a) && !a.upgrading && at(a) < tier && upgradeOf(a) && (a === hq ? hq.tier < b.tempo.summit : hq.tier >= requiredHQ(a))).sort((p,q) => q.tier-p.tier)[0];
    if (!a) { if (all.some(a => a.upgrading || a.build > 0)) return 0; continue; }
    const light = a === hq ? 'on' : electrify(e,hq,drawOf(a.kind,a.tier+1)-drawOf(a.kind,a.tier));
    if (light === 'done') return -1;
    if (light === 'wait') return 0;
    if (light === 'full') continue;
    if (light !== 'on') return light;
    return improved(e,a) ? upgradeOf(a)![0] : -1;
  }
  return 0;
}

// Everything it would like to have, in that order. Around the headquarters
// there is only room for small buildings.
function works(e: Enemy, hq: Actor, own: Actor[], doctrine: Doctrine): Shop[] {
  const {b} = e, sea = !!b.field.sea;
  // The last word is spoken the sooner, the further the campaign has gone.
  const word = mix(1,.5,e.wits.part), list = WORKS[b.plan.style].map(w => w[0] === 'super' ? ['super',1,w[2]*word] as const : w), port = b.field.moorings[1];
  // The yard down by the water makes no room for the others, so it does not
  // count.
  const quay = Number(sea && !!port && own.some(a => a.kind === 'yard' && dist2(a,port) < dist2(a,hq)));
  return [...doctrine.shops,...b.paths.linked ? OPENINGS[e.brain.opening] ?? [] : [],...list.map(w => w[0] === 'yard' && quay ? ['yard',w[1]+quay,w[2]] as const : w),...sea ? COAST : []].sort((p,q) => p[2]-q[2]);
}

// Puts up the next building on the list. Says what has to be saved for it, or
// less than nothing once the order has been given.
function construct(e: Enemy, hq: Actor, own: Actor[], list: Shop[], elapsed: number, shield = false) {
  const {b} = e, team = b.armies[1], {grade:level} = e.wits, sea = !!b.field.sea, tier = hq.tier, hasty = tier > 1 && !hq.upgrading;
  // What found no room a moment ago gets another yard to stand by, and is
  // tried again as soon as that one is there.
  const tight = [...e.cramped].filter(([kind,until]) => kind !== 'yard' && until > b.time).map(([kind]) => kind), yards = b.actors.filter(a => a.side === 1 && a.kind === 'yard' && alive(a)), open = yards.filter(ready).length;
  if (open > e.berths) for (const kind of tight.splice(0)) e.cramped.delete(kind);
  e.berths = open;
  if (tight.length && yards.length < 3+tier && open === yards.length) list.unshift(['yard',yards.length+1,0]);
  // Aircraft overhead call for something to bring them down.
  const air = e.intel.sum(a => a.spec.air), cover = b.count(1,'sam');
  if (air > 350*(1+cover*1.6) && cover < 4) list.unshift(['sam',cover+1,0]);
  if (b.time > mix(220,75,Math.min(1,skillOf(e))) && team.cash > mix(1200,650,Math.min(1,skillOf(e)))) list.push(...SPARE);
  // Batteries on wheels go with the army.
  if (!sea && e.sky.exposed) list.unshift(['special',1,0]);
  if (tier > 2 && grounded(e)) list.unshift(['yard',1,0],['airfield',1,0]);
  if (shield) list.splice(cover ? 1 : 0,0,['sam',cover+1,0]);
  const wanted = hunted(e);
  // The yard has to stand by the time the headquarters allows for the works,
  // which find no room around it.
  if (wanted) {
    const {hq:needs} = SPECS[wanted], port = b.field.moorings[1], quay = Number(sea && !!port && own.some(a => a.kind === 'yard' && dist2(a,port) < dist2(a,hq))), yard = ['yard',1+(seaborne(wanted) ? 0 : quay),0] as const;
    list.splice(0,list.length,...tier < needs ? tier < needs-1 ? [] : [yard] : [yard,[wanted,1,0] as const]);
  }
  e.starved = false;
  for (const [kind,count,after] of list) {
    const s = SPECS[kind], gun = s.gun && kind !== 'super';
    // Supplies that lie about are of no use to anybody.
    if (b.time < (e.cramped.get(kind) ?? 0) || elapsed < after && !(hasty && (gun ? b.time > 60 && !tight.length : kind !== 'yard' || !yards.length) && team.cash > s.cost+300) || tier < s.hq || seaborne(kind) && !sea || b.count(1,kind) >= Math.min(count,limitOf(kind,tier),gun ? b.tempo.works : 9)) continue;
    const light = electrify(e,hq,drawOf(kind));
    if (light === 'done') return -1;
    if (light === 'full') { e.starved = true; continue; }
    if (light !== 'on') return light === 'wait' ? 0 : light;
    if (team.cash < s.cost) return s.cost;
    // Sea works and the yard that makes room for them go to the coast.
    const mooring = b.field.moorings[1], coast = !!mooring && (seaborne(kind) || kind === 'yard' && (!yards.length || tight.some(seaborne)));
    const zone = kind === 'yard' && !coast ? profile(kind,b.tech[1].yard,b.factions[1]).zone : 0;
    // Guns go up on the side the player comes from.
    // Every other launcher covers the power stations.
    const plant = kind === 'sam' && b.count(1,kind)%2 ? own.find(a => a.kind === 'power') : undefined;
    const from = coast ? mooring : plant ?? hq, ahead = gun && !plant ? 11 : 0;
    if (!erect(e,kind,b.grid.suggest(kind,{ x:from.x+ahead*b.field.facing(1), z:from.z },1,zone))) return -1;
    // There is no room for it. Looking all over the map again would not help.
    e.cramped.set(kind,b.time+25);
  }
  // Who knows what he is doing keeps one station more than he needs.
  if (level > 8 && tier > 1 && team.cash > mix(1100,500,e.wits.part)) {
    const light = electrify(e,hq,SPECS.power.power*.8);
    if (light === 'done') return -1;
  }
  return 0;
}

// Trains the next unit on the list. Says whether it is worth waiting for.
function recruit(e: Enemy, own: Actor[], doctrine: Doctrine, reserve: number, pressed: boolean) {
  const {b,style} = e, {ai,tempo} = b, {grade:level} = e.wits, team = b.armies[1], kinds: readonly Unit[] = ROSTER[b.factions[1]], {slots} = doctrine;
  // Whoever has enough puts a few more in line, so that nothing stands still
  // while he looks somewhere else.
  // Works that turn out one helicopter after the other never stand still for
  // long enough to get their runway.
  const runway = !pressed && grounded(e) && (b.hqs[1]?.tier ?? 0) > 2;
  const line = 1+clamp(Math.floor((team.cash-reserve)/350),0,3), shops = own.filter(a => alive(a) && a.queue.length < line && !a.upgrading && !a.dark && a.spec.production && !(runway && a.kind === 'airfield')).sort((p,q) => p.queue.length-q.queue.length);
  if (!shops.length) return false;
  // The first few commanders keep a small army, unless they have more than
  // they know what to do with. All others train for as long as there are
  // supplies and quarters.
  const ranks = level > 11 ? CROWD : (ai.reserve*style.reserve+b.time/ai.growth*ai.ease)*(1+level*.06)*mix(.4,1,clamp(level/8,0,1))*tempo.host+(level > 2 ? Math.max(0,team.cash-reserve-450)/40 : 0);
  if (b.reserved(1)-b.magazine(1) >= Math.min(b.cap(1),CROWD,Math.floor(ranks))) return false;
  // The list says how many of each there should be. Whoever is the furthest
  // behind comes first, the sooner the better it does against what the scouts
  // have seen. Everybody it has trained counts and not only those still alive:
  // what keeps dying is not simply trained over and over again.
  const {made,intel} = e, eye = Math.min(1,skillOf(e))*(pressed ? 1.3 : 1), last = finisher(e);
  const wish = new Map<Unit, number>();
  const add = (slot: number, n: number) => { const kind = kinds[slot === HELPER ? last : slot]; wish.set(kind,(wish.get(kind) ?? 0)+n); };
  for (const slot of slots) add(slot,1);
  // The first troops of each kind keep any doctrine moving before the works
  // for the others stand. Riflemen are no use to an island base.
  const land = b.paths.linked;
  for (const slot of land ? [1,3,0] : [12,9]) add(slot,.15);
  const urge = new Map<Unit, number>();
  for (const [kind,n] of wish) urge.set(kind,n*Math.max(.12,land ? 1+(intel.answer(kind)-.5)*1.7*eye : (e.navy.match(kind)*2)**(kinds[10] === 'f35' ? eye : 2*eye))/((made.get(kind) ?? 0)+1));
  // Two fighters can do something that one cannot, and in a match about the sky
  // no runway stays empty.
  if (land && !b.field.sea) {
    for (const [kind,n] of urge) urge.set(kind,n*e.sky.urge(kind));
    if (e.sky.lost) { if (urge.has(kinds[10])) urge.set(kinds[10],urge.get(kinds[10])!*.3); }
    else if (b.plan.style === 'air' && b.fighters(1) < Math.min(b.capacity(1),2+Math.round(e.wits.part*3))) urge.set(kinds[10],96);
  }
  const air = Math.max(intel.sum(a => a.spec.air),land && !b.field.sea ? e.sky.feared : 0), aa = kinds[6];
  if (air > b.count(1,aa)*SPECS[aa].cost*1.6 && (b.goal.type !== 'toll' && e.sky.pinned || b.actors.some(a => !a.side && seenBy(a,1) && a.spec.air)) && b.count(1,aa) < 8) urge.set(aa,98);
  // Men with rockets are what sinks a fleet that comes to shell the
  // headquarters, for a quarter of what the ships have cost.
  if (land && b.field.sea) {
    const fleet = force(e.navy.fleet.map(({a}) => a));
    if (fleet && b.count(1,kinds[1]) < Math.min(12,3+fleet/260)) urge.set(kinds[1],60);
  }
  // No ship of the Resistance can do much about a fighter, and four of them sink
  // everything it has. They are there to cover a fleet, not to take its place.
  if (!land && kinds[10] === 'f35' && b.count(1,'f35') >= Math.max(1,Math.ceil(own.filter(a => isShip(a.kind)).length*.34))) urge.delete('f35');
  // A fleet without boats has no eyes.
  if (!land && !pressed && b.time > 60 && !b.count(1,kinds[12])) urge.set(kinds[12],97);
  // Somebody has to look for the crates.
  if (e.lookout.short && !pressed && b.paths.linked) urge.set(kinds[3],99);
  // Where the player has to bring down so many of them, more than half of what
  // it trains is of that kind. Otherwise he waits for them.
  const {goal} = b;
  if (goal.type === 'toll') {
    const wanted = (k: Unit) => goal.prey === 'air' ? !!SPECS[k].air : isShip(k), men = own.filter(a => a.spec.qs && a.spec.speed);
    if (men.filter(a => wanted(a.kind as Unit)).length < men.length*.6) for (const kind of kinds) if (wanted(kind)) urge.set(kind,(urge.get(kind) ?? .05)+40);
  }
  const quarters = b.cap(1)-(own.some(a => a.kind === 'super' && a !== b.prize && !a.armed) ? WARHEAD.qs : 0), works = own.filter(a => a.spec.production && !a.upgrading && !a.dark);
  // Only what some workshop could turn out at all.
  const list = [...urge].filter(([kind]) => works.some(a => a.kind === SPECS[kind].producer && a.tier >= SPECS[kind].tier) && SPECS[kind].hq <= (b.hqs[1]?.tier ?? 0)).sort((p,q) => q[1]-p[1]);
  let first = 0, held = 0;
  for (const [kind,n] of list) {
    const s = SPECS[kind], shop = shops.find(a => a.kind === s.producer && a.tier >= s.tier);
    if (b.unitLimit(1,kind) || s.group === 4 && b.fighters(1) >= b.capacity(1) || b.reserved(1)+s.qs > quarters) continue;
    if (!shop) { if (!held) { held = s.cost; first = n; } continue; }
    // The workshop for somebody who is needed a lot more is still busy. What
    // he costs is kept for him instead of being spent on riflemen.
    if (held && !pressed && n < first*.5 && team.cash < reserve+s.cost+held) return true;
    if (team.cash < reserve+s.cost) { if (pressed && list.some(([k]) => SPECS[k].cost <= team.cash-reserve && shops.some(a => a.kind === SPECS[k].producer && a.tier >= SPECS[k].tier))) continue; return true; }
    if (b.train(shop,kind)) continue;
    e.paid.army += s.cost;
    made.set(kind,(made.get(kind) ?? 0)+1);
    return true;
  }
  return false;
}

// Where the superweapon does the most damage: the middle of the thickest crowd
// in sight, or whatever cost the most to put up, whether somebody is looking at
// it right now or a scout has found it earlier. It says so ten seconds ahead,
// so a clever commander would rather hit what cannot walk away. Its own men in
// the circle count against it, and what would end the match counts for more
// than anything else.
export function bullseye(e: Enemy, silo: Actor): Point | null {
  const {b,intel} = e, reach = skillRadius(silo)**2, walks = mix(.9,.4,e.wits.part);
  const seen: { at: Point; worth: number }[] = [];
  for (const a of intel.buildings) if (b.explored(a,1)) {
    let paid = a.spec.cost;
    for (let i = 0; i < a.tier-1; i++) paid += a.spec.upgrades?.[i]?.[0] ?? 0;
    const falls = lifeOf(a) < silo.spec.damage*100/(100+a.spec.armor)*.95;
    seen.push({ at:a, worth: a.kind === 'hq' ? falls ? 20000 : 900 : Math.min(2600,paid*(falls ? 1.15 : .5)) });
  }
  for (const {a} of intel.troops) if (alive(a) && shownTo(a,1) && !a.spec.air) seen.push({ at:a, worth:a.spec.cost*(b.time-a.movedAt > 5 ? 1 : walks) });
  const own = b.actors.filter(a => a.side === 1 && alive(a) && !a.spec.air);
  let mark: Point | null = null, best = 800;
  for (const {at} of seen) {
    let sum = 0;
    for (const u of seen) if (dist2(at,u.at) < reach) sum += u.worth;
    if (sum <= best) continue;
    for (const u of own) if (dist2(at,u) < reach*1.2) sum -= u.spec.cost*.8;
    if (sum > best) { best = sum; mark = at; }
  }
  return mark && { x:mark.x, z:mark.z };
}
