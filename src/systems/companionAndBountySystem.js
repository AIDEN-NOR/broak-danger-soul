import * as THREE from 'three';
import { sound } from '../engine/audio.js';

/**
 * CompanionAndBountySystem (v0.29)
 * 1. Summonable 3D Companion ("Дух Света · Спутник"): follows hero, shoots light bolts at enemies,
 *    periodically heals hero (+20 HP) & drops short atmospheric quips!
 * 2. Tavern Bounty Board ("Доска Заказов"): 6 contracts across the 3 Kingdoms awarding Gold,
 *    Faction Authority (+15%) & rare crafting reagents!
 * 3. Sky-Ship Deck Defense ("Бой на палубе Фрегата Небес"): 3-wave aerial raid encounter!
 */
const BOUNTY_CONTRACTS = [
  { id: 'b_rus_wolves', faction: 'rus', title: '🐺 Охота на Вожака Волков', desc: 'Убей 5 врагов в лесах Руси', need: 5, gold: 180, rep: 15, res: 'herbs', resQty: 4 },
  { id: 'b_rus_imps', faction: 'rus', title: '🔥 Зачистка Разлома Шипунов', desc: 'Убей 8 врагов у Княжьего Форта', need: 8, gold: 260, rep: 15, res: 'iron_ore', resQty: 4 },
  { id: 'b_ice_stalker', faction: 'ice', title: '❄️ Ледяной Охотник Северограда', desc: 'Убей 6 врагов на землях II Королевства', need: 6, gold: 340, rep: 15, res: 'frost_crystal', resQty: 4 },
  { id: 'b_gold_pirates', faction: 'gold', title: '🏴‍☠️ Отпор Пиратам Солнцеграда', desc: 'Убей 7 врагов на землях III Королевства', need: 7, gold: 420, rep: 15, res: 'honey', resQty: 4 },
  { id: 'b_dragon_hunt', faction: 'pirates', title: '🐉 Контракт на Чешую Дракона', desc: 'Победи любого Древнего Дракона или Босса', need: 1, bossOnly: true, gold: 650, rep: 20, res: 'dragon_scale', resQty: 2 },
  { id: 'b_hell_purge', faction: 'god', title: '☁️ Испытание Небес: Очищение Разлома', desc: 'Убей 10 разорителей или боссов', need: 10, gold: 800, rep: 20, res: 'frost_crystal', resQty: 5 }
];

const COMPANION_QUIPS = [
  '✨ Дух Света: «Тьма сгущается впереди — держи посох наготове!»',
  '✨ Дух Света: «Я прикрою твою спину, потомок Первого Писца.»',
  '✨ Дух Света: «Чувствую силу Древних Драконов неподалёку…»',
  '✨ Дух Света: «Не забудь про Зелье Против Горения перед Адом!»'
];

export class CompanionAndBountySystem {
  constructor(game) {
    this.game = game;
    this.companionUnlocked = false;
    this.companionActive = false;
    this.companionGroup = null;
    this.companionPos = new THREE.Vector3(2, 2.2, 2);
    this.attackCd = 0;
    this.healCd = 0;
    this.quipTimer = 45;
    this.skyWave = 0;
    this.skyBattleActive = false;
    this.skyDeckCleared = false;
    this.bountyProgress = {};
    this.claimedBounties = new Set();
    this.mountUI();
  }

  getSaveState() {
    return {
      companionUnlocked: this.companionUnlocked,
      companionActive: this.companionActive,
      skyDeckCleared: this.skyDeckCleared,
      bountyProgress: { ...this.bountyProgress },
      claimedBounties: Array.from(this.claimedBounties)
    };
  }

  loadSaveState(st) {
    if (!st) return;
    this.companionUnlocked = Boolean(st.companionUnlocked);
    this.companionActive = Boolean(st.companionActive);
    this.skyDeckCleared = Boolean(st.skyDeckCleared);
    if (st.bountyProgress) this.bountyProgress = { ...st.bountyProgress };
    if (Array.isArray(st.claimedBounties)) this.claimedBounties = new Set(st.claimedBounties);
  }

  mountUI() {
    if (document.getElementById('v029-extra-bar')) return;
    const style = document.createElement('style');
    style.id = 'v029-extra-css';
    style.textContent = `
      #v029-extra-bar {
        position: fixed; bottom: 96px; right: 18px; z-index: 41;
        display: flex; flex-direction: column; gap: 6px; pointer-events: auto;
      }
      .v029-pill {
        background: rgba(14, 15, 26, 0.88); border: 1px solid rgba(255, 206, 102, 0.45);
        color: #ffe8ad; font-size: 11.5px; font-weight: 700; padding: 6px 11px;
        border-radius: 10px; cursor: pointer; font-family: system-ui, sans-serif;
        box-shadow: 0 4px 12px rgba(0,0,0,0.45); transition: transform 0.12s, border-color 0.15s;
        text-align: left; white-space: nowrap;
      }
      .v029-pill:hover { transform: translateX(-2px); border-color: #ffd166; }
      #bounty-modal {
        position: fixed; inset: 0; z-index: 92; display: none; align-items: center; justify-content: center;
        background: rgba(5, 6, 12, 0.78); backdrop-filter: blur(5px); font-family: system-ui, sans-serif;
      }
      #bounty-modal.open { display: flex; }
      .bounty-card {
        width: min(680px, 92vw); max-height: 82vh; overflow-y: auto;
        background: #121120; border: 1.5px solid rgba(255, 206, 102, 0.55);
        border-radius: 16px; padding: 22px; color: #f1f5f9;
        box-shadow: 0 20px 55px rgba(0,0,0,0.75);
      }
      .bounty-row {
        display: flex; justify-content: space-between; align-items: center; gap: 12px;
        padding: 12px 14px; border-radius: 10px; margin-bottom: 10px;
        background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.1);
      }
      .bounty-btn {
        background: linear-gradient(135deg, #f59e0b, #ea580c); color: #fff; border: none;
        padding: 7px 14px; border-radius: 8px; font-weight: 800; font-size: 12px; cursor: pointer;
      }
      .bounty-btn:disabled { opacity: 0.45; cursor: not-allowed; }
    `;
    document.head.appendChild(style);

    const bar = document.createElement('div');
    bar.id = 'v029-extra-bar';
    bar.style.display = 'none';
    bar.innerHTML = `
      <button class="v029-pill" id="btn-toggle-companion">✨ Спутник: ВКЛ</button>
      <button class="v029-pill" id="btn-open-bounty">📜 Доска Заказов</button>
      <button class="v029-pill" id="btn-sky-deck-battle">⛵ Бой на Фрегате</button>
    `;
    document.body.appendChild(bar);

    document.getElementById('btn-toggle-companion')?.addEventListener('click', () => this.toggleCompanion());
    document.getElementById('btn-open-bounty')?.addEventListener('click', () => this.openBountyBoard());
    document.getElementById('btn-sky-deck-battle')?.addEventListener('click', () => this.startSkyDeckBattle());

    const modal = document.createElement('div');
    modal.id = 'bounty-modal';
    modal.innerHTML = `
      <div class="bounty-card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
          <h2 style="margin:0;color:#ffd166;font-size:20px">📜 Доска Заказов Трёх Королевств</h2>
          <button id="bounty-close" class="bounty-btn" style="background:#334155">Закрыть</button>
        </div>
        <div id="bounty-list"></div>
      </div>
    `;
    document.body.appendChild(modal);
    document.getElementById('bounty-close')?.addEventListener('click', () => {
      modal.classList.remove('open');
      this.game.modalOpen = false;
    });
  }

  ensureCompanionMesh() {
    if (this.companionGroup || !this.game.scene) return;
    const g = new THREE.Group();
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.36, 1),
      new THREE.MeshBasicMaterial({ color: 0xfff0a8 })
    );
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.56, 0.04, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0x67e8f9 })
    );
    const light = new THREE.PointLight(0xffe999, 3.2, 11);
    g.add(core, ring, light);
    this.companionRing = ring;
    this.companionGroup = g;
    this.game.scene.add(g);
  }

  toggleCompanion() {
    if (!this.companionUnlocked) {
      this.game.showBanner?.('🔒 Дух Света пробудится после первого задания Отшельника / 2-го уровня!');
      return;
    }
    this.companionActive = !this.companionActive;
    if (this.companionGroup) this.companionGroup.visible = this.companionActive;
    const btn = document.getElementById('btn-toggle-companion');
    if (btn) btn.textContent = this.companionActive ? '✨ Спутник: ВКЛ' : '✨ Спутник: ВЫКЛ';
    this.game.showBanner?.(this.companionActive ? '✨ Дух Света призван рядом с тобой!' : '✨ Дух Света отправлен отдыхать.');
    this.game.saveGame?.();
  }

  onEnemyKilled(enemy) {
    for (const b of BOUNTY_CONTRACTS) {
      if (this.claimedBounties.has(b.id)) continue;
      if (b.bossOnly && !(enemy?.isBoss || enemy?.isDragon)) continue;
      this.bountyProgress[b.id] = Math.min(b.need, (this.bountyProgress[b.id] || 0) + 1);
      if (this.bountyProgress[b.id] === b.need) {
        this.game.showBanner?.(`📜 Контракт выполнен: ${b.title}! Открой «Доску Заказов» для награды!`);
      }
    }
    // Check Sky-Ship Deck Defense progress
    if (this.skyBattleActive && enemy?.isSkyRaider) {
      const rem = (this.game.enemies || []).filter((e) => e.alive && e.isSkyRaider).length;
      if (rem === 0) {
        if (this.skyWave < 3) {
          this.skyWave += 1;
          this.spawnSkyWave(this.skyWave);
        } else {
          this.skyBattleActive = false;
          this.skyDeckCleared = true;
          this.game.player.gold = (this.game.player.gold || 0) + 250;
          this.game.player.shards = (this.game.player.shards || 0) + 2;
          this.game.awardReputation?.('pirates', 15);
          sound.playQuestComplete();
          this.game.showBanner?.('⛵🏆 ПАЛУБА «ФРЕГАТА НЕБЕС» ЗАЩИЩЕНА! +250 🪙 · +2 Осколка 💎 · +15% Авторитета Пиратов!');
          this.game.saveGame?.();
        }
      }
    }
  }

  openBountyBoard() {
    const modal = document.getElementById('bounty-modal');
    const list = document.getElementById('bounty-list');
    if (!modal || !list) return;
    this.game.modalOpen = true;
    list.innerHTML = BOUNTY_CONTRACTS.map((b) => {
      const cur = this.bountyProgress[b.id] || 0;
      const done = cur >= b.need;
      const claimed = this.claimedBounties.has(b.id);
      return `
        <div class="bounty-row">
          <div>
            <div style="font-weight:800;color:#ffe6a7;font-size:14px">${b.title}</div>
            <div style="font-size:12px;color:#cbd5e1;margin-top:2px">${b.desc} · Прогресс: <b>${cur}/${b.need}</b></div>
            <div style="font-size:11.5px;color:#86efac;margin-top:3px">Награда: +${b.gold} 🪙 · +${b.rep}% Репутации · +${b.resQty} реагентов</div>
          </div>
          <button class="bounty-btn" data-claim="${b.id}" ${(!done || claimed) ? 'disabled' : ''}>
            ${claimed ? 'Получено ✓' : (done ? 'Забрать награду' : 'В процессе')}
          </button>
        </div>
      `;
    }).join('');

    list.querySelectorAll('[data-claim]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.claim;
        const b = BOUNTY_CONTRACTS.find((x) => x.id === id);
        if (!b || this.claimedBounties.has(id)) return;
        this.claimedBounties.add(id);
        this.game.player.gold = (this.game.player.gold || 0) + b.gold;
        this.game.addResource?.(b.res, b.resQty);
        this.game.awardReputation?.(b.faction, b.rep);
        sound.playCoinClink();
        this.game.showBanner?.(`📜 Награда за контракт получена: +${b.gold} 🪙 и +${b.rep}% Репутации!`);
        this.openBountyBoard();
      });
    });

    modal.classList.add('open');
  }

  /**
   * Sky-Ship Deck Defense Encounter (3 waves of winged raiders!)
   */
  startSkyDeckBattle() {
    if (this.game.activeDungeon || !(this.game.progress.shipStep>=5)) return this.game.showBanner('Бой доступен после постройки корабля вне подземелий');
    if (this.skyBattleActive) {
      return this.game.showBanner?.('⛵ Бой на палубе «Фрегата Небес» уже идёт! Отбей налётчиков!');
    }
    this.skyBattleActive = true;
    this.skyWave = 1;
    this.game.showBanner?.('⛵⚔️ НАЛЁТ НА «ФРЕГАТ НЕБЕС»! Волна 1/3 — Крылатые Шипуны атакуют палубу!');
    this.spawnSkyWave(1);
  }

  spawnSkyWave(wave) {
    const p = this.game.player?.pos;
    if (!p || !this.game.models) return;
    const count = 2 + wave;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const sx = p.x + Math.cos(a) * 11;
      const sz = p.z + Math.sin(a) * 11;
      const sy = p.y;
      const model = this.game.createSkyRaiderModel?.() || null;
      if (!model) continue;
      model.root.position.set(sx, sy, sz);
      this.game.scene.add(model.root);
      this.game.registerEnemy({
        id: `sky_raider_${wave}_${i}_${Date.now()}`,
        name: wave === 3 && i === 0 ? '🔥 Капитан Крылатых Шипунов' : '🦇 Небесный Налётчик',
        level: 10 + wave * 3,
        maxHp: 190 + wave * 95,
        hp: 190 + wave * 95,
        damage: 18 + wave * 6,
        speed: 5.2,
        aggroRange: 30,
        attackRange: 3.2,
        attackCooldown: 1.5,
        xp: 120 + wave * 45,
        goldMin: 40,
        goldMax: 75,
        isBoss: wave === 3 && i === 0,
        isSkyRaider: true,
        model,
        pos: new THREE.Vector3(sx, sy, sz),
        home: new THREE.Vector3(sx, sy, sz),
        alive: true,
        stunTimer: 0,
        attackTimer: 1.2,
        hitFlash: 0,
        respawnTimer: 99999
      });
    }
    this.game.showBanner?.(`⛵ ВОЛНА ${wave}/3: Небесные налётчики высадились вокруг тебя!`);
  }

  update(dt, time) {
    const bar = document.getElementById('v029-extra-bar');
    if (bar) bar.style.display = this.game.started ? 'flex' : 'none';
    if (!this.game.started || !this.game.player?.pos) return;

    // Story-bind Companion unlock: awakens after Hermit's first step or reaching Level 2!
    if (!this.companionUnlocked && ((this.game.storyIndex || 0) >= 1 || this.game.progress?.spiritResolved || (this.game.player.level || 1) >= 2)) {
      this.companionUnlocked = true;
      this.companionActive = true;
      this.game.showBanner?.('✨ ДУХ СВЕТА ПРОБУДИЛСЯ! Теперь он летает рядом, бьёт врагов и лечит тебя!');
    }
    const cBtn = document.getElementById('btn-toggle-companion');
    if (cBtn) {
      cBtn.textContent = !this.companionUnlocked
        ? '✨ Спутник [🔒 Ур.2]'
        : (this.companionActive ? '✨ Спутник: ВКЛ' : '✨ Спутник: ВЫКЛ');
    }
    // Live Ready Bounty Count Badge!
    const readyCount = BOUNTY_CONTRACTS.filter((b) => !this.claimedBounties.has(b.id) && (this.bountyProgress[b.id] || 0) >= b.need).length;
    const bBtn = document.getElementById('btn-open-bounty');
    if (bBtn) {
      bBtn.textContent = readyCount > 0 ? `📜 Доска Заказов (${readyCount}!)` : '📜 Доска Заказов';
      bBtn.style.borderColor = readyCount > 0 ? '#4ade80' : 'rgba(255, 206, 102, 0.45)';
    }

    this.ensureCompanionMesh();
    if (!this.companionUnlocked || !this.companionActive || !this.companionGroup) {
      if (this.companionGroup) this.companionGroup.visible = false;
      return;
    }
    this.companionGroup.visible = true;

    const p = this.game.player.pos;
    const targetPos = new THREE.Vector3(
      p.x + Math.cos(time * 1.1) * 2.1,
      p.y + 2.4 + Math.sin(time * 2.6) * 0.28,
      p.z + Math.sin(time * 1.1) * 2.1
    );
    this.companionPos.lerp(targetPos, Math.min(1, dt * 4.5));
    this.companionGroup.position.copy(this.companionPos);
    if (this.companionRing) {
      this.companionRing.rotation.x = time * 2.4;
      this.companionRing.rotation.y = time * 1.8;
    }

    // Companion auto-attack nearest enemy within 16m
    this.attackCd = Math.max(0, this.attackCd - dt);
    if (this.attackCd <= 0) {
      const valid=e=>e?.alive && !e.untouchable && e.pos.distanceTo(p)<16;
      const enemy=valid(this.game.selectedTarget) ? this.game.selectedTarget :
        this.game.enemies.filter(valid).sort((a,b)=>a.pos.distanceToSquared(p)-b.pos.distanceToSquared(p))[0];
      if (enemy) {
        this.attackCd = 2.4;
        this.game.spawnBurst(enemy.pos,0xffe999,8);
        this.game.damageEnemy(enemy,16+this.game.player.level*3+6*Math.min(5,Math.floor(this.game.legacy.bond/12)),false,'companion');
      }
    }

    // Companion periodic heal when hero < 75% HP
    this.healCd = Math.max(0, this.healCd - dt);
    if (this.healCd <= 0 && !this.game.player.dead && this.game.player.hp < this.game.player.maxHp * 0.75) {
      this.healCd = 14.0;
      const heal = 22+4*Math.min(5,Math.floor(this.game.legacy.bond/12)) + (this.game.player.level || 1) * 2;
      this.game.player.hp = Math.min(this.game.player.maxHp, this.game.player.hp + heal);
      this.game.spawnFloatingText?.(p.clone().add(new THREE.Vector3(0, 2.3, 0)), `✨ +${heal} HP (Спутник)`, 'heal');
    }

    // Occasional atmospheric quip
    this.quipTimer -= dt;
    if (this.quipTimer <= 0) {
      this.quipTimer = 75;
      const q = COMPANION_QUIPS[Math.floor(Math.random() * COMPANION_QUIPS.length)];
      this.game.showBanner?.(q);
    }
  }
}
