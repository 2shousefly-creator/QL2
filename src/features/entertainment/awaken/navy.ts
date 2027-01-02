import { CELL, CHARGES, X, Z, arsenalOf, artillery, clamp, dist2, heading, isAA, isShip, type Point, type Unit } from './arsenal';
import { alive, canHit, lifeOf, strikes, type Actor, type Battle } from './battle';
import { reachOf } from './combat';
import { middle, type Enemy, type Plot } from './enemy';
import { force, strength } from './intel';
import { dice } from './wits';
import { output } from './worth';

// What the enemy commander knows about fighting at sea. Ships see and shoot far
// and have nowhere to hide, so a fleet that meets a stronger one is lost. He
// keeps his together, looks at what the player has before he sails, sends his
// fighters at whatever shows itself, and closes the water in front of his
// harbour with mines.

// How what the Resistance fields at sea does against what the League does, for
// the same money, from nothing to one. Measured in the open.
const DUEL: Partial<Record<Unit, Partial<Record<Unit, number>>>> = {
  cb90: { lcs:.4, burke:.12, zumwalt:.33, apache:.6, f35:0, ac130:.48 }, gepard: { lcs:.92, burke:.61, zumwalt:.82, apache:.74, f35:.04, ac130:.79 }, kilo: { lcs:.35, burke:.35, zumwalt:.3, apache:.5, f35:.5, ac130:.5 },
  mi171: { lcs:.73, burke:.38, zumwalt:.75, apache:.4, f35:.67, ac130:.5 }, su30: { lcs:1, burke:.52, zumwalt:1, apache:.3, f35:.42, ac130:.1 }, vuc2: { lcs:.45, burke:.51, zumwalt:.6, apache:0, f35:.3, ac130:.5 },
};
const duel = (kind: Unit, foe: Unit) => DUEL[kind]?.[foe] ?? (DUEL[foe]?.[kind] === undefined ? .5 : 1-DUEL[foe]![kind]!);
const mix = (a: number, b: number, t: number) => a+(b-a)*t;
// Something on land that a fleet can destroy from the water at `at`, and how
// many seconds that takes.
type Shot = { on: Actor; at: Point; kill: number };
// How long two fleets of the same strength need to sink each other, and how
// long it takes to get from where the fight begins to where the guns reach.
const EVEN = 26, DASH = 5;

export class Navy {
  private readonly b: Battle;
  private nextStrike = 0;
  private nextMine = 0;
  private nextSail = 0;
  // When it stops waiting for more ships and takes what there is to take.
  private calm = Infinity;
  constructor(private e: Enemy) { this.b = e.b; }

  // How a kind of unit would do against all that the scouts have seen lately.
  match(kind: Unit) {
    let all = 0, sum = 0;
    for (const {a} of this.e.intel.troops) if (a.spec.air || isShip(a.kind)) { const n = strength(a); all += n; sum += n*duel(kind,a.kind as Unit); }
    return all < 300 ? .5 : sum/all;
  }
  // What a group is worth against them.
  power(units: readonly Actor[]) {
    const fits = new Map<string, number>();
    return units.reduce((n,a) => {
      let fit = fits.get(a.kind);
      if (fit === undefined) fits.set(a.kind,fit = .45+1.1*this.match(a.kind as Unit));
      return n+strength(a)*fit;
    },0);
  }

  // What is waiting for a fleet on the other side. Whatever has been seen of the
  // player's ships and aircraft comes home in time, and his guns on the shore
  // are there anyway. As long as nobody has had a look he has about as much as
  // somebody with the same means.
  need(quiet: number) {
    const {b,e} = this, {intel,wits} = e, port = b.field.moorings[0] ?? b.field.homes[0], own = force(b.actors.filter(a => a.side === 1 && a.spec.speed && !a.guardPost && alive(a) && (a.spec.air || isShip(a.kind))));
    const known = intel.sum(a => !!a.spec.speed && (a.spec.air || isShip(a.kind))), guns = intel.sum(a => !a.spec.speed && dist2(a,port) < 52**2);
    const sure = intel.watched(port,46,45), least = Math.max(700+b.time*2,own*.9)*(1-quiet*.25);
    // Whoever needs only a few seconds there does not have to sink everybody.
    const ships = b.actors.filter(a => a.side === 1 && isShip(a.kind) && alive(a)), shot = this.shot(ships,1e6), haste = shot && shot.on === b.hqs[0] ? clamp((shot.kill*1.2+DASH*1.5)/EVEN,.5,1) : 1;
    return haste*((sure ? Math.max(known*1.1,least*.6) : Math.max(known*1.1,least))*mix(.75,1.12,Math.min(1,wits.skill))+guns*.6)*(1-e.duty.urge*.3)*e.brain.bold;
  }

  // On the way over there it sees more of them than it has reckoned with. There
  // is no cover out at sea, and whoever turns round only once he is under fire
  // is shot in the back, so a fleet does it before that or not at all.
  outdone(units: readonly Actor[], able: readonly Actor[]) {
    const {b,e} = this, {intel,wits} = e, ships = units.filter(a => isShip(a.kind));
    if (wits.part < .15 || !ships.length || ships.some(a => a.target || b.time-a.lastHit < 4)) return false;
    const own = this.power(units)+Math.min(this.power(ships)*.6,this.power(able.filter(a => a.spec.group === 4)));
    return intel.sum(a => !!a.spec.speed && (a.spec.air || isShip(a.kind)))*mix(.75,1.12,Math.min(1,wits.skill)) > own*1.5*e.brain.bold;
  }

  // From the water nearest to it a few frigates take a headquarters apart in
  // seconds, whatever its army is doing meanwhile. Buildings do not move, so
  // that place is looked up only once.
  private readonly beaches = new Map<number, { at: Point; gap: number }>();
  private beach(u: Actor, ship: Actor) {
    let spot = this.beaches.get(u.id);
    if (!spot) {
      const at = this.b.paths.of(ship.kind).snap(u,ship);
      this.beaches.set(u.id,spot = { at, gap:Math.sqrt(dist2(at,u))-u.radius });
    }
    return spot;
  }
  shot(ships: readonly Actor[], own: number): Shot | null {
    const {b,e} = this, {intel,wits} = e, hq = b.hqs[0], [lead] = ships;
    if (!lead) return null;
    let best: Shot | null = null, top = 0;
    for (const on of new Set([...(hq && alive(hq) ? [hq] : []),...intel.buildings])) {
      if (!alive(on) || on.guardPost) continue;
      const {at,gap} = this.beach(on,lead), hit = this.blast(ships,on,gap);
      if (!hit) continue;
      const kill = lifeOf(on)/hit, foe = on === hq ? this.guards(at) : intel.threat(at,46);
      // A beginner fires at whatever is close to the shore.
      const worth = on === hq ? wits.part > .3 && kill < 17 && this.holds(own,foe,kill) ? 1e5 : 0 : on.spec.cost*(on.kind === 'power' ? 1.6 : on.spec.gun ? .7 : 1)/(kill+12)*(this.holds(own,foe,kill) ? 1 : .2)-Math.sqrt(dist2(at,lead))*.02;
      if (worth > top) { top = worth; best = { on, at, kill }; }
    }
    return best;
  }
  // What they do to it in a second from there, with the weapons that reach it.
  private blast(ships: readonly Actor[], on: Actor, gap: number) {
    let all = 0;
    for (const a of ships) for (const w of arsenalOf(a.spec)) if (strikes(w,on) && reachOf(a,w,on) > gap+1) all += output(w,5)*(100+55*(1-w.pierce))/(100+on.spec.armor*(1-w.pierce));
    return all;
  }
  // Whether it lives long enough to have it done.
  private holds(own: number, foe: number, kill: number) { return foe < 80 || EVEN*own/foe > kill*1.1+DASH; }

  // What there is to fire back at it from around there. Nobody knows what
  // stands in a base that nobody has looked at, except that it is not empty.
  // Whoever has been seen far away from it a moment ago is not there, though.
  private guards(at: Point) {
    const {b,e} = this, {intel,wits} = e, away = force(intel.troops.filter(t => b.time-t.at.time < 15 && dist2(t.at,at) > 85**2).map(t => t.a));
    return Math.max(intel.threat(at,50)*1.1,(intel.watched(at,46,50) ? .7 : 1)*Math.max(800,1200+b.time-away*.8))*mix(.8,1.2,Math.min(1,wits.skill))*e.brain.bold;
  }

  // Where the two bases are on the same land the fleet goes its own way. It
  // gathers in front of its harbour, sails until it is just out of sight, and
  // then makes straight for the place from which it reaches what it is after.
  // Two or three ships would only be shot one after the other, so it stays at
  // home, where its guns are of use as well, until it can be over in seconds.
  sortie(free: readonly Actor[]) {
    const {b,e} = this, port = b.field.moorings[1], hq = b.hqs[0];
    if (!port || b.time < this.nextSail || e.plots.some(p => p.tactic === 'broadside')) return;
    // Even those that are busy defending the harbour, if it is to end the match.
    const fit = free.filter(a => isShip(a.kind) && e.spare(a) && !a.cast && !a.digs.length);
    if (fit.length < 2) return;
    this.nextSail = b.time+4;
    const last = this.shot(fit,this.power(fit)), ships = last?.on === hq ? fit : fit.filter(a => !a.target), own = this.power(ships), shot = ships === fit ? last : this.shot(ships,own);
    if (!shot || ships.length < 2) return;
    if (shot.on !== hq) {
      const saves = !!hq && e.wits.part > .3 && ships.some(a => this.blast([a],hq,this.beach(hq,a).gap) > 0);
      if (!saves) this.calm = Math.min(this.calm,b.time);
      else if (this.calm > b.time+300) this.calm = b.time+240;
      if (b.time < this.calm || own < this.guards(shot.at)) return;
    }
    this.calm = Infinity;
    const way = b.paths.of(ships[0].kind).path(middle(ships),shot.at), goal = shot.at;
    // The last bend before it comes into view.
    let back = 62, near = goal, stop: Point = port;
    for (let i = way.length-1; i >= 0; i--) {
      const p = i ? way[i-1] : middle(ships), d = Math.sqrt(dist2(p,near));
      if (d >= back) { stop = { x:near.x+(p.x-near.x)*back/d, z:near.z+(p.z-near.z)*back/d }; break; }
      back -= d; near = p;
    }
    const plot: Plot = { tactic:'broadside', stage:'muster', until:b.time+18, size:ships.length, rally:[{ ...port }], columns:[{ units:ships, way:[stop], goal }], on:shot.on };
    e.launch(plot);
    e.hands.order(ships,port);
  }
  // The same trick works the other way round. As long as it knows of ships over
  // there a few of its men who can sink one stay at the water below the
  // headquarters, and when they come everybody who can be there in time does.
  // Takes troops out of attacks that have not begun yet. Returns whoever nobody
  // else may call away.
  private guard = new Set<Actor>();
  shore(all: readonly Actor[], busy: ReadonlySet<Actor>): Iterable<Actor> {
    const {b,e} = this, {intel,hands,wits} = e, hq = b.hqs[1], ships = this.fleet;
    for (const a of this.guard) if (!all.includes(a)) this.guard.delete(a);
    if (!hq || !b.field.moorings[0] || wits.part < .1 || b.time < 150) { this.guard.clear(); return []; }
    const {at,gap} = this.haven ??= this.reached(hq);
    if (gap > 40) return [];
    const out = this.picket(all,busy,at);
    if (!ships.length) { this.guard.clear(); return out ? [out] : []; }
    const near = ships.filter(s => b.time-s.at.time < 25 && dist2(s.at,at) < 190**2), coming = force(near.map(s => s.a));
    const post = this.quay ??= b.paths.of('b41').snap(at,hq), alarm = coming > 250, eta = alarm ? Math.min(...near.map(({a,at:p}) => Math.sqrt(dist2(p,at))/a.spec.speed-(b.time-p.time))) : 0;
    const need = alarm ? coming*.8 : Math.min(force(ships.map(s => s.a))*.4,force(all)*.18), time = (a: Actor) => Math.sqrt(dist2(a,post))/a.spec.speed, sinks = (a: Actor) => a.kind === 'b41' || a.kind === 'javelin' || artillery(a.kind) ? 0 : 12;
    if (alarm) for (const p of e.plots) if (p.stage !== 'fight' && p.tactic !== 'broadside') for (const c of p.columns) c.units = c.units.filter(a => !this.guard.has(a));
    let sum = 0;
    for (const a of this.guard) if (sum < need*1.4) sum += strength(a); else this.guard.delete(a);
    if (sum < need) {
      const pinned = new Set(e.plots.filter(p => p.stage === 'fight' || p.tactic === 'broadside').flatMap(p => p.columns.flatMap(c => c.units)));
      const able = all.filter(a => !this.guard.has(a) && a.spec.gun && a.spec.group !== 4 && !isShip(a.kind) && !isAA(a.kind) && !a.cast && !a.digs.length && canHit(a,ships[0].a) && e.reaches(a,post) && (alarm ? !pinned.has(a) && !(a.target && dist2(a,post) > 60**2) && time(a) < Math.max(8,eta)+14 : !busy.has(a) && !a.target && e.spare(a) && a.spec.range > 7*CELL && a.spec.cost < 200));
      for (const a of able.sort((p,q) => time(p)+sinks(p)-time(q)-sinks(q))) {
        if (sum >= need) break;
        this.guard.add(a);
        sum += strength(a);
        if (alarm) for (const p of e.plots) for (const c of p.columns) c.units = c.units.filter(u => u !== a);
      }
    }
    const close = near.filter(s => b.time-s.at.time < 3).sort((p,q) => dist2(p.at,post)-dist2(q.at,post))[0], there = (a: Actor) => dist2(a,post) < 15**2;
    const late = [...this.guard].filter(a => !there(a) && !a.target && !(a.order && dist2(a.order.center ?? a.order,post) < 12**2)), idle = close && dist2(close.at,post) < 48**2 ? [...this.guard].filter(a => there(a) && !a.target && !a.order) : [];
    if (late.length) hands.order(late,post,null,alarm);
    if (idle.length) hands.order(idle,close.at,close.a);
    return out ? [...this.guard,out] : this.guard;
  }
  private quay?: Point;
  // The water from which the player's ships reach its own headquarters.
  private haven?: { at: Point; gap: number };
  private reached(hq: Actor) {
    const ground = this.b.paths.of('burke'), at = ground.snap(hq,ground.snap(this.b.field.moorings[0]));
    return { at, gap:Math.sqrt(dist2(at,hq))-hq.radius };
  }
  // One man on the shore well in front of that, where a fleet has to pass. What
  // he sees is a minute's warning.
  private scout: Actor | null = null;
  private spot?: Point;
  private picket(all: readonly Actor[], busy: ReadonlySet<Actor>, at: Point): Actor | null {
    const {b,e} = this, land = b.paths.of('rifleman');
    if (!this.spot) {
      const sea = b.paths.of('burke'), way = [...sea.path(sea.snap(b.field.moorings[0]),at)].reverse();
      let left = 105, last = at, p = at;
      for (const q of way) { const d = Math.sqrt(dist2(q,last)); if (d >= left) { p = { x:last.x+(q.x-last.x)*left/d, z:last.z+(q.z-last.z)*left/d }; break; } left -= d; p = last = q; }
      this.spot = land.snap(p,b.field.homes[1]);
    }
    const {spot} = this;
    if (this.scout && !all.includes(this.scout)) this.scout = null;
    if (!this.scout) this.scout = all.filter(a => !busy.has(a) && !this.guard.has(a) && !a.target && !a.cast && !a.digs.length && e.spare(a) && !a.spec.air && !isShip(a.kind) && a.spec.cost < 130 && e.reaches(a,spot)).sort((p,q) => p.spec.cost-q.spec.cost || dist2(p,spot)-dist2(q,spot))[0] ?? null;
    const a = this.scout;
    if (a && dist2(a,spot) > 9**2 && !a.target && !(a.order && dist2(a.order.center ?? a.order,spot) < 9**2)) e.hands.order([a],spot);
    return a;
  }
  // The player's ships it has seen.
  get fleet() { return this.e.intel.troops.filter(({a}) => isShip(a.kind)); }
  // In the middle of an attack by everybody. As soon as they would live long
  // enough to bring down the headquarters they leave the rest alone.
  engage(ships: readonly Actor[]) {
    const {b,e} = this, hq = b.hqs[0], [first] = ships;
    if (!hq || !first) return;
    const shot = this.shot(ships,this.power(ships));
    if (shot?.on !== hq) return;
    const there = new Set(this.ready(ships,hq)), late = ships.filter(a => !there.has(a) && a.order && !a.order.focus && dist2(a.order,shot.at) > 30**2);
    if (there.size) e.hands.order([...there],shot.at,hq,true);
    if (late.length) e.hands.order(late,shot.at,null,true);
  }
  // Seconds the slowest of them needs to get somewhere, round every headland.
  private sail(units: readonly Actor[], to: Point) {
    const way = this.b.paths.of(units[0].kind).path(middle(units),to);
    return way.reduce((n,p,i) => n+(i ? Math.sqrt(dist2(p,way[i-1])) : 0),0)/Math.min(...units.map(a => a.spec.speed));
  }
  // Says whether the fleet still has something to do out there.
  lead(plot: Plot): boolean {
    const {b,e} = this, {hands,intel} = e, [c] = plot.columns, {units} = c, at = middle(units), own = this.power(units), foe = intel.threat(at,48,10);
    if (plot.stage === 'muster') {
      if (b.time < plot.until && units.filter(a => dist2(a,plot.rally[0]) < (16+units.length)**2).length < units.length*.8) return true;
      // Past whoever keeps a flag on the shore, and nobody ahead of the others.
      const pace = Math.min(...units.map(a => a.spec.speed));
      plot.stage = 'march';
      plot.until = b.time+10+this.sail(units,c.way[0])*1.2;
      hands.order(units,c.way[0],null,true,list => { for (const a of list) if (a.order) a.order.pace = pace; });
      return true;
    }
    if (plot.stage === 'march') {
      if (foe > own*1.5 && b.time-Math.max(...units.map(a => a.lastHit)) < 3) return false;
      if (units.filter(a => dist2(a,c.way[0]) < (16+units.length)**2).length < units.length*.75 && b.time < plot.until) return true;
      plot.stage = 'fight';
      // One more look at it before they go in.
      const shot = this.shot(units,own);
      if (!shot || !this.holds(own*1.2,intel.threat(shot.at,50,40),shot.kill) || shot.on.kind !== 'hq' && own < this.guards(shot.at)) return false;
      this.close(plot,shot);
      if (shot.on.kind === 'hq') b.notify('⚠ Hạm đội địch áp sát bờ, nhắm vào Trung Tâm Chỉ Huy',4);
      return true;
    }
    if (!plot.on || !alive(plot.on)) {
      const shot = this.shot(units,own);
      if (!shot || foe > own*1.1 || b.time > plot.until || dist2(shot.at,at) > 90**2) return false;
      this.close(plot,shot);
      return true;
    }
    const kill = lifeOf(plot.on)/Math.max(1,this.blast(units,plot.on,this.beach(plot.on,units[0]).gap));
    // Half of it gone, it only stays for something that is about to fall.
    return b.time < plot.until && (units.length >= plot.size*.5 || lifeOf(plot.on) < plot.on.spec.hp*.5 || this.holds(own,foe,kill*.8));
  }
  // Seconds count in there, so it does not wait for the next round of thoughts
  // to give the order to fire. Says whether its hands are busy now.
  beat() {
    const {b,e} = this, plot = b.tick%5 ? null : e.plots.find(p => p.tactic === 'broadside' && p.stage === 'fight');
    if (!plot?.on || !alive(plot.on)) return false;
    const there = this.ready(plot.columns[0].units.filter(alive),plot.on);
    if (there.length) e.hands.order(there,plot.columns[0].goal,plot.on,true);
    return !e.hands.free;
  }
  // In they go, and all at once: who gets there alone is shot alone. They end up
  // side by side along the shore, so that nobody is behind anybody else.
  private close(plot: Plot, {on,at,kill}: Shot) {
    const {b,e} = this, [c] = plot.columns, {units} = c, pace = Math.min(...units.map(a => a.spec.speed));
    plot.on = on;
    c.goal = at;
    plot.until = b.time+this.sail(units,at)+kill*1.5+15;
    const d = Math.sqrt(dist2(at,on)), turn = heading(on,at), taken: Point[] = [], rest: Actor[] = [];
    const go = (list: Actor[], p: Point) => e.hands.order(list,p,null,true,l => { for (const a of l) if (a.order) a.order.pace = pace; });
    // Whoever has to get the closest picks first.
    for (const a of [...units].sort((p,q) => p.spec.range-q.spec.range)) {
      const ground = b.paths.of(a.kind), step = (a.box.length*.6+5)/d;
      let spot: Point | null = null;
      for (let i = 0; i < 9 && !spot; i++) {
        const t = turn+(i%2 ? 1 : -1)*Math.ceil(i/2)*step, p = ground.snap({ x:on.x+Math.sin(t)*d, z:on.z+Math.cos(t)*d },at);
        if (dist2(p,on) < (this.reach(a,on)[0]+on.radius-1)**2 && ground.linked(p,a) && !taken.some(q => dist2(p,q) < 8**2)) spot = p;
      }
      if (spot) { taken.push(spot); go([a],spot); } else rest.push(a);
    }
    if (rest.length) go(rest,at);
  }
  // From how far away all of a ship's weapons hit it, and from how far away the
  // first of them does.
  private reach(a: Actor, on: Actor) {
    const far = arsenalOf(a.spec).filter(w => strikes(w,on) && output(w,5) > 20).map(w => reachOf(a,w,on));
    return [Math.min(...far),Math.max(0,...far)];
  }
  // Whoever is told to fire at something stops as soon as his longest weapon
  // reaches it, and the guns stay silent. So a ship is only told once all it
  // has reaches the target, or once it can get no closer.
  private ready(ships: readonly Actor[], on: Actor) {
    return ships.filter(a => {
      if (a.order?.focus === on || !a.order && a.target === on) return false;
      if (!a.order) return true;
      const [near,far] = this.reach(a,on), all = (near+on.radius-.5)**2;
      return dist2(a,on) < (dist2(a.order,on) < all ? all : (far+on.radius-1)**2);
    });
  }

  // Fighters do not wait for the next large attack. As soon as they are back
  // and fuelled they go for the ship that is worth the most and has the least
  // around it that could bring them down. With no ship in sight it is a
  // power station or a workshop a scout has found.
  strike(able: readonly Actor[]) {
    const {b,e} = this, {intel,hands,wits} = e, jets = able.filter(a => a.spec.group === 4 && a.landed && !a.order);
    if (b.time < this.nextStrike || !jets.length || jets.length < Math.min(wits.part > .3 ? 2 : 1,b.capacity(1))) return;
    const [first] = jets, kind = first.kind as Unit, own = force(jets), air = first.kind === 'f35' ? .55 : 1;
    const foes = [...intel.troops.map(({a,at}) => ({ a, at:at as Point, ago:b.time-at.time })),...intel.buildings.map(a => ({ a, at:a as Point, ago:0 }))].filter(({a}) => alive(a));
    const risk = (p: Point) => foes.reduce((n,{a,at}) => n+(!a.spec.gun || dist2(at,p) > 34**2 ? 0 : a.spec.speed ? strength(a)*(1-duel(kind,a.kind as Unit))*(a.spec.air || isShip(a.kind) || isAA(a.kind) ? 1 : .2) : isAA(a.kind) || a.kind === 'bastion' ? strength(a)*1.2 : 0),0)*air;
    let best: Actor | null = null, top = 0;
    for (const {a,at,ago} of foes) {
      if (!canHit(first,a) || (a.spec.speed ? ago > 2.5 || a.spec.group === 4 : !['power','shipyard','airfield','super'].includes(a.kind))) continue;
      const danger = risk(at);
      if (danger > own*mix(1.1,1.7,wits.part)) continue;
      const worth = (a.spec.speed ? a.spec.cost*(1.5-a.hp/a.spec.hp)*(.4+duel(kind,a.kind as Unit)) : a.spec.cost*(a.kind === 'power' ? .7 : .35))-danger*.25;
      if (worth > top) { top = worth; best = a; }
    }
    if (!best) return;
    hands.order(jets,best,best);
    this.nextStrike = b.time+mix(14,5,wits.part);
  }

  // Boats of the Resistance lay mines in front of their own harbour, across the
  // way the player's fleet has to come.
  sow(free: readonly Actor[]) {
    const {b,e} = this, [port,own] = b.field.moorings;
    if (b.factions[1] !== 'kc' || !port || !own || b.time < this.nextMine || b.mines.filter(m => m.side === 1 && m.work.wet && !m.blown).length >= 5+b.ai.tech*2) return;
    const a = free.find(u => u.kind === 'cb90' && u.mines >= CHARGES.cb90!.count-1 && !u.target && !u.digs.length && !u.order?.focus && dist2(u,own) < 60**2);
    if (!a) return;
    const d = Math.sqrt(dist2(port,own)) || 1, u = (port.x-own.x)/d, v = (port.z-own.z)/d, ground = b.paths.of('cb90'), n = Math.floor(b.time);
    for (let i = 0; i < 2; i++) {
      const on = 30+dice(b.setup.seed,n,i)*Math.min(26,d*.2), off = (dice(b.setup.seed,n,i+7)-.5)*44;
      const p = ground.snap({ x:clamp(own.x+u*on-v*off,6-X,X-6), z:clamp(own.z+v*on+u*off,6-Z,Z-6) },a);
      if (b.field.afloat(p.x,p.z) && ground.linked(p,a) && !e.intel.threat(p,30,10) && !b.mines.some(m => dist2(m,p) < 7**2)) a.digs.push(p);
    }
    if (a.digs.length) e.hands.tap(a);
    this.nextMine = b.time+9;
  }
}
