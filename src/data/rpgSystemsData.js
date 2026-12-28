// Broak Danger Soul — v0.22 Modular RPG Data:
// 6 Specializations, 4 Elemental Combos, Full 4-Piece Armor Sets, 4 Endings,
// 50 Illustrated Lore Bible Pages, Bestiary, World Lore & Achievements

export const SPECIALIZATIONS = {
  ash_mage: {
    id: 'ash_mage',
    name: 'Маг Пепла',
    icon: '🔥',
    style: 'Огненные взрывы и поджигание',
    bonus: { damage: 28, fireMult: 1.35, burnDps: 18 },
    desc: '+35% урона огнём, поджигает врагов (18 урона/сек), +28 к урону.'
  },
  storm_lord: {
    id: 'storm_lord',
    name: 'Повелитель Грозы',
    icon: '⚡',
    style: 'Цепные молнии и высокая скорость',
    bonus: { speed: 2.2, cdr: 0.18, crit: 0.14 },
    desc: '+2.2 скорости, -18% перезарядки скиллов, +14% крит, цепные разряды.'
  },
  frost_warden: {
    id: 'frost_warden',
    name: 'Хранитель Льда',
    icon: '❄️',
    style: 'Заморозка и контроль противников',
    bonus: { defense: 0.20, maxHp: 180, frostControl: true },
    desc: '+20% защиты, +180 HP, атаки замедляют и замораживают врагов.'
  },
  light_warrior: {
    id: 'light_warrior',
    name: 'Воин Света',
    icon: '✨',
    style: 'Щиты, лечение и древний урон',
    bonus: { healMult: 0.45, defense: 0.16, maxHp: 140, damage: 18 },
    desc: '+45% силы исцеления, +16% защиты, +140 HP, древний урон.'
  },
  soul_eater: {
    id: 'soul_eater',
    name: 'Пожиратель Душ',
    icon: '🩸',
    style: 'Вампиризм и жертвование здоровьем',
    bonus: { lifesteal: 0.16, damage: 38, crit: 0.12 },
    desc: '+16% вампиризма, +38 урона, +12% крит (сила тьмы усиливает облик!).'
  },
  dragon_heir: {
    id: 'dragon_heir',
    name: 'Наследник Дракона',
    icon: '🐉',
    style: 'Драконьи способности и трансформация',
    bonus: { bossDamageMult: 0.25, maxHp: 220, damage: 25, fireResist: 0.35 },
    desc: '+25% урона по боссам, +220 HP, +35% защиты от огня, усиливает Облик Дракона!'
  }
};

// 4 Elemental Combo Reactions (triggered when combining two elements on a target!)
export const ELEMENTAL_COMBOS = [
  {id:'shatter',elements:['ice','lightning'],name:'Раскол',color:0x9deaff,aoeRadius:4,mult:1.28,stun:1.1,desc:'Лёд + молния · осколки оглушают врагов'},
  {id:'blackfire',elements:['dark','fire'],name:'Чёрное пламя',color:0xb750ff,aoeRadius:5,mult:1.48,desc:'Тьма + огонь · пробивает защиту'},
  {id:'blizzard',elements:['ice','air'],name:'Метель',color:0x77bbff,aoeRadius:7,mult:.85,stun:2,desc:'Лёд + ветер · заморозка'},
  {id:'bloodburst',elements:['blood','fire'],name:'Кровавый взрыв',color:0xff2751,aoeRadius:5,mult:1.15,desc:'Кровь + огонь · восстанавливает здоровье'},
  {
    id: 'electro_shock',
    elements: ['water', 'lightning'],
    name: '⚡💧 ЭЛЕКТРИЧЕСКИЙ РАЗРЯД!',
    color: 0x56dcff,
    aoeRadius: 7.0,
    mult: 1.55,
    stun: 1.5,
    desc: 'Вода + Молния: цепной разряд по группе врагов + оглушение!'
  },
  {
    id: 'steam_blast',
    elements: ['ice', 'fire'],
    name: '🔥❄️ ПАРОВОЙ ВЗРЫВ!',
    color: 0xffb86c,
    aoeRadius: 6.2,
    mult: 1.75,
    stun: 0.8,
    desc: 'Лёд + Огонь: взрыв обжигающего пара с огромным уроном!'
  },
  {
    id: 'fire_tornado',
    elements: ['fire', 'air'],
    name: '🔥🌪️ ОГНЕННЫЙ СМЕРЧ!',
    color: 0xff5a1f,
    aoeRadius: 7.5,
    mult: 1.65,
    stun: 1.0,
    desc: 'Огонь + Ветер: пылающий вихрь, поджигающий всех вокруг!'
  },
  {
    id: 'soul_rend',
    elements: ['light', 'dark'],
    name: '✨🌋 РАЗРЫВ ДУШИ!',
    color: 0xd946ef,
    aoeRadius: 6.5,
    mult: 2.0,
    stun: 1.8,
    desc: 'Свет + Тьма: сокрушительный удар двойной природы Первого Писца!'
  }
];

// Full 4-Piece Armor Sets (Helmet / Chest / Gloves / Boots + 4/4 Set Transformation!)
export const ARMOR_SETS = {
  ancient_dragon: {
    id: 'ancient_dragon',
    name: 'Комплект Древнего Дракона',
    icon: '🐉',
    pieces: [
      { id: 'dragon_helm', slot: 'helm', name: 'Шлем Древнего Дракона', effect: 'Сопротивление огню +35%, +120 HP', stats: { maxHp: 120, defense: 0.08 }, cost: { dragon_scale: 2, iron_ore: 3 } },
      { id: 'dragon_chest', slot: 'chest', name: 'Нагрудник Древнего Дракона', effect: 'Повышенная защита +18%, +220 HP', stats: { maxHp: 220, defense: 0.18 }, cost: { dragon_scale: 3, gold_ingot: 3 } },
      { id: 'dragon_gloves', slot: 'gloves', name: 'Перчатки Древнего Дракона', effect: 'Усиление огненных заклинаний +30%, +28 урона', stats: { damage: 28, crit: 0.08 }, cost: { dragon_scale: 2, frost_crystal: 2 } },
      { id: 'dragon_boots', slot: 'boots', name: 'Сапоги Древнего Дракона', effect: 'Огненный след после рывка [Shift], +2.0 скорости', stats: { speed: 2.0, fireTrail: true }, cost: { dragon_scale: 2, gold_ingot: 2 } }
    ],
    fullSetBonus: 'Полный комплект (4/4): открывает временный ОБЛИК ДРАКОНА [U] (+100% урона, полёт пламени, огненное дыхание на 15с)!'
  },
  frost_jarl: {
    id: 'frost_jarl',
    name: 'Комплект Ледяного Ярла',
    icon: '❄️',
    pieces: [
      { id: 'frost_helm', slot: 'helm', name: 'Венец Северограда', effect: '+90 HP, +8% защиты', stats: { maxHp: 90, defense: 0.08 }, cost: { frost_crystal: 3, iron_ore: 2 } },
      { id: 'frost_chest', slot: 'chest', name: 'Кираса Вечной Стужи', effect: '+160 HP, +14% защиты', stats: { maxHp: 160, defense: 0.14 }, cost: { frost_crystal: 4, iron_ore: 3 } },
      { id: 'frost_gloves', slot: 'gloves', name: 'Рукавицы Вьюги', effect: '+18 урона, +10% крит', stats: { damage: 18, crit: 0.10 }, cost: { frost_crystal: 3, honey: 1 } },
      { id: 'frost_boots', slot: 'boots', name: 'Сапоги Ледяного Шага', effect: '+1.8 скорости, -10% КД', stats: { speed: 1.8, cdr: 0.10 }, cost: { frost_crystal: 3, herbs: 2 } }
    ],
    fullSetBonus: 'Полный комплект (4/4): ледяная аура замедляет всех врагов рядом и даёт +25% крита!'
  }
};

// 4 Story Endings with distinct conditions!
export const ENDINGS = [
  {
    id: 'true_ending',
    icon: '📖',
    title: 'Истинная Концовка · Кровь Первого Писца',
    condText: 'Собрать все 50 листов Кодекса (3 по сюжету и 47 в 12 подземельях) + Обложку Кодекса от Отшельника и восстановить душу у Хранителя.',
    epilogue: 'Все 50 листов воссоединились в Единую Книгу. Тайна твоего рода раскрыта: ты — прямой наследник Первого Первого Писца. Морвэн низвергнут, три королевства и пираты живут в вечном мире, а свет твоей души хранит все четыре континента.'
  },
  {
    id: 'ascension',
    icon: '🕊️',
    title: 'Вознесение · Хранитель Света',
    condText: 'Сохранить человечность (путь Света / милосердие) и завершить испытания на Небесных Островах.',
    epilogue: 'Ты отказался от тьмы и прошёл все 5 испытаний Хранителя. Обгоревшая рука исцелена, рог исчез, и ты вознёсся на Небесные Острова как новый Хранитель Древней Руси.'
  },
  {
    id: 'new_devil',
    icon: '🌋',
    title: 'Новый Морвэн · Владыка Пепла',
    condText: 'Принять путь Пепла/Тьмы, использовать Тёмную Сущность и свергнуть Морвэна.',
    epilogue: 'Победив прежнего Владыку Сделки, ты поглотил его корону и пламя Бездны. Теперь Тёмная Сущность подчинилась твоей воле — ты стал новым, справедливым, но грозным Правителем Разлома.'
  },
  {
    id: 'balance',
    icon: '⚖️',
    title: 'Равновесие · Властелин Света и Пепла',
    condText: 'Объединить силы Света и Пепла, помирить королевства и одолеть Морвэна.',
    epilogue: 'Ты не стал ни стражем, ни разорителем. В твоей груди навеки примирились Небесный Свет и Огонь Пепла, став стражем равновесия между мирами людей, Адом и Небесами.'
  }
];

// Generate all 50 Illustrated Lore Fragments for the 50 Bible Pages Collection!
const PAGE_CHAPTERS = [
  'Сотворение Руси', 'Завет Первого Первого Писца', 'Тень под Скрипторием', 'Сделка у Свечи', 'Пепел и Пергамент',
  'Клятва Отшельника', 'Легенда о Княжьем Форте', 'Захват Архивиста Мефодия', 'Четыре Камня Стихий', 'Искра Горна'
];
export const BIBLE_PAGES_LORE = Array.from({ length: 50 }, (_, i) => {
  const num = i + 1;
  const chap = PAGE_CHAPTERS[Math.floor(i / 5) % PAGE_CHAPTERS.length];
  return {
    num,
    title: `Лист ${num} · ${chap}`,
    glyph: ['📜', '🔥', '⚡', '💧', '🌪️', '🐉', '👑', '❄️', '☀️', '🕊️'][i % 10],
    text: num === 1
      ? '«Первый уцелевший лист, вырванный Отшельником из пепла. На нём сохранилась золотая печать твоего архива.»'
      : num === 2
        ? '«Лист из Княжьего Форта Всеволода: Морвэн пытался сжечь его руками одержимого смотрителя, но свет не угас.»'
        : num === 50
          ? '«Последняя страница: в крови простодушного переписчика течёт свет Первого Писца — именно поэтому тьма не смогла поглотить его душу целиком.»'
          : `«Фрагмент №${num} из главы "${chap}": хроника древних королевств, 8 драконов и великой борьбы между Светом Небес и Пеплом Бездны.»`
  };
});

export const BESTIARY_DATA = [
  { id: 'imp', name: 'Лесной Шипун', icon: '👹', region: 'Континент I', weakness: 'Свет / Огонь', desc: 'Мелкий слуга Разлома, нападающий стаями в Чёрном Бору.' },
  { id: 'wolf', name: 'Осквернённый Разбойник', icon: '🐺', region: 'Континенты I–II', weakness: 'Молния', desc: 'Быстрый хищник и мародёр, заражённый пеплом проклятия.' },
  { id: 'elite_knight', name: 'Проклятый Витязь', icon: '⚔️', region: 'Крепости и Данжи', weakness: 'Вода + Молния', desc: 'Тяжёлый воин в заколдованной броне с сокрушительными ударами.' },
  { id: 'possessed_priest', name: 'Одержимый Архивист Мефодий', icon: '🏰', region: 'Башня Княжьего Форта', weakness: 'Свет', desc: 'Смотритель архива, чей разум временно захватил Морвэн.' },
  { id: 'malgor_demon_boss', name: 'Советник Малгор · Помощник Разорителя', icon: '🦹', region: 'Североград (Конт. II)', weakness: 'Свет + Тьма', desc: 'Тайный агент Морвэна при дворе Ярла Рагнара, разжигавший войну.' },
  { id: 'dragon_boss', name: '8 Древних Драконов', icon: '🐉', region: 'Все 4 Континента', weakness: 'Лёд + Огонь', desc: 'Могучие крылатые исполины. Их сердца нужны для Зачарованной Драконьей Брони.' },
  { id: 'boss_the_devil', name: 'МОРВЭН · Владыка Пепла', icon: '🌋', region: 'Континент IV · Данж X', weakness: 'Зачарованная Драконья Броня', desc: 'Главный злодей, разорвавший Кодекс. Щит Разлома пробивается только Кап-Бронёй.' },
  { id: 'secret_archangel_shadow', name: 'Секретный 11-й Босс · Первородная Тень Первого Писца', icon: '🌌', region: 'Эндгейм · Арена Боссов', weakness: 'Все комбинации стихий', desc: 'Тайный страж после финала — отражение древней мощи самого Первого Писца.' }
];

export const WORLD_LORE_ENTRIES = [
  { title: 'Раскол Души и Кровь Первого Писца', text: 'Тысячу лет назад Первый Писец спустился в земли Древней Руси и оставил усиленную линию крови. Простодушный переписчик не знал о своём наследии, пока Морвэн не попытался забрать его душу.' },
  { title: 'Три Королевства и Пиратское Море', text: 'Русь Света, Ледяной Североград и Золотой Солнцеград веками торговали по воздуху, пока слуги Морвэна не начали сеять вражду и не натравили пиратов Аскелада на имперские верфи.' },
  { title: 'Восемь Древних Драконов', text: 'Восемь драконов охраняют стихийные узлы мира. Только воин, одолевший всех восьмерых и зачаровавший Драконью Броню их сердцами, способен выдержать жар Острова Морвэна.' },
  { title: 'Небесные Острова Хранителя', text: 'Парящие над облаками золотые острова, куда может подняться лишь Великий Летучий Корабль «Фрегат Небес» после искоренения зла.' }
];

export const ACHIEVEMENTS_DATA = [
  { id: 'ach_first_page', icon: '📜', name: 'Первый Лист', desc: 'Получите 1-й лист Кодекса от Отшельника.', check: (g) => g.player.pagesCount >= 1 },
  { id: 'ach_peace', icon: '🕊️', name: 'Миротворец', desc: 'Разоблачите Советника Малгора и остановите войну I–II королевств.', check: (g) => (g.progress.peaceStep || 0) >= 5 },
  { id: 'ach_ship', icon: '⛵', name: 'Капитан «Фрегата Небес»', desc: 'Постройте Великий Летучий Корабль с Архипом и Аскеладом.', check: (g) => (g.progress.shipStep || 0) >= 5 },
  { id: 'ach_all_factions', icon: '👑', name: 'Союз Четырёх Держав', desc: 'Достигните 100% авторитета у всех 4 фракций.', check: (g) => Object.values(g.player.reputation || {}).filter((v) => v >= 100).length >= 4 },
  { id: 'ach_seven_dragons', icon: '🐉', name: 'Покоритель Восьми Драконов', desc: 'Победите всех 8 Древних Драконов.', check: (g) => (g.progress.defeatedDragons || []).length >= 8 },
  { id: 'ach_dragon_cap', icon: '🔥', name: 'Зачарованная Драконья Броня', desc: 'Выкуйте и зачаруйте Кап-Броню 8 Драконов.', check: (g) => g.player.inventory.includes('craft_dragon_armor_enchanted') },
  { id: 'ach_devil', icon: '🌋', name: 'Искоренитель Зла', desc: 'Победите все три части Морвэна в подземельях X–XII.', check: (g) => !!g.progress.devilDefeated },
  { id: 'ach_50_pages', icon: '📖', name: 'Собрание Кодекса (50/50)', desc: 'Соберите все 50 листов и пробудите Тёмную Сущность.', check: (g) => g.player.pagesCount >= 50 },
  { id: 'ach_combo20', icon: '💥', name: 'Мастер Комбо', desc: 'Наберите серию из 20 ударов подряд.', check: (g) => (g.stats?.maxCombo || 0) >= 20 },
  { id: 'ach_tower5', icon: '🗼', name: 'Покоритель Башни', desc: 'Дойдите до 5-го этажа Бесконечной Башни Испытаний.', check: (g) => (g.progress.towerBestFloor || 0) >= 5 },
  { id: 'ach_secret11', icon: '🌌', name: 'Тень Первого Писца', desc: 'Победите Секретного 11-го Босса на Арене.', check: (g) => !!g.progress.secretBossDefeated },
  { id: 'ach_fortress', icon: '🏰', name: 'Владыка Крепости', desc: 'Отстройте Собственную Крепость Героя до 5-го уровня.', check: (g) => (g.progress.fortressLevel || 0) >= 5 }
];
