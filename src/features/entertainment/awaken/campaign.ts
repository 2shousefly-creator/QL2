import type { Base, Faction } from './arsenal';
import { Field, layouts, type Biome, type LayoutName } from './fields';
import { CARGOES, type Goal, type GoalType, type Style } from './goals';
import { JOURNEYS } from './journeys';
import { oldRow } from './legacy';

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
  index: number; name: string; chapter: number; layout: LayoutName; biome: Biome; goal: Goal; style: Style;
  // Where the dice of the battlefield start and whether it is mirrored.
  seed: number; flip: boolean;
  // Why this battle is fought and what came of it.
  brief: string; outcome: string;
};
// Each army has a journey of its own. The same kind of ground comes back
// with other cliffs and the other way round in the journey of the other one.
function travel(faction: Faction) {
  const {name,prologue,finale,chapters} = JOURNEYS[faction];
  const list = chapters.map((c,chapter) => ({ name:c.name, intro:c.intro, index:chapter,
    missions: c.missions.map(([title,layout,goal,style,brief,outcome,biome],i): MissionPlan => {
      const index = chapter*CHAPTER+i;
      return { index, name:title, chapter, layout, goal, style, brief, outcome, biome:biome ?? c.biome,
        seed:(faction === 'kc' ? 20011 : 60013)+index*613, flip:index%2 === (faction === 'kc' ? 1 : 0) };
    }) }));
  return { name, prologue, finale, chapters:list, missions:list.flatMap(c => c.missions) };
}
const journeys = { kc: travel('kc'), ld: travel('ld') };
export const journeyOf = (faction: Faction) => journeys[faction];
export const LENGTH = journeys.kc.missions.length;

// The second edition took missions to the sea, the third brought cover and
// hills to climb, the fourth gave each army its own journey, the fifth set the
// tempo of every mission, the sixth lets the enemy grow for as long as a match
// goes on and in the seventh both armies race for the crates of a mission one
// by one. A match is finished on the map and under the terms it was started
// on, whatever has changed since.
export const EDITION = 7;
export function missionOf({mission,edition,faction}: { mission: number; edition?: number; faction: Faction }): MissionPlan {
  if (edition && edition > 3) {
    const plan = journeys[faction].missions[mission];
    // Crates used to be scattered all over the map, all of the same kind.
    const goal = edition < 7 && plan.goal.type === 'supply' ? { type:'supply', crates:plan.goal.crates } as const : plan.goal;
    return { ...plan, goal:edition > 4 ? goal : oldRow(mission,edition)[2] };
  }
  const [name,layout,goal,style,biome] = oldRow(mission,edition);
  return { index:mission, name, chapter:Math.floor(mission/CHAPTER), layout, goal, style, biome:biome!, seed:7001+mission*613, flip:mission%2 === 1,
    brief:'', outcome:'' };
}
export const fieldOf = (m: MissionPlan, edition = EDITION) => new Field(m.layout,m.biome,m.seed,m.flip,edition > 2);

const minutes = (n: number) => n*60;
const clock = (n: number) => Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
export function goalText(goal: Goal) {
  switch (goal.type) {
    case 'raze': return 'Phá HQ địch';
    case 'storm': return 'Chiếm mọi cứ điểm địch';
    case 'hold': return `Giữ ${goal.sites} cứ điểm trong ${clock(goal.seconds)}`;
    case 'survive': return `Bảo vệ HQ trong ${clock(goal.seconds)}`;
    case 'trek': return `Đưa ${goal.units} đơn vị tới điểm rút` + (goal.seconds ? ` sau ${clock(goal.seconds)}` : '');
    case 'hunt': return `Phá siêu vũ khí trước ${clock(goal.seconds)}`;
    case 'supply': return goal.cargo ? `Thu thập ${goal.crates} ${CARGOES[goal.cargo].name} trước địch` : `Gom ${goal.crates} thùng hàng trước địch`;
  }
}
export const naval = (m: MissionPlan) => !!layouts[m.layout] && 'sea' in layouts[m.layout];
export const GOAL_NAMES: Record<GoalType, string> = {
  raze: 'Phá hủy', storm: 'Công thành', hold: 'Chiếm giữ', survive: 'Phòng thủ', trek: 'Đột phá', hunt: 'Truy diệt', supply: 'Thu thập',
};

// Quick wins earn the second medal. A defence is timed, so it is judged by
// the health of the headquarters instead.
export function parTime(m: MissionPlan) {
  switch (m.goal.type) {
    case 'raze': case 'storm': return minutes(m.index < 18 ? 10 : 11);
    case 'hold': return m.goal.seconds+minutes(3.5);
    case 'trek': return m.goal.seconds ? m.goal.seconds+minutes(1.5) : minutes(7);
    case 'hunt': return m.goal.seconds;
    case 'supply': return minutes(10);
    case 'survive': return 0;
  }
}
export function medalText(m: MissionPlan): readonly [string, string, string] {
  const par = parTime(m);
  return ['Thắng',
    par ? 'Dưới ' + clock(Math.round(par)) : 'HQ còn 85% máu',
    m.goal.type === 'trek' ? `Cứu ${m.goal.units+3} đơn vị` : 'HQ còn 60% máu'];
}
