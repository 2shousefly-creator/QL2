// node dung.cjs f m seed giây : cho hai bot đánh rồi cất trận lại làm phim trường
globalThis.window=globalThis;window.matchMedia=()=>({matches:false});
require('./bo.cjs');const A=window.__A,P=require('./guong.cjs'),L=require('./luat.cjs');
const [f,m,seed,secs]=process.argv.slice(2).map((v,i)=>i?+v:v);window.__seedDice(seed);
const b=new A.Battle({...P.setupOf(A,f,m+1),seed}),t0=Date.now();for(const h of b.hqs)if(h)while(h.tier<5)A.raise(h,h.tier+1);b.grant=[3000,3000];
const step=L.make(A,P,b,{cash:150});
while(b.time<secs&&b.winner==null&&!b.secured&&Date.now()-t0<100000){step();b.effects.length=0;}
const fz=A.freeze(b),h=b.hqs[0];require('fs').writeFileSync(__dirname+`/${f}${m}.json`,JSON.stringify({battle:fz,view:{x:h.x,z:h.z,zoom:.42},groups:[]}));
const c=s=>Object.entries(b.actors.filter(a=>a.side===s).reduce((o,a)=>(o[a.kind]=(o[a.kind]||0)+1,o),{})).map(([k,v])=>k+v).join(' ');
console.log(f+m,b.field.biome,b.time.toFixed(0),'máy',(Date.now()-t0)/1000|0,'HQ',b.hqs.map(h=>[h.x|0,h.z|0]).join(' | '),'\n 0:',c(0),'\n 1:',c(1));
