// Broak Danger Soul — v0.6: Progressive Skill Unlocks, 6 Quests, 7 Bible Pages, 8 World Zones

export const SKILLS = [
  {
    id: 'staff_strike',
    key: '1',
    name: 'Удар',
    unlockLevel: 1,
    cooldown: 0.65,
    range: 4.5,
    damage: 18,
    curseDelta: -5,
    type: 'melee',
    color: 0xffd27d,
    description: 'Быстрый удар оружием. Слегка охлаждает Жар Проклятия.'
  },
  {
    id: 'ash_claw',
    key: '2',
    name: 'Коготь',
    unlockLevel: 1,
    cooldown: 2.6,
    range: 7.0,
    damage: 32,
    curseDelta: 22,
    type: 'fire',
    opensChain: 'fire',
    chainWindow: 4.0,
    color: 0xff5a1f,
    description: 'Обгоревшая рука бьёт чёрным пламенем. Открывает Цепочку I [3]!'
  },
  {
    id: 'rift_burst',
    key: '3',
    name: 'Разлом',
    unlockLevel: 2,
    cooldown: 3.4,
    range: 8.5,
    aoeRadius: 4.8,
    damage: 56,
    curseDelta: 24,
    requiresChain: 'fire',
    type: 'chain_aoe',
    color: 0xff2e2e,
    description: 'Открывается на Ур. 2! Цепочка I после [2]: огненный взрыв по площади.'
  },
  {
    id: 'light_spear',
    key: '4',
    name: 'Копьё',
    unlockLevel: 3,
    cooldown: 3.2,
    range: 13.5,
    damage: 30,
    curseDelta: -10,
    type: 'light',
    opensChain: 'light',
    chainWindow: 4.0,
    color: 0x7ce8ff,
    description: 'Открывается на Ур. 3! Дальнобойное копьё света. Открывает Цепочку II [5]!'
  },
  {
    id: 'archangel_judgment',
    key: '5',
    name: 'Суд',
    unlockLevel: 4,
    cooldown: 5.5,
    range: 12.0,
    aoeRadius: 3.8,
    damage: 66,
    stunDuration: 2.2,
    curseDelta: -18,
    requiresChain: 'light',
    type: 'chain_stun',
    color: 0xfff099,
    description: 'Открывается на Ур. 4! Цепочка II после [4]: столб света + оглушение 2.2 сек!'
  },
  {
    id: 'light_seal',
    key: '6',
    name: 'Свет',
    unlockLevel: 1,
    cooldown: 8.0,
    range: 0,
    heal: 54,
    curseDelta: -48,
    type: 'heal',
    color: 0x66ffbb,
    description: 'Печать Исцеления: восстанавливает здоровье и снимает перегрев Проклятия.'
  },
  {
    id: 'archangel_wing',
    key: '7',
    name: 'Крылья',
    unlockLevel: 5,
    cooldown: 11.5,
    range: 10.0,
    aoeRadius: 4.8,
    damage: 92,
    curseDelta: -15,
    type: 'ultimate',
    color: 0xffe484,
    description: 'Открывается на Ур. 5! Раскрывает крылья Архангела, ускоряет героя и обрушивает удар!'
  }
];

export const BIBLE_PAGES = [
  {
    id: 1,
    title: 'Страница I · Слово в Начале',
    source: 'Найдена в Заброшенной Часовне (юго-восток)',
    excerpt: '«В тишине старой часовни я выводил золотом первые строки Священного Писания, веря, что чистое слово укроет Русь от тьмы…»'
  },
  {
    id: 2,
    title: 'Страница II · Обман Искусителя',
    source: 'Награда Отшельника за изгнание Лесных Бесов',
    excerpt: '«Путник в чёрном плаще предложил мне дивные чернила из звёздной сажи. Лишь когда перо коснулось листа, я услышал смех Дьявола…»'
  },
  {
    id: 3,
    title: 'Страница III · Расколотая Душа',
    source: 'Награда Брата Серафима за очищение Волчьей Чащи',
    excerpt: '«Огонь сжёг мою правую руку, а на челе пробился рог. Книга разлетелась на семь листов, и с каждым листом улетела частица моей души.»'
  },
  {
    id: 4,
    title: 'Страница IV · Испытание Стали',
    source: 'Награда Кузнеца Добрыни за поиск древних сундуков',
    excerpt: '«Даже в изгнании добрые люди не отвернулись от меня. Кузнец сказал: вера без меча слаба, но меч без души — лишь железо.»'
  },
  {
    id: 5,
    title: 'Страница V · Весы Света и Пепла',
    source: 'Обретена у Древнего Капища (Выбор Души)',
    excerpt: '«Между Явью и Навью нет лёгких дорог. Каждое решение либо разжигает пламя проклятия, либо пробуждает дремавший во мне свет.»'
  },
  {
    id: 6,
    title: 'Страница VI · Память Погоста',
    source: 'Выбита с Проклятого Витязя на Старом Погосте',
    excerpt: '«Павшие дружинники шепчут о небесном воине, некогда спустившемся на русскую землю. Почему их тени склоняются перед моим светом?»'
  },
  {
    id: 7,
    title: 'Страница VII · Кровь Архангела',
    source: 'Возвращена после победы над Владыкой Пепла',
    excerpt: '«Семь страниц сошлись воедино. Теперь я знаю, почему Дьявол не смог забрать мою душу: в моих жилах течёт кровь Архангела!»'
  }
];

export const QUESTS = [
  {
    id: 'q_chapel_imps',
    title: '1. Утраченные Страницы',
    giver: 'Отшельник (Избушка)',
    desc: 'Заберите Страницу I в Заброшенной Часовне (юго-восток) и изгоните 3 Лесных Бесов на опушке.',
    rewardText: 'Страница II · 80 XP · 45 🪙',
    rewardPage: 2,
    rewardXp: 80,
    rewardGold: 45
  },
  {
    id: 'q_wolf_den',
    title: '2. Очищение Волчьей Чащи',
    giver: 'Брат Серафим (Часовня, юго-восток)',
    desc: 'Одолейте 3 Осквернённых Разбойников и победите Вожака Чащи на северо-востоке.',
    rewardText: 'Страница III · 130 XP · 90 🪙',
    rewardPage: 3,
    rewardXp: 130,
    rewardGold: 90
  },
  {
    id: 'q_dobrynya_chests',
    title: '3. Сталь для Переписчика',
    giver: 'Кузнец Добрыня (Острог, запад)',
    desc: 'Откройте 2 древних золотых сундука в мире (ищите ★ на мини-карте).',
    rewardText: 'Страница IV · 100 XP · 80 🪙 · 2 зелья',
    rewardPage: 4,
    rewardXp: 100,
    rewardGold: 80
  },
  {
    id: 'q_spirit_choice',
    title: '4. Весы Души',
    giver: 'Пленённый Дух (Капище, восток)',
    desc: 'Найдите Древнее Капище на востоке и решите судьбу Пленённого Лесного Духа.',
    rewardText: 'Страница V · Баф Души · 110 XP',
    rewardPage: 5,
    rewardXp: 110,
    rewardGold: 50
  },
  {
    id: 'q_pogost_knight',
    title: '5. Страж Старого Погоста',
    giver: 'Старый Погост (северо-запад)',
    desc: 'Победите элитного Проклятого Витязя Погоста в руинах на северо-западе.',
    rewardText: 'Страница VI · Плащ Тени Нави · 160 XP',
    rewardPage: 6,
    rewardXp: 160,
    rewardGold: 80
  },
  {
    id: 'q_final_boss',
    title: '6. Последняя Страница Библии',
    giver: 'Святилище Разлома (север)',
    desc: 'Прокачайтесь до Ур. 4–5, победите Владыку Пепла на севере и вернитесь к Отшельнику.',
    rewardText: 'Страница VII · Гримуар Архангела · Финал Главы I',
    rewardPage: 7,
    rewardXp: 280,
    rewardGold: 180
  }
];

export const ITEMS = {
  temple_staff: {
    id: 'temple_staff',
    name: 'Посох Переписчика',
    slot: 'weapon',
    rarity: 'common',
    icon: '🪄',
    visual: 'staff',
    price: 0,
    stats: { damage: 4 },
    desc: 'Старый резной посох из родного храма (+4 урона).'
  },
  dawn_blade: {
    id: 'dawn_blade',
    name: 'Клинок Рассвета',
    slot: 'weapon',
    rarity: 'rare',
    icon: '⚔️',
    visual: 'sword',
    price: 65,
    stats: { damage: 15, crit: 0.10 },
    desc: 'Кованый клинок Добрыни (+15 урона, +10% крит).'
  },
  vityaz_axe: {
    id: 'vityaz_axe',
    name: 'Секира Витязя',
    slot: 'weapon',
    rarity: 'epic',
    icon: '🪓',
    visual: 'axe',
    price: 130,
    stats: { damage: 28, maxHp: 45 },
    desc: 'Тяжёлая секира дружинников (+28 урона, +45 HP).'
  },
  archangel_grimoire: {
    id: 'archangel_grimoire',
    name: 'Восстановленная Библия Света',
    slot: 'weapon',
    rarity: 'legendary',
    icon: '📖',
    visual: 'grimoire',
    price: 220,
    stats: { damage: 40, crit: 0.16, lifesteal: 0.14 },
    desc: 'Священная книга небесного пламени (+40 урона, +16% крит, +14% вампиризм).'
  },
  birch_amulet: {
    id: 'birch_amulet',
    name: 'Берестяной Оберег',
    slot: 'stigma',
    rarity: 'common',
    icon: '🌿',
    price: 0,
    stats: { maxHp: 20 },
    desc: 'Простой лесной оберег (+20 HP).'
  },
  perun_seal: {
    id: 'perun_seal',
    name: 'Стигма Перуна',
    slot: 'stigma',
    rarity: 'rare',
    icon: '⚡',
    price: 85,
    stats: { damage: 12, crit: 0.08 },
    desc: 'Древняя руна грозы (+12 урона, +8% крит).'
  },
  archangel_shard: {
    id: 'archangel_shard',
    name: 'Стигма Крыла Архангела',
    slot: 'stigma',
    rarity: 'legendary',
    icon: '🪽',
    price: 180,
    stats: { maxHp: 55, lifesteal: 0.15, damage: 14 },
    desc: 'Осколок небесной души (+55 HP, +14 урона, +15% вампиризм).'
  },
  novice_robe: {
    id: 'novice_robe',
    name: 'Ряса Послушника',
    slot: 'relic',
    rarity: 'common',
    icon: '👘',
    price: 0,
    stats: { defense: 0.05 },
    desc: 'Потрёпанная ряса переписчика (+5% защиты).'
  },
  guard_mantle: {
    id: 'guard_mantle',
    name: 'Наплечье Дружинника',
    slot: 'relic',
    rarity: 'rare',
    icon: '🛡️',
    price: 90,
    stats: { defense: 0.16, maxHp: 40 },
    desc: 'Кольчужная накидка (+16% защиты, +40 HP).'
  },
  nav_cloak: {
    id: 'nav_cloak',
    name: 'Плащ Тени Нави',
    slot: 'relic',
    rarity: 'epic',
    icon: '🌑',
    price: 155,
    stats: { speed: 2.0, crit: 0.14, defense: 0.10 },
    desc: 'Плащ межмирья (+20% скорости бега, +14% крит, +10% защиты).'
  }
};

export const ENEMY_TEMPLATES = {
  imp: {
    id: 'imp',
    name: 'Лесной Бес',
    level: 1,
    maxHp: 78,
    damage: 10,
    speed: 4.3,
    aggroRange: 12,
    attackRange: 2.5,
    attackCooldown: 1.5,
    xp: 45,
    goldMin: 15,
    goldMax: 25,
    isBoss: false
  },
  wolf: {
    id: 'wolf',
    name: 'Осквернённый Разбойник',
    level: 2,
    maxHp: 125,
    damage: 14,
    speed: 5.1,
    aggroRange: 13,
    attackRange: 2.7,
    attackCooldown: 1.4,
    xp: 65,
    goldMin: 25,
    goldMax: 40,
    isBoss: false
  },
  wolf_leader: {
    id: 'wolf_leader',
    name: 'Вожак Волчьей Чащи',
    level: 3,
    maxHp: 220,
    damage: 18,
    speed: 5.2,
    aggroRange: 14,
    attackRange: 2.9,
    attackCooldown: 1.45,
    xp: 120,
    goldMin: 55,
    goldMax: 80,
    isBoss: false,
    isElite: true,
    modelKey: 'wolf'
  },
  elite_knight: {
    id: 'elite_knight',
    name: 'Проклятый Витязь Погоста',
    level: 4,
    maxHp: 300,
    damage: 21,
    speed: 4.5,
    aggroRange: 15,
    attackRange: 3.1,
    attackCooldown: 1.55,
    xp: 165,
    goldMin: 75,
    goldMax: 105,
    isBoss: false,
    isElite: true,
    dropItem: 'nav_cloak'
  },
  boss_serpent: {
    id: 'boss_serpent',
    name: 'Владыка Пепла (Страж Разлома)',
    level: 5,
    maxHp: 640,
    damage: 26,
    speed: 3.7,
    aggroRange: 18,
    attackRange: 4.4,
    attackCooldown: 1.85,
    xp: 300,
    goldMin: 160,
    goldMax: 210,
    isBoss: true,
    dropItem: 'archangel_grimoire'
  }
};

export const WORLD_LOCATIONS = {
  hermitHut: { x: 0, z: 22, name: 'Избушка Отшельника' },
  chapel: { x: 34, z: 18, name: 'Заброшенная Часовня' },
  outpost: { x: -32, z: 12, name: 'Кузница Добрыни (Острог)' },
  forestClearing: { x: -4, z: -2, name: 'Опушка Чёрного Бора' },
  ancientShrine: { x: 28, z: -18, name: 'Древнее Капище' },
  wolfDen: { x: 40, z: -44, name: 'Волчья Чаща (Логово)' },
  oldPogost: { x: -40, z: -30, name: 'Старый Погост (Руины)' },
  bossArena: { x: 0, z: -60, name: 'Святилище Разлома' }
};

export const DIALOGUES = {
  hermit_start: {
    speaker: 'Отшельник',
    role: 'Наставник Чёрного Бора',
    avatar: '🧙‍♂️',
    text:
      'Очнулся, переписчик? Три дня ты бредил у костра… Не бойся, твой рог и обгоревшая рука меня не пугают.\n\n' +
      'Когда ты писал свою Библию в старой часовне, хитрый Дьявол подсунул тебе проклятые чернила. Книга разлетелась на СЕМЬ СТРАНИЦ — и вместе с ними раскололась твоя душа.\n\n' +
      'Собери все 7 Страниц Библии, чтобы восстановить душу и открыть спящие в тебе умения! Начни с Заброшенной Часовни на юго-востоке (там осталась Страница I) и изгони 3 Лесных Бесов на опушке. Открой Журнал [J], чтобы видеть все 6 заданий.',
    choices: [
      { label: 'Я соберу все 7 Страниц и верну свою душу!', action: 'accept_main', style: 'primary' }
    ]
  },
  hermit_progress: {
    speaker: 'Отшельник',
    role: 'Наставник Чёрного Бора',
    avatar: '🧙‍♂️',
    text:
      'Каждая найденная Страница Библии лечит твою расколотую душу и делает тебя сильнее! С ростом уровня в тебе откроются новые цепочки умений ([3] на Ур. 2, [4] на Ур. 3, [5] на Ур. 4 и [7] Крылья на Ур. 5).\n\n' +
      'Загляни к Брату Серафиму в Часовне (юго-восток) и к Кузнецу Добрыне в Остроге (запад) — у них есть важные поручения и страницы!',
    choices: [{ label: 'Продолжаю поиски!', action: 'close', style: 'primary' }]
  },
  seraphim_quest: {
    speaker: 'Брат Серафим',
    role: 'Старый Пономарь Часовни',
    avatar: '📜',
    text:
      'Слава Небесам, ты жив! Я сохранил в руинах часовни светящуюся Страницу I твоей Библии — забери её прямо у алтаря.\n\n' +
      'Но третью страницу утащили Осквернённые Разбойники в Волчью Чащу на северо-востоке! Одолей троих разбойников и их Вожака — и я помогу тебе расшифровать найденный лист.',
    choices: [{ label: 'Я очищу Волчью Чащу и верну Страницу III!', action: 'accept_wolf', style: 'primary' }]
  },
  spirit_choice: {
    speaker: 'Пленённый Лесной Дух',
    role: 'Хранитель старого бора',
    avatar: '🌿',
    text:
      'Путник с одним рогом… Цепи Дьявола держат меня и пятую страницу твоей священной книги!\n\n' +
      'Разбей мои оковы Светом — и я дарую тебе защиту бора и Страницу V. Или поглоти мою искру Обгоревшей рукой, чтобы стать вдвое свирепее.',
    choices: [
      { label: '✨ Освободить Духа Светом (+30% защиты и Страница V)', action: 'choose_light', style: 'light-choice' },
      { label: '🔥 Поглотить силу Обгоревшей рукой (+30% урона огнём и Страница V)', action: 'choose_dark', style: 'dark-choice' }
    ]
  },
  devil_vision: {
    speaker: 'Дьявол (Видение из Разлома)',
    role: 'Искуситель и Владыка Сделки',
    avatar: '😈',
    text:
      'Ха-ха-ха! Переписчик одолел моего Стража и почти собрал свою разорванную Библию!\n\n' +
      'Неужели ты до сих пор не понял, ПОЧЕМУ моя сделка дала трещину, когда ты коснулся проклятых чернил? Что-то внутри тебя обожгло даже меня…\n\n' +
      'Вернись к старику-отшельнику и спроси, чья кровь течёт в твоих жилах!',
    choices: [{ label: 'Вернуться к Отшельнику за разгадкой!', action: 'after_devil_vision', style: 'primary' }]
  },
  hermit_finale: {
    speaker: 'Отшельник',
    role: 'Наставник Чёрного Бора',
    avatar: '🧙‍♂️',
    text:
      'Ты одолел Владыку Пепла и восстановил свет своей Библии. Пришло время открыть главную тайну.\n\n' +
      'В твоём роду течёт кровь самого АРХАНГЕЛА. Когда тьма попыталась забрать твою душу, небесная половина отбила удар и расколола проклятие.\n\n' +
      'Теперь в тебе сошлись Свет Небес и Пламя Бездны. Ты — единственный, кто способен достать Дьявола в Княжем Граде!',
    choices: [{ label: '✦ Завершить Главу I', action: 'trigger_finale', style: 'primary' }]
  }
};
