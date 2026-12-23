import { gameConfig } from "./config";

// Kept for older saves and update backups. Energy no longer affects progression.
export function getLocalDateString(timestampMs: number = Date.now()): string {
  const d = new Date(timestampMs);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** @deprecated Use the fixed passive rate. */
export function calculateMsToEarnTicksWithEnergy(_startEnergy: number, remTicks: number): number {
  return Math.ceil(Math.max(0, remTicks) / gameConfig.passiveXpTicksPerMs);
}
