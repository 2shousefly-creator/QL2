import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BUILDINGS, GUARD, ROSTER, SPECS, mounts, type Faction, type Kind, type Side } from './arsenal';

// Every unit and building is modelled in Blender. Sources and the export
// steps are in art/awaken/blender.
const FOLDER = '/games/awaken/models/';
// Garrison units wear amber in place of their army's livery.
const GARRISON = new Set<Kind>(['ares','scorpion','armadillo','zeus','porcupine','dragonfly']);

export type Skin = { groups: Map<string, T.BufferGeometry>; map: T.Texture; metal: number };
export type Skins = Map<string, Skin>;
export const skinKey = (kind: Kind, faction: Faction) => faction + '-' + kind;
export const skinPortrait = (kind: Kind, faction: Faction, neutral: boolean) =>
  FOLDER + skinKey(kind,faction) + (neutral && GARRISON.has(kind) ? '-guard' : '') + '.webp';

// Quantised attributes become plain floats, so parts can be merged, scaled
// and drawn by the silhouette pass without tracking a node transform.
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
  const { scene } = await loader.loadAsync(FOLDER + skinKey(kind,faction) + '.glb');
  scene.updateMatrixWorld(true);
  const groups = new Map<string, T.BufferGeometry>();
  let map: T.Texture | null = null;
  scene.traverse(node => {
    if (!(node instanceof T.Mesh)) return;
    groups.set(node.name, unpack(node));
    map = (node.material as T.MeshStandardMaterial).map;
    node.geometry.dispose();
  });
  if (!map || !groups.has('body')) throw new Error('Incomplete model ' + kind);
  await reduce(map);
  (map as T.Texture).anisotropy = 4;
  return { groups, map, metal: SPECS[kind].size || SPECS[kind].group === 0 ? .05 : .13 };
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
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const queue = wanted.filter(w => !ready.has(skinKey(w.kind,w.faction)));
    const worker = async () => {
      for (let next = queue.shift(); next; next = queue.shift()) {
        const { kind, faction } = next;
        for (let attempt = 0; ; attempt++) {
          try { ready.set(skinKey(kind,faction), await fetchSkin(loader,kind,faction)); break; }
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

export async function loadSkins(progress: (done: number) => void): Promise<Skins> {
  listeners.add(progress);
  progress(ready.size / wanted.length);
  try { await preloadSkins(); }
  catch { throw new Error('Không tải được mô hình. Hãy kiểm tra mạng rồi thử lại.'); }
  finally { listeners.delete(progress); }
  return ready;
}

// Soldiers and the walker mirror one leg. Twin guns mirror one barrel, and
// building upgrades are cumulative groups on top of the first tier.
export type Model = {
  body: T.BufferGeometry; part?: T.BufferGeometry; leg?: T.BufferGeometry;
  tubes?: { geometry: T.BufferGeometry; offset: number };
};
export function skinModel(skin: Skin, kind: Kind, faction: Faction, tier: number): Model {
  const copy = (name: string) => skin.groups.get(name)?.clone();
  const pieces = [skin.groups.get('body')!];
  for (let i = 2; i <= tier; i++) {
    const extra = skin.groups.get('tier' + i);
    if (extra) pieces.push(extra);
  }
  const body = pieces.length > 1 ? mergeGeometries(pieces) : pieces[0].clone();
  const barrel = copy('tubes');
  const offset = kind === 'atlas' ? mounts.atlas.offset : mounts.bunker[faction].offset;
  return { body, part: copy('part'), leg: copy('leg'), tubes: barrel && { geometry: barrel, offset } };
}

// The texture stores roughness in alpha, saving a second lookup and image.
export function skinMaterial(skin: Skin, side: Side) {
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
  return mat;
}

// Translucent copy for the construction preview. `paint` carries the shared
// valid or blocked tint.
export function skinGhost(skin: Skin, paint: T.MeshLambertMaterial) {
  const mat = new T.MeshLambertMaterial({ map: skin.map, transparent: true, opacity: paint.opacity, depthWrite: false });
  mat.color = paint.color;
  mat.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>',
      '#include <map_fragment>\ndiffuseColor.a=opacity;');
  };
  return mat;
}
