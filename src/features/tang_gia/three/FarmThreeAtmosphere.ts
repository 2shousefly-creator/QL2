import * as THREE from 'three';
import type { DayNightPhase, SeasonType, WeatherType } from '../farmTypes';

type AtmospherePreset = {
  skyTop: THREE.Color;
  skyBottom: THREE.Color;
  fogColor: THREE.Color;
  fogDensity: number;
  dirColor: THREE.Color;
  dirIntensity: number;
  dirPos: THREE.Vector3;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  hemiIntensity: number;
  exposure: number;
  windStrength: number;
};

const PRESETS = {
  day_sunny: {
    skyTop: new THREE.Color(0x52a8f2),
    skyBottom: new THREE.Color(0xdcf0fc),
    fogColor: new THREE.Color(0xcce7f6),
    fogDensity: 0.0085,
    dirColor: new THREE.Color(0xfff4da),
    dirIntensity: 2.25,
    dirPos: new THREE.Vector3(14, 24, 13),
    hemiSky: new THREE.Color(0x9bd7ff),
    hemiGround: new THREE.Color(0x638f40),
    hemiIntensity: 1.05,
    exposure: 1.08,
    windStrength: 0.9,
  },
  day_hot_summer: {
    skyTop: new THREE.Color(0x3a94eb),
    skyBottom: new THREE.Color(0xffe7ba),
    fogColor: new THREE.Color(0xf6dfb8),
    fogDensity: 0.011,
    dirColor: new THREE.Color(0xffdfa3),
    dirIntensity: 2.65,
    dirPos: new THREE.Vector3(8, 30, 10),
    hemiSky: new THREE.Color(0xbce7ff),
    hemiGround: new THREE.Color(0x7d993d),
    hemiIntensity: 1.15,
    exposure: 1.14,
    windStrength: 0.72,
  },
  day_cool: {
    skyTop: new THREE.Color(0x7ca7cb),
    skyBottom: new THREE.Color(0xdbe8f2),
    fogColor: new THREE.Color(0xcfdde8),
    fogDensity: 0.012,
    dirColor: new THREE.Color(0xeef6ff),
    dirIntensity: 1.4,
    dirPos: new THREE.Vector3(12, 20, 14),
    hemiSky: new THREE.Color(0xbad4ea),
    hemiGround: new THREE.Color(0x557a49),
    hemiIntensity: 1.15,
    exposure: 1.0,
    windStrength: 1.32,
  },
  day_rain: {
    skyTop: new THREE.Color(0x475e78),
    skyBottom: new THREE.Color(0x889cb0),
    fogColor: new THREE.Color(0x798ea3),
    fogDensity: 0.019,
    dirColor: new THREE.Color(0xb9d0e8),
    dirIntensity: 0.9,
    dirPos: new THREE.Vector3(10, 19, 12),
    hemiSky: new THREE.Color(0x7f9bb8),
    hemiGround: new THREE.Color(0x3a5239),
    hemiIntensity: 0.98,
    exposure: 0.92,
    windStrength: 1.55,
  },
  night_calm: {
    skyTop: new THREE.Color(0x0d1b36),
    skyBottom: new THREE.Color(0x27436e),
    fogColor: new THREE.Color(0x1a3052),
    fogDensity: 0.011,
    dirColor: new THREE.Color(0x9ec6ff),
    dirIntensity: 0.74,
    dirPos: new THREE.Vector3(-12, 20, -10),
    hemiSky: new THREE.Color(0x3a61a6),
    hemiGround: new THREE.Color(0x1b2d24),
    hemiIntensity: 0.84,
    exposure: 1.04,
    windStrength: 0.65,
  },
  night_rain: {
    skyTop: new THREE.Color(0x0a1326),
    skyBottom: new THREE.Color(0x1c2e48),
    fogColor: new THREE.Color(0x14243a),
    fogDensity: 0.019,
    dirColor: new THREE.Color(0x88addb),
    dirIntensity: 0.56,
    dirPos: new THREE.Vector3(-10, 18, -8),
    hemiSky: new THREE.Color(0x2d4a75),
    hemiGround: new THREE.Color(0x15221c),
    hemiIntensity: 0.72,
    exposure: 0.96,
    windStrength: 1.55,
  },
} satisfies Record<string, AtmospherePreset>;

const SEASON_PARTICLE_COLORS: Record<SeasonType, number> = {
  spring: 0xfdb5d0,
  summer: 0xe6f89c,
  autumn: 0xf59e0b,
  winter: 0xe8f6ff,
};

export class FarmThreeAtmosphere {
  readonly dirLight: THREE.DirectionalLight;
  readonly hemiLight: THREE.HemisphereLight;
  readonly fog: THREE.FogExp2;
  private readonly skyMesh: THREE.Mesh;
  private readonly skyMat: THREE.ShaderMaterial;

  // Rain streaks
  private readonly rainLines: THREE.LineSegments;
  private readonly rainPositions: Float32Array;
  private readonly rainCount = 260;

  // Rain ground ripples
  private readonly rippleMesh: THREE.InstancedMesh;
  private readonly rippleGeo: THREE.RingGeometry;
  private readonly rippleMat: THREE.MeshBasicMaterial;
  private readonly rippleDummy = new THREE.Object3D();
  private readonly rippleCount = 42;

  // Seasonal petals / fireflies / snow
  private readonly seasonalPoints: THREE.Points;
  private readonly seasonalPositions: Float32Array;
  private readonly seasonalMat: THREE.PointsMaterial;
  private readonly seasonalCount = 72;

  nightMix = 0;
  windStrength = 0.9;

  constructor(scene: THREE.Scene) {
    this.fog = new THREE.FogExp2(0xcce7f6, 0.0085);
    scene.fog = this.fog;

    // Sky dome gradient without any floating sun or moon disc
    const skyGeo = new THREE.SphereGeometry(62, 24, 16);
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTop: { value: PRESETS.day_sunny.skyTop.clone() },
        uBottom: { value: PRESETS.day_sunny.skyBottom.clone() },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTop;
        uniform vec3 uBottom;
        varying vec3 vWorldPos;
        void main() {
          float h = clamp(normalize(vWorldPos).y * 1.45, 0.0, 1.0);
          vec3 col = mix(uBottom, uTop, pow(h, 0.65));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.skyMesh = new THREE.Mesh(skyGeo, this.skyMat);
    scene.add(this.skyMesh);

    this.hemiLight = new THREE.HemisphereLight(0x9bd7ff, 0x638f40, 1.05);
    scene.add(this.hemiLight);

    const isMobile = typeof window !== 'undefined' && window.innerWidth < 600;
    const shadowRes = isMobile ? 512 : 1024;
    this.dirLight = new THREE.DirectionalLight(0xfff4da, 2.25);
    this.dirLight.position.set(14, 24, 13);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.set(shadowRes, shadowRes);
    this.dirLight.shadow.camera.near = 4;
    this.dirLight.shadow.camera.far = 64;
    this.dirLight.shadow.camera.left = -18;
    this.dirLight.shadow.camera.right = 18;
    this.dirLight.shadow.camera.top = 18;
    this.dirLight.shadow.camera.bottom = -18;
    this.dirLight.shadow.bias = -0.0012;
    scene.add(this.dirLight);

    // 3D Falling Rain
    this.rainPositions = new Float32Array(this.rainCount * 6);
    for (let i = 0; i < this.rainCount; i++) {
      const rx = ((i * 73) % 34) - 17;
      const ry = ((i * 53) % 16) + 0.5;
      const rz = ((i * 97) % 30) - 15;
      this.setRainSegment(i, rx, ry, rz);
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(this.rainPositions, 3));
    const rainMat = new THREE.LineBasicMaterial({
      color: 0xd6efff,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    this.rainLines = new THREE.LineSegments(rainGeo, rainMat);
    this.rainLines.frustumCulled = false;
    this.rainLines.visible = false;
    scene.add(this.rainLines);

    // Rain splash ripples
    this.rippleGeo = new THREE.RingGeometry(0.14, 0.2, 16);
    this.rippleGeo.rotateX(-Math.PI / 2);
    this.rippleMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    this.rippleMesh = new THREE.InstancedMesh(this.rippleGeo, this.rippleMat, this.rippleCount);
    this.rippleMesh.frustumCulled = false;
    this.rippleMesh.visible = false;
    scene.add(this.rippleMesh);

    // Seasonal floating motes / petals / fireflies / snow
    this.seasonalPositions = new Float32Array(this.seasonalCount * 3);
    for (let i = 0; i < this.seasonalCount; i++) {
      this.seasonalPositions[i * 3] = ((i * 61) % 30) - 15;
      this.seasonalPositions[i * 3 + 1] = ((i * 19) % 6) + 0.5;
      this.seasonalPositions[i * 3 + 2] = ((i * 83) % 26) - 13;
    }
    const seasonalGeo = new THREE.BufferGeometry();
    seasonalGeo.setAttribute('position', new THREE.BufferAttribute(this.seasonalPositions, 3));
    this.seasonalMat = new THREE.PointsMaterial({
      color: 0xfdb5d0,
      size: 0.16,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    this.seasonalPoints = new THREE.Points(seasonalGeo, this.seasonalMat);
    this.seasonalPoints.frustumCulled = false;
    scene.add(this.seasonalPoints);
  }

  private setRainSegment(i: number, x: number, y: number, z: number) {
    const o = i * 6;
    this.rainPositions[o] = x;
    this.rainPositions[o + 1] = y;
    this.rainPositions[o + 2] = z;
    this.rainPositions[o + 3] = x - 0.16;
    this.rainPositions[o + 4] = y - 0.85;
    this.rainPositions[o + 5] = z + 0.08;
  }

  private pickPreset(phase: DayNightPhase, weather: WeatherType | string, season: SeasonType): AtmospherePreset {
    if (phase === 'night') {
      return weather === 'rain' ? PRESETS.night_rain : PRESETS.night_calm;
    }
    if (weather === 'rain') return PRESETS.day_rain;
    if (weather === 'cool') return PRESETS.day_cool;
    if (season === 'summer' && weather === 'sunny') return PRESETS.day_hot_summer;
    return PRESETS.day_sunny;
  }

  update(
    dt: number,
    nowSec: number,
    phase: DayNightPhase,
    weather: WeatherType | string,
    season: SeasonType,
    reducedMotion: boolean,
    renderer?: THREE.WebGLRenderer
  ) {
    const preset = this.pickPreset(phase, weather, season);
    const lerpAlpha = reducedMotion ? 1 : Math.min(1, dt * 3.5);

    (this.skyMat.uniforms.uTop.value as THREE.Color).lerp(preset.skyTop, lerpAlpha);
    (this.skyMat.uniforms.uBottom.value as THREE.Color).lerp(preset.skyBottom, lerpAlpha);
    this.fog.color.lerp(preset.fogColor, lerpAlpha);
    this.fog.density += (preset.fogDensity - this.fog.density) * lerpAlpha;

    this.dirLight.color.lerp(preset.dirColor, lerpAlpha);
    this.dirLight.intensity += (preset.dirIntensity - this.dirLight.intensity) * lerpAlpha;
    this.dirLight.position.lerp(preset.dirPos, lerpAlpha);

    this.hemiLight.color.lerp(preset.hemiSky, lerpAlpha);
    this.hemiLight.groundColor.lerp(preset.hemiGround, lerpAlpha);
    this.hemiLight.intensity += (preset.hemiIntensity - this.hemiLight.intensity) * lerpAlpha;

    if (renderer) {
      renderer.toneMappingExposure += (preset.exposure - renderer.toneMappingExposure) * lerpAlpha;
    }

    const targetNight = phase === 'night' ? 1 : 0;
    this.nightMix += (targetNight - this.nightMix) * lerpAlpha;
    this.windStrength += (preset.windStrength - this.windStrength) * lerpAlpha;

    const isRain = weather === 'rain';
    this.rainLines.visible = isRain;
    this.rippleMesh.visible = isRain && !reducedMotion;

    if (isRain && !reducedMotion) {
      const pos = this.rainPositions;
      for (let i = 0; i < this.rainCount; i++) {
        const o = i * 6;
        let x = pos[o] - dt * 3.2;
        let y = pos[o + 1] - dt * 19;
        let z = pos[o + 2] + dt * 1.4;
        if (y < 0.05) {
          y = 14.5 + ((i * 17) % 4);
          x = ((i * 73) % 34) - 17;
          z = ((i * 97) % 30) - 15;
        }
        this.setRainSegment(i, x, y, z);
      }
      this.rainLines.geometry.attributes.position.needsUpdate = true;

      for (let i = 0; i < this.rippleCount; i++) {
        const life = (nowSec * 1.4 + i * 0.23) % 1;
        const rx = ((i * 89) % 28) - 14;
        const rz = ((i * 67) % 24) - 12;
        const scale = 0.4 + life * 1.5;
        this.rippleDummy.position.set(rx, 0.04, rz);
        this.rippleDummy.scale.set(scale, 1, scale);
        this.rippleDummy.updateMatrix();
        this.rippleMesh.setMatrixAt(i, this.rippleDummy.matrix);
      }
      this.rippleMesh.instanceMatrix.needsUpdate = true;
    }

    const showFireflies = phase === 'night' && !isRain;
    this.seasonalPoints.visible = !isRain && !reducedMotion;
    if (this.seasonalPoints.visible) {
      this.seasonalMat.color.setHex(
        showFireflies ? 0xfde047 : SEASON_PARTICLE_COLORS[season]
      );
      this.seasonalMat.size = showFireflies ? 0.22 : season === 'autumn' ? 0.19 : 0.15;
      this.seasonalMat.opacity = showFireflies
        ? 0.58 + Math.sin(nowSec * 3.2) * 0.35
        : phase === 'night'
          ? 0.42
          : 0.74;

      const arr = this.seasonalPositions;
      for (let i = 0; i < this.seasonalCount; i++) {
        const idx = i * 3;
        if (showFireflies) {
          arr[idx] += Math.sin(nowSec * 0.9 + i) * dt * 0.4;
          arr[idx + 1] = 0.65 + ((i % 7) * 0.28) + Math.sin(nowSec * 1.6 + i * 1.3) * 0.25;
          arr[idx + 2] += Math.cos(nowSec * 0.8 + i * 1.1) * dt * 0.4;
        } else if (season === 'winter') {
          arr[idx] += Math.sin(nowSec + i) * dt * 0.45;
          arr[idx + 1] -= dt * 1.15;
          if (arr[idx + 1] < 0.1) arr[idx + 1] = 7.5;
        } else {
          arr[idx] += dt * (0.55 * this.windStrength);
          arr[idx + 1] -= dt * (season === 'summer' ? 0.25 : 0.65);
          arr[idx + 2] += Math.cos(nowSec * 0.7 + i) * dt * 0.25;
          if (arr[idx] > 15) arr[idx] = -15;
          if (arr[idx + 1] < 0.1) arr[idx + 1] = 6.5;
        }
      }
      this.seasonalPoints.geometry.attributes.position.needsUpdate = true;
    }
  }

  dispose() {
    this.skyMesh.geometry.dispose();
    this.skyMat.dispose();
    this.rainLines.geometry.dispose();
    (this.rainLines.material as THREE.Material).dispose();
    this.rippleGeo.dispose();
    this.rippleMat.dispose();
    this.seasonalPoints.geometry.dispose();
    this.seasonalMat.dispose();
  }
}
