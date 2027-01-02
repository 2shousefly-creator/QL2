# Chơi thử Awaken trên trình duyệt đám mây

`AGENTS.md` cho phép **chơi và chụp ảnh** Awaken không cần hỏi. Đo cân bằng, mô phỏng, benchmark, lint, test thì **chỉ khi người dùng yêu cầu rõ**.

Công cụ dưới đây không nằm trong mã nguồn game. Chép vào thư mục nháp của phiên rồi chạy tại đó (`export S=<thư mục nháp>`). Playwright và Chromium có sẵn trong môi trường cloud.

## 1. Build bản để chơi thử

Không minify, để ngoài repo, gắn sẵn cảnh 3D vào `window.__field`:

```bash
cd /home/user/QL2 && npx vite build --config vite.web.config.ts --minify false --outDir $S/dev --emptyOutDir && sed -i "s/this.landscape = new Canyon/window.__field = this; this.landscape = new Canyon/" $(grep -l "this.landscape = new Canyon" $S/dev/build-assets/*.js)
```

## 2. `lab.cjs` – mở game, vào thẳng một màn

```js
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, 'dev'), PORT = {};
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
    Element.prototype.requestFullscreen = () => Promise.reject(new Error('off'));
  }, [m, f]);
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
```

Ví dụ – thả quân ra đánh nhau, tua 3 giây rồi chụp:

```js
const lab = require('./lab.cjs');
(async () => {
  const g = await lab.open({ m:0, f:'kc' });
  await g.run(() => {
    const { cmd } = window, { b } = cmd, h = b.field.homes[0];
    cmd.paused = true;
    const p = { x:h.x + 24, z:h.z };
    for (let i = 0; i < 3; i++) { b.spawn('t90', 0, p.x, p.z + i * 5); b.spawn('bradley', 1, p.x + 24, p.z + i * 5); }
    for (let i = 0; i < 90; i++) b.step();      // 1 bước = 1/30 giây
    cmd.view.x = p.x + 12; cmd.view.z = p.z; cmd.paused = false;
  });
  await g.wait(900); await g.shot('danh-thu'); await g.b.close();
})();
```

### `reel.cjs` – quay từng khung 1/30 giây

Máy cloud vẽ chậm nên ảnh chụp thường bỏ lỡ khoảnh khắc nổ. File này tự bước trận và vẽ từng khung, chụp thẳng từ canvas (không có HUD). Dùng khi chỉnh hiệu ứng.

`sub:2` vẽ hai khung mỗi bước trận (60 khung/giây) như máy thật. Cần cho đạn: đạn bay xong trong 0,05–0,12 s nên quay 30 khung/giây sẽ không thấy viên nào.

```js
// Quay từng khung 1/30 s của cảnh thật trong game, không phụ thuộc tốc độ máy.
const lab = require('./lab.cjs'), fs = require('fs');
exports.reel = async (name, { m = 0, f = 'kc', w = 960, h = 540, zoom, frames = 24, every = 1, warm = 0, sub = 1 }, setup) => {
  const g = await lab.open({ m, f, w, h });
  const info = await g.run(([src, zoom]) => {
    const { cmd } = window, F = window.__field; cmd.paused = true; F.relax = () => {};
    let t = performance.now(); performance.now = () => t; window.tick = () => { t += 1000/30; };
    if (zoom) cmd.view.updateZoom(zoom);
    window.log = (0, eval)('(' + src + ')')(cmd, cmd.b, F); return { biome:cmd.b.land.field.biome, log:window.log };
  }, [setup.toString(), zoom]);
  console.log(name, JSON.stringify(info));
  await g.wait(200);
  fs.mkdirSync(name, { recursive:true });
  for (let i = 0; i < warm + frames * every; i++) {
    const urls = await g.run(([shoot, i, sub]) => {
      const { cmd } = window, F = window.__field, b = cmd.b;
      window.tick(); b.effects.length = 0; b.step(); window.each && window.each(i, cmd, b, F);
      const pics = []; for (let k = 0; k < sub; k++) { F.render(b, 1/30/sub, k/30/sub, [], null, null); if (shoot) pics.push(F.renderer.domElement.toDataURL('image/jpeg', .92)); }
      return pics;
    }, [i >= warm && (i - warm) % every === 0, i, sub]);
    if (urls) urls.forEach((url, k) => fs.writeFileSync(`${name}/${String((i - warm) / every * sub + k).padStart(3, '0')}.jpg`, Buffer.from(url.split(',')[1], 'base64')));
  }
  await g.b.close();
};
```

```js
require('./reel.cjs').reel('xe-no', { m:35, w:640, h:360, zoom:.75, frames:45, every:2 }, (cmd, b) => {
  const h = b.field.homes[0], x = h.x + 26, z = h.z + 14;
  b.spawn('bradley', 1, x, z); cmd.view.x = x; cmd.view.z = z; b.step();
  const u = b.actors.filter(a => a.side === 1 && a.kind === 'bradley').at(-1);
  window.each = i => { if (i === 2) b.effects.push({ type:'ruin', x, z, y:1, side:1, size:u.radius, wreck:u }); };
}).then(() => process.exit(0));
```

```bash
ffmpeg -framerate 30 -i xe-no/%03d.jpg -vf "scale=480:-1,tile=6x8" -frames:v 1 xe-no.jpg
```

Màn 35 của Kháng Chiến là sa mạc trống, dễ nhìn. Muốn thử nhanh một ý thì chép `dev` sang thư mục khác rồi vá thẳng file JS đã build, khỏi đụng repo.

## 3. Xưởng chụp chân dung đơn vị

Ảnh đại diện đơn vị (`public/games/awaken/models/<phe>-<loại>.webp`, 224 px) là **model thật trong game chụp dưới đèn studio**, script Blender không làm ra. Đổi model thì chụp lại. Hai file sau dùng chung `lab.cjs`.

`chan-dung.ts`:

```ts
import * as T from 'three';
import { mannequin } from '@aw/showroom';
import { skylight } from '@aw/scene';
import { LOOKS } from '@aw/biomes';
import { profile } from '@aw/career';
import { loadSkin, skinMaterial } from '@aw/skins';
import { BoneStore, articulate, troupe } from '@aw/rig';
import { Puppet, memory } from '@aw/motion';
import { SPECS } from '@aw/arsenal';
const N = 720, canvas = document.createElement('canvas');
const r = new T.WebGLRenderer({ canvas, alpha:true, antialias:true, preserveDrawingBuffer:true });
r.setSize(N, N, false); r.setClearColor(0, 0); r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.25; r.shadowMap.enabled = true;
const sky = skylight(r, LOOKS.plains.dome), scene = new T.Scene();
const sun = new T.DirectionalLight(0xfff0d6, 3.6), rim = new T.DirectionalLight(0xbfe4ff, 1.6);
sun.position.set(-3.4, 5.4, 3.6); rim.position.set(4, 3, -4.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02;
Object.assign(sun.shadow.camera, { left:-2.4, right:2.4, top:2.4, bottom:-2.4, near:.5, far:16 });
scene.add(new T.HemisphereLight(0xf2f7ff, 0x6c5f4c, 1.5), sun, rim);
const cam = new T.PerspectiveCamera(22, 1, .1, 60); cam.position.set(0, .4 + Math.sin(.52) * 9, Math.cos(.52) * 9); cam.lookAt(0, .4, 0);
const bones = new BoneStore(), depth = articulate(new T.MeshDepthMaterial(), bones.map);
// Tàu dài nên được cắt sát hơn.
const ZOOM: Record<string, number> = { lcs:.74, burke:.86, cb90:.76, gepard:.95 };
// guard: bản màu hổ phách của quân trung lập · mode: 'rest' | 'aim' (nâng nòng vào xe) | 'sky' (ngắm máy bay)
(window as any).shoot = async (kind: any, faction: any, guard = false, turn = .68, mode = 'rest') => {
  const skin = await loadSkin(kind, faction), a: any = mannequin(kind, faction, profile(kind, {}, faction)); a.tier = 1; a.id = 2;
  const paint = skinMaterial(skin, (guard ? 2 : 0) as any, bones.map); paint.envMap = sky.texture; paint.envMapIntensity = .85;
  const crew = troupe(skin.geometry, paint, 1); crew.mesh.castShadow = crew.mesh.receiveShadow = true; crew.mesh.customDepthMaterial = depth; scene.add(crew.mesh);
  skin.geometry.computeBoundingSphere(); const ball = skin.geometry.boundingSphere!, s = 1.36 / ball.radius;
  const puppet = new Puppet(skin.rig, kind, skin.ends), m = memory(); let head = 0;
  const foe = (k: 'bradley' | 'apache', z: number) => ({ ...a, kind:k, spec:SPECS[k], z });
  a.target = mode === 'aim' ? foe('bradley', 30) : mode === 'sky' ? foe('apache', 22) : null; a.posture = mode === 'aim' ? 1 : 0;
  for (let i = 0; i < 120; i++) head = puppet.pose(a, m, 0, 0, { now:3 + i / 30, yaw:0, aim:0, fit:1, dying:0 });
  bones.begin(); const base = bones.reserve(puppet.rig.bones.length); puppet.arm.write(bones.buffer, base); bones.upload();
  const o = new T.Object3D(); o.rotation.y = turn + head; o.scale.setScalar(s); o.position.y = .4 - ball.center.y * s; o.updateMatrix();
  crew.mesh.setMatrixAt(0, o.matrix); crew.mesh.setColorAt(0, new T.Color(1, 1, 1)); crew.mesh.instanceMatrix.needsUpdate = true;
  crew.address.setX(0, base); crew.address.needsUpdate = true; crew.mesh.count = 1;
  r.render(scene, cam); scene.remove(crew.mesh);
  const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d')!; x.drawImage(canvas, 0, 0);
  const d = x.getImageData(0, 0, N, N).data; let l = N, t = N, R = 0, b = 0;
  for (let i = 0; i < N * N; i++) if (d[i * 4 + 3] > 40) { const u = i % N, v = i / N | 0; l = Math.min(l, u); R = Math.max(R, u); t = Math.min(t, v); b = Math.max(b, v); }
  const size = Math.max(R - l, b - t) * 1.05 / (ZOOM[kind] ?? 1), out = document.createElement('canvas'); out.width = out.height = 224;
  const y = out.getContext('2d')!; y.imageSmoothingQuality = 'high'; y.drawImage(c, (l + R - size) / 2, (t + b - size) / 2, size, size, 0, 0, 224, 224);
  return out.toDataURL('image/webp', .86);
};
(window as any).okay = 1;
```

`chan-dung.cjs`:

```js
const lab = require('./lab.cjs'), fs = require('fs');
(async () => {
  const b = await lab.launch(), p = await b.newPage(), url = await lab.serve(); p.setDefaultTimeout(90000); p.on('pageerror', e => console.log('ERR', e.message));
  await p.route('**/xuong.html', r => r.fulfill({ contentType:'text/html', body:'<script type=module src=/xuong.js></script>' }));
  await p.route('**/xuong.js', r => r.fulfill({ contentType:'text/javascript', body:fs.readFileSync('chan-dung.js', 'utf8') }));
  await p.goto(url + '/xuong.html'); await p.waitForFunction(() => window.okay); fs.mkdirSync('anh', { recursive:true });
  for (const [kind, faction, guard, turn, mode] of JSON.parse(process.argv[2])) {
    const data = await p.evaluate(a => window.shoot(...a), [kind, faction, guard ?? false, turn ?? .68, mode ?? 'rest']);
    fs.writeFileSync(`anh/${faction}-${kind}${guard ? '-guard' : ''}.webp`, Buffer.from(data.split(',')[1], 'base64')); console.log(faction, kind);
  }
  await b.close();
})();
```

```bash
cd $S && NODE_PATH=/home/user/QL2/node_modules /home/user/QL2/node_modules/.bin/esbuild chan-dung.ts --bundle --format=esm --alias:@aw=/home/user/QL2/src/features/entertainment/awaken --outfile=chan-dung.js && node chan-dung.cjs '[["t90","kc"],["b41","kc",true]]'
```

Tham số của bộ ảnh đang dùng (chụp lại đúng tham số thì ra ảnh trùng khít):

- `aim`: rifleman, b41, sapper, marine, javelin, seal, pth152, himars · `sky`: shilka, laser · còn lại `rest`.
- `turn` khác 0.68: javelin −0.5 · marine 0.5 · ac130 0.7 · su30 và f35 0.75.
- Thêm bản `-guard` cho sáu loại lính gác trung lập: marine, b41, xcb01, abrams, shilka, mi171 (`GARRISON` trong `skins.ts`).

## 4. Chạy trận không cần trình duyệt

Chỉ khi người dùng yêu cầu đo cân bằng hoặc độ khó. `Battle` không phụ thuộc trình duyệt:

```ts
import { Battle } from '@aw/battle';
import { EDITION } from '@aw/campaign';
const b = new Battle({ mission:11, seed:7, faction:'kc', rank:0, research:{}, edition:EDITION } as never);
b.enemy.think = () => {}; // máy đứng yên
// b.spawn(loại, phe, x, z) · b.command(quân, { x, z }) · b.step() · xóa b.effects sau mỗi bước cho nhẹ
```

```bash
cd $S && /home/user/QL2/node_modules/.bin/esbuild do.ts --bundle --platform=node --format=cjs --alias:@aw=/home/user/QL2/src/features/entertainment/awaken --loader:.webp=empty --outfile=do.cjs && node do.cjs
```

Đấu tay đôi thì đổi bên rồi lấy trung bình, và cho hai phía cùng số tiền hoặc cùng QS.

**Đo nhịp trận và độ khó** (cách dùng ở V4.6):

- Gói mỗi bản thành một file `.cjs` (lấy bản cũ bằng `git worktree`), chạy cùng danh sách màn, cùng một người chơi mẫu. Người chơi mẫu là chính bộ não của bot (`Enemy`) điều khiển phe 0 qua một lớp đảo phe. Mỗi trận 20–80 giây máy, chạy 4 luồng.
- Hai bộ não ngang tài hiếm khi phân thắng bại trong 18 phút, nên so tiền kiếm được, quân còn lại và áp lực địch từng phút, đừng so tỉ lệ thắng. **Không suy ra được một người thật thắng ở phút mấy.**
- Sửa bot thì cho bot mới đấu bot cũ ít nhất 8 màn, đổi bên. Từng thay đổi thử riêng rồi phải thử lại khi ghép: ở V4.6 hai thay đổi tốt riêng lẻ ghép vào lại yếu đi 30%.
- Thêm một lượt người chơi **ngồi yên**: xem địch có tự ra đánh không. Nhờ vậy mới phát hiện hạm đội nằm im trong cảng.

**Cho hai bộ não đấu nhau** (làm ở V5.6, đồ nghề trong `art/awaken/moi-truong/do-nghe/dau`, sửa `/duong/dan/nhap` trước khi dùng):

- `dung.mjs <ra.cjs> <bot phía 0> <bot phía 1>` gói hai bộ não vào một trận: bộ não phía 0 được đảo phe bằng cách thay chữ (`swap`). Sửa tên hàm hay thêm chỗ dùng `homes[0]`, `side === 1` theo kiểu mới trong bộ não thì phải xem lại `swap`, nếu không phía 0 đánh nhầm chính nó mà không báo lỗi.
- `giai.sh` cho bot mới đấu bot cũ; `dao.sh` cho bot mới gặp chính nó, mỗi trận chơi hai lần: xuôi và đổi chỗ hai căn cứ (`DAO=1`). `tk.py`, `tkdao.py`, `tk69.py` cộng kết quả. `doixung.ts` kiểm map có đối xứng không.
- **Đo bot ở màn giữ cứ điểm** (V5.6.4): `VAO=giu.ts node dung.mjs <ra.cjs> <bot cũ> <bot mới>` rồi `giu.sh` chạy cả 12 màn loại này, `sogiu.py` so hai lượt. Kiểu `yen` tặng người chơi đủ cờ rồi ngồi yên, `giu` là người chơi chỉ lo chiếm và giữ cờ. Thêm `SOI=1` để in từng lần bot ra quân: nó tưởng địch mạnh bao nhiêu và thật ra là bao nhiêu.
- **Đo bot ở mọi loại nhiệm vụ** (V5.7): `VAO=man.ts node dung.mjs <ra.cjs> <bot làm người chơi> <bot cần đo>` rồi `quet.sh <ra.cjs> <kết-quả.txt> 15 1` chạy cả 200 màn. Người chơi mẫu là một bộ não cố định, biết làm nhiệm vụ của màn; `NAO=40` là tay khá, `NAO=8` là người mới. `so.py <cũ> <mới>` so từng màn, `SOI=1` in từng đòn bot tung ra.
- `tungphut.sh <nhãn> <cấp> <phút>` cho bot trong repo đấu bot cũ 8 trận ngắn rồi in từng phút: quân, quân đã mất, cấp HQ, cờ, tiền thừa. Chỉnh bot thì nhìn bảng này trước, nhanh và chỉ thẳng chỗ hỏng. `MAPS="atoll:plains fjord:snow"` để đổi map; chạy riêng một trận với `TRAN=1` thì in mỗi đòn lớn ra quân gì, tưởng địch mạnh bao nhiêu, còn lại bao nhiêu.
- **Đo bot đánh thủy** (V5.8): `bien.sh <nhãn> <cấp> <phút> "islands:plains atoll:plains" <số hạt>` cho bot trong repo (`MOI`) đấu bot cũ (`CU`), đổi cả phe lẫn chỗ ngồi; `kqb.py <thư mục>` in lại kết quả. `nabo.sh <nhãn> <bot phòng thủ> <phút> <số tàu>` cho một hạm đội của người chơi áp sát bờ bắn HQ của bot, xem nó giữ được không (`SOI=1` in từng giây). `mt.ts` cho hai đội tàu, máy bay cùng giá đấu nhau ngoài khơi, bảng `DUEL` trong `navy.ts` lấy từ đó.
- **Đo bot đánh trên không** (V5.9): `VAO=bay.ts node dung.mjs <ra.cjs> <bot làm người chơi> <bot cần đo>` như `man.ts`, thêm phần thống kê trực thăng và tiêm kích hai bên (mua, mất, gây được, số chuyến, chết vì gì); `bay.py <kết-quả.txt>` in ra từng màn. `san.sh <tên>` chép game trong repo ra bản riêng, gắn móc đếm sát thương rồi dựng `bay_<tên>.cjs`. `nhieuhat.sh <tên> "kc:35 ld:43" "1 2 3 4" 13` chạy nhiều hạt giống, `nh.py <tên>…` gộp lại. Một hạt giống mỗi màn thì nhiễu quá lớn, cùng một bản mà lệch tới 10% số màn thắng: so hai bản phải từ 4 hạt giống trở lên.
- **Đo trực thăng của bot** (V5.10): `ttt.sh "<bản…>" "1 2 3"` chạy 13 màn có trực thăng; `tt.py <bản>…` in mua, mất, gây được, đang làm gì lúc gây và lúc chết (lính gác cứ điểm trung lập tính riêng, nếu không số gây bị thổi lên); `ttl.py` tách màn bắn rơi máy bay ra khỏi màn thường, `ttm.py` in từng màn. `TT=1` in hoàn cảnh từng chiếc chết. `yenb.sh "<bản…>" "kc:82 ld:69"` cho người chơi ngồi yên: bot khôn quá hóa nhát thì nhìn ở đây mới thấy, phép đo thường không lộ ra. Sửa bot xong phải chạy cả `NAO=8` ở các màn bắn rơi máy bay đầu (`nhieuhat.sh`, 16 phút, rồi `gom.py <thư mục> <bản>…`): có bản với người chơi trung bình thì y hệt mà người mới thì kéo dài hẳn ra.
- Nhìn **phần sức còn lại** (`sức`, 50 là cân) trước, tỉ lệ thắng sau: 40 trận thì tỉ lệ thắng còn lệch ±8%, phần sức chỉ ±1,5.
- Phải đổi chỗ căn cứ mới biết lệch do map hay do chỗ ngồi: hai bộ não nghĩ lần lượt trong cùng một nhịp (phía 1 trước), và game xử lý phía 0 trước ở vài chỗ.

- Đo chỉ số: cho hai nhóm **cùng tổng giá** đánh nhau ở bãi trống không có công trình, bản cũ và bản mới cùng một chỗ, so phần giá trị còn lại. Bãi trống đã dùng (số màn từ 1, phe Kháng Chiến): màn 1 quanh (−58, −84), màn 10 quanh (−22, −72); biển: màn 25 quanh (134, 36), màn 88 quanh (−76, 12).

## Bẫy đã gặp

- `cmd.look` nhận **một điểm** `{ x, z }`. Gọi `cmd.look(x, z)` thì góc nhìn thành rỗng, chiến trường đen kịt mà không báo lỗi.
- Vòng lặp game **dừng hẳn** khi `cmd.paused`. Đặt `paused = true` ở một lần gọi rồi `false` ở lần gọi sau thì trận đứng im mãi: hoặc bật lại ngay trong cùng một `g.run`, hoặc đừng tạm dừng, hoặc bấm nút Tiếp tục.
- Mức zoom được nhớ giữa các trận (`ql2.awaken.view.v1`), nên hai lần chụp có thể khác khung hình.
- Muốn xem cảnh nằm ngoài tầm nhìn: `cmd.b.recon.mask.fill(255)` trước mỗi khung.
- Mỗi lệnh chỉ nên chạy khoảng 1 phút, tối đa 2–3 trình duyệt cùng lúc; nhiều hơn là hết giờ chờ.
- Đồ họa chạy bằng phần mềm (SwiftShader): **đừng kết luận FPS** từ đây, chỉ so tương đối hai bản trên cùng máy.
- Muốn giết đơn vị thì gây sát thương bằng `hurt` hoặc để quân bắn; đặt `hp = 0` sẽ bỏ qua cảnh chết và luật thắng thua.
- Chỉ số màn trong code đếm từ 0, trên giao diện từ 1.
- Proxy chặn site thật và máy chủ push: lỗi mạng tới hai nơi đó khi chơi thử là bình thường.
- Nên xem cả ngang (844×390, 667×331) lẫn dọc (390×844, 375×620), và cả hai phe.
