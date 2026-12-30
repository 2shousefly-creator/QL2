import { STRIKE_WARNING, X, Z, clamp, dist2, heading, isShip, type Point } from './arsenal';
import { canCommand } from './aviation';
import { alive, canHit, type Actor, type Battle } from './battle';
import { rangeOf } from './combat';
import type { Enemy } from './enemy';
import { FOREWARNING, deployed } from './launcher';

// What a player does with his fingers in the middle of a fight, for the enemy:
// he gives a squad one target after another, pulls out what is worth a lot
// before it is lost, and gets his men out of the circle of a superweapon. Each
// of these is an order like any other, see hands.ts, so it only ever does one
// at a time and has to notice first.
export class Drill {
  private readonly b: Battle;
  // The targets its squads have been given, until when at most.
  private readonly marks = new Map<Actor, number>();
  // On their way home to be patched up, or waiting there, until this second.
  readonly hurt = new Map<Actor, number>();
  private readonly ducked = new Map<Actor, number>();
  private next = 0;
  constructor(private e: Enemy) { this.b = e.b; }

  // How much rather than others a target in range is fired at.
  bonus(a: Actor) { return this.marks.size && this.marks.has(a) ? this.e.wits.focus : 0; }

  // Says whether it has just given an order.
  beat() {
    const {b,e:{wits,hands},marks,hurt} = this;
    if (b.tick%5) return false;
    for (const [a,until] of marks) if (!alive(a) || b.time > until) marks.delete(a);
    for (const [a,until] of hurt) if (!alive(a) || a.hp > a.spec.hp*.8 || b.time > until) hurt.delete(a);
    if (this.duck()) return true;
    if (b.time < this.next) return false;
    if (!(wits.mercy && this.mend() || wits.focus && marks.size < wits.marks && this.mark())) { this.next = b.time+wits.care*.35; return false; }
    this.next = b.time+wits.care;
    return !hands.free;
  }

  // One target for the guns that can reach it. The weaker and dearer it is, and
  // the more of them there are, the better.
  private mark() {
    const {b,marks,e} = this;
    const guns = b.actors.filter(a => a.side === 1 && a.spec.gun && a.kind !== 'super' && alive(a) && (a.target || b.time-a.lastFire < 2));
    if (guns.length < 3) return false;
    // A sample of a large army tells as much as all of it.
    const every = Math.ceil(guns.length/36), some = guns.filter((_,i) => i%every === 0);
    let best: Actor | null = null, top = .35;
    for (const u of b.actors) {
      if (u.side || !u.spec.gun && !u.spec.launcher || u.kind === 'super' || !alive(u) || !e.intel.noticed(u) || [...marks.keys()].some(m => dist2(m,u) < 16**2)) continue;
      let n = 0;
      for (const a of some) { const d = dist2(a,u); if (d < 45**2 && canHit(a,u) && d <= (rangeOf(a,u)+u.radius)**2) n++; }
      if (n*every < 3) continue;
      const worth = (1-u.hp/u.spec.hp)*.6+Math.min(1,u.spec.cost/500)*.3+Math.min(1,n*every/6)*.35;
      if (worth > top) { top = worth; best = u; }
    }
    if (!best) return false;
    marks.set(best,b.time+4.5);
    e.hands.tap(best);
    return true;
  }

  // Where somebody who is hurt is safe, and near what mends him.
  private refuge(a: Actor): Point {
    const {b} = this, home = b.field.homes[1];
    if (isShip(a.kind)) return b.field.moorings[1] ?? home;
    const field = a.spec.air && b.actors.find(u => u.side === 1 && u.kind === 'airfield' && u.tier > 1 && alive(u) && !u.build);
    return field || { x:home.x+9*b.field.facing(1), z:home.z+(a.id%7-3)*3 };
  }

  // Pulls out one at a time, the dearest first.
  private mend() {
    const {b,hurt,e} = this, {wits} = e;
    if (!b.hqs[1]) return false;
    const home = b.field.homes[1], army = b.actors.filter(a => a.side === 1 && a.spec.speed && !a.guardPost && alive(a));
    // The line has to hold without them.
    if (hurt.size >= Math.max(2,Math.floor(army.length*.22))) return false;
    const a = army.filter(u => u.hp < u.spec.hp*wits.mercy && u.spec.cost >= 130 && u.spec.group !== 4 && !hurt.has(u) && !u.cast && !deployed(u) && canCommand(u) && b.time-u.lastHit < 3 && dist2(u,home) > 36**2)
      .sort((p,q) => q.spec.cost-p.spec.cost)[0];
    if (!a) return false;
    e.hands.order([a],this.refuge(a),null,true);
    hurt.set(a,b.time+80);
    return true;
  }

  // Takes a group that stands together in the circle and sends it out of there,
  // all of them the same way. Those who are not quick enough are out of luck.
  private duck() {
    const {b,ducked,e} = this;
    for (const [a,until] of ducked) if (b.time > until) ducked.delete(a);
    const alarms: { x: number; z: number; radius: number; end: number; from: number }[] = [];
    for (const {side,cast} of b.actors) if (!side && cast) alarms.push({ x:cast.x, z:cast.z, radius:cast.radius, end:cast.end, from:cast.end-STRIKE_WARNING+e.wits.alarm });
    // Three seconds are not much. Only the quickest commanders save anybody.
    for (const f of b.flights) if (!f.side && b.explored({ x:f.tx, z:f.tz },1)) alarms.push({ x:f.tx, z:f.tz, radius:f.splash, end:f.end, from:f.end-FOREWARNING+e.wits.alarm*.3 });
    for (const cast of alarms) {
      if (b.time < cast.from || cast.end-b.time < 1) continue;
      const inside = b.actors.filter(a => a.side === 1 && a.spec.speed && a.spec.group !== 4 && alive(a) && !a.guardPost && !a.cast && !deployed(a) && !ducked.has(a) && canCommand(a) && dist2(a,cast) < (cast.radius+a.radius+1)**2);
      const first = inside.sort((p,q) => q.spec.cost-p.spec.cost)[0];
      if (!first) continue;
      const group = inside.filter(a => dist2(a,first) < 11**2 && isShip(a.kind) === isShip(first.kind)), n = group.length;
      const mid = { x:group.reduce((s,a) => s+a.x,0)/n, z:group.reduce((s,a) => s+a.z,0)/n };
      const turn = dist2(mid,cast) < 2 ? heading(cast,b.field.homes[1]) : heading(cast,mid), reach = cast.radius+8+Math.sqrt(n)*1.5;
      e.hands.order(group,b.paths.of(first.kind).snap({ x:clamp(cast.x+Math.sin(turn)*reach,3-X,X-3), z:clamp(cast.z+Math.cos(turn)*reach,3-Z,Z-3) },first),null,true);
      for (const a of group) ducked.set(a,cast.end+.5);
      return true;
    }
    return false;
  }
}
