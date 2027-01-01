import { SITE_RADIUS, dist2, isAA, isShip } from './arsenal';
import { alive, type Actor, type Battle, type Relay } from './battle';
import type { Enemy } from './enemy';
import { force, strength } from './intel';

// The flags the enemy commander has taken. Each of them pays for a new tank
// every minute, so it leaves a few men there, more of them where the player
// has been before. When he comes, everybody who can be there in time goes to
// help, as long as that is enough to hold the place. If it is not, the men get
// out while they can: a flag is quickly taken back, an army is not. Where the
// flags decide the match it gives none of them up that easily.
type Post = {
  men: Set<Actor>;
  // The most that has come here lately, and when.
  peak: number; seen: number;
  // Given up until then, unless enough can be brought together after all.
  left: number;
};
// How far around a flag it looks out for the player, and how many seconds
// somebody may need who is called to help.
const WATCH = 42, HASTE = 34;

export class Warden {
  private readonly b: Battle;
  private readonly posts = new Map<Relay, Post>();
  constructor(private e: Enemy) { this.b = e.b; }

  // Gives everybody at the flags something to do. Returns those nobody else
  // may call away.
  tend(free: Actor[]) {
    const {b,posts,e} = this, {intel,hands,wits} = e, out = new Set<Actor>(), vital = b.goal.type === 'hold' || b.goal.type === 'final';
    for (const r of posts.keys()) if (r.owner !== 1) posts.delete(r);
    const flags = b.relays.filter(r => r.owner === 1), home = b.field.homes[1];
    // Somebody who digs in out there holds the one in the middle with more men.
    const creep = e.brain.opening === 'creep', centre = creep ? [...flags].sort((p,q) => Math.abs(dist2(p,home)-dist2(p,b.field.homes[0]))-Math.abs(dist2(q,home)-dist2(q,b.field.homes[0])))[0] : null;
    // Never more than a part of the army.
    let room = force(free)*(vital ? .75 : .4);
    const able = free.filter(a => a.spec.gun && !a.cast && a.spec.group !== 4 && !isShip(a.kind) && !a.digs.length);
    for (const r of flags.map(r => [r,intel.threat(r,WATCH,9)] as const).sort((p,q) => q[1]-p[1] || dist2(p[0],home)-dist2(q[0],home)).map(([r]) => r)) {
      const post = posts.get(r) ?? { men:new Set(), peak:0, seen:-999, left:0 }, threat = intel.threat(r,WATCH,9);
      posts.set(r,post);
      for (const a of post.men) if (!alive(a) || !free.includes(a) || out.has(a)) post.men.delete(a);
      const here = able.filter(a => !out.has(a) && dist2(a,r) < (SITE_RADIUS+12)**2);
      if (threat) {
        post.peak = Math.max(threat,b.time-post.seen < 120 ? post.peak : 0);
        post.seen = b.time;
        const team = new Set([...post.men,...here]), eta = (a: Actor) => Math.sqrt(dist2(a,r))/a.spec.speed;
        let sum = force([...team]);
        for (const [a] of able.filter(a => !out.has(a) && !team.has(a) && !a.target && e.reaches(a,r)).map(a => [a,eta(a)] as const).filter(([,t]) => t < HASTE).sort((p,q) => p[1]-q[1])) {
          if (sum > threat*1.35) break;
          team.add(a);
          sum += strength(a);
        }
        if (sum > threat*(vital ? .55 : b.time < post.left ? 1.1 : .8)) {
          post.left = 0;
          // Those on the spot are fighting already.
          const late = [...team].filter(a => !a.target && !a.crest && dist2(a,r) > 7**2 && !(a.order && dist2(a.order.center ?? a.order,r) < 16));
          if (late.length) hands.order(late,r);
          for (const a of team) out.add(a);
          room -= sum;
        } else if (team.size && b.time > post.left) {
          post.left = b.time+30;
          const other = flags.filter(f => f !== r && !intel.threat(f,WATCH,9)).sort((p,q) => dist2(p,r)-dist2(q,r))[0];
          const refuge = other && dist2(other,r) < dist2(home,r) ? other : home;
          hands.order([...team].filter(a => dist2(a,r) < (SITE_RADIUS+16)**2),refuge,null,true);
          post.men.clear();
        }
        continue;
      }
      // Quiet. The cheapest of those who are here keep watch, and as many of
      // them as the player has made necessary.
      const want = Math.min(room,(creep && r === centre ? 1.7 : 1)*Math.max((vital ? 420 : 150+wits.part*200)*e.brain.guard,b.time-post.seen < 150 ? post.peak*.7 : 0)*(b.time < 240 ? .6 : 1));
      let sum = 0;
      for (const a of [...post.men]) if (sum < want*1.25) sum += strength(a); else post.men.delete(a);
      for (const a of here.filter(a => !post.men.has(a) && !a.target && !a.spec.air).sort((p,q) => Number(isAA(p.kind))-Number(isAA(q.kind)) || p.spec.cost-q.spec.cost)) {
        if (sum >= want) break;
        post.men.add(a);
        sum += strength(a);
      }
      // Nobody left: two or three from home take over.
      if (sum < want*.5 && b.time > 90) {
        const fresh = able.filter(a => !out.has(a) && !a.target && !a.spec.air && !isAA(a.kind) && !post.men.has(a) && e.spare(a) && e.reaches(a,r)).sort((p,q) => dist2(p,r)-dist2(q,r)), party: Actor[] = [];
        for (const a of fresh) { if (sum >= want || party.length > 4) break; party.push(a); post.men.add(a); sum += strength(a); }
        hands.order(party,r);
      } else {
        // From a hill next to it they see and fire farther. Those who can hold the
        // flag from up there go, or else one of them to keep a lookout, as long
        // as enough are left at the flag itself.
        const idle = [...post.men].filter(a => !a.order && !a.target), top = wits.craft ? e.lay.top(r,intel) : null;
        const fit = top ? [...post.men].filter(a => !isAA(a.kind) && e.reaches(a,top)).sort((p,q) => q.spec.range-p.spec.range) : [];
        const high = fit.slice(0,post.men.size-1).filter((a,i) => i < 2 && a.spec.range*1.1-2 > Math.sqrt(dist2(top!,r)) || !i && post.men.size > 2);
        for (const [i,a] of high.entries()) if (idle.includes(a) && dist2(a,top!) > (top!.radius+2)**2) { e.climb(a,top!,b.field.homes[0],i); break; }
        // In a village all but one of the men on foot keep behind the houses.
        const nook = wits.craft > 1 ? e.lay.nook(r,b.field.homes[0]) : null, hides = nook ? [...post.men].filter(a => !a.spec.group && !high.includes(a)).slice(1) : [];
        const inside = idle.filter(a => hides.includes(a) && dist2(a,nook!) > 5**2), astray = idle.filter(a => !hides.includes(a) && !high.includes(a) && dist2(a,r) > (SITE_RADIUS+2)**2);
        if (astray.length) hands.order(astray,r);
        if (inside.length) hands.order(inside,nook!);
      }
      room -= sum;
      for (const a of post.men) out.add(a);
    }
    return out;
  }

  // Whether a flag of its own has just been fought for.
  get busy() { return [...this.posts.values()].some(p => this.b.time-p.seen < 6 && this.b.time > p.left); }
}
