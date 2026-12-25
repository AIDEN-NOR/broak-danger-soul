import * as THREE from 'three';
import { cloneModelScene } from '../engine/assetLoader.js';

// Wraps Blender-exported GLB assets with skeletal AnimationMixers, dynamic lights,
// spectral Archangel wings, and quest markers.

export function createHeroModel(models) {
  const root = new THREE.Group();
  let mixer = null;
  const actions = {};

  const gltf = models.hero;
  const meshRoot = cloneModelScene(gltf, true);
  if (meshRoot) {
    // Blender faces +Y (which maps to -Z or +Z on glTF Y-up); orient cleanly to face +Z
    meshRoot.rotation.y = Math.PI;
    root.add(meshRoot);

    if (gltf.animations && gltf.animations.length > 0) {
      mixer = new THREE.AnimationMixer(meshRoot);
      gltf.animations.forEach((clip) => {
        actions[clip.name] = mixer.clipAction(clip);
      });
      if (actions.Idle) {
        actions.Idle.play();
      }
    }
  }

  // Dynamic glowing light for Hero's Burned Right Hand (triggers Aion Bloom!)
  const handGlow = new THREE.PointLight(0xff5219, 3.2, 9);
  handGlow.position.set(0.55, 1.15, 0.25);
  root.add(handGlow);

  // Luminous Multi-Feather Spectral Archangel Wings (Skill [5] — Dual Light & Ash Flame!)
  const wingsGroup = new THREE.Group();
  wingsGroup.position.set(0, 1.68, -0.35);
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
      const len = 2.4 - i * 0.22;
      const feather = new THREE.Mesh(new THREE.ConeGeometry(0.18 - i * 0.018, len, 5), mat);
      feather.rotation.z = side * (1.02 + i * 0.19);
      feather.position.set(side * (1.1 + i * 0.14), 0.55 - i * 0.24, -0.14 * i);
      w.add(feather);
    }
    return w;
  };
  const leftWing = makeWing(-1, wingLeftMat);
  const rightWing = makeWing(1, wingRightMat);
  wingsGroup.add(leftWing, rightWing);
  root.add(wingsGroup);

  // Moral Choice Glowing Aura Ring under hero
  const auraRing = new THREE.Mesh(
    new THREE.RingGeometry(0.82, 1.05, 32),
    new THREE.MeshBasicMaterial({ color: 0xffd27d, side: THREE.DoubleSide, transparent: true, opacity: 0.0 })
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.09;
  root.add(auraRing);

  let currentAnim = 'Idle';
  const playAnim = (name, fade = 0.15) => {
    if (!mixer || !actions[name] || currentAnim === name) return;
    if (actions[currentAnim]) actions[currentAnim].fadeOut(fade);
    actions[name].reset().fadeIn(fade).play();
    currentAnim = name;
  };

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
  const meshRoot = cloneModelScene(models.hermit);
  if (meshRoot) {
    meshRoot.rotation.y = Math.PI;
    root.add(meshRoot);
  }

  // Warm lantern light
  const lanternLight = new THREE.PointLight(0xffcb66, 3.2, 11);
  lanternLight.position.set(-0.7, 2.1, -0.4);
  root.add(lanternLight);

  // Floating Golden WoW-style Quest Marker "!"
  const questMarker = new THREE.Group();
  questMarker.position.y = 3.2;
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

  return { root, questMarker };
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
    new THREE.TorusGeometry(1.05, 0.05, 8, 28),
    new THREE.MeshBasicMaterial({ color: 0xa8ffff })
  );
  halo.position.y = 2.2;
  root.add(halo);

  const chains = new THREE.Mesh(
    new THREE.TorusGeometry(1.3, 0.09, 8, 24),
    new THREE.MeshStandardMaterial({ color: 0x261229, emissive: 0xb81a7a, emissiveIntensity: 1.6 })
  );
  chains.position.y = 2.2;
  chains.rotation.x = 0.65;
  root.add(chains);

  return { root, core, halo, chains };
}

export function createEnemyModel(type, models) {
  const root = new THREE.Group();
  const gltf = models[type];
  const meshRoot = cloneModelScene(gltf);

  if (meshRoot) {
    meshRoot.rotation.y = Math.PI;
    if (type === 'boss_serpent') {
      meshRoot.scale.setScalar(1.15);
    }
    root.add(meshRoot);
  }

  // Boss glowing core light
  if (type === 'boss_serpent') {
    const bossGlow = new THREE.PointLight(0xff4214, 5.5, 22);
    bossGlow.position.set(0, 4.5, 1.5);
    root.add(bossGlow);
  }

  return { root, meshRoot: meshRoot || root };
}
