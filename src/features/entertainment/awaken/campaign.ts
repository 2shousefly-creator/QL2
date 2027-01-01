import type { Faction, Unit, Work } from './arsenal';
import { Field, layouts, type Biome, type LayoutName, type Posts } from './fields';
import { CARGOES, type Gear, type Goal, type GoalType, type Quarry, type Style } from './goals';
import { JOURNEYS } from './journeys';
import { oldRow, trails } from './legacy';

export type { Goal, GoalType, Style };

type Commander = {
  name: string;
  // Multipliers on the attack clock, the wave size and the home reserve.
  opening: number; interval: number; size: number; reserve: number;
  // Roster slots in the order this commander likes to train them.
  roster: readonly number[];
};
export const STYLES: Record<Style, Commander> = {
  steady: { name: 'Cân bằng', opening: 1, interval: 1, size: 1, reserve: 1, roster: [0,1,2,3,4,5,6,7,8,9,10,11] },
  // Cheap troops from two barracks, sent early and often.
  rush: { name: 'Đánh nhanh', opening: .55, interval: .72, size: .85, reserve: .9, roster: [0,3,1,0,4,3,1,2,4,5,6,8] },
  // Layers of guns at home, then few but heavy pushes.
  turtle: { name: 'Phòng thủ', opening: 1.7, interval: 1.45, size: 1.55, reserve: 1.45, roster: [1,4,5,7,6,4,5,8,2,7,11] },
  // Straight to the airfields, behind a thin ground screen.
  air: { name: 'Không quân', opening: 1.15, interval: .95, size: 1, reserve: 1, roster: [9,0,9,3,10,9,6,10,11,9] },
};

export const CHAPTER = 5;
export type MissionPlan = {
  // Its place in the journey, and how strong the enemy is there, from 0 to 54.
  index: number; level: number;
  name: string; chapter: number; layout: LayoutName; biome: Biome; goal: Goal; style: Style;
  // Where the dice of the battlefield start and whether it is mirrored.
  seed: number; flip: boolean;
  // Without a base of its own, the player's army has to do with what it brings.
  raid?: boolean;
  // Without one, the enemy comes over the edge of the map.
  loose: boolean;
  gear?: Gear;
  // The units it shows off, see lessons.ts.
  star?: readonly Unit[];
  // Why this battle is fought and what came of it.
  brief: string; outcome: string;
};
const LOOSE: ReadonlySet<GoalType> = new Set<GoalType>(['storm','survive','trek','rescue','escort','ambush','guard']);
// Each army has a journey of its own. The same kind of ground comes back
// with other cliffs and the other way round in the journey of the other one.
function travel(faction: Faction) {
  const {name,prologue,finale,chapters} = JOURNEYS[faction], last = chapters.length*CHAPTER-1;
  const list = chapters.map((c,chapter) => ({ name:c.name, intro:c.intro, index:chapter,
    missions: c.missions.map(([title,layout,goal,style,brief,outcome,extra],i): MissionPlan => {
      const index = chapter*CHAPTER+i, {biome = c.biome,raid = goal.type === 'trek',loose = raid || LOOSE.has(goal.type),gear,star} = typeof extra === 'string' ? { biome:extra } : extra ?? {};
      return { index, level:Math.round(index*TOP/last), name:title, chapter, layout, goal, style, brief, outcome, biome, raid, loose, gear, star,
        seed:(faction === 'kc' ? 30011 : 70013)+index*617, flip:index%2 === (faction === 'kc' ? 1 : 0) };
    }) }));
  return { name, prologue, finale, chapters:list, missions:list.flatMap(c => c.missions) };
}
// What the last mission of all asks for.
const TOP = 54;
const journeys = { kc: travel('kc'), ld: travel('ld') };
export const journeyOf = (faction: Faction) => journeys[faction];
export const LENGTH = journeys.kc.missions.length;
// Where somebody stands on the present journey who got so far on one of
// fifty-five missions.
export const OLD_LENGTH = 55;
export const nowadays = (mission: number) => Math.round(mission*(LENGTH-1)/(OLD_LENGTH-1));

// The second edition took missions to the sea, the third brought cover and
// hills to climb, the fourth gave each army its own journey, the fifth set the
// tempo of every mission, the sixth lets the enemy grow for as long as a match
// goes on, in the seventh both armies race for the crates of a mission one by
// one, the eighth tells the story anew in a hundred missions and since the
// ninth an enemy with a base lives by the rules of the player. The eleventh
// scatters supplies to be found all over the field, and the twelfth has maps
// a third larger, with nothing where it was before. The thirteenth brings
// electricity, larger maps still and three objectives to every mission. The
// fourteenth has mountains and hills with a shape of their own, and villages.
// The fifteenth goes out into the countryside, and four maps that came back
// again and again have been laid out anew.
// A match is finished on the map and under the terms it was started on, whatever
// has changed since.
export const EDITION = 15;
// The oldest edition a saved match can still be played on with.
export const OLDEST = 13;
// Where a mission was fought before the fifteenth edition.
const FORMER: Partial<Record<LayoutName, LayoutName>> = { steppe2:'steppe', valleys2:'valleys', corners2:'corners', narrows2:'narrows' };
const MOVED: Record<Faction, Readonly<Record<number, readonly [LayoutName, Biome]>>> = {
  kc: { 0:['bend','jungle'], 3:['corners','jungle'], 4:['bastion','jungle'], 6:['delta','plains'], 12:['delta','jungle'],
    63:['bend','jungle'], 65:['bend','jungle'], 66:['gorge','jungle'], 68:['bastion','jungle'] },
  ld: { 5:['bend','jungle'], 7:['narrows','jungle'], 9:['trek','jungle'], 12:['delta','plains'],
    76:['maze','jungle'], 77:['bastion','jungle'], 78:['trek','jungle'], 79:['fords','jungle'] },
};
export function missionOf({mission,edition = 0,faction}: { mission: number; edition?: number; faction: Faction }): MissionPlan {
  if (edition > 7) {
    const plan = journeys[faction].missions[mission], [layout,biome] = edition > 14 ? [] : MOVED[faction][mission] ?? [FORMER[plan.layout],plan.biome];
    return layout ? { ...plan, layout, biome:biome! } : plan;
  }
  const later = edition > 3, [name,layout,aim,style,biome] = later ? trails[faction][mission] : oldRow(mission,edition);
  let goal = edition === 4 ? oldRow(mission,edition)[2] : aim;
  // Crates used to be scattered all over the map, all of the same kind.
  if (later && edition < 7 && goal.type === 'supply') goal = { type:'supply', crates:goal.crates };
  const index = nowadays(mission), raid = goal.type === 'trek';
  return { index, level:mission, name, chapter:Math.floor(index/CHAPTER), layout, goal, style, biome:biome!, brief:'', outcome:'', raid, loose:LOOSE.has(goal.type),
    seed:(later ? faction === 'kc' ? 20011 : 60013 : 7001)+mission*613, flip:mission%2 === (later && faction === 'ld' ? 0 : 1) };
}
// The posts a mission is about, where the map brings none.
export function postsOf({goal,layout,gear}: MissionPlan): Posts | undefined {
  const sea = 'sea' in layouts[layout];
  switch (goal.type) {
    case 'strike': return { n:goal.count, where:sea && gear === 'navy' ? 'shore' : 'rear' };
    case 'rescue': return { n:goal.camps, where:sea && gear === 'navy' ? 'shore' : 'wide' };
    case 'slay': return goal.mark === 'flagship' ? undefined : { n:goal.count, where:'lair' };
    case 'escort': return { n:3, where:'road' };
    case 'guard': return { n:goal.count, where:'own' };
    case 'final': return { n:3, where:'rear' };
  }
}
export const fieldOf = (m: MissionPlan, edition = EDITION) => new Field(m.layout,m.biome,m.seed,m.flip,edition,postsOf(m));

export const clock = (n: number) => Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
const within = (seconds: number) => seconds ? ` trong ${clock(seconds)}` : '';
export const WORK_NAMES: Record<Work, string> = {
  lab: 'cơ sở nghiên cứu', radar: 'đài phát sóng', depot: 'kho đạn', reactor: 'lò năng lượng', prison: 'trại giam', clinic: 'bệnh xá', ward: 'máy phát khiên',
};
export const QUARRY_NAMES: Record<Quarry, string> = { marshal: 'xe chỉ huy', gunship: 'pháo đài bay', flagship: 'soái hạm', colossus: 'cỗ máy đầu đàn' };
export function goalText(goal: Goal) {
  switch (goal.type) {
    case 'raze': return 'Phá HQ địch';
    case 'storm': return 'Chiếm mọi cứ điểm địch';
    case 'hold': return `Giữ ${goal.sites} cứ điểm trong ${clock(goal.seconds)}`;
    case 'survive': return `Bảo vệ HQ trong ${clock(goal.seconds)}`;
    case 'trek': return `Đưa ${goal.units} đơn vị tới điểm rút` + (goal.seconds ? ` sau ${clock(goal.seconds)}` : '');
    case 'hunt': return `Phá siêu vũ khí trước ${clock(goal.seconds)}`;
    case 'supply': return goal.cargo ? `Thu thập ${goal.crates} ${CARGOES[goal.cargo].name} trước địch` : `Gom ${goal.crates} thùng hàng trước địch`;
    case 'strike': return `Phá ${goal.count > 1 ? goal.count+' ' : ''}${WORK_NAMES[goal.work]}` + within(goal.seconds);
    case 'rescue': return `Đưa ${goal.units} con tin về nhà`;
    case 'slay': return `Hạ ${goal.count > 1 ? goal.count+' ' : ''}${QUARRY_NAMES[goal.mark]}` + within(goal.seconds);
    case 'escort': return `Hộ tống ${goal.units}/${goal.total} ${goal.sea ? 'tàu hàng' : 'xe tải'} tới nơi`;
    case 'ambush': return `Chặn ${goal.units} ${goal.sea ? 'tàu hàng' : 'xe tải'} địch`;
    case 'guard': return goal.keep < goal.count ? `Giữ ${goal.keep}/${goal.count} ${WORK_NAMES[goal.work]} trong ${clock(goal.seconds)}` : `Giữ ${goal.count > 1 ? goal.count+' ' : ''}${WORK_NAMES[goal.work]} trong ${clock(goal.seconds)}`;
    case 'toll': return `Bắn ${goal.prey === 'air' ? `rơi ${goal.count} máy bay` : `chìm ${goal.count} tàu`} địch`;
    case 'final': return 'Phá 3 máy phát khiên, rồi phá HQ địch';
  }
}
export const naval = (m: MissionPlan) => !!layouts[m.layout] && 'sea' in layouts[m.layout];
export const GOAL_NAMES: Record<GoalType, string> = {
  raze: 'Phá hủy', storm: 'Công thành', hold: 'Chiếm giữ', survive: 'Phòng thủ', trek: 'Đột phá', hunt: 'Truy diệt', supply: 'Thu thập',
  strike: 'Phá cơ sở', rescue: 'Giải cứu', slay: 'Trảm tướng', escort: 'Hộ tống', ambush: 'Phục kích', guard: 'Bảo vệ', toll: 'Săn diệt', final: 'Quyết chiến',
};
