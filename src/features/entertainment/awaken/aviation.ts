import { CELL, JET_ENERGY, VOLLEY_COST, X, Z, clamp, dist2, heading, shortTurn, world, type Point, type Side } from './arsenal';
import { alive, ready, seenBy, STEP, type Actor, type Battle } from './battle';
import { destroy, fire } from './combat';

const PARK_LIFT = -4.11;
export const canCommand = (a: Actor) => alive(a) && !a.returning &&
  (!a.landed || (a.hp >= a.spec.hp && a.energy >= JET_ENERGY));
export const canCease = (a: Actor) => !a.side && a.spec.speed > 0 && canCommand(a) &&
  (a.spec.group !== 4 || a.energy > VOLLEY_COST);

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

export function park(a: Actor, runway: Actor, bay: number) {
  a.runway = runway;
  a.bay = bay;
  a.oldX = a.x = runway.x + bay*1.55;
  a.oldZ = a.z = runway.z;
  a.oldAim = a.oldYaw = a.yaw = a.aim = a.side ? Math.PI : 0;
  a.landed = a.fresh = true;
  a.lift = PARK_LIFT;
  a.moving = false;
  a.next = a.patrol = a.lastVictim = a.order = a.target = null;
  a.passUntil = 0;
}

function recall(a: Actor) {
  a.returning = true;
  a.noFire = false;
  a.order = a.target = a.lastVictim = a.patrol = null;
}

// Bill actual distance after avoidance and hull separation, not requested speed.
export function flightCost(a: Actor) {
  if (a.landed || a.returning || !alive(a)) return;
  a.energy = Math.max(0, a.energy - Math.hypot(a.stepX,a.stepZ) / CELL * (5/20));
  if (a.energy < VOLLEY_COST) recall(a);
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
  }
  const strip = a.runway;
  const x = strip.x + 1.55*a.bay;
  const across = (a.x-strip.x)*a.bay < 0;
  const z = strip.z + (across ? (a.z < strip.z ? -6 : 6) : 0);
  const d = Math.hypot(x-a.x,z-a.z);
  if (!across && d <= .16) { park(a,strip,a.bay); return; }
  a.next = {x,z};
  const rate = Math.min(1,STEP*a.spec.speed/d);
  a.lift = across ? 0 : PARK_LIFT * clamp(1-d/6,0,1);
  a.yaw = a.aim = Math.atan2(x-a.x,z-a.z);
  a.pushX = (x-a.x)*rate;
  a.pushZ = (z-a.z)*rate;
  a.moving = true;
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
    const score = priority*1000 + (a.lastVictim === u ? -100 : d);
    if (score < best) { pursuit = u; best = score; }
    // Nothing leaves the wings but straight ahead.
    if (inRange && score < bestShot && Math.abs(shortTurn(heading(a,u)-a.yaw)) < .45) { shot = u; bestShot = score; }
  }
  a.target = pursuit;
  if (shot && a.lift > -2 && a.reload <= 0 && a.energy >= VOLLEY_COST) fire(b,a,shot);
  return pursuit;
}

function fly(b: Battle, a: Actor) {
  a.lift = Math.min(0,a.lift+STEP*5);
  const target = targets(b,a);
  const order = a.order;
  let flyTo = order && !order.focus ? order : null;
  const margin = a.spec.speed/3.4 + 2;
  const nearEdge = flyTo && (Math.abs(flyTo.x)>X-margin || Math.abs(flyTo.z)>Z-margin);
  if (flyTo && dist2(a,flyTo) < (nearEdge ? margin*1.35 : world(1.25))**2) {
    const next = flyTo.route?.shift();
    if (next) { flyTo.x = next.x; flyTo.z = next.z; }
    else { a.patrol = { x:flyTo.x, z:flyTo.z }; a.order = flyTo = null; }
  }
  let turn: number;
  if (target && (!flyTo || target.spec.group === 4)) {
    if (dist2(a,target) < world(1.5)**2 && b.time >= a.passUntil) a.passUntil = b.time+.75;
    turn = a.passUntil > b.time ? a.yaw : heading(a,target);
    a.patrol = { x:target.x, z:target.z };
  } else if (flyTo) turn = heading(a,flyTo);
  else {
    // Circular holding pattern. Pull the centre inward near map edges.
    const r = world(3.4), p = a.patrol ?? a;
    const dx = clamp(p.x,-X+r*1.5,X-r*1.5)-a.x;
    const dz = clamp(p.z,-Z+r*1.5,Z-r*1.5)-a.z;
    turn = Math.atan2(dx,dz) + Math.PI/2 - Math.atan2(Math.hypot(dx,dz)-r,r*.6);
  }
  if ((Math.abs(a.x)>X-margin && a.x*Math.sin(turn)>0) ||
      (Math.abs(a.z)>Z-margin && a.z*Math.cos(turn)>0))
    turn = Math.atan2(-a.x/X,-a.z/Z);
  // Tighten the turn on final approach so a waypoint inside the usual
  // turning circle cannot trap a fast, upgraded jet in a perpetual loop.
  const limit = STEP*(flyTo && dist2(a,flyTo)<world(4)**2 ? 6.5 : 3.4);
  a.yaw += clamp(shortTurn(turn-a.yaw), -limit, limit);
  a.aim = a.yaw;
  a.pushX = Math.sin(a.yaw)*a.spec.speed*STEP;
  a.pushZ = Math.cos(a.yaw)*a.spec.speed*STEP;
  a.moving = true;
}

export function sortie(b: Battle, a: Actor) {
  if (a.landed) {
    if (!a.runway || !ready(a.runway)) {
      recall(a);
    } else {
      if (a.hp < a.spec.hp || a.energy < JET_ENERGY) {
        a.energy = Math.min(JET_ENERGY,a.energy+5*STEP);
        a.hp = Math.min(a.spec.hp,a.hp+a.spec.hp*.05*STEP);
        if (a.energy > JET_ENERGY-1e-6) a.energy = JET_ENERGY;
        if (a.hp > a.spec.hp-1e-6) a.hp = a.spec.hp;
      }
      a.returning = a.energy < JET_ENERGY || a.hp < a.spec.hp;
      if (a.returning) a.order = null;
      if (!a.order) return;
    }
    a.landed = false;
  }
  if (a.energy < VOLLEY_COST) recall(a);
  if (a.returning) land(b,a);
  else fly(b,a);
}
