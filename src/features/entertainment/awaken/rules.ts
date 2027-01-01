import { BAYS, CELL, GUARD, drawOf, HQ_RESERVE, ROSTER, SITE_RADIUS, SPECS, clamp, dist2, isShip, type Base, type Kind, type Point, type Side, type Unit } from './arsenal';
import { alive, visible, type Actor, type Battle, type Relay } from './battle';
import { gradeOf, profile } from './career';
import { cast, raise } from './combat';
import { snapBuilding } from './construction';
import { station } from './aviation';
import type { Gear } from './goals';
import { LESSONS, tailor } from './lessons';

// Ships need far more room than tanks. The circle has to hold a whole convoy
// that drew up in its usual formation after one single order.
const exitRadius = (b: Battle) => b.field.afloat(b.field.exit!.x,b.field.exit!.z) ? 25 : 12;
const GARRISON: readonly Unit[] = ['marine','b41','xcb01','marine','shilka','b41','xcb01','mi171','abrams'];
// Later chapters open with a stronger base, so matches skip the slow start.
export const stageOf = (index: number) => index < 18 ? 1 : index < 38 ? 2 : 3;
export const enemyBase = (b: Battle) => !b.plan.loose;

function base(b: Battle, side: 0 | 1) {
  const home = b.field.homes[side], face = b.field.facing(side), units = ROSTER[b.factions[side]];
  const put = (kind: Kind, ahead: number, across: number) => {
    const p = { x:home.x+ahead*face, z:home.z+across*face };
    const at = SPECS[kind].size ? snapBuilding(kind as Base,p) : p;
    return b.spawn(kind,side,at.x,at.z);
  };
  const stage = stageOf(b.plan.level);
  const hq = b.hqs[side] = put('hq',0,0);
  raise(hq,stage);
  raise(put('barracks',0,-10.5),stage);
  // In front of the forecourt, which is left free to build on.
  put('tower',20,0);
  if (stage > 1) raise(put('factory',0,12),stage-1);
  if (b.field.sea) {
    // A yard by the water makes room for building at sea.
    const mooring = b.field.moorings[side] ?? home;
    for (const kind of stage > 1 ? ['yard','shipyard'] as const : ['yard'] as const) {
      b.obstacles();
      let p = b.grid.suggest(kind,mooring,side);
      if (kind === 'yard') {
        // Where the zone around the headquarters ends short of the beach, or
        // only just reaches it, the yard goes down there: there has to be
        // room for slipways and bastions.
        const {left,right,top,bottom} = b.grid.zone(p,profile(kind,b.tech[side].yard,b.factions[side]).zone,side);
        let wet = 0;
        for (let x=left+CELL/2;x<right;x+=CELL) for (let z=top+CELL/2;z<bottom;z+=CELL) wet += Number(b.field.bank(x,z) < -1);
        if (wet < 30) {
          p = b.grid.clearing(kind,mooring);
          b.spawn(kind,side,p.x,p.z);
          continue;
        }
      }
      if (!b.grid.footprintError(side,kind,p)) raise(b.spawn(kind,side,p.x,p.z),kind === 'yard' ? 1 : stage-1);
    }
  }
  if (!side && (b.goal.type === 'survive' || b.goal.type === 'guard')) {
    // Every side of the base can come under fire here.
    put('tower',-13.5,0);
    put('tower',0,-16.5);
  }
  put(units[3],20,-6);
  put(units[3],22,-9.5);
  put(units[0],19.5,5.5);
  put(units[0],18.5,7.5);
  put(units[0],21,7);
}

// Power stations for whatever stands there, behind the headquarters and some
// way apart, so that nobody hits all of them at once.
function wire(b: Battle, side: 0 | 1, spare: number) {
  const hq = b.hqs[side];
  if (!hq) return;
  const own = b.actors.filter(a => a.side === side && a.spec.size && !a.guardPost), face = b.field.facing(side);
  let left = own.reduce((n,a) => n+drawOf(a.kind,a.tier),0)+spare-hq.spec.power-HQ_RESERVE[hq.tier-1]+HQ_RESERVE[0];
  for (let i=0;left>0;i++) {
    b.obstacles();
    const p = b.grid.suggest('power',{ x:hq.x-(9+3*(i%2))*face, z:hq.z+[-7,7,0,-13,13,-3,3,9,-9][i%9]*face },side);
    if (b.grid.footprintError(side,'power',p)) return;
    left -= b.spawn('power',side,p.x,p.z).spec.power;
  }
  b.obstacles();
}

export function guard(b: Battle, kind: Kind, side: Side, p: Point, post: Point, aim: number) {
  const a = b.spawn(kind,side,p.x,p.z);
  // Next to the sandbags of the post, never on top of them.
  for (const o of b.land.outposts) if (o.solid && a.spec.speed) {
    const gap = o.radius+.85+(kind === 'rifleman' ? 0 : a.box.width*.4), d = Math.sqrt(dist2(a,o));
    if (d >= gap) continue;
    const s = d > .2 ? { x:(a.x-o.x)/d, z:(a.z-o.z)/d } : { x:1, z:0 };
    a.x = a.oldX = o.x+s.x*gap;
    a.z = a.oldZ = o.z+s.z*gap;
  }
  a.stance = 'hold';
  a.guardPost = post;
  a.aim = a.oldAim = a.yaw = a.oldYaw = aim;
  if (side !== GUARD) b.armies[side].count -= a.spec.qs;
  return a;
}

// Neutral keepers of a flag. They answer to neither army. A flag is worth twice
// as much next to a headquarters since that earns half, so the first one has
// to be within reach of the army somebody has after three or four minutes. All
// nine of them only stand there near the end of the campaign.
function neutral(b: Battle, site: Relay) {
  const {level} = b.plan, n = clamp(3+Math.floor(level*.25),3,level > 40 ? 9 : 8);
  const spots: readonly (readonly [number, number])[] =
    [[-5.3,-3.3],[5.3,3.3],[-4,0],[5.3,-3.3],[0,4.8],[-5.3,3.3],[4,0],[0,0],[0,-4.8]];
  for (let i=0;i<n;i++) {
    const [dx,dz] = spots[i];
    site.guards.push(guard(b,GARRISON[i],GUARD,{x:site.x+dx,z:site.z+dz},site,(dx < 0 ? -1 : 1)*Math.PI/2));
  }
}

// Enemy troops and guns dug in around a post, facing the player. `clear` is
// how much room whatever stands in the middle of it takes up.
export function fortify(b: Battle, post: Point, list: Actor[], guns: number, troops = 0, boats = true, clear = 0, share = 1) {
  // What stands there from the start grows a little slower than the campaign.
  const index = (b.plan.level+gradeOf(b.plan.index))/2, units = ROSTER[b.factions[1]], home = b.field.homes[0];
  const level = 1+Math.floor((index+6)/12);
  const slots = tailor([0,1,4,0,6,3,5,1,9,2,8,7],b.plan,false).filter(i => SPECS[units[i]].hq <= level && !SPECS[units[i]].limit);
  const n = troops || Math.max(3,Math.round(clamp(4+Math.floor(index/5),4,12)*b.tempo.posts*share)), aim = Math.atan2(home.x-post.x,home.z-post.z);
  for (let i=0;i<guns;i++) {
    const kind: Base = i%3 === 1 ? 'bunker' : i%3 === 2 && index > 12 ? 'sam' : 'tower';
    const turn = aim+(i%2 ? -1 : 1)*(.55+.4*Math.floor(i/2));
    const p = b.grid.clearing(kind,{x:post.x+Math.sin(turn)*13,z:post.z+Math.cos(turn)*13});
    list.push(guard(b,kind,1,p,post,aim));
    b.obstacles();
  }
  for (let i=0;i<n;i++) {
    const across = ((i%4)-1.5)*3.1, ahead = clear ? clear+3.4+Math.floor(i/4)*3.2 : 5.6-Math.floor(i/4)*3.4;
    const kind = units[slots[i%slots.length]];
    const p = b.paths.of(kind).snap({
      x:post.x+Math.sin(aim)*ahead+Math.cos(aim)*across, z:post.z+Math.cos(aim)*ahead-Math.sin(aim)*across,
    });
    list.push(guard(b,kind,1,p,post,aim));
  }
  // Patrol boats lie off a post on the coast.
  if (!b.field.sea || !boats) return;
  for (let i=0;i<Math.max(1,Math.round((1+Math.floor(index/16))*share));i++) {
    const kind = units[i%3 === 2 ? 13 : 12], water = b.paths.of(kind).snap({ x:home.x*.12+post.x*.88, z:home.z*.12+post.z*.88 });
    if (dist2(water,post) > 34**2) return;
    const p = b.vacancy(kind,water);
    if (!p) continue;
    // Only a fleet can be asked to sink them before the post counts as taken.
    const boat = guard(b,kind,1,p,post,aim);
    if (b.field.bank(home.x,home.z) < 0) list.push(boat);
  }
}

// The army of a raid. It has no base and has to do with what it brings.
const RAID = [0,3,1,4,0,3,1,4,6,0,4,5,2,7,5], PARTIES: Record<Gear, readonly number[]> = {
  air: [9,9,3,9,0,9,9,6,9,3,9,0,9,9,6], navy: [12,12,13,12,12,13,14,12,13,12,12,13,12,12,13], armour: [4,4,3,1,4,6,5,4,7,3,4,5,1,4,8],
  foot: [0,0,1,2,0,1,0,2,3,1,0,2,1,0,0], guns: [7,4,0,7,3,1,6,7,4,0,1,7,5,3,7],
};
// Hardly any ship of the rebels can fire at aircraft, so gunships escort theirs.
const REBELS = [12,13,9,12,12,13,14,9,13,12,9,13,12,12,13];
function column(b: Battle, n: number) {
  const units = ROSTER[b.factions[0]], {field,plan} = b, {gear} = plan, home = field.homes[0], fleet = field.bank(home.x,home.z) < 0 || gear === 'navy';
  const from = fleet && field.bank(home.x,home.z) >= 0 ? field.moorings[0] ?? home : home;
  const usual = fleet ? b.factions[0] === 'kc' ? REBELS : PARTIES.navy : gear ? PARTIES[gear] : RAID;
  // The ones it is a lesson about make up half of the column.
  const star = (plan.star ?? []).map(k => units.indexOf(k)), slots = star.length ? usual.map((slot,i) => i%2 ? slot : star[i/2%star.length]) : usual;
  const kinds: Unit[] = [];
  for (let i=0;i<n;i++) {
    const kind = units[slots[i%slots.length]];
    kinds.push(SPECS[kind].limit && kinds.includes(kind) ? units[usual[0]] : kind);
  }
  // Ranks as far apart as the hulls in them are long, and heavy armour in a
  // wider front, so that nobody starts on top of somebody else.
  const wide = kinds.some(k => SPECS[k].radius > 1.15), files = wide && !fleet ? 5 : 4, face = field.facing(0);
  const across = fleet ? 6.2 : Math.max(3.6,...kinds.map(k => SPECS[k].radius*2.2+.8));
  let back = 0;
  for (let i=0;i<n;i+=files) {
    const rank = kinds.slice(i,i+files), deep = fleet ? 6.2 : Math.max(3.6,...rank.map(k => SPECS[k].radius*3.7+.6));
    for (const [j,kind] of rank.entries()) {
      const p = b.paths.of(kind).snap({ x:from.x+(7-back)*face, z:from.z+(j-(files-1)/2)*across });
      b.spawn(kind,0,p.x,p.z);
    }
    back += deep;
  }
}

// What the player's base has on top of the usual when a mission is about one
// arm of the service. A workshop that is already there is improved instead.
function quarters(b: Battle) {
  const {field} = b, units = ROSTER[b.factions[0]], home = field.homes[0], face = field.facing(0);
  const build = (kind: Base, near: Point, tier = 1, another = kind === 'tower') => {
    const old = b.actors.find(a => !a.side && a.kind === kind);
    if (old && !another) return raise(old,Math.max(old.tier,tier));
    b.obstacles();
    const p = b.grid.suggest(kind,near,0);
    if (b.grid.footprintError(0,kind,p)) return null;
    const a = b.spawn(kind,0,p.x,p.z);
    return raise(a,SPECS[kind].upgrades ? tier : 1);
  };
  const call = (slots: readonly number[], at: Point) => {
    b.obstacles();
    return slots.flatMap((slot,i) => {
      const kind = units[slot], p = b.vacancy(kind,b.paths.of(kind).snap(at),1+Math.floor(i/6)*2,face);
      return p ? [b.spawn(kind,0,p.x,p.z)] : [];
    });
  };
  return { home, face, build, call, front:{ x:home.x+26*face, z:home.z } };
}
function outfit(b: Battle, gear: Gear) {
  const {field,plan} = b, stage = stageOf(plan.level), units = ROSTER[b.factions[0]], late = stage > 1, {home,face,build,call,front:field2} = quarters(b);
  if (gear === 'air') {
    const works = build('airfield',{ x:home.x-6*face, z:home.z-12 },Math.max(2,stage));
    b.obstacles();
    if (works) for (let bay=0;bay<(late ? 4 : 2);bay++) station(b.spawn(units[10],0,works.x,works.z),works,bay);
    call([9,9,...late ? [9] : []],field2);
  } else if (gear === 'navy') {
    const mooring = field.moorings[0] ?? home;
    build('yard',mooring);
    build('shipyard',mooring,stage);
    call([12,12,13,...late ? [13] : []],mooring);
  } else if (gear === 'armour') {
    build('factory',{ x:home.x, z:home.z+12 },Math.min(3,stage+1));
    call(late ? [4,4,5,4,6] : [4,4,3,3],field2);
  } else if (gear === 'foot') {
    build('barracks',{ x:home.x, z:home.z-10.5 },Math.min(3,stage+1));
    call(late ? [0,0,1,1,2,2,0,0] : [0,0,0,1,1,2],field2);
  } else {
    build('special',{ x:home.x-9*face, z:home.z },stage);
    build('tower',{ x:home.x+12*face, z:home.z-12 });
    build('tower',{ x:home.x+12*face, z:home.z+12 });
    call(late ? [7,7,6,4] : [7,6,4],field2);
  }
}

// How many of the units a lesson is about the player's army has from the start.
const lent = (kind: Unit, stage: number) => clamp(Math.round((9+stage*3)/SPECS[kind].qs),1,SPECS[kind].limit ?? 6);
// A lesson: these come on top of everything else and take up no quarters. The
// workshop that turns out more of them stands as well, and the enemy has a few
// of what they are good against.
function lend(b: Battle, star: readonly Unit[]) {
  const {field,plan} = b, stage = stageOf(plan.level), {home,face,build,call,front} = quarters(b), roster = ROSTER[b.factions[0]];
  for (const kind of star) {
    const s = SPECS[kind], mooring = field.moorings[0] ?? home, n = Math.max(1,Math.round(lent(kind,stage)/star.length)), ship = isShip(kind);
    if (ship) build('yard',mooring);
    build(s.producer!,ship ? mooring : { x:home.x-6*face, z:home.z+(s.air ? -11 : 11) },Math.min(s.tier,stage+1));
    let group: Actor[] = [];
    if (s.group === 4) {
      for (let i=0;i<n;i+=BAYS) {
        const works = build('airfield',{ x:home.x-6*face, z:home.z+(i%8 ? 12 : -12) },Math.max(2,s.tier),i > 0);
        b.obstacles();
        if (works) for (let bay=0;bay<Math.min(BAYS,n-i);bay++) {
          const a = b.spawn(kind,0,works.x,works.z);
          station(a,works,bay);
          group.push(a);
        }
      }
    } else group = call(Array.from({ length:n },() => roster.indexOf(kind)),ship ? mooring : front);
    for (const a of group) { a.guest = true; b.armies[0].count -= s.qs; }
  }
  const foe = b.hqs[1], units = ROSTER[b.factions[1]], foes = foe ? field.homes[1] : null;
  if (!foes) return;
  // Half of what the player has been lent, as neither side earns enough to
  // make up for a bad start in a hurry any more.
  let left = Math.max(5+stage*2,b.actors.reduce((n,a) => n+(a.guest && !a.side ? a.spec.qs : 0),0)*.5);
  b.obstacles();
  const slots = [...new Set(star.flatMap(k => LESSONS[k].prey))];
  for (const slot of [...slots,...slots,...slots]) {
    const kind = units[slot], s = SPECS[kind], at = isShip(kind) ? field.moorings[1] ?? foes : { x:foes.x-24*face, z:foes.z };
    if (s.hq > stage+1 || s.group === 4 || s.qs > left) continue;
    const p = b.vacancy(kind,b.paths.of(kind).snap(at),1,-face);
    if (!p) continue;
    b.spawn(kind,1,p.x,p.z);
    left -= s.qs;
  }
}

// Both sides have been getting ready for the last battle for a long time.
function arm(b: Battle, side: 0 | 1) {
  const {field} = b, home = field.homes[side], face = field.facing(side), units = ROSTER[b.factions[side]];
  raise(b.hqs[side]!,5);
  for (const a of b.actors) if (a.side === side && a.spec.upgrades) raise(a,Math.max(a.tier,a.spec.upgrades.length+1));
  const put = (kind: Base, ahead: number, across: number, near: Point = { x:home.x+ahead*face, z:home.z+across*face }) => {
    b.obstacles();
    const p = b.grid.suggest(kind,near,side);
    if (b.grid.footprintError(side,kind,p)) return null;
    const a = b.spawn(kind,side,p.x,p.z);
    if (a.spec.upgrades) raise(a,a.spec.upgrades.length+1);
    return a;
  };
  put('yard',9,14); put('yard',9,-15);
  put('special',-10,-3); put('barracks',1,-14); put('factory',-4,16); const works = put('airfield',-10,9);
  if (field.moorings[side]) put('shipyard',0,0,field.moorings[side]);
  for (const [kind,ahead,across] of [['tower',19,-9],['tower',19,9],['bunker',22,-3],['bunker',22,4],['sam',12,-12],['sam',12,12],['sam',-3,-18],['tower',16,20]] as const) put(kind,ahead,across);
  if (field.moorings[side]) put('bastion',0,0,{ x:field.moorings[side].x+8*face, z:field.moorings[side].z });
  if (side && !b.tempo.fair) put('super',-18,2);
  b.obstacles();
  if (works) for (let bay=0;bay<BAYS;bay++) station(b.spawn(units[10],side,works.x,works.z),works,bay);
  const call = (slots: readonly number[], at: Point) => {
    for (const [i,slot] of slots.entries()) {
      const kind = units[slot], p = b.vacancy(kind,b.paths.of(kind).snap(at),1+Math.floor(i/6)*2.4,face);
      if (!p) continue;
      b.spawn(kind,side,p.x,p.z);
    }
  };
  call([0,0,0,1,1,2,3,3,4,4,4,5,5,6,7,8],{ x:home.x+27*face, z:home.z });
  call([9,9,9],{ x:home.x+16*face, z:home.z-16*face });
  if (field.moorings[side]) call([12,12,13,13,14],field.moorings[side]);
  b.armies[side].cash += 3200;
}

export function deploy(b: Battle) {
  const {goal,plan,field} = b, stage = stageOf(plan.level);
  b.grid.ample = true;
  for (const army of b.armies) army.cash += (stage-1)*400+b.tempo.cash;
  if (goal.type === 'survive') b.armies[0].cash += 400;
  if (goal.type === 'guard' || goal.type === 'escort') b.armies[0].cash += 200;
  if (plan.raid) column(b,goal.type === 'trek' ? goal.units+stage+(b.tempo.relaunch ? 1 : 4) : 11+stage*2+Math.floor(plan.level/14));
  else {
    base(b,0);
    if (plan.gear) outfit(b,plan.gear);
  }
  if (enemyBase(b)) base(b,1);
  if (plan.star && !plan.raid) lend(b,plan.star);
  if (goal.type === 'final') { arm(b,0); arm(b,1); }
  for (const side of [0,1] as const) wire(b,side,goal.type === 'final' ? 80 : (stage-1)*50);
  b.grid.ample = false;
  b.obstacles();
  if (enemyBase(b) && b.tempo.guard) {
    // The home guard stands in front of the headquarters.
    const home = field.homes[1];
    fortify(b,{ x:home.x+22*field.facing(1), z:home.z },[],b.tempo.guns,b.tempo.guard,false);
    b.obstacles();
  }
  if (b.drops) for (let i=0;i<b.tempo.van;i++) {
    const kind = ROSTER[b.factions[1]][[0,3,1,0,4,3][i%6]], [camp] = b.drops.camps;
    const p = SPECS[kind].hq > 1+Math.floor(plan.level/8) ? null : b.vacancy(kind,{ x:camp.x+(Math.floor(i/3)-1)*4*field.facing(0), z:camp.z+(i%3-1)*4 });
    if (p) b.spawn(kind,1,p.x,p.z);
  }
  if (goal.type === 'hunt') {
    // The silo stands behind the headquarters and counts down from the start.
    const home = field.homes[1];
    const p = b.grid.clearing('super',{x:home.x-9*field.facing(1),z:home.z-8*field.facing(1)});
    const silo = b.prize = guard(b,'super',1,p,p,Math.PI);
    silo.armed = true;
    silo.cooldown = goal.seconds+(b.tempo.relaunch ? 0 : 30);
    b.obstacles();
  }
  const guns = Math.min(1+Math.floor(plan.level/10),plan.raid && b.tempo.relaunch ? 3 : goal.type === 'escort' ? 2 : 9);
  if (!b.task?.deploy()) for (const camp of b.camps) if (goal.type !== 'storm' || !b.relays.some(site => dist2(site,camp) < 1)) fortify(b,camp,camp.garrison,guns);
  for (const site of b.relays) {
    if (goal.type === 'storm') {
      site.owner = 1;
      fortify(b,site,site.guards,guns,0,true,0,.8);
    // A flag beside a camp is held by whoever holds the camp. Anybody else
    // there would fight it out with the garrison before the player arrives.
    } else if (b.task && b.camps.some(c => c.garrison.length && dist2(c,site) < 30**2)) site.owner = 1;
    // Nobody holds the flags in between while both armies race for crates.
    else if (!b.drops) neutral(b,site);
  }
}

// The superweapon of a hunt goes off when its count runs out, at whatever the
// player has the most of in one place, and is loaded again. The heart of the
// base is the last thing it aims at.
function bombard(b: Battle, silo: Actor) {
  const hq = b.hqs[0], team = b.actors.filter(a => !a.side && alive(a) && !a.spec.air), reach = silo.spec.splash**2;
  let mark: Actor | null = null, best = 0;
  for (const a of team) {
    let worth = 0;
    for (const u of team) if (dist2(a,u) < reach) worth += u.spec.cost;
    if (hq && dist2(a,hq) < reach) worth *= .3;
    if (worth > best) { best = worth; mark = a; }
  }
  if (!mark) return;
  cast(b,silo,mark);
}

// Decide whether the mission is over. Losing a headquarters ends it at the
// moment of the explosion instead, and the fall of the enemy's wins it while
// play goes on.
export function judge(b: Battle, dt: number) {
  if (b.winner != null) return;
  if (b.secured) {
    // The last building ends it, or the loss of the last of the player's own.
    if (!b.works.length || !b.actors.some(a => !a.side && alive(a))) b.winner = 0;
    return;
  }
  const {goal} = b;
  for (const camp of b.camps) if (!camp.cleared && camp.garrison.length && !camp.garrison.some(alive)) {
    camp.cleared = true;
    camp.garrison.length = 0;
    if (goal.type !== 'trek') continue;
    // Prisoners held at the post join the column.
    const units = ROSTER[b.factions[0]], stage = stageOf(b.plan.level);
    const fleet = b.field.sea && b.field.bank(b.field.homes[0].x,b.field.homes[0].z) < 0;
    for (const slot of fleet ? (b.factions[0] === 'kc' ? [13,12,9,12,13] : [12,12,13,12,13]).slice(0,b.tempo.rescue) : [[3,1,0,0,3],[4,1,3,0,1],[5,4,6,1,3]][stage-1].slice(0,b.tempo.rescue)) {
      const p = b.vacancy(units[slot],isShip(units[slot]) ? b.paths.of(units[slot]).snap(camp) : camp);
      if (p) b.spawn(units[slot],0,p.x,p.z);
    }
    b.notify('Giải cứu ' + b.tempo.rescue + ' đơn vị');
  }
  if (b.task) {
    b.task.step();
    // Nobody left to fight with, and nowhere to get anybody from.
    if (b.plan.raid && b.winner == null && !b.actors.some(a => !a.side && a.spec.speed && a.spec.gun && alive(a))) b.winner = 1;
  } else if (goal.type === 'storm') {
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
    if (!b.tempo.relaunch) { if (b.time >= goal.seconds) b.winner = 1; }
    else if (b.prize && b.prize.cooldown <= 0 && !b.prize.cast) bombard(b,b.prize);
  } else if (goal.type === 'trek') {
    if (b.time >= goal.seconds && b.time-dt < goal.seconds && b.time > 1) b.notify('Điểm rút đã mở',4);
    const exit = b.field.exit!, reach = exitRadius(b), team = b.actors.filter(a => !a.side && a.spec.speed && alive(a));
    // Whoever a helicopter carries comes along with it.
    const heads = (list: Actor[]) => list.reduce((n,a) => n+1+a.cargo.length,0), left = heads(team);
    b.score[0] = heads(team.filter(a => dist2(a,exit) <= reach**2));
    if (b.score[0] >= goal.units && b.time >= goal.seconds) b.winner = 0;
    else if (!team.length || left+b.tempo.rescue*b.camps.filter(c => !c.cleared).length < goal.units) b.winner = 1;
  }
}

// One short figure for the HUD, with the enemy's figure where there is a race.
export type Progress = { value: string; part: number; foe?: string; urgent?: boolean };
const clock = (n: number) => { const s = Math.max(0,Math.ceil(n)); return Math.floor(s/60)+':'+String(s%60).padStart(2,'0'); };
export function progressOf(b: Battle): Progress {
  const {goal,score} = b;
  if (b.secured) { const left = b.works.length; return { value:String(left), part:1-left/b.secured.works }; }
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
    case 'hunt': {
      const left = b.tempo.relaunch && b.prize ? b.prize.cooldown : goal.seconds-b.time;
      return { value:clock(left), part:1-clamp(left/goal.seconds,0,1), urgent:left < 90 };
    }
    case 'supply': return { value:score[0]+'/'+goal.crates, part:score[0]/goal.crates, foe:String(score[1]), urgent:score[1] >= goal.crates-1 };
    case 'strike': case 'slay': {
      const done = b.task!.done, left = goal.seconds-b.time, all = b.task!.marks.length || goal.count;
      const fled = goal.type === 'slay' && b.task!.state.fled;
      return { value:(all > 1 ? done+'/'+all : '')+(goal.seconds ? (all > 1 ? ' · ' : '')+(fled ? 'Đang chạy!' : clock(left)) : all > 1 ? '' : '0/1'), part:done/all, urgent:!!goal.seconds && left < 90 };
    }
    case 'rescue': return { value:score[0]+'/'+goal.units, part:score[0]/goal.units };
    case 'escort': return { value:score[0]+'/'+goal.units, part:score[0]/goal.units, foe:b.task!.lost ? '−'+b.task!.lost : undefined, urgent:goal.total-b.task!.lost === goal.units };
    case 'ambush': return { value:score[0]+'/'+goal.units, part:score[0]/goal.units, foe:score[1] ? '−'+score[1] : undefined, urgent:b.task!.total-score[1] <= goal.units+1 };
    case 'guard': {
      const own = b.task!.marks.length-b.task!.done;
      return { value:clock(goal.seconds-b.time)+(goal.count > 1 ? ' · '+own+'/'+goal.count : ''), part:b.time/goal.seconds, urgent:own === goal.keep && b.task!.done > 0 };
    }
    case 'toll': return { value:score[0]+'/'+goal.count, part:score[0]/goal.count };
    case 'final': { const {done} = b.task!; return { value:done < 3 ? 'Khiên '+done+'/3' : 'HQ địch', part:done/4 }; }
    case 'trek': return { value:(b.time < goal.seconds ? clock(goal.seconds-b.time)+' · ' : '')+score[0]+'/'+goal.units, part:score[0]/goal.units };
  }
}

// Places worth a marker on both maps. Nothing but the player's own and what
// both armies race for is known from the start. Whatever has to be destroyed,
// taken or freed is `foe`: it must be scouted first, and only then does it
// carry a mark, without a pointer that would show the way to it.
export type Spot = Point & { radius: number; done: boolean; own?: boolean; foe?: boolean };
export function targetsOf(b: Battle): Spot[] {
  const {goal,task} = b;
  // A building is remembered, anything that drives is only there while seen.
  const foes = (list: readonly Actor[], radius: (a: Actor) => number) => list.filter(a => alive(a) && (visible(a) || b.recon.buildings.has(a.id)))
    .map(a => ({ x:a.x, z:a.z, radius:radius(a), done:false, foe:true }));
  if (b.secured) return foes(b.works,a => a.radius+1);
  const own = (list: readonly Actor[], radius: (a: Actor) => number) => list.map(a => ({ x:a.x, z:a.z, radius:radius(a), done:true, own:true }));
  switch (goal.type) {
    case 'storm': case 'hold': return b.relays.filter(r => b.explored(r)).map(r => ({ x:r.x, z:r.z, radius:SITE_RADIUS, done:r.owner === 0, foe:true }));
    case 'trek': return [{ ...b.field.exit!, radius:exitRadius(b), done:false },
      ...b.camps.filter(c => !c.cleared && b.explored(c)).map(c => ({ x:c.x, z:c.z, radius:4, done:false, foe:true }))];
    case 'hunt': return b.prize ? foes([b.prize],() => 6) : [];
    case 'strike': case 'final': return foes(task!.marks,a => a.radius+3);
    case 'slay': return foes(task!.marks,a => Math.max(4,a.radius+2));
    case 'rescue': return [...foes(task!.marks.filter(a => a.side === 1),a => a.radius+3), ...own(task!.bait,() => 1.4)];
    case 'escort': return [{ ...task!.goalpost!, radius:goal.sea ? 14 : 9, done:false }, ...own(task!.bait,() => 2.4)];
    case 'ambush': return foes(task!.marks,() => 3.4);
    case 'guard': return own(task!.marks.filter(alive),a => a.radius+3);
    case 'supply': return b.drops?.spot ? [{ ...b.drops.spot, radius:SITE_RADIUS, done:false }] : [];
    default: return [];
  }
}
// Whether there is something left that nobody has found yet.
export function hidden(b: Battle) {
  const {goal,task} = b, unseen = (list: readonly Actor[]) => list.some(a => alive(a) && a.side === 1 && !visible(a) && !b.recon.buildings.has(a.id));
  if (b.secured) return unseen(b.works);
  switch (goal.type) {
    case 'storm': case 'hold': return b.relays.some(r => !b.explored(r));
    case 'raze': return !!b.hqs[1] && unseen([b.hqs[1]]);
    case 'hunt': return !!b.prize && unseen([b.prize]);
    case 'strike': case 'final': case 'slay': case 'rescue': case 'ambush': return unseen(task!.marks);
    default: return false;
  }
}
