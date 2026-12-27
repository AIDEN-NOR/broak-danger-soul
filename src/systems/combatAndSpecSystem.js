// Broak Danger Soul — CombatAndSpecSystem (#5, #6, #7, #11):
// 6 Character Specializations, 4 Elemental Combo Reactions, 4-Piece Armor Sets,
// Dragon Form [U], Fiery Dash Trail & Visual Moral Corruption!
import * as THREE from 'three';
import { SPECIALIZATIONS, ELEMENTAL_COMBOS, ARMOR_SETS } from '../data/rpgSystemsData.js';
import { sound } from '../engine/audio.js';

export class CombatAndSpecSystem {
  constructor(game) {
    this.game = game;
    this.dragonFormTimer = 0;
    this.dragonFormCooldown = 0;
  }

  getSpecBonus() {
    const specId = this.game.player.specialization;
    return specId && SPECIALIZATIONS[specId] ? SPECIALIZATIONS[specId].bonus : {};
  }

  // Compute total stats from unlocked 4-piece Armor Sets (Helmet/Chest/Gloves/Boots)
  getSetBonuses() {
    const owned = new Set(this.game.player.setPieces || []);
    const res = { damage: 0, maxHp: 0, defense: 0, crit: 0, speed: 0, cdr: 0, fireTrail: false, hasFullDragonSet: false, hasFullFrostSet: false };
    Object.values(ARMOR_SETS).forEach((setDef) => {
      let count = 0;
      for (const p of setDef.pieces) {
        if (owned.has(p.id)) {
          count += 1;
          const st = p.stats || {};
          if (st.damage) res.damage += st.damage;
          if (st.maxHp) res.maxHp += st.maxHp;
          if (st.defense) res.defense += st.defense;
          if (st.crit) res.crit += st.crit;
          if (st.speed) res.speed += st.speed;
          if (st.cdr) res.cdr += st.cdr;
          if (st.fireTrail) res.fireTrail = true;
        }
      }
      if (count >= 4) {
        if (setDef.id === 'ancient_dragon') res.hasFullDragonSet = true;
        if (setDef.id === 'frost_jarl') { res.hasFullFrostSet = true; res.crit += 0.25; }
      }
    });
    if (this.dragonFormTimer > 0) {
      res.damage += 90;
      res.speed += 3.2;
      res.defense += 0.25;
    }
    return res;
  }

  // Apply element tag to enemy and detonate any matching Elemental Combo!
  applyElement(enemy, element, baseDamage) {
    if (!enemy || !enemy.alive || !element) return;
    const g = this.game;
    const prev = enemy.lastElement;
    const now = g.elapsed;

    if (prev && prev !== element && (now - (enemy.lastElementTime || 0)) <= 7.0) {
      const combo = ELEMENTAL_COMBOS.find(
        (c) => (c.elements[0] === prev && c.elements[1] === element) || (c.elements[1] === prev && c.elements[0] === element)
      );
      if (combo) {
        enemy.lastElement = null;
        const comboDmg = Math.round(baseDamage * combo.mult);
        g.battle?.art.reaction(enemy.pos,combo);
        if(combo.id==='bloodburst')g.player.hp=Math.min(g.player.maxHp,g.player.hp+Math.ceil(comboDmg*.18));
        sound.playRiftBurst();
        g.spawnShockwave(enemy.pos, combo.aoeRadius, combo.color);
        g.spawnBurst(enemy.pos.clone().add(new THREE.Vector3(0, 2.0, 0)), combo.color, 36);
        g.spawnFloatingText(enemy.pos.clone().add(new THREE.Vector3(0, 3.6, 0)), combo.name, 'crit');
        g.enemies.forEach((e) => {
          if (e.alive && e.pos.distanceTo(enemy.pos) <= combo.aoeRadius) {
            if(combo.id==='blackfire')e.shieldDown=g.elapsed+5;
            if(!g.modalOpen)g.damageEnemy(e, comboDmg, true, 'reaction');
            if (!e.isBoss && combo.stun) e.stunTimer = Math.max(e.stunTimer, combo.stun);
          }
        });
        g.stats = g.stats || {};
        g.stats.elementalCombos = (g.stats.elementalCombos || 0) + 1;
        return;
      }
    }
    enemy.lastElement = element;
    enemy.lastElementTime = now;
    g.battle?.art.status(enemy,element);
  }

  // Activate Temporary Dragon Form [U] when wearing full 4/4 Ancient Dragon Set!
  activateDragonForm() {
    const g = this.game;
    const sets = this.getSetBonuses();
    if (!sets.hasFullDragonSet && g.player.specialization !== 'dragon_heir') {
      return g.showBanner('🐉 Соберите полный комплект Древнего Дракона (4/4) или выберите специализацию «Наследник Дракона» для Облика Дракона [U]!');
    }
    if (this.dragonFormCooldown > 0) {
      return g.showBanner(`🐉 Облик Дракона перезаряжается (${this.dragonFormCooldown.toFixed(1)}с)!`);
    }
    this.dragonFormTimer = 15.0;
    this.dragonFormCooldown = 35.0;
    g.player.wingsTimer = Math.max(g.player.wingsTimer, 15.0);
    g.shakeTimer = g.settingsSys?.settings.cameraShake ? 0.45 : 0;
    sound.playBossRoar();
    g.spawnShockwave(g.player.pos, 9.5, 0xff4500);
    g.spawnBurst(g.player.pos.clone().add(new THREE.Vector3(0, 2.0, 0)), 0xff5a1f, 55);
    // Breath of Fire burst on activation
    const dmg = Math.round(140 + g.getHeroStats().bonusDamage * 1.4);
    g.enemies.forEach((e) => {
      if (e.alive && e.pos.distanceTo(g.player.pos) <= 10.0) {
        g.damageEnemy(e, dmg, true, 'fire');
        this.applyElement(e, 'fire', dmg);
      }
    });
    g.showBanner('🐉🔥 ОБЛИК ДРЕВНЕГО ДРАКОНА [U]! (+90 урона, +25% защиты, огненное пламя на 15с!)');
  }

  // Fiery Dash Trail when wearing Dragon Boots
  onHeroDash() {
    const g = this.game;
    if (!this.getSetBonuses().fireTrail) return;
    g.spawnShockwave(g.player.pos, 4.5, 0xff5a1f);
    g.spawnBurst(g.player.pos.clone().add(new THREE.Vector3(0, 0.8, 0)), 0xff6a1f, 20);
    g.enemies.forEach((e) => {
      if (e.alive && e.pos.distanceTo(g.player.pos) <= 4.8) {
        g.damageEnemy(e, 45 + Math.round(g.getHeroStats().bonusDamage * 0.5), false, 'fire');
        this.applyElement(e, 'fire', 45);
      }
    });
  }

  update(dt) {
    if (this.dragonFormTimer > 0) this.dragonFormTimer = Math.max(0, this.dragonFormTimer - dt);
    if (this.dragonFormCooldown > 0) this.dragonFormCooldown = Math.max(0, this.dragonFormCooldown - dt);

    // Visual Moral Corruption: using Dark Entity / Dark Path intensifies fiery glow on hero
    const g = this.game;
    if (g.hero && g.hero.darkEntityLight) {
      const darkUses = g.stats?.darkPowerUses || 0;
      if (this.dragonFormTimer > 0) {
        g.hero.darkEntityLight.color.setHex(0xff5500);
        g.hero.darkEntityLight.intensity = 7.5;
      } else if (darkUses >= 3 || g.player.moralPath === 'dark') {
        g.hero.darkEntityLight.color.setHex(0xff1e4d);
        g.hero.darkEntityLight.intensity = Math.max(g.hero.darkEntityLight.intensity, Math.min(4.5, 1.2 + darkUses * 0.4));
      }
    }
  }
}
