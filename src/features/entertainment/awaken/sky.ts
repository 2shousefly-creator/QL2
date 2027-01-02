import { SPECS, clamp, dist2, isAA, type Point, type Unit } from './arsenal';
import { bringHome, sallied, waiting } from './aviation';
import { aloft, alive, canHit, lifeOf, type Actor, type Battle } from './battle';
import type { Enemy } from './enemy';
import { force, strength } from './intel';
import { suits } from './worth';

// What the enemy commander knows about fighting in the air, over land. Out at
// sea navy.ts does it. Fighters do more damage for their price than anything
// else there is, but only four of them fit on a runway and a battery that is
// left alone shoots them all down. So they fly together, go for what is worth
// the most where the least is fired at them, come home when they are hurt and
// go again as soon as they are fuelled. Helicopters do not stay where somebody
// else's fighters are.

const mix = (a: number, b: number, t: number) => a+(b-a)*t;
// What keeps a base going, and how much more or less than its price it is worth
// to bomb it.
const DEAR: Partial<Record<string, number>> = { power:1.1, airfield:1, super:.9, special:.7, factory:.6, sam:.9, yard:.4, barracks:.4 };
type Foe = { a: Actor; at: Point; ago: number };

export class Sky {
  private readonly b: Battle;
  private nextHunt = 0;
  private nextLook = 0;
  constructor(private e: Enemy) { this.b = e.b; }

  // Everybody of the player's it knows of, and how long ago he was seen there.
  private foes(): Foe[] {
    const {b,e:{intel}} = this;
    return [...intel.troops.map(({a,at}) => ({ a, at:at as Point, ago:b.time-at.time })),...intel.buildings.map(a => ({ a, at:a as Point, ago:0 }))].filter(({a}) => alive(a));
  }
  // What can fire at a fighter over a place from the ground. Hardly anything
  // locks on to an F-35 before it has dropped its bombs.
  private flak(kind: string, p: Point, foes: readonly Foe[]) {
    let n = 0;
    for (const {a,at,ago} of foes) if (isAA(a.kind) && dist2(at,p) < 40**2) n += strength(a)*(a.spec.size ? 1.15 : ago > 25 ? .6 : 1);
    return n*(kind === 'f35' ? .6 : 1);
  }
  // The player's fighters that could get in the way. Whoever is up there is
  // everywhere within a few seconds. Those on the ground may take off.
  // What it knows he has counts even when nobody has seen it for a while. Over
  // his own base all of them are up before the first bomb has fallen, and where
  // everything is about the sky he has some, seen or not.
  private duel(foes: readonly Foe[], at: Point | null = null) {
    const {b} = this, deep = !!at && dist2(at,b.field.homes[0]) < 80**2, rest = deep ? .9 : .3;
    let n = 0;
    for (const a of this.jets) { const seen = foes.find(f => f.a === a); n += strength(a)*(seen && seen.ago < 15 && !a.landed ? 1 : rest); }
    return deep && b.plan.style === 'air' ? Math.max(n,1300*this.e.wits.part) : n;
  }
  // Every fighter of the player's it has ever come across. He does not get rid
  // of them, so they are still there.
  private readonly known = new Set<Actor>();
  private get jets() {
    const {known} = this;
    for (const {a} of this.e.intel.troops) if (a.spec.group === 4) known.add(a);
    for (const a of known) if (!alive(a)) known.delete(a);
    return known;
  }

  // The player's fighters, and its own.
  private get rivals() { return force([...this.jets]); }
  private get flight() { return this.b.actors.filter(a => a.side === 1 && a.spec.group === 4 && alive(a)); }
  // How things stand between the two of them: his fighters, whatever else of
  // his flies, its own fighters, and its batteries, at home and on wheels. It
  // is asked for many times in one round.
  private sums = { tick:-1, rivals:0, birds:0, own:0, guns:0, wheels:0 };
  private get tally() {
    const {b,e,sums} = this;
    if (sums.tick === b.tick) return sums;
    const {actors} = b;
    let own = 0, guns = 0, wheels = 0;
    for (const a of actors) if (a.side === 1 && !a.guardPost && alive(a)) {
      if (a.spec.group === 4) own += strength(a);
      else if (isAA(a.kind)) { guns += strength(a); if (a.spec.speed) wheels += strength(a); }
    }
    return this.sums = { tick:b.tick, rivals:this.rivals, birds:e.intel.sum(a => a.spec.air && a.spec.group !== 4), own, guns, wheels };
  }
  // Whether the sky belongs to the player: helicopters would meet fighters that
  // nobody keeps off their backs. At sea that is for the admiral to say.
  get hostile() {
    const {b} = this;
    if (this.e.wits.part < .12 || b.field.sea || !b.tempo.fair) return false;
    const {rivals,own} = this.tally;
    return rivals > own*1.1+120;
  }
  // Whether he has any at all.
  get hunted() { return this.tally.rivals > 0; }
  // Whether somebody who just waits out there had better not. Where everything
  // is about the sky he has fighters, seen or not.
  get risky() { return this.hostile || this.b.plan.style === 'air' && !this.tally.own; }
  // Whether it could not get even with him if every bay it has were taken.
  // Batteries are the better answer then.
  get lost() { return this.tally.rivals > Math.max(4,this.b.capacity(1))*SPECS[this.b.factions[1] === 'kc' ? 'su30' : 'f35'].cost*1.35; }
  // Whether the player's aircraft can do as they like over its base. Batteries
  // come before anything else then: men do nothing against a bomber. Where
  // everything is about the sky nobody has to see one first to expect them.
  get exposed() {
    const {part} = this.e.wits;
    if (part < .1) return false;
    const {rivals,birds,own,guns} = this.tally;
    return Math.max(rivals+birds,this.b.plan.style === 'air' ? 1500*part : 0) > 350+guns*1.1+own*.5;
  }

  // Somebody who was sent to bomb a target has the bombers to do it from the
  // first minute on. Nobody has to lose half an army to find that out.
  get feared() {
    const {goal,plan,time} = this.b, {rivals,birds} = this.tally;
    return Math.max(rivals+birds,plan.style === 'air' && goal.type === 'strike' && time < 200 ? 1100 : 0);
  }
  // Whether small parties out in the open would only be targets. Until it has
  // something that goes with them and shoots back its men stay under the guns
  // at home.
  get pinned() {
    const {b} = this;
    if (this.e.wits.part < .15 || b.field.sea || !b.tempo.fair) return false;
    const {own,wheels} = this.tally;
    return this.feared > 700+wheels*2+own;
  }

  // Something for all of them to go for. `near` is where the others are about to
  // attack.
  private pick(jets: readonly Actor[], foes: readonly Foe[], near: Point | null, bold: number): Actor | null {
    const {b,e} = this, [first] = jets, kind = first.kind as Unit, suit = suits(kind), own = force(jets), close = this.duel(foes)*(near ? .5 : .8), deep = this.duel(foes,b.field.homes[0])*(near ? .5 : .8), home = b.field.homes[1];
    const birds = b.actors.some(a => a.side === 1 && a.spec.group === 3 && alive(a)), {part} = e.wits;
    let best: Actor | null = null, top = 0;
    for (const {a,at,ago} of foes) {
      if (!canHit(first,a) || near && dist2(at,near) > 60**2) continue;
      const {spec} = a, air = spec.air && aloft(a);
      // Whoever drives about is somewhere else by now.
      if (spec.speed ? ago > (b.time-a.movedAt > 8 ? 9 : 2.5) : !DEAR[a.kind] && !(a.kind === 'hq' && lifeOf(a) < 5200)) continue;
      const danger = this.flak(kind,at,foes)+(dist2(at,b.field.homes[0]) < 80**2 ? deep : close);
      if (danger > own*bold) continue;
      // On the far side of the map it has used up half of its fuel by the time it
      // gets there, and everybody has seen it come.
      const far = Math.sqrt(dist2(at,home));
      // Gone by the time anybody gets there.
      if (air && spec.group === 4 && a.returning && far > 90) continue;
      let worth = spec.speed ? spec.cost*(1.35-.6*a.hp/spec.hp)*(.45+suit[spec.group]/100) : a.kind === 'hq' ? 2600 : spec.cost*DEAR[a.kind]!*(1.3-.5*a.hp/spec.hp);
      // Its own helicopters cannot do anything as long as these are around.
      if (isAA(a.kind) && birds) worth *= 1.5;
      // What is in the air over its own troops comes before everything else.
      if (air) worth *= spec.group === 4 ? .8 : 1.6;
      if (spec.launcher || spec.brace) worth *= 1.3;
      // Bombs take whoever stands next to it as well.
      if (part > .3 && !air) for (const o of foes) if (o.a !== a && o.ago < 4 && !aloft(o.a) && dist2(o.at,at) < 7**2) worth += o.a.spec.cost*.25;
      worth -= danger*.3+far*.5;
      if (worth > top) { top = worth; best = a; }
    }
    return best;
  }

  // Whether these could go and get somebody who has just fired at its men. His
  // fighters are never worth it: they are back over their own base by then.
  dares(jets: readonly Actor[], foe: Actor, at: Point) {
    const {b} = this;
    if (b.field.sea || !b.tempo.fair) return true;
    return foe.spec.group !== 4 && !this.hostile && this.duel(this.foes(),at) < force(jets);
  }

  // Whoever flies about over its base, helicopters before fighters: those do not
  // fire back.
  private intruder(jet: Actor, foes: readonly Foe[]) {
    const home = this.b.field.homes[1];
    return foes.filter(({a,at,ago}) => a.spec.air && aloft(a) && ago < 2.5 && canHit(jet,a) && dist2(at,home) < 70**2).sort((p,q) => Number(p.a.spec.group === 4)-Number(q.a.spec.group === 4) || dist2(p.at,home)-dist2(q.at,home))[0]?.a ?? null;
  }

  // Fighters do not wait for a large attack. Two or more of them go as soon as
  // they are ready and there is something to be had.
  hunt(able: readonly Actor[]) {
    const {b,e} = this, {hands,wits} = e, jets = able.filter(a => a.spec.group === 4 && waiting(a));
    if (b.time < this.nextHunt || !jets.length) return;
    // The others are being refuelled. Unless somebody is overhead it waits for
    // them. One after the other they would meet all of his at once.
    const all = this.flight.length, foes = this.foes(), home = b.field.homes[1];
    const raid = foes.some(({a,at,ago}) => a.spec.air && ago < 2.5 && aloft(a) && dist2(at,home) < 70**2);
    // The very first one waits for a second where he has fighters as well.
    const pair = wits.part > .2 && (this.known.size > 0 || b.plan.style === 'air') && b.capacity(1) > 1 ? 2 : 1;
    if (!raid && jets.length < Math.min(Math.max(all,pair),wits.part > .55 ? 3 : wits.part > .2 ? 2 : 1)) return;
    // Over its own batteries they are not alone.
    const help = raid ? force(b.actors.filter(a => a.side === 1 && isAA(a.kind) && alive(a) && !a.build && !a.dark && dist2(a,home) < 60**2)) : 0;
    if (wits.part > .12 && this.duel(foes)*mix(.6,1,wits.part) > force(jets)+help) { this.nextHunt = b.time+1.5; return; }
    const mark = raid ? this.intruder(jets[0],foes) ?? this.pick(jets,foes,null,1.3) : this.pick(jets,foes,null,mix(.75,1.15,wits.part));
    if (!mark) { this.nextHunt = b.time+2; return; }
    hands.order(jets,mark,mark);
    // A poor commander takes his time before he thinks of them again.
    this.nextHunt = b.time+mix(34,6,Math.sqrt(wits.part));
  }

  // Fighters take off in time to be there with the others, all at the same
  // target. Where too much is waiting for them they stay on the ground.
  cover(jets: Actor[], goal: Point) {
    const {b,e} = this, mark = this.pick(jets,this.foes(),goal,mix(1.3,1.7,e.wits.part));
    if (mark) e.hands.order(jets,mark,mark);
    else if (this.flak(jets[0].kind,goal,this.foes())+this.duel(this.foes()) < force(jets)) e.hands.order(jets,goal);
    this.nextHunt = Math.max(this.nextHunt,b.time+6);
  }

  // Looks after those who are up there. One thing at a time, like everything that
  // is done in the middle of a fight. Says whether it has done something.
  beat() {
    const {b,e} = this, {hands,wits,intel} = e;
    if (wits.part < .1 || b.time < this.nextLook || !hands.free) return false;
    this.nextLook = b.time+wits.care*.5;
    const up = this.flight.filter(a => sallied(a));
    if (up.length) {
      // Nobody follows a fighter that is on its way home to where all the others
      // of his are.
      const home = b.field.homes[1], lured = (a: Actor) => { const prey = a.order?.focus ?? a.target; return !!prey && prey.spec.group === 4 && (prey.returning || prey.landed) && dist2(a,home) > 90**2 && dist2(prey,home) > 90**2; };
      const foes = this.foes(), own = force(up), hunters = b.actors.filter(a => !a.side && a.spec.group === 4 && alive(a) && !a.landed && !a.returning && intel.noticed(a));
      // On the way home it does not fight, so nobody turns his back on a fighter.
      const free = up.filter(a => !hunters.some(h => dist2(h,a) < 58**2));
      // What is left of it after the next volley would not get home.
      const hurt = free.filter(a => a.hp < a.spec.hp*mix(.25,.42,wits.part) && b.time-a.lastHit < 6);
      const lost = free.filter(a => !hurt.includes(a) && this.flak(a.kind,a,foes) > own*mix(2.6,1.7,wits.part));
      // Done, and nothing else around. Those with enough left in the tanks get
      // something new to do, the others are home and ready again all the sooner.
      const idle = up.filter(a => !hurt.includes(a) && !lost.includes(a) && (!a.order && !a.target && b.time > a.passUntil || lured(a)));
      const fresh = idle.filter(a => a.energy > 45), next = fresh.length ? this.pick(fresh,foes,null,mix(.75,1.15,wits.part)) : null;
      const back = [...hurt,...lost,...next ? idle.filter(a => !fresh.includes(a)) : idle].filter(bringHome);
      // Not to be sent out again before it is mended.
      for (const a of back) a.recalled = false;
      if (back.length) hands.tap(back[0]);
      if (next) hands.order(fresh,next,next);
      if (back.length || next) return true;
    }
    // Helicopters with a fighter on their tail go to where somebody can do
    // something about it.
    if (wits.part < .15) return false;
    const chasers = b.actors.filter(a => !a.side && a.spec.group === 4 && alive(a) && !a.landed && !a.returning && intel.noticed(a));
    if (!chasers.length) return false;
    const birds = b.actors.filter(a => a.side === 1 && a.spec.air && a.spec.group !== 4 && alive(a) && !a.guardPost && !a.errand && !e.drill.resting(a) && chasers.some(c => dist2(c,a) < 62**2));
    if (!birds.length) return false;
    const guns = b.actors.filter(a => a.side === 1 && isAA(a.kind) && alive(a) && !a.build && !a.dark), friends = up.length ? force(up) : 0;
    const safe = (p: Point) => force(guns.filter(g => dist2(g,p) < 26**2))+friends >= force(chasers)*.8;
    const party = birds.filter(a => !safe(a) && !(a.order?.rush));
    if (!party.length) return false;
    const [first] = party, home = b.field.homes[1];
    const spot = guns.filter(g => safe(g)).sort((p,q) => dist2(p,first)-dist2(q,first))[0] ?? guns.sort((p,q) => dist2(p,home)-dist2(q,home))[0] ?? home;
    // Nobody outruns a fighter. Farther out they do better to go on firing.
    if (dist2(spot,first) > 85**2) return false;
    const group = party.filter(a => dist2(a,first) < 30**2 && dist2(a,spot) > 12**2);
    if (!group.length) return false;
    hands.order(group,{ x:spot.x, z:spot.z },null,true);
    for (const a of group) e.drill.rest(a,b.time+7);
    return true;
  }

  // Before helicopters set out on their own the fighters clear the way, if
  // there is anything in it.
  escort(able: readonly Actor[], goal: Point) {
    const jets = able.filter(a => a.spec.group === 4 && waiting(a));
    if (jets.length && this.e.wits.part > .25) this.cover(jets,goal);
  }
  // The fighters somebody would meet over a place.
  chase(p: Point) { return this.duel(this.foes(),p); }

  // How much of an air force is worth having against what the scouts have seen.
  // Helicopters are easy prey for fighters, and only batteries or fighters of
  // its own do something about those.
  urge(kind: Unit) {
    const {rivals,own,guns} = this.tally;
    return SPECS[kind].group !== 3 || !rivals ? 1 : clamp(1-(rivals-guns*.5-own)/1400*this.e.wits.part*1.5,.3,1);
  }
}
