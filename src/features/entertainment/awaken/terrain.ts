import * as T from 'three';
import { HOME, FORESTS, BRIDGES, RELAYS, RIDGES, X, Z, SITE_RADIUS, crossingWidth, shore } from './arsenal';
import { hamlet, palm, roadside, truss } from './scenery';
import { Kit, paintCanvas, seed, texture } from './mesh';
import type { Battle } from './battle';
import { FOG_W, FOG_H } from './recon';

// Keep the floor under the camera even at the map edges at minimum zoom.
const EXTENT = X + 24, DEPTH = Z + 20;
const dark = 0x414342, slab = 0x9b8c72, sun = 0xe4ac56;

// Shorelines and the walkable grid share the same curve. Bridge decks sit
// at ground level so every moving unit can use the same projection.
// Sample actual world positions on every surface. A translucent ground
// plane alone would leave the tops of trees and cliffs in plain view.
const fogVertex = 'varying vec2 mapXZ;\n';
const fogFragment = `
  varying vec2 mapXZ;
  uniform sampler2D awareness;
  vec3 veil(vec3 rgb) {
    vec2 at = mapXZ / vec2(${2*X}.0,${2*Z}.0) + 0.5;
    if(any(lessThan(at,vec2(0.))) || any(greaterThanEqual(at,vec2(1.)))) return vec3(0.);
    float state = texture2D(awareness,at).r;
    if(state < .1) return vec3(0.);
    vec3 gray = vec3(dot(rgb,vec3(.28,.58,.14)));
    vec3 remembered = mix(gray,rgb,.43)*vec3(.17,.22,.285);
    if(state < .7) return remembered;
    vec2 texel = vec2(1./${FOG_W}.0,1./${FOG_H}.0);
    float edge = dot(vec4(
      texture2D(awareness,at+vec2(texel.x,0.)).r,texture2D(awareness,at-vec2(texel.x,0.)).r,
      texture2D(awareness,at+vec2(0.,texel.y)).r,texture2D(awareness,at-vec2(0.,texel.y)).r),vec4(.25));
    return mix(remembered,rgb,.26+.74*edge);
  }
`;

function cover(material: T.Material, mask: T.DataTexture) {
  material.onBeforeCompile = shader => {
    shader.uniforms.awareness = { value:mask };
    shader.vertexShader = fogVertex + shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\nmapXZ=(modelMatrix*vec4(transformed,1.)).xz;');
    shader.fragmentShader = fogFragment + shader.fragmentShader.replace('#include <opaque_fragment>',
      'outgoingLight=veil(outgoingLight);\n#include <opaque_fragment>');
  };
  return material;
}

function water(mask: T.DataTexture) {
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
    uniforms: { clock: { value: 0 }, awareness:{value:mask} },
    vertexShader: fogVertex + `
      varying vec2 river;
      void main(){
        river=uv;
        mapXZ=position.xz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: fogFragment + `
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
        vec2 drift=vec2(mapXZ.x+sin(p.y*1.76)*.116,mapXZ.y-clock*.84);
        float ribbons=sin(drift.x*5.+sin(drift.y*2.73+clock)*1.15)+cos(drift.y*4.2-drift.x*.74+clock*.53);
        float glint=smoothstep(1.69,2.,ribbons);
        float shallows=smoothstep(.59,.99,edge+.045*ripples);
        shade=mix(shade,vec3(.33,.48,.32),shallows*.54);
        shade+=vec3(.44,.61,.68)*(glint*(.27+shallows*.64)+.048*ribbons);
        shade+=vec3(.55,.8,.76)*smoothstep(.88,.98,edge+.05*ribbons);
        gl_FragColor=vec4(veil(shade),1.);
        #include <colorspace_fragment>
      }`,
  });
  return new T.Mesh(geo, mat);
}

function bridge(m: Kit, z: number) {
  truss(m,z,crossingWidth(z));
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

// Keep the flag out of the terrain remembered through fog. All three
// posts share one geometry, but each needs its own line-of-sight check.
function flagPost() {
  const m = new Kit();
  m.tube(dark,0,.08,0,1.75,.16,12);
  m.tube(sun,0,.17,0,1.53,.08,12);
  m.tube(0x616463,0,.24,0,1.34,.09,12);
  m.tube(slab,0,1.14,0,.44,2,6,.19);
  m.tube(sun,0,2.22,0,.33,.28,8);
  m.tube(dark,0,2.78,0,.068,1.17,7);
  m.box(0xffc656,.52,3.06,0,1.04,.57,.07);
  m.box(dark,.51,3.06,0,.19,.43,.08);
  for (let k=0;k<12;k++) {
    const angle=k*Math.PI/6;
    m.box(k%2 ? sun : dark,Math.sin(angle)*1.65,.21,Math.cos(angle)*1.65,.51,.09,.18,angle);
  }
  for (const d of [-1,1]) m.box(0x7c8756,d*.8,.59,0,.65,.58,.83);
  return m.geometry();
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
    roadside(ctx,len,size,rand);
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
      if (i%5===0) {
        const x=s*(w+.47);
        for (let j=0;j<6;j++) {
          const a=j*2.4, h=.25+rand()*.62;
          m.rod(j%2?0x707d34:0xb4a34e,x,.09,z,x+Math.sin(a)*.344,h,z+Math.cos(a)*.31,.046,4,.011);
        }
        if (i%20===0) palm(m,s*(w+1.1),z,1.85+rand()*.64,z);
      }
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
    if (r.radius>4.2) hamlet(m,r.x,r.radius*.97,r.z,r.radius);
    else bluff(r.x - 1.1, r.z - .4, r.radius * .57, r.radius * 1.29);
    for (let j=0;j<17;j++) {
      const a=j*2.4, d=r.radius*(.88+rand()*.22), w=.23+rand()*.64;
      m.plate(j%3 ? 0x9b5e3e : 0xbd845b,r.x+Math.sin(a)*d,w*.27,r.z+Math.cos(a)*d,w,w*.8,w*.82,.57,a,.21);
    }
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
      if (tall && j%8===0) { palm(m,px,pz,h,t); continue; }
      if (tall) {
        m.rod(0x604531,px,0,pz,px,h*.89,pz,.116,6,.069);
        for (const s of [-1,1]) m.rod(0x7f583a,px,h*.43,pz,px+s*.431,h*.839,pz-.25,.061);
      }
      m.shell(j%2?0x415828:0x546c32,px,h*.585,pz,1.421,h*.738,1.234,t,0,7);
      for (let k=0;k<3;k++) {
        const a=t+k*2.094;
        m.shell(k===0?0x95a74d:k===1?0x768935:0x647e33,px+.34*Math.cos(a),
          h*(.94-k*.09),pz+.347*Math.sin(a),.886,h*.464,.832,a,.15,6);
      }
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
  private mask = new T.DataTexture(new Uint8Array(FOG_W*FOG_H),FOG_W,FOG_H,T.RedFormat);
  private readonly flags: T.Mesh[];
  readonly river = water(this.mask);
  private version = -1;

  constructor(scene: T.Scene, material: T.Material, sand: HTMLImageElement | null) {
    const kit = new Kit(32);
    const ground = desert(sand, kit);
    ground.anisotropy = 4;
    const floor = new T.PlaneGeometry(EXTENT * 2, DEPTH * 2).rotateX(-Math.PI / 2);
    const post = flagPost();
    this.flags = RELAYS.map(({x,z}) => {
      const flag = new T.Mesh(post,material);
      flag.position.set(x,0,z);
      flag.castShadow = flag.receiveShadow = true;
      flag.visible = false;
      scene.add(flag);
      return flag;
    });
    const finish = cover(material.clone(),this.mask);
    for (const tile of kit.tiles()) {
      const terrain = new T.Mesh(tile,finish);
      terrain.castShadow = terrain.receiveShadow = true;
      scene.add(terrain);
    }
    scene.add(new T.Mesh(floor,cover(new T.MeshBasicMaterial({ map:ground }),this.mask)),this.river);
  }

  update(battle: Battle, time: number) {
    this.river.material.uniforms.clock.value = time;
    if (this.version === battle.recon.version) return;
    this.version = battle.recon.version;
    for (const flag of this.flags) flag.visible = battle.lit(flag.position);
    this.mask.image.data.set(battle.recon.mask);
    this.mask.needsUpdate = true;
  }

  dispose() { this.mask.dispose(); }
}
