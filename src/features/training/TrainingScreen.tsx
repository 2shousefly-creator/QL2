import type { MarchRhythmGameResult } from "../../game/training/marchRhythmJudgement";
import React, { lazy, Suspense, useState, useRef } from "react";
import type { GameState, TrainingDifficulty, TrainingGameId } from "../../game/types";
import { TrainingLobby } from "./TrainingLobby";
import type { GomokuMark } from "./gomoku-v13/domain/gomokuTypes";
import type { ShootingRunState, ShootingRunResult } from "../../game/training/shootingRange/shootingTypes";
import type { ActiveRunState } from "../../game/training/marchRhythmEngine";
import type { SignalCommandRun, SignalCommandResult } from "../../game/training/signalCommand/signalCommandTypes";
import type { FormationRun, FormationResult } from "../../game/training/formationAssembly/formationTypes";
import type { RadarRunResult, RadarRunState } from "../../game/training/radarTracking/radarTypes";
import { createEmptyRadarTrackingStats, createEmptyShootingRangeStats } from "../../game/training/trainingDefaults";
import { claimDailyTrainingReward, type DailyTrainingClaimResult } from "../../game/training/dailyTrainingReward";
import { recordTrainingRunForMasteryAndMedals } from "../../game/medals/medalEngine";

const MarchRhythmGame = lazy(() => import("./MarchRhythmGame").then(m => ({ default: m.MarchRhythmGame })));
const MarchRhythmResult = lazy(() => import("./MarchRhythmResult").then(m => ({ default: m.MarchRhythmResult })));
const MarchRhythmTutorialModal = lazy(() => import("./MarchRhythmTutorialModal").then(m => ({ default: m.MarchRhythmTutorialModal })));
const SignalCommandGame = lazy(() => import("./SignalCommandGame").then(m => ({ default: m.SignalCommandGame })));
const SignalCommandResultModal = lazy(() => import("./SignalCommandResult").then(m => ({ default: m.SignalCommandResultModal })));
const SignalCommandTutorialModal = lazy(() => import("./SignalCommandTutorialModal").then(m => ({ default: m.SignalCommandTutorialModal })));
const FormationAssemblyGame = lazy(() => import("./formationAssembly/FormationAssemblyGame").then(m => ({ default: m.FormationAssemblyGame })));
const FormationAssemblyResultModal = lazy(() => import("./formationAssembly/FormationAssemblyResult").then(m => ({ default: m.FormationAssemblyResultModal })));
const FormationTutorialModal = lazy(() => import("./formationAssembly/FormationTutorialModal").then(m => ({ default: m.FormationTutorialModal })));
const GomokuGameScreen = lazy(() => import("./gomoku-v13/ui/GomokuGameScreen").then(m => ({ default: m.GomokuGameScreen })));
const GomokuTutorialModal = lazy(() => import("./gomoku-v13/ui/GomokuTutorialModal").then(m => ({ default: m.GomokuTutorialModal })));
const RadarTrackingGame = lazy(() => import("./radarTracking/RadarTrackingGame").then(m => ({ default: m.RadarTrackingGame })));
const RadarTrackingResultModal = lazy(() => import("./radarTracking/RadarTrackingResult").then(m => ({ default: m.RadarTrackingResultModal })));
const RadarTrackingTutorialModal = lazy(() => import("./radarTracking/RadarTrackingTutorialModal").then(m => ({ default: m.RadarTrackingTutorialModal })));
const ShootingGame = lazy(() => import("./shootingRange/ShootingGame").then(m => ({ default: m.ShootingGame })));
const ShootingResult = lazy(() => import("./shootingRange/ShootingResult").then(m => ({ default: m.ShootingResult })));
const ShootingTutorialModal = lazy(() => import("./shootingRange/ShootingTutorialModal").then(m => ({ default: m.ShootingTutorialModal })));
const TimingCalibrationModal = lazy(() => import("./TimingCalibrationModal").then(m => ({ default: m.TimingCalibrationModal })));

type TrainingScreenProps = {
  gameState: GameState;
  onUpdateGameState: (updater: (draft: GameState) => void) => void;
  onGameActiveChange?: (active: boolean) => void;
};

export const TrainingScreen: React.FC<TrainingScreenProps> = ({
  gameState,
  onUpdateGameState,
  onGameActiveChange,
}) => {
  const [selectedGameId, setSelectedGameId] = useState<TrainingGameId | null>(null);
  const [selectedDifficulty, setSelectedDifficulty] = useState<TrainingDifficulty>("easy");
  const [selectedGomokuMark, setSelectedGomokuMark] = useState<GomokuMark>("X");

  const [trainingModal, setTrainingModal] = useState<"calibration" | "march" | "signal" | "formation" | "gomoku" | "radar" | "shooting" | null>(null);
  const [isPlayingGame, setIsPlayingGame] = useState<boolean>(false);

  const pendingAutoStartRef = useRef<boolean>(false);

  const [completedMarchRun, setCompletedMarchRun] = useState<{
    run: ActiveRunState;
    result: MarchRhythmGameResult;
    claimResult: DailyTrainingClaimResult | null;
  } | null>(null);

  const [completedSignalRun, setCompletedSignalRun] = useState<{
    run: SignalCommandRun;
    result: SignalCommandResult;
    claimResult: DailyTrainingClaimResult | null;
  } | null>(null);

  const [completedFormationRun, setCompletedFormationRun] = useState<{
    run: FormationRun;
    result: FormationResult;
    claimResult: DailyTrainingClaimResult | null;
  } | null>(null);

  const [completedRadarRun, setCompletedRadarRun] = useState<{
    run: RadarRunState;
    result: RadarRunResult;
    claimResult: DailyTrainingClaimResult | null;
  } | null>(null);

  const [completedShootingRun, setCompletedShootingRun] = useState<{
    run: ShootingRunState;
    result: ShootingRunResult;
    claimResult: DailyTrainingClaimResult | null;
  } | null>(null);

  const handleStartGame = () => {
    if (!selectedGameId) return;

    setCompletedMarchRun(null);
    setCompletedSignalRun(null);
    setCompletedFormationRun(null);
    setCompletedRadarRun(null);
    setCompletedShootingRun(null);

    if (selectedGameId === "march_rhythm") {
      const easyStats = gameState.training?.marchRhythm?.easy;
      const mediumStats = gameState.training?.marchRhythm?.medium;
      const hardStats = gameState.training?.marchRhythm?.hard;

      const totalPlays = (easyStats?.plays || 0) + (mediumStats?.plays || 0) + (hardStats?.plays || 0);

      if (totalPlays === 0) {
        pendingAutoStartRef.current = true;
        setTrainingModal("march");
        return;
      }
    }

    if (selectedGameId === "signal_command") {
      const easyStats = gameState.training?.signalCommand?.easy;
      const mediumStats = gameState.training?.signalCommand?.medium;
      const hardStats = gameState.training?.signalCommand?.hard;

      const totalStarted = (easyStats?.runsStarted || 0) + (mediumStats?.runsStarted || 0) + (hardStats?.runsStarted || 0);

      if (totalStarted === 0) {
        pendingAutoStartRef.current = true;
        setTrainingModal("signal");
        return;
      }
    }

    if (selectedGameId === "formation_assembly") {
      const easyStats = gameState.training?.formationAssembly?.easy;
      const mediumStats = gameState.training?.formationAssembly?.medium;
      const hardStats = gameState.training?.formationAssembly?.hard;

      const totalFinished = (easyStats?.runsFinished || 0) + (mediumStats?.runsFinished || 0) + (hardStats?.runsFinished || 0);

      if (totalFinished === 0) {
        pendingAutoStartRef.current = true;
        setTrainingModal("formation");
        return;
      }
    }

    if (selectedGameId === "gomoku_infinite") {
      const easyStats = gameState.training?.gomoku?.easy;
      const mediumStats = gameState.training?.gomoku?.medium;
      const hardStats = gameState.training?.gomoku?.hard;

      const totalStarted = (easyStats?.matchesStarted || 0) + (mediumStats?.matchesStarted || 0) + (hardStats?.matchesStarted || 0);

      if (totalStarted === 0) {
        pendingAutoStartRef.current = true;
        setTrainingModal("gomoku");
        return;
      }
    }

    if (selectedGameId === "radar_tracking") {
      const easyStats = gameState.training?.radarTracking?.easy;
      const mediumStats = gameState.training?.radarTracking?.medium;
      const hardStats = gameState.training?.radarTracking?.hard;

      const totalStarted = (easyStats?.runsStarted || 0) + (mediumStats?.runsStarted || 0) + (hardStats?.runsStarted || 0);

      if (totalStarted === 0) {
        pendingAutoStartRef.current = true;
        setTrainingModal("radar");
        return;
      }
    }

    if (selectedGameId === "shooting_range") {
      const easyStats = gameState.training?.shootingRange?.easy;
      const mediumStats = gameState.training?.shootingRange?.medium;
      const hardStats = gameState.training?.shootingRange?.hard;

      const totalStarted = (easyStats?.runsStarted || 0) + (mediumStats?.runsStarted || 0) + (hardStats?.runsStarted || 0);

      if (totalStarted === 0) {
        pendingAutoStartRef.current = true;
        setTrainingModal("shooting");
        return;
      }
    }

    setIsPlayingGame(true);
    onGameActiveChange?.(true);
  };

  const handleCloseRadarTutorial = () => {
    setTrainingModal(null);
    if (pendingAutoStartRef.current) {
      pendingAutoStartRef.current = false;
      setIsPlayingGame(true);
      onGameActiveChange?.(true);
    }
  };

  const handleCloseShootingTutorial = () => {
    setTrainingModal(null);
    if (pendingAutoStartRef.current) {
      pendingAutoStartRef.current = false;
      setIsPlayingGame(true);
      onGameActiveChange?.(true);
    }
  };

  const handleCloseMarchTutorial = () => {
    setTrainingModal(null);
    if (pendingAutoStartRef.current) {
      pendingAutoStartRef.current = false;
      setIsPlayingGame(true);
      onGameActiveChange?.(true);
    }
  };

  const handleCloseSignalTutorial = () => {
    setTrainingModal(null);
    if (pendingAutoStartRef.current) {
      pendingAutoStartRef.current = false;
      setIsPlayingGame(true);
      onGameActiveChange?.(true);
    }
  };

  const handleCloseFormationTutorial = () => {
    setTrainingModal(null);
    if (pendingAutoStartRef.current) {
      pendingAutoStartRef.current = false;
      setIsPlayingGame(true);
      onGameActiveChange?.(true);
    }
  };

  const handleCloseGomokuTutorial = () => {
    setTrainingModal(null);
    if (pendingAutoStartRef.current) {
      pendingAutoStartRef.current = false;
      setIsPlayingGame(true);
      onGameActiveChange?.(true);
    }
  };

  const handleOpenTutorialManual = (gameId: TrainingGameId) => {
    pendingAutoStartRef.current = false;
    if (gameId === "march_rhythm") setTrainingModal("march");
    if (gameId === "signal_command") setTrainingModal("signal");
    if (gameId === "formation_assembly") setTrainingModal("formation");
    if (gameId === "gomoku_infinite") setTrainingModal("gomoku");
    if (gameId === "radar_tracking") setTrainingModal("radar");
    if (gameId === "shooting_range") setTrainingModal("shooting");
  };

  const handleFinishShootingRun = (run: ShootingRunState, result: ShootingRunResult) => {
    let claimRes: DailyTrainingClaimResult | null = null;

    onUpdateGameState((draft) => {
      if (!draft.training.shootingRange) {
        draft.training.shootingRange = createEmptyShootingRangeStats();
      }
      if (draft.training.shootingRange.lastRecordedRunId === run.id) {
        return;
      }
      draft.training.shootingRange.lastRecordedRunId = run.id;

      const diffKey = run.difficulty;
      const stats = draft.training.shootingRange[diffKey];
      stats.runsStarted++;
      stats.runsFinished++;
      stats.lastPlayedAt = Date.now();
      stats.targetsDestroyed += result.targetsDestroyed;

      if (result.score > stats.bestScore) stats.bestScore = result.score;
      if (result.accuracy > stats.bestAccuracy) stats.bestAccuracy = result.accuracy;

      if (result.victory) {
        stats.wins++;
        stats.lastWonAt = Date.now();
        if (result.perfectWin) stats.perfectWins++;
        if (stats.fastestWinningRunMs === null || result.elapsedRealMs < stats.fastestWinningRunMs) {
          stats.fastestWinningRunMs = result.elapsedRealMs;
        }

        claimRes = claimDailyTrainingReward(draft, {
          runId: run.id,
          gameId: "shooting_range",
          difficulty: run.difficulty,
          completedAtEpochMs: Date.now(),
          victory: true,
        });
      } else {
        stats.failures++;
      }

      recordTrainingRunForMasteryAndMedals(draft, "shooting_range", run.difficulty, result.victory);
    });

    setIsPlayingGame(false);
    onGameActiveChange?.(false);
    setCompletedShootingRun({ run, result, claimResult: claimRes });
  };

  const handleFinishRadarRun = (run: RadarRunState, result: RadarRunResult) => {
    let claimRes: DailyTrainingClaimResult | null = null;

    onUpdateGameState((draft) => {
      if (!draft.training.radarTracking) {
        draft.training.radarTracking = createEmptyRadarTrackingStats();
      }
      if (draft.training.radarTracking.lastRecordedRunId === run.id) {
        return;
      }
      draft.training.radarTracking.lastRecordedRunId = run.id;

      const diffKey = run.difficulty;
      const stats = draft.training.radarTracking[diffKey];
      stats.runsStarted++;
      stats.runsFinished++;
      stats.lastPlayedAt = Date.now();

      if (result.score > stats.bestScore) stats.bestScore = result.score;
      if (result.accuracy > stats.bestAccuracy) stats.bestAccuracy = result.accuracy;
      if (result.completedRounds > stats.mostRoundsCompleted) {
        stats.mostRoundsCompleted = result.completedRounds;
      }

      if (result.victory) {
        stats.wins++;
        stats.lastWonAt = Date.now();
        if (result.perfectWin) stats.perfectWins++;
        if (stats.fastestWinningRunMs === null || result.elapsedRealMs < stats.fastestWinningRunMs) {
          stats.fastestWinningRunMs = result.elapsedRealMs;
        }

        claimRes = claimDailyTrainingReward(draft, {
          runId: run.id,
          gameId: "radar_tracking",
          difficulty: run.difficulty,
          completedAtEpochMs: Date.now(),
          victory: true,
        });
      } else {
        stats.failures++;
      }

      recordTrainingRunForMasteryAndMedals(draft, "radar_tracking", run.difficulty, result.victory);
    });

    setIsPlayingGame(false);
    onGameActiveChange?.(false);
    setCompletedRadarRun({ run, result, claimResult: claimRes });
  };

  const handleExitGame = () => {
    setIsPlayingGame(false);
    onGameActiveChange?.(false);
  };

  const handleFinishMarchRun = (run: ActiveRunState, result: MarchRhythmGameResult) => {
    let claimRes: DailyTrainingClaimResult | null = null;

    onUpdateGameState((draft) => {
      const diffKey = run.difficulty;
      const stats = draft.training.marchRhythm[diffKey];
      stats.plays++;
      stats.lastPlayedAt = Date.now();

      if (result.score > stats.bestScore) stats.bestScore = result.score;
      if (result.accuracy > stats.bestAccuracy) stats.bestAccuracy = result.accuracy;
      if (result.hitRate > stats.bestHitRate) stats.bestHitRate = result.hitRate;
      if (result.maxCombo > stats.bestCombo) stats.bestCombo = result.maxCombo;

      if (result.victory) {
        stats.wins++;
        stats.lastWonAt = Date.now();

        claimRes = claimDailyTrainingReward(draft, {
          runId: run.runId,
          gameId: "march_rhythm",
          difficulty: run.difficulty,
          completedAtEpochMs: Date.now(),
          victory: true,
        });
      }

      recordTrainingRunForMasteryAndMedals(draft, "march_rhythm", run.difficulty, result.victory);
    });

    setIsPlayingGame(false);
    onGameActiveChange?.(false);
    setCompletedMarchRun({ run, result, claimResult: claimRes });
  };

  const handleFinishSignalRun = (run: SignalCommandRun, result: SignalCommandResult) => {
    let claimRes: DailyTrainingClaimResult | null = null;

    onUpdateGameState((draft) => {
      if (draft.training.signalCommand.lastRecordedRunId === run.id) {
        return;
      }
      draft.training.signalCommand.lastRecordedRunId = run.id;

      const diffKey = run.difficulty;
      const stats = draft.training.signalCommand[diffKey];
      stats.runsStarted++;
      stats.runsFinished++;
      stats.lastPlayedAt = Date.now();

      if (result.score > stats.bestScore) stats.bestScore = result.score;
      if (result.accuracy > stats.bestAccuracy) stats.bestAccuracy = result.accuracy;
      if (result.longestSequenceCompleted > stats.longestSequenceCompleted) {
        stats.longestSequenceCompleted = result.longestSequenceCompleted;
      }
      if (result.completedRounds > stats.mostRoundsCompleted) {
        stats.mostRoundsCompleted = result.completedRounds;
      }

      if (result.victory) {
        stats.wins++;
        stats.lastWonAt = Date.now();
        if (result.perfectWin) stats.perfectWins++;
        if (stats.fastestWinningRunMs === null || result.elapsedRealMs < stats.fastestWinningRunMs) {
          stats.fastestWinningRunMs = result.elapsedRealMs;
        }

        claimRes = claimDailyTrainingReward(draft, {
          runId: run.id,
          gameId: "signal_command",
          difficulty: run.difficulty,
          completedAtEpochMs: Date.now(),
          victory: true,
        });
      } else {
        stats.failures++;
      }

      recordTrainingRunForMasteryAndMedals(draft, "signal_command", run.difficulty, result.victory);
    });

    setIsPlayingGame(false);
    onGameActiveChange?.(false);
    setCompletedSignalRun({ run, result, claimResult: claimRes });
  };

  const handleFinishFormationRun = (run: FormationRun, result: FormationResult) => {
    let claimRes: DailyTrainingClaimResult | null = null;

    onUpdateGameState((draft) => {
      if (!draft.training.formationAssembly) return;

      const diffKey = run.difficulty;
      const stats = draft.training.formationAssembly[diffKey];
      stats.runsStarted++;
      stats.runsFinished++;
      stats.lastPlayedAt = Date.now();

      if (result.score > stats.bestScore) stats.bestScore = result.score;
      if (result.completedRounds > stats.mostRoundsCompleted) {
        stats.mostRoundsCompleted = result.completedRounds;
      }

      if (result.victory) {
        stats.wins++;
        stats.lastWonAt = Date.now();
        if (result.perfectWin) stats.perfectWins++;
        if (stats.fastestWinningRunMs === null || result.elapsedRealMs < stats.fastestWinningRunMs) {
          stats.fastestWinningRunMs = result.elapsedRealMs;
        }

        claimRes = claimDailyTrainingReward(draft, {
          runId: run.id,
          gameId: "formation_assembly",
          difficulty: run.difficulty,
          completedAtEpochMs: Date.now(),
          victory: true,
        });
      } else {
        stats.failures++;
      }

      recordTrainingRunForMasteryAndMedals(draft, "formation_assembly", run.difficulty, result.victory);
    });

    setIsPlayingGame(false);
    onGameActiveChange?.(false);
    setCompletedFormationRun({ run, result, claimResult: claimRes });
  };

  const handleSaveTimingOffset = (newOffsetMs: number) => {
    onUpdateGameState((draft) => {
      draft.training.trainingTimingOffsetMs = newOffsetMs;
    });
  };

  return (
    <div
      data-command-motion={gameState.settings.reducedMotion ? "reduced" : undefined}
      className={isPlayingGame
        ? "command-screen training-command-screen w-full max-w-lg mx-auto pb-24 pt-4 px-4 flex flex-col gap-5 animate-fadeIn"
        : "training-hub"}
    >
      {!isPlayingGame && (
        <TrainingLobby
          gameState={gameState}
          gameId={selectedGameId}
          difficulty={selectedDifficulty}
          mark={selectedGomokuMark}
          onSelect={setSelectedGameId}
          onDifficulty={setSelectedDifficulty}
          onMark={setSelectedGomokuMark}
          onTutorial={handleOpenTutorialManual}
          onCalibrate={() => setTrainingModal("calibration")}
          onStart={handleStartGame}
        />
      )}

      <Suspense fallback={<div role="status" className="p-6 text-center text-slate-400">Đang tải huấn luyện…</div>}>
      {/* Active Fullscreen Gameplay */}
      {isPlayingGame && selectedGameId === "march_rhythm" && (
        <MarchRhythmGame
          gameState={gameState}
          difficulty={selectedDifficulty}
          onFinishRun={handleFinishMarchRun}
          onExitRun={handleExitGame}
        />
      )}

      {isPlayingGame && selectedGameId === "signal_command" && (
        <SignalCommandGame
          gameState={gameState}
          difficulty={selectedDifficulty}
          onFinishRun={handleFinishSignalRun}
          onExitRun={handleExitGame}
        />
      )}

      {isPlayingGame && selectedGameId === "formation_assembly" && (
        <FormationAssemblyGame
          gameState={gameState}
          difficulty={selectedDifficulty}
          onFinishRun={handleFinishFormationRun}
          onExitRun={handleExitGame}
        />
      )}

      {isPlayingGame && selectedGameId === "radar_tracking" && (
        <RadarTrackingGame
          gameState={gameState}
          difficulty={selectedDifficulty}
          onFinishRun={handleFinishRadarRun}
          onExitRun={handleExitGame}
        />
      )}

      {isPlayingGame && selectedGameId === "gomoku_infinite" && (
        <GomokuGameScreen
          gameState={gameState}
          difficulty={selectedDifficulty}
          playerMark={selectedGomokuMark}
          onUpdateGameState={onUpdateGameState}
          onExitRun={handleExitGame}
        />
      )}

      {isPlayingGame && selectedGameId === "shooting_range" && (
        <ShootingGame
          difficulty={selectedDifficulty}
          onFinishRun={handleFinishShootingRun}
          onExitRun={handleExitGame}
        />
      )}

      {/* Game Result Modals */}
      {completedMarchRun && (
        <MarchRhythmResult
          difficulty={completedMarchRun.run.difficulty}
          result={completedMarchRun.result}
          claimResult={completedMarchRun.claimResult}
          onReplay={handleStartGame}
          onChangeDifficulty={() => setCompletedMarchRun(null)}
          onExit={() => setCompletedMarchRun(null)}
        />
      )}

      {completedSignalRun && (
        <SignalCommandResultModal
          difficulty={completedSignalRun.run.difficulty}
          result={completedSignalRun.result}
          claimResult={completedSignalRun.claimResult}
          onReplay={handleStartGame}
          onChangeDifficulty={() => setCompletedSignalRun(null)}
          onExit={() => setCompletedSignalRun(null)}
        />
      )}

      {completedFormationRun && (
        <FormationAssemblyResultModal
          difficulty={completedFormationRun.run.difficulty}
          result={completedFormationRun.result}
          claimResult={completedFormationRun.claimResult}
          onReplay={handleStartGame}
          onChangeDifficulty={() => setCompletedFormationRun(null)}
          onExit={() => setCompletedFormationRun(null)}
        />
      )}

      {completedRadarRun && (
        <RadarTrackingResultModal
          difficulty={completedRadarRun.run.difficulty}
          result={completedRadarRun.result}
          claimResult={completedRadarRun.claimResult}
          onReplay={handleStartGame}
          onChangeDifficulty={() => setCompletedRadarRun(null)}
          onExit={() => setCompletedRadarRun(null)}
        />
      )}

      {completedShootingRun && (
        <ShootingResult
          difficulty={completedShootingRun.run.difficulty}
          result={completedShootingRun.result}
          claimResult={completedShootingRun.claimResult}
          onReplay={handleStartGame}
          onChangeDifficulty={() => setCompletedShootingRun(null)}
          onExit={() => setCompletedShootingRun(null)}
        />
      )}

      {/* Tutorial Modals */}
      {(trainingModal === "march") && (
        <MarchRhythmTutorialModal
          onClose={handleCloseMarchTutorial}
        />
      )}

      {(trainingModal === "signal") && (
        <SignalCommandTutorialModal
          onClose={handleCloseSignalTutorial}
        />
      )}

      {(trainingModal === "formation") && (
        <FormationTutorialModal
          onClose={handleCloseFormationTutorial}
        />
      )}

      {(trainingModal === "radar") && (
        <RadarTrackingTutorialModal
          onClose={handleCloseRadarTutorial}
        />
      )}

      {(trainingModal === "gomoku") && (
        <GomokuTutorialModal
          onClose={handleCloseGomokuTutorial}
        />
      )}

      {(trainingModal === "shooting") && (
        <ShootingTutorialModal
          onClose={handleCloseShootingTutorial}
        />
      )}

      {/* Calibration Modal */}
      {(trainingModal === "calibration") && (
        <TimingCalibrationModal
          currentOffsetMs={gameState.training?.trainingTimingOffsetMs || 0}
          onSave={handleSaveTimingOffset}
          onClose={() => setTrainingModal(null)}
        />
      )}
      </Suspense>
    </div>
  );
};
