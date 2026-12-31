import * as T from 'three';
import { ART } from './arsenal';
import { paintCanvas, seed } from './mesh';
import { OUTLINE, SIDES, join, measure, octagon } from './outline';

// Ray-marched explosions, dust, spouts, smoke and fire, and simulated sparks
// and earth. The sheets come from art/awaken/vfx. A small tile holds lit
// smoke, heat and coverage, so one explosion can burn orange or blue and
// leave smoke of any colour.
const W = 2048, FILES = [['volumes',1792],['impacts',1600]] as const, H = 3392;
// The first moments of some take up more of the frames: `rush` plays them at
// the pace they were simulated at.
type Book = readonly [top: number, tile: number, columns: number, frames: number, foot: number, rush: number];
const flat = 1-.62*Math.cos(Math.PI*.29);
export const BOOKS = {
  blast: [0,192,10,40,.62,1.25], air: [768,128,16,32,flat,1], splash: [1024,128,16,32,.5,1],
  puff: [1280,128,16,32,flat,1], flame: [1536,128,16,32,.28,1],
  // A shell on armour, an upheaval of earth, sparks on all sides and to one
  // side only, and lumps of earth.
  hit: [1792,160,12,24,.62,1.45], dirt: [2112,160,12,24,.5,1.15], sparks: [2432,160,12,24,.62,1.35],
  fan: [2752,160,12,24,1,1.35], clods: [3072,160,12,24,.62,1.1],
} as const satisfies Record<string, Book>;
export type Volume = keyof typeof BOOKS;
// What is painted in every frame of every book, see `outline.ts`.
const first = {} as Record<Volume, number>;
let frameCount = 0;
for (const name of Object.keys(BOOKS) as Volume[]) { first[name] = frameCount; frameCount += BOOKS[name][3]; }
const outlines = new Float32Array(frameCount*SIDES);

// Not kept: it is as large as all models together. Whoever asks gets a sheet of
// his own, which leaves the memory as soon as the graphics card has it.
let measured = false;
export async function loadVolumes() {
    const pixels = new Uint8Array(W*H*4), ctx = paintCanvas(W,FILES[0][1]);
    const images = await Promise.all(FILES.map(async ([name]) => {
      const image = new Image();
      image.src = '/games/awaken/vfx/'+name+'.webp'+ART;
      await image.decode();
      return image;
    }));
    let start = 0;
    FILES.forEach(([,tall],f) => {
      for (let c=0;c<3;c++) {
        ctx.drawImage(images[f],0,-c*tall);
        const {data} = ctx.getImageData(0,0,W,tall);
        for (let i=0;i<data.length;i+=4) pixels[start+i+c] = data[i];
      }
      start += W*tall*4;
    });
    for (let i=3;i<pixels.length;i+=4) pixels[i] = 255;
    if (!measured) for (const name of Object.keys(BOOKS) as Volume[]) {
      const [top,tile,columns,frames] = BOOKS[name];
      for (let f=0;f<frames;f++) {
        const from = ((top+Math.floor(f/columns)*tile)*W+f%columns*tile)*4+2;
        // The shader leaves out what is fainter than this.
        measure(outlines,(first[name]+f)*SIDES,tile,(x,y) => pixels[from+(y*W+x)*4] > 1);
      }
    }
    const map = new T.DataTexture(pixels,W,H,T.RGBAFormat);
    map.minFilter = map.magFilter = T.LinearFilter;
    map.needsUpdate = true;
    map.onUpdate = () => { map.image = { data:null as never, width:W, height:H }; };
    ctx.canvas.width = 0;
    measured = true;
    return map;
}

const MAX = 1400;
const blank = () => ({
  book: 'puff' as Volume, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, drag: 0, age: 0, life: 0, size: 0, growth: 0,
  tint: 0, heat: 0, cold: 0, opacity: 0, spin: 0, turn: 0, mirror: 1, loop: 0, from: 0, to: 1, slow: 0,
});
export type Cloud = ReturnType<typeof blank>;

// All volumes share one draw call. Each instance blends two frames.
export class Volumes {
  private geo = new T.InstancedBufferGeometry();
  private at = this.attribute('place');
  private look = this.attribute('look');
  private frames = this.attribute('frames');
  private tone = this.attribute('tone');
  private box = this.attribute('box');
  private cut = this.attribute('cut');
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
    octagon(this.geo);
    const mat = new T.ShaderMaterial({
      uniforms: { sheet: { value: map } },
      vertexShader: `
        attribute vec4 place, look, frames, tone, box, cut;
        varying vec2 first, second;
        flat varying vec4 paint;
        flat varying float burn;
        ${OUTLINE}
        void main() {
          // look: spin, mirrored size, lift of the ground line, fraction of the next frame.
          float a=look.x, unit=length(modelViewMatrix[0].xyz), r=place.w;
          vec2 at=corner(box,cut), size=vec2(r*look.y,r);
          mat2 turn=mat2(cos(a),sin(a),-sin(a),cos(a));
          vec2 q=turn*(at*size);
          vec4 p=modelViewMatrix*vec4(place.xyz,1.);
          p.xy+=(q+vec2(0.,look.z*r))*unit;
          // A cloud has depth, so its front stands ahead of its centre.
          float ahead=min(6.,r*.75);
          // Corners that would dip into the ground come further forward, so the
          // cloud lies on it instead of ending in a straight line.
          vec2 u=vec2(turn[0][1]*size.x,turn[1][1]*size.y);
          vec4 low=place.y+(vec4(-u.x-u.y,u.x-u.y,u.x+u.y,u.y-u.x)+look.z*r)*viewMatrix[1][1]+ahead*viewMatrix[1][2];
          ahead+=spread(at,max(vec4(0.),.12-low))/max(.2,viewMatrix[1][2]);
          if(projectionMatrix[3][3]>.5) p.z+=ahead*unit; else p.xyz*=1.+ahead*unit/p.z;
          gl_Position=projectionMatrix*p;
          float tile=abs(tone.w);
          vec2 uv=vec2(at.x*.5+.5,.5-at.y*.5)*vec2(tile/${W}.,tile/${H}.);
          first=frames.xy+uv;
          second=frames.zw+uv;
          paint=vec4(tone.rgb,look.w);
          burn=tone.w;
        }`,
      fragmentShader: `
        varying vec2 first, second;
        flat varying vec4 paint;
        flat varying float burn;
        uniform sampler2D sheet;
        void main() {
          vec3 s=mix(texture2D(sheet,first).rgb,texture2D(sheet,second).rgb,fract(paint.a));
          if(s.b<.006) discard;
          float strength=floor(paint.a);
          float heat=s.g*1.5*floor(strength/64.)/32.;
          float opacity=mod(strength,64.)/63.;
          // What has gone cold is smoke at once. The glow draws back into the
          // folds instead of turning the whole cloud brick red.
          heat*=smoothstep(.02,.34,heat);
          vec3 fire=vec3(heat*3.5,pow(max(0.,heat*1.95-.12),1.3),pow(max(0.,heat*1.35-.46),1.5));
          if(burn<0.) fire=fire.bgr*vec3(1.,1.15,1.1)+vec3(0.,fire.r*.16,0.);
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
    p.vx = p.vy = p.vz = p.drag = p.age = p.growth = p.cold = p.turn = p.loop = p.from = p.slow = 0;
    p.heat = p.opacity = p.to = 1;
    p.spin = book === 'puff' || book === 'air' ? Math.random()*6.28 : (Math.random()-.5)*(book === 'sparks' ? 1.2 : .3);
    p.mirror = book !== 'fan' && Math.random() < .5 ? -1 : 1;
    return Object.assign(p,extra);
  }

  update(dt: number, shown: (p: Cloud) => boolean) {
    let n = 0, kept = 0;
    for (let i=0;i<this.count;i++) {
      const p = this.pool[i];
      p.age += dt;
      if (p.age >= p.life) continue;
      // They keep their order, so what was laid down first stays behind.
      this.pool[i] = this.pool[kept];
      this.pool[kept++] = p;
      if (p.age < 0) continue;
      const slow = Math.exp(-p.drag*dt);
      p.vx *= slow; p.vy *= slow; p.vz *= slow;
      p.x += p.vx*dt; p.y += p.vy*dt; p.z += p.vz*dt;
      p.spin += p.turn*dt;
      if (!shown(p)) continue;
      const [top,tile,columns,frames,foot,rush] = BOOKS[p.book], u = p.age/p.life;
      // What was given more time bursts open as briskly as ever. It is the
      // smoke that takes its time to go.
      const t = p.slow ? u*(1.5-.5*u) : u;
      const at = p.loop ? (p.age*p.loop)%frames : Math.min(frames-1.001,(p.from+(p.to-p.from)*(rush === 1 ? t : t**(1/rush)))*frames), a = Math.floor(at), b = p.loop ? (a+1)%frames : Math.min(frames-1,a+1);
      const size = p.size+p.growth*t;
      // Fires that loop swell up and die down. Everything else erodes itself.
      const fade = p.loop ? Math.min(1,p.age*5,(p.life-p.age)*1.6) : p.to < 1 ? Math.min(1,(1-t)*3) : 1;
      // A ball of fire starts out white and soon only glows in its folds.
      const burn = p.book === 'blast' || p.book === 'air' ? t < .05 ? 1.35 : Math.max(.4,1.35-4.4*(t-.05)) : 1;
      const heat = Math.round(Math.max(0,Math.min(1.9,p.heat*burn))*32), opacity = Math.round(Math.max(0,Math.min(1,p.opacity*fade))*63);
      this.at.setXYZW(n,p.x,p.y,p.z,size);
      this.look.setXYZW(n,p.spin,p.mirror,1-foot,heat*64+opacity+Math.min(.998,at-a));
      this.frames.setXYZW(n,a%columns*tile/W,(top+Math.floor(a/columns)*tile)/H,b%columns*tile/W,(top+Math.floor(b/columns)*tile)/H);
      this.tone.setXYZW(n,(p.tint>>16)/255,((p.tint>>8)&255)/255,(p.tint&255)/255,p.cold ? -tile : tile);
      const one = (first[p.book]+a)*SIDES, two = (first[p.book]+b)*SIDES, box = this.box.array as Float32Array, cut = this.cut.array as Float32Array;
      for (let k=0;k<4;k++) { box[n*4+k] = join(outlines,one,two,k); cut[n*4+k] = join(outlines,one,two,k+4); }
      n++;
    }
    this.count = kept;
    this.geo.instanceCount = n;
    if (n) for (const attr of [this.at,this.look,this.frames,this.tone,this.box,this.cut]) {
      attr.clearUpdateRanges();
      attr.addUpdateRange(0,n*4);
      attr.needsUpdate = true;
    }
  }
}

// What is left of a wreck: torn sheets, bent struts and lumps, burnt black.
// They tumble, bounce once or twice and lie still before they sink away.
const SHARDS = 150, SORTS = 3;

function scrap(sort: number) {
  const roll = seed(61+sort*7), position: number[] = [], color: number[] = [];
  const put = (p: readonly number[], shade: number) => { position.push(...p); color.push(shade,shade*.96,shade*.92); };
  if (sort === 1) {
    // An angle iron, twisted along its length.
    const at = (i: number, k: number) => {
      const t = i/6, a = t*1.7, r = .11, u = [[1,0],[0,0],[0,1]][k];
      return [(t-.5)*1.6, .16*Math.sin(t*3.1)+r*(u[0]*Math.cos(a)-u[1]*Math.sin(a)), .2*t*t+r*(u[0]*Math.sin(a)+u[1]*Math.cos(a))];
    };
    for (let i=0;i<6;i++) for (let k=0;k<2;k++) {
      const s = .5+.5*roll();
      for (const [m,n] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]) put(at(i+m,k+n),s);
    }
  } else {
    // A sheet with a ragged rim, curled by the blast, or a crumpled lump.
    const n = 11, rim = Array.from({ length:n },(_,i) => {
      const a = i/n*Math.PI*2, r = .3+roll()*.34, x = Math.cos(a)*r*1.25, z = Math.sin(a)*r;
      return [x,(sort ? .16 : .42)*x*x*(1+roll())+(roll()-.5)*(sort ? .4 : .1),z];
    });
    const heart = [[.05,-.04,.02],[-.02,sort ? -.3 : -.075,-.03]];
    for (let i=0;i<n;i++) for (const [k,h] of heart.entries()) {
      const a = rim[i], b = rim[(i+1)%n], s = .35+roll()*.75;
      put(h,s*1.15); put(k ? b : a,s*.6); put(k ? a : b,s*.6);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(position,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(color,3));
  geo.computeVertexNormals();
  return geo;
}

export class Debris {
  private meshes: T.InstancedMesh[];
  private list = Array.from({ length: SHARDS*SORTS },(_,i) => ({
    sort: i%SORTS, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, a: 0, b: 0, va: 0, vb: 0, sx: 1, sy: 1, sz: 1, age: 0, life: 0, floor: .2, smoke: false,
  }));
  private next = 0;
  private live = 0;
  private o = new T.Object3D();
  private tint = new T.Color();

  // `trail` is told where every smoking piece is while it flies.
  constructor(scene: T.Object3D, private trail: (piece: object, x: number, y: number, z: number) => void) {
    const mat = new T.MeshStandardMaterial({ roughness:.78, metalness:.25, side:T.DoubleSide, vertexColors:true });
    this.meshes = Array.from({ length:SORTS },(_,sort) => {
      const mesh = new T.InstancedMesh(scrap(sort),mat,SHARDS);
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      for (let i=0;i<SHARDS;i++) mesh.setColorAt(i,this.tint.setHex([0x35312d,0x4a443d,0x2a2725,0x5a4a3a,0x3d3b38,0x1f1d1c][i%6]));
      mesh.castShadow = true;
      mesh.frustumCulled = false;
      mesh.count = 0;
      scene.add(mesh);
      return mesh;
    });
  }

  // Throws `n` pieces. The first `smoking` of them burn and draw smoke.
  burst(x: number, y: number, z: number, n: number, power: number, size: number, floor = 0, smoking = 0) {
    for (let i=0;i<n;i++) {
      const p = this.list[this.next++%this.list.length], a = Math.random()*6.28, v = power*(.35+Math.random()*.9), s = size*(.35+Math.random()**2*.95), burns = i < smoking;
      Object.assign(p,{ x, y:y+floor, z, floor:floor+.2, vx:Math.cos(a)*v, vz:Math.sin(a)*v, vy:power*(burns ? 1.1+Math.random()*1.1 : .7+Math.random()*1.25), a, b:a*2, va:(Math.random()-.5)*22, vb:(Math.random()-.5)*22,
        sx:s*(.7+Math.random()*.7), sy:s*(.6+Math.random()*.6), sz:s*(.7+Math.random()*.7), age:0, life:2.4+Math.random()*2.4, smoke:burns });
    }
    this.live = Math.max(this.live,4.9);
  }

  update(dt: number) {
    const {meshes} = this;
    if (this.live <= 0) { for (const mesh of meshes) mesh.visible = false; return; }
    this.live -= dt;
    const count = [0,0,0], {o} = this;
    for (const p of this.list) {
      if (p.age >= p.life) continue;
      p.age += dt;
      p.vy -= 21*dt;
      p.x += p.vx*dt; p.y += p.vy*dt; p.z += p.vz*dt;
      if (p.y < p.floor && p.vy < 0) {
        p.y = p.floor;
        p.vy = p.vy < -3 ? -p.vy*.3 : 0;
        p.vx *= .5; p.vz *= .5; p.va *= .4; p.vb *= .4;
        p.smoke = false;
      }
      p.a += p.va*dt; p.b += p.vb*dt;
      if (p.smoke && dt > 0) this.trail(p,p.x,p.y,p.z);
      const sink = Math.min(1,(p.life-p.age)*2);
      o.position.set(p.x,p.y,p.z);
      o.rotation.set(p.a,p.b,0);
      o.scale.set(p.sx*sink,p.sy*sink,p.sz*sink);
      o.updateMatrix();
      meshes[p.sort].setMatrixAt(count[p.sort]++,o.matrix);
    }
    meshes.forEach((mesh,i) => {
      mesh.count = count[i];
      mesh.visible = !!count[i];
      mesh.instanceMatrix.needsUpdate = true;
    });
  }
}
