import * as THREE from 'three';
import { WORLD_LOCATIONS } from '../data/gameData.js';
import { cloneModelScene } from '../engine/assetLoader.js';

// Large 360x360 Stylized Slavic RPG World with 3 Castles, 50 Collectible Bible Pages (9 in Castles + 41 Secret Caches)
export function getTerrainHeight(x, z) {
  const locs = [
    [WORLD_LOCATIONS.hermitHut, 16, 0.2],
    [WORLD_LOCATIONS.chapel, 15, 0.35],
    [WORLD_LOCATIONS.westCastle, 22, 0.4],
    [WORLD_LOCATIONS.pogostCastle, 22, 0.35],
    [WORLD_LOCATIONS.ancientShrine, 13, 0.45],
    [WORLD_LOCATIONS.wolfDen, 16, 0.35],
    [WORLD_LOCATIONS.goldenGrove, 18, 0.45],
    [WORLD_LOCATIONS.frostPass, 18, 0.65],
    [WORLD_LOCATIONS.bossCastle, 26, 0.55]
  ];

  let h =
    Math.sin(x * 0.042) * Math.cos(z * 0.042) * 2.2 +
    Math.sin(x * 0.095 + z * 0.075) * 0.65 +
    Math.cos(x * 0.022 - z * 0.028) * 1.3;

  for (const [loc, radius, targetH] of locs) {
    const dist = Math.hypot(x - loc.x, z - loc.z);
    if (dist < radius) {
      const t = Math.max(0, Math.min(1, (dist - radius * 0.52) / (radius * 0.48)));
      const smooth = t * t * (3 - 2 * t);
      h = targetH * (1 - smooth) + h * smooth;
    }
  }
  return h;
}

function getPathFactor(x, z) {
  const segDist = (ax, az, bx, bz) => {
    const vx = bx - ax, vz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz)));
    return Math.hypot(x - (ax + t * vx), z - (az + t * vz));
  };

  const L = WORLD_LOCATIONS;
  const d = Math.min(
    segDist(L.hermitHut.x, L.hermitHut.z, L.forestClearing.x, L.forestClearing.z),
    segDist(L.forestClearing.x, L.forestClearing.z, L.bossCastle.x, L.bossCastle.z + 18),
    segDist(L.hermitHut.x, L.hermitHut.z, L.chapel.x, L.chapel.z),
    segDist(L.hermitHut.x, L.hermitHut.z, L.westCastle.x, L.westCastle.z),
    segDist(L.westCastle.x, L.westCastle.z, L.pogostCastle.x, L.pogostCastle.z),
    segDist(L.forestClearing.x, L.forestClearing.z, L.ancientShrine.x, L.ancientShrine.z),
    segDist(L.ancientShrine.x, L.ancientShrine.z, L.wolfDen.x, L.wolfDen.z),
    segDist(L.chapel.x, L.chapel.z, L.goldenGrove.x, L.goldenGrove.z),
    segDist(L.pogostCastle.x, L.pogostCastle.z, L.frostPass.x, L.frostPass.z)
  );
  return Math.max(0, Math.min(1, 1 - (d - 2.3) / 3.0));
}

export function buildWorld(scene, textures, models) {
  const animatedProps = [];

  // 1. Epic Sunset-Twilight Sky Dome + Volumetric Clouds
  const skyGeo = new THREE.SphereGeometry(320, 36, 24);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x0d152e) },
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
        col += vec3(1.0, 0.68, 0.30) * pow(sunAmt, 10.0) * 0.65;
        col += vec3(1.0, 0.92, 0.72) * pow(sunAmt, 180.0) * 1.4;
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));

  const cloudGroup = new THREE.Group();
  const cloudPalette = [0xffc387, 0xd98fa6, 0x9b7bb8];
  for (let i = 0; i < 30; i++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: textures.softCloud,
        color: cloudPalette[i % cloudPalette.length],
        transparent: true,
        opacity: 0.28,
        depthWrite: false
      })
    );
    const angle = (i / 30) * Math.PI * 2;
    const radius = 115 + (i % 5) * 32;
    sp.position.set(Math.cos(angle) * radius, 44 + (i % 4) * 10, Math.sin(angle) * radius - 22);
    sp.scale.set(55 + (i % 4) * 16, 22 + (i % 3) * 6, 1);
    cloudGroup.add(sp);
  }
  scene.add(cloudGroup);
  animatedProps.push((t) => {
    cloudGroup.rotation.y = t * 0.005;
  });

  scene.fog = new THREE.FogExp2(0x362740, 0.0065);

  scene.add(new THREE.HemisphereLight(0x9bb4ff, 0x3b281c, 0.85));
  const sunLight = new THREE.DirectionalLight(0xffc97d, 1.75);
  sunLight.position.set(-75, 58, -95);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 280;
  sunLight.shadow.bias = -0.0005;
  const d = 115;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight(0x7c9aff, 0.55);
  rimLight.position.set(65, 32, 75);
  scene.add(rimLight);

  // 2. LARGE 420x420 SPLAT-MAPPED TERRAIN
  const terrainGeo = new THREE.PlaneGeometry(420, 420, 170, 170);
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position;
  const splatColors = new Float32Array(posAttr.count * 3);

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    posAttr.setY(i, getTerrainHeight(x, z));

    const wDirt = getPathFactor(x, z);
    let wStone = 0;
    const stoneZones = [
      [WORLD_LOCATIONS.chapel, 12],
      [WORLD_LOCATIONS.westCastle, 18],
      [WORLD_LOCATIONS.pogostCastle, 18],
      [WORLD_LOCATIONS.ancientShrine, 11],
      [WORLD_LOCATIONS.wolfDen, 12],
      [WORLD_LOCATIONS.bossCastle, 22]
    ];
    for (const [loc, rad] of stoneZones) {
      const dist = Math.hypot(x - loc.x, z - loc.z);
      if (dist < rad) wStone = Math.max(wStone, Math.min(1, 1 - (dist - rad * 0.68) / (rad * 0.32)));
    }

    const dBoss = Math.hypot(x - WORLD_LOCATIONS.bossCastle.x, z - WORLD_LOCATIONS.bossCastle.z);
    const wAsh = dBoss < 15 ? Math.min(0.85, Math.max(0, 1 - (dBoss - 5) / 10)) : 0;

    splatColors[i * 3] = wDirt * (1 - wStone);
    splatColors[i * 3 + 1] = wStone * (1 - wAsh * 0.65);
    splatColors[i * 3 + 2] = wAsh;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(splatColors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0.04, vertexColors: true });
  terrainMat.onBeforeCompile = (shader) => {
    shader.uniforms.uGrass = { value: textures.grass };
    shader.uniforms.uDirt = { value: textures.dirt };
    shader.uniforms.uStone = { value: textures.stone };
    shader.uniforms.uAsh = { value: textures.ash };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWorldPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uGrass;\nuniform sampler2D uDirt;\nuniform sampler2D uStone;\nuniform sampler2D uAsh;\nvarying vec3 vWorldPos;')
      .replace(
        '#include <color_fragment>',
        `
        vec2 uvG = vWorldPos.xz * 0.13;
        vec2 uvD = vWorldPos.xz * 0.17;
        vec3 cG = texture2D(uGrass, uvG).rgb;
        vec3 cD = texture2D(uDirt, uvD).rgb;
        vec3 cS = texture2D(uStone, uvD * 0.85).rgb;
        vec3 cA = texture2D(uAsh, uvD * 0.9).rgb;
        float wD = clamp(vColor.r, 0.0, 1.0);
        float wS = clamp(vColor.g, 0.0, 1.0);
        float wA = clamp(vColor.b, 0.0, 1.0);
        float wG = clamp(1.0 - wD - wS - wA, 0.0, 1.0);
        float macro = 0.92 + 0.12 * sin(vWorldPos.x * 0.05) * cos(vWorldPos.z * 0.05);
        diffuseColor.rgb = (cG * wG + cD * wD + cS * wS + cA * wA) * macro;
        `
      );
  };
  const terrain = new THREE.Mesh(terrainGeo, terrainMat);
  terrain.receiveShadow = true;
  scene.add(terrain);

  // Helper to place props cleanly
  const addProp = (modelKey, x, z, rotY = 0, scale = 1.0) => {
    const m = cloneModelScene(models[modelKey]);
    if (!m) return null;
    m.position.set(x, getTerrainHeight(x, z) - 0.06, z);
    m.rotation.y = rotY;
    m.scale.setScalar(scale);
    scene.add(m);
    return m;
  };

  // 3. WIND-SWAYING CROSSED GRASS TUFTS (InstancedMesh)
  const makeCrossedTuftGeo = () => {
    const positions = [], normals = [], uvs = [], indices = [];
    let vOff = 0;
    for (const ang of [0, Math.PI / 3, (2 * Math.PI) / 3]) {
      const ca = Math.cos(ang), sa = Math.sin(ang), w = 0.24, h = 0.92;
      const pts = [[-w * ca, 0, -w * sa], [w * ca, 0, w * sa], [-w * 0.5 * ca, h * 0.55, -w * 0.5 * sa + 0.06], [w * 0.5 * ca, h * 0.55, w * 0.5 * sa + 0.06], [0, h, 0.16]];
      pts.forEach((p, idx) => { positions.push(...p); normals.push(0, 1, 0); uvs.push(idx % 2, p[1] / h); });
      indices.push(vOff, vOff + 1, vOff + 2, vOff + 1, vOff + 3, vOff + 2, vOff + 2, vOff + 3, vOff + 4);
      vOff += 5;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(indices);
    return g;
  };
  const grassUniforms = { uTime: { value: 0 } };
  const grassMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, side: THREE.DoubleSide });
  grassMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = grassUniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nvarying float vBladeH;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBladeH = clamp(position.y / 0.92, 0.0, 1.0);\nvec4 iw = instanceMatrix * vec4(0.0,0.0,0.0,1.0);\nfloat sway = sin(uTime * 2.1 + iw.x * 0.35 + iw.z * 0.28) * 0.22 * vBladeH * vBladeH;\ntransformed.x += sway; transformed.z += sway * 0.6;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vBladeH;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(vec3(0.10,0.22,0.09), vec3(0.38,0.56,0.22), vBladeH);');
  };

  let seed = 7777;
  const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  const grassInst = new THREE.InstancedMesh(makeCrossedTuftGeo(), grassMat, 5200);
  const dummy = new THREE.Object3D();
  let placed = 0;
  for (let i = 0; i < 11000 && placed < 5200; i++) {
    const x = (rand() - 0.5) * 230;
    const z = -115 + rand() * 195;
    if (getPathFactor(x, z) > 0.22) continue;
    let blocked = false;
    for (const loc of Object.values(WORLD_LOCATIONS)) {
      if (Math.hypot(x - loc.x, z - loc.z) < 14) { blocked = true; break; }
    }
    if (blocked) continue;
    dummy.position.set(x, getTerrainHeight(x, z) - 0.05, z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    const sc = 0.75 + rand() * 0.85;
    dummy.scale.set(sc, sc * (0.8 + rand() * 0.45), sc);
    dummy.updateMatrix();
    grassInst.setMatrixAt(placed++, dummy.matrix);
  }
  grassInst.count = placed;
  grassInst.instanceMatrix.needsUpdate = true;
  scene.add(grassInst);
  animatedProps.push((t) => { grassUniforms.uTime.value = t; });

  // 4. HERMIT'S IZBA + CAMPFIRE
  const hx = WORLD_LOCATIONS.hermitHut.x - 6.8;
  const hz = WORLD_LOCATIONS.hermitHut.z + 4.5;
  addProp('izba', hx, hz, 0.48, 1.0);
  addProp('barrel', hx + 4.5, hz + 1.8, 0.4, 1.15);
  addProp('torch_lit', WORLD_LOCATIONS.hermitHut.x - 2.6, WORLD_LOCATIONS.hermitHut.z - 1.2, 0.2, 1.15);
  const fireX = WORLD_LOCATIONS.hermitHut.x + 2.2, fireZ = WORLD_LOCATIONS.hermitHut.z - 0.5;
  const fireLight = new THREE.PointLight(0xff8429, 6.5, 22);
  fireLight.position.set(fireX, getTerrainHeight(fireX, fireZ) + 1.8, fireZ);
  scene.add(fireLight);

  // 5. BUILD 3 CASTLES / FORTRESSES (Each Castle holds 3 Bible Pages = 9 Castle Pages!)
  const buildCastleRing = (loc, radius, bannerKey, lightColor, archCount = 8) => {
    const cy = getTerrainHeight(loc.x, loc.z);
    for (let i = 0; i < archCount; i++) {
      // Leave south entrance gate open
      const a = (i / archCount) * Math.PI * 2;
      if (Math.abs(Math.sin(a) - 1) < 0.28) continue;
      const px = loc.x + Math.cos(a) * radius;
      const pz = loc.z + Math.sin(a) * radius;
      addProp(i % 2 === 0 ? 'ruin_arch' : 'shrine_pillar', px, pz, a + Math.PI / 2, i % 2 === 0 ? 1.55 : 1.35);
      if (i % 2 === 0) addProp(bannerKey, loc.x + Math.cos(a) * (radius - 2.4), loc.z + Math.sin(a) * (radius - 2.4), a, 1.5);
    }
    addProp('torch_lit', loc.x - 5.5, loc.z + radius - 1.5, 0.2, 1.4);
    addProp('torch_lit', loc.x + 5.5, loc.z + radius - 1.5, -0.2, 1.4);
    const l = new THREE.PointLight(lightColor, 7.5, 34);
    l.position.set(loc.x, cy + 5.0, loc.z);
    scene.add(l);
    return l;
  };

  // Castle 1: West Outpost Castle (Blacksmith Dobrynya)
  buildCastleRing(WORLD_LOCATIONS.westCastle, 15.5, 'banner_blue', 0xff9b3d, 10);
  addProp('smith_table', WORLD_LOCATIONS.westCastle.x - 3.5, WORLD_LOCATIONS.westCastle.z - 2.5, 0.35, 1.35);

  // Castle 2: Old Pogost Fortress (Elite Knight)
  buildCastleRing(WORLD_LOCATIONS.pogostCastle, 16.0, 'banner_red', 0x9b4dff, 10);

  // Castle 3: Citadel of the Rift (Northern Final Boss Castle)
  const riftLight = buildCastleRing(WORLD_LOCATIONS.bossCastle, 20.0, 'banner_red', 0xd13dff, 12);
  const bx = WORLD_LOCATIONS.bossCastle.x, bz = WORLD_LOCATIONS.bossCastle.z, by = getTerrainHeight(bx, bz);
  const riftRing = new THREE.Mesh(new THREE.TorusGeometry(5.0, 0.4, 14, 40), new THREE.MeshBasicMaterial({ color: 0xd93dff }));
  riftRing.position.set(bx, by + 5.8, bz - 15.5);
  scene.add(riftRing);
  animatedProps.push((t) => { riftRing.rotation.z = t * 0.85; });

  // 6. ABANDONED CHAPEL (SE), ANCIENT SHRINE & SPIRIT POND (E), WOLF'S DEN (NE)
  buildCastleRing(WORLD_LOCATIONS.chapel, 10.5, 'banner_blue', 0xffe082, 6);
  addProp('smith_table', WORLD_LOCATIONS.chapel.x, WORLD_LOCATIONS.chapel.z - 2.5, 0, 1.15);

  buildCastleRing(WORLD_LOCATIONS.ancientShrine, 8.5, 'banner_blue', 0x4be8ff, 6);
  buildCastleRing(WORLD_LOCATIONS.wolfDen, 11.5, 'banner_red', 0xff4d29, 6);

  // NEW REGION 9: GOLDEN GROVE OF STRIBOG (Far East — Golden Birch Sanctuary!)
  const gg = WORLD_LOCATIONS.goldenGrove;
  buildCastleRing(gg, 13.0, 'banner_blue', 0xffd25a, 6);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    addProp('tree_birch', gg.x + Math.cos(a) * 18, gg.z + Math.sin(a) * 18, a, 1.15 + (i % 3) * 0.2);
  }

  // NEW REGION 10: FROST PASS OF NAV' (Far North-West — Icy Blue-Violet Ruins!)
  const fp = WORLD_LOCATIONS.frostPass;
  buildCastleRing(fp, 14.0, 'banner_blue', 0x6ee7ff, 8);

  // Shimmering Spirit Pond near Ancient Shrine
  const pondX = WORLD_LOCATIONS.ancientShrine.x - 11, pondZ = WORLD_LOCATIONS.ancientShrine.z + 10;
  const waterUniforms = { uTime: { value: 0 } };
  const pond = new THREE.Mesh(
    new THREE.CircleGeometry(7.8, 32),
    new THREE.ShaderMaterial({
      transparent: true,
      uniforms: waterUniforms,
      vertexShader: `uniform float uTime; varying vec2 vUv; void main(){ vUv=uv; vec3 p=position; p.z+=sin(p.x*1.4+uTime*2.2)*0.06; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0); }`,
      fragmentShader: `uniform float uTime; varying vec2 vUv; void main(){ float d=length(vUv-0.5)*2.0; float r=sin(d*14.0-uTime*3.0)*0.5+0.5; vec3 col=mix(vec3(0.08,0.28,0.42),vec3(0.42,0.85,0.95),r*0.35+(1.0-d)*0.25); gl_FragColor=vec4(col, smoothstep(1.0,0.7,d)*0.84); }`
    })
  );
  pond.rotation.x = -Math.PI / 2;
  pond.position.set(pondX, getTerrainHeight(pondX, pondZ) + 0.15, pondZ);
  scene.add(pond);
  animatedProps.push((t) => { waterUniforms.uTime.value = t; });

  // 7. FOREST TREES, ROCKS, DISTANT MOUNTAINS & LANTERN POSTS
  const isClear = (x, z) => {
    if (getPathFactor(x, z) > 0.12) return false;
    for (const loc of Object.values(WORLD_LOCATIONS)) {
      if (Math.hypot(x - loc.x, z - loc.z) < 20) return false;
    }
    return true;
  };
  for (let i = 0; i < 165; i++) {
    const x = (rand() - 0.5) * 255;
    const z = -125 + rand() * 210;
    if (!isClear(x, z)) continue;
    addProp(rand() > 0.68 ? 'tree_birch' : 'tree_pine', x, z, rand() * Math.PI * 2, 0.9 + rand() * 0.75);
  }
  for (let i = 0; i < 45; i++) {
    const x = (rand() - 0.5) * 230;
    const z = -115 + rand() * 195;
    if (!isClear(x, z)) continue;
    addProp('rock_mossy', x, z, rand() * Math.PI * 2, 0.8 + rand() * 1.2);
  }

  // Horizon Mountains
  const mtnMat = new THREE.MeshStandardMaterial({ color: 0x241f36, roughness: 0.95 });
  for (let i = 0; i < 32; i++) {
    const ang = (i / 32) * Math.PI * 2;
    const dist = 175 + (i % 3) * 18;
    const h = 44 + ((i * 19) % 38);
    const peak = new THREE.Mesh(new THREE.ConeGeometry(28 + (i % 5) * 5, h, 6), mtnMat);
    peak.position.set(Math.cos(ang) * dist, h * 0.42 - 6, Math.sin(ang) * dist - 20);
    scene.add(peak);
  }

  // 8. 50 COLLECTIBLE BIBLE PAGES (9 inside the 3 Castles [3 each!] + 41 Secret Caches across the whole map!)
  const pageCoords = [];
  // 3 Pages in West Outpost Castle
  const wc = WORLD_LOCATIONS.westCastle;
  pageCoords.push({ x: wc.x - 10, z: wc.z + 4, castle: true }, { x: wc.x + 9, z: wc.z - 6, castle: true }, { x: wc.x - 2, z: wc.z - 11, castle: true });
  // 3 Pages in Old Pogost Castle
  const pc = WORLD_LOCATIONS.pogostCastle;
  pageCoords.push({ x: pc.x - 10, z: pc.z + 5, castle: true }, { x: pc.x + 10, z: pc.z + 4, castle: true }, { x: pc.x, z: pc.z - 11, castle: true });
  // 3 Pages in Northern Boss Citadel
  const bc = WORLD_LOCATIONS.bossCastle;
  pageCoords.push({ x: bc.x - 13, z: bc.z + 5, castle: true }, { x: bc.x + 13, z: bc.z + 5, castle: true }, { x: bc.x, z: bc.z - 13, castle: true });

  // 41 Secret Cache Pages ("нычки") across the Chapel, Shrine, Wolf's Den, roads, hills & forest!
  pageCoords.push(
    { x: WORLD_LOCATIONS.chapel.x, z: WORLD_LOCATIONS.chapel.z - 2.5 },
    { x: WORLD_LOCATIONS.ancientShrine.x + 5, z: WORLD_LOCATIONS.ancientShrine.z - 5 },
    { x: WORLD_LOCATIONS.wolfDen.x + 6, z: WORLD_LOCATIONS.wolfDen.z - 6 },
    { x: WORLD_LOCATIONS.hermitHut.x + 8, z: WORLD_LOCATIONS.hermitHut.z - 6 },
    { x: pondX + 6, z: pondZ + 4 }
  );
  let pSeed = 9001;
  const pRand = () => { pSeed = (pSeed * 16807) % 2147483647; return (pSeed - 1) / 2147483646; };
  while (pageCoords.length < 50) {
    const x = (pRand() - 0.5) * 195;
    const z = -98 + pRand() * 155;
    if (pageCoords.some((p) => Math.hypot(p.x - x, p.z - z) < 13)) continue;
    pageCoords.push({ x, z, castle: false });
  }

  const pageGeo = new THREE.BoxGeometry(0.5, 0.66, 0.04);
  const ringGeo = new THREE.TorusGeometry(0.58, 0.04, 6, 18);
  const pageMat = new THREE.MeshBasicMaterial({ color: 0xfff099 });
  const castleRingMat = new THREE.MeshBasicMaterial({ color: 0xff6229 });
  const cacheRingMat = new THREE.MeshBasicMaterial({ color: 0xffd24d });

  const biblePages = pageCoords.map((pt, idx) => {
    const y = getTerrainHeight(pt.x, pt.z);
    const g = new THREE.Group();
    g.position.set(pt.x, y + 1.45, pt.z);
    g.add(new THREE.Mesh(pageGeo, pageMat), new THREE.Mesh(ringGeo, pt.castle ? castleRingMat : cacheRingMat));
    scene.add(g);
    return { id: idx + 1, pos: new THREE.Vector3(pt.x, y, pt.z), group: g, castle: Boolean(pt.castle), collected: false };
  });

  animatedProps.push((t) => {
    for (let i = 0; i < biblePages.length; i++) {
      const p = biblePages[i];
      if (p.collected) continue;
      p.group.rotation.y = t * 1.5 + i;
      p.group.position.y = p.pos.y + 1.45 + Math.sin(t * 2.8 + i) * 0.16;
    }
  });

  // 9. Interactive Treasure Chests
  const chestConfigs = [
    { id: 'c_west', x: wc.x + 7, z: wc.z + 6, gold: 55, potions: 2, item: null, label: 'Сундук Западного Замка' },
    { id: 'c_shrine', x: WORLD_LOCATIONS.ancientShrine.x + 4, z: WORLD_LOCATIONS.ancientShrine.z + 4, gold: 65, potions: 2, item: 'perun_seal', label: 'Сундук Капища' },
    { id: 'c_pogost', x: pc.x - 5, z: pc.z - 5, gold: 90, potions: 3, item: 'guard_mantle', label: 'Сундук Крепости Погоста' },
    { id: 'c_wolf', x: WORLD_LOCATIONS.wolfDen.x + 5, z: WORLD_LOCATIONS.wolfDen.z - 5, gold: 95, potions: 3, item: 'dawn_blade', label: 'Сундук Волчьей Чащи' },
    { id: 'c_grove', x: gg.x + 4, z: gg.z - 5, gold: 110, potions: 3, item: 'vityaz_axe', label: 'Сундук Золотой Рощи' },
    { id: 'c_frost', x: fp.x - 4, z: fp.z - 5, gold: 135, potions: 3, item: 'archangel_shard', label: 'Сундук Ледяного Перевала' }
  ];
  const chests = [];
  chestConfigs.forEach((cfg) => {
    const mesh = addProp('chest_gold', cfg.x, cfg.z, 0, 1.25);
    if (!mesh) return;
    const cy = getTerrainHeight(cfg.x, cfg.z);
    const glow = new THREE.PointLight(0xffd24d, 3.2, 9);
    glow.position.set(cfg.x, cy + 1.4, cfg.z);
    scene.add(glow);
    chests.push({ ...cfg, pos: new THREE.Vector3(cfg.x, cy, cfg.z), mesh, glow, opened: false });
  });

  // Ambient Fireflies
  const sporePos = new Float32Array(360 * 3);
  for (let i = 0; i < 360; i++) {
    sporePos[i * 3] = (Math.random() - 0.5) * 220;
    sporePos[i * 3 + 1] = 1.2 + Math.random() * 12;
    sporePos[i * 3 + 2] = -110 + Math.random() * 185;
  }
  const sGeo = new THREE.BufferGeometry();
  sGeo.setAttribute('position', new THREE.BufferAttribute(sporePos, 3));
  const spores = new THREE.Points(sGeo, new THREE.PointsMaterial({ map: textures.glowDot, color: 0xffd27d, size: 0.6, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
  scene.add(spores);
  animatedProps.push((t) => { spores.position.y = Math.sin(t * 0.7) * 0.65; });

  // 10. LIVING FAUNA: CIRCLING FLOCKS OF DARK FOREST RAVENS OVERHEAD
  const birdMat = new THREE.MeshBasicMaterial({ color: 0x16121f, side: THREE.DoubleSide });
  const birds = [];
  for (let i = 0; i < 14; i++) {
    const bird = new THREE.Group();
    const wingL = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.35), birdMat);
    wingL.position.x = -0.45;
    const wingR = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.35), birdMat);
    wingR.position.x = 0.45;
    bird.add(wingL, wingR);
    scene.add(bird);
    birds.push({
      group: bird, wingL, wingR,
      cx: (i % 3 === 0 ? 0 : i % 3 === 1 ? -48 : 42),
      cz: (i % 3 === 0 ? -45 : i % 3 === 1 ? -18 : 6),
      rad: 22 + (i % 4) * 9,
      height: 22 + (i % 5) * 4,
      speed: 0.25 + (i % 3) * 0.08,
      phase: i * 1.1
    });
  }
  animatedProps.push((t) => {
    birds.forEach((b) => {
      const a = t * b.speed + b.phase;
      b.group.position.set(b.cx + Math.cos(a) * b.rad, b.height + Math.sin(t * 1.3 + b.phase) * 1.2, b.cz + Math.sin(a) * b.rad);
      b.group.rotation.y = -a;
      const flap = Math.sin(t * 9.5 + b.phase) * 0.55;
      b.wingL.rotation.z = flap;
      b.wingR.rotation.z = -flap;
    });
  });

  // 11. HEALING CAMPFIRES (Rest near fire to restore HP!)
  const campfires = [
    new THREE.Vector3(fireX, getTerrainHeight(fireX, fireZ), fireZ),
    new THREE.Vector3(WORLD_LOCATIONS.westCastle.x - 2, getTerrainHeight(WORLD_LOCATIONS.westCastle.x - 2, WORLD_LOCATIONS.westCastle.z - 2), WORLD_LOCATIONS.westCastle.z - 2),
    new THREE.Vector3(WORLD_LOCATIONS.chapel.x, getTerrainHeight(WORLD_LOCATIONS.chapel.x, WORLD_LOCATIONS.chapel.z + 3), WORLD_LOCATIONS.chapel.z + 3)
  ];

  return { animatedProps, riftLight, chests, biblePages, campfires, skyUniforms: skyMat.uniforms };
}
