import { CELL, CHARGES, GUARD, SITE_RADIUS, X, Z, artillery, clamp, dist2, isAA, isShip, type Base, type Point, type Unit } from './arsenal';
import { canCommand } from './aviation';
import { alive, canHit, ready, seenBy, type Actor, type Battle, type Relay } from './battle';
import { STYLES } from './campaign';
import { bombard } from './bombard';
import { brainOf, type Brain } from './brains';
import { cast, loaded } from './combat';
import { WARNING, type Drops } from './drops';
import { Drill } from './drill';
import { mobilise } from './economy';
import type { Grudge } from './garrison';
import { Duty } from './duty';
import { Hands } from './hands';
import { Intel, force, grip, strength } from './intel';
import { Lay, type Gate, type Height, type Hide } from './lay';
import { tailor } from './lessons';
import { Lookout } from './lookout';
import { Navy } from './navy';
import { Rotors } from './rotors';
import { Sky } from './sky';
import { LIT } from './recon';
import { bullseye, doctrines, manage } from './steward';
import { besiege } from './onslaught';
import { REACH } from './supplies';
import { surge } from './tide';
import { Ploys } from './ploys';
import { Raiders } from './raiders';
import { Warden } from './warden';
import { witsOf, type Wits } from './wits';
import { reaches, suits } from './worth';

// How the enemy goes about an attack. The small ones go on all the time: a
// probe is a few quick troops against whatever stands alone, a raid comes
// round the edge by air, a hunt goes after some of the player's troops that
// are out on their own, and a feint shows itself on one road while the others
// take another. They fall back before they are wiped out. A push takes one
// road, a pincer two at once, a siege brings its artillery along and a riposte
// follows an attack that has just been beaten off. To seize a flag takes as
// many as its keepers call for. An assault is everything there is, from as
// many sides as the ground allows. A hook goes round the edge and comes in from
// the side, a fork goes for two things at once, a lure draws the player's army
// to where everybody else is waiting, and a blackout is a blow at his power
// stations. Saboteurs bring charges along, snipers a few guns that open up from
// out of his reach and are gone before he gets there.
export type Tactic = 'push' | 'seize' | 'probe' | 'pincer' | 'raid' | 'siege' | 'assault' | 'hunt' | 'feint' | 'riposte' | 'hook' | 'fork' | 'lure' | 'blackout' | 'sabotage' | 'snipe' | 'broadside';
// `road` is the one it takes, if it takes one. Where that leads over a bridge or
// through a pass, `way` ends in front of it, `beyond` is the other side and
// `later` the rest of the way.
type Column = { units: Actor[]; way: Point[]; goal: Point; road?: number; later?: Point[][]; beyond?: Point[] };
// One attack from the first order to the last. Its columns gather in front of
// the base, close up again just short of what the player can see and then go
// for the target together. Small parties are led to the end of the fight.
// It started out with so many troops, when the army had so many kills. `on` is
// the one thing it is all about, and `sprung` says that a trap has closed.
export type Plot = { tactic: Tactic; stage: 'muster' | 'march' | 'fight'; until: number; size: number; rally: Point[]; columns: Column[]; kills?: number; on?: Actor; sprung?: boolean };
const SMALL: ReadonlySet<Tactic> = new Set<Tactic>(['seize','probe','raid','hunt','feint','sabotage','snipe','broadside']);
export const minor = ({tactic}: Plot) => SMALL.has(tactic);
// Where a column closes up, in front of its target, and how much of it has to
// be there before it goes on.
const EDGE = 62, CLOSED = .7;
// How far from the player's headquarters a scout goes round it.
const RING = 47;
type Scout = { a: Actor; back: boolean };

const mix = (a: number, b: number, t: number) => a+(b-a)*t;
export const middle = (units: readonly Actor[]): Point => ({ x:units.reduce((n,a) => n+a.x,0)/units.length, z:units.reduce((n,a) => n+a.z,0)/units.length });

// The commander of side 1. With a base it develops, scouts and attacks under
// the same rules as the player, see steward.ts. Without one it sends columns
// from the edge.
export class Enemy {
  // Buildings it has found no room for, and until when it does not look again.
  readonly cramped = new Map<Base, number>();
  // How many yards it had the last time it looked.
  berths = 0;
  // It could build more if its headquarters allowed for more electricity.
  starved = false;
  wave = 0;
  choice = 0;
  // Small attacks so far, and scouts sent out.
  sorties = 0; rounds = 0;
  // How often its army has been enlarged since the match began to drag on.
  drafts = 0;
  // Each kind of operation has a clock of its own. Fresh troops follow an
  // assault until `stream` runs out.
  nextWave: number; nextSortie: number; nextAssault: number; nextScout: number; nextDraft: number; stream = 0;
  plots: Plot[] = [];
  private scouts: Scout[] = [];
  // How it fights at present, how often it has thought about that, when it
  // does so next, and its kills and losses when it last did.
  // The kind of attack its way to fight likes best.
  get leaning() { return doctrines(this.b)[this.doctrine]?.pet; }
  doctrine = 0; turns = 0; review = 0; tally: [kills: number, losses: number] = [0,0];
  // Whoever hit the base or its troops last. That gives it away, wherever it is.
  struck: Grudge | null = null;
  hit(unit: Actor, foe: Actor) {
    this.struck = { foe, x:foe.x, z:foe.z, until:this.b.time+3 };
    this.drill.blame(unit,foe);
  }
  // What it has spent on its army and on its base so far, and whom it has
  // trained. Both begin anew when a match is opened again.
  readonly paid = { army: 0, base: 0 };
  readonly made = new Map<Unit, number>();
  // The strength of the last attack on the base, and when it was there.
  private fray = { force: 0, time: -99 };
  readonly intel: Intel;
  // How well it plays, who looks for crates, and what its men do in a fight.
  readonly wits: Wits;
  readonly hands: Hands;
  readonly lookout: Lookout;
  readonly drill: Drill;
  readonly warden: Warden;
  readonly lay: Lay;
  // What it does with its ships and its fighters where there is water.
  readonly navy: Navy;
  readonly sky: Sky;
  readonly rotors: Rotors;
  // What kind of commander it is, how it chooses its attacks, and what it has
  // to keep the player from.
  readonly brain: Brain;
  readonly ploys: Ploys;
  readonly duty: Duty;
  // Leads its columns when it has no base.
  readonly raiders: Raiders;
  // When the last large attack set out.
  private struckOut = 0;
  private sprung = 0;
  readonly style: typeof STYLES[keyof typeof STYLES];

  constructor(readonly b: Battle) {
    this.wits = witsOf(b);
    this.brain = brainOf(b);
    this.intel = new Intel(b,this.wits.notice);
    this.hands = new Hands(b,this.wits);
    this.lookout = new Lookout(this);
    this.drill = new Drill(this);
    this.warden = new Warden(this);
    this.lay = new Lay(b);
    this.navy = new Navy(this);
    this.sky = new Sky(this);
    this.rotors = new Rotors(this);
    this.ploys = new Ploys(this);
    this.duty = new Duty(this);
    this.raiders = new Raiders(this);
    const {field} = b, plain = STYLES[b.plan.style], style = { ...plain, roster:tailor(plain.roster,b.plan,!b.plan.loose) };
    this.style = !field.sea ? style : b.paths.linked ? {
      // Every third unit goes to sea where there is a land route as well.
      ...style, roster: style.roster.flatMap((slot,i) => i%3 === 1 ? [slot,[12,13,12,14][(i-1)/3%4]] : [slot]),
    } : {
      ...style, // Torpedo boats are no use against a base, so the Resistance builds more
      // rocket ships.
      roster: tailor(b.factions[1] === 'kc' ? [12,9,13,9,4,13,9,12,14,13,10,13,11] : [12,9,12,13,12,9,12,14,13,10,12,11],b.plan,!b.plan.loose),
    };
    const {type} = b.goal, told = !!b.plan.loose && !['storm','survive','trek','guard'].includes(type);
    const {drag} = b.tempo;
    this.nextWave = type === 'survive' || type === 'guard' ? b.tempo.relaunch ? 45*drag : 22 : type === 'storm' ? 110*drag : b.plan.raid ? 75 : told ? 95*drag : b.ai.opening*this.style.opening;
    const {wits:{grade:index,part},brain} = this, {opening} = brain, pace = Math.sqrt(this.style.opening);
    this.nextScout = (16-part*8)*drag*(opening === 'eyes' ? .4 : brain.watch);
    this.nextSortie = (92-part*48)*pace*(b.tempo.fair ? 1.4 : drag)*(opening === 'eyes' ? .7 : 1)*Math.sqrt(brain.itch);
    this.nextAssault = (index < 9 ? 330 : (285-part*85)*1.15)*pace*(opening === 'boom' ? 1.2 : opening === 'rush' ? .85 : 1);
    if (b.tempo.fair) this.nextWave *= opening === 'boom' ? 1.5 : 1;
    this.nextDraft = b.tempo.heat;
    // Nobody waits any longer in the last battle.
    if (type === 'final') { this.nextWave = 45; this.nextSortie = 30; this.nextAssault = 110; }
  }

  // How often it does things, compared to the start. Supplies set the pace.
  get drive() { return 1+this.drafts*.07; }
  // The same for its operations. Somebody who pays for his own army grows
  // bolder as the match goes on.
  get pace() { return this.b.tempo.fair ? 1+Math.min(.5,this.b.time/1500) : this.drive; }

  get clocks() {
    return [this.wave,this.choice,this.nextWave,this.nextSortie,this.nextAssault,this.nextScout,this.drafts,Math.min(1e9,this.nextDraft),this.stream,this.sorties,this.rounds,
      this.doctrine,this.turns,this.review,...this.tally,...this.ploys.state];
  }
  // Matches saved before there were clocks for everything begin with a pause.
  set clocks(list: number[]) {
    const {time} = this.b, [wave,choice,next,sortie = time+30,assault = Math.max(this.nextAssault,time+75),scout = time+15,drafts = 0,draft = this.nextDraft,stream = 0,sorties = 0,rounds = 0,doctrine = 0,turns = 0,review = 0,kills = 0,losses = 0,...ploys] = list;
    Object.assign(this,{ wave, choice, nextWave:next, nextSortie:sortie, nextAssault:assault, nextScout:scout, drafts, nextDraft:draft, stream, sorties, rounds, doctrine, turns, review, tally:[kills,losses] });
    this.ploys.state = ploys;
  }

  // One step of the battle. It thinks as quickly as its hands can follow, one
  // thing after another, and each part of a round looks up one way across the
  // map at most. So no picture ever has to wait for it, and nothing it does
  // happens all at once.
  beat() {
    const {b,hands} = this;
    // Its eyes are open even while its hands are busy.
    if (b.tick%15 === 1) this.intel.observe();
    hands.beat();
    if (!hands.free || !b.secured && (b.field.sea && this.navy.beat() || this.drill.beat() || this.flies && this.sky.beat() || this.lifts && this.rotors.beat())) return;
    if (!this.round && b.tick >= this.due) { this.round = this.think(); this.due = b.tick+b.ai.cadence; }
    if (this.round?.next().done) this.round = null;
  }
  // Out at sea the admiral sends the fighters, see navy.ts.
  private get flies() { const {b} = this; return b.tempo.fair && !b.field.sea; }
  // Helicopters have a commander of their own as well, as soon as there is one,
  // unless all of them are needed over a crate.
  lifts = false;
  private round: Generator<void> | null = null;
  private due = 0;

  private *think(): Generator<void> {
    const {b} = this;
    if (b.secured) return this.linger();
    mobilise(this);
    if (!this.lay.ready) yield* this.lay.study();
    if (b.hqs[1]) yield* this.lead(b.hqs[1]);
    else if (b.tempo.waves) besiege(this);
    else surge(this);
  }

  // Without a headquarters nobody plans anything any more. Whoever is left
  // falls back to the buildings that still stand.
  disband() { this.plots = []; this.scouts = []; this.party = []; this.lurkers = []; this.perched.clear(); this.lookout.cars = []; this.round = null; this.hands.rest(); }
  private linger() {
    const {b} = this, {works} = b;
    for (const a of b.actors) if (a.side === 1 && a.spec.speed && !a.guardPost && !a.order && !a.target && canCommand(a)) {
      const post = works.sort((p,q) => dist2(p,a)-dist2(q,a))[0];
      if (post && dist2(post,a) > 16**2) this.hands.order([a],post);
    }
  }

  // Whether troops can get from where they stand to a place at all. Ships only
  // have to come close enough to shell it, and there is always something to
  // shell in the harbour below the headquarters, however far inland that is.
  reaches(a: Actor, p: Point) {
    if (a.spec.air) return true;
    const ground = this.b.paths.of(a.kind);
    if (!isShip(a.kind)) return ground.linked(a,p) && (dist2(ground.snap(p),p) < 25 || !!this.b.hqs[0] && dist2(p,this.b.hqs[0]) < 25);
    const {hqs,field} = this.b;
    return dist2(ground.snap(p,a),p) < a.spec.range**2 || !!hqs[0] && !!field.moorings[0] && dist2(p,hqs[0]) < 25;
  }

  // Resistance engineers close the tracks behind the front with a few mines.
  private bury(army: Actor[]) {
    const {b} = this;
    if (b.factions[1] !== 'kc' || b.mines.filter(m => m.side === 1).length >= 4+b.ai.tech) return;
    const a = army.find(u => u.kind === 'sapper' && u.mines === CHARGES.sapper!.count && !u.order && !u.target && !u.digs.length);
    if (!a) return;
    // At a place it means to hold they go right into the gap.
    if (this.stand) {
      const g = this.stand.gate, ground = b.paths.of(a.kind), ahead = (i: number) => ground.snap({ x:g.x+(g.mouths[0].x-g.x)*(.25+.3*i), z:g.z+(g.mouths[0].z-g.z)*(.25+.3*i) },a);
      const spots = [0,1].map(ahead).filter(p => b.paths.of('abrams').open(p.x,p.z) && !b.mines.some(m => dist2(m,p) < 5**2));
      if (spots.length && dist2(a,g) < 130**2 && !this.intel.threat(g,24,6)) { a.digs.push(...spots); return; }
    }
    const home = b.hqs[1] ?? a, lane = b.field.lanes[(b.setup.seed+a.id) % b.field.lanes.length];
    const near = [...lane].sort((p,q) => dist2(p,home)-dist2(q,home))[0], ground = b.paths.of(a.kind);
    for (let i=0;i<2;i++) {
      const turn = (a.id*2.4+i*2.1), t = .35+.12*i;
      const p = ground.snap({ x:home.x+(near.x-home.x)*t+Math.sin(turn)*4.5, z:home.z+(near.z-home.z)*t+Math.cos(turn)*4.5 },a);
      if (dist2(p,home) > 100 && !b.mines.some(m => dist2(m,p) < 9)) a.digs.push(p);
    }
  }

  // A place on the player's half of the map that is worth being held for a
  // while: a crate nobody has got hold of yet, or where his troops were seen.
  // Whoever is there sees what comes, and cuts off those who are out alone.
  outpost(home: Point, target: Point, power: number): Point | null {
    const {b,intel} = this;
    if (this.wits.part < .08) return null;
    const middle = { x:home.x+(target.x-home.x)*.56, z:home.z+(target.z-home.z)*.56+((this.sorties%3)-1)*Z*.45 };
    const spots: Point[] = [...b.supplies.list.filter(c => c.known&2), ...intel.troops.filter(({at}) => dist2(at,target) > 48**2).map(({at}) => at), middle];
    return spots.find(p => dist2(p,target) > 48**2 && intel.threat(p,32) < power*.8 && this.toll([p]) < power*.4) ?? null;
  }

  near(p: Point, radius: number) { return dist2(p,this.b.field.homes[1]) < radius*radius; }

  // Sends a few to the crates of supplies somebody has come across, nearest
  // first, and enough of them to have it out with whoever is there. Returns
  // everybody on such an errand, so that nobody calls them away before the
  // crate is theirs.
  private forage(free: Actor[]) {
    const {b,intel,wits} = this, {fair} = b.tempo, out: Actor[] = [], idle = free.filter(a => (!a.order || fair && this.spare(a)) && !a.target && !a.cast && !a.spec.air && a.spec.group !== 4 && !a.digs.length && !isShip(a.kind) && !artillery(a.kind));
    let room = wits.crews+1;
    for (const c of [...b.supplies.list].sort((p,q) => dist2(p,b.field.homes[1])-dist2(q,b.field.homes[1]))) {
      if (!(c.known&2) || this.lookout.claims(c)) continue;
      const sent = free.filter(a => dist2(a.order ?? a,c) < REACH**2 && !a.target);
      if (sent.length) { out.push(...sent.slice(0,5)); room--; continue; }
      // Those around the player's base are left to the attack waves.
      if (room <= 0 || dist2(c,b.field.homes[0]) < 48**2) continue;
      const near = idle.filter(a => !out.includes(a) && dist2(a,c) < wits.walk**2 && dist2(b.paths.of(a.kind).snap(c,a),c) < 9).sort((x,y) => dist2(x,c)/x.spec.speed**2-dist2(y,c)/y.spec.speed**2);
      const need = intel.threat(c,30)*1.15, team: Actor[] = [];
      let sum = 0;
      for (const a of near) { if (team.length > 1 && sum >= need || team.length > 4) break; team.push(a); sum += strength(a); }
      if (!team.length || sum < need) continue;
      this.hands.order(team,c);
      out.push(...team);
      room--;
    }
    return out;
  }

  // Crates that come down one by one are a race. Most of the army does nothing
  // else. It waits a little way behind the middle of the map, sets out
  // together as soon as a place is marked, has it to itself or fights for it,
  // and goes on to the next one from there. Against more than it can take on
  // it stays back until it has grown, or goes for the crates nobody guards.
  // Close to the end everybody goes.
  private party: Actor[] = [];
  private shy = 0;
  private bold = false;
  private contend(drops: Drops, free: Actor[]) {
    const {b,intel} = this, {state:s} = drops, {grade:index} = this.wits, home = b.field.homes[1], [camp,rear] = drops.camps;
    const target = b.goal.type === 'supply' ? b.goal.crates : 0, last = Math.max(...b.score) >= target-4;
    // Those who can take it, and gunships over their heads.
    const able = free.filter(a => !a.cast && !a.digs.length && a.spec.group !== 4 && !isAA(a.kind) && a.hp > a.spec.hp*.3 && (a.spec.group === 3 || drops.takes(a)));
    this.party = this.party.filter(a => able.includes(a));
    const behind = Math.max(0,b.score[0]-b.score[1]-1), share = last || behind > 2 ? 1 : Math.min(.9,.6+index*.012), want = force(able)*share;
    let sum = force(this.party);
    for (const a of able.filter(a => !this.party.includes(a)).sort((p,q) => Number(p.spec.group === 3)-Number(q.spec.group === 3) || dist2(p,camp)-dist2(q,camp))) {
      if (sum >= want) break;
      sum += strength(a);
      this.party.push(a);
    }
    const go = (units: Actor[], p: Point, gap: number, rush = false) => {
      const late = units.filter(a => !(a.order && dist2(a.order.center ?? a.order,p) < 4) && (rush || !(a.target && dist2(a,p) < 20**2)) && (a.order || dist2(a,p) > gap**2));
      if (late.length) this.hands.order(late,p,null,rush);
    };
    // Whoever is still coming up joins the others behind the line, a good way
    // behind it while the player's army is the stronger one.
    const swift = b.factions[1] === 'kc', known = Math.max(intel.threat(s,45,40),intel.afield(45)*.75)*(1-Math.min(.5,behind*.08)), post = this.shy || known > sum ? rear : camp;
    const up = this.party.filter(a => dist2(a,post) < 20**2 || dist2(a,camp) < 20**2 || dist2(a,s) < 42**2), coming = this.party.filter(a => !up.includes(a));
    go(coming,post,16);
    if (!s.live) { if (post === rear && !this.bold) go(up,post,16); return this.party; }
    // How long it takes to see the mark.
    if (b.time < s.at-WARNING+Math.max(0,6-index*.25)) return this.party;
    if (b.time > this.shy) this.shy = 0;
    const crew = up.filter(a => a.spec.air || drops.within(a)), there = crew.filter(a => dist2(a,s) < 34**2), own = force(crew), threat = intel.threat(s,30,8);
    const hunted = there.some(a => a.target || b.time-a.lastHit < 3);
    if (!last && there.length && threat > Math.max(400,force(there)*2) && (swift || !hunted)) {
      // More than they can handle. The League is too slow to get away from
      // a fight once it is in one, so it stands its ground.
      this.shy = b.time+10;
      this.bold = false;
      go(there,rear,16,true);
      return this.party;
    }
    // One strong column, or nobody: a few at a time only feed the player's
    // army. As long as that is the stronger one, two quick ones try to get
    // hold of what lies there unguarded. Once on its way it does not turn back
    // for a trifle.
    const bold = this.bold = last || (this.bold ? own > known*.5 : own > known*(swift ? .8 : .9) && own > sum*(swift ? .55 : .7));
    const team = bold || hunted && !this.shy ? crew : threat > 0 || this.shy || !swift && intel.threat(s,45,40) > 0 ? [] : crew.filter(a => !a.spec.air && !a.target).sort((p,q) => Math.sqrt(dist2(p,s))/p.spec.speed-Math.sqrt(dist2(q,s))/q.spec.speed).slice(0,2);
    // Two in the ring are enough, the others may stand around it.
    const held = team.filter(a => !a.spec.air && dist2(a,s) < (SITE_RADIUS-1)**2).length > 1;
    // Whoever has nothing to shoot at closes in on those who fight for it,
    // or on where the shots come from.
    const foes = !swift && team.length > 2 ? b.actors.filter(u => !u.side && alive(u) && seenBy(u,1) && dist2(u,s) < 34**2) : [], {struck} = this;
    const shot = !swift && !foes.length && struck && struck.until > b.time && alive(struck.foe) && dist2(struck,s) < 40**2 ? struck : null;
    const spare = team.filter(a => !a.target && dist2(a,s) < 40**2 && (!held || dist2(a,s) > (SITE_RADIUS-1)**2 || foes.length > 2)), parties = new Map<Actor,Actor[]>();
    if (foes.length) for (const a of spare) {
      const foe = foes.filter(u => canHit(a,u)).sort((p,q) => dist2(p,a)-dist2(q,a))[0];
      if (foe && a.order?.focus !== foe) parties.set(foe,[...parties.get(foe) ?? [],a]);
    } else if (shot) this.hands.order(spare.filter(a => canHit(a,shot.foe) && !(a.order && dist2(a.order,shot) < 14**2)),shot);
    const rush = [...parties].sort((p,q) => q[1].length-p[1].length).slice(0,2+Math.round(this.wits.part*4));
    for (const [foe,party] of rush) this.hands.order(party,foe,foe);
    go(foes.length || shot ? team.filter(a => !spare.includes(a)) : team,s,held && bold ? 24 : SITE_RADIUS-2);
    if (!bold) go(crew.filter(a => !team.includes(a) && !(dist2(a,s) < 34**2 && !threat)),post,16);
    return this.party;
  }

  // A flag pays for itself within a minute or two. The one that costs the
  // least to take comes first, and it takes as many as that needs, with some to
  // spare if there are any. They close up in front of it, go in together and
  // are led to the end, see `direct`. Whoever is done with one flag goes on to
  // the next from there.
  private conquer(army: Actor[]) {
    const {b,intel} = this, home = b.field.homes[1], skill = Math.min(1,this.wits.skill), vital = b.goal.type === 'hold';
    const birds = this.lifts ? army.filter(a => a.spec.group === 3) : [];
    const under = this.plots.filter(p => p.tactic === 'seize'), sites = b.relays.filter(r => r.owner !== 1 && !under.some(p => dist2(p.columns[0].goal,r) < 4));
    if (!sites.length || b.time < mix(60,16,skill) || !vital && this.sky.pinned || this.saving && sites.length < b.relays.length || under.length > Math.floor(this.wits.part*1.6)+Number(vital)) return false;
    const able = army.filter(a => a.spec.gun && !a.cast && !a.target && !a.digs.length && a.spec.group !== 4 && !this.perched.has(a) && !isShip(a.kind) && !isAA(a.kind) && (this.spare(a) || !a.order));
    if (able.length < 2) return false;
    let best: { squad: Actor[]; r: Relay; cost: number } | null = null;
    for (const r of sites) {
      // The keepers of a flag are there from the start and hardly a secret.
      // What the player has left behind is, unless somebody has been there.
      const held = r.guards.filter(alive), left = r.owner === 0 && !intel.watched(r,30,60) ? 160+b.time*.5 : 0;
      const need = (1-this.duty.urge*.25)*Math.max(130,force(held)*mix(1.4,1.2,skill)+Math.max(left,intel.threat(r,34)*1.15));
      // Rifles are not much use against tanks.
      const use = (a: Actor) => strength(a)*(held.length ? Math.min(1.1,.45+held.reduce((n,u) => n+suits(a.kind)[u.spec.group],0)/held.length/110) : 1);
      const fly = !birds.length || !this.sky.hostile;
      const worth = able.map(a => [a,use(a),Math.sqrt(dist2(a,r))] as const).filter(([a,n]) => n > 0 && (fly || a.spec.group !== 3) && this.reaches(a,r)).sort((p,q) => q[1]/q[0].spec.cost*90-q[2]*.4-(p[1]/p[0].spec.cost*90-p[2]*.4));
      const squad: Actor[] = [];
      let sum = 0;
      for (const [a,n] of worth) { if (sum > need*1.3 && squad.length > 1) break; squad.push(a); sum += n; }
      // Somebody who means to dig in out there begins with the one in the middle.
      const cost = need*.1+Math.sqrt(dist2(r,home))*(this.brain.opening === 'creep' && b.time < 300 ? .25 : .7)+Math.sqrt(dist2(r,middle(squad.length ? squad : able)))*.4;
      // A few helicopters do not go by themselves.
      if (birds.length && squad.length < 3 && squad.every(a => a.spec.air)) continue;
      if (sum >= need && squad.length > 1 && (!best || cost < best.cost)) best = { squad, r, cost };
    }
    if (!best) return false;
    const {squad,r} = best, from = middle(squad), way = Math.sqrt(dist2(from,home)) < 60 ? this.lane(0,r) : [];
    const plot: Plot = { tactic:'seize', stage:'march', until:0, size:squad.length, rally:[], columns:[{ units:squad, way:way.filter(p => dist2(p,r) < dist2(from,r) && dist2(p,from) < dist2(from,r)).slice(0,1), goal:{ x:r.x, z:r.z } }] };
    this.approach(plot,from);
    this.plots.push(plot);
    this.march(plot);
    return true;
  }

  // Long-range units keep watch from high ground: on the hills near the base
  // and, once it knows better, on those that look down on the place where its
  // army gathers and on a narrow place it holds. They stay up there, and get
  // out before they are overrun.
  private perch(army: Actor[]) {
    const {b,intel,lay,wits} = this, [target,home] = b.field.homes, {perched} = this;
    for (const [a,h] of perched) if (!alive(a) || !a.order && b.time-a.movedAt > 8 && dist2(a,h) > (h.radius+4)**2 || h.mound?.broken) perched.delete(a);
    if (b.time < 80) return;
    for (const h of new Set(perched.values())) {
      const crew = [...perched].filter(([,at]) => at === h).map(([a]) => a), danger = intel.threat(h,26,6);
      if (danger < force(b.actors.filter(a => a.side === 1 && alive(a) && dist2(a,h) < 30**2))*1.8+150) continue;
      for (const a of crew) perched.delete(a);
      this.shunned.set(h,b.time+45);
      this.hands.order(crew,this.camp,null,true);
      return;
    }
    // What there is to fire at from up there: the place, and what it is worth.
    // The hills at home are for whoever has nothing else to do. A handful of men
    // are needed for the flags.
    const marks: [p: Point, worth: number][] = !wits.craft ? [] : [
      ...this.stand ? [[this.stand.gate,5] as [Point, number]] : [], ...this.camp === home ? [] : [[this.camp,2] as [Point, number]],
    ];
    const free = army.filter(a => (!a.order || this.spare(a)) && !a.target && !a.cast && !a.digs.length && !a.spec.air && !isShip(a.kind) && !perched.has(a) && a.spec.gun && a.spec.range >= 6*CELL && !isAA(a.kind));
    // The fight is over, and so is their time up there.
    const done = [...perched].filter(([a,h]) => dist2(h,home) > 80**2 && !a.target && b.time-a.lastHit > 6 && !this.plots.some(p => p.columns.some(c => c.units.includes(a))) && !marks.some(([p]) => dist2(p,h) < (a.spec.range*1.1+6)**2)).map(([a]) => a);
    if (done.length) { for (const a of done) perched.delete(a); this.hands.order(done,this.camp); return; }
    const share = Math.floor(army.length*.14), room = Math.max(2,share), up = (h: Height) => [...perched.values()].filter(at => at === h).length;
    let best: { a: Actor; h: Height; worth: number } | null = null;
    for (const h of lay.heights) {
      const back = Math.sqrt(dist2(h,home)), crew = up(h);
      if (h.mound?.broken || b.time < (this.shunned.get(h) ?? 0) || crew > (h.radius > 6 ? 2 : 1)) continue;
      const near = perched.size < share && !!h.mound && back < 80 && back < Math.sqrt(dist2(h,target)), on = perched.size < room && dist2(h,target) > 62**2 && intel.threat(h,22,10) < 250 ? marks.map(([p,n]) => [Math.sqrt(dist2(p,h)),n]) : [];
      if (!near && !on.length) continue;
      for (const a of free) {
        const far = Math.sqrt(dist2(a,h));
        if (far > 150 || near && !on.length && a.order) continue;
        // From the top a gun reaches a tenth farther.
        const n = Math.max(near && crew < 2 ? 1 : 0,...on.map(([d,n]) => d < a.spec.range*1.1+3 ? n : 0)), worth = n && n*30+a.spec.range*.8+(a.spec.group ? 12 : 0)-far*.4-crew*12-back*.05;
        if (n && worth > 0 && (!best || worth > best.worth) && this.reaches(a,h)) best = { a, h, worth };
      }
    }
    if (best) this.climb(best.a,best.h,target);
  }
  // The guns of an attack go up the hills that look down on where it is going.
  private crown(plot: Plot) {
    const {b,intel,lay,perched} = this;
    if (this.wits.craft < 2 || minor(plot) && plot.tactic !== 'seize') return;
    for (const c of plot.columns) {
      const guns = c.units.filter(a => a.spec.gun && !a.spec.air && !isShip(a.kind) && !isAA(a.kind) && !a.cast && !a.digs.length && a.spec.range >= 8*CELL), most = Math.ceil(c.units.length*.3);
      if (guns.length < 2 || c.units.filter(a => perched.has(a)).length >= most) continue;
      let best: { a: Actor; h: Height; worth: number } | null = null;
      for (const h of lay.heights) {
        const far = Math.sqrt(dist2(h,c.goal)), crew = [...perched.values()].filter(at => at === h).length;
        if (far < 12 || crew > (h.radius > 6 ? 2 : 1) || h.mound?.broken || b.time < (this.shunned.get(h) ?? 0) || intel.threat(h,12,12)) continue;
        for (const a of guns) {
          const way = Math.sqrt(dist2(a,h)), worth = a.spec.range-far*.3-way*.6-crew*6;
          if (perched.has(a) || far > a.spec.range*1.1+2 || way > (a.spec.range > 13*CELL ? 42 : 15) || way > Math.sqrt(dist2(a,c.goal))+6 || best && worth <= best.worth || !this.reaches(a,h)) continue;
          best = { a, h, worth };
        }
      }
      if (best) { this.climb(best.a,best.h,c.goal); return; }
    }
  }
  // A little to the front of the top, turned towards the enemy, and not all in
  // the same place.
  climb(a: Actor, h: Height, mark: Point, n = -1) {
    const {perched} = this, guard = n >= 0;
    if (!guard) n = [...perched.values()].filter(at => at === h).length;
    const d = Math.sqrt(dist2(h,mark)) || 1, u = (mark.x-h.x)/d, v = (mark.z-h.z)/d;
    const r = h.radius*.4, s = h.mound ? n%2 ? r*1.3 : n ? -r*1.3 : 0 : (n-.5)*4, at = (k: number) => ({ x:h.x+u*r*k-v*s, z:h.z+v*r*k+u*s });
    this.hands.order([a],at(-1),null,false,([a]) => {
      if (a.order) a.order.route = [at(1)];
      a.crest = this.wits.craft > 0;
    });
    if (!guard) perched.set(a,h);
  }
  // Heights its men have been driven from, until when.
  private readonly shunned = new Map<Height, number>();

  // Where it means to stop an army it cannot beat in the open, until when.
  private stand: { gate: Gate; until: number } | null = null;
  // The stronger army is on its way. A narrow place between it and the base is
  // worth as many men again, so everybody who is free goes there. Against far
  // too many they stay behind the guns at home.
  private bar(army: Actor[], home: Point, target: Point) {
    const {b,intel,lay} = this;
    if (this.wits.craft < 4 || !b.tempo.fair || b.time < 120) return;
    const men = army.filter(a => a.spec.gun && !a.spec.air && !isShip(a.kind) && a.spec.group !== 4 && !a.cast && !a.digs.length && !this.perched.has(a)), own = force(men);
    if (this.stand && b.time > this.stand.until) {
      const post = this.stand.gate.mouths[1];
      this.stand = null;
      this.hands.order(men.filter(a => !a.target && dist2(a,post) < 26**2),this.camp,null,true);
      return;
    }
    const host = intel.troops.filter(({a,at}) => !a.spec.air && a.spec.gun && b.time-at.time < 25 && dist2(at,target) > 60**2), out = host.reduce((n,{a}) => n+strength(a),0);
    if (out > 700 && own > 300 && out > own*1.15 && out < own*2.6) {
      const mid = { x:host.reduce((n,{at}) => n+at.x,0)/host.length, z:host.reduce((n,{at}) => n+at.z,0)/host.length }, way = Math.sqrt(dist2(mid,home));
      // As long as it stays on its own side nobody goes to meet it.
      const gate = way > Math.sqrt(dist2(mid,target))*1.1 ? undefined : lay.gates.filter(g => {
        const back = Math.sqrt(dist2(g,home));
        return back > 62 && back < way-14 && back < Math.sqrt(dist2(g,target))*1.25 && back+Math.sqrt(dist2(g,mid)) < way*1.18 && !intel.threat(g.mouths[1],20,8);
      }).sort((p,q) => dist2(q,home)-dist2(p,home))[0];
      if (gate) this.stand = { gate, until:b.time+40 };
    }
    if (!this.stand) return;
    const post = this.stand.gate.mouths[1], late = men.filter(a => !a.target && dist2(a,post) > 17**2 && !(a.order && dist2(a.order.center ?? a.order,post) < 9));
    if (late.length > 1) this.hands.order(late,post);
  }

  // Men of the Resistance who lie in wait among the trees beside a road the
  // player has been seen on. Nobody sees them until they fire. They go back to
  // the others after a while, or when too many come.
  private lurkers: { men: Actor[]; at: Hide; until: number }[] = [];
  private nextLurk = 100;
  private lurk(free: Actor[]) {
    const {b,intel,lay,wits} = this, [target,home] = b.field.homes;
    if (wits.craft < 3 || b.factions[1] !== 'kc') return [];
    this.lurkers = this.lurkers.filter(l => {
      l.men = l.men.filter(a => alive(a) && free.includes(a));
      if (!l.men.length) return false;
      if (b.time < l.until && intel.threat(l.at,26,4) < force(l.men)*3.5) return true;
      this.hands.order(l.men,this.camp,null,true);
      return false;
    });
    if (b.time > this.nextLurk && !this.saving && this.lurkers.length < (wits.craft > 3 ? 2 : 1)) {
      this.nextLurk = b.time+14;
      const seen = intel.troops.filter(({a,at}) => !a.spec.air && b.time-at.time < 50).map(({at}) => at);
      const worth = (h: Hide) => {
        const back = Math.sqrt(dist2(h,home)), on = Math.sqrt(dist2(h,target));
        if (on < 70 || back > on*1.5 || this.lurkers.some(l => dist2(l.at,h) < 30**2) || intel.threat(h,24,15)) return -1;
        return seen.filter(p => dist2(p,h.watch) < 55**2).length*.5+(b.relays.some(r => r.owner === 1 && dist2(r,h) < 40**2) ? 1.5 : 0)+(h.roads.length-1)*.5+((b.setup.seed+this.sorties*3+Math.round(h.x))%7)/7+1;
      };
      const at = lay.hides.map(h => [h,worth(h)] as const).filter(([,n]) => n > 0).sort((p,q) => q[1]-p[1])[0]?.[0];
      const men = at ? free.filter(a => (a.kind === 'rifleman' || a.kind === 'b41') && this.spare(a) && !a.target && !this.perched.has(a) && this.reaches(a,at)).sort((p,q) => Number(q.kind === 'b41')-Number(p.kind === 'b41') || dist2(p,at)-dist2(q,at)).slice(0,3) : [];
      if (at && men.length > 1 && free.length > men.length*4) {
        this.hands.order(men,at);
        this.lurkers.push({ men, at, until:b.time+Math.sqrt(dist2(men[0],at))/men[0].spec.speed+75 });
      }
    }
    return this.lurkers.flatMap(l => l.men);
  }

  // Opens a gap on the player's side of the map that only a few rocks keep
  // closed. Columns find their own way through it from then on.
  private breach(free: Actor[]) {
    const {b,intel,lay} = this, [target,home] = b.field.homes;
    if (this.wits.craft < 5 || b.time < 160 || b.actors.some(a => a.side === 1 && a.digs.some(p => p.rock) && alive(a))) return;
    const able = free.filter(a => (a.kind === 'sapper' || a.kind === 'seal') && a.mines && !a.digs.length && !a.target && !a.cast);
    if (!able.length) return;
    for (const p of lay.plugs) {
      if (lay.open(p) || dist2(p,target) > dist2(p,home) || intel.threat(p,30,40) > 150 || b.mines.some(m => m.rock && !m.blown && dist2(m,p) < 12**2)) continue;
      const a = able.sort((u,v) => dist2(u,p)-dist2(v,p))[0], left = p.rocks.filter(r => b.land.ridges.includes(r)), spot = b.beside(a,left[left.length>>1]);
      if (!spot || this.toll([a,spot]) > 300) continue;
      b.assign(a,spot);
      this.hands.tap(a);
      return;
    }
  }

  private *lead(hq: Actor): Generator<void> {
    const {b} = this, {ai} = b, [target,home] = b.field.homes;
    this.pitch(home,target);
    this.lifts = this.flies && !b.drops && this.rotors.size > 0;
    yield* manage(this,hq);
    for (const a of b.actors) if (a.side === 1 && a !== b.prize && loaded(a)) {
      const mark = bullseye(this,a);
      if (mark && !cast(b,a,mark)) this.hands.tap(mark);
    }
    bombard(this);
    yield;
    // Whoever is being patched up is left alone.
    const {drill} = this, fit = () => b.actors.filter(a => a.side === 1 && a.spec.speed && !a.spec.launcher && !a.guardPost && canCommand(a) && !drill.resting(a));
    for (const p of [...this.plots]) {
      if (!this.direct(p,fit())) { this.ploys.judge(p); this.plots = this.plots.filter(q => q !== p); }
      yield;
    }
    const busy = new Set(this.plots.flatMap(p => p.columns.flatMap(c => c.units))), free = () => fit().filter(a => !busy.has(a));
    yield* this.explore(free);
    for (const s of this.scouts) busy.add(s.a);
    this.lookout.watch();
    for (const a of this.lookout.send(free(),home)) busy.add(a);
    yield;
    for (const a of b.drops ? this.contend(b.drops,free()) : this.forage(free())) busy.add(a);
    yield;
    if (this.lifts) for (const a of this.rotors.out(free())) busy.add(a);
    if (b.field.sea && b.tempo.fair && b.paths.linked) { for (const a of this.navy.shore(fit(),busy)) busy.add(a); this.navy.sortie(free()); }
    for (const p of this.plots) if (p.tactic === 'broadside') for (const a of p.columns[0].units) busy.add(a);
    // The fighters have somebody of their own to send them.
    const ground = (l: Actor[]) => this.flies ? l.filter(a => a.spec.group !== 4) : l;
    if (this.defend(ground(fit()),ground(free()))) { if (this.flies) this.sky.hunt(free()); return; }
    for (const a of this.duty.tend(free().filter(a => !this.perched.has(a)))) busy.add(a);
    yield;
    for (const a of this.lurk(free())) busy.add(a);
    if (b.tempo.fair) for (const a of this.warden.tend(free().filter(a => !this.perched.has(a)))) busy.add(a);
    yield;
    // Shelled from out of sight, some of the army at home go to where it came
    // from.
    const {struck} = this;
    let army = free();
    if (struck && struck.until > b.time && alive(struck.foe) && this.near(struck,72) && !army.some(a => a.order && dist2(a.order,struck) < 14**2)) {
      const party = army.filter(a => this.near(a,46) && !a.target && canHit(a,struck.foe) && a.spec.group !== 4 && this.reaches(a,struck));
      const enough = Math.max(400,this.intel.threat(struck,20)*1.8);
      let sum = 0;
      this.hands.order(party.sort((p,q) => dist2(p,struck)-dist2(q,struck)).filter(a => sum < enough && !!(sum += strength(a))),struck);
    }
    if (b.field.sea && b.tempo.fair) { this.navy.strike(army); this.navy.sow(army); }
    else if (this.flies) this.sky.hunt(army);
    // Nobody stays out there by himself where bombers look for him.
    if (b.goal.type !== 'hold' && this.sky.pinned) this.hands.order(army.filter(a => !a.spec.air && !isShip(a.kind) && !a.target && !a.cast && !a.digs.length && !a.order?.rush && !this.near(a,58)),home,null,true);
    this.bar(army,home,target);
    this.bury(army);
    this.perch(army);
    this.breach(army);
    this.rouse(army);
    yield;
    if (b.time > 22 - ai.tech*2 && this.conquer(free())) return;
    // Helicopters nobody needs at a flag have somebody of their own to send them.
    if (this.lifts) { for (const a of this.rotors.lead(free())) busy.add(a); yield; }
    // Whoever came through an attack and has nothing left to shoot at goes on
    // to the heart of the base. Those who took a flag stay there.
    army = this.lifts ? free().filter(a => a.spec.group !== 3) : free();
    // Whoever is done at a flag and not needed there comes back for the next
    // attack.
    if (b.tempo.fair) this.hands.order(army.filter(a => !a.order && !a.target && !a.cast && !a.digs.length && a.spec.group !== 4 && !isShip(a.kind) && b.time-Math.max(a.movedAt,a.lastFire) > 5 && !this.near(a,60) && !this.perched.has(a) &&
      dist2(a,this.camp) > 34**2 && b.relays.some(r => dist2(r,a) < (SITE_RADIUS+14)**2)),this.camp);
    const strays = army.filter(a => !a.order && !a.target && !a.cast && a.spec.group !== 4 && dist2(a,home) > dist2(a,target) && b.time-a.movedAt > 4 &&
      !this.perched.has(a) && dist2(a,this.camp) > 44**2 && !b.relays.some(r => dist2(r,a) < (SITE_RADIUS+4)**2) && this.reaches(a,target));
    // One by one they would only be shot. Somebody who knows better has them
    // come back to go again with all the others.
    if (strays.length) { if (b.tempo.fair && this.wits.part > .1 && force(strays) < this.odds(target)*.8) this.hands.order(strays,this.camp,null,true); else this.charge(strays,target); }
    yield;
    const rest = () => this.lifts ? free().filter(a => a.spec.group !== 3) : free();
    this.harass(rest(),home,target);
    yield;
    // They count for a large attack, whoever leads them there.
    this.plan(this.lifts ? [...rest(),...fit().filter(a => a.spec.group === 3)] : free(),home,target);
  }

  // Nobody stands about with an order he cannot carry out. After a while he
  // gets it once more, and then forgets about it and goes back to the others.
  private readonly balks = new WeakMap<Actor, number>();
  private rouse(army: Actor[]) {
    const {b,balks} = this;
    let room = 4;
    for (const a of army) {
      if (!a.order || a.target || a.digs.length || a.spec.group === 4 || a.wading || b.time-Math.max(a.movedAt,a.lastFire,a.lastHit) < 9) { if (a.order && b.time-a.movedAt < 1) balks.delete(a); continue; }
      if (room-- <= 0) return;
      const n = (balks.get(a) ?? 0)+1, {x,z,center} = a.order;
      balks.set(a,n);
      if (n < 3) this.hands.order([a],center ?? {x,z},a.order.focus,a.order.rush);
      else { balks.delete(a); a.order = a.next = a.detour = null; if (!this.near(a,40)) this.hands.order([a],b.field.homes[1],null,true); }
    }
  }

  // One or two quick units on their way round the map, past the flags and
  // round the player's base. They turn back as soon as they are fired on, and
  // what they saw decides what is trained and where the next attack goes.
  private *explore(free: () => Actor[]): Generator<void> {
    const {b,intel} = this, {grade:index} = this.wits, [target,home] = b.field.homes, idle = free();
    this.scouts = this.scouts.filter(s => {
      const {a} = s;
      if (!alive(a) || !canCommand(a)) { this.nextScout = Math.max(this.nextScout,b.time+25); return false; }
      if (s.back) return !!a.order && !this.near(a,34);
      // Keepers of a flag on the way are no reason to give up.
      const hot = a.hp < a.spec.hp*.55 || dist2(a,target) < 76**2 && (b.time-a.lastHit < 1.5 || intel.threat(a,11) > strength(a)*2.5);
      if (!hot && a.order) return true;
      this.hands.order([a],{ x:home.x+16*b.field.facing(1), z:home.z },null,true);
      s.back = true;
      return true;
    });
    if (b.time < this.nextScout || this.sky.pinned || this.scouts.length > Number(index > 20 || b.time > 420)+Number(this.wits.part > .75)) return;
    const quick = idle.filter(a => (!a.order || this.spare(a)) && !a.target && !a.digs.length && a.spec.cost < (b.paths.linked ? 200 : 230) && a.spec.group !== 4 && !artillery(a.kind) && !isAA(a.kind) && this.near(a,56) && this.reaches(a,target));
    const a = quick.sort((p,q) => q.spec.speed-p.spec.speed)[0];
    if (!a || idle.length < 3) return;
    // Half way round, from one side this time and from the other the next.
    const face = b.field.facing(0), turn = this.rounds%2 ? -1 : 1, ground = b.paths.of(a.kind);
    const ring = [-1.15,-.35,.45,1.2].map(part => ({ x:target.x+Math.cos(part)*RING*face, z:clamp(target.z+Math.sin(part)*RING*turn,5-Z,Z-5) }));
    const stops: Point[] = [];
    const flags = b.relays.filter(r => r.owner !== 1 && dist2(r,home) > 30**2 && !r.guards.some(alive)).sort((p,q) => dist2(p,home)-dist2(q,home));
    if (flags.length && this.rounds%2) stops.push(flags[this.rounds%flags.length]);
    else {
      // Wide of the posts in the middle of the map, on whichever way is held
      // the least. With every way closed it waits for the army to clear one.
      const ways: { p: Point; risk: number }[] = [];
      for (const n of [turn,-turn,turn*.55,-turn*.55,0]) {
        yield;
        const p = ground.snap({ x:(home.x+target.x)/2, z:(Z-9)*n },a);
        ways.push({ p, risk:(yield* this.risk(a,[p,ring[0]]))+Math.abs(n-turn)*.5 });
      }
      if (!alive(a) || a.target) return;
      ways.sort((p,q) => p.risk-q.risk);
      if (ways[0].risk > 5 && b.time < 210) { this.nextScout = b.time+15; return; }
      stops.push(ways[0].p);
    }
    stops.push(...ring);
    const way = stops.map(p => ground.snap({ x:clamp(p.x,5-X,X-5), z:p.z },a)).filter(p => dist2(p,target) > (RING-9)**2);
    if (!way.length) return;
    this.hands.order([a],way[0],null,true,([u]) => { if (u.order) u.order.route = way.slice(1); });
    this.scouts.push({ a, back:false });
    this.rounds++;
    this.nextScout = b.time+Math.max(20,(66-index*.5)*this.brain.watch/this.pace);
  }

  // How much of a journey is under the guns of the posts along it, in steps.
  private *risk(a: Actor, way: readonly Point[]): Generator<void, number> {
    const {b} = this, ground = b.paths.of(a.kind), posts = b.actors.filter(u => u.side === GUARD && alive(u) && u.spec.gun);
    let at: Point = a, n = 0;
    for (const [i,goal] of way.entries()) {
      if (i) yield;
      for (let legs = 0; legs < 24 && dist2(at,goal) > 9; legs++) {
        const next = a.spec.air ? goal : ground.waypoint(at,goal), steps = next ? Math.ceil(Math.sqrt(dist2(at,next))/5) : 0;
        if (!next || !steps) break;
        for (let i = 1; i <= steps; i++) {
          const p = { x:at.x+(next.x-at.x)*i/steps, z:at.z+(next.z-at.z)*i/steps };
          if (posts.some(u => dist2(u,p) < grip(u)**2)) n++;
        }
        at = next;
      }
    }
    return n;
  }

  // Sends as many as it takes against whoever is in the base. Says whether
  // that is everybody.
  private defend(all: Actor[], army: Actor[]) {
    // A yard or a power station at the edge of the base is a part of it, and
    // ships reach it from farther away than anybody else.
    const {b,fray} = this, yard = b.actors.filter(w => w.side === 1 && w.spec.size && !w.guardPost && alive(w) && !this.near(w,34)), foes = b.actors.filter(a => !a.side && this.intel.noticed(a) && (this.near(a,isShip(a.kind) ? 62 : 44) || this.near(a,90) && yard.some(w => dist2(w,a) < 24**2)));
    if (!foes.length) {
      // Beaten off. The player's army is at its weakest right now.
      if (fray.force > 700 && b.time-fray.time > 3) {
        if (b.time-fray.time < 25 && army.length > 5) { this.nextWave = Math.min(this.nextWave,b.time); this.riposte = b.time+15; }
        fray.force = 0;
      }
      return false;
    }
    const danger = Math.max(150,force(foes)), near = all.filter(a => this.near(a,62) || foes.some(f => dist2(a,f) < 40**2));
    fray.force = Math.max(fray.force,danger);
    fray.time = b.time;
    let sum = force(near.filter(a => a.order?.focus || a.target));
    // One order for those on the ground and one for whatever is in the sky.
    const gap = (a: Actor) => Math.min(...foes.map(f => dist2(a,f)));
    for (const air of [false,true]) {
      const them = foes.filter(f => f.spec.air === air);
      if (!them.length) continue;
      const party: Actor[] = [], at = them.sort((p,q) => dist2(p,b.field.homes[1])-dist2(q,b.field.homes[1]))[0];
      // Helicopters leave those to the others who have brought batteries along.
      const birds = this.lifts ? near.filter(a => a.spec.group === 3) : [], fly = !birds.length || this.rotors.dares(birds,at);
      for (const a of near.filter(a => !a.order?.focus && !a.target && (fly || a.spec.group !== 3) && !(a.order && dist2(a.order,at) < 12**2)).sort((p,q) => gap(p)-gap(q))) {
        if (sum > danger*2) break;
        if (!canHit(a,at)) continue;
        sum += strength(a);
        party.push(a);
      }
      this.hands.order(party,at);
    }
    // More than those at home can deal with. The small parties come back. A
    // fleet on its way to his headquarters does not: with his army up here it
    // has never been easier to win.
    if (sum < danger && this.wits.part > .15) for (const p of this.plots.filter(p => minor(p) && p.tactic !== 'broadside' && p.stage !== 'muster')) { this.retreat(p); this.plots = this.plots.filter(q => q !== p); }
    return sum < danger*2;
  }
  riposte = 0;
  // Where the army gathers: at home, or behind the flag that lies the farthest
  // forward of those it holds. Nobody walks all the way back only to set out
  // again.
  camp: Point = { x:0, z:0 };
  private pitch(home: Point, target: Point) {
    const {b,intel} = this;
    this.camp = this.stand ? this.stand.gate.mouths[1] : home;
    if (this.stand || !b.tempo.fair || !b.paths.linked) return;
    const far = dist2(home,target)*.8, flag = b.relays.filter(r => r.owner === 1 && dist2(r,target) < far && dist2(r,target) > 80**2 && !intel.threat(r,42,10)).sort((p,q) => dist2(p,target)-dist2(q,target))[0];
    if (!flag) return;
    const d = Math.sqrt(dist2(flag,home)) || 1, p = b.paths.of('abrams').snap({ x:flag.x+(home.x-flag.x)*12/d, z:flag.z+(home.z-flag.z)*12/d });
    if (b.paths.of('abrams').linked(home,p)) this.camp = p;
  }
  // Those who keep watch on a hill stay there.
  private readonly perched = new Map<Actor, Height>();

  // Waiting around the base. In a crowded camp many are still looking for a
  // place to stand.
  spare(a: Actor) {
    const {order} = a;
    return !order || !order.focus && !order.route?.length && (this.near(a,56) && this.near(order,32) || dist2(a,this.camp) < 44**2 && dist2(order,this.camp) < 32**2);
  }

  // Shortly before an assault nobody goes anywhere else any more.
  private get saving() { const {b} = this; return b.tempo.fair && b.time > 100 && b.time > this.nextAssault-30 && this.forming; }
  // Whether an assault is within reach at all.
  private forming = false;

  // The small war between the large attacks. It never takes more than a
  // part of the army, and several parties can be out at once later on. Every
  // man costs twice as much of its income as he once did, so there is less of
  // it and more is kept for the large attacks: against a commander who goes on
  // as before that is worth a tenth of the army.
  private harass(army: Actor[], home: Point, target: Point) {
    const {b,brain,ploys} = this, {grade:index} = this.wits;
    if (b.time < this.nextSortie || this.saving || this.sky.pinned || this.plots.filter(p => minor(p) && p.tactic !== 'seize' && p.tactic !== 'broadside').length > Math.min(3,Math.floor(index/14)+Math.floor(b.time/420))) return;
    const free = army.filter(a => this.spare(a) && !a.target && !a.cast && !a.digs.length && !this.perched.has(a) && a.spec.group !== 4 && !isShip(a.kind) && this.reaches(a,target));
    const size = Math.min(Math.floor(free.length*.4),3+Math.floor(index/12)+Math.floor(b.time/200));
    if (size < 3) { this.nextSortie = b.time+6; return; }
    const pick = ploys.small(free,size,this.sorties);
    if (!pick) { this.nextSortie = b.time+15; return; }
    const {tactic,units,goal,on} = pick, air = tactic === 'raid';
    let way = tactic === 'hunt' || tactic === 'snipe' ? [] : air || tactic === 'sabotage' || this.sorties%3 === 1 ? this.flank(units[0],home,target,this.sorties) : this.lane(this.sorties,goal);
    if (way.length) {
      // Round the edge or down whichever road is open. Not past a strong post.
      const ways = [way,this.lane(0,goal),this.flank(units[0],home,target,this.sorties+1)].map(w => [w,this.toll([home,...w,goal])] as const).sort((p,q) => p[1]-q[1]);
      if (ways[0][1] > force(units)*.6) { this.nextSortie = b.time+15; return; }
      way = ways[0][0];
    }
    const plot: Plot = { tactic, stage:'march', until:0, size:units.length, rally:[], columns:[{ units, way:this.towards(way,goal), goal }], on };
    this.approach(plot,home);
    this.launch(plot);
    this.march(plot);
    if (air && this.flies) this.sky.escort(army,goal);
    this.sorties++;
    this.nextSortie = b.time+Math.max(12,(58-index*.55)*1.5*brain.itch*Math.sqrt(this.style.interval)/this.pace);
  }
  // A way along the edge may lead past the place it is meant for.
  private towards(way: Point[], goal: Point) {
    const home = this.b.field.homes[1], far = Math.abs(goal.x-home.x), list = way.filter(p => Math.abs(p.x-home.x) < far*.96);
    return list.length || !way.length ? list : [{ x:home.x+(goal.x-home.x)*.8, z:way[0].z }];
  }
  launch(plot: Plot) {
    plot.kills = this.b.armies[1].kills;
    this.plots.push(plot);
    this.ploys.began(plot.tactic);
  }

  // A road to the player, nearest end first. With a report to go by, the one
  // that is held the least comes first.
  lane(n: number, goal: Point): Point[] {
    const {b,intel} = this, {lanes} = b.field, turn = b.setup.seed+this.wave;
    const list = lanes.map((_,i) => lanes[(turn+i)%lanes.length]);
    if (b.tempo.fair) {
      const held = new Map(list.map(l => [l,this.toll(l)+intel.threat(l[0],32)+intel.threat(l[Math.floor(l.length/2)],28)+this.dread(lanes.indexOf(l))]));
      list.sort((p,q) => Math.round((held.get(p)!-held.get(q)!)/300));
    } else {
      const held = new Map(list.map(l => [l,intel.threat(l[0],32)+intel.threat(l[Math.floor(l.length/2)],28)]));
      list.sort((p,q) => Math.round((held.get(p)!-held.get(q)!)/300));
    }
    return [...list[n%list.length]].reverse().map(p => ({ x:p.x, z:p.z })).filter(p => dist2(p,goal) > 20**2);
  }
  // Which of the roads a way like that follows.
  road(way: readonly Point[]) { const i = this.b.field.lanes.findIndex(l => way.some(p => l.some(q => dist2(p,q) < 1))); return i < 0 ? undefined : i; }
  // Who stands in the gates of a road fights for two. Where the last attack
  // came to nothing the next one fares no better.
  private dread(road: number) {
    const {b,intel,wits} = this;
    if (wits.craft < 3) return 0;
    return this.lay.gates.reduce((n,g) => n+(g.roads.includes(road) ? intel.threat(g,24,40)*.8 : 0),0)+(b.time < (this.sour.get(road) ?? 0) ? 700 : 0);
  }
  private readonly sour = new Map<number, number>();
  // The strength of those who keep the flags along a road. They fire at
  // anybody who comes by.
  toll(way: readonly Point[]) {
    const posts = this.b.actors.filter(u => u.side === GUARD && alive(u) && u.spec.gun);
    return force(posts.filter(u => way.some((p,i) => {
      const q = way[i+1] ?? p, dx = q.x-p.x, dz = q.z-p.z, t = clamp(((u.x-p.x)*dx+(u.z-p.z)*dz)/(dx*dx+dz*dz || 1),0,1);
      return dist2(u,{ x:p.x+dx*t, z:p.z+dz*t }) < grip(u)**2;
    })));
  }
  // Along the edge of the map, then in from the side. As close to the edge as
  // there is room for a whole column to pass: between the rocks out there it
  // would only get stuck.
  flank(a: Actor, home: Point, target: Point, n: number): Point[] {
    const {b} = this, side = (b.setup.seed+n)%2 ? -1 : 1, ground = b.paths.of(a.kind);
    const roomy = (p: Point) => ground.linked(p,a) && [0,1,2,3,4,5,6,7,8].every(k => ground.open(p.x+(k && Math.cos(k*Math.PI/4)*5),p.z+(k && Math.sin(k*Math.PI/4)*5)));
    return [home.x*.55,0,target.x*.8].flatMap((x,i) => {
      const edge = { x, z:side*(Z-6) };
      if (a.spec.air) return i === 1 ? [] : [edge];
      for (let d=0;d<18;d+=2) for (const u of [0,8,-8,16,-16]) { const p = { x:x+u, z:side*(Z-6-d) }; if (roomy(p)) return [p]; }
      return i === 1 ? [] : [ground.snap(edge,a)];
    });
  }

  // What the large attacks go for, best first. Where flags decide the match that
  // is the weakest one the player holds. Anywhere else it is his headquarters,
  // and as long as that is too strong whatever he has standing outside of it.
  private aims(target: Point): Point[] {
    const {b,intel} = this, flags = b.relays.filter(r => r.owner === 0).sort((p,q) => intel.threat(p,26)-intel.threat(q,26));
    if (b.goal.type === 'hold') return flags.length ? [...flags,target] : [target];
    const near = (p: Point) => intel.threat(p,30)*.12+Math.sqrt(dist2(p,b.field.homes[1]));
    return [target,...[...flags,...intel.buildings.filter(a => !a.spec.gun && dist2(a,target) > 40**2)].sort((p,q) => near(p)-near(q)).slice(0,3)];
  }

  // The longer nothing has happened, the more it is ready to risk.
  private quiet() { return clamp((this.b.time-Math.max(this.struckOut,60)-this.wits.patience)/120,0,1); }

  // What an attack has to be able to deal with. Whatever the scouts have seen,
  // and as long as nobody has been there, what somebody with the same means
  // is likely to have by now: most of it at home, and out in the field whatever
  // could be there in time. A poor commander is too sure of himself, and a
  // daring one asks for less.
  odds(aim: Point) {
    if (!this.b.paths.linked) return this.navy.need(this.quiet());
    const {b,intel} = this, known = intel.threat(aim,44), most = Math.max(900+b.time*2,intel.peak*1.1+400), guess = dist2(aim,b.field.homes[0]) < 52**2 ? most : 220+most*.3;
    const there = (intel.watched(aim,44,80) ? Math.max(known*1.05,guess*.6) : Math.max(known,guess))*mix(.45,1.05,Math.min(1,this.wits.skill))*(1-this.quiet()*.3)*(1-this.duty.urge*.3)*this.brain.bold;
    return there+this.toll([this.camp,...this.lane(0,aim).filter(p => dist2(p,aim) < dist2(this.camp,aim))])*.9;
  }

  private plan(army: Actor[], home: Point, target: Point) {
    const {b,style,intel,ploys} = this, {ai,field} = b, {grade:index} = this.wits, {wave} = this;
    // His army is out in the field and those who stayed behind are few.
    if (this.wits.counter && b.tempo.fair && b.time > this.sprung+50 && b.time > 150) {
      const out = intel.afield(14), left = intel.threat(target,46);
      if (out > 900 && out > left*.9 && intel.watched(target,40,100) && force(army.filter(a => this.spare(a))) > left*1.1) { this.sprung = b.time; this.riposte = b.time+12; }
    }
    const grand = b.time >= this.nextAssault, follow = b.time < this.stream && (!b.tempo.fair || this.plots.some(p => p.stage === 'fight' && !minor(p))), riposte = b.time < this.riposte && !grand;
    // Before an assault it saves up its troops, once that is within reach. As long
    // as it is not, smaller ones go for whatever they can take on.
    // A fleet sails as one. A few ships are worth as much as a whole column on
    // land, so it is not about how many there are.
    const open = !b.paths.linked;
    if (!grand && !follow && !riposte && (b.time < this.nextWave || this.saving || this.plots.filter(p => !minor(p) && p.stage !== 'fight').length >= ai.fronts)) return;
    if (army.length < (b.paths.linked ? 4 : 2)) return;
    // Nothing but the whole army goes out from under the batteries when the
    // player's bombers are about.
    if (this.flies && !grand && !riposte && b.goal.type !== 'hold' && this.sky.pinned) return;
    // Three frigates are over there within half a minute, and they are all it
    // takes. Nobody has to lose his headquarters before he has had the time to
    // put up anything against them.
    if (open && b.tempo.fair && b.time < mix(330,220,this.wits.part)*(riposte ? .8 : 1)) return;
    const {fair} = b.tempo, limit = Math.round((ai.size+wave*1.5+(fair ? b.time/150 : this.drafts*2))*style.size*(fair ? 1.5 : 1));
    // The camp may well lie on the other half of the map.
    const all = army.filter(a => a.spec.group !== 4 && (dist2(a,home) < dist2(a,target) || dist2(a,this.camp) < 46**2) && !this.perched.has(a) && this.spare(a) && !a.cast && !a.digs.length && this.reaches(a,target));
    const birds = this.lifts ? all.filter(a => a.spec.group === 3) : [];
    let free = birds.length ? all.filter(a => a.spec.group !== 3) : all;
    // Where there is a way over land the fleet has a plan of its own.
    const sail = !fair || open;
    // Fighters that stand by come along.
    const cover = open ? this.navy.power(army.filter(a => a.spec.group === 4))*.6 : 0, punch = (l: Actor[]) => open ? this.navy.power(l)+Math.min(cover,this.navy.power(l)*.6) : force(l);
    if (!sail) free = free.filter(a => !isShip(a.kind));
    // Ships go for his harbour, whatever else there may be.
    const aims = !b.paths.linked && free.some(a => isShip(a.kind)) ? [target] : this.aims(target);
    let [aim] = aims, tactic: Tactic = grand ? 'assault' : riposte ? 'riposte' : 'push';
    if (grand) {
      // Everything at once has to be worth the name. It waits for more troops,
      // though not for ever.
      const late = b.time-this.nextAssault, own = punch(free)+force(birds);
      if (fair) {
        const need = this.odds(aim), whole = punch(b.actors.filter(a => a.side === 1 && a.spec.speed && !a.guardPost && alive(a) && a.spec.group !== 4 && (sail || !isShip(a.kind)))), full = b.reserved(1) >= Math.min(b.cap(1),120)*.9;
        // It calls everybody back once all of them together are enough, and
        // goes as soon as most of them are here.
        this.forming = whole > need || full;
        if (!this.forming) { this.nextAssault = b.time+12; return; }
        const out = (this.lifts ? army.filter(a => a.spec.group !== 3) : army).filter(a => !this.near(a,58) && dist2(a,this.camp) > 44**2 && !a.target && !a.cast && !a.digs.length && !this.perched.has(a) && a.spec.group !== 4 && !(a.order && dist2(a.order,this.camp) < 32**2));
        if (out.length && late < 30) this.hands.order(out,this.camp,null,true);
        if (own < Math.max(need*.8,whole*.5) && late < 36) return;
        if (own < Math.max(need*.7,whole*.3)) { this.nextAssault = b.time+12; return; }
      }
      if (!open && all.length < Math.max(6,limit*(late > 25 ? .6 : 1.1)) && late < 50) return;
      if (free.length < (open ? 2 : 5)) { this.nextAssault = b.time+25; return; }
    }
    if (follow && !grand && free.length < (open ? 2 : fair ? 9 : 5)) return;
    // Clearly the stronger one, and sure of it: no reason to wait.
    if (fair && !grand && !riposte && !follow && this.wits.counter && free.length > (open ? 4 : 11) && intel.watched(aim,46,60) && punch(free) > this.odds(aim)*1.7) { this.nextAssault = b.time; return; }
    // Somebody has to stay at home.
    const room = open && fair ? free.length : Math.max(0,free.length-(fair ? 2+Math.floor(free.length*(grand ? .08 : .15)) : grand || riposte ? 1 : 2));
    let group = free.slice(0,Math.min(room,open || grand || riposte || follow ? 60 : limit));
    if ((riposte || follow) && !grand && fair && punch(group) < this.odds(aim)*.6) { this.riposte = 0; return; }
    if (!grand && !riposte && !follow) {
      // A cautious commander waits until the column is worth sending, and a
      // clever one does not run into something stronger. It rather keeps its
      // troops together for the next assault.
      if (group.length < (open ? 2 : Math.max(3,Math.min(10,limit*(style.size > 1 ? .6 : .4))))) return;
      const own = punch(group), fit = aims.find(p => own >= (fair ? this.odds(p) : intel.threat(p,44)*.6));
      tactic = ploys.choose(group,fit ?? aim);
      if (tactic === 'lure') {
        if (ploys.bait(group,aim)) { this.struckOut = b.time; this.wave++; this.nextWave = b.time+Math.max(30,ai.interval*style.interval/this.pace); return; }
        tactic = 'push';
      }
      // Too weak for any of it.
      if (!fit) {
        this.nextWave = b.time+12;
        if (!fair) this.nextAssault = Math.min(this.nextAssault,b.time+45);
        return;
      }
      aim = fit;
      if (tactic === 'siege') group = free.sort((p,q) => Number(artillery(q.kind))-Number(artillery(p.kind))).slice(0,group.length);
      if (tactic === 'blackout') aim = ploys.plant() ?? aim;
    }
    const fleet = group.filter(a => isShip(a.kind)), troops = group.filter(a => !isShip(a.kind));
    const columns: Column[] = [];
    if (tactic === 'feint' && troops.length < 6) tactic = 'push';
    if (tactic === 'feint') {
      // A few quick ones show themselves on one road first. Ships have none.
      const bait = troops.sort((p,q) => q.spec.speed-p.spec.speed).splice(0,clamp(Math.floor(troops.length/4),2,4));
      const decoy: Plot = { tactic:'feint', stage:'march', until:0, size:bait.length, rally:[], columns:[{ units:bait, way:this.lane(1,aim), goal:aim }] };
      this.approach(decoy,home);
      this.launch(decoy);
      this.march(decoy);
      tactic = 'push';
    }
    // As many roads as there are troops for. The later the mission, the more
    // sides an assault comes from.
    const roads = field.lanes.length, most = grand ? (index < 12 ? 2 : index < 28 ? 3 : 4)+(fair ? Math.floor(b.time/600) : Math.floor(this.drafts/4)) : tactic === 'pincer' ? 2 : 1;
    // With his fighters about the helicopters stay with the batteries.
    const wings = (grand || tactic === 'pincer') && !this.sky.hostile ? troops.filter(a => a.spec.group === 3) : [], feet = wings.length > 1 ? troops.filter(a => a.spec.group !== 3) : troops;
    // Only as many of them as nobody else keeps closed.
    const clear = fair ? field.lanes.filter(l => this.toll(l) < 350).length || 1 : 9;
    const n = clamp(Math.floor(feet.length/(grand ? 5 : 3)),1,Math.min(most,clear,roads+(index > 8 && b.paths.linked ? 2 : 0)));
    // Who divides his army has to be able to win with each of the parts.
    const split = fair ? clamp(Math.floor(force(feet)/(this.odds(aim)*.75)),1,n) : n;
    const parts = Array.from({ length:split },() => [] as Actor[]);
    [...feet].sort((p,q) => p.spec.group-q.spec.group || p.spec.tier-q.spec.tier).forEach((a,i) => parts[i%split].push(a));
    const other = tactic === 'fork' ? ploys.second(aim) : null, side = this.b.paths.linked && (tactic === 'hook' || tactic === 'blackout') && feet.length ? ploys.around(feet[0],home,target,aim) : null;
    if (other) {
      // The smaller part gets as many as it needs for what is out there, and
      // whoever is quick goes there.
      const [main] = parts, need = this.odds(other)*1.05, party: Actor[] = [];
      let sum = 0;
      for (const a of [...main].sort((p,q) => q.spec.speed-p.spec.speed)) { if (sum > need || party.length > main.length*.45) break; party.push(a); sum += strength(a); }
      if (sum > need && party.length > 2) {
        parts[0] = main.filter(a => !party.includes(a));
        const way = this.lane(1,other);
        columns.push({ units:party, way, goal:other, road:this.road(way) });
      }
    }
    for (const [i,units] of parts.entries()) if (units.length) {
      if (side) { columns.push({ units, way:side, goal:aim }); continue; }
      const goal = grand && b.goal.type === 'hold' ? aims[i%aims.length] : aim;
      const way = i < roads ? this.lane(i,goal) : this.flank(units[0],home,target,i);
      columns.push({ units, way, goal, road:i < roads ? this.road(way) : undefined });
    }
    if (wings.length > 1) columns.push({ units:wings, way:this.flank(wings[0],home,target,wave), goal:split > 1 ? this.weakSpot(target) : aim });
    // The fleet heads for the player's anchorage, then shells the coast.
    if (fleet.length) columns.push({ units:fleet, way:[{ ...(field.moorings[0] ?? target) }], goal:target });
    const plot: Plot = { tactic, stage:'muster', until:0, size:group.length, rally:[], columns };
    if (this.camp !== home) for (const c of columns) if (!isShip(c.units[0].kind)) c.way = c.way.filter(p => dist2(p,c.goal) < dist2(this.camp,c.goal));
    this.approach(plot,this.camp);
    // As long as most of them need to get there.
    const walks = columns.flatMap((c,i) => c.units.map(a => Math.sqrt(dist2(a,plot.rally[i]))/a.spec.speed)).sort((p,q) => p-q);
    plot.until = b.time+clamp((walks[Math.floor(walks.length*.8)] ?? 0)*1.3+5,grand ? 24 : 16,80);
    this.launch(plot);
    // Close up in front of the base first, unless speed is the point of it.
    if (riposte || follow || group.length < 5) this.march(plot);
    else plot.columns.forEach((c,i) => this.hands.order(c.units,plot.rally[i]));
    this.wave++;
    this.struckOut = b.time;
    this.riposte = 0;
    if (grand) this.forming = false;
    if (grand) this.nextAssault = b.time+Math.max(60,(172-index*1.15)*1.2*Math.sqrt(style.interval)/this.pace);
    if (!follow) this.nextWave = b.time+Math.max(18,(ai.interval-this.wave*1.5)*style.interval/this.pace);
  }

  // Where each column of an attack gathers, and a way that ends just out of
  // sight of the target.
  approach(plot: Plot, home: Point) {
    const {b} = this;
    for (const c of plot.columns) {
      const kind = c.units[0].kind, ahead = c.way[0] ?? c.goal, d = Math.sqrt(dist2(home,ahead)) || 1, step = Math.min(30,d*.6);
      const camp = isShip(kind) ? b.field.moorings[1] ?? home : { x:home.x+(ahead.x-home.x)*step/d, z:home.z+(ahead.z-home.z)*step/d };
      plot.rally.push(b.paths.of(kind).snap(camp,c.units[0]));
      if (plot.tactic === 'hunt' || plot.tactic === 'snipe') { c.way = [c.goal]; continue; }
      const edge = plot.tactic === 'seize' ? EDGE-14 : plot.tactic === 'feint' ? EDGE-12 : EDGE;
      const last = [...c.way].reverse().find(p => dist2(p,c.goal) > (edge+6)**2) ?? camp, gap = Math.min(1,edge/(Math.sqrt(dist2(last,c.goal)) || 1));
      c.way = c.way.filter(p => dist2(p,c.goal) > (edge+6)**2);
      c.way.push({ x:c.goal.x+(last.x-c.goal.x)*gap, z:c.goal.z+(last.z-c.goal.z)*gap });
      if (this.wits.craft > 1 && c.units.length > 4 && !c.units[0].spec.air && !isShip(kind)) this.halts(c,plot.rally[plot.rally.length-1]);
    }
  }
  // Cuts a way into parts, each of which ends in front of a narrow place. One
  // vehicle after the other would be shot as it comes out on the other side.
  private halts(c: Column, from: Point) {
    const legs: Point[][] = [[]], beyond: Point[] = [], home = this.b.field.homes[1];
    let at = from;
    for (const p of c.way) {
      const dx = p.x-at.x, dz = p.z-at.z, long = dx*dx+dz*dz || 1;
      const on = this.lay.gates.map(g => [g,((g.x-at.x)*dx+(g.z-at.z)*dz)/long] as const).filter(([g,t]) => t > 0 && t <= 1 && dist2(g,{ x:at.x+dx*t, z:at.z+dz*t }) < 15**2 && dist2(g,c.goal) > 34**2 && dist2(g,home) > 60**2).sort((a,b) => a[1]-b[1]);
      for (const [g] of on) {
        const [far,near] = g.mouths, last = legs[legs.length-1];
        if (dist2(near,from) < 22**2 || beyond.length > 1) continue;
        last.push({ ...near });
        beyond.push({ ...far });
        legs.push([]);
      }
      legs[legs.length-1].push(p);
      at = p;
    }
    if (legs.length < 2) return;
    [c.way,...c.later] = legs;
    c.beyond = beyond;
  }

  // Something of the player's that stands by itself: a flag, or a building
  // away from the headquarters that a scout has found. The fewer guns and
  // troops around it, the better, and it is never the same one all the time.
  weakSpot(target: Point): Point;
  weakSpot(target: Point, power: number): Point | null;
  weakSpot(target: Point, power = Infinity): Point | null {
    const {b,intel} = this, home = b.field.homes[1], marks: Point[] = [
      ...b.relays.filter(r => r.owner === 0),
      ...intel.buildings.filter(a => !a.spec.gun && a.kind !== 'hq'),
    ].filter(p => power === Infinity || intel.threat(p,26) < power*.8);
    const cost = new Map(marks.map((p,i) => [p,intel.threat(p,26)*.12+Math.sqrt(dist2(p,home))+((this.sorties*5+i*7)%11)*6]));
    return marks.sort((p,q) => cost.get(p)!-cost.get(q)!)[0] ?? (power === Infinity ? target : null);
  }

  march(plot: Plot, columns = plot.columns) {
    const {b} = this, guard = this.wits.craft > 2 && b.factions[1] === 'ld';
    plot.stage = 'march';
    let longest = 0;
    for (const c of columns) {
      const [first,...rest] = c.way;
      // Somebody quick looks at the other side of a bridge or a pass while the
      // others are still on their way there.
      const far = c.beyond?.[0], scout = far && c.later?.length && this.wits.craft > 2 && c.units.length > 4 && !this.intel.watched(far,30,20) ? [...c.units].sort((p,q) => q.spec.speed-p.spec.speed || p.spec.cost-q.spec.cost)[0] : null;
      const sent = scout && scout.spec.speed > Math.min(...c.units.map(a => a.spec.speed))*1.25 ? scout : null, units = sent ? c.units.filter(a => a !== sent) : c.units;
      let from = c.units[0] as Point, length = 0;
      for (const p of c.way) { length += Math.sqrt(dist2(from,p)); from = p; }
      // Nobody runs ahead of the others.
      const pace = Math.min(...c.units.map(a => a.spec.speed));
      if (sent) this.hands.order([sent],far!,null,true);
      this.hands.order(units,first,null,false,units => {
        for (const [i,a] of units.entries()) if (a.order) {
          const z = (i%3-1)*1.45;
          // Whoever spots men in the trees goes a little ahead of the others.
          a.order.pace = guard && a.kind === 'jltv' ? pace*1.16 : pace;
          if (rest.length) a.order.route = rest.map(p => ({ x:p.x, z:p.z+z }));
        }
      });
      longest = Math.max(longest,length/pace);
    }
    plot.until = b.time+Math.min(150,12+longest*1.15);
  }

  // Straight at the target. Ships stop at the anchorage on the way.
  charge(units: Actor[], goal: Point) {
    const {b} = this, fleet = units.filter(a => isShip(a.kind)), mooring = b.field.moorings[0] ?? goal;
    this.hands.order(units.filter(a => !isShip(a.kind)),goal);
    this.hands.order(fleet,mooring,null,false,ships => { for (const a of ships) if (a.order) a.order.route = [{ ...goal }]; });
  }

  // Remembers which way did not work.
  private spoil(plot: Plot) { for (const {road} of plot.columns) if (road !== undefined) this.sour.set(road,this.b.time+150); }
  retreat(plot: Plot) {
    const {b} = this, home = b.field.homes[1];
    for (const c of plot.columns) if (c.units.length) {
      for (const a of c.units) this.perched.delete(a);
      const at = middle(c.units), back = dist2(at,this.camp) < dist2(at,home) ? this.camp : home;
      this.hands.order(c.units,isShip(c.units[0].kind) ? b.field.moorings[1] ?? home : back,null,true);
    }
    return false;
  }

  // Moves an attack on when its columns have closed up or time runs out. Says
  // whether it still needs leading.
  private direct(plot: Plot, able: Actor[]) {
    const {b,intel} = this;
    for (const c of plot.columns) c.units = c.units.filter(a => alive(a) && able.includes(a));
    const left = plot.columns.reduce((n,c) => n+c.units.length,0);
    if (!left) return false;
    if (plot.tactic === 'lure' && !plot.sprung) return this.ploys.lure(plot);
    if (plot.tactic === 'broadside') return this.navy.lead(plot) || this.retreat(plot);
    if (minor(plot) && plot.stage !== 'muster') {
      const [c] = plot.columns, at = middle(c.units), own = force(c.units), flag = plot.tactic === 'seize' ? b.relays.find(r => dist2(r,c.goal) < 4) : null;
      const foes = intel.threat(at,30)+(flag ? force(flag.guards.filter(alive)) : 0);
      if (!c.units[0].spec.air && b.goal.type !== 'hold' && this.sky.pinned) return this.retreat(plot);
      if (flag) {
        if (flag.owner === 1) return false;
        if (left < plot.size*.7 && foes > own*1.5) return this.retreat(plot);
        if (plot.stage === 'fight') {
          this.crown(plot);
          const idle = c.units.filter(a => !a.order && !a.target && !this.perched.has(a) && dist2(a,flag) > 6**2);
          if (idle.length) this.charge(idle,flag);
          if (b.time > plot.until && foes > own) return this.retreat(plot);
          return b.time < plot.until+60 || this.retreat(plot);
        }
      } else if (left < plot.size*.6 || foes > Math.max(own*mix(2.4,1.3,Math.min(1,this.wits.skill)),260)) return this.retreat(plot);
      if (plot.stage === 'fight' && plot.on) return this.ploys.work(plot) || this.retreat(plot);
      if (plot.stage === 'fight') {
        if (b.time > plot.until) {
          // Nobody there to stop them. They go for the next thing.
          const next = plot.tactic === 'feint' || foes > own*.7 ? null : this.weakSpot(b.field.homes[0],own);
          if (!next) return this.retreat(plot);
          c.goal = next;
          this.charge(c.units,c.goal);
          plot.until = b.time+22;
          return true;
        }
        const idle = c.units.filter(a => !a.order && !a.target && dist2(a,c.goal) > 9**2);
        if (idle.length) this.charge(idle,c.goal);
        return true;
      }
    }
    // In the thick of a large attack. Whoever is left without a target closes
    // up, and once it is lost the rest is brought home instead of dying there.
    if (plot.stage === 'fight') {
      const units = plot.columns.flatMap(c => c.units), own = force(units);
      // The better the commander, the sooner he sees that it is lost.
      const facing = intel.threat(middle(units),36,12), {part} = this.wits;
      // As long as it goes well nobody calls it off.
      if (b.time > plot.until) {
        if (units.length < 3 || facing > own*.8) return false;
        plot.until = b.time+20;
      }
      if (left < plot.size*(.4+part*.25) && facing > own*(1.4+(1-part)*.4)) { this.spoil(plot); return this.retreat(plot); }
      this.crown(plot);
      for (const c of plot.columns) {
        const idle = c.units.filter(a => !a.order && !a.target && !this.perched.has(a) && dist2(a,c.goal) > 9**2);
        if (idle.length) this.charge(idle,c.goal);
        if (b.tempo.fair && c.units.length && isShip(c.units[0].kind)) this.navy.engage(c.units);
      }
      return true;
    }
    const spots = plot.columns.map((c,i) => plot.stage === 'muster' ? plot.rally[i] : c.way[c.way.length-1]);
    // Whoever has been turned aside on the way, by a crater or a superweapon,
    // goes on to where the others are.
    if (plot.stage === 'march') for (const [i,c] of plot.columns.entries()) {
      const lost = c.units.filter(a => !a.order && !a.target && !a.digs.length && dist2(a,spots[i]) > 24**2 && b.time-a.movedAt > 1.5);
      if (lost.length) this.hands.order(lost,spots[i]);
    }
    // In front of a bridge or a pass. Somebody has a look first, and if there
    // are too many on the other side nobody goes.
    if (plot.stage === 'march') {
      let waits = false;
      for (const [i,c] of plot.columns.entries()) {
        if (!c.later?.length || !c.units.length) continue;
        waits = true;
        const there = c.units.filter(a => dist2(a,spots[i]) < (14+c.units.length*.5)**2), far = c.beyond![0];
        if (there.length < (c.units.length-1)*CLOSED && b.time < plot.until) continue;
        if (plot.tactic !== 'assault' && intel.threat(far,34,14) > force(c.units)*1.25) { this.spoil(plot); return this.retreat(plot); }
        c.way = c.later.shift()!;
        c.beyond!.shift();
        this.march(plot,[c]);
      }
      if (waits) return true;
    }
    const closed = plot.columns.every((c,i) => c.units.filter(a => dist2(a,spots[i]) < (14+c.units.length*.5)**2).length >= c.units.length*CLOSED);
    // Beaten on the way, a seasoned commander takes the rest back to go again
    // with the next attack.
    if (plot.stage === 'march' && b.ai.tech > 0 && plot.tactic !== 'assault' && left < plot.size*.45) { this.spoil(plot); return this.retreat(plot); }
    if (plot.stage === 'march' && b.tempo.fair && !b.paths.linked && plot.tactic !== 'assault' && this.navy.outdone(plot.columns.flatMap(c => c.units),able)) { this.spoil(plot); return this.retreat(plot); }
    if (!closed && b.time < plot.until) return true;
    if (plot.stage === 'muster') {
      plot.columns = plot.columns.filter(c => c.units.length);
      this.march(plot);
      return true;
    }
    if (plot.on) this.ploys.open(plot); else for (const c of plot.columns) this.charge(c.units,c.goal);
    if (minor(plot)) {
      plot.stage = 'fight';
      plot.until = b.time+(plot.tactic === 'feint' ? 13 : plot.tactic === 'seize' || plot.on ? 45 : 26);
      return true;
    }
    // Fighters take off in time to be there with the others.
    const jets = able.filter(a => a.spec.group === 4 && a.landed);
    if (jets.length) { if (this.flies) this.sky.cover(jets,plot.columns[0].goal); else this.scramble(jets,plot.columns[0].goal); }
    if (plot.tactic === 'assault' && left > 4) {
      const sides = plot.columns.filter(c => c.units.length).length;
      b.notify(sides > 1 ? '⚠ Địch tổng tấn công từ '+sides+' hướng' : '⚠ Địch dồn toàn quân tổng tấn công',4);
      this.stream = b.time+50;
    }
    if (!b.tempo.fair) return false;
    plot.stage = 'fight';
    plot.until = b.time+75;
    return true;
  }
  private scramble(jets: Actor[], goal: Point) {
    const {b} = this, near = (u: Actor) => dist2(u,goal) < 60**2;
    for (const jet of jets) {
      const seen = b.actors.filter(u => !u.side && alive(u) && seenBy(u,1) && near(u) && canHit(jet,u));
      const mark = seen.sort((p,q) => q.spec.cost-p.spec.cost)[0];
      this.hands.order([jet],mark ?? goal,mark ?? null);
    }
  }
}
