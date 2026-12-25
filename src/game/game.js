import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  SKILLS,
  BIBLE_PAGES,
  QUESTS,
  ITEMS,
  ENEMY_TEMPLATES,
  WORLD_LOCATIONS,
  DIALOGUES
} from '../data/gameData.js';
import { sound } from '../engine/audio.js';
import { createStylizedTextures } from '../engine/textures.js';
import { loadAllModels } from '../engine/assetLoader.js';
import { buildWorld, getTerrainHeight } from '../world/worldBuilder.js';
import {
  createHeroModel,
  createHermitModel,
  createBlacksmithModel,
  createSpiritModel,
  createEnemyModel
} from '../entities/models.js';

class BroakDangerSoulGame {
  constructor() {
    this.container = document.getElementById('game-container');
    this.ready = false;
    this.started = false;
    this.modalOpen = false;
    this.clock = new THREE.Clock();
    this.elapsed = 0;

    this.keys = {};
    this.isOrbiting = false;
    this.lastMouse = { x: 0, y: 0 };
    this.camYaw = Math.PI;
    this.camPitch = 0.36;
    this.camDistance = 10.5;
    this.shakeTimer = 0;

    this.player = {
      pos: new THREE.Vector3(0, getTerrainHeight(0, 17), 17),
      velY: 0,
      onGround: true,
      yaw: Math.PI,
      hp: 160,
      baseMaxHp: 140,
      maxHp: 160,
      curse: 0,
      level: 1,
      xp: 0,
      xpToNext: 95,
      gold: 30,
      potions: 3,
      potionCooldown: 0,
      moralPath: null,
      collectedPages: new Set(), // 1..7 Bible Pages restoring the Hero's Split Soul!
      equipped: {
        weapon: 'temple_staff',
        stigma: 'birch_amulet',
        relic: 'novice_robe'
      },
      inventory: ['temple_staff', 'birch_amulet', 'novice_robe'],
      dashTimer: 0,
      dashCooldown: 0,
      dashDir: new THREE.Vector3(),
      invulnTimer: 0,
      attackAnimTimer: 0,
      wingsTimer: 0,
      skillCooldowns: SKILLS.map(() => 0),
      fireChainTimer: 0,
      lightChainTimer: 0,
      dead: false
    };

    // Multi-quest progress tracking (6 parallel quests!)
    this.progress = {
      talkedHermit: false,
      impsKilled: 0,
      wolvesKilled: 0,
      wolfLeaderKilled: false,
      chestsOpened: 0,
      spiritResolved: false,
      eliteKnightKilled: false,
      bossDefeated: false,
      finaleDone: false,
      completedQuests: new Set()
    };

    this.enemies = [];
    this.selectedTarget = null;
    this.vfxList = [];
    this.telegraphs = [];
    this.emberTimer = 0;

    this.initRendererAndComposer();
    this.initUI();
    this.initEvents();
    this.bootstrap();
  }

  // Live RPG stats: Level + Equipped Gear + Collected Bible Pages (+10 HP & +3 DMG each!)
  getHeroStats() {
    const eq = [
      ITEMS[this.player.equipped.weapon],
      ITEMS[this.player.equipped.stigma],
      ITEMS[this.player.equipped.relic]
    ].filter(Boolean);

    const pagesCount = this.player.collectedPages.size;
    let bonusDamage = pagesCount * 3;
    let bonusHp = pagesCount * 10;
    let crit = 0.18;
    let defense = this.player.moralPath === 'light' ? 0.30 : 0.0;
    let lifesteal = 0;
    let speed = 8.8;

    eq.forEach((item) => {
      if (!item.stats) return;
      bonusDamage += item.stats.damage || 0;
      bonusHp += item.stats.maxHp || 0;
      crit += item.stats.crit || 0;
      defense += item.stats.defense || 0;
      lifesteal += item.stats.lifesteal || 0;
      speed += item.stats.speed || 0;
    });

    const maxHp = this.player.baseMaxHp + (this.player.level - 1) * 32 + bonusHp;
    this.player.maxHp = maxHp;
    if (this.player.hp > maxHp) this.player.hp = maxHp;

    return {
      bonusDamage,
      maxHp,
      crit: Math.min(0.75, crit),
      defense: Math.min(0.65, defense),
      lifesteal,
      speed: speed + (this.player.wingsTimer > 0 ? 3.2 : 0)
    };
  }

  initRendererAndComposer() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.2, 380);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.container.appendChild(this.renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.58;
    pmrem.dispose();

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.52, 0.48, 0.76);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    this.textures = createStylizedTextures();
    this.raycaster = new THREE.Raycaster();
  }

  async bootstrap() {
    const startBtn = document.getElementById('btn-start');
    this.models = await loadAllModels((done, total) => {
      startBtn.textContent = `Загрузка 3D-мира (${done}/${total})…`;
    });
    this.world = buildWorld(this.scene, this.textures, this.models);
    this.initEntities();
    this.getHeroStats();
    this.player.hp = this.player.maxHp;
    this.ready = true;
    this.updateQuestTrackerUI();

    startBtn.disabled = false;
    startBtn.textContent = 'Начать приключение';
    this.animate();
  }

  initEntities() {
    this.hero = createHeroModel(this.models);
    this.hero.root.position.copy(this.player.pos);
    this.hero.root.rotation.y = this.player.yaw;
    this.scene.add(this.hero.root);

    this.targetRing = new THREE.Mesh(
      new THREE.RingGeometry(1.08, 1.36, 32),
      new THREE.MeshBasicMaterial({ color: 0xff3b2f, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
    );
    this.targetRing.rotation.x = -Math.PI / 2;
    this.targetRing.visible = false;
    this.scene.add(this.targetRing);

    // NPC 1: Hermit Mentor
    const hx = WORLD_LOCATIONS.hermitHut.x - 1.5;
    const hz = WORLD_LOCATIONS.hermitHut.z + 0.5;
    this.hermit = createHermitModel(this.models);
    this.hermit.root.position.set(hx, getTerrainHeight(hx, hz), hz);
    this.hermit.root.rotation.y = 0.25;
    this.scene.add(this.hermit.root);

    // NPC 2: Brother Seraphim at Abandoned Chapel (South-East)
    const cx = WORLD_LOCATIONS.chapel.x - 2.4;
    const cz = WORLD_LOCATIONS.chapel.z + 2.2;
    this.seraphim = createHermitModel(this.models);
    this.seraphim.root.position.set(cx, getTerrainHeight(cx, cz), cz);
    this.seraphim.root.rotation.y = -0.8;
    this.scene.add(this.seraphim.root);

    // NPC 3: Blacksmith Dobrynya at Forgotten Outpost (West)
    const ox = WORLD_LOCATIONS.outpost.x;
    const oz = WORLD_LOCATIONS.outpost.z;
    this.blacksmith = createBlacksmithModel(this.models);
    this.blacksmith.root.position.set(ox, getTerrainHeight(ox, oz), oz);
    this.blacksmith.root.rotation.y = 0.65;
    this.scene.add(this.blacksmith.root);

    // NPC 4: Captive Forest Spirit at Ancient Shrine (East)
    const sx = WORLD_LOCATIONS.ancientShrine.x;
    const sz = WORLD_LOCATIONS.ancientShrine.z;
    this.spirit = createSpiritModel();
    this.spirit.root.position.set(sx, getTerrainHeight(sx, sz), sz);
    this.scene.add(this.spirit.root);

    this.spawnEnemies();
  }

  spawnEnemies() {
    this.enemies.forEach((e) => this.scene.remove(e.model.root));
    this.enemies = [];

    const spawns = [
      // Forest Clearing (Lv 1 Imps)
      { type: 'imp', x: -6, z: 2 },
      { type: 'imp', x: 5, z: -2 },
      { type: 'imp', x: -3, z: -10 },
      { type: 'imp', x: 10, z: -8 },
      { type: 'imp', x: 18, z: 10 },
      // Mid-forest & Wolf's Den (Lv 2 Marauders + Lv 3 Leader)
      { type: 'wolf', x: -12, z: -22 },
      { type: 'wolf', x: 14, z: -28 },
      { type: 'wolf', x: 32, z: -36 },
      { type: 'wolf', x: 44, z: -38 },
      { type: 'wolf_leader', x: WORLD_LOCATIONS.wolfDen.x, z: WORLD_LOCATIONS.wolfDen.z },
      // Old Pogost (Lv 4 Elite Knight)
      { type: 'elite_knight', x: WORLD_LOCATIONS.oldPogost.x, z: WORLD_LOCATIONS.oldPogost.z },
      // Sanctuary of the Rift (Lv 5 Final Boss)
      { type: 'boss_serpent', x: WORLD_LOCATIONS.bossArena.x, z: WORLD_LOCATIONS.bossArena.z - 4 }
    ];

    spawns.forEach((sp, idx) => {
      const tpl = ENEMY_TEMPLATES[sp.type];
      const model = createEnemyModel(sp.type, this.models, tpl.modelKey || sp.type);
      const y = getTerrainHeight(sp.x, sp.z);
      model.root.position.set(sp.x, y, sp.z);
      this.scene.add(model.root);

      this.enemies.push({
        uid: idx,
        ...tpl,
        hp: tpl.maxHp,
        home: new THREE.Vector3(sp.x, y, sp.z),
        pos: new THREE.Vector3(sp.x, y, sp.z),
        model,
        alive: true,
        respawnTimer: 0,
        attackTimer: 0.6,
        stunTimer: 0,
        hitFlash: 0,
        phase: 1,
        specialTimer: 4.5,
        casting: null
      });
    });
  }

  initUI() {
    this.ui = {
      titleScreen: document.getElementById('title-screen'),
      hud: document.getElementById('hud'),
      playerLevel: document.getElementById('player-level'),
      playerHpBar: document.getElementById('player-hp-bar'),
      playerHpText: document.getElementById('player-hp-text'),
      playerCurseBar: document.getElementById('player-curse-bar'),
      playerCurseText: document.getElementById('player-curse-text'),
      playerXpBar: document.getElementById('player-xp-bar'),
      pagesCount: document.getElementById('pages-count'),
      trackerPages: document.getElementById('tracker-pages'),
      goldCount: document.getElementById('gold-count'),
      potionCount: document.getElementById('potion-count'),
      potionSlotCount: document.getElementById('potion-slot-count'),
      moralBadge: document.getElementById('moral-badge'),
      targetFrame: document.getElementById('target-frame'),
      targetName: document.getElementById('target-name'),
      targetLevel: document.getElementById('target-level'),
      targetHpBar: document.getElementById('target-hp-bar'),
      targetHpText: document.getElementById('target-hp-text'),
      bossCastWrap: document.getElementById('boss-cast-wrap'),
      bossCastBar: document.getElementById('boss-cast-bar'),
      bossCastText: document.getElementById('boss-cast-text'),
      zoneName: document.getElementById('zone-name'),
      questTrackerList: document.getElementById('quest-tracker-list'),
      bannerToast: document.getElementById('banner-toast'),
      interactPrompt: document.getElementById('interact-prompt'),
      interactLabel: document.getElementById('interact-label'),
      chainHint: document.getElementById('chain-hint'),
      floatingLayer: document.getElementById('floating-text-layer'),
      minimapCtx: document.getElementById('minimap-canvas').getContext('2d'),
      dialogueModal: document.getElementById('dialogue-modal'),
      dialogueAvatar: document.getElementById('dialogue-avatar'),
      dialogueSpeaker: document.getElementById('dialogue-speaker'),
      dialogueRole: document.getElementById('dialogue-role'),
      dialogueText: document.getElementById('dialogue-text'),
      dialogueChoices: document.getElementById('dialogue-choices'),
      journalModal: document.getElementById('journal-modal'),
      journalQuestsList: document.getElementById('journal-quests-list'),
      journalPagesList: document.getElementById('journal-pages-list'),
      inventoryModal: document.getElementById('inventory-modal'),
      equippedSlots: document.getElementById('equipped-slots'),
      heroStatsBox: document.getElementById('hero-stats-box'),
      backpackList: document.getElementById('backpack-list'),
      shopModal: document.getElementById('shop-modal'),
      shopGold: document.getElementById('shop-gold'),
      shopList: document.getElementById('shop-list'),
      finaleModal: document.getElementById('finale-modal'),
      finaleText: document.getElementById('finale-text'),
      finaleSummary: document.getElementById('finale-summary'),
      deathModal: document.getElementById('death-modal'),
      skillSlots: Array.from(document.querySelectorAll('.skill-slot[data-skill]')),
      potionSlot: document.getElementById('potion-slot'),
      dashSlot: document.getElementById('dash-slot')
    };
  }

  initEvents() {
    document.getElementById('btn-start').addEventListener('click', () => {
      if (!this.ready) return;
      sound.init();
      this.started = true;
      this.ui.titleScreen.classList.add('hidden');
      this.ui.hud.classList.remove('hidden');
      this.showBanner('Глава I: Поговорите с Отшельником [E] и соберите 7 Страниц Библии!');
    });

    document.getElementById('btn-open-journal').addEventListener('click', () => this.toggleJournal());
    document.getElementById('btn-close-journal').addEventListener('click', () => this.toggleJournal(false));
    document.getElementById('btn-open-inv').addEventListener('click', () => this.toggleInventory());
    document.getElementById('btn-close-inv').addEventListener('click', () => this.toggleInventory(false));
    document.getElementById('btn-close-shop').addEventListener('click', () => {
      this.ui.shopModal.classList.add('hidden');
      this.modalOpen = false;
    });

    document.getElementById('btn-respawn').addEventListener('click', () => this.respawnPlayer());
    document.getElementById('btn-continue-world').addEventListener('click', () => {
      this.ui.finaleModal.classList.add('hidden');
      this.modalOpen = false;
    });
    document.getElementById('btn-restart').addEventListener('click', () => window.location.reload());

    this.ui.skillSlots.forEach((slot) => {
      slot.addEventListener('click', () => this.useSkill(Number(slot.dataset.skill)));
    });
    this.ui.potionSlot.addEventListener('click', () => this.usePotion());
    this.ui.dashSlot.addEventListener('click', () => this.triggerDash());

    window.addEventListener('resize', () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      this.composer.setSize(w, h);
    });

    window.addEventListener('keydown', (e) => {
      const code = e.code;
      this.keys[code] = true;

      if (!this.started || this.player.dead) return;
      if (code === 'KeyJ') {
        this.toggleJournal();
        return;
      }
      if (code === 'KeyI') {
        this.toggleInventory();
        return;
      }
      if (code === 'Escape' && this.modalOpen) {
        this.ui.inventoryModal.classList.add('hidden');
        this.ui.journalModal.classList.add('hidden');
        this.ui.shopModal.classList.add('hidden');
        this.modalOpen = false;
        return;
      }
      if (this.modalOpen) return;

      if (code === 'Tab') {
        e.preventDefault();
        this.cycleTarget();
      } else if (code === 'KeyE') this.tryInteract();
      else if (code === 'KeyF') this.usePotion();
      else if (code === 'ShiftLeft' || code === 'ShiftRight') this.triggerDash();
      else if (code === 'Digit1') this.useSkill(0);
      else if (code === 'Digit2') this.useSkill(1);
      else if (code === 'Digit3') this.useSkill(2);
      else if (code === 'Digit4') this.useSkill(3);
      else if (code === 'Digit5') this.useSkill(4);
      else if (code === 'Digit6') this.useSkill(5);
      else if (code === 'Digit7') this.useSkill(6);
      else if (code === 'KeyM') {
        const muted = sound.toggleMute();
        this.showBanner(muted ? '🔇 Звук выключен' : '🔊 Звук включён');
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });

    const dom = this.renderer.domElement;
    dom.addEventListener('contextmenu', (e) => e.preventDefault());
    dom.addEventListener('mousedown', (e) => {
      if (!this.started || this.modalOpen) return;
      sound.init();
      if (e.button === 2) {
        this.isOrbiting = true;
        this.lastMouse = { x: e.clientX, y: e.clientY };
      } else if (e.button === 0) {
        this.handleWorldClick(e);
      }
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button === 2) this.isOrbiting = false;
    });
    window.addEventListener('mousemove', (e) => {
      if (!this.isOrbiting) return;
      const dx = e.clientX - this.lastMouse.x;
      const dy = e.clientY - this.lastMouse.y;
      this.lastMouse = { x: e.clientX, y: e.clientY };
      this.camYaw -= dx * 0.0065;
      this.camPitch = Math.max(0.12, Math.min(1.15, this.camPitch + dy * 0.0055));
    });
    dom.addEventListener('wheel', (e) => {
      if (!this.started || this.modalOpen) return;
      this.camDistance = Math.max(5.5, Math.min(20, this.camDistance + e.deltaY * 0.01));
    }, { passive: true });
  }

  // ===== BIBLE PAGES & MULTI-QUEST SYSTEM =====
  collectBiblePage(pageId) {
    if (this.player.collectedPages.has(pageId)) return;
    this.player.collectedPages.add(pageId);
    const page = BIBLE_PAGES.find((p) => p.id === pageId);
    this.getHeroStats();
    this.player.hp = Math.min(this.player.maxHp, this.player.hp + 25);
    sound.playQuestComplete();
    this.spawnBurst(this.player.pos.clone().add(new THREE.Vector3(0, 1.8, 0)), 0xfff099, 36);
    this.showBanner(`📜 ОБРЕТЕНА ${page.title}! (+10 HP, +3 урона · Душа: ${this.player.collectedPages.size}/7)`);
    this.updateQuestTrackerUI();
  }

  completeQuest(questId) {
    if (this.progress.completedQuests.has(questId)) return;
    this.progress.completedQuests.add(questId);
    const q = QUESTS.find((item) => item.id === questId);
    if (!q) return;
    if (q.rewardGold) this.player.gold += q.rewardGold;
    if (q.rewardXp) this.gainXp(q.rewardXp);
    if (q.rewardPage) this.collectBiblePage(q.rewardPage);
    if (questId === 'q_dobrynya_chests') this.player.potions += 2;
    this.updateQuestTrackerUI();
  }

  checkQuestCompletions() {
    if (!this.progress.completedQuests.has('q_chapel_imps') && this.player.collectedPages.has(1) && this.progress.impsKilled >= 3) {
      this.completeQuest('q_chapel_imps');
    }
    if (!this.progress.completedQuests.has('q_wolf_den') && this.progress.wolvesKilled >= 3 && this.progress.wolfLeaderKilled) {
      this.completeQuest('q_wolf_den');
    }
    if (!this.progress.completedQuests.has('q_dobrynya_chests') && this.progress.chestsOpened >= 2) {
      this.completeQuest('q_dobrynya_chests');
    }
    if (!this.progress.completedQuests.has('q_spirit_choice') && this.progress.spiritResolved) {
      this.completeQuest('q_spirit_choice');
    }
    if (!this.progress.completedQuests.has('q_pogost_knight') && this.progress.eliteKnightKilled) {
      this.completeQuest('q_pogost_knight');
    }
    if (!this.progress.completedQuests.has('q_final_boss') && this.progress.bossDefeated) {
      this.completeQuest('q_final_boss');
    }
  }

  getQuestLineStatus(q) {
    const done = this.progress.completedQuests.has(q.id);
    if (done) return `✓ ${q.title}`;
    if (q.id === 'q_chapel_imps') {
      return `${q.title}: Стр.I (${this.player.collectedPages.has(1) ? 1 : 0}/1), Бесы (${Math.min(3, this.progress.impsKilled)}/3)`;
    }
    if (q.id === 'q_wolf_den') {
      return `${q.title}: Разбойники (${Math.min(3, this.progress.wolvesKilled)}/3), Вожак (${this.progress.wolfLeaderKilled ? 1 : 0}/1)`;
    }
    if (q.id === 'q_dobrynya_chests') {
      return `${q.title}: Сундуки (${Math.min(2, this.progress.chestsOpened)}/2)`;
    }
    return q.title;
  }

  updateQuestTrackerUI() {
    if (!this.ui || !this.ui.questTrackerList) return;
    this.ui.pagesCount.textContent = `${this.player.collectedPages.size} / 7`;
    this.ui.trackerPages.textContent = `${this.player.collectedPages.size}/7`;
    this.ui.questTrackerList.innerHTML = '';

    // Show up to 4 active quests + completed count
    const sorted = [...QUESTS].sort((a, b) => {
      const da = this.progress.completedQuests.has(a.id) ? 1 : 0;
      const db = this.progress.completedQuests.has(b.id) ? 1 : 0;
      return da - db;
    });
    sorted.slice(0, 4).forEach((q) => {
      const div = document.createElement('div');
      const done = this.progress.completedQuests.has(q.id);
      div.className = `qt-item ${done ? 'done' : ''}`;
      div.textContent = this.getQuestLineStatus(q);
      this.ui.questTrackerList.appendChild(div);
    });
  }

  toggleJournal(forceState) {
    const isHidden = this.ui.journalModal.classList.contains('hidden');
    const shouldOpen = forceState !== undefined ? forceState : isHidden;
    if (shouldOpen) {
      this.ui.inventoryModal.classList.add('hidden');
      this.ui.shopModal.classList.add('hidden');
      this.renderJournalUI();
      this.ui.journalModal.classList.remove('hidden');
      this.modalOpen = true;
    } else {
      this.ui.journalModal.classList.add('hidden');
      this.modalOpen = false;
    }
  }

  renderJournalUI() {
    this.ui.journalQuestsList.innerHTML = '';
    QUESTS.forEach((q) => {
      const done = this.progress.completedQuests.has(q.id);
      const card = document.createElement('div');
      card.className = `item-card ${done ? 'rarity-rare' : 'rarity-legendary'}`;
      card.innerHTML = `
        <div class="item-icon">${done ? '✅' : '📜'}</div>
        <div class="item-info">
          <div class="item-name">${this.getQuestLineStatus(q)}</div>
          <div class="item-meta"><b>${q.giver}</b> · ${q.desc}<br><span style="color:#ffd875">Награда: ${q.rewardText}</span></div>
        </div>
      `;
      this.ui.journalQuestsList.appendChild(card);
    });

    this.ui.journalPagesList.innerHTML = '';
    BIBLE_PAGES.forEach((p) => {
      const found = this.player.collectedPages.has(p.id);
      const card = document.createElement('div');
      card.className = `item-card ${found ? 'rarity-legendary' : 'rarity-common'}`;
      card.style.opacity = found ? '1' : '0.55';
      card.innerHTML = `
        <div class="item-icon">${found ? '✨' : '🔒'}</div>
        <div class="item-info">
          <div class="item-name">${p.title}</div>
          <div class="item-meta">${found ? p.excerpt : `<i>Не найдена — ${p.source}</i>`}</div>
        </div>
      `;
      this.ui.journalPagesList.appendChild(card);
    });
  }

  toggleInventory(forceState) {
    const isHidden = this.ui.inventoryModal.classList.contains('hidden');
    const shouldOpen = forceState !== undefined ? forceState : isHidden;
    if (shouldOpen) {
      this.ui.journalModal.classList.add('hidden');
      this.ui.shopModal.classList.add('hidden');
      this.renderInventoryUI();
      this.ui.inventoryModal.classList.remove('hidden');
      this.modalOpen = true;
    } else {
      this.ui.inventoryModal.classList.add('hidden');
      this.modalOpen = false;
    }
  }

  renderInventoryUI() {
    const stats = this.getHeroStats();
    const slotNames = { weapon: 'Оружие', stigma: 'Стигма / Оберег', relic: 'Реликвия / Плащ' };
    this.ui.equippedSlots.innerHTML = '';
    ['weapon', 'stigma', 'relic'].forEach((slotKey) => {
      const item = ITEMS[this.player.equipped[slotKey]];
      const div = document.createElement('div');
      div.className = `item-card rarity-${item.rarity}`;
      div.innerHTML = `
        <div class="item-icon">${item.icon}</div>
        <div class="item-info">
          <div class="item-name">${item.name}</div>
          <div class="item-meta">${slotNames[slotKey]} · ${item.desc}</div>
        </div>
      `;
      this.ui.equippedSlots.appendChild(div);
    });

    this.ui.heroStatsBox.innerHTML = `
      <b>Бонус урона:</b> +${stats.bonusDamage} (в т.ч. +${this.player.collectedPages.size * 3} от Страниц Библии)<br>
      <b>Макс. здоровье:</b> ${stats.maxHp} HP<br>
      <b>Шанс крита:</b> ${Math.round(stats.crit * 100)}% · <b>Защита:</b> ${Math.round(stats.defense * 100)}%<br>
      <b>Вампиризм:</b> ${Math.round(stats.lifesteal * 100)}% · <b>Скорость:</b> ${stats.speed.toFixed(1)}
    `;

    this.ui.backpackList.innerHTML = '';
    this.player.inventory.forEach((itemId) => {
      const item = ITEMS[itemId];
      if (!item) return;
      const isEq = this.player.equipped[item.slot] === itemId;
      const div = document.createElement('div');
      div.className = `item-card rarity-${item.rarity}`;
      div.innerHTML = `
        <div class="item-icon">${item.icon}</div>
        <div class="item-info">
          <div class="item-name">${item.name} ${isEq ? '<span style="color:#7cff9e">(Надето)</span>' : ''}</div>
          <div class="item-meta">${item.desc}</div>
        </div>
      `;
      div.addEventListener('click', () => {
        if (isEq) return;
        this.equipItem(itemId);
        this.renderInventoryUI();
      });
      this.ui.backpackList.appendChild(div);
    });
  }

  equipItem(itemId) {
    const item = ITEMS[itemId];
    if (!item) return;
    this.player.equipped[item.slot] = itemId;
    if (item.slot === 'weapon' && item.visual) this.hero.setWeaponVisual(item.visual);
    this.getHeroStats();
    sound.playHeal();
    this.showBanner(`✦ Экипировано: ${item.name}!`);
  }

  openShop() {
    this.modalOpen = true;
    this.ui.shopGold.textContent = String(this.player.gold);
    this.ui.shopList.innerHTML = '';

    const potCard = document.createElement('div');
    potCard.className = 'item-card rarity-common';
    potCard.innerHTML = `
      <div class="item-icon">🧪</div>
      <div class="item-info">
        <div class="item-name">Зелье Исцеления (+75 HP)</div>
        <div class="item-meta">Цена: <b>25 🪙</b> · У вас: ${this.player.potions}</div>
      </div>
    `;
    potCard.addEventListener('click', () => {
      if (this.player.gold < 25) return this.showBanner('Недостаточно золота!');
      this.player.gold -= 25;
      this.player.potions += 1;
      sound.playQuestComplete();
      this.openShop();
    });
    this.ui.shopList.appendChild(potCard);

    Object.values(ITEMS)
      .filter((it) => it.price > 0)
      .forEach((item) => {
        const owned = this.player.inventory.includes(item.id);
        const card = document.createElement('div');
        card.className = `item-card rarity-${item.rarity}`;
        card.innerHTML = `
          <div class="item-icon">${item.icon}</div>
          <div class="item-info">
            <div class="item-name">${item.name}</div>
            <div class="item-meta">${owned ? '<b style="color:#7cff9e">Уже в рюкзаке</b>' : `Цена: <b>${item.price} 🪙</b>`} · ${item.desc}</div>
          </div>
        `;
        card.addEventListener('click', () => {
          if (owned) return;
          if (this.player.gold < item.price) return this.showBanner(`Нужно ${item.price} золота!`);
          this.player.gold -= item.price;
          this.player.inventory.push(item.id);
          this.equipItem(item.id);
          sound.playQuestComplete();
          this.openShop();
        });
        this.ui.shopList.appendChild(card);
      });

    this.ui.shopModal.classList.remove('hidden');
  }

  usePotion() {
    if (this.player.potions <= 0 || this.player.potionCooldown > 0 || this.player.dead) return;
    if (this.player.hp >= this.player.maxHp) return;
    this.player.potions -= 1;
    this.player.potionCooldown = 4.0;
    this.player.hp = Math.min(this.player.maxHp, this.player.hp + 75);
    sound.playHeal();
    this.spawnBurst(this.player.pos.clone().add(new THREE.Vector3(0, 1.3, 0)), 0x66ff99, 18);
    this.spawnFloatingText(this.player.pos, '+75 HP', 'heal');
  }

  handleWorldClick(e) {
    const mouse = new THREE.Vector2((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    this.raycaster.setFromCamera(mouse, this.camera);

    if (this.raycaster.intersectObject(this.hermit.root, true).length > 0 && this.player.pos.distanceTo(this.hermit.root.position) < 9) {
      this.openHermitDialogue();
      return;
    }
    if (this.raycaster.intersectObject(this.seraphim.root, true).length > 0 && this.player.pos.distanceTo(this.seraphim.root.position) < 9) {
      this.openDialogue('seraphim_quest');
      return;
    }
    if (this.raycaster.intersectObject(this.blacksmith.root, true).length > 0 && this.player.pos.distanceTo(this.blacksmith.root.position) < 9) {
      this.openShop();
      return;
    }
    if (!this.progress.spiritResolved && this.raycaster.intersectObject(this.spirit.root, true).length > 0 && this.player.pos.distanceTo(this.spirit.root.position) < 10) {
      this.openDialogue('spirit_choice');
      return;
    }

    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;
      if (this.raycaster.intersectObject(enemy.model.root, true).length > 0) {
        this.selectedTarget = enemy;
        return;
      }
    }
  }

  cycleTarget() {
    const alive = this.enemies
      .filter((e) => e.alive && e.pos.distanceTo(this.player.pos) < 32)
      .sort((a, b) => a.pos.distanceTo(this.player.pos) - b.pos.distanceTo(this.player.pos));
    if (alive.length === 0) {
      this.selectedTarget = null;
      return;
    }
    const curIdx = alive.indexOf(this.selectedTarget);
    this.selectedTarget = alive[(curIdx + 1) % alive.length];
  }

  tryInteract() {
    if (this.player.pos.distanceTo(this.hermit.root.position) < 6.5) return this.openHermitDialogue();
    if (this.player.pos.distanceTo(this.seraphim.root.position) < 6.5) return this.openDialogue('seraphim_quest');
    if (this.player.pos.distanceTo(this.blacksmith.root.position) < 7.0) return this.openShop();
    if (!this.progress.spiritResolved && this.player.pos.distanceTo(this.spirit.root.position) < 7.5) {
      return this.openDialogue('spirit_choice');
    }

    // Collectible Bible Page I on Chapel Altar
    const p1 = this.world.chapelPagePickup;
    if (p1 && !p1.collected && this.player.pos.distanceTo(p1.pos) < 5.5) {
      p1.collected = true;
      p1.group.visible = false;
      this.collectBiblePage(1);
      this.checkQuestCompletions();
      return;
    }

    // Interactive Treasure Chests
    for (const ch of this.world.chests || []) {
      if (!ch.opened && this.player.pos.distanceTo(ch.pos) < 5.5) {
        ch.opened = true;
        ch.glow.intensity = 0;
        ch.mesh.scale.set(1.2, 0.75, 1.2);
        this.player.gold += ch.gold;
        this.player.potions += ch.potions;
        this.progress.chestsOpened += 1;
        let msg = `🪙 ${ch.label}: +${ch.gold} золота, +${ch.potions} зелья`;
        if (ch.item && !this.player.inventory.includes(ch.item)) {
          this.player.inventory.push(ch.item);
          msg += ` и «${ITEMS[ch.item].name}» [I]!`;
        }
        sound.playQuestComplete();
        this.spawnBurst(ch.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), 0xffe466, 28);
        this.showBanner(msg);
        this.checkQuestCompletions();
        this.updateQuestTrackerUI();
        return;
      }
    }
  }

  openHermitDialogue() {
    if (this.progress.bossDefeated) this.openDialogue('hermit_finale');
    else if (!this.progress.talkedHermit) this.openDialogue('hermit_start');
    else this.openDialogue('hermit_progress');
  }

  openDialogue(key) {
    const dlg = DIALOGUES[key];
    if (!dlg) return;
    this.modalOpen = true;
    this.ui.dialogueAvatar.textContent = dlg.avatar;
    this.ui.dialogueSpeaker.textContent = dlg.speaker;
    this.ui.dialogueRole.textContent = dlg.role;
    this.ui.dialogueText.textContent = dlg.text;
    this.ui.dialogueChoices.innerHTML = '';

    dlg.choices.forEach((ch) => {
      const btn = document.createElement('button');
      btn.className = `fantasy-btn ${ch.style || ''}`;
      btn.textContent = ch.label;
      btn.addEventListener('click', () => this.handleDialogueAction(ch.action));
      this.ui.dialogueChoices.appendChild(btn);
    });
    this.ui.dialogueModal.classList.remove('hidden');
  }

  handleDialogueAction(action) {
    this.ui.dialogueModal.classList.add('hidden');
    this.modalOpen = false;
    if (action === 'accept_main') {
      this.progress.talkedHermit = true;
      sound.playQuestComplete();
      this.showBanner('Задания обновлены! Нажмите [J], чтобы открыть Журнал Квестов и Страниц Библии.');
    } else if (action === 'accept_wolf') {
      sound.playQuestComplete();
      this.showBanner('Квест: Очистите Волчью Чащу на северо-востоке ради Страницы III!');
    } else if (action === 'choose_light') this.applyMoralChoice('light');
    else if (action === 'choose_dark') this.applyMoralChoice('dark');
    else if (action === 'after_devil_vision') {
      this.showBanner('Вернитесь к Отшельнику за разгадкой своей крови!');
    } else if (action === 'trigger_finale') this.showChapterFinale();
    this.updateQuestTrackerUI();
  }

  applyMoralChoice(path) {
    this.player.moralPath = path;
    this.progress.spiritResolved = true;
    this.spirit.chains.visible = false;
    this.ui.moralBadge.classList.remove('hidden', 'light', 'dark');
    if (path === 'light') {
      this.ui.moralBadge.classList.add('light');
      this.ui.moralBadge.textContent = 'Путь Света';
      this.hero.auraRing.material.color.setHex(0x7ce8ff);
      this.hero.auraRing.material.opacity = 0.65;
      this.spirit.core.material.color.setHex(0xa8ffdb);
      this.showBanner('✨ Путь Света выбран! (+30% защиты)');
    } else {
      this.ui.moralBadge.classList.add('dark');
      this.ui.moralBadge.textContent = 'Путь Пепла';
      this.hero.auraRing.material.color.setHex(0xff5a22);
      this.hero.auraRing.material.opacity = 0.65;
      this.spirit.root.visible = false;
      this.showBanner('🔥 Путь Пепла выбран! (+30% урона огнём)');
    }
    this.checkQuestCompletions();
  }

  showChapterFinale() {
    this.progress.finaleDone = true;
    sound.playQuestComplete();
    this.modalOpen = true;
    this.ui.finaleText.textContent =
      'Вы одолели Владыку Пепла, собрали утраченные страницы своей Библии и раскрыли тайну расколотой души: ' +
      'в ваших жилах течёт кровь Архангела.\n\n' +
      'Продолжайте исследовать все 8 зон, дособерите оставшиеся страницы в Журнале [J] и готовьтесь к походу в Княжий Град (Глава II)!';

    this.ui.finaleSummary.innerHTML =
      `<b>Уровень:</b> ${this.player.level} · <b>Страницы Библии:</b> ${this.player.collectedPages.size}/7 · <b>Выполнено квестов:</b> ${this.progress.completedQuests.size}/6`;
    this.ui.finaleModal.classList.remove('hidden');
  }

  triggerDash() {
    if (this.player.dashCooldown > 0 || this.player.dead) return;
    const forward = new THREE.Vector3(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw));
    const right = new THREE.Vector3(Math.cos(this.camYaw), 0, -Math.sin(this.camYaw));
    const dir = new THREE.Vector3();
    if (this.keys.KeyW) dir.add(forward);
    if (this.keys.KeyS) dir.sub(forward);
    if (this.keys.KeyD) dir.add(right);
    if (this.keys.KeyA) dir.sub(right);
    if (dir.lengthSq() < 0.01) dir.set(Math.sin(this.player.yaw), 0, Math.cos(this.player.yaw));
    else dir.normalize();

    this.player.dashDir.copy(dir);
    this.player.dashTimer = 0.28;
    this.player.invulnTimer = 0.45;
    this.player.dashCooldown = 2.0;
    this.hero.playAnim('Dodge_Forward', 0.06, true);
    sound.playDash();
    this.spawnBurst(this.player.pos.clone().add(new THREE.Vector3(0, 1, 0)), 0xffaa44, 16);
  }

  useSkill(idx) {
    if (!this.started || this.modalOpen || this.player.dead) return;
    const skill = SKILLS[idx];
    if (!skill) return;

    // Level-gated progressive skill unlock check!
    if (this.player.level < skill.unlockLevel) {
      this.showBanner(`🔒 Умение «${skill.name}» откроется на Уровне ${skill.unlockLevel}!`);
      return;
    }
    if (this.player.skillCooldowns[idx] > 0) return;

    if (skill.requiresChain === 'fire' && this.player.fireChainTimer <= 0) {
      this.showBanner('Сначала ударьте [2] Пепельным Когтем, чтобы открыть Цепочку I!');
      return;
    }
    if (skill.requiresChain === 'light' && this.player.lightChainTimer <= 0) {
      this.showBanner('Сначала бросьте [4] Копьё Света, чтобы открыть Цепочку II!');
      return;
    }

    const stats = this.getHeroStats();

    if (skill.type === 'heal') {
      const healMult = this.player.moralPath === 'light' ? 1.35 : 1.0;
      const healAmount = Math.round(skill.heal * healMult);
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + healAmount);
      this.player.curse = Math.max(0, this.player.curse + skill.curseDelta);
      this.player.skillCooldowns[idx] = skill.cooldown;
      this.player.attackAnimTimer = 0.6;
      this.hero.playAnim('Spellcast_Raise', 0.08, true);
      sound.playHeal();
      this.spawnBurst(this.player.pos.clone().add(new THREE.Vector3(0, 1.3, 0)), skill.color, 24);
      this.spawnFloatingText(this.player.pos, `+${healAmount}`, 'heal');
      return;
    }

    if (!this.selectedTarget || !this.selectedTarget.alive) this.cycleTarget();
    const target = this.selectedTarget;
    if (!target || !target.alive) return this.showBanner('Нет цели поблизости! Нажмите Tab или подойдите к врагу.');

    const dist = this.player.pos.distanceTo(target.pos);
    if (dist > skill.range + (target.isBoss ? 2.8 : 0)) return this.showBanner(`Цель слишком далеко для «${skill.name}»!`);

    this.player.yaw = Math.atan2(target.pos.x - this.player.pos.x, target.pos.z - this.player.pos.z);
    this.player.attackAnimTimer = 0.52;
    if (skill.id === 'staff_strike') this.hero.playAnim('1H_Melee_Attack_Chop', 0.08, true);
    else if (skill.id === 'archangel_wing' || skill.id === 'archangel_judgment') this.hero.playAnim('Spellcast_Raise', 0.08, true);
    else this.hero.playAnim('Spellcast_Shoot', 0.08, true);
    this.player.skillCooldowns[idx] = skill.cooldown;

    const fireBonus = (skill.type === 'fire' || skill.type === 'chain_aoe') && this.player.moralPath === 'dark' ? 1.3 : 1.0;
    const curseBonus = 1 + (this.player.curse / 100) * 0.25;
    const levelBonus = 1 + (this.player.level - 1) * 0.14;
    const isCrit = Math.random() < stats.crit;
    const rawDamage = Math.round((skill.damage + stats.bonusDamage) * fireBonus * curseBonus * levelBonus * (isCrit ? 1.55 : 1.0));

    this.player.curse = Math.max(0, Math.min(100, this.player.curse + skill.curseDelta));
    if (this.player.curse >= 100) {
      this.player.hp = Math.max(1, this.player.hp - 10);
      this.spawnFloatingText(this.player.pos, 'Перегрев -10', 'enemy-hit');
    }

    if (skill.opensChain === 'fire' && this.player.level >= 2) this.player.fireChainTimer = skill.chainWindow;
    if (skill.opensChain === 'light' && this.player.level >= 4) this.player.lightChainTimer = skill.chainWindow;
    if (skill.requiresChain === 'fire') this.player.fireChainTimer = 0;
    if (skill.requiresChain === 'light') this.player.lightChainTimer = 0;

    let totalDealt = 0;
    if (skill.id === 'staff_strike') {
      sound.playStaffHit();
      totalDealt += this.damageEnemy(target, rawDamage, isCrit, 'normal');
      this.spawnBurst(target.pos.clone().add(new THREE.Vector3(0, 1.3, 0)), skill.color, 12);
    } else if (skill.id === 'ash_claw') {
      sound.playFireClaw();
      totalDealt += this.damageEnemy(target, rawDamage, isCrit, 'fire');
      this.spawnBurst(target.pos.clone().add(new THREE.Vector3(0, 1.3, 0)), skill.color, 22);
    } else if (skill.id === 'rift_burst') {
      sound.playRiftBurst();
      this.shakeTimer = 0.22;
      this.spawnShockwave(target.pos, skill.aoeRadius, 0xff451a);
      this.spawnBurst(target.pos.clone().add(new THREE.Vector3(0, 1.4, 0)), 0xff5a1f, 34);
      this.enemies.forEach((e) => {
        if (e.alive && e.pos.distanceTo(target.pos) <= skill.aoeRadius + (e.isBoss ? 2.2 : 0)) {
          totalDealt += this.damageEnemy(e, rawDamage, isCrit, 'fire');
        }
      });
    } else if (skill.id === 'light_spear') {
      sound.playHeal();
      totalDealt += this.damageEnemy(target, rawDamage, isCrit, 'normal');
      this.spawnBurst(target.pos.clone().add(new THREE.Vector3(0, 1.5, 0)), 0x7ce8ff, 22);
    } else if (skill.id === 'archangel_judgment') {
      sound.playArchangelWing();
      this.shakeTimer = 0.25;
      this.spawnSkyPillar(target.pos, 0xfff099);
      this.spawnShockwave(target.pos, skill.aoeRadius, 0xfff099);
      this.enemies.forEach((e) => {
        if (e.alive && e.pos.distanceTo(target.pos) <= skill.aoeRadius + (e.isBoss ? 2.0 : 0)) {
          totalDealt += this.damageEnemy(e, rawDamage, true, 'crit');
          if (!e.isBoss) {
            e.stunTimer = skill.stunDuration;
            this.spawnFloatingText(e.pos.clone().add(new THREE.Vector3(0, 2.8, 0)), 'ОГЛУШЁН!', 'crit');
          }
        }
      });
    } else if (skill.id === 'archangel_wing') {
      sound.playArchangelWing();
      this.player.wingsTimer = 3.2;
      this.shakeTimer = 0.32;
      this.spawnShockwave(target.pos, skill.aoeRadius, 0xffe484);
      this.spawnBurst(target.pos.clone().add(new THREE.Vector3(0, 1.8, 0)), 0xffe484, 42);
      this.enemies.forEach((e) => {
        if (e.alive && e.pos.distanceTo(target.pos) <= skill.aoeRadius + (e.isBoss ? 2.4 : 0)) {
          totalDealt += this.damageEnemy(e, rawDamage, true, 'crit');
        }
      });
    }

    if (stats.lifesteal > 0 && totalDealt > 0) {
      const leech = Math.max(1, Math.round(totalDealt * stats.lifesteal));
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + leech);
      this.spawnFloatingText(this.player.pos.clone().add(new THREE.Vector3(0, 2.3, 0)), `+${leech}`, 'heal');
    }
  }

  damageEnemy(enemy, amount, isCrit, style) {
    if (!enemy.alive) return 0;
    enemy.hp = Math.max(0, enemy.hp - amount);
    enemy.hitFlash = 0.14;
    this.spawnFloatingText(
      enemy.pos.clone().add(new THREE.Vector3(0, enemy.isBoss ? 4.8 : 2.1, 0)),
      isCrit ? `${amount}!` : `${amount}`,
      isCrit ? 'crit' : style
    );

    if (enemy.isBoss && enemy.phase === 1 && enemy.hp > 0 && enemy.hp <= enemy.maxHp * 0.5) {
      enemy.phase = 2;
      enemy.specialTimer = 1.5;
      sound.playBossRoar();
      this.shakeTimer = 0.55;
      this.showBanner('🔥 ФАЗА II: Владыка Пепла впадает в ярость!');
      this.world.riftLight.color.setHex(0xff2211);
      this.world.riftLight.intensity = 12.0;
    }

    if (enemy.hp <= 0) this.killEnemy(enemy);
    return amount;
  }

  killEnemy(enemy) {
    enemy.alive = false;
    enemy.casting = null;
    enemy.model.root.visible = false;
    enemy.respawnTimer = enemy.isBoss ? 9999 : enemy.isElite ? 45 : 18;
    if (this.selectedTarget === enemy) this.selectedTarget = null;

    this.spawnBurst(enemy.pos.clone().add(new THREE.Vector3(0, 1.5, 0)), 0xff8833, enemy.isBoss ? 60 : 24);
    this.gainXp(enemy.xp);

    const goldDrop = Math.floor(enemy.goldMin + Math.random() * (enemy.goldMax - enemy.goldMin + 1));
    this.player.gold += goldDrop;
    this.spawnFloatingText(enemy.pos.clone().add(new THREE.Vector3(0, 1.6, 0)), `+${goldDrop} 🪙`, 'crit');

    if (enemy.dropItem && !this.player.inventory.includes(enemy.dropItem)) {
      this.player.inventory.push(enemy.dropItem);
      this.showBanner(`✨ ДОБЫЧА: «${ITEMS[enemy.dropItem].name}» добавлен в рюкзак [I]!`);
    }

    if (enemy.id === 'imp') this.progress.impsKilled += 1;
    if (enemy.id === 'wolf') this.progress.wolvesKilled += 1;
    if (enemy.id === 'wolf_leader') this.progress.wolfLeaderKilled = true;
    if (enemy.id === 'elite_knight') this.progress.eliteKnightKilled = true;
    if (enemy.isBoss && !this.progress.bossDefeated) {
      this.progress.bossDefeated = true;
      this.clearTelegraphs();
      setTimeout(() => this.openDialogue('devil_vision'), 1300);
    }

    this.checkQuestCompletions();
    this.updateQuestTrackerUI();
  }

  damagePlayer(amount) {
    if (this.player.dead || this.player.invulnTimer > 0) {
      if (this.player.invulnTimer > 0) this.spawnFloatingText(this.player.pos, 'УКЛОНЕНИЕ!', 'heal');
      return;
    }
    const stats = this.getHeroStats();
    const dmg = Math.max(1, Math.round(amount * (1 - stats.defense)));
    this.player.hp = Math.max(0, this.player.hp - dmg);
    sound.playHurt();
    this.shakeTimer = 0.16;
    this.spawnFloatingText(this.player.pos.clone().add(new THREE.Vector3(0, 2.2, 0)), `-${dmg}`, 'enemy-hit');

    if (this.player.hp <= 0) {
      this.player.dead = true;
      this.modalOpen = true;
      this.ui.deathModal.classList.remove('hidden');
    }
  }

  respawnPlayer() {
    this.player.dead = false;
    this.modalOpen = false;
    this.ui.deathModal.classList.add('hidden');
    this.player.hp = this.player.maxHp;
    this.player.curse = 0;
    this.player.pos.set(0, getTerrainHeight(0, 17), 17);
    this.hero.root.position.copy(this.player.pos);
    this.clearTelegraphs();
    const boss = this.enemies.find((e) => e.isBoss);
    if (boss && boss.alive) {
      boss.hp = boss.maxHp;
      boss.phase = 1;
      boss.casting = null;
      boss.pos.copy(boss.home);
      boss.model.root.position.copy(boss.home);
    }
  }

  gainXp(amount) {
    this.player.xp += amount;
    while (this.player.xp >= this.player.xpToNext) {
      this.player.xp -= this.player.xpToNext;
      this.player.level += 1;
      this.player.xpToNext = Math.round(this.player.xpToNext * 1.42);
      this.getHeroStats();
      this.player.hp = this.player.maxHp;
      sound.playQuestComplete();
      this.spawnBurst(this.player.pos.clone().add(new THREE.Vector3(0, 1.5, 0)), 0xffe484, 38);

      const newlyUnlocked = SKILLS.filter((s) => s.unlockLevel === this.player.level);
      if (newlyUnlocked.length > 0) {
        const names = newlyUnlocked.map((s) => `[${s.key}] ${s.name}`).join(', ');
        this.showBanner(`✦ УРОВЕНЬ ${this.player.level}! ОТКРЫТО НОВОЕ УМЕНИЕ: ${names}!`);
      } else {
        this.showBanner(`✦ НОВЫЙ УРОВЕНЬ ${this.player.level}! Здоровье и сила возросли!`);
      }
    }
  }

  spawnSkyPillar(pos, colorHex) {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.4, 16, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
    );
    mesh.position.set(pos.x, pos.y + 8, pos.z);
    this.scene.add(mesh);
    this.vfxList.push({ mesh, life: 0.55, maxLife: 0.55, type: 'pillar' });
  }

  spawnTelegraph(x, z, radius, duration, damage, label) {
    const y = getTerrainHeight(x, z) + 0.14;
    const outer = new THREE.Mesh(
      new THREE.RingGeometry(radius - 0.28, radius, 36),
      new THREE.MeshBasicMaterial({ color: 0xff2e1f, side: THREE.DoubleSide, transparent: true, opacity: 0.95 })
    );
    outer.rotation.x = -Math.PI / 2;
    outer.position.set(x, y, z);

    const inner = new THREE.Mesh(
      new THREE.CircleGeometry(radius, 36),
      new THREE.MeshBasicMaterial({ color: 0xff451a, side: THREE.DoubleSide, transparent: true, opacity: 0.32 })
    );
    inner.rotation.x = -Math.PI / 2;
    inner.position.set(x, y - 0.02, z);
    inner.scale.setScalar(0.05);

    this.scene.add(outer, inner);
    this.telegraphs.push({ x, z, radius, duration, elapsed: 0, damage, label, outer, inner });
  }

  clearTelegraphs() {
    this.telegraphs.forEach((tg) => this.scene.remove(tg.outer, tg.inner));
    this.telegraphs = [];
  }

  spawnBurst(pos, colorHex, count = 16) {
    const geo = new THREE.SphereGeometry(0.11, 6, 6);
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.copy(pos);
      const vel = new THREE.Vector3((Math.random() - 0.5) * 8.5, 2.2 + Math.random() * 6, (Math.random() - 0.5) * 8.5);
      this.scene.add(m);
      this.vfxList.push({ mesh: m, vel, life: 0.45 + Math.random() * 0.35, maxLife: 0.8, type: 'particle' });
    }
  }

  spawnShockwave(pos, radius, colorHex) {
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(0.3, 0.85, 32),
      new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide, transparent: true, opacity: 0.95 })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(pos.x, pos.y + 0.25, pos.z);
    this.scene.add(mesh);
    this.vfxList.push({ mesh, life: 0.42, maxLife: 0.42, targetScale: radius * 1.4, type: 'ring' });
  }

  spawnFloatingText(worldPos, text, styleClass = '') {
    const v = worldPos.clone();
    v.project(this.camera);
    if (v.z > 1) return;
    const x = (v.x * 0.5 + 0.5) * window.innerWidth;
    const y = (-v.y * 0.5 + 0.5) * window.innerHeight;
    const el = document.createElement('div');
    el.className = `float-num ${styleClass}`;
    el.textContent = text;
    el.style.left = `${x + (Math.random() - 0.5) * 28}px`;
    el.style.top = `${y}px`;
    this.ui.floatingLayer.appendChild(el);
    setTimeout(() => el.remove(), 950);
  }

  showBanner(text) {
    this.ui.bannerToast.textContent = text;
    this.ui.bannerToast.classList.remove('hidden');
    clearTimeout(this.bannerTimeout);
    this.bannerTimeout = setTimeout(() => this.ui.bannerToast.classList.add('hidden'), 4000);
  }

  updatePlayer(dt) {
    if (this.hero.mixer) this.hero.mixer.update(dt);
    if (!this.started || this.modalOpen || this.player.dead) return;

    for (let i = 0; i < this.player.skillCooldowns.length; i++) {
      if (this.player.skillCooldowns[i] > 0) this.player.skillCooldowns[i] = Math.max(0, this.player.skillCooldowns[i] - dt);
    }
    if (this.player.potionCooldown > 0) this.player.potionCooldown = Math.max(0, this.player.potionCooldown - dt);
    if (this.player.dashCooldown > 0) this.player.dashCooldown = Math.max(0, this.player.dashCooldown - dt);
    if (this.player.invulnTimer > 0) this.player.invulnTimer = Math.max(0, this.player.invulnTimer - dt);
    if (this.player.fireChainTimer > 0) this.player.fireChainTimer = Math.max(0, this.player.fireChainTimer - dt);
    if (this.player.lightChainTimer > 0) this.player.lightChainTimer = Math.max(0, this.player.lightChainTimer - dt);
    if (this.player.attackAnimTimer > 0) this.player.attackAnimTimer = Math.max(0, this.player.attackAnimTimer - dt);
    if (this.player.wingsTimer > 0) this.player.wingsTimer = Math.max(0, this.player.wingsTimer - dt);

    this.player.curse = Math.max(0, this.player.curse - dt * 2.2);
    if (this.keys.KeyQ) this.camYaw += dt * 2.1;

    const stats = this.getHeroStats();
    let moving = false;
    if (this.player.dashTimer > 0) {
      this.player.dashTimer -= dt;
      this.player.pos.addScaledVector(this.player.dashDir, 22 * dt);
      moving = true;
    } else {
      const forward = new THREE.Vector3(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw));
      const right = new THREE.Vector3(Math.cos(this.camYaw), 0, -Math.sin(this.camYaw));
      const move = new THREE.Vector3();
      if (this.keys.KeyW || this.keys.ArrowUp) move.add(forward);
      if (this.keys.KeyS || this.keys.ArrowDown) move.sub(forward);
      if (this.keys.KeyD || this.keys.ArrowRight) move.add(right);
      if (this.keys.KeyA || this.keys.ArrowLeft) move.sub(right);

      if (move.lengthSq() > 0.001) {
        move.normalize();
        this.player.pos.addScaledVector(move, stats.speed * dt);
        const targetYaw = Math.atan2(move.x, move.z);
        let diff = targetYaw - this.player.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.player.yaw += diff * Math.min(1, dt * 12);
        moving = true;
      }
    }

    // Expanded world bounds (260x260)
    this.player.pos.x = Math.max(-105, Math.min(105, this.player.pos.x));
    this.player.pos.z = Math.max(-96, Math.min(54, this.player.pos.z));

    if (this.keys.Space && this.player.onGround) {
      this.player.velY = 8.8;
      this.player.onGround = false;
    }
    this.player.velY -= 22 * dt;
    this.player.pos.y += this.player.velY * dt;
    const groundY = getTerrainHeight(this.player.pos.x, this.player.pos.z);
    if (this.player.pos.y <= groundY) {
      this.player.pos.y = groundY;
      this.player.velY = 0;
      this.player.onGround = true;
    }

    this.hero.root.position.copy(this.player.pos);
    this.hero.root.rotation.y = this.player.yaw;
    this.hero.handGlow.intensity = 2.6 + (this.player.curse / 100) * 4.0 + Math.sin(this.elapsed * 9) * 0.5;

    if (this.player.attackAnimTimer <= 0 && this.player.dashTimer <= 0) {
      if (!this.player.onGround) this.hero.playAnim('Jump_Full_Short', 0.08, true);
      else this.hero.playAnim(moving ? 'Running_A' : 'Idle', 0.14);
    }

    this.emberTimer -= dt;
    if (this.emberTimer <= 0) {
      this.emberTimer = 0.12;
      const handPos = new THREE.Vector3(0.55, 1.05, 0.25)
        .applyAxisAngle(new THREE.Vector3(0, 1, 0), this.player.yaw)
        .add(this.player.pos);
      const ember = new THREE.Mesh(new THREE.SphereGeometry(0.045, 4, 4), new THREE.MeshBasicMaterial({ color: 0xff6b22 }));
      ember.position.copy(handPos);
      this.scene.add(ember);
      this.vfxList.push({
        mesh: ember,
        vel: new THREE.Vector3((Math.random() - 0.5) * 0.9, 1.5 + Math.random() * 1.2, (Math.random() - 0.5) * 0.9),
        life: 0.45,
        maxLife: 0.45,
        type: 'ember'
      });
    }

    this.hero.wingsGroup.visible = this.player.wingsTimer > 0;
    if (this.hero.wingsGroup.visible) {
      const flap = Math.sin(this.elapsed * 16) * 0.25;
      this.hero.leftWing.rotation.y = flap;
      this.hero.rightWing.rotation.y = -flap;
    }
  }

  updateEnemies(dt) {
    if (!this.started) return;

    this.enemies.forEach((e) => {
      if (!e.alive) {
        e.respawnTimer -= dt;
        if (e.respawnTimer <= 0 && !e.isBoss) {
          e.alive = true;
          e.hp = e.maxHp;
          e.pos.copy(e.home);
          e.model.root.position.copy(e.home);
          e.model.root.visible = true;
        }
        return;
      }

      if (e.model.mixer) e.model.mixer.update(dt);

      const baseScale = e.model.baseScale || 1.0;
      if (e.hitFlash > 0) {
        e.hitFlash -= dt;
        e.model.meshRoot.scale.setScalar(baseScale * 1.06);
      } else {
        e.model.meshRoot.scale.setScalar(baseScale);
      }

      if (this.modalOpen || this.player.dead) return;
      if (e.stunTimer > 0) {
        e.stunTimer -= dt;
        e.model.playAnim('Idle', 0.15);
        return;
      }

      const distToPlayer = e.pos.distanceTo(this.player.pos);

      if (e.isBoss && distToPlayer < e.aggroRange + 4) {
        if (e.casting) {
          e.casting.elapsed += dt;
          e.model.playAnim('Spellcast_Raise', 0.12);
          if (e.casting.elapsed >= e.casting.duration) e.casting = null;
          return;
        }

        e.specialTimer -= dt;
        if (e.specialTimer <= 0) {
          const isPhase2 = e.phase === 2;
          const castDuration = isPhase2 ? 1.45 : 1.85;
          const castName = isPhase2 ? 'Ярость Разлома (Огненный Обвал)' : 'Дыхание Пепла';
          e.casting = { name: castName, elapsed: 0, duration: castDuration };
          e.specialTimer = isPhase2 ? 3.8 : 5.4;
          sound.playBossRoar();

          this.spawnTelegraph(this.player.pos.x, this.player.pos.z, 4.4, castDuration, isPhase2 ? 38 : 28, castName);
          if (isPhase2) {
            for (let k = 0; k < 2; k++) {
              const ang = Math.random() * Math.PI * 2;
              this.spawnTelegraph(this.player.pos.x + Math.cos(ang) * 6.2, this.player.pos.z + Math.sin(ang) * 6.2, 3.8, castDuration + 0.35, 32, castName);
            }
          }
          return;
        }
      }

      if (distToPlayer < e.aggroRange) {
        e.model.root.rotation.y = Math.atan2(this.player.pos.x - e.pos.x, this.player.pos.z - e.pos.z);
        if (distToPlayer > e.attackRange) {
          const dir = this.player.pos.clone().sub(e.pos).setY(0).normalize();
          const spd = e.speed * (e.isBoss && e.phase === 2 ? 1.25 : 1.0);
          e.pos.addScaledVector(dir, spd * dt);
          e.pos.y = getTerrainHeight(e.pos.x, e.pos.z);
          e.model.root.position.copy(e.pos);
          e.model.playAnim('Running_A', 0.15);
        } else {
          e.attackTimer -= dt;
          if (e.attackTimer <= 0) {
            e.attackTimer = e.attackCooldown * (e.isBoss && e.phase === 2 ? 0.8 : 1.0);
            e.model.playAnim('1H_Melee_Attack_Chop', 0.08, true);
            this.damagePlayer(e.damage);
          }
        }
      } else if (e.pos.distanceTo(e.home) > 1.0) {
        const dir = e.home.clone().sub(e.pos).setY(0).normalize();
        e.pos.addScaledVector(dir, e.speed * 0.7 * dt);
        e.pos.y = getTerrainHeight(e.pos.x, e.pos.z);
        e.model.root.position.copy(e.pos);
        e.model.playAnim('Running_A', 0.15);
      } else {
        e.model.playAnim('Idle', 0.2);
      }
    });
  }

  updateTelegraphsAndVFX(dt) {
    for (let i = this.telegraphs.length - 1; i >= 0; i--) {
      const tg = this.telegraphs[i];
      tg.elapsed += dt;
      tg.inner.scale.setScalar(Math.max(0.05, Math.min(1, tg.elapsed / tg.duration)));
      if (tg.elapsed >= tg.duration) {
        const pos = new THREE.Vector3(tg.x, getTerrainHeight(tg.x, tg.z) + 0.5, tg.z);
        sound.playRiftBurst();
        this.shakeTimer = 0.25;
        this.spawnBurst(pos, 0xff3b1f, 28);
        this.spawnShockwave(pos, tg.radius, 0xff451a);
        if (Math.hypot(this.player.pos.x - tg.x, this.player.pos.z - tg.z) <= tg.radius + 0.4) {
          this.damagePlayer(tg.damage);
        }
        this.scene.remove(tg.outer, tg.inner);
        this.telegraphs.splice(i, 1);
      }
    }

    for (let i = this.vfxList.length - 1; i >= 0; i--) {
      const v = this.vfxList[i];
      v.life -= dt;
      if (v.life <= 0) {
        this.scene.remove(v.mesh);
        this.vfxList.splice(i, 1);
        continue;
      }
      const ratio = v.life / v.maxLife;
      if (v.type === 'particle') {
        v.vel.y -= 14 * dt;
        v.mesh.position.addScaledVector(v.vel, dt);
        v.mesh.scale.setScalar(ratio);
      } else if (v.type === 'ember') {
        v.mesh.position.addScaledVector(v.vel, dt);
        v.mesh.scale.setScalar(ratio);
      } else if (v.type === 'ring') {
        v.mesh.scale.setScalar(1 + (1 - ratio) * v.targetScale);
        v.mesh.material.opacity = ratio * 0.9;
      } else if (v.type === 'pillar') {
        v.mesh.scale.set(ratio, 1, ratio);
        v.mesh.material.opacity = ratio * 0.85;
      }
    }
  }

  updateCamera(dt) {
    const lookTarget = this.player.pos.clone().add(new THREE.Vector3(0, 1.9, 0));
    const horiz = Math.cos(this.camPitch) * this.camDistance;
    const vert = Math.sin(this.camPitch) * this.camDistance;

    const desiredPos = new THREE.Vector3(
      lookTarget.x + Math.sin(this.camYaw) * horiz,
      lookTarget.y + vert,
      lookTarget.z + Math.cos(this.camYaw) * horiz
    );
    const minGround = getTerrainHeight(desiredPos.x, desiredPos.z) + 0.9;
    if (desiredPos.y < minGround) desiredPos.y = minGround;

    if (this.shakeTimer > 0) {
      this.shakeTimer -= dt;
      desiredPos.x += (Math.random() - 0.5) * 0.4;
      desiredPos.y += (Math.random() - 0.5) * 0.4;
    }

    this.camera.position.lerp(desiredPos, Math.min(1, dt * 14));
    this.camera.lookAt(lookTarget);
  }

  updateHUD() {
    if (!this.started) return;

    this.ui.playerLevel.textContent = String(this.player.level);
    this.ui.playerHpBar.style.width = `${(this.player.hp / this.player.maxHp) * 100}%`;
    this.ui.playerHpText.textContent = `${Math.ceil(this.player.hp)} / ${this.player.maxHp}`;
    this.ui.playerCurseBar.style.width = `${this.player.curse}%`;
    this.ui.playerCurseText.textContent = `Проклятие: ${Math.round(this.player.curse)}%`;
    this.ui.playerXpBar.style.width = `${(this.player.xp / this.player.xpToNext) * 100}%`;
    this.ui.goldCount.textContent = String(this.player.gold);
    this.ui.potionCount.textContent = String(this.player.potions);
    this.ui.potionSlotCount.textContent = `x${this.player.potions}`;

    if (this.selectedTarget && this.selectedTarget.alive) {
      const t = this.selectedTarget;
      this.ui.targetFrame.classList.remove('hidden');
      this.ui.targetFrame.classList.toggle('boss-frame', Boolean(t.isBoss || t.isElite));
      this.ui.targetName.textContent = t.isBoss ? `${t.name} · Фаза ${t.phase}` : t.stunTimer > 0 ? `${t.name} [ОГЛУШЁН]` : t.name;
      this.ui.targetLevel.textContent = `Ур. ${t.level}`;
      this.ui.targetHpBar.style.width = `${(t.hp / t.maxHp) * 100}%`;
      this.ui.targetHpText.textContent = `${Math.ceil(t.hp)} / ${t.maxHp}`;

      if (t.isBoss && t.casting) {
        this.ui.bossCastWrap.classList.remove('hidden');
        this.ui.bossCastBar.style.width = `${(t.casting.elapsed / t.casting.duration) * 100}%`;
        this.ui.bossCastText.textContent = t.casting.name;
      } else {
        this.ui.bossCastWrap.classList.add('hidden');
      }

      this.targetRing.visible = true;
      this.targetRing.position.set(t.pos.x, t.pos.y + 0.14, t.pos.z);
      this.targetRing.scale.setScalar(t.isBoss ? 2.8 : t.isElite ? 1.5 : 1.0);
    } else {
      this.ui.targetFrame.classList.add('hidden');
      this.targetRing.visible = false;
    }

    if (this.player.fireChainTimer > 0 && this.player.level >= 2) {
      this.ui.chainHint.textContent = '🔥 ЦЕПОЧКА I ГОТОВА: НАЖМИТЕ [3] РАЗЛОМ!';
      this.ui.chainHint.classList.remove('hidden');
    } else if (this.player.lightChainTimer > 0 && this.player.level >= 4) {
      this.ui.chainHint.textContent = '⚡ ЦЕПОЧКА II ГОТОВА: НАЖМИТЕ [5] СУД АРХАНГЕЛА!';
      this.ui.chainHint.classList.remove('hidden');
    } else {
      this.ui.chainHint.classList.add('hidden');
    }

    // Skill locks (level progression) + cooldowns + chain highlights
    this.ui.skillSlots.forEach((slot, idx) => {
      const skill = SKILLS[idx];
      const lockedByLevel = this.player.level < skill.unlockLevel;
      const lockEl = slot.querySelector('.skill-lock');
      if (lockEl) {
        lockEl.classList.toggle('hidden', !lockedByLevel);
        if (lockedByLevel) lockEl.textContent = `🔒Ур.${skill.unlockLevel}`;
      }

      const cd = this.player.skillCooldowns[idx];
      const cdEl = slot.querySelector('.skill-cd');
      if (cd > 0 && !lockedByLevel) {
        cdEl.classList.add('active');
        cdEl.textContent = cd >= 1 ? Math.ceil(cd) : cd.toFixed(1);
      } else {
        cdEl.classList.remove('active');
        cdEl.textContent = '';
      }

      if (skill.requiresChain === 'fire') {
        const ready = !lockedByLevel && this.player.fireChainTimer > 0 && cd <= 0;
        slot.classList.toggle('chain-ready', ready);
        slot.classList.toggle('locked', !ready);
      } else if (skill.requiresChain === 'light') {
        const ready = !lockedByLevel && this.player.lightChainTimer > 0 && cd <= 0;
        slot.classList.toggle('chain-ready', ready);
        slot.classList.toggle('locked', !ready);
      }
    });

    const dashCdEl = this.ui.dashSlot.querySelector('.skill-cd');
    dashCdEl.classList.toggle('active', this.player.dashCooldown > 0);
    dashCdEl.textContent = this.player.dashCooldown > 0 ? this.player.dashCooldown.toFixed(1) : '';

    const potCdEl = this.ui.potionSlot.querySelector('.skill-cd');
    potCdEl.classList.toggle('active', this.player.potionCooldown > 0);
    potCdEl.textContent = this.player.potionCooldown > 0 ? this.player.potionCooldown.toFixed(1) : '';

    // Context Interact Prompt
    let promptLabel = '';
    const p1 = this.world.chapelPagePickup;
    if (this.player.pos.distanceTo(this.hermit.root.position) < 6.5) promptLabel = 'Поговорить с Отшельником';
    else if (this.player.pos.distanceTo(this.seraphim.root.position) < 6.5) promptLabel = 'Поговорить с Братом Серафимом';
    else if (this.player.pos.distanceTo(this.blacksmith.root.position) < 7.0) promptLabel = 'Кузница Добрыни (Магазин)';
    else if (!this.progress.spiritResolved && this.player.pos.distanceTo(this.spirit.root.position) < 7.5) promptLabel = 'Обратиться к Пленённому Духу';
    else if (p1 && !p1.collected && this.player.pos.distanceTo(p1.pos) < 5.5) promptLabel = 'Забрать Страницу I Библии!';
    else {
      const nearChest = (this.world.chests || []).find((c) => !c.opened && this.player.pos.distanceTo(c.pos) < 5.5);
      if (nearChest) promptLabel = `Открыть ${nearChest.label}`;
    }

    if (promptLabel) {
      this.ui.interactPrompt.classList.remove('hidden');
      this.ui.interactLabel.textContent = promptLabel;
    } else {
      this.ui.interactPrompt.classList.add('hidden');
    }

    let closestZone = 'Чёрный Бор';
    let bestDist = 24;
    Object.values(WORLD_LOCATIONS).forEach((loc) => {
      const d = Math.hypot(this.player.pos.x - loc.x, this.player.pos.z - loc.z);
      if (d < bestDist) {
        bestDist = d;
        closestZone = loc.name;
      }
    });
    this.ui.zoneName.textContent = closestZone;

    this.drawMinimap();
  }

  drawMinimap() {
    const ctx = this.ui.minimapCtx;
    const s = 150;
    const half = s / 2;
    const scale = 0.85;

    ctx.clearRect(0, 0, s, s);
    ctx.fillStyle = '#18241b';
    ctx.fillRect(0, 0, s, s);

    ctx.strokeStyle = 'rgba(212, 166, 82, 0.16)';
    ctx.lineWidth = 1;
    [28, 56].forEach((r) => {
      ctx.beginPath();
      ctx.arc(half, half, r, 0, Math.PI * 2);
      ctx.stroke();
    });

    const toMap = (wx, wz) => ({
      x: half + (wx - this.player.pos.x) * scale,
      y: half + (wz - this.player.pos.z) * scale
    });

    const drawDot = (wx, wz, color, r, label = '') => {
      const p = toMap(wx, wz);
      if (Math.hypot(p.x - half, p.y - half) > half - 5) return;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
      if (label) {
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 10px sans-serif';
        ctx.fillText(label, p.x - 4, p.y - 6);
      }
    };

    drawDot(this.hermit.root.position.x, this.hermit.root.position.z, '#ffd740', 4.5, '!');
    drawDot(this.seraphim.root.position.x, this.seraphim.root.position.z, '#ffe680', 4.5, '📜');
    drawDot(this.blacksmith.root.position.x, this.blacksmith.root.position.z, '#ff9f43', 4.5, '⚒');
    if (!this.progress.spiritResolved) drawDot(this.spirit.root.position.x, this.spirit.root.position.z, '#5ce6ff', 4.5, '✦');
    (this.world.chests || []).forEach((c) => {
      if (!c.opened) drawDot(c.pos.x, c.pos.z, '#ffe066', 3.5, '★');
    });
    this.enemies.forEach((e) => {
      if (!e.alive) return;
      drawDot(e.pos.x, e.pos.z, e.isBoss ? '#ff2e1f' : e.isElite ? '#b866ff' : '#ff6b4a', e.isBoss ? 6 : e.isElite ? 5 : 3.2, e.isBoss ? '☠' : e.isElite ? '⚔' : '');
    });

    ctx.save();
    ctx.translate(half, half);
    ctx.rotate(-this.player.yaw + Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(4.5, 5);
    ctx.lineTo(-4.5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    const dt = Math.min(0.05, this.clock.getDelta());
    this.elapsed += dt;

    this.world.animatedProps.forEach((fn) => fn(this.elapsed));

    if (this.hermit.mixer) this.hermit.mixer.update(dt);
    if (this.seraphim.mixer) this.seraphim.mixer.update(dt);
    if (this.blacksmith.mixer) this.blacksmith.mixer.update(dt);
    this.blacksmith.forgeMarker.rotation.y = this.elapsed * 2.2;
    this.blacksmith.forgeMarker.position.y = 3.4 + Math.sin(this.elapsed * 3) * 0.14;

    this.hermit.questMarker.position.y = 3.15 + Math.sin(this.elapsed * 3.5) * 0.16;
    this.hermit.questMarker.rotation.y = this.elapsed * 1.6;
    this.seraphim.questMarker.position.y = 3.15 + Math.sin(this.elapsed * 3.5 + 1) * 0.16;
    this.seraphim.questMarker.rotation.y = this.elapsed * 1.6;

    if (this.spirit.root.visible) {
      this.spirit.core.position.y = 2.2 + Math.sin(this.elapsed * 2.5) * 0.22;
      this.spirit.core.rotation.y = this.elapsed * 1.2;
      this.spirit.halo.rotation.x = this.elapsed * 0.8;
      this.spirit.chains.rotation.z = -this.elapsed * 1.1;
    }

    this.updatePlayer(dt);
    this.updateEnemies(dt);
    this.updateTelegraphsAndVFX(dt);
    this.updateCamera(dt);
    this.updateHUD();

    this.composer.render();
  }
}

new BroakDangerSoulGame();
