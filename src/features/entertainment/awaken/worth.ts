import { SPECS, TROOPS, arsenalOf, world, type Kind, type Profile, type Weapon } from './arsenal';

// What a weapon does to a target follows from armour, reloading and the size
// of the blast alone. For the choice of a target and of what to train, this
// sums it up for a typical member of each class: men, vehicles, special
// vehicles, helicopters, fighters, buildings and ships.
const HP = [640,2300,1900,2880,2365,4200,3400], ARMOR = [13,95,45,45,32,55,90];
// How many stand close enough together to be caught in the same blast.
const PACK = [2.4,1.3,1.1,1.1,1,1,1.1];

export function output(w: Weapon, group: number) {
  if (!w.gun || !w.hits[group]) return 0;
  const hit = w.damage/w.rounds*100/(100+ARMOR[group]*(1-w.pierce)), shots = Math.ceil(HP[group]/hit);
  // The last round does more than there is left to do.
  return HP[group]/shots*w.rounds/w.cycle*(1+(PACK[group]-1)*(1-w.pierce)*Math.min(1,w.splash/world(1.6)));
}
// Damage a second against each class.
export const firepower = (s: Profile) => HP.map((_,g) => arsenalOf(s).reduce((n,w) => n+output(w,g),0));

// Shares of what the best unit there is does for the same price, up to 100.
const FIXED: Partial<Record<Kind, readonly number[]>> = {
  c4isr:[60,60,60,60,60,60,60], jammer:[60,75,75,0,0,60,75],
  // One blow every fifty seconds: what stands still pays for it.
  scud:[55,70,80,0,0,100,45], eagle:[55,70,80,0,0,100,45],
};
let best: number[] | null = null;
const known = new Map<Kind, readonly number[]>();
export function suits(kind: Kind) {
  let list = known.get(kind);
  if (!list) {
    best ??= HP.map((_,g) => Math.max(...TROOPS.map(k => firepower(SPECS[k])[g]/SPECS[k].cost)));
    list = FIXED[kind] ?? firepower(SPECS[kind]).map((n,g) => Math.min(100,100*n/SPECS[kind].cost/best![g]));
    known.set(kind,list);
  }
  return list;
}
// The classes a unit can fire at at all.
export const reaches = (s: Profile) => HP.map((_,g) => arsenalOf(s).some(w => w.hits[g]));
