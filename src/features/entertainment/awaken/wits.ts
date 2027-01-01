import { clamp } from './arsenal';
import type { Battle } from './battle';

// How well the commander of a mission plays. It never gets a coin, a hit point
// or a shot more than its rules allow: what grows from the first mission to
// the last is what it notices, how soon, how quick its hands are and how good
// its decisions are. Every single mission is a little ahead of the one before.
export type Wits = {
  // The share of the campaign that lies behind the player.
  part: number;
  // How well it runs a base. One is a sound player, the last few are better.
  skill: number;
  // It has a pair of eyes and a pair of hands like anybody else. Seconds one
  // order takes, seconds more to look at another part of the map first, and
  // seconds until it has taken in what has just come into view.
  hand: number; look: number; notice: number;
  // Seconds between two things it does in the middle of a fight.
  care: number;
  // Cars that comb the map for crates and troops, and parties that may be out
  // for crates somebody has found, at the same time.
  cars: number; crews: number;
  // How far its men go for a crate.
  walk: number;
  // How much a squad prefers the one target it has been given, on the scale
  // that is used to choose a target, and how many such targets it keeps track
  // of at a time.
  focus: number; marks: number;
  // The share of its health at which something of value is pulled out.
  mercy: number;
  // Seconds until it moves out of the circle of a superweapon.
  alarm: number;
  // Seconds it stays at home at most because the odds are not good enough.
  patience: number;
  // Whether it uses the moment in which the player's army is away.
  counter: boolean;
  // What it has learned to do with the ground, see lay.ts. One: guns go up the
  // hills around its flags. Two: an army closes up in front of a bridge or a
  // pass and goes through as one. Three: men lie in wait among the trees, and
  // a road where an attack has failed is left alone for a while. Four: when it
  // is the weaker one it meets the player at a narrow place. Five: it blasts a
  // gap open to come from where nobody looks.
  craft: number;
};

const mix = (a: number, b: number, t: number) => a+(b-a)*t;

export function witsOf({plan:{index,level}}: Battle): Wits {
  const part = clamp(index/99,0,1), after = (start: number) => clamp((part-start)/(1-start),0,1);
  return {
    part, skill: clamp(.02+level/20,0,1)+part*.3,
    // From about thirty orders a minute, somebody who has just learned the
    // game, to about a hundred, somebody very good at it.
    hand: mix(1.2,.4,Math.sqrt(part)), look: mix(1.5,.4,Math.sqrt(part)), notice: mix(2.6,.6,Math.sqrt(part)), care: mix(6,1.3,Math.sqrt(part)),
    // The first two missions are there to learn the game in.
    cars: index < 2 ? 0 : 2+Math.floor(part*2.6), crews: 1+Math.floor(part*3.3), walk: 80+part*110,
    focus: index < 4 ? 0 : 5+after(.04)*9, marks: 1+Math.floor(part*2.2),
    mercy: index < 14 ? 0 : .16+after(.14)*.2,
    alarm: index < 8 ? Infinity : mix(5.5,1.6,after(.08)),
    patience: mix(130,55,part), counter: index > 24,
    craft: [3,8,13,19,29].filter(n => index >= n).length,
  };
}
