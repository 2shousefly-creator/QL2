import { getCurrentTransitionProgress } from "../../game/etaEngine";
import { CommandMenuProvider } from "../../components/core-visual/CommandMenuContext";
import { CoreVfx } from "../../components/core-visual/CoreVfx";
import React, { useState, useEffect, useRef } from "react";
import { Award, ChevronRight, Compass, ShieldCheck, Sparkles, Timer, Zap } from "lucide-react";
import { RankLandscape } from "./RankLandscape";
import "../../styles/home-dashboard.css";
import { RankPresentation } from "../../components/RankPresentation";
import { RankDetailSheet } from "../../components/RankDetailSheet";
import { HomeXpJourney } from "../../components/HomeXpJourney";
import { HomeJourneyBackdrop } from "../../components/HomeJourneyBackdrop";
import { RankActivityTicker } from "../../components/RankActivityTicker";
import { DisplayedMedalColumn } from "../../components/DisplayedMedal";
import { MedalInspectModal } from "../../components/MedalInspectModal";
import { getEtaDetailsToFullBar } from "../../game/xpEngine";
import { ensureEnergyState, getEnergyMultiplier, isEnergyActive } from "../../game/energyEngine";
import { getPlayerRank, getXpProgressDetails } from "../../game/selectors";
import { getJourneyChapterForRank } from "../../game/etaEngine";
import { getRankRole } from "../../game/rankRoles";
import { soundManager } from "../../game/audio";
import { GameState } from "../../game/types";
import { RANK_STEPS } from "../../game/rankBuilder";
import type { MedalDefinition } from "../../game/medals/medalCatalog";

type HomeScreenProps = {
  state: GameState;
  onStartChallenge: () => void;
  onDetailSheetToggle?: (isOpen: boolean) => void;
  onNavigateToJourney?: () => void;
};

export const HomeScreen: React.FC<HomeScreenProps> = ({
  state,
  onStartChallenge,
  onDetailSheetToggle,
  onNavigateToJourney,
}) => {
  const [homeModal, setHomeModal] = useState<
    { type: "rank"; rankIndex: number } | { type: "medal"; medal: MedalDefinition } | null
  >(null);
  const selectedRankIndexForDetail = homeModal?.type === "rank" ? homeModal.rankIndex : null;
  const inspectingMedal = homeModal?.type === "medal" ? homeModal.medal : null;
  const setSelectedRankIndexForDetail = (rankIndex: number | null) =>
    setHomeModal(rankIndex === null ? null : { type: "rank", rankIndex });
  const setInspectingMedal = (medal: MedalDefinition | null) =>
    setHomeModal(medal === null ? null : { type: "medal", medal });
  const [nowMs, setNowMs] = useState(Date.now());
  const currentRank = getPlayerRank(state);
  const xpDetails = getXpProgressDetails(state);
  const roleInfo = getRankRole(currentRank.rankIndex, getCurrentTransitionProgress(state));

  const currentChapter = getJourneyChapterForRank(currentRank.rankIndex);

  const [isLevelingUp, setIsLevelingUp] = useState(false);
  const [levelUpKey, setLevelUpKey] = useState(0);
  const prevRankIndexRef = useRef<number>(currentRank.rankIndex);

  // Update clock tick for real time countdown
  useEffect(() => {
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (currentRank.rankIndex > prevRankIndexRef.current) {
      setIsLevelingUp(true);
      setLevelUpKey((k) => k + 1);
      soundManager.playPromotionFanfare();
      soundManager.triggerHaptic("heavy");
      const timer = setTimeout(() => {
        setIsLevelingUp(false);
      }, 4000);
      prevRankIndexRef.current = currentRank.rankIndex;
      return () => clearTimeout(timer);
    }
    prevRankIndexRef.current = currentRank.rankIndex;
  }, [currentRank.rankIndex]);


  const selectedMedalIds = state.medals?.selectedMedalIds || [];
  const leftMedalIds = selectedMedalIds.slice(0, 3);
  const rightMedalIds = selectedMedalIds.slice(3, 6);
  const isOnline = state.time.currentEarningMode === "direct_online";
  const energyState = ensureEnergyState(state, nowMs);
  const active = isEnergyActive(state, state.time.currentEarningMode);
  const currentMult = isOnline ? getEnergyMultiplier(energyState.percent, active) : 1;
  const etaDetails = getEtaDetailsToFullBar(state, nowMs);

  return (
    <CommandMenuProvider reducedMotion={state.settings.reducedMotion}>
    <div data-core-motion={state.settings.reducedMotion ? "reduced" : undefined} className="command-art-menu home-screen relative h-full min-h-0 w-full overflow-hidden touch-pan-y select-none">
      {/* Dynamic Chapter Backdrop */}
      <HomeJourneyBackdrop
        chapterId={currentChapter.id}
        reducedMotion={state.settings.reducedMotion}
      />

      <div className="rank-sky" aria-hidden="true" />
      <div className="home-scroll-viewport relative z-10 h-full min-h-0 overflow-y-auto overscroll-y-contain touch-pan-y">
        <div className="home-content-shell mx-auto min-h-full w-full max-w-md">
        <div className="home-top-zone rank-overview">
          <h1>
            <svg aria-hidden="true" viewBox="0 0 42 24" width="36" fill="currentColor">
              <path d="M21 1l2.9 6.8 7.4.6-5.6 4.9 1.7 7.2-6.4-3.8-6.4 3.8 1.7-7.2-5.6-4.9 7.4-.6z" />
              <path d="M0 6h9l4 4H4zm5 6h8l-1 3H8zm37-6h-9l-4 4h9zm-5 6h-8l1 3h4z" opacity=".75" />
            </svg>
            Quân Lộ
          </h1>
          <button type="button" aria-label={`Mở hành trình, ${currentChapter.title}`}
            onClick={() => {
              soundManager.playClick();
              onNavigateToJourney?.();
            }}>
            <Compass size={16} aria-hidden="true" />
            {currentChapter.shortTitle}
            <ChevronRight size={14} aria-hidden="true" />
          </button>
        </div>

        {/* Main Central Container: Hero Badge & XP Group */}
        <div className="home-content-body">
          {/* Main Hero Badge Stack */}
          <div className="home-hero-zone relative w-full flex flex-col items-center justify-center">
            <RankLandscape />
            {isLevelingUp && (
              <CoreVfx key={levelUpKey} type="spark" intensity="medium" reducedMotion={state.settings.reducedMotion} />
            )}

            {/* Level Up Banner Tag */}
            {isLevelingUp && (
              <div className="status-tag z-20 mb-1 px-4 py-1 bg-amber-400 text-slate-950 font-black text-xs uppercase tracking-wider animate-level-up-banner flex items-center gap-1.5 border border-amber-200">
                <Sparkles className="w-4 h-4 text-slate-950" />
                <span>Thăng Cấp Thành Công!</span>
              </div>
            )}

            <div
              key={levelUpKey}
              role="button"
              tabIndex={0}
              onClick={() => {
                soundManager.playClick();
                setSelectedRankIndexForDetail(currentRank.rankIndex);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  soundManager.playClick();
                  setSelectedRankIndexForDetail(currentRank.rankIndex);
                }
              }}
              className={`home-rank-hero theme-focus w-full flex flex-col items-center justify-center cursor-pointer group hover:scale-[1.01] active:scale-[0.98] transition-all focus:outline-none rounded-3xl relative z-10 ${
                isLevelingUp ? "animate-level-up-pop" : ""
              }`}
              aria-label="Xem chi tiết và mô tả cấp bậc"
            >
              <CoreVfx type="shine" reducedMotion={state.settings.reducedMotion} className="home-hero-shine" />
              <RankPresentation
                rankStep={currentRank}
                badgeSize={224}
                className="home-rank-presentation"
                isCurrent={true}
                showName={true}
                leftMedalsNode={leftMedalIds.length > 0 ? (
                  <DisplayedMedalColumn
                    medalIds={leftMedalIds}
                    onSelectMedal={setInspectingMedal}
                  />
                ) : null}
                rightMedalsNode={rightMedalIds.length > 0 ? (
                  <DisplayedMedalColumn
                    medalIds={rightMedalIds}
                    onSelectMedal={setInspectingMedal}
                  />
                ) : null}
              />
            </div>

            {!xpDetails.isFull && (
              <button
                type="button"
                className="rank-post"
                onClick={() => {
                  soundManager.playClick();
                  setSelectedRankIndexForDetail(currentRank.rankIndex);
                }}
              >
                <span className="rank-post__icon"><ShieldCheck size={21} aria-hidden="true" /></span>
                <span>
                  <strong>{roleInfo.primaryTitle}</strong>
                  {roleInfo.secondaryTitle && <span>{roleInfo.secondaryTitle}</span>}
                  {roleInfo.unitDisplayName && <span>{roleInfo.unitDisplayName}</span>}
                </span>
                <ChevronRight size={18} aria-hidden="true" />
                <span className="rank-post__description">{roleInfo.shortDescription}</span>
              </button>
            )}
          </div>

          <div className="home-progression-zone w-full space-y-1">
            <HomeXpJourney
              state={state}
              reducedMotion={state.settings.reducedMotion}
              hasEnergyBoost={currentMult > 1}
              onOpenRankDetail={(rankIdx) => setSelectedRankIndexForDetail(rankIdx)}
            />

            {(!xpDetails.isMaxRank || !xpDetails.isFull) && (
              <div className="rank-pace">
                <strong>
                  <Zap size={15} fill={currentMult > 1 ? "currentColor" : "none"} aria-hidden="true" />
                  {currentMult} XP/phút
                </strong>
                {etaDetails.message ? (
                  <span className={etaDetails.farmReadyCoversRank ? "text-emerald-300" : undefined}>
                    {etaDetails.message}
                  </span>
                ) : (
                  <span title={etaDetails.farmBoostActive ? "Dự báo đã tính XP từ cây trồng và trứng Tăng Gia" : undefined}>
                    <Timer size={15} aria-hidden="true" /> Còn
                    {etaDetails.hasBoost && etaDetails.onlineEta ? (
                      <><s>{etaDetails.delegationEta}</s><b>{etaDetails.onlineEta}</b></>
                    ) : <b>{etaDetails.delegationEta}</b>}
                  </span>
                )}
              </div>
            )}

            {/* Activity Ticker (Rank-specific work status) */}
            <RankActivityTicker progress={getCurrentTransitionProgress(state)}
              rank={currentRank}
              reducedMotion={state.settings.reducedMotion}
            />
          </div>
        </div>

        {xpDetails.isFull && (
          xpDetails.isMaxRank ? (
            <div className="rank-finish"><Award size={22} />Đã hoàn tất toàn bộ hành trình</div>
          ) : (
            <button
              type="button"
              className="rank-challenge"
              onClick={() => {
                soundManager.playClick();
                onStartChallenge();
              }}
            >
              <Award size={21} />Sát hạch thăng cấp<ChevronRight size={18} />
            </button>
          )
        )}
        </div>
      </div>

      <MedalInspectModal medal={inspectingMedal} onClose={() => setInspectingMedal(null)} />

      {/* Rank Detail Modal Sheet */}
      {selectedRankIndexForDetail !== null && (
        <RankDetailSheet
          rankStep={RANK_STEPS[selectedRankIndexForDetail] || currentRank}
          currentRankIndex={currentRank.rankIndex}
          onClose={() => setSelectedRankIndexForDetail(null)}
          onOpenChange={onDetailSheetToggle}
        />
      )}
    </div>
    </CommandMenuProvider>
  );
};
