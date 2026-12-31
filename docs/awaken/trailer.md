# Trailer Mật Lệnh 317 – quay lại, sửa, xuất phim

Yêu cầu về hình ảnh của người dùng nằm ở mục Trailer trong [quyet-dinh.md](quyet-dinh.md). File này chỉ nói cách làm.

**Tình trạng:** bản 2 (1920×1080, 60 hình/giây, 110,5 giây) đã gửi người dùng, chờ góp ý. Hai file phim không nằm trong repo vì quá nặng; người dùng giữ. Các cảnh gốc (1,7 GB) không còn, cần cảnh nào thì quay lại cảnh đó.

Đồ nghề ở `art/awaken/trailer`, không được đóng gói vào game.

## Dựng xưởng phim

```bash
art/awaken/trailer/chuanbi.sh $S/phim   # khoảng 1 phút; $S là thư mục nháp, luôn ở ngoài repo
```

Lệnh này chép đồ nghề ra, lấy bản game V5.2.1, vá thêm máy quay (`phim/phim.patch`, `bridge.ts`, `cine.ts`, `dice.ts`), build, giải nén 5 trận mẫu và tải phông chữ. **Không vá vào `src` của repo.** Muốn quay bản game mới hơn thì chạy với `BAN=origin/main`; vá lệch thì sửa tay trong bản sao.

## Quay và ghép

```bash
cd $S/phim
./xem.sh 20 s1 w2                               # xem thử, 1 hình mỗi 20 khung, ra q.jpg
DEV=phim/web node quay.cjs s1 full              # quay thật, ra clip3/s1.mp4 (khoảng 1–1,7 giây mỗi khung)
DEV=phim/web node quay-ui.cjs g1 60             # cảnh có giao diện: g1, g2; "full" để quay thật
cd dung && node chu.cjs                         # chữ và logo
python3 am.py                                   # âm thanh, ra am.wav (khoảng 2 phút)
python3 ghep.py thu                             # bản xem nhanh; "that" là bản Full HD, khoảng 8 phút
```

- Quay cả 36 cảnh, 3 cảnh một lúc, mất hơn một giờ: chạy nền. Cảnh chưa quay thì `ghep.py` để nền xám.
- **Chỉ sửa âm thanh thì không cần quay lại**: nhật ký va nổ của từng cảnh đã có sẵn (`dung/nhat-ky.tgz`), chạy `am.py` rồi ghép tiếng mới vào phim người dùng đang giữ (`ffmpeg -c:v copy`).
- Đã kiểm tra: dựng từ thư mục trống, quay thử `s1`, `w2`, `g1` và dựng lại tiếng ra file trùng khít bản đã gửi. Chưa quay lại trọn phim từ bộ này.

## File nào làm gì

| File | Việc |
|---|---|
| `canh/*.cjs` | từng cảnh: trận mẫu (`set`), dàn quân (`setup`), tốc độ (`speed`), mốc sự kiện (`cue`), máy quay (`cam`) |
| `giup.cjs` | hàm dàn quân, máy quay, và **bộ canh luật quân số**: in `pham: []` là không vượt trần QS |
| `tran/dung.cjs` | tạo trận mẫu bằng cách cho hai bot đánh nhau (`luat.cjs`, `guong.cjs`); cần tự đóng gói `bridge.ts` thành `bo.cjs` bằng esbuild |
| `dung/edl.py` | danh sách cắt: cảnh nào, vào giây nào, ra giây nào |
| `dung/vukhi.py` | tiếng pháo, tên lửa, nổ, động cơ, dựng bằng công thức |
| `dung/am.py`, `do.py` | nhạc, trộn tiếng; đo độ lớn và dải tần từng đoạn |
| `dung/ghep.py` | ghép cảnh, chỉnh màu, chữ, xuất phim |

Các đoạn: giếng phóng (0 s) → hành quân (5) → đấu xe tăng (17,5) → Đặc Công ẩn mình (25,5) → bộ binh, trực thăng (33,5) → phòng thủ (40,5) → màn nâng cấp và ra lệnh (48,5) → tiêm kích (58,5) → biển, tàu ngầm (69,5) → C4ISR, Xe TCĐT (79) → Scud-B (85) → siêu vũ khí (93,5) → logo (107).

## Bẫy

- Phiên cloud **không nghe được âm thanh**, chỉ đo được. Nói rõ điều này khi giao phim và hỏi người dùng nghe thử. Mức đã giao: −14,3 LUFS, đỉnh −1 dB.
- Máy quay phải bám tên lửa tới tận lúc chạm đất, đừng dừng sớm.
- Quân dàn cho cảnh tên lửa phải `noFire` và đứng ngoài vùng nổ, không thì tự bắn hỏng cảnh.
