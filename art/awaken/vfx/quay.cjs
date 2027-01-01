// node quay.cjs <out> <page: kc-desert|kc-sea> <scene names,...|all>   DEV=dev|sau
const lab = require('./lab.cjs'), fs = require('fs'), path = require('path');
const [,, out, pageName, only = 'all'] = process.argv, { PAGES } = require('./canh.cjs');
(async () => {
  const pg = PAGES[pageName], names = Object.keys(pg.scenes).filter(n => only === 'all' || only.split(',').includes(n));
  const g = await lab.open({ m:pg.m, f:pg.f, w:pg.w || 960, h:pg.h || 540, dpr:pg.dpr || 2 });
  await g.run(([src, w]) => { window.WATER = w; (0, eval)(src); }, [`(${setup.toString()})()`, !!pg.sea]);
  fs.mkdirSync(out, { recursive:true }); console.log('plots', await g.run(() => JSON.stringify(PLOTS)));
  const stat = {}, file = path.join(out,'so-do-'+pageName+'.json');
  for (const n of names) {
    const s = pg.scenes[n], t0 = Date.now();
    try {
      const info = await g.run(([s, fn, each, at]) => window.begin(s, fn, each, at), [{ ...s, plot:s.plot ?? Object.keys(pg.scenes).indexOf(n), set:undefined, each:undefined }, s.set?.toString(), s.each?.toString(), s.at]);
      let last = 0;
      for (;;) {
        const r = await g.run(() => window.advance());
        if (r.pic) fs.writeFileSync(path.join(out, `${n}-${String(r.at).padStart(3, '0')}.jpg`), Buffer.from(r.pic.split(',')[1], 'base64'));
        if (r.pic) (stat[n] ??= {})[r.at] = { left:r.left, right:r.right, n:r.n, layers:r.layers };
        if (r.done) { last = r; break; }
      }
      console.log(n, ((Date.now()-t0)/1000).toFixed(1)+'s', JSON.stringify(info), last.note || '');
    } catch (e) { console.log(n, 'LOI', e.message.slice(0, 600)); }
  }
  let old = {}; try { old = JSON.parse(fs.readFileSync(file)); } catch {}
  fs.writeFileSync(file,JSON.stringify({ ...old, ...stat })); await g.b.close(); process.exit(0);
})();
function setup() {
  const { cmd } = window, F = window.__field, b = cmd.b, R = F.renderer, WATER = 0, draw = R.render.bind(R), toTarget = () => R.getRenderTarget();
  cmd.paused = true; F.relax = () => {}; b.enemy.beat = () => {}; b.drops = b.drops; b.winner = null;
  let clock = performance.now(); performance.now = () => clock; window.CLOCK = ms => { clock += ms; }; window.DRAW = draw;
  let seed = 1; const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  Math.random = rnd;
  for (const r of [b.recon]) { const old = r.begin?.bind(r); }
  let plot = 0, job = null;
  const home = b.field.homes[0];
  b.actors = b.actors.filter(a => a.spec.size && a.side !== 2);
  window.lay = true;
  const see = () => { b.recon.mask.fill(255); };
  // The picture alone is what takes long, so only the frames wanted are drawn.
  let shoot = false; R.render = (scene, cam) => { if (shoot || toTarget() || job?.full) draw(scene, cam); };
  window.F = F; window.rnd = rnd;
  window.spotAt = n => { const list = window.PLOTS; return list[n % list.length]; };
  // Open flat ground, far from both bases.
  window.PLOTS = (() => { const g = b.paths.of('t90'), out = [], B = b.field, sea = window.WATER;
    for (let z = -84; z <= 84; z += 12) for (let x = -170; x <= 170; x += 12) {
      let ok = true;
      for (let dx = -21; ok && dx <= 21; dx += 3) for (let dz = -9; ok && dz <= 9; dz += 3) {
        const X = x+dx, Z = z+dz; if (sea ? !(B.bank(X,Z) < -4) : (!g.open(X,Z) || B.height(X,Z) > .02 || B.afloat(X,Z))) ok = false; }
      if (ok && !B.homes.some(h => Math.hypot(h.x-x,h.z-z) < 45) && !out.some(q => Math.abs(q.x-x) < 44 && Math.abs(q.z-z) < 20)) out.push({ x, z });
    } return out; })();
  const pad = Object.assign(document.createElement('canvas'),{ width:480, height:270 }), pen = pad.getContext('2d',{ willReadFrequently:true });
  const grab = () => { pen.drawImage(R.domElement,0,0,480,270); return pen.getImageData(0,0,480,270).data; };
  const measure = (a, c, from, to) => { let l=1e9,r=-1,t=1e9,b=-1,n=0; for (let y=0;y<270;y++) for (let x=from;x<to;x++) { const i=(y*480+x)*4; if (Math.abs(a[i]-c[i])+Math.abs(a[i+1]-c[i+1])+Math.abs(a[i+2]-c[i+2]) > 90) { n++; if(x<l)l=x; if(x>r)r=x; if(y<t)t=y; if(y>b)b=y; } } return n > 3 ? [r-l+1,b-t+1,n] : null; };
  let turnNo = 0;
  window.begin = (s, fn, each, at) => {
    seed = 7;
    b.actors = b.actors.filter(a => a.spec.size && !a.test); b.shots.length = 0; b.effects.length = 0; b.mines.length = 0; b.waves.length = 0; b.pulses.length = 0; b.flights.length = 0;
    for (const a of b.actors) a.noFire = true;
    const p = s.p ?? window.PLOTS[(s.plot ?? turnNo++) % window.PLOTS.length];
    F.wrecks.length = 0;
    // Let what is left of the scene before die down.
    shoot = false;
    for (let i = 0; i < (s.settle ?? 90); i++) { clock += 1000/30; b.effects.length = 0; b.step(); see(); F.render(b, 1/30, 0, [], null, null); }
    cmd.view.x = p.x + (s.dx ?? 0); cmd.view.z = p.z + (s.dz ?? 0);
    cmd.view.updateZoom(s.zoom ?? 1); cmd.view.x = p.x + (s.dx ?? 0); cmd.view.z = p.z + (s.dz ?? 0);
    job = { s, i:0, zero:null, at:[...at], full:s.full, each:each && (0, eval)('('+each+')') };
    const put = (kind, side, x, z, o = {}) => { const a = b.spawn(kind, side, p.x+x, p.z+z); a.test = true; const yaw = o.yaw ?? (side ? -Math.PI/2 : Math.PI/2); a.yaw = a.oldYaw = a.aim = a.oldAim = yaw; if (a.spec.air && a.spec.group !== 4) a.lift = a.oldLift = 0; if (o.hp) a.spec = { ...a.spec, hp:o.hp }, a.hp = o.hp; if (o.dummy) { a.noFire = true; a.stance = 'silent'; } if (o.hold) a.stance = 'hold'; if (o.tier) a.tier = o.tier; return a; };
    window.put = put; window.job = job; window.p0 = p;
    job.me = fn ? (0, eval)('('+fn+')')(cmd, b, F, put, p) : null;
    b.obstacles(); b.updateVision(); see();
    return { biome:b.land.field.biome, x:p.x, z:p.z, scale:+cmd.view.scale.toFixed(1) };
  };
  window.advance = () => {
    const { s } = job;
    for (let guard = 0; guard < 400; guard++) {
      const i = job.i++;
      if (i % 2 === 0) { clock += 1000/30; b.effects.length = 0; b.step(); see(); job.each && job.each(i/2, b, F, job, p0); 
        if (job.zero == null) { if (s.start != null ? i/2 >= s.start : b.effects.some(e => e.type === 'shot' && (!s.gun || e.gun === s.gun) && (s.arm == null || e.arm === s.arm))) job.zero = i; } }
      const t = job.zero == null ? -1 : i-job.zero, want = t >= 0 && t === job.at[0];
      shoot = want;
      F.render(b, 1/60, (i%2)/60, [], null, null);
      if (want) {
        const at = job.at.shift(), pic = R.domElement.toDataURL('image/jpeg', .93), full = grab();
        // Same moment without any fire, smoke or light: the difference is what the effect covers.
        const V = F.vfx, hide = []; F.scene.traverse(o => { const u = o.material?.uniforms; if (o.isMesh && o.visible && u && (u.sheet || u.atlas)) { o.visible = false; hide.push(o); } });
        draw(F.scene, F.camera); const bare = grab(); for (const o of hide) o.visible = true;
        const k = cmd.view.scale*2/4, half = [measure(full,bare,0,240),measure(full,bare,240,480)].map(b => b && [+(b[0]/k).toFixed(1),+(b[1]/k).toFixed(1),+(b[2]/k/k).toFixed(1)]);
        const vol = V.volumes.geo, at4 = vol.attributes.place.array; let area = 0; for (let i=0;i<vol.instanceCount;i++) area += (2*at4[i*4+3]*cmd.view.scale)**2;
        return { pic, at, done:!job.at.length, left:half[0], right:half[1], n:vol.instanceCount, layers:+(area/(960*540)).toFixed(2) };
      }
      if (i > (s.limit ?? 900)) return { done:true, note:'HET GIO '+JSON.stringify(b.actors.filter(a=>a.test).map(a=>[a.kind,a.side,a.x|0,a.z|0,a.target?.kind,a.line,a.reload,a.locked,a.stun,a.vision])), at:-1 };
    }
    return {};
  };
}
