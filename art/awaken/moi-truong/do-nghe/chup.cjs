// node chup.cjs <build> <việc.json> : mỗi việc { m, f, n, w, h, d, s:[[tên, chỗ, scale, bước?]] } mở một trận, chụp nhiều chỗ. n là cờ.
process.env.DEV = process.argv[2]; const V = JSON.parse(process.argv[3]); process.env.N = V.n || ''; const lib = require('./lib.cjs'), fs = require('fs');
(async () => { const g = await lib.open({ m:V.m, f:V.f || 'kc', w:V.w || 1200, h:V.h || 720, dpr:V.d || 1 });
  await g.run(() => { const B = b.field, [A,E] = B.homes, near = (l,p) => [...l].sort((a,c) => Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(c.x-p.x,c.z-p.z))[0];
    const middle = r => r.patches ? { x:r.x ?? r.patches[0].x, z:r.z ?? r.patches[0].z } : r;
    window.SPOT = { go:() => near(B.mounds,{x:A.x*.2,z:0}), go2:() => near(B.mounds,{x:E.x*.3,z:-20}), nha:() => ({ x:A.x+14,z:A.z }), dich:() => E, tram:() => B.sites[0], tram2:() => B.sites[1] ?? B.sites[0], vien:() => ({ x:A.x*.35,z:-98 }), vien2:() => ({ x:A.x*.35,z:96 }),
      lang:() => { const h = b.land.ruins.filter(r => r.kind === 'house' || r.kind === 'shed'); let best = h[0], n = 0; for (const p of h) { const k = h.filter(q => Math.hypot(q.x-p.x,q.z-p.z) < 22).length; if (k > n) { n = k; best = p; } } const c = h.filter(q => Math.hypot(q.x-best.x,q.z-best.z) < 22); return { x:c.reduce((s,q) => s+q.x,0)/c.length, z:c.reduce((s,q) => s+q.z,0)/c.length }; },
      xac:() => near(b.land.ruins.filter(r => r.kind === 'wreck' && Math.abs(Math.round(r.x*7+r.z*13))%2 === 0),{x:0,z:0}), nui:() => { const l = B.ridges; let best = l[0], n = 0; for (let i=0;i<l.length;i+=3) { const k = l.filter(q => Math.hypot(q.x-l[i].x,q.z-l[i].z) < 22 && Math.abs(q.z) < 80).length; if (k > n) { n = k; best = l[i]; } } return best; },
      rung:() => { const q = b.land.groves.map(g => (g.whole ?? g.patches)[0]).filter(p => Math.abs(p.z) < 70); return near(q,{x:A.x*.4,z:30}); } }; });
  await g.run(() => { step(24); });
  for (const [ten,cho,scale,buoc = 3,kich] of V.s) { const r = await g.run(([cho,scale,buoc,kich]) => { const p = Array.isArray(cho) ? { x:cho[0],z:cho[1] } : SPOT[cho.split('+')[0]](); const o = typeof cho === 'string' && cho.includes('+') ? cho.split('+')[1].split(',').map(Number) : [0,0]; const x = p.x+o[0], z = p.z+o[1];
      if (kich) (0,eval)('('+kich+')')(x,z); look(x,z,scale); step(buoc); look(x,z,scale); return [snap(.93),+x.toFixed(1),+z.toFixed(1)]; },[cho,scale,buoc,kich]);
    fs.mkdirSync(require('path').dirname(ten),{ recursive:true }); fs.writeFileSync(ten,Buffer.from(r[0].split(',')[1],'base64')); console.log(ten,r[1],r[2]); }
  await g.b.close(); process.exit(0); })().catch(e => { console.log('HỎNG',V.m,V.n,e.message.slice(0,300)); process.exit(0); });
