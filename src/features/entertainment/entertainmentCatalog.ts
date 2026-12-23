import { EntertainmentGameMeta } from "./types";

export const ENTERTAINMENT_GAMES: readonly EntertainmentGameMeta[] = [
  {
    id: "tran_ai",
    title: "Chiến Dịch Trấn Ải",
    subtitle: "Lập đội · Vượt ải · Đấu trùm",
    description: "Dẫn bốn tướng vượt ải, né đòn và phản công đúng lúc.",
    status: "available",
    badge: "Mới",
    icon: "tran-ai",
  },
  {
    id: "kien_thiet",
    title: "Kiến Thiết Doanh Trại",
    subtitle: "Xây cao · Phá kỷ lục",
    description: "Thả từng tầng thật khớp để xây tòa tháp cao nhất.",
    status: "available",
    badge: "Mới",
    icon: "crane",
  },
  {
    id: "thanh_tri",
    title: "Thành Trì Cuối Cùng",
    subtitle: "Thủ thành vô tận · V2.0.1",
    description: "Kết hợp ngũ hành và linh thú để bảo vệ thành.",
    status: "available",
    badge: "Cập nhật",
    icon: "castle",
  },
  {
    id: "khong_kich",
    title: "Không Kích",
    subtitle: "Roguelite không chiến",
    description: "Lái chiến đấu cơ, né đạn và nâng cấp kỹ năng.",
    status: "available",
    badge: "Kỹ năng",
    icon: "✈️",
  },
  {
    id: "bau_cua",
    title: "Bầu Cua Tôm Cá",
    subtitle: "Dân gian truyền thống",
    description: "Chọn một trong sáu linh vật và đặt vàng trước khi lắc.",
    status: "available",
    badge: "Phổ biến",
    icon: "🦀",
  },
  {
    id: "big_small",
    title: "Số Lớn Số Nhỏ",
    subtitle: "Sic Bo truyền thống",
    description: "Dự đoán tổng điểm của ba viên xúc xắc.",
    status: "available",
    badge: "Mới",
    icon: "🎲",
  },
] as const;

