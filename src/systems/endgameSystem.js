// Broak Danger Soul — EndgameSystem (#7, #10, #11):
// Infinite Trial Tower, Boss Arena + Secret 11th Boss, Heroic Dungeons,
// Hero's Own Fortress (Tier 1..5), New Game+ (NG+) & 4 Story Endings Evaluator!
import * as THREE from 'three';
import { ENDINGS } from '../data/rpgSystemsData.js';
import { createEnemyModel } from '../entities/models.js';
import { sound } from '../engine/audio.js';

export class EndgameSystem {
  constructor(game) {
    this.game = game;
    this.towerActive = false;
    this.towerFloor = 0;
  }

  // Evaluate which of the 4 Endings the player achieved!
  getUnlockedEnding() {
    const g = this.game;
    if (g.player.pagesCount >= 50 && g.player.hasBibleCover && g.progress.devilDefeated && g.progress.soulRestored) {
      return ENDINGS.find((e) => e.id === 'true_ending');
    }
    if (g.player.moralPath === 'dark' || (g.stats?.darkPowerUses || 0) >= 5) {
      return ENDINGS.find((e) => e.id === 'new_devil');
    }
    if (g.player.moralPath === 'light' && g.progress.soulRestored) {
      return ENDINGS.find((e) => e.id === 'ascension');
    }
    return ENDINGS.find((e) => e.id === 'balance');
  }

  // Upgrade Hero's Own Fortress (Level 0 -> 5: permanent stat aura + gold/shards income!)
  upgradeFortress() {
    const g = this.game;
    const lvl = g.progress.fortressLevel || 0;
    if (lvl >= 5) return g.showBanner('🏰 Твоя Крепость Героя уже отстроена до максимума (Ур. 5)!');
    const costGold = 250 + lvl * 220;
    if (g.player.gold < costGold) return g.showBanner(`🪙 Для улучшения Крепости до Ур.${lvl + 1} нужно ${costGold} золота!`);
    g.player.gold -= costGold;
    g.progress.fortressLevel = lvl + 1;
    g.player.shards = (g.player.shards || 0) + 2;
    g.getHeroStats();
    sound.playQuestComplete();
    g.showBanner(`🏰 Крепость Героя улучшена до Ур.${lvl + 1}! (+${(lvl + 1) * 15} урона, +${(lvl + 1) * 80} HP, +2 Осколка 💎!)`);
    g.saveGame();
  }

  challengeLock() {
    const g=this.game;
    if (g.activeDungeon) return 'Испытания доступны только в открытом мире. Сначала выйдите из подземелья.';
    if (g.airshipFlight || g.shipCutscene?.active || g.player.dead) return 'Сейчас нельзя начать испытание.';
    if (g.enemies.some(e=>e.alive && (e.isTowerEnemy || e.isSecret11thBoss)))
      return 'Сначала завершите текущее испытание.';
    return '';
  }

  // Start or continue Infinite Trial Tower (Floors 1..∞!)
  startTowerFloor(floorNum = null) {
    const g = this.game;
    const lock=this.challengeLock();
    if (lock) return g.showBanner(lock);
    const nextFloor = floorNum || ((g.progress.towerBestFloor || 0) + 1);
    this.towerActive = true;
    this.towerFloor = nextFloor;

    const p = g.player.pos.clone();
    const ang = Math.random() * Math.PI * 2;
    const spawnPos = new THREE.Vector3(p.x + Math.cos(ang) * 10, p.y, p.z + Math.sin(ang) * 10);
    const isBossFloor = nextFloor % 3 === 0;
    const key = isBossFloor ? (nextFloor % 6 === 0 ? 'dragon_boss' : 'devil_boss') : 'elite_knight';
    const model = createEnemyModel(key, g.models, key);
    model.root.position.copy(spawnPos);
    g.scene.add(model.root);

    const hp = 700 + nextFloor * 480;
    const dmg = 28 + nextFloor * 9;

    g.registerEnemy({
      id: `tower_floor_${nextFloor}`,
      name: `🗼 Башня Испытаний · Этаж ${nextFloor}${isBossFloor ? ' (БОСС)' : ''}`,
      level: 10 + nextFloor * 2,
      maxHp: hp,
      hp,
      damage: dmg,
      speed: 4.9,
      aggroRange: 38,
      attackRange: isBossFloor ? 4.8 : 3.2,
      attackCooldown: 1.45,
      xp: 350 + nextFloor * 140,
      goldMin: 150 + nextFloor * 60,
      goldMax: 220 + nextFloor * 80,
      isBoss: true,
      isTowerEnemy: true,
      towerFloor: nextFloor,
      isDragon: key === 'dragon_boss',
      model,
      pos: spawnPos,
      home: spawnPos.clone(),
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
    g.showBanner(`🗼 БАШНЯ ИСПЫТАНИЙ · ЭТАЖ ${nextFloor} НАЧАТ! Срази Стража Этажа!`);
  }

  // Summon Secret 11th Boss (Первородная Тень Первого Писца) on Boss Arena!
  summonSecret11thBoss() {
    const g = this.game;
    const lock=this.challengeLock();
    if (lock) return g.showBanner(lock);
    const p = g.player.pos.clone().add(new THREE.Vector3(0, 0, -12));
    p.y = g.getGroundY(p.x, p.z);
    const model = createEnemyModel('devil_boss', g.models, 'devil_boss');
    model.meshRoot.scale.setScalar(1.65);
    model.baseScale = 1.65;
    model.root.position.copy(p);
    g.scene.add(model.root);

    g.registerEnemy({
      id: 'secret_archangel_shadow',
      name: '🌌 СЕКРЕТНЫЙ 11-Й БОСС · Первородная Тень Первого Писца',
      level: 35,
      maxHp: 9800,
      hp: 9800,
      damage: 120,
      speed: 5.5,
      aggroRange: 45,
      attackRange: 5.2,
      attackCooldown: 1.35,
      xp: 5000,
      goldMin: 2500,
      goldMax: 3500,
      isBoss: true,
      isSecret11thBoss: true,
      model,
      pos: p,
      home: p.clone(),
      alive: true,
      stunTimer: 0,
      attackTimer: 1.0,
      specialTimer: 3.0,
      casting: null,
      phase: 1,
      hitFlash: 0,
      respawnTimer: 99999
    });
    sound.playBossRoar();
    g.shakeTimer = g.settingsSys?.settings.cameraShake ? 0.7 : 0;
    g.showBanner('🌌 СЕКРЕТНЫЙ 11-Й БОСС ЯВИЛСЯ: ПЕРВОРОДНАЯ ТЕНЬ ПЕРВОГО ПИСЦА!');
  }

  // New Game+ (keeps level, talents, crafting, gear, 50 pages; resets quests & scales world +50%!)
  startNewGamePlus() {
    const g = this.game;
    if (!g.progress.devilDefeated) {
      return g.showBanner('🔒 Новая Игра+ откроется после победы над третьей частью Морвэна у избы!');
    }
    if (!g.saveGame({newCampaign:true})) return false;
    // Do not let visibilitychange or pagehide write the old run over NG+.
    g.started=false;
    window.location.reload();
    return true;
  }
}
