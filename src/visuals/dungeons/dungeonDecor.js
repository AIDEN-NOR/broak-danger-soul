import * as THREE from 'three';

/**
 * 12 Distinct Dungeon Visual Decor Themes (pure visual layer!)
 * Uses InstancedMesh along room perimeters + local accent lighting + atmospheric particles.
 * NEVER modifies enemy coordinates, doorway geometry, or room colliders.
 */

export const DUNGEON_DECOR_THEMES = {
  dungeon_catacombs: {
    name: 'Катакомбы древнего архива',
    propType: 'bookshelf_urns',
    primary: 0x4c3d59,
    accent: 0xff944d,
    particleColor: 0xffcfa3,
    ambientTint: 0xd98a54
  },
  dungeon_wolf_lair: {
    name: 'Волчье логово',
    propType: 'bone_totems',
    primary: 0x3b4734,
    accent: 0x62d968,
    particleColor: 0x9ef598,
    ambientTint: 0x74c468
  },
  dungeon_sunken_crypt: {
    name: 'Затопленные руины',
    propType: 'coral_pillars',
    primary: 0x1e4959,
    accent: 0x45d4ff,
    particleColor: 0x8ef0ff,
    ambientTint: 0x45a8c4
  },
  dungeon_cursed_forge: {
    name: 'Лавовая кузница',
    propType: 'anvils_braziers',
    primary: 0x4a241e,
    accent: 0xff5a1f,
    particleColor: 0xff8a3d,
    ambientTint: 0xd96428
  },
  dungeon_stargazer_tower: {
    name: 'Магическая башня',
    propType: 'floating_runes',
    primary: 0x342861,
    accent: 0xb678ff,
    particleColor: 0xd9b8ff,
    ambientTint: 0x9a70c4
  },
  dungeon_frost_tomb: {
    name: 'Ледяная гробница',
    propType: 'ice_crystals',
    primary: 0x264e73,
    accent: 0x7eeeff,
    particleColor: 0xcff8ff,
    ambientTint: 0x5fc4e0
  },
  dungeon_dragon_nest: {
    name: 'Гнездо Древнего Дракона',
    propType: 'dragon_spikes',
    primary: 0x4f1c16,
    accent: 0xff4500,
    particleColor: 0xff9438,
    ambientTint: 0xd94e14
  },
  dungeon_amber_caves: {
    name: 'Янтарный дворец',
    propType: 'amber_clusters',
    primary: 0x5c2c38,
    accent: 0xffb833,
    particleColor: 0xffe08a,
    ambientTint: 0xd99b3a
  },
  dungeon_sun_temple: {
    name: 'Архив Забытого Солнца',
    propType: 'sun_obelisks',
    primary: 0x5e461e,
    accent: 0xffd740,
    particleColor: 0xfff2a6,
    ambientTint: 0xd9bd64
  },
  dungeon_devil_sanctum: {
    name: 'Обсидиановая цитадель',
    propType: 'obsidian_spires',
    primary: 0x260c1a,
    accent: 0xff1e4d,
    particleColor: 0xff5470,
    ambientTint: 0xd02440
  },
  dungeon_devil_part2: {
    name: 'Затонувшая бездна',
    propType: 'void_monoliths',
    primary: 0x161233,
    accent: 0x9b3dff,
    particleColor: 0xc996ff,
    ambientTint: 0x8450c4
  },
  dungeon_devil_part3: {
    name: 'Финальная арена Морвэна',
    propType: 'morwen_seals',
    primary: 0x36090e,
    accent: 0xff4b14,
    particleColor: 0xffc14d,
    ambientTint: 0xd94e14
  }
};

function createThemePropGeometry(propType) {
  switch (propType) {
    case 'ice_crystals':
    case 'amber_clusters':
    case 'dragon_spikes':
      return new THREE.OctahedronGeometry(0.95, 0);
    case 'sun_obelisks':
    case 'obsidian_spires':
    case 'void_monoliths':
      return new THREE.ConeGeometry(0.85, 4.4, 5);
    case 'floating_runes':
    case 'morwen_seals':
      return new THREE.TorusGeometry(1.05, 0.14, 8, 20);
    default:
      return new THREE.BoxGeometry(1.3, 3.2, 1.0);
  }
}

/**
 * Builds an instanced visual decor layer for any of the 12 dungeons.
 * Can be mounted inside a live dungeon group OR previewed standalone in visual-preview.html!
 */
export function buildDungeonDecorLayer(dungeonId, rooms = null, baseY = 0) {
  const theme = DUNGEON_DECOR_THEMES[dungeonId] || DUNGEON_DECOR_THEMES.dungeon_catacombs;
  const group = new THREE.Group();
  group.name = `DungeonDecor_${dungeonId}`;

  const roomList = rooms && rooms.length ? rooms : [{ z: 0, w: 22, l: 22, type: 'preview' }];
  const propGeo = createThemePropGeometry(theme.propType);
  const propMat = new THREE.MeshStandardMaterial({
    color: theme.primary,
    emissive: theme.accent,
    emissiveIntensity: 0.42,
    roughness: 0.42,
    metalness: 0.35,
    flatShading: true
  });

  const dummy = new THREE.Object3D();
  const matrices = [];
  for (const r of roomList) {
    const halfW = (r.w || 24) / 2 - 1.6;
    const halfL = (r.l || 24) / 2 - 2.4;
    for (const sx of [-1, 1]) {
      for (const sz of [-0.72, 0, 0.72]) {
        dummy.position.set(sx * halfW, baseY + 1.65, (r.z || 0) + sz * halfL);
        dummy.rotation.set(0, sx > 0 ? -Math.PI / 2 : Math.PI / 2, 0);
        const sy = theme.propType.includes('crystal') || theme.propType.includes('spike') ? 2.1 : 1.0;
        dummy.scale.set(1, sy, 1);
        dummy.updateMatrix();
        matrices.push(dummy.matrix.clone());
      }
    }
  }

  const inst = new THREE.InstancedMesh(propGeo, propMat, matrices.length);
  inst.receiveShadow = true;
  matrices.forEach((m, i) => inst.setMatrixAt(i, m));
  group.add(inst);

  // Atmospheric floating dust / ember / snow / rune particles
  const pCount = 90;
  const pArr = new Float32Array(pCount * 3);
  const firstZ = roomList[0]?.z || 0;
  const lastZ = roomList[roomList.length - 1]?.z || 0;
  for (let i = 0; i < pCount; i++) {
    pArr[i * 3] = (Math.random() - 0.5) * 24;
    pArr[i * 3 + 1] = baseY + 0.5 + Math.random() * 7.5;
    pArr[i * 3 + 2] = THREE.MathUtils.lerp(firstZ + 10, lastZ - 10, Math.random());
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pArr, 3));
  const particles = new THREE.Points(
    pGeo,
    new THREE.PointsMaterial({
      color: theme.particleColor,
      size: 0.24,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  group.add(particles);

  const localLight = new THREE.PointLight(theme.ambientTint, 3.2, 32);
  localLight.position.set(0, baseY + 6.5, firstZ);
  group.add(localLight);

  return {
    group,
    theme,
    update(dt, elapsed) {
      const pos = particles.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i) + dt * 0.55;
        if (y > baseY + 8.5) y = baseY + 0.5;
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
      localLight.intensity = 2.9 + Math.sin(elapsed * 2.4) * 0.45;
    }
  };
}
