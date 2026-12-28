export type Side = 0 | 1 | 2;
export const GUARD = 2;
export type Faction = 'kc' | 'ld';
export const FACTIONS = { kc: 'Kháng Chiến', ld: 'Liên Đoàn' };
export type Point = { x: number; z: number };
export type Gun = 'burst' | 'rocket' | 'cannon' | 'howitzer' | 'sniper' | 'pulse' | 'plasma'
  | 'salvo' | 'flame' | 'fusion' | 'grenade' | 'nova' | 'drone' | 'bomb' | 'torpedo' | 'cruise' | 'naval'
  | 'mine' | 'nuke' | 'orbital';
export const BUILDINGS = ['hq','yard','barracks','factory','special','airfield','runway','shipyard','tower','bunker','sam','bastion','super'] as const;
export const ROSTER = {
  kc: ['lynx','scorpion','owl','coyote','armadillo','jaguar','porcupine','mammoth','salamander','dragonfly','hawk','leviathan','piranha','octopus','orca'],
  ld: ['ares','tyr','vulcan','heimdall','mars','zeus','artemis','apollo','atlas','horus','valkyrie','seraphim','triton','njord','neptune'],
} as const;
export const TROOPS = [...ROSTER.kc, ...ROSTER.ld] as const;
// What missions are about: installations, and those who are escorted, freed or
// hunted down. Nobody builds, trains or researches any of them.
export const WORKS = ['lab','radar','depot','reactor','prison','clinic','ward'] as const;
export const CREW = ['captive','truck','marshal','freighter'] as const;
export type Work = typeof WORKS[number];
export type Crew = typeof CREW[number];
export type Base = typeof BUILDINGS[number];
export type Unit = typeof TROOPS[number];
// Everything that moves.
export type Mover = Unit | Crew;
export type Kind = Base | Unit | Work | Crew;
// Design distances are in construction cells. Convert once at the data
// boundary. Positions, collision, paths, rendering and profiles use world units.
export const CELL = 3;
export const BURN_SHARE = .1;
export const JET_ENERGY = 100;
export const VOLLEY_COST = 5;
export const world = (squares: number) => squares * CELL;
export const MAMMOTH_SPEED = world(27);
export const APOLLO_SPEED = world(4.5);
// Missiles fly slowly enough for the eye to follow. What is left of the full
// speed of their kind, launcher by launcher: interceptors keep the most, and
// what a soldier carries keeps the least.
export const FLIGHT: Partial<Record<Kind, number>> = {
  hawk:.75, valkyrie:.75, sam:.73, porcupine:.72, artemis:.72, salamander:.75, scorpion:.55, tyr:.57, horus:.62, dragonfly:.62,
};
// The missiles of air defence run down even the fastest fighter there is with
// speed to spare.
export const AA_SPEED = world(22);
const chase = (k: Kind) => AA_SPEED*FLIGHT[k]!;
// How far away friends come running when one of them has an enemy in sight.
export const SUPPORT_RANGE = world(8);
export const artillery = (k: Kind) => k === 'mammoth' || k === 'apollo' || k === 'octopus';

// Scorpion mines. The trigger, the blast and the ground they light up all
// share one radius.
export const MINES = 5;
export const MINE_RADIUS = world(1.25);
export const MINE_TIME = 3;
export const MINE_POWER = 1.75;
export const MINE_GLOW = 1;

// Local muzzle coordinates shared by the meshes and weapon simulation. The
// barrels of one gun fire in turn from each `side`. `forward` is measured from
// the ring the weapon turns on, which sits `pivot` ahead of the hull's middle.
// `rise` and `reach` set a barrel apart from `height` and `forward`. A
// launcher fills its cells row by row.
export type Mount = { side: readonly number[]; rise?: readonly number[]; reach?: readonly number[]; height: number; forward: number; pivot?: number; cells?: { row: number; wide: number; high: number } };
const single = (height: number, forward: number, pivot = 0): Mount => ({ side: [0], height, forward, pivot });
const twin = (offset: number, height: number, forward: number, pivot = 0): Mount => ({ side: [-offset,offset], height, forward, pivot });
const block = (row: number, wide: number, high: number, height: number, forward: number, pivot = 0): Mount =>
  ({ side: [0], height, forward, pivot, cells: { row, wide, high } });
export const mounts: Partial<Record<Kind, Mount>> & Record<'towers' | 'bunkers', Record<Faction, Mount>> = {
  towers: { kc: single(4.53,3.04), ld: single(2.06,2.96) },
  bunkers: { kc: twin(.85,2.42,5.26), ld: twin(.77,2.33,5.06) },
  sam: twin(.997,3.04,1.61), bastion: twin(1.5,.75,1.5),
  lynx: single(1.05,.86), scorpion: single(1.12,.72), owl: single(.24,1.75),
  coyote: single(1.19,1.01,-.48), armadillo: single(.894,1.78,.25), jaguar: twin(.198,1.18,3.14,.02),
  porcupine: { side: [-.43,.43,-.145,.145], height: 2.2, forward: .96, pivot: -.56 }, mammoth: single(4.5,2.82,-1.04), salamander: twin(.464,2.36,.41,-.7),
  dragonfly: single(-.29,1.7), hawk: twin(.62,-.055,.2), 
  leviathan: { side: [-.077,.68,.077,-.68], rise: [0,.31,0,.31], reach: [0,-.95,0,-.95], height: -.29, forward: 1.83 },
  piranha: twin(.36,.5,1.15), octopus: block(4,.24,.16,1.12,.42), orca: single(.086,3.19),
  ares: single(1.08,.9), tyr: single(1.35,.7), vulcan: single(.95,1.15),
  heimdall: twin(.26,1.26,.96,-.1), mars: single(1.24,2.62,-.16), zeus: single(1.66,3.58,-.3),
  artemis: { side: [-.39,.39,-.39,.39], rise: [.098,.098,-.098,-.098], height: 1.7, forward: .45, pivot: -.36 }, apollo: block(5,.27,.19,2.25,.37,-.32), atlas: twin(1.06,2.12,1.75),
  horus: { side: [-.582,.582,-.458,.458], height: -.11, forward: .5 }, valkyrie: twin(.9,-.05,0), 
  seraphim: { side: [-.132,.51,.132,-.51], reach: [0,-2.12,0,-2.12], height: -.127, forward: 2.33 },
  triton: twin(.04,.73,.74,.76), njord: single(1.02,1.62,1.34), neptune: twin(.288,1.332,2.21),
};
// Where the second weapon of a unit fires from.
export const racks: Partial<Record<Kind, Mount>> = {
  orca: { side: [-.162,.162,-.162,.162], reach: [0,0,-.41,-.41], height: .62, forward: -1.32 },
  atlas: twin(.56,3.19,-.255), njord: { side: [-.3,.3,-.1,.1], height: .96, forward: .8, pivot: -1.24 },
  neptune: { side: [-.749,.749,-.358,.358,-.358,.358,-.749,.749], rise: [.189,.189,-.189,-.189,.189,.189,-.189,-.189], height: 2.873, forward: .7, pivot: -1.86 }, dragonfly: twin(.62,-.17,.4), octopus: twin(.127,1.04,1.24,1.38), bastion: twin(.55,2.6,.7),
};
// How far above the line of sight a homing missile leaves its rail.
export const LOFT = .54;
// Rounds of one volley and the seconds between them.
export const volley = (k: Kind): readonly [rounds: number, gap: number] => k === 'jaguar' ? [2,.35] : k === 'neptune' ? [2,.16] : k === 'artemis' ? [4,.12] :
  k === 'octopus' ? [8,.075] : k === 'apollo' ? [10,.075] : [1,0];
// The bow guns of the Octopus join in behind its rockets.
export const BOW_GUNS = [.7,.86] as const;
// Where each turret of the battleship stands along the hull, and how far its
// guns look over the ones in front.
export const TURRETS = [3.2,1.62,-3.3] as const;
export const TURRET_RISE = [.08,.6,0] as const;
// How wide each unit looks, in degrees around the way it faces. Buildings
// keep watch all round.
const VIEW: Partial<Record<Kind, number>> = {
  lynx:105, scorpion:90, owl:60, ares:100, tyr:90, vulcan:90,
  coyote:115, armadillo:80, jaguar:80, heimdall:110, mars:80, zeus:75,
  porcupine:110, artemis:110, mammoth:65, apollo:65, salamander:80, atlas:120,
  dragonfly:150, horus:140, hawk:110, valkyrie:110, leviathan:200, seraphim:200,
  piranha:130, triton:150, octopus:140, njord:160, orca:110, neptune:190,
};
export const viewDegrees = (k: Kind) => VIEW[k] ?? 360;
export const viewAngle = (k: Kind) => viewDegrees(k)*Math.PI/180;
export const cells = (world: number) => world / CELL;
export const cellText = (world: number) => cells(world).toLocaleString('vi-VN', {maximumFractionDigits: 2});
export const HQ_INCOME = [600, 900, 1200, 1500, 1800];
export const INCOME_STEP = 14;
export const HQ_CAP = [20, 32, 47, 65, 90];
export const TARGETS = ['Lính','Xe quân sự','Xe đặc biệt','Trực thăng','Tiêm kích','Công trình','Tàu'] as const;
export const SHIP = 6;
type Factors = [number, number, number, number, number, number, number];
export const STATS = ['hp','armor','damage','range','cycle','sight','speed','splash'] as const;
type Attributes = Record<typeof STATS[number], number>;
type Sheet = [hp: number, armor: number, damage: number, range: number,
  rpm: number, sight: number, speed: number, splash: number];

// A second battery with its own reload, which follows the researched rate. Its
// missiles do `power` of the damage of the main weapon. Where they are the
// `only` ones that reach the sky, the guns leave everything that flies alone.
type AirDefense = { range: number; rate: number; power: number; splash?: number; only?: boolean };
// Torpedo tubes on a mount of their own, for whatever floats or dives.
type Tubes = { range: number; rate: number; power: number; factors: Factors };
// Missiles that leave a submarine straight up, for targets ashore and on the
// water. `power` is their share of the damage of the main weapon.
type Cruise = { range: number; rate: number; power: number; factors: Factors };
// Where a unit melts out of sight once it has held its fire for `after`
// seconds: in the woods, while parked, over the treetops, anywhere, or under
// water, where it stays hidden until it fires.
export type Cloak = { after: number; where: 'forest' | 'still' | 'canopy' | 'calm' | 'deep' };
export type Trait = readonly [name: string, text: string];
export interface Profile extends Attributes {
  name: string; role: string; detail: string; weapon: string; traits: readonly Trait[];
  faction?: Faction; group: number; factors: Factors;
  hq: number; producer?: Base; tier: number; qs: number;
  cost: number; seconds: number; radius: number; height: number;
  gun?: Gun; airDefense?: AirDefense; cruise?: Cruise; tubes?: Tubes; air: boolean; mobile: boolean; detect: number;
  // Seconds to kneel, lie down, raise a barrel or open a launcher.
  brace: number; cloak?: Cloak;
  // Share of a hit that thick frontal plating turns away.
  front: number;
  limit?: number; size: number; trim: number; income: number; production: number;
  zone: number; heal: number; repairRange: number;
  upgrades?: [cost: number, seconds: number][];
}

// Rates in the design table are per minute. Only runtime profiles use seconds.
function attributes(sheet: Sheet) {
  const [hp, armor, damage, range, rpm, sight, speed, splash] = sheet;
  return { hp, armor, damage, range: world(range), cycle: rpm ? 60 / rpm : 0, sight: world(sight),
    speed: world(speed) / 60, splash: world(splash) };
}
const passive = { income: 0, production: 0, zone: 0, heal: 0, repairRange: 0, brace: 0, front: 0 };
// Buildings leave a margin on their plot, so that neighbours keep apart. The
// barracks and most defences take up even less of it.
export const TRIM = .9;
const LIGHT = .65;
// How far a building is scaled up or down in height when its model is drawn
// `fit` times as wide. Small ones stay a little taller, to be made out.
export const storey = (fit: number) => Math.min(.95,fit*1.2);
function structure(name: string, hq: number, size: number, height: number, limit: number,
  cost: number, seconds: number, values: Sheet, extra: Partial<Profile>, detail: string): Profile {
  return { ...passive, ...attributes(values), name, role: detail, detail, weapon: '', traits: [], hq, size, trim: TRIM, height, limit, cost, seconds,
    group: 5, factors: [0,0,0,0,0,0,0], tier: 1, qs: 0, air: false, mobile: false,
    radius: world(size) / 2, ...extra, detect: world(extra.detect ?? 0),
    zone: world(extra.zone ?? 0), repairRange: world(extra.repairRange ?? 0),
    ...(extra.gun === 'nuke' ? {cycle: 180} : {}) };
}
type Extra = { radius?: number; height?: number; detect?: number; mobile?: boolean; brace?: number; cloak?: Cloak; front?: number; limit?: number; airDefense?: AirDefense; cruise?: Cruise; tubes?: Tubes };
function troop(name: string, role: string, faction: Faction, slot: number, gun: Gun, weapon: string,
  cost: number, qs: number, seconds: number, values: Sheet, factors: Factors, extra: Extra, detail: string, ...traits: Trait[]): Profile {
  const family = Math.floor(slot / 3), tier = slot % 3 + 1;
  const group = slot === 10 ? 4 : family === 4 ? SHIP : family;
  return { ...passive, ...attributes(values), mobile: family === 3, ...extra, name, role, detail, weapon, traits, faction, gun, group, factors,
    detect: world(extra.detect ?? 0),
    cost, qs, seconds, size: 0, trim: 1, air: family === 3, tier, hq: tier + Number(family >= 2),
    producer: (['barracks','factory','special','airfield','shipyard'] as const)[family],
    radius: extra.radius ?? [.45,.49,.48,.64,.9,1.19,.8,1.1,1.27,1,1.05,1.52,1.05,1.5,1.98][slot],
    height: extra.height ?? [1.5,1.5,1.55,1.22,1.5,1.9,1.62,2,2.8,1.65,1,2.4,1.5,2.1,2.5][slot],
  };
}

// Both factions keep the same construction and research slot. Select the
// weapon stats before applying the levels saved for that slot.
function tower(name: string, height: number, hp: number, armor: number, damage: number, range: number, rpm: number, sight: number, weapon: string) {
  return structure(name, 1, 2, height, 4, 160, 11,
    [hp,armor,damage,range,rpm,sight,0,1.2],
    { trim: LIGHT, gun: 'burst', weapon, detect: 5, factors: [100,30,30,30,0,30,30] },
    'Tự động bắn mục tiêu mặt đất và trực thăng, phát hiện quân ẩn trong 5 ô.');
}
export const TOWERS: Record<Faction, Profile> = {
  kc: tower('Tháp Canh', 4.5, 2200, 25, 415, 11, 15, 12, 'Súng bắn tỉa hạng nặng'),
  ld: tower('Lô Cốt', 2.2, 2800, 28, 18, 6, 450, 6, 'Gatling 6 nòng'),
};
// Installations and convoys. What they are worth only tells the enemy how
// much they matter.
const work = (name: string, size: number, height: number, hp: number, armor: number, sight: number, detail: string) =>
  structure(name, 1, size, height, 0, 900, 0, [hp,armor,0,0,0,sight,0,0], {}, detail);
function crew(name: string, group: number, tier: number, height: number, radius: number, hp: number, armor: number, sight: number, speed: number, cost: number, detail: string): Profile {
  return { ...passive, ...attributes([hp,armor,0,0,0,sight,speed,0]), name, role:detail, detail, weapon:'', traits:[], group, factors:[0,0,0,0,0,0,0],
    detect:0, cost, qs:0, seconds:0, size:0, trim:1, air:false, mobile:true, tier, hq:1, radius, height };
}
const FRONT = .15;
const front: Trait = ['Giáp Mặt Trước', `Giảm ${FRONT*100}% sát thương từ phía trước mũi xe.`];

export const SPECS: Record<Kind, Profile> = {
  hq: structure('Trung Tâm Chỉ Huy', 1, 4, 6, 1, 0, 0,
    [10000,85,0,0,0,6,0,0], { zone: 10, income: HQ_INCOME[0], upgrades: [[350,25],[650,35],[1100,50],[1800,70]] },
    'Cung cấp tiếp tế, tăng tốc độ thu gom thùng 20% và mở công nghệ. Mất sở chỉ huy sẽ thua trận.'),
  yard: structure('Xưởng Xây Dựng', 1, 2, 3.7, 4, 220, 16,
    [2000,42,0,0,0,5,0,0], { zone: 10, repairRange: 12, heal: 7 },
    'Mở rộng vùng xây về phía ngoài căn cứ, ra cả mặt biển, và sửa các công trình lân cận. Mỗi xưởng giảm 15% thời gian xây, tính tối đa 3 xưởng.'),
  barracks: structure('Doanh Trại', 1, 2, 2, 2, 180, 12,
    [1400,20,0,0,0,5,0,0], { trim: LIGHT, production: 100, upgrades: [[220,18],[280,26]] },
    'Huấn luyện bộ binh. Nâng cấp để mở thêm hai loại lính.'),
  factory: structure('Xưởng Xe Quân Sự', 1, 3, 3, 2, 280, 18,
    [1800,24,0,0,0,5,0,0], { production: 100, upgrades: [[240,22],[300,32]] },
    'Chế tạo xe trinh sát và xe tăng chủ lực.'),
  special: structure('Xưởng Xe Đặc Biệt', 2, 3, 3.2, 2, 380, 22,
    [2000,30,0,0,0,5,0,0], { production: 100, upgrades: [[280,28],[350,40]] },
    'Chế tạo xe phòng không, pháo và đơn vị đặc biệt hạng nặng.'),
  airfield: structure('Xưởng Máy Bay', 2, 3, 2.4, 2, 360, 22,
    [1800,25,0,0,0,5,0,0], { production: 100, upgrades: [[320,28],[400,40]] },
    'Chế tạo máy bay cánh quạt, tiêm kích và pháo đài bay.'),
  runway: structure('Sân Bay', 3, 3, 1.7, 4, 300, 18,
    [1500,28,0,0,0,5,0,0], { heal: 36, repairRange: 4 },
    'Hai chỗ đỗ tiêm kích. Tiêm kích đỗ nạp 5 năng lượng và hồi 5% máu mỗi giây. Sửa các máy bay khác trong 4 ô.'),
  shipyard: structure('Xưởng Đóng Tàu', 2, 3, 3.4, 2, 340, 20,
    [1900,28,0,0,0,6,0,0], { production: 100, upgrades: [[300,28],[380,40]] },
    'Đóng tàu chiến. Đặt ở mép nước hoặc trên biển, trong vùng của Xưởng Xây Dựng. Tàu bắn được lên bờ và ngược lại.'),
  tower: TOWERS.kc,
  bunker: structure('Tháp Chống Tăng', 2, 2, 1.9, 4, 260, 15,
    [3800,42,380,7,26,7,0,1.8], { trim: LIGHT, gun: 'cannon', weapon: 'Pháo đôi chống tăng', factors: [20,100,100,0,0,100,90] },
    'Hai nòng pháo luân phiên bắn từng phát, chuyên chống xe và tàu.'),
  sam: structure('Tháp Phòng Không', 2, 1, 1.8, 4, 240, 15,
    [2600,42,375,10,45,10,0,2.4], { gun: 'rocket', weapon: 'Tên lửa phòng không', factors: [6,6,6,100,100,6,6] },
    `Ưu tiên máy bay, tên lửa đuổi theo với tốc độ ${cellText(chase('sam'))} ô/giây. Khi không có máy bay trong tầm, gây 6% sát thương lên mặt đất.`),
  bastion: structure('Hệ Thống Chống Ngầm', 2, 2, 2.8, 4, 260, 16,
    [3500,45,430,7.5,15,10,0,1.4], { trim: LIGHT, gun: 'torpedo', weapon: 'Ngư lôi', detect: 8, factors: [0,0,0,90,90,0,100],
      airDefense: { range: world(10.5), rate: 2.2, power: 1, only: true } },
    'Trụ nổi canh bờ biển, chỉ đặt trên mặt nước trong vùng của Xưởng Xây Dựng. Ngư lôi bắn tàu, tên lửa bắn máy bay ở tầm xa hơn. Hai hệ vũ khí bắn độc lập. Phát hiện tàu lặn trong 8 ô.'),
  super: structure('Siêu Vũ Khí', 5, 3, 4.5, 1, 2200, 65,
    [2600,35,4500,999,.33,5,0,7], { gun: 'nuke', weapon: 'Đòn đánh chiến lược', factors: [100,100,100,100,0,100,100] },
    'Mỗi phát phải đăng ký nạp: 2.000 tiếp tế và 50 QS, hoàn lại QS sau khi bắn. Chọn tâm nổ ở vùng đã khám phá, cảnh báo 10 giây. Gây trọn sát thương trong bán kính nổ, rồi sóng xung kích lan ra gấp 3 bán kính: gây 35% đến 5% sát thương và đẩy lùi 0,5 đến 3 ô. Nấp sau núi, nhà hay tường còn đứng vững thì tránh được. Không trúng tiêm kích bay cao.'),

  // Factors follow TARGETS: men, vehicles, special vehicles, helicopters,
  // fighters, buildings, ships.
  lynx: troop('Lynx', 'Lính Du Kích', 'kc', 0, 'burst', 'Súng trường tấn công', 42, 1, 6,
    [540,9,25,4.2,150,6,66,1], [100,35,35,30,0,35,35], { mobile: true, cloak: { after: 4, where: 'forest' } },
    'Nằm sẵn trong rừng ven đường, chờ địch đi qua rồi nổ súng và rút.',
    ['Phục Kích','Nổ súng từ chỗ ẩn thì trong 2 giây đầu gây thêm 50% sát thương.'],
    ['Ngụy Trang','Băng qua rừng. Ẩn trong rừng sau 4 giây ngừng bắn.']),
  scorpion: troop('Scorpion', 'Tổ Săn Tăng', 'kc', 1, 'rocket', 'Súng chống tăng vác vai', 92, 1, 9,
    [740,14,490,5.2,26,6.5,54,1.1], [35,100,100,0,0,100,100], { brace: .55, cloak: { after: 6, where: 'forest' } },
    'Quỳ xuống để bắn xe từ bìa rừng, chôn mìn chặn đường tiến quân của địch.',
    ['Gài Mìn',`Mang ${MINES} quả mìn chống xe. Bấm biểu tượng Mìn rồi chọn chỗ gài, mỗi quả mất ${MINE_TIME} giây. Địch không nhìn thấy mìn.`],
    ['Ngụy Trang','Băng qua rừng. Ẩn trong rừng sau 6 giây ngừng bắn.']),
  owl: troop('Owl', 'Lính Bắn Tỉa', 'kc', 2, 'sniper', 'Súng bắn tỉa', 145, 2, 13,
    [450,7,575,10.5,14,11.5,44,1], [100,35,35,30,0,35,35], { brace: .85, cloak: { after: 6, where: 'forest' } },
    'Nằm xuống để ngắm, hạ từng lính quan trọng rồi đổi chỗ.',
    ['Phát Đầu','Sau 6 giây ngừng bắn, phát tiếp theo tăng 25% sát thương và xuyên 30% giáp.'],
    ['Ngụy Trang','Băng qua rừng. Ẩn trong rừng sau 6 giây ngừng bắn.']),
  coyote: troop('Coyote', 'Xe Quấy Rối', 'kc', 3, 'burst', 'Đại liên 12,7 mm', 138, 2, 11,
    [1080,18,36,4.5,160,6,75,1], [100,35,35,40,0,35,35], { mobile: true },
    'Xe jeep chạy thành cặp, vừa chạy vừa bắn, đánh thùng hàng và quân đi lẻ.',
    ['Bầy Đàn','Hai Coyote cùng bắn một lính hoặc trực thăng thì bắn nhanh hơn 15%.']),
  armadillo: troop('Armadillo', 'Xe Tăng Lội Nước', 'kc', 4, 'cannon', 'Pháo 76 mm', 236, 3, 16,
    [2450,38,172,5.2,52,6.5,70,1.2], [40,75,75,0,0,100,75], { mobile: true },
    'Bơi qua sông biển để đánh vào sườn và phía sau, không cần qua cầu.',
    ['Lội Nước','Đi được trên sông và biển với 60% tốc độ.']),
  jaguar: troop('Jaguar', 'Pháo Tăng Trận Địa', 'kc', 5, 'cannon', 'Pháo đôi 100 mm', 355, 4, 24,
    [3350,62,228,6,20,8.5,60,1.5], [40,100,100,0,0,100,100], { mobile: true, cloak: { after: 5, where: 'still' } },
    'Đậu ở vị trí tốt, chờ địch vào tầm. Hai nòng khai hỏa nối nhau, mỗi viên gây 100% hỏa lực.',
    ['Vào Trận Địa','Đứng yên thì tầm bắn thêm 2 ô và bắn nhanh gấp đôi.'],
    ['Phủ Lưới','Đứng yên và ngừng bắn 5 giây thì ẩn.']),
  porcupine: troop('Porcupine', 'Xe Tên Lửa Phòng Không', 'kc', 6, 'rocket', 'Bệ 4 tên lửa đất đối không', 170, 3, 17,
    [1560,28,190,9.5,75,11.5,68,1.2], [0,0,0,100,100,0,0], { mobile: true, cloak: { after: 4, where: 'still' } },
    'Vừa chạy vừa chĩa bệ lên trời, phóng từng quả nối nhau. Không bắn được mặt đất.',
    ['Bám Đuổi',`Tên lửa uốn mình rời bệ rồi lao tới với tốc độ ${cellText(chase('porcupine'))} ô/giây, không tiêm kích nào chạy thoát. Nổ trúng mọi máy bay trong 1,2 ô.`],
    ['Phủ Lưới','Đứng yên và ngừng bắn 4 giây thì ẩn.']),
  mammoth: troop('Mammoth', 'Pháo Tự Hành', 'kc', 7, 'howitzer', 'Pháo nòng dài 130 mm', 270, 5, 27,
    [1350,23,1020,12.8,9.5,14.5,40,1.5], [100,100,100,0,0,100,100], { brace: 1.3, cloak: { after: 5, where: 'still' } },
    `Nâng nòng rồi nã đạn vòng cung từ rất xa với tốc độ ${cellText(MAMMOTH_SPEED)} ô/giây.`,
    ['Trận Địa Giấu Kín','Đứng yên và ngừng bắn 5 giây thì ẩn.']),
  salamander: troop('Salamander', 'Xe Tên Lửa Nhiệt Hạch', 'kc', 8, 'fusion', 'Tên lửa nhiệt hạch', 490, 10, 38,
    [3300,56,680,8,30,9,64,1.6], [100,100,100,0,0,100,100], { brace: .8, limit: 1 },
    'Dựng bệ phóng rồi bắn tên lửa nhiệt hạch từ xa, để vùng cháy làm nốt phần còn lại.',
    ['Thiêu Đốt','Mục tiêu mặt đất trong vụ nổ cháy 5 giây, mỗi 0,5 giây mất 10% hỏa lực và bỏ qua 25% giáp.'],
    ['Đường Rút','Dưới 40% máu thì chạy nhanh hơn 25%.']),
  dragonfly: troop('Dragonfly', 'Trực Thăng Luồn Rừng', 'kc', 9, 'burst', 'Đại liên và rocket hông', 180, 4, 17,
    [1200,13,64,6.2,86,9,110,1.2], [100,35,35,35,0,35,35], { cloak: { after: 3, where: 'canopy' } },
    'Nấp trên rừng làm mắt cho pháo, lao ra bắn lính rồi rút.',
    ['Bay Nấp','Treo yên thì nhìn xa thêm 3 ô. Treo yên trên rừng 3 giây thì ẩn.']),
  hawk: troop('Hawk', 'Tiêm Kích Đánh Chặn', 'kc', 10, 'plasma', 'Tên lửa đa năng', 405, 5, 25,
    [2200,26,480,10.6,50,12,385,1.2], [100,100,100,100,100,100,100], {},
    '6 tên lửa mỗi loạt, tốn 5 năng lượng. Bay 20 ô tốn 5 năng lượng. Dưới 5 tự về Sân Bay để nạp đầy 100 và hồi máu.',
    ['Đánh Úp','Loạt đầu tiên của mỗi lần cất cánh gây thêm 50% sát thương lên máy bay.']),
  leviathan: troop('Leviathan', 'Tàu Bay Mẹ', 'kc', 11, 'burst', 'Súng máy mũi và hông', 1450, 15, 44,
    [6700,60,520,7.2,68,9.5,54,1.4], [100,100,100,100,0,100,100], { limit: 1 },
    'Tàu bay khổng lồ đứng xa thả drone cảm tử, súng chỉ để tự vệ.',
    ['Bầy Drone','Cứ 8 giây tự thả 4 drone cảm tử vào mục tiêu mặt đất hoặc tàu trong 9 ô, mỗi chiếc gây 60% hỏa lực.'],
    ['Bẫy Nhiệt','Khi trúng hỏa lực phòng không thì giảm 45% sát thương và bay nhanh hơn 20% trong 2,5 giây, hồi 12 giây.']),
  piranha: troop('Piranha', 'Xuồng Phóng Lôi', 'kc', 12, 'torpedo', 'Ngư lôi', 145, 2, 12,
    [1140,13,290,5.7,34,7,110,1.5], [0,0,0,0,0,50,50], { mobile: true },
    'Lao thành bầy vào tàu lớn, phóng ngư lôi rồi chạy.',
    ['Phóng Rồi Chạy','Sau mỗi phát ngư lôi chạy nhanh hơn 30% trong 3 giây.'],
    ['Ngư Lôi','Chỉ đánh được tàu, tàu ngầm và công trình nổi trên mặt nước.']),
  octopus: troop('Octopus', 'Tàu Pháo Giả Dạng', 'kc', 13, 'salvo', 'Dàn 8 rocket và pháo mũi', 275, 4, 22,
    [2050,30,520,11,15,9,54,1.6], [100,100,100,100,0,100,100], { mobile: true, brace: 1.2, cloak: { after: 6, where: 'calm' } },
    'Trông như tàu cá, trà trộn sát bờ địch rồi lộ nguyên hình tàu chiến, vừa chạy vừa bắn.',
    ['Giả Dạng','Ngừng bắn 6 giây thì trông như tàu cá và địch không nhắm bắn.'],
    ['Lộ Nguyên Hình','Mất 1,2 giây đổi từ tàu cá sang tàu chiến rồi mới khai hỏa được. Khi đã là tàu chiến thì vừa di chuyển vừa bắn.'],
    ['Rocket Đa Năng','Bắn được trực thăng, rocket tự bám theo. Có tàu địch trong tầm thì đánh tàu trước.']),
  orca: troop('Orca', 'Tàu Ngầm', 'kc', 14, 'torpedo', 'Ngư lôi hạng nặng', 610, 6, 37,
    [3700,42,1000,8.2,14,9,60,2], [0,0,0,0,0,80,100], { mobile: true, limit: 2, cloak: { after: 3, where: 'deep' },
      cruise: { range: world(10), rate: .7, power: 1, factors: [100,100,100,0,0,100,50] } },
    'Rình dưới nước, hạ tàu lớn bằng ngư lôi và phóng tên lửa lên bờ.',
    ['Lặn','Luôn ẩn dưới nước. Sau mỗi phát bắn nổi lên 3 giây.'],
    ['Bệ Phóng Đứng','Tự phóng tên lửa vào quân trên bờ và tàu nổi trong 10 ô, độc lập với ngư lôi.'],
    ['Ngư Lôi','Chỉ đánh được tàu, tàu ngầm và công trình nổi trên mặt nước.']),
  ares: troop('Ares', 'Bộ Binh Đội Hình', 'ld', 0, 'burst', 'Súng trường xung điện', 50, 1, 7,
    [640,17,34,3.3,88,5,46,1.2], [100,35,35,30,0,35,35], { mobile: true },
    'Đi thành khối, tiến thẳng vào và giữ đất.',
    ['Phương Trận','Có từ 3 Ares trong 2 ô thì mỗi lính giảm 15% sát thương nhận vào.'],
    ['Lựu Đạn','Mỗi loạt thứ năm kèm lựu đạn, gây thêm 30% sát thương trong 1,8 ô.']),
  tyr: troop('Tyr', 'Chống Tăng Hạng Nặng', 'ld', 1, 'rocket', 'Tên lửa dẫn đường', 104, 1, 10,
    [900,22,700,4.6,14,5.5,40,1.1], [35,100,100,40,0,100,100], { brace: .55 },
    'Giáp trợ lực vác giàn tên lửa, càng bắn lâu vào một mục tiêu càng mạnh.',
    ['Khóa Mục Tiêu','Mỗi phát trúng liên tiếp cùng một mục tiêu tăng 15% sát thương, tối đa 45%.']),
  vulcan: troop('Vulcan', 'Lính Phun Lửa', 'ld', 2, 'flame', 'Súng phun lửa', 150, 2, 13,
    [1650,30,412,1.5,25,4.5,54,2.4], [100,35,35,0,0,35,35], { mobile: true },
    'Nhảy vào giữa đám lính và quét sạch bằng lửa hình nón.',
    ['Áo Giáp Nhiệt','Giảm 30% sát thương từ bộ binh. Lửa làm lộ lính ẩn.'],
    ['Nhảy Áp Sát','Bật nhảy tới mục tiêu, hồi 8 giây.']),
  heimdall: troop('Heimdall', 'Xe Hộ Vệ Chặn Đạn', 'ld', 3, 'burst', 'Súng máy đôi', 145, 2, 12,
    [1350,23,53,3.6,84,5,42,1.6], [100,35,35,30,0,35,35], { mobile: true, detect: 4, front: FRONT },
    'Đi đầu đội hình, đỡ tên lửa và đạn pháo cho cả đoàn. Phát hiện quân ẩn trong 4 ô.',
    ['Lá Chắn Chủ Động','Cứ 6 giây tự bắn rơi 1 tên lửa, đạn pháo hoặc drone nhắm vào nó hay đồng minh trong 2 ô.'], front),
  mars: troop('Mars', 'Xe Tăng Cán Phá', 'ld', 4, 'cannon', 'Pháo nòng trơn 120 mm', 248, 3, 17,
    [2700,42,333,4.4,21,5.5,48,1.5], [40,75,75,0,0,100,75], { mobile: true, front: FRONT },
    'Lái thẳng vào đội hình địch, vừa bắn vừa cán.',
    ['Cán Nát','Chạy đè lên lính địch thì mỗi 0,5 giây gây 75 sát thương.'], front),
  zeus: troop('Zeus', 'Xe Tăng Pháo Điện Từ', 'ld', 5, 'pulse', 'Đại pháo điện từ', 372, 4, 25,
    [4950,78,1020,5.5,13.5,6.5,32,1.7], [40,100,100,0,0,100,100], { front: FRONT, radius: 1.45, height: 2.5 },
    'Siêu tăng bánh xích bản rộng, ì ạch nhưng gần như không gì cản nổi. Dừng lại để bắn phát pháo rất nặng, mở đường qua xe và công trình.',
    ['Tê Liệt','Xe trúng đạn chậm đi 15% trong 1,5 giây.'], front),
  artemis: troop('Artemis', 'Giàn Tên Lửa Phòng Không', 'ld', 6, 'rocket', 'Bệ 4 tên lửa đánh chặn', 182, 3, 18,
    [1980,39,205,8.4,20,11,47,1.2], [0,0,0,100,100,0,0], { brace: .6 },
    'Đậu giữa đội hình, che cả một vùng trời. Không bắn được mặt đất.',
    ['Khóa 4 Mục Tiêu',`Mỗi loạt 4 tên lửa tự chia cho tối đa 4 máy bay, mỗi quả gây 100% hỏa lực và đuổi theo với tốc độ ${cellText(chase('artemis'))} ô/giây.`]),
  apollo: troop('Apollo', 'Giàn Hỏa Tiễn', 'ld', 7, 'salvo', 'Bệ 10 hỏa tiễn', 285, 5, 29,
    [1630,32,1350,10.4,6,12,29,2.1], [100,100,100,0,0,100,100], { brace: 1.3 },
    `Nâng bệ rồi trút 10 hỏa tiễn xuống cả một vùng với tốc độ ${cellText(APOLLO_SPEED)} ô/giây.`,
    ['Mưa Hỏa Tiễn','10 quả rải trong 0,8 ô quanh mục tiêu, mỗi quả gây 10% hỏa lực.']),
  atlas: troop('Atlas', 'Robot Tiên Phong', 'ld', 8, 'burst', 'Đại bác đôi và tên lửa vai', 520, 10, 40,
    [4630,82,600,4.5,34,6,34,2], [100,100,100,100,100,100,100],
    { mobile: true, detect: 4, front: FRONT, limit: 1, airDefense: { range: world(6), rate: 1.8, power: 1.25 } },
    'Bước vào giữa trận, che chắn cho cả đội.',
    ['Vòm Bảo Hộ','Khi giao tranh, đồng minh trong 4 ô giảm 20% sát thương và quân ẩn bị lộ. Tắt sau 5 giây ngoài giao tranh.'],
    ['Khiên Cá Nhân','Bằng 20% máu, hồi sau 8 giây ngoài giao tranh.'], front),
  horus: troop('Horus', 'Drone Săn Lính', 'ld', 9, 'rocket', 'Tên lửa nổ mảnh', 192, 4, 18,
    [1500,24,230,5.2,25,8.5,84,1.4], [100,35,35,35,0,35,35], { detect: 4.5 },
    'Drone bốn động cơ bay trước đội hình, quét lính và lôi quân ẩn ra ánh sáng.',
    ['Quét Nhiệt','Phát hiện quân ẩn trong 4,5 ô.']),
  valkyrie: troop('Valkyrie', 'Tiêm Kích Ném Bom', 'ld', 10, 'bomb', 'Bom thông minh', 425, 5, 27,
    [2150,37,700,4.6,26,11,330,2.3], [100,100,100,100,100,100,100], {},
    '2 bom mỗi loạt, tốn 5 năng lượng. Bay 20 ô tốn 5 năng lượng. Dưới 5 tự về Sân Bay để nạp đầy 100 và hồi máu.',
    ['Bom Xuyên Phá','Gây thêm 40% sát thương lên công trình.']),
  seraphim: troop('Seraphim', 'Pháo Hạm Bay', 'ld', 11, 'burst', 'Pháo tự động mũi và hông', 1520, 15, 46,
    [6700,72,625,5.8,54,8.5,45,1.6], [100,100,100,100,100,100,100], { limit: 1 },
    'Bay chậm trên đầu quân nhà, dội hỏa lực xuống mọi thứ phía dưới.',
    ['Trừng Phạt','Cứ 12 giây giao tranh tự thả 6 đầu đạn xuống mục tiêu mặt đất gần nhất, tổng 120% hỏa lực.'],
    ['Vỏ Dày','Giảm 20% sát thương trực diện từ đạn thường.']),
  triton: troop('Triton', 'Tàu Tuần Tra', 'ld', 12, 'burst', 'Pháo đôi 30 mm', 155, 2, 13,
    [1750,24,70,4.7,96,8,66,1.4], [100,35,35,35,0,35,35], { mobile: true, detect: 5 },
    'Hộ tống tàu lớn, soi tàu ngầm và quét lính trên bờ.',
    ['Sóng Âm','Phát hiện tàu ẩn và quân ẩn trong 5 ô.']),
  njord: troop('Njord', 'Khu Trục Hạm', 'ld', 13, 'naval', 'Pháo hạm 127 mm', 290, 4, 24,
    [2750,43,420,7,15,9,44,2], [100,100,100,0,0,100,100], { mobile: true, tubes: { range: world(8), rate: 1, power: 1, factors: [0,0,0,0,0,0,100] } },
    'Dẫn đầu hạm đội, vừa nã pháo vừa săn tàu ngầm.',
    ['Giàn Ngư Lôi','Bệ 4 ống tự xoay, phóng ngư lôi vào tàu nổi và tàu ngầm trong 8 ô, độc lập với pháo chính. Không bắn được máy bay.']),
  neptune: troop('Neptune', 'Tàu Hộ Vệ Tên Lửa', 'ld', 14, 'naval', 'Ba tháp pháo đôi 155 mm', 1220, 12, 45,
    [8000,82,690,7,11,9.5,31,2.3], [100,100,100,100,100,100,100], { mobile: true, limit: 1,
      airDefense: { range: world(12), rate: 90/11, power: .6, splash: world(1.5), only: true } },
    'Chiến hạm mạnh nhất Liên Đoàn. San phẳng bờ biển và khóa luôn bầu trời phía trên.',
    ['Ba Tháp Pháo','Mỗi tháp tự chọn một mục tiêu riêng, mỗi phát gây 100% hỏa lực.'],
    ['Lá Chắn Hạm Đội','Giàn tên lửa phòng không tự bắn trực thăng và tiêm kích trong 12 ô, 90 quả mỗi phút, mỗi quả 60% hỏa lực.']),

  lab: work('Viện Nghiên Cứu', 2, 3.4, 4600, 30, 6, 'Nơi giữ bản vẽ và mẫu thử.'),
  radar: work('Trạm Radar', 2, 4.8, 3400, 22, 9, 'Con mắt nhìn khắp vùng.'),
  depot: work('Kho Đạn', 2, 2.6, 2700, 18, 5, 'Nổ tung khi bị phá, cuốn theo mọi thứ đứng gần.'),
  reactor: work('Lò Phản Ứng', 3, 5, 7200, 42, 6, 'Nguồn điện của cả vùng. Tường dày, lâu sập.'),
  prison: work('Trại Giam', 2, 3.4, 5000, 40, 6, 'Có người bên trong, không ai được bắn vào. Hạ hết lính gác thì cửa mở.'),
  clinic: work('Trạm Xá', 2, 2.8, 5200, 34, 6, 'Chỗ cho người bị thương. Mất là không dựng lại được.'),
  ward: work('Máy Phát Khiên', 2, 4.6, 5400, 40, 6, 'Còn đứng thì Trung Tâm Chỉ Huy không trầy một vết.'),
  captive: crew('Con Tin', 0, 1, 1.5, .47, 900, 12, 5, 62, 60, 'Không có súng. Tự tìm đường về phía quân nhà.'),
  truck: crew('Xe Tải', 1, 2, 1.7, .95, 2400, 28, 5, 42, 260, 'Chạy theo tuyến định sẵn, tự dừng khi thấy địch phía trước.'),
  marshal: crew('Xe Chỉ Huy', 2, 3, 2.3, 1, 4200, 46, 8, 46, 900, 'Chở người ra lệnh. Không có súng, chỉ có lính hộ vệ.'),
  freighter: crew('Tàu Hàng', SHIP, 2, 2.4, 1.6, 3600, 30, 6, 36, 420, 'Chạy theo luồng định sẵn, tự dừng khi thấy địch phía trước.'),
};
// What either army calls its own.
const TITLES: Partial<Record<Kind, Record<Faction, string>>> = {
  lab: { kc:'Xưởng Chế Tạo Bí Mật', ld:'Viện Nghiên Cứu' }, radar: { kc:'Đài Phát Thanh', ld:'Trạm Radar' }, depot: { kc:'Hầm Đạn', ld:'Kho Đạn' },
  reactor: { kc:'Nhà Máy Nhiên Liệu', ld:'Lò Phản Ứng' }, prison: { kc:'Trại Giữ Người', ld:'Trại Giam' }, clinic: { kc:'Trạm Xá', ld:'Bệnh Viện Dã Chiến' },
  captive: { kc:'Dân Làng', ld:'Kỹ Sư' }, marshal: { kc:'Xe Chỉ Huy', ld:'Xe Chỉ Huy' }, truck: { kc:'Xe Tải', ld:'Xe Vận Tải' },
};

export function nameOf(k: Kind, f: Faction) {
  if (k === 'tower') return TOWERS[f].name;
  if (k === 'super') return f === 'kc' ? 'Tên Lửa Hạt Nhân' : 'Hệ Thống Không Gian';
  return TITLES[k]?.[f] ?? SPECS[k].name;
}
export const isAA = (k: Kind) => k === 'porcupine' || k === 'artemis' || k === 'sam';
// Built on the water, inside the zone of a construction yard.
export const seaborne = (k: Kind) => k === 'shipyard' || k === 'bastion';
export const isShip = (k: Kind) => SPECS[k].group === SHIP;
export const afloat = (k: Kind) => isShip(k) || seaborne(k);
// How much larger than life soldiers and vehicles are drawn when the camera,
// which shows `scale` pixels a metre, is far away. What they fire grows along.
export const stature = (k: Kind, scale: number) => SPECS[k].group === 0 ? clamp(17/scale,1.1,1.62) :
  SPECS[k].speed && !SPECS[k].air && !isShip(k) ? clamp(13/scale,1,1.19) : 1;
export const altitude = (k: Kind) => SPECS[k].group === 4 ? 4.6 : SPECS[k].air ? 3.25 : 0;

// Half-extents in world units, measured from the centre of the map.
// Goes on the address of every picture and model, so that a new edition of
// the art never mixes with what a browser still holds of the last one.
export const ART = '?v=21';
export const X = 162;
export const Z = 80;
export const SITE_RADIUS = world(3);
export const SITE_INCOME = 250;
export const CAPTURE_TIME = 5;
export const SITE_SIGHT = world(6);
export const STRIKE_WARNING = 10;
// The building stands empty. Every shot of it is ordered like a unit, and
// ties up part of the army until it has gone off.
export const WARHEAD = { cost: 2000, qs: 50, name: { kc: 'Đầu Đạn Hạt Nhân', ld: 'Vệ Tinh Tấn Công' } } as const;
export const LAUNCH_TIME = 5;
// The tip of the missile as it stands in its silo, and its engines.
export const NOSE = 9.1, BELLS = .86;
export const BUILD_LIMIT = 2;
export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
export const dist2 = (a: Point, b: Point) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2;
export const heading = (a: Point, b: Point) => Math.atan2(b.x - a.x, b.z - a.z);
export const shortTurn = (delta: number) => Math.atan2(Math.sin(delta), Math.cos(delta));
export const timer = (n: number) => Math.floor(n / 60).toString().padStart(2, '0') + ':' + Math.floor(n % 60).toString().padStart(2, '0');
