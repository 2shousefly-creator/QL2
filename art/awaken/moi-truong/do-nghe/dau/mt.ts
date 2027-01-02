// node mt.cjs <sơ đồ> <tiền mỗi bên> : ma trận đấu bằng tiền giữa các đội hình trên biển
import { Battle, alive } from '@aw/battle'; import { EDITION } from '@aw/campaign'; import { raze } from '@aw/goals'; import { spread } from '@aw/career'; import { ROSTER, BUILDINGS, SPECS, isShip } from '@aw/arsenal'; import { suits } from '@aw/worth';
let s = 1; Math.random = () => { s = (s+0x6D2B79F5)>>>0; let t = s; t = Math.imul(t^t>>>15,t|1); t ^= t+Math.imul(t^t>>>7,t|61); return ((t^t>>>14)>>>0)/4294967296; };
const [,,layout,money] = process.argv, g: any = globalThis;
if (process.env.SUITS) console.log('suits nhóm [lính xe đặcbiệt trựcthăng tiêmkích nhà tàu]'); for (const f of ['kc','ld'] as const) for (const k of ROSTER[f]) if (process.env.SUITS && (SPECS[k].group >= 3 || suits(k)[6] > 15)) console.log(k,SPECS[k].cost,suits(k).map(n => Math.round(n)).join(' '));
if (process.env.SUITS) for (const k of ['bunker','bastion','tower','sam'] as const) console.log(k,SPECS[k].cost);
const mixes: Record<string, [string,number][]> = { };
const KC: [string, any][] = (process.env.KC ?? 'cb90 gepard kilo mi171 su30 vuc2').split(' ').map(k => [k,Object.fromEntries(k.split('+').map(x => [x,1]))]);
const LD: [string, any][] = (process.env.LD ?? 'lcs burke zumwalt apache f35 ac130').split(' ').map(k => [k,Object.fromEntries(k.split('+').map(x => [x,1]))]);
function run(a: any, c: any, A: string, C: string) {
  g.__plan = { layout, biome:'plains', goal:raze, style:'steady', star:undefined, gear:undefined, raid:false, loose:false, flip:false, seed:60013 }; s = 77;
  const b: any = new Battle({ mission:30, seed:12345, faction:'kc', rank:0, research:spread([...ROSTER.kc,...BUILDINGS] as any,0,0), edition:EDITION, fund:0 } as any);
  b.enemy.beat = () => {}; b.enemy0.beat = () => {}; for (const x of b.actors) if (x.spec.speed || x.spec.gun || x.guardPost) { x.hp = 0; } b.actors = b.actors.filter((x: any) => x.hp > 0);
  const one = (m: any) => Object.keys(m).every(k => SPECS[k as 'lcs'].limit) ? Object.keys(m).reduce((n,k) => n+SPECS[k as 'lcs'].cost,0) : Infinity, cap = Math.min(+money,one(a),one(c)); const put = (side: number, mix: any, x0: number) => { const unit = Object.entries(mix).reduce((n: number,[k,m]: any) => n+SPECS[k as 'lcs'].cost*m,0) as number; let left = cap, l: any[] = []; const keys = Object.keys(mix), spent: any = Object.fromEntries(keys.map(k => [k,0]));
    while (true) { const k = keys.filter(k => SPECS[k as 'lcs'].cost <= left+SPECS[k as 'lcs'].cost*.5 && !(SPECS[k as 'lcs'].limit && l.some(u => u.kind === k))).sort((p,q) => spent[p]/mix[p]-spent[q]/mix[q])[0]; if (!k) break; spent[k] += 1; left -= SPECS[k as 'lcs'].cost;
      const p = b.vacancy(k,b.paths.of(k).snap({ x:x0, z:(l.length%5-2)*9 }),1+Math.floor(l.length/5)*1.5,b.field.facing(side)) ?? { x:x0, z:0 }; const u = b.spawn(k,side,p.x,p.z); if (SPECS[k as 'lcs'].group === 4) { u.landed = null; u.fuel = 100; } l.push(u); if (l.length > 40) break; } return l; };
  const P = put(0,a,-45), Q = put(1,c,45), c0 = P.reduce((n,u) => n+u.spec.cost,0), c1 = Q.reduce((n,u) => n+u.spec.cost,0);
  b.command(P,{ x:40, z:0 }); b.command(Q,{ x:-40, z:0 }, null, false, 1);
  for (const u of Q) u.order ??= { x:-40, z:0, focus:null, rush:false };
  for (let t=0;t<150*30;t++) { if (t%300 === 0) for (const l of [P,Q]) { const foes = b.actors.filter((u: any) => alive(u) && u.side !== l[0].side && u.spec.speed); if (foes[0]) for (const u of l) if (alive(u) && !u.target && !u.order) u.order = { x:foes[0].x, z:foes[0].z, focus:null, rush:false }; } b.step(); b.effects.length = 0; if (!P.some(alive) || !Q.some(alive)) break; }
  const v = (l: any[]) => l.filter(alive).reduce((n,u) => n+u.spec.cost*u.hp/u.spec.hp,0); return [v(P)/c0,v(Q)/c1,b.time];
}
console.log('còn lại % KC / LD (tiền '+money+')'); console.log('          '+LD.map(([n]) => n.padStart(12)).join(''));
for (const [n,a] of KC) console.log(n.padEnd(10)+LD.map(([m,c]) => { const r = run(a,c,n,m); return `${Math.round(100*r[0])}/${Math.round(100*r[1])}@${Math.round(r[2])}`.padStart(12); }).join(''));
