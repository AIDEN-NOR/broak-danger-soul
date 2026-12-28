import * as THREE from 'three';
import { RARITY_PALETTE } from '../shared/pbrUtils.js';
import { loadVisualGlb, instantiateNormalizedGlb } from '../shared/glbRegistry.js';

const WEAPON_GLB_MAP = {
  staff: {
    common: './assets/models/weapons/q_spear.glb',
    rare: './assets/models/weapons/q_spear.glb',
    epic: './assets/models/weapons/q_scythe.glb',
    legendary: './assets/models/weapons/q_scythe.glb'
  },
  sword: {
    common: './assets/models/weapons/q_sword.glb',
    rare: './assets/models/weapons/q_sword_big.glb',
    epic: './assets/models/weapons/q_sword_golden.glb',
    legendary: './assets/models/weapons/q_claymore.glb'
  },
  axe: {
    common: './assets/models/weapons/q_axe.glb',
    rare: './assets/models/weapons/q_axe_double.glb',
    epic: './assets/models/weapons/q_axe_golden.glb',
    legendary: './assets/models/weapons/q_axe_golden.glb'
  },
  tome: {
    common: './assets/models/weapons/q_book1.glb',
    rare: './assets/models/weapons/q_book1.glb',
    epic: './assets/models/weapons/q_book2.glb',
    legendary: './assets/models/weapons/q_book2.glb'
  },
  orb: {
    common: './assets/models/weapons/q_crystal.glb',
    rare: './assets/models/weapons/q_crystal.glb',
    epic: './assets/models/weapons/q_crystal.glb',
    legendary: './assets/models/weapons/q_crystal.glb'
  },
  bow: {
    common: './assets/models/weapons/q_bow_wood.glb',
    rare: './assets/models/weapons/q_bow_wood.glb',
    epic: './assets/models/weapons/q_bow_golden.glb',
    legendary: './assets/models/weapons/q_bow_evil.glb'
  }
};

/**
 * 34 Original Fantasy Weapons Collection:
 * - 10 Magic Staffs
 * -  6 Swords
 * -  4 Axes
 * -  5 Magic Tomes
 * -  5 Magic Orbs
 * -  4 Bows
 * Includes all 7 signature Legendaries with unique geometry & animated elements.
 */

export const WEAPON_CATALOG = [
  // === 10 MAGIC STAFFS ===
  { id: 'wpn_staff_novice', name: 'Посох Ученика', type: 'staff', rarity: 'common', color: 0x6b4c32, accent: 0x9ec5e8, priceDemo: 180 },
  { id: 'wpn_staff_birch', name: 'Берёзовый Жезл Руси', type: 'staff', rarity: 'common', color: 0x8c7356, accent: 0x74d48c, priceDemo: 220 },
  { id: 'wpn_staff_fort', name: 'Жезл Княжьего Стража', type: 'staff', rarity: 'rare', color: 0x2f4d82, accent: 0x5cc4ff, priceDemo: 480 },
  { id: 'wpn_staff_frost', name: 'Посох Инея Северограда', type: 'staff', rarity: 'rare', color: 0x3b729c, accent: 0x8cf0ff, priceDemo: 540 },
  { id: 'wpn_staff_sun', name: 'Скипетр Солнцеграда', type: 'staff', rarity: 'epic', color: 0xb88628, accent: 0xffe478, priceDemo: 980 },
  { id: 'wpn_staff_amber', name: 'Янтарный Посох Хранителя', type: 'staff', rarity: 'epic', color: 0x8f4318, accent: 0xffa638, priceDemo: 1050 },
  { id: 'wpn_staff_volcano', name: 'Сердце вулкана', type: 'staff', rarity: 'legendary', color: 0x261214, accent: 0xff4514, legendaryStyle: 'volcano', priceDemo: 2400 },
  { id: 'wpn_staff_ice_eternity', name: 'Ледяная вечность', type: 'staff', rarity: 'legendary', color: 0x1e4c73, accent: 0x7eeeff, legendaryStyle: 'crystal', priceDemo: 2450 },
  { id: 'wpn_staff_sky_rift', name: 'Разлом небосвода', type: 'staff', rarity: 'legendary', color: 0x2a184d, accent: 0x9c6bff, legendaryStyle: 'rift', priceDemo: 2600 },
  { id: 'wpn_staff_forgotten_quill', name: 'Перо забытого мира', type: 'staff', rarity: 'legendary', color: 0xf2e8d0, accent: 0x5ef0ff, legendaryStyle: 'quill', priceDemo: 2900 },

  // === 6 SWORDS ===
  { id: 'wpn_sword_iron', name: 'Клинок Ополченца', type: 'sword', rarity: 'common', color: 0x8c96a4, accent: 0x6b4c32, priceDemo: 190 },
  { id: 'wpn_sword_knight', name: 'Меч Дружины Форта', type: 'sword', rarity: 'rare', color: 0x6d8bb5, accent: 0x4db8ff, priceDemo: 520 },
  { id: 'wpn_sword_jarl', name: 'Ледяной Клинок Ярла', type: 'sword', rarity: 'epic', color: 0x52b8e0, accent: 0xc2f6ff, priceDemo: 1100 },
  { id: 'wpn_sword_emperor', name: 'Солнечный Фламберг', type: 'sword', rarity: 'epic', color: 0xd9a434, accent: 0xfff09c, priceDemo: 1180 },
  { id: 'wpn_sword_last_dawn', name: 'Последний рассвет', type: 'sword', rarity: 'legendary', color: 0xfff0c2, accent: 0xff9838, legendaryStyle: 'dawn', priceDemo: 2550 },
  { id: 'wpn_sword_dragon_fang', name: 'Клык древнего дракона', type: 'sword', rarity: 'legendary', color: 0x6e1414, accent: 0xff5a1f, legendaryStyle: 'dragon', priceDemo: 2700 },

  // === 4 AXES ===
  { id: 'wpn_axe_wood', name: 'Секира Дровосека', type: 'axe', rarity: 'common', color: 0x7a7e85, accent: 0x5c3c22, priceDemo: 200 },
  { id: 'wpn_axe_nord', name: 'Боевой Топор Севера', type: 'axe', rarity: 'rare', color: 0x4e7aa1, accent: 0x8ce8ff, priceDemo: 560 },
  { id: 'wpn_axe_corsair', name: 'Абордажная Секира Аскелада', type: 'axe', rarity: 'epic', color: 0x7d2630, accent: 0xffcf54, priceDemo: 1080 },
  { id: 'wpn_axe_obsidian', name: 'Колун Обсидиановой Бездны', type: 'axe', rarity: 'legendary', color: 0x1c101e, accent: 0xff3b1f, legendaryStyle: 'volcano', priceDemo: 2350 },

  // === 5 MAGIC TOMES ===
  { id: 'wpn_tome_notes', name: 'Тетрадь Переписчика', type: 'tome', rarity: 'common', color: 0x63442a, accent: 0xd9cbb0, priceDemo: 170 },
  { id: 'wpn_tome_frost', name: 'Свиток Зимних Рун', type: 'tome', rarity: 'rare', color: 0x26547c, accent: 0x7ce8ff, priceDemo: 490 },
  { id: 'wpn_tome_sun', name: 'Кодекс Золотой Династии', type: 'tome', rarity: 'epic', color: 0xa87420, accent: 0xffe484, priceDemo: 1020 },
  { id: 'wpn_tome_ash', name: 'Гримуар Пепельного Пламени', type: 'tome', rarity: 'legendary', color: 0x3b0e14, accent: 0xff5414, legendaryStyle: 'volcano', priceDemo: 2300 },
  { id: 'wpn_tome_eternity', name: 'Том Забытых Созвездий', type: 'tome', rarity: 'legendary', color: 0x162445, accent: 0x6ef4ff, legendaryStyle: 'quill', priceDemo: 2650 },

  // === 5 MAGIC ORBS ===
  { id: 'wpn_orb_quartz', name: 'Кварцевая Сфера', type: 'orb', rarity: 'common', color: 0xa6b8cc, accent: 0xdff2ff, priceDemo: 185 },
  { id: 'wpn_orb_tide', name: 'Сфера Морского Прилива', type: 'orb', rarity: 'rare', color: 0x247ba0, accent: 0x6ee7ff, priceDemo: 510 },
  { id: 'wpn_orb_solar', name: 'Ядро Солнечной Обсерватории', type: 'orb', rarity: 'epic', color: 0xd99b26, accent: 0xfff2a6, priceDemo: 1120 },
  { id: 'wpn_orb_dragon', name: 'Сердце Огненного Змея', type: 'orb', rarity: 'legendary', color: 0x992014, accent: 0xff6e2b, legendaryStyle: 'dragon', priceDemo: 2400 },
  { id: 'wpn_orb_void_eye', name: 'Око Пустоты', type: 'orb', rarity: 'legendary', color: 0x240c45, accent: 0xc066ff, legendaryStyle: 'rift', priceDemo: 2850 },

  // === 4 BOWS ===
  { id: 'wpn_bow_hunter', name: 'Лук Лесного Охотника', type: 'bow', rarity: 'common', color: 0x6b4a2b, accent: 0xc2b294, priceDemo: 195 },
  { id: 'wpn_bow_wolf', name: 'Клыкастый Лук Скалозуба', type: 'bow', rarity: 'rare', color: 0x523620, accent: 0x74d48c, priceDemo: 540 },
  { id: 'wpn_bow_glacier', name: 'Морозный Лук Ветров', type: 'bow', rarity: 'epic', color: 0x3b8cc4, accent: 0xbef4ff, priceDemo: 1090 },
  { id: 'wpn_bow_starlight', name: 'Лук Звёздного Заката', type: 'bow', rarity: 'legendary', color: 0x2c1b4d, accent: 0xffcf54, legendaryStyle: 'dawn', priceDemo: 2500 }
];

export function createWeaponMesh(weaponId) {
  const def = WEAPON_CATALOG.find((w) => w.id === weaponId) || WEAPON_CATALOG[0];
  const rp = RARITY_PALETTE[def.rarity] || RARITY_PALETTE.common;
  const g = new THREE.Group();
  g.name = `Weapon_${def.id}`;
  g.userData.weaponDef = def;

  // Load real sculpted Quaternius CC0 GLB weapon asynchronously into this group
  const url = WEAPON_GLB_MAP[def.type]?.[def.rarity] || './assets/models/weapons/q_sword.glb';
  const targetH = def.type === 'tome' || def.type === 'orb' ? 0.58 : def.type === 'staff' ? 1.95 : 1.52;
  loadVisualGlb(url).then((gltf) => {
    const inst = instantiateNormalizedGlb(gltf, {
      targetHeight: targetH,
      centerY: true,
      tintHex: def.color,
      emissiveHex: def.rarity === 'epic' || def.rarity === 'legendary' ? def.accent : null,
      emissiveIntensity: rp.emissiveIntensity * 0.45
    });
    if (inst) {
      g.add(inst.root);
    }
  });
  return g;
}

// Legacy fallback preserved below if ever needed offline
function _unusedFallback(def) {
  const g = new THREE.Group();
  const rp = RARITY_PALETTE[def.rarity] || RARITY_PALETTE.common;

  const baseMat = new THREE.MeshStandardMaterial({
    color: def.color,
    roughness: def.rarity === 'common' ? 0.72 : 0.34,
    metalness: def.type === 'sword' || def.type === 'axe' ? 0.82 : 0.45
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: def.accent,
    emissive: def.accent,
    emissiveIntensity: Math.max(0.25, rp.emissiveIntensity),
    roughness: 0.2,
    metalness: 0.55
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: def.rarity === 'legendary' ? 0xf5c85b : 0xb5c2d4,
    roughness: 0.25,
    metalness: 0.9
  });

  if (def.type === 'staff') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.044, 1.95, 10), baseMat);
    g.add(shaft);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.022, 8, 16), metalMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.78;
    g.add(collar);
    // Unique head finial
    if (def.legendaryStyle === 'quill') {
      const feather = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.58, 6), accentMat);
      feather.scale.set(0.35, 1.0, 1.2);
      feather.position.y = 1.18;
      feather.rotation.z = -0.22;
      g.add(feather);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.02, 8, 24, Math.PI * 1.6), metalMat);
      ring.position.y = 1.06;
      g.add(ring);
    } else if (def.legendaryStyle === 'volcano' || def.legendaryStyle === 'rift') {
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 1), accentMat);
      core.position.y = 1.08;
      core.name = 'WeaponCore';
      g.add(core);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        const prong = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.38, 5), metalMat);
        prong.position.set(Math.cos(a) * 0.16, 1.04, Math.sin(a) * 0.16);
        prong.rotation.z = -Math.cos(a) * 0.4;
        prong.rotation.x = Math.sin(a) * 0.4;
        g.add(prong);
      }
    } else {
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), accentMat);
      crystal.scale.set(0.85, 1.45, 0.85);
      crystal.position.y = 1.08;
      crystal.name = 'WeaponCore';
      g.add(crystal);
      const cradle = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.018, 6, 18), metalMat);
      cradle.position.y = 1.06;
      g.add(cradle);
    }
  } else if (def.type === 'sword') {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, 0.34, 8), baseMat);
    grip.position.y = -0.58;
    const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), metalMat);
    pommel.position.y = -0.78;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.08), metalMat);
    guard.position.y = -0.38;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.28, 0.035), baseMat);
    blade.position.y = 0.28;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.28, 4), accentMat);
    tip.rotation.y = Math.PI / 4;
    tip.position.y = 1.05;
    const fuller = new THREE.Mesh(new THREE.BoxGeometry(0.035, 1.05, 0.045), accentMat);
    fuller.position.y = 0.25;
    g.add(grip, pommel, guard, blade, tip, fuller);
  } else if (def.type === 'axe') {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.042, 1.72, 8), baseMat);
    g.add(handle);
    for (const s of [-1, 1]) {
      const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.16, 0.05, 10, 1, false, 0, Math.PI), metalMat);
      blade.rotation.z = Math.PI / 2;
      blade.rotation.y = s > 0 ? 0 : Math.PI;
      blade.position.set(s * 0.14, 0.56, 0);
      g.add(blade);
    }
    const edgeGlow = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), accentMat);
    edgeGlow.position.y = 0.62;
    g.add(edgeGlow);
  } else if (def.type === 'tome') {
    const coverL = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.46, 0.035), baseMat);
    coverL.position.set(-0.14, 0, 0);
    coverL.rotation.y = 0.35;
    const coverR = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.46, 0.035), baseMat);
    coverR.position.set(0.14, 0, 0);
    coverR.rotation.y = -0.35;
    const pages = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.41, 0.045),
      new THREE.MeshStandardMaterial({ color: 0xf5eed8, roughness: 0.85 })
    );
    pages.position.z = 0.04;
    const sigil = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), accentMat);
    sigil.position.set(0, 0.05, 0.18);
    sigil.name = 'WeaponCore';
    g.add(coverL, coverR, pages, sigil);
  } else if (def.type === 'orb') {
    const sphere = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 2), accentMat);
    sphere.name = 'WeaponCore';
    const ringA = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.022, 8, 28), metalMat);
    const ringB = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.016, 8, 28), baseMat);
    ringB.rotation.x = Math.PI / 3;
    ringB.rotation.y = Math.PI / 4;
    g.add(sphere, ringA, ringB);
  } else if (def.type === 'bow') {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.82, -0.14),
      new THREE.Vector3(0, -0.36, 0.22),
      new THREE.Vector3(0, 0, 0.16),
      new THREE.Vector3(0, 0.36, 0.22),
      new THREE.Vector3(0, 0.82, -0.14)
    ]);
    const limbs = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.032, 8, false), baseMat);
    const stringPts = [new THREE.Vector3(0, -0.82, -0.14), new THREE.Vector3(0, 0.82, -0.14)];
    const string = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(stringPts),
      new THREE.LineBasicMaterial({ color: def.accent })
    );
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), accentMat);
    gem.position.set(0, 0, 0.22);
    g.add(limbs, string, gem);
  }

  g.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return g;
}
