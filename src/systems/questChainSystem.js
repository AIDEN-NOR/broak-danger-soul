import {regionAt,restriction} from '../game/journey.js';
import {DUNGEONS} from '../data/dungeons.js';
import { sound } from '../engine/audio.js';

/**
 * QuestChainSystem (v1.3) — 32 Handcrafted Multi-Stage Quests across all 5 Regions!
 * Regions: Rus' (8), Ice Severograd (7), Golden Solntsegrad (6), Sky Islands (5), Hell & Finale (6).
 * - Automatic real-time progress tracking (kills, gathers, crafts, dungeons, dragons, rings, regions, pages, rep)
 * - Live collapsible Quest Tracker on HUD (one pinned quest)
 * - Full Quest Book Modal with Region filter tabs & instant Claim Reward buttons
 * - Persisted inside saveGame() / loadSave()!
 */
export const QUEST_CATALOG = [
  // ===== 1. СТАРИННАЯ РУСЬ И КНЯЖИЙ ФОРТ (8 квестов) =====
  {
    id: 'q_rus_1', region: 'rus', regionName: '🌲 Русь',
    title: 'Травы для Торговца Саввы',
    desc: 'Собери 4 ресурса в мире (травы, кристаллы или руду на [E]) по пути к Княжьему Форту.',
    goal: 4, stat: 'gathers',
    reward: { gold: 120, xp: 140, rep: ['rus', 15], potions: 2 }
  },
  {
    id: 'q_rus_2', region: 'rus', regionName: '🌲 Русь',
    title: 'Очистка Княжьего тракта',
    desc: 'Убей 6 врагов в лесах Старинной Руси, чтобы обезопасить дорогу караванам.',
    goal: 6, stat: 'kills',
    reward: { gold: 160, xp: 190, rep: ['rus', 15], shards: 1 }
  },
  {
    id: 'q_rus_3', region: 'rus', regionName: '🌲 Русь',
    title: 'Натиск Разлома',
    desc: 'Одолей 14 противников и ослабь хватку шипунов вокруг Княжьего Форта.',
    goal: 14, stat: 'kills',
    reward: { gold: 240, xp: 280, rep: ['rus', 20], manaPotions: 2 }
  },
  {
    id: 'q_rus_4', region: 'rus', regionName: '🌲 Русь',
    title: 'Первая Закалка и Ремесло',
    desc: 'Скрафти 1 предмет, блюдо или зелье в окне Крафта [P] (или собери 8 ресурсов).',
    goal: 1, stat: 'crafts',
    reward: { gold: 180, xp: 210, rep: ['rus', 15], shards: 1 }
  },
  {
    id: 'q_rus_5', region: 'rus', regionName: '🌲 Русь',
    title: 'Освобождение Одержимого Архива',
    desc: 'Пройди 1-е подземелье Руси и изгони разорителя из стен Княжьего Форта.',
    goal: 1, stat: 'dungeons',
    reward: { gold: 300, xp: 350, rep: ['rus', 20], potions: 2 }
  },
  {
    id: 'q_rus_6', region: 'rus', regionName: '🌲 Русь',
    title: 'Первые Страницы Кодекса',
    desc: 'Собери 5 древних листов Кодекса (📜), чтобы пробудить силу крови Первого Писца.',
    goal: 5, stat: 'pages',
    reward: { gold: 260, xp: 320, rep: ['rus', 15], shards: 2 }
  },
  {
    id: 'q_rus_7', region: 'rus', regionName: '🌲 Русь',
    title: 'Полевая Алхимия',
    desc: 'Используй 3 зелья (Хилка [F], Мана [B] или От огня [N]) в бою.',
    goal: 3, stat: 'potionsUsed',
    reward: { gold: 150, xp: 180, potions: 2, manaPotions: 2 }
  },
  {
    id: 'q_rus_8', region: 'rus', regionName: '🌲 Русь',
    title: 'Герой Старинной Руси',
    desc: 'Зачисти 2 подземелья Руси — это откроет морской путь в Ледяной Североград!',
    goal: 2, stat: 'dungeons',
    reward: { gold: 420, xp: 480, rep: ['rus', 25], shards: 2 }
  },

  // ===== 2. ЛЕДЯНОЙ СЕВЕРОГРАД — II КОРОЛЕВСТВО (7 квестов) =====
  {
    id: 'q_ice_1', region: 'ice', regionName: '❄️ Североград',
    title: 'Посольство на Север',
    desc: 'Прибудь на земли II Королевства — Ледяного Северограда (западный континент).',
    goal: 1, stat: 'visitedIce',
    reward: { gold: 280, xp: 340, rep: ['ice', 20] }
  },
  {
    id: 'q_ice_2', region: 'ice', regionName: '❄️ Североград',
    title: 'Сбор Морозных Кристаллов',
    desc: 'Собери три кристалла [E] на пути от Ледяной Пристани к Северограду.',
    goal: 3, stat: 'iceCrystal',
    reward: { gold: 340, xp: 380, rep: ['ice', 20], manaPotions: 2 }
  },
  {
    id: 'q_ice_3', region: 'ice', regionName: '❄️ Североград',
    title: 'Тени Советника Малгора',
    desc: 'Победи 10 врагов на Ледяном материке или в подземельях IV–VI.',
    goal: 10, stat: 'iceKills',
    reward: { gold: 420, xp: 480, rep: ['ice', 20], shards: 2 }
  },
  {
    id: 'q_ice_4', region: 'ice', regionName: '❄️ Североград',
    title: 'Ледяные Катакомбы',
    desc: 'Освободи одно из подземелий Северограда (IV–VI).',
    goal: 1, stat: 'iceDungeons',
    reward: { gold: 520, xp: 580, rep: ['ice', 20], shards: 2 }
  },
  {
    id: 'q_ice_5', region: 'ice', regionName: '❄️ Североград',
    title: 'Первая Кровь Дракона',
    desc: 'Найди и победи 1-го Древнего Дракона (1/8 🐉), чтобы начать путь к Драконьей Броне.',
    goal: 1, stat: 'dragons',
    reward: { gold: 650, xp: 750, rep: ['ice', 20], shards: 3 }
  },
  {
    id: 'q_ice_6', region: 'ice', regionName: '❄️ Североград',
    title: 'Клятва Ярла Рагнара',
    desc: 'Достигни 100% доверия Ледяного Северограда.',
    goal: 100, stat: 'repIce',
    reward: { gold: 600, xp: 700, shards: 3 }
  },
  {
    id: 'q_ice_7', region: 'ice', regionName: '❄️ Североград',
    title: 'Пакт Двух Королевств',
    desc: 'Зачисти 4 подземелья и помири Русь с Североградом ради 2 Артефактов Мира!',
    goal: 4, stat: 'peaceDungeons',
    reward: { gold: 750, xp: 850, rep: ['rus', 20], shards: 3 }
  },

  // ===== 3. ЗОЛОТОЙ СОЛНЦЕГРАД И ПИРАТЫ — III КОРОЛЕВСТВО (6 квестов) =====
  {
    id: 'q_gold_1', region: 'gold', regionName: '☀️ Солнцеград',
    title: 'Врата Золотой Империи',
    desc: 'Прибудь на восточный континент — в Золотой Солнцеград Императора Святослава.',
    goal: 1, stat: 'visitedGold',
    reward: { gold: 450, xp: 520, rep: ['gold', 20] }
  },
  {
    id: 'q_gold_2', region: 'gold', regionName: '☀️ Солнцеград',
    title: 'Снабжение для Учёного Архипа',
    desc: 'Скрафти в сумме 4 предмета или зелья в [P], помогая Архипу с чертежами Фрегата.',
    goal: 4, stat: 'crafts',
    reward: { gold: 540, xp: 620, rep: ['gold', 25], shards: 2 }
  },
  {
    id: 'q_gold_3', region: 'gold', regionName: '☀️ Солнцеград',
    title: 'Испытание Капитана Аскелада',
    desc: 'Одолей 15 врагов в Золотой Империи или подземельях VII–IX.',
    goal: 15, stat: 'goldKills',
    reward: { gold: 620, xp: 720, rep: ['pirates', 30], shards: 2 }
  },
  {
    id: 'q_gold_4', region: 'gold', regionName: '☀️ Солнцеград',
    title: 'Абордаж на «Фрегате Небес»',
    desc: 'Отбей 3-волновой налёт крылатых шипунов на палубе Летучего Корабля («Бой на Фрегате»).',
    goal: 1, stat: 'skyDeckCleared',
    reward: { gold: 700, xp: 800, rep: ['pirates', 35], shards: 3 }
  },
  {
    id: 'q_gold_5', region: 'gold', regionName: '☀️ Солнцеград',
    title: 'Покоритель Подземелий',
    desc: 'Зачисти 6 подземелий Трёх Королевств, чтобы открыть путь к Небесным Островам.',
    goal: 6, stat: 'dungeons',
    reward: { gold: 880, xp: 960, rep: ['gold', 30], shards: 3 }
  },
  {
    id: 'q_gold_6', region: 'gold', regionName: '☀️ Солнцеград',
    title: 'Великий Спуск Фрегата',
    desc: 'Заверши постройку «Фрегата Небес» с Архипом и Аскеладом.',
    goal: 1, stat: 'shipBuilt',
    reward: { gold: 950, xp: 1100, rep: ['pirates', 35], shards: 4 }
  },

  // ===== 4. НЕБЕСНЫЕ ОСТРОВА ХРАНИТЕЛЯ (5 квестов) =====
  {
    id: 'q_sky_1', region: 'sky', regionName: '☁️ Небеса',
    title: 'Восхождение к Престолу',
    desc: 'Поднимись на Небесные Острова Хранителя на Летучем Корабле «Фрегат Небес».',
    goal: 1, stat: 'visitedSky',
    reward: { gold: 750, xp: 900, rep: ['god', 25] }
  },
  {
    id: 'q_sky_2', region: 'sky', regionName: '☁️ Небеса',
    title: 'Собрание 25 Листов',
    desc: 'Собери половину Кодекса (25/50 📜), чтобы услышать голос Первого Писца.',
    goal: 25, stat: 'pages',
    reward: { gold: 900, xp: 1100, rep: ['god', 25], shards: 4 }
  },
  {
    id: 'q_sky_3', region: 'sky', regionName: '☁️ Небеса',
    title: 'Покровительство и Крылья Хранителя',
    desc: 'Достигни 100% Уважения на Небесных Островах и получи Дар Хранителя — Крылья Первого Писца!',
    goal: 1, stat: 'godWings',
    reward: { gold: 1200, xp: 1400, shards: 5 }
  },
  {
    id: 'q_sky_4', region: 'sky', regionName: '☁️ Небеса',
    title: 'Повелитель Небесных Колец',
    desc: 'Пролети через 3 светящихся воздушных кольца на Крыльях Первого Писца ([Space×2]).',
    goal: 3, stat: 'flightRings',
    reward: { gold: 850, xp: 950, shards: 3 }
  },
  {
    id: 'q_sky_5', region: 'sky', regionName: '☁️ Небеса',
    title: 'Мастер Контрактов',
    desc: 'Выполни и забери награду минимум за 3 контракта на Доске Заказов.',
    goal: 3, stat: 'bountiesClaimed',
    reward: { gold: 900, xp: 1000, shards: 4 }
  },

  // ===== 5. ПЕКЛО РАЗЛОМА, 8 ДРАКОНОВ И ФИНАЛ ОТШЕЛЬНИКА (6 квестов) =====
  {
    id: 'q_hell_1', region: 'hell', regionName: '🔥 Разлом и Финал',
    title: 'Охота на Древних Драконов I',
    desc: 'Победи 4 Древних Драконов (4/8 🐉), чтобы открыть Врата Разлома.',
    goal: 4, stat: 'dragons',
    reward: { gold: 1400, xp: 1600, shards: 5 }
  },
  {
    id: 'q_hell_2', region: 'hell', regionName: '🔥 Разлом и Финал',
    title: 'Защита от Пепельного Пламени',
    desc: 'Выпей 🧊 Зелье Против Горения ([N]) и спустись в Пекло Разлома (южнее -560м).',
    goal: 1, stat: 'antiBurnUsed',
    reward: { gold: 800, xp: 950, potions: 3, manaPotions: 3 }
  },
  {
    id: 'q_hell_3', region: 'hell', regionName: '🔥 Разлом и Финал',
    title: 'Истребитель Восьми Драконов',
    desc: 'Победи всех 8 Древних Драконов (8/8 🐉) ради легендарной Драконьей Брони!',
    goal: 8, stat: 'dragons',
    reward: { gold: 2500, xp: 2800, shards: 8 }
  },
  {
    id: 'q_hell_4', region: 'hell', regionName: '🔥 Разлом и Финал',
    title: 'Расколотая Душа: Часть I',
    desc: 'Победи Первую Часть Души Морвэна и впитай артефакт «Рука Стража Пепла» (200 Блока).',
    goal: 1, stat: 'devilParts',
    reward: { gold: 1800, xp: 2200, shards: 6 }
  },
  {
    id: 'q_hell_5', region: 'hell', regionName: '🔥 Разлом и Финал',
    title: 'Поглощённая Тьма: Часть II',
    desc: 'Одолей усиленную Вторую Часть Души Морвэна и получи «Сердце Затмения».',
    goal: 2, stat: 'devilParts',
    reward: { gold: 2600, xp: 3200, shards: 8 }
  },
  {
    id: 'q_hell_6', region: 'hell', regionName: '🔥 Разлом и Финал',
    title: 'Пылающая Изба · Истинный Отшельник',
    desc: 'Вернись на горящую стартовую локацию, победи Третью Часть Морвэна и верни Обложку Кодекса!',
    goal: 3, stat: 'devilParts',
    reward: { gold: 5000, xp: 6000, shards: 15 }
  }
];

export class QuestChainSystem {
  constructor(game) {
    this.game = game;
    this.counters = {
      gathers: 0,
      crafts: 0,
      potionsUsed: 0,
      antiBurnUsed: 0,
      flightRings: 0,
      visitedIce: 0,
      visitedGold: 0,
      visitedSky: 0
    };
    this.claimed = new Set();
    this.activeFilter = 'all';
    this.trackerCollapsed = false;
    this.pinned = null;
    this.mountUI();
  }

  getSaveState() {
    return {
      counters: { ...this.counters },
      pinned:this.pinned,
      claimed: Array.from(this.claimed)
    };
  }

  loadSaveState(st) {
    this.pinned = st?.pinned ?? null;
    if (!st) return;
    if (st.counters) this.counters = { ...this.counters, ...st.counters };
    // Migrate visits only when a cleared dungeon confirms the old coordinate test.
    for(const id of ['ice','gold','devil']){
      if(DUNGEONS.some(d=>d.continent===id&&this.game.progress.clearedDungeons.includes(d.id)))
        this.counters['arrived_'+(id==='devil'?'hell':id)]=1;
    }
    if (Array.isArray(st.claimed)) this.claimed = new Set(st.claimed);
  }

  recordEvent(key, amount = 1) {
    if(key==='regionalKills'){
      const g=this.game,p=g.player.pos;
      const region=g.activeDungeon?.def.continent||regionAt(p.x,p.z);
      if(!['ice','gold'].includes(region))return;
      key=region+'Kills';
    }
    this.counters[key] = (this.counters[key] || 0) + amount;
  }

  getStatValue(stat) {
    const pl = this.game.player || {};
    const pr = this.game.progress || {};
    switch (stat) {
      case 'iceDungeons': return DUNGEONS.filter(d=>d.continent==='ice'&&pr.clearedDungeons?.includes(d.id)).length;
      case 'peaceDungeons': return pr.peaceStep>=5?pr.clearedDungeons.length:0;
      case 'kills': return this.game.stats?.kills || 0;
      case 'dungeons': return (pr.clearedDungeons || []).length;
      case 'pages': return pl.pagesCount || 0;
      case 'dragons': return (pr.defeatedDragons || []).length;
      case 'repIce': return pl.reputation?.ice || 0;
      case 'devilParts': return pr.devilPartsDefeated || 0;
      case 'shipBuilt': return (pr.shipStep || 0) >= 5 ? 1 : 0;
      case 'godWings': return this.game.wingFlightSys?.isUnlocked() ? 1 : 0;
      case 'skyDeckCleared': return this.game.companionBountySys?.skyDeckCleared ? 1 : 0;
      case 'bountiesClaimed': return this.game.companionBountySys?.claimedBounties?.size || 0;
      default: return this.counters[stat] || 0;
    }
  }

  mountUI() {
    if (document.getElementById('quest-tracker-hud')) return;
    const style = document.createElement('style');
    style.id = 'v130-questchain-css';
    style.textContent = `
      #quest-tracker-hud {
        position: fixed; top: 205px; left: 16px; width: 256px; z-index: 41;
        background: rgba(11, 13, 22, 0.84); border: 1px solid rgba(255, 206, 102, 0.42);
        border-radius: 12px; padding: 9px 11px; color: #f1f5f9;
        font-family: system-ui, sans-serif; display: none; backdrop-filter: blur(5px);
        box-shadow: 0 8px 24px rgba(0,0,0,0.48);
      }
      body.quiet-screen #quest-tracker-hud,
      body:has(dialog[open]) #quest-tracker-hud {display:none!important}
      #quest-tracker-hud:not(.pinned) {width:auto;padding:6px 9px}
      #quest-tracker-hud:not(.pinned) .qt-head {margin:0;gap:12px}
      .qb-pin {display:block;margin:6px 0 0 auto;white-space:nowrap}
      .qb-pin[aria-pressed=true] {color:#ffd675;border-color:#ffd675}
      .qt-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; cursor: pointer; }
      .qt-title { font-size: 11.5px; font-weight: 800; color: #ffd166; }
      .qt-open-btn { background: rgba(255,209,102,0.18); border: 1px solid rgba(255,209,102,0.48); color: #fff3c4; font-size: 10px; font-weight: 800; padding: 2px 7px; border-radius: 6px; cursor: pointer; }
      .qt-item { font-size: 11px; padding: 5px 6px; border-radius: 7px; background: rgba(255,255,255,0.04); margin-bottom: 5px; border-left: 2.5px solid #f59e0b; }
      .qt-item.ready { border-left-color: #4ade80; background: rgba(74,222,128,0.11); cursor: pointer; }
      .qt-item-name { font-weight: 700; color: #fef3c7; }
      .qt-item-prog { font-size: 10px; color: #94a3b8; margin-top: 2px; display: flex; justify-content: space-between; }

      #quest-book-modal {
        position: fixed; inset: 0; z-index: 94; display: none; align-items: center; justify-content: center;
        background: rgba(5, 6, 14, 0.82); backdrop-filter: blur(6px); font-family: system-ui, sans-serif;
      }
      #quest-book-modal.open { display: flex; }
      .qb-card {
        width: min(820px, 95vw); max-height: 86vh; display: flex; flex-direction: column;
        background: #111020; border: 1.5px solid rgba(255, 214, 102, 0.62);
        border-radius: 16px; padding: 20px; color: #f8fafc; box-shadow: 0 24px 64px rgba(0,0,0,0.85);
      }
      .qb-tabs { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px; }
      .qb-tab { background: rgba(255,255,255,0.07); border: 1px solid rgba(255,255,255,0.15); color: #e2e8f0; padding: 5px 11px; border-radius: 8px; font-size: 12px; font-weight: 700; cursor: pointer; }
      .qb-tab.active { background: linear-gradient(135deg, #f59e0b, #ea580c); color: #fff; border-color: #fde047; }
      .qb-list { overflow-y: auto; flex: 1; padding-right: 4px; }
      .qb-row { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 11px 13px; border-radius: 11px; margin-bottom: 8px; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.1); }
      .qb-row.ready { border-color: rgba(74,222,128,0.65); background: rgba(74,222,128,0.08); }
      .qb-row.claimed { opacity: 0.56; }
      .qb-claim { background: linear-gradient(135deg, #22c55e, #16a34a); color: #fff; border: none; padding: 7px 14px; border-radius: 8px; font-weight: 800; font-size: 12px; cursor: pointer; white-space: nowrap; }
      .qb-claim:disabled { background: #334155; opacity: 0.65; cursor: not-allowed; }
    `;
    document.head.appendChild(style);

    const hud = document.createElement('div');
    hud.id = 'quest-tracker-hud';
    hud.innerHTML = `
      <div class="qt-head" id="qt-head">
        <span class="qt-title" id="qt-title">📖 Квесты (0/32)</span>
        <button class="qt-open-btn" id="qt-open-all">Журнал</button>
      </div>
      <div id="qt-body"></div>
    `;
    document.body.appendChild(hud);
    document.getElementById('qt-open-all')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.openQuestBook();
    });
    document.getElementById('qt-head')?.addEventListener('click', () => {
      if(!this.pinned)return this.openQuestBook();
      this.trackerCollapsed = !this.trackerCollapsed;
      const body = document.getElementById('qt-body');
      if (body) body.style.display = this.trackerCollapsed ? 'none' : 'block';
    });

    const modal = document.createElement('div');
    modal.id = 'quest-book-modal';
    modal.innerHTML = `
      <div class="qb-card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
          <div>
            <h2 style="margin:0;color:#ffd166;font-size:20px">📖 Книга Квестов · 32 Задания Мира</h2>
            <div id="qb-sub" style="font-size:12px;color:#cbd5e1;margin-top:2px">Выполняй задания всех 5 регионов — получай золото, опыт, осколки и доверие королевств!</div>
          </div>
          <button id="qb-close" class="qb-claim" style="background:#334155">Закрыть</button>
        </div>
        <div class="qb-tabs" id="qb-tabs"></div>
        <div class="qb-list" id="qb-list"></div>
      </div>
    `;
    document.body.appendChild(modal);
    document.getElementById('qb-close')?.addEventListener('click', () => {
      modal.classList.remove('open');
      this.game.modalOpen = false;
    });
  }

  available(q){
    return q.region==='rus'||this.claimed.has(q.id)||!!this.counters['arrived_'+q.region];
  }

  claimQuest(id) {
    const q = QUEST_CATALOG.find((x) => x.id === id);
    if (!q || !this.available(q) || this.claimed.has(id)) return;
    if (this.getStatValue(q.stat) < q.goal) return;
    this.claimed.add(id);
    if(this.pinned===id)this.pinned=null;
    const r = q.reward || {};
    const pl = this.game.player;
    if (r.gold) pl.gold = (pl.gold || 0) + r.gold;
    if (r.xp) this.game.gainXp?.(r.xp);
    if (r.shards) pl.shards = (pl.shards || 0) + r.shards;
    if (r.potions) pl.potions = (pl.potions || 0) + r.potions;
    if (r.manaPotions) pl.manaPotions = (pl.manaPotions || 0) + r.manaPotions;
    if (r.rep) this.game.awardReputation?.(r.rep[0], r.rep[1]);
    sound.playQuestComplete?.();
    this.game.showBanner?.(`📖✅ КВЕСТ ВЫПОЛНЕН: «${q.title}»! (+${r.gold || 0} 🪙, +${r.xp || 0} XP)`);
    this.game.saveGame?.();
    this.renderQuestBook();
  }

  openQuestBook() {
    const modal = document.getElementById('quest-book-modal');
    if (!modal) return;
    this.game.modalOpen = true;
    this.renderQuestBook();
    modal.classList.add('open');
  }

  renderQuestBook() {
    const tabsEl = document.getElementById('qb-tabs');
    const listEl = document.getElementById('qb-list');
    const subEl = document.getElementById('qb-sub');
    if (!tabsEl || !listEl) return;

    const tabs = [
      ['all', `Все (${QUEST_CATALOG.length})`],
      ['rus', '🌲 Русь (8)'],
      ['ice', '❄️ Североград (7)'],
      ['gold', '☀️ Солнцеград (6)'],
      ['sky', '☁️ Небеса (5)'],
      ['hell', '🔥 Разлом и Финал (6)']
    ];
    tabsEl.innerHTML = tabs.map(([k, lbl]) =>
      `<button class="qb-tab ${this.activeFilter === k ? 'active' : ''}" data-qtab="${k}">${lbl}</button>`
    ).join('');
    tabsEl.querySelectorAll('[data-qtab]').forEach((b) => {
      b.addEventListener('click', () => {
        this.activeFilter = b.dataset.qtab;
        this.renderQuestBook();
      });
    });

    if (subEl) subEl.textContent = `Выполнено: ${this.claimed.size} / ${QUEST_CATALOG.length} заданий · Выбирай регион и забирай награды!`;

    const shown = this.activeFilter === 'all' ? QUEST_CATALOG : QUEST_CATALOG.filter((q) => q.region === this.activeFilter);
    listEl.innerHTML = shown.map((q) => {
      const cur = Math.min(q.goal, this.getStatValue(q.stat));
      const ready = this.available(q) && cur >= q.goal && !this.claimed.has(q.id);
      const done = this.claimed.has(q.id);
      const r = q.reward || {};
      const rewParts = [];
      if (r.gold) rewParts.push(`+${r.gold} 🪙`);
      if (r.xp) rewParts.push(`+${r.xp} XP`);
      if (r.shards) rewParts.push(`+${r.shards} 💎`);
      if (r.rep) rewParts.push(`+${r.rep[1]}% Реп.`);
      if (r.potions) rewParts.push(`+${r.potions} 🧪`);
      if (r.manaPotions) rewParts.push(`+${r.manaPotions} 💧`);
      return `
        <div class="qb-row ${ready ? 'ready' : done ? 'claimed' : ''}">
          <div>
            <div style="font-size:10.5px;color:#93c5fd;font-weight:700">${q.regionName}</div>
            <div style="font-weight:800;font-size:14px;color:${done ? '#86efac' : '#ffe6a7'}">${done ? '✅ ' : ''}${q.title}</div>
            <div style="font-size:12px;color:#cbd5e1;margin-top:2px">${q.desc}</div>
            <div style="font-size:11.5px;color:#86efac;margin-top:4px">Награда: ${rewParts.join(' · ')}</div>
          </div>
          <div style="text-align:right">
            <div style="font-size:12px;font-weight:800;color:#fde047;margin-bottom:5px">${cur} / ${q.goal}</div>
            <button class="qb-claim" data-qclaim="${q.id}" ${!ready ? 'disabled' : ''}>
              ${done ? 'Сдано ✓' : ready ? 'Забрать!' : this.available(q)?'В работе':'Посети регион'}
            </button>
            ${!done && this.available(q) ? `<button class="qb-tab qb-pin" data-pin="${q.id}" aria-pressed="${this.pinned===q.id}">${this.pinned===q.id?'Снять с экрана':'На экран'}</button>` : ''}
          </div>
        </div>
      `;
    }).join('');

    listEl.querySelectorAll('[data-pin]').forEach(button=>{
      button.onclick=()=>{
        this.pinned=this.pinned===button.dataset.pin?null:button.dataset.pin;
        this.trackerCollapsed=false;
        document.getElementById('qt-body').style.display='block';
        this.update();
        this.renderQuestBook();
        this.game.saveGame();
      };
    });
    listEl.querySelectorAll('[data-qclaim]').forEach((b) => {
      b.addEventListener('click', () => this.claimQuest(b.dataset.qclaim));
    });
  }

  update() {
    const hud = document.getElementById('quest-tracker-hud');
    if (hud) hud.style.display = this.game.started && this.game.progress.hermitPageClaimed && !this.game.modalOpen ? 'block' : 'none';
    if (!this.game.started || !this.game.player?.pos) return;

    const g=this.game,p=g.player.pos;
    const region=g.activeDungeon?.def.continent||regionAt(p.x,p.z);
    if(region&&!g.airshipFlight&&!restriction(region,g.progress)){
      this.counters['arrived_'+(region==='devil'?'hell':region)]=1;
      const key={ice:'visitedIce',gold:'visitedGold',sky:'visitedSky'}[region];
      if(key)this.counters[key]=1;
    }
    const active=QUEST_CATALOG.filter(q=>this.available(q)&&!this.claimed.has(q.id));
    const ready=active.filter(q=>this.getStatValue(q.stat)>=q.goal);
    const titleEl = document.getElementById('qt-title');
    const label=ready.length ? '✓ Награды · '+ready.length : 'Задания';
    if(titleEl && titleEl.textContent!==label)titleEl.textContent=label;
    const pinned=active.filter(q=>q.id===this.pinned);
    hud?.classList.toggle('pinned',pinned.length>0);
    if (this.trackerCollapsed) return;
    const body = document.getElementById('qt-body');
    if (!body) return;
    const stamp=pinned.map(q=>q.id+':'+this.getStatValue(q.stat)).join('|');
    if(this.stamp===stamp)return;
    this.stamp=stamp;
    body.innerHTML = pinned.map((q) => {
      const cur = Math.min(q.goal, this.getStatValue(q.stat));
      const isReady = cur >= q.goal;
      return `
        <div class="qt-item ${isReady ? 'ready' : ''}" data-quick-claim="${q.id}">
          <div class="qt-item-name">${isReady ? '✅ ' : '• '}${q.title}</div>
          <div class="qt-item-prog">
            <span>${q.regionName}</span>
            <b>${isReady ? 'Нажми забрать!' : `${cur}/${q.goal}`}</b>
          </div>
        </div>
      `;
    }).join('');
    body.querySelectorAll('[data-quick-claim]').forEach((el) => {
      el.addEventListener('click', () => {
        const id = el.dataset.quickClaim;
        const q = QUEST_CATALOG.find((x) => x.id === id);
        if (q && this.getStatValue(q.stat) >= q.goal) this.claimQuest(id);
        else this.openQuestBook();
      });
    });
  }
}
