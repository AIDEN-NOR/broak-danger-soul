import {wildFolk} from './wildFolk.js';
import {townfolk} from './townfolk.js';
import {staffClips} from './combatMotion.js';
import * as THREE from 'three';
import { cloneModelScene } from '../engine/assetLoader.js';
import { createIceGiantBossModel, createFireGolemBossModel } from './elementalBosses.js';
export { createIceGiantBossModel, createFireGolemBossModel };

// Grounded soft contact shadow disc under hero & NPCs for crisp visual depth!
let _contactShadowTex = null;
function attachContactShadow(root, radius = 0.95) {
  if (!_contactShadowTex) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
    g.addColorStop(0, 'rgba(0,0,0,0.52)');
    g.addColorStop(0.65, 'rgba(0,0,0,0.22)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    _contactShadowTex = new THREE.CanvasTexture(c);
  }
  const disc = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({ map: _contactShadowTex, transparent: true, depthWrite: false })
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.04;
  root.add(disc);
}

// Pro CC0 KayKit animated character & creature wrappers + visible 3D weapon switching on Hero

function buildAnimController(meshRoot, gltf, extra=[], opts={}) {
  if (!meshRoot) return { mixer: null, playAnim: () => {} };

  // Universal Procedural Combat & Idle Animator for static Sketchfab/custom GLBs without baked clips!
  if (!gltf || !gltf.animations || gltf.animations.length === 0) {
    let state = 'Idle';
    let stateTime = 0;
    let totalTime = Math.random() * 6.28;
    const basePos = meshRoot.position.clone();
    const baseRot = meshRoot.rotation.clone();
    let baseScaleCaptured = false;
    const baseScale = new THREE.Vector3(1, 1, 1);
    const wingL = meshRoot.getObjectByName('Wing_L');
    const wingR = meshRoot.getObjectByName('Wing_R');
    const hover = Boolean(opts.hover || wingL || wingR);

    const playAnim = (name = 'Idle') => {
      const n = String(name || 'Idle').toLowerCase();
      let next = 'Idle';
      if (n.includes('death') || n.includes('die')) next = 'Death';
      else if (n.includes('hit') || n.includes('hurt')) next = 'Hit';
      else if (n.includes('attack') || n.includes('spell') || n.includes('cast') || n.includes('slash') || n.includes('chop') || n.includes('shoot')) next = 'Attack';
      else if (n.includes('walk') || n.includes('run') || n.includes('dodge') || n.includes('jump')) next = 'Walk';
      if (state === 'Death' && next !== 'Idle') return;
      if (next !== state || next === 'Attack' || next === 'Hit') {
        state = next;
        stateTime = 0;
      }
    };

    const mixer = {
      update(dt) {
        if (!baseScaleCaptured) {
          baseScale.copy(meshRoot.scale);
          basePos.copy(meshRoot.position);
          baseScaleCaptured = true;
        }
        const step = Math.min(dt, 0.05);
        totalTime += step;
        stateTime += step;

        let ox = 0, oy = 0, oz = 0;
        let rx = 0, ry = 0, rz = 0;
        let sx = 1, sy = 1, sz = 1;
        let wingSpeed = 2.4, wingAmp = 0.22;

        if (state === 'Idle') {
          const b = Math.sin(totalTime * 2.3);
          sy = 1 + b * 0.024;
          sx = 1 - b * 0.012;
          sz = 1 - b * 0.012;
          rz = Math.sin(totalTime * 1.15) * 0.028;
          if (hover) oy = 0.16 + Math.sin(totalTime * 1.9) * 0.14;
        } else if (state === 'Walk') {
          const stride = totalTime * 9.2;
          oy = Math.abs(Math.sin(stride)) * 0.14 + (hover ? 0.22 : 0);
          rx = 0.13;
          rz = Math.sin(stride) * 0.085;
          sy = 1 + Math.sin(stride * 2) * 0.03;
          wingSpeed = 4.6; wingAmp = 0.34;
        } else if (state === 'Attack') {
          const dur = 0.58;
          const p = Math.min(1, stateTime / dur);
          wingSpeed = 7.5; wingAmp = 0.45;
          if (p < 0.40) {
            // Telegraph wind-up lean back!
            const k = p / 0.40;
            rx = -0.34 * k;
            oz = -0.22 * k;
            sy = 1 + 0.07 * k;
            sx = sz = 1 - 0.03 * k;
          } else if (p < 0.72) {
            // Explosive forward lunge punch!
            const k = (p - 0.40) / 0.32;
            const punch = Math.sin(k * Math.PI);
            rx = -0.34 + 0.76 * k;
            oz = -0.22 + 0.68 * k;
            oy = 0.14 * punch;
            sy = 1 - 0.06 * punch;
            sx = sz = 1 + 0.05 * punch;
          } else {
            // Smooth recovery to idle
            const k = (p - 0.72) / 0.28;
            rx = 0.42 * (1 - k);
            oz = 0.46 * (1 - k);
          }
          if (p >= 1) { state = 'Idle'; stateTime = 0; }
        } else if (state === 'Hit') {
          const dur = 0.28;
          const p = Math.min(1, stateTime / dur);
          const env = 1 - p;
          rx = -0.30 * env;
          ox = Math.sin(stateTime * 68) * 0.11 * env;
          oz = -0.18 * env;
          sy = 1 - 0.06 * env;
          sx = sz = 1 + 0.05 * env;
          if (p >= 1) { state = 'Idle'; stateTime = 0; }
        } else if (state === 'Death') {
          const p = Math.min(1, stateTime / 0.65);
          const ease = p * p;
          rx = -1.42 * ease;
          rz = 0.25 * ease;
          oy = -0.22 * ease;
          wingAmp = 0.04 * (1 - ease);
        }

        meshRoot.position.set(basePos.x + ox, basePos.y + oy, basePos.z + oz);
        meshRoot.rotation.set(baseRot.x + rx, baseRot.y + ry, baseRot.z + rz);
        meshRoot.scale.set(baseScale.x * sx, baseScale.y * sy, baseScale.z * sz);

        if (wingL && wingR) {
          const flap = Math.sin(totalTime * wingSpeed) * wingAmp;
          wingL.rotation.y = flap;
          wingR.rotation.y = -flap;
        }
      }
    };
    return { mixer, playAnim };
  }

  const mixer = new THREE.AnimationMixer(meshRoot);
  const actions = {};
  [...gltf.animations,...extra].forEach((clip) => {
    actions[clip.name] = mixer.clipAction(clip);
  });

  let current = null;
  const playAnim = (name, fade = 0.14, loopOnce = false) => {
    const act = actions[name] || actions.Idle;
    if (!act || (current===act && !name.startsWith('Staff'))) return;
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

  const { mixer, playAnim } = buildAnimController(meshRoot,gltf,staffClips(gltf?.animations || []));

  if (meshRoot) {
    meshRoot.scale.setScalar(1.05);
    root.add(meshRoot);
    attachContactShadow(root, 1.05);

    // 1. Charred Glowing Burned Right Arm + hide duplicate open Spellbook!
    meshRoot.traverse((obj) => {
      if (obj.isMesh && obj.name === 'Spellbook_open') {
        obj.visible = false;
      }
      if (obj.isMesh && obj.name === 'Mage_ArmRight') {
        obj.material = new THREE.MeshStandardMaterial({
          color: 0x1a0909,
          emissive: 0xd94a12,
          emissiveIntensity: 1.2,
          roughness: 0.45,
          metalness: 0.25
        });
      }
    });

    // 2. Iconic Curved Glowing Demonic Horn on Head bone
    const headBone = meshRoot.getObjectByName('head');
    if (headBone && !models.scribe) {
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
    const rightHandBone = meshRoot.getObjectByName('handslot.r') || meshRoot.getObjectByName('handslotr') || meshRoot.getObjectByName('handr');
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
    weaponMount = meshRoot.getObjectByName('handslot.l') || meshRoot.getObjectByName('handslotl') || meshRoot.getObjectByName('handl') || root;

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
        feather.rotation.z = -side * (.84 + i * .24);
        feather.position.set(side * (.55 + Math.sin(.84+i*.24)*len*.49), .31+Math.cos(.84+i*.24)*len*.49-i*.13, -.09*i);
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
  if(!models.scribe?.scene)setWeaponVisual('staff', 0xffe484);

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

  // Visual Armor Sets on Hero (Ice / Gold / Dragon / Abyss shoulder pauldrons & aura!)
  const armorVisualGroup = new THREE.Group();
  const pauldronMat = new THREE.MeshStandardMaterial({ color: 0x5cb8d9, emissive: 0x176a8a, emissiveIntensity: 0.7, roughness: 0.25, metalness: 0.65 });
  const leftPauldron = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), pauldronMat);
  leftPauldron.position.set(-0.62, 1.55, 0);
  const rightPauldron = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), pauldronMat);
  rightPauldron.position.set(0.62, 1.55, 0);
  const backHalo = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.045, 8, 24), new THREE.MeshBasicMaterial({ color: 0xffd740 }));
  backHalo.position.set(0, 1.65, -0.45);
  armorVisualGroup.add(leftPauldron, rightPauldron, backHalo);
  armorVisualGroup.visible = false;
  root.add(armorVisualGroup);

  const setArmorVisual = (relicId, weaponId) => {
    if (models.scribe) return;
    const isAbyss = weaponId === 'abyss_blade';
    const isDragon = relicId === 'craft_dragon_armor_enchanted' || relicId === 'craft_dragon_armor' || weaponId === 'dragon_flame_staff' || relicId === 'amber_cloak';
    const isGold = relicId === 'gold_aegis';
    const isIce = relicId === 'ice_mail' || weaponId === 'jarl_ice_blade';
    if (!isAbyss && !isDragon && !isGold && !isIce) {
      armorVisualGroup.visible = false;
      return;
    }
    armorVisualGroup.visible = true;
    if (isAbyss) {
      pauldronMat.color.setHex(0x881133); pauldronMat.emissive.setHex(0xff1a4d);
      backHalo.material.color.setHex(0xff1a4d);
      auraRing.material.color.setHex(0xff1a4d); auraRing.material.opacity = 0.75;
    } else if (isDragon) {
      pauldronMat.color.setHex(0xd9381e); pauldronMat.emissive.setHex(0xff6a1a);
      backHalo.material.color.setHex(0xff6a1a);
      auraRing.material.color.setHex(0xff5a1f); auraRing.material.opacity = 0.72;
    } else if (isGold) {
      pauldronMat.color.setHex(0xffd740); pauldronMat.emissive.setHex(0xd48e15);
      backHalo.material.color.setHex(0xffe97d);
      auraRing.material.color.setHex(0xffd740); auraRing.material.opacity = 0.68;
    } else if (isIce) {
      pauldronMat.color.setHex(0x4fb8d9); pauldronMat.emissive.setHex(0x14607f);
      backHalo.material.color.setHex(0x8cf0ff);
      auraRing.material.color.setHex(0x6ee7ff); auraRing.material.opacity = 0.65;
    }
  };

  return {
    root,
    meshRoot: meshRoot || root,
    mixer,
    playAnim,
    handGlow,
    wingsGroup,
    leftWing,
    rightWing,
    auraRing,
    setWeaponVisual,
    setArmorVisual,
    darkEntityLight
  };
}

export function createHermitModel(models,role='hermit') {
  const {root,mixer,playAnim}=townfolk(role);
  attachContactShadow(root,.9);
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

export function createBlacksmithModel(models,role='smith') {
  const {root,mixer,playAnim}=townfolk(role);
  attachContactShadow(root,.9);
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

export function createAskeladdModel(models) {
  const root = new THREE.Group();
  const gltf = models.pirate_askeladd || models.king || models.villager;
  const meshRoot = cloneModelScene(gltf, true);
  const { mixer, playAnim } = buildAnimController(meshRoot, gltf);
  if (meshRoot) { meshRoot.scale.setScalar(1.26); root.add(meshRoot); attachContactShadow(root, 1.15); }
  const light = new THREE.PointLight(0xff4252, 4.2, 14);
  light.position.set(0, 2.8, 0.8);
  root.add(light);
  return { root, mixer, playAnim };
}

export function createJarlIceModel(models) {
  const root = new THREE.Group();
  const gltf = models.jarl_ice || models.blacksmith || models.king;
  const meshRoot = cloneModelScene(gltf, true);
  const { mixer, playAnim } = buildAnimController(meshRoot, gltf);
  if (meshRoot) { meshRoot.scale.setScalar(1.30); root.add(meshRoot); attachContactShadow(root, 1.2); }
  const light = new THREE.PointLight(0x5eead4, 4.6, 15);
  light.position.set(0, 3.0, 0.8);
  root.add(light);
  return { root, mixer, playAnim };
}

export function createEmperorGoldModel(models) {
  const root = new THREE.Group();
  const gltf = models.emperor_gold || models.hermit || models.king;
  const meshRoot = cloneModelScene(gltf, true);
  const { mixer, playAnim } = buildAnimController(meshRoot, gltf);
  if (meshRoot) { meshRoot.scale.setScalar(1.32); root.add(meshRoot); attachContactShadow(root, 1.2); }
  const light = new THREE.PointLight(0xffd166, 5.0, 16);
  light.position.set(0, 3.2, 0.8);
  root.add(light);
  return { root, mixer, playAnim };
}

export function createPirateCrewModel(models) {
  const root = new THREE.Group();
  const gltf = models.pirate_crew || models.villager;
  const meshRoot = cloneModelScene(gltf, true);
  const { mixer, playAnim } = buildAnimController(meshRoot, gltf);
  if (meshRoot) { meshRoot.scale.setScalar(1.14); root.add(meshRoot); }
  return { root, mixer, playAnim };
}

export function createArchangelGodModel(models) {
  const root = new THREE.Group();
  const gltf = models.archangel_god || models.hero;
  const meshRoot = cloneModelScene(gltf, false);
  if (meshRoot) { meshRoot.scale.setScalar(1.15); root.add(meshRoot); }
  const { mixer, playAnim } = buildAnimController(meshRoot, gltf, [], { hover: true });
  const wingL = meshRoot?.getObjectByName('Wing_L');
  const wingR = meshRoot?.getObjectByName('Wing_R');
  const halo = meshRoot?.getObjectByName('GodHalo');
  const light = new THREE.PointLight(0xffe799, 12.0, 38);
  light.position.set(0, 5.2, 1.4);
  root.add(light);
  return {
    root,
    mixer,
    playAnim,
    animate: (t) => {
      const flap = Math.sin(t * 2.1) * 0.14;
      if (wingL) wingL.rotation.y = flap;
      if (wingR) wingR.rotation.y = -flap;
      if (halo) halo.rotation.z = t * 0.65;
      if (meshRoot && !mixer) meshRoot.position.y = Math.sin(t * 1.6) * 0.22;
    }
  };
}

export function createScientistModel(models) {
  const root = new THREE.Group();
  const gltf = models.hermit;
  const meshRoot = cloneModelScene(gltf, true);
  const { mixer, playAnim } = buildAnimController(meshRoot, gltf);
  if (meshRoot) { meshRoot.scale.setScalar(1.12); root.add(meshRoot); }

  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.05, 8, 28), new THREE.MeshBasicMaterial({ color: 0x7ce8ff }));
  halo.position.set(0, 2.4, -0.45);
  const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), new THREE.MeshBasicMaterial({ color: 0xffe466 }));
  orb.position.set(0.75, 1.9, 0.45);
  const light = new THREE.PointLight(0x7ce8ff, 4.2, 14);
  light.position.set(0, 2.5, 0.8);
  root.add(halo, orb, light);
  return { root, mixer, playAnim, halo, orb };
}

export function createVillagerModel(models,role='citizen') {
  const model=townfolk(role);
  attachContactShadow(model.root,.83);
  return model;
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

export function createDragonBossModel(models = null) {
  const root = new THREE.Group();
  const gltf = models && models.ancient_dragon;
  if (gltf) {
    const meshRoot = cloneModelScene(gltf, false);
    if (meshRoot) {
      meshRoot.scale.setScalar(1.55);
      meshRoot.position.y = 1.2;
      root.add(meshRoot);
    }
    const wingL = meshRoot?.getObjectByName('Wing_L');
    const wingR = meshRoot?.getObjectByName('Wing_R');
    const dragonGlow = new THREE.PointLight(0xff4d14, 9.5, 34);
    dragonGlow.position.set(0, 4.2, 2.2);
    root.add(dragonGlow);
    return {
      root,
      meshRoot: meshRoot || root,
      mixer: null,
      playAnim: () => {},
      baseScale: 1.55,
      animateDragon: (t) => {
        const flap = Math.sin(t * 4.0) * 0.36;
        if (wingL) wingL.rotation.z = flap;
        if (wingR) wingR.rotation.z = -flap;
        if (meshRoot) meshRoot.position.y = 1.2 + Math.sin(t * 2.4) * 0.25;
      }
    };
  }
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

export function createQuestMarkerSprite(symbol = '!', color = '#ffd740') {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);
  ctx.shadowColor = color;
  ctx.shadowBlur = 22;
  ctx.fillStyle = color;
  ctx.font = '900 96px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(symbol, 64, 68);
  const tex = new THREE.CanvasTexture(canvas);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sp.scale.set(1.5, 1.5, 1);
  return sp;
}

export function createMountModel() {
  const root = new THREE.Group();
  const coatMat = new THREE.MeshStandardMaterial({ color: 0xe6f2ff, emissive: 0x2a6699, emissiveIntensity: 0.45, roughness: 0.35, metalness: 0.25 });
  const armorMat = new THREE.MeshStandardMaterial({ color: 0xd9a84e, roughness: 0.3, metalness: 0.7 });
  const maneMat = new THREE.MeshBasicMaterial({ color: 0x7ce8ff });

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 1.5, 8, 12), coatMat);
  body.rotation.x = Math.PI / 2;
  body.position.set(0, 1.25, 0);
  root.add(body);

  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.25, 0.95), armorMat);
  saddle.position.set(0, 1.72, -0.05);
  root.add(saddle);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 0.95, 8), coatMat);
  neck.position.set(0, 1.75, 0.85);
  neck.rotation.x = 0.55;
  root.add(neck);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.85), coatMat);
  head.position.set(0, 2.15, 1.22);
  head.rotation.x = 0.22;
  root.add(head);

  const mane = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, 0.42), maneMat);
  mane.position.set(0, 1.98, 0.65);
  mane.rotation.x = 0.45;
  root.add(mane);

  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.2, 1.0, 6), maneMat);
  tail.position.set(0, 1.15, -1.15);
  tail.rotation.x = -0.7;
  root.add(tail);

  const legs = [];
  const legPos = [[-0.36, 0.62, 0.68], [0.36, 0.62, 0.68], [-0.36, 0.62, -0.68], [0.36, 0.62, -0.68]];
  legPos.forEach(([lx, ly, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 1.24, 6), coatMat);
    leg.position.set(lx, ly, lz);
    root.add(leg);
    legs.push(leg);
  });

  const mountGlow = new THREE.PointLight(0x7ce8ff, 3.0, 10);
  mountGlow.position.set(0, 1.5, 0);
  root.add(mountGlow);

  return {
    root,
    animate: (t, moving) => {
      const amp = moving ? 0.52 : 0.05;
      const spd = moving ? 13 : 2.5;
      legs[0].rotation.x = Math.sin(t * spd) * amp;
      legs[3].rotation.x = Math.sin(t * spd) * amp;
      legs[1].rotation.x = -Math.sin(t * spd) * amp;
      legs[2].rotation.x = -Math.sin(t * spd) * amp;
      body.position.y = 1.25 + (moving ? Math.abs(Math.sin(t * spd)) * 0.14 : Math.sin(t * 2.5) * 0.03);
    }
  };
}

export function createDevilBossModel(models = null) {
  const root = new THREE.Group();
  const gltf = models && models.devil_boss;
  if (gltf) {
    const meshRoot = cloneModelScene(gltf, true);
    const { mixer, playAnim } = buildAnimController(meshRoot, gltf);
    if (meshRoot) {
      meshRoot.scale.setScalar(1.18);
      root.add(meshRoot);
    }
    const wingL = meshRoot?.getObjectByName('Wing_L');
    const wingR = meshRoot?.getObjectByName('Wing_R');
    const glow = new THREE.PointLight(0xff2233, 9.5, 34);
    glow.position.set(0, 4.2, 1.8);
    root.add(glow);
    return {
      root,
      meshRoot: meshRoot || root,
      mixer,
      playAnim,
      baseScale: 1.18,
      animateDragon: (t) => {
        const f = Math.sin(t * 3.8) * 0.28;
        if (wingL) wingL.rotation.y = f;
        if (wingR) wingR.rotation.y = -f;
      }
    };
  }
  // Fallback if models not passed
  const glow = new THREE.PointLight(0xff1a3c, 9.5, 34);
  glow.position.set(0, 4.5, 1.8);
  root.add(glow);
  return { root, meshRoot: root, mixer: null, playAnim: () => {}, baseScale: 1.0, animateDragon: () => {} };
}

export function createHermitTrueDevilModel(models = null) {
  const root = new THREE.Group();
  const gltf = models && (models.hermit_true_devil || models.devil_boss);
  if (gltf) {
    const meshRoot = cloneModelScene(gltf, true);
    const { mixer, playAnim } = buildAnimController(meshRoot, gltf);
    if (meshRoot) {
      meshRoot.scale.setScalar(2.45);
      root.add(meshRoot);
    }
    const wingL = meshRoot?.getObjectByName('Wing_L');
    const wingR = meshRoot?.getObjectByName('Wing_R');
    const glow = new THREE.PointLight(0xff2a00, 11.5, 38);
    glow.position.set(0, 4.6, 1.8);
    root.add(glow);
    return {
      root,
      meshRoot: meshRoot || root,
      mixer,
      playAnim,
      baseScale: 2.45,
      animateDragon: (t) => {
        const f = Math.sin(t * 4.2) * 0.32;
        if (wingL) wingL.rotation.y = f;
        if (wingR) wingR.rotation.y = -f;
      }
    };
  }
  return createDevilBossModel(models);
}

export function createEnemyModel(type, models, modelOverrideKey = null) {
  const key = modelOverrideKey || type;
  if((type==='imp'||type==='wolf') && key===type){
    const enemy=wildFolk(type);
    if(globalThis.document)attachContactShadow(enemy.root,.82);
    return enemy;
  }
  if (key === 'dragon_boss') return createDragonBossModel(models);
  if (key === 'ice_giant_boss') return createIceGiantBossModel();
  if (key === 'fire_golem_boss') return createFireGolemBossModel();
  if (key === 'hermit_true_devil') return createHermitTrueDevilModel(models);
  if (key === 'devil_boss') return createDevilBossModel(models);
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

  if(type==='imp'||type==='wolf'||type==='wolf_leader')dressTown(root,models,'Horns',.87);
  if(type==='elite_knight')dressTown(root,models,'Shield',.5);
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

function dressTown(root,models,name,h){
  const piece=models.towns?.scene.getObjectByName('Town'+name)?.clone();
  if(!piece||!root.children.length)return;
  const bounds=new THREE.Box3().setFromObject(root);
  const height=bounds.max.y-bounds.min.y;
  if(!Number.isFinite(height))return;
  piece.scale.setScalar(height*.48);
  piece.position.set(name==='Shield'?-height*.23:0,bounds.min.y+h*height,name==='Shield'?height*.22:0);
  root.add(piece);
  const head=root.getObjectByName('head');
  if(head&&['Hat','Helm','Horns'].includes(name))head.attach(piece);
}
