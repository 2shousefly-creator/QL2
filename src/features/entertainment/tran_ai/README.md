# Chiến Dịch Trấn Ải

Mở **Quân Lộ → Giải Trí → Chiến Dịch Trấn Ải**. Chọn bốn tướng. Ô 1–2 ở hàng trước; ô 3–4 ở hàng sau. Tướng tự đánh; khi đủ năng lượng, chạm chân dung để tung chiêu chủ lực. Không dùng vàng của Tăng Gia.

## Nội dung và dữ liệu

- `catalog.ts`: bốn chương, 24 ải và bốn tái đấu; 16 tướng, 48 kỹ năng và 12 ấn. Tướng Người Gác Cổng mở sau ải chính đầu, trước Búa Đá.
- `engine.ts`: combat bước thời gian cố định, mục tiêu và boss telegraph; dữ liệu UI lấy từ snapshot.
- `progress.ts`: lưu theo trình duyệt dưới khóa riêng, theo single-writer của Quân Lộ. Không đồng bộ tài khoản, không ghi vào tiến trình các game khác. Lượt đánh không tiếp diễn khi tab ẩn; đóng hẳn trang giữa trận sẽ về chiến dịch. Thưởng được lưu cùng ID trận để một lần lưu lại không cộng trùng.
- `TranAiScreen.tsx`: vòng đời giao diện và luồng chiến dịch. Renderer, minh họa và âm thanh là các thành phần riêng.

## Nguồn đồ họa và âm thanh

| Nhóm | Nguồn được đưa vào game | Ghi chú |
|---|---|---|
| Tranh bìa | `art/tran-ai/keyart-source.png`, `public/games/tran-ai-keyart.webp` | Minh họa mới hỗ trợ bởi OpenAI ImageGen; nguồn PNG 1536×1024, bản chạy WebP rộng 1280 px. Không dùng ảnh game khác. |
| Biểu tượng Giải Trí | `public/games/tran-ai.svg` | SVG gốc của dự án. |
| Tướng, quái, boss và icon | `heroArt.ts`, `enemyArt.ts`, `skillArt.ts`, `artPrimitives.ts` | Vector nguyên gốc có lớp, 5 pose mỗi tướng, transform trong trận; không phải sprite raster vẽ tay từng khung. |
| Phong cảnh và bản đồ | `environment.ts` | 4 bản đồ và 4 bối cảnh 3 lớp, có biến thể sân trùm theo vùng. |
| VFX và âm thanh | `battleVfx.ts`, `sound.ts` | Hiệu ứng dựng bằng mã, ba vòng nhạc tổng hợp và tín hiệu từng vùng; không tải tài nguyên ngoài. |

Seven Knights Re:BIRTH chỉ là tham khảo hướng mỹ thuật qua trang chính thức của Netmarble. Không trích xuất hoặc nhúng đồ họa, font, logo hay âm thanh của game tham khảo. Các gói Kenney, Game-icons.net và nhạc OpenGameArt được cân nhắc lúc lập kế hoạch nhưng không tự động đưa vào bản phát hành.

## Tiêu chí review

Kiểm đồ thị mở khóa và nhánh tùy chọn; điều kiện thắng Búa Đá bằng ngắt hoặc che đòn; ưu tiên hiển thị dấu vận sức; chống thưởng trùng/sai khi đóng tab và lỗi ghi; unmount đồ họa/âm thanh; luồng tải lười trong Giải Trí. Các kiểm tra chạy theo AGENTS.md; build thành công không thay cho bằng chứng playtest trên thiết bị, chất lượng FPS hoặc độ cân bằng đã đo.
