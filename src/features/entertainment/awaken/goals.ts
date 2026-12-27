import type { Work } from './arsenal';

export type Goal =
  | { type: 'raze' }
  | { type: 'storm' }
  | { type: 'hold'; sites: number; seconds: number }
  | { type: 'survive'; seconds: number }
  // The transport comes for the column after so many seconds.
  | { type: 'trek'; units: number; seconds: number }
  | { type: 'hunt'; seconds: number }
  // What has to be gathered. Matches from before there was a choice have none.
  | { type: 'supply'; crates: number; cargo?: Cargo }
  // Installations behind the enemy's guns. All of them have to go, before the
  // time is up if there is one.
  | { type: 'strike'; work: Work; count: number; seconds: number }
  // Prisoners who have to get home alive, out of so many camps.
  | { type: 'rescue'; units: number; camps: number }
  // Somebody important. Left alone for so many seconds, he drives away.
  | { type: 'slay'; mark: Quarry; count: number; seconds: number }
  // So many of a convoy have to get through.
  | { type: 'escort'; units: number; total: number; sea: boolean }
  // Convoys of the enemy that cross the map, and how many vehicles of them
  // have to be stopped.
  | { type: 'ambush'; units: number; sea: boolean }
  // Buildings of the player's own that have to be standing at the end.
  | { type: 'guard'; work: Work; keep: number; count: number; seconds: number }
  // Aircraft or ships to bring down.
  | { type: 'toll'; prey: 'air' | 'sea'; count: number }
  // The last battle.
  | { type: 'final' };
export type Quarry = 'marshal' | 'gunship' | 'flagship' | 'colossus';
export type Cargo = 'rice' | 'relief' | 'medicine' | 'parts' | 'satellite' | 'prototype';
// How it is called, and whether it falls out of the sky instead of hanging on
// a parachute.
export const CARGOES: Record<Cargo, { name: string; meteor?: true }> = {
  rice: { name: 'thùng lúa' }, relief: { name: 'thùng cứu trợ' }, medicine: { name: 'thùng thuốc' },
  parts: { name: 'thùng linh kiện' }, satellite: { name: 'mảnh vệ tinh', meteor: true }, prototype: { name: 'mảnh nguyên mẫu' },
};
export type GoalType = Goal['type'];
// The enemy keeps coming until a clock has run out.
export const sieged = (g: Goal): g is Extract<Goal, { type: 'survive' | 'guard' }> => g.type === 'survive' || g.type === 'guard';
// What the player's army has on top of the usual from the start.
export type Gear = 'air' | 'navy' | 'armour' | 'foot' | 'guns';
// How the enemy commander likes to fight.
export type Style = 'steady' | 'rush' | 'turtle' | 'air';

export const raze: Goal = { type: 'raze' }, storm: Goal = { type: 'storm' };
export const hold = (sites: number, minutes: number): Goal => ({ type: 'hold', sites, seconds: minutes*60 });
export const survive = (minutes: number): Goal => ({ type: 'survive', seconds: minutes*60 });
export const hunt = (minutes: number): Goal => ({ type: 'hunt', seconds: minutes*60 });
export const trek = (units: number, minutes = 0): Goal => ({ type: 'trek', units, seconds: minutes*60 });
export const supply = (crates: number, cargo?: Cargo): Goal => ({ type: 'supply', crates, cargo });
export const strike = (work: Work, count: number, minutes = 0): Goal => ({ type: 'strike', work, count, seconds: minutes*60 });
export const rescue = (units: number, camps: number): Goal => ({ type: 'rescue', units, camps });
export const slay = (mark: Quarry, count = 1, minutes = 0): Goal => ({ type: 'slay', mark, count, seconds: minutes*60 });
export const escort = (units: number, total: number): Goal => ({ type: 'escort', units, total, sea: false });
export const convoy = (units: number, total: number): Goal => ({ type: 'escort', units, total, sea: true });
export const ambush = (units: number): Goal => ({ type: 'ambush', units, sea: false });
export const piracy = (units: number): Goal => ({ type: 'ambush', units, sea: true });
export const guard = (work: Work, keep: number, count: number, minutes: number): Goal => ({ type: 'guard', work, keep, count, seconds: minutes*60 });
export const toll = (prey: 'air' | 'sea', count: number): Goal => ({ type: 'toll', prey, count });
export const final: Goal = { type: 'final' };
