// node dau.cjs <màn gốc> <sơ đồ> <khí hậu> <phe phía 0> <cấp> <phút> <hạt giống...>
import { Battle, alive } from '@aw/battle'; import { EDITION } from '@aw/campaign'; import { ROSTER, BUILDINGS, SPECS, isShip } from '@aw/arsenal'; import { spread } from '@aw/career'; import { raze } from '@aw/goals';
import { layouts } from '@aw/fields';
let s = 1; Math.random = () => { s = (s+0x6D2B79F5)>>>0; let t = s; t = Math.imul(t^t>>>15,t|1); t ^= t+Math.imul(t^t>>>7,t|61); return ((t^t>>>14)>>>0)/4294967296; };
const [,,layout,biome,faction,level,minutes,...seeds] = process.argv, g: any = globalThis;
// DAO=1: phía 0 sang ngồi phía đông. Map đối xứng qua tâm nên chỉ cần đảo thứ tự.
if (process.env.DAO === '1') { const l: any = (layouts as any)[layout]; l.homes = [...l.homes].reverse(); if (l.lanes) l.lanes = l.lanes.map((w: any) => [...w].reverse()).reverse(); l.sites = [l.sites[0],...l.sites.slice(1).reverse()]; }
for (const so of seeds.map(Number)) { const cap = !!process.env.CAP, seed = cap ? so>>1 : so;
  s = seed*7919; g.__brain = [0,0];
  const flip = so%2 === 1; g.__plan = { layout, biome, goal:raze, style:['steady','rush','air','turtle'][seed%4], star:undefined, gear:undefined, raid:false, loose:false, flip, seed:60013+seed*613 };
  const foe = faction === 'kc' ? 'ld' : 'kc', rank = Math.round(+level/99*36), fund = +level*3, pick = (f: 'kc'|'ld') => spread([...ROSTER[f].filter(k => !isShip(k)),...BUILDINGS.filter(k => k !== 'shipyard' && k !== 'bastion')] as any,fund,rank);
  const b: any = new Battle({ mission:+level, seed:12345+seed*977, faction, rank, research:pick(faction as any), edition:EDITION, fund } as any);
  let n = 0, hill = [0,0], far = [0,0], stuck = 0, top = 0; const lag = new Map<number,number>(), where: string[] = [], lau: string[] = [];
  const t0 = performance.now();
  for (let t=0;t<+minutes*1800 && b.winner == null && !b.secured;t++) {
    b.step(); b.effects.length = 0;
    if (process.env.SOI && t%900 === 0) for (const e of [b.enemy,b.enemy0]) if (e.lay) console.log((b.time/60).toFixed(1),'phía',e === b.enemy ? 1 : 0,'gò',[...e.perched].map(([a,h]: any) => a.kind+(Math.hypot(a.x-h.x,a.z-h.z) < h.radius+1 ? '✓' : '→')+h.x.toFixed(0)+','+h.z.toFixed(0)).join(' ')||'-','| nấp',e.lurkers.map((l: any) => l.men.filter((a: any) => a.hidden).length+'/'+l.men.length).join(' ')||'-','| chặn',e.stand ? e.stand.gate.x.toFixed(0)+','+e.stand.gate.z.toFixed(0) : '-','| đợt',e.plots.map((p: any) => p.tactic+':'+p.stage+':'+p.columns.map((c: any) => c.units.length+(c.later ? 'c'+c.later.length : '')).join('+')).join(' '),'| tránh',[...e.sour.keys()].join(''),'| bận tay',e.hands.jobs.length, '| cờ', b.relays.map((r: any) => r.owner ?? '-').join(''));
    if (process.env.MOC && t%1800 === 0) { const west = b.field.homes[0].x < 0 ? 0 : 1; (g.__moc ??= []).push([west,1-west].map(i => { const A = b.actors.filter((a: any) => a.side === i && alive(a)); return [b.relays.filter((r: any) => r.owner === i).length,Math.round(A.filter((a: any) => a.spec.speed).reduce((n: number,a: any) => n+a.spec.cost,0)),A.filter((a: any) => a.spec.size).length,b.armies[i].losses,Math.round(b.armies[i].income ?? 0),Math.round(b.armies[i].supply ?? b.armies[i].money ?? 0)]; })); }
    if (t%60 === 0) for (const a of b.actors) if (a.side < 2 && a.spec.speed && !a.spec.air && alive(a)) {
      const home = b.field.homes[a.side]; if (Math.hypot(a.x-home.x,a.z-home.z) > 46) { far[a.side]++; if (b.field.mounds.some((m: any) => Math.hypot(a.x-m.x,a.z-m.z) < m.radius) || b.field.rampart && b.field.dykes.length && b.field.height(a.x,a.z) > 1.5) hill[a.side]++; }
      // Kẹt: có lệnh, không địch, không nhúc nhích quá 12 giây.
      if (a.order && !a.target && !a.guardPost && !a.digs.length && b.time-Math.max(a.movedAt,a.lastFire,a.lastHit) > 12) { const k = (lag.get(a.id) ?? 0)+1; lag.set(a.id,k); if (k === 24) lau.push(a.kind+'@'+a.x.toFixed(0)+','+a.z.toFixed(0)+'s'+a.side+'t'+(b.time/60).toFixed(0)+(b.hqs.some((h: any) => h && Math.hypot(h.x-a.x,h.z-a.z) < 40) ? 'nhà' : '')); if (k === 4) { stuck++; where.push(a.kind+'@'+a.x.toFixed(0)+','+a.z.toFixed(0)+'s'+a.side); } } else lag.delete(a.id);
    }
  }
  if (process.env.MOC) { console.log('MOC '+JSON.stringify(g.__moc)); g.__moc = []; }
  const worth = (i: number) => b.actors.filter((a: any) => a.side === i && alive(a)).reduce((n: number,a: any) => n+a.spec.cost*(.35+.65*a.hp/a.spec.hp)*(a.kind === 'hq' ? 3 : 1),0), w = [worth(0),worth(1)], lost = b.armies.map((a: any) => a.losses);
  const win = b.secured ? 0 : b.winner ?? (w[0]/(w[0]+w[1]) > .55 ? 0 : w[1]/(w[0]+w[1]) > .55 ? 1 : .5);
  console.log(JSON.stringify({ tay:b.field.homes[0].x < 0 ? 0 : 1, layout, faction, seed:so, win, het:b.winner == null && !b.secured ? 1 : 0, phut:+(b.time/60).toFixed(1), w:w.map(Math.round), lost, hill:hill.map((n,i) => +(100*n/Math.max(1,far[i])).toFixed(1)), kep:stuck, lau, where:where.slice(0,4), nao:g.__brain.map((n: number) => +(n/b.time).toFixed(2)), giay:+((performance.now()-t0)/1000).toFixed(0) }));
}
