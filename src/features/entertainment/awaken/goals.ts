export type Goal =
  | { type: 'raze' }
  | { type: 'storm' }
  | { type: 'hold'; sites: number; seconds: number }
  | { type: 'survive'; seconds: number }
  // The transport comes for the column after so many seconds.
  | { type: 'trek'; units: number; seconds: number }
  | { type: 'hunt'; seconds: number }
  | { type: 'supply'; crates: number };
export type GoalType = Goal['type'];
// How the enemy commander likes to fight.
export type Style = 'steady' | 'rush' | 'turtle' | 'air';

export const raze: Goal = { type: 'raze' }, storm: Goal = { type: 'storm' };
export const hold = (sites: number, minutes: number): Goal => ({ type: 'hold', sites, seconds: minutes*60 });
export const survive = (minutes: number): Goal => ({ type: 'survive', seconds: minutes*60 });
export const hunt = (minutes: number): Goal => ({ type: 'hunt', seconds: minutes*60 });
export const trek = (units: number, minutes = 0): Goal => ({ type: 'trek', units, seconds: minutes*60 });
export const supply = (crates: number): Goal => ({ type: 'supply', crates });
