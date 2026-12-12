// Persistent choices only. Motion, clocks and play sessions belong to the scene.
export const species = ['dog', 'cat', 'rabbit', 'bird', 'turtle'] as const;
export type Kind = (typeof species)[number];
export type Breed = {
  title: string;
  name: string;
  kind: Kind;
  coat: number;
  trim: number;
  character: string;
  pace: number;
};
export const breeds: Breed[] = [
  ['Chó ta', 'Vàng', 'dog', 0xd99543, 0xffe0a4, 'Trung thành, thích đánh hơi', 1.12],
  ['Corgi', 'Bánh Mì', 'dog', 0xe38739, 0xfff9e8, 'Tinh nghịch, thích đuổi bóng', 1.2],
  ['Golden Retriever', 'Mít', 'dog', 0xeeb051, 0xffde95, 'Hiền lành, thích gần chủ', 0.89],
  ['Husky', 'Mây', 'dog', 0x536176, 0xfaf8eb, 'Hiếu động, thích đi xa', 1.38],
  ['Mèo mướp', 'Vừng', 'cat', 0x99958d, 0x4e4946, 'Độc lập, thích khám phá', 1.05],
  ['Mèo vàng', 'Cam', 'cat', 0xf4a046, 0xc3652d, 'Mê ngủ, thích phơi nắng', 0.72],
  ['Mèo tam thể', 'Đốm', 'cat', 0xfff4d8, 0x383432, 'Dịu dàng, quấn chủ', 0.94],
  ['Mèo Anh lông ngắn', 'Bông', 'cat', 0x8897ac, 0x66758a, 'Điềm tĩnh, thích quan sát', 0.76],
  ['Thỏ trắng', 'Tuyết', 'rabbit', 0xfff7ec, 0xf8a3a6, 'Nhút nhát, hay dựng tai', 1.04],
  ['Thỏ tai cụp', 'Nâu', 'rabbit', 0x996440, 0xffefce, 'Thân thiện, mê cỏ non', 0.92],
  ['Vẹt xanh', 'Cốm', 'bird', 0x67bc57, 0xffd652, 'Líu lo, thích đậu trên vai', 1.45],
  ['Rùa cảnh', 'Đậu', 'turtle', 0x72a958, 0x735a35, 'Chậm rãi, mê bơi lội', 0.45],
].map(
  ([title, name, kind, coat, trim, character, pace]) =>
    ({ title, name, kind, coat, trim, character, pace }) as Breed,
);

export const memories = {
  stroke: 'Lần đầu vuốt ve',
  feed: 'Bữa quà nhỏ',
  call: 'Nghe tiếng gọi',
  play: 'Chơi cùng nhau',
  cuddle: 'Tựa vào lòng',
  walk: 'Dạo vườn cùng chủ',
  rain: 'Chung mái hiên',
  nap: 'Giấc ngủ bình yên',
};
export type Memory = keyof typeof memories;
export const affection = ['Làm quen', 'Quen thuộc', 'Thân thiết', 'Gắn bó', 'Bạn tri kỷ'];
export const accessories = [
  'Không đeo',
  'Vòng cổ',
  'Khăn quàng',
  'Nơ',
  'Mũ cói',
  'Mũ tai bèo',
  'Áo mưa',
  'Balo',
  'Thẻ tên',
  'Chuông',
  'Hoa theo mùa',
];
export const outfits = ['Quân phục', 'Áo xanh', 'Áo ba lỗ', 'Đồ làm vườn', 'Áo mưa', 'Thường phục'];
export const hats = ['Để đầu trần', 'Mũ cối', 'Tai bèo', 'Nón lá'];
export const hairStyles = ['Tóc ngắn', 'Mái lệch', 'Buộc đuôi', 'Tóc búi'];
export const skinColors = [0xffc397, 0xe9a06d, 0xb66b43, 0x8e513b];
export const qualityNames = ['Tiết kiệm pin', 'Mượt', 'Cân bằng', 'Cao'];
export const levels = [
  { fps: 24, dpr: 0.84, shadow: 0, grass: 0.3, fx: 0.25 },
  { fps: 30, dpr: 1, shadow: 512, grass: 0.5, fx: 0.5 },
  { fps: 45, dpr: 1.25, shadow: 1024, grass: 0.75, fx: 0.75 },
  { fps: 60, dpr: 1.65, shadow: 2048, grass: 1, fx: 1 },
];
export type Pet = {
  id: number;
  name: string;
  mode: 'home' | 'follow' | 'roam';
  accessory: number;
  memories: Memory[];
};
export type Look = {
  sex: number;
  hair: number;
  face: number;
  skin: number;
  hat: number;
  outfit: number;
  autoRain: boolean;
};
export type Life = { pets: Pet[]; look: Look; quality: number };
export function bond(pet: Pet) {
  return Math.min(4, Math.floor(pet.memories.length / 2));
}
export function accessoryCost(index: number) {
  return Math.max(0, index - 2);
}
export function keepsakes(life: Life) {
  return life.pets.reduce((n, p) => n + p.memories.length, 0);
}
export function available(life: Life) {
  return Math.max(0, Math.min(breeds.length, 1 + keepsakes(life)) - life.pets.length);
}
export const outdoor = (life: Life) => life.pets.filter((p) => p.mode !== 'home');
export function cleanName(s: unknown, id: number) {
  const text = typeof s === 'string' ? s.replace(/[\x00-\x1f]/g, '').trim() : '';
  return Array.from(text).slice(0, 20).join('') || breeds[id].name;
}
function index(n: unknown, count: number, fallback = 0) {
  return typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < count ? n : fallback;
}
export function restoreLife(raw?: Partial<Life>): Life {
  const pets: Pet[] = [];
  let outside = 0;
  for (const p of Array.isArray(raw?.pets) ? raw.pets : []) {
    if (!p || index(p.id, breeds.length, -1) < 0 || pets.some((other) => other.id === p.id)) continue;
    const mode = (p.mode === 'follow' || p.mode === 'roam') && outside < 3 ? p.mode : 'home';
    if (mode !== 'home') outside++;
    const list = Object.keys(memories).filter(
      (k) => Array.isArray(p.memories) && p.memories.includes(k as Memory),
    ) as Memory[];
    const accessory = index(p.accessory, accessories.length);
    pets.push({
      id: p.id,
      mode,
      name: cleanName(p.name, p.id),
      memories: list,
      accessory: accessoryCost(accessory) <= list.length ? accessory : 0,
    });
  }
  const a = raw?.look;
  return {
    pets,
    quality: index(raw?.quality, 4, 2),
    look: {
      sex: index(a?.sex, 2),
      hair: index(a?.hair, 4),
      skin: index(a?.skin, 4),
      face: index(a?.face, 3),
      hat: index(a?.hat, 4, 2),
      outfit: index(a?.outfit, 6, 1),
      autoRain: a?.autoRain !== false,
    },
  };
}
export type Change =
  | { type: 'adopt'; id: number; name: string }
  | { type: 'edit'; id: number; value: Partial<Pick<Pet, 'mode' | 'name' | 'accessory'>> }
  | { type: 'memory'; id: number; key: Memory }
  | { type: 'dress'; value: Partial<Look> }
  | { type: 'quality'; value: number };
export function changeLife(prev: Life | undefined, change: Change): Life {
  const life = restoreLife(prev);
  if (change.type === 'dress') Object.assign(life.look, change.value);
  else if (change.type === 'quality') life.quality = change.value;
  else {
    const pet = life.pets.find((p) => p.id === change.id);
    if (change.type === 'adopt' && !pet && available(life) && breeds[change.id]) {
      life.pets.push({
        id: change.id,
        name: cleanName(change.name, change.id),
        mode: outdoor(life).length < 3 ? 'roam' : 'home',
        accessory: 0,
        memories: [],
      });
    }
    if (pet && change.type === 'edit') {
      if (pet.mode === 'home' && change.value.mode && change.value.mode !== 'home' && outdoor(life).length >= 3)
        return life;
      Object.assign(pet, change.value);
    }
    if (pet && pet.mode !== 'home' && change.type === 'memory' && !pet.memories.includes(change.key))
      pet.memories.push(change.key);
  }
  return restoreLife(life);
}

export type Tool =
  | 'stroke'
  | 'feed'
  | 'cuddle'
  | 'call'
  | 'ball'
  | 'disc'
  | 'rope'
  | 'wand'
  | 'yarn'
  | 'tunnel'
  | 'carrot'
  | 'perch'
  | 'leaf';
export const games: Record<Kind, [Tool, string][]> = {
  dog: [
    ['ball', 'Ném bóng'],
    ['disc', 'Ném đĩa'],
    ['rope', 'Kéo dây'],
  ],
  cat: [
    ['wand', 'Lông vũ'],
    ['yarn', 'Cuộn len'],
  ],
  rabbit: [
    ['tunnel', 'Đường hầm'],
    ['carrot', 'Tìm cà rốt'],
  ],
  bird: [['perch', 'Đậu lên vai']],
  turtle: [['leaf', 'Thả lá']],
};
export type Camera = 'farm' | 'orbit' | 'walk' | 'pet' | 'cinema';
export type Panel = 'pets' | 'look' | 'quick' | 'view' | 'gear' | null;
export interface CompanionPort {
  life: Life;
  rank: number;
  heroName: string;
  mode: Camera;
  selected: number;
  panel: Panel;
  stick: { x: number; y: number };
  run: boolean;
  hidden: boolean;
  sound: boolean;
  command?: { id: number; tool: Tool; nonce: number; point?: { x: number; z: number } };
  callEveryone: boolean;
  placing?: Tool;
  setMode: (mode: Camera) => void;
  open: (panel: Panel, id?: number) => void;
  apply: (change: Change) => void;
  action: (tool: Tool, id: number, point?: { x: number; z: number }) => void;
  exitView: () => void;
  status: (text: string) => void;
}
