import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

const MODEL_PATHS = {
  pantheon:'./assets/models/pantheon.glb',
  ascension:'./assets/models/ascension.glb',
  towns:'./assets/models/towns.glb',
  hero: './assets/models/hero.glb',
  scribe: './assets/models/scribe.glb',
  hermit: './assets/models/hermit.glb',
  boss_serpent: './assets/models/boss_serpent.glb',
  devil_boss: './assets/models/devil_boss.glb',
  pirate_askeladd: './assets/models/pirate_askeladd.glb',
  pirate_crew: './assets/models/pirate_crew.glb',
  jarl_ice: './assets/models/jarl_ice.glb',
  emperor_gold: './assets/models/emperor_gold.glb',
  airship: './assets/models/airship.glb',
  archangel_god: './assets/models/archangel_god.glb',
  odin_god: './assets/models/odin_god.glb',
  thor_god: './assets/models/thor_god.glb',
  freya_god: './assets/models/freya_god.glb',
  ancient_dragon: './assets/models/ancient_dragon.glb',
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
  villager: './assets/models/villager.glb',
  castle_keep: './assets/models/castle_keep.glb',
  castle_church: './assets/models/castle_church.glb',
  city_house_a: './assets/models/city_house_a.glb',
  city_house_b: './assets/models/city_house_b.glb',
  city_tavern: './assets/models/city_tavern.glb',
  city_market: './assets/models/city_market.glb',
  city_tower: './assets/models/city_tower.glb'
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
