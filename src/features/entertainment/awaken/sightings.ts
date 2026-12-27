import { dist2, type Point } from './arsenal';
import { alive, visible, type Actor, type Battle } from './battle';

// Where enemy troops have just come into sight, for the small map to flash.
// Somebody who slips out of sight for a moment is no news, and a column is
// one piece of it.
export const FLASH = 4;
const FORGET = 8, TOGETHER = 15;

export class Sightings {
  private seen = new Map<Actor, number>();
  private started = false;
  list: (Point & { at: number })[] = [];

  update(b: Battle) {
    const {time} = b, {seen} = this;
    this.list = this.list.filter(p => time-p.at < FLASH);
    for (const a of b.actors) {
      if (a.side !== 1 || !a.spec.speed || !alive(a) || !visible(a)) continue;
      const news = time-(seen.get(a) ?? -99) > FORGET;
      seen.set(a,time);
      // What is in sight when a match is opened has been there before.
      if (news && this.started && !this.list.some(p => dist2(p,a) < TOGETHER**2)) this.list.push({ x:a.x, z:a.z, at:time });
    }
    this.started = true;
    for (const a of seen.keys()) if (!alive(a)) seen.delete(a);
  }
}
