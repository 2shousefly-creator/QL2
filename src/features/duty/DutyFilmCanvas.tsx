import React, { useEffect, useRef, useState } from "react";
import { Clapperboard, Shirt } from "lucide-react";
import type { DutyFilmSpec } from "./dutyFilmCatalog";
import { getDutyUniformStyle } from "./three/DutyUniformSync";
import { mountDutyThreeScene, type DutyThreeSceneHandle } from "./three/DutyThreeScene";

class DutyBoundary extends React.Component<
  { fallback: React.ReactNode; onFailure(): void; children: React.ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFailure();
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export const DutyFilmCanvas: React.FC<{
  spec: DutyFilmSpec;
  filmKey: string;
  startedAt: number;
  durationMs: number;
  reducedMotion: boolean;
}> = ({ spec, filmKey, startedAt, durationMs, reducedMotion }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<DutyThreeSceneHandle | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const [failed, setFailed] = useState(false);

  const initialRef = useRef({ spec, filmKey, reducedMotion });
  initialRef.current = { spec, filmKey, reducedMotion };

  useEffect(() => {
    if (failed) return;
    const container = mountRef.current;
    if (!container) return;

    const handle = mountDutyThreeScene(
      container,
      initialRef.current.spec,
      initialRef.current.filmKey,
      initialRef.current.reducedMotion,
      () => setFailed(true)
    );
    sceneRef.current = handle;

    return () => {
      sceneRef.current = null;
      handle.dispose();
    };
  }, [failed]);

  useEffect(() => {
    sceneRef.current?.updateSpec(spec, filmKey, reducedMotion);
  }, [spec, filmKey, reducedMotion]);

  // Smooth RAF progress bar for the 30s film clip without React re-renders
  useEffect(() => {
    let raf = 0;
    const updateProgress = () => {
      if (progressBarRef.current) {
        const elapsed = Math.max(0, Date.now() - startedAt);
        const pct = Math.min(100, (elapsed / Math.max(1, durationMs)) * 100);
        progressBarRef.current.style.width = `${pct}%`;
      }
      raf = requestAnimationFrame(updateProgress);
    };
    raf = requestAnimationFrame(updateProgress);
    return () => cancelAnimationFrame(raf);
  }, [startedAt, durationMs]);

  const uniformStyle = getDutyUniformStyle(spec.familyId);

  const fallback = (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-slate-950/90 p-4 text-center text-xs text-slate-300">
      <Clapperboard className="h-6 w-6 text-amber-300" />
      <p className="font-bold text-slate-100">{spec.sceneTitle}</p>
      <p className="text-[11px] text-slate-400">{spec.activityText}</p>
    </div>
  );

  return (
    <div className="duty-film-stage relative h-full w-full overflow-hidden rounded-2xl border border-amber-400/25 bg-slate-950 shadow-[0_8px_28px_rgba(0,0,0,0.55)]">
      {failed ? (
        fallback
      ) : (
        <DutyBoundary fallback={fallback} onFailure={() => setFailed(true)}>
          <div ref={mountRef} className="h-full w-full" />
        </DutyBoundary>
      )}

      {/* Subtle cinema HUD overlay */}
      <div className="pointer-events-none absolute inset-x-2.5 top-2 z-10 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-slate-950/70 px-2.5 py-0.5 text-[10px] font-bold text-amber-200 backdrop-blur-xs">
          <Clapperboard className="h-3 w-3 text-amber-300" />
          <span className="truncate max-w-[175px]">{spec.sceneTitle}</span>
        </span>
        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/25 bg-slate-950/70 px-2 py-0.5 text-[9.5px] font-semibold text-emerald-200 backdrop-blur-xs">
          <Shirt className="h-2.5 w-2.5 text-emerald-300" />
          <span className="truncate max-w-[115px]">{uniformStyle.label}</span>
        </span>
      </div>

      {/* Slim 30s live progress indicator */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-1 bg-slate-950/75">
        <div
          ref={progressBarRef}
          className="h-full bg-gradient-to-r from-amber-400 via-yellow-300 to-emerald-400 transition-none"
          style={{ width: "0%" }}
        />
      </div>
    </div>
  );
};
