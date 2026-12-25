import { clamp, SPECS, X, Z, type Base, type Point, type Profile, type Unit } from './arsenal';
import { canCease, canCommand } from './aviation';
import { cast, skillName } from './combat';
import { alive, Battle, elevation, canHit, ready, visible, type StopOrder, type Actor } from './battle';
import { snapBuilding } from './construction';
import { View, COS, SIN } from './view';
import type { AudioBus } from './audio';

import type { Career } from './career';

type Mode = 'box' | 'rally' | 'global' | 'skill' | null;
type Cursor = { x: number; y: number };
const DOUBLE_TAP_MS = 285;
const TAB_KEY = 'ql2.awaken.buildTab';
const TRAIN_KEY = 'ql2.awaken.trainTab';
type Menu = 'build' | 'train' | 'upgrade';
function savedTab(key: string) {
  try { return Number(localStorage.getItem(key)) || 0; }
  catch { return 0; }
}
export type Placement = { kind: Base; spec: Profile; point: Point };

export class Commander {
  readonly b: Battle;
  readonly view = new View();
  selected: Actor[] = [];
  aimPoint: Point | null = null;

  private quickCaster: Actor | null = null;
  get caster() {
    const available = (a: Actor) => !a.side && !a.noFire && a.stance !== 'silent' &&
      !!skillName(a) && ready(a) && !a.cast && !a.cooldown && !a.skillPoint;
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
    if (this.caster?.kind === 'super' && !this.b.explored(p)) {
      this.aimPoint = null;
      this.b.notify('Chưa thể ngắm vào sương đen • Hãy trinh sát trước');
    } else this.aimPoint = p;
  }

  activate() {
    const a = this.caster;
    if (!a || !this.aimPoint) return;
    const error = cast(this.b,a,this.aimPoint);
    if (error) this.b.notify(error);
    else {
      this.resetTools();
      if (a.skillPoint) this.b.notify(a.spec.name + ' đang tiếp cận để khai hỏa');
    }
    this.refresh();
  }
  mode: Mode = null;
  buildTab = savedTab(TAB_KEY);
  trainTab = savedTab(TRAIN_KEY);
  rememberTab(tab: number) {
    const train = this.menu === 'train';
    if (train) this.trainTab = tab;
    else this.buildTab = tab;
    try { localStorage.setItem(train ? TRAIN_KEY : TAB_KEY,String(tab)); } catch { /* Keep it for this battle. */ }
  }
  menu: Menu | null = null;
  placement: Placement | null = null;
  private placementHold?: number;
  private boxHold?: number;
  private longPressed = false;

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
      this.forgetTap();
      this.pressedEnemy = null;
      this.holding = this.longPressed = true;
      this.mode = 'box';
      this.audio.ping();
      this.refresh();
    },1000);
  }
  private grip: { offset: Point; cursor: Cursor } | null = null;
  box: { start: Cursor; end: Cursor } | null = null;
  marker: (Point & { until: number }) | null = null;
  paused = true;
  private previousTap: { at: number; cursor: Cursor; unit: Actor | null } | null = null;
  private pendingMove?: number;

  private forgetTap() {
    if (this.pendingMove != null) window.clearTimeout(this.pendingMove);
    this.pendingMove = undefined;
    this.previousTap = null;
  }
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

  constructor(private audio: AudioBus, readonly refresh: () => void, career: Career) { this.b = new Battle(career); }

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
    this.mode = this.menu = this.placement = this.box = null;
  }

  cleanup() {
    if (this.mode === 'skill' && (!this.caster || !alive(this.caster))) this.resetTools();
    if (this.inspection && !visible(this.inspection)) this.selected = [];
    if (this.selected.some(a => !alive(a))) {
      this.selected = this.selected.filter(alive);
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
    this.selected = group;
    if (center && group.length) {
      const a = group[0];
      this.view.pan(a.x, a.z);
    }
    this.audio.ping();
    this.refresh();
  }

  all() {
    const group = this.b.actors.filter(a => !a.side && a.spec.speed);
    if (!group.length) this.b.notify('Hãy sản xuất quân trước');
    this.select(group);
  }

  home() { this.select([this.b.hqs[0]], true); }

  setMode(mode: Mode) {
    const old = this.mode;
    this.resetTools();
    this.mode = old === mode ? null : mode;
    if (this.mode === 'skill' && this.caster && this.caster.kind !== 'super') this.view.pan(this.caster.x,this.caster.z);
    this.refresh();
  }

  setMenu(menu: Menu) {
    this.resetTools();
    this.menu = menu;
    this.refresh();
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

  scrollPreview(dt: number) {
    if (!this.grip || !this.dragged || !this.placement) return;
    const v = this.view, cursor = this.grip.cursor;
    const edge = Math.min(48,v.height*.11);
    const scroll = (n: number, limit: number) =>
      clamp((n-limit+edge)/edge,0,1) - clamp((edge-n)/edge,0,1);
    const dx = scroll(cursor.x,v.width), dz = scroll(cursor.y,v.height);
    if (!dx && !dz) return;
    const step = dt * Math.min(520,v.width*.54) / v.scale;
    v.pan(v.x + dx*step,v.z + dz*step/SIN);
    this.movePreview(cursor);
  }

  confirm() {
    const plan = this.placement;
    if (!plan) return;
    const error = this.b.build(0, plan.kind, plan.point);
    if (error) this.b.notify(error);
    else {
      this.select([this.b.actors[this.b.actors.length - 1]]);
      this.b.notify('Đang xây ' + this.base!.spec.name);
    }
    this.refresh();
  }

  producer(kind: Unit) {
    const time = (a: Actor) => a.queue.length >= 5 ? Infinity :
      (SPECS[kind].seconds + a.queue.reduce((n, k) => n + SPECS[k].seconds, 0) - a.production) / a.spec.production;
    return this.b.actors.filter(a => !a.side && a.kind === SPECS[kind].producer && ready(a) && a.tier >= SPECS[kind].tier && !a.upgrading)
      .sort((a, b) => time(a) - time(b))[0];
  }

  train(kind: Unit, producer?: Actor) {
    const spec = SPECS[kind];
    const found = producer ?? this.producer(kind);
    if (!found) this.b.notify(this.b.trainError(0,kind));
    else {
      const error = this.b.train(found, kind);
      this.b.notify(error || ('Đã xếp hàng • ' + spec.name), 1.4);
      if (!error) this.audio.ping();
    }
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

  stop(stance: StopOrder) {
    if (!this.army) return;
    this.resetTools();
    this.marker = null;
    this.b.halt(this.selected,stance);
    this.b.notify(stance === 'silent' ? 'Im lặng' : 'Giữ vị trí');
    this.refresh();
  }

  // A retreat applies to the whole selection, including units that have
  // not acquired a target yet. Redirecting it must not resume pursuit.
  private get prioritizeMove() {
    return this.selected.some(a => a.stance !== 'free' || a.target || a.order?.focus || a.order?.rush || a.cast);
  }

  order(point: Point, enemy: Actor | null = null, rush = false) {
    if (!this.army) return;
    this.forgetTap();
    // The attack replaces a stop order for the whole selection. Units
    // without a suitable weapon must not march up to an invalid target.
    if (enemy) for (const a of this.selected) if (a.stance !== 'free' && !canHit(a,enemy)) {
      a.stance = 'free';
      a.scanAt = 0;
    }
    const available = this.selected.filter(canCommand);
    const units = enemy ? available.filter(a => !a.noFire && canHit(a,enemy)) : available;
    if (!units.length) {
      this.b.notify(!available.length ? 'Tiêm kích đang trở về hoặc tiếp năng lượng' :
        available.some(a => a.noFire) ? 'Tắt Ngừng bắn để tấn công' : 'Đơn vị đã chọn không đánh được mục tiêu này');
      this.refresh();
      return;
    }
    this.b.command(units, point, enemy, !enemy && (rush || this.prioritizeMove));
    this.marker = enemy ? null : { x: point.x, z: point.z, until: this.b.time + 1 };
    this.mode = null;
    this.audio.ping();
    this.refresh();
  }

  private pick(cursor: Cursor) {
    const view = this.view;
    const targeting = this.army;
    let closest: Actor | null = null, best = Infinity;
    for (const a of this.b.actors) {
      if (!alive(a) || !visible(a)) continue;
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
    return closest;
  }

  private tap(cursor: Cursor) {
    const p = this.view.ground(cursor.x, cursor.y);
    const found = this.pressedEnemy ?? this.pick(cursor);
    const now = performance.now(), last = this.previousTap;
    this.forgetTap();
    if (this.pressedEnemy && !this.army) return;
    if (this.army && found?.side && !this.menu && !this.placement &&
        (!this.mode || this.mode === 'box')) {
      // The target may have moved under the pointer between press and
      // release. A lost target must not turn the tap into a new selection.
      if (alive(found) && visible(found)) this.order(found,found);
      return;
    }
    if (this.menu || this.mode === 'box') { this.cancel(); return; }
    if (!this.mode && !this.placement && !this.right && !this.adding && last && now-last.at <= DOUBLE_TAP_MS) {
      if (!found && !last.unit && Math.hypot(cursor.x-last.cursor.x,cursor.y-last.cursor.y) <= 30) {
        this.all();
        return;
      }
      if (found && found === last.unit && !found.side && found.spec.speed) {
        // Rendering includes an overscan margin. Selection uses the actual
        // projected position, accounting for aircraft height.
        const v = this.view;
        const group = this.b.actors.filter(a => {
          if (a.side || a.kind !== found.kind || !alive(a)) return false;
          const x = v.screenX(a.x), y = v.screenY(a.z,elevation(a) + a.spec.height*.43);
          return x >= 0 && x < v.width && y >= 0 && y < v.height;
        });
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
      this.mode = null;
      this.b.notify('Đã đặt điểm tập kết cho mọi nhà sản xuất');
    } else if (this.mode === 'rally' && this.base) {
      this.b.setRally(p, this.base);
      this.mode = null;
      this.b.notify('Đã đặt điểm tập kết');
    } else if (this.army && this.right) {
      this.order(p);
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
      // Do not send a partial squad away on the first half of a double tap.
      if (this.army) {
        // Remember combat at the instant of the tap even if the current
        // target is destroyed during the double-tap window.
        const rush = this.prioritizeMove;
        this.pendingMove = window.setTimeout(() => {
          this.pendingMove = undefined;
          this.previousTap = null;
          if (!this.paused && this.army) this.order(p,null,rush);
        },DOUBLE_TAP_MS);
      } else this.cancel();
      if (!this.right && !this.adding) this.previousTap = { at: now, cursor, unit: null };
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
    this.select(this.adding && this.army ? [...new Set([...this.selected, ...found])] : found);
    if (!found.length) this.b.notify('Không có quân trong vùng chọn');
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
      if (!this.mode && !this.placement && !this.menu && !this.right) this.holdForBox();
      if (this.placement && !this.right) this.grabPreview(point);
      const hit = !this.placement && !this.menu && this.mode !== 'skill' ? this.pick(point) : null;
      this.pressedEnemy = this.army && hit?.side ? hit : null;
      this.holding = this.mode === 'box' || (e.pointerType === 'mouse' && !this.placement &&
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
          v.pan(this.origin.x - (mid.x - v.width / 2) / v.scale, this.origin.z - (mid.y - v.height / 2) / (v.scale * SIN));
        }
        return;
      }
      const dx = point.x - this.start.x, dy = point.y - this.start.y;
      if (!this.dragged && Math.hypot(dx,dy) > 6) {
        this.cancelHold();
        // Panning or zooming ends the double tap, not a pending move.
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
      else if (!this.dragged && !this.longPressed) this.tap(cursor(e));
      this.releasePreview();
      this.start = null;
      this.pressedEnemy = null;
    }, opts);
    canvas.addEventListener('pointercancel', this.clearGesture, opts);
    canvas.addEventListener('wheel', e => {
      e.preventDefault();
      this.cancelHold();
      this.previousTap = null;
      if (!this.paused) v.updateZoom(v.zoom * Math.exp(-e.deltaY * .00125), e.offsetX, e.offsetY);
    }, { ...opts, passive: false });
    const jump = (e: PointerEvent) => {
      if (this.paused) return;
      this.previousTap = null;
      const rect = mini.getBoundingClientRect();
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
    }, opts);
    return () => { this.clearGesture(); controller.abort(); };
  }
}
