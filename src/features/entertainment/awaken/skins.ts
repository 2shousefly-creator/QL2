import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Faction, Kind } from './arsenal';

// Units and buildings modelled in Blender. Sources and the export steps are
// in art/awaken/blender. Everything missing from this list, or any file that
// fails to load, keeps the geometry built in models.ts.
const FOLDER = '/games/awaken/models/';
const painted: Record<Faction, Partial<Record<Kind, { metal: number; guard?: boolean }>>> = {
  kc: {
    lynx: { metal: 0 }, coyote: { metal: .12 }, armadillo: { metal: .14, guard: true },
    dragonfly: { metal: .16, guard: true }, hq: { metal: .04 }, factory: { metal: .06 },
  },
  ld: {
    ares: { metal: .08 }, heimdall: { metal: .12 }, mars: { metal: .12 }, horus: { metal: .14 },
    hq: { metal: .05 }, factory: { metal: .05 },
  },
};

export type Skin = { groups: Map<string, T.BufferGeometry>; map: T.Texture; metal: number };
export type Skins = Map<string, Skin>;
export const skinKey = (kind: Kind, faction: Faction) => faction + '-' + kind;

export function skinPortrait(kind: Kind, faction: Faction, neutral: boolean) {
  const entry = painted[faction][kind];
  return entry ? FOLDER + skinKey(kind, faction) + (neutral && entry.guard ? '-guard' : '') + '.webp' : '';
}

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

async function fetchSkin(loader: GLTFLoader, key: string, metal: number): Promise<Skin> {
  const { scene } = await loader.loadAsync(FOLDER + key + '.glb');
  scene.updateMatrixWorld(true);
  const groups = new Map<string, T.BufferGeometry>();
  let map: T.Texture | null = null;
  scene.traverse(node => {
    if (!(node instanceof T.Mesh)) return;
    groups.set(node.name, unpack(node));
    map = (node.material as T.MeshStandardMaterial).map;
    node.geometry.dispose();
  });
  if (!map || !groups.has('body')) throw new Error('Incomplete model ' + key);
  (map as T.Texture).anisotropy = 4;
  return { groups, map, metal };
}

const ready: Skins = new Map();
let pending: Promise<unknown> | null = null;

// The lobby starts the download, and later matches reuse the parsed result.
export function preloadSkins() {
  return pending ??= (async () => {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    let failed = false;
    await Promise.all((['kc', 'ld'] as const).flatMap(faction => (Object.keys(painted[faction]) as Kind[]).map(async kind => {
      const key = skinKey(kind, faction);
      if (ready.has(key)) return;
      try { ready.set(key, await fetchSkin(loader, key, painted[faction][kind]!.metal)); }
      catch { failed = true; }
    })));
    // Try again next match if the connection dropped part of the set.
    if (failed) pending = null;
  })();
}

// A slow connection must never hold up a battle, so whatever has not arrived
// in time falls back to the built-in geometry for that match.
export async function loadSkins(patience = 9000): Promise<Skins> {
  let timer = 0;
  await Promise.race([preloadSkins(), new Promise(done => { timer = window.setTimeout(done, patience); })]);
  clearTimeout(timer);
  return new Map(ready);
}

// Building upgrades are cumulative groups on top of the first tier.
export function skinModel(skin: Skin, tier: number) {
  const pieces = [skin.groups.get('body')!];
  for (let i = 2; i <= tier; i++) {
    const extra = skin.groups.get('tier' + i);
    if (extra) pieces.push(extra);
  }
  return {
    body: pieces.length > 1 ? mergeGeometries(pieces) : pieces[0].clone(),
    part: (skin.groups.get('part') ?? skin.groups.get('leg'))?.clone(),
  };
}

// The texture stores roughness in alpha, saving a second lookup and image.
export function skinMaterial(skin: Skin, neutral: boolean) {
  const mat = new T.MeshStandardMaterial({ map: skin.map, metalness: skin.metal });
  mat.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=diffuseColor.a;');
    if (neutral) shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      float badge=clamp((diffuseColor.r-2.6*max(diffuseColor.g,diffuseColor.b))*7.,0.,1.);
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.r*vec3(1.25,.62,.07),badge);`);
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
