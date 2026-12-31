# Đề xuất sửa hiệu ứng chiến đấu cho giống thật

**Trạng thái: đã gửi báo cáo, CHỜ NGƯỜI DÙNG DUYỆT. Chưa duyệt thì không đưa vào game.** Người dùng có thể chỉ duyệt vài số.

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

Bốn quyết định cũ sẽ phải đổi nếu duyệt, đã báo cho người dùng: lửa trúng đạn sống gấp đôi (số 1, 2, 3, 9, 10); lính bậc 2 nổ to (số 2, vẫn bằng đạn tăng nhưng cả hai cùng nhỏ lại); vũ khí nặng dữ dội (số 4, lửa đổi thành cột đất, vẫn khớp bán kính nổ); chớp nòng thành khí đỏ sẫm (số 11). Duyệt rồi thì sửa `quyet-dinh.md`.

## Làm tiếp khi được duyệt

- Bản nháp của cả 17 số nằm trong `art/awaken/vfx/draft/vfx.patch`, làm trên V5.2.2: `git apply art/awaken/vfx/draft/vfx.patch`. Chỉ đụng `effects.ts` và `cataclysm.ts`. Số nào không duyệt thì bỏ phần đó.
- Còn phải chỉnh: cột khói xác xe còn rời từng cụm; cầu lửa hạt nhân lúc đỏ còn giống dung nham; lưỡi lửa nòng pháo lổn nhổn một khung hình; XCB-01, Tháp Chống Tăng, đạn trượt, xác xe tô nhiều lớp hơn trước 11–92%, phải cắt bớt.
- Chưa chụp trên tuyết và đồng cỏ, chưa thử máy thật.
- Chụp trước/sau: `quay.cjs` và `canh.cjs` cùng thư mục, chạy cạnh `lab.cjs` của `choi-thu.md`. Sửa `lab.cjs` hai chỗ: `ROOT` lấy thư mục theo biến `DEV`, và thêm `Math.random = () => .4242` vào `addInitScript` để hai bản trùng nền. Chạy `DEV=<bản build> node quay.cjs <thư mục ra> desert t90,b41`. Hai bản phải chụp **cùng danh sách cảnh, cùng thứ tự**: hố đất của cảnh trước còn lại trên nền cảnh sau.
