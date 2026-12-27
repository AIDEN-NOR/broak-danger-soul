// node --loader ./art-loader.mjs scripts/regional-skyline.test.mjs
import assert from 'node:assert/strict';
import * as T from 'three';
import { CONTINENTS } from '../src/data/continents.js';
import { DUNGEONS } from '../src/data/dungeons.js';
import { SEVEN_DRAGONS } from '../src/data/dragons.js';
import { buildContinentsAndOcean } from '../src/world/continentsBuilder.js';
import { getTerrainHeight } from '../src/world/worldBuilder.js';

const scene = new T.Scene();
buildContinentsAndOcean(scene, {stone:null, ash:null}, () => {}, getTerrainHeight, []);
scene.updateMatrixWorld(true);
for (const id of ['ice','gold','devil']) {
  const c = CONTINENTS[id], root = scene.getObjectByName(`skyline-${id}`);
  assert.ok(root && root.children.length <= 6, `${id}: missing or over draw budget`);
  const bounds = new T.Box3().setFromObject(root);
  const clearance = (point) => Math.hypot(
    Math.max(0,bounds.min.x-point.x,point.x-bounds.max.x),
    Math.max(0,bounds.min.z-point.z,point.z-bounds.max.z));
  assert.ok(clearance(c.castle) > 68 && clearance(c.castle) < 145);
  for (const point of [...SEVEN_DRAGONS, ...DUNGEONS.map(d=>d.portal), c.dock]) {
    assert.ok(clearance(point)>20, `${id}: spawn/portal/dock clearance`);
    if (Math.hypot(point.x-c.cx,point.z-c.cz) >= c.radius) continue;
    for (let i=0; i<=50; i++) {
      const t=i/50;
      assert.ok(clearance({x:c.cx+(point.x-c.cx)*t,z:c.cz+(point.z-c.cz)*t})>5,
        `${id}: obstructed approach to ${point.x}, ${point.z}`);
    }
  }
  assert.ok(bounds.max.y-root.position.y>35 && bounds.max.x-bounds.min.x>40);
  let count=0;
  for (const batch of root.children) {
    assert.ok(batch.isInstancedMesh && batch.count===batch.instanceMatrix.count);
    const positions=batch.geometry.attributes.position, v=new T.Vector3(), m=new T.Matrix4();
    assert.ok(positions.count>=8 && batch.boundingSphere.radius < 80);
    for (let i=0;i<batch.count;i++) {
      batch.getMatrixAt(i,m);
      assert.ok(m.determinant()>0);
      let highest=-Infinity;
      for (let j=0;j<positions.count;j++) {
        v.fromBufferAttribute(positions,j).applyMatrix4(m);
        assert.ok(batch.boundingBox.distanceToPoint(v)<1e-4);
        assert.ok(batch.boundingSphere.distanceToPoint(v)<1e-4);
        v.applyMatrix4(batch.matrixWorld);
        highest=Math.max(highest,v.y-getTerrainHeight(v.x,v.z));
      }
      assert.ok(highest>0.5, `${batch.name}[${i}] buried`);
    }
    count+=batch.count;
  }
  assert.ok(count>=30 && count<=110);
  console.log(`${id}: ${count} instances, ${root.children.length} batches; placement and bounds OK`);
}
