// node do.cjs <build> <mission> : shadow cost split, phone screen 844x390@2
process.env.DEV = process.argv[2]; const lib = require('./lib.cjs'); const [,,,m,zooms = '.42,.25,.9'] = process.argv;
(async () => { const g = await lib.open({ m:+m, f:'kc', w:844, h:390, dpr:2 });
  await g.run(() => { const R = F.renderer, gl = R.getContext(), S = window.ST = { on:false, sh:{d:0,t:0}, ma:{d:0,t:0} };
    for (const [n,k,inst] of [['drawElements',1,0],['drawArrays',2,0],['drawElementsInstanced',1,4],['drawArraysInstanced',2,3]]) { const o = gl[n].bind(gl); gl[n] = (...a) => { const c = S.on ? S.sh : S.ma; c.d++; c.t += a[k]/3*(inst ? a[inst] : 1); o(...a); }; }
    const sm = R.shadowMap, r = sm.render.bind(sm); sm.render = (...a) => { S.on = true; r(...a); S.on = false; };
    const px = new Uint8Array(4); window.time = n => { const t0 = Date.now(); for (let i=0;i<n;i++) { DRAW(F.scene,F.camera); } gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px); return (Date.now()-t0)/n; };
    window.bench = () => { const o = {}; F.render(b,1/60,0,[],null,null); S.sh.d=S.sh.t=S.ma.d=S.ma.t=0; DRAW(F.scene,F.camera); o.bong = {...S.sh}; o.anh = {...S.ma}; 
      const sm = R.shadowMap, planes = []; F.scene.traverse(q => { if (q.isMesh && q.material?.type === 'ShadowMaterial') planes.push(q); }); const casters = {}; 
      time(2); const med = f => { const l = [f(),f(),f()].sort((x,y)=>x-y); return l[1]; };
      o.full = med(() => time(3)); sm.autoUpdate = false; o.noShadowPass = med(() => time(3)); planes.forEach(p => p.visible = false); o.noPlane = med(() => time(3)); planes.forEach(p => p.visible = true);
      const fo = F.landscape.plants.mesh; fo.visible = false; o.noPlants = med(() => time(3)); fo.visible = true; sm.autoUpdate = true; 
      // who draws in the shadow map
      const list = []; F.scene.traverse(q => { if (q.isMesh && q.castShadow && q.visible) { const c = (q.geometry.index?.count ?? q.geometry.attributes.position.count)/3; const dr = q.geometry.drawRange.count; list.push([q.isInstancedMesh ? 'i' : 'm', Math.round(Math.min(c,dr/3)), q.count ?? 1]); } });
      o.casters = list.length; return o; }; });
  const P = await g.run(() => { const h = b.field.homes[0]; return { nha:[h.x+8,h.z], giua:[0,0] }; });
  for (const z of zooms.split(',')) for (const [n,[x,zz]] of Object.entries(P)) { const r = await g.run(([x,zz,z,n]) => { const v = cmd.view, sc = 1.65*z*Math.min(v.width/21,v.height/17.4); window.T0 ??= (() => { const h = b.field.homes[0]; const K=['rifleman','b41','sapper','xtc02','xcb01','t90','shilka','pth152','jammer']; for (let i=0;i<45;i++) put(K[i%9],0,h.x+12+(i%9)*4,h.z-9+Math.floor(i/9)*4.4); for (let i=0;i<45;i++) put(['marine','javelin','seal','jltv','bradley','abrams','laser','himars','c4isr'][i%9],1,-16+(i%9)*4,-9+Math.floor(i/9)*4.4); step(10); return 1; })(); look(x,zz,sc); step(1); look(x,zz,sc); return bench(); },[x,zz,+z,n]); console.log(m,z,n,JSON.stringify(r)); }
  await g.b.close(); process.exit(0); })();