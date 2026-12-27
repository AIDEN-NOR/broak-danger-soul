import * as THREE from 'three';
import { sound } from '../engine/audio.js';
import { SkyWildlife } from '../world/skyWildlife.js';

/**
 * AtmosphereSystem (v0.30) — Cinematic Continent Atmospheres:
 * 1. Aurora Borealis (Северное сияние) in the sky over Ice Severograd (x < -180)
 * 2. Thunderstorm Sky Lightning Bolts + Cloud Flash + Rolling Thunder
 * 3. Golden Volumetric-style God Rays (Столбы Небесного Света) over the Sky Islands of God
 * 4. Glowing Forest Fireflies in Rus' & Rising Lava Embers/Ash over Hell (z < -560)
 */
export class AtmosphereSystem {
  constructor(game) {
    this.game = game;
    this.auroraMeshes = [];
    this.godRays = [];
    this.fireflies = null;
    this.hellEmbers = null;
    this.lightningMesh = null;
    this.lightningTimer = 18;
    this.lightningFlash = 0;
    this.buildAll();
    this.skyWildlife = new SkyWildlife(game);
  }

  buildAll() {
    const scene = this.game.scene;
    if (!scene) return;

    // 1. Aurora Borealis ribbons over Ice Kingdom Severograd (around x=-420, z=-60)
    const auroraColors = [0x34d399, 0x38bdf8, 0xa855f7];
    for (let i = 0; i < 3; i++) {
      const geo = new THREE.PlaneGeometry(340, 52, 24, 1);
      const mat = new THREE.MeshBasicMaterial({
        color: auroraColors[i],
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(-420 + (i - 1) * 45, 118 + i * 16, -80 + i * 38);
      mesh.rotation.y = 0.35 + i * 0.18;
      scene.add(mesh);
      this.auroraMeshes.push({ mesh, basePos: geo.attributes.position.array.slice(), phase: i * 1.9 });
    }

    // 2. Golden God Rays over Sky Islands (and near God Throne if present)
    const gt = this.game.world?.godThronePos || new THREE.Vector3(0, 68, -220);
    const rayMat = new THREE.MeshBasicMaterial({
      color: 0xffe999,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const dist = i === 0 ? 0 : 18 + (i % 2) * 14;
      const cone = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 7.5, 95, 10, 1, true), rayMat.clone());
      cone.position.set(gt.x + Math.cos(a) * dist, gt.y + 32, gt.z + Math.sin(a) * dist);
      cone.rotation.z = (Math.random() - 0.5) * 0.14;
      scene.add(cone);
      this.godRays.push({ mesh: cone, phase: i * 1.2 });
    }

    // 3. Glowing Forest Fireflies across Rus' glades
    const ffCount = 240;
    const ffPos = new Float32Array(ffCount * 3);
    for (let i = 0; i < ffCount; i++) {
      ffPos[i * 3] = (Math.random() - 0.5) * 260;
      ffPos[i * 3 + 1] = 1.2 + Math.random() * 7.5;
      ffPos[i * 3 + 2] = -60 + Math.random() * 340;
    }
    const ffGeo = new THREE.BufferGeometry();
    ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
    this.fireflies = new THREE.Points(
      ffGeo,
      new THREE.PointsMaterial({
        color: 0xd9f99d,
        size: 0.42,
        transparent: true,
        opacity: 0.82,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    scene.add(this.fireflies);

    // 4. Rising Lava Embers & Ash over Hell (z < -560)
    const heCount = 300;
    const hePos = new Float32Array(heCount * 3);
    for (let i = 0; i < heCount; i++) {
      hePos[i * 3] = (Math.random() - 0.5) * 320;
      hePos[i * 3 + 1] = Math.random() * 38;
      hePos[i * 3 + 2] = -560 - Math.random() * 320;
    }
    const heGeo = new THREE.BufferGeometry();
    heGeo.setAttribute('position', new THREE.BufferAttribute(hePos, 3));
    this.hellEmbers = new THREE.Points(
      heGeo,
      new THREE.PointsMaterial({
        color: 0xff5a1f,
        size: 0.52,
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    scene.add(this.hellEmbers);
  }

  spawnSkyLightning() {
    const scene = this.game.scene;
    const p = this.game.player?.pos;
    if (!scene || !p) return;
    if (this.lightningMesh) scene.remove(this.lightningMesh);

    const angle = Math.random() * Math.PI * 2;
    const dist = 55 + Math.random() * 85;
    const bx = p.x + Math.cos(angle) * dist;
    const bz = p.z + Math.sin(angle) * dist;

    const pts = [];
    let cx = bx, cz = bz;
    for (let i = 0; i <= 10; i++) {
      const y = 135 - i * 13.5;
      cx += (Math.random() - 0.5) * 7.5;
      cz += (Math.random() - 0.5) * 7.5;
      pts.push(new THREE.Vector3(cx, y, cz));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 1.0 });
    this.lightningMesh = new THREE.Line(geo, mat);
    scene.add(this.lightningMesh);
    this.lightningFlash = 0.42;
    sound.playThunder?.();
  }

  update(dt, time) {
    this.skyWildlife.update(dt);
    // 1. Undulate Aurora Borealis ribbons
    for (const a of this.auroraMeshes) {
      const pos = a.mesh.geometry.attributes.position;
      const arr = pos.array;
      for (let i = 0; i < arr.length; i += 3) {
        const x = a.basePos[i];
        arr[i + 2] = a.basePos[i + 2] + Math.sin(x * 0.035 + time * 1.2 + a.phase) * 14;
      }
      pos.needsUpdate = true;
      a.mesh.material.opacity = 0.16 + Math.sin(time * 0.8 + a.phase) * 0.08;
    }

    // 2. Pulse Golden God Rays
    for (const r of this.godRays) {
      r.mesh.material.opacity = 0.11 + Math.sin(time * 1.4 + r.phase) * 0.06;
    }

    // 3. Drift Fireflies gently
    if (this.fireflies) {
      const arr = this.fireflies.geometry.attributes.position.array;
      for (let i = 1; i < arr.length; i += 3) {
        arr[i] += Math.sin(time * 1.8 + i) * dt * 0.45;
      }
      this.fireflies.geometry.attributes.position.needsUpdate = true;
      this.fireflies.material.opacity = 0.55 + Math.sin(time * 2.5) * 0.25;
    }

    // 4. Rise Hell Embers
    if (this.hellEmbers) {
      const arr = this.hellEmbers.geometry.attributes.position.array;
      for (let i = 1; i < arr.length; i += 3) {
        arr[i] += dt * 3.4;
        if (arr[i] > 38) arr[i] = 0.4;
      }
      this.hellEmbers.geometry.attributes.position.needsUpdate = true;
    }

    // 5. Periodic Thunderstorm Sky Lightning (especially when outside dungeons)
    if (!this.game.activeDungeon && this.game.started) {
      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0) {
        this.lightningTimer = 20 + Math.random() * 24;
        this.spawnSkyLightning();
      }
    }
    if (this.lightningFlash > 0) {
      this.lightningFlash -= dt;
      if (this.lightningMesh) {
        this.lightningMesh.material.opacity = Math.max(0, this.lightningFlash / 0.42);
        if (this.lightningFlash <= 0) {
          this.game.scene.remove(this.lightningMesh);
          this.lightningMesh = null;
        }
      }
    }
  }
}
