// node nabo.cjs <sơ đồ> <phe người chơi> <phút ra khơi> <số tàu> <cấp> <hạt...>: người chơi đánh bộ như bot cũ, tới phút T thì cho N tàu hộ vệ nã HQ của bot. In HQ bot còn bao nhiêu, mất mấy tàu.
import { Battle, alive } from '@aw/battle'; import { EDITION } from '@aw/campaign'; import { raze } from '@aw/goals'; import { spread } from '@aw/career'; import { ROSTER, BUILDINGS } from '@aw/arsenal';
let s = 1; Math.random = () => { s = (s+0x6D2B79F5)>>>0; let t = s; t = Math.imul(t^t>>>15,t|1); t ^= t+Math.imul(t^t>>>7,t|61); return ((t^t>>>14)>>>0)/4294967296; };
const g: any = globalThis, [,,layout,fac,T,N,level,...seeds] = process.argv, D = (p: any,q: any) => Math.hypot(p.x-q.x,p.z-q.z);
for (const so of seeds.map(Number)) {
  s = so*7919; g.__plan = { layout, biome:'plains', goal:raze, style:['steady','rush','air','turtle'][so%4], star:undefined, gear:undefined, raid:false, loose:false, flip:so%2 === 1, seed:60013+so*613 };
  const rank = Math.round(+level/99*36), fund = +level*3, foe = fac === 'kc' ? 'ld' : 'kc', pick = (f: any) => spread([...ROSTER[f as 'kc'],...BUILDINGS] as any,fund,rank);
  const b: any = new Battle({ mission:+level, seed:12345+so*977, faction:fac as any, rank, research:pick(fac), edition:EDITION, fund } as any);
  const kind = fac === 'kc' ? 'gepard' : 'burke', port = b.field.moorings[0], l: any[] = []; let hq = b.hqs[1], from = 0, gone = false, hp0 = 0, low = 1e9, out = 0;
  for (let t = 0; b.winner == null && !b.secured && t < (+T+4.2)*1800; t++) {
    b.step(); b.effects.length = 0; hq = b.hqs[1];
    if (!l.length && b.time > (+T-1.5)*60) for (let i = 0; i < +N; i++) { const p = b.vacancy(kind,b.paths.of(kind).snap(port),i*.5,1) ?? port; l.push(b.spawn(kind,0,p.x,p.z)); }
    if (l.length && t%15 === 0 && hq) { const live = l.filter(alive), at = b.paths.of(kind).snap(hq,port);
      if (b.time < +T*60) { for (const a of live) a.order = null; continue; }
      if (!gone) { gone = true; hp0 = hq.hp; from = b.time; }
      const far = live.filter(a => D(a,hq) > 42), near = live.filter(a => D(a,hq) <= 42 && a.order?.focus !== hq);
      if (far.some(a => !a.order || D(a.order,at) > 25)) b.command(far,at,null,true); if (near.length) b.command(near,hq,hq,true);
    }
    if (process.env.SOI && l.length && t%300 === 0) { const e = b.enemy, k = e.intel.troops.filter((x: any) => l.includes(x.a)), m = hq && b.actors.filter((a: any) => a.side === 1 && a.spec.speed && !a.guardPost && alive(a)); console.log('  ',(b.time/60).toFixed(2),'biết',k.length,'tàu cách HQ',l.filter(alive).map(a => Math.round(D(a,hq))+(a.target === hq ? '*' : '')).join(','),'HQ',hq?.hp|0,'quân gần HQ',m?.filter((a: any) => D(a,hq) < 50).length,'/',m?.length); }
    if (gone && hq && alive(hq)) low = Math.min(low,hq.hp);
    if (gone && !l.some(alive)) { out = b.time; break; }
  }
  const dead = !b.hqs[1] || !alive(b.hqs[1]) || b.winner === 0;
  console.log(JSON.stringify({ layout, fac, so, dead:+dead, luc:+(b.time/60).toFixed(1), hp0:Math.round(hp0), con:dead ? 0 : Math.round(low/hp0*100)/100, tau:l.filter(alive).length, nha:b.actors.filter((a: any) => a.side === 1 && a.kind === 'bastion' && alive(a)).length }));
}
