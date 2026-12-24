export type Side = 0 | 1;
export type Faction = 'kc' | 'ld';
export const FACTIONS = { kc: 'Kháng Chiến', ld: 'Liên Đoàn' };
export type Point = { x: number; z: number };
export type Gun = 'burst' | 'rocket' | 'cannon' | 'howitzer' | 'sniper' | 'pulse' | 'plasma'
  | 'flame' | 'napalm' | 'grenade' | 'nova' | 'warhead' | 'nuke' | 'orbital';
export const BUILDINGS = ['hq','yard','mine','barracks','factory','special','airfield','runway','tower','bunker','sam','super'] as const;
export const ROSTER = {
  kc: ['lynx','scorpion','owl','coyote','armadillo','jaguar','porcupine','mammoth','salamander','dragonfly','hawk','leviathan'],
  ld: ['ares','tyr','vulcan','heimdall','mars','zeus','artemis','apollo','atlas','horus','valkyrie','seraphim'],
} as const;
export const TROOPS = [...ROSTER.kc, ...ROSTER.ld] as const;
export type Base = typeof BUILDINGS[number];
export type Unit = typeof TROOPS[number];
export type Kind = Base | Unit;
// Design distances are in construction cells. Convert once at the data
// boundary. Positions, collision, paths, rendering and profiles use world units.
export const CELL = 3;
export const world = (squares: number) => squares * CELL;
export const cells = (world: number) => world / CELL;
export const cellText = (world: number) => cells(world).toLocaleString('vi-VN', {maximumFractionDigits: 2});
export const HQ_CAP = [20, 32, 47, 65, 90];
export const TARGETS = ['Lính','Xe quân sự','Xe đặc biệt','Trực thăng','Tiêm kích','Công trình'] as const;
type Factors = [number, number, number, number, number, number];
export const STATS = ['hp','armor','damage','range','cycle','sight','speed','splash'] as const;
type Attributes = Record<typeof STATS[number], number>;
type PairList = [number,number, number,number, number,number, number,number,
  number,number, number,number, number,number, number,number];

export interface Profile extends Attributes {
  name: string; role: string; detail: string;
  faction?: Faction; group: number; factors: Factors; growth: Attributes;
  hq: number; producer?: Base; tier: number; qs: number;
  cost: number; seconds: number; radius: number; height: number;
  gun?: Gun; air: boolean; mobile: boolean; detect: number;
  limit?: number; size: number; modelSize: number; income: number; production: number;
  zone: number; heal: number; repairRange: number;
  upgrades?: [cost: number, seconds: number][];
}

// Pairs are base and research increment, in STATS order. Rates in the
// design table are per minute. Only runtime profiles use seconds.
function attributes(values: PairList) {
  const read = (i: number): Attributes => ({
    hp: values[i], armor: values[i+2], damage: values[i+4], range: world(values[i+6]),
    cycle: values[i+8], sight: world(values[i+10]), speed: world(values[i+12]), splash: world(values[i+14]),
  });
  const base = read(0);
  return { ...base, growth: read(1), speed: base.speed / 60, cycle: base.cycle ? 60 / base.cycle : 0 };
}
const passive = { income: 0, production: 0, zone: 0, heal: 0, repairRange: 0 };
function structure(name: string, hq: number, modelSize: number, height: number, limit: number,
  cost: number, seconds: number, values: PairList, extra: Partial<Profile>, detail: string): Profile {
  const size = Math.max(1, Math.round(modelSize / CELL));
  return { ...passive, ...attributes(values), name, role: detail, detail, hq, size, modelSize, height, limit, cost, seconds,
    group: 5, factors: [0,0,0,0,0,0], tier: 1, qs: 0, air: false, mobile: false,
    radius: world(size) / 2, ...extra, detect: world(extra.detect ?? 0),
    zone: world(extra.zone ?? 0), repairRange: world(extra.repairRange ?? 0),
    ...(extra.gun === 'nuke' ? {cycle: 180} : {}) };
}
function troop(name: string, role: string, faction: Faction, slot: number, gun: Gun,
  cost: number, qs: number, seconds: number, values: PairList, factors: Factors, detect: number, detail: string): Profile {
  const family = Math.floor(slot / 3), tier = slot % 3 + 1;
  const group = slot === 10 ? 4 : family;
  return { ...passive, ...attributes(values), name, role, detail, faction, gun, group, factors, detect: world(detect),
    cost, qs, seconds, size: 0, modelSize: 0, air: family === 3, tier, hq: tier + Number(family >= 2),
    producer: (['barracks','factory','special','airfield'] as const)[family],
    radius: [.45,.49,.48,.73,.87,1,.94,.99,1.1,1,1.05,1.43][slot],
    height: [1.5,1.5,1.5,1.4,1.5,1.8,1.94,2,2.6,1.65,1,2.25][slot],
    mobile: family === 3 || (faction === 'kc' && slot !== 2 && slot !== 7),
  };
}

export const SPECS: Record<Kind, Profile> = {
  hq: structure('Trung Tâm Chỉ Huy', 1, 6, 5, 1, 0, 0,
    [6500,250,85,4,0,0,0,0,0,0,12,0.2,0,0,0,0], { zone: 17, income: 30, upgrades: [[350,25],[650,35],[1100,50],[1800,70]] },
    'Tăng giới hạn quân số và mở công nghệ. Mất sở chỉ huy sẽ thua trận.'),
  yard: structure('Xưởng Xây Dựng', 1, 4, 3.7, 4, 220, 16,
    [2400,100,45,3,0,0,0,0,0,0,9,0.1,0,0,0,0], { zone: 12, repairRange: 12, heal: 7 },
    'Mở rộng vùng xây và sửa các công trình lân cận. Mỗi xưởng giảm 15% thời gian xây, tính tối đa 3 xưởng.'),
  mine: structure('Trung Tâm Tiếp Tế', 1, 4, 3.1, 6, 200, 15,
    [1900,85,35,2.5,0,0,0,0,0,0,8,0.1,0,0,0,0], { income: 130 },
    'Cung cấp tài nguyên và tăng 20% tốc độ thu gom thùng tiếp tế.'),
  barracks: structure('Doanh Trại', 1, 3, 2.35, 2, 180, 12,
    [2200,95,40,3,0,0,0,0,0,0,8,0.1,0,0,0,0], { production: 100, upgrades: [[220,18],[380,26]] },
    'Huấn luyện bộ binh. Nâng cấp để mở thêm hai loại lính.'),
  factory: structure('Xưởng Xe Quân Sự', 1, 5, 3, 2, 280, 18,
    [3000,125,55,3.5,0,0,0,0,0,0,8,0.1,0,0,0,0], { production: 100, upgrades: [[340,22],[560,32]] },
    'Chế tạo xe trinh sát và xe tăng chủ lực.'),
  special: structure('Xưởng Xe Đặc Biệt', 2, 5, 3.2, 2, 380, 22,
    [3200,130,58,3.5,0,0,0,0,0,0,8,0.1,0,0,0,0], { production: 100, upgrades: [[480,28],[780,40]] },
    'Chế tạo xe phòng không, pháo và đơn vị đặc biệt hạng nặng.'),
  airfield: structure('Xưởng Máy Bay', 2, 5, 2.4, 2, 360, 22,
    [2900,120,50,3.5,0,0,0,0,0,0,9,0.1,0,0,0,0], { production: 100, upgrades: [[460,28],[760,40]] },
    'Chế tạo trực thăng, tiêm kích và trực thăng hạng nặng.'),
  runway: structure('Sân Bay', 3, 6, 1.7, 4, 300, 18,
    [2500,105,42,3,0,0,0,0,0,0,10,0.1,0,0,0,0], { heal: 36, repairRange: 4 },
    'Hai chỗ đỗ tiêm kích. Nạp đạn khi hạ cánh và sửa máy bay trong 4 ô.'),
  tower: structure('Tháp Chống Bộ Binh', 1, 2, 3, 4, 160, 11,
    [1850,80,45,3,36,3,7.5,0.12,140,5,10,0.1,0,0,1.2,0.05], { gun: 'burst', detect: 5, factors: [135,40,40,0,0,40] },
    'Súng máy tự động, phát hiện lính ngụy trang trong 5 ô.'),
  bunker: structure('Tháp Chống Tăng', 2, 3, 2.5, 4, 260, 15,
    [2400,100,62,4,270,8,8.5,0.12,24,1.8,10,0.1,0,0,1.8,0.08], { gun: 'cannon', factors: [40,135,135,0,0,100] },
    'Khắc chế xe quân sự và xe đặc biệt.'),
  sam: structure('Tháp Phòng Không', 2, 3, 3, 4, 240, 15,
    [2100,90,50,3.5,185,6.5,11,0.15,32,2.2,12,0.12,0,0,2.4,0.1], { gun: 'rocket', factors: [30,30,30,100,100,30] },
    'Ưu tiên máy bay, chỉ đánh đất khi không có máy bay trong tầm.'),
  super: structure('Siêu Vũ Khí', 5, 6, 4.5, 1, 2200, 65,
    [4800,180,78,4.5,4500,200,999,0,0.33,0,10,0.1,0,0,7,0.2], { gun: 'nuke', qs: 25, factors: [100,100,100,100,0,100] },
    'Chọn mục tiêu toàn bản đồ, cảnh báo 5 giây. Xuyên ngụy trang, giảm 35% ở rìa. Không trúng tiêm kích bay cao.'),
  lynx: troop('Lynx', 'Lính Trinh Sát', 'kc', 0, 'burst', 60, 1, 6,
    [550,25,10,2,25,2,5,0.1,125,5,10,0.1,60,3,1,0.05], [100,50,50,50,0,50], 0,
    'Ngụy trang trong rừng. Bắn sẽ lộ vị trí, ngừng bắn 5 giây để ẩn lại.'),
  scorpion: troop('Scorpion', 'Lính Chống Tăng', 'kc', 1, 'rocket', 110, 2, 9,
    [620,29,15,2,225,4,6,0.1,22,2,8,0.1,40,3,1.5,0.08], [50,130,130,0,0,130], 0,
    'Đánh xe hoặc công trình làm giảm 10% giáp trong 4 giây, cộng dồn hai lần.'),
  owl: troop('Owl', 'Lính Bắn Tỉa', 'kc', 2, 'sniper', 160, 2, 12,
    [450,18,7,1.8,375,8,12,0.1,10,2,12,0.1,38,3,1,0.05], [130,50,50,50,0,50], 0,
    'Ngụy trang trong rừng. Sau 6 giây im tiếng, phát đầu tăng 25% sát thương và xuyên 30% giáp.'),
  coyote: troop('Coyote', 'Xe Trinh Sát', 'kc', 3, 'burst', 150, 2, 10,
    [950,35,15,2.5,30,2.5,5.5,0.1,145,5,10,0.1,70,3,1,0.05], [100,50,50,50,0,50], 4,
    'Phát hiện lính ẩn trong 4 ô. Hai Coyote cùng bắn lính hoặc trực thăng được tăng 15% tốc độ bắn.'),
  armadillo: troop('Armadillo', 'Xe Tăng Hạng Nhẹ', 'kc', 4, 'cannon', 280, 3, 15,
    [1660,45,35,3,120,4,6.5,0.1,20,2,8.5,0.1,56,3,1.4,0.06], [30,100,100,0,0,100], 0,
    'Giảm 15% sát thương trực diện khi đang di chuyển.'),
  jaguar: troop('Jaguar', 'Xe Tăng Bao Vây', 'kc', 5, 'cannon', 450, 4, 22,
    [2590,58,60,4,190,5.5,7,0.1,25,2,8.5,0.1,52,3,1.6,0.06], [30,100,100,0,0,100], 0,
    'Khi đứng yên, bắn nhanh gấp đôi và tăng 2 ô tầm bắn.'),
  porcupine: troop('Porcupine', 'Xe Phòng Không', 'kc', 6, 'rocket', 300, 3, 16,
    [1420,42,30,2.8,115,4.5,11,0.15,36,2.5,11,0.1,62,3,1.8,0.08], [30,30,30,150,150,30], 0,
    'Ưu tiên diệt máy bay trong tầm, có thể yểm trợ mặt đất.'),
  mammoth: troop('Mammoth', 'Pháo Tự Hành', 'kc', 7, 'howitzer', 520, 5, 25,
    [1820,50,35,3,340,9,15,0.15,13,1.2,9,0.1,45,2.5,3.2,0.12], [100,100,100,0,0,135], 0,
    'Dừng để triển khai pháo. Rời vị trí sau khi bắn tăng 20% tốc độ trong 3 giây, hồi 15 giây.'),
  salamander: troop('Salamander', 'Xe Thiêu Đốt', 'kc', 8, 'napalm', 680, 6, 28,
    [2650,65,52,3.8,170,6,9,0.12,38,2.6,10.5,0.1,68,3.5,2.2,0.1], [100,120,120,0,0,100], 0,
    'Đốt thêm 40% sát thương trong 4 giây, xuyên 50% giáp, không cộng dồn. Dưới 40% máu chạy nhanh hơn 25% trong 5 giây, hồi 20 giây.'),
  dragonfly: troop('Dragonfly', 'Trực Thăng Tấn Công', 'kc', 9, 'burst', 380, 4, 22,
    [920,30,14,1.8,32,2,7.4,0.1,98,4,12,0.12,92,3.5,1.2,0.05], [120,55,55,100,0,40], 4.5,
    'Phát hiện lính ẩn trong 4,5 ô. Bay qua địa hình, không cần sân bay.'),
  hawk: troop('Hawk', 'Tiêm Kích Đánh Chặn', 'kc', 10, 'rocket', 480, 4, 24,
    [1450,44,26,2.6,155,6.5,8.4,0.1,40,2.5,13,0.15,145,4,1.6,0.08], [60,100,100,135,135,60], 0,
    'Bốn tên lửa mỗi lượt. Nạp nhanh hơn 25%, giảm 15% sát thương phòng không khi bay hết tốc lực. Ưu tiên máy bay và xe.'),
  leviathan: troop('Leviathan', 'Pháo Đài Bay', 'kc', 11, 'cannon', 1450, 15, 60,
    [2450,55,58,4.5,210,5.5,9.5,0.12,48,3,12.5,0.15,42,2.5,1.5,0.12], [100,115,115,50,50,115], 0,
    'Bẫy nhiệt giảm 45% sát thương tên lửa phòng không và tăng 20% tốc độ trong 2,5 giây, hồi 12 giây. Hủy Diệt dừng 2,5 giây rồi đánh đất với 350% hỏa lực trong 4 ô, hồi 35 giây.'),
  ares: troop('Ares', 'Lính Xung Kích', 'ld', 0, 'burst', 65, 1, 7,
    [640,28,10,2.3,38,3,4.2,0.08,88,3.5,9,0.1,48,2.5,1.3,0.06], [100,50,50,50,0,50], 0,
    'Mỗi loạt thứ năm kèm lựu đạn, gây thêm 30% sát thương trong 1,8 ô.'),
  tyr: troop('Tyr', 'Lính Chống Tăng Hạng Nặng', 'ld', 1, 'rocket', 120, 2, 10,
    [720,33,15,2.4,246,4.5,5,0.08,17,1.5,8,0.1,33,2.5,1.8,0.08], [50,130,130,30,0,130], 0,
    'Tên lửa chống tăng hạng nặng cũng có thể đánh trực thăng bay thấp.'),
  vulcan: troop('Vulcan', 'Lính Phun Lửa', 'ld', 2, 'flame', 170, 2, 13,
    [1030,38,20,2.5,412,6,3.8,0.08,25,1.6,8.5,0.1,42,2.5,2.4,0.1], [130,50,50,0,0,50], 0,
    'Nhảy áp sát, quét lửa hình nón làm lộ lính ẩn. Giảm 30% sát thương nhận từ lính.'),
  heimdall: troop('Heimdall', 'Xe Thiết Giáp Pháo Đài', 'ld', 3, 'burst', 175, 2, 12,
    [1180,42,22,2.8,48,3.5,4.5,0.08,96,3.8,9,0.1,50,2.5,1.6,0.07], [120,50,50,50,0,50], 3.5,
    'Phát hiện lính ẩn trong vòng 3,5 ô.'),
  mars: troop('Mars', 'Xe Tăng Xung Kích', 'ld', 4, 'cannon', 300, 3, 17,
    [1940,52,43,3.5,165,5.5,5.5,0.08,15.5,1.5,8,0.1,46,2.5,1.5,0.06], [30,115,115,0,0,100], 0,
    'Thiết giáp xung kích, chuyên chống xe quân sự và xe đặc biệt.'),
  zeus: troop('Zeus', 'Xe Tăng Hạng Nặng', 'ld', 5, 'pulse', 490, 4, 25,
    [3050,68,74,4.6,315,8,5.8,0.08,17.5,1.4,8,0.1,40,2.2,2,0.08], [30,120,120,0,0,120], 0,
    'Pháo kép xung điện làm chậm xe trúng đạn 15% trong 1,5 giây.'),
  artemis: troop('Artemis', 'Xe Phòng Không', 'ld', 6, 'rocket', 320, 3, 18,
    [1680,48,37,3.3,175,6.2,9.5,0.1,25,1.8,9.5,0.1,48,2.5,2.4,0.1], [30,30,30,150,150,30], 0,
    'Dừng 0,5 giây để khóa mục tiêu. Ưu tiên máy bay, tên lửa nổ rộng.'),
  apollo: troop('Apollo', 'Pháo Hạng Nặng', 'ld', 7, 'howitzer', 560, 5, 28,
    [2150,56,43,3.5,490,12,13,0.1,9.5,0.9,8,0.1,35,2,3.8,0.15], [100,100,100,0,0,140], 0,
    'Dừng để triển khai trọng pháo. Nhờ đồng đội trinh sát để bắn ngoài tầm nhìn.'),
  atlas: troop('Atlas', 'Robot Chiến Đấu', 'ld', 8, 'pulse', 740, 6, 32,
    [3350,80,70,4.8,340,9.5,7,0.08,20,1.4,9,0.1,36,2,2.6,0.1], [100,100,100,50,50,100], 4,
    'Khiên bằng 20% máu, hồi sau 8 giây ngoài giao tranh. Vòm 4 ô giảm 20% sát thương cho đồng minh và phát hiện lính ẩn. Phòng không 5 ô cả khi di chuyển.'),
  horus: troop('Horus', 'Trực Thăng Chiến Đấu', 'ld', 9, 'pulse', 410, 4, 24,
    [1100,36,18,2.2,52,2.8,6.2,0.08,65,2.8,11,0.1,76,3,1.5,0.06], [120,55,55,100,0,40], 0,
    'Mục tiêu mặt đất mất 15% giáp trong 3 giây, không cộng dồn. Không cần sân bay.'),
  valkyrie: troop('Valkyrie', 'Tiêm Kích Hạng Nặng', 'ld', 10, 'plasma', 520, 4, 26,
    [1720,50,33,3.1,225,7.5,7.2,0.08,29,1.8,11.5,0.12,122,3.5,2,0.09], [65,115,115,130,130,65], 0,
    'Bốn tên lửa năng lượng mỗi lượt, hạ cánh để nạp. Ưu tiên máy bay và xe.'),
  seraphim: troop('Seraphim', 'Chiến Cơ Hạng Nặng', 'ld', 11, 'pulse', 1550, 15, 65,
    [2850,65,70,5.2,365,9.5,7.8,0.08,29,1.8,11,0.12,35,2,2.2,0.15], [100,130,130,60,60,130], 0,
    'Giảm 20% sát thương trực diện trừ tên lửa. Trừng Phạt dừng 1,5 giây rồi phóng 6 đầu đạn, tổng 420% hỏa lực trong 4,5 ô, hồi 35 giây.'),
};

export const nameOf = (k: Kind, f: Faction) => k !== 'super' ? SPECS[k].name
  : f === 'kc' ? 'Tên Lửa Hạt Nhân' : 'Hệ Thống Không Gian';
export const isAA = (k: Kind) => k === 'porcupine' || k === 'artemis' || k === 'sam';
export const altitude = (k: Kind) => SPECS[k].group === 4 ? 4.6 : SPECS[k].air ? 3.25 : 0;
export const FORESTS = [-1, 1].flatMap(s => [-1, 1].flatMap(t => [
  {x: s * 13, z: t * 6, radius: 3.6}, {x: s * 32, z: t * 21, radius: 4.1},
  {x: s * 55, z: t * 7, radius: 4}, {x: s * 60, z: t * 33, radius: 4.7},
  {x: s * 16, z: t * 49, radius: 4.4}, {x: s * 49, z: t * 57, radius: 5},
]));
export const CRATES = [-1, 1].flatMap(s => [-1,1].flatMap(t => [
  {x: s * 66, z: t * 6}, {x: s * 47, z: t * 25}, {x: s * 20, z: t * 53},
  {x: s * 9, z: t * 2},
]));

// Half-extents in world units, measured from the central bridge.
export const X = 108;
export const Z = 80;
export const HOME = X * 3 / 4;
export const BRIDGES = [-53, -25, 0, 25, 53];
export const RELAYS = [
  { x: -11, z: BRIDGES[1] }, { x: 11, z: BRIDGES[3] },
  { x: 28, z: BRIDGES[0] }, { x: -28, z: BRIDGES[4] },
];
export const RIDGES = [-1, 1].flatMap(s => [-1, 1].flatMap(t => [
  { x: 20 * s, z: 12.5 * t, radius: 3.8 },
  { x: 8 * s, z: 38 * t, radius: 2.6 },
  { x: 40 * s, z: 37 * t, radius: 3.3 },
  { x: 46 * s, z: 12 * t, radius: 3.7 },
  { x: 74 * s, z: 47 * t, radius: 5.3 },
  { x: 18 * s, z: 70 * t, radius: 4.2 },
  { x: 59 * s, z: 68 * t, radius: 3.1 },
]));
export const BUILD_LIMIT = 2;
export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
export const dist2 = (a: Point, b: Point) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2;
export const heading = (a: Point, b: Point) => Math.atan2(b.x - a.x, b.z - a.z);
export const shortTurn = (delta: number) => Math.atan2(Math.sin(delta), Math.cos(delta));
export const shore = (z: number) => 3.6 + .55 * Math.sin(z * .47) + .3 * Math.sin(z * 1.42);
export const hqX = (s: Side) => s === 0 ? -HOME : HOME;
export const timer = (n: number) => Math.floor(n / 60).toString().padStart(2, '0') + ':' + Math.floor(n % 60).toString().padStart(2, '0');
