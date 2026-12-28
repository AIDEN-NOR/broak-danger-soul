import * as THREE from 'three';
import { loadVisualGlb, instantiateNormalizedGlb } from '../shared/glbRegistry.js';

const MOUNT_GLB_MAP = {
  mount_warhorse: './assets/models/mounts/q_horse.glb',
  mount_white_wolf: './assets/models/mounts/q_wolf.glb',
  mount_fire_lion: './assets/models/mounts/q_bull.glb',
  mount_golden_stag: './assets/models/mounts/q_stag.glb',
  mount_ice_bear: './assets/models/mounts/q_horse_white.glb',
  mount_young_dragon: './assets/models/ancient_dragon.glb'
};

/**
 * 6 Original Animated Mounts with rider attachment socket ('RiderSocket')
 * and Idle / Walk / Gallop animations:
 * 1. Боевой конь       2. Белый волк      3. Огненный лев
 * 4. Золотой олень     5. Ледяной медведь 6. Молодой дракон
 */

export const MOUNTS_CATALOG = [
  { id: 'mount_warhorse', name: 'Боевой конь', rarity: 'rare', color: 0x5c3a22, armor: 0x8c9cb0, accent: 0x3b82f6, style: 'horse', priceDemo: 1100 },
  { id: 'mount_white_wolf', name: 'Белый волк', rarity: 'rare', color: 0xe6edf5, armor: 0x385878, accent: 0x6ee7ff, style: 'wolf', priceDemo: 1200 },
  { id: 'mount_fire_lion', name: 'Огненный лев', rarity: 'epic', color: 0xc9641c, armor: 0xffcf54, accent: 0xff4514, style: 'lion', priceDemo: 1850 },
  { id: 'mount_golden_stag', name: 'Золотой олень', rarity: 'epic', color: 0xd9a848, armor: 0xf5ecd6, accent: 0xffe885, style: 'stag', priceDemo: 1950 },
  { id: 'mount_ice_bear', name: 'Ледяной медведь', rarity: 'epic', color: 0xd8f0fc, armor: 0x2b6b94, accent: 0x7eeeff, style: 'bear', priceDemo: 1800 },
  { id: 'mount_young_dragon', name: 'Молодой дракон', rarity: 'legendary', color: 0x7c1914, armor: 0x2e141a, accent: 0xff6e2b, style: 'dragon', priceDemo: 3200 }
];

export function createCosmeticMount(mountId) {
  const def = MOUNTS_CATALOG.find((m) => m.id === mountId) || MOUNTS_CATALOG[0];
  const root = new THREE.Group();
  root.name = `CosmeticMount_${def.id}`;

  const riderSocket = new THREE.Group();
  riderSocket.name = 'RiderSocket';
  riderSocket.position.set(0, 1.48, -0.05);
  root.add(riderSocket);

  let mixer = null;
  let actions = {};
  let animMode = 'idle';

  const applyClip = (mode) => {
    const keys = Object.keys(actions);
    if (!keys.length) return;
    const match =
      mode === 'gallop' ? keys.find((k) => /gallop|run/i.test(k)) :
      mode === 'walk' ? keys.find((k) => /walk/i.test(k)) :
      keys.find((k) => /idle/i.test(k));
    const chosen = actions[match || keys[0]];
    for (const act of Object.values(actions)) {
      if (act === chosen) act.reset().fadeIn(0.2).play();
      else act.fadeOut(0.2);
    }
  };

  const url = MOUNT_GLB_MAP[def.id] || './assets/models/mounts/q_horse.glb';
  loadVisualGlb(url).then((gltf) => {
    const inst = instantiateNormalizedGlb(gltf, {
      targetHeight: def.id === 'mount_young_dragon' ? 2.4 : 1.95,
      centerY: false,
      tintHex: def.id === 'mount_warhorse' ? null : def.color,
      emissiveHex: def.rarity === 'legendary' || def.rarity === 'epic' ? def.accent : null,
      emissiveIntensity: def.rarity === 'legendary' ? 0.35 : 0.18
    });
    if (inst) {
      root.add(inst.root);
      mixer = inst.mixer;
      actions = inst.actions;
      applyClip(animMode);
    }
  });

  return {
    root,
    def,
    riderSocket,
    setMode(mode) {
      animMode = mode || 'idle';
      applyClip(animMode);
    },
    update(dt, elapsed) {
      if (mixer) mixer.update(dt);
      else root.position.y = Math.sin(elapsed * 2.2) * 0.03;
    }
  };
}

function _unusedMountFallback(mountId) {
  const def = MOUNTS_CATALOG.find((m) => m.id === mountId) || MOUNTS_CATALOG[0];
  const root = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({ color: def.color, roughness: 0.62, metalness: 0.08 });
  const armorMat = new THREE.MeshStandardMaterial({ color: def.armor, roughness: 0.34, metalness: 0.72 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: def.accent,
    emissive: def.accent,
    emissiveIntensity: def.rarity === 'legendary' ? 0.85 : 0.45,
    roughness: 0.25
  });

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const isBear = def.style === 'bear';
  const isDragon = def.style === 'dragon';
  const torsoH = isBear ? 1.05 : 1.18;

  // Sculpted torso + saddle barding
  const torso = new THREE.Mesh(
    new THREE.BoxGeometry(isBear ? 1.05 : 0.78, isBear ? 0.82 : 0.66, isBear ? 1.75 : 1.95),
    bodyMat
  );
  torso.position.y = torsoH;
  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.16, 0.74), armorMat);
  saddle.position.set(0, torsoH + (isBear ? 0.42 : 0.34), -0.05);
  bodyGroup.add(torso, saddle);

  // Rider attachment socket cleanly positioned on the saddle
  const riderSocket = new THREE.Group();
  riderSocket.name = 'RiderSocket';
  riderSocket.position.set(0, torsoH + (isBear ? 0.48 : 0.40), -0.05);
  bodyGroup.add(riderSocket);

  // Neck & Head
  const headPivot = new THREE.Group();
  headPivot.position.set(0, torsoH + 0.18, 0.88);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.30, isBear ? 0.42 : 0.74, 8), bodyMat);
  neck.rotation.x = 0.55;
  neck.position.set(0, 0.22, 0.16);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.32, 0.58), bodyMat);
  head.position.set(0, 0.52, 0.42);
  headPivot.add(neck, head);

  if (def.style === 'lion') {
    const mane = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), accentMat);
    mane.position.set(0, 0.42, 0.22);
    headPivot.add(mane);
  } else if (def.style === 'stag') {
    for (const s of [-1, 1]) {
      const antler = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.82, 5), accentMat);
      antler.position.set(s * 0.26, 0.88, 0.36);
      antler.rotation.z = -s * 0.45;
      headPivot.add(antler);
    }
  } else if (def.style === 'horse') {
    const barding = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.48), armorMat);
    barding.position.set(0, 0.64, 0.48);
    headPivot.add(barding);
  }
  bodyGroup.add(headPivot);

  // Tail
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.11, isDragon ? 1.45 : 0.85, 6), isDragon ? bodyMat : accentMat);
  tail.rotation.x = isDragon ? -Math.PI / 2.2 : -Math.PI / 3.4;
  tail.position.set(0, torsoH + 0.05, -1.18);
  bodyGroup.add(tail);

  // Dragon Wings if Young Dragon
  let wingL = null, wingR = null;
  if (isDragon) {
    wingL = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.95), accentMat);
    wingL.material.side = THREE.DoubleSide;
    wingL.position.set(-1.05, torsoH + 0.45, 0.1);
    wingL.rotation.x = -0.35;
    wingR = wingL.clone();
    wingR.position.x = 1.05;
    bodyGroup.add(wingL, wingR);
  }

  // 4 Articulated Legs
  const legs = [];
  const legPos = [
    [-0.32, 0.72, 1], [0.32, 0.72, -1],
    [-0.32, -0.72, -1], [0.32, -0.72, 1]
  ];
  for (const [lx, lz, phase] of legPos) {
    const legPivot = new THREE.Group();
    legPivot.position.set(lx, torsoH - 0.15, lz);
    const legMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(isBear ? 0.16 : 0.11, isBear ? 0.14 : 0.08, torsoH - 0.15, 8),
      bodyMat
    );
    legMesh.position.y = -(torsoH - 0.15) / 2;
    legPivot.add(legMesh);
    bodyGroup.add(legPivot);
    legs.push({ pivot: legPivot, phase });
  }

  root.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  let animMode = 'idle';
  return {
    root,
    def,
    riderSocket,
    setMode(mode) {
      animMode = mode || 'idle';
    },
    update(dt, elapsed) {
      const freq = animMode === 'gallop' ? 11.5 : animMode === 'walk' ? 6.2 : 2.0;
      const amp = animMode === 'gallop' ? 0.62 : animMode === 'walk' ? 0.32 : 0.03;

      bodyGroup.position.y = animMode === 'idle'
        ? Math.sin(elapsed * 2.0) * 0.03
        : Math.abs(Math.sin(elapsed * freq)) * (animMode === 'gallop' ? 0.18 : 0.08);

      for (const leg of legs) {
        leg.pivot.rotation.x = Math.sin(elapsed * freq + leg.phase * 1.4) * amp;
      }
      headPivot.rotation.x = Math.sin(elapsed * freq * 0.5) * (animMode === 'idle' ? 0.05 : 0.12);
      tail.rotation.y = Math.sin(elapsed * (animMode === 'idle' ? 2.5 : 8.0)) * 0.25;
      if (wingL && wingR) {
        const f = Math.sin(elapsed * (animMode === 'gallop' ? 7.5 : 3.2)) * 0.42;
        wingL.rotation.z = f;
        wingR.rotation.z = -f;
      }
    }
  };
}
