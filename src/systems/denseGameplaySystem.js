import * as THREE from 'three';
import { sound } from '../engine/audio.js';

/**
 * DenseGameplaySystem (v1.6) — High-Retention Action-RPG Gameplay Density:
 * 1. Perfect Dodge (Shift during enemy wind-up) -> 0.35s Slow-Mo + x2.2 Crit Counter!
 * 2. 3 Enemy Archetypes: Fire Imps shoot dodgeable 3D fireballs, Shield Knights raise 70% dmg shields, Wolves lunge!
 * 3. Hades-style "Choose 1 of 3 Blessings" (Roguelite Boons) after every Dungeon Chamber!
 * 4. 6 Glowing Cursed Ambush Chests across the world (open [E] -> ambush wave -> huge 3D loot fountain!)
 * 5. Smashable Wooden Barrels (hit with [1] -> splinters + instant gold/potions!)
 */
const DUNGEON_BOONS = [
  { id: 'storm_dash', icon: '⚡', title: 'Грозовой Рывок', desc: 'Уклонение [Shift] бьёт молнией по врагам в радиусе 7м (110 урона).' },
  { id: 'blood_thirst', icon: '🩸', title: 'Жажда Битвы', desc: 'Убийство каждого врага лечит +18% HP и +25 Маны.' },
  { id: 'pyro_combo', icon: '🔥', title: 'Взрывная Серия', desc: 'Каждый 3-й удар вызывает огненный взрыв (+95 урона по площади).' },
  { id: 'aegis_shield', icon: '🛡️', title: 'Эгида Первого Писца', desc: 'Снижает входящий урон на 25% до конца подземелья и лечит +120 HP.' },
  { id: 'ash_berserk', icon: '⚔️', title: 'Ярость Пепла', desc: '+30% ко всему урону героя до конца подземелья.' },
  { id: 'mana_surge', icon: '💧', title: 'Поток Маны', desc: 'Мгновенно восстанавливает 100% Маны и ускоряет перезарядку на 30%.' }
];

export class DenseGameplaySystem {
  constructor(game) {
    this.game = game;
    this.slowMoTimer = 0;
    this.perfectCounterReady = false;
    this.hitCount = 0;
    this.activeBoons = new Set();
    this.projectiles = [];
    this.cursedChests = [];
    this.activeAmbush = null;
    this.mountUI();
    this.spawnCursedChests();
  }

  mountUI() {
    if (document.getElementById('boon-modal')) return;
    const style = document.createElement('style');
    style.id = 'v160-dense-css';
    style.textContent = `
      #boon-modal {
        position: fixed; inset: 0; z-index: 96; display: none; align-items: center; justify-content: center;
        background: rgba(6, 5, 14, 0.84); backdrop-filter: blur(7px); font-family: system-ui, sans-serif;
      }
      #boon-modal.open { display: flex; }
      .boon-wrap { width: min(820px, 95vw); text-align: center; color: #f8fafc; }
      .boon-h { font-size: 24px; color: #ffd166; margin: 0 0 6px; text-shadow: 0 2px 10px rgba(255,209,102,0.4); }
      .boon-sub { font-size: 13px; color: #cbd5e1; margin-bottom: 18px; }
      .boon-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; }
      .boon-card {
        background: linear-gradient(160deg, #1a1630, #100e1e);
        border: 1.5px solid rgba(255, 209, 102, 0.55); border-radius: 16px; padding: 20px 16px;
        cursor: pointer; transition: transform 0.16s, border-color 0.16s, box-shadow 0.16s;
      }
      .boon-card:hover { transform: translateY(-6px); border-color: #fde047; box-shadow: 0 14px 36px rgba(255, 196, 61, 0.32); }
      .boon-ico { font-size: 38px; margin-bottom: 8px; }
      .boon-t { font-size: 16px; font-weight: 800; color: #fff3c4; margin-bottom: 6px; }
      .boon-d { font-size: 12.5px; color: #cbd5e1; line-height: 1.5; }
      #perfect-dodge-banner {
        position: fixed; top: 34%; left: 50%; transform: translate(-50%, -50%) scale(0.8);
        font-size: 26px; font-weight: 900; color: #67e8f9; letter-spacing: 1px;
        text-shadow: 0 0 22px #0284c7, 0 2px 6px #000; pointer-events: none; z-index: 60;
        opacity: 0; transition: opacity 0.15s, transform 0.18s; font-family: system-ui, sans-serif;
      }
      #perfect-dodge-banner.show { opacity: 1; transform: translate(-50%, -50%) scale(1.08); }
    `;
    document.head.appendChild(style);

    const m = document.createElement('div');
    m.id = 'boon-modal';
    m.innerHTML = `
      <div class="boon-wrap">
        <h2 class="boon-h">✨ ПОКРОВИТЕЛЬСТВО ПОДЗЕМЕЛЬЯ</h2>
        <div class="boon-sub">Комната зачищена! Выбери 1 из 3 усилений на этот поход:</div>
        <div class="boon-grid" id="boon-grid"></div>
      </div>
    `;
    document.body.appendChild(m);

    const pd = document.createElement('div');
    pd.id = 'perfect-dodge-banner';
    pd.textContent = '⚡ ИДЕАЛЬНЫЙ УКЛОН! КОНТРУДАР ×2.2';
    document.body.appendChild(pd);
  }

  /**
   * Spawn 6 Glowing Purple Cursed Ambush Chests across Rus', Severograd & Solntsegrad!
   */
  spawnCursedChests() {
    const scene = this.game.scene;
    if (!scene) return;
    const spots = [
      { id: 'cc_start', x: 18, z: 64, tier: 1, name: 'Проклятый Сундук Тракта' },
      { id: 'cc_forest', x: -34, z: 98, tier: 1, name: 'Проклятый Сундук Бора' },
      { id: 'cc_fort', x: 46, z: 196, tier: 2, name: 'Проклятый Сундук Форта' },
      { id: 'cc_ice1', x: -580, z: 25, tier: 3, name: 'Ледяной Проклятый Сундук' },
      { id: 'cc_gold1', x: 585, z: 32, tier: 4, name: 'Золотой Проклятый Сундук' },
      { id: 'cc_hell1', x: 25, z: -610, tier: 5, name: 'Пепельный Сундук Пепла' }
    ];

    for (const s of spots) {
      const y = typeof this.game.getGroundHeightAt === 'function' ? this.game.getGroundHeightAt(s.x, s.z) : 0;
      const g = new THREE.Group();
      g.position.set(s.x, y, s.z);

      const box = new THREE.Mesh(
        new THREE.BoxGeometry(1.45, 0.95, 1.0),
        new THREE.MeshStandardMaterial({ color: 0x2b123f, emissive: 0x7e22ce, emissiveIntensity: 0.7, metalness: 0.5, roughness: 0.35 })
      );
      box.position.y = 0.5;
      const band = new THREE.Mesh(
        new THREE.BoxGeometry(1.52, 0.16, 1.06),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.85, roughness: 0.25 })
      );
      band.position.y = 0.72;
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.55, 9.5, 10, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false })
      );
      beam.position.y = 4.75;
      const light = new THREE.PointLight(0xa855f7, 4.5, 14);
      light.position.y = 1.6;
      g.add(box, band, beam, light);
      scene.add(g);

      this.cursedChests.push({ ...s, y, group: g, beam, opened: false, active: false });
    }
  }

  /**
   * Called on [E] interact: triggers nearby Cursed Ambush Chest!
   */
  tryInteractCursedChest() {
    const p = this.game.player?.pos;
    if (!p || this.game.activeDungeon) return false;
    for (const ch of this.cursedChests) {
      if (ch.opened || ch.active) continue;
      if (Math.hypot(p.x - ch.x, p.z - ch.z) < 5.0) {
        ch.active = true;
        ch.beam.material.color.setHex(0xff2244);
        this.activeAmbush = { chest: ch, remainingIds: [] };
        const count = 3;
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2;
          const sx = ch.x + Math.cos(a) * 6.5;
          const sz = ch.z + Math.sin(a) * 6.5;
          const sy = typeof this.game.getGroundHeightAt === 'function' ? this.game.getGroundHeightAt(sx, sz) : p.y;
          const model = this.game.createSkyRaiderModel?.();
          if (!model) continue;
          model.root.position.set(sx, sy, sz);
          this.game.scene.add(model.root);
          const id = `cursed_guard_${ch.id}_${i}_${Date.now()}`;
          this.activeAmbush.remainingIds.push(id);
          this.game.enemies.push({
            id,
            name: i === 0 ? `💀 Страж ${ch.name}` : '🔥 Проклятый Налётчик',
            level: 2 + ch.tier * 3,
            maxHp: 220 + ch.tier * 180,
            hp: 220 + ch.tier * 180,
            damage: 16 + ch.tier * 7,
            speed: 5.0,
            aggroRange: 30,
            attackRange: 3.0,
            attackCooldown: 1.45,
            xp: 80 + ch.tier * 40,
            goldMin: 30,
            goldMax: 55,
            isElite: i === 0,
            isCursedGuard: true,
            model,
            pos: new THREE.Vector3(sx, sy, sz),
            home: new THREE.Vector3(sx, sy, sz),
            alive: true,
            stunTimer: 0,
            attackTimer: 1.1,
            hitFlash: 0,
            respawnTimer: 99999
          });
        }
        sound.playBossRoar?.();
        this.game.showBanner?.(`💀 ЗАСАДА «${ch.name}»! Одолей 3 стражей, чтобы забрать сокровище!`);
        return true;
      }
    }
    return false;
  }

  /**
   * Called when Hero dashes ([Shift]): checks for Perfect Dodge + Storm Dash Boon!
   */
  onPlayerDash() {
    const p = this.game.player?.pos;
    if (!p) return;

    // 1. Check Perfect Dodge window (enemy nearby about to swing!)
    const threat = (this.game.enemies || []).find(
      (e) => e.alive && e.pos && e.pos.distanceTo(p) < 7.8 && e.attackTimer !== undefined && e.attackTimer < 0.55
    );
    if (threat) {
      this.slowMoTimer = 0.36;
      this.perfectCounterReady = true;
      sound.playArchangelWing?.();
      this.game.epicVfxSys?.triggerScreenFlash?.('rgba(103, 232, 249, 0.36)');
      const b = document.getElementById('perfect-dodge-banner');
      if (b) {
        b.classList.add('show');
        clearTimeout(this._pdTimer);
        this._pdTimer = setTimeout(() => b.classList.remove('show'), 1100);
      }
    }

    // 2. Storm Dash Boon: lightning strike around hero on dash!
    if (this.activeBoons.has('storm_dash')) {
      for (const e of this.game.enemies || []) {
        if (e.alive && e.pos && e.pos.distanceTo(p) < 7.5) {
          this.game.epicVfxSys?.spawnSkyLightningStrike?.(e.pos);
          this.game.damageEnemy?.(e, 110, true, 'crit');
        }
      }
    }
  }

  /**
   * Called on Hero melee swing: smashes nearby wooden barrels for instant gold/potions!
   */
  trySmashNearbyBarrels() {
    const p = this.game.player?.pos;
    const fragile = this.game.world?.fragile;
    if (!p || !fragile) return;
    for (let i = fragile.length - 1; i >= 0; i--) {
      const m = fragile[i];
      if (!m || !m.visible) continue;
      if (m.position.distanceTo(p) < 4.2) {
        m.visible = false;
        if (m.userData?.block) m.userData.block.r = 0;
        const gold = 18 + Math.floor(Math.random() * 24);
        this.game.player.gold = (this.game.player.gold || 0) + gold;
        const gotPot = Math.random() < 0.25;
        if (gotPot) this.game.player.potions = (this.game.player.potions || 0) + 1;
        sound.playCoinClink?.();
        this.game.spawnBurst?.(m.position.clone().add(new THREE.Vector3(0, 0.8, 0)), 0xd97706, 16);
        this.game.spawnFloatingText?.(m.position.clone().add(new THREE.Vector3(0, 1.5, 0)), gotPot ? `💥 +${gold} 🪙 +1 🧪` : `💥 +${gold} 🪙`, 'heal');
        break;
      }
    }
  }

  /**
   * Modifies hero outgoing damage for Perfect Counter (x2.2), Berserk Boon, Pyro Combo & Shield Knights!
   */
  modifyOutgoingDamage(enemy, dmg, skillIdx) {
    let out = dmg;
    if (this.perfectCounterReady) {
      this.perfectCounterReady = false;
      out = Math.round(out * 2.2);
      if (!enemy.isBoss && enemy.pos && this.game.player?.pos) {
        const push = enemy.pos.clone().sub(this.game.player.pos).setY(0).normalize().multiplyScalar(3.5);
        enemy.pos.add(push);
        enemy.stunTimer = Math.max(enemy.stunTimer || 0, 0.9);
      }
      this.game.showBanner?.('⚡ КОНТРУДАР ×2.2!');
    }
    if (this.activeBoons.has('ash_berserk')) out = Math.round(out * 1.3);

    // Shield Knight Archetype: blocks 70% of basic [1] hits, shattered by heavy skills [2+]!
    if (enemy.shieldActive) {
      if (skillIdx === 0) {
        out = Math.round(out * 0.3);
        this.game.spawnFloatingText?.(enemy.pos.clone().add(new THREE.Vector3(0, 2.3, 0)), '🛡️ БЛОК (Бей [2]/[3]!)', 'normal');
      } else {
        enemy.shieldActive = false;
        enemy.stunTimer = 1.6;
        out = Math.round(out * 1.25);
        this.game.spawnFloatingText?.(enemy.pos.clone().add(new THREE.Vector3(0, 2.5, 0)), '💥 ЩИТ РАЗБИТ!', 'crit');
      }
    }

    // Pyro Combo Boon: every 3rd hit triggers fiery AoE blast!
    this.hitCount += 1;
    if (this.activeBoons.has('pyro_combo') && this.hitCount % 3 === 0 && enemy.pos) {
      this.game.spawnBurst?.(enemy.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), 0xff5a1f, 22);
      out += 95;
    }
    return out;
  }

  onEnemyKilled(enemy) {
    // Blood Thirst Boon
    if (this.activeBoons.has('blood_thirst') && this.game.player && !this.game.player.dead) {
      const h = Math.round(this.game.player.maxHp * 0.18);
      this.game.player.hp = Math.min(this.game.player.maxHp, this.game.player.hp + h);
      this.game.player.mana = Math.min(this.game.player.maxMana || 100, (this.game.player.mana || 0) + 25);
      this.game.spawnFloatingText?.(this.game.player.pos.clone().add(new THREE.Vector3(0, 2.2, 0)), `🩸 +${h} HP +25 Маны`, 'heal');
    }

    // Cursed Ambush Chest completion check!
    if (this.activeAmbush && enemy?.isCursedGuard) {
      this.activeAmbush.remainingIds = this.activeAmbush.remainingIds.filter((id) => id !== enemy.id);
      if (this.activeAmbush.remainingIds.length === 0) {
        const ch = this.activeAmbush.chest;
        ch.opened = true;
        ch.active = false;
        ch.beam.visible = false;
        this.activeAmbush = null;
        const gold = 180 + ch.tier * 90;
        const shards = 1 + Math.floor(ch.tier / 2);
        this.game.player.potions = (this.game.player.potions || 0) + 2;
        this.game.lootJuiceSys?.spawnLootDrop(new THREE.Vector3(ch.x, ch.y, ch.z), {
          gold,
          shards,
          label: `Сокровище «${ch.name}»`,
          rarity: 'legendary'
        });
        sound.playQuestComplete?.();
        this.game.showBanner?.(`🏆 ПРОКЛЯТЫЙ СУНДУК ОТКРЫТ! Выпало +${gold} 🪙, +${shards} 💎 и +2 Хилки!`);
      }
    }
  }

  /**
   * Hades-style "Choose 1 of 3 Blessings" Modal after clearing a dungeon chamber!
   */
  offerDungeonBoon() {
    const modal = document.getElementById('boon-modal');
    const grid = document.getElementById('boon-grid');
    if (!modal || !grid) return;
    const pool = DUNGEON_BOONS.filter((b) => !this.activeBoons.has(b.id));
    if (pool.length === 0) return;
    const picks = pool.sort(() => Math.random() - 0.5).slice(0, 3);
    this.game.modalOpen = true;
    grid.innerHTML = picks.map((b) => `
      <div class="boon-card" data-boon="${b.id}">
        <div class="boon-ico">${b.icon}</div>
        <div class="boon-t">${b.title}</div>
        <div class="boon-d">${b.desc}</div>
      </div>
    `).join('');
    grid.querySelectorAll('[data-boon]').forEach((card) => {
      card.addEventListener('click', () => {
        const id = card.dataset.boon;
        const ad=this.game.activeDungeon;
        if(!ad||ad.chosen.includes(ad.roomIndex)||!modal.classList.contains('open'))return;
        ad.chosen.push(ad.roomIndex);
        this.activeBoons.add(id);
        const boon = DUNGEON_BOONS.find((x) => x.id === id);
        if (id === 'aegis_shield') {
          this.game.player.hp = Math.min(this.game.player.maxHp, this.game.player.hp + 120);
        } else if (id === 'mana_surge') {
          this.game.player.mana = this.game.player.maxMana || 100;
        }
        sound.playQuestComplete?.();
        this.game.showBanner?.(`✨ Выбрано покровительство: ${boon.icon} ${boon.title}!`);
        modal.classList.remove('open');
        this.game.modalOpen = false;
        this.game.saveGame();
      });
    });
    modal.classList.add('open');
  }

  restoreBoons(ids){
    this.activeBoons=new Set(DUNGEON_BOONS.filter(b=>Array.isArray(ids)&&ids.includes(b.id)).map(b=>b.id));
  }

  clearDungeonBoons() {
    this.activeBoons.clear();
  }

  spawnEnemyFireball(origin, targetPos, damage) {
    const scene = this.game.scene;
    if (!scene) return;
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xff5a1f })
    );
    mesh.position.set(origin.x, (origin.y || 0) + 1.4, origin.z);
    scene.add(mesh);
    const dir = new THREE.Vector3(targetPos.x - origin.x, 0, targetPos.z - origin.z).normalize();
    this.projectiles.push({ mesh, dir, speed: 15.5, damage, age: 0 });
  }

  update(dt, time) {
    const p = this.game.player?.pos;
    // Rotate Cursed Chest beams
    for (const ch of this.cursedChests) {
      if (!ch.opened && ch.beam) {
        ch.beam.material.opacity = 0.25 + Math.sin(time * 3.5 + ch.x) * 0.12;
      }
    }

    // Update enemy fireball projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.age += dt;
      pr.mesh.position.addScaledVector(pr.dir, pr.speed * dt);
      if (p && pr.mesh.position.distanceTo(p) < 1.55) {
        if ((this.game.player.dashTimer || 0) <= 0) {
          this.game.damagePlayer?.(pr.damage, 'Огненный шар Шипуна');
        }
        this.game.spawnBurst?.(pr.mesh.position.clone(), 0xff5a1f, 12);
        this.game.scene.remove(pr.mesh);
        this.projectiles.splice(i, 1);
        continue;
      }
      if (pr.age > 2.6) {
        this.game.scene.remove(pr.mesh);
        this.projectiles.splice(i, 1);
      }
    }

    // Enemy Archetype periodic behaviors (Fire Imp fireballs + Shield Knight guard)
    if (this.game.started && p && !this.game.player.dead) {
      this._archTimer = (this._archTimer || 0) + dt;
      if (this._archTimer >= 2.8) {
        this._archTimer = 0;
        for (const e of this.game.enemies || []) {
          if (!e.alive || !e.pos) continue;
          const d = e.pos.distanceTo(p);
          if (d > 20) continue;
          if (e.id === 'imp' && d > 5.5) {
            this.spawnEnemyFireball(e.pos, p, Math.round((e.damage || 16) * 0.9));
          } else if (e.id === 'elite_knight' && !e.shieldActive && Math.random() < 0.45) {
            e.shieldActive = true;
            this.game.spawnFloatingText?.(e.pos.clone().add(new THREE.Vector3(0, 2.4, 0)), '🛡️ ЩИТ ПОДНЯТ!', 'normal');
          }
        }
      }
    }
  }
}
