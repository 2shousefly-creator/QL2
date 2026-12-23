export type Side = 0 | 1;
export type Point = { x: number; z: number };
export type Gun = 'burst' | 'rocket' | 'cannon' | 'howitzer' | 'flak' | 'bomb';
export const BUILDINGS = ['hq', 'mine', 'barracks', 'factory', 'airfield', 'tower'] as const;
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
}

function structure(name: string, role: string, cost: number, seconds: number, hp: number,
  radius: number, height: number, limit: number): Profile {
  return { name, role, cost, seconds, hp, radius, height, speed: 0, sight: 12, limit, range: 0, damage: 0, cycle: 0 };
}

function troop(name: string, role: string, producer: Base, cost: number, seconds: number,
  hp: number, radius: number, height: number, speed: number, sight: number,
  gun: Gun, range: number, damage: number, cycle: number, extra?: Partial<Profile>): Profile {
  return { name, role, producer, cost, seconds, hp, radius, height, speed, sight, gun, range, damage, cycle, ...extra };
}

export const SPECS: Record<Kind, Profile> = {
  hq: structure('Sở chỉ huy', 'Cung cấp 6 tiếp tế/giây. Bảo vệ bằng mọi giá.', 0, 0, 2600, 3.1, 4.1, 1),
  mine: structure('Nhà máy lọc', 'Tăng thu nhập thêm 4 tiếp tế/giây.', 195, 12, 620, 2, 3.1, 3),
  barracks: structure('Doanh trại', 'Huấn luyện bộ binh và lính chống tăng.', 135, 8, 720, 2, 2.1, 2),
  factory: structure('Xưởng xe', 'Chế tạo bốn loại xe chiến đấu.', 265, 15, 950, 2.5, 2.7, 2),
  airfield: structure('Sân bay', 'Triển khai trực thăng và máy bay không người lái.', 340, 18, 830, 2.5, 1.8, 2),
  tower: { ...structure('Tháp canh', 'Hỏa lực tự động trên không và mặt đất.', 175, 10, 690, 1.4, 3, 4),
    gun: 'flak', range: 10, sight: 14, damage: 19, cycle: .52, antiAir: true },
  rifle: troop('Xung kích', 'Rẻ, cơ động, bắn được máy bay.', 'barracks', 45, 4, 100, .42, 1.35, 3.5, 11,
    'burst', 6.3, 8, .48, { antiAir: true }),
  rpg: troop('Chống tăng', 'Tên lửa xuyên giáp, mạnh khi đánh xe.', 'barracks', 85, 6, 92, .45, 1.35, 3, 12,
    'rocket', 8.7, 38, 1.95, { splash: 1.45 }),
  scout: troop('Trinh sát', 'Tầm nhìn xa, săn bộ binh và chiếm trạm.', 'factory', 105, 6, 190, .68, 1.15, 5.8, 19,
    'burst', 7.4, 10, .4),
  tank: troop('Thiết giáp', 'Giáp dày, đạn nổ phá tuyến phòng thủ.', 'factory', 185, 10, 445, .94, 1.6, 2.65, 13,
    'cannon', 9, 58, 1.95, { splash: 1.85 }),
  guns: troop('Pháo tự hành', 'Đạn cầu vồng, cần đồng đội mở tầm nhìn.', 'factory', 225, 13, 205, .89, 1.9, 2.15, 11,
    'howitzer', 16.5, 98, 3.8, { splash: 3.6 }),
  aa: troop('Phòng không', 'Pháo đôi, sát thương lớn lên máy bay.', 'factory', 145, 8, 245, .8, 1.65, 3.65, 14,
    'flak', 10, 13, .57, { antiAir: true }),
  heli: troop('Trực thăng', 'Cơ động vượt sông, công kích đa mục tiêu.', 'airfield', 255, 13, 260, .93, 1.65, 5.5, 16,
    'rocket', 9.8, 35, 1.2, { splash: 1.75, air: true, antiAir: true }),
  drone: troop('UAV oanh tạc', 'Thả bom diện rộng, chuyên phá công trình.', 'airfield', 310, 16, 225, .93, 1, 6.6, 16,
    'bomb', 5.5, 105, 3.4, { splash: 3.2, air: true }),
};

export const HOME = 36;
export const X = 48;
export const Z = 30;
export const BRIDGES = [-17, 0, 17];
export const RELAYS = [{ x: -8, z: -17 }, { x: 8, z: 17 }];
export const RIDGES = [-1, 1].flatMap(s => [-1, 1].flatMap(t => [
  { x: 15 * s, z: 8.5 * t, radius: 3.8 },
  { x: 6 * s, z: 26 * t, radius: 2.6 },
  { x: 30 * s, z: 24 * t, radius: 3.3 },
]));
export const FORT = 16;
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
