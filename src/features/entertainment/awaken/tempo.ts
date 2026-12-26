import type { LayoutName } from './fields';
import type { Goal, GoalType, Style } from './goals';

// The clock of a mission. At an ordinary pace every one of them takes about
// ten minutes: supplies let short fights grow and long sieges get going, a
// home guard stops a rush in the third minute from ending it, and the enemy
// begins to run short once the match should be coming to a head. None of
// this ends a match. Whoever wants to can go on for as long as they like.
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
  // How far the enemy headquarters is ever upgraded.
  summit: number;
  // From this second on the enemy lives on less and less.
  wane: number;
  // The pause between columns from the edge of the map, compared to usual.
  lull: number;
  // How fast the columns of a siege grow.
  swell: number;
  // Seconds until a crate that was taken is replaced.
  crate: number;
  // Seconds between launches of a hunted superweapon after the first one.
  // Without it the first launch loses the mission.
  relaunch: number;
};
// Matches from before there was a tempo go on as they were started.
export const CALM: Tempo = { cash: 0, income: 1, guard: 0, guns: 0, works: 9, posts: 1, rescue: 3, summit: 5, wane: Infinity, lull: 1, swell: 1, crate: 120, relaunch: 0 };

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

export function tempoOf({index,goal,style,layout}: { index: number; goal: Goal; style: Style; layout: LayoutName }): Tempo {
  const raid = goal.type === 'trek', t = { works: style === 'turtle' ? 2 : 9, posts: raid ? 1.15-index*.012 : 1, rescue: raid ? 5 : 3, lull: raid ? 1.7 : 1, swell: .7-Math.max(0,index-28)*.011, ...styles[style], ...goals[goal.type], ...grounds[layout] };
  return { ...t, guard: t.guard && Math.round(t.guard+index*.06), summit: index < 5 ? 3 : index < 18 ? 4 : 5, crate: goal.type === 'supply' ? 240 : 120, relaunch: 240 };
}

// The share of its income the enemy still gets.
export const supplied = ({wane}: Tempo, time: number) => 1-.8*Math.min(1,Math.max(0,(time-wane)/240));
