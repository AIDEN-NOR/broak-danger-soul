// Broak Danger Soul — Full 9-Tab Adventure JournalSystem (#5, #6, #7, #9, #10, #11):
// Main Story | Factions & Ranged | 6 Specializations & Elemental Combos | Armor Sets (4/4) |
// Bestiary | World Lore | 50 Bible Pages Collection | Achievements & Stats | Endgame (Tower, 11th Boss, Fortress, NG+, 4 Endings)

import {
  SPECIALIZATIONS,
  ELEMENTAL_COMBOS,
  ARMOR_SETS,
  ENDINGS,
  BIBLE_PAGES_LORE,
  BESTIARY_DATA,
  WORLD_LORE_ENTRIES,
  ACHIEVEMENTS_DATA
} from '../data/rpgSystemsData.js';
import { FACTIONS, RANGED_PERKS } from '../data/factions.js';
import { RESOURCES } from '../data/crafting.js';
import { sound } from '../engine/audio.js';

const TABS = [
  { id: 'story', label: '📜 Сюжет' },
  { id: 'factions', label: '👑 Фракции' },
  { id: 'specs', label: '🔥 Спец. и Комбо' },
  { id: 'sets', label: '🐉 Комплекты' },
  { id: 'pages', label: '📖 50 Листов' },
  { id: 'bestiary', label: '👹 Бестиарий' },
  { id: 'lore', label: '🏛️ История' },
  { id: 'achievements', label: '🏆 Достижения' },
  { id: 'endgame', label: '🌌 Эндгейм' }
];

export class JournalSystem {
  constructor(game) {
    this.game = game;
    this.activeTab = 'story';
  }

  render() {
    const container = document.getElementById('quest-log-list');
    if (!container) return;
    container.innerHTML = '';

    // Tab navigation bar
    const tabBar = document.createElement('div');
    tabBar.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;padding-bottom:8px;border-bottom:1px solid rgba(255,215,120,0.22)';
    TABS.forEach((t) => {
      const btn = document.createElement('button');
      btn.className = `fantasy-btn small-btn ${this.activeTab === t.id ? 'primary' : ''}`;
      btn.textContent = t.label;
      btn.onclick = () => { this.activeTab = t.id; this.render(); };
      tabBar.appendChild(btn);
    });
    container.appendChild(tabBar);

    const body = document.createElement('div');
    body.style.cssText = 'display:flex;flex-direction:column;gap:8px';
    container.appendChild(body);

    const g = this.game;

    if (this.activeTab === 'story') {
      const cleared = g.progress.clearedDungeons || [];
      const iceDone = ['dungeon_cursed_forge', 'dungeon_stargazer_tower', 'dungeon_frost_tomb'].filter((id) => cleared.includes(id)).length;
      const goldDone = ['dungeon_dragon_nest', 'dungeon_amber_caves', 'dungeon_sun_temple'].filter((id) => cleared.includes(id)).length;
      const dragonsSlain = (g.progress.defeatedDragons || []).length;
      const hasEnchanted = g.player.inventory.includes('craft_dragon_armor_enchanted');

      const items = [
        { reg: 'АКТ I (0–3ч) · Русь Света', name: 'Отшельник, 4 Камня, Княжий Форт и Данжи I–III', done: !!g.progress.kingRewardClaimed, meta: 'Соберите 4 Камня, освободите Церковь Форта и зачистите Данжи I–III + Драконов I–II.' },
        { reg: 'АКТ II (3–6ч) · Мир или Война', name: `Советник Малгор (Помощник Демона) и Данжи IV–VI (${iceDone}/3 · ${g.progress.peaceStep||0}/5)`, done: (g.progress.peaceStep||0) >= 5 && !!g.progress.jarlRewardClaimed, meta: 'Вотритесь в доверие к Малгору, разоблачите его и остановите войну.' },
        { reg: 'АКТ III (6–9ч) · Аскелад и «Ковчег Небес»', name: `Пират Аскелад, Архип и Данжи VII–IX (${goldDone}/3 · ${g.progress.shipStep||0}/5)`, done: (g.progress.shipStep||0) >= 5 && !!g.progress.emperorRewardClaimed, meta: 'Договоритесь с Аскеладом и постройте Летучий Корабль у Учёного Архипа.' },
        { reg: 'АКТ IV (9–12ч) · 7 Драконов и Кап-Броня', name: `Победить 7 Драконов (${dragonsSlain}/7) и Зачаровать Драконью Броню [P]`, done: hasEnchanted, meta: 'Соберите 7 Сердец Дракона по 4 континентам, выкуйте и зачаруйте Кап-Броню!' },
        { reg: 'АКТ V (12–15ч) · 3 Части Дьявола и Тайна Отшельника', name: `Части I–II (${Math.min(2, g.progress.devilPartsDefeated || 0)}/2) → Истинный Отшельник на пепелище (${g.progress.devilDefeated ? 'Повержен' : 'Ждёт'}) · Бог (${g.progress.skyQuestStep||0}/5)`, done: !!g.progress.soulRestored, meta: 'Часть I даёт Артефакт «Рука Стража Пепла» (200 блока · 90% в блок), Часть II — «Сердце Затмения» (+30% урона и Второе Дыхание) и раскрывает: 3-я часть — сам ОТШЕЛЬНИК! Вернись к горящей Избе!' },
        { reg: 'Побочные поручения', name: `Случайных событий выполнено: ${g.stats?.eventsCompleted || 0} · Шпион Малгора: ${g.progress.spyResolved ? 'Завершено' : 'Активно'} · Лука: ${g.progress.lukaFunded ? 'Завершено' : 'Активно'}`, done: !!g.progress.spyResolved && !!g.progress.lukaFunded, meta: 'Путешествуйте по континентам, помогайте караванам, деревням и рыцарям!' }
      ];
      items.forEach((q) => {
        const card = document.createElement('div');
        card.className = `item-card ${q.done ? 'rarity-legendary' : 'rarity-rare'}`;
        card.innerHTML = `<div class="item-icon">${q.done ? '✅' : '📜'}</div><div class="item-info"><div class="item-name">[${q.reg}] ${q.name}</div><div class="item-meta">${q.done ? '<b style="color:#7cff9e">Завершено!</b>' : q.meta}</div></div>`;
        body.appendChild(card);
      });
    } else if (this.activeTab === 'factions') {
      const rep = g.player.reputation || {};
      Object.values(FACTIONS).forEach((f) => {
        const val = rep[f.id] || 0;
        const card = document.createElement('div');
        card.className = `item-card ${val >= 100 ? 'rarity-legendary' : 'rarity-rare'}`;
        card.innerHTML = `<div class="item-icon">${f.icon}</div><div class="item-info"><div class="item-name">${f.name} · Авторитет: <b style="color:#ffd740">${val}%</b></div><div class="item-meta">${val >= 100 ? `<b style="color:#7cff9e">АКТИВЕН: ${f.giftName}</b> — ${f.giftDesc}` : `Дар на 100%: ${f.giftName} (${f.giftDesc})`}</div></div>`;
        body.appendChild(card);
      });
      const rHead = document.createElement('div');
      rHead.className = 'section-label';
      rHead.textContent = `🏹 Мастерство Дальнего Боя [X] · Ур. ${g.player.rangedLevel || 1} (${g.player.rangedXp || 0}/${g.player.rangedXpToNext || 60} XP)`;
      body.appendChild(rHead);
      RANGED_PERKS.forEach((p) => {
        const ok = (g.player.rangedLevel || 1) >= p.level;
        const card = document.createElement('div');
        card.className = `item-card ${ok ? 'rarity-epic' : ''}`;
        card.innerHTML = `<div class="item-icon">${ok ? '🏹' : '🔒'}</div><div class="item-info"><div class="item-name">Ур.${p.level} · ${p.name}</div><div class="item-meta">${p.desc}</div></div>`;
        body.appendChild(card);
      });
    } else if (this.activeTab === 'specs') {
      const sHead = document.createElement('div');
      sHead.className = 'section-label';
      sHead.textContent = `Выберите специализацию героя (текущая: ${g.player.specialization ? SPECIALIZATIONS[g.player.specialization]?.name : 'Не выбрана'}):`;
      body.appendChild(sHead);

      Object.values(SPECIALIZATIONS).forEach((sp) => {
        const active = g.player.specialization === sp.id;
        const card = document.createElement('div');
        card.className = `item-card ${active ? 'rarity-legendary' : 'rarity-rare'}`;
        card.style.cursor = 'pointer';
        card.innerHTML = `<div class="item-icon">${sp.icon}</div><div class="item-info"><div class="item-name">${sp.name} ${active ? '<b style="color:#7cff9e">[АКТИВНА]</b>' : ''} · ${sp.style}</div><div class="item-meta">${sp.desc}</div></div>`;
        card.onclick = () => {
          g.player.specialization = sp.id;
          g.getHeroStats();
          sound.playQuestComplete();
          g.showBanner(`${sp.icon} Выбрана специализация: ${sp.name}!`);
          g.saveGame();
          this.render();
        };
        body.appendChild(card);
      });

      const cHead = document.createElement('div');
      cHead.className = 'section-label';
      cHead.style.marginTop = '8px';
      cHead.textContent = '⚡🔥 Комбинации Стихий (применяйте 2 стихии подряд по цели!)';
      body.appendChild(cHead);
      ELEMENTAL_COMBOS.forEach((c) => {
        const card = document.createElement('div');
        card.className = 'item-card rarity-epic';
        card.innerHTML = `<div class="item-icon">✨</div><div class="item-info"><div class="item-name">${c.name}</div><div class="item-meta">${c.desc}</div></div>`;
        body.appendChild(card);
      });
    } else if (this.activeTab === 'sets') {
      const owned = new Set(g.player.setPieces || []);
      const fmtCost = (cost) => Object.entries(cost).map(([k, v]) => `${RESOURCES[k]?.icon || ''}${v}`).join(' ');
      Object.values(ARMOR_SETS).forEach((setDef) => {
        const count = setDef.pieces.filter((p) => owned.has(p.id)).length;
        const h = document.createElement('div');
        h.className = 'section-label';
        h.textContent = `${setDef.icon} ${setDef.name} (${count}/4) · ${setDef.fullSetBonus}`;
        body.appendChild(h);
        setDef.pieces.forEach((p) => {
          const has = owned.has(p.id);
          const canBuy = !has && g.hasResources(p.cost);
          const card = document.createElement('div');
          card.className = `item-card ${has ? 'rarity-legendary' : 'rarity-epic'}`;
          card.style.cursor = canBuy ? 'pointer' : 'default';
          card.innerHTML = `<div class="item-icon">${has ? '✅' : setDef.icon}</div><div class="item-info"><div class="item-name">${p.name}</div><div class="item-meta">${p.effect} · ${has ? '<b style="color:#7cff9e">Собрано!</b>' : `Крафт: <b>${fmtCost(p.cost)}</b> (нажми чтобы выковать)`}</div></div>`;
          if (canBuy) {
            card.onclick = () => {
              g.spendResources(p.cost);
              if (!g.player.setPieces) g.player.setPieces = [];
              g.player.setPieces.push(p.id);
              g.gainCraftingXp(90);
              g.getHeroStats();
              sound.playQuestComplete();
              g.showBanner(`${setDef.icon} Выкована часть комплекта: ${p.name}!`);
              g.saveGame();
              this.render();
            };
          }
          body.appendChild(card);
        });
      });
    } else if (this.activeTab === 'pages') {
      const collected = g.player.pagesCount || 0;
      const pHead = document.createElement('div');
      pHead.className = 'section-label';
      pHead.textContent = `Коллекция Священной Библии: ${collected} / 50 листов · Обложка Библии: ${g.player.hasBibleCover ? '📖 ПОЛУЧЕНА (Книга воссоздана!)' : '🔒 У Истинного Дьявола (Отшельника)'}`;
      body.appendChild(pHead);
      BIBLE_PAGES_LORE.forEach((pg) => {
        const unlocked = pg.num <= collected;
        const card = document.createElement('div');
        card.className = `item-card ${unlocked ? 'rarity-legendary' : ''}`;
        card.innerHTML = `<div class="item-icon">${unlocked ? pg.glyph : '🔒'}</div><div class="item-info"><div class="item-name">${pg.title}</div><div class="item-meta">${unlocked ? pg.text : 'Не найдено — добывается по сюжету и в 10 подземельях.'}</div></div>`;
        body.appendChild(card);
      });
    } else if (this.activeTab === 'bestiary') {
      BESTIARY_DATA.forEach((b) => {
        const card = document.createElement('div');
        card.className = 'item-card rarity-rare';
        card.innerHTML = `<div class="item-icon">${b.icon}</div><div class="item-info"><div class="item-name">${b.name} · <span style="color:#ffd740">${b.region}</span></div><div class="item-meta">Слабость: <b>${b.weakness}</b> · ${b.desc}</div></div>`;
        body.appendChild(card);
      });
    } else if (this.activeTab === 'lore') {
      WORLD_LORE_ENTRIES.forEach((l) => {
        const card = document.createElement('div');
        card.className = 'item-card rarity-epic';
        card.innerHTML = `<div class="item-icon">🏛️</div><div class="item-info"><div class="item-name">${l.title}</div><div class="item-meta">${l.text}</div></div>`;
        body.appendChild(card);
      });
    } else if (this.activeTab === 'achievements') {
      const st = g.stats || {};
      const statCard = document.createElement('div');
      statCard.className = 'item-card rarity-legendary';
      statCard.innerHTML = `<div class="item-icon">📊</div><div class="item-info"><div class="item-name">Статистика прохождения (NG+${g.progress.ngPlusLevel || 0})</div><div class="item-meta">Убито врагов: <b>${st.kills || 0}</b> · Макс. комбо: <b>${st.maxCombo || 0}x</b> · Комбо стихий: <b>${st.elementalCombos || 0}</b> · Событий: <b>${st.eventsCompleted || 0}</b> · Башня: <b>Этаж ${g.progress.towerBestFloor || 0}</b> · Время: <b>${Math.floor((st.playSeconds || 0) / 60)} мин</b></div></div>`;
      body.appendChild(statCard);
      ACHIEVEMENTS_DATA.forEach((a) => {
        const done = a.check(g);
        const card = document.createElement('div');
        card.className = `item-card ${done ? 'rarity-legendary' : ''}`;
        card.innerHTML = `<div class="item-icon">${done ? a.icon : '🔒'}</div><div class="item-info"><div class="item-name">${a.name} ${done ? '<b style="color:#7cff9e">✓</b>' : ''}</div><div class="item-meta">${a.desc}</div></div>`;
        body.appendChild(card);
      });
    } else if (this.activeTab === 'endgame') {
      const ending = g.endgameSys.getUnlockedEnding();
      const endCard = document.createElement('div');
      endCard.className = 'item-card rarity-legendary';
      endCard.innerHTML = `<div class="item-icon">${ending.icon}</div><div class="item-info"><div class="item-name">Текущая ветка Концовки: ${ending.title}</div><div class="item-meta">${ending.epilogue}</div></div>`;
      body.appendChild(endCard);

      const lock=g.endgameSys.challengeLock();
      const actions = [
        { lock, icon: '🗼', title: `Бесконечная Башня Испытаний (Рекорд: Этаж ${g.progress.towerBestFloor || 0})`, desc: 'Сразитесь со стражем следующего этажа за золото, опыт и Осколки!', fn: () => { g.toggleQuestLog(false); g.endgameSys.startTowerFloor(); } },
        { lock, icon: '🌌', title: `Секретный 11-й Босс · Первородная Тень Архангела ${g.progress.secretBossDefeated ? '✓' : ''}`, desc: 'Призовите легендарного 11-го босса прямо на Арену!', fn: () => { g.toggleQuestLog(false); g.endgameSys.summonSecret11thBoss(); } },
        { icon: '🏰', title: `Собственная Крепость Героя (Уровень ${g.progress.fortressLevel || 0}/5)`, desc: 'Отстройте крепость ради постоянной ауры силы (+урона/HP) и Осколков!', fn: () => { g.endgameSys.upgradeFortress(); this.render(); } },
        { icon: '🔥', title: `Новая Игра+ (Текущий ранг: NG+${g.progress.ngPlusLevel || 0})`, desc: 'Сбросьте сюжет с сохранением уровня, вещей, 50 листов и +5 Талантами!', fn: () => { if (!g.progress.devilDefeated || confirm('Начать НГ+ в этом слоте? Сюжет, подземелья и открытия мира сбросятся. Уровень, вещи и собранные листы сохранятся. После перезагрузки нажмите «Продолжить».')) g.endgameSys.startNewGamePlus(); } }
      ];
      actions.forEach((act) => {
        const card = document.createElement('div');
        card.className = 'item-card rarity-epic';
        card.style.cursor = 'pointer';
        card.innerHTML = `<div class="item-icon">${act.icon}</div><div class="item-info"><div class="item-name">${act.title}</div><div class="item-meta">${act.desc}</div></div>`;
        if (act.lock) {
          card.setAttribute('aria-disabled','true');
          card.style.cursor='not-allowed';
          card.querySelector('.item-meta').textContent=act.lock;
        } else card.onclick = act.fn;
        body.appendChild(card);
      });

      const eHead = document.createElement('div');
      eHead.className = 'section-label';
      eHead.textContent = 'Все 4 Концовки Broak Danger Soul';
      body.appendChild(eHead);
      ENDINGS.forEach((e) => {
        const card = document.createElement('div');
        card.className = 'item-card rarity-rare';
        card.innerHTML = `<div class="item-icon">${e.icon}</div><div class="item-info"><div class="item-name">${e.title}</div><div class="item-meta">Условие: ${e.condText}</div></div>`;
        body.appendChild(card);
      });
    }
  }
}
