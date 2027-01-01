import { LENGTH } from './campaign';
import { BUILDINGS, ROSTER, TROOPS, SPECS, TOWERS, arsenalOf, HQ_INCOME, INCOME_STEP, cells, world, nameOf, type Faction, type Kind, type Profile } from './arsenal';

// Commissioned from the start: twelve titles in grades, and one above them all.
export const TITLES = ['Thiếu Úy','Trung Úy','Thượng Úy','Đại Úy','Thiếu Tá','Trung Tá','Thượng Tá','Đại Tá',
  'Thiếu Tướng','Trung Tướng','Thượng Tướng','Đại Tướng','Tổng Tư Lệnh'] as const;
export const gradesOf = (title: number) => title < 4 ? 2 : title < 8 ? 3 : title < 12 ? 4 : 1;
// `title` counts the titles and `grade` the steps inside one, from 1. Every
// promotion takes a little longer than the one before: with two or three stars
// a mission the last one comes a few missions before the end of a journey.
export type Rank = { name: string; index: number; stars: number; title: number; grade: number };
function ranks() {
  const list: Rank[] = [];
  TITLES.forEach((title,t) => {
    for (let grade = 1; grade <= gradesOf(t); grade++) {
      const i = list.length;
      list.push({ name: gradesOf(t) > 1 ? title + ' bậc ' + grade : title, index:i, title:t, grade, stars: Math.round(3*i+.0889*i*(i-1)) });
    }
  });
  return list;
}
export const RANKS = ranks();
export const rankOf = (stars: number) => RANKS.reduce((rank, r) => stars >= r.stars ? r : rank, RANKS[0]);

export const labels = {
  hp: ['Máu', 'HP'], armor: ['Giáp', 'điểm'], damage: ['Hỏa lực', '/phát'],
  range: ['Tầm bắn', 'ô'], cycle: ['Tốc độ bắn', 'lần/phút'], sight: ['Tầm nhìn', 'ô'],
  speed: ['Di chuyển', 'ô/phút'], splash: ['Bán kính nổ', 'ô'],
  production: ['Giảm thời gian', '%'], income: ['Tiếp tế', '/phút'], zone: ['Cạnh vùng xây', 'ô'],
  heal: ['Sửa chữa', 'HP/giây'], power: ['Điện năng', 'điện'],
};
export type Stat = keyof typeof labels;

// Research goes into two or three modules per unit. Each level improves the
// module's own stat, and set levels unlock a lasting bonus to another one.
export type Track = 'hp' | 'damage' | 'range' | 'production' | 'income' | 'zone' | 'heal' | 'cycle' | 'power';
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
  power: { name: 'Phát Điện', stat: 'power', bonus: [[3,'armor',.08],[6,'hp',.08],[9,'armor',.08],[12,'hp',.08]] },
  cycle: { name: 'Nạp Đạn', stat: 'cycle', bonus: [[3,'splash',.05],[6,'splash',.05],[9,'splash',.05]] },
};
// Whoever fires five rounds a second and more hardly gains from firing faster
// still. Those guns learn to hit harder instead, and come to the same in the end.
const rapid = (kind: Kind) => { const s = SPECS[kind]; return s.gun === 'burst' && !!s.speed; };
const automatic: Module = { name: 'Vũ Khí', stat: 'damage',
  bonus: [[3,'cycle',.04],[6,'splash',.08],[8,'cycle',.04],[11,'splash',.08],[13,'cycle',.04],[15,'cycle',.04]] };
// A launcher of ballistic missiles: what the warhead does, and how fast the
// crew works.
const launcher: Partial<Record<Track, Module>> = {
  damage: { name:'Đầu Đạn', stat:'damage', bonus:[[5,'splash',.05],[10,'splash',.05],[15,'splash',.05]] },
  range: { name:'Bệ Phóng', stat:'range', bonus:[[3,'cycle',.05],[7,'cycle',.05],[11,'cycle',.05],[15,'cycle',.05]] },
};
// The two command vehicles have no guns to improve. Their modules raise what
// they do for their own side or to the enemy.
const special: Partial<Record<Kind, Partial<Record<Track, Module>>>> = {
  c4isr: { range: { name:'Hào Quang', stat:'range', bonus:[] },
    damage: { name:'Drone', stat:'sight', bonus:[] } },
  scud: launcher, eagle: launcher,
  jammer: { damage: { name:'Sóng Điện Từ', stat:'damage', bonus:[[5,'cycle',.05],[10,'cycle',.05],[15,'cycle',.05]] },
    range: { name:'Nhiễu Điện Từ', stat:'range', bonus:[[5,'sight',.05],[10,'sight',.05],[15,'speed',.06]] } },
};
export const moduleOf = (kind: Kind, track: Track) => special[kind]?.[track] ??
  (track === 'hp' && SPECS[kind].size ? shell : track === 'damage' && rapid(kind) ? automatic : MODULES[track]);
export type Levels = Partial<Record<Track, number>>;
export type Research = Partial<Record<Kind, Levels>>;
export type Career = { faction: Faction; stars: number; researchVersion: 2; upgrades: Record<Faction, Research>; wins: number; games: number; best: number;
  // Medals per mission of each journey and the last mission open there.
  // Research points come from bonus objectives, replays and lost battles.
  // Older saves hold one list of medals or none, and no merit.
  medals: Record<Faction, number[]>; reach: Record<Faction, number>; merit: number;
  // The last title somebody in the story has congratulated on.
  hailed: number;
  // Research as it stood before the modules, kept in case it is needed.
  archive?: unknown;
  // Which story the medals belong to, and how far the player had come in the
  // ones told before.
  saga?: number; trail?: unknown };
export type Report = { won: boolean; medals: [boolean, boolean, boolean]; before: number; after: number; earned: number };

export function tracksOf(kind: Kind): Track[] {
  const s = SPECS[kind];
  if (kind === 'super') return ['hp','damage','cycle'];
  if (s.gun || s.launcher) return ['hp','damage','range'];
  if (kind === 'c4isr') return ['hp','range','damage'];
  if (kind === 'hq') return ['hp','income','power'];
  if (kind === 'power') return ['hp','power'];
  if (kind === 'airfield') return ['hp','production','heal'];
  return ['hp',s.production ? 'production' : kind === 'yard' ? 'zone' : 'heal'];
}
export const statsOf = (kind: Kind) => (Object.keys(labels) as Stat[]).filter(key => key === 'cycle' ? !!(SPECS[kind].gun || SPECS[kind].launcher) :
  key === 'zone' ? kind === 'yard' : !!SPECS[kind][key] && !(kind === 'super' && key === 'range'));

// Simple equipment can be refined the furthest from the start. Advanced units
// begin with a low ceiling that rises with the player's rank, all the way up in
// the end. Large buildings never get that far. The steps are those of the
// longer ladder of ranks there used to be.
const LADDER = 52, stretch = LADDER/(RANKS.length-1);
export const classOf = (kind: Kind) => SPECS[kind].speed ? SPECS[kind].tier : Math.min(3,SPECS[kind].hq);
const CEILING = { unit:[[6,.2,15],[3,12/50,15],[1,14/50,15]], building:[[6,.2,15],[3,9/52,12],[1,8/52,9]] } as const;
const ceiling = (kind: Kind) => CEILING[SPECS[kind].speed ? 'unit' : 'building'][classOf(kind)-1];
export const topLevel = (kind: Kind) => ceiling(kind)[2];
export function capOf(kind: Kind, rank: number) {
  const [base,step,top] = ceiling(kind);
  return Math.min(top,base+Math.floor(rank*stretch*step+1e-9));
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
// What it costs to bring every unit and building of an army to its last level.
const whole = (faction: Faction) => [...ROSTER[faction],...BUILDINGS].reduce((n,kind) => n+costOf(Object.fromEntries(tracksOf(kind).map(t => [t,topLevel(kind)]))),0);
const WHOLE: Record<Faction, number> = { kc: whole('kc'), ld: whole('ld') };
// What there is besides the stars themselves once a journey has been finished
// with all of them: the start, the promotions, and four merits a mission.
const start = (rank: number, merit: number) => 8 + rank * 7 + Math.floor(merit / 2), PERFECT = start(RANKS.length-1,4*LENGTH);
// Everything somebody has been given for research so far, spent or not. Every
// star is worth a little more than the one before, and with the last star of a
// journey it comes to exactly what there is to buy, whatever that may be.
export const fundOf = (c: Career) => Math.min(WHOLE[c.faction],
  start(rankOf(c.stars).index,c.merit) + Math.round((WHOLE[c.faction]-PERFECT)*(c.stars/(3*LENGTH))**2));
export function credits(c: Career) {
  let points = fundOf(c);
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
// Men on foot learn the most from it, the best of them above all.
const POWER_STEP = 4;
function growth(kind: Kind, track: 'hp' | 'damage') {
  const s = SPECS[kind];
  if (kind === 'super') return track === 'damage' ? .054 : .04;
  if (track === 'damage' && rapid(kind)) return s.group ? .0475 : s.tier === 3 ? .069 : .058;
  if (!s.speed || s.group) return .04;
  return track === 'hp' ? s.tier === 3 ? .07 : .06 : s.tier === 3 ? .06 : .05;
}
// What a level adds to the shield, the marks and the waves.
const REFINE = { guard:.006, fury:.005, extra:.008, drone:world(.25), slow:.006, strip:.005, stun:.04, every:.1, erect:.12 };
function refine(p: Profile, s: Profile, track: Track, level: number) {
  if (track === 'range' && s.aura) p.aura = { guard:s.aura.guard+REFINE.guard*level, fury:s.aura.fury+REFINE.fury*level };
  if (track === 'range' && s.surge) p.surge = { ...s.surge, every:s.surge.every-REFINE.every*level, stun:s.surge.stun+REFINE.stun*level };
  if (track === 'range' && s.launcher) p.launcher = { ...s.launcher, erect:s.launcher.erect-REFINE.erect*level };
  if (track === 'damage' && s.wave) p.wave = { ...s.wave, slow:s.wave.slow+REFINE.slow*level, strip:s.wave.strip+REFINE.strip*level };
  if (track === 'damage' && s.tags) { p.tags = { ...s.tags, extra:s.tags.extra+REFINE.extra*level }; p.sight = s.sight+REFINE.drone*level; }
}
export function profile(kind: Kind, levels: Levels = {}, faction: Faction = 'kc'): Profile {
  const s = kind === 'tower' ? TOWERS[faction] : SPECS[kind];
  const p = { ...s, name: nameOf(kind,faction) };
  const gain: Partial<Record<Stat, number>> = {};
  let sharp = 0;
  for (const track of tracksOf(kind)) {
    const level = Math.min(topLevel(kind),levels[track] ?? 0);
    if (!level) continue;
    refine(p,s,track,level);
    if (track === 'hp' || track === 'damage') p[track] = s[track] * (1 + growth(kind,track) * level);
    else if (track === 'range') { sharp = level; p.range = s.range + reach(s.range) * level; }
    else if (track === 'production') p.production = 100 / (1 - .022 * level);
    else if (track === 'income') p.income += INCOME_STEP * level;
    else if (track === 'power') p.power += POWER_STEP * level;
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

const strategic = (s: Profile) => s.gun === 'nuke' || s.gun === 'orbital' || !!s.launcher;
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
  if (key === 'production' || key === 'cycle' && strategic(s)) return round(value).toLocaleString('vi-VN');
  return (coarse(key) ? value : round(value)).toLocaleString('vi-VN',{ maximumFractionDigits: coarse(key) && value >= 100 ? 0 : coarse(key) ? 1 : undefined });
}

// What a figure of research is called in full, and what it is counted in.
function wording(s: Profile, kind: Kind, key: Stat): readonly [label: string, unit: string] {
  const volley = s.rounds > 1;
  if (key === 'damage') return s.launcher ? ['Sát thương',volley ? 'cả hai quả' : 'mỗi quả'] : ['Hỏa lực',volley ? 'mỗi loạt' : 'mỗi phát'];
  if (key === 'cycle') return strategic(s) ? ['Thời gian nạp đạn','giây'] : ['Tốc độ bắn',volley ? 'loạt/phút' : 'phát/phút'];
  if (key === 'production') return ['Giảm thời gian sản xuất','%'];
  if (key === 'income') return ['Tiếp tế','mỗi phút'];
  if (key === 'power') return [kind === 'hq' ? 'Điện dự trữ' : 'Điện phát ra','điện'];
  if (key === 'range' && kind === 'c4isr') return ['Bán kính hào quang','ô'];
  if (key === 'sight' && kind === 'c4isr') return ['Tầm nhìn của drone','ô'];
  const [label,unit] = labels[key];
  return [label,unit];
}
// What a module improves besides its own stat, on the few that do.
type Extra = readonly [icon: Stat, label: string, unit: string, value: (s: Profile) => number];
const extras = (kind: Kind, track: Track): readonly Extra[] =>
  track === 'zone' ? [['heal','Tầm sửa chữa','ô',s => cells(s.repairRange)]] :
  track === 'range' && kind === 'c4isr' ? [['armor','Giảm sát thương nhận vào','%',s => s.aura!.guard*100],['damage','Tăng hỏa lực đồng đội','%',s => s.aura!.fury*100]] :
  track === 'damage' && kind === 'c4isr' ? [['damage','Sát thương thêm lên mục tiêu bị đánh dấu','%',s => s.tags!.extra*100]] :
  track === 'damage' && kind === 'jammer' ? [['cycle','Giảm tốc độ bắn của địch','%',s => s.wave!.slow*100],['armor','Giảm giáp của địch','%',s => s.wave!.strip*100]] :
  track === 'range' && kind === 'jammer' ? [['production','Thời gian choáng','giây',s => s.surge!.stun],['cycle','Hồi chiêu nhiễu','giây',s => s.surge!.every]] :
  track === 'range' && SPECS[kind].launcher ? [['production','Dựng ống phóng','giây',s => s.launcher!.erect]] : [];

// What a module adds from one level to another, by default with the next one,
// milestone bonuses included. Every figure says what it is and in what unit.
export type Gain = { stat: Stat; label: string; plus: string; was: string; now: string; prize: boolean };
export function gains(kind: Kind, levels: Levels, track: Track, faction: Faction, from = levels[track] ?? 0, to = from+1): Gain[] {
  const { stat, bonus } = moduleOf(kind,track);
  const at = (n: number) => profile(kind,{...levels,[track]:n},faction), here = at(from), next = at(to);
  const row = (key: Stat, label: string, unit: string, a: number, b: number, prize: boolean): Gain | null => {
    const d = b-a, n = Math.abs(d), fine = (v: number) => v >= 100 ? 0 : v >= 10 || coarse(key) ? 1 : 2;
    const text = (v: number, digits: number) => v.toLocaleString('vi-VN',{ maximumFractionDigits: digits });
    return n < .004 ? null : { stat: key, label, prize, plus: (d < 0 ? '−' : '+') + text(n,fine(n)) + (unit === '%' ? unit : ' ' + unit),
      was: text(a,Math.max(fine(n),fine(a))), now: text(b,Math.max(fine(n),fine(b))) };
  };
  return [...[...new Set([stat,...bonus.map(b => b[1])])].map(key => row(key,...wording(next,kind,key),statValue(here,key),statValue(next,key),key !== stat)),
    ...extras(kind,track).map(([icon,label,unit,value]) => row(icon,label,unit,value(here),value(next),false))].filter(g => g !== null);
}
// The levels of a module that bring a bonus on top, and what it comes to.
export const milestones = (kind: Kind, levels: Levels, track: Track, faction: Faction) => moduleOf(kind,track).bonus.flatMap(([at]) => {
  const prize = gains(kind,levels,track,faction,at-1,at).find(g => g.prize);
  return prize ? [{ at, prize }] : [];
});

// Damage a second with everything it can fire at once, before armour.
export const dps = (s: Profile) => arsenalOf(s).reduce((n,w) => n+w.damage/w.cycle,s.launcher ? s.damage/s.cycle : 0);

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
  // One mission counts once, with the best of what either army has done in it.
  const stars = list.reduce((n,own,i) => n+Math.max(medalCount(own),medalCount(c.medals[faction === 'kc' ? 'ld' : 'kc'][i])),0);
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

// Versions 3.1 and 4.0 sent everybody back to the start, by the wish of the
// player: rank, research and both journeys begin again. What a save held before
// stays in its `trail`, unread.
const SAGA = 5;

export function loadCareer(): Career {
  const empty: Career = { faction: 'kc', stars: 0, researchVersion: 2, upgrades: { kc: {}, ld: {} }, wins: 0, games: 0, best: 0,
    medals: { kc: [], ld: [] }, reach: { kc: 0, ld: 0 }, merit: 0, hailed: 0, saga: SAGA };
  try {
    // Import V0.1 records without modifying their key.
    const raw = JSON.parse(localStorage.getItem(KEY) || localStorage.getItem('ql2.awaken.records.v1') || '{}');
    const kept = { ...empty, faction: raw.faction === 'ld' ? 'ld' : 'kc', games: count(raw.games), wins: count(raw.wins),
      best: Number.isFinite(raw.best) && raw.best > 0 ? raw.best : 0, ...(raw.archive ? { archive: raw.archive } : {}) } as Career;
    if (raw.saga !== SAGA) {
      if (raw.stars || raw.medals || raw.upgrades || raw.trail)
        kept.trail = { saga: raw.saga, stars: raw.stars, merit: raw.merit, upgrades: raw.upgrades, medals: raw.medals, reach: raw.reach, route: raw.route, before: raw.trail };
      // Written at once, so that the new start never starts over again.
      persist(kept);
      return kept;
    }
    const won = (faction: Faction) => blank(i => Math.min(7,count(raw.medals?.[faction]?.[i])));
    const open = (faction: Faction) => Math.min(LENGTH,count(raw.reach?.[faction]));
    const career: Career = { ...kept, stars: count(raw.stars), merit: count(raw.merit), hailed: count(raw.hailed),
      medals: { kc: won('kc'), ld: won('ld') }, reach: { kc: open('kc'), ld: open('ld') }, ...(raw.trail ? { trail: raw.trail } : {}) };
    const rank = rankOf(career.stars).index;
    for (const faction of ['kc','ld'] as const) for (const kind of [...BUILDINGS, ...TROOPS]) {
      const levels: Levels = {};
      for (const track of tracksOf(kind)) {
        const level = Math.min(capOf(kind,rank),count(raw.upgrades?.[faction]?.[kind]?.[track]));
        if (level) levels[track] = level;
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

// How good the enemy is in each of the hundred missions, from 0 to 54. In the
// first five he still learns the game along with the player. After that he is
// somebody who knows it, and gets better after every single one, though never
// by much at a time.
export const gradeOf = (index: number) => 12+index/99*38-Math.max(0,5-index)*2.3;
// How he goes about it at a grade like that.
export function difficulty(rank: number) {
  const fraction = rank / LADDER;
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
    // How fast an army grows, compared to the rest.
    ease: Math.min(1,.46+rank*.07),
    // How many attacks it can lead at the same time.
    fronts: rank < 8 ? 1 : rank < 26 ? 2 : 3,
  };
}

// The commander on the other side holds the same rank and has been given just
// as many points for research. He spreads them evenly over everything he can
// field, one level at a time, the simple things first, until none are left.
export function spread(kinds: readonly Kind[], points: number, rank: number): Research {
  const plan: Research = {}, order = [...kinds].sort((a,b) => classOf(a)-classOf(b));
  for (let level=0;level<15 && points > 0;level++) for (let slot=0;slot<3;slot++) for (const kind of order) {
    const track = tracksOf(kind)[slot];
    if (!track || capOf(kind,rank) <= level || points < price(level)) continue;
    points -= price(level);
    (plan[kind] ??= {})[track] = level+1;
  }
  return plan;
}
