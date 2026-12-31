// Film copy only: the battle rolls its own dice, so that a match can be played again exactly.
let s = 317;
export const seedDice = (n: number) => { s = n%2147483646+1; };
export const dice = () => (s = s*16807%2147483647)/2147483647;
(window as any).__seedDice = seedDice;
