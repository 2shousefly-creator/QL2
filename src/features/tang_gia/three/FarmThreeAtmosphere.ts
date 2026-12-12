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
    skyTop: new THREE.Color(0x38b6ff),
    skyBottom: new THREE.Color(0xe8f8ff),
    fogColor: new THREE.Color(0xd9f2ff),
    fogDensity: 0.0062,
    dirColor: new THREE.Color(0xfff8e6),
    dirIntensity: 2.45,
    dirPos: new THREE.Vector3(14, 26, 14),
    hemiSky: new THREE.Color(0xb8eaff),
    hemiGround: new THREE.Color(0x7bc24a),
    hemiIntensity: 1.24,
    ambientIntensity: 0.22,
    exposure: 1.14,
    windStrength: 0.9,
  },
  day_hot_summer: {
    skyTop: new THREE.Color(0x2ca5f5),
    skyBottom: new THREE.Color(0xfff0c7),
    fogColor: new THREE.Color(0xfbe8c4),
    fogDensity: 0.0078,
    dirColor: new THREE.Color(0xffe4ad),
    dirIntensity: 2.75,
    dirPos: new THREE.Vector3(10, 31, 11),
    hemiSky: new THREE.Color(0xc9eeff),
    hemiGround: new THREE.Color(0x8ec848),
    hemiIntensity: 1.28,
    ambientIntensity: 0.24,
    exposure: 1.18,
    windStrength: 0.72,
  },
  day_cool: {
    skyTop: new THREE.Color(0x6cb8e8),
    skyBottom: new THREE.Color(0xebf6fd),
    fogColor: new THREE.Color(0xdbeefa),
    fogDensity: 0.0085,
    dirColor: new THREE.Color(0xf5fbff),
    dirIntensity: 1.78,
    dirPos: new THREE.Vector3(13, 22, 14),
    hemiSky: new THREE.Color(0xcbe4f7),
    hemiGround: new THREE.Color(0x689e52),
    hemiIntensity: 1.24,
    ambientIntensity: 0.22,
    exposure: 1.08,
    windStrength: 1.32,
  },
  day_rain: {
    skyTop: new THREE.Color(0x5c7c9c),
    skyBottom: new THREE.Color(0xa3bcd1),
    fogColor: new THREE.Color(0x94aec4),
    fogDensity: 0.014,
    dirColor: new THREE.Color(0xcde2f5),
    dirIntensity: 1.15,
    dirPos: new THREE.Vector3(11, 20, 12),
    hemiSky: new THREE.Color(0x97b4cf),
    hemiGround: new THREE.Color(0x4c6e46),
    hemiIntensity: 1.08,
    ambientIntensity: 0.16,
    exposure: 1.0,
    windStrength: 1.55,
  },
  night_calm: {
    skyTop: new THREE.Color(0x13264a),
    skyBottom: new THREE.Color(0x325487),
    fogColor: new THREE.Color(0x223b66),
    fogDensity: 0.009,
    dirColor: new THREE.Color(0xa8cdff),
    dirIntensity: 0.82,
    dirPos: new THREE.Vector3(-12, 22, -10),
    hemiSky: new THREE.Color(0x4672ba),
    hemiGround: new THREE.Color(0x21362b),
    hemiIntensity: 0.92,
    ambientIntensity: 0.1,
    exposure: 1.08,
    windStrength: 0.65,
  },
  night_rain: {
    skyTop: new THREE.Color(0x0f1d38),
    skyBottom: new THREE.Color(0x253e63),
    fogColor: new THREE.Color(0x1a3050),
    fogDensity: 0.015,
    dirColor: new THREE.Color(0x94b8e6),
    dirIntensity: 0.65,
    dirPos: new THREE.Vector3(-10, 19, -8),
    hemiSky: new THREE.Color(0x36598c),
    hemiGround: new THREE.Color(0x1a2b23),
    hemiIntensity: 0.8,
    ambientIntensity: 0.08,
    exposure: 1.0,
    windStrength: 1.55,
  },
} satisfies Record<string, AtmospherePreset & { ambientIntensity: number }>;

const SEASON_PARTICLE_COLORS: Record<SeasonType, number> = {
  spring: 0xfdb5d0,
  summer: 0xe6f89c,
  autumn: 0xf59e0b,
  winter: 0xe8f6ff,
};

export class FarmThreeAtmosphere {
  readonly dirLight: THREE.DirectionalLight;
  readonly hemiLight: THREE.HemisphereLight;
  readonly ambientLight: THREE.AmbientLight;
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

  private afterRain=0;
  private raining=false;
  private skyLight=new THREE.Color();
  private tint=new THREE.Color();
  private solarVector=new THREE.Vector3();
  setDetail(shadow:number,fx:number){
    const map=this.dirLight.shadow;
    this.dirLight.castShadow=shadow>0;
    if(shadow&&map.mapSize.width!==shadow){
      map.mapSize.set(shadow,shadow);
      map.map?.dispose();map.map=null;
      map.needsUpdate=true;
    }
    this.rippleMesh.count=Math.floor(this.rippleCount*fx);
    this.seasonalPoints.geometry.setDrawRange(0,Math.floor(this.seasonalCount*fx));
  }
  constructor(scene: THREE.Scene) {
    this.fog = new THREE.FogExp2(0xd9f2ff, 0.0062);
    scene.fog = this.fog;

    // Sun, moon, scattered stars and high clouds follow the lighting clock.
    const skyGeo = new THREE.SphereGeometry(78, 32, 20);
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uSun: {value:this.solarVector},uDusk:{value:0},uWet:{value:0},uArc:{value:0},uTime:{value:0},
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
        uniform vec3 uSun;
        uniform float uDusk,uTime,uWet,uArc;
        uniform vec3 uTop;
        uniform vec3 uBottom;
        varying vec3 vWorldPos;
        void main() {
          float h = clamp(normalize(vWorldPos).y * 1.45, 0.0, 1.0);
          vec3 col = mix(uBottom, uTop, pow(h, 0.65));
          vec3 dir=normalize(vWorldPos-cameraPosition);
          float r=length(dir-uSun);
          vec2 q=dir.xz/max(.09,dir.y+.06)*3.0+vec2(uTime*.013,0.);
          float cloud=sin(q.x)+sin(q.y*1.7)+cos(q.x*2.1-q.y)+.22*sin(5.*q.y+2.*q.x);
          col=mix(col,vec3(.99,.94,.89),smoothstep(1.3,2.55,cloud)*smoothstep(0.,.25,dir.y)*.42*(1.-uDusk));
          vec3 cell=floor(dir*184.);
          float hash=fract(sin(dot(cell,vec3(12.9898,78.233,45.164)))*43758.5453);
          col+=uDusk*smoothstep(.05,.4,dir.y)*step(.998,hash)*.62*(1.-uWet);
          col+=mix(vec3(1.,.79,.44),vec3(.78,.91,1.),uDusk)*(1.-uWet)*(.47*exp(-r*6.)+1.-smoothstep(.036,.039,r));
          float arc=length(dir.xy-vec2(-.11,-.23));
          col+=vec3(.22,.19,.17)*(1.+cos((arc-.55)*135.+vec3(0.,2.,4.)))*(1.-smoothstep(.012,.037,abs(arc-.55)))*uArc*step(.0,dir.z);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.skyMesh = new THREE.Mesh(skyGeo, this.skyMat);
    scene.add(this.skyMesh);

    this.ambientLight = new THREE.AmbientLight(0xfffdf5, 0.22);
    scene.add(this.ambientLight);

    this.hemiLight = new THREE.HemisphereLight(0xb8eaff, 0x7bc24a, 1.24);
    scene.add(this.hemiLight);

    const isMobile = typeof window !== 'undefined' && window.innerWidth < 600;
    const shadowRes = isMobile ? 512 : 1024;
    this.dirLight = new THREE.DirectionalLight(0xfff8e6, 2.45);
    this.dirLight.position.set(14, 26, 14);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.set(shadowRes, shadowRes);
    this.dirLight.shadow.camera.near = 4;
    this.dirLight.shadow.camera.far = 68;
    this.dirLight.shadow.camera.left = -22;
    this.dirLight.shadow.camera.right = 22;
    this.dirLight.shadow.camera.top = 22;
    this.dirLight.shadow.camera.bottom = -22;
    this.dirLight.shadow.bias = -0.001;
    this.dirLight.shadow.normalBias = 0.035;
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
    renderer?: THREE.WebGLRenderer,
    hour=12, fx=1
  ) {
    const preset = this.pickPreset(phase, weather, season);
    const lerpAlpha = reducedMotion ? 1 : Math.min(1, dt * 3.5);

    this.hemiLight.groundColor.lerp(preset.hemiGround, lerpAlpha);
    this.ambientLight.intensity += ((preset as { ambientIntensity: number }).ambientIntensity - this.ambientLight.intensity) * lerpAlpha;

    if (renderer) {
      renderer.toneMappingExposure += (preset.exposure - renderer.toneMappingExposure) * lerpAlpha;
    }

    // Visual UTC+7 solar clock. The simulation still owns its season and weather.
    const smooth=THREE.MathUtils.smoothstep;
    const light=smooth(hour,4.9,7.15)*(1-smooth(hour,17,19.55));
    const targetNight=1-light;
    const arc=(hour-6)*Math.PI/12;
    const wet=weather==='rain';
    const warmth=(Math.exp(-((hour-6.02)**2)/1.46)+Math.exp(-((hour-17.72)**2)/2.54))*(wet?.29:1);
    const mist=Math.exp(-((hour-5.88)**2)/1.52);
    const u=this.skyMat.uniforms;
    this.solarVector.set(Math.cos(arc),Math.max(.11,Math.abs(Math.sin(arc))),-.36).normalize();
    u.uDusk.value=targetNight;u.uWet.value=wet?.88:0;u.uTime.value=reducedMotion?0:nowSec%86400;
    if(this.raining&&!wet)this.afterRain=100;
    this.raining=wet;
    this.afterRain=Math.max(0,this.afterRain-dt);
    u.uArc.value=wet?0:light*Math.min(1,this.afterRain/20);
    const darkness=wet?PRESETS.night_rain:PRESETS.night_calm;
    const bright=wet?PRESETS.day_rain:this.pickPreset('day',weather,season);
    const mix=(a:THREE.Color,b:THREE.Color,accent:number,k=warmth)=>this.skyLight.copy(a).lerp(b,light).lerp(this.tint.setHex(accent),k);
    u.uTop.value.copy(mix(darkness.skyTop,bright.skyTop,0x9580ca, warmth*.73));
    u.uBottom.value.copy(mix(darkness.skyBottom,bright.skyBottom,0xffa669));
    this.fog.color.copy(mix(darkness.fogColor,bright.fogColor,0xffcc98));
    this.fog.density=.008+mist*.019+(wet?.009:0)+targetNight*.004+(season==='winter'?.005:0);
    this.dirLight.position.copy(this.solarVector).multiplyScalar(34);
    this.dirLight.color.copy(mix(darkness.dirColor,bright.dirColor,0xffb469));
    this.dirLight.intensity=THREE.MathUtils.lerp(darkness.dirIntensity,bright.dirIntensity,light)*(1-.18*warmth);
    this.hemiLight.color.copy(mix(darkness.hemiSky,bright.hemiSky,0xffc7b0,warmth*.67));
    this.hemiLight.intensity=THREE.MathUtils.lerp(darkness.hemiIntensity,bright.hemiIntensity,light)+warmth*.16;
    const drizzle=.7+.3*Math.sin(nowSec*.048);
    this.rainLines.geometry.setDrawRange(0,Math.round(this.rainCount*fx*drizzle)*2);
    this.nightMix += (targetNight - this.nightMix) * lerpAlpha;
    this.windStrength += (preset.windStrength - this.windStrength) * lerpAlpha;

    const isRain = weather === 'rain';
    this.rainLines.visible = isRain && !reducedMotion;
    this.rippleMesh.visible = isRain && !reducedMotion;

    if (isRain && !reducedMotion) {
      const pos = this.rainPositions;
      for (let i = 0; i < this.rainLines.geometry.drawRange.count / 2; i++) {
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

      for (let i = 0; i < this.rippleMesh.count; i++) {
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
      for (let i = 0; i < Math.min(this.seasonalCount,this.seasonalPoints.geometry.drawRange.count); i++) {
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
    this.dirLight.shadow.dispose();
    this.rippleMesh.dispose();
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
