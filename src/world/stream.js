import * as THREE from 'three';
import { TILE_SIZE as size, FRONTIER } from '../data/frontier.js';

const cell = x => Math.floor(x / size + 0.5);
const key = (i,j) => i + ',' + j;

const STREAM_COLLIDER_RADIUS = {
  rock_mossy: 1.35,
  tree_pine: 0.92,
  tree_birch: 0.85,
  ruin_arch: 1.75,
  shrine_pillar: 0.92,
  barrel: 0.78,
  lantern_post: 0.52,
  city_tower: 1.0,
  city_house_a: 1.65,
  city_house_b: 1.65,
  city_tavern: 1.85,
  city_market: 1.75,
  izba: 4.2
};

// Keep shared GLB geometry and materials alive across tile evictions.
export function createStream(scene, models, ground, height, clear) {
  const tiles = new Map(), sites = new Map();
  for (const site of FRONTIER) {
    const id = key(cell(site.x), cell(site.z));
    if (!sites.has(id)) sites.set(id, []);
    sites.get(id).push(site);
  }
  // Far trees share the same placement and silhouette, with a much cheaper crown.
  const pine=new THREE.ConeGeometry(1.7,6,6).translate(0,3.3,0);
  const birch=new THREE.IcosahedronGeometry(1.65,0).scale(1,1.5,1).translate(0,3.1,0);
  const leaves=[0x235340,0x67934c].map(color=>new THREE.MeshLambertMaterial({color}));
  function build(i,j) {
    const group = new THREE.Group();
    const terrain = ground(i*size,j*size);
    group.add(terrain);
    let seed = (Math.imul(i,73856093) ^ Math.imul(j,19349663) ^ 719) >>> 0;
    const random = () => (seed = (Math.imul(seed,1664525)+1013904223) >>> 0) / 4294967296;
    const batches = new Map();
    const tileColliders = [];
    function place(model,x,z,yaw=0,scale=1) {
      if (!models[model]?.scene) return;
      const transform = new THREE.Object3D();
      transform.position.set(x,height(x,z)-0.055,z);
      transform.rotation.y = yaw;
      transform.scale.setScalar(scale);
      transform.updateMatrix();
      if (!batches.has(model)) batches.set(model,[]);
      batches.get(model).push(transform.matrix);
      const baseR = STREAM_COLLIDER_RADIUS[model];
      if (baseR) tileColliders.push({ x, z, r: baseR * scale });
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
      if(model.startsWith('tree_')){
        const k=Number(model==='tree_birch');
        const far=new THREE.InstancedMesh(k?birch:pine,leaves[k],matrices.length);
        matrices.forEach((base,n)=>far.setMatrixAt(n,base));
        far.userData.distant=true;
        group.add(far);
      }
      root.updateMatrixWorld(true);
      let trunk=true;
      root.traverse(part => {
        if (!part.isMesh) return;
        const mesh = new THREE.InstancedMesh(part.geometry,part.material,matrices.length);
        if(model.startsWith('tree_')){mesh.userData.farTree=group.children.findLast(m=>m.userData.distant);mesh.userData.tree=true;mesh.userData.trunk=trunk;trunk=false}
        const matrix = new THREE.Matrix4();
        matrices.forEach((base,k) => mesh.setMatrixAt(k,matrix.multiplyMatrices(base,part.matrixWorld)));
        mesh.castShadow = mesh.receiveShadow = true;
        group.add(mesh);
      });
    }
    scene.add(group);
    return {group,terrain,i,j,colliders:tileColliders};
  }
  let cx,cz,queue=[];
  function update(x,z,quality='medium'){
    const a=cell(x), b=cell(z);
    if(a!==cx||b!==cz){
      cx=a;cz=b;
      for(const [id,t] of tiles){
        if(Math.max(Math.abs(t.i-a),Math.abs(t.j-b))<=2)continue;
        scene.remove(t.group);
        for(const m of t.group.children)if(m.isInstancedMesh)m.dispose();
        t.terrain.geometry.dispose();tiles.delete(id);
      }
      queue=[];
      for(let i=a-2;i<=a+2;i++)for(let j=b-2;j<=b+2;j++){
        const id=key(i,j);
        if(!tiles.has(id))queue.push({id,i,j,d:(i*size-x)**2+(j*size-z)**2});
      }
      queue.sort((u,v)=>u.d-v.d);
    }
    // Always provide ground at arrival. Stream the outer rings over later frames.
    const start=performance.now();
    while(queue.length){
      const {id,i,j}=queue[0];
      if(tiles.size&&Math.max(Math.abs(x-i*size),Math.abs(z-j*size))>size*.74&&performance.now()-start>3)break;
      queue.shift();tiles.set(id,build(i,j));
    }
    const limit=quality==='high'?155:quality==='medium'?105:78;
    for(const t of tiles.values()){
      const distance=Math.hypot(x-t.i*size,z-t.j*size);
      const near=distance<limit+(t.near?10:0);
      if(near===t.near)continue;
      t.near=near;
      for(const m of t.group.children){
        if(m.userData.tree)m.visible=near;
        if(m.userData.distant)m.visible=!near;
      }
    }
  }
  function forEachNearCollider(x, z, fn) {
    const a = cell(x), b = cell(z);
    for (let i = a - 1; i <= a + 1; i++) {
      for (let j = b - 1; j <= b + 1; j++) {
        const t = tiles.get(key(i, j));
        if (!t || !t.colliders) continue;
        for (let k = 0; k < t.colliders.length; k++) fn(t.colliders[k]);
      }
    }
  }
  update(0,42);
  return {update,tiles,forEachNearCollider};
}
