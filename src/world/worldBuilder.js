import * as THREE from 'three';
import { WORLD_LOCATIONS } from '../data/gameData.js';
import { cloneModelScene } from '../engine/assetLoader.js';

// Smooth stylized terrain height function (flat at Izba, Shrine, and Boss Arena)
export function getTerrainHeight(x, z) {
  const distHut = Math.hypot(x - WORLD_LOCATIONS.hermitHut.x, z - WORLD_LOCATIONS.hermitHut.z);
  const distChapel = Math.hypot(x - WORLD_LOCATIONS.chapel.x, z - WORLD_LOCATIONS.chapel.z);
  const distOutpost = Math.hypot(x - WORLD_LOCATIONS.outpost.x, z - WORLD_LOCATIONS.outpost.z);
  const distPogost = Math.hypot(x - WORLD_LOCATIONS.oldPogost.x, z - WORLD_LOCATIONS.oldPogost.z);
  const distShrine = Math.hypot(x - WORLD_LOCATIONS.ancientShrine.x, z - WORLD_LOCATIONS.ancientShrine.z);
  const distWolfDen = Math.hypot(x - WORLD_LOCATIONS.wolfDen.x, z - WORLD_LOCATIONS.wolfDen.z);
  const distBoss = Math.hypot(x - WORLD_LOCATIONS.bossArena.x, z - WORLD_LOCATIONS.bossArena.z);

  let h =
    Math.sin(x * 0.05) * Math.cos(z * 0.05) * 1.9 +
    Math.sin(x * 0.11 + z * 0.08) * 0.55 +
    Math.cos(x * 0.025 - z * 0.03) * 1.1;

  const flatten = (dist, radius, targetH) => {
    if (dist < radius) {
      const t = Math.max(0, Math.min(1, (dist - radius * 0.52) / (radius * 0.48)));
      const smooth = t * t * (3 - 2 * t);
      h = targetH * (1 - smooth) + h * smooth;
    }
  };
  flatten(distHut, 15, 0.2);
  flatten(distChapel, 14, 0.35);
  flatten(distOutpost, 14, 0.35);
  flatten(distPogost, 15, 0.3);
  flatten(distShrine, 11, 0.45);
  flatten(distWolfDen, 14, 0.35);
  flatten(distBoss, 21, 0.5);

  return h;
}

// Compute distance to main winding dirt trail & branch paths to all 8 zones
function getPathFactor(x, z) {
  let dMain = 999;
  if (z <= 25 && z >= -42) {
    const pathX = Math.sin(z * 0.09) * 3.5;
    dMain = Math.abs(x - pathX);
  }
  const segDist = (ax, az, bx, bz) => {
    const vx = bx - ax, vz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz)));
    return Math.hypot(x - (ax + t * vx), z - (az + t * vz));
  };
  const dChapel = segDist(2, 20, WORLD_LOCATIONS.chapel.x, WORLD_LOCATIONS.chapel.z);
  const dShrine = segDist(-2, -4, WORLD_LOCATIONS.ancientShrine.x, WORLD_LOCATIONS.ancientShrine.z);
  const dWolf = segDist(WORLD_LOCATIONS.ancientShrine.x, WORLD_LOCATIONS.ancientShrine.z, WORLD_LOCATIONS.wolfDen.x, WORLD_LOCATIONS.wolfDen.z);
  const dOutpost = segDist(0, 18, WORLD_LOCATIONS.outpost.x, WORLD_LOCATIONS.outpost.z);
  const dPogost = segDist(WORLD_LOCATIONS.outpost.x, WORLD_LOCATIONS.outpost.z, WORLD_LOCATIONS.oldPogost.x, WORLD_LOCATIONS.oldPogost.z);
  const dHutYard = Math.hypot(x - (WORLD_LOCATIONS.hermitHut.x + 1), z - (WORLD_LOCATIONS.hermitHut.z - 1)) * 0.55;

  const d = Math.min(dMain, dChapel, dShrine, dWolf, dOutpost, dPogost, dHutYard);
  return Math.max(0, Math.min(1, 1 - (d - 2.1) / 2.8));
}

export function buildWorld(scene, textures, models) {
  const animatedProps = [];

  // 1. AION / WOW EPIC TWILIGHT-GOLDEN SKY DOME + GOD-RAY SUN HALO
  const skyGeo = new THREE.SphereGeometry(240, 36, 24);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x0f1733) },
      midColor: { value: new THREE.Color(0x472f59) },
      horizonColor: { value: new THREE.Color(0xe68b45) },
      sunDir: { value: new THREE.Vector3(-0.52, 0.24, -0.82).normalize() }
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vDir = normalize(wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      uniform vec3 sunDir;
      varying vec3 vDir;
      void main() {
        float h = clamp(vDir.y, 0.0, 1.0);
        vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.26, h));
        col = mix(col, topColor, smoothstep(0.22, 0.72, h));
        float sunAmt = max(dot(vDir, sunDir), 0.0);
        // Golden sunset god-ray glow
        col += vec3(1.0, 0.68, 0.30) * pow(sunAmt, 10.0) * 0.65;
        col += vec3(1.0, 0.92, 0.72) * pow(sunAmt, 180.0) * 1.4;
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));

  // Volumetric Drifting Twilight Clouds (Painterly Layered Sprites)
  const cloudGroup = new THREE.Group();
  const cloudPalette = [0xffc387, 0xd98fa6, 0x9b7bb8];
  for (let i = 0; i < 26; i++) {
    const mat = new THREE.SpriteMaterial({
      map: textures.softCloud,
      color: cloudPalette[i % cloudPalette.length],
      transparent: true,
      opacity: 0.28 + (i % 3) * 0.08,
      depthWrite: false
    });
    const sp = new THREE.Sprite(mat);
    const angle = (i / 26) * Math.PI * 2;
    const radius = 75 + (i % 5) * 24;
    sp.position.set(Math.cos(angle) * radius, 34 + (i % 4) * 9, Math.sin(angle) * radius - 18);
    sp.scale.set(44 + (i % 4) * 14, 18 + (i % 3) * 6, 1);
    cloudGroup.add(sp);
  }
  scene.add(cloudGroup);
  animatedProps.push((t) => {
    cloudGroup.rotation.y = t * 0.006;
  });

  // Atmospheric Aion Exponential Fog
  scene.fog = new THREE.FogExp2(0x362740, 0.0082);

  // Stylized WoW/Aion 3-Point Outdoor Lighting (Golden Sunset Key + Cool Sky Bounce + Violet Rim Fill)
  const hemiLight = new THREE.HemisphereLight(0x9bb4ff, 0x3b281c, 0.85);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffc97d, 1.75);
  sunLight.position.set(-60, 48, -82);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 220;
  sunLight.shadow.bias = -0.0005;
  const d = 88;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  scene.add(sunLight);

  // Cool Heroic Rim-Fill Light from opposite side
  const rimLight = new THREE.DirectionalLight(0x7c9aff, 0.55);
  rimLight.position.set(55, 28, 65);
  scene.add(rimLight);

  // 2. REAL SPLAT-MAPPED TERRAIN (Expanded 260x260 world!)
  const terrainGeo = new THREE.PlaneGeometry(260, 260, 150, 150);
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position;
  const splatColors = new Float32Array(posAttr.count * 3);

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const y = getTerrainHeight(x, z);
    posAttr.setY(i, y);

    const wDirt = getPathFactor(x, z);
    const dChapel = Math.hypot(x - WORLD_LOCATIONS.chapel.x, z - WORLD_LOCATIONS.chapel.z);
    const dOutpost = Math.hypot(x - WORLD_LOCATIONS.outpost.x, z - WORLD_LOCATIONS.outpost.z);
    const dPogost = Math.hypot(x - WORLD_LOCATIONS.oldPogost.x, z - WORLD_LOCATIONS.oldPogost.z);
    const dShrine = Math.hypot(x - WORLD_LOCATIONS.ancientShrine.x, z - WORLD_LOCATIONS.ancientShrine.z);
    const dWolfDen = Math.hypot(x - WORLD_LOCATIONS.wolfDen.x, z - WORLD_LOCATIONS.wolfDen.z);
    const dBoss = Math.hypot(x - WORLD_LOCATIONS.bossArena.x, z - WORLD_LOCATIONS.bossArena.z);

    let wStone = 0;
    if (dChapel < 11.0) wStone = Math.max(wStone, Math.min(1, 1 - (dChapel - 7.5) / 3.5));
    if (dOutpost < 10.5) wStone = Math.max(wStone, Math.min(1, 1 - (dOutpost - 7.0) / 3.5));
    if (dPogost < 12.5) wStone = Math.max(wStone, Math.min(1, 1 - (dPogost - 8.5) / 4.0));
    if (dShrine < 9.5) wStone = Math.max(wStone, Math.min(1, 1 - (dShrine - 6.2) / 3.3));
    if (dWolfDen < 10.5) wStone = Math.max(wStone, Math.min(1, 1 - (dWolfDen - 6.8) / 3.7));
    if (dBoss < 19.5) wStone = Math.max(wStone, Math.min(1, 1 - (dBoss - 15.5) / 4.0));

    let wAsh = 0;
    if (dBoss < 12.0) wAsh = Math.min(0.85, Math.max(0, 1 - (dBoss - 4.0) / 8.0));

    // Normalize weights so R=dirt, G=stone, B=ash
    splatColors[i * 3] = wDirt * (1 - wStone);
    splatColors[i * 3 + 1] = wStone * (1 - wAsh * 0.65);
    splatColors[i * 3 + 2] = wAsh;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(splatColors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    roughness: 0.92,
    metalness: 0.04,
    vertexColors: true
  });

  terrainMat.onBeforeCompile = (shader) => {
    shader.uniforms.uGrass = { value: textures.grass };
    shader.uniforms.uDirt = { value: textures.dirt };
    shader.uniforms.uStone = { value: textures.stone };
    shader.uniforms.uAsh = { value: textures.ash };

    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWorldPos;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;'
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform sampler2D uGrass;
        uniform sampler2D uDirt;
        uniform sampler2D uStone;
        uniform sampler2D uAsh;
        varying vec3 vWorldPos;`
      )
      .replace(
        '#include <color_fragment>',
        `
        vec2 uvGrass = vWorldPos.xz * 0.14;
        vec2 uvDetail = vWorldPos.xz * 0.18;
        vec3 colGrass = texture2D(uGrass, uvGrass).rgb;
        vec3 colDirt  = texture2D(uDirt, uvDetail).rgb;
        vec3 colStone = texture2D(uStone, uvDetail * 0.85).rgb;
        vec3 colAsh   = texture2D(uAsh, uvDetail * 0.9).rgb;

        float wDirt  = clamp(vColor.r, 0.0, 1.0);
        float wStone = clamp(vColor.g, 0.0, 1.0);
        float wAsh   = clamp(vColor.b, 0.0, 1.0);
        float wGrass = clamp(1.0 - wDirt - wStone - wAsh, 0.0, 1.0);

        vec3 blended = colGrass * wGrass + colDirt * wDirt + colStone * wStone + colAsh * wAsh;
        // Subtle macro color variation so the landscape feels hand-painted
        float macro = 0.92 + 0.12 * sin(vWorldPos.x * 0.06) * cos(vWorldPos.z * 0.06);
        diffuseColor.rgb = blended * macro;
        `
      );
  };

  const terrain = new THREE.Mesh(terrainGeo, terrainMat);
  terrain.receiveShadow = true;
  scene.add(terrain);

  // 3. LIVING FOREST: 4,200+ CROSSED WIND-SWAYING GRASS TUFTS (Full from every angle!)
  const makeCrossedTuftGeo = () => {
    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];
    let vOffset = 0;
    const angles = [0, Math.PI / 3, (2 * Math.PI) / 3];
    for (const ang of angles) {
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const w = 0.24;
      const h = 0.92;
      const pts = [
        [-w * ca, 0, -w * sa],
        [w * ca, 0, w * sa],
        [-w * 0.5 * ca, h * 0.55, -w * 0.5 * sa + 0.06],
        [w * 0.5 * ca, h * 0.55, w * 0.5 * sa + 0.06],
        [0, h, 0.16]
      ];
      pts.forEach((p, idx) => {
        positions.push(p[0], p[1], p[2]);
        normals.push(0, 1, 0);
        uvs.push(idx % 2, p[1] / h);
      });
      indices.push(
        vOffset + 0, vOffset + 1, vOffset + 2,
        vOffset + 1, vOffset + 3, vOffset + 2,
        vOffset + 2, vOffset + 3, vOffset + 4
      );
      vOffset += 5;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    return geo;
  };
  const grassBladeGeo = makeCrossedTuftGeo();

  const grassUniforms = { uTime: { value: 0 } };
  const grassMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.85,
    side: THREE.DoubleSide
  });
  grassMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = grassUniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nvarying float vBladeH;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vBladeH = clamp(position.y / 0.95, 0.0, 1.0);
        vec4 instWorld = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float sway = sin(uTime * 2.1 + instWorld.x * 0.35 + instWorld.z * 0.28) * 0.22 * vBladeH * vBladeH;
        transformed.x += sway;
        transformed.z += sway * 0.6;`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vBladeH;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 baseCol = vec3(0.10, 0.22, 0.09);
        vec3 tipCol  = vec3(0.38, 0.56, 0.22);
        diffuseColor.rgb *= mix(baseCol, tipCol, vBladeH);`
      );
  };

  const grassCount = 4200;
  const grassInst = new THREE.InstancedMesh(grassBladeGeo, grassMat, grassCount);
  grassInst.receiveShadow = true;

  let seed = 4242;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const dummy = new THREE.Object3D();
  let placed = 0;
  for (let attempts = 0; attempts < 9000 && placed < grassCount; attempts++) {
    const x = (rand() - 0.5) * 145;
    const z = -75 + rand() * 115;
    if (getPathFactor(x, z) > 0.25) continue;
    if (Math.hypot(x - WORLD_LOCATIONS.ancientShrine.x, z - WORLD_LOCATIONS.ancientShrine.z) < 8.5) continue;
    if (Math.hypot(x - WORLD_LOCATIONS.bossArena.x, z - WORLD_LOCATIONS.bossArena.z) < 19.5) continue;
    if (Math.hypot(x - (WORLD_LOCATIONS.hermitHut.x - 6), z - (WORLD_LOCATIONS.hermitHut.z + 4)) < 6.5) continue;

    const y = getTerrainHeight(x, z);
    dummy.position.set(x, y - 0.05, z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    const sc = 0.7 + rand() * 0.9;
    dummy.scale.set(sc, sc * (0.8 + rand() * 0.5), sc);
    dummy.updateMatrix();
    grassInst.setMatrixAt(placed, dummy.matrix);
    placed++;
  }
  grassInst.count = placed;
  grassInst.instanceMatrix.needsUpdate = true;
  scene.add(grassInst);
  animatedProps.push((t) => {
    grassUniforms.uTime.value = t;
  });

  // 4. HERMIT'S AUTHENTIC SLAVIC IZBA (Blender GLB) + Chimney Smoke + Warm Campfire
  const hx = WORLD_LOCATIONS.hermitHut.x - 6.5;
  const hz = WORLD_LOCATIONS.hermitHut.z + 4.5;
  const hy = getTerrainHeight(hx, hz);
  const izbaModel = cloneModelScene(models.izba);
  if (izbaModel) {
    izbaModel.position.set(hx, hy - 0.05, hz);
    izbaModel.rotation.y = 0.48;
    scene.add(izbaModel);
  }
  // Warm cottage window light + Pro KayKit Medieval Props (Barrels, Gold Chest, Lit Torches)
  const hutGlow = new THREE.PointLight(0xffb554, 4.0, 18);
  hutGlow.position.set(hx + 2.5, hy + 3.2, hz + 3.2);
  scene.add(hutGlow);

  const addProp = (modelKey, x, z, rotY = 0, scale = 1.0) => {
    const m = cloneModelScene(models[modelKey]);
    if (!m) return;
    m.position.set(x, getTerrainHeight(x, z) - 0.04, z);
    m.rotation.y = rotY;
    m.scale.setScalar(scale);
    scene.add(m);
  };
  addProp('barrel', hx + 4.4, hz + 1.8, 0.4, 1.15);
  addProp('barrel', hx + 5.1, hz + 0.9, 1.2, 0.95);
  addProp('chest_gold', WORLD_LOCATIONS.ancientShrine.x + 3.8, WORLD_LOCATIONS.ancientShrine.z + 3.5, -0.7, 1.15);
  addProp('torch_lit', WORLD_LOCATIONS.hermitHut.x - 2.6, WORLD_LOCATIONS.hermitHut.z - 1.2, 0.2, 1.15);
  addProp('torch_lit', WORLD_LOCATIONS.ancientShrine.x - 4.8, WORLD_LOCATIONS.ancientShrine.z + 2.5, 0.8, 1.25);
  addProp('torch_lit', WORLD_LOCATIONS.bossArena.x - 8.5, WORLD_LOCATIONS.bossArena.z + 11.5, 0.3, 1.4);
  addProp('torch_lit', WORLD_LOCATIONS.bossArena.x + 8.5, WORLD_LOCATIONS.bossArena.z + 11.5, -0.3, 1.4);
  addProp('banner_red', WORLD_LOCATIONS.bossArena.x - 12.2, WORLD_LOCATIONS.bossArena.z + 7.5, 0.7, 1.5);
  addProp('banner_red', WORLD_LOCATIONS.bossArena.x + 12.2, WORLD_LOCATIONS.bossArena.z + 7.5, -0.7, 1.5);

  // Animated Rising Chimney Smoke
  const smokePuffs = [];
  for (let i = 0; i < 8; i++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: textures.softCloud,
        color: 0xd9cfc4,
        transparent: true,
        opacity: 0.35,
        depthWrite: false
      })
    );
    sp.position.set(hx + 1.4, hy + 7.8 + i * 1.1, hz - 0.5);
    scene.add(sp);
    smokePuffs.push({ sprite: sp, phase: i / 8 });
  }
  animatedProps.push((t) => {
    smokePuffs.forEach((p) => {
      const cycle = (t * 0.22 + p.phase) % 1;
      p.sprite.position.set(
        hx + 1.4 + Math.sin(t + p.phase * 6) * 0.6 + cycle * 1.8,
        hy + 7.6 + cycle * 7.5,
        hz - 0.5 + cycle * 0.8
      );
      const s = 1.2 + cycle * 3.8;
      p.sprite.scale.set(s, s, 1);
      p.sprite.material.opacity = Math.sin(cycle * Math.PI) * 0.32;
    });
  });

  // Campfire next to Hermit
  const fireX = WORLD_LOCATIONS.hermitHut.x + 2.2;
  const fireZ = WORLD_LOCATIONS.hermitHut.z - 0.5;
  const fireY = getTerrainHeight(fireX, fireZ);
  const fireRing = new THREE.Group();
  fireRing.position.set(fireX, fireY, fireZ);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.3, 1),
      new THREE.MeshStandardMaterial({ color: 0x4c4a52, roughness: 0.9 })
    );
    rock.position.set(Math.cos(a) * 0.95, 0.12, Math.sin(a) * 0.95);
    fireRing.add(rock);
  }
  const flameCore = new THREE.Mesh(
    new THREE.ConeGeometry(0.45, 1.4, 8),
    new THREE.MeshBasicMaterial({ color: 0xffaa33 })
  );
  flameCore.position.y = 0.65;
  fireRing.add(flameCore);

  const fireLight = new THREE.PointLight(0xff8429, 6.5, 22);
  fireLight.position.y = 1.8;
  fireRing.add(fireLight);
  scene.add(fireRing);
  animatedProps.push((t) => {
    flameCore.scale.y = 0.88 + Math.sin(t * 14) * 0.2;
    flameCore.scale.x = 0.92 + Math.cos(t * 11) * 0.12;
    fireLight.intensity = 6.0 + Math.sin(t * 12) * 0.9;
  });

  // 5. ANCIENT SLAVIC SHRINE (Blender Carved Glowing Rune Pillars)
  const sx = WORLD_LOCATIONS.ancientShrine.x;
  const sz = WORLD_LOCATIONS.ancientShrine.z;
  const sy = getTerrainHeight(sx, sz);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const px = sx + Math.cos(a) * 6.5;
    const pz = sz + Math.sin(a) * 6.5;
    const pillar = cloneModelScene(models.shrine_pillar);
    if (pillar) {
      pillar.position.set(px, getTerrainHeight(px, pz) - 0.1, pz);
      pillar.scale.setScalar(0.85 + (i % 2) * 0.2);
      pillar.rotation.y = a;
      scene.add(pillar);
    }
  }
  const shrineLight = new THREE.PointLight(0x4be8ff, 6.0, 26);
  shrineLight.position.set(sx, sy + 3.5, sz);
  scene.add(shrineLight);

  // 6. BOSS ARENA (Sanctuary of the Rift — Carved Pillars + Swirling Nav' Portal)
  const bx = WORLD_LOCATIONS.bossArena.x;
  const bz = WORLD_LOCATIONS.bossArena.z;
  const by = getTerrainHeight(bx, bz);

  // Glowing carved rune ring on arena floor
  const arenaRuneRing = new THREE.Mesh(
    new THREE.RingGeometry(12.2, 12.75, 48),
    new THREE.MeshBasicMaterial({ color: 0xff5a22, side: THREE.DoubleSide, transparent: true, opacity: 0.72 })
  );
  arenaRuneRing.rotation.x = -Math.PI / 2;
  arenaRuneRing.position.set(bx, by + 0.08, bz);
  scene.add(arenaRuneRing);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    const px = bx + Math.cos(a) * 16.8;
    const pz = bz + Math.sin(a) * 16.8;
    const col = cloneModelScene(models.shrine_pillar);
    if (col) {
      col.position.set(px, getTerrainHeight(px, pz) - 0.1, pz);
      col.scale.setScalar(i % 2 === 0 ? 1.45 : 1.05);
      col.rotation.y = a;
      scene.add(col);
    }
  }

  // Epic Blooming Nav' Rift Portal behind Boss
  const riftGroup = new THREE.Group();
  riftGroup.position.set(bx, by + 5.6, bz - 14.5);
  const riftRingOuter = new THREE.Mesh(
    new THREE.TorusGeometry(4.8, 0.38, 14, 40),
    new THREE.MeshBasicMaterial({ color: 0xd93dff })
  );
  const riftRingInner = new THREE.Mesh(
    new THREE.TorusGeometry(3.6, 0.18, 10, 32),
    new THREE.MeshBasicMaterial({ color: 0xff6229 })
  );
  const riftCore = new THREE.Mesh(
    new THREE.CircleGeometry(4.3, 28),
    new THREE.MeshBasicMaterial({ color: 0x260630, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
  );
  riftGroup.add(riftRingOuter, riftRingInner, riftCore);
  scene.add(riftGroup);

  const riftLight = new THREE.PointLight(0xd13dff, 8.5, 40);
  riftLight.position.set(bx, by + 6.0, bz - 12);
  scene.add(riftLight);

  animatedProps.push((t) => {
    riftRingOuter.rotation.z = t * 0.7;
    riftRingInner.rotation.z = -t * 1.25;
    riftCore.scale.setScalar(0.95 + Math.sin(t * 3.5) * 0.06);
  });

  // 7. BLENDER STYLIZED FOREST (Pine & Autumn Birch Trees + Mossy Boulders)
  const isClearForProp = (x, z) => {
    if (getPathFactor(x, z) > 0.12) return false;
    if (Math.hypot(x - WORLD_LOCATIONS.hermitHut.x, z - WORLD_LOCATIONS.hermitHut.z) < 13.5) return false;
    if (Math.hypot(x - WORLD_LOCATIONS.chapel.x, z - WORLD_LOCATIONS.chapel.z) < 14.5) return false;
    if (Math.hypot(x - WORLD_LOCATIONS.outpost.x, z - WORLD_LOCATIONS.outpost.z) < 14.5) return false;
    if (Math.hypot(x - WORLD_LOCATIONS.oldPogost.x, z - WORLD_LOCATIONS.oldPogost.z) < 15.5) return false;
    if (Math.hypot(x - WORLD_LOCATIONS.ancientShrine.x, z - WORLD_LOCATIONS.ancientShrine.z) < 11.5) return false;
    if (Math.hypot(x - WORLD_LOCATIONS.wolfDen.x, z - WORLD_LOCATIONS.wolfDen.z) < 14.5) return false;
    if (Math.hypot(x - WORLD_LOCATIONS.bossArena.x, z - WORLD_LOCATIONS.bossArena.z) < 22) return false;
    return true;
  };

  for (let i = 0; i < 115; i++) {
    const x = (rand() - 0.5) * 145;
    const z = -78 + rand() * 122;
    if (!isClearForProp(x, z)) continue;

    const isBirch = rand() > 0.68;
    const tree = cloneModelScene(isBirch ? models.tree_birch : models.tree_pine);
    if (!tree) continue;
    const sc = 0.85 + rand() * 0.72;
    tree.position.set(x, getTerrainHeight(x, z) - 0.15, z);
    tree.rotation.y = rand() * Math.PI * 2;
    tree.scale.setScalar(sc);
    scene.add(tree);
  }

  for (let i = 0; i < 36; i++) {
    const x = (rand() - 0.5) * 128;
    const z = -72 + rand() * 112;
    if (!isClearForProp(x, z)) continue;
    const rock = cloneModelScene(models.rock_mossy);
    if (!rock) continue;
    const sc = 0.75 + rand() * 1.3;
    rock.position.set(x, getTerrainHeight(x, z) - 0.1, z);
    rock.rotation.y = rand() * Math.PI * 2;
    rock.scale.set(sc, sc * (0.75 + rand() * 0.45), sc);
    scene.add(rock);
  }

  // 8. LOW DRIFTING FOREST MIST + GOLDEN FIREFLIES & RIFT EMBERS
  const mistPuffs = [];
  for (let i = 0; i < 18; i++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: textures.softCloud,
        color: 0x9aa8cc,
        transparent: true,
        opacity: 0.14,
        depthWrite: false
      })
    );
    const mx = (rand() - 0.5) * 90;
    const mz = -55 + rand() * 85;
    sp.position.set(mx, getTerrainHeight(mx, mz) + 1.8, mz);
    sp.scale.set(18 + rand() * 12, 6 + rand() * 4, 1);
    scene.add(sp);
    mistPuffs.push({ sprite: sp, baseX: mx, phase: rand() * 6 });
  }
  animatedProps.push((t) => {
    mistPuffs.forEach((m) => {
      m.sprite.position.x = m.baseX + Math.sin(t * 0.25 + m.phase) * 4.5;
    });
  });

  // Glowing Golden Fireflies & Embers
  const sporeCount = 320;
  const sporePos = new Float32Array(sporeCount * 3);
  for (let i = 0; i < sporeCount; i++) {
    sporePos[i * 3] = (Math.random() - 0.5) * 115;
    sporePos[i * 3 + 1] = 1.2 + Math.random() * 11;
    sporePos[i * 3 + 2] = -70 + Math.random() * 105;
  }
  const sporeGeo = new THREE.BufferGeometry();
  sporeGeo.setAttribute('position', new THREE.BufferAttribute(sporePos, 3));
  const sporeMat = new THREE.PointsMaterial({
    map: textures.glowDot,
    color: 0xffd27d,
    size: 0.55,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const spores = new THREE.Points(sporeGeo, sporeMat);
  scene.add(spores);
  animatedProps.push((t) => {
    spores.position.y = Math.sin(t * 0.7) * 0.65;
    spores.rotation.y = t * 0.014;
  });

  // 9. EPIC DISTANT MOUNTAIN RANGE SILHOUETTE (Endless WoW/Aion Horizon!)
  const mtnGroup = new THREE.Group();
  const mtnMat = new THREE.MeshStandardMaterial({
    color: 0x262138,
    roughness: 0.95,
    metalness: 0.05
  });
  for (let i = 0; i < 28; i++) {
    const ang = (i / 28) * Math.PI * 2;
    const dist = 128 + (i % 3) * 14;
    const h = 34 + ((i * 19) % 32);
    const r = 24 + ((i * 11) % 16);
    const peak = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), mtnMat);
    peak.position.set(Math.cos(ang) * dist, h * 0.42 - 4, Math.sin(ang) * dist - 16);
    peak.rotation.y = i * 0.7;
    mtnGroup.add(peak);
  }
  scene.add(mtnGroup);

  // 10. SLAVIC WOODEN ROAD LANTERN POSTS ALONG THE TRAIL (Environmental Storytelling!)
  const lanternCoords = [
    { x: 4.5, z: 14, rot: -1.4 },
    { x: -5.2, z: 4, rot: 1.4 },
    { x: 4.8, z: -9, rot: -1.6 },
    { x: 13.5, z: -13.5, rot: 0.6 },
    { x: -5.4, z: -24, rot: 1.5 },
    { x: 5.4, z: -34, rot: -1.5 }
  ];
  lanternCoords.forEach((lc) => {
    const post = cloneModelScene(models.lantern_post);
    if (!post) return;
    const py = getTerrainHeight(lc.x, lc.z);
    post.position.set(lc.x, py - 0.05, lc.z);
    post.rotation.y = lc.rot;
    scene.add(post);

    const pLight = new THREE.PointLight(0xffaa44, 4.2, 16);
    pLight.position.set(lc.x, py + 3.2, lc.z);
    scene.add(pLight);
  });

  // 11. SHIMMERING SPIRIT POND NEAR ANCIENT SHRINE
  const pondX = WORLD_LOCATIONS.ancientShrine.x - 10;
  const pondZ = WORLD_LOCATIONS.ancientShrine.z + 9;
  const pondY = getTerrainHeight(pondX, pondZ) + 0.15;
  const waterUniforms = { uTime: { value: 0 } };
  const pondMat = new THREE.ShaderMaterial({
    transparent: true,
    uniforms: waterUniforms,
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        p.z += sin(p.x * 1.4 + uTime * 2.2) * 0.06 + cos(p.y * 1.6 - uTime * 1.8) * 0.05;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        float dist = length(vUv - 0.5) * 2.0;
        float ripple = sin(dist * 14.0 - uTime * 3.0) * 0.5 + 0.5;
        vec3 deep = vec3(0.08, 0.28, 0.42);
        vec3 gleam = vec3(0.42, 0.85, 0.95);
        vec3 col = mix(deep, gleam, ripple * 0.35 + (1.0 - dist) * 0.25);
        float alpha = smoothstep(1.0, 0.72, dist) * 0.84;
        gl_FragColor = vec4(col, alpha);
      }
    `
  });
  const pond = new THREE.Mesh(new THREE.CircleGeometry(7.2, 32), pondMat);
  pond.rotation.x = -Math.PI / 2;
  pond.position.set(pondX, pondY, pondZ);
  scene.add(pond);
  animatedProps.push((t) => {
    waterUniforms.uTime.value = t;
  });

  // 12. GLOWING FOREST MUSHROOMS & WILDFLOWERS (InstancedMesh)
  const mushGeo = new THREE.ConeGeometry(0.18, 0.28, 7);
  mushGeo.translate(0, 0.18, 0);
  const mushMat = new THREE.MeshBasicMaterial({ color: 0x55f0ff });
  const mushInst = new THREE.InstancedMesh(mushGeo, mushMat, 65);
  let mPlaced = 0;
  for (let i = 0; i < 160 && mPlaced < 65; i++) {
    const x = (rand() - 0.5) * 95;
    const z = -60 + rand() * 88;
    if (getPathFactor(x, z) > 0.2) continue;
    const y = getTerrainHeight(x, z);
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.setScalar(0.6 + rand() * 0.9);
    dummy.updateMatrix();
    mushInst.setMatrixAt(mPlaced++, dummy.matrix);
  }
  mushInst.count = mPlaced;
  mushInst.instanceMatrix.needsUpdate = true;
  scene.add(mushInst);

  // 13. NEW ZONE 1: FORGOTTEN OUTPOST & BLACKSMITH FORGE (West)
  const ox = WORLD_LOCATIONS.outpost.x;
  const oz = WORLD_LOCATIONS.outpost.z;
  const oy = getTerrainHeight(ox, oz);
  addProp('smith_table', ox - 3.2, oz - 2.2, 0.35, 1.35);
  addProp('banner_blue', ox - 6.5, oz + 2.5, 0.8, 1.4);
  addProp('banner_blue', ox + 5.5, oz - 4.2, -0.8, 1.4);
  addProp('barrel', ox - 5.2, oz - 1.5, 0.5, 1.15);
  addProp('torch_lit', ox - 2.2, oz - 3.8, 0.2, 1.3);
  addProp('torch_lit', ox + 3.4, oz + 2.8, -0.4, 1.3);
  const forgeLight = new THREE.PointLight(0xff8c2b, 6.5, 22);
  forgeLight.position.set(ox - 2.5, oy + 3.2, oz - 2.0);
  scene.add(forgeLight);

  // 14. NEW ZONE 2: OLD POGOST / ANCIENT RUINS (North-West, guarded by Elite Knight!)
  const px0 = WORLD_LOCATIONS.oldPogost.x;
  const pz0 = WORLD_LOCATIONS.oldPogost.z;
  const py0 = getTerrainHeight(px0, pz0);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    addProp(i % 2 === 0 ? 'ruin_arch' : 'shrine_pillar', px0 + Math.cos(a) * 10.5, pz0 + Math.sin(a) * 10.5, a + Math.PI / 2, 1.25);
  }
  const pogostLight = new THREE.PointLight(0x9b4dff, 6.0, 26);
  pogostLight.position.set(px0, py0 + 4.0, pz0);
  scene.add(pogostLight);

  // 15. NEW ZONE 3: ABANDONED CHAPEL (South-East — where the Hero wrote the Bible!)
  const cx0 = WORLD_LOCATIONS.chapel.x;
  const cz0 = WORLD_LOCATIONS.chapel.z;
  const cy0 = getTerrainHeight(cx0, cz0);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    addProp('ruin_arch', cx0 + Math.cos(a) * 8.2, cz0 + Math.sin(a) * 8.2, a + Math.PI / 2, 1.3);
  }
  addProp('torch_lit', cx0 - 4.5, cz0 + 3.5, 0.2, 1.25);
  addProp('torch_lit', cx0 + 4.5, cz0 + 3.5, -0.2, 1.25);
  addProp('smith_table', cx0, cz0 - 2.5, 0, 1.15); // Chapel Altar Table
  const chapelLight = new THREE.PointLight(0xffe082, 6.2, 24);
  chapelLight.position.set(cx0, cy0 + 3.5, cz0 - 1.5);
  scene.add(chapelLight);

  // Floating Golden Collectible BIBLE PAGE I right over the Chapel Altar!
  const page1Group = new THREE.Group();
  page1Group.position.set(cx0, cy0 + 2.1, cz0 - 2.5);
  const pageMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.72, 0.04),
    new THREE.MeshBasicMaterial({ color: 0xfff0a0 })
  );
  const pageRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.65, 0.04, 8, 24),
    new THREE.MeshBasicMaterial({ color: 0xffc844 })
  );
  page1Group.add(pageMesh, pageRing);
  scene.add(page1Group);
  const chapelPagePickup = {
    pageId: 1,
    pos: new THREE.Vector3(cx0, cy0, cz0 - 2.5),
    group: page1Group,
    collected: false
  };
  animatedProps.push((t) => {
    if (!chapelPagePickup.collected) {
      page1Group.position.y = cy0 + 2.1 + Math.sin(t * 3.0) * 0.18;
      page1Group.rotation.y = t * 1.4;
    }
  });

  // 16. NEW ZONE 4: WOLF'S DEN / DARK THICKET (North-East — Marauder Leader Camp!)
  const wx0 = WORLD_LOCATIONS.wolfDen.x;
  const wz0 = WORLD_LOCATIONS.wolfDen.z;
  const wy0 = getTerrainHeight(wx0, wz0);
  addProp('banner_red', wx0 - 7.5, wz0 + 3.5, 0.6, 1.45);
  addProp('banner_red', wx0 + 7.5, wz0 - 3.5, -0.6, 1.45);
  addProp('torch_lit', wx0 - 5.2, wz0 - 4.5, 0.4, 1.3);
  addProp('barrel', wx0 + 4.8, wz0 + 4.2, 0.8, 1.2);
  const wolfDenLight = new THREE.PointLight(0xff4d29, 5.5, 22);
  wolfDenLight.position.set(wx0, wy0 + 3.2, wz0);
  scene.add(wolfDenLight);

  // 17. INTERACTIVE LOOT CHESTS (Press E to open for Gold, Potions & Rare Gear!)
  const chestConfigs = [
    { id: 'chest_outpost', x: ox + 5.2, z: oz + 3.4, gold: 45, potions: 2, item: null, label: 'Сундук Острога' },
    { id: 'chest_shrine', x: WORLD_LOCATIONS.ancientShrine.x + 3.8, z: WORLD_LOCATIONS.ancientShrine.z + 3.5, gold: 55, potions: 2, item: 'perun_seal', label: 'Сундук Капища' },
    { id: 'chest_pogost', x: px0 - 3.5, z: pz0 - 4.2, gold: 85, potions: 3, item: 'guard_mantle', label: 'Сундук Старого Погоста' },
    { id: 'chest_wolfden', x: wx0 + 5.5, z: wz0 - 5.0, gold: 95, potions: 3, item: 'dawn_blade', label: 'Сундук Волчьей Чащи' }
  ];
  const chests = [];
  chestConfigs.forEach((cfg) => {
    const mesh = cloneModelScene(models.chest_gold);
    if (!mesh) return;
    const cy = getTerrainHeight(cfg.x, cfg.z);
    mesh.position.set(cfg.x, cy - 0.04, cfg.z);
    mesh.scale.setScalar(1.2);
    scene.add(mesh);

    const glow = new THREE.PointLight(0xffd24d, 3.2, 9);
    glow.position.set(cfg.x, cy + 1.4, cfg.z);
    scene.add(glow);

    chests.push({ ...cfg, pos: new THREE.Vector3(cfg.x, cy, cfg.z), mesh, glow, opened: false });
  });

  return { animatedProps, riftLight, chests, chapelPagePickup };
}
