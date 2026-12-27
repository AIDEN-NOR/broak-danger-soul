import * as THREE from 'three';
import { WORLD_LOCATIONS } from '../data/gameData.js';

/**
 * Flyff Universe-inspired Lush MMORPG Canopy Trees:
 * - Gnarled, root-flared wooden trunks with upper bough forks
 * - Multi-tiered drooping painterly blue-green leafy canopies (wide, grounded scale)
 * - Rendered in 2 InstancedMeshes (trunks + canopy tiers) for 60 FPS
 */
function buildMergedGeometry(parts) {
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];
  let offset = 0;

  for (const { geo, matrix } of parts) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(matrix);
    const pos = g.attributes.position;
    const norm = g.attributes.normal;
    const uv = g.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      positions.push(pos.getX(i), pos.getY(i), pos.getZ(i));
      normals.push(norm.getX(i), norm.getY(i), norm.getZ(i));
      uvs.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
      indices.push(offset + i);
    }
    offset += pos.count;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  merged.setIndex(indices);
  return merged;
}

function createPainterlyLeafTexture() {
  const s = 128;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#2d4e43';
  ctx.fillRect(0, 0, s, s);
  const tones = ['#233e36', '#2e5246', '#3c6756', '#4a7661', '#26453c', '#547f66'];
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = tones[i % tones.length];
    ctx.globalAlpha = 0.65;
    const x = (Math.sin(i * 12.9898) * 43758.5453 % 1 + 1) % 1 * s;
    const y = (Math.sin(i * 78.233) * 23421.631 % 1 + 1) % 1 * s;
    ctx.beginPath();
    ctx.ellipse(x, y, 6 + (i % 6), 3 + (i % 4), (i % 7) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function buildFlyffCanopyTrees(scene, getTerrainHeight, getPathFactor, colliders, textures) {
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const p = new THREE.Vector3();
  const sc = new THREE.Vector3();

  // 1. Gnarled flared trunk + 4 buttress roots + 3 upper limbs
  const trunkParts = [];
  const baseShaft = new THREE.CylinderGeometry(0.36, 0.78, 5.2, 8);
  trunkParts.push({ geo: baseShaft, matrix: m.clone().makeTranslation(0, 2.5, 0) });

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.35;
    const root = new THREE.CylinderGeometry(0.14, 0.38, 1.9, 6);
    e.set(0.55 * Math.cos(a), a, 0.55 * Math.sin(a));
    q.setFromEuler(e);
    p.set(Math.sin(a) * 0.55, 0.55, Math.cos(a) * 0.55);
    sc.set(1, 1, 1);
    trunkParts.push({ geo: root, matrix: new THREE.Matrix4().compose(p, q, sc) });
  }
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.2;
    const limb = new THREE.CylinderGeometry(0.14, 0.28, 3.2, 6);
    e.set(0.58 * Math.cos(a), a, 0.58 * Math.sin(a));
    q.setFromEuler(e);
    p.set(Math.sin(a) * 0.85, 5.2, Math.cos(a) * 0.85);
    sc.set(1, 1, 1);
    trunkParts.push({ geo: limb, matrix: new THREE.Matrix4().compose(p, q, sc) });
  }
  const trunkGeo = buildMergedGeometry(trunkParts);
  const trunkMat = new THREE.MeshStandardMaterial({
    map: textures?.dirt || null,
    color: 0x5c4631,
    roughness: 0.92,
    metalness: 0.02
  });

  // 2. Multi-tiered drooping wide Flyff leafy boughs (organic flattened domes)
  const canopyParts = [];
  const tiers = [
    // Lower drooping umbrella boughs
    { x: 0, y: 5.5, z: 0, sx: 4.1, sy: 1.55, sz: 4.1 },
    { x: 2.2, y: 5.1, z: 1.1, sx: 2.6, sy: 1.25, sz: 2.5 },
    { x: -2.1, y: 5.0, z: 1.4, sx: 2.7, sy: 1.2, sz: 2.5 },
    { x: 0.3, y: 5.2, z: -2.3, sx: 2.8, sy: 1.3, sz: 2.4 },
    // Mid crown
    { x: 0.5, y: 6.8, z: -0.3, sx: 3.4, sy: 1.5, sz: 3.3 },
    { x: -1.4, y: 6.5, z: -1.0, sx: 2.3, sy: 1.25, sz: 2.3 },
    { x: 1.6, y: 6.4, z: 0.9, sx: 2.2, sy: 1.2, sz: 2.2 },
    // Top cap
    { x: 0, y: 8.1, z: 0, sx: 2.5, sy: 1.35, sz: 2.5 }
  ];
  for (const t of tiers) {
    const dome = new THREE.DodecahedronGeometry(1, 1);
    p.set(t.x, t.y, t.z);
    q.identity();
    sc.set(t.sx, t.sy, t.sz);
    canopyParts.push({ geo: dome, matrix: new THREE.Matrix4().compose(p, q, sc) });
  }
  const canopyGeo = buildMergedGeometry(canopyParts);
  const canopyMat = new THREE.MeshStandardMaterial({
    map: createPainterlyLeafTexture(),
    color: 0xb6d6c2,
    roughness: 0.86,
    metalness: 0.02
  });

  // 3. Deterministic scenic placement across Rus hillsides & valley lake shores
  const keepClear = [
    [WORLD_LOCATIONS.royalCity, 64],
    [WORLD_LOCATIONS.hermitHut, 17],
    [WORLD_LOCATIONS.chapel, 16],
    [WORLD_LOCATIONS.westCastle, 24],
    [WORLD_LOCATIONS.pogostCastle, 24],
    [WORLD_LOCATIONS.ancientShrine, 15],
    [WORLD_LOCATIONS.wolfDen, 16],
    [WORLD_LOCATIONS.bossCastle, 28],
    [{ x: 34, z: 64 }, 34],
    [{ x: -92, z: 235 }, 20]
  ];

  const spots = [];
  let seed = 4219;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < 320 && spots.length < 135; i++) {
    const a = rnd() * Math.PI * 2;
    const r = 22 + Math.sqrt(rnd()) * 270;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y = getTerrainHeight(x, z);
    // Keep out of lake water and underwater shores
    if (y < -0.5) continue;
    if (getPathFactor(x, z) > 0.25) continue;
    let blocked = false;
    for (const [loc, rad] of keepClear) {
      if (Math.hypot(x - loc.x, z - loc.z) < rad) { blocked = true; break; }
    }
    if (blocked) continue;
    // Keep trees spaced nicely like Flyff open plains
    for (const s of spots) {
      if (Math.hypot(x - s.x, z - s.z) < 12.5) { blocked = true; break; }
    }
    if (blocked) continue;
    const scale = 0.95 + rnd() * 0.65;
    spots.push({ x, y, z, rot: rnd() * Math.PI * 2, scale, tint: rnd() });
  }

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, spots.length);
  const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, spots.length);
  trunks.castShadow = trunks.receiveShadow = true;
  canopies.castShadow = canopies.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const c = new THREE.Color();
  spots.forEach((s, idx) => {
    dummy.position.set(s.x, s.y - 0.35, s.z);
    dummy.rotation.set(0, s.rot, 0);
    dummy.scale.setScalar(s.scale);
    dummy.updateMatrix();
    trunks.setMatrixAt(idx, dummy.matrix);
    canopies.setMatrixAt(idx, dummy.matrix);
    // Subtle Flyff painterly foliage color variation (teal-green to warm olive)
    c.setHSL(0.39 + (s.tint - 0.5) * 0.08, 0.28 + s.tint * 0.12, 0.42 + s.tint * 0.12);
    canopies.setColorAt(idx, c);
    if (colliders) colliders.push({ x: s.x, z: s.z, r: 0.75 * s.scale });
  });
  scene.add(trunks, canopies);
}
