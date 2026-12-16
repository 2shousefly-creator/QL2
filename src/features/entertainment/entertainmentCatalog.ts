import { EntertainmentGameMeta } from "./types";

export const ENTERTAINMENT_GAMES: readonly EntertainmentGameMeta[] = [
  {
    id: "tran_ai",
    title: "Chiến Dịch Trấn Ải",
    subtitle: "Lập đội · Vượt ải · Đấu trùm",
    description: "Dẫn bốn tướng qua bốn vùng đất. Đọc đòn trùm, giữ chiêu và chọn đúng lúc phản công.",
    status: "available",
    badge: "Mới",
    icon: "tran-ai",
  },
  {
    id: "kien_thiet",
    title: "Kiến Thiết Doanh Trại",
    subtitle: "Xây cao · Phá kỷ lục",
    description: "Căn chuẩn từng nhịp thả, xây nên công trình cao nhất doanh trại và chinh phục những chuỗi Perfect.",
    status: "available",
    badge: "Mới",
    icon: "crane",
  },
  {
    id: "thanh_tri",
    title: "Thành Trì Cuối Cùng",
    subtitle: "Thủ thành vô tận · V2.0.1",
    description: "Thủ thành vô tận với ngũ hành, 10 linh thú và 242 định nghĩa lõi. Sống lâu hơn, ghi điểm và phá kỷ lục cá nhân.",
    status: "available",
    badge: "Cập nhật",
    icon: "castle",
  },
  {
    id: "khong_kich",
    title: "Không Kích",
    subtitle: "Roguelite không chiến",
    description: "Điều khiển chiến đấu cơ yêu thích tiêu diệt toàn bộ kẻ thù dám cản đường.",
    status: "available",
    badge: "Kỹ năng",
    icon: "✈️",
  },
  {
    id: "bau_cua",
    title: "Bầu Cua Tôm Cá",
    subtitle: "Dân gian truyền thống",
    description: "Đặt Vàng vào 6 cửa và thử vận may với 3 xúc xắc.",
    status: "available",
    badge: "Phổ biến",
    icon: "🦀",
  },
  {
    id: "big_small",
    title: "Số Lớn Số Nhỏ",
    subtitle: "Sic Bo truyền thống",
    description: "Đoán tổng điểm của 3 xúc xắc.",
    status: "available",
    badge: "Mới",
    icon: "🎲",
  },
] as const;

