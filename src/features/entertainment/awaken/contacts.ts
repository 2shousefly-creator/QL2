import { SPECS, X, Z, clamp, dist2, isShip, shortTurn, type Profile, type Kind, type Mover, type Point } from './arsenal';
import { alive, type Actor } from './battle';
import { rangeOf } from './combat';
import { deployed } from './launcher';
import { broad, woodsman, type Ground, type Paths } from './navigation';
import { DAZED, slid } from './shockwave';

// The end of an order. Whoever the player has moved somewhere belongs there:
// it helps friends close by and comes back.
export function arrive(a: Actor) {
  if (a.order?.rush && !a.side) a.anchor = { x:a.x, z:a.z, back:0 };
  a.order = null;
}

// Half-width and half-length of the solid body in model space. Exclude
// muzzle overhangs, antennae and the swept disc of a rotor.
const dimensions: Record<Mover, [number,number]> = {
  rifleman:[.47,.46], b41:[.53,.61], sapper:[.57,.59],
  marine:[.52,.48], javelin:[.6,.62], seal:[.57,.59],
  xtc02:[.66,1.3], xcb01:[.78,1.48], t90:[1.18,1.84],
  jltv:[.64,1.22], bradley:[.87,1.42], abrams:[1.4,2.18],
  shilka:[.82,1.38], pth152:[.83,2.1], jammer:[.85,2], scud:[.97,2.62],
  laser:[.86,1.65], himars:[.76,1.72], c4isr:[.8,1.94], eagle:[.88,3.02],
  mi171:[1.12,2.2], su30:[1.53,2.4], vuc2:[2.4,1.95],
  apache:[1.09,2.3], f35:[1.58,2.1], ac130:[3.1,2.58],
  cb90:[.62,1.85], gepard:[.69,3.1], kilo:[.75,3.1],
  lcs:[1.34,2.6], burke:[.63,3.35], zumwalt:[1.19,5.6],
  captive:[.46,.48], truck:[.78,1.53], marshal:[.81,1.47], freighter:[1,2.75],
};

export function footprint(kind: Kind, radius: number) {
  const [width,length] = dimensions[kind as Mover] ?? [radius,radius];
  return { width, length, bound:Math.hypot(width,length), cos:1, sin:0 };
}
export type Footprint = ReturnType<typeof footprint>;

// Top turning speed in radians per second. Men pivot on the spot and a jeep
// whips round. The larger and the more advanced a hull, the longer it takes:
// a heavy tank needs five seconds to face about, the AbramsX almost nine and
// the Zumwalt fourteen.
const TURNING: Record<Mover, number> = {
  rifleman:8.5, b41:7.4, sapper:6.8, marine:8.2, javelin:7, seal:6.4,
  xtc02:3.5, xcb01:1.18, t90:.6, jltv:3, bradley:.88, abrams:.36,
  shilka:1.1, pth152:.52, jammer:.5, laser:.98, himars:.58, c4isr:.48, scud:.44, eagle:.4,
  mi171:1.55, su30:0, vuc2:.58, apache:3.3, f35:0, ac130:.52,
  cb90:2.1, gepard:.52, kilo:.4, lcs:.85, burke:.42, zumwalt:.22,
  captive:8, truck:2, marshal:2.2, freighter:.9,
};
// Faster engines come with sharper steering, so research never widens a turn.
const turning = (a: Actor) => TURNING[a.kind as Mover]*
  clamp(a.spec.speed/SPECS[a.kind].speed,1,1.6);

export const layerOf = (s: Profile) => s.air ? s.group : 0;

// Places on top of a hill, the ones furthest from a point first.
function perches(top: Point, from: Point, ground: Ground, paths: Paths) {
  const spots: Point[] = [], c = ground.snap(top);
  for (let z=-11;z<=11;z++) for (let x=-11;x<=11;x++) {
    const p = { x:c.x+x, z:c.z+z };
    if (paths.aloft(p) && ground.open(p.x,p.z)) spots.push(p);
  }
  return spots.sort((p,q) => dist2(q,from)-dist2(p,from));
}
const elbow = (a: Actor) => a.box.bound*.86;

// One narrow way leads up a hill. Whoever comes over the edge with a group
// goes right through to the far side, and leaves room for those behind.
export function perch(a: Actor, top: Point, paths: Paths, actors: Actor[]): Point | null {
  const others: (Point & { r: number; wide: number })[] = [];
  for (const u of actors) if (u !== a && u.hp > 0 && u.spec.speed && !u.spec.air && dist2(u,top) < 15**2 && paths.aloft(u)) {
    const at = u.order?.perched ? u.order : u;
    others.push({ x:at.x, z:at.z, r:elbow(u), wide:a.box.width+(u.box.width+u.box.length)/2 });
  }
  const spots = perches(top,a,paths.of(a.kind),paths);
  // Hulls are longer than they are wide, so there is some room to squeeze in.
  for (const snug of [.92,.8,.7]) {
    const free = spots.filter(p => others.every(q => dist2(p,q) > ((elbow(a)+q.r)*snug)**2));
    // Better a nearer place than one behind somebody who has parked already.
    const spot = free.find(p => {
      const dx = p.x-a.x, dz = p.z-a.z, d = dx*dx+dz*dz || 1;
      return others.every(q => {
        const t = clamp(((q.x-a.x)*dx+(q.z-a.z)*dz)/d,0,1);
        return dist2(q,{ x:a.x+dx*t, z:a.z+dz*t }) > q.wide**2;
      });
    }) ?? free[0];
    if (spot) return spot;
  }
  return null;
}

// Those of a group there is room for on top. The first to arrive go first.
// Returns where the others wait, beside the foot of the ramp.
function summit(group: Actor[], top: Point, ground: Ground, paths: Paths, free: (p: Point, r: number) => boolean, orders: Map<Actor,Point>) {
  const walk = ground.walk(top), eta = new Map(group.map(u => [u,walk(u)/u.spec.speed])), from = { x:group[0].x, z:group[0].z };
  group.sort((a,b) => eta.get(a)!-eta.get(b)!);
  let gate: Point = group[0];
  for (let n=0;n<60 && !paths.aloft(gate);n++) {
    const next = ground.waypoint(gate,top), d = next ? Math.sqrt(dist2(gate,next)) : 0;
    if (!next || d < .01) break;
    const s = Math.min(1,2/d);
    gate = { x:gate.x+(next.x-gate.x)*s, z:gate.z+(next.z-gate.z)*s };
  }
  const spots = perches(top,gate,ground,paths), taken: (Point & { r: number })[] = [];
  for (const u of [...group]) {
    const r = elbow(u), p = spots.find(p => free(p,r) && !taken.some(q => dist2(p,q) < (r+q.r+.1)**2));
    if (!p) continue;
    taken.push({ ...p, r });
    orders.set(u,p);
    group.splice(group.indexOf(u),1);
  }
  return ground.snap(paths.foot(gate,from));
}

// Allocate centre-out formation slots on free terrain, then match the
// nearest unassigned member to each slot to avoid crossing the whole group.
export function formation(units: Actor[], goal: Point, paths: Paths, actors: Actor[]) {
  const orders = new Map<Actor,Point>();
  const squad = new Set(units);
  for (const layer of [0,3,4]) {
    const members = units.filter(u => layerOf(u.spec) === layer);
    if (!members.length) continue;
    const occupied = actors.filter(u => u.hp > 0 && layerOf(u.spec) === layer &&
      !squad.has(u) && u.side === members[0].side && !u.moving && u.spec.speed);
    const assigned: Point[] = [];
    const structures = layer ? [] : actors.filter(u => u.spec.size && u.hp>0);
    // Sent into the trees, a mixed column splits up. The men go in and the
    // vehicles halt at the edge.
    // Ships gather on the water next to the troops on the shore, and those who
    // swim may stop on either side of the waterline.
    const crews = layer ? [members] : [members.filter(u => !isShip(u.kind) && !u.spec.swim),
      members.filter(u => u.spec.swim),members.filter(u => isShip(u.kind))];
    if (!layer && !paths.sails(goal) && !paths.wades(goal)) crews.splice(0,2,[...crews[0],...crews[1]]);
    const groups = !layer && paths.covert(goal) ?
      crews.flatMap(crew => [crew.filter(u => woodsman(u.kind)),crew.filter(u => !woodsman(u.kind))]) : crews;
    for (const group of groups) {
      if (!group.length) continue;
      // Room for the widest of them is room for everybody, unless he swims and
      // one of the others does not.
      const ground = paths.of((group.find(u => broad(u.kind)) ?? group.find(u => !woodsman(u.kind)) ?? group[0]).kind);
      const others = [...new Set(group.map(u => paths.of(u.kind)))].filter(g => g !== ground);
      const radius = Math.max(...group.map(u => u.box.bound));
      const stride = 2*radius+.2;
      let pivot = layer ? goal : ground.snap(goal,group[0]);
      const free = (p: Point, r: number) => !occupied.some(a => dist2(p,a)<(r+a.box.bound)**2);
      if (!layer && group.length > 1 && paths.aloft(pivot) && !paths.aloft(group[0])) pivot = summit(group,pivot,ground,paths,free,orders);
      // Nobody is sent to the far side of a wall or to the foot of a cliff
      // only because it is close by, and nobody blocks the way up a hill.
      const walk = layer || group.length < 2 ? null : ground.walk(pivot), keep = !!walk && !paths.ramp(pivot), low = keep && !paths.raised(pivot);
      for (let i=0; group.length && i<1500; i++) {
        const theta = i*2.39996323, d = .61*stride*Math.sqrt(i);
        const x = pivot.x + d*Math.sin(theta), z = pivot.z + d*Math.cos(theta);
        if (Math.abs(x)>X-radius || Math.abs(z)>Z-radius || (!layer && (!ground.open(x,z) || others.some(g => !g.open(x,z)) || !ground.linked({x,z},pivot)))) continue;
        const p = layer ? {x,z} : {x:Math.floor(x)+.5,z:Math.floor(z)+.5};
        if (structures.some(u => Math.abs(u.x-p.x)<u.radius+radius && Math.abs(u.z-p.z)<u.radius+radius)) continue;
        if (assigned.some(q => dist2(p,q)<stride*stride) || !free(p,radius)) continue;
        if (walk && i && (walk(p) > 1.7*Math.sqrt(dist2(p,pivot))+4 || keep && paths.ramp(p) || low && paths.raised(p))) continue;
        let best = 0;
        for (let j=1;j<group.length;j++) if (dist2(group[j],p) < dist2(group[best],p)) best = j;
        orders.set(group.splice(best,1)[0],p);
        assigned.push(p);
      }
      for (const u of group) orders.set(u,pivot);
    }
  }
  return orders;
}

// Fold the fighter's wings as it descends into one of the two parking bays.
export const parkingScale = (a: Actor) => a.spec.group === 4 ? 1 + clamp(a.lift / 4.11,-1,0)*.44 : 1;

function orient(a: Actor) {
  if (!a.spec.speed) return;
  const angle = a.spec.air || a.spec.group === 0 ? a.aim : a.yaw;
  if (a.spec.group === 4) {
    const [w,d] = dimensions[a.kind as Mover];
    const fit = parkingScale(a);
    a.box.width = w * fit;
    a.box.length = d * fit;
  }
  a.box.cos = Math.cos(angle);
  a.box.sin = Math.sin(angle);
}

function extent(b: Footprint, x: number, z: number) {
  return b.width*Math.abs(b.cos*x-b.sin*z) + b.length*Math.abs(b.sin*x+b.cos*z);
}

// Separating-axis test for two oriented rectangles. The minimum translation
// vector points away from b. The caller reuses it across all candidate pairs.
function intersect(a: Footprint,b: Footprint,dx: number,dz: number,out: Point, margin = .05) {
  const max = a.bound + b.bound + margin;
  if (dx*dx + dz*dz > max*max) return false;
  let best = Infinity;
  for (let i=0;i<4;i++) {
    const axis = i < 2 ? a : b;
    const x = i%2 ? axis.sin : axis.cos, z = i%2 ? axis.cos : -axis.sin;
    const signed = dx*x + dz*z;
    const overlap = extent(a,x,z) + extent(b,x,z) + margin - Math.abs(signed);
    if (overlap <= 0) return false;
    if (overlap < best) {
      best = overlap;
      const push = signed < 0 ? -overlap : overlap;
      out.x = x*push;
      out.z = z*push;
    }
  }
  return true;
}

// Stopped units and crews working a stationary weapon absorb no part
// of a collision correction. Their neighbours must go around them.
const anchored = (a: Actor) => a.stance !== 'free' || a.landed || !!a.cast || deployed(a) ||
  (!a.spec.mobile && !a.moving && (a.locked > 0 || a.kick > 0));

// How far round somebody the others count.
const REACH = 20;

export class Contacts {
  private delta = {x:0,z:0};
  private bodies: Actor[] = [];
  private buildings: Actor[] = [];

  // Test production exits and automatic evacuation against the same hulls
  // as normal movement, rather than using an unoccupied centre point.
  vacant(actors: Actor[], p: Point, box: Footprint, layer: number, skip?: Actor) {
    for (const other of actors) {
      if (other === skip || other.hp <= 0 || layerOf(other.spec) !== layer) continue;
      if (intersect(box,other.box,p.x-other.x,p.z-other.z,this.delta)) return false;
    }
    return true;
  }

  rebuild(actors: Actor[], paths: Paths) {
    this.buildings = actors.filter(a => a.spec.size && a.hp > 0);
    paths.rebuild(this.buildings);
    for (const a of actors) orient(a);
    for (const a of actors) {
      if (!a.spec.speed || a.spec.air) continue;
      const ground = paths.of(a.kind);
      // Whoever can go on the way he was going does so until there is time to
      // look for a better one.
      if (ground.closed) a.navigateAt = 0;
      if (a.next && !ground.passable(a,a.next)) a.next = null;
      if (a.detour && !ground.passable(a,a.detour)) a.detour = null;
      if (!ground.open(a.x,a.z) || this.buildings.some(b =>
        intersect(a.box,b.box,a.x-b.x,a.z-b.z,this.delta,0)) || ground.closed && this.buildings.some(b => dist2(a,b) < 15**2) && ground.pocket(a)) {
        const p = this.exit(a,actors,ground);
        a.oldX = a.x = p.x;
        a.oldZ = a.z = p.z;
        a.pushX = a.pushZ = a.stepX = a.stepZ = a.pace = a.spin = a.locked = a.navigateAt = 0;
        a.detour = a.next = null;
      }
      if (a.order && !ground.open(a.order.x,a.order.z)) Object.assign(a.order,ground.snap(a.order,a));
    }
  }

  private exit(a: Actor, actors: Actor[], ground: Ground) {
    const p = { x:0, z:0 };
    // Search the nearby perimeter first. Each assigned destination becomes
    // occupied before the next soldier is moved, even for a packed squad. A gap
    // between buildings that leads nowhere is no place to end up in.
    for (let r=1; r<=2*Math.max(X,Z); r++) {
      let best: Point | undefined, score=Infinity;
      for (let d=-r;d<=r;d++) for (let edge=0;edge<4;edge++) {
        p.x = Math.floor(a.x)+.5+(edge===0 ? -r : edge===1 ? r : d);
        p.z = Math.floor(a.z)+.5+(edge===2 ? -r : edge===3 ? r : d);
        const cost = (a.x-p.x)**2 + (a.z-p.z)**2;
        if (cost >= score || Math.abs(p.x)>X-1 || Math.abs(p.z)>Z-1 || !ground.open(p.x,p.z)) continue;
        if (this.vacant(actors,p,a.box,0,a) && !ground.pocket(p)) { best={...p}; score=cost; }
      }
      if (best) return best;
    }
    return ground.snap(a);
  }

  private shift(a: Actor, dx: number, dz: number, paths: Paths) {
    const x = clamp(a.x+dx,-X+1.1,X-1.1), z = clamp(a.z+dz,-Z+1.1,Z-1.1);
    const ground = paths.of(a.kind);
    // Nobody slips through between two corners that touch. What lies behind may
    // have no other way out, and no route ever leads back through there.
    if (a.spec.air || ground.open(x,z) && (ground.open(x,a.z) || ground.open(a.x,z) || !ground.open(a.x,a.z))) { a.x=x; a.z=z; }
    else if (ground.open(x,a.z)) a.x=x;
    else if (ground.open(a.x,z)) a.z=z;
    else { a.navigateAt=0; return false; }
    return true;
  }

  // Pick a heading that clears whatever lies ahead, judged by relative
  // velocities. The push holds the wish, and the hull turns to it later. Try
  // a shallow lane change first, keep the chosen passing side, and yield if
  // neither side has clearance. The swing off the course builds up and fades
  // away, so nobody wavers from one step to the next.
  private steer(a: Actor, nearby: Actor[], ground: Ground, time: number, dt: number) {
    const speed = Math.hypot(a.pushX,a.pushZ);
    if (speed < .0001) return;
    // Slowest of those going the same way just ahead. Falling in behind them
    // beats weaving through the column.
    let queue = Infinity;
    const fx = a.pushX/speed, fz = a.pushZ/speed, air = a.spec.air;
    if (air && !nearby.length) return;
    const target = a.detour ?? a.next;
    // Heavy hulls need room to come round, so they look further ahead.
    const travel = Math.min(1.5*speed/dt,a.box.bound*1.6+2.6,target ? Math.sqrt(dist2(a,target)) : Infinity);
    const frames = travel/speed;
    let side = 0;
    const blocked = (x: number,z: number) => {
      if (!air && (!ground.open(a.x+x*travel*.5,a.z+z*travel*.5) ||
                   !ground.open(a.x+x*travel,a.z+z*travel))) return true;
      for (const b of nearby) {
        const dx = b.x-a.x, dz = b.z-a.z;
        // The way round those at rest has been worked out already.
        if (dx*dx+dz*dz > 196 || a.detour && !b.moving && b.waitUntil <= time) continue;
        const pace = b.moving ? b.stepX*fx+b.stepZ*fz : 0, ahead = dx*fx+dz*fz;
        // Whoever goes the same way and is in front goes first. The others
        // fall in behind instead of swinging to and fro next to them. Much
        // slower ones are worth overtaking.
        const to = b.moving && b.side === a.side && b.spec.speed > a.spec.speed*.7 && (b.detour ?? b.next);
        const same = to && (to.x-b.x)*fx+(to.z-b.z)*fz > .5*Math.hypot(to.x-b.x,to.z-b.z);
        if (same || ahead > 0 && pace > Math.hypot(b.stepX,b.stepZ)*.75 && pace > speed*.2 && b.spec.speed > a.spec.speed*.7) {
          const gap = Math.hypot(dx,dz)-a.box.bound-b.box.bound;
          if (ahead > 0 && Math.abs(dx*fz-dz*fx) < a.box.width+b.box.width+.1 && gap < 1.2) {
            queue = Math.min(queue,Math.max(0,pace)*(gap < .1 ? .94 : 1)+(gap > .5 ? speed*.1 : 0));
            if (pace < speed*.5) a.queuedAt = time;
          }
          continue;
        }
        // Traffic will have moved on by then. Look less far into its future.
        const reach = b.moving ? .6 : 1;
        const vx = (x*travel - b.stepX*frames)*reach, vz = (z*travel - b.stepZ*frames)*reach;
        const dot = dx*vx+dz*vz;
        if (dot<=0) continue;
        const t = Math.min(1,dot/(vx*vx+vz*vz));
        if (!intersect(a.box,b.box,dx-vx*t,dz-vz*t,this.delta,.14)) continue;
        // Pass an obstacle on the side that is already closer, and somebody
        // who crosses the way behind their back.
        const across = b.moving ? b.stepX*fz-b.stepZ*fx : 0;
        side ||= Math.abs(across) > speed*.35 ? -Math.sign(across) : fx*dz-fz*dx < 0 ? -1 : 1;
        return true;
      }
      return false;
    };
    let wish = 0, brake = 1;
    if (blocked(fx,fz)) {
      a.freeAt = time+.6;
      const sign = Math.sign(a.dodge) || side || 1;
      brake = .16;
      search: for (const angle of [.35,.7,1.1,1.5]) {
        const c = Math.cos(angle), s = Math.sin(angle);
        for (let i=0;i<2;i++) {
          // Changing sides costs a turn, so the other one has to be wide open.
          if (i && a.dodge && (angle > 1 || time < a.holdUntil)) continue;
          const turn = i ? -sign : sign;
          if (blocked(fx*c+fz*s*turn,fz*c-fx*s*turn)) continue;
          if (Math.sign(a.dodge) !== turn) a.holdUntil = time+1.2;
          a.dodge = turn;
          wish = angle*turn;
          brake = 1;
          break search;
        }
      }
    } else if (time < a.freeAt) wish = a.veer;
    // Remember the passing side for a moment. Two obstacles in a row
    // would otherwise make the hull waver between left and right.
    else a.dodge = Math.abs(a.dodge) < .25 ? 0 : a.dodge*.93;
    const swing = (Math.abs(wish) > Math.abs(a.veer) || wish*a.veer < 0 ? 7 : 2.4)*dt;
    a.veer += clamp(wish-a.veer,-swing,swing);
    const go = Math.min(speed,Math.max(queue,speed*.3))*brake, c = Math.cos(a.veer), s = Math.sin(a.veer);
    a.pushX = (fx*c+fz*s)*go;
    a.pushZ = (fz*c-fx*s)*go;
  }

  // A unit only ever travels the way it points. The turn builds up, holds
  // its rate and settles, and the hull slows down while it comes round, so
  // the track is a curve with no sideways slide.
  private drive(a: Actor, ground: Ground, time: number, dt: number) {
    const wish = Math.hypot(a.pushX,a.pushZ);
    if (wish < 1e-6) { a.pace = a.spin = 0; return; }
    const course = Math.atan2(a.pushX,a.pushZ), error = shortTurn(course-a.yaw);
    const rate = turning(a), top = a.spec.speed*dt;
    a.spin += clamp(clamp(error*5,-rate,rate)-a.spin,-rate*6*dt,rate*6*dt);
    a.yaw += a.spin*dt;
    const grip = Math.cos(course-a.yaw);
    let pace = wish*(a.spec.air ? clamp(.3+.75*grip,.12,1) : clamp((grip+.2)/1.15,0,1));
    // Brake for a wall the nose still points at.
    if (!a.spec.air && grip < .985 &&
        !ground.open(a.x+Math.sin(a.yaw)*.8,a.z+Math.cos(a.yaw)*.8)) pace *= .4;
    a.pace = Math.min(a.pace,top*1.4);
    a.pace += clamp(pace-a.pace,-top*.25,top*.12);
    a.pushX = Math.sin(a.yaw)*a.pace;
    a.pushZ = Math.cos(a.yaw)*a.pace;
    // Feet and tracks keep working through a turn on the spot.
    a.stride += Math.max(a.pace,Math.abs(a.spin)*dt*.4);
  }

  // Idle comrades in the way take a few steps to the side.
  private nudge(a: Actor, to: Point, nearby: Actor[], paths: Paths) {
    const d = Math.sqrt(dist2(a,to)) || 1, fx = (to.x-a.x)/d, fz = (to.z-a.z)/d;
    for (const b of nearby) {
      if (b.side !== a.side || b.moving || b.order || b.target || b.menace || b.cast || b.digs.length || b.stance !== 'free' || b.guardPost) continue;
      const dx = b.x-a.x, dz = b.z-a.z, ahead = dx*fx+dz*fz, off = dx*fz-dz*fx, room = a.box.width+b.box.bound+.5;
      if (ahead < 0 || ahead > a.box.bound+b.box.bound+3 || Math.abs(off) > room-.3) continue;
      const step = (off < 0 ? -1 : 1)*(room-Math.abs(off)+.6), ground = paths.of(b.kind);
      for (const s of [step,-Math.sign(step)*(room+Math.abs(off)+.6)]) {
        const p = { x:b.x+fz*s, z:b.z-fx*s };
        if (Math.abs(p.x) > X-2 || Math.abs(p.z) > Z-2 || !b.spec.air && !ground.open(p.x,p.z)) continue;
        if (b.crest && !paths.aloft(p)) continue;
        b.order = { ...p, focus:null, rush:false };
        if (b.anchor) b.anchor = { ...p, back:0 };
        b.next = b.detour = null;
        b.navigateAt = b.waitUntil = 0;
        break;
      }
    }
  }

  // Looks for a way round the others and sets out on it.
  private plan(a: Actor, nearby: Actor[], ground: Ground, time: number) {
    const goal = a.toward ?? a.next!, foe = a.target && goal === a.target ? a.target : null;
    const trail = ground.bypass(a,goal,nearby,time,foe ? rangeOf(a,foe,a.moving)+foe.radius : 0);
    a.trail = trail ?? [];
    a.detour = a.trail.shift() ?? null;
    if (a.detour) a.detourUntil = time+1.5+2*Math.sqrt(dist2(a,a.detour))/a.spec.speed;
    return !!a.detour;
  }

  // Somebody stands across the next stretch of the way and will stay there.
  private barred(a: Actor, to: Point, nearby: Actor[], time: number) {
    const dx = to.x-a.x, dz = to.z-a.z, d = Math.hypot(dx,dz) || 1, fx = dx/d, fz = dz/d, reach = Math.min(d,9);
    return nearby.some(b => {
      if (b.moving || b.waitUntil > time || b === a.target) return false;
      const x = b.x-a.x, z = b.z-a.z, ahead = x*fx+z*fz;
      return ahead > 0 && ahead < reach && Math.abs(x*fz-z*fx) < a.box.width+extent(b.box,fz,-fx)+.05;
    });
  }

  // Whoever a shock wave has caught slides back, fast at first. Walls stop
  // them, and so do cliffs.
  slide(actors: Actor[], paths: Paths, time: number, dt: number) {
    for (const a of actors) {
      const {shove} = a;
      if (!shove || !alive(a)) continue;
      const from = slid(a as Actor & { shove: typeof shove },time-dt), step = slid(a as Actor & { shove: typeof shove },time)-from;
      if (step > 0) {
        // In small steps, or a fast one would jump over a wall.
        const n = Math.ceil(Math.hypot(shove.x,shove.z)*step/.4);
        for (let i=0;i<n;i++) this.shift(a,shove.x*step/n,shove.z*step/n,paths);
        a.navigateAt = 0;
        a.detour = a.next = null;
        a.stuck = 0;
      } else if (time-shove.at > DAZED) a.shove = null;
    }
  }

  private nearby: Actor[] = [];

  move(actors: Actor[], paths: Paths, time: number, dt: number) {
    const list = this.bodies;
    list.length = 0;
    let largest = 0;
    for (const a of actors) {
      if (a.hp <= 0 || !a.spec.speed) continue;
      orient(a);
      if (a.spec.group === 4) {
        // Fighters keep their own distance. Nothing else shares their height.
        if (!a.landed && (a.pushX || a.pushZ)) this.shift(a,a.pushX,a.pushZ,paths);
        continue;
      }
      list.push(a);
      largest = Math.max(largest,a.box.bound);
    }
    list.sort((a,b)=>a.x-b.x);
    let start = 0;
    for (const a of list) {
      if (!a.moving || anchored(a)) { a.spin = 0; a.pace *= .5; a.veer = 0; continue; }
      // Caught in a jam it stands still for a moment and lets others through.
      if (a.waitUntil > time) { a.moving = false; a.pushX = a.pushZ = a.spin = 0; a.pace *= .5; continue; }
      const ground = paths.of(a.kind), nearby = this.nearby;
      nearby.length = 0;
      while (start < list.length && list[start].x < a.x-REACH) start++;
      for (let i=start;i<list.length;i++) {
        const b = list[i];
        if (b.x-a.x>REACH) break;
        if (a===b || layerOf(a.spec)!==layerOf(b.spec) || Math.abs(b.z-a.z)>REACH) continue;
        nearby.push(b);
      }
      const next = a.detour ?? a.next;
      if (next) {
        // A pile-up can involve several rows of stationary vehicles. A local
        // flood can initially move away from the order to get around them.
        // Turning on the spot makes no headway either, so it counts for less.
        const dx = next.x-a.x, dz = next.z-a.z, progress = dx*a.stepX + dz*a.stepZ;
        const turned = Math.abs(shortTurn(Math.atan2(dx,dz)-a.yaw)) > .8;
        a.stuck = progress <= Math.hypot(dx,dz)*a.spec.speed*dt*.28 ?
          a.stuck+(turned ? dt*.1*Math.min(3,turning(a)) : time-a.queuedAt < .1 ? dt*.4 : dt) : Math.max(0,a.stuck-dt);
        if (progress > Math.hypot(dx,dz)*a.spec.speed*dt*.6) a.waits = Math.max(0,a.waits-dt*.5);
        if (a.stuck > .45 + (a.id%5)*.04) {
          a.stuck = 0;
          const {order} = a, plain = !!order && !order.focus && !order.route?.length && !a.target;
          // Being close to the top of a hill is not being there.
          const below = plain && !a.spec.air && paths.aloft(order) && !paths.aloft(a);
          // Somebody else has taken the place it was sent to. On top of a hill
          // any place will do that leaves the way up clear.
          if (plain && order.perched && paths.aloft(a) && !paths.brink(a,a.box.bound*2) || plain && !below && dist2(a,order) < (a.box.bound*2+1.6)**2 && nearby.some(b => !b.moving && dist2(b,order) < (b.box.bound+a.box.width)**2)) {
            arrive(a);
            a.moving = false;
            a.pushX = a.pushZ = a.spin = 0;
            continue;
          }
          this.nudge(a,next,nearby,paths);
          // Only traffic is in the way, and that clears up from the front.
          if (a.waits < 1 && nearby.some(b => b.moving && dist2(a,b) < (a.box.bound+b.box.bound+1)**2) && !this.barred(a,next,nearby,time)) {
            a.waits += .5;
            a.waitUntil = time+.25+(a.id%4)*.12;
            a.moving = false;
            a.pushX = a.pushZ = a.spin = 0;
            continue;
          }
          // It did not get on here, so the next way leads somewhere else.
          const d = Math.sqrt(dist2(a,next)) || 1, ahead = Math.min(1,(a.box.width+.8)/d);
          a.snags = [{ x:a.x+(next.x-a.x)*ahead, z:a.z+(next.z-a.z)*ahead, until:time+7 },...a.snags.filter(s => s.until > time)].slice(0,4);
          a.navigateAt = 0;
          if (!this.plan(a,nearby,ground,time)) {
            // Nowhere better to go. Close to the goal this is near enough.
            a.waits++;
            // The place it wanted to fire from is taken.
            if (a.post) { a.post = null; a.misses++; }
            const near = a.box.bound*2+2.4*a.waits;
            // There is no way through to the top, so it leaves the ramp free.
            if (below && a.waits >= 5) { a.crest = false; Object.assign(order,ground.snap(paths.foot(a,a),a),{ center:undefined, approach:undefined }); }
            else if (plain && !below && nearby.length && dist2(a,order) < near*near) arrive(a);
            else a.waitUntil = time+.45+(a.id%4)*.12;
            a.moving = false;
            a.pushX = a.pushZ = a.spin = 0;
            continue;
          }
        }
      }
      // It sees a parked column from afar and picks its way in good time.
      if (a.next && !a.detour && time >= a.scoutAt && paths.plans > 0) {
        a.scoutAt = time+.35+(a.id%5)*.03;
        if (this.barred(a,a.next,nearby,time)) { paths.plans--; this.plan(a,nearby,ground,time); }
      }
      this.steer(a,nearby,ground,time,dt);
      this.drive(a,ground,time,dt);
    }
    for (const a of list) if (!anchored(a) && (a.pushX || a.pushZ)) this.shift(a,a.pushX,a.pushZ,paths);
    const push = this.delta;
    for (let pass=0;pass<4;pass++) {
      let moved = false;
      list.sort((a,b)=>a.x-b.x);
      for (let i=0;i<list.length;i++) {
        const a = list[i], fixedA = anchored(a);
        for (let j=i+1;j<list.length;j++) {
          const b = list[j];
          if (b.x-a.x > a.box.bound+largest+.06) break;
          if (layerOf(a.spec) !== layerOf(b.spec)) continue;
          const fixedB = anchored(b);
          if (fixedA && fixedB) continue;
          if (!intersect(a.box,b.box,a.x-b.x,a.z-b.z,push)) continue;
          // Whoever is under way gives more ground than a unit at rest.
          const share = fixedA ? 0 : fixedB ? 1 : a.moving === b.moving ? .5 : a.moving ? .7 : .3;
          // Bias head-on traffic to opposite sides on a narrow bridge.
          const slip = !pass && a.moving && b.moving && Math.cos(a.yaw-b.yaw)<-.4 ? .55 : 0;
          const dx = push.x - slip*push.z, dz = push.z + slip*push.x;
          const blocked = share && !this.shift(a,dx*share,dz*share,paths);
          const rest = blocked ? 1 : 1-share;
          if (!fixedB && !this.shift(b,-dx*rest,-dz*rest,paths) && !fixedA)
            this.shift(a,dx*rest,dz*rest,paths);
          moved = true;
        }
        if (!fixedA && !a.spec.air) for (const base of this.buildings) {
          if (intersect(a.box,base.box,a.x-base.x,a.z-base.z,push)) {
            this.shift(a,push.x,push.z,paths);
            moved = true;
          }
        }
      }
      if (!moved) break;
    }
  }
}
