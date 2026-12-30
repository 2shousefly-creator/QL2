import type { Faction } from './arsenal';
import type { LayoutName } from './fields';
import { sieged, type Goal, type GoalType, type Style } from './goals';

// The clock of a mission. At an ordinary pace every one of them takes about
// ten minutes: supplies let short fights grow and long sieges get going, a
// home guard stops a rush in the third minute from ending it. None of this
// ends a match. Whoever wants to can go on for as long as they like, but the
// enemy has the longer breath: from some point on more and more supplies come
// in for it, without an end. Since the ninth edition that only goes for an
// enemy without a base. One that has a base gets what the player gets and
// nothing else, see steward.ts.
export type Tempo = {
  // Whether the enemy has to earn and pay for everything like the player.
  fair: boolean;
  // Supplies on top of the usual ones at the start, and how much faster than
  // usual they come in. Both apply to either army.
  cash: number; income: number;
  // Troops and guns that never leave the enemy headquarters, and how many of
  // each kind of gun its commander adds to them.
  guard: number; guns: number; works: number;
  // The size of the garrisons in its posts out in the field, and how many
  // prisoners each post on a raid holds.
  posts: number; rescue: number;
  // The size of the enemy's army and what it has to pay for it, compared to
  // usual.
  host: number; purse: number;
  // Troops of it that are out near the middle of the map from the start.
  van: number;
  // How far the enemy headquarters is ever upgraded.
  summit: number;
  // From this second on the enemy lives on less and less. That is how it
  // was up to the fifth edition.
  wane: number;
  // From this second on it gets more and more instead: by how much of its
  // usual income per minute, and how long until each new draft of its army.
  heat: number; surge: number; draft: number;
  // The pause between columns from the edge of the map, compared to usual.
  lull: number;
  // How much longer it takes the player to get anywhere since a headquarters
  // earns half as much. An enemy that pays for nothing keeps to this clock
  // with everything that grows by the minute: how good its troops are, how
  // often small parties and scouts come, and when it calls for more.
  drag: number;
  // How fast the columns of a siege grow, up to the sixth edition, and the
  // waves from every edge of the map that came after them. Without waves
  // there are columns.
  swell: number; waves: number;
  // Seconds between launches of a hunted superweapon after the first one.
  // Without it the first launch loses the mission.
  relaunch: number;
};
// Matches from before there was a tempo go on as they were started.
export const CALM: Tempo = { fair: false, cash: 0, income: 1, guard: 0, guns: 0, works: 9, posts: 1, rescue: 3, host: 1, purse: 1, van: 0, summit: 5, wane: Infinity, heat: Infinity, surge: 0, draft: Infinity, lull: 1, drag: 1, swell: 1, waves: 0, relaunch: 0 };

// Measured by letting the same commander play the same missions with either
// income: what an army had earned after six and a half minutes takes it ten.
const DRAG = 1.4;
const styles: Record<Style, Pick<Tempo, 'cash' | 'income' | 'guard' | 'guns' | 'wane'>> = {
  steady: { cash: 150, income: 1.15, guard: 6, guns: 1, wane: 330 },
  rush: { cash: 50, income: 1.1, guard: 8, guns: 2, wane: 360 },
  turtle: { cash: 250, income: 1.25, guard: 7, guns: 1, wane: 300 },
  air: { cash: 150, income: 1.2, guard: 7, guns: 1, wane: 330 },
};
const goals: Partial<Record<GoalType, Partial<typeof styles[Style]>>> = {
  storm: { cash: 400, income: 1.3, wane: 300 },
  hold: { guard: 0, guns: 0 },
  supply: { guard: 0, guns: 0 },
  survive: { cash: 300, income: 1.2, wane: Infinity },
  guard: { cash: 350, income: 1.25, wane: Infinity },
  rescue: { cash: 300, income: 1.25 }, escort: { cash: 250, income: 1.25 }, ambush: { cash: 250, income: 1.2 },
  final: { cash: 1500, income: 2.4, guard: 16, guns: 3 },
};

// Behind its wall the enemy needs no home guard.
const grounds: Partial<Record<LayoutName, Partial<Tempo>>> = {
  fortress: { cash: 600, income: 1.4, guard: 0, guns: 0, works: 1, posts: .5, wane: 180 },
  convoy: { posts: .46 },
  // Four landings one after the other, with the way home open all the while.
  atoll: { posts: .62, lull: 1.3 },
  // Every post of the port has to fall, one after the other.
  port: { posts: .62, lull: 1.25 },
  // Landing on another island takes long enough as it is.
  islands: { guard: 4, guns: 0, works: 1, wane: 180 },
  // An island can be landed on from every side.
  citadel: { cash: 500, income: 1.3, swell: .34 },
};

export function tempoOf({level:index,goal,style,layout,raid = false,loose}: { level: number; goal: Goal; style: Style; layout: LayoutName; raid?: boolean; loose: boolean }, edition: number, foe: Faction): Tempo {
  // Missions about more than bases have posts and convoys on top of whatever
  // else there is to deal with.
  const told = edition > 7 && !['raze','storm','hold','survive','trek','hunt','supply'].includes(goal.type);
  const calm = { heat:CALM.heat, surge:CALM.surge, draft:CALM.draft };
  // The enemy pays nothing for the troops that come over the edge of the map.
  // Since a base earns half as much there are fewer of them, further apart.
  // A raid lives on what it brings, so nothing has changed for it.
  const lean = raid ? 1 : .78, drag = raid ? 1 : DRAG;
  const t = { works: style === 'turtle' ? 2 : 9, drag, posts: raid ? 1.15-index*.012 : told ? .64 : .8, rescue: raid ? 5 : 3, lull: (raid ? 1.7 : told && loose ? 1.25 : 1)/lean, swell: (.7-Math.max(0,index-28)*.011)*lean, ...styles[style], ...goals[goal.type], ...grounds[layout] };
  // A bastion is open on every side, and a trek has no base to train
  // anybody new in.
  // Tanks and warships were made stronger with the eighth edition, so fewer of
  // them come at a time.
  const heavy = edition > 7 ? .84 : 1;
  // Third-tier tanks hit harder and buildings stand less since V4.7. Early
  // sieges came out the same, but late ones are made of those tanks. Levels
  // run to 54, so this is from mission 60 on and in full from mission 80.
  const late = 1-.18*Math.min(1,Math.max(0,(index-32)/11));
  const rising = edition > 5 ? { swell:t.swell*(layout === 'bastion' ? .62 : 1)*heavy, wane:Infinity, heat:Math.max(270-index*1.2,390-index*20)*drag, surge:(.025+index*.0005)*(raid ? .5 : 1), draft:Math.max(100-index*.5,120-index*4)*(raid ? 1.8 : drag) } : calm;
  // A race for crates is won with troops, from the first minute on. The League
  // is slower on the way there: it needs more of them and a head start.
  const [host,purse,van] = edition < 7 || goal.type !== 'supply' ? [1,1,0] : foe === 'kc' ? index < 20 ? [.6,style === 'rush' ? 1.9 : 1.6,0] : [.8,1.3,0] : [index < 8 ? 3.2 : 2.4,1.5,layout === 'lagoon' ? 0 : index < 8 ? 8 : 5+Math.floor(index/5)];
  // Rockets of the Resistance are hard on a column of nothing but vehicles,
  // and there is no way around a post at sea.
  const posts = t.posts*(edition > 7 && goal.type === 'trek' ? (foe === 'kc' ? .78 : 1)*(layout === 'convoy' ? .72 : 1) : 1);
  const fair = edition > 8 && !loose, even = fair ? { ...calm, wane:Infinity, guns:0 } : rising, home = fair ? 0 : t.guard;
  return { ...t, ...even, fair, posts, host, purse: fair ? 1 : purse, van: fair ? 0 : van, waves: edition < 7 || !sieged(goal) ? 0 : (layout === 'citadel' ? .38 : 1)*(goal.type === 'guard' ? .85 : 1)*heavy*lean*late, guard: home && Math.round(home+index*.06), summit: index < 4 ? 3 : index < 9 ? 4 : 5, relaunch: 240 };
}

// What the enemy gets at this moment, compared to its usual income.
export const supplied = ({wane,heat,surge}: Tempo, time: number) =>
  (1-.8*Math.min(1,Math.max(0,(time-wane)/240)))*(1+(surge && surge*Math.max(0,time-heat)/60));
