import assert from 'node:assert/strict';
import * as THREE from 'three';
import { CROP_CATALOG } from '../farmCatalog';
import {
  CROP_MORPH_STAGES,
  CropMeshAssetPool,
  type CropMorphStage,
  buildCropStageMesh,
  resolveCropContinuousScale,
  resolveCropMorphStage,
} from './FarmThreeCropMeshes';

function measureGroup(group: THREE.Group): {
  meshCount: number;
  height: number;
  width: number;
  maxY: number;
} {
  let meshCount = 0;
  group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) meshCount += 1;
  });
  group.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(group);
  const size = new THREE.Vector3();
  box.getSize(size);
  return {
    meshCount,
    height: Number(size.y.toFixed(4)),
    width: Number(Math.max(size.x, size.z).toFixed(4)),
    maxY: Number(box.max.y.toFixed(4)),
  };
}

console.log('=== FARM 3D CROP GROWTH TESTS ===\n');

// 1. Stage resolution across full 0..1 lifecycle and ready state
assert.equal(resolveCropMorphStage('growing', 0), 'seeded');
assert.equal(resolveCropMorphStage('growing', 0.079), 'seeded');
assert.equal(resolveCropMorphStage('growing', 0.08), 'sprout');
assert.equal(resolveCropMorphStage('growing', 0.239), 'sprout');
assert.equal(resolveCropMorphStage('growing', 0.24), 'young');
assert.equal(resolveCropMorphStage('growing', 0.439), 'young');
assert.equal(resolveCropMorphStage('growing', 0.44), 'budding');
assert.equal(resolveCropMorphStage('growing', 0.639), 'budding');
assert.equal(resolveCropMorphStage('growing', 0.64), 'fruiting_early');
assert.equal(resolveCropMorphStage('growing', 0.819), 'fruiting_early');
assert.equal(resolveCropMorphStage('growing', 0.82), 'ripening');
assert.equal(resolveCropMorphStage('growing', 0.999), 'ripening');
assert.equal(resolveCropMorphStage('ready', 1), 'ready');
console.log('✓ resolveCropMorphStage maps all 7 ordered growth stages accurately');

// 2. Monotonic continuous scaling within each growing stage
const stageBands: [CropMorphStage, number, number][] = [
  ['seeded', 0.0, 0.079],
  ['sprout', 0.08, 0.239],
  ['young', 0.24, 0.439],
  ['budding', 0.44, 0.639],
  ['fruiting_early', 0.64, 0.819],
  ['ripening', 0.82, 0.999],
];
for (const [st, gMin, gMax] of stageBands) {
  const gMid = (gMin + gMax) / 2;
  const s0 = resolveCropContinuousScale('growing', gMin);
  const s1 = resolveCropContinuousScale('growing', gMid);
  const s2 = resolveCropContinuousScale('growing', gMax);
  assert.ok(s0.scaleXZ < s1.scaleXZ && s1.scaleXZ < s2.scaleXZ, `scaleXZ must grow inside ${st}`);
  assert.ok(s0.scaleY < s1.scaleY && s1.scaleY < s2.scaleY, `scaleY must grow inside ${st}`);
}
const readyScale = resolveCropContinuousScale('ready', 1);
assert.ok(readyScale.scaleXZ >= 1.05 && readyScale.scaleY >= 1.05, 'ready scale is at harvest fullness');
console.log('✓ resolveCropContinuousScale grows monotonically inside every stage');

// 3. Build all 19 crops x 7 stages with AssetPool and check silhouette diversity & progression
const pool = new CropMeshAssetPool();

const sproutSignatures = new Set<string>();
for (const crop of CROP_CATALOG) {
  const stageStats: Record<string, ReturnType<typeof measureGroup>> = {};
  const uniqueSignatures = new Set<string>();

  for (const stage of CROP_MORPH_STAGES) {
    const group = buildCropStageMesh(pool, crop.id, stage);
    const m = measureGroup(group);
    stageStats[stage] = m;
    assert.ok(m.meshCount >= 2, `${crop.id}:${stage} should contain meshes`);
    assert.ok(m.height > 0.05 && m.width > 0.05, `${crop.id}:${stage} must have valid 3D dimensions`);
    uniqueSignatures.add(`${m.meshCount}|${m.height}|${m.width}`);
  }

  assert.ok(
    uniqueSignatures.size >= 4,
    `${crop.id} must noticeably change shape/size across its 7 stages (got ${uniqueSignatures.size} distinct signatures)`
  );
  assert.ok(
    stageStats.ready.maxY > stageStats.sprout.maxY,
    `${crop.id} harvestable stage must stand taller than sprout stage`
  );

  const sp = stageStats.sprout;
  sproutSignatures.add(`${sp.meshCount}|${sp.height}|${sp.width}`);
}

assert.ok(
  sproutSignatures.size >= 10,
  `Expected diverse sprout silhouettes across crop families, got ${sproutSignatures.size}`
);
console.log(
  `✓ All ${CROP_CATALOG.length} crops build across all 7 stages (${sproutSignatures.size} distinct sprout silhouettes)`
);

// 4. Verify zero geometry/material pool leak across rebuilds
const beforeRebuild = pool.stats();
for (const crop of CROP_CATALOG) {
  for (const stage of CROP_MORPH_STAGES) {
    buildCropStageMesh(pool, crop.id, stage);
  }
}
const afterRebuild = pool.stats();
assert.deepEqual(
  afterRebuild,
  beforeRebuild,
  'Rebuilding all 19x7 crop meshes must allocate zero additional geometries or materials'
);
pool.dispose();
console.log(
  `✓ Zero pool growth across 133-mesh rebuild (${beforeRebuild.geometries} shared geos, ${beforeRebuild.materials} cached mats)\n`
);
console.log('ALL FARM 3D CROP GROWTH TESTS PASSED');
