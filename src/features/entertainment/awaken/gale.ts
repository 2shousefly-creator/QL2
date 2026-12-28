import { clamp, type Point } from './arsenal';
import type { Field, Patch } from './fields';

// How the wall of air of a superweapon travels. The rules, the woods, the
// ground and the picture all follow the same front.

// How far it runs, in radii of the blast, how many seconds that takes, and how
// much it slows down on the way.
export const SPREAD = 3, SWEEP = 2.5, PACE = .72;
export const frontAt = (radius: number, age: number) => radius*SPREAD*clamp(age/SWEEP,0,1)**PACE;
export const arrival = (radius: number, d: number) => SWEEP*(d/(radius*SPREAD))**(1/PACE);
// The same for a shader: `r` is the distance in radii of the blast.
export const ARRIVAL = `float arrival(float r){ return ${SWEEP.toFixed(2)}*pow(r/${SPREAD.toFixed(1)},${(1/PACE).toFixed(4)}); }`;

// How far out it still brings something down, in radii of the blast: small
// trees and stones, large ones and containers, and houses, walls and ancient
// trees. Hills stay where they are.
export const FRAIL = 2.5, STURDY = 2, FIRM = 1.5;

// How much of something is in the lee of one of the solid things between it
// and the blast. The lee reaches a few steps, and further the larger the thing
// is. Three lines are followed: one from the middle and one from either side.
export function behind(solid: readonly Patch[], blast: Point, p: Point, wide: number, field: Field | null = null, ground = 0) {
  const dx = blast.x-p.x, dz = blast.z-p.z, d = Math.hypot(dx,dz);
  if (d < 1) return 0;
  const u = dx/d, v = dz/d;
  let held = 0;
  for (const side of [-1,0,1]) {
    const x = p.x-v*side*wide, z = p.z+u*side*wide;
    if (solid.some(s => {
      const along = (s.x-x)*u+(s.z-z)*v, off = Math.abs((s.x-x)*v-(s.z-z)*u);
      if (along < 0 || along > d || off >= s.radius) return false;
      const gap = along-Math.sqrt(s.radius*s.radius-off*off);
      return gap > -1 && gap < 4+s.radius*1.8;
    })) held++;
    else if (field?.mounds.length) {
      // The flank of a hill one can climb does the same for those at its foot.
      for (let k=1.5;k<Math.min(d,14);k+=1.5) if (field.height(x+u*k,z+v*k) > ground+1.5) { held++; break; }
    }
  }
  return held/3;
}
