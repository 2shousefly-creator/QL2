import type { Faction } from './arsenal';
import type { LayoutName } from './fields';
import type { Goal, GoalType, Style } from './goals';

// The clock of a mission. At an ordinary pace every one of them takes about
// ten minutes: supplies let short fights grow and long sieges get going, a
// home guard stops a rush in the third minute from ending it. None of this
// ends a match. Whoever wants to can go on for as long as they like, but the
// enemy has the longer breath: from some point on more and more supplies come
// in for it, without an end.
export type Tempo = {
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
  // How fast the columns of a siege grow, up to the sixth edition, and the
  // waves from every edge of the map that came after them. Without waves
  // there are columns.
  swell: number; waves: number;
  // Seconds until a crate that was taken is replaced.
  crate: number;
  // Seconds between launches of a hunted superweapon after the first one.
  // Without it the first launch loses the mission.
  relaunch: number;
};
// Matches from before there was a tempo go on as they were started.
export const CALM: Tempo = { cash: 0, income: 1, guard: 0, guns: 0, works: 9, posts: 1, rescue: 3, host: 1, purse: 1, van: 0, summit: 5, wane: Infinity, heat: Infinity, surge: 0, draft: Infinity, lull: 1, swell: 1, waves: 0, crate: 120, relaunch: 0 };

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
};

// Behind its wall the enemy needs no home guard.
const grounds: Partial<Record<LayoutName, Partial<Tempo>>> = {
  fortress: { cash: 600, income: 1.4, guard: 0, guns: 0, works: 1, posts: .5, wane: 180 },
  convoy: { posts: .46 },
  // Every post of the port has to fall, one after the other.
  port: { posts: .62, lull: 1.25 },
  // Landing on another island takes long enough as it is.
  islands: { guard: 4, guns: 0, works: 1, wane: 180 },
  // An island can be landed on from every side.
  citadel: { cash: 500, income: 1.3, swell: .34 },
};

export function tempoOf({index,goal,style,layout}: { index: number; goal: Goal; style: Style; layout: LayoutName }, edition: number, foe: Faction): Tempo {
  const raid = goal.type === 'trek', calm = { heat:CALM.heat, surge:CALM.surge, draft:CALM.draft };
  const t = { works: style === 'turtle' ? 2 : 9, posts: raid ? 1.15-index*.012 : 1, rescue: raid ? 5 : 3, lull: raid ? 1.7 : 1, swell: .7-Math.max(0,index-28)*.011, ...styles[style], ...goals[goal.type], ...grounds[layout] };
  // A bastion is open on every side, and a trek has no base to train
  // anybody new in.
  const rising = edition > 5 ? { swell:t.swell*(layout === 'bastion' ? .62 : 1), wane:Infinity, heat:Math.max(270-index*1.2,390-index*20), surge:(.025+index*.0005)*(raid ? .5 : 1), draft:Math.max(100-index*.5,120-index*4)*(raid ? 1.8 : 1) } : calm;
  // A race for crates is won with troops, from the first minute on. The League
  // is slower on the way there: it needs more of them and a head start.
  const [host,purse,van] = edition < 7 || goal.type !== 'supply' ? [1,1,0] : foe === 'kc' ? [Math.min(1.35,.95+index*.03),1,0] : [index < 8 ? 3.2 : 2.4,1.5,layout === 'lagoon' ? 0 : index < 8 ? 8 : 5+Math.floor(index/5)];
  return { ...t, ...rising, host, purse, van, waves: edition < 7 || goal.type !== 'survive' ? 0 : layout === 'citadel' ? .38 : 1, guard: t.guard && Math.round(t.guard+index*.06), summit: index < 5 ? 3 : index < 18 ? 4 : 5, crate: goal.type === 'supply' ? 240 : 120, relaunch: 240 };
}

// What the enemy gets at this moment, compared to its usual income.
export const supplied = ({wane,heat,surge}: Tempo, time: number) =>
  (1-.8*Math.min(1,Math.max(0,(time-wane)/240)))*(1+(surge && surge*Math.max(0,time-heat)/60));
