import { CELL, JET_ENERGY, TRIM, VOLLEY_COST, X, Z, clamp, dist2, heading, shortTurn, world, type Point, type Side } from './arsenal';
import { alive, ready, seenBy, STEP, type Actor, type Battle } from './battle';
import { destroy, fire } from './combat';

const PARK_LIFT = -4.11;
// Middle of either lane from the middle of a runway.
const LANE = 1.55*TRIM;
// The tightest turn in radians per second, and how quickly the stick gets
// there. Everything a fighter does is a sweep of this turn, never a snap.
const TURN = 1.45, STICK = 4.4;
// Change of speed in the air and on the runway, in units per second squared.
const THRUST = 9, BRAKES = 7, ROLL = 12, HALT = 9.4;
// Length of the glide path, where the wheels touch, and room to line up.
const GLIDE = 24, TOUCH = 4.2, LINE_UP = 4;
// What a flight is busy with besides plain flying: rolling out of the
// workshop, running up its engines, taking off or on final approach.
export type Leg = '' | 'bench' | 'spool' | 'run' | 'final';

const full = (a: Actor) => a.hp >= a.spec.hp && a.energy >= JET_ENERGY;
// Called home early, a fighter can be sent out again with what it has left.
const spare = (a: Actor) => a.recalled && a.energy >= VOLLEY_COST*3;
// Whoever has an errand of their own takes no orders from the enemy commander.
export const canCommand = (a: Actor) => alive(a) && !(a.side && a.errand) && (a.landed ? full(a) || spare(a) : !a.returning || spare(a));
export const canCease = (a: Actor) => !a.side && a.spec.speed > 0 && canCommand(a) &&
  (a.spec.group !== 4 || a.energy > VOLLEY_COST);
// Parked, fuelled and waiting for an order.
export const waiting = (a: Actor) => a.landed && alive(a) && full(a) && !a.order;
export const sallied = (a: Actor) => a.spec.group === 4 && alive(a) && !a.landed && !a.returning;

// A bay stays reserved throughout each sortie. Loss of a runway does not
// renumber the bays of aircraft parked on other strips.
export function reserveBay(b: Battle, side: Side, from: Point) {
  let best: { runway: Actor; bay: number } | undefined, distance = Infinity;
  for (const runway of b.actors) {
    if (runway.side !== side || runway.kind !== 'runway' || !ready(runway)) continue;
    const d = dist2(from,runway);
    if (d >= distance) continue;
    for (const bay of [-1,1]) {
      if (b.actors.some(u => alive(u) && u.runway === runway && u.bay === bay)) continue;
      best = { runway, bay };
      distance = d;
      break;
    }
  }
  return best;
}

export function park(a: Actor, runway: Actor, bay: number, yaw = a.side ? Math.PI : 0) {
  a.runway = runway;
  a.bay = bay;
  a.x = runway.x + bay*LANE;
  a.z = runway.z;
  a.oldAim = a.oldYaw = a.yaw = a.aim = yaw;
  a.landed = a.fresh = true;
  a.lift = PARK_LIFT;
  a.moving = false;
  a.leg = '';
  a.airspeed = a.vario = a.spin = a.approach = 0;
  a.next = a.patrol = a.lastVictim = a.order = a.target = null;
  a.passUntil = 0;
}

// A new fighter rolls out through the doors of its workshop, takes off from
// the apron and flies over to its bay.
export function rollOut(b: Battle, a: Actor, shop: Actor, runway: Actor, bay: number) {
  a.runway = runway;
  a.bay = bay;
  a.oldYaw = a.oldAim = a.yaw = a.aim = shop.side ? Math.PI : 0;
  const way = shop.side ? -1 : 1;
  a.oldX = a.x = shop.x-1.3*TRIM*way;
  a.oldZ = a.z = shop.z-1.1*TRIM*way;
  a.lift = a.oldLift = PARK_LIFT;
  a.airspeed = a.vario = 0;
  a.leg = 'bench';
  a.legAt = b.time+2.1;
  a.returning = true;
  a.recalled = !a.side;
}

function recall(a: Actor) {
  a.returning = true;
  a.noFire = false;
  a.approach = 0;
  a.order = a.target = a.lastVictim = a.patrol = null;
}
// The player wants it back. Until it is fully fuelled it still listens.
export function bringHome(a: Actor) {
  if (!sallied(a)) return false;
  recall(a);
  a.recalled = true;
  return true;
}
// A new order breaks off the way home, unless the wheels are all but down.
export function divert(a: Actor) {
  if (a.landed || !a.returning) return;
  a.returning = a.recalled = false;
  a.approach = 0;
  if (a.leg === 'final' && a.lift > PARK_LIFT+.9) a.leg = '';
}

// Bill actual distance after avoidance and hull separation, not requested speed.
export function flightCost(a: Actor) {
  if (a.landed || a.returning || !alive(a)) return;
  a.energy = Math.max(0, a.energy - Math.hypot(a.stepX,a.stepZ) / CELL * (5/20));
  if (a.energy < VOLLEY_COST) recall(a);
}

// Throttle and stick. Both take time, which is what makes the path smooth.
function advance(a: Actor, course: number, pace: number, hold = 0) {
  if (a.airspeed < 0) a.airspeed = a.spec.speed;
  const want = clamp(shortTurn(course-a.yaw)*2.3+hold,-TURN,TURN);
  a.spin += clamp(want-a.spin,-STICK*STEP,STICK*STEP);
  a.yaw += a.spin*STEP;
  a.aim = a.yaw;
  a.airspeed += clamp(pace-a.airspeed,-BRAKES*STEP,THRUST*STEP);
  a.pushX = Math.sin(a.yaw)*a.airspeed*STEP;
  a.pushZ = Math.cos(a.yaw)*a.airspeed*STEP;
  a.moving = true;
}
function climb(a: Actor, to = 0) {
  const want = clamp((to-a.lift)*1.9,-3.6,3.6);
  a.vario += clamp(want-a.vario,-6.5*STEP,6.5*STEP);
  a.lift = clamp(a.lift+a.vario*STEP,PARK_LIFT,0);
}
// Give a wingman room without anybody having to swerve.
function apart(b: Battle, a: Actor) {
  let bias = 0;
  for (const u of b.actors) {
    if (u === a || u.spec.group !== 4 || u.side !== a.side || !alive(u) || u.landed || u.leg) continue;
    const d = Math.sqrt(dist2(a,u));
    if (d > 6.5) continue;
    const side = d < .3 ? a.id < u.id ? 1 : -1 : shortTurn(heading(a,u)-a.yaw);
    bias -= (side < 0 ? -1 : 1)*(1-d/6.5)*.6;
  }
  return clamp(bias,-.7,.7);
}
// The course that joins a circle and then follows it round. `way` is +1 when
// the centre lies to the right of the nose.
const circle = (a: Actor, x: number, z: number, r: number, way: number) =>
  Math.atan2(x-a.x,z-a.z)-way*(Math.PI/2-Math.atan2(Math.hypot(x-a.x,z-a.z)-r,r*.55));
// The steady turn that keeps it there.
const banked = (a: Actor, x: number, z: number, r: number, way: number) =>
  way*Math.max(0,a.airspeed)/r*clamp(1.6-Math.abs(Math.hypot(x-a.x,z-a.z)-r)*2/r,0,1);

const cruiseTurn = (a: Actor) => a.spec.speed*.82/TURN;

// From which end to come in, and round which side to turn onto the line.
function choose(b: Battle, a: Actor, strip: Actor, x: number, r: number) {
  let best = Infinity, pick = 1;
  for (const way of [1,-1]) for (const side of [1,-1]) {
    const z = strip.z-way*(GLIDE+LINE_UP), cx = x+side*r, q = side*way, course = way > 0 ? 0 : Math.PI;
    const bearing = heading(a,{ x:cx, z }), arc = ((q*(course-bearing))%(Math.PI*2)+Math.PI*2)%(Math.PI*2);
    let cost = Math.hypot(cx-a.x,z-a.z)+r*(arc+.6*Math.abs(shortTurn(bearing-a.yaw)));
    if (Math.abs(z)+r > Z-2) cost += 400;
    if (Math.abs(cx)+r > X-2) cost += 400;
    // Not over the roof of the house next door, if it can be helped.
    for (const u of b.actors) if (u.spec.size && u !== strip && alive(u) && Math.abs(u.x-x) < u.radius+1) {
      const s = (strip.z-u.z)*way;
      if (s > 3 && s < 13+u.radius) cost += 30;
    }
    if (cost < best) { best = cost; pick = way*(side > 0 ? 2 : 1); }
  }
  return pick;
}

function land(b: Battle, a: Actor) {
  if (!a.runway || !ready(a.runway)) {
    const slot = reserveBay(b,a.side,a);
    if (!slot) {
      if (!a.side) b.notify(a.spec.name + ' bị rơi vì không còn chỗ đáp');
      destroy(b,a);
      return;
    }
    a.runway = slot.runway;
    a.bay = slot.bay;
    a.leg = '';
    a.approach = 0;
  }
  const strip = a.runway, x = strip.x+LANE*a.bay, r = cruiseTurn(a)*1.12, top = a.spec.speed;
  if (!a.approach) a.approach = choose(b,a,strip,x,r);
  const way = Math.sign(a.approach), side = Math.abs(a.approach) === 2 ? 1 : -1, course = way > 0 ? 0 : Math.PI;
  // Distance left along the centre line, and how far off it.
  const s = (strip.z-a.z)*way, off = a.x-x;
  if (a.leg !== 'final') {
    climb(a);
    if (s > GLIDE*.8 && s < GLIDE+26 && Math.abs(off) < 2.2 && Math.abs(shortTurn(a.yaw-course)) < .4) a.leg = 'final';
    else {
      const cx = x+side*r, cz = strip.z-way*(GLIDE+LINE_UP), far = Math.hypot(cx-a.x,cz-a.z);
      advance(a,circle(a,cx,cz,r,side*way)+apart(b,a)*.4,far > r*2.4 ? top : top*.82,banked(a,cx,cz,r,side*way));
      return;
    }
  }
  if (s <= .12) { park(a,strip,a.bay,course); return; }
  const u = clamp((s-TOUCH)/(GLIDE-TOUCH),0,1), glide = PARK_LIFT*(1-u*u*(3-2*u)), was = a.lift;
  a.lift += clamp(glide-a.lift,-6*STEP,3*STEP);
  a.vario = (a.lift-was)/STEP;
  advance(a,Math.atan2(-off*.24,way),top*.82);
  a.airspeed = Math.min(a.airspeed,Math.max(.9,Math.sqrt(2*HALT*s)));
  const step = Math.min(a.airspeed*STEP,s);
  if (s < TOUCH+1) {
    // On the wheels it runs dead straight.
    a.yaw += shortTurn(course-a.yaw)*.14;
    a.aim = a.yaw;
    a.spin = 0;
    a.pushX = -off*.09;
    a.pushZ = step*way;
  } else { a.pushX = Math.sin(a.yaw)*step; a.pushZ = Math.cos(a.yaw)*step; }
}

function takeOff(a: Actor) {
  const {speed} = a.spec;
  a.airspeed = Math.min(speed,Math.max(0,a.airspeed)+ROLL*STEP);
  a.pushX = Math.sin(a.yaw)*a.airspeed*STEP;
  a.pushZ = Math.cos(a.yaw)*a.airspeed*STEP;
  a.spin = 0;
  a.moving = true;
  if (a.airspeed > speed*.42) climb(a);
  if (a.lift > -2.1) a.leg = '';
}

function targets(b: Battle, a: Actor) {
  let pursuit: Actor | null = null, shot: Actor | null = null;
  let best = Infinity, bestShot = Infinity;
  const focus = a.order?.focus;
  if (focus && (!alive(focus) || !seenBy(focus,a.side))) a.order = null;
  if (!a.noFire) for (const u of b.actors) {
    if (u.side === a.side || !alive(u) || !seenBy(u,a.side)) continue;
    const d = Math.sqrt(dist2(a,u));
    const inRange = d <= a.spec.range+u.radius;
    if (u !== focus && !inRange && d > a.spec.sight) continue;
    // Class takes precedence. Within a class, turn back to the last hit,
    // then choose the nearest visible replacement.
    const priority = u === focus ? 0 : u.spec.group === 4 ? 1 : u.spec.air ? 2 : 3;
    const score = priority*1000 + (a.target === u ? -60 : 0) + (a.lastVictim === u ? -100 : d);
    if (score < best) { pursuit = u; best = score; }
    // Nothing leaves the wings but straight ahead.
    if (inRange && score < bestShot && Math.abs(shortTurn(heading(a,u)-a.yaw)) < .45) { shot = u; bestShot = score; }
  }
  a.target = pursuit;
  if (shot && a.lift > -2 && a.reload <= 0 && a.energy >= VOLLEY_COST) {
    fire(b,a,shot);
    // A bomber lays its bombs two volleys to a pass, one right behind the
    // other. The long way round for the next pass makes up for the haste.
    if (a.kind === 'valkyrie' && a.fired%2) a.reload = a.spec.cycle*.3;
  }
  return pursuit;
}

function fly(b: Battle, a: Actor) {
  climb(a);
  const target = targets(b,a), {order,spec} = a, r = cruiseTurn(a);
  let flyTo = order && !order.focus ? order : null;
  const margin = r+3;
  const nearEdge = flyTo && (Math.abs(flyTo.x)>X-margin || Math.abs(flyTo.z)>Z-margin);
  if (flyTo) {
    // A point inside the turn counts as reached once it slides past the wing.
    const d = Math.sqrt(dist2(a,flyTo)), past = d < r*1.4 && Math.cos(heading(a,flyTo)-a.yaw) < .1;
    if (d < (nearEdge ? margin*1.35 : 5) || past) {
      const next = flyTo.route?.shift();
      if (next) { flyTo.x = next.x; flyTo.z = next.z; }
      else { a.patrol = { x:flyTo.x, z:flyTo.z }; a.order = flyTo = null; }
    }
  }
  let course: number, pace = spec.speed, hold = 0;
  if (target && (!flyTo || (a.side ? target.spec.group === 4 : !flyTo.rush))) {
    const d = Math.sqrt(dist2(a,target)), off = Math.abs(shortTurn(heading(a,target)-a.yaw));
    a.patrol = { x:target.x, z:target.z };
    // Over the target and out again in a straight line. Only with room for
    // the whole turn does it come back for another pass.
    if (off > 1.15 && d < r*2.1) { course = a.yaw; pace *= .96; }
    else {
      course = heading(a,target);
      pace *= off > .7 ? .82 : d < (spec.range+target.radius)*1.25 ? .7 : 1;
    }
  } else if (flyTo) course = heading(a,flyTo);
  else {
    // Circular holding pattern. Pull the centre inward near map edges.
    const wide = Math.max(world(4.6),r*1.15), p = a.patrol ?? a;
    const x = clamp(p.x,-X+wide*1.5,X-wide*1.5), z = clamp(p.z,-Z+wide*1.5,Z-wide*1.5);
    const way = Math.sign(shortTurn(Math.atan2(x-a.x,z-a.z)-a.yaw)) || 1;
    course = circle(a,x,z,wide,way);
    hold = banked(a,x,z,wide,way);
    pace *= .8;
  }
  course += apart(b,a);
  if ((Math.abs(a.x)>X-margin && a.x*Math.sin(course)>0) ||
      (Math.abs(a.z)>Z-margin && a.z*Math.cos(course)>0))
    course = Math.atan2(-a.x/X,-a.z/Z);
  advance(a,course,pace,hold);
}

export function sortie(b: Battle, a: Actor) {
  if (a.landed) {
    if (!a.runway || !ready(a.runway)) {
      recall(a);
      a.leg = 'run';
    } else {
      if (!full(a)) {
        a.energy = Math.min(JET_ENERGY,a.energy+5*STEP);
        a.hp = Math.min(a.spec.hp,a.hp+a.spec.hp*.05*STEP);
        if (a.energy > JET_ENERGY-1e-6) a.energy = JET_ENERGY;
        if (a.hp > a.spec.hp-1e-6) a.hp = a.spec.hp;
      }
      if (full(a)) a.returning = a.recalled = false;
      else if (!spare(a)) { a.returning = true; a.order = null; }
      if (!a.order) return;
      a.returning = a.recalled = false;
      a.leg = 'spool';
      a.legAt = b.time+.55;
    }
    a.landed = false;
    a.airspeed = 0;
  }
  if (a.leg === 'bench') {
    // Slowly out through the doors.
    a.airspeed = Math.min(3.1,a.airspeed+3.4*STEP);
    a.pushX = Math.sin(a.yaw)*a.airspeed*STEP;
    a.pushZ = Math.cos(a.yaw)*a.airspeed*STEP;
    a.moving = true;
    if (b.time >= a.legAt) a.leg = 'run';
    return;
  }
  if (a.leg === 'spool') {
    if (b.time < a.legAt) return;
    a.leg = 'run';
  }
  if (a.leg === 'run') { takeOff(a); return; }
  if (a.energy < VOLLEY_COST && !a.returning) recall(a);
  if (a.returning || a.leg === 'final') land(b,a);
  else fly(b,a);
}
