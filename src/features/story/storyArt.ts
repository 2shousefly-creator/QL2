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
  | "end_vong_vay_vo_tuyen"
  | "action_track_run"
  | "action_barracks_fold"
  | "action_tea_potato"
  | "action_letter_home"
  | "action_blue_notebook"
  | "action_armory_check"
  | "action_radio_morse"
  | "action_mud_convoy"
  | "action_night_patrol"
  | "action_camp_kitchen"
  | "action_sand_table"
  | "action_med_triage"
  | "action_flood_boat"
  | "action_radar_jam"
  | "action_secret_dossier"
  | "action_memorial_sunset"
  | "action_artillery_ridge"
  | "action_command_briefing";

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
  action_track_run: "/story-art/svg/action_track_run.svg",
  action_barracks_fold: "/story-art/svg/action_barracks_fold.svg",
  action_tea_potato: "/story-art/svg/action_tea_potato.svg",
  action_letter_home: "/story-art/svg/action_letter_home.svg",
  action_blue_notebook: "/story-art/svg/action_blue_notebook.svg",
  action_armory_check: "/story-art/svg/action_armory_check.svg",
  action_radio_morse: "/story-art/svg/action_radio_morse.svg",
  action_mud_convoy: "/story-art/svg/action_mud_convoy.svg",
  action_night_patrol: "/story-art/svg/action_night_patrol.svg",
  action_camp_kitchen: "/story-art/svg/action_camp_kitchen.svg",
  action_sand_table: "/story-art/svg/action_sand_table.svg",
  action_med_triage: "/story-art/svg/action_med_triage.svg",
  action_flood_boat: "/story-art/svg/action_flood_boat.svg",
  action_radar_jam: "/story-art/svg/action_radar_jam.svg",
  action_secret_dossier: "/story-art/svg/action_secret_dossier.svg",
  action_memorial_sunset: "/story-art/svg/action_memorial_sunset.svg",
  action_artillery_ridge: "/story-art/svg/action_artillery_ridge.svg",
  action_command_briefing: "/story-art/svg/action_command_briefing.svg",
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
  calm: "from-slate-950/75 via-slate-900/15 to-slate-950/35",
  warm: "from-amber-950/70 via-amber-900/10 to-slate-950/35",
  tense: "from-slate-950/80 via-sky-950/20 to-slate-950/45",
  urgent: "from-rose-950/75 via-amber-950/20 to-slate-950/45",
  somber: "from-slate-950/85 via-indigo-950/25 to-slate-950/50",
  default: "from-slate-950/75 via-slate-900/15 to-slate-950/40",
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

function pickVariant(nodeId: string, candidates: StorySceneId[]): StorySceneId {
  return candidates[hashString(nodeId) % candidates.length];
}

function matchSceneFromContext(node: StoryNode, chapterNumber: number): StorySceneId {
  const txt = normalizeVi(`${node.location ?? ""} ${node.id} ${node.text.slice(0, 320)}`);
  const has = (...terms: string[]) => terms.some((t) => txt.includes(t));

  // Concrete action / prop beats first -> alternate crisp SVG art and key scenes for rich frame-to-frame variety
  if (node.type === "dispatch" || has("morse", "tan so", "nhieu song", "mat ma", "co yeu", "148.725", "vo tuyen", "dien dai", "ong nghe")) {
    if (has("hac ung", "kenh rieng")) return pickVariant(node.id, ["hac_ung_radio_duel", "action_radio_morse"]);
    return pickVariant(node.id, ["action_radio_morse", "radio_cipher_bunker"]);
  }

  if (has("dong ho nut", "mat kinh nut", "tuong niem", "bia mo", "liet si", "khac ten", "vong hoa")) {
    return pickVariant(node.id, ["action_memorial_sunset", "cracked_watch_somber"]);
  }

  if (has("radar", "ang-ten", "tram radar", "gay nhieu", "linh_hi_sinh")) {
    return pickVariant(node.id, ["action_radar_jam", "radar_peak_under_fire"]);
  }

  if (has("xuong cuu ho", "day thung", "cat cau", "dong xiet", "lu quet", "cau van long")) {
    return pickVariant(node.id, ["action_flood_boat", chapterNumber >= 5 ? "thien_lang_white_flood" : "van_long_flood_bridge"]);
  }

  if (has("ho so mat", "ket sat", "tham tra", "doi chat", "toa an binh", "hoi dong ky luat", "ban cung")) {
    return pickVariant(node.id, ["action_secret_dossier", "hq_dossier_clash"]);
  }

  if (has("so bia xanh", "so xanh", "but chi 2b", "ghi chep", "cuon so", "ghi so", "so tay")) {
    return pickVariant(node.id, ["action_blue_notebook", "qt_lecture_library"]);
  }

  if (has("thu nha", "phong bi", "net chu", "gui ve nha", "la thu", "tam anh")) {
    return "action_letter_home";
  }

  if (has("chay bo", "san soi do", "vong san", "hanh quan", "bai chay", "cong chinh")) {
    return pickVariant(node.id, ["action_track_run", "qt_gate_dawn"]);
  }

  if (has("xep chan", "noi vu", "giuong tang", "phong b2", "gap chan", "vuong goc")) {
    return pickVariant(node.id, ["action_barracks_fold", "qt_barracks_banter"]);
  }

  if (has("tra dac", "khoai nuong", "khoai lang", "ca sat", "bi-dong", "uong nuoc", "am nuoc")) {
    return pickVariant(node.id, ["action_tea_potato", "tm_bunker_tea"]);
  }

  if (has("den pin", "kho sung", "kho vu khi", "lau sung", "so kho", "kiem kho", "chia khoa")) {
    return pickVariant(node.id, ["action_armory_check", "armory_inspection"]);
  }

  if (has("xe tai", "doc bun", "chuyen xe", "khuc cua", "day xe", "banh xe", "bac tai")) {
    return pickVariant(node.id, ["action_mud_convoy", "mud_convoy_truck"]);
  }

  if (has("sa ban", "ban do tac chien", "mui ten do", "giang duong", "luan van", "thu vien")) {
    return pickVariant(node.id, ["action_sand_table", "qt_lecture_library"]);
  }

  if (has("benh xa", "quan y", "tram xa", "bong bang", "thuoc sat trung", "cang cuu thuong", "cap cuu")) {
    return pickVariant(node.id, ["action_med_triage", chapterNumber >= 6 ? "bac_vuc_winter_pass" : "field_infirmary_rain"]);
  }

  if (has("bep", "anh nuoi", "va co", "khau co", "com nam", "noi chao", "nha an")) {
    return pickVariant(node.id, ["action_camp_kitchen", "huyen_ung_muster"]);
  }

  if (has("phao sang", "tuan tra", "phuc kich", "tap kich", "vong gac", "ca gac", "tieng sung")) {
    if (chapterNumber >= 5 || has("phao kich", "dan coi", "bach vu")) {
      return pickVariant(node.id, ["action_artillery_ridge", "bach_vu_ridge_artillery"]);
    }
    return pickVariant(node.id, ["action_night_patrol", "limestone_ambush", "tm_watchpost_storm"]);
  }

  if (has("hoi dong", "tong tham muu", "bo chi huy", "phong kinh", "thong soai", "xich phong", "phong tac chien")) {
    return pickVariant(node.id, ["action_command_briefing", chapterNumber >= 6 ? "supreme_staff_glass_room" : "xich_phong_warroom"]);
  }

  // Named geographic environments
  if (has("cau xich thuy", "xich thuy")) return "xich_thuy_bridge_battle";
  if (has("ban suong mu", "gia kien", "gia lang", "nha san")) return "ban_suong_mu";
  if (has("thien lang", "dap tran", "cua xa")) return "thien_lang_white_flood";
  if (has("long vu", "cau cang", "xa lan", "cang bien")) return "long_vu_port_books";
  if (has("bac vuc", "tuyet", "suong muoi", "ret")) return "bac_vuc_winter_pass";
  if (has("huyen ung", "128")) return "huyen_ung_muster";
  if (has("tang gia", "vuon rau", "hien nha", "thien minh")) return "tm_camp_morning";

  // Rich rotating fallback pool per mood & chapter
  if (node.mood === "somber") {
    return pickVariant(node.id, ["action_memorial_sunset", "cracked_watch_somber", "action_letter_home"]);
  }
  if (node.mood === "warm") {
    return pickVariant(node.id, chapterNumber === 1 ? ["action_barracks_fold", "action_tea_potato", "qt_barracks_banter"] : ["action_tea_potato", "action_camp_kitchen", "tm_bunker_tea"]);
  }
  if (node.mood === "urgent" || node.mood === "tense") {
    switch (chapterNumber) {
      case 1:
        return pickVariant(node.id, ["action_track_run", "action_night_patrol", "tm_watchpost_storm"]);
      case 2:
        return pickVariant(node.id, ["action_night_patrol", "limestone_ambush", "action_armory_check"]);
      case 3:
        return pickVariant(node.id, ["action_flood_boat", "van_long_flood_bridge", "action_radio_morse"]);
      case 4:
        return pickVariant(node.id, ["xich_thuy_bridge_battle", "action_sand_table", "action_med_triage"]);
      case 5:
        return pickVariant(node.id, ["action_artillery_ridge", "bach_vu_ridge_artillery", "action_secret_dossier"]);
      case 6:
        return pickVariant(node.id, ["action_radar_jam", "radar_peak_under_fire", "bac_vuc_winter_pass"]);
      case 7:
        return pickVariant(node.id, ["action_command_briefing", "hac_ung_radio_duel", "action_secret_dossier"]);
      default:
        return pickVariant(node.id, ["action_command_briefing", "supreme_staff_glass_room", "action_memorial_sunset"]);
    }
  }

  switch (chapterNumber) {
    case 1:
      return pickVariant(node.id, ["action_blue_notebook", "qt_gate_dawn", "action_barracks_fold"]);
    case 2:
      return pickVariant(node.id, ["tm_camp_morning", "action_tea_potato", "action_armory_check"]);
    case 3:
      return pickVariant(node.id, ["action_radio_morse", "radio_cipher_bunker", "action_mud_convoy"]);
    case 4:
      return pickVariant(node.id, ["action_sand_table", "xich_phong_warroom", "action_camp_kitchen"]);
    case 5:
      return pickVariant(node.id, ["action_secret_dossier", "hq_dossier_clash", "action_med_triage"]);
    case 6:
      return pickVariant(node.id, ["long_vu_port_books", "action_letter_home", "bac_vuc_winter_pass"]);
    case 7:
      return pickVariant(node.id, ["supreme_staff_glass_room", "action_command_briefing", "action_radio_morse"]);
    default:
      return pickVariant(node.id, ["action_memorial_sunset", "action_blue_notebook", "qt_gate_dawn"]);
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

export type PickedActionCategory =
  | "advance"
  | "protect"
  | "radio"
  | "inspect"
  | "rescue"
  | "speak"
  | "stealth"
  | "command";

export interface PickedActionArt {
  category: PickedActionCategory;
  accentHex: string;
}

export function resolvePickedActionArt(label: string): PickedActionArt {
  const txt = normalizeVi(label);
  const has = (...terms: string[]) => terms.some((t) => txt.includes(t));

  if (has("vo tuyen", "morse", "dien dai", "phat tin", "lien lac", "tan so", "kenh", "song")) {
    return { category: "radio", accentHex: "#38bdf8" };
  }
  if (has("cuu", "băng", "y te", "quan y", "so tan", "dan", "thuong binh", "keo len")) {
    return { category: "rescue", accentHex: "#fb7185" };
  }
  if (has("che chan", "bao ve", "giu vung", "chot", "phong ngu", "yem tro", "can lai")) {
    return { category: "protect", accentHex: "#34d399" };
  }
  if (has("kiem tra", "soi", "doc ky", "xem xet", "doi chieu", "tham tra", "ho so", "ghi")) {
    return { category: "inspect", accentHex: "#60a5fa" };
  }
  if (has("im lang", "bi mat", "an minh", "vong", "ngam", "rut lui", "giau", "ne")) {
    return { category: "stealth", accentHex: "#a78bfa" };
  }
  if (has("xung phong", "tien", "chay", "tan cong", "vuot", "thi dau", "but pha", "truy")) {
    return { category: "advance", accentHex: "#f59e0b" };
  }
  if (has("noi", "thuyet phuc", "canh bao", "tranh luan", "hoi", "giai thich", "keu goi", "xin")) {
    return { category: "speak", accentHex: "#fbbf24" };
  }
  return { category: "command", accentHex: "#10b981" };
}
