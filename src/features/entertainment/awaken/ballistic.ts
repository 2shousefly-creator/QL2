import { clamp, type Point } from './arsenal';

// The way of a ballistic missile from its launcher to the target. It leaves the
// tube so slowly that it all but stands still above it, hangs there for a
// moment, and only then does the engine take hold: a climb that starts at a
// walking pace and gets faster and faster, over the top and down.
//
// Everything here follows from where it starts, where it is meant to land and
// two moments in time. A match that is saved needs no more than that.
export type Flight = Point & {
  // The foot of the missile as it stands on the launcher.
  y: number; tx: number; tz: number; start: number; end: number;
  // Which of the tubes it left. The second of a pair flies a little to the side.
  tube: number; yaw: number;
};
// `pace` is how fast it has been of late, for the blur: see `EXPOSURE`.
export interface Attitude { x: number; y: number; z: number; dx: number; dy: number; dz: number; pace: number; way: number }
export const level = (): Attitude => ({ x:0, y:0, z:0, dx:0, dy:1, dz:0, pace:0, way:0 });

// Out of the tube, hanging above it, and the moment the engine lights, all in
// seconds after the launch. Up to version 4.8 it hung there twice as long.
const PAUSE = .715;
export const EJECT = .62, IGNITION = EJECT+PAUSE;
// How far it has come by then, in metres of the field: up to where it hangs,
// and what it still drifts while it does.
const RISE = 4.6, DRIFT = .55;
export const HANG = RISE+DRIFT;
const top = (far: number) => 17+far*.21;
// A target closer than this lies behind the top. The path loops back to it.
const SHORTEST = 14, STEPS = 72;

interface Course { at: Float64Array; long: number }
const courses = new WeakMap<Flight, Course>();

const curve = (p: readonly number[], t: number, i: number) => {
  const u = 1-t;
  return u*u*u*p[i]+3*u*u*t*p[i+2]+3*u*t*t*p[i+4]+t*t*t*p[i+6];
};
function courseOf(f: Flight): Course {
  let course = courses.get(f);
  if (course) return course;
  const dx = f.tx-f.x, dz = f.tz-f.z, far = Math.hypot(dx,dz), near = far < .5;
  const ux = near ? Math.sin(f.yaw) : dx/far, uz = near ? Math.cos(f.yaw) : dz/far;
  const foot = f.y+HANG, high = foot+top(Math.max(far,SHORTEST)), mid = Math.max(far,SHORTEST)*.42, reach = Math.max(4.5,(far-mid)*.62);
  const climb = [0,foot, 0,foot+(high-foot)*.62, mid*.36,high, mid,high], fall = [mid,high, mid+reach,high, far+Math.max(0,SHORTEST-far)*.3-far*.035,high*.52, far,0];
  // Two that leave together do not fly on top of each other.
  const swing = (f.tube%2 ? -1 : 1)*(f.tube < 0 ? 0 : clamp(far*.022,.35,1.5));
  const at = new Float64Array((STEPS*2+1)*4);
  for (let i=0;i<=STEPS*2;i++) {
    const p = i <= STEPS ? climb : fall, t = i <= STEPS ? i/STEPS : i/STEPS-1, along = curve(p,t,0), k = i*4, side = swing*Math.sin(Math.PI*i/STEPS/2)**2;
    at[k] = f.x+ux*along+uz*side; at[k+1] = curve(p,t,1); at[k+2] = f.z+uz*along-ux*side;
    at[k+3] = i ? at[k-1]+Math.hypot(at[k]-at[k-4],at[k+1]-at[k-3],at[k+2]-at[k-2]) : 0;
  }
  course = { at, long:at[STEPS*8+3] };
  courses.set(f,course);
  return course;
}

// Metres flown since the engine lit and the speed, a share `q` of the time later.
const PULL = 1.62;
const spot: [number,number,number] = [0,0,0], ahead: [number,number,number] = [0,0,0];
function along(at: Float64Array, way: number, out: [number,number,number]) {
  let low = 0, high = at.length/4-1;
  while (high-low > 1) { const mid = (low+high)>>1; if (at[mid*4+3] <= way) low = mid; else high = mid; }
  const i = low*4, k = (way-at[i+3])/(at[i+7]-at[i+3] || 1);
  for (let j=0;j<3;j++) out[j] = at[i+j]+(at[i+4+j]-at[i+j])*k;
  return out;
}
export const flown = (f: Flight, now: number) => {
  const q = clamp((now-f.start-IGNITION)/Math.max(.1,f.end-f.start-IGNITION),0,1);
  return courseOf(f).long*q**PULL;
};
// When it went by a point of its path, for the smoke it has left there.
export const when = (f: Flight, way: number) => f.start+IGNITION+(f.end-f.start-IGNITION)*(way/courseOf(f).long)**(1/PULL);
export const pathAt = (f: Flight, way: number, out: [number,number,number]) => along(courseOf(f).at,way,out);
export const longOf = (f: Flight) => courseOf(f).long;

// How high it stands over the tube before the engine lights: out with a push
// that dies away at once, then all but still.
export const lifted = (t: number) => {
  if (t <= 0) return 0;
  const k = Math.min(1,t/EJECT);
  return RISE*(1-(1-k)**2.4)+DRIFT*clamp((t-EJECT*.5)/(IGNITION-EJECT*.5),0,1);
};
// All it has covered since the launch.
const covered = (f: Flight, now: number) => now-f.start < IGNITION ? lifted(now-f.start) : HANG+flown(f,now);
// For so many seconds the eye keeps what it has seen. What the missile covers in
// that time is the length of its blur: long as it shoots out of the tube, less
// and less until it hangs there as sharp as it is, and longer again bit by bit
// once the engine pushes. Nothing in it ever jumps.
export const EXPOSURE = 1/14;
// Where its foot is at a moment and which way it points.
export function attitude(f: Flight, now: number, out: Attitude = level()) {
  const t = now-f.start;
  out.pace = (covered(f,now)-covered(f,now-EXPOSURE))/EXPOSURE;
  if (t < IGNITION) {
    // It sways a little while nothing holds it.
    const loose = clamp((t-EJECT*.7)/.5,0,1), lean = (.055*Math.sin(t*3.1+f.tube)+.02*Math.sin(t*7.3))*loose, turn = f.yaw+f.tube*2.1;
    const home = clamp((IGNITION-t)/.3,0,1);
    out.x = f.x; out.y = f.y+lifted(t); out.z = f.z;
    out.dx = Math.sin(turn)*lean*home; out.dz = Math.cos(turn)*lean*home;
    out.dy = Math.sqrt(1-out.dx**2-out.dz**2);
    out.way = 0;
    return out;
  }
  const {at,long} = courseOf(f), way = flown(f,now);
  along(at,way,spot); along(at,Math.min(long,way+.6),ahead);
  if (way > long-.01) along(at,long-.6,spot);
  const dx = ahead[0]-spot[0], dy = ahead[1]-spot[1], dz = ahead[2]-spot[2], n = Math.hypot(dx,dy,dz) || 1;
  // The engine turns it from upright into the path, not all at once.
  out.dx = dx/n; out.dy = dy/n; out.dz = dz/n;
  along(at,way,spot);
  out.x = spot[0]; out.y = spot[1]; out.z = spot[2];
  out.way = way;
  return out;
}
