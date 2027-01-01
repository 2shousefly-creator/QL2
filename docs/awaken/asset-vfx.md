# Awaken – dựng model, hình ảnh và hiệu ứng

Mọi thứ do script tự dựng, không tải model có sẵn. Script nằm trong `art/awaken`, kết quả trong `public/games/awaken`. Công cụ **không** phải dependency của repo.

## Cài công cụ

Môi trường cloud "QL2 - Quân Lộ" có script tự cài sẵn vào `/opt/ql2`: `bv` (Blender), `gt` (gltf-transform), `nguoi/package/assets` (dữ liệu khuôn mặt). Có thư mục đó thì đứng ở thư mục nháp chạy `ln -s /opt/ql2/bv $S/bv; ln -s /opt/ql2/gt $S/gt`, rồi dùng các lệnh bên dưới như thường. Chưa có thì cài tay:

```bash
python3.13 -m venv $S/bv && $S/bv/bin/pip install -q bpy==5.3.1 numpy pillow scipy numba
```

```bash
mkdir -p $S/gt && cd $S/gt && npm init -y && npm i @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer sharp
```

Bản đã dùng: bpy 5.3.1 (Python 3.13), numpy 2.5, pillow 13, scipy 1.18, numba 0.68; gltf-transform 4.5, meshoptimizer 1.3, sharp 0.35. Chạy Python với `PYTHONDONTWRITEBYTECODE=1` để không sinh rác trong repo. Nướng model tối đa 3 cái cùng lúc.

## Model đơn vị và công trình

Mỗi model là một file `art/awaken/blender/<phe>_<loại>.py`. Thư viện chung:

- `kit.py` (vật liệu, khối cơ bản, nướng texture) · `forge.py` (model có xương)
- `trooper.py`, `kc_troops.py`, `ld_troops.py` (lính) · `kc_scud.py`, `ld_eagle.py` (xe tên lửa đạn đạo; tên lửa là khúc xương `load0-x` của chính model xe, lúc bay `scene.ts` vẽ riêng khúc đó) · `kc_fleet.py`, `ld_fleet.py` (phần xe) · `hulls.py` (tàu) · `kc_air.py` (máy bay)
- `yard.py`, `convoy.py`, `federation.py`, `ruins.py` (công trình, xe tải, phế tích) · `kc_objectives.py`, `ld_objectives.py <loại>` (công trình nhiệm vụ)
- `kc_super.py`, `ld_super.py` dựng bằng `forge.py` vì có xương (nắp hầm, cẩu, mâm phát). Đổi tên xương thì sửa `motion.ts`.
- `kc_airfield.py`, `ld_airfield.py` (Xưởng Máy Bay kèm hai đường băng): dời đường băng hay chỗ đậu thì sửa cả `aviation.ts`. `kc_power.py` (nhiệt điện hơi nước), `ld_power.py` (điện mặt trời); hơi và khói bốc ở `FLUES` trong `scene.ts`.

Trình tự:

1. **Xem trước**: `$S/bv/bin/python art/awaken/blender/kc_t90.py --preview --out=$S/xem` ra ảnh ba góc, khoảng 20 giây. Thêm `LIFT=<độ>` phía trước để nâng nòng, tìm chỗ nòng xuyên thân; `POSE='{"tên xương":[dx,dy,dz,ngẩng,xoay,nghiêng]}'` để đặt bất kỳ xương nào (nắp hầm, cần cẩu).
2. **Nướng**: cùng lệnh, bỏ `--preview` (`--fast` cho bản nháp), `--out=$S/ra`.
3. **Đóng gói**, chạy từ `$S/gt` vì script tìm thư viện ở thư mục hiện tại: `node <repo>/art/awaken/blender/pack.mjs $S/ra <repo>/public/games/awaken/models`
4. **Miệng nòng**: `node <repo>/art/awaken/blender/mounts.mjs <repo>/public/games/awaken/models <repo>/src/features/entertainment/awaken/mounts.ts`. Script viết lại **toàn bộ** phần `// Units.`, nên phải trỏ vào thư mục có đủ model, đừng trỏ vào thư mục chỉ có vài cái vừa nướng.
5. **Ảnh đại diện**: công trình có ảnh từ `kit.portrait` ngay lúc nướng; **đơn vị phải chụp bằng xưởng trong `choi-thu.md`**.
6. **Bản ít tam giác**: cũng từ `$S/gt`, `node <repo>/art/awaken/blender/lean.mjs <repo>/public/games/awaken/models` ra `lean.bin`. Chạy lại mỗi khi có model đổi.
7. Tăng `ART` trong `arsenal.ts`.

Quy ước:

- Trục game: x sang phải, y lên, **z về phía miệng nòng**. Texture: RGB là màu, alpha là độ nhám.
- `motion.ts` điều khiển theo **tên xương**: `body`, `turret`, `gun`, `w0…` (bánh), `beltL/R` (xích), `ring<vũ khí>`, `tier2…5` (chi tiết hiện dần theo cấp), và các xương người cho lính. Đổi tên là đứng hình.
- Miệng nòng là xương `m<vũ khí>-<ống>` (ví dụ `m0-0`), đặt bằng `mark()`; quả tên lửa nằm sẵn trên bệ là `load<vũ khí>-<ống>`. Hướng của `mark` chính là hướng tia lửa, tên lửa và khói.
- Tối đa 64 xương mỗi model.
- Muốn mỗi loại xe có màu sơn riêng: đặt `forge.state['tone']` trước khi import `kc_fleet`/`ld_fleet`.
- Trước khi sửa một model, xem ảnh các model cùng bậc của cả hai phe để không bị trùng dáng.

Script của 30 đơn vị trước V3.0 vẫn còn nhưng game không dùng:
kc_ armadillo, coyote, dragonfly, hawk, jaguar, leviathan, lynx, mammoth, octopus, orca, owl, piranha, porcupine, salamander, scorpion ·
ld_ apollo, ares, artemis, atlas, heimdall, horus, mars, neptune, njord, seraphim, triton, tyr, valkyrie, vulcan, zeus.

## Chân dung nhân vật

`art/awaken/blender/people`: mỗi nhân vật là một hàm trong `cast.py`; `gear.py` và `wardrobe.py` là trang phục. Khuôn mặt lấy dữ liệu MakeHuman trong gói npm **`ara3d-data` 1.4.0 (CC0)**, tải bằng `npm pack ara3d-data@1.4.0`.

```bash
cd $S/nguoi && $S/bv/bin/python <repo>/art/awaken/blender/people/cast.py <ara3d-data>/assets 480 600 72 moc thao
```

Ảnh ra ở `out/`. `people/web.py out <repo>/public/games/awaken/people` đổi sang webp nhưng đòi **đủ mọi nhân vật** trong `out/`. `echo.webp` làm riêng từ `iris.webp` bằng `art/awaken/people/echo.py`. Thay ảnh thì tăng số `?v=` trong `faceOf` (`story.ts`).

## Cây, đá, mặt đất

`nature.py --out=<thư mục> --biome=<jungle|plains|desert|snow> [--only=…] [--fast]` rồi `pack_nature.py <thư mục> public/games/awaken/nature/<biome>`. Đây là ảnh dò tia chụp **đúng góc máy quay và hướng nắng của game**, nên máy quay và mặt trời không đổi được nếu không render lại cả bốn khí hậu. `pack_nature.py --tiles` chỉ thay mặt đất; nhớ là người dùng muốn giữ nguyên nền hiện tại.

- Khí hậu thứ năm `que` (V5.6) có thêm ba tấm cây trồng `young`, `green`, `ripe` (`CROPS` trong `nature.ts`) và tấm đất ruộng `field`, dựng bằng `art/awaken/moi-truong/blender/nature_que.py` rồi ghép bằng `ghep.py`. Chỉ tải khi vào màn miền quê.
- Nhà quê đổ nát: `public/games/awaken/que/ruin-*.glb`, dựng bằng `lang.py` cùng thư mục.
- Chỉ đổi ảnh cây, đất thì tăng `ISSUE` trong `nature.ts` (đang là `ART+'.1'`), khỏi bắt người chơi tải lại mọi model. Đổi model thì vẫn phải tăng `ART`.

## Hiệu ứng cháy nổ

Tấm hoạt ảnh trong `public/games/awaken/vfx` dựng từ `art/awaken/vfx`:

- `volumes.py` (lửa, khói, nước), `shards.py` (tia lửa, đất văng): chạy từng loại `<loại> <số khung> <cỡ px> <thư mục npy>`, rồi `pack.py <thư mục npy> <thư mục ra>` ra `volumes.webp`, `impacts.webp`. Số khung, cỡ và vị trí phải khớp `BOOKS` trong `volumes.ts`. `pack.py` chỉ ghi tấm nào có **đủ mọi loại** trong thư mục npy. Lửa `blast`/`air` có múi nhờ cờ `LOBE` trong `volumes.py`.
- `scars.py <thư mục ra>`: vết cháy, hố bom trên đất.

Trong code:

| File | Việc |
|---|---|
| `effects.ts` | nổ, chớp đầu nòng, vệt đạn (`TRACERS`: mỗi vũ khí một kiểu, giữ `long` nhỏ; cách dựng ở `so-tay-hieu-ung.md`), khói lửa, kỹ năng |
| `missiles.ts` | `MISSILES`: mỗi bệ phóng một thân tên lửa, kích thước mét thật, kèm lửa và khói riêng. Mọi loại đều phải có lửa đuôi |
| `plumes.ts` | vệt khói là một dải liền chạy theo đường đã bay. Khói lửa của máy bay cũng dùng nó: miệng ống xả từng loại ở `ENGINES` (`scene.ts`), màu và độ dài ở `FUMES`, vẽ trong `thrust()` (`effects.ts`). Khói đạn của lính bậc 2, xe, máy bay, tàu đi qua `thinned()`: độ dài, độ trong và bề ngang theo nửa cỡ nòng (`bore` trong `TRACERS`, `girth` trong `MISSILES`), nên `size` ghi ở `FUMES` chỉ còn tác dụng với tháp và lô cốt |
| `cataclysm.ts`, `squall.ts`, `gale.ts`, `shockwave.ts`, `wasteland.ts` | siêu vũ khí: vụ nổ, sóng xung kích, tàn phá |
| `scars.ts`, `furrows.ts`, `rubble.ts` | vết trên đất, cày xới, đổ vỡ. `scars.ts` tô riêng cho tuyết và cát (`LOOSE`, `SNOW`), hình hố vẫn lấy từ cùng một tấm `scars.webp` |
| `prints.ts` | vết xích, vết lốp, dấu chân, vẽ hết trong một lệnh. `RUTS`: bề rộng và khoảng cách bánh đo từ model, `TONES`: màu từng khí hậu |

- Đất nào có `soil.loose` trong `biomes.ts` (tuyết, sa mạc) thì tự bắn tung tóe: `fountain()` khi nổ, `spurt()` khi trúng đạn (`effects.ts`).
- Hiệu ứng mới phải dùng lại hệ hạt và tấm hoạt ảnh sẵn có. Cả đội quân cùng loại vẽ trong một lệnh (`rig.ts`), đừng tạo mesh cho từng đơn vị.
- Nhiều quả nổ sát nhau thì ánh sáng được **chia ra** (`crowd` trong `burst`), nếu không cả loạt cháy thành một mảng trắng.
- Lúc siêu vũ khí nổ, máy nào tụt khung hình thì `relax()` trong `scene.ts` tự giảm độ nét của đám khói, rồi mới tới cả màn hình (`EASE`). Hiệu ứng nặng thêm vào thời điểm này phải tính cả máy yếu.
- Quân và đạn được phóng to nhẹ khi camera ở xa (`stature` trong `arsenal.ts`), nên kiểm tra cả lúc nhìn gần lẫn nhìn xa.

`art/awaken/prompts.md` chỉ là ghi chú của V0.1–V0.2. Trong các ảnh ở đó, game còn dùng mỗi `canyon.webp` (nền sảnh và màn hình tải).
