// Disposable device history. No changes to the save schema or promotion records.
const prefix = "ql2.exam.recent.";
const memory = new Map<string, string[]>();

export function recentExamIds(playerId: string): string[] {
  const ids = memory.get(playerId);
  if (ids) return ids;
  try {
    const value: unknown = JSON.parse(localStorage.getItem(prefix + playerId) ?? "[]");
    return Array.isArray(value) ? value.filter(id => typeof id === "string").slice(-100) : [];
  } catch {
    return [];
  }
}

export function rememberExam(playerId: string, ids: string[]) {
  const next = [...recentExamIds(playerId), ...ids].slice(-100);
  memory.set(playerId, next);
  try {
    localStorage.setItem(prefix + playerId, JSON.stringify(next));
  } catch {
    // Continue avoiding repeats in memory when browser storage is unavailable.
  }
}
