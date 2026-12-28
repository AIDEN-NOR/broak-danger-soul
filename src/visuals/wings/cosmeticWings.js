import * as THREE from 'three';
import { harmonizeMaterialToGameStyle } from '../shared/pbrUtils.js';

/**
 * 8 Original Animated Cosmetic Wings (Aion-inspired beauty, pure visual layer — never unlocks flight)
 * States: 'folded' | 'unfurl' | 'flight' | 'glide' | 'landing'
 * Each wing has multi-segment articulated primary/secondary limbs/feathers/gears.
 */

export const WINGS_CATALOG = [
  { id: 'wings_dawn', name: 'Крылья рассвета', rarity: 'legendary', style: 'feathers', primary: 0xfff0c2, accent: 0xffa838, priceDemo: 2200 },
  { id: 'wings_ash', name: 'Крылья Пепла', rarity: 'legendary', style: 'embers', primary: 0x241418, accent: 0xff4514, priceDemo: 2300 },
  { id: 'wings_ancient_dragon', name: 'Крылья Древнего Дракона', rarity: 'legendary', style: 'dragon', primary: 0x7a1a14, accent: 0xff942e, priceDemo: 2600 },
  { id: 'wings_ice', name: 'Ледяные крылья', rarity: 'epic', style: 'crystal', primary: 0x56c8f5, accent: 0xdff8ff, priceDemo: 1450 },
  { id: 'wings_butterfly', name: 'Крылья бабочки', rarity: 'epic', style: 'butterfly', primary: 0x45d4ff, accent: 0xf472b6, priceDemo: 1380 },
  { id: 'wings_mechanical', name: 'Механические крылья', rarity: 'epic', style: 'mechanical', primary: 0xc99a3e, accent: 0x5eead4, priceDemo: 1550 },
  { id: 'wings_stardust', name: 'Крылья звёздной пыли', rarity: 'legendary', style: 'stardust', primary: 0x2a2468, accent: 0x9cf0ff, priceDemo: 2500 },
  { id: 'wings_void', name: 'Крылья Пустоты', rarity: 'legendary', style: 'void', primary: 0x1b0b33, accent: 0xb85cff, priceDemo: 2750 }
];

function buildWingSide(def, side) {
  const pivot = new THREE.Group();
  pivot.position.set(side * 0.14, 0, 0);

  const mainMat = harmonizeMaterialToGameStyle(new THREE.MeshStandardMaterial({
    color: def.primary,
    emissive: def.style === 'feathers' || def.style === 'crystal' ? def.accent : def.primary,
    emissiveIntensity: def.style === 'mechanical' ? 0.12 : 0.28,
    roughness: def.style === 'mechanical' ? 0.36 : 0.52,
    metalness: def.style === 'mechanical' ? 0.72 : 0.18,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: def.style === 'butterfly' ? 0.80 : def.style === 'crystal' ? 0.82 : 0.90
  }));
  const accentMat = harmonizeMaterialToGameStyle(new THREE.MeshStandardMaterial({
    color: def.accent,
    emissive: def.accent,
    emissiveIntensity: 0.45,
    roughness: 0.32,
    metalness: 0.38,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.92
  }));

  const segments = [];

  if (def.style === 'butterfly') {
    const upper = new THREE.Mesh(new THREE.CircleGeometry(0.72, 16), mainMat);
    upper.scale.set(1.25, 0.92, 1);
    upper.position.set(side * 0.68, 0.34, 0);
    const upperDot = new THREE.Mesh(new THREE.CircleGeometry(0.22, 12), accentMat);
    upperDot.position.set(side * 0.85, 0.42, 0.02);
    const lower = new THREE.Mesh(new THREE.CircleGeometry(0.52, 14), accentMat);
    lower.scale.set(0.95, 1.15, 1);
    lower.position.set(side * 0.48, -0.32, 0);
    pivot.add(upper, upperDot, lower);
    segments.push(upper, lower);
  } else if (def.style === 'mechanical') {
    const spar = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.07, 0.06), mainMat);
    spar.position.set(side * 0.56, 0.25, 0);
    spar.rotation.z = side * 0.26;
    pivot.add(spar);
    for (let i = 0; i < 4; i++) {
      const gear = new THREE.Mesh(new THREE.TorusGeometry(0.14 - i * 0.015, 0.026, 6, 12), i % 2 ? accentMat : mainMat);
      gear.position.set(side * (0.28 + i * 0.26), 0.14 + i * 0.08, 0.02);
      gear.userData.isGear = true;
      pivot.add(gear);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72 - i * 0.08, 0.025), i % 2 ? mainMat : accentMat);
      blade.position.set(side * (0.34 + i * 0.26), -0.18 + i * 0.06, -0.02);
      blade.rotation.z = -side * (0.18 + i * 0.08);
      pivot.add(blade);
      segments.push(blade);
    }
  } else if (def.style === 'dragon') {
    const bone = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.055, 1.25, 7), accentMat);
    bone.rotation.z = -side * 1.18;
    bone.position.set(side * 0.56, 0.36, 0);
    pivot.add(bone);
    for (let i = 0; i < 4; i++) {
      const rib = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.85 - i * 0.1, 5), accentMat);
      rib.position.set(side * (0.38 + i * 0.26), 0.05 + i * 0.12, -0.02);
      rib.rotation.z = -side * (2.55 - i * 0.18);
      const web = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.82 - i * 0.1), mainMat);
      web.position.set(side * (0.36 + i * 0.25), -0.02 + i * 0.10, -0.03);
      web.rotation.z = -side * (0.32 - i * 0.06);
      pivot.add(rib, web);
      segments.push(web);
    }
  } else {
    // Layered feather / crystal / void / stardust articulated plumes (2 tiers x 5 plumes)
    for (let tier = 0; tier < 2; tier++) {
      for (let i = 0; i < 5; i++) {
        const len = (tier === 0 ? 0.96 : 0.64) - i * 0.08;
        const w = tier === 0 ? 0.16 : 0.13;
        const geo = def.style === 'crystal' || def.style === 'void'
          ? new THREE.OctahedronGeometry(w, 0)
          : new THREE.ConeGeometry(w, len, 5);
        const plume = new THREE.Mesh(geo, (i + tier) % 2 === 0 ? mainMat : accentMat);
        if (def.style === 'crystal' || def.style === 'void') plume.scale.set(0.65, len * 3.2, 0.28);
        else plume.scale.set(1, 1, 0.25);
        plume.position.set(
          side * (0.28 + i * 0.24),
          (tier === 0 ? 0.28 : -0.18) + Math.sin(i * 0.6) * 0.16,
          -tier * 0.05 - i * 0.015
        );
        plume.rotation.z = -side * (0.62 + i * 0.22 + tier * 0.16);
        plume.userData.baseRotZ = plume.rotation.z;
        pivot.add(plume);
        segments.push(plume);
      }
    }
  }

  return { pivot, segments };
}

export function createCosmeticWings(wingId) {
  const def = WINGS_CATALOG.find((w) => w.id === wingId) || WINGS_CATALOG[0];
  const root = new THREE.Group();
  root.name = `CosmeticWings_${def.id}`;
  root.position.set(0, 1.38, -0.22);

  const left = buildWingSide(def, -1);
  const right = buildWingSide(def, 1);
  root.add(left.pivot, right.pivot);

  // Subtle trailing sparkles for stardust/void/ash/dawn
  const count = 18;
  const posArr = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    posArr[i * 3] = (Math.random() - 0.5) * 2.2;
    posArr[i * 3 + 1] = (Math.random() - 0.5) * 1.1;
    posArr[i * 3 + 2] = -0.1 - Math.random() * 0.4;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
  const sparks = new THREE.Points(
    pGeo,
    new THREE.PointsMaterial({
      color: def.accent,
      size: 0.065,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  root.add(sparks);

  let state = 'glide';
  let unfold = 1.0;

  return {
    root,
    def,
    setState(nextState) {
      state = nextState || 'glide';
    },
    getState() {
      return state;
    },
    update(dt, elapsed) {
      const targetUnfold = state === 'folded' ? 0.18 : state === 'landing' ? 0.65 : 1.0;
      unfold += (targetUnfold - unfold) * Math.min(1, dt * (state === 'unfurl' ? 7.5 : 5.0));

      let flap = 0;
      if (state === 'flight') flap = Math.sin(elapsed * 7.2) * 0.52;
      else if (state === 'unfurl') flap = Math.sin(elapsed * 4.5) * 0.22;
      else if (state === 'glide') flap = Math.sin(elapsed * 1.9) * 0.12;
      else if (state === 'landing') flap = Math.sin(elapsed * 9.5) * 0.28;
      else flap = Math.sin(elapsed * 1.4) * 0.04;

      const baseYaw = THREE.MathUtils.lerp(1.18, 0.18, unfold);
      left.pivot.rotation.y = baseYaw + flap;
      right.pivot.rotation.y = -baseYaw - flap;
      left.pivot.scale.setScalar(0.55 + unfold * 0.45);
      right.pivot.scale.setScalar(0.55 + unfold * 0.45);

      // Individual segment wave & mechanical gear spin
      for (const sideObj of [left, right]) {
        sideObj.pivot.children.forEach((ch, idx) => {
          if (ch.userData.isGear) ch.rotation.z = elapsed * (idx % 2 ? -2.2 : 2.2);
          if (ch.userData.baseRotZ !== undefined) {
            ch.rotation.z = ch.userData.baseRotZ + Math.sin(elapsed * 3.8 + idx * 0.45) * 0.06 * unfold;
          }
        });
      }

      // Gentle spark drift
      sparks.visible = unfold > 0.35;
      if (sparks.visible) {
        const pos = sparks.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          let y = pos.getY(i) - dt * 0.32;
          if (y < -0.75) y = 0.65;
          pos.setY(i, y);
        }
        pos.needsUpdate = true;
      }
    }
  };
}
