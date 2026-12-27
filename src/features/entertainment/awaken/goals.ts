export type Goal =
  | { type: 'raze' }
  | { type: 'storm' }
  | { type: 'hold'; sites: number; seconds: number }
  | { type: 'survive'; seconds: number }
  // The transport comes for the column after so many seconds.
  | { type: 'trek'; units: number; seconds: number }
  | { type: 'hunt'; seconds: number }
  // What has to be gathered. Matches from before there was a choice have none.
  | { type: 'supply'; crates: number; cargo?: Cargo };
export type Cargo = 'rice' | 'relief' | 'medicine' | 'parts' | 'satellite' | 'prototype';
// How it is called, and whether it falls out of the sky instead of hanging on
// a parachute.
export const CARGOES: Record<Cargo, { name: string; meteor?: true }> = {
  rice: { name: 'thùng lúa' }, relief: { name: 'thùng cứu trợ' }, medicine: { name: 'thùng thuốc' },
  parts: { name: 'thùng linh kiện' }, satellite: { name: 'mảnh vệ tinh', meteor: true }, prototype: { name: 'mảnh nguyên mẫu' },
};
export type GoalType = Goal['type'];
// How the enemy commander likes to fight.
export type Style = 'steady' | 'rush' | 'turtle' | 'air';

export const raze: Goal = { type: 'raze' }, storm: Goal = { type: 'storm' };
export const hold = (sites: number, minutes: number): Goal => ({ type: 'hold', sites, seconds: minutes*60 });
export const survive = (minutes: number): Goal => ({ type: 'survive', seconds: minutes*60 });
export const hunt = (minutes: number): Goal => ({ type: 'hunt', seconds: minutes*60 });
export const trek = (units: number, minutes = 0): Goal => ({ type: 'trek', units, seconds: minutes*60 });
export const supply = (crates: number, cargo?: Cargo): Goal => ({ type: 'supply', crates, cargo });
