import * as THREE from "three";
import { getUniformArtConfig } from "../../profile/uniform/uniformArtCatalog";

export type DutyUniformStyle = {
  familyId: string;
  label: string;
  jacketColor: number;
  trouserColor: number;
  collarColor: number;
  buttonColor: number;
  trimColor: number | null;
  shoulderBackingColor: number;
  collarStyle: "stand" | "fold";
  chestPockets: boolean;
  hipPockets: boolean;
  goldPiping: boolean;
  laurelCollar: boolean;
  trouserStripe: boolean;
  capColor: number;
  capVisorColor: number;
  skinTone?: number;
};

const FAMILY_ORDER = [
  "academy",
  "enlisted_1",
  "enlisted_2",
  "enlisted_3",
  "nco_1",
  "nco_2",
  "nco_3",
  "junior_1",
  "junior_2",
  "junior_3",
  "junior_4",
  "field_1",
  "field_2",
  "field_3",
  "field_4",
  "general_1",
  "general_2",
  "general_3",
  "general_4",
  "endgame_1",
  "endgame_grand_marshal",
  "endgame_2",
  "endgame_3",
  "endgame_4",
] as const;

const FAMILY_LABELS: Record<string, string> = {
  academy: "Học Viên",
  enlisted_1: "Binh Bét",
  enlisted_2: "Binh Nhì",
  enlisted_3: "Binh Nhất",
  nco_1: "Hạ Sĩ",
  nco_2: "Trung Sĩ",
  nco_3: "Thượng Sĩ",
  junior_1: "Thiếu Úy",
  junior_2: "Trung Úy",
  junior_3: "Thượng Úy",
  junior_4: "Đại Úy",
  field_1: "Thiếu Tá",
  field_2: "Trung Tá",
  field_3: "Thượng Tá",
  field_4: "Đại Tá",
  general_1: "Thiếu Tướng",
  general_2: "Trung Tướng",
  general_3: "Thượng Tướng",
  general_4: "Đại Tướng",
  endgame_1: "Thống Soái",
  endgame_grand_marshal: "Đại Thống Soái",
  endgame_2: "Nguyên Soái",
  endgame_3: "Đại Nguyên Soái",
  endgame_4: "Tổng Tư Lệnh",
};

export function getDutyUniformStyle(familyId: string): DutyUniformStyle {
  const id = FAMILY_ORDER.includes(familyId as any) ? familyId : "academy";
  const label = FAMILY_LABELS[id] ?? "Học Viên";

  if (id === "academy") {
    return {
      familyId: id,
      label,
      jacketColor: 0xeaf0f6,
      trouserColor: 0xd9e1eb,
      collarColor: 0xeaf0f6,
      buttonColor: 0xcfd8e3,
      trimColor: 0x8b98a8,
      shoulderBackingColor: 0xd8dee6,
      collarStyle: "stand",
      chestPockets: false,
      hipPockets: false,
      goldPiping: false,
      laurelCollar: false,
      trouserStripe: false,
      capColor: 0xeaf0f6,
      capVisorColor: 0x1e293b,
    };
  }

  if (id.startsWith("enlisted_")) {
    return {
      familyId: id,
      label,
      jacketColor: 0x4b5158,
      trouserColor: 0x363b40,
      collarColor: 0x4b5158,
      buttonColor: 0x737d89,
      trimColor: null,
      shoulderBackingColor: 0x2f343a,
      collarStyle: "fold",
      chestPockets: false,
      hipPockets: false,
      goldPiping: false,
      laurelCollar: false,
      trouserStripe: false,
      capColor: 0x4b5158,
      capVisorColor: 0x1e293b,
    };
  }

  if (id.startsWith("nco_")) {
    return {
      familyId: id,
      label,
      jacketColor: 0x565c64,
      trouserColor: 0x3b4046,
      collarColor: 0x565c64,
      buttonColor: 0xc9a555,
      trimColor: 0x949ba5,
      shoulderBackingColor: 0x363a40,
      collarStyle: "stand",
      chestPockets: true,
      hipPockets: false,
      goldPiping: false,
      laurelCollar: false,
      trouserStripe: false,
      capColor: 0x565c64,
      capVisorColor: 0x1e293b,
    };
  }

  if (id.startsWith("junior_")) {
    return {
      familyId: id,
      label,
      jacketColor: 0x254f37,
      trouserColor: 0x193827,
      collarColor: 0x254f37,
      buttonColor: 0xe6bf55,
      trimColor: 0xe6bf55,
      shoulderBackingColor: 0x224731,
      collarStyle: "stand",
      chestPockets: false,
      hipPockets: false,
      goldPiping: false,
      laurelCollar: false,
      trouserStripe: false,
      capColor: 0x254f37,
      capVisorColor: 0x111827,
    };
  }

  if (id.startsWith("field_")) {
    return {
      familyId: id,
      label,
      jacketColor: 0x1c3c68,
      trouserColor: 0x132948,
      collarColor: 0x1c3c68,
      buttonColor: 0xe6bf55,
      trimColor: 0xe6bf55,
      shoulderBackingColor: 0x173154,
      collarStyle: "stand",
      chestPockets: true,
      hipPockets: false,
      goldPiping: false,
      laurelCollar: false,
      trouserStripe: true,
      capColor: 0x1c3c68,
      capVisorColor: 0x0f172a,
    };
  }

  if (id.startsWith("general_")) {
    return {
      familyId: id,
      label,
      jacketColor: 0x7b2128,
      trouserColor: 0x2a1a20,
      collarColor: 0x7b2128,
      buttonColor: 0xebc65f,
      trimColor: 0xebc65f,
      shoulderBackingColor: 0x62181e,
      collarStyle: "stand",
      chestPockets: false,
      hipPockets: true,
      goldPiping: false,
      laurelCollar: false,
      trouserStripe: true,
      capColor: 0x7b2128,
      capVisorColor: 0x111827,
    };
  }

  if (id === "endgame_4") {
    return {
      familyId: id,
      label,
      jacketColor: 0xad3b1e,
      trouserColor: 0x181b22,
      collarColor: 0x161920,
      buttonColor: 0xf4cf64,
      trimColor: 0xf4cf64,
      shoulderBackingColor: 0x8f2916,
      collarStyle: "stand",
      chestPockets: false,
      hipPockets: true,
      goldPiping: true,
      laurelCollar: true,
      trouserStripe: true,
      capColor: 0xad3b1e,
      capVisorColor: 0x0f172a,
    };
  }

  // endgame_1, endgame_grand_marshal, endgame_2, endgame_3
  return {
    familyId: id,
    label,
    jacketColor: 0x1b2029,
    trouserColor: 0x13171f,
    collarColor: 0x1b2029,
    buttonColor: 0xf0c95c,
    trimColor: 0xf0c95c,
    shoulderBackingColor: 0x161b23,
    collarStyle: "stand",
    chestPockets: false,
    hipPockets: true,
    goldPiping: true,
    laurelCollar: true,
    trouserStripe: true,
    capColor: 0x1b2029,
    capVisorColor: 0x0b0f17,
  };
}

export function getPeerUniformFamily(
  playerFamilyId: string,
  relation: "peer" | "subordinate" | "superior"
): string {
  const idx = FAMILY_ORDER.indexOf(playerFamilyId as any);
  const safeIdx = idx >= 0 ? idx : 0;
  if (relation === "subordinate") {
    return FAMILY_ORDER[Math.max(0, safeIdx - 2)];
  }
  if (relation === "superior") {
    return FAMILY_ORDER[Math.min(FAMILY_ORDER.length - 1, safeIdx + 2)];
  }
  return FAMILY_ORDER[safeIdx];
}

const shoulderTextureCache = new Map<string, THREE.Texture>();
const textureLoader = new THREE.TextureLoader();

export function getShoulderBoardTexture(familyId: string): THREE.Texture {
  const art = getUniformArtConfig(familyId);
  const existing = shoulderTextureCache.get(art.familyId);
  if (existing) return existing;

  const tex = textureLoader.load(art.shoulderSrc, (loaded) => {
    loaded.needsUpdate = true;
  });
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  shoulderTextureCache.set(art.familyId, tex);
  return tex;
}
