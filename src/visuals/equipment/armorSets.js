import * as THREE from 'three';
import { RARITY_PALETTE, getProceduralTexture, disposeObject3D, harmonizeMaterialToGameStyle } from '../shared/pbrUtils.js';
import { loadVisualGlb, instantiateNormalizedGlb } from '../shared/glbRegistry.js';

const ARMOR_GLB_BY_SILHOUETTE = {
  cloth: { relic: './assets/models/equipment/q_armor_leather.glb', helm: './assets/models/equipment/q_helmet1.glb' },
  plate: { relic: './assets/models/equipment/q_armor_metal.glb', helm: './assets/models/equipment/q_helmet2.glb' },
  fangs: { relic: './assets/models/equipment/q_armor_leather.glb', helm: './assets/models/equipment/q_helmet1.glb' },
  crystal: { relic: './assets/models/equipment/q_armor_metal2.glb', helm: './assets/models/equipment/q_crown.glb' },
  imperial: { relic: './assets/models/equipment/q_armor_golden.glb', helm: './assets/models/equipment/q_crown.glb' },
  dragon: { relic: './assets/models/equipment/q_armor_black.glb', helm: './assets/models/equipment/q_helmet3.glb' },
  obsidian: { relic: './assets/models/equipment/q_armor_black.glb', helm: './assets/models/equipment/q_helmet3.glb' },
  celestial: { relic: './assets/models/equipment/q_armor_golden.glb', helm: './assets/models/equipment/q_crown.glb' },
  void: { relic: './assets/models/equipment/q_armor_black.glb', helm: './assets/models/equipment/q_helmet3.glb' },
  final_scribe: { relic: './assets/models/equipment/q_armor_metal2.glb', helm: './assets/models/equipment/q_crown.glb' }
};

/**
 * Modular 3D Armor Set System — 10 Unique Visual Sets + 4 Rarity Gradations
 * Compatible with existing slots: helm, shoulder, relic (chest), hand, legs, feet, cape, stigma.
 * Pure visual layer — stats & economy remain untouched (Codex's domain).
 */

export const ARMOR_SETS = [
  {
    id: 'set_apprentice_scribe',
    name: 'Ученик Переписчика',
    rarity: 'common',
    style: 'Простая ткань и кожа',
    primary: 0x3b4863,
    secondary: 0x6b4c32,
    trim: 0x9fa8b8,
    emissive: 0x000000,
    tex: 'leather',
    silhouette: 'cloth',
    priceDemo: 250
  },
  {
    id: 'set_fort_guardian',
    name: 'Страж Княжьего Форта',
    rarity: 'rare',
    style: 'Сталь и синий текстиль',
    primary: 0x264b8c,
    secondary: 0x8d9bb0,
    trim: 0xc9d6e8,
    emissive: 0x1e5ea8,
    tex: 'leather',
    silhouette: 'plate',
    priceDemo: 650
  },
  {
    id: 'set_cragtooth_ranger',
    name: 'Следопыт Скалозуба',
    rarity: 'rare',
    style: 'Мех, кожа, клыки',
    primary: 0x5c3c24,
    secondary: 0x3b2c20,
    trim: 0xebe1c8,
    emissive: 0x2b5c2e,
    tex: 'leather',
    silhouette: 'fangs',
    priceDemo: 720
  },
  {
    id: 'set_eternal_winter',
    name: 'Хранитель вечной зимы',
    rarity: 'epic',
    style: 'Ледяные кристаллы',
    primary: 0x2f7ea8,
    secondary: 0x9ce8ff,
    trim: 0xdff8ff,
    emissive: 0x38bdf8,
    tex: 'ice',
    silhouette: 'crystal',
    priceDemo: 1200
  },
  {
    id: 'set_golden_empire_mage',
    name: 'Маг Золотой Империи',
    rarity: 'epic',
    style: 'Золото и бирюза',
    primary: 0x157a7c,
    secondary: 0xe6b94c,
    trim: 0xffe48c,
    emissive: 0xd99b26,
    tex: 'runes',
    silhouette: 'imperial',
    priceDemo: 1350
  },
  {
    id: 'set_dragon_heir',
    name: 'Наследник Дракона',
    rarity: 'legendary',
    style: 'Красная драконья чешуя',
    primary: 0x8f1d18,
    secondary: 0x381212,
    trim: 0xffa638,
    emissive: 0xff4b14,
    tex: 'scales',
    silhouette: 'dragon',
    priceDemo: 2200
  },
  {
    id: 'set_ash_lord',
    name: 'Повелитель Пепла',
    rarity: 'legendary',
    style: 'Обсидиан и раскалённые трещины',
    primary: 0x1a121c,
    secondary: 0x2d1a22,
    trim: 0xff5414,
    emissive: 0xff380a,
    tex: 'obsidian',
    silhouette: 'obsidian',
    priceDemo: 2400
  },
  {
    id: 'set_eternity_keeper',
    name: 'Хранитель Вечности',
    rarity: 'legendary',
    style: 'Белое золото и светящиеся письмена',
    primary: 0xf2ebd9,
    secondary: 0xe8c974,
    trim: 0x7ef0ff,
    emissive: 0x6ee7ff,
    tex: 'runes',
    silhouette: 'celestial',
    priceDemo: 2650
  },
  {
    id: 'set_void_sovereign',
    name: 'Властелин Пустоты',
    rarity: 'legendary',
    style: 'Фиолетовые кристаллы и космические частицы',
    primary: 0x23103b,
    secondary: 0x7d3cff,
    trim: 0xd0a2ff,
    emissive: 0xa855f7,
    tex: 'obsidian',
    silhouette: 'void',
    priceDemo: 2800
  },
  {
    id: 'set_last_scribe',
    name: 'Последний Переписчик',
    rarity: 'legendary',
    style: 'Уникальная финальная броня',
    primary: 0x162445,
    secondary: 0xf5c85b,
    trim: 0x6ef4ff,
    emissive: 0x45d4ff,
    tex: 'runes',
    silhouette: 'final_scribe',
    priceDemo: 3500
  }
];

function makeArmorMaterials(setDef, rarityOverride) {
  const rarity = rarityOverride || setDef.rarity;
  const rp = RARITY_PALETTE[rarity] || RARITY_PALETTE.common;
  const map = getProceduralTexture(setDef.tex);

  const mainMat = harmonizeMaterialToGameStyle(new THREE.MeshStandardMaterial({
    map,
    color: setDef.primary,
    roughness: rarity === 'common' ? 0.82 : rarity === 'rare' ? 0.56 : 0.44,
    metalness: setDef.silhouette === 'cloth' ? 0.1 : rarity === 'common' ? 0.25 : 0.55
  }));
  const trimMat = harmonizeMaterialToGameStyle(new THREE.MeshStandardMaterial({
    color: setDef.trim,
    roughness: rarity === 'common' ? 0.65 : 0.34,
    metalness: rarity === 'common' ? 0.35 : 0.72,
    emissive: rarity === 'epic' || rarity === 'legendary' ? setDef.emissive : 0x000000,
    emissiveIntensity: rp.emissiveIntensity * 0.35
  }));
  const gemMat = harmonizeMaterialToGameStyle(new THREE.MeshStandardMaterial({
    color: setDef.emissive || setDef.trim,
    emissive: setDef.emissive || rp.glow,
    emissiveIntensity: Math.min(0.65, Math.max(0.22, rp.emissiveIntensity * 0.85)),
    roughness: 0.28,
    metalness: 0.25
  }));
  return { mainMat, trimMat, gemMat, rarity, rp };
}

/**
 * Builds an individual modular armor piece using real sculpted Quaternius CC0 GLBs
 * (helmets, crowns, breastplates, pauldrons) harmonized to Broak Danger Soul's palette!
 */
export function createArmorPieceMesh(setId, slot, rarityOverride = null) {
  const def = ARMOR_SETS.find((s) => s.id === setId) || ARMOR_SETS[0];
  const { mainMat, trimMat, gemMat, rarity, rp } = makeArmorMaterials(def, rarityOverride);
  const g = new THREE.Group();
  g.name = `Armor_${setId}_${slot}`;
  g.userData.setId = setId;
  g.userData.slot = slot;
  g.userData.rarity = rarity;

  const glbSet = ARMOR_GLB_BY_SILHOUETTE[def.silhouette] || ARMOR_GLB_BY_SILHOUETTE.plate;
  const isLeg = rarity === 'legendary';

  if (slot === 'helm') {
    const isCrown = glbSet.helm.includes('crown');
    loadVisualGlb(glbSet.helm).then((gltf) => {
      const inst = instantiateNormalizedGlb(gltf, {
        targetHeight: isCrown ? 0.22 : 0.36,
        centerY: false,
        tintHex: isCrown ? def.trim : def.primary,
        emissiveHex: isLeg ? def.emissive : null,
        emissiveIntensity: isLeg ? 0.25 : 0
      });
      if (inst) {
        inst.root.position.set(0, isCrown ? 1.72 : 1.54, 0.02);
        g.add(inst.root);
      }
    });
  } else if (slot === 'shoulder') {
    loadVisualGlb('./assets/models/equipment/q_shoulders.glb').then((gltf) => {
      const inst = instantiateNormalizedGlb(gltf, {
        targetHeight: 0.34,
        centerY: true,
        tintHex: def.primary,
        emissiveHex: rarity === 'epic' || isLeg ? def.emissive : null,
        emissiveIntensity: rp.emissiveIntensity * 0.3
      });
      if (inst) {
        inst.root.position.set(0, 1.45, 0.0);
        g.add(inst.root);
      }
    });
  } else if (slot === 'relic') {
    loadVisualGlb(glbSet.relic).then((gltf) => {
      const inst = instantiateNormalizedGlb(gltf, {
        targetHeight: 0.62,
        centerY: true,
        tintHex: def.primary,
        emissiveHex: isLeg ? def.emissive : null,
        emissiveIntensity: isLeg ? 0.22 : 0
      });
      if (inst) {
        inst.root.position.set(0, 1.24, 0.02);
        g.add(inst.root);
      }
    });
    if (isLeg) {
      // Subtle Scribe open-diamond back crest harmonized to dark-fantasy glow
      const crest = new THREE.Group();
      crest.name = 'LegendaryBackCrest';
      crest.position.set(0, 1.46, -0.32);
      for (const [dx, dy, rz] of [[-0.18, 0.18, 0.78], [0.18, 0.18, -0.78], [-0.18, -0.18, -0.78], [0.18, -0.18, 0.78]]) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.022, 0.022), gemMat);
        bar.position.set(dx, dy, 0);
        bar.rotation.z = rz;
        crest.add(bar);
      }
      g.add(crest);
    }
  } else if (slot === 'cape') {
    const capeGeo = new THREE.PlaneGeometry(0.56, 1.05, 6, 8);
    const pos = capeGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const x = pos.getX(i);
      const t = (0.525 - y) / 1.05;
      pos.setX(i, x * (0.76 + t * 0.45));
      pos.setZ(i, -t * 0.20 + Math.sin(x * 8) * 0.024 * t);
    }
    capeGeo.computeVertexNormals();
    const capeMat = mainMat.clone();
    capeMat.side = THREE.DoubleSide;
    const cape = new THREE.Mesh(capeGeo, capeMat);
    cape.position.set(0, 0.94, -0.22);
    cape.name = 'ModularCapeMesh';
    g.add(cape);
  }
  return g;
}

function _legacyUnusedArmorBuilder(setId, slot, rarityOverride) {
  const def = ARMOR_SETS.find((s) => s.id === setId) || ARMOR_SETS[0];
  const { mainMat, trimMat, gemMat, rarity } = makeArmorMaterials(def, rarityOverride);
  const g = new THREE.Group();
  g.name = `Armor_${setId}_${slot}`;
  g.userData.setId = setId;
  g.userData.slot = slot;
  g.userData.rarity = rarity;

  const isEpicPlus = rarity === 'epic' || rarity === 'legendary';
  const isLeg = rarity === 'legendary';

  if (slot === 'helm') {
    if (def.silhouette === 'dragon' || def.silhouette === 'obsidian' || def.silhouette === 'void') {
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.195, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.68), mainMat);
      dome.position.y = 1.67;
      g.add(dome);
      for (const s of [-1, 1]) {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.26, 6), isLeg ? gemMat : trimMat);
        horn.position.set(s * 0.16, 1.82, -0.02);
        horn.rotation.set(-0.28, 0, -s * 0.52);
        g.add(horn);
      }
    } else if (def.silhouette === 'crystal' || def.silhouette === 'celestial' || def.silhouette === 'final_scribe') {
      const circlet = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.024, 8, 20), trimMat);
      circlet.rotation.x = Math.PI / 2;
      circlet.position.y = 1.75;
      g.add(circlet);
      for (let i = -2; i <= 2; i++) {
        const spike = new THREE.Mesh(new THREE.OctahedronGeometry(0.042 - Math.abs(i) * 0.005, 0), gemMat);
        spike.scale.set(0.65, 2.2 - Math.abs(i) * 0.28, 0.55);
        spike.position.set(i * 0.065, 1.83 - Math.abs(i) * 0.02, 0.14 - Math.abs(i) * 0.03);
        g.add(spike);
      }
    } else {
      const hood = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.32, 12), mainMat);
      hood.position.set(0, 1.82, -0.02);
      hood.rotation.x = -0.18;
      g.add(hood);
      if (rarity !== 'common') {
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.018, 6, 18), trimMat);
        band.rotation.x = Math.PI / 2;
        band.position.y = 1.70;
        g.add(band);
      }
    }
  } else if (slot === 'shoulder') {
    for (const s of [-1, 1]) {
      const pGroup = new THREE.Group();
      pGroup.position.set(s * 0.30, 1.48, 0);
      pGroup.rotation.z = -s * 0.25;
      const base = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.62), mainMat);
      base.scale.set(1.25, 0.9, 1.1);
      pGroup.add(base);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.022, 6, 16), trimMat);
      rim.rotation.x = Math.PI / 2;
      pGroup.add(rim);

      if (def.silhouette === 'fangs' || def.silhouette === 'dragon' || def.silhouette === 'obsidian') {
        for (let k = 0; k < 2; k++) {
          const spike = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.18 - k * 0.04, 5), k === 0 && isLeg ? gemMat : trimMat);
          spike.position.set(s * (0.04 + k * 0.06), 0.13, k * 0.06 - 0.03);
          spike.rotation.z = -s * (0.35 + k * 0.22);
          pGroup.add(spike);
        }
      } else if (def.silhouette === 'crystal' || def.silhouette === 'void' || def.silhouette === 'final_scribe') {
        const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), gemMat);
        shard.scale.set(0.65, 1.85, 0.65);
        shard.position.set(s * 0.06, 0.14, 0);
        shard.rotation.z = -s * 0.35;
        pGroup.add(shard);
      }
      g.add(pGroup);
    }
  } else if (slot === 'relic') {
    // Chest cuirass + front heraldic plate + gem core
    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.205, 0.54, 14), mainMat);
    chest.position.y = 1.24;
    g.add(chest);
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.218, 0.218, 0.09, 14), trimMat);
    belt.position.y = 0.96;
    g.add(belt);
    if (isEpicPlus) {
      const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), gemMat);
      emblem.scale.set(0.8, 1.3, 0.4);
      emblem.position.set(0, 1.30, 0.245);
      g.add(emblem);
    }
    if (isLeg) {
      // Legendary animated floating Scribe open-diamond & constellation back crest
      const crest = new THREE.Group();
      crest.name = 'LegendaryBackCrest';
      crest.position.set(0, 1.52, -0.34);
      for (const [dx, dy, rz] of [[-0.22, 0.22, 0.78], [0.22, 0.22, -0.78], [-0.22, -0.22, -0.78], [0.22, -0.22, 0.78]]) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.032, 0.032), gemMat);
        bar.position.set(dx, dy, 0);
        bar.rotation.z = rz;
        crest.add(bar);
      }
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.042, 0), gemMat);
        star.position.set(Math.cos(a) * 0.52, Math.sin(a) * 0.52, -0.02);
        crest.add(star);
      }
      g.add(crest);
    }
  } else if (slot === 'hand') {
    for (const s of [-1, 1]) {
      const gaunt = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.24, 10), mainMat);
      gaunt.position.set(s * 0.46, 1.09, 0.04);
      gaunt.rotation.z = s * 0.35;
      g.add(gaunt);
      if (rarity !== 'common') {
        const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.015, 6, 12), trimMat);
        cuff.position.set(s * 0.44, 1.18, 0.03);
        cuff.rotation.x = Math.PI / 2;
        g.add(cuff);
      }
    }
  } else if (slot === 'legs') {
    const tasset = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.31, 0.52, 14, 1, true), mainMat);
    tasset.position.y = 0.68;
    tasset.material.side = THREE.DoubleSide;
    g.add(tasset);
    const hem = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.018, 6, 18), trimMat);
    hem.rotation.x = Math.PI / 2;
    hem.position.y = 0.43;
    g.add(hem);
  } else if (slot === 'feet') {
    for (const s of [-1, 1]) {
      const greave = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.068, 0.34, 10), mainMat);
      greave.position.set(s * 0.12, 0.25, 0.02);
      g.add(greave);
      const knee = new THREE.Mesh(new THREE.OctahedronGeometry(0.062, 0), trimMat);
      knee.position.set(s * 0.12, 0.44, 0.08);
      g.add(knee);
    }
  } else if (slot === 'cape') {
    const capeGeo = new THREE.PlaneGeometry(0.68, 1.18, 6, 8);
    const pos = capeGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const x = pos.getX(i);
      const t = (0.59 - y) / 1.18;
      pos.setX(i, x * (0.72 + t * 0.55));
      pos.setZ(i, -t * 0.24 + Math.sin(x * 9) * 0.03 * t);
    }
    capeGeo.computeVertexNormals();
    const capeMat = mainMat.clone();
    capeMat.side = THREE.DoubleSide;
    const cape = new THREE.Mesh(capeGeo, capeMat);
    cape.position.set(0, 0.90, -0.22);
    cape.name = 'ModularCapeMesh';
    g.add(cape);
  }

  g.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return g;
}

/**
 * Equips a full 7-slot modular armor set onto a target hero root group,
 * cleanly disposing any previous modular armor overlay to prevent GPU leaks.
 */
export function applyModularArmorSet(heroRoot, setId, rarityOverride = null) {
  if (!heroRoot) return null;
  const old = heroRoot.getObjectByName('ModularArmorOverlay');
  if (old) {
    heroRoot.remove(old);
    disposeObject3D(old);
  }
  if (!setId) return null;

  const container = new THREE.Group();
  container.name = 'ModularArmorOverlay';
  const slots = ['helm', 'shoulder', 'relic', 'hand', 'legs', 'feet', 'cape'];
  for (const slot of slots) {
    container.add(createArmorPieceMesh(setId, slot, rarityOverride));
  }
  heroRoot.add(container);
  return container;
}

export function updateModularArmorEffects(heroRoot, elapsed) {
  const overlay = heroRoot?.getObjectByName('ModularArmorOverlay');
  if (!overlay) return;
  const crest = overlay.getObjectByName('LegendaryBackCrest');
  if (crest) {
    crest.rotation.z = elapsed * 0.65;
    crest.position.y = 1.52 + Math.sin(elapsed * 2.2) * 0.04;
  }
  const cape = overlay.getObjectByName('ModularCapeMesh');
  if (cape) {
    cape.rotation.x = 0.06 + Math.sin(elapsed * 2.6) * 0.05;
  }
}
