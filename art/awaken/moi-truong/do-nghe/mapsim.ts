import { play } from './tran';
import { SPECS, X } from '@aw/arsenal'; import { alive } from '@aw/battle';
const [,,mission,faction,minutes] = process.argv;
const band = [0,0,0], hill = { giua:0, nha:0 }, wood = [0,0]; let n = 0, err = 0, t0 = Date.now();
const o: any = { mission:+mission, faction, minutes:+minutes, endless:!!process.env.E, rank:+(process.env.R||20), every:() => {} };
const d: any = { steps:0 }; o.tick = (b: any) => {
  for (const a of b.actors) if (a.side === 1 && a.spec.speed && !a.spec.air && alive(a)) { const home = b.field.homes[1]; if (Math.hypot(a.x-home.x,a.z-home.z) < 46) continue; n++;
    band[a.z < -28 ? 0 : a.z > 28 ? 2 : 1]++; const m = b.field.mounds.find((m: any) => Math.hypot(a.x-m.x,a.z-m.z) < m.radius); if (m) hill[Math.hypot(m.x-home.x,m.z-home.z) < 80 ? 'nha' : 'giua']++; } };
try { const r = play(o); const {b} = r; console.log(JSON.stringify({ map:b.plan.layout, biome:b.plan.biome, goal:b.goal.type, phut:+(b.time/60).toFixed(1), thang:b.winner, kills:b.armies.map((a: any) => a.kills), losses:b.armies.map((a: any) => a.losses), relay:b.relays.map((r: any) => r.owner), dai:band.map(v => Math.round(v/n*100)), go:{ giua:+(hill.giua/n*100).toFixed(1), nha:+(hill.nha/n*100).toFixed(1) }, ms:+r.avg.toFixed(2), worst:+r.worst.toFixed(0), giay:Math.round((Date.now()-t0)/1000) })); } catch (e: any) { console.log('LỖI',mission,faction,e.stack.slice(0,500)); }
