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
- Rocket nhỏ bắn loạt **không để khói**: chỉ là vạch đỏ hồng ngắn. Khói dành cho quả nặng, nếu không màn hình thành mớ chỉ rối.

## Đạn pháo, chớp nòng

- Đạn là vạch cam trắng ngắn (khoảng nửa thân xe), để lại **một sợi khói rất mờ nối nòng với mục tiêu gần 1 s**. Sợi này cho biết ai bắn ai mà không giống laser.
- Chớp nòng: lưỡi lửa ngắn 1–2 khung → cục khí **đỏ sẫm** → cụm khói xám nhỏ đứng yên trước nòng 0,6–0,8 s.

## Ánh sáng, bản đồ

- Một nguồn nắng thấp từ góc trái trên; bóng dài cỡ chiều cao nhà, **ngả xanh** (64,67,76) trên nền cát ấm (180,150,120). Tương phản ấm–lạnh này tạo khối, không phải viền hay bóng loáng.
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

## Tự kiểm trước khi báo xong hiệu ứng

1. Quay từng khung 1/30 s bằng `reel.cjs` (`choi-thu.md`), đừng tin một ảnh tĩnh.
2. Thu nhỏ hết cỡ: còn biết ai bắn ai, quả nào nặng quả nào nhẹ không?
3. Cảnh 10 quả nổ cùng lúc: còn thấy quân không? Tổng mảng trắng có nuốt màn hình không?
4. Thử cả nền sáng (tuyết, sa mạc) lẫn nền tối (rừng): khói trắng dễ mất trên tuyết.
5. Khói đặc và sống lâu tốn lượt tô trên điện thoại: giảm số lớp, đừng chỉ thêm.
