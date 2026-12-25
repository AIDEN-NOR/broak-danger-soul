import * as THREE from 'three';
import { cloneModelScene } from '../engine/assetLoader.js';

// Pro CC0 KayKit animated character & creature wrappers + visible 3D weapon switching on Hero

function buildAnimController(meshRoot, gltf) {
  if (!meshRoot || !gltf || !gltf.animations || gltf.animations.length === 0) {
    return { mixer: null, playAnim: () => {} };
  }
  const mixer = new THREE.AnimationMixer(meshRoot);
  const actions = {};
  gltf.animations.forEach((clip) => {
    actions[clip.name] = mixer.clipAction(clip);
  });

  let current = null;
  const playAnim = (name, fade = 0.14, loopOnce = false) => {
    const act = actions[name] || actions.Idle;
    if (!act || current === act) return;
    if (current) current.fadeOut(fade);
    act.reset();
    act.setLoop(loopOnce ? THREE.LoopOnce : THREE.LoopRepeat, loopOnce ? 1 : Infinity);
    act.clampWhenFinished = loopOnce;
    act.fadeIn(fade).play();
    current = act;
  };

  if (actions.Idle) playAnim('Idle', 0.01);
  return { mixer, playAnim };
}

function createWeaponVisual(style, stoneColorHex = 0xffe484) {
  // KayKit Mage already holds a built-in staff & spellbook!
  // Attach a sleek floating Divine Stone Crystal Aura & Elemental Ring instead of a duplicate stick.
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshBasicMaterial({ color: stoneColorHex });
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), stoneMat);
  gem.position.set(0, 0.35, 0.15);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.025, 8, 20),
    new THREE.MeshBasicMaterial({ color: stoneColorHex, transparent: true, opacity: 0.75 })
  );
  ring.position.set(0, 0.35, 0.15);
  ring.rotation.x = Math.PI / 3;
  g.add(gem, ring);
  return g;
}

export function createHeroModel(models) {
  const root = new THREE.Group();
  const gltf = models.hero;
  const meshRoot = cloneModelScene(gltf, true);
  const handGlow = new THREE.PointLight(0xff5219, 3.8, 10);
  const wingsGroup = new THREE.Group();
  let leftWing = new THREE.Group();
  let rightWing = new THREE.Group();
  let weaponMount = null;
  let currentWeaponMesh = null;

  const { mixer, playAnim } = buildAnimController(meshRoot, gltf);

  if (meshRoot) {
    meshRoot.scale.setScalar(1.05);
    root.add(meshRoot);

    // 1. Charred Glowing Burned Right Arm!
    meshRoot.traverse((obj) => {
      if (obj.isMesh && obj.name === 'Mage_ArmRight') {
        obj.material = new THREE.MeshStandardMaterial({
          color: 0x1a0909,
          emissive: 0xff3c0d,
          emissiveIntensity: 1.9,
          roughness: 0.45,
          metalness: 0.25
        });
      }
    });

    // 2. Iconic Curved Glowing Demonic Horn on Head bone
    const headBone = meshRoot.getObjectByName('head');
    if (headBone) {
      const hornMat = new THREE.MeshStandardMaterial({
        color: 0x26080a,
        emissive: 0xc92212,
        emissiveIntensity: 1.4,
        roughness: 0.35
      });
      const hornGroup = new THREE.Group();
      hornGroup.position.set(-0.18, 0.42, 0.16);
      hornGroup.rotation.set(0.32, 0.15, 0.42);
      const seg1 = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.48, 10), hornMat);
      seg1.position.y = 0.22;
      hornGroup.add(seg1);
      headBone.add(hornGroup);
    }

    // 3. Burned Right Hand Ember Glow
    const rightHandBone = meshRoot.getObjectByName('handslot.r') || meshRoot.getObjectByName('hand.r');
    if (rightHandBone) {
      const emberOrb = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0xff6a1a, transparent: true, opacity: 0.85 })
      );
      rightHandBone.add(emberOrb);
      rightHandBone.add(handGlow);
    } else {
      handGlow.position.set(0.55, 1.15, 0.25);
      root.add(handGlow);
    }

    // 4. Visible 3D Weapon Mount on Left Hand bone!
    weaponMount = meshRoot.getObjectByName('handslot.l') || meshRoot.getObjectByName('hand.l') || root;

    // 5. Luminous Spectral Archangel Wings on Chest bone
    const chestBone = meshRoot.getObjectByName('chest') || root;
    wingsGroup.position.set(0, 0.28, -0.25);
    wingsGroup.visible = false;

    const wingLeftMat = new THREE.MeshBasicMaterial({
      color: 0xfff0a8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92
    });
    const wingRightMat = new THREE.MeshBasicMaterial({
      color: 0xff6229,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92
    });

    const makeWing = (side, mat) => {
      const w = new THREE.Group();
      for (let i = 0; i < 6; i++) {
        const len = 2.2 - i * 0.2;
        const feather = new THREE.Mesh(new THREE.ConeGeometry(0.17 - i * 0.016, len, 5), mat);
        feather.rotation.z = side * (1.02 + i * 0.19);
        feather.position.set(side * (1.0 + i * 0.13), 0.48 - i * 0.22, -0.14 * i);
        w.add(feather);
      }
      return w;
    };
    leftWing = makeWing(-1, wingLeftMat);
    rightWing = makeWing(1, wingRightMat);
    wingsGroup.add(leftWing, rightWing);
    chestBone.add(wingsGroup);
  }

  let currentStyle = 'staff';
  let currentStoneColor = 0xffe484;
  const setWeaponVisual = (style, stoneColorHex = currentStoneColor) => {
    currentStyle = style || currentStyle;
    currentStoneColor = stoneColorHex;
    if (!weaponMount) return;
    if (currentWeaponMesh) weaponMount.remove(currentWeaponMesh);
    currentWeaponMesh = createWeaponVisual(currentStyle, currentStoneColor);
    weaponMount.add(currentWeaponMesh);
  };
  setWeaponVisual('staff', 0xffe484);

  // Dark Entity Form Aura Light (50 Bible Pages Transformation!)
  const darkEntityLight = new THREE.PointLight(0xff1e4d, 0, 18);
  darkEntityLight.position.set(0, 2.2, 0);
  root.add(darkEntityLight);

  const auraRing = new THREE.Mesh(
    new THREE.RingGeometry(0.85, 1.1, 32),
    new THREE.MeshBasicMaterial({ color: 0xffd27d, side: THREE.DoubleSide, transparent: true, opacity: 0.0 })
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.09;
  root.add(auraRing);

  return {
    root,
    meshRoot,
    mixer,
    playAnim,
    setWeaponVisual,
    handGlow,
    wingsGroup,
    leftWing,
    rightWing,
    auraRing,
    darkEntityLight
  };
}

export function createHermitModel(models) {
  const root = new THREE.Group();
  const gltf = models.hermit;
  const meshRoot = cloneModelScene(gltf, true);
  const { mixer, playAnim } = buildAnimController(meshRoot, gltf);
  if (meshRoot) {
    meshRoot.scale.setScalar(1.05);
    root.add(meshRoot);
  }

  const lanternLight = new THREE.PointLight(0xffcb66, 3.8, 12);
  lanternLight.position.set(0.6, 2.0, 0.5);
  root.add(lanternLight);

  const questMarker = new THREE.Group();
  questMarker.position.y = 3.15;
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.05, 0.55, 8), new THREE.MeshBasicMaterial({ color: 0xffe066 }));
  bar.position.y = 0.28;
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffe066 }));
  dot.position.y = -0.15;
  questMarker.add(bar, dot);
  root.add(questMarker);

  return { root, mixer, playAnim, questMarker };
}

export function createBlacksmithModel(models) {
  const root = new THREE.Group();
  const gltf = models.blacksmith;
  const meshRoot = cloneModelScene(gltf, true);
  const { mixer, playAnim } = buildAnimController(meshRoot, gltf);
  if (meshRoot) {
    meshRoot.scale.setScalar(1.18);
    root.add(meshRoot);
  }

  const forgeMarker = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.28, 0),
    new THREE.MeshBasicMaterial({ color: 0xffaa33 })
  );
  forgeMarker.position.y = 3.4;
  root.add(forgeMarker);

  return { root, mixer, playAnim, forgeMarker };
}

export function createKingModel(models) {
  const root = new THREE.Group();
  const gltf = models.king;
  const meshRoot = cloneModelScene(gltf, true);
  const { mixer, playAnim } = buildAnimController(meshRoot, gltf);
  if (meshRoot) {
    meshRoot.scale.setScalar(1.28);
    root.add(meshRoot);
  }
  // Golden Royal Crown floating cleanly atop King Vsevolod
  const crown = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.08, 8, 18),
    new THREE.MeshBasicMaterial({ color: 0xffd740 })
  );
  crown.rotation.x = Math.PI / 2;
  crown.position.y = 3.25;
  root.add(crown);

  const kingLight = new THREE.PointLight(0xffd740, 4.5, 14);
  kingLight.position.set(0, 3.0, 0.8);
  root.add(kingLight);

  return { root, mixer, playAnim, crown };
}

export function createVillagerModel(models) {
  const root = new THREE.Group();
  const gltf = models.villager;
  const meshRoot = cloneModelScene(gltf, true);
  const { mixer, playAnim } = buildAnimController(meshRoot, gltf);
  if (meshRoot) {
    meshRoot.scale.setScalar(1.0);
    root.add(meshRoot);
  }
  return { root, mixer, playAnim };
}

export function createSpiritModel() {
  const root = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.75, 2),
    new THREE.MeshBasicMaterial({ color: 0x70f8ff, transparent: true, opacity: 0.92 })
  );
  core.position.y = 2.2;
  root.add(core);

  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(1.08, 0.05, 8, 28),
    new THREE.MeshBasicMaterial({ color: 0xa8ffff })
  );
  halo.position.y = 2.2;
  root.add(halo);

  const chains = new THREE.Mesh(
    new THREE.TorusGeometry(1.32, 0.09, 8, 24),
    new THREE.MeshStandardMaterial({ color: 0x261229, emissive: 0xb81a7a, emissiveIntensity: 1.8 })
  );
  chains.position.y = 2.2;
  chains.rotation.x = 0.65;
  root.add(chains);

  return { root, core, halo, chains };
}

export function createDragonBossModel() {
  const root = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x3b1214, roughness: 0.45, metalness: 0.35 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0x8f2d14, emissive: 0x591404, emissiveIntensity: 0.6, roughness: 0.5 });
  const wingMat = new THREE.MeshStandardMaterial({ color: 0x611612, emissive: 0x3d0904, emissiveIntensity: 0.5, roughness: 0.6, side: THREE.DoubleSide });
  const hornMat = new THREE.MeshStandardMaterial({ color: 0x1a1414, roughness: 0.3, metalness: 0.5 });
  const fireMat = new THREE.MeshBasicMaterial({ color: 0xff8c1a });

  const dragon = new THREE.Group();
  dragon.position.y = 2.6;
  root.add(dragon);

  // Torso
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(1.35, 3.2, 8, 14), bodyMat);
  torso.rotation.x = Math.PI / 2;
  torso.castShadow = true;
  dragon.add(torso);

  // Glowing Fiery Chest
  const chest = new THREE.Mesh(new THREE.SphereGeometry(1.22, 12, 10), bellyMat);
  chest.position.set(0, -0.25, 1.15);
  chest.scale.set(0.95, 0.85, 1.35);
  dragon.add(chest);

  // Dorsal Spikes along spine
  for (let i = 0; i < 6; i++) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.95, 5), hornMat);
    spike.position.set(0, 1.25, 1.5 - i * 0.72);
    spike.rotation.x = -0.35;
    dragon.add(spike);
  }

  // Neck + Horned Dragon Head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.95, 2.5, 10), bodyMat);
  neck.position.set(0, 1.15, 2.35);
  neck.rotation.x = 0.55;
  dragon.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 2.25, 3.35);
  dragon.add(headGroup);

  const skull = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.95, 2.15), bodyMat);
  headGroup.add(skull);

  const jaw = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.38, 1.75), bellyMat);
  jaw.position.set(0, -0.58, 0.2);
  jaw.rotation.x = 0.18;
  headGroup.add(jaw);

  // Fiery breath core inside mouth + glowing eyes
  const mouthFire = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 8), fireMat);
  mouthFire.position.set(0, -0.22, 0.95);
  headGroup.add(mouthFire);

  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), fireMat);
    eye.position.set(sx * 0.56, 0.18, 0.65);
    headGroup.add(eye);
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.7, 6), hornMat);
    horn.position.set(sx * 0.52, 0.78, -0.65);
    horn.rotation.set(-0.85, 0, sx * -0.35);
    headGroup.add(horn);
  }

  // Huge Flapping Wings (Left & Right)
  const makeWing = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 1.15, 0.85, 0.45);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 4.6, 8), hornMat);
    arm.rotation.z = side * -1.15;
    arm.position.set(side * 2.1, 1.1, 0);
    pivot.add(arm);

    const membrane = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 3.2, 2, 1), wingMat);
    membrane.position.set(side * 2.85, 0.45, -0.65);
    membrane.rotation.y = side * -0.22;
    membrane.rotation.x = 0.25;
    pivot.add(membrane);
    return pivot;
  };
  const wingL = makeWing(-1);
  const wingR = makeWing(1);
  dragon.add(wingL, wingR);

  // Armored Legs
  for (const sx of [-1, 1]) {
    for (const sz of [1.25, -1.25]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.48, 2.4, 8), bodyMat);
      leg.position.set(sx * 1.25, -1.45, sz);
      dragon.add(leg);
    }
  }

  // Sweeping Spiked Tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, -0.1, -2.1);
  const tail1 = new THREE.Mesh(new THREE.ConeGeometry(0.75, 4.8, 8), bodyMat);
  tail1.rotation.x = -Math.PI / 2;
  tail1.position.z = -2.3;
  tailPivot.add(tail1);
  const tailTip = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), fireMat);
  tailTip.position.z = -4.6;
  tailPivot.add(tailTip);
  dragon.add(tailPivot);

  const dragonGlow = new THREE.PointLight(0xff4d14, 9.5, 32);
  dragonGlow.position.set(0, 3.8, 2.5);
  root.add(dragonGlow);

  return {
    root,
    meshRoot: dragon,
    mixer: null,
    playAnim: () => {},
    baseScale: 1.0,
    animateDragon: (t) => {
      const flap = Math.sin(t * 4.2) * 0.48;
      wingL.rotation.z = flap;
      wingR.rotation.z = -flap;
      tailPivot.rotation.y = Math.sin(t * 3.1) * 0.35;
      dragon.position.y = 2.6 + Math.sin(t * 2.4) * 0.28;
      headGroup.rotation.x = Math.sin(t * 2.0) * 0.1;
    }
  };
}

export function createEnemyModel(type, models, modelOverrideKey = null) {
  if (modelOverrideKey === 'dragon_boss' || type === 'dragon_boss') {
    return createDragonBossModel();
  }
  const root = new THREE.Group();
  const gltf = models[modelOverrideKey || type];
  const meshRoot = cloneModelScene(gltf, true);
  const { mixer, playAnim } = buildAnimController(meshRoot, gltf);

  const baseScale =
    type === 'boss_serpent' ? 2.45 : type === 'elite_knight' ? 1.55 : type === 'wolf_leader' ? 1.42 : type === 'wolf' ? 1.15 : 0.96;

  if (meshRoot) {
    meshRoot.scale.setScalar(baseScale);
    root.add(meshRoot);
  }

  if (type === 'boss_serpent') {
    const bossGlow = new THREE.PointLight(0xff4214, 7.5, 26);
    bossGlow.position.set(0, 4.6, 1.2);
    root.add(bossGlow);
    const bossCrown = new THREE.Mesh(
      new THREE.TorusGeometry(1.15, 0.08, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0xff5a1f })
    );
    bossCrown.rotation.x = Math.PI / 2;
    bossCrown.position.y = 5.4;
    root.add(bossCrown);
  } else if (type === 'elite_knight' || type === 'wolf_leader') {
    const eliteAura = new THREE.PointLight(type === 'wolf_leader' ? 0xff5a22 : 0xaa44ff, 4.8, 14);
    eliteAura.position.set(0, 2.6, 0.6);
    root.add(eliteAura);
  }

  return { root, meshRoot: meshRoot || root, mixer, playAnim, baseScale };
}
