import { X, Z, dist2, type Point } from './arsenal';
import { LOOKS } from './biomes';
import type { Field, Patch } from './fields';
import { seed } from './mesh';

export type Grove = {
  patches: Patch[]; seed: number;
  minX: number; minZ: number; maxX: number; maxZ: number;
};

// How far a tree of its own has grown. A foundation clears a young one away.
// One that is tall or ancient stands in the way of any building.
export const YOUNG = 0, GROWN = 1, ANCIENT = 2;
export type Tree = Point & { age: number; size: number };

// The woods and loose rocks of one match. Hills and tracks belong to the
// field, so only the greenery changes between two plays of a mission.
export class Landscape {
  readonly ridges: Patch[];
  readonly groves: Grove[] = [];
  // Trees out in the open, alone or up to three together. They offer no
  // cover. Vehicles go round them.
  readonly trees: Tree[] = [];
  // Everything ruins and climbable hills keep people from, as plain discs.
  readonly walls: readonly Patch[];

  constructor(readonly field: Field, start: number, rocky = true) {
    this.ridges = [...field.ridges];
    this.walls = field.ruins.flatMap(r => r.patches);
    const rand = seed(start || 1);
    // Trees keep off the hills one can climb, and off the way up.
    const free = (p: Patch) => !field.blocked(p) && !this.walls.some(w => dist2(w,p) < (p.radius+w.radius+1.6)**2) &&
      !field.mounds.some(m => dist2(m,p) < (m.reach+p.radius+1)**2 && this.climbs(m,p)) && !this.ridges.some(h => dist2(h,p) < (p.radius+h.radius+.34)**2);
    for (const wood of field.woods) {
      const turn = wood.angle + (rand()-.5)*.58;
      const u = Math.cos(turn), v = Math.sin(turn);
      const bend = (rand()-.5)*4.4, phase = rand()*6.28;
      const point = (along: number, across: number, radius: number): Patch => ({
        x:wood.x+along*u-across*v, z:wood.z+along*v+across*u, radius,
      });
      const patches: Patch[] = [];
      const steps = Math.ceil(wood.length/1.7);
      for (let i=-steps;i<=steps;i++) {
        const t = i/steps, w = 1-t*t;
        const across = bend*w + 1.06*Math.sin(t*3.6+phase) + (rand()-.5)*.82;
        const radius = 1.65 + 1.11*w + rand()*.94;
        const patch = point(t*wood.length,across,radius);
        if (!free(patch)) continue;
        patches.push(patch);
        if (rand() < .36) {
          const offshoot = point(t*wood.length+.4,across+(rand()<.5 ? -1 : 1)*radius,1.15+rand());
          if (free(offshoot)) patches.push(offshoot);
        }
      }
      if (!patches.length) continue;
      // A small outcrop beside some belts. It keeps clear of every other
      // hill, so it can never close a passage.
      if (rocky && rand() < .45) {
        const hill = point((rand()-.5)*wood.length,(rand()<.5 ? -1 : 1)*(5.2+rand()*1.4)+bend,1.7+rand()*.8);
        if (!field.blocked(hill,1) && !this.nearRidge(hill,hill.radius+7) &&
            !patches.some(p => dist2(p,hill) < (p.radius+hill.radius-.44)**2)) this.ridges.push(hill);
      }
      this.groves.push({patches,seed:1+Math.floor(rand()*0xfffffffe),
        minX:Math.min(...patches.map(p=>p.x-p.radius)), maxX:Math.max(...patches.map(p=>p.x+p.radius)),
        minZ:Math.min(...patches.map(p=>p.z-p.radius)), maxZ:Math.max(...patches.map(p=>p.z+p.radius)),
      });
    }
    this.scatter(seed(start*7+61));
  }

  // A free lane stays open on every side, so they never close a passage.
  // They roll their own dice and leave the woods of a saved match alone.
  private scatter(rand: () => number) {
    const spots: Patch[] = [];
    for (let i=0;i<LOOKS[this.field.biome].flora.solo;i++) {
      const p: Patch = { x:(rand()*2-1)*(X-5), z:(rand()*2-1)*(Z-5), radius:1.9 };
      const n = 1+Math.floor(rand()*3), turn = rand()*6.283;
      if (this.field.blocked(p,1.2,.6) || spots.some(s => dist2(s,p) < 81) || this.nearRidge(p,6.6) ||
          this.groves.some(g => g.patches.some(q => dist2(q,p) < (q.radius+6.6)**2))) continue;
      spots.push(p);
      for (let j=0;j<n;j++) {
        const d = j ? 1.5+rand()*.5 : 0, a = turn+j*2.3;
        this.trees.push({ x:p.x+Math.cos(a)*d, z:p.z+Math.sin(a)*d, age:YOUNG, size:1 });
      }
    }
    this.mature();
  }

  // Some country has kept many of its old trees and some hardly any. The
  // ground next to a base has none, so there is always room to build.
  private mature() {
    const {field,trees} = this, rand = seed(field.seed*13+trees.length+7), share = .34*[1,.45,.75][field.seed%3];
    const old: Point[] = [], near = (p: Point, gap: number) => field.homes.some(h => dist2(h,p) < gap*gap);
    for (const t of trees) {
      const roll = rand(), size = rand();
      // One that has stood alone for centuries.
      if (roll < share && !near(t,24) && !trees.some(u => u !== t && dist2(u,t) < 9) && !old.some(o => dist2(o,t) < 17*17) &&
          !field.ruins.some(r => dist2(r,t) < 81)) {
        old.push(t);
        t.age = ANCIENT;
        t.size = .92+size*.3;
      } else if (roll > .72 && !near(t,19)) {
        t.age = GROWN;
        t.size = 1.22+size*.26;
      } else t.size = .72+size*.24;
    }
  }

  // A building levels whatever small grows on its plot, for good.
  clear(p: Point, half: number) {
    for (let i=this.trees.length-1;i>=0;i--) {
      const t = this.trees[i];
      if (Math.max(Math.abs(t.x-p.x),Math.abs(t.z-p.z)) < half) this.trees.splice(i,1);
    }
  }

  // One footprint drives camouflage, foundation clearance and both views.
  inForest(x: number, z: number, half = 0) {
    for (const g of this.groves) {
      if (x+half < g.minX || x-half > g.maxX || z+half < g.minZ || z-half > g.maxZ) continue;
      for (const p of g.patches) {
        const dx = Math.max(0,Math.abs(x-p.x)-half), dz = Math.max(0,Math.abs(z-p.z)-half);
        if (dx*dx+dz*dz < p.radius*p.radius) return true;
      }
    }
    return false;
  }

  // Clear the trees along a track. Paths does this while a match is set up,
  // so the ground, the plants and the radar all show the gap.
  fell(track: Point[], gap: number) {
    for (let i=this.groves.length-1;i>=0;i--) {
      const grove = this.groves[i];
      grove.patches = grove.patches.filter(p => !track.some(q => dist2(p,q) < (p.radius+gap)**2));
      if (!grove.patches.length) this.groves.splice(i,1);
    }
  }

  private climbs(m: Field['mounds'][number], p: Patch) {
    if (dist2(m,p) < (m.radius+2.6+p.radius)**2) return true;
    return m.ramps.some(turn => [3,6,9].some(d =>
      dist2({ x:m.x+Math.sin(turn)*(m.radius+d), z:m.z+Math.cos(turn)*(m.radius+d) },p) < (4.6+p.radius)**2));
  }

  nearRidge(p: Point, gap: number) {
    return this.ridges.some(r => dist2(r,p) < (r.radius+gap)**2) || this.walls.some(r => dist2(r,p) < (r.radius+gap)**2) ||
      this.field.mounds.some(m => this.climbs(m,{ ...p, radius:gap }));
  }
}
