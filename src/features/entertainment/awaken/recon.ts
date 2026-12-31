import { X, Z, type Point } from './arsenal';
import type { Actor } from './battle';

// Two samples per world unit, shared by simulation, terrain shaders and
// the radar. Coordinates increase southward, just like the world Z axis.
const density = 2;
export const FOG_W = X*2*density, FOG_H = Z*2*density;
export const DARK = 0, REMEMBERED = 102, LIT = 255;

export class Recon {
  readonly mask = new Uint8Array(FOG_W*FOG_H);
  // The same, four samples at a time.
  readonly words = new Uint32Array(this.mask.buffer);
  readonly buildings = new Map<number, {actor: Actor; time: number}>();
  version = 0;

  state(p: Point) { return this.at(p.x,p.z); }

  at(px: number, pz: number) {
    const x = Math.floor((px+X)*density), y = Math.floor((pz+Z)*density);
    return x < 0 || x >= FOG_W || y < 0 || y >= FOG_H ? DARK : this.mask[y*FOG_W+x];
  }

  begin() {
    // Four samples at a time. Only LIT has the top bit of its byte set.
    const {words} = this;
    for (let i=0;i<words.length;i++) {
      const lit = (words[i] >>> 7) & 0x01010101;
      if (lit) words[i] = words[i] & ~(lit*255) | lit*REMEMBERED;
    }
    this.version++;
  }

  reveal(p: Point, radius: number) {
    const cx = (p.x+X)*density-.5, cy = (p.z+Z)*density-.5, r = radius*density;
    const bottom = Math.min(FOG_H-1, Math.floor(cy+r));
    for (let y=Math.max(0,Math.ceil(cy-r));y<=bottom;y++) {
      const dx = Math.sqrt(Math.max(0,r*r-(y-cy)**2)), start = y*FOG_W;
      this.mask.fill(LIT,start+Math.max(0,Math.ceil(cx-dx)),start+Math.min(FOG_W,Math.floor(cx+dx)+1));
    }
  }

  // The live actor can keep building, upgrade, fire or die in the fog.
  // Save its last rendered state without retaining mutable combat orders.
  remember(a: Actor, time: number) {
    const previous = this.buildings.get(a.id);
    if (previous) {
      const copy = previous.actor;
      copy.hp = a.hp;
      copy.tier = a.tier;
      copy.spec = a.spec;
      copy.build = a.build;
      copy.upgrading = a.upgrading;
      copy.aim = copy.oldAim = a.aim;
      copy.kick = a.kick;
      copy.barrel = a.barrel;
      copy.cooldown = a.cooldown;
      copy.cast = a.cast ? {...a.cast} : null;
      previous.time = time;
    } else {
      this.buildings.set(a.id,{ time, actor: {
        ...a, box:{...a.box}, queue:[], order:null, target:null, cast:a.cast ? {...a.cast} : null, rally:null, burner:null,
        hit:0, repairing:false, oldAim:a.aim,
      }});
    }
  }

  // Only revisiting a location can disprove a remembered building.
  forgetVisible(time: number) {
    for (const [id,frame] of this.buildings) if (frame.time !== time && this.state(frame.actor) === LIT)
      this.buildings.delete(id);
  }
}
