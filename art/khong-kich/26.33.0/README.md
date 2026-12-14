# Không Kích 26.33.0 · Nguồn đồ họa

Phát hành ngày 14/12/2026 trên [QL2](https://github.com/2shousefly-creator/QL2). Bản cơ sở [4bc6ea5](https://github.com/2shousefly-creator/QL2/commit/4bc6ea505ddff02f196c7052382d02b3bc7513b8) dùng bộ hình 26.32.2.

- [Bảng ảnh từ sprite đã đóng gói](gallery.md) có nhãn và hai mẫu 36 px trên nền sáng, tối.
- [Bảng đối chiếu](mapping.md) ghi khóa màn, ID, trạng thái, nguồn cũ, trang mới, tọa độ, lớp, điểm neo, nơi dùng và quyền sử dụng.
- [Danh sách kích thước, dung lượng](pages.md), [tọa độ và điểm gắn](../../../src/assets/khong-kich/26.33.0/registry.json), [thứ tự khung nổ](../../../src/assets/khong-kich/26.33.0/bursts.json) và [tệp chạy trong game](../../../public/assets/khong-kich/26.33.0).
- [Mã trình bày](../../../src/features/entertainment/khong_kich) dùng chung dữ liệu hình cho Pixi, Canvas và giao diện.

## Số hình và cách tính

| Nhóm | Số hình | Nhận diện |
|---|---:|---|
| Chiến cơ | 9 | Viper, Titan, Phantom, Astra, Cinder, Riptide, Argent, Sylva, Terra |
| Phòng Tuyến Leviathan | 11 | Tính kamikaze một lần, kể cả khi Tempest triệu hồi ở màn 2 |
| Bão Từ | 15 | Gồm vệ tinh, đơn vị con và Elite |
| Tâm Bão Lôi Điện | 16 | Gồm hai loại nút và trụ dẫn điện |
| Ảo Cảnh Phân Mảnh | 15 | Ảnh chiếu mang thân của chủ thể cùng màu và xung phân biệt |
| Công Phá Tổ Máy | 13 | Gồm hai tàu mẹ có nhịp khớp riêng |
| Cánh Rừng Bí Ẩn | 14 | Gồm hai tàu mẹ và nút lưới. Bướm và ong dùng hai ảnh riêng |
| Boss | 6 | Khóa boss phụ thuộc màn, dùng sáu bộ lớp độc lập |
| Phụ | 5 | magneticMine, mirage_helper, shieldPanel, escort_drone và tempest_weakpoint |

Tổng cộng 104 hình có khung phẳng và thumbnail. Union EnemyType có 84 ID thường, Elite, hỗ trợ và vật thể, cộng một ID boss. Bốn hình phụ là vật thể độc lập và hình thứ năm là trạng thái lộ lõi của Tempest Crown. Các pha, khớp cánh, màu đồng minh bị điều khiển, bốn vệ tinh, bản sao, đội AI và các động tác ra chiêu của Nyxara dùng lại hình trong bảng. Tín hiệu lộ lõi theo trạng thái sẵn có của đối tượng. Không cộng thêm số hình cho các lần triệu hồi.

Hai nhãn stage5_fortress và stage5_core ở cuối HIVE_ENTITY_CELLS trong [airCombatHiveArt.ts](../../../src/features/entertainment/khong_kich/airCombatHiveArt.ts) là ô cũ của bảng ảnh. Chúng không có ID trong [airCombatTypes.ts](../../../src/features/entertainment/khong_kich/airCombatTypes.ts), lượt sinh trong [airCombatHiveWaves.ts](../../../src/features/entertainment/khong_kich/airCombatHiveWaves.ts) hay đường tạo đơn vị trong [airCombatHive.ts](../../../src/features/entertainment/khong_kich/airCombatHive.ts). Đối tượng aircraftTarget dùng để liên kết mô phỏng với phi công phía bên kia. Renderer bỏ qua đại diện này và vẽ phi công thật. Giữ nguyên Mồi Bẫy, đạn, đồ nhặt, tín hiệu nguy hiểm và các icon kỹ năng. HawkEye là thân hộ tống riêng, dùng hình escort_drone.

## Tác giả và quyền sử dụng

| Nguồn | Tác giả và quyền | Tệp dùng và xử lý |
|---|---|---|
| [Hình chủ](masters) và [lời nhắc](prompts.md) | Codex dùng ImageGen tích hợp của [OpenAI](https://openai.com/) theo chỉ đạo mỹ thuật của Quân Lộ. Hình mới cho dự án, chưa cấp giấy phép mở | 101 ảnh WebP tách từ tám nhóm. Chọn ô theo ID, làm sạch alpha, cắt biên, điều chỉnh hướng rồi tách các lớp |
| [Chi tiết SVG và khớp](attachments.mjs) | Codex vẽ cho dự án Quân Lộ, chưa cấp giấy phép mở | Hai hình độc lập cho HawkEye và tấm khiên. Lõi mở ghép vào đúng thân Tempest. File cũng định nghĩa tọa độ vòi đẩy và khớp |
| [Hiệu ứng](effects.mjs) | Codex dựng cho dự án Quân Lộ, chưa cấp giấy phép mở | Vẽ ngoại tuyến 98 khung và hai ảnh alpha dùng cho bóng, hơi, ánh sáng. Ghi vào bursts.webp |
| [Kho hình của dự án](../../../src/assets/khong-kich) | Quân Lộ, giữ nguyên quyền và ghi công tại nguồn | Tái sử dụng chín bộ lửa đuôi 16 khung của 26.32.2, nền, cảnh báo, hiệu ứng Hive và Forest, ảnh đạn, Core, trang bị, ngoại lệ kỹ năng và các khóa tương thích 26.25.0 |

Không dùng gói CC0 hay hình tải từ bên thứ ba trong phần mỹ thuật mới. Ký hiệu QL trong bảng đối chiếu chỉ nội dung dự án. Bảng ảnh, bản vẽ và công cụ tạo hình ở ngoài thư mục phục vụ web.

## Chỉnh sửa và xuất lại

1. Sửa ảnh alpha trong [masters](masters) theo [danh sách thứ tự](subjects.mjs). Giữ chiều gốc của ảnh. Nếu thay cả tấm gốc có cùng bố cục, [extract.mjs](extract.mjs) nhận số nhóm 0–7 và đường dẫn PNG. [masks.mjs](masks.mjs) lưu đường bao cho các nhóm có viền phức tạp. Bước nhập này ghi lại ảnh chủ của nhóm được chọn.
2. Chỉnh biên khớp, điểm gắn động cơ và phần SVG ở [attachments.mjs](attachments.mjs). [pack.mjs](pack.mjs) tách thân, hai cánh và lớp sáng, chừa phần gối ở khớp. Khung có đệm 2 px mỗi cạnh, tâm 0,5 theo cả hai trục. Tọa độ động cơ xuất theo biên thân trước khi thêm ánh sáng. Bốn Boss đầu xoay đúng hướng đầu vào của renderer, hai Boss cuối đi theo trục của Hive và Forest.
3. Chạy ở thư mục gốc nếu muốn xuất lại. Chỉ công cụ mỹ thuật cần sharp 0.35.5. Các tệp game đã đóng gói sẵn cho bản build từ checkout sạch.

```sh
npm install --no-save --no-package-lock sharp@0.35.5
node art/khong-kich/26.33.0/effects.mjs
node art/khong-kich/26.33.0/pack.mjs
```

[sheets.mjs](sheets.mjs) đọc lại khung phẳng trên WebP cuối để tạo ảnh thu nhỏ, bảng ảnh và hai bảng dữ liệu. Tệp công khai ở `/assets/khong-kich/26.33.0/`. Không cần gọi mô hình hay tải ảnh ngoài trong game.

## Thời gian và bộ nhớ

- Chạm nhẹ có 8 khung trong 0,12 giây, thường 14 trong 0,30 giây, nặng 20 trong 0,50 giây, Elite 24 trong 0,70 giây và Boss 32 trong 1,10 giây. Chọn khung theo tuổi chuẩn hóa. Bão Từ, Tâm Bão, Ảo Cảnh, vụ nổ diện rộng của tàu mẹ và các đòn đặc thù Hive, Forest giữ đường vẽ riêng.
- Khoảng hiện kết quả mặc định sau chiến thắng là 850 ms, khi giảm chuyển động là 180 ms. Các lớp giáp và ánh sáng kết thúc theo đồng hồ trình bày. Vụ nổ chung của Boss khi trận đã dừng dùng 350 ms dẫn vào và 490 ms cho phần chính, rút xuống 180 ms khi giảm chuyển động. Màn kết quả thu hồi phần còn lại. Không kéo dài mô phỏng hay phát lại thưởng.
- Low, Medium, High dùng tối đa 8, 16, 32 khung mỗi chuỗi chung. Ngưỡng hiệu ứng phụ 24, 52, 80 nằm trong giới hạn 80 của pool chung. Giữ tín hiệu chính và số đối tượng chiến đấu. Canvas dùng thân phẳng ở các màn đầu, có thể giản lược chuyển động khớp và hiệu ứng nền.
- Pixi chia sẻ nguồn texture qua Assets. Mỗi lượt chơi quản lý các khung con và giải phóng chúng khi hủy trình vẽ. Trang chiến cơ theo đội hình, Solo dùng cả hai phi công, màn gương nạp trước chín thiết kế có thể được chọn. Hive và Forest quản lý trang địch riêng. Ảnh nhỏ có URL riêng. Dung lượng WebP trên đĩa không biểu thị RAM hay bộ nhớ GPU.

## Cách đo trước và sau khi được phép kiểm thử

Chưa chạy thử trên thiết bị và chưa đo hiệu năng. Mục tiêu 60 FPS vẫn cần số đo. Dùng cùng máy tầm trung, trình duyệt, độ phân giải, tần số màn hình, cấu hình đồ họa và điều kiện nhiệt cho bản cơ sở và bản này. Tách lượt nạp lạnh khỏi lượt đã có cache.

1. Ghi từng cảnh riêng gồm đợt đông quái, lúc Boss vào và đổi pha, Solo hai phía, đội ba chiếc ở màn 5 và 6. Lặp ba lần mỗi mức chất lượng và ghi trạng thái giảm chuyển động. So sánh cùng thời lượng ở cùng đợt quái.
2. Dùng trình ghi hiệu năng cục bộ của trình duyệt, bỏ khoảng nạp ban đầu. Ghi FPS bằng số khung đã trình bày chia số giây, p95 bằng phân vị 95 của khoảng cách giữa hai khung liên tiếp tính bằng ms. Ghi riêng các lần đứng hình khi vào Boss hoặc đổi pha.
3. Ghi bộ nhớ tiến trình GPU và heap sau khi ổn định. Tính riêng dung lượng nền RGBA8 theo tổng rộng × cao × 4 của từng nguồn texture duy nhất đang hoạt động. Ghi riêng mipmap, bộ đệm render và cache giải mã nếu có. Khung con dùng chung nguồn chỉ tính một lần.
4. Lặp mười vòng chuyển màn 1 → 4 → Solo → 5 → 6 → menu. So sánh mức đỉnh, mức còn lại sau 30 giây ở menu và xu hướng sau mỗi vòng. Tách mức cache đã ổn định khỏi phần tăng kéo dài. So sánh thêm lúc chuyển WebGL sang Canvas về đúng thân, hướng, điểm gắn, kích thước và khả năng tiếp tục trận.

Không có telemetry mới. Build web chỉ xác nhận khả năng đóng gói. Chưa xác minh thao tác, hình ảnh khi chơi, khả năng chuyển renderer, FPS, p95, RAM hoặc độ ổn định sau nhiều trận.
