import { LENGTH } from './campaign';
import { BUILDINGS, TROOPS, SPECS, TOWERS, arsenalOf, HQ_INCOME, INCOME_STEP, cells, world, nameOf, type Faction, type Kind, type Profile, type Unit } from './arsenal';

const grades: [string, number][] = [
  ['Binh Nhất', 1], ['Hạ Sĩ', 2], ['Trung Sĩ', 2], ['Thượng Sĩ', 2],
  ['Thiếu Úy', 3], ['Trung Úy', 3], ['Thượng Úy', 3], ['Đại Úy', 3],
  ['Thiếu Tá', 4], ['Trung Tá', 4], ['Thượng Tá', 4], ['Đại Tá', 4],
  ['Thiếu Tướng', 5], ['Trung Tướng', 5], ['Thượng Tướng', 5], ['Đại Tướng', 5],
  ['Tổng Tư Lệnh', 1],
];

function ranks() {
  let stars = 0;
  const list: { name: string; index: number; stars: number }[] = [];
  for (const [title, count] of grades) {
    for (let i = 1; i <= count; i++) {
      const index = list.length;
      list.push({ name: count === 1 ? title : title + ' ' + i, index, stars });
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

// Research goes into two or three modules per unit. Each level improves the
// module's own stat, and set levels unlock a lasting bonus to another one.
export type Track = 'hp' | 'damage' | 'range' | 'production' | 'income' | 'zone' | 'heal' | 'cycle';
export type Bonus = readonly [level: number, stat: Stat, amount: number];
type Module = { name: string; stat: Stat; bonus: readonly Bonus[] };
const hull: Module = { name: 'Thân Giáp', stat: 'hp',
  bonus: [[3,'armor',.06],[5,'speed',.05],[8,'armor',.06],[10,'speed',.05],[13,'armor',.06],[15,'speed',.06]] };
const shell: Module = { name: 'Kết Cấu', stat: 'hp', bonus: [[3,'armor',.08],[6,'armor',.08],[9,'armor',.08],[12,'armor',.08],[15,'armor',.08]] };
export const MODULES: Record<Track, Module> = {
  hp: hull,
  damage: { name: 'Vũ Khí', stat: 'damage',
    bonus: [[3,'cycle',.06],[6,'splash',.08],[8,'cycle',.06],[11,'splash',.08],[13,'cycle',.06],[15,'cycle',.06]] },
  range: { name: 'Hệ Ngắm', stat: 'range',
    bonus: [[3,'splash',.08],[5,'sight',.05],[8,'splash',.08],[10,'sight',.06],[13,'speed',.05],[15,'splash',.1]] },
  production: { name: 'Dây Chuyền', stat: 'production', bonus: [[4,'hp',.08],[8,'armor',.08],[12,'hp',.08]] },
  income: { name: 'Hậu Cần', stat: 'income', bonus: [[4,'sight',.1],[8,'hp',.06],[12,'armor',.08]] },
  zone: { name: 'Quy Hoạch', stat: 'zone', bonus: [[3,'heal',.12],[6,'heal',.12],[9,'heal',.12],[12,'heal',.12]] },
  heal: { name: 'Bảo Trì', stat: 'heal', bonus: [[3,'hp',.08],[6,'armor',.08],[9,'hp',.08]] },
  cycle: { name: 'Nạp Đạn', stat: 'cycle', bonus: [[3,'splash',.05],[6,'splash',.05],[9,'splash',.05]] },
};
export const moduleOf = (kind: Kind, track: Track) => track === 'hp' && SPECS[kind].size ? shell : MODULES[track];
export type Levels = Partial<Record<Track, number>>;
export type Research = Partial<Record<Kind, Levels>>;
export type Career = { faction: Faction; stars: number; researchVersion: 2; upgrades: Record<Faction, Research>; wins: number; games: number; best: number;
  // Medals per mission of each journey and the last mission open there.
  // Research points come from bonus objectives, replays and lost battles.
  // Older saves hold one list of medals or none, and no merit.
  medals: Record<Faction, number[]>; reach: Record<Faction, number>; merit: number;
  // Research as it stood before the modules, kept in case it is needed.
  archive?: unknown;
  // Which story the medals belong to, and how far the player had come in the
  // ones told before.
  saga?: number; trail?: unknown };
export type Report = { won: boolean; medals: [boolean, boolean, boolean]; before: number; after: number; earned: number };

export function tracksOf(kind: Kind): Track[] {
  const s = SPECS[kind];
  if (kind === 'super') return ['hp','damage','cycle'];
  if (s.gun) return ['hp','damage','range'];
  // The network of a command post is all it has.
  if (kind === 'c4isr') return ['hp','range'];
  return ['hp',s.production ? 'production' : kind === 'hq' ? 'income' : kind === 'yard' ? 'zone' : 'heal'];
}
export const statsOf = (kind: Kind) => (Object.keys(labels) as Stat[]).filter(key => key === 'cycle' ? !!SPECS[kind].gun :
  key === 'zone' ? kind === 'yard' : !!SPECS[kind][key] && !(kind === 'super' && key === 'range'));

// Simple equipment can be refined the furthest from the start. Advanced units
// begin with a low ceiling that rises with the player's rank, all the way up in
// the end. Large buildings never get that far.
export const classOf = (kind: Kind) => SPECS[kind].speed ? SPECS[kind].tier : Math.min(3,SPECS[kind].hq);
const CEILING = { unit:[[6,.2,15],[3,12/50,15],[1,14/50,15]], building:[[6,.2,15],[3,1/6,12],[1,8/52,9]] } as const;
const ceiling = (kind: Kind) => CEILING[SPECS[kind].speed ? 'unit' : 'building'][classOf(kind)-1];
export const topLevel = (kind: Kind) => ceiling(kind)[2];
export function capOf(kind: Kind, rank: number) {
  const [base,step,top] = ceiling(kind);
  return Math.min(top,base+Math.floor(rank*step+1e-9));
}
// The rank that opens one more level, or null at the ceiling.
export function nextCap(kind: Kind, rank: number) {
  const cap = capOf(kind,rank);
  return RANKS.find(r => r.index > rank && capOf(kind,r.index) > cap) ?? null;
}
export const price = (level: number) => 1 + Math.floor(level / 5);
const costOf = (levels: Levels) => {
  let n = 0;
  for (const level of Object.values(levels)) for (let i = 0; i < level; i++) n += price(i);
  return n;
};
export const spentLevels = (levels: Levels) => Object.values(levels).reduce((n, l) => n + l, 0);
export const spentPoints = costOf;
export function credits(c: Career) {
  let points = 8 + rankOf(c.stars).index * 5 + Math.floor(c.merit / 2);
  for (const levels of Object.values(c.upgrades[c.faction])) points -= costOf(levels);
  return points;
}

export function withLevels(c: Career, kind: Kind, levels: Levels): Career {
  return { ...c, upgrades: { ...c.upgrades, [c.faction]: { ...c.upgrades[c.faction], [kind]: levels } } };
}

export function research(c: Career, kind: Kind, track: Track, delta: number): Career {
  const levels = c.upgrades[c.faction][kind] ?? {}, cap = capOf(kind,rankOf(c.stars).index);
  let level = levels[track] ?? 0, budget = credits(c);
  if (!tracksOf(kind).includes(track)) return c;
  if (delta < 0) level = Math.max(0,level+delta);
  else for (let i = 0; i < delta && level < cap && budget >= price(level); i++) budget -= price(level++);
  return level === (levels[track] ?? 0) ? c : withLevels(c,kind,{ ...levels, [track]: level });
}

const round = (n: number) => Math.round(n * 100) / 100;
// Range is worth more than its share, so it grows in small steps.
const reach = (n: number) => world(n < world(4) ? .045 : n < world(7) ? .07 : n < world(10) ? .1 : .12);
// The enemy of a long match gets better past the last level there is to
// research, by half as much each time.
export function profile(kind: Kind, levels: Levels = {}, faction: Faction = 'kc', beyond = false): Profile {
  const s = kind === 'tower' ? TOWERS[faction] : SPECS[kind];
  const p = { ...s, name: nameOf(kind,faction) };
  const gain: Partial<Record<Stat, number>> = {};
  let sharp = 0;
  for (const track of tracksOf(kind)) {
    const level = Math.min(topLevel(kind),levels[track] ?? 0);
    if (!level) continue;
    if (track === 'hp' || track === 'damage') p[track] = s[track] * (1 + .04 * level + (beyond ? .02 * Math.max(0,levels[track]!-level) : 0));
    else if (track === 'range') { sharp = level; p.range = s.range + reach(s.range) * level; }
    else if (track === 'production') p.production = 100 / (1 - .022 * level);
    else if (track === 'income') p.income += INCOME_STEP * level;
    else if (track === 'heal') p.heal = s.heal * (1 + .06 * level);
    else if (track === 'zone') {
      p.zone = s.zone + world(1) * level;
      p.repairRange = s.repairRange + world(.5) * level;
    } else p.cycle = s.cycle - 6 * level;
    for (const [at,stat,amount] of moduleOf(kind,track).bonus) if (level >= at) gain[stat] = (gain[stat] ?? 0) + amount;
  }
  // Armour bonuses are shares of the toughness it adds, not of the number.
  if (gain.armor) p.armor = s.armor + (100 + s.armor) * gain.armor;
  if (gain.cycle && kind !== 'super') p.cycle /= 1 + gain.cycle;
  for (const key of ['hp','speed','splash','sight','heal'] as const) if (gain[key]) p[key] *= 1 + gain[key]!;
  for (const key of ['hp','armor','damage','range','sight','splash','heal'] as const) p[key] = round(p[key]);
  // Whatever else it carries gets better along with the main weapon.
  const share = (key: 'damage' | 'cycle' | 'splash') => s[key] ? p[key]/s[key] : 1;
  if (s.arms.length) p.arms = s.arms.map(w => ({ ...w, damage: round(w.damage*share('damage')), cycle: w.cycle*share('cycle'),
    splash: round(w.splash*share('splash')), range: round(w.range+reach(w.range)*sharp) }));
  if (kind === 'super') p.gun = faction === 'kc' ? 'nuke' : 'orbital';
  return p;
}

export const hqIncome = (s: Profile, tier: number) => HQ_INCOME[tier-1] + s.income - HQ_INCOME[0];

const strategic = (s: Profile) => s.gun === 'nuke' || s.gun === 'orbital';
const coarse = (key: Stat) => key === 'hp' || key === 'armor' || key === 'damage' || key === 'heal';
function statValue(s: Profile, key: Stat) {
  const n = s[key];
  if (key === 'production') return round(100 - 10000 / s.production);
  if (key === 'cycle' && strategic(s)) return n;
  return key === 'cycle' && n ? 60 / n : key === 'speed' ? cells(60 * n) :
    key === 'range' || key === 'sight' || key === 'splash' || key === 'zone' ? cells(n) : n;
}
export function statText(s: Profile, key: Stat) {
  const value = statValue(s,key);
  if (key === 'production' || key === 'cycle' && strategic(s)) return String(value);
  return (coarse(key) ? value : round(value)).toLocaleString('vi-VN',{ maximumFractionDigits: coarse(key) && value >= 100 ? 0 : coarse(key) ? 1 : undefined });
}

// What the next level of one module would add, milestone bonuses included.
export type Gain = { stat: Stat; plus: string; prize: boolean };
export function gains(kind: Kind, levels: Levels, track: Track, faction: Faction): Gain[] {
  const level = levels[track] ?? 0, { stat, bonus } = moduleOf(kind,track);
  const at = (n: number) => profile(kind,{...levels,[track]:n},faction), here = at(level), next = at(level+1);
  return [...new Set([stat,...bonus.map(b => b[1])])].map(key => {
    const d = statValue(next,key)-statValue(here,key), n = Math.abs(d);
    const plus = n < .004 ? '' : (d < 0 ? '−' : '+') + n.toLocaleString('vi-VN',{ maximumFractionDigits: n >= 100 ? 0 : n >= 10 || coarse(key) ? 1 : 2 });
    return { stat: key, plus, prize: key !== stat };
  }).filter(g => g.plus);
}

// Damage a second with everything it can fire at once, before armour.
export const dps = (s: Profile) => arsenalOf(s).reduce((n,w) => n+w.damage/w.cycle,0);

// A medal is one bit, so a later run can add the ones missed before.
export const medalCount = (bits = 0) => (bits & 1) + (bits >> 1 & 1) + (bits >> 2 & 1);
// Rank and research points are shared. The story is not: each army opens its
// own journey one victory at a time.
export const unlocked = (c: Career, faction = c.faction) => Math.min(c.reach[faction],LENGTH-1);
const blank = <T,>(fill: (i: number) => T) => Array.from({ length: LENGTH },(_,i) => fill(i));

export function finish(c: Career, faction: Faction, mission: number, won: boolean, medals: [boolean, boolean, boolean], seconds: number) {
  const old = c.medals[faction][mission] ?? 0, bits = medals.reduce((n,got,i) => n | Number(got) << i,0);
  const list = blank(i => c.medals[faction][i] ?? 0);
  list[mission] = old | bits;
  // The first victory always reaches the next rank.
  const stars = won ? Math.max(c.stars,RANKS[Math.round((mission+1)*(RANKS.length-1)/LENGTH)].stars) : c.stars;
  const extra = medalCount(list[mission] & ~old & 6);
  // Holding out longer against defeat teaches more, but never much.
  const merit = won ? extra*2 + 2*Number(stars === c.stars) : seconds < 90 ? 0 : Math.min(3,1+Math.floor(seconds/300));
  const next: Career = { ...c, stars, medals: { ...c.medals, [faction]: list },
    reach: won ? { ...c.reach, [faction]: Math.max(c.reach[faction],mission+1) } : c.reach, merit: c.merit + merit, games: c.games + 1, wins: c.wins + Number(won),
    best: won ? Math.min(c.best || Infinity, seconds) : c.best };
  const report: Report = { won, medals, before: rankOf(c.stars).index, after: rankOf(stars).index, earned: credits(next) - credits(c) };
  return { next, report };
}

const KEY = 'ql2.awaken.career.v2';
const count = (n: unknown) => Number.isSafeInteger(n) && n as number >= 0 ? n as number : 0;
type Stored = Partial<Record<Faction, Partial<Record<Kind, Record<string, unknown>>>>>;

// Research bought stat by stat moves to the module that covers the stat. The
// new pool is smaller, so the levels are bought back in rounds, the cheapest
// first, until it runs out. Whatever is left stays free to spend.
function convert(c: Career, old: Stored) {
  const parts: Partial<Record<Track, readonly string[]>> = {
    hp: ['hp','armor','speed'], damage: ['damage','cycle'], range: ['range','sight','splash'], cycle: ['cycle'],
  };
  const chosen = c.faction, rank = rankOf(c.stars).index;
  for (const faction of ['kc','ld'] as const) {
    c.faction = faction;
    const wishes: { kind: Kind; track: Track; level: number }[] = [];
    for (const kind of [...BUILDINGS,...TROOPS]) for (const track of tracksOf(kind)) {
      const levels = old[faction]?.[kind], list = parts[track] ?? [track];
      const level = Math.min(capOf(kind,rank),Math.max(0,...list.map(stat => count(levels?.[stat]))));
      if (level) wishes.push({ kind, track, level });
    }
    for (let i = 1; i <= 15; i++) for (const {kind,track,level} of wishes)
      if (level >= i && credits(c) >= price(i-1)) c.upgrades[faction][kind] = { ...c.upgrades[faction][kind], [track]: i };
  }
  c.faction = chosen;
  c.archive = old;
}

// The thirtieth version told a new story with new units. Medals start over with
// it. Rank, merit and research stay, and what had been learned about a unit
// passes to the one in its place.
const SAGA = 3;
const FORMER: Partial<Record<Unit, string>> = {
  rifleman:'lynx', b41:'scorpion', sapper:'owl', xtc02:'coyote', xcb01:'armadillo', t90:'jaguar', shilka:'porcupine', pth152:'mammoth', jammer:'salamander',
  mi171:'dragonfly', su30:'hawk', vuc2:'leviathan', cb90:'piranha', gepard:'octopus', kilo:'orca',
  marine:'ares', javelin:'tyr', seal:'vulcan', jltv:'heimdall', bradley:'mars', abrams:'zeus', laser:'artemis', himars:'apollo', c4isr:'atlas',
  apache:'horus', f35:'valkyrie', ac130:'seraphim', lcs:'triton', burke:'njord', zumwalt:'neptune',
};

export function loadCareer(): Career {
  const empty: Career = { faction: 'kc', stars: 0, researchVersion: 2, upgrades: { kc: {}, ld: {} }, wins: 0, games: 0, best: 0,
    medals: { kc: [], ld: [] }, reach: { kc: 0, ld: 0 }, merit: 0, saga: SAGA };
  try {
    // Import V0.1 records without modifying their key. Old matches had no stars.
    const raw = JSON.parse(localStorage.getItem(KEY) || localStorage.getItem('ql2.awaken.records.v1') || '{}');
    const told = raw.saga === SAGA, before = raw.medals || raw.reach || raw.trail;
    const won = (faction: Faction) => blank(i => told ? Math.min(7,count(raw.medals?.[faction]?.[i])) : 0);
    const open = (faction: Faction) => told ? Math.min(LENGTH,count(raw.reach?.[faction])) : 0;
    const career: Career = { ...empty, faction: raw.faction === 'ld' ? 'ld' : 'kc', stars: count(raw.stars), games: count(raw.games), wins: count(raw.wins),
      best: Number.isFinite(raw.best) && raw.best > 0 ? raw.best : 0, merit: count(raw.merit),
      medals: { kc: won('kc'), ld: won('ld') }, reach: { kc: open('kc'), ld: open('ld') },
      ...(told ? raw.trail ? { trail: raw.trail } : {} : before ? { trail: { medals: raw.medals, reach: raw.reach, route: raw.route, before: raw.trail } } : {}),
      ...(raw.archive ? { archive: raw.archive } : {}) };
    const known = (faction: Faction, kind: Kind) => raw.upgrades?.[faction]?.[kind] ?? raw.upgrades?.[faction]?.[FORMER[kind as Unit] ?? ''];
    if (raw.researchVersion !== 2) {
      const old: Stored = { kc: {}, ld: {} };
      for (const faction of ['kc','ld'] as const) for (const kind of [...BUILDINGS, ...TROOPS]) { const levels = known(faction,kind); if (levels) old[faction]![kind] = levels; }
      if (raw.researchVersion === 1) convert(career,old);
      // The very first shared pool was refunded in full.
      persist(career);
      return career;
    }
    const rank = rankOf(career.stars).index;
    for (const faction of ['kc','ld'] as const) for (const kind of [...BUILDINGS, ...TROOPS]) {
      const levels: Levels = {};
      for (const track of tracksOf(kind)) {
        const level = Math.min(capOf(kind,rank),count(known(faction,kind)?.[track]));
        if (level) levels[track] = level;
      }
      if (spentLevels(levels)) career.upgrades[faction][kind] = levels;
    }
    // Written at once, so that the new story never starts over again.
    if (!told) persist(career);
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
    reserve: 8 + Math.floor(fraction * 14),
    // Seconds in which its army may grow by one more, and what it earns
    // compared to the player.
    growth: 10 - fraction * 3,
    wealth: 1 + fraction * .5,
    cadence: 81 - Math.floor(fraction * 49),
    tech: Math.floor(rank / 8),
    // The first few missions are there to learn the game in. How fast an army
    // grows in them, compared to the rest.
    ease: Math.min(1,.46+rank*.07),
    // How many attacks it can lead at the same time.
    fronts: rank < 8 ? 1 : rank < 26 ? 2 : 3,
    // Share of the research ceiling the enemy has reached.
    research: Math.min(.5, rank / 90),
  };
}

// The drafts of a long match add to what the enemy has researched, past the
// ceiling of its rank. Only what can fight gets better.
export function enemyLevels(kind: Kind, rank: number, drafts = 0): Levels {
  const level = Math.floor(capOf(kind,rank) * difficulty(rank).research) + (SPECS[kind].gun && kind !== 'super' ? drafts : 0);
  return Object.fromEntries(tracksOf(kind).map(track => [track,level]));
}
