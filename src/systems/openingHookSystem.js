import * as THREE from 'three';
import { ITEMS } from '../data/gameData.js';
import { sound } from '../engine/audio.js';

/**
 * OpeningHookSystem (v4.3 — First 90 Seconds Retention Hook!)
 * Triggers ~5s after a new player enters the live 3D world near the Hermit's Izba:
 * 1. Spawns 3 punchy Rift Scout Imps (55 HP each) with fiery bursts & combat callout
 * 2. Shows compact progress pill ("⚔️ Налёт у Избы: X/3")
 * 3. On defeating all 3 -> spawns a glowing 3D Blue-Rarity Reward Chest right ahead
 * 4. Opening the chest ([E] or walking right up to it) grants a Blue item, +120 gold,
 *    +2 potions & +90 XP for an instant, exhilarating first-minute payoff!
 */
export class OpeningHookSystem {
  constructor(game) {
    this.game = game;
    this.waitTimer = 0;
    this.triggered = false;
    this.raiderIds = new Set();
    this.killed = 0;
    this.total = 3;
    this.chest = null;
    this.pill = null;
    this.mountPill();
  }

  mountPill() {
    if (document.getElementById('opening-hook-pill')) {
      this.pill = document.getElementById('opening-hook-pill');
      return;
    }
    const el = document.createElement('div');
    el.id = 'opening-hook-pill';
    el.style.cssText = [
      'position:fixed', 'bottom:144px', 'left:50%', 'transform:translateX(-50%)',
      'z-index:48', 'display:none', 'padding:7px 16px', 'border-radius:999px',
      'background:linear-gradient(135deg,rgba(46,18,22,0.92),rgba(18,22,42,0.94))',
      'border:1.5px solid rgba(255,156,74,0.78)', 'color:#fff3d4',
      'font:700 12.5px/1.2 system-ui,sans-serif', 'letter-spacing:0.03em',
      'box-shadow:0 8px 24px rgba(0,0,0,0.48)', 'pointer-events:none'
    ].join(';');
    document.body.appendChild(el);
    this.pill = el;
  }

  setPill(text, blue = false) {
    if (!this.pill) return;
    if (!text) {
      this.pill.style.display = 'none';
      return;
    }
    this.pill.style.display = 'block';
    this.pill.style.borderColor = blue ? 'rgba(94,218,255,0.85)' : 'rgba(255,156,74,0.82)';
    this.pill.textContent = text;
  }

  shouldTrigger() {
    const g = this.game;
    if (this.triggered || !g.started || g.modalOpen || g.activeDungeon || g.airshipFlight) return false;
    if (g.progress?.openingAmbushDone) return false;
    if ((g.player?.level || 1) > 2) return false;
    if (g.player?.hp <= 0) return false;
    // Trigger near starting village / Hermit's Izba
    const p = g.player?.pos;
    return Boolean(p && Math.hypot(p.x, p.z - 36) < 65);
  }

  startAmbush() {
    const g = this.game;
    const p = g.player.pos;
    this.triggered = true;
    this.killed = 0;
    this.raiderIds.clear();

    const baseAngle = g.player.yaw || Math.PI;
    const offsets = [-0.55, 0, 0.55];
    for (let i = 0; i < offsets.length; i++) {
      const a = baseAngle + offsets[i];
      const sx = p.x + Math.sin(a) * 8.2;
      const sz = p.z + Math.cos(a) * 8.2;
      const sy = typeof g.getGroundY === 'function' ? g.getGroundY(sx, sz) : p.y;
      const model = g.createSkyRaiderModel?.();
      if (!model) continue;
      model.root.position.set(sx, sy, sz);
      g.scene.add(model.root);
      g.spawnBurst?.(new THREE.Vector3(sx, sy + 1.2, sz), 0xff5a1f, 18);

      const id = `opening_scout_${i}_${Date.now()}`;
      this.raiderIds.add(id);
      g.enemies.push({
        id,
        name: i === 1 ? '🔥 Вожак-Разведчик Разлома' : '🔥 Разведчик Разлома',
        level: 1,
        maxHp: i === 1 ? 68 : 52,
        hp: i === 1 ? 68 : 52,
        damage: 6,
        speed: 4.3,
        aggroRange: 34,
        attackRange: 2.6,
        attackCooldown: 1.75,
        xp: 28,
        goldMin: 18,
        goldMax: 28,
        isElite: false,
        isOpeningScout: true,
        model,
        pos: new THREE.Vector3(sx, sy, sz),
        home: new THREE.Vector3(sx, sy, sz),
        alive: true,
        stunTimer: 0,
        attackTimer: 1.35,
        hitFlash: 0,
        respawnTimer: 99999
      });
    }

    if (this.raiderIds.size > 0) {
      this.total = this.raiderIds.size;
      if (g.cameraShake !== false) g.shakeTimer = Math.max(g.shakeTimer || 0, 0.25);
      sound.playFireCast?.();
      g.showBanner('🔥 НАПАДЕНИЕ НА СЛОБОДУ! 3 Разведчика Разлома — жми [1] Удар или [2] Пепельный Коготь!');
      this.setPill(`⚔️ Отразите налёт у Избы: 0/${this.total}`);
    }
  }

  spawnRewardChest() {
    const g = this.game;
    const p = g.player.pos;
    const a = g.player.yaw || 0;
    const cx = p.x + Math.sin(a) * 3.8;
    const cz = p.z + Math.cos(a) * 3.8;
    const cy = typeof g.getGroundY === 'function' ? g.getGroundY(cx, cz) : p.y;

    const group = new THREE.Group();
    group.position.set(cx, cy, cz);

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(1.35, 0.95, 0.95),
      new THREE.MeshStandardMaterial({ color: 0x264b8c, roughness: 0.38, metalness: 0.55 })
    );
    body.position.y = 0.48;
    body.castShadow = true;

    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(1.42, 0.16, 1.02),
      new THREE.MeshStandardMaterial({ color: 0x58c4ff, emissive: 0x38bdf8, emissiveIntensity: 0.9, metalness: 0.75 })
    );
    trim.position.y = 0.88;

    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.58, 10.5, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x58d4ff, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false })
    );
    beam.position.y = 5.25;

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.15, 0.06, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0x8ef0ff })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.14;

    const light = new THREE.PointLight(0x58d4ff, 5.2, 16);
    light.position.y = 1.8;

    group.add(body, trim, beam, ring, light);
    g.scene.add(group);
    g.spawnBurst?.(new THREE.Vector3(cx, cy + 1.1, cz), 0x58d4ff, 26);

    this.chest = { group, beam, ring, pos: new THREE.Vector3(cx, cy, cz), opened: false };
    sound.playHeal?.();
    g.showBanner('✨ СЛОБОДА СПАСЕНА! Впереди появился Синий Сундук Переписчика — подойди или нажми [E]!');
    this.setPill('🎁 Откройте Синий Сундук Переписчика [E]', true);
  }

  openRewardChest() {
    if (!this.chest || this.chest.opened) return false;
    const g = this.game;
    this.chest.opened = true;
    const pos = this.chest.pos.clone();
    g.scene.remove(this.chest.group);
    this.chest = null;

    g.progress.openingAmbushDone = true;
    g.player.gold = (g.player.gold || 0) + 120;
    g.player.potions = (g.player.potions || 0) + 2;
    g.gainXp?.(90);

    let itemMsg = '';
    const blueItemId = 'perun_seal';
    if (ITEMS[blueItemId] && !g.player.inventory.includes(blueItemId)) {
      g.player.inventory.push(blueItemId);
      itemMsg = ` + 🔷 «${ITEMS[blueItemId].name}» [I]`;
    }

    sound.playCoinClink?.();
    g.spawnBurst?.(pos.clone().add(new THREE.Vector3(0, 1.2, 0)), 0x58d4ff, 34);
    g.spawnFloatingText?.(pos.clone().add(new THREE.Vector3(0, 2.2, 0)), '+120 🪙 · +90 XP · Синий лут!', 'crit');
    g.showBanner(`🎁 ДОБЫЧА СЛОБОДЫ: +120 🪙 · +2 Хилки · +90 XP${itemMsg}! Теперь поговорите с Отшельником [E].`);
    this.setPill('');
    g.saveGame?.();
    return true;
  }

  onEnemyKilled(enemy) {
    if (!enemy || !this.raiderIds.has(enemy.id)) return;
    this.raiderIds.delete(enemy.id);
    this.killed++;
    if (this.raiderIds.size > 0) {
      this.setPill(`⚔️ Отразите налёт у Избы: ${this.killed}/${this.total}`);
    } else {
      this.spawnRewardChest();
    }
  }

  tryInteract() {
    if (!this.chest || this.chest.opened) return false;
    const p = this.game.player?.pos;
    if (p && p.distanceTo(this.chest.pos) < 5.2) {
      return this.openRewardChest();
    }
    return false;
  }

  update(dt, elapsed) {
    if (this.shouldTrigger()) {
      this.waitTimer += dt;
      if (this.waitTimer >= 4.5) {
        this.startAmbush();
      }
    }
    if (this.chest && !this.chest.opened) {
      this.chest.ring.rotation.z = elapsed * 2.2;
      this.chest.beam.material.opacity = 0.34 + Math.sin(elapsed * 4.5) * 0.1;
      const p = this.game.player?.pos;
      // Auto-open if player walks directly into the glowing chest (great for mobile & beginners!)
      if (p && Math.hypot(p.x - this.chest.pos.x, p.z - this.chest.pos.z) < 2.3) {
        this.openRewardChest();
      }
    }
  }
}
