import * as T from 'three';
import { paintCanvas } from './mesh';

// Ray-marched explosions, dust, spouts, smoke and fire. The sheets come from
// art/awaken/vfx. A small tile holds lit smoke, heat and coverage, so one
// explosion can burn orange or blue and leave smoke of any colour.
const W = 2048, H = 1920;
type Book = readonly [top: number, tile: number, columns: number, frames: number, foot: number];
const flat = 1-.62*Math.cos(Math.PI*.29);
export const BOOKS = {
  blast: [0,160,12,48,.62], air: [640,128,16,32,flat], dirt: [896,128,16,32,.5],
  splash: [1152,128,16,32,.5], puff: [1408,128,16,32,flat], flame: [1664,128,16,32,.28],
} as const satisfies Record<string, Book>;
export type Volume = keyof typeof BOOKS;

let sheet: Promise<T.DataTexture> | null = null;
export function loadVolumes() {
  return sheet ??= (async () => {
    const image = new Image();
    image.src = '/games/awaken/vfx/volumes.webp';
    await image.decode();
    const pixels = new Uint8Array(W*H*4), ctx = paintCanvas(W,H);
    for (let c=0;c<3;c++) {
      ctx.drawImage(image,0,-c*H);
      const {data} = ctx.getImageData(0,0,W,H);
      for (let i=0;i<pixels.length;i+=4) pixels[i+c] = data[i];
    }
    for (let i=3;i<pixels.length;i+=4) pixels[i] = 255;
    const map = new T.DataTexture(pixels,W,H,T.RGBAFormat);
    map.minFilter = map.magFilter = T.LinearFilter;
    map.needsUpdate = true;
    ctx.canvas.width = 0;
    return map;
  })().catch(reason => { sheet = null; throw reason; });
}

const MAX = 620;
const blank = () => ({
  book: 'puff' as Volume, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, drag: 0, age: 0, life: 0, size: 0, growth: 0,
  tint: 0, heat: 0, cold: 0, opacity: 0, spin: 0, turn: 0, mirror: 1, loop: 0, from: 0, to: 1,
});
export type Cloud = ReturnType<typeof blank>;

// All volumes share one draw call. Each instance blends two frames.
export class Volumes {
  private geo = new T.InstancedBufferGeometry();
  private at = this.attribute('place');
  private look = this.attribute('look');
  private frames = this.attribute('frames');
  private tone = this.attribute('tone');
  private pool = Array.from({ length: MAX }, blank);
  private count = 0;
  private recycle = 0;

  private attribute(name: string) {
    const attr = new T.InstancedBufferAttribute(new Float32Array(MAX*4),4);
    attr.setUsage(T.DynamicDrawUsage);
    this.geo.setAttribute(name,attr);
    return attr;
  }

  constructor(scene: T.Object3D, map: T.Texture) {
    this.geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0, 1,-1,0, 1,1,0, -1,1,0],3));
    this.geo.setIndex([0,1,2, 0,2,3]);
    const mat = new T.ShaderMaterial({
      uniforms: { sheet: { value: map } },
      vertexShader: `
        attribute vec4 place, look, frames, tone;
        varying vec2 first, second;
        flat varying vec4 paint;
        flat varying vec2 burn;
        void main() {
          // look: spin, mirrored size, lift of the ground line, fraction of the next frame.
          float a=look.x, unit=length(modelViewMatrix[0].xyz), r=place.w;
          vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*(position.xy*vec2(r*look.y,r));
          vec4 p=modelViewMatrix*vec4(place.xyz,1.);
          p.xy+=(q+vec2(0.,look.z*r))*unit;
          // A cloud has depth, so its front stands ahead of its centre.
          float ahead=min(6.,r*.75);
          // Corners that would dip into the ground come further forward, so the
          // cloud lies on it instead of ending in a straight line.
          float low=place.y+(q.y+look.z*r)*viewMatrix[1][1]+ahead*viewMatrix[1][2];
          ahead+=max(0.,.12-low)/max(.2,viewMatrix[1][2]);
          if(projectionMatrix[3][3]>.5) p.z+=ahead*unit; else p.xyz*=1.+ahead*unit/p.z;
          gl_Position=projectionMatrix*p;
          float tile=abs(tone.w);
          vec2 uv=vec2(position.x*.5+.5,.5-position.y*.5)*vec2(tile/${W}.,tile/${H}.);
          first=frames.xy+uv;
          second=frames.zw+uv;
          paint=vec4(tone.rgb,look.w);
          burn=vec2(sign(tone.w),0.);
        }`,
      fragmentShader: `
        varying vec2 first, second;
        flat varying vec4 paint;
        flat varying vec2 burn;
        uniform sampler2D sheet;
        void main() {
          vec3 s=mix(texture2D(sheet,first).rgb,texture2D(sheet,second).rgb,fract(paint.a));
          if(s.b<.012) discard;
          float strength=floor(paint.a);
          float heat=s.g*1.5*floor(strength/64.)/32.;
          float opacity=mod(strength,64.)/63.;
          vec3 fire=vec3(heat*3.5,pow(max(0.,heat*1.95-.12),1.3),pow(max(0.,heat*1.35-.46),1.5));
          if(burn.x<0.) fire=fire.bgr*vec3(1.,1.15,1.1)+vec3(0.,fire.r*.16,0.);
          vec3 c=paint.rgb*paint.rgb*s.r*1.45+fire;
          c=pow(c/(1.+.16*c),vec3(.4545));
          float a=s.b*opacity;
          gl_FragColor=vec4(min(c,vec3(1.15))*a,a);
        }`,
      // Half of the clouds are mirrored, which turns their back to the camera.
      side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.CustomBlending,
      blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
    });
    const mesh = new T.Mesh(this.geo,mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 3.9;
    scene.add(mesh);
  }

  get load() { return this.count/MAX; }
  clear() { this.count = 0; }

  add(book: Volume, x: number, y: number, z: number, size: number, life: number, tint: number, extra: Partial<Cloud> = {}) {
    const p = this.pool[this.count < MAX ? this.count++ : this.recycle++%MAX];
    p.book = book; p.x = x; p.y = y; p.z = z; p.size = size; p.life = life; p.tint = tint;
    p.vx = p.vy = p.vz = p.drag = p.age = p.growth = p.cold = p.turn = p.loop = p.from = 0;
    p.heat = p.opacity = p.to = 1;
    p.spin = book === 'puff' || book === 'air' ? Math.random()*6.28 : (Math.random()-.5)*.3;
    p.mirror = Math.random() < .5 ? -1 : 1;
    return Object.assign(p,extra);
  }

  update(dt: number, shown: (p: Cloud) => boolean) {
    let n = 0;
    for (let i=0;i<this.count;) {
      const p = this.pool[i];
      p.age += dt;
      if (p.age >= p.life) {
        this.pool[i] = this.pool[--this.count];
        this.pool[this.count] = p;
        continue;
      }
      i++;
      if (p.age < 0) continue;
      const slow = Math.exp(-p.drag*dt);
      p.vx *= slow; p.vy *= slow; p.vz *= slow;
      p.x += p.vx*dt; p.y += p.vy*dt; p.z += p.vz*dt;
      p.spin += p.turn*dt;
      if (!shown(p)) continue;
      const [top,tile,columns,frames,foot] = BOOKS[p.book], t = p.age/p.life;
      const at = p.loop ? (p.age*p.loop)%frames : Math.min(frames-1.001,(p.from+(p.to-p.from)*t)*frames), a = Math.floor(at), b = p.loop ? (a+1)%frames : Math.min(frames-1,a+1);
      const size = p.size+p.growth*t;
      // Fires that loop swell up and die down. Everything else erodes itself.
      const fade = p.loop ? Math.min(1,p.age*5,(p.life-p.age)*1.6) : p.to < 1 ? Math.min(1,(1-t)*3) : 1;
      const heat = Math.round(Math.max(0,Math.min(1.9,p.heat))*32), opacity = Math.round(Math.max(0,Math.min(1,p.opacity*fade))*63);
      this.at.setXYZW(n,p.x,p.y,p.z,size);
      this.look.setXYZW(n,p.spin,p.mirror,1-foot,heat*64+opacity+Math.min(.998,at-a));
      this.frames.setXYZW(n,a%columns*tile/W,(top+Math.floor(a/columns)*tile)/H,b%columns*tile/W,(top+Math.floor(b/columns)*tile)/H);
      this.tone.setXYZW(n,(p.tint>>16)/255,((p.tint>>8)&255)/255,(p.tint&255)/255,p.cold ? -tile : tile);
      n++;
    }
    this.geo.instanceCount = n;
    if (n) for (const attr of [this.at,this.look,this.frames,this.tone]) {
      attr.clearUpdateRanges();
      attr.addUpdateRange(0,n*4);
      attr.needsUpdate = true;
    }
  }
}

const SHARDS = 260;
// Plates, wheels and splinters thrown from a wreck. They tumble, bounce
// once or twice and lie still before they sink away.
export class Debris {
  private mesh: T.InstancedMesh;
  private list = Array.from({ length: SHARDS },() => ({
    x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, a: 0, b: 0, va: 0, vb: 0, sx: 1, sy: 1, sz: 1, age: 0, life: 0, floor: .2,
  }));
  private next = 0;
  private live = 0;
  private o = new T.Object3D();
  private tint = new T.Color();

  constructor(scene: T.Object3D) {
    // A bent, torn plate rather than a brick.
    const plate = new T.BufferGeometry();
    plate.setAttribute('position',new T.Float32BufferAttribute([-.5,.1,-.34, .12,.5,-.5, .52,-.1,-.06, .2,.2,.5, -.42,-.3,.3, .04,-.5,.06],3));
    plate.setIndex([0,3,1, 1,3,2, 0,4,3, 5,2,3, 5,3,4, 5,4,0, 5,0,1, 5,1,2]);
    const bare = plate.toNonIndexed();
    bare.computeVertexNormals();
    this.mesh = new T.InstancedMesh(bare,new T.MeshStandardMaterial({ roughness:.62, metalness:.35, side:T.DoubleSide }),SHARDS);
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    for (let i=0;i<SHARDS;i++) this.mesh.setColorAt(i,this.tint.setHex([0x4b4640,0x8a8478,0x6b4f38,0x2f2c29,0xa8a59b,0x5b5d45,0x7a3a24][i%7]));
    this.mesh.castShadow = true;
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    scene.add(this.mesh);
  }

  burst(x: number, y: number, z: number, n: number, power: number, size: number, floor = 0) {
    for (let i=0;i<n;i++) {
      const p = this.list[this.next++%SHARDS], a = Math.random()*6.28, v = power*(.35+Math.random()*.9), s = size*(.2+Math.random()**2*.9);
      Object.assign(p,{ x, y:y+floor, z, floor:floor+.2, vx:Math.cos(a)*v, vz:Math.sin(a)*v, vy:power*(.7+Math.random()*1.25), a:a, b:a*2, va:(Math.random()-.5)*22, vb:(Math.random()-.5)*22,
        sx:s*(.4+Math.random()), sy:s*.22*(1+Math.random()), sz:s*(.4+Math.random()*.8), age:0, life:2.6+Math.random()*3 });
    }
    this.live = Math.max(this.live,5.7);
  }

  update(dt: number) {
    if (this.live <= 0) { this.mesh.visible = false; return; }
    this.live -= dt;
    let n = 0;
    const {o,mesh} = this;
    for (const p of this.list) {
      if (p.age >= p.life) continue;
      p.age += dt;
      p.vy -= 21*dt;
      p.x += p.vx*dt; p.y += p.vy*dt; p.z += p.vz*dt;
      if (p.y < p.floor && p.vy < 0) {
        p.y = p.floor;
        p.vy = p.vy < -3 ? -p.vy*.34 : 0;
        p.vx *= .5; p.vz *= .5; p.va *= .4; p.vb *= .4;
      }
      p.a += p.va*dt; p.b += p.vb*dt;
      const sink = Math.min(1,(p.life-p.age)*2);
      o.position.set(p.x,p.y,p.z);
      o.rotation.set(p.a,p.b,0);
      o.scale.set(p.sx*sink,p.sy*sink,p.sz*sink);
      o.updateMatrix();
      mesh.setMatrixAt(n++,o.matrix);
    }
    mesh.count = n;
    mesh.visible = !!n;
    mesh.instanceMatrix.needsUpdate = true;
  }
}
