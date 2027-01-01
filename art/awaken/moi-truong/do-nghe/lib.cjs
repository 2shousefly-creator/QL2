// open(m,f,opts) -> g with g.pic(name,{x,z,zoom|scale}), paused battle, no fog.
const lab = require('../lab.cjs'), fs = require('fs'), path = require('path');
exports.open = async (o = {}) => {
  const g = await lab.open({ m:0, f:'kc', w:1280, h:720, dpr:1.5, ...o });
  await g.run(() => {
    const { cmd } = window, F = window.__field, b = cmd.b, R = F.renderer; window.F = F; window.b = b;
    cmd.paused = true; F.relax = () => {}; b.enemy.beat = () => {}; b.winner = null;
    let clock = performance.now(); performance.now = () => clock; 
    let seed = 1; Math.random = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    window.see = () => { b.recon.mask.fill(255); b.recon.version++; };
    Object.defineProperty(cmd.view,'widest',{ get:() => .01, configurable:true });
    cmd.view.pan = function(x,z) { this.x = x; this.z = z; };
    const draw = R.render.bind(R); window.DRAW = draw; window.SHOOT = true;
    R.render = (s,c) => { if (window.SHOOT || R.getRenderTarget()) draw(s,c); };
    window.step = (n, each) => { window.SHOOT = false; for (let i=0;i<n;i++) { clock += 1000/30; b.effects.length = 0; b.step(); see(); each && each(i); F.render(b,1/30,0,[],null,null); } window.SHOOT = true; };
    window.put = (kind, side, x, z, o = {}) => { const a = b.spawn(kind, side, x, z); a.test = true; const yaw = o.yaw ?? (side ? -Math.PI/2 : Math.PI/2); a.yaw = a.oldYaw = a.aim = a.oldAim = yaw; if (a.spec.air && a.spec.group !== 4) a.lift = a.oldLift = o.lift ?? 0; if (o.hp) a.hp = a.spec.hp*o.hp; a.noFire = true; a.stance = 'silent'; if (o.tier) a.tier = o.tier; if (o.up != null) a.posture = o.up; return a; };
    window.look = (x,z,scale) => { const v = cmd.view; v.scale = scale; v.zoom = scale/(1.65*Math.min(v.width/21,v.height/17.4)); v.x = x; v.z = z; };
    window.snap = (q = .92) => { F.render(b,1/60,0,window.SEL ?? [],null,null); F.render(b,1/60,0,window.SEL ?? [],null,null); return R.domElement.toDataURL('image/jpeg',q); };
  });
  g.pic = async (name, x, z, scale, steps = 2) => { const s = await g.run(([x,z,scale,steps]) => { look(x,z,scale); step(steps); look(x,z,scale); return snap(); },[x,z,scale,steps]); fs.mkdirSync(path.dirname(name),{recursive:true}); fs.writeFileSync(name,Buffer.from(s.split(',')[1],'base64')); };
  return g;
};
