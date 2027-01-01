import { X, Z, artillery, clamp, dist2, isAA, isShip, type Point } from './arsenal';
import { alive, type Actor, type Battle } from './battle';
import { minor, type Enemy } from './enemy';
import { force, strength } from './intel';

// What the mission is about, seen from the other side: the installations, the
// people or the weapon the player has come for. They have guards of their own
// who never leave them. The commander keeps a part of his army close to the
// one the player is likely to go for next, more of it the fewer are left, and
// sends whoever can be there in time as soon as somebody comes near one. He
// does not throw his men away one by one: when there are not enough of them to
// save a place he goes for what the player has left behind meanwhile. For the
// last one everybody comes.
const WATCH = 46, HASTE = 42;

export class Duty {
  private readonly b: Battle;
  private reserve = new Set<Actor>();
  // Where the player has been looking around lately, and when.
  private hot: Actor | null = null;
  private seen = -999;
  constructor(private e: Enemy) { this.b = e.b; }

  get marks(): Actor[] {
    const {b} = this, {type} = b.goal, list = type === 'strike' || type === 'slay' || type === 'final' ? b.task?.marks ?? [] : b.prize ? [b.prize] : [];
    return list.filter(a => alive(a) && a.side === 1);
  }

  // How close the player is to having it done, from nothing to one. The closer
  // he is, the more the commander is ready to risk.
  get urge() {
    const {b} = this, {goal,score,task} = b;
    const n = goal.type === 'supply' ? score[0]/goal.crates : goal.type === 'toll' ? score[0]/goal.count*.5 : task?.marks.length && this.marks.length ? 1-this.marks.length/task.marks.length : 0;
    return clamp(n,0,1);
  }

  // Gives orders to those who look after them. Returns whoever nobody else may
  // call away.
  tend(free: readonly Actor[]): Actor[] {
    const {b,e} = this, {intel,hands,brain} = e, {marks} = this, home = b.field.homes[1];
    for (const a of this.reserve) if (!alive(a) || !free.includes(a)) this.reserve.delete(a);
    if (!marks.length || b.time < 60) return [];
    const last = marks.length < 2, able = free.filter(a => a.spec.gun && !a.cast && !a.digs.length && a.spec.group !== 4 && !a.target);
    const keepers = (m: Actor) => force(b.actors.filter(a => a.side === 1 && a.guardPost && a.spec.gun && alive(a) && dist2(a,m) < 32**2));
    const [[mark,threat]] = marks.map(m => [m,intel.threat(m,WATCH,9)] as const).sort((p,q) => q[1]-p[1]);
    if (threat) { this.hot = mark; this.seen = b.time; }
    // Whoever is on the run gets company.
    const fled = marks.find(m => m.errand);
    if (fled || threat > 0) {
      const m = fled ?? mark, held = keepers(m), there = free.filter(a => dist2(a,m) < 30**2 && a.spec.gun), eta = (a: Actor) => Math.sqrt(dist2(a,m))/a.spec.speed;
      const need = Math.max(threat,fled ? 500 : 0)*1.35-held*.85, team = [...there];
      let sum = force(there);
      for (const a of able.filter(a => !there.includes(a) && e.reaches(a,m) && eta(a) < HASTE*(last ? 1.7 : 1)).sort((p,q) => eta(p)-eta(q))) {
        if (sum > need) break;
        team.push(a);
        sum += strength(a);
      }
      if (sum+held > threat*(last ? .35 : .6)) {
        const late = team.filter(a => !a.target && dist2(a,m) > 15**2 && !(a.order && dist2(a.order.center ?? a.order,m) < 14**2));
        if (late.length) hands.order(late,m);
        return team;
      }
      // Small parties come back for it, and everybody does for the last one.
      if (last) for (const p of e.plots.filter(p => minor(p) || p.stage !== 'fight')) { e.retreat(p); e.plots = e.plots.filter(q => q !== p); }
      else if (intel.afield(20) > 600) e.riposte = Math.max(e.riposte,b.time+16);
      return [];
    }
    // Quiet. Those in the base are looked after by whoever is at home.
    const far = marks.filter(m => !e.near(m,58)), [target] = b.field.homes;
    if (!far.length || b.time < 150) { this.reserve.clear(); return []; }
    const post = this.hot && far.includes(this.hot) && b.time-this.seen < 120 ? this.hot : far.sort((p,q) => dist2(p,target)-dist2(q,target))[0];
    const want = Math.min(.34,(.12+.14*this.urge+(b.goal.type === 'strike' && b.goal.seconds ? .03 : 0))*brain.guard)*force(free), ship = !e.reaches(free.find(a => !a.spec.air && !isShip(a.kind)) ?? post,post);
    let sum = 0;
    for (const a of [...this.reserve]) if (sum < want*1.3) sum += strength(a); else this.reserve.delete(a);
    if (sum < want*.75) for (const a of able.filter(a => !this.reserve.has(a) && e.spare(a) && !a.spec.air && isShip(a.kind) === ship && !artillery(a.kind) && !isAA(a.kind) && e.reaches(a,post)).sort((p,q) => dist2(p,post)-dist2(q,post))) {
      if (sum >= want) break;
      this.reserve.add(a);
      sum += strength(a);
    }
    // A little behind it, where nobody who comes to have a look sees them.
    const d = Math.sqrt(dist2(post,home)) || 1, at: Point = { x:clamp(post.x+(home.x-post.x)*16/d,5-X,X-5), z:clamp(post.z+(home.z-post.z)*16/d,5-Z,Z-5) };
    const late = [...this.reserve].filter(a => !a.target && dist2(a,at) > 15**2 && !(a.order && dist2(a.order.center ?? a.order,at) < 12**2));
    if (late.length) hands.order(late,at);
    return [...this.reserve];
  }
}
