import { farmHour } from '../farmClock';
import type { FarmWorldControls, FarmWorldProps } from '../world/FarmWorldScene';
import type { FarmTask } from '../farmWorkerTypes';
import { workerPositionAt, getFarmerIdlePose } from '../farmWorldLayout';
import { gridPointToWorld } from '../three/FarmThreeCoords';
import { Meadow, type Walker } from '../cozy/Meadow';
import { near } from '../cozy/trails';
import { levels, type CompanionPort } from '../cozy/companions';
import { Brush, clamp, paper, type XY, glint } from './brush';
import { beds, farmObjects, pen, trough, mapPoint, ground, W, H } from './plan';
import { land, outskirts, riverside, seasons } from './orchard';
import { village, fence } from './homestead';
import { MapCamera, gestures } from './camera';
import { SpriteSheet } from './SpriteSheet';
import { GardenArt, bed, bedMarks } from './produce';
import { Flock } from './flock';
import { workerLook } from './characters';
import { weather, daily, toy, effect, twilightOpacity } from './details';

type SceneProps = FarmWorldProps & { courtyard: CompanionPort };
type Anchor = XY & { visible: boolean };
type Hooks = {
  compact: boolean;
  onReady(c: FarmWorldControls, following: boolean, zoom: number): void;
  onZoomPercent(pct: number): void;
  onMap(trough: Anchor, garden: XY, spacingX: number, spacingY: number): void;
  onFarmer(farmer: Anchor & { label: string }): void;
  onError(): void;
};
type Pick = { kind: 'person' | 'pet' | 'worker' | 'hen'; id: string; point: XY; w: number; h: number };
const labels: Record<FarmTask, string> = {
  water: 'Đang tưới',
  harvest: 'Thu hoạch',
  fertilize: 'Bón phân',
  pest: 'Diệt sâu',
  plant: 'Gieo hạt',
  sell_eggs: 'Bán trứng',
  feed: 'Cho ăn',
  clean_dead: 'Dọn chuồng',
  replace_animals: 'Thả nuôi',
  restock: 'Mua vật tư',
};
const groundOf = (w: Walker) => mapPoint(w.at);
const raised = (w: Walker) => {
  const { x, y } = groundOf(w);
  return { x, y: y - w.at.y * 34 };
};
const hit = (p: XY, q: XY, w: number, h: number) => Math.abs(p.x - q.x) < w && Math.abs(p.y - q.y) < h;
const gardenCenter = {
  x: (beds[0].x + beds[beds.length - 1].x) / 2,
  y: (beds[0].y + beds[beds.length - 1].y) / 2 + 29,
};
const columnStep = beds[1].x - beds[0].x;
const rowStep = beds[0].y - beds[4].y;
const zones = { garden: { x: 308, y: 511 }, pen: { x: 951, y: 607 } };
export type SceneHandle = ReturnType<typeof mountHomestead>;

// Detect a lost base image even when a few leaves are still animating on top.
// Only sample after a surface change. Never read pixels on the regular frame path.
function blankSurface(c: CanvasRenderingContext2D) {
  const { width, height } = c.canvas;
  if (width < 64 || height < 64) return false;
  try {
    const row = c.getImageData(0, Math.floor(height / 2), width, 1).data;
    let white = 0;
    for (let i = 0; i < row.length; i += 4) {
      if (row[i] >= 250 && row[i + 1] >= 250 && row[i + 2] >= 250 && row[i + 3] >= 250) white++;
    }
    return white > width * 0.97;
  } catch {
    // Browsers can block canvas reads while still painting normally.
    return false;
  }
}

// The scenery is redrawn only when the season or resolution tier changes.
// Actors, status effects and growth use independent paths at the current device scale.
class Backdrop {
  constructor(private compact: boolean) {}
  private key = '';
  private layer?: Brush;
  private margin?: CanvasPattern | null;
  private river?: CanvasPattern | null;
  paint(b: Brush, season: SceneProps['snapshot']['season'], ratio: number, camera: MapCamera) {
    const key = season + ratio;
    const rebuilt = this.key !== key;
    if (rebuilt) {
      this.clear();
      if (!this.compact) {
        const outer = paper(480, 304),
          water = paper(480, 169);
        outskirts(outer, season);
        riverside(water, season);
        this.river = b.c.createPattern(water.c.canvas, 'repeat-x');
        this.margin = b.c.createPattern(outer.c.canvas, 'repeat');
      }
      const layer = paper(W * ratio, H * ratio, { alpha: false, willReadFrequently: this.compact });
      this.layer = layer;
      layer.c.scale(ratio, ratio);
      land(layer, season);
      village(layer, season);
      this.key = key;
    }
    const c = b.c;
    const left = Math.floor(camera.left),
      top = Math.floor(camera.top);
    const right = Math.ceil(camera.right),
      bottom = Math.ceil(camera.bottom);
    // Keep the pattern fill inside the viewport, even at maximum zoom.
    if (left < 0 || right > W || top < 0 || bottom > H) {
      c.fillStyle = this.margin ?? seasons[season].patch;
      c.fillRect(left, top, right - left, bottom - top);
      if (this.river && top < -15) {
        c.save();
        c.translate(0, -184);
        c.fillStyle = this.river;
        c.fillRect(left, 0, right - left, 169);
        c.restore();
      }
      const path = seasons[season].path;
      if (left < 0 || right > W) {
        b.line(left, 292, right, 292, '#b98958', 46);
        b.line(left, 292, right, 292, path, 42);
      }
      if (bottom > H) {
        b.line(550, H - 2, 550, bottom, '#b98958', 46);
        b.line(550, H - 2, 550, bottom, path, 42);
      }
    }
    const x = Math.max(0, left), y = Math.max(0, top);
    const w = Math.min(W, right) - x, h = Math.min(H, bottom) - y;
    if (w > 0 && h > 0) {
      c.drawImage(this.layer!.c.canvas, x * ratio, y * ratio, w * ratio, h * ratio, x, y, w, h);
    }
    return rebuilt;
  }
  clear() {
    if (this.layer) {
      this.layer.c.canvas.width = 0;
      this.layer = undefined;
    }
    this.river = null;
    this.margin = null;
    this.key = '';
  }
}

export function mountHomestead(
  container: HTMLElement,
  initial: SceneProps,
  initialReduced: boolean,
  hooks: Hooks,
) {
  const camera = new MapCamera(),
    meadow = new Meadow(),
    birds = new Flock(),
    sprites = new SpriteSheet(),
    back = new Backdrop(hooks.compact),
    garden = new GardenArt();
  const b = paper(1, 1, { alpha: false, willReadFrequently: hooks.compact }),
    c = b.c,
    canvas = c.canvas;
  canvas.style.cssText =
    'width:100%;height:100%;display:block;touch-action:none;user-select:none;image-rendering:auto';
  canvas.setAttribute('aria-label', 'Nông trại Tăng Gia. Kéo để xem, chụm hai ngón hoặc cuộn để thu phóng.');
  container.appendChild(canvas);
  let props = initial,
    reduced = initialReduced,
    disposed = false,
    following = false,
    raf = 0,
    terrainScale = 1;
  let previous = '',
    lastPush = 0,
    lastWorker = 0,
    lastPct = 0,
    viewTime = 0,
    clock = 0,
    last = 0,
    lastPaint = 0,
    frame = 0,
    lastInterval = 0;
  let workerPoint: XY = { x: 875, y: 268 },
    workerAngle = 0,
    workerVisible = false,
    workerLabel = '';
  let lastTap = -10,
    tapSpot: XY = { x: 0, y: 0 },
    picks: Pick[] = [],
    pulse = '',
    pulseAt = -2;
  let night = initial.snapshot.phase === 'night' ? 1 : 0;
  let surfaceChanged = true,
    twilight = -1;
  function syncLighting(now: number) {
    const opacity = hooks.compact ? 0 : twilightOpacity(now);
    if (opacity === twilight) return;
    twilight = opacity;
    container.toggleAttribute('data-twilight', opacity > 0);
    if (opacity > 0) container.style.setProperty('--farm-twilight', String(opacity));
    else container.style.removeProperty('--farm-twilight');
  }
  function resize() {
    const w = Math.max(1, container.clientWidth),
      h = Math.max(1, container.clientHeight);
    camera.resize(w, h);
    const quality = props.courtyard.life.quality;
    const max = hooks.compact ? 1.25 : levels[quality].dpr;
    // Keep terrain and soil surfaces stable across every pan and pinch.
    terrainScale = hooks.compact ? 1 : [1.25, 1.5, 2, 2.5][quality];
    const density = Math.min(window.devicePixelRatio || 1, max, Math.sqrt(6000000 / (w * h)));
    const width = Math.round(w * density),
      height = Math.round(h * density);
    if (width === canvas.width && height === canvas.height) return;
    surfaceChanged = true;
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
  }
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  const controls: FarmWorldControls = {
    focus(target) {
      controls.follow(false);
      if (target === 'center') camera.overview();
      else if (target === 'worker') camera.focus(workerPoint, 1.48);
      else camera.focus(zones[target], Math.max(camera.base, Math.min(camera.width / 538, camera.height / 512)));
    },
    follow(v) {
      if (following !== v) {
        following = v;
        hooks.onReady(controls, v, camera.percent);
      }
    },
    focusPlot(index) {
      if (beds[index]) camera.focus(beds[index], Math.max(1, camera.base));
    },
    zoom(delta) {
      camera.zoom(delta);
    },
    resetZoom() {
      camera.overview();
    },
    retry() {
      hooks.onError();
    },
  };
  if (props.tab === 'pen') controls.focus('pen');
  hooks.onReady(controls, false, camera.percent);
  function pick(p: XY) {
    let best: Pick | undefined,
      score = Infinity;
    for (const item of picks) {
      const dx = (p.x - item.point.x) / Math.max(item.w, 12 / camera.scale);
      const dy = (p.y - item.point.y) / Math.max(item.h, 12 / camera.scale);
      const d = dx * dx + dy * dy;
      if (d <= 1 && d < score) {
        best = item;
        score = d;
      }
    }
    return best;
  }
  const gesture = gestures(container, camera, {
    enabled: () => !props.blocked && !props.courtyard.panel && !props.courtyard.hidden,
    drag() {
      const mode = props.courtyard.mode;
      if (mode === 'pet' || mode === 'walk') return false;
      controls.follow(false);
      return true;
    },
    pet(p) {
      if (props.courtyard.mode !== 'pet') return;
      const actor = pick(p);
      if (actor?.kind === 'pet') return Number(actor.id);
    },
    stroke(id) {
      props.courtyard.action('stroke', id);
    },
    tap(p) {
      const port = props.courtyard;
      if (port.placing) {
        port.action(port.placing, port.callEveryone ? -1 : port.selected, near(ground(p)));
        return;
      }
      const house = farmObjects.find(([, x, y, w, h]) => hit(p, { x, y: y - h / 2 }, w / 2, h / 2));
      if (port.mode === 'farm' && house?.[0] === 'trough') {
        props.openTrough();
        return;
      }
      const target = pick(p);
      if (target?.kind === 'pet') {
        port.open('quick', Number(target.id));
        return;
      }
      if (target?.kind === 'person') {
        port.open('look');
        return;
      }
      if (house?.[0] === 'pets') {
        port.open('pets');
        return;
      }
      if (port.mode === 'walk') {
        if (hit(p, { x: 875, y: 222 }, 52, 46)) meadow.move(ground({ x: 875, y: 292 }));
        else if (hit(p, { x: 739, y: 252 }, 43, 24)) meadow.move(ground({ x: 740, y: 272 }));
        else if (hit(p, { x: 264, y: 245 }, 58, 24)) meadow.move(ground({ x: 264, y: 272 }));
        else meadow.move(ground(p));
        return;
      }
      if (port.mode === 'farm') {
        if (target?.kind === 'worker') {
          props.openEmployee();
          return;
        }
        if (target?.kind === 'hen') {
          pulse = 'h' + target.id;
          pulseAt = clock;
          props.selectAnimal(target.id);
          return;
        }
        const index = beds.findIndex((q) => hit(p, q, 52, 33));
        if (index >= 0) {
          pulse = 'b' + index;
          pulseAt = clock;
          controls.follow(false);
          const q = beds[index],
            screen = camera.screen(q);
          if (screen.y > camera.height - 166 || screen.y < 116 || camera.scale < 0.5)
            camera.focus({ x: q.x, y: q.y + 46 / camera.scale }, Math.max(camera.scale, 0.69));
          props.selectPlot(index);
          return;
        }
        switch (house?.[0]) {
          case 'look':
            port.open('look');
            return;
          case 'warehouse':
            props.openWarehouse();
            return;
          case 'store':
            props.openStore();
            return;
          case 'upgrades':
            props.openUpgrades?.();
            return;
          case 'eggs':
            props.openEggs();
            return;
          case 'pen':
            controls.focus('pen');
            props.openPen();
            return;
        }
        if (p.x > pen.left && p.x < pen.right && p.y > pen.top && p.y < pen.bottom) {
          props.openPen();
          return;
        }
      }
      if (clock - lastTap < 0.34 && hit(p, tapSpot, 26 / camera.scale, 26 / camera.scale)) camera.overview();
      lastTap = clock;
      tapSpot = p;
      props.clearSelection();
    },
  });
  function view(dt: number) {
    const port = props.courtyard,
      mode = port.mode,
      quick = port.panel === 'quick';
    const watch = quick ? 'quick' : mode;
    if (previous !== watch) {
      previous = watch;
      viewTime = 0;
      camera.explore(
        watch !== 'farm',
        watch === 'walk' ? 1.38 : watch === 'pet' || quick ? 2.15 : watch === 'cinema' ? 1.02 : camera.base,
      );
    }
    if (props.pushTarget && props.pushTarget.nonce !== lastPush) {
      lastPush = props.pushTarget.nonce;
      controls.focus(props.pushTarget.section);
    }
    if (props.workerCamera && props.workerCamera.nonce !== lastWorker) {
      lastWorker = props.workerCamera.nonce;
      controls.focus('worker');
      controls.follow(props.workerCamera.follow);
    }
    const target = meadow.target(port);
    if (target) {
      const at = mapPoint(target);
      at.y -= target.y * 34 + (watch === 'walk' ? 27 : 12);
      if (quick) at.y += (camera.height * 0.185) / camera.scale;
      camera.focus(at);
    } else if (mode === 'cinema') {
      if (!reduced) viewTime += dt;
      camera.focus({ x: 630 + Math.sin(viewTime * 0.135) * 407, y: 445 + Math.cos(viewTime * 0.204) * 247 });
    } else if (following && workerVisible) camera.focus(workerPoint);
    camera.tick(dt, reduced || gesture.active);
    if (camera.percent !== lastPct) {
      lastPct = camera.percent;
      hooks.onZoomPercent(lastPct);
    }
  }
  function anchor(p: XY, show = true): Anchor {
    const pt = camera.screen(p);
    return { ...pt, visible: show && pt.x > 0 && pt.x < camera.width && pt.y > 0 && pt.y < camera.height };
  }
  let mapX = NaN, mapY = NaN, mapScale = NaN, mapWidth = 0, mapHeight = 0;
  let farmerX = NaN, farmerY = NaN, farmerText = '';
  function project() {
    const { x, y } = camera.view;
    const { scale, width, height } = camera;
    const changed = x !== mapX || y !== mapY || scale !== mapScale || width !== mapWidth || height !== mapHeight;
    if (changed) {
      mapX = x;
      mapY = y;
      mapScale = scale;
      mapWidth = width;
      mapHeight = height;
      hooks.onMap(
        anchor({ x: trough.x, y: trough.y - 43 }),
        camera.screen(gardenCenter), scale * columnStep, scale * rowStep,
      );
    }
    const label = workerVisible ? workerLabel : '';
    if (label !== farmerText || (workerVisible && (changed || workerPoint.x !== farmerX || workerPoint.y !== farmerY))) {
      farmerX = workerPoint.x;
      farmerY = workerPoint.y;
      farmerText = label;
      hooks.onFarmer({ ...anchor({ x: farmerX, y: farmerY - 66 }, workerVisible), label });
    }
  }
  function render(now: number, dt: number, slow: boolean, navigating: boolean) {
    const port = props.courtyard,
      s = props.snapshot,
      fx = levels[port.life.quality].fx,
      rain = s.weather === 'rain';
    if (!slow) clock += dt;
    const t = reduced ? 0 : clock,
      hour = farmHour(s.now);
    const worker = s.worker;
    workerVisible = worker?.status === 'employed';
    const farmhand = { position: ground(workerPoint), visible: workerVisible };
    let moving = false,
      job = 'idle';
    if (worker && workerVisible) {
      const action = worker.action,
        idle = action ? null : getFarmerIdlePose(worker, now);
      const wp = workerPositionAt(worker, now);
      farmhand.position = gridPointToWorld(wp);
      const next = mapPoint(farmhand.position);
      moving = action ? now < action.arrivedAt : !!idle?.walking;
      if (moving && Math.hypot(next.x - workerPoint.x, next.y - workerPoint.y) > 0.01)
        workerAngle = Math.atan2(next.x - workerPoint.x, next.y - workerPoint.y);
      else if (!moving) workerAngle = 0;
      workerPoint = next;
      job = moving ? 'move' : (action?.task ?? (idle?.kind === 'rest_breeze' ? 'sit' : 'idle'));
      workerLabel = action ? labels[action.task] : (idle?.label ?? 'Nông dân');
    }
    if (!slow) meadow.update(port, farmhand, rain, hour, dt, 0, reduced);
    syncLighting(s.now);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    c.setTransform(canvas.width / camera.width, 0, 0, canvas.height / camera.height, 0, 0);
    c.imageSmoothingQuality = navigating ? 'low' : 'high';
    camera.apply(c);
    if (back.paint(b, s.season, terrainScale, camera)) surfaceChanged = true;
    sprites.begin(hooks.compact, (canvas.width / camera.width) * camera.scale, navigating);
    daily(b, s, t, !reduced, camera);
    picks = [];
    const stack: { y: number; paint: () => void }[] = [];
    const add = (y: number, paint: () => void) => stack.push({ y, paint });
    const bounce = (id: string) =>
      reduced || pulse !== id ? 0 : Math.sin(clamp((clock - pulseAt) * 2.8, 0, 1) * Math.PI);
    const first = s.plots.find((p) => p.status === 'locked');
    for (const p of s.plots) {
      const pt = beds[p.index];
      if (!pt || !camera.intersects(pt.x, pt.y - 15, 64, 60)) continue;
      if (hooks.compact) {
        b.at(pt.x, pt.y, () => bed(b, p, s.season, p === first));
      } else {
        const { sheet, scale } = garden.prepare(p, s.season, p === first, terrainScale);
        c.drawImage(sheet.c.canvas, 0, 0, 120 * scale, 76 * scale, pt.x - 60, pt.y - 36, 120, 76);
      }
      add(pt.y + 11, () =>
        b.at(pt.x, pt.y, () => {
          if (p.cropId) {
            b.at(0, 0, () => sprites.crops(b, p, t, rain), 1, 1 + bounce('b' + p.index) * 0.11);
          }
          bedMarks(b, p, p.index === props.selectedPlot, t);
        }),
      );
    }
    for (const f of birds.update(s.animals, t, dt, rain, s.feed, reduced || slow)) {
      if (!camera.intersects(f.x, f.y, 70)) continue;
      picks.push({
        point: { x: f.x, y: f.y - 14 * f.size },
        w: f.size * 23,
        h: f.size * 20,
        kind: 'hen',
        id: f.animal.id,
      });
      add(f.y, () =>
        b.at(f.x, f.y, () =>
          sprites.bird(b, f, t, props.selectedAnimal === f.animal.id, bounce('h' + f.animal.id)),
        ),
      );
    }
    if (workerVisible && camera.intersects(workerPoint.x, workerPoint.y, 80)) {
      picks.push({
        point: { x: workerPoint.x, y: workerPoint.y - 30 },
        w: 22,
        h: 34,
        kind: 'worker',
        id: 'worker',
      });
      add(workerPoint.y, () =>
        b.at(workerPoint.x, workerPoint.y, () => {
          b.shade(0, 0, 19, 6);
          sprites.actor(
            b,
            workerLook,
            0,
            rain,
            t,
            {
              pose: meadow.greeting && !moving && !worker?.action ? 'rub' : job,
              speed: moving ? 1 : 0,
              angle: workerAngle,
              happy: false,
            },
            true,
          );
        }),
      );
    }
    const hero = meadow.owner,
      at = groundOf(hero);
    if (hero.pose === 'tea' || hero.pose === 'read' || hero.pose === 'sit') at.y -= 12;
    picks.push({ point: { x: at.x, y: at.y - 29 }, w: 22, h: 34, kind: 'person', id: 'owner' });
    if (camera.intersects(at.x, at.y, 85)) add(at.y, () =>
      b.at(at.x, at.y, () => {
        b.shade(0, 1, 19, 6);
        sprites.actor(b, port.life.look, port.rank, rain, t, hero);
      }),
    );
    for (const p of port.life.pets) {
      const w = meadow.pets.get(p.id);
      if (!w || p.mode === 'home') continue;
      const pos = raised(w),
        foot = groundOf(w);
      if (!camera.intersects(pos.x, pos.y, 80)) continue;
      picks.push({ kind: 'pet', id: String(p.id), point: { x: pos.x, y: pos.y - 15 }, w: 20, h: 21 });
      add(foot.y + w.at.y * 32, () => {
        if (w.at.y < 0.6) b.shade(foot.x, foot.y, 16, 5);
        b.at(pos.x, pos.y, () => sprites.pet(b, p.id, p.accessory, s.season, t, w));
        if (w.pose === 'nap') b.text(pos.x + 13, pos.y - 35 + Math.sin(t) * 2, 'z', 11, glint, '#53708b');
      });
    }
    for (const [name, o] of meadow.props) {
      if (!o.visible) continue;
      const q = mapPoint(o.position);
      add(q.y + 45, () => b.at(q.x, q.y - o.position.y * 34, () => toy(b, name, o.angle, t)));
    }
    stack.sort((a, b) => a.y - b.y);
    for (const part of stack) part.paint();
    if (camera.intersects((pen.left + pen.right) / 2, pen.bottom - 16, (pen.right - pen.left) / 2 + 10, 24)) {
      fence(b, pen.left, pen.bottom, pen.right, 9, false, s.season === 'winter');
    }
    night += ((s.phase === 'night' ? 1 : 0) - night) * (reduced ? 1 : 1 - Math.exp(-2 * dt));
    weather(b, s, t, night, fx, !reduced, camera);
    if (meadow.heart.visible) {
      const q = mapPoint(meadow.heart.position);
      b.at(q.x, q.y - meadow.heart.position.y * 43, () => toy(b, 'heart', 0, t));
    }
    if (!reduced) for (const event of props.events) effect(b, event, now);
    if (surfaceChanged && !document.hidden) {
      surfaceChanged = false;
      if (blankSurface(c)) throw new Error('Khung hình Tăng Gia mất lớp bản đồ');
    }
  }
  function resume() {
    if (document.hidden || disposed) return;
    back.clear();
    garden.dispose();
    sprites.dispose();
    surfaceChanged = true;
    frame = 0;
    resize();
  }
  function lost() {
    if (disposed) return;
    cancelAnimationFrame(raf);
    hooks.onError();
  }
  canvas.addEventListener('contextlost', lost);
  document.addEventListener('visibilitychange', resume);
  window.addEventListener('pageshow', resume);
  function tick(ms: number) {
    if (disposed) return;
    raf = requestAnimationFrame(tick);
    if (document.hidden) {
      last = ms;
      frame = 0;
      return;
    }
    const port = props.courtyard;
    const slow = !!props.blocked || (!!port.panel && port.panel !== 'quick');
    const fps = hooks.compact ? 24 : levels[port.life.quality].fps;
    const navigating = !slow && (gesture.active || (
      camera.settling && port.mode === 'farm' && !following && !port.panel
    ));
    // On a gesture, present the live camera every rAF. The bitmap has its
    // own refresh budget independent of touch frequency and display refresh.
    const interval = navigating ? 0 : 1000 / (slow ? 10 : fps);
    // A slightly early rAF at 60 Hz must not accidentally cost a whole frame.
    if (interval !== lastInterval) frame = 0;
    lastInterval = interval;
    if (ms + 0.75 < frame) return;
    frame = (frame && ms - frame < interval ? frame : ms) + interval;
    const dt = clamp((ms - last) / 1000, 0.001, 0.1);
    last = ms;
    try {
      view(dt);
      const reuseMs = navigating ? 1000 / Math.min(fps, 30) : 0;
      if (camera.preparePaint(canvas, ms, reuseMs, surfaceChanged)) {
        const sceneDt = clamp((ms - lastPaint) / 1000, 0.001, 0.1);
        lastPaint = ms;
        render(Date.now(), sceneDt, slow, navigating);
      }
      project();
    } catch (error) {
      cancelAnimationFrame(raf);
      console.error('Tăng Gia 2D', error);
      hooks.onError();
    }
  }
  raf = requestAnimationFrame(tick);
  return {
    controls,
    petLabel: (id: number) => meadow.label(id),
    updateProps(next: SceneProps, reduce: boolean) {
      const changed = props.courtyard.life.quality !== next.courtyard.life.quality;
      props = next;
      reduced = reduce;
      if (changed) resize();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(raf);
      canvas.removeEventListener('contextlost', lost);
      document.removeEventListener('visibilitychange', resume);
      window.removeEventListener('pageshow', resume);
      container.removeAttribute('data-twilight');
      container.style.removeProperty('--farm-twilight');
      observer.disconnect();
      gesture.dispose();
      back.clear();
      garden.dispose();
      sprites.dispose();
      canvas.width = 0;
      canvas.remove();
    },
  };
}
