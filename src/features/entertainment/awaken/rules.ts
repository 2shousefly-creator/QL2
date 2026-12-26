import { GUARD, ROSTER, SITE_RADIUS, SPECS, clamp, dist2, isShip, type Base, type Kind, type Point, type Side, type Unit } from './arsenal';
import { alive, type Actor, type Battle, type Relay } from './battle';
import { parTime } from './campaign';
import { snapBuilding } from './construction';

export const EXIT_RADIUS = 9;
export const RESCUE = 3;
const GARRISON: readonly Unit[] = ['ares','scorpion','armadillo','ares','porcupine','scorpion','armadillo','dragonfly','zeus'];
// Later chapters open with a stronger base, so matches skip the slow start.
export const stageOf = (index: number) => index < 18 ? 1 : index < 38 ? 2 : 3;
export const enemyBase = (b: Battle) => b.goal.type !== 'storm' && b.goal.type !== 'survive' && b.goal.type !== 'trek';

function base(b: Battle, side: 0 | 1) {
  const home = b.field.homes[side], face = b.field.facing(side), units = ROSTER[b.factions[side]];
  const put = (kind: Kind, ahead: number, across: number) => {
    const p = { x:home.x+ahead*face, z:home.z+across*face };
    const at = SPECS[kind].size ? snapBuilding(kind as Base,p) : p;
    return b.spawn(kind,side,at.x,at.z);
  };
  const stage = stageOf(b.plan.index);
  const hq = b.hqs[side] = put('hq',0,0);
  hq.tier = stage;
  put('barracks',0,-6).tier = stage;
  put('tower',12,0);
  if (stage > 1) put('factory',-1.5,7.5).tier = stage-1;
  if (b.field.sea) {
    // A yard by the water makes room for building at sea.
    const mooring = b.field.moorings[side] ?? home;
    for (const kind of stage > 1 ? ['yard','shipyard'] as const : ['yard'] as const) {
      b.obstacles();
      const p = b.grid.suggest(kind,mooring,side);
      if (!b.grid.footprintError(side,kind,p)) b.spawn(kind,side,p.x,p.z).tier = kind === 'yard' ? 1 : stage-1;
    }
  }
  if (!side && b.goal.type === 'survive') {
    // Every side of the base can come under fire here.
    put('tower',-12,0);
    put('tower',0,-12);
  }
  put(units[3],6,-2);
  put(units[3],8,-5);
  put(units[0],6,2);
  put(units[0],5,3.5);
  put(units[0],7,4);
}

function guard(b: Battle, kind: Kind, side: Side, p: Point, post: Point, aim: number) {
  const a = b.spawn(kind,side,p.x,p.z);
  a.stance = 'hold';
  a.guardPost = post;
  a.aim = a.oldAim = a.yaw = a.oldYaw = aim;
  if (side !== GUARD) b.armies[side].count -= a.spec.qs;
  return a;
}

// Neutral keepers of a flag. They answer to neither army.
function neutral(b: Battle, site: Relay) {
  const n = clamp(3+Math.floor(b.plan.index*.5),3,GARRISON.length);
  const spots: readonly (readonly [number, number])[] =
    [[-5.3,-3.3],[5.3,3.3],[-4,0],[5.3,-3.3],[0,4.8],[-5.3,3.3],[4,0],[0,0],[0,-4.8]];
  for (let i=0;i<n;i++) {
    const [dx,dz] = spots[i];
    site.guards.push(guard(b,GARRISON[i],GUARD,{x:site.x+dx,z:site.z+dz},site,(dx < 0 ? -1 : 1)*Math.PI/2));
  }
}

// Enemy troops and guns dug in around a post, facing the player.
function fortify(b: Battle, post: Point, list: Actor[], guns: number) {
  const {index} = b.plan, units = ROSTER[b.factions[1]], home = b.field.homes[0];
  const level = 1+Math.floor((index+6)/12);
  const slots = [0,1,4,0,6,3,5,1,9,2,8,7].filter(i => SPECS[units[i]].hq <= level && !SPECS[units[i]].limit);
  const n = clamp(4+Math.floor(index/5),4,12), aim = Math.atan2(home.x-post.x,home.z-post.z);
  for (let i=0;i<guns;i++) {
    const kind: Base = i%3 === 1 ? 'bunker' : i%3 === 2 && index > 12 ? 'sam' : 'tower';
    const turn = aim+(i%2 ? -1 : 1)*(.55+.4*Math.floor(i/2));
    const p = b.grid.clearing(kind,{x:post.x+Math.sin(turn)*13,z:post.z+Math.cos(turn)*13});
    list.push(guard(b,kind,1,p,post,aim));
    b.obstacles();
  }
  for (let i=0;i<n;i++) {
    const across = ((i%4)-1.5)*3.1, ahead = 5.6-Math.floor(i/4)*3.4;
    const kind = units[slots[i%slots.length]];
    const p = b.paths.of(kind).snap({
      x:post.x+Math.sin(aim)*ahead+Math.cos(aim)*across, z:post.z+Math.cos(aim)*ahead-Math.sin(aim)*across,
    });
    list.push(guard(b,kind,1,p,post,aim));
  }
  // Patrol boats lie off a post on the coast.
  if (!b.field.sea) return;
  for (let i=0;i<1+Math.floor(index/16);i++) {
    const kind = units[i%3 === 2 ? 13 : 12], water = b.paths.of(kind).snap({ x:home.x*.12+post.x*.88, z:home.z*.12+post.z*.88 });
    if (dist2(water,post) > 34**2) return;
    const p = b.vacancy(kind,water);
    if (p) list.push(guard(b,kind,1,p,post,aim));
  }
}

export function deploy(b: Battle) {
  const {goal,plan,field} = b, stage = stageOf(plan.index);
  for (const army of b.armies) army.cash += (stage-1)*400;
  if (goal.type === 'survive') b.armies[0].cash += 400;
  if (goal.type === 'trek') {
    const units = ROSTER[b.factions[0]], home = field.homes[0], n = goal.units+4+stage;
    const fleet = b.field.bank(home.x,home.z) < 0;
    const slots = (fleet ? [12,12,13,12,12,13,14,12,13,12,12,13,12,12,13] : [0,3,1,4,0,3,1,4,6,0,4,5,2,7,5]).slice(0,n);
    slots.forEach((slot,i) => {
      const gap = fleet ? 6.2 : 3.6;
      const p = b.paths.of(units[slot]).snap({x:home.x+7-Math.floor(i/4)*gap,z:home.z+(i%4-1.5)*gap});
      b.spawn(units[slot],0,p.x,p.z);
    });
  } else base(b,0);
  if (enemyBase(b)) base(b,1);
  b.obstacles();
  if (goal.type === 'hunt') {
    // The silo stands behind the headquarters and counts down from the start.
    const home = field.homes[1];
    const p = b.grid.clearing('super',{x:home.x-9*field.facing(1),z:home.z-8*field.facing(1)});
    const silo = b.prize = guard(b,'super',1,p,p,Math.PI);
    silo.cooldown = goal.seconds+30;
    b.obstacles();
  }
  const guns = 1+Math.floor(plan.index/10);
  for (const camp of b.camps) if (goal.type !== 'storm' || !b.relays.some(site => dist2(site,camp) < 1)) fortify(b,camp,camp.garrison,guns);
  for (const site of b.relays) {
    if (goal.type === 'storm') {
      site.owner = 1;
      fortify(b,site,site.guards,guns+1);
    } else neutral(b,site);
  }
}

// Decide whether the mission is over. Losing a headquarters ends it at the
// moment of the explosion instead.
export function judge(b: Battle, dt: number) {
  if (b.winner != null) return;
  const {goal} = b;
  for (const camp of b.camps) if (!camp.cleared && camp.garrison.length && !camp.garrison.some(alive)) {
    camp.cleared = true;
    camp.garrison.length = 0;
    if (goal.type !== 'trek') continue;
    // Prisoners held at the post join the column.
    const units = ROSTER[b.factions[0]], stage = stageOf(b.plan.index);
    const fleet = b.field.sea && b.field.bank(b.field.homes[0].x,b.field.homes[0].z) < 0;
    for (const slot of fleet ? [12,12,13] : [[3,1,0],[4,1,3],[5,4,6]][stage-1]) {
      const p = b.vacancy(units[slot],isShip(units[slot]) ? b.paths.of(units[slot]).snap(camp) : camp);
      if (p) b.spawn(units[slot],0,p.x,p.z);
    }
    b.notify('Giải cứu ' + RESCUE + ' đơn vị');
  }
  if (goal.type === 'storm') {
    if (b.relays.every(r => r.owner === 0)) b.winner = 0;
  } else if (goal.type === 'hold') {
    for (const side of [0,1] as const) if (b.relays.filter(r => r.owner === side).length >= goal.sites) {
      b.score[side] += dt;
      if (b.score[side] >= goal.seconds) b.winner = side;
    }
  } else if (goal.type === 'supply') {
    for (const side of [0,1] as const) if (b.score[side] >= goal.crates) b.winner = side;
  } else if (goal.type === 'survive') {
    if (b.time >= goal.seconds) b.winner = 0;
  } else if (goal.type === 'hunt') {
    if (b.time >= goal.seconds) b.winner = 1;
  } else if (goal.type === 'trek') {
    const exit = b.field.exit!, team = b.actors.filter(a => !a.side && a.spec.speed && alive(a));
    b.score[0] = team.filter(a => dist2(a,exit) <= EXIT_RADIUS**2).length;
    if (b.score[0] >= goal.units) b.winner = 0;
    else if (!team.length || team.length+RESCUE*b.camps.filter(c => !c.cleared).length < goal.units) b.winner = 1;
  }
}

export function medalsOf(b: Battle): [boolean, boolean, boolean] {
  if (b.winner !== 0) return [false,false,false];
  const hq = b.hqs[0], health = hq ? hq.hp/hq.spec.hp : 0, par = parTime(b.plan);
  return [true, par ? b.time <= par : health >= .85,
    b.goal.type === 'trek' ? b.actors.filter(a => !a.side && a.spec.speed && alive(a)).length >= b.goal.units+RESCUE : health >= .6];
}

// One short figure for the HUD, with the enemy's figure where there is a race.
export type Progress = { value: string; part: number; foe?: string; urgent?: boolean };
const clock = (n: number) => { const s = Math.max(0,Math.ceil(n)); return Math.floor(s/60)+':'+String(s%60).padStart(2,'0'); };
export function progressOf(b: Battle): Progress {
  const {goal,score} = b;
  switch (goal.type) {
    case 'raze': return { value:'', part:0 };
    case 'storm': {
      const own = b.relays.filter(r => r.owner === 0).length;
      return { value:own+'/'+b.relays.length, part:own/b.relays.length };
    }
    case 'hold': {
      const own = b.relays.filter(r => r.owner === 0).length;
      return { value:own < goal.sites && !score[0] ? own+'/'+goal.sites : clock(goal.seconds-score[0]), part:score[0]/goal.seconds,
        foe:score[1] ? clock(goal.seconds-score[1]) : undefined, urgent:score[1] > goal.seconds*.6 };
    }
    case 'survive': return { value:clock(goal.seconds-b.time), part:b.time/goal.seconds };
    case 'hunt': return { value:clock(goal.seconds-b.time), part:b.time/goal.seconds, urgent:goal.seconds-b.time < 90 };
    case 'supply': return { value:score[0]+'/'+goal.crates, part:score[0]/goal.crates, foe:String(score[1]), urgent:score[1] >= goal.crates-1 };
    case 'trek': return { value:score[0]+'/'+goal.units, part:score[0]/goal.units };
  }
}

// Places worth a marker on both maps. A hidden enemy base is not one of them.
export function targetsOf(b: Battle): (Point & { radius: number; done: boolean })[] {
  switch (b.goal.type) {
    case 'storm': case 'hold': return b.relays.map(r => ({ x:r.x, z:r.z, radius:SITE_RADIUS, done:r.owner === 0 }));
    case 'trek': return [{ ...b.field.exit!, radius:EXIT_RADIUS, done:false },
      ...b.camps.filter(c => !c.cleared).map(c => ({ x:c.x, z:c.z, radius:4, done:false }))];
    case 'hunt': return b.prize ? [{ x:b.prize.x, z:b.prize.z, radius:6, done:false }] : [];
    default: return [];
  }
}
