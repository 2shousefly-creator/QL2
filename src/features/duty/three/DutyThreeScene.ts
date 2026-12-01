import * as THREE from "three";
import type { DutyFilmSpec } from "../dutyFilmCatalog";
import { buildDutyDiorama, type DutyDioramaInstance } from "./DutyFilmDioramas";
import { DutyThreeTextures } from "./DutyThreeTextures";

export type DutyThreeSceneHandle = {
  updateSpec(spec: DutyFilmSpec, filmKey: string, reducedMotion: boolean): void;
  dispose(): void;
};

type TransitionSlot = {
  diorama: DutyDioramaInstance;
  phase: "entering" | "active" | "exiting";
  elapsed: number;
};

const ENTER_DURATION = 0.9;
const EXIT_DURATION = 0.56;
const ENTER_DELAY = 0.12;
const STAGGER_STEP = 0.028;

function easeOutBackSoft(t: number): number {
  const c1 = 1.15;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function easeInCubic(t: number): number {
  return t * t * t;
}

export function mountDutyThreeScene(
  container: HTMLElement,
  initialSpec: DutyFilmSpec,
  initialFilmKey: string,
  initialReducedMotion: boolean,
  onError?: () => void
): DutyThreeSceneHandle {
  let reducedMotion = initialReducedMotion;
  let currentFilmKey = initialFilmKey;
  let disposed = false;

  const isMobile = container.clientWidth < 600;
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance",
    alpha: false,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = isMobile ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";
  renderer.domElement.style.display = "block";
  renderer.domElement.style.touchAction = "pan-y";
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const textures = new DutyThreeTextures();

  // Studio 3-point military lighting: warm key + cool fill/rim for crisp uniform detail without shadow acne
  const ambientLight = new THREE.HemisphereLight(0xe0f2fe, 0x334155, 1.05);
  const keyLight = new THREE.DirectionalLight(0xfff5e0, 2.05);
  keyLight.position.set(5.5, 9.8, 6.8);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(isMobile ? 512 : 1024, isMobile ? 512 : 1024);
  keyLight.shadow.camera.near = 1.5;
  keyLight.shadow.camera.far = 25;
  const sc = 5.6;
  keyLight.shadow.camera.left = -sc;
  keyLight.shadow.camera.right = sc;
  keyLight.shadow.camera.top = sc;
  keyLight.shadow.camera.bottom = -sc;
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 0.035;

  const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.56);
  rimLight.position.set(-5.5, 6.2, -4.5);

  scene.add(ambientLight, keyLight, rimLight);

  const firstDiorama = buildDutyDiorama(initialSpec, textures);
  scene.add(firstDiorama.root);

  const bgColor = new THREE.Color(firstDiorama.bgColor);
  const fogColor = new THREE.Color(firstDiorama.fogColor);
  scene.background = bgColor;
  scene.fog = new THREE.FogExp2(fogColor.getHex(), 0.025);

  // Tight depth frustum (1.5..36) boosts mobile depth-buffer precision and eliminates Z-fighting flicker
  const camera = new THREE.PerspectiveCamera(35, 1, 1.5, 36);
  const camPos = firstDiorama.cameraPos.clone();
  const camTarget = firstDiorama.cameraTarget.clone();
  let goalCamPos = firstDiorama.cameraPos.clone();
  let goalCamTarget = firstDiorama.cameraTarget.clone();
  let goalBgColor = new THREE.Color(firstDiorama.bgColor);
  let goalAmbientInt = firstDiorama.ambientIntensity;
  let goalKeyInt = firstDiorama.keyIntensity;

  // Interactive gentle horizontal inspection orbit (+/- 0.45 rad)
  let dragYaw = 0;
  let activePointer: { id: number; lastX: number } | null = null;

  const onPointerDown = (e: PointerEvent) => {
    activePointer = { id: e.pointerId, lastX: e.clientX };
  };
  const onPointerMove = (e: PointerEvent) => {
    if (!activePointer || activePointer.id !== e.pointerId) return;
    const dx = e.clientX - activePointer.lastX;
    activePointer.lastX = e.clientX;
    dragYaw = THREE.MathUtils.clamp(dragYaw - dx * 0.005, -0.45, 0.45);
  };
  const onPointerUp = (e: PointerEvent) => {
    if (activePointer?.id === e.pointerId) activePointer = null;
  };
  renderer.domElement.addEventListener("pointerdown", onPointerDown);
  renderer.domElement.addEventListener("pointermove", onPointerMove);
  renderer.domElement.addEventListener("pointerup", onPointerUp);
  renderer.domElement.addEventListener("pointercancel", onPointerUp);

  const slots: TransitionSlot[] = [
    { diorama: firstDiorama, phase: "active", elapsed: ENTER_DURATION + 1 },
  ];

  let width = 0;
  let height = 0;
  let viewReady = false;
  const syncSize = () => {
    const nw = Math.max(1, container.clientWidth);
    const nh = Math.max(1, container.clientHeight);
    if (viewReady && Math.abs(nw - width) < 2 && Math.abs(nh - height) < 2) return;
    width = nw;
    height = nh;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, width < 600 ? 1.25 : 1.5));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    if (viewReady) renderer.render(scene, camera);
    viewReady = true;
  };
  syncSize();
  const resizeObserver = new ResizeObserver(() => syncSize());
  resizeObserver.observe(container);

  const applyPerAssetTransition = (slot: TransitionSlot) => {
    if (slot.phase === "active") return;
    if (slot.phase === "exiting") {
      // Offset exiting diorama downward slightly so exiting & entering floor slabs never overlap coplanarly
      slot.diorama.root.position.y = -0.09;
    } else {
      slot.diorama.root.position.y = 0;
    }
    for (const asset of slot.diorama.assets) {
      const delay = asset.staggerIndex * STAGGER_STEP;
      if (slot.phase === "entering") {
        const localT = THREE.MathUtils.clamp(
          (slot.elapsed - ENTER_DELAY - delay) / (ENTER_DURATION * 0.65),
          0,
          1
        );
        const p = localT <= 0 ? 0 : easeOutBackSoft(localT);
        asset.obj.position.copy(asset.restPos).addScaledVector(asset.slideOffset, 1 - p);
        const s = 0.76 + 0.24 * Math.min(1, localT * 1.45);
        asset.obj.scale.setScalar(localT <= 0 ? 0.001 : s);
      } else if (slot.phase === "exiting") {
        const localT = THREE.MathUtils.clamp(
          (slot.elapsed - delay * 0.6) / (EXIT_DURATION * 0.68),
          0,
          1
        );
        const p = easeInCubic(localT);
        asset.obj.position.copy(asset.restPos).addScaledVector(asset.slideOffset, -p * 1.15);
        const s = Math.max(0.001, 1 - p * 0.35);
        asset.obj.scale.setScalar(s);
      }
    }
  };

  let lastPerfMs = performance.now();
  let elapsedSec = 0;
  let rafId = 0;

  const tick = () => {
    if (disposed) return;
    rafId = requestAnimationFrame(tick);
    if (document.hidden) return;

    const perfNow = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (perfNow - lastPerfMs) / 1000));
    lastPerfMs = perfNow;
    elapsedSec += dt;

    try {
      for (let i = slots.length - 1; i >= 0; i--) {
        const slot = slots[i];
        slot.elapsed += dt;
        slot.diorama.update(elapsedSec, dt, reducedMotion);

        if (slot.phase === "entering") {
          const maxAssetTime =
            ENTER_DELAY +
            slot.diorama.assets.length * STAGGER_STEP +
            ENTER_DURATION * 0.65;
          if (reducedMotion || slot.elapsed >= maxAssetTime) {
            slot.phase = "active";
            slot.diorama.root.position.y = 0;
            for (const asset of slot.diorama.assets) {
              asset.obj.position.copy(asset.restPos);
              asset.obj.scale.setScalar(1);
            }
          } else {
            applyPerAssetTransition(slot);
          }
        } else if (slot.phase === "exiting") {
          const maxExitTime =
            slot.diorama.assets.length * STAGGER_STEP * 0.6 + EXIT_DURATION * 0.68;
          if (reducedMotion || slot.elapsed >= maxExitTime) {
            scene.remove(slot.diorama.root);
            slot.diorama.dispose();
            slots.splice(i, 1);
          } else {
            applyPerAssetTransition(slot);
          }
        }
      }

      if (!activePointer && !reducedMotion) {
        dragYaw *= Math.pow(0.18, dt);
      }
      const camBlend = reducedMotion ? 1 : Math.min(1, dt * 4.5);
      camPos.lerp(goalCamPos, camBlend);
      camTarget.lerp(goalCamTarget, camBlend);
      bgColor.lerp(goalBgColor, camBlend);
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(bgColor);
      }
      ambientLight.intensity += (goalAmbientInt - ambientLight.intensity) * camBlend;
      keyLight.intensity += (goalKeyInt - keyLight.intensity) * camBlend;

      const gentleSway = reducedMotion ? 0 : Math.sin(elapsedSec * 0.42) * 0.055;
      const offsetX = camPos.x - camTarget.x;
      const offsetZ = camPos.z - camTarget.z;
      const angle = dragYaw + gentleSway;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      camera.position.set(
        camTarget.x + offsetX * cosA - offsetZ * sinA,
        camPos.y + (reducedMotion ? 0 : Math.sin(elapsedSec * 0.65) * 0.03),
        camTarget.z + offsetX * sinA + offsetZ * cosA
      );
      camera.lookAt(camTarget);

      renderer.render(scene, camera);
    } catch {
      disposed = true;
      cancelAnimationFrame(rafId);
      onError?.();
    }
  };

  rafId = requestAnimationFrame(tick);

  return {
    updateSpec(spec: DutyFilmSpec, filmKey: string, nextReducedMotion: boolean) {
      reducedMotion = nextReducedMotion;
      if (filmKey === currentFilmKey) return;
      currentFilmKey = filmKey;

      for (const slot of slots) {
        if (slot.phase !== "exiting") {
          slot.phase = "exiting";
          slot.elapsed = 0;
        }
      }

      const incoming = buildDutyDiorama(spec, textures);
      scene.add(incoming.root);
      const newSlot: TransitionSlot = {
        diorama: incoming,
        phase: reducedMotion ? "active" : "entering",
        elapsed: 0,
      };
      if (!reducedMotion) {
        applyPerAssetTransition(newSlot);
      }
      slots.push(newSlot);

      goalCamPos = incoming.cameraPos.clone();
      goalCamTarget = incoming.cameraTarget.clone();
      goalBgColor = new THREE.Color(incoming.bgColor);
      goalAmbientInt = incoming.ambientIntensity;
      goalKeyInt = incoming.keyIntensity;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("pointercancel", onPointerUp);
      for (const slot of slots) {
        scene.remove(slot.diorama.root);
        slot.diorama.dispose();
      }
      slots.length = 0;
      textures.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
