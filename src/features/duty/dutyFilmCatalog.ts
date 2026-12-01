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
  isOfficer: boolean;
  isSeniorCommand: boolean;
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
  barracks_interior: "Kiểm Tra Nội Vụ Doanh Trại",
  classroom_study: "Giảng Đường Chính Trị · Quân Sự",
  armory_equipment: "Khu Bảo Quản Trang Bị",
  logistics_supply: "Kho Hậu Cần & Bảo Đảm",
  first_aid_clinic: "Trạm Quân Y & Sơ Cứu",
  guard_duty: "Vọng Gác & Trực Ban",
  farm_production: "Khu Tăng Gia Sản Xuất",
  field_inspection: "Kiểm Tra Thực Địa Đơn Vị",
};

export function isEnlistedOrNcoFamily(familyId: string): boolean {
  return (
    familyId === "academy" ||
    familyId.startsWith("enlisted_") ||
    familyId.startsWith("nco_")
  );
}

export function isJuniorOfficerFamily(familyId: string): boolean {
  return familyId.startsWith("junior_");
}

export function isSeniorCommandFamily(familyId: string): boolean {
  return (
    familyId.startsWith("field_") ||
    familyId.startsWith("general_") ||
    familyId.startsWith("endgame_")
  );
}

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
  const isOfficer = !isEnlistedOrNcoFamily(familyId);

  if (
    t.includes("chủ trì") ||
    t.includes("giao nhiệm vụ") ||
    t.includes("phân công") ||
    t.includes("chỉ đạo") ||
    (t.includes("nghe ") && t.includes("báo cáo")) ||
    t.includes("xem xét đề xuất") ||
    t.includes("xem xét báo cáo") ||
    t.includes("quyết định ưu tiên")
  ) {
    return "leader";
  }

  if (
    t.includes("kiểm tra") ||
    t.includes("rà soát") ||
    t.includes("sửa động tác") ||
    t.includes("hướng dẫn") ||
    t.includes("đánh giá") ||
    t.includes("theo dõi kết quả")
  ) {
    return "inspector";
  }

  if (
    t.includes("báo cáo") ||
    t.includes("trình") ||
    t.includes("nhận nhiệm vụ") ||
    t.includes("nhận chỉ thị") ||
    t.includes("dự giao ban") ||
    t.includes("dự hội nghị") ||
    t.includes("dự họp") ||
    t.includes("nghe ")
  ) {
    return "reporter";
  }

  if (isOfficer) {
    return "leader";
  }
  return "member";
}

function detectSceneId(t: string, familyId: string): { sceneId: DutySceneId; titleOverride?: string } {
  const isEnlisted = isEnlistedOrNcoFamily(familyId);
  const isSenior = isSeniorCommandFamily(familyId);
  const isOfficer = !isEnlisted;

  if (t.includes("tăng gia")) return { sceneId: "farm_production" };
  if (t.includes("sơ cứu")) return { sceneId: "first_aid_clinic" };
  if (t.includes("hành quân")) return { sceneId: "field_march" };

  if (t.includes("bắn súng") || t.includes("lựu đạn")) {
    return { sceneId: "firing_range" };
  }

  if (t.includes("thể lực")) {
    return { sceneId: "physical_training" };
  }

  if (
    t.includes("giao ban") ||
    t.includes("hội nghị") ||
    t.includes("cuộc họp") ||
    t.includes("hội đồng") ||
    t.includes("dự họp") ||
    t.includes("rút kinh nghiệm") ||
    (t.includes("sinh hoạt") && !isSenior)
  ) {
    return { sceneId: "briefing_room" };
  }

  // Senior Officers (Tá, Tướng, Tối Cao): readiness/direct-duty is Command HQ, NEVER gate sentry duty
  if (isSenior && (t.includes("sẵn sàng") || t.includes("hệ thống trực") || t.includes("chương trình trọng điểm"))) {
    return { sceneId: "war_room_strategy", titleOverride: "Sở Chỉ Huy · Trực Sẵn Sàng" };
  }

  if (
    t.includes("sở chỉ huy") ||
    t.includes("bộ tư lệnh") ||
    t.includes("bộ tổng tham mưu") ||
    t.includes("phương án") ||
    t.includes("chiến lược") ||
    t.includes("chiến dịch") ||
    t.includes("diễn tập") ||
    t.includes("kế hoạch") ||
    t.includes("tham mưu") ||
    t.includes("điều phối") ||
    t.includes("tổ chức lực lượng") ||
    t.includes("tổ chức và biên chế") ||
    t.includes("rủi ro")
  ) {
    return { sceneId: "war_room_strategy" };
  }

  // Guards & Sentry Duty: only Enlisted/NCO stand post; Company officers inspect the post; Seniors review HQ
  if (t.includes("trực nhật")) {
    return {
      sceneId: "barracks_interior",
      titleOverride: isOfficer ? "Kiểm Tra Trực Nhật Nội Vụ" : "Trực Nhật Doanh Trại",
    };
  }
  if (t.includes("trực") || t.includes("sẵn sàng")) {
    if (isSenior) {
      return { sceneId: "war_room_strategy", titleOverride: "Sở Chỉ Huy · Trực Sẵn Sàng" };
    }
    if (isOfficer) {
      return { sceneId: "guard_duty", titleOverride: "Kiểm Tra Vọng Gác · Trực Ban" };
    }
    return { sceneId: "guard_duty" };
  }

  if (
    t.includes("điều lệnh") ||
    t.includes("đội hình") ||
    t.includes("tập hợp") ||
    (t.includes("quân số") && !t.includes("báo cáo")) ||
    t.includes("tác phong") ||
    t.includes("hội thao") ||
    t.includes("sửa động tác")
  ) {
    return {
      sceneId: "parade_drill",
      titleOverride: isOfficer ? "Chỉ Huy Điều Lệnh · Đội Ngũ" : SCENE_TITLES.parade_drill,
    };
  }

  if (t.includes("chính quy") || t.includes("kỷ luật")) {
    return { sceneId: isSenior ? "field_inspection" : "parade_drill" };
  }

  if (
    t.includes("nội vụ") ||
    (t.includes("quân trang") && !t.includes("báo cáo")) ||
    t.includes("vệ sinh") ||
    t.includes("nề nếp") ||
    t.includes("giờ giấc")
  ) {
    return {
      sceneId: "barracks_interior",
      titleOverride: isOfficer ? "Kiểm Tra Nề Nếp · Nội Vụ" : "Sắp Xếp Nội Vụ Doanh Trại",
    };
  }

  if (
    t.includes("học ") ||
    t.includes("ôn kiến thức") ||
    t.includes("giảng viên") ||
    t.includes("giáo viên") ||
    (t.includes("chính trị") && !isSenior) ||
    t.includes("tư tưởng") ||
    t.includes("giáo cụ") ||
    t.includes("giáo án")
  ) {
    return { sceneId: "classroom_study" };
  }

  if (
    t.includes("vũ khí") ||
    t.includes("trang bị") ||
    t.includes("bảo quản") ||
    t.includes("hiện đại hóa") ||
    (t.includes("kỹ thuật") && !t.includes("hậu cần"))
  ) {
    if (isSenior && t.includes("hiện đại hóa")) {
      return { sceneId: "war_room_strategy", titleOverride: "Đánh Giá Hiện Đại Hóa Trang Bị" };
    }
    return {
      sceneId: "armory_equipment",
      titleOverride: isOfficer ? "Kiểm Tra Kỹ Thuật · Trang Bị" : "Bảo Quản Vũ Khí · Trang Bị",
    };
  }

  if (
    t.includes("hậu cần") ||
    t.includes("bảo đảm") ||
    t.includes("vật chất") ||
    t.includes("nguồn lực") ||
    t.includes("cân đối")
  ) {
    return {
      sceneId: "logistics_supply",
      titleOverride: isOfficer ? "Kiểm Tra Bảo Đảm Hậu Cần" : SCENE_TITLES.logistics_supply,
    };
  }

  if (t.includes("thao trường") || t.includes("xử lý tình huống")) {
    return { sceneId: isOfficer ? "field_inspection" : "firing_range" };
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
    return { sceneId: "report_desk" };
  }

  if (
    t.includes("kiểm tra") ||
    t.includes("đơn vị trực thuộc") ||
    t.includes("đánh giá") ||
    t.includes("hướng dẫn")
  ) {
    return { sceneId: "field_inspection" };
  }

  return { sceneId: isOfficer ? "report_desk" : "field_inspection" };
}

export function resolveDutyFilmSpec(activityText: string, familyId: string): DutyFilmSpec {
  const safeText = activityText?.trim() || "Đang thực hiện nhiệm vụ được giao";
  const normalized = normalizeText(safeText);
  const { sceneId, titleOverride } = detectSceneId(normalized, familyId);
  const protagonistRole = detectProtagonistRole(normalized, familyId);
  const venueScale = detectVenueScale(normalized, familyId);
  const isOfficer = !isEnlistedOrNcoFamily(familyId);

  return {
    sceneId,
    sceneTitle: titleOverride ?? SCENE_TITLES[sceneId],
    protagonistRole,
    venueScale,
    isOfficer,
    isSeniorCommand: isSeniorCommandFamily(familyId),
    variantSeed: hashText(`${familyId}:${safeText}`),
    activityText: safeText,
    familyId,
  };
}
