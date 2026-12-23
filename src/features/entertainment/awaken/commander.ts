import { altitude, clamp, SPECS, X, Z, type Base, type Point, type Unit } from './arsenal';
import { alive, Battle, canHit, ready, visible, type Actor } from './battle';
import { View, SIN } from './view';
import type { AudioBus } from './audio';

type Mode = 'box' | 'rush' | 'rally' | null;
type Cursor = { x: number; y: number };
export const armyName = (a: Actor) => a.spec.name + (a.side ? ' địch' : '');

export class Commander {
  readonly b = new Battle();
  readonly view = new View();
  selected: Actor[] = [];
  mode: Mode = null;
  menu: 'build' | 'train' | null = null;
  placement: { kind: Base; point: Point | null } | null = null;
  box: { start: Cursor; end: Cursor } | null = null;
  marker: (Point & { until: number; enemy: boolean }) | null = null;
  paused = true;
  private lastTap = -1;
  private touches = new Map<number, Cursor>();
  private start: Cursor | null = null;
  private dragged = false;
  private pinched = false;
  private pinch = 0;
  private origin: Point = { x: 0, z: 0 };
  private zoom = 1;
  private adding = false;
  private right = false;
  private holding = false;

  constructor(private audio: AudioBus, readonly refresh: () => void) {}

  get base() {
    const a = this.selected[0];
    return a && !a.spec.speed ? a : null;
  }

  get army() { return this.selected.length > 0 && !this.base; }

  resetTools() {
    this.mode = this.menu = this.placement = this.box = null;
  }

  cleanup() {
    if (this.selected.some(a => !alive(a))) {
      this.selected = this.selected.filter(alive);
      if (!this.selected.length) this.resetTools();
    }
  }

  cancel() {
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
    this.refresh();
  }

  setMenu(menu: 'build' | 'train') {
    this.resetTools();
    this.menu = menu;
    this.refresh();
  }

  plan(kind: Base) {
    this.resetTools();
    const home = this.b.hqs[0];
    this.view.pan(home.x + 2, home.z);
    this.placement = { kind, point: null };
    // A valid initial site lets small screens place even a large hangar with
    // one confirmation. Tapping the terrain moves this preview before payment.
    for (let radius = 8; radius <= 15 && !this.placement.point; radius += 2) {
      for (let j = 0; j < 24; j++) {
        const a = (j + 3) * Math.PI / 12;
        const p = { x: Math.round(home.x + Math.cos(a) * radius), z: Math.round(Math.sin(a) * radius) };
        if (!this.b.siteError(0, kind, p)) { this.placement.point = p; break; }
      }
    }
    if (this.placement.point) this.view.pan(this.placement.point.x - 1, this.placement.point.z);
    this.refresh();
  }

  confirm() {
    const plan = this.placement;
    if (!plan?.point) return;
    const error = this.b.build(0, plan.kind, plan.point);
    if (error) this.b.notify(error);
    else {
      this.select([this.b.actors[this.b.actors.length - 1]]);
      this.b.notify('Đang xây ' + SPECS[plan.kind].name);
    }
    this.refresh();
  }

  train(kind: Unit, producer?: Actor) {
    const spec = SPECS[kind];
    const found = producer ?? this.b.actors
      .filter(a => !a.side && a.kind === spec.producer && ready(a))
      .sort((a, b) => a.queue.length - b.queue.length)[0];
    if (!found) this.b.notify('Cần ' + SPECS[spec.producer!].name);
    else {
      const error = this.b.train(found, kind);
      this.b.notify(error || ('Đã xếp hàng • ' + spec.name), 1.4);
      if (!error) this.audio.ping();
    }
    this.refresh();
  }

  stop() {
    for (const a of this.selected) {
      a.order = a.target = a.next = null;
    }
    this.mode = null;
    this.b.notify('Giữ vị trí');
    this.refresh();
  }

  order(point: Point, enemy: Actor | null = null) {
    if (!this.army) return;
    if (enemy && !this.selected.some(a => canHit(a, enemy))) {
      this.b.notify('Đơn vị đã chọn không đánh được mục tiêu này');
      this.refresh();
      return;
    }
    this.b.command(this.selected, point, enemy, this.mode === 'rush' && !enemy);
    this.marker = { x: point.x, z: point.z, until: this.b.time + 1, enemy: !!enemy };
    this.mode = null;
    this.audio.ping();
    this.refresh();
  }

  assault() {
    const hq = this.b.hqs[1];
    this.order(hq, hq.seen ? hq : null);
    this.b.notify('Tiến công sở chỉ huy địch');
  }

  private pick(cursor: Cursor) {
    const view = this.view;
    let closest: Actor | null = null, best = Infinity;
    for (const a of this.b.actors) {
      if (!visible(a)) continue;
      const dy = altitude(a.kind) + a.spec.height * .43;
      const x = view.screenX(a.x), y = view.screenY(a.z, dy);
      const w = Math.max(18, (a.radius + .38) * view.scale);
      const h = Math.max(18, (a.radius * SIN + a.spec.height * .34) * view.scale);
      const d = ((x - cursor.x) / w) ** 2 + ((y - cursor.y) / h) ** 2;
      if (d < 1 && d < best) { best = d; closest = a; }
    }
    return closest;
  }

  private tap(cursor: Cursor) {
    const p = this.view.ground(cursor.x, cursor.y);
    const found = this.pick(cursor);
    if (this.menu) { this.cancel(); return; }
    if (this.placement) {
      this.placement.point = { x: Math.round(p.x * 2) / 2, z: Math.round(p.z * 2) / 2 };
    } else if (this.mode === 'rally' && this.base) {
      this.base.rally = this.b.paths.snap(p);
      this.mode = null;
      this.b.notify('Đã đặt điểm tập kết');
    } else if (this.army && (this.mode === 'rush' || this.right)) {
      this.order(p, found?.side ? found : null);
    } else if (found && !found.side) {
      if (this.adding && found.spec.speed && this.army) {
        this.select(this.selected.includes(found) ? this.selected.filter(a => a !== found) : [...this.selected, found]);
      } else if (found.spec.speed && this.selected.includes(found) && this.b.time - this.lastTap < .36) {
        this.select(this.b.actors.filter(a => !a.side && a.kind === found.kind && this.view.inView(a.x, a.z)));
      } else this.select([found]);
      this.lastTap = this.b.time;
    } else if (this.army) {
      this.order(found ?? p, found);
    } else if (found) {
      this.b.notify(armyName(found) + ' • ' + Math.ceil(found.hp) + ' HP');
    } else this.cancel();
    this.refresh();
  }

  private finishBox() {
    const { start, end } = this.box!;
    const v = this.view;
    const found = this.b.actors.filter(a => {
      const x = v.screenX(a.x), y = v.screenY(a.z, altitude(a.kind) + .56);
      return !a.side && a.spec.speed && (x - start.x) * (x - end.x) <= 0 && (y - start.y) * (y - end.y) <= 0;
    });
    this.select(this.adding && this.army ? [...new Set([...this.selected, ...found])] : found);
    if (!found.length) this.b.notify('Không có quân trong vùng chọn');
  }

  private clearGesture = () => {
    this.touches.clear();
    this.start = this.box = null;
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
      this.holding = this.mode === 'box' || (e.pointerType === 'mouse' && !this.placement &&
        !this.right && (this.adding || !!this.pick(point)?.spec.speed));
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
      if (Math.hypot(dx, dy) > 6) this.dragged = true;
      if (!this.dragged) return;
      if (this.holding) this.box = { start: this.start, end: point };
      else v.pan(this.origin.x - dx / v.scale, this.origin.z - dy / v.scale / SIN);
    }, opts);
    canvas.addEventListener('pointerup', e => {
      if (!this.touches.delete(e.pointerId) || this.paused || this.pinched) return;
      if (this.box) this.finishBox();
      else if (!this.dragged) this.tap(cursor(e));
      this.start = null;
    }, opts);
    canvas.addEventListener('pointercancel', this.clearGesture, opts);
    canvas.addEventListener('wheel', e => {
      e.preventDefault();
      if (!this.paused) v.updateZoom(v.zoom * Math.exp(-e.deltaY * .00125), e.offsetX, e.offsetY);
    }, { ...opts, passive: false });
    const jump = (e: PointerEvent) => {
      if (this.paused) return;
      const rect = mini.getBoundingClientRect();
      const p = { x: clamp((e.clientX - rect.left) / rect.width * 2 - 1, -1, 1) * X,
        z: clamp((e.clientY - rect.top) / rect.height * 2 - 1, -1, 1) * Z };
      if (e.button === 2 && this.army) this.order(p);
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
