import { X, Z, arsenalOf, clamp, dist2, isAA, type Point } from './arsenal';
import { canCommand } from './aviation';
import { aloft, alive, canHit, type Actor, type Battle } from './battle';
import { middle, minor, type Enemy, type Plot } from './enemy';
import { force, strength } from './intel';
import { suits } from './worth';

// What the enemy commander knows about helicopters, over land. For its price a
// helicopter does no more than anybody on the ground, and a battery reaches
// four cells farther than its rockets do. But it is twice as quick as a tank,
// nothing is in its way, and tanks, guns, men with rockets and buildings hardly
// fire back at it. They are at their best next to men on the ground: over a
// flag, see `conquer` in enemy.ts, and behind a large attack once it has begun.
// Whoever is left over goes hunting, a few of them together, for what cannot
// hurt them, past the batteries and not over them. They take a battery only
// when there are enough of them, and leave before the fight is lost. The others
// wait under their own batteries: most of them used to die standing about, or
// on their way to where the army gathers, one by one and to a single fighter.

const mix = (a: number, b: number, t: number) => a+(b-a)*t;
// What a helicopter is worth in such a fight by the same measure, see `bite`.
const WORTH = .35;
// What keeps a base going is worth more than what it has cost.
const DEAR: Partial<Record<string, number>> = { power:1.2, airfield:1, special:.8, factory:.7, super:.7, bunker:.7, hq:.4, yard:.5, barracks:.5, shipyard:.4 };
// How far from its edge somebody's range is a place to keep out of.
const MARGIN = 5;

// `drift` is how far he may have gone since somebody has seen him.
type Foe = { a: Actor; at: Point; ago: number; reach: number; bite: number; drift: number };
// A few on their way to something, in the middle of it, or on their way back.
// `way` is what is left of the way round the batteries, `stay` how long they
// look around once there is nothing left to do, which is since `idle`. `bold` how
// much more than usual they put up with, and `by` the attack on the ground they
// belong to.
type Trip = { units: Actor[]; size: number; on: Actor | null; way: Point[]; stay: number; idle: number; bold: number; home: boolean; until: number; by: Plot | null };

// How well somebody fires at helicopters, and from how far away.
const skill = new Map<string, readonly [number, number]>();
function against(a: Actor) {
  let known = skill.get(a.kind);
  if (!known) {
    const reach = Math.max(0,...arsenalOf(a.spec).filter(w => w.gun && w.hits[3]).map(w => w.range));
    skill.set(a.kind,known = a.kind === 'super' || !reach ? [0,0] : [suits(a.kind)[3]/100,reach]);
  }
  return known;
}

// The part of an attack that goes on foot or on wheels.
function walkers(p: Plot) {
  for (const {units,way,goal} of p.columns) { const men = units.filter(a => !a.spec.air); if (men.length) return { men, way, goal }; }
  return null;
}

export class Rotors {
  private readonly b: Battle;
  private trips: Trip[] = [];
  private nextTrip = 0;
  private nextLook = 0;
  // Since when somebody has been waiting for the others to come.
  private since = 0;
  constructor(private e: Enemy) { this.b = e.b; }

  // Everybody of the player's it knows of, once in a round.
  private sheet = { tick:-1, list:[] as Foe[] };
  private get foes() {
    const {b,e:{intel},sheet} = this;
    if (sheet.tick === b.tick) return sheet.list;
    const list: Foe[] = [], add = (a: Actor, at: Point, ago: number) => {
      if (!alive(a)) return;
      const [fit,reach] = against(a);
      // Whoever drives about may be somewhere else by now, and a battery
      // reaches farther than a helicopter sees.
      list.push({ a, at, ago, reach, drift:a.spec.size || !isAA(a.kind) ? 0 : Math.min(50,ago*1.8), bite:a.spec.group === 4 ? 0 : strength(a)*fit*(a.spec.size || ago < 20 ? 1 : .6) });
    };
    for (const {a,at} of intel.troops) add(a,at,b.time-at.time);
    for (const a of intel.buildings) add(a,a,0);
    // The keepers of a flag have been there from the start.
    for (const r of b.relays) if (r.owner !== 1) for (const a of r.guards) add(a,a,0);
    this.sheet = { tick:b.tick, list };
    return list;
  }
  // What would fire at a helicopter over a place. Those who are there already
  // have no need to guess who has come closer.
  private bite(p: Point, margin = MARGIN, guess = 1) {
    let n = 0;
    for (const f of this.foes) if (f.bite && dist2(f.at,p) < (f.reach+margin+f.drift*guess)**2) n += f.bite;
    return n;
  }
  // The same for the worst place on the way there. What waits at the end of it
  // is counted for itself.
  private along(from: Point, to: Point, end: Point) {
    const d = Math.sqrt(dist2(from,to)), n = Math.ceil(d/14);
    let worst = 0;
    for (let i = 1; i <= n; i++) {
      const p = { x:from.x+(to.x-from.x)*i/n, z:from.z+(to.z-from.z)*i/n };
      if (dist2(p,end) > 34**2) worst = Math.max(worst,this.bite(p,2));
    }
    return worst;
  }
  // Straight there, or round one side of what is in between.
  private round(from: Point, to: Point, most: number): Point[] | null {
    if (this.along(from,to,to) <= most) return [];
    const d = Math.sqrt(dist2(from,to)) || 1, dx = (to.x-from.x)/d, dz = (to.z-from.z)/d;
    let best: Point[] | null = null, least = Infinity;
    for (const part of [.5,.75]) for (const off of [45,-45,85,-85]) {
      const p = { x:clamp(from.x+dx*d*part-dz*off,6-X,X-6), z:clamp(from.z+dz*d*part+dx*off,6-Z,Z-6) };
      const long = Math.sqrt(dist2(from,p))+Math.sqrt(dist2(p,to));
      if (long < least && long < d*1.9+40 && Math.max(this.along(from,p,to),this.along(p,to,to)) <= most) { best = [p]; least = long; }
    }
    return best;
  }

  private get flock() { return this.b.actors.filter(a => a.side === 1 && a.spec.group === 3 && !a.guardPost && !a.errand && alive(a)); }
  private power(units: readonly Actor[]) { return force(units)*WORTH; }
  // Fighters in the sky, or about to be. Its own keep them busy. All that
  // matters is whether the place is close to the player's base.
  private air = { tick:-1, out:0, deep:0 };
  private hunters(p: Point) {
    const {b,e} = this, [target,home] = b.field.homes;
    if (this.air.tick !== b.tick) {
      const own = force(b.actors.filter(a => a.side === 1 && a.spec.group === 4 && alive(a) && !a.landed && !a.returning))*.7, left = (q: Point) => Math.max(0,e.sky.chase(q)*.77-own);
      // Where everything is about the sky he is believed to have some, but not
      // for ever if nobody has seen any.
      this.air = { tick:b.tick, out:left(home), deep:left(target)*(e.sky.hunted ? 1 : clamp(1-(b.time-240)/240,.1,1)) };
    }
    return dist2(p,target) < 80**2 ? this.air.deep : this.air.out;
  }

  // How much these dare to take on. Somebody who does not know better
  // overrates them.
  private nerve(units: readonly Actor[]) { return this.power(units)*mix(1.25,.7,this.e.wits.part)*this.daring(units.length); }
  // An army that never goes anywhere is worth nothing. The longer a crowd of
  // them has been waiting for a good moment, the less it takes. Where the
  // player has come to shoot them down, that is doing him a favour, and only a
  // good commander knows it: somebody new would wait for them for ever.
  private struck = 0;
  private get zeal() { const g = this.b.goal; return g.type === 'toll' && g.prey === 'air' ? clamp(1.3-this.e.wits.part*1.6,0,1) : 1; }
  private daring(n: number) { return n > 4 ? 1+clamp((this.b.time-this.struck-45)/75,0,2)*this.zeal : 1; }
  // Whether it makes sense to send them there at all.
  dares(units: readonly Actor[], p: Point) { return this.peril(p) < this.nerve(units); }
  // Everything that would fire at them over a place. Nobody leaves his base
  // without batteries, whether a scout has found them or not, unless somebody
  // has just had a look.
  private peril(p: Point, bite = this.bite(p)) {
    const {b} = this, deep = dist2(p,b.field.homes[0]) < 85**2;
    return (deep ? Math.max(bite,(160+Math.min(500,b.time*.8))*this.e.wits.part*(this.e.intel.watched(b.field.homes[0],50,90) ? .4 : 1)) : bite)+this.hunters(p);
  }

  // Something they can get at without paying more for it than it is worth.
  private prey(units: readonly Actor[], near: Point | null, far: number): { on: Actor; way: Point[] } | null {
    const {b,foes} = this, from = middle(units), range = Math.min(...units.map(a => a.spec.range)), nerve = this.nerve(units)*(near ? 1.8 : 1), home = b.field.homes[1];
    const list: [Foe, number][] = [];
    for (const f of foes) {
      const {a,at,ago} = f, {spec} = a;
      if (spec.air && aloft(a) || a.side && !near || !units.some(u => canHit(u,a))) continue;
      const gap = Math.sqrt(dist2(from,at));
      if (gap > far || near && dist2(at,near) > 62**2) continue;
      // By the time they are there whoever drives about is gone.
      if (spec.speed ? ago > (gap < 60 ? 5 : b.time-a.movedAt > 8 ? 25 : 2.5) || gap > 130 && b.time-a.movedAt < 8 && dist2(at,home) > 120**2 : !DEAR[a.kind] && !isAA(a.kind) && !spec.gun) continue;
      // They fire from as far away as they can.
      const d = gap || 1, step = Math.min(1,range*.85/d), stand = { x:at.x+(from.x-at.x)*step, z:at.z+(from.z-at.z)*step };
      const danger = this.peril(stand);
      if (danger > nerve) continue;
      let worth = spec.cost*(spec.speed ? 1 : DEAR[a.kind] ?? .7)*(1.4-.65*a.hp/spec.hp)*(f.bite ? 1 : 1.35);
      // Once those are gone all the others have nothing left against them.
      if (isAA(a.kind)) worth *= 1.5;
      if (spec.brace || spec.launcher) worth *= 1.5;
      // Whoever stands at its own gates comes first.
      if (spec.speed && dist2(at,home) < 75**2) worth *= 1.5;
      worth -= danger*.55+(near ? gap*1.2 : Math.min(gap,200)*.7);
      if (worth > 0) list.push([f,worth]);
    }
    list.sort((p,q) => q[1]-p[1]);
    for (const [{a,at}] of list.slice(0,5)) { const way = this.round(from,at,nerve*.35); if (way) return { on:a, way }; }
    return null;
  }

  // Enough of them go to where he lives, whether anybody has been there or not:
  // everybody knows where that is, and somebody who never comes out would have
  // nothing to fear from them otherwise. What they find there comes next.
  private call(units: readonly Actor[]): { on: null; way: Point[] } | null {
    const [target] = this.b.field.homes, from = middle(units), d = Math.sqrt(dist2(from,target)) || 1, nerve = this.nerve(units);
    const at = { x:target.x+(from.x-target.x)*52/d, z:target.z+(from.z-target.z)*52/d };
    if (this.peril(at) > nerve) return null;
    const way = this.round(from,at,nerve*.35);
    return way && { on:null, way:[...way,at] };
  }

  // With nothing to go for they have a look at the flags, where sooner or later
  // somebody comes by. They see more from up there than anybody on the ground.
  private patrol(units: readonly Actor[]): { on: null; way: Point[] } | null {
    const {b} = this, [target,home] = b.field.homes, from = middle(units), nerve = this.nerve(units)*.7;
    if (units.length < 3 || this.rounds++ < 2) return null;
    this.rounds = 0;
    // Where his flag flies and nobody has looked for a while his army may be.
    const flags = b.relays.filter(r => (r.owner === 1 || this.e.intel.watched(r,30,20)) && dist2(r,target) > 95**2 && dist2(r,home) > 50**2 && this.peril(r) < nerve);
    const cost = new Map(flags.map(r => [r,Math.sqrt(dist2(r,from))-(r.owner === 0 ? 70 : r.contested ? 90 : 0)+((this.beats*5+b.relays.indexOf(r)*7)%11)*8]));
    for (const r of flags.sort((p,q) => cost.get(p)!-cost.get(q)!)) { const way = this.round(from,r,nerve*.5); if (way) { this.beats++; return { on:null, way:[...way,{ x:r.x, z:r.z }] }; } }
    return null;
  }
  private rounds = 0;
  private beats = 0;

  private go(trip: Trip) {
    const {hands} = this.e, {units,on,way} = trip;
    if (way.length) hands.order(units,way[0],null,true); else if (on) hands.order(units,on,on);
  }
  private bring(trip: Trip) {
    trip.home = true;
    trip.on = null;
    trip.way = [];
    trip.until = this.b.time+60;
    this.e.hands.order(trip.units,this.roost,null,true);
  }
  // Where they wait. Behind the flag of its own that lies the farthest forward,
  // as long as nobody hunts them there: that is where somebody will need them
  // next. Otherwise at the runway, or next to the headquarters.
  private post: Point | null = null;
  private nextPost = 0;
  private settle(units: readonly Actor[]) {
    const {b} = this, [target,home] = b.field.homes;
    if (b.time < this.nextPost) return;
    this.nextPost = b.time+6;
    this.cover = this.shelter();
    const nerve = this.nerve(units)*.6, flag = units.length < 2 || this.e.sky.risky ? undefined : b.relays.filter(r => r.owner === 1 && dist2(r,target) > 95**2 && this.peril(r) < nerve).sort((p,q) => dist2(p,target)-dist2(q,target))[0];
    const d = flag ? Math.sqrt(dist2(flag,home)) || 1 : 1;
    this.post = flag ? { x:flag.x+(home.x-flag.x)*14/d, z:flag.z+(home.z-flag.z)*14/d } : null;
  }
  // A fighter needs a few seconds for somebody who just stands there. Once the
  // player has shown one they wait where most of the batteries are.
  private cover: Point | null = null;
  private shelter(): Point | null {
    const {b,e} = this, home = b.field.homes[1];
    if (!e.sky.hunted) return null;
    const guns = b.actors.filter(a => a.side === 1 && isAA(a.kind) && alive(a) && !a.build && !a.dark && dist2(a,home) < 70**2);
    let best: Actor | null = null, most = 0;
    for (const g of guns) { const n = force(guns.filter(a => dist2(a,g) < 26**2))*(g.spec.size ? 1.2 : 1); if (n > most) { best = g; most = n; } }
    if (!best) return null;
    // They do not move for a little more of it: batteries on wheels come and go.
    const {cover} = this;
    if (cover && force(guns.filter(a => dist2(a,cover) < 30**2)) > most*.7) return cover;
    const d = Math.sqrt(dist2(best,home)) || 1;
    return { x:best.x+(home.x-best.x)*7/d, z:best.z+(home.z-best.z)*7/d };
  }
  private get roost(): Point {
    if (this.post) return this.post;
    if (this.cover) return this.cover;
    const {b} = this, home = b.field.homes[1], field = b.actors.find(a => a.side === 1 && a.kind === 'airfield' && alive(a) && !a.build);
    return field ? { x:field.x+5*b.field.facing(1), z:field.z } : { x:home.x+9*b.field.facing(1), z:home.z };
  }

  // Those on a trip, whom nobody else may send anywhere.
  out(able: readonly Actor[]) {
    this.trips = this.trips.filter(t => (t.units = t.units.filter(a => alive(a) && able.includes(a))).length > 0);
    return this.trips.flatMap(t => t.units);
  }
  // Everybody of them has something to do here. `able` are those nobody else
  // has sent anywhere. Returns all who are taken care of.
  lead(able: readonly Actor[]) {
    const {b,e} = this, {wits,brain} = e, idle = able.filter(a => a.spec.group === 3), home = b.field.homes[1];
    this.settle(idle);
    // Whoever is left somewhere by himself comes back.
    const lost = idle.filter(a => !a.target && !a.order), weak = lost.filter(a => a.hp <= a.spec.hp*.55 && dist2(a,home) > 70**2), strays = lost.filter(a => a.hp > a.spec.hp*.55 && dist2(a,this.roost) > (this.cover && !this.post ? 16 : 40)**2);
    if (weak.length) e.hands.order(weak,home,null,true);
    if (strays.length) e.hands.order(strays,this.roost,null,true);
    const ready = idle.filter(a => !a.target && a.hp > a.spec.hp*.55 && (!a.order || e.spare(a)));
    if (!ready.length) { this.since = b.time; return idle; }
    // An attack on the ground comes first. They set out in time to be there
    // when it has begun.
    for (const p of e.plots) {
      const c = walkers(p), seize = p.tactic === 'seize';
      if (minor(p) && !seize || p.stage === 'muster' || !c || ready.length < (seize ? 1 : 2) || this.trips.some(t => t.by === p)) continue;
      const at = middle(c.men), edge = c.way[c.way.length-1] ?? c.goal, walk = p.stage === 'fight' ? 0 : Math.sqrt(dist2(at,edge))/Math.min(...c.men.map(a => a.spec.speed));
      if (walk > Math.sqrt(dist2(middle(ready),edge))/ready[0].spec.speed-3) { if (seize) continue; return idle; }
      // A flag does not take all of them.
      const units = seize ? ready.slice(0,4) : ready;
      if (this.peril(seize ? c.goal : at) > this.nerve(units)*(seize ? 1 : 1.8)) continue;
      this.launch({ units, size:units.length, on:null, way:[], stay:3, idle:0, bold:1, home:false, until:b.time+110, by:p });
      return idle;
    }
    if (b.time < this.nextTrip) return idle;
    // A pair will do for what cannot hurt them. Otherwise the more of them the
    // better, though not for ever.
    const least = wits.part > .3 ? 3 : 2, patient = b.time-this.since < 30;
    if (ready.length < (patient ? least : 2) && !ready.some(a => a.spec.range > 40)) { this.nextTrip = b.time+1.5; return idle; }
    const crowd = ready.length > 4 && this.zeal > .2, near = this.prey(ready,null,crowd ? 1e3 : mix(190,330,wits.part)), deep = !near && crowd ? this.call(ready) : null, mark = near ?? deep ?? this.patrol(ready);
    if (!mark) { this.nextTrip = b.time+3; return idle; }
    this.launch({ units:ready, size:ready.length, ...mark, stay:mark.on ? 3 : 12, idle:0, bold:this.daring(ready.length), home:false, until:b.time+70+Math.sqrt(dist2(mark.on ?? mark.way[mark.way.length-1],ready[0]))/ready[0].spec.speed, by:null });
    this.since = b.time;
    if (crowd && (mark.on || deep)) this.struck = b.time;
    // A poor commander takes his time before he thinks of them again.
    this.nextTrip = b.time+mix(34,8,Math.sqrt(wits.part))*(brain.ploys.includes('raid') ? .7 : 1);
    const jets = able.filter(a => a.spec.group === 4 && canCommand(a));
    if (jets.length && mark.on && wits.part > .25) e.sky.escort(jets,mark.on);
    return idle;
  }
  private launch(trip: Trip) {
    this.trips.push(trip);
    if (trip.by) this.follow(trip); else this.go(trip);
  }
  // Behind the army, until there is something for them to do in front of it.
  private follow(trip: Trip) {
    const {e,b} = this, {units,by} = trip, c = walkers(by!);
    if (!c) return false;
    const at = middle(c.men), home = b.field.homes[1], d = Math.sqrt(dist2(at,home)) || 1, back = Math.min(.5,20/d), spot = { x:at.x+(home.x-at.x)*back, z:at.z+(home.z-at.z)*back };
    const late = units.filter(a => dist2(a,spot) > 15**2 && !(a.order && dist2(a.order,spot) < 12**2));
    if (!late.length) return false;
    e.hands.order(late,spot,null,true);
    return true;
  }

  // Looks after those who are out there, one thing at a time. Says whether it
  // has done something.
  beat() {
    const {b,e} = this, {hands,wits} = e;
    if (b.time < this.nextLook || !hands.free || !this.trips.length) return false;
    this.nextLook = b.time+wits.care*.4;
    for (const trip of this.trips) {
      trip.units = trip.units.filter(a => alive(a) && canCommand(a) && !e.drill.hurt.has(a));
      const {units} = trip;
      if (!units.length) continue;
      const at = middle(units), home = b.field.homes[1];
      if (trip.home) {
        if (dist2(at,this.roost) < 30**2 || dist2(at,home) < 45**2 || b.time > trip.until) { trip.units = []; continue; }
        if (!units.some(a => !a.order && !a.target)) continue;
        hands.order(units,this.roost,null,true);
        return true;
      }
      // Too much for them. A good commander sees it sooner, and those who are
      // out by themselves turn round at the edge of it: nobody needs them there.
      const alone = !trip.by && !(trip.on && isAA(trip.on.kind)), bite = this.bite(at,alone ? 4 : 0,0), own = this.power(units);
      if (bite > own*mix(2.2,alone ? .8 : 1.3,Math.sqrt(wits.part))*trip.bold || b.time > trip.until || trip.size > 2 && units.length < trip.size*.45) { this.bring(trip); return true; }
      if (trip.way.length) {
        if (dist2(at,trip.way[0]) < 12**2 || units.every(a => !a.order)) { trip.way.shift(); this.go(trip); return true; }
        continue;
      }
      // They go to where it was last seen, and only then give up on it.
      const {on} = trip, last = on && alive(on) && (on.spec.size ? on : e.intel.lately(on,40)), busy = !!on && !!last && (!!on.spec.size || dist2(at,last) > 38**2 || !!e.intel.lately(on,4));
      if (busy) {
        // All of them at the same one.
        const loose = units.filter(a => a.order?.focus !== on && a.target !== on && canHit(a,on!) && !(a.order && dist2(a.order,last as Point) < 10**2));
        if (!loose.length) continue;
        hands.order(loose,last as Point,on);
        return true;
      }
      const c = trip.by && e.plots.includes(trip.by) ? walkers(trip.by) : null, next = this.prey(units,c ? middle(c.men) : null,c ? 90 : 75);
      if (next) { trip.on = next.on; trip.way = next.way; trip.idle = 0; this.go(trip); return true; }
      trip.on = null;
      if (c) { if (this.follow(trip)) return true; continue; }
      if (units.some(a => a.target)) continue;
      trip.idle ||= b.time;
      if (b.time-trip.idle < trip.stay) continue;
      this.bring(trip);
      return true;
    }
    return false;
  }

  get size() { return this.flock.length; }
}
