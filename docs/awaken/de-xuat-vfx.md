# 33 đề xuất làm hiệu ứng chiến đấu giống thật

**Trạng thái: người dùng duyệt hết ngày 01/01/2027, đã vào game ở V5.3.** File này giữ lại để biết vì sao đổi và cách soi lại. Luật đang hiệu lực nằm ở `quyet-dinh.md`, cách dựng ở `so-tay-hieu-ung.md`.

Người dùng yêu cầu rà toàn bộ hiệu ứng, rồi mọi thứ bắn ra của từng đơn vị và công trình (cỡ, nhòe, model, tốc độ, quỹ đạo), theo tiêu chí giống ngoài đời. Hai báo cáo có ảnh trước/sau cho từng số.

## Nổ và trúng đích (1–17)

| Số | Đã sửa | Chỗ trong code |
|---|---|---|
| 1 | Đạn tăng trúng xe: chớp, tia lửa, khói xám nhỏ | `plate` |
| 2 | Đạn chống tăng, UAV cảm tử: to **bằng** đạn tăng mới | `plate` |
| 3 | Pháo 25–30 mm: đốm sáng nhỏ | `pip` |
| 4 | Lựu pháo, rocket, bom, mìn, bộc phá, đạn trượt: chớp ngắn, cột đất, khói sẫm | `shell` |
| 5 | Trúng tàu: chỉ cháy tại chỗ trúng | `hull` |
| 6 | Ngư lôi, thủy lôi: cột nước trắng, không lửa cam | `geyser` |
| 7 | Bỏ mọi vòng sáng ở vụ nổ, kể cả vòng vàng lúc xây xong | |
| 8 | Bỏ vệt khói thẳng như que đen | `FUMES.ember` |
| 9 | Tên lửa trúng máy bay: chớp trắng, mảnh, cụm khói xám | `airburst` |
| 10 | Railgun trúng đích: không còn khối bông xanh | `hull`, `plate` |
| 11 | Chớp nòng: lưỡi lửa dài, khói nhạt; súng nhỏ thu một nửa | `flash` |
| 12 | Đạn súng trúng người, đất: bụi, không lửa | `tap` |
| 13 | Đạn Shilka nổ trên không: nhúm khói xám nhạt | `flak` |
| 14 | Giáp phản ứng nổ, đánh chặn: tia lửa, khói nhỏ | |
| 15 | Chớp giữa của vòng nhiễu Xe TCĐT nhỏ lại; vòng sét giữ nguyên | |
| 16 | Cột khói đen liền ở xác xe | `pyre` |
| 17 | Cầu lửa hạt nhân nguội sớm, lồi lõm, thành khói xám nâu | `cataclysm.ts` |

## Đạn đang bay (18–33)

| Số | Đã sửa | Chỗ trong code |
|---|---|---|
| 18 | Vệt đạn pháo xe tăng, 25–30 mm, tháp: nhỏ lại khoảng một nửa | bảng `streak` |
| 19 | Đạn nổ (PTH-152, pháo hạm, 105 mm): viên đạn tối, chỉ đáy còn đỏ | kiểu `he` |
| 20 | Nhòe chuyển động tên lửa 1/22 giây, không mất hình | `SHUTTER` (`missiles.ts`) |
| 21 | Model tên lửa thon lại, sơn màu quân đội; Kalibr có cánh, UAV có cánh quạt | `missiles.ts` |
| 22 | Tốc độ bay đúng thứ tự ngoài đời: 16 loại đổi | `SPEEDS`, `PACE`, `LAZY` (`combat.ts`) |
| 23 | Lỗi: chớp phóng nổ ở mũi tên lửa | |
| 24 | Lỗi: chấm sáng ở đuôi vệt đạn, hạt lửa rơi vãi | ô `TRACE` |
| 25 | Quầng sáng dưới đất ban ngày nhẹ đi, thêm bóng đổ | |
| 26 | Tên lửa hành trình chỉ phun lửa lúc phóng, sau đó đốm nhỏ | |
| 27 | Ngư lôi: bóng tối dưới nước, vệt bọt mảnh | |
| 28 | Đạn railgun: mũi tên nóng trắng | |
| 29 | Ba mảnh guốc đạn văng ra trước nòng | |
| 30 | Ngư lôi của Arleigh Burke ghi đúng tên Mk 54 | `arsenal.ts` |
| 31 | Lỗi: bom JDAM tụt xuống đất rồi vọt lên | `place`: bom lấy hướng máy bay |
| 32 | Kalibr bay là là, hết vòng cung | `cruise` (`ballistics.ts`), `cruising` (`combat.ts`) |
| 33 | UAV, Hellfire, Kh-29T chúi xuống đích khoảng 34° | `DIVERS`, `bow` (`combat.ts`) |

## Đã kiểm tra trước khi phát hành

- So với V5.2.2, cho từng vũ khí bắn 90 giây vào bia đứng yên và bia chạy: đơn vị nào cũng gây sát thương như cũ, lệch tối đa vài phần trăm (F-35A +7%, B72 +7%, HIMARS +2 đến +5%). B41 bắn bia chạy lệch −22% ở một lượt, +26% ở lượt khác: chỉ là số phát bắn ít, không phải xu hướng.
- 8 trận mô phỏng giữa hai bản: thắng thua không nghiêng về phe nào.
- Save cũ có 36 loại đạn đang bay đều mở được và bay tới đích.
- Bảng nâng cấp: 32 đơn vị hai phe khai hỏa không kẹt, số phát bằng V5.2.2.
- Số lớp khói chồng nhau cộng trên 17 cảnh: giảm khoảng 39%. Riêng Mi-171 tăng khoảng 1/4 và nhiều đạn trượt cùng lúc tăng khoảng 1/4, vì thêm cột đất.
- Đã xem trên cát, tuyết, đồng cỏ, rừng, biển, và Kalibr bay qua đồi. **Chưa thử trên điện thoại thật.**

## Cú phóng Scud-B, Dark Eagle và nhòe chuyển động (70–71)

- **70, đã vào game ở V5.6.2.** Lỗi cũ: `attitude()` trả về một tốc độ cố định suốt 0,62 giây phụt lên rồi rớt thẳng về 0, màn trập 4/11 giây; thân thành cái ống trơn rồi bật nét trong một khung hình. Nay `pace` là quãng đường thật đi được trong `EXPOSURE` (1/14 giây, `ballistic.ts`) vừa qua. `Cut.wake` (`warheads.ts`) là độ đậm của vệt sau đuôi: chưa có lửa thì để nguyên cho vệt tan dần, có lửa thì hạ còn 0,18 để không phủ xám ngọn lửa. Đã thử 1/9 (còn dài), 1/22 (gần như không nhòe). Tên lửa hạt nhân giữ nguyên.
- **71, người dùng không chọn:** Scud-B cháy ngay trên bệ như đời thật, không khựng. Giữ cú khựng cho cả hai xe.
- Nhòe cả màn hình: không làm, khó nhìn quân và nặng máy yếu.
- Quay lại cú phóng: `quay-phong.cjs`; cây trong gió: `quay-cay.cjs`.

## Soi lại hiệu ứng

Đồ nghề ở `art/awaken/vfx`, chạy cạnh `lab.cjs` của `choi-thu.md`.

- Sửa `lab.cjs` hai chỗ: `ROOT` lấy thư mục theo biến `DEV`, và thêm `Math.random = () => .4242` vào `addInitScript` để hai bản trùng nền.
- Chụp trước/sau: `DEV=<bản build> node quay.cjs <thư mục ra> desert t90,b41` (cảnh ở `canh.cjs`; nền: `desert`, `snow`, `plains`, `jungle`, `sea`). Hai bản phải chụp **cùng danh sách cảnh, cùng thứ tự**: hố đất của cảnh trước còn lại trên nền cảnh sau. File `so-do-*.json` ghi số lớp khói chồng nhau (`layers`).
- Chụp đạn đang bay: `theo.cjs` (cảnh ở `canhbay.cjs`), máy quay bám viên đạn. `QD=1` thì ghi thêm đường bay **trên màn hình** ra `way-*.json`, đọc bằng `docduong.py`; `chong.py` chồng nhiều thời điểm thành một ảnh.
- Trận thật: `node tranthat.cjs <bản build> <tên ảnh> <màn> kc <rộng> <cao>` thả hai đội ra đánh nhau, chụp 7 ảnh, tải lại trang rồi mở trận dở. Phe người chơi phải là `kc`, vì hai đội trong file được viết cho phe đó. Thả quân nhầm phe thì game báo "Trận bị gián đoạn", không phải lỗi game.
- **Đừng xét quỹ đạo bằng mô phỏng chạy node.** `place` trong `effects.ts` nắn đường bay từ hướng nòng hoặc giá treo về đường của trận, nên thứ người chơi thấy khác thứ `battle.ts` tính. Lỗi JDAM chỉ hiện trên màn hình.
