import * as THREE from 'three';
import { CONTINENTS, SKY_GOD_QUESTS } from '../data/continents.js';
import { buildRegionalSkylines } from './regionalSkyline.js';
import { createOceanOptics } from './oceanOptics.js';
import { buildContinentLandmarks } from './continentAtmosphere.js';

// Builds:
// 1. Shimmering Animated 3D Ocean separating the 4 Continents
// 2. Continent II: Great Ice Kingdom Castle (Severograd)
// 3. Continent III: Great Golden Empire Castle (Solntsegrad)
// 4. Continent IV: Devil's Obsidian Citadel & Gate of 3 Hard Moral Trials
// 5. Floating Sky Islands (Kingdom of God, y = +85) with Light Bridges, 3 Altars & Throne of God
// 6. 3D Animated Airships at all 5 Docks + 1 Cinematic Flying Airship

export function createAirshipMesh(accentColor = 0xffd24d, models = null) {
  const ship = new THREE.Group();
  const gltf = models && models.airship;
  if (gltf && gltf.scene) {
    const meshRoot = gltf.scene.clone(true);
    meshRoot.traverse((ch) => {
      if (ch.isMesh) {
        ch.castShadow = true;
        ch.receiveShadow = true;
        if (ch.material && ch.material.name === 'ShipAccent') {
          ch.material = ch.material.clone();
          ch.material.color.setHex(accentColor);
          ch.material.emissive.setHex(accentColor);
          ch.material.emissiveIntensity = 0.25;
        }
      }
    });
    ship.add(meshRoot);
    const propGroup = meshRoot.getObjectByName('Propeller') || new THREE.Group();
    const glow = new THREE.PointLight(accentColor, 4.5, 26);
    glow.position.set(0, 4.5, 5.5);
    ship.add(glow);
    return { group: ship, propGroup };
  }
  const hullMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.78 });
  const balloonMat = new THREE.MeshStandardMaterial({ color: 0xe6dcc8, roughness: 0.65 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: accentColor, emissive: accentColor, emissiveIntensity: 0.35, roughness: 0.4 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x3b3d4a, metalness: 0.6, roughness: 0.35 });

  // Huge dirigible envelope (balloon)
  const balloon = new THREE.Mesh(new THREE.CapsuleGeometry(3.8, 10.5, 10, 20), balloonMat);
  balloon.rotation.x = Math.PI / 2;
  balloon.position.y = 8.8;
  ship.add(balloon);

  // Decorative Kingdom bands around balloon
  for (const bz of [-3.5, 0, 3.5]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(3.85, 0.22, 8, 24), stripeMat);
    band.position.set(0, 8.8, bz);
    ship.add(band);
  }

  // Tail fins
  for (const sy of [-1, 1]) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.2, 3.5), stripeMat);
    fin.position.set(0, 8.8 + sy * 2.4, -7.2);
    ship.add(fin);
  }
  for (const sx of [-1, 1]) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.18, 3.5), stripeMat);
    fin.position.set(sx * 2.4, 8.8, -7.2);
    ship.add(fin);
  }

  // Wooden Gondola Hull
  const hull = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.2, 9.2), hullMat);
  hull.position.y = 2.4;
  ship.add(hull);
  const prow = new THREE.Mesh(new THREE.ConeGeometry(2.1, 3.2, 4), hullMat);
  prow.rotation.x = Math.PI / 2;
  prow.rotation.y = Math.PI / 4;
  prow.position.set(0, 2.4, 6.2);
  ship.add(prow);

  // Suspension ropes
  for (const sx of [-1.5, 1.5]) {
    for (const sz of [-3.2, 3.2]) {
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 5.2, 6), metalMat);
      rope.position.set(sx, 5.4, sz);
      ship.add(rope);
    }
  }

  // Spinning Rear Propeller
  const propGroup = new THREE.Group();
  propGroup.position.set(0, 2.4, -5.0);
  const blade1 = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.35, 0.12), metalMat);
  const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.8, 0.12), metalMat);
  propGroup.add(blade1, blade2);
  ship.add(propGroup);

  // Warm lantern glow
  const glow = new THREE.PointLight(accentColor, 4.0, 24);
  glow.position.set(0, 3.8, 5.5);
  ship.add(glow);

  return { group: ship, propGroup };
}

export function buildContinentsAndOcean(scene, textures, addProp, getTerrainHeight, animatedProps, models = null) {
  // 1. ANALYTIC MULTI-WAVE 3D OCEAN OPTICS (Fresnel, Beer-Lambert depth, shoreline foam & glints)
  const { ocean,oceanUniforms } = createOceanOptics(scene, animatedProps);

  // Helper to build a grand walled Kingdom Castle City on Continent II / III
  const buildKingdomCastle = (cx, cz, bannerKey, lightColor, plazaColor) => {
    const cy = getTerrainHeight(cx, cz);
    // Solid 3D stone foundation plinth extending 7.5m deep into terrain (ZERO floating floors!)
    const plinthH = 7.5;
    const plaza = new THREE.Mesh(
      new THREE.CylinderGeometry(56, 61, plinthH, 48),
      new THREE.MeshStandardMaterial({ map: textures.stone, color: plazaColor, roughness: 0.85 })
    );
    plaza.position.set(cx, cy + 0.08 - plinthH / 2, cz);
    plaza.receiveShadow = true;
    scene.add(plaza);

    const wallR = 52;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      if (Math.cos(a) > 0.86 || Math.cos(a) < -0.86) continue; // open East/West gates
      const wx = cx + Math.cos(a) * wallR;
      const wz = cz + Math.sin(a) * wallR;
      addProp(i % 2 === 0 ? 'city_tower' : 'ruin_arch', wx, wz, a + Math.PI / 2, i % 2 === 0 ? 5.6 : 2.15);
    }
    // Grand Palace Keep
    addProp('castle_keep', cx, cz - 26, 0, 8.4);
    addProp(bannerKey, cx - 10, cz - 14, 0, 2.0);
    addProp(bannerKey, cx + 10, cz - 14, 0, 2.0);
    // Streets: Tavern, Market & Houses
    addProp('city_tavern', cx - 26, cz + 12, Math.PI / 2, 5.8);
    addProp('city_market', cx + 26, cz + 12, -Math.PI / 2, 5.8);
    addProp('city_house_a', cx - 28, cz - 8, Math.PI / 2, 5.4);
    addProp('city_house_b', cx + 28, cz - 8, -Math.PI / 2, 5.4);
    addProp('city_house_a', cx - 18, cz + 28, 0, 5.2);
    addProp('city_house_b', cx + 18, cz + 28, 0, 5.2);
    addProp('castle_church', cx + 26, cz - 24, -Math.PI / 2, 6.2);

    const l = new THREE.PointLight(lightColor, 8.0, 75);
    l.position.set(cx, cy + 16, cz);
    scene.add(l);
  };

  // 2. CONTINENT II: GREAT ICE KINGDOM CASTLE (SEVEROGRAD)
  buildKingdomCastle(CONTINENTS.ice.castle.x, CONTINENTS.ice.castle.z, 'banner_blue', 0x7ce8ff, 0x99d6ff);

  // 3. CONTINENT III: GREAT GOLDEN EMPIRE CASTLE (SOLNTSEGRAD)
  buildKingdomCastle(CONTINENTS.gold.castle.x, CONTINENTS.gold.castle.z, 'banner_red', 0xffd24d, 0xf2d28b);
  scene.add(...buildRegionalSkylines(getTerrainHeight));
  buildContinentLandmarks(scene, getTerrainHeight, animatedProps);

  // Scientist Arkhip's Arcane Workshop inside Solntsegrad Castle (x=742, z=-4)
  const scX = CONTINENTS.gold.castle.x + 22, scZ = CONTINENTS.gold.castle.z + 36;
  const scY = getTerrainHeight(scX, scZ);
  addProp('smith_table', scX + 3, scZ, 0.3, 1.35);
  const orrery = new THREE.Mesh(
    new THREE.TorusKnotGeometry(1.1, 0.16, 48, 8),
    new THREE.MeshBasicMaterial({ color: 0x7ce8ff })
  );
  orrery.position.set(scX + 3, scY + 2.8, scZ);
  scene.add(orrery);
  animatedProps.push((t) => { orrery.rotation.y = t * 1.3; orrery.rotation.x = t * 0.7; });

  // Pirate Captain Askeladd's Cove on the far southwestern shore of Continent III (well separated from Odin's Hall at x=700, z=94!)
  const pX = 565, pZ = 165;
  const pY = getTerrainHeight(pX, pZ);
  addProp('banner_red', pX - 6, pZ - 4, 0.2, 1.7);
  addProp('banner_red', pX + 6, pZ - 4, -0.2, 1.7);
  addProp('barrel', pX - 4, pZ + 2, 0.4, 1.3);
  addProp('barrel', pX + 5, pZ + 3, 1.1, 1.3);
  addProp('torch_lit', pX - 5, pZ + 5, 0, 1.4);
  addProp('torch_lit', pX + 5, pZ + 5, 0, 1.4);
  const pirateShip = createAirshipMesh(0xff2e44, models);
  pirateShip.group.position.set(pX - 14, pY + 2.5, pZ + 12);
  pirateShip.group.rotation.y = 0.7;
  scene.add(pirateShip.group);
  animatedProps.push((t) => {
    pirateShip.group.position.y = pY + 2.5 + Math.sin(t * 1.7) * 0.6;
    pirateShip.propGroup.rotation.z = t * 5.0;
  });

  // Devil Provocateurs' Camp on Continent II (Ice Kingdom, east of castle: x=-635, z=52)
  const prX = -635, prZ = 52;
  addProp('banner_red', prX - 5, prZ - 4, 0, 1.5);
  addProp('banner_red', prX + 5, prZ - 4, 0, 1.5);
  addProp('torch_lit', prX, prZ - 5, 0, 1.4);

  // 4. CONTINENT IV: DEVIL'S OBSIDIAN CITADEL & GATE OF 3 HARD MORAL TRIALS
  const dc = CONTINENTS.devil.castle;
  const dcy = getTerrainHeight(dc.x, dc.z);
  const devilPlinthH = 7.5;
  const devilPlaza = new THREE.Mesh(
    new THREE.CylinderGeometry(48, 53, devilPlinthH, 40),
    new THREE.MeshStandardMaterial({ map: textures.ash, color: 0x33121b, roughness: 0.9 })
  );
  devilPlaza.position.set(dc.x, dcy + 0.08 - devilPlinthH / 2, dc.z);
  scene.add(devilPlaza);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    if (Math.sin(a) > 0.8 || Math.sin(a) < -0.8) continue;
    addProp(i % 2 === 0 ? 'city_tower' : 'shrine_pillar', dc.x + Math.cos(a) * 44, dc.z + Math.sin(a) * 44, a, i % 2 === 0 ? 5.5 : 2.3);
  }
  // Altar of the 3 Hard Moral Trials right in front of Devil's Dungeon!
  const devilAltarPos = new THREE.Vector3(dc.x, dcy, dc.z - 22);
  const devilAltarRing = new THREE.Mesh(
    new THREE.TorusGeometry(3.4, 0.25, 10, 32),
    new THREE.MeshBasicMaterial({ color: 0xff2244 })
  );
  devilAltarRing.rotation.x = Math.PI / 2;
  devilAltarRing.position.set(devilAltarPos.x, dcy + 0.5, devilAltarPos.z);
  scene.add(devilAltarRing);
  const devilGateLight = new THREE.PointLight(0xff2244, 8.5, 45);
  devilGateLight.position.set(devilAltarPos.x, dcy + 6, devilAltarPos.z);
  scene.add(devilGateLight);
  animatedProps.push((t) => { devilAltarRing.rotation.z = t * 1.1; });

  // 5. FLOATING SKY ISLANDS (KINGDOM OF GOD, y = +85!)
  const skyC = CONTINENTS.sky;
  const skyY = skyC.baseY;
  const marbleMat = new THREE.MeshStandardMaterial({ color: 0xf7f2e4, roughness: 0.45, metalness: 0.15 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd75e, emissive: 0xd99b1e, emissiveIntensity: 0.45, roughness: 0.3, metalness: 0.65 });
  const bridgeMat = new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0.72 });

  const makeFloatingIsland = (x, z, r) => {
    const g = new THREE.Group();
    g.position.set(x, skyY, z);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.85, 2.2, 24), marbleMat);
    top.position.y = -1.1;
    top.receiveShadow = true;
    const under = new THREE.Mesh(new THREE.ConeGeometry(r * 0.82, r * 0.65, 12), new THREE.MeshStandardMaterial({ color: 0xc2b8a3, roughness: 0.9 }));
    under.rotation.x = Math.PI;
    under.position.y = -2.2 - r * 0.32;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.35, 8, 32), goldMat);
    rim.rotation.x = Math.PI / 2;
    g.add(top, under, rim);
    scene.add(g);
  };

  // Main Heavenly Sanctuary Island + Dock Island + 3 Quest Altar Islands
  makeFloatingIsland(skyC.cx, skyC.cz, 42);
  makeFloatingIsland(skyC.dock.x, skyC.dock.z, 20);
  makeFloatingIsland(-58, 715, 18);
  makeFloatingIsland(58, 715, 18);
  makeFloatingIsland(0, 785, 18);

  // Glowing Golden Light Bridges connecting Sky Islands
  const addBridge = (x, z, w, l) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.45, l), bridgeMat);
    b.position.set(x, skyY - 0.15, z);
    scene.add(b);
  };
  addBridge(0, 662, 7.5, 42);    // Dock -> Main Island
  addBridge(-42, 715, 28, 6.5);  // Main -> West Altar
  addBridge(42, 715, 28, 6.5);   // Main -> East Altar
  addBridge(0, 760, 6.5, 28);    // Main -> North Spring

  // Throne of God (Престол Хранителя) at center of Sky Islands!
  const godThronePos = new THREE.Vector3(skyC.cx, skyY, skyC.cz);
  const throneBase = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 8.2, 1.8, 16), goldMat);
  throneBase.position.set(skyC.cx, skyY + 0.9, skyC.cz);
  scene.add(throneBase);
  const godHalo = new THREE.Mesh(
    new THREE.TorusGeometry(5.5, 0.35, 12, 36),
    new THREE.MeshBasicMaterial({ color: 0xfff4ad })
  );
  godHalo.position.set(skyC.cx, skyY + 9.5, skyC.cz);
  scene.add(godHalo);
  const godBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(3.2, 5.2, 42, 16, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffe885, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
  );
  godBeam.position.set(skyC.cx, skyY + 21, skyC.cz);
  scene.add(godBeam);
  const godLight = new THREE.PointLight(0xfff1a8, 10.0, 95);
  godLight.position.set(skyC.cx, skyY + 14, skyC.cz);
  scene.add(godLight);
  animatedProps.push((t) => {
    godHalo.rotation.y = t * 0.7;
    godHalo.position.y = skyY + 9.5 + Math.sin(t * 1.8) * 0.5;
  });

  // 3 Interactive Sky Quest Altars
  const skyAltars = SKY_GOD_QUESTS.slice(0, 3).map((q) => {
    const pos = new THREE.Vector3(q.target.x, skyY, q.target.z);
    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.5, 1),
      new THREE.MeshBasicMaterial({ color: 0x7ce8ff })
    );
    orb.position.set(pos.x, skyY + 2.8, pos.z);
    scene.add(orb);
    const aLight = new THREE.PointLight(0x7ce8ff, 5.0, 22);
    aLight.position.set(pos.x, skyY + 3.2, pos.z);
    scene.add(aLight);
    animatedProps.push((t) => {
      orb.rotation.y = t * 1.6;
      orb.position.y = skyY + 2.8 + Math.sin(t * 2.5 + q.index) * 0.35;
    });
    return { ...q, pos, orb, aLight, completed: false };
  });

  // 6. 5 AIRSHIP DOCKS + ANIMATED 3D AIRSHIPS!
  const airshipDocks = [];
  Object.values(CONTINENTS).forEach((c) => {
    const dx = c.dock.x;
    const dz = c.dock.z;
    const dy = c.isSky ? c.baseY : getTerrainHeight(dx, dz);

    // Solid grounded Wooden Pier / Boarding Platform flush with ground (ZERO backface/transparent floor!)
    const pierH = 6.0;
    const pier = new THREE.Mesh(
      new THREE.BoxGeometry(13, pierH, 13),
      new THREE.MeshStandardMaterial({ map: textures.dirt, color: 0x7c5432, roughness: 0.85 })
    );
    pier.position.set(dx, dy + 0.04 - pierH / 2, dz);
    pier.receiveShadow = true;
    scene.add(pier);

    // 4 solid corner mooring posts framing the boarding deck
    const postMat = new THREE.MeshStandardMaterial({ color: 0x4d321c, roughness: 0.88 });
    for (const sx of [-5.8, 5.8]) {
      for (const sz of [-5.8, 5.8]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 2.2, 8), postMat);
        post.position.set(dx + sx, dy + 0.9, dz + sz);
        post.castShadow = true;
        scene.add(post);
      }
    }

    // Glowing Boarding Beacon
    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.35, 5.5, 8),
      new THREE.MeshBasicMaterial({ color: c.color })
    );
    beacon.position.set(dx + 4.8, dy + 3.0, dz + 4.8);
    scene.add(beacon);

    // Hovering 3D Airship right beside the dock!
    const ship = createAirshipMesh(new THREE.Color(c.color).getHex(), models);
    ship.group.position.set(dx - 11, dy + 4.5, dz);
    scene.add(ship.group);
    animatedProps.push((t) => {
      ship.group.position.y = dy + 4.5 + Math.sin(t * 1.4 + dx) * 0.85;
      ship.propGroup.rotation.z = t * 7.5;
    });

    airshipDocks.push({
      continentId: c.id,
      name: c.dock.name,
      continentName: c.name,
      isSky: !!c.isSky,
      pos: new THREE.Vector3(dx, dy, dz)
    });
  });

  // Cinematic Flying Airship (visible during live continent-to-continent flight!)
  const flyingAirship = createAirshipMesh(0xffd740, models);
  flyingAirship.group.visible = false;
  scene.add(flyingAirship.group);

  // 7. 3D INTERACTIVE GATHERING NODES (Ore Veins, Frost Crystals, Gold Veins & Herb/Honey Bushes!)
  const nodeConfigs = [
    // Continent I: Rus (Iron Ore & Herbs right near Hermit, roads & Fort!)
    { x: 14, z: 28, res: 'herbs', qty: 2, bonus: 'honey', label: 'Куст Целебных Трав', color: 0x43c47f },
    { x: -16, z: 32, res: 'iron_ore', qty: 2, label: 'Железная Жила', color: 0x9fb8d4 },
    { x: 22, z: 8, res: 'herbs', qty: 2, label: 'Дикие Травы и Мёд', bonus: 'honey', color: 0x4fd08a },
    { x: -28, z: -12, res: 'iron_ore', qty: 3, label: 'Богатая Железная Жила', color: 0x9fb8d4 },
    { x: 16, z: 120, res: 'iron_ore', qty: 3, label: 'Руда Княжьего Тракта', color: 0x9fb8d4 },
    { x: -18, z: 160, res: 'herbs', qty: 3, bonus: 'honey', label: 'Медовые Травы Форта', color: 0x4fd08a },
    // Continent II: Ice Kingdom (Frost Crystals & Iron)
    { x: -660, z: -10, res: 'frost_crystal', qty: 2, label: 'Ледяной Кристалл Севера', color: 0x4db8d9 },
    { x: -780, z: 20, res: 'frost_crystal', qty: 3, label: 'Глыба Морозного Кристалла', color: 0x4db8d9 },
    { x: -690, z: 55, res: 'herbs', qty: 2, bonus: 'honey', label: 'Северные Травы', color: 0x48c9a0 },
    // Continent III: Golden Empire (Gold Veins & Honey)
    { x: 660, z: -10, res: 'gold_ingot', qty: 2, label: 'Золотая Жила Солнцеграда', color: 0xe8b84a },
    { x: 785, z: 15, res: 'gold_ingot', qty: 3, label: 'Богатая Золотая Жила', color: 0xe8b84a },
    { x: 675, z: 75, res: 'honey', qty: 3, bonus: 'herbs', label: 'Дикая Пасека Солнцеграда', color: 0xd99a3a }
  ];
  const gatherNodes = nodeConfigs.map((cfg, idx) => {
    const ny = getTerrainHeight(cfg.x, cfg.z);
    const group = new THREE.Group();
    group.position.set(cfg.x, ny, cfg.z);
    const isHerb = cfg.res === 'herbs' || cfg.res === 'honey';
    const mesh = new THREE.Mesh(
      isHerb ? new THREE.DodecahedronGeometry(0.95, 1) : new THREE.OctahedronGeometry(1.15, 0),
      new THREE.MeshStandardMaterial({ color: cfg.color, emissive: cfg.color, emissiveIntensity: 0.3, roughness: 0.45, metalness: isHerb ? 0.08 : 0.55 })
    );
    mesh.position.y = 0.85;
    const sparkle = new THREE.PointLight(cfg.color, 2.8, 9);
    sparkle.position.y = 1.6;
    group.add(mesh, sparkle);
    scene.add(group);
    animatedProps.push((t) => {
      if (group.visible) {
        mesh.rotation.y = t * 0.9 + idx;
        mesh.position.y = 0.85 + Math.sin(t * 2.2 + idx) * 0.12;
      }
    });
    return { ...cfg, pos: new THREE.Vector3(cfg.x, ny, cfg.z), group, cooldown: 0 };
  });

  // 8. Sketchfab CC-BY Stylized Landmarks (Blender-optimized: Medieval House, Watchtower & Pirate Ship)
  if (models?.sf_house) {
    addProp('sf_house', 24, 48, -0.85, 0.95, 4.0);
    addProp('sf_house', -24, 232, 0.42, 1.0, 4.2);
  }
  if (models?.sf_watchtower) {
    addProp('sf_watchtower', 28, 222, -0.55, 1.0, 4.0);
    addProp('sf_watchtower', -28, 260, 0.7, 1.0, 4.0);
  }
  if (models?.sf_pirate_ship) {
    const pirateShip = models.sf_pirate_ship.scene.clone(true);
    pirateShip.position.set(pX + 18, -0.25, pZ + 14);
    pirateShip.rotation.y = -0.65;
    pirateShip.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
    scene.add(pirateShip);
    animatedProps.push((t) => {
      pirateShip.position.y = -0.25 + Math.sin(t * 1.15) * 0.22;
      pirateShip.rotation.z = Math.sin(t * 0.85) * 0.03;
    });
  }

  return {
    ocean,oceanUniforms,
    airshipDocks,
    flyingAirship,
    devilAltarPos,
    godThronePos,
    skyAltars,
    gatherNodes,
    scientistPos: new THREE.Vector3(scX, scY, scZ),
    askeladdPos: new THREE.Vector3(pX, pY, pZ),
    provocateurPos: new THREE.Vector3(prX, getTerrainHeight(prX, prZ), prZ)
  };
}
