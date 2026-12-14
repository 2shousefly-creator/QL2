import type { Stats } from './engine';
import { isGameWriter } from '../../../storage/gameWriter';

export const KEY = 'quan_lo_kien_thiet_v1';
const numbers = {
  bestScore: 0,
  bestFloor: 0,
  bestCombo: 0,
  totalGames: 0,
  totalFloors: 0,
  totalPerfects: 0,
  spotless: 0,
  attempts: 0,
  runFloors: 0,
  runPerfects: 0,
};
type Counters = typeof numbers;
export const achievements: readonly [string, string, keyof Counters, number][] = [
  ['brick', 'Viên gạch đầu tiên', 'bestFloor', 1],
  ['rookie', 'Thợ xây tập sự', 'bestFloor', 10],
  ['engineer', 'Công binh lành nghề', 'bestFloor', 25],
  ['architect', 'Kiến trúc sư', 'bestFloor', 50],
  ['cloud', 'Chạm tới tầng mây', 'bestFloor', 100],
  ['gold', 'Bàn tay vàng', 'bestCombo', 5],
  ['precise', 'Chính xác tuyệt đối', 'bestCombo', 10],
  ['solid', 'Vững như bàn thạch', 'spotless', 30],
  ['builder', 'Người kiến thiết', 'totalFloors', 1000],
  ['legend', 'Huyền thoại xây dựng', 'bestFloor', 150],
];
export function initial() {
  return { ...numbers, version: 1, sound: true, vibration: true, tutorial: false, unlocked: [] as string[] };
}
export type Profile = ReturnType<typeof initial>;
export function readProfile() {
  const p = initial();
  try {
    const raw = localStorage.getItem(KEY);
    if (raw !== null) {
      const value = JSON.parse(raw);
      if (value.version !== 1) throw Error();
      for (const k of Object.keys(numbers) as (keyof Counters)[]) {
        if (value[k] == null) continue;
        if (!Number.isSafeInteger(value[k]) || value[k] < 0) throw Error();
        p[k] = value[k];
      }
      for (const k of ['sound', 'vibration', 'tutorial'] as const)
        if (typeof value[k] === 'boolean') p[k] = value[k];
      if (Array.isArray(value.unlocked))
        p.unlocked = value.unlocked.filter((id: unknown) => typeof id === 'string');
    }
    return { profile: p, writable: isGameWriter() };
  } catch {
    return { profile: initial(), writable: false };
  }
}
export function save(p: Profile) {
  try {
    if (!isGameWriter()) return false;
    localStorage.setItem(KEY, JSON.stringify(p));
    return true;
  } catch {
    return false;
  }
}
export const begin = (p: Profile): Profile => ({
  ...p,
  totalGames: p.totalGames + 1,
  attempts: 0,
  runFloors: 0,
  runPerfects: 0,
});

// Commit each contact once, including the last one, independently of the result view.
export function checkpoint(p: Profile, game: number, s: Stats): Profile {
  if (game !== p.totalGames || s.attempts <= p.attempts) return p;
  const next = {
    ...p,
    bestScore: Math.max(p.bestScore, s.score),
    bestFloor: Math.max(p.bestFloor, s.floors),
    bestCombo: Math.max(p.bestCombo, s.bestCombo),
    spotless: Math.max(p.spotless, s.spotless),
    totalFloors: p.totalFloors + s.floors - p.runFloors,
    totalPerfects: p.totalPerfects + s.perfects - p.runPerfects,
    attempts: s.attempts,
    runFloors: s.floors,
    runPerfects: s.perfects,
    unlocked: [...p.unlocked],
  };
  for (const [id, , key, threshold] of achievements)
    if (next[key] >= threshold && !next.unlocked.includes(id)) next.unlocked.push(id);
  return next;
}
