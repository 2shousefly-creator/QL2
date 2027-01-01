import { CELL, ROSTER, SPECS, X, Z, clamp, dist2, isShip, type Point, type Unit } from './arsenal';
import type { Actor, Battle } from './battle';
import type { Enemy } from './enemy';
import { supplied } from './tempo';
import { dice } from './wits';

// An enemy without a headquarters. Its troops come over the edge of the map
// in columns, each with a character of its own, and between them scouts and
// small parties that go for whatever is held the least. Sieges have waves of
// their own since the seventh edition, see onslaught.ts.

// What a column is made of, as slots of the roster, and how large it is
// compared to a mixed one.
const KINDS = {
  mixed: [null,1], light: [[0,3,1,0,3,2],.9], armour: [[4,5,3,4,1,6],1.1], wings: [[9,9,3],.85], guns: [[7,4,0,7,1,3],1],
} as const;
type Column = keyof typeof KINDS;

// Draw a column from the roster, within a population budget.
function muster(e: Enemy, budget: number, slots: readonly number[] = e.style.roster) {
  const {b} = e, units = ROSTER[b.factions[1]];
  const level = 1 + Math.floor(e.wits.grade/14) + Math.floor(b.time/150/b.tempo.drag);
  const column: Unit[] = [];
  for (let tries = 0, left = budget; left >= 1 && tries < 60; tries++) {
    const kind = units[slots[e.choice++ % slots.length]], s = SPECS[kind];
    if (s.group === 4 || s.hq > level || s.qs > left+1) {
      if (tries % 3 !== 2) continue;
      // Never let a picky roster leave the column short.
      const spare = units[b.paths.linked ? tries % 2 ? 0 : 3 : b.factions[1] === 'kc' && tries % 2 ? 9 : 12];
      column.push(spare);
      left -= SPECS[spare].qs;
      continue;
    }
    if (s.limit && (b.count(1,kind) >= s.limit || column.includes(kind))) continue;
    column.push(kind);
    left -= s.qs;
  }
  return column;
}

// What a column marches on.
export const prey = (e: Enemy, a: Actor) => e.raiders.aim(a);

// A convoy is waylaid from the hills on either side of its road. Were they to
// come out of its destination, it would drive straight into every one of them.
const flanks = new WeakMap<Battle, Point[]>();
function waylay(b: Battle) {
  let list = flanks.get(b);
  if (!list) {
    const from = b.field.homes[0], to = b.task!.goalpost!, ground = b.paths.of(ROSTER[b.factions[1]][5]);
    list = [];
    for (let x = CELL*3-X; x < X-CELL*2; x += CELL*3) for (const z of [4-Z,Z-4]) {
      const p = {x,z}, far = Math.sqrt(dist2(p,from));
      if (far > 82 && dist2(p,to) > 70**2 && ground.open(x,z) && ground.linked(p,to)) list.push(p);
    }
    flanks.set(b,list);
  }
  return list;
}

// What is known to stand between a place on the edge and the player's base.
export const guarded = ({intel}: Enemy, p: Point, hq: Point) =>
  [.25,.5,.75].reduce((n,t) => n+intel.threat({ x:p.x+(hq.x-p.x)*t, z:p.z+(hq.z-p.z)*t },22),0);

export function surge(e: Enemy) {
  const {b,style,brain:{habits}} = e, i = e.wits.grade, {type} = b.goal, {gates} = b.field, siege = type === 'survive';
  const road = b.goal.type === 'escort' && !b.goal.sea ? waylay(b) : [], entries = road.length > 1 ? road : b.field.entries;
  e.raiders.lead();
  const enter = (kind: Unit, n: number) => {
    const doors = isShip(kind) && gates.length ? gates : entries, gate = doors[n%doors.length];
    const p = b.vacancy(kind,isShip(kind) ? b.paths.of(kind).snap(gate) : gate,0,1);
    if (!p) return null;
    const unit = b.spawn(kind,1,p.x,p.z);
    unit.yaw = unit.oldYaw = unit.aim = unit.oldAim = Math.atan2(-p.x,-p.z);
    return unit;
  };
  const {seed} = b.setup, units = ROSTER[b.factions[1]], crowd = Math.min(150,40+i*.7+e.drafts*4), hq = b.hqs[0];
  const full = b.armies[1].count > crowd, quick = units[b.paths.linked ? 3 : b.factions[1] === 'kc' ? 9 : 12];
  if (hq && b.tempo.surge && !full) {
    // Somebody comes to have a look round before the columns do.
    if (b.time > e.nextScout) {
      const a = enter(quick,seed+e.rounds*2), face = b.field.facing(0), turn = e.rounds%2 ? -1 : 1;
      if (a) {
        const way = [-1.2,-.2,.9].map(t => b.paths.of(quick).snap({ x:hq.x+Math.cos(t)*35*face, z:hq.z+Math.sin(t)*35*turn },a));
        b.command([a],way[0],null,true);
        if (a.order) a.order.route = way.slice(1);
      }
      e.rounds++;
      e.nextScout = b.time+(90-i*.5)*e.brain.watch*b.tempo.drag/e.drive;
    }
    if (b.time > e.nextSortie) {
      const party: Actor[] = [], door = seed+e.sorties*3+1;
      for (let n = 0; n < 2+Math.floor(i/(siege ? 36 : 24)+e.drafts/4); n++) {
        const a = enter(n%3 === 2 ? units[b.paths.linked ? 1 : 9] : quick,door);
        if (a) party.push(a);
      }
      const goal = e.weakSpot(hq), able = party.filter(a => e.reaches(a,goal));
      if (able.length) b.command(able,goal);
      e.sorties++;
      // Under siege the columns are trouble enough.
      e.nextSortie = b.time+(74-i*.5)*(siege ? 1.5 : 1)*style.interval*b.tempo.drag/e.drive;
    }
  }
  if (b.time < e.nextWave) return;
  if (full) { e.nextWave = b.time+6; return; }
  // In matches from before, columns stop growing and come less often once
  // supplies run down. Now they do the opposite.
  const fraction = i/54, flow = supplied(b.tempo,b.time), rich = Math.max(1,flow), spent = Math.max(0,1-flow);
  const {wave} = e, growth = wave*Math.min(1,b.tempo.wane/b.time);
  const budget = (siege ? 3 + i*.058 + growth*(.4 + i*.009)*b.tempo.swell : (3.5 + i*.13 + growth*.35)*(1-spent*.7)/Math.sqrt(b.tempo.lull))*Math.sqrt(rich);
  // People to look after are trouble enough by themselves early in a campaign.
  const ease = type === 'escort' || type === 'rescue' ? Math.min(1,.68+i*.008) : 1;
  // Every so often they come from all sides at once, and the attacks in
  // between are a little smaller for it.
  const all = !b.plan.raid && i > 1 && (siege ? wave%5 === 4 : wave%4 === 3);
  const fronts = Math.min(entries.length,all ? i < 16 ? 3 : 6 : siege ? clamp(1+Math.floor(wave/3),1,3) : (wave%3 === 1 ? 2 : 1)+Number(habits.has('swarm'))-Number(habits.has('fist') && wave%3 === 1));
  // Each column is made of something else. What does well against the troops the
  // player has been seen with comes more often, and so does what this commander
  // likes.
  const deck: Column[] = ['mixed','light','armour',...i > 9 ? ['wings'] as const : [],...i > 15 ? ['guns'] as const : []], turn = deck[(seed+wave*3)%deck.length];
  const fits = (k: Column) => { const s = KINDS[k][0] ?? style.roster; return s.reduce((n,slot) => n+e.intel.answer(units[slot]),0)/s.length+(k === turn ? .3 : 0)+(k === 'wings' && habits.has('wings') || k === 'guns' && habits.has('shell') || k === 'light' && habits.has('wolves') ? .22 : 0)+dice(seed,wave,deck.indexOf(k)+50)*.3; };
  const [slots,share] = KINDS[all || wave < 2 || !b.paths.linked || !b.tempo.surge ? 'mixed' : deck.map(k => [k,fits(k)] as const).sort((p,q) => q[1]-p[1])[0][0]];
  // Somebody who attacks in strength waits longer for it.
  const heft = !b.tempo.surge || all ? 1 : habits.has('fist') ? 1.3 : habits.has('swarm') ? .86 : 1;
  // By turns from everywhere, or where there is the least in the way.
  const sly = hq && ((seed+wave*37)%100)/100 < e.wits.part*.85, from = sly ? entries.indexOf([...entries].sort((p,q) => guarded(e,p,hq)-guarded(e,q,hq))[0]) : seed+wave;
  const troops = muster(e,budget*ease*heft*style.size*share*(all ? siege ? 1.15 : 1.5 : !b.plan.raid ? .9 : 1),slots ?? undefined);
  // A few of them draw the player's guns to the other side first.
  const lure = !!hq && !all && habits.has('decoy') && troops.length > 5 && wave%2 === 1 && entries.length > 1, columns = new Map<number,Actor[]>();
  for (const [n,kind] of troops.entries()) {
    const k = lure && n < 2 ? -1 : n%fronts, unit = enter(kind,k < 0 ? from+Math.ceil(entries.length/2) : from+k);
    if (unit) columns.set(k,[...columns.get(k) ?? [],unit]);
  }
  for (const [k,column] of columns) {
    // Whoever comes in by the same way arrives together.
    for (const team of [column.filter(a => !a.spec.air && !isShip(a.kind)),column.filter(a => a.spec.air),column.filter(a => isShip(a.kind))]) if (team.length) {
      if (lure && k >= 0) { e.raiders.pause(team,14); continue; }
      const goal = k < 0 ? e.weakSpot(hq!) : prey(e,team[0]), pace = Math.min(...team.map(a => a.spec.speed));
      if (!goal) continue;
      b.command(team,goal);
      if (b.tempo.surge) for (const a of team) if (a.order) a.order.pace = pace;
    }
  }
  e.wave++;
  const pause = siege ? 40-fraction*13 : type === 'storm' ? 78-fraction*24 : 58-fraction*16;
  e.nextWave = b.time + pause*heft*style.interval*(1+spent)*b.tempo.lull/Math.sqrt(rich);
  // Whoever is under siege has to find out alone.
  if (all && !siege) b.notify('⚠ Đợt ' + e.wave + ' · Địch tổng tấn công từ mọi phía',4);
}
