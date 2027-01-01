const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, process.env.DEV || 'dev'), PORT = {};
const MIME = { html:'text/html', js:'text/javascript', css:'text/css', json:'application/json', webp:'image/webp', png:'image/png', svg:'image/svg+xml', glb:'model/gltf-binary', woff2:'font/woff2', wasm:'application/wasm' };
const serve = () => PORT.ready ??= new Promise(ok => {
  const h = http.createServer((q, r) => {
    let f = path.join(ROOT, path.normalize(decodeURIComponent(q.url.split('?')[0])));
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': MIME[path.extname(f).slice(1)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  h.listen(0, '127.0.0.1', () => { h.unref(); ok('http://127.0.0.1:' + h.address().port); });
});
const launch = () => chromium.launch({ args:['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
// m: màn đếm từ 0 · f: 'kc' | 'ld' · w, h: cỡ màn hình · lobby: dừng ở sảnh · talk: dừng ở hội thoại mở màn
exports.open = async ({ m = 0, f = 'kc', w = 844, h = 390, dpr = 1, lobby = false, talk = false } = {}) => {
  const url = await serve(), b = await launch();
  const c = await b.newContext({ viewport:{ width:w, height:h }, hasTouch:true, isMobile:true, deviceScaleFactor:dpr });
  await c.addInitScript(([m, f]) => {
    const d = new Date(), won = Array(m).fill(1);
    localStorage.setItem('ql2.awaken.advice.v1', [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-'));
    localStorage.getItem('ql2.awaken.career.v2') || localStorage.setItem('ql2.awaken.career.v2',
      JSON.stringify({ faction:f, stars:9999, researchVersion:2, saga:5, hailed:12, reach:{ kc:m, ld:m }, medals:{ kc:won, ld:won } }));
    // Cùng một hạt giống trận thì cùng cây cối, cùng chỗ trống: ảnh trước/sau trùng nền.
    Math.random = () => .4242;
    Element.prototype.requestFullscreen = () => Promise.reject(new Error('off'));
  }, [m, f]);
  await c.addInitScript(n => { window.__n = Object.fromEntries(n.split(',').filter(Boolean).map(k => { const [a,v] = k.split('='); return [a,v ? +v : 1]; })); }, (process.env.N || '')+',man='+m);
  const p = await c.newPage(); p.setDefaultTimeout(40000);
  p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', x => x.type() === 'error' && !/ERR_/.test(x.text()) && console.log('LOG', x.text().slice(0, 900)));
  const tap = name => p.getByRole('button', { name, exact:true }).first().click({ force:true }), wait = t => p.waitForTimeout(t);
  await p.goto(url); await wait(2500);
  await p.getByText('Giải trí', { exact:true }).last().click({ force:true }); await wait(1200);
  await tap('Chơi Mật Lệnh 317'); await wait(1500);
  const game = { b, p, tap, wait, run:(fn, a) => p.evaluate(fn, a), shot:name => p.screenshot({ path:name + '.png', timeout:60000 }) };
  if (lobby) return game;
  await p.locator(`button[aria-label^="Chương ${Math.floor(m / 5) + 1},"]`).click({ force:true }); await wait(300);
  await p.locator(`button[aria-label^="Màn ${m + 1},"]`).click({ force:true }); await wait(300);
  await tap('Vào trận'); await p.waitForSelector('.aw-talk, .aw-hud:not([hidden])', { timeout:90000 });
  if (talk) return game;
  if (await p.locator('.aw-skip').count()) await p.locator('.aw-skip').click({ force:true });
  await p.waitForSelector('.aw-hud:not([hidden])', { timeout:90000 }); await wait(1200);
  // Lấy Commander qua cây React: từ đây `cmd` và `cmd.b` (Battle) dùng được trong trang.
  await p.evaluate(() => {
    const n = document.querySelector('.aw-hud'), dig = q => { for (; q; q = q.sibling) { const hit = q.memoizedProps?.cmd ?? (q.child && dig(q.child)); if (hit) return hit; } };
    window.cmd = dig(n[Object.keys(n).find(k => k.startsWith('__reactFiber'))].child);
  });
  return game;
};
exports.serve = serve; exports.launch = launch;
