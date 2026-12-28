import * as THREE from 'three';
import { disposeObject3D } from '../shared/pbrUtils.js';

/**
 * Visual Weapon Enhancement System (+0 to +15)
 * Required public API:
 *   setWeaponEnhancement(weaponModel, level)
 *   removeWeaponEnhancement(weaponModel)
 *   updateWeaponEffects(deltaTime)
 *
 * Visual tiers:
 *   +0      : Plain weapon
 *   +1..+3  : Soft silver sheen
 *   +4..+6  : Sky-blue arcane energy
 *   +7..+9  : Violet particles
 *   +10     : Golden energy lines
 *   +11..+12: Blazing flame energy
 *   +13..+14: Arcane rings & lightning bolts
 *   +15     : Unique dynamic transcendent aura (shader + particles + rings + bolts + trail)
 *
 * Pure visual module — enhancement economy & stat formulas remain in Codex's domain.
 */

const _activeEffects = new Map();
let _time = 0;

function getTierConfig(level) {
  const lvl = Math.max(0, Math.min(15, Math.floor(level || 0)));
  if (lvl <= 0) return null;
  if (lvl <= 3) return { tier: 1, color: 0xdbe7f5, accent: 0xffffff, intensity: 0.45 + lvl * 0.12, particles: 0, rings: 0, bolts: 0, shader: false };
  if (lvl <= 6) return { tier: 2, color: 0x38bdf8, accent: 0x9ceeff, intensity: 0.9 + (lvl - 3) * 0.15, particles: 14, rings: 0, bolts: 0, shader: true };
  if (lvl <= 9) return { tier: 3, color: 0xa855f7, accent: 0xe0b3ff, intensity: 1.25 + (lvl - 6) * 0.15, particles: 26, rings: 1, bolts: 0, shader: true };
  if (lvl === 10) return { tier: 4, color: 0xffcf40, accent: 0xfff2a6, intensity: 1.75, particles: 34, rings: 2, bolts: 0, shader: true };
  if (lvl <= 12) return { tier: 5, color: 0xff5a1f, accent: 0xffc14d, intensity: 2.1, particles: 44, rings: 2, bolts: 1, shader: true };
  if (lvl <= 14) return { tier: 6, color: 0x5eead4, accent: 0xf472b6, intensity: 2.45, particles: 56, rings: 3, bolts: 3, shader: true };
  return { tier: 7, color: 0xffd740, accent: 0x45e8ff, intensity: 3.1, particles: 72, rings: 4, bolts: 4, shader: true, transcendent: true };
}

function createEnergyShaderMat(colorHex, accentHex, speed = 2.4, transcendent = false) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color(colorHex) },
      uColorB: { value: new THREE.Color(accentHex) },
      uSpeed: { value: speed },
      uTrans: { value: transcendent ? 1.0 : 0.0 }
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform float uTime, uSpeed, uTrans;
      uniform vec3 uColorA, uColorB;
      varying vec2 vUv;
      void main() {
        float flow = sin(vUv.y * 16.0 - uTime * uSpeed + sin(vUv.x * 12.0 + uTime) * 1.4) * 0.5 + 0.5;
        float band = smoothstep(0.32, 0.92, flow);
        float edge = sin(vUv.y * 3.14159);
        vec3 col = mix(uColorA, uColorB, band);
        if (uTrans > 0.5) {
          float prism = sin(vUv.y * 10.0 - uTime * 4.0) * 0.5 + 0.5;
          col = mix(col, vec3(1.0, 0.42, 0.88), prism * 0.35);
        }
        float alpha = band * edge * (0.42 + uTrans * 0.25);
        gl_FragColor = vec4(col, alpha);
      }
    `
  });
}

function buildLightningBolt(height, colorHex) {
  const pts = [];
  const segs = 7;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const jx = (i === 0 || i === segs) ? 0 : (Math.random() - 0.5) * 0.18;
    const jz = (i === 0 || i === segs) ? 0 : (Math.random() - 0.5) * 0.18;
    pts.push(new THREE.Vector3(jx, (t - 0.5) * height, jz));
  }
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = new THREE.LineBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending
  });
  return new THREE.Line(geo, mat);
}

export function removeWeaponEnhancement(weaponModel) {
  if (!weaponModel) return;
  const entry = _activeEffects.get(weaponModel);
  if (entry) {
    if (entry.group?.parent) entry.group.parent.remove(entry.group);
    disposeObject3D(entry.group);
    // Restore original emissive on weapon meshes
    for (const { mat, emissive, intensity } of entry.savedEmissives) {
      if (mat && mat.emissive) {
        mat.emissive.copy(emissive);
        mat.emissiveIntensity = intensity;
      }
    }
    _activeEffects.delete(weaponModel);
  } else {
    const stray = weaponModel.getObjectByName('WeaponEnhancementFX');
    if (stray) {
      weaponModel.remove(stray);
      disposeObject3D(stray);
    }
  }
}

export function setWeaponEnhancement(weaponModel, level) {
  if (!weaponModel) return;
  removeWeaponEnhancement(weaponModel);
  const cfg = getTierConfig(level);
  if (!cfg) return;

  weaponModel.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(weaponModel);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  weaponModel.worldToLocal(center);
  const spanY = Math.max(0.65, size.y || 1.2);
  const radius = Math.max(0.12, Math.min(0.32, Math.max(size.x, size.z) * 0.55));

  // Boost emissive sheen on weapon meshes cleanly (saving originals for restoration)
  const savedEmissives = [];
  weaponModel.traverse((child) => {
    if (child.isMesh && child.material && child.material.emissive) {
      savedEmissives.push({
        mat: child.material,
        emissive: child.material.emissive.clone(),
        intensity: child.material.emissiveIntensity ?? 0
      });
      child.material.emissive.lerp(new THREE.Color(cfg.color), 0.45);
      child.material.emissiveIntensity = Math.max(child.material.emissiveIntensity || 0, cfg.intensity * 0.42);
    }
  });

  const fxGroup = new THREE.Group();
  fxGroup.name = 'WeaponEnhancementFX';
  fxGroup.position.copy(center);

  // 1. Procedural Energy Flow Sheath (ShaderMaterial) for +4..+15
  let shaderMat = null;
  if (cfg.shader) {
    shaderMat = createEnergyShaderMat(cfg.color, cfg.accent, 2.2 + cfg.tier * 0.55, cfg.transcendent);
    const sheath = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.85, radius * 0.55, spanY * 0.92, 14, 1, true),
      shaderMat
    );
    fxGroup.add(sheath);
  }

  // 2. Orbiting Particle System (+4..+15)
  let particles = null;
  let particleSeeds = null;
  if (cfg.particles > 0) {
    const posArr = new Float32Array(cfg.particles * 3);
    particleSeeds = new Float32Array(cfg.particles * 3);
    for (let i = 0; i < cfg.particles; i++) {
      particleSeeds[i * 3] = Math.random() * Math.PI * 2;
      particleSeeds[i * 3 + 1] = Math.random();
      particleSeeds[i * 3 + 2] = 0.6 + Math.random() * 0.8;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    const pMat = new THREE.PointsMaterial({
      color: cfg.accent,
      size: cfg.transcendent ? 0.085 : 0.06,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    particles = new THREE.Points(pGeo, pMat);
    fxGroup.add(particles);
  }

  // 3. Rotating Arcane Rings (+7..+15)
  const rings = [];
  for (let i = 0; i < cfg.rings; i++) {
    const rMesh = new THREE.Mesh(
      new THREE.TorusGeometry(radius * (1.25 + i * 0.32), 0.016, 8, 28),
      new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? cfg.color : cfg.accent,
        transparent: true,
        opacity: 0.82,
        blending: THREE.AdditiveBlending
      })
    );
    rMesh.position.y = (i - (cfg.rings - 1) / 2) * (spanY * 0.24);
    rMesh.rotation.x = Math.PI / 2 + (i % 2 ? 0.38 : -0.38);
    fxGroup.add(rMesh);
    rings.push(rMesh);
  }

  // 4. Crackling Lightning Bolts (+11..+15)
  const bolts = [];
  for (let i = 0; i < cfg.bolts; i++) {
    const bolt = buildLightningBolt(spanY * 0.88, i % 2 ? cfg.accent : cfg.color);
    bolt.rotation.y = (i / Math.max(1, cfg.bolts)) * Math.PI * 2;
    fxGroup.add(bolt);
    bolts.push(bolt);
  }

  // 5. Dynamic Weapon Trail Ribbon for +10..+15
  let trail = null;
  if (cfg.tier >= 4) {
    const trailGeo = new THREE.RingGeometry(radius * 1.1, radius * 1.75, 24, 1, 0, Math.PI * 1.35);
    const trailMat = new THREE.MeshBasicMaterial({
      color: cfg.color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    trail = new THREE.Mesh(trailGeo, trailMat);
    trail.position.y = spanY * 0.28;
    fxGroup.add(trail);
  }

  // 6. Local PointLight glow for +10..+15
  if (cfg.tier >= 4) {
    const glow = new THREE.PointLight(cfg.color, cfg.transcendent ? 3.2 : 1.8, 6.5);
    glow.position.y = spanY * 0.25;
    fxGroup.add(glow);
  }

  weaponModel.add(fxGroup);
  _activeEffects.set(weaponModel, {
    level,
    cfg,
    group: fxGroup,
    shaderMat,
    particles,
    particleSeeds,
    rings,
    bolts,
    trail,
    spanY,
    radius,
    savedEmissives
  });
}

export function updateWeaponEffects(deltaTime) {
  const dt = Math.min(0.05, Math.max(0, deltaTime || 0.016));
  _time += dt;

  for (const [weaponModel, fx] of _activeEffects.entries()) {
    if (!weaponModel.parent && !fx.group.parent) continue;

    if (fx.shaderMat) {
      fx.shaderMat.uniforms.uTime.value = _time;
    }

    if (fx.particles && fx.particleSeeds) {
      const pos = fx.particles.geometry.attributes.position;
      const n = pos.count;
      for (let i = 0; i < n; i++) {
        const angle = fx.particleSeeds[i * 3] + _time * (1.8 + fx.cfg.tier * 0.35) * fx.particleSeeds[i * 3 + 2];
        const phase = (fx.particleSeeds[i * 3 + 1] + _time * (0.45 + fx.cfg.tier * 0.08)) % 1.0;
        const r = fx.radius * (1.05 + Math.sin(phase * Math.PI) * 0.85);
        pos.setXYZ(i, Math.cos(angle) * r, (phase - 0.5) * fx.spanY * 1.05, Math.sin(angle) * r);
      }
      pos.needsUpdate = true;
    }

    fx.rings.forEach((ring, i) => {
      ring.rotation.z = _time * (i % 2 ? -2.2 : 2.6) + i;
      ring.rotation.y = Math.sin(_time * 1.4 + i) * 0.45;
    });

    fx.bolts.forEach((bolt, i) => {
      bolt.visible = Math.sin(_time * 24 + i * 3.7) > -0.25;
      bolt.rotation.y += dt * (4.2 + i);
    });

    if (fx.trail) {
      fx.trail.rotation.z = _time * (fx.cfg.transcendent ? 4.5 : 2.8);
      fx.trail.rotation.x = Math.sin(_time * 1.9) * 0.55;
    }
  }
}
