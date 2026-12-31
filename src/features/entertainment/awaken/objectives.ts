import { CELL, ROSTER, SPECS, X, Z, clamp, dist2, isShip, type Faction, type Kind, type Point, type Unit, type Work } from './arsenal';
import { alive, visible, type Actor, type Battle } from './battle';
import { dps, profile } from './career';
import { enlarge, exalt, rangeOf } from './combat';
import type { Goal, GoalType, Quarry } from './goals';
import { tailor } from './lessons';
import { fortify, guard } from './rules';
import { prey } from './tide';

// Missions about more than bases and flags: installations to take out, camps
// to empty, people to hunt, convoys to bring through or to stop. Whoever is
// on an errand goes there on their own account, whatever happens around them.
export type Told = Extract<Goal, { type: 'strike' | 'rescue' | 'slay' | 'escort' | 'ambush' | 'guard' | 'toll' | 'final' }>;
const TOLD: ReadonlySet<GoalType> = new Set<GoalType>(['strike','rescue','slay','escort','ambush','guard','toll','final']);
export const told = (g: Goal): g is Told => TOLD.has(g.type);

type State = {
  // What it is all about, in the order in which it came onto the map.
  marks: Actor[];
  // When the next lot sets out and how many have, vehicles or parties.
  next: number; sent: number;
  // Those of them who got away, or got home.
  gone: number;
  // Whether a hunted one has taken to the road.
  fled: boolean;
};
type Passage = { from: Point; to: Point };
// The way somebody takes whom the mission is about. The player sees all of it
// on the ground and on the map, fog or not. `due` is when they set out, or 0 as
// soon as they are on the road.
export type Trail = { points: readonly Point[]; foe: boolean; due: number };
// Those this close to a trail that is drawn already need none of their own.
const BESIDE = 7;
function beside(p: Point, points: readonly Point[]) {
  for (let i=1;i<points.length;i++) {
    const a = points[i-1], u = points[i].x-a.x, w = points[i].z-a.z, t = clamp(((p.x-a.x)*u+(p.z-a.z)*w)/(u*u+w*w || 1),0,1);
    if ((a.x+u*t-p.x)**2+(a.z+w*t-p.z)**2 < BESIDE*BESIDE) return true;
  }
  return false;
}

// Slots of the roster that stand for each quarry.
const SLOT: Record<Exclude<Quarry, 'marshal'>, number> = { gunship: 11, flagship: 14, colossus: 5 };
// The part of a full garrison at each of one, two, three or four places.
const SHARES = [1,.8,.64,.5];
// How close to its destination somebody has arrived.
// A base is full of walls and tanks, so its yard will do.
const THERE = 12, DOCKED = 17, YARD = 24;
// How long a driver whom nobody gives an order any more waits before he goes on.
const IDLE = 2.5;
// The friends who turn up one after the other in the last battle, and what
// they bring with them, as slots of the roster.
type Ally = readonly [word: string, slots: readonly number[]];
const ALLIES: Record<Faction, readonly Ally[]> = {
  kc: [
    ['Cương dẫn đội xe tăng tới nơi', [4,4,5,4,5,4]], ['Hải đưa hạm đội áp sát bờ', [12,13,13,12,14]], ['Bà Sa dẫn đoàn xe sa mạc tới', [3,3,3,3,0,0,1,1]],
    ['A Páo kéo pháo núi xuống', [7,7,1,1,0,0]], ['Nguyệt gọi được không quân bảy nước', [9,9,9,9]], ['Thảo mang người và thuốc lên tuyến đầu', [0,0,0,1,1,2,2,0]],
    ['Cương trở lại với xe nặng nhất', [8,5,5,4,6]], ['Cả bảy nước cùng xuất quân', [5,5,9,9,7,6,4]],
  ],
  ld: [
    ['Nửa sư đoàn của Brandt tới nơi', [4,4,5,4,5]], ['Sigrid đưa Hạm Đội Phương Bắc vào tầm bắn', [12,13,13,12,14]], ['Leo thả biệt kích xuống sườn địch', [0,0,1,1,2,2,0]],
    ['IRIS điều xe mắt thần tới', [8,3,3]], ['Hanna Weiss dẫn phi đội tới nơi', [9,9,9,9,9]], ['Grace mang người và thuốc lên tuyến đầu', [0,0,0,1,1,6,3]],
    ['Varo dẫn đơn vị dự bị cuối cùng tới', [5,5,4,4,6]], ['Cả Liên Đoàn cùng xuất quân', [5,5,9,9,7,7,4]],
  ],
};

// Models on top of the two rosters that a mission needs.
export function castOf(goal: Goal, factions: readonly [Faction, Faction]): [Kind, Faction][] {
  const [own,foe] = factions;
  switch (goal.type) {
    case 'strike': return [[goal.work,foe]];
    case 'rescue': return [['prison',foe],['captive',own],['freighter',own]];
    case 'slay': return goal.mark === 'marshal' ? [['marshal',foe]] : [];
    case 'escort': return [[goal.sea ? 'freighter' : 'truck',own]];
    case 'ambush': return [[goal.sea ? 'freighter' : 'truck',foe]];
    case 'guard': return [[goal.work,own]];
    case 'final': return [['ward',foe]];
  }
  return [];
}

export class Task {
  readonly state: State = { marks: [], next: 0, sent: 0, gone: 0, fled: false };
  private ways: Passage[] | null = null;
  trails: Trail[] = [];
  private known = new Map<string,{ points: Point[]; until: number }>();
  constructor(private b: Battle, private goal: Told) {
    const {goal:g} = this, {raid} = b.plan;
    this.state.next = g.type === 'escort' ? raid ? 14 : 110*b.tempo.drag : g.type === 'ambush' ? 95*b.tempo.drag : g.type === 'toll' ? 45 : g.type === 'final' ? 60 : 0;
  }

  get marks() { return this.state.marks; }
  // What the enemy goes for besides the headquarters.
  get bait() { return this.goal.type === 'escort' || this.goal.type === 'guard' ? this.marks.filter(alive) : this.goal.type === 'rescue' ? this.freed : []; }
  // On their way home, on foot or by boat.
  get freed() { return this.b.actors.filter(a => !a.side && (a.kind === 'captive' || a.kind === 'freighter') && alive(a)); }
  private heads(a: Actor) { return a.kind === 'freighter' ? this.held : 1; }
  get underway() { return this.freed.reduce((n,a) => n+this.heads(a),0); }
  // How many are held in each camp. A few may be lost on the way.
  private get held() { const g = this.goal; return g.type === 'rescue' ? Math.ceil((g.units*1.35+1)/Math.max(1,this.b.camps.length)) : 0; }
  // Where the way of the player's people ends.
  private get home(): Point { return this.b.hqs[0] ?? this.b.field.homes[0]; }
  get total() { const g = this.goal; return g.type === 'escort' ? g.total : g.type === 'ambush' ? Math.ceil(g.units*1.9) : 0; }
  // Where the player's convoy is bound for.
  get goalpost(): Point | null {
    const {field} = this.b, g = this.goal;
    if (g.type !== 'escort') return null;
    return field.exit ?? (g.sea ? field.gates[0] ?? field.moorings[1] ?? field.homes[1] : field.homes[1]);
  }

  // How much harder the enemy hits thanks to its research, or rather half of
  // that: the rest was there already when the figures below were settled. Those
  // the player has to protect cannot be researched, so they are made that much
  // tougher. The machines he has to hunt down are, and get that much less.
  private get odds() {
    const {factions,tech} = this.b, armed = ROSTER[factions[1]].filter(k => SPECS[k].gun);
    return 1+armed.reduce((n,k) => n+dps(profile(k,tech[1][k],factions[1]))/dps(profile(k,{},factions[1]))-1,0)/armed.length/2;
  }

  private install(kind: Work, side: 0 | 1, post: Point, elite = 1) {
    const {b} = this, home = b.field.homes[0], p = b.grid.clearing(kind,post);
    const a = side ? guard(b,kind,1,p,post,Math.atan2(home.x-p.x,home.z-p.z)) : b.spawn(kind,0,p.x,p.z);
    if (elite !== 1) exalt(a,elite);
    b.obstacles();
    this.marks.push(a);
    return a;
  }

  // Put everything in place at the start. False when the camps on the map are
  // still to be manned in the ordinary way.
  deploy() {
    const {b,goal} = this, {level} = b.plan, units = ROSTER[b.factions[1]];
    // The more places there are to go to, the thinner each of them is held.
    const share = SHARES[Math.min(SHARES.length,b.camps.length)-1] ?? 1, guns = Math.max(1,Math.min(3,1+Math.floor(level/16))-(b.camps.length > 2 ? 1 : 0));
    switch (goal.type) {
      case 'strike': case 'final':
        for (const camp of b.camps) {
          const a = this.install(goal.type === 'strike' ? goal.work : 'ward',1,camp);
          fortify(b,camp,camp.garrison,goal.type === 'strike' ? guns : 4,goal.type === 'strike' ? 0 : 11,true,a.radius,share);
        }
        if (goal.type === 'final' && b.hqs[1]) b.hqs[1].sealed = true;
        return true;
      case 'rescue':
        for (const camp of b.camps) {
          const a = this.install('prison',1,camp);
          a.sealed = true;
          fortify(b,camp,camp.garrison,Math.min(2,guns),0,true,a.radius,share);
        }
        return true;
      case 'guard':
        for (const camp of b.camps) this.install(goal.work,0,camp,(1+level*.02)*this.odds);
        return true;
      case 'slay': {
        const elite = (1+level*.02)/this.odds;
        if (goal.mark === 'flagship') {
          const kind = units[SLOT.flagship], {moorings,homes} = b.field, [from,to] = [moorings[0] ?? homes[0],moorings[1] ?? homes[1]];
          for (let i=0;i<goal.count;i++) {
            const t = .66+i*.2, post = b.paths.of(kind).snap({ x:from.x+(to.x-from.x)*t, z:from.z+(to.z-from.z)*t });
            const crew: Actor[] = [], a = guard(b,kind,1,post,post,Math.atan2(from.x-post.x,from.z-post.z));
            exalt(a,elite);
            this.marks.push(a);
            for (let n=0;n<2+Math.floor(level/13);n++) {
              const k = units[n%3 === 2 ? 13 : 12], p = b.vacancy(k,b.paths.of(k).snap({ x:post.x+(n%2 ? 11 : -11), z:post.z+(n%4 < 2 ? 9 : -9) }));
              if (p) crew.push(guard(b,k,1,p,post,a.aim));
            }
          }
          return false;
        }
        const kind: Kind = goal.mark === 'marshal' ? 'marshal' : units[SLOT[goal.mark]];
        for (const [i,camp] of b.camps.entries()) {
          if (i < goal.count) {
            const p = SPECS[kind].air ? camp : b.paths.of(kind).snap(camp), home = b.field.homes[0];
            const a = guard(b,kind,1,p,camp,Math.atan2(home.x-p.x,home.z-p.z));
            exalt(a,goal.mark === 'marshal' ? 1+level*.022 : elite);
            if (goal.mark === 'colossus') enlarge(a,1.45);
            this.marks.push(a);
            b.obstacles();
          }
          fortify(b,camp,camp.garrison,guns,0,true,i < goal.count ? goal.mark === 'colossus' ? 4.6 : 2.6 : 0,share);
        }
        return true;
      }
    }
    return false;
  }

  // Somebody has died. Whatever counts is counted here.
  fallen(a: Actor) {
    const {b,goal} = this;
    if (a.side !== 1 || b.secured) return;
    if (goal.type === 'toll' && (goal.prey === 'air' ? a.spec.air : isShip(a.kind))) b.score[0]++;
    if (goal.type === 'final' && a.kind === 'ward' && this.marks.every(m => m === a || !alive(m))) {
      if (b.hqs[1]) b.hqs[1].sealed = false;
      b.notify('Khiên đã tắt · Phá Trung Tâm Chỉ Huy địch',6);
    }
    if (goal.type === 'strike' || goal.type === 'final' || goal.type === 'slay') {
      const left = this.marks.filter(m => m !== a && alive(m)).length;
      if (left && this.marks.includes(a)) b.notify(a.spec.name+' đã bị phá · Còn '+left,3.5);
    }
  }

  // Off they go. The order stands for as long as the errand does.
  private send(a: Actor, to: Point, rush: boolean, pace?: number) {
    a.errand = { x:to.x, z:to.z };
    a.stance = 'free';
    a.order = { ...(a.spec.air ? to : this.b.paths.of(a.kind).snap(to,a)), focus:null, rush, pace };
    a.next = a.detour = a.quest = null;
    a.navigateAt = a.scanAt = a.stuck = 0;
  }
  // They have arrived, or slipped off the map.
  private vanish(a: Actor) {
    const {b} = this;
    a.hp = 0;
    if (!a.guardPost && !a.guest) b.armies[a.side].count -= a.spec.qs;
  }

  // Everybody with an errand keeps going. The player's own drivers stop short
  // of an enemy ahead of them, and may be stopped or sent elsewhere.
  private tend() {
    const {b} = this, foes = b.actors.filter(a => a.side === 1 && a.spec.gun && alive(a) && visible(a));
    for (const a of b.actors) {
      const {errand} = a;
      if (!errand || !alive(a)) continue;
      if (a.side) {
        if (!a.order && !a.target) this.send(a,errand,!a.spec.gun);
        continue;
      }
      if (a.stance !== 'free') continue;
      const own = a.order && a.order.x === a.goalX && a.order.z === a.goalZ, u = errand.x-a.x, v = errand.z-a.z, d = Math.hypot(u,v) || 1;
      const next = a.next && a.moving ? a.next : null, [x,z] = next ? [next.x-a.x,next.z-a.z] : [u/d,v/d], l = Math.hypot(x,z) || 1;
      let danger: Actor | null = null, close = Infinity;
      for (const f of foes) {
        const p = f.x-a.x, q = f.z-a.z, far = Math.hypot(p,q);
        if (far < close && far < Math.max(20,rangeOf(f,a)+a.radius+3) && (p*x+q*z)/l > far*.1) { danger = f; close = far; }
      }
      if (danger) {
        a.waited = b.time;
        // Out of the line of fire first, then wait for somebody to clear it.
        if (b.time-a.lastHit < 2 && (own || !a.order)) {
          a.order = { ...b.paths.of(a.kind).snap({ x:clamp(a.x-(danger.x-a.x)/close*15,4-X,X-4), z:clamp(a.z-(danger.z-a.z)/close*15,4-Z,Z-4) },a), focus:null, rush:true };
          a.next = a.detour = null;
          a.navigateAt = 0;
        } else if (own) { a.order = null; a.next = null; }
        continue;
      }
      if (a.order || b.time-Math.max(a.movedAt,a.waited) < (a.waited > a.movedAt-1 ? .8 : IDLE)) continue;
      this.send(a,errand,true);
      a.goalX = a.order!.x; a.goalZ = a.order!.z;
    }
  }

  step() {
    const {b,goal,state} = this, {marks} = state;
    if (b.tick % 12 === 0) { this.tend(); this.survey(); }
    switch (goal.type) {
      case 'strike':
        if (marks.length && !marks.some(alive)) b.winner = 0;
        else if (goal.seconds && b.time >= goal.seconds) b.winner = 1;
        return;
      case 'slay': {
        if (!marks.some(alive)) { b.winner = 0; return; }
        if (!goal.seconds) return;
        if (!state.fled && b.time >= goal.seconds) {
          state.fled = true;
          for (const a of marks) if (alive(a)) { a.guardPost = null; b.armies[1].count += a.spec.qs; this.send(a,this.refuge(a),true); }
          b.notify('Mục tiêu đang tháo chạy',4);
        }
        if (state.fled) for (const a of marks) if (alive(a) && a.errand && dist2(a,a.errand) < THERE**2) b.winner = 1;
        return;
      }
      case 'rescue': return this.liberate(goal.units);
      case 'escort': return this.escort(goal);
      case 'ambush': return this.ambush(goal);
      case 'guard':
        if (marks.filter(alive).length < goal.keep) b.winner = 1;
        else if (b.time >= goal.seconds) b.winner = 0;
        return;
      case 'toll': return this.toll(goal);
      case 'final': return this.reinforce();
    }
  }

  // Where somebody on the run leaves the map.
  private refuge(a: Actor): Point {
    const {field} = this.b, doors = isShip(a.kind) && field.gates.length ? field.gates : field.entries, ground = this.b.paths.of(a.kind);
    const way = doors.filter(p => a.spec.air || ground.linked(a,ground.snap(p,a))).sort((p,q) => dist2(q,field.homes[0])-dist2(p,field.homes[0]))[0] ?? field.homes[1];
    return a.spec.air ? way : ground.snap(way,a);
  }

  // The last guard of a camp has fallen and its gate is open.
  private liberate(units: number) {
    const {b,state} = this, {marks} = state, home = this.home;
    for (const [i,camp] of b.camps.entries()) {
      const gate = marks[i];
      if (!camp.cleared || !gate?.sealed || gate.side !== 1) continue;
      gate.side = 2;
      gate.guardPost = null;
      // Those held on an island leave together in one boat.
      const sail = !b.paths.of('captive').linked(gate,home), kind = sail ? 'freighter' as const : 'captive' as const;
      for (let n=0;n<(sail ? 1 : this.held);n++) {
        const p = b.vacancy(kind,sail ? b.paths.of(kind).snap(gate) : gate,sail ? 0 : gate.radius*.8);
        if (!p) continue;
        const a = b.spawn(kind,0,p.x,p.z);
        a.yaw = a.oldYaw = a.aim = a.oldAim = Math.atan2(home.x-p.x,home.z-p.z);
        exalt(a,(1.4+b.plan.level*.02)*this.odds);
        this.send(a,sail ? b.field.moorings[0] ?? home : home,true);
        a.goalX = a.order!.x; a.goalZ = a.order!.z;
      }
      state.sent++;
      b.obstacles();
      b.notify('Cửa trại đã mở · '+this.held+' con tin đang '+(sail ? 'lên tàu' : 'chạy')+' về',4);
    }
    const {freed} = this;
    for (const a of freed) if (dist2(a,a.kind === 'captive' ? home : a.errand!) < (b.hqs[0] ? YARD : THERE)**2) { this.vanish(a); b.score[0] += this.heads(a); }
    const shut = b.camps.length-state.sent, left = this.underway+shut*this.held;
    if (b.score[0] >= units) b.winner = 0;
    else if (b.score[0]+left < units) b.winner = 1;
  }

  // One trail for the lot that sets out next, and one for everybody already on
  // the road who is not on a trail of somebody else.
  private survey() {
    const {b,goal,state} = this, trails: Trail[] = [], {known} = this;
    this.trails = trails;
    if (b.winner != null || b.secured) return;
    const add = (key: string, kind: Kind, from: Point, to: Point, foe: boolean, due: number, keep: number) => {
      let way = known.get(key);
      if (!way || b.time >= way.until) known.set(key,way = { points:SPECS[kind].air ? [{...from},{...to}] : b.paths.of(kind).path(from,to), until:b.time+keep });
      if (way.points.length > 1) trails.push({ points:way.points, foe, due });
    };
    // Whoever has the longest way to go comes first and covers those ahead.
    const each = (list: readonly Actor[], foe: boolean, keep: number) => {
      const far = (a: Actor) => dist2(a,a.errand!);
      for (const a of list.filter(a => alive(a) && a.errand).sort((p,q) => far(q)-far(p)))
        if (!trails.some(t => !t.due && t.foe === foe && beside(a,t.points))) add('u'+a.id,a.kind,a,a.errand!,foe,0,keep);
    };
    if (goal.type === 'escort') {
      each(state.marks,false,3);
      if (state.sent < goal.total) add('out',goal.sea ? 'freighter' : 'truck',this.outset(goal.sea),this.goalpost!,false,Math.max(state.next,.1),9);
    } else if (goal.type === 'ambush') {
      // From one edge of the map to the other. How far they have got the
      // player has to find out.
      const kind = goal.sea ? 'freighter' as const : 'truck' as const, lot = this.lot;
      for (let sent=0;sent<state.sent;sent+=lot) {
        const way = this.passage(kind,sent);
        if (way && state.marks.some(a => alive(a) && a.errand && dist2(a.errand,way.to) < 1)) add('c'+sent,kind,way.from,way.to,true,0,12);
      }
      const next = state.sent < this.total ? this.passage(kind,state.sent) : undefined;
      if (next) add('c'+state.sent,kind,next.from,next.to,true,Math.max(state.next,.1),12);
    } else if (goal.type === 'slay') each(state.marks,true,1e9);
    else if (goal.type === 'rescue') each(this.freed,false,4);
  }

  // Where the player's own convoy sets out from.
  private outset(sea: boolean): Point {
    const {b} = this, {field} = b, home = field.homes[0];
    return sea ? field.moorings[0] ?? home : { x:home.x+(b.plan.raid ? 0 : 15)*field.facing(0), z:home.z-(b.plan.raid ? 0 : 3) };
  }

  private escort({units,total,sea}: Extract<Told, { type: 'escort' }>) {
    const {b,state} = this, {marks} = state, {field} = b, to = this.goalpost!, kind = sea ? 'freighter' as const : 'truck' as const;
    if (state.sent < total && b.time >= state.next) {
      const face = field.facing(0), from = this.outset(sea);
      const ground = b.paths.of(kind);
      for (let n=0;n<2 && state.sent < total;n++) {
        const p = b.vacancy(kind,ground.snap(from),n*3,face,ground.snap(to));
        if (!p) break;
        const a = b.spawn(kind,0,p.x,p.z);
        exalt(a,(1.5+b.plan.level*.02)*this.odds);
        this.send(a,to,true);
        a.goalX = a.order!.x; a.goalZ = a.order!.z;
        marks.push(a);
        state.sent++;
      }
      state.next = b.time+(b.plan.raid ? 26 : 84);
      b.notify((sea ? 'Tàu hàng' : 'Xe tải')+' đã lên đường theo vệt xanh · '+state.sent+'/'+total,3);
    }
    for (const a of marks) if (alive(a) && dist2(a,to) < (sea ? DOCKED : THERE)**2) { this.vanish(a); state.gone++; }
    b.score[0] = state.gone;
    const lost = marks.filter(a => !alive(a)).length-state.gone;
    if (total-lost < units) b.winner = 1;
    else if (state.gone+lost === total) b.winner = 0;
  }
  // Vehicles of the convoy that did not make it.
  get lost() { return this.marks.filter(a => !alive(a)).length-this.state.gone; }

  // Places along the edge of the map between which a convoy can travel, past
  // the player's base but not through it.
  private routes(kind: Kind) {
    if (this.ways) return this.ways;
    const {b} = this, ground = b.paths.of(kind), home = b.field.homes[0], doors: Point[] = [], ways: Passage[] = [];
    const add = (x: number, z: number) => { if (ground.open(x,z) && dist2({x,z},home) > 50**2) doors.push({x,z}); };
    for (let x=CELL*3-X;x<X-CELL*2;x+=CELL*3) { add(x,4-Z); add(x,Z-4); }
    for (let z=CELL*3-Z;z<Z-CELL*2;z+=CELL*3) { add(4-X,z); add(X-4,z); }
    for (const from of doors) for (const to of doors) {
      const u = to.x-from.x, v = to.z-from.z, d2 = u*u+v*v;
      if (d2 < 125**2 || d2 > 250**2 || !ground.linked(from,to)) continue;
      const t = clamp(((home.x-from.x)*u+(home.z-from.z)*v)/d2,0,1), gap = Math.sqrt(dist2(home,{ x:from.x+u*t, z:from.z+v*t }));
      if (gap > 48 && gap < 130) ways.push({from,to});
    }
    return this.ways = ways;
  }

  // How many of them come at a time, and the way each lot takes.
  private get lot() { return this.b.plan.level < 18 ? 2 : 3; }
  private passage(kind: Kind, sent: number): Passage | undefined {
    const ways = this.routes(kind);
    return ways[Math.floor((this.b.setup.seed%997)*31+sent*.5*617+sent*97)%Math.max(1,ways.length)];
  }

  private ambush({units,sea}: Extract<Told, { type: 'ambush' }>) {
    const {b,state} = this, {marks} = state, {level} = b.plan, kind = sea ? 'freighter' as const : 'truck' as const, roster = ROSTER[b.factions[1]];
    if (state.sent < this.total && b.time >= state.next) {
      const way = this.passage(kind,state.sent), lot = Math.min(this.total-state.sent,this.lot);
      if (!way) { b.winner = 0; return; }
      // Loaded as they are, they take their time.
      const pace = SPECS[kind].speed*.8;
      for (let i=0;i<lot;i++) {
        const p = b.vacancy(kind,way.from,0,Math.sign(way.to.x-way.from.x) || 1);
        if (!p) continue;
        const a = b.spawn(kind,1,p.x,p.z);
        this.send(a,way.to,true,pace);
        marks.push(a);
      }
      state.sent += lot;
      const crew = sea ? [12,12,13] : tailor([3,0,4,1,6,5],b.plan,false);
      for (let i=0;i<2+Math.floor(level/10);i++) {
        const k = roster[crew[i%crew.length]], unit: Unit = SPECS[k].hq > 1+Math.floor(level/9) ? roster[sea ? 12 : 3] : k;
        const p = b.vacancy(unit,b.paths.of(unit).snap(way.from),2);
        if (!p) continue;
        const a = b.spawn(unit,1,p.x,p.z);
        this.send(a,way.to,false,Math.min(pace,a.spec.speed));
      }
      state.next = b.time+Math.max(54,84-level*.4);
      b.notify('Đoàn '+(sea ? 'tàu' : 'xe')+' địch đang băng qua bản đồ theo vệt đỏ',3.5);
    }
    for (const a of b.actors) if (a.side === 1 && a.errand && alive(a) && dist2(a,a.errand) < THERE**2) {
      if (a.kind === kind) { this.vanish(a); state.gone++; } else a.errand = null;
    }
    const down = marks.filter(a => !alive(a)).length-state.gone;
    b.score[0] = down;
    b.score[1] = state.gone;
    if (down >= units) b.winner = 0;
    else if (this.total-state.gone < units) b.winner = 1;
  }

  // More of them come in over the edge, so there is always something to
  // shoot at. An enemy with a base builds them itself.
  private toll({prey:what,count}: Extract<Told, { type: 'toll' }>) {
    const {b,state} = this, {level} = b.plan, {field} = b, roster = ROSTER[b.factions[1]], air = what === 'air';
    if (b.score[0] >= count) { b.winner = 0; return; }
    if (b.tempo.fair || b.time < state.next) return;
    const about = b.actors.filter(a => a.side === 1 && alive(a) && (air ? a.spec.air : isShip(a.kind))).length;
    state.next = b.time+Math.max(26,46-level*.3);
    if (about > 13) return;
    const doors = air || !field.gates.length ? air ? field.entries : [field.moorings[1] ?? field.homes[1]] : field.gates, gate = doors[state.sent%doors.length];
    for (let i=0;i<2+Math.floor(level/11);i++) {
      const slot = air ? 9 : i%3 === 2 && level > 5 ? 13 : 12, kind = roster[slot], p = b.vacancy(kind,air ? gate : b.paths.of(kind).snap(gate),0,-1);
      if (!p) continue;
      const a = b.spawn(kind,1,p.x,p.z), goal = prey(b.enemy,a);
      a.yaw = a.oldYaw = a.aim = a.oldAim = Math.atan2(-p.x,-p.z);
      if (goal) b.command([a],goal);
    }
    state.sent++;
  }

  // The last battle. Friends arrive one after the other. The enemy has what
  // its workshops turn out, and nobody left who would come to its help. That
  // was different up to the eighth edition.
  private reinforce() {
    const {b,state} = this, {field} = b;
    if (b.time < state.next) return;
    const [word,slots] = ALLIES[b.factions[0]][state.sent%8], bring = (side: 0 | 1, list: readonly number[], limit: number) => {
      const roster = ROSTER[b.factions[side]], face = field.facing(side), home = field.homes[side], sea = field.moorings[side] ?? home, group: Actor[] = [];
      let there = 0;
      for (const a of b.actors) if (a.side === side && a.spec.speed && alive(a)) there++;
      for (const slot of list) {
        const kind = roster[slot];
        if (there+group.length > limit || SPECS[kind].limit && b.count(side,kind)) continue;
        const from = slot > 11 ? b.paths.of(kind).snap({ x:clamp(sea.x-face*24,6-X,X-6), z:sea.z }) : { x:clamp(home.x-face*22,8-X,X-8), z:home.z+(state.sent%2 ? 24 : -24) };
        const p = b.vacancy(kind,from,0,face);
        if (!p) continue;
        const a = b.spawn(kind,side,p.x,p.z);
        // They answer to the player, but do not take up any quarters.
        b.armies[side].count -= a.spec.qs;
        a.guest = true;
        a.yaw = a.oldYaw = a.aim = a.oldAim = face*Math.PI/2;
        group.push(a);
      }
      return group;
    };
    const friends = bring(0,slots,95), hq = b.hqs[0];
    if (friends.length) b.notify(word,4.5);
    const land = friends.filter(a => !isShip(a.kind));
    if (land.length) b.command(land,{ x:field.homes[0].x+17*field.facing(0), z:field.homes[0].z });
    const wave = state.sent, foes = b.tempo.fair ? [] : bring(1,[[4,4,3,3,0,0,1,1],[12,13,12,9,9],[5,4,4,6,1,1],[9,9,9,3,3,3],[7,5,5,4,4,2,2],[13,13,12,14,9]][wave%6],115);
    for (const a of foes) { const goal = hq && prey(b.enemy,a); if (goal) b.command([a],goal); }
    state.sent++;
    state.next = b.time+Math.max(38,58-wave*2);
  }

  // How the HUD puts it.
  get done() { return this.marks.filter(a => !alive(a)).length; }
}
