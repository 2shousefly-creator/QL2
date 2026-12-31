module.exports={set:'kc74',dur:14.6,pre:.4,warm:.2,seed:7,setup:()=>{drop(near(45,0,80,a=>a.side<2));const s=all(0,'super')[0];s.build=0;s.armed=true;s.cooldown=.03;
const M=[...army(0,-92,-20,1,[['t90',3],['rifleman',6],['xcb01',3]]),...army(0,-52,-32,1,[['t90',3],['b41',6],['shilka',2]]),...army(0,-8,-22,1,[['xtc02',3],['t90',2],['rifleman',5]])],K=army(0,40,2,1,[['t90',4],['xcb01',3],['rifleman',7],['b41',6]]),D=army(1,66,2,-1,[['abrams',5],['bradley',6],['marine',12],['javelin',9],['laser',3],['himars',4]]);
tough([...K,...D],6);go(M,40,-24);go(K,58,2);go(D,46,2);b.step();b.step();const X={x:58,z:2};S0=s;s.cooldown=0;const e=api.cast(b,s,X);__say.e=e;return{s,c:s.cast,X}},
speed:'t=>t<1?1.5:t<6.5?1.2:t<8.6?.75:t<11?.5:.95',
cue:"(t,S)=>{if(!S.s.cast&&!__say.no){__say.no=t;for(const a of near(S.X.x,S.X.z,40,a=>a.side<2))a.hp=Math.min(a.hp,a.spec.hp*.1);}if(S.s.cast)__say.w=+A.poseOf(S.s,S.c,b.time).y.toFixed(1);}",
cam:(t,S)=>{const n=b.time+al/30,p=A.poseOf(S.s,S.c,n),T=A.airtime(S.s,S.c),u=n-(S.c.end-T),q=Math.max(0,Math.min(1,u/T)),z0=1.5;
const k=ez((u-.6)/2.2),after=Math.max(0,n-S.c.end);const hx=S.s.x+1,hz=S.s.z+.5-Math.min(p.y,6)*.3;
const end=ez((q-.8)/.2),B=ez(after/1.2),lead=4*k*(1-ez((q-.7)/.3)),fx=lerp(p.x+lead,S.X.x+2,after?B:0),fz=lerp(p.z-p.y*A.TILT*.9,S.X.z-3,after?B:0);
let zoom=1.45*Math.pow(.5/1.45,ez((u+.3)/3.4));zoom=zoom*Math.pow(.36/.5,end);if(after)zoom=.36*Math.pow(.21/.36,ez(after/4.2));
if(after&&!S.fin)S.fin=1;return[lerp(hx,after?lerp(S.X.x,S.X.x+2,B):fx,k),lerp(hz,after?lerp(S.X.z,S.X.z-3,B):fz,k),zoom]}};
