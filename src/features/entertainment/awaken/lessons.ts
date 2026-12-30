import type { Unit } from './arsenal';
import type { MissionPlan } from './campaign';

// Some missions are about one unit: the player's army has it from the start,
// the enemy brings what it is best against, and the briefing says how to use
// it. `prey` are slots of the enemy's roster.
type Lesson = { prey: readonly number[]; word: string };
export const LESSONS: Record<Unit, Lesson> = {
  rifleman: { prey:[0,3,0,1], word:'Nằm sẵn trong rừng. Nổ súng từ chỗ ẩn mạnh thêm 35%.' },
  b41: { prey:[4,3,5,4], word:'Bắn xe tăng từ bìa rừng, xuyên 80% giáp. Tránh đông lính.' },
  sapper: { prey:[1,4,7,0], word:'Bơi sông, luồn rừng rồi đặt bộc phá hạ công trình và xe tăng.' },
  xtc02: { prey:[0,1,0,2], word:'Bơi qua sông đánh vào sườn, vừa chạy vừa quét lính.' },
  xcb01: { prey:[3,4,1,0], word:'Pháo dọn lính và xe nhẹ, tên lửa B72 dành cho xe tăng.' },
  t90: { prey:[4,5,4,3], word:'Lao vào dứt khoát: 5 giây đầu trận bắn mạnh thêm 25%.' },
  shilka: { prey:[9,10,9,3], word:'Đi kèm đoàn quân, vừa chạy vừa bắn. Chỉ bắn được máy bay.' },
  pth152: { prey:[1,0,7,4], word:'Nã pháo từ 16 ô, đứng sau lưng xe tăng. Đừng để địch áp sát.' },
  jammer: { prey:[5,4,8,7], word:'Đi sau xe tăng, chờ vòng sét làm địch choáng rồi cả đội ập vào.' },
  scud: { prey:[5,8,4,7], word:'Giấu xe ở sân nhà, trinh sát rồi chạm Phóng, với tới 40 ô. Đánh thẳng vào công trình và ổ xe tăng.' },
  mi171: { prey:[4,3,7,1], word:'Chở 3 lính bay qua núi, dội rocket rồi rút.' },
  su30: { prey:[9,10,9,4], word:'Giành bầu trời trước, rồi mới quay sang đánh mặt đất.' },
  vuc2: { prey:[7,5,4,1], word:'Đứng xa 14,5 ô, thả UAV cảm tử vào pháo và công trình.' },
  cb90: { prey:[12,13,12,12], word:'Rải thủy lôi khóa luồng tàu, rồi nhử địch chạy vào.' },
  gepard: { prey:[13,12,9,12], word:'Kh-35 diệt tàu lớn từ xa, Palma tự lo máy bay.' },
  kilo: { prey:[13,14,13,12], word:'Lặn chờ tàu lớn tới gần rồi phóng ngư lôi. Tránh sonar.' },

  marine: { prey:[0,1,0,3], word:'Đi thành nhóm từ 3 lính, mỗi lính giảm 15% sát thương.' },
  javelin: { prey:[5,4,3,4], word:'Tên lửa đánh nóc, xuyên 90% giáp. Đứng xa, sau lưng bộ binh.' },
  seal: { prey:[1,4,7,0], word:'Chỉ điểm cho cả đội bắn mạnh thêm 15%, gài C4 phá công trình.' },
  jltv: { prey:[0,2,1,0], word:'Đi đầu đoàn để soi lính nấp trong rừng và mìn.' },
  bradley: { prey:[1,0,3,1], word:'Tự bắn rơi tên lửa vác vai, pháo liên thanh dọn sạch lính.' },
  abrams: { prey:[4,5,3,4], word:'Luôn quay mũi xe về phía địch: mặt trước chặn 30% sát thương.' },
  laser: { prey:[9,11,10,9], word:'Tia laser trúng ngay, đốt cả UAV cảm tử. Chỉ bắn máy bay.' },
  himars: { prey:[7,5,8,4], word:'Bắn từ 15 ô, 6 tên lửa phủ kín 2,5 ô. Tránh để địch áp sát.' },
  c4isr: { prey:[5,8,4,7], word:'Giữ ở giữa đội hình: quân trong 3,5 ô đỡ đau hơn và bắn mạnh hơn.' },
  eagle: { prey:[5,8,4,7], word:'Giấu xe ở sân nhà, trinh sát rồi chạm Phóng, với tới 38 ô. Hai quả rơi cùng một chỗ, hợp kết liễu mục tiêu cứng.' },
  apache: { prey:[4,5,3,4], word:'Săn xe tăng bằng Hellfire. Tránh xe phòng không.' },
  f35: { prey:[10,9,9,6], word:'Bắn trước từ xa rồi về nạp đạn. Radar địch khó khóa được.' },
  ac130: { prey:[0,3,4,1], word:'Tự bay vòng dội pháo xuống đất. Dọn phòng không trước.' },
  lcs: { prey:[14,12,12,13], word:'Sonar soi tàu ngầm, tự quét thủy lôi mở đường.' },
  burke: { prey:[12,13,9,12], word:'Chắn tên lửa cho cả hạm đội, vừa nã bờ vừa bắn máy bay.' },
  zumwalt: { prey:[13,13,12,14], word:'Bắn dọc hàng tàu địch từ 15,5 ô, viên đạn xuyên cả hàng.' },
};

const JETS = 10;
// The enemy's list of slots with two out of three replaced by the prey of the
// lesson. Fighters only come from an airfield.
export function tailor(slots: readonly number[], {star}: Pick<MissionPlan,'star'>, jets = true): readonly number[] {
  if (!star) return slots;
  const prey = star.flatMap(k => LESSONS[k].prey).filter(slot => jets || slot !== JETS);
  return slots.map((slot,i) => i%3 === 2 ? slot : prey[(i-Math.floor(i/3))%prey.length]);
}
