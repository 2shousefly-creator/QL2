# Đề xuất 34–69: bóng, nắng, cảnh vật, map mới, miền quê, bot

**Chờ người dùng duyệt. Chưa đưa gì vào game.** Người dùng đã nhận báo cáo có ảnh trước sau. Khi họ gửi số nào thì làm số đó.

## Người dùng đã dặn

- Mọi đề xuất phải có ảnh trước sau, gom vào một file, duyệt rồi mới làm.
- Điện thoại đời cũ vẫn phải mượt, tối ưu bóng đổ là việc ưu tiên.
- Map mới phải công bằng cho hai phe, bot phải học cách chơi map mới.
- Thay một số map bằng map đậm chất Việt Nam, sửa cốt truyện hai phe cho khớp.
- **Không cờ Việt Nam, không ngôi sao**, kể cả trên cổng làng, mái nhà. Cũng không chữ.
- Ruộng **không được rải từng mảnh lên bãi cỏ**: bản nháp đầu làm vậy và bị chê là nhồi nhét. Cánh đồng phải liền một khối, chạy tới mép đường, mương, chân làng.

## Danh sách

| Nhóm | Số | Nội dung |
|---|---|---|
| Nhẹ máy | 34–36 | ba mức hình tự chọn theo sức máy; chỉ tô bóng ở ô có bóng; mép bóng đọc 4 lần thay vì 5 |
| Bóng | 37–39 | một màu bóng 1/5,5; bóng cây phủ lên xe, lính, nhà; bóng máy bay đổ lên tán cây |
| Nắng, gió | 40–43 | màu nước sông; cỏ sáng thêm 20%, rừng 30%; bóng mây; gió từng đợt và sóng lúa |
| Cảnh vật | 44–53 | dáng gò, dãy núi, làng có ngõ, cây thành cụm, cây sa mạc, đá mới, viền bản đồ, sân căn cứ, trạm gác, cột điện |
| Sống động | 54–56 | bụi xe và cánh quạt; khói xác xe, khói bếp; tiếng nền (chưa có bản nghe thử) |
| Map chiến thuật | 57–60 | steppe2, valleys2, corners2, narrows2 thay bốn sơ đồ đang dùng cho 49 màn |
| Miền quê | 61–66 | khí hậu thứ năm `que`; map dongque, conde, bensong, trungdu; 17 màn đổi cảnh và truyện |
| Bot | 67–69 | ghi chú chiến thuật cho mỗi map; cách dùng; kiểm tra tỉ lệ thắng 45–55% trước khi phát hành |

Khuyên phát hành ba đợt: 34–43, rồi 44–56, rồi 57–69 (map, truyện và bot phải ra cùng lúc).

Đụng quyết định cũ, phải được duyệt rõ: 41, 44, 51 đổi hình ảnh mặt đất; 37 làm bóng xe, nhà nhạt đi một chút; 57–60 đưa gò và làng vào gần giữa bản đồ.

## Số đo (máy chủ không có card đồ họa, sai số khoảng 5%, chỉ để so thứ tự)

Thời gian vẽ một khung hình ở cảnh 90 đơn vị, bây giờ là 100: mức Cao đủ mọi đề xuất 107, mức Vừa 72, mức Nhẹ 53; map miền quê mức Cao 105, mức Nhẹ 51. Chưa đo trên điện thoại thật. Thứ nặng nhất là bóng mây (khoảng 5%), nên đã tính sẵn thành một tấm, mỗi điểm đọc một lần; trên xe thì tính theo đỉnh.

## Bản nháp

Tất cả nằm trong `art/awaken/moi-truong/`:

- `nhap.patch`: thay đổi so với mã V5.3 (`patch -p1`). Mọi thứ bật tắt bằng cờ trong `nhap.ts`; khi làm thật thì bỏ cờ, gộp thẳng vào code.
- `tai-nguyen/`: `nature2` (cây, đá mới) và `que` (lúa, nhà quê) thuộc về `public/games/awaken`. Cả hai đặt ngoài `public` nên không bị phát hành.
- `blender/`: script dựng cây, đá, nhà. `do-nghe/`: script chụp, đo, mô phỏng, kiểm tra quãng đường hai phe; đường dẫn `/duong/dan/nhap` phải đổi theo máy.
- `noi-dung/truyen.py`: toàn văn 17 màn. `noi-dung/noidung3.py`: lời của từng đề xuất, kèm nguồn.
- `anh-map/`: ảnh toàn cảnh tám map.

## Phải nhớ khi làm thật

- Map mới và dãy núi mới đổi chỗ chặn đường nên phải tăng `EDITION`; trận đang lưu dở chơi tiếp trên bản cũ. Không đụng `SAGA`, không đổi khóa save.
- Còn thiếu trong nháp: siêu vũ khí chưa làm sạt con đê, ra-đa chưa vẽ ruộng và đê, bot chưa biết gì về map mới.
- Mặt đê tính là chỗ cao như gò (`sight.ts`). Ruộng đi qua được và xây nhà được. Ruộng nước làm xe chậm 20% chỉ là câu hỏi mở, mặc định là không.
- Viền sẫm dưới gầm xe (`chan`) đã thử, không nhìn ra khác biệt, đã bỏ.
- Bot hiện tại chơi thử 5–7 phút trên tám map: không kẹt, nhưng đứng trên gò giữa bản đồ chưa tới 2% thời gian và hay dồn vào một đường.
- Quãng đường từ hai căn cứ tới trạm giữa và trạm phụ lệch nhau nhiều nhất 3 đơn vị (dưới 3%). Chưa đo tỉ lệ thắng.
- Đo hiệu năng trên máy không có card đồ họa: số điểm ảnh nặng hơn bóng rất nhiều. Chưa đo trên điện thoại thật.
