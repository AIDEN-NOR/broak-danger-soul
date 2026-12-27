import * as THREE from 'three';

/**
 * CombatUiSystem (v0.28)
 * - Boss AoE Ground Telegraphs (glowing expanding red circles/cones on ground 1.5s before impact)
 * - Target Lock-on ([L]) + WoW/Aion Top Target Frame (HP, Stagger, Phase, Elemental Debuffs)
 * - Quick-Potion Hotbar ([Q] Heal, [B] Mana, [V] Anti-Burn) with live counts & timers
 * - Hellfire Screen Vignette (-10 HP/s burn FX) + 3D Icy Frost Barrier around hero when Anti-Burn is active
 */
export class CombatUiSystem {
  constructor(game) {
    this.game = game;
    this.telegraphs = [];
    this.lockedTarget = null;
    this.frostShieldMesh = null;
    this.injectStyles();
    this.createDom();
  }

  injectStyles() {
    if (document.getElementById('v028-combat-css')) return;
    const style = document.createElement('style');
    style.id = 'v028-combat-css';
    style.textContent = `
      #target-frame-hud {
        position: fixed; top: 64px; left: 50%; transform: translateX(-50%);
        width: 330px; padding: 9px 14px; border-radius: 12px;
        background: rgba(14, 12, 22, 0.88); border: 1.5px solid rgba(255, 198, 92, 0.55);
        box-shadow: 0 8px 28px rgba(0,0,0,0.65); z-index: 42; pointer-events: none;
        display: none; backdrop-filter: blur(6px); font-family: system-ui, sans-serif;
      }
      #target-frame-hud.visible { display: block; }
      .tf-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 5px; }
      .tf-name { color: #ffe5a3; font-weight: 800; font-size: 13.5px; letter-spacing: 0.3px; }
      .tf-tag { font-size: 10.5px; padding: 2px 7px; border-radius: 99px; background: rgba(255,80,50,0.22); color: #ff9c7a; border: 1px solid rgba(255,100,70,0.4); }
      .tf-bar { height: 12px; background: rgba(255,255,255,0.1); border-radius: 99px; overflow: hidden; position: relative; }
      .tf-fill { height: 100%; background: linear-gradient(90deg, #b81d24, #ff5630); transition: width 0.12s; }
      .tf-hp-txt { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-size: 10px; font-weight: 700; color: #fff; text-shadow: 0 1px 2px #000; }
      .tf-meta { display: flex; justify-content: space-between; margin-top: 5px; font-size: 11px; color: #c7c3d8; }

      #potion-hotbar-hud {
        position: fixed; bottom: 26px; right: 18px;
        display: flex; gap: 8px; z-index: 41; pointer-events: auto;
      }
      .pot-slot {
        width: 58px; height: 58px; border-radius: 11px; position: relative;
        background: rgba(14, 14, 24, 0.88); border: 1.5px solid rgba(255,255,255,0.22);
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        cursor: pointer; transition: transform 0.12s, border-color 0.15s; user-select: none;
        box-shadow: 0 4px 14px rgba(0,0,0,0.55);
      }
      .pot-slot:hover { transform: translateY(-2px); border-color: #ffd166; }
      .pot-slot.active-buff { border-color: #5eead4; box-shadow: 0 0 16px rgba(94, 234, 212, 0.55); }
      .pot-slot.empty { opacity: 0.48; }
      .pot-key { position: absolute; top: 3px; left: 5px; font-size: 10px; font-weight: 800; color: #ffd166; }
      .pot-icon { font-size: 24px; line-height: 1; }
      .pot-cnt { font-size: 11px; font-weight: 800; color: #fff; margin-top: 2px; }
      .pot-sub { position: absolute; bottom: -16px; font-size: 9.5px; color: #cbd5e1; white-space: nowrap; text-shadow: 0 1px 2px #000; }

      #hellfire-vignette {
        position: fixed; inset: 0; pointer-events: none; z-index: 35; opacity: 0;
        transition: opacity 0.25s;
        background: radial-gradient(circle at center, transparent 48%, rgba(255, 62, 12, 0.34) 80%, rgba(190, 20, 0, 0.68) 100%);
      }
      #hellfire-vignette.burning {
        opacity: 1;
        animation: hellPulse 0.9s infinite alternate;
      }
      @keyframes hellPulse {
        from { filter: brightness(0.95); }
        to   { filter: brightness(1.3); }
      }
    `;
    document.head.appendChild(style);
  }

  createDom() {
    if (!document.getElementById('target-frame-hud')) {
      const tf = document.createElement('div');
      tf.id = 'target-frame-hud';
      tf.innerHTML = `
        <div class="tf-top">
          <span class="tf-name" id="tf-name">Цель</span>
          <span class="tf-tag" id="tf-tag">[L] Захват</span>
        </div>
        <div class="tf-bar">
          <div class="tf-fill" id="tf-fill" style="width:100%"></div>
          <div class="tf-hp-txt" id="tf-hp-txt">100 / 100</div>
        </div>
        <div class="tf-meta">
          <span id="tf-dist">0м</span>
          <span id="tf-status">Готов к бою</span>
        </div>
      `;
      document.body.appendChild(tf);
    }

    if (!document.getElementById('potion-hotbar-hud')) {
      const bar = document.createElement('div');
      bar.id = 'potion-hotbar-hud';
      bar.innerHTML = `
        <div class="pot-slot" id="pot-slot-heal" title="Зелье лечения [F]">
          <span class="pot-key">F</span>
          <span class="pot-icon">🧪</span>
          <span class="pot-cnt" id="pot-cnt-heal">0</span>
          <span class="pot-sub">Хилка</span>
        </div>
        <div class="pot-slot" id="pot-slot-mana" title="Эликсир Маны [B]">
          <span class="pot-key">B</span>
          <span class="pot-icon">💧</span>
          <span class="pot-cnt" id="pot-cnt-mana">0</span>
          <span class="pot-sub">Мана</span>
        </div>
        <div class="pot-slot" id="pot-slot-burn" title="Зелье Против Горения [N]">
          <span class="pot-key">N</span>
          <span class="pot-icon">🧊</span>
          <span class="pot-cnt" id="pot-cnt-burn">0</span>
          <span class="pot-sub" id="pot-sub-burn">От огня</span>
        </div>
      `;
      document.body.appendChild(bar);

      document.getElementById('pot-slot-heal')?.addEventListener('click', () => this.game.usePotion?.());
      document.getElementById('pot-slot-mana')?.addEventListener('click', () => this.game.useManaPotion?.());
      document.getElementById('pot-slot-burn')?.addEventListener('click', () => this.game.useAntiBurnPotion?.());
    }

    if (!document.getElementById('hellfire-vignette')) {
      const vig = document.createElement('div');
      vig.id = 'hellfire-vignette';
      document.body.appendChild(vig);
    }
  }

  ensureFrostShield() {
    const heroRoot = this.game.hero?.root;
    if (!heroRoot || this.frostShieldMesh) return;
    const g = new THREE.Group();
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(1.35, 18, 14),
      new THREE.MeshBasicMaterial({
        color: 0x67e8f9,
        transparent: true,
        opacity: 0.16,
        wireframe: false,
        depthWrite: false
      })
    );
    sphere.position.y = 1.25;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.38, 0.04, 8, 32),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.85;
    g.add(sphere, ring);
    g.visible = false;
    heroRoot.add(g);
    this.frostShieldMesh = g;
  }

  /**
   * Spawn a glowing red ground AoE telegraph that fills up over `duration` seconds,
   * then detonates and deals damage if the player is still inside (and not dodging!).
   */
  spawnAoETelegraph(pos, radius = 5.5, duration = 1.5, damage = 32, label = 'УДАР БОССА', colorHex = 0xff2211) {
    const scene = this.game.scene;
    if (!scene) return;
    const y = (pos.y ?? 0) + 0.12;
    const group = new THREE.Group();
    group.position.set(pos.x, y, pos.z);

    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.90, radius, 36),
      new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide, transparent: true, opacity: 0.9, depthWrite: false })
    );
    outerRing.rotation.x = -Math.PI / 2;

    const fillDisc = new THREE.Mesh(
      new THREE.CircleGeometry(radius, 36),
      new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide, transparent: true, opacity: 0.28, depthWrite: false })
    );
    fillDisc.rotation.x = -Math.PI / 2;
    fillDisc.scale.setScalar(0.05);

    group.add(outerRing, fillDisc);
    scene.add(group);

    this.telegraphs.push({
      group,
      fillDisc,
      outerRing,
      pos: new THREE.Vector3(pos.x, y, pos.z),
      radius,
      duration,
      elapsed: 0,
      damage,
      label
    });
  }

  cycleTargetLock() {
    const p = this.game.player?.pos;
    if (!p) return null;
    const candidates = (this.game.enemies || [])
      .filter((e) => e.alive && e.pos && e.pos.distanceTo(p) < 42)
      .sort((a, b) => a.pos.distanceTo(p) - b.pos.distanceTo(p));
    if (candidates.length === 0) {
      this.lockedTarget = null;
      this.game.addToast?.('Нет врагов в радиусе захвата (42м).', 'warn');
      return null;
    }
    const idx = candidates.indexOf(this.lockedTarget);
    this.lockedTarget = candidates[(idx + 1) % candidates.length];
    this.game.addToast?.(`🎯 Цель захвачена: ${this.lockedTarget.name || 'Враг'}`, 'info');
    return this.lockedTarget;
  }

  getLockedTarget() {
    if (this.lockedTarget && this.lockedTarget.alive) {
      const dist = this.lockedTarget.pos.distanceTo(this.game.player.pos);
      if (dist <= 52) return this.lockedTarget;
    }
    this.lockedTarget = null;
    return null;
  }

  update(dt, time) {
    // 1. Update Boss AoE Telegraphs
    const p = this.game.player?.pos;
    for (let i = this.telegraphs.length - 1; i >= 0; i--) {
      const t = this.telegraphs[i];
      t.elapsed += dt;
      const pct = Math.min(1, t.elapsed / t.duration);
      t.fillDisc.scale.setScalar(Math.max(0.05, pct));
      t.outerRing.material.opacity = 0.55 + Math.sin(time * 18) * 0.35;

      if (t.elapsed >= t.duration) {
        // Detonate!
        if (p) {
          const dist = Math.hypot(p.x - t.pos.x, p.z - t.pos.z);
          const isDodging = (this.game.player.dashTimer || 0) > 0;
          if (dist <= t.radius) {
            if (isDodging) {
              this.game.showBanner?.('⚡ Идеальное уклонение от AoE!');
            } else if (typeof this.game.damagePlayer === 'function') {
              this.game.damagePlayer(t.damage, t.label);
            }
          }
        }
        this.game.spawnBurst?.(t.pos, 0xff3b14, 18);
        this.game.scene.remove(t.group);
        this.telegraphs.splice(i, 1);
      }
    }

    // 2. Sync with game.selectedTarget or nearest active boss/enemy
    let target = (this.game.selectedTarget && this.game.selectedTarget.alive) ? this.game.selectedTarget : this.getLockedTarget();
    if (!target && p) {
      let best = null;
      let bestD = 26;
      for (const e of this.game.enemies || []) {
        if (!e.alive || !e.pos) continue;
        const d = e.pos.distanceTo(p);
        if (d < bestD && (e.isBoss || e.hp < e.maxHp)) {
          bestD = d;
          best = e;
        }
      }
      target = best;
    }

    const tf = document.getElementById('target-frame-hud');
    if (tf) {
      if (target && this.game.started) {
        tf.classList.add('visible');
        const pct = Math.max(0, Math.min(100, (target.hp / Math.max(1, target.maxHp)) * 100));
        const dist = p ? Math.round(target.pos.distanceTo(p)) : 0;
        const nameEl = document.getElementById('tf-name');
        const tagEl = document.getElementById('tf-tag');
        const fillEl = document.getElementById('tf-fill');
        const hpEl = document.getElementById('tf-hp-txt');
        const distEl = document.getElementById('tf-dist');
        const stEl = document.getElementById('tf-status');
        if (nameEl) nameEl.textContent = target.name || 'Противник';
        if (tagEl) tagEl.textContent = target === this.game.selectedTarget ? (this.game.lockOn ? '🎯 Захвачено [L]' : 'Tab · сменить / L · захват') : (target.isBoss ? '👑 БОСС' : '⚔️ ВРАГ');
        if (fillEl) fillEl.style.width = `${pct.toFixed(1)}%`;
        if (hpEl) hpEl.textContent = `${Math.ceil(target.hp)} / ${Math.ceil(target.maxHp)}`;
        if (distEl) distEl.textContent = `Дистанция: ${dist}м`;
        if (stEl) {
          const mark = target.phase > 1 ? `🔥 Фаза ${target.phase}` : (target.isBoss ? 'Уклоняйтесь от красных зон [Shift]' : 'В бою');
          stEl.textContent = mark;
        }
      } else {
        tf.classList.remove('visible');
      }
    }

    // 3. Update Quick-Potion Hotbar
    const pl = this.game.player;
    const bar = document.getElementById('potion-hotbar-hud');
    if (bar) bar.style.display = this.game.started ? 'flex' : 'none';
    if (pl) {
      const healCnt = pl.potions || 0;
      const manaCnt = pl.manaPotions || 0;
      const burnCnt = this.game.getAntiBurnCount?.() || 0;
      const burnTimer = Math.ceil(pl.antiBurnTimer || 0);

      const hEl = document.getElementById('pot-cnt-heal');
      const mEl = document.getElementById('pot-cnt-mana');
      const bEl = document.getElementById('pot-cnt-burn');
      const bSub = document.getElementById('pot-sub-burn');
      if (hEl) hEl.textContent = String(healCnt);
      if (mEl) mEl.textContent = String(manaCnt);
      if (bEl) bEl.textContent = burnTimer > 0 ? `${burnTimer}с` : String(burnCnt);
      if (bSub) bSub.textContent = burnTimer > 0 ? 'Щит активен' : 'От огня';

      document.getElementById('pot-slot-heal')?.classList.toggle('empty', healCnt <= 0);
      document.getElementById('pot-slot-mana')?.classList.toggle('empty', manaCnt <= 0);
      const bSlot = document.getElementById('pot-slot-burn');
      if (bSlot) {
        bSlot.classList.toggle('empty', burnCnt <= 0 && burnTimer <= 0);
        bSlot.classList.toggle('active-buff', burnTimer > 0);
      }
    }

    // 4. Hellfire Screen Vignette + 3D Icy Frost Barrier
    this.ensureFrostShield();
    const inHell = (!this.game.activeDungeon && (p?.z ?? 0) < -560) || Boolean(this.game.activeDungeon?.def?.isDevilDungeon);
    const hasFrost = (pl?.antiBurnTimer || 0) > 0;
    const vig = document.getElementById('hellfire-vignette');
    if (vig) vig.classList.toggle('burning', Boolean(this.game.started) && inHell && !hasFrost && !pl?.dead);
    if (this.frostShieldMesh) {
      this.frostShieldMesh.visible = hasFrost;
      if (hasFrost) {
        this.frostShieldMesh.rotation.y = time * 1.4;
      }
    }
  }
}
