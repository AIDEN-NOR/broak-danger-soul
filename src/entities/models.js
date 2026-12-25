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
  const g = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xe6b84c, metalness: 0.78, roughness: 0.28 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xc8d4e6, metalness: 0.85, roughness: 0.22 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c381c, roughness: 0.8 });
  const stoneMat = new THREE.MeshBasicMaterial({ color: stoneColorHex });

  if (style === 'sword') {
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.35, 8), woodMat);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.07, 0.09), goldMat);
    guard.position.y = 0.18;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.25, 0.04), steelMat);
    blade.position.y = 0.82;
    const edgeGlow = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.15, 0.05), stoneMat);
    edgeGlow.position.y = 0.82;
    g.add(hilt, guard, blade, edgeGlow);
    g.rotation.x = Math.PI / 2;
  } else if (style === 'axe') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.65, 8), woodMat);
    shaft.position.y = 0.55;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, 0.08), steelMat);
    head.position.set(0.18, 1.22, 0);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.44, 0.1), stoneMat);
    trim.position.set(0, 1.22, 0);
    g.add(shaft, head, trim);
    g.rotation.x = Math.PI / 2;
  } else if (style === 'grimoire') {
    const cover = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.56, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x6b1824, roughness: 0.5, emissive: stoneColorHex, emissiveIntensity: 0.9 })
    );
    const pages = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.50, 0.14), stoneMat);
    g.add(cover, pages);
    g.position.set(0, 0.18, 0.25);
    g.rotation.set(0.4, 0.2, 0);
  } else {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 1.85, 8), woodMat);
    pole.position.y = 0.65;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.038, 8, 18), goldMat);
    ring.position.y = 1.65;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), stoneMat);
    gem.position.y = 1.65;
    g.add(pole, ring, gem);
    g.rotation.x = Math.PI / 2;
  }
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

  // Glowing forge marker above Blacksmith Dobrynya
  const forgeMarker = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.28, 0),
    new THREE.MeshBasicMaterial({ color: 0xffaa33 })
  );
  forgeMarker.position.y = 3.4;
  root.add(forgeMarker);

  return { root, mixer, playAnim, forgeMarker };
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

export function createEnemyModel(type, models, modelOverrideKey = null) {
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
