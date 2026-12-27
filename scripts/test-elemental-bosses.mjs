#!/usr/bin/env node
// Node 22.15+; no npm install. Optional: --preview path.svg
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {writeFileSync} from 'node:fs';

const vendor = new URL('../vendor/three/', import.meta.url);
registerHooks({resolve(id, context, next) {
  if (id === 'three') return next(new URL('build/three.module.min.js',vendor).href,context);
  if (id.startsWith('three/addons/')) return next(new URL('examples/jsm/'+id.slice(13),vendor).href,context);
  return next(id,context);
}});
const T = await import('three');
const {createEnemyModel} = await import('../src/entities/models.js');
const models = [];
for (const [key,feet,watched,intensity,range] of [
  ['ice_giant_boss','Greaves',['Pole hammer','Visored helm'],8,26],
  ['fire_golem_boss','Piledriver boots',['Port ram','Starboard ram','Firebed'],8.5,28]
]) {
  const m = createEnemyModel('test',{},key);
  models.push(m);
  assert.equal(m.meshRoot.parent,m.root);
  assert.equal(m.baseScale,1);
  assert.equal(m.mixer,null);
  m.playAnim('Idle');
  const lights=[], meshes=[];
  m.root.traverse(n=>{
    if(n.isMesh) meshes.push(n);
    if(n.isLight) lights.push(n);
    assert(!n.isPoints);
  });
  assert.equal(lights.length,1);
  assert(lights[0].isPointLight && lights[0].intensity===intensity && lights[0].distance===range);
  assert(meshes.length<16 && meshes.length>0);
  for (const mesh of meshes) {
    assert.equal(mesh.parent.children.filter(n=>n.material===mesh.material).length,1);
    const {position,normal,color}=mesh.geometry.attributes;
    assert(position.count===normal.count && normal.count===color.count);
    assert([position,normal,color].every(a=>a.array.every(Number.isFinite)));
  }
  // Place as the game would, then sample complete cycles without letting idle move the rig.
  m.root.position.set(3,0,-4);
  const pose=name=>m.root.getObjectByName(name).matrixWorld.toArray();
  const frame=t=>{m.animateDragon(t); m.root.updateMatrixWorld(true);};
  frame(0);
  const fixed=pose(feet), start=watched.map(pose);
  for(const t of [.5,1.3,3,7,12]) {
    frame(t);
    assert.deepEqual(pose(feet),fixed);
    const bounds=new T.Box3().setFromObject(m.meshRoot,true);
    const size=bounds.getSize(new T.Vector3());
    assert(Math.abs(bounds.min.y)<1e-5 && size.y>5.3 && size.y<6.4);
    assert(size.x>4 && size.x<6.5 && size.z<4);
    if(t===1.3) watched.forEach((name,i)=>assert.notDeepEqual(pose(name),start[i]));
  }
  frame(0);
  watched.forEach((name,i)=>assert.deepEqual(pose(name),start[i]));
  m.root.position.set(0,0,0);
  frame(0);
  console.log(`${key}: ${meshes.length} mesh batches, one light, planted feet and repeatable idle`);
}

// Orthographic contact sheet from the actual batch triangles; no WebGL or DOM required.
function portrait(model, yaw, cx, baseline, scale) {
  const faces=[], lamp=new T.Vector3(-.4,.8,.55).normalize();
  const view=new T.Matrix4().makeRotationX(.12).multiply(new T.Matrix4().makeRotationY(yaw));
  model.meshRoot.traverse(mesh=>{
    if(!mesh.isMesh) return;
    const {position,color}=mesh.geometry.attributes;
    const transform=view.clone().multiply(mesh.matrixWorld);
    for(let i=0;i<position.count;i+=3) {
      const pts=[0,1,2].map(k=>new T.Vector3().fromBufferAttribute(position,i+k).applyMatrix4(transform));
      const n=pts[1].clone().sub(pts[0]).cross(pts[2].clone().sub(pts[0])).normalize();
      if(n.z<=0) continue;
      const ink=new T.Color().fromBufferAttribute(color,i);
      if(!mesh.material.isMeshBasicMaterial) ink.multiplyScalar(.47+.74*Math.max(0,n.dot(lamp)));
      const hex='#'+ink.getHexString();
      const points=pts.map(v=>`${(cx+v.x*scale).toFixed(1)},${(baseline-v.y*scale).toFixed(1)}`).join(' ');
      faces.push({z:pts.reduce((a,v)=>a+v.z,0),svg:`<polygon points="${points}" fill="${hex}" stroke="${hex}" stroke-width=".45"/>`});
    }
  });
  return faces.sort((a,b)=>a.z-b.z).map(f=>f.svg).join('');
}
if(process.argv[2]==='--preview') {
  const labels=['GLACIER KNIGHT','WALKING FURNACE'];
  const panels=models.map((m,i)=>{
    const x=250+i*510;
    return `<text x="${x}" y="47">${labels[i]}</text><ellipse cx="${x}" cy="458" rx="115" ry="13" fill="#141c25"/>`+
      portrait(m,-.25,x,453,62)+portrait(m,2.52,x+115,568,22);
  });
  writeFileSync(process.argv[3],`<svg xmlns="http://www.w3.org/2000/svg" width="1020" height="590" viewBox="0 0 1020 590"><rect width="1020" height="590" fill="#273240"/><g fill="#d5e0e5" font-family="DejaVu Sans" font-size="19" letter-spacing="3" text-anchor="middle">${panels.join('')}</g></svg>`);
}
