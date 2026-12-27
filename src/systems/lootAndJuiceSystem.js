import * as THREE from 'three';
import { sound } from '../engine/audio.js';

/**
 * LootAndJuiceSystem (v0.29)
 * - Diablo/WoW-style 3D Glowing Loot Beams (common/rare/epic/legendary) on enemy & boss kills
 * - Hitstop (40ms impact pause) + Giant Golden "💥 КРИТ!" & finisher spark bursts
 * - Equipment Stat Comparison Helper (+24 Урона ▲ / -5% Защиты ▼) for Inventory [I]
 */
const RARITY_COLORS = {
  common: 0xe2e8f0,
  rare: 0x38bdf8,
  epic: 0xfbbf24,
  legendary: 0xf97316
};

export class LootAndJuiceSystem {
  constructor(game) {
    this.game = game;
    this.drops = [];
    this.hitstopTimer = 0;
  }

  /**
   * Spawn a physical 3D glowing loot orb + tall vertical rarity pillar
   */
  spawnLootDrop(pos, { gold = 20, shards = 0, label = '', rarity = 'rare' } = {}) {
    const scene = this.game.scene;
    if (!scene || !pos) return;
    const col = RARITY_COLORS[rarity] || RARITY_COLORS.rare;
    const group = new THREE.Group();
    const ox = (Math.random() - 0.5) * 2.4;
    const oz = (Math.random() - 0.5) * 2.4;
    const groundY = pos.y || 0;
    group.position.set(pos.x + ox, groundY + 0.5, pos.z + oz);

    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(rarity === 'legendary' ? 0.45 : 0.32, 0),
      new THREE.MeshBasicMaterial({ color: col })
    );
    const beamH = rarity === 'legendary' ? 11.5 : rarity === 'epic' ? 8.5 : 5.5;
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.28, beamH, 10, 1, true),
      new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: rarity === 'legendary' ? 0.55 : 0.36,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    beam.position.y = beamH / 2;

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.65, 20),
      new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -0.35;

    group.add(orb, beam, ring);
    scene.add(group);

    this.drops.push({
      group,
      orb,
      beam,
      pos: group.position.clone(),
      groundY,
      vy: 6.5,
      gold,
      shards,
      label,
      rarity,
      col,
      age: 0
    });
  }

  /**
   * 40ms Hitstop + Giant Golden Crit / Finisher Juice
   */
  triggerCritJuice(pos, damage, isKill = false) {
    this.hitstopTimer = Math.max(this.hitstopTimer,isKill ? 0.075 : 0.038);
    if (this.game.cameraShake !== false) {
      this.game.shakeTimer = Math.max(this.game.shakeTimer || 0, isKill ? 0.28 : 0.14);
    }
    if (pos) {
      const topPos = pos.clone().add(new THREE.Vector3(0, 2.7, 0));
      if(isKill&&(!this.nextMark||this.game.elapsed>=this.nextMark)){
        this.game.spawnFloatingText?.(topPos,'✦ Победа','crit');
        this.nextMark=this.game.elapsed+.38;
      }
      this.game.spawnBurst?.(pos.clone().add(new THREE.Vector3(0, 1.4, 0)), isKill ? 0xffaa00 : 0xffe466, isKill ? 28 : 16);
    }
  }

  /**
   * Format green/red diff badges comparing candidate item against currently equipped item
   */
  formatGearDiffHtml(item, equippedItem) {
    if (!item || !equippedItem || item.id === equippedItem.id) return '';
    const stats = [
      ['damage', 'Урон', ''],
      ['maxHp', 'HP', ''],
      ['defense', 'Броня', '%'],
      ['crit', 'Крит', '%']
    ];
    const parts = [];
    for (const [k, label, suffix] of stats) {
      const a = item[k] || 0;
      const b = equippedItem[k] || 0;
      const diff = k === 'defense' || k === 'crit' ? Math.round((a - b) * 100) : Math.round(a - b);
      if (diff === 0) continue;
      const isUp = diff > 0;
      const color = isUp ? '#4ade80' : '#f87171';
      const arrow = isUp ? '▲' : '▼';
      const sign = isUp ? '+' : '';
      parts.push(`<span style="color:${color};font-weight:700;margin-right:8px">${sign}${diff}${suffix} ${label} ${arrow}</span>`);
    }
    return parts.length ? `<div style="margin-top:4px;font-size:11.5px">${parts.join('')}</div>` : '';
  }

  update(dt, time) {
    const p = this.game.player?.pos;
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.age += dt;
      // Bounce physics on spawn
      if (d.group.position.y > d.groundY + 0.5 || d.vy > 0) {
        d.vy -= 18 * dt;
        d.group.position.y += d.vy * dt;
        if (d.group.position.y <= d.groundY + 0.5) {
          d.group.position.y = d.groundY + 0.5;
          d.vy = 0;
        }
      }
      d.orb.rotation.y = time * 2.6;
      d.beam.material.opacity = (d.rarity === 'legendary' ? 0.48 : 0.30) + Math.sin(time * 4.5 + i) * 0.1;

      // Auto-pickup when hero walks near (3.8m)
      if (p && d.age > 0.35 && Math.hypot(p.x - d.group.position.x, p.z - d.group.position.z) < 3.8) {
        if (d.gold > 0) this.game.player.gold = (this.game.player.gold || 0) + d.gold;
        if (d.shards > 0) this.game.player.shards = (this.game.player.shards || 0) + d.shards;
        sound.playCoinClink();
        this.game.spawnBurst?.(d.group.position.clone(), d.col, 14);
        const parts = [];
        if (d.gold > 0) parts.push(`+${d.gold} 🪙`);
        if (d.shards > 0) parts.push(`+${d.shards} 💎`);
        if (d.label) parts.push(d.label);
        if (parts.length) {
          this.game.spawnFloatingText?.(d.group.position.clone().add(new THREE.Vector3(0, 1.4, 0)), `✨ ${parts.join(' · ')}`, 'heal');
        }
        this.game.scene.remove(d.group);
        this.drops.splice(i, 1);
        continue;
      }

      if (d.age > 90) {
        this.game.scene.remove(d.group);
        this.drops.splice(i, 1);
      }
    }
  }
}
