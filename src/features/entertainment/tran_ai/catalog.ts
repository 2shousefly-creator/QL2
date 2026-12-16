import type { Effect, Enemy, Hero, HeroRole, Region, RegionId, Sigil, Skill, Stage } from './model';

function indexById<T extends { id: string }>(rows: T[]): Record<string, T> {
  return Object.fromEntries(rows.map(row => [row.id, row]));
}

export const REGIONS: Region[] = [
  {
    id: 'gate', chapter: 1, name: 'Cổng Đá', color: '#8ed4ff',
    intro: 'Từ khi cánh cổng khép lại, chẳng ai còn nghe tiếng tù và trên đèo. Đêm nay, ngọn lửa đầu tiên đã cháy trên mặt thành.',
  },
  {
    id: 'forest', chapter: 2, name: 'Rừng Sương', color: '#83e2ac',
    intro: 'Làn sương xanh cuốn qua lũy tre. Muốn cứu những xóm làng dưới chân núi, đoàn quân phải đi ngược dòng suối độc.',
  },
  {
    id: 'harbor', chapter: 3, name: 'Bến Chìm', color: '#68dedc',
    intro: 'Mặt nước lặng đến lạ. Dưới đáy sông, những sợi xích chờ kéo tuột cả đoàn xuống cùng bến cũ.',
  },
  {
    id: 'ash', chapter: 4, name: 'Thành Tro', color: '#ffad73',
    intro: 'Qua khúc sông cuối cùng là tòa thành đỏ rực. Vua Tro đã thức giấc, và lửa từ lò rèn của hắn đang thiêu rụi cả bầu trời.',
  },
];

export const STARTERS: string[] = ['h01', 'h05', 'h09', 'h10', 'h13', 'h14'];

function skill(name: string, effect: Effect, text: string, cooldown?: number): Skill {
  return cooldown === undefined ? { name, effect, text } : { name, effect, text, cooldown };
}

function hero(
  id: string, name: string, role: HeroRole, color: string,
  hp: number, attack: number, armor: number, interval: number,
  ultimate: Skill, auto: Skill, passive: Skill,
): Hero {
  return { id, name, role, color, hp, attack, armor, interval, ultimate, auto, passive };
}

export const HEROES = indexById<Hero>([
  hero('h01', 'Lính Khiên', 'tank', '#7ccdf8', 1200, 35, 45, 1.55,
    skill('Đứng Sau Ta', 'guard', 'Che chắn cả đội bằng lá chắn có độ bền bằng 625% công của Lính Khiên.'),
    skill('Bọc Hậu', 'protect', 'Tạo lá chắn bằng 240% công cho đồng minh thấp máu nhất ở hàng sau. Người được bảo vệ chịu ít hơn 25% sát thương trong 3 giây.', 8),
    skill('Mảnh Khiên Cuối', 'protect', 'Khi lá chắn của một thành viên vỡ, cả đội được giảm 35% sát thương phải chịu trong 1,8 giây.')),
  hero('h02', 'Người Gác Cổng', 'tank', '#f4be65', 1120, 42, 41, 1.45,
    skill('Cấm Qua', 'interrupt', 'Húc mục tiêu, gây sát thương bằng 350% công và ngắt đòn đang vận sức nếu có thể. Kẻ địch không phải trùm còn bị choáng 1,75 giây.'),
    skill('Chặn Đường', 'guard', 'Đánh kẻ địch đứng đầu đội hình, gây sát thương bằng 145% công và làm choáng 1,15 giây. Thu hút các đòn đánh của địch trong 2,5 giây.', 7),
    skill('Đúng Lúc', 'haste', 'Hồi 25 năng lượng mỗi khi ngắt chiêu thành công.')),
  hero('h03', 'Người Chắn Bão', 'tank', '#65e1d8', 1110, 40, 39, 1.4,
    skill('Giữ Chặt!', 'resist', 'Giải choáng cho cả đội, đồng thời giúp mọi người kháng kéo, đẩy và choáng trong 5 giây.'),
    skill('Mắt Bão', 'protect', 'Tạo lá chắn bằng 280% công cho đồng minh thấp máu nhất.', 7.5),
    skill('Gió Đổi Chiều', 'guard', 'Đồng minh vừa kháng khống chế nhận lá chắn bằng 9% máu tối đa của họ.')),
  hero('h04', 'Kỵ Sĩ Than', 'tank', '#e39977', 1230, 39, 38, 1.55,
    skill('Gánh Hộ', 'share', 'Trong 7 giây, nhận thay 35% sát thương cho đồng đội và giảm 35% sát thương bản thân phải chịu.'),
    skill('Giáp Than Hồng', 'guard', 'Tự tạo lá chắn bằng 410% công khi còn từ 65% máu trở xuống.', 8),
    skill('Vai Sắt', 'haste', 'Mỗi lần gánh đòn thay đồng đội, giảm 0,7 giây hồi chiêu Giáp Than Hồng.')),
  hero('h05', 'Người Bẻ Giáp', 'fighter', '#ffac60', 1010, 54, 31, 1.45,
    skill('Đập Nứt', 'break', 'Phá toàn bộ giáp mục tiêu trong 7 giây, rồi giáng một đòn gây sát thương bằng 365% công.'),
    skill('Bồi Một Nhát', 'slash', 'Đánh bồi vào kẻ địch bị nứt hoặc phá giáp, gây sát thương bằng 240% công.', 6),
    skill('Tìm Kẽ Hở', 'break', 'Đòn đánh thường đầu tiên lên mỗi kẻ địch làm giảm một nửa giáp của chúng trong 6 giây.')),
  hero('h06', 'Đao Săn Thú', 'fighter', '#f78563', 970, 60, 27, 1.5,
    skill('Bổ Đôi', 'slash', 'Gây sát thương bằng 465% công. Nếu mục tiêu đang bị nứt hoặc phá giáp, sát thương tăng lên 770% công.'),
    skill('Quét Ngang', 'slash', 'Chém mục tiêu và một kẻ địch đứng cạnh, lần lượt gây sát thương bằng 165% và 130% công.', 6.5),
    skill('Chiến Lợi Phẩm', 'haste', 'Hạ gục kẻ địch tinh anh lập tức làm mới Quét Ngang.')),
  hero('h07', 'Kẻ Đi Săn', 'marksman', '#cedb83', 785, 64, 18, 1.35,
    skill('Theo Dấu', 'mark', 'Đánh dấu kẻ địch đứng sau cùng trong 9 giây, khiến chúng chịu thêm 10% sát thương. Phát bắn gây sát thương bằng 360% công.'),
    skill('Truy Đuổi', 'snipe', 'Bắn kẻ địch mang dấu ấn, gây sát thương bằng 225% công.', 6),
    skill('Không Lối Thoát', 'mark', 'Kẻ địch bị đánh dấu không thể ẩn thân để thoát khỏi tầm ngắm.')),
  hero('h08', 'Người Kéo Neo', 'fighter', '#50d6c4', 1020, 55, 33, 1.6,
    skill('Câu Lên!', 'pull', 'Kéo một kẻ địch thường lên hàng trước và gây sát thương bằng 380% công. Nếu không thể kéo, vẫn gây sát thương lên mục tiêu.'),
    skill('Neo Rơi', 'slash', 'Nện xuống hai kẻ địch đứng đầu đội hình, gây sát thương bằng 155% công lên mỗi kẻ.', 7),
    skill('Vấp Xích', 'pull', 'Trong 3 giây sau khi kéo trúng, đòn đầu tiên của đồng đội lên nạn nhân khiến chúng choáng 1,5 giây.')),
  hero('h09', 'Cung Thủ', 'marksman', '#80de9c', 745, 65, 15, 1.35,
    skill('Mưa Tên', 'volley', 'Trút mưa tên lên cả đội hình địch, gây sát thương bằng 280% công. Sát thương lên trùm và tay sai được triệu hồi lần lượt là 360% và 420% công.'),
    skill('Xuyên Hàng', 'volley', 'Bắn mục tiêu và kẻ địch sau cùng, lần lượt gây sát thương bằng 155% và 125% công.', 7),
    skill('Thừa Thắng', 'volley', 'Hạ một kẻ địch không phải trùm giúp đòn đánh thường kế tiếp xuyên thêm một mục tiêu.')),
  hero('h10', 'Cô Gọi Sét', 'mage', '#b7a2ff', 700, 71, 12, 1.55,
    skill('Sét Nối Đuôi', 'chain', 'Gọi sét đánh tối đa 4 kẻ địch, gây sát thương bằng 310% công, mỗi lần nảy bớt đi 40% công. Nếu chỉ có một mục tiêu, gây 410% công.'),
    skill('Dẫn Điện', 'mark', 'Phóng điện vào kẻ địch sau cùng, gây sát thương bằng 150% công và để lại dấu Dẫn Điện trong 8 giây.', 6),
    skill('Tâm Giông', 'chain', 'Sét Nối Đuôi ưu tiên nảy sang kẻ địch mang dấu Dẫn Điện và gây thêm 25% sát thương lên chúng.')),
  hero('h11', 'Xạ Thủ Sương', 'marksman', '#b4eafa', 735, 72, 16, 1.6,
    skill('Một Phát Chốt Hạ', 'snipe', 'Gây sát thương bằng 465% công. Ưu tiên kẻ địch bị lộ, bị đánh dấu hoặc bị phá giáp và gây sát thương bằng 680% công lên chúng.'),
    skill('Ngắm Kỹ', 'snipe', 'Bắn tỉa kẻ địch thấp máu nhất, gây sát thương bằng 175% công.', 7),
    skill('Vào Tầm', 'snipe', 'Khi bắn liên tiếp vào cùng một mục tiêu, mỗi đòn đánh thường thứ tư gây sát thương bằng 210% công.')),
  hero('h12', 'Người Ném Lửa', 'mage', '#ff8857', 720, 69, 13, 1.55,
    skill('Thảm Lửa', 'burn', 'Phủ lửa lên hàng đông địch nhất, gây sát thương bằng 150% công và thiêu đốt thêm 57% công mỗi giây trong 6 giây.'),
    skill('Mồi Lửa', 'burn', 'Đốt hàng đông địch nhất, gây sát thương bằng 44% công mỗi giây trong 4 giây.', 7.5),
    skill('Cháy Lan', 'burn', 'Kẻ địch đang cháy bị hạ sẽ bén lửa sang kẻ bên cạnh, gây sát thương bằng 36% công mỗi giây trong 3 giây.')),
  hero('h13', 'Thầy Thuốc', 'support', '#6ce5ac', 775, 38, 17, 1.45,
    skill('Giải Độc', 'cleanse', 'Gỡ độc, choáng và hiệu ứng giảm hồi máu cho cả đội. Mỗi người được hồi máu bằng 325% công của Thầy Thuốc.'),
    skill('Bắt Mạch', 'heal', 'Hồi máu bằng 360% công cho đồng minh thấp máu nhất nếu họ còn từ 94% máu trở xuống.', 6),
    skill('Dư Âm Dược Thảo', 'heal', 'Đồng minh được thanh tẩy hồi thêm máu bằng 42% công của Thầy Thuốc mỗi giây trong 4 giây.')),
  hero('h14', 'Người Giữ Lửa', 'support', '#ffbf78', 810, 36, 18, 1.4,
    skill('Bếp Lửa', 'heal', 'Nhóm lửa giữa đội hình, hồi máu cho cả đội bằng 83% công mỗi giây trong 5 giây.'),
    skill('Tiếp Sức', 'heal', 'Hồi máu bằng 265% công và tiếp thêm 6 năng lượng cho đồng minh thấp máu nhất.', 6.5),
    skill('Tàn Lửa', 'guard', 'Chuyển 50% lượng máu Người Giữ Lửa hồi vượt mức thành lá chắn. Không cộng dồn với Mạch Nước Ngầm.')),
  hero('h15', 'Người Đánh Trống', 'support', '#fcd16b', 865, 42, 21, 1.5,
    skill('Dồn Nhịp', 'haste', 'Trong 7 giây, đòn đánh thường của cả đội cho thêm 75% năng lượng.'),
    skill('Lấy Đà', 'haste', 'Tăng 25% tốc đánh cho đồng minh có công cao nhất trong 5 giây.', 7.5),
    skill('Hòa Nhịp', 'haste', 'Khi hai tướng khác nhau liên tiếp tung chiêu chủ lực, giảm 1,5 giây hồi chiêu Lấy Đà.')),
  hero('h16', 'Người Gọi Hồn', 'support', '#e3b2f7', 790, 39, 18, 1.5,
    skill('Chưa Đến Lượt', 'rescue', 'Đặt dấu ấn lên đồng minh thấp máu nhất. Đòn chí tử kế tiếp không hạ gục họ mà hồi lại 40% máu tối đa. Chỉ dùng một lần mỗi trận.'),
    skill('Nối Hồn', 'heal', 'Hồi máu bằng 390% công cho đồng minh đang mang dấu ấn Chưa Đến Lượt.', 7),
    skill('Vượt Cửa Tử', 'guard', 'Khi Chưa Đến Lượt cứu được một mạng, mỗi đồng minh còn sống nhận lá chắn bằng 12% máu tối đa của họ.')),
]);

function sigil(
  id: string, name: string, trigger: Sigil['trigger'], price: number, color: string, text: string,
): Sigil {
  return { id, name, trigger, price, color, text };
}

export const SIGILS = indexById<Sigil>([
  sigil('s01', 'Lệnh Phản Công', 'interrupt', 160, '#ffae6c',
    'Khi bạn ngắt chiêu thành công, mỗi thành viên trong đội đánh bồi một đòn bằng 60% công của mình.'),
  sigil('s02', 'Mảnh Khiên Sắc', 'shieldBreak', 150, '#8dcaff',
    'Khi lá chắn của bạn vỡ, kẻ ra đòn chịu sát thương bằng 90% công của bạn. Hồi chiêu: 3 giây.'),
  sigil('s03', 'Thuốc Giải', 'cleanse', 140, '#8beab3',
    'Mỗi đồng minh được bạn giải độc hồi thêm 6% máu tối đa của họ.'),
  sigil('s04', 'Giáp Tiên Phong', 'battleStart', 130, '#aecbff',
    'Bắt đầu trận với lá chắn bằng 20% máu tối đa.'),
  sigil('s05', 'Lời Cầu An', 'skill', 220, '#8dedc6',
    'Mỗi khi bạn tung chiêu chủ lực, đồng minh thấp máu nhất hồi 8% máu tối đa của họ.'),
  sigil('s06', 'Men Chiến Thắng', 'kill', 150, '#f9ca70',
    'Hồi 12 năng lượng mỗi khi bạn hạ gục một kẻ địch.'),
  sigil('s07', 'Bước Đường Cùng', 'lowHealth', 180, '#f79299',
    'Khi máu xuống dưới 30%, nhận lá chắn bằng 25% máu tối đa. Chỉ kích hoạt một lần mỗi trận.'),
  sigil('s08', 'Đón Sóng', 'waveStart', 170, '#82e4fb',
    'Hồi 15 năng lượng khi mỗi đợt địch xuất hiện, kể cả đợt đầu tiên.'),
  sigil('s09', 'Nhịp Thứ Tư', 'attack', 220, '#e9b779',
    'Mỗi đòn đánh thường thứ tư đánh bồi một lần, gây sát thương bằng 70% công.'),
  sigil('s10', 'Mạch Nước Ngầm', 'receiveHeal', 200, '#8edfea',
    'Chuyển 50% lượng máu hồi vượt mức bạn nhận được thành lá chắn. Không cộng dồn với Tàn Lửa.'),
  sigil('s11', 'Mắt Ưng', 'enemyMark', 190, '#c8adff',
    'Sát thương bạn gây lên kẻ địch bị đánh dấu tăng 25% thay vì 10%.'),
  sigil('s12', 'Sống Lại', 'rescue', 250, '#fbabe2',
    'Khi bạn cứu một đồng minh khỏi đòn chí tử, cả đội được tăng 25% tốc đánh trong 5 giây.'),
]);

function enemy(
  id: string, name: string, color: string, behavior: Enemy['behavior'],
  hp: number, attack: number, armor: number, interval: number,
  variant?: RegionId | 'elite',
): Enemy {
  return {
    id, name, color, behavior, hp, attack, armor, interval,
    ...(variant === 'elite' ? { elite: true } : variant ? { boss: variant } : {}),
  };
}

// Level scaling belongs to the simulator. The third regular enemy in the last
// three regions doubles as a special objective when summoned by its boss.
export const ENEMIES = indexById<Enemy>([
  enemy('gate-1', 'Lính Tiền Đồn', '#83a9cd', 'front', 1170, 45, 24, 2.2),
  enemy('gate-2', 'Nỏ Thủ', '#ecbe74', 'back', 1040, 46, 10, 2.55),
  enemy('gate-3', 'Trống Lệnh', '#ef8369', 'all', 1130, 32, 13, 3.3),
  enemy('gate-elite', 'Đội Trưởng', '#e5b979', 'front', 2880, 75, 35, 2.35, 'elite'),
  enemy('gate-boss', 'Búa Đá', '#ffc673', 'boss', 15000, 70, 27, 2.4, 'gate'),

  enemy('forest-1', 'Mộc Yêu', '#00be8d', 'front', 1270, 46, 22, 2.2),
  enemy('forest-2', 'Bướm Đêm', '#c49bea', 'heal', 1040, 39, 9, 3.1),
  enemy('forest-3', 'Hoa Độc', '#ec8dd9', 'poison', 1030, 32, 12, 3.1),
  enemy('forest-elite', 'Cổ Thụ', '#acde74', 'front', 3010, 80, 33, 2.3, 'elite'),
  enemy('forest-boss', 'Bà Chúa Rễ', '#a9ef8f', 'boss', 14700, 68, 22, 2.5, 'forest'),

  enemy('harbor-1', 'Lính Vớt Xác', '#6abfcf', 'front', 1210, 49, 23, 2.15),
  enemy('harbor-2', 'Bóng Ma Biển', '#98e8f9', 'back', 1050, 48, 13, 2.55),
  enemy('harbor-3', 'Xích Ma', '#6f9ece', 'all', 970, 35, 20, 3.2),
  enemy('harbor-elite', 'Cai Bến', '#fdc780', 'back', 2720, 70, 24, 2.6, 'elite'),
  enemy('harbor-boss', 'Kẻ Kéo Neo', '#57e8de', 'boss', 15400, 74, 22, 2.5, 'harbor'),

  enemy('ash-1', 'Vệ Binh Tro', '#db9269', 'front', 1300, 50, 27, 2.1),
  enemy('ash-2', 'Hỏa Linh', '#ffa45d', 'back', 1100, 50, 13, 2.5),
  enemy('ash-3', 'Trụ Lửa', '#ef6f42', 'all', 1080, 37, 17, 3.25),
  enemy('ash-elite', 'Tướng Lò Rèn', '#efac8a', 'front', 3180, 83, 33, 2.4, 'elite'),
  enemy('ash-boss', 'Vua Tro', '#ff964d', 'boss', 15600, 74, 24, 2.4, 'ash'),
]);

type Foe = 1 | 2 | 3 | 'elite' | 'boss';
type Encounter = [title: string, intro: string, waves: Foe[][], unlock?: string];
type Chapter = [Encounter, Encounter, Encounter, Encounter, Encounter, Encounter, Encounter];

const encounters: Record<RegionId, Chapter> = {
  gate: [
    ['Đường Lên Đèo', 'Đặt Lính Khiên ở hàng trước. Khi chân dung sáng lên, chạm để tung chiêu. Giữ vững đường đèo để đón Người Gác Cổng.',
      [[1], [1, 2], [1, 1, 2]], 'h02'],
    ['Ổ Phục Kích', 'Nỏ Thủ rình bắn vào hàng sau. Bảo vệ người hồi máu hoặc dùng Mưa Tên dọn chúng trước.',
      [[1, 2], [1, 2, 2], [1, 1, 3]]],
    ['Chân Thành', 'Trống Lệnh gieo sát thương lên cả đội. Dồn chiêu khi chúng còn đứng sát nhau.',
      [[1, 1, 3], [1, 2, 3], [1, 1, 2]]],
    ['Đài Hiệu Lệnh', 'Phá đài canh để Búa Đá mất một đợt viện binh. Có thể quay lại sau.',
      [[1, 3], [1, 2, 3], [1, 3, 3]]],
    ['Trận Địa Cuối', 'Đội Trưởng mặc giáp dày. Hãy chờ Đập Nứt trúng đích rồi tung những đòn mạnh nhất.',
      [[1, 1, 2], [1, 3], ['elite', 2, 1]]],
    ['Búa Đá', 'Dùng Cấm Qua để ngắt cú bổ. Hoặc che cả đội bằng Đứng Sau Ta, rồi phản công khi búa mắc dưới đất.',
      [['boss']], 'h06'],
    ['Đòn Nghi Binh', 'Đừng phung phí Cấm Qua vào cú bổ giả. Nhìn dấu báo chiêu rồi mới quyết định chặn hay phản công.',
      [['boss']], 'h15'],
  ],
  forest: [
    ['Dưới Tán Rừng', 'Bướm Đêm hồi máu cho đồng bọn. Dùng đòn lan để hạ chúng ngay phía sau đám Mộc Yêu.',
      [[1, 2], [1, 1, 2], [1, 3, 2]], 'h07'],
    ['Vệt Phấn Xanh', 'Kẻ Đi Săn có thể đánh dấu kẻ địch ở hàng sau. Đừng để Bướm Đêm kéo dài trận đấu.',
      [[1, 1, 2], [3, 2], [1, 3, 2]]],
    ['Gốc Cây Rỗng', 'Hoa Độc chen giữa rễ cây. Đợi chất độc lan ra rồi dùng Giải Độc cho cả đội.',
      [[1, 3, 3], [1, 3, 2], [1, 1, 3]]],
    ['Đầu Nguồn', 'Khơi thông dòng suối để cắt bớt một đợt độc của Bà Chúa Rễ.',
      [[3, 3], [1, 3, 2], [1, 3, 3]]],
    ['Mạch Rễ Già', 'Cổ Thụ che chở cho cả bầy. Giải quyết Bướm Đêm trước khi dồn sát thương vào lớp vỏ dày.',
      [[1, 3], [1, 1, 2], ['elite', 2, 3]]],
    ['Bà Chúa Rễ', 'Dọn Hoa Độc trước khi hoa nở hoặc giữ Giải Độc để cứu đội sau đợt phấn độc.',
      [['boss']], 'h12'],
    ['Hai Mùa Hoa Nở', 'Hai đợt hoa nở lệch nhau. Chia chiêu quét địch và thanh tẩy cho từng đợt.',
      [['boss']], 'h16'],
  ],
  harbor: [
    ['Trên Cầu Ván', 'Bóng Ma Biển bỏ qua hàng trước. Xếp tướng có thể che chắn cho đồng đội yếu máu vào đội.',
      [[1, 2, 2], [1, 1, 2], [1, 3]], 'h03'],
    ['Thuyền Không Người', 'Xích Ma quật vào cả đội. Chọn thời điểm hồi phục để cả bốn cùng trụ đến đợt sau.',
      [[1, 3], [1, 2, 3], [1, 1, 3]]],
    ['Đèn Trôi Sông', 'Bóng Ma Biển xuất hiện thành từng tốp. Dùng dấu ấn và đòn bắn xuyên để giữ chúng trong tầm ngắm.',
      [[1, 1, 2], [1, 2, 2], [1, 2, 3]]],
    ['Kho Xích', 'Phá kho xích để trì hoãn cú kéo đầu tiên của Kẻ Kéo Neo.',
      [[3, 1], [1, 3, 3], [1, 2, 3]]],
    ['Bến Không Đò', 'Cai Bến săn lùng hàng sau. Đừng đợi đồng đội gục ngã mới dựng lá chắn.',
      [[1, 2, 3], [1, 1], ['elite', 1, 2]]],
    ['Kẻ Kéo Neo', 'Đánh đứt dây neo hoặc dùng Giữ Chặt! ngay trước khi sợi xích siết lại.',
      [['boss']], 'h08'],
    ['Đổi Hướng Dòng Chảy', 'Kẻ Kéo Neo đổi mục tiêu. Đọc dấu trên đội hình trước khi dùng chiêu giữ chân.',
      [['boss']]],
  ],
  ash: [
    ['Bậc Thềm Nóng', 'Vệ Binh Tro chặn lối đi. Dùng đòn phá giáp để mở đường đến Hỏa Linh phía sau.',
      [[1, 1, 2], [1, 2, 2], [1, 3]], 'h04'],
    ['Lửa Trong Lòng Đất', 'Trụ Lửa phủ lửa lên cả đội. Dọn đợt quái đầu thật nhanh để dành năng lượng cho đợt sau.',
      [[1, 3], [1, 1, 3], [1, 2, 3]]],
    ['Giữa Hai Làn Lửa', 'Dùng Câu Lên! để lôi một kẻ địch thường ra khỏi đội hình. Chọn đúng lúc để cả đội cùng đánh.',
      [[1, 2, 3], [1, 2, 2], [1, 1, 3]]],
    ['Lò Phụ', 'Dập ngọn lửa trong lò phụ để Vua Tro mất một đợt tăng nhiệt.',
      [[1, 1, 3], [2, 3], [1, 3, 3]]],
    ['Đường Vào Chính Điện', 'Tướng Lò Rèn không lùi nửa bước. Che chắn cho tuyến đầu và dọn tay sai trước.',
      [[1, 1, 2], [1, 3], ['elite', 2, 3]]],
    ['Vua Tro', 'Hạ Trụ Lửa để phá khiên hoặc giữ các chiêu mạnh nhất đến khi Vua Tro lộ sơ hở.',
      [['boss']], 'h11'],
    ['Tàn Tro Trỗi Dậy', 'Vùng nóng đổi chỗ và nhịp đòn đã khác. Theo dõi hàng bị nhắm đến trước khi tung chiêu bảo hộ.',
      [['boss']]],
  ],
};

const kinds: Stage['kind'][] = ['normal', 'normal', 'normal', 'side', 'elite', 'boss', 'rematch'];
const rewards: Record<Stage['kind'], [gold: number, books: number]> = {
  normal: [100, 2], side: [100, 2], elite: [160, 3], boss: [240, 5], rematch: [300, 8],
};

// Optional routes never gate a main encounter. Each rematch is independently
// accessible at the end of the campaign. First clears award 96 books in all.
export const STAGES = indexById<Stage>(REGIONS.flatMap(({ id: region }, chapterIndex) => {
  const previous = REGIONS[chapterIndex - 1];
  const gates: string[][] = [
    previous ? [previous.id + '-6'] : [],
    [region + '-1'], [region + '-2'], [region + '-2'], [region + '-3'], [region + '-5'], ['ash-6'],
  ];
  return encounters[region].map(([title, intro, waves, unlock], index): Stage => {
    const kind = kinds[index];
    const [gold, books] = rewards[kind];
    const order = index + 1;
    const isRematch = kind === 'rematch';
    return {
      id: region + '-' + (isRematch ? 'rematch' : order),
      region, title, intro, order, kind, requires: gates[index],
      waves: waves.map(wave => wave.map(foe => region + '-' + foe)),
      level: isRematch ? 21 + chapterIndex : 5 * chapterIndex + [1, 2, 3, 3, 4, 5][index],
      gold, books,
      ...(unlock ? { unlock } : {}),
      ...(kind === 'boss' || isRematch ? { sideId: region + '-4' } : {}),
    };
  });
}));
