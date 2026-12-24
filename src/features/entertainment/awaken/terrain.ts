import * as T from 'three';
import { HOME, FORESTS, BRIDGES, RELAYS, RIDGES, X, Z, SITE_SIGHT, SITE_RADIUS, crossingWidth, shore } from './arsenal';
import { Kit, paintCanvas, seed, texture } from './mesh';
import { ready, sightOf, type Battle } from './battle';

// Keep the floor under the camera even at the map edges at minimum zoom.
const EXTENT = X + 24, DEPTH = Z + 20;
const dark = 0x414342, slab = 0x9b8c72, sun = 0xe4ac56;

// Shorelines and the walkable grid share the same curve. Bridge decks sit
// at ground level so every moving unit can use the same projection.
function water() {
  const pos: number[] = [], uv: number[] = [], indices: number[] = [];
  for (let i = 0; i <= DEPTH * 4; i++) {
    const z = i / 2 - DEPTH, r = shore(z);
    pos.push(-r, .031, z, r, .031, z);
    uv.push(0, z, 1, z);
    const j = i * 2;
    if (i) indices.push(j - 2, j, j - 1, j, j + 1, j - 1);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  const mat = new T.ShaderMaterial({
    uniforms: { clock: { value: 0 } },
    vertexShader: `
      varying vec2 river;
      void main(){
        river=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 river;
      uniform float clock;
      void main(){
        vec2 p=vec2(river.x*7.,river.y-clock*.73);
        float m=sin(2.*p.x+sin(2.5*p.y)+clock*.6);
        float ripples=sin(p.y*10.+m*3.)*.5+.5*sin(p.y*4.3-p.x*1.9-clock);
        float edge=abs(river.x-.5)*2.+.023*ripples;
        vec3 deep=mix(vec3(.011,.105,.137),vec3(.026,.29,.305),.47+.36*m+.12*ripples);
        vec3 shade=mix(deep,vec3(.18,.56,.5),smoothstep(.71,1.,edge));
        shade+=vec3(.47,.62,.62)*(smoothstep(.94,.99,edge)+.46*smoothstep(.85,.995,ripples));
        gl_FragColor=vec4(shade,1.);
        #include <colorspace_fragment>
      }`,
  });
  return new T.Mesh(geo, mat);
}

function bridge(m: Kit, z: number) {
  if (crossingWidth(z) > 3) {
    // Broad, level bridgehead with open approaches on both banks.
    const r = SITE_RADIUS;
    m.box(dark,0,.046,z,12,.16,r*2+.64);
    for (let j=-4;j<=4;j++) {
      m.box(j%2 ? 0x756d60 : 0x837a69,0,.119,z+j*2,11.88,.058,1.97);
      for (const s of [-1,1]) {
        m.box(sun,s*5.45,.155,z+j*2,.15,.02,1.17);
        m.box(slab,j*1.26,.29,z+s*(r+.07),1.2,.36,.38);
        m.box(j%2 ? dark : sun,j*1.26,.49,z+s*(r+.07),1.2,.06,.39);
      }
    }
    return;
  }
  m.box(dark, 0, .024, z, 11.5, .12, 7.6);
  for (let i = -5; i <= 5; i++) {
    m.box(i % 2 ? 0x797469 : 0x837e75, i, .094, z, .975, .063, 6.9);
    if (i % 2 === 0) m.box(0xf6d596, i, .14, z, 1.07, .023, .107);
    for (const s of [-1, 1]) {
      m.box(slab, i, .26, z + s * 3.54, .967, .45, .36);
      m.box(i % 2 ? sun : dark, i, .503, z + s * 3.54, .932, .047, .36);
    }
  }
  for (const x of [-4.86, 4.86]) for (const s of [-1, 1]) {
    m.plate(dark, x, .56, z + 3.69 * s, .79, 1.4, 1.01);
    m.box(0xffe495, x, 1.31, z + 3.69 * s, .42, .13, .42);
  }
}

function desert(image: HTMLImageElement | null, m: Kit) {
  const px = Math.min(15, Math.floor(4096 / (EXTENT*2)));
  const ctx = paintCanvas(EXTENT * 2 * px, DEPTH * 2 * px);
  const rand = seed(409);
  ctx.scale(px, px);
  ctx.translate(EXTENT, DEPTH);
  ctx.fillStyle = '#ce9969';
  ctx.fillRect(-EXTENT, -DEPTH, EXTENT * 2, DEPTH * 2);
  if (image) {
    const cols = Math.ceil(EXTENT / 28), rows = Math.ceil(DEPTH / 28);
    for (let i = -cols; i < cols; i++) for (let j = -rows; j < rows; j++) {
      ctx.save();
      ctx.translate(i * 28 + 14, j * 28 + 14);
      ctx.scale(i % 2 ? -1 : 1, j % 2 ? -1 : 1);
      ctx.drawImage(image, -14.01, -14.01, 28.02, 28.02);
      ctx.restore();
    }
  }
  ctx.fillStyle = '#89533335';
  ctx.fillRect(-EXTENT, -DEPTH, EXTENT * 2, DEPTH * 2);
  const stain = (x: number, z: number, w: number, h: number, color: string) => {
    ctx.save();
    ctx.translate(x, z);
    ctx.scale(w, h);
    const fill = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    fill.addColorStop(0, color);
    fill.addColorStop(1, 'rgba(55,25,8,0)');
    ctx.fillStyle = fill;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  };
  for (let i = 0; i < 900; i++) {
    stain((rand() * 2 - 1) * (X + 10), (rand() * 2 - 1) * (Z + 10),
      rand() * 11 + 1, rand() * 5 + 1, i % 2 ? '#faf0b53d' : '#7136133b');
  }
  const road = (x: number, z: number, tx: number, tz: number, size: number) => {
    ctx.save();
    ctx.translate(x, z);
    ctx.rotate(Math.atan2(tz - z, tx - x));
    const len = Math.hypot(tz - z, tx - x);
    const gradient = ctx.createLinearGradient(0, -size, 0, size);
    for (const [p, color] of [[0, '#572d1200'], [.14, '#6a442278'], [.23, '#c69563aa'], [.5, '#f1c38d8a'],
      [.77, '#c69563aa'], [.86, '#6a442278'], [1, '#572d1200']] as const) gradient.addColorStop(p, color);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, -size, len, 2 * size);
    for (const t of [-1.97, -1, 1, 1.97]) {
      ctx.fillStyle = '#57381935';
      ctx.fillRect(0, t * size * .298, len, .23);
      for (let i = 0; i < len; i += .21) {
        ctx.fillStyle = 'rgba(92,53,24,' + rand() * .38 + ')';
        ctx.fillRect(i, t * size * .298 - .04, .1, .32);
      }
    }
    ctx.restore();
  };
  for (const s of [-1, 1]) {
    const junction = s * Math.round(HOME * .65);
    for (const z of BRIDGES) {
      road(s * 5, z, junction, z, 3.5);
      road(junction, z, s * (HOME - 1), 0, 3.5);
    }
    for (let i = 0, z = -Z - 5; z <= Z + 5; i++, z += .72) {
      const w = shore(z);
      if (BRIDGES.some(b => Math.abs(z - b) < crossingWidth(b) + .9)) continue;
      stain(s * (w + .4), z, 2.8, 2.16, '#36271895');
      const r = .25 + rand() * .47;
      m.tube(i % 3 ? 0x9a6040 : 0xac815e, s * (w + .39), .08, z, r, r * 1.45, 6, r * .79, .21, s * .26, rand());
    }
  }
  // Far escarpments frame the playable area, leaving all navigation cells clear.
  function bluff(x: number, z: number, r: number, h: number) {
    const yaw = rand() * 2;
    stain(x + r * .54, z + r * .36, r * 1.95, r * 1.48, '#29130ad9');
    m.tube(0x80472f, x, h * .22, z, r, h * .55, 7, r * .89, 0, 0, yaw);
    m.tube(0xa65e3d, x, h * .64, z, r * .9, h * .39, 7, r * .71, 0, 0, yaw);
    m.tube(0xc98354, x, h * .91, z, r * .75, h * .21, 7, r * .69, 0, 0, yaw);
    for (let i = 0; i < 8; i++) {
      const t = i * .78, size = r * (.13 + rand() * .19);
      m.tube(i % 2 ? 0x935637 : 0xbb825e, x + r * .8 * Math.cos(t), h * .19, z + r * .8 * Math.sin(t),
        size, h * (.42 + rand() * .45), 5, size * .64, .19, .05, rand());
    }
  }
  for (const s of [-1, 1]) {
    for (let x = -X - 5; x <= X + 5; x += 5) if (Math.abs(x) > 6) bluff(x, s * (Z + 5 + rand() * 2), 4 + rand() * 2.5, 2.3 + rand() * 3);
    for (let z = -Z; z <= Z; z += 5) bluff(s * (X + 5), z, 4.6 + rand(), 2.3 + rand() * 2.4);
  }
  for (const r of RIDGES) {
    bluff(r.x, r.z, r.radius, r.radius * .98);
    bluff(r.x - 1.1, r.z - .4, r.radius * .57, r.radius * 1.29);
  }
  // Sparse trees and a low canopy leave sight lines to friendly scouts.
  for (const grove of FORESTS) {
    const {x,z,radius:r} = grove;
    stain(x,z,r*1.6,r*1.6,'#1b3213ff');
    ctx.beginPath();
    ctx.arc(x,z,r,0,Math.PI*2);
    ctx.fillStyle = '#44602b7a';
    ctx.fill();
    ctx.setLineDash([.32,.23]);
    ctx.strokeStyle = '#bdd4779c';
    ctx.lineWidth = .09;
    ctx.stroke();
    for (let j=0;j<24;j++) {
      const t = j*2.4 + rand()*.31, d = r*Math.sqrt(rand())*.92;
      const px=x+Math.cos(t)*d, pz=z+Math.sin(t)*d;
      const tall = j%4===0, h = tall ? 1.32+rand()*.65 : .38+rand()*.43;
      stain(px+.39,pz+.21,1.78,1.03,'#16200aaf');
      if (tall) m.tube(0x604531,px,h*.29,pz,.114,h*.63,5,.08);
      m.tube(j%2 ? 0x455f2a : 0x586a32,px,h*.53,pz,.48+rand()*.24,h*.64,6,.34,0,0,t);
      m.tube(j%3 ? 0x829542 : 0x698139,px+.09,h*.84,pz-.09,.48,h*.4,6,.18,0,0,t);
    }
  }
  for (let i = 0; i < 1170; i++) {
    const x = rand() * X * 2 - X, z = rand() * Z * 2 - Z;
    if (Math.abs(x) < shore(z) + .38 || (Math.abs(x) > HOME - 19 && Math.abs(z) < 16) ||
        BRIDGES.some(b => Math.abs(z - b) < crossingWidth(b) + .85)) continue;
    const bush = i % 4 === 0, r = rand() * .28 + .08;
    stain(x + .17, z + .08, r * 2, r * 1.36, '#261504aa');
    if (bush) {
      for (let j = 0; j < 4; j++) m.tube(j % 2 ? 0x828249 : 0xa69755, x, .21, z, .11, .68, 4, .035, rand() - .5, rand() - .5, rand());
    } else m.tube(i % 2 ? 0x83573f : 0xaa7448, x, .04, z, r, r * .85, 5, r * .67, .18, rand() - .5);
  }
  for (const r of RELAYS) {
    stain(r.x, r.z, 3.3, 3.2, '#301a0bd0');
    m.tube(dark, r.x, .08, r.z, 1.75, .16, 12);
    m.tube(sun, r.x, .17, r.z, 1.53, .08, 12);
    m.tube(0x616463, r.x, .24, r.z, 1.34, .09, 12);
    m.tube(slab, r.x, 1.14, r.z, .44, 2, 6, .19);
    m.tube(sun, r.x, 2.22, r.z, .33, .28, 8);
    m.tube(dark,r.x,2.78,r.z,.068,1.17,7);
    m.box(0xffc656,r.x+.52,3.06,r.z,1.04,.57,.07);
    m.box(dark,r.x+.51,3.06,r.z,.19,.43,.08);
    for (let k=0;k<12;k++) {
      const angle=k*Math.PI/6;
      m.box(k%2 ? sun : dark,Math.sin(angle)*1.65,.21,r.z+Math.cos(angle)*1.65,.51,.09,.18,angle);
    }
    for (const d of [-1, 1]) m.box(0x7c8756, r.x + d * .8, .59, r.z, .65, .58, .83);
  }
  for (const z of BRIDGES) bridge(m, z);
  ctx.strokeStyle = '#392211aa';
  ctx.lineWidth = .24;
  ctx.setLineDash([.76, .35]);
  ctx.strokeRect(-X, -Z, X * 2, Z * 2);
  // Bake a vignette beyond the arena.
  ctx.fillStyle = '#2e2524ac';
  ctx.beginPath();
  ctx.rect(-EXTENT, -DEPTH, EXTENT * 2, DEPTH * 2);
  ctx.rect(-X, -Z, X * 2, Z * 2);
  ctx.fill('evenodd');
  return texture(ctx);
}

export class Canyon {
  readonly river = water();
  private shade = paintCanvas(EXTENT * 6, DEPTH * 6);
  private veil = texture(this.shade);
  private lastVision = -1;

  constructor(scene: T.Scene, material: T.Material, sand: HTMLImageElement | null) {
    const kit = new Kit();
    const ground = desert(sand, kit);
    ground.anisotropy = 4;
    const floor = new T.PlaneGeometry(EXTENT * 2, DEPTH * 2).rotateX(-Math.PI / 2);
    this.veil.generateMipmaps = false;
    this.veil.minFilter = T.LinearFilter;
    const mist = new T.Mesh(floor, new T.MeshBasicMaterial({ map: this.veil, transparent: true, depthWrite: false }));
    mist.position.y = .18;
    mist.renderOrder = 1;
    scene.add(new T.Mesh(floor, new T.MeshBasicMaterial({ map: ground })), this.river, new T.Mesh(kit.geometry(), material), mist);
  }

  update(battle: Battle, time: number) {
    this.river.material.uniforms.clock.value = time;
    if (time - this.lastVision < .15) return;
    this.lastVision = time;
    const c = this.shade;
    c.setTransform(3, 0, 0, 3, EXTENT * 3, DEPTH * 3);
    c.globalCompositeOperation = 'copy';
    c.fillStyle = '#061321d3';
    c.fillRect(-EXTENT, -DEPTH, EXTENT * 2, DEPTH * 2);
    c.globalCompositeOperation = 'destination-out';
    const clear = (x: number, z: number, r: number) => {
      const g = c.createRadialGradient(x, z, r - 1.6, x, z, r + 1.6);
      g.addColorStop(0, '#000');
      g.addColorStop(1, 'transparent');
      c.fillStyle = g;
      c.fillRect(x - r - 2, z - r - 2, r * 2 + 4, r * 2 + 4);
    };
    for (const a of battle.actors) if (!a.side && ready(a)) clear(a.x, a.z, sightOf(a));
    for (const r of battle.relays) if (r.owner === 0) clear(r.x, r.z, SITE_SIGHT);
    this.veil.needsUpdate = true;
  }
}
