import React from "react";
import { Radio } from "lucide-react";
import type { ResolvedNodeArt, PickedActionCategory } from "./storyArt";
import { resolvePickedActionArt } from "./storyArt";
import type { StoryNode } from "./storyTypes";

interface StoryComicPanelProps {
  node: StoryNode;
  art: ResolvedNodeArt;
  speakerLabel?: string;
  speakerColor?: string;
  speakerRegion?: string;
  speakerInitials?: string;
}

function MoodAtmosphereSvg({ mood, variant }: { mood?: StoryNode["mood"]; variant: StoryNode["type"] }) {
  if (variant === "dispatch") {
    return (
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none"
        viewBox="0 0 600 90"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <g stroke="#fbbf24" strokeOpacity="0.14" strokeWidth="1">
          <line x1="0" y1="22" x2="600" y2="22" />
          <line x1="0" y1="45" x2="600" y2="45" />
          <line x1="0" y1="68" x2="600" y2="68" />
        </g>
        <path
          d="M0,45 L180,45 L196,24 L212,68 L228,32 L244,58 L260,45 L390,45 L404,18 L420,72 L436,28 L450,55 L465,45 L600,45"
          fill="none"
          stroke="#fbbf24"
          strokeOpacity="0.38"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (variant === "choice") {
    return (
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none"
        viewBox="0 0 640 120"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <g stroke="#fbbf24" strokeOpacity="0.35" strokeWidth="1.6" fill="none">
          <polyline points="14,30 14,14 34,14" />
          <polyline points="606,14 626,14 626,30" />
          <polyline points="14,90 14,106 34,106" />
          <polyline points="606,106 626,106 626,90" />
        </g>
        <g stroke="#f59e0b" strokeOpacity="0.24" strokeWidth="1.2" fill="none">
          <circle cx="585" cy="36" r="14" strokeDasharray="4 3" />
          <line x1="566" y1="36" x2="604" y2="36" />
          <line x1="585" y1="17" x2="585" y2="55" />
        </g>
      </svg>
    );
  }

  if (variant === "ending") {
    return (
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none"
        viewBox="0 0 640 180"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <rect
          x="10"
          y="10"
          width="620"
          height="160"
          rx="10"
          fill="none"
          stroke="#fbbf24"
          strokeOpacity="0.36"
          strokeWidth="1.5"
        />
        <g stroke="#fde68a" strokeOpacity="0.45" strokeWidth="2" fill="none">
          <polyline points="10,32 10,10 38,10" />
          <polyline points="602,10 630,10 630,32" />
          <polyline points="10,148 10,170 38,170" />
          <polyline points="602,170 630,170 630,148" />
        </g>
      </svg>
    );
  }

  if (mood === "urgent") {
    return (
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none"
        viewBox="0 0 640 140"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <g stroke="#fda4af" strokeOpacity="0.24" strokeWidth="1.4" strokeLinecap="round">
          <line x1="0" y1="14" x2="96" y2="42" />
          <line x1="0" y1="54" x2="72" y2="66" />
          <line x1="640" y1="14" x2="544" y2="42" />
          <line x2="568" y2="66" x1="640" y1="54" />
          <line x1="640" y1="118" x2="555" y2="96" />
        </g>
      </svg>
    );
  }

  if (mood === "somber") {
    return (
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none"
        viewBox="0 0 640 140"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <g stroke="#cbd5e1" strokeOpacity="0.18" strokeWidth="1.1" strokeLinecap="round">
          <line x1="70" y1="8" x2="48" y2="52" />
          <line x1="190" y1="22" x2="168" y2="74" />
          <line x1="340" y1="10" x2="318" y2="60" />
          <line x1="490" y1="26" x2="468" y2="82" />
          <line x1="590" y1="14" x2="568" y2="64" />
        </g>
      </svg>
    );
  }

  if (mood === "warm") {
    return (
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none"
        viewBox="0 0 640 140"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <polygon points="480,0 640,0 640,115 390,140" fill="#fde68a" fillOpacity="0.08" />
        <g fill="#fef3c7" fillOpacity="0.32">
          <circle cx="515" cy="34" r="1.8" />
          <circle cx="560" cy="58" r="1.4" />
          <circle cx="468" cy="64" r="1.5" />
        </g>
      </svg>
    );
  }

  return (
    <svg
      className="absolute inset-0 w-full h-full pointer-events-none"
      viewBox="0 0 640 140"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <g stroke="#94a3b8" strokeOpacity="0.22" strokeWidth="1.3" fill="none">
        <polyline points="12,26 12,12 28,12" />
        <polyline points="612,12 628,12 628,26" />
      </g>
    </svg>
  );
}

function PickedCategoryIcon({ category, accentHex }: { category: PickedActionCategory; accentHex: string }) {
  return (
    <svg viewBox="0 0 36 36" className="w-7 h-7 shrink-0" aria-hidden="true">
      <rect
        x="1.5"
        y="1.5"
        width="33"
        height="33"
        rx="8"
        fill="#020617"
        stroke={accentHex}
        strokeOpacity="0.65"
        strokeWidth="1.5"
      />
      {category === "radio" && (
        <g stroke={accentHex} strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="6,19 12,19 15,11 19,25 23,14 26,19 30,19" />
        </g>
      )}
      {category === "rescue" && (
        <g fill={accentHex}>
          <rect x="15.5" y="9" width="5" height="18" rx="1.2" />
          <rect x="9" y="15.5" width="18" height="5" rx="1.2" />
        </g>
      )}
      {category === "protect" && (
        <path
          d="M18,7 L27,11 L27,18 C27,23.5 23.2,27.6 18,29.5 C12.8,27.6 9,23.5 9,18 L9,11 Z"
          fill={accentHex}
          fillOpacity="0.22"
          stroke={accentHex}
          strokeWidth="1.8"
        />
      )}
      {category === "inspect" && (
        <g stroke={accentHex} strokeWidth="1.8" fill="none" strokeLinecap="round">
          <circle cx="16" cy="16" r="6.5" />
          <line x1="21" y1="21" x2="27" y2="27" />
        </g>
      )}
      {category === "stealth" && (
        <g stroke={accentHex} strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M8,18 C11,12.5 25,12.5 28,18 C25,23.5 11,23.5 8,18 Z" />
          <circle cx="18" cy="18" r="2.6" fill={accentHex} />
        </g>
      )}
      {category === "advance" && (
        <g stroke={accentHex} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <line x1="9" y1="18" x2="26" y2="18" />
          <polyline points="20,12 26,18 20,24" />
        </g>
      )}
      {category === "speak" && (
        <g stroke={accentHex} strokeWidth="1.8" fill={accentHex} fillOpacity="0.18" strokeLinejoin="round">
          <path d="M9,11 H27 V22 H16 L11,26 V22 H9 Z" />
        </g>
      )}
      {category === "command" && (
        <polygon
          points="18,8 20.6,14.2 27.4,14.8 22.2,19.3 23.8,26 18,22.4 12.2,26 13.8,19.3 8.6,14.8 15.4,14.2"
          fill={accentHex}
          fillOpacity="0.28"
          stroke={accentHex}
          strokeWidth="1.6"
        />
      )}
    </svg>
  );
}

export const StoryPickedVisual: React.FC<{ label: string }> = ({ label }) => {
  const pickedArt = resolvePickedActionArt(label);
  return (
    <div className="max-w-[88%] rounded-xl bg-emerald-950/45 border border-emerald-500/45 px-2.5 py-2 flex items-center gap-2.5 shadow-md">
      <PickedCategoryIcon category={pickedArt.category} accentHex={pickedArt.accentHex} />
      <p className="text-[9.5px] font-semibold leading-snug text-emerald-100">{label}</p>
    </div>
  );
};

export const StoryComicPanel: React.FC<StoryComicPanelProps> = ({
  node,
  art,
  speakerLabel = "Nhân vật",
  speakerColor = "#94a3b8",
  speakerRegion,
  speakerInitials = "QL",
}) => {
  if (node.type === "dialogue") {
    return (
      <div className="relative h-[80px] sm:h-[96px] w-full overflow-hidden bg-slate-950 border-b border-slate-800/80">
        <img
          src={art.sceneSrc}
          alt=""
          loading="eager"
          decoding="async"
          className={`w-full h-full object-cover ${art.framingClass} opacity-75`}
        />
        <div className={`absolute inset-0 bg-gradient-to-t ${art.moodOverlayClass}`} />
        <MoodAtmosphereSvg mood={node.mood} variant="dialogue" />
        <div className="absolute inset-x-0 bottom-0 p-2 sm:p-2.5 flex items-end gap-2.5">
          {art.charSrc ? (
            <img
              src={art.charSrc}
              alt={speakerLabel}
              loading="eager"
              decoding="async"
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl object-cover object-top border-2 shadow-xl shrink-0 bg-slate-900"
              style={{ borderColor: speakerColor }}
            />
          ) : (
            <div
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl shrink-0 flex items-center justify-center font-black text-xs text-slate-950 shadow-xl border-2 border-slate-900"
              style={{ backgroundColor: speakerColor }}
            >
              {speakerInitials}
            </div>
          )}
          <div className="min-w-0 flex-1 drop-shadow pb-0.5">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span
                className="text-[11px] font-extrabold tracking-tight bg-slate-950/80 px-2 py-0.5 rounded-md border border-slate-700/75"
                style={{ color: speakerColor }}
              >
                {speakerLabel}
              </span>
              {speakerRegion && (
                <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-slate-950/80 border border-slate-700/80 text-slate-300 font-semibold">
                  {speakerRegion}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (node.type === "dispatch") {
    return (
      <div className="relative h-[64px] sm:h-[76px] w-full overflow-hidden border-b border-amber-500/35 bg-slate-950">
        <img
          src={art.sceneSrc}
          alt=""
          loading="eager"
          decoding="async"
          className={`w-full h-full object-cover ${art.framingClass} opacity-65`}
        />
        <div className={`absolute inset-0 bg-gradient-to-t ${art.moodOverlayClass}`} />
        <MoodAtmosphereSvg mood={node.mood} variant="dispatch" />
        <div className="absolute inset-x-0 bottom-0 p-2 flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-slate-950/85 border border-amber-500/45 text-amber-300 text-[9px] font-bold tracking-wider font-mono">
            <Radio className="w-3 h-3" />
            <span>CÔNG ĐIỆN / VÔ TUYẾN</span>
          </div>
        </div>
      </div>
    );
  }

  if (node.type === "choice") {
    return (
      <div className="relative h-[92px] sm:h-[116px] w-full overflow-hidden bg-slate-950 border-b border-amber-500/30">
        <img
          src={art.sceneSrc}
          alt=""
          loading="eager"
          decoding="async"
          className={`w-full h-full object-cover ${art.framingClass}`}
        />
        <div className={`absolute inset-0 bg-gradient-to-t ${art.moodOverlayClass}`} />
        <MoodAtmosphereSvg mood={node.mood} variant="choice" />
      </div>
    );
  }

  const isEnding = node.type === "ending";
  return (
    <div
      className={`relative w-full overflow-hidden bg-slate-950 border-b border-slate-800/70 ${
        isEnding ? "h-[144px] sm:h-[176px]" : "h-[108px] sm:h-[136px]"
      }`}
    >
      <img
        src={art.sceneSrc}
        alt=""
        loading="eager"
        decoding="async"
        className={`w-full h-full object-cover ${art.framingClass}`}
      />
      <div className={`absolute inset-0 bg-gradient-to-t ${art.moodOverlayClass}`} />
      <MoodAtmosphereSvg mood={node.mood} variant={isEnding ? "ending" : "narration"} />
      {isEnding && (
        <div className="absolute inset-x-0 bottom-0 p-2.5 sm:p-3 flex items-center">
          <span className="text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded border text-amber-300 bg-slate-950/85 border-amber-500/50">
            KẾT CỤC CHIẾN DỊCH
          </span>
        </div>
      )}
    </div>
  );
};
