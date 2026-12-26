import type { Base } from './arsenal';
import { Field, layouts, type Biome, type LayoutName } from './fields';

export type Goal =
  | { type: 'raze' }
  | { type: 'storm' }
  | { type: 'hold'; sites: number; seconds: number }
  | { type: 'survive'; seconds: number }
  | { type: 'trek'; units: number }
  | { type: 'hunt'; seconds: number }
  | { type: 'supply'; crates: number };
export type GoalType = Goal['type'];

export type Style = 'steady' | 'rush' | 'turtle' | 'air';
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

const chapterNames: readonly (readonly [string, Biome])[] = [
  ['Khởi Binh','jungle'], ['Đồng Bằng','plains'], ['Cát Đỏ','desert'], ['Đèo Mây','jungle'], ['Tuyết Đầu Mùa','snow'],
  ['Thảo Nguyên','plains'], ['Biển Cát','desert'], ['Rừng Thẳm','jungle'], ['Đỉnh Băng','snow'], ['Đất Cháy','desert'], ['Tổng Tiến Công','plains'],
];
const minutes = (n: number) => n*60;
const raze: Goal = { type: 'raze' }, storm: Goal = { type: 'storm' };
const hold = (sites: number, m: number): Goal => ({ type: 'hold', sites, seconds: minutes(m) });
const survive = (m: number): Goal => ({ type: 'survive', seconds: minutes(m) });
const hunt = (m: number): Goal => ({ type: 'hunt', seconds: minutes(m) });
const trek = (units: number): Goal => ({ type: 'trek', units });
const supply = (crates: number): Goal => ({ type: 'supply', crates });

type Row = readonly [name: string, layout: LayoutName, goal: Goal, style: Style, biome?: Biome];
const table: readonly Row[] = [
  ['Trạm Gác Ven Sông','bend',raze,'steady'],
  ['Thùng Hàng Thất Lạc','corners',supply(4),'steady'],
  ['Đồi Ba Cửa','gorge',hold(2,1.5),'steady'],
  ['Giữ Làng','bastion',survive(4),'rush'],
  ['Cầu Đôi','narrows',raze,'steady'],

  ['Đồng Lúa','steppe',raze,'rush'],
  ['Bãi Vượt Cạn','fords',storm,'turtle'],
  ['Đoàn Xe Đêm','trek',trek(5),'steady'],
  ['Bãi Biển Đầu Tiên','coast',raze,'steady'],
  ['Tường Thành Cũ','fortress',raze,'turtle'],

  ['Bão Cát','valleys',raze,'rush'],
  ['Vịnh Cát','bay',hold(2,2),'steady'],
  ['Pháo Đài Đất Nung','camps',storm,'turtle'],
  ['Cửa Hẻm','redoubt',survive(5),'steady'],
  ['Tên Lửa Trong Cát','fortress',hunt(9),'turtle'],

  ['Vượt Đèo','gorge',raze,'steady'],
  ['Săn Diều Hâu','bend',raze,'air'],
  ['Băng Rừng','trek',trek(6),'rush'],
  ['Eo Biển Rừng','strait',hold(2,2.5),'rush'],
  ['Cổng Rừng','maze',raze,'turtle'],

  ['Tuyết Rơi','steppe',raze,'rush'],
  ['Vịnh Băng','fjord',raze,'steady'],
  ['Vây Trong Tuyết','bastion',survive(6),'rush'],
  ['Hàng Rơi Sườn Núi','gorge',supply(8),'steady'],
  ['Đường Băng Địch','corners',raze,'air'],

  ['Đầm Nước Mặn','lagoon',hold(2,3),'steady'],
  ['Năm Cây Cầu','delta',raze,'steady'],
  ['Mũi Hải Đăng','cape',hold(2,3),'air'],
  ['Bầu Trời Lửa','redoubt',survive(6),'air'],
  ['Đòn Phủ Đầu','narrows',hunt(10),'turtle'],

  ['Mê Cung Cát','maze',raze,'rush'],
  ['Mỏ Dầu','delta',hold(2,3),'rush'],
  ['Hải Trình Lửa','convoy',trek(7),'steady'],
  ['Pháo Đài Cảng','port',storm,'turtle'],
  ['Vua Tăng','steppe',raze,'turtle'],

  ['Rừng Không Ngủ','bastion',survive(7),'rush'],
  ['Quần Đảo Rừng','islands',raze,'air'],
  ['Căn Cứ Ẩn','maze',hunt(10),'turtle'],
  ['Thùng Hàng Trôi','lagoon',supply(10),'rush'],
  ['Tổ Đại Bàng','gorge',raze,'air'],

  ['Vành Đai Băng','camps',storm,'turtle'],
  ['Đường Mòn Trắng','trek',trek(8),'rush'],
  ['Lưỡi Dao Băng','valleys',raze,'rush'],
  ['Đảo Cô Độc','citadel',survive(7),'steady'],
  ['Thành Trì Tuyết','fortress',raze,'turtle'],

  ['Biển Lửa','islands',raze,'rush'],
  ['Cướp Trời','steppe',hold(2,4),'air'],
  ['Cảng Thép','port',storm,'turtle'],
  ['Đếm Ngược','corners',hunt(9),'turtle'],
  ['Lò Lửa','bastion',survive(8),'air'],

  ['Cửa Biển','strait',raze,'air','plains'],
  ['Ba Mũi Giáp Công','gorge',hold(2,4),'rush','snow'],
  ['Đảo Thép','citadel',survive(8),'rush','jungle'],
  ['Phá Tường','fortress',storm,'turtle','desert'],
  ['Tổng Tiến Công','delta',raze,'turtle','plains'],
];

export const CHAPTER = 5;
export type MissionPlan = {
  index: number; name: string; chapter: number; layout: LayoutName; biome: Biome; goal: Goal; style: Style;
};
const mission = ([name,layout,goal,style,biome]: Row, index: number): MissionPlan => {
  const chapter = Math.floor(index/CHAPTER);
  return { index, name, chapter, layout, goal, style, biome: biome ?? chapterNames[chapter][1] };
};
export const MISSIONS: readonly MissionPlan[] = table.map(mission);

// Missions that took to the sea in the second edition. A match saved before
// that is finished on the map it was started on. The third edition brought
// cover and hills to climb.
export const EDITION = 3;
const former: Readonly<Record<number, Row>> = {
  8: ['Ngã Ba Chợ','valleys',supply(6),'steady'],
  11: ['Ốc Đảo','corners',hold(2,2),'steady'],
  18: ['Ba Thung Lũng','valleys',hold(2,2.5),'rush'],
  21: ['Trạm Băng','camps',storm,'steady'],
  25: ['Đồng Cỏ Gió','steppe',hold(2,3),'steady'],
  27: ['Bờ Bên Kia','fords',storm,'turtle'],
  32: ['Vượt Sa Mạc','trek',trek(7),'steady'],
  33: ['Thành Cát','fortress',storm,'turtle'],
  36: ['Khúc Sông Đen','bend',hold(2,3.5),'air'],
  38: ['Kho Quân Nhu','corners',supply(10),'rush'],
  43: ['Bảy Phút Sinh Tử','redoubt',survive(7),'steady'],
  45: ['Sông Lửa','delta',raze,'rush'],
  47: ['Vành Đai Thép','camps',storm,'turtle'],
  50: ['Cửa Ngõ','narrows',raze,'air','plains'],
  52: ['Đêm Trước','redoubt',survive(8),'rush','jungle'],
};
export function missionOf(setup: { mission: number; edition?: number }) {
  const row = setup.edition ? undefined : former[setup.mission];
  return row ? mission(row,setup.mission) : MISSIONS[setup.mission];
}
export const CHAPTERS = chapterNames.map(([name],index) => ({
  name, index, missions: MISSIONS.filter(m => m.chapter === index),
}));

// The same battlefield is mirrored and its cliffs redrawn when it returns.
export const fieldOf = (m: MissionPlan, edition = EDITION) => new Field(m.layout,m.biome,7001+m.index*613,m.index%2 === 1,edition > 2);

const clock = (n: number) => Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
export function goalText(goal: Goal) {
  switch (goal.type) {
    case 'raze': return 'Phá HQ địch';
    case 'storm': return 'Chiếm mọi cứ điểm địch';
    case 'hold': return `Giữ ${goal.sites} cứ điểm trong ${clock(goal.seconds)}`;
    case 'survive': return `Bảo vệ HQ trong ${clock(goal.seconds)}`;
    case 'trek': return `Đưa ${goal.units} đơn vị tới điểm rút`;
    case 'hunt': return `Phá siêu vũ khí trong ${clock(goal.seconds)}`;
    case 'supply': return `Gom ${goal.crates} thùng hàng trước địch`;
  }
}
export const naval = (m: MissionPlan) => !!layouts[m.layout] && 'sea' in layouts[m.layout];
export const GOAL_NAMES: Record<GoalType, string> = {
  raze: 'Phá hủy', storm: 'Công thành', hold: 'Chiếm giữ', survive: 'Phòng thủ', trek: 'Đột phá', hunt: 'Truy diệt', supply: 'Tiếp tế',
};

// Quick wins earn the second medal. A defence is timed, so it is judged by
// the health of the headquarters instead.
export function parTime(m: MissionPlan) {
  switch (m.goal.type) {
    case 'raze': return minutes(12+Math.floor(m.index/9));
    case 'storm': return minutes(10+Math.floor(m.index/12));
    case 'hold': return m.goal.seconds+minutes(5);
    case 'trek': return minutes(7);
    case 'hunt': return m.goal.seconds*.7;
    case 'supply': return minutes(4+m.goal.crates*.5);
    case 'survive': return 0;
  }
}
export function medalText(m: MissionPlan): readonly [string, string, string] {
  const par = parTime(m);
  return ['Thắng',
    par ? 'Dưới ' + clock(Math.round(par)) : 'HQ còn 85% máu',
    m.goal.type === 'trek' ? `Cứu ${m.goal.units+3} đơn vị` : 'HQ còn 60% máu'];
}
