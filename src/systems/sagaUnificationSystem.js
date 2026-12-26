import * as THREE from 'three';

/**
 * SagaUnificationSystem (v1.0)
 * 1. Unified 7-Chapter Master Saga Roadmap ("Путь Души") aggregating all RPG progressions:
 *    Bible Pages, 5 Factions, 8 Dragons, God's Wing Flight, 3 Devil Parts & Peace Artifacts.
 * 2. 3D Golden Guiding Trail: animated floating golden light-orbs leading from hero toward
 *    the active chapter's destination across all continents!
 */
export class SagaUnificationSystem {
  constructor(game) {
    this.game = game;
    this.guideTarget = null; // { x, z, label }
    this.trailOrbs = [];
    this.mountUI();
    this.createTrailMeshes();
  }

  mountUI() {
    if (document.getElementById('btn-saga-roadmap')) return;
    const style = document.createElement('style');
    style.id = 'v100-saga-css';
    style.textContent = `
      #btn-saga-roadmap {
        position: fixed; top: 186px; right: 18px; z-index: 41; display: none;
        background: linear-gradient(135deg, rgba(42, 26, 12, 0.94), rgba(24, 18, 42, 0.94));
        border: 1.5px solid rgba(255, 214, 102, 0.8); color: #fff3c4;
        padding: 7px 12px; border-radius: 10px; font-weight: 800; font-size: 11.5px;
        cursor: pointer; font-family: system-ui, sans-serif;
        box-shadow: 0 4px 16px rgba(255, 196, 61, 0.28);
      }
      #btn-saga-roadmap:hover { transform: translateX(-2px); border-color: #fde047; }
      #saga-guide-pill {
        position: fixed; top: 222px; right: 18px; z-index: 41; display: none;
        background: rgba(12, 14, 24, 0.88); border: 1px solid rgba(253, 224, 71, 0.45);
        color: #fef08a; font-size: 10.5px; font-weight: 700; padding: 4px 10px;
        border-radius: 99px; font-family: system-ui, sans-serif; pointer-events: none;
      }
      #saga-modal {
        position: fixed; inset: 0; z-index: 94; display: none; align-items: center; justify-content: center;
        background: rgba(5, 6, 14, 0.82); backdrop-filter: blur(6px); font-family: system-ui, sans-serif;
      }
      #saga-modal.open { display: flex; }
      .saga-card {
        width: min(760px, 94vw); max-height: 85vh; overflow-y: auto;
        background: #111020; border: 1.5px solid rgba(255, 214, 102, 0.6);
        border-radius: 16px; padding: 22px; color: #f8fafc;
        box-shadow: 0 24px 64px rgba(0,0,0,0.85);
      }
      .saga-ch {
        display: flex; justify-content: space-between; align-items: center; gap: 14px;
        padding: 12px 14px; border-radius: 12px; margin-bottom: 10px;
        background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.1);
      }
      .saga-ch.done { border-color: rgba(74, 222, 128, 0.5); background: rgba(74, 222, 128, 0.07); }
      .saga-ch.active { border-color: rgba(250, 204, 21, 0.72); background: rgba(250, 204, 21, 0.08); }
      .saga-btn {
        background: linear-gradient(135deg, #f59e0b, #ea580c); color: #fff; border: none;
        padding: 7px 13px; border-radius: 8px; font-weight: 800; font-size: 11.5px; cursor: pointer;
        white-space: nowrap;
      }
      .saga-btn.sec { background: #334155; }
    `;
    document.head.appendChild(style);

    const btn = document.createElement('button');
    btn.id = 'btn-saga-roadmap';
    btn.textContent = '🧭 Путь Саги (7 Глав)';
    btn.addEventListener('click', () => this.openModal());
    document.body.appendChild(btn);

    const pill = document.createElement('div');
    pill.id = 'saga-guide-pill';
    document.body.appendChild(pill);

    const modal = document.createElement('div');
    modal.id = 'saga-modal';
    modal.innerHTML = `
      <div class="saga-card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
          <div>
            <h2 style="margin:0;color:#ffd166;font-size:20px">🧭 Единый Путь Саги · Broak Danger Soul</h2>
            <div id="saga-summary" style="font-size:12px;color:#cbd5e1;margin-top:3px"></div>
          </div>
          <div style="display:flex;gap:8px">
            <button id="saga-clear-trail" class="saga-btn sec">Скрыть луч</button>
            <button id="saga-close" class="saga-btn sec">Закрыть</button>
          </div>
        </div>
        <div id="saga-chapters-list"></div>
      </div>
    `;
    document.body.appendChild(modal);

    document.getElementById('saga-close')?.addEventListener('click', () => {
      modal.classList.remove('open');
      this.game.modalOpen = false;
    });
    document.getElementById('saga-clear-trail')?.addEventListener('click', () => {
      this.setGuideTarget(null);
      this.game.showBanner?.('🧭 Путеводный луч скрыт.');
    });
  }

  createTrailMeshes() {
    const scene = this.game.scene;
    if (!scene) return;
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffe484,
      transparent: true,
      opacity: 0.88
    });
    for (let i = 0; i < 10; i++) {
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.26 - i * 0.012, 0), mat.clone());
      orb.visible = false;
      scene.add(orb);
      this.trailOrbs.push(orb);
    }
  }

  getChapters() {
    const pl = this.game.player || {};
    const pr = this.game.progress || {};
    const rep = pl.reputation || {};
    const dragons = (pr.defeatedDragons || []).length;
    const parts = pr.devilPartsDefeated || 0;
    const fortZ = 245;

    return [
      {
        id: 'ch1',
        title: 'Глава I · Пробуждение, Савва и Княжий Форт',
        desc: 'Поговори с Отшельником и Торговцем Саввой, доберись до Княжьего Форта и спаси священника.',
        done: Boolean(pr.priestSaved || (pl.level || 1) >= 4),
        progressText: pr.priestSaved ? 'Завершено ✓' : `Уровень ${pl.level || 1} · Иди на юг к Форту`,
        target: { x: 0, z: fortZ, label: 'Княжий Форт' }
      },
      {
        id: 'ch2',
        title: 'Глава II · Примирение I и II Королевств',
        desc: 'Набери 100% доверия Руси и Ледяного Северограда, раскрой Малгора и получи 2 Артефакта Мира.',
        done: Boolean(pl.peaceArtifacts || ((rep.rus || 0) >= 100 && (rep.ice || 0) >= 100)),
        progressText: `Русь: ${rep.rus || 0}% · Североград: ${rep.ice || 0}%`,
        target: { x: -420, z: -40, label: 'Ледяной Североград' }
      },
      {
        id: 'ch3',
        title: 'Глава III · Пират Аскелад, Архип и «Ковчег Небес»',
        desc: 'Реши конфликт III Королевства с пиратами, построй Летучий Корабль и отбей налёт на палубе.',
        done: Boolean(pr.shipBuilt || ((rep.gold || 0) >= 100 && (rep.pirates || 0) >= 100)),
        progressText: `Солнцеград: ${rep.gold || 0}% · Пираты: ${rep.pirates || 0}%`,
        target: { x: 420, z: -20, label: 'Золотой Солнцеград' }
      },
      {
        id: 'ch4',
        title: 'Глава IV · Небесные Острова Бога → Дар Крыльев 🪽',
        desc: 'Улети на Ковчеге к Богу, заслужи 100% Уважения Небес и получи Крылья Архангела [Space×2]!',
        done: Boolean((rep.god || 0) >= 100 || pr.godGiftWings),
        progressText: `Уважение Бога: ${rep.god || 0}% / 100%`,
        target: { x: 0, z: -220, label: 'Небесные Острова' }
      },
      {
        id: 'ch5',
        title: 'Глава V · Охота на 8 Древних Драконов и Драконья Броня',
        desc: 'Победи 8 Древних Драконов и выкуй Драконью Броню в окне Крафта [P] перед походом в Ад.',
        done: dragons >= 8,
        progressText: `Побеждено драконов: ${dragons} / 8 🐉`,
        target: { x: -180, z: 180, label: 'Логово Драконов' }
      },
      {
        id: 'ch6',
        title: 'Глава VI · Пекло Ада и Части I–II Души Дьявола',
        desc: 'Скрафти 🧊 Зелья Против Горения (-10 HP/с) и победи первые две части Души Дьявола.',
        done: parts >= 2,
        progressText: `Повержено частей: ${parts} / 2 😈`,
        target: { x: 0, z: -640, label: 'Врата Ада' }
      },
      {
        id: 'ch7',
        title: 'Глава VII · Пылающая Изба · Истинный Отшельник-Дьявол',
        desc: 'Вернись на горящую стартовую локацию, победи Третью Часть Дьявола и верни Обложку Библии!',
        done: Boolean(pr.devilDefeated && pl.hasBibleCover),
        progressText: `Листы Библии: ${pl.pagesCount || 0} / 50 📜 · Обложка: ${pl.hasBibleCover ? 'Да ✓' : 'Нет'}`,
        target: { x: 0, z: 0, label: 'Пылающая Изба Отшельника' }
      }
    ];
  }

  setGuideTarget(target) {
    this.guideTarget = target;
    if (!target) {
      this.trailOrbs.forEach((o) => { o.visible = false; });
    } else {
      this.game.showBanner?.(`✨ Золотой путеводный луч ведёт к цели: «${target.label}»!`);
    }
  }

  openModal() {
    const modal = document.getElementById('saga-modal');
    const list = document.getElementById('saga-chapters-list');
    const sum = document.getElementById('saga-summary');
    if (!modal || !list) return;
    this.game.modalOpen = true;

    const chapters = this.getChapters();
    const doneCnt = chapters.filter((c) => c.done).length;
    const firstActive = chapters.find((c) => !c.done);
    const pl = this.game.player || {};
    if (sum) {
      sum.textContent = `Пройдено глав: ${doneCnt}/${chapters.length} · Листы Библии: ${pl.pagesCount || 0}/50 📜 · Крылья Бога: ${this.game.wingFlightSys?.isUnlocked() ? 'Открыты 🪽' : 'Закрыты 🔒'}`;
    }

    list.innerHTML = chapters.map((ch) => {
      const cls = ch.done ? 'done' : (firstActive && firstActive.id === ch.id ? 'active' : '');
      return `
        <div class="saga-ch ${cls}">
          <div>
            <div style="font-weight:800;font-size:14px;color:${ch.done ? '#86efac' : '#ffe6a7'}">${ch.done ? '✅ ' : (cls === 'active' ? '⭐ ' : '🔒 ')}${ch.title}</div>
            <div style="font-size:12px;color:#cbd5e1;margin-top:3px">${ch.desc}</div>
            <div style="font-size:11.5px;color:#93c5fd;margin-top:4px;font-weight:700">${ch.progressText}</div>
          </div>
          <button class="saga-btn" data-guide="${ch.id}">✨ Вести лучом</button>
        </div>
      `;
    }).join('');

    list.querySelectorAll('[data-guide]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ch = chapters.find((c) => c.id === btn.dataset.guide);
        if (ch) {
          this.setGuideTarget(ch.target);
          modal.classList.remove('open');
          this.game.modalOpen = false;
        }
      });
    });

    modal.classList.add('open');
  }

  update(dt, time) {
    const btn = document.getElementById('btn-saga-roadmap');
    const pill = document.getElementById('saga-guide-pill');
    if (btn) btn.style.display = this.game.started ? 'block' : 'none';

    const p = this.game.player?.pos;
    if (!this.game.started || !this.guideTarget || !p || this.game.activeDungeon) {
      if (pill) pill.style.display = 'none';
      this.trailOrbs.forEach((o) => { o.visible = false; });
      return;
    }

    const dx = this.guideTarget.x - p.x;
    const dz = this.guideTarget.z - p.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 10) {
      this.game.showBanner?.(`🎯 Вы прибыли к цели: «${this.guideTarget.label}»!`);
      this.setGuideTarget(null);
      return;
    }

    if (pill) {
      pill.style.display = 'block';
      pill.textContent = `✨ ${this.guideTarget.label} · ${Math.round(dist)}м`;
    }

    const nx = dx / dist;
    const nz = dz / dist;
    for (let i = 0; i < this.trailOrbs.length; i++) {
      const orb = this.trailOrbs[i];
      const step = 3.2 + ((i * 2.6 + time * 6.5) % 26);
      if (step > dist) {
        orb.visible = false;
        continue;
      }
      const ox = p.x + nx * step;
      const oz = p.z + nz * step;
      const oy = (typeof this.game.getGroundHeightAt === 'function' ? this.game.getGroundHeightAt(ox, oz) : p.y) + 1.15 + Math.sin(time * 4 + i) * 0.28;
      orb.position.set(ox, oy, oz);
      orb.rotation.y = time * 3 + i;
      orb.visible = true;
    }
  }
}
