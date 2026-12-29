import { BELLS, NOSE, STRIKE_WARNING, clamp, type Point } from './arsenal';
import type { Actor } from './battle';

// The nuclear missile on its way from the silo to the target. It climbs out
// of the pit, bends over at a height that is still on the screen and comes
// down on the mark, so that the player can follow all of it.
type Cast = NonNullable<Actor['cast']>;
// The body of the missile: its middle above its own foot, half its length, how
// deep it stands in the shaft with nothing but the head outside, and how far it
// climbs before it starts to lean over.
export const TALL = .95, HALF = (NOSE-BELLS)/2*TALL, MIDDLE = BELLS*TALL+HALF, DEEP = 4.75, CLIMB = 6;
const RISE = 28, FALL = 52;

export interface Pose { x: number; y: number; z: number; dx: number; dy: number; dz: number; pace: number; way: number }
interface Course { at: Float64Array; long: number; time: number; haste: number }
const courses = new WeakMap<Cast, Course>();

function courseOf(a: Point, cast: Cast): Course {
  let course = courses.get(cast);
  if (course) return course;
  const dx = cast.x-a.x, dz = cast.z-a.z, far = Math.hypot(dx,dz) || 1, ux = dx/far, uz = dz/far;
  // Up, over in a wide turn and level at the top, then down in one long sweep.
  // Close by there is no room for that, so it flies past and comes back.
  const low = MIDDLE-DEEP*TALL, foot = low+CLIMB, top = clamp(15+far*.06,16,18.5), turn = clamp(far*.4,8,12), rest = far-turn;
  const out = turn+Math.max(6,rest*.5), back = far-Math.min(rest*.22,6)+Math.max(0,12-rest)*.4;
  const at = new Float64Array((RISE+FALL+2)*4);
  let n = 0;
  const put = (along: number, y: number) => {
    const x = a.x+ux*along, z = a.z+uz*along, k = n*4;
    at[k] = x; at[k+1] = y; at[k+2] = z;
    at[k+3] = n++ ? at[k-1]+Math.hypot(x-at[k-4],y-at[k-3],z-at[k-2]) : 0;
  };
  put(0,low);
  for (let i=0;i<=RISE;i++) { const r = i/RISE*Math.PI/2; put(turn*(1-Math.cos(r)),foot+(top-foot)*Math.sin(r)); }
  for (let i=1;i<=FALL;i++) {
    const t = i/FALL, u = 1-t, p = u*u*u, q = 3*u*u*t, r = 3*u*t*t, d = t*t*t;
    put(p*turn+q*out+r*back+d*far,(p+q)*top+r*top*.74+d*HALF);
  }
  const long = at[at.length-1];
  const need = after(long), time = Math.min(need,LONGEST);
  course = { at, long, time, haste:need/time };
  courses.set(cast,course);
  return course;
}

// Every flight is the same: it leaves the shaft slowly, heaves itself up and
// goes on gaining speed all the way into the target. A far target therefore
// makes it leave earlier, so that it hits at zero. Only from one corner of the
// map to the other it has to hurry a little.
const PULL = .4, POWER = 2.7, LONGEST = STRIKE_WARNING-.3;
const after = (way: number) => (Math.max(0,way)/PULL)**(1/POWER);
const reached = (t: number) => PULL*Math.max(0,t)**POWER;

// Seconds from the moment the engines light to the hit.
export const airtime = (a: Point, cast: Cast) => courseOf(a,cast).time;

// Where the path leads after `way` metres. It goes on straight at both ends.
function along(at: Float64Array, way: number, out: [number,number,number]) {
  let low = 0, high = at.length/4-1;
  while (high-low > 1) { const mid = (low+high)>>1; if (at[mid*4+3] <= way) low = mid; else high = mid; }
  const i = low*4, k = (way-at[i+3])/(at[i+7]-at[i+3] || 1);
  for (let j=0;j<3;j++) out[j] = at[i+j]+(at[i+4+j]-at[i+j])*k;
  return out;
}
const tail: [number,number,number] = [0,0,0], tip: [number,number,number] = [0,0,0];

// Where the middle of the missile is and which way it points. Its nozzles and
// its nose both ride on the path, so the smoke starts where the body ends.
export function poseOf(a: Point, cast: Cast, now: number, out: Pose = still()) {
  const {long,time,haste} = courseOf(a,cast), t = clamp(now-cast.end+time,0,time)*haste;
  poseAt(a,cast,Math.min(long,reached(t)),out);
  out.pace = PULL*POWER*t**(POWER-1)*haste;
  return out;
}
export function poseAt(a: Point, cast: Cast, way: number, out: Pose) {
  const {at} = courseOf(a,cast);
  along(at,way-HALF,tail); along(at,way+HALF,tip);
  const dx = tip[0]-tail[0], dy = tip[1]-tail[1], dz = tip[2]-tail[2], n = Math.hypot(dx,dy,dz) || 1;
  out.dx = dx/n; out.dy = dy/n; out.dz = dz/n;
  out.x = tail[0]+out.dx*HALF; out.y = tail[1]+out.dy*HALF; out.z = tail[2]+out.dz*HALF;
  out.way = way;
  return out;
}
// The point of the path after `way` metres, and when the nozzles went by it.
export const spotAt = (a: Point, cast: Cast, way: number, out: [number,number,number]) => along(courseOf(a,cast).at,way,out);
export function passed(a: Point, cast: Cast, way: number) {
  const {time,haste} = courseOf(a,cast);
  return cast.end-time+after(way+HALF)/haste;
}

// The line that flame and smoke share, from the oldest point to the nozzles.
// It leaves them straight along the body and eases over into the path that was
// flown, so that there is no kink between the fire and the smoke behind it.
// How much of the straight line is left `d` metres behind them.
export const ease = (d: number) => { const t = clamp(d/15,0,1); return (1-t)*(1-t)*(1+.9*t); };
export function wake(a: Point, cast: Cast, p: Pose, from: number, gap: number, put: (x: number, y: number, z: number, way: number) => void) {
  const {at} = courseOf(a,cast), end = p.way-HALF, x = p.x-p.dx*HALF, y = p.y-p.dy*HALF, z = p.z-p.dz*HALF, q = spot;
  // Points stay where they are on the path, or the smoke would seem to swim.
  for (let i=Math.ceil(from/gap);i*gap<end-gap*.3;i++) {
    const d = end-i*gap, w = ease(d);
    along(at,i*gap,q);
    put(q[0]+(x-p.dx*d-q[0])*w,q[1]+(y-p.dy*d-q[1])*w,q[2]+(z-p.dz*d-q[2])*w,i*gap);
  }
  put(x,y,z,end);
}
const spot: [number,number,number] = [0,0,0];
export const still = (): Pose => ({ x:0, y:0, z:0, dx:0, dy:1, dz:0, pace:0, way:0 });

// How far the missile has risen in its pit, for as long as it is a part of
// the building. After that it flies on its own.
export function rising(a: Point, cast: Cast | null, now: number) {
  if (!cast) return 0;
  const way = poseOf(a,cast,now,scratch).way;
  return way < CLIMB ? way : Infinity;
}
const scratch = still();

// What the works round a superweapon are doing. The order shuts the shaft, and
// behind closed doors the charge is made. Shortly before it is ready they open
// again and it comes up: `shut`, `risen` and `work` say how far, `made` how
// much of the charge there is.
export const OPENING = 7.5;
const smooth = (t: number) => { const k = clamp(t,0,1); return k*k*(3-2*k); };
export function works(a: Actor) {
  if (!a.armed) return { shut:0, risen:0, work:0, made:0 };
  if (a.cast || a.cooldown <= 0) return { shut:0, risen:1, work:0, made:1 };
  const left = a.cooldown, since = Math.max(0,a.spec.cycle-left);
  return { shut:Math.min(smooth((since-.9)/2.8),smooth((left-3.6)/3.4)), risen:1-smooth(left/4),
    work:Math.min(smooth((since-3.2)/1.6),smooth((left-OPENING)/1.4)), made:clamp(since/a.spec.cycle,0,1) };
}
// Which way the service crane over the doors looks while it works.
export const craneAt = (now: number) => .24*Math.sin(now*.55)+.1*Math.sin(now*1.31);
