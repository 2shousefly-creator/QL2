import React, { useMemo, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { CommandMenuProvider } from "../../components/core-visual/CommandMenuContext";
import { HomeJourneyBackdrop } from "../../components/HomeJourneyBackdrop";
import { RankBadge } from "../../components/RankBadge";
import { DisplayedMedalColumn } from "../../components/DisplayedMedal";
import { HomeXpJourney } from "../../components/HomeXpJourney";
import { RankActivityTicker } from "../../components/RankActivityTicker";
import { RankDetailSheet } from "../../components/RankDetailSheet";
import { MedalInspectModal } from "../../components/MedalInspectModal";
import { ensureEnergyState, getEnergyMultiplier, isEnergyActive } from "../../game/energyEngine";
import { getCurrentTransitionProgress, getJourneyChapterForRank } from "../../game/etaEngine";
import { useCurrentRankDuty } from "../../game/dutyActivityStore";
import { getPlayerFamily, getPlayerRank } from "../../game/selectors";
import { getRankRole } from "../../game/rankRoles";
import { RANK_STEPS } from "../../game/rankBuilder";
import { soundManager } from "../../game/audio";
import type { GameState } from "../../game/types";
import type { MedalDefinition } from "../../game/medals/medalCatalog";
import { resolveDutyFilmSpec } from "./dutyFilmCatalog";
import { DutyFilmCanvas } from "./DutyFilmCanvas";
import "./duty-screen.css";

type DutyScreenProps = {
  state: GameState;
  onDetailSheetToggle?: (isOpen: boolean) => void;
  onBack?: () => void;
};

export const DutyScreen: React.FC<DutyScreenProps> = ({
  state,
  onDetailSheetToggle,
  onBack,
}) => {
  const [modal, setModal] = useState<
    { type: "rank"; rankIndex: number } | { type: "medal"; medal: MedalDefinition } | null
  >(null);

  const currentRank = getPlayerRank(state);
  const currentFamily = getPlayerFamily(state);
  const currentChapter = getJourneyChapterForRank(currentRank.rankIndex);
  const transitionProgress = getCurrentTransitionProgress(state);
  const roleInfo = getRankRole(currentRank.rankIndex, transitionProgress);
  const reducedMotion = state.settings.reducedMotion;

  const selectedMedalIds = state.medals?.selectedMedalIds || [];
  const leftMedalIds = selectedMedalIds.slice(0, 3);
  const rightMedalIds = selectedMedalIds.slice(3, 6);

  const isOnline = state.time.currentEarningMode === "direct_online";
  const energyState = ensureEnergyState(state);
  const activeEnergy = isEnergyActive(state, state.time.currentEarningMode);
  const currentMult = isOnline ? getEnergyMultiplier(energyState.percent, activeEnergy) : 1;
  const hasEnergyBoost = currentMult > 1;

  // Live 30s activity synced directly with HomeScreen
  const currentDuty = useCurrentRankDuty(currentRank, transitionProgress);
  const filmSpec = useMemo(
    () => resolveDutyFilmSpec(currentDuty.text, currentRank.familyId),
    [currentDuty.text, currentRank.familyId]
  );
  const filmKey = `${currentDuty.rankKey}:${currentDuty.sequence}:${filmSpec.sceneId}`;

  return (
    <CommandMenuProvider reducedMotion={reducedMotion}>
      <div
        data-core-motion={reducedMotion ? "reduced" : undefined}
        className="command-art-menu duty-screen relative h-full min-h-0 w-full overflow-hidden select-none"
      >
        <HomeJourneyBackdrop chapterId={currentChapter.id} reducedMotion={reducedMotion} />

        <div className="duty-split-shell">
          {/* UPPER AREA: Compact Rank + 50% Medals + Role + EXP Bar + Live Activity */}
          <section className="duty-top-half" aria-label="Thông tin quân hàm và tiến độ công tác">
            {onBack && (
              <button
                type="button"
                onClick={() => {
                  soundManager.playClick();
                  onBack();
                }}
                className="duty-back-pill theme-focus focus:outline-none"
                aria-label="Quay lại Trang chủ"
              >
                <ArrowLeft className="h-3 w-3" />
                <span>Trang chủ</span>
              </button>
            )}

            {/* 50%-scaled Main Rank Badge + Left & Right Medal Columns */}
            <div className="flex flex-col items-center">
              <div className="duty-rank-cluster">
                <div className="duty-medal-slot">
                  {leftMedalIds.length > 0 && (
                    <DisplayedMedalColumn
                      medalIds={leftMedalIds}
                      badgeSize={104}
                      scale={0.5}
                      onSelectMedal={(medal) => setModal({ type: "medal", medal })}
                    />
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    soundManager.playClick();
                    setModal({ type: "rank", rankIndex: currentRank.rankIndex });
                  }}
                  className="theme-focus flex items-center justify-center rounded-full focus:outline-none cursor-pointer"
                  aria-label={`Xem chi tiết cấp bậc ${currentRank.displayName}`}
                >
                  <RankBadge
                    badge={currentFamily.badge}
                    size={104}
                    isCurrent={true}
                    className="theme-rank-glow"
                  />
                </button>

                <div className="duty-medal-slot">
                  {rightMedalIds.length > 0 && (
                    <DisplayedMedalColumn
                      medalIds={rightMedalIds}
                      badgeSize={104}
                      scale={0.5}
                      onSelectMedal={(medal) => setModal({ type: "medal", medal })}
                    />
                  )}
                </div>
              </div>

              <h2 className="duty-rank-name">{currentRank.displayName}</h2>
            </div>

            {/* 30% Smaller Role / Chức danh Plate tucked right under Rank */}
            <div className="duty-role-plate theme-card-accent">
              <div className="theme-badge duty-role-plate__title border">
                {roleInfo.primaryTitle}
              </div>
              {roleInfo.unitDisplayName && (
                <div className="duty-role-plate__unit theme-text-accent truncate">
                  {roleInfo.unitDisplayName}
                </div>
              )}
            </div>

            {/* EXP Journey Bar matching exact left-to-right width of Medal Columns */}
            <div className="duty-xp-cluster">
              <HomeXpJourney
                state={state}
                reducedMotion={reducedMotion}
                hasEnergyBoost={hasEnergyBoost}
                compact={true}
                onOpenRankDetail={(rankIdx) => setModal({ type: "rank", rankIndex: rankIdx })}
              />
            </div>

            {/* Compact 30s Real-Time Duty Ticker */}
            <RankActivityTicker
              rank={currentRank}
              progress={transitionProgress}
              reducedMotion={reducedMotion}
              compact={true}
            />
          </section>

          {/* LOWER AREA: Interactive 3D High-Poly Duty Film lifted cleanly above Nav */}
          <section className="duty-bottom-half" aria-label="Thước phim 3D công tác thực tế">
            <DutyFilmCanvas
              spec={filmSpec}
              filmKey={filmKey}
              reducedMotion={reducedMotion}
            />
          </section>
        </div>

        <MedalInspectModal
          medal={modal?.type === "medal" ? modal.medal : null}
          onClose={() => setModal(null)}
        />

        {modal?.type === "rank" && (
          <RankDetailSheet
            rankStep={RANK_STEPS[modal.rankIndex] || currentRank}
            currentRankIndex={currentRank.rankIndex}
            onClose={() => setModal(null)}
            onOpenChange={onDetailSheetToggle}
          />
        )}
      </div>
    </CommandMenuProvider>
  );
};
