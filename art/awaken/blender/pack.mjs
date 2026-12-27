// Compress the Blender output for the web.
//   node pack.mjs <blender output folder> <public/games/awaken/models>
// Needs @gltf-transform/core, /extensions, /functions, meshoptimizer and
// sharp. They are authoring tools and are not dependencies of the game.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const require = createRequire(path.join(process.cwd(), 'index.js'));
const load = name => import(pathToFileURL(require.resolve(name)).href);
const { NodeIO } = await load('@gltf-transform/core');
const { EXTMeshoptCompression, EXTTextureWebP, KHRMeshQuantization } = await load('@gltf-transform/extensions');
const { weld, reorder, quantize, prune } = await load('@gltf-transform/functions');
const { MeshoptEncoder, MeshoptSimplifier } = await load('meshoptimizer');
const sharp = (await load('sharp')).default;

const [source, target] = process.argv.slice(2).map(p => path.resolve(p));
await MeshoptEncoder.ready;
await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions([EXTMeshoptCompression, EXTTextureWebP, KHRMeshQuantization])
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
fs.mkdirSync(target, { recursive: true });

// Garrison units share the models and wear amber where an army wears its own
// colour. The game recolours the texture; only the portraits need a copy.
const guards = new Set(['ld-ares', 'kc-scorpion', 'kc-armadillo', 'ld-zeus', 'kc-porcupine', 'kc-dragonfly']);
const buildings = /-(hq|yard|barracks|factory|special|airfield|runway|tower|bunker|sam|super|shipyard|lab|radar|depot|reactor|prison|clinic|ward)$/;
const troops = /-(lynx|scorpion|owl|ares|tyr|vulcan|captive)$/;
async function amber(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b] = data.subarray(i, i + 3);
    const red = r - 1.75 * Math.max(g, b), blue = b - 1.45 * Math.max(r, g * .92);
    const m = Math.min(1, Math.max(0, Math.max(red, blue) / 40)), v = Math.min(255, Math.max(r, b) * 1.08);
    data[i] = r + (v - r) * m;
    data[i + 1] = g + (v * .72 - g) * m;
    data[i + 2] = b + (v * .2 - b) * m;
  }
  return sharp(data, { raw: info });
}

// A second, coarser index over the same vertices. Phones draw battles with it,
// and the full mesh is kept for close-ups.
function coarse(doc, name) {
  const node = doc.getRoot().listNodes().find(n => n.getMesh() && n.getExtras().rig);
  if (!node) return;
  const prim = node.getMesh().listPrimitives()[0], position = prim.getAttribute('POSITION'), index = prim.getIndices();
  const points = new Float32Array(position.getCount() * 3), v = [0, 0, 0], full = Uint32Array.from(index.getArray());
  for (let i = 0; i < position.getCount(); i++) { position.getElement(i, v); points.set(v, i * 3); }
  const goal = Math.floor(Math.min(full.length * .42, 4600 * 3) / 3) * 3;
  const [low] = MeshoptSimplifier.simplify(full, points, 3, goal, .02);
  const buffer = doc.getRoot().listBuffers()[0];
  const accessor = doc.createAccessor('low').setType('SCALAR').setArray(position.getCount() < 65536 ? Uint16Array.from(low) : low).setBuffer(buffer);
  const copy = doc.createPrimitive().setIndices(accessor).setMaterial(prim.getMaterial());
  for (const semantic of prim.listSemantics()) copy.setAttribute(semantic, prim.getAttribute(semantic));
  const twin = doc.createNode('low').setMesh(doc.createMesh('low').addPrimitive(copy))
    .setTranslation(node.getTranslation()).setRotation(node.getRotation()).setScale(node.getScale());
  doc.getRoot().listScenes()[0].addChild(twin);
  console.log(name, 'triangles', full.length / 3, 'coarse', low.length / 3);
}

for (const file of fs.readdirSync(source).filter(f => f.endsWith('.glb'))) {
  const name = path.basename(file, '.glb');
  const doc = await io.read(path.join(source, file));
  const rigged = doc.getRoot().listNodes().some(n => n.getExtras().rig);
  const side = buildings.test(name) || rigged && !troops.test(name) ? 1024 : 768;
  const webp = await sharp(path.join(source, name + '.png')).resize(side, side).webp({ quality: 80, alphaQuality: 55, effort: 6, exact: true }).toBuffer();
  const texture = doc.createTexture(name).setImage(webp).setMimeType('image/webp');
  doc.createExtension(EXTTextureWebP).setRequired(true);
  for (const mat of doc.getRoot().listMaterials()) mat.setBaseColorTexture(texture);
  await doc.transform(weld(), prune({ keepAttributes: true, keepExtras: true }), reorder({ encoder: MeshoptEncoder }),
    quantize({ quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 12 }));
  coarse(doc, name);
  doc.createExtension(EXTMeshoptCompression).setRequired(true)
    .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
  await io.write(path.join(target, file), doc);
  const card = path.join(source, name + '-portrait.png');
  if (!fs.existsSync(card)) { console.log(name, 'texture', webp.length, 'total', fs.statSync(path.join(target, file)).size); continue; }
  await sharp(card).resize(224).webp({ quality: 86 }).toFile(path.join(target, name + '.webp'));
  if (guards.has(name)) await (await amber(card)).resize(224).webp({ quality: 86 }).toFile(path.join(target, name + '-guard.webp'));
  console.log(name, 'texture', webp.length, 'total', fs.statSync(path.join(target, file)).size);
}
