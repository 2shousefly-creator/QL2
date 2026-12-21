export type DeckSize = { width: number; height: number };

// Logical canvas units. Keep even the widest deck inside the crane's full swing.
export const deckSizes: readonly DeckSize[] = [
  { width: 112, height: 52 },
  { width: 124, height: 66 },
  { width: 144, height: 62 },
  { width: 156, height: 56 },
  { width: 162, height: 70 },
];

export const rules = {
  width: 144,
  height: 62,
  foundationWidth: 162,
  collapseTime: 1.65,
  windHeightScale: 18, // Standard floors to reach about 63% of maximum exposure.
  windForceRatio: 0.055, // Peak side force relative to a standard deck's weight.
  maxWindShift: 26, // Limit the overturning load on very tall, well-centred towers.
  maxWindSway: 22,
  gravity: 2550,
  carry: 0.135,
  dropDistance: 300,
  lives: 3,
  perfect: 0.04,
  great: 0.12,
  goodOverlap: 0.6,
  dangerOverlap: 0.35,
  points: { Perfect: 50, Great: 40, Good: 25, Dangerous: 10, Miss: 0 },
  comboStep: 25,
  perfectCap: 300,
  charge: { Perfect: 20, Great: 5, Good: 0, Dangerous: 0, Miss: 0 },
  capacity: 100,
  boostDrops: 5,
  boostSpeed: 0.85,
  boostPerfect: 0.055,
  boostMultiplier: 2,
  maxSpeed: 2.25,
  step: 1 / 120,
  settle: 0.62,
  missDelay: 0.82,
  milestones: [10, 25, 50, 100],
};
export const ranks = [
  [5, 'Làm quen'],
  [15, 'Tân binh'],
  [30, 'Chuyên nghiệp'],
  [50, 'Tinh nhuệ'],
  [80, 'Chuyên gia'],
  [100, 'Bậc thầy'],
  [Infinity, 'Huyền thoại'],
] as const;

export const clamp = (n: number, low = 0, high = 1) => Math.max(low, Math.min(high, n));
export function difficulty(floors: number) {
  const ramp = 1 - Math.exp(-floors / 55);
  return {
    rank: ranks.find(([end]) => floors < end)![1],
    speed: 1.02 + (rules.maxSpeed - 1.02) * ramp,
    amplitude: 100 + 17 * clamp((floors - 12) / 35),
    modulation: 0.107 * clamp((floors - 46) / 30),
  };
}
