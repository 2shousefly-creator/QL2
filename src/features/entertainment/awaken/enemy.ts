import { BUILD_LIMIT, CELL, MINES, ROSTER, SITE_RADIUS, SPECS, Z, clamp, dist2, isAA, isShip, seaborne, type Point, type Unit } from './arsenal';
import { canCommand } from './aviation';
import { alive, canHit, ready, requiredHQ, seenBy, upgradeOf, type Actor, type Battle, type Relay } from './battle';
import { STYLES } from './campaign';
import { profile } from './career';
import { cast, rangeOf } from './combat';
import { LIT } from './recon';
import { supplied } from './tempo';

// The commander of side 1. With a base it develops, scouts and attacks under
// the same rules as the player. Without one it sends columns from the edge.
export class Enemy {
  wave = 0;
  choice = 0;
  nextWave: number;
  private readonly style: typeof STYLES[keyof typeof STYLES];

  constructor(private b: Battle) {
    const style = STYLES[b.plan.style], {field} = b;
    this.style = !field.sea ? style : b.paths.linked ? {
      // Every third unit goes to sea where there is a land route as well.
      ...style, roster: style.roster.flatMap((slot,i) => i%3 === 1 ? [slot,[12,13,12,14][(i-1)/3%4]] : [slot]),
      plan: style.plan.toSpliced(2,0,['shipyard',1,140] as const).concat([['bastion',1,250],['shipyard',2,460],['bastion',2,520]]).sort((a,b) => a[2]-b[2]),
    } : {
      ...style, // Torpedo boats are no use against a base, so the Resistance builds more
      // rocket ships.
      roster: b.factions[1] === 'kc' ? [12,9,13,9,4,13,9,12,14,13,10,13,11] : [12,9,12,13,12,9,12,14,13,10,12,11],
      plan: [['shipyard',1,30],['factory',1,60],['yard',1,90],['airfield',1,120],['tower',2,150],['bastion',1,180],['shipyard',2,240],['sam',1,280],
        ['yard',2,300],['runway',1,360],['bastion',2,340],['bunker',1,400],['special',1,440],['bastion',3,520],['sam',2,560],['super',1,900]],
    };
    const {type} = b.goal;
    this.nextWave = type === 'survive' ? b.tempo.relaunch ? 45 : 22 : type === 'storm' ? 110 : type === 'trek' ? 75 : b.ai.opening*this.style.opening;
  }

  think() {
    const {b} = this, hq = b.hqs[1];
    if (hq) this.lead(hq);
    else this.assault();
  }

  private develop(hq: Actor) {
    const {b,style} = this, team = b.armies[1];
    const own = b.actors.filter(a => a.side === 1 && ready(a));
    const level = hq.tier, pace = 1 + b.ai.tech * .09;
    const elapsed = b.time * pace + (level > 1 && b.plan.index >= 18 ? 70 : 0);
    // A base without an army fills its ranks before it saves for anything.
    const troops = own.reduce((n,a) => n + (a.spec.speed ? a.spec.qs : 0),0);
    if (b.time > 40 && troops < Math.min(16,5+b.time/35)*style.reserve && this.recruit(own,0)) return;
    let reserve = 0;
    const next = upgradeOf(hq);
    if (next && level < b.tempo.summit && !hq.upgrading && elapsed > [0,130,340,615,850][level]) {
      reserve = next[0];
      if (!b.upgrade(hq)) return;
    }
    if (!reserve) for (const [kind, count, after] of style.plan) {
      const s = SPECS[kind];
      if (elapsed < after || level < s.hq || s.gun && kind !== 'super' && b.time > b.tempo.wane || b.count(1,kind) >= Math.min(count,s.limit!,s.gun ? b.tempo.works : 9)) continue;
      if (team.cash < s.cost) { reserve = s.cost; break; }
      if (team.count + s.qs > b.cap(1)) continue;
      if (b.actors.filter(a => a.side === 1 && a.build > 0).length >= BUILD_LIMIT) break;
      // Sea works and the yard that makes room for them go to the coast.
      const mooring = b.field.moorings[1], coast = !!mooring && (seaborne(kind) || kind === 'yard' && !own.some(a => a.kind === 'yard'));
      const zone = kind === 'yard' && !coast ? profile(kind,b.tech[1].yard,b.factions[1]).zone : 0;
      // Guns go up on the side the player comes from.
      const ahead = s.gun && kind !== 'super' ? 11 : 0;
      const from = coast ? mooring : hq;
      const p = b.grid.suggest(kind,{x:from.x+ahead*b.field.facing(1),z:from.z},1,zone);
      if (!b.build(1,kind,p)) return;
    }
    const producers = own.filter(a => !a.queue.length && !a.upgrading && a.spec.production);
    if (!reserve) {
      const workshop = producers.filter(a => upgradeOf(a) && level >= requiredHQ(a)).sort((a,b) => a.tier - b.tier)[0];
      if (workshop) {
        reserve = upgradeOf(workshop)![0];
        if (!b.upgrade(workshop)) return;
      }
    }
    this.recruit(own,reserve);
  }

  // Trains the next unit on the list. Says whether it is worth waiting for.
  private recruit(own: Actor[], reserve: number) {
    const {b,style} = this, team = b.armies[1], level = b.hqs[1]!.tier;
    const producers = own.filter(a => !a.queue.length && !a.upgrading && a.spec.production);
    // Later on it can no longer replace all it loses.
    const ranks = (b.ai.reserve*style.reserve + Math.min(b.time,b.tempo.wane) / 10)*supplied(b.tempo,b.time);
    if (team.count >= Math.min(b.cap(1), Math.floor(ranks))) return false;
    const units = ROSTER[b.factions[1]], n = style.roster.length;
    const aa = b.actors.some(a => !a.side && seenBy(a,1) && a.spec.air) && b.count(1,units[6]) < 3;
    const menu = style.roster.map((_,j) => style.roster[(this.choice + j) % n]);
    if (aa) menu.unshift(6);
    // The first troops of each kind keep any style moving before it tiers up.
    // Riflemen are no use to an island base.
    menu.push(...(b.paths.linked ? [0,3] : [12,9]));
    for (const [j,slot] of menu.entries()) {
      const k = units[slot], s = SPECS[k], producer = producers.find(a => a.kind === s.producer && a.tier >= s.tier);
      if (!producer || b.unitLimit(1,k) || s.group === 4 && b.fighters(1) >= b.capacity(1) ||
          b.reserved(1) + s.qs > b.cap(1) - (level === 5 && !b.count(1,'super') ? SPECS.super.qs : 0)) continue;
      if (team.cash < reserve + s.cost) return true;
      if (!b.train(producer,k)) this.choice = (this.choice + Math.max(0,j - Number(aa)) + 1) % n;
      return true;
    }
    return false;
  }

  // Whether troops can get from where they stand to a place at all. Ships only
  // have to come close enough to shell it.
  private reaches(a: Actor, p: Point) {
    if (a.spec.air) return true;
    const ground = this.b.paths.of(a.kind);
    if (!isShip(a.kind)) return ground.linked(a,p) && (dist2(ground.snap(p),p) < 25 || !!this.b.hqs[0] && dist2(p,this.b.hqs[0]) < 25);
    return dist2(ground.snap(p,a),p) < 30**2;
  }

  // Resistance engineers close the tracks behind the front with a few mines.
  private bury(army: Actor[]) {
    const {b} = this;
    if (b.factions[1] !== 'kc' || b.mines.filter(m => m.side === 1).length >= 4+b.ai.tech) return;
    const a = army.find(u => u.kind === 'scorpion' && u.mines > MINES-3 && !u.order && !u.target && !u.digs.length);
    if (!a) return;
    const home = b.hqs[1] ?? a, lane = b.field.lanes[(b.setup.seed+a.id) % b.field.lanes.length];
    const near = [...lane].sort((p,q) => dist2(p,home)-dist2(q,home))[0], ground = b.paths.of(a.kind);
    for (let i=0;i<2;i++) {
      const turn = (a.id*2.4+i*2.1), t = .35+.12*i;
      const p = ground.snap({ x:home.x+(near.x-home.x)*t+Math.sin(turn)*4.5, z:home.z+(near.z-home.z)*t+Math.cos(turn)*4.5 },a);
      if (dist2(p,home) > 100 && !b.mines.some(m => dist2(m,p) < 9)) a.digs.push(p);
    }
  }

  private near(p: Point, radius: number) { return dist2(p,this.b.field.homes[1]) < radius*radius; }

  // Crates decide a supply mission, so idle pairs go and fetch them.
  private forage(army: Actor[]) {
    const {b} = this, idle = army.filter(a => !a.order && !a.target && !a.spec.air);
    for (const c of b.crates) {
      if (idle.length < 2) return;
      if (c.respawn > b.time || army.some(a => a.order && dist2(a.order,c) < 9)) continue;
      // Leave the crates around the player's base to the attack waves.
      if (dist2(c,b.field.homes[0]) < 48**2) continue;
      const team = idle.filter(a => dist2(b.paths.of(a.kind).snap(c,a),c) < 4).sort((x,y) => dist2(x,c)-dist2(y,c)).slice(0,2);
      if (team.length < 2) continue;
      for (const a of team) idle.splice(idle.indexOf(a),1);
      b.command(team,c);
    }
  }

  private takeObjective(army: Actor[]) {
    const {b} = this;
    // Send a full patrol to unexplored sites. Only scout reports can
    // reduce the escort or prioritise a flag held by the other side.
    const patrol = army.filter(a => !a.order && !a.cast && a.spec.group !== 4 && a.ground < 1 && !isShip(a.kind) && this.near(a,42));
    if (patrol.length < 4) return false;
    const sites = b.relays.filter(site => site.owner !== 1 && !army.some(a =>
      dist2(a,site) <= SITE_RADIUS**2 || (a.order && dist2(a.order,site) <= SITE_RADIUS**2)));
    const observed = (r: Relay) => b.scouts[1].state(r) === LIT;
    const defenders = (r: Relay) => observed(r) ? r.guards.filter(a => alive(a) && seenBy(a,1)).length : r.guards.length;
    const score = (r: Relay) => defenders(r)*10 + (observed(r) && r.owner === 0 ? -3 : 0) + Math.abs(r.z)/Z;
    const site = sites.sort((a,b) => score(a)-score(b))[0];
    if (!site) return false;
    const guards = defenders(site);
    const size = guards ? Math.max(4,guards-1) : site.owner === 0 ? 4 : 2;
    if (patrol.length < size+2) return false;
    // Include anti-air and anti-vehicle fire before filling in the squad.
    const escort = patrol.find(a => isAA(a.kind)) ?? patrol.find(a => a.spec.factors[3]);
    const armor = patrol.find(a => a.spec.factors[1] >= 100 && a !== escort);
    if (guards && (!escort || !armor)) return false;
    const squad = new Set<Actor>();
    if (escort) squad.add(escort);
    if (armor) squad.add(armor);
    for (const unit of patrol) {
      if (squad.size >= size) break;
      squad.add(unit);
    }
    b.command([...squad],site);
    return true;
  }

  // Two long-range units keep watch from the top of each hill near the base.
  private perch(army: Actor[]) {
    const {b} = this, [target,home] = b.field.homes;
    if (b.time < 80) return;
    for (const m of b.field.mounds) {
      if (dist2(m,home) > 80**2 || dist2(m,home) > dist2(m,target)) continue;
      if (army.filter(a => dist2(a.order?.route?.[0] ?? a.order ?? a,m) < m.radius**2).length > 1) continue;
      const lookout = army.find(a => !a.order && !a.target && !a.digs.length && !a.spec.air && !isShip(a.kind) && a.ground < 1 &&
        a.spec.range >= 6*CELL && a.spec.gun && !isAA(a.kind) && this.reaches(a,m));
      if (!lookout) return;
      // The last few steps turn it towards the enemy.
      const d = Math.sqrt(dist2(m,target)) || 1, u = (target.x-m.x)/d, v = (target.z-m.z)/d, r = m.radius*.4;
      b.command([lookout],{ x:m.x-u*r, z:m.z-v*r });
      if (lookout.order) lookout.order.route = [{ x:m.x+u*r, z:m.z+v*r }];
      return;
    }
  }

  private lead(hq: Actor) {
    const {b,style} = this, ai = b.ai, [target,home] = b.field.homes;
    this.develop(hq);
    for (const a of b.actors) if (a.side === 1 && a !== b.prize && ready(a) && !a.cast && a.cooldown <= 0) {
      if (a.kind === 'super') {
        const mark = b.actors.find(u => !u.side && seenBy(u,1) && !u.spec.speed)
          ?? b.actors.find(u => !u.side && seenBy(u,1) && !u.spec.air);
        if (mark) cast(b, a, mark);
      }
    }
    const army = b.actors.filter(a => a.side === 1 && a.spec.speed && !a.guardPost && canCommand(a));
    const intruder = b.actors.find(a => !a.side && seenBy(a,1) && this.near(a,30));
    if (intruder) {
      const defense = army.filter(a => this.near(a,46) && !a.order?.focus && canHit(a, intruder));
      b.command(defense, intruder, intruder);
      return;
    }
    this.bury(army);
    this.perch(army);
    if (b.goal.type === 'supply' && b.time > 12) this.forage(army);
    if (b.time > 22 - ai.tech*2 && this.takeObjective(army)) return;
    if (b.time < this.nextWave || army.length < 4) return;
    const limit = Math.round((ai.size + this.wave * 2) * style.size);
    const group = army.filter(a => dist2(a,home) < dist2(a,target) && a.ground < 1 && !a.order && !a.cast && !a.digs.length && this.reaches(a,target))
      .slice(0, Math.min(army.length - 2, limit));
    // A cautious commander waits until the column is worth sending.
    if (group.length < Math.max(2,Math.min(10,limit*(style.size > 1 ? .6 : .25)))) return;
    const lanes = b.field.lanes;
    for (const [index, unit] of group.entries()) {
      // Seasoned armies split off a second approach. Sight-driven combat
      // interrupts the route without overwriting the next waypoint.
      if (isShip(unit.kind)) {
        // The fleet heads for the player's anchorage, then shells the coast.
        const mooring = b.field.moorings[0] ?? target;
        b.command([unit],{ x:mooring.x+(index%3-1)*4, z:mooring.z+(index%2)*4 });
        unit.order!.route = [{ ...target }];
        continue;
      }
      const flank = ai.tech >= 3 && index % 3 === 2 ? 1 : 0;
      const lane = [...lanes[(b.setup.seed + this.wave + flank) % lanes.length]].reverse();
      const z = (index % 3 - 1) * 1.45;
      const [first,...rest] = lane.map(p => ({ x:p.x, z:p.z+z }));
      b.command([unit], first);
      unit.order!.route = [...rest, { ...target }];
    }
    this.wave++;
    this.nextWave = b.time + Math.max(20, (ai.interval - this.wave * 2) * style.interval);
  }

  // Draw a column from this commander's roster, within a population budget.
  private muster(budget: number) {
    const {b} = this, units = ROSTER[b.factions[1]], {roster} = this.style;
    const level = 1 + Math.floor(b.plan.index/14) + Math.floor(b.time/150);
    const column: Unit[] = [];
    for (let tries = 0, left = budget; left >= 1 && tries < 60; tries++) {
      const kind = units[roster[this.choice++ % roster.length]], s = SPECS[kind];
      if (s.group === 4 || s.hq > level || s.qs > left+1) {
        if (tries % 3 !== 2) continue;
        // Never let a picky roster leave the column short.
        const spare = units[b.paths.linked ? tries % 2 ? 0 : 3 : b.factions[1] === 'kc' && tries % 2 ? 9 : 12];
        column.push(spare);
        left -= SPECS[spare].qs;
        continue;
      }
      if (s.limit && (b.count(1,kind) >= s.limit || column.includes(kind))) continue;
      column.push(kind);
      left -= s.qs;
    }
    return column;
  }

  // How far each building of the player stands from open water. Worked out
  // once per turn for the whole fleet.
  private shores: { tick: number; list: { u: Actor; at: Point; gap: number }[] } = { tick: -1, list: [] };
  private shore(a: Actor) {
    const {b,shores} = this;
    if (shores.tick !== b.tick) {
      shores.tick = b.tick;
      shores.list = b.actors.filter(u => !u.side && !u.spec.speed && alive(u)).map(u => {
        const at = b.paths.of(a.kind).snap(u);
        return { u, at, gap:Math.sqrt(dist2(at,u))-u.radius };
      });
    }
    return shores.list;
  }

  // What a column marches on: the nearest flag it lost, or the player's base.
  private prey(a: Actor): Point | null {
    const {b} = this, hq = b.hqs[0];
    // Ships shell whatever their guns can reach from the water, and wait off
    // the nearest beach otherwise.
    if (hq && isShip(a.kind)) {
      const near = this.shore(a).filter(s => s.gap < rangeOf(a,s.u)-1 && canHit(a,s.u)).sort((s,t) => dist2(s.at,a)-dist2(t.at,a))[0];
      const at = near?.at ?? b.paths.of(a.kind).snap(hq);
      return !near && dist2(at,a) < 12**2 ? null : at;
    }
    const marks: Point[] = b.goal.type === 'storm' ? b.relays.filter(r => r.owner === 0) : [];
    if (hq) marks.push(hq);
    else marks.push(...b.actors.filter(u => !u.side && alive(u)));
    let best: Point | null = null;
    for (const p of marks) if ((!best || dist2(p,a) < dist2(best,a)) && this.reaches(a,p)) best = p;
    return best;
  }

  private assault() {
    const {b,style} = this, i = b.plan.index, {type} = b.goal;
    for (const a of b.actors) if (a.side === 1 && a.spec.speed && !a.guardPost && !a.order && !a.target && !a.digs.length && canCommand(a)) {
      const goal = this.prey(a);
      if (goal) b.command([a],goal);
    }
    if (b.time < this.nextWave) return;
    const siege = type === 'survive', fraction = i/54;
    if (b.armies[1].count > 40+i*.7) { this.nextWave = b.time+6; return; }
    // Columns stop growing and come less often once supplies run down.
    const {wane} = b.tempo, spent = 1-supplied(b.tempo,b.time), growth = this.wave*Math.min(1,wane/b.time);
    const budget = siege ? 3 + i*.08 + growth*(.45 + i*.014)*b.tempo.swell : (3.5 + i*.13 + growth*.35)*(1-spent*.7)/Math.sqrt(b.tempo.lull);
    const {entries} = b.field, fronts = siege ? clamp(1+Math.floor(this.wave/3),1,3) : 1;
    for (const [n,kind] of this.muster(budget*style.size).entries()) {
      const {gates} = b.field, doors = isShip(kind) && gates.length ? gates : entries;
      const gate = doors[(b.setup.seed + this.wave + n % fronts) % doors.length];
      const p = b.vacancy(kind,isShip(kind) ? b.paths.of(kind).snap(gate) : gate,0,1);
      if (!p) continue;
      const unit = b.spawn(kind,1,p.x,p.z), goal = this.prey(unit);
      unit.yaw = unit.oldYaw = unit.aim = unit.oldAim = Math.atan2(-p.x,-p.z);
      if (goal) b.command([unit],goal);
    }
    this.wave++;
    const pause = siege ? 40-fraction*13 : type === 'storm' ? 78-fraction*24 : 58-fraction*16;
    this.nextWave = b.time + pause*style.interval*(1+spent)*b.tempo.lull;
    if (siege) b.notify('Đợt tấn công ' + this.wave);
  }
}
