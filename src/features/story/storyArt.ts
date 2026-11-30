import type { CharacterId, StoryNode } from "./storyTypes";

export type StorySceneId =
  | "qt_gate_dawn"
  | "qt_barracks_banter"
  | "qt_lecture_library"
  | "mud_convoy_truck"
  | "tm_watchpost_storm"
  | "tm_camp_morning"
  | "tm_bunker_tea"
  | "ban_suong_mu"
  | "limestone_ambush"
  | "radio_cipher_bunker"
  | "armory_inspection"
  | "van_long_flood_bridge"
  | "field_infirmary_rain"
  | "huyen_ung_muster"
  | "xich_phong_warroom"
  | "xich_thuy_bridge_battle"
  | "cracked_watch_somber"
  | "bach_vu_ridge_artillery"
  | "hq_dossier_clash"
  | "thien_lang_white_flood"
  | "bac_vuc_winter_pass"
  | "long_vu_port_books"
  | "radar_peak_under_fire"
  | "supreme_staff_glass_room"
  | "hac_ung_radio_duel"
  | "end_hoa_binh"
  | "end_thiet_huyet"
  | "end_giang_vien"
  | "end_nga_xuong"
  | "end_thoa_hiep"
  | "end_toa_an_binh"
  | "end_vong_vay_vo_tuyen";

export const STORY_CHARACTER_PORTRAITS: Record<Exclude<CharacterId, "player">, string> = {
  khang: "/story-art/chars/khang.webp",
  vinh: "/story-art/chars/vinh.webp",
  nam: "/story-art/chars/nam.webp",
  loc: "/story-art/chars/loc.webp",
  son: "/story-art/chars/son.webp",
  tam: "/story-art/chars/tam.webp",
  ha: "/story-art/chars/ha.webp",
  hung: "/story-art/chars/hung.webp",
  hac_ung: "/story-art/chars/hac_ung.webp",
  quang: "/story-art/chars/quang.webp",
  bay: "/story-art/chars/bay.webp",
  linh: "/story-art/chars/linh.webp",
  dung: "/story-art/chars/dung.webp",
  gia_lang: "/story-art/chars/gia_lang.webp",
  thao: "/story-art/chars/thao.webp",
};

export const STORY_SCENE_PATHS: Record<StorySceneId, string> = {
  qt_gate_dawn: "/story-art/scenes/qt_gate_dawn.webp",
  qt_barracks_banter: "/story-art/scenes/qt_barracks_banter.webp",
  qt_lecture_library: "/story-art/scenes/qt_lecture_library.webp",
  mud_convoy_truck: "/story-art/scenes/mud_convoy_truck.webp",
  tm_watchpost_storm: "/story-art/scenes/tm_watchpost_storm.webp",
  tm_camp_morning: "/story-art/scenes/tm_camp_morning.webp",
  tm_bunker_tea: "/story-art/scenes/tm_bunker_tea.webp",
  ban_suong_mu: "/story-art/scenes/ban_suong_mu.webp",
  limestone_ambush: "/story-art/scenes/limestone_ambush.webp",
  radio_cipher_bunker: "/story-art/scenes/radio_cipher_bunker.webp",
  armory_inspection: "/story-art/scenes/armory_inspection.webp",
  van_long_flood_bridge: "/story-art/scenes/van_long_flood_bridge.webp",
  field_infirmary_rain: "/story-art/scenes/field_infirmary_rain.webp",
  huyen_ung_muster: "/story-art/scenes/huyen_ung_muster.webp",
  xich_phong_warroom: "/story-art/scenes/xich_phong_warroom.webp",
  xich_thuy_bridge_battle: "/story-art/scenes/xich_thuy_bridge_battle.webp",
  cracked_watch_somber: "/story-art/scenes/cracked_watch_somber.webp",
  bach_vu_ridge_artillery: "/story-art/scenes/bach_vu_ridge_artillery.webp",
  hq_dossier_clash: "/story-art/scenes/hq_dossier_clash.webp",
  thien_lang_white_flood: "/story-art/scenes/thien_lang_white_flood.webp",
  bac_vuc_winter_pass: "/story-art/scenes/bac_vuc_winter_pass.webp",
  long_vu_port_books: "/story-art/scenes/long_vu_port_books.webp",
  radar_peak_under_fire: "/story-art/scenes/radar_peak_under_fire.webp",
  supreme_staff_glass_room: "/story-art/scenes/supreme_staff_glass_room.webp",
  hac_ung_radio_duel: "/story-art/scenes/hac_ung_radio_duel.webp",
  end_hoa_binh: "/story-art/scenes/end_hoa_binh.webp",
  end_thiet_huyet: "/story-art/scenes/end_thiet_huyet.webp",
  end_giang_vien: "/story-art/scenes/end_giang_vien.webp",
  end_nga_xuong: "/story-art/scenes/end_nga_xuong.webp",
  end_thoa_hiep: "/story-art/scenes/end_thoa_hiep.webp",
  end_toa_an_binh: "/story-art/scenes/end_toa_an_binh.webp",
  end_vong_vay_vo_tuyen: "/story-art/scenes/end_vong_vay_vo_tuyen.webp",
};

const ENDING_SCENE_MAP: Record<string, StorySceneId> = {
  ending_hoa_binh: "end_hoa_binh",
  ending_thiet_huyet: "end_thiet_huyet",
  ending_giang_vien: "end_giang_vien",
  ending_nga_xuong: "end_nga_xuong",
  ending_thoa_hiep: "end_thoa_hiep",
  ending_toa_an_binh: "end_toa_an_binh",
  ending_vong_vay_vo_tuyen: "end_vong_vay_vo_tuyen",
};

const FRAMING_CLASSES = [
  "object-center",
  "object-[35%_center]",
  "object-[65%_center]",
  "object-[center_35%]",
] as const;

const MOOD_OVERLAYS: Record<NonNullable<StoryNode["mood"]> | "default", string> = {
  calm: "from-slate-950/75 via-slate-900/20 to-slate-950/45",
  warm: "from-amber-950/70 via-amber-900/15 to-slate-950/45",
  tense: "from-slate-950/80 via-sky-950/25 to-slate-950/55",
  urgent: "from-rose-950/75 via-amber-950/25 to-slate-950/55",
  somber: "from-slate-950/85 via-indigo-950/30 to-slate-950/60",
  default: "from-slate-950/75 via-slate-900/20 to-slate-950/50",
};

function normalizeVi(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function getCharacterPortraitSrc(speaker?: CharacterId): string | null {
  if (!speaker || speaker === "player") return null;
  return STORY_CHARACTER_PORTRAITS[speaker] ?? null;
}

function matchSceneFromContext(node: StoryNode, chapterNumber: number): StorySceneId {
  const raw = `${node.location ?? ""} ${node.id} ${node.text.slice(0, 260)}`;
  const txt = normalizeVi(raw);

  const has = (...terms: string[]) => terms.some((t) => txt.includes(t));

  // Direct iconic battle / event / ending markers
  if (has("dong ho nut", "mat kinh nut", "liet si", "tuong niem", "khac ten", "bia mo")) {
    return "cracked_watch_somber";
  }
  if (has("tram radar", "ang-ten", "viec radar", "dinh nui radar", "linh_hi_sinh")) {
    return "radar_peak_under_fire";
  }
  if (has("hac ung", "kenh rieng", "148.725", "thoa hiep ngung ban", "soat tan so dich")) {
    return "hac_ung_radio_duel";
  }
  if (has("phong sa ban trung tam", "tong tham muu", "hoi dong thong soai", "hoi dong quoc phong", "bo chi huy toi cao", "hoi truong kin")) {
    return "supreme_staff_glass_room";
  }
  if (has("cau xich thuy", "xich thuy")) {
    return "xich_thuy_bridge_battle";
  }
  if (has("cau van long", "cat cau", "da trang", "khe thuong nguon") || (chapterNumber === 3 && has("lu quet", "bo tay", "bo dong"))) {
    return "van_long_flood_bridge";
  }
  if (has("ban suong mu", "gia kien", "gia lang", "nha san")) {
    return "ban_suong_mu";
  }
  if (has("thien lang", "dap tran", "cua xa", "go tram", "xuong cuu ho", "vung lu")) {
    return "thien_lang_white_flood";
  }
  if (has("long vu", "cau cang", "tuyen sach", "xa lan", "cang bien")) {
    return "long_vu_port_books";
  }
  if (has("bach vu", "412")) {
    return has("ho so", "lam sach", "doi chat", "hung") ? "hq_dossier_clash" : "bach_vu_ridge_artillery";
  }
  if (has("bac vuc", "tuyet", "suong muoi", "am do", "deo da")) {
    return "bac_vuc_winter_pass";
  }
  if (has("huyen ung", "128", "hang quan", "va goc co")) {
    return "huyen_ung_muster";
  }
  if (has("kho vu khi", "kho sung", "so kho", "bao quan sung")) {
    return "armory_inspection";
  }
  if (has("benh xa", "quan y", "tram xa", "bong bang", "thuoc sat trung", "tram y te")) {
    return chapterNumber >= 6 && has("dien", "lanh", "ret", "bac vuc") ? "bac_vuc_winter_pass" : "field_infirmary_rain";
  }
  if (has("xe tai", "doc bun", "chuyen xe", "khuc cua", "keo gung", "bac tai")) {
    return "mud_convoy_truck";
  }
  if (has("giuong tang", "phong b2", "xep chan", "noi vu", "khu nha o")) {
    return "qt_barracks_banter";
  }
  if (has("thu vien", "giang duong", "hoc vien", "luan van", "hoc thuyet", "cong truong", "san soi do", "quang trung")) {
    return has("cong chinh", "san tap", "soi do", "hanh quan", "chay bo") ? "qt_gate_dawn" : "qt_lecture_library";
  }
  if (has("bep", "nha an", "tra dac", "mi tom", "bi-dong", "can tin", "com nam", "anh nuoi")) {
    return "tm_bunker_tea";
  }
  if (has("ho so mat", "tham tra", "doi chat", "xac minh", "hoi dong ky luat", "toa an binh")) {
    return chapterNumber <= 4 ? "xich_phong_warroom" : "hq_dossier_clash";
  }
  if (has("xich phong", "phong tac chien")) {
    return "xich_phong_warroom";
  }
  if (has("ham thong tin", "vo tuyen", "mat ma", "morse", "nhieu song", "co yeu", "dai phat") || node.type === "dispatch") {
    return chapterNumber >= 6 ? "supreme_staff_glass_room" : "radio_cipher_bunker";
  }
  if (has("vong gac", "gac dem", "ca gac") && (node.mood === "urgent" || node.mood === "tense" || has("set", "mat dien", "giong", "mua"))) {
    return "tm_watchpost_storm";
  }
  if (has("phuc kich", "tap kich", "tuan tra", "no sung", "dan coi", "trinh sat") && (node.mood === "urgent" || node.mood === "tense")) {
    return chapterNumber >= 5 ? "bach_vu_ridge_artillery" : "limestone_ambush";
  }
  if (has("tang gia", "vuon rau", "chuong ga", "san tieu doi", "hiên nha", "thien minh")) {
    return "tm_camp_morning";
  }

  // Fallback by chapter & mood
  if (node.mood === "somber") {
    return chapterNumber >= 6 ? "bac_vuc_winter_pass" : "cracked_watch_somber";
  }
  if (node.mood === "warm") {
    return chapterNumber === 1 ? "qt_barracks_banter" : "tm_bunker_tea";
  }
  if (node.mood === "urgent" || node.mood === "tense") {
    switch (chapterNumber) {
      case 1:
        return "tm_watchpost_storm";
      case 2:
        return "limestone_ambush";
      case 3:
        return "van_long_flood_bridge";
      case 4:
        return "xich_thuy_bridge_battle";
      case 5:
        return "bach_vu_ridge_artillery";
      case 6:
        return "radar_peak_under_fire";
      case 7:
        return "hac_ung_radio_duel";
      default:
        return "supreme_staff_glass_room";
    }
  }

  switch (chapterNumber) {
    case 1:
      return "qt_gate_dawn";
    case 2:
      return "tm_camp_morning";
    case 3:
      return "radio_cipher_bunker";
    case 4:
      return "xich_phong_warroom";
    case 5:
      return "hq_dossier_clash";
    case 6:
      return "long_vu_port_books";
    case 7:
      return "supreme_staff_glass_room";
    default:
      return "end_hoa_binh";
  }
}

export interface ResolvedNodeArt {
  sceneId: StorySceneId;
  sceneSrc: string;
  charSrc: string | null;
  framingClass: string;
  moodOverlayClass: string;
}

export function resolveStoryNodeArt(node: StoryNode, chapterNumber: number): ResolvedNodeArt {
  let sceneId: StorySceneId;
  if (node.sceneArt && node.sceneArt in STORY_SCENE_PATHS) {
    sceneId = node.sceneArt as StorySceneId;
  } else if (node.endingId && node.endingId in ENDING_SCENE_MAP) {
    sceneId = ENDING_SCENE_MAP[node.endingId];
  } else {
    sceneId = matchSceneFromContext(node, chapterNumber);
  }

  const framingClass = FRAMING_CLASSES[hashString(node.id) % FRAMING_CLASSES.length];
  const moodOverlayClass = MOOD_OVERLAYS[node.mood ?? "default"];

  return {
    sceneId,
    sceneSrc: STORY_SCENE_PATHS[sceneId],
    charSrc: getCharacterPortraitSrc(node.speaker),
    framingClass,
    moodOverlayClass,
  };
}
