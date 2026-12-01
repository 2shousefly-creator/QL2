import React, { useState, useEffect, useRef } from "react";
import { RankStep } from "../game/types";
import { useCurrentRankDuty } from "../game/dutyActivityStore";

interface RankActivityTickerProps {
  rank: RankStep;
  progress?: number;
  reducedMotion?: boolean;
  compact?: boolean;
  className?: string;
}

const RANK_KEYWORDS = [
  "Đại Nguyên Soái",
  "Tổng Tư Lệnh",
  "Nguyên Soái",
  "Thống Soái",
  "Thiếu Tướng",
  "Trung Tướng",
  "Thượng Tướng",
  "Đại Tướng",
  "Thiếu Tá",
  "Trung Tá",
  "Thượng Tá",
  "Đại Tá",
  "Thiếu Úy",
  "Trung Úy",
  "Thượng Úy",
  "Đại Úy",
  "Thượng Sĩ",
  "Trung Sĩ",
  "Hạ Sĩ",
  "Binh Nhất",
  "Binh Nhì",
  "Binh Bét",
  "Học Viên",
  "Sĩ quan cấp Tá",
  "Sĩ quan cấp Úy",
  "Sĩ quan cấp Tướng",
  "Sĩ quan",
  "Hạ sĩ quan",
  "tiểu đội trưởng",
  "trung đội trưởng",
  "đại đội trưởng",
  "tiểu đoàn trưởng",
  "trung đoàn trưởng",
  "lữ đoàn trưởng",
  "Chỉ Huy Tối Cao",
];

const sortedKeywords = [...RANK_KEYWORDS].sort((a, b) => b.length - a.length);
const keywordPattern = new RegExp(
  `(${sortedKeywords.map((k) => k.replace(/[-\/\\^$*+?.()|[\]{}]/g, "\\$&")).join("|")})`,
  "gi"
);

function renderHighlightedText(text: string): React.ReactNode {
  if (!text) return null;
  const parts = text.split(keywordPattern);

  return parts.map((part, index) => {
    const isKeyword = sortedKeywords.some((k) => k.toLowerCase() === part.toLowerCase());
    if (isKeyword) {
      return (
        <span key={index} className="theme-text-accent font-extrabold">
          {part}
        </span>
      );
    }
    return part;
  });
}

const FALLBACK_ACTIVITY_TEXT = "Đang thực hiện nhiệm vụ được giao";

export const RankActivityTicker: React.FC<RankActivityTickerProps> = ({
  rank,
  progress = 0,
  reducedMotion = false,
  compact = false,
  className = "",
}) => {
  const duty = useCurrentRankDuty(rank, progress);
  const [displayedText, setDisplayedText] = useState<string>(duty.text || FALLBACK_ACTIVITY_TEXT);
  const [animPhase, setAnimPhase] = useState<"enter" | "visible" | "exit">("visible");
  const prevRankKeyRef = useRef<string>(duty.rankKey);
  const prevSeqRef = useRef<number>(duty.sequence);

  useEffect(() => {
    const nextText = duty.text || FALLBACK_ACTIVITY_TEXT;
    if (duty.rankKey !== prevRankKeyRef.current) {
      prevRankKeyRef.current = duty.rankKey;
      prevSeqRef.current = duty.sequence;
      setDisplayedText(nextText);
      setAnimPhase("visible");
      return;
    }

    if (duty.sequence === prevSeqRef.current && nextText === displayedText) {
      return;
    }
    prevSeqRef.current = duty.sequence;

    if (reducedMotion) {
      setDisplayedText(nextText);
      setAnimPhase("visible");
      return;
    }

    setAnimPhase("exit");
    let enterTimer: ReturnType<typeof setTimeout> | null = null;
    const swapTimer = setTimeout(() => {
      setDisplayedText(nextText);
      setAnimPhase("enter");
      enterTimer = setTimeout(() => {
        setAnimPhase("visible");
      }, 40);
    }, 260);

    return () => {
      clearTimeout(swapTimer);
      if (enterTimer !== null) clearTimeout(enterTimer);
    };
  }, [duty.rankKey, duty.sequence, duty.text, reducedMotion]);

  const getTransitionStyle = () => {
    if (reducedMotion) {
      return "opacity-100 transition-opacity duration-300";
    }

    if (animPhase === "enter") {
      return "opacity-0 translate-y-1 transition-all duration-300 ease-out";
    }
    if (animPhase === "visible") {
      return "opacity-100 translate-y-0 transition-all duration-300 ease-out";
    }
    return "opacity-0 -translate-y-1 transition-all duration-260 ease-in";
  };

  const activeText = displayedText || FALLBACK_ACTIVITY_TEXT;

  return (
    <div
      aria-hidden="true"
      className={`rank-activity-ticker w-full ${
        compact ? "min-h-[18px] px-1 py-0.5" : "min-h-[30px] px-3 py-1"
      } flex items-center justify-center select-none ${className}`}
    >
      {/* Outer transition layer for enter/exit fade-slide */}
      <div className={`w-full flex items-center justify-center ${getTransitionStyle()}`}>
        {/* Row layer: items-start so dot stays aligned with line 1 of text */}
        <div
          className={`inline-flex items-start justify-center max-w-full text-center font-bold tracking-wide leading-snug drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] ${
            compact
              ? "gap-1.5 text-[8.8px] sm:text-[9.6px]"
              : "gap-2 text-[12.3px] sm:text-[13.6px]"
          }`}
        >
          <span
            className={`theme-active-dot rounded-full shrink-0 ${
              compact ? "w-1.5 h-1.5 mt-[0.38em]" : "w-2 h-2 mt-[0.38em]"
            } ${reducedMotion ? "" : "animate-pulse"}`}
          />

          {/* Grid Container for overlapping Base Text + Shimmer Overlay */}
          <div className="grid grid-cols-1 grid-rows-1 max-w-full min-w-0">
            {/* 1. Base Text Layer: Always 100% solid & visible with highlighted keywords */}
            <span className="col-start-1 row-start-1 text-slate-200 break-words text-center max-w-full block">
              {renderHighlightedText(activeText)}
            </span>

            {/* 2. Shimmer Overlay Layer: Gold sweep beam on top */}
            {!reducedMotion && (
              <span
                key={activeText}
                className="col-start-1 row-start-1 rank-activity-shimmer-overlay break-words text-center max-w-full pointer-events-none select-none block"
                aria-hidden="true"
              >
                {activeText}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
