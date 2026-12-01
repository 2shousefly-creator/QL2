import {
  getNormalTroughDurationMs,
  isAnimalDead,
  PEN_STARVATION_DURATION_MS,
} from "../features/tang_gia/animalLifecycle";
import { ANIMAL_CATALOG, CROP_CATALOG, EGG_INFO_MAP } from "../features/tang_gia/farmCatalog";
import { getFarmProductivity, normalizeCropReward, roundFarmXp } from "../features/tang_gia/farmEconomy";
import {
  applyQualityMultiplier,
  computeEggCompletionTime,
  getEffectiveCropHarvestPreview,
  getProjectedCropCompletionAt,
  rankAtLeast,
} from "../features/tang_gia/farmEngine";
import { DEFAULT_FARM_WEATHER_SEED } from "../features/tang_gia/farmMigration";
import type { EggTypeId, ItemQuality } from "../features/tang_gia/farmTypes";
import {
  getSoilMoistureLossMultiplier,
  getTroughDurationMultiplier,
  getWarehouseXpMultiplier,
} from "../features/tang_gia/farmUpgrades";
import { QUALITY_CONFIG } from "../features/tang_gia/weatherEngine";
import { gameConfig } from "./config";
import { calculateMsToEarnTicksWithEnergy } from "./energyEngine";
import { RANK_STEPS } from "./rankBuilder";
import type { GameState } from "./types";

export type ProjectedFarmXpEvent = {
  atMs: number;
  xpTicks: number;
  source: "crop" | "egg";
};

const MAX_FORECAST_HORIZON_MS = 30 * 86_400_000;
const MS_PER_ENERGY_PERCENT = 12_000;
const QUALITY_TIERS: readonly ItemQuality[] = ["thuong", "tot", "hiem", "hoan_my"];

/**
 * Integrates exact XP ticks earned over `durationMs` in `direct_online` mode
 * starting from `startEnergy`, accounting for energy tier transitions (x4 -> x3 -> x2 -> x1).
 */
export function earnTicksOverDurationWithEnergy(
  startEnergy: number,
  durationMs: number
): { earnedTicks: number; endEnergy: number } {
  if (durationMs <= 0) {
    return { earnedTicks: 0, endEnergy: Math.max(0, Math.min(100, startEnergy)) };
  }

  let remMs = durationMs;
  let energy = Math.max(0, Math.min(100, startEnergy));
  let earnedTicks = 0;

  if (energy >= 67 && remMs > 0) {
    const maxMs = (energy - 67) * MS_PER_ENERGY_PERCENT;
    const usedMs = Math.min(remMs, maxMs);
    earnedTicks += usedMs * 40;
    energy -= usedMs / MS_PER_ENERGY_PERCENT;
    remMs -= usedMs;
  }

  if (energy >= 33 && remMs > 0) {
    const maxMs = (energy - 33) * MS_PER_ENERGY_PERCENT;
    const usedMs = Math.min(remMs, maxMs);
    earnedTicks += usedMs * 30;
    energy -= usedMs / MS_PER_ENERGY_PERCENT;
    remMs -= usedMs;
  }

  if (energy > 0 && remMs > 0) {
    const maxMs = energy * MS_PER_ENERGY_PERCENT;
    const usedMs = Math.min(remMs, maxMs);
    earnedTicks += usedMs * 20;
    energy -= usedMs / MS_PER_ENERGY_PERCENT;
    remMs -= usedMs;
  }

  if (remMs > 0) {
    earnedTicks += remMs * 10;
    energy = 0;
  }

  return {
    earnedTicks,
    endEnergy: Math.max(0, Math.min(100, energy)),
  };
}

/**
 * Collects upcoming XP events from Tăng Gia crops (ready, growing, and worker replant cycles)
 * and animal eggs (stocked inventory + future egg cycles) up to `horizonMs` without mutating state.
 */
export function collectProjectedFarmXpEvents(
  state: GameState,
  nowMs: number,
  horizonMs: number
): ProjectedFarmXpEvent[] {
  const farm = state.farm;
  if (!farm) return [];

  const safeHorizon = Math.max(nowMs, Math.min(horizonMs, nowMs + MAX_FORECAST_HORIZON_MS));
  const whXpMult = getWarehouseXpMultiplier(farm);
  const weatherSeed = farm.weatherSeed ?? DEFAULT_FARM_WEATHER_SEED;
  const moistureLossScale = getSoilMoistureLossMultiplier(farm);
  const workerEmployed = farm.worker?.status === "employed";
  const events: ProjectedFarmXpEvent[] = [];

  const toTicks = (xp: number) => Math.max(0, Math.round(xp * gameConfig.xpTicksPerXp));

  // A & C. Ready and growing crop plots
  const plotCompletionByIndex = new Map<number, number>();
  for (let i = 0; i < farm.plots.length; i++) {
    const plot = farm.plots[i];
    if (!plot || plot.status === "locked") continue;

    if (plot.status === "ready") {
      const preview = getEffectiveCropHarvestPreview(farm, i);
      if (preview && preview.xpEarned > 0) {
        const xpTicks = toTicks(preview.xpEarned);
        if (xpTicks > 0) events.push({ atMs: nowMs, xpTicks, source: "crop" });
      }
      continue;
    }

    if (plot.status === "growing" && plot.cropId) {
      const completionAt = getProjectedCropCompletionAt(plot, nowMs, weatherSeed, moistureLossScale);
      const cropDef = CROP_CATALOG.find((c) => c.id === plot.cropId);
      if (completionAt !== null && Number.isFinite(completionAt) && cropDef) {
        const clampedAt = Math.max(nowMs, completionAt);
        plotCompletionByIndex.set(i, clampedAt);
        if (clampedAt <= safeHorizon) {
          const fertBonusXp = roundFarmXp(cropDef.harvestXp * (plot.fertilizerXpBonusPct || 0));
          const normalized = normalizeCropReward(0, cropDef.harvestXp + fertBonusXp, plot.economy);
          const expectedXp = whXpMult === 1 ? normalized.xp : roundFarmXp(normalized.xp * whXpMult);
          const xpTicks = toTicks(expectedXp);
          if (xpTicks > 0) events.push({ atMs: clampedAt, xpTicks, source: "crop" });
        }
      }
    }
  }

  // B. Stocked eggs in inventory (strictly read-only)
  const eggsInv = farm.inventory?.eggs;
  if (eggsInv) {
    for (const [eggId, info] of Object.entries(EGG_INFO_MAP) as [EggTypeId, (typeof EGG_INFO_MAP)[EggTypeId]][]) {
      const totalCount = Math.max(0, Math.floor(eggsInv[eggId] ?? 0));
      if (totalCount <= 0) continue;

      const qSlots = farm.eggQualityInventory?.[eggId];
      let totalEggXp = 0;
      if (qSlots) {
        let remaining = totalCount;
        for (const q of QUALITY_TIERS) {
          if (remaining <= 0) break;
          const slotCount = Math.max(0, Math.floor(qSlots[q]?.count ?? 0));
          const takeCount = Math.min(remaining, slotCount);
          if (takeCount <= 0) continue;
          const mult = QUALITY_CONFIG[q].multiplier;
          const rawTierXp = applyQualityMultiplier(takeCount * info.sellXp * 2, mult) / 2;
          totalEggXp += whXpMult === 1 ? rawTierXp : roundFarmXp(rawTierXp * whXpMult);
          remaining -= takeCount;
        }
        if (remaining > 0) {
          const rawRemXp = remaining * info.sellXp;
          totalEggXp += whXpMult === 1 ? rawRemXp : roundFarmXp(rawRemXp * whXpMult);
        }
      } else {
        const rawBaseXp = totalCount * info.sellXp;
        totalEggXp = whXpMult === 1 ? rawBaseXp : roundFarmXp(rawBaseXp * whXpMult);
      }

      const xpTicks = toTicks(totalEggXp);
      if (xpTicks > 0) events.push({ atMs: nowMs, xpTicks, source: "egg" });
    }
  }

  // D. Recurring crop cycles when auto-worker is employed
  if (workerEmployed && safeHorizon > nowMs) {
    const currentRank =
      RANK_STEPS[state.progression.currentRankIndex] ?? RANK_STEPS[0];
    const unlockedCrops = CROP_CATALOG.filter((c) => rankAtLeast(currentRank, c.requiredRank));
    const bestCrop = unlockedCrops[unlockedCrops.length - 1] ?? CROP_CATALOG[0];

    if (bestCrop && bestCrop.growthMs > 0) {
      const openedPlots = Math.max(1, farm.unlockedPlotCount || farm.plots.filter((p) => p.status !== "locked").length);
      const productivity = getFarmProductivity(currentRank.rankIndex, openedPlots);
      const rawRecurringXp = productivity * bestCrop.harvestXp;
      const recurringXp = whXpMult === 1 ? rawRecurringXp : roundFarmXp(rawRecurringXp * whXpMult);
      const recurringTicks = toTicks(recurringXp);

      if (recurringTicks > 0) {
        for (let i = 0; i < farm.plots.length; i++) {
          const plot = farm.plots[i];
          if (!plot || plot.status === "locked") continue;

          let cursor = plot.status === "growing" ? plotCompletionByIndex.get(i) : nowMs;
          if (cursor === undefined) continue;

          for (let cycle = 0; cycle < 30; cycle++) {
            cursor += bestCrop.growthMs;
            if (cursor > safeHorizon) break;
            events.push({ atMs: cursor, xpTicks: recurringTicks, source: "crop" });
          }
        }
      }
    }
  }

  // E. Living animals & upcoming egg cycles
  const living = farm.penAnimals.filter((animal) => !isAnimalDead(animal));
  if (living.length > 0 && safeHorizon > nowMs) {
    const troughDurationMs = getNormalTroughDurationMs(living.length) * getTroughDurationMultiplier(farm);
    const feedValue = Math.max(0, farm.penFeedBuffValue ?? 0);
    const feedBonus = feedValue > 0 ? Math.max(0, farm.activeFeedSpeedBonus ?? 0) : 0;
    const feedEmptyAt = workerEmployed
      ? Number.POSITIVE_INFINITY
      : feedValue > 0 && troughDurationMs > 0
      ? nowMs + (feedValue / 100) * troughDurationMs
      : nowMs;

    const starvationDeadline = workerEmployed
      ? Number.POSITIVE_INFINITY
      : feedValue <= 0
      ? (farm.penStarvationStartedAt ?? nowMs) + PEN_STARVATION_DURATION_MS
      : feedEmptyAt + PEN_STARVATION_DURATION_MS;

    for (const animal of living) {
      const def = ANIMAL_CATALOG.find((a) => a.id === animal.typeId);
      if (!def || def.eggIntervalMs <= 0) continue;

      const xpPerEgg = whXpMult === 1 ? def.eggSellXp : roundFarmXp(def.eggSellXp * whXpMult);
      const xpTicks = toTicks(xpPerEgg);
      if (xpTicks <= 0) continue;

      const lifeEnd = Number.isFinite(animal.lifeEndsAt) ? animal.lifeEndsAt : safeHorizon;
      const endAt = Math.min(safeHorizon, lifeEnd, starvationDeadline);
      if (endAt <= nowMs) continue;

      let cur = nowMs;
      let work = Number.isFinite(animal.eggWorkRemainingMs)
        ? Math.max(0, animal.eggWorkRemainingMs)
        : def.eggIntervalMs;

      // Advance work smoothly if eggLastUpdatedAt slightly lags behind nowMs
      if (Number.isFinite(animal.eggLastUpdatedAt) && animal.eggLastUpdatedAt < nowMs) {
        const lagMs = nowMs - animal.eggLastUpdatedAt;
        const lagMult = feedValue > 0 && feedBonus > 0 ? 1 + feedBonus / 100 : 1;
        work = Math.max(0, work - lagMs * lagMult);
      }

      for (let cycle = 0; cycle < 60 && cur < endAt; cycle++) {
        const eggAt = computeEggCompletionTime(cur, work, feedEmptyAt, feedBonus);
        if (!Number.isFinite(eggAt) || eggAt > endAt) break;
        events.push({ atMs: Math.max(nowMs, eggAt), xpTicks, source: "egg" });
        cur = eggAt;
        work = def.eggIntervalMs;
      }
    }
  }

  events.sort((a, b) => a.atMs - b.atMs);
  return events;
}

export type SolveFarmEtaParams =
  | {
      remTicks: number;
      nowMs: number;
      passiveRateTicksPerMs: number;
      useEnergy?: false;
      events: ProjectedFarmXpEvent[];
    }
  | {
      remTicks: number;
      nowMs: number;
      useEnergy: true;
      startEnergy: number;
      passiveRateTicksPerMs?: number;
      events: ProjectedFarmXpEvent[];
    };

export type SolveFarmEtaResult = {
  etaMs: number;
  readyFarmCovered: boolean;
  purePassiveEtaMs: number;
  farmSavedMs: number;
};

/**
 * Solves exact time (in ms) to accumulate `remTicks` given passive XP (constant or
 * energy-tier depleting) combined with discrete projected Tăng Gia crop/egg XP events.
 */
export function solveEtaMsWithFarmEvents(params: SolveFarmEtaParams): SolveFarmEtaResult {
  const { remTicks, nowMs, events } = params;
  const useEnergy = params.useEnergy === true;
  const startEnergy = useEnergy ? Math.max(0, Math.min(100, params.startEnergy)) : 0;
  const rate = !useEnergy ? Math.max(0, params.passiveRateTicksPerMs) : 0;

  const purePassiveEtaMs =
    remTicks <= 0
      ? 0
      : useEnergy
      ? calculateMsToEarnTicksWithEnergy(startEnergy, remTicks)
      : rate > 0
      ? Math.ceil(remTicks / rate)
      : 0;

  if (remTicks <= 0) {
    return { etaMs: 0, readyFarmCovered: false, purePassiveEtaMs: 0, farmSavedMs: 0 };
  }

  let remaining = remTicks;
  let cursor = nowMs;
  let energy = startEnergy;
  let idx = 0;

  // 1. Apply immediate ready crops & stocked eggs at <= nowMs
  while (idx < events.length && events[idx].atMs <= nowMs) {
    remaining -= events[idx].xpTicks;
    idx++;
    if (remaining <= 0) {
      return {
        etaMs: 0,
        readyFarmCovered: true,
        purePassiveEtaMs,
        farmSavedMs: purePassiveEtaMs,
      };
    }
  }

  // 2. Step chronologically through future farm XP events
  while (idx < events.length && remaining > 0) {
    const eventAt = events[idx].atMs;
    const gapMs = Math.max(0, eventAt - cursor);

    if (gapMs > 0) {
      if (useEnergy) {
        const msToFinish = calculateMsToEarnTicksWithEnergy(energy, remaining);
        if (msToFinish <= gapMs) {
          const etaMs = Math.max(0, Math.round(cursor - nowMs + msToFinish));
          return {
            etaMs,
            readyFarmCovered: false,
            purePassiveEtaMs,
            farmSavedMs: Math.max(0, purePassiveEtaMs - etaMs),
          };
        }
        const earned = earnTicksOverDurationWithEnergy(energy, gapMs);
        remaining -= earned.earnedTicks;
        energy = earned.endEnergy;
      } else if (rate > 0) {
        const msToFinish = Math.ceil(remaining / rate);
        if (msToFinish <= gapMs) {
          const etaMs = Math.max(0, Math.round(cursor - nowMs + msToFinish));
          return {
            etaMs,
            readyFarmCovered: false,
            purePassiveEtaMs,
            farmSavedMs: Math.max(0, purePassiveEtaMs - etaMs),
          };
        }
        remaining -= gapMs * rate;
      }
      cursor = eventAt;
    }

    // Consume all farm events coinciding at this exact timestamp
    while (idx < events.length && events[idx].atMs <= eventAt) {
      remaining -= events[idx].xpTicks;
      idx++;
    }

    if (remaining <= 0) {
      const etaMs = Math.max(0, Math.round(cursor - nowMs));
      return {
        etaMs,
        readyFarmCovered: false,
        purePassiveEtaMs,
        farmSavedMs: Math.max(0, purePassiveEtaMs - etaMs),
      };
    }
  }

  // 3. Finish any remaining ticks with passive earning after all events
  const tailMs = useEnergy
    ? calculateMsToEarnTicksWithEnergy(energy, remaining)
    : rate > 0
    ? Math.ceil(remaining / rate)
    : 0;
  const etaMs = Math.max(0, Math.round(cursor - nowMs + tailMs));

  return {
    etaMs,
    readyFarmCovered: false,
    purePassiveEtaMs,
    farmSavedMs: Math.max(0, purePassiveEtaMs - etaMs),
  };
}
