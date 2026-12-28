import {surfaceDetail} from '../engine/surfaceDetail.js';
import * as THREE from 'three';

/**
 * Flyff Universe (Flarine / Darkon / Fairytale Village) Town Architecture:
 * - Half-timbered cream-plaster fairytale cottages with curved slate-blue roofs,
 *   wooden eaves, lush roof moss/ivy, stone chimneys, glowing mullioned windows,
 *   and elevated wooden-stilt balconies for Taverns
 * - Ornate checkered stone-and-brass plaza paving
 * - Central tiered stone fountain with shimmering water
 * - Iconic Flyff twin-head curved wrought-iron streetlamps with glowing lanterns
 * - Clustered village props: iron-bolted wooden crates, open-air striped market stalls,
 *   barrels & warm glowing harvest lanterns (all with solid 3D colliders!)
 */

let _sharedMats = null;
let _plazaTex = null;

function createPlazaTileTexture() {
  if (_plazaTex) return _plazaTex;
  const s = 256;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const ctx = c.getContext('2d');

  // Warm sunlit stone slab base (inspired by Flyff grand plaza)
  ctx.fillStyle = '#988274';
  ctx.fillRect(0, 0, s, s);

  const cell = s / 4;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      const checker = (x + y) % 2 === 0;
      ctx.fillStyle = checker ? '#d5bda0' : '#c5a68e';
      ctx.fillRect(x * cell + 3, y * cell + 3, cell - 6, cell - 6);
      // Inner recessed trim
      ctx.strokeStyle = 'rgba(92, 54, 45, 0.18)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x * cell + 7, y * cell + 7, cell - 14, cell - 14);
      // Subtle highlight edge
      ctx.strokeStyle = 'rgba(235, 224, 198, 0.22)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x * cell + 4, y * cell + 4, cell - 8, cell - 8);
    }
  }
  // Ornate brass-stone cross medallions at slab intersections
  ctx.fillStyle = '#a89a78';
  for (let y = 1; y < 4; y++) {
    for (let x = 1; x < 4; x++) {
      if ((x + y) % 2 !== 0) continue;
      ctx.fillRect(x * cell - 5, y * cell - 5, 10, 10);
      ctx.fillStyle = '#d4bd86';
      ctx.fillRect(x * cell - 2, y * cell - 2, 4, 4);
      ctx.fillStyle = '#a89a78';
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(11, 11);
  _plazaTex = tex;
  return tex;
}

function getSharedMaterials() {
  if (_sharedMats) return _sharedMats;
  _sharedMats = {
    plaster: new THREE.MeshStandardMaterial({ color: 0xebe0c8, roughness: 0.86, metalness: 0.02 }),
    stone: new THREE.MeshStandardMaterial({ color: 0x7b7874, roughness: 0.9, metalness: 0.05 }),
    timber: new THREE.MeshStandardMaterial({ color: 0x5c3c22, roughness: 0.85, metalness: 0.04 }),
    timberLight: new THREE.MeshStandardMaterial({ color: 0x7a5130, roughness: 0.82, metalness: 0.04 }),
    roofRus: new THREE.MeshStandardMaterial({ color: 0x415499, roughness: 0.68, metalness: 0.12 }),
    roofIce: new THREE.MeshStandardMaterial({ color: 0x3a7ca5, roughness: 0.55, metalness: 0.18 }),
    roofGold: new THREE.MeshStandardMaterial({ color: 0xb8762c, roughness: 0.52, metalness: 0.25 }),
    moss: new THREE.MeshStandardMaterial({ color: 0x4f7d32, roughness: 0.92 }),
    windowGlow: new THREE.MeshStandardMaterial({
      color: 0xffe4a0,
      emissive: 0xf5a638,
      emissiveIntensity: 0.85,
      roughness: 0.3
    }),
    iron: new THREE.MeshStandardMaterial({ color: 0x4a4c5e, roughness: 0.5, metalness: 0.65 }),
    lanternCyan: new THREE.MeshStandardMaterial({
      color: 0xaaf0ff,
      emissive: 0x58d0f0,
      emissiveIntensity: 1.2,
      roughness: 0.2
    }),
    crateWood: new THREE.MeshStandardMaterial({ color: 0x9c7244, roughness: 0.84 }),
    pumpkin: new THREE.MeshStandardMaterial({
      color: 0xe67e22,
      emissive: 0xc44d08,
      emissiveIntensity: 0.45,
      roughness: 0.65
    }),
    awningRed: new THREE.MeshStandardMaterial({ color: 0xb83b3b, roughness: 0.8 }),
    awningBlue: new THREE.MeshStandardMaterial({ color: 0x3b63a8, roughness: 0.8 }),
    water: new THREE.MeshStandardMaterial({
      color: 0x4eb8d9,
      emissive: 0x165a75,
      emissiveIntensity: 0.35,
      roughness: 0.15,
      metalness: 0.2
    })
  };
  return _sharedMats;
}

/**
 * Builds a Flyff-style fairytale half-timbered cottage / stilt tavern / market pavilion.
 * Sized to match addProp's existing scale (~1.0..1.45) and grounded with a stone plinth!
 */
export function createFlyffHouse(modelKey, worldX = 0) {
  const m = getSharedMaterials();
  const roofMat = worldX < -350 ? m.roofIce : worldX > 350 ? m.roofGold : m.roofRus;
  const g = new THREE.Group();

  const isTavern = modelKey === 'city_tavern';
  const isMarket = modelKey === 'city_market';
  const isTall = modelKey === 'city_house_b' || isTavern;

  const W = isTavern ? 3.8 : isMarket ? 3.5 : 3.0;
  const D = isTavern ? 3.2 : 2.7;
  const H = isTall ? 3.1 : 2.3;

  // 1. Solid stone foundation plinth extending below ground so it NEVER floats on slopes
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(W + 0.36, 1.35, D + 0.36), m.stone);
  plinth.position.y = -0.35;
  plinth.castShadow = plinth.receiveShadow = true;
  g.add(plinth);

  // 2. Cream half-timbered plaster main body
  const body = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), m.plaster);
  body.position.y = 0.32 + H / 2;
  body.castShadow = body.receiveShadow = true;
  g.add(body);

  // 3. Dark oak corner & mid-beam half-timbering frame
  const postGeo = new THREE.BoxGeometry(0.18, H + 0.08, 0.18);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(postGeo, m.timber);
      post.position.set(sx * (W / 2), 0.32 + H / 2, sz * (D / 2));
      g.add(post);
    }
  }
  const midBeamF = new THREE.Mesh(new THREE.BoxGeometry(W + 0.16, 0.18, D + 0.16), m.timber);
  midBeamF.position.y = 0.32 + H * 0.54;
  g.add(midBeamF);
  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(W + 0.2, 0.2, D + 0.2), m.timber);
  topBeam.position.y = 0.32 + H;
  g.add(topBeam);

  // 4. Steep fairytale pitched slate-blue roof with flared timber eaves
  const roofH = isTall ? 2.15 : 1.75;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(W, D) * 0.84, roofH, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 0.32 + H + roofH * 0.48;
  roof.castShadow = roof.receiveShadow = true;
  g.add(roof);

  // Decorative upturned dormer gable facing front (+Z)
  const dormer = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.95, 1.15), m.plaster);
  dormer.position.set(0, 0.32 + H + 0.42, D * 0.38);
  g.add(dormer);
  const dormerRoof = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.82, 4), roofMat);
  dormerRoof.rotation.y = Math.PI / 4;
  dormerRoof.position.set(0, 0.32 + H + 1.18, D * 0.38);
  g.add(dormerRoof);
  const dormerWin = new THREE.Mesh(new THREE.CircleGeometry(0.28, 10), m.windowGlow);
  dormerWin.position.set(0, 0.32 + H + 0.45, D * 0.38 + 0.59);
  g.add(dormerWin);

  // Lush draping roof moss/ivy patches (like Flyff village roofs!)
  if (worldX > -350) {
    for (let i = 0; i < 3; i++) {
      const moss = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42 + (i % 2) * 0.15, 0), m.moss);
      moss.scale.set(1.4, 0.45, 1.1);
      moss.position.set((i - 1) * 0.85, 0.32 + H + 0.38 + (i % 2) * 0.25, D * 0.44 - (i % 2) * 0.25);
      g.add(moss);
    }
  }

  // Tall fairytale stone chimney
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.65, 0.55), m.stone);
  chimney.position.set(W * 0.32, 0.32 + H + 1.1, -D * 0.22);
  chimney.castShadow = true;
  g.add(chimney);

  // 5. Arched wooden front door + warm glowing mullioned windows
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.25, 0.12), m.timberLight);
  door.position.set(0, 0.94, D / 2 + 0.04);
  g.add(door);

  const winGeo = new THREE.BoxGeometry(0.62, 0.62, 0.1);
  for (const sx of [-1, 1]) {
    const winF = new THREE.Mesh(winGeo, m.windowGlow);
    winF.position.set(sx * (W * 0.3), 1.35, D / 2 + 0.04);
    g.add(winF);
    if (isTall) {
      const winUp = new THREE.Mesh(winGeo, m.windowGlow);
      winUp.position.set(sx * (W * 0.28), 2.55, D / 2 + 0.04);
      g.add(winUp);
    }
  }

  // 6. Signature extras: Elevated Stilt Balcony for Taverns, Striped Canopy for Markets
  if (isTavern) {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(W + 0.5, 0.22, 1.25), m.timberLight);
    deck.position.set(0, 1.95, D / 2 + 0.55);
    g.add(deck);
    for (const sx of [-1, 0, 1]) {
      const stilt = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 2.05, 7), m.timber);
      stilt.position.set(sx * (W * 0.44), 0.95, D / 2 + 1.05);
      stilt.castShadow = true;
      g.add(stilt);
    }
    const rail = new THREE.Mesh(new THREE.BoxGeometry(W + 0.45, 0.42, 0.12), m.timber);
    rail.position.set(0, 2.26, D / 2 + 1.12);
    g.add(rail);
  }

  if (isMarket) {
    const awning = new THREE.Mesh(new THREE.BoxGeometry(W + 0.3, 0.14, 1.45), worldX > 350 ? m.awningRed : m.awningBlue);
    awning.rotation.x = 0.28;
    awning.position.set(0, 2.05, D / 2 + 0.68);
    awning.castShadow = true;
    g.add(awning);
    const counter = new THREE.Mesh(new THREE.BoxGeometry(W * 0.85, 0.72, 0.62), m.crateWood);
    counter.position.set(0, 0.68, D / 2 + 0.85);
    g.add(counter);
  }

  return g;
}

/**
 * Builds Flyff-style ornate stone plaza paving, central fountain, iconic twin-head
 * fantasy streetlamps, open-air stalls & clustered crates/lanterns!
 */
export function buildFlyffTownPlaza(scene, cx, cz, radius, getTerrainHeight, colliders, animatedProps, options = {}) {
  const m = getSharedMaterials();
  const cy = getTerrainHeight(cx, cz);
  const { withFountain = true, withLanternRing = true, lanternCount = 8 } = options;

  // 1. Ornate checkered stone-and-brass plaza surface (grounded smoothly at cy + 0.12)
  const plazaMat = new THREE.MeshStandardMaterial({
    map: createPlazaTileTexture(),
    ...surfaceDetail(true),
    color: 0xe6dfd0,
    roughness: 0.78,
    metalness: 0.08
  });
  const plazaDisk = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius + 1.6, 0.42, 40), plazaMat);
  plazaDisk.position.set(cx, cy - 0.08, cz);
  plazaDisk.receiveShadow = true;
  scene.add(plazaDisk);

  // 2. Central Fairytale Tiered Stone Fountain (heart of Flarine!)
  if (withFountain) {
    const fg = new THREE.Group();
    fg.position.set(cx, cy + 0.12, cz + 6);
    const outerRim = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.6, 0.95, 16), m.stone);
    outerRim.position.y = 0.48;
    outerRim.castShadow = outerRim.receiveShadow = true;
    const pool = new THREE.Mesh(new THREE.CylinderGeometry(3.65, 3.65, 0.25, 16), m.water);
    pool.position.y = 0.88;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.05, 3.2, 10), m.stone);
    stem.position.y = 1.85;
    stem.castShadow = true;
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 0.95, 0.65, 14), m.stone);
    bowl.position.y = 2.85;
    const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 1), m.lanternCyan);
    finial.position.y = 4.25;
    const fLight = new THREE.PointLight(0x7ce8ff, 3.5, 18);
    fLight.position.y = 4.2;
    fg.add(outerRim, pool, stem, bowl, finial, fLight);
    scene.add(fg);
    if (colliders) colliders.push({ x: cx, z: cz + 6, r: 4.5 });
    if (animatedProps) {
      animatedProps.push((t) => {
        finial.rotation.y = t * 1.2;
        finial.position.y = 4.25 + Math.sin(t * 2.4) * 0.18;
      });
    }
  }

  // 3. Iconic Flyff Twin-Head Curved Wrought-Iron Streetlamps around the plaza!
  if (withLanternRing) {
    const lampR = radius * 0.62;
    for (let i = 0; i < lanternCount; i++) {
      const a = (i / lanternCount) * Math.PI * 2 + 0.38;
      const lx = cx + Math.cos(a) * lampR;
      const lz = cz + Math.sin(a) * lampR;
      const ly = getTerrainHeight(lx, lz);
      const lamp = new THREE.Group();
      lamp.position.set(lx, ly, lz);
      lamp.rotation.y = -a;

      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.46, 0.7, 8), m.stone);
      base.position.y = 0.35;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, 4.6, 8), m.iron);
      pole.position.y = 2.75;
      pole.castShadow = true;
      const crossArm = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 0.14), m.iron);
      crossArm.position.y = 4.7;
      const topCap = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.55, 6), m.iron);
      topCap.position.y = 5.25;
      lamp.add(base, pole, crossArm, topCap);

      for (const sx of [-0.95, 0.95]) {
        const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.16, 0.55, 6), m.lanternCyan);
        glass.position.set(sx, 4.28, 0);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.25, 6), m.iron);
        cap.position.set(sx, 4.65, 0);
        lamp.add(glass, cap);
      }
      scene.add(lamp);
      if (colliders) colliders.push({ x: lx, z: lz, r: 0.55 });
    }
  }

  // 4. Clustered Flyff Village Props (stacked crates + warm harvest lanterns)
  const clusterAngles = [0.7, 2.2, 3.8, 5.3];
  for (const a of clusterAngles) {
    const px = cx + Math.cos(a) * (radius * 0.48);
    const pz = cz + Math.sin(a) * (radius * 0.48);
    const py = getTerrainHeight(px, pz);
    const cg = new THREE.Group();
    cg.position.set(px, py, pz);
    cg.rotation.y = a;
    const c1 = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 1.1), m.crateWood);
    c1.position.set(0, 0.55, 0);
    c1.castShadow = c1.receiveShadow = true;
    const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.95), m.crateWood);
    c2.position.set(1.05, 0.48, 0.22);
    c2.rotation.y = 0.25;
    c2.castShadow = true;
    const c3 = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.85, 0.85), m.crateWood);
    c3.position.set(0.42, 1.48, 0.08);
    c3.rotation.y = -0.3;
    const lanternOrb = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), m.pumpkin);
    lanternOrb.scale.set(1.15, 0.85, 1.15);
    lanternOrb.position.set(-0.85, 0.32, 0.55);
    cg.add(c1, c2, c3, lanternOrb);
    scene.add(cg);
    if (colliders) colliders.push({ x: px + 0.3, z: pz + 0.1, r: 1.45 });
  }
}
