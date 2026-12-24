import { clamp, dist2, heading, isAA, world, X, Z, type Gun, type Kind, type Point, type Profile } from './arsenal';
import { alive, aimHeight, elevation, flight, ready, STEP, visible, type Actor, type Battle, type Shot } from './battle';

type Cast = Point & { end: number; radius: number };
export const combatState = (kind: Kind, s: Profile) => ({
  fired: 0, lastFire: -Infinity, locked: 0, lastHit: -Infinity,
  hidden: false, covered: false, exposed: 0, shield: kind === 'atlas' ? s.hp * .2 : 0,
  burnUntil: 0, burn: 0, nextBurn: 0, shred: 0, shredUntil: 0, mark: 0, slow: 0,
  boost: 0, boostReady: 0, lift: 0, ammo: 4, rearming: 0, landed: false, passUntil: 0,
  cast: null as Cast | null, cooldown: kind === 'super' ? s.cycle : 0,
});
export type CombatState = ReturnType<typeof combatState>;
export const rangeOf = (a: Actor, b?: Actor, moving = a.moving) =>
  a.kind === 'atlas' && b?.spec.air ? world(5) : a.spec.range + (a.kind === 'jaguar' && !moving ? world(2) : 0);
export const skillName = (a: Actor) => a.kind === 'leviathan' ? 'Hủy Diệt' :
  a.kind === 'seraphim' ? 'Trừng Phạt' : a.kind === 'super' ? a.spec.name : '';
export const skillRadius = (a: Actor) => a.kind === 'leviathan' ? world(4) : a.kind === 'seraphim' ? world(4.5) : a.spec.splash;
export const markedArmor = (a: Actor, t: number) => a.spec.armor *
  (1 - (a.shredUntil > t ? a.shred * .1 : 0) - (a.mark > t ? .15 : 0));

export function cast(b: Battle, a: Actor, p: Point) {
  if (!ready(a) || a.cast || a.cooldown > 0 || !skillName(a)) return 'Kỹ năng chưa sẵn sàng';
  if (Math.abs(p.x) > X || Math.abs(p.z) > Z) return 'Ngoài biên chiến trường';
  const strategic = a.kind === 'super';
  if (!strategic && dist2(a,p) > a.spec.range ** 2) return 'Chọn điểm trong vòng tầm bắn';
  const seconds = strategic ? 5 : a.kind === 'leviathan' ? 2.5 : 1.5;
  a.cast = { x: p.x, z: p.z, end: b.time + seconds, radius: skillRadius(a) };
  a.cooldown = strategic ? a.spec.cycle : 35;
  a.aim = heading(a,p);
  if (strategic) b.notify('Cảnh báo • ' + a.spec.name + ' sẽ đánh sau 5 giây', 5);
  return '';
}

function launch(b: Battle, a: Actor, p: Point, target: Actor | null, gun: Gun,
  damage: number, radius: number, pierce = 0, bend = 0, delay = 0) {
  const long = gun === 'howitzer' || gun === 'cannon' || gun === 'sniper';
  const len = a.radius * (long ? 1.9 : 1.06);
  const x = a.x + Math.sin(a.aim) * len, z = a.z + Math.cos(a.aim) * len;
  const y = elevation(a) + a.spec.height * (gun === 'howitzer' ? .98 : .74);
  const speed = gun === 'howitzer' ? 12 : gun === 'grenade' ? 10 : gun === 'flame' ? 13 :
    gun === 'rocket' || gun === 'warhead' || gun === 'nova' ? 19 : gun === 'sniper' ? 87 : long ? 31 : 48;
  const arc = gun === 'howitzer' ? 5.8 : gun === 'grenade' ? 2 : gun === 'rocket' || gun === 'warhead' ? 1.5 :
    gun === 'nova' || gun === 'plasma' ? 1 : gun === 'napalm' || gun === 'cannon' ? .48 : 0;
  const duration = clamp(Math.sqrt(dist2(a, p)) / world(speed), .095, 1.6);
  b.shots.push({
    gun, source:a, side:a.side, fromX:x, fromZ:z, fromY:y, x,z,y, toX:p.x, toZ:p.z,
    toY:target ? aimHeight(target) : .34, arc, bend, pierce, age:-delay, duration,
    damage, splash:radius, target, visible:visible(a) || !!target && visible(target) || !target,
  });
  if (visible(a)) b.effects.push({type:'shot', x,z,y, side:a.side, gun, size:len});
}

export function fire(b: Battle, a: Actor, target: Actor) {
  const s = a.spec;
  const critical = a.kind === 'owl' && b.time - a.lastFire >= 6;
  const gun = target.spec.air && (a.kind === 'atlas' || a.kind === 'leviathan' || a.kind === 'seraphim')
    ? 'rocket' : s.gun!;
  let rate = a.kind === 'jaguar' && !a.moving ? 2 : 1;
  if (a.kind === 'coyote' && (target.spec.group === 0 || target.spec.group === 3) &&
      b.actors.some(c => c !== a && c.side === a.side && c.kind === 'coyote' && c.target === target &&
        dist2(c,target) <= (c.spec.range + target.radius) ** 2)) rate = 1.15;
  a.fired++;
  launch(b,a,target,target,gun,s.damage * (critical ? 1.25 : 1),s.splash,critical ? .3 : 0,
    gun === 'rocket' || gun === 'plasma' ? (a.fired % 2 ? .46 : -.46) : 0);
  if (a.kind === 'ares' && a.fired % 5 === 0) launch(b,a,target,target,'grenade',s.damage * .3,world(1.8));
  a.reload = s.cycle / rate + Math.max(-STEP, a.reload);
  a.kick = 1;
  a.lastFire = b.time;
  if (a.hidden) { a.hidden = false; a.seen = true; }
}

function hurt(b: Battle, unit: Actor, amount: number, pierce: number) {
  const mitigation = 100 / (100 + markedArmor(unit,b.time) * (1 - pierce));
  let damage = amount * mitigation * (unit.covered ? .8 : 1);
  if (unit.shield > 0) {
    const absorb = Math.min(damage,unit.shield);
    unit.shield -= absorb;
    damage -= absorb;
    if (visible(unit)) b.effects.push({ type:'shield', x:unit.x,z:unit.z,y:1, size:unit.radius, side:unit.side });
  }
  unit.hp -= damage;
  unit.hit = .5;
  unit.lastHit = b.time;
  if (unit.side === 0 && !unit.spec.speed) b.attackUntil = b.time + 4;
  if (unit.hp > 0) return;
  if (visible(unit)) b.effects.push({type:'ruin', x:unit.x,z:unit.z,y:aimHeight(unit),side:unit.side,size:unit.radius});
  const victor = unit.side ? 0 : 1;
  b.armies[victor].kills++;
  b.armies[unit.side].losses++;
  b.armies[unit.side].count -= unit.spec.qs;
  if (unit.kind === 'hq') b.winner = victor;
}

function resolve(b: Battle, s: Shot) {
  const a = s.source, strategic = a.kind === 'super';
  const special = strategic || s.gun === 'warhead' || s.gun === 'nova';
  const flame = s.gun === 'flame';
  if (s.visible) b.effects.push({type:'impact', x:s.x,y:s.y,z:s.z,gun:s.gun,side:s.side,size:s.splash});
  for (const u of b.actors) {
    if (s.side === u.side || !alive(u)) continue;
    if (strategic ? u.spec.group === 4 && !u.landed : u.spec.air !== !!s.target?.spec.air) continue;
    const direct = s.target === u && s.gun !== 'howitzer' && s.gun !== 'grenade';
    let factor = special ? 1 : a.spec.factors[u.spec.group] / 100;
    if (!factor) continue;
    if (flame) {
      const dx = u.x - s.fromX, dz = u.z - s.fromZ;
      const vx = s.toX - s.fromX, vz = s.toZ - s.fromZ;
      const along = (vx * dx + vz * dz) / (Math.hypot(vx,vz) || 1);
      if (!direct && (along < 0 || along > a.spec.range + u.radius ||
          dx*dx + dz*dz - along*along > (u.radius + s.splash * along / a.spec.range) ** 2)) continue;
      if (u.spec.group === 0) { u.exposed = b.time + 5; u.hidden = false; u.seen = true; }
    } else if (!direct) {
      const d = Math.max(0,Math.sqrt(dist2(u,s)) - u.radius);
      if (d >= s.splash) continue;
      factor *= 1 - d / s.splash * (strategic ? .35 : special ? 0 : .8);
    }
    if (u.kind === 'vulcan' && a.spec.group === 0) factor *= .7;
    if (u.kind === 'armadillo' && u.moving && direct) factor *= .85;
    if (u.kind === 'seraphim' && direct && s.gun !== 'rocket' && s.gun !== 'plasma') factor *= .8;
    if (isAA(a.kind)) {
      if (u.spec.group === 4 || u.kind === 'dragonfly' || u.kind === 'horus') factor *= 1.2;
      if (u.kind === 'hawk' && u.moving) factor *= .85;
      if (u.kind === 'leviathan') {
        if (u.boostReady <= b.time) {
          u.boostReady = b.time + 12; u.boost = b.time + 2.5;
          if (visible(u)) b.effects.push({type:'flare',x:u.x,z:u.z,y:3.6,size:1,side:u.side});
        }
        if (u.boost > b.time) factor *= .55;
      }
    }
    hurt(b,u,s.damage * factor,s.pierce);
    const vehicle = u.spec.group === 1 || u.spec.group === 2;
    if (a.kind === 'scorpion' && (vehicle || u.spec.size)) {
      u.shred = u.shredUntil > b.time ? 2 : 1;
      u.shredUntil = b.time + 4;
    }
    if (a.kind === 'horus' && !u.spec.air) u.mark = b.time + 3;
    if (a.kind === 'zeus' && vehicle) u.slow = b.time + 1.5;
    if (a.kind === 'salamander') {
      if (u.burnUntil <= b.time) u.nextBurn = b.time + 1;
      u.burnUntil = b.time + 4;
      u.burn = s.damage * factor * .1;
    }
  }
}

export function advanceCombat(b: Battle, a: Actor) {
  if (a.burn && a.nextBurn <= b.time) {
    if (a.nextBurn <= a.burnUntil + .001) {
      hurt(b,a,a.burn,.5);
      a.nextBurn += 1;
      if (!alive(a)) return true;
    } else a.burn = 0;
  }
  if (a.kind === 'atlas' && b.time - Math.max(a.lastHit,a.lastFire) >= 8) a.shield = a.spec.hp * .2;
  if (a.kind === 'vulcan') {
    a.lift = a.boost > b.time ? 1.65 * Math.sin(Math.PI * (a.boost - b.time) / .55) : 0;
  }
  if (a.kind === 'salamander' && a.hp < a.spec.hp * .4 && a.boostReady <= b.time) {
    a.boostReady = b.time + 20;
    a.boost = b.time + 5;
  }
  a.cooldown = Math.max(0,a.cooldown - STEP);
  const p = a.cast;
  if (!p) return false;
  if (p.end > b.time) return true;
  if (a.kind === 'super') {
    resolve(b,{x:p.x,z:p.z,y:.25,gun:a.spec.gun!,source:a,side:a.side,
      fromX:a.x,fromY:0,fromZ:a.z,toX:p.x,toY:0,toZ:p.z,duration:5,age:5,bend:0,arc:0,
      damage:a.spec.damage,splash:p.radius,target:null,visible:true,pierce:0});
  } else if (a.kind === 'leviathan') {
    launch(b,a,p,null,'warhead',a.spec.damage*3.5,p.radius);
  } else {
    for (let i = 0; i < 6; i++) launch(b,a,p,null,'nova',a.spec.damage*.7,p.radius,0,(i - 2.5)*.84,i*.085);
  }
  a.cast = null;
  return true;
}

export function advanceShots(b: Battle) {
  for (let i = b.shots.length - 1; i >= 0 && b.winner == null; i--) {
    const s = b.shots[i];
    s.age += STEP;
    if (s.gun !== 'howitzer' && s.gun !== 'grenade' && s.target && alive(s.target)) {
      s.toX = s.target.x;
      s.toZ = s.target.z;
      s.toY = aimHeight(s.target);
    }
    if (s.age < s.duration) continue;
    flight(s,0);
    resolve(b,s);
    b.shots[i] = b.shots[b.shots.length - 1];
    b.shots.pop();
  }
}
