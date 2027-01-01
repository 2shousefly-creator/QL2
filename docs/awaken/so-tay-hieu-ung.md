# Awaken – sổ tay hiệu ứng, ánh sáng, bản đồ (học từ video)

Nguồn: video nhật ký phát triển của game RTS **DEFCON ZERO** (TriArts Games) người dùng gửi, bản 640×360, soi từng khung 1/30 giây rồi quay Awaken cùng kiểu cảnh để so. Người dùng đã chọn video này làm **chuẩn chất lượng cháy nổ và khói** (không lấy giao diện). Khi trái với `quyet-dinh.md` thì `quyet-dinh.md` thắng. Số đo từ video nén nên chỉ đúng tương đối. Học cách làm, không chép hình của họ.

## Vụ nổ: một chuỗi 6 nhịp, không phải một quả cầu sáng

| Lúc | Thấy gì |
|---|---|
| 0–0,03 s | **Chớp gai**: hình sao nhọn trắng, rộng gần bằng cả quả lửa sau đó, chỉ một khung |
| 0,03–0,07 s | Co lại còn lõi nhỏ. Chính cú "tụt" này làm vụ nổ có lực |
| 0,07–0,27 s | Lửa phồng rất nhanh, gần trắng (253,248,230), gồm nhiều **múi tròn như súp lơ**, viền sắc, đáy phẳng |
| 0,27–0,45 s | Ngả vàng (252,236,178), nứt các khe tối giữa múi |
| 0,45–0,7 s | Cam (251,212,140), lửa chỉ còn là **sợi sáng mảnh chạy trong khói đen** |
| sau đó | Khói xám tím đặc, bốc chậm. Đạn pháo: hơn 1 s. Xác xe, nhà: than đỏ âm ỉ 3–5 s |

- Bụi là lớp **riêng**: đĩa thấp, rộng gấp 2–3 quả lửa, màu đất, ló ra trước khói, được lửa nhuộm cam rồi trả lại màu đất.
- Ánh sáng rọi lên đất và vách đá xung quanh trong khoảng 0,3 s. Không có vòng tròn sáng nào.
- Hai cỡ khác nhau rõ: trúng đạn thường chỉ là cụm vàng nhạt cỡ nửa chiếc xe, 0,2 s là thành khói nâu; nổ to dành cho lúc **chết**. Nhờ vậy đánh đông vẫn đọc được trận.
- Xác to nổ chồng 2–3 lần lệch nhau 0,3–0,5 s, quả sau nhỏ hơn và lệch chỗ.

## Tên lửa

- Nhìn từ xa **không thấy thân**, chỉ thấy đầu lửa và vệt khói. Đầu lửa: đốm tròn vàng nhạt, rộng khoảng 2 lần vệt khói.
- Vệt khói **trắng, đặc, gần như không nở**: rộng khoảng 1/5 sải cánh máy bay, dài 4–5 thân. Đoạn sát đầu lửa mảnh và ấm màu.
- Vệt **giữ nguyên độ đậm rồi mới tan từ đuôi lên**, mỗi điểm sống khoảng 1 s, còn lơ lửng thêm một lúc sau khi quả đạn đã nổ.
- Đường bay cong mềm, hai quả bắn cặp thì hai vệt song song. Đường cong đọc được là nhờ vệt đặc.
- **Lửa nằm ở đâu** (tra tài liệu, V4.1): khí xả phụt thẳng về sau, sáng nhất ngay sau miệng ống rồi tối dần; một phần nhiên liệu dư cháy tiếp với không khí ở phía sau nữa. Ở tầm thấp luồng lửa thon, có các nút sáng đều nhau (Mach diamond), không loe ngược về trước. Lửa chỉ bò lên thân ở tên lửa vũ trụ rất cao, nơi không khí loãng (Saturn V). Ảnh chụp thấy quầng trắng trùm đuôi là do máy ảnh bị loá.
- Trong game: hai lưỡi `NEEDLE` bắt đầu đúng ở miệng ống (`plume` trong `projectile()`, `effects.ts`) và luồng lửa trong `plumes.ts`. Đừng đặt `HALO` hay `SPARK` ở giữa thân.
- Nhòe chuyển động là `SHUTTER` trong `missiles.ts` (theo tốc độ thật của từng quả, V5.3) và `warheads.ts` (màn trập mở lâu gấp đôi thì vệt dài gấp đôi). Tăng `SHUTTER` thì tăng cả số mẫu `N`, `SAMPLES`, nếu không vệt vỡ thành từng khúc. Bóng nhòe của thân không được phủ lên lửa (dòng `solid*=` trong `warheads.ts`), nếu không lửa xỉn và ngả xanh.
- Rocket nhỏ bắn loạt **không để khói**: chỉ là vạch đỏ hồng ngắn. Khói dành cho quả nặng, nếu không màn hình thành mớ chỉ rối.

## Vệt khói đạn (V4.7)

- Vệt bị đứt quãng vì hai lý do cộng lại: bộ đệm vệt đầy khi nhiều quân cùng bắn, và mẫu chỉ được ghi một lần mỗi khung hình trong khi viên đạn đi được vài mét. Giờ `ROOM` (`plumes.ts`) là 20.000 và mỗi khung tự điền đủ mẫu giữa hai vị trí, kể cả đoạn cuối tới chỗ trúng.
- Vệt mềm là `Fume.soft`: đậm nhất sát viên đạn, nhạt dần về nòng, và cả sợi mờ đi theo tuổi. Đo độ đậm theo **quãng đường** chứ đừng theo số mẫu, nếu không đạn nhanh thì vệt nhạt, đạn chậm thì vệt đặc.
- Khói Nhà Máy Điện: `generate()` trong `effects.ts`, chỗ bốc ở `FLUES`. Ngừng khi thiếu điện, chưa xây xong, hoặc khi kho hạt đã dùng quá 55% để nhường cho cháy nổ.

## Đạn pháo, chớp nòng

- Đạn là vạch cam trắng ngắn (khoảng nửa thân xe), để lại **một sợi khói rất mờ nối nòng với mục tiêu gần 1 s** (game cố ý để ngắn hơn, xem `quyet-dinh.md`). Sợi này cho biết ai bắn ai mà không giống laser.
- Chớp nòng trong video: lưỡi lửa ngắn 1–2 khung → cục khí **đỏ sẫm** → cụm khói xám nhỏ đứng yên trước nòng 0,6–0,8 s. Game từ V5.3 theo ảnh thật: bỏ cục khí đỏ.
- Đã làm ở V3.2 (`effects.ts`: `projectile`, `flash`, `FUMES`):
  - Thân đạn là ba lớp `NEEDLE` hẹp dần (viền cam, lõi, tâm trắng) phủ **quá mũi đạn**; quầng sáng quanh đầu đạn chỉ để nhẹ, để to là đạn thành cục loá.
  - Đạn trong `missiles.ts` tự nóng sáng (tham số `hot` của `Missiles.draw`), nếu không sẽ thấy khối thép xám bay như tên lửa.
  - Lưỡi lửa nòng pháo (V5.3) vẽ bằng ánh sáng mềm, **không dùng sách `air`**: sách này có múi nên một khung hình trông như bỏng ngô.
  - Kháng Chiến cam đỏ, Liên Đoàn vàng trắng (màu đạn vạch đường thật); chỉ railgun còn xanh.
  - Tốc độ đạn giữ nguyên: đo ra đã ngang video. Muốn thấy đạn khi quay phải vẽ 60 khung/giây (`sub:2`), vì đạn chỉ sống 0,05–0,12 s.
- Lửa nguội trong `volumes.ts` chuyển thẳng sang khói đen, chỉ còn đỏ trong khe múi (dòng `heat*=smoothstep`). Bỏ dòng này là cả đám khói ngả đỏ gạch.

## Đường bay tên lửa hạt nhân (V3.2)

Dựa trên số liệu tên lửa thật (V-2, tên lửa đạn đạo xuyên lục địa) thu gọn vào bản đồ, nằm trong `courseOf` của `warhead.ts`:

- Bốn đoạn: thẳng đứng 11 m → nghiêng dần theo trọng lực (`lean`) → tắt máy ở 92% độ cao đỉnh (`SPENT`) → bay quán tính qua đỉnh rồi rơi, góc rơi gắt hơn góc lên vì sức cản không khí (`DRAG`).
- Đỉnh cao `21 + 0,175 × tầm bắn`, chặn trong 28–64 m (`summit`). Mức zoom xa nhất ở màn ngang thấy tới khoảng 73 m phía trên tâm; chỉ phát bắn sát mép bắc mới lọt đỉnh ra ngoài.
- `heatOf` trả lực đẩy và độ nóng tái nhập. Lửa và khói dày chỉ có khi còn đẩy (`FUMES.doom`), sau đó là sợi hơi mảnh (`FUMES.vapour`), lúc lao xuống thì mũi rực lửa.
- Mục tiêu gần hơn 36 m (`NEAREST`): phần rơi uốn ngược về, nếu không tên lửa lộn vòng trên đỉnh.

## Ánh sáng, bản đồ

- Một nguồn nắng thấp từ góc trái trên; bóng dài cỡ chiều cao nhà, **ngả xanh** (64,67,76) trên nền cát ấm (180,150,120). Tương phản ấm–lạnh này tạo khối, không phải viền hay bóng loáng.
- V3.5 tăng nắng theo yêu cầu. Mỗi khí hậu có `light` trong `biomes.ts`: `power` (nắng), `fill` (ánh trời), `glow` (nắng nhuộm lên đất và cây; đây là ảnh, không tự sáng theo đèn). Tăng `power` mà quên `glow` thì xe sáng còn nền vẫn tối. Độ đậm của bóng là một số chung cho mọi khí hậu (`SHADED` trong `daylight.ts`, V5.4); `floor.noon` là phần nắng thêm của riêng mặt đất.
- **Mép bóng**: mặt trời rộng nửa độ nên bóng của vật càng cao càng nhòe. Xe, nhà thì nét; trực thăng thì nhòe; tiêm kích lên cao thì mất hẳn, vì cách mặt đất vài trăm mét là đĩa mặt trời đã to hơn cái cánh (V5.4).
- `layShadow()` (`scene.ts`) xoay bản đồ bóng cho khung hình lấp đầy nó: bóng nét hơn mà không cần ảnh to hơn. Điện thoại 1536, máy tính 2048.
- Nền sa mạc Awaken **đã gần trùng màu và độ tương phản** với họ (179,154,126). Khác ở chỗ họ loang mảng lớn, còn mình có vân gió nhỏ. Người dùng đã chốt giữ nền, đừng sửa.
- Bãi đánh nhau để **trống và nhạt**, chi tiết dồn hết vào vách đá, mép nước, góc khuất. Quân, đạn, lửa là thứ tương phản nhất màn hình.
- Vách đá xếp tầng dẫn đường: tạo lối hẹp, đất cao, chỗ phục kích. Cây bụi, thùng, xác bám chân vách, không rải đều.
- Sương mù rìa mềm, màu nâu tối; lửa gần rìa làm nó ửng đỏ.

## Đã đưa vào game ở V3.1

| Bệnh của V3.0 | Đã sửa thế nào |
|---|---|
| Vệt tên lửa mỏng, xám, mất khi nhìn xa | `smoke` trong `missiles.ts`: khói trắng, đặc, gần như không nở. `plumes.ts`: giữ nguyên độ đậm rồi mới tan (`smoothstep`) |
| Lửa không có múi | Nướng lại `blast`, `air` bằng `volumes.py` (`LOBE`): múi súp lơ, khe tối, sau cùng chỉ còn sợi than trong khói đen |
| Vòng hào quang, quầng trắng xóa | Bỏ vòng sáng, bớt quầng; chớp gai một khung đầu |
| Khói tan quá nhanh | Khói đẩy lên cao và ra sau, sống lâu hơn mà không che mục tiêu |
| Vật trang trí rải đều khắp bản đồ | `nature.ts`, `litter.ts`: dồn về chân vách, phế tích |

Giữ khi chỉnh tiếp: rocket trực thăng (`hydra`) cố ý gần như không khói; nhiều quả nổ sát nhau phải chia sáng.

## Trúng đích giống thật (V5.3)

Lý do và ảnh trước/sau nằm trong 33 đề xuất, bảng tóm tắt ở `de-xuat-vfx.md`. Hàm trong `effects.ts`:

| Hàm | Dùng cho |
|---|---|
| `plate` | đạn trúng giáp, đạn chống tăng, UAV |
| `pip`, `tap` | pháo 25–30 mm, đạn súng |
| `shell` | lựu pháo, rocket, bom, mìn, đạn trượt: cột đất |
| `hull`, `geyser` | trúng tàu, nổ dưới nước |
| `airburst`, `flak` | nổ cạnh máy bay, đạn phòng không |
| `pyre` | cột khói xác xe |

- **Cột khói liền** thì cụm sau phải sinh ra khi cụm trước còn trùm lên nó (0,25 giây một cụm, gió nhẹ). Thưa hơn là rời thành từng cục.
- Ô ảnh trong tấm hạt có viền chạm mép thì lem sang ô bên: chấm sáng ở đuôi vệt đạn là do vậy. Ô mới phải chừa viền.
- Chớp phóng phải đặt ở **đuôi** tên lửa: điểm `mark` là giữa thân, không phải đuôi.
- Nếp gấp lấy từ nhiễu (`cataclysm.ts`) phải **xoay mỗi lớp một góc** (`TILT`). Để các lớp cùng vuông góc với màn hình thì mặt quả cầu lửa hiện ô caro như vải dệt.
- Số lớp khói chồng nhau đo được: đạn xe tăng còn khoảng 1/4 so với V5.2.2; nhiều quả nổ xuống đất cùng lúc thì hơn khoảng 1/4 vì có cột đất.

## Khói mịn và nổ lâu (V4.2)

- Khói trắng vỡ hạt vì sách `puff` cũ tự **xói mòn** theo nhiễu khi tan. Bản mới (`SOFT` trong `volumes.py`) trộn các múi vào nhau và chỉ **mỏng dần đều**. Đừng cho khói loãng dùng kiểu xói mòn của `blast`.
- Bụi nên bắt đầu ở `from:.3`: mấy khung đầu của `puff` còn gọn, để nguyên thì bụi thành các đĩa tròn.
- `clods` là vụn đất nhọn, nhỏ. Bản cũ tròn nên trông như hạt.
- Kéo dài vụ nổ: `lasting` trong `effects.ts` nhân đời của lửa khói với `LASTING`, `slow` trong `volumes.ts` cho lúc bùng nhanh, lúc tan chậm. Thứ bay rồi rơi (`FALLING`) chỉ kéo 1,5 lần, nếu không đất sẽ rơi như trên mặt trăng.

## Trường lực và sóng điện từ (V4.3.1)

- `forcefield.ts`: vòm (`domes`), hình chiếu dưới đất (`floors`), sóng quạt (`waves`), vòng sét (`storms`). `sheath.ts`: ánh sáng ôm thân quân. Vẽ hoàn toàn bằng shader, không có ảnh. `effects.ts` gọi qua `fields()`.
- **Bong bóng bầu dục quanh từng quân trông rẻ tiền.** Vẽ lại chính model lần hai với màu là ánh sáng (`Sheaths`, cùng tư thế xương) thì viền sáng bám đúng từng tấm giáp, nòng súng.
- **Quân Liên Đoàn sơn trắng: chỉ cộng ánh sáng lên thân là mất hẳn.** Muốn báo trạng thái thì phải có viền **bên ngoài** dáng. Cách làm: vẽ các quân đó vào một mặt nạ, mỗi quân một số riêng, rồi một tấm thẻ trước mỗi quân đo xem mép cách bao xa. Lấy tỉ lệ điểm thuộc quân đó ở xung quanh (nửa là đúng mép) để vẽ nét thì không bị răng cưa. Thẻ nằm trong cảnh nên khói, nổ vẫn che được viền.
- **Vòng neon đều một nét cũng rẻ tiền.** Thứ làm nó chỉn chu: nét mảnh theo điểm ảnh (`fwidth`), quầng sáng mềm hai bên, ba vệt dài đầu sáng đuôi tắt dần, vạch chia rất nhỏ, và một chút tối bên trong để nổi trên tuyết, cát.
- Kính thật: gần như trong suốt khi nhìn thẳng, sáng dần về mép (mũ 3 cộng mũ 9), một vệt trời hình lưỡi liềm phía nắng. Chấm nắng tròn thì trông như đốm lạc trên cỏ, đã bỏ.
- Chi tiết phải có lý do: ô lục giác nhỏ chỉ hiện và lan ra ở chỗ trúng đạn (`strike`), vòng sáng từ xe lan ra làm sáng dần lưới điểm, lướt qua thân quân rồi trèo lên vòm (`PULSE` dùng chung cho cả ba nơi).
- Vòng sét: một mặt sóng plasma mảnh kéo theo sợi sáng, trên đó là tia sét. Tia đẹp nhờ lượn mềm ở tầm lớn và gãy ở tầm nhỏ, chỗ dày chỗ mảnh, quầng giảm theo bình phương khoảng cách, đổi hình chín lần mỗi giây rồi tắt dần. Tia đều một nét, góc to thì như dây kẽm gai. Hình của mỗi tia giữ theo bán kính lúc nó đánh, nếu không tia sẽ trượt dọc vòng.
- Sóng và vòm bám mặt đất nhờ bản đồ độ cao nhỏ (`relief`), nếu không đồi sẽ cắt ngang.
- Trộn màu kiểu `One / OneMinusSrcAlpha` với alpha khoảng nửa độ sáng: chỉ cộng sáng thì mất hẳn trên tuyết.
- `half` là từ khóa cấm trong GLSL. Lỗi shader không làm hỏng build, chỉ hiện ở console của trình duyệt: luôn xem log khi chụp ảnh.
- Hiệu ứng chạy theo đồng hồ của khung vẽ, không theo `b.time`: tự gọi `b.step()` khi đang dừng thì ảnh chụp không có sóng.

## Phóng lạnh: tên lửa đạn đạo (V4.5)

- Cái làm cảnh phóng ngầu là **nhịp nghỉ**: khí đẩy tên lửa ra khỏi ống, khói trắng bung sát đất, tên lửa treo gần như đứng yên 0,7 giây (V4.5 là 1,43 giây, người dùng thấy lâu; `PAUSE` trong `ballistic.ts`), rồi động cơ mới bùng lửa. Bỏ nhịp treo là thành tên lửa thường.
- Khói đẩy phải là khoảng 34 cụm to, mờ (0,3–0,4), rải theo góc vàng. Ít cụm mà đậm thì lộ ra từng đĩa tròn.
- Vòng cảnh báo 3 giây cuối: vòng đỏ đập nhịp, thêm một vòng thứ hai khép dần vào tâm. Nhìn vòng khép là biết còn bao lâu, không cần đọc số.
- Lửa nhiệt độ trên 1,2 ngả vàng xanh khi qua tone mapping; giữ quanh 1,1.

## Vụ nổ lớn của tên lửa đạn đạo (V4.9)

- `crater()` trong `effects.ts`. Bản V4.5 trông nhẹ vì hai lý do: khói màu be nhạt, và lửa lóa trắng thành một cục. Bản mới dùng **khói gần đen** sau lửa sáng: chính độ tương phản làm vụ nổ nặng.
- Thứ tự: chớp rọi cả vùng → quả lửa vỡ ra nhiều phía, quả sau bị hất cao hơn → vành đất đá (`crown`) → 5 vụ nổ dây chuyền → mảnh cháy rơi xuống đốt chỗ nó rơi → cột khói đen có lửa trong nếp gấp → hố lửa cháy 5–7 giây.
- Đất đá phải là sách `dirt`, `clods` (nằm đúng lớp với lửa). Dùng `CLOD`, `CLOUD` thì chúng vẽ đè lên lửa thành chùm chấm đen.
- Vụ nổ nhỏ trong khói để `dirt:0`, nếu không quanh mỗi quả có một vòng đĩa bụi tròn.
- `HALO` cam để lâu trên khói đen làm khói ngả xám trắng. Chỉ cho nó sống dưới 0,4 giây.
- Rung kéo dài là `tremor`, tắt chậm hơn `shake`. Máy yếu giảm lớp khói theo `cataclysm.grade`; quả thứ hai của Dark Eagle chỉ vẽ 60%.

## Bụi, rơm, gạch: vật thể bị đè và bị nổ (V5.5–V5.6)

- Bụi sau xe phải **tan nhanh và mỏng ở giữa**: dày quá là che mất quân, người chơi không biết bắn ai. Mỗi loại đất một lượng (`haze.ts`), cỏ gần như không có.
- Vật đổ theo **hướng vật húc vào**, nhanh lúc đầu, chậm dần và nảy nhẹ khi chạm đất; 0,3–0,4 giây cho hàng rào, giếng, thùng. Đổ đều một tốc độ nhìn như hoạt hình.
- Nổ gần thì vật đổ **ra xa tâm nổ** và sẫm lại; rơm thì cháy âm ỉ khoảng 9 giây mới xẹp. Mảnh văng dùng đúng màu của vật.
- Đồ vật phải đổ **đúng lúc thân xe chạm vào**. So theo vòng tròn quanh xe thì rào sập sớm hoặc trễ cả mét, nhìn là biết giả.

## Tự kiểm trước khi báo xong hiệu ứng

1. Quay từng khung 1/30 s bằng `reel.cjs` (`choi-thu.md`), đừng tin một ảnh tĩnh.
2. Thu nhỏ hết cỡ: còn biết ai bắn ai, quả nào nặng quả nào nhẹ không?
3. Cảnh 10 quả nổ cùng lúc: còn thấy quân không? Tổng mảng trắng có nuốt màn hình không?
4. Thử cả nền sáng (tuyết, sa mạc) lẫn nền tối (rừng): khói trắng dễ mất trên tuyết.
5. Khói đặc và sống lâu tốn lượt tô trên điện thoại: giảm số lớp, đừng chỉ thêm.
