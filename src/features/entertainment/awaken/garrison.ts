import { dist2, world, type Point } from './arsenal';
import { alive, canHit, type Actor, type Battle } from './battle';

// The keepers of a flag or a camp stand in their places until one of them is
// hit. Then everybody there goes for whoever did it, out to a certain distance
// from the post, and walks back once it has been quiet for a while.
export type Grudge = Point & { foe: Actor; until: number };
const ROAM = world(11), CALM = 6;
// How far from its post a roused keeper takes on an enemy, and a calm one.
export const CHASE = world(16), WATCH = world(8);

export function provoke(b: Battle, a: Actor, foe: Actor) {
  if (a.guardPost) a.grudge = { foe, x:foe.x, z:foe.z, until:b.time+CALM };
  else if (a.side === 1 && !foe.side) b.enemy.struck = { foe, x:foe.x, z:foe.z, until:b.time+3 };
}

export function keepPosts(b: Battle) {
  const posts = new Map<string,Actor[]>();
  for (const a of b.actors) {
    if (!a.guardPost || !alive(a)) continue;
    const key = a.guardPost.x+','+a.guardPost.z, crew = posts.get(key);
    if (crew) crew.push(a); else posts.set(key,[a]);
  }
  for (const crew of posts.values()) {
    const post = crew[0].guardPost!;
    let grudge: Grudge | null = null;
    for (const {grudge:g} of crew) {
      if (!g || g.until < b.time || dist2(g,post) > CHASE**2) continue;
      if (!grudge || dist2(g,post) < dist2(grudge,post)) grudge = g;
    }
    for (const a of crew) if (a.spec.speed && a.stance !== 'silent') {
      a.station ??= { x:a.x, z:a.z, aim:a.aim };
      // Lured too far away, a keeper runs for home before it fights again.
      if (a.order?.rush) {
        if (dist2(a,a.station) > 10**2) continue;
        a.order = null;
      } else if (dist2(a,post) > ROAM**2) { home(b,a,true); continue; }
      if (grudge) chase(b,a,post,grudge);
      else settle(b,a);
    }
  }
}

function home(b: Battle, a: Actor, rush: boolean) {
  a.stance = 'free';
  a.quest = a.post = null;
  a.roused = false;
  a.order = { ...b.paths.of(a.kind).snap(a.station!,a), focus:null, rush };
  a.navigateAt = 0;
}

function chase(b: Battle, a: Actor, post: Point, {foe,x,z}: Grudge) {
  if (!a.roused) {
    a.roused = true;
    a.stance = 'free';
    a.order = null;
    a.scanAt = 0;
  }
  if (a.target || a.quest) return;
  let goal: Point = { x, z };
  if (!canHit(a,foe)) {
    // Nothing it could do about it. Get behind the others.
    const d = Math.sqrt(dist2(post,foe)) || 1;
    goal = { x:post.x+(post.x-x)/d*12, z:post.z+(post.z-z)/d*12 };
    if (dist2(a,goal) < 5**2) return;
  }
  a.quest = { ...b.paths.of(a.kind).snap(goal,a), until:b.time+2 };
}

function settle(b: Battle, a: Actor) {
  const {station} = a;
  a.roused = false;
  if (!station || a.stance === 'hold') return;
  if (a.target) return;
  if (dist2(a,station) > 1.4**2 && !(a.order && b.time-a.movedAt > 2)) {
    if (!a.order) home(b,a,false);
    return;
  }
  // Somebody stands in the old place. The next best one will do.
  if (a.order) { station.x = a.x; station.z = a.z; }
  a.order = a.quest = null;
  a.stance = 'hold';
}
