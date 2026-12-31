module.exports=()=>{const W=window,b=W.__cmd.b,A=W.__A;W.b=b;W.A=A;W.cmd=W.__cmd;const v=W.view=cmd.view;b.grant=[9999,9999];
 W.hyp=Math.hypot;W.lerp=(a,b,t)=>a+(b-a)*t;W.ez=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};W.R=Math.PI/2;W.al=0;W.__log=[];W.__say={};
 W.look=(x,z,zoom)=>{v.x=x;v.z=z;v.zoom=zoom;v.scale=1.65*zoom*Math.min(v.width/21,v.height/17.4);};
 // máy quay theo mốc [t,x,z,zoom], chuyển mềm; e=0: đều
 W.path=(ks,t,e=1)=>{let i=0;while(i<ks.length-2&&t>=ks[i+1][0])i++;const a=ks[i],c=ks[i+1]||a;let k=c===a?0:Math.max(0,Math.min(1,(t-a[0])/(c[0]-a[0])));if(e)k=ez(k);return[lerp(a[1],c[1],k),lerp(a[2],c[2],k),a[3]*Math.pow(c[3]/a[3],k)];};
 W.at=a=>({x:a.oldX+(a.x-a.oldX)*al,z:a.oldZ+(a.z-a.oldZ)*al,yaw:a.oldYaw+(a.yaw-a.oldYaw)*al});
 W.all=(side,kind)=>b.actors.filter(a=>a.hp>0&&a.side===side&&(!kind||a.kind===kind));
 W.near=(x,z,r,f=()=>true)=>b.actors.filter(a=>a.hp>0&&hyp(a.x-x,a.z-z)<r&&f(a));
 W.drop=list=>{const s=new Set([].concat(list));b.actors=b.actors.filter(a=>!s.has(a));};
 W.put=(kind,side,x,z,yaw,more={})=>{const p=A.SPECS[kind].air||A.SPECS[kind].size?{x,z}:b.paths.of(kind).snap({x,z});const a=b.spawn(kind,side,p.x,p.z);if(yaw!=null)a.yaw=a.oldYaw=a.aim=a.oldAim=yaw;a.build=0;Object.assign(a,more);return a;};
 W.tough=(l,k)=>{for(const a of [].concat(l)){a.spec={...a.spec,hp:a.spec.hp*k};a.hp=a.spec.hp;}return l;};
 // một đạo quân: rows=[[loại,số],…] hàng đầu tiên đứng trước nhất; dir=1 nhìn sang phải
 W.army=(side,x,z,dir,rows,gap=1)=>{const o=[];let back=0;for(const [k,n] of rows){const r=A.SPECS[k].radius||1,w=Math.max(1.9,r*2+1.3)*gap;for(let i=0;i<n;i++){const q=((i*37)%7-3)*.22;o.push(put(k,side,x-dir*(back+q),z+(i-(n-1)/2)*w+q*.6,dir*R));}back+=Math.max(2.6,r*2+1.6)*gap;}return o;};
 W.go=(l,x,z,rush=false)=>{l=[].concat(l).filter(a=>a.hp>0);if(l.length)b.command(l,{x,z},null,rush);};
 W.hit=(l,t)=>b.command([].concat(l),{x:t.x,z:t.z},t,false);
 W.quiet=()=>{b.enemy.beat=()=>{};};
 W.once=(k,f)=>{if(!__say[k]){__say[k]=1;f();}};
 // các vật thể có thật quanh một điểm: để chọn chỗ quay đông đúc
 W.kho=(x,z,r)=>{const o={};for(const a of near(x,z,r))o[a.side+a.kind]=(o[a.side+a.kind]||0)+1;return o;};

 // luật quân số của game: mỗi phe không quá trần QS, mỗi loại không quá giới hạn, chỉ 1 trong 2 xe đặc biệt bậc 3
 W.moc=()=>{W.__old=new Set(b.actors);};
 const PAIR=[['scud','jammer'],['eagle','c4isr']];
 W.dem=s=>{let n=0;for(const a of b.actors)if(a.side===s&&a.hp>0){if(!a.guest)n+=a.spec.qs||0;for(const c of a.cargo||[])n+=c.spec.qs||0;}return n;};
 W.pham=s=>{const o=[],k={};for(const a of b.actors)if(a.side===s&&a.hp>0)k[a.kind]=(k[a.kind]||0)+1;for(const x in k)if(A.SPECS[x].limit&&k[x]>A.SPECS[x].limit)o.push(x+k[x]);for(const [x,y] of PAIR)if(k[x]&&k[y])o.push(x+'+'+y);if(b.reserved(s)>b.cap(s))o.push(b.reserved(s)+'/'+b.cap(s));if(dem(s)>b.cap(s))o.push('thật '+dem(s));return o;};
 W.luat=()=>{const mine=b.actors.filter(a=>!__old.has(a)&&a.side<2),c=mine.length?{x:mine.reduce((n,a)=>n+a.x,0)/mine.length,z:mine.reduce((n,a)=>n+a.z,0)/mine.length}:{x:0,z:0};W.__bo=0;
  for(const s of [0,1]){const kick=a=>{b.actors.splice(b.actors.indexOf(a),1);if(!__old.has(a))W.__bo++;};
   const own=()=>b.actors.filter(a=>a.side===s&&a.hp>0&&A.SPECS[a.kind].speed).sort((p,q)=>(__old.has(q)-__old.has(p))||hyp(q.x-c.x,q.z-c.z)-hyp(p.x-c.x,p.z-c.z));
   for(const [x,y] of PAIR){const has=k=>mine.some(a=>a.side===s&&a.kind===k),dropK=has(y)?x:y;if(all(s,x).length&&all(s,y).length)own().filter(a=>a.kind===dropK).forEach(kick);}
   for(const k of new Set(own().map(a=>a.kind))){const lim=A.SPECS[k].limit;if(lim)own().filter(a=>a.kind===k).slice(0,Math.max(0,all(s,k).length-lim)).forEach(kick);}
   b.armies[s].count=dem(s);let l=own().filter(a=>a.spec.qs&&!a.guest);while(b.reserved(s)>b.cap(s)&&l.length){kick(l.shift());b.armies[s].count=dem(s);}}
  W.__max=[0,0];W.__pham=new Set;};
 W.soat=()=>{for(const s of [0,1]){__max[s]=Math.max(__max[s],b.reserved(s));for(const x of pham(s))__pham.add(s+':'+x);}};
 const seen=new WeakSet;W.__after=B=>{for(const e of B.effects)if(!seen.has(e)){seen.add(e);__log.push([+(W.__t??-1).toFixed(3),e.type,e.gun||e.kind||'',+(e.size||0).toFixed(1),+((e.x-v.x)*v.scale/960).toFixed(2),+((e.z-v.z)*v.scale/540).toFixed(2),e.wreck?e.wreck.kind:'',+v.zoom.toFixed(2)]);}};
};
