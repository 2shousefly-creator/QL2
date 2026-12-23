import { gameConfig } from "../game/config";
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AlertTriangle, ArrowRight, BookOpen, Check, CheckCircle2, Clock, Pause, Target, X, XCircle } from "lucide-react";
import type { RankStep } from "../game/types";
import { RANK_FAMILIES } from "../game/rankFamilies";
import { RankBadge } from "./RankBadge";
import { EXAM_SIZE as totalQuestions, PASS_MARK as passRequirement, generateExamQuestions, type ShuffledExamQuestion } from "../game/questionCatalog";
import { soundManager } from "../game/audio";
import { AppModal, ConfirmationDialog, ExclusiveFullscreenOverlay, ModalActions, ModalButton, OverlayBody, OverlayFooter, OverlayHeader, ResultHero } from "./overlay/AppOverlay";
import { rememberExam, recentExamIds } from "../storage/examHistory";
import "../styles/promotion-exam.css";

const earlyFailThreshold = totalQuestions - passRequirement + 1;
const durationMs = gameConfig.majorPromotionChallengeMs;
const feedbackMs = 3000;
const levelNames = { easy: "Dễ", medium: "Trung bình", hard: "Khó" };
const optionLabels = ["A", "B", "C", "D"];

type PromotionChallengeProps = {
  playerId: string;
  practice: boolean;
  reducedMotion: boolean;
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
  reducedMotion,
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
  const feedbackUntil = useRef(0);
  const questionArea = useRef<HTMLDivElement>(null);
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
  const title = practice ? "Thi thử sát hạch" : "Sát hạch thăng quân hàm";
  const clock = [Math.floor(remainingSeconds / 60), remainingSeconds % 60]
    .map(value => String(value).padStart(2, "0")).join(":");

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

  // Reset only the scrollable card, keeping the clock and progress strip in place.
  useLayoutEffect(() => {
    if (questionArea.current) questionArea.current.scrollTop = 0;
  }, [currentQ]);

  // Count active thinking time only, preserving fractions across questions.
  useLayoutEffect(() => {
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
    if (runningSince.current === null || isLocked || ended.current || showExitConfirm) return;
    const ms = readTime();
    timeLeft.current = ms;
    runningSince.current = null;
    setRemainingMs(ms);
    if (!ms) return finish();
    feedbackUntil.current = performance.now() + feedbackMs;
    soundManager.playClick();
    soundManager.triggerHaptic(index === currentQ.correctIndex ? "light" : "medium");
    setAnswers([...answers, index]);
  };

  useEffect(() => {
    if (!isLocked || outcome || showExitConfirm) return;
    // Dismissing the exit dialog must not restart the feedback period.
    const timer = window.setTimeout(() => {
      if (ended.current || hasHandledExitRef.current) return;
      if (isLast) finish();
      else setCurrentIndex(currentIndex + 1);
    }, Math.max(0, feedbackUntil.current - performance.now()));
    return () => window.clearTimeout(timer);
  }, [currentIndex, isLocked, isLast, outcome, showExitConfirm]);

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
      ariaLabel={title}
      className="promotion-exam"
      data-reduced-motion={reducedMotion}
      style={{ "--exam-feedback": `${feedbackMs}ms` } as React.CSSProperties}
    >
      <div className="exam-frame" hidden={!!outcome}>
        <header className="exam-header">
          <RankBadge badge={RANK_FAMILIES[nextRank.rankIndex].badge} size={56} />
          <div>
            <h1>{title}</h1>
            <div className="exam-ranks">
              {currentRank.rankIndex !== nextRank.rankIndex && (
                <>
                  <span>{currentRank.displayName}</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </>
              )}
              <strong>{nextRank.displayName}</strong>
            </div>
          </div>
          <button
            type="button"
            className="exam-close"
            onClick={() => {
              soundManager.playClick();
              setShowExitConfirm(true);
            }}
            aria-label="Thoát sát hạch"
          >
            <X size={20} />
          </button>
        </header>

        <section className="exam-progress" aria-label="Tiến độ sát hạch">
          <div className="exam-stats">
            <span className="exam-position">Câu {currentIndex + 1} <small>/ {totalQuestions}</small></span>
            <span className="exam-score" aria-label={`${correctCount} đúng, ${wrongCount} sai`}>
              <span className="exam-right"><CheckCircle2 size={16} />{correctCount}</span>
              <span className="exam-wrong"><XCircle size={16} />{wrongCount}</span>
            </span>
            <span className="exam-clock" role="timer" data-urgent={remainingSeconds <= 15}
              aria-label={`Còn ${remainingSeconds} giây${isLocked ? ", tạm dừng" : ""}`}>
              {isLocked ? <Pause size={16} fill="currentColor" /> : <Clock size={16} />}
              {clock}
            </span>
          </div>
          <div className="exam-steps" aria-hidden="true">
            {questions.map((question, i) => (
              <span key={question.originalId} data-step={answers[i] !== undefined
                ? answers[i] === question.correctIndex ? "correct" : "wrong"
                : i === currentIndex ? "active" : "pending"} />
            ))}
          </div>
        </section>

        <div className="exam-body" ref={questionArea}>
          {currentQ && (
            <section key={currentQ.originalId} className="exam-card" aria-labelledby="exam-prompt"
              data-locked={isLocked} data-leaving={isLocked && !isLast && !showExitConfirm}>
              <div className="exam-question">
                <div className="exam-meta">
                  <span><BookOpen size={16} aria-hidden="true" />{currentQ.category}</span>
                  <span className="exam-level" data-level={currentQ.level}>
                    <i aria-hidden="true"><b /><b /><b /></i>
                    {levelNames[currentQ.level]}
                  </span>
                </div>
                <h2 id="exam-prompt" aria-live="polite" aria-atomic="true">
                  <span className="sr-only">Câu {currentIndex + 1}. </span>{currentQ.question}
                </h2>
              </div>
              <div className="exam-options">
                {currentQ.answers.map((text, index) => {
                  const correct = isLocked && index === currentQ.correctIndex;
                  const selected = selectedAnswer === index;
                  return (
                    <button key={index} type="button" className="exam-option"
                      data-result={correct ? "correct" : selected ? "wrong" : undefined}
                      disabled={isLocked || showExitConfirm}
                      onClick={() => handleSelectOption(index)}>
                      <span className="exam-letter">{optionLabels[index]}</span>
                      <span>{text}</span>
                      {correct ? <Check aria-label="Đúng" /> : selected ? <X aria-label="Sai" /> : null}
                    </button>
                  );
                })}
              </div>
              <span className="sr-only" role="status">
                {isLocked && (selectedAnswer === currentQ.correctIndex
                  ? "Chính xác." : `Chưa đúng. Đáp án ${optionLabels[currentQ.correctIndex]}.`)}
              </span>
            </section>
          )}
          <p className="exam-goal">
            <Target size={15} aria-hidden="true" />
            Cần đúng {passRequirement}/{totalQuestions} câu · {practice ? "Không tính thành tích" : `Dừng khi sai ${earlyFailThreshold} câu`}
          </p>
        </div>
      </div>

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
            <p className="modal-section text-xs sm:text-sm text-[var(--modal-text)] font-medium leading-relaxed">
              {remainingMs === 0 && "Hết giờ. "}
              {practice ? "Thi thử không ảnh hưởng đến quân hàm và thành tích."
                : outcome === "pass" ? "Chúc mừng đồng chí đã vượt qua kỳ sát hạch!"
                : earlyFail ? `Bài thi dừng sau ${earlyFailThreshold} câu sai.`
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
    </ExclusiveFullscreenOverlay>
  );
};
