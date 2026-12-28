/**
 * Broak Danger Soul — Unified Visual Integration Bridge
 * Safe read-only visual facade for Codex to wire into game.js without touching
 * gameplay logic, stats, economy, or saves.
 */

import { loadVisualGlb, instantiateNormalizedGlb } from './shared/glbRegistry.js';
export { RARITY_PALETTE, disposeObject3D, countTriangles } from './shared/pbrUtils.js';
export { ARMOR_SETS, createArmorPieceMesh, applyModularArmorSet, updateModularArmorEffects } from './equipment/armorSets.js';
export { WEAPON_CATALOG, createWeaponMesh } from './weapons/weaponCatalog.js';
export { setWeaponEnhancement, removeWeaponEnhancement, updateWeaponEffects } from './weapons/weaponEnhancement.js';
export { WINGS_CATALOG, createCosmeticWings } from './wings/cosmeticWings.js';
export { PETS_CATALOG, createCosmeticPet } from './pets/cosmeticPets.js';
export { MOUNTS_CATALOG, createCosmeticMount } from './mounts/cosmeticMounts.js';
export { DUNGEON_DECOR_THEMES, buildDungeonDecorLayer } from './dungeons/dungeonDecor.js';
export { openCosmeticStore, DEMO_STORE_PRODUCTS, STORE_CATEGORIES } from '../store/visuals/cosmeticStoreUI.js';

/**
 * Lazy-loads the sculpted animated Hero GLB (Quaternius CC0 KnightCharacter.glb,
 * auto-normalized to 1.85m height with feet at y = 0 and real skeletal animations).
 */
export async function loadScribeHeroV2(url = './assets/models/cosmetics/q_knight_hero.glb') {
  const gltf = await loadVisualGlb(url);
  if (!gltf) return { scene: null, animations: [], mixer: null, actions: {} };
  const inst = instantiateNormalizedGlb(gltf, { targetHeight: 1.85, centerY: false });
  return {
    scene: inst.root,
    animations: gltf.animations || [],
    mixer: inst.mixer,
    actions: inst.actions
  };
}
