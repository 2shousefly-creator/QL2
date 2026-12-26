import { hold, hunt, raze, storm, supply, survive, trek, type Goal, type Style } from './goals';
import type { Biome, LayoutName } from './fields';

// The single campaign both armies shared up to the third edition. Nothing
// new is started on it. A match saved back then is finished on the map it
// was started on.
export type Row = readonly [name: string, layout: LayoutName, goal: Goal, style: Style, biome?: Biome];
const biomes: readonly Biome[] = ['jungle','plains','desert','jungle','snow','plains','desert','jungle','snow','desert','plains'];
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

// Missions that took to the sea in the second edition.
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

export function oldRow(index: number, edition = 0): Row {
  const [name,layout,goal,style,biome] = !edition && former[index] || table[index];
  return [name,layout,goal,style,biome ?? biomes[Math.floor(index/5)]];
}
