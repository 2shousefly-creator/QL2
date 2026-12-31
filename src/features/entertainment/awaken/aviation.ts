import { BAYS, CELL, JET_ENERGY, VOLLEY_COST, baysOf, X, Z, clamp, dist2, heading, shortTurn, world, type Point, type Side } from './arsenal';
import { alive, canHit, ready, seenBy, STEP, type Actor, type Battle } from './battle';
import { destroy, fire, rangeOf } from './combat';
import { LEASH, astray, harmless } from './patrol';

const PARK_LIFT = -4.11;
// Every aircraft works has two broad runways in front of its hangars, with two
// lanes on each. The fighters park on them in a row right in front of the
// hangars, noses out. Each has a lane of its own and never waits for another:
// bays 0 and 1 are the inner lanes, bays 2 and 3 the outer ones, the even ones
// on the left. `at` is how far off the middle
// a runway lies level with it, `lean` how much further with every metre to the
// front. All of it as the models have it, see kc_airfield.py. The works of the
// enemy face the other way.
const STRIP = { kc:{ at:2.45, lean:0 }, ld:{ at:2.45, lean:.05 } } as const;
const LANE = 1.04, STAND_Z = -.65, DOOR_Z = -3.3;
const sideOf = (bay: number) => bay%2 ? 1 : -1;
const turnOf = (shop: Actor) => shop.side ? Math.PI : 0;
const spotOn = (shop: Actor, x: number, z: number): Point => shop.side ? { x:shop.x-x, z:shop.z-z } : { x:shop.x+x, z:shop.z+z };
// The middle of a lane `z` metres in front of the middle of the works, and the
// way out along it.
function laneOf(shop: Actor, bay: number, z: number, off = bay > 1 ? LANE : -LANE) {
  const s = sideOf(bay), {at,lean} = STRIP[shop.faction];
  return { ...spotOn(shop,s*(at+off+lean*z),z), yaw:turnOf(shop)+s*Math.atan(lean) };
}
export const standOf = (shop: Actor, bay: number) => laneOf(shop,bay,STAND_Z);
// The tightest turn in radians per second, and how quickly the stick gets
// there. Everything a fighter does is a sweep of this turn, never a snap.
const TURN = 1.45, STICK = 4.4;
// After an attack it flies on over the target for so many turns' radii, comes
// round again in a sweep of this share of its tightest turn, and holds its
// course on the last stretch over the target.
const OVERRUN = 3.1, SWEEP = .72, STEADY = 1.1;
// Change of speed in the air and on the runway, in units per second squared.
const THRUST = 11, BRAKES = 8, ROLL = 22, HALT = 13, TAXI = 3.6;
// Length of the glide path, where on the runway the wheels touch, and room to
// line up.
const GLIDE = 24, TOUCH = 4.7, LINE_UP = 4;
// What a flight is busy with besides plain flying: rolling out of the hangar
// to its place, running up its engines, taking off, on final approach, or
// turning round on its place after landing.
export type Leg = '' | 'bench' | 'spool' | 'run' | 'final' | 'park';
const grounded = (a: Actor) => a.leg === 'bench' || a.leg === 'spool' || a.leg === 'park';

const full = (a: Actor) => a.hp >= a.spec.hp && a.energy >= JET_ENERGY;
// Called home early, a fighter can be sent out again with what it has left.
const spare = (a: Actor) => a.recalled && a.energy >= VOLLEY_COST*3;
// Whoever has an errand of their own takes no orders from the enemy commander.
export const canCommand = (a: Actor) => alive(a) && !a.rope && !(a.side && a.errand) && (a.landed ? full(a) || spare(a) : !a.returning || spare(a));
export const canCease = (a: Actor) => !a.side && a.spec.speed > 0 && canCommand(a) &&
  (a.spec.group !== 4 || a.energy > VOLLEY_COST);
// Parked, fuelled and waiting for an order.
export const waiting = (a: Actor) => a.landed && alive(a) && full(a) && !a.order;
export const sallied = (a: Actor) => a.spec.group === 4 && alive(a) && !a.landed && !a.returning && !grounded(a);

// A bay stays reserved throughout each sortie. Loss of one works does not
// renumber the bays of aircraft parked at others.
export function reserveBay(b: Battle, side: Side, from: Point) {
  let best: { runway: Actor; bay: number } | undefined, distance = Infinity;
  for (const shop of b.actors) {
    if (shop.side !== side || shop.kind !== 'airfield' || !ready(shop) || !baysOf(shop.tier)) continue;
    const d = dist2(from,shop);
    if (d >= distance) continue;
    for (let bay=0;bay<BAYS;bay++) {
      if (b.actors.some(u => alive(u) && u.runway === shop && u.bay === bay)) continue;
      best = { runway:shop, bay };
      distance = d;
      break;
    }
  }
  return best;
}

export function park(a: Actor, runway: Actor, bay: number) {
  const spot = standOf(runway,bay);
  a.runway = runway;
  a.bay = bay;
  a.x = spot.x;
  a.z = spot.z;
  a.yaw = a.aim = spot.yaw;
  a.landed = a.fresh = true;
  a.lift = PARK_LIFT;
  a.moving = false;
  a.leg = '';
  a.airspeed = a.vario = a.spin = a.approach = 0;
  a.next = a.patrol = a.lastVictim = a.order = a.target = null;
  a.passUntil = 0;
}
// Placed on its stand from the start.
export function station(a: Actor, runway: Actor, bay: number) {
  park(a,runway,bay);
  a.oldX = a.x; a.oldZ = a.z; a.oldAim = a.oldYaw = a.yaw; a.oldLift = a.lift;
}

// A new fighter rolls straight out of its hangar and along its lane to its
// place. If that is at another works, it takes off and flies there.
export function rollOut(b: Battle, a: Actor, shop: Actor, runway: Actor, bay: number) {
  a.runway = runway;
  a.bay = bay;
  let lane = bay;
  // With every place here taken it leaves along a lane that happens to be free.
  if (runway !== shop) for (let i=0;i<BAYS;i++) if (!b.actors.some(u => alive(u) && u.runway === shop && u.bay === i && (u.landed || grounded(u)))) { lane = i; break; }
  const door = laneOf(shop,lane,DOOR_Z);
  a.oldYaw = a.oldAim = a.yaw = a.aim = door.yaw;
  a.oldX = a.x = door.x;
  a.oldZ = a.z = door.z;
  a.lift = a.oldLift = PARK_LIFT;
  a.airspeed = a.vario = a.approach = 0;
  a.returning = true;
  a.recalled = !a.side;
  a.leg = runway === shop ? 'bench' : 'run';
}

// One step along the lane from the hangar. True once it stands on its place.
function roll(a: Actor) {
  const spot = standOf(a.runway!,a.bay), left = Math.hypot(spot.x-a.x,spot.z-a.z);
  if (left < .03) return true;
  a.airspeed = Math.min(a.airspeed+5*STEP,TAXI,Math.max(.35,Math.sqrt(2*2.4*left)));
  const step = Math.min(left,a.airspeed*STEP);
  a.pushX = (spot.x-a.x)/left*step;
  a.pushZ = (spot.z-a.z)/left*step;
  a.yaw = a.aim = spot.yaw;
  a.spin = 0;
  a.moving = true;
  a.lift = PARK_LIFT;
  return false;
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
  a.duty = null;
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
  if (a.landed || a.returning || !alive(a) || grounded(a)) return;
  a.energy = Math.max(0, a.energy - Math.hypot(a.stepX,a.stepZ) / CELL * (5/28));
  if (a.energy < VOLLEY_COST) recall(a);
}

// Throttle and stick. Both take time, which is what makes the path smooth.
function advance(a: Actor, course: number, pace: number, hold = 0, rein = 1) {
  if (a.airspeed < 0) a.airspeed = a.spec.speed;
  const want = clamp(shortTurn(course-a.yaw)*2.3+hold,-TURN*rein,TURN*rein);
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

// The way in over the open end of the strip, and how long a glide the edge of
// the map leaves room for.
function approachOf(strip: Actor, bay: number, r: number) {
  const stop = standOf(strip,bay), x = Math.sin(stop.yaw), z = Math.cos(stop.yaw);
  const room = (z > 0 ? Z-2-stop.z : Z-2+stop.z)-r-LINE_UP;
  return { stop, x, z, course:stop.yaw+Math.PI, glide:clamp(room,13,GLIDE), touch:TOUCH-STAND_Z };
}
// Round which side to turn onto the line.
function choose(a: Actor, way: ReturnType<typeof approachOf>, r: number) {
  let best = Infinity, pick = 1;
  const {stop,x,z,course,glide} = way, far = glide+LINE_UP, bx = stop.x+x*far, bz = stop.z+z*far;
  for (const side of [1,-1]) {
    // `side` is +1 when the centre lies to the right of the course.
    const cx = bx+Math.cos(course)*r*side, cz = bz-Math.sin(course)*r*side;
    const bearing = heading(a,{ x:cx, z:cz }), arc = ((side*(course-bearing))%(Math.PI*2)+Math.PI*2)%(Math.PI*2);
    let cost = Math.hypot(cx-a.x,cz-a.z)+r*(arc+.6*Math.abs(shortTurn(bearing-a.yaw)));
    if (Math.abs(cx)+r > X-2) cost += 400;
    if (cost < best) { best = cost; pick = side; }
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
  const r = cruiseTurn(a)*1.12, top = a.spec.speed, way = approachOf(a.runway,a.bay,r), {stop,course,glide,touch} = way;
  if (!a.approach) a.approach = choose(a,way,r);
  const side = a.approach;
  // Distance left along the centre line, and how far to the left of it.
  const dx = a.x-stop.x, dz = a.z-stop.z, s = dx*way.x+dz*way.z, off = dx*way.z-dz*way.x;
  if (a.leg !== 'final') {
    climb(a);
    if (s > glide*.8 && s < glide+26 && Math.abs(off) < 2.2 && Math.abs(shortTurn(a.yaw-course)) < .4) a.leg = 'final';
    else {
      const far = glide+LINE_UP, cx = stop.x+way.x*far+Math.cos(course)*r*side, cz = stop.z+way.z*far-Math.sin(course)*r*side, d = Math.hypot(cx-a.x,cz-a.z);
      advance(a,circle(a,cx,cz,r,side)+apart(b,a)*.4,d > r*2.4 ? top : top*.82,banked(a,cx,cz,r,side));
      return;
    }
  }
  if (s <= .06) { a.leg = 'park'; a.approach = a.airspeed = a.spin = 0; a.lift = PARK_LIFT; return; }
  const u = clamp((s-touch)/(glide-touch),0,1), slope = PARK_LIFT*(1-u*u*(3-2*u)), was = a.lift;
  a.lift += clamp(slope-a.lift,-7*STEP,3*STEP);
  a.vario = (a.lift-was)/STEP;
  // The course points against the way out, so left is right.
  advance(a,course+Math.atan(off*.24),top*.82);
  a.airspeed = Math.min(a.airspeed,Math.max(1.2,Math.sqrt(2*HALT*s)));
  const step = Math.min(a.airspeed*STEP,s);
  if (s < touch+1) {
    // On the wheels it runs dead straight.
    a.yaw += shortTurn(course-a.yaw)*.14;
    a.aim = a.yaw;
    a.spin = 0;
    a.pushX = -way.x*step-off*.09*way.z;
    a.pushZ = -way.z*step+off*.09*way.x;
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
  let focus = a.order?.focus;
  if (focus && !alive(focus)) {
    // Done with it. It still flies on over the place before it circles.
    a.passUntil = b.time+(Math.sqrt(dist2(a,focus))+cruiseTurn(a)*1.6)/a.spec.speed;
    a.patrol = { x:focus.x, z:focus.z };
    a.order = focus = null;
  }
  // Out of sight for now: it makes for where that was last, and spends nothing
  // on the way.
  const lost = !!focus && !seenBy(focus,a.side);
  if (focus && !lost) { a.order!.x = focus.x; a.order!.z = focus.z; }
  if (!a.noFire && !lost) for (const u of b.actors) {
    if (u.side === a.side || !alive(u) || !seenBy(u,a.side)) continue;
    if (!canHit(a,u)) continue;
    const d = Math.sqrt(dist2(a,u));
    const inRange = d <= rangeOf(a,u)+u.radius;
    if (u !== focus && !inRange && d > a.spec.sight) continue;
    // On its rounds it leaves alone what is too far from its way, and does not
    // turn round for a building that cannot shoot.
    if (a.duty && astray(b,a,u) > rangeOf(a,u)+u.radius+LEASH) continue;
    // Class takes precedence. Within a class, turn back to the last hit,
    // then choose the nearest visible replacement.
    const priority = u === focus ? 0 : u.spec.group === 4 ? 1 : u.spec.air ? 2 : 3;
    const score = priority*1000 + (a.target === u ? -60 : 0) + (a.lastVictim === u ? -100 : d);
    if (score < best && !(a.duty && harmless(u))) { pursuit = u; best = score; }
    // Nothing leaves the wings but straight ahead, and with a target of its
    // own to go for nothing at whoever happens to be on the way.
    if (inRange && (!focus || u === focus) && score < bestShot && Math.abs(shortTurn(heading(a,u)-a.yaw)) < .45) { shot = u; bestShot = score; }
  }
  a.target = pursuit;
  if (shot && a.lift > -2 && a.reload <= 0 && a.energy >= VOLLEY_COST) fire(b,a,shot);
  return pursuit;
}

function fly(b: Battle, a: Actor) {
  climb(a);
  const target = targets(b,a), {order,spec} = a, r = cruiseTurn(a);
  let flyTo = order && (!order.focus || !target) ? order : null;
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
  let course: number, pace = spec.speed, hold = 0, rein = 1;
  if (target && (!flyTo || (a.side ? target.spec.group === 4 : !flyTo.rush))) {
    const d = Math.sqrt(dist2(a,target)), off = Math.abs(shortTurn(heading(a,target)-a.yaw));
    a.patrol = { x:target.x, z:target.z };
    // Over the target and out again in a straight line. Only with room for
    // the whole turn does it come back for another pass, in one wide sweep.
    // Another fighter would be gone by then, so that takes a tighter one.
    const duel = target.spec.group === 4 && !target.landed;
    if (off > 1.15 ? d < r*(duel ? 2.1 : OVERRUN) : off > .06 && !duel && d < r*STEADY) { course = a.yaw; pace *= .96; }
    else {
      course = heading(a,target);
      if (!duel && off > .5) rein = SWEEP;
      pace *= off > .7 ? duel ? .82 : .9 : d < (rangeOf(a,target)+target.radius)*1.25 ? .7 : 1;
    }
  } else if (flyTo) course = heading(a,flyTo);
  else if (b.time < a.passUntil) course = a.yaw;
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
  advance(a,course,pace,hold,rein);
}

export function sortie(b: Battle, a: Actor) {
  if (a.landed) {
    if (!a.runway || !ready(a.runway)) {
      recall(a);
      a.leg = 'run';
    } else {
      // The pumps and tools need electricity.
      if (!full(a) && !a.runway.dark) {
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
  // The works are gone from under its wheels: up and away.
  if (grounded(a) && (!a.runway || !ready(a.runway))) { recall(a); a.leg = 'run'; }
  if (a.leg === 'bench') {
    if (roll(a)) park(a,a.runway!,a.bay);
    return;
  }
  if (a.leg === 'park') {
    // It came in towards the hangars. Now the nose swings out again, over the
    // side away from its neighbour, gently at both ends.
    const {yaw} = standOf(a.runway!,a.bay), turn = shortTurn(yaw-a.yaw), left = Math.abs(turn), out = sideOf(a.bay)*(a.bay > 1 ? -1 : 1)*(a.side ? -1 : 1);
    a.spin = Math.min(Math.abs(a.spin)+5*STEP,2.5,Math.max(.2,Math.sqrt(2*3.6*left)))*(left > 3 ? out : Math.sign(turn));
    a.yaw += Math.sign(a.spin)*Math.min(left,Math.abs(a.spin)*STEP);
    a.aim = a.yaw;
    if (left < .03) park(a,a.runway!,a.bay);
    return;
  }
  if (a.leg === 'spool') {
    if (b.time < a.legAt) return;
    a.leg = 'run';
    a.approach = 0;
  }
  if (a.leg === 'run') { takeOff(a); return; }
  if (a.energy < VOLLEY_COST && !a.returning) recall(a);
  if (a.returning || a.leg === 'final') land(b,a);
  else fly(b,a);
}
