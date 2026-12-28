import * as THREE from 'three';
import { loadVisualGlb, instantiateNormalizedGlb } from '../../visuals/shared/glbRegistry.js';
import { RARITY_PALETTE, disposeObject3D } from '../../visuals/shared/pbrUtils.js';
import { ARMOR_SETS, applyModularArmorSet, updateModularArmorEffects } from '../../visuals/equipment/armorSets.js';
import { WEAPON_CATALOG, createWeaponMesh } from '../../visuals/weapons/weaponCatalog.js';
import { setWeaponEnhancement, removeWeaponEnhancement, updateWeaponEffects } from '../../visuals/weapons/weaponEnhancement.js';
import { WINGS_CATALOG, createCosmeticWings } from '../../visuals/wings/cosmeticWings.js';
import { PETS_CATALOG, createCosmeticPet } from '../../visuals/pets/cosmeticPets.js';
import { MOUNTS_CATALOG, createCosmeticMount } from '../../visuals/mounts/cosmeticMounts.js';

/**
 * «Лавка Вечности» — Premium Cosmetic Store UI + Interactive 3D Fitting Room
 * Public integration API:
 *   openCosmeticStore({ products, ownedItems, equippedItems, onPurchase, onEquip, onClose })
 *
 * Pure visual/UI layer: never modifies player stats, saves, or real currency (Codex's domain).
 */

export const STORE_CATEGORIES = [
  { id: 'showcase', label: '✦ Витрина' },
  { id: 'skins', label: '🛡️ Облики' },
  { id: 'weapons', label: '⚔️ Оружие' },
  { id: 'wings', label: '🪽 Крылья' },
  { id: 'pets', label: '🐾 Питомцы' },
  { id: 'mounts', label: '🐎 Транспорт' },
  { id: 'spells', label: '✨ Эффекты заклинаний' },
  { id: 'housing', label: '🏛️ Украшения жилища' },
  { id: 'bundles', label: '👑 Наборы' }
];

const SPELL_FX_DEMO = [
  { id: 'vfx_constellation', category: 'spells', name: 'Росчерк Созвездий', rarity: 'epic', icon: '🌌', desc: 'Звёздные глифы Переписчиков вокруг заклинаний', color: 0x6ee7ff, priceDemo: 1150 },
  { id: 'vfx_ember_script', category: 'spells', name: 'Огненная Каллиграфия', rarity: 'legendary', icon: '🔥', desc: 'Пылающие руны и золотые искры при касте', color: 0xff5a1f, priceDemo: 1950 },
  { id: 'vfx_frost_seal', category: 'spells', name: 'Печать Вечной Зимы', rarity: 'rare', icon: '❄️', desc: 'Ледяные кристаллы под ногами героя', color: 0x7ce8ff, priceDemo: 680 }
];

const HOUSING_DEMO = [
  { id: 'home_astrolabe', category: 'housing', name: 'Астролябия Архивариуса', rarity: 'legendary', icon: '🪐', desc: 'Вращающаяся золотая сфера созвездий для зала', color: 0xffcf54, priceDemo: 1650 },
  { id: 'home_scribe_banner', category: 'housing', name: 'Штандарт Переписчиков', rarity: 'rare', icon: '🚩', desc: 'Тканый стяг со знаком разомкнутого ромба', color: 0x38bdf8, priceDemo: 520 }
];

const BUNDLES_DEMO = [
  {
    id: 'bundle_last_scribe',
    category: 'bundles',
    name: 'Набор «Последний Переписчик»',
    rarity: 'legendary',
    icon: '👑',
    desc: 'Броня Последнего Переписчика + Перо забытого мира + Крылья звёздной пыли + Звёздный кит',
    items: { armor: 'set_last_scribe', weapon: 'wpn_staff_forgotten_quill', wings: 'wings_stardust', pet: 'pet_star_whale' },
    priceDemo: 6900
  },
  {
    id: 'bundle_dragon_heir',
    category: 'bundles',
    name: 'Набор «Наследник Дракона»',
    rarity: 'legendary',
    icon: '🐉',
    desc: 'Броня Наследника Дракона + Клык древнего дракона + Крылья Древнего Дракона + Молодой дракон',
    items: { armor: 'set_dragon_heir', weapon: 'wpn_sword_dragon_fang', wings: 'wings_ancient_dragon', mount: 'mount_young_dragon' },
    priceDemo: 7400
  }
];

export function buildDemoStoreProducts() {
  return [
    ...ARMOR_SETS.map((s) => ({ id: s.id, category: 'skins', name: s.name, rarity: s.rarity, icon: '🛡️', desc: s.style, priceDemo: s.priceDemo })),
    ...WEAPON_CATALOG.map((w) => ({ id: w.id, category: 'weapons', name: w.name, rarity: w.rarity, icon: w.type === 'bow' ? '🏹' : w.type === 'tome' ? '📖' : w.type === 'orb' ? '🔮' : w.type === 'axe' ? '🪓' : w.type === 'sword' ? '⚔️' : '🪄', desc: `Тип: ${w.type}`, priceDemo: w.priceDemo })),
    ...WINGS_CATALOG.map((w) => ({ id: w.id, category: 'wings', name: w.name, rarity: w.rarity, icon: '🪽', desc: 'Косметические крылья с 5 анимациями', priceDemo: w.priceDemo })),
    ...PETS_CATALOG.map((p) => ({ id: p.id, category: 'pets', name: p.name, rarity: p.rarity, icon: '🐾', desc: p.feature, priceDemo: p.priceDemo })),
    ...MOUNTS_CATALOG.map((m) => ({ id: m.id, category: 'mounts', name: m.name, rarity: m.rarity, icon: '🐎', desc: 'Ездовой спутник с анимацией галопа', priceDemo: m.priceDemo })),
    ...SPELL_FX_DEMO,
    ...HOUSING_DEMO,
    ...BUNDLES_DEMO
  ];
}

export const DEMO_STORE_PRODUCTS = buildDemoStoreProducts();

let _cssLoaded = false;
function ensureStylesheet() {
  if (_cssLoaded || document.getElementById('lavka-vechnosti-css')) return;
  _cssLoaded = true;
  const link = document.createElement('link');
  link.id = 'lavka-vechnosti-css';
  link.rel = 'stylesheet';
  link.href = new URL('./cosmeticStore.css', import.meta.url).href;
  document.head.appendChild(link);
}

export const SCRIBE_SKIN_THEMES = {
  scribe_apprentice: { cloak: 0x283563, trim: 0x11858a, rune: 0x5eead4, aura: 0x38bdf8, crystals: false },
  fort_guard:        { cloak: 0x1e3a8a, trim: 0x94a3b8, rune: 0x60a5fa, aura: 0x3b82f6, crystals: false },
  rocktooth_ranger:  { cloak: 0x3f2e21, trim: 0x65a30d, rune: 0xa3e635, aura: 0x84cc16, crystals: false },
  winter_guardian:   { cloak: 0x0c4a6e, trim: 0x7dd3fc, rune: 0x38bdf8, aura: 0x7dd3fc, crystals: true },
  golden_mage:       { cloak: 0x78350f, trim: 0x14b8a6, rune: 0xfacc15, aura: 0xfde047, crystals: true },
  dragon_heir:       { cloak: 0x7f1d1d, trim: 0xf97316, rune: 0xff4500, aura: 0xff5722, crystals: true },
  ash_lord:          { cloak: 0x1c1917, trim: 0xdc2626, rune: 0xf97316, aura: 0xef4444, crystals: true },
  eternity_keeper:   { cloak: 0xf1f5f9, trim: 0xfacc15, rune: 0xfef08a, aura: 0xfff3b0, crystals: true },
  void_lord:         { cloak: 0x2e1065, trim: 0xa855f7, rune: 0xd946ef, aura: 0xc084fc, crystals: true },
  last_scribe:       { cloak: 0x0f172a, trim: 0xfde047, rune: 0x22d3ee, aura: 0xfde047, crystals: true }
};

export function applyScribeSkinTheme(root, skinId) {
  if (!root) return;
  const oldAura = root.getObjectByName('ScribeSkinAura');
  if (oldAura) oldAura.parent?.remove(oldAura);
  const theme = SCRIBE_SKIN_THEMES[skinId];
  if (!theme) return;

  root.traverse((m) => {
    if (!m.isMesh || !m.material) return;
    const mat = m.material;
    const n = (mat.name || '').toLowerCase();
    if (n.includes('indigo') || n.includes('cloak') || n.includes('cape') || n.includes('cloth')) {
      mat.color?.setHex(theme.cloak);
    } else if (n.includes('silk') || n.includes('trim') || n.includes('edge')) {
      mat.color?.setHex(theme.trim);
      if (mat.emissive) { mat.emissive.setHex(theme.trim); mat.emissiveIntensity = 0.25; }
    } else if (n.includes('rune') || n.includes('fire')) {
      mat.color?.setHex(theme.rune);
      if (mat.emissive) { mat.emissive.setHex(theme.rune); mat.emissiveIntensity = 1.25; }
    }
  });

  // Clean glowing ground rune + optional orbiting elemental crystals (zero head clipping!)
  const auraGrp = new THREE.Group();
  auraGrp.name = 'ScribeSkinAura';
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.72, 32),
    new THREE.MeshBasicMaterial({ color: theme.aura, transparent: true, opacity: 0.55, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;
  auraGrp.add(ring);

  if (theme.crystals) {
    const cMat = new THREE.MeshStandardMaterial({ color: theme.rune, emissive: theme.aura, emissiveIntensity: 1.1, roughness: 0.2 });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), cMat);
      shard.scale.set(0.7, 1.5, 0.7);
      shard.position.set(Math.cos(a) * 0.75, 0.75 + (i % 2) * 0.25, Math.sin(a) * 0.75);
      auraGrp.add(shard);
    }
  }
  root.add(auraGrp);
}

let _activeHandle = null;

export function openCosmeticStore({
  products = DEMO_STORE_PRODUCTS,
  previewHero = null,
  goldBalance = null,
  ownedItems = [],
  equippedItems = {},
  onPurchase = null,
  onEquip = null,
  onClose = null
} = {}) {
  ensureStylesheet();
  if (_activeHandle) _activeHandle.close();

  const ownedSet = new Set(ownedItems);
  let activeCategory = 'showcase';
  let selectedProduct = products[0] || null;
  let previewEnhance = 0;
  let previewWingState = 'glide';

  // Create overlay DOM
  const overlay = document.createElement('div');
  overlay.className = 'lv-overlay';
  overlay.innerHTML = `
    <div class="lv-shell" role="dialog" aria-label="Лавка Вечности">
      <div class="lv-header">
        <div class="lv-title-wrap">
          <div class="lv-emblem">◇</div>
          <div>
            <h2 class="lv-title">Лавка Вечности</h2>
            <div class="lv-subtitle">Косметическая витрина Переписчиков · 3D-примерочная (без изменения статов)</div>
          </div>
        </div>
        <button class="lv-close" type="button" data-lv-close>✕ Закрыть</button>
      </div>
      <div class="lv-tabs" data-lv-tabs></div>
      <div class="lv-body">
        <div class="lv-stage-panel">
          <div class="lv-canvas-wrap" data-lv-canvas-wrap>
            <div class="lv-stage-hud">
              <span class="lv-badge" data-lv-preview-lbl>3D-Примерочная · Переписчик</span>
              <span class="lv-badge">ЛКМ — вращать · Колесо — зум</span>
            </div>
          </div>
          <div class="lv-stage-controls">
            <div class="lv-ctrl-group">
              <span>Заточка: <b data-lv-enh-val>+0</b></span>
              <input type="range" min="0" max="15" value="0" data-lv-enh-slider style="width:96px;accent-color:#f0c869" />
            </div>
            <div class="lv-ctrl-group">
              <button class="lv-btn" type="button" data-lv-wing-state>🪽 Крылья: Парение</button>
              <button class="lv-btn" type="button" data-lv-reset>↺ Сбросить образ</button>
            </div>
          </div>
        </div>
        <div class="lv-catalog-panel">
          <div class="lv-grid" data-lv-grid></div>
          <div class="lv-detail-bar" data-lv-detail></div>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add('lv-open'));

  // ------------------------------------------------------------------
  // 3D FITTING ROOM SCENE (isolated renderer, lazy-loaded hero, zero leaks)
  // ------------------------------------------------------------------
  const canvasWrap = overlay.querySelector('[data-lv-canvas-wrap]');
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 60);
  camera.position.set(0, 1.55, 4.4);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  canvasWrap.appendChild(renderer.domElement);

  const keyLight = new THREE.DirectionalLight(0xffe4b5, 1.92);
  keyLight.position.set(3.5, 5.5, 4.2);
  const fillLight = new THREE.HemisphereLight(0x9ec4ff, 0x4d4034, 0.68);
  const rimLight = new THREE.DirectionalLight(0x7c9aff, 0.45);
  rimLight.position.set(-3.2, 3.0, -3.5);
  scene.add(keyLight, fillLight, rimLight);

  // Pedestal with ornate golden ring
  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(1.45, 1.62, 0.18, 36),
    new THREE.MeshStandardMaterial({ color: 0x162244, roughness: 0.45, metalness: 0.45 })
  );
  pedestal.position.y = -0.09;
  const pedRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.46, 0.032, 8, 48),
    new THREE.MeshStandardMaterial({ color: 0xf0c869, emissive: 0xb87d1c, emissiveIntensity: 0.55, metalness: 0.85, roughness: 0.25 })
  );
  pedRing.rotation.x = Math.PI / 2;
  pedRing.position.y = 0.01;
  scene.add(pedestal, pedRing);

  const turntable = new THREE.Group();
  scene.add(turntable);

  const heroPivot = new THREE.Group();
  turntable.add(heroPivot);

  let heroMixer = null;
  let currentWeapon = null;
  let currentWings = null;
  let currentPet = null;
  let currentMount = null;
  let currentExtra = null;

  // Lazy-load sculpted animated Quaternius CC0 Hero GLB (preserves Codex previewHero hook!)
  if (previewHero) {
    heroPivot.add(previewHero.root);
    heroMixer = previewHero.mixer;
    if (previewHero.playAnim) previewHero.playAnim('Idle', 0.01);
  } else loadVisualGlb('./assets/models/cosmetics/q_knight_hero.glb').then((gltf) => {
    const inst = instantiateNormalizedGlb(gltf, { targetHeight: 1.85, centerY: false });
    if (inst) {
      heroPivot.add(inst.root);
      heroMixer = inst.mixer;
      const idleClip = Object.entries(inst.actions).find(([k]) => /idle/i.test(k))?.[1] || Object.values(inst.actions)[0];
      idleClip?.play();
    }
  });

  function clearPreviewPiece(kind) {
    if (kind === 'weapon' && currentWeapon) {
      removeWeaponEnhancement(currentWeapon);
      heroPivot.remove(currentWeapon);
      disposeObject3D(currentWeapon);
      currentWeapon = null;
      if (previewHero?.weaponMesh) previewHero.weaponMesh.visible = true;
    }
    if (kind === 'wings' && currentWings) {
      heroPivot.remove(currentWings.root);
      disposeObject3D(currentWings.root);
      currentWings = null;
    }
    if (kind === 'pet' && currentPet) {
      turntable.remove(currentPet.root);
      disposeObject3D(currentPet.root);
      currentPet = null;
    }
    if (kind === 'mount' && currentMount) {
      turntable.remove(currentMount.root);
      disposeObject3D(currentMount.root);
      currentMount = null;
      heroPivot.position.set(0, 0, 0);
      heroPivot.scale.setScalar(1);
      camZ = 4.4;
    }
    if (kind === 'extra' && currentExtra) {
      turntable.remove(currentExtra);
      disposeObject3D(currentExtra);
      currentExtra = null;
    }
  }

  function resetPreview() {
    if (previewHero) {
      applyScribeSkinTheme(heroPivot, 'scribe_apprentice');
      const aura = heroPivot.getObjectByName('ScribeSkinAura');
      if (aura) aura.parent?.remove(aura);
    } else {
      applyModularArmorSet(heroPivot, null);
    }
    clearPreviewPiece('weapon');
    clearPreviewPiece('wings');
    clearPreviewPiece('pet');
    clearPreviewPiece('mount');
    clearPreviewPiece('extra');
    overlay.querySelector('[data-lv-preview-lbl]').textContent = '3D-Примерочная · Исходный образ';
  }

  function normalizePetScale(petRoot, targetMax = 0.58) {
    petRoot.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(petRoot);
    const size = new THREE.Vector3();
    box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z, 0.01);
    if (maxDim > targetMax * 1.15 || maxDim < targetMax * 0.45) {
      const k = targetMax / maxDim;
      petRoot.scale.multiplyScalar(k);
    }
  }

  function previewProduct(prod) {
    if (!prod) return;
    selectedProduct = prod;
    overlay.querySelector('[data-lv-preview-lbl]').textContent = `Примерка: ${prod.name}`;

    if (prod.category === 'skins') {
      clearPreviewPiece('mount');
      if (previewHero) applyScribeSkinTheme(heroPivot, prod.id);
      else applyModularArmorSet(heroPivot, prod.id);
    } else if (prod.category === 'weapons') {
      clearPreviewPiece('mount');
      clearPreviewPiece('weapon');
      if (previewHero?.weaponMesh) previewHero.weaponMesh.visible = false;
      currentWeapon = createWeaponMesh(prod.id);
      if (previewHero) {
        currentWeapon.position.set(-0.50, 0.68, 0.28);
        currentWeapon.scale.setScalar(0.68);
        currentWeapon.rotation.set(0.18, 0, 0.14);
      } else {
        currentWeapon.position.set(0.66, 1.05, 0.25);
        currentWeapon.rotation.z = -0.22;
      }
      heroPivot.add(currentWeapon);
      if (previewEnhance > 0) setWeaponEnhancement(currentWeapon, previewEnhance);
    } else if (prod.category === 'wings') {
      clearPreviewPiece('mount');
      clearPreviewPiece('wings');
      currentWings = createCosmeticWings(prod.id);
      currentWings.setState(previewWingState);
      heroPivot.add(currentWings.root);
    } else if (prod.category === 'pets') {
      clearPreviewPiece('mount');
      clearPreviewPiece('pet');
      currentPet = createCosmeticPet(prod.id);
      normalizePetScale(currentPet.root, 0.58);
      currentPet.root.position.set(-1.05, Math.min(0.95, Math.max(0.18, currentPet.def.hover || 0.35)), 0.35);
      turntable.add(currentPet.root);
    } else if (prod.category === 'mounts') {
      clearPreviewPiece('pet');
      clearPreviewPiece('mount');
      currentMount = createCosmeticMount(prod.id);
      currentMount.setMode('walk');
      currentMount.root.scale.setScalar(1.42);
      turntable.add(currentMount.root);
      heroPivot.scale.setScalar(previewHero ? 0.68 : 0.85);
      heroPivot.position.set(0, currentMount.riderSocket.position.y * 1.42 - 0.32, currentMount.riderSocket.position.z * 1.42);
      camZ = 5.6;
    } else if (prod.category === 'spells' || prod.category === 'housing') {
      clearPreviewPiece('extra');
      const g = new THREE.Group();
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.15, 0.045, 10, 42),
        new THREE.MeshBasicMaterial({ color: prod.color || 0x6ee7ff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = prod.category === 'housing' ? 1.55 : 0.08;
      g.add(ring);
      currentExtra = g;
      turntable.add(currentExtra);
    } else if (prod.category === 'bundles' && prod.items) {
      resetPreview();
      if (prod.items.armor) {
        if (previewHero) applyScribeSkinTheme(heroPivot, prod.items.armor);
        else applyModularArmorSet(heroPivot, prod.items.armor);
      }
      if (prod.items.weapon) {
        if (previewHero?.weaponMesh) previewHero.weaponMesh.visible = false;
        currentWeapon = createWeaponMesh(prod.items.weapon);
        currentWeapon.position.set(previewHero ? -0.50 : 0.66, previewHero ? 0.68 : 1.05, 0.28);
        if (previewHero) currentWeapon.scale.setScalar(0.68);
        heroPivot.add(currentWeapon);
        if (previewEnhance > 0) setWeaponEnhancement(currentWeapon, previewEnhance);
      }
      if (prod.items.wings) {
        currentWings = createCosmeticWings(prod.items.wings);
        currentWings.setState(previewWingState);
        heroPivot.add(currentWings.root);
      }
      if (prod.items.pet) {
        currentPet = createCosmeticPet(prod.items.pet);
        normalizePetScale(currentPet.root, 0.58);
        currentPet.root.position.set(-1.05, Math.min(0.95, Math.max(0.18, currentPet.def.hover || 0.35)), 0.35);
        turntable.add(currentPet.root);
      }
      if (prod.items.mount) {
        currentMount = createCosmeticMount(prod.items.mount);
        currentMount.setMode('walk');
        currentMount.root.scale.setScalar(1.42);
        turntable.add(currentMount.root);
        heroPivot.scale.setScalar(previewHero ? 0.68 : 0.85);
        heroPivot.position.set(0, currentMount.riderSocket.position.y * 1.42 - 0.32, currentMount.riderSocket.position.z * 1.42);
        camZ = 5.6;
      }
      overlay.querySelector('[data-lv-preview-lbl]').textContent = `Набор: ${prod.name}`;
    }

    renderDetailBar();
  }

  // Orbit drag & wheel zoom
  let dragging = false;
  let lastX = 0;
  let camZ = 4.4;
  const onDown = (e) => { dragging = true; lastX = e.clientX; };
  const onMove = (e) => {
    if (!dragging) return;
    turntable.rotation.y += (e.clientX - lastX) * 0.012;
    lastX = e.clientX;
  };
  const onUp = () => { dragging = false; };
  const onWheel = (e) => {
    e.preventDefault();
    camZ = Math.max(2.3, Math.min(7.2, camZ + e.deltaY * 0.0035));
    camera.position.z = camZ;
  };
  canvasWrap.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  canvasWrap.addEventListener('wheel', onWheel, { passive: false });

  // Resize observer
  const syncSize = () => {
    const w = Math.max(240, canvasWrap.clientWidth);
    const h = Math.max(220, canvasWrap.clientHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  };
  syncSize();
  const ro = new ResizeObserver(syncSize);
  ro.observe(canvasWrap);

  // Controls
  const enhSlider = overlay.querySelector('[data-lv-enh-slider]');
  const enhVal = overlay.querySelector('[data-lv-enh-val]');
  enhSlider.addEventListener('input', () => {
    previewEnhance = Number(enhSlider.value);
    enhVal.textContent = `+${previewEnhance}`;
    if (currentWeapon) setWeaponEnhancement(currentWeapon, previewEnhance);
  });

  const wingStates = [
    ['glide', 'Парение'],
    ['flight', 'Полёт'],
    ['unfurl', 'Раскрытие'],
    ['folded', 'Сложены'],
    ['landing', 'Посадка']
  ];
  let wingStateIdx = 0;
  const wingBtn = overlay.querySelector('[data-lv-wing-state]');
  wingBtn.addEventListener('click', () => {
    wingStateIdx = (wingStateIdx + 1) % wingStates.length;
    previewWingState = wingStates[wingStateIdx][0];
    wingBtn.textContent = `🪽 Крылья: ${wingStates[wingStateIdx][1]}`;
    if (currentWings) currentWings.setState(previewWingState);
  });

  overlay.querySelector('[data-lv-reset]').addEventListener('click', resetPreview);

  // Render Tabs & Grid
  const tabsEl = overlay.querySelector('[data-lv-tabs]');
  const gridEl = overlay.querySelector('[data-lv-grid]');
  const detailEl = overlay.querySelector('[data-lv-detail]');

  function renderTabs() {
    tabsEl.innerHTML = '';
    for (const cat of STORE_CATEGORIES) {
      if(cat.id!=='showcase'&&!products.some(p=>p.category===cat.id))continue;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `lv-tab ${activeCategory === cat.id ? 'active' : ''}`;
      b.textContent = cat.label;
      b.addEventListener('click', () => {
        activeCategory = cat.id;
        renderTabs();
        renderGrid();
        if(previewHero)gridEl.querySelector('.lv-card')?.click();
      });
      tabsEl.appendChild(b);
    }
  }

  function renderGrid() {
    gridEl.innerHTML = '';
    const filtered = activeCategory === 'showcase'
      ? products.filter((p) => p.rarity === 'legendary').slice(0, 14)
      : products.filter((p) => p.category === activeCategory);

    for (const prod of filtered) {
      const rp = RARITY_PALETTE[prod.rarity] || RARITY_PALETTE.common;
      const owned = ownedSet.has(prod.id);
      const card = document.createElement('div');
      card.className = `lv-card ${selectedProduct?.id === prod.id ? 'selected' : ''}`;
      card.style.setProperty('--rarity-color', rp.css);
      card.innerHTML = `
        <div class="lv-card-icon">${prod.icon || '✦'}</div>
        <div class="lv-card-name">${prod.name}</div>
        <div class="lv-card-meta">${prod.desc || ''}</div>
        <div class="lv-card-foot">
          <span class="lv-rarity-pill">${rp.label}</span>
          <span style="color:${owned ? '#64e7b5' : '#ffe394'}">${owned ? '✓ В коллекции' : `${prod.priceDemo || 0} ✦`}</span>
        </div>
      `;
      card.addEventListener('click', () => {
        previewProduct(prod);
        gridEl.querySelectorAll('.lv-card').forEach((c) => c.classList.remove('selected'));
        card.classList.add('selected');
      });
      gridEl.appendChild(card);
    }
  }

  function renderDetailBar() {
    if (!selectedProduct) {
      detailEl.innerHTML = '<span style="color:#9cb2d8;font-size:12.5px">Выберите товар для 3D-примерки</span>';
      return;
    }
    const owned = ownedSet.has(selectedProduct.id);
    const isEquipped = Object.values(equippedItems || {}).includes(selectedProduct.id);
    detailEl.innerHTML = `
      <div>
        <div style="font-weight:700;font-size:13.5px;color:#fff4d0">${selectedProduct.name}</div>
        <div style="font-size:11.5px;color:#9cb2d8">${selectedProduct.desc || ''}</div>
      </div>
      <div style="display:flex;gap:8px">
        ${owned
          ? `<button class="lv-btn lv-btn-gold" type="button" data-lv-act="equip">${isEquipped ? '✓ Надето' : 'Надеть облик'}</button>`
          : `<button class="lv-btn lv-btn-gold" type="button" data-lv-act="buy">✦ Получить (${selectedProduct.priceDemo || 0})</button>`}
      </div>
    `;
    const actBtn = detailEl.querySelector('[data-lv-act]');
    if (actBtn) {
      if(goldBalance!==null){
        const price=selectedProduct.priceDemo;
        actBtn.disabled=!owned&&price>goldBalance;
        actBtn.textContent=owned?(isEquipped?'Снять':'Надеть'):
          (actBtn.disabled?'Нужно ':'Купить и надеть · ')+price+' зол.';
      }
      actBtn.addEventListener('click', () => {
        if (actBtn.dataset.lvAct === 'buy') {
          onPurchase?.(selectedProduct);
        } else {
          onEquip?.(selectedProduct);
        }
      });
    }
  }

  renderTabs();
  renderGrid();
  renderDetailBar();

  // Render loop
  let rafId = 0;
  let lastT = performance.now();
  let elapsed = 0;
  const tick = (now) => {
    rafId = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    elapsed += dt;
    if (!dragging) turntable.rotation.y += dt * 0.25;
    if (heroMixer) heroMixer.update(dt);
    updateModularArmorEffects(heroPivot, elapsed);
    const skinAura = heroPivot.getObjectByName('ScribeSkinAura');
    if (skinAura) {
      skinAura.rotation.y = elapsed * 1.1;
      skinAura.position.y = Math.sin(elapsed * 2.4) * 0.05;
    }
    updateWeaponEffects(dt);
    if (currentWings) currentWings.update(dt, elapsed);
    if (currentPet) currentPet.update(dt, elapsed, null, 0);
    if (currentMount) currentMount.update(dt, elapsed);
    if (currentExtra) currentExtra.rotation.y = elapsed * 0.85;
    renderer.render(scene, camera);
  };
  rafId = requestAnimationFrame(tick);

  function close() {
    cancelAnimationFrame(rafId);
    ro.disconnect();
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    resetPreview();
    // The host owns the preview rig and its shared geometries.
    previewHero?.root.removeFromParent();
    disposeObject3D(scene);
    renderer.dispose();
    overlay.classList.remove('lv-open');
    setTimeout(() => overlay.remove(), 220);
    _activeHandle = null;
    onClose?.();
  }

  overlay.querySelector('[data-lv-close]').addEventListener('click', close);
  _activeHandle = { close, previewProduct, resetPreview };
  return _activeHandle;
}
