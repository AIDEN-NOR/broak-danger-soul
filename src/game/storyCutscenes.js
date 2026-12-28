import * as THREE from 'three';

/**
 * StoryCutsceneSystem (v0.28)
 * 3D In-Engine Story Cutscenes + Persistent Burning Starting Village FX:
 * 1. playSoulTransferCutscene(originPos): Devil Part I soul orb rockets into the sky toward Part II
 * 2. activateBurningStartVillage() & playHermitRevealCutscene(): Burning izba, fire pillars, ash, crimson sky
 * 3. playEndingCutscene(endingId): 4 tailored endings (Ascension, New Devil, Balance, True Bible) + credits
 */
export class StoryCutsceneSystem {
  constructor(game) {
    this.game = game;
    this.active = false;
    this.burningActive = false;
    this.burningGroup = null;
    this.ashParticles = null;
    this.soulOrb = null;
    this.soulOrbTime = 0;
    this.mountDom();
  }

  mountDom() {
    if (document.getElementById('story-cutscene-overlay')) return;
    const style = document.createElement('style');
    style.id = 'v028-cutscene-css';
    style.textContent = `
      #story-cutscene-overlay {
        position: fixed; inset: 0; z-index: 95; display: none; pointer-events: auto;
        flex-direction: column; justify-content: space-between;
      }
      #story-cutscene-overlay.active { display: flex; }
      .sc-bar { height: 74px; background: #05050a; display: flex; align-items: center; justify-content: space-between; padding: 0 28px; }
      .sc-bar.top { border-bottom: 1px solid rgba(255, 198, 92, 0.35); }
      .sc-bar.bot { border-top: 1px solid rgba(255, 198, 92, 0.35); min-height: 118px; flex-direction: column; justify-content: center; gap: 8px; padding: 14px 36px; text-align: center; }
      .sc-title { color: #ffd166; font-weight: 800; letter-spacing: 1.5px; font-size: 13px; text-transform: uppercase; }
      .sc-skip { background: rgba(255,255,255,0.12); color: #fff; border: 1px solid rgba(255,255,255,0.28); padding: 6px 14px; border-radius: 8px; cursor: pointer; font-weight: 700; font-size: 12px; }
      .sc-skip:hover { background: rgba(255,209,102,0.25); }
      .sc-line { color: #f8fafc; font-size: 17px; line-height: 1.45; max-width: 780px; text-shadow: 0 2px 6px #000; }
      .sc-sub { color: #fb923c; font-size: 12.5px; font-weight: 700; }

      #ending-credits-modal {
        position: fixed; inset: 0; z-index: 105; display: none; align-items: center; justify-content: center;
        background: radial-gradient(circle at center, rgba(22, 12, 34, 0.94), rgba(5, 4, 10, 0.98));
        color: #f8fafc; text-align: center; padding: 28px; font-family: system-ui, sans-serif;
      }
      #ending-credits-modal.active { display: flex; }
      .ec-card {
        max-width: 660px; width: 100%; padding: 32px; border-radius: 18px;
        background: rgba(16, 14, 28, 0.9); border: 1.5px solid rgba(255, 209, 102, 0.55);
        box-shadow: 0 20px 60px rgba(0,0,0,0.8);
      }
      .ec-badge { display: inline-block; padding: 4px 12px; border-radius: 99px; background: rgba(255, 209, 102, 0.16); color: #ffd166; font-size: 12px; font-weight: 800; margin-bottom: 12px; }
      .ec-h1 { font-size: 28px; margin: 0 0 14px; color: #fff3c4; }
      .ec-p { font-size: 15.5px; line-height: 1.6; color: #dbe4f0; margin-bottom: 20px; }
      .ec-credits { font-size: 12.5px; color: #94a3b8; border-top: 1px solid rgba(255,255,255,0.12); padding-top: 14px; margin-bottom: 20px; line-height: 1.7; }
      .ec-btn { background: linear-gradient(135deg, #f59e0b, #ea580c); color: #fff; border: none; padding: 11px 26px; border-radius: 10px; font-weight: 800; font-size: 14px; cursor: pointer; }
    `;
    document.head.appendChild(style);

    const ov = document.createElement('div');
    ov.id = 'story-cutscene-overlay';
    ov.innerHTML = `
      <div class="sc-bar top">
        <span class="sc-title" id="sc-title">КАТСЦЕНА</span>
        <button class="sc-skip" id="sc-skip-btn">Пропустить [Esc]</button>
      </div>
      <div class="sc-bar bot">
        <div class="sc-line" id="sc-line">...</div>
        <div class="sc-sub" id="sc-sub"></div>
      </div>
    `;
    document.body.appendChild(ov);
    document.getElementById('sc-skip-btn')?.addEventListener('click', () => this.stopCutscene());

    const ec = document.createElement('div');
    ec.id = 'ending-credits-modal';
    ec.innerHTML = `
      <div class="ec-card">
        <div class="ec-badge" id="ec-badge">ФИНАЛ САГИ</div>
        <h1 class="ec-h1" id="ec-h1">BROAK DANGER SOUL</h1>
        <p class="ec-p" id="ec-p"></p>
        <div class="ec-credits">
          <b>BROAK DANGER SOUL</b> · 3D Dark-Fantasy RPG Старинной Руси<br/>
          Идея, Сюжет и Геймдизайн: <b>AIDEN-NOR</b> · Движок: Three.js + Blender 3D<br/>
          Спасибо за прохождение! Мир открыт для Новой Игры+, Башни Испытаний и Охоты на Драконов.
        </div>
        <button class="ec-btn" id="ec-close-btn">Продолжить в Эндгейме / NG+</button>
      </div>
    `;
    document.body.appendChild(ec);
    document.getElementById('ec-close-btn')?.addEventListener('click', () => {
      ec.classList.remove('active');
    });
  }

  playSequence(title, lines, onDone) {
    const ov = document.getElementById('story-cutscene-overlay');
    const tEl = document.getElementById('sc-title');
    const lEl = document.getElementById('sc-line');
    const sEl = document.getElementById('sc-sub');
    if (!ov || !lines.length) return;

    this.active = true;
    ov.classList.add('active');
    if (tEl) tEl.textContent = title;
    this._onDone = onDone;

    let idx = 0;
    const show = () => {
      if (!this.active) return;
      if (idx >= lines.length) {
        this.stopCutscene();
        return;
      }
      const cur = lines[idx++];
      if (lEl) lEl.textContent = cur.text;
      if (sEl) sEl.textContent = cur.sub || '';
      this._timer = setTimeout(show, cur.ms || 3400);
    };
    show();
  }

  stopCutscene() {
    this.active = false;
    if (this._timer) clearTimeout(this._timer);
    document.getElementById('story-cutscene-overlay')?.classList.remove('active');
    const cb = this._onDone;
    this._onDone = null;
    if (cb) cb();
  }

  /**
   * 1. Soul Transfer Cutscene after Devil Part I is defeated!
   */
  playSoulTransferCutscene(originPos) {
    const scene = this.game.scene;
    if (scene && originPos) {
      const g = new THREE.Group();
      const core = new THREE.Mesh(
        new THREE.SphereGeometry(0.95, 16, 16),
        new THREE.MeshBasicMaterial({ color: 0xff3b0d })
      );
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(1.45, 0.08, 8, 24),
        new THREE.MeshBasicMaterial({ color: 0xffaa33 })
      );
      const light = new THREE.PointLight(0xff3b0d, 6, 24);
      g.add(core, halo, light);
      g.position.set(originPos.x, (originPos.y || 0) + 2.2, originPos.z);
      scene.add(g);
      this.soulOrb = g;
      this.soulOrbTime = 0;
    }

    this.playSequence('🔥 ПЕРЕЛЁТ ДУШИ МОРВЭНА', [
      {
        text: '«Ты одолел лишь треть моей сущности, смертный...» — гремит голос из пылающего разлома.',
        sub: 'Багровый сгусток души вырывается из тела Первой Части Морвэна!',
        ms: 3600
      },
      {
        text: 'Расколотое пламя взмывает в небеса и устремляется к Цитадели Второй Части!',
        sub: '⚠️ Вторая Часть Души Морвэна поглотила силу Первой (+25% HP, +22% урона)!',
        ms: 3800
      }
    ]);
  }

  /**
   * 2. Persistent Burning Start Village + Hermit True Devil Reveal Cutscene!
   */
  activateBurningStartVillage() {
    if (this.burningActive || !this.game.scene) return;
    this.burningActive = true;
    const g = new THREE.Group();
    const firePositions = [
      [-6, 0, -4], [5, 0, -8], [-12, 0, 8], [10, 0, 6],
      [0, 0, -14], [-16, 0, -10], [15, 0, -12], [2, 0, 12]
    ];
    for (const [x, y, z] of firePositions) {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(1.35, 4.4, 7),
        new THREE.MeshBasicMaterial({ color: 0xff4500, transparent: true, opacity: 0.78 })
      );
      cone.position.set(x, y + 2.1, z);
      const inner = new THREE.Mesh(
        new THREE.ConeGeometry(0.75, 2.8, 6),
        new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.9 })
      );
      inner.position.set(x, y + 1.4, z);
      g.add(cone, inner);
    }
    const redLight = new THREE.PointLight(0xff3300, 10, 55);
    redLight.position.set(0, 9, -4);
    g.add(redLight);

    // Floating Ash Particles
    const count = 260;
    const posArr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      posArr[i * 3] = (Math.random() - 0.5) * 70;
      posArr[i * 3 + 1] = Math.random() * 18;
      posArr[i * 3 + 2] = (Math.random() - 0.5) * 70;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    const ash = new THREE.Points(
      geo,
      new THREE.PointsMaterial({ color: 0xff7b33, size: 0.28, transparent: true, opacity: 0.85 })
    );
    g.add(ash);
    this.ashParticles = ash;
    this.burningGroup = g;
    this.game.scene.add(g);
  }

  playHermitRevealCutscene() {
    this.activateBurningStartVillage();
    this.playSequence('🌋 ПРЕДАТЕЛЬСТВО ОТШЕЛЬНИКА · ПЫЛАЮЩАЯ РОДИНА', [
      {
        text: 'Вернувшись на стартовую поляну, ты видишь лишь пепел и огонь: родная изба полыхает под багровым небом.',
        sub: 'Твой наставник — Отшельник — стоит посреди пламени и сбрасывает ветхий плащ...',
        ms: 3800
      },
      {
        text: '«Всё это время ты нёс мне страницы моей же книги, потомок Первого Писца. Теперь ты встретишь ИСТИННУЮ ФОРМУ МОРВЭНА!»',
        sub: '🔥 Третья и Последняя Часть Души пробудилась! Победи его, чтобы вернуть Обложку Кодекса!',
        ms: 4200
      }
    ]);
  }

  /**
   * 3. 4-Ending Finale & Credits Modal
   */
  playEndingCutscene(endingId = 'true_bible') {
    const endings = {
      ascension: {
        badge: '🕊️ КОНЦОВКА I · ВОЗНЕСЕНИЕ',
        title: 'Свет Восстановленной Души',
        desc: 'Ты снова помнишь своё имя. Ты сохранил человечность, отверг шёпот пепла и соединил 50 листов Кодекса под крыльями Первого Писца. Проклятье снято, а три королевства Руси вступают в золотой век мира.'
      },
      new_devil: {
        badge: '🌋 КОНЦОВКА II · НОВЫЙ МОРВЭН',
        title: 'Владыка Разлома и Пепла',
        desc: 'Поглотив все три части души Морвэна и приняв тьму, ты взошёл на Обсидиановый Трон. На месте твоего имени проступает титул — Владыка Пепла. Теперь ты сам решаешь, кого мир забудет.'
      },
      balance: {
        badge: '⚖️ КОНЦОВКА III · РАВНОВЕСИЕ',
        title: 'Страж Сумерек и Рассвета',
        desc: 'Ты объединил звёздный свет Небес и ярость Пепельного пламени. Ты возвращаешь людям забытые имена, а свою строку оставляешь пустой. Впервые её заполнишь ты сам.'
      },
      true_bible: {
        badge: '📖 ИСТИННАЯ КОНЦОВКА · ТАЙНА КОДЕКСА',
        title: 'Наследник Первого Писца',
        desc: 'Собрав все 50 страниц и вырвав Заветную Обложку у Истинного Отшельника-Морвэна, ты раскрыл правду о своём роде. Твоя душа цела, проклятье сломлено навеки, а твоё имя вписано в вечность!'
      }
    };
    const e = endings[endingId] || endings.true_bible;
    const modal = document.getElementById('ending-credits-modal');
    if (!modal) return;
    document.getElementById('ec-badge').textContent = e.badge;
    document.getElementById('ec-h1').textContent = e.title;
    document.getElementById('ec-p').textContent = e.desc;
    modal.classList.add('active');
  }

  update(dt, time) {
    if (this.soulOrb) {
      this.soulOrbTime += dt;
      this.soulOrb.position.y += dt * 11.5;
      this.soulOrb.position.x += Math.sin(time * 5) * dt * 4;
      this.soulOrb.rotation.y += dt * 4;
      if (this.soulOrbTime > 5.5) {
        this.game.scene.remove(this.soulOrb);
        this.soulOrb = null;
      }
    }
    if (this.burningActive && this.burningGroup) {
      for (const ch of this.burningGroup.children) {
        if (ch.isMesh) {
          ch.scale.y = 0.88 + Math.sin(time * 11 + ch.position.x) * 0.22;
        }
      }
      if (this.ashParticles) {
        const arr = this.ashParticles.geometry.attributes.position.array;
        for (let i = 1; i < arr.length; i += 3) {
          arr[i] += dt * 2.2;
          if (arr[i] > 18) arr[i] = 0.5;
        }
        this.ashParticles.geometry.attributes.position.needsUpdate = true;
      }
    }
  }
}
