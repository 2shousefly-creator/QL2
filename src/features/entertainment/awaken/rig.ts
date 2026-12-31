import * as T from 'three';
import { GLIMPSE, rims } from './glimpse';

// Every model is one mesh whose vertices each belong to one rigid bone. The
// poses of all troops on screen live in a float texture, so a whole army of
// one kind with turning wheels, tracks and limbs still costs one draw call.
// `r` is the radius of a wheel or the pitch of a track link, `k` how far a
// wheel steers.
export type Bone = { name: string; parent: number; at: readonly [number, number, number]; r?: number; k?: number; d?: Vec };

// The front and rear end of each part in the resting model.
export type Ends = readonly (readonly [front: Vec, back: Vec])[];
export type Spans = readonly (readonly [low: number, high: number])[];

const WIDTH = 2048, ROWS = 24, TEXELS = 4;
const CAPACITY = WIDTH * ROWS / TEXELS;

export class Rig {
  private names = new Map<string, number>();
  constructor(readonly bones: readonly Bone[]) { bones.forEach((b, i) => this.names.set(b.name, i)); }
  find(name: string) { return this.names.get(name) ?? -1; }
  // Bones named with a common stem and a number, such as w0, w1, w2.
  series(stem: string) {
    const list: number[] = [];
    for (let i = 0; ; i++) {
      const at = this.find(stem + i);
      if (at < 0) return list;
      list.push(at);
    }
  }
}

export class BoneStore {
  private data = new Float32Array(WIDTH * ROWS * 4);
  readonly map = { value: new T.DataTexture(this.data, WIDTH, ROWS, T.RGBAFormat, T.FloatType) as T.Texture };
  private used = 0;
  begin() { this.used = 0; }
  // Room for the pose of one model. Returns the index of its first bone.
  reserve(count: number) {
    if (this.used + count > CAPACITY) return -1;
    const at = this.used;
    this.used += count;
    return at;
  }
  get buffer() { return this.data; }
  upload() {
    const map = this.map.value;
    map.clearUpdateRanges();
    const row = WIDTH * 4;
    for (let i = 0; i * row < this.used * TEXELS * 4; i++) map.addUpdateRange(i * row, row);
    map.needsUpdate = true;
  }
  dispose() { this.map.value.dispose(); }
}

export type Vec = [number, number, number];
type Limb = { upper: number; lower: number; end: number; a: number; b: number; rest: Float64Array; restLow: Float64Array };

// Three orthogonal axes as the columns of a matrix: along the limb, across
// the joint and the one square to both.
function frame(out: Float64Array, dx: number, dy: number, dz: number, px: number, py: number, pz: number) {
  let bx = dy * pz - dz * py, by = dz * px - dx * pz, bz = dx * py - dy * px;
  const n = Math.hypot(bx, by, bz) || 1;
  bx /= n; by /= n; bz /= n;
  out[0] = dx; out[3] = dy; out[6] = dz;
  out[1] = bx; out[4] = by; out[7] = bz;
  out[2] = dy * bz - dz * by; out[5] = dz * bx - dx * bz; out[8] = dx * by - dy * bx;
  return out;
}

// Works out where each bone of one model ends up. Set the bones that move in
// any order, then write the pose. The rest follow their parents.
export class Armature {
  private world: Float64Array;
  private done: Uint8Array;
  // Shift of a track along its belt, and how hot or bright a part glows.
  private phase: Float64Array;
  private heat: Float64Array;
  // How high a part has been built so far and in what way, see `rising`.
  private front: Float64Array;
  private turn = new Float64Array(9);
  private target = new Float64Array(9);

  constructor(readonly rig: Rig) {
    const n = rig.bones.length;
    this.world = new Float64Array(n * 12);
    this.done = new Uint8Array(n);
    this.phase = new Float64Array(n);
    this.heat = new Float64Array(n);
    this.front = new Float64Array(n * 2);
  }

  begin() { this.done.fill(0); this.phase.fill(0); this.heat.fill(0); this.front.fill(0); }

  private euler(rx: number, ry: number, rz: number) {
    const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz), t = this.turn;
    t[0] = cy * cz + sy * sx * sz; t[1] = sy * sx * cz - cy * sz; t[2] = sy * cx;
    t[3] = cx * sz; t[4] = cx * cz; t[5] = -sx;
    t[6] = cy * sx * sz - sy * cz; t[7] = sy * sz + cy * sx * cz; t[8] = cy * cx;
    return t;
  }

  private parent(i: number) {
    const p = this.rig.bones[i].parent;
    if (p >= 0 && !this.done[p]) this.set(p);
    return p;
  }

  // Move, turn (yaw, then pitch, then roll) and scale a bone about its pivot.
  set(i: number, dx = 0, dy = 0, dz = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
    if (i < 0) return;
    const p = this.parent(i), { bones } = this.rig, at = bones[i].at, w = this.world, o = i * 12;
    const t = this.euler(rx, ry, rz);
    if (p < 0) {
      for (let r = 0; r < 3; r++) { w[o + r * 4] = t[r * 3] * sx; w[o + r * 4 + 1] = t[r * 3 + 1] * sy; w[o + r * 4 + 2] = t[r * 3 + 2] * sz; }
      w[o + 3] = at[0] + dx; w[o + 7] = at[1] + dy; w[o + 11] = at[2] + dz;
    } else {
      const from = bones[p].at, q = p * 12;
      const x = at[0] - from[0] + dx, y = at[1] - from[1] + dy, z = at[2] - from[2] + dz;
      for (let r = 0; r < 12; r += 4) {
        const a = w[q + r], b = w[q + r + 1], c = w[q + r + 2];
        w[o + r] = (a * t[0] + b * t[3] + c * t[6]) * sx;
        w[o + r + 1] = (a * t[1] + b * t[4] + c * t[7]) * sy;
        w[o + r + 2] = (a * t[2] + b * t[5] + c * t[8]) * sz;
        w[o + r + 3] = a * x + b * y + c * z + w[q + r + 3];
      }
    }
    this.done[i] = 1;
  }

  // Place a bone in model space, whatever its parent does.
  put(i: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) {
    if (i < 0) return;
    const t = this.euler(rx, ry, rz), w = this.world, o = i * 12;
    for (let r = 0; r < 3; r++) { w[o + r * 4] = t[r * 3]; w[o + r * 4 + 1] = t[r * 3 + 1]; w[o + r * 4 + 2] = t[r * 3 + 2]; }
    w[o + 3] = x; w[o + 7] = y; w[o + 11] = z;
    this.done[i] = 1;
  }

  hide(i: number) { this.set(i, 0, 0, 0, 0, 0, 0, 0); }
  belt(i: number, phase: number) { if (i >= 0) this.phase[i] = phase; }
  glow(i: number, heat: number) { if (i >= 0) this.heat[i] = heat; }
  raise(i: number, height: number, way: number) { if (i >= 0) { this.front[i * 2] = height; this.front[i * 2 + 1] = way; } }

  // Where the pivot of a bone lies, or a point given from that pivot.
  spot(i: number, out: Vec, x = 0, y = 0, z = 0) {
    if (!this.done[i]) this.set(i);
    const w = this.world, o = i * 12;
    for (let r = 0; r < 3; r++) out[r] = w[o + r * 4] * x + w[o + r * 4 + 1] * y + w[o + r * 4 + 2] * z + w[o + r * 4 + 3];
    return out;
  }

  limb(upper: string, lower: string, end: string, bend: 1 | -1): Limb | null {
    const { rig } = this, u = rig.find(upper), l = rig.find(lower), e = rig.find(end);
    if (u < 0 || l < 0 || e < 0) return null;
    const p = rig.bones[u].at, q = rig.bones[l].at, r = rig.bones[e].at;
    const a = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), b = Math.hypot(r[0] - q[0], r[1] - q[1], r[2] - q[2]);
    return { upper: u, lower: l, end: e, a, b,
      rest: frame(new Float64Array(9), (q[0] - p[0]) / a, (q[1] - p[1]) / a, (q[2] - p[2]) / a, 0, 0, bend),
      restLow: frame(new Float64Array(9), (r[0] - q[0]) / b, (r[1] - q[1]) / b, (r[2] - q[2]) / b, 0, 0, bend) };
  }

  private aim(i: number, x: number, y: number, z: number, rest: Float64Array) {
    const w = this.world, o = i * 12, t = this.target;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++)
      w[o + r * 4 + c] = t[r * 3] * rest[c * 3] + t[r * 3 + 1] * rest[c * 3 + 1] + t[r * 3 + 2] * rest[c * 3 + 2];
    w[o + 3] = x; w[o + 7] = y; w[o + 11] = z;
    this.done[i] = 1;
  }

  private joint: Vec = [0, 0, 0];
  // Bend a two-part limb so its end reaches a point, with the elbow or knee
  // towards the pole. Returns where the end really came to.
  reach(limb: Limb, x: number, y: number, z: number, px: number, py: number, pz: number, out: Vec) {
    const { bones } = this.rig, p = this.parent(limb.upper), from = p < 0 ? [0, 0, 0] : bones[p].at, at = bones[limb.upper].at;
    const s = p < 0 ? (this.joint[0] = at[0], this.joint[1] = at[1], this.joint[2] = at[2], this.joint) :
      this.spot(p, this.joint, at[0] - from[0], at[1] - from[1], at[2] - from[2]);
    let dx = x - s[0], dy = y - s[1], dz = z - s[2];
    const gap = Math.hypot(dx, dy, dz) || 1e-4;
    const d = Math.min(Math.max(gap, Math.abs(limb.a - limb.b) + .01), limb.a + limb.b - .002);
    dx /= gap; dy /= gap; dz /= gap;
    const along = px * dx + py * dy + pz * dz;
    let nx = px - dx * along, ny = py - dy * along, nz = pz - dz * along;
    const n = Math.hypot(nx, ny, nz) || 1;
    nx /= n; ny /= n; nz /= n;
    const c = Math.min(1, Math.max(-1, (limb.a * limb.a + d * d - limb.b * limb.b) / (2 * limb.a * d))), q = Math.sqrt(1 - c * c);
    const ux = dx * c + nx * q, uy = dy * c + ny * q, uz = dz * c + nz * q;
    const ex = s[0] + ux * limb.a, ey = s[1] + uy * limb.a, ez = s[2] + uz * limb.a;
    out[0] = s[0] + dx * d; out[1] = s[1] + dy * d; out[2] = s[2] + dz * d;
    frame(this.target, ux, uy, uz, nx, ny, nz);
    this.aim(limb.upper, s[0], s[1], s[2], limb.rest);
    frame(this.target, (out[0] - ex) / limb.b, (out[1] - ey) / limb.b, (out[2] - ez) / limb.b, nx, ny, nz);
    this.aim(limb.lower, ex, ey, ez, limb.restLow);
    return out;
  }

  write(buffer: Float32Array, base: number) {
    const { bones } = this.rig, w = this.world;
    for (let i = 0; i < bones.length; i++) {
      if (!this.done[i]) this.set(i);
      const at = bones[i].at, o = i * 12;
      let q = (base + i) * TEXELS * 4;
      for (let r = 0; r < 12; r += 4) {
        const a = w[o + r], b = w[o + r + 1], c = w[o + r + 2];
        buffer[q++] = a; buffer[q++] = b; buffer[q++] = c;
        buffer[q++] = w[o + r + 3] - a * at[0] - b * at[1] - c * at[2];
      }
      buffer[q] = this.phase[i];
      buffer[q + 1] = this.heat[i];
      buffer[q + 2] = this.front[i * 2];
      buffer[q + 3] = this.front[i * 2 + 1];
    }
  }
}

export const POSE_HEAD = `
  attribute float bone, rig;
  attribute vec2 belt;
  uniform highp sampler2D bones;
  mat4 pose;
  vec4 state;
  vec4 texel(int i){ return texelFetch(bones,ivec2(i%${WIDTH},i/${WIDTH}),0); }
  void assume(){
    int at=int(rig+bone+.5)*${TEXELS};
    vec4 a=texel(at), b=texel(at+1), c=texel(at+2);
    pose=mat4(a.x,b.x,c.x,0., a.y,b.y,c.y,0., a.z,b.z,c.z,0., a.w,b.w,c.w,1.);
    state=texel(at+3);
  }
`;
export const POSED = 'pose*vec4(position+vec3(0.,belt*state.x),1.)';

// Teach one of the standard materials to read the pose of its bone.
export function articulate(material: T.Material, bones: { value: T.Texture }, glows = false) {
  const before = material.onBeforeCompile, key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    shader.uniforms.bones = bones;
    shader.vertexShader = POSE_HEAD + (glows ? 'varying float heat;\n' : '') + shader.vertexShader
      .replace('void main() {', 'void main() {\n assume();' + (glows ? ' heat=state.y;' : ''))
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=mat3(pose)*normal;')
      .replace('#include <begin_vertex>', `vec3 transformed=(${POSED}).xyz;`);
    if (glows) shader.fragmentShader = 'varying float heat;\n' + shader.fragmentShader
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=heat*vec3(1.,.3,.07);');
  };
  material.customProgramCacheKey = () => key + '-rig' + glows;
  return material;
}

// A building goes up course by course. Over the height it has reached only the
// frame of what is to come stands, and the edge between them glows where the
// work goes on. A part that already stood shows nothing but that edge.
export const RISING = 1, STANDING = 2;
export function rising<M extends T.Material>(material: M, tint?: T.Color) {
  const before = material.onBeforeCompile, key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    shader.vertexShader = 'varying vec3 spot, facet;\nvarying vec2 works;\n' + shader.vertexShader
      .replace('#include <project_vertex>', 'spot=transformed; facet=mat3(pose)*normal; works=state.zw;\n#include <project_vertex>');
    const head = 'varying vec3 spot, facet;\nvarying vec2 works;\n';
    if (!tint) {
      shader.fragmentShader = head + shader.fragmentShader.replace('void main() {', 'void main() {\n if(works.y>.5&&works.y<1.5&&spot.y>works.x) discard;');
      return;
    }
    shader.uniforms.tint = { value: tint };
    shader.fragmentShader = head + 'uniform vec3 tint;\n' + shader.fragmentShader
      .replace('void main() {', `void main() {
        float over=-1.;
        bool frame=false;
        if(works.y>.5){
          vec2 brick=floor(spot.xz*2.7+.5);
          over=spot.y+.3*fract(sin(dot(brick,vec2(12.9898,78.233)))*43758.5453)-works.x;
          if(works.y<1.5&&over>0.){
            vec3 rim=step(vec3(.44),abs(fract(spot*1.12+.21)-.5))*step(abs(facet),vec3(.74));
            if(max(rim.x,max(rim.y,rim.z))<.5) discard;
            frame=true;
          }
        }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if(frame){ diffuseColor.rgb=mix(vec3(.2,.17,.15),tint,.35); totalEmissiveRadiance+=tint*(.1+.5*exp(-over*3.)); }
        else if(works.y>.5) totalEmissiveRadiance+=tint*(works.y>1.5?.4*exp(-abs(over)*10.):.95*exp(over*7.)+.13*exp(over*1.5));`);
  };
  material.customProgramCacheKey = () => key + '-rising';
  return material;
}

// For whoever is about to drop out of sight: it goes grain by grain instead of
// all at once. How far that has got travels in the fraction of the address, see
// `veiled`. Only copies of a model that are on their way use such a material,
// as leaving out dots costs time on a phone.
const FRACTION = .4;
export const veiled = (base: number, gone: number) => base-FRACTION*gone;
// Instead of how far it has gone: only what lies in a rim of light shows, see
// `glimpse`.
export const CUT = 2;
export function dissolving<M extends T.Material>(material: M) {
  const before = material.onBeforeCompile, key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    Object.assign(shader.uniforms,rims);
    shader.vertexShader = 'varying vec3 gone;\n' + shader.vertexShader
      .replace('void main() {', `void main() {\n gone.z=(ceil(rig-.001)-rig)*${(1/FRACTION).toFixed(1)};`)
      .replace('#include <project_vertex>', '#include <project_vertex>\n gone.xy=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xz;');
    shader.fragmentShader = 'varying vec3 gone;\n' + GLIMPSE + shader.fragmentShader.replace('void main() {',
      'void main() {\n if(fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))<(gone.z>1.5 ? 2.2-4.*glimpsed(gone.xy) : gone.z)) discard;');
  };
  material.customProgramCacheKey = () => key + '-dissolving';
  return material;
}

// The lighter lists of triangles in public/games/awaken/models/lean.bin, by
// their error in units of the map. The last one is for shadows. What is drawn
// never differs by as much as a dot from the full model.
const LEAN = [.02,.035], SHADE = LEAN.length+1;
const detail = { look:0, shade:0 };
// `dot` and `grain` are the sizes of a dot of the screen and of the shadow map.
export function setDetail(dot: number, grain: number) {
  detail.look = LEAN.filter(error => error < dot*.75).length;
  detail.shade = grain > .024 ? SHADE : 1;
}
export function detailed(mesh: T.Mesh, lists: readonly (readonly [number, number])[] | undefined) {
  if (!lists) return;
  // Copies of a model share one range, see `troupe`, so outlines and ghosts
  // always match the picture.
  const range = mesh.geometry.drawRange, use = (i: number) => { [range.start,range.count] = lists[i]; };
  mesh.onBeforeShadow = () => use(detail.shade);
  mesh.onAfterShadow = mesh.onBeforeRender = () => use(detail.look);
}

// Instances of one model. Shares the geometry of the model and adds the
// address of each pose.
export function troupe(source: T.BufferGeometry, material: T.Material, max: number) {
  const geometry = new T.InstancedBufferGeometry();
  for (const [name, attr] of Object.entries(source.attributes)) geometry.setAttribute(name, attr);
  geometry.setIndex(source.index);
  geometry.drawRange = source.drawRange;
  const address = new T.InstancedBufferAttribute(new Float32Array(max), 1).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('rig', address);
  const mesh = new T.InstancedMesh(geometry, material, max);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.setColorAt(0, new T.Color(1, 1, 1));
  mesh.instanceColor!.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.count = 0;
  geometry.userData = source.userData;
  // Its corners may have left the memory, see `handOver` in skins.ts.
  geometry.boundingSphere = source.boundingSphere;
  detailed(mesh,source.userData.lists);
  return { mesh, address };
}
export type Troupe = ReturnType<typeof troupe>;
