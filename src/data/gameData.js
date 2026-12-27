// Broak Danger Soul — v0.7: 360x360 Map, 3 Castles, 50 Collectible Bible Pages -> Dark Entity Form,
// 4 Divine Staff Stones (Lightning / Fire / Water / Air), Guided NPC-to-NPC Story Chain & Modern HUD

export const SKILLS = [
  {
    id: 'staff_strike',
    key: '1',
    name: 'Удар',
    unlockLevel: 1,
    cooldown: 0.65,
    range: 4.6,
    damage: 18,
    curseDelta: -5,
    type: 'melee',
    color: 0xffd27d,
    description: 'Удерживай [1]. Третий удар задевает соседей, четвёртый разбивает щит, пятый отбрасывает врагов.'
  },
  {
    id: 'ash_claw',
    key: '2',
    name: 'Коготь',
    unlockLevel: 1,
    cooldown: 2.5,
    range: 7.2,
    damage: 32,
    curseDelta: 20,
    type: 'fire',
    opensChain: 'fire',
    chainWindow: 4.0,
    color: 0xff5a1f,
    description: 'Удерживай [2] до 1,5 с для усиленного взрыва. Открывает Цепочку I [3]!'
  },
  {
    id: 'rift_burst',
    key: '3',
    name: 'Разлом',
    unlockLevel: 2,
    cooldown: 3.4,
    range: 8.5,
    aoeRadius: 4.8,
    damage: 58,
    curseDelta: 22,
    requiresChain: 'fire',
    type: 'chain_aoe',
    color: 0xff2e2e,
    description: 'Ур. 2 · Цепочка I после [2]: огненный взрыв по площади.'
  },
  {
    id: 'light_spear',
    key: '4',
    name: 'Копьё',
    unlockLevel: 3,
    cooldown: 3.0,
    range: 14.0,
    damage: 32,
    curseDelta: -10,
    type: 'light',
    opensChain: 'light',
    chainWindow: 4.0,
    color: 0x7ce8ff,
    description: 'Ур. 3 · Дальнобойное копьё света. Открывает Цепочку II [5]!'
  },
  {
    id: 'archangel_judgment',
    key: '5',
    name: 'Суд',
    unlockLevel: 4,
    cooldown: 5.2,
    range: 12.5,
    aoeRadius: 4.0,
    damage: 68,
    stunDuration: 2.2,
    curseDelta: -18,
    requiresChain: 'light',
    type: 'chain_stun',
    color: 0xfff099,
    description: 'Ур. 4 · Цепочка II после [4]: небесный столб света + оглушение 2.2с!'
  },
  {
    id: 'light_seal',
    key: '6',
    name: 'Свет',
    unlockLevel: 1,
    cooldown: 8.0,
    range: 0,
    heal: 56,
    curseDelta: -50,
    type: 'heal',
    color: 0x66ffbb,
    description: 'Печать Исцеления: восстанавливает HP и сбрасывает Жар Проклятия.'
  },
  {
    id: 'archangel_wing',
    key: '7',
    name: 'Крылья',
    unlockLevel: 5,
    cooldown: 11.0,
    range: 10.5,
    aoeRadius: 5.0,
    damage: 96,
    curseDelta: -15,
    type: 'ultimate',
    color: 0xffe484,
    description: 'Ур. 5 · Призрачные крылья Архангела, ускорение и сокрушительный удар!'
  }
];

// 4 Divine Stones socketable into the Hero's Staff -> unlocks Elemental Skill [R]!
export const DIVINE_STONES = {
  fire: {
    id: 'fire',
    name: 'Камень Огня (Искра Сварога)',
    element: 'Огонь',
    skillName: 'Метеор Пепла',
    icon: '🔥',
    colorHex: 0xff5a1f,
    cssColor: '#ff6a2b',
    cooldown: 6.5,
    range: 12.0,
    aoeRadius: 5.2,
    damage: 74,
    desc: 'Вставляется в посох: обрушивает огненный метеор по площади [R]!'
  },
  lightning: {
    id: 'lightning',
    name: 'Камень Молнии (Перунов Громовик)',
    element: 'Молния',
    skillName: 'Грозовая Цепь',
    icon: '⚡',
    colorHex: 0x6ee7ff,
    cssColor: '#56dcff',
    cooldown: 6.0,
    range: 13.5,
    aoeRadius: 6.8,
    damage: 66,
    stunDuration: 1.5,
    desc: 'Вставляется в посох: цепная молния по всем врагам рядом + оглушение 1.5с [R]!'
  },
  water: {
    id: 'water',
    name: 'Камень Воды (Слеза Нави)',
    element: 'Вода',
    skillName: 'Прилив Очищения',
    icon: '💧',
    colorHex: 0x2ec4ff,
    cssColor: '#38bdf8',
    cooldown: 7.0,
    range: 10.0,
    aoeRadius: 5.5,
    damage: 48,
    heal: 65,
    desc: 'Вставляется в посох: волна студёной воды бьёт врагов, лечит +65 HP и снимает Проклятие [R]!'
  },
  air: {
    id: 'air',
    name: 'Камень Воздуха (Дыхание Стрибога)',
    element: 'Воздух',
    skillName: 'Вихрь Небес',
    icon: '🌪️',
    colorHex: 0xb8ffd9,
    cssColor: '#6ee7b7',
    cooldown: 5.5,
    range: 9.0,
    aoeRadius: 6.5,
    damage: 58,
    knockback: 7.5,
    desc: 'Вставляется в посох: ураганный вихрь отбрасывает всех врагов вокруг и ускоряет героя [R]!'
  }
};

export const ITEMS = {
  chapel_vest:{id:'chapel_vest',slot:'relic',rarity:'common',price:0,icon:'🕊',name:'Облачение Серафима',stats:{maxHp:30,defense:.04},desc:'За помощь часовне · +30 HP и 4% защиты.'},
  smith_charm:{id:'smith_charm',slot:'stigma',rarity:'common',price:0,icon:'⚒',name:'Знак кузнеца',stats:{damage:7,crit:.02},desc:'За помощь Добрыне · +7 урона и 2% крита.'},
  temple_sigil:{id:'temple_sigil',slot:'stigma',rarity:'rare',price:0,icon:'✧',name:'Печать уцелевшего храма',stats:{maxHp:24,damage:4},desc:'Сохранённая под обломками печать · +24 здоровья и +4 урона.'},
  temple_staff: {
    id: 'temple_staff',
    name: 'Посох Переписчика',
    slot: 'weapon',
    rarity: 'common',
    icon: '🪄',
    visual: 'staff',
    price: 0,
    stats: { damage: 4 },
    desc: 'Старый резной посох с гнездом под Божественный Камень (+4 урона).'
  },
  dawn_blade: {
    id: 'dawn_blade',
    name: 'Клинок Рассвета',
    slot: 'weapon',
    rarity: 'rare',
    icon: '⚔️',
    visual: 'sword',
    price: 65,
    stats: { damage: 16, crit: 0.10 },
    desc: 'Кованый клинок Добрыни (+16 урона, +10% крит).'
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
    name: 'Библия Небесного Света',
    slot: 'weapon',
    rarity: 'legendary',
    icon: '📖',
    visual: 'grimoire',
    price: 220,
    stats: { damage: 42, crit: 0.16, lifesteal: 0.14 },
    desc: 'Священная книга (+42 урона, +16% крит, +14% вампиризм).'
  },
  birch_amulet: {
    id: 'birch_amulet',
    name: 'Берестяной Оберег',
    slot: 'stigma',
    rarity: 'common',
    icon: '🌿',
    price: 0,
    stats: { maxHp: 20 },
    desc: 'Лесной оберег Отшельника (+20 HP).'
  },
  perun_seal: {
    id: 'perun_seal',
    name: 'Стигма Перуна',
    slot: 'stigma',
    rarity: 'rare',
    icon: '⚡',
    price: 85,
    stats: { damage: 14, crit: 0.08 },
    desc: 'Древняя руна грозы (+14 урона, +8% крит).'
  },
  archangel_shard: {
    id: 'archangel_shard',
    name: 'Стигма Крыла Архангела',
    slot: 'stigma',
    rarity: 'legendary',
    icon: '🪽',
    price: 180,
    stats: { maxHp: 60, lifesteal: 0.15, damage: 16 },
    desc: 'Осколок небесной души (+60 HP, +16 урона, +15% вампиризм).'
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
    stats: { defense: 0.16, maxHp: 45 },
    desc: 'Кольчужная накидка (+16% защиты, +45 HP).'
  },
  nav_cloak: {
    id: 'nav_cloak',
    name: 'Плащ Тени Нави',
    slot: 'relic',
    rarity: 'epic',
    icon: '🌑',
    price: 155,
    stats: { speed: 2.2, crit: 0.14, defense: 0.10 },
    desc: 'Плащ межмирья (+22% скорости бега, +14% крит, +10% защиты).'
  },
  // Tiered Boss-Drop & Kingdom Gear (Continents II, III, IV!)
  ice_mail: {
    id: 'ice_mail',
    name: 'Ледяная Броня Северограда',
    slot: 'relic',
    rarity: 'epic',
    icon: '❄️',
    price: 260,
    stats: { defense: 0.22, maxHp: 110 },
    desc: 'Куётся в Северограде (+22% защиты, +110 HP).'
  },
  gold_aegis: {
    id: 'gold_aegis',
    name: 'Золотой Доспех Солнцеграда',
    slot: 'relic',
    rarity: 'legendary',
    icon: '☀️',
    price: 420,
    stats: { defense: 0.28, maxHp: 180, crit: 0.08 },
    desc: 'Имперская броня Солнцеграда (+28% защиты, +180 HP, +8% крит).'
  },
  forge_hammer: {
    id: 'forge_hammer',
    name: 'Молот Проклятой Кузни (Данж IV)',
    slot: 'weapon',
    rarity: 'epic',
    icon: '🔨',
    price: 0,
    visual: 'axe',
    stats: { damage: 42, maxHp: 60 },
    desc: 'Добыча Голема-Палача (+42 урона, +60 HP).'
  },
  star_staff: {
    id: 'star_staff',
    name: 'Жезл Звёздного Разлома (Данж V)',
    slot: 'weapon',
    rarity: 'epic',
    icon: '🌌',
    price: 0,
    visual: 'staff',
    stats: { damage: 50, crit: 0.16 },
    desc: 'Добыча Архимага Разлома (+50 урона, +16% крит).'
  },
  jarl_ice_blade: {
    id: 'jarl_ice_blade',
    name: 'Ледяной Клинок Ярла (Данж VI)',
    slot: 'weapon',
    rarity: 'legendary',
    icon: '🗡️',
    price: 0,
    visual: 'sword',
    stats: { damage: 64, crit: 0.18, defense: 0.08 },
    desc: 'Добыча Ледяного Ярла (+64 урона, +18% крит, +8% защиты).'
  },
  dragon_flame_staff: {
    id: 'dragon_flame_staff',
    name: 'Посох Драконьего Пламени (Данж VII)',
    slot: 'weapon',
    rarity: 'legendary',
    icon: '🐉',
    price: 0,
    visual: 'staff',
    stats: { damage: 85, crit: 0.22, lifesteal: 0.08 },
    desc: 'Легендарная добыча Огнекрылого Дракона (+85 урона, +22% крит, +8% вампиризма)!'
  },
  amber_cloak: {
    id: 'amber_cloak',
    name: 'Мантия Кровавого Янтаря (Данж VIII)',
    slot: 'relic',
    rarity: 'legendary',
    icon: '🩸',
    price: 0,
    stats: { defense: 0.24, lifesteal: 0.12, speed: 2.0 },
    desc: 'Добыча Королевы Теней (+24% защиты, +12% вампиризма, +2 скорости).'
  },
  eclipse_crown: {
    id: 'eclipse_crown',
    name: 'Корона Затмения Сварога (Данж IX)',
    slot: 'stigma',
    rarity: 'legendary',
    icon: '👑',
    price: 0,
    stats: { damage: 45, maxHp: 200, crit: 0.16 },
    desc: 'Добыча Титана Затмения (+45 урона, +200 HP, +16% крит).'
  },
  abyss_blade: {
    id: 'abyss_blade',
    name: 'Меч Владыки Бездны (Данж X · Дьявол)',
    slot: 'weapon',
    rarity: 'legendary',
    icon: '😈',
    price: 0,
    visual: 'sword',
    stats: { damage: 120, crit: 0.28, lifesteal: 0.15 },
    desc: 'Трофей победы над самим Дьяволом (+120 урона, +28% крит, +15% вампиризма)!'
  }
};

// Large 360x360 World Map with 3 Castles, Dynamic Zone Moods & Fast-Travel Points
export const WORLD_LOCATIONS = {
  royalCity: { x: 0, z: 245, name: 'Княжий Форт Всеволода', mood: { fog: 0x353044, fogDensity: 0.0046, skyTop: 0x162246, skyHorizon: 0xc99562 } },
  royalChurch: { x: 32, z: 252, name: 'Церковь внутри Княжьего Форта', mood: { fog: 0x291a33, fogDensity: 0.0064, skyTop: 0x120b24, skyHorizon: 0x8a4aa0 } },
  hermitHut: { x: 0, z: 36, name: 'Избушка Отшельника', mood: { fog: 0x3a2a3e, fogDensity: 0.0060, skyTop: 0x0f1833, skyHorizon: 0xc9834c } },
  chapel: { x: 48, z: 26, name: 'Заброшенная Часовня', mood: { fog: 0x453238, fogDensity: 0.0062, skyTop: 0x161d3a, skyHorizon: 0xc98f56 } },
  westCastle: { x: -54, z: 18, name: 'Замок Западного Острога', mood: { fog: 0x352c3f, fogDensity: 0.0064, skyTop: 0x101830, skyHorizon: 0xd98448 } },
  forestClearing: { x: -6, z: -4, name: 'Опушка Чёрного Бора', mood: { fog: 0x2e293d, fogDensity: 0.0068, skyTop: 0x0d152e, skyHorizon: 0xb06f3f } },
  ancientShrine: { x: 44, z: -24, name: 'Древнее Капище и Озеро', mood: { fog: 0x1d3842, fogDensity: 0.0066, skyTop: 0x0a2230, skyHorizon: 0x4a9f9f } },
  wolfDen: { x: 64, z: -64, name: 'Волчья Чаща (Логово)', mood: { fog: 0x362028, fogDensity: 0.0074, skyTop: 0x1a0e18, skyHorizon: 0x9a4a33 } },
  goldenGrove: { x: 96, z: 8, name: 'Золотая Роща Стрибога', mood: { fog: 0x4a3822, fogDensity: 0.0056, skyTop: 0x1e2c4a, skyHorizon: 0xc9a55c } },
  pogostCastle: { x: -62, z: -46, name: 'Крепость Старого Погоста', mood: { fog: 0x221b38, fogDensity: 0.0078, skyTop: 0x0b091c, skyHorizon: 0x6c4aa8 } },
  frostPass: { x: -98, z: -88, name: 'Ледяной Перевал Нави', mood: { fog: 0x1c2d48, fogDensity: 0.0072, skyTop: 0x09162e, skyHorizon: 0x5a9fd0 } },
  bossCastle: { x: 0, z: -92, name: 'Цитадель Разлома (Северный Замок)', mood: { fog: 0x3d141b, fogDensity: 0.0082, skyTop: 0x1a050b, skyHorizon: 0xb83820 } }
};

// Guided NPC-to-NPC Story Chain (Leads player across the whole 360x360 world!)
export const STORY_STEPS = [
  {
    id: 'step_hermit',
    title: 'Глава I · Пробуждение',
    objective: 'Поговорите с Отшельником у костра (E)',
    targetPos: () => WORLD_LOCATIONS.hermitHut
  },
  {
    id: 'step_seraphim',
    title: 'Путь к Часовне',
    objective: 'Найдите Брата Серафима в Заброшенной Часовне (юго-восток) за Камнем Огня',
    targetPos: () => WORLD_LOCATIONS.chapel
  },
  {
    id: 'step_imps',
    title: 'Испытание Пламенем',
    objective: (p) => `Изгоните Лесных Бесов на опушке (${Math.min(3, p.impsKilled)}/3) и идите к Кузнецу в Западный Замок`,
    targetPos: (p) => (p.impsKilled < 3 ? WORLD_LOCATIONS.forestClearing : WORLD_LOCATIONS.westCastle)
  },
  {
    id: 'step_dobrynya',
    title: 'Замок Западного Острога',
    objective: 'Поговорите с Кузнецом Добрыней в Западном Замке (получите Камень Молнии ⚡)',
    targetPos: () => WORLD_LOCATIONS.westCastle
  },
  {
    id: 'step_wolf_den',
    title: 'Охота в Волчьей Чаще',
    objective: (p) => `Одолейте Вожака Волчьей Чащи на северо-востоке (${p.wolfLeaderKilled ? 1 : 0}/1)`,
    targetPos: () => WORLD_LOCATIONS.wolfDen
  },
  {
    id: 'step_spirit',
    title: 'Весы Души и Камень Воды',
    objective: 'Поговорите с Пленённым Духом на Древнем Капище (восток) и получите Камень Воды 💧',
    targetPos: () => WORLD_LOCATIONS.ancientShrine
  },
  {
    id: 'step_pogost',
    title: 'Крепость Старого Погоста',
    objective: 'Победите Проклятого Витязя в Крепости Погоста (северо-запад) ради Камня Воздуха 🌪️',
    targetPos: () => WORLD_LOCATIONS.pogostCastle
  },
  {
    id: 'step_boss',
    title: 'Цитадель Разлома',
    objective: 'Сразите Владыку Пепла в Северном Замке (соберите листы Библии для превращения!)',
    targetPos: () => WORLD_LOCATIONS.bossCastle
  },
  {
    id: 'step_finale',
    title: 'Тайна Крови Архангела',
    objective: 'Вернитесь к Отшельнику у избы за разгадкой проклятия',
    targetPos: () => WORLD_LOCATIONS.hermitHut
  },
  {
    id: 'step_free',
    title: 'Свободное исследование',
    objective: (p, pages) => `Соберите все 50 листов Библии (${pages}/50), чтобы открыть форму Света или Пепла [8]!`,
    targetPos: () => WORLD_LOCATIONS.bossCastle
  }
];

export const ENEMY_TEMPLATES = {
  imp: {
    id: 'imp',
    name: 'Лесной Бес',
    level: 1,
    maxHp: 260,
    damage: 16,
    speed: 4.5,
    aggroRange: 14,
    attackRange: 2.5,
    attackCooldown: 1.4,
    xp: 45,
    goldMin: 16,
    goldMax: 26,
    isBoss: false
  },
  wolf: {
    id: 'wolf',
    name: 'Осквернённый Разбойник',
    level: 2,
    maxHp: 420,
    damage: 22,
    speed: 5.2,
    aggroRange: 15,
    attackRange: 2.7,
    attackCooldown: 1.35,
    xp: 68,
    goldMin: 26,
    goldMax: 42,
    isBoss: false
  },
  wolf_leader: {
    id: 'wolf_leader',
    name: 'Вожак Волчьей Чащи',
    level: 3,
    maxHp: 920,
    damage: 32,
    speed: 5.3,
    aggroRange: 16,
    attackRange: 2.9,
    attackCooldown: 1.4,
    xp: 140,
    goldMin: 60,
    goldMax: 85,
    isBoss: false,
    isElite: true,
    modelKey: 'wolf'
  },
  elite_knight: {
    id: 'elite_knight',
    name: 'Проклятый Витязь Погоста',
    level: 4,
    maxHp: 1350,
    damage: 38,
    speed: 4.6,
    aggroRange: 17,
    attackRange: 3.1,
    attackCooldown: 1.45,
    xp: 185,
    goldMin: 80,
    goldMax: 115,
    isBoss: false,
    isElite: true,
    dropItem: 'nav_cloak'
  },
  possessed_priest: {
    id: 'possessed_priest',
    name: 'Одержимый Священник · Отец Мефодий',
    level: 4,
    maxHp: 1950,
    damage: 40,
    speed: 4.3,
    aggroRange: 15,
    attackRange: 3.4,
    attackCooldown: 1.5,
    xp: 220,
    goldMin: 110,
    goldMax: 150,
    isBoss: true,
    isPriestBoss: true,
    modelKey: 'boss_serpent'
  },
  boss_serpent: {
    id: 'boss_serpent',
    name: 'Владыка Пепла (Страж Цитадели)',
    level: 5,
    maxHp: 3200,
    damage: 48,
    speed: 4.1,
    aggroRange: 19,
    attackRange: 4.4,
    attackCooldown: 1.8,
    xp: 320,
    goldMin: 180,
    goldMax: 240,
    isBoss: true,
    dropItem: 'archangel_grimoire'
  }
};

export const DIALOGUES = {
  hermit_start: {
    speaker: 'Отшельник',
    role: 'Наставник Чёрного Бора',
    avatar: '🧙‍♂️',
    text:
      'Очнулся, переписчик? Дьявол разорвал твою Библию на 50 священных листов, и вместе с ними раскололась твоя душа.\n\n' +
      'Вот 1-й уцелевший лист — я вырвал его из пепла, чтобы помочь тебе в пути! Остальные 49 просто так не найти: один даст Всеволод за спасение священника. Ещё один хранит Один у корней Иггдрасиля. В подземельях по четыре листа, лишь в Храме Забытого Солнца осталось три.\n\n' +
      'Сначала иди к Брату Серафиму в Заброшенную Часовню (юго-восток) за Божественным Камнем Огня 🔥 для посоха!',
    choices: [{ label: '📜 Принять 1-й лист Библии и отправиться в Часовню!', action: 'to_seraphim', style: 'primary' }]
  },
  seraphim_story: {
    speaker: 'Брат Серафим',
    role: 'Старый Пономарь Часовни',
    avatar: '📜',
    text:
      'Слава Небесам, ты жив! Возьми этот Божественный Камень Огня 🔥 — вставь его в посох (он откроет стихийное умение [R])!\n\n' +
      'Теперь прогони трёх Лесных Бесов с центральной опушки и отправляйся в Замок Западного Острога к Кузнецу Добрыне — у него есть Камень Молнии ⚡ и листы твоей Библии.',
    choices: [{ label: '🔥 Принять Камень Огня и идти на опушку!', action: 'grant_fire_stone', style: 'primary' }]
  },
  dobrynya_story: {
    speaker: 'Кузнец Добрыня',
    role: 'Мастер Замка Западного Острога',
    avatar: '⚒️',
    text:
      'Добро пожаловать в Западный Замок, меченый! Четыре листа ждут в каждом подземелье. Два у стражей и два у хозяина залов.\n\n' +
      'Держи Божественный Камень Молнии ⚡ для посоха (меняй камни в окне [I] в любой момент!). А теперь направляйся в Волчью Чащу на северо-востоке — одолей их Вожака!',
    choices: [
      { label: '⚡ Принять Камень Молнии и открыть Лавку Кузнеца', action: 'grant_lightning_and_shop', style: 'primary' },
      { label: '⚡ Принять Камень Молнии и отправиться в Волчью Чащу', action: 'grant_lightning', style: '' }
    ]
  },
  spirit_choice: {
    speaker: 'Пленённый Лесной Дух',
    role: 'Хранитель Древнего Капища',
    avatar: '🌿',
    text:
      'Путник с одним рогом… Цепи Дьявола держат меня у этого озера! Освободи меня Светом — или поглоти силу Обгоревшей рукой.\n\n' +
      'За любой выбор ты получишь Божественный Камень Воды 💧 для посоха! После этого путь в Крепость Старого Погоста (северо-запад) откроется.',
    choices: [
      { label: '✨ Освободить Духа Светом (+30% защиты + Камень Воды 💧)', action: 'choose_light', style: 'light-choice' },
      { label: '🔥 Поглотить силу Обгоревшей рукой (+30% урона огнём + Камень Воды 💧)', action: 'choose_dark', style: 'dark-choice' }
    ]
  },
  devil_vision: {
    speaker: 'Дьявол (Видение из Цитадели)',
    role: 'Искуситель и Владыка Сделки',
    avatar: '😈',
    text:
      'Ха-ха-ха! Переписчик одолел моего Стража Цитадели! Неужели ты до сих пор не понял, ПОЧЕМУ моя сделка дала трещину?\n\n' +
      'Вернись к Отшельнику и спроси, чья кровь течёт в твоих жилах… и попробуй собрать все 50 листов, если осмелишься пробудить силу Света или Пепла!',
    choices: [{ label: 'Вернуться к Отшельнику за разгадкой!', action: 'after_devil_vision', style: 'primary' }]
  },
  yaropolk_story: {
    speaker: 'Княжич Ярополк',
    role: 'Раненый Витязь на перекрёстке',
    avatar: '🛡️',
    text:
      'Стой, странник… Не пугайся, я видел в бою и пострашнее твоего рога. Когда Дьявол открыл Разлом на севере, наши три заставы пали за одну ночь.\n\n' +
      'Говорят, в каждом замке его слуги спрятали по три священных листа — из них бьёт такой свет, что нечисть сама боится их трогать. Возьми мои зелья, переписчик — ты единственная надежда этих земель!',
    choices: [
      { label: 'Принять 2 зелья и 40 золота · «Я верну мир этим землям!»', action: 'yaropolk_gift', style: 'primary' }
    ]
  },
  zlata_lore: {
    speaker: 'Ведунья Злата',
    role: 'Хранительница Озера Духа',
    avatar: '🔮',
    text:
      'Я слышу звон двух душ в твоей груди, потомок небесного света… Знаешь ли ты о Четырёх Божественных Камнях?\n\n' +
      '🔥 Огонь Сварога сжигает скверну. ⚡ Молния Перуна карает целые стаи. 💧 Вода Нави гасит твой внутренний жар. 🌪️ Воздух Стрибога разбрасывает врагов.\n\n' +
      'Вставляй их в посох в окне [I] — и помни: собрав все 50 листов Библии, ты сможешь на миг слиться со своей Тёмной Сущностью [8] и сокрушить любого врага!',
    choices: [
      { label: 'Благодарю за мудрость, Ведунья! (+50 XP)', action: 'zlata_blessing', style: 'light-choice' }
    ]
  },
  king_quest: {
    speaker: 'Король Всеволод',
    role: 'Правитель Княжьего Форта',
    avatar: '👑',
    text:
      'Ты преодолел долгий путь до Княжьего Форта, меченый переписчик! Весь наш форт в страхе: тьма Дьявола пробралась за крепостные стены и захватила разум настоятеля нашей Церкви — Отца Мефодия!\n\n' +
      'Пройди по восточной улице Форта прямо к Церкви и сразись с Одержимым Священником. За спасение Форта я отдам тебе 1 священный лист Библии из казны и 250 золотых!',
    choices: [
      { label: '⚔️ Принять Квест Короля — освободить Церковь Форта!', action: 'accept_king_quest', style: 'primary' }
    ]
  },
  king_reward: {
    speaker: 'Король Всеволод',
    role: 'Правитель Княжьего Форта',
    avatar: '👑',
    text:
      'Слава тебе, герой! Тьма отступила от Церкви Княжьего Форта, а горожане вновь обрели покой.\n\n' +
      'Прими обещанную награду: 1 лист твоей Библии, 250 золотых и карту 12 древних подземелий — там, у мини-боссов и боссов, хранятся 47 листов. За последним ступай к Одину, когда договоришься с пиратами.',
    choices: [
      { label: '👑 Принять Королевскую Награду (+1 лист Библии, +250 🪙)', action: 'claim_king_reward', style: 'primary' }
    ]
  },
  priest_freed: {
    speaker: 'Отец Мефодий (Освобождён)',
    role: 'Настоятель Церкви Княжьего Форта',
    avatar: '⛪',
    text:
      'Ах… голова раскалывается… Голос Дьявола наконец умолк! Ты спас мою душу, брат!\n\n' +
      'Когда он говорил моими устами, я видел 12 глубоких подземелий и Огнекрылого Дракона, стерегущих страницы твоей Библии. Иди к Королю Всеволоду на главную площадь Форта за наградой!',
    choices: [
      { label: 'Вернуться к Королю Всеволоду на площадь!', action: 'close', style: 'light-choice' }
    ]
  },
  villager_rumor: {
    speaker: 'Житель Княжьего Форта',
    role: 'Горожанин на улице Форта',
    avatar: '🧑',
    text:
      'Путник, осторожнее у Церкви в восточном квартале Форта! Из-за её дверей доносится жуткий смех — Отец Мефодий совсем не похож на себя.\n\n' +
      'Поговори с Королём Всеволодом у Дворца на юге площади, он ищет смельчака! А ещё говорят, далеко в диких землях открылись 12 древних подземелий — в одном из них спит сам Дракон!',
    choices: [
      { label: 'Спасибо за предупреждение!', action: 'close', style: '' }
    ]
  },
  jarl_quest: {
    speaker: 'Ярл Рагнар',
    role: 'Правитель Ледяного Королевства Северограда',
    avatar: '❄️',
    text:
      'Добро пожаловать в Великий Замок Северограда, воин с обгоревшей рукой! Наши ледяные земли гибнут под натиском трёх проклятых подземелий: Кузницы Железа (Данж IV), Башни Звездочётов (Данж V) и Гробницы Ярлов (Данж VI).\n\n' +
      'Зачисти все 3 данжа Ледяного Континента — за это я дарую тебе 450 золотых, 5 Осколков Заточки и 2 Очка Таланта!',
    choices: [
      { label: '❄️ Принять Квест Ярла Рагнара — зачистить 3 Ледяных Данжа!', action: 'accept_jarl_quest', style: 'primary' }
    ]
  },
  jarl_reward: {
    speaker: 'Ярл Рагнар',
    role: 'Правитель Ледяного Королевства Северограда',
    avatar: '❄️',
    text:
      'Слава тебе, победитель вечной стужи! Все 3 подземелья Северограда очищены, а Ледяной Ярл повержен!\n\n' +
      'Прими награду Севера: +450 золота, +5 Осколков Заточки и +2 Очка Таланта! После заключения мира с Всеволодом откроется путь в Солнцеград!',
    choices: [
      { label: '❄️ Принять Награду Северограда (+450 🪙, +5 Осколков, +2 Таланта)', action: 'claim_jarl_reward', style: 'primary' }
    ]
  },
  emperor_quest: {
    speaker: 'Император Святослав',
    role: 'Правитель Золотой Империи Солнцеграда',
    avatar: '☀️',
    text:
      'Приветствую тебя в Золотом Замке Солнцеграда! В горах нашего материка пробудился сам Огнекрылый Древний Дракон (Данж VII), а в Пещерах Янтаря (Данж VIII) и Храме Солнца (Данж IX) засели слуги Дьявола.\n\n' +
      'Срази Дракона и очисти все 3 подземелья Золотой Империи — и я одарю тебя императорской казной (+700 🪙, +8 Осколков Заточки, +2 Таланта) для похода на 4-й Континент Дьявола!',
    choices: [
      { label: '☀️ Принять Квест Императора — сразить Дракона и 3 Данжа!', action: 'accept_emperor_quest', style: 'primary' }
    ]
  },
  emperor_reward: {
    speaker: 'Император Святослав',
    role: 'Правитель Золотой Империи Солнцеграда',
    avatar: '☀️',
    text:
      'Невероятно! Огнекрылый Древний Дракон пал, а все 3 святыни Золотой Империи свободны!\n\n' +
      'Прими Дар Империи: +700 золота, +8 Осколков Заточки и +2 Очка Таланта! Для похода на Остров Дьявола построй с Архипом «Ковчег Небес»!',
    choices: [
      { label: '☀️ Принять Дар Империи (+700 🪙, +8 Осколков, +2 Таланта)', action: 'claim_emperor_reward', style: 'primary' }
    ]
  },
  hermit_finale: {
    speaker: 'Отшельник',
    role: 'Наставник Чёрного Бора',
    avatar: '🧙‍♂️',
    text:
      'Время открыть правду: в твоём роду течёт кровь самого АРХАНГЕЛА. Когда тьма ударила по твоей душе, небесная половина отбила удар и расколола проклятие.\n\n' +
      'Теперь отправляйся в далёкий Княжий Форт на юге и пройди все 12 подземелий (включая Гнездо Древнего Дракона!), чтобы собрать вместе с наградами Отшельника и Всеволода все 50 листов Библии и пробудить силу Света или Пепла [8]!',
    choices: [{ label: '✦ Продолжить великий поход (12 данжей и Форт)', action: 'trigger_finale', style: 'primary' }]
  }
};

const manaCosts = [0,26,32,28,38,34,45];
export const skillMana = i => manaCosts[i] ?? (24+i*3);
export const shotMana = player => player.equipped.cape==='guild_pirates'?8:12;
export const skillReach = (skill,enemy) => skill.range+(enemy.isBoss?2.8:0);
