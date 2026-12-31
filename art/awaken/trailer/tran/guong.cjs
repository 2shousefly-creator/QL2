// Người chơi mẫu dùng chính bộ não bot: lật hai phe trong lúc nó nghĩ. giỏi = 0..1 (1 là chỉ huy giỏi nhất chiến dịch)
globalThis.window ??= { matchMedia:() => ({ matches:false }) };
const d2 = (a,c) => (a.x-c.x)**2+(a.z-c.z)**2, live = a => a.hp > 0, swap2 = v => v&~27|(v&9)<<1|(v&18)>>1, other = s => s === 0 ? 1 : s === 1 ? 0 : s;
exports.setupOf = (A,f,m,seed) => {
  const mi = m-1, rank = Math.min(36,Math.round(mi*.36)), plan = A.missionOf({ mission:mi, edition:A.EDITION, faction:f }), fund = Math.round(8+mi*3.2);
  const works = ['hq','power','yard','barracks','factory','special','airfield','shipyard','tower','bunker','sam','bastion','super'];
  return { mission:mi, edition:A.EDITION, faction:f, seed:seed ?? plan.seed, rank, research:A.spread([...A.ROSTER[f],...works],fund,rank), fund };
};
exports.mirror = (A,b,p,pure) => {
  const real = { goal:b.goal, plan:b.plan, tempo:b.tempo, ai:b.ai, field:b.field, grid:b.grid, scouts:b.scouts, recon:b.recon, armies:b.armies, energy:b.energy, tech:b.tech, factions:b.factions, enemy:b.enemy, drops:b.drops, notify:b.notify };
  const F = b.field, g = b.goal, rev = l => [...l].reverse(), loose = real.plan.loose, level = Math.round(p*54), index = Math.round(p*99);
  const style = g.type === 'survive' || g.type === 'guard' ? 'turtle' : 'steady';
  const field = Object.create(F,{ homes:{ value:rev(F.homes) }, moorings:{ value:F.moorings.length > 1 ? rev(F.moorings) : F.moorings }, lanes:{ value:F.lanes.map(l => rev(l)) }, facing:{ value:s => F.facing(other(s)) } });
  const G = b.grid, flipArg = (name,i) => ({ value:(...a) => { if (a.length > i) a[i] = other(a[i]); else { while (a.length < i) a.push(undefined); a[i] = 1; } return G[name](...a); } });
  const grid = Object.create(G,{ suggest:flipArg('suggest',2), footprintError:flipArg('footprintError',0), cellError:flipArg('cellError',0), zone:flipArg('zone',2), addedCells:flipArg('addedCells',2),
    wreck:{ value:(...a) => G.wreck(...a) }, roomForYard:{ value:(hq,k,p) => G.roomForYard({ x:hq.x, z:hq.z, side:other(hq.side) },k,p) } });
  const fake = { plan:{ ...real.plan, level, index, style, loose:false, star:undefined }, tempo:{ ...real.tempo, fair:true, works:9, summit:5, guard:0, host:1, purse:1 }, ai:{ ...A.difficulty(level), ease:1 }, field, grid,
    scouts:rev(b.scouts), recon:b.scouts[1], armies:rev(b.armies), energy:rev(b.energy), tech:rev(b.tech), factions:rev(b.factions), notify:() => {} };
  // Người chơi đi săn chứ không bị săn: nó không theo lối đánh của phe bị săn.
  if (g.type === 'toll') fake.goal = { type:'raze' };
  const turnAll = () => {
    for (const a of b.actors) { a.side = other(a.side); a.vision = swap2(a.vision); if (Array.isArray(a.betrayed)) a.betrayed.reverse(); }
    if (b.tips) b.tips = b.tips.map(t => ({ ...t, side:other(t.side) }));
    for (const r of b.relays) { r.owner = other(r.owner); r.contender = other(r.contender); }
    for (const c of b.supplies.list) { c.known = swap2(c.known); c.contender = other(c.contender); }
    for (const m of b.mines) m.side = other(m.side);
    b.hqs.reverse(); b.score.reverse(); b.grant.reverse();
  };
  let e = null, drops = null;
  const inside = fn => { turnAll(); Object.assign(b,fake); if (e) b.enemy = e; if (drops) b.drops = drops; const n = b.actors.length, ups = b.actors.reduce((k,a) => k+(a.upgrading > 0 ? 1 : 0),0);
    try { return fn(); } finally { const changed = b.actors.length !== n || ups !== b.actors.reduce((k,a) => k+(a.upgrading > 0 ? 1 : 0),0); turnAll(); Object.assign(b,real); if (changed) { b.obstacles(); b.energize(); } } };
  inside(() => {
    if (real.drops) { const twin = new A.Drops(b,g.cargo); drops = Object.create(real.drops,{ camps:{ value:twin.camps } }); }
    e = new A.Enemy(b);
    if (g.type === 'final') { e.nextWave = 60; e.nextAssault = 150; }
  });
  // Từ đây trở đi mọi hàm dưới chạy khi đã lật phe: mình là phe 1, địch là phe 0.
  const proto = A.Enemy.prototype, foes = (p,r) => b.actors.filter(a => a.side !== 1 && live(a) && a.spec.gun && d2(a,p) < r*r), marks = () => b.task ? b.task.marks.filter(live) : [];
  if (pure) return { e, inside, beat:() => inside(() => e.beat()) };
  const goals = target => {
    switch (g.type) {
      case 'strike': case 'slay': return marks(); case 'final': return marks().length ? marks() : [target];
      case 'hunt': return b.prize && live(b.prize) ? [b.prize] : [target];
      case 'rescue': return b.camps.filter(c => !c.cleared);
      case 'storm': return b.relays.filter(r => r.owner !== 1);
      default: return [target];
    }
  };
  e.aims = function (target) { if (g.type === 'hold') return proto.aims.call(this,target); const l = goals(target); if (!l.length) return [target]; return l.map(p => [p,A.force(foes(p,30))*3+Math.sqrt(d2(p,this.camp))]).sort((x,y) => x[1]-y[1]).map(([p]) => p).slice(0,1); };
  const odds = proto.odds; e.odds = function (aim) { const there = A.force(foes(aim,34)); return loose || ['strike','slay','final','rescue','storm','hunt'].includes(g.type) && !(b.hqs[0] && d2(aim,b.hqs[0]) < 30**2) ? Math.max(200,there*1.25) : Math.max(odds.call(this,aim)*.6,there*1.15); };
  const near = (list,p,r) => list.filter(a => d2(a,p) < r*r), mid = l => ({ x:l.reduce((n,a) => n+a.x,0)/l.length, z:l.reduce((n,a) => n+a.z,0)/l.length });
  const go = (list,p,r) => { const l = list.filter(a => !a.target && d2(a,p) > r*r && !(a.order && d2(a.order.center ?? a.order,p) < (r*1.1)**2)); if (l.length) e.hands.order(l,p); };
  if (loose) e.harass = () => {};
  e.plan = function (army,home,target) {
    const able = army.filter(a => a.spec.gun && a.spec.group !== 4 && !a.cast && !a.digs.length);
    if (g.type === 'survive' || g.type === 'guard') { const m = marks().filter(a => a.side === 1), hot = m.filter(k => foes(k,40).some(f => f.side === 0 && f.spec.speed && A.seenBy(f,1)))[0]; if (hot) go(able,hot,16); return; }
    if (g.type === 'ambush') {
      const m = marks().filter(a => a.kind === 'truck' || a.kind === 'freighter'); if (!m.length) return;
      const c = mid(able.length ? able : [home]), t = m.sort((p,q) => d2(p,c)-d2(q,c))[0], u = t.errand ?? t, d = Math.sqrt(d2(t,u)) || 1, lead = Math.min(.8,Math.sqrt(d2(t,c))/d*.5), at = { x:t.x+(u.x-t.x)*lead, z:t.z+(u.z-t.z)*lead };
      return go(able.filter(a => this.reaches(a,at)),at,10);
    }
    if (g.type === 'escort') {
      const m = marks(), to = b.task.goalpost; if (!m.length) return;
      const first = m.sort((p,q) => d2(p,to)-d2(q,to))[0], d = Math.sqrt(d2(first,to)) || 1, front = { x:first.x+(to.x-first.x)*Math.min(1,17/d), z:first.z+(to.z-first.z)*Math.min(1,17/d) }, last = m[m.length-1];
      const s = able.sort((p,q) => d2(p,front)-d2(q,front)), n = m.length > 2 ? Math.ceil(s.length*.65) : s.length; go(s.slice(0,n),front,10); go(s.slice(n),last,10); return;
    }
    if (g.type === 'rescue') { const f = b.actors.filter(a => a.side === 1 && live(a) && (a.kind === 'captive' || a.kind === 'freighter')); if (f.length) { const c = mid(f), s = able.sort((p,q) => d2(p,c)-d2(q,c)).slice(0,Math.ceil(able.length*.6)); go(s,c,13); return; } }
    if (g.type === 'toll' && loose) return;
    // Người chơi đánh ngay khi thấy đủ sức, không chờ đồng hồ của bot.
    if (b.time > 60 && b.time > (this.sallied ?? 0)) {
      const [aim] = this.aims(target), team = able.filter(a => this.reaches(a,aim) && !a.target), have = A.force(team), need = this.odds(aim);
      if (team.length > 6 && have > need*1.2 && !this.plots.some(p => p.tactic === 'assault' && p.stage !== 'fight')) { this.nextAssault = Math.min(this.nextAssault,b.time); this.forming = true; this.sallied = b.time+35; }
    }
    return proto.plan.call(this,army,home,target);
  };
  return { e, inside, beat:() => inside(() => e.beat()) };
};
exports.play = (A, { f, m, lv = .5, secs = 1500, seed, wall = 1e9, each }) => {
  const b = new A.Battle(exports.setupOf(A,f,m,seed)), {plan,goal:g} = b, home = b.field.homes[0], M = exports.mirror(A,b,lv);
  const R = { f, m, lv, type:g.type, style:plan.style, layout:plan.layout, level:plan.level, loose:plan.loose, raid:!!plan.raid, hq:[[],[]], min:[], hit:null, spawned:0, err:null };
  const army = side => b.actors.filter(a => a.side === side && a.spec.speed && live(a) && a.spec.qs), val = l => l.reduce((n,a) => n+a.spec.cost,0);
  const t0 = performance.now(), ids = new Set(b.actors.filter(a => a.side === 1).map(a => a.id)), hqs = b.hqs.map(h => h?.tier ?? 0), earned = [0,0], got = [0,0], shops = [{},{}], spent = [{},{}];
  const take = b.supplies.take.bind(b.supplies); b.supplies.take = (c,s) => { got[s]++; take(c,s); };
  for (const [name,cat] of [['train','quân'],['build',(s,k) => A.SPECS[k].gun ? 'thủ' : k === 'power' ? 'điện' : 'xưởng'],['upgrade',a => a.kind === 'hq' ? 'hq' : 'nâng'],['repair','sửa'],['arm','bom']]) { const o = b[name]; b[name] = function (...a) { const me = M && b.enemy === M.e ? 0 : 1, c = b.armies[1].cash, r = o.apply(b,a), d = c-b.armies[1].cash; if (d > 0) { const k = typeof cat === 'function' ? cat(...a) : cat; spent[me][k] = Math.round((spent[me][k] ?? 0)+d); } return r; }; }
  R.start = [val(army(0)),val(army(1))]; let contact = 0, n = 0, wave = 0; const plots = [new Set(),new Set()]; R.att = [[],[]];
  try { while (b.time < secs && b.winner == null && !b.secured && performance.now()-t0 < wall) {
    b.step(); b.effects.length = 0; n++; if (b.winner != null || b.secured) break;
    if (b.hqs[0]) M.beat();
    for (const s of [0,1]) earned[s] += b.armies[s].income/1800;
    each?.(b,M,n);
    if (n%15 === 0) {
      for (const s of [0,1]) { const h = b.hqs[s]; if (h && h.tier !== hqs[s]) { hqs[s] = h.tier; R.hq[s][h.tier] = Math.round(b.time); }
        for (const p of (s ? b.enemy : M.e).plots) if (!plots[s].has(p)) { plots[s].add(p); if (R.att[s].length < 60) R.att[s].push(p.tactic+p.size+'@'+Math.round(b.time)); } }
      for (const a of b.actors) if (a.side === 1 && !ids.has(a.id)) { ids.add(a.id); if (a.spec.speed) R.spawned += a.spec.cost; }
      for (const a of b.actors) if (a.side < 2 && a.spec.production && a.kind !== 'hq' && A.ready(a)) shops[a.side][a.kind+a.tier] ??= Math.round(b.time);
      if (b.hqs[0]) { const v = val(b.actors.filter(a => a.side === 1 && live(a) && a.spec.gun && a.spec.speed && !a.guardPost && d2(a,home) < 46**2)); if (v > 500) R.hit ??= Math.round(b.time); if (v > contact) contact = v; }
    }
    if (n%1800 === 0) R.min.push({ v:[val(army(0)),val(army(1))], h:b.hqs.map(h => h?.tier ?? 0), i:b.armies.map(a => a.income), c:b.armies.map(a => Math.round(a.cash)), e:earned.map((x,s) => Math.round(x+got[s]*350)), k:b.armies.map(a => a.losses), s:R.spawned, p:contact, f:b.relays.filter(r => r.owner === 0).length, sc:b.score.map(x => Math.round(x)) }), contact = 0;
  } } catch (x) { R.err = x.stack.split('\n').slice(0,4).join(' | '); }
  Object.assign(R,{ end:b.secured || b.winner === 0 ? 'thắng' : b.winner === 1 ? 'thua' : 'hết giờ', t:Math.round(b.time), losses:b.armies.map(a => a.losses), got, shops, spent, hp:b.hqs[0] ? +(b.hqs[0].hp/b.hqs[0].spec.hp).toFixed(2) : 0, wave:b.enemy.wave, earned:earned.map(Math.round), wall:Math.round((performance.now()-t0)/1000), clock:g.seconds ?? 0, score:b.score.map(Math.round) });
  return R;
};
