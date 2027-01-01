import { CELL, ROSTER, SPECS, X, Z, artillery, dist2, isShip, type Point, type Unit } from './arsenal';
import type { Actor, Battle } from './battle';
import type { Enemy } from './enemy';
import { sieged } from './goals';
import { tailor } from './lessons';
import { guarded, prey } from './tide';
import { dice } from './wits';

// A siege. The enemy has no base that could be attacked instead: its troops
// come over the edge of the map in waves and look for a way to the player's
// headquarters. How hard the mission is decides how many of them there are,
// what they are and how soon the next ones follow, and all three go up while
// it lasts. Nothing announces a wave: finding out where it comes from, and in
// time, is up to the player.

// What a wave is made of, as slots of the roster with a weight each, and how
// large it is compared to a mixed one.
type Recipe = { slots: readonly (readonly [slot: number, weight: number])[]; size: number; level: number };
const LAND = {
  light: { slots:[[0,3],[3,5],[4,1]], size:1, level:1 },
  infantry: { slots:[[0,4],[1,4],[2,3]], size:.95, level:1 },
  mixed: { slots:[[0,3],[1,2],[2,1.5],[3,2],[4,3],[5,2],[6,1],[7,1],[9,1]], size:1, level:1 },
  armour: { slots:[[3,2],[4,4],[5,5],[1,1],[6,1]], size:1.1, level:2 },
  wings: { slots:[[9,5],[3,1]], size:.9, level:2 },
  guns: { slots:[[7,4],[4,2],[1,2],[6,1]], size:1, level:3 },
} satisfies Record<string,Recipe>;
// Where only ships and aircraft get to.
const SEA: Record<string,Recipe> = {
  boats: { slots:[[12,4],[13,3],[14,1]], size:1, level:1 },
  wings: { slots:[[9,1]], size:.85, level:2 },
  mixed: { slots:[[12,3],[13,2],[9,3]], size:1, level:2 },
};

export type Door = Point & { side: 'Bắc' | 'Nam' | 'Đông' | 'Tây' };
const gates = new WeakMap<Battle, { land: Door[]; sea: Door[] }>();
// Every stretch along the edge of the map from which there is a way to the
// player's headquarters. Mountains that are meant to be marched round stay in
// the way: nothing comes in far from where the map expects it.
function doorsOf(b: Battle, sea: boolean) {
  let all = gates.get(b);
  if (!all) {
    const units = ROSTER[b.factions[1]], hq = b.hqs[0] ?? b.field.homes[0], {field} = b;
    const along = (kind: Unit, marks: Point[]) => {
      const ground = b.paths.of(kind), goal = ground.snap(hq), list: Door[] = [];
      const add = (x: number, z: number, side: Door['side']) => {
        const p = { x, z, side };
        if (ground.open(x,z) && ground.linked(p,goal) && dist2(p,hq) > 58**2 && marks.some(m => dist2(m,p) < 54**2)) list.push(p);
      };
      for (let x = CELL*2-X; x < X-CELL; x += CELL*1.5) { add(x,4-Z,'Bắc'); add(x,Z-4,'Nam'); }
      for (let z = CELL*2-Z; z < Z-CELL; z += CELL*1.5) { add(X-4,z,'Đông'); add(4-X,z,'Tây'); }
      return list;
    };
    all = { land:b.paths.linked ? along(units[5],field.entries) : [], sea:field.sea ? along(units[13],[...field.gates,...field.entries]) : [] };
    gates.set(b,all);
  }
  const list = sea ? all.sea : all.land, yards = b.actors.filter(a => !a.side && !a.spec.speed && a.hp > 0);
  // Never in the middle of what the player has built.
  const free = list.filter(p => !yards.some(a => dist2(a,p) < 40**2));
  return free.length ? free : list;
}

// How far the enemy has got: 1 is the first tier of its troops, 4 the last.
// Even late in the campaign the best of them need a few minutes to arrive, the
// player starts from nothing as well.
export const levelOf = (index: number, time: number) => 1+index/13*Math.min(1,.3+time/420)+time/60/Math.max(3.4,6-index*.06);
// Somebody who attacks in strength waits longer for it.
const heft = ({brain:{habits}}: Enemy) => habits.has('fist') ? 1.25 : habits.has('swarm') ? .88 : 1;
const pauseOf = (b: Battle, e: Enemy, time: number) => {
  const {goal} = b, part = sieged(goal) ? Math.min(1,time/goal.seconds) : 0;
  return Math.max(15,(50-e.wits.grade*.3)*heft(e)*Math.sqrt(e.style.interval)*(1-.2*part));
};

// What a wave is made of and where it comes in.
function draw(b: Battle, wave: number, at: number) {
  const {seed} = b.setup, e = b.enemy, i = e.wits.grade, {habits} = e.brain, level = levelOf((i+b.plan.level)/2,at/b.tempo.drag), units = ROSTER[b.factions[1]];
  const left = sieged(b.goal) ? b.goal.seconds-at : 0, final = left > 24 && left-pauseOf(b,e,at) < 26;
  const all = final || wave%(i < 16 ? 6 : 5) === (i < 16 ? 5 : 4);
  const book: Record<string,Recipe> = b.paths.linked ? LAND : SEA;
  const deck = Object.values(book).filter(r => r.level <= level);
  // What does well against the troops the player has been seen with comes more
  // often, and so does what this commander likes.
  const due = deck[(seed+wave*Math.max(1,deck.length-1))%deck.length];
  const fits = (r: Recipe) => r.slots.reduce((n,[slot,weight]) => n+e.intel.answer(units[slot])*weight,0)/r.slots.reduce((n,s) => n+s[1],0)+(r === due ? .3 : 0)+(r === book.wings && habits.has('wings') || r === book.guns && habits.has('shell') || r === book.light && habits.has('wolves') ? .22 : 0)+dice(seed,wave,deck.indexOf(r)+60)*.3;
  // Every other wave of a lesson brings what the unit is best against.
  const prey = b.plan.star && wave%2 === 0 && b.paths.linked ? tailor([0,3,0,1,3,0],b.plan,false) : null;
  const recipe: Recipe = prey && !final ? { slots:prey.map(slot => [slot,1] as const), size:1, level:1 } : all ? book.mixed : b.plan.style === 'air' && wave%2 && level >= 2 ? book.wings : deck.map(r => [r,fits(r)] as const).sort((p,q) => q[1]-p[1])[0][0];
  const sea = !b.paths.linked, doors = doorsOf(b,sea);
  const fronts = all ? i < 16 ? 2 : i < 28 ? 3 : 4 : Math.max(1,1+Number(wave%3 === 2)+Number(i > 20 && wave%2 === 1)+Number(habits.has('swarm'))-Number(habits.has('fist')));
  const chosen: Door[] = [];
  // Never from the same side twice in a row.
  const sides = [...new Set(doors.map(d => d.side))];
  let turn = Math.floor(dice(seed,0,20)*sides.length);
  for (let w = 1; w <= wave && sides.length > 1; w++) turn = (turn+1+Math.floor(dice(seed,w,20)*(sides.length-1)))%sides.length;
  let first = doors.filter(d => d.side === sides[turn]);
  // A commander who has learned from the waves before goes where the player's
  // guns are not.
  const hq = b.hqs[0];
  if (hq && wave && doors.length && dice(seed,wave,31) < e.wits.part*.85) {
    const some = Array.from({ length:8 },(_,k) => doors[Math.floor(dice(seed,wave*7,k+40)*doors.length)]);
    first = [some.map(d => [d,guarded(e,d,hq)] as const).sort((p,q) => p[1]-q[1])[0][0]];
  }
  // Each front as far away from the others as a few throws allow.
  for (let n = 0; n < fronts && doors.length; n++) {
    let best = doors[0], far = -1;
    for (let k = 0, from = n ? doors : first; k < (n ? 6 : 1); k++) {
      const p = from[Math.floor(dice(seed,wave*7+n,k)*from.length)], gap = Math.min(1e9,...chosen.map(q => dist2(p,q)));
      if (gap > far) { best = p; far = gap; }
    }
    chosen.push(best);
  }
  return { all, final, recipe, level, doors:chosen };
}

// Draw the troops of a wave from the roster, within a population budget.
function muster(e: Enemy, {slots}: Recipe, budget: number, level: number) {
  const {b} = e, units = ROSTER[b.factions[1]], list: Unit[] = [];
  const able = slots.filter(([slot]) => SPECS[units[slot]].hq <= level).map(([slot,weight]) => {
    // The better troops push the simple ones aside, without replacing them.
    const s = SPECS[units[slot]];
    return { kind:units[slot], qs:s.qs, limit:s.limit, weight:weight*.74**Math.max(0,Math.min(4,Math.floor(level))-s.hq) };
  });
  if (!able.length) able.push({ kind:units[b.paths.linked ? 3 : 12], qs:2, limit:undefined, weight:1 });
  for (let left = budget, tries = 0; left >= 1 && tries < 160; tries++) {
    const open = able.filter(a => a.qs <= left+1 && !(a.limit && b.count(1,a.kind)+list.filter(k => k === a.kind).length >= a.limit));
    if (!open.length) break;
    let pick = dice(b.setup.seed,e.choice++,3)*open.reduce((n,a) => n+a.weight,0);
    const a = open.find(o => (pick -= o.weight) <= 0) ?? open[0];
    list.push(a.kind);
    left -= a.qs;
  }
  return list;
}

// Come in at a door or right beside it.
function enter(b: Battle, kind: Unit, door: Door, n: number) {
  const list = doorsOf(b,isShip(kind)), near = list.length ? list : [door];
  // Whole columns stand side by side along the edge.
  const row = near.filter(p => dist2(p,door) < 24**2).sort((p,q) => dist2(p,door)-dist2(q,door));
  const from = row[n%Math.max(1,Math.min(row.length,1+Math.ceil(n/3)))] ?? near.slice().sort((p,q) => dist2(p,door)-dist2(q,door))[0];
  const p = b.vacancy(kind,from,0,1);
  if (!p) return null;
  const unit = b.spawn(kind,1,p.x,p.z);
  unit.yaw = unit.oldYaw = unit.aim = unit.oldAim = Math.atan2(from.side === 'Đông' ? -1 : from.side === 'Tây' ? 1 : 0,from.side === 'Bắc' ? 1 : from.side === 'Nam' ? -1 : 0);
  return unit;
}

export function besiege(e: Enemy) {
  const {b,style,brain:{habits}} = e, i = e.wits.grade, units = ROSTER[b.factions[1]], hq = b.hqs[0];
  e.raiders.lead();
  if (!hq) return;
  const crowd = Math.min(150,46+i*1.5), full = b.armies[1].count > crowd;
  // Between the waves small quick parties go for whatever is held the least.
  if (!full && b.time > e.nextSortie) {
    const doors = doorsOf(b,!b.paths.linked), door = doors[Math.floor(dice(b.setup.seed,e.sorties,11)*doors.length)], party: Actor[] = [];
    const quick = b.paths.linked ? [units[3],units[3],units[i > 12 ? 9 : 0]] : [units[12],units[12],units[9]];
    if (door) for (let n = 0; n < 2+Math.floor(i/20); n++) {
      const a = enter(b,quick[n%3],door,n);
      if (a) party.push(a);
    }
    const goal = e.weakSpot(hq), able = party.filter(a => e.reaches(a,goal));
    if (able.length) b.command(able,goal);
    e.sorties++;
    e.nextSortie = b.time+(118-i*.8)*Math.sqrt(style.interval*b.tempo.drag);
  }
  if (b.time < e.nextWave) return;
  if (full) { e.nextWave = b.time+5; return; }
  const {wave} = e, {all,final,recipe,level,doors} = draw(b,wave,e.nextWave);
  if (!doors.length) { e.nextWave = b.time+20; return; }
  // Columns that keep together and help each other need fewer men.
  const budget = (3.8+i*.085+wave*(.55+i*.0048)*Math.sqrt(style.interval))*b.tempo.waves*Math.sqrt(style.size)*recipe.size*(all ? 1.35 : heft(e))*(1-.16*e.wits.part);
  const list = muster(e,recipe,budget,level);
  // The heaviest of all leads a general assault late in the campaign.
  const boss = units[!b.paths.linked ? 14 : b.plan.style === 'air' ? 11 : 8];
  if (all && level >= 4 && i > 18 && !b.count(1,boss)) list.unshift(boss);
  const columns: Actor[][] = doors.map(() => []), lot: Actor[] = [];
  // A few quick ones draw the player's guns to the other side first.
  const far = !all && habits.has('decoy') && wave%2 === 1 && list.length > 5 ? doorsOf(b,!b.paths.linked).sort((p,q) => dist2(q,doors[0])-dist2(p,doors[0]))[0] : null;
  for (const [n,kind] of list.entries()) {
    const k = n%doors.length, bait = !!far && lot.length < 2 && SPECS[kind].group < 2 && !artillery(kind), unit = enter(b,kind,bait ? far! : doors[k],Math.floor(n/doors.length));
    if (unit) (bait ? lot : columns[k]).push(unit);
  }
  if (lot.length) b.command(lot,e.weakSpot(hq));
  // What the player has to look after draws every other column, and some would
  // rather have whatever stands by itself.
  const aims: Point[] = [hq,...b.task?.bait ?? []];
  for (const [k,column] of columns.entries()) {
    if (lot.length) { e.raiders.pause(column,13); continue; }
    const aim = habits.has('wolves') && !all && (wave+k)%2 ? e.weakSpot(hq) : aims[(wave+k)%aims.length];
    const land = column.filter(a => !isShip(a.kind) && !a.spec.air), rest = column.filter(a => !land.includes(a));
    if (land.length) b.command(land,{ x:aim.x, z:aim.z });
    for (const a of rest) { const goal = prey(e,a); if (goal) b.command([a],goal); }
    // Whoever comes in by the same way arrives together. Guns on tracks follow.
    const line = land.filter(a => !artillery(a.kind)), pace = Math.min(...line.map(a => a.spec.speed));
    for (const a of line) if (a.order) a.order.pace = pace;
  }
  e.wave++;
  e.nextWave = final && sieged(b.goal) ? b.goal.seconds+30 : b.time+pauseOf(b,e,b.time);
}
