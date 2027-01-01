import { clamp } from './arsenal';
import type { Battle } from './battle';
import { gradeOf } from './career';

// How well the commander of a mission plays. It never gets a coin, a hit point
// or a shot more than its rules allow: what grows from the first mission to
// the last is what it notices, how soon, how quick its hands are and how good
// its decisions are. Every single mission is a little ahead of the one before,
// but never by much: even the first ones know what they are doing. What makes
// one commander different from the next is in brains.ts.
export type Wits = {
  // How good it is, from 0 to 54 and as a share of the best there could be.
  grade: number; part: number;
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

// The same throw every time, so that a match that is opened again goes on like
// before.
export const dice = (seed: number, a: number, b = 0) => {
  let n = Math.imul(seed|0,0x9e3779b1)^Math.imul(a+1,0x85ebca6b)^Math.imul(b+1,0xc2b2ae35);
  n = Math.imul(n^n>>>15,0x2c1b3c6d);
  n = Math.imul(n^n>>>12,0x297a2d39);
  return ((n^n>>>15)>>>0)/2**32;
};

export function witsOf({plan:{index}}: Battle): Wits {
  const grade = gradeOf(index), part = clamp(grade/54,0,1), quick = Math.sqrt(part);
  return {
    grade, part, skill: .5+.82*part,
    // From about fifty orders a minute, somebody who knows the game, to about a
    // hundred, somebody very good at it.
    hand: mix(1.2,.4,quick), look: mix(1.5,.4,quick), notice: mix(2.6,.6,quick), care: mix(6,1.3,quick),
    cars: index ? 2+Math.floor(part*2.4) : 1, crews: 1+Math.floor(part*3.3), walk: 80+part*110,
    focus: 4+part*10, marks: 1+Math.floor(part*2.2),
    // The first mission of all is there to learn the game in.
    mercy: index ? .1+part*.25 : 0,
    alarm: index ? mix(6.5,1.6,part) : Infinity,
    patience: mix(130,55,part), counter: grade > 14,
    craft: [8.5,13,15,17,20].filter(n => grade >= n).length,
  };
}
