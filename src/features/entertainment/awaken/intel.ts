import { GUARD, SHIP, SPECS, bazooka, dist2, padded, type Point, type Unit } from './arsenal';
import { alive, shownTo, type Actor, type Battle } from './battle';
import { suits } from './worth';

// What a unit or a gun is worth in a fight right now.
export const strength = (a: Actor) => !a.spec.gun || a.kind === 'super' ? 0 : a.spec.cost*(a.spec.speed ? 1 : 1.3)*(.35+.65*a.hp/a.spec.hp);
export const force = (units: readonly Actor[]) => units.reduce((n,a) => n+strength(a),0);

// How far around somebody who stands guard it is better not to go.
export const grip = (a: Actor) => Math.min(31,a.spec.range)+2;

// `since` is when it came into view, unless it has been in view all the time.
type Sighting = Point & { time: number; since: number };
// Troops have moved on by the time this many seconds have gone by.
const MEMORY = 70;

// What the enemy commander knows about the player's army. Only what its own
// troops have in sight gets in here, which is why it sends out scouts.
export class Intel {
  private readonly seen = new Map<Actor, Sighting>();
  // Seconds until the commander has taken in what has just come into view.
  constructor(private b: Battle, private notice = 0) {}
  // The most of the player's army it has ever known of at a time.
  peak = 0;
  // Whether the player has something that strikes any place on the map.
  strikes = false;

  observe() {
    const {b,seen} = this;
    for (const a of b.actors) if (!a.side && alive(a) && shownTo(a,1)) {
      const last = seen.get(a);
      seen.set(a,{ x:a.x, z:a.z, time:b.time, since: last && b.time-last.time < 6 ? last.since : b.time });
      if (a.spec.launcher || a.kind === 'super') this.strikes = true;
    }
    for (const [a,{time}] of seen) if (!alive(a) || a.spec.speed && b.time-time > MEMORY) seen.delete(a);
    this.peak = Math.max(this.peak,this.sum(a => !!a.spec.speed));
  }

  private knows(at: Sighting) { return this.b.time-at.since >= this.notice; }
  // Whether it has one of the player's in view and has taken note of it.
  noticed(a: Actor) { const at = this.seen.get(a); return !!at && shownTo(a,1) && this.knows(at); }

  // Where it has last seen somebody, at most so many seconds ago and long enough
  // ago to have taken note of it.
  lately(a: Actor, seconds: number): Point | null {
    const at = this.seen.get(a);
    return at && this.knows(at) && this.b.time-at.time < seconds ? at : null;
  }

  // Buildings it has found so far, and troops it has seen lately.
  get buildings() { return [...this.seen].filter(([a,at]) => a.spec.size && this.knows(at)).map(([a]) => a); }
  get troops() { return [...this.seen].filter(([a,at]) => a.spec.speed && this.knows(at)).map(([a,at]) => ({ a, at })); }
  get total() { return this.sum(() => true); }
  // The strength of a part of them.
  sum(part: (a: Actor) => boolean) {
    let n = 0;
    for (const [a,at] of this.seen) if (this.knows(at) && part(a)) n += strength(a);
    return n;
  }

  // The strength it knows of around a place, or has seen there in the last
  // few seconds.
  threat(p: Point, radius: number, lately = Infinity) {
    let n = 0;
    for (const [a,at] of this.seen) if (dist2(at,p) < radius**2 && this.b.time-at.time < lately && this.knows(at)) n += strength(a);
    return n;
  }

  // Whether anybody has had a look at a place in the last few seconds.
  watched(p: Point, radius: number, lately: number) {
    for (const at of this.seen.values()) if (dist2(at,p) < radius**2 && this.b.time-at.time < lately && this.knows(at)) return true;
    return false;
  }

  // Troops seen lately that were out in the field and not at home.
  afield(lately: number) {
    const {b} = this, home = b.field.homes[0];
    let n = 0;
    for (const [a,at] of this.seen) if (a.spec.speed && b.time-at.time < lately && this.knows(at) && dist2(at,home) > 45**2) n += strength(a);
    return n;
  }

  // A few of the player's troops out on their own that a party of this
  // strength can take on.
  stray(home: Point, reach: number, power: number, can: (p: Point) => boolean): Point | null {
    let best: Point | null = null, near = Infinity;
    for (const [a,at] of this.seen) {
      if (!a.spec.speed || a.spec.group === 4 || a.spec.group === SHIP || this.b.time-at.time > 12 || !this.knows(at) || dist2(at,home) < 40**2) continue;
      const d = dist2(at,this.b.field.homes[1]);
      if (d < near && d < reach**2 && this.threat(at,24) < power*.8 && can(at)) { best = { x:at.x, z:at.z }; near = d; }
    }
    return best;
  }

  // How well a unit does against what has been seen, from nothing to one.
  // Without a report every unit is as good as the next.
  answer(kind: Unit) {
    // Riflemen are the cheap answer to anti-tank troops, who in turn do little
    // to them.
    const suit = suits(kind), own = SPECS[kind], fit = (a: Actor) => Math.min(1,suit[a.spec.group]/100*(padded(own) && bazooka(a.spec) ? 1.4 : bazooka(own) && padded(a.spec) ? .6 : 1));
    let all = 0, hit = 0;
    for (const [a,at] of this.seen) {
      if (!this.knows(at)) continue;
      const n = a.spec.gun ? strength(a) : 40;
      all += n;
      hit += n*fit(a);
    }
    // Whoever pays for his own army has to win the flags with it first.
    if (this.b.tempo.fair) for (const a of this.b.actors) if (a.side === GUARD && alive(a)) {
      const n = strength(a)*.6;
      all += n;
      hit += n*fit(a);
    }
    return all < 400 ? .5 : hit/all;
  }
}
