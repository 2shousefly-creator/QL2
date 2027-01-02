import { CHARGES, artillery, clamp, dist2, isAA, isShip, type Point } from './arsenal';
import { alive, canHit, type Actor, type Battle } from './battle';
import { middle, type Enemy, type Plot, type Tactic } from './enemy';
import { force, strength } from './intel';
import { doctrines } from './steward';
import { dice } from './wits';

// Which attack comes next. Every commander has a few he likes, see brains.ts,
// but he looks at what his scouts have seen first: guns call for artillery or
// for a blow at the power stations that feed them, an army that sits at home
// for a feint, one that is too strong to be met in the open for a lure. He
// remembers how each kind went in this match and does not do the same thing
// twice in a row.

// In the order in which a saved match keeps them. New ones go to the end.
const TACTICS: readonly Tactic[] = ['push','seize','probe','pincer','raid','siege','assault','hunt','feint','riposte','hook','fork','lure','blackout','sabotage','snipe','broadside'];
const LARGE: readonly Tactic[] = ['push','pincer','feint','siege','hook','fork','lure','blackout'];
// How much the first, the second and the others on his list are to his liking.
const TASTE = [.8,.62,.48,.36];

export class Ploys {
  private readonly b: Battle;
  // How each of them went so far, from minus one to one.
  private readonly worth = new Map<Tactic, number>();
  private last: Tactic[] = [];
  constructor(private e: Enemy) { this.b = e.b; }

  get state() { return [...TACTICS.map(t => this.worth.get(t) ?? 0),...[0,1,2].map(i => TACTICS.indexOf(this.last[i]))]; }
  set state(list: number[]) {
    // An older match knows fewer of them.
    const n = list.length-3;
    TACTICS.slice(0,n).forEach((t,i) => { if (list[i]) this.worth.set(t,list[i]); });
    this.last = list.slice(n).flatMap(i => TACTICS[i] ?? []);
  }

  // An attack is over. What it took with it against what it has cost.
  judge(plot: Plot) {
    if (plot.kills === undefined) return;
    const left = plot.columns.reduce((n,c) => n+c.units.filter(alive).length,0), won = this.b.armies[1].kills-plot.kills, lost = plot.size-left;
    const score = clamp((won-lost)/Math.max(3,plot.size*.7),-1,1);
    this.worth.set(plot.tactic,(this.worth.get(plot.tactic) ?? 0)*.45+score*.55);
  }
  began(t: Tactic) { this.last = [t,...this.last].slice(0,3); }

  private liking(t: Tactic, turn: number) {
    const {b} = this, {brain,wits} = this.e, at = brain.ploys.filter(p => LARGE.includes(p) === LARGE.includes(t)).indexOf(t);
    // The better he is, the more he knows besides.
    return (at < 0 ? wits.part*.3 : TASTE[Math.min(at,TASTE.length-1)])+(this.worth.get(t) ?? 0)*.7-(this.last[0] === t ? .55 : this.last[1] === t ? .25 : 0)+dice(b.setup.seed,turn,TACTICS.indexOf(t))*.35;
  }
  private best(score: Map<Tactic, number>, turn: number) {
    return [...score].map(([t,n]) => [t,n+this.liking(t,turn)] as const).sort((p,q) => q[1]-p[1])[0]?.[0];
  }

  // For one of the large attacks. Only what the ground and his troops allow is
  // thought about at all.
  choose(free: readonly Actor[], aim: Point): Tactic {
    const {b,e} = this, {intel,wave} = e, [target,home] = b.field.homes, roads = b.field.lanes.length, land = b.paths.linked;
    const own = force(free), sure = own/Math.max(1,e.odds(aim)), guns = intel.buildings.filter(a => a.spec.gun && a.kind !== 'super' && dist2(a,aim) < 60**2).length;
    const mid = { x:(home.x+aim.x)/2, z:(home.z+aim.z)/2 }, front = intel.threat(mid,46,40), within = intel.threat(target,50), out = intel.afield(45);
    const score = new Map<Tactic, number>([['push',sure > 1.5 ? .35 : guns > 4 ? -.35 : 0]]);
    if (roads > 1 || b.field.sea) score.set('pincer',sure > 1.2 ? .35 : -.3);
    if (roads > 1 && free.filter(a => !isShip(a.kind)).length > 7) score.set('feint',within > out*1.3 ? .3 : 0);
    if (free.filter(a => artillery(a.kind)).length > 1) score.set('siege',guns > 2 ? .55 : .05);
    if (land && free.length > 4) score.set('hook',front > own*.5 ? .45 : guns > 2 ? .2 : 0);
    if (free.length > 6 && this.second(aim)) score.set('fork',sure > 1.15 ? .4 : -.2);
    if (this.plant()) score.set('blackout',guns > 2 ? .55 : .1);
    if (land && b.time > 170 && free.length > 8 && this.trap()) score.set('lure',sure < .9 ? .75 : sure > 1.3 ? -.6 : .1);
    const pet = doctrines(b)[e.doctrine]?.pet;
    if (pet && score.has(pet)) score.set(pet,score.get(pet)!+.15);
    return this.best(score,wave) ?? 'push';
  }

  // One of the player's power stations that a scout has found. Without them
  // his guns are dark.
  plant(): Point | null {
    const {intel,b} = this.e, home = b.field.homes[1];
    return intel.buildings.filter(a => a.kind === 'power').sort((p,q) => intel.threat(p,24)*.1+Math.sqrt(dist2(p,home))-intel.threat(q,24)*.1-Math.sqrt(dist2(q,home)))[0] ?? null;
  }
  // Something else of his, a good way off from the first thing.
  second(aim: Point): Point | null {
    const {intel,b} = this.e, home = b.field.homes[1], list: Point[] = [...b.relays.filter(r => r.owner === 0),...intel.buildings.filter(a => !a.spec.gun)];
    return list.filter(p => dist2(p,aim) > 34**2).sort((p,q) => intel.threat(p,28)*.12+Math.sqrt(dist2(p,home))-intel.threat(q,28)*.12-Math.sqrt(dist2(q,home)))[0] ?? null;
  }
  // Where an army that comes after a few runaways finds all the others waiting:
  // behind a narrow place, among trees or at the foot of a hill, somewhere
  // between the two bases.
  trap(): Point | null {
    const {b,intel,lay} = this.e, [target,home] = b.field.homes, whole = Math.sqrt(dist2(home,target));
    const fits = (p: Point) => { const back = Math.sqrt(dist2(p,home)), on = Math.sqrt(dist2(p,target)); return back > 58 && on > 105 && back+on < whole*1.25 && !intel.threat(p,34,20); };
    const list: [Point, number][] = [...lay.gates.map(g => [g.mouths[1],30] as [Point, number]),...lay.heights.map(h => [h,12+h.radius] as [Point, number]),...lay.hides.map(h => [h,b.factions[1] === 'kc' ? 26 : 8] as [Point, number])];
    return list.filter(([p]) => fits(p)).sort((p,q) => q[1]-p[1]+(Math.sqrt(dist2(q[0],home))-Math.sqrt(dist2(p[0],home)))*.15)[0]?.[0] ?? null;
  }

  // For the small war in between: what there is to go for right now, who would
  // go, and which of it is the most to his liking.
  small(free: readonly Actor[], size: number, turn: number): { tactic: Tactic; units: Actor[]; goal: Point; on?: Actor } | null {
    const {b,e} = this, {intel,brain} = e, [target,home] = b.field.homes, able = free.filter(a => a.spec.group !== 4 && e.reaches(a,target));
    const list = new Map<Tactic, { units: Actor[]; goal: Point; on?: Actor }>(), score = new Map<Tactic, number>();
    const offer = (t: Tactic, n: number, units: Actor[], goal: Point | null, on?: Actor) => { if (goal && units.length) { list.set(t,{ units, goal, on }); score.set(t,n); } };
    const plain = able.filter(a => !artillery(a.kind)), swift = [...plain].sort((p,q) => q.spec.speed-p.spec.speed).slice(0,size), power = force(swift);
    if (swift.length >= 3) {
      offer('hunt',.35,swift,intel.stray(target,1e3,power,p => swift.every(a => e.reaches(a,p))));
      offer('probe',0,swift,e.weakSpot(target,power) ?? e.outpost(home,target,power));
    }
    const wings = plain.filter(a => a.spec.group === 3).slice(0,size+2);
    if (wings.length > 1) {
      // Helicopters go where nobody fires back at them.
      const marks: Point[] = [...intel.buildings.filter(a => !a.spec.gun && a.kind !== 'hq'),...b.relays.filter(r => r.owner === 0),...intel.troops.filter(({a}) => a.spec.brace).map(({at}) => at)];
      const goal = marks.map(p => [p,this.flak(p),Math.sqrt(dist2(p,home))] as const).filter(([,n]) => n < force(wings)*.45 && !e.sky.hostile).sort((p,q) => p[1]*.3+p[2]-q[1]*.3-q[2])[0];
      offer('raid',.2,wings,goal?.[0] ?? null);
    }
    const crew = able.filter(a => CHARGES[a.kind] && !CHARGES[a.kind]!.wet && a.mines && !a.digs.length).slice(0,3);
    if (crew.length) {
      const dear = ['power','super','airfield','special','factory'], mark = intel.buildings.filter(a => dear.includes(a.kind) && intel.threat(a,20) < 420).sort((p,q) => dear.indexOf(p.kind)-dear.indexOf(q.kind) || intel.threat(p,20)-intel.threat(q,20))[0];
      // Two or three who can shoot go along.
      if (mark) offer('sabotage',.15,[...crew,...plain.filter(a => !crew.includes(a) && !a.spec.group && a.spec.gun).slice(0,2)],mark,mark);
    }
    const guns = able.filter(a => artillery(a.kind) && !a.spec.launcher).slice(0,3);
    if (guns.length > 1) {
      const nest = this.nest(guns), escort = nest ? plain.filter(a => a.spec.gun && !isAA(a.kind) && !a.spec.air).sort((p,q) => strength(q)-strength(p)).slice(0,3) : [];
      if (nest && escort.length) offer('snipe',.25,[...guns,...escort],nest.at,nest.on);
    }
    const t = this.best(score,turn+500);
    if (!t) return null;
    const pick = list.get(t)!;
    // Somebody who keeps his men together only goes for what is worth it.
    return brain.itch > 1.2 && score.get(t)!+(this.worth.get(t) ?? 0) < 0 ? null : { tactic:t, ...pick };
  }

  // Round the side of the map on which there is less in the way.
  around(a: Actor, home: Point, target: Point, aim: Point) {
    const {e} = this, risk = (way: Point[]) => e.toll([home,...way,aim])+way.reduce((n,p) => n+e.intel.threat(p,30),0);
    return [0,1].map(n => e.flank(a,home,target,e.wave+n).filter(p => dist2(p,aim) > 30**2)).sort((p,q) => risk(p)-risk(q))[0];
  }

  // Everybody hides where the player's army will have to pass, and a few quick
  // ones go and ask for trouble.
  bait(group: readonly Actor[], aim: Point) {
    const {b,e} = this, trap = this.trap(), home = b.field.homes[1];
    if (!trap) return false;
    const quick = group.filter(a => !a.spec.air && a.spec.gun && !artillery(a.kind) && !isAA(a.kind)).sort((p,q) => q.spec.speed-p.spec.speed || p.spec.cost-q.spec.cost).slice(0,clamp(Math.round(group.length*.2),2,4));
    const main = group.filter(a => !quick.includes(a) && e.reaches(a,trap)), goal = e.weakSpot(b.field.homes[0]);
    if (main.length < 6 || quick.length < 2) return false;
    const plot: Plot = { tactic:'lure', stage:'muster', until:b.time+Math.min(70,Math.sqrt(dist2(middle(main),trap))/Math.min(...main.map(a => a.spec.speed))*1.25+8), size:group.length, rally:[{ x:trap.x, z:trap.z }], columns:[{ units:main, way:[], goal:{ x:trap.x, z:trap.z } },{ units:quick, way:e.lane(0,goal).filter(p => dist2(p,home) > dist2(trap,home)), goal }] };
    e.launch(plot);
    e.hands.order(main,trap);
    return true;
  }
  lure(plot: Plot) {
    const {b,e} = this, {intel,hands} = e, [main,lead] = plot.columns, trap = plot.rally[0];
    if (main.units.length < 3) return e.retreat(plot);
    // Somebody walks into it, or finds it: now everybody at once.
    const foe = intel.troops.filter(({a,at}) => !a.spec.air && b.time-at.time < 4 && dist2(at,trap) < 30**2).sort((p,q) => dist2(p.at,trap)-dist2(q.at,trap))[0];
    if (foe && plot.stage !== 'muster' || intel.threat(trap,26,4) > 200) {
      if (intel.threat(trap,44,6) > force([...main.units,...lead.units])*2.2) return e.retreat(plot);
      plot.sprung = true;
      plot.stage = 'fight';
      plot.until = b.time+60;
      const goal = foe ? { x:foe.at.x, z:foe.at.z } : trap;
      for (const c of plot.columns) { c.goal = goal; e.charge(c.units,goal); }
      return true;
    }
    if (plot.stage === 'muster') {
      if (main.units.filter(a => dist2(a,trap) < 16**2).length < main.units.length*.7 && b.time < plot.until) return true;
      if (!lead.units.length) return e.retreat(plot);
      plot.stage = 'march';
      const far = [lead.units[0],...lead.way,lead.goal].reduce((n,p,i,l) => n+(i ? Math.sqrt(dist2(p,l[i-1])) : 0),0);
      plot.until = b.time+far/lead.units[0].spec.speed*1.2+18;
      hands.order(lead.units,lead.way[0] ?? lead.goal,null,false,units => { for (const a of units) if (a.order) a.order.route = [...lead.way.slice(1),lead.goal].map(p => ({ x:p.x, z:p.z })); });
      return true;
    }
    if (plot.stage === 'march') {
      // They have been seen. Back to the others, not too fast.
      const at = lead.units.length ? middle(lead.units) : trap;
      if (lead.units.length && b.time < plot.until && !lead.units.some(a => b.time-a.lastHit < 2) && intel.threat(at,26,4) < force(lead.units)*.9) return true;
      hands.order(lead.units,trap,null,true);
      plot.stage = 'fight';
      plot.until = b.time+Math.sqrt(dist2(at,trap))/8+24;
      return true;
    }
    // Nobody came along.
    return b.time < plot.until;
  }

  // Saboteurs go to work while the others keep the guards busy, and guns open
  // up on what they have come for, with the others in front of them.
  open(plot: Plot) {
    const {b,e} = this, {hands} = e, [c] = plot.columns, on = plot.on!;
    if (plot.tactic === 'sabotage') {
      const crew = c.units.filter(a => CHARGES[a.kind] && a.mines);
      for (const a of crew) { b.assign(a,{ x:on.x, z:on.z, on }); hands.tap(on,a !== crew[0]); }
      e.charge(c.units.filter(a => !crew.includes(a)),on);
      return;
    }
    const guns = c.units.filter(a => artillery(a.kind)), rest = c.units.filter(a => !artillery(a.kind)), d = Math.sqrt(dist2(on,c.goal)) || 1;
    hands.order(guns,on,on);
    hands.order(rest,{ x:c.goal.x+(on.x-c.goal.x)*9/d, z:c.goal.z+(on.z-c.goal.z)*9/d });
  }
  // Whether there is anything left to do.
  work(plot: Plot) {
    const {b} = this, [c] = plot.columns;
    return alive(plot.on!) && b.time < plot.until+(plot.tactic === 'snipe' ? 15 : 0) && c.units.some(a => plot.tactic === 'snipe' ? artillery(a.kind) : a.digs.length);
  }

  // What there is around a place that can bring aircraft down.
  flak(p: Point) {
    const {intel} = this.e;
    return force([...intel.buildings,...intel.troops.map(({a}) => a)].filter(a => alive(a) && a.spec.gun > 0 && dist2(intel.lately(a,1e3) ?? a,p) < (a.spec.range+14)**2 && this.sky(a)))+(this.b.field.homes[0] && dist2(p,this.b.field.homes[0]) < 30**2 ? 120 : 0);
  }
  private plane: Actor | null = null;
  private sky(a: Actor) {
    if (!this.plane || !alive(this.plane)) this.plane = this.b.actors.find(u => u.side === 1 && u.spec.group === 3 && alive(u)) ?? null;
    return isAA(a.kind) || !!this.plane && canHit(a,this.plane);
  }

  // A place from which these guns reach something of the player's that cannot
  // reach them: a tower, a building at the edge of his base, whoever keeps a flag.
  private nest(guns: readonly Actor[]): { at: Point; on: Actor } | null {
    const {b,intel} = this.e, home = b.field.homes[1], [first] = guns, reach = Math.min(...guns.map(a => a.spec.range))*.92, ground = b.paths.of(first.kind);
    const marks = intel.buildings.filter(a => a.kind !== 'hq').map(a => [a,Math.sqrt(dist2(a,home))-(a.spec.gun ? 18 : 0)] as const).sort((p,q) => p[1]-q[1]).slice(0,4);
    for (const [on] of marks) {
      const d = Math.sqrt(dist2(on,home)) || 1, at = ground.snap({ x:on.x+(home.x-on.x)*reach/d, z:on.z+(home.z-on.z)*reach/d },first);
      if (ground.linked(first,at) && dist2(at,on) < (reach+2)**2 && intel.threat(at,26,40) < force(guns)*.8) return { at, on };
    }
    return null;
  }
}
