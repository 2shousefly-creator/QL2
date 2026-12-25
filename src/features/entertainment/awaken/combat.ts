import { BURN_SHARE, clamp, dist2, heading, isAA, JET_ENERGY, VOLLEY_COST, MAMMOTH_SPEED, APOLLO_SPEED, mounts, STRIKE_WARNING, world, GUARD, X, Z, type Gun, type Kind, type Point, type Profile } from './arsenal';
import { alive, aimHeight, elevation, flight, ready, seenBy, STEP, visible, type Actor, type Battle, type Shot } from './battle';

type Cast = Point & { end: number; radius: number };
const MISSILE_LIFE = 6;
// Dedicated air defense batteries also use their guided round against ground targets.
const AA_SPEED = world(13 * .85);
const BULLET_SPEED = world(48);
export const combatState = (kind: Kind, s: Profile) => ({
  fired: 0, barrel: 1, gunKick: false, gunElevated: false, salvoEnd: 0, lastFire: -Infinity, locked: 0, lastHit: -Infinity, lastDamage: -Infinity,
  missileReload: 0, missileBarrel: 1, lastTargeted: -Infinity,
  hidden: false, exposed: 0, shield: kind === 'atlas' ? s.hp * .2 : 0,
  burnUntil: 0, burn: 0, nextBurn: 0, burner: null as Actor | null, slow: 0,
  flameNext: 6, flameEnd: 0, flameTick: 0,
  boost: 0, boostReady: 0, lift: 0, energy: JET_ENERGY, returning: false, landed: false,
  runway: null as Actor | null, bay: 0, patrol: null as Point | null, lastVictim: null as Actor | null, passUntil: 0,
  noFire: false, skillPoint: null as Point | null,
  cast: null as Cast | null, cooldown: kind === 'super' ? s.cycle : 0,
});
export type CombatState = ReturnType<typeof combatState>;
export const rangeOf = (a: Actor, b?: Actor, moving = a.moving) =>
  a.spec.airDefense && b?.spec.group === 4 ? a.spec.airDefense.range :
    a.spec.range + (a.kind === 'jaguar' && !moving ? world(2) : 0);
export const domeActive = (a: Actor, now: number) => a.kind === 'atlas' && alive(a) &&
  now - Math.max(a.lastFire,a.lastHit,a.lastTargeted) < 5-1e-6;
export const detectionOf = (a: Actor, now: number) =>
  a.kind === 'atlas' && !domeActive(a,now) ? 0 : a.spec.detect;
export const skillName = (a: Actor) => a.kind === 'leviathan' ? 'Hủy Diệt' :
  a.kind === 'seraphim' ? 'Trừng Phạt' : a.kind === 'super' ? a.spec.name : '';
export const skillRadius = (a: Actor) => a.kind === 'super' ? a.spec.splash : world(3);

export function cast(b: Battle, a: Actor, p: Point) {
  if (a.noFire) return 'Hãy tắt Ngừng bắn trước';
  if (a.stance === 'silent') return 'Đang im lặng';
  if (!ready(a) || a.cast || a.cooldown > 0 || !skillName(a)) return 'Kỹ năng chưa sẵn sàng';
  if (Math.abs(p.x) > X || Math.abs(p.z) > Z) return 'Ngoài biên chiến trường';
  const strategic = a.kind === 'super';
  if (!strategic) {
    const approach = dist2(a,p) > a.spec.range ** 2;
    if (a.side && approach) return 'Chọn điểm trong vòng tầm bắn';
    if (!a.side) {
      a.order = a.next = a.target = null;
      a.stance = 'free';
      a.skillPoint = approach ? { x:p.x, z:p.z } : null;
      if (approach) return '';
    }
  }
  if (strategic && !b.explored(p,a.side)) return 'Cần trinh sát vùng tối trước khi khai hỏa';
  const seconds = strategic ? STRIKE_WARNING : a.kind === 'leviathan' ? 2.5 : 1.5;
  a.cast = { x: p.x, z: p.z, end: b.time + seconds, radius: skillRadius(a) };
  a.cooldown = strategic ? a.spec.cycle : 80;
  a.aim = heading(a,p);
  if (strategic && !a.side) b.readyUntil = 0;
  if (strategic) b.notify('Cảnh báo • ' + a.spec.name + ' sẽ đánh sau ' + STRIKE_WARNING + ' giây', STRIKE_WARNING);
  return '';
}

function scatter(p: Point, radius: number) {
  const angle = Math.random()*Math.PI*2, r = Math.sqrt(Math.random())*radius;
  return { x:p.x+Math.sin(angle)*r, z:p.z+Math.cos(angle)*r };
}

function launch(b: Battle, a: Actor, p: Point, target: Actor | null, gun: Gun,
  damage: number, radius: number, delay = 0, pierce = 0, tube = 0) {
  const long = gun === 'howitzer' || gun === 'cannon' || gun === 'sniper';
  const salvo = gun === 'salvo';
  const rack = gun === 'rocket' ? a.spec.airDefense : undefined;
  const mount = rack ?? (a.kind === 'tower' || a.kind === 'bunker' ? mounts[a.kind][a.faction] :
    a.kind === 'atlas' && gun === 'burst' ? mounts.atlas : null);
  const heavyGun = gun === 'burst' && (a.kind === 'leviathan' || a.kind === 'seraphim');
  const len = mount ? mount.forward : heavyGun ? 2.04 :
    gun === 'fusion' ? 2.23 : salvo ? .93 : gun === 'howitzer' ? 2.94 : a.kind === 'artemis' ? 0 :
    a.kind === 'zeus' || a.kind === 'jaguar' ? 2.46 : a.kind === 'owl' ? 1.73 :
    a.kind === 'sam' ? 1.61 : a.spec.group===0 ? 1 : a.radius*(long ? 1.9 : 1.06);
  const lateral = mount ? (rack ? a.missileBarrel : a.barrel) * mount.offset :
    heavyGun ? a.barrel * (a.kind === 'leviathan' ? .73 : .35) :
    gun === 'plasma' ? (tube%2 ? 1 : -1)*(.68+.42*Math.floor(tube/2)) :
    salvo ? (tube%5-2)*.34 : a.kind === 'jaguar' ? (tube ? .26 : -.26) :
    a.kind === 'sam' ? (a.fired%2 ? 1:-1)*.997 :
    a.kind === 'tyr' ? (a.fired%2 ? .405:-.405) : a.kind==='owl' ? -.234 : 0;
  const x = a.x + Math.sin(a.aim)*len + Math.cos(a.aim)*lateral;
  const z = a.z + Math.cos(a.aim)*len - Math.sin(a.aim)*lateral;
  const y = mount ? mount.height + (a.spec.air ? elevation(a) : .16) : heavyGun ? elevation(a)+.61 :
    gun === 'fusion' ? 1.73 : a.kind === 'artemis' ? 2.39 : a.kind==='sam' ? 3.04 :
    salvo ? 2.19 + Math.floor(tube/5)*.28 : elevation(a) + a.spec.height * (gun === 'howitzer' ? 1.49 : .74);
  const guided = !!target && (isAA(a.kind) || (target.spec.air && (gun === 'rocket' || gun === 'plasma')));
  const mode = !target ? 'area' : guided ? 'guided' : 'aimed';
  const distance = gun === 'warhead' ? Math.hypot(x-p.x,z-p.z) : Math.sqrt(dist2(a,p));
  const speed = guided ? AA_SPEED : gun === 'burst' ? BULLET_SPEED : gun === 'howitzer' ? MAMMOTH_SPEED : salvo ? APOLLO_SPEED :
    world(gun === 'warhead' ? 4 : gun === 'grenade' ? 10 : gun === 'flame' ? 13 :
      gun === 'rocket' || gun === 'nova' || gun === 'plasma' ? 19 :
      gun === 'sniper' ? 87 : long ? 31 : 48);
  const arc = salvo ? clamp(distance*.34,3,12) + Math.random()*1.5 :
    gun === 'howitzer' ? clamp(distance*.32,3,15) :
    gun === 'grenade' ? 2 : gun === 'warhead' ? 2.4 : gun === 'nova' ? 1.4 : 0;
  // A hard 1.6s flight cap would speed long-range artillery back up.
  const duration = Math.max(gun === 'warhead' ? STEP : .095,distance/speed);
  let toX = p.x, toZ = p.z;
  const toY = target ? aimHeight(target) : .34;
  const miss = mode === 'aimed' && Math.random() >= .9;
  if (target && !guided) {
    // Commit the line of fire once. Lead steady motion but never curve
    // around a turn made after launch. A rolled miss passes beside the hull.
    const lead = (delay+duration)/STEP;
    toX += target.stepX*lead;
    toZ += target.stepZ*lead;
    if (miss) {
      const offset = (target.box.bound+.38)*(Math.random()<.5 ? 1 : -1);
      toX += Math.cos(a.aim)*offset;
      toZ -= Math.sin(a.aim)*offset;
    }
  }
  b.shots.push({
    gun, source:a, side:a.side, fromX:x, fromZ:z, fromY:y, x,z,y, toX,toZ,toY,
    arc, bend:salvo ? lateral*1.6 : gun === 'nova' ? (tube-2.5)*.84 : 0, pierce, age:-delay,
    mode, speed, miss, launchRange:distance, duration:guided ? MISSILE_LIFE : duration,
    damage, splash:radius, target,
  });
}

// Navigation follows the ordered target. Each weapon can still pick a
// different visible target in its own range, even during a direct move.
export function batteryTarget(b: Battle, a: Actor, missile: boolean) {
  const range = missile ? a.spec.airDefense!.range : a.spec.range;
  let best: Actor | null = null, bestScore = Infinity, fallback = true;
  for (const u of b.actors) {
    if (u.side === a.side || !alive(u) || !seenBy(u,a.side)) continue;
    if (missile ? !u.spec.air : u.spec.group === 4) continue;
    const d = dist2(a,u);
    if (d > (range+u.radius)**2) continue;
    if (u === a.order?.focus) return u;
    // Reserve the guns for ground threats and intercept fighters first.
    // Helicopters can be engaged by both batteries at once.
    const heli = u.spec.group === 3;
    if (heli && !fallback) continue;
    const score = d + (u.spec.gun ? 0 : world(5)**2);
    if ((!heli && fallback) || score < bestScore) {
      best = u;
      bestScore = score;
      fallback = heli;
    }
  }
  return best;
}

function intercept(b: Battle, a: Actor) {
  const rack = a.spec.airDefense!;
  a.missileReload = a.missileReload > 0 ? a.missileReload-STEP : 0;
  if (a.noFire || a.stance === 'silent' || a.missileReload > 1e-6) return;
  const target = batteryTarget(b,a,true);
  if (!target) return;
  a.missileBarrel *= -1;
  launch(b,a,target,target,'rocket',a.spec.damage,a.spec.splash);
  a.missileReload += a.spec.cycle / rack.rate;
  a.lastFire = b.time;
}

export function fire(b: Battle, a: Actor, target: Actor) {
  const s = a.spec;
  if (a.noFire || (s.group === 4 && a.energy < VOLLEY_COST)) return;
  const critical = a.kind === 'owl' && b.time - a.lastFire >= 6;
  const gun = s.gun!;
  let rate = a.kind === 'jaguar' && !a.moving ? 2 : 1;
  if (a.kind === 'coyote' && (target.spec.group === 0 || target.spec.group === 3) &&
      b.actors.some(c => c !== a && c.side === a.side && c.kind === 'coyote' && c.target === target &&
        dist2(c,target) <= (c.spec.range + target.radius) ** 2)) rate = 1.15;
  a.fired++;
  a.gunKick = gun === 'burst' || a.kind === 'bunker';
  if (a.gunKick) a.barrel *= -1;
  if (s.group === 4) {
    a.energy -= VOLLEY_COST;
    for (let i=0;i<6;i++) launch(b,a,target,target,gun,s.damage/6,s.splash,i*.01,0,i);
  } else if (gun === 'salvo') {
    a.salvoEnd = b.time + 9 * .075;
    for (let i=0;i<10;i++)
      launch(b,a,scatter(target,world(.8)),null,gun,s.damage/10,s.splash,i*.075,0,i);
  } else {
    launch(b,a,target,target,gun,s.damage * (critical ? 1.25 : 1),s.splash,0,critical ? .3 : 0);
    if (a.kind === 'jaguar') launch(b,a,target,target,gun,s.damage,s.splash,.1,0,1);
    if (a.kind === 'ares' && a.fired%5 === 0)
      launch(b,a,target,target,'grenade',s.damage*.3,world(1.8));
  }
  a.reload = s.cycle / rate + Math.max(-STEP,a.reload);
  a.kick = 1;
  a.lastFire = b.time;
  a.hidden = false;
}

function hurt(b: Battle, unit: Actor, source: Actor, amount: number, pierce = 0) {
  if (amount <= 0 || !alive(unit)) return;
  let damage = amount * 100/(100 + unit.spec.armor*(1-pierce)) * (b.covered(unit) ? .8 : 1);
  if (unit.shield > 0) {
    const absorb = Math.min(damage,unit.shield);
    unit.shield -= absorb;
    damage -= absorb;
    if (visible(unit)) b.effects.push({ type:'shield', x:unit.x,z:unit.z,y:1, size:unit.radius, side:unit.side });
  }
  unit.hp -= damage;
  unit.hit = .5;
  unit.repairing = false;
  unit.lastHit = source.lastDamage = b.time;
  if (!unit.side && unit.spec.size) b.attacked.add(unit);
  if (unit.hp > 0) return;
  destroy(b,unit,source);
}

export function destroy(b: Battle, unit: Actor, source?: Actor) {
  unit.hp = 0;
  if (visible(unit)) b.effects.push({type:'ruin', x:unit.x,z:unit.z,y:aimHeight(unit),side:unit.side,size:unit.radius,wreck:unit});
  if (source && source.side !== GUARD) b.armies[source.side].kills++;
  if (unit.side !== GUARD) {
    b.armies[unit.side].losses++;
    // Garrisons and mission targets never took part in the population.
    if (!unit.guardPost) b.armies[unit.side].count -= unit.spec.qs;
    if (unit.kind === 'hq') b.winner = unit.side ? 0 : 1;
    else if (unit === b.prize) b.winner = 0;
  }
}

function onTarget(s: Shot, u: Actor) {
  const dx = s.x-u.x, dz = s.z-u.z, box = u.box;
  return Math.abs(dx*box.cos-dz*box.sin) <= box.width+.06 &&
    Math.abs(dx*box.sin+dz*box.cos) <= box.length+.06 &&
    Math.abs(s.y-aimHeight(u)) <= u.spec.height*.6+.16;
}

function resolve(b: Battle, s: Shot) {
  const a = s.source, strategic = a.kind === 'super';
  const special = strategic || s.gun === 'warhead' || s.gun === 'nova';
  const flame = s.gun === 'flame';
  // A miss must never trigger splash, burn, slow or a direct damage shortcut.
  if (s.miss || (s.mode === 'aimed' && (!s.target || !alive(s.target) || !onTarget(s,s.target)))) {
    // It still lands somewhere. Rounds fired at aircraft fly on into the sky.
    if (!s.target?.spec.air && b.lit(s)) b.effects.push({type:'ground', x:s.x,y:.3,z:s.z,gun:s.gun,side:s.side,size:s.splash,
      wet:b.field.bank(s.x,s.z) < 0 && !b.field.crossed(s.z), bearing:Math.atan2(s.toX-s.fromX,s.toZ-s.fromZ)});
    return;
  }
  if (strategic ? b.explored(s) : b.lit(s)) b.effects.push({type:'impact', x:s.x,y:s.y,z:s.z,gun:s.gun,side:s.side,size:s.splash});
  for (const u of b.actors) {
    if (s.side === u.side || !alive(u)) continue;
    if (strategic ? u.spec.group === 4 && !u.landed : u.spec.air !== !!s.target?.spec.air) continue;
    // A gun burst at a helicopter cannot splash a passing fighter.
    if (a.spec.airDefense && s.gun === 'burst' && u.spec.group === 4) continue;
    const direct = s.target === u;
    let factor = special ? 1 : a.spec.factors[u.spec.group] / 100;
    if (!factor) continue;
    if (flame) {
      const dx = u.x - s.fromX, dz = u.z - s.fromZ;
      const vx = s.toX - s.fromX, vz = s.toZ - s.fromZ;
      const along = (vx * dx + vz * dz) / (Math.hypot(vx,vz) || 1);
      if (!direct && (along < 0 || along > a.spec.range + u.radius ||
          dx*dx + dz*dz - along*along > (u.radius + s.splash * along / a.spec.range) ** 2)) continue;
      if (u.spec.group === 0) { u.exposed = b.time + 5; u.hidden = false; }
    } else if (!direct) {
      const d = Math.max(0,Math.sqrt(dist2(u,s)) - u.radius);
      if (d >= s.splash) continue;
      if (s.gun !== 'salvo' && !special) factor *= 1 - .8*d/s.splash;
      if (strategic) factor *= 1 - .35*d/s.splash;
    }
    if (u.kind === 'vulcan' && a.spec.group === 0) factor *= .7;
    if (u.kind === 'seraphim' && direct && !['rocket','plasma','salvo'].includes(s.gun)) factor *= .8;
    if (u.kind === 'leviathan' && (isAA(a.kind) || (a.spec.airDefense && s.gun === 'rocket'))) {
      if (u.boostReady <= b.time) {
        u.boostReady = b.time + 12; u.boost = b.time + 2.5;
        if (visible(u)) b.effects.push({type:'flare',x:u.x,z:u.z,y:3.6,size:1,side:u.side});
      }
      if (u.boost > b.time) factor *= .55;
    }
    hurt(b,u,a,s.damage * factor,s.pierce);
    if (direct && a.spec.group === 4 && !a.returning && !a.landed) a.lastVictim = u;
    if (a.kind === 'zeus' && (u.spec.group === 1 || u.spec.group === 2)) u.slow = b.time+1.5;
    if (s.gun === 'fusion' && alive(u) && !u.spec.air) {
      // Refresh duration without postponing the next tick. The burn
      // damage is uniform across the blast even at its outer edge.
      if (!u.burner || u.burnUntil < b.time-1e-6) u.nextBurn = b.time + .5;
      u.burnUntil = b.time + 5;
      u.burn = s.damage * BURN_SHARE;
      u.burner = a;
    }
  }
}

// Heimdall's auxiliary projector follows the front of the vehicle for two
// seconds. The four half-second pulses do not change the main gun's reload.
function flameJet(b: Battle, a: Actor) {
  const target = a.target;
  if (a.flameNext <= b.time && target && alive(target) && !target.spec.air &&
      dist2(a,target) <= (a.spec.range+target.radius)**2) {
    a.flameNext = b.time+6;
    a.flameEnd = b.time+2;
    a.flameTick = b.time;
  }
  if (a.flameTick >= a.flameEnd-1e-6 || b.time+1e-6 < a.flameTick) return;
  a.flameTick += .5;
  a.lastFire = b.time;
  const fx = Math.sin(a.aim), fz = Math.cos(a.aim);
  for (const u of b.actors) {
    if (u.side === a.side || !alive(u) || u.spec.air) continue;
    const dx = u.x-a.x, dz = u.z-a.z, along = dx*fx+dz*fz;
    if (along <= 0 || dist2(a,u) > (a.spec.range+u.radius)**2 || Math.abs(dx*fz-dz*fx) > .56+along*.065+u.radius) continue;
    hurt(b,u,a,a.spec.damage * a.spec.factors[u.spec.group] / 100);
  }
}

// Construction sites can burn too, before they have an active weapon.
export function advanceBurn(b: Battle, a: Actor) {
  if (!a.burner) return;
  if (a.nextBurn <= b.time+1e-6 && a.nextBurn <= a.burnUntil+1e-6) {
    hurt(b,a,a.burner,a.burn,.25);
    a.nextBurn += .5;
  }
  if (b.time+1e-6 >= a.burnUntil) { a.burn = 0; a.burner = null; }
}

export function advanceCombat(b: Battle, a: Actor) {
  if (a.spec.airDefense) intercept(b,a);
  if (a.kind === 'atlas' && b.time-Math.max(a.lastHit,a.lastFire,a.lastDamage) >= 8) a.shield = a.spec.hp*.2;
  if (a.kind === 'heimdall' && !a.noFire && a.stance !== 'silent') flameJet(b,a);
  if (a.kind === 'vulcan') {
    a.lift = a.boost > b.time ? 1.65 * Math.sin(Math.PI * (a.boost - b.time) / .55) : 0;
  }
  if (a.cooldown > 0) {
    a.cooldown = a.cooldown <= STEP+1e-6 ? 0 : a.cooldown-STEP;
    if (!a.cooldown && !a.side && a.kind === 'super') {
      b.readyMessage = a.faction === 'kc' ? 'Tên lửa hạt nhân sẵn sàng phóng' : 'Hệ thống không gian sẵn sàng kích hoạt';
      b.readyUntil = b.time + 4;
    }
  }
  const p = a.cast;
  if (!p) return false;
  if (p.end > b.time) return true;
  a.lastFire = b.time;
  if (a.kind === 'super') {
    resolve(b,{x:p.x,z:p.z,y:.25,gun:a.spec.gun!,source:a,side:a.side,
      fromX:a.x,fromY:0,fromZ:a.z,toX:p.x,toY:0,toZ:p.z,duration:5,age:5,bend:0,arc:0,
      mode:'area',speed:0,miss:false,launchRange:0,damage:a.spec.damage,splash:p.radius,target:null,pierce:0});
  } else if (a.kind === 'leviathan') {
    launch(b,a,p,null,'warhead',a.spec.damage*2,p.radius);
  } else {
    for (let i=0;i<6;i++) launch(b,a,scatter(p,p.radius),null,'nova',a.spec.damage*2/6,world(1.2),i*.15,0,i);
  }
  a.cast = null;
  return true;
}

// The integrator owns from/to. The renderer may sample x/y/z repeatedly for
// interpolation and exhaust trails without changing the missile's course.
function guide(b: Battle, s: Shot) {
  const target = s.target && alive(s.target) ? s.target : null;
  let dx = s.toX-s.fromX, dy = s.toY-s.fromY, dz = s.toZ-s.fromZ;
  if (s.age > STEP+1e-6) {
    s.fromX = s.toX;
    s.fromY = s.toY;
    s.fromZ = s.toZ;
  }
  if (target) {
    dx = target.x-s.fromX;
    dy = aimHeight(target)-s.fromY;
    dz = target.z-s.fromZ;
    // Pitch above the line of sight on launch. The bias falls quadratically
    // with distance, so the final approach converges on the moving model.
    const horizontal = Math.hypot(dx,dz);
    dy += Math.min(12, .54 * horizontal * Math.min(1,horizontal / Math.max(1,s.launchRange)));
    // Clear the launcher vertically, then turn onto the homing path.
    if (s.source.spec.airDefense && s.age < .14) {
      const t = clamp((s.age-STEP)/.1,0,1);
      const lift = Math.hypot(dx,dy,dz) || 1;
      dx *= t; dz *= t;
      dy = lift*(1-t)+dy*t;
    }
  }
  const d = Math.hypot(dx,dy,dz);
  // First step may be fractional (10 ms between fighter missiles).
  const step = s.speed*Math.min(s.age,STEP);
  const travel = target && d <= step ? 1 : step/Math.max(d,1e-6);
  s.x = s.toX = s.fromX+dx*travel;
  s.y = s.toY = s.fromY+dy*travel;
  s.z = s.toZ = s.fromZ+dz*travel;
  if (target && d <= step) { resolve(b,s); return true; }
  if (s.age < MISSILE_LIFE-1e-6) return false;
  if (b.lit(s)) b.effects.push({type:'impact',x:s.x,y:s.y,z:s.z,gun:s.gun,side:s.side,size:s.splash});
  return true;
}

export function advanceShots(b: Battle) {
  for (let i=b.shots.length-1; i>=0 && b.winner == null; i--) {
    const s = b.shots[i];
    const launchFrame = s.age <= 0;
    s.age += STEP;
    if (s.age <= 0) continue;
    if (launchFrame) {
      s.source.lastFire = b.time;
      if (s.target?.kind === 'atlas') s.target.lastTargeted = b.time;
    }
    if (launchFrame && visible(s.source)) {
      // One muzzle flash per launch, even for a multi-missile volley.
      b.effects.push({type:'shot',x:s.fromX,y:s.fromY,z:s.fromZ,side:s.side,gun:s.gun,size:1,
        vertical: s.gun === 'rocket' && !!s.source.spec.airDefense, bearing:Math.atan2(s.toX-s.fromX,s.toZ-s.fromZ)});
    }
    if (s.mode === 'guided') {
      if (!guide(b,s)) continue;
    } else {
      if (s.age < s.duration) continue;
      flight(s,0);
      resolve(b,s);
    }
    b.shots[i] = b.shots[b.shots.length-1];
    b.shots.pop();
  }
}
