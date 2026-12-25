import * as T from 'three';
import { SPECS, X, Z, ARTILLERY_AIM, STRIKE_WARNING, ascent, descent, clamp, type Kind, type Side, type Faction } from './arsenal';
import type { Placement } from './commander';
import { STEP, visible, elevation, type Actor, type Battle, type Impact } from './battle';
import type { AudioBus } from './audio';
import { LOOKS, type Look } from './biomes';
import { Canyon } from './terrain';
import type { Nature } from './nature';
import { Effects } from './effects';
import { Emphasis, armyOf } from './emphasis';
import { parkingScale } from './contacts';
import { SelectionStroke } from './selection';
import { skinGhost, skinKey, skinMaterial, skinModel, type Skins } from './skins';
import { COS, PITCH, SIN, View } from './view';

type Batch = {
  body: T.InstancedMesh; part?: T.InstancedMesh; leg?: T.InstancedMesh; fit: number;
  tubes?: { mesh: T.InstancedMesh; offset: number };
};
const remembered = new T.Color(.215,.257,.32);
const charred = new T.Color(.31,.24,.19);
const normal = new T.Color(1, 1, 1);
const hit = new T.Color(2.12, 1.38, .91);
const damaged = new T.Color(.65, .61, .57);
const building = new T.Color(.75, .92, 1.21);
// Late afternoon sun over the camera's left shoulder, so the faces turned to
// the player are the lit ones and shadows fall away behind each unit.
const SUN_X = -46, SUN_Y = 54, SUN_Z = 34;

// Soft sky for reflections on steel, glass and glossy paint. It is filtered
// once at start, so no image has to be downloaded for it.
function skylight(renderer: T.WebGLRenderer, [horizon,zenith,floor]: Look['dome']) {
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
  private stroke = new SelectionStroke();
  private marked = new Set<Actor>();
  private wrecks: {actor:Actor; start:number; duration:number}[] = [];
  private camera = new T.OrthographicCamera(-1, 1, 1, -1, .1, 200);
  private sun = new T.DirectionalLight();
  private landscape: Canyon;
  private vfx: Effects;
  private emphasis: Emphasis;
  private material = new T.MeshLambertMaterial({ vertexColors: true });
  private paints = new Map<string, T.MeshStandardMaterial>();
  private sky: T.WebGLRenderTarget;
  private renderer: T.WebGLRenderer;
  private batches = new Map<string, Batch>();
  private transform = new T.Object3D();
  private preview = new T.Group();
  private previewPaint = new T.MeshLambertMaterial({
    transparent:true, opacity:.72, depthWrite:false,
  });

  constructor(canvas: HTMLCanvasElement, private view: View, private audio: AudioBus,
    private reduced: boolean, nature: Nature, land: Battle['land'],
    private skins: Skins) {
    const context = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' });
    if (!context) throw new Error('Thiết bị cần hỗ trợ WebGL 2. Hãy bật tăng tốc phần cứng hoặc mở bằng trình duyệt khác.');
    const renderer = this.renderer = new T.WebGLRenderer({ canvas, context, alpha: false, antialias: true });
    renderer.setClearColor(0x000000);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    const {light,dome,soil,lift} = LOOKS[land.field.biome];
    renderer.toneMappingExposure = light.exposure;
    this.sky = skylight(renderer,dome);
    const sun = this.sun;
    sun.color.setHex(light.sun);
    sun.intensity = light.power;
    sun.castShadow = true;
    // Phones keep the smaller shadow map to protect their fill rate.
    const detail = window.matchMedia('(pointer: coarse)').matches ? 1024 : 2048;
    sun.shadow.mapSize.set(detail, detail);
    sun.shadow.bias = -.00045;
    sun.shadow.normalBias = .035;
    sun.shadow.radius = 2.25;
    sun.shadow.camera.near = .2;
    sun.shadow.camera.far = 175;
    this.scene.add(new T.HemisphereLight(light.sky, light.ground, light.fill), sun, sun.target);
    this.landscape = new Canyon(this.scene, this.material, nature, land, reduced);
    this.vfx = new Effects(this.scene,soil);
    this.emphasis = new Emphasis(this.scene,lift);
    const shade = new T.Mesh(new T.PlaneGeometry(X * 2 + 6, Z * 2 + 6).rotateX(-Math.PI / 2),
      new T.ShadowMaterial({ color: 0x140d18, opacity: light.shade, depthWrite: false }));
    shade.position.y = .153;
    shade.receiveShadow = true;
    // Drawn after the river and before the leaves that stand above it.
    shade.renderOrder = -2;
    this.scene.add(shade,this.preview);
    this.camera.rotation.x = -PITCH;
  }

  get fog() { return this.landscape.fog; }

  resize() {
    const { width, height } = this.view;
    // Retain high DPI for small displays, with a fixed fill-rate budget per
    // surface. The HUD has its own backing store for crisp text and markers.
    const ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(1_850_000 / (width * height)));
    this.renderer.setDrawingBufferSize(width, height, ratio);
    this.stroke.resize(width,height,Math.min(ratio,1.25));
  }

  private allocate(geo: T.BufferGeometry, max: number, material: T.Material) {
    const mesh = new T.InstancedMesh(geo, material, max);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.setColorAt(0, normal);
    mesh.instanceColor!.setUsage(T.DynamicDrawUsage);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.count = 0;
    this.scene.add(mesh);
    return mesh;
  }

  private batch(kind: Kind, side: Side, faction: Faction, tier: number) {
    const key = kind + side + '-' + tier;
    let batch = this.batches.get(key);
    if (!batch) {
      const spec = SPECS[kind], name = skinKey(kind,faction), skin = this.skins.get(name)!;
      const parts = skinModel(skin,kind,faction,tier);
      // Every tier and both armies share one material per texture.
      const id = name + (side === 2 ? '-guard' : '');
      let paint = this.paints.get(id);
      if (!paint) {
        paint = skinMaterial(skin,side);
        paint.envMap = this.sky.texture;
        paint.envMapIntensity = .5;
        if (spec.speed) this.emphasis.brighten(paint,armyOf(side,faction));
        this.paints.set(id,paint);
      }
      const max = spec.size ? 64 : Math.ceil(260/spec.qs)+24;
      // Even protruding base plates and upgrade armour fit inside touching
      // foundations. The moving turret and barrel are free to overhang.
      let fit = 1;
      if (spec.size && kind !== 'tower' && kind !== 'bunker') {
        parts.body.computeBoundingBox();
        const {min,max} = parts.body.boundingBox!;
        fit = Math.min(2.9, (spec.radius-.025) / Math.max(-min.x,max.x,-min.z,max.z));
      }
      batch = { body: this.allocate(parts.body, max, paint), fit };
      if (parts.part) batch.part = this.allocate(parts.part, max, paint);
      if (parts.leg) batch.leg = this.allocate(parts.leg,max*2,paint);
      if (parts.tubes) batch.tubes = {mesh:this.allocate(parts.tubes.geometry,max*2,paint), offset:parts.tubes.offset};
      if (spec.speed) {
        // A spinning rotor needs no outline.
        for (const mesh of [batch.body,batch.leg,batch.tubes?.mesh,spec.air ? null : batch.part])
          if (mesh) this.emphasis.outline(mesh,armyOf(side,faction));
      }
      this.batches.set(key, batch);
    }
    return batch;
  }

  private drawPreview(b: Battle, plan: Placement | null) {
    const ghost = this.preview;
    ghost.visible = !!plan;
    if (!plan) return;
    const {kind,point} = plan;
    if (ghost.name !== kind) {
      for (const old of ghost.children) if (old instanceof T.Mesh) old.material.dispose();
      ghost.clear();
      ghost.name = kind;
      const {body,part,fit,tubes} = this.batch(kind,0,b.factions[0],1);
      const paint = skinGhost(this.skins.get(skinKey(kind,b.factions[0]))!,this.previewPaint);
      for (const source of [body,part]) if (source) {
        const piece = new T.Mesh(source.geometry,paint);
        piece.renderOrder = 2;
        ghost.add(piece);
      }
      if (tubes) for (const s of [-1,1]) {
        const tube = new T.Mesh(tubes.mesh.geometry,paint);
        tube.position.x = s*tubes.offset;
        tube.renderOrder = 2;
        ghost.add(tube);
      }
      ghost.scale.set(fit,1,fit);
    }
    const blocked = b.grid.footprintError(0,kind,point);
    this.previewPaint.color.setHex(blocked ? 0xff705a : 0xa0ffeb);
    ghost.position.set(point.x,.19,point.z);
  }

  private commit(mesh: T.InstancedMesh, color: T.Color, a: Actor) {
    this.transform.updateMatrix();
    if (this.marked.has(a)) this.stroke.add(mesh,this.transform.matrix,a);
    mesh.setColorAt(mesh.count, color);
    mesh.setMatrixAt(mesh.count++, this.transform.matrix);
  }

  private drawActor(a: Actor, alpha: number, now: number, frozen = false, death = 0) {
    const { body, part, leg, tubes, fit: baseFit } = this.batch(a.kind,a.side,a.faction,a.tier);
    const m = this.transform;
    const air = a.spec.air, walking = a.spec.group === 0;
    const mobile = !!a.spec.speed && !death;
    const phase = now*2.6 + a.id*1.748;
    const gait = (a.stride - (a.moving ? a.pace*(1-alpha) : 0)) * (walking ? 4.6 : 2.8);
    const stride = mobile && a.moving ? Math.sin(gait) : 0;
    const recoil = mobile ? a.kick*a.kick : 0;
    const drift = death*(2-death)*(air ? 22 : 6);
    const x = a.oldX + (a.x-a.oldX)*alpha+a.stepX*drift;
    const z = a.oldZ + (a.z-a.oldZ)*alpha+a.stepZ*drift;
    const dip = walking ? .024*Math.sin(phase)+.071*Math.abs(stride)-.071*recoil :
      leg ? .118*Math.abs(stride)-.055*recoil : .024*stride;
    const bob = a.landed ? 0 : air ? Math.sin(phase)*.132 : dip;
    const collapse = clamp((death-.53)/.47,0,1);
    const ground = a.landed ? .49 : air ? Math.max(.17,elevation(a)*(1-death*death*1.34)) : elevation(a)+.16;
    const y = ground + (mobile ? bob : 0) - (a.spec.size ? death*death*.64 : 0);
    const aim = a.oldAim + (a.aim - a.oldAim) * alpha;
    const hull = a.oldYaw + (a.yaw - a.oldYaw) * alpha;
    const yaw = walking || a.spec.air ? aim : a.spec.speed ? hull : (a.side ? Math.PI : 0);
    const scale = (a.build ? Math.max(.07,1-a.build/a.buildTime) : 1) *
      (a.spec.size ? Math.max(.02,1-death**1.7) : 1-collapse*.86);
    // Readable silhouettes at overview zoom without changing collision or range.
    const fit = a.spec.size ? baseFit :
      walking ? clamp(17 / this.view.scale,1.1,1.62) : a.spec.speed && !a.spec.air ? clamp(13 / this.view.scale,1,1.19) : parkingScale(a);
    const footprint = fit*(1-collapse*.67);
    const bank = air && a.moving ? clamp((a.oldYaw-a.yaw)*4.75,-.55,.55) : 0;
    const pitch = a.landed ? 0 : air ? (a.moving ? a.spec.group===4 && a.target ? .19 : .09 : Math.sin(phase*.57)*.025) - recoil*.035 :
      walking ? (a.moving ? .109 : .022) - recoil*.101 : stride*.023;
    const roll = a.landed ? 0 : air ? bank+.032*Math.sin(phase*.8) : walking ? stride*.072 : stride*.018;
    const fall = death ? Math.min(1,death*1.72) : 0;
    m.scale.set(footprint,(walking ? fit : 1)*scale,footprint);
    // Recoil acts on the weapon, never the vehicle's contact point.
    m.position.set(x,y,z);
    m.rotation.set(mobile ? pitch : walking ? -fall*1.51 : air ? fall*.91 : -.15*fall,
      yaw+(air ? death*1.9 : 0),mobile ? roll : fall*(a.id%2 ? 1:-1)*(air ? 1.15 : a.spec.size ? .15 : .35),'YXZ');
    const color = death ? charred : frozen ? remembered : a.hit > .39 ? hit : a.build ? building : a.hp < a.spec.hp * .35 ? damaged : normal;
    this.commit(body, color, a);
    if (mobile && !air) this.emphasis.mark(a,x,z,footprint*a.box.bound*1.2);
    if (leg) {
      // Feet follow the march heading even when the weapon tracks sideways.
      const facing = a.moving ? hull : yaw;
      for (const sign of [-1,1]) {
        const step = stride*sign, high = Math.max(0,step);
        const lateral = (walking ? .125 : .57)*sign*footprint;
        const swing = step*(walking ? .047 : .269);
        m.rotation.set(step*(walking ? .653 : .197)-fall*(walking ? 1.17 : .49),facing,0,'YXZ');
        m.position.set(x+Math.cos(facing)*lateral+Math.sin(facing)*swing,
          y+(walking ? .55*fit : 1.33)*scale+high*(walking ? .068 : .203),
          z-Math.sin(facing)*lateral+Math.cos(facing)*swing);
        this.commit(leg,color,a);
      }
      m.rotation.set(0,aim,0,'YXZ');
      m.position.set(x,y,z);
    }
    if (part) {
      if (a.spec.gun === 'nuke') {
        const t = a.cast ? a.cast.end-now : Infinity;
        const lift = ascent(t);
        if (lift >= 60) return;
        const reload = a.cast ? 1 : clamp(1-a.cooldown/(a.spec.cycle-STRIKE_WARNING),0,1);
        m.position.y += lift - (1-reload)*3*scale;
        m.rotation.y = yaw;
        this.commit(part,color,a);
        return;
      }
      const spinner = a.kind === 'hq' || a.spec.air || a.kind === 'yard' || a.kind === 'super';
      const angle = spinner ? now * (a.kind === 'hq' ? 1.28 : a.spec.air ? 31 : .42) : aim;
      m.rotation.y = angle;
      if (death && !a.spec.size && !air) {
        m.position.y += 1.27*Math.sin(death*Math.PI);
        m.rotation.z += death*1.42;
        m.rotation.y += death*2.1;
      } else if (!spinner && !frozen && a.spec.speed) {
        m.rotation.x -= recoil*.068;
        if (a.gunElevated) m.rotation.x -= .127;
      }
      if (a.kind === 'yard' && a.faction === 'ld') m.position.y += Math.sin(phase)*.12;
      if (a.spec.gun === 'howitzer') m.scale.z *= .65 + .35 * clamp(a.locked/ARTILLERY_AIM,0,1);
      if (a.kind === 'apollo') {
        // Keep the rack pivot pinned to the two trunnions above the chassis.
        const lift = .61 * clamp(a.locked/ARTILLERY_AIM,0,1);
        m.rotation.x = -lift;
        m.position.y += 1.5*(1-Math.cos(lift));
        m.position.x += Math.sin(aim)*1.5*Math.sin(lift);
        m.position.z += Math.cos(aim)*1.5*Math.sin(lift);
      }
      if (!spinner && !tubes) {
        m.position.x -= Math.sin(aim) * a.kick * .18;
        m.position.z -= Math.cos(aim) * a.kick * .18;
      }
      this.commit(part, color, a);
      if (tubes) {
        const {x:cx,y:cy,z:cz} = m.position;
        for (const s of [-1,1]) {
          m.position.set(cx,cy,cz);
          m.translateX(s*tubes.offset*footprint);
          if (a.gunKick && a.barrel === s) m.translateZ(-a.kick*(leg ? .22 : .51));
          this.commit(tubes.mesh,color,a);
        }
      }
    }
  }

  private sound = (e: Impact) => this.audio.combat(e, (e.x - this.view.x) * this.view.scale / (this.view.width * .58));

  render(b: Battle, dt: number, delay: number, selected: Actor[], plan: Placement | null) {
    this.stroke.begin();
    this.marked.clear();
    for (const a of selected) {
      this.marked.add(a);
      if (!a.side && a.order?.focus) this.marked.add(a.order.focus);
    }
    const v = this.view;
    const now = b.time + delay;
    this.landscape.update(b, now);
    for (const e of b.effects) if (e.wreck && v.inView(e.x,e.z)) {
      const a=e.wreck;
      if (this.wrecks.length>=24) this.wrecks.shift();
      this.wrecks.push({actor:a,start:now,duration:a.spec.size ? 1.45 : a.spec.air ? 1.17 : a.spec.group===0 ? .79 : 1.1});
    }
    this.vfx.update(b, dt, delay, PITCH, v.inView, this.sound);
    const shake = this.reduced ? 0 : this.vfx.shake;
    v.shakeX = shake * Math.sin(now * 171);
    v.shakeZ = shake * Math.sin(now * 133);
    const cam = this.camera;
    cam.position.set(v.x + v.shakeX, SIN * 95, v.z + COS * 95 + v.shakeZ);
    cam.right = v.width / v.scale / 2;
    cam.left = -cam.right;
    cam.top = v.height / v.scale / 2;
    cam.bottom = -cam.top;
    cam.updateProjectionMatrix();

    const sun = this.sun;
    const half = Math.ceil(Math.hypot(cam.right, cam.top / SIN)) + 3;
    const q = half * 2 / sun.shadow.mapSize.x;
    const sx = Math.round(v.x / q) * q, sz = Math.round(v.z / q) * q;
    sun.target.position.set(sx, 0, sz);
    sun.position.set(sx + SUN_X, SUN_Y, sz + SUN_Z);
    const shadow = sun.shadow.camera;
    if (shadow.right !== half) {
      shadow.right = shadow.top = half;
      shadow.bottom = shadow.left = -half;
      shadow.updateProjectionMatrix();
    }

    for (const batch of this.batches.values()) {
      batch.body.count = 0;
      if (batch.part) batch.part.count = 0;
      if (batch.leg) batch.leg.count = 0;
      if (batch.tubes) batch.tubes.mesh.count = 0;
    }
    this.emphasis.begin(v);
    for (const a of b.actors) if (visible(a) && v.inView(a.x, a.z)) this.drawActor(a, delay / STEP, now);
    for (let i=this.wrecks.length-1;i>=0;i--) {
      const w=this.wrecks[i], age=(now-w.start)/w.duration;
      if (age>=1) this.wrecks.splice(i,1);
      else if (v.inView(w.actor.x,w.actor.z) && (!w.actor.side || b.lit(w.actor)))
        this.drawActor(w.actor,1,now,false,Math.max(.001,age));
    }
    // The descending warhead is visible at the target even when the silo
    // lies outside the camera or the attacker is concealed.
    for (const a of b.actors) if (a.spec.gun === 'nuke' && a.cast && b.explored(a.cast) &&
        v.inView(a.cast.x,a.cast.z) && a.cast.end-now < 1.65) {
      const m=this.transform;
      m.rotation.set(Math.PI,0,0);
      m.position.set(a.cast.x,descent(a.cast.end-now)+4.26,a.cast.z);
      m.scale.setScalar(1);
      m.updateMatrix();
      const mesh = this.batch(a.kind,a.side,a.faction,a.tier).part!;
      mesh.setColorAt(mesh.count,normal);
      mesh.setMatrixAt(mesh.count++,m.matrix);
    }
    for (const {actor,time} of b.recon.buildings.values())
      if (!b.lit(actor) && v.inView(actor.x,actor.z)) this.drawActor(actor,1,time,true);
    for (const batch of this.batches.values()) {
      this.upload(batch.body);
      if (batch.part) this.upload(batch.part);
      if (batch.leg) this.upload(batch.leg);
      if (batch.tubes) this.upload(batch.tubes.mesh);
    }
    this.emphasis.finish();
    this.drawPreview(b,plan);
    this.renderer.render(this.scene, cam);
    this.stroke.render(this.renderer,cam);
  }

  private upload(mesh: T.InstancedMesh) {
    mesh.visible = !!mesh.count;
    if (mesh.visible) {
      mesh.instanceMatrix.clearUpdateRanges();
      mesh.instanceMatrix.addUpdateRange(0,mesh.count*16);
      mesh.instanceColor!.clearUpdateRanges();
      mesh.instanceColor!.addUpdateRange(0,mesh.count*3);
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor!.needsUpdate = true;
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
      if (mat instanceof T.ShaderMaterial) mat.uniforms.atlas?.value?.dispose();
      mat.dispose();
    }
    for (const geo of geometries) geo.dispose();
    this.landscape.dispose();
    this.stroke.dispose();
    this.sun.shadow.dispose();
    this.sky.dispose();
    // The skins outlive a match. Only release their copies on this GPU.
    for (const skin of this.skins.values()) skin.map.dispose();
    this.renderer.dispose();
  }
}
