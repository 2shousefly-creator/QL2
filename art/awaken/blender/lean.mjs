// Lighter versions of every model for battles. Run it after pack.mjs, whenever
// a model has changed:
//   node lean.mjs <public/games/awaken/models>
// Writes lean.bin into the same folder. It needs the same tools as pack.mjs.
//
// Each version is only a list of triangles over the corners the model already
// has. The game picks one whose error is smaller than a dot on the screen, see
// `detail` in rig.ts. The last one is for shadows, which have no colours to keep.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const require = createRequire(path.join(process.cwd(), 'index.js'));
const load = name => import(pathToFileURL(require.resolve(name)).href);
const { NodeIO } = await load('@gltf-transform/core');
const { EXTMeshoptCompression, EXTTextureWebP, KHRMeshQuantization } = await load('@gltf-transform/extensions');
const { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } = await load('meshoptimizer');
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);

// Errors in units of the map, with the weights of a turned normal and of a
// place on the texture. `LEAN` in rig.ts lists the same errors.
const LEVELS = [[.02, .02, 1], [.035, .02, 1], [.035, 0, 0]];

const target = path.resolve(process.argv[2]);
const io = new NodeIO().registerExtensions([EXTMeshoptCompression, EXTTextureWebP, KHRMeshQuantization])
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });

const header = {}, chunks = [], sums = [0, ...LEVELS.map(() => 0)];
let at = 0;
for (const file of fs.readdirSync(target).filter(f => f.endsWith('.glb')).sort()) {
  const doc = await io.read(path.join(target, file)), parts = {};
  for (const node of doc.getRoot().listNodes()) {
    if (!node.getMesh() || node.getName() === 'low') continue;
    const prim = node.getMesh().listPrimitives()[0], position = prim.getAttribute('POSITION'), normal = prim.getAttribute('NORMAL');
    const uv = prim.getAttribute('TEXCOORD_0'), rig = prim.getAttribute('TEXCOORD_1'), count = position.getCount(), m = node.getWorldMatrix();
    const points = new Float32Array(count * 3), looks = new Float32Array(count * 5), v = [0, 0, 0];
    // Parts move against each other and must stay apart.
    const groups = new Map(), bones = new Uint8Array(count), full = prim.getIndices().getArray();
    for (let i = 0; i < count; i++) {
      position.getElement(i, v);
      for (let k = 0; k < 3; k++) points[i * 3 + k] = m[k] * v[0] + m[4 + k] * v[1] + m[8 + k] * v[2] + m[12 + k];
      looks.set(normal.getElement(i, v).slice(0, 3), i * 5);
      looks.set(uv.getElement(i, v).slice(0, 2), i * 5 + 3);
      if (rig) bones[i] = Math.round(rig.getElement(i, v)[0] * 64 - .5);
    }
    for (let i = 0; i < full.length; i += 3) {
      const b = bones[full[i]];
      if (!groups.has(b)) groups.set(b, []);
      groups.get(b).push(full[i], full[i + 1], full[i + 2]);
    }
    sums[0] += full.length / 3;
    parts[node.getName()] = [count, ...LEVELS.map(([error, bend, sheet], level) => {
      const list = Uint32Array.from([...groups.values()].flatMap(g => [...MeshoptSimplifier.simplifyWithAttributes(Uint32Array.from(g), points, 3,
        looks, 5, [bend, bend, bend, sheet, sheet], null, 0, error, ['Permissive', 'Prune', 'ErrorAbsolute'])[0]]));
      sums[level + 1] += list.length / 3;
      // An order that packs well, with the numbers of the corners left alone.
      const [remap] = MeshoptEncoder.reorderMesh(list, true, true), back = new Uint32Array(count);
      remap.forEach((to, from) => { if (to < count) back[to] = from; });
      const index = list.map(i => back[i]), bytes = MeshoptEncoder.encodeIndexBuffer(new Uint8Array(index.buffer), index.length, 4);
      chunks.push(bytes);
      at += bytes.length;
      return [index.length, at - bytes.length, bytes.length];
    })];
  }
  header[path.basename(file, '.glb')] = parts;
}
const json = Buffer.from(JSON.stringify(header)), size = Buffer.alloc(4);
size.writeUInt32LE(json.length);
fs.writeFileSync(path.join(target, 'lean.bin'), Buffer.concat([size, json, ...chunks]));
console.log('triangles', sums.join(' > '), 'bytes', 4 + json.length + at);
