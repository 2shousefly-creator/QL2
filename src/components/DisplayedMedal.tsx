import React from "react";
import { soundManager } from "../game/audio";
import {
  getMedalById,
  MEDAL_TIER_STYLES,
  type MedalDefinition,
} from "../game/medals/medalCatalog";

type DisplayedMedalProps = {
  medal: MedalDefinition;
  itemHeight: number;
  scale?: number;
  onSelectMedal?: (medal: MedalDefinition) => void;
};

type DisplayedMedalColumnProps = {
  medalIds: string[];
  badgeSize?: number;
  scale?: number;
  onSelectMedal?: (medal: MedalDefinition) => void;
  className?: string;
};

const formatMedalName = (name: string): { line1: string; line2?: string } => {
  const words = name.trim().split(/\s+/);
  if (words.length <= 2) return { line1: name };

  const mid = Math.ceil(words.length / 2);
  return {
    line1: words.slice(0, mid).join(" "),
    line2: words.slice(mid).join(" "),
  };
};

export const DisplayedMedal: React.FC<DisplayedMedalProps> = ({
  medal,
  itemHeight,
  scale = 1,
  onSelectMedal,
}) => {
  const formatted = formatMedalName(medal.name);
  const tierStyle = MEDAL_TIER_STYLES[medal.tier];
  const isCompact = scale <= 0.65;

  const content = (
    <>
      <div
        className={`${tierStyle.ribbonBg} border ${tierStyle.ribbonBorder} rounded-xs ${
          isCompact
            ? "px-1 h-[13px] sm:h-[15px] min-w-[22px]"
            : "px-1.5 h-6 sm:h-7 min-w-[44px]"
        } max-w-full w-auto inline-flex flex-col items-center justify-center shadow-md shadow-black/50`}
      >
        <span
          className={`block font-bold text-white text-center leading-[1.08] truncate select-none tracking-tight drop-shadow-sm ${
            isCompact
              ? "text-[4.4px] sm:text-[5px] max-w-[34px] sm:max-w-[42px]"
              : "text-[8px] sm:text-[9px] max-w-[70px] sm:max-w-[76px]"
          }`}
        >
          {formatted.line1}
        </span>
        {formatted.line2 && (
          <span
            className={`block font-bold text-white text-center leading-[1.08] truncate select-none tracking-tight drop-shadow-sm ${
              isCompact
                ? "text-[4.4px] sm:text-[5px] max-w-[34px] sm:max-w-[42px]"
                : "text-[8px] sm:text-[9px] max-w-[70px] sm:max-w-[76px]"
            }`}
          >
            {formatted.line2}
          </span>
        )}
      </div>

      <span
        className={`leading-none filter drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)] -mt-0.5 select-none ${
          isCompact ? "text-[16px] sm:text-[19px]" : "text-[32px] sm:text-[38px]"
        }`}
      >
        {medal.iconSymbol}
      </span>
    </>
  );

  const sharedClassName =
    "w-full flex flex-col items-center justify-center transition-transform hover:scale-110 active:scale-95 focus:outline-none group shrink-0";

  if (!onSelectMedal) {
    return (
      <div
        className={sharedClassName}
        style={{ height: `var(--rank-medal-item-height, ${itemHeight}px)` }}
        title={medal.name}
        aria-label={medal.name}
      >
        {content}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        soundManager.playClick();
        onSelectMedal(medal);
      }}
      className={`${sharedClassName} cursor-pointer`}
      style={{ height: `var(--rank-medal-item-height, ${itemHeight}px)` }}
      title={medal.name}
    >
      {content}
    </button>
  );
};

export const DisplayedMedalColumn: React.FC<DisplayedMedalColumnProps> = ({
  medalIds,
  badgeSize = 224,
  scale = 1,
  onSelectMedal,
  className = "",
}) => {
  const medals = medalIds
    .map((id) => getMedalById(id))
    .filter((medal): medal is MedalDefinition => Boolean(medal));

  if (medals.length === 0) return null;

  const itemHeight = badgeSize / 3;
  const isCompact = scale <= 0.65;

  return (
    <div
      className={`${isCompact ? "w-full" : "w-16 sm:w-22"} flex flex-col items-center justify-start z-20 shrink-0 ${className}`}
      style={{ height: `var(--rank-badge-size, ${badgeSize}px)` }}
    >
      {medals.map((medal) => (
        <DisplayedMedal
          key={medal.id}
          medal={medal}
          itemHeight={itemHeight}
          scale={scale}
          onSelectMedal={onSelectMedal}
        />
      ))}
    </div>
  );
};
