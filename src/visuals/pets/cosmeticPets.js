import * as THREE from 'three';
import { loadVisualGlb, instantiateNormalizedGlb } from '../shared/glbRegistry.js';

const PET_GLB_MAP = {
  pet_baby_dragon: './assets/models/ancient_dragon.glb',
  pet_ice_fox: './assets/models/pets/q_fox.glb',
  pet_fire_phoenix: './assets/models/pets/q_whale.glb',
  pet_flying_tome: './assets/models/pets/q_book_open.glb',
  pet_magic_cat: './assets/models/pets/q_shiba.glb',
  pet_wolf_pup: './assets/models/pets/q_husky.glb',
  pet_crystal_golem: './assets/models/weapons/q_crystal.glb',
  pet_golden_owl: './assets/models/pets/q_fox.glb',
  pet_star_whale: './assets/models/pets/q_whale.glb',
  pet_little_panda: './assets/models/pets/q_shiba.glb'
};

/**
 * 10 Animated Cosmetic Pets with:
 * - Unique silhouette & signature particles (smoke, snowflakes, feathers, pages, sparks, cracks, starlight)
 * - Smooth follow AI, stop reaction, idle animation & automatic teleport catch-up (>18m)
 */

export const PETS_CATALOG = [
  { id: 'pet_baby_dragon', name: 'Маленький дракон', rarity: 'legendary', feature: 'Выпускает дым', color: 0x992418, accent: 0xff7824, hover: 0.75, priceDemo: 1900 },
  { id: 'pet_ice_fox', name: 'Ледяная лисица', rarity: 'epic', feature: 'Оставляет снежинки', color: 0xb8eeff, accent: 0x45b8f0, hover: 0.0, priceDemo: 1250 },
  { id: 'pet_fire_phoenix', name: 'Огненный феникс', rarity: 'legendary', feature: 'Светящиеся перья', color: 0xff5a14, accent: 0xffe46b, hover: 1.55, priceDemo: 2100 },
  { id: 'pet_flying_tome', name: 'Летающая книга', rarity: 'epic', feature: 'Перелистывает страницы', color: 0x3a245c, accent: 0x6ef4ff, hover: 1.25, priceDemo: 1180 },
  { id: 'pet_magic_cat', name: 'Магический кот', rarity: 'rare', feature: 'Играет с искрами', color: 0x262038, accent: 0xc084fc, hover: 0.0, priceDemo: 780 },
  { id: 'pet_wolf_pup', name: 'Волчонок', rarity: 'rare', feature: 'Реагирует на движение героя', color: 0x7c8594, accent: 0xe6edf5, hover: 0.0, priceDemo: 740 },
  { id: 'pet_crystal_golem', name: 'Кристальный голем', rarity: 'epic', feature: 'Светящиеся трещины', color: 0x3b4860, accent: 0x45f0df, hover: 0.0, priceDemo: 1320 },
  { id: 'pet_golden_owl', name: 'Золотая сова', rarity: 'epic', feature: 'Парит над плечом', color: 0xd9a434, accent: 0xfff4b8, hover: 1.72, priceDemo: 1290 },
  { id: 'pet_star_whale', name: 'Звёздный кит', rarity: 'legendary', feature: 'Плавает в воздухе', color: 0x223878, accent: 0x8ef2ff, hover: 1.45, priceDemo: 2300 },
  { id: 'pet_little_panda', name: 'Маленькая панда', rarity: 'rare', feature: 'Уникальные анимации ожидания', color: 0xf2f4f8, accent: 0x1c1c24, hover: 0.0, priceDemo: 850 }
];

function buildPetMesh(def) {
  const g = new THREE.Group();
  const mainMat = new THREE.MeshStandardMaterial({ color: def.color, roughness: 0.52, metalness: 0.14 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: def.accent,
    emissive: def.accent,
    emissiveIntensity: def.rarity === 'legendary' ? 0.85 : 0.42,
    roughness: 0.28,
    metalness: 0.35
  });
  const parts = {};

  if (def.id === 'pet_flying_tome') {
    const coverL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.42), mainMat);
    coverL.position.x = -0.15;
    const coverR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.42), mainMat);
    coverR.position.x = 0.15;
    const page = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.015, 0.38), new THREE.MeshStandardMaterial({ color: 0xfaf2dc }));
    page.position.y = 0.04;
    const rune = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), accentMat);
    rune.position.y = 0.24;
    g.add(coverL, coverR, page, rune);
    parts.wingL = coverL;
    parts.wingR = coverR;
    parts.page = page;
  } else if (def.id === 'pet_star_whale') {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 10), mainMat);
    body.scale.set(0.85, 0.72, 1.65);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.38, 4), accentMat);
    tail.rotation.x = Math.PI / 2;
    tail.scale.set(1.5, 1, 0.28);
    tail.position.z = -0.62;
    const finL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.22), accentMat);
    finL.position.set(-0.34, -0.05, 0.05);
    const finR = finL.clone();
    finR.position.x = 0.34;
    g.add(body, tail, finL, finR);
    parts.tail = tail;
    parts.wingL = finL;
    parts.wingR = finR;
  } else if (def.id === 'pet_fire_phoenix' || def.id === 'pet_golden_owl' || def.id === 'pet_baby_dragon') {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), mainMat);
    body.scale.set(0.85, 0.9, 1.25);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), mainMat);
    head.position.set(0, 0.20, 0.22);
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.045, 0.26), accentMat);
    wingL.position.set(-0.32, 0.08, 0);
    const wingR = wingL.clone();
    wingR.position.x = 0.32;
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.44, 6), accentMat);
    tail.rotation.x = -Math.PI / 2.2;
    tail.position.set(0, 0.04, -0.36);
    g.add(body, head, wingL, wingR, tail);
    parts.head = head;
    parts.wingL = wingL;
    parts.wingR = wingR;
    parts.tail = tail;
  } else if (def.id === 'pet_crystal_golem') {
    const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), mainMat);
    torso.position.y = 0.42;
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), accentMat);
    core.position.set(0, 0.44, 0.20);
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.38, 0.16), mainMat);
    armL.position.set(-0.36, 0.36, 0);
    const armR = armL.clone();
    armR.position.x = 0.36;
    g.add(torso, core, armL, armR);
    parts.core = core;
    parts.wingL = armL;
    parts.wingR = armR;
  } else {
    // Quadruped pets: Ice Fox, Magic Cat, Wolf Pup, Little Panda
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.48), mainMat);
    body.position.y = 0.30;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), mainMat);
    head.position.set(0, 0.46, 0.26);
    const earL = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.14, 5), accentMat);
    earL.position.set(-0.11, 0.62, 0.26);
    const earR = earL.clone();
    earR.position.x = 0.11;
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.36, 6), accentMat);
    tail.rotation.x = -Math.PI / 3;
    tail.position.set(0, 0.36, -0.34);
    g.add(body, head, earL, earR, tail);
    for (const sx of [-0.11, 0.11]) {
      for (const sz of [-0.15, 0.15]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.24, 6), def.id === 'pet_little_panda' ? accentMat : mainMat);
        leg.position.set(sx, 0.12, sz);
        g.add(leg);
      }
    }
    parts.head = head;
    parts.tail = tail;
  }

  g.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return { group: g, parts };
}

export function createCosmeticPet(petId) {
  const def = PETS_CATALOG.find((p) => p.id === petId) || PETS_CATALOG[0];
  const root = new THREE.Group();
  root.name = `CosmeticPet_${def.id}`;
  const body = new THREE.Group();
  root.add(body);

  let petMixer = null;
  const url = PET_GLB_MAP[def.id] || './assets/models/pets/q_fox.glb';
  loadVisualGlb(url).then((gltf) => {
    const inst = instantiateNormalizedGlb(gltf, {
      targetHeight: def.id === 'pet_flying_tome' ? 0.55 : 0.78,
      centerY: def.hover > 0,
      tintHex: def.color,
      emissiveHex: def.accent,
      emissiveIntensity: def.rarity === 'legendary' ? 0.35 : 0.14
    });
    if (inst) {
      body.add(inst.root);
      petMixer = inst.mixer;
      const idleClip = Object.entries(inst.actions).find(([k]) => /idle|swim/i.test(k))?.[1] || Object.values(inst.actions)[0];
      idleClip?.play();
    }
  });
  const parts = {};

  // Signature lightweight particle emitter (smoke / snowflakes / sparks / feathers)
  const pCount = 14;
  const pArr = new Float32Array(pCount * 3);
  for (let i = 0; i < pCount; i++) {
    pArr[i * 3] = (Math.random() - 0.5) * 0.6;
    pArr[i * 3 + 1] = Math.random() * 0.7;
    pArr[i * 3 + 2] = (Math.random() - 0.5) * 0.6;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pArr, 3));
  const emitter = new THREE.Points(
    pGeo,
    new THREE.PointsMaterial({
      color: def.id === 'pet_baby_dragon' ? 0xaaaaaa : def.accent,
      size: 0.075,
      transparent: true,
      opacity: 0.75,
      blending: def.id === 'pet_baby_dragon' ? THREE.NormalBlending : THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  root.add(emitter);

  const vel = new THREE.Vector3();
  let wasMoving = false;
  let stopReactionTimer = 0;

  return {
    root,
    def,
    /**
     * Follow hero smoothly, trigger stop reaction, and teleport if >18m behind!
     */
    update(dt, elapsed, targetPos = null, targetYaw = 0) {
      let moving = false;
      if (targetPos) {
        const offX = Math.cos(targetYaw) * 1.45;
        const offZ = -Math.sin(targetYaw) * 1.45;
        const desiredX = targetPos.x + offX;
        const desiredZ = targetPos.z + offZ;
        const desiredY = (targetPos.y || 0) + def.hover;
        const dist = Math.hypot(desiredX - root.position.x, desiredZ - root.position.z);

        if (dist > 18) {
          // Teleport catch-up when lagging too far
          root.position.set(desiredX, desiredY, desiredZ);
        } else if (dist > 0.35) {
          moving = true;
          const speed = Math.min(10, dist * 3.8);
          root.position.x += ((desiredX - root.position.x) / dist) * speed * dt;
          root.position.z += ((desiredZ - root.position.z) / dist) * speed * dt;
          root.position.y += (desiredY - root.position.y) * Math.min(1, dt * 6);
          root.rotation.y = Math.atan2(desiredX - root.position.x, desiredZ - root.position.z);
        } else {
          root.position.y += (desiredY - root.position.y) * Math.min(1, dt * 5);
        }
      }

      if (wasMoving && !moving) stopReactionTimer = 0.75;
      wasMoving = moving;
      if (stopReactionTimer > 0) stopReactionTimer = Math.max(0, stopReactionTimer - dt);
      if (petMixer) petMixer.update(dt);

      // Idle / hop / wing flap / page flip animations
      const hop = stopReactionTimer > 0 ? Math.abs(Math.sin(stopReactionTimer * Math.PI * 3)) * 0.28 : 0;
      body.position.y = (def.hover > 0 ? Math.sin(elapsed * 2.8) * 0.14 : moving ? Math.abs(Math.sin(elapsed * 10)) * 0.12 : 0) + hop;

      if (parts.wingL && parts.wingR) {
        const f = Math.sin(elapsed * (moving ? 11 : 6.5)) * 0.45;
        parts.wingL.rotation.z = f;
        parts.wingR.rotation.z = -f;
      }
      if (parts.page) parts.page.rotation.z = Math.sin(elapsed * 5.2) * 0.9;
      if (parts.tail) parts.tail.rotation.y = Math.sin(elapsed * (moving ? 9 : 4.2)) * 0.38;
      if (parts.head) parts.head.rotation.z = Math.sin(elapsed * 2.1) * 0.12;
      if (parts.core) parts.core.rotation.y = elapsed * 2.4;

      // Update signature particles
      const pos = emitter.geometry.attributes.position;
      const dirY = def.id === 'pet_ice_fox' ? -0.45 : 0.55;
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i) + dirY * dt;
        if (y > 0.95) y = 0.05;
        if (y < -0.25) y = 0.75;
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
    }
  };
}
