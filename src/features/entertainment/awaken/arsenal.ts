export type Side = 0 | 1;
export type Point = { x: number; z: number };
export type Gun = 'burst' | 'rocket' | 'cannon' | 'howitzer' | 'flak' | 'bomb';
export const BUILDINGS = ['hq', 'mine', 'barracks', 'factory', 'airfield', 'tower', 'yard'] as const;
export const TROOPS = ['rifle', 'rpg', 'scout', 'tank', 'guns', 'aa', 'heli', 'drone'] as const;
export type Base = typeof BUILDINGS[number];
export type Unit = typeof TROOPS[number];
export type Kind = Base | Unit;

export interface Profile {
  name: string;
  role: string;
  cost: number;
  seconds: number;
  hp: number;
  armor: number;
  radius: number;
  height: number;
  speed: number;
  sight: number;
  range: number;
  damage: number;
  cycle: number;
  gun?: Gun;
  splash?: number;
  air?: boolean;
  antiAir?: boolean;
  producer?: Base;
  limit?: number;
  size: number;
  income: number;
  production: number;
  zone: number;
  heal: number;
  repairRange: number;
}

const passive = { size: 0, income: 0, production: 0, zone: 0, heal: 0, repairRange: 0 };
function structure(name: string, role: string, cost: number, seconds: number, hp: number, armor: number,
  size: number, height: number, sight: number, limit: number, extra: Partial<Profile>): Profile {
  return { ...passive, name, role, cost, seconds, hp, armor, radius: size / 2, height, speed: 0, sight, limit,
    range: 0, damage: 0, cycle: 0, size, ...extra };
}

// Distances and footprints use the navigation grid. Store runtime speeds in
// cells/second and cooldown in seconds; convert to per-minute in the UI.
function troop(name: string, role: string, producer: Base, cost: number, seconds: number,
  hp: number, armor: number, radius: number, height: number, speed: number, sight: number,
  gun: Gun, range: number, damage: number, rpm: number, extra?: Partial<Profile>): Profile {
  return { ...passive, name, role, producer, cost, seconds, hp, armor, radius, height, speed, sight,
    gun, range, damage, cycle: 60 / rpm, ...extra };
}

export const SPECS: Record<Kind, Profile> = {
  hq: structure('Sở chỉ huy', 'Trung tâm căn cứ. Cấp II mở thêm 6 chỗ và tăng 15% hỏa lực toàn quân.', 0, 0, 2550, 33, 6, 5, 17, 1, { income: 6, zone: 17 }),
  mine: structure('Nhà máy lọc', 'Tự động cung cấp tiếp tế cho căn cứ.', 195, 12, 600, 14, 4, 3.1, 9, 3, { income: 4 }),
  barracks: structure('Doanh trại', 'Huấn luyện xung kích và lính chống tăng.', 135, 8, 685, 12, 3, 2.35, 10, 2, { production: 100 }),
  factory: structure('Xưởng xe', 'Chế tạo trinh sát, thiết giáp, pháo và xe phòng không.', 265, 15, 930, 24, 5, 3, 11, 2, { production: 100 }),
  airfield: structure('Sân bay', 'Triển khai trực thăng và UAV oanh tạc.', 340, 18, 820, 17, 5, 2.1, 14, 2, { production: 100 }),
  tower: structure('Tháp canh', 'Pháo đôi tự động đánh cả mục tiêu trên không và mặt đất.', 175, 10, 640, 29, 2, 3, 15, 4,
    { gun: 'flak', range: 11, damage: 23, cycle: 60 / 108, antiAir: true }),
  yard: structure('Xưởng Xây Dựng', 'Mở rộng vùng xây. Tự sửa các nhà đồng minh khác. Chỉ tính xưởng hồi mạnh nhất.', 230, 13, 780, 18, 4, 3.7, 13, 4,
    { zone: 19, repairRange: 13, heal: 7 }),
  rifle: troop('Xung kích', 'Chiếm trạm nhanh với chi phí thấp. Đạn nhẹ −45% khi bắn xe tăng và nhà.', 'barracks', 45, 4,
    110, 5, .42, 1.35, 3.6, 12, 'burst', 6.5, 9, 126, { antiAir: true }),
  rpg: troop('Chống tăng', 'Tên lửa gây thêm 70% sát thương lên xe mặt đất.', 'barracks', 85, 6,
    95, 3, .45, 1.35, 3.05, 13, 'rocket', 9, 44, 32, { splash: 1.5 }),
  scout: troop('Trinh sát', 'Tầm nhìn xa nhất. +55% lên lính, −45% lên xe tăng và nhà.', 'factory', 105, 6,
    185, 11, .68, 1.35, 6.1, 22, 'burst', 7.5, 11, 150),
  tank: troop('Thiết giáp', 'Giáp dày nhất binh đoàn. Đạn nổ công phá đội hình sát nhau.', 'factory', 185, 10,
    420, 42, .94, 1.6, 2.75, 14, 'cannon', 10, 70, 31, { splash: 2 }),
  guns: troop('Pháo tự hành', 'Pháo tầm xa. Đồng đội có thể soi mục tiêu ngoài tầm nhìn của pháo.', 'factory', 225, 13,
    195, 14, .89, 2, 2.15, 11, 'howitzer', 18, 116, 16, { splash: 3.6 }),
  aa: troop('Phòng không', 'Ưu tiên máy bay và gây thêm 145% sát thương lên chúng.', 'factory', 145, 8,
    250, 22, .8, 1.86, 3.75, 16, 'flak', 12, 15, 105, { antiAir: true }),
  heli: troop('Trực thăng', 'Bay vượt địa hình, phóng tên lửa vào cả máy bay và mặt đất.', 'airfield', 255, 13,
    275, 15, .93, 1.65, 5.55, 18, 'rocket', 10.5, 42, 51, { splash: 1.75, air: true, antiAir: true }),
  drone: troop('UAV oanh tạc', 'Bay vượt địa hình. Bom gây thêm 55% sát thương lên công trình.', 'airfield', 310, 16,
    235, 8, .93, 1.1, 6.8, 19, 'bomb', 5.75, 125, 18, { splash: 3.2, air: true }),
};

// Half-extents in cells, measured from the central bridge.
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
export const UPGRADE = 380;
export const BUILD_LIMIT = 2;
export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
export const dist2 = (a: Point, b: Point) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2;
export const heading = (a: Point, b: Point) => Math.atan2(b.x - a.x, b.z - a.z);
export const shortTurn = (delta: number) => Math.atan2(Math.sin(delta), Math.cos(delta));
export const altitude = (kind: Kind) => kind === 'heli' ? 3.25 : kind === 'drone' ? 4.35 : 0;
export const shore = (z: number) => 3.6 + .55 * Math.sin(z * .47) + .3 * Math.sin(z * 1.42);
export const hqX = (s: Side) => s === 0 ? -HOME : HOME;
export const timer = (n: number) => Math.floor(n / 60).toString().padStart(2, '0') + ':' + Math.floor(n % 60).toString().padStart(2, '0');
