import { SPECS, X, Z, clamp, dist2, isShip, shortTurn, type Profile, type Kind, type Unit, type Point } from './arsenal';
import type { Actor } from './battle';
import { woodsman, type Ground, type Paths } from './navigation';

// Half-width and half-length of the solid body in model space. Exclude
// muzzle overhangs, antennae and the swept disc of a rotor.
const dimensions: Record<Unit, [number,number]> = {
  lynx:[.47,.46], scorpion:[.53,.61], owl:[.57,.59],
  ares:[.52,.48], tyr:[.6,.62], vulcan:[.57,.59],
  coyote:[.64,.84], armadillo:[.95,1.25], jaguar:[1.3,1.84],
  heimdall:[.71,.87], mars:[.99,1.24], zeus:[1.29,1.73],
  porcupine:[.76,1.17], mammoth:[1.17,1.7], salamander:[1.16,1.95],
  artemis:[.78,1.18], apollo:[1.14,1.52], atlas:[1.45,1.17],
  dragonfly:[1.43,1.92], hawk:[2.01,1.72], leviathan:[2.32,2.31],
  horus:[1.42,1.5], valkyrie:[2.08,1.78], seraphim:[2.95,2.22],
  piranha:[.62,1.75], octopus:[1.05,2.7], orca:[.86,3.3],
  triton:[.75,1.95], njord:[1,3.1], neptune:[1.47,4.5],
};

export function footprint(kind: Kind, radius: number) {
  const [width,length] = dimensions[kind as Unit] ?? [radius,radius];
  return { width, length, bound:Math.hypot(width,length), cos:1, sin:0 };
}
export type Footprint = ReturnType<typeof footprint>;

// Top turning speed in radians per second. Men pivot on the spot, light
// wheels are nimble and a loaded gun carriage takes its time.
const TURNING = [5,2.7,2.3,3,0,0,1.5];
const nimble: Partial<Record<Kind, number>> = {
  coyote:3.7, heimdall:3, zeus:2.3, mammoth:2, apollo:2, atlas:2.7, leviathan:1.7, seraphim:2,
  piranha:2.4, triton:2, njord:1.2, orca:1.2, neptune:.85,
};
// Faster engines come with sharper steering, so research never widens a turn.
const turning = (a: Actor) => (nimble[a.kind] ?? TURNING[a.spec.group])*
  clamp(a.spec.speed/SPECS[a.kind].speed,1,1.6);

export const layerOf = (s: Profile) => s.air ? s.group : 0;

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
    // Ships gather on the water next to the troops on the shore, and an
    // amphibious tank may stop on either side of the waterline.
    const crews = layer ? [members] : [members.filter(u => !isShip(u.kind) && u.kind !== 'armadillo'),
      members.filter(u => u.kind === 'armadillo'),members.filter(u => isShip(u.kind))];
    if (!layer && !paths.sails(goal) && !paths.wades(goal)) crews.splice(0,2,[...crews[0],...crews[1]]);
    const groups = !layer && paths.covert(goal) ?
      crews.flatMap(crew => [crew.filter(u => woodsman(u.kind)),crew.filter(u => !woodsman(u.kind))]) : crews;
    for (const group of groups) {
      if (!group.length) continue;
      const ground = paths.of((group.find(u => !woodsman(u.kind)) ?? group[0]).kind);
      const radius = Math.max(...group.map(u => u.box.bound));
      const stride = 2*radius+.2;
      const pivot = layer ? goal : ground.snap(goal,group[0]);
      for (let i=0; group.length && i<1500; i++) {
        const theta = i*2.39996323, d = .61*stride*Math.sqrt(i);
        const x = pivot.x + d*Math.sin(theta), z = pivot.z + d*Math.cos(theta);
        if (Math.abs(x)>X-radius || Math.abs(z)>Z-radius || (!layer && (!ground.open(x,z) || !ground.linked({x,z},pivot)))) continue;
        const p = layer ? {x,z} : {x:Math.floor(x)+.5,z:Math.floor(z)+.5};
        if (structures.some(u => Math.abs(u.x-p.x)<u.radius+radius && Math.abs(u.z-p.z)<u.radius+radius)) continue;
        if (assigned.some(q => dist2(p,q)<stride*stride) ||
            occupied.some(a => dist2(p,a)<(radius+a.box.bound)**2)) continue;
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
    const [w,d] = dimensions[a.kind as Unit];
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
const anchored = (a: Actor) => a.stance !== 'free' || a.landed || !!a.cast ||
  (!a.spec.mobile && !a.moving && (a.locked > 0 || a.kick > 0));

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
      a.navigateAt = 0;
      a.detour = a.next = null;
      const ground = paths.of(a.kind);
      if (!ground.open(a.x,a.z) || this.buildings.some(b =>
        intersect(a.box,b.box,a.x-b.x,a.z-b.z,this.delta,0))) {
        const p = this.exit(a,actors,ground);
        a.oldX = a.x = p.x;
        a.oldZ = a.z = p.z;
        a.pushX = a.pushZ = a.stepX = a.stepZ = a.pace = a.spin = a.locked = 0;
      }
      if (a.order && !ground.open(a.order.x,a.order.z)) Object.assign(a.order,ground.snap(a.order,a));
    }
  }

  private exit(a: Actor, actors: Actor[], ground: Ground) {
    const p = { x:0, z:0 };
    // Search the nearby perimeter first. Each assigned destination becomes
    // occupied before the next soldier is moved, even for a packed squad.
    for (let r=1; r<=2*Math.max(X,Z); r++) {
      let best: Point | undefined, score=Infinity;
      for (let d=-r;d<=r;d++) for (let edge=0;edge<4;edge++) {
        p.x = Math.floor(a.x)+.5+(edge===0 ? -r : edge===1 ? r : d);
        p.z = Math.floor(a.z)+.5+(edge===2 ? -r : edge===3 ? r : d);
        const cost = (a.x-p.x)**2 + (a.z-p.z)**2;
        if (cost >= score || Math.abs(p.x)>X-1 || Math.abs(p.z)>Z-1 || !ground.open(p.x,p.z)) continue;
        if (this.vacant(actors,p,a.box,0,a)) { best={...p}; score=cost; }
      }
      if (best) return best;
    }
    return ground.snap(a);
  }

  private shift(a: Actor, dx: number, dz: number, paths: Paths) {
    const x = clamp(a.x+dx,-X+1.1,X-1.1), z = clamp(a.z+dz,-Z+1.1,Z-1.1);
    const ground = paths.of(a.kind);
    if (a.spec.air || ground.open(x,z)) { a.x=x; a.z=z; }
    else if (ground.open(x,a.z)) a.x=x;
    else if (ground.open(a.x,z)) a.z=z;
    else { a.navigateAt=0; return false; }
    return true;
  }

  // Pick a heading that clears whatever lies ahead, judged by relative
  // velocities. The push holds the wish, and the hull turns to it later. Try
  // a shallow lane change first, keep the chosen passing side, and yield if
  // neither side has clearance.
  private steer(a: Actor, nearby: Actor[], ground: Ground, dt: number) {
    const speed = Math.hypot(a.pushX,a.pushZ);
    if (speed < .0001) return;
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
        // Traffic will have moved on by then. Look less far into its future.
        const reach = b.moving ? .6 : 1;
        const vx = (x*travel - b.stepX*frames)*reach, vz = (z*travel - b.stepZ*frames)*reach;
        const dot = dx*vx+dz*vz;
        if (dot<=0) continue;
        const t = Math.min(1,dot/(vx*vx+vz*vz));
        if (!intersect(a.box,b.box,dx-vx*t,dz-vz*t,this.delta,.14)) continue;
        // Pass an obstacle on the side that is already closer.
        side ||= fx*dz-fz*dx < 0 ? -1 : 1;
        return true;
      }
      return false;
    };
    if (!blocked(fx,fz)) {
      // Remember the passing side for a moment. Two obstacles in a row
      // would otherwise make the hull waver between left and right.
      a.dodge = Math.abs(a.dodge) < .25 ? 0 : a.dodge*.93;
      return;
    }
    const sign = Math.sign(a.dodge) || side || 1;
    for (const angle of [.35,.7,1.1,1.5]) {
      const c = Math.cos(angle), s = Math.sin(angle);
      for (let i=0;i<2;i++) {
        const turn = i ? -sign : sign;
        const x = fx*c+fz*s*turn, z = fz*c-fx*s*turn;
        if (blocked(x,z)) continue;
        a.dodge = turn;
        a.pushX = x*speed;
        a.pushZ = z*speed;
        return;
      }
    }
    if (a.spec.group !== 4) {
      a.pushX *= .16;
      a.pushZ *= .16;
    }
  }

  // A unit only ever travels the way it points. The turn builds up, holds
  // its rate and settles, and the hull slows down while it comes round, so
  // the track is a curve with no sideways slide.
  private drive(a: Actor, ground: Ground, time: number, dt: number) {
    const wish = Math.hypot(a.pushX,a.pushZ);
    if (wish < 1e-6) { a.pace = a.spin = 0; return; }
    // Backing away from an enemy, the hull keeps its nose towards it.
    const gear = a.backing ? -1 : 1;
    const course = Math.atan2(a.pushX*gear,a.pushZ*gear), error = shortTurn(course-a.yaw);
    if (a.spec.group === 4) {
      // Pilots steer in sortie. Here they only bank away from other jets,
      // and a landing keeps its exact line.
      if (a.returning || Math.abs(error) < .001) return;
      a.yaw += clamp(error,-4.6*dt,4.6*dt);
      a.aim = a.yaw;
      a.pushX = Math.sin(a.yaw)*wish;
      a.pushZ = Math.cos(a.yaw)*wish;
      return;
    }
    if (a.kind === 'vulcan' && a.boost > time+1e-6) {
      // A leap goes straight for its victim.
      a.yaw += error;
      a.spin = 0;
      a.pace = wish;
    } else {
      const rate = turning(a), top = a.spec.speed*dt;
      a.spin += clamp(clamp(error*5,-rate,rate)-a.spin,-rate*6*dt,rate*6*dt);
      a.yaw += a.spin*dt;
      const grip = Math.cos(course-a.yaw);
      let pace = wish*(a.spec.air ? clamp(.3+.75*grip,.12,1) : clamp((grip+.2)/1.15,0,1));
      // Brake for a wall the nose still points at.
      if (!a.spec.air && grip < .985 &&
          !ground.open(a.x+Math.sin(a.yaw)*.8*gear,a.z+Math.cos(a.yaw)*.8*gear)) pace *= .4;
      a.pace = Math.min(a.pace,top*1.3);
      a.pace += clamp(pace-a.pace,-top*.25,top*.12);
    }
    a.pushX = Math.sin(a.yaw)*a.pace*gear;
    a.pushZ = Math.cos(a.yaw)*a.pace*gear;
    // Feet and tracks keep working through a turn on the spot.
    a.stride += gear*Math.max(a.pace,Math.abs(a.spin)*dt*.4);
  }

  private nearby: Actor[] = [];

  move(actors: Actor[], paths: Paths, time: number, dt: number) {
    const list = this.bodies;
    list.length = 0;
    let largest = 0;
    for (const a of actors) {
      if (a.hp <= 0 || !a.spec.speed) continue;
      orient(a);
      list.push(a);
      largest = Math.max(largest,a.box.bound);
    }
    list.sort((a,b)=>a.x-b.x);
    let start = 0;
    for (const a of list) {
      if (!a.moving || anchored(a)) { a.spin = 0; a.pace *= .5; continue; }
      const ground = paths.of(a.kind), nearby = this.nearby;
      nearby.length = 0;
      while (start < list.length && list[start].x < a.x-14) start++;
      for (let i=start;i<list.length;i++) {
        const b = list[i];
        if (b.x-a.x>14) break;
        if (a===b || layerOf(a.spec)!==layerOf(b.spec) || Math.abs(b.z-a.z)>14) continue;
        nearby.push(b);
      }
      const next = a.detour ?? a.next;
      if (next && a.spec.group !== 4) {
        // A pile-up can involve several rows of stationary vehicles. A local
        // flood can initially move away from the order to get around them.
        // Turning on the spot makes no headway either, so it counts for less.
        const dx = next.x-a.x, dz = next.z-a.z, progress = dx*a.stepX + dz*a.stepZ;
        const turned = Math.abs(shortTurn(Math.atan2(dx,dz)-a.yaw)) > .8;
        a.stuck = progress <= Math.hypot(dx,dz)*a.spec.speed*dt*.28 ?
          a.stuck+(turned ? dt*.3 : dt) : Math.max(0,a.stuck-dt);
        if (a.stuck > .45 + (a.id%5)*.04) {
          const goal = (a.order?.rush ? a.order : a.target) ?? a.order?.approach ?? a.order ?? next;
          a.detour = ground.detour(a,goal,nearby);
          a.detourUntil = time + Math.min(5,10/a.spec.speed);
          a.navigateAt = 0;
          a.stuck = 0;
        }
      }
      this.steer(a,nearby,ground,dt);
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
