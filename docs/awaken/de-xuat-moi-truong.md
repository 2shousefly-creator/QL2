# Đề xuất 34–69: bóng, nắng, cảnh vật, map mới, miền quê, bot

**Người dùng đã duyệt toàn bộ, đã vào game hết.** Làm ba đợt:

| Đợt | Số | Bản | Tình trạng |
|---|---|---|---|
| 1 | 34–43, thêm bóng tiêm kích | V5.4 | xong |
| 2 | 44–56 | V5.5 | xong |
| 3 | 57–69 | V5.6 | xong |

Chốt lúc duyệt: 37, 41, 44, 51, 57–60 theo đề xuất mới dù đụng quyết định cũ. Số 56 theo đề xuất; **âm thanh nói chung người dùng sẽ yêu cầu làm riêng một lần sau**. **Ruộng nước: xe chạy chậm 20%, lính đi bình thường.**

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

Map, truyện và bot phải ra cùng lúc.

Đụng quyết định cũ, đã được duyệt: 41, 44, 51 đổi hình ảnh mặt đất; 37 làm bóng xe, nhà nhạt đi một chút; 57–60 đưa gò và làng vào gần giữa bản đồ.

## Số đo (máy chủ không có card đồ họa, sai số khoảng 5%, chỉ để so thứ tự)

Thời gian vẽ một khung hình ở cảnh 90 đơn vị, bây giờ là 100: mức Cao đủ mọi đề xuất 107, mức Vừa 72, mức Nhẹ 53; map miền quê mức Cao 105, mức Nhẹ 51. Chưa đo trên điện thoại thật. Thứ nặng nhất là bóng mây (khoảng 5%), nên đã tính sẵn thành một tấm, mỗi điểm đọc một lần; trên xe thì tính theo đỉnh.

## Bản nháp

Tất cả nằm trong `art/awaken/moi-truong/`:

- `nhap.patch`: thay đổi so với mã V5.3 (`patch -p1`). Mọi thứ bật tắt bằng cờ trong `nhap.ts`; khi làm thật thì bỏ cờ, gộp thẳng vào code.
- `tai-nguyen/`: `nature2` (cây, đá mới) và `que` (lúa, nhà quê) thuộc về `public/games/awaken`. Cả hai đặt ngoài `public` nên không bị phát hành.
- `blender/`: script dựng cây, đá, nhà. `do-nghe/`: script chụp, đo, mô phỏng, kiểm tra quãng đường hai phe; đường dẫn `/duong/dan/nhap` phải đổi theo máy.
- `noi-dung/truyen.py`: toàn văn 17 màn. `noi-dung/noidung3.py`: lời của từng đề xuất, kèm nguồn.
- `anh-map/`: ảnh toàn cảnh tám map.

## Ghi lại từ lúc làm

- Map mới và dãy núi mới đổi chỗ chặn đường nên phải tăng `EDITION`; trận đang lưu dở chơi tiếp trên bản cũ. Không đụng `SAGA`, không đổi khóa save.
- Mặt đê tính là chỗ cao như gò (`sight.ts`). Ruộng đi qua được và xây nhà được.
- Viền sẫm dưới gầm xe (`chan`) đã thử, không nhìn ra khác biệt, đã bỏ.
- Quãng đường từ hai căn cứ tới trạm giữa và trạm phụ lệch nhau nhiều nhất 3 đơn vị (dưới 3%). Đã đo tỉ lệ thắng bằng bot tự đấu, đổi chỗ căn cứ và đổi phe (54–143 trận mỗi map, 12 phút một trận, cấp 40): đầu tây thắng Thảo Nguyên 47,7% · Thung Lũng 48,4% · Hai Góc 46,9% · Sông Hẹp 53,4% · Đồng Ruộng 54,2% · Con Đê 49,1% · Bến Sông 47,2% · Làng Ven Đồi 54,2%. Kháng Chiến thắng 50–61% tùy map (ba map cũ đo cùng cách: 41–62%), nên đó là chuyện của phe, không phải của map.
- Đo hiệu năng trên máy không có card đồ họa: số điểm ảnh nặng hơn bóng rất nhiều. Chưa đo trên điện thoại thật.
