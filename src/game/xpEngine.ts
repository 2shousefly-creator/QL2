import { recordAppointments } from "./journal/journalEngine";
import { gameConfig } from "./config";
import { RANK_STEPS } from "./rankBuilder";
import { DelegationReportData, EarningMode, GameState } from "./types";
import { recordRecentEarningActivity } from "./recentActivity";
import { advanceFarmTimeline } from "../features/tang_gia/farmTimeline";
import { applyFarmXpReward } from "../features/tang_gia/farmXpReward";
import { captureDelegationStart, createDelegationReport } from "./delegationReport";
import { evaluateMedalUnlocks } from "./medals/medalEngine";
import {
  collectProjectedFarmXpEvents,
  solveEtaMsWithFarmEvents,
} from "./farmXpForecast";

export function getEffectiveXpRateTicksPerMs(
  _stateOrMode?: GameState | EarningMode,
  _modeOrEnergy?: EarningMode | number,
  _nowMs?: number
): number {
  return gameConfig.passiveXpTicksPerMs;
}

function remainingXpTicks(state: GameState): number {
  const { currentRankIndex, totalXpEarnedTicks, xpIntoCurrentRankTicks } = state.progression;
  const remaining = currentRankIndex >= RANK_STEPS.length - 1
    ? getFinalJourneyXpTargetTicks() - totalXpEarnedTicks
    : getRequiredXpTicksForTransition(currentRankIndex) - xpIntoCurrentRankTicks;
  return Math.max(0, remaining);
}

export * from "./xpProgression";
export { applyEarnedXpCapped } from "./xpRewards";
import { getCurrentRank, getRequiredXpTicksForTransition, getFinalJourneyXpTargetTicks, isXpBarFull } from "./xpProgression";

/**
 * Settles accumulated XP between state.time.lastSettledAt and nowEpochMs.
 * Advances a bounded event slice; the caller resumes until reaching nowEpochMs.
 */
export function settleEarning(
  state: GameState,
  nowEpochMs: number,
  mode: EarningMode
): { creditedTicks: number; elapsedMs: number; reportData?: DelegationReportData } {
  const reportStart = captureDelegationStart(state);
  const previousSettledAt = state.time.lastSettledAt;

  state.time.currentEarningMode = mode;

  // Do not earn if pending ceremony
  const isCeremonyPending = !!state.ui.pendingPromotionCeremony;


  let earnedTicks = 0;
  const advanceEarning = (at: number) => {
    const from = state.time.lastSettledAt;
    if (!isCeremonyPending && at > from && !isXpBarFull(state)) {
      const before = state.progression.xpIntoCurrentRankTicks;
      const ticks = Math.min(remainingXpTicks(state), (at - from) * gameConfig.passiveXpTicksPerMs);
      state.progression.xpIntoCurrentRankTicks += ticks;
      state.progression.totalXpEarnedTicks += ticks;
      earnedTicks += ticks;
      recordAppointments(state, before, state.progression.xpIntoCurrentRankTicks, getRequiredXpTicksForTransition(state.progression.currentRankIndex), at);
      recordRecentEarningActivity(state, at - from, mode, at);
    }
    state.time.lastSettledAt = at;
    if (state.farm && isXpBarFull(state)) state.farm.xpRemainder = 0;
  };
  const reachedAt = advanceFarmTimeline(state, nowEpochMs, {
    rank: getCurrentRank(state.progression.currentRankIndex),
    xpFull: () => isXpBarFull(state),
    nextXpFullAt: () => {
      if (isCeremonyPending || isXpBarFull(state)) return null;
      return state.time.lastSettledAt + Math.ceil(remainingXpTicks(state) / gameConfig.passiveXpTicksPerMs);
    },
    rewardXp: xp => applyFarmXpReward(state, xp).creditedTicks / gameConfig.xpTicksPerXp,
  }, advanceEarning);
  nowEpochMs = reachedAt;
  const elapsedMs = Math.max(0, reachedAt - previousSettledAt);
  const creditedTicks = earnedTicks;
  evaluateMedalUnlocks(state);
  const reportData = mode === "delegation" ? createDelegationReport(state, reportStart) : undefined;

  return { creditedTicks, elapsedMs, reportData };
}

export function formatXp(ticks: number, compact: boolean = false): string {
  const xp = ticks / gameConfig.xpTicksPerXp;
  if (compact && xp >= 1000) {
    return Math.round(xp / 1000).toLocaleString("vi-VN") + "k XP";
  }
  return Math.max(0, Math.round(xp)).toLocaleString("vi-VN") + " XP";
}

export function formatDurationVi(ms: number): string {
  if (ms <= 0) return "0 phút";
  const totalSec = Math.floor(ms / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);

  const parts: string[] = [];
  if (days > 0) parts.push(`${days} ngày`);
  if (hours > 0) parts.push(`${hours.toString().padStart(2, "0")} giờ`);
  if (minutes > 0 || parts.length === 0) parts.push(`${minutes.toString().padStart(2, "0")} phút`);

  return parts.join(" ");
}

export function formatDuration(ms: number): string {
  if (ms <= 0) return "0s";
  const totalSec = Math.floor(ms / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;

  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m ${seconds}s`;
  return `${seconds}s`;
}

export function formatCountdownTime(remainingMs: number): string {
  const totalSec = Math.max(0, Math.ceil(remainingMs / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
}

export function getEtaDetailsToFullBar(state: GameState, nowMs: number = Date.now()): {
  isFull: boolean;
  isMaxRank: boolean;
  delegationEta: string | null;
  onlineEta: string | null;
  hasBoost: boolean;
  farmBoostActive?: boolean;
  farmReadyCoversRank?: boolean;
  message?: string;
} {
  const currentRankIndex = state.progression.currentRankIndex;
  const isMaxRank = currentRankIndex >= RANK_STEPS.length - 1;

  if (isXpBarFull(state)) {
    if (isMaxRank) {
      return { isFull: true, isMaxRank: true, delegationEta: null, onlineEta: null, hasBoost: false, message: "Đã hoàn tất hành trình" };
    }
    return { isFull: true, isMaxRank: false, delegationEta: null, onlineEta: null, hasBoost: false, message: "Đã đủ XP để sát hạch thăng cấp" };
  }

  const remTicks = remainingXpTicks(state);
  const maxPassiveMs = Math.ceil(remTicks / gameConfig.passiveXpTicksPerMs);
  const horizonMs = nowMs + Math.min(maxPassiveMs, 30 * 86_400_000);
  const farmEvents = collectProjectedFarmXpEvents(state, nowMs, horizonMs);

  const delegationResult = solveEtaMsWithFarmEvents({
    remTicks,
    nowMs,
    passiveRateTicksPerMs: gameConfig.passiveXpTicksPerMs,
    events: farmEvents,
  });

  if (delegationResult.readyFarmCovered) {
    return {
      isFull: false,
      isMaxRank,
      delegationEta: "0s",
      onlineEta: null,
      hasBoost: false,
      farmBoostActive: true,
      farmReadyCoversRank: true,
      message: "Thu hoạch Tăng Gia để nhận đủ XP.",
    };
  }

  return {
    isFull: false,
    isMaxRank,
    delegationEta: formatDuration(delegationResult.etaMs),
    onlineEta: null,
    hasBoost: false,
    farmBoostActive: delegationResult.farmSavedMs >= 1000,
    farmReadyCoversRank: false,
  };
}

export function getEtaToFullBar(state: GameState, _currentRateTicksPerMs?: number): string {
  const eta = getEtaDetailsToFullBar(state);
  return eta.message ?? eta.delegationEta ?? "0s";
}
