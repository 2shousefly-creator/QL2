import { X, Z, clamp, dist2, isShip, type Point } from './arsenal';
import { canCommand } from './aviation';
import { alive, canHit, type Actor, type Battle } from './battle';
import { rangeOf } from './combat';
import { middle, type Enemy } from './enemy';
import { force } from './intel';

// The commander of an army without a base. Its columns come in over the edge of
// the map, see tide.ts and onslaught.ts. From then on he leads them like
// anybody else would: whoever has nothing to do goes where he is needed the
// most, and that depends on what the player is there for. Prisoners and convoys
// are cut off and not chased, whoever is attacked gets help, and a column that
// is too weak by itself waits for the next one or falls back to it. What he
// prefers is his habit, see brains.ts.

// Troops that stand together and can go the same way.
type Band = { units: Actor[]; at: Point; own: number; lead: Actor };
const TOGETHER = 15;

// How far each building of the player stands from open water. Worked out
// once per turn for the whole fleet.
const shores = new WeakMap<Battle, { tick: number; list: { u: Actor; at: Point; gap: number }[] }>();
function shore(b: Battle, a: Actor) {
  let now = shores.get(b);
  if (now?.tick !== b.tick) {
    now = { tick:b.tick, list:b.actors.filter(u => !u.side && !u.spec.speed && alive(u)).map(u => {
      const at = b.paths.of(a.kind).snap(u);
      return { u, at, gap:Math.sqrt(dist2(at,u))-u.radius };
    }) };
    shores.set(b,now);
  }
  return now.list;
}

export class Raiders {
  private readonly b: Battle;
  // Who waits for the others, since when, and until when somebody who has
  // fallen back stays away.
  private readonly waits = new WeakMap<Actor, number>();
  private readonly shy = new WeakMap<Actor, number>();
  constructor(private e: Enemy) { this.b = e.b; }

  // Everybody of them, in groups.
  private bands(): Band[] {
    const {b,e} = this, left = b.actors.filter(a => a.side === 1 && a.spec.speed && !a.guardPost && !a.errand && !a.digs.length && !a.cast && a.spec.group !== 4 && alive(a) && canCommand(a) && !e.drill.resting(a)), bands: Band[] = [];
    while (left.length) {
      const units = [left.pop()!], [lead] = units, ship = isShip(lead.kind);
      for (let i = 0; i < units.length; i++) for (let k = left.length-1; k >= 0; k--) {
        const u = left[k];
        if (u.spec.air === lead.spec.air && isShip(u.kind) === ship && dist2(u,units[i]) < TOGETHER**2) { units.push(u); left[k] = left[left.length-1]; left.pop(); }
      }
      bands.push({ units, at:middle(units), own:force(units), lead });
    }
    return bands;
  }

  // Makes them wait somewhere, for a column that comes in on the other side.
  pause(units: readonly Actor[], seconds: number) { for (const a of units) this.shy.set(a,this.b.time+seconds); }

  // One look at all of them. Nobody can give more than a few orders at a time.
  lead() {
    const {b,e} = this, {intel,hands,brain:{habits},wits} = e, bands = this.bands(), {time} = b;
    let room = 2+Math.round(wits.part*3);
    const wise = b.tempo.surge > 0, patience = (habits.has('fist') ? 46 : habits.has('swarm') ? 10 : 24)*b.tempo.drag**.5;
    for (const g of bands.sort((p,q) => q.own-p.own)) {
      if (room <= 0) return;
      const {units,at,own} = g, busy = units.filter(a => a.target).length;
      // Losing. They fall back to whoever is near enough and come again together.
      if (wise && busy && units.length > 1 && time > (this.shy.get(g.lead) ?? 0) && intel.threat(at,32,5) > own*1.9+60) {
        const near = this.haven(g,bands);
        if (near) {
          hands.order(units,near,null,true);
          for (const a of units) this.shy.set(a,time+14);
          room--;
          continue;
        }
      }
      if (busy > units.length*.5) continue;
      const idle = units.filter(a => !a.order && !a.target && time > (this.shy.get(a) ?? 0)), moving = units.filter(a => a.order && !a.target && !a.order.rush && !a.order.focus);
      if (!idle.length && !moving.length) continue;
      const head = idle[0] ?? moving[0], goal = this.aim(head,g);
      if (!goal) continue;
      // On their way to more than they can take on. They close up with those
      // behind them first, out of sight, unless nobody comes.
      if (wise && !g.lead.spec.air) {
        const far = dist2(at,goal), danger = intel.threat(goal,34,30);
        if (far < 88**2 && far > 52**2 && danger > own*.9) {
          const since = this.waits.get(head) ?? time, friends = bands.reduce((n,o) => n+(o !== g && dist2(o.at,at) < 40**2 ? o.own : 0),0);
          for (const a of units) if (!this.waits.has(a)) this.waits.set(a,since);
          if (time-since < patience && own+friends < danger*1.15) {
            const on = moving.filter(a => dist2(a.order!.center ?? a.order!,at) > 12**2);
            if (on.length) { hands.order(on,at); room--; }
            continue;
          }
        } else if (far > 105**2) for (const a of units) this.waits.delete(a);
      }
      const late = idle.filter(a => dist2(a,goal) > 8**2);
      if (late.length) {
        // They arrive together.
        const pace = Math.min(...late.map(a => a.spec.speed));
        hands.order(late,goal,null,false,wise ? units => { for (const a of units) if (a.order) a.order.pace = pace; } : undefined);
        room--;
      }
      // Where they are going nobody is needed any more.
      else if (moving.length && g.lead.order && dist2(g.lead.order.center ?? g.lead.order,goal) > 34**2 && dist2(at,goal) < dist2(at,g.lead.order.center ?? g.lead.order)*.7 && time > (this.turned.get(g.lead) ?? 0)) {
        for (const a of moving) this.turned.set(a,time+12);
        hands.order(moving,goal);
        room--;
      }
    }
  }
  private readonly turned = new WeakMap<Actor, number>();

  // Friends near enough to fall back to who are not in trouble themselves, or a
  // post that still stands.
  private haven(g: Band, bands: readonly Band[]): Point | null {
    const {b,e} = this, {intel} = e, list: Point[] = [
      ...bands.filter(o => o !== g && o.own > g.own*.5).map(o => o.at),
      ...b.camps.filter(c => c.garrison.some(alive)), ...b.relays.filter(r => r.owner === 1 && r.guards.some(alive)),
    ];
    return list.filter(p => dist2(p,g.at) > 22**2 && dist2(p,g.at) < 95**2 && !intel.threat(p,30,6) && e.reaches(g.lead,p)).sort((p,q) => dist2(p,g.at)-dist2(q,g.at))[0] ?? null;
  }

  // A place ahead of somebody on the road where this one is before them.
  private cut(a: Actor, prey: Actor, to: Point): Point {
    const {b} = this, way = b.task?.trails.find(t => !t.due && !t.foe && t.points.some(p => dist2(p,to) < 20**2) && t.points.some((p,i) => i && near(prey,t.points[i-1],p) < 9**2))?.points ?? [prey,to];
    let at: Point = prey, far = 0, on = way.length < 3;
    for (let i = 1; i < way.length; i++) {
      // Only what still lies ahead of them.
      if (!on) { if (near(prey,way[i-1],way[i]) < 9**2) on = true; else continue; }
      const q = way[i], d = Math.sqrt(dist2(at,q));
      for (let s = 6; s < d; s += 6) {
        const p = { x:at.x+(q.x-at.x)*s/d, z:at.z+(q.z-at.z)*s/d };
        if (Math.sqrt(dist2(a,p))/a.spec.speed < (far+s)/prey.spec.speed*.95) return p;
      }
      far += d;
      at = q;
    }
    return dist2(a,prey) < dist2(a,to) ? prey : to;
  }

  // Where somebody who means to stop the player's people lies in wait: on their
  // road, where it is narrow or where trees are close to it, or else a good
  // part of the way along.
  private block(a: Actor): Point | null {
    const {b,e} = this, home = b.field.homes[0], {goal} = b, spots: [p: Point, worth: number][] = [];
    const ways: (readonly Point[])[] = goal.type === 'escort' ? (b.task?.trails ?? []).map(t => t.points) : goal.type === 'rescue' ? b.camps.filter(c => !c.cleared && c.garrison.length).map(c => this.road(c,b.hqs[0] ?? home)) : goal.type === 'trek' && b.field.exit ? [this.road(this.host ?? home,b.field.exit)] : [];
    for (const way of ways) {
      const long = way.reduce((n,p,i) => n+(i ? Math.sqrt(dist2(p,way[i-1])) : 0),0);
      let gone = 0;
      for (let i = 1; i < way.length; i++) {
        const p = way[i-1], q = way[i], d = Math.sqrt(dist2(p,q));
        for (let s = 0; s < d; s += 8) {
          const at = { x:p.x+(q.x-p.x)*s/d, z:p.z+(q.z-p.z)*s/d }, part = (gone+s)/long;
          if (dist2(at,home) < 64**2 || e.intel.threat(at,34,12)) continue;
          const narrow = e.lay.gates.some(g => dist2(g,at) < 14**2), trees = e.lay.hides.some(h => dist2(h,at) < 20**2);
          spots.push([at,(narrow ? 3 : 0)+(trees ? 2 : 0)-Math.abs(part-(goal.type === 'rescue' ? .35 : .55))*6-Math.sqrt(dist2(a,at))*.02+((a.id>>3)%5)*.3]);
        }
        gone += d;
      }
    }
    return spots.sort((p,q) => q[1]-p[1]).find(([p]) => e.reaches(a,p))?.[0] ?? null;
  }
  // The way from one place to another for somebody on wheels, looked up again
  // every now and then.
  private road(from: Point, to: Point) {
    const {b} = this, key = Math.round(from.x/24)+' '+Math.round(from.z/24)+' '+Math.round(to.x/24)+' '+Math.round(to.z/24), old = this.roads.get(key);
    if (old && old.until > b.time) return old.way;
    const way = b.paths.of('abrams').path(from,to);
    this.roads.set(key,{ way, until:b.time+60 });
    return way;
  }
  private readonly roads = new Map<string, { way: readonly Point[]; until: number }>();
  // Where most of the player's army was seen last.
  private get host(): Point | null {
    const list = this.e.intel.troops.filter(({a,at}) => !a.spec.air && a.spec.gun && this.b.time-at.time < 40).map(({at}) => at);
    return list.length ? { x:list.reduce((n,p) => n+p.x,0)/list.length, z:list.reduce((n,p) => n+p.z,0)/list.length } : null;
  }

  // Where somebody who has nothing to do goes next.
  aim(a: Actor, band?: Band): Point | null {
    const {b,e} = this, {intel,wits,brain:{habits}} = e, {goal} = b, hq = b.hqs[0], sly = b.tempo.surge > 0;
    // Ships shell whatever their guns can reach from the water, and wait off
    // the nearest beach otherwise.
    if (hq && isShip(a.kind) && goal.type !== 'escort') {
      const near = shore(b,a).filter(s => s.gap < rangeOf(a,s.u)-1 && canHit(a,s.u)).sort((s,t) => dist2(s.at,a)-dist2(t.at,a))[0];
      const at = near?.at ?? b.paths.of(a.kind).snap(hq);
      return !near && dist2(at,a) < 12**2 ? null : at;
    }
    const list: [p: Point, worth: number][] = [], far = (p: Point) => Math.sqrt(dist2(p,a));
    const own = band?.own ?? force([a]);
    for (const u of b.task?.bait ?? []) {
      // Convoys and freed prisoners are easy game, and so is what has to be kept.
      const p = u.errand && sly && wits.part > .2 ? this.cut(a,u,u.errand) : u;
      list.push([p,(u.errand ? 120 : 60)+(habits.has('wolves') || habits.has('block') ? 35 : 0)-far(p)*.7]);
    }
    const posts = [...b.camps.filter(c => c.garrison.some(alive)),...b.relays.filter(r => r.owner === 1)];
    if (sly) for (const p of posts) {
      // Help for those who are under attack.
      const danger = intel.threat(p,40,8);
      if (danger) list.push([p,95+(habits.has('relief') ? 45 : 0)-far(p)*.65]);
    }
    if (goal.type === 'ambush') for (const u of b.task!.marks) if (alive(u) && u.errand) {
      // A little ahead of their own convoy, or right at it when somebody is there.
      const danger = intel.threat(u,36,6), d = Math.sqrt(dist2(u,u.errand)) || 1, step = danger ? 0 : Math.min(30,d);
      const p = { x:u.x+(u.errand.x-u.x)*step/d, z:u.z+(u.errand.z-u.z)*step/d };
      list.push([p,(danger ? 120 : 75)+(habits.has('relief') || habits.has('fist') ? 20 : 0)-far(p)*.6]);
    }
    if (goal.type === 'storm') for (const r of b.relays) if (r.owner === 0) list.push([r,90-far(r)*.6-Math.max(0,intel.threat(r,30,25)-own)*.03]);
    if (sly && (habits.has('block') || goal.type === 'trek' || goal.type === 'escort') && !list.some(([,n]) => n > 40)) { const p = this.block(a); if (p) list.push([p,60]); }
    if (hq) {
      // Pilots who know their trade leave the guns alone and look for
      // something that cannot shoot back, and so do those who like it that way.
      const soft = a.spec.air ? wits.part > .15 && a.id%3 : habits.has('wolves') || habits.has('swarm') && a.id%2;
      const p = soft ? e.weakSpot(hq) : hq;
      list.push([p,45-far(p)*.25]);
    }
    if (!list.length) {
      const {host} = this;
      if (host) list.push([host,0]);
      else for (const u of b.actors) if (!u.side && alive(u)) list.push([u,-far(u)]);
    }
    const [best] = list.sort((p,q) => q[1]-p[1]).filter(([p]) => e.reaches(a,p));
    return best ? { x:clamp(best[0].x,4-X,X-4), z:clamp(best[0].z,4-Z,Z-4) } : null;
  }
}

// How far a place is from a stretch of a road, squared.
function near(p: Point, a: Point, b: Point) {
  const u = b.x-a.x, v = b.z-a.z, t = clamp(((p.x-a.x)*u+(p.z-a.z)*v)/(u*u+v*v || 1),0,1);
  return (a.x+u*t-p.x)**2+(a.z+v*t-p.z)**2;
}
