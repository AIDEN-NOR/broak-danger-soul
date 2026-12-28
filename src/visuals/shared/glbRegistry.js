import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { harmonizeMaterialToGameStyle } from './pbrUtils.js';

/**
 * Lazy-loading cached GLB registry for all Quaternius CC0 visual assets
 * (hero, armor pieces, weapons, pets, mounts).
 * Auto-normalizes every model to exact target height (metres) with feet at y = 0.
 */

const _loader = new GLTFLoader();
const _cache = new Map();

export function loadVisualGlb(url) {
  if (!_cache.has(url)) {
    _cache.set(url, _loader.loadAsync(url).catch(() => null));
  }
  return _cache.get(url);
}

/**
 * Clones a loaded GLB (with SkeletonUtils if skinned), auto-scales to targetHeight,
 * centers X/Z and grounds min.y at y = 0 (or centers Y if centerY=true).
 * Optional tintColor & emissive boost apply rarity styling cleanly.
 */
export function instantiateNormalizedGlb(gltf, {
  targetHeight = 1.6,
  centerY = false,
  tintHex = null,
  emissiveHex = null,
  emissiveIntensity = 0.0
} = {}) {
  if (!gltf?.scene) return null;
  const hasSkin = gltf.scene.children.some((c) => c.type === 'SkinnedMesh') || Boolean(gltf.animations?.length);
  const clone = hasSkin ? SkeletonUtils.clone(gltf.scene) : gltf.scene.clone(true);

  clone.traverse((child) => {
    if (!child.isMesh) return;
    child.castShadow = true;
    child.receiveShadow = true;
    if (child.material) {
      child.material = child.material.clone();
      if (tintHex !== null && child.material.color) {
        child.material.color.lerp(new THREE.Color(tintHex), 0.32);
      }
      if (emissiveHex !== null && emissiveIntensity > 0 && child.material.emissive) {
        child.material.emissive.setHex(emissiveHex);
        child.material.emissiveIntensity = Math.min(0.65, emissiveIntensity);
      }
      harmonizeMaterialToGameStyle(child.material);
    }
  });

  clone.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(clone);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const maxDim = Math.max(size.y, 0.001);
  const s = targetHeight / maxDim;
  clone.scale.multiplyScalar(s);
  clone.position.set(
    -center.x * s,
    centerY ? -center.y * s : -box.min.y * s,
    -center.z * s
  );

  const wrapper = new THREE.Group();
  wrapper.add(clone);

  let mixer = null;
  let actions = {};
  if (gltf.animations?.length) {
    mixer = new THREE.AnimationMixer(clone);
    for (const clip of gltf.animations) {
      actions[clip.name] = mixer.clipAction(clip);
    }
  }
  return { root: wrapper, model: clone, mixer, actions };
}
