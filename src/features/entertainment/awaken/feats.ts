import { SPECS, isShip, type Unit } from './arsenal';
import { alive, type Actor, type Battle } from './battle';
import { WORK_NAMES, clock, type MissionPlan } from './campaign';
import { layouts, type Layout } from './fields';
import type { Goal } from './goals';

// What earns the second and the third star. The first is for winning. The
// other two are about how it was won: who came home, what was held, what the
// unit of the lesson did. None of them asks for haste. They follow from what
// the mission is about, so no two in a row are alike.
export type Bag = 'troops' | 'armour' | 'air' | 'ships' | 'works';
export type Feat =
  | { type: 'health'; part: number }
  // Soldiers, vehicles, aircraft and ships of the player's own.
  | { type: 'losses'; most: number }
  | { type: 'works'; most: number }
  | { type: 'bag'; of: Bag; count: number }
  | { type: 'ace'; units: readonly Unit[]; count: number }
  // One of them has to live to see the end.
  | { type: 'keep'; units: readonly Unit[] }
  | { type: 'crates'; count: number }
  | { type: 'flags'; count: number }
  // Posts of the enemy whose garrison is gone.
  | { type: 'camps'; count: number }
  // Nobody of those the mission is about has died.
  | { type: 'spotless' }
  | { type: 'bring'; count: number }
  // What the enemy may have got at most.
  | { type: 'lead'; most: number }
  | { type: 'left'; count: number };

// Everything about a match that only these ask for.
export type Tally = Record<Bag, number> & { lost: number; ruins: number; captives: number; aces: number; crates: number };
export const blankTally = (): Tally => ({ troops:0, armour:0, air:0, ships:0, works:0, lost:0, ruins:0, captives:0, aces:0, crates:0 });

const bagOf = (a: Actor): Bag => a.spec.size ? 'works' : a.spec.air ? 'air' : isShip(a.kind) ? 'ships' : a.spec.group === 0 ? 'troops' : 'armour';
// Somebody has fallen, by the hand of `source` if that is known.
export function reckon(b: Battle, a: Actor, source?: Actor) {
  const {tally} = b;
  if (b.secured || b.winner != null) return;
  if (a.side === 1) {
    tally[bagOf(a)]++;
    if (source && !source.side && b.plan.star?.includes(source.kind as Unit)) tally.aces++;
  } else if (a.side === 0) {
    if (a.kind === 'captive' || a.kind === 'freighter' && b.goal.type === 'rescue') tally.captives++;
    else if (a.spec.size) tally.ruins++;
    else if (a.spec.gun) tally.lost++;
  }
}

const step = (n: number, by: number) => Math.max(by,Math.round(n/by)*by);
const BAGS: Record<Bag, string> = { troops:'lính', armour:'xe', air:'máy bay', ships:'tàu', works:'công trình' };

function choose(m: MissionPlan): readonly [Feat, Feat] {
  const {goal,level,index} = m, plan = layouts[m.layout] as Layout, sites = plan.sites.length, turn = (index*3+Math.floor(index/5))%4;
  // A lesson is learnt with the unit it is about.
  // Those who do not shoot only have to come through.
  const guns = m.star?.filter(k => SPECS[k].damage > 0 && k !== 'jammer');
  const ace: Feat | null = guns?.length ? { type:'ace', units:guns, count:aces(guns,level) } : m.star ? { type:'keep', units:m.star } : null;
  const losses: Feat = { type:'losses', most:step(m.raid ? 8+level*.12 : 30+level*.8,m.raid ? 1 : 5) };
  const works: Feat = { type:'works', most:level < 12 ? 2 : level < 34 ? 3 : 4 }, tidy: Feat = { type:'works', most:0 };
  const health: Feat = { type:'health', part:index%2 ? .7 : .8 }, crates: Feat = { type:'crates', count:3+Math.floor(level/14) };
  const flags: Feat = { type:'flags', count:Math.max(1,sites-1) }, left: Feat = { type:'left', count:5+Math.floor(level/18) };
  const bag = (of: Bag, count: number): Feat => ({ type:'bag', of, count:step(count,of === 'troops' ? 5 : of === 'armour' ? 2 : 1) });
  // Fewer of them are about since both armies live on half the supplies.
  const troops = bag('troops',16+level*.4), armour = bag('armour',10+level*.28);
  const pair = (first: Feat, ...rest: readonly Feat[]): readonly [Feat, Feat] => {
    // The unit of a lesson takes the last place, unless it already has one.
    const open = ace && first.type !== 'ace' ? [ace] : rest.filter(f => f.type !== first.type);
    return [first,open[turn%open.length]];
  };
  // How well the player's own side came through, in one way or another.
  const own = [losses,works,health,level < 20 ? tidy : works,losses][index%5];
  switch (goal.type) {
    case 'raze': return pair(sites && index%4 === 3 ? flags : own,armour,crates,troops,bag('works',6+level*.1));
    case 'storm': return pair(own,crates,armour,troops);
    case 'hold': return pair({ type:'lead', most:step(goal.seconds*.35,30) },own,crates,armour,troops);
    case 'survive': return pair(own,m.style === 'air' ? bag('air',6+level*.1) : armour,troops,crates);
    case 'trek': return pair({ type:'bring', count:goal.units+3 },(plan.camps?.length ?? 0) > 2 ? { type:'camps', count:plan.camps!.length-2 } : bag('troops',20));
    case 'hunt': return pair(own,sites ? flags : crates,armour,crates);
    case 'supply': return pair({ type:'lead', most:Math.round(goal.crates*.4) },armour,own,troops);
    case 'strike': return m.raid ? pair(left,bag('troops',14+level*.2),losses) : pair(own,crates,armour,sites ? flags : troops,bag('works',4));
    case 'rescue': return pair({ type:'spotless' },m.raid ? left : { type:'bring', count:goal.units+2 },losses,m.raid ? losses : crates);
    case 'slay': return goal.mark === 'flagship' ? pair(bag('ships',5+level*.08),own,crates) : m.raid ? pair(left,bag('armour',8+level*.15)) : pair(own,armour,crates,troops);
    case 'escort': return pair({ type:'spotless' },m.raid ? left : own,m.raid ? left : armour,m.raid ? left : crates);
    case 'ambush': return pair({ type:'lead', most:1 },own,armour,crates);
    case 'guard': return pair(goal.keep < goal.count ? { type:'spotless' } : own,armour,troops,goal.keep < goal.count ? own : crates);
    case 'toll': return pair(own,crates,troops,armour);
    case 'final': return [{ type:'health', part:.6 },{ type:'flags', count:2 }];
  }
  return [tidy,health];
}
// Four or five for each of the dearer ones, more for a rifle.
function aces(units: readonly Unit[], level: number) {
  const s = SPECS[units[0]];
  // A missile a minute, though each of them takes several.
  if (s.launcher) return 5+Math.floor(level/40);
  return step((s.group === 0 ? 12 : s.group === 3 || s.group === 4 ? 6 : isShip(units[0]) ? 6 : 8)+level*.1,1);
}
const chosen = new Map<string, readonly [Feat, Feat]>();
export function featsOf(m: MissionPlan) {
  const key = m.seed+m.name+m.layout;
  let pair = chosen.get(key);
  if (!pair) chosen.set(key,pair = choose(m));
  return pair;
}

const cargoOf = (g: Goal) => (g.type === 'escort' || g.type === 'ambush') && g.sea ? 'tàu' : 'xe';
export function featText(f: Feat, m: MissionPlan): string {
  const {goal} = m;
  switch (f.type) {
    case 'health': return `HQ còn trên ${Math.round(f.part*100)}% máu`;
    case 'losses': return `Mất không quá ${f.most} quân`;
    case 'works': return f.most ? `Mất không quá ${f.most} công trình` : 'Không mất công trình nào';
    case 'bag': return `Diệt ${f.count} ${BAGS[f.of]} địch`;
    case 'ace': return `${f.units.map(k => SPECS[k].short).join(', ')} hạ ${f.count} mục tiêu`;
    case 'keep': return `Còn ít nhất 1 ${f.units.map(k => SPECS[k].short).join(' hoặc ')}`;
    case 'crates': return `Nhặt ${f.count} hòm tiếp tế`;
    case 'flags': return `Giữ ${f.count} cứ điểm khi thắng`;
    case 'camps': return `Giải thoát ${f.count} đồn`;
    case 'spotless': return goal.type === 'rescue' ? 'Không con tin nào thiệt mạng' : goal.type === 'guard' ? `Không mất ${WORK_NAMES[goal.work]} nào` : `Không mất ${cargoOf(goal)} nào`;
    case 'bring': return `Cứu ${f.count} ${goal.type === 'rescue' ? 'con tin' : 'đơn vị'}`;
    case 'lead': return goal.type === 'supply' ? `Địch lấy không quá ${f.most} thùng` : goal.type === 'hold' ? `Địch giữ cứ điểm dưới ${clock(f.most)}` : `Để lọt không quá ${f.most} ${cargoOf(goal)}`;
    case 'left': return `Còn ${f.count} đơn vị khi thắng`;
  }
}

// How it stands. `met` is what a victory right now would bring, `over` that
// nothing can change it any more. `keep` marks what has to stay as it is: such
// a star counts as won only with the victory.
export type Standing = { met: boolean; over: boolean; value: string; keep?: boolean };
export function standing(b: Battle, f: Feat): Standing {
  const {tally:t,goal} = b, hq = b.hqs[0];
  const upTo = (n: number, most: number): Standing => ({ met:n <= most, over:n > most, value:n+'/'+most, keep:true });
  const reach = (n: number, count: number, sure = true): Standing => ({ met:n >= count, over:sure && n >= count, value:Math.min(n,count)+'/'+count, keep:!sure });
  const heads = () => b.actors.reduce((n,a) => n+(!a.side && a.spec.speed && alive(a) && (goal.type === 'trek' || a.spec.gun) ? 1+a.cargo.length : 0),0);
  switch (f.type) {
    case 'health': { const now = hq ? hq.hp/hq.spec.hp : 0; return { met:now >= f.part, over:false, value:Math.round(now*100)+'%', keep:true }; }
    case 'losses': return upTo(t.lost,f.most);
    case 'works': return upTo(t.ruins,f.most);
    case 'bag': return reach(t[f.of],f.count);
    case 'ace': return reach(t.aces,f.count);
    case 'keep': return reach(b.actors.filter(a => !a.side && alive(a) && f.units.includes(a.kind as Unit)).length,1,false);
    case 'crates': return reach(t.crates,f.count);
    case 'flags': return reach(b.relays.filter(r => r.owner === 0).length,f.count,false);
    case 'camps': return reach(b.camps.filter(c => c.cleared).length,f.count);
    case 'spotless': { const n = goal.type === 'rescue' ? t.captives : goal.type === 'guard' ? b.task!.done : b.task!.lost; return { met:!n, over:n > 0, value:n ? '−'+n : '', keep:true }; }
    case 'bring': return reach(goal.type === 'rescue' ? b.score[0]+b.task!.underway : heads(),f.count,false);
    case 'lead': { const n = Math.floor(b.score[1]); return goal.type === 'hold' ? { met:n <= f.most, over:n > f.most, value:clock(n), keep:true } : upTo(n,f.most); }
    case 'left': return reach(heads(),f.count,false);
  }
}
// The three stars a victory at this very moment is worth.
export function merits(b: Battle): [boolean, boolean, boolean] {
  const [second,third] = featsOf(b.plan);
  return [true,standing(b,second).met,standing(b,third).met];
}
export const medalText = (m: MissionPlan): readonly [string, string, string] => {
  const [second,third] = featsOf(m);
  return ['Thắng trận',featText(second,m),featText(third,m)];
};
export const medalsOf = (b: Battle): [boolean, boolean, boolean] => b.winner !== 0 ? [false,false,false] : b.secured?.medals ?? merits(b);

// All three as the player sees them. `state` is won, lost or still open, and
// how many are left to do is what the button in the top bar counts.
export type Task = { text: string; state: 'won' | 'lost' | 'open'; safe: boolean; value: string };
export function tasksOf(b: Battle): Task[] {
  const texts = medalText(b.plan), done = b.secured?.medals;
  return [{ met:!!b.secured, over:!!b.secured, value:'' } as Standing,...featsOf(b.plan).map(f => standing(b,f))].map((s,i): Task => ({ text:texts[i],
    state:done ? done[i] ? 'won' : 'lost' : s.over ? s.met ? 'won' : 'lost' : 'open', safe:!done && !s.over && !!s.keep && s.met, value:done ? '' : s.value }));
}
export const openTasks = (b: Battle) => tasksOf(b).filter(t => t.state === 'open').length;

// Tells the player the moment one of them is settled, one way or the other.
export function watch(b: Battle) {
  if (b.secured || b.winner != null) return;
  const last = b.settled;
  b.settled = featsOf(b.plan).map(f => { const s = standing(b,f); return s.over ? s.met ? 1 : -1 : 0; });
  if (!last) return;
  for (const [i,f] of featsOf(b.plan).entries()) if (b.settled[i] && !last[i])
    b.notify((b.settled[i] > 0 ? 'Đạt mục tiêu sao • ' : 'Mất mục tiêu sao • ')+featText(f,b.plan),4);
}
