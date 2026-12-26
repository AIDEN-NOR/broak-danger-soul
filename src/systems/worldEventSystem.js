// Broak Danger Soul — WorldEventSystem (#4 & #11):
// 8 Dynamic Random World Events while traveling + Living Settlements (Day/Night NPC routines & reactive chatter)
import * as THREE from 'three';
import { createEnemyModel } from '../entities/models.js';
import { getTerrainHeight } from '../world/worldBuilder.js';
import { sound } from '../engine/audio.js';

import { regionAt } from '../game/journey.js';

const EVENT_SECONDS=140;

export const WORLD_EVENTS = [
  { id: 'caravan_ambush', icon: '🛒', title: 'Нападение разбойников на караван!', type: 'combat', count: 3, enemy: 'wolf', rewardGold: 140, rewardXp: 160 },
  { id: 'demon_siege', icon: '🔥', title: 'Осада деревни демонами!', type: 'combat', count: 3, enemy: 'imp', rewardGold: 160, rewardXp: 190 },
  { id: 'wandering_merchant', icon: '🎒', title: 'Странствующий Торговец Редкостями!', type: 'interact', rewardGold: 0, rewardXp: 80 },
  { id: 'wounded_knight', icon: '🛡️', title: 'Раненый Рыцарь просит о помощи!', type: 'interact', rewardGold: 120, rewardXp: 150 },
  { id: 'werewolf_hunt', icon: '🌕', title: 'Ночная охота оборотней!', type: 'combat', count: 3, enemy: 'wolf_leader', rewardGold: 220, rewardXp: 260 },
  { id: 'rare_world_boss', icon: '☠️', title: 'ПОЯВЛЕНИЕ РЕДКОГО МИРОВОГО БОССА!', type: 'boss', count: 1, enemy: 'elite_knight', rewardGold: 360, rewardXp: 420 },
  { id: 'cursed_village', icon: '🏚️', title: 'Проклятая деревня — освободите её от тьмы!', type: 'combat', count: 3, enemy: 'imp', rewardGold: 210, rewardXp: 240 },
  { id: 'secret_vault', icon: '💎', title: 'Обнаружена Тайная Сокровищница!', type: 'interact', rewardGold: 240, rewardXp: 120 }
];

export class WorldEventSystem {
  constructor(game) {
    this.game = game;
    this.tracker=document.getElementById('event-tracker');
    this.tracker.onclick=()=>this.toggleTracking();
    this.cooldown = 35; // First random event after ~35s of traveling
    this.activeEvent = null;
    this.markerGroup = null;
  }

  visibleEvent() {
    const g=this.game, ev=this.activeEvent;
    if (!ev || g.activeDungeon || g.airshipFlight || g.player.dead) return null;
    const p=g.player.pos;
    return regionAt(p.x,p.z)===regionAt(ev.pos.x,ev.pos.z) ? ev : null;
  }

  toggleTracking() {
    const ev=this.visibleEvent(), g=this.game;
    if (!ev || g.modalOpen) return;
    ev.tracked=!ev.tracked;
    g.autoRun=false;
    g.updateHUD();
    if (ev.tracked) g.faceWaypoint();
  }

  description(ev) {
    const left=Math.max(0,Math.ceil(EVENT_SECONDS-ev.elapsed));
    const time=Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
    const p=this.game.player.pos;
    const meters=Math.round(Math.hypot(ev.pos.x-p.x,ev.pos.z-p.z));
    const progress=ev.type==='interact' ? (p.distanceTo(ev.pos)<7.5 ? 'Рядом' : 'К маяку') :
      'Враги '+ev.enemies.filter(e=>e.alive).length+'/'+ev.count;
    return time+' · '+meters+' м · '+progress;
  }

  updateTracker() {
    const ev=this.visibleEvent(), button=this.tracker;
    button.hidden=!ev;
    if (!ev) {
      if (this.activeEvent) this.activeEvent.tracked=false;
      return null;
    }
    const detail=this.description(ev);
    const key=ev.id+detail+!!ev.tracked;
    if (key!==this.lastDisplay) {
      this.lastDisplay=key;
      button.setAttribute('aria-pressed',String(!!ev.tracked));
      button.classList.toggle('urgent',EVENT_SECONDS-ev.elapsed<=20);
      button.querySelector('strong').textContent=ev.icon+' '+ev.title;
      button.querySelector('span').textContent=detail;
      button.querySelector('small').textContent=ev.tracked?'Снять метку':'На компас';
    }
    return ev.tracked ? ev : null;
  }

  update(dt) {
    const g = this.game;
    const isNight=g.world.weather.isNight;
    for (const v of g.villagers || []) v.nightRest=isNight;
    if (!g.started || g.modalOpen || g.activeDungeon || g.airshipFlight || g.player.pos.y>50) return;

    // 2. Active Event monitoring
    if (this.activeEvent) {
      this.activeEvent.elapsed += dt;
      if (this.markerGroup) {
        this.markerGroup.rotation.y += dt * 1.8;
      }
      if (this.activeEvent.type === 'combat' || this.activeEvent.type === 'boss') {
        const alive = this.activeEvent.enemies.filter((e) => e.alive).length;
        if (alive === 0) {
          this.completeActiveEvent();
        }
      }
      if (this.activeEvent && this.activeEvent.elapsed >= EVENT_SECONDS) {
        this.clearActiveEvent();
      }
      return;
    }

    // 3. Trigger a dynamic random event when traveling outside safe zones
    this.cooldown -= dt;
    if (this.cooldown <= 0) {
      this.cooldown = 75 + Math.random() * 45;
      this.spawnRandomEventNearPlayer();
    }
  }

  spawnRandomEventNearPlayer() {
    const g = this.game;
    if (g.activeDungeon || this.activeEvent || g.airshipFlight) return;
    const pool = g.world.weather.isNight ? WORLD_EVENTS :
      WORLD_EVENTS.filter(e=>e.id!=='werewolf_hunt');
    const def = pool[Math.floor(Math.random() * pool.length)];

    const ang = Math.random() * Math.PI * 2;
    const dist = 24 + Math.random() * 14;
    const ex = g.player.pos.x + Math.cos(ang) * dist;
    const ez = g.player.pos.z + Math.sin(ang) * dist;
    const ey = getTerrainHeight(ex, ez);
    if (ey < 0) return; // Don't spawn in ocean!

    const pos = new THREE.Vector3(ex, ey, ez);

    // Glowing event beacon in 3D world
    const marker = new THREE.Group();
    marker.position.set(ex, ey + 2.8, ez);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.2, 0.14, 8, 28),
      new THREE.MeshBasicMaterial({ color: def.type === 'interact' ? 0x66ffbb : 0xff5a22 })
    );
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.45, 16, 8, 1, true),
      new THREE.MeshBasicMaterial({ color: def.type === 'interact' ? 0x66ffbb : 0xff5a22, transparent: true, opacity: 0.35, side: THREE.DoubleSide })
    );
    beam.position.y = 6;
    marker.add(ring, beam);
    g.scene.add(marker);
    this.markerGroup = marker;

    const spawnedEnemies = [];
    if (def.type === 'combat' || def.type === 'boss') {
      const lvl = Math.max(2, g.player.level);
      for (let i = 0; i < def.count; i++) {
        const a = (i / Math.max(1, def.count)) * Math.PI * 2;
        const mx = ex + Math.cos(a) * 4.5;
        const mz = ez + Math.sin(a) * 4.5;
        const my = getTerrainHeight(mx, mz);
        const model = createEnemyModel(def.enemy, g.models, def.enemy==='wolf_leader' ? 'wolf' : def.enemy);
        if (def.type === 'boss') { model.meshRoot.scale.setScalar(1.85); model.baseScale = 1.85; }
        model.root.position.set(mx, my, mz);
        g.scene.add(model.root);
        const e = {
          id: `we_${def.id}_${i}`,
          name: def.type === 'boss' ? 'Редкий Мировой Босс · Титан Разлома' : `Участник события (${def.icon})`,
          level: lvl + (def.type === 'boss' ? 2 : 0),
          maxHp: Math.round((def.type === 'boss' ? 680 : 120) + lvl * 42),
          hp: Math.round((def.type === 'boss' ? 680 : 120) + lvl * 42),
          damage: Math.round((def.type === 'boss' ? 28 : 14) + lvl * 2.4),
          speed: 4.8,
          aggroRange: 26,
          attackRange: def.type === 'boss' ? 3.8 : 2.7,
          attackCooldown: 1.5,
          xp: def.type === 'boss' ? 260 : 75,
          goldMin: 30,
          goldMax: 55,
          isBoss: def.type === 'boss',
          isElite: def.type !== 'boss',
          model,
          pos: new THREE.Vector3(mx, my, mz),
          home: new THREE.Vector3(mx, my, mz),
          alive: true,
          stunTimer: 0,
          attackTimer: 0.8,
          specialTimer: 4.0,
          casting: null,
          phase: 1,
          hitFlash: 0,
          respawnTimer: 99999
        };
        g.registerEnemy(e);
        spawnedEnemies.push(e);
      }
    }

    this.activeEvent = { ...def, pos, enemies: spawnedEnemies, elapsed: 0 };
    sound.playArchangelWing();
    g.showBanner(`${def.icon} СЛУЧАЙНОЕ СОБЫТИЕ РЯДОМ: ${def.title}`);
  }

  tryInteract() {
    if (!this.activeEvent || this.activeEvent.type !== 'interact') return false;
    const g = this.game;
    if (g.player.pos.distanceTo(this.activeEvent.pos) > 7.5) return false;
    const ev = this.activeEvent;
    if (ev.id === 'wandering_merchant') {
      this.completeActiveEvent();
      g.openShop('Странствующий Торговец Редкостями');
      return true;
    }
    if (ev.id === 'wounded_knight') {
      g.player.potions += 2;
      g.awardReputation?.('rus', 15);
      this.completeActiveEvent();
      return true;
    }
    if (ev.id === 'secret_vault') {
      g.player.shards = (g.player.shards || 0) + 2;
      g.addResource?.('gold_ingot', 2);
      this.completeActiveEvent();
      return true;
    }
    return false;
  }

  getInteractPrompt() {
    if (!this.activeEvent || this.activeEvent.type !== 'interact') return '';
    if (this.game.player.pos.distanceTo(this.activeEvent.pos) < 7.5) {
      return `${this.activeEvent.icon} ${this.activeEvent.title}`;
    }
    return '';
  }

  completeActiveEvent() {
    if (!this.activeEvent) return;
    const g = this.game;
    const ev = this.activeEvent;
    g.player.gold += ev.rewardGold;
    g.gainXp(ev.rewardXp);
    g.stats = g.stats || {};
    g.stats.eventsCompleted = (g.stats.eventsCompleted || 0) + 1;
    sound.playQuestComplete();
    g.showBanner(`✨ СОБЫТИЕ ВЫПОЛНЕНО: ${ev.title} (+${ev.rewardGold} 🪙, +${ev.rewardXp} XP!)`);
    this.clearActiveEvent();
    g.saveGame();
  }

  clearActiveEvent() {
    const g=this.game;
    if (this.activeEvent?.tracked) g.autoRun=false;
    this.tracker.hidden=true;
    const enemies=this.activeEvent?.enemies || [];
    for (const enemy of enemies) {
      enemy.alive=false;
      if (g.selectedTarget===enemy) g.selectedTarget=null;
      g.scene.remove(enemy.model.root);
    }
    if (enemies.length) g.enemies=g.enemies.filter(e=>!enemies.includes(e));
    if (this.markerGroup) {
      this.game.scene.remove(this.markerGroup);
      this.markerGroup = null;
    }
    this.activeEvent = null;
  }

  // Reactive villager greeting based on hero's deeds & reputation!
  getReactiveVillagerText() {
    const g = this.game;
    if (g.progress.devilDefeated) return 'Слава Искоренителю Зла! Города расцветают, а тьма навеки отступила от наших стен!';
    if ((g.progress.peaceStep || 0) >= 5) return 'Спасибо, миротворец! Война остановлена — теперь купцы из Руси и Северограда снова торгуют вместе!';
    if (g.progress.priestDefeated) return 'После освобождения Церкви в Форте снова слышен колокольный звон. Народ почитает тебя!';
    return 'Путник, осторожнее за стенами! Ночью на дорогах рыщут оборотни и разбойники, а в замке ждут помощи!';
  }
}
