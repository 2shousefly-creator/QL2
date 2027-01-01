// node gio.cjs <build> <cờ> <tiền tố> : quay 30 khung ruộng lúa có gió
process.env.DEV=process.argv[2]; process.env.N=process.argv[3]; const lib=require('./lib.cjs'), fs=require('fs');
(async()=>{ const g=await lib.open({m:12,f:'kc',w:600,h:420,dpr:1.25}); const Q=(process.argv[5]||'-96,-26,26').split(',').map(Number), SO=+(process.argv[6]||30); await g.run(q=>{ step(24); look(...q); },Q);
 for(let i=0;i<SO;i++){ const s=await g.run(()=>{ step(4); return snap(.9); }); fs.writeFileSync(`${process.argv[4]}${String(i).padStart(2,'0')}.jpg`,Buffer.from(s.split(',')[1],'base64')); }
 process.exit(0) })();
