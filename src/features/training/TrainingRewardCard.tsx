import { CheckCircle2, Clock, Trophy } from "lucide-react";
import { gameConfig } from "../../game/config";
import { MASTERY_CONFIGS } from "../../game/mastery/masteryConfig";
import { getFormattedResetCountdown } from "../../game/training/trainingClock";
import type { GameState } from "../../game/types";
import { DIFFICULTIES, PROGRAM_IDS } from "./trainingPrograms";

type TrainingRewardCardProps = {
  gameState: GameState;
  now: number;
  claimed: boolean;
  full: boolean;
  maxRank: boolean;
};

export function TrainingRewardCard({ gameState, now, claimed, full, maxRank }: TrainingRewardCardProps) {
  const reward = gameState.training.dailyReward;
  const gameId = PROGRAM_IDS.find(id => id === reward.lastClaimedGameId);
  const difficulty = DIFFICULTIES.find(diff => diff.id === reward.lastClaimedDifficulty);
  const xp = reward.lastCreditedRewardXpTicks / gameConfig.xpTicksPerXp || reward.lastNominalRewardXp;

  return (
    <section className="drill-reward">
      <h2>
        {claimed ? <CheckCircle2 size={19} /> : <Trophy size={19} />}
        {claimed ? "Đã nhận thưởng hôm nay" : full ? "Thanh XP đã đầy" : "Thưởng trận thắng đầu ngày"}
      </h2>
      {claimed ? (
        <>
          <p>{gameId ? MASTERY_CONFIGS[gameId].gameName : "Huấn luyện"}
            {difficulty && ` · ${difficulty.label}`} <b>+{xp.toLocaleString("vi-VN", { maximumFractionDigits: 2 })} XP</b>
          </p>
          <small><Clock size={13} /> Lượt thưởng mới sau {getFormattedResetCountdown(now)}</small>
        </>
      ) : full ? (
        <p>{maxRank ? "Bạn vẫn có thể luyện tập để tăng độ tinh thông." : "Thăng cấp để tiếp tục nhận XP huấn luyện."}</p>
      ) : (
        <div className="drill-reward__tiers">
          {DIFFICULTIES.map(({ id, label, rewardXp }) => (
            <div key={id}>{label}<b>+{rewardXp} XP</b></div>
          ))}
        </div>
      )}
    </section>
  );
}
