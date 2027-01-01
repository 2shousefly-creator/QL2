// so bản đồ với chính nó xoay 180 độ: ô đi được, độ cao, trạm, gò
import { Field } from '@aw/fields'; import { Landscape } from '@aw/landscape'; import { Paths } from '@aw/navigation';
for (const item of process.argv.slice(2)) { const [layout,biome] = item.split(':'); let out = '';
  for (const seed of [5,60626,61239]) { const f: any = new Field(layout as any,biome as any,seed,false), l: any = new Landscape(f,5), p = new Paths(l); p.rebuild([]);
    for (const kind of ['t90','rifleman'] as const) { const g = p.of(kind); let n = 0, d = 0, w = 0, e = 0; for (let x=-220;x<=220;x+=1) for (let z=-105;z<=105;z+=1) { const a = g.open(x,z), b = g.open(-x,-z); n++; if (a !== b) d++; if (!a) { if (x < 0) w++; else if (x > 0) e++; } } out += ` ${kind} lệch ${(100*d/n).toFixed(2)}% chặn tây/đông ${w}/${e};`; }
    let h = 0; for (let x=-220;x<=220;x+=2) for (let z=-105;z<=105;z+=2) h = Math.max(h,Math.abs(f.height(x,z)-f.height(-x,-z))); out += ` cao lệch ${h.toFixed(2)}`;
    const wa = l.walls.reduce((n: number,q: any) => n+(q.x < 0 ? 1 : -1),0); out += ` tường ${wa} |`;
    if (seed === 5) { const M = f.mounds.map((m: any) => [m.x.toFixed(0),m.z.toFixed(0),m.radius.toFixed(1)].join(',')); out += ' gò '+M.join(' ')+' nhà '+JSON.stringify(f.homes)+' trạm '+JSON.stringify(f.sites.map((s: any) => [Math.round(s.x),Math.round(s.z)])); }
  } console.log(item,out); }
