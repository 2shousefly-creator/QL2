import { useEffect, useState } from "react";
import type { RankStep } from "./types";
import {
  ActivityTickerBag,
  DEFAULT_ACTIVITY_POOL,
  resolveRankActivityPool,
} from "./rankActivityCatalog";

export const DUTY_DURATION_MS = 30_000;
const FALLBACK_ACTIVITY_TEXT = "Đang thực hiện nhiệm vụ được giao";

export type CurrentRankDutySnapshot = {
  rankKey: string;
  text: string;
  sequence: number;
  startedAt: number;
  durationMs: number;
};

type DutyStoreState = {
  rankKey: string;
  bag: ActivityTickerBag;
  text: string;
  sequence: number;
  startedAt: number;
  remainingMs: number;
  lastResumedAt: number | null;
};

const listeners = new Set<() => void>();
let storeState: DutyStoreState | null = null;
let rotationTimer: ReturnType<typeof setTimeout> | null = null;
let visibilityBound = false;

export function buildRankActivityKey(rank: RankStep, progress = 0): string {
  const tierBucket = progress >= 1 ? 3 : progress >= 0.75 ? 2 : progress >= 0.5 ? 1 : 0;
  return `${rank.familyId}:${tierBucket}:${rank.rankIndex}`;
}

function isTabVisible(): boolean {
  return typeof document === "undefined" || document.visibilityState === "visible";
}

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

function clearRotationTimer() {
  if (rotationTimer !== null) {
    clearTimeout(rotationTimer);
    rotationTimer = null;
  }
}

function scheduleNextRotation() {
  clearRotationTimer();
  if (!storeState || listeners.size === 0 || !isTabVisible()) return;
  const delay = Math.max(250, storeState.remainingMs);
  storeState.lastResumedAt = Date.now();
  rotationTimer = setTimeout(() => {
    rotationTimer = null;
    if (!storeState || !isTabVisible()) return;
    const now = Date.now();
    storeState.text = storeState.bag.next() || FALLBACK_ACTIVITY_TEXT;
    storeState.sequence += 1;
    storeState.startedAt = now;
    storeState.remainingMs = DUTY_DURATION_MS;
    storeState.lastResumedAt = now;
    notifyListeners();
    scheduleNextRotation();
  }, delay);
}

function ensureVisibilityBinding() {
  if (visibilityBound || typeof document === "undefined") return;
  visibilityBound = true;
  document.addEventListener("visibilitychange", () => {
    if (!storeState) return;
    const now = Date.now();
    if (document.visibilityState === "visible") {
      // Shift startedAt slightly if we paused mid-duty so countdown bar stays smooth
      storeState.startedAt = now - (DUTY_DURATION_MS - storeState.remainingMs);
      scheduleNextRotation();
    } else {
      if (storeState.lastResumedAt !== null) {
        const elapsed = Math.max(0, now - storeState.lastResumedAt);
        storeState.remainingMs = Math.max(0, storeState.remainingMs - elapsed);
        storeState.lastResumedAt = null;
      }
      clearRotationTimer();
    }
  });
}

function ensureStoreForRank(rank: RankStep, progress = 0): DutyStoreState {
  const rankKey = buildRankActivityKey(rank, progress);
  if (storeState && storeState.rankKey === rankKey) {
    return storeState;
  }

  const { regular, prep } = resolveRankActivityPool(rank, progress);
  const pool = regular.length > 0 ? regular : DEFAULT_ACTIVITY_POOL;
  const bag = new ActivityTickerBag(pool, prep);
  const now = Date.now();
  const nextSeq = storeState ? storeState.sequence + 1 : 1;

  storeState = {
    rankKey,
    bag,
    text: bag.next() || FALLBACK_ACTIVITY_TEXT,
    sequence: nextSeq,
    startedAt: now,
    remainingMs: DUTY_DURATION_MS,
    lastResumedAt: isTabVisible() ? now : null,
  };

  if (listeners.size > 0) {
    scheduleNextRotation();
  }
  return storeState;
}

function toSnapshot(state: DutyStoreState): CurrentRankDutySnapshot {
  return {
    rankKey: state.rankKey,
    text: state.text,
    sequence: state.sequence,
    startedAt: state.startedAt,
    durationMs: DUTY_DURATION_MS,
  };
}

export function getCurrentRankDutySnapshot(rank: RankStep, progress = 0): CurrentRankDutySnapshot {
  return toSnapshot(ensureStoreForRank(rank, progress));
}

export function useCurrentRankDuty(rank: RankStep, progress = 0): CurrentRankDutySnapshot {
  const rankKey = buildRankActivityKey(rank, progress);
  const [snapshot, setSnapshot] = useState<CurrentRankDutySnapshot>(() =>
    getCurrentRankDutySnapshot(rank, progress)
  );

  useEffect(() => {
    ensureVisibilityBinding();
    const current = ensureStoreForRank(rank, progress);
    setSnapshot(toSnapshot(current));

    const handleUpdate = () => {
      if (storeState) {
        setSnapshot(toSnapshot(storeState));
      }
    };

    listeners.add(handleUpdate);
    scheduleNextRotation();

    return () => {
      listeners.delete(handleUpdate);
      if (listeners.size === 0) {
        if (storeState && storeState.lastResumedAt !== null) {
          const elapsed = Math.max(0, Date.now() - storeState.lastResumedAt);
          storeState.remainingMs = Math.max(0, storeState.remainingMs - elapsed);
          storeState.lastResumedAt = null;
        }
        clearRotationTimer();
      }
    };
  }, [rankKey]);

  return snapshot;
}
