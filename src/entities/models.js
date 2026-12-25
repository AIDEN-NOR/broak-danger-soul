import * as THREE from 'three';
import { cloneModelScene } from '../engine/assetLoader.js';

// Pro CC0 KayKit animated character & creature wrappers with custom Broak Danger Soul features:
// - Hero: KayKit Mage + glowing curved demonic horn on Head bone + charred glowing right arm + spectral Archangel wings
// - Hermit: KayKit Hooded Elder with Idle animation + warm lantern + WoW quest marker
// - Enemies & Boss: KayKit Skeleton Minion / Rogue / Giant Dark Warlord with full skeletal animations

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

export function createHeroModel(models) {
  const root = new THREE.Group();
  const gltf = models.hero;
  const meshRoot = cloneModelScene(gltf, true);
  let handGlow = new THREE.PointLight(0xff5219, 3.8, 10);
  const wingsGroup = new THREE.Group();
  let leftWing = new THREE.Group();
  let rightWing = new THREE.Group();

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

    // 2. Attach Iconic Curved Glowing Demonic Horn onto Head bone!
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

    // 3. Attach glowing flame aura onto Burned Right Hand bone!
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

    // 4. Attach Luminous Spectral Archangel Wings onto Chest bone!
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

  // Moral Choice Glowing Aura Ring under hero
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
    handGlow,
    wingsGroup,
    leftWing,
    rightWing,
    auraRing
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

  // Floating Golden WoW-style Quest Marker "!"
  const questMarker = new THREE.Group();
  questMarker.position.y = 3.15;
  const bar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.05, 0.55, 8),
    new THREE.MeshBasicMaterial({ color: 0xffe066 })
  );
  bar.position.y = 0.28;
  const dot = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffe066 })
  );
  dot.position.y = -0.15;
  questMarker.add(bar, dot);
  root.add(questMarker);

  return { root, mixer, playAnim, questMarker };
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

export function createEnemyModel(type, models) {
  const root = new THREE.Group();
  const gltf = models[type];
  const meshRoot = cloneModelScene(gltf, true);
  const { mixer, playAnim } = buildAnimController(meshRoot, gltf);

  const baseScale = type === 'boss_serpent' ? 2.45 : type === 'wolf' ? 1.15 : 0.96;

  if (meshRoot) {
    meshRoot.scale.setScalar(baseScale);
    root.add(meshRoot);
  }

  // Boss glowing molten crown aura & Rift light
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
  }

  return { root, meshRoot: meshRoot || root, mixer, playAnim, baseScale };
}
