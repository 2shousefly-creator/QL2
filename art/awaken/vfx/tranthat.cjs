process.env.DEV = process.argv[2]; const [,,,out,m,f,w,h] = process.argv, lab = require('./lab.cjs');
(async () => { const g = await lab.open({ m:+m, f, w:+w, h:+h, dpr:2 }); const err = []; g.p.on('pageerror',e => err.push(e.message)); g.p.on('console',x => x.type() === 'error' && !/ERR_|403/.test(x.text()) && err.push(x.text().slice(0,300)));
  await g.run(() => { const b = cmd.b, F = b.field; cmd.paused = true; const sea = F.sea; let p = null;
    for (let r=0;r<150 && !p;r+=4) for (let k=0;k<24 && !p;k++) { const x = Math.cos(k*.262)*r*1.4, z = Math.sin(k*.262)*r*.6; if (Math.abs(x) > 190 || Math.abs(z) > 85) continue; let ok = true; for (let i=-20;i<=20;i+=5) for (let j=-14;j<=14;j+=7) if (sea ? !F.afloat(x+i,z+j) : F.afloat?.(x+i,z+j) || F.height(x+i,z+j) > .5) ok = false; if (ok) p = { x, z }; }
    p ??= { x:b.field.homes[0].x+30, z:b.field.homes[0].z }; window.P = p;
    const A = sea ? ['gepard','kilo','cb90','mi171','su30'] : ['t90','xcb01','shilka','pth152','b41','b41','rifleman','rifleman','mi171','su30'], B = sea ? ['burke','lcs','zumwalt','apache','f35'] : ['abrams','bradley','himars','javelin','javelin','marine','marine','apache','f35','ac130'];
    A.forEach((k,i) => { try { b.spawn(k,0,p.x-14-(i%3)*5,p.z-12+i*(sea ? 6 : 2.8)); } catch (e) { console.log(k,e.message); } }); B.forEach((k,i) => { try { b.spawn(k,1,p.x+14+(i%3)*5,p.z-12+i*(sea ? 6 : 2.8)); } catch {} });
    cmd.view.x = p.x; cmd.view.z = p.z; for (let i=0;i<20;i++) b.step(); cmd.paused = false; });
  let n = 0; for (let i=0;i<7;i++) { await g.wait(i ? 1600 : 500); await g.run(() => { cmd.view.x = P.x; cmd.view.z = P.z; }); await g.shot(`${out}-${n++}`); }
  const s = await g.run(() => ({ t:+cmd.b.time.toFixed(1), n:cmd.b.actors.length, dan:cmd.b.shots.length, biome:cmd.b.land?.field?.biome }));
  await g.p.reload(); await g.wait(2500); await g.p.getByText('Giải trí',{ exact:true }).last().click({ force:true }); await g.wait(1000); await g.tap('Chơi Mật Lệnh 317'); await g.wait(1200); let back = 'không thấy nút';
  const btn = g.p.getByRole('button',{ name:/Tiếp tục/i }).first(); if (await btn.count()) { await btn.click({ force:true }); await g.p.waitForSelector('.aw-hud:not([hidden])',{ timeout:40000 }); await g.wait(1500); await g.shot(`${out}-mo-lai`); back = 'mở lại được'; }
  console.log(out,JSON.stringify(s),back,'| lỗi:',err.length ? err.slice(0,4) : 'không'); await g.b.close(); })().catch(e => { console.log('HỎNG',e.message.slice(0,400)); process.exit(1); });
