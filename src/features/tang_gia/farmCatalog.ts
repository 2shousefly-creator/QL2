import { REAL_MS_PER_FARM_HOUR } from "./farmClock";
import {
  AnimalDefinition,
  CropDefinition,
  EggTypeId,
  FeedDefinition,
  FertilizerDefinition,
  PlotUnlockDefinition,
} from "./farmTypes";

// Base durations are authored in Tăng Gia hours. Settlement and saved
// deadlines continue to use elapsed milliseconds, including offline time.
export const CROP_CATALOG: CropDefinition[] = [
  {
    id: "carrot",
    name: "Cà Rốt",
    seedCostGold: 0,
    harvestGold: 10,
    growthMs: 10 * REAL_MS_PER_FARM_HOUR,
    harvestXp: 2.5,
    requiredRank: { familyId: "hoc_vien", tier: null },
  },
  {
    id: "cabbage",
    name: "Cải Bắp",
    seedCostGold: 5,
    harvestGold: 14,
    growthMs: 14 * REAL_MS_PER_FARM_HOUR,
    harvestXp: 4,
    requiredRank: { familyId: "binh_bet", tier: null },
  },
  {
    id: "potato",
    name: "Khoai Tây",
    seedCostGold: 8,
    harvestGold: 30,
    growthMs: 18 * REAL_MS_PER_FARM_HOUR,
    harvestXp: 7.5,
    requiredRank: { familyId: "binh_nhi", tier: null },
  },
  {
    id: "tomato",
    name: "Cà Chua",
    seedCostGold: 11,
    harvestGold: 40,
    growthMs: 22 * REAL_MS_PER_FARM_HOUR,
    harvestXp: 10,
    requiredRank: { familyId: "binh_nhat", tier: null },
  },
  {
    id: "strawberry",
    name: "Dâu Tây",
    seedCostGold: 15,
    harvestGold: 50,
    growthMs: 26 * REAL_MS_PER_FARM_HOUR,
    harvestXp: 13.5,
    requiredRank: { familyId: "ha_si", tier: null },
  },
  {
    id: "corn",
    name: "Ngô",
    seedCostGold: 20,
    harvestGold: 70,
    growthMs: 30 * REAL_MS_PER_FARM_HOUR,
    harvestXp: 18.5,
    requiredRank: { familyId: "trung_si", tier: null },
  },
  {
    id: "pumpkin",
    name: "Bí Đỏ",
    seedCostGold: 30,
    harvestGold: 100,
    growthMs: 36 * REAL_MS_PER_FARM_HOUR,
    harvestXp: 24,
    requiredRank: { familyId: "thuong_si", tier: null },
  },
  {
    id: "watermelon",
    name: "Dưa Hấu",
    seedCostGold: 40,
    harvestGold: 140,
    growthMs: 42 * REAL_MS_PER_FARM_HOUR,
    harvestXp: 30,
    requiredRank: { familyId: "thieu_uy", tier: null },
  },
  {
    id: "pineapple",
    name: "Dứa",
    seedCostGold: 55,
    harvestGold: 190,
    growthMs: 48 * REAL_MS_PER_FARM_HOUR,
    harvestXp: 37.5,
    requiredRank: { familyId: "trung_uy", tier: null },
  },
  {
    id: "banana",
    name: "Chuối",
    seedCostGold: 80,
    harvestGold: 240,
    growthMs: 56 * REAL_MS_PER_FARM_HOUR,
    harvestXp: 47,
    requiredRank: { familyId: "thuong_uy", tier: null },
  },
  {
    id: "orange",
    name: "Cam",
    seedCostGold: 100,
    harvestGold: 290,
    growthMs: 64 * REAL_MS_PER_FARM_HOUR,
    harvestXp: 53.5,
    requiredRank: { familyId: "dai_uy", tier: null },
  },
  {
    id: "mango",
    name: "Xoài",
    seedCostGold: 125,
    harvestGold: 340,
    growthMs: 72 * REAL_MS_PER_FARM_HOUR,
    harvestXp: 60.5,
    requiredRank: { familyId: "thieu_ta", tier: null },
  },
  {
    id: "apple",
    name: "Táo",
    seedCostGold: 148,
    harvestGold: 390,
    growthMs: 80 * REAL_MS_PER_FARM_HOUR,
    harvestXp: 71,
    requiredRank: { familyId: "trung_ta", tier: null },
  },
  {
    id: "pear",
    name: "Lê",
    seedCostGold: 170,
    harvestGold: 440,
    growthMs: 88 * REAL_MS_PER_FARM_HOUR,
    harvestXp: 83.5,
    requiredRank: { familyId: "thuong_ta", tier: null },
  },
  {
    id: "grape",
    name: "Nho",
    seedCostGold: 203,
    harvestGold: 500,
    growthMs: 96 * REAL_MS_PER_FARM_HOUR,
    harvestXp: 99,
    requiredRank: { familyId: "dai_ta", tier: null },
  },
  {
    id: "dragon_fruit",
    name: "Lúa",
    seedCostGold: 230,
    harvestGold: 560,
    growthMs: 108 * REAL_MS_PER_FARM_HOUR,
    harvestXp: 113.5,
    requiredRank: { familyId: "thieu_tuong", tier: null },
  },
  {
    id: "avocado",
    name: "Bơ",
    seedCostGold: 260,
    harvestGold: 620,
    growthMs: 120 * REAL_MS_PER_FARM_HOUR,
    harvestXp: 132,
    requiredRank: { familyId: "trung_tuong", tier: null },
  },
  {
    id: "durian",
    name: "Sầu Riêng",
    seedCostGold: 290,
    harvestGold: 690,
    growthMs: 144 * REAL_MS_PER_FARM_HOUR,
    harvestXp: 155,
    requiredRank: { familyId: "thuong_tuong", tier: null },
  },
  {
    id: "mangosteen",
    name: "Măng Cụt",
    seedCostGold: 330,
    harvestGold: 760,
    growthMs: 168 * REAL_MS_PER_FARM_HOUR,
    harvestXp: 190,
    requiredRank: { familyId: "dai_tuong", tier: null },
  },
];

export const ANIMAL_CATALOG: AnimalDefinition[] = [
  {
    id: "chicken",
    name: "Gà",
    purchaseGold: 0,
    eggIntervalMs: 10 * REAL_MS_PER_FARM_HOUR,
    lifespanMs: 400 * REAL_MS_PER_FARM_HOUR,
    eggTypeId: "chicken_egg",
    eggSellGold: 9,
    eggSellXp: 1.5,
    requiredRank: { familyId: "hoc_vien", tier: null },
  },
  {
    id: "duck",
    name: "Vịt",
    purchaseGold: 6,
    eggIntervalMs: 12 * REAL_MS_PER_FARM_HOUR,
    lifespanMs: 424 * REAL_MS_PER_FARM_HOUR,
    eggTypeId: "duck_egg",
    eggSellGold: 15,
    eggSellXp: 2.5,
    requiredRank: { familyId: "binh_nhi", tier: null },
  },
  {
    id: "quail",
    name: "Chim Cút",
    purchaseGold: 9,
    eggIntervalMs: 15 * REAL_MS_PER_FARM_HOUR,
    lifespanMs: 448 * REAL_MS_PER_FARM_HOUR,
    eggTypeId: "quail_egg",
    eggSellGold: 21,
    eggSellXp: 3.5,
    requiredRank: { familyId: "ha_si", tier: null },
  },
  {
    id: "goose",
    name: "Ngỗng",
    purchaseGold: 14,
    eggIntervalMs: 18 * REAL_MS_PER_FARM_HOUR,
    lifespanMs: 472 * REAL_MS_PER_FARM_HOUR,
    eggTypeId: "goose_egg",
    eggSellGold: 45,
    eggSellXp: 7.5,
    requiredRank: { familyId: "thuong_si", tier: null },
  },
  {
    id: "muscovy_duck",
    name: "Ngan",
    purchaseGold: 20,
    eggIntervalMs: 21 * REAL_MS_PER_FARM_HOUR,
    lifespanMs: 496 * REAL_MS_PER_FARM_HOUR,
    eggTypeId: "muscovy_duck_egg",
    eggSellGold: 63,
    eggSellXp: 10.5,
    requiredRank: { familyId: "trung_uy", tier: null },
  },
  {
    id: "turkey",
    name: "Gà Tây",
    purchaseGold: 34,
    eggIntervalMs: 24 * REAL_MS_PER_FARM_HOUR,
    lifespanMs: 520 * REAL_MS_PER_FARM_HOUR,
    eggTypeId: "turkey_egg",
    eggSellGold: 87,
    eggSellXp: 14.5,
    requiredRank: { familyId: "dai_uy", tier: null },
  },
  {
    id: "guinea_fowl",
    name: "Gà Sao",
    purchaseGold: 46,
    eggIntervalMs: 28 * REAL_MS_PER_FARM_HOUR,
    lifespanMs: 544 * REAL_MS_PER_FARM_HOUR,
    eggTypeId: "guinea_fowl_egg",
    eggSellGold: 108,
    eggSellXp: 18,
    requiredRank: { familyId: "trung_ta", tier: null },
  },
  {
    id: "pheasant",
    name: "Chim Trĩ",
    purchaseGold: 60,
    eggIntervalMs: 33 * REAL_MS_PER_FARM_HOUR,
    lifespanMs: 568 * REAL_MS_PER_FARM_HOUR,
    eggTypeId: "pheasant_egg",
    eggSellGold: 129,
    eggSellXp: 21.5,
    requiredRank: { familyId: "dai_ta", tier: null },
  },
  {
    id: "peafowl",
    name: "Công",
    purchaseGold: 72,
    eggIntervalMs: 36 * REAL_MS_PER_FARM_HOUR,
    lifespanMs: 592 * REAL_MS_PER_FARM_HOUR,
    eggTypeId: "peafowl_egg",
    eggSellGold: 165,
    eggSellXp: 27.5,
    requiredRank: { familyId: "trung_tuong", tier: null },
  },
  {
    id: "ostrich",
    name: "Đà Điểu",
    purchaseGold: 90,
    eggIntervalMs: 42 * REAL_MS_PER_FARM_HOUR,
    lifespanMs: 616 * REAL_MS_PER_FARM_HOUR,
    eggTypeId: "ostrich_egg",
    eggSellGold: 189,
    eggSellXp: 31.5,
    requiredRank: { familyId: "dai_tuong", tier: null },
  },
];

export const FEED_CATALOG: FeedDefinition[] = [
  {
    id: "feed_normal",
    name: "Thức ăn loại thường",
    costGold: 10,
    buffAmount: 20,
    speedBonusPercent: 10,
    requiredRank: { familyId: "hoc_vien", tier: null },
  },
  {
    id: "feed_good",
    name: "Thức ăn loại tốt",
    costGold: 10,
    buffAmount: 20,
    speedBonusPercent: 16,
    requiredRank: { familyId: "ha_si", tier: null },
  },
  {
    id: "feed_super",
    name: "Thức ăn siêu tốt",
    costGold: 10,
    buffAmount: 20,
    speedBonusPercent: 25,
    requiredRank: { familyId: "thieu_uy", tier: null },
  },
];

export const FERTILIZER_CATALOG: FertilizerDefinition[] = [
  {
    id: "fertilizer_nutrition_normal",
    name: "Phân Dinh Dưỡng Loại Thường",
    category: "nutrition",
    purchaseGold: 3,
    xpBonusPct: 0.04,
    growthTimeReductionPct: 0,
    requiredRank: { familyId: "binh_nhi", tier: null },
    icon: "🌱",
  },
  {
    id: "fertilizer_growth_normal",
    name: "Phân Tăng Trưởng Loại Thường",
    category: "growth",
    purchaseGold: 3,
    xpBonusPct: 0,
    growthTimeReductionPct: 0.04,
    requiredRank: { familyId: "binh_nhi", tier: null },
    icon: "⏱",
  },
  {
    id: "fertilizer_nutrition_medium",
    name: "Phân Dinh Dưỡng Loại Vừa",
    category: "nutrition",
    purchaseGold: 6,
    xpBonusPct: 0.07,
    growthTimeReductionPct: 0,
    requiredRank: { familyId: "ha_si", tier: null },
    icon: "🌱",
  },
  {
    id: "fertilizer_growth_medium",
    name: "Phân Tăng Trưởng Loại Vừa",
    category: "growth",
    purchaseGold: 6,
    xpBonusPct: 0,
    growthTimeReductionPct: 0.07,
    requiredRank: { familyId: "ha_si", tier: null },
    icon: "⏱",
  },
  {
    id: "fertilizer_nutrition_good",
    name: "Phân Dinh Dưỡng Loại Tốt",
    category: "nutrition",
    purchaseGold: 20,
    xpBonusPct: 0.10,
    growthTimeReductionPct: 0,
    requiredRank: { familyId: "thieu_uy", tier: null },
    icon: "🌱",
  },
  {
    id: "fertilizer_growth_good",
    name: "Phân Tăng Trưởng Loại Tốt",
    category: "growth",
    purchaseGold: 20,
    xpBonusPct: 0,
    growthTimeReductionPct: 0.10,
    requiredRank: { familyId: "thieu_uy", tier: null },
    icon: "⏱",
  },
  {
    id: "fertilizer_nutrition_super",
    name: "Phân Dinh Dưỡng Loại Siêu Tốt",
    category: "nutrition",
    purchaseGold: 55,
    xpBonusPct: 0.15,
    growthTimeReductionPct: 0,
    requiredRank: { familyId: "thieu_ta", tier: null },
    icon: "🌱",
  },
  {
    id: "fertilizer_growth_super",
    name: "Phân Tăng Trưởng Loại Siêu Tốt",
    category: "growth",
    purchaseGold: 55,
    xpBonusPct: 0,
    growthTimeReductionPct: 0.15,
    requiredRank: { familyId: "thieu_ta", tier: null },
    icon: "⏱",
  },
  {
    id: "fertilizer_premium_3",
    name: "Phân Cao Cấp Loại 3",
    category: "premium",
    purchaseGold: 75,
    xpBonusPct: 0.15,
    growthTimeReductionPct: 0.15,
    requiredRank: { familyId: "dai_ta", tier: null },
    icon: "✨",
  },
  {
    id: "fertilizer_premium_2",
    name: "Phân Cao Cấp Loại 2",
    category: "premium",
    purchaseGold: 100,
    xpBonusPct: 0.2,
    growthTimeReductionPct: 0.2,
    requiredRank: { familyId: "trung_tuong", tier: null },
    icon: "✨",
  },
  {
    id: "fertilizer_premium_1",
    name: "Phân Cao Cấp Loại 1",
    category: "premium",
    purchaseGold: 130,
    xpBonusPct: 0.25,
    growthTimeReductionPct: 0.25,
    requiredRank: { familyId: "dai_tuong", tier: null },
    icon: "✨",
  },
];

const EGG_NAME_MAP: Record<EggTypeId, string> = {
  chicken_egg: "Trứng Gà",
  duck_egg: "Trứng Vịt",
  quail_egg: "Trứng Chim Cút",
  goose_egg: "Trứng Ngỗng",
  muscovy_duck_egg: "Trứng Ngan",
  turkey_egg: "Trứng Gà Tây",
  guinea_fowl_egg: "Trứng Gà Sao",
  pheasant_egg: "Trứng Chim Trĩ",
  peafowl_egg: "Trứng Công",
  ostrich_egg: "Trứng Đà Điểu",
};

/**
 * Egg prices are derived from ANIMAL_CATALOG so the store, pen and actual sale
 * always use the same source of truth.
 */
export const EGG_INFO_MAP = Object.fromEntries(
  ANIMAL_CATALOG.map((animal) => [
    animal.eggTypeId,
    {
      name: EGG_NAME_MAP[animal.eggTypeId],
      sellGold: animal.eggSellGold,
      sellXp: animal.eggSellXp,
      animalName: animal.name,
    },
  ])
) as Record<
  EggTypeId,
  { name: string; sellGold: number; sellXp: number; animalName: string }
>;

export const FARM_PLOT_COUNT = 24;
export const FARM_PLOT_UNLOCKS: PlotUnlockDefinition[] = [
  { plotIndex: 0, gold: 0, requiredRank: null, unlockedByDefault: true },
  { plotIndex: 1, gold: 0, requiredRank: null, unlockedByDefault: true },
  { plotIndex: 2, gold: 15, requiredRank: { familyId: "enlisted_3", tier: null }, unlockedByDefault: false },
  { plotIndex: 3, gold: 25, requiredRank: { familyId: "nco_1", tier: null }, unlockedByDefault: false },
  { plotIndex: 4, gold: 40, requiredRank: { familyId: "nco_2", tier: null }, unlockedByDefault: false },
  { plotIndex: 5, gold: 65, requiredRank: { familyId: "junior_1", tier: null }, unlockedByDefault: false },
  { plotIndex: 6, gold: 95, requiredRank: { familyId: "junior_1", tier: null }, unlockedByDefault: false },
  { plotIndex: 7, gold: 135, requiredRank: { familyId: "junior_2", tier: null }, unlockedByDefault: false },
  { plotIndex: 8, gold: 180, requiredRank: { familyId: "junior_3", tier: null }, unlockedByDefault: false },
  { plotIndex: 9, gold: 230, requiredRank: { familyId: "junior_4", tier: null }, unlockedByDefault: false },
  { plotIndex: 10, gold: 285, requiredRank: { familyId: "field_1", tier: null }, unlockedByDefault: false },
  { plotIndex: 11, gold: 350, requiredRank: { familyId: "field_1", tier: null }, unlockedByDefault: false },
  { plotIndex: 12, gold: 425, requiredRank: { familyId: "field_2", tier: null }, unlockedByDefault: false },
  { plotIndex: 13, gold: 500, requiredRank: { familyId: "field_3", tier: null }, unlockedByDefault: false },
  { plotIndex: 14, gold: 585, requiredRank: { familyId: "field_3", tier: null }, unlockedByDefault: false },
  { plotIndex: 15, gold: 680, requiredRank: { familyId: "field_4", tier: null }, unlockedByDefault: false },
  { plotIndex: 16, gold: 780, requiredRank: { familyId: "general_1", tier: null }, unlockedByDefault: false },
  { plotIndex: 17, gold: 885, requiredRank: { familyId: "general_1", tier: null }, unlockedByDefault: false },
  { plotIndex: 18, gold: 995, requiredRank: { familyId: "general_2", tier: null }, unlockedByDefault: false },
  { plotIndex: 19, gold: 1115, requiredRank: { familyId: "general_2", tier: null }, unlockedByDefault: false },
  { plotIndex: 20, gold: 1240, requiredRank: { familyId: "general_3", tier: null }, unlockedByDefault: false },
  { plotIndex: 21, gold: 1375, requiredRank: { familyId: "general_3", tier: null }, unlockedByDefault: false },
  { plotIndex: 22, gold: 1515, requiredRank: { familyId: "general_4", tier: null }, unlockedByDefault: false },
  { plotIndex: 23, gold: 1665, requiredRank: { familyId: "general_4", tier: null }, unlockedByDefault: false },
];

/**
 * Formats egg countdown timer for animal egg production display.
 * Rules:
 * - >= 1 hour: XXh:YYm
 * - < 1 hour and >= 1 minute: XXm:YYs
 * - < 1 minute: XXs
 */
export function formatEggCountdown(remainingMs: number): string {
  const ms = Math.max(0, remainingMs);
  const pad2 = (num: number) => String(num).padStart(2, "0");

  if (ms >= 3_600_000) {
    const hours = Math.floor(ms / 3_600_000);
    const minutes = Math.floor((ms % 3_600_000) / 60_000);
    return `${pad2(hours)}h:${pad2(minutes)}m`;
  }

  if (ms >= 60_000) {
    const minutes = Math.floor(ms / 60_000);
    const seconds = Math.floor((ms % 60_000) / 1000);
    return `${pad2(minutes)}m:${pad2(seconds)}s`;
  }

  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${pad2(seconds)}s`;
}

