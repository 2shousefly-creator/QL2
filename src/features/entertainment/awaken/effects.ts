import * as T from 'three';
import { LIT } from './recon';
import { domeActive } from './combat';
import { ascent, descent, LAUNCH_TIME, cells, clamp, type Gun } from './arsenal';
import { flight, visible, elevation, STEP, type Actor, type Battle, type Impact, type Shot } from './battle';
import { paintCanvas, seed } from './mesh';

const MAX = 1650;
const SHAPES = 9;
const CLOUD = 0, HALO = 1, FIRE = 2, BEAM = 3, WAVE = 4, CRATER = 5, SPARK = 6, TRACK = 7, MISSILE = 8;

// Noise is evaluated once, never per-fragment on a phone. Most of the sprites
// are drawn with normal alpha. Hot particles add light in the same draw call.
function sprites() {
  const n = 128, ctx = paintCanvas(SHAPES * n, n);
  const data = ctx.createImageData(SHAPES * n, n);
  const random = seed(739);
  const field = Float32Array.from({ length: 128 * 128 }, random);
  const at = (x: number, y: number) => field[(x & 127) + (y & 127) * 128];
  function noise(x: number, y: number) {
    const i = Math.floor(x), j = Math.floor(y);
    const u = x - i, v = y - j;
    return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) +
      (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
  }
  for (let i = 0; i < n * n; i++) {
    const x = (i % n + .5) / n * 2 - 1, y = (Math.floor(i / n) + .5) / n * 2 - 1;
    const r = Math.hypot(x, y);
    const fbm = noise(x * 3, y * 3) * .46 + noise(x * 7, y * 7) * .3 +
      noise(x * 17, y * 17) * .16 + noise(x * 41, y * 41) * .08;
    const billow = r + .68 * (fbm - .47);
    const radial = Math.max(0, 1 - r);
    const alpha = [
      Math.max(0, .88 - billow) * 2.3 * Math.min(1, radial * 8),
      radial ** 3.2,
      Math.max(0, .83 - billow) * 2.8 * Math.min(1, radial * 7),
      Math.max(0, 1 - Math.abs(y)) ** 1.6 * Math.max(0, 1 - Math.abs(x) ** 5),
      Math.exp(-Math.abs(r - .82 + (fbm - .5) * .05) * 22),
      Math.max(0, 1 - billow) ** 1.6 * Math.min(1, radial * 8),
      radial ** .65,
      Math.abs(x) < .91 && Math.abs(y) < .92 ? (.34 + fbm) * (.6 + .4 * Math.cos(y * 12)) : 0,
    ];
    for (let s = 0; s < MISSILE; s++) {
      const k = ((Math.floor(i / n) * SHAPES + s) * n + i % n) * 4;
      const light = 255 * (.6 + .71 * fbm - .2 * y);
      data.data[k] = data.data[k + 1] = data.data[k + 2] = s === CLOUD ? light : 255;
      data.data[k + 3] = 255 * alpha[s];
    }
  }
  ctx.putImageData(data, 0, 0);
  // Fins, two-stage casing and ceramic nose for the heavy missile. Paint
  // once in the shared sprite atlas so neither launch nor flight adds a mesh.
  ctx.save();
  ctx.translate(MISSILE*n,0);
  const alloy = ctx.createLinearGradient(0,39,0,89);
  alloy.addColorStop(0,'#778490');
  alloy.addColorStop(.32,'#ffffff');
  alloy.addColorStop(.6,'#d2dde2');
  alloy.addColorStop(1,'#4d5765');
  ctx.strokeStyle = '#242a36';
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  for (const sign of [-1,1]) {
    ctx.fillStyle = '#e35829';
    ctx.beginPath();
    ctx.moveTo(8,64+sign*15); ctx.lineTo(6,64+sign*57);
    ctx.lineTo(22,64+sign*57); ctx.lineTo(49,64+sign*15);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = alloy;
  ctx.beginPath();
  ctx.moveTo(7,42); ctx.lineTo(89,42);
  ctx.quadraticCurveTo(108,45,124,64);
  ctx.quadraticCurveTo(108,83,89,86);
  ctx.lineTo(7,86); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#273641'; ctx.fillRect(21,42,7,44); ctx.fillRect(79,42,5,44);
  ctx.fillStyle = '#ff5428'; ctx.fillRect(66,42,9,44);
  ctx.fillStyle = '#ffecd0'; ctx.fillRect(9,51,97,4);
  ctx.restore();
  const tex = new T.CanvasTexture(ctx.canvas);
  tex.generateMipmaps = false;
  tex.minFilter = T.LinearFilter;
  return tex;
}

class Sprites {
  private geo = new T.InstancedBufferGeometry();
  private coords = this.attribute('centerScale');
  private style = this.attribute('spriteStyle');
  private tint = this.attribute('tint');
  private length = 0;
  private attribute(name: string) {
    const attr = new T.InstancedBufferAttribute(new Float32Array((MAX + 512) * 4), 4);
    attr.setUsage(T.DynamicDrawUsage);
    this.geo.setAttribute(name, attr);
    return attr;
  }

  constructor(scene: T.Scene) {
    this.geo.setAttribute('position', new T.Float32BufferAttribute([-.5,-.5,0, .5,-.5,0, .5,.5,0, -.5,.5,0], 3));
    this.geo.setIndex([0,1,2, 0,2,3]);
    const mat = new T.ShaderMaterial({
      uniforms: { atlas: { value: sprites() } },
      vertexShader: `
        attribute vec4 centerScale, spriteStyle, tint;
        varying vec2 tex;
        varying vec4 color;
        varying float luminous;
        void main() {
          float a=spriteStyle.y;
          vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*(position.xy*vec2(centerScale.w,spriteStyle.x));
          vec4 p=modelViewMatrix*vec4(centerScale.xyz,1.);
          if(spriteStyle.z>3.5 && (spriteStyle.z<5.5 || abs(spriteStyle.z-7.)<.5))
            p+=modelViewMatrix*vec4(q.x,0.,q.y,0.);
          else p.xy+=q;
          tex=vec2((position.x+.5+spriteStyle.z)/${SHAPES}.,position.y+.5);
          gl_Position=projectionMatrix*p;
          color=tint;
          luminous=spriteStyle.w;
        }`,
      fragmentShader: `
        varying vec2 tex;
        varying vec4 color;
        varying float luminous;
        uniform sampler2D atlas;
        void main() {
          vec4 s=texture2D(atlas,tex);
          float a=s.a*color.a;
          gl_FragColor=vec4(s.rgb*color.rgb*a,a*(1.-luminous));
        }`,
      transparent: true, depthWrite: false, blending: T.CustomBlending,
      blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
    });
    const mesh = new T.Mesh(this.geo, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 4;
    scene.add(mesh);
  }

  draw(s: number, x: number, y: number, z: number, w: number, h: number, spin: number, color: number, alpha: number, glow = 0) {
    if (alpha < .01 || this.length >= this.coords.count) return;
    const i = this.length++;
    this.coords.setXYZW(i, x, y, z, w);
    this.style.setXYZW(i, h, spin, s, glow);
    this.tint.setXYZW(i, (color >> 16) / 255, ((color >> 8) & 255) / 255, (color & 255) / 255, alpha);
  }

  flush() {
    this.geo.instanceCount = this.length;
    for (const attr of [this.coords, this.style, this.tint]) {
      attr.clearUpdateRanges();
      attr.addUpdateRange(0, this.length * 4);
      attr.needsUpdate = true;
    }
    this.length = 0;
  }
}

const fresh = () => ({
  x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, turn: 0, age: 0, life: 0,
  shape: 0, size: 0, growth: 0, color: 0, opacity: 0, glow: 0, gravity: 0,
});
const hot = (g: Gun | undefined) => g === 'burst' || g === 'sniper';
const energy = (g?: Gun) => g === 'pulse' || g === 'plasma' || g === 'nova';

// Atlas and the smaller shields of protected allies share one draw call.
class Domes {
  private ward = new T.InstancedBufferAttribute(new Float32Array(320),1).setUsage(T.DynamicDrawUsage);
  private mat = new T.ShaderMaterial({
    uniforms:{clock:{value:0}},
    transparent:true, depthWrite:false, blending:T.AdditiveBlending,
    vertexShader:`
      attribute float ward;
      varying float protection;
      varying vec3 vN;
      varying vec2 grid;
      void main() {
        vec3 axes = vec3(instanceMatrix[0].x,instanceMatrix[1].y,instanceMatrix[2].z);
        vN = normalize(normalMatrix*(normal/axes));
        protection = ward;
        grid = uv;
        gl_Position = projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float clock;
      varying float protection;
      varying vec3 vN;
      varying vec2 grid;
      void main() {
        float rim = pow(1.-clamp(vN.z,0.,1.),3.);
        float sweep = smoothstep(.9,1.,cos(10.*grid.y-clock*3.));
        float small = step(.5,protection);
        vec2 cells = abs(fract(grid*mix(vec2(22.,7.),vec2(10.,3.),small))-.5);
        float edge = smoothstep(.45,.49,max(cells.x,cells.y));
        float flash = max(0.,protection-1.);
        float alpha = .018+.31*rim+.024*edge+.036*sweep;
        alpha += small*(.035+.36*rim+.054*sweep)+flash*(.13+.2*edge);
        gl_FragColor = vec4(.2+.33*flash,.74+.19*small,1.,alpha);
      }`,
  });
  private mesh = new T.InstancedMesh(new T.SphereGeometry(1,24,10,0,Math.PI*2,0,Math.PI/2),this.mat,this.ward.count);
  private matrix = new T.Matrix4();
  constructor(scene: T.Scene) {
    this.mesh.geometry.setAttribute('ward',this.ward);
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
    this.mesh.count = 0;
    scene.add(this.mesh);
  }
  reset(t: number) {
    this.mat.uniforms.clock.value = t;
    this.mesh.count = 0;
  }
  place(x: number,z: number,radius: number,y = .21,height = radius*.42,ward = 0) {
    const index = this.mesh.count;
    if (index >= this.ward.count) return;
    this.mesh.setMatrixAt(index,this.matrix.makeScale(radius,height,radius).setPosition(x,y,z));
    this.ward.setX(index,ward);
    if (!index) {
      this.ward.needsUpdate = true;
      this.mesh.instanceMatrix.needsUpdate = true;
    }
    this.mesh.count++;
  }
}


export class Effects {
  private sprites: Sprites;
  private pool = Array.from({ length: MAX }, fresh);
  private count = 0;
  private recycle = 0;
  private last = -1;
  shake = 0;
  private domes: Domes;
  constructor(scene: T.Scene, private soil: { dust: number; dirt: number; scar: number }) {
    this.sprites = new Sprites(scene);
    this.domes = new Domes(scene);
  }

  private emit(shape: number, x: number, y: number, z: number, size: number, growth: number,
    life: number, color: number, opacity: number, glow = 0, vx = 0, vy = 0, vz = 0, gravity = 0) {
    const p = this.pool[this.count < MAX ? this.count++ : this.recycle++ % MAX];
    p.x = x; p.y = y; p.z = z;
    p.vx = vx; p.vy = vy; p.vz = vz; p.gravity = gravity;
    p.shape = shape; p.size = size; p.growth = growth; p.glow = glow;
    p.age = 0; p.life = life; p.color = color; p.opacity = opacity;
    p.spin = Math.random() * 6.28;
    p.turn = Math.random() * 1.5 - .75;
    return p;
  }

  private sparks(x: number, y: number, z: number, n: number, power: number) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28, v = power * (.28 + Math.random());
      this.emit(SPARK, x, y, z, .083 + Math.random() * .102, 0, .39 + Math.random() * .59,
        i % 2 ? 0xffa531 : 0xffed9c, 1, .92, Math.cos(a) * v, Math.random() * power * 1.45, Math.sin(a) * v, 14);
    }
  }

  private blast(x: number, y: number, z: number, size: number, ruin: boolean, radius = 0) {
    const rand = Math.random;
    this.emit(HALO, x, y + .35, z, size * 5, size * 3, .38, 0xff8329, 1, 1);
    this.emit(FIRE, x, y + .5, z, size * 1.55, size * 1.3, .22, 0xfff9cf, 1, .88);
    if (y < 3.2) {
      this.emit(WAVE, x, .25, z, size * .9, Math.max(size * 4.2,radius * 2.2), .52, 0xffdd92, .73, .59);
      this.emit(CRATER, x, .224, z, size * 2.9, .4, ruin ? 23 : 8, 0x211711, .94);
      this.emit(CRATER, x, .24, z, size * 4.6, size * 1.8, .28, 0xff862a, 1, 1);
      if (ruin && size > 1.15) {
        // A wreck smoulders for a few seconds after the initial blast.
        for (let i = 1; i <= 14; i++) {
          const t = .26 * i;
          const px = x + (rand() - .5) * size, pz = z + (rand() - .5) * size;
          this.emit(CLOUD, px, .48, pz, size * .61, size, 2.5, 0x3f3a36, .63, 0, .88, 1.6, .25).age = -t;
          this.emit(FIRE, px, .45, pz, size * (1 - i / 18), .14, .73, 0xff7417, .97, .5, .16, 1.17).age = -t;
        }
      }
    }
    const n = ruin ? 12 : 6;
    for (let i = 0; i < n; i++) {
      const a = i * 2.4, vx = Math.cos(a) * size, vz = Math.sin(a) * size;
      const life = .4 + rand() * .48;
      const dark = i % 2 ? 0x2d2b2a : 0x575352;
      this.emit(CLOUD, x + vx * .33, y + .23, z + vz * .33, size, size * 1.54,
        ruin ? 3 + rand() * 1.2 : 1.75, dark, .84, 0, .63 + vx * .39, .6 + rand() * 1.12, vz * .46);
      this.emit(FIRE, x, y + .16, z, size * (.57 + rand()), size * .53, life,
        i % 2 ? 0xff6717 : 0xffb524, .98, .4, vx * .96, rand() * 2.3, vz * .96);
      if (y <= 2) this.emit(CLOUD, x, .49, z, size * 1.15, size * 1.7, .94, this.soil.dust, .46, 0, vx * 2, .21, vz * 2);
      if (ruin) {
        this.emit(SPARK, x, y + .3, z, .29, .11, 1.51, 0x342822, 1, 0, vx * 2.4, 3 + rand() * 5, vz * 2.4, 13);
        // Secondary detonations start after the pressure wave has passed.
        if (i % 3 === 0) {
          const p = this.emit(FIRE, x + vx * .45, y, z + vz * .45, size * .72, size, .81, 0xff8a18, .9, .49, 0, 2, 0);
          p.age = -rand() * .46;
        }
      }
    }
    this.sparks(x, y + .16, z, ruin ? 24 : 11, ruin ? 7 : 5);
    this.shake = Math.max(this.shake, Math.min(.21, size * .055));
  }

  private column(x:number,z:number,bottom:number,top:number,width:number,color:number,pitch:number) {
    const h = Math.max(0,top-bottom);
    if (!h) return;
    for (const k of [5,2,1]) this.sprites.draw(BEAM,x,bottom+h*.5,z,h*Math.cos(pitch),width*k,
      Math.PI*.5,k===1 ? 0xf4ffff : color,k===5 ? .24 : k===2 ? .57 : 1,1);
  }

  // A fast pressure front rolls into slower, rising billows. Delay the
  // embers so the hot core does not wash out the subsequent smoke.
  private firestorm(x:number, z:number, radius:number, cold:boolean, heavy:boolean) {
    const n = heavy ? 18 : 30;
    const tint = cold ? 0x7ae8ff : 0xff9428;
    const size = heavy ? 1.65 : 2.55;
    for (let i=0;i<n && this.count<MAX*.93;i++) {
      const phi = i*2.4, u = Math.cos(phi), v = Math.sin(phi);
      const d = radius*(.08+.62*Math.random()), age = -.08-.38*d/radius;
      const px = x+u*d, pz = z+v*d;
      const up = 1.7+Math.random()*2.7;
      this.emit(CLOUD,px,.58,pz,size,size*1.8,2.35+Math.random()*1.25,
        cold ? 0x505e70 : i%2 ? 0x362b2a : 0x6e5140,.84,0,.86+u*.74,up,v*.94).age=age-.27;
      this.emit(FIRE,px,.72,pz,size*1.39,size*.71,.94+Math.random()*.66,
        i%3 ? tint : cold ? 0x378aff : 0xff411b,.94,.72,u*1.1,up*.74,v*1.1).age=age;
      this.emit(SPARK,px,.79,pz,.22,-.14,1.82,tint,1,.95,u*3,up*2.4,v*3,6).age=age-.41;
      if (i%3===0) this.emit(HALO,px,1.4,pz,size*3.6,-size*2,.72,0xffb258,.81,1,0,up).age=age-.52;
    }
  }

  private detonate(e: Impact) {
    const {x,y,z} = e;
    // Shock fronts follow the damage radius. Keep the bright core and
    // particle sprites at the same scale as the models on the battlefield.
    const r = cells(e.size);
    const space = e.gun === 'orbital';
    const tint = space ? 0x63ddff : 0xff9231;
    this.shake = Math.max(this.shake,space ? .55 : .63);
    this.firestorm(x,z,e.size,space,false);
    // A short white-hot core, rolling ground surge and slower outer front.
    this.emit(HALO,x,y+2,z,r*4,e.size*2,.28,0xfffbf4,.95,1);
    this.emit(WAVE,x,.35,z,r,e.size*2.38,1.27,space?0x8ceaff:0xffb74a,.89,.88);
    for (let i=0;i<44;i++) {
      const a=i*2.4, u=Math.cos(a), v=Math.sin(a), d=e.size*(.76+Math.random()*.29);
      const mist = this.emit(CLOUD,x+u*d*.3,.47,z+v*d*.3,1.98,4.55,1.48+Math.random(),
        space ? 0x65889c : 0xb08659,.75,0,u*d*.51,1.1+Math.random(),v*d*.51);
      mist.age = -.19 - (i%5)*.026;
      const debris = this.emit(SPARK,x+u,.74,z+v,.22,.13,1.84,space ? 0xc9ffff : 0xffb038,1,.71,
        u*d*.54,5+Math.random()*8,v*d*.54,12);
      debris.age=-.04*(i%4);
    }
    this.emit(HALO,x,y+1,z,r*3,r,.56,tint,1,1);
    this.emit(CRATER,x,.24,z,r*2,.5,24,0x231a1a,.88);
    for (let i=0;i<3;i++) {
      this.emit(WAVE,x,.31,z,r*.42,e.size*2.4,.91+i*.34,tint,1,.86).age = -i*.16;
    }
    for (let i=0; i<28; i++) {
      const u = Math.sin(i*2.4), v = Math.cos(i*2.4);
      this.emit(CLOUD,x+u,.4,z+v,2.7,3.8,2.1,space?0x788998:0xb69471,.69,0,u*r*.63,.53,v*r*.63);
      this.emit(SPARK,x,y+.6,z,.23,0,1.47,tint,1,1,u*r,Math.random()*10,v*r,8);
    }
    if (space) {
      // Collapsing plasma corona and fragments left by the orbital column.
      for (let j=0;j<10;j++) {
        this.emit(WAVE,x,.55+j*.95,z,r*1.48,-r,1.1,0x6fddff,.84,1,0,3).age=-j*.038;
        this.emit(HALO,x,1+j*1.76,z,r*1.35,1,.75,0x3fcfff,.92,1,0,5).age=-j*.019;
      }
      for (let i=0;i<32;i++) {
        const u = Math.sin(i*2.4), v = Math.cos(i*2.4), d = Math.random()*e.size;
        this.emit(HALO,x+u*d,1,z+v*d,3,1,1.36,0x31a9ff,1,1,-u,3,-v).age = -d*.09;
        this.emit(SPARK,x+u*d,.4,z+v*d,.26,-.12,1.23,0xb9fcff,1,1,.2,7+Math.random()*7,.2).age = -d*.09;
      }
      return;
    }
    // A delayed rising column rolls out into a cap, with the hot core
    // fading first, leaving a longer-lived ash plume.
    for (let i=0;i<30;i++) {
      const a=i*2.39996, dx=Math.sin(a), dz=Math.cos(a);
      this.emit(CLOUD,x+dx*r*.73,10+Math.sin(a*3),z+dz*r*.73,3.36,5.65,5.3,
        i%2?0x503e33:0x806857,.91,0,dx*1.05,1.38,dz*1.05).age=-1.12-(i%7)*.047;
      this.emit(FIRE,x+dx*r*.66,9,z+dz*r*.66,2.8,2,1.61,0xff7531,.85,.55,dx,1.26,dz).age=-.94;
    }
    for (let i=0;i<22;i++) {
      const h = i*.44;
      this.emit(CLOUD,x+.36*Math.sin(i),h+.3,z,2.55,2.86,3.8,0x55443c,.92,0,.35,.97,.18).age = -i*.046;
      this.emit(FIRE,x,h+.8,z,2.35,1.6,1.56,0xff8025,.92,.59,0,1.39).age = -i*.046;
    }
    for (let i=0;i<34;i++) {
      const u = Math.cos(i*2.4), v = Math.sin(i*2.4), d = 1.6+Math.random()*2.7;
      this.emit(CLOUD,x+u*d,9+Math.random()*2,z+v*d,4,3.1,5.2,i%2?0x443632:0x725b4a,.94,
        0,.46+u*.81,.88,v*.81).age = -.82-d*.08;
      this.emit(FIRE,x+u*d,8.81,z+v*d,3.7,1.4,1.86,i%2?0xffb439:0xff5919,.97,.54,
        u*.9,1.4,v*.9).age = -.74-d*.08;
    }
  }

  private charging(a: Actor, now: number, dt: number, pitch: number,
    inView: (x:number,z:number)=>boolean, targetKnown:boolean) {
    const p=a.cast!, t=Math.max(0,p.end-now);
    if (t>LAUNCH_TIME) return;
    const cold=a.faction==='ld', tint=cold?0x56eaff:0xff9d3e;
    if (visible(a) && inView(a.x,a.z)) {
      const y=elevation(a)+a.spec.height*.78;
      if (a.spec.gun==='nuke') {
        const lift=ascent(t), h=1.25+lift;
        if (lift<48) {
          const length=Math.min(7.4,h-.18);
          this.column(a.x,a.z,h-length,h,1.03,0xff6e14,pitch);
          this.sprites.draw(HALO,a.x,h,a.z,5.5,5.5,0,0xff8c25,.95,1);
          if (dt>0) {
            const dx=Math.sin(now*74), dz=Math.cos(now*74);
            this.emit(FIRE,a.x,h,a.z,1.42,1.14,.42,0xffbc48,.98,.68,dx,-4,dz);
            this.emit(CLOUD,a.x,h-.2,a.z,1.36,2.64,2.34,0xd1c9b7,.83,0,dx*.45,-1.4,dz*.45);
            if (lift<11) this.emit(CLOUD,a.x+dx,1.25,a.z+dz,1.71,3.39,1.9,0xb3a38c,.74,0,dx*4,.79,dz*4);
          }
        }
      } else {
        const power=clamp((LAUNCH_TIME-t)/2.25,0,1);
        const size=a.kind==='super' ? 2+power*6.8 : 4;
        this.sprites.draw(HALO,a.x,y,a.z,size,size,0,tint,.86,1);
        this.sprites.draw(SPARK,a.x,y,a.z,.46+power,.46+power,0,0xffffff,.98,1);
        for (let i=0;i<14;i++) {
          const r=now*5+i*2.4, d=2.62*(1-(now*1.26+i*.23)%1);
          this.sprites.draw(SPARK,a.x+Math.sin(r)*d,y+.24-d*.6,a.z+Math.cos(r)*d,.43,.11,r,tint,.96,1);
        }
        if (a.kind==='super' && t<3.16) {
          const w=clamp((3.16-t)*4,0,1)*clamp(t-1.32,0,1);
          if (w>0) this.column(a.x,a.z,y,y+Math.min(55,(3.16-t)*85),w*(1.08+Math.sin(30*now)*.15),tint,pitch);
          if (dt>0 && t>1.32) this.emit(SPARK,a.x,y,a.z,.18,.08,.89,0xbffcff,1,1,Math.sin(now*71)*3,12,Math.cos(now*71)*3);
        }
      }
    }
    if (a.kind!=='super' || !targetKnown || !inView(p.x,p.z)) return;
    if (cold && t<1.95) {
      const power=1-t/1.95, r=(t*.5+.19)*p.radius;
      this.sprites.draw(WAVE,p.x,.37,p.z,r*2,r*2*Math.sin(pitch),0,tint,.78,1);
      this.column(p.x,p.z,Math.max(.24,(t-.68)*33),54,2.5*(t>.72 ? .32 : .53+power**6*4.1),tint,pitch);
      this.sprites.draw(HALO,p.x,.49,p.z,3+power*13,3+power*13,0,tint,1,1);
      if (dt>0 && t<.73) this.sparks(p.x,.44,p.z,3,7);
    } else if (!cold && t<1.65) {
      const h=descent(t)+3.2;
      this.column(p.x,p.z,h,h+5.5,.97,0xff8c33,pitch);
      this.sprites.draw(HALO,p.x,h-2,p.z,4,4,0,0xff7023,.82,1);
      if (dt>0) this.emit(CLOUD,p.x,h+.48,p.z,1.12,1.27,.87,0xe6d6be,.69,0,.2,3.16);
    }
  }

  private ion(x: number,y: number,z: number,r: number) {
    this.emit(HALO,x,y,z,r*3.3,r,.33,0x46baff,1,1);
    this.emit(FIRE,x,y,z,r*.83,r*.45,.24,0xd9ffff,.95,.91);
    this.emit(WAVE,x,.27,z,r*.33,r*1.97,.44,0x4fceff,.87,.91);
    for (let i=0;i<10;i++) {
      const angle=i*2.4;
      this.emit(SPARK,x,y,z,.11,0,.51,0x95faff,1,.98,Math.sin(angle)*4,Math.random()*4,Math.cos(angle)*4,8);
    }
    this.emit(CLOUD,x,y,z,r,r,1.28,0x555e77,.53,0,.62,.94);
  }

  // A round that found no target throws up dirt, or a spout over the river.
  // The size follows the calibre, so a stray shell reads as a near miss.
  private splash(e: Impact) {
    const {x,z,gun} = e, heading = e.bearing ?? 0, fx = Math.sin(heading), fz = Math.cos(heading);
    const shell = gun === 'cannon' || gun === 'howitzer' || gun === 'rocket' || gun === 'fusion' || gun === 'warhead';
    const n = shell ? 11 : energy(gun) || gun === 'grenade' ? 6 : 3;
    const size = shell ? 1 : n === 6 ? .72 : .38;
    if (e.wet) {
      this.emit(WAVE,x,.2,z,size*.7,size*3.4,.8,0xd7f3ff,.66,.2);
      for (let i=0;i<n;i++) {
        const a = i*2.4, u = Math.cos(a), v = Math.sin(a);
        this.emit(CLOUD,x+u*.2,.4,z+v*.2,size*.62,size*.9,.62+Math.random()*.3,0xe4f6ff,.74,0,u*size*1.1,size*(4.2+Math.random()*3),v*size*1.1,11);
      }
      return;
    }
    if (shell) {
      this.emit(HALO,x,.7,z,3.1,1.2,.2,0xffa04a,.9,1);
      this.emit(FIRE,x,.5,z,1.15,.9,.24,0xffc65a,.96,.6,0,1.4);
      this.emit(WAVE,x,.25,z,.6,3.1,.4,0xe9cfa0,.5,.3);
      this.shake = Math.max(this.shake,.045);
    } else if (energy(gun)) this.emit(HALO,x,.5,z,2.1,.5,.2,0x6bd2ff,.9,1);
    this.emit(CRATER,x,.224,z,size*2,.2,shell ? 7 : 3.4,this.soil.scar,shell ? .72 : .5);
    for (let i=0;i<n;i++) {
      // Clods fly on along the line of fire, the lighter dust hangs behind.
      const a = i*2.4, u = Math.cos(a)*.8+fx*.7, v = Math.sin(a)*.8+fz*.7, up = .5+Math.random();
      this.emit(CLOUD,x+u*.24,.34,z+v*.24,size*.74,size*1.5,.8+Math.random()*.5,i%2 ? this.soil.dust : this.soil.dirt,.72,0,
        u*size*1.5,size*(1.5+up*1.6),v*size*1.5,1.6);
      if (shell || i<2) this.emit(SPARK,x,.4,z,.09+Math.random()*.1,0,.62+Math.random()*.4,this.soil.dirt,1,0,
        u*size*3.4,size*(3.4+up*3.4),v*size*3.4,13);
    }
  }

  private trigger(e: Impact) {
    const { x, y, z, gun, type } = e;
    if (type === 'shield') {
      this.emit(HALO,x,y,z,3,3,.25,0x53dfff,.97,1);
      this.emit(WAVE,x,y,z,1.2,4.1,.42,0x99eeff,1,1);
    } else if (type === 'flare') {
      for (let i=0;i<14;i++) {
        const u=Math.cos(i*2.4), v=Math.sin(i*2.4);
        this.emit(SPARK,x,y,z,.41,0,1.55,0xfff4ae,1,1,u*4,1.7,v*4,6);
        this.emit(FIRE,x,y,z,.63,-.3,1.1,0xff8a29,.9,.91,u*4,1.7,v*4,6);
      }
    } else if (type === 'jump') {
      this.emit(WAVE,x,.3,z,1,2.4,.49,0xffaf5a,.91,.72);
      this.sparks(x,y,z,7,3.7);
    } else if (type === 'ground') {
      this.splash(e);
    } else if (gun === 'nuke' || gun === 'orbital') {
      this.detonate(e);
    } else if (type === 'built') {
      this.emit(WAVE, x, .29, z, e.size * 2.7, 3, .8, 0x56faff, .9, .6);
    } else if (type === 'ruin') {
      const air = e.wreck?.spec.air && !e.wreck.landed;
      this.blast(x,y,z,.54+e.size*(e.wreck?.spec.size ? .65 : 1.05),!air);
      if (air && e.wreck) {
        const dx=e.wreck.stepX*22, dz=e.wreck.stepZ*22;
        for (let i=0;i<17;i++) {
          const t=i/20, drift=t*(2-t);
          const u=x+dx*drift, v=z+dz*drift, h=Math.max(.32,y*(1-1.34*t*t));
          this.emit(CLOUD,u,h,v,1.11,1.94,1.87,0x2a2524,.86,0,.54,.9).age=-t*1.17;
          this.emit(FIRE,u,h,v,1.31,.67,.55,0xff7a21,.97,.55,0,1).age=-t*1.17;
        }
        this.emit(CRATER,x+dx,.24,z+dz,4.2,.76,8,0x261809,.92).age=-1;
        this.emit(WAVE,x+dx,.32,z+dz,1,7,.69,0xffc47e,.86,.75).age=-1;
        this.emit(HALO,x+dx,.81,z+dz,9,3,.42,0xff7c1a,1,1).age=-1;
      }
    } else if (type === 'shot') {
      if (e.vertical) {
        this.emit(HALO,x,y,z,1.87,.36,.2,0xffac40,1,1);
        this.emit(FIRE,x,y+.12,z,.59,.24,.19,0xfff6c9,1,.91,0,2.17);
        for (let i=0;i<4;i++) {
          const angle = i*1.57;
          this.emit(CLOUD,x,y,z,.36,.82,.61,0xe3dfd4,.69,0,1.29*Math.sin(angle),.65,1.29*Math.cos(angle));
        }
        return;
      }
      const angle=e.bearing ?? 0, dx=Math.sin(angle), dz=Math.cos(angle);
      if (gun==='fusion') {
        this.emit(HALO,x,y,z,5.4,1.6,.21,0xff702b,1,1);
        this.emit(SPARK,x,y,z,1.32,-.75,.17,0xfffde5,1,1,dx*6,0,dz*6);
        this.emit(WAVE,x,y,z,.33,2.94,.26,0xffbc53,.91,.88);
        this.sparks(x,y,z,6,4);
        return;
      }
      const rear=gun==='rocket'||gun==='salvo'||gun==='plasma';
      const width=hot(gun) ? .23 : rear ? .38 : .61;
      const flash=energy(gun) ? 0x91f5ff : 0xffc561;
      for (let i=0;i<3;i++) {
        const v=(rear ? -1 : 1)*(2.4+3.2*i);
        this.emit(FIRE,x+dx*v*.055,y,z+dz*v*.055,width*(1.28-i*.29),.15,.105,
          i===0?0xffffed:flash,.98,.94,dx*v,.36,dz*v);
      }
      if (rear) this.emit(CLOUD,x-dx*.53,y,z-dz*.53,.45,1.21,.9,0xcac8c0,.62,0,-dx*1.88,.46,-dz*1.88);
      if (energy(gun)) {
        this.emit(HALO,x,y,z,2.88,0,.22,0x5ecaff,1,1);
        this.emit(SPARK,x,y,z,.67,.15,.13,0xe1ffff,1,.95);
        return;
      }
      const r = hot(gun) || gun === 'salvo' ? .62 : 1.44;
      this.emit(HALO, x, y, z, r * 2.5, 0, .16, 0xffa139, 1, 1);
      this.emit(FIRE, x, y, z, r, .3, .13, 0xffefbb, 1, .7);
      this.emit(CLOUD, x, y, z, r * .58, r * 1.24, .66, 0xc0ad96, .54, 0, .48, .69);
      if (gun === 'cannon' || gun === 'howitzer') {
        this.emit(CRATER, x, .25, z, 5.3, 1.7, .17, 0xffb24a, .8, 1);
        for (let i = 0; i < 5; i++) {
          this.emit(CLOUD, x, .42, z, 1.15, .97, .75, 0xcfaa7e, .49, 0, Math.sin(i * 1.26) * 3, .43, Math.cos(i * 1.26) * 3);
        }
      }
    } else if (gun === 'rocket' || gun === 'howitzer' || gun === 'warhead') {
      const size = gun==='howitzer' ? 1.69 : gun==='warhead' ? 2.11 : 1.12;
      this.blast(x,y,z,size,false,e.size);
      if (gun === 'warhead') {
        this.shake = Math.max(this.shake,.24);
        this.emit(HALO,x,y+.8,z,12,8,.31,0xffe485,1,1);
        this.emit(WAVE,x,.34,z,1.1,e.size*2.34,.84,0xff8847,.92,.83).age=-.13;
        this.emit(CRATER,x,.25,z,e.size,.94,12,0x2c1918,.89);
        this.firestorm(x,z,e.size,false,true);
      }
      this.emit(WAVE,x,y,z,.29,e.size*1.94,.31,0xffdb8a,.86,.84);
      for (let j=0;j<7;j++) {
        const dx=Math.cos(j*2.4), dz=Math.sin(j*2.4);
        this.emit(FIRE,x+dx*.33,y+.16,z+dz*.33,.93,.72,.39+Math.random()*.31,
          j%2?0xff7332:0xffdb67,.98,.68,dx*size*2,1.6+Math.random()*2,dz*size*2).age=-.055;
        this.emit(CLOUD,x,y,z,.72,1.79,1.33,0x50483f,.68,0,dx*size,2.4,dz*size).age=-.17;
      }
    } else if (gun === 'salvo') {
      // Ten overlapping impacts share the particle budget of a heavy blast.
      this.emit(WAVE,x,.27,z,.55,e.size*2,.44,0xffb14a,.62,.58);
      this.emit(HALO,x,y+.39,z,3.28,1,.29,0xff8329,.87,.93);
      this.emit(FIRE,x,y+.24,z,1.31,1.14,.51,0xffb331,.97,.53,.21,1.78);
      this.emit(CLOUD,x,y+.42,z,1.48,1.64,1.71,0x504b45,.72,0,.58,1.34,.29);
      this.emit(CRATER,x,.224,z,2.46,.31,7,0x231a15,.68);
      this.sparks(x,y,z,3,4.5);
      this.shake = Math.max(this.shake,.068);
    } else if (energy(gun)) {
      this.ion(x,y,z,cells(e.size)*(gun === 'nova' ? .54 : .72));
    } else if (gun === 'flame' || gun === 'fusion') {
      if (gun === 'fusion') {
        this.emit(HALO,x,y+.51,z,6.4,5.2,.27,0xffefad,1,1);
        this.sparks(x,y,z,15,7);
        this.emit(WAVE,x,.3,z,.6,e.size*2.44,.53,0xff9537,.91,.72);
        for (let i=0;i<12;i++) {
          const angle = i*2.4, r = e.size*Math.sqrt((i+1)/12);
          this.emit(FIRE,x+Math.cos(angle)*r,.48,z+Math.sin(angle)*r,.85,.58,.76,
            i%3 ? 0xff6022 : 0xffb43c,.84,.63,0,1.76).age = -.22*r/e.size;
        }
      }
      this.emit(CRATER,x,.22,z,cells(e.size)*1.82,1,5,0x4c230b,.73);
      this.emit(HALO,x,y,z,4,1,.34,0xff8312,1,1);
      for (let i=0;i<9;i++) this.emit(FIRE,x,y,z,.91,.84,.67+Math.random()*.52,0xff631b,.91,.6,
        Math.cos(i*2.4)*2,1+Math.random()*1.86,Math.sin(i*2.4)*2);
    } else if (hot(gun)) {
      this.emit(HALO, x, y, z, 1.74, 0, .19, 0xffc561, .91, .85);
      this.emit(CLOUD, x, y, z, .52, .65, .47, 0x8d7464, .66, 0, .15, .9);
      this.sparks(x, y, z, 4, 3.7);
    } else this.blast(x, y, z, cells(e.size) * .48 + .48, false, e.size);
  }

  private projectile(s: Shot, dt: number, delay: number, pitch: number, showSource: boolean) {
    const rocket = s.gun === 'howitzer' || s.gun === 'salvo' || s.gun === 'rocket' || s.gun === 'warhead' || s.gun === 'plasma' || s.gun === 'nova';
    const bullet = hot(s.gun), blue = energy(s.gun);
    const t = (s.age+delay)/s.duration;
    const dx = s.toX - s.fromX, dz = s.toZ - s.fromZ;
    const dy = s.toY - s.fromY + 4 * s.arc * (1 - 2 * (s.age + delay) / s.duration);
    const bend = 4*s.bend*(1-2*t)/(Math.hypot(dx,dz)||1);
    const v = dy * Math.cos(pitch) - (dz+dx*bend) * Math.sin(pitch);
    const angle = Math.atan2(v, dx-dz*bend);
    if (s.gun === 'fusion') {
      // A single hot pellet with a short, collimated afterimage.
      const r = .95 + .11*Math.cos(s.age*62);
      this.sprites.draw(HALO,s.x,s.y,s.z,5*r,5*r,angle,0xff5926,1,1);
      this.sprites.draw(BEAM,s.x,s.y,s.z,3.6,.48,angle,0xffc948,.98,1);
      this.sprites.draw(SPARK,s.x,s.y,s.z,r*1.7,r*1.7,angle,0xffb338,1,1);
      this.sprites.draw(SPARK,s.x,s.y,s.z,r,r,angle,0xfffff4,1,1);
      if (dt>0 && this.count<MAX*.87) {
        for (let i=0;i<3;i++) {
          flight(s,delay-dt*i/3);
          this.emit(HALO,s.x,s.y,s.z,1.27,-1,.105,0xff8826,1,1);
        }
      }
      return;
    }
    if (s.gun === 'flame') {
      const width = s.splash*t;
      for (let i=0; i<6; i++) {
        const k = (Math.random()-.5)*width*1.8/(Math.hypot(dx,dz)||1);
        this.emit(FIRE,s.x-dz*k,s.y,s.z+dx*k,.56+t,.83,.31+t*.29,
          i%2 ? 0xff6d14 : 0xffd147,.98,.61,dx*.37,.87,dz*.37);
      }
      this.sprites.draw(HALO,s.x,s.y,s.z,2.24+width,2.24+width,0,0xff6d10,.89,1);
      return;
    }
    const projectedSpeed = s.mode === 'guided' ? s.speed : Math.hypot(dx,v) / s.duration;
    const length = Math.min(2.85, projectedSpeed * (bullet ? .044 : .065));
    const color = blue ? 0x69e2ff : s.gun === 'sniper' ? 0xfff5d7 : s.source.faction === 'kc' ? 0xff9c51 : 0xffdb75;
    if (showSource && (s.gun === 'sniper' || s.source.kind === 'zeus')) {
      const projection = dy*Math.cos(pitch)-dz*Math.sin(pitch);
      const dist = Math.hypot(dx,projection)*t;
      const offset = s.gun === 'sniper' ? 0 : .25;
      for (let j=0;j<(offset ? 2 : 1);j++) {
        const lateral = j ? -offset : offset;
        this.sprites.draw(BEAM,(s.x+s.fromX)*.5-lateral*Math.sin(angle),(s.y+s.fromY)*.5,
          (s.z+s.fromZ)*.5-lateral*Math.cos(angle),dist,blue ? .16 : .073,angle,color,.97,1);
      }
    }
    if (bullet) {
      this.sprites.draw(BEAM,s.x,s.y,s.z,length*1.19,.31,angle,color,.39,.97);
      this.sprites.draw(BEAM,s.x,s.y,s.z,length*.79,.076,angle,0xfff6cc,1,1);
    }
    if (s.gun === 'warhead') {
      const ux = Math.cos(angle), uy = Math.sin(angle)*Math.cos(pitch), uz = -Math.sin(angle)*Math.sin(pitch);
      const plume = 2.9+.31*Math.cos(s.age*53);
      this.sprites.draw(BEAM,s.x-ux*2,s.y-uy*2,s.z-uz*2,plume,1.08,angle,0xff8626,1,1);
      this.sprites.draw(HALO,s.x-ux,s.y-uy,s.z-uz,3.6,2.6,angle,0xffaf47,1,1);
      this.sprites.draw(BEAM,s.x-ux*1.55,s.y-uy*1.55,s.z-uz*1.55,1.74,.54,angle,0xffffe2,1,1);
      this.sprites.draw(MISSILE,s.x,s.y,s.z,.83*3,.36*3,angle,0xffffff,1);
      if (dt>0 && this.count < MAX*.88) {
        this.emit(CLOUD,s.x-ux*2,s.y-uy*2,s.z-uz*2,.84,1.74,1.54,0xc9c4b9,.66,0,.42,.73);
        this.emit(FIRE,s.x-ux*2,s.y-uy*2,s.z-uz*2,.75,-.53,.26,0xff7925,.87,.85);
      }
      return;
    }
    if (rocket) {
      const ux = Math.cos(angle), uy = Math.sin(angle);
      // The body sits ahead of the exhaust. Project its offset onto the
      // camera plane so a descending round turns with its trajectory.
      this.sprites.draw(BEAM, s.x + .3 * ux, s.y + .3 * uy * Math.cos(pitch), s.z - .3 * uy * Math.sin(pitch),
        .83, .36, angle, 0x252528, 1);
      this.sprites.draw(BEAM,s.x+.49*ux,s.y+.49*uy*Math.cos(pitch),s.z-.49*uy*Math.sin(pitch),
        .79,.19,angle,0xe4ebea,1);
      this.sprites.draw(SPARK,s.x+.75*ux,s.y+.75*uy*Math.cos(pitch),s.z-.75*uy*Math.sin(pitch),
        .29,.16,angle,blue?0x83faff:0xff7b27,1,.65);
      this.sprites.draw(HALO, s.x, s.y, s.z, 2, 1.1, angle, blue ? 0x7aeaff : 0xff7924, .93, 1);
      this.sprites.draw(BEAM,s.x-.34*ux,s.y-.34*uy*Math.cos(pitch),s.z+.34*uy*Math.sin(pitch),
        1.26,.38,angle,blue ? 0x99fbff : 0xffd986,1,1);
    }
    this.sprites.draw(BEAM, s.x, s.y, s.z, length, bullet ? .115 : .205, angle, color, 1, .89);
    this.sprites.draw(HALO, s.x, s.y, s.z, .9, .9, angle, color, .9, 1);
    this.sprites.draw(SPARK, s.x, s.y, s.z, bullet ? .2 : .41, .14, angle, 0xfff6cf, 1, .6);
    if (bullet || dt <= 0) return;
    // Sample the curve between frames. Smoke stays in world space after impact.
    const n = Math.min(5, Math.ceil(dt * (s.gun === 'salvo' ? 29 : rocket ? 68 : 40)));
    for (let i = 0; i < n; i++) {
      flight(s, delay - dt * i / n);
      if (blue) {
        this.emit(HALO,s.x,s.y,s.z,.81,.51,.41,0x359dff,.87,1);
        this.emit(SPARK,s.x,s.y,s.z,.18,0,.27,0xa8edff,.76,1,.18,.12);
        continue;
      }
      if (rocket && this.count < MAX*.76 && s.gun !== 'salvo' && i===0) this.emit(SPARK,s.x,s.y,s.z,.16,0,.49,0xff9023,.93,.86,.5,1,-.4,5);
      if (this.count<MAX*.87 || i===0 && !rocket)
        this.emit(CLOUD,s.x,s.y,s.z,rocket ? .38 : .22,rocket ? .91 : .42,rocket ? .81 : .42,
          rocket ? 0xe6e1d7 : 0xb19a86,rocket ? .55 : .39,0,.33,.34);
      if (rocket && i===0 && this.count<MAX*.89)
        this.emit(HALO,s.x,s.y,s.z,.73,-.49,.23,0xff9145,.85,.96);
    }
  }

  update(b: Battle, dt: number, delay: number, pitch: number,
    inView: (x: number, z: number) => boolean, sound: (e: Impact) => void) {
    this.shake *= Math.exp(-(this.shake>.16 ? 6.5 : 11)*dt);
    for (const e of b.effects) if (inView(e.x,e.z) &&
      ((e.gun === 'nuke' || e.gun === 'orbital' || (!e.side && e.type === 'ruin')) ? b.explored(e) : b.lit(e))) {
      this.trigger(e);
      if (e.type !== 'shield' && e.type !== 'flare' && e.type !== 'jump') sound(e);
    }
    b.effects.length = 0;
    this.domes.reset(b.time);
    for (const a of b.actors) {
      if (a.cast) this.charging(a,b.time+delay,dt,pitch,inView,b.explored(a.cast));
      if (!visible(a)) continue;
      if (domeActive(a,b.time)) {
        const radius = a.spec.detect, span = radius*2.44;
        this.domes.place(a.x,a.z,radius);
        this.sprites.draw(WAVE,a.x,.27,a.z,span,span*Math.sin(pitch),0,0x67dcff,.54,1);
      }
      if (!inView(a.x,a.z)) continue;
      const now = b.time + delay;
      if (b.covered(a)) {
        const t = clamp(delay/STEP,0,1);
        const x = a.oldX+(a.x-a.oldX)*t, z = a.oldZ+(a.z-a.oldZ)*t;
        const radius = Math.max(1,a.radius*(a.spec.size ? 1.34 : 1.64));
        const height = (a.spec.height+.23)*(a.spec.group === 0 ? 1.63 : 1.24);
        this.domes.place(x,z,radius,elevation(a)+.17,height,1+a.hit*2);
      }
      if (a.flameEnd > now) {
        const dx = Math.sin(a.aim), dz = Math.cos(a.aim);
        const fade = Math.min(1,(a.flameEnd-now)*7);
        for (let i=0;i<16;i++) {
          const t = (i+(now*8)%1)/16, d = 1.05+t*(a.spec.range-1.05);
          const r = .72+2.3*t, sway = Math.sin(now*19+i*2.7)*.36*t;
          const x = a.x+dx*d+dz*sway, z = a.z+dz*d-dx*sway;
          if (b.recon.at(x,z) !== LIT) continue;
          const y = 1.22+t*(.29*Math.cos(i*5-now*13)-.54);
          this.sprites.draw(FIRE,x,y,z,r,r,i+now*3,t<.25 ? 0xffef9b : i%2 ? 0xff7214 : 0xffac25,fade*.93,.57);
          if (i%3 === 0) this.sprites.draw(HALO,x,y,z,r*2,r*2,0,0xff6610,fade*.58,.85);
        }
      }
      if (a.kind === 'artemis' && a.locked>0 && a.locked<.5 && a.target && visible(a.target)) {
        const width=2.9-a.locked*3;
        this.sprites.draw(WAVE,a.target.x,elevation(a.target)+.31,a.target.z,width,width,0,0xff654b,.91,1);
      }
    }
    if (b.time - this.last >= .09) {
      this.last = b.time;
      for (const a of b.actors) {
        if (!visible(a) || !inView(a.x, a.z)) continue;
        const { x, z, radius: r } = a;
        if (a.kind === 'salamander' && a.boost > b.time && this.count < MAX*.85) {
          const angle = b.time*7;
          this.emit(SPARK,x+Math.sin(angle)*1.4,.5,z+Math.cos(angle)*1.4,.28,-.16,.94,0x66ffbc,1,.74,0,2.1);
        }
        if (a.burnUntil > b.time) {
          this.emit(FIRE,x+(Math.random()-.5)*r,.72,z,.92+r*.39,.26,.65,0xff701c,.95,.69,.21,1.86,.18);
          this.emit(CLOUD,x,1.01,z,.74,1.34,1.3,0x423734,.64,0,.48,1.9,.26);
        }
        if (a.spec.group===4 && a.moving && this.count < MAX*.8) {
          const dx = Math.sin(a.yaw), dz = Math.cos(a.yaw);
          for (const sign of [-1,1]) {
            const u=x-dx*1.34+dz*sign*.31, v=z-dz*1.34-dx*sign*.31;
            this.emit(HALO,u,elevation(a)+.62,v,1.21,.21,.26,a.kind==='hawk' ? 0xff8231 : 0x75deff,1,1,-dx*2,0,-dz*2);
            this.emit(CLOUD,u,elevation(a)+.58,v,.36,.91,1.08,0xf4faff,.38,0,-dx*.93,.01,-dz*.93);
          }
        }
        if (a.spec.group === 3 && this.count < MAX * .75) {
          const a1 = b.time * 11 + a.id;
          const dx = Math.cos(a1), dz = Math.sin(a1);
          this.emit(CLOUD, x + dx, .35, z + dz, 1.98, 1.94, .77, this.soil.dust, .33, 0, dx * 3.1, .33, dz * 3.1);
        }
        if (a.moving && !a.spec.air && r > .6 && this.count < MAX * .8) {
          const dx = Math.sin(a.yaw), dz = Math.cos(a.yaw);
          this.emit(CLOUD, x - dx * r, .36, z - dz * r, r, r * 1.8, .91, this.soil.dust, .53, 0, -dx * .8, .37, -dz * .8);
          for (const t of [-.74, .74]) {
            const p = this.emit(TRACK, x + t * r * dz, .211, z - t * r * dx, r * .38, 0, 4.3, this.soil.scar, .23);
            p.spin = -a.yaw; p.turn = 0;
          }
        }
        if (a.build > 0) {
          this.sparks(x + (Math.random() - .5) * r, a.spec.height * (1 - a.build / a.buildTime), z + r * .76, 2, 1.7);
        } else if (a.hp < a.spec.hp * .49 && r > .6) {
          const y = elevation(a) + a.spec.height * .87;
          this.emit(CLOUD, x, y, z, .67 * r, 1.75 * r, 2.4, 0x302e2d, .72, 0, .83, 1.79, .21);
          if (a.hp < a.spec.hp * .3) {
            this.emit(FIRE, x, y, z, r * (1 + Math.random() * .6), .17, .59, 0xff8c1c, .92, .58, .39, 2.14);
            this.emit(HALO, x, y + .1, z, r * 2.8, 0, .22, 0xff6b21, .55, 1);
          }
        }
      }
    }
    for (let i = 0; i < this.count;) {
      const p = this.pool[i];
      p.age += dt;
      if (p.age >= p.life || p.y < 0) {
        this.pool[i] = this.pool[--this.count];
        this.pool[this.count] = p;
        continue;
      }
      i++;
      if (p.age < 0) continue;
      const t = p.age / p.life;
      p.vy -= p.gravity * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      p.spin += p.turn * dt;
      if (!inView(p.x, p.z) || !b.explored(p)) continue;
      const r = p.size + p.growth * t;
      const opacity = p.opacity * (p.shape === CRATER && !p.glow ? 1 - t ** 3 : 1 - t);
      if (p.shape === SPARK) {
        const v = p.vy * Math.cos(pitch) - p.vz * Math.sin(pitch);
        this.sprites.draw(p.shape, p.x, p.y, p.z, r + Math.hypot(p.vx, v) * .042, r, Math.atan2(v, p.vx), p.color, opacity, p.glow);
      } else this.sprites.draw(p.shape, p.x, p.y, p.z, r, p.shape === TRACK ? .58 : r, p.spin, p.color, opacity, p.glow);
    }
    for (const s of b.shots) {
      if (s.age + delay < (s.gun === 'plasma' ? STEP : 0)) continue;
      flight(s, delay);
      if (b.lit(s) && inView(s.x, s.z)) this.projectile(s, dt, delay, pitch, visible(s.source));
    }
    this.sprites.flush();
  }
}
