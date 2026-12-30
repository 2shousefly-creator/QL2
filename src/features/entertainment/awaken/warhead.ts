import { BELLS, NOSE, STRIKE_WARNING, clamp, type Point } from './arsenal';
import type { Actor } from './battle';

// The nuclear missile on its way from the silo to the target. It flies the way
// a real ballistic missile does. It climbs straight out of the pit until it is
// well clear, then leans over and lets its own weight bend the climb flatter
// and flatter while the engine burns: a gravity turn. High up most of the
// thrust is spent. From there it flies like a thrown stone that coasts over the
// top and falls, steeper than it rose because the air holds it back. The flame
// and the smoke stay the same all the way: a trail that thinned out at the top
// looked like a fault.
//
// The proportions are those of the V-2, which rose 90 km on its way over
// 320 km, and of the lofted shots that real crews fire at a close target. Only
// the burn is longer, so that there is a flame to see on the way up. On the
// widest view all of it fits the screen. The top leaves it on long shots along
// the far edge of the map, where the view cannot follow any further.
type Cast = NonNullable<Actor['cast']>;
// The body of the missile: its middle above its own foot, half its length, how
// deep it stands in the shaft with nothing but the head outside, and how far it
// climbs before it is a thing of its own.
export const TALL = .95, HALF = (NOSE-BELLS)/2*TALL, MIDDLE = BELLS*TALL+HALF, DEEP = 4.75, CLIMB = 6;
// Straight up for so many metres. The share of the height at which the engine
// stops, how much more the fall bends than the rise, and the closest target
// that can be reached without the missile tumbling over its own top.
const CLEAR = 11, SPENT = .92, DRAG = 1.3, NEAREST = 36;
const summit = (far: number) => clamp(21+far*.175,28,64);
const TURN = 40, REST = 72;

export interface Pose { x: number; y: number; z: number; dx: number; dy: number; dz: number; pace: number; way: number }
// `burn` and `crest` are the metres flown when the engine stops and at the top.
interface Course { at: Float64Array; long: number; burn: number; crest: number; time: number; haste: number; lit: number; fast: number }
const courses = new WeakMap<Cast, Course>();

// How far it has leant over after a share `q` of the turn: gently at first,
// most of it early on while it is slow, and hardly any more at the end.
const lean = (q: number) => .82*q*q*(6-8*q+3*q*q)+.18*q;
// The turn that ends `low` radians above level, for one metre of its length.
function turned(low: number) {
  const path = [0,0];
  let x = 0, y = 0;
  for (let i=0;i<TURN;i++) {
    const a = Math.PI/2-(Math.PI/2-low)*lean((i+.5)/TURN);
    path.push(x += Math.cos(a)/TURN,y += Math.sin(a)/TURN);
  }
  return path;
}

function courseOf(a: Point, cast: Cast): Course {
  let course = courses.get(cast);
  if (course) return course;
  const dx = cast.x-a.x, dz = cast.z-a.z, far = Math.hypot(dx,dz) || 1, ux = dx/far, uz = dz/far;
  const foot = MIDDLE-DEEP*TALL, high = Math.max(far,NEAREST), top = summit(far), up = foot+CLEAR, spent = top*SPENT, left = top-spent;
  // The angle at which the engine stops decides how far it is thrown. The
  // steeper, the shorter.
  const thrown = (low: number) => {
    const path = turned(low), size = (spent-up)/path[path.length-1], slope = Math.tan(low), rise = 2*left/slope;
    return { path, size, slope, rise, out:path[path.length-2]*size, fall:Math.sqrt(top*4*left/DRAG)/slope };
  };
  let flat = .04, steep = 1.5;
  for (let i=0;i<30;i++) {
    const mid = (flat+steep)/2, t = thrown(mid);
    if (t.out+t.rise+t.fall > high) flat = mid; else steep = mid;
  }
  const {path,size,rise,out,fall} = thrown((flat+steep)/2), over = out+rise, n = 2+TURN+REST, at = new Float64Array(n*4);
  let k = 0, burn = 0, crest = 0;
  const put = (along: number, y: number) => {
    at[k] = a.x+ux*along; at[k+1] = y; at[k+2] = a.z+uz*along;
    at[k+3] = k ? at[k-1]+Math.hypot(at[k]-at[k-4],y-at[k-3],at[k+2]-at[k-2]) : 0;
    k += 4;
    return at[k-1];
  };
  put(0,foot);
  for (let i=0;i<=TURN;i++) burn = put(path[i*2]*size,up+path[i*2+1]*size);
  for (let i=1;i<=REST;i++) {
    const x = out+(rise+fall)*i/REST, d = x-over, y = d < 0 ? top-left*(d/rise)**2 : top*(1-(d/fall)**2);
    // A target closer than the closest lies behind the top: the fall bends back
    // to it, more and more, so that it never spins.
    const way = put(d < 0 ? x : x-(high-far)*(d/fall)**2,y);
    if (d <= 0) crest = way;
  }
  // Its nose is what hits.
  const long = at[n*4-1]-HALF;
  course = { at, long, burn, crest, time:0, haste:1, lit:(burn/PULL)**(1/POWER), fast:0 };
  course.fast = POWER*burn/course.lit;
  const need = after(course,long);
  course.time = Math.min(need,LONGEST);
  course.haste = need/course.time;
  courses.set(cast,course);
  return course;
}

// It leaves the shaft slowly, heaves itself up and goes on gaining speed all
// the way into the target: hard while the engine burns and its fuel gets less,
// hardly over the top, and hard again in the fall. A far target therefore makes
// it leave earlier, so that it hits at zero, and to hurry a little.
const PULL = .235, POWER = 3, LONGEST = STRIKE_WARNING-.3;
// What the speed at the end of the burn has grown to at the top and at the end.
const COAST = 1.22, DIVE = 2.9;
function after({burn,crest,long,lit,fast}: Course, way: number) {
  if (way <= burn) return (Math.max(0,way)/PULL)**(1/POWER);
  const over = 2*(crest-burn)/(fast*(1+COAST));
  if (way <= crest) return lit+gained(way-burn,crest-burn,over,fast,fast*COAST);
  return lit+over+gained(way-crest,long-crest,2*(long-crest)/(fast*(COAST+DIVE)),fast*COAST,fast*DIVE);
}
function reached({burn,crest,long,lit,fast}: Course, t: number, out: { way: number; pace: number }) {
  if (t <= lit) { out.way = PULL*Math.max(0,t)**POWER; out.pace = PULL*POWER*Math.max(0,t)**(POWER-1); return out; }
  const over = 2*(crest-burn)/(fast*(1+COAST)), top = t > lit+over;
  const s = t-lit-(top ? over : 0), time = top ? 2*(long-crest)/(fast*(COAST+DIVE)) : over, v = top ? fast*COAST : fast, w = fast*(top ? DIVE : COAST);
  out.pace = v+(w-v)*s/time;
  out.way = (top ? crest : burn)+(v+out.pace)/2*s;
  return out;
}
// Seconds for `way` of a stretch of `long` metres on which the speed grows
// steadily from `v` to `w` in `time` seconds.
function gained(way: number, long: number, time: number, v: number, w: number) {
  if (long <= 0) return 0;
  const pull = (w-v)/time;
  return (Math.sqrt(v*v+2*pull*way)-v)/pull;
}
const run = { way:0, pace:0 };

// Seconds from the moment the engines light to the hit.
export const airtime = (a: Point, cast: Cast) => courseOf(a,cast).time;
// How hot the air has made the missile after `way` metres: only in the fall.
export function glowOf(a: Point, cast: Cast, way: number) {
  const {crest,long} = courseOf(a,cast);
  return smooth((way-crest-(long-crest)*.22)/((long-crest)*.5));
}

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
  const course = courseOf(a,cast), {long,time,haste} = course;
  reached(course,clamp(now-cast.end+time,0,time)*haste,run);
  poseAt(a,cast,Math.min(long,run.way),out);
  out.pace = run.pace*haste;
  return out;
}
function poseAt(a: Point, cast: Cast, way: number, out: Pose) {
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
  const course = courseOf(a,cast);
  return cast.end-course.time+after(course,way+HALF)/course.haste;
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
