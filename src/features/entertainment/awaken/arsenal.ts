export type Side = 0 | 1 | 2;
export const GUARD = 2;
export type Faction = 'kc' | 'ld';
export const FACTIONS = { kc: 'Kháng Chiến', ld: 'Liên Đoàn' };
export type Point = { x: number; z: number };
export type Gun = 'burst' | 'rocket' | 'cannon' | 'howitzer' | 'sniper' | 'pulse' | 'plasma'
  | 'salvo' | 'flame' | 'fusion' | 'grenade' | 'nova' | 'warhead' | 'nuke' | 'orbital';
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
export const BURN_SHARE = .1;
export const JET_ENERGY = 100;
export const VOLLEY_COST = 5;
export const world = (squares: number) => squares * CELL;
export const MAMMOTH_SPEED = world(9);
export const APOLLO_SPEED = world(6);
export const ARTILLERY_AIM = 1.25;
export const SUPPORT_RANGE = world(5);
export const artillery = (k: Kind) => k === 'mammoth' || k === 'apollo';

// Local muzzle coordinates shared by the meshes and weapon simulation.
export const mounts = {
  tower: {
    kc: { offset: 0, height: 4.53, forward: 3.04 },
    ld: { offset: 0, height: 2.06, forward: 2.96 },
  },
  bunker: {
    kc: { offset: .85, height: 2.42, forward: 5.26 },
    ld: { offset: .77, height: 2.33, forward: 5.06 },
  },
  atlas: { offset: .96, height: 1.89, forward: 1.65 },
};
export const cells = (world: number) => world / CELL;
export const cellText = (world: number) => cells(world).toLocaleString('vi-VN', {maximumFractionDigits: 2});
export const HQ_INCOME = [600, 900, 1200, 1500, 1800];
export const INCOME_STEP = 20;
export const HQ_CAP = [20, 32, 47, 65, 90];
export const TARGETS = ['Lính','Xe quân sự','Xe đặc biệt','Trực thăng','Tiêm kích','Công trình'] as const;
type Factors = [number, number, number, number, number, number];
export const STATS = ['hp','armor','damage','range','cycle','sight','speed','splash'] as const;
type Attributes = Record<typeof STATS[number], number>;
type Sheet = [hp: number, armor: number, damage: number, range: number,
  rpm: number, sight: number, speed: number, splash: number];

// The launcher sits on the upper hull. Its range is fixed, while its
// firing period follows the researched gun rate.
type AirDefense = { range: number; rate: number; offset: number; height: number; forward: number };
export interface Profile extends Attributes {
  name: string; role: string; detail: string;
  faction?: Faction; group: number; factors: Factors; growth: Attributes;
  hq: number; producer?: Base; tier: number; qs: number;
  cost: number; seconds: number; radius: number; height: number;
  gun?: Gun; airDefense?: AirDefense; air: boolean; mobile: boolean; detect: number;
  limit?: number; size: number; modelSize: number; income: number; production: number;
  zone: number; heal: number; repairRange: number;
  upgrades?: [cost: number, seconds: number][];
}

// One research rule for the whole arsenal, so no unit outgrows another. Each
// level adds 4% health, 4% damage, 3% fire rate, 3% speed and 2% toughness
// from armour. The published increments are these shares, rounded.
const share = (n: number, part: number, digits: number) => Math.round(n * part * 10 ** digits) / 10 ** digits;
const reach = (n: number) => !n || n > 100 ? 0 : n < 4 ? .05 : n < 7 ? .08 : n < 10 ? .12 : .15;
function research([hp, armor, damage, range, rpm, sight, speed, splash]: Sheet): Attributes {
  return {
    hp: share(hp,.04,0), armor: share(100+armor,.02,1), damage: share(damage,.04,damage > 100 ? 0 : 1),
    range: world(reach(range)), cycle: share(rpm,.03,rpm > 40 ? 1 : 2), sight: world(sight ? .1 : 0),
    speed: world(share(speed,.03,speed > 40 ? 1 : 2)), splash: world(share(splash,.04,2)),
  };
}
// Rates in the design table are per minute. Only runtime profiles use seconds.
function attributes(sheet: Sheet) {
  const [hp, armor, damage, range, rpm, sight, speed, splash] = sheet;
  return { hp, armor, damage, range: world(range), cycle: rpm ? 60 / rpm : 0, sight: world(sight),
    speed: world(speed) / 60, splash: world(splash), growth: research(sheet) };
}
const passive = { income: 0, production: 0, zone: 0, heal: 0, repairRange: 0 };
function structure(name: string, hq: number, size: number, modelSize: number, height: number, limit: number,
  cost: number, seconds: number, values: Sheet, extra: Partial<Profile>, detail: string): Profile {
  return { ...passive, ...attributes(values), name, role: detail, detail, hq, size, modelSize, height, limit, cost, seconds,
    group: 5, factors: [0,0,0,0,0,0], tier: 1, qs: 0, air: false, mobile: false,
    radius: world(size) / 2, ...extra, detect: world(extra.detect ?? 0),
    zone: world(extra.zone ?? 0), repairRange: world(extra.repairRange ?? 0),
    ...(extra.gun === 'nuke' ? {cycle: 180} : {}) };
}
function troop(name: string, role: string, faction: Faction, slot: number, gun: Gun,
  cost: number, qs: number, seconds: number, values: Sheet, factors: Factors, detect: number, detail: string,
  equipment: Pick<Profile,'airDefense' | 'limit'> = {}): Profile {
  const family = Math.floor(slot / 3), tier = slot % 3 + 1;
  const group = slot === 10 ? 4 : family;
  return { ...passive, ...attributes(values), ...equipment, name, role, detail, faction, gun, group, factors, detect: world(detect),
    cost, qs, seconds, size: 0, modelSize: 0, air: family === 3, tier, hq: tier + Number(family >= 2),
    producer: (['barracks','factory','special','airfield'] as const)[family],
    radius: [.45,.49,.48,.73,.87,1,.94,.99,1.1,1,1.05,1.43][slot],
    height: [1.5,1.5,1.5,1.4,1.5,1.8,1.94,2,2.6,1.65,1,2.25][slot],
    mobile: family === 3 || [0,3,4,8].includes(slot) || (faction === 'kc' ? slot === 5 : slot === 2),
  };
}

// Both factions keep the same construction and research slot. Select the
// weapon stats before applying the levels saved for that slot.
function tower(name: string, height: number, hp: number, damage: number, range: number, rpm: number, sight: number) {
  return structure(name, 1, 2, 6, height, 4, 160, 11,
    [hp,20,damage,range,rpm,sight,0,1.2],
    { gun: 'burst', detect: 5, factors: [100,30,30,30,0,30] },
    'Tự động bắn mục tiêu mặt đất và trực thăng, phát hiện lính ngụy trang trong 5 ô.');
}
export const TOWERS: Record<Faction, Profile> = {
  kc: tower('Tháp Canh', 5.3, 1250, 415, 11, 15, 12),
  ld: tower('Lô Cốt', 2.6, 1650, 45, 6, 180, 6),
};

export const SPECS: Record<Kind, Profile> = {
  hq: structure('Trung Tâm Chỉ Huy', 1, 2, 6, 5, 1, 0, 0,
    [10000,85,0,0,0,5,0,0], { zone: 8, income: HQ_INCOME[0], upgrades: [[350,25],[650,35],[1100,50],[1800,70]] },
    'Cung cấp tiếp tế, tăng tốc độ thu gom thùng 20% và mở công nghệ. Mỗi cấp nghiên cứu tăng 20 tiếp tế/phút ở mọi cấp HQ. Mất sở chỉ huy sẽ thua trận.'),
  yard: structure('Xưởng Xây Dựng', 1, 2, 4, 3.7, 4, 220, 16,
    [2000,42,0,0,0,5,0,0], { zone: 10, repairRange: 12, heal: 7 },
    'Mở rộng vùng xây về phía ngoài căn cứ và sửa các công trình lân cận. Mỗi xưởng giảm 15% thời gian xây, tính tối đa 3 xưởng.'),
  barracks: structure('Doanh Trại', 1, 2, 3, 2.35, 2, 180, 12,
    [1400,20,0,0,0,5,0,0], { production: 100, upgrades: [[220,18],[280,26]] },
    'Huấn luyện bộ binh. Nâng cấp để mở thêm hai loại lính.'),
  factory: structure('Xưởng Xe Quân Sự', 1, 3, 5, 3, 2, 280, 18,
    [1800,24,0,0,0,5,0,0], { production: 100, upgrades: [[240,22],[300,32]] },
    'Chế tạo xe trinh sát và xe tăng chủ lực.'),
  special: structure('Xưởng Xe Đặc Biệt', 2, 3, 5, 3.2, 2, 380, 22,
    [2000,30,0,0,0,5,0,0], { production: 100, upgrades: [[280,28],[350,40]] },
    'Chế tạo xe phòng không, pháo và đơn vị đặc biệt hạng nặng.'),
  airfield: structure('Xưởng Máy Bay', 2, 3, 5, 2.4, 2, 360, 22,
    [1800,25,0,0,0,5,0,0], { production: 100, upgrades: [[320,28],[400,40]] },
    'Chế tạo trực thăng, tiêm kích và trực thăng hạng nặng.'),
  runway: structure('Sân Bay', 3, 3, 6, 1.7, 4, 300, 18,
    [1500,28,0,0,0,5,0,0], { heal: 36, repairRange: 4 },
    'Hai chỗ đỗ tiêm kích. Tiêm kích đỗ nạp 5 năng lượng và hồi 5% máu mỗi giây. Sửa các máy bay khác trong 4 ô.'),
  tower: TOWERS.kc,
  bunker: structure('Tháp Chống Tăng', 2, 3, 9, 3.35, 4, 260, 15,
    [2200,35,380,7,26,7,0,1.8], { gun: 'cannon', factors: [20,100,100,0,0,100] },
    'Hai nòng pháo luân phiên bắn từng phát, chuyên chống xe quân sự và xe đặc biệt.'),
  sam: structure('Tháp Phòng Không', 2, 2, 3, 3, 4, 240, 15,
    [1500,40,228,10,45,10,0,2.4], { gun: 'rocket', factors: [10,10,10,100,100,10] },
    'Ưu tiên máy bay. Khi không có máy bay trong tầm, gây 10% sát thương lên mặt đất.'),
  super: structure('Siêu Vũ Khí', 5, 3, 6, 4.5, 1, 2200, 65,
    [2600,35,4500,999,.33,5,0,7], { gun: 'nuke', qs: 40, factors: [100,100,100,100,0,100] },
    'Chọn tâm nổ ở vùng đã khám phá. Cảnh báo 10 giây, khai hỏa trong 5 giây cuối. Xuyên ngụy trang, giảm 35% ở rìa. Không trúng tiêm kích bay cao.'),
  lynx: troop('Lynx', 'Lính Trinh Sát', 'kc', 0, 'burst', 45, 1, 7,
    [550,10,25,3.5,125,4.5,60,1], [100,30,30,30,0,50], 0,
    'Băng qua rừng, nơi mọi xe và lính Liên Đoàn phải đi vòng. Ẩn trong rừng sau 5 giây không khai hỏa. Bắn làm lộ vị trí.'),
  scorpion: troop('Scorpion', 'Lính Chống Tăng', 'kc', 1, 'rocket', 95, 1, 10,
    [620,15,225,4.5,22,5.5,48,1.5], [30,100,100,0,0,100], 0,
    'Dừng để bắn tên lửa chống xe và công trình. Băng qua rừng.'),
  owl: troop('Owl', 'Lính Bắn Tỉa', 'kc', 2, 'sniper', 145, 2, 13,
    [450,7,575,10.5,15,11.5,30,1], [100,30,30,30,0,30], 0,
    'Băng qua rừng. Ẩn trong rừng sau 6 giây ngừng bắn. Phát đầu sau 6 giây tăng 25% sát thương và xuyên 30% giáp.'),
  coyote: troop('Coyote', 'Xe Trinh Sát', 'kc', 3, 'burst', 145, 2, 12,
    [980,17,34,4,133,5,95,1], [100,30,30,30,0,30], 4,
    'Phát hiện lính ẩn trong 4 ô. Hai Coyote cùng bắn lính hoặc trực thăng tăng 15% tốc độ bắn.'),
  armadillo: troop('Armadillo', 'Xe Tăng Hạng Nhẹ', 'kc', 4, 'cannon', 245, 3, 17,
    [1850,35,108,5,45,6,65,1.2], [30,100,100,0,0,100], 0,
    'Bắn khi di chuyển, hiệu quả với xe và công trình.'),
  jaguar: troop('Jaguar', 'Xe Tăng Bao Vây', 'kc', 5, 'cannon', 365, 4, 25,
    [2350,60,140,6,18,8.5,56,1.5], [30,100,100,0,0,100], 0,
    'Mỗi loạt 2 viên cách nhau 0,1 giây, mỗi viên gây 100% hỏa lực. Ưu tiên dừng ở tầm xa để bắn nhanh gấp đôi và tăng 2 ô tầm bắn.'),
  porcupine: troop('Porcupine', 'Xe Phòng Không', 'kc', 6, 'rocket', 175, 3, 18,
    [1420,30,130,9.5,60,11.5,62,1.8], [10,10,10,100,100,10], 0,
    'Ưu tiên máy bay trong tầm. Tên lửa bám mục tiêu tối đa 6 giây, chỉ gây 10% sát thương lên mặt đất.'),
  mammoth: troop('Mammoth', 'Pháo Tự Hành', 'kc', 7, 'howitzer', 275, 5, 28,
    [1100,25,790,12.5,8,14.5,35,1.5], [100,100,100,0,0,100], 0,
    `Dừng lại ngắm trong ${ARTILLERY_AIM.toLocaleString('vi-VN')} giây. Đạn bay theo đường vòng cung với tốc độ ${cellText(MAMMOTH_SPEED)} ô/giây. Thu nòng ngay khi di chuyển.`),
  salamander: troop('Salamander', 'Xe Thiêu Đốt', 'kc', 8, 'fusion', 495, 10, 39,
    [2350,52,640,7,22,8.5,60,1.5], [100,100,100,0,0,100], 0,
    'Đạn nhiệt hạch gây Thiêu Đốt bằng 10% hỏa lực mỗi 0,5 giây trong 5 giây lên mọi mục tiêu mặt đất trong vụ nổ, bỏ qua 25% giáp. Trúng lại chỉ làm mới thời gian. Dưới 40% máu, Bản Năng Sinh Tồn tăng 25% tốc độ và hồi tổng cộng 35% máu tối đa trong 5 giây, hồi chiêu 60 giây.',
    { limit: 1 }),
  dragonfly: troop('Dragonfly', 'Trực Thăng Tấn Công', 'kc', 9, 'burst', 185, 4, 18,
    [1120,14,67,6,68,8.5,100,1.2], [100,30,30,100,0,30], 0,
    'Đứng yên tăng 3 ô tầm nhìn. Bay qua địa hình, không cần sân bay.'),
  hawk: troop('Hawk', 'Tiêm Kích Đánh Chặn', 'kc', 10, 'plasma', 415, 5, 26,
    [1450,26,245,10,60,11.5,345,1.2], [100,100,100,100,100,100], 0,
    '6 tên lửa mỗi loạt, tốn 5 năng lượng. Bay 20 ô tốn 5 năng lượng. Dưới 5 tự về Sân Bay để nạp đầy 100 năng lượng và hồi máu. Ưu tiên mục tiêu chỉ định, tiêm kích rồi trực thăng.'),
  leviathan: troop('Leviathan', 'Pháo Đài Bay', 'kc', 11, 'burst', 1500, 15, 45,
    [5200,58,600,6.5,48,8.5,42,1.5], [100,100,100,100,100,100], 0,
    'Bẫy nhiệt giảm 45% sát thương tên lửa phòng không và tăng 20% tốc độ trong 2,5 giây, hồi 12 giây. Hủy Diệt dừng 2,5 giây rồi gây 200% hỏa lực lên mặt đất trong bán kính 3 ô, hồi 80 giây.',
    { limit: 1, airDefense: { range: world(8.5), rate: .9, offset: .93, height: 1.46, forward: -1.08 } }),
  ares: troop('Ares', 'Lính Xung Kích', 'ld', 0, 'burst', 50, 1, 7,
    [580,12,27,3.5,118,4.5,48,1], [100,30,30,30,0,50], 0,
    'Mỗi loạt thứ năm kèm lựu đạn, gây thêm 30% sát thương trong 1,8 ô.'),
  tyr: troop('Tyr', 'Lính Chống Tăng Hạng Nặng', 'ld', 1, 'rocket', 100, 1, 10,
    [660,18,255,4,21,5.5,39,1.5], [30,100,100,30,0,100], 0,
    'Tên lửa chống tăng hạng nặng cũng có thể đánh trực thăng bay thấp.'),
  vulcan: troop('Vulcan', 'Lính Phun Lửa', 'ld', 2, 'flame', 150, 2, 13,
    [1100,25,412,1.5,25,4.5,45,2.4], [100,30,30,0,0,30], 0,
    'Nhảy áp sát, quét lửa hình nón làm lộ lính ẩn. Giảm 30% sát thương nhận từ bộ binh.'),
  heimdall: troop('Heimdall', 'Xe Thiết Giáp Pháo Đài', 'ld', 3, 'burst', 150, 2, 12,
    [1500,22,42,3,96,4.5,38,1.6], [100,30,30,30,0,30], 3.5,
    'Phát hiện lính ẩn trong 3,5 ô. Cứ 6 giây phun lửa trong 2 giây, tầm phun bằng tầm bắn. Mỗi 0,5 giây gây 100% hỏa lực lên lính, mục tiêu khác chịu 30% lượng này.'),
  mars: troop('Mars', 'Xe Tăng Xung Kích', 'ld', 4, 'cannon', 250, 3, 17,
    [2050,35,215,4,28,5,54,1.25], [30,100,100,0,0,100], 0,
    'Vừa tiến công vừa phá xe và công trình.'),
  zeus: troop('Zeus', 'Xe Tăng Hạng Nặng', 'ld', 5, 'pulse', 370, 4, 25,
    [2750,68,640,5.5,17.5,6.5,40,1.6], [30,100,100,0,0,100], 0,
    'Dừng để nhắm pháo kép. Làm chậm xe trúng đạn 15% trong 1,5 giây.'),
  artemis: troop('Artemis', 'Xe Phòng Không', 'ld', 6, 'rocket', 180, 3, 18,
    [1560,33,138,9.5,57,11.5,50,1.8], [10,10,10,100,100,10], 0,
    'Ưu tiên máy bay trong tầm. Tên lửa bám mục tiêu tối đa 6 giây, chỉ gây 10% sát thương lên mặt đất.'),
  apollo: troop('Apollo', 'Pháo Hạng Nặng', 'ld', 7, 'salvo', 280, 5, 28,
    [1250,27,910,11,7,12,30,2], [100,100,100,0,0,100], 0,
    `Dừng lại ngắm trong ${ARTILLERY_AIM.toLocaleString('vi-VN')} giây rồi phóng 10 hỏa tiễn theo vòng cung với tốc độ ${cellText(APOLLO_SPEED)} ô/giây. Mỗi quả gây 10% hỏa lực của cả loạt, cùng bán kính nổ.`),
  atlas: troop('Atlas', 'Robot Chiến Đấu', 'ld', 8, 'burst', 500, 10, 39,
    [3090,70,395,4.5,54,6,34,2], [100,100,100,50,50,100], 4,
    'Hai nòng súng bắn luân phiên. Khiên cá nhân bằng 20% máu, hồi sau 8 giây ngoài giao tranh. Khi khai hỏa hoặc bị tấn công, Vòm Bảo Hộ giảm 20% sát thương cho đồng minh và phát hiện lính ẩn trong 4 ô. Vòm tắt sau 5 giây ngoài giao tranh.',
    { limit: 1, airDefense: { range: world(6), rate: 2, offset: .52, height: 2.94, forward: -.78 } }),
  horus: troop('Horus', 'Trực Thăng Chiến Đấu', 'ld', 9, 'pulse', 190, 4, 18,
    [1200,15,37,5.5,130,8.5,88,1.2], [100,30,30,100,0,30], 4.5,
    'Bay thấp vượt địa hình, phát hiện lính ngụy trang trong 4,5 ô.'),
  valkyrie: troop('Valkyrie', 'Tiêm Kích Hạng Nặng', 'ld', 10, 'plasma', 420, 5, 26,
    [1400,26,245,10,60,11.5,375,1.2], [100,100,100,100,100,100], 0,
    '6 tên lửa mỗi loạt, tốn 5 năng lượng. Bay 20 ô tốn 5 năng lượng. Dưới 5 tự về Sân Bay để nạp đầy 100 năng lượng và hồi máu. Ưu tiên mục tiêu chỉ định, tiêm kích rồi trực thăng.'),
  seraphim: troop('Seraphim', 'Chiến Cơ Hạng Nặng', 'ld', 11, 'burst', 1550, 15, 45,
    [5000,60,360,6.5,80,8.5,50,1.2], [100,100,100,100,100,100], 0,
    'Giảm 20% sát thương trực diện từ đạn thường. Trừng Phạt dừng 1,5 giây rồi bắn 6 đầu đạn cách nhau 0,15 giây trong vùng 3 ô. Mỗi quả nổ 1,2 ô, tổng 200% hỏa lực, hồi 80 giây.',
    { limit: 1, airDefense: { range: world(7.5), rate: .5, offset: .83, height: 1.82, forward: -.96 } }),
};

export function nameOf(k: Kind, f: Faction) {
  if (k === 'tower') return TOWERS[f].name;
  if (k === 'super') return f === 'kc' ? 'Tên Lửa Hạt Nhân' : 'Hệ Thống Không Gian';
  return SPECS[k].name;
}
export const isAA = (k: Kind) => k === 'porcupine' || k === 'artemis' || k === 'sam';
export const altitude = (k: Kind) => SPECS[k].group === 4 ? 4.6 : SPECS[k].air ? 3.25 : 0;

// Half-extents in world units, measured from the centre of the map.
export const X = 162;
export const Z = 80;
export const SITE_RADIUS = world(3);
export const SITE_INCOME = 250;
export const CAPTURE_TIME = 5;
export const SITE_SIGHT = world(6);
export const STRIKE_WARNING = 10;
export const LAUNCH_TIME = 5;
export const ascent = (remaining: number) => Math.min(65, Math.max(0,LAUNCH_TIME-remaining-.24)**2*16);
export const descent = (remaining: number) => Math.max(0,remaining)*29;
export const BUILD_LIMIT = 2;
export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
export const dist2 = (a: Point, b: Point) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2;
export const heading = (a: Point, b: Point) => Math.atan2(b.x - a.x, b.z - a.z);
export const shortTurn = (delta: number) => Math.atan2(Math.sin(delta), Math.cos(delta));
export const timer = (n: number) => Math.floor(n / 60).toString().padStart(2, '0') + ':' + Math.floor(n % 60).toString().padStart(2, '0');
