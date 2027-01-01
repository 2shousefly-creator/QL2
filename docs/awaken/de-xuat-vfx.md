# Đề xuất sửa hiệu ứng chiến đấu cho giống thật

**Trạng thái, 01/01/2027:**

- **Số 1–17 (nổ, trúng đích): người dùng ĐÃ DUYỆT HẾT**, nhưng dặn phải xem xong báo cáo thứ hai rồi mới đưa vào game.
- **Số 18–33 (mọi thứ bắn ra: cỡ, nhòe, model, tốc độ, quỹ đạo): đã gửi báo cáo, CHỜ DUYỆT.** Người dùng có thể chỉ duyệt vài số, và có thể chọn cho lửa nổ to hơn ảnh khoảng 40%.
- Duyệt xong thì đưa cả hai đợt vào game cùng lúc.

## Đợt 1: nổ và trúng đích (số 1–17)

Người dùng yêu cầu rà toàn bộ hiệu ứng theo tiêu chí giống ngoài đời (ví dụ: có thứ đang hơi to). Báo cáo có ảnh trước/sau cho từng số. Kết luận: đường đạn, khói đuôi, laser, phóng lạnh, Scud-B / Dark Eagle nổ đã đạt; phần trúng đích thì gần như loại đạn nào cũng nổ thành cầu lửa kiểu xăng dầu, to hơn thứ bị bắn.

| Số | Sửa gì | Hàm trong bản nháp |
|---|---|---|
| 1 | Đạn tăng trúng xe: chớp, tia lửa, khói xám nhỏ | `plate` |
| 2 | Đạn chống tăng, UAV cảm tử: to **bằng** đạn tăng mới | `plate` |
| 3 | Pháo 25–30 mm: đốm sáng nhỏ | `pip` |
| 4 | Lựu pháo, rocket, bom, mìn, bộc phá, đạn trượt: chớp ngắn, cột đất, khói sẫm | `shell` |
| 5 | Trúng tàu: chỉ cháy tại chỗ trúng | `hull` |
| 6 | Ngư lôi, thủy lôi: cột nước trắng, không lửa cam | `geyser` |
| 7 | Bỏ mọi vòng sáng (`WAVE`), kể cả vòng vàng lúc xây xong | |
| 8 | Bỏ vệt khói thẳng như que đen (`FUMES.ember`) | |
| 9 | Tên lửa trúng máy bay: chớp trắng, mảnh, cụm khói xám | `airburst` |
| 10 | Railgun trúng đích: không còn khối bông xanh | `hull`, `plate` |
| 11 | Chớp nòng: lưỡi lửa dài, khói nhạt; súng nhỏ thu một nửa | |
| 12 | Đạn súng trúng người, đất: bụi, không lửa | |
| 13 | Đạn Shilka nổ trên không: nhúm khói xám nhạt | `flak` |
| 14 | Giáp phản ứng nổ, đánh chặn: tia lửa, khói nhỏ | |
| 15 | Chớp giữa của vòng nhiễu Xe TCĐT nhỏ lại; vòng sét giữ nguyên | |
| 16 | Cột khói đen ở xác xe (tùy chọn) | `pyre` |
| 17 | Cầu lửa hạt nhân nguội sớm, lồi lõm (tùy chọn) | `cataclysm.ts` |

Bốn quyết định cũ phải đổi khi đưa vào game, người dùng đã biết và duyệt: lửa trúng đạn sống gấp đôi (số 1, 2, 3, 9, 10); lính bậc 2 nổ to (số 2, vẫn bằng đạn tăng nhưng cả hai cùng nhỏ lại); vũ khí nặng dữ dội (số 4, lửa đổi thành cột đất, vẫn khớp bán kính nổ); chớp nòng thành khí đỏ sẫm (số 11). Đưa vào game thì sửa `quyet-dinh.md`.

## Đợt 2: đạn đang bay (số 18–33)

Đã đạt, giữ nguyên: súng bộ binh, 12,7 mm, ZSU-23-4, laser, sóng điện từ, khói và lửa đuôi, Scud-B, Dark Eagle, tên lửa hạt nhân, tia quỹ đạo, mìn. 13 trong 38 đơn vị và công trình có bắn đạt trọn vẹn.

| Số | Sửa gì | Chỗ sửa |
|---|---|---|
| 18 | Vệt đạn pháo xe tăng, 25–30 mm, tháp: nhỏ lại khoảng một nửa | bảng `streak` trong `effects.ts` |
| 19 | Đạn nổ (PTH-152, pháo hạm, 105 mm): viên đạn tối, chỉ đáy còn đỏ | kiểu `he` |
| 20 | Nhòe chuyển động tên lửa theo tốc độ thật, không mất hình | `place` |
| 21 | Model tên lửa thon lại, sơn màu quân đội; Kalibr có cánh, UAV có cánh quạt | `missiles.ts` |
| 22 | Tốc độ bay đúng thứ tự ngoài đời: 16 loại đổi | `combat.ts`, `effects.ts` |
| 23 | Lỗi: chớp phóng nổ ở mũi tên lửa | |
| 24 | Lỗi: chấm sáng ở đuôi vệt đạn, hạt lửa rơi vãi | ô `TRACE` |
| 25 | Quầng sáng dưới đất ban ngày nhẹ đi, thêm bóng đổ | |
| 26 | Tên lửa hành trình chỉ phun lửa lúc phóng, sau đó đốm nhỏ | |
| 27 | Ngư lôi: bóng tối dưới nước, vệt bọt mảnh | |
| 28 | Đạn railgun: mũi tên nóng trắng, không còn như tàu vũ trụ | |
| 29 | Ba mảnh guốc đạn văng ra trước nòng (tùy chọn) | |
| 30 | Tên "ASROC" không khớp thứ bắn ra | `arsenal.ts` |
| 31 | Lỗi: bom JDAM tụt xuống đất rồi vọt lên | `place`: bom lấy hướng máy bay, không lấy hướng giá treo |
| 32 | Kalibr bay là là, hết vòng cung | `cruise` (`ballistics.ts`), `cruising` (`combat.ts`) |
| 33 | UAV, Hellfire, Kh-29T chúi xuống đích khoảng 34° | `DIVERS` (`combat.ts`) |

Quyết định cũ bị đụng, đã nói trong báo cáo: nhòe gấp đôi V4.0 (số 20); đạn bay như vệt sáng (19); tên lửa nào cũng có lửa ở đuôi (26); luồng nước ngư lôi để nguyên (27).

Quỹ đạo **không đổi** vì đã chốt hoặc đã đạt: B41 thẳng, Javelin parabol đều, ZSU-23-4 thẳng, SAM uốn nhẹ, Scud-B và Dark Eagle khựng lúc phóng, Kh-35UE (vọt lên rồi hạ sát sóng), HIMARS, PTH-152, SM-2.

## Làm tiếp khi được duyệt

- Bản nháp nằm trong `art/awaken/vfx/draft`, làm trên V5.2.2, áp **đúng thứ tự**: `git apply art/awaken/vfx/draft/vfx.patch` (số 1–17, đụng `effects.ts`, `cataclysm.ts`) rồi `git apply art/awaken/vfx/draft/rounds.patch` (số 18–33, đụng `arsenal.ts`, `ballistics.ts`, `combat.ts`, `effects.ts`, `missiles.ts`). Đã thử áp cả hai lên V5.2.2, biên dịch sạch. Số nào không duyệt thì bỏ phần đó.
- Số 22, 32, 33 đổi thời gian từ lúc bắn tới lúc trúng nên đụng cân bằng: HIMARS mạnh lên (1,90 còn 1,00 giây ở 3/4 tầm), B41 và B72 yếu đi chút (thêm 0,13 giây). Chưa chơi thử cả trận.
- Kalibr bay qua đồi (`cruising` đo đất trên đường bay) chưa chụp thử trên bản đồ có đồi cao.
- Còn phải chỉnh ở đợt 1: cột khói xác xe còn rời từng cụm; cầu lửa hạt nhân lúc đỏ còn giống dung nham; lưỡi lửa nòng pháo lổn nhổn một khung hình; XCB-01, Tháp Chống Tăng, đạn trượt, xác xe tô nhiều lớp hơn trước 11–92%, phải cắt bớt.
- Chưa chụp trên tuyết và đồng cỏ, chưa thử máy thật.
- Chụp trước/sau: `quay.cjs` và `canh.cjs` cùng thư mục, chạy cạnh `lab.cjs` của `choi-thu.md`. Sửa `lab.cjs` hai chỗ: `ROOT` lấy thư mục theo biến `DEV`, và thêm `Math.random = () => .4242` vào `addInitScript` để hai bản trùng nền. Chạy `DEV=<bản build> node quay.cjs <thư mục ra> desert t90,b41`. Hai bản phải chụp **cùng danh sách cảnh, cùng thứ tự**: hố đất của cảnh trước còn lại trên nền cảnh sau.
- Chụp đạn đang bay: `theo.cjs` (cảnh ở `canhbay.cjs`), máy quay bám viên đạn. `QD=1` thì ghi thêm đường bay **trên màn hình** ra `way-*.json`, đọc bằng `docduong.py`; `chong.py` chồng nhiều thời điểm thành một ảnh.
- **Đừng xét quỹ đạo bằng mô phỏng chạy node.** `place` trong `effects.ts` nắn đường bay từ hướng nòng hoặc giá treo về đường của trận, nên thứ người chơi thấy khác thứ `battle.ts` tính. Lỗi JDAM chỉ hiện trên màn hình.
