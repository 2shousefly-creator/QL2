export type DutySceneId =
  | "briefing_room"
  | "war_room_strategy"
  | "report_desk"
  | "parade_drill"
  | "firing_range"
  | "physical_training"
  | "field_march"
  | "barracks_interior"
  | "classroom_study"
  | "armory_equipment"
  | "logistics_supply"
  | "first_aid_clinic"
  | "guard_duty"
  | "farm_production"
  | "field_inspection";

export type DutyProtagonistRole = "leader" | "member" | "reporter" | "inspector";
export type DutyVenueScale = "squad" | "company" | "regiment" | "division" | "supreme";

export type DutyFilmSpec = {
  sceneId: DutySceneId;
  sceneTitle: string;
  protagonistRole: DutyProtagonistRole;
  venueScale: DutyVenueScale;
  variantSeed: number;
  activityText: string;
  familyId: string;
};

const SCENE_TITLES: Record<DutySceneId, string> = {
  briefing_room: "Phòng Họp Giao Ban",
  war_room_strategy: "Sở Chỉ Huy · Sa Bàn",
  report_desk: "Bàn Tham Mưu & Báo Cáo",
  parade_drill: "Sân Điều Lệnh Đội Ngũ",
  firing_range: "Thao Trường Bắn Tập",
  physical_training: "Bãi Rèn Luyện Thể Lực",
  field_march: "Đường Hành Quân Dã Ngoại",
  barracks_interior: "Phòng Ở Nội Vụ Doanh Trại",
  classroom_study: "Giảng Đường Chính Trị · Quân Sự",
  armory_equipment: "Xưởng Bảo Quản Trang Bị",
  logistics_supply: "Kho Hậu Cần & Bảo Đảm",
  first_aid_clinic: "Trạm Quân Y & Sơ Cứu",
  guard_duty: "Vọng Gác & Trực Ban",
  farm_production: "Khu Tăng Gia Sản Xuất",
  field_inspection: "Kiểm Tra Thực Địa Đơn Vị",
};

function hashText(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function normalizeText(text: string): string {
  return text.toLowerCase().trim();
}

function detectVenueScale(t: string, familyId: string): DutyVenueScale {
  if (
    familyId.startsWith("endgame_") ||
    familyId.startsWith("general_") ||
    t.includes("tối cao") ||
    t.includes("chiến lược") ||
    t.includes("bộ tổng tham mưu") ||
    t.includes("toàn quân") ||
    t.includes("toàn lực lượng") ||
    t.includes("nguyên soái")
  ) {
    return "supreme";
  }
  if (
    familyId === "field_3" ||
    familyId === "field_4" ||
    t.includes("bộ tư lệnh") ||
    t.includes("chiến dịch") ||
    t.includes("lữ đoàn")
  ) {
    return "division";
  }
  if (
    familyId === "field_1" ||
    familyId === "field_2" ||
    t.includes("trung đoàn") ||
    t.includes("tiểu đoàn")
  ) {
    return "regiment";
  }
  if (familyId.startsWith("junior_") || t.includes("đại đội") || t.includes("trung đội")) {
    return "company";
  }
  return "squad";
}

function detectProtagonistRole(t: string, familyId: string): DutyProtagonistRole {
  if (
    t.includes("chủ trì") ||
    t.includes("giao nhiệm vụ") ||
    t.includes("phân công") ||
    t.includes("chỉ đạo") ||
    t.includes("nghe ") && t.includes("báo cáo") ||
    t.includes("quyết định ưu tiên")
  ) {
    return "leader";
  }
  if (
    t.includes("kiểm tra") ||
    t.includes("ráo soát") ||
    t.includes("rà soát") ||
    t.includes("sửa động tác") ||
    t.includes("hướng dẫn") ||
    t.includes("đánh giá")
  ) {
    return "inspector";
  }
  if (
    t.includes("báo cáo") ||
    t.includes("trình") ||
    t.includes("nhận nhiệm vụ") ||
    t.includes("nhận chỉ thị") ||
    t.includes("dự giao ban") ||
    t.includes("nghe ")
  ) {
    return "reporter";
  }
  if (
    familyId.startsWith("general_") ||
    familyId.startsWith("endgame_") ||
    familyId.startsWith("field_")
  ) {
    return "leader";
  }
  return "member";
}

function detectSceneId(t: string): DutySceneId {
  if (t.includes("tăng gia")) return "farm_production";
  if (t.includes("sơ cứu")) return "first_aid_clinic";
  if (t.includes("hành quân")) return "field_march";
  if (t.includes("bắn súng") || t.includes("lựu đạn")) return "firing_range";
  if (t.includes("thể lực")) return "physical_training";

  if (
    t.includes("giao ban") ||
    t.includes("hội nghị") ||
    t.includes("cuộc họp") ||
    t.includes("hội đồng") ||
    t.includes("dự họp") ||
    t.includes("rút kinh nghiệm") ||
    t.includes("sinh hoạt")
  ) {
    return "briefing_room";
  }

  if (
    t.includes("sở chỉ huy") ||
    t.includes("bộ tư lệnh") ||
    t.includes("bộ tổng tham mưu") ||
    t.includes("kế hoạch") ||
    t.includes("phương án") ||
    t.includes("chiến lược") ||
    t.includes("chiến dịch") ||
    t.includes("diễn tập") ||
    t.includes("tham mưu") ||
    t.includes("điều phối")
  ) {
    return "war_room_strategy";
  }

  if (
    t.includes("điều lệnh") ||
    t.includes("đội hình") ||
    t.includes("tập hợp") ||
    t.includes("quân số") ||
    t.includes("tác phong") ||
    t.includes("hội thao") ||
    t.includes("chính quy") ||
    t.includes("kỷ luật") ||
    t.includes("sửa động tác")
  ) {
    return "parade_drill";
  }

  if (
    t.includes("nội vụ") ||
    t.includes("quân trang") ||
    t.includes("vệ sinh") ||
    t.includes("trực nhật") ||
    t.includes("nề nếp") ||
    t.includes("giờ giấc")
  ) {
    return "barracks_interior";
  }

  if (
    t.includes("học ") ||
    t.includes("ôn kiến thức") ||
    t.includes("giảng viên") ||
    t.includes("giáo viên") ||
    t.includes("chính trị") ||
    t.includes("tư tưởng") ||
    t.includes("giáo cụ") ||
    t.includes("giáo án")
  ) {
    return "classroom_study";
  }

  if (
    t.includes("vũ khí") ||
    t.includes("trang bị") ||
    t.includes("bảo quản") ||
    t.includes("kỹ thuật") ||
    t.includes("hiện đại hóa")
  ) {
    return "armory_equipment";
  }

  if (
    t.includes("hậu cần") ||
    t.includes("bảo đảm") ||
    t.includes("vật chất") ||
    t.includes("nguồn lực") ||
    t.includes("cân đối")
  ) {
    return "logistics_supply";
  }

  if (t.includes("trực") || t.includes("sẵn sàng")) return "guard_duty";

  if (
    t.includes("thao trường") ||
    t.includes("xử lý tình huống") ||
    t.includes("luyện tập")
  ) {
    return "firing_range";
  }

  if (
    t.includes("kiểm tra") ||
    t.includes("đơn vị trực thuộc") ||
    t.includes("đánh giá") ||
    t.includes("hướng dẫn")
  ) {
    return "field_inspection";
  }

  if (
    t.includes("báo cáo") ||
    t.includes("trình") ||
    t.includes("văn kiện") ||
    t.includes("đề xuất") ||
    t.includes("giao nhiệm vụ") ||
    t.includes("nhận nhiệm vụ") ||
    t.includes("nhận chỉ thị") ||
    t.includes("chỉ thị")
  ) {
    return "report_desk";
  }

  return "field_inspection";
}

export function resolveDutyFilmSpec(activityText: string, familyId: string): DutyFilmSpec {
  const safeText = activityText?.trim() || "Đang thực hiện nhiệm vụ được giao";
  const normalized = normalizeText(safeText);
  const sceneId = detectSceneId(normalized);
  const protagonistRole = detectProtagonistRole(normalized, familyId);
  const venueScale = detectVenueScale(normalized, familyId);

  return {
    sceneId,
    sceneTitle: SCENE_TITLES[sceneId],
    protagonistRole,
    venueScale,
    variantSeed: hashText(`${familyId}:${safeText}`),
    activityText: safeText,
    familyId,
  };
}
