import { CHARGES, clamp, LINEUP, SPECS, WARHEAD, X, Z, world, type Base, type Point, type Profile, type Unit } from './arsenal';
import { bringHome, canCease, canCommand, sallied, waiting } from './aviation';
import { answers, loadCall, storeCall, type Arm } from './callup';
import { cast, loaded, skillRadius } from './combat';
import { alive, aloft, Battle, elevation, canHit, productionLeft, ready, seenBy, upgradeOf, type Setup, type StopOrder, type Actor } from './battle';
import { goalText } from './campaign';
import { snapBuilding } from './construction';
import { level } from './ballistic';
import { abandon, besiege, charged, deployed, poised, type Flight } from './launcher';
import { PLACES, mayPatrol, patrol } from './patrol';
import { hidden, targetsOf } from './rules';
import { View, COS, SIN, keepZoom, lastZoom } from './view';
import { poseOf } from './warhead';
import type { AudioBus } from './audio';
import { Sightings } from './sightings';
import { freeze, storeMatch, type Saved } from './snapshot';

type Mode = 'box' | 'rally' | 'global' | 'skill' | 'mine' | 'patrol' | null;
type Menu = 'build' | 'upgrade' | 'train';
type Cursor = { x: number; y: number };
const DOUBLE_TAP_MS = 340, CALL_TWICE_MS = 400;
// Seconds without another place after which a round is settled.
const SETTLE = 1;
export const GROUPS = 4;
// How long a finger rests on the map before it draws a box, and how long it
// may take to still count as a tap.
const BOX_HOLD_MS = 350, SLOW_TAP_MS = 650;
// How long the camera stays drawn back over the ruins of a superweapon.
const AFTERMATH = 4;
export type Placement = { kind: Base; spec: Profile; point: Point };

export class Commander {
  readonly b: Battle;
  readonly view = new View();
  selected: Actor[] = [];
  aimPoint: Point | null = null;

  private quickCaster: Actor | null = null;
  get caster() {
    const available = (a: Actor) => !a.side && !a.noFire && a.stance !== 'silent' &&
      (loaded(a) || charged(a));
    if (this.quickCaster) return available(this.quickCaster) ? this.quickCaster : undefined;
    return this.selected.find(available);
  }

  quickSkill(a: Actor) {
    if (this.mode === 'skill' && this.caster === a) { this.cancel(); return; }
    this.resetTools();
    this.quickCaster = a;
    if (this.caster) this.mode = 'skill';
    else this.quickCaster = null;
    this.refresh();
  }

  private aim(p: Point) {
    const a = this.caster;
    if (a && !this.b.charted(p)) {
      this.aimPoint = null;
      this.b.notify('Chưa thể ngắm vào sương đen • Hãy trinh sát trước');
    } else if (a?.spec.launcher && (a.x-p.x)**2+(a.z-p.z)**2 > a.spec.range**2) {
      this.aimPoint = null;
      this.b.notify('Ngoài tầm bắn • Hãy đưa xe tới gần hơn');
    } else this.aimPoint = p;
  }

  // Where the superweapon or the missile would hit if it was fired now.
  get strike() {
    const a = this.mode === 'skill' ? this.caster : undefined, p = this.aimPoint;
    if (!a || !p) return null;
    const radius = skillRadius(a);
    // Troops of the player's own under a ballistic missile get no mercy.
    const foul = !!a.spec.launcher && this.b.actors.some(u => !u.side && alive(u) && !aloft(u) && (u.x-p.x)**2+(u.z-p.z)**2 < (radius+u.radius)**2);
    return { x:p.x, z:p.z, radius, foul };
  }

  activate() {
    const a = this.caster;
    if (!a || !this.aimPoint) return;
    const truck = a.spec.launcher, error = truck ? besiege(this.b,a,this.aimPoint) : cast(this.b,a,this.aimPoint);
    if (error) this.b.notify(error);
    else {
      this.resetTools();
      if (truck) this.audio.ping();
    }
    this.refresh();
  }
  // Folds the launcher again as long as nothing has left it.
  callOff(a: Actor) {
    abandon(a);
    this.b.notify('Đã hủy phóng • Không mất lượt nạp');
    this.refresh();
  }
  mode: Mode = null;

  // Those among the selected troops who carry charges, and how many are left.
  get sappers() { return this.selected.filter(a => CHARGES[a.kind] && !a.side && alive(a)); }
  get minesLeft() { return this.sappers.reduce((n,a) => n+a.mines-a.digs.length,0); }

  toggleMines() {
    if (this.mode !== 'mine' && !this.sappers.some(a => a.mines > 0)) { this.b.notify('Đã hết, đang nạp thêm'); this.refresh(); return; }
    this.setMode('mine');
  }

  // What to touch while charges are being placed.
  get chargeHint() {
    const kinds = new Set(this.sappers.map(a => a.kind)), left = ' · còn ' + this.minesLeft;
    return (kinds.has('sapper') ? 'Chạm xe, công trình địch, bãi đất hoặc tảng đá để đặt Bộc Phá' : kinds.has('seal') ? 'Chạm xe, công trình địch hoặc tảng đá để đặt C4' : 'Chạm mặt nước để thả Thủy Lôi')+left;
  }

  // Transport helicopters among them.
  get ferries() { return this.selected.filter(a => a.kind === 'mi171' && !a.side && alive(a)); }
  ferry() {
    // All of them do the same: get everybody off, or call men over.
    const {ferries} = this, full = ferries.filter(a => a.cargo.length);
    let error = '';
    for (const a of full.length ? full : ferries) error = this.b.ferry(a) || error;
    if (error) this.b.notify(error); else this.audio.ping();
    this.refresh();
  }

  private lay(p: Point, on: Actor | null) {
    const {b} = this, crew = this.sappers;
    // Touching a marked spot again takes it off the list.
    for (const a of crew) {
      const i = a.digs.findIndex(q => (q.x-p.x)**2+(q.z-p.z)**2 < 1.6**2);
      if (i < 0) continue;
      a.digs.splice(i,1);
      if (!i) { a.digging = 0; a.order = a.next = null; }
      this.audio.ping();
      this.refresh();
      return;
    }
    const error = b.charge(crew,p,on);
    if (error) b.notify(error);
    else this.audio.ping();
    if (!this.minesLeft) this.mode = null;
    this.refresh();
  }
  // The round that is being laid out, place by place, and how long the last of
  // them still waits for the next one.
  sketch: { points: Point[]; left: number } | null = null;
  get patrollers() { return this.selected.filter(mayPatrol); }
  planRound() {
    this.setMode('patrol');
    if (this.mode === 'patrol') this.sketch = { points:[], left:0 };
  }
  private plot(p: Point) {
    const sketch = this.sketch!, {points} = sketch, last = points[points.length-1];
    // A finger that bounces is not another place.
    if (last && Math.hypot(last.x-p.x,last.z-p.z) < world(.8)) return;
    points.push({ x:p.x, z:p.z });
    sketch.left = SETTLE;
    this.audio.ping();
    if (points.length === PLACES) this.setOut();
    this.refresh();
  }
  // Off they go. Nobody stays selected, so that a touch which comes too late
  // does not turn into an order that ends the round.
  private setOut() {
    const {points} = this.sketch!, units = this.patrollers;
    this.resetTools();
    this.selected = [];
    this.inHand = null;
    if (patrol(this.b,units,points)) this.audio.ping();
    this.refresh();
  }
  buildTab = 0;
  menu: Menu | null = null;
  // Numbered squads the player saved. Nobody serves in two of them at once.
  readonly groups: Actor[][] = Array.from({length:GROUPS},() => []);
  // The squad whose slot the present selection comes from, if it does.
  inHand: number | null = null;
  // The squad that takes in whoever the next box is drawn round.
  filling: number | null = null;
  // Where the camera is easing to. Any hand on the map takes over.
  private glide: Point | null = null;
  // The silo whose missile, or the missile of a truck, the camera flies along with. To show all of the
  // blast it draws back as far as it can, and some time after the impact it
  // returns to where the player had it. Whoever zooms by hand has the last word.
  chased: Actor | Flight | null = null;
  private wide: { home: number; until: number } | null = null;
  // Keeps floating menus pinned to the ground between HUD refreshes.
  pin: (() => void) | null = null;
  placement: Placement | null = null;
  private placementHold?: number;
  private boxHold?: number;
  private longPressed = false;
  private pressedAt = 0;

  private cancelHold() {
    if (this.boxHold != null) window.clearTimeout(this.boxHold);
    this.boxHold = undefined;
  }

  private holdForBox() {
    this.cancelHold();
    this.boxHold = window.setTimeout(() => {
      this.boxHold = undefined;
      if (this.paused || this.dragged || this.pinched || this.touches.size !== 1 ||
          this.placement || this.menu || this.mode) return;
      this.pressedEnemy = null;
      this.holding = this.longPressed = true;
      this.mode = 'box';
      this.audio.ping();
      this.refresh();
    },BOX_HOLD_MS);
  }
  private grip: { offset: Point; cursor: Cursor } | null = null;
  box: { start: Cursor; end: Cursor } | null = null;
  marker: (Point & { at: number; attack: boolean }) | null = null;
  // Who the dashed line of each order starts from.
  readonly leads = new Map<string | Actor,Actor>();
  // When each target was pointed out, for the sight that closes in on it.
  readonly called = new WeakMap<Actor,number>();
  rallied = -9;
  readonly sightings = new Sightings();
  paused = true;
  private previousTap: { at: number; cursor: Cursor; unit: Actor | null } | null = null;

  private forgetTap() { this.previousTap = null; }
  private touches = new Map<number, Cursor>();
  private start: Cursor | null = null;
  private pressedEnemy: Actor | null = null;
  private dragged = false;
  private pinched = false;
  private pinch = 0;
  private origin: Point = { x: 0, z: 0 };
  private zoom = 1;
  private adding = false;
  private right = false;
  private holding = false;

  constructor(private audio: AudioBus, readonly refresh: () => void, setup: Setup, saved?: Saved) {
    this.b = new Battle(setup,saved?.battle);
    const {field} = this.b;
    if (field.mounds.length || field.dykes.length) this.view.relief = (x,z) => field.height(x,z);
    if (saved) {
      const {x,z,zoom} = saved.view;
      Object.assign(this.view,{x,z,zoom});
      // Older matches may have somebody in several squads. The first one keeps them.
      saved.groups.slice(0,GROUPS).forEach((ids,i) => { this.groups[i] = this.b.actors.filter(a => ids.includes(a.id) && !this.groups.some(g => g.includes(a))); });
    } else {
      const {homes} = this.b.field;
      this.view.zoom = lastZoom() ?? this.view.zoom;
      this.view.x = homes[0].x+5*this.b.field.facing(0);
      this.view.z = homes[0].z;
    }
  }

  save() {
    const {b,view} = this;
    if (b.winner != null) return false;
    return storeMatch({ battle:freeze(b), view:{x:view.x,z:view.z,zoom:this.wide?.home ?? view.zoom}, groups:this.groups.map(g => g.map(a => a.id)) });
  }

  saveGroup(i: number) {
    if (!this.army) return;
    this.enroll(i,this.selected);
    this.inHand = i;
    this.audio.ping();
    this.refresh();
  }

  // First tap selects the squad and a second one brings the camera to it: to
  // whoever stands closest to the middle of them all. While another squad waits
  // for more, all of this one join it.
  callGroup(i: number) {
    const group = this.groups[i];
    if (this.filling != null && this.filling !== i) {
      if (group.length) this.recruit(group); else this.cancel();
      return;
    }
    if (!group.length) { this.saveGroup(i); return; }
    const again = this.army && group.length === this.selected.length && group.every(a => this.selected.includes(a));
    if (!again) { this.select([...group]); this.inHand = i; return; }
    const n = group.length, x = group.reduce((sum,a) => sum+a.x,0)/n, z = group.reduce((sum,a) => sum+a.z,0)/n;
    this.look(group.reduce((best,a) => (a.x-x)**2+(a.z-z)**2 < (best.x-x)**2+(best.z-z)**2 ? a : best));
  }

  // The plus of a squad. Troops at hand that are not in it yet join at once.
  // With nobody new selected it waits for a box round the ones it should take,
  // and also while the player leads another squad: that one is not meant to
  // disappear into this one, unless its slot is touched as well.
  expandGroup(i: number) {
    if (this.filling === i) { this.cancel(); return; }
    const fresh = this.army && (this.inHand == null || this.inHand === i) ? this.selected.filter(a => !this.groups[i].includes(a)) : [];
    if (fresh.length) this.enroll(i,fresh);
    else {
      this.resetTools();
      this.mode = 'box';
      this.filling = i;
    }
    this.audio.ping();
    this.refresh();
  }
  // Whoever joins a squad leaves their old one.
  private enroll(i: number, units: readonly Actor[]) {
    const joining = new Set(units);
    for (let j=0;j<GROUPS;j++) if (j !== i && this.groups[j].some(a => joining.has(a))) this.groups[j] = this.groups[j].filter(a => !joining.has(a));
    this.groups[i] = [...new Set([...this.groups[i],...units])];
  }
  dropGroup(i: number) {
    this.groups[i] = [];
    if (this.inHand === i) this.inHand = null;
    if (this.filling === i) this.resetTools();
    this.audio.ping();
    this.refresh();
  }
  swapGroups(i: number, j: number) {
    [this.groups[i],this.groups[j]] = [this.groups[j],this.groups[i]];
    if (this.inHand === i || this.inHand === j) this.inHand = this.inHand === i ? j : i;
    if (this.filling != null) this.resetTools();
    this.audio.ping();
    this.refresh();
  }

  // Show the objective in words and bring its next place into view.
  private tourAt = 0;
  tour() {
    this.b.notify(this.b.secured ? 'Đã thắng · Còn '+this.b.works.length+' công trình địch' : goalText(this.b.goal)+(hidden(this.b) ? ' · Hãy trinh sát để tìm vị trí' : ''),3);
    const all = targetsOf(this.b), some = all.filter(t => !t.done), open = some.length ? some : all;
    if (open.length) this.look(open[this.tourAt++ % open.length]);
    this.refresh();
  }

  // Leave space around a building for the menu that opens there.
  private makeRoom(a: Actor) {
    const v = this.view, x = v.screenX(a.x), y = v.screenY(a.z);
    // Upright the menu spans the screen, between the map and the bottom bar.
    // Otherwise its plate has to stay clear of the numbers along the top edge.
    const {spec} = a, half = clamp((2*spec.radius*SIN+spec.height*COS)*v.scale*.86,64,150)/2;
    const [side,top,bottom] = v.upright ? [v.width*.48,Math.min(320,v.height*.42),Math.min(230,v.height*.36)] :
      [Math.min(190,v.width*.3),Math.min(half+(a.kind === 'hq' ? 152 : 120),v.height*.56),Math.min(170,v.height*.42)];
    const dx = x-clamp(x,side,v.width-side), dy = y-clamp(y,top,Math.max(top,v.height-bottom));
    if (dx || dy) this.look({ x:v.x+dx/v.scale, z:v.z+dy/(v.scale*SIN) });
  }

  look(p: Point) { this.chased = null; this.glide = { x:p.x, z:p.z }; }

  // Ride along with a missile from its silo or its truck to where it hits.
  chase(a: Actor | Flight) {
    this.chased = this.chased === a ? null : a;
    if (this.chased) this.wide = { home:this.wide?.home ?? this.view.zoom, until:Infinity };
    else if (this.wide) this.wide.until = 0;
    this.refresh();
  }
  // The player has set the zoom by hand, which is the one to remember.
  private zoomed() {
    this.wide = null;
    keepZoom(this.view.zoom);
  }

  // The device was turned. Drop any half-made gesture and keep what the
  // player was working on inside the reshaped view.
  turned() {
    this.clearGesture();
    if (this.placement) this.look(this.placement.point);
    else if (this.base && !this.inspection) this.makeRoom(this.base);
    this.refresh();
  }

  // Everything on order across all workshops, soonest first.
  get orders() {
    return this.b.actors.filter(a => !a.side && a.queue.length).sort((a,b) => productionLeft(a)-productionLeft(b));
  }

  demolish(a: Actor) {
    const refund = this.b.salvage(a), error = this.b.demolish(a);
    this.b.notify(error || 'Đã phá dỡ • +' + refund);
    this.cleanup();
    this.refresh();
  }

  get base() {
    const a = this.selected[0];
    return a && !a.spec.speed ? a : null;
  }

  get inspection() { return this.selected[0]?.side ? this.selected[0] : null; }
  get army() { return this.selected.length > 0 && !this.base && !this.inspection; }

  resetTools() {
    this.forgetTap();
    this.releasePreview();
    this.cancelHold();
    this.quickCaster = null;
    this.aimPoint = null;
    this.filling = null;
    this.sketch = null;
    this.mode = this.menu = this.placement = this.box = null;
  }

  cleanup() {
    for (let i=0;i<GROUPS;i++) if (this.groups[i].some(a => !alive(a))) this.groups[i] = this.groups[i].filter(alive);
    if (this.mode === 'skill' && (!this.caster || !alive(this.caster)) || this.filling != null && !this.groups[this.filling].length) this.resetTools();
    if (this.mode === 'mine' && !this.sappers.some(a => a.mines > 0)) this.mode = null;
    if (this.inspection && !seenBy(this.inspection,0)) this.selected = [];
    const here = (a: Actor) => alive(a) && !a.aboard;
    if (!this.selected.every(here)) {
      this.selected = this.selected.filter(here);
      if (!this.selected.length && !this.quickCaster && !this.menu) this.resetTools();
    }
  }

  cancel() {
    this.forgetTap();
    if (this.menu || this.placement || this.mode) this.resetTools();
    else this.selected = [];
    this.refresh();
  }

  select(group: Actor[], center = false) {
    this.resetTools();
    this.selected = group.filter(a => !a.aboard);
    this.inHand = this.rung = this.spared = null;
    if (center && group.length) {
      this.look(group[0]);
    } else if (this.base && !this.inspection) this.makeRoom(this.base);
    this.audio.ping();
    this.refresh();
  }

  // Which arms answer when the player calls for everyone.
  call = loadCall();
  setCall(on: Set<Arm>) {
    this.call = on;
    return storeCall(on);
  }
  // Whether anything here turns out troops that could be sent somewhere.
  get gathers() { return this.b.actors.some(a => !a.side && a.spec.production > 0 && alive(a)); }
  // How many of the force on the map would answer each call.
  get muster() {
    const count = { all:0, foot:0, armor:0, elite:0, heli:0, jet:0, ship:0 }, arms = ['foot','armor','elite','heli','jet','ship'] as const;
    for (const a of this.b.actors) if (!a.side && alive(a)) {
      if (answers(a,this.call)) count.all++;
      for (const arm of arms) if (answers(a,this.call,arm)) count[arm]++;
    }
    return count;
  }

  // Called twice in a row, whoever is on his rounds is left out. The first
  // touch selects at once, and the bar it came from stays for the second.
  private rung: { arm?: Arm; touch: number; at: number; bar: boolean } | null = null;
  private spared: Arm | 'all' | null = null;
  private get ringing() { return !!this.rung && performance.now()-this.rung.at < CALL_TWICE_MS; }
  get barStays() { return this.ringing && this.rung!.bar; }
  get spares() { return this.army || this.ringing ? this.spared : null; }
  // `at` is when the finger came down on it, which on a slow device may be a
  // while before anybody gets to know.
  all(arm?: Arm, at = performance.now()) {
    const {rung} = this, again = !!rung && rung.arm === arm && at-rung.touch < CALL_TWICE_MS, bar = this.ringing ? rung!.bar : !this.army;
    const own = this.b.actors.filter(a => !a.side && a.spec.speed && alive(a));
    const called = own.filter(a => answers(a,this.call,arm)), group = again ? called.filter(a => !a.duty) : called;
    if (!group.length) this.b.notify(!own.length ? 'Hãy sản xuất quân trước' : called.length ? 'Tất cả đang tuần tra' : 'Các nhóm quân đang có đã tắt trong Cài đặt chọn Tất Cả');
    this.select(group);
    this.rung = { arm, touch:at, at:performance.now(), bar };
    if (again) this.spared = arm ?? 'all';
    window.setTimeout(this.refresh,CALL_TWICE_MS+20);
  }

  // Those of them the player is looking at. Rendering includes an overscan
  // margin, so this goes by the projected position.
  onScreen(a: Actor) {
    const v = this.view, x = v.screenX(a.x), y = v.screenY(a.z,elevation(a)+a.spec.height*.43);
    return x >= 0 && x < v.width && y >= 0 && y < v.height;
  }
  here() {
    const near = this.b.actors.filter(a => !a.side && a.spec.speed && alive(a) && this.onScreen(a));
    const group = near.filter(a => answers(a,this.call));
    if (group.length) this.select(group);
    else {
      this.b.notify(near.length ? 'Các nhóm quân ở đây đã tắt trong Cài đặt chọn Tất Cả' : 'Không có quân trong màn hình');
      this.refresh();
    }
  }

  // Fighters on their stands, fuelled and ready to go.
  get jets() { return this.b.actors.filter(a => !a.side && a.spec.group === 4 && waiting(a)); }
  // Each touch adds a fighter to the flight or takes it out again.
  pickJet(a: Actor) {
    const flight = this.army && this.selected.every(u => u.spec.group === 4) ? this.selected : [];
    const next = flight.includes(a) ? flight.filter(u => u !== a) : [...flight,a];
    this.select(next);
    if (next.length) this.b.notify('Chạm nơi đến hoặc mục tiêu để cất cánh',2.4);
  }
  get aloft() { return this.selected.filter(a => !a.side && sallied(a)); }
  recall() {
    const n = this.selected.filter(bringHome).length;
    if (!n) return;
    this.marker = null;
    this.b.notify(n+' tiêm kích quay về xưởng');
    this.audio.ping();
    this.refresh();
  }

  // Everything some workshop is able to turn out right now.
  get trainees() {
    const shops = this.b.actors.filter(a => !a.side && a.spec.production && ready(a)), level = this.b.hqs[0]?.tier ?? 0;
    return LINEUP[this.b.factions[0]].filter(k => SPECS[k].hq <= level && shops.some(a => a.kind === SPECS[k].producer && a.tier >= SPECS[k].tier));
  }
  // The one that would have it done first.
  workshopFor(kind: Unit) {
    const s = SPECS[kind], wait = (a: Actor) => (this.b.trainError(0,kind,a) ? 1e6 : 0)+a.upgrading*1.01+
      a.queue.reduce((n,k) => n+SPECS[k].seconds,0)-a.production;
    return this.b.actors.filter(a => !a.side && ready(a) && a.kind === s.producer && a.tier >= s.tier).sort((a,b) => wait(a)-wait(b))[0];
  }
  enlist(kind: Unit) {
    const shop = this.workshopFor(kind);
    if (shop) this.train(kind,shop);
  }
  // The superweapon that takes the next order for a shot.
  get silo() { return this.b.actors.find(a => !a.side && a.kind === 'super' && ready(a) && !a.dark) ?? this.b.actors.find(a => !a.side && a.kind === 'super' && ready(a)); }
  arm() {
    const a = this.silo;
    if (!a) return;
    const error = this.b.arm(a);
    if (error) this.b.notify(error === 'Không đủ quân số' ? 'Cần ' + WARHEAD.qs + ' QS trống' : error,1.6);
    else { this.audio.ping(); this.b.notify('Đang nạp ' + WARHEAD.name[a.faction]); }
    this.refresh();
  }
  unload(a = this.silo) {
    if (a && this.b.unload(a)) { this.audio.ping(); this.b.notify(`Đã hủy nạp • Hoàn ${WARHEAD.cost} tiếp tế, ${WARHEAD.qs} QS`); }
    this.refresh();
  }
  // Takes back the last one ordered, from the longest line.
  dismiss(kind: Unit) {
    const shop = this.b.actors.filter(a => !a.side && a.queue.includes(kind)).sort((a,b) => b.queue.length-a.queue.length)[0];
    if (!shop) return;
    this.b.cancel(shop,shop.queue.lastIndexOf(kind));
    this.audio.ping();
    this.refresh();
  }

  home() {
    const a = this.b.hqs[0] ?? this.b.actors.find(a => !a.side && a.spec.gun);
    if (a) this.select([a],true);
  }

  setMode(mode: Mode) {
    const old = this.mode;
    this.resetTools();
    this.mode = old === mode ? null : mode;
    this.refresh();
  }

  toggle(menu: Menu) {
    const open = this.menu === menu;
    this.resetTools();
    this.selected = [];
    this.menu = open ? null : menu;
    this.refresh();
  }

  // Buildings with a level to go. Work in progress comes first, then what
  // can be started right now, cheapest first.
  get upgrades() {
    const rank = (a: Actor) => a.upgrading ? 0 : this.b.upgradeError(a) ? 2 : 1;
    return this.b.actors.filter(a => !a.side && ready(a) && upgradeOf(a))
      .sort((a,b) => rank(a)-rank(b) || upgradeOf(a)![0]-upgradeOf(b)![0] || a.id-b.id);
  }

  plan(kind: Base) {
    this.resetTools();
    const v = this.view;
    const point = this.b.grid.suggest(kind,v.ground(v.width/2,v.height*.44));
    this.placement = { kind, spec:this.b.blueprint(kind), point };
    // Preserve the view when planning at the edge of a new yard's coverage.
    const padding = Math.min(v.width*.25, this.placement.spec.radius*v.scale + 14);
    if (v.screenX(point.x) < padding || v.screenX(point.x) > v.width-padding ||
        v.screenY(point.z) < padding || v.screenY(point.z) > v.height*.7)
      v.pan(point.x,point.z + v.height*.06/(v.scale*SIN));
    this.refresh();
  }

  private releasePreview() {
    if (this.placementHold != null) window.clearTimeout(this.placementHold);
    this.placementHold = undefined;
    this.grip = null;
  }

  private grabPreview(cursor: Cursor) {
    const plan = this.placement!;
    const p = this.view.ground(cursor.x,cursor.y);
    const dx = plan.point.x-p.x, dz = plan.point.z-p.z;
    // A roof projects above its foundation in the tilted camera.
    const { radius, height } = plan.spec;
    if (Math.abs(dx) <= radius && dz >= -radius && dz <= radius + height*COS/SIN) {
      // Preserve the point the player grabbed on the building.
      this.grip = {offset:{x:dx,z:dz},cursor};
    } else {
      // A quick drag on empty ground pans as usual. Holding first picks up
      // the preview instead, even if its old position is now off screen.
      this.placementHold = window.setTimeout(() => {
        this.placementHold = undefined;
        if (this.placement !== plan || this.paused || this.dragged || this.touches.size !== 1) return;
        this.grip = {offset:{x:0,z:0},cursor};
        this.dragged = true;
        this.movePreview(cursor);
        this.refresh();
      },200);
    }
  }

  private movePreview(cursor: Cursor) {
    if (!this.placement || !this.grip) return;
    this.grip.cursor = cursor;
    const p = this.view.ground(cursor.x,cursor.y);
    p.x += this.grip.offset.x;
    p.z += this.grip.offset.z;
    this.placement.point = snapBuilding(this.placement.kind,p);
  }

  private ride = level();
  // Camera easing and edge scrolling, once per frame.
  drive(dt: number) {
    const {sketch} = this;
    // A finger that is coming down on the next place is in time.
    if (sketch?.points.length && !this.paused && !(this.touches.size && !this.dragged && !this.pinched) && (sketch.left -= dt) <= 0) this.setOut();
    const v = this.view, silo = this.chased;
    if (silo) {
      const pushed = this.dragged && this.touches.size === 1, lead = clamp(v.width/v.scale*.14,2,8);
      if (!pushed && 'tx' in silo && this.b.time < silo.end) {
        const p = poised(silo,this.b.time,1,this.ride);
        this.glide = { x:p.x+p.dx*lead, z:p.z-p.y*COS/SIN*.8+p.dz*lead };
      } else if (pushed || 'tx' in silo || !silo.cast) {
        this.chased = null;
        if (this.wide) this.wide.until = pushed ? 0 : this.b.time+AFTERMATH;
        this.refresh();
      } else if (silo.spec.gun !== 'nuke') this.glide = { x:silo.cast.x, z:silo.cast.z };
      else {
        // It stays a little behind the middle, with the way ahead in sight.
        const p = poseOf(silo,silo.cast,this.b.time);
        this.glide = { x:p.x+p.dx*lead, z:p.z-p.y*COS/SIN*.8+p.dz*lead };
      }
    }
    const goal = this.glide;
    if (this.touches.size) this.glide = null;
    else if (goal) {
      const step = 1-Math.exp(-dt*(silo ? 5 : 9)), x = v.x, z = v.z;
      v.pan(x+(goal.x-x)*step,z+(goal.z-z)*step);
      if (Math.hypot(v.x-x,v.z-z) < .02) this.glide = null;
    }
    const {wide} = this;
    if (wide && !this.touches.size && !this.paused) {
      const back = this.b.time >= wide.until;
      v.updateZoom(v.zoom*((back ? wide.home : v.widest)/v.zoom)**(1-Math.exp(-dt*(back ? 3.2 : 2.2))));
      if (back && Math.abs(v.zoom/wide.home-1) < .004) { v.updateZoom(wide.home); this.wide = null; }
    }
    this.scrollPreview(dt);
  }

  private scrollPreview(dt: number) {
    if (!this.grip || !this.dragged || !this.placement) return;
    const v = this.view, cursor = this.grip.cursor;
    const edge = Math.min(48,v.height*.11);
    const scroll = (n: number, limit: number) =>
      clamp((n-limit+edge)/edge,0,1) - clamp((edge-n)/edge,0,1);
    const dx = scroll(cursor.x,v.width), dz = scroll(cursor.y,v.height);
    if (!dx && !dz) return;
    const step = dt * Math.min(520,Math.max(v.width,v.height)*.54) / v.scale;
    v.pan(v.x + dx*step,v.z + dz*step/SIN);
    this.movePreview(cursor);
  }

  confirm() {
    const plan = this.placement;
    if (!plan) return;
    const error = this.b.build(0, plan.kind, plan.point);
    if (error) this.b.notify(error);
    else {
      // Leave the map clear. The site shows its own progress.
      this.select([]);
      this.b.notify(this.b.actors.at(-1)?.dark ? 'Thiếu điện • ' + plan.spec.name + ' sẽ tự xây khi đủ điện' : 'Đang xây ' + plan.spec.name);
    }
    this.refresh();
  }

  train(kind: Unit, producer: Actor) {
    const error = this.b.train(producer,kind);
    if (error) this.b.notify(error,1.4);
    else this.audio.ping();
    this.refresh();
  }

  toggleCease(all = false) {
    const units = (all ? this.b.actors : this.selected).filter(a => a.noFire || canCease(a));
    if (!units.length) return;
    const enable = !all && !units.every(a => a.noFire);
    this.resetTools();
    this.b.ceasefire(units,enable);
    this.b.notify(enable ? 'Ngừng bắn · Vẫn nhận lệnh di chuyển' : 'Đã cho phép khai hỏa');
    this.refresh();
  }

  // Whether everybody on the ground among the selected is under this order.
  under(stance: StopOrder) {
    const ground = this.selected.filter(a => a.spec.group !== 4);
    return !!ground.length && ground.every(a => a.stance === stance);
  }

  // The same button gives a stop order and calls it off again.
  stop(stance: StopOrder) {
    if (!this.army) return;
    const off = this.under(stance), name = stance === 'silent' ? 'Im lặng' : 'Giữ vị trí';
    this.resetTools();
    this.marker = null;
    if (off) this.b.release(this.selected);
    else this.b.halt(this.selected,stance);
    this.b.notify(off ? `Đã hủy ${name}` : name);
    this.refresh();
  }

  // Off to a place whatever is on the way, to a place through everybody that
  // is, or after one target.
  order(point: Point, enemy: Actor | null = null, attack = false) {
    if (!this.army) return;
    this.forgetTap();
    // The attack replaces a stop order for the whole selection. Units
    // without a suitable weapon must not march up to an invalid target.
    if (enemy) for (const a of this.selected) if (a.stance !== 'free' && !canHit(a,enemy)) {
      a.stance = 'free';
      a.scanAt = 0;
    }
    // A launcher at work is not called off by an order to the whole group, only
    // by one of its own.
    const many = this.selected.length > 1, available = this.selected.filter(a => canCommand(a) && !(many && deployed(a)));
    const units = enemy ? available.filter(a => !a.noFire && canHit(a,enemy)) : available;
    // Those whose weapon is no use against it come along for the others.
    const escort = enemy ? available.filter(a => !canHit(a,enemy)) : [];
    const idle = escort.filter(a => a.spec.launcher || a.spec.aura), along = escort.filter(a => !idle.includes(a));
    if (along.length) this.b.command(along,point);
    // The unarmed ones keep their distance: a missile truck shoots from afar,
    // and the command vehicle stays right behind those it protects.
    for (const a of idle) {
      const gap = world(a.spec.launcher ? 24 : 7), d = Math.hypot(a.x-point.x,a.z-point.z);
      if (d > gap) this.b.command([a],{ x:point.x+(a.x-point.x)*gap/d, z:point.z+(a.z-point.z)*gap/d });
    }
    if (!units.length) {
      this.b.notify(!available.length ? 'Tiêm kích đang trở về hoặc tiếp năng lượng' :
        available.some(a => a.noFire) ? 'Tắt Ngừng bắn để tấn công' : 'Không đánh được mục tiêu này');
      this.refresh();
      return;
    }
    this.b.command(units, point, enemy, !enemy && !attack);
    if (enemy) this.called.set(enemy,this.b.time);
    this.marker = enemy ? null : { x: point.x, z: point.z, at: this.b.time, attack };
    this.mode = null;
    this.audio.ping();
    this.refresh();
  }

  private pick(cursor: Cursor) {
    const view = this.view;
    const targeting = this.army;
    let closest: Actor | null = null, best = Infinity;
    for (const a of this.b.actors) {
      // One that only gives itself away cannot be picked out. A tap on it is a tap
      // on the ground there.
      if (!alive(a) || !seenBy(a,0)) continue;
      const dy = elevation(a) + a.spec.height * .43;
      const x = view.screenX(a.x), y = view.screenY(a.z, dy);
      const {width,length,cos,sin} = a.box;
      const rx = width*Math.abs(cos) + length*Math.abs(sin);
      const rz = width*Math.abs(sin) + length*Math.abs(cos);
      const w = Math.max(14, (rx + .16) * view.scale);
      const h = Math.max(14, (rz * SIN + a.spec.height * .34) * view.scale);
      const d = ((x - cursor.x) / w) ** 2 + ((y - cursor.y) / h) ** 2;
      // Prefer hostiles on overlapping touch targets without enlarging
      // their hit areas into the empty ground used for retreat orders.
      const score = a.landed ? d - 1 : targeting && a.side ? d - .15 : d;
      if (d < 1 && score < best) { best = score; closest = a; }
    }
    // Buildings somebody has seen before can be sent for as well, from what
    // the map remembers of them.
    if (!closest && targeting) for (const {actor:a} of this.b.recon.buildings.values()) {
      if (!a.side || this.b.lit(a)) continue;
      const w = Math.max(14,(a.radius+.16)*view.scale), h = Math.max(14,(a.radius*SIN+a.spec.height*.34)*view.scale);
      const d = ((view.screenX(a.x)-cursor.x)/w)**2+((view.screenY(a.z,a.spec.height*.43)-cursor.y)/h)**2;
      if (d < 1 && d < best) { best = d; closest = this.b.actors.find(u => u.id === a.id) ?? a; }
    }
    return closest;
  }

  // `now` is when the finger left the glass, however late a slow frame gets
  // round to it.
  private tap(cursor: Cursor, now: number) {
    const p = this.placement ? this.view.ground(cursor.x, cursor.y) : this.view.touch(cursor.x, cursor.y);
    const found = this.pressedEnemy ?? this.pick(cursor);
    const last = this.previousTap;
    this.forgetTap();
    if (this.mode === 'mine') { this.lay(p,found?.side ? found : null); return; }
    if (this.mode === 'patrol') { if (this.right) this.cancel(); else this.plot(p); return; }
    if (this.filling != null) {
      // One more can also be pointed out by hand.
      if (found && !found.side && found.spec.speed) this.recruit([found]); else this.cancel();
      return;
    }
    if (this.pressedEnemy && !this.army || found && !seenBy(found,0) && !this.army) return;
    if (this.army && found?.side && !this.menu && !this.placement &&
        (!this.mode || this.mode === 'box')) {
      // The target may have moved under the pointer between press and
      // release. A lost target must not turn the tap into a new selection.
      if (alive(found) && seenBy(found,0)) this.order(found,found);
      // Known from earlier, and perhaps no longer there. They will see.
      else if (this.b.recon.buildings.has(found.id)) { if (this.b.actors.includes(found)) this.order(found,found); else this.order(found,null,true); }
      return;
    }
    if (this.menu || this.mode === 'box') { this.cancel(); return; }
    if (!this.mode && !this.placement && !this.adding && last && now-last.at <= DOUBLE_TAP_MS) {
      // Twice on open ground: the troops chosen attack towards it. With
      // nobody chosen it gathers everyone on the screen. One of them may have
      // walked under the finger since the first tap.
      if (!last.unit && (!found || this.army && !found.side) && Math.hypot(cursor.x-last.cursor.x,cursor.y-last.cursor.y) <= 30) {
        if (this.army) {
          this.order(p,null,true);
          this.previousTap = { at: now, cursor, unit: null };
        } else if (!this.right) this.here();
        return;
      }
      if (!this.right && found && found === last.unit && !found.side && found.spec.speed) {
        const group = this.b.actors.filter(a => !a.side && a.kind === found.kind && alive(a) && this.onScreen(a));
        if (!group.includes(found)) group.push(found);
        this.select(group);
        return;
      }
    }
    if (this.mode === 'skill') {
      this.aim(p);
    } else if (this.placement) {
      this.placement.point = snapBuilding(this.placement.kind, p);
    } else if (this.mode === 'global') {
      this.b.setRally(p);
      this.rallied = this.b.time;
      this.audio.ping();
      this.mode = null;
      this.b.notify('Mọi đơn vị mới sẽ tập kết tại đây');
    } else if (this.mode === 'rally' && this.base) {
      this.b.setRally(p, this.base);
      this.rallied = this.b.time;
      this.audio.ping();
      this.mode = null;
      this.b.notify('Đã đặt điểm tập kết');
    } else if (this.army && this.right) {
      this.order(p);
      this.previousTap = { at: now, cursor, unit: null };
    } else if (found && !found.side) {
      if (this.adding && found.spec.speed && this.army) {
        this.select(this.selected.includes(found) ? this.selected.filter(a => a !== found) : [...this.selected, found]);
      } else {
        this.select([found]);
        if (found.spec.speed && !this.right && !this.adding)
          this.previousTap = { at: now, cursor, unit: found };
      }
    } else if (found) {
      this.select([found]);
    } else {
      // They set off at once. A second tap turns the move into an attack.
      if (this.army) this.order(p); else this.cancel();
      if (!this.adding) this.previousTap = { at: now, cursor, unit: null };
    }
    this.refresh();
  }

  private finishBox() {
    const { start, end } = this.box!;
    const v = this.view;
    const found = this.b.actors.filter(a => {
      const x = v.screenX(a.x), y = v.screenY(a.z, elevation(a) + .56);
      return !a.side && a.spec.speed && (x - start.x) * (x - end.x) <= 0 && (y - start.y) * (y - end.y) <= 0;
    });
    // Drivers and civilians only when there is nobody to fight.
    const armed = found.filter(a => a.spec.gun), group = armed.length ? armed : found;
    if (this.filling != null) {
      // An empty box leaves the squad waiting for another try.
      if (group.length) this.recruit(group);
      else { this.box = null; this.b.notify('Không có quân trong vùng chọn'); this.refresh(); }
      return;
    }
    this.select(this.adding && this.army ? [...new Set([...this.selected, ...group])] : group);
    if (!found.length) this.b.notify('Không có quân trong vùng chọn');
  }

  private recruit(units: Actor[]) {
    const i = this.filling!;
    this.enroll(i,units);
    this.select([...this.groups[i]]);
    this.inHand = i;
  }

  clearGesture = () => {
    this.forgetTap();
    this.releasePreview();
    this.cancelHold();
    this.touches.clear();
    this.start = this.box = null;
    this.pressedEnemy = null;
    this.holding = false;
  };

  bind(canvas: HTMLCanvasElement, mini: HTMLCanvasElement, pause: () => void) {
    const v = this.view;
    const controller = new AbortController();
    const opts = { signal: controller.signal };
    const cursor = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };
    const span = () => {
      const [a, b] = this.touches.values();
      return Math.max(2, Math.hypot(a.x - b.x, a.y - b.y));
    };
    const middle = () => {
      const [a, b] = this.touches.values();
      return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    };
    canvas.addEventListener('contextmenu', e => e.preventDefault(), opts);
    canvas.addEventListener('pointerdown', e => {
      if (this.paused || this.touches.size >= 2) return;
      const point = cursor(e);
      this.touches.set(e.pointerId, point);
      canvas.setPointerCapture(e.pointerId);
      if (this.touches.size === 2) {
        this.cancelHold();
        this.previousTap = null;
        this.pressedEnemy = null;
        this.releasePreview();
        this.pinched = true;
        this.pinch = span();
        this.zoom = v.zoom;
        this.box = null;
        this.start = middle();
        this.origin = v.ground(this.start.x, this.start.y);
        return;
      }
      this.start = point;
      this.origin = { x: v.x, z: v.z };
      this.dragged = this.pinched = false;
      this.adding = e.shiftKey;
      this.right = e.button === 2;
      this.longPressed = false;
      this.pressedAt = e.timeStamp;
      if (!this.mode && !this.placement && !this.menu && !this.right) this.holdForBox();
      if (this.placement && !this.right) this.grabPreview(point);
      const hit = !this.placement && !this.menu && this.mode !== 'skill' && this.mode !== 'mine' && this.mode !== 'patrol' ? this.pick(point) : null;
      this.pressedEnemy = this.army && this.filling == null && hit?.side ? hit : null;
      this.holding = this.mode === 'box' || (e.pointerType === 'mouse' && !this.placement && this.mode !== 'patrol' &&
        !this.right && !this.pressedEnemy && (this.adding || !!hit?.spec.speed));
    }, opts);
    canvas.addEventListener('pointermove', e => {
      if (this.paused || !this.touches.has(e.pointerId) || !this.start) return;
      const point = cursor(e);
      this.touches.set(e.pointerId, point);
      if (this.pinched) {
        if (this.touches.size === 2) {
          const mid = middle();
          v.updateZoom(this.zoom * span() / this.pinch);
          this.zoomed();
          v.pan(this.origin.x - (mid.x - v.width / 2) / v.scale, this.origin.z - (mid.y - v.height / 2) / (v.scale * SIN));
        }
        return;
      }
      const dx = point.x - this.start.x, dy = point.y - this.start.y;
      // A tap that closes a panel may slip a little.
      if (!this.dragged && Math.hypot(dx,dy) > (this.menu ? 12 : 6)) {
        this.cancelHold();
        // Panning or zooming ends the double tap.
        this.previousTap = null;
        if (!this.grip) this.releasePreview();
        this.dragged = true;
      }
      if (!this.dragged) return;
      if (this.grip) { this.movePreview(point); return; }
      if (this.holding) this.box = { start: this.start, end: point };
      else v.pan(this.origin.x - dx / v.scale, this.origin.z - dy / v.scale / SIN);
    }, opts);
    canvas.addEventListener('pointerup', e => {
      this.cancelHold();
      if (!this.touches.delete(e.pointerId) || this.paused || this.pinched) return;
      if (this.grip && this.dragged) {
        this.movePreview(cursor(e));
        this.refresh();
      } else if (this.box) this.finishBox();
      else if (!this.dragged) {
        // A slow tap is still a tap. Only a longer rest leaves the box ready.
        if (this.longPressed && e.timeStamp-this.pressedAt < SLOW_TAP_MS) {
          this.mode = null;
          this.longPressed = this.holding = false;
        }
        if (!this.longPressed) this.tap(cursor(e),e.timeStamp);
      }
      this.releasePreview();
      this.start = null;
      this.pressedEnemy = null;
    }, opts);
    canvas.addEventListener('pointercancel', this.clearGesture, opts);
    canvas.addEventListener('wheel', e => {
      e.preventDefault();
      this.cancelHold();
      this.previousTap = this.glide = null;
      if (this.paused) return;
      v.updateZoom(v.zoom * Math.exp(-e.deltaY * .00125), e.offsetX, e.offsetY);
      this.zoomed();
    }, { ...opts, passive: false });
    const jump = (e: PointerEvent) => {
      if (this.paused) return;
      this.previousTap = null;
      const rect = mini.getBoundingClientRect();
      this.glide = this.chased = null;
      const p = { x: clamp((e.clientX - rect.left) / rect.width * 2 - 1, -1, 1) * X,
        z: clamp((e.clientY - rect.top) / rect.height * 2 - 1, -1, 1) * Z };
      if (this.mode === 'skill') {
        this.aim(p);
        v.pan(p.x,p.z);
        this.refresh();
      } else if (this.placement) {
        this.placement.point = snapBuilding(this.placement.kind,p);
        v.pan(p.x,p.z);
        this.refresh();
      } else if (e.button === 2 && this.army) this.order(p);
      else v.pan(p.x, p.z);
    };
    mini.addEventListener('contextmenu', e => e.preventDefault(), opts);
    mini.addEventListener('pointerdown', e => { mini.setPointerCapture(e.pointerId); jump(e); }, opts);
    mini.addEventListener('pointermove', e => { if (mini.hasPointerCapture(e.pointerId) && !(e.buttons & 2)) jump(e); }, opts);
    window.addEventListener('keydown', e => {
      if (this.paused || e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.key === 'Escape') {
        if (this.mode || this.placement || this.menu || this.selected.length) this.cancel();
        else pause();
      }
      if (e.key === 'ArrowLeft') v.pan(v.x - 3, v.z);
      if (e.key === 'ArrowRight') v.pan(v.x + 3, v.z);
      if (e.key === 'ArrowUp') v.pan(v.x, v.z - 3);
      if (e.key === 'ArrowDown') v.pan(v.x, v.z + 3);
      if (e.key.toLowerCase() === 'a') this.all();
      if (e.key.toLowerCase() === 'h') this.home();
      if (e.key.toLowerCase() === 'p') pause();
      if (e.key.toLowerCase() === 'b' && this.b.hqs[0]) this.toggle('build');
      if (e.key.toLowerCase() === 't' && this.b.hqs[0]) this.toggle('train');
      if (e.key.toLowerCase() === 'm' && this.sappers.length) this.toggleMines();
      if (e.key.toLowerCase() === 'r' && this.patrollers.length) this.planRound();
      const digit = Number(e.code.match(/^Digit([1-9])$/)?.[1]) - 1;
      if (digit >= 0 && digit < GROUPS) { if (e.shiftKey) this.saveGroup(digit); else this.callGroup(digit); }
    }, opts);
    return () => { this.clearGesture(); controller.abort(); };
  }
}
