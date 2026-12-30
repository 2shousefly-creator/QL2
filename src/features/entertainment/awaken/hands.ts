import { dist2, type Point } from './arsenal';
import { canCommand } from './aviation';
import { alive, type Actor, type Battle } from './battle';
import type { Wits } from './wits';

// The hands of the enemy commander. It gives one order after another like a
// player with a finger on the screen, never two at the same moment: each takes
// its time, and more of it when the last one was given somewhere else on the
// map. As long as they are busy it does not think about anything new, so a
// fight on two sides keeps it from its base as well. How quick they are
// depends on the mission, see wits.ts.
type Job = { at: Point | null; act: () => void };
// From here on it has to move the map first.
const VIEW = 42;

export class Hands {
  private until = 0;
  private eyes: Point | null = null;
  private jobs: Job[] = [];
  // Orders given so far.
  count = 0;
  constructor(private b: Battle, private wits: Wits) {}

  get free() { return !this.jobs.length && this.b.time >= this.until; }

  // An order that has just been given. A place is only named where one has to
  // look for it. Another tap on the very same button takes next to no time.
  tap(at: Point | null = null, again = false) {
    const {b,wits,eyes} = this, n = this.count++;
    // No two of them take exactly as long.
    let v = Math.imul(b.setup.seed+n*2654435761|0,0x85ebca6b);
    v = (v^v>>>15)>>>0;
    this.until = Math.max(this.until,b.time)+(wits.hand*(again ? .3 : 1)+(at && eyes && dist2(at,eyes) > VIEW**2 ? wits.look : 0))*(.7+.6*v/2**32);
    if (at) this.eyes = { x:at.x, z:at.z };
  }

  // Now if they are free, otherwise as soon as it is its turn.
  private give(job: Job) {
    if (this.free) { job.act(); this.tap(job.at); } else this.jobs.push(job);
  }

  // Sends a group somewhere, all of them with one order. `then` is told who
  // was still there to be sent.
  order(units: readonly Actor[], p: Point, focus: Actor | null = null, rush = false, then?: (units: Actor[]) => void) {
    if (!units.length) return;
    const list = [...units], goal = focus ? p : { x:p.x, z:p.z };
    this.give({ at:list[0], act:() => {
      const able = list.filter(a => alive(a) && canCommand(a));
      if (!able.length) return;
      this.b.command(able,goal,focus && alive(focus) ? focus : null,rush);
      then?.(able);
    } });
  }

  beat() {
    if (!this.jobs.length || this.b.time < this.until) return;
    const job = this.jobs.shift()!;
    job.act();
    this.tap(job.at);
  }
  // Forgets about whatever it was going to do.
  rest() { this.jobs = []; }
}
