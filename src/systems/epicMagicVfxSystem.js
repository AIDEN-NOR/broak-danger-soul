import * as THREE from 'three';

/**
 * EpicMagicVfxSystem (v0.31) — Cinematic 3D Spell & Combat VFX:
 * 1. Glowing Magic Rune Circle on ground under hero on spell casts
 * 2. Perun's Sky Lightning (jagged 3D bolt from sky + screen flash + shockwave)
 * 3. Svarog's Fire Meteor (blazing falling meteor + ground shockwave impact)
 * 4. Ice/Water Spikes erupting from the ground around enemies
 * 5. Glowing Weapon Slash Arc on melee attacks
 * 6. Blazing Fire Footsteps trail when wearing Dragon Armor / Dragon Form
 */
export class EpicMagicVfxSystem {
  constructor(game) {
    this.game = game;
    this.effects = [];
    this.trailTimer = 0;
    this.runeTexCache = {};
    this.mountFlashDom();
  }

  mountFlashDom() {
    if (document.getElementById('epic-vfx-flash')) return;
    const el = document.createElement('div');
    el.id = 'epic-vfx-flash';
    el.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:36;opacity:0;transition:opacity 0.14s;background:radial-gradient(circle,rgba(186,230,253,0.42),rgba(56,189,248,0.12));';
    document.body.appendChild(el);
  }

  triggerScreenFlash(colorRgba = 'rgba(186,230,253,0.40)') {
    const el = document.getElementById('epic-vfx-flash');
    if (!el) return;
    el.style.background = `radial-gradient(circle, ${colorRgba}, transparent 75%)`;
    el.style.opacity = '1';
    clearTimeout(this._flashTimer);
    this._flashTimer = setTimeout(() => { el.style.opacity = '0'; }, 110);
  }

  getRuneTexture(colorHex) {
    if (this.runeTexCache[colorHex]) return this.runeTexCache[colorHex];
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    const css = '#' + colorHex.toString(16).padStart(6, '0');
    ctx.strokeStyle = css;
    ctx.shadowColor = css;
    ctx.shadowBlur = 12;
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(128, 128, 114, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(128, 128, 86, 0, Math.PI * 2); ctx.stroke();
    // Inscribed hexagram star
    for (let s = 0; s < 2; s++) {
      ctx.beginPath();
      for (let i = 0; i <= 3; i++) {
        const a = (i * 2 * Math.PI) / 3 + s * Math.PI / 3;
        const x = 128 + Math.cos(a) * 86;
        const y = 128 + Math.sin(a) * 86;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // Arcane glyphs around rim
    ctx.fillStyle = css;
    ctx.font = 'bold 20px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const glyphs = ['ᛟ', '⚡', '✦', 'ᚦ', 'ᛉ', '☀', 'ᚹ', 'ᛊ'];
    for (let i = 0; i < glyphs.length; i++) {
      const a = (i / glyphs.length) * Math.PI * 2;
      ctx.fillText(glyphs[i], 128 + Math.cos(a) * 100, 128 + Math.sin(a) * 100);
    }
    const tex = new THREE.CanvasTexture(c);
    this.runeTexCache[colorHex] = tex;
    return tex;
  }

  /**
   * 1. Glowing Magic Rune Circle on the ground under hero
   */
  spawnRuneCircle(pos, colorHex = 0xffb733, radius = 3.2) {
    const scene = this.game.scene;
    if (!scene || !pos) return;
    const mat = new THREE.MeshBasicMaterial({
      map: this.getRuneTexture(colorHex),
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(pos.x, (pos.y || 0) + 0.14, pos.z);
    mesh.scale.setScalar(0.25);
    scene.add(mesh);

    this.effects.push({
      mesh,
      duration: 1.15,
      age: 0,
      update: (e, dt) => {
        const t = e.age / e.duration;
        mesh.rotation.z += dt * 2.2;
        const s = t < 0.25 ? (0.25 + (t / 0.25) * 0.75) : 1.0 + (t - 0.25) * 0.15;
        mesh.scale.setScalar(s);
        mat.opacity = t > 0.65 ? Math.max(0, 1 - (t - 0.65) / 0.35) : 0.92;
      }
    });
  }

  /**
   * 2. Perun's Sky Lightning Strike (jagged 3D bolt from sky + screen flash + shockwave)
   */
  spawnSkyLightningStrike(targetPos) {
    const scene = this.game.scene;
    if (!scene || !targetPos) return;
    const g = new THREE.Group();
    const pts = [];
    let cx = targetPos.x, cz = targetPos.z;
    const baseY = targetPos.y || 0;
    for (let i = 0; i <= 9; i++) {
      const y = baseY + (9 - i) * 4.2;
      const jitter = i === 0 || i === 9 ? 0 : 1.65;
      pts.push(new THREE.Vector3(cx + (Math.random() - 0.5) * jitter, y, cz + (Math.random() - 0.5) * jitter));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const boltMat = new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 1.0 });
    const bolt = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.22, 6, false), boltMat);
    const shockMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.9, depthWrite: false });
    const shock = new THREE.Mesh(new THREE.RingGeometry(0.6, 1.4, 24), shockMat);
    shock.rotation.x = -Math.PI / 2;
    shock.position.set(targetPos.x, baseY + 0.16, targetPos.z);
    const light = new THREE.PointLight(0x7dd3fc, 12, 24);
    light.position.set(targetPos.x, baseY + 3.0, targetPos.z);
    g.add(bolt, shock, light);
    scene.add(g);
    this.triggerScreenFlash('rgba(186,230,253,0.42)');

    this.effects.push({
      mesh: g,
      duration: 0.48,
      age: 0,
      update: (e) => {
        const t = e.age / e.duration;
        boltMat.opacity = Math.max(0, 1 - t * 1.4);
        shock.scale.setScalar(1 + t * 5.2);
        shockMat.opacity = Math.max(0, 0.9 - t);
        light.intensity = Math.max(0, 12 * (1 - t));
      }
    });
  }

  /**
   * 3. Svarog's Fire Meteor dropping from sky + fiery shockwave
   */
  spawnFireMeteor(targetPos) {
    const scene = this.game.scene;
    if (!scene || !targetPos) return;
    const g = new THREE.Group();
    const start = new THREE.Vector3(targetPos.x - 8, (targetPos.y || 0) + 24, targetPos.z - 6);
    const end = new THREE.Vector3(targetPos.x, (targetPos.y || 0) + 0.4, targetPos.z);

    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(1.15, 1),
      new THREE.MeshBasicMaterial({ color: 0xff5500 })
    );
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.85, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xffdd55 })
    );
    const meteor = new THREE.Group();
    meteor.add(rock, core);
    meteor.position.copy(start);

    const waveMat = new THREE.MeshBasicMaterial({ color: 0xff5a1f, side: THREE.DoubleSide, transparent: true, opacity: 0.0, depthWrite: false });
    const wave = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.8, 28), waveMat);
    wave.rotation.x = -Math.PI / 2;
    wave.position.set(end.x, end.y, end.z);
    g.add(meteor, wave);
    scene.add(g);

    let impacted = false;
    this.effects.push({
      mesh: g,
      duration: 0.95,
      age: 0,
      update: (e) => {
        const t = e.age / e.duration;
        if (t < 0.44) {
          const p = t / 0.44;
          meteor.position.lerpVectors(start, end, p * p);
          meteor.rotation.x += 0.22;
          meteor.rotation.y += 0.18;
        } else {
          if (!impacted) {
            impacted = true;
            meteor.visible = false;
            this.triggerScreenFlash('rgba(255,105,30,0.34)');
            this.game.spawnBurst?.(end.clone().add(new THREE.Vector3(0, 1, 0)), 0xff621a, 28);
          }
          const k = (t - 0.44) / 0.56;
          wave.scale.setScalar(1 + k * 5.8);
          waveMat.opacity = Math.max(0, 0.92 * (1 - k));
        }
      }
    });
  }

  /**
   * 4. Ice / Water Crystal Spikes erupting from ground around enemy
   */
  spawnIceSpikes(targetPos) {
    const scene = this.game.scene;
    if (!scene || !targetPos) return;
    const g = new THREE.Group();
    g.position.set(targetPos.x, targetPos.y || 0, targetPos.z);
    const iceMat = new THREE.MeshStandardMaterial({
      color: 0x6fb8e0,
      emissive: 0x086a97,
      emissiveIntensity: 0.9,
      transparent: true,
      opacity: 0.9,
      roughness: 0.18
    });
    const spikes = [];
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const r = i === 0 ? 0.2 : 1.7 + (i % 2) * 0.7;
      const h = i === 0 ? 3.4 : 2.3 + (i % 3) * 0.45;
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.42, h, 5), iceMat);
      sp.position.set(Math.cos(a) * r, -h * 0.5, Math.sin(a) * r);
      sp.rotation.set((Math.random() - 0.5) * 0.3, a, (Math.random() - 0.5) * 0.3);
      g.add(sp);
      spikes.push({ mesh: sp, h });
    }
    scene.add(g);

    this.effects.push({
      mesh: g,
      duration: 1.05,
      age: 0,
      update: (e) => {
        const t = e.age / e.duration;
        const rise = t < 0.22 ? (t / 0.22) : (t > 0.72 ? Math.max(0, 1 - (t - 0.72) / 0.28) : 1.0);
        for (const s of spikes) {
          s.mesh.position.y = -s.h * 0.5 + rise * (s.h * 0.92);
        }
        iceMat.opacity = t > 0.72 ? Math.max(0, 0.9 * (1 - (t - 0.72) / 0.28)) : 0.9;
      }
    });
  }

  /**
   * 5. Glowing Weapon Slash Arc on melee attacks
   */
  spawnSlashArc(heroPos, heroYaw, colorHex = 0xffe484, strike=1) {
    const scene = this.game.scene;
    if (!scene || !heroPos) return;
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const arc = new THREE.Mesh(new THREE.RingGeometry(1.15, 2.35, 20, 1, -Math.PI * 0.45, Math.PI * 0.9), mat);
    const direction=strike===2 ? -1 : 1;
    arc.rotation.set(-Math.PI/2+[0,.24,-.34,0,.91,-.14][strike],heroYaw,-Math.PI/2-direction*.66,'YXZ');
    arc.position.set(heroPos.x, (heroPos.y || 0) + 1.25, heroPos.z);
    scene.add(arc);

    this.effects.push({
      mesh: arc,
      duration: 0.24,
      age: 0,
      update: (e, dt) => {
        const t = e.age / e.duration;
        arc.rotation.z += dt * direction * (strike===3 ? 16 : 6);
        arc.scale.setScalar(0.85 + t * 0.55);
        mat.opacity = Math.max(0, 0.92 * (1 - t));
      }
    });
  }

  /**
   * 6. Blazing Fire Footsteps Trail in Dragon Armor / Dragon Form
   */
  spawnDragonFootstep(pos) {
    const scene = this.game.scene;
    if (!scene || !pos) return;
    const mat = new THREE.MeshBasicMaterial({
      color: 0xff6a00,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const ring = new THREE.Mesh(new THREE.CircleGeometry(0.68, 14), mat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(pos.x, (pos.y || 0) + 0.1, pos.z);
    scene.add(ring);

    this.effects.push({
      mesh: ring,
      duration: 0.85,
      age: 0,
      update: (e) => {
        const t = e.age / e.duration;
        ring.scale.setScalar(1 + t * 0.9);
        mat.opacity = Math.max(0, 0.85 * (1 - t));
      }
    });
  }

  update(dt) {
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const e = this.effects[i];
      e.age += dt;
      e.update(e, dt);
      if (e.age >= e.duration) {
        this.game.scene.remove(e.mesh);
        this.effects.splice(i, 1);
      }
    }

    // Dragon Armor / Dragon Form blazing footsteps trail when moving!
    const pl = this.game.player;
    if (this.game.started && pl && !pl.dead) {
      const hasDragon = Boolean(
        pl.equipped?.relic?.includes('dragon') ||
        pl.equipped?.stigma?.includes('dragon') ||
        pl.equipped?.weapon?.includes('dragon') ||
        (pl.dragonFormTimer || 0) > 0 ||
        (pl.darkEntityTimer || 0) > 0
      );
      const keys = this.game.keys || {};
      const moving = keys.KeyW || keys.KeyS || keys.KeyA || keys.KeyD || this.game.autoRun;
      if (hasDragon && moving && !this.game.wingFlightSys?.flying) {
        this.trailTimer += dt;
        if (this.trailTimer >= 0.14) {
          this.trailTimer = 0;
          this.spawnDragonFootstep(pl.pos);
        }
      }
    }
  }
}
