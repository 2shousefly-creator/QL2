// node quay.cjs <cảnh> xem [bước] | full : quay bằng đúng máy quay của game
const lab=require('./lab.cjs'),fs=require('fs'),{spawn}=require('child_process');
const name=process.argv[2],full=process.argv[3]==='full',skip=full?1:+(process.argv[4]||20),shot=require('./canh/'+name+'.cjs');
(async()=>{const T0=Date.now(),W=full?1920:+(process.env.W||640),H=W*9/16,set=shot.set,[,f,m]=/(kc|ld)(\d+)/.exec(set);
 const g=await lab.open({m:+m,f,w:1920,h:1080,dpr:W/1920,seed:shot.seed||7,saved:fs.readFileSync('tran/'+set+'.json','utf8')});
 g.p.setDefaultTimeout(0);await g.run(require('./giup.cjs'));
 await g.p.evaluate(`__cine.reveal=true;for(const h of b.hqs)if(h)tough(h,20);${shot.ai?'':'quiet();'}moc();window.S=(${shot.setup||'()=>({})'})()||{};luat();window.C=(${shot.cam});window.V=(${shot.speed||'()=>1'});window.K=(${shot.cue||'()=>{}'});`);
 await g.p.evaluate(([p,w])=>{for(let i=0;i<p*30;i++){b.step();b.effects.length=0;}__shot=(n,r)=>{al=r*30;look(...C(0,S));};__quiet=false;__tick(1/30);__quiet=true;for(let i=0;i<w*30;i++)__tick(1/30);for(let i=0;i<14;i++){__tick(1/60);}},[shot.pre||0,shot.warm??1.5]);
 const N=Math.round(shot.dur*60),dir='khung/'+name;fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir,{recursive:true});
 let ff;if(full)ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate','60','-c:v','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','10','-pix_fmt','yuv420p','clip3/'+name+'.mp4']);
 let n=0;const t1=Date.now();
 for(let i=0;i<N;i++){const draw=i%skip===0;
  const data=await g.p.evaluate(([i,draw,q])=>{const t=i/60,dt=V(t)/60;window.__t=t;K(t,S);if(i%10===0)soat();__shot=(n,r)=>{al=r*30;look(...C(t,S));};__quiet=!draw;__tick(dt);if(!draw)return null;return document.querySelector('canvas').toDataURL('image/jpeg',q).slice(23);},[i,draw,full?.96:.85]);
  if(data){n++;const buf=Buffer.from(data,'base64');if(ff){if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r));}else fs.writeFileSync(dir+'/'+String(i).padStart(4,'0')+'.jpg',buf);}
  if(full&&i%60===0)fs.writeFileSync('clip3/'+name+'.txt',i+'/'+N+' '+((Date.now()-t1)/1000|0)+'s');}
 if(ff){ff.stdin.end();await new Promise(r=>ff.on('close',r));fs.writeFileSync('clip3/'+name+'.txt','xong '+N);}
 fs.writeFileSync('clip3/'+name+'.log.json',JSON.stringify(await g.run(()=>window.__log||[])));
 console.log(name,'QS',JSON.stringify(await g.run(()=>({cao:__max,tran:[b.cap(0),b.cap(1)],pham:[...__pham],bo:__bo}))),'mở',((t1-T0)/1000)|0,'s, hình',n,'mỗi hình',((Date.now()-t1)/n)|0,'ms',JSON.stringify(await g.run(()=>window.__say||null)).slice(0,1500));process.exit(0);
})().catch(e=>{console.log(name,'FAIL',e.message.slice(0,900));process.exit(1)});
