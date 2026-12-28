import {PlanarWater} from '../engine/planar.js';
import {ScatteringPass} from '../engine/scattering.js';
import {Hollows} from './hollows.js';
import {Fields} from './fields.js';
import {advancePush,advanceStatus,resetReactions} from './reactions.js';
import {lightning} from './combatFx.js';
import {GuildSites,guildEvent,sworn} from './guilds.js';
import {Letters,mastery,awardMastery,tale,applyStyle} from './chronicle.js';
import {localLights} from '../engine/localLights.js';
import {wear,tickLooks} from './wardrobe.js';
import {loadWorkshop,gearValue,boost,quote,forge,bossLoot,difficulty} from './economy.js';
import {slots as gearSlots} from './legacy.js';
import {restore,drop,bonuses} from './legacy.js';
import {Order} from './order.js';
import {Pantheon,norseChapter} from './pantheon.js';
import {Battle} from './battle.js';
import {capacity,drawPack,rollPack,makeRoom} from './pack.js';
import {loadGems,gemStats,questGear,jeweler} from './gems.js';
import {beginTrial,openingTarget,rescue,defeatWarden} from './prologue.js';
import {Life} from './life.js';
import {mentors,nearbyMentor,buildMentors,trial} from './mentors.js';
import {traders,gearOffer,restock} from './traders.js';
import {market,rank,practice,readSchool} from './market.js';
import {dressScribe} from '../entities/scribe.js';
import {combatPose} from '../entities/combatMotion.js';
import {reveal,chestTrace} from './book.js';
import {assignRole, guarded, tactics} from './tactics.js';
import { dungeonLock } from './journey.js';
import { freshProgress, nextCampaign } from './campaign.js';
import { nextLevel, restoreExperience, discoveryXp, clearXp } from './progression.js';
import { activateFire, markRoom, showDeath, revive } from './checkpoints.js';
import { resetArena, tickArena, arenaCamera } from './arena.js';
import { roomCount, encounter, buildTrial, tickTrial, useTrial, prompt as trialPrompt, hint as trialHint } from './trials.js';
import { regionAt, restriction, bossPages, pageLabel, migrateJourney } from './journey.js';
import {connect,gameReady,gameplay,dungeonBreak} from './portal.js';
import {flush} from './cloud.js';
import {book as giftBook,calendar,contract,trophy,weeklyAttack} from './almanac.js';
import {Metrics} from './metrics.js';
import { setupSlots, writeSlot, restoreSlots, metricsKey } from './saveSlots.js';
import { Spells } from './spells.js';
import { IntroCutscene } from './introCutscene.js';
import { ShipLaunchCutscene } from './shipCutscene.js';
import { SettingsAndPerfSystem } from '../systems/settingsAndPerfSystem.js';
import { WorldEventSystem } from '../systems/worldEventSystem.js';
import { CombatAndSpecSystem } from '../systems/combatAndSpecSystem.js';
import { EndgameSystem } from '../systems/endgameSystem.js';
import { JournalSystem } from '../systems/journalSystem.js';
import { CombatUiSystem } from '../systems/combatUiSystem.js';
import { MinimapSystem } from '../systems/minimapSystem.js';
import { GatherableSystem } from '../systems/gatherableSystem.js';
import { LootAndJuiceSystem } from '../systems/lootAndJuiceSystem.js';
import { CompanionAndBountySystem } from '../systems/companionAndBountySystem.js';
import { WingFlightSystem } from '../systems/wingFlightSystem.js';
import { AtmosphereSystem } from '../systems/atmosphereSystem.js';
import { EpicMagicVfxSystem } from '../systems/epicMagicVfxSystem.js';
import { SagaUnificationSystem } from '../systems/sagaUnificationSystem.js';
import { QuestChainSystem } from '../systems/questChainSystem.js';
import { SkyrimTwistsSystem } from '../systems/skyrimTwistsSystem.js';
import { DenseGameplaySystem } from '../systems/denseGameplaySystem.js';
import { OpeningHookSystem } from '../systems/openingHookSystem.js';
import { EndgameProgressionSystem } from '../systems/endgameProgressionSystem.js';
import { WorldMapArtSystem } from '../systems/worldMapArtSystem.js';
import { DialoguePortraitSystem } from '../systems/dialoguePortraitSystem.js';
import { StoryCutsceneSystem } from './storyCutscenes.js';
import { WORLD_RADIUS, FRONTIER } from '../data/frontier.js';
import { DUNGEONS } from '../data/dungeons.js';
import { CONTINENTS, TALENT_TREE, DEVIL_TRIALS, SKY_GOD_QUESTS } from '../data/continents.js';
import { FACTIONS, RANGED_PERKS, FACTION_DIALOGUES } from '../data/factions.js';
import { RESOURCES, CRAFTED_ITEMS, GEAR_RECIPES, FOOD_RECIPES } from '../data/crafting.js';
import { SEVEN_DRAGONS } from '../data/dragons.js';
Object.assign(ITEMS, CRAFTED_ITEMS);
import { buildDungeonInstance } from '../world/dungeonBuilder.js';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createColorGradePass } from '../engine/colorGrade.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  SKILLS, skillMana, skillReach, shotMana,
  DIVINE_STONES,
  ITEMS,
  ENEMY_TEMPLATES,
  WORLD_LOCATIONS,
  STORY_STEPS,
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
  createKingModel,
  createVillagerModel,
  createSpiritModel,
  createEnemyModel,
  createMountModel,
  createQuestMarkerSprite,
  createAskeladdModel,
  createJarlIceModel,
  createEmperorGoldModel,
  createPirateCrewModel,
  createScientistModel,
  createArchangelGodModel
} from '../entities/models.js';

export class BroakDangerSoulGame {
  constructor() {
    this.container = document.getElementById('game-container');
    this.ready = false;
    this.started = false;
    this.counterTime = 0;
    this.combatCue = document.getElementById('combat-cue');
    this.bearing = document.getElementById('bearing');
    this.modalOpen = false;
    this.clock = new THREE.Clock();
    this.elapsed = 0;

    this.keys = {};
    this.isOrbiting = false;
    this.lastMouse = { x: 0, y: 0 };
    // Start looking FORWARD (-Z) from behind the hero's back toward the Hermit & open world!
    this.camYaw = 0;
    this.camPitch = 0.46;
    this.targetCamYaw = 0;
    this.targetCamPitch = 0.46;
    this.camDistance = 14.5;
    this.shakeTimer = 0;
    this.autoRun = false;
    this.cameraShake = localStorage.getItem('bds_camera_shake') !== 'off';
    this.routeTarget = null;
    this.rideLift = 0;
    this.airshipFlight = null;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.hitLane = 0;

    this.player = {
      pos: new THREE.Vector3(0, getTerrainHeight(0, 42), 42),
      velY: 0,
      onGround: true,
      yaw: Math.PI,
      hp: 160,
      baseMaxHp: 140,
      maxHp: 160,
      curse: 0,
      level: 1,
      xp: 0,
      xpToNext: nextLevel(1),
      gold: 30,
      potions: 3,
      potionCooldown: 0,
      mana: 100,
      maxMana: 100,
      manaPotions: 3,
      antiBurnTimer: 0,
      peaceArtifacts: false,
      moralPath: null,
      pagesCount: 0, // 0..50 Bible Pages -> Unlocks Dark Entity [8] at 50!
      talentPoints: 1, // +1 per level-up, Devil Trials & God Quests!
      talents: {},
      trialBuffs: { damage: 0, maxHp: 0, defense: 0, crit: 0, lifesteal: 0, bossDamageMult: 0, hpPenaltyPct: 0 },
      shards: 3,
      reputation: { rus: 0, ice: 0, gold: 0, pirates: 0, god: 0 }, // 0..100 -> Faction & God Gifts!
      school:{}, lessonLevel:1, lessons:0,
      rangedLevel: 1,
      rangedXp: 0,
      rangedXpToNext: 60,
      rangedCooldown: 0,
      rangedShotCount: 0,
      craftingLevel: 1,
      craftingXp: 0,
      craftingXpToNext: 60,
      resources: { iron_ore: 3, frost_crystal: 0, gold_ingot: 0, dragon_scale: 0, dragon_heart: 0, herbs: 3, meat: 2, honey: 1 },
      foodBag: { food_hermit_soup: 1 },
      activeFoodBuff: null, // { id, name, icon, remaining, buff }
      specialization: null, // 6 specializations
      setPieces: [],        // 4-piece Armor Sets
      infusedArm: false,    // Artifact I (Devil Part I): 200 Block Shield (90% dmg absorbed into block, 10% to HP!)
      blockShield: 0,
      maxBlockShield: 200,
      infusedHeart: false,  // Artifact II (Devil Part II): Heart of Eclipse (+30% dmg, +20% lifesteal, Second Wind revive!)
      secondWindCd: 0,
      hasBibleCover: false, // Final Boss (Hermit · True Devil Part III) drops the Sacred Bible Cover!
      mounted: false,
      unlockedStones: [], // 'fire', 'lightning', 'water', 'air'
      activeStone: null,
      stoneCooldown: 0,
      darkEntityTimer: 0,
      darkEntityCooldown: 0,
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

    this.storyIndex = 0;
    this.progress = freshProgress();
    this.stats = { kills: 0, maxCombo: 0, elementalCombos: 0, eventsCompleted: 0, darkPowerUses: 0, playSeconds: 0 };

    this.activeDungeon = null;
    this.overworldEnemies = [];
    this.overworldReturnPos = null;

    this.enemies = [];
    this.selectedTarget = null;
    this.lockOn = false;
    this.vfxList = [];
    this.telegraphs = [];
    this.emberTimer = 0;
    this.campfireHealTimer = 0;
    this.autosaveTimer = 0;
    this.collectedPageIds = new Set();

    this.initRendererAndComposer();
    this.settingsSys = new SettingsAndPerfSystem(this);
    this.worldEventSys = new WorldEventSystem(this);
    this.combatSpecSys = new CombatAndSpecSystem(this);
    this.endgameSys = new EndgameSystem(this);
    this.journalSys = new JournalSystem(this);
    this.combatUiSys = new CombatUiSystem(this);
    this.minimapSys = new MinimapSystem(this);
    this.lootJuiceSys = new LootAndJuiceSystem(this);
    this.companionBountySys = new CompanionAndBountySystem(this);
    this.storyCutscenes = new StoryCutsceneSystem(this);
    this.initUI();
    this.initEvents();
    document.body.classList.add('quiet-screen');
    this.bootstrap().catch(error=>{
      this.ready=false;
      console.error('Ошибка запуска игры',error);
      const button=document.getElementById('btn-start');
      button.textContent='Ошибка запуска · Повторить';
      button.disabled=false;
      button.onclick=()=>location.reload();
    });
  }

  getHeroStats() {
    const eq = [
      ITEMS[this.player.equipped.weapon],
      ITEMS[this.player.equipped.stigma],
      ITEMS[this.player.equipped.relic]
    ].filter(Boolean);

    const isDarkEntity = this.player.darkEntityTimer > 0;
    const tb = this.player.trialBuffs || {};
    let bonusDamage = Math.floor(this.player.pagesCount * 1.2) + (tb.damage || 0);
    let bonusHp = this.player.pagesCount * 3 + (tb.maxHp || 0);
    let crit = 0.18 + (tb.crit || 0);
    let defense = (isDarkEntity && this.player.moralPath==='light' ? .18 : 0) + (this.player.moralPath === 'light' ? 0.30 : 0.0) + (tb.defense || 0);
    let lifesteal = (isDarkEntity ? (this.player.moralPath==='light' ? .12 : .25) : 0) + (tb.lifesteal || 0);
    let speed = isDarkEntity ? 12.2 : 9.2;
    let cdr = 0;
    if (this.player.pagesCount>=30) {
      if (this.progress.bookRune==='force') bonusDamage+=16;
      if (this.progress.bookRune==='ward') defense+=.06;
      if (this.progress.bookRune==='time') cdr+=.08;
    }
    let healMult = 1.0;
    let bossDamageMult = 1.0 + (tb.bossDamageMult || 0);
    const seal=this.player.engravings?.[this.player.equipped.weapon];
    if(seal==='blacksmith')crit+=.04;
    if(seal==='iceSmith')defense+=.05;
    if(seal==='goldSmith')bossDamageMult+=.10;
    let xpGoldMult = 1.0;
    let darkBonusSec = 0;

    // Apply all unlocked Talent Tree ranks!
    for (const tal of TALENT_TREE) {
      const r = (this.player.talents && this.player.talents[tal.id]) || 0;
      if (r <= 0) continue;
      const eff = tal.effect(r);
      if (eff.maxHp) bonusHp += eff.maxHp;
      if (eff.defense) defense += eff.defense;
      if (eff.damage) bonusDamage += eff.damage;
      if (eff.crit) crit += eff.crit;
      if (eff.lifesteal) lifesteal += eff.lifesteal;
      if (eff.speed) speed += eff.speed;
      if (eff.cdr) cdr += eff.cdr;
      if (eff.healMult) healMult += eff.healMult;
      if (eff.bossDamageMult) bossDamageMult += eff.bossDamageMult;
      if (eff.xpGoldMult) xpGoldMult += eff.xpGoldMult;
      if (eff.darkBonusSec) darkBonusSec += eff.darkBonusSec;
    }

    // Apply Faction Gifts (unlocked at 100% Faction Authority!)
    const rep = this.player.reputation || {};
    let frostSpear = false;
    let doubleShot = (this.player.rangedLevel || 1) >= 6;
    Object.values(FACTIONS).forEach((f) => {
      if ((rep[f.id] || 0) >= 100) {
        const b = f.bonus;
        if (b.defense) defense += b.defense;
        if (b.healMult) healMult += b.healMult;
        if (b.damage) bonusDamage += b.damage;
        if (b.crit) crit += b.crit;
        if (b.maxHp) bonusHp += b.maxHp;
        if (b.cdr) cdr += b.cdr;
        if (b.xpGoldMult) xpGoldMult += b.xpGoldMult;
        if (b.speed) speed += b.speed;
        if (b.lifesteal) lifesteal += b.lifesteal;
        if (b.frostSpear) frostSpear = true;
        if (b.doubleShot) doubleShot = true;
      }
    });


    const craftPowerMult = 1 + ((this.player.craftingLevel || 1) - 1) * 0.05;
    Object.keys(this.player.equipped).forEach((slotKey) => {
      const item = ITEMS[this.player.equipped[slotKey]];
      if (!item || !item.stats) return;
      bonusDamage+=gearValue(this.player,item.id,'damage');
      bonusHp+=gearValue(this.player,item.id,'maxHp');
      crit+=gearValue(this.player,item.id,'crit');
      defense+=gearValue(this.player,item.id,'defense');
      lifesteal+=gearValue(this.player,item.id,'lifesteal');
      speed += item.stats.speed || 0;
    });

    // Apply Active Food Buff stats!
    if (this.player.activeFoodBuff && this.player.activeFoodBuff.remaining > 0) {
      const fb = this.player.activeFoodBuff.buff || {};
      if (fb.damage) bonusDamage += Math.round(fb.damage * craftPowerMult);
      if (fb.maxHp) bonusHp += Math.round(fb.maxHp * craftPowerMult);
      if (fb.crit) crit += fb.crit;
      if (fb.defense) defense += fb.defense;
      if (fb.speed) speed += fb.speed;
      if (fb.cdr) cdr += fb.cdr;
    }

    // Apply Specialization + 4-Piece Armor Sets + Hero Fortress Aura!
    const spB = this.combatSpecSys ? this.combatSpecSys.getSpecBonus() : {};
    const setB = this.combatSpecSys ? this.combatSpecSys.getSetBonuses() : {};
    const fortLvl = this.progress.fortressLevel || 0;
    bonusDamage += (spB.damage || 0) + (setB.damage || 0) + fortLvl * 15;
    bonusHp += (spB.maxHp || 0) + (setB.maxHp || 0) + fortLvl * 80;
    crit += (spB.crit || 0) + (setB.crit || 0);
    defense += (spB.defense || 0) + (setB.defense || 0);
    lifesteal += spB.lifesteal || 0;
    speed += (spB.speed || 0) + (setB.speed || 0);
    cdr += (spB.cdr || 0) + (setB.cdr || 0);
    healMult += spB.healMult || 0;
    bossDamageMult += spB.bossDamageMult || 0;

    // Apply Infused Body Artifacts from defeated Devil Soul Parts!
    if (this.player.peaceArtifacts) {
      defense += 0.22;
      bonusDamage += 35;
    }
    if (this.player.infusedHeart) {
      bonusDamage += Math.round(bonusDamage * 0.30) + 45;
      lifesteal += 0.20;
    }

    if(sworn(this,'mages'))cdr+=.08;
    if(sworn(this,'ash'))lifesteal+=.04;
    if(sworn(this,'order'))bonusHp+=100;
    const letters=this.progress.letters;
    if(letters?.[0]===0)bonusHp+=30;
    if(letters?.[0]===1)bonusDamage+=5;
    if(letters?.[2]===1)bossDamageMult+=.08;
    const extra=bonuses(this);
    bonusDamage+=extra.damage+(this.progress.ragnarok===4?12:0);
    bonusHp+=extra.hp+(this.progress.ragnarok===3?60:0);
    crit+=extra.crit;defense+=extra.armor;lifesteal+=extra.life;bossDamageMult+=extra.boss;
    const jewels=gemStats(this);
    bonusHp+=jewels.hp;
    defense+=jewels.armor;
    const rune=this.player.workshop?.active;
    if(rune===2)lifesteal+=.05;
    if(rune===4)defense+=.08;
    if(rune===5)cdr+=.10;
    if(rune===6)bonusHp+=160;
    if(rune===7)bossDamageMult+=.18;
    if(rune===9)healMult+=.35;
    if(rune===10)bonusDamage+=25;
    if(rune===11)speed+=1.8;
    if(rune===12)defense=Math.max(0,defense-.10);
    this.player.maxMana=100+jewels.mp+(rune===3?60:0);
    this.player.mana=Math.min(this.player.mana,this.player.maxMana);
    const rawMaxHp = this.player.baseMaxHp + (this.player.level - 1) * 32 + bonusHp;
    const maxHp = Math.max(80, Math.round(rawMaxHp * (1 - (tb.hpPenaltyPct || 0))));
    this.player.maxHp = maxHp;
    const power=Math.round(Math.max(75,maxHp*.22)*healMult);
    if (this.ui?.potionSlot && power!==this.lastPotionPower) {
      this.lastPotionPower=power;
      this.ui.potionSlot.title='Зелье лечения [F] · +'+power+' HP';
    }
    if (this.player.hp > maxHp) this.player.hp = maxHp;

    const mountBonus = this.player.mounted && !this.activeDungeon ? (this.life?.fast ? 2.25 : 1.8) : 1.0;

    return {
      bonusDamage:bonusDamage+(this.life?.bonus||0),
      magicPower:bonusDamage+(this.life?.bonus||0)+jewels.magic+(rune===1?12:0),
      precision:jewels.precision,
      magicAccuracy:jewels.aim,
      magicCrit:Math.min(.85,crit+jewels.crit+(rune===8 ? .10 : 0)+(isDarkEntity ? .2 : 0)),
      damageMult: (isDarkEntity ? 1.8 : 1.0)*(rune===12?1.12:1)*(this.endgameSys?.getWeaponDamageMult() || 1),
      maxHp,
      crit: Math.min(0.85, crit + (isDarkEntity ? 0.2 : 0)),
      defense: Math.min(0.75, defense),
      lifesteal:Math.min(.45,lifesteal),
      speed: (speed + (this.player.wingsTimer > 0 ? 3.0 : 0)) * mountBonus,
      cdr: Math.min(0.45, cdr),
      healMult, potionPower:power,
      bossDamageMult,
      xpGoldMult,
      darkBonusSec,
      frostSpear,
      doubleShot
    };
  }

  initRendererAndComposer() {
    this.scene = new THREE.Scene();
    this.selectLights=localLights(this.scene);
    this.spells = new Spells(this.scene,()=>this.settingsSys?.settings.battleFx??1);
    this.camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.2, 420);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(1);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    // Keep vibrant toon colors rich and non-faded
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.container.appendChild(this.renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.58;
    pmrem.dispose();

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.mirror=new PlanarWater();
    this.scattering=new ScatteringPass(this);
    for(const rt of [this.composer.renderTarget1,this.composer.renderTarget2]){
      rt.depthTexture=new THREE.DepthTexture(rt.width,rt.height);
    }
    this.composer.addPass(this.scattering);
    // Subtle bloom so magic/highlights glow gently without washing out vivid colors
    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.20, 0.35, 0.92);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());
    // Display-space grade after the single ACES + sRGB transform.
    this.colorGrade = createColorGradePass();
    this.colorGrade.setIntensity(1);
    this.composer.addPass(this.colorGrade.pass);

    this.textures = createStylizedTextures();
    this.raycaster = new THREE.Raycaster();
  }

  async bootstrap() {
    const startBtn = document.getElementById('btn-start');
    startBtn.disabled=true;
    const platform=connect(this);
    await new Promise(resolve=>setTimeout(resolve,0));
    this.models = await loadAllModels((done, total) => {
      startBtn.textContent = `Загрузка 3D-мира (${done}/${total})…`;
    });
    for(const [key,name] of [['tree_pine','Pine'],['tree_birch','Birch']]){
      const tree=this.models.towns?.scene.getObjectByName('Town'+name);
      if(tree)this.models[key]={scene:tree.clone()};
    }
    if (this.models.q_tree_birch?.scene) this.models.tree_birch = this.models.q_tree_birch;
    if (this.models.q_tree_oak?.scene) this.models.tree_oak = this.models.q_tree_oak;
    startBtn.textContent='Подготовка ландшафта…';
    const breathe=()=>new Promise(resolve=>setTimeout(resolve,0));
    await breathe();
    this.world = await buildWorld(this.scene, this.textures, this.models,breathe);
    startBtn.textContent='Подготовка персонажей…';
    await breathe();
    await restoreSlots(await platform);
    this.saves = setupSlots();
    const d = this.saves.data;
    if (d) {
      Object.assign(this.progress,d.progress);
      if(d.progress.odinLeaf==null){
        const prev=d.progress;
        this.progress.odinLeaf=[...(prev.clearedDungeons||[]),...(prev.inheritedPages||[])].includes('dungeon_sun_temple');
      }
      if (!d.progress.altars) delete this.progress.altars;
      migrateJourney(this.progress);
      if (d.reputation?.god>=100 || this.progress.soulRestored) this.progress.godGiftWings=true;
    }
    this.initEntities();
    for (const e of this.enemies) {
      if (!e.alive || (e.isPriestBoss && this.progress.priestDefeated) ||
          (e.id==='boss_serpent' && this.progress.bossDefeated)) e.model.root.visible = e.alive = false;
    }
    for (const a of this.world.skyAltars) {
      if (!this.progress.altars.includes(a.index)) continue;
      a.completed = true;
      a.orb.material.color.setHex(0xffe875);
      a.aLight.color.setHex(0xffe875);
    }
    restore(this);
    loadGems(this);
    this.loadSave();
    wear(this).catch(console.warn);
    this.metrics=new Metrics(metricsKey(this.saves.slot));
    const refreshGift=()=>{
      const ready=giftBook(this).last<calendar().day;
      const btn=document.getElementById('btn-open-quests');
      btn.classList.toggle('has-gift',ready);
      btn.title=ready?'В журнале доступен ежедневный дар':'Журнал заданий';
    };
    refreshGift();
    setInterval(refreshGift,60000);
    this.refreshGift=refreshGift;
    this.pantheon=new Pantheon(this);
    this.order=new Order(this);
    this.letters=new Letters(this);
    this.guildSites=new GuildSites(this);
    this.life=new Life(this);
    this.battle=new Battle(this);
    this.fields=new Fields(this);
    this.hollows=new Hollows(this);
    this.fields.mount(document.getElementById('field-tools'));
    if(d?.combat){
      for(const k of ['ink','soul'])if(Number.isFinite(d.combat[k]))this.battle[k]=Math.max(0,Math.min(100,d.combat[k]));
    }
    this.dress?.(this.player,0);
    this.getHeroStats();
    this.player.hp = this.player.maxHp;
    startBtn.textContent='Подготовка освещения…';
    await breathe();
    this.updateCamera(0);
    this.world.weather.update(this.player.pos,0,0,false,this.zoneMood,this.renderer.domElement.height);
    this.selectLights(this.camera,this.settingsSys.settings.quality);
    // Warm shader variants in small batches without reparenting scene nodes.
    const batch=new THREE.Group(),visible=[];
    this.scene.traverseVisible(obj=>{if(obj.material)visible.push(obj)});
    while(visible.length){
      batch.children=visible.splice(0,200);
      await this.renderer.compileAsync(batch,this.camera,this.scene);
      await breathe();
    }
    this.ready = true;
    requestAnimationFrame(()=>this.animate());
    startBtn.textContent=this.saves.broken?'Выберите другой слот':this.saves.caption;
    startBtn.disabled=!!this.saves.broken;
    gameReady();
  }

  resumeJourney() {
    const d = this.saves.data;
    if (!d) return;
    const p = this.progress;
    if (p.peaceStep>=3.5 && this.demonAdvisor) this.demonAdvisor.root.visible=false;
    if (p.peaceStep===2 && p.advisorTaskStarted) this.handleDialogueAction('peace_hunt_provocateurs');
    if (p.shipStep===3 && !p.askeladdMateDefeated) this.handleDialogueAction('askeladd_duel');
    if (!d.position) return;
    const [x,y,z] = d.position;
    if (d.run) {
      const portal = this.world.dungeonPortals.find(a=>a.id===d.run.id);
      this.enterDungeon(portal,d.run);
      if (!this.activeDungeon) return;
    } else if (restriction(regionAt(x,z),p)) return;
    this.player.pos.set(x,y,z);
    this.hero.root.position.copy(this.player.pos);
    this.player.hp = Math.min(this.player.maxHp,Math.max(1,d.hp));
    this.player.yaw = d.yaw;
    this.camYaw = this.targetCamYaw = d.camera ?? 0;
  }

  saveGame({newCampaign=false}={}) {
    if (!this.started || this.player.dead || this.airshipFlight || this.saves.broken) return false;
    try {
      const data = {
        version: 9, position:(this.fields?.savePosition()??this.player.pos).toArray(), hp:this.player.hp,
        yaw:this.player.yaw, camera:this.camYaw, food:this.player.activeFoodBuff,
        curse:this.player.curse, cooldowns:this.player.skillCooldowns,
        run:this.activeDungeon ? {
          id:this.activeDungeon.def.id, mode:this.activeDungeon.mode, hunt:this.activeDungeon.hunt, room:this.activeDungeon.roomIndex,
          bookUsed:!!this.activeDungeon.bookUsed, wave:this.activeDungeon.waveIndex, cleared:this.activeDungeon.cleared,
          checkpoint:this.activeDungeon.checkpoint, introduced:this.activeDungeon.introduced,
          puzzle:this.activeDungeon.puzzle,feats:this.activeDungeon.feats,
          seconds:this.activeDungeon.seconds,boons:[...(this.denseSys?.activeBoons||[])],chosen:this.activeDungeon.chosen,
          foes:this.enemies.filter(e=>e.isDungeonEnemy && e.alive && !e.summon).map(e=>({
            slot:e.slot,omenIn:e.omenIn,omenStep:e.omenStep,armor:e.armor,revived:e.revived,raised:e.raised,pos:e.pos.toArray(),hp:e.hp,phase:e.phase,stagger:e.stagger,staggerStunned:e.staggerStunned,
            attackTimer:e.attackTimer,specialTimer:e.specialTimer,stunTimer:e.stunTimer,
            frost:e.frost,frostLock:e.frostLock,burn:e.burn ? {...e.burn} : null
          }))
        } : null,
        worldHour: this.world.weather.hour,
        level: this.player.level,
        xp: this.player.xp,
        xpToNext: this.player.xpToNext,
        gold: this.player.gold,
        potions: this.player.potions,
        mana:this.player.mana, barrierRemaining:Math.max(0,(this.barrierCd||0)-this.elapsed),
        manaPotions: this.player.manaPotions,
        peaceArtifacts: this.player.peaceArtifacts,
        moralPath: this.player.moralPath,
        pagesCount: this.player.pagesCount,
        talentPoints: this.player.talentPoints,
        talents: this.player.talents,
        trialBuffs: this.player.trialBuffs,
        shards: this.player.shards,
        workshop: this.player.workshop,
        reputation: this.player.reputation,
        engravings:this.player.engravings,
        school:this.player.school,lessonLevel:this.player.lessonLevel,lessons:this.player.lessons,
        rangedLevel: this.player.rangedLevel,
        rangedXp: this.player.rangedXp,
        rangedXpToNext: this.player.rangedXpToNext,
        craftingLevel: this.player.craftingLevel,
        craftingXp: this.player.craftingXp,
        craftingXpToNext: this.player.craftingXpToNext,
        resources: this.player.resources,
        foodBag: this.player.foodBag,
        specialization: this.player.specialization,
        setPieces: this.player.setPieces,
        infusedArm: this.player.infusedArm,
        infusedHeart: this.player.infusedHeart,
        hasBibleCover: this.player.hasBibleCover,
        stats: this.stats,
        openedChests: this.world.chests.filter(c => c.opened).map(c => c.id),
        collectedPageIds: Array.from(this.collectedPageIds),
        combat:{ink:this.battle?.ink||0,soul:this.battle?.soul||0},
        gems:this.gems,legacy:this.legacy,
        unlockedStones: this.player.unlockedStones,
        activeStone: this.player.activeStone,
        equipped: this.player.equipped,
        packBonus:this.player.packBonus||0,
        inventory: this.player.inventory,
        storyIndex: this.storyIndex,
        progress: this.progress,
        v1Systems: {
          companionBounty: this.companionBountySys?.getSaveState?.() || null,
          questChains: this.questChainSys?.getSaveState?.() || null,
          twists: this.twistsSys?.getSaveState?.() || null,
          godGiftWings: Boolean(this.progress?.godGiftWings),
          guideTarget: this.sagaSys?.guideTarget || null
        }
      };
      const snapshot = newCampaign
        ? nextCampaign({...data,hp:this.player.maxHp},[0,getTerrainHeight(0,42),42])
        : data;
      writeSlot(this.saves.slot,snapshot);
      return true;
    } catch (error) {
      console.error(error);
      this.showBanner('Ошибка сохранения · проверьте свободное место в браузере');
      return false;
    }
  }

  loadSave() {
    try {
      const d = this.saves.data;
      if (!d) return;
      if (Number.isFinite(d.worldHour) && d.worldHour>=0 && d.worldHour<24) this.world.weather.hour = d.worldHour;
      this.player.activeFoodBuff = d.food ?? null;
      this.player.curse = d.curse || 0;
      if (Array.isArray(d.cooldowns)) this.player.skillCooldowns = d.cooldowns;
      this.player.level = d.level || 1;
      this.player.packBonus=[1,2,3].includes(d.packBonus)?d.packBonus:0;
      restoreExperience(this.player,d);
      this.player.gold = d.gold ?? 30;
      this.player.potions = d.potions ?? 3;

      this.barrierCd=(this.elapsed||0)+(d.barrierRemaining||0);
      this.player.manaPotions = d.manaPotions ?? 3;
      this.player.peaceArtifacts = !!d.peaceArtifacts;
      this.player.moralPath = d.moralPath || null;
      this.player.talentPoints = d.talentPoints ?? 1;
      this.player.talents = d.talents || {};
      this.player.trialBuffs = { damage: 0, maxHp: 0, defense: 0, crit: 0, lifesteal: 0, bossDamageMult: 0, hpPenaltyPct: 0, ...(d.trialBuffs || {}) };
      this.player.shards = d.shards ?? 3;

      this.player.reputation = { rus: 0, ice: 0, gold: 0, pirates: 0, god: 0, ...(d.reputation || {}) };
      this.player.engravings=Object.fromEntries(Object.entries(d.engravings||{}).filter(([id,k])=>
        ITEMS[id]?.slot==='weapon' && traders[k]?.forge));
      this.player.school=readSchool(d.school);
      this.player.lessonLevel=d.lessonLevel || 0;
      this.player.lessons=Number.isInteger(d.lessons)?Math.max(0,Math.min(5,d.lessons)):0;
      this.player.rangedLevel = d.rangedLevel || 1;
      this.player.rangedXp = d.rangedXp || 0;
      this.player.rangedXpToNext = d.rangedXpToNext || 60;
      this.player.craftingLevel = d.craftingLevel || 1;
      this.player.craftingXp = d.craftingXp || 0;
      this.player.craftingXpToNext = d.craftingXpToNext || 60;
      this.player.resources = { iron_ore: 3, frost_crystal: 0, gold_ingot: 0, dragon_scale: 0, dragon_heart: 0, herbs: 3, meat: 2, honey: 1, ...(d.resources || {}) };
      this.player.foodBag = d.foodBag || { food_hermit_soup: 1 };
      this.player.specialization = d.specialization || null;
      this.player.setPieces = d.setPieces || [];
      this.player.infusedArm = !!d.infusedArm;
      this.player.blockShield = this.player.infusedArm ? 200 : 0;
      this.player.infusedHeart = !!d.infusedHeart;
      this.player.hasBibleCover = !!d.hasBibleCover;
      this.stats = { ...this.stats, ...(d.stats || {}) };
      if (d.v1Systems) {
        this.companionBountySys?.loadSaveState?.(d.v1Systems.companionBounty);
        this.questChainSys?.loadSaveState?.(d.v1Systems.questChains);
        this.twistsSys?.loadSaveState?.(d.v1Systems.twists);
        if (d.v1Systems.godGiftWings) this.progress.godGiftWings = true;
        const guide=d.v1Systems.guideTarget;
        const hunt=guide?.huntId&&DUNGEONS.find(d=>d.id===guide.huntId);
        if (guide?.chapter && Number.isFinite(guide.x) && Number.isFinite(guide.z) &&
            (guide.chapter!=='hunt'||(hunt&&contract(this,hunt)!=null))) this.sagaSys.setGuideTarget(guide);
      }
      if ((this.progress.devilPartsDefeated || 0) >= 2 && !this.progress.devilDefeated) {
        this.activateBurningStartTwist();
      }
      this.player.unlockedStones = d.unlockedStones || [];
      this.player.inventory = d.inventory || ['temple_staff', 'birch_amulet', 'novice_robe'];
      this.player.equipped = d.equipped || { weapon: 'temple_staff', stigma: 'birch_amulet', relic: 'novice_robe' };
      restore(this,d.legacy);
      loadWorkshop(this.player,d);
      loadGems(this,d.gems);
      this.player.maxMana=100+gemStats(this).mp+(this.player.workshop.active===3?60:0);
      this.player.mana=Number.isFinite(d.mana)?Math.max(0,Math.min(this.player.maxMana,d.mana)):this.player.maxMana;
      this.storyIndex = d.storyIndex || 0;


      for (const chest of this.world.chests) {
        if (d.openedChests?.includes(chest.id)) this.markChestOpened(chest);
      }
      if (Array.isArray(d.collectedPageIds)) {
        this.collectedPageIds = new Set(d.collectedPageIds);
        (this.world.biblePages || []).forEach((p) => {
          if (this.collectedPageIds.has(p.id)) {
            p.collected = true;
            p.group.visible = false;
          }
        });
        this.player.pagesCount = Math.min(50, Math.max(d.pagesCount || 0, this.collectedPageIds.size));
      }

      if (d.activeStone && this.player.unlockedStones.includes(d.activeStone)) {
        this.socketDivineStone(d.activeStone, true);
      } else {
        const wep = ITEMS[this.player.equipped.weapon];
        if (wep && wep.visual) this.hero.setWeaponVisual(wep.visual);
      }
      this.hero.setArmorVisual?.(this.player.equipped.relic, this.player.equipped.weapon);
      if (this.player.moralPath) {
        this.ui.moralBadge.classList.remove('hidden', 'light', 'dark');
        this.ui.moralBadge.classList.add(this.player.moralPath);
        this.ui.moralBadge.textContent = this.player.moralPath === 'light' ? 'Свет' : 'Пепел';
        this.hero.auraRing.material.color.setHex(this.player.moralPath === 'light' ? 0x7ce8ff : 0xff5a22);
        this.hero.auraRing.material.opacity = 0.65;
        if (this.progress.spiritResolved) this.spirit.chains.visible = false;
        if (this.player.moralPath === 'dark') this.spirit.root.visible = false;
      }
    } catch (err) {
      console.error(err);
      this.saves.broken = true;
      const btn = document.getElementById('btn-start');
      btn.disabled = true;
      btn.textContent = 'Ошибка загрузки · выберите другой слот';
    }
  }

  initEntities() {
    this.hero = createHeroModel(this.models);
    this.hero.root.position.copy(this.player.pos);
    this.hero.root.rotation.y = this.player.yaw;
    this.scene.add(this.hero.root);
    this.pose=combatPose(this.hero);
    this.dress=dressScribe(this.hero,this.models.scribe);
    this.dress?.(this.player,0);

    this.targetRing = new THREE.Mesh(
      new THREE.RingGeometry(1.08, 1.36, 32),
      new THREE.MeshBasicMaterial({ color: 0xff3b2f, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
    );
    this.targetRing.rotation.x = -Math.PI / 2;
    this.targetRing.visible = false;
    this.scene.add(this.targetRing);

    // NPC 1: Hermit
    const hx = WORLD_LOCATIONS.hermitHut.x - 1.5, hz = WORLD_LOCATIONS.hermitHut.z + 0.5;
    this.hermit = createHermitModel(this.models);
    this.hermit.root.position.set(hx, getTerrainHeight(hx, hz), hz);
    this.scene.add(this.hermit.root);

    // NPC 2: Brother Seraphim (Chapel SE)
    const cx = WORLD_LOCATIONS.chapel.x - 2.4, cz = WORLD_LOCATIONS.chapel.z + 2.2;
    this.seraphim = createHermitModel(this.models,'monk');
    this.seraphim.root.position.set(cx, getTerrainHeight(cx, cz), cz);
    this.seraphim.root.rotation.y = -0.8;
    this.scene.add(this.seraphim.root);

    // NPC 3: Blacksmith Dobrynya (West Outpost Castle)
    const ox = WORLD_LOCATIONS.westCastle.x, oz = WORLD_LOCATIONS.westCastle.z;
    this.blacksmith = createBlacksmithModel(this.models);
    this.blacksmith.root.position.set(ox, getTerrainHeight(ox, oz), oz);
    this.blacksmith.root.rotation.y = 0.65;
    this.scene.add(this.blacksmith.root);

    // NPC 4: Captive Spirit (Ancient Shrine East)
    const sx = WORLD_LOCATIONS.ancientShrine.x, sz = WORLD_LOCATIONS.ancientShrine.z;
    this.spirit = createSpiritModel();
    this.spirit.root.position.set(sx, getTerrainHeight(sx, sz), sz);
    this.scene.add(this.spirit.root);

    // NPC 5: Prince Yaropolk (Wounded Knight at Crossroads)
    const yx = -24, yz = 24;
    this.yaropolk = createBlacksmithModel(this.models,'guard');
    this.yaropolk.root.position.set(yx, getTerrainHeight(yx, yz), yz);
    this.yaropolk.root.rotation.y = 0.9;
    this.scene.add(this.yaropolk.root);

    // NPC 6: Seer Zlata (Wise Woman by the Spirit Pond)
    const zx = 41, zz = -12;
    this.zlata = createHermitModel(this.models,'seer');
    this.zlata.root.position.set(zx, getTerrainHeight(zx, zz), zz);
    this.zlata.root.rotation.y = -0.6;
    this.scene.add(this.zlata.root);

    // QUEST MERCHANT SAVVA (Starting Location beside Hermit Hut!)
    this.merchantSavva = createVillagerModel(this.models,'merchant');
    this.merchantSavva.root.position.set(7, getTerrainHeight(7, 34), 34);
    this.merchantSavva.root.rotation.y = -0.7;
    this.scene.add(this.merchantSavva.root);

    // NPC 7: King Vsevolod in Expanded Knyazhy Fort!
    const kx = WORLD_LOCATIONS.royalCity.x, kz = WORLD_LOCATIONS.royalCity.z + 15;
    this.king = createKingModel(this.models);
    this.king.root.position.set(kx, getTerrainHeight(kx, kz), kz);
    this.king.root.rotation.y = Math.PI;
    this.scene.add(this.king.root);

    // CONTINENT II (ICE KINGDOM): Jarl Ragnar + Demon Advisor Malgor + Ice Blacksmith Bjorn!
    const ic = CONTINENTS.ice.castle;
    this.jarl = createJarlIceModel(this.models);
    this.jarl.root.position.set(ic.x, getTerrainHeight(ic.x, ic.z - 12), ic.z - 12);
    this.scene.add(this.jarl.root);

    this.demonAdvisor = createHermitModel(this.models,'spy');
    this.demonAdvisor.root.position.set(ic.x - 7, getTerrainHeight(ic.x - 7, ic.z - 10), ic.z - 10);
    this.demonAdvisor.root.rotation.y = 0.5;
    this.scene.add(this.demonAdvisor.root);

    this.iceSmith = createBlacksmithModel(this.models);
    this.iceSmith.root.position.set(ic.x + 18, getTerrainHeight(ic.x + 18, ic.z + 6), ic.z + 6);
    this.iceSmith.root.rotation.y = -Math.PI / 2;
    this.scene.add(this.iceSmith.root);

    // CONTINENT III (GOLDEN EMPIRE): Emperor Svyatoslav + Gold Master Miroslav!
    const gc = CONTINENTS.gold.castle;
    this.emperor = createEmperorGoldModel(this.models);
    this.emperor.root.position.set(gc.x, getTerrainHeight(gc.x, gc.z - 12), gc.z - 12);
    this.scene.add(this.emperor.root);

    this.goldSmith = createBlacksmithModel(this.models);
    this.goldSmith.root.position.set(gc.x - 18, getTerrainHeight(gc.x - 18, gc.z + 6), gc.z + 6);
    this.goldSmith.root.rotation.y = Math.PI / 2;
    this.scene.add(this.goldSmith.root);

    // SCIENTIST ARKHIP (Solntsegrad Castle — Custom 3D Astrolabe Model!)
    this.scientist = createScientistModel(this.models);
    this.scientist.root.position.copy(this.world.scientistPos);
    this.scientist.root.rotation.y = -Math.PI / 2;
    this.scene.add(this.scientist.root);

    // PIRATE CAPTAIN ASKELADD (Pirate Cove — Custom 3D Pirate Captain Model!)
    this.askeladd = createAskeladdModel(this.models);
    this.askeladd.root.position.copy(this.world.askeladdPos);
    this.askeladd.root.rotation.y = Math.PI;
    this.scene.add(this.askeladd.root);

    // 4 SIDE NPCs across Continents II & III (Guard Erik, Malgor's Spy, Apprentice Luka, Boatswain Torvald)
    this.guardErik = createBlacksmithModel(this.models);
    this.guardErik.root.position.set(ic.x + 36, getTerrainHeight(ic.x + 36, ic.z), ic.z);
    this.guardErik.root.rotation.y = -Math.PI / 2;
    this.scene.add(this.guardErik.root);

    this.malgorSpy = createVillagerModel(this.models,'spy');
    this.malgorSpy.root.position.set(ic.x - 32, getTerrainHeight(ic.x - 32, ic.z + 22), ic.z + 22);
    this.malgorSpy.root.rotation.y = 0.8;
    this.scene.add(this.malgorSpy.root);

    this.apprenticeLuka = createVillagerModel(this.models,'scholar');
    const lPos = this.world.scientistPos;
    this.apprenticeLuka.root.position.set(lPos.x - 6, getTerrainHeight(lPos.x - 6, lPos.z + 4), lPos.z + 4);
    this.scene.add(this.apprenticeLuka.root);

    this.boatswainTorvald = createPirateCrewModel(this.models);
    const tPos = this.world.askeladdPos;
    this.boatswainTorvald.root.position.set(tPos.x + 9, getTerrainHeight(tPos.x + 9, tPos.z + 2), tPos.z + 2);
    this.boatswainTorvald.root.rotation.y = -0.8;
    this.scene.add(this.boatswainTorvald.root);

    // 3D Mount (Spectral Steed [G] — +80% speed!) attached to hero root
    this.mount = createMountModel();
    this.mount.root.visible = false;
    this.hero.root.add(this.mount.root);

    // Archangel / God 3D Model at Sky Islands Throne + Interactive 3D Gatherable Nodes
    if (this.world.godThronePos) {
      this.archangelGod = createArchangelGodModel(this.models);
      this.archangelGod.root.position.copy(this.world.godThronePos);
      this.scene.add(this.archangelGod.root);
    }
    buildMentors(this);
    this.gatherableSystem = new GatherableSystem(this);
    this.wingFlightSys = new WingFlightSystem(this);
    this.atmosphereSys = new AtmosphereSystem(this);
    this.epicVfxSys = new EpicMagicVfxSystem(this);
    this.sagaSys = new SagaUnificationSystem(this);
    this.questChainSys = new QuestChainSystem(this);
    this.twistsSys = new SkyrimTwistsSystem(this);
    this.denseSys = new DenseGameplaySystem(this);
    this.openingHookSys = new OpeningHookSystem(this);
    this.endgameSys = new EndgameProgressionSystem(this);
    this.worldMapArtSys = new WorldMapArtSystem(this);
    this.dialoguePortraitSys = new DialoguePortraitSystem();
    this.world.dungeonPortals.find(d=>d.index===12).ring.parent.visible=(this.progress.devilPartsDefeated||0)>=2;

    // Classic WoW / Aion 3D Floating Quest Markers (! / ?) above major NPCs!
    const addMarker = (parent, y = 4.4) => {
      const mExcl = createQuestMarkerSprite('!', '#ffd740');
      const mTurn = createQuestMarkerSprite('?', '#66ffbb');
      mExcl.position.y = y;
      mTurn.position.y = y;
      mTurn.visible = false;
      parent.add(mExcl, mTurn);
      return { excl: mExcl, turn: mTurn };
    };
    this.questMarkers = {
      hermit: addMarker(this.hermit.root, 4.1),
      king: addMarker(this.king.root, 4.6),
      jarl: addMarker(this.jarl.root, 4.6),
      emperor: addMarker(this.emperor.root, 4.6),
      scientist: addMarker(this.scientist.root, 4.2),
      askeladd: addMarker(this.askeladd.root, 4.6),
      advisor: addMarker(this.demonAdvisor.root, 4.2)
    };

    // Living Townspeople across ALL 3 Kingdoms (8 Fort + 4 Ice Castle + 4 Gold Castle!)
    this.villagers = [];
    const rc = WORLD_LOCATIONS.royalCity;
    const vConfigs = [
      {x:6,z:38,patrolX:-3,patrolZ:33},
      {x:-4,z:28,patrolX:8,patrolZ:27},
      { x: rc.x - 12, z: rc.z - 22, patrolX: rc.x - 12, patrolZ: rc.z + 18 },
      { x: rc.x + 12, z: rc.z - 18, patrolX: rc.x + 12, patrolZ: rc.z + 16 },
      { x: rc.x - 18, z: rc.z - 2, patrolX: rc.x + 10, patrolZ: rc.z - 2 },
      { x: rc.x - 20, z: rc.z - 16, patrolX: rc.x - 20, patrolZ: rc.z - 16 },
      { x: rc.x + 18, z: rc.z - 20, patrolX: rc.x + 18, patrolZ: rc.z - 20 },
      { x: rc.x - 8, z: rc.z + 8, patrolX: rc.x + 8, patrolZ: rc.z + 8 },
      { x: rc.x - 22, z: rc.z + 10, patrolX: rc.x - 14, patrolZ: rc.z + 24 },
      { x: rc.x + 16, z: rc.z + 22, patrolX: rc.x + 4, patrolZ: rc.z + 22 },
      // Ice Kingdom citizens
      { x: ic.x - 12, z: ic.z - 6, patrolX: ic.x - 12, patrolZ: ic.z + 14 },
      { x: ic.x + 12, z: ic.z - 6, patrolX: ic.x + 12, patrolZ: ic.z + 14 },
      // Gold Kingdom citizens
      { x: gc.x - 12, z: gc.z - 6, patrolX: gc.x - 12, patrolZ: gc.z + 14 },
      { x: gc.x + 12, z: gc.z - 6, patrolX: gc.x + 12, patrolZ: gc.z + 14 }
    ];
    vConfigs.forEach((vc, idx) => {
      const vm = createVillagerModel(this.models,['citizen','artisan','baker'][idx%3]);
      const vy = getTerrainHeight(vc.x, vc.z);
      vm.root.position.set(vc.x, vy, vc.z);
      this.scene.add(vm.root);
      this.villagers.push({
        model: vm,
        start: new THREE.Vector3(vc.x, vy, vc.z),
        end: new THREE.Vector3(vc.patrolX, getTerrainHeight(vc.patrolX, vc.patrolZ), vc.patrolZ),
        pos: new THREE.Vector3(vc.x, vy, vc.z),
        dir: 1,
        speed: 2.2 + (idx % 2) * 0.5
      });
    });

    this.spawnEnemies();
  }

  getGroundY(x, z) {
    return this.activeDungeon ? this.activeDungeon.baseY : getTerrainHeight(x, z);
  }

  // Every spawn uses its base stats once. Restored dungeon HP is applied afterwards.
  registerEnemy(enemy, alreadyScaled=false) {
    const factor = 1 + .5 * this.progress.ngPlusLevel;
    if (!alreadyScaled && factor>1) {
      enemy.maxHp = Math.round(enemy.maxHp*factor);
      enemy.hp = Math.round(enemy.hp*factor);
      enemy.damage = Math.round(enemy.damage*factor);
    }
    this.enemies.push(enemy);
  }

  spawnEnemies() {
    this.enemies.forEach((e) => this.scene.remove(e.model.root));
    this.enemies = [];
    const spawns = [
      { type: 'imp', x: -8, z: 4 }, { type: 'imp', x: 7, z: -2 }, { type: 'imp', x: -4, z: -12 },
      { type: 'imp', x: 18, z: 14 }, { type: 'imp', x: -26, z: 14 },
      // Road guards along the long journey to Knyazhy Fort!
      { type: 'imp', x: -6, z: 95 }, { type: 'wolf', x: 7, z: 132 }, { type: 'wolf', x: -8, z: 168 },
      { type: 'wolf', x: -16, z: -28 }, { type: 'wolf', x: 18, z: -32 },
      { type: 'wolf', x: 48, z: -50 }, { type: 'wolf', x: 68, z: -54 },
      { type: 'wolf_leader', x: WORLD_LOCATIONS.wolfDen.x, z: WORLD_LOCATIONS.wolfDen.z },
      { type: 'wolf', x: WORLD_LOCATIONS.goldenGrove.x - 6, z: WORLD_LOCATIONS.goldenGrove.z + 4 },
      { type: 'elite_knight', x: WORLD_LOCATIONS.pogostCastle.x, z: WORLD_LOCATIONS.pogostCastle.z },
      { type: 'elite_knight', x: WORLD_LOCATIONS.frostPass.x, z: WORLD_LOCATIONS.frostPass.z },
      { type: 'possessed_priest', x: WORLD_LOCATIONS.royalChurch.x - 3, z: WORLD_LOCATIONS.royalChurch.z },
      { type: 'boss_serpent', x: WORLD_LOCATIONS.bossCastle.x, z: WORLD_LOCATIONS.bossCastle.z - 4 }
    ];

    spawns.forEach((sp, idx) => {
      const tpl = ENEMY_TEMPLATES[sp.type];
      const model = createEnemyModel(sp.type, this.models, tpl.modelKey || sp.type);
      const y = getTerrainHeight(sp.x, sp.z);
      model.root.position.set(sp.x, y, sp.z);
      this.scene.add(model.root);
      this.registerEnemy({
        uid: idx, ...tpl, hp: tpl.maxHp, home: new THREE.Vector3(sp.x, y, sp.z), pos: new THREE.Vector3(sp.x, y, sp.z),
        model, alive: true, respawnTimer: 0, attackTimer: 0.6, stunTimer: 0, hitFlash: 0, phase: 1, specialTimer: 4.5, casting: null
      });
    });

    // SPAWN THE 6 OPEN-WORLD ANCIENT DRAGONS (Dragon VI is inside Dungeon VII: Dragon's Nest -> 7 total!)
    SEVEN_DRAGONS.filter((dr) => !dr.inDungeonId).forEach((dr) => {
      const model = createEnemyModel('dragon_boss', this.models, 'dragon_boss');
      model.meshRoot.scale.setScalar(dr.scale);
      model.baseScale = dr.scale;
      const y = getTerrainHeight(dr.x, dr.z);
      model.root.position.set(dr.x, y, dr.z);
      this.scene.add(model.root);
      this.registerEnemy({
        id: dr.id,
        name: dr.name,
        level: dr.level,
        maxHp: dr.hp,
        hp: dr.hp,
        damage: dr.damage,
        speed: dr.speed,
        aggroRange: 28,
        attackRange: 5.0,
        attackCooldown: 1.55,
        xp: dr.xp,
        goldMin: dr.gold,
        goldMax: dr.gold + 100,
        isBoss: true,
        isDragon: true,
        worldDragonId: dr.id,
        model,
        pos: new THREE.Vector3(dr.x, y, dr.z),
        home: new THREE.Vector3(dr.x, y, dr.z),
        alive: true,
        stunTimer: 0,
        attackTimer: 1.0,
        specialTimer: 4.2,
        casting: null,
        phase: 1,
        hitFlash: 0,
        respawnTimer: 90
      });
    });
  }

  initUI() {
    this.ui = {
      titleScreen: document.getElementById('title-screen'),
      hud: document.getElementById('hud'),
      storyStepTitle: document.getElementById('story-step-title'),
      storyStepObj: document.getElementById('story-step-obj'),
      compassDist: document.getElementById('compass-dist'),
      avatarGlyph: document.getElementById('avatar-glyph'),
      playerLevel: document.getElementById('player-level'),
      playerHpBar: document.getElementById('player-hp-bar'),
      playerHpText: document.getElementById('player-hp-text'),
      playerCurseBar: document.getElementById('player-curse-bar'),
      playerCurseText: document.getElementById('player-curse-text'),
      playerXpBar: document.getElementById('player-xp-bar'),
      pagesCount: document.getElementById('pages-count'),
      goldCount: document.getElementById('gold-count'),
      potionCount: document.getElementById('potion-count'),
      potionSlotCount: document.getElementById('potion-slot-count'),
      moralBadge: document.getElementById('moral-badge'),
      stoneBadge: document.getElementById('stone-badge'),
      targetFrame: document.getElementById('target-frame'),
      targetName: document.getElementById('target-name'),
      lockButton: document.getElementById('lock-target'),
      rangeHint: document.getElementById('range-hint'),
      targetLevel: document.getElementById('target-level'),
      targetHpBar: document.getElementById('target-hp-bar'),
      targetHpText: document.getElementById('target-hp-text'),
      bossCastWrap: document.getElementById('boss-cast-wrap'),
      bossCastBar: document.getElementById('boss-cast-bar'),
      bossCastText: document.getElementById('boss-cast-text'),
      runButton: document.getElementById('run-button'),
      focusButton: document.getElementById('focus-button'),
      weather: document.getElementById("weather-time"),
      zoneName: document.getElementById('zone-name'),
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
      mapModal: document.getElementById('map-modal'),
      worldmapCtx: document.getElementById('worldmap-canvas').getContext('2d'),
      fastTravelList: document.getElementById('fast-travel-list'),
      inventoryModal: document.getElementById('inventory-modal'),
      stonesRow: document.getElementById('stones-row'),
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
      stoneSlot: document.getElementById('stone-slot'),
      stoneSlotIcon: document.getElementById('stone-slot-icon'),
      stoneSlotName: document.getElementById('stone-slot-name'),
      stoneSlotLock: document.getElementById('stone-slot-lock'),
      darkEntitySlot: document.getElementById('dark-entity-slot'),
      darkEntityLock: document.getElementById('dark-entity-lock'),
      potionSlot: document.getElementById('potion-slot'),
      dashSlot: document.getElementById('dash-slot')
    };
  }

  initEvents() {
    document.getElementById('btn-start').addEventListener('click', () => {
      if (!this.ready) return;
      this.metrics.event('start');
      this.clock.getDelta();
      try { sound.init(); } catch(error) { console.warn('Звук недоступен',error); }
      this.ui.titleScreen.classList.add('hidden');
      beginTrial(this);
      this.resumeJourney();
      if (!this.progress.introSeen) {
        this.introCutscene = new IntroCutscene(this.scene, this.camera, this.hero, this.models, () => {
          this.progress.introSeen = true;
          if(!this.progress.hermitPageClaimed)this.progress.opening='wait';
          this.started = true;
          this.ui.hud.classList.remove('hidden');
          this.showBanner('📜 Очнувшись у Избы Отшельника, подойди к нему [E] за 1-м уцелевшим листом Кодекса!');
          this.saveGame();
        });
        this.introCutscene.start();
      } else {
        this.started = true;
        this.ui.hud.classList.remove('hidden');
        rescue(this);
        if (this.progress.legacyAltars && !this.progress.altars.length) this.showBanner('Старое сохранение · подтвердите маяки по порядку, начиная с западного');
        else if (!this.activeDungeon) this.showBanner('Удерживайте 1 для ударов · X — Дальняя атака · Shift — Уклонение');
      }
    });

    window.addEventListener('pagehide',()=>{this.saveGame();flush()});
    document.addEventListener('visibilitychange',()=>{ this.clock.getDelta(); if (document.hidden) {this.saveGame();flush()} });
    document.getElementById('save-now').onclick = e => {
      e.target.textContent = this.saveGame() ? 'Сохранено ✓' : 'Не сохранено';
      flush();
      setTimeout(()=>e.target.textContent='Сохранить',1600);
    };
    document.getElementById('to-title').onclick = () => {
      if (this.saveGame()) location.reload();
    };
    document.getElementById('btn-open-map').addEventListener('click', () => this.toggleWorldMap());
    document.getElementById('btn-close-map').addEventListener('click', () => this.toggleWorldMap(false));
    document.getElementById('btn-open-inv').addEventListener('click', () => this.toggleInventory());
    document.getElementById('btn-close-inv').addEventListener('click', () => this.toggleInventory(false));
    document.getElementById('mentor-open').onclick=()=>this.meetTeacher();
    document.getElementById('wallet-open').onclick=()=>{
      if(this.started && !this.modalOpen && !this.player.dead)this.openShop(null);
    };
    document.getElementById('btn-close-shop').addEventListener('click', () => { this.ui.shopModal.classList.add('hidden'); this.modalOpen = false; });
    document.getElementById('btn-respawn').addEventListener('click', () => this.respawnPlayer());
    document.getElementById('btn-continue-world').addEventListener('click', () => { this.ui.finaleModal.classList.add('hidden'); this.modalOpen = false; });
    document.getElementById('btn-restart').addEventListener('click', () => window.location.reload());

    this.ui.skillSlots.forEach((slot) => slot.addEventListener('click', () => this.useSkill(Number(slot.dataset.skill))));
    this.ui.stoneSlot.addEventListener('click', () => this.useDivineStoneSkill());
    this.ui.darkEntitySlot.addEventListener('click', () => this.activateDarkEntity());
    this.ui.potionSlot.addEventListener('click', () => this.usePotion());
    this.ui.dashSlot.addEventListener('click', () => this.triggerDash());

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.composer.setSize(window.innerWidth, window.innerHeight);
      this.settingsSys.applyAll();
    });

    this.ui.lockButton.onclick = () => this.toggleLock();
    const menu=document.getElementById('field-menu');
    const setMenu=open=>{
      menu.setAttribute('aria-expanded',String(open));
      this.ui.hud.classList.toggle('expanded',open);
    };
    menu.onclick=()=>setMenu(menu.getAttribute('aria-expanded')!=='true');
    window.addEventListener('pointerdown',ev=>{
      if (!ev.target.closest('#top-left-stack')) setMenu(false);
    });
    this.ui.runButton.onclick = () => this.toggleRun();
    const questLinkBtn = document.getElementById('quest-link-btn');
    if (questLinkBtn) questLinkBtn.onclick = () => this.followQuestLink();
    this.ui.focusButton.onclick = () => this.faceWaypoint();
    window.addEventListener('blur', () => {
      this.autoRun = false;
      this.chargeStart=this.pendingCast=null;
      this.keys = {};
      this.isOrbiting = false;
      if (this.started && !this.modalOpen && !this.platformPaused && !this.storyCutscenes?.active) this.toggleInventory(true);
    });
    window.addEventListener('keydown', (e) => {
      if(this.platformPaused)return;
      const code = e.code;
      if(this.fitting){
        if(code==='Escape')this.fitting.close?.();
        return;
      }
      if (code === 'Tab' && this.started && !this.modalOpen) e.preventDefault();
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if(this.introCutscene?.active){
        if(code==='Digit7'&&this.introCutscene.stage===3)this.introCutscene.advance();
        return;
      }
      if(document.getElementById('jeweler')?.open)return;
      if(this.letters?.panel.open||this.order?.panel.open||this.pantheon?.panel.open||this.battle?.panel.open)return;
      if(this.life?.open){if(code==='Escape'||code==='Backslash')this.life.close();return;}
      if(this.started&&!this.player.dead&&!this.modalOpen){
        if(['Digit9','KeyZ','KeyQ'].includes(code)&&this.battle.input(code))return;
        if(code==='Comma'||code==='Period'){
          if(!e.repeat)this.fields.cast(code==='Comma');
          return;
        }
        if(code==='Semicolon')return this.order.open();
        if(code==='Backslash')return this.life.show();
        if(code==='Minus')return this.life.scroll();
      }
      if (this.modalOpen && [this.ui.dialogueModal, this.ui.finaleModal, this.ui.deathModal]
        .some(el => !el.classList.contains('hidden'))) return;
      this.keys[code] = true;
      if (!this.started || this.player.dead) return;
      if (['KeyW','KeyS','ArrowUp','ArrowDown','KeyE','Escape'].includes(code)) this.autoRun = false;
      if (!this.modalOpen && code === 'KeyL') return this.toggleLock();
      if (!this.modalOpen && code === 'Escape') {
        this.lockOn = false;
        this.selectedTarget = null;
        this.keys.KeyX = false;
      }
      if (!this.modalOpen && ['KeyV','KeyQ','ArrowLeft','ArrowRight'].includes(code)) this.lockOn = false;
      if (code === 'Escape' && this.storyCutscenes?.active) return this.storyCutscenes.stopCutscene();
      if (!this.modalOpen && code === 'KeyZ') return this.faceWaypoint();
      if (!this.modalOpen && code === 'KeyK') {
        this.cameraShake = !(this.cameraShake&&this.settingsSys.settings.cameraShake);
        this.settingsSys.settings.cameraShake=this.cameraShake;
        this.settingsSys.save();
        localStorage.setItem('bds_camera_shake', this.cameraShake ? 'on' : 'off');
        this.showBanner(this.cameraShake ? 'Тряска камеры включена' : 'Тряска камеры отключена');
        return;
      }
      if (code === 'KeyH' && !this.modalOpen) {
        this.ui.hud.classList.toggle('hidden');
        return;
      }
      const kb = this.settingsSys?.settings.keybinds || {};
      if(code==='BracketRight' && !this.modalOpen)return this.meetTeacher();
      if(code==='BracketLeft' && !this.modalOpen) return this.openShop(null);
      if (code === 'KeyI') return this.toggleInventory();
      if (code === 'KeyM') return this.toggleWorldMap();
      if (code === (kb.talents || 'KeyT')) return this.toggleTalents();
      if (code === (kb.journal || 'KeyJ')) return this.toggleQuestLog();
      if (code === (kb.craft || 'KeyP')) return this.toggleCraftModal();
      if (code === 'KeyO') return this.toggleSettingsModal();
      if (code === 'KeyU' && !this.modalOpen) return this.combatSpecSys?.activateDragonForm();
      if (code === 'KeyY' && !this.modalOpen) return this.eatQuickFood();
      if (code==='Backquote' && !this.modalOpen) return this.ui.runButton.click();
      if (code==='Slash' && !this.modalOpen) return this.startGuard();
      if (code === 'KeyB' && !this.modalOpen) return this.useManaPotion();
      if (code === 'KeyN' && !this.modalOpen) return this.useAntiBurnPotion();
      if (code === 'Space' && !this.modalOpen && this.wingFlightSys?.handleSpaceKey()) return;
      if (code === (kb.mount || 'KeyG') && !this.modalOpen) return this.toggleMount();
      if (code === (kb.ranged || 'KeyX') && !this.modalOpen) return this.useRangedAttack();
      if (code === 'Escape' && this.modalOpen) {
        this.ui.inventoryModal.classList.add('hidden');
        this.ui.mapModal.classList.add('hidden');
        this.ui.shopModal.classList.add('hidden');
        document.getElementById('talent-modal')?.classList.add('hidden');
        document.getElementById('airship-modal')?.classList.add('hidden');
        document.getElementById('quest-log-modal')?.classList.add('hidden');
        document.getElementById('craft-modal')?.classList.add('hidden');
        document.getElementById('settings-modal')?.classList.add('hidden');
        this.modalOpen = false;
        return;
      }
      if (this.modalOpen) return;

      if (code === 'Tab') { e.preventDefault(); this.cycleTarget(); }
      else if (code === (kb.interact || 'KeyE')) this.tryInteract();
      else if (code === 'KeyF') this.usePotion();
      else if (code === 'KeyR') this.useDivineStoneSkill();
      else if (code === 'KeyV') {
        this.targetCamYaw += Math.PI;
        this.showBanner('🔄 Разворот камеры на 180°');
      } else if (code === 'KeyC') {
        if (document.pointerLockElement === this.renderer.domElement) {
          document.exitPointerLock();
        } else {
          this.renderer.domElement.requestPointerLock?.();
          this.showBanner('🎥 Свободный обзор трекпадом включён (ESC или C — выключить)');
        }
      }
      else if (code === 'Digit8') this.activateDarkEntity();
      else if (code === 'ShiftLeft' || code === 'ShiftRight') this.triggerDash();
      else if (code === 'Digit1') this.useSkill(0);
      else if (code === 'Digit2' && !this.keys.guard) this.chargeStart=this.elapsed;
      else if (code === 'Digit3') this.useSkill(2);
      else if (code === 'Digit4') this.useSkill(3);
      else if (code === 'Digit5') this.useSkill(4);
      else if (code === 'Digit6') this.useSkill(5);
      else if (code === 'Digit7') this.useSkill(6);
      else if (code === 'Digit0') {
        const muted = sound.toggleMute();
        this.showBanner(muted ? '🔇 Звук выключен' : '🔊 Звук включён');
      }
    });

    window.addEventListener('keyup', (e) => { this.keys[e.code] = false;
      if (e.code==='Slash') this.keys.guard=false;
      if (e.code==='Digit2' && this.chargeStart!=null) {
        const held=this.elapsed-this.chargeStart;
        this.chargeStart=null;
        this.useSkill(1,held);
      }
    });

    const dom = this.renderer.domElement;
    dom.addEventListener('contextmenu', (e) => e.preventDefault());
    // Left drag or trackpad rotates the camera. Right button guards.
    // Short click (<6px drag) selects enemy/NPC.
    this.dragDist = 0;
    dom.addEventListener('mousedown', (e) => {
      if(this.platformPaused)return;
      if (!this.started || this.modalOpen) return;
      sound.init();
      if (e.button===2) return this.startGuard();
      if (e.button === 0) {
        this.isOrbiting = true;
        this.dragDist = 0;
        this.lastMouse = { x: e.clientX, y: e.clientY };
      }
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button===2) this.keys.guard=false;
      if (this.isOrbiting && e.button === 0 && this.dragDist < 6) {
        this.handleWorldClick(e);
      }
      if (e.button === 0 || e.button === 2) this.isOrbiting = false;
    });
    window.addEventListener('mousemove', (e) => {
      if (!this.started || this.modalOpen) return;
      if (document.pointerLockElement === dom) {
        if (Math.abs(e.movementX) > 2) this.lockOn = false;
        this.targetCamYaw -= e.movementX * 0.0048;
        this.targetCamPitch = Math.max(0.10, Math.min(1.18, this.targetCamPitch + e.movementY * 0.004));
        return;
      }
      if (!this.isOrbiting) return;
      const dx = e.clientX - this.lastMouse.x, dy = e.clientY - this.lastMouse.y;
      this.dragDist += Math.hypot(dx, dy);
      this.lastMouse = { x: e.clientX, y: e.clientY };
      if (this.dragDist > 6 && dx) this.lockOn = false;
      this.targetCamYaw -= dx * 0.008;
      this.targetCamPitch = Math.max(0.10, Math.min(1.18, this.targetCamPitch + dy * 0.006));
    });
    // Two-finger trackpad horizontal swipe smoothly rotates camera 360°; vertical scroll zooms!
    dom.addEventListener('wheel', (e) => {
      if (!this.started || this.modalOpen) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) * 0.65 && Math.abs(e.deltaX) > 1) {
        this.lockOn = false;
        this.targetCamYaw -= e.deltaX * 0.006;
      } else {
        this.camDistance = Math.max(6.5, Math.min(28, this.camDistance + e.deltaY * 0.01));
      }
    }, { passive: true });

    document.getElementById('btn-open-talents')?.addEventListener('click', () => this.toggleTalents());
    document.getElementById('btn-close-talents')?.addEventListener('click', () => this.toggleTalents(false));
    document.getElementById('btn-open-quests')?.addEventListener('click', () => this.toggleQuestLog());
    document.getElementById('btn-close-quests')?.addEventListener('click', () => this.toggleQuestLog(false));
    document.getElementById('btn-open-craft')?.addEventListener('click', () => this.toggleCraftModal());
    document.getElementById('btn-close-craft')?.addEventListener('click', () => this.toggleCraftModal(false));
    document.getElementById('btn-open-settings')?.addEventListener('click', () => this.toggleSettingsModal());
    document.getElementById('btn-close-settings')?.addEventListener('click', () => this.toggleSettingsModal(false));
    document.getElementById('btn-mana-pot')?.addEventListener('click', () => this.useManaPotion());
    document.getElementById('btn-toggle-mount')?.addEventListener('click', () => this.toggleMount());
    document.getElementById('ranged-slot')?.addEventListener('click', () => this.useRangedAttack());
    document.getElementById('btn-close-airship')?.addEventListener('click', () => {
      document.getElementById('airship-modal')?.classList.add('hidden');
      this.modalOpen = false;
    });
  }

  // ===== DIVINE STAFF STONES (Lightning, Fire, Water, Air) =====
  unlockDivineStone(stoneId) {
    if (!DIVINE_STONES[stoneId]) return;
    if (!this.player.unlockedStones.includes(stoneId)) {
      this.player.unlockedStones.push(stoneId);
    }
    this.socketDivineStone(stoneId);
  }

  socketDivineStone(stoneId, silent = false) {
    const stone = DIVINE_STONES[stoneId];
    if (!stone || !this.player.unlockedStones.includes(stoneId)) return;
    this.player.activeStone = stoneId;
    const wep = ITEMS[this.player.equipped.weapon];
    this.hero.setWeaponVisual(wep ? wep.visual : 'staff', stone.colorHex);

    this.ui.stoneBadge.classList.remove('hidden');
    this.ui.stoneBadge.textContent = `${stone.icon} ${stone.element}`;
    this.ui.stoneSlotIcon.style.color = stone.cssColor;
    this.ui.stoneSlot.style.setProperty("--tone", stone.cssColor);
    this.ui.stoneSlot.style.setProperty("--shade", stone.cssColor);
    this.ui.stoneSlotIcon.querySelectorAll("stop")[1].setAttribute("stop-color", stone.cssColor);
    this.ui.stoneSlotName.textContent = stone.element;
    this.ui.stoneSlotLock.classList.add('hidden');
    this.ui.stoneSlot.style.borderColor = stone.cssColor;
    if (!silent) {
      sound.playQuestComplete();
      this.showBanner(`💎 В посох вставлен ${stone.name}! Нажмите [R] → ${stone.skillName}`);
      this.saveGame();
    }
  }

  useDivineStoneSkill() {
    if (this.keys.guard || this.silentUntil>this.elapsed) return;
    if (!this.started || this.modalOpen || this.player.dead) return;
    if (!this.player.activeStone) return this.showBanner('Сначала найдите Звёздный Камень по сюжету (в Мастерской или у Кузнеца)!');
    if (this.player.stoneCooldown > 0) return;
    const stoneManaCost = 30;
    if ((this.player.mana || 0) < stoneManaCost) {
      return this.showBanner(`💧 Недостаточно Маны (${Math.floor(this.player.mana)}/${stoneManaCost}) для Камня Стихии [R]! Выпей Эликсир Маны [B]!`);
    }


    this.autoRun = false;
    if (this.player.mounted) this.toggleMount(false);
    const stone = DIVINE_STONES[this.player.activeStone];
    const stats = this.getHeroStats();

    const magicCrit=this.battle.critUntil>this.elapsed||Math.random()<stats.magicCrit;
    const spellHit=Math.random()<stats.magicAccuracy?1:.75;
    const stoneDamage=Math.round((stone.damage+stats.magicPower)*stats.damageMult*
      (this.player.pagesCount>=10?1.2:1)*(magicCrit?1.55:1)*spellHit*(1+stats.precision));
    if(stone.id==='water'||stone.id==='air'){
      this.player.mana-=stoneManaCost;
      this.fields.impact(stone.id,this.player.pos,stone.aoeRadius);
    }
    if (stone.id === 'water') {
      // Water Tide: AoE around hero + Heal + Curse Reset!
      this.battle.critUntil=0; this.player.stoneCooldown = stone.cooldown*(1-stats.cdr);
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + stone.heal);
      this.player.curse = 0;
      this.hero.playAnim('Spellcast_Raise', 0.08, true);
      sound.playHeal();
      this.epicVfxSys?.spawnRuneCircle(this.player.pos, stone.colorHex, 3.8);
      this.spawnShockwave(this.player.pos, stone.aoeRadius, stone.colorHex);
      this.spawnBurst(this.player.pos.clone().add(new THREE.Vector3(0, 1.4, 0)), stone.colorHex, 30);
      this.spawnFloatingText(this.player.pos, `+${stone.heal} HP`, 'heal');
      this.enemies.forEach((e) => {
        if (e.alive && e.pos.distanceTo(this.player.pos) <= stone.aoeRadius + (e.isBoss ? 2 : 0)) {
          this.epicVfxSys?.spawnIceSpikes(e.pos);
          this.damageEnemy(e, stoneDamage, magicCrit, magicCrit?'crit':'normal');
        }
      });
      return;
    }

    if (stone.id === 'air') {
      // Air Cyclone: Knocks back all nearby enemies & boosts hero!
      this.battle.critUntil=0; this.player.stoneCooldown = stone.cooldown*(1-stats.cdr);
      this.player.wingsTimer = Math.max(this.player.wingsTimer, 2.5);
      this.hero.playAnim('Spellcast_Raise', 0.08, true);
      sound.playArchangelWing();
      this.spawnShockwave(this.player.pos, stone.aoeRadius, stone.colorHex);
      this.spawnBurst(this.player.pos.clone().add(new THREE.Vector3(0, 1.5, 0)), stone.colorHex, 32);
      this.enemies.forEach((e) => {
        if (e.alive && e.pos.distanceTo(this.player.pos) <= stone.aoeRadius + (e.isBoss ? 2 : 0)) {
          this.damageEnemy(e, stoneDamage, magicCrit, magicCrit?'crit':'normal');
          if(e.alive)this.battle.push(e,stone.knockback);

        }
      });
      return;
    }

    // Fire Meteor & Lightning Chain require a target
    if (!this.selectedTarget?.alive || this.selectedTarget.untouchable) this.cycleTarget();
    const target = this.selectedTarget;
    if (!target || !target.alive) return this.showBanner('Нет цели поблизости! Нажмите Tab.');
    if (this.player.pos.distanceTo(target.pos) > stone.range + (target.isBoss ? 3 : 0)) {
      return this.showBanner('Цель слишком далеко для стихийного удара!');
    }

    this.player.mana-=stoneManaCost;
    this.battle.critUntil=0; this.player.stoneCooldown = stone.cooldown*(1-stats.cdr);
    this.player.yaw = Math.atan2(target.pos.x - this.player.pos.x, target.pos.z - this.player.pos.z);
    this.epicVfxSys?.spawnRuneCircle(this.player.pos, stone.colorHex, 3.6);
    if (stone.id === 'fire') this.epicVfxSys?.spawnFireMeteor(target.pos);
    else if (stone.id === 'lightning') this.epicVfxSys?.spawnSkyLightningStrike(target.pos);
    this.player.attackAnimTimer = 0.55;
    this.hero.playAnim('Spellcast_Shoot', 0.08, true);

    const dmg = stoneDamage;
    const type = stone.id === 'fire' ? 'meteor' : 'lightning';
    this.spells.launch(this.hero.handGlow, target, type, stone.colorHex, () => {
      this.resolveStone(target, stone, dmg, magicCrit);
    });
  }

  resolveStone(target, stone, dmg, magicCrit=false) {
    this.fields.impact(stone.id,target.pos,stone.aoeRadius);
    this.shakeTimer = 0.25;
    if (stone.id === 'fire') {
      sound.playRiftBurst();
      this.spawnShockwave(target.pos, stone.aoeRadius, stone.colorHex);
      this.spawnBurst(target.pos.clone().add(new THREE.Vector3(0, 1.6, 0)), stone.colorHex, 38);
    } else {
      // Jagged 3D Lightning Chain Bolts between hit enemies!
      sound.playArchangelWing();
      this.spawnSkyPillar(target.pos, stone.colorHex);
      this.spawnShockwave(target.pos, stone.aoeRadius, stone.colorHex);
      let prevPos = target.pos.clone().add(new THREE.Vector3(0, 1.8, 0));
      this.enemies.forEach((e) => {
        if (e !== target && e.alive && e.pos.distanceTo(target.pos) <= stone.aoeRadius + (e.isBoss ? 2.2 : 0)) {
          const ep = e.pos.clone().add(new THREE.Vector3(0, 1.6, 0));
          this.spawnLightningBolt(prevPos, ep, stone.colorHex);
          prevPos = ep;
        }
      });
    }

    this.enemies.forEach((e) => {
      if (e.alive && e.pos.distanceTo(target.pos) <= stone.aoeRadius + (e.isBoss ? 2.2 : 0)) {
        this.damageEnemy(e, dmg, magicCrit, stone.id === 'fire' ? 'fire' : magicCrit?'crit':'normal');
        if (stone.stunDuration && !e.isBoss) {
          e.stunTimer = stone.stunDuration;
          this.spawnFloatingText(e.pos.clone().add(new THREE.Vector3(0, 2.7, 0)), '⚡ ШОК!', 'crit');
        }
      }
    });
  }

  // ===== DARK ENTITY TRANSFORMATION [8] (Unlocks at 50 Bible Pages!) =====
  activateDarkEntity() {
    if (!this.started || this.modalOpen || this.player.dead) return;
    if (this.player.pagesCount < 50) {
      return this.showBanner(`🔒 Соберите 50 листов Кодекса, чтобы открыть силу Света или Пепла (${this.player.pagesCount}/50)!`);
    }
    if (this.player.darkEntityCooldown > 0) return;

    this.player.darkEntityTimer = 12 + (this.player.hasBibleCover ? 6 : 0) + (this.getHeroStats().darkBonusSec || 0);
    this.player.darkEntityCooldown = 28.0;
    const light=this.player.moralPath==='light';
    if (!light) this.stats.darkPowerUses = (this.stats.darkPowerUses || 0) + 1;
    else this.player.hp=Math.min(this.player.maxHp,this.player.hp+Math.round(.25*this.player.maxHp));
    this.player.wingsTimer = 12.0;
    this.shakeTimer = 0.45;
    sound.playBossRoar();
    this.spawnShockwave(this.player.pos,8,light?0xffda73:0xff1e4d);
    this.spawnBurst(this.player.pos.clone().add(new THREE.Vector3(0, 2.0, 0)),light?0xffda73:0xff1e4d,55);
    this.showBanner((light ? 'Крылья Света · восстановлено здоровье' : 'Воплощение Пепла · вампиризм')+' · '+this.player.darkEntityTimer+' с');
  }

  // ===== WORLD MAP & FAST TRAVEL [M] =====
  toggleWorldMap(forceState) {
    const isHidden = this.ui.mapModal.classList.contains('hidden');
    const shouldOpen = forceState !== undefined ? forceState : isHidden;
    if (shouldOpen) {
      this.ui.inventoryModal.classList.add('hidden');
      this.ui.shopModal.classList.add('hidden');
      this.worldMapArtSys?.render();
      this.renderWorldMapUI();
      this.ui.mapModal.classList.remove('hidden');
      this.modalOpen = true;
    } else {
      this.ui.mapModal.classList.add('hidden');
      this.modalOpen = false;
    }
  }

  travelTo(id,x,z,name,portalId=null) {
    if (portalId) {
      const def=DUNGEONS.find(d=>d.id===portalId);
      if (!def || dungeonLock(def,this.progress) || !this.progress.portals.includes(portalId)) return;
    }
    if (restriction(id,this.progress) || regionAt(x,z)!==id || this.airshipFlight) return;
    if (this.activeDungeon) this.exitDungeon(true);
    this.destination = null;
    this.spells.clear();
    this.clearTelegraphs();
    this.selectedTarget = null;
    this.autoRun = false;
    this.player.dashTimer = this.player.velY = 0;
    this.player.pos.set(x,getTerrainHeight(x,z),z);
    this.hero.root.position.copy(this.player.pos);
    this.toggleWorldMap(false);
    this.saveGame();
    sound.playHeal();
    this.showBanner('Переход · '+name);
  }

  discoverPortal(d) {
    if (this.activeDungeon || !d.pos || this.player.pos.distanceTo(d.pos)>=10) return;
    if (this.progress.portals.includes(d.id) || dungeonLock(d,this.progress)) return;
    this.progress.portals.push(d.id);
    const gained=this.gainXp(discoveryXp(d));
    this.showBanner('Открыт переход · '+d.shortName+' · +'+gained+' опыта');
    this.saveGame();
  }

  renderWorldMapUI() {
    const ctx = this.ui.worldmapCtx;
    const s = 320, half = s / 2;
    ctx.clearRect(0, 0, s, s);
    ctx.fillStyle = '#121c17';
    ctx.fillRect(0, 0, s, s);

    // Grid lines
    ctx.strokeStyle = 'rgba(245, 200, 105, 0.1)';
    for (let g = 40; g < s; g += 40) {
      ctx.beginPath(); ctx.moveTo(g, 0); ctx.lineTo(g, s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, g); ctx.lineTo(s, g); ctx.stroke();
    }

    const extent = Math.max(975, Math.abs(this.player.pos.x), Math.abs(this.player.pos.z),
      ...(this.destination ? [Math.abs(this.destination.x),Math.abs(this.destination.z)] : []));
    const scale = 143 / extent;
    const toW = (wx, wz) => ({ x: half + wx * scale, y: half + wz * scale });
    const travel = [...FRONTIER, ...Object.values(WORLD_LOCATIONS)].filter(loc=>regionAt(loc.x,loc.z+5));

    const event=this.worldEventSys.visibleEvent();
    const waypoint=event?.tracked ? event.pos : this.destination;
    if (waypoint) {
      const start = toW(this.player.pos.x, this.player.pos.z);
      const end = toW(waypoint.x, waypoint.z);
      ctx.save();
      ctx.strokeStyle = '#ffe4a0';
      ctx.setLineDash([5,4]);
      ctx.beginPath(); ctx.moveTo(start.x,start.y); ctx.lineTo(end.x,end.y); ctx.stroke();
      ctx.beginPath(); ctx.arc(end.x,end.y,9,0,Math.PI*2); ctx.stroke();
      ctx.restore();
    }

    if(this.progress.shipStep>=4){
      const hall=toW(700,94);
      ctx.fillStyle='#78ffdf';ctx.font='bold 11px sans-serif';
      ctx.fillText('✧ Совет',hall.x-5,hall.y+3);
    }
    // Landmarks
    travel.forEach((loc) => {
      const pt = toW(loc.x, loc.z);
      ctx.fillStyle = loc.id ? '#ffcb65' : '#38bdf8';
      if (scale < 0.8 && !loc.id) {
        ctx.fillRect(pt.x-1,pt.y-1,3,3);
        return;
      }
      ctx.beginPath(); ctx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#efe5d4';
      ctx.font = 'bold 9px sans-serif';
      const title = loc.name.split(' ')[0];
      ctx.fillText(title, Math.min(s-ctx.measureText(title).width-3, Math.max(3,pt.x-14)), pt.y-7);
    });

    // Draw 4 Continents + Sky Islands on World Map
    Object.values(CONTINENTS).forEach((c) => {
      const pt = toW(c.cx, c.cz);
      ctx.save();
      ctx.fillStyle = c.color + '22';
      ctx.strokeStyle = c.color + 'aa';
      ctx.beginPath(); ctx.arc(pt.x, pt.y, Math.max(8, c.radius * scale), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    });

    // 7 ANCIENT DRAGONS on World Map!
    SEVEN_DRAGONS.forEach((dr) => {
      const pt = toW(dr.x, dr.z);
      const slain = (this.progress.defeatedDragons || []).includes(dr.id);
      ctx.fillStyle = slain ? '#55ffbb' : '#ff4500';
      ctx.beginPath(); ctx.arc(pt.x, pt.y, 5.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 9px sans-serif';
      ctx.fillText(slain ? `✓🐉${dr.index}` : `🐉${dr.index}`, pt.x - 9, pt.y - 7);
    });

    DUNGEONS.forEach((d) => {
      const pt = toW(d.portal.x, d.portal.z);
      const cleared = (this.progress.clearedDungeons || []).includes(d.id);
      const known = this.progress.portals.includes(d.id);
      if (dungeonLock(d,this.progress)) return;
      ctx.fillStyle = !known ? '#827285' : cleared ? '#55ffbb' : (d.boss.isDragon ? '#ff3300' : '#d946ef');
      ctx.beginPath(); ctx.arc(pt.x, pt.y, d.boss.isDragon ? 6 : 4.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 9px sans-serif';
      ctx.fillText(!known ? '?' : d.boss.isDragon ? '🐉' : `Д${d.index}`, pt.x - 5, pt.y - 7);
    });

    if (event) {
      const pt=toW(event.pos.x,event.pos.z);
      ctx.strokeStyle='#ffbe53';
      ctx.lineWidth=2;
      ctx.beginPath(); ctx.arc(pt.x,pt.y,10,0,Math.PI*2); ctx.stroke();
    }

    // Player marker
    const pp = toW(this.player.pos.x, this.player.pos.z);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(pp.x, pp.y, 5.5, 0, Math.PI * 2); ctx.fill();

    // Fast travel
    this.ui.fastTravelList.innerHTML = '';
    if (this.activeDungeon) {
      const leaveDiv = document.createElement('div');
      leaveDiv.className = 'item-card rarity-epic';
      leaveDiv.innerHTML = `<div class="item-icon">🚪</div><div class="item-info"><div class="item-name">Покинуть подземелье</div><div class="item-meta">Вернуться в открытый мир</div></div>`;
      leaveDiv.addEventListener('click', () => {
        this.toggleWorldMap(false);
        this.exitDungeon();
      });
      this.ui.fastTravelList.appendChild(leaveDiv);
      return;
    }
    const addRoute = (name, note, locked, action) => {
      const row = document.createElement('button');
      row.className = 'item-card travel-row';
      row.disabled = !!locked;
      const title = document.createElement('strong');
      title.textContent = (locked ? '🔒 ' : '') + name;
      const detail = document.createElement('span');
      detail.textContent = locked || note;
      row.append(title,detail);
      row.onclick = action;
      this.ui.fastTravelList.append(row);
    };
    if (event) {
      addRoute(event.icon+' '+event.title,this.worldEventSys.description(event)+' · '+
        (event.tracked?'Снять метку':'Следить за событием'),false,()=>{
          this.toggleWorldMap(false);
          this.worldEventSys.toggleTracking();
        });
    }
    for (const dock of this.world.airshipDocks) {
      const id = dock.continentId;
      addRoute(dock.name,'Переход к причалу',restriction(id,this.progress),
        () => this.travelTo(id,dock.pos.x,dock.pos.z+5,dock.name));
    }
    for (const d of DUNGEONS) {
      const known = this.progress.portals.includes(d.id);
      const cleared = this.progress.clearedDungeons.includes(d.id);
      const note = (this.progress.mastered?.includes(d.id)?'◆ Мастерство · ':'')+'Ур. '+d.recLevel+' · '+roomCount(d)+' · '+pageLabel(d)+' и +'+clearXp(d)+' опыта за первое прохождение · '+
        (known ? 'Перейти ко входу' : this.destination?.portalId===d.id ? 'Снять метку' : 'Указать путь к порталу');
      addRoute(d.shortName+(cleared?' ✓':''),note,dungeonLock(d,this.progress),()=>{
        if (dungeonLock(d,this.progress)) return;
        if (!this.progress.portals.includes(d.id)) {
          if (event) event.tracked=false;
          this.destination = this.destination?.portalId===d.id ? null : {...d.portal,name:d.shortName,portalId:d.id};
          this.toggleWorldMap(false);
          return;
        }
        this.travelTo(d.continent,d.portal.x,d.portal.z+5,d.shortName,d.id);
      });
    }
    travel.forEach((loc) => {
      const div = document.createElement('div');
      div.className = 'item-card rarity-rare';
      div.innerHTML = `<div class="item-icon">🧭</div><div class="item-info"><div class="item-name">${loc.name}</div><div class="item-meta">Нажмите для быстрого перемещения</div></div>`;
      if (loc.id && !this.progress.discovered.includes(loc.id)) {
        const distance = Math.round(Math.hypot(loc.x-this.player.pos.x, loc.z-this.player.pos.z));
        div.querySelector('.item-meta').textContent = (this.destination === loc ? 'Снять метку' : 'Указать путь') + ' · ' + distance + ' м · +' + loc.gold + ' золота';
        div.onclick = () => {
          if (event) event.tracked=false;
          this.destination = this.destination === loc ? null : loc;
          this.toggleWorldMap(false);
        };
        this.ui.fastTravelList.appendChild(div);
        return;
      }
      div.onclick = () => this.travelTo(regionAt(loc.x,loc.z+5),loc.x,loc.z+5,loc.name);
      this.ui.fastTravelList.appendChild(div);
    });
  }

  // ===== INVENTORY & STONES UI =====
  toggleInventory(forceState) {
    const isHidden = this.ui.inventoryModal.classList.contains('hidden');
    const shouldOpen = forceState !== undefined ? forceState : isHidden;
    if (shouldOpen) {
      this.ui.shopModal.classList.add('hidden');
      this.inReserve=false;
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

    const gemsButton=document.getElementById('jewels-open');
    gemsButton.textContent='◆ Магические камни · мешочки ×'+this.gems.bags;
    gemsButton.onclick=()=>jeweler(this);
    // Render 4 Divine Stones Row
    this.ui.stonesRow.innerHTML = '';
    Object.values(DIVINE_STONES).forEach((st) => {
      const unlocked = this.player.unlockedStones.includes(st.id);
      const active = this.player.activeStone === st.id;
      const div = document.createElement('div');
      div.className = `stone-card ${active ? 'active-stone' : ''} ${unlocked ? '' : 'locked-stone'}`;
      div.innerHTML = `
        <div style="font-size:24px">${st.icon}</div>
        <div style="font-size:12px;font-weight:700;color:${st.cssColor};margin-top:3px">${st.element}</div>
        <div style="font-size:10px;color:#c8baa2;margin-top:2px">${active ? '✓ В посохе [R]' : unlocked ? 'Вставить' : '🔒 По сюжету'}</div>
      `;
      div.addEventListener('click', () => {
        if (!unlocked) return this.showBanner(`Найдите ${st.name} по сюжетной цепочке!`);
        this.socketDivineStone(st.id);
        this.renderInventoryUI();
      });
      this.ui.stonesRow.appendChild(div);
    });

    drawPack(this,stats);
  }

  equipItem(itemId) {
    const item = ITEMS[itemId];
    if (!item) return;
    this.player.equipped[item.slot] = itemId;
    makeRoom(this.player,itemId);
    if (item.slot === 'weapon' && item.visual) {
      const st = this.player.activeStone ? DIVINE_STONES[this.player.activeStone].colorHex : 0xffe484;
      this.hero.setWeaponVisual(item.visual, st);
    }
    this.hero.setArmorVisual?.(this.player.equipped.relic, this.player.equipped.weapon);
    this.dress?.(this.player,this.elapsed);
    this.getHeroStats();
    sound.playHeal();
    this.showBanner(`✦ Экипировано: ${item.name}!`);
  }

  meetTeacher(){
    const id=nearbyMentor(this);
    if(id && !this.modalOpen)this.openShop(id,'learn');
  }

  openShop(shopName='blacksmith',tab='goods',notice='') {
    if(shopName && !traders[shopName] && !mentors[shopName])return;
    if(tab==='learn' && shopName && nearbyMentor(this)!==shopName){
      this.showBanner('Подойдите ближе к наставнику');
      return;
    }
    this.modalOpen = true;
    if (!market(this,shopName,tab,notice,ITEMS[this.player.equipped.weapon]?.name)) return;

    if(traders[shopName].forge)for(const [slot,label] of Object.entries(gearSlots)){
      const id=this.player.equipped[slot],item=ITEMS[id];
      if(!item?.stats)continue;
      const q=quote(this.player,id),bonus=boost(this.player,id);
      const button=document.createElement('button');
      button.className='item-card rarity-legendary';
      button.disabled=!!q.lock;
      button.dataset.forge=id;
      const flat=slot==='weapon'?'+1 урон':'+2 HP';
      const next=q.n===15?' · максимум':' → +'+(q.n+1)+' · '+bonus+'% → '+boost(this.player,id,q.n+1)+'% · '+flat;
      button.textContent='⚒ '+label+' · '+item.name+' +'+q.n+next+(q.n<15?' · '+q.price:'')+(q.lock&&q.n<15?' · '+q.lock:'');
      button.onclick=()=>{
        if(!button.isConnected||button.disabled)return;
        const top=this.ui.shopList.scrollTop;
        const ok=forge(this,id,q.n);
        if(ok){this.getHeroStats();sound.playQuestComplete()}
        this.openShop(shopName,'gear',ok?item.name+' +'+(q.n+1):'Заточка отменена');
        this.ui.shopList.scrollTop=top;
      };
      this.ui.shopList.appendChild(button);
    }

    for(const id of traders[shopName].gear){
      const item=ITEMS[id];
      const offer=gearOffer(this,shopName,id);
      const card=document.createElement('button');
      card.className='item-card rarity-'+item.rarity;
      card.disabled=!!offer.reason;
      card.innerHTML='<span class="item-icon">'+item.icon+'</span><span class="item-info"><span class="item-name">'+item.name+
        ' · '+offer.price+' ◈</span><br><span class="item-meta">'+item.desc+'<br>'+(offer.reason||'Купить и надеть')+'</span></span>';
      card.onclick=()=>{
        if(!card.isConnected || this.ui.shopModal.classList.contains('hidden'))return;
        const current=gearOffer(this,shopName,id);
        if(!current || current.reason)return;
        this.player.gold-=current.price;
        this.player.inventory.push(id);
        this.equipItem(id);
        this.saveGame();
        this.openShop(shopName,'gear',item.name+' · −'+current.price+' ◈');
      };
      this.ui.shopList.appendChild(card);
    }
    this.ui.shopModal.classList.remove('hidden');
  }

  potionPower() {
    return this.getHeroStats().potionPower;
  }

  usePotion() {
    if (this.player.potions <= 0 || this.player.potionCooldown > 0 || this.player.dead || this.player.hp >= this.player.maxHp) return;
    if(this.activeDungeon)this.activeDungeon.feats.drank=true;
    this.player.potions -= 1;
    this.player.potionCooldown = 4.0;
    const restored=Math.min(this.player.maxHp-this.player.hp,this.potionPower());
    this.player.hp+=restored;
    this.questChainSys?.recordEvent('potionsUsed', 1);
    sound.playPotionDrink();
    this.spawnBurst(this.player.pos.clone().add(new THREE.Vector3(0, 1.3, 0)), 0x66ff99, 18);
    this.spawnFloatingText(this.player.pos, '+'+restored+' HP', 'heal');
  }

  handleWorldClick(e) {
    const mouse = new THREE.Vector2((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    this.raycaster.setFromCamera(mouse, this.camera);
    if (this.raycaster.intersectObject(this.hermit.root, true).length > 0 && this.player.pos.distanceTo(this.hermit.root.position) < 9) return this.openHermitDialogue();
    if (this.raycaster.intersectObject(this.seraphim.root, true).length > 0 && this.player.pos.distanceTo(this.seraphim.root.position) < 9) return this.openDialogue('seraphim_story');
    if (this.raycaster.intersectObject(this.blacksmith.root, true).length > 0 && this.player.pos.distanceTo(this.blacksmith.root.position) < 9) return this.openBlacksmithInteraction();
    if (!this.progress.spiritResolved && this.raycaster.intersectObject(this.spirit.root, true).length > 0 && this.player.pos.distanceTo(this.spirit.root.position) < 10) return this.openDialogue('spirit_choice');

    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;
      if (this.raycaster.intersectObject(enemy.model.root, true).length > 0) { this.selectedTarget = enemy; return; }
    }
  }

  toggleLock() {
    if (!this.started || this.modalOpen || this.player.dead || this.airshipFlight || this.shipCutscene?.active) return;
    if (!this.selectedTarget?.alive) this.cycleTarget();
    if (!this.selectedTarget) return this.showBanner('Поблизости нет противников');
    this.lockOn = !this.lockOn;
    if (this.lockOn) this.autoRun = false;
  }

  shotRange(target) {
    return (this.player.rangedLevel >= 2 ? 22 : 18) + (target.isBoss ? 3 : 0);
  }

  cycleTarget() {
    const alive = this.enemies.filter((e) => e.alive && !e.untouchable && e.pos.distanceTo(this.player.pos) < 34)
      .sort((a, b) => a.pos.distanceTo(this.player.pos) - b.pos.distanceTo(this.player.pos));
    if (alive.length === 0) { this.selectedTarget = null; return; }
    this.selectedTarget = alive[(alive.indexOf(this.selectedTarget) + 1) % alive.length];
  }

  markChestOpened(chest) {
    chest.opened = true;
    chest.glow.intensity = 0;
    chest.mesh.scale.set(1.2, 0.75, 1.2);
  }

  tryInteract() {
    if (this.airshipFlight || this.hollows?.claim()) return;
    if (this.activeDungeon) {
      if (useTrial(this)) return;
      if (this.activeDungeon.exitPortalGroup.visible && this.player.pos.distanceTo(this.activeDungeon.exitPortalPos) < 6.0) {
        return this.exitDungeon();
      }
      if (this.player.pos.distanceTo(this.activeDungeon.backPortalPos) < 5.0) {
        return this.exitDungeon();
      }
      return;
    }
    if(this.guildSites?.interact())return;
    if(this.letters?.open())return;
    const site=this.order.site();
    if(site)return this.order.open(site);
    if(this.pantheon.interact())return;
    const teacher=nearbyMentor(this);
    if(['captain','hunter','mage','elder'].includes(teacher))return this.meetTeacher();
    for (const dp of this.world.dungeonPortals || []) {
      if (dp.ring.parent.visible && this.player.pos.distanceTo(dp.pos) < 7.0) {
        const locked = dungeonLock(dp,this.progress);
        if (locked) return this.showBanner('🔒 '+locked);
        this.discoverPortal(dp);
        if (dp.requiresDevilTrials && (this.progress.devilTrialsDone || 0) < DEVIL_TRIALS.length) {
          return this.openDevilTrial(this.progress.devilTrialsDone || 0);
        }
        return this.enterDungeon(dp);
      }
    }
    // Airship Docks (Continent-to-Continent & Sky Islands Flight!)
    for (const dock of this.world.airshipDocks || []) {
      if (this.player.pos.distanceTo(dock.pos) < 9.5) {
        return this.openAirshipModal(dock.continentId);
      }
    }
    // Devil's Gate Altar of 3 Hard Moral Trials
    if (this.world.devilAltarPos && this.player.pos.distanceTo(this.world.devilAltarPos) < 8.5) {
      if ((this.progress.devilTrialsDone || 0) < DEVIL_TRIALS.length) {
        return this.openDevilTrial(this.progress.devilTrialsDone || 0);
      }
      this.showBanner('🌋 Все 3 тяжёлых выбора сделаны! Входи в Чертоги Морвэна позади маяка!');
      return;
    }
    // Floating Sky Islands: Throne of God & 3 Sacred Altars!
    if (this.world.godThronePos && this.player.pos.distanceTo(this.world.godThronePos) < 11.0) {
      return this.interactGodThrone();
    }
    for (const alt of this.world.skyAltars || []) {
      if (this.player.pos.distanceTo(alt.pos) < 7.0) {
        return this.interactSkyAltar(alt);
      }
    }
    if (this.worldEventSys?.tryInteract()) return;
    if (this.openingHookSys?.tryInteract()) return;
    if (this.denseSys?.tryInteractCursedChest()) return;
    if (this.gatherableSystem?.tryHarvestNearest()) { sound.playCoinClink(); return; }
    // 3D Harvestable Resource Nodes (Ore Veins, Frost Crystals, Gold, Herbs & Honey!)
    for (const node of this.world.gatherNodes || []) {
      if (node.cooldown <= 0 && this.player.pos.distanceTo(node.pos) < 5.5) {
        node.cooldown = 45;
        node.group.visible = false;
        this.addResource(node.res, node.qty);
        let msg = `${RESOURCES[node.res].icon} Собрано: ${RESOURCES[node.res].name} ×${node.qty}`;
        if (node.bonus) {
          this.addResource(node.bonus, 1);
          msg += ` + ${RESOURCES[node.bonus].icon} ${RESOURCES[node.bonus].name}`;
        }
        this.gainCraftingXp(16);
        this.questChainSys?.recordEvent('gathers', 1);
        sound.playQuestComplete();
        this.spawnBurst(node.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), node.color, 20);
        this.showBanner(msg);
        this.saveGame();
        return;
      }
    }
    if (this.merchantSavva && this.player.pos.distanceTo(this.merchantSavva.root.position) < 6.5) return this.openDialogue('merchant_savva_start');
    if (this.guardErik && this.player.pos.distanceTo(this.guardErik.root.position) < 6.5) return this.openDialogue('guard_erik');
    if (this.malgorSpy && this.malgorSpy.root.visible && this.player.pos.distanceTo(this.malgorSpy.root.position) < 6.5) return this.openDialogue('malgor_spy_choice');
    if (this.apprenticeLuka && this.player.pos.distanceTo(this.apprenticeLuka.root.position) < 6.5) return this.openDialogue('apprentice_luka');
    if (this.boatswainTorvald && this.player.pos.distanceTo(this.boatswainTorvald.root.position) < 6.5) return this.openDialogue('boatswain_torvald');
    if (this.scientist && this.player.pos.distanceTo(this.scientist.root.position) < 7.0) {
      if (this.progress.shipStep === 4) return this.openDialogue('scientist_build_ship');
      if (this.progress.shipStep >= 5) return this.showBanner('⛵ Великий Летучий Корабль уже готов! Лети к Престолу на Небесных Островах!');
      if (!this.progress.shipStep) return this.showBanner('Сначала поговорите с императором Святославом');
      if (this.progress.shipStep>=2) return this.showBanner('За чертежами парусов обратитесь к Аскеладу');
      return this.openDialogue('scientist_intro');
    }
    if (this.askeladd && this.player.pos.distanceTo(this.askeladd.root.position) < 7.5) {
      if (this.progress.shipStep === 3 && this.progress.askeladdMateDefeated) return this.openDialogue('askeladd_respect');
      if (this.progress.shipStep>=4){
        if(!this.progress.odinGift){
          this.pantheon.guide();
          return this.showBanner('Аскелад · Иди на восток, к Древу Памяти. Эйдран хранит твой лист. Если спросит про колокол, скажи, что я помню.');
        }
        return this.showBanner(this.progress.odinGift==='huginn'?'Аскелад · Я сам вырезал имя Эйры на мачте. Больше не выскоблю.':'Аскелад · Теперь команда знает правду. Каждый год мы спускаем на воду её лодку.');
      }
      if (this.progress.shipStep<2) return this.showBanner('Поговорите с императором и учёным Архипом');
      if (this.progress.shipStep===3) return this.showBanner('Завершите поединок со старпомом');
      return this.openDialogue('askeladd_meet');
    }
    if (this.demonAdvisor && this.demonAdvisor.root.visible && this.player.pos.distanceTo(this.demonAdvisor.root.position) < 7.0) {
      if (this.progress.peaceStep === 3) return this.openDialogue('advisor_expose');
      if (this.progress.peaceStep === 2 && !this.progress.advisorTaskStarted) return this.openDialogue('advisor_trust_1');
      return this.showBanner(this.progress.peaceStep===2 ? 'Отыщите курьера на востоке замка' : 'Поговорите с ярлом Рагнаром');
    }
    if (this.jarl && this.player.pos.distanceTo(this.jarl.root.position) < 7.5) {
      if (this.progress.peaceStep === 1) return this.openDialogue('peace_step2_ragnar');
      if (this.progress.peaceStep === 3.5) return this.openDialogue('peace_step3_ragnar_done');
      const iceCleared = ['dungeon_cursed_forge', 'dungeon_stargazer_tower', 'dungeon_frost_tomb'].every((id) => (this.progress.clearedDungeons || []).includes(id));
      if (iceCleared && !this.progress.jarlRewardClaimed) return this.openDialogue('jarl_reward');
      return this.openDialogue('jarl_quest');
    }
    if (this.iceSmith && this.player.pos.distanceTo(this.iceSmith.root.position) < 7.0) return this.openShop('iceSmith');
    if (this.emperor && this.player.pos.distanceTo(this.emperor.root.position) < 7.5) {
      if ((this.progress.shipStep || 0) === 0) return this.openDialogue('pirate_step1_emperor');
      const goldCleared = ['dungeon_dragon_nest', 'dungeon_amber_caves', 'dungeon_sun_temple'].every((id) => (this.progress.clearedDungeons || []).includes(id));
      if (goldCleared && !this.progress.emperorRewardClaimed) return this.openDialogue('emperor_reward');
      return this.openDialogue('emperor_quest');
    }
    if (this.goldSmith && this.player.pos.distanceTo(this.goldSmith.root.position) < 7.0) return this.openShop('goldSmith');
    if (this.player.pos.distanceTo(this.king.root.position) < 7.0) {
      if (this.progress.priestDefeated && !this.progress.kingRewardClaimed) return this.openDialogue('king_reward');
      if (this.progress.peaceStep === 4) return this.openDialogue('peace_step4_vsevolod_done');
      if (this.progress.kingRewardClaimed && (this.progress.peaceStep || 0) === 0) return this.openDialogue('peace_step1_vsevolod');
      return this.openDialogue('king_quest');
    }
    if ((this.villagers || []).some((v) => this.player.pos.distanceTo(v.pos) < 5.0)) {
      return this.openDialogue('villager_rumor');
    }
    if (this.player.pos.distanceTo(this.hermit.root.position) < 6.5) return this.openHermitDialogue();
    if (this.player.pos.distanceTo(this.seraphim.root.position) < 6.5) return this.openDialogue('seraphim_story');
    if (this.player.pos.distanceTo(this.blacksmith.root.position) < 7.0) return this.openBlacksmithInteraction();
    if (this.player.pos.distanceTo(this.yaropolk.root.position) < 6.5) return this.openDialogue('yaropolk_story');
    if (this.player.pos.distanceTo(this.zlata.root.position) < 6.5) return this.openDialogue('zlata_lore');
    if (!this.progress.spiritResolved && this.player.pos.distanceTo(this.spirit.root.position) < 7.5) return this.openDialogue('spirit_choice');

    for (const ch of this.world.chests || []) {
      if (!ch.opened && this.player.pos.distanceTo(ch.pos) < 5.5) {
        this.markChestOpened(ch);
        this.player.gold += ch.gold;
        this.player.potions += ch.potions;
        let msg = `🪙 ${ch.label}: +${ch.gold} золота, +${ch.potions} зелья`;
        if (ch.item && !this.player.inventory.includes(ch.item)) {
          this.player.inventory.push(ch.item);
          msg += ` и «${ITEMS[ch.item].name}» [I]!`;
        }
        sound.playQuestComplete();
        this.spawnBurst(ch.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), 0xffe466, 28);
        this.showBanner(msg);
        this.saveGame();
        return;
      }
    }
  }

  openHermitDialogue() {
    if (this.progress.hermitPageClaimed && this.progress.bossDefeated) this.openDialogue('hermit_finale');
    else this.openDialogue('hermit_start');
  }

  openBlacksmithInteraction() {
    if (this.storyIndex===3 || !this.player.unlockedStones.includes('lightning')) this.openDialogue('dobrynya_story');
    else this.openShop();
  }

  openDialogue(key) {
    if(key==='seraphim_story' && this.progress.opening==='hunt')return this.showBanner('Сначала одолей Смотрителя Пепла у дороги к мастерской');
    const dlg = DIALOGUES[key] || FACTION_DIALOGUES[key];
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
    if (action === 'to_seraphim') {
      if (this.storyIndex < 1) this.storyIndex = 1;
      if (!this.progress.hermitPageClaimed) {
        this.progress.hermitPageClaimed = true;
        if(this.progress.opening==='wait'){this.progress.opening='hunt';beginTrial(this);}
        this.gainXp(100);
        if (!this.progress.inheritedPages?.includes('hermit')) this.awardBiblePages(1, 'Помощь Отшельника');
        if (this.progress.inheritedPages?.includes('hermit')) this.showBanner('Отшельник указал путь к Левану');
        else this.showBanner('📜 Отшельник вручил вам 1-й лист Кодекса! Другие листы ищи у Всеволода, Эйдрана и в подземельях!');
      } else {
        this.showBanner('Компас ведёт к Мастеру Левану в Заброшенную Мастерскую (юго-восток)!');
      }
      sound.playQuestComplete();
      this.saveGame();
    } else if (action === 'grant_fire_stone') {
      const first=!this.player.unlockedStones.includes('fire');
      this.unlockDivineStone('fire');
      if(first){this.gainXp(100);questGear(this,'chapel_vest');}
      if (this.storyIndex < 2) this.storyIndex = 2;
      this.saveGame();
    } else if (action === 'grant_lightning' || action === 'grant_lightning_and_shop') {
      const first=!this.player.unlockedStones.includes('lightning');
      this.unlockDivineStone('lightning');
      if(first){this.gainXp(115);questGear(this,'smith_charm');}
      if (this.storyIndex < 4) this.storyIndex = 4;
      this.saveGame();
      if (action === 'grant_lightning_and_shop') this.openShop();
    } else if (action === 'choose_light' || action === 'choose_dark') {
      this.applyMoralChoice(action === 'choose_light' ? 'light' : 'dark');
    } else if (action === 'after_devil_vision') {
      if (this.storyIndex < 8) this.storyIndex = 8;
      this.showBanner('Вернитесь к Отшельнику за разгадкой крови Первого Писца!');
    } else if (action === 'yaropolk_gift') {
      if (!this.progress.yaropolkGifted) {
        this.progress.yaropolkGifted = true;
        this.player.potions += 2;
        this.player.gold += 40;
        sound.playQuestComplete();
        this.showBanner('🛡️ Княжич Ярополк передал вам +2 зелья и +40 золота!');
        this.saveGame();
      }
    } else if (action === 'zlata_blessing') {
      if (!this.progress.zlataBlessed) {
        this.progress.zlataBlessed = true;
        this.gainXp(50);
        sound.playHeal();
        this.showBanner('🔮 Совет Травницы Златы (+50 XP)!');
        this.saveGame();
      }
    } else if (action === 'accept_king_quest') {
      this.progress.kingQuestAccepted = true;
      sound.playQuestComplete();
      this.showBanner('👑 Королевский квест: войдите в Башню (восток замка) и освободите Архивиста Мефодия!');
      this.saveGame();
    } else if (action === 'claim_king_reward') {
      if (this.progress.priestDefeated && !this.progress.kingRewardClaimed) {
        this.progress.kingRewardClaimed = true;
        this.player.gold += 250;
        this.gainXp(400);
        this.awardReputation('rus', 40);
        if (!this.progress.inheritedPages?.includes('king')) this.awardBiblePages(1, 'Королевская Казна Форта');
        sound.playQuestComplete();
        this.showBanner('👑 Награда Княжьего Форта: +250 🪙, +40 Авторитета Руси! Поговори с Королём о войне с Североградом!');
        this.saveGame();
      }
    } else if (action === 'peace_start') {
      if (!this.progress.kingRewardClaimed || this.progress.peaceStep) return;
      this.progress.peaceStep = 1;
      this.gainXp(160);
      sound.playQuestComplete();
      this.showBanner('Грамота получена · Открыт Североград [M]. Найдите ярла Рагнара.');
      this.saveGame();
    } else if (action === 'peace_meet_advisor') {
      this.progress.peaceStep = 2;
      sound.playQuestComplete();
      this.showBanner('🎭 Поговори с Советником Малгором рядом с троном Ярла и вотрись к нему в доверие!');
      this.saveGame();
    } else if (action === 'peace_hunt_provocateurs') {
      this.progress.peaceStep = 2;
      this.progress.advisorTaskStarted = true;
      // Spawn Courier Guard east of Ice Castle for Malgor's trust test!
      const p = this.world.provocateurPos;
      if (!this.enemies.some((e) => e.isProvocateur && e.alive)) {
        const model = createEnemyModel('elite_knight', this.models, 'elite_knight');
        model.root.position.copy(p);
        this.scene.add(model.root);
        this.registerEnemy({
          id: 'devil_provocateur', name: 'Тайный Агент Малгора (Грамота Войны)', level: 12,
          maxHp: 1150, hp: 1150, damage: 42, speed: 4.8, aggroRange: 24, attackRange: 3.4, attackCooldown: 1.5,
          xp: 420, goldMin: 180, goldMax: 240, isBoss: true, isProvocateur: true,
          model, pos: p.clone(), home: p.clone(), alive: true, stunTimer: 0, attackTimer: 1, specialTimer: 4, casting: null, phase: 1, hitFlash: 0, respawnTimer: 9999
        });
      }
      sound.playBossRoar();
      this.showBanner('🎭 Забери Грамоту Войны у восточного лагеря Северограда и вернись к Советнику Малгору!');
      this.saveGame();
    } else if (action === 'advisor_boss_fight') {
      // Malgor drops his disguise and transforms into a Winged Demon Boss right in the castle courtyard!
      if (this.demonAdvisor) this.demonAdvisor.root.visible = false;
      const p = this.demonAdvisor ? this.demonAdvisor.root.position.clone().add(new THREE.Vector3(0, 0, 8)) : this.player.pos.clone().add(new THREE.Vector3(0, 0, 6));
      p.y = getTerrainHeight(p.x, p.z);
      const model = createEnemyModel('devil_boss', this.models, 'devil_boss');
      model.meshRoot.scale.setScalar(1.05);
      model.baseScale = 1.05;
      model.root.position.copy(p);
      this.scene.add(model.root);
      this.registerEnemy({
        id: 'malgor_demon_boss', name: 'Советник Малгор · Помощник Разорителя', level: 15,
        maxHp: 2200, hp: 2200, damage: 56, speed: 5.0, aggroRange: 34, attackRange: 4.2, attackCooldown: 1.5,
        xp: 750, goldMin: 300, goldMax: 400, isBoss: true, isDemonAdvisorBoss: true,
        model, pos: p.clone(), home: p.clone(), alive: true, stunTimer: 0, attackTimer: 1, specialTimer: 3.5, casting: null, phase: 1, hitFlash: 0, respawnTimer: 9999
      });
      sound.playBossRoar();
      this.shakeTimer = 0.55;
      this.showBanner('🌋 СОВЕТНИК МАЛГОР СБРОСИЛ МАСКУ! Срази Помощника Разорителя прямо во дворе Северограда!');
      this.saveGame();
    } else if (action === 'peace_sign_ice') {
      if (this.progress.peaceStep!==3.5) return;
      this.progress.peaceStep = 4;
      this.awardReputation('ice', 100);
      this.gainXp(500);
      sound.playQuestComplete();
      this.showBanner('❄️ Клятва Льда подписана! Дар Рагнара открыт! Отнеси договор Королю Всеволоду!');
      this.saveGame();
    } else if (action === 'savva_quest') {
      if (!this.progress.savvaGifted) {
        this.progress.savvaGifted = true;
        this.player.gold += 50;
        this.player.manaPotions = (this.player.manaPotions || 0) + 2;
        if (!this.player.foodBag) this.player.foodBag = {};
        this.player.foodBag.potion_antiburn = (this.player.foodBag.potion_antiburn || 0) + 1;
        sound.playQuestComplete();
        this.showBanner('🧳 Торговец Савва выдал задание: +50 🪙, +2 Зелья Маны [B], +1 Зелье Против Горения [P]!');
        this.saveGame();
      }
    } else if (action === 'open_savva_shop') {
      this.openShop('savva');
    } else if (action === 'peace_complete') {
      if (this.progress.peaceStep!==4) return;
      this.progress.peaceStep = 5;
      this.awardReputation('rus', 100);
      this.awardReputation('ice', 100);
      this.player.peaceArtifacts = true;
      this.player.gold += 500;
      this.player.talentPoints = (this.player.talentPoints || 0) + 2;
      this.gainXp(900);
      sound.playQuestComplete();
      this.showBanner('👑❄️ ВЕЧНЫЙ МИР! Получены 2 Артефакта: «Кольцо Вечного Рассвета» (+6 HP/с, +4 Маны/с) и «Амулет Ледяной Клятвы» (+22% защиты, +35 урона)!');
      this.saveGame();
      sound.playQuestComplete();
      this.showBanner('👑🕊️ ВОЙНА ОСТАНОВЛЕНА! Дар Всеволода (+20% защиты, +50% лечения), +500 🪙, +2 Таланта!');
      this.saveGame();
    } else if (action === 'ship_start') {
      if (this.progress.shipStep) return;
      this.progress.shipStep = 1;
      this.gainXp(300);
      sound.playQuestComplete();
      this.showBanner('🔭 Найди Учёного Архипа у восточной стены Замка Солнцеграда!');
      this.saveGame();
    } else if (action === 'ship_to_askeladd') {
      if (this.progress.shipStep!==1) return;
      this.progress.shipStep = 2;
      sound.playQuestComplete();
      this.showBanner('🏴‍☠️ Отправляйся в Пиратскую Бухту на южном берегу Золотого Континента к Капитану Аскеладу!');
      this.saveGame();
    } else if (action === 'askeladd_duel') {
      this.progress.shipStep = 3;
      const p = this.world.askeladdPos.clone().add(new THREE.Vector3(6, 0, -4));
      p.y = getTerrainHeight(p.x, p.z);
      if (!this.enemies.some((e) => e.isAskeladdMate && e.alive)) {
        const model = createEnemyModel('elite_knight', this.models, 'elite_knight');
        model.root.position.copy(p);
        this.scene.add(model.root);
        this.registerEnemy({
          id: 'askeladd_mate', name: 'Старпом Аскелада · Железный Бьёрн', level: 20,
          maxHp: 2100, hp: 2100, damage: 64, speed: 5.0, aggroRange: 26, attackRange: 3.6, attackCooldown: 1.45,
          xp: 650, goldMin: 260, goldMax: 350, isBoss: true, isAskeladdMate: true,
          model, pos: p.clone(), home: p.clone(), alive: true, stunTimer: 0, attackTimer: 1, specialTimer: 4, casting: null, phase: 1, hitFlash: 0, respawnTimer: 9999
        });
      }
      sound.playBossRoar();
      this.showBanner('⚔️ Поединок с Старпомом Аскелада начался прямо в бухте!');
      this.saveGame();
    } else if (action === 'askeladd_complete') {
      if (this.progress.shipStep!==3 || !this.progress.askeladdMateDefeated) return;
      this.progress.shipStep = 4;
      this.awardReputation('pirates', 100);
      this.gainXp(600);
      sound.playQuestComplete();
      this.pantheon.invitation(true);
    } else if (action === 'askeladd_bribe') {
      if (this.progress.shipStep!==2) return;
      if (this.player.gold < 250) return this.showBanner('🪙 Нужно 250 золота для мирного пакта с Аскеладом!');
      this.player.gold -= 250;
      this.progress.shipStep = 4;
      this.gainXp(600);
      this.awardReputation('pirates', 70);
      this.awardReputation('gold', 35);
      sound.playQuestComplete();
      this.pantheon.invitation(false);
    } else if (action === 'erik_start') {
      this.progress.erikQuest = true;
      sound.playQuestComplete();
      this.showBanner('🔍 Найди Шпиона Малгора за западной таверной Северограда!');
      this.saveGame();
    } else if (action === 'spy_spare') {
      if (!this.progress.spyResolved) {
        this.progress.spyResolved = true;
        if (this.malgorSpy) this.malgorSpy.root.visible = false;
        this.awardReputation('rus', 25);
        this.awardReputation('ice', 25);
        this.gainXp(200);
        sound.playQuestComplete();
        this.showBanner('🕊️ Шпион пощажён и стал свидетелем против Малгора! (+25% Руси, +25% Северограда)');
        this.saveGame();
      }
    } else if (action === 'spy_execute') {
      if (!this.progress.spyResolved) {
        this.progress.spyResolved = true;
        if (this.malgorSpy) this.malgorSpy.root.visible = false;
        this.awardReputation('ice', 40);
        this.player.reputation.rus = Math.max(0, (this.player.reputation.rus || 0) - 10);
        this.player.shards = (this.player.shards || 0) + 2;
        sound.playBossRoar();
        this.showBanner('⚔️ Предатель казнён! (+40% Северограда, +2 Осколка 💎, -10% Руси)');
        this.saveGame();
      }
    } else if (action === 'luka_fund') {
      if (this.progress.lukaFunded) return this.showBanner('⚙️ Турбины уже профинансированы!');
      if (this.player.gold < 80) return this.showBanner('🪙 Нужно 80 золота для деталей!');
      this.player.gold -= 80;
      this.progress.lukaFunded = true;
      this.awardReputation('gold', 30);
      this.player.talentPoints = (this.player.talentPoints || 0) + 1;
      this.gainXp(250);
      sound.playQuestComplete();
      this.showBanner('⚙️ Подмастерье Лука настроил турбины «Фрегата Небес»! (+30% Золота, +1 Талант!)');
      this.saveGame();
    } else if (action === 'torvald_gift') {
      if (!this.progress.torvaldGifted) {
        this.progress.torvaldGifted = true;
        this.player.potions += 2;
        this.awardReputation('pirates', 15);
        sound.playHeal();
        this.showBanner('🍺 Боцман Торвальд угостил эликсиром: +2 Зелья, +15% Авторитета Пиратов!');
        this.saveGame();
      }
    } else if (action === 'ship_built') {
      if (this.progress.shipStep!==4 || this.progress.peaceStep<5) return;
      this.progress.shipStep = 5;
      this.awardReputation('gold', 100);
      this.player.talentPoints = (this.player.talentPoints || 0) + 2;
      this.gainXp(1200);
      this.saveGame();
      this.shipCutscene = new ShipLaunchCutscene(this.scene, this.camera, this.world.scientistPos, () => {
        this.showBanner('⛵✨ «Фрегат Небес» спущен в небо! Лети на Небесные Острова с любой пристани!');
      });
      this.shipCutscene.start();
    } else if (action === 'accept_jarl_quest') {
      this.progress.jarlQuestAccepted = true;
      sound.playQuestComplete();
      this.showBanner('❄️ Квест Ярла Рагнара принят: зачистите 3 данжа Ледяного Континента!');
      this.saveGame();
    } else if (action === 'claim_jarl_reward') {
      if (!this.progress.jarlRewardClaimed) {
        this.progress.jarlRewardClaimed = true;
        this.player.gold += 450;
        this.player.shards = (this.player.shards || 0) + 5;
        this.player.talentPoints = (this.player.talentPoints || 0) + 2;
        this.gainXp(500);
        sound.playQuestComplete();
        this.showBanner('❄️ Награда Северограда: +450 🪙, +5 Осколков Заточки 💎, +2 Таланта!');
        this.saveGame();
      }
    } else if (action === 'accept_emperor_quest') {
      this.progress.emperorQuestAccepted = true;
      sound.playQuestComplete();
      this.showBanner('☀️ Квест Императора принят: сразите Дракона и 3 данжа Золотой Империи!');
      this.saveGame();
    } else if (action === 'claim_emperor_reward') {
      if (!this.progress.emperorRewardClaimed) {
        this.progress.emperorRewardClaimed = true;
        this.player.gold += 700;
        this.player.shards = (this.player.shards || 0) + 8;
        this.player.talentPoints = (this.player.talentPoints || 0) + 2;
        this.gainXp(800);
        sound.playQuestComplete();
        this.showBanner('☀️ Дар Золотой Империи: +700 🪙, +8 Осколков 💎, +2 Таланта! За крыльями отправляйся на Небесные Острова!');
        this.saveGame();
      }
    } else if (action === 'trigger_finale') {
      this.storyIndex = 9;
      this.saveGame();
      this.showChapterFinale();
    }
  }

  applyMoralChoice(path) {
    this.player.moralPath = path;
    this.progress.spiritResolved = true;
    this.spirit.chains.visible = false;
    this.ui.moralBadge.classList.remove('hidden', 'light', 'dark');
    this.ui.moralBadge.classList.add(path);
    this.ui.moralBadge.textContent = path === 'light' ? 'Свет' : 'Пепел';
    this.hero.auraRing.material.color.setHex(path === 'light' ? 0x7ce8ff : 0xff5a22);
    this.hero.auraRing.material.opacity = 0.65;
    if (path === 'dark') this.spirit.root.visible = false;
    this.unlockDivineStone('water');
    if (this.storyIndex < 6) this.storyIndex = 6;
    this.gainXp(90);
  }

  showChapterFinale() {
    sound.playQuestComplete();
    this.modalOpen = true;
    this.ui.finaleText.textContent =
      'Вы прошли сюжетную цепочку от Отшельника до Цитадели Разлома, овладели Звёздными Камнями Стихий и узнали правду о крови Первого Писца!\n\n' +
      'Продолжайте исследовать подземелья и выполняйте поручения Всеволода, чтобы собрать все 50 листов Кодекса и пробудить форму Света или Пепла [8]!';
    this.ui.finaleSummary.innerHTML =
      `<b>Уровень:</b> ${this.player.level} · <b>Листы Кодекса:</b> ${this.player.pagesCount}/50 · <b>Камни стихий:</b> ${this.player.unlockedStones.length}/4`;
    this.ui.finaleModal.classList.remove('hidden');
  }

  triggerDash() {
    if (this.player.dashCooldown > 0 || this.player.dead) return;
    this.denseSys?.onPlayerDash();
    const forward = new THREE.Vector3(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw));
    const right = new THREE.Vector3(Math.cos(this.camYaw), 0, -Math.sin(this.camYaw));
    const dir = new THREE.Vector3();
    if (this.autoRun || this.keys.KeyW || this.keys.ArrowUp) dir.add(forward);
    this.autoRun = false;
    if (this.keys.KeyS || this.keys.ArrowDown) dir.sub(forward);
    if (this.keys.KeyD) dir.add(right);
    if (this.keys.KeyA) dir.sub(right);
    if (dir.lengthSq() < 0.01) dir.set(Math.sin(this.player.yaw), 0, Math.cos(this.player.yaw));
    else dir.normalize();
    if (this.telegraphs.some(t => this.inDanger(t) && t.duration - t.elapsed <= 0.26)) {
      this.battle.perfect();
      this.counterTime = 3;
      this.player.skillCooldowns[0] = 0;
      this.spawnShockwave(this.player.pos, 4, 0x5fffea);
      this.spawnFloatingText(this.player.pos, 'ТОЧНОЕ УКЛОНЕНИЕ', 'heal');
    }
    this.player.dashDir.copy(dir);
    this.player.dashTimer = 0.28;
    this.player.invulnTimer = 0.45;
    this.player.dashCooldown = 2.0;
    this.combatSpecSys?.onHeroDash();
    this.hero.playAnim('Dodge_Forward', 0.06, true);
    sound.playDash();
    if (this.player.mounted) {
      const stats = this.getHeroStats();
      const trampleDmg = Math.round((45 + stats.bonusDamage) * stats.damageMult);
      this.spawnShockwave(this.player.pos, 6.5, 0x7ce8ff);
      this.spawnBurst(this.player.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), 0x7ce8ff, 30);
      this.enemies.forEach((e) => {
        if (e.alive && e.pos.distanceTo(this.player.pos) <= 6.5) {
          this.damageEnemy(e, trampleDmg, true, 'crit');
          if (!e.isBoss) {
            const push = e.pos.clone().sub(this.player.pos).setY(0).normalize().multiplyScalar(4.5);
            e.pos.add(push);
            e.pos.y = this.getGroundY(e.pos.x, e.pos.z);
            e.model.root.position.copy(e.pos);
          }
        }
      });
    } else {
      this.spawnBurst(this.player.pos.clone().add(new THREE.Vector3(0, 1, 0)), 0xffaa44, 16);
    }
  }

  inDanger(t) {
    return (!t.owner || (t.owner.alive && t.owner.stunTimer <= 0)) &&
      Math.hypot(this.player.pos.x - t.x, this.player.pos.z - t.z) <= t.radius;
  }

  startGuard() {
    if (!this.started || this.modalOpen || this.player.dead || this.keys.guard) return;
    this.keys.guard=true;
    this.chargeStart=null;
    this.pendingCast=null;
    if (!(this.guardReady>this.elapsed)) {
      this.parryUntil=this.elapsed+.25;
      this.guardReady=this.elapsed+.8;
      this.epicVfxSys?.spawnRuneCircle(this.player.pos,0x68eaff,2);
    }
  }

  useSkill(idx,charge=0) {
    if (!this.started || this.modalOpen || this.player.dead) return;
    const skill = {...SKILLS[idx]};
    if (!SKILLS[idx] || this.keys.guard) return;
    if (idx && this.silentUntil>this.elapsed) return this.showBanner('Печать тишины · доступен удар [1]');
    const delay=Math.max(this.player.dashTimer,this.player.skillCooldowns[idx]);
    if (delay>0) {
      if (delay<=.22) this.pendingCast={idx,charge,until:this.elapsed+.25};
      return;
    }
    const manaCost = skillMana(idx);
    if (manaCost > 0 && (this.player.mana || 0) < manaCost) {
      return this.showBanner(`💧 Недостаточно Маны (${Math.floor(this.player.mana)}/${manaCost})! Выпей Зелье Маны [B] или скрафти его в [P]!`);
    }
    if (this.player.level < skill.unlockLevel) return this.showBanner(`🔒 Умение «${skill.name}» откроется на Уровне ${skill.unlockLevel}!`);

    if (skill.requiresChain === 'fire' && this.player.fireChainTimer <= 0) return this.showBanner('Сначала ударьте [2] Пепельным Когтем!');
    if (skill.requiresChain === 'light' && this.player.lightChainTimer <= 0) return this.showBanner('Сначала бросьте [4] Копьё Света!');

    const stats = this.getHeroStats();
    const pay=()=>{
      this.pendingCast=null;
      this.player.mana=Math.max(0, Math.min(this.player.maxMana||100,this.player.mana+(idx ? -manaCost : 3)));
      this.player.skillCooldowns[idx]=skill.cooldown*(1-stats.cdr);
    };
    if (skill.type === 'heal') {
      if (this.player.hp>=this.player.maxHp && !this.player.curse) return this.showBanner('Здоровье полное');
      pay();
      applyStyle(this,skill);
      const strength=Math.max(skill.heal,stats.maxHp*.17)*stats.healMult;
      const healAmount=Math.min(stats.maxHp-this.player.hp,Math.round(strength*(this.player.moralPath==='light'?1.35:1)));
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + healAmount);
      this.player.curse = Math.max(0, this.player.curse + skill.curseDelta);

      this.player.attackAnimTimer = 0.6;
      this.hero.playAnim('Spellcast_Raise', 0.08, true);
      sound.playHeal();
      this.epicVfxSys?.spawnRuneCircle(this.player.pos, skill.color || 0x38bdf8, 3.2);
      this.spawnBurst(this.player.pos.clone().add(new THREE.Vector3(0, 1.3, 0)), skill.color, 24);
      this.spawnFloatingText(this.player.pos,healAmount ? '+'+healAmount : 'Очищение','heal');
      return;
    }

    const counter = idx === 0 && this.counterTime > 0;
    const valid=e=>e?.alive && !e.untouchable && e.pos.distanceTo(this.player.pos)<=
      skillReach(counter ? {range:12} : skill,e);
    if (!valid(this.selectedTarget) && !(this.lockOn && this.selectedTarget?.alive)) {
      const score=e=>{
        const v=e.pos.clone().sub(this.player.pos);
        return v.length()-.45*(v.x*Math.sin(this.player.yaw)+v.z*Math.cos(this.player.yaw));
      };
      this.selectedTarget=this.enemies.filter(valid).sort((a,b)=>score(a)-score(b))[0];
    }
    const target=this.selectedTarget;
    if (!valid(target)) return this.showBanner('Нет доступной цели в радиусе удара · Tab для смены');
    pay();
    let power=1;
    if (!idx) {
      this.strike=this.strikeUntil>this.elapsed ? this.strike%5+1 : 1;
      this.strikeUntil=this.elapsed+1.65;
      skill.strike=this.strike;
      power=[0,1,1.1,1.3,1.8,2.1][this.strike];
      if(this.battle.awake){
        power*=1.35;
        skill.color=this.battle.light?0xffdf89:0xff4821;
        skill.aoeRadius=5;
        this.spawnShockwave(this.player.pos,5,skill.color);
      }
      if (this.strike>=3) skill.aoeRadius=Math.max(skill.aoeRadius||0,[0,0,0,2.5,4.5,6.5][this.strike]);
    } else if (idx===1 && charge>=.7) {
      power=charge>=1.5 ? 1.7 : 1.35;
      skill.aoeRadius=charge>=1.5 ? 5 : 3;
    }
    this.autoRun = false;
    if (this.player.mounted) this.toggleMount(false);
    if (counter) this.counterTime = 0;

    this.player.yaw = Math.atan2(target.pos.x - this.player.pos.x, target.pos.z - this.player.pos.z);
    this.player.attackAnimTimer = skill.strike ? .39 : .52;
    if (skill.id === 'staff_strike') this.hero.playAnim('Staff'+skill.strike, 0.055, true);
    else if (skill.id === 'archangel_wing' || skill.id === 'archangel_judgment') this.hero.playAnim('Spellcast_Raise', 0.08, true);
    else this.hero.playAnim('Spellcast_Shoot', 0.08, true);


    if(skill.type==='fire' || skill.type==='chain_aoe')power*=1+.02*(rank(this.player,'dragon')-1);
    const fireBonus = (skill.type === 'fire' || skill.type === 'chain_aoe') && this.player.moralPath === 'dark' ? 1.3 : 1.0;
    const isCrit = this.battle.critUntil>this.elapsed || Math.random() < (idx?stats.magicCrit:stats.crit);
    this.battle.critUntil=0;
    const glancing=idx!==0 && Math.random()>=stats.magicAccuracy;
    if(glancing)power*=.75;
    if(idx)power*=1+stats.precision;
    power*=1+.02*(rank(this.player,idx===0?'melee':'magic')-1);
    let rawDamage = Math.round(power * (counter ? 2 : 1) * (skill.damage + (idx?stats.magicPower:stats.bonusDamage)) * fireBonus * stats.damageMult * (1 + (this.player.level - 1) * 0.075) * (isCrit ? 1.45 : 1.0));
    const feats=this.activeDungeon?.feats;
    if(feats&&!feats.moves.includes(idx))feats.moves.push(idx);
    if (this.denseSys) rawDamage = this.denseSys.modifyOutgoingDamage(target, rawDamage, idx);
    if (idx === 0) this.denseSys?.trySmashNearbyBarrels();

    this.player.curse = Math.max(0, Math.min(100, this.player.curse + skill.curseDelta));
    if (skill.opensChain === 'fire' && this.player.level >= 2) this.player.fireChainTimer = skill.chainWindow;
    if (skill.opensChain === 'light' && this.player.level >= 4) this.player.lightChainTimer = skill.chainWindow;
    if (skill.requiresChain === 'fire') this.player.fireChainTimer = 0;
    if (skill.requiresChain === 'light') this.player.lightChainTimer = 0;
    applyStyle(this,skill);

    const color = counter ? 0x5fffea : skill.color;
    if (skill.id === 'archangel_wing') this.player.wingsTimer = 3.2;
    if (idx === 0) {
      this.epicVfxSys?.spawnSlashArc(this.player.pos, this.player.yaw, color, skill.strike);
    } else {
      this.epicVfxSys?.spawnRuneCircle(this.player.pos, color, 3.0);
      if (idx === 1 || idx === 2) this.epicVfxSys?.spawnFireMeteor(target.pos);
      else if (idx === 3 || idx === 4 || idx === 6) this.epicVfxSys?.spawnSkyLightningStrike(target.pos);
      else this.epicVfxSys?.spawnIceSpikes(target.pos);
    }
    sound.playNoise(0.13, 0.055, 1900);
    this.spells.launch(this.hero.handGlow, target, counter ? 'counter' : skill.id, color, point => {
      if (!target.alive && !skill.aoeRadius) return;
      this.spawnBurst(point, color, skill.aoeRadius ? 30 : 14);
      if (counter && !target.isBoss) target.stunTimer = 1.2;
      if(glancing)this.spawnFloatingText(point.clone().add(new THREE.Vector3(0,3,0)),'Скользящий удар','normal');
      this.resolveSkill(target, skill, rawDamage, isCrit, stats.lifesteal);
    }, 0, idx===0 && !counter ? this.battle.element('normal',skill) : null);
  }

  resolveSkill(target, skill, damage, critical, lifesteal) {
    const fire = skill.type === 'fire' || skill.type === 'chain_aoe';
    const judgment = skill.id === 'archangel_judgment';
    const wings = skill.id === 'archangel_wing';
    const element=this.battle.element(fire?'fire':'normal',skill);
    this.fields.impact(element,target.pos,skill.aoeRadius||3);
    if (skill.aoeRadius) {
      this.shakeTimer = wings ? 0.32 : 0.22;
      this.spawnShockwave(target.pos, skill.aoeRadius, skill.color);
      if (judgment) this.spawnSkyPillar(target.pos, skill.color);
    }
    if (wings || judgment) sound.playArchangelWing();
    else if (skill.id === 'rift_burst') sound.playRiftBurst();
    else if (fire) sound.playFireClaw();
    else sound.playStaffHit();

    let dealt = 0;
    for (const enemy of skill.aoeRadius ? this.enemies : [target]) {
      const extra = enemy.isBoss ? (wings ? 2.4 : judgment ? 2 : 2.2) : 0;
      if (!enemy.alive || (skill.aoeRadius && enemy.pos.distanceTo(target.pos) > skill.aoeRadius + extra)) continue;
      if (enemy.untouchable) continue;
      if (skill.strike===4) {
        if (enemy.isBoss) enemy.stagger=(enemy.stagger||0)+22;
        else {
          enemy.stunTimer=.85;
          enemy.shieldDown=this.elapsed+3;
          this.battle.push(enemy,enemy.lift>this.elapsed ? .25 : 1.45);

        }
      }
      dealt += this.damageEnemy(enemy, damage, critical || wings || judgment, fire ? 'fire' : 'normal',skill);
      if (judgment && !enemy.isBoss && enemy.alive) enemy.stunTimer = skill.stunDuration;
    }
    if(dealt>0){
      if(fire)guildEvent(this,'ash');
      if(judgment||skill.type==='light')guildEvent(this,'mages');
      if(fire&&this.player.equipped.left==='guild_ash')lifesteal+=.04;
      if(skill.type==='chain_aoe'&&this.player.equipped.book==='guild_mages')
        this.player.mana=Math.min(this.player.maxMana,this.player.mana+12);
    }
    if(dealt>0 && fire && this.player.school.dragon)practice(this,'dragon',8);
    if(dealt>0)practice(this,skill.strike?'melee':'magic',skill.strike?4:8);
    if (dealt && target.alive && skill.strike===4 && this.player.pagesCount>=15 && this.companionBountySys?.companionActive) {
      this.spawnSkyPillar(target.pos,0xffdb70);
      this.damageEnemy(target,damage*.35,false,'companion');
    }
    if (dealt && target.alive && this.player.pagesCount>=35 && skill.strike===3) {
      this.epicVfxSys?.spawnSlashArc(target.pos,this.player.yaw,0xa373ff);
      this.damageEnemy(target,damage*.4,false,'echo');
    }
    if (dealt && target.alive && this.player.pagesCount>=45 && (this.player.darkEntityTimer>0 || this.player.curse>=50) && (judgment || wings || skill.opensChain==='light')) {
      this.spawnShockwave(target.pos,4,0xa683ff);
      this.damageEnemy(target,damage*.5,false,'echo');
    }
    if (lifesteal > 0 && dealt > 0) {
      const leech = Math.max(1, Math.round(dealt * lifesteal));
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + leech);
      this.spawnFloatingText(this.player.pos.clone().add(new THREE.Vector3(0, 2.3, 0)), `+${leech}`, 'heal');
    }
  }

  damageEnemy(enemy, amount, isCrit, style,skill=null) {
    if (!enemy.alive || enemy.untouchable) return 0;
    const stats = this.getHeroStats();
    if (style!=='execute'&&guarded(this,enemy)) {
      amount*=.35;
      this.spawnFloatingText(enemy.pos,'Щит · 4-й удар пробивает','heal');
    }
    const assist=style==='burn'||style==='companion'||style==='echo'||style==='reaction';
    if(style!=='execute'&&style!=='burn')amount=this.battle.armor(enemy,amount,skill);
    if (!assist) {
      this.comboCount = Math.min(99, (this.comboCount || 0) + 1);
      if(this.activeDungeon)this.activeDungeon.feats.chain=Math.max(this.activeDungeon.feats.chain,this.comboCount);
      if (this.comboCount > (this.stats.maxCombo || 0)) this.stats.maxCombo = this.comboCount;
      this.comboTimer = 4.5;
      const elemTag = style==='execute'?null:this.battle.element(style,skill);
      if (elemTag && !enemy._inCombo) {
        enemy._inCombo = true;
        this.combatSpecSys?.applyElement(enemy, elemTag, amount);
        enemy._inCombo = false;
        if (!enemy.alive) return 0;
      }
    }
    const comboMult = assist ? 1 : 1 + Math.min(0.40, this.comboCount * 0.02);
    let finalDmg = Math.round(amount * comboMult);
    if(style==='execute')finalDmg=enemy.hp;
    if (enemy.isBoss) {
      if (this.activeDungeon?.puzzle.wrath) finalDmg = Math.round(finalDmg*1.35);
      // FINAL BOSS GATE: Only wearing the ENCHANTED Dragon Cap Armor (all 8 Dragons defeated!) can break the 3 Devil Parts' Hellfire Shield!
      const isDevilPartBoss = enemy.id === 'boss_the_devil' || enemy.id === 'boss_devil_part2' || enemy.id === 'boss_devil_true';
      if (isDevilPartBoss && this.player.equipped.relic !== 'craft_dragon_armor_enchanted') {
        finalDmg = Math.max(1, Math.round(finalDmg * 0.06));
        if (enemy.hp - finalDmg < enemy.maxHp * 0.15) {
          finalDmg = Math.max(0, enemy.hp - Math.ceil(enemy.maxHp * 0.15));
          if (!this.dragonArmorWarnAt || this.elapsed > this.dragonArmorWarnAt) {
            this.dragonArmorWarnAt = this.elapsed + 4.5;
            const slain = (this.progress.defeatedDragons || []).length;
            this.showBanner(`🐉🔥 ЩИТ РАЗЛОМА НЕПРОБИВАЕМ! Победи всех 8 Драконов (${slain}/8), выкуй и надень рыжую зачарованную Драконью броню [P]!`);
          }
        }
      }
      finalDmg = Math.round(finalDmg * (stats.bossDamageMult || 1));
      if (enemy.staggerStunned) finalDmg = Math.round(finalDmg * 1.35);
      // Boss Stagger Gauge (0..100 -> Break Stun 3s + 35% bonus damage!)
      enemy.stagger = (enemy.stagger || 0) + (isCrit ? 18 : 11);
      if (enemy.stagger >= 100) {
        enemy.stagger = 0;
        enemy.stunTimer = 3.0;
        enemy.staggerStunned = true;
        enemy.casting = null;
        this.clearTelegraphs();
        sound.playQuestComplete();
        this.shakeTimer = 0.35;
        this.spawnFloatingText(enemy.pos.clone().add(new THREE.Vector3(0, 5.4, 0)), '💥 ПРОБИТИЕ! (+35%)', 'crit');
      }
    }
    if (enemy.isBoss && ['boss_the_devil','boss_devil_part2','boss_devil_true'].includes(enemy.id)) {
      // A crit cannot skip an arena phase or break the armour gate.
      const threshold=[0,.67,.34,0][enemy.phase];
      const floor=this.player.equipped.relic==='craft_dragon_armor_enchanted' ? threshold : Math.max(.15,threshold);
      finalDmg=Math.min(finalDmg,Math.max(0,enemy.hp-Math.ceil(enemy.maxHp*floor)));
    }
    if (enemy.isBoss && this.endgameSys) {
      finalDmg = this.endgameSys.interceptBossDamage(enemy, finalDmg, style === 'fire' || (style === 'crit' && skill === null));
    }
    const actualDamage=Math.min(finalDmg,enemy.hp);
    enemy.hp = Math.max(0, enemy.hp - finalDmg);
    if (enemy.isBoss) this.endgameSys?.checkBossPhaseTransitions(enemy);
    if(style!=='burn'){
      this.battle.hit(enemy,actualDamage,isCrit,style,skill);
      enemy.hitFlash = .18;
    }
    this.spawnFloatingText(enemy.pos.clone().add(new THREE.Vector3(0, enemy.isBoss ? 4.8 : 2.1, 0)), isCrit ? `${finalDmg}!` : `${finalDmg}`, isCrit ? 'crit' : style==='burn'?'fire':style);
    if (enemy.isBoss && ['boss_the_devil','boss_devil_part2','boss_devil_true'].includes(enemy.id) && enemy.phase<3 && enemy.hp<=Math.ceil(enemy.maxHp*(enemy.phase===1 ? .67 : .34))) {
      enemy.phase++;
      this.clearTelegraphs();
      sound.playBossRoar();
      this.shakeTimer=.55;
    } else if (enemy.isBoss && enemy.phase === 1 && enemy.hp > 0 && enemy.hp <= enemy.maxHp * 0.5) {
      enemy.phase = 2; enemy.specialTimer = 1.5; sound.playBossRoar(); this.shakeTimer = 0.55;
      this.showBanner(`🔥 ФАЗА II: ${enemy.name} впадает в ярость!`);
      this.world.riftLight.color.setHex(0xff2211);
    }
    if (enemy.hp <= 0) {
      this.lootJuiceSys?.triggerCritJuice(enemy.pos, finalDmg, true);
      this.killEnemy(enemy);
    } else if (isCrit && finalDmg >= 65 && !assist) {
      this.lootJuiceSys?.triggerCritJuice(enemy.pos, finalDmg, false);
    }
    if(!assist&&enemy.alive&&this.battle.copyUntil>this.elapsed&&finalDmg>0&&!this.modalOpen)
      this.damageEnemy(enemy,finalDmg*.4,false,'echo');
    return finalDmg;
  }

  awardBiblePages(count, sourceLabel = '') {
    count = Math.min(count, 50 - this.player.pagesCount);
    if (count <= 0) return;
    const prev = this.player.pagesCount;
    this.player.pagesCount = Math.min(50, this.player.pagesCount + count);
    reveal(this,prev);
    this.getHeroStats();
    this.spawnFloatingText(this.player.pos.clone().add(new THREE.Vector3(0, 2.5, 0)), `+${count} 📜 (${this.player.pagesCount}/50)`, 'crit');
    if (prev < 50 && this.player.pagesCount >= 50) {
      this.showBanner('🌋 ВСЕ 50 ЛИСТОВ КОДЕКСА СОБРАНЫ! ОТКРЫТО ПРЕВРАЩЕНИЕ [8]!');
    }
  }

  killEnemy(enemy) {
    if(enemy.isBoss){
      this.battle.art.seal(enemy.pos,this.activeDungeon?.def.index||0);
      this.focusUntil=this.elapsed+1.15;
      this.battle.cinema=Math.max(this.battle.cinema,this.elapsed+.92);
      this.battle.subject=enemy.pos.clone();
    }
    resetReactions(enemy);
    enemy.lift=0;enemy.lastElement=null;
    enemy.alive = false; enemy.casting = null; enemy.model.root.visible = false;
    enemy.respawnTimer = enemy.isBoss ? 9999 : enemy.isElite ? 45 : 18;
    if (this.selectedTarget === enemy) this.selectedTarget = null;
    this.spawnBurst(enemy.pos.clone().add(new THREE.Vector3(0, 1.5, 0)), 0xff8833, enemy.isBoss ? 60 : 24);
    if(enemy.order)return this.order.victory(enemy);
    if (enemy.summon) return;
    if(enemy.warden)return defeatWarden(this);
    if(!enemy.revived&&!this.activeDungeon)this.life?.credit(enemy);
    if (enemy.revived) {
      this.advanceDungeon();
      this.saveGame();
      return;
    }
    if(this.companionBountySys?.companionActive)this.legacy.bond++;
    drop(this,enemy);
    this.questChainSys?.recordEvent("regionalKills");
    this.stats.kills = (this.stats.kills || 0) + 1;
    if(this.metrics && this.metrics.data.first.kill==null)this.metrics.event('kill');
    const reward=enemy.isDungeonEnemy?difficulty(this.activeDungeon?.mode).reward:1;
    this.gainXp(Math.round(enemy.xp*reward));
    const foundPack=rollPack(this,enemy);
    const basic=!enemy.isElite&&!enemy.isBoss&&!enemy.worldDragonId;
    const coins=enemy.goldMin+Math.random()*(enemy.goldMax-enemy.goldMin+1);
    const goldDrop=Math.floor(coins*reward*(this.getHeroStats().xpGoldMult||1)*(basic ? .62 : 1)*(this.player.reputation.gold>=100?1.35:1));
    this.player.gold += goldDrop;
    this.spawnFloatingText(enemy.pos.clone().add(new THREE.Vector3(0, 1.6, 0)), `+${goldDrop} 🪙`, 'crit');
    // 3D Glowing Loot Beams (Diablo/WoW style) & Bounty/Sky-Ship Kill Tracking!
    this.companionBountySys?.onEnemyKilled(enemy);
    this.denseSys?.onEnemyKilled(enemy);
    this.openingHookSys?.onEnemyKilled(enemy);
    if (enemy.isBoss || enemy.isDragon || (enemy.isElite && Math.random() < 0.45) || Math.random() < 0.22) {
      const rarity = (enemy.isBoss || enemy.isDragon) ? (Math.random() < 0.25 ? 'legendary' : 'epic') : enemy.isElite ? 'epic' : 'rare';
      this.lootJuiceSys?.spawnLootDrop(enemy.pos, {
        gold: Math.round(goldDrop * 0.5),
        shards: (enemy.isBoss || enemy.isDragon) ? 1 : 0,
        label: enemy.isDragon ? 'Чешуя Дракона' : (enemy.isBoss ? 'Трофей Босса' : 'Мешок золота'),
        rarity
      });
    }

    // Crafting & Cooking Resource Drops from Enemies & Bosses!
    if (enemy.isBoss) {
      this.addResource(enemy.isDragon || enemy.id === 'boss_the_devil' ? 'dragon_scale' : 'gold_ingot', 2);
      this.addResource('meat', 2);
      this.addResource('honey', 1);
    } else if (enemy.isElite) {
      this.addResource(this.player.pos.x < -350 ? 'frost_crystal' : 'iron_ore', 2);
      this.addResource('meat', 1);
    } else {
      if (Math.random() < 0.65) this.addResource(enemy.id === 'wolf' ? 'meat' : 'iron_ore', 1);
      if (Math.random() < 0.35) this.addResource('herbs', 1);
    }

    // Bible Pages are strictly hard-earned: NO random open-world mob drops!
    // Hermit, king, Odin, eleven sets of four and three in the Sun Temple.
    if (this.activeDungeon && enemy.isDungeonEnemy) {
      this.onDungeonEnemyKilled(enemy);
      this.saveGame();
      return;
    }

    if(foundPack)this.saveGame();
    if (enemy.dropItem && !this.player.inventory.includes(enemy.dropItem)) {
      const dropChance = (enemy.isBoss || enemy.isDragon) ? 0.65 : 0.22;
      if (Math.random() < dropChance) {
        this.player.inventory.push(enemy.dropItem);
        this.showBanner(`✨ ДОБЫЧА: «${ITEMS[enemy.dropItem].name}» [I]!`);
      }
    }

    if (enemy.id === 'imp') {
      this.progress.impsKilled += 1;
      if (this.progress.impsKilled >= 3 && this.storyIndex === 2) {
        this.storyIndex = 3;
        this.showBanner('✦ Шипуны изгнаны! Идите к Кузнецу Добрыне в Западный Замок!');
      }
    }
    if (enemy.id === 'wolf_leader') {
      this.progress.wolfLeaderKilled = true;
      if (this.storyIndex < 5) this.storyIndex = 5;
      this.showBanner('⚔️ Вожак повержен! Идите к Лесному Духу на Древнем Городище (восток)!');
    }
    if (enemy.id === 'elite_knight') {
      this.progress.eliteKnightKilled = true;
      this.unlockDivineStone('air');
      if (this.storyIndex < 7) this.storyIndex = 7;
      this.showBanner('🌪️ Проклятый Витязь повержен! Вы обрели Камень Воздуха! Путь в Северную Цитадель открыт!');
    }

    if (enemy.isTowerEnemy) {
      this.endgameSys.towerActive=false;
      this.progress.towerBestFloor = Math.max(this.progress.towerBestFloor || 0, enemy.towerFloor || 1);
      this.player.shards = (this.player.shards || 0) + 2;
      sound.playQuestComplete();
      this.showBanner(`🗼 ЭТАЖ ${enemy.towerFloor} БАШНИ ПРОЙДЕН! +2 Осколка 💎! Открой [J] → Эндгейм для следующего этажа!`);
      this.saveGame();
      return;
    }
    if (enemy.isSecret11thBoss) {
      this.progress.secretBossDefeated = true;
      this.player.talentPoints = (this.player.talentPoints || 0) + 5;
      this.player.shards = (this.player.shards || 0) + 10;
      sound.playQuestComplete();
      this.showBanner('🌌🏆 СЕКРЕТНЫЙ 11-Й БОСС ПОВЕРЖЕН! +5 Талантов, +10 Осколков 💎! ТЫ — АБСОЛЮТНАЯ ЛЕГЕНДА!');
      this.saveGame();
      return;
    }
    if (enemy.worldDragonId) {
      if (!this.progress.defeatedDragons) this.progress.defeatedDragons = [];
      enemy.respawnTimer = 90;
      if (!this.progress.defeatedDragons.includes(enemy.worldDragonId)) {
        this.progress.defeatedDragons.push(enemy.worldDragonId);
        this.addResource('dragon_heart', 1);
        this.addResource('dragon_scale', 2);
        this.player.talentPoints = (this.player.talentPoints || 0) + 1;
        sound.playQuestComplete();
        this.showBanner(`🐉❤️‍🔥 ${enemy.name} ПОВЕРЖЕН! (${this.progress.defeatedDragons.length}/8 Драконов) · +1 Сердце Дракона, +2 Чешуи, +1 Талант!`);
        this.saveGame();
      } else {
        this.addResource('dragon_scale', 1);
        this.showBanner(`🐉 ${enemy.name} снова повержен! +1 Чешуя Дракона (возрождение через 90 сек)`);
      }
      return;
    }
    if (enemy.isProvocateur) {
      this.progress.peaceStep = 3;
      sound.playQuestComplete();
      this.showBanner('📜 Грамота Войны у тебя! Вернись к Советнику Малгору и разоблачи его перед Ярлом!');
      this.saveGame();
      return;
    }
    if (enemy.isDemonAdvisorBoss) {
      this.progress.peaceStep = 3.5;
      this.player.shards = (this.player.shards || 0) + 3;
      sound.playQuestComplete();
      this.showBanner('🌋✨ Помощник Разорителя Малгор повержен! Поговори с Ярлом Рагнаром — война остановлена!');
      this.saveGame();
      return;
    }
    if (enemy.isAskeladdMate) {
      this.progress.askeladdMateDefeated = true;
      sound.playQuestComplete();
      this.showBanner('🏴‍☠️ Старпом Аскелада повержен! Поговори с Капитаном Аскеладом!');
      this.saveGame();
      return;
    }
    if (enemy.isSkyEcho && !this.progress.skyEchoKilled) {
      this.progress.skyEchoKilled = true;
      this.progress.skyQuestStep = 5;
      this.player.talentPoints = (this.player.talentPoints || 0) + 2;
      sound.playQuestComplete();
      this.showBanner('🕊️ Страж Небесного Суда повержен! +2 Таланта · Вернись к Престолу Хранителя!');
      this.saveGame();
      return;
    }
    if (enemy.isPriestBoss && !this.progress.priestDefeated) {
      this.progress.priestDefeated = true;
      this.clearTelegraphs();
      if (this.world.churchDarkLight) this.world.churchDarkLight.color.setHex(0xffe484);
      sound.playQuestComplete();
      this.showBanner('🏰 Разум Архивиста Мефодия освобождён! Вернитесь к Королю Всеволоду!');
      setTimeout(() => this.openDialogue('priest_freed'), 1100);
    } else if (enemy.id==='boss_serpent' && !this.progress.bossDefeated) {
      this.progress.bossDefeated = true;
      this.clearTelegraphs();
      this.visionDelay = 1.3;
      this.storyIndex = Math.max(8, this.storyIndex);
    }
    this.saveGame();
  }

  damagePlayer(amount,label='Вражеская атака',source=null) {
    if (this.player.dead || this.player.invulnTimer > 0) {
      if (this.player.invulnTimer > 0) this.spawnFloatingText(this.player.pos, 'УКЛОНЕНИЕ!', 'heal');
      return;
    }
    const stats = this.getHeroStats();
    this.autoRun = false;
    const diffMult = difficulty(this.activeDungeon?.mode??this.settingsSys?.settings?.difficulty).enemyDmg;
    if(this.denseSys?.activeBoons.has('aegis_shield'))amount*=.75;
    let dmg = Math.max(1, Math.round(amount * diffMult * (1 - stats.defense)));

    if (label==='Пепельный жар') dmg=10;
    if (source && this.keys.guard && !this.player.dashTimer) {
      if (this.parryUntil>this.elapsed) {
        this.battle.perfect(source);
        practice(this,'guard',12);
        this.parryUntil=0;
        this.counterTime=3;
        this.player.skillCooldowns[0]=0;
        if (source.isBoss) source.stagger=(source.stagger||0)+25;
        else source.stunTimer=1.6;
        this.spawnShockwave(this.player.pos,3,0x79ffff);
        this.spawnFloatingText(this.player.pos,'ПАРИРОВАНИЕ · [1]','heal');
        return;
      }
      const cost=Math.ceil(dmg*.25*(1-.02*(rank(this.player,'guard')-1)));
      if (this.player.mana>=cost) {
        practice(this,'guard',5);
        this.player.mana-=cost;
        dmg=Math.ceil(dmg*.3);
        this.spawnFloatingText(this.player.pos,'БЛОК','heal');
      }
    }
    if (source?.role==='spider') this.slowUntil=this.elapsed+2;
    if (source?.role==='silence') this.silentUntil=this.elapsed+1.6;
    if (this.player.pagesCount>=20 && !(this.barrierCd>this.elapsed) && this.player.hp-dmg<this.player.maxHp*.35) {
      this.barrierCd=this.elapsed+45;
      dmg=Math.max(0,dmg-Math.ceil(this.player.maxHp*.2));
      this.spawnShockwave(this.player.pos,3,0x87ffcc);
      this.spawnFloatingText(this.player.pos,'ЩИТ КНИГИ','heal');
      if (!dmg) return;
    }

    // ARTIFACT I (Infused Arm): 200 Block Shield — 90% of incoming damage goes into Block, only 10% hits HP!
    if (this.player.infusedArm && (this.player.blockShield || 0) > 0) {
      const toBlock = Math.min(this.player.blockShield, Math.round(dmg * 0.90));
      this.player.blockShield = Math.max(0, this.player.blockShield - toBlock);
      dmg = Math.max(1, dmg - toBlock);
      this.spawnFloatingText(this.player.pos.clone().add(new THREE.Vector3(0, 2.8, 0)), `🛡️ БЛОК -${toBlock}`, 'heal');
    }

    this.player.hp = Math.max(0, this.player.hp - dmg);
    sound.playHurt(); this.shakeTimer = this.settingsSys?.settings.cameraShake === false ? 0 : 0.16;
    this.spawnFloatingText(this.player.pos.clone().add(new THREE.Vector3(0, 2.2, 0)), `-${dmg}`, 'enemy-hit');

    if (!this.player.hp && this.player.pagesCount>=40 && this.activeDungeon && !this.activeDungeon.bookUsed) {
      this.activeDungeon.bookUsed=true;
      this.player.hp=Math.ceil(this.player.maxHp*.4);
      this.player.invulnTimer=3;
      this.showBanner('Книга вернула тебя к жизни');
      this.saveGame();
      return;
    }
    // ARTIFACT II (Heart of Eclipse): Second Wind automatic lethal-save revive (90s CD)!
    if (this.player.hp <= 0 && this.player.infusedHeart && (this.player.secondWindCd || 0) <= 0) {
      this.player.secondWindCd = 90;
      this.player.hp = Math.round(this.player.maxHp * 0.60);
      if (this.player.infusedArm) this.player.blockShield = 200;
      this.player.invulnTimer = 3.0;
      sound.playArchangelWing();
      this.spawnShockwave(this.player.pos, 10.0, 0xd946ef);
      this.showBanner('❤️‍🔥 СЕРДЦЕ ЗАТМЕНИЯ: ВТОРОЕ ДЫХАНИЕ! (+60% HP, 200 Блока, 3с неуязвимости!)');
      return;
    }
    if (this.player.hp <= 0) {
      this.spells.clear();
      this.metrics?.event('death',this.activeDungeon?.def);
      this.player.dead = true;this.order?.stop();
      this.battle.reset();this.fields?.clear();
      showDeath(this,label,dmg);
      this.modalOpen = true;
      this.ui.deathModal.classList.remove('hidden');
    }
  }

  // ===== PLOT TWIST: BURNING STARTING AREA + HERMIT IN TRUE DEVIL FORM (PART III/III!) =====
  activateBurningStartTwist() {
    if (this.hermitTwistActive) return;
    this.hermitTwistActive = true;
    const hLoc = WORLD_LOCATIONS.hermitHut;
    const hy = getTerrainHeight(hLoc.x, hLoc.z);

    if (this.hermit && this.progress.hermitPageClaimed) this.hermit.root.visible = false;

    this.burningStartGroup = new THREE.Group();
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xff4500, transparent: true, opacity: 0.85 });
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xffc83d, transparent: true, opacity: 0.9 });
    this.startFlames = [];
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const r = 4.5 + (i % 3) * 4.2;
      const fx = hLoc.x + Math.cos(a) * r;
      const fz = hLoc.z + Math.sin(a) * r;
      const fy = getTerrainHeight(fx, fz);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.95 + (i % 3) * 0.35, 3.2 + (i % 4) * 1.1, 7), i % 2 === 0 ? flameMat : coreMat);
      cone.position.set(fx, fy + 1.6, fz);
      this.burningStartGroup.add(cone);
      this.startFlames.push({ mesh: cone, phase: i * 0.9 });
    }
    const infernoLight = new THREE.PointLight(0xff3300, 12.0, 55);
    infernoLight.position.set(hLoc.x, hy + 8, hLoc.z);
    this.burningStartGroup.add(infernoLight);
    this.scene.add(this.burningStartGroup);

    this.world.dungeonPortals.find(d=>d.index===12).ring.parent.visible=true;
  }

  respawnPlayer() {
    this.selectedTarget = null;
    this.lockOn = false;
    this.autoRun = false;
    if (this.player.mounted) this.toggleMount(false);
    this.counterTime = 0;
    this.player.dead = false; this.modalOpen = false; this.ui.deathModal.classList.add('hidden');
    this.player.hp = this.player.maxHp; this.player.curse = 0;
    revive(this);
    this.player.yaw = Math.PI;
    this.camYaw = this.targetCamYaw = 0;
    this.hero.root.position.copy(this.player.pos);
    this.clearTelegraphs();
    this.saveGame();
  }

  // =========================================================================
  // Dungeon instances
  // =========================================================================
  enterDungeon(dungeonDef, resume = null) {
    if (!dungeonDef || dungeonLock(dungeonDef,this.progress) ||
        (dungeonDef.requiresDevilTrials && this.progress.devilTrialsDone < DEVIL_TRIALS.length)) return;
    if (!resume && (!dungeonDef.pos || this.player.pos.distanceTo(dungeonDef.pos)>=7)) return;
    if (!resume) this.discoverPortal(dungeonDef);
    this.autoRun = false;
    this.destination = null;
    if (this.player.mounted) this.toggleMount(false);
    if (this.activeDungeon) return;
    if (this.wingFlightSys?.flying) this.wingFlightSys.toggleFlight(true);
    this.spells.clear();
    this.clearTelegraphs();
    this.selectedTarget = null;
    this.overworldReturnPos = new THREE.Vector3(dungeonDef.portal.x, getTerrainHeight(dungeonDef.portal.x, dungeonDef.portal.z + 8), dungeonDef.portal.z + 8);

    // Hide overworld enemies while inside dungeon
    this.order?.stop();
    this.overworldEnemies = this.enemies;
    this.overworldEnemies.forEach((e) => { e.model.root.visible = false; });
    this.enemies = [];

    const inst = buildDungeonInstance(dungeonDef, this.textures, this.models);
    this.scene.add(inst.group);

    this.battle.reset();this.fields?.clear();
    this.activeDungeon = {
      ...inst,
      def: dungeonDef,
      mode:resume?(resume.mode||'normal'):(this.settingsSys?.settings?.difficulty||'normal'),
      hunt:resume?(Number.isInteger(resume.hunt)?contract(this,dungeonDef,resume.hunt):null):contract(this,dungeonDef),
      roomIndex: 0,
      feats:resume?.feats||{chain:0,guard:0,moves:[],clean:0,drank:false},
      seconds:resume?.seconds||0,chosen:resume?.chosen||[],
      bookUsed:!!resume?.bookUsed, waveIndex: 0,
      startedAt: this.elapsed,
      checkpoint:resume?.checkpoint, introduced:!!resume?.introduced,
      cleared: !!resume?.cleared,
      puzzle: resume?.puzzle || {kind:encounter({def:dungeonDef}).kind,used:dungeonDef.index===8 ? [1] : [],time:0,charge:0,done:false}
    };

    // Move hero into Room 0 looking straight forward (-Z) into the dungeon!
    this.player.pos.copy(inst.spawnPos);
    this.player.yaw = Math.PI;
    this.camYaw = this.targetCamYaw = 0;
    this.hero.root.position.copy(this.player.pos);

    this.scene.fog.color.setHex(dungeonDef.theme.fog);
    this.scene.fog.density = 0.011;

    sound.playBossRoar();
    this.showBanner(`🌀 ${dungeonDef.name} · ${difficulty(this.activeDungeon.mode).label} · Зал ${(resume?.room??0)+1}/${inst.rooms.length}`);
    const ad = this.activeDungeon;
    this.denseSys?.restoreBoons(resume?.boons);
    this.comboCount=0;
    ad.roomIndex = resume?.room ?? 0;
    if (resume && !ad.checkpoint && ad.roomIndex>=2) ad.checkpoint={room:ad.roomIndex};
    for (const b of ad.barriers) {
      b.open = b.roomIndex < ad.roomIndex;
      b.mesh.visible = !b.open;
    }
    ad.exitPortalGroup.visible = ad.cleared;
    if (!ad.cleared) this.spawnDungeonRoomWave(ad.roomIndex,resume?.wave ?? 0);
    if (!resume){
      this.metrics?.event('enter',dungeonDef);
      return this.saveGame();
    }
    for (const e of this.enemies) {
      const saved = resume.foes.find(f=>f.slot===e.slot);
      if (!saved) e.alive = e.model.root.visible = false;
      else {
        const {pos,...stats} = saved;
        for (const k of ['omenIn','omenStep','revived','raised','hp','phase','stagger','staggerStunned','attackTimer','specialTimer','stunTimer'])
          if (stats[k]!==undefined) e[k]=stats[k];
        if(!e.isBoss&&!e.isDragon){
          if(stats.frostLock>0&&stats.frostLock<=3.5)e.frostLock=stats.frostLock;
          const b=stats.burn;
          if(stats.frost>0&&stats.frost<=1.15){
            e.frost=stats.frost;
            this.battle.art.mantle(e,true);
          }else if(b&&Number.isInteger(b.left)&&b.left>0&&b.left<=3&&b.next>0&&b.next<=.65&&Number.isSafeInteger(b.damage)&&b.damage>0){
            e.burn={...b};
            this.battle.art.mantle(e,false);
          }
        }
        if(Number.isFinite(stats.armor)&&stats.armor>=0&&stats.armor<=100){
          e.armor=stats.armor;
          if(!e.armor)this.battle.breakPlate(e);
        }
        e.pos.fromArray(pos);
        e.model.root.position.copy(e.pos);
      }
    }
    // Recover a wave saved after an unrelated enemy held the barrier shut.
    if (!ad.cleared && !this.enemies.some(e=>e.alive)) this.advanceDungeon();
    this.showBanner(ad.def.shortName+' · Зал '+(ad.roomIndex+1)+' · Продолжение');
  }

  exitDungeon(silent = false) {
    if (!this.activeDungeon) return;
    this.denseSys?.clearDungeonBoons();
    this.spells.clear();
    this.clearTelegraphs();
    this.selectedTarget = null;

    resetArena(this);
    // Remove dungeon enemies & geometry
    this.enemies.forEach((e) => this.scene.remove(e.model.root));
    this.scene.remove(this.activeDungeon.group);
    const dName = this.activeDungeon.def.name;
    const cleared=this.activeDungeon.cleared;
    const reveal=this.activeDungeon.cleared && this.activeDungeon.def.index===11 && !this.progress.hermitRevealSeen;
    this.activeDungeon = null;

    // Restore overworld enemies
    this.battle.reset();this.fields?.clear();
    this.enemies = this.overworldEnemies;
    this.overworldEnemies = [];
    this.enemies.forEach((e) => { if (e.alive) e.model.root.visible = true; });

    if (this.overworldReturnPos) {
      this.player.pos.copy(this.overworldReturnPos);
      this.hero.root.position.copy(this.player.pos);
    }
    this.scene.fog.density = 0.006;
    if (!silent) {
      const saved=this.saveGame();
      if(cleared && saved && !reveal)dungeonBreak();
      if (reveal) {
        this.progress.hermitRevealSeen=true;
        this.saveGame();
        this.storyCutscenes?.playHermitRevealCutscene();
      }
      sound.playHeal();
      this.showBanner(`✨ Вы вышли из подземелья «${dName}» в открытый мир!`);
    }
  }

  spawnDungeonEnemy(cfg, x, z) {
    const hpFactor=cfg.alreadyScaled?1:difficulty(this.activeDungeon.mode).enemyHp;
    const baseY = this.activeDungeon.baseY;
    const model = createEnemyModel(cfg.type, this.models, cfg.modelKey || cfg.type);
    if (cfg.scale && model.meshRoot) {
      model.meshRoot.scale.setScalar(cfg.scale);
      model.baseScale = cfg.scale;
    }
    model.root.position.set(x, baseY, z);
    this.scene.add(model.root);
    const enemy = {
      id: cfg.id || cfg.type,
      name: cfg.name,
      level: cfg.level || 3,
      maxHp: Math.round(cfg.hp * (cfg.alreadyScaled?1:2.55) * hpFactor),
      hp: Math.round(cfg.hp * (cfg.alreadyScaled?1:2.55) * hpFactor),
      damage: Math.round(cfg.damage * (cfg.alreadyScaled?1:1.32)),
      speed: cfg.speed || 4.6,
      aggroRange: 38,
      attackRange: cfg.isBoss ? 5.2 : cfg.isElite ? 3.2 : 2.6,
      attackCooldown: cfg.isBoss ? 1.55 : 1.45,
      xp: cfg.xp || 75,
      goldMin: cfg.goldMin || 25,
      goldMax: cfg.goldMax || 45,
      isBoss: !!cfg.isBoss,
      isElite: !!cfg.isElite,
      isDragon: !!cfg.isDragon,
      isDungeonEnemy: true, slot:this.activeDungeon.nextSlot++,
      dungeonRole: cfg.dungeonRole || 'mob',
      model,
      pos: new THREE.Vector3(x, baseY, z),
      home: new THREE.Vector3(x, baseY, z),
      alive: true,
      stunTimer: 0,
      attackTimer: 0.6 + Math.random() * 0.6,
      specialTimer: cfg.isBoss ? 3.5 : 99,
      casting: null,
      phase: 1,
      hitFlash: 0,
      respawnTimer: 99999
    };
    if (cfg.dungeonRole==='mob') assignRole(this.activeDungeon,enemy);
    this.registerEnemy(enemy,cfg.alreadyScaled);
    this.spawnBurst(enemy.pos.clone().add(new THREE.Vector3(0, 1.4, 0)), this.activeDungeon.def.theme.accent, 14);
    return enemy;
  }

  spawnDungeonRoomWave(roomIdx, waveIdx) {
    const ad = this.activeDungeon;
    if (!ad) return;
    ad.nextSlot = 0;
    ad.roomIndex = roomIdx;
    buildTrial(ad);
    ad.waveIndex = waveIdx;
    const d = ad.def;
    const room = ad.rooms[roomIdx];
    const lvl = d.recLevel;
    const mobHp = Math.round(95 + lvl * 28);
    const mobDmg = Math.round((12 + lvl * 2.2)*(d.index===1 ? .82 : 1));
    const eliteHp = Math.round(180 + lvl * 48);
    const eliteDmg = Math.round(17 + lvl * 2.8);

    const spawnPack = (count, spreadX, zOff, isElite = false) => {
      for (let i = 0; i < count; i++) {
        const a = (i / Math.max(1, count)) * Math.PI * 2;
        const ex = Math.cos(a) * spreadX;
        const ez = room.z + zOff + Math.sin(a) * 4.5;
        this.spawnDungeonEnemy({
          type: isElite ? d.eliteTemplate : d.mobTemplate,
          modelKey: isElite ? d.eliteTemplate : d.mobTemplate,
          name: isElite ? `Страж ${d.shortName}` : `Слуга ${d.shortName}`,
          level: lvl,
          hp: isElite ? eliteHp : mobHp,
          damage: isElite ? eliteDmg : mobDmg,
          speed: isElite ? 4.8 : 4.5,
          xp: isElite ? 95 + lvl * 12 : 55 + lvl * 8,
          isElite,
          dungeonRole: 'mob'
        }, ex, ez);
      }
    };

    const plan = encounter(ad);
    if(waveIdx===0&&roomIdx>0&&!ad.chosen.includes(roomIdx))this.denseSys?.offerDungeonBoon();
    const [regular,elite] = plan.waves[roomIdx][waveIdx];
    spawnPack(regular,7.5,-4);
    spawnPack(plan.kind==='eggs' && roomIdx===2 && waveIdx===1 ? 3-ad.puzzle.used.length : elite,4,-8,true);
    if (!['miniboss1','miniboss2','boss'].includes(room.type) || waveIdx>0) {
      this.showBanner(trialHint(ad));
    } else if (room.type==='miniboss1') {
      if (waveIdx === 0) {
        this.showBanner(d.miniBoss1.name);
        this.spawnDungeonEnemy({
          id: `${d.id}_mb1`,
          type: 'elite_knight',
          modelKey: d.miniBoss1.modelKey,
          name: d.miniBoss1.name,
          level: lvl + 1,
          hp: d.miniBoss1.hp,
          damage: d.miniBoss1.damage,
          scale: d.miniBoss1.scale,
          xp: 180 + lvl * 20,
          goldMin: 80,
          goldMax: 120,
          isElite: true,
          dungeonRole: 'miniboss1'
        }, 0, room.z - 6);
      }
    } else if (room.type==='miniboss2') {
      if (waveIdx === 0) {
        this.showBanner(d.miniBoss2.name);
        this.spawnDungeonEnemy({
          id: `${d.id}_mb2`,
          type: 'elite_knight',
          modelKey: d.miniBoss2.modelKey,
          name: d.miniBoss2.name,
          level: lvl + 2,
          hp: d.miniBoss2.hp,
          damage: d.miniBoss2.damage,
          scale: d.miniBoss2.scale,
          xp: 240 + lvl * 24,
          goldMin: 110,
          goldMax: 150,
          isElite: true,
          dungeonRole: 'miniboss2'
        }, 0, room.z - 6);
      }
    } else if (room.type==='boss') {
      sound.playBossRoar();
      this.shakeTimer = 0.65;
      this.showBanner(
        d.boss.isDragon
          ? `🐉 ФИНАЛЬНЫЙ БОСС: ${d.boss.name}! Приготовься к огненному дыханию!`
          : `☠️ ГЛАВНЫЙ БОСС ДАНЖА: ${d.boss.name}!`
      );
      // Part II absorbs Part I's fleeing soul & becomes significantly stronger!
      const isEmpoweredP2 = d.devilShardPart === 2 && (this.progress.devilPartsDefeated || 0) >= 1;
      const hunting=Number.isInteger(this.activeDungeon.hunt);
      const bossHp = isEmpoweredP2 ? Math.round(d.boss.hp * 1.25) : d.boss.hp;
      const bossDmg = isEmpoweredP2 ? Math.round(d.boss.damage * 1.22) : d.boss.damage;
      this.spawnDungeonEnemy({
        id: d.boss.id,
        type: d.boss.isDragon ? 'dragon_boss' : 'boss_serpent',
        modelKey: d.boss.modelKey,
        name: hunting?'✦ Охота · '+d.boss.name:isEmpoweredP2 ? `${d.boss.name} [УСИЛЕН ЧАСТЬЮ I]` : d.boss.name,
        level: lvl + 3,
        hp: hunting?Math.round(bossHp*1.2):bossHp,
        damage: bossDmg,
        speed: d.boss.speed,
        scale: d.boss.scale,
        xp: d.boss.xp,
        goldMin: d.boss.gold,
        goldMax: d.boss.gold + 80,
        isBoss: true,
        isDragon: d.boss.isDragon,
        dungeonRole: 'mainboss'
      }, 0, room.z - 8);
    }
  }

  onDungeonEnemyKilled(enemy) {
    const ad = this.activeDungeon;
    if (!ad) return;
    const d = ad.def;
    if (!this.progress.dungeonMinibosses) this.progress.dungeonMinibosses = [];
    if (!this.progress.clearedDungeons) this.progress.clearedDungeons = [];

    if (enemy.dungeonRole === 'miniboss1' || enemy.dungeonRole === 'miniboss2') {
      ad.checkpoint={room:ad.roomIndex};
      const mbKey = `${d.id}_${enemy.dungeonRole}`;
      if (!this.progress.dungeonMinibosses.includes(mbKey)) {
        this.progress.dungeonMinibosses.push(mbKey);
        const inherited=this.progress.inheritedPages?.includes(mbKey);
        if (!inherited) this.awardBiblePages(1, enemy.name);
        this.player.potions += 2;
        this.showBanner(`📜 ${enemy.name} повержен! ${inherited?'':'+1 лист Кодекса и '}+2 зелья!`);
      }
    }

    if (enemy.dungeonRole === 'mainboss') {
      resetArena(this);
      ad.cleared = true;
      trophy(this,ad);
      bossLoot(this,ad);
      awardMastery(this,ad);
      ad.exitPortalGroup.visible = true;
      this.clearTelegraphs();
      sound.playQuestComplete();
      if (!this.progress.clearedDungeons.includes(d.id)) {
        this.progress.clearedDungeons.push(d.id);
        (this.progress.splits??={})[d.id]={time:Math.round(ad.seconds),level:this.player.level};
        if(this.progress.letterRead&&[3,6,9][this.progress.letters?.length||0]===d.index)
          this.sagaSys?.setGuideTarget(tale(this).target);
        this.gems.bags++;
        const gained=this.gainXp(clearXp(d));
        this.spawnFloatingText(this.player.pos.clone().add(new THREE.Vector3(0,4,0)),
          'Первое прохождение · +'+gained+' опыта · +1 мешочек [I]','crit');
        this.player.shards = (this.player.shards || 0) + 2;
        if (d.id === 'dungeon_dragon_nest') {
          if (!this.progress.defeatedDragons) this.progress.defeatedDragons = [];
          if (!this.progress.defeatedDragons.includes('dragon_6_nest')) {
            this.progress.defeatedDragons.push('dragon_6_nest');
            this.addResource('dragon_heart', 1);
            this.addResource('dragon_scale', 2);
          }
        }
        if (d.boss.dropItem && !this.player.inventory.includes(d.boss.dropItem)) {
          this.player.inventory.push(d.boss.dropItem);
        }
        const pagesAward = this.progress.inheritedPages?.includes(d.id) ? 0 : Math.min(50-this.player.pagesCount,bossPages(d));
        this.awardBiblePages(pagesAward, d.boss.name);
        const dropMsg = d.boss.dropItem && ITEMS[d.boss.dropItem] ? ` · Добыча: «${ITEMS[d.boss.dropItem].name}»!` : '';
        if (d.isDevilDungeon) {
          const part = d.devilShardPart || 1;
          this.progress.devilPartsDefeated = Math.max(this.progress.devilPartsDefeated || 0, part);
          if (part === 1) {
            this.player.infusedArm = true;
            this.player.blockShield = 200;
            this.player.talentPoints = (this.player.talentPoints || 0) + 2;
            this.storyCutscenes?.playSoulTransferCutscene(this.player.pos);
            this.showBanner(`🌋🛡️ ЧАСТЬ I ПОВЕРЖЕНА! Её душа УЛЕТЕЛА КО ВТОРОЙ ЧАСТИ (Часть II стала СИЛЬНЕЕ!) · «Рука Стража Пепла» (200 Блока)!${dropMsg}`);
          } else if (part === 2) {
            this.player.infusedHeart = true;
            this.player.talentPoints = (this.player.talentPoints || 0) + 2;
            this.activateBurningStartTwist();
            this.showBanner('🌑❤️‍🔥 ЧАСТЬ II/III ПОВЕРЖЕНА! «СЕРДЦЕ ЗАТМЕНИЯ»! ТАЙНА РАСКРЫТА: 3-Я ЧАСТЬ И ОБЛОЖКА КОДЕКСА — У ОТШЕЛЬНИКА! ВЕРНИСЬ К ГОРЯЩЕЙ ИЗБЕ!');
          } else {
            this.progress.devilDefeated = true;
            this.player.hasBibleCover = true;
            this.player.talentPoints = (this.player.talentPoints || 0) + 4;
            if (this.burningStartGroup) this.burningStartGroup.visible=false;
            this.hermit.root.visible=true;
            this.showBanner('Обложка возвращена · все три части Морвэна повержены!');
            const ending=this.endgameSys.getUnlockedEnding().id;
            this.storyCutscenes?.playEndingCutscene(ending==='true_ending'?'true_bible':ending);
          }
        } else {
          this.showBanner(`🏆 ПОБЕДА В «${d.shortName}»! ${pagesAward ? '+'+pagesAward+' 📜 ' : ''}+2 💎${dropMsg}`);
        }
      } else {
        this.player.shards = (this.player.shards || 0) + 1;
        this.showBanner(`🏆 ${d.boss.name} вновь повержен! +1 Осколок Заточки 💎!`);
      }
      return;
    }
    this.advanceDungeon();
  }

  advanceDungeon() {
    const ad = this.activeDungeon;
    if (!ad || ad.cleared || this.enemies.some(e=>e.isDungeonEnemy && e.alive)) return;
    const plan = encounter(ad);
    if (plan.room===ad.roomIndex && !ad.puzzle.done) {
      if (plan.kind==='eggs' || ad.waveIndex+1===plan.waves[ad.roomIndex].length) return;
    }
    if (ad.waveIndex+1 < plan.waves[ad.roomIndex].length) {
      if (plan.kind!=='eggs' || ad.roomIndex!==2 || ad.puzzle.used.length<3)
        return this.spawnDungeonRoomWave(ad.roomIndex,ad.waveIndex+1);
    }

    // Open barrier to next chamber & spawn next room!
    const barrier = ad.barriers.find((b) => b.roomIndex === ad.roomIndex);
    if (barrier && !barrier.open) {
      barrier.open = true;
      barrier.mesh.visible = false;
      sound.playQuestComplete();
      this.showBanner(`🔓 Барьер снят! Проходите дальше в Зал ${ad.roomIndex + 2}/${ad.rooms.length}!`);
      if(!ad.feats.drank)ad.feats.clean++;
      ad.feats.drank=false;
      this.spawnDungeonRoomWave(ad.roomIndex + 1, 0);
      markRoom(this);
    }
  }

  gainXp(amount) {
    const stats = this.getHeroStats();
    const gained = Math.round(amount * (stats.xpGoldMult || 1));
    this.player.xp += gained;
    while (this.player.xp >= this.player.xpToNext) {
      this.player.xp -= this.player.xpToNext;
      const oldCapacity=capacity(this.player);
      this.player.level += 1;
      if(capacity(this.player)>oldCapacity)this.spawnFloatingText(this.player.pos.clone().add(new THREE.Vector3(0,3,0)),'Рюкзак · '+capacity(this.player)+' ячеек','crit');
      this.player.talentPoints = (this.player.talentPoints || 0) + 1;
      this.player.xpToNext = nextLevel(this.player.level);
      this.getHeroStats();
      this.player.hp = this.player.maxHp;
      sound.playQuestComplete();
      this.spawnBurst(this.player.pos.clone().add(new THREE.Vector3(0, 1.5, 0)), 0xffe484, 36);
      const unlocked = SKILLS.filter((s) => s.unlockLevel === this.player.level);
      if (unlocked.length > 0) this.showBanner(`✦ УРОВЕНЬ ${this.player.level}! +1 Очко Таланта [T] · ОТКРЫТО: ${unlocked.map((s) => `[${s.key}] ${s.name}`).join(', ')}!`);
      else if([8,16,24,32].includes(this.player.level))this.showBanner('Уровень '+this.player.level+' · выбери новый боевой приём [Ж]');
      else this.showBanner(`✦ НОВЫЙ УРОВЕНЬ ${this.player.level}! +1 Очко Таланта [T]!`);
    }
    return gained;
  }

  // ===== CRAFTING PROFESSION, CRAFTING LEVEL XP & COOKING FOOD BUFFS [P] =====
  addResource(resId, qty = 1) {
    if (!this.player.resources) this.player.resources = {};
    this.player.resources[resId] = (this.player.resources[resId] || 0) + qty;
  }

  hasResources(cost) {
    const bag = this.player.resources || {};
    return Object.entries(cost).every(([k, v]) => (bag[k] || 0) >= v);
  }

  spendResources(cost) {
    const bag = this.player.resources || {};
    Object.entries(cost).forEach(([k, v]) => { bag[k] = Math.max(0, (bag[k] || 0) - v); });
  }

  gainCraftingXp(xp) {
    if (xp >= 20) this.questChainSys?.recordEvent('crafts', 1);
    if(trial(this,null,'crafting',this.player.craftingLevel))return;
    this.player.craftingXp = (this.player.craftingXp || 0) + xp;
    while (this.player.craftingXp >= (this.player.craftingXpToNext || 60) && (this.player.craftingLevel || 1) < 20 && !trial(this,null,'crafting',this.player.craftingLevel)) {
      this.player.craftingXp -= this.player.craftingXpToNext;
      this.player.craftingLevel = (this.player.craftingLevel || 1) + 1;
      this.player.craftingXpToNext = Math.round(this.player.craftingXpToNext * 1.35);
      this.getHeroStats();
      sound.playQuestComplete();
      this.showBanner(`⚒️ СИЛА КРАФТА ПОВЫШЕНА ДО УР.${this.player.craftingLevel}! (+5% ко всем скрафченным вещам и еде!)`);
    }
  }

  toggleCraftModal(force) {
    const modal = document.getElementById('craft-modal');
    if (!modal) return;
    const open = typeof force === 'boolean' ? force : modal.classList.contains('hidden');
    if (open) {
      this.ui.inventoryModal.classList.add('hidden');
      this.ui.mapModal.classList.add('hidden');
      this.ui.shopModal.classList.add('hidden');
      document.getElementById('talent-modal')?.classList.add('hidden');
      document.getElementById('airship-modal')?.classList.add('hidden');
      document.getElementById('quest-log-modal')?.classList.add('hidden');
      this.renderCraftModal();
      modal.classList.remove('hidden');
      this.modalOpen = true;
    } else {
      modal.classList.add('hidden');
      this.modalOpen = false;
    }
  }

  renderCraftModal() {
    const lvl = this.player.craftingLevel || 1;
    const lbl = document.getElementById('craft-level-label');
    if (lbl) lbl.textContent = `Ур. ${lvl} (${this.player.craftingXp || 0}/${this.player.craftingXpToNext || 60} XP · +${(lvl - 1) * 5}% к статам)`;

    const resBar = document.getElementById('craft-resources-bar');
    if (resBar) {
      const bag = this.player.resources || {};
      resBar.innerHTML = Object.values(RESOURCES).map((r) => `<span>${r.icon} ${r.name}: <b style="color:#ffd740">${bag[r.id] || 0}</b></span>`).join(' · ');
    }

    const fmtCost = (cost) => Object.entries(cost).map(([k, v]) => `${RESOURCES[k]?.icon || ''}${v}`).join(' ');

    // 1. Craftable Equipment List
    const gearEl = document.getElementById('craft-gear-list');
    if (gearEl) {
      gearEl.innerHTML = '';
      GEAR_RECIPES.forEach((rec) => {
        const item = ITEMS[rec.itemId];
        if (!item) return;
        const owned = this.player.inventory.includes(rec.itemId);
        const dragonsSlain = (this.progress.defeatedDragons || []).length;
        const missingBase = rec.reqItem && !this.player.inventory.includes(rec.reqItem);
        const missingDragons = rec.reqAllEightDragons && dragonsSlain < 8;
        const locked = lvl < rec.reqLevel || missingBase || missingDragons;
        const canCraft = !locked && !owned && this.hasResources(rec.cost);
        const lockNote = missingDragons
          ? `🔒 Победи 8 Драконов (${dragonsSlain}/8)`
          : missingBase
            ? '🔒 Сначала выкуй Драконью Броню'
            : lvl < rec.reqLevel
              ? `🔒 Крафт Ур.${rec.reqLevel}`
              : '';
        const card = document.createElement('div');
        card.className = `item-card rarity-${item.rarity}`;
        card.style.cursor = canCraft ? 'pointer' : 'default';
        card.innerHTML = `<div class="item-icon">${item.icon}</div><div class="item-info"><div class="item-name">${item.name} ${lockNote}</div><div class="item-meta">${owned ? '<b style="color:#7cff9e">Уже создано!</b>' : `Ресурсы: <b>${fmtCost(rec.cost)}</b> · +${rec.xp} XP крафта`} · ${item.desc}</div></div>`;
        if (canCraft) {
          card.addEventListener('click', () => {
            this.spendResources(rec.cost);
            this.player.inventory.push(rec.itemId);
            this.equipItem(rec.itemId);
            this.gainCraftingXp(rec.xp);
            sound.playQuestComplete();
            this.showBanner(`⚒️ Выковано и надето: «${item.name}»!`);
            this.saveGame();
            this.renderCraftModal();
          });
        }
        gearEl.appendChild(card);
      });
    }

    // 2. Cooking & Eating Food List
    const foodEl = document.getElementById('craft-food-list');
    if (foodEl) {
      foodEl.innerHTML = '';
      FOOD_RECIPES.forEach((f) => {
        const count = (this.player.foodBag && this.player.foodBag[f.id]) || 0;
        const locked = lvl < f.reqLevel;
        const canCook = !locked && this.hasResources(f.cost);
        const card = document.createElement('div');
        card.className = `item-card ${count > 0 ? 'rarity-epic' : 'rarity-rare'}`;
        card.innerHTML = `
          <div class="item-icon">${f.icon}</div>
          <div class="item-info">
            <div class="item-name">${f.name} ${locked ? `🔒 Ур.${f.reqLevel}` : `(В сумке: ${count})`}</div>
            <div class="item-meta">Готовка: <b>${fmtCost(f.cost)}</b> · ${f.desc}</div>
            <div style="display:flex;gap:8px;margin-top:6px">
              <button class="fantasy-btn small-btn btn-cook" ${canCook ? '' : 'disabled'}>🔥 Приготовить</button>
              ${count > 0 ? '<button class="fantasy-btn small-btn primary btn-eat">🍽️ Съесть</button>' : ''}
            </div>
          </div>
        `;
        card.querySelector('.btn-cook')?.addEventListener('click', (e) => {
          e.stopPropagation();
          if (!this.hasResources(f.cost) || lvl < f.reqLevel) return;
          this.spendResources(f.cost);
          if (f.isHealPotionCraft) {
            this.player.potions += 2;
            this.gainCraftingXp(f.xp);
            sound.playHeal();
            this.showBanner('🧪 Скрафчено +2 Большие Хилки [F]!');
          } else if (f.isManaPotionCraft) {
            this.player.manaPotions = (this.player.manaPotions || 0) + 2;
            this.gainCraftingXp(f.xp);
            sound.playHeal();
            this.showBanner('💧 Скрафчено +2 Эликсира Маны [B]!');
          } else {
            if (!this.player.foodBag) this.player.foodBag = {};
            this.player.foodBag[f.id] = (this.player.foodBag[f.id] || 0) + 1;
            this.gainCraftingXp(f.xp);
            sound.playHeal();
            this.showBanner(`${f.icon} Приготовлено: «${f.name}» (+${f.xp} XP крафта)!`);
          }
          this.saveGame();
          this.renderCraftModal();
        });
        card.querySelector('.btn-eat')?.addEventListener('click', (e) => {
          e.stopPropagation();
          this.eatFood(f.id);
          this.renderCraftModal();
        });
        foodEl.appendChild(card);
      });
    }
  }

  eatFood(foodId) {
    const f = FOOD_RECIPES.find((x) => x.id === foodId);
    if (!f || !this.player.foodBag || (this.player.foodBag[foodId] || 0) <= 0) return;
    this.player.foodBag[foodId] -= 1;
    if (f.isAntiBurnPotion) {
      this.player.antiBurnTimer = f.duration;
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + f.heal);
      sound.playHeal();
      this.spawnBurst(this.player.pos.clone().add(new THREE.Vector3(0, 1.5, 0)), 0x7ce8ff, 28);
      this.showBanner('🧊 Выпито Зелье Против Горения! Полная защита от жара Разлома (-10 HP/с) на 3 минуты!');
      this.saveGame();
      return;
    }
    const stats = this.getHeroStats();
    const healAmt = Math.round(f.heal * (stats.healMult || 1));
    this.player.hp = Math.min(this.player.maxHp, this.player.hp + healAmt);
    this.player.activeFoodBuff = {
      id: f.id,
      name: f.name,
      icon: f.icon,
      remaining: f.duration,
      buff: f.buff
    };
    this.getHeroStats();
    sound.playHeal();
    this.spawnBurst(this.player.pos.clone().add(new THREE.Vector3(0, 1.5, 0)), 0x66ffbb, 24);
    this.showBanner(`${f.icon} Съедено «${f.name}»! Бафф активен ${Math.round(f.duration / 60)} мин!`);
    this.saveGame();
  }

  eatQuickFood() {
    const bag = this.player.foodBag || {};
    const avail = [...FOOD_RECIPES].reverse().find((f) => (bag[f.id] || 0) > 0);
    if (!avail) return this.showBanner('🍲 В сумке нет еды! Приготовь блюдо в окне Крафта [P]!');
    this.eatFood(avail.id);
  }

  useManaPotion() {
    if (!this.started || this.player.dead) return;
    if ((this.player.manaPotions || 0) <= 0) {
      return this.showBanner('💧 Нет Зелий Маны! Скрафти Эликсир Маны в окне Крафта [P]!');
    }
    const restored=Math.min(100,(this.player.maxMana||100)-this.player.mana);
    if (restored<=0) return this.showBanner('Мана полная');
    this.player.manaPotions -= 1;
    this.player.mana = Math.min(this.player.maxMana || 100, (this.player.mana || 0) + 100);
    this.questChainSys?.recordEvent('potionsUsed', 1);
    sound.playPotionDrink();
    this.spawnBurst(this.player.pos.clone().add(new THREE.Vector3(0, 1.5, 0)), 0x56dcff, 22);
    this.spawnFloatingText(this.player.pos.clone().add(new THREE.Vector3(0, 2.2, 0)),  '+'+Math.ceil(restored)+' 💧 Маны', 'heal');
    this.saveGame();
  }

  getAntiBurnCount() {
    const ab = FOOD_RECIPES.find((r) => r.isAntiBurnPotion);
    return ab && this.player.foodBag ? (this.player.foodBag[ab.id] || 0) : 0;
  }

  useAntiBurnPotion() {
    if (!this.started || this.player.dead) return;
    const ab = FOOD_RECIPES.find((r) => r.isAntiBurnPotion);
    if (!ab || this.getAntiBurnCount() <= 0) {
      return this.showBanner('🧊 Нет Зелий Против Горения! Скрафти в окне Крафта [P] (или собери Ледяные Кристаллы)!');
    }
    this.eatFood(ab.id);
    this.questChainSys?.recordEvent('potionsUsed', 1);
    this.questChainSys?.recordEvent('antiBurnUsed', 1);
    sound.playPotionDrink();
  }

  // ===== FACTION AUTHORITY (REPUTATION) & RANGED MASTERY XP =====
  awardReputation(factionId, amount) {
    if (!this.player.reputation) this.player.reputation = { rus: 0, ice: 0, gold: 0, pirates: 0 };
    const prev = this.player.reputation[factionId] || 0;
    const next = Math.min(100, prev + amount);
    this.player.reputation[factionId] = next;
    this.getHeroStats();
    const f = FACTIONS[factionId];
    if (prev < 100 && next >= 100 && factionId === 'god') {
      this.progress.godGiftWings = true;
      this.showBanner('🪽✨ ДАР ХРАНИТЕЛЯ ПОЛУЧЕН: КРЫЛЬЯ ПЕРВОГО ПИСЦА! Нажми [Space×2] или кнопку «Взлёт», чтобы свободно парить над миром!');
    } else if (prev < 100 && next >= 100 && f) {
      this.showBanner(`🏆 МАКС. АВТОРИТЕТ «${f.name}»! ОТКРЫТ ДАР: ${f.giftName} (${f.giftDesc})`);
    }
  }

  gainRangedXp(xp) {
    if(trial(this,null,'ranged',this.player.rangedLevel))return;
    this.player.rangedXp = (this.player.rangedXp || 0) + xp;
    while (this.player.rangedXp >= (this.player.rangedXpToNext || 60) && (this.player.rangedLevel || 1) < 20) {
      this.player.rangedXp -= this.player.rangedXpToNext;
      this.player.rangedLevel = (this.player.rangedLevel || 1) + 1;
      this.player.rangedXpToNext = Math.round(this.player.rangedXpToNext * 1.35);
      const perk = RANGED_PERKS.find((p) => p.level === this.player.rangedLevel);
      sound.playQuestComplete();
      this.showBanner(
        perk
          ? `🏹 МАСТЕРСТВО ДАЛЬНЕГО БОЯ УР.${this.player.rangedLevel}! ПЕРК: ${perk.name} (${perk.desc})`
          : `🏹 Мастерство Дальнего Боя повышено до Ур.${this.player.rangedLevel}! (+8% урона дальних атак)`
      );
    }
  }

  useRangedAttack() {
    if (this.keys.guard) return;
    if (!this.started || this.modalOpen || this.player.dead || this.airshipFlight ||
        this.shipCutscene?.active || this.player.dashTimer > 0) return;
    if ((this.player.rangedCooldown || 0) > 0) return;

    if (!this.selectedTarget?.alive || this.selectedTarget.untouchable) this.cycleTarget();
    const target = this.selectedTarget;
    if (!target || !target.alive) return this.showBanner('🏹 Нет цели для выстрела! Нажмите Tab.');

    const stats = this.getHeroStats();
    const rLvl = this.player.rangedLevel || 1;
    const maxRange = this.shotRange(target);
    if (this.player.pos.distanceTo(target.pos) > maxRange) {
      return this.showBanner(`🏹 Цель слишком далеко (макс. ${maxRange}м)!`);
    }
    const rangedMana = shotMana(this.player);
    if ((this.player.mana || 0) < rangedMana) {
      return this.showBanner(`💧 Недостаточно Маны (${Math.floor(this.player.mana)}/${rangedMana}) для выстрела [X]! Выпей Эликсир Маны [B]!`);
    }
    this.player.mana = Math.max(0, this.player.mana - rangedMana);

    this.autoRun = false;
    if (this.player.mounted) this.toggleMount(false);
    this.player.rangedCooldown = Math.max(0.45, 0.78 * (1 - (stats.cdr || 0)));
    this.player.rangedShotCount = (this.player.rangedShotCount || 0) + 1;
    this.player.yaw = Math.atan2(target.pos.x - this.player.pos.x, target.pos.z - this.player.pos.z);
    this.player.attackAnimTimer = 0.42;
    this.hero.playAnim('Spellcast_Shoot', 0.08, true);

    const baseDmg = 20 + rLvl * 4 + stats.bonusDamage;
    const rangedBonus = (1 + (rLvl >= 2 ? 0.15 : 0))*(sworn(this,'pirates')?1.2:1);
    const critChance = stats.crit + (rLvl >= 4 ? 0.20 : 0);
    const isCrit = this.battle.critUntil>this.elapsed||Math.random() < critChance;
    this.battle.critUntil=0;
    const dmg = Math.round(baseDmg * rangedBonus * stats.damageMult * (isCrit ? 1.65 : 1.0));
    const isStormShot = rLvl >= 10 && this.player.rangedShotCount % 3 === 0;

    sound.playNoise(0.11, 0.07, 2400);
    const color = isStormShot ? 0xffe466 : 0x7ce8ff;
    const fireBolt = (delay, scaleDmg) => {
      this.spells.launch(this.hero.handGlow, target, 'arrow', color, point => {
        if (!target.alive) return;
        this.spawnBurst(point, color, isStormShot ? 24 : 10);
        sound.playNoise(0.08, 0.09, 900);
        const dealt = this.damageEnemy(target, Math.round(dmg * scaleDmg), isCrit, isCrit ? 'crit' : 'normal');
        if(dealt>0){this.gainRangedXp(14);guildEvent(this,'pirates')}
        if (stats.lifesteal > 0 && dealt > 0) {
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + Math.max(1, Math.round(dealt * stats.lifesteal)));
        }
        if (isStormShot) {
          this.spawnShockwave(target.pos, 5.2, 0xffe466);
          this.enemies.forEach((e) => {
            if (e !== target && e.alive && e.pos.distanceTo(target.pos) <= 5.2) {
              this.damageEnemy(e, Math.round(dmg * 0.65), true, 'crit');
              if (!e.isBoss) e.stunTimer = Math.max(e.stunTimer, 1.2);
            }
          });
        }
      }, delay);
    };
    fireBolt(0, 1);
    if (stats.doubleShot) fireBolt(0.12, 0.72);
  }

  // ===== MOUNT [G] (SPECTRAL STEED +80% SPEED!) =====
  toggleRun() {
    if (this.airshipFlight || this.modalOpen || this.player.dead) return;
    if (this.activeDungeon) return this.showBanner('Автобег доступен в открытом мире');
    this.lockOn = false;
    this.autoRun = !this.autoRun;
    this.blockedTime = 0;
  }

  faceWaypoint() {
    if (this.airshipFlight || this.modalOpen || this.player.dead || !this.routeTarget || this.activeDungeon) return;
    this.lockOn = false;
    const dx = this.routeTarget.x - this.player.pos.x;
    const dz = this.routeTarget.z - this.player.pos.z;
    // Rotate along the shortest arc even after several complete camera turns.
    const delta = Math.atan2(-dx, -dz) - this.camYaw;
    this.targetCamYaw = this.camYaw + Math.atan2(Math.sin(delta), Math.cos(delta));
  }

  // Aion-style Clickable Quest Link: points camera, lights up a 3D beacon beam at target, & starts auto-run!
  followQuestLink() {
    if (this.airshipFlight || this.modalOpen || this.player.dead) return;
    if (this.activeDungeon) {
      this.showBanner('📍 Внутри подземелья двигайтесь вперёд к боссу зала!');
      return;
    }
    if (!this.routeTarget) {
      this.showBanner('📍 Текущая цель уже рядом с вами.');
      return;
    }
    const tx = this.routeTarget.x;
    const tz = this.routeTarget.z;
    const dist = Math.hypot(tx - this.player.pos.x, tz - this.player.pos.z);

    // Spawn or move glowing Aion-style 3D quest link beacon beam at destination
    if (!this.questLinkBeacon) {
      const grp = new THREE.Group();
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.75, 42, 12, 1, true),
        new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false })
      );
      beam.position.y = 21;
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.9, 0.14, 8, 28),
        new THREE.MeshBasicMaterial({ color: 0xffd740, transparent: true, opacity: 0.9 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.4;
      grp.add(beam, ring);
      this.scene.add(grp);
      this.questLinkBeacon = { group: grp, beam, ring, timer: 0 };
    }
    const ty = this.getGroundY(tx, tz);
    this.questLinkBeacon.group.position.set(tx, ty, tz);
    this.questLinkBeacon.group.visible = true;
    this.questLinkBeacon.timer = 18.0;

    this.faceWaypoint();
    if (dist > 4.5) {
      this.autoRun = true;
      this.blockedTime = 0;
      const btn = document.getElementById('quest-link-btn');
      if (btn) btn.classList.add('active-link');
      const objLabel = document.getElementById('story-step-obj')?.textContent || 'цели квеста';
      this.showBanner(`📍 [Линка квеста] Бежим к цели (${Math.round(dist)} м): ${objLabel}`);
    } else {
      this.autoRun = false;
      this.showBanner('📍 Вы уже у цели квеста — нажмите [E]!');
    }
  }

  toggleMount(force) {
    if (this.airshipFlight && force !== false) return;
    if (this.activeDungeon && force !== false) {
      return this.showBanner('🐎 Внутри подземелий нельзя призывать скакуна!');
    }
    const next = typeof force === 'boolean' ? force : !this.player.mounted;
    this.player.mounted = next;
    if (this.mount) this.mount.root.visible = next;
    if (this.hero.meshRoot) this.hero.meshRoot.position.y = next ? 1.25 : 0;
    if (next) {
      sound.playArchangelWing();
      this.spawnBurst(this.player.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), 0x7ce8ff, 22);
      this.showBanner('🐎 Призрачный Скакун призван (+80% к скорости бега)!');
    } else if (force === undefined) {
      this.showBanner('🐎 Вы спешились.');
    }
  }

  // ===== QUEST LOG MODAL [J] =====
  toggleQuestLog(force) {
    const modal = document.getElementById('quest-log-modal');
    if (!modal) return;
    const open = typeof force === 'boolean' ? force : modal.classList.contains('hidden');
    if (open) {
      this.ui.inventoryModal.classList.add('hidden');
      this.ui.mapModal.classList.add('hidden');
      this.ui.shopModal.classList.add('hidden');
      document.getElementById('talent-modal')?.classList.add('hidden');
      document.getElementById('airship-modal')?.classList.add('hidden');
      this.renderQuestLog();
      modal.classList.remove('hidden');
      this.modalOpen = true;
    } else {
      modal.classList.add('hidden');
      this.modalOpen = false;
    }
  }

  toggleSettingsModal(force) {
    const modal = document.getElementById('settings-modal');
    if (!modal) return;
    const open = typeof force === 'boolean' ? force : modal.classList.contains('hidden');
    if (open) {
      this.ui.inventoryModal.classList.add('hidden');
      this.ui.mapModal.classList.add('hidden');
      this.ui.shopModal.classList.add('hidden');
      document.getElementById('talent-modal')?.classList.add('hidden');
      document.getElementById('airship-modal')?.classList.add('hidden');
      document.getElementById('quest-log-modal')?.classList.add('hidden');
      document.getElementById('craft-modal')?.classList.add('hidden');
      this.settingsSys.renderModal();
      modal.classList.remove('hidden');
      this.modalOpen = true;
    } else {
      modal.classList.add('hidden');
      this.modalOpen = false;
    }
  }

  renderQuestLog() {
    this.journalSys?.render();
  }

  // ===== TALENT TREE MODAL [T] =====
  toggleTalents(force) {
    const modal = document.getElementById('talent-modal');
    if (!modal) return;
    const open = typeof force === 'boolean' ? force : modal.classList.contains('hidden');
    if (open) {
      this.ui.inventoryModal.classList.add('hidden');
      this.ui.mapModal.classList.add('hidden');
      this.ui.shopModal.classList.add('hidden');
      document.getElementById('airship-modal')?.classList.add('hidden');
      this.renderTalentTree();
      modal.classList.remove('hidden');
      this.modalOpen = true;
    } else {
      modal.classList.add('hidden');
      this.modalOpen = false;
    }
  }

  renderTalentTree() {
    const ptsEl = document.getElementById('talent-points-count');
    const grid = document.getElementById('talent-grid');
    if (!grid) return;
    if (ptsEl) ptsEl.textContent = String(this.player.talentPoints || 0);
    grid.innerHTML = '';

    const branches = ['Свет Первого Писца', 'Пламя Пепла', 'Воля Странника'];
    branches.forEach((bName) => {
      const col = document.createElement('div');
      col.style.cssText = 'background:rgba(18,16,28,0.72);border:1px solid rgba(255,215,120,0.22);border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:8px';
      const title = document.createElement('div');
      title.className = 'section-label';
      title.textContent = bName;
      col.appendChild(title);

      TALENT_TREE.filter((t) => t.branch === bName).forEach((tal) => {
        const rank = (this.player.talents && this.player.talents[tal.id]) || 0;
        const canBuy = (this.player.talentPoints || 0) > 0 && rank < tal.maxRank;
        const card = document.createElement('div');
        card.className = `item-card ${rank >= tal.maxRank ? 'rarity-legendary' : rank > 0 ? 'rarity-rare' : ''}`;
        card.style.cursor = canBuy ? 'pointer' : 'default';
        card.innerHTML = `
          <div class="item-icon">${tal.icon}</div>
          <div class="item-info">
            <div class="item-name">${tal.name} <span style="color:#ffd740">(${rank}/${tal.maxRank})</span></div>
            <div class="item-meta">${tal.desc}</div>
          </div>
        `;
        if (canBuy) {
          card.addEventListener('click', () => {
            if ((this.player.talentPoints || 0) <= 0) return;
            this.player.talentPoints -= 1;
            this.player.talents[tal.id] = rank + 1;
            this.getHeroStats();
            sound.playQuestComplete();
            this.saveGame();
            this.renderTalentTree();
          });
        }
        col.appendChild(card);
      });
      grid.appendChild(col);
    });
  }

  // ===== AIRSHIP TRAVEL MODAL & LIVE 3D FLIGHT OVER THE OCEAN =====
  openAirshipModal(fromContinentId) {
    const modal = document.getElementById('airship-modal');
    const list = document.getElementById('airship-routes');
    if (!modal || !list) return;
    list.innerHTML = '';

    Object.values(CONTINENTS).forEach((c) => {
      if (c.id === fromContinentId) return;
      const reason = restriction(c.id,this.progress);
      const locked = !!reason;
      const div = document.createElement('div');
      div.className = `item-card ${c.isSky ? 'rarity-legendary' : c.id === 'devil' ? 'rarity-epic' : 'rarity-rare'}`;
      const lockText = locked ? '🔒 '+reason : c.desc;
      div.innerHTML = `
        <div class="item-icon">${c.isSky ? '☁️' : c.id === 'devil' ? '🌋' : c.id === 'ice' ? '❄️' : c.id === 'gold' ? '☀️' : '⛵'}</div>
        <div class="item-info">
          <div class="item-name">${c.name}${locked ? ' 🔒' : ''}</div>
          <div class="item-meta">${lockText}</div>
        </div>
      `;
      div.addEventListener('click', () => {
        if (locked) {
          this.showBanner(lockText);
          return;
        }
        modal.classList.add('hidden');
        this.modalOpen = false;
        this.startAirshipFlight(c.id);
      });
      list.appendChild(div);
    });

    modal.classList.remove('hidden');
    this.modalOpen = true;
  }

  startAirshipFlight(targetContinentId) {
    const reason = restriction(targetContinentId,this.progress);
    if (reason) return this.showBanner(reason);
    if (this.activeDungeon || this.airshipFlight) return;
    this.saveGame();
    this.autoRun = false;
    if (this.player.mounted) this.toggleMount(false);
    const dest = CONTINENTS[targetContinentId];
    if (!dest) return;
    const startPos = this.player.pos.clone();
    const endY = dest.isSky ? dest.baseY + 0.5 : getTerrainHeight(dest.dock.x, dest.dock.z) + 0.5;
    const endPos = new THREE.Vector3(dest.dock.x, endY, dest.dock.z + 5);
    this.spells.clear();
    this.clearTelegraphs();
    this.world.flyingAirship.group.visible = true;
    this.airshipFlight = {
      start: startPos,
      end: endPos,
      elapsed: 0,
      duration: 4.5,
      destName: dest.name,
      peakY: Math.max(startPos.y, endPos.y) + 42
    };
    sound.playQuestComplete();
    this.showBanner(`🎈 Полёт на Дирижабле → ${dest.name}!`);
  }

  // ===== DEVIL'S GATE: 3 HARD MORAL TRIALS =====
  openDevilTrial(stepIdx) {
    const trial = DEVIL_TRIALS[stepIdx];
    if (!trial) return;
    this.modalOpen = true;
    this.ui.dialogueAvatar.textContent = trial.avatar;
    this.ui.dialogueSpeaker.textContent = trial.speaker;
    this.ui.dialogueRole.textContent = trial.title;
    this.ui.dialogueText.textContent = trial.text;
    this.ui.dialogueChoices.innerHTML = '';

    trial.choices.forEach((ch) => {
      const btn = document.createElement('button');
      btn.className = 'fantasy-btn primary';
      btn.textContent = ch.label;
      btn.addEventListener('click', () => {
        const tb = this.player.trialBuffs;
        if (ch.effect === 'blood_pact') { tb.damage += 35; tb.hpPenaltyPct += 0.15; }
        else if (ch.effect === 'gold_tithe') { this.player.gold = Math.floor(this.player.gold / 2); this.player.potions = Math.max(0, this.player.potions - 2); tb.defense += 0.12; }
        else if (ch.effect === 'confess_pride') { tb.crit += 0.15; this.player.talentPoints += 1; }
        else if (ch.effect === 'confess_mercy') { tb.maxHp += 120; this.player.talentPoints += 1; }
        else if (ch.effect === 'oath_wrath') { tb.bossDamageMult += 0.25; }
        else if (ch.effect === 'oath_redemption') { tb.lifesteal += 0.15; tb.defense += 0.15; }

        this.progress.devilTrialsDone = stepIdx + 1;
        this.getHeroStats();
        sound.playBossRoar();
        this.saveGame();
        this.ui.dialogueModal.classList.add('hidden');
        this.modalOpen = false;
        this.showBanner(`⚖️ Выбор принят: ${ch.summary}`);
        if (this.progress.devilTrialsDone < DEVIL_TRIALS.length) {
          setTimeout(() => this.openDevilTrial(this.progress.devilTrialsDone), 600);
        } else {
          this.showBanner('🌋 Все 3 печати сломаны! Входи в Данж X · Чертоги Морвэна!');
        }
      });
      this.ui.dialogueChoices.appendChild(btn);
    });
    this.ui.dialogueModal.classList.remove('hidden');
  }

  // ===== FLOATING SKY ISLANDS: 5 GOD QUESTS -> SOUL RESTORED! =====
  interactGodThrone() {
    if (restriction('sky',this.progress)) return;
    if (this.progress.soulRestored) return this.showBanner('Крылья получены · путь на Остров Морвэна открыт');
    if (this.progress.skyQuestStep === 4 && this.enemies.some(e=>e.id==='sky_echo_boss' && e.alive)) return this.showBanner('Страж ждёт у Престола');
    const step = this.progress.skyQuestStep || 0;
    this.modalOpen = true;
    this.ui.dialogueAvatar.textContent = '🕊️';
    this.ui.dialogueSpeaker.textContent = 'Глас Хранителя';
    this.ui.dialogueRole.textContent = 'Престол Небесных Островов';
    this.ui.dialogueChoices.innerHTML = '';

    const q = SKY_GOD_QUESTS[Math.min(step, SKY_GOD_QUESTS.length - 1)];
    if (step === 0) {
      this.ui.dialogueText.textContent =
        'Ты построил Фрегат и поднялся выше облаков, потомок Первого Писца. Но чтобы я соединил твою расколотую душу, ты должен пройти 5 Небесных Испытаний здесь, на парящих островах.\n\n' +
        `Первое испытание: ${q.desc}`;
      const b = document.createElement('button');
      b.className = 'fantasy-btn primary';
      b.textContent = '✨ Принять Испытания Хранителя!';
      b.onclick = () => {
        this.progress.skyQuestStep = 1;
        this.ui.dialogueModal.classList.add('hidden');
        this.modalOpen = false;
        this.showBanner(`🕊️ Небесный Квест 1/5: ${SKY_GOD_QUESTS[0].desc}`);
        this.saveGame();
      };
      this.ui.dialogueChoices.appendChild(b);
    } else if (step === 4 && !this.progress.skyEchoKilled) {
      this.ui.dialogueText.textContent =
        'Три небесных маяка зажжены! Осталось предпоследнее испытание: срази Эхо собственной проклятой тени, которое я призываю прямо сейчас!';
      const b = document.createElement('button');
      b.className = 'fantasy-btn primary';
      b.textContent = '⚔️ Призвать Стража Небесного Суда!';
      b.onclick = () => {
        this.ui.dialogueModal.classList.add('hidden');
        this.modalOpen = false;
        const skyY = CONTINENTS.sky.baseY;
        const model = createEnemyModel('boss_serpent', this.models, 'boss_serpent');
        model.root.position.set(0, skyY, 745);
        this.scene.add(model.root);
        this.registerEnemy({
          id: 'sky_echo_boss',
          name: 'Страж Небесного Суда (Твоя Тень)',
          level: 32,
          maxHp: 4200,
          hp: 4200,
          damage: 85,
          speed: 5.0,
          aggroRange: 35,
          attackRange: 4.5,
          attackCooldown: 1.5,
          xp: 1200,
          goldMin: 500,
          goldMax: 700,
          isBoss: true,
          isSkyEcho: true,
          model,
          pos: new THREE.Vector3(0, skyY, 745),
          home: new THREE.Vector3(0, skyY, 745),
          alive: true,
          stunTimer: 0,
          attackTimer: 1.0,
          specialTimer: 3.5,
          casting: null,
          phase: 1,
          hitFlash: 0,
          respawnTimer: 99999
        });
        sound.playBossRoar();
        this.showBanner('⚔️ Страж Небесного Суда явился перед Престолом!');
      };
      this.ui.dialogueChoices.appendChild(b);
    } else if (step >= 5 || (step === 4 && this.progress.skyEchoKilled)) {
      this.ui.dialogueText.textContent =
        'Ты выдержал все испытания — от Избы Отшельника до Небесных Островов. Проклятие обгоревшей руки снято, а две половины твоей души навеки едины!\n\n' +
        'Отныне ты — Вознесённый Хранитель Старинной Руси!';
      const b = document.createElement('button');
      b.className = 'fantasy-btn primary';
      b.textContent = '🕊️ Принять крылья и открыть Остров Морвэна (+3 таланта)';
      b.onclick = () => {
        this.progress.soulRestored = true;
        this.progress.skyQuestStep = 5;
        this.awardReputation('god', 100);
        this.player.talentPoints += 3;
        this.gainXp(1500);
        this.hero.auraRing.material.color.setHex(0xfff4ad);
        this.hero.auraRing.material.opacity = 0.9;
        this.ui.dialogueModal.classList.add('hidden');
        this.modalOpen = false;
        sound.playQuestComplete();
        this.spawnBurst(this.player.pos.clone().add(new THREE.Vector3(0, 2, 0)), 0xfff4ad, 75);
        this.showBanner('🕊️✨ 100% УВАЖЕНИЯ ХРАНИТЕЛЯ ПОЛУЧЕНО! ПОКРОВИТЕЛЬСТВО ХРАНИТЕЛЯ АКТИВНО · ПУТЬ В РАЗЛОМ К МОРВЭНУ ОТКРЫТ!');
        this.saveGame();
      };
      this.ui.dialogueChoices.appendChild(b);
    } else {
      const curQ = SKY_GOD_QUESTS[step - 1];
      this.ui.dialogueText.textContent = `Текущее Небесное Испытание (${step}/5): ${curQ.title}\n\n${curQ.desc}`;
      const b = document.createElement('button');
      b.className = 'fantasy-btn';
      b.textContent = 'Продолжить испытание';
      b.onclick = () => { this.ui.dialogueModal.classList.add('hidden'); this.modalOpen = false; };
      this.ui.dialogueChoices.appendChild(b);
    }
    this.ui.dialogueModal.classList.remove('hidden');
  }

  interactSkyAltar(altar) {
    if (this.progress.skyQuestStep===0) return this.showBanner('Сначала поговорите у Престола Хранителя!');
    if (!altar.completed && (this.progress.skyQuestStep !== altar.index || this.progress.altars.length!==altar.index-1))
      return this.showBanner('Сначала · '+SKY_GOD_QUESTS[this.progress.altars.length].title);
    if (altar.completed) {
      this.showBanner('✨ Этот Небесный Маяк уже зажжён!');
      return;
    }
    altar.completed = true;
    altar.orb.material.color.setHex(0xffe875);
    altar.aLight.color.setHex(0xffe875);
    this.progress.altars.push(altar.index);
    this.progress.skyQuestStep = this.progress.altars.length + 1;
    this.awardReputation('god', 25);
    if (!(altar.index <= this.progress.legacyAltars)) {
      this.player.talentPoints += altar.rewardTalent;
      this.gainXp(altar.rewardXp);
    }
    sound.playQuestComplete();
    this.spawnBurst(altar.pos.clone().add(new THREE.Vector3(0, 2.5, 0)), 0xffe875, 45);
    this.showBanner(altar.title+' · Зажжено '+this.progress.altars.length+'/3');
    if ((this.world.skyAltars || []).every((a) => a.completed)) {
      this.progress.skyQuestStep = 4;
      this.showBanner('🕊️ Все 3 Небесных Маяка зажжены! Вернись к Престолу Хранителя для 4-го испытания!');
    }
    this.saveGame();
  }

  spawnLightningBolt(fromPos, toPos, colorHex) {
    lightning(this.battle.art,fromPos,toPos,colorHex);
  }

  spawnSkyPillar(pos, colorHex) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, 16, 16, 1, true), new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
    mesh.position.set(pos.x, pos.y + 8, pos.z);
    this.scene.add(mesh);
    this.vfxList.push({ mesh, life: 0.55, maxLife: 0.55, type: 'pillar' });
  }

  spawnTelegraph(x, z, radius, duration, damage, label, owner = null) {
    const y = this.getGroundY(x, z) + 0.14;
    const outer = new THREE.Mesh(new THREE.RingGeometry(radius - 0.28, radius, 36), new THREE.MeshBasicMaterial({ color: 0xff2e1f, side: THREE.DoubleSide, transparent: true, opacity: 0.95 }));
    outer.rotation.x = -Math.PI / 2; outer.position.set(x, y, z);
    const inner = new THREE.Mesh(new THREE.CircleGeometry(radius, 36), new THREE.MeshBasicMaterial({ color: 0xff451a, side: THREE.DoubleSide, transparent: true, opacity: 0.32 }));
    inner.rotation.x = -Math.PI / 2; inner.position.set(x, y - 0.02, z); inner.scale.setScalar(0.05);
    this.scene.add(outer, inner);
    this.telegraphs.push({ owner, x, z, radius, duration, elapsed: 0, damage, label, outer, inner });
  }

  removeEffect(mesh) {
    this.scene.remove(mesh);
    mesh.geometry.dispose();
    mesh.material.dispose();
  }

  removeWarning(t) {
    this.removeEffect(t.outer);
    this.removeEffect(t.inner);
  }

  clearTelegraphs() {
    this.telegraphs.forEach(t => this.removeWarning(t));
    this.telegraphs = [];
  }

  spawnBurst(pos, colorHex, count = 16) {
    const geo = new THREE.SphereGeometry(0.11, 6, 6);
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    const batch = { remaining: count };
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat); m.position.copy(pos);
      this.scene.add(m);
      this.vfxList.push({ batch, mesh: m, vel: new THREE.Vector3((Math.random() - 0.5) * 8.5, 2.2 + Math.random() * 6, (Math.random() - 0.5) * 8.5), life: 0.45 + Math.random() * 0.35, maxLife: 0.8, type: 'particle' });
    }
  }

  spawnShockwave(pos, radius, colorHex) {
    const mesh = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.85, 32), new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide, transparent: true, opacity: 0.95 }));
    mesh.rotation.x = -Math.PI / 2; mesh.position.set(pos.x, pos.y + 0.25, pos.z);
    this.scene.add(mesh);
    this.vfxList.push({ mesh, life: 0.42, maxLife: 0.42, targetScale: radius * 1.4, type: 'ring' });
  }

  spawnFloatingText(worldPos, text, styleClass = '') {
    const v = worldPos.clone(); v.project(this.camera); if (v.z > 1) return;
    const el = document.createElement('div');
    el.className = `float-num ${styleClass}`; el.textContent = text;
    if(this.ui.floatingLayer.childElementCount>=12)this.ui.floatingLayer.firstChild.remove();
    const lane = this.hitLane++ % 4;
    const offset = [0,-54,54,0][lane];
    el.style.left = `${(v.x * 0.5 + 0.5) * window.innerWidth + offset}px`;
    el.style.top = `${(-v.y * 0.5 + 0.5) * window.innerHeight + (lane === 3 ? 36 : 0)}px`;
    this.ui.floatingLayer.appendChild(el);
    setTimeout(() => el.remove(), 950);
  }

  showBanner(text) {
    this.ui.bannerToast.textContent = text;
    this.ui.bannerToast.classList.remove('hidden');
    clearTimeout(this.bannerTimeout);
    this.bannerTimeout = setTimeout(() => this.ui.bannerToast.classList.add('hidden'), 4200);
  }

  updatePlayer(dt) {
    if (this.hero.mixer) this.hero.mixer.update(dt);
    if (this.activeDungeon?.arena?.intro>0) return;
    if (!this.started || this.modalOpen || this.player.dead) return;

    const cooldownStep=dt*(this.denseSys?.activeBoons.has('mana_surge')?1.3:1);
    for(let i=0;i<this.player.skillCooldowns.length;i++)this.player.skillCooldowns[i]=Math.max(0,this.player.skillCooldowns[i]-cooldownStep);
    if (this.player.stoneCooldown > 0) this.player.stoneCooldown = Math.max(0, this.player.stoneCooldown - dt);
    if (this.player.darkEntityTimer > 0) this.player.darkEntityTimer = Math.max(0, this.player.darkEntityTimer - dt);
    if (this.player.darkEntityCooldown > 0) this.player.darkEntityCooldown = Math.max(0, this.player.darkEntityCooldown - dt);
    if (this.player.potionCooldown > 0) this.player.potionCooldown = Math.max(0, this.player.potionCooldown - dt);
    if (this.player.dashCooldown > 0) this.player.dashCooldown = Math.max(0, this.player.dashCooldown - dt);
    if (this.player.invulnTimer > 0) this.player.invulnTimer = Math.max(0, this.player.invulnTimer - dt);
    if (this.player.fireChainTimer > 0) this.player.fireChainTimer = Math.max(0, this.player.fireChainTimer - dt);
    if (this.player.lightChainTimer > 0) this.player.lightChainTimer = Math.max(0, this.player.lightChainTimer - dt);
    if (this.player.attackAnimTimer > 0) this.player.attackAnimTimer = Math.max(0, this.player.attackAnimTimer - dt);
    if (this.player.wingsTimer > 0) this.player.wingsTimer = Math.max(0, this.player.wingsTimer - dt);

    this.counterTime = Math.max(0, this.counterTime - dt);
    if (this.chargeStart!=null && this.elapsed-this.chargeStart>=1.5) {
      this.chargeStart=null;
      this.useSkill(1,1.5);
    }
    const queued=this.pendingCast;
    if (queued && queued.until<this.elapsed) this.pendingCast=null;
    else if (queued && !this.player.skillCooldowns[queued.idx] && this.player.dashTimer<=0) {
      this.pendingCast=null;
      this.useSkill(queued.idx,queued.charge);
    }
    if (this.keys.Digit1 && !this.player.skillCooldowns[0] && this.player.dashTimer <= 0) {
      const nearby = e => e?.alive && !e.untouchable && e.pos.distanceTo(this.player.pos) <=
        (this.counterTime ? 12 : SKILLS[0].range) + (e.isBoss ? 2.8 : 0);
      if (!this.lockOn && !nearby(this.selectedTarget)) {
        const next = this.enemies.filter(nearby).sort((a,b) =>
          a.pos.distanceToSquared(this.player.pos) - b.pos.distanceToSquared(this.player.pos))[0];
        if (next) this.selectedTarget = next;
      }
      if (nearby(this.selectedTarget)) this.useSkill(0);
    }
    // Mana Regeneration + Peace Artifacts Regeneration + HELLFIRE BURN (-10 HP/sec in Hell without Anti-Burn Potion!)
    const manaRegen = 2.2 + (this.player.peaceArtifacts ? 4 : 0) + ((this.player.reputation?.god || 0) >= 100 ? 8 : 0);
    this.player.mana = Math.min(this.player.maxMana || 100, (this.player.mana || 0) + manaRegen * dt);
    if (this.player.peaceArtifacts && this.player.hp < this.player.maxHp) {
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 6 * dt);
    }
    if ((this.player.antiBurnTimer || 0) > 0) {
      this.player.antiBurnTimer = Math.max(0, this.player.antiBurnTimer - dt);
    }
    const inHell = (!this.activeDungeon && this.player.pos.z < -560) || (this.activeDungeon && this.activeDungeon.def?.isDevilDungeon);
    if (inHell && !this.player.dead && (this.player.antiBurnTimer || 0) <= 0) {
      this.hellBurnTick = (this.hellBurnTick || 0) + dt;
      if (this.hellBurnTick >= 1.0) {
        this.hellBurnTick -= 1.0;
        sound.playHellCrackle();
        this.damagePlayer(10,'Пепельный жар');
        if (this.player.dead) return;
        if (!this.hellWarnAt || this.elapsed > this.hellWarnAt) {
          this.hellWarnAt = this.elapsed + 5.0;
          this.showBanner('🔥 ПЕПЕЛЬНЫЙ ЖАР: -10 HP/сек! Скрафти и выпей 🧊 Зелье Против Горения в окне Крафта [P]!');
        }
      }
    }
    // Regenerate Infused Arm Block Shield (up to 200) & tick Second Wind cooldown + Burning Start Flames!
    if (this.player.infusedArm && (this.player.blockShield || 0) < 200) {
      this.player.blockShield = Math.min(200, (this.player.blockShield || 0) + dt * 14);
    }
    if ((this.player.secondWindCd || 0) > 0) {
      this.player.secondWindCd = Math.max(0, this.player.secondWindCd - dt);
    }
    if (this.burningStartGroup?.visible && this.startFlames) {
      for (const f of this.startFlames) {
        f.mesh.scale.y = 0.8 + Math.sin(this.elapsed * 9 + f.phase) * 0.28;
        f.mesh.rotation.y = this.elapsed * 2 + f.phase;
      }
    }
    // Active Food Buff countdown + HP regeneration!
    if (this.player.activeFoodBuff && this.player.activeFoodBuff.remaining > 0) {
      this.player.activeFoodBuff.remaining -= dt;
      const regen = this.player.activeFoodBuff.buff?.regenHp || 0;
      if (regen > 0 && this.player.hp < this.player.maxHp) {
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + regen * dt);
      }
      if (this.player.activeFoodBuff.remaining <= 0) {
        this.player.activeFoodBuff = null;
        this.getHeroStats();
      }
    }
    // Respawn harvested resource nodes
    for (const node of this.world.gatherNodes || []) {
      if (node.cooldown > 0) {
        node.cooldown -= dt;
        if (node.cooldown <= 0) node.group.visible = true;
      }
    }
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.comboCount = 0;
    }
    if (this.player.rangedCooldown > 0) this.player.rangedCooldown = Math.max(0, this.player.rangedCooldown - dt);
    this.player.curse = Math.max(0, this.player.curse - dt * 2.2);
    // Holding X follows the selected opponent only. Never pull a new group on a kill.
    if (this.keys[this.settingsSys?.settings.keybinds?.ranged || 'KeyX'] && !this.keys.guard && !this.keys.Digit1 && !this.player.rangedCooldown &&
        this.selectedTarget?.alive && this.player.pos.distanceTo(this.selectedTarget.pos) <= this.shotRange(this.selectedTarget)) {
      this.useRangedAttack();
    }
    // Handle live cinematic 3D Airship Flight over the ocean & clouds!
    if (this.airshipFlight) {
      const f = this.airshipFlight;
      f.elapsed += dt;
      const t = Math.min(1, f.elapsed / f.duration);
      const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const pos = new THREE.Vector3().lerpVectors(f.start, f.end, ease);
      const arc = Math.sin(t * Math.PI) * (f.peakY - Math.max(f.start.y, f.end.y) + 28);
      pos.y += arc;
      this.world.flyingAirship.group.position.set(pos.x, pos.y - 2.2, pos.z);
      this.world.flyingAirship.group.rotation.y = Math.atan2(f.end.x - f.start.x, f.end.z - f.start.z);
      this.world.flyingAirship.propGroup.rotation.z = this.elapsed * 14;
      this.player.pos.copy(pos);
      this.hero.root.position.copy(pos);
      if (t >= 1) {
        this.world.flyingAirship.group.visible = false;
        this.airshipFlight = null;
        this.player.pos.copy(f.end);
        this.saveGame();
        if (this.companionBountySys && !this.companionBountySys.skyDeckCleared && !this.companionBountySys.skyBattleActive) {
          setTimeout(() => this.companionBountySys.startSkyDeckBattle(), 900);
        }
        this.hero.root.position.copy(f.end);
        sound.playHeal();
        this.showBanner(`⚓ Прибыли: ${f.destName}!`);
      }
      return;
    }

    // Laptop keyboard 360 camera rotation with ArrowLeft / ArrowRight or Q!
    if (this.keys.ArrowLeft || this.keys.KeyQ) this.targetCamYaw += dt * 2.5;
    if (this.keys.ArrowRight) this.targetCamYaw -= dt * 2.5;

    const stats = this.getHeroStats();
    const oldX = this.player.pos.x, oldZ = this.player.pos.z;
    let moving = false;
    if (this.player.dashTimer > 0) {
      this.player.dashTimer -= dt;
      this.player.pos.addScaledVector(this.player.dashDir, 24 * dt);
      moving = true;
    } else {
      const forward = new THREE.Vector3(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw));
      const right = new THREE.Vector3(Math.cos(this.camYaw), 0, -Math.sin(this.camYaw));
      const move = new THREE.Vector3();
      if (this.autoRun || this.keys.KeyW || this.keys.ArrowUp) move.add(forward);
      if (this.keys.KeyS || this.keys.ArrowDown) move.sub(forward);
      if (this.keys.KeyD) move.add(right);
      if (this.keys.KeyA) move.sub(right);
      if (move.lengthSq() > 0.001) {
        move.normalize();
        this.player.pos.addScaledVector(move, stats.speed * dt * (this.keys.guard || this.chargeStart!=null || this.slowUntil>this.elapsed ? .48 : 1));
        const targetYaw = Math.atan2(move.x, move.z);
        let diff = targetYaw - this.player.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.player.yaw += diff * Math.min(1, dt * 12);
        moving = true;
      }
    }

    if (this.activeDungeon) {
      // Keep hero cleanly inside dungeon corridors/rooms & respect sealed barriers!
      const curRoom = this.activeDungeon.rooms.find(r=>Math.abs(this.player.pos.z-r.z)<r.l/2-0.8);
      const maxW = curRoom ? curRoom.w/2-1.6 : 4.3;
      this.player.pos.x = Math.max(-maxW, Math.min(maxW, this.player.pos.x));
      this.player.pos.z = Math.max(this.activeDungeon.rooms.at(-1).z-21, Math.min(12.5, this.player.pos.z));
      for (const b of this.activeDungeon.barriers) {
        if (!b.open && this.player.pos.z < b.zBlock + 1.2) {
          this.player.pos.z = b.zBlock + 1.2;
        }
      }
    } else {
      this.player.pos.x = Math.max(-WORLD_RADIUS, Math.min(WORLD_RADIUS, this.player.pos.x));
      this.player.pos.z = Math.max(-WORLD_RADIUS, Math.min(WORLD_RADIUS, this.player.pos.z));
      // REAL 3D COLLISION RESOLUTION against walls, castles, houses, churches, pillars, rocks & trees!
      const playerR = 0.95;
      const resolveCircle = (c) => {
        if (!c || !c.r) return;
        const dx = this.player.pos.x - c.x;
        const dz = this.player.pos.z - c.z;
        const minDist = c.r + playerR;
        const dSq = dx * dx + dz * dz;
        if (dSq < minDist * minDist && dSq > 0.0001) {
          const d = Math.sqrt(dSq);
          const push = (minDist - d) / d;
          this.player.pos.x += dx * push;
          this.player.pos.z += dz * push;
        }
      };
      for (const c of this.world.colliders || []) resolveCircle(c);
      if (this.world.stream?.forEachNearCollider) {
        this.world.stream.forEachNearCollider(this.player.pos.x, this.player.pos.z, resolveCircle);
      }
    }
    if (!this.activeDungeon) {
      const id = regionAt(this.player.pos.x,this.player.pos.z);
      if (id && restriction(id,this.progress)) {
        this.player.pos.x = oldX;
        this.player.pos.z = oldZ;
        this.autoRun = false;
      }
      for (const d of this.world.dungeonPortals) {
        if (this.player.pos.distanceTo(d.pos)<10) this.discoverPortal(d);
      }
    }
    let groundY = this.getGroundY(this.player.pos.x, this.player.pos.z);
    const ice=this.fields.floor(this.player.pos.x,this.player.pos.z);
    if(ice!=null)groundY=Math.max(groundY,ice);
    if (!this.activeDungeon && groundY < -1.6) {
      // Reject only the unsafe step. Never push along a stale facing direction.
      const previous = this.fields.floor(oldX,oldZ) ?? this.getGroundY(oldX, oldZ);
      if (previous >= -1.6) {
        this.player.pos.x = oldX;
        this.player.pos.z = oldZ;
        groundY = previous;
      }
      this.autoRun = false;
      this.player.dashTimer = 0;
      if (!this.oceanWarnTimer || this.elapsed > this.oceanWarnTimer) {
        this.oceanWarnTimer = this.elapsed + 4;
        this.showBanner('🌊 Глубокий океан! Отправляйтесь к Пристани Дирижаблей, чтобы перелететь на другой континент!');
      }
    }
    const distance = Math.hypot(this.player.pos.x-oldX, this.player.pos.z-oldZ);
    moving = moving && distance > dt * 0.1;
    if (this.autoRun) {
      this.blockedTime = distance < stats.speed * dt * 0.25 ? this.blockedTime + dt : 0;
      if (this.blockedTime > 0.32 || (this.routeTarget &&
        Math.hypot(this.routeTarget.x-oldX,this.routeTarget.z-oldZ)>=3.5 &&
        Math.hypot(this.routeTarget.x-this.player.pos.x,this.routeTarget.z-this.player.pos.z)<3.5)) {
        this.autoRun = false;
      }
    }
    if (this.mount && this.player.mounted) this.mount.animate(this.elapsed, moving);
    if (this.keys.Space && this.player.onGround) { this.player.velY = 8.8; this.player.onGround = false; }
    this.player.velY -= 22 * dt;
    this.player.pos.y += this.player.velY * dt;
    if (this.player.pos.y <= groundY) { this.player.pos.y = groundY; this.player.velY = 0; this.player.onGround = true; }

    if (this.destination && Math.hypot(this.destination.x-this.player.pos.x, this.destination.z-this.player.pos.z)<9) this.destination = null;
    for (const site of FRONTIER) {
      if (this.activeDungeon || this.progress.discovered.includes(site.id) || Math.hypot(site.x-this.player.pos.x,site.z-this.player.pos.z)>10) continue;
      this.progress.discovered.push(site.id);
      this.player.gold += site.gold;
      const gained=this.gainXp(180);
      sound.playQuestComplete();
      this.showBanner(site.name + ' · +' + site.gold + ' золота · +' + gained + ' опыта · Открыт переход');
      this.saveGame();
    }

    activateFire(this);
    // Healing near Campfires!
    this.campfireHealTimer -= dt;
    if (this.campfireHealTimer <= 0 && this.player.hp < this.player.maxHp) {
      const fires = this.activeDungeon ? this.activeDungeon.campfires : this.world.campfires;
      const nearFire = (fires || []).some((cf) => this.player.pos.distanceTo(cf) < 6.0);
      if (nearFire) {
        this.campfireHealTimer = 1.1;
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + 12);
        this.spawnFloatingText(this.player.pos.clone().add(new THREE.Vector3(0, 2.1, 0)), '+12 🔥', 'heal');
      }
    }

    // Periodic Autosave every 5s
    this.autosaveTimer += dt;
    if (this.autosaveTimer >= 5) {
      this.autosaveTimer = 0;
      this.saveGame();
    }

    // Dark Entity Form Visual Scale & Crimson Glow!
    const isDark = this.player.darkEntityTimer > 0;
    const targetScale = isDark ? 1.42 : 1.0;
    this.hero.root.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), dt * 6);
    this.hero.darkEntityLight.intensity = isDark ? 9.5 + Math.sin(this.elapsed * 12) * 1.5 : 0;
    this.ui.avatarGlyph.classList.toggle('awakened', isDark);

    this.hero.root.position.copy(this.player.pos);
    this.hero.root.rotation.y = this.player.yaw;
    this.hero.handGlow.intensity = 2.6 + (this.player.curse / 100) * 4.0 + Math.sin(this.elapsed * 9) * 0.5;

    this.pose(this,dt);
    this.dress?.(this.player,this.elapsed,moving);
    const weapon=this.hero.weaponMesh;
    const forgeLevel=this.player.workshop?.levels[this.player.equipped.weapon]||0;
    if(this.weaponFx){
      if(this.lastFxWeapon!==weapon||this.lastFxLevel!==forgeLevel){
        this.weaponFx.removeWeaponEnhancement(this.lastFxWeapon);
        if(forgeLevel)this.weaponFx.setWeaponEnhancement(weapon,forgeLevel);
        this.lastFxWeapon=weapon;
        this.lastFxLevel=forgeLevel;
      }
      if(forgeLevel&&!this.fitting)this.weaponFx.updateWeaponEffects(dt);
    }else if(weapon&&forgeLevel&&!this.loadingWeaponFx){
      this.loadingWeaponFx=true;
      import('../visuals/weapons/weaponEnhancement.js').then(fx=>this.weaponFx=fx).catch(console.warn);
    }
    if(this.appearance)tickLooks(this,dt);
    if (this.player.attackAnimTimer <= 0 && this.player.dashTimer <= 0) {
      if (this.chargeStart!=null) this.hero.playAnim('Spellcast_Raise',.12,true);
      else if (!this.player.onGround) this.hero.playAnim('Jump_Full_Short', 0.08, true);
      else this.hero.playAnim(moving ? 'Running_A' : 'Idle', 0.14);
    }

    this.emberTimer -= dt;
    if (this.emberTimer <= 0) {
      this.emberTimer = isDark ? 0.06 : 0.12;
      const handPos = new THREE.Vector3(0.55, 1.05, 0.25).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.player.yaw).add(this.player.pos);
      const ember = new THREE.Mesh(new THREE.SphereGeometry(0.05, 4, 4), new THREE.MeshBasicMaterial({ color: isDark ? (this.player.moralPath==='light'?0xffdf83:0xff1e4d) : 0xff6b22 }));
      ember.position.copy(handPos);
      this.scene.add(ember);
      this.vfxList.push({ mesh: ember, vel: new THREE.Vector3((Math.random() - 0.5) * 1.1, 1.8 + Math.random() * 1.2, (Math.random() - 0.5) * 1.1), life: 0.45, maxLife: 0.45, type: 'ember' });
    }

    if (this.player.pagesCount >= 50 && !this.pagesHidden) {
      this.pagesHidden = true;
      for (const p of this.world.biblePages) p.group.visible = false;
    }
    this.hero.wingsGroup.visible = this.player.wingsTimer > 0 || isDark;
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
        if (e.order || e.isDungeonEnemy || e.worldDragonId || e.warden) return;
        e.respawnTimer -= dt;
        if (e.respawnTimer <= 0 && !e.isBoss) { e.alive = true; e.hp = e.maxHp; e.pos.copy(e.home); e.model.root.position.copy(e.home); e.model.root.visible = true; }
        return;
      }
      if (!this.modalOpen&&!this.player.dead)advanceStatus(this,e,dt);
      if (!e.alive || this.modalOpen)return;
      if (!(e.frost>0) && e.model.mixer && e.pos.distanceToSquared(this.player.pos)<8100) e.model.mixer.update(dt);
      if (e.model.animateDragon) e.model.animateDragon(this.elapsed);
      const baseScale = e.model.baseScale || 1.0;
      e.model.meshRoot.scale.setScalar(e.hitFlash > 0 ? baseScale * 1.06 : baseScale);
      if (e.hitFlash > 0) e.hitFlash -= dt;
      if (this.modalOpen || this.player.dead) return;
      const pushed=advancePush(this,e,dt);
      if (e.stunTimer > 0) {
        e.stunTimer -= dt;
        if (e.stunTimer <= 0) e.staggerStunned = false;
        e.model.playAnim('Idle', 0.15);
        return;
      }

      if(pushed||e.frost>0)return;
      const distToPlayer = e.pos.distanceTo(this.player.pos);
      if (tactics(this,e,distToPlayer,dt)) return;
      if (e.dungeonRole==='mainboss')weeklyAttack(this,e,dt);
      if (e.dungeonRole==='mainboss' && e.busy) return;
      if (e.isBoss && e.dungeonRole!=='mainboss' && distToPlayer < e.aggroRange + 4) {
        if (e.casting) { e.casting.elapsed += dt; e.model.playAnim('Spellcast_Raise', 0.12); if (e.casting.elapsed >= e.casting.duration) e.casting = null; return; }
        e.specialTimer -= dt;
        if (e.specialTimer <= 0) {
          if(e.order)return this.order.cast(e);
          const isP2 = e.phase === 2;
          const dur = isP2 ? 1.45 : 1.85;
          const castName = e.isDragon ? (isP2 ? 'Метеоритный шторм' : 'Дыхание дракона')
            : (isP2 ? 'Ярость Цитадели' : 'Дыхание Пепла');
          e.casting = { name: castName, elapsed: 0, duration: dur };
          e.specialTimer = isP2 ? 3.5 : 5.0;
          sound.playBossRoar();
          this.spawnTelegraph(this.player.pos.x, this.player.pos.z, e.isDragon ? 5.6 : 4.6, dur, Math.round(e.damage * (isP2 ? 1.3 : 1.0)), castName);
          if (isP2 || e.isDragon || e.id === 'boss_the_devil' || e.id === 'boss_sun_titan') {
            const extra = (e.isDragon || e.id === 'boss_the_devil') && isP2 ? 4 : 2;
            for (let k = 0; k < extra; k++) {
              const a = (k / extra) * Math.PI * 2 + Math.random() * 0.4;
              this.spawnTelegraph(this.player.pos.x + Math.cos(a) * 6.5, this.player.pos.z + Math.sin(a) * 6.5, 4.0, dur + 0.35, Math.round(e.damage * 0.9), castName);
            }
          }
          return;
        }
      }

      if (distToPlayer < e.aggroRange) {
        e.model.root.rotation.y = Math.atan2(this.player.pos.x - e.pos.x, this.player.pos.z - e.pos.z);
        if (distToPlayer > e.attackRange) {
          const dir = this.player.pos.clone().sub(e.pos).setY(0).normalize();
          e.pos.addScaledVector(dir, e.speed * (e.isBoss && e.phase === 2 ? 1.25 : 1.0) * dt);
          e.pos.y = this.getGroundY(e.pos.x, e.pos.z);
          e.model.root.position.copy(e.pos);
          e.model.playAnim('Running_A', 0.15);
        } else {
          e.attackTimer -= dt;
          if (e.attackTimer <= 0) {
            e.attackTimer = e.attackCooldown * (e.rallyUntil>this.elapsed ? .7:1) * (e.isBoss && e.phase === 2 ? 0.8 : 1.0);
            e.model.playAnim('1H_Melee_Attack_Chop', 0.08, true);
            const windup = e.isBoss ? 0.85 : e.isElite ? 0.72 : 0.55;
            this.spawnTelegraph(e.pos.x, e.pos.z, e.attackRange + 0.55, windup, e.damage, e.name, e);
          }
        }
      } else if (e.pos.distanceTo(e.home) > 1.0) {
        const dir = e.home.clone().sub(e.pos).setY(0).normalize();
        e.pos.addScaledVector(dir, e.speed * 0.7 * dt);
        e.pos.y = this.getGroundY(e.pos.x, e.pos.z);
        e.model.root.position.copy(e.pos);
        e.model.playAnim('Running_A', 0.15);
      } else e.model.playAnim('Idle', 0.2);
    });
  }

  updateTelegraphsAndVFX(dt,realDt=dt) {
    this.spells.update(realDt);
    for (let i = this.telegraphs.length - 1; i >= 0; i--) {
      const tg = this.telegraphs[i];
      if (tg.owner && (!tg.owner.alive || tg.owner.stunTimer > 0)) {
        this.removeWarning(tg);
        this.telegraphs.splice(i, 1);
        continue;
      }
      tg.elapsed += dt;
      tg.inner.scale.setScalar(Math.max(0.05, Math.min(1, tg.elapsed / tg.duration)));
      if (tg.elapsed >= tg.duration) {
        const pos = new THREE.Vector3(tg.x, this.getGroundY(tg.x, tg.z) + 0.5, tg.z);
        if (!tg.owner) { sound.playRiftBurst(); this.shakeTimer = 0.25; }
        this.spawnBurst(pos, 0xff3b1f, 28); this.spawnShockwave(pos, tg.radius, 0xff451a);
        if (this.inDanger(tg)) this.damagePlayer(tg.damage,tg.label,tg.owner);
        this.removeWarning(tg);
        this.telegraphs.splice(i, 1);
      }
    }
    for (let i = this.vfxList.length - 1; i >= 0; i--) {
      const v = this.vfxList[i];
      v.life -= dt;
      if (v.life <= 0) {
        if (!v.batch || --v.batch.remaining === 0) this.removeEffect(v.mesh);
        else this.scene.remove(v.mesh);
        this.vfxList.splice(i, 1);
        continue;
      }
      const r = v.life / v.maxLife;
      if (v.type === 'particle') { v.vel.y -= 14 * dt; v.mesh.position.addScaledVector(v.vel, dt); v.mesh.scale.setScalar(r); }
      else if (v.type === 'ember') { v.mesh.position.addScaledVector(v.vel, dt); v.mesh.scale.setScalar(r); }
      else if (v.type === 'ring') { v.mesh.scale.setScalar(1 + (1 - r) * v.targetScale); v.mesh.material.opacity = r * 0.9; }
      else if (v.type === 'pillar') { v.mesh.scale.set(r, 1, r); v.mesh.material.opacity = r * 0.85; }
    }
  }

  updateCamera(dt) {
    if (arenaCamera(this)) return;
    // The title backdrop is drawn once and refreshed on resize.
    if (!this.started) {
      const a = this.elapsed * 0.16;
      this.camera.position.set(Math.sin(a) * 16, getTerrainHeight(0, 31) + 6.5, 31 + Math.cos(a) * 16);
      this.camera.lookAt(0, getTerrainHeight(0, 31) + 2.2, 26);
      return;
    }
    const enemy = this.selectedTarget;
    if (!enemy?.alive || this.airshipFlight || this.player.pos.distanceTo(enemy.pos) > 40) {
      this.selectedTarget = null;
      this.lockOn = false;
    } else if (this.lockOn) {
      const dx = enemy.pos.x - this.player.pos.x, dz = enemy.pos.z - this.player.pos.z;
      if (Math.hypot(dx,dz) > 0.8) {
        const delta = Math.atan2(-dx,-dz) - this.camYaw;
        this.targetCamYaw = this.camYaw + Math.atan2(Math.sin(delta),Math.cos(delta));
      }
    }
    // Smooth interpolated 360° camera yaw & pitch!
    this.camYaw += (this.targetCamYaw - this.camYaw) * Math.min(1, dt * 14);
    const pitch = this.lockOn ? Math.min(this.targetCamPitch, 0.32) : this.targetCamPitch;
    this.camPitch += (pitch - this.camPitch) * Math.min(1, dt * 14);
    this.rideLift += ((this.player.mounted ? 1 : 0) - this.rideLift) * (1 - Math.exp(-7 * dt));
    const lookTarget = this.player.pos.clone().add(new THREE.Vector3(0, 1.9 + this.rideLift, 0));
    const horiz = Math.cos(this.camPitch) * this.camDistance;
    const vert = Math.sin(this.camPitch) * this.camDistance;
    const desired = new THREE.Vector3(lookTarget.x + Math.sin(this.camYaw) * horiz, lookTarget.y + vert, lookTarget.z + Math.cos(this.camYaw) * horiz);
    const minG = this.getGroundY(desired.x, desired.z) + 0.9;
    if (desired.y < minG) desired.y = minG;
    const shake=this.battle.camera(desired,lookTarget,dt);
    if(!shake)this.shakeTimer=0;
    if (this.shakeTimer > 0) { this.shakeTimer -= dt; desired.x += (Math.random() - 0.5) * 0.4*shake; desired.y += (Math.random() - 0.5) * 0.4*shake; }
    this.camera.position.lerp(desired, this.camera.position.distanceTo(desired) > 40 ? 1 : Math.min(1, dt * 14));
    this.camera.lookAt(lookTarget);
  }

  updateHealingHint() {
    const { hp, maxHp, dead, potions, potionCooldown } = this.player;
    const ready = !dead && hp > 0 && hp < maxHp && potions > 0 && potionCooldown <= 0;
    const urgent = ready && hp <= maxHp * 0.35;
    const slot = this.ui.potionSlot;
    slot.classList.toggle('heal-urgent', urgent);
    const preview = ready && (urgent || slot.matches(':hover, :focus-visible'));
    const bar = this.ui.playerHpBar.parentElement;
    bar.classList.toggle('heal-preview', preview);
    if (preview) {
      const heal = Math.min(maxHp - hp, this.lastPotionPower ?? this.potionPower());
      bar.style.setProperty('--heal-start', hp / maxHp * 100 + '%');
      bar.style.setProperty('--heal-size', heal / maxHp * 100 + '%');
    }
  }

  updateHUD() {
    if (!this.started) return;

    // Modern Story Compass Waypoint (Distance + Directional Arrow!)
    const step = STORY_STEPS[Math.min(this.storyIndex, STORY_STEPS.length - 1)];
    this.ui.storyStepTitle.textContent = step.title;
    this.ui.storyStepObj.textContent = typeof step.objective === 'function' ? step.objective(this.progress, this.player.pagesCount) : step.objective;
    const targets = {
      step_hermit: this.hermit, step_finale: this.hermit, step_seraphim: this.seraphim,
      step_dobrynya: this.blacksmith, step_spirit: this.spirit
    };
    const hunt = step.id === 'step_imps' && this.progress.impsKilled < 3;
    const search = step.id === 'step_free' && this.player.pagesCount < 50;
    const candidates = hunt ? this.enemies.filter(e => e.id === 'imp' && e.alive)
      : search ? this.world.dungeonPortals.filter(d => !dungeonLock(d,this.progress) && !this.progress.clearedDungeons.includes(d.id)) : [];
    const nearest = candidates.sort((a,b) =>
      a.pos.distanceToSquared(this.player.pos) - b.pos.distanceToSquared(this.player.pos))[0];
    const tracked=this.worldEventSys.updateTracker();
    const chapter=step.id==='step_free' && !this.activeDungeon ?
      this.sagaSys.getChapters().find(ch=>!ch.done) : null;
    const guide=this.sagaSys.guideTarget || chapter?.target;
    let route=guide;
    if (guide) {
      const here=regionAt(this.player.pos.x,this.player.pos.z);
      const there=regionAt(guide.x,guide.z);
      if (here && there && here!==there) route=CONTINENTS[here].dock;
    }
    if (tracked) {
      this.ui.storyStepTitle.textContent=tracked.icon+' '+tracked.title;
      this.ui.storyStepObj.textContent=tracked.type==='interact' ? 'Подойдите к маяку и взаимодействуйте с ним' :
        'Победите противников у маяка';
    } else if (this.destination) {
      this.ui.storyStepTitle.textContent = 'Экспедиция · ' + this.destination.name;
      this.ui.storyStepObj.textContent = this.destination.portalId && regionAt(this.player.pos.x,this.player.pos.z)!==regionAt(this.destination.x,this.destination.z)
        ? 'Сначала перейдите к причалу нужного материка [M]' : 'Подойдите к метке, чтобы открыть переход';
    }
    if (!tracked && !this.destination && (guide || chapter)) {
      this.ui.storyStepTitle.textContent=this.sagaSys.guideTarget?.label || chapter.title;
      this.ui.storyStepObj.textContent=guide ? (guide===route ? guide.label : 'Пристань [E] → '+guide.label) : chapter.desc;
    }
    if(!tracked&&!this.destination&&guide?.chapter==='odin'&&route===guide){
      this.ui.storyStepTitle.textContent=guide.label;
      this.ui.storyStepObj.textContent=norseChapter(this.progress).desc;
    }
    const tp = tracked?.pos || this.destination || route || openingTarget(this) || nearest?.pos || targets[step.id]?.root.position || step.targetPos(this.progress);
    const dx = tp.x - this.player.pos.x, dz = tp.z - this.player.pos.z;
    const dist = Math.round(Math.hypot(dx, dz));
    this.bearing.style.transform = 'rotate(' + (Math.atan2(dx, -dz) + this.camYaw) + 'rad)';
    if (!tracked && !this.destination && !chapter && !guide && step.id === 'step_free' && !search) this.ui.storyStepObj.textContent = 'Все листы собраны · превращение [8] доступно';
    this.bearing.hidden = !!(chapter && !guide && !tracked && !this.destination) || dist < 2 || (!tracked && !this.destination && !chapter && !guide && step.id === 'step_free' && !search);
    this.routeTarget = this.bearing.hidden || this.activeDungeon || this.airshipFlight ? null : tp;
    this.ui.focusButton.disabled = !this.routeTarget;
    this.ui.runButton.disabled = !!(this.activeDungeon || this.airshipFlight);
    this.ui.runButton.setAttribute('aria-pressed',String(this.autoRun));
    const danger = this.telegraphs.filter(t => this.inDanger(t))
      .sort((a,b) => (a.duration-a.elapsed) - (b.duration-b.elapsed))[0];
    const left = danger && danger.duration - danger.elapsed;
    const cue = this.combatCue;
    cue.hidden = !danger && !this.counterTime;
    cue.className = danger ? (left <= 0.26 && !this.player.dashCooldown ? 'perfect' : 'warning') : '';
    if (danger) cue.textContent = (this.player.dashCooldown ? 'Выйдите из круга' :
      left <= 0.26 ? 'Shift сейчас!' : 'Приготовьтесь · Shift') + '  ' + left.toFixed(1);
    else if (this.counterTime) cue.textContent = '1  ·  Контрудар ×2  ·  ' + this.counterTime.toFixed(1) + ' с';
    const dirLabel = `${dz < -10 ? 'С' : dz > 10 ? 'Ю' : ''}${dx > 10 ? 'В' : dx < -10 ? 'З' : ''}` || 'Рядом';
    this.ui.compassDist.textContent = !tracked && !this.destination && !chapter && !guide && step.id === 'step_free' && !search ? '50 / 50' : `${dist} м · ${dirLabel}`;

    this.ui.playerLevel.textContent = String(this.player.level);
    this.ui.playerHpBar.style.width = `${(this.player.hp / this.player.maxHp) * 100}%`;
    this.ui.playerHpText.textContent = `${Math.ceil(this.player.hp)} / ${this.player.maxHp}`;
    this.ui.playerCurseBar.style.width = `${this.player.curse}%`;
    this.ui.playerCurseText.textContent = `Проклятие ${Math.round(this.player.curse)}%`;
    document.getElementById('mana-fill').style.width=(this.player.mana/this.player.maxMana*100)+'%';
    document.getElementById('mana-label').textContent='Мана '+Math.floor(this.player.mana)+' / '+this.player.maxMana;
    this.ui.playerXpBar.style.width = `${(this.player.xp / this.player.xpToNext) * 100}%`;
    this.ui.pagesCount.textContent = `${this.player.pagesCount} / 50${this.player.hasBibleCover ? ' + 📖' : ''}`;
    this.ui.goldCount.textContent = String(this.player.gold);
    document.getElementById('wallet-sum').textContent=this.player.gold;
    this.ui.potionCount.textContent = String(this.player.potions);
    this.ui.potionSlotCount.textContent = `x${this.player.potions}`;

    // Target Frame
    if (this.selectedTarget && this.selectedTarget.alive) {
      const t = this.selectedTarget;
      this.ui.targetFrame.classList.remove('hidden');
      this.ui.targetFrame.classList.toggle('boss-frame', Boolean(t.isBoss || t.isElite));
      this.ui.targetName.textContent = t.frost>0 ? t.name+' · Лёд' : t.burn ? t.name+' · Горит' : this.fields.wet.get(t)>this.fields.clock ? t.name+' · Мокрый' : t.isBoss ? `${t.name} · Фаза ${t.phase}` : t.stunTimer > 0 ? `${t.name} [ШОК]` : t.name;
      const distance = this.player.pos.distanceTo(t.pos);
      const range = this.shotRange(t);
      const melee = (this.counterTime > 0 ? 12 : SKILLS[0].range) + (t.isBoss ? 2.8 : 0);
      this.ui.targetLevel.textContent = `Ур. ${t.level} · ${distance.toFixed(1)} м`;
      this.ui.lockButton.setAttribute('aria-pressed',String(this.lockOn));
      this.ui.rangeHint.classList.toggle('far', distance > range);
      this.ui.rangeHint.textContent = distance > range ? `Подойдите на ${Math.ceil(distance-range)} м`
        : distance <= melee ? '1 · Удар     X · Выстрел' : `X · Выстрел до ${range} м`;
      this.ui.targetHpBar.style.width = `${(t.hp / t.maxHp) * 100}%`;
      this.ui.targetHpText.textContent = `${Math.ceil(t.hp)} / ${t.maxHp}`;
      const stagWrap = document.getElementById('boss-stagger-wrap');
      if (stagWrap) {
        stagWrap.classList.toggle('hidden', !t.isBoss);
        if (t.isBoss) {
          const pct = Math.min(100, Math.round(t.stagger || 0));
          document.getElementById('boss-stagger-bar').style.width = `${pct}%`;
          document.getElementById('boss-stagger-text').textContent = t.staggerStunned ? '💥 ПРОБИТИЕ! (+35% урона)' : `Пробитие ${pct}%`;
        }
      }
      this.ui.bossCastWrap.classList.toggle('hidden', !(t.isBoss && t.casting));
      if (t.isBoss && t.casting) {
        this.ui.bossCastBar.style.width = `${(t.casting.elapsed / t.casting.duration) * 100}%`;
        this.ui.bossCastText.textContent = t.casting.name;
      }
      this.targetRing.visible = true;
      this.targetRing.position.set(t.pos.x, t.pos.y + 0.14, t.pos.z);
      this.targetRing.scale.setScalar(t.isBoss ? 2.8 : t.isElite ? 1.5 : 1.0);
    } else {
      this.ui.targetFrame.classList.add('hidden');
      this.targetRing.visible = false;
    }

    // Chains & Skill Cooldowns
    if (this.player.fireChainTimer > 0 && this.player.level >= 2) {
      this.ui.chainHint.textContent = '🔥 ЦЕПОЧКА I: НАЖМИТЕ [3] РАЗЛОМ!';
      this.ui.chainHint.classList.remove('hidden');
    } else if (this.player.lightChainTimer > 0 && this.player.level >= 4) {
      this.ui.chainHint.textContent = '⚡ ЦЕПОЧКА II: НАЖМИТЕ [5] СУД ПЕРВОГО ПИСЦА!';
      this.ui.chainHint.classList.remove('hidden');
    } else this.ui.chainHint.classList.add('hidden');
    const hint=this.keys.guard ? (this.parryUntil>this.elapsed ? 'ПАРИРОВАНИЕ' : '🛡 Блок · расход маны') :
      this.chargeStart!=null ? '🔥 Заряд '+Math.min(100,Math.floor((this.elapsed-this.chargeStart)*100/1.5))+'%' :
      this.silentUntil>this.elapsed ? 'Печать тишины · [1]' : this.slowUntil>this.elapsed ? 'Паутина' :
      this.counterTime>0 ? 'Контрудар [1]' :
      this.strikeUntil>this.elapsed && !this.player.fireChainTimer && !this.player.lightChainTimer ? 'Удар '+this.strike+' / 5' : '';
    if (hint) {
      this.ui.chainHint.textContent=hint;
      this.ui.chainHint.classList.remove('hidden');
    }

    const pl=this.player;

    const visible=(id,show)=>document.getElementById(id)?.classList.toggle('not-ready',!show);
    visible('btn-sky-deck-battle',this.progress.shipStep>=5 && !this.activeDungeon);
    visible('btn-toggle-companion',this.companionBountySys?.companionUnlocked);
    visible('btn-open-bounty',pl.level>=2 && !this.activeDungeon);
    visible('wing-flight-hud',this.wingFlightSys?.isUnlocked() && !this.activeDungeon);
    visible('btn-saga-roadmap',this.progress.hermitPageClaimed && !this.activeDungeon);
    visible('stone-slot',pl.activeStone);
    visible('dark-entity-slot',pl.pagesCount>=50);
    const formSlot=document.getElementById('dark-entity-slot');
    const light=pl.moralPath==='light';
    formSlot.querySelector('.skill-name').textContent=light?'Свет':'Пепел';
    formSlot.title=light?'[8] Свет · лечение и защита':'[8] Пепел · усиленный вампиризм';
    visible('pot-slot-burn',this.getAntiBurnCount()>0 || pl.antiBurnTimer>0);
    this.ui.hud.classList.toggle('in-battle',!!this.selectedTarget?.alive || this.comboTimer>0);
    this.ui.skillSlots.forEach((slot, idx) => {
      const sk = SKILLS[idx];
      const locked = this.player.level < sk.unlockLevel;
      slot.classList.toggle('not-ready',locked);
      const lockEl = slot.querySelector('.skill-lock');
      if (lockEl) { lockEl.classList.toggle('hidden', !locked); if (locked) lockEl.textContent = `Ур.${sk.unlockLevel}`; }
      const cd = this.player.skillCooldowns[idx];
      const cdEl = slot.querySelector('.skill-cd');
      cdEl.classList.toggle('active', cd > 0 && !locked);
      cdEl.textContent = cd > 0 && !locked ? (cd >= 1 ? Math.ceil(cd) : cd.toFixed(1)) : '';
      if (sk.requiresChain === 'fire') { const r = !locked && this.player.fireChainTimer > 0 && cd <= 0; slot.classList.toggle('chain-ready', r); slot.classList.toggle('locked', !r); }
      if (sk.requiresChain === 'light') { const r = !locked && this.player.lightChainTimer > 0 && cd <= 0; slot.classList.toggle('chain-ready', r); slot.classList.toggle('locked', !r); }
    });

    // Divine Stone [R] & Dark Entity [8] slots
    const stCdEl = this.ui.stoneSlot.querySelector('.skill-cd');
    stCdEl.classList.toggle('active', this.player.stoneCooldown > 0);
    stCdEl.textContent = this.player.stoneCooldown > 0 ? Math.ceil(this.player.stoneCooldown) : '';

    const darkUnlocked = this.player.pagesCount >= 50;
    this.ui.darkEntityLock.classList.toggle('hidden', darkUnlocked);
    this.ui.darkEntityLock.textContent = `${this.player.pagesCount}/50`;
    this.ui.darkEntitySlot.classList.toggle('ready-ult', darkUnlocked && this.player.darkEntityCooldown <= 0);
    const deCdEl = this.ui.darkEntitySlot.querySelector('.skill-cd');
    deCdEl.classList.toggle('active', darkUnlocked && this.player.darkEntityCooldown > 0);
    deCdEl.textContent = this.player.darkEntityCooldown > 0 ? Math.ceil(this.player.darkEntityCooldown) : '';

    const dashCdEl = this.ui.dashSlot.querySelector('.skill-cd');
    dashCdEl.classList.toggle('active', this.player.dashCooldown > 0);
    dashCdEl.textContent = this.player.dashCooldown > 0 ? this.player.dashCooldown.toFixed(1) : '';
    this.updateHealingHint();
    const potCdEl = this.ui.potionSlot.querySelector('.skill-cd');
    potCdEl.classList.toggle('active', this.player.potionCooldown > 0);
    potCdEl.textContent = this.player.potionCooldown > 0 ? this.player.potionCooldown.toFixed(1) : '';

    const tBadge = document.getElementById('talent-badge');
    if (tBadge) tBadge.textContent = (this.player.talentPoints || 0) > 0 ? `+${this.player.talentPoints}` : '';

    // Context Interact Prompt
    let label = '';
    if (this.activeDungeon) {
      label = trialPrompt(this);
      if (this.activeDungeon.exitPortalGroup.visible && this.player.pos.distanceTo(this.activeDungeon.exitPortalPos) < 6.0) {
        label = 'Выйти из подземелья (Победа!)';
      } else if (this.player.pos.distanceTo(this.activeDungeon.backPortalPos) < 5.0) {
        label = 'Вернуться в открытый мир';
      }
    } else {
      const dock = (this.world.airshipDocks || []).find((d) => this.player.pos.distanceTo(d.pos) < 9.5);
      const dp = (this.world.dungeonPortals || []).find((p) => p.ring.parent.visible && this.player.pos.distanceTo(p.pos) < 7.0);
      const skyAlt = (this.world.skyAltars || []).find((a) => a.index===this.progress.skyQuestStep && !a.completed && this.player.pos.distanceTo(a.pos) < 7.0);
    const gNode = (this.world.gatherNodes || []).find((n) => n.cooldown <= 0 && this.player.pos.distanceTo(n.pos) < 5.5);
    const evPrompt = this.worldEventSys?.getInteractPrompt() || '';
    if (evPrompt) label = evPrompt;
    else if (gNode) label = `${RESOURCES[gNode.res].icon} Собрать: ${gNode.label}`;
      else if (dock) label = `🎈 ${dock.name} — Перелёт на Дирижабле`;
    else if (this.merchantSavva && this.player.pos.distanceTo(this.merchantSavva.root.position) < 6.5) label = '🧳 Поговорить с Торговцем Саввой (Квесты и Лавка)';
    else if (this.guardErik && this.player.pos.distanceTo(this.guardErik.root.position) < 6.5) label = '🛡️ Поговорить со Стражником Эриком (Североград)';
      else if (this.malgorSpy && this.malgorSpy.root.visible && this.player.pos.distanceTo(this.malgorSpy.root.position) < 6.5) label = '🕵️ Поймать Шпиона Малгора (Выбор!)';
      else if (this.apprenticeLuka && this.player.pos.distanceTo(this.apprenticeLuka.root.position) < 6.5) label = '⚙️ Поговорить с Подмастерьем Лукой (Турбины)';
      else if (this.boatswainTorvald && this.player.pos.distanceTo(this.boatswainTorvald.root.position) < 6.5) label = '⚓ Поговорить с Боцманом Торвальдом (Пираты)';
      else if (this.scientist && this.player.pos.distanceTo(this.scientist.root.position) < 7.0) label = '🔭 Поговорить с Учёным Архипом (Летучий Корабль)';
      else if (this.askeladd && this.player.pos.distanceTo(this.askeladd.root.position) < 7.5) label = '🏴‍☠️ Поговорить с Капитаном Аскеладом (Пиратская Бухта)';
      else if (this.demonAdvisor && this.demonAdvisor.root.visible && this.player.pos.distanceTo(this.demonAdvisor.root.position) < 7.0) label = '🦹 Поговорить с Советником Малгором (Придворный Ярла)';
      else if (this.jarl && this.player.pos.distanceTo(this.jarl.root.position) < 7.5) label = '❄️ Поговорить с Ярлом Рагнаром (Североград)';
      else if (this.iceSmith && this.player.pos.distanceTo(this.iceSmith.root.position) < 7.0) label = '⚒️ Ледяной Кузнец Бьёрн (Лавка и Заточка)';
      else if (this.emperor && this.player.pos.distanceTo(this.emperor.root.position) < 7.5) label = '☀️ Поговорить с Императором Святославом (Солнцеград)';
      else if (this.goldSmith && this.player.pos.distanceTo(this.goldSmith.root.position) < 7.0) label = '⚒️ Золотой Мастер Мирослав (Лавка и Заточка)';
      else if (this.world.godThronePos && this.player.pos.distanceTo(this.world.godThronePos) < 11.0) label = '🕊️ Говорить с Хранителем (Небесные Квесты)';
      else if (skyAlt) label = `✨ Зажечь: ${skyAlt.title}`;
      else if (this.world.devilAltarPos && this.player.pos.distanceTo(this.world.devilAltarPos) < 8.5) label = '⚖️ Маяк 3 Тяжёлых Выборов (Врата Морвэна)';
      else if (dp) label = dp.requiresDevilTrials && (this.progress.devilTrialsDone || 0) < DEVIL_TRIALS.length
        ? '⚖️ Пройти 3 тяжёлых выбора перед Чертогами Морвэна'
        : `Войти в ${dp.shortName} (Ур. ${dp.recLevel} · ${roomCount(dp)})`;
      else if (this.player.pos.distanceTo(this.king.root.position) < 7.0) label = 'Поговорить с Королём Всеволодом (Княжий Форт)';
      else if ((this.villagers || []).some((v) => this.player.pos.distanceTo(v.pos) < 5.0)) label = 'Поговорить с Жителем Форта';
      else if (this.player.pos.distanceTo(this.hermit.root.position) < 6.5) label = 'Поговорить с Отшельником';
      else if (this.player.pos.distanceTo(this.seraphim.root.position) < 6.5) label = 'Поговорить с Мастером Леваном (Камень Огня)';
      else if (this.player.pos.distanceTo(this.blacksmith.root.position) < 7.0) label = 'Кузнец Добрыня (Замок и Лавка)';
      else if (this.player.pos.distanceTo(this.yaropolk.root.position) < 6.5) label = 'Поговорить с Княжичем Ярополком';
      else if (this.player.pos.distanceTo(this.zlata.root.position) < 6.5) label = 'Поговорить с Травницей Златой';
      else if (!this.progress.spiritResolved && this.player.pos.distanceTo(this.spirit.root.position) < 7.5) label = 'Пленённый Лесной Дух (Камень Воды)';
      else {
        const ch = (this.world.chests || []).find((c) => !c.opened && this.player.pos.distanceTo(c.pos) < 5.5);
        if (ch) label = `Открыть ${ch.label}`;
      }
    }
    const teacher=nearbyMentor(this);
    const lesson=document.getElementById('mentor-open');
    lesson.hidden=!teacher;
    if(teacher){
      lesson.textContent=mentors[teacher].name+' · Обучение · Ъ';
      if(['captain','hunter','mage','elder'].includes(teacher))label='Обучение · '+mentors[teacher].name;
    }
    label=this.pantheon.prompt()||label;
    const site=this.order.site();
    if(site)label=site===1?'Аэтергард · Раскол':'Орден Переписчиков';
    if(this.letters?.near)label='Письма забытых · '+this.letters.near.place;
    if(this.guildSites?.current)label=this.guildSites.current.name+' · забрать находку';
    const raid=this.order.fight;
    if(raid?.tab===2){
      this.ui.storyStepTitle.textContent='Осада · волна '+raid.wave+' / 2';
      this.ui.storyStepObj.textContent='До прорыва '+Math.ceil(raid.left)+' с · врагов '+this.enemies.filter(e=>e.order&&e.alive).length;
    }
    label=this.hollows?.label()||label;
    this.ui.interactPrompt.classList.toggle('hidden', !label);
    if (label) this.ui.interactLabel.textContent = label;

    if (this.activeDungeon) {
      const ad = this.activeDungeon;
      const alive = this.enemies.filter((e) => e.alive).length;
      const [task,score,goal]=mastery(ad);
      const mark=this.progress.mastered?.includes(ad.def.id)?'✓ Мастерство':task+' '+Math.min(score,goal)+'/'+goal;
      this.ui.storyStepTitle.textContent = 'Зал '+(ad.roomIndex+1)+' · '+mark;
      this.ui.storyStepObj.textContent = ad.arena?.b.casting?.name || trialHint(ad);
      this.ui.compassDist.textContent = ad.cleared ? 'Выход' : 'Врагов · '+alive;
      this.bearing.hidden = true;
      this.ui.zoneName.textContent = `${ad.def.shortName} · Зал ${ad.roomIndex + 1}/${ad.rooms.length} · Врагов: ${alive}`;
    } else {
      let closestLoc = WORLD_LOCATIONS.forestClearing, bestD = 999;
      Object.values(WORLD_LOCATIONS).forEach((loc) => {
        const d = Math.hypot(this.player.pos.x - loc.x, this.player.pos.z - loc.z);
        if (d < bestD) { bestD = d; closestLoc = loc; }
      });
      const site = FRONTIER.find(s => Math.hypot(s.x-this.player.pos.x,s.z-this.player.pos.z)<35);
      this.ui.zoneName.textContent = site?.name || (bestD < 60 ? closestLoc.name : bestD > 95 ? 'Дальние земли' : 'Чёрный Бор');

      this.zoneMood = closestLoc.mood;
      const region = this.world.weather.region;
      if (region && region.id !== 'rus' && bestD > 60) this.ui.zoneName.textContent = region.name.split(' · ')[region.isSky ? 0 : 1];
    }
    const weatherLabel = this.world.weather.label;
    if (weatherLabel !== this.ui.weather.textContent) this.ui.weather.textContent = weatherLabel;

    // Dynamic Procedural Background Music Theme Switcher (4 Themes!)
    if (this.started) {
      const nearBoss = this.enemies.some((e) => e.alive && e.isBoss && e.pos.distanceTo(this.player.pos) < 34);
      const isSky = this.player.pos.y > 50;
      sound.setBgmTheme(nearBoss ? 'boss' : this.activeDungeon ? 'dungeon' : isSky ? 'sky' : 'overworld');
    }

    // Update 3D Floating Quest Markers (! / ?) above major NPCs — cleanly hide once quest is completed!
    if (this.questMarkers) {
      const bob = Math.sin(this.elapsed * 3.5) * 0.16;
      const setM = (m, showExcl, showTurn, baseY) => {
        if (!m) return;
        const turn = Boolean(showTurn);
        const excl = Boolean(showExcl) && !turn;
        m.excl.visible = excl;
        m.turn.visible = turn;
        m.excl.position.y = baseY + bob;
        m.turn.position.y = baseY + bob;
      };
      const cleared = this.progress.clearedDungeons || [];
      const iceDone = ['dungeon_cursed_forge', 'dungeon_stargazer_tower', 'dungeon_frost_tomb'].every((id) => cleared.includes(id));
      const goldDone = ['dungeon_dragon_nest', 'dungeon_amber_caves', 'dungeon_sun_temple'].every((id) => cleared.includes(id));
      const peaceDone = (this.progress.peaceStep || 0) >= 4 || Boolean(this.player.peaceArtifacts);
      const shipDone = (this.progress.shipStep || 0) >= 5;

      const hermitHasExcl = !this.progress.hermitPageClaimed;
      const hermitHasTurn = Boolean(this.progress.bossDefeated) && (this.storyIndex || 0) < 9 && !this.progress.hermitFinalDone;
      setM(this.questMarkers.hermit, hermitHasExcl, hermitHasTurn, 4.1);
      setM(this.questMarkers.king, !this.progress.kingQuestAccepted && !this.progress.kingRewardClaimed && !peaceDone, this.progress.priestDefeated && !this.progress.kingRewardClaimed, 4.6);
      setM(this.questMarkers.jarl, !this.progress.jarlQuestAccepted && !this.progress.jarlRewardClaimed && !peaceDone, iceDone && !this.progress.jarlRewardClaimed, 4.6);
      setM(this.questMarkers.emperor, !this.progress.emperorQuestAccepted && !this.progress.emperorRewardClaimed && !peaceDone, goldDone && !this.progress.emperorRewardClaimed, 4.6);
      if (this.questMarkers.scientist) setM(this.questMarkers.scientist, !shipDone && (this.progress.shipStep || 0) === 1, !shipDone && this.progress.shipStep === 4, 4.2);
      if (this.questMarkers.askeladd) setM(this.questMarkers.askeladd, !shipDone && this.progress.shipStep === 2, !shipDone && this.progress.shipStep === 3 && !!this.progress.askeladdMateDefeated, 4.6);
      if (this.questMarkers.advisor) {
        const advVis = Boolean(this.demonAdvisor?.root.visible) && !peaceDone;
        setM(this.questMarkers.advisor, advVis && this.progress.peaceStep === 2, advVis && this.progress.peaceStep === 3, 4.2);
      }
      // Hide legacy built-in NPC diamond/exclamation markers once their quest is completed!
      if (this.hermit?.questMarker) this.hermit.questMarker.visible = hermitHasExcl || hermitHasTurn;
      if (this.seraphim?.questMarker) this.seraphim.questMarker.visible = !this.progress.priestDefeated && (this.storyIndex || 0) < 4;
      if (this.zlata?.questMarker) this.zlata.questMarker.visible = !this.progress.zlataDone && (this.storyIndex || 0) < 3;
    }

    // Update Aion-style Quest Link 3D Beacon & auto-arrival stop
    if (this.questLinkBeacon && this.questLinkBeacon.group.visible) {
      this.questLinkBeacon.timer -= dt;
      this.questLinkBeacon.ring.rotation.z = this.elapsed * 2.2;
      const pulse = 1.0 + Math.sin(this.elapsed * 5.0) * 0.14;
      this.questLinkBeacon.ring.scale.set(pulse, pulse, 1);
      if (this.routeTarget) {
        const dLink = Math.hypot(this.routeTarget.x - this.player.pos.x, this.routeTarget.z - this.player.pos.z);
        if (this.autoRun && dLink > 4.2) {
          // Gently steer camera toward quest link target while auto-running
          const dx = this.routeTarget.x - this.player.pos.x;
          const dz = this.routeTarget.z - this.player.pos.z;
          const wantYaw = Math.atan2(-dx, -dz);
          const diff = Math.atan2(Math.sin(wantYaw - this.camYaw), Math.cos(wantYaw - this.camYaw));
          this.targetCamYaw = this.camYaw + diff * 0.25;
        }
        if (dLink <= 4.2) {
          this.autoRun = false;
          this.questLinkBeacon.group.visible = false;
          document.getElementById('quest-link-btn')?.classList.remove('active-link');
        }
      }
      if (this.questLinkBeacon.timer <= 0) {
        this.questLinkBeacon.group.visible = false;
        document.getElementById('quest-link-btn')?.classList.remove('active-link');
      }
    }
    if (!this.autoRun) {
      document.getElementById('quest-link-btn')?.classList.remove('active-link');
    }
    const mEl = document.getElementById('mana-count');
    if (mEl) mEl.textContent = `💧 ${Math.floor(this.player.mana || 0)}/${this.player.maxMana || 100}`;
    const mpEl = document.getElementById('mana-pot-count');
    if (mpEl) mpEl.textContent = String(this.player.manaPotions || 0);
    const abPill = document.getElementById('antiburn-pill');
    if (abPill) {
      const t = this.player.antiBurnTimer || 0;
      abPill.classList.toggle('hidden', t <= 0);
      if (t > 0) {
        const m = Math.floor(t / 60);
        const s = Math.floor(t % 60).toString().padStart(2, '0');
        abPill.textContent = `🧊 ${m}:${s}`;
      }
    }
    const blkPill = document.getElementById('block-shield-pill');
    if (blkPill) {
      blkPill.classList.toggle('hidden', !this.player.infusedArm);
      if (this.player.infusedArm) {
        blkPill.textContent = `🛡️ Блок ${Math.round(this.player.blockShield || 0)}/200`;
      }
    }
    const foodPill = document.getElementById('food-buff-pill');
    if (foodPill) {
      const fb = this.player.activeFoodBuff;
      foodPill.classList.toggle('hidden', !fb || fb.remaining <= 0);
      if (fb && fb.remaining > 0) {
        const m = Math.floor(fb.remaining / 60);
        const s = Math.floor(fb.remaining % 60).toString().padStart(2, '0');
        foodPill.textContent = `${fb.icon} ${m}:${s}`;
        foodPill.title = `${fb.name} (${m}:${s})`;
      }
    }
    const cWidget = document.getElementById('combo-widget');
    if (cWidget) {
      cWidget.classList.toggle('hidden', (this.comboCount || 0) < 2);
      if ((this.comboCount || 0) >= 2) {
        document.getElementById('combo-time').style.transform = 'scaleX(' + Math.max(0,this.comboTimer / 4.5) + ')';
        document.getElementById('combo-count').textContent = `${this.battle.rank} · ${this.comboCount}x`;
        document.getElementById('combo-bonus').textContent = `КОМБО · +${Math.min(40, this.comboCount * 2)}% УРОНА`;
      }
    }
    const rSlot = document.getElementById('ranged-slot');
    if (rSlot) {
      const cdEl = rSlot.querySelector('.skill-cd');
      if (cdEl) {
        cdEl.classList.toggle('active', (this.player.rangedCooldown || 0) > 0);
        cdEl.textContent = (this.player.rangedCooldown || 0) > 0 ? this.player.rangedCooldown.toFixed(1) : '';
      }
    }

    if (!this.nextRadar || this.elapsed >= this.nextRadar) {
      this.drawMinimap();
      this.nextRadar = this.elapsed + 1/24;
    }
  }

  drawMinimap() {
    const ctx = this.ui.minimapCtx;
    const s = 160, half = s / 2, scale = 1.9;
    ctx.clearRect(0, 0, s, s);
    const glow = ctx.createRadialGradient(80,80,2,80,80,80);
    glow.addColorStop(0,'#274441');
    glow.addColorStop(1,'#0c1820');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(245, 200, 105, 0.14)';
    [30, 60].forEach((r) => { ctx.beginPath(); ctx.arc(half, half, r, 0, Math.PI * 2); ctx.stroke(); });

    ctx.save();
    ctx.translate(half,half);
    ctx.rotate(-this.camYaw);
    ctx.fillStyle = '#82e4de29';
    ctx.beginPath(); ctx.moveTo(0,0); ctx.arc(0,0,74,-2.14,-1); ctx.fill();
    ctx.restore();
    const drawDot = (wx, wz, color, r, label = '') => {
      const x = half + (wx - this.player.pos.x) * scale;
      const y = half + (wz - this.player.pos.z) * scale;
      if (Math.hypot(x - half, y - half) > half - 5) return;
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      if (label) { ctx.fillStyle = '#fff'; ctx.font = 'bold 10px sans-serif'; ctx.fillText(label, x - 4, y - 6); }
    };

    if (!this.activeDungeon) {
      for (const site of FRONTIER) drawDot(site.x, site.z, "#ffcb65", 5, "◆");
      for (const dp of this.world.dungeonPortals || []) if (dp.ring.parent.visible) drawDot(dp.pos.x, dp.pos.z, dp.boss.isDragon ? '#ff3300' : '#d946ef', 5.5, dp.boss.isDragon ? '🐉' : '🌀');
      for (const c of this.world.chests) {
        if (!c.opened) drawDot(c.pos.x, c.pos.z, '#ff962e', 3.5, '◆');
      }
      drawDot(this.hermit.root.position.x, this.hermit.root.position.z, '#ffd740', 4.5, '!');
      drawDot(this.seraphim.root.position.x, this.seraphim.root.position.z, '#ffe680', 4.5, '🔥');
      drawDot(this.blacksmith.root.position.x, this.blacksmith.root.position.z, '#ff9f43', 4.5, '⚒');
      drawDot(this.king.root.position.x, this.king.root.position.z, '#ffd740', 5.0, '👑');
      if (!this.progress.spiritResolved) drawDot(this.spirit.root.position.x, this.spirit.root.position.z, '#5ce6ff', 4.5, '💧');
    }
    this.enemies.forEach((e) => { if (e.alive) drawDot(e.pos.x, e.pos.z, e.isBoss ? '#ff2e1f' : e.isElite ? '#b866ff' : '#ff6b4a', e.isBoss ? 6 : e.isElite ? 5 : 3.0, e.isBoss ? '☠' : e.isElite ? '⚔' : ''); });

    const event=this.worldEventSys.visibleEvent();
    if (event) {
      const dx=(event.pos.x-this.player.pos.x)*scale, dz=(event.pos.z-this.player.pos.z)*scale;
      const k=Math.min(1,68/Math.max(1,Math.hypot(dx,dz)));
      ctx.save();
      ctx.translate(half+dx*k,half+dz*k);
      ctx.rotate(Math.PI/4);
      ctx.fillStyle='#ffb643';
      ctx.strokeStyle='#301b09';
      ctx.lineWidth=2;
      ctx.fillRect(-5,-5,10,10);
      ctx.strokeRect(-5,-5,10,10);
      ctx.restore();
    }
    if (this.routeTarget) {
      const dx = (this.routeTarget.x-this.player.pos.x)*scale;
      const dz = (this.routeTarget.z-this.player.pos.z)*scale;
      const length = Math.hypot(dx,dz);
      if (length > 12) {
        ctx.save();
        ctx.translate(half,half);
        ctx.rotate(Math.atan2(dz,dx));
        ctx.strokeStyle = '#7cf4e4';
        ctx.setLineDash([3,4]);
        ctx.beginPath(); ctx.moveTo(9,0); ctx.lineTo(Math.min(length,69),0); ctx.stroke();
        ctx.translate(Math.min(length,69),0);
        ctx.setLineDash([]);
        ctx.fillStyle = '#143a41';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(6,0); ctx.lineTo(-4,-4); ctx.lineTo(-4,4); ctx.closePath();
        ctx.fill(); ctx.stroke(); ctx.restore();
      }
    }
    ctx.save(); ctx.translate(half, half); ctx.rotate(-this.player.yaw + Math.PI);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(4.5, 5); ctx.lineTo(-4.5, 5); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  createSkyRaiderModel() {
    return createEnemyModel('imp', this.models, 'imp');
  }

  getGroundHeightAt(x, z) {
    return getTerrainHeight(x, z);
  }

  renderFrame() {
    const quality=this.settingsSys.settings.quality;
    this.selectLights(this.camera,quality);
    const shadow=this.renderer.shadowMap;
    if(shadow.enabled){
      const now=performance.now();
      if(!this.shadowAt||now-this.shadowAt>65||this.shadowPos.distanceToSquared(this.player.pos)>9){
        shadow.needsUpdate=true;
        this.shadowAt=now;
        (this.shadowPos??=new THREE.Vector3()).copy(this.player.pos);
      }
    }
    const high=quality==='high';
    this.mirror.update(this,high);
    this.scattering.enabled=high&&shadow.enabled&&!this.activeDungeon&&this.world.skyUniforms.daylight.value>.06;
    this.colorGrade.uniforms.uDay.value=this.activeDungeon ? .35 : this.world.skyUniforms.daylight.value;
    if(high)this.composer.render();
    else this.renderer.render(this.scene,this.camera);
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    if(document.hidden||this.platformPaused)return;
    const menu=!this.started&&!this.introCutscene?.active;
    if(menu){gameplay(false);return;}
    const hidden=!this.started || this.modalOpen || this.ui.hud.classList.contains('hidden') ||
      !!this.storyCutscenes?.active || !!this.shipCutscene?.active;
    gameplay(!hidden&&!this.player.dead);
    document.body.classList.toggle('quiet-screen',hidden);
    if (hidden && this.ui.hud.classList.contains('expanded')) {
      this.ui.hud.classList.remove('expanded');
      document.getElementById('field-menu').setAttribute('aria-expanded','false');
    }
    const realSeconds=this.clock.getDelta();
    if(this.started&&!this.modalOpen&&!this.player.dead){
      if(!hidden)this.metrics?.tick(realSeconds);
      this.stats.playSeconds=(this.stats.playSeconds||0)+realSeconds;
      if(this.activeDungeon&&!this.activeDungeon.cleared)this.activeDungeon.seconds+=realSeconds;
    }
    let dt = Math.min(0.05, realSeconds);
    if (this.lootJuiceSys && this.lootJuiceSys.hitstopTimer > 0) {
      this.lootJuiceSys.hitstopTimer -= dt;
      dt *= 0.12;
    } else if (this.denseSys && this.denseSys.slowMoTimer > 0) {
      this.denseSys.slowMoTimer -= dt;
      dt *= 0.25;
    }
    if (this.modalOpen) {
      this.pantheon?.frame(dt);
      this.life?.renderRoom();
      this.chargeStart=this.pendingCast=null;
      this.autoRun = false;
      this.keys = {};
      this.isOrbiting = false;
      if (document.pointerLockElement) document.exitPointerLock();
      return;
    }
    this.elapsed += dt;
    if (this.activeDungeon) {
      tickTrial(this,dt);
      this.activeDungeon.animated.forEach((fn) => fn(this.elapsed));
    } else {
      this.world.animatedProps.forEach((fn) => fn(this.elapsed));
    }

    for(const npc of [this.merchantSavva,this.malgorSpy,this.apprenticeLuka,this.demonAdvisor]){
      if(npc?.root.visible&&npc.root.position.distanceToSquared(this.player.pos)<6400)npc.mixer.update(dt);
    }
    if (this.hermit.mixer) this.hermit.mixer.update(dt);
    if (this.seraphim.mixer) this.seraphim.mixer.update(dt);
    if (this.blacksmith.mixer) this.blacksmith.mixer.update(dt);
    if (this.yaropolk.mixer) this.yaropolk.mixer.update(dt);
    if (this.zlata.mixer) this.zlata.mixer.update(dt);
    if (this.king.mixer) this.king.mixer.update(dt);
    this.king.crown.rotation.y = this.elapsed * 1.8;

    // Animate strolling Royal Castle Citizens along the streets!
    (this.villagers || []).forEach((v) => {
      if (v.model.mixer && v.pos.distanceToSquared(this.player.pos)<6400) v.model.mixer.update(dt);
      if (v.nightRest) v.dir=-1;
      const target = v.dir === 1 ? v.end : v.start;
      const d = v.pos.distanceTo(target);
      if (d > 0.6) {
        const moveDir = target.clone().sub(v.pos).setY(0).normalize();
        v.pos.addScaledVector(moveDir, v.speed * dt);
        v.pos.y = getTerrainHeight(v.pos.x, v.pos.z);
        v.model.root.position.copy(v.pos);
        v.model.root.rotation.y = Math.atan2(moveDir.x, moveDir.z);
        v.model.playAnim('Running_A', 0.2);
      } else if (!v.nightRest && v.start.distanceTo(v.end) > 1.0) {
        v.dir *= -1;
      } else {
        v.model.playAnim('Idle', 0.2);
      }
    });
    this.blacksmith.forgeMarker.rotation.y = this.elapsed * 2.2;
    this.yaropolk.forgeMarker.rotation.y = this.elapsed * 2.0;
    this.hermit.questMarker.rotation.y = this.elapsed * 1.6;
    this.seraphim.questMarker.rotation.y = this.elapsed * 1.6;
    this.zlata.questMarker.rotation.y = this.elapsed * 1.6;
    if (this.spirit.root.visible) {
      this.spirit.core.position.y = 2.2 + Math.sin(this.elapsed * 2.5) * 0.22;
      this.spirit.chains.rotation.z = -this.elapsed * 1.1;
    }

    if (this.visionDelay > 0 && (this.visionDelay -= dt) <= 0) {
      this.openDialogue('devil_vision');
      return;
    }
    if (this.shipCutscene && this.shipCutscene.active) {
      this.shipCutscene.update(dt, this.elapsed);
      this.renderFrame();
      return;
    }
    if (this.introCutscene && this.introCutscene.active) {
      this.introCutscene.update(dt, this.elapsed);
      if (this.hero.mixer) this.hero.mixer.update(dt);
      this.renderFrame();
      return;
    }
    if (!this.wingFlightSys?.flying) {
      this.updatePlayer(dt);
    }
    if (this.modalOpen) return;
    if(this.started&&!this.player.dead)this.life.update(dt);
    if(this.modalOpen)return;
    if (!this.activeDungeon) this.world.follow(this.player.pos,this.settingsSys.settings.quality);
    this.pantheon.update();
    if(this.started&&!this.player.dead){this.order.update(dt);this.letters.update();this.guildSites.update()}
    const enemyDt=this.focusUntil>this.elapsed ? dt*.45 : dt;
    tickArena(this,enemyDt);
    if (this.modalOpen) return;
    chestTrace(this);
    if(!this.player.dead)this.fields.update(enemyDt);
    if(!this.modalOpen&&!this.player.dead)this.hollows.tick(enemyDt);
    if(this.modalOpen)return;
    this.updateEnemies(enemyDt);
    this.updateTelegraphsAndVFX(enemyDt,dt);
    if (this.started && !this.modalOpen) {
      this.worldEventSys?.update(dt);
      this.combatSpecSys?.update(dt);
      this.combatUiSys?.update(dt, this.elapsed);
      this.minimapSys?.update();
      this.gatherableSystem?.update(dt, this.elapsed);
      this.lootJuiceSys?.update(dt, this.elapsed);
      this.companionBountySys?.update(dt, this.elapsed);
      this.wingFlightSys?.update(dt, this.elapsed);
      this.atmosphereSys?.update(dt, this.elapsed);
      this.epicVfxSys?.update(dt);
      this.sagaSys?.update(dt, this.elapsed);
      this.questChainSys?.update();
      this.twistsSys?.update(dt);
      this.denseSys?.update(dt, this.elapsed);
      this.openingHookSys?.update(dt, this.elapsed);
      this.endgameSys?.update(dt);
      this.storyCutscenes?.update(dt, this.elapsed);
      this.archangelGod?.animate(this.elapsed);
      // Periodic Boss AoE Ground Telegraph for active bosses/dragons in combat!
      this._bossAoeTimer = (this._bossAoeTimer || 0) + dt;
      if (this._bossAoeTimer >= 4.2) {
        this._bossAoeTimer = 0;
        const boss = this.enemies.find((e) => e.alive && (e.isBoss || e.isDragon) && e.pos.distanceTo(this.player.pos) < 22);
        if (boss) {
          this.combatUiSys?.spawnAoETelegraph(this.player.pos.clone(), boss.isDragon ? 6.2 : 5.2, 1.5, Math.round((boss.damage || 35) * 0.85), boss.name);
          if (boss.isDragon) sound.playDragonRoar();
        }
      }
      // Procedural Footsteps SFX when moving
      const moving = this.keys.KeyW || this.keys.KeyS || this.keys.KeyA || this.keys.KeyD || this.autoRun;
      if (moving && !this.player.mounted && !this.player.dead) {
        this._stepSfxTimer = (this._stepSfxTimer || 0) + dt;
        if (this._stepSfxTimer >= 0.36) {
          this._stepSfxTimer = 0;
          const surf = this.player.pos.z < -560 ? 'hell' : (this.player.pos.x < -250 ? 'snow' : (this.activeDungeon ? 'stone' : 'grass'));
          sound.playFootstep(surf);
        }
      }
    }
    if(this.started&&!this.modalOpen)this.battle.tick(dt);
    this.updateCamera(dt);
    const previousHour=this.world.weather.hour;
    this.world.weather.update(this.player.pos, this.started ? dt : 0, this.elapsed,
      !!this.activeDungeon, this.zoneMood, this.renderer.domElement.height);
    restock(this,previousHour,this.world.weather.hour);
    this.bloomPass.strength = this.world.weather.bloom;
    this.updateHUD();
    this.renderFrame();
  }
}
