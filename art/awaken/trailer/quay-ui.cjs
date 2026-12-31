// node quay-ui.cjs g1|g2 [full|bước] : quay màn có giao diện, đồng hồ do ta giữ
const lab=require('./lab.cjs'),fs=require('fs'),{spawn}=require('child_process');const name=process.argv[2],full=process.argv[3]==='full',skip=full?1:+(process.argv[3]||15);
const {chromium}=require('playwright');
(async()=>{const shot=require('./canh/'+name+'.cjs');const set=shot.set&&/(kc|ld)(\d+)/.exec(shot.set);
 const g=await lab.open({m:set?+set[2]:99,f:'kc',w:960,h:540,dpr:full?2:1,lobby:!set,seed:7,saved:set?fs.readFileSync('tran/'+shot.set+'.json','utf8'):undefined});const p=g.p;p.setDefaultTimeout(0);
 if(set)await g.run(require('./giup.cjs'));
 if(shot.before)await shot.before(g);
 await p.evaluate(()=>{const W=window;let now=performance.now(),q=[];const raf=W.requestAnimationFrame.bind(W);performance.now=()=>now;W.requestAnimationFrame=f=>{q.push(f);return q.length+1e6;};
  W.__adv=(dt,tick)=>{now+=dt*1000;const l=q;q=[];if(tick)tick();for(const f of l)f(now);for(const a of document.getAnimations()){try{a.pause();a.currentTime=(+a.currentTime||0)+dt*1000;const e=a.effect.getComputedTiming();if(e.endTime!==Infinity&&a.currentTime>=e.endTime)a.finish();}catch{}}};
  W.requestAnimationFrame(()=>{});raf(()=>{for(const f of q.splice(0))f(now);});
  const d=document.createElement('div');d.id='tay';d.style.cssText='position:fixed;z-index:99999;width:44px;height:44px;margin:-22px;border-radius:50%;border:2px solid #fff;background:rgba(255,255,255,.28);box-shadow:0 0 14px rgba(255,255,255,.6);pointer-events:none;opacity:0;left:0;top:0';document.body.append(d);W.__tay=(x,y,o,s)=>{d.style.left=x+'px';d.style.top=y+'px';d.style.opacity=o;d.style.transform='scale('+s+')';};});
 if(shot.setup)await p.evaluate(`moc();window.S=(${shot.setup})();luat();cmd.refresh()`);
 const step=async(t,dt)=>p.evaluate(shot.tick?`(()=>{const t=${t},dt=${dt};window.__t=t;__adv(dt,()=>{(${shot.tick})(t,dt)});})()`:`(()=>{window.__t=${t};__adv(${dt})})()`);
 for(let i=0;i<(shot.pre||0)*30;i++)await step(-1,1/30);
 const N=Math.round(shot.dur*60),dir='uikh/'+name;fs.mkdirSync(dir,{recursive:true});let ff;if(full)ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate','60','-c:v','mjpeg','-i','-','-vf','scale=1920:1080','-c:v','libx264','-preset','veryfast','-crf','10','-pix_fmt','yuv420p','clip3/'+name+'.mp4']);
 const acts=shot.acts.map(a=>({t:a[0],q:a[1]}));let tap=null;const T0=Date.now();
 for(let i=0;i<N;i++){const t=i/60;
  for(const a of acts)if(!a.box&&t>=a.t-.28){a.box=typeof a.q==='function'?await a.q(p):await p.locator(a.q).first().boundingBox();if(!a.box){console.log('không thấy',a.q);a.box={x:0,y:0,width:0,height:0};a.done=1;}}
  const cur=acts.filter(a=>a.box&&t<a.t+.3).pop();
  if(cur){const x=cur.box.x+cur.box.width/2,y=cur.box.y+cur.box.height/2,k=t-cur.t;await p.evaluate(([x,y,o,s])=>__tay(x,y,o,s),[x,y,k<0?Math.min(1,(k+.28)*5):Math.max(0,1-k*3.6),k<0?1.5-Math.min(.6,(k+.28)*2.2):.9+k*1.6]);if(k>=0&&!cur.done){cur.done=1;await p.mouse.click(x,y);}}else await p.evaluate(()=>__tay(0,0,0,1));
  await step(t,1/60);
  if(i%skip)continue;const buf=await p.screenshot({type:'jpeg',quality:full?95:80,timeout:0,animations:'allow',caret:'initial'});
  if(ff){if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r));if(i%30===0)fs.writeFileSync('clip3/'+name+'.txt',i+'/'+N+' '+((Date.now()-T0)/1000|0)+'s');}else fs.writeFileSync(dir+'/'+String(i).padStart(4,'0')+'.jpg',buf);}
 if(ff){ff.stdin.end();await new Promise(r=>ff.on('close',r));fs.writeFileSync('clip3/'+name+'.txt','xong '+N);if(set)fs.writeFileSync('clip3/'+name+'.log.json',JSON.stringify(await g.run(()=>window.__log||[])));}
 if(set)console.log(await g.run(()=>{soat();return JSON.stringify({cao:__max,pham:[...__pham],bo:__bo})}));console.log(name,'xong',((Date.now()-T0)/N*skip|0),'ms/hình');process.exit(0);})().catch(e=>{console.log(name,'FAIL',e.message.slice(0,700));process.exit(1)});
