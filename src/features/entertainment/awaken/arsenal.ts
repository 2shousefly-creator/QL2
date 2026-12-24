export type Side = 0 | 1 | 2;
export const GUARD = 2;
export type Faction = 'kc' | 'ld';
export const FACTIONS = { kc: 'Kháng Chiến', ld: 'Liên Đoàn' };
export type Point = { x: number; z: number };
export type Gun = 'burst' | 'rocket' | 'cannon' | 'howitzer' | 'sniper' | 'pulse' | 'plasma'
  | 'salvo' | 'flame' | 'napalm' | 'grenade' | 'nova' | 'warhead' | 'nuke' | 'orbital';
export const BUILDINGS = ['hq','yard','barracks','factory','special','airfield','runway','tower','bunker','sam','super'] as const;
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
export const HQ_INCOME = [600, 900, 1200, 1500, 1800];
export const INCOME_STEP = 20;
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
    mobile: family === 3 || [0,3,4,8].includes(slot) || (faction === 'kc' ? slot === 5 : slot === 2),
  };
}

export const SPECS: Record<Kind, Profile> = {
  hq: structure('Trung Tâm Chỉ Huy', 1, 6, 5, 1, 0, 0,
    [6500,250,85,4,0,0,0,0,0,0,12,0.2,0,0,0,0], { zone: 17, income: HQ_INCOME[0], upgrades: [[350,25],[650,35],[1100,50],[1800,70]] },
    'Cung cấp tiếp tế, tăng tốc độ thu gom thùng 20% và mở công nghệ. Mỗi cấp nghiên cứu tăng 20 tiếp tế/phút ở mọi cấp HQ. Mất sở chỉ huy sẽ thua trận.'),
  yard: structure('Xưởng Xây Dựng', 1, 4, 3.7, 4, 220, 16,
    [2400,100,45,3,0,0,0,0,0,0,9,0.1,0,0,0,0], { zone: 12, repairRange: 12, heal: 7 },
    'Mở rộng vùng xây và sửa các công trình lân cận. Mỗi xưởng giảm 15% thời gian xây, tính tối đa 3 xưởng.'),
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
  lynx: troop('Lynx', 'Lính Trinh Sát', 'kc', 0, 'burst', 45, 1, 7,
    [550,25,10,2,25,2,5,0.1,125,5,6,0.1,60,2.5,1,0.05], [100,30,30,30,0,50], 0,
    'Ẩn trong rừng sau 5 giây không khai hỏa. Bắn làm lộ vị trí.'),
  scorpion: troop('Scorpion', 'Lính Chống Tăng', 'kc', 1, 'rocket', 95, 1, 10,
    [620,29,15,2,225,4,6,0.1,22,1.5,7,0.1,48,2.5,1.5,0.08], [30,100,100,0,0,100], 0,
    'Dừng để bắn tên lửa chống xe và công trình.'),
  owl: troop('Owl', 'Lính Bắn Tỉa', 'kc', 2, 'sniper', 145, 2, 13,
    [450,18,7,1.8,575,8,12,0.1,15,1.5,13,0.1,30,2,1,0.05], [100,30,30,30,0,30], 0,
    'Ẩn trong rừng sau 6 giây ngừng bắn. Phát đầu sau 6 giây tăng 25% sát thương và xuyên 30% giáp.'),
  coyote: troop('Coyote', 'Xe Trinh Sát', 'kc', 3, 'burst', 145, 2, 12,
    [850,35,17,2,30,2.5,5.5,0.1,133,5,6.5,0.1,95,2.5,1,0.05], [100,30,30,30,0,30], 4,
    'Phát hiện lính ẩn trong 4 ô. Hai Coyote cùng bắn lính hoặc trực thăng tăng 15% tốc độ bắn.'),
  armadillo: troop('Armadillo', 'Xe Tăng Hạng Nhẹ', 'kc', 4, 'cannon', 245, 3, 17,
    [1660,49,35,3,86,4.5,6.5,0.1,45,2,7.5,0.1,65,2.5,1.2,0.06], [30,100,100,0,0,100], 0,
    'Bắn khi di chuyển, hiệu quả với xe và công trình.'),
  jaguar: troop('Jaguar', 'Xe Tăng Bao Vây', 'kc', 5, 'cannon', 365, 4, 25,
    [2690,63,60,4.2,125,5,7.5,0.1,18,1.5,10,0.1,56,2.5,1.5,0.06], [30,100,100,0,0,100], 0,
    'Mỗi loạt 2 viên cách nhau 0,1 giây, mỗi viên gây 100% hỏa lực. Ưu tiên dừng ở tầm xa để bắn nhanh gấp đôi và tăng 2 ô tầm bắn.'),
  porcupine: troop('Porcupine', 'Xe Phòng Không', 'kc', 6, 'rocket', 175, 3, 18,
    [1420,42,30,2.8,145,4.5,11,0.15,90,2.5,13,0.1,62,2.5,1.8,0.08], [10,10,10,100,100,10], 0,
    'Ưu tiên máy bay trong tầm. Tên lửa bám mục tiêu tối đa 6 giây, chỉ gây 10% sát thương lên mặt đất.'),
  mammoth: troop('Mammoth', 'Pháo Tự Hành', 'kc', 7, 'howitzer', 275, 5, 28,
    [1100,39,25,2.5,890,12,14,0.15,13,1,15,0.1,35,2.5,2,0.08], [100,100,100,0,0,100], 0,
    'Dừng lại triển khai nòng pháo. Thu nòng ngay khi di chuyển.'),
  salamander: troop('Salamander', 'Xe Thiêu Đốt', 'kc', 8, 'napalm', 495, 10, 39,
    [2350,59,52,3.8,330,10,9,0.12,38,2.6,10,0.1,68,2.5,1.5,0.1], [100,100,100,0,0,100], 0,
    'Đốt thêm 40% sát thương trong 4 giây, xuyên 50% giáp và chỉ làm mới thời gian. Dưới 40% máu chạy nhanh hơn 25% trong 5 giây, hồi 20 giây.'),
  dragonfly: troop('Dragonfly', 'Trực Thăng Tấn Công', 'kc', 9, 'burst', 185, 4, 18,
    [920,30,14,1.8,52,2,7.5,0.1,68,4,10,0.12,100,3.5,1.2,0.05], [100,30,30,100,0,30], 0,
    'Đứng yên tăng 3 ô tầm nhìn. Bay qua địa hình, không cần sân bay.'),
  hawk: troop('Hawk', 'Tiêm Kích Đánh Chặn', 'kc', 10, 'plasma', 415, 5, 26,
    [1450,44,26,2.6,245,6.5,8.5,0.1,40,2.5,13,0.15,145,4,1.2,0.08], [100,100,100,100,100,100], 0,
    'Bốn tên lửa năng lượng mỗi lượt, ưu tiên không quân và xe. Hạ cánh tại Sân Bay để nạp đạn.'),
  leviathan: troop('Leviathan', 'Pháo Đài Bay', 'kc', 11, 'cannon', 1500, 15, 45,
    [2450,55,58,4.5,310,8.5,8,0.12,48,1.8,10,0.15,42,2,1.5,0.12], [100,100,100,100,100,100], 0,
    'Bẫy nhiệt giảm 45% sát thương tên lửa phòng không và tăng 20% tốc độ trong 2,5 giây, hồi 12 giây. Hủy Diệt dừng 2,5 giây rồi gây 200% hỏa lực lên mặt đất trong bán kính 3 ô, hồi 80 giây.'),
  ares: troop('Ares', 'Lính Xung Kích', 'ld', 0, 'burst', 50, 1, 7,
    [580,25,12,2,27,2,5,0.1,118,3.5,6,0.1,48,2.5,1,0.05], [100,30,30,30,0,50], 0,
    'Mỗi loạt thứ năm kèm lựu đạn, gây thêm 30% sát thương trong 1,8 ô.'),
  tyr: troop('Tyr', 'Lính Chống Tăng Hạng Nặng', 'ld', 1, 'rocket', 100, 1, 10,
    [660,29,18,2,246,4,5.5,0.1,21,1.5,7,0.1,39,2.5,1.5,0.08], [30,100,100,30,0,100], 0,
    'Tên lửa chống tăng hạng nặng cũng có thể đánh trực thăng bay thấp.'),
  vulcan: troop('Vulcan', 'Lính Phun Lửa', 'ld', 2, 'flame', 150, 2, 13,
    [1030,38,25,2.5,412,6,3,0.05,25,1.5,6,0.1,45,2.5,2.4,0.1], [100,30,30,0,0,30], 0,
    'Nhảy áp sát, quét lửa hình nón làm lộ lính ẩn. Giảm 30% sát thương nhận từ bộ binh.'),
  heimdall: troop('Heimdall', 'Xe Thiết Giáp Pháo Đài', 'ld', 3, 'burst', 150, 2, 12,
    [1680,44,22,2.8,48,3.5,4.5,0.1,96,3.8,6,0.1,38,2,1.6,0.07], [100,30,30,30,0,30], 3.5,
    'Phát hiện lính ẩn trong 3,5 ô. Cứ 6 giây phun lửa 5 ô trong 2 giây. Mỗi 0,5 giây gây 200% hỏa lực lên lính, mục tiêu khác chịu 30% lượng này.'),
  mars: troop('Mars', 'Xe Tăng Xung Kích', 'ld', 4, 'cannon', 250, 3, 17,
    [1740,52,35,3,155,5,5.5,0.1,28,1.5,6.5,0.1,54,2.5,1.25,0.06], [30,100,100,0,0,100], 0,
    'Vừa tiến công vừa phá xe và công trình.'),
  zeus: troop('Zeus', 'Xe Tăng Hạng Nặng', 'ld', 5, 'pulse', 370, 4, 25,
    [3050,68,68,4.6,515,10,7,0.1,17.5,1.5,8,0.1,40,2.5,1.6,0.08], [30,100,100,0,0,100], 0,
    'Dừng để nhắm pháo kép. Làm chậm xe trúng đạn 15% trong 1,5 giây.'),
  artemis: troop('Artemis', 'Xe Phòng Không', 'ld', 6, 'rocket', 180, 3, 18,
    [1560,44,33,3,164,4.5,11,0.15,80,2.5,13,0.1,50,2.5,1.8,0.08], [10,10,10,100,100,10], 0,
    'Ưu tiên máy bay trong tầm. Tên lửa bám mục tiêu tối đa 6 giây, chỉ gây 10% sát thương lên mặt đất.'),
  apollo: troop('Apollo', 'Pháo Hạng Nặng', 'ld', 7, 'salvo', 280, 5, 28,
    [1250,40,27,2.6,1164,12,12.5,0.15,10,1,13.5,0.1,30,2,2,0.08], [100,100,100,0,0,100], 0,
    'Dừng để phóng 10 hỏa tiễn phân tán quanh mục tiêu. Mỗi đầu đạn gây 10% hỏa lực của cả loạt, cùng bán kính nổ. Thu giàn phóng ngay khi di chuyển.'),
  atlas: troop('Atlas', 'Robot Chiến Đấu', 'ld', 8, 'pulse', 500, 10, 39,
    [3090,75,70,4.8,610,11,6,0.08,25,2,7.5,0.1,30,2,2,0.1], [100,100,100,50,50,100], 4,
    'Khiên bằng 20% máu, hồi sau 8 giây ngoài giao tranh. Vòm 4 ô giảm 20% sát thương cho đồng minh và phát hiện lính ẩn. Phòng không phụ 5 ô.'),
  horus: troop('Horus', 'Trực Thăng Chiến Đấu', 'ld', 9, 'pulse', 190, 4, 18,
    [990,31,15,1.8,28,2,7,0.1,130,4,10,0.12,88,3.5,1.2,0.05], [100,30,30,100,0,30], 4.5,
    'Bay thấp vượt địa hình, phát hiện lính ngụy trang trong 4,5 ô.'),
  valkyrie: troop('Valkyrie', 'Tiêm Kích Hạng Nặng', 'ld', 10, 'plasma', 420, 5, 26,
    [1350,42,26,2.6,245,6.5,8.5,0.1,40,2.5,13,0.15,170,4,1.2,0.08], [100,100,100,100,100,100], 0,
    'Bốn tên lửa năng lượng mỗi lượt, ưu tiên không quân và xe. Hạ cánh tại Sân Bay để nạp đạn.'),
  seraphim: troop('Seraphim', 'Chiến Cơ Hạng Nặng', 'ld', 11, 'pulse', 1550, 15, 45,
    [2550,57,60,4.6,190,6.5,8,0.08,80,2.5,10,0.12,50,2,1.2,0.1], [100,100,100,100,100,100], 0,
    'Giảm 20% sát thương trực diện từ đạn thường. Trừng Phạt dừng 1,5 giây rồi bắn 6 đầu đạn cách nhau 0,15 giây trong vùng 3 ô. Mỗi quả nổ 1,2 ô, tổng 200% hỏa lực, hồi 80 giây.'),
};

export const nameOf = (k: Kind, f: Faction) => k !== 'super' ? SPECS[k].name
  : f === 'kc' ? 'Tên Lửa Hạt Nhân' : 'Hệ Thống Không Gian';
export const isAA = (k: Kind) => k === 'porcupine' || k === 'artemis' || k === 'sam';
export const altitude = (k: Kind) => SPECS[k].group === 4 ? 4.6 : SPECS[k].air ? 3.25 : 0;
export const FORESTS = [-1, 1].flatMap(s => [-1, 1].flatMap(t => [
  {x: s * 13, z: t * 6, radius: 3.6}, {x: s * 32, z: t * 21, radius: 4.1},
  {x: s * 55, z: t * 7, radius: 4}, {x: s * 60, z: t * 33, radius: 4.7},
  {x: s * 93, z: t * 15, radius: 4.3}, {x: s * 115, z: t * 52, radius: 4.7},
  {x: s * 16, z: t * 49, radius: 4.4}, {x: s * 49, z: t * 57, radius: 5},
]));
export const CRATES = [-1, 1].flatMap(s => [-1,1].flatMap(t => [
  {x: s * 105, z: t * 6}, {x: s * 47, z: t * 25}, {x: s * 20, z: t * 53},
  {x: s * 24, z: t * 3},
]));

// Half-extents in world units, measured from the central bridge.
export const X = 162;
export const Z = 80;
export const HOME = 120;
export const BRIDGES = [-60, -30, 0, 30, 60];
export const RELAYS = [BRIDGES[0],BRIDGES[2],BRIDGES[4]].map(z => ({ x:0,z }));
export const SITE_RADIUS = world(3);
export const SITE_INCOME = 250;
export const CAPTURE_TIME = 5;
export const SITE_SIGHT = world(6);
export const crossingWidth = (z: number) => RELAYS.some(r => r.z === z) ? SITE_RADIUS : 2.9;
export const RIDGES = [-1, 1].flatMap(s => [-1, 1].flatMap(t => [
  { x: 20 * s, z: 12.5 * t, radius: 3.8 },
  { x: 8 * s, z: 38 * t, radius: 2.6 },
  { x: 40 * s, z: 37 * t, radius: 3.3 },
  { x: 46 * s, z: 12 * t, radius: 3.7 },
  { x: 74 * s, z: 47 * t, radius: 5.3 },
  { x: 98 * s, z: 36 * t, radius: 4.4 }, { x: 135 * s, z: 55 * t, radius: 5.7 },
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
