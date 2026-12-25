import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

const MODEL_PATHS = {
  hero: './assets/models/hero.glb',
  hermit: './assets/models/hermit.glb',
  boss_serpent: './assets/models/boss_serpent.glb',
  imp: './assets/models/imp.glb',
  wolf: './assets/models/wolf.glb',
  izba: './assets/models/izba.glb',
  tree_pine: './assets/models/tree_pine.glb',
  tree_birch: './assets/models/tree_birch.glb',
  rock_mossy: './assets/models/rock_mossy.glb',
  shrine_pillar: './assets/models/shrine_pillar.glb',
  lantern_post: './assets/models/lantern_post.glb'
};

export async function loadAllModels() {
  const loader = new GLTFLoader();
  const entries = Object.entries(MODEL_PATHS);
  const loaded = {};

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
                  if (child.material) {
                    // Enhance stylized Aion/WoW readability & emissive response for Bloom
                    child.material.needsUpdate = true;
                  }
                }
              });
              loaded[key] = gltf;
              resolve();
            },
            undefined,
            (err) => {
              console.warn(`[AssetLoader] Could not load ${url}:`, err);
              loaded[key] = null;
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
