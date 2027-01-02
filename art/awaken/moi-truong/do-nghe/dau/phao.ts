// node phao.cjs: N tàu nã HQ từ mặt nước gần nhất, đo giây tới lúc HQ nổ
import { Battle, alive } from '@aw/battle'; import { EDITION } from '@aw/campaign'; import { raze } from '@aw/goals'; import { spread } from '@aw/career'; import { ROSTER, BUILDINGS, SPECS } from '@aw/arsenal';
const g: any = globalThis;
for (const layout of ['cape','fjord','coast','port','strait','lagoon','bay','islands']) { const row = [layout.padEnd(8)];
  for (const [kind,n] of [['gepard',4],['burke',4],['cb90',6],['lcs',5],['zumwalt',1],['kilo',1]] as const) {
    g.__plan = { layout, biome:'plains', goal:raze, style:'steady', star:undefined, gear:undefined, raid:false, loose:false, flip:false, seed:60013 };
    const b: any = new Battle({ mission:30, seed:12345, faction:'kc', rank:0, research:spread([...ROSTER.kc,...BUILDINGS] as any,0,0), edition:EDITION, fund:0 } as any);
    b.enemy.beat = () => {}; for (const x of b.actors) if (x.kind !== 'hq' && (x.spec.speed || x.spec.gun || x.guardPost)) x.hp = 0; b.actors = b.actors.filter((x: any) => x.hp > 0);
    const hq = b.hqs[0], ground = b.paths.of(kind), from = ground.snap(b.field.moorings[1]), at = ground.snap(hq,from), l: any[] = [];
    for (let i = 0; i < n; i++) { const p = b.vacancy(kind,at,0,1) ?? at; l.push(b.spawn(kind,1,p.x,p.z)); }
    b.command(l,hq,hq,false,1); for (const u of l) u.order ??= { x:hq.x, z:hq.z, focus:hq, rush:false };
    let t = 0; for (; t < 90*30 && alive(hq); t++) { hq.seen = [0,999]; b.step(); b.effects.length = 0; }
    row.push(`${n} ${kind}: ${alive(hq) ? 'còn '+Math.round(100*hq.hp/hq.spec.hp)+'%' : (t/30).toFixed(0)+'s'}`.padEnd(20));
  }
  console.log(row.join(' '));
}
