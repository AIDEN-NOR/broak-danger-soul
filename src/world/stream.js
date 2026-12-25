import * as THREE from 'three';
import { TILE_SIZE as size, FRONTIER } from '../data/frontier.js';

const cell = x => Math.floor(x / size + 0.5);
const key = (i,j) => i + ',' + j;

// Keep shared GLB geometry and materials alive across tile evictions.
export function createStream(scene, models, ground, height, clear) {
  const tiles = new Map(), sites = new Map();
  for (const site of FRONTIER) {
    const id = key(cell(site.x), cell(site.z));
    if (!sites.has(id)) sites.set(id, []);
    sites.get(id).push(site);
  }
  function build(i,j) {
    const group = new THREE.Group();
    const terrain = ground(i*size,j*size);
    group.add(terrain);
    let seed = (Math.imul(i,73856093) ^ Math.imul(j,19349663) ^ 719) >>> 0;
    const random = () => (seed = (Math.imul(seed,1664525)+1013904223) >>> 0) / 4294967296;
    const batches = new Map();
    function place(model,x,z,yaw=0,scale=1) {
      if (!models[model]?.scene) return;
      const transform = new THREE.Object3D();
      transform.position.set(x,height(x,z)-0.055,z);
      transform.rotation.y = yaw;
      transform.scale.setScalar(scale);
      transform.updateMatrix();
      if (!batches.has(model)) batches.set(model,[]);
      batches.get(model).push(transform.matrix);
    }
    for (let n=0; n<37; n++) {
      const x=(i+random()-0.5)*size, z=(j+random()-0.5)*size;
      if (!clear(x,z) || FRONTIER.some(s => Math.hypot(s.x-x,s.z-z)<15)) continue;
      const r=random();
      place(r<0.2?'rock_mossy':r<(x>100?0.76:0.46)?'tree_birch':'tree_pine',x,z,random()*6.28,0.8+random()*0.95);
    }
    for (const site of sites.get(key(i,j)) || []) {
      for (const [model,dx,dz,yaw,scale] of site.props) place(model,site.x+dx,site.z+dz,yaw,scale);
    }
    for (const [model, matrices] of batches) {
      const root = models[model].scene;
      root.updateMatrixWorld(true);
      root.traverse(part => {
        if (!part.isMesh) return;
        const mesh = new THREE.InstancedMesh(part.geometry,part.material,matrices.length);
        const matrix = new THREE.Matrix4();
        matrices.forEach((base,k) => mesh.setMatrixAt(k,matrix.multiplyMatrices(base,part.matrixWorld)));
        mesh.castShadow = mesh.receiveShadow = true;
        group.add(mesh);
      });
    }
    scene.add(group);
    return {group,terrain,i,j};
  }
  let cx,cz;
  function update(x,z) {
    const a=cell(x), b=cell(z);
    if (a===cx && b===cz) return;
    cx=a; cz=b;
    for (const [id,t] of tiles) {
      if (Math.max(Math.abs(t.i-a),Math.abs(t.j-b))<=2) continue;
      scene.remove(t.group);
      for (const mesh of t.group.children) if (mesh.isInstancedMesh) mesh.dispose();
      t.terrain.geometry.dispose();
      tiles.delete(id);
    }
    for (let i=a-2;i<=a+2;i++) for (let j=b-2;j<=b+2;j++) {
      const id=key(i,j);
      if (!tiles.has(id)) tiles.set(id,build(i,j));
    }
  }
  update(0,31);
  return {update,tiles};
}
