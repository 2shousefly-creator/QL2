import { MOUNTS } from './mounts';

export type Side = 0 | 1 | 2;
export const GUARD = 2;
export type Faction = 'kc' | 'ld';
export const FACTIONS = { kc: 'Kháng Chiến', ld: 'Liên Đoàn' };
export type Point = { x: number; z: number };
export type Gun = 'burst' | 'rocket' | 'cannon' | 'howitzer' | 'pulse' | 'plasma' | 'salvo' | 'drone' | 'bomb'
  | 'torpedo' | 'cruise' | 'naval' | 'mine' | 'nuke' | 'orbital' | 'laser' | 'beam' | 'ballistic';
export const BUILDINGS = ['hq','power','yard','barracks','factory','special','airfield','shipyard','tower','bunker','sam','bastion','super'] as const;
export const ROSTER = {
  kc: ['rifleman','b41','sapper','xtc02','xcb01','t90','shilka','pth152','jammer','mi171','su30','vuc2','cb90','gepard','kilo','scud'],
  ld: ['marine','javelin','seal','jltv','bradley','abrams','laser','himars','c4isr','apache','f35','ac130','lcs','burke','zumwalt','eagle'],
} as const;
// The list is one of slots: five families of three tiers, and after them the
// second choice of the third tier of special vehicles.
const EXTRA = 15;
// Of these two an army fields one: a helper for all the others, or a launcher
// that finishes things off.
const RIVALS: Partial<Record<Kind, Unit>> = { jammer:'scud', scud:'jammer', c4isr:'eagle', eagle:'c4isr' };
export const rivalOf = (k: Kind): Unit | undefined => RIVALS[k];
export const TROOPS = [...ROSTER.kc, ...ROSTER.ld] as const;
// What missions are about: installations, and those who are escorted, freed or
// hunted down. Nobody builds, trains or researches any of them.
export const WORKS = ['lab','radar','depot','reactor','prison','clinic','ward'] as const;
export const CREW = ['captive','truck','marshal','freighter'] as const;
export type Work = typeof WORKS[number];
export type Crew = typeof CREW[number];
export type Base = typeof BUILDINGS[number];
export type Unit = typeof TROOPS[number];
// The order in which players see them: the two special vehicles of the third
// tier side by side, and not one of them behind the ships.
const inOrder = (all: readonly Unit[]) => [...all.slice(0,9),...all.slice(EXTRA),...all.slice(9,EXTRA)];
export const LINEUP: Record<Faction, readonly Unit[]> = { kc: inOrder(ROSTER.kc), ld: inOrder(ROSTER.ld) };
// Everything that moves.
export type Mover = Unit | Crew;
export type Kind = Base | Unit | Work | Crew;
// Design distances are in construction cells. Convert once at the data
// boundary. Positions, collision, paths, rendering and profiles use world units.
export const CELL = 3;
export const BURN_SHARE = .1;
export const JET_ENERGY = 100;
export const VOLLEY_COST = 5;
export const world = (squares: number) => squares * CELL;
export const SHELL_SPEED = world(27);
// The missiles of air defence run down even the fastest fighter there is with
// speed to spare.
export const AA_SPEED = world(20);
// Electromagnetic waves keep a little behind the usual missile, which makes
// twelve to thirteen cells a second.
export const WAVE_SPEED = world(11);
// How steeply a missile pitches up off its rail, above the line of sight.
export const LOFT = .54;
// How high a Javelin climbs on its parabola, as a share of the distance.
export const LOB = .22;
// How far away friends come running when one of them has an enemy in sight.
export const SUPPORT_RANGE = world(11);
export const artillery = (k: Kind) => k === 'pth152' || k === 'himars';

// Charges carried by hand. Those left behind wait for a vehicle or a ship to
// come close. Those put on something go off when their fuse has burnt down.
export type Charge = { name: string; count: number; every: number; damage: number; radius: number; pierce: number; seconds: number; wet: boolean; waits: boolean };
export const CHARGES: Partial<Record<Kind, Charge>> = {
  sapper: { name:'Bộc Phá', count:3, every:18, damage:1500, radius:world(2.2), pierce:.4, seconds:1.5, wet:false, waits:true },
  seal: { name:'Thuốc Nổ C4', count:2, every:20, damage:1500, radius:world(2.2), pierce:.4, seconds:1.5, wet:false, waits:false },
  cb90: { name:'Thủy Lôi', count:4, every:15, damage:520, radius:world(2), pierce:.4, seconds:.6, wet:true, waits:true },
};
// How close somebody has to come to set one off, and how long a lit fuse burns.
export const MINE_RADIUS = world(1.25);
export const FUSE = 2.6;
export const MINE_GLOW = 1;

// Where every barrel, tube and rail sits, in the measure of the model. The
// barrels of one weapon fire in turn from each `side`. `forward` is measured
// from the ring the weapon turns on, which sits `pivot` ahead of and `across`
// from the middle of the hull, or of the main turret if it rides `on` that.
// `rise` and `reach` set a barrel apart from `height` and `forward`.
export type Mount = { side: readonly number[]; rise?: readonly number[]; reach?: readonly number[]; height: number; forward: number; pivot?: number; across?: number; on?: true };
export const mountsOf = (k: Kind, f: Faction): readonly Mount[] | undefined => MOUNTS[k === 'tower' || k === 'bunker' ? `${f}-${k}` : k];

// Everybody keeps watch all round. What a periscope and the leaves of the
// woods leave of the distance.
export const PERISCOPE = .65, WOODS = .75;
export const cells = (world: number) => world / CELL;
export const cellText = (world: number) => cells(world).toLocaleString('vi-VN', {maximumFractionDigits: 2});
export const HQ_INCOME = [300, 450, 600, 750, 900];
export const INCOME_STEP = 14;
export const HQ_CAP = [20, 32, 47, 65, 90];
// How many of each building an army may have, by the level of its command
// post. Those not listed are not limited.
const MANY = Infinity;
const LIMITS: Partial<Record<Kind, readonly number[]>> = {
  hq:[1,1,1,1,1], power:[3,6,9,MANY,MANY], barracks:[2,3,4,MANY,MANY], factory:[1,2,3,4,5], special:[0,1,2,3,4], airfield:[0,0,1,2,3],
  shipyard:[1,2,3,4,5], tower:[2,3,5,7,10], bunker:[1,2,3,5,7], sam:[0,1,2,3,6], bastion:[1,2,3,5,7], super:[0,0,0,0,1],
};
export const limitOf = (k: Kind, level: number) => LIMITS[k]?.[clamp(level,1,5)-1] ?? MANY;
export const limitsOf = (k: Kind) => LIMITS[k];
// Electricity. What a building takes at each of its levels, and what the
// command post supplies on its own.
const DRAW: Partial<Record<Kind, readonly number[]>> = {
  yard:[10], barracks:[20,30,40], factory:[40,60,80], special:[60,80,100], airfield:[80,110,140], shipyard:[60,80,100],
  tower:[20], bunker:[30], sam:[30], bastion:[30], super:[400],
};
export const drawOf = (k: Kind, tier = 1) => DRAW[k]?.[tier-1] ?? 0;
export const HQ_RESERVE = [50, 65, 80, 95, 110];
// What an aircraft works has once it is upgraded: room for as many fighters.
export const BAYS = 4;
export const baysOf = (tier: number) => tier > 1 ? BAYS : 0;
export const TARGETS = ['Lính','Xe quân sự','Xe đặc biệt','Trực thăng','Tiêm kích','Công trình','Tàu'] as const;
export const SHIP = 6;
// What a weapon can be fired at, class by class.
export type Hits = readonly boolean[];
const LETTERS = 'LXDTFCS';
const can = (letters: string): Hits => [...LETTERS].map(l => letters.includes(l));
const GROUND = can('LXDCS'), ANY = can('LXDTCS'), SKY = can('TF'), NONE = can('');
export const STATS = ['hp','armor','damage','range','cycle','sight','speed','splash'] as const;
type Attributes = Record<typeof STATS[number], number>;
// Whoever carries a weapon has no sight of its own in the table: it sees a
// little further than the longest of its weapons reaches.
type Sheet = [hp: number, armor: number, damage: number, range: number,
  rpm: number, sight: number, speed: number, splash: number];
export const OUTLOOK = 2.5;
const watchful = <T extends Profile>(p: T): T => p.sight || !p.gun ? p : { ...p, sight: Math.max(p.range,...p.arms.map(w => w.range))+world(OUTLOOK) };

// Everything a weapon does. Its range is that of the round, `dead` the zone in
// front of the muzzle it cannot reach into. One pull of the trigger sends off
// `rounds`, each with the full `damage`. `pierce` is the share of the armour of
// its target that it ignores.
// `damage` is what a whole volley does. Its rounds share it evenly.
export interface Weapon { gun?: Gun; weapon: string; damage: number; range: number; cycle: number; splash: number; pierce: number; hits: Hits; rounds: number; gap: number; dead: number }
// A further weapon next to the main one, with a crew, a reload and targets of
// its own. It turns on its own ring, shares the main turret or is part of the
// hull. What it is there for comes first.
export interface Arm extends Weapon { gun: Gun; seat: 'ring' | 'turret' | 'hull'; prefer: Hits }
// Where a unit melts out of sight once it has held its fire for `after`
// seconds: in the woods or under water, where it stays hidden until it fires.
export type Cloak = { after: number; where: 'forest' | 'deep' };
export type Trait = readonly [name: string, text: string];
// What the two command vehicles are there for. Shares are parts of one.
// Friends within `range` take `guard` less damage and do `fury` more.
export type Aura = { guard: number; fury: number };
// A drone marks up to `count` enemies in sight for `hold` seconds, each of which
// takes `extra` more damage, and rests for `pause` seconds after that.
export type Tags = { count: number; extra: number; hold: number; pause: number };
// Every shot is a wave that opens like a fan of `arc`. It slows the guns of
// everybody it passes on the ground and at sea, strips part of their armour and
// lasts for `hold` seconds.
export type Fan = { arc: number; speed: number; slow: number; strip: number; hold: number };
// Once `every` so many seconds a wave runs out all round, as far as the weapon
// reaches, and switches off everything on the ground and at sea.
export type Surge = { every: number; speed: number; stun: number };
// A launcher of ballistic missiles is aimed and fired by hand. It has to stand
// still for `erect` seconds until its missiles point at the sky, and as long
// again before it can drive on. From the tube to the impact a missile takes
// `quick` seconds over ten cells and `long` ones over `span`.
export type Launcher = { erect: number; quick: number; long: number; span: number };
export interface Profile extends Attributes, Weapon {
  name: string; short: string; role: string; detail: string; traits: readonly Trait[];
  faction?: Faction; group: number; arms: readonly Arm[];
  hq: number; producer?: Base; tier: number; qs: number;
  cost: number; seconds: number; radius: number; height: number;
  air: boolean; mobile: boolean; detect: number;
  // Seconds to kneel, raise a barrel or open a launcher, and then to lay it.
  brace: number; lock: number; cloak?: Cloak;
  // Share of a hit that thick frontal plating turns away, and the share of its
  // speed it keeps in water and while it fires.
  front: number; swim: number; drag: number;
  // Electricity it supplies.
  power: number;
  // Seconds of standing still after which it blends in with whatever is round
  // it, and the share of its sight in which it makes out body heat ahead.
  camo: number; infrared: number;
  aura?: Aura; tags?: Tags; wave?: Fan; surge?: Surge; launcher?: Launcher;
  limit?: number; size: number; trim: number; income: number; production: number;
  zone: number; heal: number; repairRange: number;
  upgrades?: [cost: number, seconds: number][];
}

// Rates in the design table are per minute. Only runtime profiles use seconds.
function attributes(sheet: Sheet) {
  const [hp, armor, damage, range, rpm, sight, speed, splash] = sheet;
  return { hp, armor, damage, range: world(range), cycle: rpm ? 60 / rpm : 0, sight: world(sight),
    speed: world(speed) / 60, splash: world(splash) };
}
const passive = { power: 0, camo: 0, infrared: 0, income: 0, production: 0, zone: 0, heal: 0, repairRange: 0, brace: 0, lock: 0, front: 0, swim: 0, drag: 1,
  weapon: '', pierce: 0, hits: NONE, rounds: 1, gap: 0, dead: 0, arms: [] as readonly Arm[] };
// Buildings leave a margin on their plot, so that neighbours keep apart. The
// barracks and most defences take up even less of it.
export const TRIM = .9;
const LIGHT = .65;
// How far a building is scaled up or down in height when its model is drawn
// `fit` times as wide. Small ones stay a little taller, to be made out.
export const storey = (fit: number) => Math.min(Math.max(.95,fit),fit*1.2);
function structure(name: string, hq: number, size: number, height: number,
  cost: number, seconds: number, values: Sheet, extra: Partial<Profile>, detail: string): Profile {
  return watchful({ ...passive, ...attributes(values), name, short: name, role: detail, detail, traits: [], hq, size, trim: TRIM, height, cost, seconds,
    group: 5, tier: 1, qs: 0, air: false, mobile: false,
    radius: world(size) / 2, ...extra, detect: world(extra.detect ?? 0),
    zone: world(extra.zone ?? 0), repairRange: world(extra.repairRange ?? 0),
    ...(extra.gun === 'nuke' ? {cycle: 180} : {}) });
}
type Extra = Partial<Pick<Profile,'radius' | 'height' | 'mobile' | 'brace' | 'lock' | 'cloak' | 'camo' | 'infrared' | 'front' | 'swim' | 'drag' | 'limit' | 'arms' | 'pierce' | 'hits' | 'rounds' | 'gap' | 'aura' | 'tags' | 'wave' | 'surge' | 'launcher'>> &
  // In cells, like everything else in the table.
  { detect?: number; dead?: number };
// How far the hull of each unit reaches on average, and how tall it stands.
const GIRTH: Record<Faction, readonly number[]> = {
  kc:[.45,.49,.48,.74,.9,1.19,.88,1.25,1.08,1.05,1.15,1.52,.95,1.25,1.3,1.62],
  ld:[.45,.49,.48,.72,.94,1.3,.95,1.36,1.08,1.08,1.15,1.9,1.25,1.35,1.98,1.7],
};
const TALL: Record<Faction, readonly number[]> = {
  kc:[1.5,1.5,1.5,1.5,1.5,1.7,1.6,2.2,2.4,1.3,1,1,1.2,2.1,1.4,2.2],
  ld:[1.5,1.5,1.5,1.7,1.8,2,1.7,2.6,2.4,1.3,1,1.6,1.8,2.1,2.3,2.3],
};
// The level of the command post that opens each tier, class by class.
const UNLOCK = [[1,2,3],[1,2,3],[2,3,4],[3,3,4],[1,3,4]] as const;
function troop(name: string, short: string, role: string, faction: Faction, slot: number, gun: Gun | undefined, weapon: string,
  cost: number, qs: number, seconds: number, values: Sheet, extra: Extra, detail: string, ...traits: Trait[]): Profile {
  const family = slot < EXTRA ? Math.floor(slot / 3) : 2, tier = slot < EXTRA ? slot % 3 + 1 : 3;
  const group = slot === 10 ? 4 : family === 4 ? SHIP : family;
  return watchful({ ...passive, ...attributes(values), mobile: true, hits: ANY, ...extra, name, short, role, detail, weapon, traits, faction, gun, group,
    detect: world(extra.detect ?? 0), dead: world(extra.dead ?? 0),
    cost, qs, seconds, size: 0, trim: 1, air: family === 3, tier, hq: UNLOCK[family][tier-1],
    producer: (['barracks','factory','special','airfield','shipyard'] as const)[family],
    radius: extra.radius ?? GIRTH[faction][slot], height: extra.height ?? TALL[faction][slot],
  });
}
// Damage, range in cells, rounds a minute, splash in cells and pierce.
function arm(weapon: string, gun: Gun, seat: Arm['seat'], values: [damage: number, range: number, rpm: number, splash: number, pierce: number], hits: Hits, prefer = hits, rounds = 1, gap = 0): Arm {
  const [damage,range,rpm,splash,pierce] = values;
  return { weapon, gun, seat, damage, range: world(range), cycle: 60/rpm, splash: world(splash), pierce, hits, prefer, rounds, gap, dead: 0 };
}
// Every weapon of a unit, the main one first.
export const gunOf = (s: Profile, i: number): Weapon => i ? s.arms[i-1] : s;
export const arsenalOf = (s: Profile): Weapon[] => s.gun ? [s,...s.arms] : [...s.arms];

// Both factions keep the same construction and research slot. Select the
// weapon stats before applying the levels saved for that slot.
function tower(name: string, height: number, hp: number, armor: number, damage: number, range: number, rpm: number, weapon: string, pierce: number) {
  return structure(name, 1, 2, height, 320, 11,
    [hp,armor,damage,range,rpm,0,0,1.2],
    { trim: LIGHT, gun: 'burst', weapon, detect: 5, hits: ANY, pierce },
    'Tự động bắn mục tiêu mặt đất và trực thăng, phát hiện quân ẩn trong 5 ô.');
}
export const TOWERS: Record<Faction, Profile> = {
  kc: tower('Tháp Canh', 4.5, 2550, 64, 486, 14, 15, 'Súng bắn tỉa hạng nặng', 0),
  ld: tower('Lô Cốt', 2.2, 3300, 86, 22.5, 9, 450, 'Gatling 6 nòng', 0),
};
// Installations and convoys. What they are worth only tells the enemy how
// much they matter.
const work = (name: string, size: number, height: number, hp: number, armor: number, sight: number, detail: string) =>
  structure(name, 1, size, height, 900, 0, [hp,armor,0,0,0,sight,0,0], {}, detail);
function crew(name: string, group: number, tier: number, height: number, radius: number, hp: number, armor: number, sight: number, speed: number, cost: number, detail: string): Profile {
  return { ...passive, ...attributes([hp,armor,0,0,0,sight,speed,0]), name, short:name, role:detail, detail, traits:[], group,
    detect:0, cost, qs:0, seconds:0, size:0, trim:1, air:false, mobile:true, tier, hq:1, radius, height };
}

// What riflemen and special forces of either side wear against the rockets of
// anti-tank troops: the cheap answer to them.
export const PADDING = .5;
export const bazooka = (s: Profile) => s.group === 0 && s.gun === 'rocket';
export const padded = (s: Profile) => s.group === 0 && s.gun !== 'rocket' && !!s.gun;
const padding = (foe: string): Trait => ['Giáp Chống Chất Nổ',`Chịu ít hơn ${PADDING*100}% sát thương từ đạn chống tăng của ${foe}.`];
const HEAT: Trait = ['Quét Hồng Ngoại','Soi ra quân đang ngụy trang hoặc nấp trong rừng ở phía trước, trong nửa tầm nhìn.'];
const THICKET: Trait = ['Tán Rừng Rậm',`Đứng trong rừng thì tầm nhìn giảm ${Math.round(100-WOODS*100)}%.`];
export const SPECS: Record<Kind, Profile> = {
  hq: structure('Trung Tâm Chỉ Huy', 1, 5, 7, 0, 0,
    [10000,85,0,0,0,6,0,0], { trim: .85, zone: 9, power: HQ_RESERVE[0], income: HQ_INCOME[0], upgrades: [[350,25],[650,35],[1100,50],[1800,70]] },
    'Cung cấp tiếp tế, một ít điện dự trữ và mở công nghệ. Cho xây trong 2 ô quanh sở, xa hơn hoặc công trình lớn thì cần Xưởng Xây Dựng. Mất sở chỉ huy sẽ thua trận.'),
  power: structure('Nhà Máy Điện', 1, 2, 3.4, 300, 20,
    [2400,22.5,0,0,0,5,0,0], { trim: .8, power: 100 },
    'Cấp 100 điện. Không cần điện để chạy và xây được cả khi đang thiếu điện. Mất nhà máy mà không đủ điện thì công trình xây sau cùng ngừng hoạt động trước.'),
  yard: structure('Xưởng Xây Dựng', 1, 2, 3.7, 220, 16,
    [3750,31.5,0,0,0,5,0,0], { zone: 10, repairRange: 12, heal: 7 },
    'Mở rộng vùng xây về phía ngoài căn cứ, ra cả mặt biển, và sửa các công trình lân cận. Mỗi xưởng giảm 15% thời gian xây, tính tối đa 3 xưởng.'),
  barracks: structure('Doanh Trại', 1, 2, 2, 180, 12,
    [2625,15,0,0,0,5,0,0], { trim: LIGHT, production: 100, upgrades: [[220,18],[280,26]] },
    'Huấn luyện bộ binh. Nâng cấp để mở thêm hai loại lính.'),
  factory: structure('Xưởng Xe Quân Sự', 1, 3, 3, 280, 18,
    [2850,18,0,0,0,5,0,0], { production: 100, upgrades: [[240,22],[300,32]] },
    'Chế tạo xe trinh sát và xe tăng chủ lực.'),
  special: structure('Xưởng Xe Đặc Biệt', 2, 3, 3.2, 380, 22,
    [3000,16.5,0,0,0,5,0,0], { production: 100, upgrades: [[280,28],[350,40]] },
    'Chế tạo xe phòng không, pháo và đơn vị đặc biệt hạng nặng.'),
  airfield: structure('Xưởng Máy Bay', 3, 4, 3, 420, 24,
    [3900,21,0,0,0,5,0,0], { trim: .85, production: 100, heal: 36, repairRange: 4, upgrades: [[450,30],[480,40]] },
    'Chế tạo máy bay cánh quạt, tiêm kích và pháo đài bay. Từ cấp 2 có 2 đường băng, đỗ được 4 tiêm kích. Tiêm kích đỗ nạp 5 năng lượng và hồi 5% máu mỗi giây. Sửa các máy bay khác trong 4 ô.'),
  shipyard: structure('Xưởng Đóng Tàu', 1, 3, 3.4, 340, 20,
    [4125,34,0,0,0,6,0,0], { production: 100, upgrades: [[300,28],[380,40]] },
    'Đóng tàu chiến. Đặt ở mép nước hoặc trên biển, trong vùng của Xưởng Xây Dựng. Tàu bắn được lên bờ và ngược lại.'),
  tower: TOWERS.kc,
  bunker: structure('Tháp Chống Tăng', 1, 2, 1.9, 520, 15,
    [4350,97.5,740,10,18,0,0,.8], { trim: LIGHT, gun: 'cannon', weapon: 'Pháo đôi chống tăng', hits: GROUND, pierce: .6 },
    'Hai nòng pháo luân phiên bắn từng phát rất nặng, xuyên 60% giáp. Phí đạn khi bắn lính.'),
  sam: structure('Tháp Phòng Không', 2, 1, 1.8, 480, 15,
    [3000,71,480,13,45,0,0,2.4], { gun: 'rocket', weapon: 'Tên lửa phòng không', hits: SKY, pierce: .2 },
    'Chỉ bắn trên không. Tên lửa uốn mình rời bệ rồi đuổi theo, không tiêm kích nào chạy thoát.'),
  bastion: structure('Hệ Thống Chống Ngầm', 1, 2, 2.8, 520, 16,
    [4050,79,560,10.5,15,0,0,1.4], { trim: LIGHT, gun: 'torpedo', weapon: 'Ngư lôi', detect: 8, hits: can('S'), pierce: .5,
      arms: [arm('Tên lửa phòng không','rocket','ring',[480,13.5,33,1.4,.2],SKY)] },
    'Trụ nổi canh bờ biển, chỉ đặt trên mặt nước trong vùng của Xưởng Xây Dựng. Ngư lôi bắn tàu, tên lửa bắn máy bay ở tầm xa hơn. Hai hệ vũ khí bắn độc lập. Phát hiện tàu lặn trong 8 ô.'),
  super: structure('Siêu Vũ Khí', 5, 3, 4.5, 2200, 65,
    [1950,26,6075,999,.33,5,0,5.95], { gun: 'nuke', weapon: 'Đòn đánh chiến lược', hits: ANY, pierce: .4 },
    'Mỗi phát phải đăng ký nạp: 2.000 tiếp tế và 50 QS, hoàn lại QS sau khi bắn. Chọn tâm nổ ở vùng đã khám phá, cảnh báo 10 giây. Gây trọn sát thương trong bán kính nổ, xuyên 40% giáp, rồi sóng xung kích lan ra gấp 3 bán kính: gây 35% đến 5% sát thương và đẩy lùi 0,5 đến 3 ô. Quân mình đứng trong đó cũng trúng như quân địch. Nấp sau núi, nhà hay tường còn đứng vững thì tránh được. Không trúng tiêm kích bay cao.'),

  rifleman: troop('Bộ Binh STV-380','Bộ Binh','Bộ binh du kích','kc',0,'burst','Súng trường STV-380',42,1,6,
    [780,18,12.5,7.2,300,0,68,.8], { cloak:{ after:4, where:'forest' } },
    'Rẻ, nhanh, đông. Nằm sẵn trong rừng ven đường, chờ địch đi qua rồi nổ súng và rút.',
    padding('Javelin'),
    ['Phục Kích','Nổ súng từ chỗ ẩn thì trong 2 giây đầu gây thêm 35% sát thương.'],
    ['Ngụy Trang','Băng qua rừng. Ẩn trong rừng sau 4 giây ngừng bắn.'], THICKET),
  b41: troop('Xung Kích B41','B41','Lính chống tăng','kc',1,'rocket','Súng chống tăng B41',90,1,9,
    [1020,22,688,8.7,9.8,0,58,.7], { mobile:false, brace:.4, lock:.2, pierce:.8, hits:GROUND, cloak:{ after:4, where:'forest' } },
    'Quỳ xuống bắn đạn nổ lõm vào xe tăng từ bìa rừng. Bắn từng phát, thua thiệt khi gặp đông lính.',
    ['Đầu Đạn Nổ Lõm','Xuyên 80% giáp mục tiêu, đổi lại mảnh văng rất ít.'],
    ['Ngụy Trang','Băng qua rừng. Ẩn trong rừng sau 4 giây ngừng bắn.'], THICKET),
  sapper: troop('Đặc Công','Đặc Công','Đặc nhiệm phá hoại','kc',2,'burst','Tiểu liên giảm thanh',125,2,12,
    [1380,32,33,8,300,0,72,.5], { swim:.75, camo:3, cloak:{ after:4, where:'forest' } },
    'Bơi qua sông, luồn qua rừng, áp sát rồi đặt bộc phá hạ cả xe tăng lẫn công trình.',
    padding('Javelin'),
    ['Bộc Phá','Mang 3 khối, 18 giây có thêm 1. Chạm nút rồi chọn xe, công trình địch để áp sát đặt nổ, hoặc chọn bãi đất trống để chôn mìn chống xe. Mỗi khối 1.500 sát thương, xuyên 40% giáp.'],
    ['Bơi Lặn','Bơi qua sông biển với 75% tốc độ. Đang bơi thì không bắn được.'],
    ['Ngụy Trang','Đứng yên 3 giây ở bất kỳ đâu thì nằm xuống, hòa vào nền đất, địch đứng sát bên cũng không thấy. Chỉ máy quét hồng ngoại của Đặc Nhiệm, JLTV và Apache soi ra được. Mất khi di chuyển, nổ súng hoặc bị quét trúng.'],
    ['Luồn Rừng','Băng qua rừng. Ẩn trong rừng sau 4 giây ngừng bắn. Súng giảm thanh nên bắn xong lộ mặt rất ngắn.'], THICKET),
  xtc02: troop('Xe Thiết Giáp XTC-02','XTC-02','Thiết giáp lội nước','kc',3,'burst','Súng máy hạng nặng 12,7 mm',135,2,11,
    [1320,34,20,7.9,320,0,78,1], { swim:.7, pierce:.1 },
    'Vừa chạy vừa bắn, bơi qua sông để đánh vào sườn và quét lính.',
    ['Lội Nước','Đi trên sông biển với 70% tốc độ, vẫn bắn được.'],
    ['Màn Khói','Bị tên lửa hoặc pháo tăng nhắm vào thì tự xả khói 2,5 giây, hồi 14 giây. Tên lửa dẫn đường mất dấu, đạn bắn thẳng chỉ còn 50% sát thương.']),
  xcb01: troop('Xe Chiến Đấu XCB-01','XCB-01','Xe chiến đấu bộ binh','kc',4,'cannon','Pháo 73 mm',245,3,16,
    [2350,75,165,8.4,40,0,68,1.3], { swim:.65, pierce:.25, hits:GROUND, arms:[arm('Tên lửa B72','rocket','turret',[297,9.4,10,.7,.6],GROUND,can('XDCS'))] },
    'Đa năng: pháo quét lính, tên lửa săn xe, bơi qua sông để mở mũi mới.',
    ['Tên Lửa B72','Phóng độc lập với pháo, tự chọn xe, công trình và tàu. Xuyên 60% giáp.'],
    ['Lội Nước','Đi trên sông biển với 65% tốc độ, vẫn bắn được.'],
    ['Màn Khói','Bị tên lửa hoặc pháo tăng nhắm vào thì tự xả khói 2,5 giây, hồi 16 giây.']),
  t90: troop('Tăng Chủ Lực T-90S','T-90S','Tăng chủ lực','kc',5,'cannon','Pháo nòng trơn 125 mm',380,4,22,
    [3200,113,513,10,24,0,60,1.4], { pierce:.5, hits:GROUND, arms:[arm('Súng máy nóc 12,7 mm','burst','ring',[13.5,9,240,.5,.1],ANY,can('LT'))] },
    'Bắn xa, chạy nhanh, dồn hỏa lực ngay những giây đầu rồi đổi vị trí.',
    ['Loạt Mở Màn','5 giây đầu của mỗi lần giao tranh bắn nhanh hơn 25%.'],
    ['Giáp Phản Ứng Nổ','3 phát nặng đầu tiên (từ 150 sát thương) bị giảm 45%. Gắn lại sau 12 giây ngoài giao tranh. Vô dụng trước tên lửa đột nóc.'],
    ['Mắt Đỏ Shtora','Tên lửa dẫn đường gây ít hơn 30% sát thương.']),
  shilka: troop('Pháo Phòng Không ZSU-23-4','ZSU-23-4','Pháo phòng không','kc',6,'burst','Pháo 4 nòng 23 mm',210,3,15,
    [1450,38,18,13,720,0,60,.8], { rounds:2, gap:.04, hits:SKY, pierce:.1 },
    'Bốn nòng pháo dựng tường đạn trên đầu đoàn quân. Không bắn được mặt đất.',
    ['Tường Đạn','Đạn nổ mảnh không bị mồi nhiệt đánh lừa. Vừa chạy vừa bắn.']),
  pth152: troop('Pháo Tự Hành PTH-152','PTH-152','Pháo tự hành','kc',7,'howitzer','Lựu pháo 152 mm',330,4,21,
    [1650,38,756,16,14,0,54,2.4], { mobile:false, brace:1, lock:.3, pierce:.2, hits:GROUND, dead:2.5 },
    'Nã đạn vòng cung từ rất xa, bắn xong chạy chỗ khác trước khi bị phản pháo.',
    ['Bắn Rồi Chạy','Sau mỗi phát chạy nhanh hơn 35% trong 3 giây.'],
    ['Điểm Mù','Không bắn được mục tiêu gần hơn 2,5 ô.']),
  jammer: troop('Xe Tác Chiến Điện Tử','Xe TCĐT','Tác chiến điện tử','kc',8,'beam','Sóng điện từ',560,6,36,
    [2100,50,5,14,78,0,50,0], { hits:GROUND, pierce:1, limit:1,
      wave:{ arc:Math.PI/4, speed:WAVE_SPEED, slow:.2, strip:.12, hold:3 }, surge:{ every:12, speed:WAVE_SPEED, stun:2.5 } },
    'Quét sóng điện từ làm yếu cả đội hình địch và phát nhiễu làm tê liệt mọi thứ quanh nó để đồng đội kết liễu.',
    ['Sóng Điện Từ','Mỗi phát là một đợt sóng tỏa hình quạt 45 độ về phía trước, xuyên qua mọi kẻ địch trên mặt đất và mặt nước. Ai trúng sóng thì bắn chậm hơn và mất một phần giáp trong 3 giây. Sát thương không đáng kể.'],
    ['Nhiễu Điện Từ','Nạp đủ thì tự phát một vòng sét lan ra hết tầm khi có địch trong tầm. Lính, xe, tàu và công trình địch trúng sét bị choáng: không bắn, không đi, loạt đạn đang bắn dở bị hủy. Máy bay đang bay không bị.']),
  scud: troop('Xe Phóng Tên Lửa Scud-B','Scud-B','Tên lửa đạn đạo','kc',EXTRA,undefined,'Tên lửa đạn đạo R-17',560,6,36,
    [1900,40,4200,40,1.2,9,36,3], { hits:GROUND, pierce:.5, limit:1, mobile:false, launcher:{ erect:5, quick:6, long:11, span:40 } },
    'Đi chậm và không có súng tự vệ. Dựng quả tên lửa nặng gần 6 tấn rồi phóng tới bất kỳ đâu đã trinh sát trong 40 ô.',
    ['Tên Lửa Đạn Đạo','Bắn bằng tay: chạm Phóng, chọn điểm rồi khai hỏa. Đánh từ trên đầu xuống nên bỏ qua giáp trước, không gì chặn được. Trúng cả quân mình. Trọn sát thương gần tâm nổ, ra tới rìa còn một nửa.'],
    ['Dựng Bệ Phóng','Phải đứng yên để dựng tên lửa, bắn xong lại hạ giá xuống mới đi được. Ra lệnh di chuyển lúc đang dựng thì hủy phát bắn, không mất lượt nạp.'],
    ['Đòn Bất Ngờ','Địch chỉ thấy vòng cảnh báo trong 3 giây cuối. Tên lửa bắn trúng thì xe lộ diện 2 giây, như mọi đơn vị khác.'],
    ['Chọn Một Trong Hai','Mỗi lúc chỉ có một xe đặc biệt bậc 3: xe này hoặc Xe Tác Chiến Điện Tử.']),
  mi171: troop('Trực Thăng Vũ Trang Mi-171','Mi-171','Trực thăng đa năng','kc',9,'salvo','Giàn rocket S-8',280,3,18,
    [2150,30,240,8.7,24,0,122,1.4], { rounds:4, gap:.09, hits:GROUND, pierce:.15, arms:[arm('Súng máy cửa hông 12,7 mm','burst','ring',[15,9.5,260,.5,.1],ANY,can('LT'))] },
    'Trút rocket dọn lính và xe nhẹ, chở quân đổ bộ sau lưng địch.',
    ['Đổ Bộ','Chạm nút để đón tối đa 3 lính gần nhất, bay tới nơi rồi chạm lần nữa để thả quân. Lính lên xuống bằng dây, đang đu dây thì không nghe lệnh.'],
    ['Loạt 4 Rocket','Bốn quả rơi quanh mục tiêu, quét cả đám đông.']),
  su30: troop('Tiêm Kích Su-30MK2','Su-30MK2','Tiêm kích đa năng','kc',10,'plasma','Tên lửa R-77 / R-73',390,4,22,
    [2310,31,648,15.5,40,0,510,1], { rounds:4, gap:.35, hits:SKY, pierce:.2, arms:[arm('Tên lửa Kh-29T / Kh-31A','rocket','hull',[972,15.2,30,1.6,.5],GROUND,GROUND,4,.35)] },
    'Hạ máy bay địch rồi quay sang đánh xe, công trình và tàu. Mỗi loạt tốn 5 năng lượng, bay 20 ô tốn 5. Hết thì tự về Xưởng Máy Bay.',
    ['Cơ Động Siêu Hạng','Chịu ít hơn 20% sát thương từ máy bay địch trong 8 ô.'],
    ['Đa Năng','Loạt 4 tên lửa R-77 / R-73 truy đuổi máy bay, hoặc loạt 4 quả Kh-29T / Kh-31A đánh đất và tàu.']),
  vuc2: troop('UAV Chỉ Huy VU-C2','VU-C2','Tàu mẹ UAV cảm tử','kc',11,'drone','Bầy UAV cảm tử',540,6,30,
    [3520,46,972,14.5,14,0,98,1.6], { rounds:2, gap:.35, hits:GROUND, pierce:.4, limit:1 },
    'Đứng xa ngoài tầm với, thả từng cặp UAV cảm tử lao xuống xe, pháo và công trình.',
    ['Bầy Cảm Tử','Cứ 4,3 giây thả 2 UAV chia đều hỏa lực, xuyên 40% giáp. Laser của địch bắn rơi được chúng.'],
    ['Không Tự Vệ','Không bắn được máy bay, cần ZSU-23-4 hoặc Su-30MK2 đi kèm.']),
  cb90: troop('Xuồng Cao Tốc Đặc Công','Xuồng Đặc Công','Xuồng cao tốc','kc',12,'burst','Súng máy 12,7 mm',150,2,12,
    [1450,28,29.5,8,320,0,88,.7], { pierce:.1 },
    'Lao nhanh quấy rối ven bờ, rải thủy lôi khóa luồng tàu địch.',
    ['Thủy Lôi','Mang 4 quả, 15 giây có thêm 1. Chạm nút rồi chọn mặt nước. Địch không thấy, tàu đi qua thì nổ 520 sát thương và chậm 30% trong 3 giây.']),
  gepard: troop('Tàu Hộ Vệ Gepard 3.9','Gepard 3.9','Tàu hộ vệ tên lửa','kc',13,'rocket','Tên lửa chống hạm Kh-35UE',410,4,24,
    [3900,115,1344,11.8,12,0,66,1.4], { rounds:6, gap:.35, hits:can('CS'), pierce:.7, arms:[
      arm('Pháo hạm 76 mm','naval','ring',[140,10.2,70,1,.25],GROUND,can('LXD')),
      arm('Tổ hợp phòng không Palma','burst','ring',[19.5,10.5,480,.6,.1],SKY)] },
    'Ba vũ khí bắn cùng lúc: tên lửa diệt hạm, pháo nã bờ, súng phòng không che cho Kilo.',
    ['Kh-35UE Lướt Sóng','Loạt 6 quả bay sát mặt nước, xuyên 70% giáp.'],
    ['Palma','Tự bắn trực thăng và tiêm kích, độc lập với hai vũ khí kia.']),
  kilo: troop('Tàu Ngầm Kilo 636','Kilo 636','Tàu ngầm','kc',14,'torpedo','Ngư lôi hạng nặng 533 mm',540,5,28,
    [3400,95,910,10.5,16,0,48,1.2], { hits:can('S'), pierce:.6, limit:1, cloak:{ after:3, where:'deep' }, arms:[
      arm('Tên lửa hành trình Kalibr','cruise','hull',[1106,16,10,2,.4],can('LXDC'),can('LXDC'),2,.45)] },
    'Rình dưới nước hạ tàu lớn bằng ngư lôi, phóng Kalibr đánh sâu vào đất liền.',
    ['Lặn','Ngừng bắn 3 giây thì lặn, chỉ sonar mới thấy và chỉ ngư lôi mới đánh trúng. Mỗi lần bắn lộ 2 giây.'],
    ['Kính Tiềm Vọng',`Khi lặn tầm nhìn giảm ${Math.round(100-PERISCOPE*100)}%. Nổi lên thì như cũ.`],
    ['Hố Đen Đại Dương','Sonar địch phát hiện ở tầm ngắn hơn 40%.'],
    ['Kalibr','Loạt 2 quả phóng thẳng đứng, truy đuổi xe, lính và công trình trong 16 ô.']),

  marine: troop('Thủy Quân Lục Chiến USMC','USMC','Bộ binh đội hình','ld',0,'burst','Súng trường XM7',52,1,7,
    [900,26,15.5,7.2,260,0,58,.8], {},
    'Giáp tốt, đi thành khối, tiến thẳng vào và giữ đất.',
    padding('B41'),
    ['Đội Hình Chiến Đấu','Có từ 3 lính USMC trong 2,5 ô thì mỗi lính giảm 15% sát thương nhận vào.']),
  javelin: troop('Xạ Thủ Javelin','Javelin','Lính chống tăng','ld',1,'rocket','Tên lửa FGM-148 Javelin',105,1,11,
    [910,26,780,10,7.35,0,48,.6], { mobile:false, brace:.5, lock:.7, pierce:.9, hits:GROUND, dead:1.8 },
    'Khóa mục tiêu rồi phóng tên lửa bay vòng cung, bổ xuống nóc xe tăng.',
    ['Đột Nóc','Tên lửa bám theo mục tiêu và đánh từ trên xuống: xuyên 90% giáp, bỏ qua giáp phản ứng nổ và giáp mặt trước. Bay qua vật cản. Mất dấu khi gặp màn khói.'],
    ['Điểm Mù','Không bắn được mục tiêu gần hơn 1,8 ô.']),
  seal: troop('Biệt Kích Navy SEAL','Navy SEAL','Biệt kích','ld',2,'burst','Tiểu liên Mk 18 giảm thanh',155,2,14,
    [1580,40,36,8,290,0,64,.5], { swim:.7, infrared:.5 },
    'Đi trước dò mìn, chỉ điểm mục tiêu cho cả đội, gài C4 phá công trình.',
    padding('B41'),
    ['Chỉ Thị Laser','Mục tiêu trúng đạn chịu thêm 15% sát thương từ mọi nguồn trong 4 giây.'],
    ['Thuốc Nổ C4','Mang 2 khối, 20 giây có thêm 1. Chạm nút rồi chọn xe hoặc công trình địch. Mỗi khối 1.500 sát thương, xuyên 40% giáp.'],
    ['Dò Mìn','Phát hiện và gỡ mìn, bộc phá trong 3 ô.'],
    ['Bơi Lặn','Bơi qua sông biển với 70% tốc độ. Đang bơi thì không bắn được.'],
    HEAT),
  jltv: troop('Xe Trinh Sát JLTV','JLTV','Xe trinh sát','ld',3,'burst','Pháo tự động 30 mm',165,2,13,
    [1480,40,33,8,200,0,72,1.2], { detect:5.5, pierce:.1, infrared:.5 },
    'Mắt thần của Liên Đoàn: soi rừng tìm lính ẩn và mìn cho cả đoàn.',
    ['Radar Mặt Đất','Phát hiện lính ẩn trong rừng, mìn và bộc phá trong 5,5 ô.'],
    HEAT),
  bradley: troop('Xe Chiến Đấu M2A4 Bradley','Bradley','Xe chiến đấu bộ binh','ld',4,'burst','Pháo tự động 25 mm Bushmaster',275,3,18,
    [2650,85,27.5,8.6,300,0,56,1.1], { pierce:.25 },
    'Pháo liên thanh dọn lính và xe nhẹ, lá chắn chủ động đỡ tên lửa vác vai.',
    ['Lá Chắn Iron Fist','Cứ 8 giây tự bắn rơi 1 tên lửa nhắm vào nó. Bị tắt khi đang choáng.']),
  abrams: troop('Siêu Tăng M1A2 AbramsX','AbramsX','Siêu tăng','ld',5,'cannon','Pháo nòng trơn 120 mm',470,5,26,
    [3900,139,1067,9.4,12,0,48,1.4], { front:.3, drag:.7, pierce:.55, hits:GROUND, lock:.15, arms:[arm('Súng máy điều khiển 12,7 mm','burst','ring',[13.5,8.8,240,.5,.1],ANY,can('LT'))] },
    'Giáp dày nhất chiến trường, mỗi phát pháo nặng gấp đôi xe khác. Chậm và xoay tháp ì ạch.',
    ['Giáp Mặt Trước','Giảm 30% sát thương từ cung 120° trước mũi xe.'],
    ['Nặng Nề','Khi khai hỏa chỉ còn 70% tốc độ chạy. Tháp pháo xoay chậm.']),
  laser: troop('Xe Phòng Không Laser M-SHORAD','M-SHORAD','Phòng không laser','ld',6,'laser','Tia laser 50 kW',250,3,17,
    [1700,42,37.5,12.5,300,0,54,.4], { hits:SKY, pierce:.3 },
    'Tia laser tức thời đốt cháy trực thăng, tiêm kích và UAV. Không bắn được mặt đất.',
    ['Đốt UAV','Ưu tiên bắn rơi UAV cảm tử đang lao tới trong tầm.'],
    ['Tia Tức Thời','Trúng ngay khi khai hỏa, không cần chờ đạn bay.']),
  himars: troop('Pháo Phản Lực M142 HIMARS','HIMARS','Pháo phản lực','ld',7,'salvo','Tên lửa dẫn đường GMLRS',370,4,23,
    [1750,40,1296,15,12,0,48,1.6], { mobile:false, brace:1.6, lock:.3, rounds:6, gap:.35, pierce:.2, hits:GROUND, dead:3.5 },
    'Trút cả giàn tên lửa GPS từ rất xa, phủ kín một vùng rộng quanh mục tiêu.',
    ['Mưa Tên Lửa','Loạt 6 quả rơi rải trong 2,5 ô quanh mục tiêu, càng đông quân càng thiệt hại nặng.'],
    ['Điểm Mù','Không bắn được mục tiêu gần hơn 3,5 ô.']),
  c4isr: troop('Xe Chỉ Huy Mạng Lưới C4ISR','C4ISR','Chỉ huy mạng lưới','ld',8,undefined,'',560,6,36,
    [2500,55,0,3.5,0,20,46,0], { detect:5, limit:1, aura:{ guard:.2, fury:.12 }, tags:{ count:3, extra:.25, hold:5, pause:7 } },
    'Không mang vũ khí. Drone soi đường và chỉ điểm mục tiêu, hào quang che chở cho cả đội hình đứng quanh xe.',
    ['Drone Hỗ Trợ Chiến Đấu','Drone bay theo xe, nhìn khắp phía từ trên cao, không bị rừng núi che. Nó tự đánh dấu 3 kẻ địch có DPS cao nhất trong tầm nhìn suốt 5 giây, công trình xếp sau cùng. Mục tiêu bị đánh dấu chịu thêm sát thương. Hết dấu thì 7 giây sau đánh dấu lại.'],
    ['Lá Chắn Bảo Vệ','Hào quang tỏa liên tục quanh xe. Lính, xe, tàu của mình trong hào quang và chính xe này chịu ít sát thương hơn, bắn mạnh hơn. Không che được không quân. Hào quang tắt khi xe bị tiêu diệt.']),
  eagle: troop('Xe Phóng Tên Lửa Dark Eagle','Dark Eagle','Tên lửa siêu vượt âm','ld',EXTRA,undefined,'Tên lửa siêu vượt âm LRHW',560,6,36,
    [2000,45,4500,38,1.2,9,34,3], { hits:GROUND, pierce:.5, limit:1, mobile:false, rounds:2, gap:2.5, launcher:{ erect:4, quick:4.7, long:8.4, span:38 } },
    'Đi chậm và không có súng tự vệ. Dựng hai ống phóng rồi bắn lần lượt hai tên lửa siêu vượt âm vào cùng một điểm cách tới 38 ô.',
    ['Tên Lửa Đạn Đạo','Bắn bằng tay: chạm Phóng, chọn điểm rồi khai hỏa. Đánh từ trên đầu xuống nên bỏ qua giáp phản ứng nổ, không gì chặn được. Trúng cả quân mình. Trọn sát thương gần tâm nổ, ra tới rìa còn một nửa.'],
    ['Hai Phát Liên Tiếp','Hai quả rời ống rồi rơi xuống cách nhau 2,5 giây, chia đều hỏa lực. Dựng bệ và bay nhanh hơn Scud-B, nhưng địch kịp tản ra trước quả thứ hai.'],
    ['Dựng Bệ Phóng','Phải đứng yên để dựng ống phóng, bắn xong lại hạ ống xuống mới đi được. Ra lệnh di chuyển lúc đang dựng thì hủy phát bắn, không mất lượt nạp.'],
    ['Đòn Bất Ngờ','Địch chỉ thấy vòng cảnh báo trong 3 giây cuối. Tên lửa bắn trúng thì xe lộ diện 2 giây, như mọi đơn vị khác.'],
    ['Chọn Một Trong Hai','Mỗi lúc chỉ có một xe đặc biệt bậc 3: xe này hoặc C4ISR.']),
  apache: troop('Trực Thăng AH-64E Apache','Apache','Trực thăng tấn công','ld',9,'rocket','Tên lửa AGM-114 Hellfire',340,4,21,
    [2250,42,290,9.2,22,0,108,1], { infrared:.5, hits:GROUND, pierce:.65, arms:[arm('Pháo xích 30 mm M230','burst','ring',[18,8.2,220,1.2,.15],ANY,can('LT'))] },
    'Săn xe tăng bằng Hellfire, pháo dưới mũi quay theo mục tiêu riêng để dọn lính.',
    ['Hellfire','Tên lửa dẫn đường xuyên 65% giáp.'],
    ['Pháo Dưới Mũi','Bắn độc lập với tên lửa, bắn được cả trực thăng.'],
    HEAT),
  f35: troop('Tiêm Kích Tàng Hình F-35A','F-35A','Tiêm kích tàng hình','ld',10,'plasma','Tên lửa AIM-120 AMRAAM',460,5,25,
    [2420,33,675,16.5,34,0,455,1], { rounds:4, gap:.35, hits:SKY, pierce:.2, arms:[arm('Bom lượn JDAM','bomb','hull',[1161,13,26,1.8,.4],GROUND,GROUND,2,.2)] },
    'Bắn trước từ xa rồi biến mất khỏi radar. Mỗi loạt tốn 5 năng lượng, bay 20 ô tốn 5. Hết thì tự về Xưởng Máy Bay.',
    ['Tàng Hình','Vũ khí phòng không địch chỉ khóa được trong 7 ô.'],
    ['Khoang Trong','Loạt 4 tên lửa AMRAAM diệt máy bay, hoặc loạt 2 bom JDAM đánh đất.']),
  ac130: troop('Pháo Đài Bay AC-130J Ghostrider','AC-130J','Pháo đài bay','ld',11,'cannon','Lựu pháo 105 mm',640,7,34,
    [4510,68,432,10.2,20,0,90,2.2], { hits:GROUND, pierce:.2, limit:1, arms:[arm('Pháo 30 mm GAU-23/A','burst','ring',[23,9.5,280,1.2,.15],GROUND,can('LX'))] },
    'Bay vòng quanh trận địa, hai tháp pháo dưới bụng xoay theo mục tiêu mà dội xuống.',
    ['Bay Vòng','Tự lượn vòng quanh mục tiêu, cả hai khẩu pháo bắn cùng lúc.'],
    ['Pháo Sáng','Cứ 6 giây thả mồi nhiệt vô hiệu 1 tên lửa. Không ngăn được đạn pháo.']),
  lcs: troop('Tàu Ven Bờ Independence','Independence','Tàu tuần duyên','ld',12,'naval','Pháo hạm 57 mm Mk 110',210,2,15,
    [1650,44,84,9.6,80,0,78,1], { detect:6.5, pierce:.2, arms:[arm('Ngư lôi nhẹ Mk 54','torpedo','hull',[238,8.5,14,.8,.5],can('S'))] },
    'Chạy nhanh, soi tàu ngầm và quét thủy lôi mở đường cho hạm đội.',
    ['Sonar','Phát hiện tàu ngầm và quân ẩn trong 6,5 ô (Kilo 3,9 ô), tự phá thủy lôi trong tầm.'],
    ['Ngư Lôi Mk 54','Tự phóng vào tàu ngầm và tàu nổi.']),
  burke: troop('Tàu Khu Trục Arleigh Burke','Arleigh Burke','Khu trục hạm Aegis','ld',13,'naval','Pháo 127 mm',510,5,28,
    [4400,125,448,11.5,32,0,54,1.5], { hits:GROUND, pierce:.35, detect:4, arms:[
      arm('Tên lửa phòng không SM-2','rocket','hull',[672,12,14,1,.2],SKY,SKY,4,.3),
      arm('Ngư lôi chống ngầm Mk 54','torpedo','hull',[364,10,15,1,.5],can('S'))] },
    'Trụ cột hạm đội: pháo nã bờ, tên lửa che trời, ngư lôi săn tàu ngầm.',
    ['Aegis','Cứ 6 giây bắn rơi 1 tên lửa bay tới hạm đội trong 3 ô.'],
    ['Ba Vũ Khí','Pháo, loạt 4 tên lửa SM-2 và ngư lôi Mk 54 chọn mục tiêu và bắn độc lập.']),
  zumwalt: troop('Chiến Hạm Zumwalt DDG-1000','Zumwalt','Chiến hạm tàng hình','ld',14,'pulse','Pháo điện từ Railgun',720,7,36,
    [5200,150,756,15.5,18,0,50,1.5], { hits:GROUND, pierce:.7, drag:.6, dead:3.5, limit:1, arms:[arm('Pháo 30 mm Mk 46','burst','ring',[22.5,9,280,.8,.15],ANY,can('LT'))] },
    'Railgun bắn xuyên cả hàng mục tiêu từ 15,5 ô. Gần như vô hình trên radar.',
    ['Xuyên Hàng','Viên đạn siêu thanh đi xuyên mọi thứ trên đường bay, mục tiêu phía sau chịu 60% sát thương.'],
    ['Tàng Hình','Tên lửa địch chỉ khóa được từ 75% tầm bắn.'],
    ['Điểm Mù','Railgun không bắn được mục tiêu gần hơn 3,5 ô. Không thấy tàu ngầm.']),

  lab: work('Viện Nghiên Cứu', 2, 3.4, 4600, 30, 6, 'Nơi giữ bản vẽ và mẫu thử.'),
  radar: work('Trạm Radar', 2, 4.8, 3400, 22, 9, 'Con mắt nhìn khắp vùng.'),
  depot: work('Kho Đạn', 2, 2.6, 2700, 18, 5, 'Nổ tung khi bị phá, cuốn theo mọi thứ đứng gần.'),
  reactor: work('Lò Phản Ứng', 3, 5, 7200, 42, 6, 'Nguồn điện của cả vùng. Tường dày, lâu sập.'),
  prison: work('Trại Giam', 2, 3.4, 5000, 40, 6, 'Có người bên trong, không ai được bắn vào. Hạ hết lính gác thì cửa mở.'),
  clinic: work('Trạm Xá', 2, 2.8, 5200, 34, 6, 'Chỗ cho người bị thương. Mất là không dựng lại được.'),
  ward: work('Máy Phát Khiên', 2, 4.6, 5400, 40, 6, 'Còn đứng thì Trung Tâm Chỉ Huy không trầy một vết.'),
  captive: crew('Con Tin', 0, 1, 1.5, .47, 900, 12, 5, 62, 60, 'Không có súng. Tự tìm đường về phía quân nhà.'),
  truck: crew('Xe Tải', 1, 2, 1.7, .95, 2400, 28, 5, 42, 260, 'Chạy theo tuyến định sẵn, tự dừng khi thấy địch phía trước.'),
  marshal: crew('Xe Chỉ Huy', 2, 3, 2.3, 1, 4200, 46, 8, 46, 900, 'Chở người ra lệnh. Không có súng, chỉ có lính hộ vệ.'),
  freighter: crew('Tàu Hàng', SHIP, 2, 2.4, 1.6, 3600, 30, 6, 36, 420, 'Chạy theo luồng định sẵn, tự dừng khi thấy địch phía trước.'),
};
// What either army calls its own.
const TITLES: Partial<Record<Kind, Record<Faction, string>>> = {
  lab: { kc:'Xưởng Chế Tạo Bí Mật', ld:'Viện Nghiên Cứu' }, radar: { kc:'Đài Phát Thanh', ld:'Trạm Radar' }, depot: { kc:'Hầm Đạn', ld:'Kho Đạn' },
  reactor: { kc:'Nhà Máy Nhiên Liệu', ld:'Lò Phản Ứng' }, prison: { kc:'Trại Giữ Người', ld:'Trại Giam' }, clinic: { kc:'Trạm Xá', ld:'Bệnh Viện Dã Chiến' },
  captive: { kc:'Dân Làng', ld:'Kỹ Sư' }, marshal: { kc:'Xe Chỉ Huy', ld:'Xe Chỉ Huy' }, truck: { kc:'Xe Tải', ld:'Xe Vận Tải' },
};

export function nameOf(k: Kind, f: Faction) {
  if (k === 'tower') return TOWERS[f].name;
  if (k === 'super') return f === 'kc' ? 'Bệ Phóng Hạt Nhân' : 'Hệ Thống Không Gian';
  return TITLES[k]?.[f] ?? SPECS[k].name;
}
// What fits on a button.
export const shortOf = (k: Kind, f: Faction) => SPECS[k].producer ? SPECS[k].short : nameOf(k,f);
// Units and buildings that can do nothing but fire at aircraft.
// Big machines take twice as long as the rest to lay a gun or a launcher.
export const HEAVY: ReadonlySet<Kind> = new Set<Kind>(['xcb01','t90','shilka','pth152','jammer','scud','eagle','mi171','vuc2','gepard','kilo',
  'bradley','abrams','laser','himars','c4isr','ac130','lcs','burke','zumwalt','bunker','sam','bastion']);
// How fast a barrel or a launcher goes up, in radians per second. It comes down
// again exactly as slowly.
export const hoist = (k: Kind) => HEAVY.has(k) ? .85 : 1.5;
export const isAA = (k: Kind) => k === 'shilka' || k === 'laser' || k === 'sam';
// Built on the water, wherever the zone of a base or a yard reaches it.
export const seaborne = (k: Kind) => k === 'shipyard' || k === 'bastion';
export const isShip = (k: Kind) => SPECS[k].group === SHIP;
export const afloat = (k: Kind) => isShip(k) || seaborne(k);
// How much larger than life soldiers and vehicles are drawn when the camera,
// which shows `scale` pixels a metre, is far away. What they fire grows along.
export const stature = (k: Kind, scale: number) => SPECS[k].group === 0 ? clamp(17/scale,1.1,1.62) :
  SPECS[k].speed && !SPECS[k].air && !isShip(k) ? clamp(13/scale,1,1.19) : 1;
export const altitude = (k: Kind) => SPECS[k].group === 4 ? 4.6 : SPECS[k].air ? 3.25 : 0;

// Half-extents in world units, measured from the centre of the map.
// Goes on the address of every picture and model, so that a new edition of
// the art never mixes with what a browser still holds of the last one.
export const ART = '?v=34';
export const X = 230;
export const Z = 114;
export const SITE_RADIUS = world(3);
export const SITE_INCOME = 250;
export const CAPTURE_TIME = 5;
export const SITE_SIGHT = world(6);
export const STRIKE_WARNING = 10;
// The building stands empty. Every shot of it is ordered like a unit, and
// ties up part of the army until it has gone off.
export const WARHEAD = { cost: 2000, qs: 50, name: { kc: 'Tên Lửa Hạt Nhân', ld: 'Vệ Tinh Tấn Công' } } as const;
export const LAUNCH_TIME = 5;
// The tip of the missile as it stands in its silo, and its engines.
export const NOSE = 9.1, BELLS = .86;
export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
export const dist2 = (a: Point, b: Point) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2;
// A hull that points somewhere. Its box is given as half its width and length.
export type Hull = Point & { yaw: number; box: { width: number; length: number; bound: number } };
// Whether a point lies under it, or that close to it.
export const covers = (a: Hull, p: Point, gap = 0) => {
  const sin = Math.sin(a.yaw), cos = Math.cos(a.yaw), dx = p.x-a.x, dz = p.z-a.z;
  return Math.abs(dx*cos-dz*sin) < a.box.width+gap && Math.abs(dx*sin+dz*cos) < a.box.length+gap;
};
export const heading = (a: Point, b: Point) => Math.atan2(b.x - a.x, b.z - a.z);
export const shortTurn = (delta: number) => Math.atan2(Math.sin(delta), Math.cos(delta));
// What is left of something: 9s, 32s, 1:05.
export const brief = (n: number) => { const s = Math.max(0,Math.ceil(n-.001)); return s < 60 ? s + 's' : Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
export const timer = (n: number) => Math.floor(n / 60).toString().padStart(2, '0') + ':' + Math.floor(n % 60).toString().padStart(2, '0');
