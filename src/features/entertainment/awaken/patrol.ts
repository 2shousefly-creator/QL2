import { X, Z, clamp, dist2, isShip, world, type Point } from './arsenal';
import { sallied, waiting } from './aviation';
import { STEP, alive, type Actor, type Battle } from './battle';
import { formation } from './contacts';
import type { Ground } from './navigation';

// Rounds the player lays out. One place is a post to guard, two are walked to
// and fro, three or four one after the other and back to the first, in the
// order they were touched. Whoever is on a round takes on what he can hit, goes
// no further than LEASH from the way he walks, and then carries on with it,
// until the player has something else for him.
export type Tour = {
  id: number;
  // Those sent off together keep the same pace, on land, at sea and in the air.
  band: number;
  stops: Point[];
  // The way from each place to the next one, round whatever is between them,
  // and the way to the first of them until somebody gets there.
  legs: Point[][]; lead: Point[] | null;
  // The place they are making for, or where they gather after a fight.
  at: number; back: Point | null;
  // Since when somebody stands there waiting for the others, or 0.
  first: number; fought: boolean;
  begun: number;
  // Over the ground as the crow flies, and fighters, who fly each on their own.
  air: boolean; jets: boolean;
};
export type Duty = Point & {
  tour: number;
  // Who he is busy with, since when, and who turned out to be out of reach.
  foe: Actor | null; since: number; shun: Actor | null; shunned: number;
  // Until when he looks out for a foe he has just lost, or stays with those
  // next to him who fight.
  wait: number; halt: number;
  // For a fighter: the place it is making for, and whether it has been told.
  at: number; sent: boolean;
  // How often he has gone back to his place, and how far he may go for a foe.
  tries: number; spot: Point;
};

export const LEASH = world(3), PLACES = 4;
const CALL = world(8), LOST = 2, PATIENCE = 5, FUTILE = 12, NEAR = 2.4;

// Drivers with an errand of the mission have no time for it, and a truck with
// ballistic missiles has nothing to defend itself with.
export const mayPatrol = (a: Actor) => !a.side && a.spec.speed > 0 && !a.spec.launcher && !a.errand && !a.aboard && !a.rope && alive(a);

// Nobody breaks off his round for what cannot do anything to him.
export const harmless = (b: Actor) => b.spec.size > 0 && (!b.spec.gun || b.kind === 'super' || b.build > 0 || b.dark);

export const tourOf = (b: Battle, a: Actor) => a.duty ? b.tours.find(t => t.id === a.duty!.tour) : undefined;
export const guards = (t: Pick<Tour,'stops'>) => t.stops.length === 1;
// Standing still for a moment in the middle of the round.
export const pauses = (a: Actor, time: number) => !!a.duty && Math.max(a.duty.wait,a.duty.halt) > time;

function closest(ways: readonly (readonly Point[])[], p: Point): Point {
  let best = Infinity, x = p.x, z = p.z;
  for (const way of ways) for (let i=0;i<way.length;i++) {
    const a = way[i], c = way[Math.min(i+1,way.length-1)], dx = c.x-a.x, dz = c.z-a.z;
    const u = clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz || 1),0,1), px = a.x+dx*u, pz = a.z+dz*u, d = (p.x-px)**2+(p.z-pz)**2;
    if (d < best) { best = d; x = px; z = pz; }
  }
  return { x, z };
}
// The nearest point of the round. A guard measures from his own place.
function anchorOf(t: Tour, a: Actor, p: Point) {
  const ways = t.lead ? [...t.legs,t.lead] : t.legs;
  return guards(t) ? closest([...ways,[t.jets ? t.stops[0] : a.duty!]],p) : closest(ways,p);
}
export function astray(b: Battle, a: Actor, p: Point) {
  const t = tourOf(b,a);
  return t ? Math.sqrt(dist2(anchorOf(t,a,p),p)) : 0;
}
// How close to a foe he may go: up to him, or to the edge of the round.
export function confine(b: Battle, a: Actor, foe: Point): Point {
  const t = tourOf(b,a);
  if (!t) return foe;
  const from = anchorOf(t,a,foe), d = Math.sqrt(dist2(from,foe));
  if (d <= LEASH) return foe;
  const {spot} = a.duty!, k = LEASH*.97/d;
  spot.x = from.x+(foe.x-from.x)*k;
  spot.z = from.z+(foe.z-from.z)*k;
  return spot;
}

const following = (t: Tour, at: number) => (at+1)%t.stops.length;

// Sends off everybody who is able to go. The first place is where they start.
export function patrol(b: Battle, units: readonly Actor[], touched: readonly Point[]) {
  const all = units.filter(mayPatrol), points = touched.slice(0,PLACES);
  if (!all.length || !points.length) return false;
  // Whatever they were doing before is over.
  b.command(all,points[0]);
  const band = ++b.serial, jets = all.filter(a => a.spec.group === 4), ships = all.filter(a => isShip(a.kind));
  for (const crew of [all.filter(a => !jets.includes(a) && !ships.includes(a)),ships,jets]) {
    if (!crew.length) continue;
    const walkers = crew.filter(a => !a.spec.air), ground = walkers.length ? b.paths.of(slowFooted(b,walkers).kind) : null;
    const from = walkers[0] ?? crew[0], stops: Point[] = [];
    for (const p of points) {
      const q = ground ? ground.snap(p,from) : { x:clamp(p.x,3-X,X-3), z:clamp(p.z,3-Z,Z-3) };
      if (!stops.some((o,i) => i === stops.length-1 && dist2(o,q) < world(.8)**2)) stops.push(q);
    }
    if (stops.length > 1 && dist2(stops[0],stops[stops.length-1]) < world(.8)**2) stops.pop();
    const t: Tour = { id:++b.serial, band, stops, legs:[], lead:null, at:0, back:null, first:0, fought:false, begun:b.time, air:!ground, jets:crew === jets };
    const n = stops.length, legs = n > 2 ? n : n-1;
    for (let i=0;i<legs;i++) t.legs.push(wayTo(ground,stops[i],stops[(i+1)%n]));
    t.lead = wayTo(ground,{ x:from.x, z:from.z },stops[0]);
    b.tours.push(t);
    for (const a of crew) {
      a.crest = false;
      a.duty = { tour:t.id, x:a.x, z:a.z, foe:null, since:0, shun:null, shunned:0, wait:0, halt:0, at:0, sent:!!a.order, tries:0, spot:{ x:a.x, z:a.z } };
    }
    if (!t.jets) send(b,t,crew,stops[0]);
  }
  return true;
}

// Whoever can go to the fewest places decides on the way.
function slowFooted(b: Battle, walkers: readonly Actor[]) {
  const room = (a: Actor) => { const g = b.paths.of(a.kind); return g === b.paths.of('abrams') ? 0 : g === b.paths.of('jltv') ? 1 : 2; };
  return walkers.reduce((a,c) => room(c) < room(a) ? c : a);
}
const wayTo = (ground: Ground | null, from: Point, to: Point) => ground ? [...ground.path(from,to),{ x:to.x, z:to.z }] : [{ x:from.x, z:from.z },{ x:to.x, z:to.z }];

// Everybody to his place around a point, taking on whoever is in the way.
function send(b: Battle, t: Tour, crew: Actor[], goal: Point, only?: (a: Actor) => boolean) {
  const places = formation(crew,goal,b.paths,b.actors);
  b.drops?.around(places);
  b.supplies.around(places);
  t.first = 0;
  // All of them take the same way round whatever is in between: the men with the
  // tanks that do not get through the trees, and the helicopters with both.
  const way = t.back || t.air ? null : t.lead ?? t.legs[t.stops.length > 2 ? (t.at || t.stops.length)-1 : 0];
  for (const a of crew) {
    const d = a.duty!, p = places.get(a)!;
    d.x = p.x; d.z = p.z;
    d.tries = 0;
    if (only && !only(a)) continue;
    head(b,a,p);
    Object.assign(a.order!,{ center:{ x:goal.x, z:goal.z }, squad:crew.length > 1 || undefined });
    if (way && way.length > 2) {
      const line = dist2(way[0],goal) < dist2(way[way.length-1],goal) ? [...way].reverse() : way;
      let k = 0, near = Infinity;
      for (let i=1;i<line.length;i++) { const d = dist2(closest([[line[i-1],line[i]]],a),a); if (d < near) { near = d; k = i; } }
      // Next to each other, as they will stand in the end, where there is room.
      const ground = a.spec.air ? null : b.paths.of(a.kind);
      const corners = line.slice(k,-1).map(q => {
        const beside = { x:clamp(q.x+(p.x-goal.x)*.75,3-X,X-3), z:clamp(q.z+(p.z-goal.z)*.75,3-Z,Z-3) };
        return !ground || ground.straight(q,beside) ? beside : { x:q.x, z:q.z };
      });
      if (corners.length) Object.assign(a.order!,corners[0],{ route:[...corners.slice(1),{ x:p.x, z:p.z }] });
    }
  }
}
function head(b: Battle, a: Actor, p: Point) {
  a.order = { x:p.x, z:p.z, focus:null, rush:false };
  a.next = a.detour = a.anchor = a.quest = a.post = null;
  a.navigateAt = 0;
}

// Ten times a second is more than enough for all of this.
export function keepRounds(b: Battle) {
  if (!b.tours.length) return;
  const crews = new Map<number,Actor[]>(), pace = new Map<number,number>();
  for (const a of b.actors) if (a.duty && alive(a)) {
    const crew = crews.get(a.duty.tour);
    if (crew) crew.push(a); else crews.set(a.duty.tour,[a]);
  }
  if (b.tours.some(t => !crews.has(t.id))) b.tours = b.tours.filter(t => crews.has(t.id));
  // With the slowest of them gone the others get along faster.
  for (const t of b.tours) if (!t.jets) for (const a of crews.get(t.id)!) pace.set(t.band,Math.min(pace.get(t.band) ?? Infinity,a.spec.speed));
  for (const t of b.tours) {
    const crew = crews.get(t.id)!;
    if (t.jets) for (const a of crew) sweep(b,t,a);
    else march(b,t,crew,pace.get(t.band)!);
  }
}

function march(b: Battle, t: Tour, crew: Actor[], pace: number) {
  const {time} = b, busy: Actor[] = [];
  for (const a of crew) {
    const d = a.duty!, foe = a.target && !harmless(a.target) ? a.target : null;
    if (d.shun && (time > d.shunned || !alive(d.shun))) d.shun = null;
    if (foe) {
      if (d.foe !== foe) { d.foe = foe; d.since = time; }
      d.wait = 0;
      // In plain sight, but no way to get a shot at him.
      if (time-Math.max(d.since,a.lastFire) > FUTILE+a.spec.cycle*1.5) { d.shun = foe; d.shunned = time+15; d.foe = a.target = null; }
    } else if (d.foe) {
      if (alive(d.foe)) d.wait = time+LOST;
      d.foe = null;
    }
    if (foe || d.wait > time) busy.push(a);
    if (a.kind === 'ac130') a.patrol = a.order && !pauses(a,time) && !foe ? null : a.patrol ?? anchorOf(t,a,a);
  }
  for (const a of crew) {
    if (a.order) a.order.pace = busy.length || t.back ? undefined : pace;
    if (busy.length && !busy.includes(a) && busy.some(u => dist2(u,a) < CALL**2)) a.duty!.halt = time+6*STEP+.1;
  }
  if (busy.length) { t.fought = true; t.first = 0; return; }
  const n = crew.length, mid = { x:crew.reduce((s,a) => s+a.x,0)/n, z:crew.reduce((s,a) => s+a.z,0)/n };
  const size = .61*(2*Math.max(...crew.map(a => a.box.bound))+.2)*Math.sqrt(n), wide = Math.sqrt(Math.max(...crew.map(a => dist2(a,mid))));
  const away = (a: Actor) => dist2(a,a.duty!) > (a.kind === 'ac130' ? world(4) : 1.7)**2;
  if (t.fought) {
    // The fight is over. Those who guard go back to their places, the others
    // gather where they are closest to their way before they go on together.
    t.fought = false;
    if (guards(t)) for (const a of crew) { a.duty!.tries = 0; if (away(a)) head(b,a,a.duty!); }
    else {
      const p = anchorOf(t,crew[0],mid);
      t.back = dist2(p,mid) > world(1)**2 || wide > size*1.7+2 ? p : null;
      send(b,t,crew,t.back ?? t.stops[t.at]);
    }
    return;
  }
  const goal = t.back ?? t.stops[t.at], there = (a: Actor) => !a.order || dist2(a,a.duty!) < NEAR**2 || dist2(a,goal) < (size+1)**2;
  if (!t.first && crew.some(there)) { t.first = time; if (!t.back && t.lead && guards(t)) t.lead = null; }
  if (guards(t)) {
    for (const a of crew) if (!a.order && !a.target && away(a)) {
      const d = a.duty!;
      // Somebody else stands there by now. Close by will do.
      if (d.tries++ > 3 && dist2(a,d) < world(1.5)**2) { d.x = a.x; d.z = a.z; d.tries = 0; } else head(b,a,d);
    }
    return;
  }
  const here = crew.every(there) || Math.sqrt(dist2(mid,goal)) < NEAR+.4 && wide < size*2+3;
  if (!here && !(t.first && time-t.first > PATIENCE)) return;
  if (t.back) t.back = null;
  else {
    t.at = following(t,t.at);
    t.lead = null;
  }
  send(b,t,crew,t.stops[t.at]);
}

// Each fighter on its own. Out of energy it goes home, and once it is ready
// again it takes off for the place it was making for.
function sweep(b: Battle, t: Tour, a: Actor) {
  const d = a.duty!;
  d.at %= t.stops.length;
  if (waiting(a)) d.sent = false;
  else if (!sallied(a)) { if (a.returning) d.sent = false; return; }
  if (a.order) { d.sent = true; return; }
  if (a.target) return;
  if (d.sent) {
    t.lead = null;
    if (guards(t)) { if (!a.patrol || dist2(a.patrol,t.stops[0]) > 1) a.patrol = { ...t.stops[0] }; return; }
    d.at = following(t,d.at);
  }
  a.order = { ...t.stops[d.at], focus:null, rush:false };
  d.sent = true;
}
