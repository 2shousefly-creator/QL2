import { CELL, clamp, dist2, type Side } from './arsenal';
import { alive, type Actor, type Battle } from './battle';
import { hurt } from './combat';
import type { Patch } from './fields';
import { SPREAD, behind, frontAt } from './gale';

// The wall of air a superweapon sends out. It leaves the middle with a bang,
// slows down and runs three times as far as the blast itself. Whatever stands
// in its way is hit once, as the front goes by: hurt a little, thrown back,
// or both. Solid things that withstand it keep the lee behind them quiet.
export type Wave = Patch & {
  at: number; side: Side; source: Actor; damage: number;
  // How far it had come in the last step, and who has been hit already.
  reach: number; passed: number[];
};

// What it does compared with the blast, in the middle and where it dies away.
const CORE = .35, RIM = .05;
export const strength = (radius: number, d: number) => CORE-(CORE-RIM)*clamp(d/(radius*SPREAD),0,1);

// From half a cell to three cells. The smaller somebody is and the closer to
// the middle, the further they fly.
const LEAST = .5, MOST = 3;
export function thrown(a: Actor, radius: number, d: number) {
  const heft = clamp((a.box.bound-.65)/2.6,0,1)**.8, near = 1-clamp(d/(radius*SPREAD),0,1);
  return (LEAST+(MOST-LEAST)*near*(1-.85*heft))*CELL;
}
// How long somebody slides over that distance.
export const sliding = (length: number) => .42+.05*length;

function shove(a: Actor, w: Wave, d: number, share: number, time: number) {
  const dx = a.x-w.x, dz = a.z-w.z, far = Math.hypot(dx,dz), length = thrown(a,w.radius,d)*share;
  // Right in the middle any way out is as good as another.
  const u = far > .05 ? dx/far : Math.sin(a.id*2.4), v = far > .05 ? dz/far : Math.cos(a.id*2.4);
  a.shove = { x:u*length, z:v*length, at:time };
}

// How much of a unit is in the lee of something that withstands the wave,
// from 0 to 1. Buildings count as long as they stand.
function sheltered(b: Battle, w: Wave, a: Actor, walls: readonly Patch[], houses: readonly Actor[]) {
  const aloft = a.spec.air || a.ground > 1.6, wide = (a.spec.size ? a.radius*a.spec.trim : a.box.width)*.75;
  const solid = [...walls.filter(s => !aloft || s.radius >= 2.6),...aloft ? [] : houses.filter(h => h !== a).map(h => ({ x:h.x, z:h.z, radius:h.radius*h.spec.trim }))];
  return behind(solid,w,a,wide,aloft ? null : b.field,a.ground);
}

export function advanceWaves(b: Battle) {
  if (!b.waves.length) return;
  for (const w of b.waves) {
    const from = w.reach, to = w.reach = frontAt(w.radius,b.time-w.at);
    b.land.sweep(w,from,to,b.time);
    let walls: Patch[] | null = null, houses: Actor[] = [];
    for (const a of [...b.actors]) {
      // Fighters in the air are above it all.
      if (!alive(a) || a.spec.group === 4 && !a.landed) continue;
      const d = Math.max(0,Math.sqrt(dist2(a,w))-a.radius);
      if (d >= to || w.passed.includes(a.id)) continue;
      w.passed.push(a.id);
      // Somebody who has only just come out behind the front.
      if (d < from-2) continue;
      if (!walls) { walls = b.land.bulwarks(w); houses = b.actors.filter(h => h.spec.size && h.kind !== 'runway' && alive(h)); }
      const share = 1-sheltered(b,w,a,walls,houses);
      if (!share) continue;
      if (a.side !== w.side) hurt(b,a,w.source,w.damage*strength(w.radius,d)*share);
      if (alive(a) && a.spec.speed && !a.landed) shove(a,w,d,share,b.time);
    }
  }
  b.waves = b.waves.filter(w => w.reach < w.radius*SPREAD);
}

// How far along its slide somebody is at a moment, from 0 to 1.
export const slid = (a: Actor & { shove: NonNullable<Actor['shove']> }, time: number) => {
  const t = clamp((time-a.shove.at)/sliding(Math.hypot(a.shove.x,a.shove.z)),0,1);
  return t*(2-t);
};
// They get to their feet again for a while after that.
export const DAZED = 1.7;
