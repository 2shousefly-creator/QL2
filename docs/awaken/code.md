# Awaken – code, luật nội bộ và save

Thư mục: `src/features/entertainment/awaken`. Lối vào: `EntertainmentHubScreen.tsx` tải lười `AwakenScreen.tsx`.

## Bản đồ module

| Mảng | File |
|---|---|
| Danh mục, chỉ số, tên gọi | `arsenal.ts` (nguồn duy nhất của mọi chỉ số), `mounts.ts` (vị trí miệng nòng) |
| Mô phỏng trận | `battle.ts` (Battle, Actor, Shot, bước cố định `STEP = 1/30` giây), `combat.ts` (bắn, sát thương, kỹ năng), `ballistics.ts`, `aviation.ts` |
| Đi lại | `navigation.ts` (đường đi), `contacts.ts` (va chạm, đội hình) |
| Tầm nhìn | `sight.ts`, `recon.ts`, `fog.ts`, `sightings.ts` |
| Chọn mục tiêu | `worth.ts`: tự tính vũ khí nào hợp với loại địch nào từ giáp, xuyên giáp, nhịp bắn, bán kính nổ |
| Chiến dịch | `journeys.ts` (100 màn mỗi phe), `campaign.ts` (dựng kế hoạch màn), `goals.ts` (loại mục tiêu), `objectives.ts` (mục tiêu có kịch bản), `lessons.ts` (màn dạy đơn vị), `rules.ts` (quân ban đầu, thắng thua, huy chương), `tempo.ts` (nhịp ~10 phút), `drops.ts` (thùng hàng), `legacy.ts` (chiến dịch cũ) |
| Cốt truyện | `story.ts` (nhân vật, cách đọc kịch bản), `story.kc.ts`, `story.ld.ts` |
| Bản đồ | `fields.ts` (bố cục), `biomes.ts` (rừng, đồng bằng, sa mạc, tuyết), `construction.ts` (lưới xây) |
| Máy chỉ huy | `steward.ts` (địch có căn cứ, chơi đúng luật người chơi), `tide.ts` (địch không có căn cứ), `onslaught.ts` (màn thủ), `enemy.ts`, `economy.ts`, `intel.ts` |
| Tiến độ và save | `career.ts`, `snapshot.ts`, `callup.ts` |
| Điều khiển và UI | `commander.ts` (mọi thao tác của người chơi), `Hud.tsx`, `QuickActions.tsx`, `Lobby.tsx`, `Management.tsx`, `Dialogue.tsx`, `Advice.tsx`, `awaken.css` |
| Hình ảnh | `scene.ts` (khung cảnh, ánh sáng), `terrain.ts`, `landscape.ts`, `foliage.ts`, `skins.ts`, `rig.ts`, `motion.ts`; hiệu ứng xem `asset-vfx.md` |

## Đơn vị đo và cách tính

- Bảng chỉ số ghi theo **ô** (`CELL = 3` mét, `world(n)` đổi ô ra mét), phát/phút, ô/phút. Khi chạy đã đổi hết sang mét và giây.
- `damage` là hỏa lực của **cả loạt**, chia đều cho `rounds` quả, mỗi quả cách nhau `gap` giây.
- Sát thương nằm trong `hurt()` (`combat.ts`): `lượng × 100 / (100 + giáp × (1 − xuyên giáp))`, sau đó mới tới các hiệu ứng riêng.
- `Math.random` trong `combat.ts` chỉ để rải điểm rơi, không phải tỷ lệ trúng.
- `suits()`/`reaches()` trong `worth.ts` thay cho hệ số khắc chế cũ. Đổi chỉ số là máy tự đổi cách chọn mục tiêu và cách mua quân.

## Danh sách quân theo ô (slot)

`ROSTER` có 15 ô mỗi phe: `Math.floor(ô / 3)` là nhóm (lính, xe quân sự, xe đặc biệt, máy bay, tàu), `ô % 3 + 1` là bậc. Riêng `group` của ô 10 (tiêm kích) là 4, tàu là 6, công trình là 5.

**Thay hoặc thêm đơn vị** thì phải rà các chỗ tra theo loại hoặc theo ô. `npm run build:web` không kiểm tra kiểu, nên thiếu một bảng vẫn build được:

- `arsenal.ts`: `ROSTER`, `SPECS`, `GIRTH`, `TALL`, `VIEW`, `CHARGES`
- `battle.ts` `SLEW` · `combat.ts` `PACE`, `ARC`, `RINGS`, `lofts` và các luật ghi thẳng tên loại · `ballistics.ts` `THRUST` · `navigation.ts` `BROAD` · `worth.ts` `FIXED`
- `motion.ts` `SHOVE`, `RAISE`, `SWING`, `HIGH`, `REST`, `STYLES`
- `effects.ts` `TRACERS`, `FUMES` · `missiles.ts` `MISSILES` · `scene.ts` `FLUES` · `skins.ts` `GARRISON`, `AXLES` · `wake.ts` · `showroom.ts` `FLEET`, `BEARINGS`
- Theo ô: `campaign.ts` `STYLES.roster`, `steward.ts`, `enemy.ts`, `objectives.ts` `SLOT`, `lessons.ts` `prey`; quân gác trong `rules.ts`
- `lessons.ts` `LESSONS`, `journeys.ts` (`star`, lời dẫn), kịch bản truyện nếu có nhắc tên
- `career.ts` `FORMER`: nối tên cũ sang tên mới để người chơi **không mất nghiên cứu**
- `pack.mjs`: `guards`, `troops`; model, `mounts.ts`, ảnh đại diện

## Nhiệm vụ và kịch bản

- Một màn trong `journeys.ts`: `[tên, bố cục, mục tiêu, kiểu chỉ huy, lời dẫn, kết quả, thêm?]`, phần thêm là khí hậu hoặc `{ biome, gear, raid, loose, star }`. `raid`: người chơi không có căn cứ. `loose`: địch không có căn cứ. 20 chương × 5 màn.
- Kịch bản: mỗi màn mở bằng `# …`, dòng `--` ngăn hội thoại mở màn với kết màn. Mỗi câu là `ai: lời`, thêm `/bộ-đồ` để đổi ảnh, `*` nói qua bộ đàm, `~` giấu mặt, `?` người lạ. **Kịch bản khớp với màn theo thứ tự**, chèn hay bỏ một khối là lệch hết các màn sau.
- Trong code màn đếm từ 0, trên giao diện từ 1.

## Save

**`career.ts` – tiến độ (`ql2.awaken.career.v2`)**

- `SAGA` (đang là 3) là số của cốt truyện. Save có số khác thì **chỉ huy chương và màn đã mở quay về đầu**; quân hàm, sao, nghiên cứu, số trận thắng giữ nguyên, tiến độ cũ cất trong `trail`. Chỉ tăng khi người dùng yêu cầu làm lại tiến độ.
- `FORMER` chuyển nghiên cứu từ tên đơn vị cũ sang mới. `archive` giữ dữ liệu của hệ nghiên cứu trước đó. Đừng xóa hai phần này.

**`snapshot.ts` – trận dở (`ql2.awaken.match.v1`)**

- Lưu trạng thái, không lưu chỉ số: chỉ số dựng lại từ bảng hiện tại và nghiên cứu, nên đổi cân bằng thì trận dở vẫn chơi tiếp được.
- Thêm trường vào `Actor`: đặt giá trị mặc định trong `laterState()` (`combat.ts`). Thêm trường vào `Battle`: đưa vào `plain` hoặc cả `freeze` lẫn `thaw`.
- Trường trỏ tới `Actor` khác phải theo đúng cách đóng gói sẵn có (lưu bằng số thứ tự). Làm xong thì thử: chơi, tải lại trang, bấm "Tiếp tục trận".
- `EDITION` (`campaign.ts`, đang là 10): save có số nhỏ hơn bị bỏ khi mở. Chỉ tăng khi trận cũ thật sự không chơi tiếp được (đổi bản đồ, đổi đơn vị).
- Trận thắng hoặc thua xong thì save trận bị xóa. Trận còn được tự lưu khi đang chơi và khi người chơi rời trang.

## UI

- Có hai bố cục trong `awaken.css`: ngang là gốc, dọc nằm trong `@media (orientation: portrait)`; sảnh và bảng nghiên cứu co theo `@container`. Sửa một bên phải xem bên kia.
- HUD vẽ lại mỗi 125 ms, còn cảnh 3D chạy tối đa 60 hình/giây. Thứ gì cần mượt thì đừng đặt trong React.
