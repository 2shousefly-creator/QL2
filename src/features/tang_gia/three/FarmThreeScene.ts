import { Meadow } from '../cozy/Meadow';
import { Countryside } from '../cozy/Countryside';
import { levels } from '../cozy/companions';
import { near } from '../cozy/trails';
import * as THREE from 'three';
import { FARM_PEN, plotWorldPoint } from '../farmWorldLayout';
import type { FarmThreeHitTarget } from './FarmThreeCoords';
import { FARM_THREE_BOUNDS, gridPointToWorld, gridToWorld } from './FarmThreeCoords';
import { FarmThreeTextures } from './FarmThreeTextures';
import { FarmThreeEnvironment } from './FarmThreeEnvironment';
import { FarmThreeAtmosphere } from './FarmThreeAtmosphere';
import { FarmThreeCrops } from './FarmThreeCrops';
import { FarmThreeAnimals } from './FarmThreeAnimals';
import { FarmThreeFarmer } from './FarmThreeFarmer';
import type { FarmWorldProps, FarmWorldControls } from '../world/FarmWorldScene';
import type { CompanionPort } from '../cozy/companions';

type SceneProps = FarmWorldProps & { courtyard: CompanionPort };

export type ScreenAnchor = { x: number; y: number; visible: boolean };
export type FarmerScreenAnchor = ScreenAnchor & { label: string };
export type PlotScreenChip = {
  index: number;
  x: number;
  y: number;
  visible: boolean;
};

export type FarmThreeProjections = {
  trough: ScreenAnchor;
  farmer: FarmerScreenAnchor;
  plots: PlotScreenChip[];
};

export type FarmThreeSceneHandle = {
  petLabel(id: number): string;
  controls: FarmWorldControls;
  updateProps(next: SceneProps, reducedMotion: boolean): void;
  dispose(): void;
};

export function mountFarmThreeScene(
  container: HTMLElement,
  initialProps: SceneProps,
  initialReducedMotion: boolean,
  callbacks: {
    onReady(controls: FarmWorldControls, following: boolean, zoomPercent: number): void;
    onZoomPercent?(zoomPercent: number): void;
    onProjections(proj: FarmThreeProjections): void;
    onError(): void;
  },
): FarmThreeSceneHandle {
  let props = initialProps;
  let reducedMotion = initialReducedMotion;
  let disposed = false;

  const friends = new Meadow(initialProps.courtyard);
  let quality = levels[initialProps.courtyard.life.quality],
    adaptive = 1;
  let sampleStart = performance.now(),
    samples = 0,
    lastFrame = 0;
  const density = () => Math.min(window.devicePixelRatio || 1, quality.dpr) * adaptive;
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'default',
    alpha: false,
  });
  renderer.setPixelRatio(density());
  renderer.shadowMap.enabled = quality.shadow > 0;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.touchAction = 'none';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(39, 1, 0.085, 145);

  const textures = new FarmThreeTextures();
  const atmosphere = new FarmThreeAtmosphere(scene);
  const environment = new FarmThreeEnvironment(textures);
  const countryside = new Countryside(environment.group);
  atmosphere.setDetail(quality.shadow, quality.fx);
  scene.add(friends.root, countryside.root);
  const crops = new FarmThreeCrops(textures);
  const animals = new FarmThreeAnimals();
  const farmer = new FarmThreeFarmer();

  scene.add(environment.group, crops.group, animals.group, farmer.group);

  const gardenFocus = gridToWorld(3.8, 6.2);
  let camTargetX = gardenFocus.x;
  let camTargetZ = gardenFocus.z;
  let goalTargetX = gardenFocus.x;
  let goalTargetZ = gardenFocus.z;
  let panVelX = 0;
  let panVelZ = 0;
  let yaw = -0.216,
    pitch = 0.8,
    goalYaw = yaw,
    goalPitch = pitch,
    lastAngle = 0,
    orbitDrag = false;
  let lastTap = -1000,
    previousMode = '',
    elapsed = 0,
    lastTapPoint = { x: 0, y: 0 };
  let lookHeight = 0.2,
    distanceFactor = 1;
  const aim = new THREE.Vector3();
  let overview: { x: number; z: number; yaw: number; pitch: number; zoom: number } | undefined;
  let raisedPitch = 0;
  const sight = new THREE.Ray();
  const corner = new THREE.Vector3();
  const buildings = [
    [-0.675, -10.57, 1.17, 1.02, 1.76],
    [3.375, -6.75, 1.65, 1.35, 2.72],
    [7.425, -6.75, 1.62, 1.12, 2.45],
    [10.125, 1.35, 1.9, 1.55, 2.88],
    [0.675, -2.7, 0.65, 0.65, 1.66],
  ].map(
    ([x, z, w, d, top]) =>
      new THREE.Box3(new THREE.Vector3(x - w, 0, z - d), new THREE.Vector3(x + w, top, z + d)),
  );
  let zoomFactor = 1.0;
  let goalZoom = 1.0;
  let following = false;
  let lastPushNonce = 0;
  let lastWorkerNonce = 0;
  let lastReportedZoom = 100;

  let width = 0;
  let height = 0;
  let viewInitialized = false;

  const clampTarget = (tx: number, tz: number): [number, number] => [
    THREE.MathUtils.clamp(tx, FARM_THREE_BOUNDS.minX, FARM_THREE_BOUNDS.maxX),
    THREE.MathUtils.clamp(tz, FARM_THREE_BOUNDS.minZ, FARM_THREE_BOUNDS.maxZ),
  ];

  const syncCameraTransform = () => {
    const baseDist = width < 540 ? 18.9 : 15.4;
    const dist = (baseDist * distanceFactor) / zoomFactor;
    aim.set(camTargetX, lookHeight, camTargetZ);
    const sx = Math.sin(yaw),
      cz = Math.cos(yaw);
    let required = 0;
    if (distanceFactor < 0.65) {
      // Raise the camera just enough to keep a roof out of the line of sight.
      sight.origin.copy(aim);
      sight.direction.set(sx, 0, cz);
      for (const box of buildings) {
        if (box.containsPoint(aim) || !sight.intersectBox(box, corner)) continue;
        const reach = corner.distanceTo(aim);
        if (reach < dist * Math.cos(pitch))
          required = Math.max(required, Math.atan2(box.max.y + 0.12 - lookHeight, reach));
      }
    }
    raisedPitch = reducedMotion ? required : Math.max(required, raisedPitch - 0.042);
    const tilt = Math.min(1.43, Math.max(pitch, raisedPitch));
    const offset = dist * Math.cos(tilt);
    camera.position.set(camTargetX + offset * sx, lookHeight + dist * Math.sin(tilt), camTargetZ + offset * cz);
    camera.lookAt(aim);
    camera.updateMatrixWorld();
  };

  const updateCameraAspectAndZoomDefaults = () => {
    const nextW = Math.max(1, container.clientWidth);
    const nextH = Math.max(1, container.clientHeight);
    if (viewInitialized && Math.abs(nextW - width) < 2 && Math.abs(nextH - height) < 2) {
      return;
    }
    width = nextW;
    height = nextH;
    renderer.setPixelRatio(density());
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    if (!viewInitialized) {
      viewInitialized = true;
      if (width < 540) {
        zoomFactor = 0.88;
        goalZoom = 0.88;
      }
      syncCameraTransform();
    } else {
      // Immediately re-render after resize so mobile never flashes a blank cleared buffer
      renderer.render(scene, camera);
    }
  };

  updateCameraAspectAndZoomDefaults();
  const resizeObserver = new ResizeObserver(() => updateCameraAspectAndZoomDefaults());
  resizeObserver.observe(container);

  const controls: FarmWorldControls = {
    focus(target) {
      following = false;
      panVelX = 0;
      panVelZ = 0;
      let wp: { x: number; z: number };
      if (target === 'pen') {
        wp = gridToWorld((FARM_PEN.left + FARM_PEN.right) / 2 - 0.5, (FARM_PEN.top + FARM_PEN.bottom) / 2);
      } else if (target === 'worker' && farmer.group.visible) {
        wp = { x: farmer.group.position.x, z: farmer.group.position.z };
      } else if (target === 'center') {
        wp = gridToWorld(8.5, 6.8);
      } else {
        wp = gridToWorld(3.8, 6.2);
      }
      [goalTargetX, goalTargetZ] = clampTarget(wp.x, wp.z);
      if (reducedMotion) {
        camTargetX = goalTargetX;
        camTargetZ = goalTargetZ;
      }
      callbacks.onReady(controls, following, Math.round(goalZoom * 100));
    },
    focusPlot(index) {
      following = false;
      panVelX = 0;
      panVelZ = 0;
      const wp = gridPointToWorld(plotWorldPoint(index));
      [goalTargetX, goalTargetZ] = clampTarget(wp.x, wp.z);
      if (reducedMotion) {
        camTargetX = goalTargetX;
        camTargetZ = goalTargetZ;
      }
      callbacks.onReady(controls, following, Math.round(goalZoom * 100));
    },
    follow(value) {
      following = value;
      panVelX = 0;
      panVelZ = 0;
      callbacks.onReady(controls, following, Math.round(goalZoom * 100));
    },
    zoom(factor) {
      goalZoom = THREE.MathUtils.clamp(goalZoom * factor, 0.48, 1.95);
      if (reducedMotion) zoomFactor = goalZoom;
      callbacks.onZoomPercent?.(Math.round(goalZoom * 100));
    },
    resetZoom() {
      goalYaw = -0.216;
      goalPitch = 0.8;
      panVelX = panVelZ = 0;
      goalZoom = width < 540 ? 0.88 : 1.0;
      if (reducedMotion) zoomFactor = goalZoom;
      callbacks.onZoomPercent?.(Math.round(goalZoom * 100));
    },
    retry() {},
  };

  callbacks.onReady(controls, following, Math.round(zoomFactor * 100));

  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  const activePointers = new Map<number, { x: number; y: number }>();
  let dragStart: { x: number; y: number } | null = null;
  let movedDistance = 0;
  let lastPinchDist = 0;
  let wasPinching = false;
  let lastMoveMs = 0;

  const dispatchHitTarget = (hit: FarmThreeHitTarget) => {
    if (props.blocked) return;
    switch (hit.type) {
      case 'plot':
        crops.triggerTapBounce(hit.index);
        props.selectPlot(hit.index);
        break;
      case 'animal':
        animals.triggerTapJoy(hit.id);
        props.selectAnimal(hit.id);
        break;
      case 'trough':
        props.openTrough();
        break;
      case 'pen':
        props.openPen();
        break;
      case 'eggs':
        props.openEggs();
        break;
      case 'warehouse':
        props.openWarehouse();
        break;
      case 'store':
        props.openStore();
        break;
      case 'upgrades':
        props.openUpgrades?.();
        break;
      case 'worker':
        props.openEmployee();
        break;
    }
  };

  let strokeId: number | undefined;
  let stroked = false;
  const setPointerRay = (clientX: number, clientY: number) => {
    const rect = renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
    return true;
  };

  const handleTap = (clientX: number, clientY: number) => {
    if (props.blocked || !setPointerRay(clientX, clientY)) return;
    const port = props.courtyard;
    const ground = raycaster.ray.intersectPlane(
      new THREE.Plane(new THREE.Vector3(0, 1, 0), 0),
      new THREE.Vector3(),
    );
    if (port.placing) {
      if (ground) port.action(port.placing, port.callEveryone ? -1 : port.selected, near(ground));
      return;
    }
    const hit = friends.hit(raycaster);
    if (hit) {
      port.open(hit.id < 0 ? 'look' : 'quick', hit.id < 0 ? undefined : hit.id);
      return;
    }
    if (raycaster.intersectObject(countryside.house, true).length) {
      port.open('pets');
      return;
    }
    if (port.mode === 'walk') {
      if (ground) friends.move(ground);
      return;
    }
    const hits =
      port.mode === 'farm'
        ? raycaster.intersectObjects([crops.group, animals.group, farmer.group, environment.group], true)
        : [];
    for (const h of hits) {
      const target = h.object.userData?.hitTarget as FarmThreeHitTarget | undefined;
      if (target) {
        dispatchHitTarget(target);
        return;
      }
    }
    if (performance.now() - lastTap < 340 && Math.hypot(clientX - lastTapPoint.x, clientY - lastTapPoint.y) < 30) {
      controls.resetZoom();
      if (port.mode === 'farm') controls.focus('garden');
    }
    lastTap = performance.now();
    lastTapPoint = { x: clientX, y: clientY };
    props.clearSelection();
  };

  const onPointerDown = (e: PointerEvent) => {
    if (props.blocked) return;
    panVelX = 0;
    panVelZ = 0;
    orbitDrag = e.button === 2 || e.shiftKey;
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try {
      renderer.domElement.setPointerCapture(e.pointerId);
    } catch {}
    if (activePointers.size === 1) {
      strokeId = undefined;
      stroked = false;
      if (
        !orbitDrag &&
        props.courtyard?.mode === 'pet' &&
        !props.courtyard.placing &&
        setPointerRay(e.clientX, e.clientY)
      ) {
        const pet = friends.hit(raycaster);
        if (pet && pet.id >= 0) strokeId = pet.id;
      }
      dragStart = { x: e.clientX, y: e.clientY };
      movedDistance = 0;
      wasPinching = false;
      lastMoveMs = performance.now();
    } else if (activePointers.size >= 2) {
      dragStart = null;
      wasPinching = true;
      const pts = [...activePointers.values()];
      lastAngle = Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x);
      lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!activePointers.has(e.pointerId)) return;
    const prev = activePointers.get(e.pointerId)!;
    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointers.size === 1 && dragStart && !wasPinching) {
      movedDistance += Math.hypot(dx, dy);
      if (movedDistance > 6) {
        if (strokeId !== undefined) {
          if (!stroked) props.courtyard?.action('stroke', strokeId);
          stroked = true;
          return;
        }
        if (following) {
          following = false;
          callbacks.onReady(controls, false, Math.round(zoomFactor * 100));
        }
        if (orbitDrag || props.courtyard?.mode === 'walk' || props.courtyard?.mode === 'pet') {
          goalYaw -= dx * 0.008;
          goalPitch = THREE.MathUtils.clamp(goalPitch + dy * 0.006, 0.12, 1.43);
          return;
        }
        const nowMove = performance.now();
        const moveDt = Math.max(0.008, (nowMove - lastMoveMs) / 1000);
        lastMoveMs = nowMove;

        const panScale = (width < 540 ? 0.03 : 0.023) / zoomFactor;
        const worldDx = -(dx * Math.cos(yaw) + dy * 1.15 * Math.sin(yaw)) * panScale;
        const worldDz = -(-dx * Math.sin(yaw) + dy * 1.15 * Math.cos(yaw)) * panScale;
        [goalTargetX, goalTargetZ] = clampTarget(goalTargetX + worldDx, goalTargetZ + worldDz);

        // Smooth EMA flick velocity instead of noisy spikes
        const instVx = THREE.MathUtils.clamp(worldDx / moveDt, -18, 18);
        const instVz = THREE.MathUtils.clamp(worldDz / moveDt, -18, 18);
        panVelX = panVelX * 0.45 + instVx * 0.55;
        panVelZ = panVelZ * 0.45 + instVz * 0.55;
      }
    } else if (activePointers.size >= 2) {
      const pts = [...activePointers.values()];
      const nextDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (lastPinchDist > 4) {
        const angle = Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x);
        goalYaw -= Math.atan2(Math.sin(angle - lastAngle), Math.cos(angle - lastAngle));
        lastAngle = angle;
        goalPitch = THREE.MathUtils.clamp(goalPitch + dy * 0.004, 0.12, 1.43);
        const ratio = THREE.MathUtils.clamp(nextDist / lastPinchDist, 0.85, 1.18);
        goalZoom = THREE.MathUtils.clamp(goalZoom * ratio, 0.48, 1.95);
      }
      lastPinchDist = nextDist;
    }
  };

  const onPointerUp = (e: PointerEvent) => {
    const wasSingle = activePointers.size === 1 && !wasPinching;
    activePointers.delete(e.pointerId);
    try {
      renderer.domElement.releasePointerCapture(e.pointerId);
    } catch {}
    if (e.type === 'pointerup' && !orbitDrag && wasSingle && dragStart && movedDistance <= 6) {
      panVelX = 0;
      panVelZ = 0;
      handleTap(e.clientX, e.clientY);
    }
    if (activePointers.size === 0) {
      dragStart = null;
      lastPinchDist = 0;
      wasPinching = false;
    } else if (activePointers.size === 1) {
      lastPinchDist = 0;
      dragStart = null;
    }
  };

  const onWheel = (e: WheelEvent) => {
    if (props.blocked) return;
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    goalZoom = THREE.MathUtils.clamp(goalZoom * factor, 0.48, 1.95);
  };

  const dom = renderer.domElement;
  const blockMenu = (e: Event) => e.preventDefault();
  dom.addEventListener('contextmenu', blockMenu);
  dom.addEventListener('pointerdown', onPointerDown);
  dom.addEventListener('pointermove', onPointerMove);
  dom.addEventListener('pointerup', onPointerUp);
  dom.addEventListener('pointercancel', onPointerUp);
  dom.addEventListener('wheel', onWheel, { passive: false });

  const projVec = new THREE.Vector3();
  const projectToScreen = (world: THREE.Vector3): ScreenAnchor => {
    projVec.copy(world).project(camera);
    const visible =
      projVec.z >= -1 &&
      projVec.z <= 1 &&
      projVec.x >= -1.08 &&
      projVec.x <= 1.08 &&
      projVec.y >= -1.08 &&
      projVec.y <= 1.08;
    return {
      x: (projVec.x * 0.5 + 0.5) * width,
      y: (-projVec.y * 0.5 + 0.5) * height,
      visible,
    };
  };

  const plotWorldAnchors = Array.from({ length: 24 }, (_, idx) => {
    const wp = gridPointToWorld(plotWorldPoint(idx));
    return new THREE.Vector3(wp.x, 0.92, wp.z);
  });

  let lastPerfMs = performance.now();
  let rafId = 0;

  const tick = () => {
    if (disposed) return;
    rafId = requestAnimationFrame(tick);
    if (document.hidden) {
      lastPerfMs = performance.now();
      samples = 0;
      sampleStart = lastPerfMs;
      return;
    }

    const perfNow = performance.now();
    const port = props.courtyard;
    const next = levels[port.life.quality];
    const slow = props.blocked || (!!port.panel && port.panel !== 'quick');
    const interval = 1000 / (slow ? 12 : next.fps);
    if (perfNow - lastFrame < interval) return;
    lastFrame = perfNow - ((perfNow - lastFrame) % interval);
    if (next !== quality) {
      quality = next;
      adaptive = 1;
      renderer.shadowMap.enabled = quality.shadow > 0;
      atmosphere.setDetail(quality.shadow, quality.fx);
      renderer.setPixelRatio(density());
      samples = 0;
      sampleStart = perfNow;
    }
    if (slow) {
      sampleStart = perfNow;
      samples = 0;
    } else if (++samples && perfNow - sampleStart > 3000) {
      const fps = (samples * 1000) / (perfNow - sampleStart),
        old = adaptive;
      if (fps < quality.fps * 0.77) adaptive = Math.max(0.65, adaptive - 0.1);
      else if (fps > quality.fps * 0.95) adaptive = Math.min(1, adaptive + 0.05);
      if (old !== adaptive) renderer.setPixelRatio(density());
      samples = 0;
      sampleStart = perfNow;
    }
    const dt = Math.min(0.09, Math.max(0.001, (perfNow - lastPerfMs) / 1000));
    lastPerfMs = perfNow;

    const nowMs = Date.now();
    const nowSec = nowMs * 0.001;
    const hour = (nowSec / 3600 + 7) % 24;
    const mode = port.mode;
    if (!slow && !reducedMotion) elapsed += dt;

    try {
      if (props.pushTarget && props.pushTarget.nonce !== lastPushNonce) {
        lastPushNonce = props.pushTarget.nonce;
        controls.focus(props.pushTarget.section);
      }
      if (props.workerCamera && props.workerCamera.nonce !== lastWorkerNonce) {
        lastWorkerNonce = props.workerCamera.nonce;
        controls.focus('worker');
        controls.follow(props.workerCamera.follow);
      }
      const companion = friends.target(port);
      const tracking = !!companion;
      const inOverview = mode === 'farm' && port.panel !== 'quick';
      if (!inOverview && !overview) {
        overview = { x: goalTargetX, z: goalTargetZ, yaw: goalYaw, pitch: goalPitch, zoom: goalZoom };
      }
      if (previousMode !== mode) {
        previousMode = mode;
        panVelX = panVelZ = 0;
        if (mode === 'farm') {
          goalPitch = 0.8;
          goalYaw = -0.216;
          goalZoom = width < 540 ? 0.88 : 1;
        }
        if (mode === 'walk') {
          goalPitch = 0.31;
          goalZoom = 1;
        }
        if (mode === 'pet') {
          goalPitch = 0.41;
          goalZoom = 1;
        }
      }
      if (inOverview && overview) {
        goalTargetX = overview.x;
        goalTargetZ = overview.z;
        goalPitch = overview.pitch;
        goalYaw = overview.yaw;
        goalZoom = overview.zoom;
        overview = undefined;
        panVelX = panVelZ = 0;
      }
      const cinema = mode === 'cinema';
      const visualSpeed = reducedMotion ? 1 : 1 - Math.exp(-6 * dt);
      const followDistance = mode === 'walk' ? 0.32 : friends.playing ? 0.31 : 0.225;
      distanceFactor += ((tracking ? followDistance : cinema ? 0.64 : 1) - distanceFactor) * visualSpeed;
      lookHeight +=
        ((tracking ? (companion?.y ?? 0) + (mode === 'walk' ? 0.8 : 0.6) : 0.2) - lookHeight) * visualSpeed;
      if (cinema) {
        goalYaw += reducedMotion ? 0 : dt * 0.067;
        goalPitch = 0.46 + 0.16 * Math.cos(elapsed * 0.092);
        goalTargetX = Math.sin(elapsed * 0.067) * 5 - 1.5;
        goalTargetZ = -5 + Math.cos(elapsed * 0.103) * 7;
      } else if (companion) {
        [goalTargetX, goalTargetZ] = clampTarget(companion.x, companion.z);
        if (port.panel === 'quick') {
          goalTargetX += Math.sin(goalYaw) * 0.79;
          goalTargetZ += Math.cos(goalYaw) * 0.79;
        }
        panVelX = panVelZ = 0;
      } else if (following && farmer.group.visible) {
        panVelX = 0;
        panVelZ = 0;
        [goalTargetX, goalTargetZ] = clampTarget(farmer.group.position.x, farmer.group.position.z);
      } else if (
        activePointers.size === 0 &&
        !reducedMotion &&
        (Math.abs(panVelX) > 0.02 || Math.abs(panVelZ) > 0.02)
      ) {
        [goalTargetX, goalTargetZ] = clampTarget(goalTargetX + panVelX * dt, goalTargetZ + panVelZ * dt);
        const friction = Math.pow(0.015, dt);
        panVelX *= friction;
        panVelZ *= friction;
      }

      const isActivelyInteracting = activePointers.size > 0;
      const camSmooth = reducedMotion ? 1 : 1 - Math.exp(-(isActivelyInteracting ? 24 : 11) * dt);
      yaw += (goalYaw - yaw) * camSmooth;
      pitch += (goalPitch - pitch) * camSmooth;
      camTargetX += (goalTargetX - camTargetX) * camSmooth;
      camTargetZ += (goalTargetZ - camTargetZ) * camSmooth;
      zoomFactor += (goalZoom - zoomFactor) * (reducedMotion ? 1 : 1 - Math.exp(-16 * dt));
      syncCameraTransform();

      const roundedZoom = Math.round(zoomFactor * 100);
      if (roundedZoom !== lastReportedZoom) {
        lastReportedZoom = roundedZoom;
        callbacks.onZoomPercent?.(roundedZoom);
      }

      const snap = props.snapshot;
      const isNight = snap.phase === 'night';
      const isRain = snap.weather === 'rain';

      atmosphere.update(
        dt,
        nowSec,
        snap.phase,
        snap.weather,
        snap.season,
        reducedMotion,
        renderer,
        hour,
        quality.fx,
      );
      countryside.update(
        dt,
        elapsed,
        atmosphere.nightMix,
        hour,
        snap.season,
        isRain,
        quality.fx,
        quality.grass,
        snap.upgrades,
        camera.position,
      );
      environment.update(
        snap.season,
        snap.feed,
        atmosphere.nightMix,
        atmosphere.windStrength,
        dt,
        nowSec,
        reducedMotion,
        isRain,
        snap.upgrades,
      );
      crops.update(
        snap.plots,
        props.selectedPlot,
        props.events,
        atmosphere.windStrength,
        atmosphere.nightMix,
        dt,
        nowSec,
        reducedMotion,
      );
      animals.update(snap.animals, props.selectedAnimal, snap.feed, isRain, dt, nowSec, reducedMotion);
      if (!slow) friends.update(port, farmer.group, isRain, snap.season, hour, dt, yaw, reducedMotion);
      farmer.greeting = friends.greeting;
      farmer.update(snap.worker, isNight, dt, nowMs, reducedMotion);

      renderer.render(scene, camera);

      const troughAnchor = projectToScreen(environment.troughHudWorldPos);
      const farmerAnchor = projectToScreen(farmer.worldPos);
      const plotChips: PlotScreenChip[] = [];
      for (let i = 0; i < 24; i++) {
        const p = snap.plots[i];
        if (!p || p.status === 'locked') continue;
        if (!props.showPlotInfo || zoomFactor < 0.77 || port.mode !== 'farm') continue;
        if (p.status === 'ready' || p.pest || p.thirsty || props.selectedPlot === i) {
          const sa = projectToScreen(plotWorldAnchors[i]);
          if (sa.visible) {
            plotChips.push({ index: i, x: sa.x, y: sa.y, visible: true });
          }
        }
      }

      callbacks.onProjections({
        trough: troughAnchor,
        farmer: {
          ...farmerAnchor,
          visible: farmer.group.visible && farmerAnchor.visible && Boolean(farmer.currentLabel),
          label: farmer.currentLabel,
        },
        plots: plotChips,
      });
    } catch (error) {
      console.error('Tăng Gia 3D', error);
      cancelAnimationFrame(rafId);
      callbacks.onError();
    }
  };

  rafId = requestAnimationFrame(tick);

  return {
    controls,
    petLabel: (id) => friends.label(id),
    updateProps(next, nextReduced) {
      props = next;
      reducedMotion = nextReduced;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('pointercancel', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      dom.removeEventListener('contextmenu', blockMenu);
      friends.dispose();
      countryside.dispose();
      crops.dispose();
      animals.dispose();
      farmer.dispose();
      environment.dispose();
      atmosphere.dispose();
      textures.dispose();
      renderer.dispose();
      if (dom.parentNode === container) container.removeChild(dom);
    },
  };
}
