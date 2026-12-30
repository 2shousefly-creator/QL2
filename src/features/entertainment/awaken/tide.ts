import { CELL, ROSTER, SPECS, X, Z, clamp, dist2, isShip, type Point, type Unit } from './arsenal';
import { alive, canHit, type Actor, type Battle } from './battle';
import { canCommand } from './aviation';
import { rangeOf } from './combat';
import type { Enemy } from './enemy';
import { supplied } from './tempo';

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
  const level = 1 + Math.floor(b.plan.level/14) + Math.floor(b.time/150/b.tempo.drag);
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

// How far each building of the player stands from open water. Worked out
// once per turn for the whole fleet.
const shores = new WeakMap<Battle, { tick: number; list: { u: Actor; at: Point; gap: number }[] }>();
function shore(b: Battle, a: Actor) {
  let now = shores.get(b);
  if (now?.tick !== b.tick) {
    now = { tick:b.tick, list:b.actors.filter(u => !u.side && !u.spec.speed && alive(u)).map(u => {
      const at = b.paths.of(a.kind).snap(u);
      return { u, at, gap:Math.sqrt(dist2(at,u))-u.radius };
    }) };
    shores.set(b,now);
  }
  return now.list;
}

// What a column marches on: the nearest flag it lost, or the player's base.
export function prey(e: Enemy, a: Actor): Point | null {
  const {b} = e, hq = b.hqs[0];
  // Ships shell whatever their guns can reach from the water, and wait off
  // the nearest beach otherwise.
  if (hq && isShip(a.kind)) {
    const near = shore(b,a).filter(s => s.gap < rangeOf(a,s.u)-1 && canHit(a,s.u)).sort((s,t) => dist2(s.at,a)-dist2(t.at,a))[0];
    const at = near?.at ?? b.paths.of(a.kind).snap(hq);
    return !near && dist2(at,a) < 12**2 ? null : at;
  }
  // Pilots who know their trade leave the guns alone and look for something
  // that cannot shoot back.
  if (hq && a.spec.air && e.wits.part > .15 && a.id%3) return e.weakSpot(hq);
  const marks: Point[] = b.goal.type === 'storm' ? b.relays.filter(r => r.owner === 0) : [];
  // Convoys and freed prisoners are easy game, and so is what has to be kept.
  marks.push(...b.task?.bait ?? []);
  if (hq) marks.push(hq);
  else marks.push(...b.actors.filter(u => !u.side && alive(u)));
  let best: Point | null = null;
  for (const p of marks) if ((!best || dist2(p,a) < dist2(best,a)) && e.reaches(a,p)) best = p;
  return best;
}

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

// Whoever stands about goes on towards it.
export function press(e: Enemy) {
  const {b} = e;
  let idle = b.actors.filter(a => a.side === 1 && a.spec.speed && !a.guardPost && !a.order && !a.target && !a.digs.length && canCommand(a));
  // One group after another, each of them those who stand together.
  for (let room = 2+Math.round(e.wits.part*2); room > 0 && idle.length;) {
    const [a] = idle, goal = prey(e,a), {air} = a.spec, ship = isShip(a.kind);
    const group = goal ? idle.filter(u => u === a || dist2(u,a) < 20**2 && u.spec.air === air && isShip(u.kind) === ship && e.reaches(u,goal)) : [a];
    idle = idle.filter(u => !group.includes(u));
    if (!goal) continue;
    e.hands.order(group,goal);
    room--;
  }
}

// What is known to stand between a place on the edge and the player's base.
export const guarded = ({intel}: Enemy, p: Point, hq: Point) =>
  [.25,.5,.75].reduce((n,t) => n+intel.threat({ x:p.x+(hq.x-p.x)*t, z:p.z+(hq.z-p.z)*t },22),0);

export function surge(e: Enemy) {
  const {b,style} = e, i = b.plan.level, {type} = b.goal, {gates} = b.field, siege = type === 'survive';
  const road = b.goal.type === 'escort' && !b.goal.sea ? waylay(b) : [], entries = road.length > 1 ? road : b.field.entries;
  press(e);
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
      e.nextScout = b.time+(90-i*.5)*b.tempo.drag/e.drive;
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
  const fronts = all ? Math.min(i < 10 ? 3 : 6,entries.length) : siege ? clamp(1+Math.floor(wave/3),1,3) : i > 7 && wave%3 === 1 ? 2 : 1;
  const deck: Column[] = ['mixed','light',...i > 3 ? ['armour'] as const : [],...i > 6 ? ['wings'] as const : [],...i > 12 ? ['guns'] as const : []];
  const [slots,share] = KINDS[all || wave < 2 || !b.paths.linked || !b.tempo.surge ? 'mixed' : deck[(seed+wave*3)%deck.length]];
  const columns = new Map<number,Actor[]>();
  // By turns from everywhere, or where there is the least in the way.
  const sly = hq && ((seed+wave*37)%100)/100 < e.wits.part*.85, from = sly ? entries.indexOf([...entries].sort((p,q) => guarded(e,p,hq)-guarded(e,q,hq))[0]) : seed+wave;
  for (const [n,kind] of muster(e,budget*ease*style.size*share*(all ? siege ? 1.15 : 1.5 : i > 3 && !b.plan.raid ? .9 : 1),slots ?? undefined).entries()) {
    const unit = enter(kind,from+n%fronts), goal = unit && prey(e,unit);
    if (!goal) continue;
    b.command([unit],goal);
    columns.set(n%fronts,[...columns.get(n%fronts) ?? [],unit]);
  }
  // Whoever comes in by the same way arrives together.
  if (b.tempo.surge && i > 2) for (const c of columns.values()) {
    const pace = Math.min(...c.map(a => a.spec.speed));
    for (const a of c) if (a.order) a.order.pace = pace;
  }
  e.wave++;
  const pause = siege ? 40-fraction*13 : type === 'storm' ? 78-fraction*24 : 58-fraction*16;
  e.nextWave = b.time + pause*style.interval*(1+spent)*b.tempo.lull/Math.sqrt(rich);
  // Whoever is under siege has to find out alone.
  if (all && !siege) b.notify('⚠ Đợt ' + e.wave + ' · Địch tổng tấn công từ mọi phía',4);
}
