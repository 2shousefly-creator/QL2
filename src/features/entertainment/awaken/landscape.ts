import { BRIDGES, CRATES, HOME, RIDGES, X, Z, crossingWidth, dist2, shore, type Point } from './arsenal';

type Patch = Point & { radius: number };
export type Grove = {
  patches: Patch[]; seed: number;
  minX: number; minZ: number; maxX: number; maxZ: number;
};

// Anchors leave approaches to HQ and the bridge decks open. Each strip
// grows along a curved spine and is mirrored across the centre of the map.
const anchors = [
  // x, z, approximate half-length, main direction, adjacent rocky spur
  [14,6,5,.09,0], [32,19,9,.41,1], [56,8,8,-.13,1], [60,36,9,.43,0],
  [91,13,8,-.65,1], [116,51,11,.34,1], [16,46,6,-.54,0], [49,53,10,.28,1],
];

export class Landscape {
  readonly ridges: Patch[] = [...RIDGES];
  readonly groves: Grove[] = [];

  constructor() {
    for (const side of [-1,1]) for (const [x,z,len,angle,spur] of anchors) {
      const origin = {x,z:z*side};
      const turn = angle*side + (Math.random()-.5)*.58;
      const u = Math.cos(turn), v = Math.sin(turn);
      const bend = (Math.random()-.5)*4.4, phase = Math.random()*6.28;
      const point = (along: number, across: number, radius: number): Patch => ({
        x:x+along*u-across*v, z:origin.z+along*v+across*u, radius,
      });
      const patches: Patch[] = [];
      const steps = Math.ceil(len/1.7);
      for (let i=-steps;i<=steps;i++) {
        const t = i/steps, w = 1-t*t;
        const along = t*len;
        const across = bend*w + 1.06*Math.sin(t*3.6+phase) + (Math.random()-.5)*.82;
        const radius = 1.65 + 1.11*w + Math.random()*.94;
        const patch = point(along,across,radius);
        if (!this.clear(patch)) continue;
        patches.push(patch);
        if (Math.random() < .36) {
          const offshoot = point(along+.4,across+(Math.random()<.5 ? -1 : 1)*radius,1.15+Math.random());
          if (this.clear(offshoot)) patches.push(offshoot);
        }
      }
      if (!patches.length) continue;
      // Small overlapping rock outcrops divide selected forest edges
      // without blocking resource crates, the river or road crossings.
      if (spur) {
        const sign = (z === 8 || z === 13 || z === 36 ? 1 : -1)*side;
        for (let i=-1;i<=1;i++) {
          const hill = point(i*2.54,sign*(5.1+Math.random()*.79)+bend,1.61+Math.random()*.81);
          if (!this.clear(hill) || patches.some(p => dist2(p,hill) < (p.radius+hill.radius-.44)**2)) continue;
          this.ridges.push(hill,{x:-hill.x,z:-hill.z,radius:hill.radius});
        }
      }
      const seed = Math.floor(Math.random()*0x100000000);
      this.add(patches,seed);
      this.add(patches.map(p => ({x:-p.x,z:-p.z,radius:p.radius})),seed);
    }
  }

  private clear(p: Patch) {
    const r = p.radius;
    if (p.x+r >= X-2 || Math.abs(p.z)+r > Z-2 || p.x-r < shore(p.z)+2) return false;
    if (p.x+r > HOME-20 && Math.abs(p.z)-r < 20) return false;
    if (p.x < 78 && BRIDGES.some(z => Math.abs(p.z-z) < r+1.72 ||
        (p.x-r < 10 && Math.abs(p.z-z) < crossingWidth(z)+r))) return false;
    if (CRATES.some(c => dist2(c,p) < (r+2.4)**2)) return false;
    return !RIDGES.some(h => dist2(h,p) < (r+h.radius+.34)**2);
  }

  private add(patches: Patch[], seed: number) {
    this.groves.push({patches,seed,
      minX:Math.min(...patches.map(p=>p.x-p.radius)), maxX:Math.max(...patches.map(p=>p.x+p.radius)),
      minZ:Math.min(...patches.map(p=>p.z-p.radius)), maxZ:Math.max(...patches.map(p=>p.z+p.radius)),
    });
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
}
