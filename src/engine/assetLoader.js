import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { applyToonMaterials } from './toonStyle.js';

// Auto-normalized target height (in metres) for Quaternius CC0 medieval & nature GLBs
const NORMALIZE_HEIGHT = {
  q_blacksmith: 6.4,
  q_mill: 11.8,
  q_well: 2.8,
  q_cart: 2.1,
  q_tree_oak: 8.6,
  q_tree_birch: 8.0
};

function normalizeGltfToHeight(scene, targetHeight) {
  scene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(scene);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  if (size.y < 0.0001) return scene;
  const s = targetHeight / size.y;
  const wrapper = new THREE.Group();
  scene.scale.multiplyScalar(s);
  scene.position.set(-center.x * s, -box.min.y * s, -center.z * s);
  wrapper.add(scene);
  return wrapper;
}

const MODEL_PATHS = {
  pantheon:'./assets/models/pantheon.glb',
  ascension:'./assets/models/ascension.glb',
  towns:'./assets/models/towns.glb',
  hero: './assets/models/hero.glb',
  scribe: './assets/models/scribe.glb',
  hermit: './assets/models/hermit.glb',
  boss_serpent: './assets/models/boss_serpent.glb',
  devil_boss: './assets/models/sketchfab/hell_demon_boss.glb?v=2',
  pirate_askeladd: './assets/models/pirate_askeladd.glb',
  pirate_crew: './assets/models/sketchfab/pirate_crew_sf.glb',
  jarl_ice: './assets/models/sketchfab/jarl_ice_sf.glb?v=2',
  emperor_gold: './assets/models/emperor_gold.glb',
  airship: './assets/models/sketchfab/airship_cargo.glb',
  archangel_god: './assets/models/sketchfab/archangel_god_sf.glb',
  odin_god: './assets/models/odin_god.glb',
  thor_god: './assets/models/thor_god.glb',
  freya_god: './assets/models/sketchfab/freya_god_sf.glb',
  ancient_dragon: './assets/models/sketchfab/ancient_dragon_sf.glb?v=2',
  hermit_true_devil: './assets/models/hermit_true_devil.glb',
  imp: './assets/models/imp.glb',
  wolf: './assets/models/wolf.glb',
  izba: './assets/models/izba.glb',
  tree_pine: './assets/models/tree_pine.glb',
  tree_birch: './assets/models/tree_birch.glb',
  rock_mossy: './assets/models/rock_mossy.glb',
  shrine_pillar: './assets/models/shrine_pillar.glb',
  lantern_post: './assets/models/lantern_post.glb',
  torch_lit: './assets/models/torch_lit.glb',
  banner_red: './assets/models/banner_red.glb',
  banner_blue: './assets/models/banner_blue.glb',
  chest_gold: './assets/models/chest_gold.glb',
  barrel: './assets/models/barrel.glb',
  blacksmith: './assets/models/blacksmith.glb',
  elite_knight: './assets/models/elite_knight.glb',
  ruin_arch: './assets/models/ruin_arch.glb',
  smith_table: './assets/models/smith_table.glb',
  king: './assets/models/king.glb',
  villager: './assets/models/sketchfab/villager_sf.glb',
  castle_keep: './assets/models/castle_keep.glb',
  castle_church: './assets/models/castle_church.glb',
  city_house_a: './assets/models/city_house_a.glb',
  city_house_b: './assets/models/city_house_b.glb',
  city_tavern: './assets/models/city_tavern.glb',
  city_market: './assets/models/city_market.glb',
  city_tower: './assets/models/city_tower.glb',
  q_blacksmith: './assets/models/quaternius/q_blacksmith.glb',
  q_mill: './assets/models/quaternius/q_mill.glb',
  q_well: './assets/models/quaternius/q_well.glb',
  q_cart: './assets/models/quaternius/q_cart.glb',
  q_tree_oak: './assets/models/quaternius/q_tree_oak.glb',
  q_tree_birch: './assets/models/quaternius/q_tree_birch.glb',
  sf_house: './assets/models/sketchfab/stylized_house.glb',
  sf_watchtower: './assets/models/sketchfab/watchtower_house.glb',
  sf_pirate_ship: './assets/models/sketchfab/pirate_ship.glb'
};

export async function loadAllModels(onProgress) {
  const loader = new GLTFLoader();
  const entries = Object.entries(MODEL_PATHS);
  const loaded = {};
  let done = 0;

  await Promise.all(
    entries.map(
      ([key, url]) =>
        new Promise((resolve) => {
          loader.load(
            url,
            (gltf) => {
              gltf.scene.traverse((child) => {
                if (child.isMesh) {
                  child.castShadow = true;
                  child.receiveShadow = true;
                }
              });
              applyToonMaterials(gltf.scene);
              if (NORMALIZE_HEIGHT[key]) {
                gltf.scene = normalizeGltfToHeight(gltf.scene, NORMALIZE_HEIGHT[key]);
              }
              loaded[key] = gltf;
              done++;
              if (onProgress) onProgress(done, entries.length);
              resolve();
            },
            undefined,
            (err) => {
              console.warn(`[AssetLoader] Could not load ${url}:`, err);
              loaded[key] = null;
              done++;
              if (onProgress) onProgress(done, entries.length);
              resolve();
            }
          );
        })
    )
  );

  return loaded;
}

export function cloneModelScene(gltf, useSkeleton = false) {
  if (!gltf || !gltf.scene) return null;
  const clone = useSkeleton ? SkeletonUtils.clone(gltf.scene) : gltf.scene.clone(true);
  clone.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
  return clone;
}
