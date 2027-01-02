// node ra.cjs <phe:màn> <phút> <hạt giống...>: người chơi mẫu (bộ não cũ, trình độ cố định, biết mục tiêu nhiệm vụ) đấu bot của màn đó. In một dòng JSON mỗi trận.
import { Battle, alive, visible } from '@aw/battle'; import { EDITION, missionOf } from '@aw/campaign'; import { ROSTER, BUILDINGS, SPECS, isShip, artillery, isAA } from '@aw/arsenal'; import { spread, difficulty } from '@aw/career'; import { force } from '@aw/intel';
let s = 1; Math.random = () => { s = (s+0x6D2B79F5)>>>0; let t = s; t = Math.imul(t^t>>>15,t|1); t ^= t+Math.imul(t^t>>>7,t|61); return ((t^t>>>14)>>>0)/4294967296; };
const [,,which,minutes,...seeds] = process.argv, g: any = globalThis, [faction,ms] = which.split(':') as any, m = +ms;
// Trình độ người chơi mẫu: như bot màn số NAO (chỉ số 0-99), không đổi theo màn.
const NAO = +(process.env.NAO ?? 40), LV = Math.round(NAO*54/99), dist = (p: any,q: any) => Math.hypot(p.x-q.x,p.z-q.z);
g.__plan = {};
g.__view = (b: any) => {
  const plan0 = { ...b.plan, index:NAO, level:LV, style:'steady', star:undefined, loose:false }, ai0 = difficulty(LV), tempo0 = { ...b.tempo, fair:true, income:b.tempo.income, works:9, host:1 };
  let drops0: any = null; const made = new Map<any,any>();
  const mid = { x:(b.field.homes[0].x+b.field.homes[1].x)/2, z:(b.field.homes[0].z+b.field.homes[1].z)/2 }, d = dist(mid,b.field.homes[0]), back = (k: number) => b.paths.of('abrams').snap({ x:mid.x+(b.field.homes[0].x-mid.x)*k/d, z:mid.z+(b.field.homes[0].z-mid.z)*k/d },b.field.homes[0]);
  const camps = b.drops ? [back(33),back(66)] : null;
  return new Proxy(b,{ get:(t,k) => {
    if (k === 'plan') return plan0; if (k === 'ai') return ai0; if (k === 'tempo') return tempo0;
    if (k === 'drops') return t.drops ? drops0 ??= Object.create(t.drops,{ camps:{ value:camps } }) : null;
    const v = t[k]; if (typeof v !== 'function') return v;
    let f = made.get(k); if (!f) made.set(k,f = v.bind(t)); return f;
  }, set:(t,k,v) => { t[k] = v; return true; } });
};
const p: any = missionOf({ mission:m, edition:EDITION, faction } as any), level = p.level, {goal} = p;
// Như người chơi thật: điểm nghiên cứu tăng theo số màn đã qua.
const rank = Math.round(m/99*36), fund = Math.round(m*3*.85);
for (const so of seeds.map(Number)) {
  s = so*7919+m; const t0 = performance.now(), pick = (f: 'kc'|'ld') => spread([...ROSTER[f],...BUILDINGS] as any,fund,rank);
  const b: any = new Battle({ mission:m, seed:12345+so*977, faction, rank, research:pick(faction), edition:EDITION, fund } as any), e0 = b.enemy0, e1 = b.enemy, raid = !b.hqs[0], [home,foe] = b.field.homes;
  const men = (side: number) => b.actors.filter((a: any) => a.side === side && a.spec.speed && !a.guardPost && alive(a) && !a.errand);
  const near = (l: any[], q: any) => [...l].sort((x,y) => dist(x,q)-dist(y,q))[0];
  const marks = (): any[] => { switch (goal.type) {
    case 'strike': case 'slay': return b.task.marks.filter(alive); case 'final': { const l = b.task.marks.filter(alive); return l.length ? l : [foe]; }
    case 'hunt': return b.prize && alive(b.prize) ? [b.prize] : [foe]; case 'storm': return b.relays.filter((r: any) => r.owner !== 0); case 'rescue': return b.camps.filter((c: any) => !c.cleared);
    default: return []; } };
  const aims0 = e0.aims.bind(e0);
  e0.aims = (t: any) => { const l = marks(); return l.length ? [near(l,home),...l.filter(q => q !== near(l,home))].map(q => ({ x:q.x, z:q.z })) : aims0(t); };
  const homely = goal.type === 'survive' || goal.type === 'guard', escorts = goal.type === 'escort' || goal.type === 'ambush';
  if (homely || escorts) { e0.plan = () => {}; if (homely) e0.harass = () => {}; }
  if (raid) e0.beat = () => {};
  let said = 0;
  const go = (units: any[], q: any, gap = 12, rush = false) => { const l = units.filter(a => !a.target && dist(a,q) > gap && !(a.order && dist(a.order.center ?? a.order,q) < 6)); if (l.length) b.command(l,{ x:q.x, z:q.z },null,rush); };
  const script = () => {
    const army = men(0).filter((a: any) => a.spec.gun && a.spec.group !== 4 && !a.spec.launcher);
    if (!army.length) return;
    const mid = { x:army.reduce((n: number,a: any) => n+a.x,0)/army.length, z:army.reduce((n: number,a: any) => n+a.z,0)/army.length };
    if (goal.type === 'escort') {
      const trucks = b.task.marks.filter(alive), to = b.task.goalpost, trail = b.task.trails[0]?.points, busy = new Set(e0.plots.flatMap((q: any) => q.columns.flatMap((c: any) => c.units)));
      const lead = trucks.length ? near(trucks,to) : null, team = army.filter((a: any) => !busy.has(a) && (lead || raid || army.length > 7));
      let q: any = lead ? { ...lead } : null;
      if (!q && trail) q = trail[Math.min(trail.length-1,Math.floor(trail.length*.35))] ?? null;
      if (q && lead) { const d = dist(q,to) || 1; q = { x:q.x+(to.x-q.x)/d*14, z:q.z+(to.z-q.z)/d*14 }; }
      if (q) go(team.slice(0,Math.ceil(team.length*.85)),b.paths.of('abrams').snap(q),10);
    } else if (goal.type === 'ambush') {
      const trucks = b.task.marks.filter(alive), trail = b.task.trails[b.task.trails.length-1]?.points, seen = trucks.filter((a: any) => visible(a)), team = army.filter((a: any) => army.length > 4);
      const q = seen.length ? near(seen,mid) : trail?.length ? near(trail,mid) : null;
      if (seen.length && q) { const l = team.filter((a: any) => a.target !== q && a.order?.focus !== q); if (l.length) b.command(l,q,q); } else if (q) go(team,q,10);
    } else if (goal.type === 'guard') {
      // Nửa quân ở HQ, nửa ở cơ sở đang bị đe dọa nhất.
      const t = b.task.marks.filter(alive).map((a: any) => [a,force(men(1).filter((u: any) => visible(u) && dist(u,a) < 45))] as any).sort((x: any,y: any) => y[1]-x[1])[0];
      if (t && t[1] > 0) go(army.filter((a: any) => dist(a,t[0]) < 90),t[0],14);
    } else if (raid) {
      const camps = goal.type === 'trek' ? b.camps.filter((c: any) => !c.cleared && c.garrison.length && dist(c,home)+dist(c,b.field.exit) < dist(home,b.field.exit)*1.35) : marks();
      const q = camps.length ? near(camps,mid) : goal.type === 'trek' ? b.field.exit : near(b.actors.filter((a: any) => a.side === 1 && visible(a) && alive(a)),mid) ?? home;
      const late = army.filter((a: any) => dist(a,mid) > 26);
      if (late.length > army.length*.35 && dist(mid,q) > 30) { go(army.filter((a: any) => !a.target),mid,14); } else go(army,q,goal.type === 'trek' && !camps.length ? 8 : 14);
      if (goal.type === 'trek' && !camps.length) { const l = men(0).filter((a: any) => !a.order && !a.target && dist(a,q) > 9); if (l.length) b.command(l,{ ...q }); }
    }
  };
  // Đo: bot đứng không, kẹt, tiền thừa, xưởng nghỉ, thiếu điện, tay bận.
  const A = { t:0, idle:0, all:0, stuck:0, cash:0, rich:0, lazy:0, shops:0, dark:0, jobs:0, home:0, obj:0, objn:0, qs:0 }, kinds: Record<string,number> = {}, still = new Map<number,number>(), ords: Record<string,number> = {}; const known = new Set<any>(), tact: Record<string,number> = {};
  const curve: number[][] = []; let firstHit = 0, top = 0;
  const GIO: any = {}, V: any = {}, G = (a: any) => V[a.side+'.'+a.spec.group] ??= { mua:0, chet:0, gay:0, gayAir:0, gayAA:0, gayNha:0, dauSan:0, bay:0, chuyen:0, by:{} }, seen = new Map<any,any>(), air = (a: any) => a && a.side < 2 && a.spec.speed && (a.spec.group === 3 || a.spec.group === 4);
  let ngoi = 0, ngoiDich = 0, kich = 0;
  const lam = (a: any) => { const q = e1.rotors?.trips.find((t: any) => t.units.includes(a)); const pl = e1.plots.find((p: any) => p.columns.some((c: any) => c.units.includes(a))); return e1.drill.hurt.has(a) ? 'sua' : q ? q.home ? 've' : q.by ? 'theo '+(q.by.tactic === 'seize' ? 'cờ' : 'quân') : q.on ? 'săn' : 'tuần' : e1.drill.resting(a) ? 'né' : pl ? 'plot '+pl.tactic : a.target ? 'bắn ở nhà' : 'ngồi'; };
  g.__hurt = (u: any,src: any,d: number,dead: boolean) => { const v = d/u.spec.hp*u.spec.cost; if (air(src) && src.side !== u.side) { const o = G(src); o.gay += v; if (u.spec.air) o.gayAir += v; else if (isAA(u.kind)) o.gayAA += v; if (u.spec.size) o.gayNha += v; } if (dead && u.side === 1 && u.spec.group === 4 && process.env.KE) { const up = (s: number) => b.actors.filter((x: any) => x.side === s && x.spec.group === 4 && alive(x) && !x.landed && dist(x,u) < 70).length; console.log('CHET',(b.time/60).toFixed(1),u.landed ? 'ĐẬU' : u.returning ? 'về' : u.order?.focus ? 'đánh '+u.order.focus.kind : u.order ? 'đi' : 'lượn','bởi',src.kind,'| trên trời mình',up(1),'địch',up(0),'| cách nhà',Math.round(dist(u,foe)),'xăng',Math.round(u.energy),'| tổng mình',b.actors.filter((x: any) => x.side === 1 && x.spec.group === 4 && alive(x)).length,'địch',b.actors.filter((x: any) => x.side === 0 && x.spec.group === 4 && alive(x)).length); }
    if (dead && u.side === 1 && u.spec.speed && !u.guardPost && process.env.AI) { const q = e1.plots.find((p: any) => p.columns.some((c: any) => c.units.includes(u))); console.log('MAT',(b.time/60).toFixed(1),u.kind,'bởi',src.kind,q ? q.tactic+'/'+q.stage : e1.drill.resting(u) ? 'nghỉ' : 'nhà','cách nhà',Math.round(dist(u,foe)),'HQ địch',Math.round(dist(u,home))); }
    {
      const bird = (x: any) => x && x.side === 1 && x.spec.group === 3 && !x.guardPost, what = (x: any) => lam(x)
      const B = (x: any) => x.__tt ??= { sinh:b.time, gay:0, o:{} as any, nhan:{} as any };
      if (bird(src) && src.side !== u.side) { const q = B(src), w = what(src); if (u.side !== 0) q.gac = (q.gac ?? 0)+v; else { q.gay += v; q.o[w] = (q.o[w] ?? 0)+v; } }
      if (bird(u)) { const q = B(u); q.nhan[src.kind] = (q.nhan[src.kind] ?? 0)+d;
        { const w = what(u); if (w !== 'sua' && w !== 'né') q.truoc = w; if (dead) q.tai = w === 'sua' || w === 'né' ? w+' sau '+(q.truoc ?? '?') : w; }
        if (dead) { const l = (f: any) => b.actors.filter((x: any) => alive(x) && f(x)), k = Object.entries(q.nhan).sort((x: any,y: any) => y[1]-x[1]).slice(0,3).map(([n,z]: any) => n+Math.round(100*z/u.spec.hp)+'%').join(' ');
          if (process.env.TT) console.log('TT',(b.time/60).toFixed(1),u.kind,'tại',q.tai,'|',k,'| sống',Math.round(b.time-q.sinh)+'s','gây',Math.round(q.gay),'| cách nhà',Math.round(dist(u,foe)),'HQ địch',Math.round(dist(u,home)),'| bạn TT',l((x: any) => x !== u && bird(x) && dist(x,u) < 30).length,'bộ',l((x: any) => x.side === 1 && x.spec.speed && !x.spec.air && dist(x,u) < 30).length,'PK nhà',l((x: any) => x.side === 1 && isAA(x.kind) && dist(x,u) < 30).map((x: any) => x.kind+(x.dark ? '(tắt)' : x.build ? '(xây)' : '')).join(',') || '-','PK cả căn cứ',l((x: any) => x.side === 1 && isAA(x.kind) && !x.build).length,'PK địch',l((x: any) => !x.side && isAA(x.kind) && dist(x,u) < 48).map((x: any) => x.kind).join(',') || '-','TK địch',l((x: any) => !x.side && x.spec.group === 4 && !x.landed && dist(x,u) < 60).length,'bắn',u.target?.kind ?? '-','lệnh',u.order ? (u.order.focus?.kind ?? 'đi')+(u.order.rush ? '!' : '') : '-'); } }
    }
    if (dead && air(u)) { const o = G(u); o.chet += u.spec.cost; const k = src.spec.size ? src.kind : src.kind; o.by[k] = (o.by[k] ?? 0)+1; } };
  for (let t=0;t<+minutes*1800 && b.winner == null && !b.secured;t++) {
    b.step(); b.effects.length = 0;
    if (t%15 === 0) { const live = b.actors.filter((a: any) => air(a) && !a.guardPost && alive(a)); for (const a of live) { let q = seen.get(a); if (!q) { seen.set(a,q = { bay:!a.landed }); if (t > 30) G(a).mua += a.spec.cost; } const o = G(a); if (a.spec.group === 4) { if (a.landed && !a.order) o.dauSan += .5; else o.bay += .5; if (!a.landed && !q.bay) o.chuyen++; q.bay = !a.landed; } }
      for (const a of live) if (a.side === 1 && a.spec.group === 3) { const k = lam(a); GIO[k] = (GIO[k] ?? 0)+.5; }
      const mine = live.filter((a: any) => a.side === 1 && a.spec.group === 4 && a.landed && !a.order && a.energy >= 95); if (mine.length) { ngoi += .5; if (b.actors.some((u: any) => !u.side && alive(u) && u.spec.air && !u.landed && e1.intel.noticed(u) && dist(u,foe) < 110)) ngoiDich += .5; if (b.actors.some((u: any) => !u.side && alive(u) && e1.intel.noticed(u) && dist(u,foe) < 60)) kich += .5; } }
    if (process.env.SOI) { for (const q of e1.plots) if (!known.has(q)) for (const c of q.columns) { const real = men(0).filter((a: any) => dist(a,c.goal) < 40), fl = b.relays.findIndex((r: any) => dist(r,c.goal) < 6); console.log('  '+(b.time/60).toFixed(1)+"'",q.tactic,fl < 0 ? 'khác@'+Math.round(dist(c.goal,home)) : 'cờ'+fl+'('+(b.relays[fl].owner ?? '-')+')',Object.entries(c.units.reduce((n: any,a: any) => (n[a.kind] = (n[a.kind]??0)+1,n),{})).map(([k,n]) => n+k).join('+'),'sức',Math.round(force(c.units)),'| tưởng',Math.round(e1.intel.threat(c.goal,40)),'thật',Math.round(force(real)),'| toàn quân',Math.round(force(men(1))),'địch',Math.round(force(men(0)))); }
      if (t%1800 === 0) console.log((b.time/60)+"'",'cờ',b.relays.map((r: any) => r.owner ?? '-').join(''),'tiền',Math.round(b.armies[1].cash),'mất',b.armies.map((a: any) => a.losses).join('/'),'HQ',b.hqs[1]?.tier,'xưởng',b.actors.filter((a: any) => a.side === 1 && a.spec.size && alive(a)).map((a: any) => a.kind+a.tier+(a.build > 0 ? '*' : '')+(a.queue.length ? '>'+a.queue.length : '')).join(' ')); }
    if (t%90 === 45) script();
    for (const q of e1.plots) if (!known.has(q)) { known.add(q); tact[q.tactic] = (tact[q.tactic] ?? 0)+1; }
    if (t%60) continue;
    const mine = men(1).filter((a: any) => a.spec.gun); A.t++;
    if (!firstHit && (b.armies[0].losses || b.actors.some((a: any) => !a.side && a.spec.size && a.hp < a.spec.hp))) firstHit = b.time;
    for (const a of mine) { A.all++; const q = Math.max(a.movedAt,a.lastFire,a.lastHit);
      if (b.hqs[1] && dist(a,foe) < 60) A.home++;
      if (!a.order && !a.target && b.time-q > 20 && a.spec.group !== 4 && !(b.hqs[1] && dist(a,foe) < 60) && !b.relays.some((r: any) => r.owner === 1 && dist(r,a) < 48) && !e1.perched.has(a) && dist(a,e1.camp) > 44) { A.idle++; kinds[a.kind] = (kinds[a.kind] ?? 0)+1; }
      if (a.order && !a.target && b.time-q > 12 && !a.digs.length) { A.stuck++; } }
    if (b.hqs[1]) { const {cash} = b.armies[1]; A.cash += cash; if (cash > 1200) A.rich++; const sh = b.actors.filter((a: any) => a.side === 1 && a.spec.production && alive(a) && !a.build && !a.upgrading); A.shops += sh.length; A.lazy += sh.filter((a: any) => !a.queue.length).length; if (b.energy[1].used > b.energy[1].max) A.dark++; }
    A.jobs += e1.hands.jobs.length; A.qs += b.reserved(1)/Math.max(1,b.cap(1));
    if (t%1800 === 0) curve.push([Math.round(force(men(0))),Math.round(force(men(1)))]);
  }
  const r = (n: number,d = A.t) => +(n/Math.max(1,d)).toFixed(3), w = (i: number) => Math.round(force(men(i)));
  const done = b.secured ? 1 : goal.type === 'strike' || goal.type === 'slay' ? b.task.done/b.task.marks.length : goal.type === 'final' ? b.task.done/4 : goal.type === 'storm' ? b.relays.filter((x: any) => x.owner === 0).length/b.relays.length : goal.type === 'hold' ? b.score[0]/goal.seconds : goal.units ? b.score[0]/goal.units : goal.crates ? b.score[0]/goal.crates : goal.count && goal.prey ? b.score[0]/goal.count : goal.type === 'survive' || goal.type === 'guard' ? b.time/goal.seconds : 0;
  const BB = [...new Set<any>([...seen.keys()])].filter((x: any) => x.side === 1 && x.spec.group === 3).map((x: any) => ({ k:x.kind, c:x.spec.cost, chet:!alive(x), ...(x.__tt ? { gay:Math.round(x.__tt.gay), gac:Math.round(x.__tt.gac ?? 0), tai:x.__tt.tai, o:Object.fromEntries(Object.entries(x.__tt.o).map(([k,v]: any) => [k,Math.round(v)])) } : { gay:0, o:{} }) }));
  console.log(JSON.stringify({ V, BB, GIO, ngoi, ngoiDich, kich, toll:b.score, phe:faction, man:m, lv:level, map:p.layout, goal:goal.type, style:p.style, so, win:b.secured ? 0 : b.winner, phut:+(b.time/60).toFixed(1), xong:+Math.min(1,done).toFixed(2), diem:b.score.map((n: number) => Math.round(n)), w:[w(0),w(1)], lost:b.armies.map((a: any) => a.losses), hq:[b.hqs[0] && alive(b.hqs[0]) ? +(b.hqs[0].hp/b.hqs[0].spec.hp).toFixed(2) : 0,b.hqs[1] && alive(b.hqs[1]) ? +(b.hqs[1].hp/b.hqs[1].spec.hp).toFixed(2) : 0], tier:b.hqs[1]?.tier ?? 0,
    dau:+(firstHit/60).toFixed(1), ranh:r(A.idle,A.all), ket:r(A.stuck,A.all), nha:r(A.home,A.all), tien:Math.round(A.cash/Math.max(1,A.t)), du:r(A.rich), luoi:r(A.lazy,A.shops), toi:r(A.dark), tay:r(A.jobs), qs:r(A.qs), rk:Object.entries(kinds).sort((x,y) => y[1]-x[1]).slice(0,4), dot:tact, hoc:b.enemy.doctrine, nao:g.__brain.map((n: number) => +(n/b.time).toFixed(2)), curve, giay:+((performance.now()-t0)/1000).toFixed(0) })); g.__brain = [0,0];
}
