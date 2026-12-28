import { sound } from '../engine/audio.js';

/**
 * SkyrimTwistsSystem (v1.5)
 * Smooth, organic Skyrim-style narrative plot twists, betrayals, foreshadowing & moral dilemmas
 * triggered naturally by player progression across the world (with real consequences & ambushes!).
 */
const STORY_TWISTS = [
  {
    id: 'twist_fort_letter',
    check: (g) => (g.stats?.kills || 0) >= 3 && (g.player?.level || 1) >= 2,
    badge: '📜 СЮЖЕТНЫЙ ПОВОРОТ I · ЗАГОВОР В ФОРТЕ',
    title: 'Перехваченное письмо с печатью Княжьего Форта',
    text: 'Обыскивая павшего разбойника, ты находишь обгоревшее письмо с восковой печатью стражи Форта: «В полночь отоприте врата Башни. Разоритель войдёт в архивиста Мефодия, пока Князь Всеволод ждёт». Внутри Княжьего Форта есть предатель!',
    choices: [
      {
        label: '⚖️ Разоблачить предателя перед Всеволодом (+20% Реп. Руси, +180 🪙, честный путь Света)',
        apply: (g) => {
          g.awardReputation?.('rus', 20);
          g.player.gold = (g.player.gold || 0) + 180;
          g.player.curse = Math.max(0, (g.player.curse || 0) - 15);
          g.showBanner?.('⚖️ Всеволод арестовал заговорщика! Авторитет Руси вырос (+20%).');
        }
      },
      {
        label: '🗡️ Шантажировать заговорщика в тени (+380 🪙, +2 Осколка 💎, но +20% Проклятья)',
        apply: (g) => {
          g.player.gold = (g.player.gold || 0) + 380;
          g.player.shards = (g.player.shards || 0) + 2;
          g.player.curse = Math.min(100, (g.player.curse || 0) + 20);
          g.showBanner?.('🗡️ Предатель откупился золотом и осколками… но шёпот Пепла усилился.');
        }
      }
    ]
  },
  {
    id: 'twist_hermit_shadow',
    check: (g) => (g.progress?.clearedDungeons || []).length >= 1,
    badge: '👁️ СЮЖЕТНЫЙ ПОВОРОТ II · ЗЛОВЕЩЕЕ ВИДЕНИЕ',
    title: 'Рогатая тень Отшельника',
    text: 'Едва ты сжимаешь спасённые листы Кодекса, перед глазами вспыхивает видение: ты снова стоишь в избе Отшельника, но на стене позади твоего наставника от костра ложится не человеческая тень — а тень с двумя огромными рогами и крыльями. Он шепчет: «Неси мне страницы, дитя Первого Писца…».',
    choices: [
      {
        label: '🛡️ Запомнить видение и держать стражу наготове (+250 XP, +2 Зелья Маны)',
        apply: (g) => {
          g.gainXp?.(250);
          g.player.manaPotions = (g.player.manaPotions || 0) + 2;
          g.showBanner?.('👁️ Ты сохранил холодную голову. Тайна Отшельника ещё впереди…');
        }
      },
      {
        label: '🔥 Вглядеться глубже в пламя видения (+350 XP, +1 Талант, но +15% Проклятья)',
        apply: (g) => {
          g.gainXp?.(350);
          g.player.talentPoints = (g.player.talentPoints || 0) + 1;
          g.player.curse = Math.min(100, (g.player.curse || 0) + 15);
          g.showBanner?.('🔥 Видение обожгло разум, но открыло тайную силу (+1 Очко Талантов)!');
        }
      }
    ]
  },
  {
    id: 'twist_malgor_plot',
    check: (g) => (g.player?.pos?.x || 0) < -250,
    badge: '❄️ СЮЖЕТНЫЙ ПОВОРОТ III · ИНТРИГА СЕВЕРОГРАДА',
    title: 'Подложный приказ Советника Малгора',
    text: 'На заснеженном тракте Северограда тебя останавливает раненый гонец: советник Ярла — разоритель Малгор в человеческом обличье — подменил мирную грамоту на объявление войны Руси! Войска выступят на рассвете, если не остановить его.',
    choices: [
      {
        label: '🕊️ Исцелить гонца и доставить правду Ярлу (+25% Доверия Северограда, +2 Хилки)',
        apply: (g) => {
          g.awardReputation?.('ice', 25);
          g.player.potions = (g.player.potions || 0) + 2;
          g.showBanner?.('❄️ Гонец спасён! Ярл Рагнар начинает подозревать Малгора (+25% Доверия).');
        }
      },
      {
        label: '⚔️ Забрать подложный указ себе, чтобы заманить Малгора в ловушку (+300 🪙, +2 Осколка)',
        apply: (g) => {
          g.awardReputation?.('ice', 15);
          g.player.gold = (g.player.gold || 0) + 300;
          g.player.shards = (g.player.shards || 0) + 2;
          g.showBanner?.('⚔️ Ловушка расставлена! Агенты Малгора идут по твоему следу.');
        }
      }
    ]
  },
  {
    id: 'twist_askeladd_deal',
    check: (g) => (g.player?.pos?.x || 0) > 250,
    badge: '🏴‍☠️ СЮЖЕТНЫЙ ПОВОРОТ IV · ДВОЙНАЯ ИГРА ПИРАТА',
    title: 'Тайная сделка Капитана Аскелада',
    text: 'В Золотом Солнцеграде к тебе подходит посланник Капитана Аскелада: пират знает, что Император Святослав хочет казнить его сразу после постройки «Фрегата Небес». Аскелад предлагает тайный союз — и клянётся провести корабль сквозь бури к Небесам.',
    choices: [
      {
        label: '🤝 Заключить тайный пакт с Аскеладом (+30% Пиратов, +400 🪙)',
        apply: (g) => {
          g.awardReputation?.('pirates', 30);
          g.player.gold = (g.player.gold || 0) + 400;
          g.showBanner?.('🏴‍☠️ Пакт скреплён! Пираты Аскелада теперь на твоей стороне.');
        }
      },
      {
        label: '👑 Сообщить Императору Святославу (+30% Солнцеграда, +3 Осколка 💎)',
        apply: (g) => {
          g.awardReputation?.('gold', 30);
          g.player.shards = (g.player.shards || 0) + 3;
          g.showBanner?.('👑 Император щедро наградил за верность (+30% Солнцеграда, +3 💎).');
        }
      }
    ]
  },
  {
    id: 'twist_archangel_truth',
    check: (g) => (g.player?.pos?.y || 0) > 40,
    badge: '☁️ СЮЖЕТНЫЙ ПОВОРОТ V · ТАЙНА РОДА',
    title: 'Признание Небес о крови Первого Писца',
    text: 'На Небесных Островах сияние открывает древнюю истину: столетия назад твой предок-Первый Писец пожертвовал половиной своей бессмертной души, чтобы удержать Врата Разлома закрытыми над Русью. Поэтому Морвэн не смог забрать твою душу целиком — но смог расколоть её на 50 страниц Кодекса.',
    choices: [
      {
        label: '✨ Принять наследие Света (+25% Уважения Хранителя, +2 Очка Талантов)',
        apply: (g) => {
          g.awardReputation?.('god', 25);
          g.player.talentPoints = (g.player.talentPoints || 0) + 2;
          g.showBanner?.('✨ Свет Первого Писца пробудился в твоей крови (+2 Таланта, +25% Небес)!');
        }
      },
      {
        label: '⚖️ Объединить наследие Света и ярость Пепла (+20% Небес, +500 🪙, +3 💎)',
        apply: (g) => {
          g.awardReputation?.('god', 20);
          g.player.gold = (g.player.gold || 0) + 500;
          g.player.shards = (g.player.shards || 0) + 3;
          g.showBanner?.('⚖️ Ты выбрал путь Равновесия — ни Небеса, ни Разлом не сломят тебя!');
        }
      }
    ]
  }
];

export class SkyrimTwistsSystem {
  constructor(game) {
    this.game = game;
    this.seen = new Set();
    this.checkTimer = 3.0;
    this.mountUI();
  }

  getSaveState() {
    return { seen: Array.from(this.seen) };
  }

  loadSaveState(st) {
    if (st && Array.isArray(st.seen)) this.seen = new Set(st.seen);
  }

  mountUI() {
    if (document.getElementById('twist-modal')) return;
    const style = document.createElement('style');
    style.id = 'v150-twist-css';
    style.textContent = `
      #twist-modal {
        position: fixed; inset: 0; z-index: 98; display: none; align-items: center; justify-content: center;
        background: rgba(5, 5, 12, 0.84); backdrop-filter: blur(7px); font-family: system-ui, sans-serif;
      }
      #twist-modal.open { display: flex; }
      .tw-card {
        width: min(640px, 92vw); background: linear-gradient(160deg, #161326, #0d0c18);
        border: 1.5px solid rgba(255, 209, 102, 0.68); border-radius: 18px; padding: 26px;
        color: #f8fafc; box-shadow: 0 24px 68px rgba(0,0,0,0.85);
      }
      .tw-badge { display: inline-block; padding: 4px 11px; border-radius: 99px; background: rgba(255,209,102,0.16); color: #ffd166; font-size: 11px; font-weight: 800; letter-spacing: 0.6px; margin-bottom: 10px; }
      .tw-title { font-size: 22px; margin: 0 0 12px; color: #fff3c4; }
      .tw-text { font-size: 14.5px; line-height: 1.62; color: #dbe4f0; margin-bottom: 20px; }
      .tw-choices { display: flex; flex-direction: column; gap: 10px; }
      .tw-btn {
        background: rgba(255, 255, 255, 0.06); border: 1.5px solid rgba(255, 209, 102, 0.45);
        color: #fef3c7; padding: 12px 16px; border-radius: 11px; font-size: 13.5px; font-weight: 700;
        text-align: left; cursor: pointer; transition: background 0.15s, transform 0.12s;
      }
      .tw-btn:hover { background: rgba(255, 209, 102, 0.18); transform: translateX(3px); border-color: #fde047; }
    `;
    document.head.appendChild(style);

    const m = document.createElement('div');
    m.id = 'twist-modal';
    m.innerHTML = `
      <div class="tw-card">
        <div class="tw-badge" id="tw-badge">СЮЖЕТНЫЙ ПОВОРОТ</div>
        <h2 class="tw-title" id="tw-title"></h2>
        <div class="tw-text" id="tw-text"></div>
        <div class="tw-choices" id="tw-choices"></div>
      </div>
    `;
    document.body.appendChild(m);
  }

  openTwist(tw) {
    this.seen.add(tw.id);
    const m = document.getElementById('twist-modal');
    if (!m) return;
    this.game.modalOpen = true;
    document.getElementById('tw-badge').textContent = tw.badge;
    document.getElementById('tw-title').textContent = tw.title;
    document.getElementById('tw-text').textContent = tw.text;
    const chEl = document.getElementById('tw-choices');
    chEl.innerHTML = '';
    tw.choices.forEach((c) => {
      const b = document.createElement('button');
      b.className = 'tw-btn';
      b.textContent = c.label;
      b.addEventListener('click', () => {
        c.apply(this.game);
        sound.playQuestComplete?.();
        m.classList.remove('open');
        this.game.modalOpen = false;
        this.game.saveGame?.();
      });
      chEl.appendChild(b);
    });
    sound.playDialogueChime?.(0.85);
    m.classList.add('open');
  }

  update(dt) {
    if (!this.game.started || this.game.modalOpen || this.game.player?.dead || this.game.activeDungeon) return;
    this.checkTimer -= dt;
    if (this.checkTimer > 0) return;
    this.checkTimer = 2.5;

    for (const tw of STORY_TWISTS) {
      if (this.seen.has(tw.id)) continue;
      if (tw.check(this.game)) {
        this.openTwist(tw);
        break;
      }
    }
  }
}
