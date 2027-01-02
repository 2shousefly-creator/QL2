import { SITE_RADIUS, STRIKE_WARNING, X, Z, clamp, dist2, heading, isAA, isShip, type Point } from './arsenal';
import { canCommand } from './aviation';
import { alive, canHit, seenBy, type Actor, type Battle } from './battle';
import { rangeOf } from './combat';
import type { Enemy } from './enemy';
import { force, strength } from './intel';
import { FOREWARNING, deployed } from './launcher';

// `x` and `z` are where it hit last.
type Blow = Point & { time: number; victims: Set<Actor> };
// Troops on their way to somebody who fired at the others from the dark.
type Hunt = { men: Actor[]; goal: Point; home: Point; until: number };
const mix = (a: number, b: number, t: number) => a+(b-a)*t;

// What a player does with his fingers in the middle of a fight, for the enemy:
// he gives a squad one target after another, pulls out what is worth a lot
// before it is lost, gets his men out of the circle of a superweapon, and does
// something about whoever fires at them from out of their reach. Each of these
// is an order like any other, see hands.ts, so it only ever does one at a time
// and has to notice first.
export class Drill {
  private readonly b: Battle;
  // The targets its squads have been given, until when at most.
  private readonly marks = new Map<Actor, number>();
  // On their way home to be patched up, or waiting there, until this second.
  readonly hurt = new Map<Actor, number>();
  private readonly ducked = new Map<Actor, number>();
  private next = 0;
  // Who has just hit which of its troops and buildings, and where they stood.
  // Then those it has done something about, and those it has pulled back, each
  // until this second.
  private readonly blows = new Map<Actor, Blow>();
  private readonly answered = new Map<Actor, number>();
  private readonly back = new Map<Actor, number>();
  private hunts: Hunt[] = [];
  // Since when a gun has been telling the player where it stands.
  private readonly told = new Map<Actor, number>();
  constructor(private e: Enemy) { this.b = e.b; }

  // The first mission is there to learn the game in.
  get keen() { return this.b.plan.index > 0; }
  // Not to be sent anywhere for the time being.
  resting(a: Actor) { return this.hurt.has(a) || this.back.has(a); }
  rest(a: Actor, until: number) { this.back.set(a,until); }
  blame(a: Actor, foe: Actor) {
    const {time} = this.b, old = this.blows.get(foe), victims = old && time-old.time < 4 ? old.victims : new Set<Actor>();
    victims.add(a);
    this.blows.set(foe,{ x:a.x, z:a.z, time, victims });
  }

  // How much rather than others a target in range is fired at.
  bonus(a: Actor) { return this.marks.size && this.marks.has(a) ? this.e.wits.focus : 0; }

  // Says whether it has just given an order.
  beat() {
    const {b,e:{wits,hands},marks,hurt} = this;
    if (b.tick%5) return false;
    for (const [a,until] of marks) if (!alive(a) || b.time > until) marks.delete(a);
    for (const [a,until] of hurt) if (!alive(a) || a.hp > a.spec.hp*.8 || b.time > until) hurt.delete(a);
    if (this.duck() || this.answer() || this.recall() || this.scoot()) return true;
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
      if (u.side || !u.spec.gun && !u.spec.launcher || u.kind === 'super' || !alive(u) || !seenBy(u,1) || !e.intel.noticed(u) || [...marks.keys()].some(m => dist2(m,u) < 16**2)) continue;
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

  // Whoever hits its men gives itself away. When it is out of their reach they
  // are not left to stand there: it sends enough of those around to deal with
  // it and with everybody it knows to be near it, or a plane where there is
  // little to stop one. If neither will do, the men get out of its range. A
  // commander who has not learned that yet sends them at it all the same. As
  // long as nobody has it in sight they are sent to where it was last seen and
  // not after it. What else is out there in the dark nobody knows, so a good
  // commander sends more of them than it would in plain view.
  private answer() {
    const {b,e,blows,answered,back} = this, {intel,hands,wits} = e, {time} = b, home = b.field.homes[1];
    for (const [a,until] of back) if (!alive(a) || time > until) back.delete(a);
    for (const [foe,until] of answered) if (!alive(foe) || time > until) answered.delete(foe);
    for (const [foe,blow] of blows) if (!alive(foe) || time-blow.time > 4) blows.delete(foe);
    if (!this.keen || !hands.free || !blows.size) return false;
    // Whoever takes part in an attack goes on with it.
    const enlisted = new Set(e.plots.flatMap(p => p.columns.flatMap(c => c.units)));
    for (const [foe,blow] of [...blows].sort((p,q) => strength(q[0])-strength(p[0]))) {
      const seen = intel.lately(foe,3.5);
      if (answered.has(foe) || !seen) continue;
      const own = b.actors.filter(a => a.side === 1 && a.spec.speed && alive(a) && !a.guardPost && !a.cast && !deployed(a) && !this.resting(a) && canCommand(a));
      const mark = seenBy(foe,1) ? foe : null, goal = { x:seen.x, z:seen.z };
      const busy = own.filter(a => a.target ? a.target === foe : !!a.order && !a.order.rush && dist2(a.order,goal) < 10**2), danger = Math.max(intel.threat(goal,24,12),strength(foe))*mix(1,mark ? 1.4 : 1.7,wits.part)+40;
      let sum = force(busy);
      if (sum >= danger) continue;
      const idle = own.filter(a => !a.target && !a.order?.focus && !a.order?.rush && !a.digs.length && !enlisted.has(a) && !busy.includes(a)), can = idle.filter(a => a.spec.gun && a.kind !== 'super' && canHit(a,foe));
      const party: Actor[] = [], far = foe.spec.launcher ? 130 : 62, birds = e.lifts ? can.filter(a => a.spec.group === 3 && dist2(a,goal) < far**2) : [], fly = !birds.length || e.rotors.dares(birds,goal);
      for (const a of can.filter(a => a.spec.group !== 4 && (fly || a.spec.group !== 3) && (a.spec.air || !foe.spec.launcher) && !a.spec.brace && dist2(a,goal) < far**2 && e.reaches(a,goal)).sort((p,q) => dist2(p,goal)-dist2(q,goal))) {
        if (sum >= danger) break;
        sum += strength(a);
        party.push(a);
      }
      if (sum >= danger*.9 && party.length) {
        hands.order(party,goal,mark);
        if (!mark && wits.mercy) this.hunts.push({ men:party, goal, home:{ x:blow.x, z:blow.z }, until:time+30 });
        answered.set(foe,time+8);
        return true;
      }
      const flak = force([...intel.buildings,...intel.troops.map(({a}) => a)].filter(a => alive(a) && isAA(a.kind) && dist2(a,goal) < 40**2));
      const jets = can.filter(a => a.spec.group === 4 && a.landed && strength(a) > flak*1.5).slice(0,2);
      if (jets.length && e.sky.dares(jets,foe,goal)) {
        hands.order(jets,goal,mark);
        answered.set(foe,time+14);
        return true;
      }
      // At home there is nowhere else to go, and some flags are worth more than
      // the men.
      const vital = b.goal.type === 'hold' || b.goal.type === 'final', reach = (a: Actor) => rangeOf(foe,a)+a.radius;
      const group = idle.filter(a => !a.landed && dist2(a,blow) < 14**2 && dist2(a,goal) < (reach(a)+3)**2), first = group[0];
      if (!first || foe.spec.launcher || dist2(blow,home) < 40**2 || vital && b.relays.some(r => r.owner === 1 && dist2(r,blow) < SITE_RADIUS**2)) continue;
      answered.set(foe,time+6);
      if (!wits.mercy) { hands.order(group,goal,mark); return true; }
      const n = group.length, mid = { x:group.reduce((s,a) => s+a.x,0)/n, z:group.reduce((s,a) => s+a.z,0)/n }, away = heading(goal,mid), out = reach(first)+8;
      const spots = [0,.6,-.6,1.1,-1.1].map(turn => b.paths.of(first.kind).snap({ x:clamp(goal.x+Math.sin(away+turn)*out,3-X,X-3), z:clamp(goal.z+Math.cos(away+turn)*out,3-Z,Z-3) },first))
        .filter(p => dist2(p,goal) > (out-5)**2 && e.reaches(first,p));
      const spot = spots.sort((p,q) => intel.threat(p,24,15)-intel.threat(q,24,15) || dist2(p,mid)+dist2(p,home)*.2-dist2(q,mid)-dist2(q,home)*.2)[0];
      if (!spot) continue;
      hands.order(group,spot,null,true);
      for (const a of group) back.set(a,time+10);
      return true;
    }
    return false;
  }

  // Those it has sent into the dark run into far more than anybody knew of: it
  // calls them back before they are all lost.
  private recall() {
    const {b,e,back} = this;
    this.hunts = this.hunts.filter(h => b.time < h.until && (h.men = h.men.filter(a => alive(a) && !!a.order && !this.resting(a) && dist2(a.order,h.goal) < 12**2)).length > 0);
    for (const h of this.hunts) {
      const n = h.men.length, mid = { x:h.men.reduce((s,a) => s+a.x,0)/n, z:h.men.reduce((s,a) => s+a.z,0)/n };
      const beside = b.actors.filter(a => a.side === 1 && alive(a) && dist2(a,mid) < 24**2);
      if (e.intel.threat(mid,34,3) < force(beside)*1.7+60) continue;
      e.hands.order(h.men,h.home,null,true);
      for (const a of h.men) back.set(a,b.time+6);
      this.hunts = this.hunts.filter(o => o !== h);
      return true;
    }
    return false;
  }

  // Every hit from out of sight tells the player where the gun stands. Against
  // somebody who has the means to strike a place on the map, a good commander
  // drives it a few cells to the side after some of them and goes on from there.
  private scoot() {
    const {b,e,told,back} = this, {time} = b;
    if (e.wits.alarm > 4.5) return false;
    for (const a of told.keys()) if (!alive(a) || a.betrayed[0] < time-6 || seenBy(a,0)) told.delete(a);
    for (const a of b.actors) if (a.side === 1 && a.spec.brace && a.spec.speed && !a.spec.launcher && a.betrayed[0] >= time && !seenBy(a,0) && !told.has(a)) told.set(a,time);
    if (!told.size || !e.intel.strikes) return false;
    for (const [a,since] of told) {
      const goal = a.target;
      if (time-since < 9 || !alive(a) || a.guardPost || !goal || this.resting(a) || !canCommand(a)) continue;
      const turn = heading(goal,a), far = Math.sqrt(dist2(a,goal)), ground = b.paths.of(a.kind), side = a.id%2 ? 1 : -1;
      const spot = [side,-side].map(s => ground.snap({ x:clamp(goal.x+Math.sin(turn+s*24/far)*far,3-X,X-3), z:clamp(goal.z+Math.cos(turn+s*24/far)*far,3-Z,Z-3) },a))
        .find(p => dist2(p,a) > 15**2 && dist2(p,goal) < (rangeOf(a,goal)-1)**2 && dist2(p,goal) > (far*.8)**2 && e.reaches(a,p));
      told.set(a,time);
      if (!spot) continue;
      e.hands.order([a],spot,null,true);
      // Whoever takes part in an attack stays with it.
      if (!e.plots.some(p => p.columns.some(c => c.units.includes(a)))) back.set(a,time+6);
      return true;
    }
    return false;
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
    // The line has to hold without them, and a fleet that is about to bring
    // down a headquarters sees it through.
    const bound = new Set(e.plots.filter(p => p.tactic === 'broadside' && p.stage === 'fight').flatMap(p => p.columns[0].units));
    if (hurt.size >= Math.max(2,Math.floor(army.length*.22))) return false;
    // Nobody in a helicopter outruns a fighter. He does better to go on firing.
    const jets = e.lifts ? b.actors.filter(a => !a.side && a.spec.group === 4 && alive(a) && !a.landed && !a.returning && e.intel.noticed(a)) : [], caught = (u: Actor) => u.spec.group === 3 && jets.some(c => dist2(c,u) < 62**2) && dist2(u,this.refuge(u)) > 85**2;
    const a = army.filter(u => u.hp < u.spec.hp*wits.mercy && !caught(u) && u.spec.cost >= 130 && u.spec.group !== 4 && !hurt.has(u) && !bound.has(u) && !u.cast && !deployed(u) && canCommand(u) && b.time-u.lastHit < 3 && dist2(u,home) > 36**2)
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
