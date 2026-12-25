import { MISSIONS } from './campaign';
import { BUILDINGS, TROOPS, SPECS, TOWERS, HQ_INCOME, INCOME_STEP, cells, cellText, world, nameOf, STATS, type Faction, type Kind, type Profile, clamp } from './arsenal';

const grades: [string, number][] = [
  ['Binh Nhất', 1], ['Hạ Sĩ', 2], ['Trung Sĩ', 2], ['Thượng Sĩ', 2],
  ['Thiếu Úy', 3], ['Trung Úy', 3], ['Thượng Úy', 3], ['Đại Úy', 3],
  ['Thiếu Tá', 4], ['Trung Tá', 4], ['Thượng Tá', 4], ['Đại Tá', 4],
  ['Thiếu Tướng', 5], ['Trung Tướng', 5], ['Thượng Tướng', 5], ['Đại Tướng', 5],
  ['Tổng Tư Lệnh', 1],
];

function ranks() {
  let stars = 0;
  const list: { name: string; index: number; stars: number; cap: number; total: number }[] = [];
  for (const [title, count] of grades) {
    for (let i = 1; i <= count; i++) {
      const index = list.length;
      list.push({ name: count === 1 ? title : title + ' ' + i, index, stars,
        cap: Math.min(10, 1 + Math.floor(index / 5)), total: 3 + index });
      stars += 3 + Math.floor(index / 6);
    }
  }
  return list;
}
export const RANKS = ranks();
export const rankOf = (stars: number) => RANKS.reduce((rank, r) => stars >= r.stars ? r : rank, RANKS[0]);

export const labels = {
  hp: ['Máu', 'HP'], armor: ['Giáp', 'điểm'], damage: ['Hỏa lực', '/phát'],
  range: ['Tầm bắn', 'ô'], cycle: ['Tốc độ bắn', 'lần/phút'], sight: ['Tầm nhìn', 'ô'],
  speed: ['Di chuyển', 'ô/phút'], splash: ['Bán kính nổ', 'ô'],
  production: ['Giảm thời gian', '%'], income: ['Tiếp tế', '/phút'], zone: ['Cạnh vùng xây', 'ô'],
  heal: ['Sửa chữa', 'HP/giây'],
};
export type Stat = keyof typeof labels;
export type Levels = Partial<Record<Stat, number>>;
export type Research = Partial<Record<Kind, Levels>>;
export type Career = { faction: Faction; stars: number; researchVersion: 1; upgrades: Record<Faction, Research>; wins: number; games: number; best: number;
  // Medals per campaign mission, and research points from bonus objectives,
  // replays and lost battles. Both are absent in older saves.
  medals: number[]; merit: number };
export type Report = { won: boolean; medals: [boolean, boolean, boolean]; before: number; after: number; earned: number };

export const statsOf = (kind: Kind) => (Object.keys(labels) as Stat[]).filter(key => {
  const s = SPECS[kind];
  if (key === 'cycle' && kind === 'super') return true;
  if (key in s.growth) return !!s.growth[key as keyof Profile['growth']];
  return key === 'zone' ? kind === 'yard' : !!s[key];
});
export const spentLevels = (levels: Levels) => Object.values(levels).reduce((n, l) => n + l, 0);
export const price = (level: number) => 1 + Math.floor(level / 3);
export function credits(c: Career) {
  let points = 12 + c.merit + c.stars * 2 + rankOf(c.stars).index * 2;
  for (const levels of Object.values(c.upgrades[c.faction])) {
    for (const level of Object.values(levels)) for (let i = 0; i < level; i++) points -= price(i);
  }
  return points;
}

export function withLevels(c: Career, kind: Kind, levels: Levels): Career {
  return { ...c, upgrades: { ...c.upgrades, [c.faction]: { ...c.upgrades[c.faction], [kind]: levels } } };
}

export function research(c: Career, kind: Kind, stat: Stat, delta: 1 | -1): Career {
  const levels = c.upgrades[c.faction][kind] ?? {};
  const current = levels[stat] ?? 0;
  const rank = rankOf(c.stars);
  if (!statsOf(kind).includes(stat) || current + delta < 0 || current + delta > rank.cap ||
      (delta > 0 && (spentLevels(levels) >= rank.total || credits(c) < price(current)))) return c;
  return withLevels(c,kind,{ ...levels, [stat]: current + delta });
}

const round = (n: number) => Math.round(n * 100) / 100;
export function profile(kind: Kind, levels: Levels = {}, faction: Faction = 'kc'): Profile {
  const s = kind === 'tower' ? TOWERS[faction] : SPECS[kind];
  const p = { ...s, name: nameOf(kind,faction) };
  const lv = (k: Stat) => Math.min(10, levels[k] ?? 0);
  for (const key of STATS) {
    const add = s.growth[key] * lv(key);
    if (key === 'cycle') {
      if (kind === 'super') p.cycle = 180 - 5 * lv(key);
      else if (s.cycle) p.cycle = 60 / (60 / s.cycle + add);
    } else if (key === 'speed') p.speed += add / 60;
    else p[key] = round(s[key] + add);
  }
  if (kind === 'super') {
    p.gun = faction === 'kc' ? 'nuke' : 'orbital';
  }
  if (kind === 'hq') p.income += INCOME_STEP * lv('income');
  if (s.production) p.production = 100 / (1 - .03 * lv('production'));
  if (kind === 'yard') {
    p.zone = s.zone + world(1) * lv('zone');
    p.repairRange = s.repairRange + world(.5) * lv('zone');
  }
  if (s.heal) p.heal = round(s.heal * (1 + (kind === 'yard' ? .05 : .06) * lv('heal')));
  return p;
}

export const hqIncome = (s: Profile, tier: number) => HQ_INCOME[tier-1] + s.income - HQ_INCOME[0];

export function statText(s: Profile, key: Stat) {
  const n = s[key];
  if (key === 'production') return String(round(100 - 10000 / s.production));
  if (key === 'cycle' && s.size && s.qs) return String(n);
  const value = key === 'cycle' && n ? 60 / n : key === 'speed' ? cells(60 * n) :
    key === 'range' || key === 'sight' || key === 'splash' || key === 'zone' ? cells(n) : n;
  return round(value).toLocaleString('vi-VN');
}

export function missileStats(s: Profile) {
  if (!s.airDefense) return '';
  const rpm = round(60 * s.airDefense.rate / s.cycle);
  return cellText(s.airDefense.range) + ' ô · ' + rpm.toLocaleString('vi-VN') + '/phút';
}

// A medal is one bit, so a later run can add the ones missed before.
export const medalCount = (bits = 0) => (bits & 1) + (bits >> 1 & 1) + (bits >> 2 & 1);
// Each mission leads from one rank to the next. Players promoted before the
// campaign existed keep every mission up to their rank open.
export const unlocked = (c: Career) => Math.min(rankOf(c.stars).index,MISSIONS.length-1);

export function finish(c: Career, mission: number, won: boolean, medals: [boolean, boolean, boolean], seconds: number) {
  const old = c.medals[mission] ?? 0, bits = medals.reduce((n,got,i) => n | Number(got) << i,0);
  const list = MISSIONS.map((_,i) => c.medals[i] ?? 0);
  list[mission] = old | bits;
  // The first victory always reaches the next rank.
  const stars = won ? Math.max(c.stars,RANKS[Math.min(mission+1,RANKS.length-1)].stars) : c.stars;
  const extra = medalCount(list[mission] & ~old & 6);
  // Holding out longer against defeat teaches more, but never much.
  const merit = won ? extra*2 + Number(stars === c.stars) : seconds < 90 ? 0 : Math.min(3,1+Math.floor(seconds/300));
  const next: Career = { ...c, stars, medals: list, merit: c.merit + merit, games: c.games + 1, wins: c.wins + Number(won),
    best: won ? Math.min(c.best || Infinity, seconds) : c.best };
  const report: Report = { won, medals, before: rankOf(c.stars).index, after: rankOf(stars).index, earned: credits(next) - credits(c) };
  return { next, report };
}

const KEY = 'ql2.awaken.career.v2';
export function loadCareer(): Career {
  const empty: Career = { faction: 'kc', stars: 0, researchVersion: 1, upgrades: { kc: {}, ld: {} }, wins: 0, games: 0, best: 0,
    medals: [], merit: 0 };
  try {
    // Import V0.1 records without modifying their key. Old matches had no stars.
    const raw = JSON.parse(localStorage.getItem(KEY) || localStorage.getItem('ql2.awaken.records.v1') || '{}');
    const count = (n: number) => Number.isSafeInteger(n) && n >= 0 ? n : 0;
    const career: Career = { ...empty, faction: raw.faction === 'ld' ? 'ld' : 'kc', stars: count(raw.stars), games: count(raw.games), wins: count(raw.wins),
      best: Number.isFinite(raw.best) && raw.best > 0 ? raw.best : 0, merit: count(raw.merit),
      medals: MISSIONS.map((_,i) => Math.min(7,count(raw.medals?.[i]))) };
    // The old shared pool is refunded once. Rank and match history stay in the same save.
    if (raw.researchVersion !== 1) {
      persist(career);
      return career;
    }
    const rank = rankOf(career.stars);
    for (const faction of ['kc','ld'] as const) for (const kind of [...BUILDINGS, ...TROOPS]) {
      const levels: Levels = {};
      for (const stat of statsOf(kind)) {
        const lv = clamp(count(raw.upgrades?.[faction]?.[kind]?.[stat]), 0, Math.min(rank.cap, rank.total - spentLevels(levels)));
        if (lv) levels[stat] = lv;
      }
      if (spentLevels(levels)) career.upgrades[faction][kind] = levels;
    }
    return career;
  } catch { return empty; }
}

export function persist(c: Career) {
  try { localStorage.setItem(KEY, JSON.stringify(c)); return true; }
  catch { return false; }
}

export function difficulty(rank: number) {
  const fraction = rank / (RANKS.length - 1);
  return {
    opening: 65 - fraction * 33,
    interval: 57 - fraction * 31,
    size: 4 + Math.floor(fraction * 7),
    reserve: 8 + Math.floor(fraction * 10),
    cadence: 81 - Math.floor(fraction * 49),
    tech: Math.floor(rank / 8),
  };
}
