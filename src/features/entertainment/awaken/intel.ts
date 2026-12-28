import { GUARD, SHIP, SPECS, dist2, type Point, type Unit } from './arsenal';
import { alive, seenBy, type Actor, type Battle } from './battle';

// What a unit or a gun is worth in a fight right now.
export const strength = (a: Actor) => !a.spec.gun || a.kind === 'super' ? 0 : a.spec.cost*(a.spec.speed ? 1 : 1.3)*(.35+.65*a.hp/a.spec.hp);
export const force = (units: readonly Actor[]) => units.reduce((n,a) => n+strength(a),0);

type Sighting = Point & { time: number };
// Troops have moved on by the time this many seconds have gone by.
const MEMORY = 70;

// What the enemy commander knows about the player's army. Only what its own
// troops have in sight gets in here, which is why it sends out scouts.
export class Intel {
  private readonly seen = new Map<Actor, Sighting>();
  constructor(private b: Battle) {}

  observe() {
    const {b,seen} = this;
    for (const a of b.actors) if (!a.side && alive(a) && seenBy(a,1)) seen.set(a,{ x:a.x, z:a.z, time:b.time });
    for (const [a,{time}] of seen) if (!alive(a) || a.spec.speed && b.time-time > MEMORY) seen.delete(a);
  }

  // Buildings it has found so far, and troops it has seen lately.
  get buildings() { return [...this.seen.keys()].filter(a => a.spec.size); }
  get total() { return force([...this.seen.keys()]); }
  // The strength of a part of them.
  sum(part: (a: Actor) => boolean) { return force([...this.seen.keys()].filter(part)); }

  // The strength it knows of around a place, or has seen there in the last
  // few seconds.
  threat(p: Point, radius: number, lately = Infinity) {
    let n = 0;
    for (const [a,at] of this.seen) if (dist2(at,p) < radius**2 && this.b.time-at.time < lately) n += strength(a);
    return n;
  }

  // Whether anybody has had a look at a place in the last few seconds.
  watched(p: Point, radius: number, lately: number) {
    for (const at of this.seen.values()) if (dist2(at,p) < radius**2 && this.b.time-at.time < lately) return true;
    return false;
  }

  // Troops seen lately that were out in the field and not at home.
  afield(lately: number) {
    const {b} = this, home = b.field.homes[0];
    let n = 0;
    for (const [a,at] of this.seen) if (a.spec.speed && b.time-at.time < lately && dist2(at,home) > 45**2) n += strength(a);
    return n;
  }

  // A few of the player's troops out on their own that a party of this
  // strength can take on.
  stray(home: Point, reach: number, power: number, can: (p: Point) => boolean): Point | null {
    let best: Point | null = null, near = Infinity;
    for (const [a,at] of this.seen) {
      if (!a.spec.speed || a.spec.group === 4 || a.spec.group === SHIP || this.b.time-at.time > 12 || dist2(at,home) < 40**2) continue;
      const d = dist2(at,this.b.field.homes[1]);
      if (d < near && d < reach**2 && this.threat(at,15) < power*.8 && can(at)) { best = { x:at.x, z:at.z }; near = d; }
    }
    return best;
  }

  // How well a unit does against what has been seen, from nothing to one.
  // Without a report every unit is as good as the next.
  answer(kind: Unit) {
    let all = 0, hit = 0;
    for (const a of this.seen.keys()) {
      const n = a.spec.gun ? strength(a) : 40;
      all += n;
      hit += n*Math.min(100,SPECS[kind].factors[a.spec.group])/100;
    }
    // Whoever pays for his own army has to win the flags with it first.
    if (this.b.tempo.fair) for (const a of this.b.actors) if (a.side === GUARD && alive(a)) {
      const n = strength(a)*.6;
      all += n;
      hit += n*Math.min(100,SPECS[kind].factors[a.spec.group])/100;
    }
    return all < 400 ? .5 : hit/all;
  }
}
