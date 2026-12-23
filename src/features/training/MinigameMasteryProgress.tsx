import { CheckCircle2, Medal } from "lucide-react";
import type { GameState, TrainingGameId } from "../../game/types";
import { MASTERY_CONFIGS } from "../../game/mastery/masteryConfig";

type MinigameMasteryProgressProps = {
  gameState: GameState;
  gameId: TrainingGameId;
};

export function MinigameMasteryProgress({ gameState, gameId }: MinigameMasteryProgressProps) {
  const progress = gameState.mastery?.[gameId];
  const level = progress?.level ?? 0;
  const { stages } = MASTERY_CONFIGS[gameId];
  const next = stages[level + 1];
  const wins = progress?.stageSuccessfulCount ?? 0;

  return (
    <section className="drill-mastery">
      <h2>
        <Medal size={19} />
        {stages[level]?.title ?? "Tinh thông"}
        <span>Cấp {level}/5</span>
      </h2>
      {next ? (
        <>
          <div className="drill-mastery__goal">
            <span>Tiếp theo · {next.title}</span>
            <b>{wins}/{next.targetSuccessfulCount} trận thắng</b>
          </div>
          <div className="drill-progress" role="progressbar" aria-label={`Tiến độ đạt danh hiệu ${next.title}`}
            aria-valuemin={0} aria-valuemax={next.targetSuccessfulCount} aria-valuenow={Math.min(wins, next.targetSuccessfulCount)}>
            <div style={{ width: `${Math.min(100, wins / next.targetSuccessfulCount * 100)}%` }} />
          </div>
          {next.targetMediumOrHigherCount > 0 && (
            <p>Thắng mức Vừa trở lên <b>{progress?.stageMediumOrHigherCount ?? 0}/{next.targetMediumOrHigherCount}</b></p>
          )}
          {next.targetHardCount > 0 && (
            <p>Thắng mức Khó <b>{progress?.stageHardCount ?? 0}/{next.targetHardCount}</b></p>
          )}
          {next.targetHardWinStreak > 0 && (
            <p>Thắng liên tiếp mức Khó <b>
              {progress?.hasAchieved20HardStreakInStage5 ? "Đã đạt" : `${progress?.currentHardWinStreak ?? 0}/${next.targetHardWinStreak}`}
            </b></p>
          )}
        </>
      ) : (
        <p><CheckCircle2 size={15} /> Đã đạt cấp tinh thông cao nhất</p>
      )}
    </section>
  );
}
