import { missionOf, fieldOf } from '@aw/campaign'; import { Landscape } from '@aw/landscape'; import { Paths as Navigation } from '@aw/navigation'; import { X, Z } from '@aw/arsenal';
const p = missionOf({ mission:65, edition:13, faction:'kc' }), f = fieldOf(p), l = new Landscape(f,5), nav = new Navigation(l); nav.rebuild([]);
const len = (a: any, b: any, kind: any) => { const w = nav.of(kind).path(a,b); let d = 0; for (let i=1;i<w.length;i++) d += Math.hypot(w[i].x-w[i-1].x,w[i].z-w[i-1].z); const e = w.at(-1)!; return [d, Math.hypot(e.x-b.x,e.z-b.z)]; };
const [A,B] = f.homes, off = (h: any, s: number) => ({ x:h.x+s*16, z:h.z });
const out: string[] = [], a0 = off(A,1), b0 = off(B,-1);
for (const s of f.sites) { const r = (k: any) => { const u = len(a0,s,k), v = len(b0,s,k); return `${u[0].toFixed(0)}/${v[0].toFixed(0)}${u[1]>6||v[1]>6?' !'+u[1].toFixed(0)+','+v[1].toFixed(0):''}`; }; out.push(`(${(s.x/1.42).toFixed(0)},${(s.z/1.42).toFixed(0)}) tăng ${r('t90')} lính ${r('rifleman')}`); }
// ô chặn lệch giữa hai nửa
let lech = 0, tong = 0; const g: any = nav.of('t90' as any), solid: Uint8Array = g.solid; if (solid) { const n = solid.length; for (let i=0;i<n;i++) { const s = solid[i] === 2 || solid[i] === 255 ? 1 : solid[i] ? 1 : 0, t = solid[n-1-i] ? 1 : 0; if (s || t) { tong++; if (s !== t) lech++; } } }
console.log(p.layout.padEnd(9),'lệch',(100*lech/Math.max(1,tong)).toFixed(1)+'%',out.join(' | '));
