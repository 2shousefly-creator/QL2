import React, { useEffect, useRef, useState } from "react";
import { Crown, Zap } from "lucide-react";
import { GameState, RankStep } from "../game/types";
import { RANK_FAMILIES } from "../game/rankFamilies";
import {
  getCurrentRank,
  getNextRank,
  getDisplayedXpPercentage,
  getRequiredXpTicksForTransition,
  getFinalJourneyXpTargetTicks,
  isXpBarFull,
} from "../game/xpEngine";
import { ensureEnergyState, getEnergyMultiplier, isEnergyActive } from "../game/energyEngine";
import { RankBadge } from "./RankBadge";
import { XpPlasmaBurstSignal, XpPlasmaOverlay } from "./XpPlasmaOverlay";

type HomeXpJourneyProps = {
  state: GameState;
  reducedMotion?: boolean;
  hasEnergyBoost?: boolean;
  compact?: boolean;
  onOpenRankDetail?: (rankIndex: number) => void;
  className?: string;
};

export const HomeXpJourney: React.FC<HomeXpJourneyProps> = ({
  state,
  reducedMotion = false,
  hasEnergyBoost: hasEnergyBoostProp,
  compact = false,
  onOpenRankDetail,
  className = "",
}) => {
  const currentRankIndex = state.progression.currentRankIndex;
  const currentRank: RankStep = getCurrentRank(currentRankIndex);
  const nextRank: RankStep | null = getNextRank(currentRankIndex);

  const currentFamily = RANK_FAMILIES.find((f) => f.id === currentRank.familyId) || RANK_FAMILIES[0];
  const nextFamily = nextRank ? RANK_FAMILIES.find((f) => f.id === nextRank.familyId) || RANK_FAMILIES[0] : null;

  const isMaxRank = !nextRank;
  const finalJourneyTargetTicks = getFinalJourneyXpTargetTicks();
  const totalEarnedTicks = state.progression.totalXpEarnedTicks;
  const xpTicksPerXp = 600_000;

  const isJourneyCompleted = isMaxRank && totalEarnedTicks >= finalJourneyTargetTicks;

  const reqTicks = isMaxRank
    ? finalJourneyTargetTicks
    : getRequiredXpTicksForTransition(currentRankIndex);
  const currentTicks = state.progression.xpIntoCurrentRankTicks;

  const isFull = isMaxRank
    ? isJourneyCompleted
    : isXpBarFull(state) || (reqTicks > 0 && currentTicks >= reqTicks);

  const energyState = ensureEnergyState(state);
  const isOnline = state.time.currentEarningMode === "direct_online";
  const active = isEnergyActive(state, state.time.currentEarningMode);
  const currentMult = isOnline ? getEnergyMultiplier(energyState.percent, active) : 1;
  const hasEnergyBoost = hasEnergyBoostProp !== undefined ? hasEnergyBoostProp : currentMult > 1;

  const remainingTicks = isMaxRank
    ? Math.max(0, finalJourneyTargetTicks - totalEarnedTicks)
    : Math.max(0, reqTicks - currentTicks);
  const nextThresholdTicks = isMaxRank
    ? finalJourneyTargetTicks
    : totalEarnedTicks + remainingTicks;

  const displayCurrentXp = Math.max(0, Math.round(totalEarnedTicks / xpTicksPerXp)).toLocaleString("vi-VN");
  const displayTargetXp = Math.max(0, Math.round(nextThresholdTicks / xpTicksPerXp)).toLocaleString("vi-VN");

  const targetPercentage = getDisplayedXpPercentage(isMaxRank ? totalEarnedTicks : currentTicks, reqTicks);
  const isNearPromotion = !isMaxRank && !isFull && targetPercentage >= 95;
  const activeRateTicksPerMs =
    isFull || Boolean(state.ui.pendingPromotionCeremony)
      ? 0
      : isOnline
      ? currentMult * 10
      : 10;

  const prevTicksRef = useRef<number | null>(null);
  const shakeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [burstSignal, setBurstSignal] = useState<XpPlasmaBurstSignal>({
    seq: 0,
    intense: false,
  });
  const [isShaking, setIsShaking] = useState(false);

  const triggerShake = () => {
    if (reducedMotion) return;
    setIsShaking(false);
    requestAnimationFrame(() => setIsShaking(true));
    if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current);
    shakeTimerRef.current = setTimeout(() => setIsShaking(false), 320);
  };

  useEffect(() => {
    return () => {
      if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (prevTicksRef.current === null) {
      prevTicksRef.current = totalEarnedTicks;
      return;
    }
    if (totalEarnedTicks < prevTicksRef.current) {
      // Save switched or reset
      prevTicksRef.current = totalEarnedTicks;
      return;
    }
    const deltaTicks = totalEarnedTicks - prevTicksRef.current;
    // Trigger explosive shockwave + micro-shake on discrete XP gains >= 0.5 XP (e.g. farm harvest, egg sale, training)
    if (deltaTicks >= xpTicksPerXp * 0.5) {
      prevTicksRef.current = totalEarnedTicks;
      const intense = deltaTicks >= xpTicksPerXp * 1.5;
      setBurstSignal((prev) => ({ seq: prev.seq + 1, intense }));
      if (intense) {
        triggerShake();
      }
    } else if (deltaTicks >= xpTicksPerXp) {
      prevTicksRef.current += Math.floor(deltaTicks / xpTicksPerXp) * xpTicksPerXp;
    }
  }, [totalEarnedTicks, xpTicksPerXp, reducedMotion]);

  const handleTrackTapPulse = () => {
    if (reducedMotion) return;
    setBurstSignal((prev) => ({ seq: prev.seq + 1, intense: false }));
  };

  const trackStateClass = isFull
    ? "home-xp-plasma-track--full border-amber-400 ring-2 ring-amber-400/50"
    : isNearPromotion
    ? "home-xp-plasma-track--near border-orange-400 ring-2 ring-orange-400/60"
    : hasEnergyBoost
    ? "home-xp-plasma-track--boost border-amber-300 ring-2 ring-amber-400/70"
    : "home-xp-plasma-track--normal theme-progress-track border-sky-400/45";

  const endpointBadgeSize = compact ? 35 : 50;

  return (
    <div data-ui-protected="true" className={`w-full relative select-none ${className}`}>
      {/* Centered % Progress Label above the Bar (No "Kinh nghiệm (XP)" text) */}
      <div
        className={`flex items-center justify-center gap-1.5 font-bold text-center ${
          compact ? "text-[9px] sm:text-[10px] mb-0.5" : "text-xs sm:text-sm mb-1"
        }`}
      >
        <span
          className={
            isFull
              ? "text-amber-300 font-extrabold"
              : isNearPromotion
              ? "text-orange-300 font-extrabold"
              : "theme-text-accent font-extrabold"
          }
        >
          {isJourneyCompleted ? "TỐI ĐA" : `${targetPercentage.toFixed(1)}%`}
        </span>
      </div>

      {/* 3-Region Layout on a Single Row - Perfectly Centered */}
      <div
        className={`relative z-10 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center w-full max-w-full overflow-visible ${
          compact ? "gap-1.5 sm:gap-2" : "gap-2 sm:gap-3"
        }`}
      >
        
        {/* ==================== 1. LEFT ENDPOINT (CURRENT RANK) ==================== */}
        <div
          className={`flex flex-col items-center justify-center text-center shrink-0 ${
            compact ? "w-[35px] sm:w-[40px]" : "w-[50px] sm:w-[58px]"
          }`}
        >
          <button
            type="button"
            onClick={() => onOpenRankDetail?.(currentRank.rankIndex)}
            className="theme-focus flex flex-col items-center justify-center rounded-full focus:outline-none cursor-pointer"
            title={`Xem chi tiết cấp ${currentRank.displayName}`}
          >
            <RankBadge
              badge={currentFamily.badge}
              size={endpointBadgeSize}
              isCurrent={true}
              className="theme-rank-glow"
            />
          </button>

        </div>

        {/* ==================== 2. CENTER (MAIN XP JOURNEY BAR) ==================== */}
        <div className="flex items-center justify-center w-full min-w-0">
          <div
            className={`relative w-full min-w-0 ${isShaking ? "home-xp-plasma-shake" : ""} ${
              reducedMotion ? "" : "cursor-pointer"
            }`}
            onClick={handleTrackTapPulse}
          >
            {/* XP Track Container */}
            <div
              className={`home-xp-command-track continuous-progress-track relative w-full ${
                compact ? "h-[31px] sm:h-[36px] p-0.5" : "h-[45px] sm:h-[52px] p-1"
              } rounded-none bg-slate-950 border ${trackStateClass} overflow-hidden transition-all duration-300 shadow-inner flex items-center`}
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={targetPercentage}
              aria-label={`Tiến độ XP từ ${currentRank.displayName} đến ${nextRank?.displayName || "Tối Cao"}: ${displayCurrentXp} XP trên ${displayTargetXp} XP`}
            >
              {/* Background Connector Line */}
              <div
                className={`absolute inset-0 pointer-events-none z-0 ${
                  hasEnergyBoost
                    ? "bg-gradient-to-r from-amber-500/15 via-yellow-400/20 to-amber-500/15 animate-pulse"
                    : "theme-bg-soft"
                }`}
              />

              {/* Static Fill Bar Fallback (shown when reducedMotion is enabled) */}
              {reducedMotion && (
                <div
                  className={`continuous-progress-fill h-full rounded-none relative overflow-hidden z-10 transition-[width] duration-300 ease-out ${
                    isFull
                      ? "bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-300"
                      : hasEnergyBoost
                      ? "bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-200 brightness-110"
                      : "theme-progress-fill"
                  }`}
                  style={{ width: `${targetPercentage}%` }}
                />
              )}
            </div>

            {/* Dual-Layer Xung Điện Plasma Canvas */}
            <XpPlasmaOverlay
              targetPercentage={targetPercentage}
              multiplier={currentMult}
              hasEnergyBoost={hasEnergyBoost}
              isNearPromotion={isNearPromotion}
              isFull={isFull}
              totalXpEarnedTicks={totalEarnedTicks}
              activeRateTicksPerMs={activeRateTicksPerMs}
              xpTicksPerXp={xpTicksPerXp}
              compact={compact}
              reducedMotion={reducedMotion}
              burstSignal={burstSignal}
            />

            {/* Energy Boost Icon inside XP Bar on Left */}
            {hasEnergyBoost && (
              <div
                className={`absolute top-1/2 -translate-y-1/2 ${
                  compact ? "left-1" : "left-2 sm:left-2.5"
                } z-30 flex items-center justify-center pointer-events-none`}
              >
                <div
                  className={`${
                    compact ? "p-0.5" : "p-1"
                  } rounded-full bg-amber-400/20 border border-amber-300/80 shadow-[0_0_12px_rgba(251,191,36,0.85)] bg-slate-950/80 backdrop-blur-xs animate-pulse`}
                >
                  <Zap
                    className={`${
                      compact ? "w-2.5 h-2.5 sm:w-3 sm:h-3" : "w-3.5 h-3.5 sm:w-4 sm:h-4"
                    } text-amber-300 fill-amber-300 drop-shadow-[0_0_8px_rgba(251,191,36,0.9)]`}
                  />
                </div>
              </div>
            )}

            {/* Overlay Text inside Bar */}
            <div
              className={`absolute inset-0 z-30 flex items-center justify-center font-black tracking-wide text-slate-100 drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)] pointer-events-none px-1 ${
                compact ? "text-[8.2px] sm:text-[9.5px]" : "text-xs sm:text-sm"
              }`}
            >
              {isMaxRank ? (
                isJourneyCompleted ? (
                  <span className="text-amber-200 font-extrabold uppercase tracking-wider flex items-center gap-1">
                    <Crown className={`${compact ? "w-3 h-3" : "w-4 h-4"} text-amber-300`} />
                    <span>Đã Hoàn Tất Hành Trình</span>
                  </span>
                ) : (
                  <span className="whitespace-nowrap">
                    {displayCurrentXp} / {displayTargetXp} XP
                  </span>
                )
              ) : isFull ? (
                <span
                  className={`text-slate-950 font-black uppercase tracking-wider bg-amber-300 rounded shadow whitespace-nowrap ${
                    compact ? "px-1.5 py-0.5 text-[7.5px] sm:text-[9px]" : "px-2.5 py-0.5 text-xs"
                  }`}
                >
                  Sẵn Sàng Thăng Cấp
                </span>
              ) : (
                <span className="whitespace-nowrap">
                  {displayCurrentXp} / {displayTargetXp} XP
                </span>
              )}
            </div>
          </div>
        </div>

        {/* ==================== 3. RIGHT ENDPOINT (NEXT RANK) ==================== */}
        <div
          className={`flex flex-col items-center justify-center text-center shrink-0 ${
            compact ? "w-[35px] sm:w-[40px]" : "w-[50px] sm:w-[58px]"
          }`}
        >
          {nextRank && nextFamily ? (
            <>
              <button
                type="button"
                onClick={() => onOpenRankDetail?.(nextRank.rankIndex)}
                className={`theme-focus flex flex-col items-center justify-center rounded-full focus:outline-none cursor-pointer ${
                  (isNearPromotion || isFull) && !reducedMotion ? "home-xp-next-rank-charged" : ""
                }`}
                title={`Xem chi tiết cấp kế tiếp ${nextRank.displayName}`}
              >
                <RankBadge
                  badge={nextFamily.badge}
                  size={endpointBadgeSize}
                  isLocked={false}
                  className="theme-rank-glow"
                />
              </button>

            </>
          ) : (
            /* Terminal Marker when at MAX Rank (Tổng Tư Lệnh) */
            <div className="flex flex-col items-center justify-center text-center">
              <div
                className={`${
                  compact ? "w-[34px] h-[34px]" : "w-[48px] h-[48px]"
                } rounded-full bg-slate-900 border border-amber-500/50 flex items-center justify-center text-amber-300 shadow-md`}
              >
                <Crown className={`${compact ? "w-4 h-4" : "w-6 h-6"} text-amber-400`} />
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};
