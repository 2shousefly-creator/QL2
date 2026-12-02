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
  controls: FarmWorldControls;
  updateProps(next: FarmWorldProps, reducedMotion: boolean): void;
  dispose(): void;
};

export function mountFarmThreeScene(
  container: HTMLElement,
  initialProps: FarmWorldProps,
  initialReducedMotion: boolean,
  callbacks: {
    onReady(controls: FarmWorldControls, following: boolean, zoomPercent: number): void;
    onZoomPercent?(zoomPercent: number): void;
    onProjections(proj: FarmThreeProjections): void;
    onError(): void;
  }
): FarmThreeSceneHandle {
  let props = initialProps;
  let reducedMotion = initialReducedMotion;
  let disposed = false;

  const isMobileViewport = container.clientWidth < 600;
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
    alpha: false,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobileViewport ? 1.25 : 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = isMobileViewport ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.touchAction = 'none';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 3.0, 130);

  const textures = new FarmThreeTextures();
  const atmosphere = new FarmThreeAtmosphere(scene);
  const environment = new FarmThreeEnvironment(textures);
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
    const baseDist = width < 540 ? 21.5 : 17.5;
    const dist = baseDist / zoomFactor;
    const offsetY = dist * 0.72;
    const offsetZ = dist * 0.68;
    camera.position.set(camTargetX - offsetZ * 0.22, offsetY, camTargetZ + offsetZ);
    camera.lookAt(camTargetX, 0.2, camTargetZ);
  };

  const updateCameraAspectAndZoomDefaults = () => {
    const nextW = Math.max(1, container.clientWidth);
    const nextH = Math.max(1, container.clientHeight);
    if (viewInitialized && Math.abs(nextW - width) < 2 && Math.abs(nextH - height) < 2) {
      return;
    }
    width = nextW;
    height = nextH;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, width < 600 ? 1.25 : 1.5));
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

  const handleTap = (clientX: number, clientY: number) => {
    if (props.blocked) return;
    const rect = renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects([crops.group, animals.group, farmer.group, environment.group], true);
    for (const h of hits) {
      const target = h.object.userData?.hitTarget as FarmThreeHitTarget | undefined;
      if (target) {
        dispatchHitTarget(target);
        return;
      }
    }
    props.clearSelection();
  };

  const onPointerDown = (e: PointerEvent) => {
    if (props.blocked) return;
    panVelX = 0;
    panVelZ = 0;
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try {
      renderer.domElement.setPointerCapture(e.pointerId);
    } catch {}
    if (activePointers.size === 1) {
      dragStart = { x: e.clientX, y: e.clientY };
      movedDistance = 0;
      wasPinching = false;
      lastMoveMs = performance.now();
    } else if (activePointers.size >= 2) {
      dragStart = null;
      wasPinching = true;
      const pts = [...activePointers.values()];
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
        following = false;
        const nowMove = performance.now();
        const moveDt = Math.max(0.008, (nowMove - lastMoveMs) / 1000);
        lastMoveMs = nowMove;

        const panScale = (width < 540 ? 0.03 : 0.023) / zoomFactor;
        const worldDx = -(dx * 0.96 - dy * 0.22) * panScale;
        const worldDz = -(dy * 1.15 + dx * 0.22) * panScale;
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
    if (wasSingle && dragStart && movedDistance <= 9) {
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
    if (document.hidden) return;

    const perfNow = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (perfNow - lastPerfMs) / 1000));
    lastPerfMs = perfNow;

    const nowMs = Date.now();
    const nowSec = nowMs * 0.001;

    try {
      if (props.pushTarget && props.pushTarget.nonce !== lastPushNonce) {
        lastPushNonce = props.pushTarget.nonce;
        controls.focus(props.pushTarget.section);
      }
      if (props.workerCamera && props.workerCamera.nonce !== lastWorkerNonce) {
        lastWorkerNonce = props.workerCamera.nonce;
        following = props.workerCamera.follow;
        controls.focus('worker');
      }
      if (following && farmer.group.visible) {
        panVelX = 0;
        panVelZ = 0;
        [goalTargetX, goalTargetZ] = clampTarget(farmer.group.position.x, farmer.group.position.z);
      } else if (activePointers.size === 0 && !reducedMotion && (Math.abs(panVelX) > 0.02 || Math.abs(panVelZ) > 0.02)) {
        [goalTargetX, goalTargetZ] = clampTarget(goalTargetX + panVelX * dt, goalTargetZ + panVelZ * dt);
        const friction = Math.pow(0.015, dt);
        panVelX *= friction;
        panVelZ *= friction;
      }

      const isActivelyInteracting = activePointers.size > 0;
      const camSmooth = reducedMotion ? 1 : 1 - Math.exp(-(isActivelyInteracting ? 24 : 11) * dt);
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

      atmosphere.update(dt, nowSec, snap.phase, snap.weather, snap.season, reducedMotion, renderer);
      environment.update(
        snap.season,
        snap.feed,
        atmosphere.nightMix,
        atmosphere.windStrength,
        dt,
        nowSec,
        reducedMotion,
        isRain,
        snap.upgrades
      );
      crops.update(
        snap.plots,
        props.selectedPlot,
        props.events,
        atmosphere.windStrength,
        atmosphere.nightMix,
        dt,
        nowSec,
        reducedMotion
      );
      animals.update(snap.animals, props.selectedAnimal, snap.feed, isRain, dt, nowSec, reducedMotion);
      farmer.update(snap.worker, isNight, dt, nowMs, reducedMotion);

      renderer.render(scene, camera);

      const troughAnchor = projectToScreen(environment.troughHudWorldPos);
      const farmerAnchor = projectToScreen(farmer.worldPos);
      const plotChips: PlotScreenChip[] = [];
      for (let i = 0; i < 24; i++) {
        const p = snap.plots[i];
        if (!p || p.status === 'locked') continue;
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
    } catch {
      disposed = true;
      cancelAnimationFrame(rafId);
      callbacks.onError();
    }
  };

  rafId = requestAnimationFrame(tick);

  return {
    controls,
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
