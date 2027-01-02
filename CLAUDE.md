# QL2 – sổ tay cho phiên mới

@AGENTS.md

`AGENTS.md` là luật phát hành, kiểm thử và an toàn save. File này chỉ ghi thứ khó đoán từ code. Trọng tâm là game **Mật Lệnh 317** (tiếng Anh: Command 317; tên cũ Art Of War Awaken). Code, thư mục và khóa save vẫn gọi là **Awaken**, đừng đổi.

## Repo

- QL2 là app **Quân Lộ**. Web app React 19 + Vite, chạy tĩnh trên Firebase Hosting. `src/App.tsx` là vỏ; mỗi mảng nằm trong `src/features/*`; dữ liệu và luật chung ở `src/game`; save chung ở `src/storage`.
- **Awaken** là một trò trong mục Giải Trí: `src/features/entertainment/awaken` (~30.000 dòng TypeScript + three.js). Tách hẳn khỏi phần còn lại: chỉ nhận `reducedMotion`, `soundEnabled`, `onBack`, và giữ save riêng.
- Ảnh và model phát hành: `public/games/awaken`. Script dựng chúng: `art/awaken`.
- Các trò khác có tài liệu riêng trong `docs/` (`khong-kich-*`, `gomoku-ai.md`, `modal-design-system.md`…).

## Làm việc với Awaken: đọc đúng file

| Khi cần | Đọc |
|---|---|
| Sửa gameplay, UI, AI, nhiệm vụ, save; thêm hoặc thay đơn vị | [docs/awaken/code.md](docs/awaken/code.md) |
| Biết người dùng đã chốt gì, đã bỏ gì – **đọc trước mọi thay đổi người chơi nhìn thấy** | [docs/awaken/quyet-dinh.md](docs/awaken/quyet-dinh.md) |
| Dựng model, chân dung, cây cối, hiệu ứng cháy nổ | [docs/awaken/asset-vfx.md](docs/awaken/asset-vfx.md) |
| Làm đẹp cháy nổ, tên lửa, khói, ánh sáng, bố cục bản đồ | [docs/awaken/so-tay-hieu-ung.md](docs/awaken/so-tay-hieu-ung.md) |
| Chơi thử, chụp ảnh, chụp chân dung đơn vị | [docs/awaken/choi-thu.md](docs/awaken/choi-thu.md) |
| Sửa hoặc quay lại trailer | [docs/awaken/trailer.md](docs/awaken/trailer.md) |
| 33 đề xuất làm đạn, tên lửa, cháy nổ giống thật (đã vào game ở V5.3) và đồ nghề soi hiệu ứng | [docs/awaken/de-xuat-vfx.md](docs/awaken/de-xuat-vfx.md) |
| Đề xuất 34–69: bóng, nắng, cảnh vật, map mới, miền quê, truyện, bot, kèm bản nháp (**đã vào game hết** ở V5.4–V5.6) | [docs/awaken/de-xuat-moi-truong.md](docs/awaken/de-xuat-moi-truong.md) |
| Bàn tiếp về đơn vị bậc 3 mới (**chưa duyệt, đừng làm**) | [docs/awaken/de-xuat-don-vi.md](docs/awaken/de-xuat-don-vi.md) |

Hầu hết file `.ts` của Awaken có chú thích ở đầu và ngay trên từng phần khó, đọc trước khi sửa.

## Tiếp nhận công việc

Công việc nối tiếp qua nhiều phiên khác nhau, không phiên nào đọc được cuộc trò chuyện của phiên trước. Mọi thứ đã chốt, đang dở và không được làm đều nằm trong file này và `docs/awaken/`. Coi như chính mình đã làm từ đầu: đọc rồi làm tiếp, đừng bắt người dùng kể lại.

## Cách làm việc người dùng muốn

- Người dùng xưng "tao", gọi "mày"; các phiên trước trả lời cùng kiểu.
- Lệnh rõ ràng ("cập nhật", "sửa", "thực thi") thì làm luôn. Câu có "đề xuất", "phương án", "thảo luận", "tao duyệt rồi mới làm" thì **chỉ trình bày, không đụng vào game** cho tới khi người dùng nói duyệt.
- Đề xuất thì nêu rõ con số, chỗ chưa hợp lý và phương án mình khuyên. Người dùng thích được góp ý thẳng.
- Trả lời bằng tiếng Việt, ngắn, nói thẳng. Tên đơn vị, công trình viết như trong game.
- "Làm xong push vào main rồi kiểm tra đánh giá, có vấn đề gì thì sửa ngay": tự làm tới khi lên production, xem deploy thành công, rồi chơi thử và sửa tiếp.
- Chỗ người dùng chưa nói rõ thì chọn phương án hợp lý và báo lại; chỉ hỏi khi thật sự kẹt.
- Yêu cầu mới của người dùng thắng mọi thứ ghi ở đây. Khi đó sửa luôn tài liệu.
- **Không ghi vào Google Sheet nào** nếu người dùng không yêu cầu ngay lúc đó.

## Bẫy hay dính

- **`[skip ci]` chặn deploy của cả lần push**, xét theo commit trên cùng. Chỉ dùng cho lần push toàn tài liệu. Đang có code chưa lên thì push code trước, hoặc gộp tài liệu vào commit code.
- Thay file trong `public/games/awaken` mà giữ tên cũ thì phải tăng `ART` trong `arsenal.ts`; ảnh nhân vật có số riêng trong `faceOf` ở `story.ts`. Quên là máy người chơi vẫn hiện ảnh cũ.
- Đổi model thì phải sinh lại `models/lean.bin` bằng `lean.mjs` (`asset-vfx.md`). Quên thì model đó nặng như cũ, không báo lỗi.
- Phần `// Units.` trong `mounts.ts` do script sinh từ model. Đừng sửa tay.
- Góc máy quay (`view.ts`) và hướng nắng (`scene.ts`) đã nướng vào ảnh cây cối. Đổi là phải render lại toàn bộ `nature`.
- Thêm trường vào `Actor` hoặc `Battle` mà quên phần lưu trận thì save đang dở sẽ hỏng (xem `code.md`).
- Repo **công khai**: không đưa link Google Sheet, thông tin cá nhân hay khóa bí mật vào file, commit hoặc tài liệu.

## Save của Awaken

Nằm trong `localStorage`, không đi qua `src/storage`:

| Khóa | Nội dung |
|---|---|
| `ql2.awaken.career.v2` | quân hàm, sao, nghiên cứu, huy chương, màn đã mở |
| `ql2.awaken.match.v1` | một trận đang chơi dở |
| `ql2.awaken.all.v1` | nhóm quân được gọi bằng nút "Tất Cả" |
| `ql2.awaken.view.v1` | mức zoom cuối cùng |
| `ql2.awaken.picture.v1` | mức hình ảnh đã chọn |
| `ql2.awaken.advice.v1` | ngày đã tắt bảng khuyên xoay ngang |
| `ql2.awaken.records.v1` | bản V0.1, chỉ đọc |

Không đổi tên, không xóa. Hai số cần hiểu trước khi đụng: `SAGA` (`career.ts`) và `EDITION` (`campaign.ts`), giải thích trong `code.md`.

## Tình trạng hiện tại

Bản đang chạy trên production: **V5.10** (bot dùng trực thăng: đi theo tốp, bay vòng phòng không, giúp quân bộ cướp cứ điểm và đánh trận, người chơi ngồi yên thì kéo sang đánh; đỡ chết oan mà độ khó giữ nguyên). V5.9 (bot đánh trên không ở map có đất liền: lo Xưởng Máy Bay cấp 2 sớm, tiêm kích tự đi săn theo tốp, tránh phòng không dày và tránh tiêm kích người chơi đông hơn, trực thăng bị đuổi thì chạy về chỗ có phòng không). V5.8 (bot đánh thủy: map đảo biết gom hạm đội, so sức rồi mới đánh; map có đường bộ biết cho hạm đội lẻn tới bờ bắn HQ và biết giữ bờ nhà). V5.7.1 (vá lỗi văng trận ở map đảo: cả đợt đánh toàn tàu mà bot chọn nghi binh, lỗi có từ lâu). V5.7 (mỗi màn một chỉ huy riêng cho bot: 200 bộ não, 16 loại đòn, giữ mục tiêu, cứu chốt, chặn đoàn xe; độ khó đỡ dốc: màn đầu khó hơn, về sau tăng ít hơn; vá nhiều lỗi làm bot đứng yên hoặc phí tiền). V5.6.4 (bot không còn đem hết số quân ít ỏi lúc đầu trận lên đứng gò cạnh nhà mà bỏ quên cứ điểm, lỗi có từ V5.6). V5.6.3 (Dark Eagle phóng hai quả cách nhau 2,5 giây, dựng ống 4 giây, bay nhanh hơn 15%, nổ 3 ô; vệt khói quả hai không đứt hạt trong khói quả đầu). V5.6.2 (Scud-B, Dark Eagle nhòe theo tốc độ thật: phụt lên thì nhòe, nét dần tới lúc khựng, không còn bật nét đột ngột). V5.6.1 (cây rung thì gốc đứng yên, chỉ tán đung đưa; bóng cây chạy theo tán). V5.6 (đề xuất 57–69: bốn sơ đồ chiến thuật mới, 17 màn chuyển sang bốn map miền quê với truyện viết lại; ruộng nước xe chạy chậm 20%; đá chặn khe phá được bằng đạn lớn, Bộc Phá, C4; hàng rào, đống rơm, cột, bụi cây đều phản ứng khi bị đè hoặc bị nổ; bot biết leo gò, chặn lối hẹp, phục kích; quân không còn kẹt giữa các nhà). V5.5 (đề xuất 44–56: gò, dãy núi, làng, cụm cây, đá, viền bản đồ, sân căn cứ có dáng thật; trạm chiếm thành trạm gác; cột điện xe đè là đổ; bụi sau xe và dưới cánh quạt; xác xe âm ỉ khói; tiếng nền theo khí hậu và tiếng máy). V5.4 (đề xuất 34–43 và bóng máy bay: ba mức hình ảnh Cao, Vừa, Nhẹ tự chọn theo sức máy; bóng một độ đậm, phủ cả lên xe, lính, nhà dưới tán cây; tiêm kích bay cao không có bóng như ngoài đời; ký hiệu lệnh trên đầu quân (Giữ vị trí, Ngừng bắn, Im lặng, Tuần tra, quay về xưởng); cỏ sáng hơn, nước sông trong hơn, bóng mây, gió từng đợt). V5.3 (33 đề xuất làm đạn, tên lửa, cháy nổ giống thật: trúng xe chỉ chớp, tia lửa, khói xám; pháo nổ thành cột đất; ngư lôi dựng cột nước; đạn nhỏ lại; tên lửa thon, đúng thứ tự tốc độ; Kalibr bay là là, UAV và Hellfire chúi xuống đích). V5.2.2 (chỉ tối ưu, không đổi gì người chơi thấy: sương mù, tầm nhìn tính nhẹ hơn nhiều, vá chỗ quân đã chết không rời bộ nhớ). V5.2.1 (giàn giáo Xưởng Máy Bay không còn chắn đường băng). V5.2 (Đặc Công ngụy trang thì nằm xuống, hòa màu với nền đất). V5.1 (điểm nâng cấp: 100 màn đủ 3 sao và hàm cao nhất thì vừa khít nâng hết một phe; thứ phải bảo vệ bền thêm vì địch cũng có chừng ấy điểm). V5.0.1 (vá lỗi đứng hình khi quân bắn trong bảng nâng cấp). V5.0 (tối ưu mạnh cho điện thoại mà hình không đổi: model ít tam giác khi nhìn xa, khói bớt lượt tô, không còn khựng lúc nổ, bớt bộ nhớ; chỉ lộ diện khi bắn trúng, lộ thì không nhắm được, hiệu ứng của địch chưa lộ ẩn trong sương; đồng hồ chạy gấp đôi trong 60 giây đầu; HQ cho xây 2 ô quanh bốn phía; khói đạn ngắn, trong, theo cỡ nòng; bot theo luật lộ diện mới). V4.9 (nút Tuần Tra; bấm liền 2 lần nút Tất Cả để chừa quân tuần tra; Scud-B, Dark Eagle khựng ngắn hơn một nửa lúc phóng và nổ hoành tráng hơn). V4.8 (Thời Gian Hỗ Trợ Triển Khai: 60 giây đầu mọi thứ nhanh gấp đôi; HQ chỉ còn sân trước đủ 2–3 công trình, muốn xây tiếp phải có Xưởng Xây Dựng; lính bậc 1 và 3 có Giáp Chống Chất Nổ; lính bậc 2 bớt áp đảo tăng bậc 3; máy bay bậc 2, 3 mạnh hơn). V4.7 (tầm nhìn 360 độ, công trình không chặn tầm nhìn, khai hỏa trong sương thì lộ thêm 1 giây; vệt khói đạn liền, ngắn và mờ dần, đạn thành vệt sáng; khói và hơi nước Nhà Máy Điện; tiêm kích chỉ bắn mục tiêu được lệnh rồi vòng rộng; nút Tất Cả gọi xe đặc biệt bậc 3; vẽ lộ trình ở màn hộ tống, đánh chặn; Scud-B 40 ô, Dark Eagle 38 ô; đổi nhiều chỉ số, xem `quyet-dinh.md`). V4.6 (chỉnh độ khó, mốc thời gian nhiệm vụ và bot theo thu nhập đã giảm một nửa; hạm đội địch biết ra khơi). V4.5.2 xếp Scud-B, Dark Eagle cạnh xe đặc biệt bậc 3 kia trong danh sách. V4.5.1 đưa hai xe này vào cốt truyện hai phe, bỏ chữ "Dựng ống" trên trận. V4.5 (hai xe phóng tên lửa đạn đạo Scud-B và Dark Eagle, mỗi bên chỉ có 1 trong 2 xe bậc 3, giá chung 560/6 QS/36 giây; công trình đang xây có 25% máu tối đa; đặt được công trình khi thiếu điện, đủ điện tự xây). V4.4 đổi tên game thành Mật Lệnh 317, logo mới, thêm Mật lệnh 317 vào cốt truyện cả hai phe. V4.3.2 trở về trước (V4.3 làm lại hai xe đặc biệt bậc 3: C4ISR có drone đánh dấu mục tiêu và hào quang che quân; Xe TCĐT bắn sóng điện từ hình quạt và phát vòng nhiễu gây choáng; cả hai nâng được bằng nghiên cứu, giá còn 360 và 4 QS; V4.3.1–V4.3.2 làm lại hình ảnh hào quang, viền sáng quanh quân được che, vòng sét và sóng quạt). V4.2 đổi tầm nhìn (tầm nhìn = tầm bắn + 2,5 ô; lính bậc 2 bắn chậm hơn 30% nhưng nổ to; Javelin bay parabol; phòng thủ đắt gấp đôi, điện gấp đôi, thu nhập HQ còn một nửa; nhà đang xây đủ máu nhưng không giáp, nền vừa bị phá khóa 3 giây; khói mịn, nổ lâu gấp đôi, nổ hiện cả trong sương mờ; không thấy tiến độ xây của địch). V4.1 làm vết xích, dấu chân, hố bom riêng cho tuyết và cát, lửa tên lửa từ miệng ống xả, súng bắn nhanh gấp đôi; V4.1.1 làm gọn thẻ nâng cấp. V4.0 làm Nhà Máy Điện và điện năng; Sân Bay gộp vào Xưởng Máy Bay, tiêm kích đậu trên đường băng; 37 quân hàm từ Thiếu Úy, huy hiệu, màn thăng hàm, xưng hô theo quân hàm; 3 sao là 3 mục tiêu; Đặc Công ngụy trang, quét hồng ngoại; tầm bắn và tầm nhìn +3 ô; đu dây lên xuống trực thăng; bản đồ thêm 50% diện tích; giới hạn công trình theo cấp HQ; tiến độ reset về đầu. V3.5 mở rộng bản đồ, nắng và bóng, góc nhìn mới; V3.4 làm bot chơi như người thật và giao diện trận màn hình dọc; V3.1–V3.3 làm cháy nổ, tên lửa, siêu vũ khí. Đề xuất 1–70 đã vào game hết; 71 người dùng không chọn.

Điểm còn mở, chưa ai yêu cầu làm:

- Chưa kiểm tra được trên điện thoại thật và trên site thật; từ phiên cloud chỉ chơi được bản build cục bộ.
- Map đảo (V5.8): Liên Minh lợi thế hơn Kháng Chiến, số đo trong `quyet-dinh.md`. Muốn cân thì phải sửa chỉ số, chờ người dùng quyết.
- Bot đánh trên không (V5.9) mới đo bằng người chơi mẫu: màn không chiến khó lên nhưng vẫn dễ hơn màn đất liền thường cùng đoạn, số đo trong `quyet-dinh.md`. Trực thăng ở màn người chơi phải bắn rơi máy bay vẫn lỗ dù V5.10 đã sửa cách dùng, một phần do luật của màn.
- Đường độ khó mới đo bằng người chơi mẫu (một con bot), chưa có phản hồi của người dùng.
- Âm thanh: người dùng sẽ yêu cầu làm riêng một lần. Đừng tự làm trước. Tiếng nền V5.5–V5.6 mới chỉ đo mức to nhỏ, chưa ai nghe bằng tai.
- Trailer: bản 2 (110 giây) đã gửi, chờ người dùng góp ý, nhất là phần âm thanh. Đồ nghề và cách quay: `docs/awaken/trailer.md`.
- Đề xuất đơn vị bậc 3 mới cho hai phe đang **tạm dừng**, người dùng chưa duyệt. Đừng làm. Nội dung đã bàn: `docs/awaken/de-xuat-don-vi.md`.
- Bot chỉ mua được xe bậc 3 khi có HQ 4, thường sau phút 10, nên ở trận ngắn người chơi ít gặp Scud-B hay Dark Eagle của địch.
- Màn hộ tống (`escort`) khó: con bot chơi thử không biết bảo vệ đoàn xe nên hay thua. Chưa kết luận được là khó quá mức với người chơi. V4.7 đã vẽ sẵn lộ trình cho dễ hơn.
- Trên màn hình rất thấp, vài lời dẫn nhiệm vụ dài phải cuộn.
- Chức năng xuất/nhập save của app (`src/storage/saveTransfer.ts`) không mang theo save Awaken.
- Còn lại trong repo nhưng game không dùng nữa: `sand.webp`, `troops.webp`, `structures.webp`; 30 script Blender của đơn vị cũ (danh sách trong `asset-vfx.md`).

## Tự cập nhật tài liệu

Người dùng đã yêu cầu: **chốt thêm gì mới thì tự cập nhật, không cần nhắc.**

- Cập nhật khi: người dùng chốt hoặc đổi một quyết định; phát hiện bẫy mới; quy trình asset, save hay phát hành đổi; có việc dở hoặc vừa xong việc dở; phát hành phiên bản mới.
- Sửa đúng một chỗ: quyết định → `quyet-dinh.md`; code và save → `code.md`; asset → `asset-vfx.md`; cách chơi thử → `choi-thu.md`; trailer → `trailer.md`; tình trạng → mục ở trên. Đổi ý thì sửa dòng cũ, đừng để hai dòng trái nhau.
- Đi chung commit với thay đổi code. Chỉ sửa tài liệu thì commit riêng có `[skip ci]` rồi push thẳng `main`.
- Chỉ ghi điều đã kiểm chứng trong code hoặc chính người dùng nói. Không chắc thì ghi rõ "chưa kiểm chứng". Không chép lại thứ đọc code là thấy ngay. Giữ file này dưới khoảng 100 dòng.
