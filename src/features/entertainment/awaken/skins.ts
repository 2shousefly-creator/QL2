import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ART, BUILDINGS, GUARD, ROSTER, SPECS, mountsOf, type Faction, type Kind, type Side } from './arsenal';
import { Rig, articulate, type Bone, type Ends, type Spans, type Vec } from './rig';
import { RUIN_KINDS, type Field, type RuinKind } from './fields';

// Every unit and building is modelled in Blender. Sources and the export
// steps are in art/awaken/blender.
const FOLDER = '/games/awaken/models/';
// Garrison units wear amber in place of their army's livery.
const GARRISON = new Set<Kind>(['marine','b41','xcb01','abrams','shilka','mi171']);

// `reach` is how far the body of a building extends from its centre.
export type Skin = { geometry: T.BufferGeometry; coarse: T.BufferGeometry; rig: Rig; ends: Ends; spans: Spans; map: T.Texture; metal: number; reach: number; spent?: boolean };
export type Skins = Map<string, Skin>;
export const skinKey = (kind: Kind, faction: Faction) => faction + '-' + kind;
export const skinPortrait = (kind: Kind, faction: Faction, neutral: boolean) =>
  FOLDER + skinKey(kind,faction) + (neutral && GARRISON.has(kind) ? '-guard' : '') + '.webp' + ART;

// Quantised attributes become plain floats, so every pass can read them
// without tracking a node transform.
function unpack(mesh: T.Mesh) {
  const source = mesh.geometry as T.BufferGeometry, geo = new T.BufferGeometry();
  for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]] as const) {
    const attr = source.getAttribute(name), out = new Float32Array(attr.count * size);
    for (let i = 0; i < attr.count; i++) for (let k = 0; k < size; k++) out[i * size + k] = attr.getComponent(i, k);
    geo.setAttribute(name, new T.BufferAttribute(out, size));
  }
  geo.setIndex(Array.from(source.index!.array));
  geo.applyMatrix4(mesh.matrixWorld);
  return geo;
}

// Each vertex keeps the number of its bone in a second set of texture
// coordinates, and the way to the same spot on the next track link in a third.
const SLOTS = 64, LINK = .6;
function rigged(mesh: T.Mesh, geometry: T.BufferGeometry) {
  const { uv1, uv2 } = mesh.geometry.attributes, count = uv1.count;
  const bone = new Float32Array(count), belt = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    bone[i] = Math.round(uv1.getComponent(i, 0) * SLOTS - .5);
    if (!uv2) continue;
    belt[i * 2] = (uv2.getComponent(i, 0) - .5) * LINK;
    belt[i * 2 + 1] = (.5 - uv2.getComponent(i, 1)) * LINK;
  }
  geometry.setAttribute('bone', new T.BufferAttribute(bone, 1));
  geometry.setAttribute('belt', new T.BufferAttribute(belt, 2));
}

// How low and how high every part of the resting model reaches.
function heights(geometry: T.BufferGeometry, count: number): Spans {
  const at = geometry.getAttribute('position'), bone = geometry.getAttribute('bone');
  const spans = Array.from({ length: count }, () => [Infinity,-Infinity] as [number,number]);
  for (let i = 0; i < at.count; i++) {
    const span = spans[bone.getX(i)], y = at.getY(i);
    if (y < span[0]) span[0] = y;
    if (y > span[1]) span[1] = y;
  }
  return spans;
}

// The foremost and the hindmost point of every part. Rounds leave a barrel
// right there, however the pose has turned it.
function extremes(geometry: T.BufferGeometry, count: number): Ends {
  const at = geometry.getAttribute('position'), bone = geometry.getAttribute('bone');
  const far = new Float64Array(count * 2).fill(-Infinity), sum = new Float64Array(count * 8);
  for (let i = 0; i < at.count; i++) for (const s of [0, 1]) {
    const k = bone.getX(i) * 2 + s;
    far[k] = Math.max(far[k], s ? -at.getZ(i) : at.getZ(i));
  }
  for (let i = 0; i < at.count; i++) for (const s of [0, 1]) {
    const k = bone.getX(i) * 2 + s;
    if ((s ? -at.getZ(i) : at.getZ(i)) < far[k] - .03) continue;
    sum[k * 4] += at.getX(i); sum[k * 4 + 1] += at.getY(i); sum[k * 4 + 2] += at.getZ(i); sum[k * 4 + 3]++;
  }
  const end = (k: number) => [0, 1, 2].map(n => sum[k * 4 + n] / (sum[k * 4 + 3] || 1)) as [number, number, number];
  return Array.from({ length: count }, (_, i) => [end(i * 2), end(i * 2 + 1)] as const);
}

// Buildings are loose groups that all turn about the centre: the body, a
// moving part, one barrel to mirror and an addition for each upgrade. The gun
// or the launcher on the moving part tips about an axle of its own.
const AXLES: Partial<Record<Kind, Record<Faction, Vec>>> = {
  tower: { kc: [0,4.53,1], ld: [0,2.06,.95] }, sam: { kc: [0,2,-.08], ld: [0,2,-.08] },
  bunker: { kc: [0,2.42,1.95], ld: [0,2.33,1.85] },
};
function assembled(groups: Map<string, T.BufferGeometry>, kind: Kind, faction: Faction, lean: (name: string, count: number) => ArrayLike<number>[]) {
  const bones: Bone[] = [{ name: 'root', parent: -1, at: [0, 0, 0] }], parts: T.BufferGeometry[] = [];
  const lists: number[][] = [];
  let from = 0, whole = true;
  const attach = (name: string, geometry: T.BufferGeometry | undefined, parent = 0, x = 0, at: Vec = [0, 0, 0], group = name) => {
    if (!geometry) return;
    const piece = geometry.clone(), count = piece.getAttribute('position').count, light = lean(group,count);
    if (!light.length) whole = false;
    light.forEach((list,k) => { const to = lists[k] ??= []; for (let i = 0; i < list.length; i++) to.push(from+list[i]); });
    from += count;
    if (x) piece.translate(x, 0, 0);
    piece.setAttribute('bone', new T.BufferAttribute(new Float32Array(count).fill(bones.length), 1));
    piece.setAttribute('belt', new T.BufferAttribute(new Float32Array(count * 2), 2));
    bones.push({ name, parent, at });
    parts.push(piece);
  };
  attach('body', groups.get('body'));
  attach('part', groups.get('part'));
  const axle = AXLES[kind]?.[faction] ?? [0, 0, 0];
  attach('gun', groups.get('gun'), 2, 0, axle);
  // The barrels of a gatling gun turn about their common axis.
  attach('spin', groups.get('spin'), 3, 0, axle);
  if (groups.has('tubes')) {
    // Twin barrels share one axle and recoil on their own.
    bones.push({ name: 'gun', parent: 2, at: axle });
    for (const [i, x] of mountsOf('bunker',faction)![0].side.entries()) attach('tube' + i, groups.get('tubes'), 3, x, [x, axle[1], axle[2]], 'tubes');
  }
  for (let tier = 2; tier <= 5; tier++) attach('tier' + tier, groups.get('tier' + tier));
  if (!parts.length) throw new Error('Incomplete model ' + kind);
  return { geometry: mergeGeometries(parts), rig: new Rig(bones), lists:whole ? lists : [] };
}

// Lighter lists of triangles over the same vertices, for every model in one
// file. See art/awaken/blender/lean.mjs. A model that has been changed without
// them, or a file that does not arrive, falls back to the full one.
type Lean = Record<string, Record<string, readonly [vertices: number, ...lists: (readonly [count: number, at: number, length: number])[]]>>;
let lean: Promise<(model: string, part: string, count: number) => Uint32Array[]> | null = null;
const leaner = () => lean ??= (async () => {
  const [reply] = await Promise.all([fetch(FOLDER+'lean.bin'+ART),MeshoptDecoder.ready]);
  if (!reply.ok) throw new Error('No lists');
  const data = await reply.arrayBuffer(), size = new DataView(data).getUint32(0,true), body = 4+size;
  const parts: Lean = JSON.parse(new TextDecoder().decode(new Uint8Array(data,4,size)));
  return (model: string, part: string, count: number) => {
    const found = parts[model]?.[part];
    if (!found || found[0] !== count) return [];
    const [, ...lists] = found;
    return lists.map(([length,at,bytes]) => {
      const out = new Uint32Array(length);
      MeshoptDecoder.decodeIndexBuffer(new Uint8Array(out.buffer),length,4,new Uint8Array(data,body+at,bytes));
      return out;
    });
  };
})().catch(() => { lean = null; return () => []; });

// What battles draw: all lists of a model behind each other in one buffer, the
// full one first. See `detailed` in rig.ts.
function field(geometry: T.BufferGeometry, full: T.BufferAttribute, lists: ArrayLike<number>[]) {
  const out = new T.BufferGeometry(), {count} = geometry.getAttribute('position');
  for (const [name, attr] of Object.entries(geometry.attributes)) out.setAttribute(name, attr);
  out.boundingSphere = geometry.boundingSphere;
  if (!lists.length) { out.setIndex(full); return out; }
  const all = [full.array,...lists], index = new (count > 65535 ? Uint32Array : Uint16Array)(all.reduce((n,l) => n+l.length,0));
  let at = 0;
  out.userData.lists = all.map(list => {
    index.set(list,at);
    at += list.length;
    return [at-list.length,list.length];
  });
  out.setIndex(new T.BufferAttribute(index,1));
  out.setDrawRange(0,full.count);
  return out;
}

// Everything has been worked out from the floats by now. The graphics card gets
// normals, places on the texture and track links in the few bits they came with.
function pack(geometry: T.BufferGeometry) {
  const {normal,uv,belt} = geometry.attributes, {count} = normal, up = new Int8Array(count*4), at = new Uint16Array(count*2), way = new Int16Array(count*2);
  let inside = true;
  for (let i = 0; i < count; i++) {
    const x = normal.getX(i), y = normal.getY(i), z = normal.getZ(i), most = Math.max(Math.abs(x),Math.abs(y),Math.abs(z)) || 1;
    // As long as they can be, for the finest steps. The shaders give all of
    // them the same length.
    up[i*4] = Math.round(x/most*127); up[i*4+1] = Math.round(y/most*127); up[i*4+2] = Math.round(z/most*127);
    for (const [k,v] of [[0,uv.getX(i)],[1,uv.getY(i)]] as const) { inside &&= v >= 0 && v <= 1; at[i*2+k] = Math.round(v*65535); }
    way[i*2] = Math.round(belt.getX(i)*32767); way[i*2+1] = Math.round(belt.getY(i)*32767);
  }
  geometry.setAttribute('normal',new T.BufferAttribute(up,4,true));
  if (inside) geometry.setAttribute('uv',new T.BufferAttribute(at,2,true));
  geometry.setAttribute('belt',new T.BufferAttribute(way,2,true));
}

// Phones draw every army from half-size sheets. The full set would take
// more video memory than some of them have.
const compact = () => window.matchMedia('(pointer: coarse)').matches;
async function reduce(map: T.Texture) {
  const image = map.image as ImageBitmap, side = 512;
  if (!compact() || image.width <= side) return;
  try {
    map.image = await createImageBitmap(image, { resizeWidth: side, resizeHeight: side,
      resizeQuality: 'high', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    image.close?.();
    map.needsUpdate = true;
  } catch { /* The full image still works. */ }
}

async function fetchSkin(loader: GLTFLoader, kind: Kind, faction: Faction): Promise<Skin> {
  const [{ scene }, light] = await Promise.all([loader.loadAsync(FOLDER + skinKey(kind,faction) + '.glb' + ART),leaner()]);
  scene.updateMatrixWorld(true);
  const groups = new Map<string, T.BufferGeometry>();
  // A lighter index over the same vertices, for battles on phones.
  let low: T.BufferAttribute | null = null;
  let map: T.Texture | null = null, built: { geometry: T.BufferGeometry; rig: Rig; lists: ArrayLike<number>[] } | null = null;
  scene.traverse(node => {
    if (!(node instanceof T.Mesh)) return;
    if (node.name === 'low') { low = node.geometry.index; return; }
    const geometry = unpack(node);
    if (node.userData.rig) {
      rigged(node, geometry);
      built = { geometry, rig: new Rig(JSON.parse(node.userData.rig)), lists: light(skinKey(kind,faction),node.name,geometry.getAttribute('position').count) };
    } else groups.set(node.name, geometry);
    map = (node.material as T.MeshStandardMaterial).map;
    node.geometry.dispose();
  });
  const { geometry, rig, lists } = built ?? assembled(groups,kind,faction,(name,count) => light(skinKey(kind,faction),name,count));
  if (!map) throw new Error('Incomplete model ' + kind);
  pack(geometry);
  geometry.computeBoundingSphere();
  const coarse = field(geometry,low && compact() ? low : geometry.index!,lists);
  await reduce(map);
  (map as T.Texture).anisotropy = 4;
  const body = groups.get('body') ?? (SPECS[kind].size ? geometry : undefined);
  body?.computeBoundingBox();
  const { min, max } = body?.boundingBox ?? new T.Box3(new T.Vector3(-1,0,-1), new T.Vector3(1,1,1));
  return { geometry, coarse, rig, ends: extremes(geometry,rig.bones.length), spans: heights(geometry,rig.bones.length), map, metal: SPECS[kind].size || SPECS[kind].group === 0 ? .05 : .13,
    reach: Math.max(-min.x,max.x,-min.z,max.z) };
}

const wanted = (['kc', 'ld'] as const).flatMap(faction =>
  [...ROSTER[faction], ...BUILDINGS].map(kind => ({ kind: kind as Kind, faction })));
const ready: Skins = new Map();
const listeners = new Set<(done: number) => void>();
let pending: Promise<void> | null = null;

// The lobby starts the download and a match waits for the rest of it.
export function preloadSkins(): Promise<void> {
  if (pending) return pending;
  const run = async () => {
    const queue = wanted.filter(w => !ready.has(skinKey(w.kind,w.faction)));
    const worker = async () => {
      for (let next = queue.shift(); next; next = queue.shift()) {
        const { kind, faction } = next;
        for (let attempt = 0; ; attempt++) {
          try { await loadSkin(kind,faction); break; }
          catch (reason) {
            if (attempt === 2) throw reason;
            await new Promise(done => setTimeout(done, 400 + attempt * 900));
          }
        }
        for (const tell of listeners) tell(ready.size / wanted.length);
      }
    };
    await Promise.all(Array.from({ length: 6 }, worker));
  };
  return pending = run().catch(reason => { pending = null; throw reason; });
}

// Each model loads once, whether a match or the turntable asks first.
const single = new Map<string, Promise<Skin>>();
let loader: GLTFLoader | null = null;
export function loadSkin(kind: Kind, faction: Faction): Promise<Skin> {
  const key = skinKey(kind,faction), done = ready.get(key);
  if (done) return Promise.resolve(done);
  let load = single.get(key);
  if (!load) {
    load = fetchSkin(loader ??= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),kind,faction).then(skin => {
      ready.set(key,skin);
      return skin;
    });
    single.set(key,load);
    load.catch(() => single.delete(key));
  }
  return load;
}

// Once a battle has handed a model to the graphics card, its picture and its
// corners only take up memory, all of them together more than a hundred
// megabytes. After the battle such a model has to be fetched anew, which comes
// from the store of the browser.
const NONE = new Float32Array(0);
function empty(this: T.BufferAttribute) { this.array = NONE; }
export function handOver(skin: Skin) {
  if (skin.spent) return;
  skin.spent = true;
  skin.map.onUpdate = () => { (skin.map.image as Partial<ImageBitmap>).close?.(); };
  for (const attr of Object.values(skin.geometry.attributes)) (attr as T.BufferAttribute).onUpload(empty);
}
export function renewSkins() {
  for (const [key,skin] of ready) if (skin.spent) { ready.delete(key); single.delete(key); }
  pending = null;
}

export async function loadSkins(progress: (done: number) => void): Promise<Skins> {
  listeners.add(progress);
  progress(ready.size / wanted.length);
  try { await preloadSkins(); }
  catch { throw new Error('Không tải được mô hình. Hãy kiểm tra mạng rồi thử lại.'); }
  finally { listeners.delete(progress); }
  return ready;
}

// Ruins stand still and look the same to everybody, so they are plain meshes.
// Only the kinds on the next map are fetched, once each.
export type Ruins = Map<RuinKind, { geometry: T.BufferGeometry; map: T.Texture }>;
const wrecked = new Map<string, Promise<{ geometry: T.BufferGeometry; map: T.Texture }>>();
// The countryside has houses, sheds and walls of its own.
const RURAL: ReadonlySet<RuinKind> = new Set<RuinKind>(['house','shed','wall']);
async function fetchRuin(kind: RuinKind, rural: boolean) {
  loader ??= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  for (let attempt = 0; ; attempt++) {
    try {
      const [{ scene }, light] = await Promise.all([loader.loadAsync((rural ? '/games/awaken/que/' : FOLDER) + 'ruin-' + kind + '.glb' + ART),leaner()]);
      scene.updateMatrixWorld(true);
      let geometry: T.BufferGeometry | null = null, map: T.Texture | null = null;
      scene.traverse(node => {
        if (!(node instanceof T.Mesh) || node.name === 'low') return;
        const whole = unpack(node);
        geometry = field(whole,whole.index!,light((rural ? 'que-' : 'ruin-') + kind,node.name,whole.getAttribute('position').count));
        map = (node.material as T.MeshStandardMaterial).map;
        node.geometry.dispose();
      });
      if (!geometry || !map) throw new Error('Incomplete model ' + kind);
      await reduce(map);
      (map as T.Texture).anisotropy = 4;
      return { geometry: geometry as T.BufferGeometry, map: map as T.Texture };
    } catch (reason) {
      if (attempt === 2) throw reason;
      await new Promise(done => setTimeout(done, 400 + attempt * 900));
    }
  }
}
export async function loadRuins(field: Field): Promise<Ruins> {
  const kinds = RUIN_KINDS.filter(kind => field.ruins.some(r => r.kind === kind));
  try {
    return new Map(await Promise.all(kinds.map(async kind => {
      const rural = field.biome === 'que' && RURAL.has(kind), name = (rural ? 'que-' : '')+kind;
      let load = wrecked.get(name);
      if (!load) {
        wrecked.set(name, load = fetchRuin(kind,rural));
        load.catch(() => wrecked.delete(name));
      }
      return [kind, await load] as const;
    })));
  } catch { throw new Error('Không tải được cảnh vật. Hãy kiểm tra mạng rồi thử lại.'); }
}

// The texture stores roughness in alpha, saving a second lookup and image.
export function skinMaterial(skin: Skin, side: Side, bones: { value: T.Texture }) {
  const mat = new T.MeshStandardMaterial({ map: skin.map, metalness: skin.metal });
  const neutral = side === GUARD;
  mat.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=diffuseColor.a;');
    if (neutral) shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      float red=clamp((diffuseColor.r-2.6*max(diffuseColor.g,diffuseColor.b))*7.,0.,1.);
      float blue=clamp((diffuseColor.b-1.9*max(diffuseColor.r,diffuseColor.g))*7.,0.,1.);
      diffuseColor.rgb=mix(diffuseColor.rgb,max(diffuseColor.r,diffuseColor.b)*vec3(1.25,.62,.07),max(red,blue));`);
  };
  mat.customProgramCacheKey = () => 'awaken-skin' + neutral;
  return articulate(mat,bones,true) as T.MeshStandardMaterial;
}

// Translucent copy for the construction preview. `paint` carries the shared
// valid or blocked tint.
export function skinGhost(skin: Skin, paint: T.MeshLambertMaterial, bones: { value: T.Texture }) {
  const mat = new T.MeshLambertMaterial({ map: skin.map, transparent: true, opacity: paint.opacity, depthWrite: false });
  mat.color = paint.color;
  mat.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>',
      '#include <map_fragment>\ndiffuseColor.a=opacity;');
  };
  return articulate(mat,bones) as T.MeshLambertMaterial;
}
