import * as THREE from 'three';
import { sound } from '../engine/audio.js';

/**
 * WingFlightSystem (v0.30) — Aion-inspired 3D Archangel Wing Flight!
 * - Strictly unlocked as GOD'S GIFT once player reaches 100% God Respect on the Sky Islands!
 * - Double-tap [Space] or click the "🪽 Взлёт" HUD button to unfold wings & soar in 3D!
 * - 60s Flight Gauge (recharges on ground) + 18 Glowing Aerial Boost Rings (+12s flight & turbo speed!)
 */
export class WingFlightSystem {
  constructor(game) {
    this.game = game;
    this.flying = false;
    this.maxFlightTime = 60.0;
    this.flightTime = 60.0;
    this.turboTimer = 0;
    this.lastSpaceAt = 0;
    this.rings = [];
    this.mountUI();
    this.spawnAerialRings();
  }

  isUnlocked() {
    const rep = this.game.player?.reputation || {};
    return (rep.god || 0) >= 100 || Boolean(this.game.progress?.godGiftWings);
  }

  mountUI() {
    if (document.getElementById('wing-flight-hud')) return;
    const style = document.createElement('style');
    style.id = 'v030-wing-css';
    style.textContent = `
      #wing-flight-hud {
        position: fixed; bottom: 204px; right: 18px; z-index: 41;
        display: none; flex-direction: column; align-items: flex-end; gap: 6px;
        font-family: system-ui, sans-serif; pointer-events: auto;
      }
      #btn-wing-flight {
        background: linear-gradient(135deg, rgba(28, 22, 48, 0.92), rgba(52, 34, 18, 0.92));
        border: 1.5px solid rgba(255, 214, 102, 0.72); color: #fff3c4;
        padding: 7px 12px; border-radius: 10px; font-weight: 800; font-size: 11.5px;
        cursor: pointer; box-shadow: 0 4px 16px rgba(255, 196, 61, 0.25);
        transition: transform 0.12s, box-shadow 0.15s;
      }
      #btn-wing-flight.locked { opacity: 0.65; border-color: rgba(148, 163, 184, 0.45); color: #cbd5e1; }
      #btn-wing-flight.active { border-color: #67e8f9; box-shadow: 0 0 18px rgba(103, 232, 249, 0.55); color: #cffafe; }
      #wing-gauge-box {
        width: 148px; padding: 6px 9px; border-radius: 10px;
        background: rgba(10, 14, 24, 0.88); border: 1px solid rgba(103, 232, 249, 0.5);
        display: none;
      }
      #wing-gauge-box.visible { display: block; }
      .wg-top { display: flex; justify-content: space-between; font-size: 10.5px; color: #bae6fd; font-weight: 700; margin-bottom: 4px; }
      .wg-bar { height: 7px; background: rgba(255,255,255,0.12); border-radius: 99px; overflow: hidden; }
      .wg-fill { height: 100%; background: linear-gradient(90deg, #38bdf8, #fde047); transition: width 0.1s; }
      .wg-hint { font-size: 9.5px; color: #94a3b8; margin-top: 4px; text-align: center; }
    `;
    document.head.appendChild(style);

    const wrap = document.createElement('div');
    wrap.id = 'wing-flight-hud';
    wrap.innerHTML = `
      <div id="wing-gauge-box">
        <div class="wg-top"><span>🪽 Полёт</span><span id="wg-sec">60с</span></div>
        <div class="wg-bar"><div class="wg-fill" id="wg-fill" style="width:100%"></div></div>
        <div class="wg-hint">Space ↑ · Shift ↓ · WASD</div>
      </div>
      <button id="btn-wing-flight" title="Дар Хранителя: Полёт на Крыльях Первого Писца [Space×2]">🪽 Крылья Хранителя [🔒]</button>
    `;
    document.body.appendChild(wrap);
    document.getElementById('btn-wing-flight')?.addEventListener('click', () => this.toggleFlight());
  }

  spawnAerialRings() {
    const scene = this.game.scene;
    if (!scene) return;
    // 18 glowing golden-cyan Aerial Boost Rings in the skies across all continents!
    const coords = [
      [0, 26, 45], [0, 30, 115], [0, 34, 185], [12, 32, 240],
      [-55, 28, 60], [65, 28, 85], [-140, 34, 25], [-260, 38, -20],
      [-360, 40, -45], [140, 34, 30], [260, 38, 10], [360, 42, -15],
      [0, 36, -120], [0, 38, -280], [0, 40, -440], [-90, 36, -340],
      [95, 36, -340], [0, 52, 0]
    ];
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xffe484, transparent: true, opacity: 0.78 });
    const innerMat = new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.45, side: THREE.DoubleSide });

    for (const [x, y, z] of coords) {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      const torus = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.22, 10, 32), ringMat.clone());
      const disc = new THREE.Mesh(new THREE.RingGeometry(2.8, 4.0, 24), innerMat.clone());
      g.add(torus, disc);
      scene.add(g);
      this.rings.push({ group: g, torus, pos: new THREE.Vector3(x, y, z), cooldown: 0 });
    }
  }

  handleSpaceKey() {
    const now = performance.now();
    if (now - this.lastSpaceAt < 340) {
      this.lastSpaceAt = 0;
      this.toggleFlight();
      return true;
    }
    this.lastSpaceAt = now;
    return false;
  }

  toggleFlight(forceOff = false) {
    if (forceOff || this.flying) {
      if (this.flying) {
        this.flying = false;
        if (this.game.hero?.wingsGroup && (this.game.player.darkEntityTimer || 0) <= 0) {
          this.game.hero.wingsGroup.visible = false;
        }
        this.game.showBanner?.('🪽 Крылья сложены — возвращение на землю.');
      }
      return;
    }

    if (!this.isUnlocked()) {
      this.game.showBanner?.('🔒 Крылья Первого Писца — Дар Хранителя! Заслужи 100% уважения на Небесных Островах, чтобы открыть полёт!');
      return;
    }
    if (this.game.activeDungeon) {
      this.game.showBanner?.('🪽 Внутри подземелья слишком тесно для полёта!');
      return;
    }
    if (this.flightTime < 3.0) {
      this.game.showBanner?.('🪽 Крылья восстанавливаются — подожди пару секунд на земле!');
      return;
    }

    if (this.game.player.mounted) this.game.toggleMount?.(false);
    this.flying = true;
    this.game.player.pos.y = Math.max(this.game.player.pos.y + 3.2, 5.0);
    if (this.game.hero?.wingsGroup) this.game.hero.wingsGroup.visible = true;
    sound.playArchangelWing?.();
    this.game.spawnBurst?.(this.game.player.pos.clone(), 0xffe484, 26);
    this.game.showBanner?.('🪽 ДАР ХРАНИТЕЛЯ: КРЫЛЬЯ ПЕРВОГО ПИСЦА РАСКРЫТЫ! Space ↑ · Shift ↓ · Лети через золотые кольца!');
  }

  update(dt, time) {
    const hud = document.getElementById('wing-flight-hud');
    if (hud) hud.style.display = this.game.started ? 'flex' : 'none';
    if (!this.game.started) return;

    const unlocked = this.isUnlocked();
    const btn = document.getElementById('btn-wing-flight');
    const gauge = document.getElementById('wing-gauge-box');
    if (btn) {
      btn.classList.toggle('locked', !unlocked);
      btn.classList.toggle('active', this.flying);
      btn.textContent = !unlocked
        ? '🪽 Дар Хранителя [🔒 100% Небес]'
        : (this.flying ? '🪽 Приземлиться [Space×2]' : '🪽 Взлёт [Space×2]');
    }
    if (gauge) {
      gauge.classList.toggle('visible', unlocked && (this.flying || this.flightTime < this.maxFlightTime));
    }

    // Animate aerial rings
    const p = this.game.player?.pos;
    for (const r of this.rings) {
      r.group.rotation.y = time * 0.9 + r.pos.x * 0.02;
      if (r.cooldown > 0) r.cooldown = Math.max(0, r.cooldown - dt);
      if (this.flying && p && r.cooldown <= 0 && p.distanceTo(r.pos) < 6.2) {
        r.cooldown = 12;
        this.flightTime = Math.min(this.maxFlightTime, this.flightTime + 12);
        this.turboTimer = 3.5;
        this.game.questChainSys?.recordEvent('flightRings', 1);
        sound.playQuestComplete?.();
        this.game.spawnBurst?.(r.pos.clone(), 0x67e8f9, 24);
        this.game.showBanner?.('⚡ ВОЗДУШНОЕ КОЛЬЦО! +12с полёта и Турбо-ускорение!');
      }
    }

    if (this.turboTimer > 0) this.turboTimer = Math.max(0, this.turboTimer - dt);

    if (this.flying && p) {
      this.flightTime = Math.max(0, this.flightTime - dt);
      if (this.game.hero?.wingsGroup) {
        this.game.hero.wingsGroup.visible = true;
        const flap = Math.sin(time * 7.5) * 0.35;
        if (this.game.hero.leftWing) this.game.hero.leftWing.rotation.y = flap;
        if (this.game.hero.rightWing) this.game.hero.rightWing.rotation.y = -flap;
      }

      // 3D Flight Movement (WASD along camera yaw, Space up, Shift/Control down)
      const keys = this.game.keys || {};
      const camYaw = this.game.camYaw ?? 0;
      const forward = new THREE.Vector3(-Math.sin(camYaw), 0, -Math.cos(camYaw));
      const right = new THREE.Vector3(Math.cos(camYaw), 0, -Math.sin(camYaw));
      const move = new THREE.Vector3();
      if (keys.KeyW || keys.ArrowUp) move.add(forward);
      if (keys.KeyS || keys.ArrowDown) move.sub(forward);
      if (keys.KeyD) move.add(right);
      if (keys.KeyA) move.sub(right);

      const speed = (this.turboTimer > 0 ? 32 : 21);
      if (move.lengthSq() > 0.001) {
        move.normalize();
        p.addScaledVector(move, speed * dt);
        this.game.player.yaw = Math.atan2(move.x, move.z);
      }

      if (keys.Space) p.y += 14 * dt;
      if (keys.ShiftLeft || keys.ShiftRight || keys.ControlLeft) p.y -= 14 * dt;
      p.y = Math.min(95, p.y);

      const groundY = typeof this.game.getGroundHeightAt === 'function' ? this.game.getGroundHeightAt(p.x, p.z) : 0;
      if (p.y <= groundY + 0.6 || this.flightTime <= 0) {
        p.y = Math.max(p.y, groundY);
        this.toggleFlight(true);
      } else if (this.game.hero?.root) {
        this.game.hero.root.position.copy(p);
        this.game.hero.root.rotation.y = this.game.player.yaw;
      }
    } else {
      // Recharge flight time smoothly on ground
      if (this.flightTime < this.maxFlightTime) {
        this.flightTime = Math.min(this.maxFlightTime, this.flightTime + dt * 5.0);
      }
    }

    const secEl = document.getElementById('wg-sec');
    const fillEl = document.getElementById('wg-fill');
    if (secEl) secEl.textContent = `${Math.ceil(this.flightTime)}с`;
    if (fillEl) fillEl.style.width = `${(this.flightTime / this.maxFlightTime) * 100}%`;
  }
}
