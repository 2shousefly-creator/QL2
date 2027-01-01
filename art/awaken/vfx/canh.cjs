// Khung hình đếm theo 1/60 giây kể từ lúc viên đầu rời nòng. wide = bề ngang khung hình tính bằng mét.
const Z = wide => 960/wide/51.2;
const duel = (kind, side, foe, dist, wide, o = {}) => ({ zoom:Z(wide), at:[1,2,4,7,12,24,48,90], ...o,
  set:`(cmd,b,F,put,p) => { const d=${dist}/2; const a=put('${kind}',${side},${side ? 'd' : '-d'},0,{hold:true}); const t=put('${foe}',${1-side},${side ? '-d' : 'd'},0,{dummy:true,hp:1e6}); a.order=null; ${o.more || ''} return a; }` });
const S = {
  // Bộ binh
  rifleman:duel('rifleman',0,'marine',9,13), marine:duel('marine',1,'rifleman',9,13), sapper:duel('sapper',0,'marine',9,13), seal:duel('seal',1,'rifleman',9,13),
  b41:duel('b41',0,'bradley',13,19), javelin:duel('javelin',1,'t90',17,25,{ at:[1,4,10,22,45,70,85,95,110,140], dz:-2 }),
  t90:duel('t90',0,'abrams',17,25,{ gun:'cannon' }), abrams:duel('abrams',1,'t90',17,25,{ gun:'cannon' }), xcb01:duel('xcb01',0,'bradley',15,22,{ gun:'cannon' }), b72:duel('xcb01',0,'bradley',15,22,{ gun:'rocket' }),
  xtc02:duel('xtc02',0,'jltv',12,18), jltv:duel('jltv',1,'xtc02',12,18), bradley:duel('bradley',1,'xtc02',13,20),
  shilka:duel('shilka',0,'apache',16,26,{ at:[1,3,8,16,24,40,60,90], dz:-3 }), laser:duel('laser',1,'mi171',16,26,{ start:20, at:[1,10,30], dz:-3 }),
  pth152:duel('pth152',0,'bradley',26,34,{ at:[1,3,6,12,24,48,80,95,110,130,170], dz:-4 }), himars:duel('himars',1,'t90',26,36,{ at:[1,3,8,20,40,60,80,100,120,150,200], dz:-4 }),
  mi171:duel('mi171',0,'bradley',15,24,{ at:[1,3,8,16,26,40,60,100], dz:-2, gun:'salvo' }), apache:duel('apache',1,'t90',17,26,{ at:[1,4,10,20,32,40,50,80], dz:-2, gun:'rocket' }), apachegun:duel('apache',1,'xtc02',14,22,{ at:[1,2,4,7,12,24,48,90], dz:-2, gun:'burst' }),
  ac130:duel('ac130',1,'xcb01',16,28,{ at:[1,3,6,10,16,30,60], dz:-2, gun:'cannon' }), ac30:duel('ac130',1,'xcb01',16,28,{ at:[1,3,6,10,16,30,60], dz:-2, gun:'burst' }), vuc2:duel('vuc2',0,'bradley',22,30,{ at:[1,8,20,40,60,80,95,110,130,160], dz:-2 }),
  jammer:duel('jammer',0,'bradley',14,24,{ at:[2,6,12,20,30,45] }),
  scud:{ zoom:Z(40), start:5, at:[1], set:`(cmd,b,F,put,p) => put('scud',0,-6,0,{hold:true})` },
};

const fx = (list, wide, o = {}) => ({ zoom:Z(wide), start:2, at:[1,2,4,8,16,30,60,100], ...o, set:`(cmd,b,F,put,p) => { ${o.more || ''} }`, each:`(i,b,F,job,p) => { if (i === 2) { ${list} } }` });
const push = (o) => `b.effects.push(Object.assign({ x:p.x, z:p.z, y:.3, side:0, size:1, open:true, bearing:Math.PI/2 },${JSON.stringify(o)}));`;
const die = (kind, side, wide, o = {}) => ({ zoom:Z(wide), start:2, at:[1,3,8,16,30,60,100,140], ...o, set:`(cmd,b,F,put,p) => { window.dead = put('${kind}',${side},0,0,{dummy:true,yaw:${side ? -1.2 : 1.2}}); ${o.more || ''} }`,
  each:`(i,b,F,job,p) => { if (i === 2) { dead.hp = 0; b.actors = b.actors.filter(a => a !== dead); b.effects.push({ type:'ruin', x:dead.x, z:dead.z, y:${o.y ?? 1}, side:dead.side, size:dead.radius, wreck:dead, open:true, seen:!!dead.spec.size }); } }` });
Object.assign(S, {
  tower:duel('tower',0,'jltv',16,24,{ at:[1,2,4,8,16,30] }), lobunker:duel('tower',1,'xtc02',14,22,{ at:[1,2,4,8,16,30] }), bunker:duel('bunker',0,'abrams',18,28), sam:duel('sam',0,'apache',20,32,{ at:[1,5,12,20,30,40,60,90], dz:-3 }),
  // Bắn trượt xuống đất, trúng tường, trúng lính
  miss:fx(['burst|marine','burst|bradley','cannon|t90','rocket|b41','howitzer|pth152'].map((g,i) => `b.effects.push({ type:'ground', x:p.x+${(i-2)*7}, z:p.z, y:.3, gun:'${g.split('|')[0]}', kind:'${g.split('|')[1]}', arm:0, side:0, size:${[0,.8,4.2,2.4,7.2][i]}, open:true, bearing:Math.PI/2, force:${[0,0,.33,.25,.33][i] || 'undefined'} });`).join(''), 38),
  era:fx(push({ type:'era', y:1.1 }),14,{ more:`put('t90',0,0,0,{dummy:true})` }), smoke:fx(push({ type:'smoke', y:.8, size:1 }),18,{ more:`put('xtc02',0,0,0,{dummy:true})`, at:[1,6,16,30,60,100,140,180] }),
  flare:fx(push({ type:'flare', y:5 }),26,{ more:`put('ac130',1,0,0,{dummy:true})`, at:[1,6,16,30,60,90,120,150] }), zap:fx(push({ type:'zap', y:1.5, kind:'bradley' }).replace('}));','},{ from:{ x:p.x+6, z:p.z } }));'),16,{ more:`put('bradley',1,6,0,{dummy:true})` }),
  built:fx(push({ type:'built', y:0, size:4.5 }),22,{ more:`put('barracks',0,0,0,{dummy:true})` }), shield:fx(push({ type:'shield', y:1, size:3 }),16,{ more:`put('ward',0,0,0,{dummy:true})` }), plant:fx(push({ type:'plant', y:.1 }),10), mine:fx(push({ type:'impact', gun:'mine', y:.25, size:4.5, force:1, on:1 }),24),
  tankdie:die('t90',0,28,{ at:[1,8,30,60,100,160,240,330,420], dz:-3 }), jeepdie:die('jltv',1,20), mandie:die('marine',1,10), helidie:die('apache',1,26,{ y:4 }), jetdie:die('su30',0,30,{ y:4 }), housedie:die('barracks',0,30), hqdie:die('hq',1,44), depotdie:die('depot',1,40),
  tag:fx(push({ type:'tag', y:1 }),14,{ more:`put('t90',0,0,0,{dummy:true})` }), emp:fx(push({ type:'emp', y:1 }),20),
  hurt:{ zoom:Z(20), start:60, at:[1,30], set:`(cmd,b,F,put,p) => { const a = put('t90',0,-4,0,{dummy:true}); a.hp = a.spec.hp*.2; const c = put('jltv',1,4,0,{dummy:true}); c.hp = c.spec.hp*.2; }` },
});

const siege = (kind, side, far, wide, o = {}) => ({ zoom:Z(wide), start:4, limit:1500, at:[1], ...o,
  set:`(cmd,b,F,put,p) => { const a = put('${kind}',${side},${o.near ? 0 : -far},0,{hold:true}); a.posture = 1; a.cooldown = 0; b.known && 0; window.bird = a; ${o.more || ''} }`,
  each:`(i,b,F,job,p) => { if (i === 2) { bird.stance = 'free'; bird.siege = { x:p.x+${o.near ? far : 0}, z:p.z, left:bird.spec.rounds, next:0 }; } ${o.near ? '' : `if (job.zero === null && b.effects.some(e => e.type === 'impact' && e.gun === 'ballistic')) job.zero = job.i-1;`} }` });
Object.assign(S, {
  scudgo:{ ...siege('scud',0,60,34,{ near:true, dz:-4 }), start:3, at:[1,12,30,42,48,56,66,80,100,130] }, eaglego:{ ...siege('eagle',1,60,34,{ near:true, dz:-4 }), start:3, at:[1,12,30,42,48,56,66,80,100,130] },
  scudhit:{ ...siege('scud',0,60,46), start:1e9, at:[1,3,6,12,20,30,45,60,100,150,220] }, eaglehit:{ ...siege('eagle',1,60,40), start:1e9, at:[1,3,6,12,20,30,45,60,100,150,220] },
  nuke:fx(`b.effects.push({ type:'impact', x:p.x, z:p.z, y:.3, gun:'nuke', side:0, size:17.85, force:1, open:true });`,96,{ at:[1,4,10,20,40,80,140,240,360], more:'F.effects&&0; for (const k in F) if (F[k]?.cataclysm) F[k].cataclysm.grade = 0; for (const k in F) if (F[k]?.constructor?.name==="Cataclysm") F[k].grade=0;' }), orbital:fx(`b.effects.push({ type:'impact', x:p.x, z:p.z, y:.3, gun:'orbital', side:1, size:17.85, force:1, open:true });`,96,{ at:[1,4,10,20,40,80,140,240,360], more:'F.effects&&0; for (const k in F) if (F[k]?.cataclysm) F[k].cataclysm.grade = 0; for (const k in F) if (F[k]?.constructor?.name==="Cataclysm") F[k].grade=0;' }),
  su30:{ ...duel('su30',0,'apache',26,40,{ gun:'plasma', at:[1,4,10,20,30,45,60,80,100], dz:-4 }) }, f35:{ ...duel('f35',1,'t90',26,40,{ at:[1,4,10,20,30,45,60,80,100], dz:-3 }) },
});
const N = {
  gepard:duel('gepard',0,'burke',24,38,{ gun:'rocket', at:[1,6,16,30,45,60,75,90,110,140,170], dz:-2 }), gepardgun:duel('gepard',0,'burke',24,38,{ gun:'naval', at:[1,2,4,8,12,20,30,45,60] }),
  cb90:duel('cb90',0,'lcs',14,24), lcs:duel('lcs',1,'cb90',14,24,{ at:[1,2,4,8,16,30,60] }), kilo:duel('kilo',0,'burke',20,32,{ gun:'torpedo', at:[1,20,60,90,110,130,150,170,200,240] }), kalibr:duel('kilo',0,'burke',24,40,{ gun:'cruise', at:[1,15,30,50,70,90,120,160,200] }),
  burke:duel('burke',1,'gepard',24,38,{ at:[1,6,16,30,45,60,75,90,110,140] }), zumwalt:duel('zumwalt',1,'gepard',24,38,{ at:[1,2,4,8,12,20,30,45,60] }), bastion:duel('bastion',0,'burke',18,30,{ at:[1,20,40,60,80,100,120,150] }),
  wetmiss:{ ...S.miss, each:S.miss.each.replaceAll('open:true','open:true, wet:true') }, shipdie:die('gepard',0,34), subdie:die('kilo',0,34), seamine:fx(push({ type:'impact', gun:'mine', y:.1, size:4.5, wet:true, force:1, on:3 }),26),
};

S.xung = { zoom:Z(34), start:3, at:[1,2,4,8,14,20,30,45], set:`(cmd,b,F,put,p) => { const j = put('jammer',0,0,0,{hold:true}); j.nextSpecial = .01; j.noFire = false; put('bradley',1,-8,-3,{dummy:true,hp:1e6}); put('abrams',1,8.5,1,{dummy:true,hp:1e6}); put('marine',1,4,4.5,{dummy:true,hp:1e6}); window.jam = j; }`, each:`(i,b,F,job,p) => { if (i === 0) jam.nextSpecial = .01; }` };
const bom = (side, far, o) => ({ zoom:Z(44), start:3, limit:900, at:[1], ...o, set:`(cmd,b,F,put,p) => { const a = put('super',${side},${-far},0,{hold:true}); a.armed = true; a.cooldown = 0; window.bird = a; }`,
  each:`(i,b,F,job,p) => { if (i === 2) bird.cast = { x:p.x+${far ? 0 : 60}, z:p.z, end:b.time+10, radius:bird.spec.splash || 17 }; }` });
Object.assign(S, { nukeup:bom(0,0,{ at:[20,90,140,190,230,270], dz:-8 }), nukedown:bom(0,60,{ at:[530,555,570,580,588,594], dz:-8 }), orbup:bom(1,0,{ at:[420,480,520,560,590], dz:-6 }), orbdown:bom(1,60,{ at:[530,560,580,590,596,600,606], dz:-8 }),
  pack:{ zoom:Z(12), start:2, at:[1], set:`(cmd,b,F,put,p) => { const a = put('sapper',0,-4,2), c = put('seal',1,4,2), C = window.CH; }` } });
N.kalibrdoi = { zoom:Z(70), gun:'cruise', limit:1500, at:[1,20,40,55,70,85,100,115], settle:10, set:`(cmd,b,F,put,p) => { const B = b.field; let best = null;
  for (let x=-170;x<=170;x+=5) for (let z=-84;z<=84;z+=6) if (B.bank(x,z) < -4) for (let k=0;k<16;k++) for (const d of [34,42]) { const X = x+Math.cos(k*.3927)*d, Z0 = z+Math.sin(k*.3927)*d; if (Math.abs(X) > 168 || Math.abs(Z0) > 82 || B.bank(X,Z0) < 2) continue; let top = 0; for (let i=6;i<=14;i++) top = Math.max(top,B.height(x+(X-x)*i/20,z+(Z0-z)*i/20)); const q = top-B.height(X,Z0)*2; if (!best || q > best.q) best = { q, top, x, z, X, Z0 }; }
  p.x = (best.x+best.X)/2; p.z = (best.z+best.Z0)/2; cmd.view.x = p.x; cmd.view.z = p.z; console.error('DOI '+JSON.stringify(best));
  const a = put('kilo',0,best.x-p.x,best.z-p.z,{hold:true}), t = put('bunker',1,best.X-p.x,best.Z0-p.z,{dummy:true,hp:1e6}); a.order = null; return a; }` };
exports.PAGES = { sea:{ m:22, f:'kc', sea:true, scenes:N }, jungle:{ m:0, f:'kc', scenes:S }, snow:{ m:43, f:'kc', scenes:S }, desert:{ m:35, f:'kc', scenes:S }, plains:{ m:9, f:'kc', scenes:S } };
