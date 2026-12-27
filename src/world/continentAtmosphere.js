import * as THREE from 'three';
import { CONTINENTS } from '../data/continents.js';

/**
 * Per-continent grounded architectural landmarks & atmospheric focal pieces:
 * - Continent II (Severograd): Faceted Glacial Crystal Spires + Frostfire Braziers
 * - Continent III (Solntsegrad): Sun-Temple Sandstone Obelisks + Golden Brazier Colonnade
 * - Continent IV (Devil's Isle): Animated Molten Lava Pools + Jagged Basalt Monolith Ring
 * - Continent V (Sky Islands): Marble Sanctuary Colonnade + Celestial Astrolabe Rings
 * Uses InstancedMesh where possible so draw-call overhead stays minimal.
 */
export function buildContinentLandmarks(scene, getTerrainHeight, animatedProps) {
  const dummy = new THREE.Object3D();

  // ------------------------------------------------------------------
  // 1. CONTINENT II (ICE KINGDOM · SEVEROGRAD): Glacial Crystal Spires
  // ------------------------------------------------------------------
  const ice = CONTINENTS.ice.castle;
  const crystalGeo = new THREE.ConeGeometry(1, 1, 6);
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x7fd8f5,
    emissive: 0x165e8a,
    emissiveIntensity: 0.42,
    roughness: 0.18,
    metalness: 0.25,
    flatShading: true
  });
  const iceSpireSpots = [];
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    const rad = 66 + (i % 3) * 14;
    const x = ice.x + Math.cos(a) * rad;
    const z = ice.z + Math.sin(a) * rad;
    const y = getTerrainHeight(x, z);
    // Main spire + 2 tilted flanking crystal shards
    iceSpireSpots.push({ x, y, z, sx: 2.2 + (i % 3) * 0.6, sy: 9.5 + (i % 4) * 3.0, rx: 0.08 * Math.sin(i), rz: 0.08 * Math.cos(i) });
    iceSpireSpots.push({ x: x + 2.1, y: y - 0.5, z: z - 1.4, sx: 1.35, sy: 5.8 + (i % 3) * 1.4, rx: 0.24, rz: -0.22 });
    iceSpireSpots.push({ x: x - 1.9, y: y - 0.5, z: z + 1.6, sx: 1.15, sy: 4.9 + (i % 2) * 1.8, rx: -0.22, rz: 0.25 });
  }
  const iceSpires = new THREE.InstancedMesh(crystalGeo, crystalMat, iceSpireSpots.length);
  iceSpires.castShadow = true;
  iceSpires.receiveShadow = true;
  iceSpireSpots.forEach((s, idx) => {
    dummy.position.set(s.x, s.y + s.sy * 0.42, s.z);
    dummy.rotation.set(s.rx, idx * 0.7, s.rz);
    dummy.scale.set(s.sx, s.sy, s.sx);
    dummy.updateMatrix();
    iceSpires.setMatrixAt(idx, dummy.matrix);
  });
  scene.add(iceSpires);

  // ------------------------------------------------------------------
  // 2. CONTINENT III (GOLDEN EMPIRE · SOLNTSEGRAD): Sun Obelisks
  // ------------------------------------------------------------------
  const gold = CONTINENTS.gold.castle;
  const obeliskShaftGeo = new THREE.CylinderGeometry(0.95, 1.55, 11, 4);
  const sandstoneMat = new THREE.MeshStandardMaterial({
    color: 0xd9a868,
    roughness: 0.78,
    metalness: 0.08,
    flatShading: true
  });
  const giltCapGeo = new THREE.ConeGeometry(1.02, 2.6, 4);
  const giltMat = new THREE.MeshStandardMaterial({
    color: 0xf0c254,
    emissive: 0x996510,
    emissiveIntensity: 0.35,
    roughness: 0.28,
    metalness: 0.78
  });

  // Flanking the road from Golden Port (x=575, z=-20) into Solntsegrad Castle (x=720, z=-40) + radial ring
  const obeliskCoords = [];
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    const rx = THREE.MathUtils.lerp(592, 662, t);
    const rz = THREE.MathUtils.lerp(-22, -34, t);
    obeliskCoords.push([rx, rz - 11], [rx, rz + 11]);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.35;
    obeliskCoords.push([gold.x + Math.cos(a) * 70, gold.z + Math.sin(a) * 70]);
  }
  const obeliskShafts = new THREE.InstancedMesh(obeliskShaftGeo, sandstoneMat, obeliskCoords.length);
  const obeliskCaps = new THREE.InstancedMesh(giltCapGeo, giltMat, obeliskCoords.length);
  obeliskShafts.castShadow = true;
  obeliskShafts.receiveShadow = true;
  obeliskCoords.forEach(([x, z], i) => {
    const y = getTerrainHeight(x, z);
    dummy.position.set(x, y + 4.8, z);
    dummy.rotation.set(0, Math.PI / 4, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    obeliskShafts.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, y + 11.55, z);
    dummy.updateMatrix();
    obeliskCaps.setMatrixAt(i, dummy.matrix);
  });
  scene.add(obeliskShafts, obeliskCaps);

  // ------------------------------------------------------------------
  // 3. CONTINENT IV (DEVIL'S ISLE · HELL): Molten Lava Pools & Basalt Ring
  // ------------------------------------------------------------------
  const devil = CONTINENTS.devil.castle;
  const lavaUniforms = { uTime: { value: 0 } };
  const lavaMat = new THREE.ShaderMaterial({
    uniforms: lavaUniforms,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWp;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWp = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWp;
      void main() {
        vec2 c = vUv * 2.0 - 1.0;
        float r = length(c);
        if (r > 1.0) discard;
        float flow = sin(vWp.x * 0.35 + uTime * 1.4) * cos(vWp.z * 0.35 - uTime * 1.1);
        float crust = smoothstep(-0.35, 0.55, flow + sin(r * 6.0 - uTime * 1.8) * 0.35);
        vec3 darkCrust = vec3(0.16, 0.03, 0.02);
        vec3 hotMagma = vec3(1.65, 0.42, 0.05);
        vec3 core = vec3(2.1, 1.15, 0.22);
        vec3 col = mix(darkCrust, hotMagma, crust);
        col = mix(col, core, smoothstep(0.68, 0.96, crust) * (1.0 - r * 0.5));
        float edge = smoothstep(1.0, 0.72, r);
        gl_FragColor = vec4(col * (0.35 + 0.65 * edge), 1.0);
      }
    `
  });

  const lavaOffsets = [
    [-58, 12, 13], [58, 16, 14], [-42, -52, 12], [44, -48, 13],
    [-26, 62, 11], [28, 64, 10]
  ];
  lavaOffsets.forEach(([ox, oz, rad]) => {
    const lx = devil.x + ox, lz = devil.z + oz;
    const ly = getTerrainHeight(lx, lz);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(rad, 28), lavaMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(lx, ly + 0.14, lz);
    scene.add(pool);
  });
  animatedProps.push((t) => { lavaUniforms.uTime.value = t; });

  // Jagged volcanic basalt monoliths around Devil's Citadel
  const basaltGeo = new THREE.CylinderGeometry(1.1, 2.2, 14, 5);
  const basaltMat = new THREE.MeshStandardMaterial({
    color: 0x221720,
    roughness: 0.88,
    metalness: 0.15,
    flatShading: true
  });
  const basaltSpots = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + 0.15;
    if (Math.abs(Math.sin(a)) > 0.92 && Math.sin(a) > 0) continue; // keep southern approach clear
    const rad = 64 + (i % 2) * 14;
    basaltSpots.push([devil.x + Math.cos(a) * rad, devil.z + Math.sin(a) * rad, a]);
  }
  const basaltRing = new THREE.InstancedMesh(basaltGeo, basaltMat, basaltSpots.length);
  basaltRing.castShadow = true;
  basaltRing.receiveShadow = true;
  basaltSpots.forEach(([x, z, a], i) => {
    const y = getTerrainHeight(x, z);
    const sy = 0.85 + (i % 3) * 0.35;
    dummy.position.set(x, y + 5.6 * sy, z);
    dummy.rotation.set(Math.sin(a) * 0.16, a, -Math.cos(a) * 0.16);
    dummy.scale.set(1, sy, 1);
    dummy.updateMatrix();
    basaltRing.setMatrixAt(i, dummy.matrix);
  });
  scene.add(basaltRing);

  // ------------------------------------------------------------------
  // 4. CONTINENT V (SKY ISLANDS · KINGDOM OF GOD): Marble Colonnade & Astrolabe
  // ------------------------------------------------------------------
  const sky = CONTINENTS.sky;
  const sy = sky.baseY;
  const colGeo = new THREE.CylinderGeometry(0.75, 0.92, 10.5, 10);
  const marbleMat = new THREE.MeshStandardMaterial({ color: 0xf4efe2, roughness: 0.42, metalness: 0.12 });
  const colCount = 14;
  const colonnade = new THREE.InstancedMesh(colGeo, marbleMat, colCount);
  colonnade.castShadow = true;
  colonnade.receiveShadow = true;
  let ci = 0;
  for (let i = 0; i < 16 && ci < colCount; i++) {
    const a = (i / 16) * Math.PI * 2;
    // Leave open passages at the 4 cardinal bridges
    if (Math.abs(Math.cos(a)) > 0.96 || Math.abs(Math.sin(a)) > 0.96) continue;
    const px = sky.cx + Math.cos(a) * 35.5;
    const pz = sky.cz + Math.sin(a) * 35.5;
    dummy.position.set(px, sy + 5.1, pz);
    dummy.rotation.set(0, a, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    colonnade.setMatrixAt(ci++, dummy.matrix);
  }
  colonnade.count = ci;
  scene.add(colonnade);

  // Rotating Celestial Astrolabe Rings crowning the Throne of God
  const astroGroup = new THREE.Group();
  astroGroup.position.set(sky.cx, sy + 16.5, sky.cz);
  const astroMat = new THREE.MeshStandardMaterial({
    color: 0xffe48a,
    emissive: 0xd9a124,
    emissiveIntensity: 0.65,
    roughness: 0.22,
    metalness: 0.85
  });
  const ringA = new THREE.Mesh(new THREE.TorusGeometry(9.5, 0.24, 10, 48), astroMat);
  const ringB = new THREE.Mesh(new THREE.TorusGeometry(7.2, 0.18, 10, 42), astroMat);
  ringB.rotation.x = Math.PI / 3;
  astroGroup.add(ringA, ringB);
  scene.add(astroGroup);
  animatedProps.push((t) => {
    ringA.rotation.y = t * 0.35;
    ringA.rotation.x = Math.sin(t * 0.4) * 0.35;
    ringB.rotation.z = -t * 0.52;
    ringB.rotation.y = t * 0.28;
  });
}
