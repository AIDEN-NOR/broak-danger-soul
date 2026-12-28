// Broak Danger Soul — Modular Settings & PerformanceManager System (#8 & #11)
import { sound } from '../engine/audio.js';

export const DEFAULT_SETTINGS = {
  quality: 'medium',       // 'low' | 'medium' | 'high'
  drawDistance: 460,     // 220..750
  shadows: true,
  foliageDensity: 1.0,   // 0.3..1.0
  cameraShake: true, battleFx:1,
  mouseSensitivity: 1.0, // 0.4..2.0
  musicVolume: 0.7,      // 0..1
  sfxVolume: 0.85,       // 0..1
  difficulty: 'normal',  // 'easy' | 'normal' | 'nightmare'
  uiScale: 1.0,          // 0.85..1.15
  keybinds: {
    interact: 'KeyE',
    ranged: 'KeyX',
    mount: 'KeyG',
    craft: 'KeyP',
    talents: 'KeyT',
    journal: 'KeyJ'
  }
};

import {difficulty} from '../game/economy.js';
import {readSlot,importSlot} from '../game/saveSlots.js';
export class SettingsAndPerfSystem {
  constructor(game) {
    this.game = game;
    this.settings = this.load();
    this.applyAll();
  }

  load() {
    try {
      const raw = localStorage.getItem('bds_settings_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          ...DEFAULT_SETTINGS,
          ...parsed,
          keybinds: { ...DEFAULT_SETTINGS.keybinds, ...(parsed.keybinds || {}) }
        };
      }
    } catch (_) {}
    return { ...DEFAULT_SETTINGS, keybinds: { ...DEFAULT_SETTINGS.keybinds } };
  }

  save() {
    try {
      localStorage.setItem('bds_settings_v1', JSON.stringify(this.settings));
    } catch (_) {}
  }

  getDifficultyMultipliers() {
    return difficulty(this.game.activeDungeon?.mode??this.settings.difficulty);
  }

  applyAll() {
    const s = this.settings;
    const g = this.game;

    // 1. Graphics Quality & Pixel Ratio
    if (g.renderer) {
      const cap=s.quality==='low'?800000:s.quality==='medium'?1600000:3200000;
      const pr=Math.min(Math.sqrt(cap/Math.max(1,innerWidth*innerHeight)),s.quality==='low'?.75:s.quality==='medium'?1:Math.min(devicePixelRatio,1.5));
      if(g.renderer.getPixelRatio()!==pr)g.renderer.setPixelRatio(pr);
      g.composer.setPixelRatio(pr);
      g.renderer.shadowMap.autoUpdate=false;
      g.renderer.shadowMap.needsUpdate=true;
      g.renderer.shadowMap.enabled = !!s.shadows && s.quality !== 'low';
    }
    if (g.bloomPass) {
      g.bloomPass.enabled=s.quality==='high';
      g.bloomPass.strength = s.quality === 'low' ? 0 : s.quality === 'medium' ? 0.14 : 0.22;
    }
    // Cinematic grade scales with quality (off on low for perf)
    if (g.colorGrade) g.colorGrade.setIntensity(s.quality === 'low' ? 0.4 : 1.0);

    // 2. Draw Distance
    if (g.camera) {
      g.camera.far = Math.max(220, Math.min(850, Number(s.drawDistance) || 460));
      g.camera.updateProjectionMatrix();
    }

    // 3. UI Scale
    const hud = document.getElementById('hud');
    if (hud) {
      hud.style.zoom = String(s.uiScale || 1.0);
    }

    // 4. Audio volumes
    sound.musicVol = s.musicVolume ?? 0.7;
    sound.sfxVol = s.sfxVolume ?? 0.85;
  }

  renderModal() {
    const body = document.getElementById('settings-body');
    if (!body) return;
    const s = this.settings;
    body.innerHTML = `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px">
        <div class="item-card"><div class="item-info">
          <div class="item-name">🖥️ Качество графики</div>
          <select id="set-quality" style="width:100%;margin-top:6px;padding:6px;background:#161424;color:#fff;border:1px solid #554868;border-radius:6px">
            <option value="low" ${s.quality==='low'?'selected':''}>Низкое (для слабых ПК)</option>
            <option value="medium" ${s.quality==='medium'?'selected':''}>Среднее</option>
            <option value="high" ${s.quality==='high'?'selected':''}>Высокое · отражения, свечение и лучи с тенями</option>
          </select>
        </div></div>

        <div class="item-card"><div class="item-info">
          <div class="item-name">⚔️ Сложность игры</div>
          <small style="display:block">В подземельях смена сложности действует со следующего входа.</small><select id="set-diff" style="width:100%;margin-top:6px;padding:6px;background:#161424;color:#fff;border:1px solid #554868;border-radius:6px">
            <option value="easy" ${s.difficulty==='easy'?'selected':''}>Лёгкая (сюжет)</option>
            <option value="normal" ${s.difficulty==='normal'?'selected':''}>Нормальная</option>
            <option value="heroic" ${s.difficulty==='heroic'?'selected':''}>Героическая · атака при 50% HP босса · +25% опыта и золота в данжах</option>
            <option value="nightmare" ${s.difficulty==='nightmare'?'selected':''}>Кошмар · смена атак босса · +50% опыта и золота в данжах</option>
          </select>
        </div></div>

        <div class="item-card"><div class="item-info">
          <div class="item-name">🔭 Дальность прорисовки: <b id="val-draw">${s.drawDistance}м</b></div>
          <input id="set-draw" type="range" min="220" max="750" step="20" value="${s.drawDistance}" style="width:100%;margin-top:6px" />
        </div></div>

        <div class="item-card"><div class="item-info">
          <div class="item-name">🖱️ Чувствительность камеры: <b id="val-sens">${s.mouseSensitivity.toFixed(1)}x</b></div>
          <input id="set-sens" type="range" min="0.4" max="2.0" step="0.1" value="${s.mouseSensitivity}" style="width:100%;margin-top:6px" />
        </div></div>

        <div class="item-card"><div class="item-info">
          <div class="item-name">🎵 Громкость музыки: <b id="val-bgm">${Math.round(s.musicVolume*100)}%</b></div>
          <input id="set-bgm" type="range" min="0" max="1" step="0.05" value="${s.musicVolume}" style="width:100%;margin-top:6px" />
        </div></div>

        <div class="item-card"><div class="item-info">
          <div class="item-name">🔊 Громкость эффектов: <b id="val-sfx">${Math.round(s.sfxVolume*100)}%</b></div>
          <input id="set-sfx" type="range" min="0" max="1" step="0.05" value="${s.sfxVolume}" style="width:100%;margin-top:6px" />
        </div></div>

        <div class="item-card"><div class="item-info">
          <div class="item-name">📐 Масштаб интерфейса: <b id="val-ui">${Math.round(s.uiScale*100)}%</b></div>
          <input id="set-ui" type="range" min="0.85" max="1.15" step="0.05" value="${s.uiScale}" style="width:100%;margin-top:6px" />
        </div></div>

        <div class="item-card"><div class="item-info">
          <div class="item-name">🌿 Плотность травы: <b id="val-fol">${Math.round(s.foliageDensity*100)}%</b></div>
          <input id="set-fol" type="range" min="0.3" max="1.0" step="0.1" value="${s.foliageDensity}" style="width:100%;margin-top:6px" />
        </div></div>
      </div>

      <div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:12px;align-items:center">
        <label style="color:#efe5d4;font-size:13px"><input id="set-shadows" type="checkbox" ${s.shadows?'checked':''}/> Тени</label>
        <label style="color:#efe5d4;font-size:13px"><input id="set-shake" type="checkbox" ${s.cameraShake?'checked':''}/> Тряска камеры</label>
        <label style="color:#efe5d4">Эффекты боя и камеры <input id="set-fx" type="range" min="0" max="1" step="0.1" value="${s.battleFx}"></label>
        <button id="btn-fullscreen" class="fantasy-btn small-btn">⛶ Полноэкранный режим</button>
        <button id="btn-export-save" class="fantasy-btn small-btn">💾 Скачать сейв (.json)</button>
        <button id="btn-import-save" class="fantasy-btn small-btn">📂 Загрузить сейв (.json)</button>
        <input id="input-import-save" type="file" accept=".json" style="display:none" />
      </div>

      <div class="section-label" style="margin-top:14px">⌨️ Переназначение клавиш (нажми на кнопку и затем новую клавишу)</div>
      <div id="keybind-row" style="display:flex;flex-wrap:wrap;gap:8px;margin-top:6px">
        ${Object.entries({ interact:'Взаимодействие', ranged:'Дальняя атака', mount:'Скакун', craft:'Крафт', talents:'Таланты', journal:'Журнал' }).map(([k, lbl]) =>
          `<button class="fantasy-btn small-btn keybind-btn" data-bind="${k}">${lbl}: <b>${s.keybinds[k]}</b></button>`
        ).join('')}
      </div>
    `;

    const bind = (id, fn) => document.getElementById(id)?.addEventListener('input', fn);
    document.getElementById('set-quality')?.addEventListener('change', (e) => { s.quality = e.target.value; this.applyAll(); this.save(); });
    document.getElementById('set-diff')?.addEventListener('change', (e) => { s.difficulty = e.target.value; this.save(); });
    bind('set-draw', (e) => { s.drawDistance = Number(e.target.value); document.getElementById('val-draw').textContent = `${s.drawDistance}м`; this.applyAll(); this.save(); });
    bind('set-sens', (e) => { s.mouseSensitivity = Number(e.target.value); document.getElementById('val-sens').textContent = `${s.mouseSensitivity.toFixed(1)}x`; this.save(); });
    bind('set-bgm', (e) => { s.musicVolume = Number(e.target.value); document.getElementById('val-bgm').textContent = `${Math.round(s.musicVolume*100)}%`; this.applyAll(); this.save(); });
    bind('set-sfx', (e) => { s.sfxVolume = Number(e.target.value); document.getElementById('val-sfx').textContent = `${Math.round(s.sfxVolume*100)}%`; this.applyAll(); this.save(); });
    bind('set-ui', (e) => { s.uiScale = Number(e.target.value); document.getElementById('val-ui').textContent = `${Math.round(s.uiScale*100)}%`; this.applyAll(); this.save(); });
    bind('set-fol', (e) => { s.foliageDensity = Number(e.target.value); document.getElementById('val-fol').textContent = `${Math.round(s.foliageDensity*100)}%`; this.save(); });
    document.getElementById('set-shadows')?.addEventListener('change', (e) => { s.shadows = e.target.checked; this.applyAll(); this.save(); });
    document.getElementById('set-fx')?.addEventListener('input',e=>{s.battleFx=Number(e.target.value);this.save()});
    document.getElementById('set-shake')?.addEventListener('change', (e) => { s.cameraShake = this.game.cameraShake = e.target.checked; localStorage.setItem('bds_camera_shake',s.cameraShake?'on':'off'); this.save(); });
    document.getElementById('btn-fullscreen')?.addEventListener('click', () => {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
      else document.exitFullscreen?.();
    });
    document.getElementById('btn-export-save')?.addEventListener('click', () => {
      if(!this.game.saveGame())return this.game.showBanner('Сохранение недоступно');
      const raw=JSON.stringify(readSlot(this.game.saves.slot).data);
      const blob = new Blob([raw], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `broak-danger-soul-save-${new Date().toISOString().slice(0,10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      this.game.showBanner?.('💾 Файл сохранения успешно скачан!');
    });
    const impIn = document.getElementById('input-import-save');
    document.getElementById('btn-import-save')?.addEventListener('click', () => impIn?.click());
    impIn?.addEventListener('change', (ev) => {
      const file = ev.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const slot=this.game.saves.slot;
          if(!confirm('Заменить прогресс в слоте '+slot+' данными из файла?'))return;
          importSlot(slot,String(reader.result));
          this.game.started=false;
          this.game.showBanner?.('📂 Сохранение загружено! Перезагрузка мира…');
          setTimeout(() => location.reload(), 900);
        } catch {
          this.game.showBanner?.('❌ Неверный формат файла сохранения!');
        }
      };
      reader.readAsText(file);
    });

    body.querySelectorAll('.keybind-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const keyName = btn.dataset.bind;
        btn.innerHTML = 'Нажмите клавишу…';
        const handler = (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          s.keybinds[keyName] = ev.code;
          this.save();
          window.removeEventListener('keydown', handler, true);
          this.renderModal();
        };
        window.addEventListener('keydown', handler, true);
      });
    });
  }
}
