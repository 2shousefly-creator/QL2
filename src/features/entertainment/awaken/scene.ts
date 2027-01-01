import * as T from 'three';
import { CELL, GUARD, ROSTER, SPECS, X, Z, altitude, clamp, isShip, stature, storey, type Kind, type Point, type Side, type Faction } from './arsenal';
import type { Placement } from './commander';
import { STEP, VANISH, progressOf, seenBy, visible, elevation, type Actor, type Battle, type Impact, type Shot } from './battle';
import type { AudioBus } from './audio';
import { Birds } from './birds';
import { Shipment } from './cargo';
import { Stash } from './stash';
import { LOOKS, type Look } from './biomes';
import type { Engine, LandName, Source } from './ambience';
import { Canyon } from './terrain';
import { glimpse, grazed, rims } from './glimpse';
import type { Nature } from './nature';
import { Effects } from './effects';
import { Scars } from './scars';
import { Furrows } from './furrows';
import { Prints, tracked } from './prints';
import { Haze } from './haze';
import { sliding } from './shockwave';
import { Squall } from './squall';
import { Wasteland, smooth } from './wasteland';
import { Emphasis, armyOf } from './emphasis';
import { melting } from './camouflage';
import { parkingScale } from './contacts';
import { SelectionStroke } from './selection';
import { DAYLIGHT, deepen, nightfall, shaded } from './daylight';
import { LEVELS, picture, tune } from './picture';
import { Tiles } from './tiles';
import { Sheaths } from './sheath';
import { handOver, renewSkins, skinGhost, skinKey, skinMaterial, type Ruins, type Skin, type Skins } from './skins';
import { BoneStore, CUT, articulate, dissolving, rising, setDetail, troupe, veiled, type Troupe } from './rig';
import { Sites, hop } from './sites';
import { Puppet, memory, type Memory, type Muzzle } from './motion';
import { Minefield } from './minefield';
import { COS, PITCH, SIN, View } from './view';
import { Strikes, type Aim } from './strike';
import { Tethers } from './tether';
import { Wakes } from './wake';
import { CLIMB, glowOf, poseOf, type Pose } from './warhead';
import { Warheads, type Cut } from './warheads';
import { EXPOSURE, level } from './ballistic';
import { HALVES, poised, unseen, type Flight } from './launcher';

// How coarse the picture may get while a superweapon goes off.
const EASE = [{ grade:0, ratio:1 },{ grade:1, ratio:1 },{ grade:2, ratio:.82 },{ grade:2, ratio:.66 }] as const;
type Batch = Troupe & { puppet: Puppet; fit: number; reach: number };
// Seconds a wreck stays: men, vehicles, special vehicles, helicopters,
// fighters, buildings and ships.
const REST = [2.8,5.5,5.5,1.17,1.17,1.45,3.8];
// Where the engines of what flies on wings blow out, on the model itself.
const STOOD = new T.Euler();
const ENGINES: Partial<Record<Kind, [number, number, number][]>> = {
  su30: [[.36,0,-1.56],[-.36,0,-1.56]], f35: [[0,0,-1.8]], vuc2: [[0,.15,-2.02]],
  ac130: [[1.02,.5,-.32],[-1.02,.5,-.32],[2.1,.53,-.32],[-2.1,.53,-.32]],
};
// Tops of the chimneys and the roof fans that smoke while a workshop is busy.
type Flue = readonly [number, number, number];
const FLUES: Partial<Record<Kind, Record<Faction, readonly Flue[]>>> = {
  barracks: { kc:[[-2,2,-1.9],[.5,2,-1.9]], ld:[[-.5,2.3,-1.8]] },
  factory: { kc:[[-3.3,4.4,-4.02],[-2.58,4,-4.02]], ld:[[-3.25,3.92,-4.02],[-2.59,3.57,-4.02]] },
  special: { kc:[[2.25,4.55,-3.85],[2.8,4.05,-3.85]], ld:[[-2.75,3,.9],[2.75,3,.9]] },
  airfield: { kc:[[4.1,2.16,-3.83],[4.1,1.82,-3.44]], ld:[[-4.12,.67,-2.93],[4.12,.67,-2.54]] },
  // The stack and the cooling tower, or the crown of the storage core and the
  // vents at its feet.
  power: { kc:[[-2.05,5.38,-2.05],[-1.62,2.4,1.15]], ld:[[0,2.6,.02],[.52,.62,1.24],[-.52,.62,1.24]] },
  shipyard: { kc:[[2.1,3.75,-3.4]], ld:[[-2.7,2.65,-2.75],[.5,2.65,-2.75]] },
};
const remembered = new T.Color(.215,.257,.32);
const charred = new T.Color(.31,.24,.19);
const normal = new T.Color(1, 1, 1);
const hit = new T.Color(2.12, 1.38, .91);
const damaged = new T.Color(.65, .61, .57);
// The glow of the works.
const WELD = { kc: new T.Color(1,.44,.1), ld: new T.Color(.16,.7,1) };
const drab = new T.Color(1.2,1.18,1.1);
// Late afternoon sun over the camera's left shoulder, so the faces turned to
// the player are the lit ones and shadows fall away behind each unit.
const UP = new T.Vector3(0,1,0), LEVEL = new T.Quaternion();
const SUN_X = -46, SUN_Y = 54, SUN_Z = 34;
const SUNWARD = new T.Vector3(SUN_X,SUN_Y,SUN_Z).normalize();
// How far past the edges of the picture shadows are worked out. Tall things
// that stand below the lower edge still show their tops.
// Seconds it takes somebody to come into sight.
const APPEAR = .15;
// A fighter that has climbed to this share of its height has lost its shadow:
// the sun is a disc, and from far up a few metres of wing do not cover it.
const DAY = .9;
// Whoever in this crowd comes after the `shady` ones is left out of the shadow
// map, so that nothing below it is dark either.
function fading(mesh: T.InstancedMesh) {
  const {onBeforeShadow,onAfterShadow} = mesh;
  let all = 0;
  mesh.onBeforeShadow = (...q) => { onBeforeShadow.apply(mesh,q); all = mesh.count; mesh.count = Math.min(all,mesh.userData.shady ?? 0); };
  mesh.onAfterShadow = (...q) => { mesh.count = all; onAfterShadow.apply(mesh,q); };
}
const SPARE = 3, NOTHING = new T.Matrix4().makeScale(0,0,0);

// How the shadow map lies in the light of the sun: two axes across the rays,
// turned so that the picture on the ground, `w` by `d`, fills most of it. No
// sample goes to waste on ground that nobody sees.
function layShadow(w: number, d: number) {
  const a = new T.Vector3().crossVectors(UP,SUNWARD).normalize(), b = new T.Vector3().crossVectors(SUNWARD,a);
  let best = Infinity;
  const across = new T.Vector3(), along = new T.Vector3(), x = new T.Vector3(), y = new T.Vector3();
  const span = (v: T.Vector3) => Math.abs(v.x)*w+Math.abs(v.z)*d;
  for (let i=0;i<45;i++) {
    const t = i*Math.PI/90, c = Math.cos(t), s = Math.sin(t);
    x.copy(a).multiplyScalar(c).addScaledVector(b,s);
    y.copy(b).multiplyScalar(c).addScaledVector(a,-s);
    const area = Math.max(span(x),span(y))**2+span(x)*span(y);
    if (area < best) { best = area; across.copy(x); along.copy(y); }
  }
  return { across, along };
}

// Soft sky for reflections on steel, glass and glossy paint. It is filtered
// once at start, so no image has to be downloaded for it.
export function skylight(renderer: T.WebGLRenderer, [horizon,zenith,floor]: Look['dome']) {
  const tone = (c: readonly number[]) => `vec3(${c.map(n => n.toFixed(3)).join(',')})`;
  const sky = new T.Scene();
  const dome = new T.Mesh(new T.SphereGeometry(10,24,16), new T.ShaderMaterial({
    side:T.BackSide,
    vertexShader:'varying vec3 ray; void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`
      varying vec3 ray;
      void main(){
        vec3 d=normalize(ray);
        vec3 c=mix(${tone(horizon)},${tone(zenith)},smoothstep(0.,.62,d.y));
        c=mix(c,${tone(floor)},smoothstep(.03,-.12,d.y));
        c+=vec3(9.,6.7,4.1)*smoothstep(.93,.99,dot(d,normalize(vec3(${SUN_X}.,${SUN_Y}.,${SUN_Z}.))));
        gl_FragColor=vec4(c,1.);
      }`,
  }));
  sky.add(dome);
  const filter = new T.PMREMGenerator(renderer);
  const target = filter.fromScene(sky,.02);
  filter.dispose();
  dome.geometry.dispose();
  dome.material.dispose();
  return target;
}

export class Battlefield {
  private scene = new T.Scene();
  // Whose outline is drawn, and who has a ring under him.
  private marked = new Set<number>();
  private chosen = new Set<Actor>();
  private wrecks: { actor: Actor; start: number; seen?: boolean }[] = [];
  private memories = new WeakMap<Actor, Memory>();
  private bones = new BoneStore();
  private stroke = new SelectionStroke(this.bones.map);
  private sheaths = new Sheaths(this.scene,this.bones.map);
  private depth = articulate(new T.MeshDepthMaterial(),this.bones.map);
  private depthRising = rising(articulate(new T.MeshDepthMaterial(),this.bones.map));
  private depthLeaving = dissolving(articulate(new T.MeshDepthMaterial(),this.bones.map));
  private depthLeavingWork = dissolving(rising(articulate(new T.MeshDepthMaterial(),this.bones.map)));
  private veils = new Map<string, Troupe>();
  // How far those the player does not see have faded away, from 0 to 1, and
  // when that was last looked at.
  private faded = new WeakMap<Actor, number>();
  private before = 0;
  private sites: Sites;
  private tethers: Tethers;
  // When a building was finished. Less than nothing while work goes on.
  private finished = new WeakMap<Actor, number>();
  private mines: Minefield;
  private shipment: Shipment | null = null;
  private stash: Stash | null = null;
  // Nothing has been drawn yet.
  private fresh = true;
  private strikes: Strikes;
  // Rounds that have just left a gun, by the unit that fired them.
  private firing = new Map<Actor, Shot[]>();
  private camera = new T.OrthographicCamera(-1, 1, 1, -1, .1, 200);
  private sun = new T.DirectionalLight();
  // How the shadow map lies, for the shape the screen has now.
  private lay: ReturnType<typeof layShadow> & { shape: number } | null = null;
  private landscape: Canyon;
  private vfx: Effects;
  private warheads: Warheads;
  private scars: Scars;
  private wasteland: Wasteland;
  private furrows: Furrows;
  private prints: Prints;
  private haze: Haze;
  private squall: Squall;
  // Shock waves of a strike from orbit, by the moment they set out.
  private chilled = new Set<number>();
  private wakes: Wakes;
  private birds: Birds | null;
  private emphasis: Emphasis;
  private material = new T.MeshLambertMaterial({ vertexColors: true });
  private paints = new Map<string, T.MeshStandardMaterial>();
  private sky: T.WebGLRenderTarget;
  private renderer: T.WebGLRenderer;
  private batches = new Map<string, Batch>();
  // Fighters too far up to throw a shadow. They are drawn last.
  private readonly high: [a: Actor, alpha: number, now: number, frozen: boolean, dying: number, disguised: boolean, gone: number][] = [];
  private above = false;
  private transform = new T.Object3D();
  private vent: [number, number, number] = [0,0,0];
  private slope = new T.Vector3();
  private tilt = new T.Quaternion();
  private readonly field: Battle['field'];
  private readonly tiles: Tiles;
  private preview: { kind: string; puppet: Puppet; mesh: T.InstancedMesh; address: T.InstancedBufferAttribute; actor: Actor | null } | null = null;
  private previewPaint = new T.MeshLambertMaterial({
    transparent:true, opacity:.72, depthWrite:false,
  });

  constructor(canvas: HTMLCanvasElement, private view: View, private audio: AudioBus,
    private reduced: boolean, nature: Nature, land: Battle['land'],
    private skins: Skins, volumes: T.Texture, ruins: Ruins, scars: T.Texture) {
    const context = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' });
    if (!context) throw new Error('Thiết bị cần hỗ trợ WebGL 2. Hãy bật tăng tốc phần cứng hoặc mở bằng trình duyệt khác.');
    const renderer = this.renderer = new T.WebGLRenderer({ canvas, context, alpha: false, antialias: true });
    renderer.setClearColor(0x000000);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    this.field = land.field;
    const {light,dome,soil,wound,lift} = LOOKS[land.field.biome];
    renderer.toneMappingExposure = light.exposure;
    this.sky = skylight(renderer,dome);
    const sun = this.sun;
    sun.color.setHex(light.sun);
    sun.intensity = light.power;
    sun.castShadow = true;
    sun.shadow.bias = -.00032;
    sun.shadow.normalBias = .03;
    sun.shadow.camera.near = .2;
    sun.shadow.camera.far = 175;
    this.scene.add(new T.HemisphereLight(light.sky, light.ground, light.fill), sun, sun.target);
    this.wakes = new Wakes(reduced);
    this.landscape = new Canyon(this.scene, this.material, nature, land, ruins, this.wakes.uniforms);
    this.birds = reduced ? null : new Birds(this.scene,land.field,this.landscape.shared);
    const height = (x: number, z: number) => land.field.height(x,z);
    this.scars = new Scars(this.scene,scars,this.landscape.track,this.landscape.shared,wound,height,land.field.biome);
    this.wasteland = new Wasteland(this.scene,this.landscape.track,this.landscape.shared,wound,height);
    this.furrows = new Furrows(this.scene,this.landscape.track,this.landscape.shared,wound,land.field.biome,height);
    this.prints = new Prints(this.scene,land.field,this.landscape.guide,this.landscape.shared);
    this.vfx = new Effects(this.scene,soil,volumes,height,this.scars,PITCH,this.landscape.shared);
    this.haze = new Haze(land.field,this.prints,this.vfx);
    this.squall = new Squall(this.scene,land.field,LOOKS[land.field.biome],this.landscape.shared,this.vfx.cataclysm.grain);
    this.wakes.surges(this.landscape.shared.noise);
    this.emphasis = new Emphasis(this.scene,lift);
    const dusk = deepen(new T.ShadowMaterial({ depthWrite: false }),true);
    // Low down, the plane over the plain already covers the foot of a hill.
    const slopes = deepen(new T.ShadowMaterial({ depthWrite: false })), falling = slopes.onBeforeCompile;
    slopes.customProgramCacheKey = () => 'deepen-slope';
    slopes.onBeforeCompile = (shader,renderer) => {
      falling.call(slopes,shader,renderer);
      shader.vertexShader = 'varying float high;\n' + shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nhigh=position.y;');
      shader.fragmentShader = 'varying float high;\n' + shader.fragmentShader.replace('void main() {','void main() {\nif(high<.153) discard;');
    };
    const tiles = this.tiles = new Tiles(dusk);
    tiles.mesh.position.y = .153;
    for (const shade of [tiles.mesh,...this.landscape.hills.map(hill => new T.Mesh(hill,slopes))]) {
      if (shade !== tiles.mesh) shade.position.y = .1;
      shade.receiveShadow = true;
      // Drawn after the river and before the leaves that stand above it.
      shade.renderOrder = -2;
      this.scene.add(shade);
    }
    this.sites = new Sites(this.scene);
    this.tethers = new Tethers(this.scene);
    this.mines = new Minefield(this.scene,this.material);
    this.strikes = new Strikes(this.scene,land.field,this.landscape.sea);
    this.warheads = new Warheads(this.scene,this.bones.map,this.depth,this.sky.texture,light,new T.Vector3(SUN_X,SUN_Y,SUN_Z));
    this.grade();
    tiles.adopt(this.scene.children);
    this.camera.rotation.x = -PITCH;
  }

  get fog() { return this.landscape.fog; }

  // Sets up the level of detail the player or the game has chosen.
  private level = picture.level;
  private grade() {
    const {shadow,soft,dapple,dust} = LEVELS[this.level = picture.level], {shadow:map} = this.sun;
    // Phones keep a smaller shadow map in any case to protect their fill rate.
    const size = shadow || (window.matchMedia('(pointer: coarse)').matches ? 1536 : 2048);
    if (map.mapSize.x !== size) {
      map.mapSize.set(size,size);
      map.map?.dispose();
      map.map = null;
    }
    map.radius = soft ? 1 : 0;
    DAYLIGHT.dapple.value = +dapple;
    this.vfx.dust = dust;
  }

  resize() {
    const { width, height } = this.view;
    // Retain high DPI for small displays, with a fixed fill-rate budget per
    // surface. The HUD has its own backing store for crisp text and markers.
    const ratio = Math.min(window.devicePixelRatio || 1, LEVELS[this.level].dots, Math.sqrt(1_850_000 / (width * height)))*EASE[this.ease].ratio;
    this.renderer.setDrawingBufferSize(width, height, ratio);
    this.stroke.resize(width,height,Math.min(ratio,1.6));
    this.sheaths.resize(width,height,ratio);
    this.wakes.resize(width*ratio,height*ratio,ratio);
  }

  private batch(kind: Kind, side: Side, faction: Faction) {
    const key = kind + side;
    let batch = this.batches.get(key);
    if (!batch) {
      const spec = SPECS[kind], name = skinKey(kind,faction), skin = this.skins.get(name)!;
      // Both armies share one material per texture.
      const id = name + (side === 2 ? '-guard' : '');
      let paint = this.paints.get(id);
      if (!paint) this.paints.set(id,paint = this.dress(skin,kind,side,faction));
      handOver(skin);
      const crew = troupe(skin.coarse,paint,spec.size ? 64 : spec.qs ? Math.ceil(260/spec.qs)+24 : 48);
      crew.mesh.castShadow = crew.mesh.receiveShadow = true;
      crew.mesh.customDepthMaterial = spec.size ? this.depthRising : this.depth;
      if (spec.group === 4) fading(crew.mesh);
      this.scene.add(crew.mesh);
      // Base plates stay clear of the edge of their plot. The moving turret
      // and barrel are free to overhang.
      const fit = !spec.size ? 1 : spec.trim*Math.min(2.9,(spec.radius-.025)/skin.reach);
      batch = { ...crew, puppet: new Puppet(skin.rig,kind,skin.ends,skin.spans), fit, reach:skin.reach };
      this.batches.set(key,batch);
    }
    return batch;
  }

  private dress(skin: Skin, kind: Kind, side: Side, faction: Faction) {
    const paint = skinMaterial(skin,side,this.bones.map);
    paint.envMap = this.sky.texture;
    paint.envMapIntensity = .42;
    shaded(paint,!SPECS[kind].speed);
    if (SPECS[kind].speed) this.emphasis.brighten(paint,armyOf(side,faction)); else rising(paint,WELD[faction]);
    return SPECS[kind].camo ? melting(paint,this.landscape.ground) : paint;
  }
  // The same model for those who are fading out of sight or into it.
  private veil(kind: Kind, side: Side, faction: Faction) {
    const key = kind+side;
    let crew = this.veils.get(key);
    if (!crew) {
      const skin = this.skins.get(skinKey(kind,faction))!, paint = dissolving(this.dress(skin,kind,side,faction)), {size,group} = SPECS[kind];
      // A building fades over the picture the player keeps of it.
      paint.polygonOffset = true;
      paint.polygonOffsetFactor = paint.polygonOffsetUnits = -1;
      crew = troupe(skin.coarse,paint,48);
      crew.mesh.castShadow = crew.mesh.receiveShadow = true;
      crew.mesh.customDepthMaterial = size ? this.depthLeavingWork : this.depthLeaving;
      if (group === 4) fading(crew.mesh);
      crew.mesh.renderOrder = .01;
      this.scene.add(crew.mesh);
      this.veils.set(key,crew);
    }
    return crew;
  }

  private drawPreview(b: Battle, plan: Placement | null) {
    if (this.preview) this.preview.mesh.visible = !!plan;
    if (!plan) return;
    const {kind,point} = plan;
    if (this.preview?.kind !== kind) {
      if (this.preview) {
        this.scene.remove(this.preview.mesh);
        (this.preview.mesh.material as T.Material).dispose();
      }
      const skin = this.skins.get(skinKey(kind,b.factions[0]))!, crew = troupe(skin.geometry,skinGhost(skin,this.previewPaint,this.bones.map),1);
      crew.mesh.renderOrder = 2;
      this.scene.add(crew.mesh);
      this.preview = { ...crew, kind, puppet: new Puppet(skin.rig,kind,skin.ends), actor: null };
    }
    const {mesh,address,puppet} = this.preview!, {fit} = this.batch(kind,0,b.factions[0]);
    const yaw = kind === 'shipyard' ? b.field.seaward(point.x,point.z) : 0, base = this.bones.reserve(puppet.rig.bones.length);
    if (base < 0) return;
    puppet.still();
    puppet.arm.write(this.bones.buffer,base);
    address.setX(0,base);
    address.needsUpdate = true;
    const m = this.transform;
    m.position.set(point.x,kind === 'bastion' ? this.landscape.sea : .19,point.z);
    m.rotation.set(0,yaw,0);
    m.scale.set(fit,storey(fit),fit);
    m.updateMatrix();
    mesh.setMatrixAt(0,m.matrix);
    mesh.instanceMatrix.needsUpdate = true;
    mesh.count = 1;
    this.previewPaint.color.setHex(b.grid.footprintError(0,kind,point) ? 0xff705a : 0xa0ffeb);
  }

  private stature({kind,spec,giant}: Actor) { return spec.speed && !spec.air && !isShip(kind) ? stature(kind,this.view.scale)*giant : 1; }
  // `gone` is how far it has faded away. Once it is out of sight nothing but the
  // model is left of it: no smoke, no outline and no ring.
  private drawActor(a: Actor, alpha: number, now: number, frozen = false, dying = 0, disguised = false, gone = 0) {
    if (!this.above && a.spec.group === 4 && !a.landed && (1+a.lift/altitude(a.kind))*(1-Math.min(1,dying/REST[4])**2*1.34) > DAY) {
      this.high.push([a,alpha,now,frozen,dying,disguised,gone]);
      return;
    }
    const batch = this.batch(a.kind,a.side,a.faction), {puppet} = batch, { mesh, address } = gone ? this.veil(a.kind,a.side,a.faction) : batch;
    const index = mesh.count, lost = !!gone && !visible(a);
    if (index >= address.count) return;
    const base = this.bones.reserve(puppet.rig.bones.length);
    if (base < 0) return;
    const { spec } = a, air = spec.air, walking = spec.group === 0, ship = isShip(a.kind), rest = REST[spec.group];
    const death = dying/rest, fallen = air ? Math.min(1,dying/rest) : 0;
    const drift = fallen*(2-fallen)*22;
    const x = a.oldX + (a.x-a.oldX)*alpha + a.stepX*drift, z = a.oldZ + (a.z-a.oldZ)*alpha + a.stepZ*drift;
    const aim = a.oldAim + (a.aim-a.oldAim)*alpha;
    const yaw = spec.size && a.kind !== 'shipyard' ? a.side ? Math.PI : 0 : a.oldYaw + (a.yaw-a.oldYaw)*alpha;
    // Readable silhouettes at overview zoom without changing collision or range.
    const fit = spec.size ? batch.fit*spec.radius/SPECS[a.kind].radius : 
      spec.speed && !air && !ship ? this.stature(a) : parkingScale(a);
    const m = this.transform, jet = spec.group === 4, sag = jet || a.rope ? (a.oldLift-a.lift)*(1-alpha) : 0,
      hover = air && !a.landed && !dying ? .1*Math.sin(now*2.6+a.id*1.748)*(jet ? Math.max(0,1+a.lift/4.11) : 1) : 0;
    let y = a.landed ? .49 : air ? Math.max(.17,(elevation(a)+sag)*(1-fallen*fallen*1.34))+hover : ship || a.kind === 'bastion' ? this.landscape.sea : elevation(a)+sag+.16;
    // Vehicles lean with the slope they stand on.
    const grade = spec.speed && !ship && !air && a.ground > .02;
    if (spec.speed && !ship) y += a.oldGround+(a.ground-a.oldGround)*alpha-a.ground;
    let tall = 1, swell = 1;
    if (spec.size) {
      tall = storey(fit)*Math.max(.02,1-death**1.7);
      y -= death*death*.64;
      const done = dying ? null : progressOf(a);
      if (!frozen && !dying) {
        if (done != null) {
          this.finished.set(a,-1);
          const w = { half:batch.reach*fit, top:puppet.peak(a.tier+(a.build ? 0 : 1))*tall, front:0, way:a.build ? 1 : 2 };
          w.front = w.top*done;
          this.vfx.works.set(a,w);
          this.sites.draw(a,x,y,z,done,now,w);
        } else {
          let at = this.finished.get(a);
          if (at != null) {
            if (at < 0) { this.finished.set(a,at = now); this.vfx.works.delete(a); }
            tall *= 1+2*hop(now-at);
            swell = 1+hop(now-at);
          }
        }
      }
    } else if (dying && !air && !ship) y -= clamp((dying-rest+.8)/.8,0,1)*spec.height*fit*.8;
    let memo = this.memories.get(a);
    if (!memo || frozen) { memo = memory(); if (!frozen) this.memories.set(a,memo); }
    const heading = puppet.pose(a,memo,x,z,{ now, yaw, aim, fit, dying },frozen);
    puppet.arm.write(this.bones.buffer,base);
    m.position.set(x,y,z);
    m.rotation.set(0,heading,spec.size && death ? .1*death*(a.id%2 ? 1 : -1) : 0);
    if (grade && (!walking || memo.prone)) {
      const {field,slope} = this, d = Math.max(.5,a.box.length*.6);
      slope.set(field.height(x-d,z)-field.height(x+d,z),2*d,field.height(x,z-d)-field.height(x,z+d)).normalize();
      // The rim of the top must not tip anybody over.
      slope.y = Math.max(slope.y,.9);
      this.tilt.setFromUnitVectors(UP,slope.normalize());
      // Men stand upright on any slope and lie flat on it.
      if (walking) this.tilt.slerp(LEVEL,1-memo.prone);
      m.quaternion.premultiply(this.tilt);
    }
    // Pressed into the grass or the snow.
    if (memo.prone) m.position.y -= .07*memo.prone*fit;
    if (a.shove && !frozen && !dying && !spec.size) this.buffet(a,a.shove,now,fit);
    m.scale.set(fit*swell,spec.size ? tall : fit,fit*swell);
    m.updateMatrix();
    if (!frozen && !dying && !lost) {
      this.fire(a,puppet,m.matrix);
      const engines = ENGINES[a.kind];
      if (engines && !a.landed) this.vfx.engines.push({ a, grow:fit, at:engines.map(p => {
        const {x,y,z} = this.slope.fromArray(puppet.hull(p,this.vent)).applyMatrix4(m.matrix);
        return { x, y, z };
      }) });
      if (a.spec.tags) { const {x,y,z} = this.slope.fromArray(puppet.place('drone',this.vent)).applyMatrix4(m.matrix); this.vfx.drones.set(a,{ x, y, z }); }
      const flues = FLUES[a.kind]?.[a.faction];
      if (flues) this.vfx.flues.set(a,flues.map(p => { const {x,y,z} = this.slope.set(...p).applyMatrix4(m.matrix); return { x, y, z }; }));
    }
    const high = y-a.ground;
    if (air && !a.landed && high > .5) {
      // The tip of a wing dips in a turn.
      const way = jet ? high/altitude(a.kind) : 0, low = jet ? .6 : .88, fray = high*(1+way*1.6), left = 1-smooth((way-.2)/(DAY-.2));
      if (way < DAY) {
        const hill = DAYLIGHT.skyward.value;
        this.tiles.aloft(x,high,z,a.box.bound*fit+.9,low,fray,left);
        hill.set(Math.min(hill.x || high*low,high*low),Math.max(hill.y,fray),Math.max(hill.z,left));
      }
    } else this.tiles.cast(x,z,(spec.size ? batch.reach : a.box.bound)*fit+.6,Math.max(.5,y)+(spec.height || 2)*1.6*Math.max(1,spec.size ? tall : fit));
    const color = dying && !ship ? charred : disguised ? drab : frozen ? remembered : a.hit > .39 ? hit : a.hp < spec.hp*.35 ? damaged : normal;
    mesh.setMatrixAt(index,m.matrix);
    mesh.setColorAt(index,color);
    address.setX(index,gone ? veiled(base,gone) : base);
    mesh.count++;
    if (lost) return;
    if (this.marked.has(a.id) && !dying) this.stroke.add(mesh,m.matrix,base,a);
    const coat = frozen || dying ? undefined : this.vfx.coat(a);
    if (coat && (coat.ward || coat.shock)) this.sheaths.add(mesh,m.matrix,base,coat,a.id,(spec.size ? a.radius*1.5 : a.box.bound*1.45*fit)+spec.height*.35*fit+.6);
    if (this.chosen.has(a) && !dying) this.emphasis.circle(x,air ? y-(a.landed ? .24 : .42) : ship ? this.landscape.sea+.05 : a.ground+.172,z,Math.max(.62,fit*(a.box.bound*.6+a.box.width*.5)));
    if (spec.speed && !dying && !air && !disguised) this.emphasis.mark(x,z,fit*a.box.bound*1.2*(1-memo.prone),a.ground);
  }

  // Caught by a shock wave. Men are thrown on their backs and get up again,
  // vehicles rear up and drop back on their springs, ships heel over.
  private buffet(a: Actor, {x,z,at}: Point & { at: number }, now: number, fit: number) {
    const length = Math.hypot(x,z), t = now-at, slide = sliding(length), m = this.transform;
    if (t < 0 || length < .01) return;
    const k = clamp(t/slide,0,1), hard = clamp(length/(2.6*CELL),0,1);
    let lean = 0;
    if (!a.spec.group && !a.spec.air) {
      // In the air, flat on the ground, and up again.
      const down = 1-smooth((t-slide-.35)/.6);
      lean = smooth(t/(slide*.55))*down*(.35+1.15*hard);
      m.position.y += Math.sin(Math.PI*Math.min(1,k*1.15))*length*.17*fit+.16*fit*Math.min(1,lean);
    } else if (a.spec.air || isShip(a.kind)) lean = (.1+.26*hard)*Math.sin(t*3.4)*Math.exp(-t*.95)*(a.spec.air ? 1.35 : 1);
    else {
      lean = (.06+.24*hard)*Math.sin(Math.min(t*7.5,Math.PI+(t*7.5-Math.PI)*1.6))*Math.exp(-t*2.1);
      m.position.y += Math.max(0,lean)*a.box.length*.42;
    }
    this.slope.set(z/length,0,-x/length);
    m.quaternion.premultiply(this.tilt.setFromAxisAngle(this.slope,lean));
  }

  private fade(a: Actor, passed: number) {
    const was = this.faded.get(a) ?? 1, next = clamp(visible(a) ? was-passed/APPEAR : was+passed/VANISH,0,1);
    if (next !== was) this.faded.set(a,next);
    return next;
  }

  // Note where the barrel of the pose just drawn lets go of each new round.
  private fire(a: Actor, puppet: Puppet, matrix: T.Matrix4) {
    const place = (weapon: number, tube: number) => {
      const o = puppet.muzzle(a.faction,weapon,tube,{} as Muzzle), p = this.slope.set(o.x,o.y,o.z).applyMatrix4(matrix);
      o.x = p.x; o.y = p.y; o.z = p.z;
      p.set(o.ux,o.uy,o.uz).transformDirection(matrix);
      o.ux = p.x; o.uy = p.y; o.uz = p.z;
      return o;
    };
    for (const s of this.firing.get(a) ?? []) this.vfx.muzzles.set(s,place(s.arm,s.tube ?? 0));
    if (a.ray || a.spec.wave) this.vfx.nozzles.set(a,place(0,0));
  }

  // The land and every engine that runs near the middle of the screen, those a
  // little way off included: one hears a tank before one sees it. What hides in
  // the fog stays silent.
  private heard = -9;
  private listen(b: Battle, now: number) {
    if (!this.audio.enabled || Math.abs(now-this.heard) < .2) return;
    this.heard = now;
    const v = this.view, {field} = b.land, wide = v.width/v.scale/2, deep = v.height/v.scale/2/SIN, near = clamp(v.scale/30,.55,1.1);
    const sources: Source[] = [];
    for (const a of b.actors) {
      const {spec,kind} = a;
      if (!spec.speed || !spec.group || a.hp <= 0 || !visible(a)) continue;
      const ship = isShip(kind), rotor = spec.group === 3 && kind !== 'vuc2' && kind !== 'ac130', pace = Math.hypot(a.x-a.oldX,a.z-a.oldZ)/STEP;
      if (spec.air && !rotor || !rotor && pace < .3) continue;
      const u = (a.x-v.x)/wide, loud = clamp(1.3-Math.hypot(u,(a.z-v.z)/deep),0,1)**1.6*near*(rotor ? a.landed ? .5 : 1 : .7+.3*Math.min(1,pace/3));
      if (loud < .03) continue;
      const engine: Engine = ship ? 'ship' : rotor ? 'rotor' : tracked(kind) ? 'track' : 'wheel';
      sources.push({ id:a.id, kind:engine, pan:u, loud, pitch:.9+(a.id%7)*.03+(rotor ? 0 : Math.min(.16,pace*.03)) });
    }
    const land: LandName = field.sea && field.biome !== 'snow' ? 'sea' : field.biome;
    this.audio.surround(land,sources);
  }

  private sound = (e: Impact) => this.audio.combat(e, (e.x - this.view.x) * this.view.scale / (this.view.width * .58));

  // The smoke of a superweapon fills the screen and costs far more than any
  // battle does. A device that falls behind gets a coarser picture until the
  // smoke has cleared: first of the cloud, then of everything. What it needed
  // the last time is where the next blast begins.
  private last = 0;
  private pace = 16;
  private calm = 16;
  private changed = 0;
  private ease = 0;
  private known = window.matchMedia('(pointer: coarse)').matches ? 1 : 0;
  private relax() {
    const t = performance.now(), gap = t-this.last, {cataclysm} = this.vfx;
    this.last = t;
    tune(t,gap,cataclysm.busy);
    if (picture.level !== this.level) { this.grade(); this.resize(); }
    if (gap < 250) this.pace += (gap-this.pace)*.12;
    let next = this.ease;
    if (!cataclysm.busy) {
      this.calm = this.pace;
      next = 0;
      // The next cloud starts out right. To change its size halfway costs time.
      cataclysm.grade = EASE[this.known].grade;
    } else if (!next && this.known) next = this.known;
    // A coarser picture of everything has to be set up anew, which is felt as
    // well, so it is the last resort.
    else if (next < EASE.length-1 && this.pace > (EASE[next+1].ratio < 1 ? Math.max(26,this.calm*1.4) : Math.max(21,this.calm*1.2)) && t-this.changed > 420) next++;
    if (next === this.ease) return;
    const was = EASE[this.ease];
    this.ease = next;
    this.changed = t;
    this.known = Math.max(this.known,next);
    cataclysm.grade = EASE[next].grade;
    if (EASE[next].ratio !== was.ratio) this.resize();
  }

  render(b: Battle, dt: number, delay: number, selected: Actor[], plan: Placement | null, aim: Aim | null = null) {
    this.relax();
    this.stroke.begin();
    this.marked.clear();
    this.chosen.clear();
    for (const a of selected) {
      if (a.side || a.spec.size) this.marked.add(a.id); else this.chosen.add(a);
      const goal = a.order?.focus ?? a.order?.quarry;
      if (!a.side && goal && (seenBy(goal,0) || goal.spec.size)) this.marked.add(goal.id);
    }
    const v = this.view;
    const now = b.time + delay;
    const deep = v.height/v.scale/2/SIN+3;
    this.landscape.update(b, now, v.z-deep, v.z+deep);
    this.landscape.litter.show(v);
    this.landscape.mend(this.renderer, now);
    this.scars.update(now);
    this.furrows.update(now);
    this.prints.update(b,delay,v.scale);
    this.haze.update(b,dt,v,a => this.stature(a));
    this.wasteland.update(now,(x,z,cold) => { if (this.view.inView(x,z) && b.lit({x,z})) this.vfx.seep(x,z,cold); });
    const {felled,toppled,struck} = this.landscape, {biome} = b.land.field;
    for (const card of felled) if (v.inView(card.x,card.z)) this.vfx.fell(card,biome);
    // Only fire brings these down. Whoever sees that fire sees them go as well.
    const near = (o: Point) => b.lit(o) || b.effects.some(e => e.open && (e.x-o.x)**2+(e.z-o.z)**2 < (e.size+7)**2);
    for (const [list,down] of [[toppled,true],[struck,false]] as const) for (const o of list) if (v.inView(o.x,o.z) && near(o)) {
      this.vfx.topple(o,biome,down);
      if (down) this.audio.crash(o.kind,o.large,(o.x-v.x)*v.scale/(v.width*.58));
    }
    felled.length = toppled.length = struck.length = 0;
    for (const list of this.landscape.smashed) {
      for (const s of list) if (v.inView(s.x,s.z)) { this.vfx.smash(s); this.audio.smash(s.of,s.by,(s.x-v.x)*v.scale/(v.width*.58)); }
      list.length = 0;
    }
    this.birds?.update(now, v);
    this.wakes.update(b,delay,v);
    for (const e of b.effects) if (e.wreck && v.inView(e.x,e.z)) {
      if (this.wrecks.length >= 44) this.wrecks.shift();
      this.wrecks.push({ actor:e.wreck, start:now, seen:e.seen });
    }
    for (const e of b.effects) if (e.type === 'impact' && (e.gun === 'nuke' || e.gun === 'orbital')) {
      this.wasteland.add(e.x,e.z,e.size,e.gun === 'orbital',now);
      this.furrows.add(e.x,e.z,e.size,now);
      if (e.gun === 'orbital') for (const g of b.land.gales) if (g.x === e.x && g.z === e.z) this.chilled.add(g.at);
      this.scars.wipe(e.x,e.z,e.size);
    } else if (e.force && !e.wet) this.landscape.pound(e.x,e.z,e.size,e.force,now);
    for (const {cast,kind,faction} of b.actors) if (cast && kind === 'super') {
      this.wasteland.await(cast.x,cast.z,cast.radius,faction === 'ld',now);
      this.furrows.await(cast.x,cast.z,cast.radius,now);
    }
    this.draw(b,delay,plan);
    if (this.fresh) { this.wasteland.warm(this.renderer); this.furrows.warm(this.renderer); }
    // One at a time. The wound itself comes first.
    if (!this.wasteland.paint(this.renderer)) this.furrows.paint(this.renderer);
    const before = this.scene.children.length;
    if (b.drops) this.shipment ??= new Shipment(this.scene,this.material,b.drops.cargo,this.landscape.sea,() => this.audio.ping());
    else this.stash ??= new Stash(this.scene,this.material);
    this.tiles.adopt(this.scene.children.slice(before));
    this.shipment?.draw(b,now,v,this.vfx);
    this.stash?.draw(b,now,v);
    this.vfx.update(b, dt, delay, PITCH, v.inView, this.sound);
    // While the game stands still nobody is heard.
    if (dt > 0) this.listen(b,now);
    this.vfx.cataclysm.draw(now,v,this.reduced,this.renderer);
    const shake = this.reduced ? 0 : Math.max(this.vfx.shake,this.vfx.cataclysm.shake);
    v.shakeX = shake * Math.sin(now * 171);
    v.shakeZ = shake * Math.sin(now * 133);
    this.vfx.cataclysm.aim(v);
    this.squall.draw(b.land.gales,g => this.chilled.has(g.at),now,v,this.vfx.cataclysm.grade,this.renderer);
    const cam = this.camera;
    cam.position.set(v.x + v.shakeX, SIN * 95, v.z + COS * 95 + v.shakeZ);
    cam.right = v.width / v.scale / 2;
    cam.left = -cam.right;
    cam.top = v.height / v.scale / 2;
    cam.bottom = -cam.top;
    cam.updateProjectionMatrix();

    const sun = this.sun;
    const shape = Math.round(v.width/v.height*50)/50, shadow = sun.shadow.camera;
    if (this.lay?.shape !== shape) {
      this.lay = { ...layShadow(cam.right,cam.top/SIN), shape };
      shadow.up.copy(this.lay.along);
    }
    const {across,along} = this.lay, w = cam.right+SPARE, d = cam.top/SIN+SPARE;
    const wide = Math.ceil(Math.abs(across.x)*w+Math.abs(across.z)*d), tall = Math.ceil(Math.abs(along.x)*w+Math.abs(along.z)*d);
    // Moved by whole samples, or the edges of the shadows would crawl.
    const step = (axis: T.Vector3, half: number) => { const q = half*2/sun.shadow.mapSize.x, at = axis.x*v.x+axis.z*v.z; return Math.round(at/q)*q-at; };
    sun.target.position.set(v.x,0,v.z).addScaledVector(across,step(across,wide)).addScaledVector(along,step(along,tall));
    sun.position.set(SUN_X,SUN_Y,SUN_Z).add(sun.target.position);
    if (shadow.right !== wide || shadow.top !== tall) {
      shadow.right = wide; shadow.left = -wide;
      shadow.top = tall; shadow.bottom = -tall;
      shadow.updateProjectionMatrix();
    }

    setDetail(1/(v.scale*this.renderer.getPixelRatio()),wide*2/sun.shadow.mapSize.x);
    this.emphasis.finish();
    if (!this.reduced) DAYLIGHT.skyClock.value = now;
    DAYLIGHT.sunMap.value = sun.shadow.map?.depthTexture ?? null;
    DAYLIGHT.sunWay.value = sun.shadow.matrix;
    DAYLIGHT.sunSpan.value.set(.5/wide,.5/tall);
    this.mines.draw(b,now,v);
    this.strikes.draw(b,now,v.inView,aim);
    this.wakes.render(this.renderer,cam,v,SIN);
    this.tiles.finish(v.x,v.z,cam.right+1,cam.top/SIN+1);
    this.warheads.render(this.renderer);
    this.sheaths.render(this.renderer,cam,v.scale);
    if (this.fresh) this.kindle(cam);
    this.renderer.render(this.scene, cam);
    this.stroke.render(this.renderer,cam,v.scale);
    if (this.fresh) { this.fresh = false; this.rehearse(cam); }
  }

  // The shadows of a picture are drawn before its lights are counted, so those of
  // the very first one would be prepared for a world without a sun, and all over
  // again as soon as they change. Hence one empty picture before it.
  private kindle(cam: T.Camera) {
    const hidden = this.scene.children.filter(o => o.visible && !(o as T.Light).isLight);
    for (const o of hidden) o.visible = false;
    this.renderer.render(this.scene,cam);
    for (const o of hidden) o.visible = true;
  }

  // Whatever a battle may show later on is drawn once while the map loads, all
  // of it within one dot in the corner. Otherwise the device would prepare it
  // at the moment it appears, which is mostly in the middle of a blast, and the
  // picture would stand still. Lights stay as they are: another number of them
  // would mean preparing every material again.
  private rehearse(cam: T.Camera) {
    const {renderer,scene} = this, undo: (() => void)[] = [], spares = this.landscape.spares();
    if (spares.length) scene.add(...spares);
    scene.traverse(o => {
      if (!(o as T.Mesh).isMesh && !(o as T.Points).isPoints && !(o as T.Group).isGroup) return;
      if (!o.visible) { o.visible = true; undo.push(() => { o.visible = false; }); }
      // What lies elsewhere on the map as well.
      if (o.frustumCulled) { o.frustumCulled = false; undo.push(() => { o.frustumCulled = true; }); }
      if (o instanceof T.InstancedMesh && !o.count) { o.count = 1; undo.push(() => { o.count = 0; }); }
      const {geometry} = o as T.Mesh;
      if (geometry instanceof T.InstancedBufferGeometry && !geometry.instanceCount) { geometry.instanceCount = 1; undo.push(() => { geometry.instanceCount = 0; }); }
    });
    renderer.setScissor(0,0,1,1);
    renderer.setScissorTest(true);
    renderer.render(scene,cam);
    renderer.setScissorTest(false);
    undo.forEach(f => f());
    if (spares.length) scene.remove(...spares);
    // Both take up room only from the first time they are really needed.
    this.stroke.rest();
    this.sheaths.rest();
  }

  // Pose and place everybody. The effects come after, so that every round
  // starts from the barrel as it is seen in this frame.
  private draw(b: Battle, delay: number, plan: Placement | null) {
    const v = this.view, now = b.time+delay;
    this.firing.clear();
    this.vfx.scale = v.scale;
    const launch = (s: Shot) => {
      if (s.age+delay < 0 || s.age > .2 || this.vfx.muzzles.has(s)) return;
      const list = this.firing.get(s.source);
      if (list) list.push(s); else this.firing.set(s.source,[s]);
    };
    b.shots.forEach(launch);
    for (const e of b.effects) if (e.round) launch(e.round);
    for (const {mesh} of this.batches.values()) mesh.count = 0;
    for (const {mesh} of this.veils.values()) mesh.count = 0;
    this.bones.begin();
    this.sites.begin();
    this.emphasis.begin(v);
    this.tiles.begin();
    DAYLIGHT.skyward.value.set(0,0,0);
    this.sheaths.begin(b.time+delay);
    const alpha = delay/STEP;
    const passed = this.fresh ? Infinity : Math.max(0,now-this.before);
    this.before = now;
    rims.glimpseCount.value = 0;
    for (const a of b.actors) if (a.side) {
      const gone = this.fade(a,passed);
      if (gone < 1 && a.betrayed[0] > now-VANISH && !seenBy(a,0) && v.inView(a.x,a.z))
        glimpse(a.oldX+(a.x-a.oldX)*alpha,a.oldZ+(a.z-a.oldZ)*alpha,a.yaw,a.box,this.stature(a),1-gone);
    }
    for (const a of b.actors) {
      const gone = a.side ? this.faded.get(a) ?? 1 : 0;
      // Of somebody next to one who gave himself away only what is in the light.
      if (gone >= 1 && !a.hidden && grazed(a.x,a.z,a.box.bound) && progressOf(a) == null) { this.drawActor(a,alpha,now,false,0,false,CUT); continue; }
      if (gone >= 1 && !a.hidden || !v.inView(a.x,a.z)) continue;
      if (gone < 1) this.drawActor(a,alpha,now,false,0,false,gone);
      // An enemy in disguise passes for a fishing boat until it opens fire.
      else if (a.hidden && a.spec.cloak?.where === 'calm' && b.lit(a)) this.drawActor(a,alpha,now,false,0,true);
    }
    for (let i=this.wrecks.length-1;i>=0;i--) {
      const { actor:a, start, seen } = this.wrecks[i], age = now-start;
      if (age >= REST[a.spec.group]) this.wrecks.splice(i,1);
      else if (v.inView(a.x,a.z) && (!a.side || seen || b.lit(a))) this.drawActor(a,1,now,false,Math.max(.001,age));
    }
    // A nuclear missile in the air belongs to nobody on the ground: it is seen
    // even when its silo is far away or out of sight.
    this.warheads.begin();
    for (const a of b.actors) if (a.spec.gun === 'nuke' && a.cast) this.drawWarhead(b,a,now);
    for (const f of b.flights) this.drawFlight(f,now);
    // In the first picture one lies deep below the ground, so that all it needs
    // is ready long before the first launch.
    if (this.fresh) b.factions.forEach((faction,side) => {
      if (faction === 'kc') this.addWarhead('super',side as Side,faction,{ x:v.x, y:-60, z:v.z, dx:0, dy:1, dz:0, pace:0, way:0 });
    });
    // So does the outline of a chosen unit and the shine of a warded one, both
    // without any size.
    if (this.fresh && b.actors.length) {
      // Some missions begin without any building.
      this.batch('hq',1,b.factions[1]);
      // Nor are the guards of a site seen before somebody gets there.
      for (const still of [true,false]) {
        const a = b.actors.find(a => a.side === GUARD && !a.spec.speed === still);
        if (a) this.batch(a.kind,a.side,a.faction);
      }
      // Saboteurs are the only ones who take on the colour of the ground.
      const camp = b.factions.indexOf('kc') as 0 | 1;
      for (const look of ['batch','veil'] as const) this[look]('sapper',camp,'kc');
      const {mesh} = this.batch(ROSTER[b.factions[0]][0],0,b.factions[0]);
      for (const side of [1,2] as const) { this.veil(ROSTER[b.factions[1]][0],side,b.factions[1]); this.veil('tower',side,b.factions[1]); }
      this.stroke.add(mesh,NOTHING,0,b.actors[0]);
      this.sheaths.add(mesh,NOTHING,0,{ x:0, z:0, far:1, ward:1, shock:1, hit:1, at:0 },1,0);
    }
    for (const {actor,time} of b.recon.buildings.values())
      if (!b.lit(actor) && v.inView(actor.x,actor.z)) this.drawActor(actor,1,time,true);
    for (const crews of [this.batches,this.veils]) for (const {mesh} of crews.values()) mesh.userData.shady = mesh.count;
    this.above = true;
    for (const p of this.high) this.drawActor(...p);
    this.above = false;
    this.high.length = 0;
    this.drawPreview(b,plan);
    this.sites.finish();
    this.tethers.draw(b,alpha);
    for (const { mesh, address } of this.batches.values()) this.upload(mesh,address);
    for (const { mesh, address } of this.veils.values()) this.upload(mesh,address);
    this.sheaths.finish();
    this.bones.upload();
  }

  private drawWarhead(b: Battle, a: Actor, now: number) {
    const p = poseOf(a,a.cast!,now), v = this.view;
    if (p.way >= CLIMB && (!a.side || b.explored(p)) && v.inView(p.x,p.z-p.y*COS/SIN)) this.addWarhead(a.kind,a.side,a.faction,p,glowOf(a,a.cast!,p.way));
  }
  // A ballistic missile is the very part of the truck that has just left it.
  private drawFlight(f: Flight, now: number) {
    const v = this.view, fit = stature(f.kind,v.scale)*f.source.giant, half = HALVES[f.kind]!*fit, p = poised(f,now,fit,this.ride);
    if (now < f.start || unseen(f)) return;
    p.x += p.dx*half; p.y += p.dy*half; p.z += p.dz*half;
    if (!v.inView(p.x,p.z-p.y*COS/SIN)) return;
    const part = 'load0-'+Math.max(0,f.tube), at = this.batch(f.kind,f.side,f.source.faction).puppet.rig.bones.find(q => q.name === part)!.at;
    // The air heats it on its way down, the faster of the two far more.
    const heat = smooth((-p.dy-.15)/.7)*(f.kind === 'eagle' ? .85 : .4);
    this.addWarhead(f.kind,f.side,f.source.faction,p,heat,part,{ reach:half*1.14+.35, half, wide:(f.kind === 'eagle' ? .28 : .48)*fit, shutter:EXPOSURE, wake:1-.82*clamp(p.way,0,1),
      middle:(out,k) => out.set(at[0],at[1],at[2]+HALVES[f.kind]!).multiplyScalar(k),
      stand:(out,q) => out.setFromEuler(STOOD.set(-Math.PI/2,f.yaw+q.way*.02,0,'YXZ')) });
  }
  private ride = level();
  private addWarhead(kind: Kind, side: Side, faction: Faction, p: Pose, heat = 0, part = 'part', cut?: Cut) {
    const {puppet,fit} = this.batch(kind,side,faction), base = this.bones.reserve(puppet.rig.bones.length);
    if (base < 0) return;
    puppet.only(part);
    puppet.arm.write(this.bones.buffer,base);
    const name = skinKey(kind,faction);
    this.tiles.aloft(p.x,p.y,p.z,cut?.reach ?? 5.1,p.y > 2 ? .7 : 0);
    this.warheads.add(name+side,this.skins.get(name)!,side,base,p,cut ? stature(kind,this.view.scale) : fit,heat,cut);
  }

  private upload(mesh: T.InstancedMesh, address: T.InstancedBufferAttribute) {
    mesh.visible = !!mesh.count;
    if (!mesh.visible) return;
    for (const [attr,size] of [[mesh.instanceMatrix,16],[mesh.instanceColor!,3],[address,1]] as const) {
      attr.clearUpdateRanges();
      attr.addUpdateRange(0,mesh.count*size);
      attr.needsUpdate = true;
    }
  }

  dispose() {
    const materials = new Set<T.Material>(), geometries = new Set<T.BufferGeometry>();
    this.scene.traverse(node => {
      if (node instanceof T.InstancedMesh) node.dispose();
      if (node instanceof T.Mesh) {
        geometries.add(node.geometry);
        materials.add(node.material);
      }
    });
    for (const mat of materials) {
      if (mat instanceof T.MeshBasicMaterial) mat.map?.dispose();
      if (mat instanceof T.ShaderMaterial) { mat.uniforms.atlas?.value?.dispose(); mat.uniforms.sheet?.value?.dispose(); }
      mat.dispose();
    }
    for (const geo of geometries) geo.dispose();
    this.landscape.dispose();
    this.wakes.dispose();
    this.vfx.dispose();
    this.warheads.dispose();
    this.wasteland.dispose();
    this.furrows.dispose();
    this.squall.dispose();
    this.stroke.dispose();
    this.sheaths.dispose();
    this.bones.dispose();
    this.depth.dispose();
    this.sun.shadow.dispose();
    nightfall();
    this.sky.dispose();
    // The skins outlive a match. Only release their copies on this GPU.
    for (const skin of this.skins.values()) skin.map.dispose();
    renewSkins();
    this.renderer.dispose();
    // Or the graphics card would keep all of it until the browser tidies up,
    // and a few matches in a row would be too much for a small phone.
    this.renderer.forceContextLoss();
  }
}
