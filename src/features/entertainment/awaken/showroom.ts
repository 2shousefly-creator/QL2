import * as T from 'three';
import { SPECS, clamp, gunOf, isShip, shortTurn, type Faction, type Kind, type Profile } from './arsenal';
import { STEP, flight, type Actor, type Battle, type Impact, type Shot } from './battle';
import { LOOKS } from './biomes';
import { advanceShots, arcOf, combatState, drill } from './combat';
import { footprint } from './contacts';
import { Effects } from './effects';
import { HANG, IGNITION, attitude, level } from './ballistic';
import { tubeOf, type Flight } from './launcher';
import { Puppet, memory, type Memory, type Muzzle } from './motion';
import { BoneStore, articulate, troupe, type Troupe } from './rig';
import { skylight } from './scene';
import { loadSkin, skinMaterial, type Skin } from './skins';
import { loadVolumes } from './volumes';

// Where the model is on the canvas, and how far its outline is from there
// into any direction.
export type Outline = { x: number; y: number; reach: (angle: number) => number };
type Model = { skin: Skin; crew: Troupe; paint: T.MeshStandardMaterial; puppet: Puppet; actor: Actor; memory: Memory;
  // Size on the turntable, how high the model stands or hovers, and the points
  // that stick out furthest.
  scale: number; lift: number; hull: T.Vector3[] };

// What the exhibit does over and over: rest, drive off, stop and shoot.
// Guns that have to be set up first get the time for it on top.
const REST = 2.6, DRIVE = 2.8, SHOOT = 4.4;
const PITCH = .5, FOV = 24;
// Every model fills the same frame, half as wide and half as high as this,
// however large the real thing is.
const WIDE = 1.66, HIGH = 1.3;
// Rounds vanish this far from the middle of the table.
const EDGE = 3.4;
// Where each weapon finds its target, as an angle off the bow. Most have it
// dead ahead, and those with a ring of their own look somewhere else.
const BEARINGS: Partial<Record<Kind, readonly number[]>> = {
  burke:[1.05,.3,1.4], zumwalt:[1.05,-.9], lcs:[.8,.5], gepard:[.35,-.75,1.1], mi171:[0,1.5],
  t90:[0,.7], abrams:[0,-.7], apache:[0,.45], cb90:[.6], jltv:[.5],
};
const bearing = (kind: Kind, weapon: number) => BEARINGS[kind]?.[weapon] ?? 0;

// An actor that no battle knows about, posed by the same code as the troops.
export function mannequin(kind: Kind, faction: Faction, spec: Profile): Actor {
  return {
    box: footprint(kind,spec.radius), ...combatState(kind,spec), armed: kind === 'super', faction, buildTime: 0, upgrading: 0, id: 1, side: 0, kind, spec,
    x: 0, z: 0, oldX: 0, oldZ: 0, stepX: 0, stepZ: 0, radius: spec.radius, tier: 5, stance: 'free', assisting: false, guardPost: null,
    hp: spec.hp, build: 0, yaw: 0, aim: 0, oldYaw: 0, oldAim: 0, stride: 0, moving: false, kick: 0, hit: 0, reload: 0, vision: 0,
    repairing: false, rally: null, queue: [], production: 0, target: null, order: null, next: null, navigateAt: 0, scanAt: 0,
    pushX: 0, pushZ: 0, dodge: 0, stuck: 0, detour: null, detourUntil: 0, pace: 0, spin: 0,
  };
}

// How far a model at rest reaches from its middle, how high it is, and the
// corners of it that stick out furthest.
function measure(skin: Skin) {
  const at = new T.Vector3(), pos = skin.geometry.getAttribute('position'), ways: T.Vector3[] = [];
  for (let i=0;i<64;i++) {
    const y = 1-(i+.5)/32, r = Math.sqrt(1-y*y), a = i*2.39996;
    ways.push(new T.Vector3(r*Math.cos(a),y,r*Math.sin(a)));
  }
  const best = ways.map(() => -Infinity), hull = ways.map(() => new T.Vector3());
  let reach = 0, tip = 0;
  for (let i=0;i<pos.count;i++) { reach = Math.max(reach,Math.hypot(pos.getX(i),pos.getZ(i))); tip = Math.max(tip,pos.getY(i)); }
  // An aerial or a flagpole is no reason to show the whole vehicle smaller, so
  // a model ends where it is last as wide as something solid.
  const SLABS = 48, slabs = Array.from({ length:SLABS },() => [Infinity,-Infinity,Infinity,-Infinity]);
  for (let i=0;i<pos.count;i+=2) {
    at.fromBufferAttribute(pos,i);
    const slab = slabs[Math.min(SLABS-1,Math.max(0,Math.floor(at.y/tip*SLABS)))];
    slab[0] = Math.min(slab[0],at.x); slab[1] = Math.max(slab[1],at.x); slab[2] = Math.min(slab[2],at.z); slab[3] = Math.max(slab[3],at.z);
    for (let k=0;k<ways.length;k++) {
      const far = ways[k].dot(at);
      if (far > best[k]) { best[k] = far; hull[k].copy(at); }
    }
  }
  let solid = SLABS;
  while (solid > 1 && !(Math.hypot(slabs[solid-1][1]-slabs[solid-1][0],slabs[solid-1][3]-slabs[solid-1][2]) > reach*.3)) solid--;
  return { reach, top:tip*solid/SLABS, hull };
}

const rings = () => new T.ShaderMaterial({
  transparent: true, depthWrite: false, blending: T.AdditiveBlending,
  uniforms: { clock: { value: 0 }, pulse: { value: 1 }, tone: { value: new T.Color(.16,.93,.74) } },
  vertexShader: 'varying vec2 p; void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `
    varying vec2 p;
    uniform float clock, pulse;
    uniform vec3 tone;
    float band(float r,float at,float w){ float e=fwidth(r); return smoothstep(at-w-e,at-w+e,r)*(1.-smoothstep(at+w-e,at+w+e,r)); }
    float arc(float a,float n,float fill){ return step(fract(a*n/6.2831853),fill); }
    void main(){
      float r=length(p), a=atan(p.y,p.x)+3.1415927;
      float g=.1*exp(-r*r*5.)+.06*(1.-smoothstep(.0,.8,r));
      g+=band(r,.46,.0035)*.5+band(r,.505,.002)*.3;
      g+=band(r,.635,.026)*(.42+.4*arc(a+clock*.22,3.,.62));
      g+=band(r,.7,.006)*arc(a-clock*.12,72.,.55)*.7;
      g+=band(r,.78,.004)*.5;
      g+=band(r,.855,.018)*arc(a-clock*.1+.7,4.,.42)*.75;
      g+=band(r,.93,.008)*arc(a+clock*.05,120.,.3)*.5;
      g+=band(r,pulse,.03)*(1.-pulse)*2.4;
      gl_FragColor=vec4(tone*g,g);
    }`,
});

// The turntable behind the research screen: one model on a ring of light.
export class Showroom {
  onPose: ((outline: Outline) => void) | null = null;
  // Pixels on either side of the canvas that something else lies on.
  aside = () => 0;
  private renderer: T.WebGLRenderer;
  private scene = new T.Scene();
  private camera = new T.PerspectiveCamera(FOV,1,.1,60);
  private bones = new BoneStore();
  private depth = articulate(new T.MeshDepthMaterial(),this.bones.map);
  private disc = new T.Mesh(new T.PlaneGeometry(2,2).rotateX(-Math.PI/2),rings());
  private shade = new T.Mesh(new T.PlaneGeometry(9,9).rotateX(-Math.PI/2),new T.ShadowMaterial({ color:0x00100f, opacity:.55, depthWrite:false }));
  private sky: T.WebGLRenderTarget;
  private stage = new T.Object3D();
  private spot = new T.Vector3();
  private model: Model | null = null;
  private wanted = '';
  private width = 1;
  private height = 1;
  private frame = 0;
  private last = 0;
  private clock = 0;
  private cycle = 0;
  private next = 0;
  private road = 0;
  private flash = 0;
  // Real rounds, flames and smoke. They live in the units of the model, on
  // a stage of their own that does not turn with the table.
  private smoke = new T.Group();
  private vfx: Effects | null = null;
  private sheet: T.Texture | null = null;
  private lead = 0;
  // How far the main weapon has come round from the bow.
  private swing = 0;
  // As much of a battle as firing asks for. Nothing checks that it is all here:
  // whatever new in combat.ts a round needs of a battle has to be added.
  private range = { time: 0, tick: 0, winner: null, shots: [] as Shot[], pulses: [] as Battle['pulses'], effects: [] as Impact[], flights: [] as Flight[], actors: [] as Actor[], mines: [],
    lit: () => true, explored: () => true, glimpsed: () => true, charted: () => true, tip: () => undefined, scouts: [0,1].map(() => ({ state: () => 0 })),
    sight: { trace: () => null, eyes: () => 1, bars: () => 1, open: () => true }, land: { batter: () => undefined, inForest: () => false },
    field: { height: () => 0, afloat: () => false, bank: () => 0 } } as unknown as Battle;
  // Something has gone wrong with its weapons. It only drives from then on, as
  // one that stands still looks like a game that has crashed.
  private jammed = false;
  private turn = .62;
  private held = false;
  private idleAt = 0;
  private watcher: ResizeObserver | null = null;

  constructor(private canvas: HTMLCanvasElement, private still = false) {
    const renderer = this.renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
    renderer.setClearColor(0,0);
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    this.sky = skylight(renderer,LOOKS.plains.dome);
    const sun = new T.DirectionalLight(0xfff3dc,3.3), rim = new T.DirectionalLight(0x4ff0d2,1.5);
    sun.position.set(-3.2,5.4,3.6);
    rim.position.set(3.5,2,-4.5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024,1024);
    sun.shadow.bias = -.0006;
    sun.shadow.normalBias = .02;
    Object.assign(sun.shadow.camera,{ left:-2.1, right:2.1, top:2.1, bottom:-2.1, near:.5, far:16 });
    this.disc.scale.setScalar(2.05);
    this.disc.position.y = -.012;
    this.shade.position.y = -.004;
    this.shade.receiveShadow = true;
    this.scene.add(new T.HemisphereLight(0xd6fff4,0x1c3b3b,1.25),sun,rim,this.disc,this.shade,this.smoke);
    void loadVolumes().then(sheet => {
      if (this.gone) return;
      this.sheet = sheet;
      this.vfx = new Effects(this.smoke,{ dust:0x9fb8b2, dirt:0x6f8580, scar:0x0b2a28 },sheet,() => 0,null,PITCH);
    }).catch(() => undefined);
  }
  private gone = false;

  // Follows the size of the canvas and starts the show.
  start() {
    const fit = () => {
      const { clientWidth: w, clientHeight: h } = this.canvas;
      if (w && h) this.resize(w,h,Math.min(window.devicePixelRatio || 1,2));
    };
    this.watcher = new ResizeObserver(fit);
    this.watcher.observe(this.canvas);
    fit();
    const run = (t: number) => {
      this.frame = requestAnimationFrame(run);
      const dt = Math.min(.05,(t-this.last)/1000 || 0);
      this.last = t;
      this.advance(dt);
    };
    this.frame = requestAnimationFrame(run);
  }

  resize(w: number, h: number, ratio: number) {
    this.width = w;
    this.height = h;
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(w,h,false);
    this.camera.aspect = w/h;
    this.camera.updateProjectionMatrix();
    this.frameUp();
  }

  // Keeps the whole model in sight, whichever way the stage is stretched.
  private frameUp() {
    const w = this.width, clear = Math.max(w*.4,w-2*this.aside())/w, {middle} = this;
    const far = Math.max(WIDE/clear/Math.max(.2,this.camera.aspect),HIGH)/Math.tan(FOV*Math.PI/360);
    this.camera.position.set(0,middle+Math.sin(PITCH)*far,Math.cos(PITCH)*far);
    this.camera.lookAt(0,middle,0);
    this.camera.updateMatrixWorld();
  }
  // Height of the middle of the model.
  private middle = .42;

  async show(kind: Kind, faction: Faction, spec: Profile) {
    const name = faction+kind, { model } = this;
    if (this.wanted === name) {
      // The same exhibit with better numbers: pulse instead of a change.
      if (model && model.actor.kind === kind) {
        if (model.actor.spec !== spec) this.flash = 1;
        model.actor.spec = spec;
      }
      return;
    }
    this.wanted = name;
    this.jammed = false;
    const skin = await loadSkin(kind,faction);
    if (this.wanted !== name) return;
    this.clear();
    this.model = this.build(kind,faction,spec,skin);
    this.scene.add(this.model.crew.mesh);
    this.cycle = this.clock = this.road = 0;
    this.next = this.lead = this.swing = 0;
    this.smoke.scale.setScalar(this.model.scale);
    this.frameUp();
    this.quiet();
    this.flash = .7;
  }
  private quiet() {
    const {range} = this;
    range.shots.length = range.pulses.length = range.effects.length = range.flights.length = 0;
    this.vfx?.clear();
  }

  private build(kind: Kind, faction: Faction, spec: Profile, skin: Skin): Model {
    const paint = skinMaterial(skin,0,this.bones.map), { reach, top, hull } = measure(skin);
    paint.envMap = this.sky.texture;
    paint.envMapIntensity = .75;
    const crew = troupe(skin.geometry,paint,1);
    crew.mesh.castShadow = crew.mesh.receiveShadow = true;
    crew.mesh.customDepthMaterial = this.depth;
    // As large as the frame allows at any turn of the table. Artillery needs
    // headroom for its raised barrel.
    const sin = Math.sin(PITCH), cos = Math.cos(PITCH), raised = spec.launcher ? 2.3 : spec.brace && spec.group ? 1.45 : 1, slim = reach < top*.8;
    const scale = Math.min(WIDE/reach,HIGH*1.8/(reach*sin*(slim ? 1 : 2)+top*cos*raised*(slim ? 1 : .72)));
    const lift = spec.air ? .34 : 0, foot = reach*scale*sin, high = Math.max(foot,(top*scale*raised+lift)*cos+foot*.3);
    this.middle = (high-foot*(spec.air ? .6 : .92))/2/cos;
    this.disc.scale.setScalar(1.25+reach*scale*.62);
    return { skin, crew, paint, puppet: new Puppet(skin.rig,kind,skin.ends), actor: mannequin(kind,faction,spec), memory: memory(), scale, lift, hull };
  }

  private clear() {
    if (!this.model) return;
    const { skin, crew, paint } = this.model;
    this.scene.remove(crew.mesh);
    // Frees this context only. The arrays and the image stay with the skin.
    crew.mesh.dispose();
    crew.mesh.geometry.dispose();
    paint.dispose();
    skin.map.dispose();
    this.model = null;
  }

  // One finger or the mouse turns the table.
  hold(on: boolean) { this.held = on; this.idleAt = this.clock+2.5; }
  drag(dx: number) { this.turn += dx*.011; this.idleAt = this.clock+2.5; }

  private act(dt: number) {
    const { actor: a, memory: m } = this.model!, { spec } = a, moves = !!spec.speed;
    if (spec.launcher && !this.jammed) return this.salvo(a,m,dt);
    const round = REST+DRIVE+SHOOT+(spec.brace || 0), t = this.cycle = (this.cycle+dt)%round;
    const driving = moves && t > REST && t < REST+DRIVE, shooting = !!spec.gun && a.kind !== 'super' && !this.jammed && t > REST+DRIVE;
    a.moving = driving;
    if (driving) this.road += Math.min(spec.speed,5)*dt;
    if (!shooting) { a.target = null; this.next = 0; }
    else if (!a.target) a.target = this.foil(a);
    a.mark = a.target;
    const brace = spec.brace || .3;
    a.posture = clamp(a.posture+dt/(shooting ? brace : -brace),0,1);
    if (shooting && a.posture >= 1 && t < round-.8) {
      this.next -= dt;
      if (this.next <= 0) {
        this.shoot(a,0);
        this.next = clamp(spec.cycle,.08,2);
      }
    }
    a.kick = Math.max(0,a.kick-dt*4);
    const aside = shooting && !arcOf(a.kind) ? bearing(a.kind,0) : 0;
    this.swing += clamp(aside-this.swing,-dt*2.4,dt*2.4);
    // Every further weapon turns to a target of its own and fires at its pace.
    for (const [i,kit] of a.kits.entries()) {
      const w = spec.arms[i], side = bearing(a.kind,i+1);
      kit.kick = Math.max(0,kit.kick-dt*4);
      kit.target = !shooting ? null : kit.target ?? this.foil(a,i+1);
      if (!shooting) kit.reload = .5+i*.45;
      if (w.seat === 'ring') kit.turn += clamp(shortTurn((shooting ? side : a.kind === 'bastion' ? Math.PI : 0)-kit.turn),-dt*3,dt*3);
      if (shooting && t < round-.8 && a.posture >= 1 && (kit.reload -= dt) <= 0) {
        this.shoot(a,i+1);
        kit.reload = clamp(w.cycle,.08,2.6);
      }
    }
    a.reload = shooting ? Math.max(0,this.next) : 0;
    return m;
  }

  // Missiles go straight up and out of the picture. Until then they are part of
  // the model, moved along the tube they came from.
  private salvo(a: Actor, m: Memory, dt: number) {
    const {spec,cooldown} = a, {flights} = this.range, up = spec.launcher!.erect, set = REST+DRIVE, first = set+up+.3, last = first+(spec.rounds-1)*spec.gap, down = last+4.4;
    const round = down+up, before = this.cycle, t = this.cycle = (before+dt)%round;
    a.moving = t > REST && t < set;
    if (a.moving) this.road += Math.min(spec.speed,5)*dt;
    a.posture = clamp(t < set ? 0 : t < down ? (t-set)/up : (round-t)/up,0,1);
    a.siege = t > set && t < down ? { x:0, z:0, left:t < first ? spec.rounds : Math.max(0,spec.rounds-1-Math.floor((t-first)/spec.gap)), next:0 } : null;
    // The next load is there as soon as the tubes lie flat.
    a.cooldown = t < first ? t < REST && cooldown ? Math.max(0,cooldown-dt) : 0 : Math.max(1,round-t+1);
    if (t < before) flights.length = 0;
    this.range.time = this.clock;
    this.onTable(a,() => {
      for (let i=0;i<spec.rounds;i++) {
        const at = first+i*spec.gap;
        if (before >= at || t < at) continue;
        const p = tubeOf(a,i);
        flights.push({ ...p, tx:p.x+80, tz:p.z, start:this.clock, end:this.clock+9, tube:spec.rounds > 1 ? i : -1, yaw:a.yaw, id:i, side:0, kind:a.kind, source:a,
          damage:0, pierce:0, splash:0, lit:false, warned:false });
        this.range.effects.push({ type:'shot', ...p, gun:'ballistic', kind:a.kind, side:0, arm:i, size:1, bearing:a.yaw });
      }
      // The table goes on turning beneath them.
      for (const f of flights) {
        Object.assign(f,tubeOf(a,f.id),{ yaw:a.yaw });
        if (f.lit || this.clock < f.start+IGNITION) continue;
        f.lit = true;
        this.range.effects.push({ type:'ignite', x:f.x, y:f.y+HANG, z:f.z, gun:'ballistic', kind:f.kind, side:0, size:1 });
      }
    });
    m.flown = Array.from({ length:spec.rounds },(_,i) => {
      const f = flights.find(o => o.id === i), y = f ? attitude(f,this.clock,this.ride).y-f.y : 0;
      return y < 16 ? y : 0;
    });
    this.range.flights = flights.filter(f => this.clock-f.start < 9);
    return m;
  }
  private ride = level();

  // Something far ahead to aim at: on the ground, in the sky or at sea.
  private foil(a: Actor, weapon = 0, turn = 0, far = 0) {
    const w = gunOf(a.spec,weapon), sky = !w.hits[1] && !w.hits[6];
    const kind = sky ? 'mi171' : w.gun === 'torpedo' || isShip(a.kind) && w.hits[6] ? 'lcs' : 'bradley';
    const side = turn+bearing(a.kind,weapon), d = Math.max(w.range,far);
    // Nothing on the table can harm it.
    return { ...a, kind, side: 1, spec: SPECS[kind], landed: false, lift: 0, ground: 0, sealed: true, x: Math.sin(side)*d, z: (far ? 0 : this.road)+Math.cos(side)*d } as Actor;
  }

  // Runs something with the model standing where the table shows it.
  private onTable(a: Actor, act: () => void) {
    const {x,z,yaw,aim,landed} = a;
    a.x = a.z = 0;
    a.yaw = this.turn;
    a.aim = this.turn+this.swing;
    a.landed = true;
    try { act(); } finally { Object.assign(a,{x,z,yaw,aim,landed}); }
  }

  // One pull of a trigger, at a target beyond the edge of the stage.
  private shoot(a: Actor, weapon: number) {
    const foe = this.foil(a,weapon,this.turn,EDGE*2/this.model!.scale);
    this.range.time = this.clock;
    this.range.actors = [foe];
    this.onTable(a,() => drill(this.range,a,weapon,foe));
  }

  // Moves the rounds on and ties each one to the barrel it leaves.
  private shells(dt: number, heading: number, high: number) {
    const { puppet, actor: a, scale } = this.model!, { range } = this;
    range.time = this.clock;
    for (this.lead += dt; this.lead >= STEP; this.lead -= STEP) {
      this.onTable(a,() => advanceShots(range));
      // There is nothing out there to hit: every round is gone before that.
      range.shots = range.shots.filter(s => {
        if (s.mode !== 'guided') { flight(s,STEP); if (s.duration-s.age < STEP*1.5) return false; }
        return Math.hypot(s.x,s.z) < EDGE/scale && s.y < EDGE/scale;
      });
    }
    range.pulses = range.pulses.filter(p => this.clock-p.at < 1.6);
    if (!this.vfx) { range.effects.length = 0; return; }
    const mouth = (s: Shot) => {
      const o = puppet.muzzle(a.faction,s.arm,s.tube ?? 0,{} as Muzzle), sin = Math.sin(this.turn+heading), cos = Math.cos(this.turn+heading);
      [o.x,o.z,o.ux,o.uz] = [o.x*cos+o.z*sin,o.z*cos-o.x*sin,o.ux*cos+o.uz*sin,o.uz*cos-o.ux*sin];
      o.y += high/scale;
      return o;
    };
    for (const s of range.shots) if (!this.vfx.muzzles.has(s) || s.age <= STEP) this.vfx.muzzles.set(s,mouth(s));
    // No dust on a table of light.
    for (const e of range.effects) { e.bare = true; if (e.round) this.vfx.muzzles.set(e.round,mouth(e.round)); }
    this.onTable(a,() => this.vfx!.solo(a,range.shots,range.pulses,range.effects,range.flights,this.clock,dt,this.lead,EDGE/scale));
  }

  advance(dt: number) {
    this.clock += dt;
    if (!this.held && this.clock > this.idleAt && !this.still) this.turn += dt*.24;
    const paint = this.disc.material as T.ShaderMaterial, wave = paint.uniforms.pulse;
    paint.uniforms.clock.value = this.clock;
    this.flash = Math.max(0,this.flash-dt*1.5);
    wave.value = this.flash > 0 ? 1-this.flash*.8 : 1;
    if (this.model) try { this.draw(dt); } catch (error) {
      if (!this.jammed) console.error(error);
      this.jammed = true;
      this.quiet();
    }
    this.renderer.render(this.scene,this.camera);
  }

  private draw(dt: number) {
    const { crew, puppet, actor: a, scale, lift, hull } = this.model!, m = this.act(dt), { stage, bones } = this;
    bones.begin();
    const base = bones.reserve(puppet.rig.bones.length);
    a.z = a.oldZ = this.road;
    const heading = puppet.pose(a,m,0,this.road,{ now: this.clock, yaw: 0, aim: this.swing, fit: 1, dying: 0, low: true });
    puppet.arm.write(bones.buffer,base);
    bones.upload();
    const bob = a.spec.air ? .03*Math.sin(this.clock*2) : 0;
    stage.position.set(0,lift+bob,0);
    stage.rotation.set(0,this.turn+heading,0);
    stage.scale.setScalar(scale);
    stage.updateMatrix();
    crew.mesh.setMatrixAt(0,stage.matrix);
    crew.mesh.setColorAt(0,this.tone.setScalar(1+this.flash*.8));
    crew.mesh.instanceMatrix.needsUpdate = true;
    crew.mesh.instanceColor!.needsUpdate = true;
    crew.address.setX(0,base);
    crew.address.needsUpdate = true;
    crew.mesh.count = 1;
    this.shells(dt,heading,lift+bob);
    if (!this.onPose) return;
    const turn = this.turn+heading, sin = Math.sin(turn), cos = Math.cos(turn), {shape} = this;
    const project = (p: T.Vector3, into: { x: number; y: number }) => {
      this.spot.set((p.x*cos+p.z*sin)*scale,p.y*scale+lift+bob,(p.z*cos-p.x*sin)*scale).project(this.camera);
      into.x = (this.spot.x+1)/2*this.width;
      into.y = (1-this.spot.y)/2*this.height;
    };
    let [x,x2,y,y2] = [Infinity,-Infinity,Infinity,-Infinity];
    hull.forEach((p,i) => {
      const at = shape[i] ??= { x:0, y:0 };
      project(p,at);
      x = Math.min(x,at.x); x2 = Math.max(x2,at.x); y = Math.min(y,at.y); y2 = Math.max(y2,at.y);
    });
    const mx = (x+x2)/2, my = (y+y2)/2;
    // The nearest of the lines that touch the outline decides where a ray from
    // its middle leaves it.
    const reach = (angle: number) => {
      let far = Infinity;
      for (let i=-6;i<=6;i++) {
        const u = Math.cos(angle+i*.21), v = Math.sin(angle+i*.21);
        let edge = 0;
        for (const p of shape) edge = Math.max(edge,(p.x-mx)*u+(p.y-my)*v);
        far = Math.min(far,edge/Math.cos(i*.21));
      }
      return far;
    };
    this.onPose({ x:mx, y:my, reach });
  }
  private tone = new T.Color();
  private shape: { x: number; y: number }[] = [];

  dispose() {
    cancelAnimationFrame(this.frame);
    this.watcher?.disconnect();
    this.wanted = '';
    this.gone = true;
    this.clear();
    this.sheet?.dispose();
    this.sky.dispose();
    this.bones.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
