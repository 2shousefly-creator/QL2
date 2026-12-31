module.exports={set:'kc89',dur:8.8,pre:2.6,warm:.6,seed:7,setup:()=>{drop(near(-10,0,95,a=>a.side<2));const s=put('scud',0,-44,0,R);
const K=[...army(0,-37,1,1,[['t90',4],['rifleman',10]]),...army(0,-52,0,1,[['shilka',3],['xcb01',4],['b41',8]])],M=[...army(0,-24,-15,1,[['t90',3],['b41',6],['xcb01',3]]),...army(0,0,-17,1,[['t90',2],['rifleman',8],['xtc02',3]])],D=[...army(1,40,-1,-1,[['abrams',5],['marine',12],['bradley',6],['javelin',9],['laser',3],['himars',3]])];
[...K,...M,...D].forEach(a=>a.noFire=true);go(M.slice(0,12),-14,-15);go(M.slice(12),4,-17);go(D,30,-1);b.step();api.besiege(b,s,{x:41,z:-1});return{s}},
speed:'t=>t<2.2?1.25:t<5.9?1.5:t<7.1?1.5:.9',
cue:"(t,S)=>{const f=b.flights.find(f=>f.kind==='scud');if(f)S.f=f;if(S.f&&!__say.st)__say.st=t;if(S.f&&b.time>=S.f.start+1.335&&!__say.ig)__say.ig=t;if(S.f&&b.time>=S.f.end&&!__say.im)__say.im=t;if(S.f&&b.time>S.f.end-.2)once('w',()=>{for(const a of near(41,-1,13,a=>a.side===1))a.hp=Math.min(a.hp,a.spec.hp*.3)});}",
cam:(t,S)=>{const home=path([[0,-45,0,1.5],[2.2,-44,-1.5,1.05]],t);if(!S.f)return home;const n=b.time+al/30,f=S.f,p=A.poised(f,n,1,A.rideLevel()),q=(n-f.start)/(f.end-f.start),k=ez((n-f.start-.5)/2.2);
const after=Math.max(0,n-f.end),lead=7*k*(1-ez((q-.75)/.25)),fx=q<1?p.x+lead:41,fz=q<1?p.z-p.y*A.TILT*.92:-1;const e=ez(after/.5);
return[lerp(home[0],q<1?fx:41,k),lerp(home[1],q<1?fz:-2,k),lerp(lerp(1.05,.62,k),.46,ez((q-.7)/.3))*(1-.12*ez(after/2))]}};
