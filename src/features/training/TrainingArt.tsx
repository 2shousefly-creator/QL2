import type { TrainingGameId } from "../../game/types";

const symbols = {
  march_rhythm: (
    <>
      <path d="M24 4 8 49m28-45-5 45M48 4l5 45M60 4l16 45" opacity=".38" />
      <path d="M4 42h76" strokeWidth="3" />
      <g fill="currentColor">
        <rect x="21" y="15" width="12" height="4" rx="2" />
        <rect x="36" y="35" width="12" height="4" rx="2" />
        <rect x="52" y="7" width="10" height="4" rx="2" />
        <rect x="55" y="23" width="12" height="4" rx="2" />
      </g>
      <path d="M39 17h6v20h-6z" fill="currentColor" opacity=".36" />
    </>
  ),
  signal_command: (
    <>
      <path d="M3 25h9l5-12 6 26 5-14h8m16 0h8l4-12 6 26 5-14h6" opacity=".6" />
      <rect x="25" y="6" width="15" height="15" rx="4" fill="currentColor" />
      <rect x="45" y="6" width="15" height="15" rx="4" />
      <rect x="25" y="29" width="15" height="15" rx="4" />
      <rect x="45" y="29" width="15" height="15" rx="4" fill="currentColor" opacity=".55" />
    </>
  ),
  formation_assembly: (
    <>
      <path d="m6 28 36-19 36 19-36 19zM18 22l36 19M30 16l36 19M66 22 30 41M54 16 18 35" opacity=".45" />
      {[30, 54, 42].map(x => (
        <g key={x} transform={`translate(${x} ${x === 42 ? 31 : 13})`}>
          <path d="m-10 0 10-5 10 5v9L0 14l-10-5z" fill="currentColor" fillOpacity=".2" />
          <path d="m-10 0 10-5 10 5L0 5z" fill="currentColor" />
          <path d="M0 5v9" />
        </g>
      ))}
    </>
  ),
  radar_tracking: (
    <>
      <circle cx="42" cy="26" r="22" />
      <circle cx="42" cy="26" r="13" opacity=".6" />
      <path d="M42 1v50M14 26h56" opacity=".45" />
      <path d="M42 26V4a22 22 0 0 1 20 13z" fill="currentColor" opacity=".28" />
      <path d="M42 26 62 17" />
      <circle cx="54" cy="14" r="2.5" fill="currentColor" />
      <circle cx="33" cy="33" r="2" fill="currentColor" />
    </>
  ),
  gomoku_infinite: (
    <>
      <path d="M34 3v46M50 3v46M19 18h46M19 34h46" opacity=".45" />
      <g strokeWidth="3">
        <path d="m22 6 8 8m-8 0 8-8m8 16 8 8m-8 0 8-8m8 16 8 8m-8 0 8-8" />
        <circle cx="26" cy="42" r="5" opacity=".7" />
        <circle cx="58" cy="10" r="5" opacity=".7" />
      </g>
    </>
  ),
  shooting_range: (
    <>
      <circle cx="42" cy="26" r="20" strokeWidth="3" />
      <circle cx="42" cy="26" r="12" opacity=".65" />
      <circle cx="42" cy="26" r="4" fill="currentColor" />
      <path d="M42 1v17m0 16v17M13 26h20m18 0h20" />
      <path d="M18 7V3h6m36 0h6v4M18 45v4h6m36 0h6v-4" opacity=".5" />
    </>
  ),
} satisfies Record<TrainingGameId, React.ReactNode>;

export function TrainingArt({ gameId }: { gameId: TrainingGameId }) {
  return (
    <svg className="drill-art" viewBox="0 0 84 52" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {symbols[gameId]}
    </svg>
  );
}
