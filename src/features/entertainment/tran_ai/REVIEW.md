# Review trước phát hành Chiến Dịch Trấn Ải 1.0

Phạm vi: mã của tính năng và đường vào Giải Trí. Review độc lập tập trung lỗi gameplay, lưu tiến trình, vòng đời tab và trình vẽ. Đây là kết quả đối chiếu source; không thay cho playtest.

| Tình huống | Vấn đề tìm thấy | Xử lý |
|---|---|---|
| Đao Săn Thú kết liễu tinh anh bằng Quét Ngang | Hồi chiêu mới ghi đè hiệu ứng làm mới tức thì. | Đặt hồi chiêu trước khi cho đòn đánh giải quyết hiệu ứng kết liễu. |
| Tăng Nhiệt và Giải Độc | Một chỗ dùng tên trạng thái cũ, có thể làm AI không phản ứng đúng. | Dùng tên trạng thái giảm hồi máu thống nhất. |
| Thầy Thuốc và Người Giữ Lửa hồi theo thời gian vào cùng tướng | Hai hiệu ứng dùng chung một ô, có thể ghi đè nhịp hồi đang chạy. | Giữ bộ đếm riêng theo caster, không nhân đôi cùng caster. |
| Rừng Sương tái đấu | Phá hoa đầu có thể làm đội bỏ ưu tiên hoa thứ hai. | Chỉ mở cửa sổ đánh trùm sau khi đợt hoa thứ hai được xử lý. |
| Tích tụ hồi phục và các trận không dứt | Hai bên có thể cầm cự không giới hạn. | Có trần 5 phút và hướng dẫn đổi đội/dồn chiêu. |
| Kết liễu đúng lúc chuyển ứng dụng | Chờ khung hình sau mới nhận diện thắng có thể bỏ lỡ ghi kết quả. | Kiểm snapshot và chuyển vào luồng nhận kết quả ngay sau cú bấm kết liễu. |
| Fail ghi vì trình duyệt hết chỗ hoặc không có quyền lưu | Từ chối mà không cho chơi, hoặc nhầm luyện tập với nhận thưởng. | Chế độ tập có cảnh báo; không xác nhận thưởng nếu chưa ghi thành công. Có nút thử ghi lại kết quả đang mở. |
| Ghi tiến độ bằng bản sao cũ | Hàm lưu tùy ý có thể ghi đè danh sách trận đã phát thưởng. | Chỉ giữ thao tác cập nhật có đọc bản mới nhất và chốt thưởng cùng ID trận dưới khóa ghi. |

**Đối chiếu thêm:** đồ thị 20 ải chính + 4 nhánh độc lập, bốn tái đấu sau Thành Tro, đủ 16 tướng có nguồn mở khóa, 96 sách từ tất cả lượt thắng đầu, Người Gác Cổng mở trước Búa Đá. Hai đội có thể tiếp cận cửa sổ chiêu đầu theo phép tính năng lượng/tốc đánh trong source, chưa khẳng định tỷ lệ thắng hay cân bằng trận thực tế.

**Chưa xác nhận bằng thiết bị:** iPhone Safari/Android thật, mức FPS, tốc độ tải qua mạng, thời gian trung bình từng ải, độ dễ đọc của hiệu ứng ở nhiều cỡ màn. Repo dùng `npm run build:web` cho validation mặc định; không chạy thêm test/lint hoặc mô phỏng nếu chưa có yêu cầu cụ thể.

Giới hạn đã biết: danh sách ID trận đã nhận thưởng tăng theo số trận đã lưu. Khi đạt giới hạn bộ nhớ, giao diện không báo đã trao thưởng và cho thử lưu lại; chưa có cơ chế nén hoặc chuyển đổi save cho hồ sơ tích lũy rất lớn.
