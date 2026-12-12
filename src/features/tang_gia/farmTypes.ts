export type CropId =
  | "carrot"
  | "cabbage"
  | "potato"
  | "tomato"
  | "strawberry"
  | "corn"
  | "pumpkin"
  | "watermelon"
  | "pineapple"
  | "banana"
  | "orange"
  | "mango"
  | "apple"
  | "pear"
  | "grape"
  | "dragon_fruit"
  | "avocado"
  | "durian"
  | "mangosteen";

export type AnimalTypeId =
  | "chicken"
  | "duck"
  | "quail"
  | "goose"
  | "muscovy_duck"
  | "turkey"
  | "guinea_fowl"
  | "pheasant"
  | "peafowl"
  | "ostrich";

export type FeedTypeId = "feed_normal" | "feed_good" | "feed_super";

export type FertilizerTypeId =
  | "fertilizer_nutrition_normal"
  | "fertilizer_growth_normal"
  | "fertilizer_nutrition_medium"
  | "fertilizer_growth_medium"
  | "fertilizer_nutrition_good"
  | "fertilizer_growth_good"
  | "fertilizer_nutrition_super"
  | "fertilizer_growth_super"
  | "fertilizer_premium_3"
  | "fertilizer_premium_2"
  | "fertilizer_premium_1";

export type FertilizerCategory = "nutrition" | "growth" | "premium";

export type EggTypeId =
  | "chicken_egg"
  | "duck_egg"
  | "quail_egg"
  | "goose_egg"
  | "muscovy_duck_egg"
  | "turkey_egg"
  | "guinea_fowl_egg"
  | "pheasant_egg"
  | "peafowl_egg"
  | "ostrich_egg";

export type RankIdentity = {
  familyId: string;
  tier: number | null;
};

export type CropDefinition = {
  id: CropId;
  name: string;
  seedCostGold: number;
  harvestGold: number;
  growthMs: number;
  harvestXp: number;
  requiredRank: RankIdentity;
};

export type AnimalDefinition = {
  id: AnimalTypeId;
  name: string;
  purchaseGold: number;
  eggIntervalMs: number;
  lifespanMs: number;
  eggTypeId: EggTypeId;
  eggSellGold: number;
  eggSellXp: number;
  requiredRank: RankIdentity;
};

export type FeedDefinition = {
  id: FeedTypeId;
  name: string;
  costGold: number;
  buffAmount: number; // trough fill % increase (currently 20)
  speedBonusPercent: number; // 10, 16, 25
  requiredRank: RankIdentity;
};

export type FertilizerDefinition = {
  id: FertilizerTypeId;
  name: string;
  category: FertilizerCategory;
  purchaseGold: number;
  xpBonusPct: number; // e.g. 0.04 -> +4% XP
  growthTimeReductionPct: number; // e.g. 0.04 -> -4% growth time
  requiredRank: RankIdentity;
  icon: string;
};

export type DayNightPhase = "day" | "night";
export type WeatherType = "sunny" | "rain" | "cool" | "calm";
export type SeasonType = "spring" | "summer" | "autumn" | "winter";
export type SoilMoistureBand =
  | "sufficient"
  | "normal"
  | "drying"
  | "thirsty"
  | "barren";
export type CropQualityPenalty =
  | "none"
  | "no_rare_perfect"
  | "common_only";
export type PestDamageLevel = "none" | "damaged" | "severe";

export type ItemQuality = "thuong" | "tot" | "hiem" | "hoan_my";

export type QualityBreakdown = Record<
  ItemQuality,
  {
    quantity: number;
    baseGold: number;
    qualityBonusGold: number;
    gold: number;
    baseXp: number;
    qualityBonusXp: number;
    xp: number;
  }
>;

export type EggQualitySlotData = {
  count: number;
  rainGoldBonus: number;
};

export type EggQualityInventory = Record<
  EggTypeId,
  Record<ItemQuality, EggQualitySlotData>
>;

export type WeatherExposureData = {
  sunny: number; // 0..1
  calm: number; // 0..1
  rain: number; // 0..1
  cool: number; // 0..1
};

export type WeatherExposureMs = Record<WeatherType, number>;

export type CropEconomySnapshot = { productivity: number; inputGold: number };

type UnlockedFarmPlotBase = {
  lastCropId?: CropId;
  economy?: CropEconomySnapshot;
  soilMoisture: number;
  soilMoistureUpdatedAt: number;
  lastFertilizerId?: FertilizerTypeId | null;
};

export type FarmPlotState =
  | { status: "locked" }
  | (UnlockedFarmPlotBase & {
      status: "empty";
    })
  | (UnlockedFarmPlotBase & {
      status: "growing";
      cropId: CropId;
      plantedAt: number;
      growthWorkTotalMs: number;
      growthWorkRemainingMs: number;
      growthLastUpdatedAt: number;
      fertilizerId?: FertilizerTypeId | null;
      fertilizerXpBonusPct?: number;
      growthTimeReductionPct?: number;
      weatherExposureMs: WeatherExposureMs;
      qualityPenalty: CropQualityPenalty;
      qualityRoll: number;
      rolledQuality?: ItemQuality;
      pestPressure: number;
      pestUpdatedAt: number;
      pestOutbreakAt: number | null;
      pestDamageLevel: PestDamageLevel;
    })
  | (UnlockedFarmPlotBase & {
      status: "ready";
      cropId: CropId;
      plantedAt: number;
      growthCompletedAt: number;
      fertilizerId?: FertilizerTypeId | null;
      fertilizerXpBonusPct?: number;
      growthTimeReductionPct?: number;
      weatherExposure?: WeatherExposureData;
      rainGoldBonusPct?: number;
      qualityPenalty: CropQualityPenalty;
      qualityRoll: number;
      rolledQuality?: ItemQuality;
      pestPressure: number;
      pestUpdatedAt: number;
      pestOutbreakAt: number | null;
      pestDamageLevel: PestDamageLevel;
    });

export type AnimalDeathCause = "old_age" | "starvation";

export type PenAnimalState = {
  instanceId: string;
  animalTypeId: AnimalTypeId;
  addedAt: number;
  /** Compatibility/presentation timestamp derived from the canonical workload. */
  nextEggAt: number;
  /** Canonical base workload for the current egg cycle. */
  eggWorkTotalMs?: number;
  /** Canonical remaining base workload; feed changes only the processing rate. */
  eggWorkRemainingMs?: number;
  /** Last wall-clock timestamp already reflected in eggWorkRemainingMs. */
  eggLastUpdatedAt?: number;
  lifeStartedAt: number;
  lifeEndsAt: number;
  deathAt: number | null;
  deathCause: AnimalDeathCause | null;
  isBuffed?: boolean;
  cycleStartedAt?: number;
};

export type AnimalDeathNotificationSummary = {
  total: number;
  oldAge: number;
  starvation: number;
};

// Type alias for backward compatibility across components
export type AnimalInstance = PenAnimalState;

export type FarmInventory = {
  seeds: Record<CropId, number>;
  animals: Record<AnimalTypeId, number>;
  feed: Record<FeedTypeId, number>;
  fertilizer: Record<FertilizerTypeId, number>;
  eggs: Record<EggTypeId, number>;
};

export type FarmUpgradeId = "well" | "trough" | "warehouse" | "boots";

export type FarmUpgradesState = Record<FarmUpgradeId, number>;

export type FarmLogisticsOrderKind =
  | "harvest"
  | "care"
  | "livestock";

export type FarmLogisticsOrder = {
  id: string;
  kind: FarmLogisticsOrderKind;
  title: string;
  description: string;
  target: number;
  progress: number;
  rewardGold: number;
  rewardXp: number;
  bonusSupply?: {
    category: "fertilizer" | "feed";
    id: FertilizerTypeId | FeedTypeId;
    count: number;
  };
  claimed: boolean;
};

export type FarmLogisticsState = {
  dateKey: string;
  rerollsUsed: number;
  bonusClaimed: boolean;
  orders: FarmLogisticsOrder[];
};

export type FarmAlmanacEntry = {
  count: number;
  perfectCount: number;
  goldEarned: number;
};

export type FarmAlmanacState = {
  crops: Partial<Record<CropId, FarmAlmanacEntry>>;
  animals: Partial<Record<AnimalTypeId, FarmAlmanacEntry>>;
  totalWaters: number;
  totalPestsTreated: number;
  totalFertilizersApplied: number;
  totalOrdersClaimed: number;
};

export type FarmSaveState = {
  life?: import('./cozy/companions').Life;
  worker?: import("./farmWorkerTypes").FarmWorkerState;
  goldRemainder?: number;
  xpRemainder?: number;
  schemaVersion: number;
  gold: number;
  inventory: FarmInventory;
  unlockedPlotCount: number;
  plots: FarmPlotState[];
  penAnimals: PenAnimalState[];
  /** Canonical trough amount (0..100) materialized at penFeedBuffUpdatedAt. */
  penFeedBuffValue: number;
  activeFeedSpeedBonus?: number; // current catalog: 0, 10, 16, 25
  /** Last wall-clock timestamp already reflected in penFeedBuffValue. */
  penFeedBuffUpdatedAt: number;
  /** Notification identity only; changes on successful refill, never on settlement. */
  pushFeedCycle?: string;
  penStarvationStartedAt?: number | null;
  pendingAnimalDeathNotification?: AnimalDeathNotificationSummary | null;
  lastSettledAt: number;
  weatherSeed?: number; // Deterministic seed for weather generation
  eggQualityInventory?: EggQualityInventory;
  upgrades?: FarmUpgradesState;
  logisticsOrders?: FarmLogisticsState;
  almanac?: FarmAlmanacState;
};

export type PlotUnlockDefinition = {
  plotIndex: number; // 0..23
  gold: number;
  requiredRank: RankIdentity | null;
  unlockedByDefault: boolean;
};
