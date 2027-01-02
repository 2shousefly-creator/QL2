# Awaken – code, luật nội bộ và save

Thư mục: `src/features/entertainment/awaken`. Lối vào: `EntertainmentHubScreen.tsx` tải lười `AwakenScreen.tsx`.

## Bản đồ module

| Mảng | File |
|---|---|
| Danh mục, chỉ số, tên gọi | `arsenal.ts` (nguồn duy nhất của mọi chỉ số), `mounts.ts` (vị trí miệng nòng) |
| Mô phỏng trận | `battle.ts` (Battle, Actor, Shot, bước cố định `STEP = 1/30` giây), `combat.ts` (bắn, sát thương, kỹ năng), `electronics.ts` (luật của C4ISR và Xe TCĐT), `launcher.ts` (Scud-B, Dark Eagle: dựng ống, phóng, trúng đích), `ballistic.ts` (đường bay của tên lửa đạn đạo), `ballistics.ts`, `aviation.ts` (tiêm kích: đậu, lăn bánh, cất hạ cánh), `patrol.ts` (Tuần Tra), `ropes.ts` (đu dây lên xuống trực thăng) |
| Đi lại | `navigation.ts` (đường đi), `contacts.ts` (va chạm, đội hình) |
| Tầm nhìn | `sight.ts`, `recon.ts`, `fog.ts`, `sightings.ts` |
| Chọn mục tiêu | `worth.ts`: tự tính vũ khí nào hợp với loại địch nào từ giáp, xuyên giáp, nhịp bắn, bán kính nổ |
| Chiến dịch | `journeys.ts` (100 màn mỗi phe), `campaign.ts` (dựng kế hoạch màn), `goals.ts` (loại mục tiêu), `objectives.ts` (mục tiêu có kịch bản), `lessons.ts` (màn dạy đơn vị), `rules.ts` (quân ban đầu, thắng thua, huy chương), `feats.ts` (sao thứ hai và thứ ba của từng màn), `tempo.ts` (nhịp ~10 phút), `drops.ts` (thùng hàng nhiệm vụ), `supplies.ts` (hòm tiếp tế ngẫu nhiên, không có ở màn đã có thùng hàng), `legacy.ts` (chiến dịch cũ) |
| Cốt truyện | `story.ts` (nhân vật, cách đọc kịch bản), `story.kc.ts`, `story.ld.ts` |
| Bản đồ | `fields.ts` (bố cục, núi, rừng, làng), `country.ts` (bốn map miền quê), `farmland.ts` (vẽ ruộng, mương, ao, vườn), `biomes.ts` (rừng, đồng bằng, sa mạc, tuyết), `construction.ts` (lưới xây) |
| Máy chỉ huy | `steward.ts` (địch có căn cứ, chơi đúng luật người chơi), `tide.ts` (địch không có căn cứ), `onslaught.ts` (màn thủ), `enemy.ts`, `economy.ts`, `intel.ts`; `wits.ts` (bot giỏi tới đâu ở từng màn: tốc độ tay, mắt, số xe trinh sát), `brains.ts` (chỉ huy riêng của từng màn: tính cách, cách mở trận, đòn ưa thích), `ploys.ts` (chọn đòn kế tiếp, nhớ đòn nào thắng đòn nào thua), `duty.ts` (giữ thứ người chơi phải phá), `navy.ts` (đánh thủy: so sức hai hạm đội, hạm đội lẻn tới bờ bắn HQ, giữ bờ nhà, thả thủy lôi), `sky.ts` (đánh trên không ở map có đất: nhớ tiêm kích người chơi đã lộ, cho tiêm kích đi săn theo tốp, chặn máy bay tới nhà, kéo trực thăng về chỗ có phòng không; quyết định khi nào phải lo phòng không, khi nào quân bộ đừng đi lẻ), `rotors.ts` (trực thăng của bot: chỗ đợi, đi săn theo tốp, vòng qua phòng không, theo quân bộ; không lưu vào save, mở trận dở thì tính lại), `raiders.ts` (dẫn quân của địch không có căn cứ), `hands.ts` (hàng chờ lệnh), `lookout.ts` (xe trinh sát, nhặt hòm), `drill.ts` (dồn hỏa lực, rút quân bị thương, né siêu vũ khí và tên lửa đạn đạo, trả đũa hoặc tránh kẻ bắn từ trong sương, đổi chỗ sau khi lộ), `bombard.ts` (đưa xe tên lửa lên, chọn mục tiêu), `warden.ts` (gác và cứu cứ điểm) |
| Tiến độ và save | `career.ts`, `snapshot.ts`, `callup.ts` |
| Điều khiển và UI | `commander.ts` (mọi thao tác của người chơi), `Hud.tsx`, `Tasks.tsx` (bảng Nhiệm Vụ), `QuickActions.tsx`, `Lobby.tsx`, `Insignia.tsx` (huy hiệu), `Promotion.tsx` (màn thăng hàm), `Management.tsx`, `Dialogue.tsx`, `Advice.tsx`, `awaken.css` |
| Hình ảnh | `scene.ts` (khung cảnh), `daylight.ts` (nắng, bóng, mây), `tiles.ts` (ô có bóng), `picture.ts` (mức hình ảnh), `terrain.ts`, `landscape.ts`, `foliage.ts`, `breeze.ts` (gió bẻ cây và bóng cây), `skins.ts`, `rig.ts`, `motion.ts`, `litter.ts` (hàng rào, đống rơm, giếng, phuy, lốp, bao cát, xác xe và cách chúng hỏng), `wires.ts` (cột điện), `haze.ts` (bụi, khói xác xe), `tether.ts` (dây thả quân), `cargo.ts` và `stash.ts` (thùng hàng, hòm tiếp tế, vòng chiếm), `showroom.ts` (model trong bảng nâng cấp); hiệu ứng xem `asset-vfx.md` |

## Máy chỉ huy: luật phải giữ

- `battle.step()` gọi `enemy.beat()` ở mọi nhịp. Suy nghĩ (`think`, `lead`, `explore`, `manage`) là **generator**, mỗi nhịp chỉ làm một đoạn rồi `yield`, nên không bao giờ dồn cả vòng vào một khung hình. Thêm việc nặng thì chia nhỏ theo cách đó.
- Mọi lệnh điều quân của bot đi qua `this.hands.order(...)`, mọi việc xây, nâng, đào tạo gọi `hands.tap(...)`. Đừng gọi thẳng `b.command` trong code của bot: như vậy bot sẽ ra lệnh hàng loạt như hack. Ngoại lệ là các đợt quân kịch bản của địch không có căn cứ trong `tide.ts` và `onslaught.ts`.
- Muốn bot khó hơn hay dễ hơn thì chỉnh `gradeOf()` (`career.ts`): trình độ 0–54 của từng màn, và `wits.ts` đổi trình độ đó thành tốc độ tay, mắt, cách tính. Không cho thêm tiền, máu hay sát thương. Trong code của bot thì hỏi `e.wits.grade`, đừng hỏi `b.plan.level`: `level` giờ chỉ còn dùng cho quân gác, quân đầu trận và cấp quân của các đợt tràn vào.
- **Bộ não từng màn** (`brains.ts`, V5.7): hai bảng `KC`, `LD`, mỗi màn một dòng, số màn đếm từ 0. Màn địch có căn cứ: `số tính-cách cách-mở-trận đòn đòn đòn…` (ưa nhất trước); màn địch không có căn cứ: `số tính-cách thói-quen…`. Thêm đòn mới thì thêm vào `Tactic` (`enemy.ts`) và vào **cuối** `TACTICS` (`ploys.ts`), vì save ghi theo thứ tự đó trong `clocks`.
- Bảng chỉ là sở thích, không phải kịch bản: `Ploys.choose()` cộng thêm những gì trinh sát thấy, kết quả các lần trước và trừ điểm đòn vừa dùng. Đòn nhỏ (`small`) chỉ được đưa ra khi có mục tiêu thật.
- `Duty.tend()` chạy ngay sau `defend`: ai nó giữ thì các việc khác không được gọi đi. `Raiders.lead()` là chỗ duy nhất dẫn quân đã vào trận của địch không có căn cứ; `tide.ts` và `onslaught.ts` chỉ lo gọi quân vào.
- `ready(a)` không tính công trình **đang xây**. Đếm "đã có chưa" thì phải dùng `alive(a)` hoặc `b.count()`. Nhầm chỗ này từng làm bot xây 3 Xưởng Xây Dựng liền trong 25 giây đầu.
- Nhịp chung của một trận nằm trong `tempoOf()` (`tempo.ts`), tính lại mỗi lần mở save nên sửa được mà không cần tăng `EDITION`. `drag` (1,4) là độ chậm của kinh tế từ V4.2: mọi mốc thời gian của địch không có căn cứ đều nhân với nó. Đổi thu nhập lần nữa thì đo lại rồi sửa số này trước.
- Tàu của bot chỉ ra khơi khi `reaches()` (`enemy.ts`) nói tới được. Từ lúc bản đồ rộng ra, HQ nằm quá xa mặt nước nên phải tính cả cảng dưới chân HQ; quên chỗ này là cả hạm đội nằm im trong cảng.
- **Ra lệnh cho tàu bắn một mục tiêu** (`focus`) thì nó dừng ngay khi vũ khí xa nhất với tới, pháo tầm ngắn im luôn và sát thương còn một nửa. Vì vậy `Navy` cho tàu chạy tới sát bờ trước (`close`), đủ tầm hết mới giao mục tiêu (`ready`). `navy.beat()` lo việc đó mỗi 5 nhịp, vì chờ vòng nghĩ kế tiếp là mất mấy giây.
- Map `islands`, `atoll`, `citadel` không có đường bộ (`b.paths.linked` là `false`): kinh tế chạy theo `COURSE` và `seafare()` trong `steward.ts`, không theo `LAND`. Đòn `'broadside'` và `shore()` (giữ bờ) chỉ dùng ở map có đường bộ.
- Bot thiếu chỗ thì `construct()` (`steward.ts`) xây thêm Xưởng Xây Dựng: món nào vừa không tìm được chỗ sẽ nằm trong `cramped`, và khi còn món như vậy thì xưởng đứng đầu danh sách. Xưởng mới xây xong thì xóa `cramped` để thử lại, chưa được mới xây xưởng nữa. Xưởng đầu tiên luôn xây trong vài chục giây đầu. Xưởng cạnh cảng không tính, vì nó chỉ mở vùng ở bờ nước.
- 60 giây đầu mọi việc nhanh gấp đôi: `b.haste` là hệ số đang chạy, `b.stage` là "tuổi" thật của căn cứ mà lịch xây của bot dựa vào. Cả hai tính từ `b.time` nên save không cần thêm trường nào. Đồng hồ trên màn hình hiện thẳng số giây công việc còn lại, nên nó tự chạy nhanh gấp đôi rồi tự chậm lại (V5.0).
- **Ghi chú về mặt đất** (`lay.ts`, V5.6): `study()` chạy chia nhỏ ở vòng suy nghĩ đầu tiên, tự tìm đèo và đầu cầu (`gates`), gò và mặt đê (`heights`), chỗ nấp trong rừng (`hides`), khe bị đá chặn (`plugs`). Map cũ và map mới dùng chung một cách, không phải ghi tay. Không lưu vào save.
- `intel.ts` chỉ trả về thứ bot **đã kịp nhận ra** (`notice` giây sau khi thấy). Đừng đọc thẳng danh sách quân của người chơi.
- `hands`, `lookout`, `drill` và vòng suy nghĩ đang dở **không lưu vào save**, mở lại trận thì dựng lại.
- Đổi cấp công trình thì dùng `raise(a, cấp)` (`combat.ts`), đừng gán `a.tier`: `raise` cộng luôn máu và giáp (`STURDY`). Save cũ không có cờ `sturdy` thì `thaw` tự cộng phần máu còn thiếu.
- Tầm nhìn là việc nặng nhất của mỗi nhịp: `step()` tính phe 0 ở nhịp 2, phe 1 ở nhịp 4 và ai thấy ai ở nhịp 0 của mỗi vòng 6 nhịp (`lightUp`, `discern`). `updateVision()` làm cả ba một lúc, chỉ gọi khi thật cần.
- Địa hình đổi (nhà sập, rừng cháy) thì không tính lại ngay: `chart()` là generator chạy dần qua nhiều nhịp, lưới xây để ô cần xem lại trong `stale`, đường đi tính tới đâu dùng tới đó với hạn mức mỗi nhịp (`navigation.ts`). Quân hỏi đường khi hết hạn mức thì chờ nhịp sau, vì vậy `ground.waypoint()` có thể trả `null` (V5.0).
- Tốc độ giương và hạ nòng lấy chung từ `hoist()` (`arsenal.ts`); tư thế quỳ, dựng bệ lấy từ `brace`, hai chiều bằng nhau.

- Nghiên cứu của bot: `spread()` (`career.ts`) chia đều `fund` của người chơi cho mọi thứ bot có, dùng hết. `fund` và `rank` nằm trong `setup` của trận nên mở lại trận vẫn y như cũ.

## Điện

- `DRAW` (mỗi công trình, mỗi cấp cần bao nhiêu), `HQ_RESERVE`, `LIMITS` nằm trong `arsenal.ts`. Hỏi công trình có đang chạy không thì dùng `running(a)`, đừng dùng `ready(a)` hay `!a.build`.
- Thiếu điện thì tắt từ cái xây sau cùng ngược lên. Trạng thái tắt được tính lại từ tổng điện, không phải thứ người chơi bấm.
- `energize()` chia điện theo `turn()`: đã xong, đang xây, chờ xây; cùng hạng thì cũ trước. Nhà chờ điện là `build === buildTime` và `dark`; điện dư sau khi trừ nhà lớn đang chờ thì dành cho nhà nhỏ.
- `Battle.grant` là điện cho thêm từng phe: chỉ khác 0 ở trận lưu trước V4.2, để điện tăng gấp đôi không làm căn cứ cũ tắt.
- Nền vừa bị phá nằm trong `grid.wreck()` (`construction.ts`), không lưu vào save. `destroy()` khóa `RUBBLE_TIME` giây, `demolish()` không khóa.

## Xưởng Máy Bay

- Vị trí hai đường băng, bốn làn và chỗ đậu trong `aviation.ts` (`STRIP`, `LANE`, `STAND_Z`) **phải khớp** với chỗ đặt đường băng và vạch sơn trong `kc_airfield.py`, `ld_airfield.py`. Sửa một bên là phải sửa bên kia.
- Mỗi chiếc giữ một làn riêng (`bay` 0–3), đậu thẳng hàng trước cửa xưởng, không ai chờ ai.

## Bản đồ sinh ra thế nào

- Nửa bề ngang `X = 230`, nửa bề dọc `Z = 114` (`arsenal.ts`). Lưới đi lại có hơn 65.535 ô, chỉ số ô phải là `Uint32Array`.
- 28 bố cục trong `layouts` (`fields.ts`) vẫn viết theo cỡ cũ 162×80. `widen()` kéo hai căn cứ ra cách tâm `OUT` và giãn mọi thứ ở giữa theo; bố cục nào cần khác thì ghi `out`. Sau đó mọi tọa độ mới nhân `SPREAD`. Đừng viết tọa độ thật vào bố cục.
- Thứ tự: đường (`pave`) → núi (`uplift`) → rừng (`grow`) → đồi, làng, xác xe (`furnish`). Cái sau tự né cái trước; `clips()` giữ trống căn cứ, đường, cứ điểm. Bản đồ cân bằng thì hai nửa tung cùng một bộ xúc xắc: thêm vật gì cũng phải đặt cả hai bên.
- Màn có biển: xưởng ban đầu phải có đủ mặt nước trong vùng xây (`base()` trong `rules.ts`), không đủ thì đặt sát bờ. Dời căn cứ hay `moorings` thì đếm lại chỗ đặt Xưởng Đóng Tàu và Tháp Nổi.
- Vùng xây của HQ là 2 ô quanh bốn phía (`RING`, `around()` trong `construction.ts`); `spec.zone` của HQ chỉ để báo là có vùng xây. `COURT` là khoảng 7×3 ô phía trước phải chừa trống lúc dàn quân đầu trận: khi đó `grid.ample` bật lên, cho đặt trong 19×19 ô quanh HQ nhưng cấm vào khoảng này.
- Cây vẽ thành một lưới duy nhất, xếp theo chiều sâu; `Foliage.show()` chỉ vẽ đoạn đang nằm trong khung hình.
- Đổi bản đồ là phải tăng `EDITION`, và **giữ cách dựng cũ cho số cũ**: từ V5.5 `Field` nhận `edition`, trận lưu từ `OLDEST` (đang là 13) trở lên vẫn mở được và chơi tiếp trên đúng bản đồ của nó. Code mới nằm sau `this.fresh` (`edition > 13`). Xúc xắc của số cũ phải tung y hệt: sửa `fields.ts` hay `landscape.ts` xong thì dựng cả 200 màn bằng số cũ ở hai bản code rồi so từng ô.
- Thứ chỉ là hình (cột điện `wires.ts`, hàng rào `litter.ts`, sân đất, thảm lá, đá) không nằm trong `EDITION`, trận cũ cũng thấy.
- **Số 15 (V5.6)**: bốn sơ đồ `steppe2`, `valleys2`, `corners2`, `narrows2` thay bốn sơ đồ cũ ngay trong `campaign.ts` (`FORMER` giữ tên cũ cho số 13, 14), 17 màn đổi sang khí hậu `que` (`MOVED`). Sơ đồ cũ còn trong `layouts` vì trận lưu dở cần, đừng xóa.
- **Ruộng** (`farmland.ts`) là nền đất, không phải vật đặt lên: đi qua được, xây được. Ruộng thấy rõ nước (`field.boggy`) thì xe chạy chậm còn 80% (`BOG` trong `battle.ts`), lính và máy bay bình thường. Thửa ruộng lấy từ tọa độ nên không lưu gì.
- **Con đê** (`dykes`) cao như gò: đứng trên bắn xa thêm, thân đê chặn đạn bắn thẳng, chỗ nào xe cũng leo được. `bulge()` làm méo sườn gò nhưng phải chừa quanh đường lên; V5.5 quên chỗ này nên 28 trên 1275 gò không leo được.
- **Đá chặn khe** (`field.plugs`): mỗi khe là một hàng `Ridge` phá được. Đạn lớn nổ gần làm mòn dần (`landscape.batter`), Bộc Phá và C4 đặt sát tảng đá (`battle.charge`, `beside`, `landscape.breach`) thì phá thông cả hàng một lần.

## Va chạm với vật thể (V5.6)

- Vật **chỉ là hình** (hàng rào, rơm, giếng, phuy, lốp, bao cát, cuộn cáp, cột điện, lúa, bụi cây) không nằm trong mô phỏng. `litter.ts` và `wires.ts` tự so với xe, lính, vụ nổ của khung hình rồi cho đổ; không lưu vào save, mở lại trận thì đứng lại như cũ.
- Cách hỏng nằm trong `FATES` (`litter.ts`): `under` là bị đè, `fire` là bị nổ; thiếu dòng nào là vật đó chịu được thứ đó. Mảnh văng và tiếng kêu theo `Debris`, ở `smash()` trong `effects.ts` và `audio.ts`.
- So bằng `covers(a,p)` (`arsenal.ts`): chân đế thật của thân xe, không phải vòng tròn. Lính vượt rào thì chỉ làm sập khúc rào đi qua.
- Vật **chắn đường** (cây non, trạm gác) nằm trong `landscape.ts` (`crush`, `outposts`): thay đổi được lưu như nhà và cây. Trạm gác vẽ bằng vật liệu nhớ qua sương mù như nhà cửa.

## Tầm nhìn

- Mọi quân nhìn 360 độ (V4.7), không còn bảng góc nhìn; `facing()` chỉ dùng cho quét hồng ngoại. `sightOf()` (`battle.ts`) là tầm nhìn lúc này, đừng đọc thẳng `spec.sight` khi hỏi "đang thấy bao xa".
- Hai câu hỏi khác nhau, đừng trộn (`sight.ts`): `eyes(a)` là thứ **chặn mắt** (không có công trình), `bars(a)` là thứ **chặn đạn bay thẳng** (có công trình).
- Bắn trúng thì lộ: mọi sát thương đi qua `wound()` (`combat.ts`), nó ghi `source.betrayed[phe bị trúng]`; `bared()` đúng trong `BARED` giây sau đó. Thêm vũ khí mới thì gọi `wound()`, đừng gọi thẳng `hurt()`, nếu không kẻ bắn không lộ. `expose()` chỉ còn nghĩa: ai đang soi sáng chỗ đó thì thấy ai vừa bắn.
- **Thấy** và **lộ** là hai bit khác nhau trong `a.vision`: `seenBy(a, phe)` là thấy thật, nhắm được; `shownTo(a, phe)` và `visible(a)` tính cả lộ, chỉ dùng để vẽ. Đòn đánh vùng hỏi `b.charted(p, phe)`, tức `explored` hoặc chỗ vừa lộ (`tips`).
- Hiệu ứng của địch trong sương: `Shot.open`, `Impact.open` chốt lúc bắn bằng `overt(a)`; không `open` thì chỉ vẽ phần nằm trong `b.glimpsed(p)`, vẽ tia thì bắt đầu từ `emerge()`. Thêm hiệu ứng mới mà quên `open` thì của địch sẽ bị ẩn trong sương. Viền sáng quanh kẻ bị lộ là `RIM` (`battle.ts`) và `glimpse.ts`.
- Trong bảng `SPECS`, quân có súng ghi `sight` là 0: `watchful()` tự điền tầm bắn xa nhất cộng `OUTLOOK`. Đổi tầm bắn là tầm nhìn đổi theo.
- `b.lit()` là đang sáng, `b.explored()` là đã từng thấy, `plain(b, hiệu ứng)` là hiệu ứng đó có được vẽ không.
- `PERISCOPE` là Kilo lúc lặn, `WOODS` là lính trong rừng; `a.wooded` được tính lại trong `discern`.
- `gains()` và `milestones()` (`career.ts`) viết chữ cho bảng nghiên cứu. Thêm chỉ số nâng cấp được thì thêm vào đó.

## Đơn vị đo và cách tính

- Tiêm kích (`aviation.ts`): có lệnh nhắm (`order.focus`) thì `targets()` chỉ trả đúng mục tiêu đó. Độ dài đoạn bay qua và độ rộng vòng quay lại là `OVERRUN`, `SWEEP`, `STEADY`.
- Tuần Tra: `patrol()` lập lộ trình, `keepRounds()` chạy mỗi 0,2 giây. `Battle.tours` là các lộ trình, `Actor.duty` nối quân với lộ trình bằng **số `id`**, cả hai có trong save. Giới hạn 3 ô nằm ở `LEASH`; mọi chỗ cho quân đuổi địch (`strays`, `vantage`, `engage` trong `battle.ts`, `targets` trong `aviation.ts`) đều phải hỏi `duty`. Thêm lệnh mới cho quân thì nhớ xóa `duty`. `Actor.patrol` là chuyện khác: tâm vòng lượn của máy bay.
- Bấm liền 2 lần nút gọi quân: `all()` trong `commander.ts` tính theo lúc ngón tay chạm (`e.timeStamp`), và thanh gọi quân đứng yên thêm 0,4 giây (`barStays`), nếu không lần chạm thứ hai rơi vào nút khác.
- Nút Tất Cả: `answers()` (`callup.ts`) quyết định ai được gọi. Nhóm `elite` không có nút riêng trên thanh gọi quân, lưu chung danh sách "đang tắt" nên save cũ mặc định là bật.
- Lộ trình mục tiêu: `survey()` (`objectives.ts`) dựng lại `Task.trails` mỗi 12 nhịp bằng `Ground.path()`, `indicators.ts` vẽ. Không nằm trong save.
- `level` của một màn chạy từ 0 tới 54 (`TOP` trong `campaign.ts`), **không phải số màn**; `index` trong `tempo.ts` chính là `level`. Màn 60 là khoảng 32, màn 80 khoảng 43.
- Bảng chỉ số ghi theo **ô** (`CELL = 3` mét, `world(n)` đổi ô ra mét), phát/phút, ô/phút. Khi chạy đã đổi hết sang mét và giây.
- Súng bắn nhanh (`rapid()` trong `career.ts`: `gun` là `burst` và biết đi) có nhánh Vũ Khí riêng (`automatic`). Đổi nhịp bắn hay mốc nâng cấp thì so lại `dps(profile(…))` ở các cấp 0, 3, 8, 13, 15.
- `damage` là hỏa lực của **cả loạt**, chia đều cho `rounds` quả, mỗi quả cách nhau `gap` giây.
- Sát thương nằm trong `hurt()` (`combat.ts`): `lượng × 100 / (100 + giáp × (1 − xuyên giáp))`, sau đó mới tới các hiệu ứng riêng.
- `Math.random` trong `combat.ts` chỉ để rải điểm rơi, không phải tỷ lệ trúng.
- Nhà đang xây chịu được 25% máu: `hurt()` chia sát thương cho `FRAME`, còn `a.hp` luôn tính theo nhà đã xong nên phần trăm tự giữ. Muốn biết còn chịu được bao nhiêu thì dùng `lifeOf(a)`, đừng đọc thẳng `a.hp`.
- Xe tên lửa đạn đạo: số nằm ở `launcher` trong `SPECS`, giờ giấc bay ở `ballistic.ts`. `Actor.siege` là lệnh phóng đang chờ, `Battle.flights` là tên lửa đang bay, cả hai có trong save. Hai xe loại trừ nhau bằng `RIVALS` (`arsenal.ts`) qua `unitLimit()`. Bước dựng ống dùng chung `posture` với pháo.
- Đạn bay (V5.3): tốc độ ở `SPEEDS`, `PACE`, `LAZY`; thứ chúi xuống đích từ trên không ở `DIVERS`, đường chúi là `bow()`, lấy độ cao bay chuẩn của loại máy bay chứ không lấy độ cao lúc đó (máy bay hạ cánh sẽ kéo tên lửa xuống theo). Kalibr dùng `COLD_BEND` nên `arch()` chuyển sang `cruise()`; `arc` của nó là **độ cao bay là là**, do `cruising()` đo đồi trên đường bay, không phải đỉnh vòng cung. Save cũ vẫn mở được, quả đang bay chỉ cao hơn một chút.
- C4ISR và Xe TCĐT (`electronics.ts`): số nằm ở `aura`, `tags`, `wave`, `surge` trong `SPECS`, mức tăng mỗi cấp ở `REFINE` (`career.ts`). Trên `Actor`: `ward`/`fury` tính lại mỗi lần `discern()`, `numbed`/`stun`/`tagged` là mốc thời gian. Sóng là `Battle.pulses`, trúng mỗi quân một lần. Khi tiến công, `flock()` (`battle.ts`) giữ C4ISR đứng giữa đồng đội đang bắn.
- Đo cân bằng hai xe: gộp `battle.ts` bằng esbuild rồi chạy trong Node, cho hai đội bằng tiền đánh nhau, tìm hệ số máu để hòa, thay xe bằng quân thường cùng giá rồi so. Đấu một trận đơn lẻ nhiễu quá, không kết luận được.
- `suits()`/`reaches()` trong `worth.ts` thay cho hệ số khắc chế cũ. Đổi chỉ số là máy tự đổi cách chọn mục tiêu và cách mua quân.

## Vẽ và bộ nhớ (V5.0)

- **Model ít tam giác** (`models/lean.bin`): chỉ là các danh sách tam giác khác trên cùng bộ đỉnh. `detail` trong `rig.ts` chọn bản nào lệch chưa tới một điểm ảnh, nên mắt không phân biệt được. Model sửa mà quên sinh lại file này thì game tự dùng bản đầy đủ cho model đó, vẫn đúng nhưng nặng hơn.
- **Không được để máy chuẩn bị shader giữa trận** (hình đứng một nhịp): `rehearse` trong `scene.ts` vẽ thử mọi thứ một lần lúc tải, `kindle()` vẽ một khung trống trước khung đầu để bóng nắng được chuẩn bị với đúng số đèn. Thêm vật liệu, hiệu ứng mới thì cho nó góp mặt ở đó. Số đèn trong cảnh không được đổi giữa trận.
- Vật liệu đổ bóng mặc định của three.js dùng chung, lúc có ảnh lúc không thì phải dựng lại giữa trận: đồi có `customDepthMaterial` riêng (`terrain.ts`).
- **Đặc Công nằm ngụy trang**: tư thế là `PRONE` trong `motion.ts` (biến nhớ `prone`), màu nền là `camouflage.ts`, dùng đúng đoạn shader của mặt đất (`turf` trong `terrain.ts`) nên sửa màu đất thì người tự theo. Chỉ là hình ảnh; ai thấy được Đặc Công do `discovery` trong `combat.ts` quyết định.
- **Điểm nâng cấp** (`fundOf` trong `career.ts`): tổng cần có (`WHOLE`) tự cộng từ bảng giá, nên thêm quân, đổi số bậc hay đổi giá thì điểm tự khớp lại, không phải sửa số. Hai phe phải có tổng bằng nhau, nếu không thì đổi phe sẽ đổi quỹ. Bậc cuối của mọi thứ phải mở được ở hàm cao nhất (`CEILING`).
- **Sân khấu ở bảng nâng cấp** (`showroom.ts`) bắn bằng chính code của trận, trên một trận giả (`range`) không được kiểm tra kiểu. Code bắn đạn cần thêm gì ở `Battle` thì phải thêm vào `range`: V4.7 và V5.0 quên nên khai hỏa là hình đứng. Giờ lỗi ở đó chỉ làm quân ngừng bắn và ghi ra console. Sửa `combat.ts` xong thì mở bảng nâng cấp xem vài quân bắn.
- `handOver()` (`skins.ts`) bỏ ảnh và đỉnh của model khỏi RAM sau khi đưa cho card đồ họa, `renewSkins()` tải lại từ kho của trình duyệt sau trận. Cần đọc đỉnh của model lúc đang đánh thì phải lấy trước bước này.

- **Sương mù và tầm nhìn chỉ tính lại chỗ vừa đổi** (V5.2.2), kết quả giống hệt cách tính cả bản đồ. `fog.ts` chia ô 8×8: ô nào của mặt nạ đổi thì mới làm mờ, hòa hình và vẽ lên radar. `sight.ts` có lưới thô (`leap()`) cho biết từ đây ít nhất bao xa mới có thứ chắn, nên tia nhìn nhảy qua đất trống. Sửa hai file này thì so từng byte với bản trước, đừng tin mắt.
- **Quân đã chết phải buông hết liên kết** (`letGo()` trong `combat.ts`): ngay lúc rời trận, và lần nữa sau 30 giây (`forget()` trong `battle.ts`). Trước V5.2.2 xác này trỏ tới xác kia, trận càng dài bộ nhớ và file lưu càng phình. Thêm trường trỏ tới `Actor` khác thì thêm luôn vào `letGo()`.
- **Mức hình ảnh** (V5.4, `picture.ts`): ba mức trong `LEVELS`, khác nhau ở số điểm ảnh, cỡ bản đồ bóng, mép bóng mềm, lốm đốm dưới tán, lượng bụi. `tune()` tự hạ khi nhịp khung hình chậm đều, thử lên lại sau một lúc và chờ lâu gấp 5 sau mỗi lần thử hỏng; máy bị khóa 30 hình/giây thì hạ không nhanh hơn nên nó trả lại mức Cao. Đổi mức không được đổi shader.
- **Bóng chỉ tô ở ô có bóng** (V5.4, `tiles.ts`): mặt đất chia ô 4 m, mỗi khung hình chỉ vẽ lớp bóng ở ô mà có thứ đổ bóng vào. Thêm vật đổ bóng mới mà quên báo (`cast`, `aloft`, `adopt`) thì **bóng của nó bị cụt theo ô vuông**. Tiêm kích lên quá `DAY` (`scene.ts`) được vẽ sau cùng và bị bỏ khỏi bản đồ bóng (`fading()`).
- **Ánh nắng chung** (`daylight.ts`): độ đậm của bóng (`SHADED`), bóng mây, bóng tán cây trên quân và nhà, mép nhòe của bóng máy bay. Mặt đất, cây, quân, nhà cùng đọc một bộ `DAYLIGHT`. Vật liệu mới đứng ngoài trời thì bọc bằng `shaded()`.
- **Gió** (V5.6.1, `breeze.ts`): `windAt(gốc, độ dẻo)` là một hàm dùng chung cho cây và bóng. Cây uốn trong fragment shader theo khoảng cách tới gốc (`YIELDING`), tấm ảnh chỉ trượt theo góc của nó. Bóng cây vẫn là ảnh tô sẵn; `swayMap` nhớ mỗi chỗ trên đất thuộc bóng cây nào, gốc ở đâu, nên **chỗ nào đọc kênh xanh của `guideMap` cũng phải qua `unswayed()`**, không thì bóng ở đó đứng im và lệch với xung quanh. Shader nền dùng `swings()` thay `sin` cho nhẹ. Đo V5.6.1: chậm hơn V5.6 khoảng 1,5% ở cảnh thường, 3,4% giữa rừng rậm.
- `landfall()` (`navigation.ts`) nhớ câu trả lời trong `shores`; địa hình hoặc công trình đổi là phải xóa (đang làm ở `rebuild` và `reform`).
- Nhà mới xây mà vây kín quân đứng giữa các nhà thì `contacts.rebuild` đưa họ ra ngoài (`pocket()` trong `navigation.ts`: khoảng dưới 240 ô, có nhà chắn, không lối ra). Trước V5.6 họ đứng kẹt tới hết trận.
- Hai bẫy kẹt xe khác đã vá ở V5.6: `shift()` không cho lách chéo giữa hai góc vật cản chạm nhau (bên kia có thể là ô cụt, đường đi không bao giờ tính qua đó); `formation()` chia chỗ đứng phải mở với **mọi** loại trong nhóm, không chỉ loại to nhất (xe bơi làm lính bị xếp chỗ dưới nước).

- **Bụi và khói của cảnh vật** ở `haze.ts`, chỉ chạy khi khói trong trận còn dưới 42% sức chứa, chia phần khi quá 12 xe cùng chạy. Khói súng, khói nổ vẫn ở `effects.ts`.
- **Tiếng nền** ở `ambience.ts`: mọi tiếng tự tổng hợp thành đoạn lặp, không có file. `scene.ts` `listen()` gọi 5 lần một giây; ngừng gọi (tạm dừng, rời trận) thì tự tắt dần. Không được báo nguồn tiếng của địch đang khuất (`visible(a)`).

## Danh sách quân theo ô (slot)

`ROSTER` có 16 ô mỗi phe, ô 15 là xe tên lửa đạn đạo (xe đặc biệt, bậc 3), nằm ngoài công thức sau. Bot và luật nhiệm vụ gọi quân theo số ô, đừng đổi chỗ trong `ROSTER`; danh sách cho người chơi xem dùng `LINEUP`. 15 ô đầu: `Math.floor(ô / 3)` là nhóm (lính, xe quân sự, xe đặc biệt, máy bay, tàu), `ô % 3 + 1` là bậc. Riêng `group` của ô 10 (tiêm kích) là 4, tàu là 6, công trình là 5.

**Thay hoặc thêm đơn vị** thì phải rà các chỗ tra theo loại hoặc theo ô. `npm run build:web` không kiểm tra kiểu, nên thiếu một bảng vẫn build được:

- `arsenal.ts`: `ROSTER`, `SPECS`, `GIRTH`, `TALL`, `CHARGES`
- `battle.ts` `SLEW` · `combat.ts` `PACE`, `ARC`, `RINGS`, `lofts` và các luật ghi thẳng tên loại · `ballistics.ts` `THRUST` · `navigation.ts` `BROAD` · `worth.ts` `FIXED`
- `motion.ts` `SHOVE`, `RAISE`, `SWING`, `HIGH`, `REST`, `STYLES`
- `arsenal.ts` `HEAVY` · `contacts.ts` `TURNING` · `prints.ts` `RUTS`, `FEET` · `effects.ts` `TRACERS`, `FUMES` · `missiles.ts` `MISSILES` · `scene.ts` `FLUES` · `skins.ts` `GARRISON`, `AXLES` · `wake.ts` · `showroom.ts` `BEARINGS`
- Bệ phóng siêu vũ khí: chuyển động nắp hầm, lò nạp nằm ở `motion.ts`, giờ giấc ở `warhead.ts`/`warheads.ts`, khói lửa sản xuất ở `effects.ts` (`enrich`, `accelerate`). Cả ba cùng tính theo tiến độ sản xuất, không có trạng thái riêng để lưu.
- Theo ô: `campaign.ts` `STYLES.roster`, `steward.ts`, `enemy.ts`, `objectives.ts` `SLOT`, `lessons.ts` `prey`; quân gác trong `rules.ts`
- `lessons.ts` `LESSONS`, `journeys.ts` (`star`, lời dẫn), kịch bản truyện nếu có nhắc tên
- Đổi tên đơn vị thì phải nối tên cũ sang tên mới trong `loadCareer()` (`career.ts`) để người chơi **không mất nghiên cứu**
- `pack.mjs`: `guards`, `troops`; model, `mounts.ts`, ảnh đại diện

## Nhiệm vụ và kịch bản

- Trong lời thoại, `@` là cách gọi người chơi theo quân hàm ("Thiếu tá", "Trung tướng"), `{a|b|c}` là ba cách nói khi người chơi là Úy, Tá, Tướng. Thay chữ lúc đọc kịch bản (`loadTalk`), theo quân hàm **lúc xem**, không phải lúc trận bắt đầu.
- Vừa lên hàm thì câu mở màn kế tiếp có một lời chúc (`CHEERS`), chỉ một lần cho mỗi hàm (`hailed` trong save).
- Sao thứ hai, thứ ba: `featsOf` trong `feats.ts` tự chọn theo loại mục tiêu, bố cục và bài học của màn. Không thêm loại nào đo thời gian.
- Một màn trong `journeys.ts`: `[tên, bố cục, mục tiêu, kiểu chỉ huy, lời dẫn, kết quả, thêm?]`, phần thêm là khí hậu hoặc `{ biome, gear, raid, loose, star }`. `raid`: người chơi không có căn cứ. `loose`: địch không có căn cứ. 20 chương × 5 màn.
- Kịch bản: mỗi màn mở bằng `# …`, dòng `--` ngăn hội thoại mở màn với kết màn. Mỗi câu là `ai: lời`, thêm `/bộ-đồ` để đổi ảnh, `*` nói qua bộ đàm, `~` giấu mặt, `?` người lạ. **Kịch bản khớp với màn theo thứ tự**, chèn hay bỏ một khối là lệch hết các màn sau.
- Trong code màn đếm từ 0, trên giao diện từ 1.

## Save

**`career.ts` – tiến độ (`ql2.awaken.career.v2`)**

- `SAGA` (đang là 5). Save có số khác thì **về lại từ đầu**: sao, quân hàm, nghiên cứu, huy chương, màn đã mở (người dùng yêu cầu ở V3.1 và V4.0). Phe đang chọn và số trận giữ nguyên; toàn bộ thứ bị reset cất trong `trail`, không đọc lại. Chỉ tăng khi người dùng yêu cầu làm lại tiến độ.
- `hailed`: quân hàm cuối cùng đã được nhân vật chúc mừng.
- `trail` và `archive` giữ dữ liệu cũ. Đừng xóa.

**`snapshot.ts` – trận dở (`ql2.awaken.match.v1`)**

- Lưu trạng thái, không lưu chỉ số: chỉ số dựng lại từ bảng hiện tại và nghiên cứu, nên đổi cân bằng thì trận dở vẫn chơi tiếp được.
- Thêm trường vào `Actor`: đặt giá trị mặc định trong `laterState()` (`combat.ts`). Thêm trường vào `Battle`: đưa vào `plain` hoặc cả `freeze` lẫn `thaw`.
- Cờ `whole` (V4.2): trận lưu trước đó còn tính nhà đang xây bằng 20% máu, `thaw` tự cộng phần thiếu.
- Trường trỏ tới `Actor` khác phải theo đúng cách đóng gói sẵn có (lưu bằng số thứ tự). Làm xong thì thử: chơi, tải lại trang, bấm "Tiếp tục trận".
- `EDITION` (`campaign.ts`, đang là 15) là số của trận mới; `OLDEST` (13) là số cũ nhất còn mở được, nhỏ hơn thì bị bỏ. Đổi bản đồ thì tăng `EDITION` và giữ cách dựng cũ; chỉ tăng `OLDEST` khi trận cũ thật sự không chơi tiếp được (đổi đơn vị).
- Trận thắng hoặc thua xong thì save trận bị xóa. Trận còn được tự lưu khi đang chơi và khi người chơi rời trang.

**`picture.ts` – mức hình ảnh (`ql2.awaken.picture.v1`)**: lựa chọn của người chơi và mức máy tự dò được.

**`view.ts` – mức zoom (`ql2.awaken.view.v1`)**: `{ zoom }`, ghi khi người chơi dừng zoom. Mức tự lùi ra lúc theo dõi siêu vũ khí không được ghi.

## Kiểm tra kiểu

Chỉ làm khi cần, build là đủ để phát hành. `npx tsc -p .` **dừng ngay ở lỗi cú pháp có sẵn** trong `khong_kich/airCombatTypes.ts` (dòng 29) nên không báo gì về Awaken, dù nhìn như sạch lỗi. Muốn kiểm tra thật thì viết một `tsconfig` tạm ngoài repo, `extends` cái của repo và chỉ `include` thư mục `awaken`. Bản V3.1 còn 27 lỗi kiểu cũ, không ảnh hưởng khi chạy.

Hằng số tính ngay lúc tải file **không được dùng `STEP`** của `battle.ts` nếu `battle.ts` có import file đó: import vòng làm game không mở được, mà build vẫn qua.

## UI

- Có hai bố cục trong `awaken.css`: ngang là gốc, dọc nằm trong `@media (orientation: portrait)`; sảnh và bảng nghiên cứu co theo `@container`. Sửa một bên phải xem bên kia.
- Màn dọc trong trận dùng `--key`, `--slot`, `--bar`, `--dock` để xếp thanh nút dưới; tên nút (`.aw-name`) và số quân trên nút "Tất Cả" chỉ hiện ở màn dọc. Tên lớp CSS dùng chung cho cả sảnh lẫn trận: thêm lớp mới thì `grep` trước kẻo trùng.
- HUD vẽ lại mỗi 125 ms, còn cảnh 3D chạy tối đa 60 hình/giây. Thứ gì cần mượt thì đừng đặt trong React.
