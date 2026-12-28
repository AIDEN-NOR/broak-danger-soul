import * as THREE from 'three';

/**
 * 3-step cel-shading gradient map (NearestFilter) and safe MeshToonMaterial converter
 * preserving textures, emissive channels, vertex colors, transparency, and material names.
 */

let _gradientMap = null;

export function getThreeStepGradientMap() {
  if (_gradientMap) return _gradientMap;
  const data = new Uint8Array([
    128, 128, 128, 255,
    198, 198, 198, 255,
    255, 255, 255, 255
  ]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  _gradientMap = tex;
  return tex;
}

function boostWarmColor(col) {
  const out = col ? col.clone() : new THREE.Color(0xffffff);
  const hsl = { h: 0, s: 0, l: 0 };
  out.getHSL(hsl);
  out.setHSL(
    hsl.h,
    Math.min(1.0, hsl.s * 1.16 + (hsl.s > 0.04 ? 0.04 : 0)),
    THREE.MathUtils.clamp(hsl.l * 1.05, 0.14, 0.94)
  );
  return out;
}

function toToonMaterial(src) {
  if (!src || !src.isMaterial || src.isShaderMaterial || src.isMeshBasicMaterial || src.isMeshToonMaterial) {
    return src;
  }
  const toon = new THREE.MeshToonMaterial({
    name: src.name || '',
    color: boostWarmColor(src.color),
    map: src.map || null,
    alphaMap: src.alphaMap || null,
    emissive: src.emissive ? src.emissive.clone() : new THREE.Color(0x000000),
    emissiveMap: src.emissiveMap || null,
    emissiveIntensity: src.emissiveIntensity ?? 1.0,
    normalMap: src.normalMap || null,
    transparent: Boolean(src.transparent),
    opacity: src.opacity ?? 1.0,
    alphaTest: src.alphaTest ?? 0,
    side: src.side ?? THREE.FrontSide,
    vertexColors: Boolean(src.vertexColors),
    gradientMap: getThreeStepGradientMap()
  });
  return toon;
}

export function applyToonMaterials(root) {
  if (!root) return root;
  root.traverse((child) => {
    if (!child.isMesh || !child.material) return;
    child.material = Array.isArray(child.material)
      ? child.material.map(toToonMaterial)
      : toToonMaterial(child.material);
  });
  return root;
}
