import type { Base, Faction, Unit, Work } from './arsenal';
import { Field, layouts, type Biome, type LayoutName, type Posts } from './fields';
import { CARGOES, type Gear, type Goal, type GoalType, type Quarry, type Style } from './goals';
import { JOURNEYS } from './journeys';
import { oldRow, trails } from './legacy';

export type { Goal, GoalType, Style };

type Commander = {
  name: string;
  // Structure, how many of it, and the earliest second at normal pace.
  plan: readonly (readonly [Base, number, number])[];
  // Multipliers on the attack clock, the wave size and the home reserve.
  opening: number; interval: number; size: number; reserve: number;
  // Roster slots in the order this commander likes to train them.
  roster: readonly number[];
};
export const STYLES: Record<Style, Commander> = {
  steady: { name: 'Cân bằng', opening: 1, interval: 1, size: 1, reserve: 1, roster: [0,1,2,3,4,5,6,7,8,9,10,11],
    plan: [['factory',1,10],['yard',1,80],['special',1,175],['yard',2,181],['bunker',1,200],['yard',3,220],['airfield',1,245],
      ['sam',1,280],['yard',4,345],['runway',1,390],['super',1,860]] },
  // Cheap troops from two barracks, sent early and often.
  rush: { name: 'Đánh nhanh', opening: .55, interval: .72, size: .85, reserve: .9, roster: [0,3,1,0,4,3,1,2,4,5,6,8],
    plan: [['barracks',2,4],['factory',1,24],['yard',1,120],['factory',2,190],['special',1,240],['yard',2,270],['sam',1,330],
      ['airfield',1,430],['runway',1,500],['super',1,1150]] },
  // Layers of guns at home, then few but heavy pushes.
  turtle: { name: 'Phòng thủ', opening: 1.7, interval: 1.45, size: 1.55, reserve: 1.45, roster: [1,4,5,7,6,4,5,8,2,7,11],
    plan: [['yard',1,8],['tower',2,20],['factory',1,40],['bunker',1,110],['tower',3,130],['yard',2,150],['special',1,185],['sam',1,215],
      ['bunker',2,260],['tower',4,280],['yard',3,320],['sam',2,350],['bunker',3,420],['airfield',1,500],['sam',3,540],['runway',1,620],['super',1,640]] },
  // Straight to the airfields, behind a thin ground screen.
  air: { name: 'Không quân', opening: 1.15, interval: .95, size: 1, reserve: 1, roster: [9,0,9,3,10,9,6,10,11,9],
    plan: [['factory',1,10],['yard',1,55],['airfield',1,125],['tower',2,140],['runway',1,170],['special',1,230],['yard',2,240],
      ['airfield',2,290],['runway',2,320],['sam',1,350],['yard',3,380],['bunker',1,430],['super',1,980]] },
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
// a third larger, with nothing where it was before. A match is finished on the map and under the terms it was started on, whatever has
// changed since.
export const EDITION = 12;
export function missionOf({mission,edition = 0,faction}: { mission: number; edition?: number; faction: Faction }): MissionPlan {
  if (edition > 7) return journeys[faction].missions[mission];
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
export const fieldOf = (m: MissionPlan, edition = EDITION) => new Field(m.layout,m.biome,m.seed,m.flip,edition > 2,postsOf(m));

const minutes = (n: number) => n*60;
const clock = (n: number) => Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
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

// Quick wins earn the second medal. A defence is timed, so it is judged by
// the health of the headquarters instead. What there is to bring home or to
// look after counts for the last one.
export function parTime(m: MissionPlan) {
  const {goal} = m;
  switch (goal.type) {
    case 'raze': case 'storm': return minutes(m.level < 18 ? 11 : 12);
    case 'hold': return goal.seconds+minutes(4);
    case 'trek': return goal.seconds ? goal.seconds+minutes(2) : minutes(8);
    case 'hunt': return goal.seconds;
    case 'supply': return minutes(11);
    case 'strike': case 'slay': return goal.seconds ? goal.seconds*.75 : minutes(m.raid ? 9 : 11);
    case 'rescue': return minutes(m.raid ? 10 : 12);
    case 'ambush': case 'toll': return minutes(12);
    case 'final': return minutes(21);
    case 'survive': case 'escort': case 'guard': return 0;
  }
}
export function medalText(m: MissionPlan): readonly [string, string, string] {
  const par = parTime(m), {goal} = m;
  return ['Thắng',
    par ? 'Dưới ' + clock(Math.round(par)) : goal.type === 'escort' ? `Mất nhiều nhất 1 ${goal.sea ? 'tàu' : 'xe'}` : goal.type === 'guard' ? 'Không mất cái nào' : 'HQ còn 85% máu',
    goal.type === 'trek' ? `Cứu ${goal.units+3} đơn vị` : goal.type === 'rescue' ? `Cứu ${goal.units+2} con tin` : m.raid ? 'Còn 5 đơn vị' : 'HQ còn 60% máu'];
}
