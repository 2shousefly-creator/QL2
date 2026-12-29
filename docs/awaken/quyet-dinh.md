# Awaken – những gì người dùng đã chốt

Chỉ ghi quyết định của người dùng còn hiệu lực. Yêu cầu mới thắng thì sửa ngay dòng cũ ở đây.

## Tinh thần chung

- Game phải **giống thật và logic như ngoài đời**: hình dáng, chuyển động, đường đạn, khói lửa.
- Giao diện đơn giản, ít chữ, dễ hiểu ngay. "Không cần thông báo gì đâu, người chơi tự hiểu": đừng thêm hướng dẫn, thông báo, dấu chỉ dẫn khi chưa được yêu cầu.
- Người chơi phải **kiểm soát được quân**. Cơ chế tự động không được cãi lệnh.
- Chiến đấu **không dựa vào may rủi**: không giảm tỷ lệ chính xác, không né tránh ngẫu nhiên. Muốn mạnh yếu thì dùng chỉ số theo % (kiểu Liên Minh Huyền Thoại), giáp, xuyên giáp, tầm bắn. Ngoại lệ được yêu cầu: loạt HIMARS rơi rải trong 2,5 ô.
- Hiệu năng trên điện thoại là điều kiện bắt buộc, nhất là lúc siêu vũ khí nổ.

## Hai phe

| | Kháng Chiến (`kc`) | Liên Đoàn (`ld`) |
|---|---|---|
| Chất quân | ngụy trang, cơ động, đánh du kích | nặng, hiện đại, đấu trực diện |
| Màu | tông đỏ đậm | xanh dương, trắng |
| Nhân vật | người châu Á, chủ yếu Việt Nam, trang phục đúng vai | người Âu Mỹ, tên nước ngoài, không dùng tên thuần Việt |

- Chỉ **lính Kháng Chiến** đi xuyên rừng được. Đây là lợi thế riêng, đừng cho phe kia.
- **Không dùng sao năm cánh hay hình ảnh cờ Việt Nam.** Huy hiệu hai phe đã thiết kế xong, giữ nguyên.
- Cân bằng: hai phe không lệch nhau nhiều. Bên thắng khi đấu trực diện cũng phải mất gần hết quân, không áp đảo.
- Lính bậc 1 Kháng Chiến đội **mũ cối**, không phải mũ tai bèo.
- Siêu vũ khí Kháng Chiến gọi là "Bệ Phóng Hạt Nhân" (công trình) và "Tên Lửa Hạt Nhân" (quả đạn).

## Đơn vị và model

- **Công trình lên cấp trong trận thì trâu hơn**: mỗi cấp cộng 30% máu và 30% giáp, tính trên chỉ số gốc (không cộng dồn lãi kép). Công trình có sẵn cấp cao từ đầu màn cũng vậy, cả hai phe như nhau.
- **Đã bỏ hệ số khắc chế** (V3.0). Khác biệt đến từ giáp, xuyên giáp, tầm bắn, vũ khí phụ, kỹ năng. Đừng dựng lại bảng khắc chế.
- Mỗi đơn vị có dáng riêng, **nhìn xa vẫn phân biệt được**, kể cả lính. Bậc 1 nhỏ gọn, bậc 3 hầm hố. Tăng bậc 3 nòng to; AbramsX bề thế; tàu bậc 3 Liên Đoàn to hơn hẳn tàu bậc 2.
- Chi tiết phải hợp lý vật lý: nòng nâng hạ không xuyên qua cabin, pháo tự hành nâng cả khẩu.
- Nòng luôn quay về mục tiêu. Đạn bay ra **đúng miệng nòng hoặc ống phóng** của model.
- Bắn máy bay trên cao thì nòng phải **chĩa thật cao**, không nằm ngang.
- **Giương nòng và hạ nòng chậm như nhau** ở mọi đơn vị, cả hai phe. Bắn máy bay thì nòng nâng xong mới khai hỏa.
- Nòng và ống phóng chĩa **về phía trước**, không chĩa sang hai bên. Bệ nào buộc phải lệch hướng thì tên lửa bay theo đúng hướng ống rồi mới vòng lại mục tiêu.
- **Góc nhìn** (V3.5): xe quân sự và xe đặc biệt 240°, máy bay 360°, năm tàu lớn 360°, Xuồng Đặc Công 240°, cả hai phe như nhau. Kilo lặn thì chỉ còn 70° và tầm nhìn giảm 35%, nổi lên thì như cũ. **Lính Kháng Chiến trong rừng** bị giảm 25% tầm nhìn.
- Lính có tư thế thật (chạy, quỳ, nằm, đổi tư thế từ từ). Lính nhỏ quay đầu nhanh nhất, xe và tàu càng to càng chậm.
- **Đơn vị hạng nặng** nâng hạ nòng, quay tháp pháo, quay thân, rẽ hướng chậm gấp đôi so với V3.0 (danh sách `HEAVY` trong `arsenal.ts`).
- Hỏa lực ghi trong bảng là của **cả loạt**, chia đều cho từng quả tên lửa.
- Không viền đen quanh model. Đơn vị được chọn có viền mỏng chạy theo dáng, không có vòng tròn dưới chân.

## Đạn, tên lửa, cháy nổ

- Vệt đạn, vệt pháo **ngắn**: không được trông như tia laser.
- Đạn, pháo theo đường đạn thật (sơ tốc, trọng lực), to bằng nòng thêm 20%.
- Hiệu ứng bắn đạn lấy video làm chuẩn, phải giống thật: đạn là vạch nóng cam trắng, chớp nòng ngắn rồi thành khí đỏ sẫm, khói xám, và một sợi khói mờ nối nòng với mục tiêu.
- Đạn xe phòng không Kháng Chiến phải nhìn rõ và **không đuổi mục tiêu**.
- Tên lửa, tia lửa và vệt khói phải **cùng hướng và dính liền nhau**. Mỗi loại bệ có tên lửa riêng.
- Vệt khói của tên lửa, đạn, tên lửa hạt nhân **không được dài**: ở V3.3 người dùng cho tan nhanh hơn 40% so với V3.2 (`life` trong `missiles.ts` và `FUMES`). Đừng kéo dài lại theo video.
- Tên lửa phóng từ ống nhỏ hơn lòng ống khoảng 20%; tên lửa treo cánh, treo ray nhỏ hơn V3.0 khoảng 30%. Dáng gọn, màu quân đội, nhòe chuyển động ngay khi rời bệ, đường bay uốn mềm.
- Tia laser Liên Đoàn phải uy lực, dễ nhìn.
- Tiêm kích phóng tên lửa **thẳng ra trước mũi** rồi mới vòng bám mục tiêu, không bắn sang hai bên.
- Tên lửa vác vai bay thẳng (riêng Javelin bổ nóc). Tên lửa phòng không uốn nhẹ lúc rời bệ và luôn đuổi kịp tiêm kích đã nâng tối đa tốc độ.
- Chất lượng cháy nổ, khói, ánh sáng lấy video trong `so-tay-hieu-ung.md` làm chuẩn. **Không** đổi giao diện theo video.
- Vụ nổ theo hạng vũ khí: súng nhỏ thì nhỏ gọn, vũ khí nặng thì dữ dội và khớp bán kính nổ. Không dùng mảnh vuông văng ra.

## Siêu vũ khí

- Bắn bằng tay. Mỗi phát phải đặt sản xuất: 2000 tài nguyên + 50 QS; QS trả lại khi bắn xong, hủy, hoặc nhà bị phá. Xây nhà không tốn QS.
- Đang nạp thì **hủy được, giống hủy đào tạo quân**: bấm dấu X trên ảnh quả đạn, hoàn 100% tài nguyên và QS, bệ từ từ trở về trạng thái ban đầu. Đã sẵn sàng bắn thì không hủy được nữa. Chỉ một chỗ hủy trên bảng của công trình, đừng thêm nút thứ hai.
- Tên lửa hạt nhân bay **như tên lửa đạn đạo thật**: vút thẳng đứng, nghiêng dần, tắt máy gần đỉnh, bay theo quán tính rồi lao xuống. Ở mức zoom xa nhất hầu như thấy trọn đường bay; đỉnh vượt khỏi màn hình trong vài trường hợp thì được. Rời bệ **chậm** rồi nhanh dần tới khi chạm đất.
- Đang sản xuất thì nắp hầm đóng, bệ hoạt động; sẵn sàng thì nắp từ từ mở và đầu tên lửa trồi lên. Hệ Thống Không Gian theo cùng tinh thần (cửa sập, lò nạp, mâm phát trồi lên).
- Bấm **Theo dõi**: tự lùi ra mức xa nhất, nổ xong 4 giây thì trả về mức zoom cũ. Không khóa, người chơi vẫn tự zoom được.
- Sát thương nổ không giảm ở rìa. Sóng xung kích lan tới 300% bán kính nổ, sát thương 35% ở tâm còn 5% ở rìa, đẩy lùi 0,5–3 ô (càng to càng ít).
- Sóng phá vật nhỏ tới 250%, vật lớn tới 200%, nhà và cổ thụ tới 150% bán kính nổ; không phá đồi. Vật còn đứng thì che chắn cho quân nấp sau.
- Sóng phải trông như thật, không phải vòng hào quang.

## Điều khiển và giao diện trong trận

- Chạm 1 lần vào đất: **Di Chuyển** (ưu tiên đi, ai bắn được khi chạy thì vừa chạy vừa bắn). Chạm 2 lần: **Tấn Công Vào Vị Trí** (dấu ⚔️). Chạm vào địch: **Tấn Công Mục Tiêu** (dấu ngắm trên đầu).
- **Đã bỏ tự động giữ khoảng cách** ở tầm bắn tối đa. Đừng đưa lại.
- Ra lệnh cho nhiều quân thì chỉ vẽ một đường đi.
- Nút **Giữ vị trí**, **Im lặng** bấm lại lần nữa là hủy lệnh. Chọn lẫn người có lệnh, người không thì lần bấm đầu áp cho cả nhóm, lần sau mới hủy.
- Quân tự hỗ trợ đồng đội trong 8 ô, nhưng tôn trọng Giữ Vị Trí, Ngừng Bắn, Im Lặng và lệnh đang giao.
- Không chọn gì mà chạm đúp vào đất trống: chọn quân **đang trong màn hình**, không phải cả bản đồ.
- 4 ô nhóm quân, ở góc phải trên cho cả màn hình ngang lẫn dọc. Dấu "+" nằm **ngoài** ô. Một đơn vị chỉ thuộc một ô. Ảnh ô: loại đông nhất, bằng nhau thì bậc cao hơn, rồi Tàu > Máy bay > Xe đặc biệt > Xe quân sự > Lính.
- Nút hủy chọn (X) ở cuối thanh điều khiển. Chạm vùng trống để đóng bảng xây, nâng cấp, đào tạo.
- Zoom xa hơn V3.0 50%. Mức zoom cuối được nhớ cho các trận sau.
- Bảng nâng cấp: model to, mọi loại **cùng cỡ khung**, các ô chỉ số nằm ngoài rìa, không che model.
- **Bảng nghiên cứu** phải nói rõ từng con số: tên chỉ số, đơn vị, đang bao nhiêu → lên bao nhiêu, mốc tiếp theo mở ra gì. Không để con số trơ trọi kiểu "nạp đạn −6".
- Ảnh bản đồ ở **sảnh không vẽ đường đi**. Bản đồ nhỏ trong trận vẫn có.
- Bản đồ nhỏ hình vuông cố định, không phóng to thu nhỏ. Có dấu đỏ nháy khi địch vào tầm nhìn.
- Công trình đang sản xuất mà nâng cấp thì tạm dừng sản xuất. Hàng chờ không giới hạn, hiện "x2", "x3".
- Màn hình dọc và ngang có **bố cục riêng, độc lập với nhau**, xoay máy là tự đổi; không được tràn hay cắt ô.
- **Màn dọc** (V3.4): nút không được chen chúc hay lệch cỡ, tránh bấm nhầm. Dưới cùng là thanh 5 nút bằng nhau có ghi tên; hàng trên nó chỉ có những loại quân đã có kèm số lượng, "Tập Kết Toàn Bộ" đứng riêng một bên; chỉ số gộp một dải trên cùng; bản đồ nhỏ gọn.
- Thẻ **nâng cấp nhanh** đọc từ trên xuống theo một thứ tự cố định: công trình và cấp → nhận được gì (dòng riêng của công trình, rồi dòng máu giáp) → giá và thời gian.
- Chữ CHIẾN THẮNG / THẤT BẠI hiện **sau** hội thoại, rồi mới tới bảng kết quả.

## Nhiệm vụ, AI, cốt truyện

- 100 màn mỗi phe, truyện khác nhau, hội thoại ở khoảng 1/3 dưới màn hình (nhân vật bên trái, người chơi bên phải). Có những màn dạy thế mạnh từng đơn vị.
- Mỗi màn trung bình khoảng 10 phút, không giới hạn thời gian.
- **Không đánh dấu sẵn** căn cứ, cứ điểm hay mục tiêu cần phá; người chơi tự khám phá. Ngoại lệ là mục tiêu tranh chấp hai bên cùng giành: thùng hàng nhiệm vụ được báo trước 15 giây.
- **Hòm tiếp tế** (thùng gỗ quân sự): 30 giây một hòm, ở chỗ ngẫu nhiên, một phần nhỏ gần hai căn cứ, còn lại rải khắp bản đồ. Nằm đó tới khi có người nhặt. **Không báo, không chỉ dẫn vị trí.** Đứng trong vòng 5 giây thì được +350; hai phe cùng đứng là tranh chấp. Thay hẳn hòm dấu + cũ.
- Màn phòng thủ: địch không có căn cứ, tràn vào từ rìa bản đồ, **không báo trước** gì cả.
- Địch **có căn cứ thì chơi công bằng**: cùng luật, cùng giá, không viện trợ, không cộng chỉ số. Khó hơn nhờ chỉ huy giỏi hơn.
- **Bot chơi như người thật** (V3.4): cho xe đi trinh sát và tìm hòm tiếp tế, quản lý tiền để xây và nâng cấp, chiếm cứ điểm, đánh dồn vào một mục tiêu, kéo quân bị thương về sửa, phản công khi người chơi vắng nhà, dùng cả siêu vũ khí.
- Bot có tài nguyên **giống hệt người chơi**: cùng tiền đầu trận, cùng thu nhập. Không đủ tiền thì không xây, không đào tạo được; muốn thêm thì phải tự chiếm cứ điểm, tự nhặt hòm.
- Bot có **độ trễ như con người**: mỗi lúc chỉ ra một lệnh, nhìn sang chỗ khác trên bản đồ cũng tốn thời gian, thấy gì mới cũng phải một lúc mới nhận ra. Không bao giờ ra lệnh hàng loạt.
- Độ khó tăng **sau mỗi màn**: bot nhanh tay hơn, để ý nhanh hơn, tính toán giỏi hơn. Không tăng bằng cách cho thêm tiền hay chỉ số.
- Phá HQ là thắng, nhưng được chơi tiếp để dọn nốt công trình.
- Thua vẫn được thưởng ít. Thoát ra vẫn lưu trận đang chơi.
- Đơn vị bậc cao bị giới hạn nâng cấp theo quân hàm; giới hạn mở dần khi lên hàm.

## Bản đồ

- **Rộng thêm 35%** so với V3.4 (V3.5). Hai căn cứ đứng gần hai đầu bản đồ, cách nhau xa, có sân rộng quanh mình; vùng xây quanh HQ là 14×14 ô. Phải có cảm giác rộng thật, đừng để chỗ rộng thêm bị núi rừng lấp kín.
- Vật cản xếp **như ngoài đời**: núi thành dãy uốn lượn có chân đá, rừng mọc ở chân núi, ven sông, sau bãi biển, làng nằm cạnh đường, xác xe trên đường.
- **Nắng mạnh, bóng sâu và rõ** (V3.5), bóng ngả xanh.
- "Nền đẹp rồi": **không tự ý đổi hình ảnh mặt đất**, kể cả tuyết.
- Phải dễ nhìn thấy quân khi thu nhỏ. Bãi đánh nhau để thoáng; bụi cây, đá, thùng phuy, xác xe dồn về chân vách và phế tích.
- Cây, đá, nhà, rừng, đồi nhỏ phá được. Xây nhà thì dọn cây nhỏ, đá nhỏ; cây lớn, cổ thụ và vật cản lớn chặn việc xây.
- Rễ cây cổ thụ phải cắm vào đất, có cỏ và mùn quanh gốc.
