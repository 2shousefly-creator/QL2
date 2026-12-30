import { altitude, heading, type Point } from './arsenal';
import { STEP, alive, type Actor, type Battle } from './battle';
import { hurt } from './combat';

// Troops do not step into a helicopter, they go up and down on ropes. That
// takes a moment, in which they listen to nobody and the machine stays put.
// `x` and `z` is where the rope touches the ground, `at` when they let go of
// the ground or leave the door.
export type Rope = Point & { ship: Actor; at: number; up: boolean };
export const hooked = (a: Actor) => !!a.rope;

const CLIMB = 2.5, SLIDE = 1.65, GAP = .5;
// The door sits this far off the middle of the hull and this much below it.
const DOOR = .72, SILL = .5;

export function dangle(b: Battle, u: Actor, ship: Actor, p: Point, up: boolean) {
  const queue = b.actors.filter(a => a.rope?.ship === ship).length;
  Object.assign(u,{ order:null, target:null, next:null, detour:null, board:null, anchor:null, quest:null, post:null, mark:null, prey:null, burst:null, aboard:false,
    digs:[], digging:0, locked:0, moving:false, posture:0, stance:'free', rope:{ x:p.x, z:p.z, ship, at:b.time+queue*GAP, up } });
  if (!up) Object.assign(u,{ x:ship.x, z:ship.z, oldX:ship.x, oldZ:ship.z });
  ship.roped = true;
  place(b,u);
  u.oldX = u.x; u.oldZ = u.z; u.oldLift = u.lift;
  u.oldYaw = u.yaw; u.oldAim = u.aim;
}

// How far up somebody is, from 0 on the ground to 1 at the door.
export const heightOn = (r: Rope, time: number) => {
  const t = Math.max(0,Math.min(1,(time-r.at)/(r.up ? CLIMB : SLIDE)));
  // Hand over hand on the way up, faster and faster and braked at the end on
  // the way down.
  return r.up ? t-.028*Math.sin(t*Math.PI*8) : 1-t*t*(3-2*t);
};
// Where the rope leaves the helicopter.
export function doorOf(ship: Actor, p: Point) {
  const turn = heading(ship,p);
  return { x:ship.x+Math.sin(turn)*DOOR, z:ship.z+Math.cos(turn)*DOOR, y:altitude(ship.kind)+ship.lift+ship.ground-SILL };
}

function place(b: Battle, u: Actor) {
  const r = u.rope!, k = heightOn(r,b.time), door = doorOf(r.ship,r);
  u.x = r.x+(door.x-r.x)*k;
  u.z = r.z+(door.z-r.z)*k;
  u.ground = b.field.height(r.x,r.z);
  u.lift = Math.max(0,(door.y-u.ground-1.1)*k);
  u.yaw = u.aim = heading(r,r.ship);
}

export function climbRopes(b: Battle) {
  let done = false;
  for (const a of b.actors) a.roped = false;
  for (const u of b.actors) {
    const r = u.rope;
    if (!r) continue;
    if (!alive(r.ship)) {
      // Nothing left to hold on to.
      u.lift -= 7*STEP;
      if (u.lift > 0) continue;
      const far = heightOn(r,b.time);
      u.lift = 0;
      u.rope = null;
      if (far > .35) hurt(b,u,r.ship,u.spec.hp*.4,1);
      continue;
    }
    r.ship.roped = true;
    place(b,u);
    if (b.time-r.at < (r.up ? CLIMB : SLIDE)) continue;
    u.rope = null;
    u.lift = u.oldLift = 0;
    if (!r.up) { u.movedAt = b.time; continue; }
    u.aboard = true;
    r.ship.cargo.push(u);
    done = true;
  }
  if (done) b.actors = b.actors.filter(a => !a.aboard);
}
