import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  SKILLS,
  ENEMY_TEMPLATES,
  WORLD_LOCATIONS,
  QUEST_STAGES,
  DIALOGUES
} from '../data/gameData.js';
import { sound } from '../engine/audio.js';
import { createStylizedTextures } from '../engine/textures.js';
import { loadAllModels } from '../engine/assetLoader.js';
import { buildWorld, getTerrainHeight } from '../world/worldBuilder.js';
import {
  createHeroModel,
  createHermitModel,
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

    // Input state
    this.keys = {};
    this.isOrbiting = false;
    this.lastMouse = { x: 0, y: 0 };
    this.camYaw = Math.PI; // Facing north toward Black Forest & Rift
    this.camPitch = 0.36;
    this.camDistance = 10.5;
    this.shakeTimer = 0;

    // Player stats & state
    this.player = {
      pos: new THREE.Vector3(0, getTerrainHeight(0, 17), 17),
      velY: 0,
      onGround: true,
      yaw: Math.PI,
      hp: 140,
      maxHp: 140,
      curse: 0,
      level: 1,
      xp: 0,
      xpToNext: 100,
      moralPath: null,
      dashTimer: 0,
      dashCooldown: 0,
      dashDir: new THREE.Vector3(),
      invulnTimer: 0,
      attackAnimTimer: 0,
      wingsTimer: 0,
      skillCooldowns: SKILLS.map(() => 0),
      chainTimer: 0,
      dead: false
    };

    // Quest & story progress
    this.questStage = 'TALK_HERMIT_START';
    this.progress = {
      impsKilled: 0,
      spiritResolved: false,
      bossDefeated: false
    };

    // World entities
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

  initRendererAndComposer() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.2, 340);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.container.appendChild(this.renderer.domElement);

    // Real IBL Environment Map so gold armor, scales, stone & water gleam like Aion / WoW
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.58;
    pmrem.dispose();

    // Aion / WoW Cinematic Post-Processing Pipeline (UnrealBloomPass)
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.52, // Soft cinematic Aion glow strength
      0.48, // Bloom radius
      0.76  // High threshold so only fire, runes, sun, wings & magic bloom
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    this.textures = createStylizedTextures();
    this.raycaster = new THREE.Raycaster();
  }

  async bootstrap() {
    const startBtn = document.getElementById('btn-start');
    this.models = await loadAllModels((done, total) => {
      startBtn.textContent = `Загрузка 3D-моделей (${done}/${total})…`;
    });
    this.world = buildWorld(this.scene, this.textures, this.models);
    this.initEntities();
    this.ready = true;

    startBtn.disabled = false;
    startBtn.textContent = 'Начать приключение';

    this.animate();
  }

  initEntities() {
    // Hero (Blender Rigged GLB)
    this.hero = createHeroModel(this.models);
    this.hero.root.position.copy(this.player.pos);
    this.hero.root.rotation.y = this.player.yaw;
    this.scene.add(this.hero.root);

    // Target selection ring (WoW / Aion style)
    this.targetRing = new THREE.Mesh(
      new THREE.RingGeometry(1.08, 1.36, 32),
      new THREE.MeshBasicMaterial({ color: 0xff3b2f, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
    );
    this.targetRing.rotation.x = -Math.PI / 2;
    this.targetRing.visible = false;
    this.scene.add(this.targetRing);

    // NPC: Hermit Mentor (Blender GLB)
    const hx = WORLD_LOCATIONS.hermitHut.x - 1.5;
    const hz = WORLD_LOCATIONS.hermitHut.z + 0.5;
    this.hermit = createHermitModel(this.models);
    this.hermit.root.position.set(hx, getTerrainHeight(hx, hz), hz);
    this.hermit.root.rotation.y = 0.25;
    this.scene.add(this.hermit.root);

    // NPC: Captive Forest Spirit at Ancient Shrine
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
      { type: 'imp', x: -6, z: 2 },
      { type: 'imp', x: 5, z: -2 },
      { type: 'imp', x: -3, z: -10 },
      { type: 'imp', x: 10, z: -8 },
      { type: 'wolf', x: -12, z: -22 },
      { type: 'wolf', x: 12, z: -26 },
      { type: 'boss_serpent', x: WORLD_LOCATIONS.bossArena.x, z: WORLD_LOCATIONS.bossArena.z - 4 }
    ];

    spawns.forEach((sp, idx) => {
      const tpl = ENEMY_TEMPLATES[sp.type];
      const model = createEnemyModel(sp.type, this.models);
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
      questTitle: document.getElementById('quest-title'),
      questObjective: document.getElementById('quest-objective'),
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
      finaleModal: document.getElementById('finale-modal'),
      finaleText: document.getElementById('finale-text'),
      finaleSummary: document.getElementById('finale-summary'),
      deathModal: document.getElementById('death-modal'),
      skillSlots: Array.from(document.querySelectorAll('.skill-slot[data-skill]')),
      dashSlot: document.getElementById('dash-slot')
    };

    this.updateQuestUI();
  }

  initEvents() {
    document.getElementById('btn-start').addEventListener('click', () => {
      if (!this.ready) return;
      sound.init();
      this.started = true;
      this.ui.titleScreen.classList.add('hidden');
      this.ui.hud.classList.remove('hidden');
      this.showBanner('Глава I: Пепел и Свет — Поговорите с Отшельником [E]');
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

      if (!this.started || this.modalOpen || this.player.dead) return;

      if (code === 'Tab') {
        e.preventDefault();
        this.cycleTarget();
      } else if (code === 'KeyE') {
        this.tryInteract();
      } else if (code === 'ShiftLeft' || code === 'ShiftRight') {
        this.triggerDash();
      } else if (code === 'Digit1') this.useSkill(0);
      else if (code === 'Digit2') this.useSkill(1);
      else if (code === 'Digit3') this.useSkill(2);
      else if (code === 'Digit4') this.useSkill(3);
      else if (code === 'Digit5') this.useSkill(4);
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
      this.camDistance = Math.max(5.5, Math.min(19, this.camDistance + e.deltaY * 0.01));
    }, { passive: true });
  }

  handleWorldClick(e) {
    const mouse = new THREE.Vector2(
      (e.clientX / window.innerWidth) * 2 - 1,
      -(e.clientY / window.innerHeight) * 2 + 1
    );
    this.raycaster.setFromCamera(mouse, this.camera);

    const hermitHits = this.raycaster.intersectObject(this.hermit.root, true);
    if (hermitHits.length > 0 && this.player.pos.distanceTo(this.hermit.root.position) < 9) {
      this.openHermitDialogue();
      return;
    }
    if (!this.progress.spiritResolved) {
      const spiritHits = this.raycaster.intersectObject(this.spirit.root, true);
      if (spiritHits.length > 0 && this.player.pos.distanceTo(this.spirit.root.position) < 10) {
        this.openDialogue('spirit_choice');
        return;
      }
    }

    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;
      const hits = this.raycaster.intersectObject(enemy.model.root, true);
      if (hits.length > 0) {
        this.selectedTarget = enemy;
        return;
      }
    }
  }

  cycleTarget() {
    const alive = this.enemies
      .filter((e) => e.alive && e.pos.distanceTo(this.player.pos) < 30)
      .sort((a, b) => a.pos.distanceTo(this.player.pos) - b.pos.distanceTo(this.player.pos));
    if (alive.length === 0) {
      this.selectedTarget = null;
      return;
    }
    const curIdx = alive.indexOf(this.selectedTarget);
    this.selectedTarget = alive[(curIdx + 1) % alive.length];
  }

  tryInteract() {
    if (this.player.pos.distanceTo(this.hermit.root.position) < 6.5) {
      this.openHermitDialogue();
      return;
    }
    if (!this.progress.spiritResolved && this.player.pos.distanceTo(this.spirit.root.position) < 7.5) {
      this.openDialogue('spirit_choice');
    }
  }

  openHermitDialogue() {
    if (this.questStage === 'TALK_HERMIT_START') this.openDialogue('hermit_start');
    else if (this.questStage === 'KILL_IMPS') this.openDialogue('hermit_during_imps');
    else if (this.questStage === 'MORAL_CHOICE') this.openDialogue('hermit_after_imps');
    else if (this.questStage === 'DEFEAT_BOSS') this.openDialogue('hermit_before_boss');
    else this.openDialogue('hermit_finale');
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

    if (action === 'accept_imps') {
      this.questStage = 'KILL_IMPS';
      sound.playQuestComplete();
      this.showBanner('Задание принято: Одолейте 3 Лесных Бесов на опушке!');
    } else if (action === 'choose_light') {
      this.applyMoralChoice('light');
    } else if (action === 'choose_dark') {
      this.applyMoralChoice('dark');
    } else if (action === 'after_devil_vision') {
      this.questStage = 'RETURN_HERMIT_FINALE';
      this.showBanner('Вернитесь к Отшельнику за разгадкой своей крови!');
    } else if (action === 'trigger_finale') {
      this.showChapterFinale();
    }
    this.updateQuestUI();
  }

  applyMoralChoice(path) {
    this.player.moralPath = path;
    this.progress.spiritResolved = true;
    this.spirit.chains.visible = false;
    sound.playQuestComplete();

    this.ui.moralBadge.classList.remove('hidden', 'light', 'dark');
    if (path === 'light') {
      this.ui.moralBadge.classList.add('light');
      this.ui.moralBadge.textContent = 'Путь Света';
      this.hero.auraRing.material.color.setHex(0x7ce8ff);
      this.hero.auraRing.material.opacity = 0.65;
      this.spirit.core.material.color.setHex(0xa8ffdb);
      this.showBanner('✨ Путь Света выбран! (+30% защиты и усиленная Печать Света)');
    } else {
      this.ui.moralBadge.classList.add('dark');
      this.ui.moralBadge.textContent = 'Путь Пепла';
      this.hero.auraRing.material.color.setHex(0xff5a22);
      this.hero.auraRing.material.opacity = 0.65;
      this.spirit.root.visible = false;
      this.showBanner('🔥 Путь Пепла выбран! (+30% урона Обгоревшей руки)');
    }

    this.questStage = 'DEFEAT_BOSS';
    this.gainXp(60);
    this.updateQuestUI();
  }

  showChapterFinale() {
    this.questStage = 'COMPLETED';
    this.updateQuestUI();
    sound.playQuestComplete();
    this.modalOpen = true;

    const pathDesc =
      this.player.moralPath === 'light'
        ? 'Вы избрали Путь Света, освободив Лесного Духа — небесная искра Архангела сияет в вас ярче.'
        : 'Вы избрали Путь Пепла, поглотив силу Духа — проклятое пламя в вашей руке пылает неукротимо.';

    this.ui.finaleText.textContent =
      'Вы пережили предательство Дьявола, одолели Трёхглавого Чёрного Змея и раскрыли главную тайну своей расколотой души: ' +
      'в ваших жилах течёт кровь Архангела.\n\n' +
      'Впереди — дорога в Княжий Град и новая встреча с Искусителем в Главе II!';

    this.ui.finaleSummary.innerHTML =
      `<b>Уровень героя:</b> ${this.player.level} · <b>Выбор души:</b> ${
        this.player.moralPath === 'light' ? '✨ Путь Света' : '🔥 Путь Пепла'
      }<br>${pathDesc}`;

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
    if (dir.lengthSq() < 0.01) {
      dir.set(Math.sin(this.player.yaw), 0, Math.cos(this.player.yaw));
    } else {
      dir.normalize();
    }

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
    if (!skill || this.player.skillCooldowns[idx] > 0) return;

    if (skill.requiresChain && this.player.chainTimer <= 0) {
      this.showBanner('Сначала используйте [2] Пепельный Коготь, чтобы открыть цепочку!');
      return;
    }

    if (skill.type === 'heal') {
      const healMult = this.player.moralPath === 'light' ? 1.35 : 1.0;
      const healAmount = Math.round(skill.heal * healMult);
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + healAmount);
      this.player.curse = Math.max(0, this.player.curse + skill.curseDelta);
      this.player.skillCooldowns[idx] = skill.cooldown;
      this.player.attackAnimTimer = 0.65;
      this.hero.playAnim('Spellcast_Raise', 0.08, true);
      sound.playHeal();
      this.spawnBurst(this.player.pos.clone().add(new THREE.Vector3(0, 1.3, 0)), skill.color, 24);
      this.spawnFloatingText(this.player.pos, `+${healAmount}`, 'heal');
      return;
    }

    if (!this.selectedTarget || !this.selectedTarget.alive) this.cycleTarget();
    const target = this.selectedTarget;
    if (!target || !target.alive) {
      this.showBanner('Нет цели поблизости! Нажмите Tab или подойдите к врагу.');
      return;
    }

    const dist = this.player.pos.distanceTo(target.pos);
    if (dist > skill.range + (target.isBoss ? 2.8 : 0)) {
      this.showBanner(`Цель слишком далеко для «${skill.name}»!`);
      return;
    }

    this.player.yaw = Math.atan2(target.pos.x - this.player.pos.x, target.pos.z - this.player.pos.z);
    this.player.attackAnimTimer = 0.55;
    if (skill.id === 'staff_strike') this.hero.playAnim('1H_Melee_Attack_Chop', 0.08, true);
    else if (skill.id === 'archangel_wing') this.hero.playAnim('Spellcast_Raise', 0.08, true);
    else this.hero.playAnim('Spellcast_Shoot', 0.08, true);
    this.player.skillCooldowns[idx] = skill.cooldown;

    const fireBonus =
      (skill.type === 'fire' || skill.type === 'chain_aoe') && this.player.moralPath === 'dark' ? 1.3 : 1.0;
    const curseBonus = 1 + (this.player.curse / 100) * 0.25;
    const levelBonus = 1 + (this.player.level - 1) * 0.14;
    const isCrit = Math.random() < 0.22;
    const rawDamage = Math.round(skill.damage * fireBonus * curseBonus * levelBonus * (isCrit ? 1.55 : 1.0));

    this.player.curse = Math.max(0, Math.min(100, this.player.curse + skill.curseDelta));
    if (this.player.curse >= 100) {
      this.player.hp = Math.max(1, this.player.hp - 10);
      this.spawnFloatingText(this.player.pos, 'Перегрев -10', 'enemy-hit');
    }

    if (skill.opensChain) this.player.chainTimer = skill.chainWindow;
    else if (skill.requiresChain) this.player.chainTimer = 0;

    if (skill.id === 'staff_strike') {
      sound.playStaffHit();
      this.damageEnemy(target, rawDamage, isCrit, 'normal');
      this.spawnBurst(target.pos.clone().add(new THREE.Vector3(0, 1.3, 0)), skill.color, 12);
    } else if (skill.id === 'ash_claw') {
      sound.playFireClaw();
      this.damageEnemy(target, rawDamage, isCrit, 'fire');
      this.spawnBurst(target.pos.clone().add(new THREE.Vector3(0, 1.3, 0)), skill.color, 22);
    } else if (skill.id === 'rift_burst') {
      sound.playRiftBurst();
      this.shakeTimer = 0.22;
      this.spawnShockwave(target.pos, skill.aoeRadius, 0xff451a);
      this.spawnBurst(target.pos.clone().add(new THREE.Vector3(0, 1.4, 0)), 0xff5a1f, 34);
      this.enemies.forEach((e) => {
        if (e.alive && e.pos.distanceTo(target.pos) <= skill.aoeRadius + (e.isBoss ? 2.2 : 0)) {
          this.damageEnemy(e, rawDamage, isCrit, 'fire');
        }
      });
    } else if (skill.id === 'archangel_wing') {
      sound.playArchangelWing();
      this.player.wingsTimer = 2.6;
      this.shakeTimer = 0.32;
      this.spawnShockwave(target.pos, skill.aoeRadius, 0xffe484);
      this.spawnBurst(target.pos.clone().add(new THREE.Vector3(0, 1.8, 0)), 0xffe484, 42);
      this.enemies.forEach((e) => {
        if (e.alive && e.pos.distanceTo(target.pos) <= skill.aoeRadius + (e.isBoss ? 2.4 : 0)) {
          this.damageEnemy(e, rawDamage, true, 'crit');
        }
      });
    }
  }

  damageEnemy(enemy, amount, isCrit, style) {
    if (!enemy.alive) return;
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
      this.showBanner('🔥 ФАЗА II: Трёхглавый Чёрный Змей впадает в ярость!');
      this.world.riftLight.color.setHex(0xff2211);
      this.world.riftLight.intensity = 12.0;
    }

    if (enemy.hp <= 0) this.killEnemy(enemy);
  }

  killEnemy(enemy) {
    enemy.alive = false;
    enemy.casting = null;
    enemy.model.root.visible = false;
    enemy.respawnTimer = enemy.isBoss ? 9999 : 18;
    if (this.selectedTarget === enemy) this.selectedTarget = null;

    this.spawnBurst(enemy.pos.clone().add(new THREE.Vector3(0, 1.5, 0)), 0xff8833, enemy.isBoss ? 60 : 24);
    this.gainXp(enemy.xp);

    if (enemy.id === 'imp' && this.questStage === 'KILL_IMPS') {
      this.progress.impsKilled = Math.min(3, this.progress.impsKilled + 1);
      this.updateQuestUI();
      if (this.progress.impsKilled >= 3) {
        this.questStage = 'MORAL_CHOICE';
        sound.playQuestComplete();
        this.showBanner('✦ Бесы повержены! Найдите Пленённого Духа на Древнем Капище (восток)');
        this.updateQuestUI();
      }
    }

    if (enemy.isBoss && !this.progress.bossDefeated) {
      this.progress.bossDefeated = true;
      this.clearTelegraphs();
      sound.playQuestComplete();
      this.showBanner('⚔️ Трёхглавый Чёрный Змей повержен!');
      setTimeout(() => this.openDialogue('devil_vision'), 1200);
    }
  }

  damagePlayer(amount) {
    if (this.player.dead || this.player.invulnTimer > 0) {
      if (this.player.invulnTimer > 0) {
        this.spawnFloatingText(this.player.pos, 'УКЛОНЕНИЕ!', 'heal');
      }
      return;
    }
    const defMult = this.player.moralPath === 'light' ? 0.7 : 1.0;
    const dmg = Math.max(1, Math.round(amount * defMult));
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
      this.player.xpToNext = Math.round(this.player.xpToNext * 1.45);
      this.player.maxHp += 30;
      this.player.hp = this.player.maxHp;
      sound.playQuestComplete();
      this.spawnBurst(this.player.pos.clone().add(new THREE.Vector3(0, 1.5, 0)), 0xffe484, 34);
      this.showBanner(`✦ НОВЫЙ УРОВЕНЬ ${this.player.level}! Здоровье и сила возросли!`);
    }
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
      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 8.5,
        2.2 + Math.random() * 6,
        (Math.random() - 0.5) * 8.5
      );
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
    this.bannerTimeout = setTimeout(() => this.ui.bannerToast.classList.add('hidden'), 3600);
  }

  updateQuestUI() {
    const st = QUEST_STAGES[this.questStage];
    if (!st) return;
    this.ui.questTitle.textContent = st.title;
    this.ui.questObjective.textContent =
      typeof st.objective === 'function' ? st.objective(this.progress) : st.objective;
  }

  updatePlayer(dt) {
    if (this.hero.mixer) this.hero.mixer.update(dt);
    if (!this.started || this.modalOpen || this.player.dead) return;

    for (let i = 0; i < this.player.skillCooldowns.length; i++) {
      if (this.player.skillCooldowns[i] > 0) {
        this.player.skillCooldowns[i] = Math.max(0, this.player.skillCooldowns[i] - dt);
      }
    }
    if (this.player.dashCooldown > 0) this.player.dashCooldown = Math.max(0, this.player.dashCooldown - dt);
    if (this.player.invulnTimer > 0) this.player.invulnTimer = Math.max(0, this.player.invulnTimer - dt);
    if (this.player.chainTimer > 0) this.player.chainTimer = Math.max(0, this.player.chainTimer - dt);
    if (this.player.attackAnimTimer > 0) this.player.attackAnimTimer = Math.max(0, this.player.attackAnimTimer - dt);
    if (this.player.wingsTimer > 0) this.player.wingsTimer = Math.max(0, this.player.wingsTimer - dt);

    this.player.curse = Math.max(0, this.player.curse - dt * 2.2);

    if (this.keys.KeyQ) this.camYaw += dt * 2.1;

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
        this.player.pos.addScaledVector(move, 8.6 * dt);
        const targetYaw = Math.atan2(move.x, move.z);
        let diff = targetYaw - this.player.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.player.yaw += diff * Math.min(1, dt * 12);
        moving = true;
      }
    }

    this.player.pos.x = Math.max(-78, Math.min(78, this.player.pos.x));
    this.player.pos.z = Math.max(-76, Math.min(40, this.player.pos.z));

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

    // Drive Pro KayKit Skeletal Animations
    if (this.player.attackAnimTimer <= 0 && this.player.dashTimer <= 0) {
      if (!this.player.onGround) this.hero.playAnim('Jump_Full_Short', 0.08, true);
      else this.hero.playAnim(moving ? 'Running_A' : 'Idle', 0.14);
    }

    // Rising ember sparks from Hero's Burned Hand
    this.emberTimer -= dt;
    if (this.emberTimer <= 0) {
      this.emberTimer = 0.12;
      const handPos = new THREE.Vector3(0.55, 1.05, 0.25)
        .applyAxisAngle(new THREE.Vector3(0, 1, 0), this.player.yaw)
        .add(this.player.pos);
      const ember = new THREE.Mesh(
        new THREE.SphereGeometry(0.045, 4, 4),
        new THREE.MeshBasicMaterial({ color: 0xff6b22 })
      );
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

    // Spectral Archangel Wings visual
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
          const castName = isPhase2 ? 'Ярость Трёх Глав (Огненный Обвал)' : 'Дыхание Пепла';
          e.casting = { name: castName, elapsed: 0, duration: castDuration };
          e.specialTimer = isPhase2 ? 3.8 : 5.4;
          sound.playBossRoar();

          this.spawnTelegraph(this.player.pos.x, this.player.pos.z, 4.4, castDuration, isPhase2 ? 38 : 28, castName);
          if (isPhase2) {
            for (let k = 0; k < 2; k++) {
              const ang = Math.random() * Math.PI * 2;
              this.spawnTelegraph(
                this.player.pos.x + Math.cos(ang) * 6.2,
                this.player.pos.z + Math.sin(ang) * 6.2,
                3.8,
                castDuration + 0.35,
                32,
                castName
              );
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

    if (this.selectedTarget && this.selectedTarget.alive) {
      const t = this.selectedTarget;
      this.ui.targetFrame.classList.remove('hidden');
      this.ui.targetFrame.classList.toggle('boss-frame', Boolean(t.isBoss));
      this.ui.targetName.textContent = t.isBoss ? `${t.name} · Фаза ${t.phase}` : t.name;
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
      this.targetRing.scale.setScalar(t.isBoss ? 2.8 : 1.0);
    } else {
      this.ui.targetFrame.classList.add('hidden');
      this.targetRing.visible = false;
    }

    this.ui.chainHint.classList.toggle('hidden', this.player.chainTimer <= 0);
    this.ui.skillSlots.forEach((slot, idx) => {
      const skill = SKILLS[idx];
      const cd = this.player.skillCooldowns[idx];
      const cdEl = slot.querySelector('.skill-cd');
      if (cd > 0) {
        cdEl.classList.add('active');
        cdEl.textContent = cd >= 1 ? Math.ceil(cd) : cd.toFixed(1);
      } else {
        cdEl.classList.remove('active');
        cdEl.textContent = '';
      }

      if (skill.requiresChain) {
        const ready = this.player.chainTimer > 0 && cd <= 0;
        slot.classList.toggle('chain-ready', ready);
        slot.classList.toggle('locked', !ready);
      }
    });

    const dashCdEl = this.ui.dashSlot.querySelector('.skill-cd');
    if (this.player.dashCooldown > 0) {
      dashCdEl.classList.add('active');
      dashCdEl.textContent = this.player.dashCooldown.toFixed(1);
    } else {
      dashCdEl.classList.remove('active');
    }

    if (this.player.pos.distanceTo(this.hermit.root.position) < 6.5) {
      this.ui.interactPrompt.classList.remove('hidden');
      this.ui.interactLabel.textContent = 'Поговорить с Отшельником';
    } else if (!this.progress.spiritResolved && this.player.pos.distanceTo(this.spirit.root.position) < 7.5) {
      this.ui.interactPrompt.classList.remove('hidden');
      this.ui.interactLabel.textContent = 'Обратиться к Пленённому Духу';
    } else {
      this.ui.interactPrompt.classList.add('hidden');
    }

    let closestZone = 'Чёрный Бор';
    let bestDist = 22;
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
    const scale = 1.1;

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
        ctx.fillText(label, p.x - 3, p.y - 6);
      }
    };

    drawDot(this.hermit.root.position.x, this.hermit.root.position.z, '#ffd740', 4.5, '!');
    if (!this.progress.spiritResolved) {
      drawDot(this.spirit.root.position.x, this.spirit.root.position.z, '#5ce6ff', 4.5, '✦');
    }
    this.enemies.forEach((e) => {
      if (!e.alive) return;
      drawDot(e.pos.x, e.pos.z, e.isBoss ? '#ff2e1f' : '#ff6b4a', e.isBoss ? 6 : 3.2, e.isBoss ? '☠' : '');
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
    this.hermit.questMarker.position.y = 3.15 + Math.sin(this.elapsed * 3.5) * 0.16;
    this.hermit.questMarker.rotation.y = this.elapsed * 1.6;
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
