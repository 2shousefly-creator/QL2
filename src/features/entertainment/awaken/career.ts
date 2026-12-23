import { BUILDINGS, TROOPS, SPECS, type Kind, type Profile, clamp } from './arsenal';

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
        cap: 1 + Math.floor(index / 5), total: 3 + index });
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
  production: ['Sản xuất', '%'], income: ['Tiếp tế', '/giây'], zone: ['Vùng xây', 'ô'],
  repairRange: ['Tầm sửa', 'ô'], heal: ['Hồi máu', 'HP/giây'],
};
export type Stat = keyof typeof labels;
export type Levels = Partial<Record<Stat, number>>;
export type Career = { stars: number; upgrades: Partial<Record<Kind, Levels>>; wins: number; games: number; best: number };
export type Report = { stars: number; intact: boolean; captured: boolean; before: number; after: number; earned: number };

export const statsOf = (kind: Kind) => (Object.keys(labels) as Stat[]).filter(key => !!SPECS[kind][key]);
export const spentLevels = (levels: Levels) => Object.values(levels).reduce((n, l) => n + l, 0);
export const price = (level: number) => 1 + Math.floor(level / 3);
export function credits(c: Career) {
  let points = 12 + c.stars * 2 + rankOf(c.stars).index * 2;
  for (const levels of Object.values(c.upgrades)) {
    for (const level of Object.values(levels)) for (let i = 0; i < level; i++) points -= price(i);
  }
  return points;
}

export function research(c: Career, kind: Kind, stat: Stat, delta: 1 | -1): Career {
  const levels = c.upgrades[kind] ?? {};
  const current = levels[stat] ?? 0;
  const rank = rankOf(c.stars);
  if (!statsOf(kind).includes(stat) || current + delta < 0 || current + delta > rank.cap ||
      (delta > 0 && (spentLevels(levels) >= rank.total || credits(c) < price(current)))) return c;
  return { ...c, upgrades: { ...c.upgrades, [kind]: { ...levels, [stat]: current + delta } } };
}

const round = (n: number) => Math.round(n * 100) / 100;
export function profile(kind: Kind, levels: Levels = {}, tier = 1): Profile {
  const s = SPECS[kind], t = tier - 1;
  const value = (key: Stat) => levels[key] ?? 0;
  const result = { ...s,
    hp: Math.round(s.hp * (1 + .05 * value('hp') + .18 * t)),
    armor: s.armor + 3 * value('armor') + 7 * t,
    sight: s.sight + value('sight') * .5 + t,
    speed: round(s.speed * (1 + .025 * value('speed'))),
    damage: round(s.damage * (1 + .055 * value('damage') + .15 * t)),
    range: s.range ? s.range + value('range') * .25 + t : 0,
    cycle: s.cycle / (1 + .035 * value('cycle') + .08 * t),
    income: s.income ? round(s.income + .25 * value('income') + t) : 0,
    production: s.production ? s.production + value('production') * 4 + t * 20 : 0,
    zone: s.zone ? s.zone + value('zone') * .5 + t * 2 : 0,
    heal: s.heal ? s.heal + value('heal') + 3 * t : 0,
    repairRange: s.repairRange ? s.repairRange + value('repairRange') * .5 + t : 0,
  };
  if (s.splash) result.splash = round(s.splash + .1 * value('splash'));
  return result;
}

export function statText(s: Profile, key: Stat) {
  const n = s[key] ?? 0;
  return round(key === 'cycle' && n ? 60 / n : key === 'speed' ? 60 * n : n).toLocaleString('vi-VN');
}

export function ability(s: Profile) {
  const traits: string[] = [];
  if (s.gun) traits.push(s.antiAir ? 'Đánh đất và không' : 'Chỉ đánh đất');
  if (s.speed) traits.push(s.air ? 'Vượt sông' : 'Chiếm trạm');
  if (s.size) traits.push(s.size + ' × ' + s.size + ' ô', 'Tối đa ' + s.limit);
  if (s.producer) traits.push(SPECS[s.producer].name);
  return traits.join(' · ');
}

export function finish(c: Career, won: boolean, seconds: number, captured: boolean, intact: boolean) {
  const stars = won ? 2 + Number(captured) + Number(intact) : 0;
  const next: Career = { ...c, games: c.games + 1, wins: c.wins + Number(won), stars: c.stars + stars,
    best: won ? Math.min(c.best || Infinity, seconds) : c.best };
  const report: Report = { stars, captured, intact, before: rankOf(c.stars).index,
    after: rankOf(next.stars).index, earned: credits(next) - credits(c) };
  return { next, report };
}

const KEY = 'ql2.awaken.career.v2';
export function loadCareer(): Career {
  const empty: Career = { stars: 0, upgrades: {}, wins: 0, games: 0, best: 0 };
  try {
    // Import V0.1 records without modifying their key. Old matches had no stars.
    const raw = JSON.parse(localStorage.getItem(KEY) || localStorage.getItem('ql2.awaken.records.v1') || '{}');
    const count = (n: number) => Number.isSafeInteger(n) && n >= 0 ? n : 0;
    const career = { ...empty, stars: count(raw.stars), games: count(raw.games), wins: count(raw.wins),
      best: Number.isFinite(raw.best) && raw.best > 0 ? raw.best : 0 };
    const rank = rankOf(career.stars);
    for (const kind of [...BUILDINGS, ...TROOPS]) {
      const levels: Levels = {};
      for (const stat of statsOf(kind)) {
        const lv = clamp(count(raw.upgrades?.[kind]?.[stat]), 0, Math.min(rank.cap, rank.total - spentLevels(levels)));
        if (lv) levels[stat] = lv;
      }
      if (spentLevels(levels)) career.upgrades[kind] = levels;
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
    label: ['Tân binh', 'Tuần tra', 'Thiện chiến', 'Tinh nhuệ', 'Chỉ huy', 'Tổng lực'][Math.floor(rank / 10)],
    opening: 65 - fraction * 33,
    interval: 57 - fraction * 31,
    size: 4 + Math.floor(fraction * 7),
    reserve: 8 + Math.floor(fraction * 10),
    cadence: 81 - Math.floor(fraction * 49),
    tech: Math.floor(rank / 8),
  };
}
