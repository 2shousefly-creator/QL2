import type { Faction } from './arsenal';
import { TITLES, type Rank } from './career';

// Everybody who has something to say. The red army comes from the villages of
// Vietnam and its neighbours, the League from Europe and America.
type Figure = { name: string; role: string; side: Faction; face?: string };
export const CAST = {
  moc: { name: 'Già Mộc', role: 'Người giữ đèn biển', side: 'kc' },
  thao: { name: 'Thảo', role: 'Quân y', side: 'kc' },
  cuong: { name: 'Cương', role: 'Lính tăng', side: 'kc' },
  tram: { name: 'Trầm', role: 'Thủ lĩnh Kháng Chiến', side: 'kc' },
  sa: { name: 'Bà Sa', role: 'Thủ lĩnh sa mạc', side: 'kc' },
  hai: { name: 'Hải', role: 'Thuyền trưởng', side: 'kc' },
  pao: { name: 'A Páo', role: 'Thủ lĩnh vùng tuyết', side: 'kc' },
  nguyet: { name: 'Nguyệt', role: 'Sứ giả bảy nước', side: 'kc' },
  nhien: { name: 'Nhiên', role: 'Phiên dịch', side: 'kc' },
  varo: { name: 'Varo', role: 'Thống chế Liên Đoàn', side: 'ld' },
  elara: { name: 'Elara', role: 'Chủ tịch Liên Đoàn', side: 'ld' },
  claire: { name: 'Claire', role: 'Kỹ sư trưởng', side: 'ld' },
  brandt: { name: 'Brandt', role: 'Sư đoàn tăng số chín', side: 'ld' },
  leo: { name: 'Leo', role: 'Trinh sát', side: 'ld' },
  grace: { name: 'Grace', role: 'Bác sĩ', side: 'ld' },
  sigrid: { name: 'Sigrid', role: 'Đô đốc', side: 'ld' },
  iris: { name: 'IRIS', role: 'Trợ lý ảo', side: 'ld' },
  echo: { name: 'ECHO', role: 'Tiếng vọng', side: 'ld' },
  // The player of the other journey, on the far side of the front.
  lamp: { name: 'Chỉ huy Xóm Đèn', role: 'Kháng Chiến', side: 'kc', face: 'kc-player' },
  union: { name: 'Chỉ huy Halden', role: 'Liên Đoàn', side: 'ld', face: 'ld-player' },
} satisfies Record<string, Figure>;
export type Who = keyof typeof CAST;
// Over the radio, a voice whose face nobody has seen, one nobody knows.
export type Air = 'radio' | 'hidden' | 'stranger';
// What somebody wears for a part of the story only, as a picture of its own.
export type Line = { who: Who | 'me'; look?: string; air?: Air; text: string };
export type Talk = { opening: Line[]; closing: Line[] };

const MARKS: Record<string, Air | undefined> = { '*': 'radio', '~': 'hidden', '?': 'stranger' };
const lines = (part = ''): Line[] => [...part.matchAll(/^(\w+)(?:\/(\w+))?([*~?]?): (.+)$/gm)]
  .map(([,who,look,mark,text]) => ({ who: who as Line['who'], look, air: MARKS[mark], text }));
const parse = (script: string): Talk[] => script.split(/^# .+$/m).slice(1).map(mission => {
  const [opening,closing] = mission.split(/^--$/m);
  return { opening: lines(opening), closing: lines(closing) };
});

// Each army only ever loads its own words.
const scripts: Record<Faction, () => Promise<{ default: string }>> = { kc: () => import('./story.kc'), ld: () => import('./story.ld') };
const read: Partial<Record<Faction, Promise<Talk[]>>> = {};
function story(faction: Faction) {
  const talks = read[faction] ??= scripts[faction]().then(m => parse(m.default));
  // A lost connection may be back for the next mission.
  talks.catch(() => { delete read[faction]; });
  return talks;
}

// The number goes up with every new set of pictures, or browsers would keep the old one.
export const faceOf = ({who,look}: Pick<Line, 'who' | 'look'>, faction: Faction) => `/games/awaken/people/${who === 'me' ? faction+'-player' : ((CAST[who] as Figure).face ?? who)+(look ? '-'+look : '')}.webp?v=2`;
const faces = new Map<string, Promise<unknown>>();
function face(src: string) {
  let ready = faces.get(src);
  if (!ready) {
    const img = new Image();
    img.src = src;
    // Without its picture a line can still be read.
    faces.set(src,ready = img.decode().catch(() => faces.delete(src)));
  }
  return ready;
}

// How people speak to the player goes by the rank. In the scripts '@' stands
// for the title, and {one|two|three} for what is said to a company officer, a
// field officer and a general. Apart from that whoever opens a scene addresses
// the player first, the more formally and the more often the higher the rank;
// elders and family go on talking to their own child.
type Manner = readonly [company: string, field: string, general: string];
const MANNERS: Partial<Record<Who, Manner>> = {
  thao: ['@ ơi! ','Báo cáo @. ','Thưa @. '], cuong: ['@. ','Báo cáo @. ','Báo cáo @. '], hai: ['@ ơi! ','@ ơi! ','Dạ thưa @! '],
  sa: ['','@. ','@. '], pao: ['','@. ','@. '], nguyet: ['@. ','Thưa @. ','Thưa @. '],
  iris: ['@. ','Thưa @. ','Thưa @. '], leo: ['@ ơi! ','Báo cáo @! ','Báo cáo @! '], brandt: ['@. ','Chào @. ','Thưa @. '],
  claire: ['@. ','Thưa @. ','Thưa @. '], sigrid: ['','@. ','@. '], grace: ['@. ','@. ','Thưa @. '], elara: ['','@. ','@. '], varo: ['','@. ','@. '],
};
const tierOf = (rank: Rank) => rank.title < 4 ? 0 : rank.title < 8 ? 1 : 2;
const titled = (text: string, rank: Rank) => {
  const title = TITLES[rank.title].toLowerCase();
  return text.replace(/\{([^|{}]*)\|([^|{}]*)\|([^|{}]*)\}/g,(_,...ways: string[]) => ways[tierOf(rank)])
    .replace(/@/g,(_,at: number,all: string) => /(^|[.!?…:"] *)$/.test(all.slice(0,at)) ? title[0].toUpperCase()+title.slice(1) : title);
};
function addressed(lines: Line[], rank: Rank, often: boolean): Line[] {
  return lines.map((l,i) => {
    const bare = !i && often && !/[@{]|^Chỉ huy|^\.\.\./.test(l.text) && l.who !== 'me' && l.air !== 'hidden' && l.air !== 'stranger';
    return { ...l, text:titled((bare ? MANNERS[l.who as Who]?.[tierOf(rank)] ?? '' : '')+l.text,rank) };
  });
}

// What is said once, at the start of the first mission in a new title.
const CHEERS: Record<Faction, string> = { kc: `
thao*: Em nghe tin rồi! Trung úy! Cả trạm xá vỗ tay, có ông quên mất là tay đang bó bột.
moc*: Thượng úy rồi hả con? Già không rành cấp bậc, nhưng mấy đứa nhỏ ngoài bến nói oai lắm.
thao*: Chúc mừng đại úy! Từ giờ trước mặt lính em sẽ gọi vậy, nghe cho nghiêm.
thao*: Báo cáo thiếu tá! Em tập câu này từ sáng, giờ mới được nói.
moc*: Trung tá. Hồi xưa gặp người cỡ đó già phải đứng nép vô lề. Giờ người đó ngồi ăn cơm với già.
thao*: Báo cáo thượng tá. Lính mới hỏi em thượng tá có khó không. Em nói khó, cho họ giữ kỷ luật.
thao*: Chúc mừng đại tá. Sáng nay cả tiểu đoàn đứng nghiêm khi nghe tên đại tá. Không ai ra lệnh hết.
moc*: Lên tướng rồi. Để già đứng dậy chào một cái cho phải phép. Xong thì ngồi xuống ăn cơm, nguội hết.
thao*: Thưa trung tướng. Các đơn vị bạn gửi điện mừng, em xếp đầy một thùng đạn rồi.
thao*: Thưa thượng tướng. Bên kia sông họ cũng nhắc tên mình, mà nhắc nhỏ giọng lắm.
moc*: Đại tướng. Cả nước gọi con như vậy. Cho già gọi là con thêm vài lần nữa thôi.
thao*: Thưa tổng tư lệnh. Toàn quân đang đứng nghiêm chờ lệnh. Em cũng vậy.`, ld: `
leo*: Chúc mừng trung úy! Em báo cho cả trung đội rồi ạ. Hai lần.
leo*: Thượng úy! Em gọi thử cho quen ạ. Thượng úy. Nghe oai thật.
leo*: Chúc mừng đại úy! Lính mới hỏi em đại úy là người thế nào. Em nói: ít lời, hay thắng.
grace*: Thiếu tá. Tôi sẽ gọi đúng cấp bậc, miễn là thiếu tá chịu ngủ đủ sáu tiếng.
grace*: Nghe nói lên trung tá rồi. Cả phòng mổ gửi lời chúc. Có một người còn đang gây mê.
grace*: Chúc mừng thượng tá. Thương binh của tôi xin về đơn vị của thượng tá. Tôi phải giấu giày họ.
grace*: Chào đại tá. Bây giờ đại tá gọi điện là cả bệnh viện chạy. Đừng gọi chỉ để hỏi thăm.
brandt*: Thiếu tướng! Tôi lái tăng hai mươi năm mới gặp một vị tướng tôi muốn mời cà phê.
grace*: Chúc mừng trung tướng. Lính gác cổng viện đứng nghiêm chỉ vì tôi nhắc tên trung tướng.
brandt*: Thưa thượng tướng. Sư đoàn số chín xin về cánh quân của thượng tướng. Đơn tôi viết tay.
grace*: Thưa đại tướng. Ít người mang hàm này mà vẫn hỏi tên từng thương binh.
brandt*: Thưa tổng tư lệnh. Toàn quân nghe lệnh. Lần này tôi đặt cốc cà phê xuống rồi.` };

// `hailed` is the last title that somebody has already congratulated on.
export async function loadTalk(faction: Faction, mission: number, rank: Rank, hailed = rank.title): Promise<Talk | undefined> {
  try {
    const told = (await story(faction))[mission], tier = tierOf(rank);
    const talk = told && { opening:addressed(told.opening,rank,[mission%3 === 0,mission%2 === 0,mission%3 > 0][tier]), closing:addressed(told.closing,rank,tier > 1 && mission%4 === 0) };
    if (talk?.opening.length && rank.title > hailed) talk.opening.unshift(lines(CHEERS[faction])[rank.title-1]);
    const cast = new Set([...talk?.opening ?? [],...talk?.closing ?? []].map(l => faceOf(l,faction)));
    // Nobody waits long for a picture on a slow line.
    await Promise.race([Promise.all([...cast].map(face)),new Promise(done => window.setTimeout(done,4000))]);
    return talk;
  } catch { return undefined; }
}
