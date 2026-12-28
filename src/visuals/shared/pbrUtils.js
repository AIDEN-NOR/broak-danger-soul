import * as THREE from 'three';

/**
 * Shared PBR material cache, procedural texture atlas helpers,
 * and GPU memory disposal utilities for all Broak Danger Soul visual modules.
 */

const _matCache = new Map();
const _texCache = new Map();

export const RARITY_PALETTE = {
  common: { label: 'Белая', hex: 0xcbd4e0, css: '#cbd4e0', glow: 0x000000, emissiveIntensity: 0.0 },
  rare: { label: 'Синяя', hex: 0x4ba3cc, css: '#4ba3cc', glow: 0x1e6085, emissiveIntensity: 0.22 },
  epic: { label: 'Золотая', hex: 0xd9ad4a, css: '#d9ad4a', glow: 0x996e1c, emissiveIntensity: 0.38 },
  legendary: { label: 'Рыжая', hex: 0xd9622b, css: '#d9622b', glow: 0xb53c14, emissiveIntensity: 0.58 }
};

/**
 * Harmonizes any imported GLB or procedural PBR material to match
 * Broak Danger Soul's unified dark-fantasy painterly look (no neon blowout,
 * consistent satin-matte roughness & warm-desaturated harmony).
 */
export function harmonizeMaterialToGameStyle(mat) {
  if (!mat || !mat.isMaterial) return mat;
  if (mat.color) {
    const hsl = { h: 0, s: 0, l: 0 };
    mat.color.getHSL(hsl);
    // Calm oversaturated primaries while keeping rich dark-fantasy tones readable
    hsl.s = Math.min(hsl.s, 0.58);
    hsl.l = THREE.MathUtils.clamp(hsl.l, 0.14, 0.78);
    mat.color.setHSL(hsl.h, hsl.s, hsl.l);
  }
  if (typeof mat.roughness === 'number') {
    mat.roughness = THREE.MathUtils.clamp(mat.roughness, 0.34, 0.86);
  }
  if (typeof mat.metalness === 'number') {
    mat.metalness = Math.min(mat.metalness, 0.72);
  }
  if (typeof mat.emissiveIntensity === 'number' && mat.emissiveIntensity > 0.75) {
    mat.emissiveIntensity = 0.75;
  }
  return mat;
}

export function getProceduralTexture(kind = 'leather') {
  if (_texCache.has(kind)) return _texCache.get(kind);
  const s = 128;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const ctx = c.getContext('2d');

  if (kind === 'scales') {
    ctx.fillStyle = '#5a1414';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 16) {
      for (let x = 0; x < s; x += 16) {
        const ox = (y / 16) % 2 ? 8 : 0;
        ctx.fillStyle = '#8f221b';
        ctx.beginPath();
        ctx.arc(x + ox, y + 8, 9, 0, Math.PI);
        ctx.fill();
        ctx.strokeStyle = '#ff6a2b';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }
  } else if (kind === 'runes') {
    ctx.fillStyle = '#151c30';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = '#7ee8ff';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const cx = 22 + (i % 3) * 42;
      const cy = 32 + Math.floor(i / 3) * 64;
      // Scribe open-diamond sigil
      ctx.beginPath();
      ctx.moveTo(cx, cy - 14);
      ctx.lineTo(cx + 12, cy);
      ctx.lineTo(cx, cy + 14);
      ctx.lineTo(cx - 10, cy + 2);
      ctx.stroke();
    }
  } else if (kind === 'obsidian') {
    ctx.fillStyle = '#140c14';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = '#ff4b14';
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 12; i++) {
      ctx.beginPath();
      const x0 = (i * 29) % s;
      ctx.moveTo(x0, 0);
      ctx.lineTo((x0 + 18) % s, s * 0.5);
      ctx.lineTo((x0 - 12 + s) % s, s);
      ctx.stroke();
    }
  } else if (kind === 'ice') {
    ctx.fillStyle = '#5bb8e0';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = '#d8f6ff';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 16; i++) {
      ctx.beginPath();
      ctx.moveTo((i * 19) % s, (i * 31) % s);
      ctx.lineTo(((i * 19) + 26) % s, ((i * 31) + 18) % s);
      ctx.stroke();
    }
  } else {
    // Stylized fine leather / cloth weave
    ctx.fillStyle = '#3b2b20';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = 'rgba(255,235,205,0.08)';
    for (let y = 0; y < s; y += 8) {
      for (let x = 0; x < s; x += 8) {
        if ((x + y) % 16 === 0) ctx.fillRect(x, y, 4, 4);
      }
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  _texCache.set(kind, tex);
  return tex;
}

export function getCachedMaterial(key, factory) {
  if (_matCache.has(key)) return _matCache.get(key);
  const mat = factory();
  _matCache.set(key, mat);
  return mat;
}

/**
 * Recursively disposes geometries and non-cached materials to prevent GPU memory leaks
 * during repeated fitting-room previews or scene transitions.
 */
export function disposeObject3D(obj) {
  if (!obj) return;
  obj.traverse((child) => {
    if (child.geometry && !child.userData?.sharedGeometry) {
      child.geometry.dispose();
    }
    if (child.material) {
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      for (const m of mats) {
        if (m && !m.userData?.cached) m.dispose();
      }
    }
  });
}

export function countTriangles(root) {
  let tris = 0;
  root?.traverse((obj) => {
    if (obj.isMesh && obj.geometry) {
      const g = obj.geometry;
      const count = g.index ? g.index.count / 3 : (g.attributes.position?.count || 0) / 3;
      tris += obj.isInstancedMesh ? count * obj.count : count;
    }
  });
  return Math.round(tris);
}
