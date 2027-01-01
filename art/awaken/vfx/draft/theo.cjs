// node theo.cjs <out> <page> <scenes> : máy quay bám viên đạn. Ảnh gần ở nhiều thời điểm của đường bay, số đo từng viên.
const lab = require('./lab.cjs'), fs = require('fs'), path = require('path'), src = fs.readFileSync(path.join(__dirname,'quay.cjs'),'utf8');
const setup = src.slice(src.indexOf('function setup()'));
const [,, out, pageName, only = 'all'] = process.argv, { PAGES, BAY } = require('./canhbay.cjs');
(async () => {
  const pg = PAGES[pageName], all = BAY[pageName === 'sea' ? 'sea' : 'land'], names = Object.keys(all).filter(n => only === 'all' || only.split(',').includes(n));
  const g = await lab.open({ m:pg.m, f:pg.f, w:960, h:640, dpr:2 });
  await g.run(([s, w]) => { window.WATER = w; (0, eval)(s); }, [`(${setup})()`, !!pg.sea]);
  await g.run(more); fs.mkdirSync(out,{ recursive:true });
  const ways = {}, stat = {}, file = path.join(out,'bay-'+pageName+'.json');
  for (const n of names) {
    const s = all[n], t0 = Date.now();
    try {
      await g.run(([s, fn]) => window.begin(s, fn, null, [1]), [{ ...s, plot:s.plot ?? 2, set:undefined }, s.set.toString()]);
      const r = await g.run(s => window.chase(s), { ...s, set:undefined, ...(process.env.QD ? { at:[{ tag:'qd', after:0, wide:40 }] } : {}) });
      if (process.env.QD) { ways[n] = { far:r.far, way:r.way }; fs.writeFileSync(path.join(out,`way-${pageName}-${names[0]}.json`),JSON.stringify(ways)); console.log(n,r.far,r.way.length); continue; }
      for (const q of r.pics) fs.writeFileSync(path.join(out,`${n}-${q.tag}.jpg`), Buffer.from(q.pic.split(',')[1],'base64'));
      if (s.solo) fs.writeFileSync(path.join(out,`${n}-pos.json`),JSON.stringify(r.pics.map(q => [q.tag,q.u,q.v])));
      stat[n] = r.log; console.log(n, ((Date.now()-t0)/1000).toFixed(1)+'s', r.pics.map(q => q.tag+'@'+q.i).join(' '), r.note || '');
    } catch (e) { console.log(n,'LOI',e.message.slice(0,500)); }
  }
  let old = {}; try { old = JSON.parse(fs.readFileSync(file)); } catch {}
  fs.writeFileSync(file,JSON.stringify({ ...old, ...stat })); await g.b.close(); process.exit(0);
})();
function more() {
  const { cmd } = window, F = window.__field, b = cmd.b, R = F.renderer, V = F.vfx, T = Object.getPrototypeOf(R.render);
  const raw = Object.getPrototypeOf(R).render ? null : null;
  // Đo: mọi thứ hàm projectile vẽ cho một viên.
  let ink = null; const S = V.sprites, M = V.missiles;
  const line = S.line.bind(S), sd = S.draw.bind(S), md = M.draw.bind(M), pj = V.projectile.bind(V);
  S.line = (...a) => { if (ink) ink.lines.push({ s:a[0], long:+a[7].toFixed(2), wide:+a[8].toFixed(3), a:+a[10].toFixed(2), c:a[9].toString(16) }); return line(...a); };
  S.draw = (...a) => { if (ink && !ink.skip) ink.spots.push({ s:a[0], w:+a[4].toFixed(2), h:+a[5].toFixed(2), a:+a[8].toFixed(2) }); return sd(...a); };
  M.draw = (...a) => { if (ink) ink.body = { make:a[0], pace:+a[5].toFixed(1), grow:+a[6].toFixed(2), smear:a[8] ?? 3.8 }; return md(...a); };
  V.projectile = (s,...r) => { const mine = s === window.prey; if (mine) ink = { lines:[], spots:[] }; pj(s,...r); if (mine) { window.ink = ink; ink = null; } };
  window.snap = (x, y, z, wide) => {
    const cam = F.camera, keep = [cam.left,cam.right,cam.top,cam.bottom,cam.position.clone()], q = 1.55, c = Math.cos(Math.PI*.29), s = Math.sin(Math.PI*.29);
    cam.right = wide/2; cam.left = -wide/2; cam.top = wide/3; cam.bottom = -wide/3; cam.position.set(x,y+s*95,z+c*95); cam.updateProjectionMatrix();
    Object.getPrototypeOf(R); window.DRAW(F.scene,cam);
    const pic = R.domElement.toDataURL('image/jpeg',.93);
    [cam.left,cam.right,cam.top,cam.bottom] = keep; cam.position.copy(keep[4]); cam.updateProjectionMatrix(); return pic;
  };
  window.chase = s => {
    cmd.view.inView = () => true; if (s.solo) { const B = F.birds; if (B) { B.update = () => {}; for (const k of ['mesh','group','root','object']) if (B[k]) B[k].visible = false; if ('visible' in B) B.visible = false; } } const pics = [], way = [], log = [], want = [...s.at]; let start = null, goal = null, prey = null, zero = -1, note = '', lost = 0;
    const HZ = s.hz || 120, dt = 1/HZ, per = HZ/30; window.shoot0 = false;
    for (let i = 0; i < 2600 && want.length; i++) {
      if (i%per === 0) { CLOCK(1000/30); b.effects.length = 0; for (const a of b.actors) if (a.test) a.dark = false; b.step(); if (s.only) b.shots = b.shots.filter(q => q.source !== job.me || q.gun === s.gun); b.recon.mask.fill(255);
        if (s.solo && i < (s.wait ?? 75)*per) { const e = job.me; e.noFire = true; b.shots.length = 0; if (e.spec.group === 4) { e.pin ??= { x:e.x, z:e.z, yaw:e.yaw, energy:e.energy }; Object.assign(e,e.pin,{ oldX:e.pin.x, oldZ:e.pin.z, oldYaw:e.pin.yaw, aim:e.pin.yaw }); } } else if (s.solo && !prey) job.me.noFire = false;
        if (!prey) { prey = b.shots.find(q => q.source === job.me && (!s.gun || q.gun === s.gun) && (s.arm == null || q.arm === s.arm) && (!s.tube || q.tube === s.tube)); if (prey) { window.prey = prey; zero = i; start = { x:prey.source.x, y:prey.fromY, z:prey.source.z }; const g = prey.target ?? { x:prey.toX, z:prey.toZ }; goal = { x:g.x, z:g.z }; } } }
      if (s.solo && prey) { b.shots = b.shots.filter(q => q === prey); for (const a of b.actors) if (a.test && a !== prey.source) a.noFire = true; }
      F.render(b,dt,(i%per)/HZ,[],null,null);
      if (!prey) continue;
      const age = V.age(prey,(i%per)/HZ), long = prey.mode === 'guided' ? null : prey.duration, live = b.shots.includes(prey);
      const all = Math.hypot(goal.x-start.x,goal.z-start.z) || 1, ux = (goal.x-start.x)/all, uz = (goal.z-start.z)/all, far = (prey.x-start.x)*ux+(prey.z-start.z)*uz, t = far/all;
      if (live && age > 0) way.push([+((i-zero)/HZ).toFixed(3),+far.toFixed(2),+(prey.y-(b.field.height?.(prey.x,prey.z) ?? 0)).toFixed(2),+((prey.x-start.x)*uz-(prey.z-start.z)*ux).toFixed(2)]);
      if (live && window.ink) log.push({ i:i-zero, t:+t.toFixed(3), y:+prey.y.toFixed(2), ...window.ink });
      if (!live && !lost) lost = i;
      while (want.length) { const w = want[0];
        if (w.tick != null) { if (i-zero < w.tick) break; if (w.live && !live) { want.length = 0; break; } { const cx = (start.x+goal.x)/2, cy = w.up||0, cz = (start.z+goal.z)/2, c = Math.cos(Math.PI*.29), q = Math.sin(Math.PI*.29); pics.push({ tag:w.tag, i:i-zero, u:.5+(prey.x-cx)/w.wide, v:.5-((prey.y-cy)*c-(prey.z-cz)*q)/(w.wide*2/3), pic:window.snap(cx,cy,cz,w.wide) }); } want.shift(); continue; }
        const go = typeof w.t === 'number' ? live && age > 0 && t >= w.t || !live : lost && i >= lost+w.after*HZ;
        if (!go) break;
        if (typeof w.t === 'number' && !live) { want.shift(); note += ' mất '+w.tag; continue; }
        const e = w.on === 'gun' ? start : prey, d = w.back ?? 0;
        pics.push({ tag:w.tag, i:i-zero, pic:window.snap(e.x-ux*d,e.y+(w.up||0),e.z-uz*d,w.wide || s.near) }); want.shift();
      }
    }
    return { pics, way, far:+Math.hypot(goal.x-start.x,goal.z-start.z).toFixed(1), log:log.filter((_,i) => i%Math.max(1,Math.floor(log.length/12)) === 0).slice(0,14), note };
  };
}
