const { PAGES } = require('./canh.cjs'); exports.PAGES = PAGES;
const duel = (kind, side, foe, dist, near, o = {}) => ({ zoom:.95, near, at:[{ tag:'1-nong', t:0, on:'gun', wide:near*1.5, back:-near*.35 },{ tag:'1b-roi', t:.07, back:near*.1, wide:near*1.3 },{ tag:'2-bay', t:.5, back:near*.22 },{ tag:'3-toi', t:.8, back:0, wide:near*1.3 },{ tag:'4-no', after:.05, wide:near*1.5 },{ tag:'5-khoi', after:.35, wide:near*1.5 }], only:!!o.gun, ...o,
  set:`(cmd,b,F,put,p) => { const d=${dist}/2; const a=put('${kind}',${side},${side ? 'd' : '-d'},0,{hold:true}); const t=put('${foe}',${1-side},${side ? '-d' : 'd'},0,{dummy:true,hp:1e6}); a.order=null; ${o.more || ''} return a; }` });
const POW = "for (let i=0;i<4;i++) put('power',0,-14+i*9,-16,{dummy:true});";
const guoc = s => { s.at.splice(4,0,{ tag:'1c-guoc', after:+(process.env.G||0), on:'gun', wide:11, back:-5 }); return s; };
// Nhìn cỡ khi chơi: cả một cụm quân hai bên cùng bắn.
const xa = (own, foe, n, gap = 5.5) => ({ zoom:.95, near:34, at:Array.from({ length:n },(_,i) => ({ tag:'xa-'+String.fromCharCode(97+i), tick:20+i*9, on:'mid', wide:34 })),
  set:`(cmd,b,F,put,p) => { const A=${JSON.stringify(own)}, B=${JSON.stringify(foe)}; let first; A.forEach((k,i) => { const a=put(k,0,-11.5,(i-(A.length-1)/2)*${gap},{hold:true}); a.hp=1e6; a.order=null; first??=a; }); B.forEach((k,i) => { const a=put(k,1,11.5,(i-(B.length-1)/2)*${gap},{hold:true}); a.hp=1e6; a.order=null; }); return first; }` });
const L = {
  trana:xa(['t90','xcb01','t90'],['abrams','bradley','jltv'],10), tranb:xa(['b41','xtc02','rifleman','b41'],['bradley','marine','javelin','jltv'],10,4),
  rifleman:duel('rifleman',0,'marine',14,6), marine:duel('marine',1,'rifleman',14,6), sapper:duel('sapper',0,'marine',14,6), seal:duel('seal',1,'rifleman',14,6),
  b41:duel('b41',0,'bradley',17,5), javelin:duel('javelin',1,'t90',22,5),
  xtc02:duel('xtc02',0,'jltv',18,7), jltv:duel('jltv',1,'xtc02',18,7), xcb01:duel('xcb01',0,'bradley',20,8,{ gun:'cannon' }), b72:duel('xcb01',0,'bradley',20,5,{ gun:'rocket' }), bradley:duel('bradley',1,'xtc02',19,7),
  t90:guoc(duel('t90',0,'abrams',21,9,{ gun:'cannon' })), t90mg:duel('t90',0,'marine',18,7,{ gun:'burst' }), abrams:guoc(duel('abrams',1,'t90',21,9,{ gun:'cannon' })), abramsmg:duel('abrams',1,'rifleman',18,7,{ gun:'burst' }),
  shilka:duel('shilka',0,'apache',22,9), laser:duel('laser',1,'mi171',20,9), pth152:duel('pth152',0,'bradley',34,9), himars:duel('himars',1,'t90',34,6),
  mi171:duel('mi171',0,'bradley',20,5,{ gun:'salvo' }), mi171mg:duel('mi171',0,'marine',18,7,{ gun:'burst' }), apache:duel('apache',1,'t90',20,5,{ gun:'rocket' }), apachegun:duel('apache',1,'xtc02',16,7,{ gun:'burst' }),
  su30:duel('su30',0,'apache',34,6,{ gun:'plasma' }), su30kh:duel('su30',0,'abrams',34,6,{ gun:'rocket' }), f35:duel('f35',1,'mi171',34,6,{ gun:'plasma' }), jdam:duel('f35',1,'t90',26,6,{ gun:'bomb' }),
  vuc2:duel('vuc2',0,'bradley',24,5), ac130:duel('ac130',1,'xcb01',20,9,{ gun:'cannon' }), ac30:duel('ac130',1,'xcb01',20,7,{ gun:'burst' }),
  tower:duel('tower',0,'jltv',18,8), lotower:duel('tower',1,'xtc02',18,8), bunker:duel('bunker',0,'abrams',21,9), lobunker:duel('bunker',1,'t90',21,9), sam:duel('sam',0,'apache',24,7), lsam:duel('sam',1,'mi171',24,7), jammer:duel('jammer',0,'bradley',18,12),
};
const W = {
  tranw:xa(['gepard','gepard'],['burke','lcs'],10,8),
  cb90:duel('cb90',0,'lcs',18,7), gepard:duel('gepard',0,'burke',27,6,{ gun:'rocket' }), gepardgun:duel('gepard',0,'lcs',22,8,{ gun:'naval' }), palma:duel('gepard',0,'apache',22,8,{ gun:'burst' }),
  kilo:duel('kilo',0,'burke',22,8,{ gun:'torpedo' }), kalibr:duel('kilo',0,'bunker',30,6,{ gun:'cruise' }), lcs:duel('lcs',1,'cb90',20,8,{ gun:'naval' }), lcstor:duel('lcs',1,'gepard',18,7,{ gun:'torpedo' }),
  burke:duel('burke',1,'gepard',26,9,{ gun:'naval' }), sm2:duel('burke',1,'mi171',28,6,{ gun:'rocket' }), asroc:duel('burke',1,'gepard',22,6,{ gun:'torpedo' }), zumwalt:duel('zumwalt',1,'gepard',30,10,{ gun:'pulse' }), zumwaltgun:duel('zumwalt',1,'cb90',20,7,{ gun:'burst' }),
  bastion:duel('bastion',0,'burke',20,8,{ gun:'torpedo', more:POW }), bastionsam:duel('bastion',0,'apache',24,6,{ gun:'rocket', more:POW }), lbastionsam:duel('bastion',1,'mi171',24,6,{ gun:'rocket' }),
};
// Ảnh chồng: nhiều thời điểm của cùng một viên, máy quay đứng yên.
const chong = (kind, side, foe, dist, gap, o = {}) => ({ ...duel(kind,side,foe,dist,dist,o), solo:true, settle:200, wait:+(process.env.CHO ?? 60), at:Array.from({ length:26 },(_,i) => ({ tag:'qd-'+String.fromCharCode(97+i), tick:1+Math.round(i*gap*120), on:'mid', live:true, wide:dist*1.22+3, up:o.up ?? 1.5 })) });
Object.assign(L,{ qjdam:chong('f35',1,'t90',26,.085,{ gun:'bomb' }), qvuc2:chong('vuc2',0,'bradley',24,.13), qapache:chong('apache',1,'t90',20,.05,{ gun:'rocket' }), qsu30:chong('su30',0,'abrams',34,.08,{ gun:'rocket' }),
  qhimars:chong('himars',1,'t90',34,.1,{ up:6 }), qjavelin:chong('javelin',1,'t90',22,.08), qpth:chong('pth152',0,'bradley',34,.05,{ up:5 }), qsam:chong('sam',0,'apache',24,.06,{ up:3 }) });
Object.assign(W,{ qkalibr:chong('kilo',0,'bunker',30,.14,{ gun:'cruise', up:3 }), qgepard:chong('gepard',0,'burke',27,.07,{ gun:'rocket' }), qsm2:chong('burke',1,'mi171',28,.06,{ gun:'rocket', up:3 }) });
exports.BAY = { land:L, sea:W };
