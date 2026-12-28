import * as THREE from 'three';

/**
 * GatherableSystem (v0.28)
 * 3D interactive resource nodes across the world so crafting ([P]) feels alive:
 * - Healing Herbs (herb) — Green glowing bushes across Rus' forest & Fort road
 * - Ice Crystals (ice_crystal) — Glowing cyan shards in Severograd & North
 * - Hellfire Ore (hell_ore) — Blazing obsidian-magma veins in Hell & South
 * - Dragon Ember Shards (dragon_shard) — Rare golden-red crystals near dragon lairs
 * Press [E] within 4.2m to harvest -> adds materials + Crafting XP + sparkle FX!
 */
const RESOURCE_DEFS = {
  herb: {
    name: 'Целебный Шалфей',
    icon: '🌿',
    color: 0x2fae7d,
    emissive: 0x0d8f66,
    matKey: 'herbs',
    amount: 2,
    xp: 12,
    respawn: 45
  },
  ice_crystal: {
    name: 'Ледяной Кристалл',
    icon: '❄️',
    color: 0x2f9cc4,
    emissive: 0x086a97,
    matKey: 'iceCrystals',
    amount: 2,
    xp: 18,
    respawn: 55
  },
  hell_ore: {
    name: 'Пепельная Руда',
    icon: '🔥',
    color: 0xd96a24,
    emissive: 0xb5480a,
    matKey: 'hellOre',
    amount: 2,
    xp: 22,
    respawn: 60
  },
  mana_lotus: {
    name: 'Лотос Маны',
    icon: '💧',
    color: 0x6a74e0,
    emissive: 0x3d3fc4,
    matKey: 'manaLotus',
    amount: 2,
    xp: 16,
    respawn: 50
  }
};

export class GatherableSystem {
  constructor(game) {
    this.game = game;
    this.nodes = [];
    this.spawnWorldNodes();
  }

  getGroundY(x, z) {
    if(this.game.getGroundY)return this.game.getGroundY(x,z);
    if (typeof this.game.getTerrainHeight === 'function') {
      return this.game.getTerrainHeight(x, z);
    }
    return 0;
  }

  spawnNode(type, x, z) {
    const def = RESOURCE_DEFS[type];
    if (!def || !this.game.scene) return;
    const y = this.getGroundY(x, z);

    const group = new THREE.Group();
    group.position.set(x, y, z);

    const mat = new THREE.MeshStandardMaterial({
      color: def.color,
      emissive: def.emissive,
      emissiveIntensity: 0.55,
      roughness: 0.3,
      metalness: type === 'herb' ? 0.05 : 0.45
    });

    if (type === 'herb' || type === 'mana_lotus') {
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.72, 5), mat);
        leaf.position.set(Math.cos(a) * 0.25, 0.34, Math.sin(a) * 0.25);
        leaf.rotation.z = (Math.random() - 0.5) * 0.45;
        group.add(leaf);
      }
    } else {
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.38 - i * 0.06, 0), mat);
        shard.scale.set(0.7, 1.85, 0.7);
        shard.position.set(Math.cos(a) * 0.28, 0.55 - i * 0.08, Math.sin(a) * 0.28);
        shard.rotation.set(0.18 * i, a, 0.22 * (i - 1));
        group.add(shard);
      }
    }

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.65, 0.85, 20),
      new THREE.MeshBasicMaterial({ color: def.color, side: THREE.DoubleSide, transparent: true, opacity: 0.45 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    group.add(ring);

    this.game.scene.add(group);
    this.nodes.push({
      type,
      def,
      x,
      z,
      y,
      group,
      ring,
      available: true,
      respawnTimer: 0
    });
  }

  spawnWorldNodes() {
    // Herbs & Mana Lotus around starting forest & road to Fort
    const placements = [
      ['herb', -18, 22], ['herb', 24, 34], ['herb', -32, 68], ['herb', 28, 112],
      ['herb', -22, 165], ['herb', 35, 195], ['herb', -48, 140], ['herb', 48, 82],
      ['mana_lotus', 14, -24], ['mana_lotus', -28, -18], ['mana_lotus', 42, 46],
      ['mana_lotus', -38, 108], ['mana_lotus', 22, 178], ['mana_lotus', -15, 222],
      ['ice_crystal',-592,-24],['ice_crystal',-615,-29],['ice_crystal',-639,-32],
      ['ice_crystal',-655,-34],['ice_crystal',-672,-38],
      ['ice_crystal', -95, -45], ['ice_crystal', -120, 20], ['ice_crystal', -82, 95],
      ['ice_crystal', 98, -38], ['ice_crystal', 118, 45], ['ice_crystal', -65, 265],
      ['hell_ore', 85, 190], ['hell_ore', -85, 210], ['hell_ore', 55, 285],
      ['hell_ore', -45, 310], ['hell_ore', 110, 260], ['hell_ore', 0, 325]
    ];
    for (const [t, x, z] of placements) {
      this.spawnNode(t, x, z);
    }
  }

  tryHarvestNearest() {
    const p = this.game.player?.pos;
    if (!p) return false;
    let best = null;
    let bestDist = 4.6;
    for (const n of this.nodes) {
      if (!n.available) continue;
      const d = Math.hypot(p.x - n.x, p.z - n.z);
      if (d < bestDist) {
        bestDist = d;
        best = n;
      }
    }
    if (!best) return false;

    best.available = false;
    best.respawnTimer = best.def.respawn;
    best.group.visible = false;

    // Grant resources to crafting bag + direct bonus potions/ingredients
    const pl = this.game.player;
    if (pl) {
      if (best.type === 'herb') this.game.addResource?.('herbs', best.def.amount);
      else if (best.type === 'ice_crystal') this.game.addResource?.('frost_crystal', best.def.amount);
      else if (best.type === 'hell_ore') this.game.addResource?.('iron_ore', best.def.amount);
      else if (best.type === 'mana_lotus') this.game.addResource?.('honey', best.def.amount);
      this.game.gainCraftingXp?.(best.def.xp);
      pl.gold = (pl.gold || 0) + 12;
      if (best.type === 'mana_lotus') {
        pl.manaPotions = (pl.manaPotions || 0) + 1;
      }
    }

    if(best.type==='ice_crystal'&&best.x<-500)this.game.questChainSys?.recordEvent('iceCrystal');
    this.game.questChainSys?.recordEvent('gathers', 1);
    this.game.saveGame?.();
    this.game.spawnBurst?.(new THREE.Vector3(best.x, best.y + 0.8, best.z), best.def.color, 16);
    this.game.showBanner?.(`${best.def.icon} Собрано: ${best.def.name} ×${best.def.amount} (+${best.def.xp} Опыт Крафта)`);
    return true;
  }

  getNearestPrompt() {
    const p = this.game.player?.pos;
    if (!p) return null;
    for (const n of this.nodes) {
      if (!n.available) continue;
      if (Math.hypot(p.x - n.x, p.z - n.z) < 4.6) {
        return `[E] Собрать: ${n.def.icon} ${n.def.name}`;
      }
    }
    return null;
  }

  update(dt, time) {
    for (const n of this.nodes) {
      if (!n.available) {
        n.respawnTimer -= dt;
        if (n.respawnTimer <= 0) {
          n.available = true;
          n.group.visible = true;
        }
      } else {
        n.group.rotation.y = time * 0.65;
        n.ring.material.opacity = 0.28 + Math.sin(time * 3.2 + n.x) * 0.18;
      }
    }
  }
}
