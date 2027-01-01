import { clamp, isShip, type Point } from './arsenal';
import { STEP, visible, type Actor, type Battle } from './battle';
import type { Effects } from './effects';
import type { Field } from './fields';
import type { Prints } from './prints';
import type { View } from './view';

// What hangs in the air over the ground when nobody fires: dust behind wheels
// and tracks, the ring that a rotor blows out from under it, a wreck that is
// still smouldering and the smoke of a kitchen. All of it is thin and gone
// within a second or two, so that troops stay in plain view.

// Above this share of all the smoke there can be, the rest belongs to the
// fighting. With more vehicles on the move than that each raises less.
const ROOM = .42, CROWD = 12;

export class Haze {
  private readonly due = new Map<number, number>();
  // Bare earth under the roads, by squares of two metres.
  private readonly worn = new Set<number>();
  private share = 1;

  constructor(private field: Field, private prints: Prints, private vfx: Effects) {
    for (const r of field.roads) for (const p of r.points) this.worn.add(Haze.key(p));
  }
  private static key({x,z}: Point) { return Math.round(x/2)*1000+Math.round(z/2); }
  // From 1 on sand, snow and bare earth down to hardly anything on grass.
  private loose(p: Point) {
    const {biome,homes} = this.field, soft = this.prints.yields(p.x,p.z);
    if (soft < 0 || this.field.boggy(p.x,p.z)) return 0;
    if (biome === 'desert' || biome === 'snow') return 1;
    // Nothing but leaves in a field.
    if (soft > 1) return .06;
    return this.worn.has(Haze.key(p)) || homes.some(h => (h.x-p.x)**2+(h.z-p.z)**2 < 400) ? .85 : Math.max(.12,soft*.5);
  }

  update(b: Battle, dt: number, view: View, size: (a: Actor) => number) {
    const {vfx,field:{biome}} = this, rand = Math.random, dry = biome === 'desert', snow = biome === 'snow';
    let moving = 0;
    if (vfx.load < ROOM) for (const a of b.actors) {
      const {spec} = a, rotor = spec.group === 3 && a.kind !== 'vuc2' && a.kind !== 'ac130';
      if (!spec.speed || !spec.group || spec.air && !rotor || isShip(a.kind) || a.hp <= 0 || !visible(a) || !view.inView(a.x,a.z)) continue;
      const pace = Math.hypot(a.x-a.oldX,a.z-a.oldZ)/STEP;
      if (!rotor && pace < .5) continue;
      moving++;
      if (!rotor && this.field.boggy(a.x,a.z) && rand() < dt*(2+pace*2.6)*this.share*vfx.dust)
        vfx.splatter(a.x-Math.sin(a.yaw)*a.box.bound*.55,a.z-Math.cos(a.yaw)*a.box.bound*.55,a.yaw,size(a)*(.6+.3*a.box.bound));
      const loose = this.loose(a), fit = size(a);
      let due = (this.due.get(a.id) ?? rand())+(rotor ? 16 : 3.6+pace*1.8)*loose*this.share*vfx.dust*Math.min(dt,.1);
      for (;due >= 1;due--) {
        if (rotor) vfx.downwash(a.x,a.z,2.9*fit,dry ? .55 : snow ? .44 : .1+.3*loose);
        else {
          const back = a.box.bound*.72;
          vfx.trail(a.x-Math.sin(a.yaw)*back,a.z-Math.cos(a.yaw)*back,a.yaw,(.75+.28*a.box.bound)*fit,snow ? .5 : dry ? .68 : .12+.42*loose);
        }
      }
      this.due.set(a.id,due);
    }
    this.share = Math.min(1,CROWD/Math.max(1,moving));
    // Every other wreck, and the hearth of one house in three.
    for (const r of b.land.ruins) {
      const luck = Math.abs(Math.round(r.x*7+r.z*13)), wreck = r.kind === 'wreck';
      if (!r.patches.length || (wreck ? luck%2 : biome !== 'que' || r.kind !== 'house' || luck%3) || rand() > dt*4*vfx.dust || !view.inView(r.x,r.z)) continue;
      if (wreck) vfx.wisp(r.x+.2,.8,r.z,true); else vfx.wisp(r.x+.9*Math.cos(r.turn),1.7,r.z-.9*Math.sin(r.turn),false);
    }
  }
}
