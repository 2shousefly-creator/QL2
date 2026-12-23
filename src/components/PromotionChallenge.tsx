import { gameConfig } from "../game/config";
import React, { useEffect, useRef, useState } from "react";
import { AlertTriangle, ArrowRight, Award, CheckCircle2, Clock, X, XCircle } from "lucide-react";
import { RankStep } from "../game/types";
import { RankPresentation } from "./RankPresentation";
import { EXAM_SIZE as totalQuestions, PASS_MARK as passRequirement, generateExamQuestions, type ShuffledExamQuestion } from "../game/questionCatalog";
import { soundManager } from "../game/audio";
import { AppModal, ConfirmationDialog, ExclusiveFullscreenOverlay, ModalActions, ModalButton, OverlayBody, OverlayFooter, OverlayHeader, ResultHero } from "./overlay/AppOverlay";

import { rememberExam, recentExamIds } from "../storage/examHistory";

const earlyFailThreshold = totalQuestions - passRequirement + 1;
const durationMs = gameConfig.majorPromotionChallengeMs;
const levelNames = { easy: "Dễ", medium: "Trung bình", hard: "Khó" };

type PromotionChallengeProps = {
  playerId: string;
  practice: boolean;
  currentRank: RankStep;
  nextRank: RankStep;
  onComplete: (
    completedAtEpochMs: number,
    stats: {
      configuredDurationMs: number;
      elapsedRealMs: number;
      bubbleHitCount: number;
      bubbleReductionMs: number;
      correctCount?: number;
      totalQuestions?: number;
    }
  ) => void;
  onCancel: (reason: string) => void;
};

export const PromotionChallenge: React.FC<PromotionChallengeProps> = ({
  currentRank,
  playerId,
  practice,
  nextRank,
  onComplete,
  onCancel,
}) => {
  const [questions, setQuestions] = useState<ShuffledExamQuestion[]>([]);
  const [answers, setAnswers] = useState<number[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [outcome, setOutcome] = useState<"pass" | "fail" | null>(null);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [remainingMs, setRemainingMs] = useState<number>(durationMs);
  const remainingSeconds = Math.ceil(remainingMs / 1000);
  const timeLeft = useRef<number>(durationMs);
  const runningSince = useRef<number | null>(null);
  const ended = useRef(false);
  const initialized = useRef(false);
  const hasHandledExitRef = useRef(false);
  const currentQ = questions[currentIndex];
  const selectedAnswer = answers[currentIndex];
  const isLocked = selectedAnswer !== undefined;
  const correctCount = answers.filter((a, i) => a === questions[i].correctIndex).length;
  const wrongCount = answers.length - correctCount;
  const earlyFail = !practice && wrongCount >= earlyFailThreshold;
  const isLast = earlyFail || answers.length === totalQuestions;
  const optionLabels = ["A", "B", "C", "D"];

  const start = () => {
    const list = generateExamQuestions(nextRank.rankIndex, recentExamIds(playerId));
    rememberExam(playerId, list.map(q => q.originalId));
    setQuestions(list);
    setCurrentIndex(0);
    setAnswers([]);
    timeLeft.current = durationMs;
    setRemainingMs(durationMs);
    ended.current = false;
    setOutcome(null);
    soundManager.playChallengeStart();
    soundManager.triggerHaptic("medium");
  };

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    start();
  }, []);

  const finish = () => {
    if (ended.current) return;
    ended.current = true;
    const passed = correctCount >= passRequirement;
    setOutcome(passed ? "pass" : "fail");
    if (passed) soundManager.playSuccess();
    else soundManager.playChallengeReset();
    soundManager.triggerHaptic("heavy");
  };

  const readTime = () => Math.max(0, timeLeft.current -
    (runningSince.current === null ? 0 : performance.now() - runningSince.current));

  // Count active thinking time only, preserving fractions across questions.
  useEffect(() => {
    if (!currentQ || outcome || showExitConfirm || isLocked) return;
    runningSince.current = performance.now();
    const timer = window.setInterval(() => {
      const ms = readTime();
      setRemainingMs(Math.ceil(ms / 1000) * 1000);
      if (!ms) finish();
    }, 100);
    return () => {
      window.clearInterval(timer);
      timeLeft.current = readTime();
      runningSince.current = null;
    };
  }, [currentQ, outcome, showExitConfirm, isLocked]);

  const handleSelectOption = (index: number) => {
    if (isLocked || ended.current || showExitConfirm) return;
    const ms = readTime();
    timeLeft.current = ms;
    runningSince.current = null;
    setRemainingMs(ms);
    if (!ms) return finish();
    soundManager.playClick();
    soundManager.triggerHaptic(index === currentQ.correctIndex ? "light" : "medium");
    setAnswers([...answers, index]);
  };

  const advance = () => {
    if (!isLocked || ended.current || showExitConfirm) return;
    if (isLast) finish();
    else setCurrentIndex(currentIndex + 1);
  };

  useEffect(() => {
    if (!isLocked || outcome || showExitConfirm) return;
    const timer = window.setTimeout(advance, 3000);
    return () => window.clearTimeout(timer);
  }, [currentIndex, isLocked, outcome, showExitConfirm]);

  const handleConfirmExit = () => {
    if (hasHandledExitRef.current) return;
    hasHandledExitRef.current = true;
    soundManager.playClick();
    onCancel(practice ? "Thi thử" : "Rớt sát hạch");
  };

  const handleConfirmResult = () => {
    if (practice || outcome !== "pass") return handleConfirmExit();
    if (hasHandledExitRef.current) return;
    hasHandledExitRef.current = true;
    soundManager.playClick();
    onComplete(Date.now(), {
      configuredDurationMs: durationMs,
      elapsedRealMs: Math.round(durationMs - timeLeft.current),
      bubbleHitCount: 0,
      bubbleReductionMs: 0,
      correctCount,
      totalQuestions,
    });
  };

  return (
    <ExclusiveFullscreenOverlay
      ariaLabel={practice ? "Thi thử sát hạch" : "Sát hạch thăng quân hàm"}
      className="command-screen promotion-command-screen bg-slate-950 text-slate-100 justify-between gap-3 p-4 sm:p-6 overflow-y-auto select-none"
    >
      {/* Top Bar Header */}
      <div className="sticky top-0 z-20 flex items-center justify-between w-full max-w-xl mx-auto bg-slate-950/95 py-1">
        <div className="flex items-center gap-2 text-xs font-bold text-amber-300 bg-amber-950/80 border border-amber-800/80 px-3 py-1.5 rounded-full shadow-md">
          <Award className="w-4 h-4 text-amber-400" />
          <span>{practice ? "THI THỬ SÁT HẠCH" : "SÁT HẠCH THĂNG QUÂN HÀM"}</span>
        </div>

        <button
          type="button"
          onClick={() => {
            soundManager.playClick();
            if (outcome === null) {
              setShowExitConfirm(true);
            } else {
              handleConfirmResult();
            }
          }}
          className="min-h-11 min-w-11 p-2 rounded-full bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors flex items-center justify-center"
          aria-label="Thoát sát hạch"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Ranks Transition Header Row */}
      <div className="command-panel w-full max-w-xl mx-auto my-3 bg-slate-900/90 border border-slate-800 p-3.5 rounded-2xl flex items-center justify-around gap-2 shadow-xl">
        <div className="flex flex-col items-center">
          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
            Hiện Tại
          </span>
          <RankPresentation rankStep={currentRank} badgeSize={68} />
        </div>

        <div className="flex flex-col items-center justify-center text-amber-400 px-1 shrink-0">
          <ArrowRight className="w-5 h-5 animate-pulse" />
          <span className="text-[10px] font-bold uppercase mt-1 tracking-wider text-amber-300 whitespace-nowrap text-center">
            {practice ? "Thi thử" : "Quân Hàm Mới"}
          </span>
        </div>

        <div className="flex flex-col items-center">
          <span className="text-[10px] font-semibold text-amber-300 uppercase tracking-wider mb-1">
            Mục Tiêu
          </span>
          <RankPresentation rankStep={nextRank} badgeSize={68} />
        </div>
      </div>

      {/* Progress & Timer Status Bar */}
      <div className="w-full max-w-xl mx-auto bg-slate-900/60 border border-slate-800 rounded-2xl p-3 flex items-center justify-between gap-3 my-1">
        {/* Question Count */}
        <div className="flex items-center gap-2">
          <span className="text-sm font-black text-amber-300">
            Câu {Math.min(currentIndex + 1, totalQuestions)} / {totalQuestions}
          </span>
        </div>

        {/* Requirements */}
        <div className="flex items-center gap-1.5 text-xs text-slate-300 bg-slate-950/60 px-2.5 py-1 rounded-lg border border-slate-800">
          <span>Đúng</span>
          <span className="font-bold text-emerald-400">
            {correctCount}/{totalQuestions}
          </span>
        </div>

        {/* Remaining Timer */}
        <div className="flex items-center gap-1.5 text-amber-400 font-mono font-bold text-base bg-amber-950/40 border border-amber-500/30 px-3 py-1 rounded-xl shadow-inner">
          <Clock className="w-4 h-4 animate-pulse" />
          <span>{remainingSeconds}s</span>
        </div>
      </div>

      {/* Question Card Container */}
      {currentQ && outcome === null && (
        <div className="w-full max-w-xl mx-auto my-auto py-2">
          <div className="command-panel bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-2xl space-y-4">
            {/* Question Category & Header */}
            <div className="flex items-center justify-between text-xs">
              <span className="px-2.5 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-slate-300 font-medium">
                {currentQ.category} · {levelNames[currentQ.level]}
              </span>
              <span className="text-slate-400 shrink-0">
                Đã sai{" "}
                <span className="text-rose-400 font-bold">{wrongCount} câu</span>
              </span>
            </div>

            {/* Question Content */}
            <h3 className="text-base sm:text-lg font-bold text-slate-100 leading-snug">
              {currentQ.question}
            </h3>

            {/* Answer Options Grid */}
            <div className="grid grid-cols-1 gap-2.5 pt-1">
              {currentQ.answers.map((answerText, idx) => {
                const isSelected = selectedAnswer === idx;
                const isCorrectIndex = idx === currentQ.correctIndex;

                let buttonClass =
                  "w-full text-left p-3.5 rounded-xl border text-xs sm:text-sm font-medium transition-all flex items-start gap-3 shadow-md ";

                if (!isLocked) {
                  buttonClass +=
                    "bg-slate-950/80 border-slate-800 text-slate-200 hover:bg-slate-800 hover:border-amber-400/80 hover:text-amber-200 active:scale-[0.99]";
                } else if (isCorrectIndex) {
                  // Correct Answer Highlighted in Green with 3s Blinking Animation (no glow)
                  buttonClass +=
                    "bg-emerald-600 border-emerald-300 text-white font-black animate-answer-flash";
                } else if (isSelected && !isCorrectIndex) {
                  // Wrong Selected Highlighted in Red
                  buttonClass +=
                    "bg-rose-600/90 border-rose-400 text-white font-bold ring-2 ring-rose-400/50 shadow-[0_0_15px_rgba(244,63,94,0.4)]";
                } else {
                  // Other options dimmed
                  buttonClass += "bg-slate-950/40 border-slate-900 text-slate-500 opacity-40";
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={isLocked}
                    onClick={() => handleSelectOption(idx)}
                    className={buttonClass}
                  >
                    <span
                      className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-black shrink-0 ${
                        isLocked && isCorrectIndex
                          ? "bg-white text-emerald-700"
                          : isLocked && isSelected && !isCorrectIndex
                          ? "bg-white text-rose-700"
                          : "bg-slate-800 border border-slate-700 text-amber-300"
                      }`}
                    >
                      {optionLabels[idx]}
                    </span>
                    <span className="pt-0.5 leading-snug">{answerText}</span>
                  </button>
                );
              })}
            </div>
            {isLocked && (
              <div role="status" className="space-y-2 text-sm">
                {selectedAnswer !== currentQ.correctIndex && (
                  <p className="leading-relaxed text-amber-100">{currentQ.explanation}</p>
                )}
                <button type="button" onClick={advance}
                  className="w-full min-h-11 rounded-xl bg-amber-400 text-slate-950 font-bold">
                  {isLast ? "Xem kết quả" : "Câu tiếp theo"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Exit Warning Confirmation Modal */}
      {showExitConfirm && (
        <ConfirmationDialog status="warning"
          layer="exclusive-dialog"
          layout="viewport-safe"
          onClose={() => setShowExitConfirm(false)}
          closeOnEscape
          labelledBy="promotion-exit-title"
          panelClassName="text-center"
        >
          <OverlayHeader className="flex justify-center">
            {/* Warning Icon */}
            <div className="modal-status-icon">
              <AlertTriangle className="w-8 h-8 text-[var(--modal-reward)]" />
            </div>
            <h3 id="promotion-exit-title" className="modal-title">Rời sát hạch?</h3>
          </OverlayHeader>

          <OverlayBody>
            {/* Exact Required Spec Prompt Message */}
            <p className="modal-section text-sm text-[var(--modal-text)] font-semibold leading-relaxed">
              {practice ? "Kết quả thi thử sẽ không được lưu." : "Rời lúc này sẽ tính là một lần trượt sát hạch."}
            </p>
          </OverlayBody>

          {/* Action Buttons */}
          <OverlayFooter data-stack-actions="true">
              <ModalButton variant="danger"
                type="button"
                onClick={handleConfirmExit}
              >
                Rời khỏi
              </ModalButton>
              <ModalButton variant="secondary"
                type="button"
                onClick={() => {
                  soundManager.playClick();
                  setShowExitConfirm(false);
                }}
              >
                Tiếp tục thi
              </ModalButton>
          </OverlayFooter>
        </ConfirmationDialog>
      )}

      {/* Outcome Result Modal Popup */}
      {outcome !== null && (
        <AppModal status={outcome === "pass" ? "success" : "danger"} archetype="ceremony"
          layer="exclusive-dialog"
          layout="viewport-safe"
          closeOnEscape={false}
          labelledBy="promotion-result-title"
          panelClassName="text-center"
        >
          <ResultHero className="flex flex-col items-center">
            {/* Status Icon */}
            <div className="flex justify-center">
              {outcome === "pass" ? (
                <div className="modal-status-icon">
                  <CheckCircle2 className="w-12 h-12 text-[var(--modal-success)]" />
                </div>
              ) : (
                <div className="modal-status-icon">
                  <XCircle className="w-12 h-12 text-[var(--modal-danger)]" />
                </div>
              )}
            </div>

            {/* Modal Title */}
            <h3
              id="promotion-result-title"
              className="modal-title"
            >
              {practice ? (outcome === "pass" ? "THI THỬ ĐẠT" : "THI THỬ CHƯA ĐẠT") : outcome === "pass" ? "VƯỢT QUA SÁT HẠCH" : "RỚT SÁT HẠCH"}
            </h3>
          </ResultHero>

          <OverlayBody>
            {/* Exact Required Spec Message */}
            <p className="modal-section text-xs sm:text-sm text-[var(--modal-text)] font-medium leading-relaxed">
              {remainingMs === 0 && "Hết giờ. "}
              {practice ? "Thi thử không ảnh hưởng đến quân hàm và thành tích."
                : outcome === "pass" ? "Chúc mừng đồng chí đã vượt qua kỳ sát hạch!"
                : earlyFail ? "Bài thi dừng sau 3 câu sai. Hãy ôn lại các câu bên dưới."
                : "Đồng chí có thể thử lại với một đề mới."}
            </p>

            {/* Stats Summary */}
            <div className="modal-section flex items-center justify-around text-xs">
              <div>
                <span className="text-[var(--modal-muted)] block">Số câu đúng</span>
                <span
                  className={`font-semibold text-sm ${
                    correctCount >= passRequirement ? "text-[var(--modal-success)]" : "text-[var(--modal-danger)]"
                  }`}
                >
                  {correctCount} / {totalQuestions}
                </span>
              </div>
              <div className="h-8 w-px bg-slate-800" />
              <div>
                <span className="text-[var(--modal-muted)] block">Yêu cầu tối thiểu</span>
                <span className="font-bold text-[var(--modal-reward)] text-sm">
                  {passRequirement} / {totalQuestions}
                </span>
              </div>
            </div>
            {questions.map((q, i) => {
              const answer = answers[i];
              if (answer === q.correctIndex || (answer === undefined && remainingMs > 0)) return null;
              return (
                <div key={q.originalId} className="modal-section text-left text-sm space-y-1">
                  <p className="font-bold">Câu {i + 1}. {q.question}</p>
                  <p className="text-[var(--modal-danger)]">
                    {answer === undefined ? "Chưa trả lời" : `Đã chọn · ${q.answers[answer]}`}
                  </p>
                  <p className="text-[var(--modal-success)] font-semibold">Đúng · {q.answers[q.correctIndex]}</p>
                  <p className="text-[var(--modal-muted)]">{q.explanation}</p>
                </div>
              );
            })}
          </OverlayBody>

          {/* Confirm Button */}
          <ModalActions>
            {practice && <ModalButton type="button" variant="secondary" onClick={start}>Thi thử lại</ModalButton>}
            <ModalButton variant="primary"
              type="button"
              onClick={handleConfirmResult}
              className="w-full"
            >
              {practice ? "Đóng" : "Xác nhận"}
            </ModalButton>
          </ModalActions>
        </AppModal>
      )}

      {/* Footer Instructions */}
      <div className="w-full max-w-xl mx-auto text-center text-[11px] text-slate-400 bg-slate-900/60 border border-slate-800 p-2.5 rounded-xl">
        <span>Cần đúng {passRequirement}/{totalQuestions} câu. {practice ? "Thi thử được làm đủ đề, không tính thành tích." : "Sai 3 câu sẽ dừng bài thi."}</span>
      </div>
    </ExclusiveFullscreenOverlay>
  );
};
