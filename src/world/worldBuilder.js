import * as THREE from 'three';
import { WORLD_LOCATIONS } from '../data/gameData.js';

// Smooth stylized terrain height function (flat at hut, shrine, and boss arena)
export function getTerrainHeight(x, z) {
  const distHut = Math.hypot(x - WORLD_LOCATIONS.hermitHut.x, z - WORLD_LOCATIONS.hermitHut.z);
  const distShrine = Math.hypot(x - WORLD_LOCATIONS.ancientShrine.x, z - WORLD_LOCATIONS.ancientShrine.z);
  const distBoss = Math.hypot(x - WORLD_LOCATIONS.bossArena.x, z - WORLD_LOCATIONS.bossArena.z);

  let h = Math.sin(x * 0.055) * Math.cos(z * 0.055) * 1.6 + Math.sin(x * 0.12 + z * 0.09) * 0.45;

  // Flatten key landmarks smoothly
  const flatten = (dist, radius, targetH) => {
    if (dist < radius) {
      const t = Math.max(0, Math.min(1, (dist - radius * 0.55) / (radius * 0.45)));
      const smooth = t * t * (3 - 2 * t);
      h = targetH * (1 - smooth) + h * smooth;
    }
  };
  flatten(distHut, 14, 0.2);
  flatten(distShrine, 11, 0.4);
  flatten(distBoss, 20, 0.5);

  return h;
}

export function buildWorld(scene, textures) {
  const animatedProps = [];

  // 1. Stylized Aion/WoW Twilight-Golden Sky Dome
  const skyGeo = new THREE.SphereGeometry(220, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x161c3a) },
      midColor: { value: new THREE.Color(0x4b335c) },
      horizonColor: { value: new THREE.Color(0xd98448) }
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.28, h));
        col = mix(col, topColor, smoothstep(0.24, 0.75, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));

  // Glowing sunset sun orb on the horizon
  const sunOrb = new THREE.Mesh(
    new THREE.SphereGeometry(12, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0xffc670 })
  );
  sunOrb.position.set(-95, 36, -120);
  scene.add(sunOrb);

  // Atmospheric WoW/Aion exponential fog
  scene.fog = new THREE.FogExp2(0x3a2c44, 0.0095);

  // Lighting (warm golden directional sun + cool twilight hemisphere)
  const hemiLight = new THREE.HemisphereLight(0xa3b8ff, 0x3b2c1e, 0.95);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xffcf87, 1.45);
  dirLight.position.set(-55, 65, -45);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.set(2048, 2048);
  dirLight.shadow.camera.near = 5;
  dirLight.shadow.camera.far = 200;
  const d = 80;
  dirLight.shadow.camera.left = -d;
  dirLight.shadow.camera.right = d;
  dirLight.shadow.camera.top = d;
  dirLight.shadow.camera.bottom = -d;
  scene.add(dirLight);

  // 2. Sculpted Terrain Mesh
  const terrainGeo = new THREE.PlaneGeometry(200, 200, 96, 96);
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    posAttr.setY(i, getTerrainHeight(x, z));
  }
  terrainGeo.computeVertexNormals();
  const terrainMat = new THREE.MeshStandardMaterial({
    map: textures.grass,
    roughness: 0.92,
    metalness: 0.04
  });
  const terrain = new THREE.Mesh(terrainGeo, terrainMat);
  terrain.receiveShadow = true;
  scene.add(terrain);

  // 3. Winding Dirt / Stone Path connecting Hut -> Clearing -> Boss Arena & Shrine
  const addPathStep = (x, z, radius = 2.6) => {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius * 1.1, 0.14, 10),
      new THREE.MeshStandardMaterial({ color: 0x6e583e, roughness: 0.95 })
    );
    mesh.position.set(x, getTerrainHeight(x, z) + 0.02, z);
    mesh.receiveShadow = true;
    scene.add(mesh);
  };
  for (let z = 20; z >= -34; z -= 3.2) {
    const x = Math.sin(z * 0.09) * 3.5;
    addPathStep(x, z, 2.3 + Math.random() * 0.4);
  }
  // Branch path to Ancient Shrine
  for (let t = 0; t <= 1; t += 0.12) {
    const x = -2 + t * 24;
    const z = -4 - t * 14;
    addPathStep(x, z, 2.0);
  }

  // 4. Hermit's Slavic Izba (Wooden Hut) + Warm Campfire
  const hutGroup = new THREE.Group();
  const hx = WORLD_LOCATIONS.hermitHut.x - 6;
  const hz = WORLD_LOCATIONS.hermitHut.z + 4;
  hutGroup.position.set(hx, getTerrainHeight(hx, hz), hz);
  hutGroup.rotation.y = 0.45;

  const walls = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 4.2, 6.2),
    new THREE.MeshStandardMaterial({ map: textures.wood, roughness: 0.85 })
  );
  walls.position.y = 2.1;
  walls.castShadow = true;
  walls.receiveShadow = true;
  hutGroup.add(walls);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(5.8, 3.6, 4),
    new THREE.MeshStandardMaterial({ color: 0x452718, roughness: 0.9 })
  );
  roof.position.y = 5.9;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  hutGroup.add(roof);

  // Glowing warm cottage window
  const winMat = new THREE.MeshBasicMaterial({ color: 0xffcc66 });
  const win1 = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), winMat);
  win1.position.set(0, 2.3, 3.12);
  hutGroup.add(win1);

  const door = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 2.5, 0.2),
    new THREE.MeshStandardMaterial({ color: 0x2e1a0f })
  );
  door.position.set(2.1, 1.25, 3.1);
  hutGroup.add(door);
  scene.add(hutGroup);

  // Campfire next to Hermit
  const fireX = WORLD_LOCATIONS.hermitHut.x + 2.2;
  const fireZ = WORLD_LOCATIONS.hermitHut.z - 0.5;
  const fireY = getTerrainHeight(fireX, fireZ);
  const fireRing = new THREE.Group();
  fireRing.position.set(fireX, fireY, fireZ);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.32, 0),
      new THREE.MeshStandardMaterial({ color: 0x5c5b63, roughness: 0.9 })
    );
    rock.position.set(Math.cos(a) * 0.9, 0.15, Math.sin(a) * 0.9);
    fireRing.add(rock);
  }
  const flameMesh = new THREE.Mesh(
    new THREE.ConeGeometry(0.5, 1.35, 7),
    new THREE.MeshBasicMaterial({ color: 0xff8822 })
  );
  flameMesh.position.y = 0.7;
  fireRing.add(flameMesh);

  const fireLight = new THREE.PointLight(0xff8c33, 4.5, 18);
  fireLight.position.y = 1.6;
  fireRing.add(fireLight);
  scene.add(fireRing);
  animatedProps.push((t) => {
    flameMesh.scale.y = 0.9 + Math.sin(t * 14) * 0.18;
    flameMesh.scale.x = 0.95 + Math.cos(t * 11) * 0.1;
    fireLight.intensity = 4.2 + Math.sin(t * 12) * 0.6;
  });

  // 5. Ancient Slavic Shrine (Kapishche — Moral Choice Landmark)
  const sx = WORLD_LOCATIONS.ancientShrine.x;
  const sz = WORLD_LOCATIONS.ancientShrine.z;
  const sy = getTerrainHeight(sx, sz);
  const shrineGroup = new THREE.Group();
  shrineGroup.position.set(sx, sy, sz);

  const shrineFloor = new THREE.Mesh(
    new THREE.CylinderGeometry(7.2, 7.8, 0.35, 16),
    new THREE.MeshStandardMaterial({ map: textures.stone, roughness: 0.85 })
  );
  shrineFloor.receiveShadow = true;
  shrineGroup.add(shrineFloor);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.72, 4.5 + (i % 2) * 1.1, 7),
      new THREE.MeshStandardMaterial({ map: textures.stone, roughness: 0.85 })
    );
    pillar.position.set(Math.cos(a) * 6.2, 2.2, Math.sin(a) * 6.2);
    pillar.castShadow = true;
    shrineGroup.add(pillar);
  }
  const shrineLight = new THREE.PointLight(0x55e6ff, 4.0, 22);
  shrineLight.position.y = 3.2;
  shrineGroup.add(shrineLight);
  scene.add(shrineGroup);

  // 6. Boss Arena (Sanctuary of the Rift — North)
  const bx = WORLD_LOCATIONS.bossArena.x;
  const bz = WORLD_LOCATIONS.bossArena.z;
  const by = getTerrainHeight(bx, bz);
  const arenaGroup = new THREE.Group();
  arenaGroup.position.set(bx, by, bz);

  const arenaFloor = new THREE.Mesh(
    new THREE.CylinderGeometry(17.5, 18.5, 0.45, 28),
    new THREE.MeshStandardMaterial({ map: textures.stone, roughness: 0.8 })
  );
  arenaFloor.receiveShadow = true;
  arenaGroup.add(arenaFloor);

  // Glowing carved rune ring on boss arena floor
  const arenaRuneRing = new THREE.Mesh(
    new THREE.RingGeometry(11.5, 12.1, 40),
    new THREE.MeshBasicMaterial({ color: 0xd94b27, side: THREE.DoubleSide, transparent: true, opacity: 0.55 })
  );
  arenaRuneRing.rotation.x = -Math.PI / 2;
  arenaRuneRing.position.y = 0.26;
  arenaGroup.add(arenaRuneRing);

  // 8 Epic Ruined Pillars around the Boss Arena
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    const h = i % 2 === 0 ? 7.5 : 5.2;
    const col = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 0.95, h, 8),
      new THREE.MeshStandardMaterial({ map: textures.stone, roughness: 0.82 })
    );
    col.position.set(Math.cos(a) * 16.5, h / 2, Math.sin(a) * 16.5);
    col.castShadow = true;
    arenaGroup.add(col);

    // Brazier fire atop tall pillars
    if (i % 2 === 0) {
      const brazier = new THREE.Mesh(
        new THREE.SphereGeometry(0.65, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xff5a22 })
      );
      brazier.position.set(Math.cos(a) * 16.5, h + 0.5, Math.sin(a) * 16.5);
      arenaGroup.add(brazier);
    }
  }

  // Spinning Dark Rift Portal behind the boss (Nav' Rift)
  const riftRing = new THREE.Mesh(
    new THREE.TorusGeometry(4.6, 0.42, 12, 32),
    new THREE.MeshBasicMaterial({ color: 0xc22bff })
  );
  riftRing.position.set(0, 5.2, -14.5);
  arenaGroup.add(riftRing);

  const riftCore = new THREE.Mesh(
    new THREE.CircleGeometry(4.2, 24),
    new THREE.MeshBasicMaterial({ color: 0x3b083d, side: THREE.DoubleSide, transparent: true, opacity: 0.82 })
  );
  riftCore.position.set(0, 5.2, -14.5);
  arenaGroup.add(riftCore);

  const riftLight = new THREE.PointLight(0xd13dff, 5.5, 34);
  riftLight.position.set(0, 5.5, -12);
  arenaGroup.add(riftLight);
  scene.add(arenaGroup);

  animatedProps.push((t) => {
    riftRing.rotation.z = t * 0.9;
    riftCore.scale.setScalar(0.95 + Math.sin(t * 3.5) * 0.06);
  });

  // 7. Stylized Pine & Birch Trees + Mossy Rocks (Black Forest)
  const treePositions = [];
  const isClear = (x, z) => {
    if (Math.hypot(x - WORLD_LOCATIONS.hermitHut.x, z - WORLD_LOCATIONS.hermitHut.z) < 12) return false;
    if (Math.hypot(x - WORLD_LOCATIONS.ancientShrine.x, z - WORLD_LOCATIONS.ancientShrine.z) < 11) return false;
    if (Math.hypot(x - WORLD_LOCATIONS.bossArena.x, z - WORLD_LOCATIONS.bossArena.z) < 21) return false;
    if (Math.abs(x - Math.sin(z * 0.09) * 3.5) < 5.5 && z < 24 && z > -38) return false;
    return true;
  };

  // Deterministic pseudo-random so the forest looks identical & balanced every run
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const trunkMat = new THREE.MeshStandardMaterial({ map: textures.bark, roughness: 0.95 });
  const birchMat = new THREE.MeshStandardMaterial({ color: 0xd9d2c5, roughness: 0.85 });
  const pineLeafMat = new THREE.MeshStandardMaterial({ color: 0x1e4028, roughness: 0.88 });
  const autumnLeafMat = new THREE.MeshStandardMaterial({ color: 0xa65f24, roughness: 0.85 });

  for (let i = 0; i < 150; i++) {
    const x = (rand() - 0.5) * 140;
    const z = -80 + rand() * 125;
    if (!isClear(x, z)) continue;

    const y = getTerrainHeight(x, z);
    const isBirch = rand() > 0.72;
    const scale = 0.8 + rand() * 0.75;
    const tree = new THREE.Group();
    tree.position.set(x, y, z);

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24 * scale, 0.42 * scale, 4.2 * scale, 6),
      isBirch ? birchMat : trunkMat
    );
    trunk.position.y = 2.1 * scale;
    trunk.castShadow = true;
    tree.add(trunk);

    if (isBirch) {
      const crown = new THREE.Mesh(
        new THREE.DodecahedronGeometry(2.1 * scale, 0),
        autumnLeafMat
      );
      crown.position.y = 4.6 * scale;
      crown.castShadow = true;
      tree.add(crown);
    } else {
      for (let layer = 0; layer < 3; layer++) {
        const cone = new THREE.Mesh(
          new THREE.ConeGeometry((2.4 - layer * 0.55) * scale, 2.7 * scale, 7),
          pineLeafMat
        );
        cone.position.y = (3.2 + layer * 1.45) * scale;
        cone.castShadow = true;
        tree.add(cone);
      }
    }
    scene.add(tree);
    treePositions.push({ x, z, r: 0.7 * scale });
  }

  // Stylized Mossy Boulders
  const rockMat = new THREE.MeshStandardMaterial({ map: textures.stone, roughness: 0.92 });
  for (let i = 0; i < 38; i++) {
    const x = (rand() - 0.5) * 120;
    const z = -72 + rand() * 110;
    if (!isClear(x, z)) continue;
    const r = 0.7 + rand() * 1.5;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), rockMat);
    rock.position.set(x, getTerrainHeight(x, z) + r * 0.35, z);
    rock.rotation.set(rand() * 3, rand() * 3, rand() * 3);
    rock.castShadow = true;
    rock.receiveShadow = true;
    scene.add(rock);
  }

  // 8. Floating Ambient Magical Spores / Embers (Aion Atmosphere!)
  const sporeCount = 260;
  const sporePos = new Float32Array(sporeCount * 3);
  for (let i = 0; i < sporeCount; i++) {
    sporePos[i * 3] = (Math.random() - 0.5) * 110;
    sporePos[i * 3 + 1] = 1 + Math.random() * 12;
    sporePos[i * 3 + 2] = -70 + Math.random() * 105;
  }
  const sporeGeo = new THREE.BufferGeometry();
  sporeGeo.setAttribute('position', new THREE.BufferAttribute(sporePos, 3));
  const sporeMat = new THREE.PointsMaterial({
    color: 0xffd27d,
    size: 0.28,
    transparent: true,
    opacity: 0.75
  });
  const spores = new THREE.Points(sporeGeo, sporeMat);
  scene.add(spores);
  animatedProps.push((t) => {
    spores.position.y = Math.sin(t * 0.6) * 0.7;
    spores.rotation.y = t * 0.015;
  });

  return { animatedProps, treePositions, riftLight };
}
