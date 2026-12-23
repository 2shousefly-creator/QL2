import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowLeft, ArrowUpRight, CircleHelp, Play, SlidersHorizontal } from "lucide-react";
import { soundManager } from "../../game/audio";
import { MASTERY_CONFIGS } from "../../game/mastery/masteryConfig";
import { getXpProgressDetails } from "../../game/selectors";
import { isDailyTrainingRewardAvailable } from "../../game/training/dailyTrainingReward";
import type { GameState, TrainingDifficulty, TrainingGameId } from "../../game/types";
import type { GomokuMark } from "./gomoku-v13/domain/gomokuTypes";
import { MinigameMasteryProgress } from "./MinigameMasteryProgress";
import { TrainingArt } from "./TrainingArt";
import { DIFFICULTIES, PROGRAM_IDS, PROGRAMS } from "./trainingPrograms";
import { TrainingRewardCard } from "./TrainingRewardCard";
import "../../styles/training-lobby.css";

type TrainingLobbyProps = {
  gameState: GameState;
  gameId: TrainingGameId | null;
  difficulty: TrainingDifficulty;
  mark: GomokuMark;
  onSelect: (id: TrainingGameId | null) => void;
  onDifficulty: (difficulty: TrainingDifficulty) => void;
  onMark: (mark: GomokuMark) => void;
  onTutorial: (id: TrainingGameId) => void;
  onCalibrate: () => void;
  onStart: () => void;
};

function programStyle(id: TrainingGameId, index = 0) {
  return { "--drill-color": PROGRAMS[id].color, "--delay": `${index * 40}ms` } as CSSProperties;
}

export function TrainingLobby({
  gameState, gameId, difficulty, mark, onSelect, onDifficulty, onMark, onTutorial, onCalibrate, onStart,
}: TrainingLobbyProps) {
  const [now, setNow] = useState(Date.now);
  const panel = useRef<HTMLDivElement>(null);
  const previousGame = useRef(gameId);
  const claimed = !isDailyTrainingRewardAvailable(gameState, now);
  const { isFull, isMaxRank } = getXpProgressDetails(gameState);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useLayoutEffect(() => {
    const previous = previousGame.current;
    previousGame.current = gameId;
    if (!panel.current || previous === gameId) return;
    if (gameId) {
      panel.current.closest("main")?.scrollTo({ top: 0 });
      panel.current.querySelector("h1")?.focus({ preventScroll: true });
    } else {
      panel.current.querySelector<HTMLButtonElement>(`[data-program="${previous}"]`)?.focus();
    }
  }, [gameId]);

  if (!gameId) {
    return (
      <div ref={panel} className="drill-catalog">
        <h1>Huấn Luyện</h1>
        <TrainingRewardCard gameState={gameState} now={now} claimed={claimed} full={isFull} maxRank={isMaxRank} />
        <div className="drill-catalog__heading">
          <h2>Chọn môn luyện tập</h2>
          <span>{PROGRAM_IDS.length} môn</span>
        </div>
        <div className="drill-grid">
          {PROGRAM_IDS.map((id, index) => (
            <button
              key={id} type="button" data-program={id} className="drill-tile"
              style={programStyle(id, index)}
              onClick={() => {
                soundManager.playClick();
                onSelect(id);
              }}
            >
              <TrainingArt gameId={id} />
              <ArrowUpRight className="drill-tile__arrow" size={17} aria-hidden="true" />
              <strong>{MASTERY_CONFIGS[id].gameName}</strong>
              <span>{PROGRAMS[id].skill}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  const program = PROGRAMS[gameId];
  return (
    <div ref={panel} className="drill-setup" style={programStyle(gameId)}>
      <div className="drill-toolbar">
        <button type="button" onClick={() => { soundManager.playClick(); onSelect(null); }}>
          <ArrowLeft size={17} />Đổi môn
        </button>
        <button type="button" onClick={() => { soundManager.playClick(); onTutorial(gameId); }}>
          <CircleHelp size={17} />Hướng dẫn
        </button>
      </div>

      <section className="drill-intro">
        <TrainingArt gameId={gameId} />
        <span>{program.skill}</span>
        <h1 tabIndex={-1}>{MASTERY_CONFIGS[gameId].gameName}</h1>
        <p>{program.instruction}</p>
      </section>

      <section className="drill-settings">
        <div className="drill-settings__heading">
          <h2>Độ khó</h2>
          <span>{claimed ? "Đã nhận thưởng hôm nay" : isFull ? "Thanh XP đã đầy" : "Thưởng trận thắng đầu ngày"}</span>
        </div>
        <div className="drill-options" role="group" aria-label="Độ khó">
          {DIFFICULTIES.map(({ id, label, rewardXp }) => (
            <button key={id} type="button" aria-pressed={difficulty === id}
              onClick={() => { soundManager.playClick(); onDifficulty(id); }}>
              {label}
              {!claimed && !isFull && <span>+{rewardXp} XP</span>}
            </button>
          ))}
        </div>
        <p className="drill-specs" aria-live="polite">{program.details(difficulty)}</p>
        {gameId === "march_rhythm" && (
          <button className="drill-calibrate" type="button" onClick={() => { soundManager.playClick(); onCalibrate(); }}>
            <SlidersHorizontal size={16} />Hiệu chỉnh nhịp
          </button>
        )}
        {gameId === "gomoku_infinite" && (
          <div className="drill-options drill-marks" role="group" aria-label="Chọn quân cờ">
            {(["X", "O"] as const).map(side => (
              <button key={side} type="button" aria-pressed={mark === side}
                onClick={() => { soundManager.playClick(); onMark(side); }}>
                <b>{side}</b>{side === "X" ? "Xanh mực" : "Đỏ"}
              </button>
            ))}
          </div>
        )}
      </section>

      <button type="button" className="drill-start" onClick={() => { soundManager.playClick(); onStart(); }}>
        <Play size={18} fill="currentColor" />Bắt đầu luyện tập
      </button>
      <MinigameMasteryProgress gameState={gameState} gameId={gameId} />
    </div>
  );
}
