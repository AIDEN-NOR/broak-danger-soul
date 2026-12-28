import * as THREE from 'three';
import { sound } from '../engine/audio.js';
import { createEnemyModel, createHeroModel } from '../entities/models.js';
import { dressScribe } from '../entities/scribe.js';
import { ENEMY_TEMPLATES } from '../data/gameData.js';
import { applyScribeSkinTheme } from '../store/visuals/cosmeticStoreUI.js';
import {
  openCosmeticStore,
  DEMO_STORE_PRODUCTS,
  setWeaponEnhancement,
  updateWeaponEffects,
  applyModularArmorSet,
  updateModularArmorEffects,
  createWeaponMesh,
  createCosmeticWings,
  createCosmeticPet
} from '../visuals/visualIntegration.js';

const ENHANCE_TIERS = [
  { min: 0,  max: 0,  label: 'Обычное оружие',           color: '#cbd5e1' },
  { min: 1,  max: 3,  label: 'Серебряное сияние',        color: '#e2e8f0' },
  { min: 4,  max: 6,  label: 'Голубая магия',            color: '#38bdf8' },
  { min: 7,  max: 9,  label: 'Фиолетовые искры',         color: '#c084fc' },
  { min: 10, max: 10, label: 'Золотые линии',            color: '#facc15' },
  { min: 11, max: 12, label: 'Пылающая энергия',         color: '#fb923c' },
  { min: 13, max: 14, label: 'Кольца и молнии',          color: '#67e8f9' },
  { min: 15, max: 15, label: '✨ АУРА ВЕЧНОСТИ (+15)',    color: '#fde047' }
];

function getTierInfo(level) {
  return ENHANCE_TIERS.find((t) => level >= t.min && level <= t.max) || ENHANCE_TIERS[0];
}

export class EndgameProgressionSystem {
  constructor(game) {
    this.game = game;
    this.lastScaledLevel = 0;
    this.weaponAnchor = null;
    this.appliedEnhanceLevel = -1;
    this.cosmeticWingsObj = null;
    this.cosmeticPetObj = null;
    this.bossBarrages = [];
    this.forgeOpen = false;
    this.storeOpen = false;

    this.ensurePlayerState();
    this.mountUI();
    this.attachWeaponAnchor();
    this.syncWeaponVfx();
    this.syncEquippedCosmetics();
    this.syncWorldMobScaling(true);
  }

  ensurePlayerState() {
    const p = this.game.player;
    if (!p) return;
    if (typeof p.weaponEnhanceLevel !== 'number') p.weaponEnhanceLevel = 0;
    if (typeof p.enhancePity !== 'number') p.enhancePity = 0;
    if (!p.cosmetics) {
      p.cosmetics = {
        owned: ['armor_scribe_apprentice'],
        equipped: {}
      };
    }
  }

  // Damage multiplier from weapon enhancement (+7% per level, up to +105% at +15!)
  getWeaponDamageMult() {
    const lvl = Math.max(0, Math.min(15, this.game.player?.weaponEnhanceLevel || 0));
    return 1 + lvl * 0.07;
  }

  attachWeaponAnchor() {
    const heroRoot = this.game.hero?.meshRoot || this.game.hero?.root;
    if (!heroRoot || this.weaponAnchor) return;
    const anchor = new THREE.Group();
    anchor.name = 'HeroWeaponEnhanceAnchor';
    // Positioned right around the hero's right hand / crystal staff!
    anchor.position.set(0.46, 1.32, 0.28);
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.14, 0),
      new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0xf59e0b, emissiveIntensity: 0.4, roughness: 0.25, metalness: 0.7 })
    );
    anchor.add(core);
    heroRoot.add(anchor);
    this.weaponAnchor = anchor;
  }

  syncWeaponVfx() {
    this.attachWeaponAnchor();
    const lvl = Math.max(0, Math.min(15, this.game.player?.weaponEnhanceLevel || 0));
    if (this.weaponAnchor && this.appliedEnhanceLevel !== lvl) {
      this.appliedEnhanceLevel = lvl;
      try {
        setWeaponEnhancement(this.weaponAnchor, lvl);
      } catch (e) {
        console.warn('setWeaponEnhancement error:', e);
      }
    }
    const pill = document.getElementById('btn-enhance-forge');
    if (pill) pill.textContent = `⚒️ Заточка +${lvl} [K]`;
  }

  syncEquippedCosmetics() {
    const p = this.game.player;
    if (!p?.cosmetics?.equipped) return;
    const eq = p.cosmetics.equipped;
    const heroRoot = this.game.hero?.meshRoot || this.game.hero?.root;
    if (!heroRoot) return;

    // 0. Apply Scribe Skin theme (cloak/trim/runes/aura) directly onto the live Scribe Hero!
    try {
      applyScribeSkinTheme(heroRoot, eq.skins || eq.armor || null);
    } catch (e) { console.warn('scribe skin:', e); }

    // 0b. Cosmetic Weapon Mesh on the Hero's Weapon Anchor (+ keeps +0..+15 enhancement VFX!)
    if (this.weaponAnchor) {
      if (this.cosmeticWeaponObj) {
        this.weaponAnchor.remove(this.cosmeticWeaponObj);
        this.cosmeticWeaponObj = null;
      }
      if (eq.weapons) {
        try {
          const wMesh = createWeaponMesh(eq.weapons);
          if (wMesh) {
            wMesh.scale.setScalar(0.82);
            this.weaponAnchor.add(wMesh);
            this.cosmeticWeaponObj = wMesh;
          }
        } catch (e) { console.warn('cosmetic weapon:', e); }
      }
    }

    // 1. Cosmetic Wings on Hero
    if (this.cosmeticWingsObj) {
      heroRoot.remove(this.cosmeticWingsObj.root || this.cosmeticWingsObj.group || this.cosmeticWingsObj);
      this.cosmeticWingsObj = null;
    }
    const wingId = eq.wings;
    if (wingId) {
      const prod = DEMO_STORE_PRODUCTS.find((x) => x.id === wingId);
      const wingKey = prod?.visualKey || wingId.replace('wing_', '');
      try {
        const w = createCosmeticWings(wingKey);
        const wNode = w?.root || w?.group;
        if (wNode) {
          wNode.position.set(0, 1.25, -0.26);
          wNode.scale.setScalar(0.85);
          heroRoot.add(wNode);
          this.cosmeticWingsObj = w;
        }
      } catch (e) { console.warn('cosmetic wings:', e); }
    }

    // 2. Cosmetic Pet following Hero
    if (this.cosmeticPetObj) {
      this.game.scene.remove(this.cosmeticPetObj.root || this.cosmeticPetObj.group || this.cosmeticPetObj);
      this.cosmeticPetObj = null;
    }
    const petId = eq.pets;
    if (petId) {
      const prod = DEMO_STORE_PRODUCTS.find((x) => x.id === petId);
      const petKey = prod?.visualKey || petId.replace('pet_', '');
      try {
        const pet = createCosmeticPet(petKey);
        const pNode = pet?.root || pet?.group;
        if (pNode) {
          pNode.updateMatrixWorld(true);
          const pb = new THREE.Box3().setFromObject(pNode);
          const ps = new THREE.Vector3();
          pb.getSize(ps);
          const pMax = Math.max(ps.x, ps.y, ps.z, 0.01);
          if (pMax > 0.72) pNode.scale.multiplyScalar(0.58 / pMax);
          pNode.position.copy(p.pos).add(new THREE.Vector3(1.6, 0.4, -1.2));
          this.game.scene.add(pNode);
          this.cosmeticPetObj = pet;
        }
      } catch (e) { console.warn('cosmetic pet:', e); }
    }
  }

  mountUI() {
    if (document.getElementById('endgame-hud-dock')) return;
    const style = document.createElement('style');
    style.id = 'v50-endgame-css';
    style.textContent = `
      #endgame-hud-dock {
        position: fixed; right: 16px; bottom: 218px; z-index: 42;
        display: flex; flex-direction: column; gap: 7px; align-items: flex-end;
        pointer-events: auto;
      }
      .eg-btn {
        background: linear-gradient(135deg, rgba(16, 24, 48, 0.92), rgba(38, 28, 56, 0.92));
        border: 1.5px solid rgba(250, 204, 21, 0.72);
        color: #fef3c7; font-weight: 800; font-size: 12px; padding: 7px 13px;
        border-radius: 10px; cursor: pointer; font-family: inherit;
        box-shadow: 0 4px 16px rgba(0,0,0,0.45);
        transition: transform 0.12s, box-shadow 0.15s, border-color 0.15s;
      }
      .eg-btn:hover { transform: translateY(-1px); border-color: #fde047; box-shadow: 0 0 18px rgba(250, 204, 21, 0.4); }
      .eg-btn.forge { border-color: rgba(56, 189, 248, 0.75); color: #e0f2fe; }
      .eg-btn.forge:hover { border-color: #7dd3fc; box-shadow: 0 0 18px rgba(56, 189, 248, 0.45); }

      #forge-modal-backdrop {
        position: fixed; inset: 0; z-index: 120; background: rgba(6, 10, 22, 0.72);
        backdrop-filter: blur(6px); display: none; align-items: center; justify-content: center;
        font-family: system-ui, -apple-system, sans-serif;
      }
      #forge-modal-backdrop.open { display: flex; }
      .forge-card {
        width: min(440px, 92vw); background: linear-gradient(160deg, #0f172a, #1e1b4b);
        border: 2px solid rgba(250, 204, 21, 0.65); border-radius: 18px; padding: 22px 24px;
        color: #f8fafc; box-shadow: 0 24px 64px rgba(0,0,0,0.75);
      }
      .forge-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; }
      .forge-title { font-size: 19px; font-weight: 900; color: #fde047; letter-spacing: 0.02em; }
      .forge-close { background: rgba(255,255,255,0.1); border: none; color: #fff; width: 30px; height: 30px; border-radius: 8px; cursor: pointer; font-size: 16px; }
      .forge-lvl-box {
        text-align: center; padding: 16px; border-radius: 14px; margin-bottom: 14px;
        background: rgba(15, 23, 42, 0.75); border: 1px solid rgba(148, 163, 184, 0.25);
      }
      .forge-lvl-big { font-size: 38px; font-weight: 900; line-height: 1.1; }
      .forge-tier { font-size: 13px; font-weight: 700; margin-top: 4px; }
      .forge-stats { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 14px; font-size: 13px; }
      .forge-stat { background: rgba(30, 41, 59, 0.65); padding: 9px 11px; border-radius: 10px; border: 1px solid rgba(148,163,184,0.18); }
      .forge-stat b { display: block; color: #fde047; font-size: 15px; margin-top: 2px; }
      .forge-action {
        width: 100%; padding: 12px; border-radius: 12px; border: none; cursor: pointer;
        font-size: 15px; font-weight: 900; color: #0f172a;
        background: linear-gradient(135deg, #fde047, #f59e0b);
        box-shadow: 0 6px 20px rgba(245, 158, 11, 0.4);
      }
      .forge-action:disabled { opacity: 0.45; cursor: not-allowed; }
      .forge-msg { text-align: center; font-size: 13px; margin-top: 10px; min-height: 18px; color: #7dd3fc; font-weight: 700; }
    `;
    document.head.appendChild(style);

    const dock = document.createElement('div');
    dock.id = 'endgame-hud-dock';
    dock.innerHTML = `
      <button id="btn-eternity-store" class="eg-btn" type="button">👑 Лавка Вечности [L]</button>
      <button id="btn-enhance-forge" class="eg-btn forge" type="button">⚒️ Заточка +0 [K]</button>
    `;
    document.body.appendChild(dock);

    const modal = document.createElement('div');
    modal.id = 'forge-modal-backdrop';
    modal.innerHTML = `
      <div class="forge-card">
        <div class="forge-head">
          <div class="forge-title">⚒️ Кузница Заточки (+0 → +15)</div>
          <button id="forge-close-btn" class="forge-close" type="button">✕</button>
        </div>
        <div class="forge-lvl-box">
          <div id="forge-lvl-big" class="forge-lvl-big">+0</div>
          <div id="forge-tier-name" class="forge-tier">Обычное оружие</div>
        </div>
        <div class="forge-stats">
          <div class="forge-stat">Бонус урона<b id="forge-dmg-bonus">+0% → +7%</b></div>
          <div class="forge-stat">Шанс успеха<b id="forge-chance">100%</b></div>
          <div class="forge-stat">Стоимость<b id="forge-cost">120 🪙</b></div>
          <div class="forge-stat">Ваш кошелёк<b id="forge-wallet">0 🪙</b></div>
        </div>
        <button id="forge-do-btn" class="forge-action" type="button">✨ ЗАТОЧИТЬ ОРУЖИЕ</button>
        <div id="forge-msg" class="forge-msg">Неудача безопасна: оружие не ломается и даёт +5% к следующему шансу!</div>
      </div>
    `;
    document.body.appendChild(modal);

    document.getElementById('btn-eternity-store').onclick = () => this.openStore();
    document.getElementById('btn-enhance-forge').onclick = () => this.toggleForge(true);
    document.getElementById('forge-close-btn').onclick = () => this.toggleForge(false);
    modal.onclick = (e) => { if (e.target === modal) this.toggleForge(false); };
    document.getElementById('forge-do-btn').onclick = () => this.attemptEnhance();

    window.addEventListener('keydown', (e) => {
      if (!this.game.started || this.game.player.dead) return;
      if (e.code === 'KeyL' && !this.forgeOpen) this.openStore();
      if (e.code === 'KeyK' && !this.storeOpen) this.toggleForge(!this.forgeOpen);
      if (e.code === 'Escape' && this.forgeOpen) this.toggleForge(false);
    });
  }

  openStore() {
    if (this.storeOpen) return;
    this.ensurePlayerState();
    this.toggleForge(false);
    this.storeOpen = true;
    this.game.modalOpen = true;
    const p = this.game.player;

    // Pass the player's REAL dressed Scribe Hero (dark-navy hooded Scribe, single grimoire!) into the 3D Fitting Room!
    let previewHero = null;
    try {
      const h = createHeroModel(this.game.models);
      if (h?.root) {
        const dress = dressScribe(h, this.game.models.scribe);
        dress?.(p, 1);
        h.root.scale.setScalar(0.95);
        previewHero = h;
      }
    } catch (e) { console.warn('previewHero clone:', e); }

    openCosmeticStore({
      products: DEMO_STORE_PRODUCTS,
      previewHero,
      goldBalance: Math.floor(p.gold || 0),
      ownedItems: [...(p.cosmetics.owned || [])],
      equippedItems: { ...(p.cosmetics.equipped || {}) },
      onPurchase: (item) => {
        const priceGold = Math.max(150, Math.round((item.price || 300) * 1.5));
        if ((p.gold || 0) < priceGold) {
          this.game.showBanner(`🪙 Нужно ${priceGold} золота (у вас ${Math.floor(p.gold || 0)})!`);
          return false;
        }
        p.gold -= priceGold;
        if (!p.cosmetics.owned.includes(item.id)) p.cosmetics.owned.push(item.id);
        p.cosmetics.equipped[item.category] = item.id;
        this.syncEquippedCosmetics();
        sound.playQuestComplete();
        this.game.showBanner(`👑 Куплено и надето: ${item.name} (-${priceGold} золота)!`);
        this.game.saveGame();
        return true;
      },
      onEquip: (item) => {
        p.cosmetics.equipped[item.category] = item.id;
        this.syncEquippedCosmetics();
        this.game.showBanner(`✨ Экипировано: ${item.name}`);
        this.game.saveGame();
      },
      onClose: () => {
        this.storeOpen = false;
        this.game.modalOpen = false;
      }
    });
  }

  toggleForge(open) {
    this.forgeOpen = Boolean(open);
    this.game.modalOpen = this.forgeOpen || this.storeOpen;
    const el = document.getElementById('forge-modal-backdrop');
    if (el) el.classList.toggle('open', this.forgeOpen);
    if (this.forgeOpen) this.refreshForgeUI();
  }

  getEnhanceParams(lvl) {
    const goldCost = 120 + lvl * 95;
    const shardCost = lvl >= 10 ? 1 : 0;
    const baseChance = lvl < 5 ? 100 : lvl < 9 ? 80 : lvl < 12 ? 60 : 45;
    const pity = this.game.player?.enhancePity || 0;
    const chance = Math.min(100, baseChance + pity);
    return { goldCost, shardCost, chance };
  }

  refreshForgeUI(msg = null) {
    this.ensurePlayerState();
    const p = this.game.player;
    const lvl = p.weaponEnhanceLevel || 0;
    const tier = getTierInfo(lvl);
    const { goldCost, shardCost, chance } = this.getEnhanceParams(lvl);

    const big = document.getElementById('forge-lvl-big');
    const tName = document.getElementById('forge-tier-name');
    const dmgEl = document.getElementById('forge-dmg-bonus');
    const chEl = document.getElementById('forge-chance');
    const costEl = document.getElementById('forge-cost');
    const walEl = document.getElementById('forge-wallet');
    const btn = document.getElementById('forge-do-btn');
    const msgEl = document.getElementById('forge-msg');

    if (big) { big.textContent = `+${lvl}`; big.style.color = tier.color; }
    if (tName) { tName.textContent = tier.label; tName.style.color = tier.color; }
    if (dmgEl) dmgEl.textContent = lvl >= 15 ? `+${lvl * 7}% (МАКС)` : `+${lvl * 7}% → +${(lvl + 1) * 7}%`;
    if (chEl) chEl.textContent = lvl >= 15 ? 'МАКС' : `${chance}%`;
    if (costEl) costEl.textContent = lvl >= 15 ? '—' : `${goldCost} 🪙${shardCost ? ` + ${shardCost} 💎` : ''}`;
    if (walEl) walEl.textContent = `${Math.floor(p.gold || 0)} 🪙 · ${p.shards || 0} 💎`;
    if (btn) {
      btn.disabled = lvl >= 15 || (p.gold || 0) < goldCost || (p.shards || 0) < shardCost;
      btn.textContent = lvl >= 15 ? '👑 МАКСИМАЛЬНАЯ ЗАТОЧКА (+15)' : `✨ ЗАТОЧИТЬ ДО +${lvl + 1}`;
    }
    if (msg && msgEl) msgEl.textContent = msg;
  }

  attemptEnhance() {
    this.ensurePlayerState();
    const p = this.game.player;
    const lvl = p.weaponEnhanceLevel || 0;
    if (lvl >= 15) return;
    const { goldCost, shardCost, chance } = this.getEnhanceParams(lvl);
    if ((p.gold || 0) < goldCost || (p.shards || 0) < shardCost) return;

    p.gold -= goldCost;
    if (shardCost) p.shards -= shardCost;

    const roll = Math.random() * 100;
    if (roll <= chance) {
      p.weaponEnhanceLevel = lvl + 1;
      p.enhancePity = 0;
      this.syncWeaponVfx();
      sound.playQuestComplete();
      this.game.spawnBurst(p.pos.clone().add(new THREE.Vector3(0, 1.5, 0)), 0xfde047, 36);
      this.game.spawnShockwave(p.pos, 4.5, 0x38bdf8);
      this.game.showBanner(`⚒️✨ УСПЕХ! Оружие заточено до +${p.weaponEnhanceLevel} (+${p.weaponEnhanceLevel * 7}% урона)!`);
      this.refreshForgeUI(`✅ Успех! Новый уровень: +${p.weaponEnhanceLevel} (${getTierInfo(p.weaponEnhanceLevel).label})`);
    } else {
      p.enhancePity = Math.min(50, (p.enhancePity || 0) + 5);
      this.game.shakeTimer = 0.2;
      this.refreshForgeUI(`⚡ Неудача, но оружие цело! Шанс следующей попытки +5% (бонус: +${p.enhancePity}%).`);
    }
    this.game.saveGame();
  }

  // ===== 2. DYNAMIC WORLD MOB SCALING WITH PLAYER LEVEL =====
  scaleEnemy(enemy, playerLevel) {
    if (!enemy) return;
    if (enemy._baseMaxHp == null) {
      enemy._baseMaxHp = enemy.maxHp || 100;
      enemy._baseDamage = enemy.damage || 12;
      enemy._baseLevel = enemy.level || 1;
    }
    const lvl = Math.max(1, playerLevel || 1);
    const hpMult = 1 + Math.max(0, lvl - 1) * 0.17;
    const dmgMult = 1 + Math.max(0, lvl - 1) * 0.11;
    const ratio = enemy.maxHp > 0 ? Math.min(1, enemy.hp / enemy.maxHp) : 1;

    enemy.maxHp = Math.round(enemy._baseMaxHp * hpMult);
    if (enemy.alive) enemy.hp = Math.max(1, Math.round(enemy.maxHp * ratio));
    enemy.damage = Math.round(enemy._baseDamage * dmgMult);
    enemy.level = Math.max(enemy._baseLevel, lvl);
  }

  syncWorldMobScaling(silent = false) {
    const lvl = this.game.player?.level || 1;
    if (lvl === this.lastScaledLevel && this.game.enemies.every((e) => e._baseMaxHp != null)) return;
    const leveledUp = this.lastScaledLevel > 0 && lvl > this.lastScaledLevel;
    this.lastScaledLevel = lvl;
    for (const e of this.game.enemies) {
      this.scaleEnemy(e, lvl);
    }
    if (leveledUp && !silent) {
      this.game.showBanner(`⚔️ Уровень ${lvl}! Монстры мира стали сильнее — усиливайте оружие в Заточке [K]!`);
    }
  }

  // ===== 3. TRUE 3-PHASE BOSS MECHANICS (70% SHIELD+ADDS, 35% ENRAGE BARRAGE) =====
  interceptBossDamage(enemy, dmg, isDivineStone = false) {
    if (!enemy?.isBoss || !enemy.elementalShield || enemy.elementalShield <= 0) return dmg;
    const mult = isDivineStone ? 3.2 : 1.0;
    const shieldHit = Math.round(dmg * mult);
    enemy.elementalShield = Math.max(0, enemy.elementalShield - shieldHit);
    this.game.spawnFloatingText(
      enemy.pos.clone().add(new THREE.Vector3(0, 5.1, 0)),
      isDivineStone ? `💎 ЩИТ -${shieldHit}!` : `🛡️ Щит -${shieldHit}`,
      isDivineStone ? 'crit' : 'heal'
    );
    if (enemy.elementalShield <= 0) {
      if (enemy._shieldMesh) {
        enemy.model.root.remove(enemy._shieldMesh);
        enemy._shieldMesh = null;
      }
      enemy.stunTimer = Math.max(enemy.stunTimer || 0, 2.5);
      sound.playQuestComplete();
      this.game.shakeTimer = 0.45;
      this.game.spawnShockwave(enemy.pos, 7.5, 0x38bdf8);
      this.game.showBanner(`💥 СТИХИЙНЫЙ ЩИТ ПРОБИТ! ${enemy.name} оглушён на 2.5 сек!`);
    }
    return Math.max(1, Math.round(dmg * 0.25));
  }

  checkBossPhaseTransitions(enemy) {
    if (!enemy?.isBoss || !enemy.alive || enemy.hp <= 0) return;
    const hpPct = enemy.hp / Math.max(1, enemy.maxHp);

    // PHASE 2 (<= 70% HP): Elemental Shield + 2 Minions!
    if (!enemy._p2Triggered && hpPct <= 0.70) {
      enemy._p2Triggered = true;
      enemy.phase = Math.max(enemy.phase || 1, 2);
      enemy.elementalShield = Math.round(enemy.maxHp * 0.16);
      sound.playBossRoar();
      this.game.shakeTimer = 0.5;
      this.game.spawnShockwave(enemy.pos, 6.5, 0x38bdf8);
      this.game.showBanner(`🛡️ ФАЗА II · ${enemy.name}: СТИХИЙНЫЙ ЩИТ И ПРИЗЫВ СТРАЖЕЙ! Пробивайте Камнем Стихий [R]!`);

      // Visual glowing shield sphere around boss
      if (enemy.model?.root && !enemy._shieldMesh) {
        const shield = new THREE.Mesh(
          new THREE.SphereGeometry(2.8, 18, 14),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.28, wireframe: true })
        );
        shield.position.y = 2.4;
        enemy.model.root.add(shield);
        enemy._shieldMesh = shield;
      }

      // Spawn 2 battle minions beside the boss
      for (let i = 0; i < 2; i++) {
        const ang = (i === 0 ? -1 : 1) * 1.1;
        const mx = enemy.pos.x + Math.cos(ang) * 4.5;
        const mz = enemy.pos.z + Math.sin(ang) * 4.5;
        const my = this.game.getGroundY(mx, mz);
        const tpl = ENEMY_TEMPLATES.imp;
        if (!tpl) continue;
        const mModel = createEnemyModel('imp', this.game.models, 'imp');
        mModel.root.position.set(mx, my, mz);
        this.game.scene.add(mModel.root);
        const minion = {
          uid: 80000 + Math.floor(Math.random() * 9999),
          ...tpl,
          name: 'Призванный Страж Разлома',
          maxHp: Math.round(tpl.maxHp * 1.2),
          hp: Math.round(tpl.maxHp * 1.2),
          home: new THREE.Vector3(mx, my, mz),
          pos: new THREE.Vector3(mx, my, mz),
          model: mModel,
          alive: true,
          respawnTimer: 99999,
          attackTimer: 0.8,
          stunTimer: 0,
          hitFlash: 0,
          phase: 1,
          specialTimer: 6,
          casting: null,
          isSummonedMinion: true
        };
        this.scaleEnemy(minion, this.game.player?.level || 1);
        this.game.registerEnemy(minion, true);
      }
    }

    // PHASE 3 (<= 35% HP): ENRAGE + Rapid Multi-Telegraph Barrage!
    if (!enemy._p3Triggered && hpPct <= 0.35) {
      enemy._p3Triggered = true;
      enemy.phase = 3;
      enemy.speed = (enemy.speed || 3.5) * 1.25;
      enemy.attackCooldown = Math.max(0.75, (enemy.attackCooldown || 1.5) * 0.72);
      enemy._barrageCd = 1.6;
      sound.playBossRoar();
      this.game.shakeTimer = 0.65;
      this.game.spawnShockwave(enemy.pos, 8.5, 0xff2222);
      this.game.showBanner(`🔥 ФАЗА III · ЯРОСТЬ! ${enemy.name} обрушивает огненный шквал — уклоняйтесь на [Shift]!`);
    }
  }

  spawnEnrageBarrage(boss) {
    const pPos = this.game.player.pos;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + Math.random() * 0.9;
      const dist = i === 0 ? 0.5 : 3.2 + Math.random() * 2.2;
      const bx = pPos.x + Math.cos(a) * dist;
      const bz = pPos.z + Math.sin(a) * dist;
      const by = this.game.getGroundY(bx, bz);
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.4, 2.5, 24),
        new THREE.MeshBasicMaterial({ color: 0xff2a2a, transparent: true, opacity: 0.58, side: THREE.DoubleSide, depthWrite: false })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(bx, by + 0.12, bz);
      this.game.scene.add(ring);
      this.bossBarrages.push({
        x: bx, y: by, z: bz, r: 2.5,
        elapsed: 0, duration: 1.45,
        damage: Math.round((boss.damage || 35) * 1.15),
        mesh: ring
      });
    }
  }

  update(dt) {
    if (!this.game.started) return;
    const dock = document.getElementById('endgame-hud-dock');
    if (dock) dock.style.display = this.game.started ? 'flex' : 'none';

    // 1. Update weapon enhancement VFX, modular armor & cosmetic wings/pets
    try {
      updateWeaponEffects(dt);
      const hr = this.game.hero?.meshRoot || this.game.hero?.root;
      if (hr) {
        updateModularArmorEffects(hr, this.game.elapsed || 0);
        const skinAura = hr.getObjectByName('ScribeSkinAura');
        if (skinAura) {
          skinAura.rotation.y = (this.game.elapsed || 0) * 1.15;
          skinAura.position.y = Math.sin((this.game.elapsed || 0) * 2.4) * 0.05;
        }
      }
    } catch (_) {}
    this.syncWeaponVfx();
    if (this.cosmeticWingsObj?.update) this.cosmeticWingsObj.update(dt, this.game.wingFlightSys?.flying ? 'fly' : 'idle');
    if (this.cosmeticPetObj?.update) {
      const pPos = this.game.player.pos;
      const target = new THREE.Vector3(pPos.x + 1.5, pPos.y + 0.35, pPos.z - 1.3);
      const pg = this.cosmeticPetObj.root || this.cosmeticPetObj.group;
      if (pg) {
        if (pg.position.distanceTo(target) > 16) pg.position.copy(target);
        else pg.position.lerp(target, Math.min(1, dt * 4.5));
        pg.lookAt(pPos.x, pg.position.y, pPos.z);
      }
      this.cosmeticPetObj.update(dt);
    }

    // 2. Keep world mobs scaled to player level
    this.syncWorldMobScaling(false);

    // 3. Boss Phase 2 Shield rotation & Phase 3 Enrage Meteor Barrages
    const pPos = this.game.player.pos;
    for (const e of this.game.enemies) {
      if (!e.alive || !e.isBoss) continue;
      if (e._shieldMesh) e._shieldMesh.rotation.y += dt * 1.6;
      if (e._p3Triggered && e.pos.distanceTo(pPos) < 28 && (e.stunTimer || 0) <= 0) {
        e._barrageCd = (e._barrageCd || 3.5) - dt;
        if (e._barrageCd <= 0) {
          e._barrageCd = 4.6;
          this.spawnEnrageBarrage(e);
        }
      }
    }

    // Update active red AoE barrage circles
    for (let i = this.bossBarrages.length - 1; i >= 0; i--) {
      const b = this.bossBarrages[i];
      b.elapsed += dt;
      const pct = Math.min(1, b.elapsed / b.duration);
      b.mesh.scale.setScalar(0.35 + pct * 0.65);
      b.mesh.material.opacity = 0.35 + pct * 0.55;
      if (b.elapsed >= b.duration) {
        this.game.scene.remove(b.mesh);
        b.mesh.geometry.dispose();
        b.mesh.material.dispose();
        this.bossBarrages.splice(i, 1);
        this.game.spawnShockwave(new THREE.Vector3(b.x, b.y, b.z), 3.0, 0xff4411);
        const d = Math.hypot(pPos.x - b.x, pPos.z - b.z);
        if (d <= b.r && (this.game.player.invulnTimer || 0) <= 0 && !this.game.player.dead) {
          this.game.damagePlayer?.(b.damage);
        }
      }
    }
  }
}
