// Data-driven configuration for Broak Danger Soul — v0.5 Expansion
// 7 Skills (2 Aion Skill Chains), Equipment/Stigmas/Relics, Expanded Map (6 Zones), Shop & Loot

export const SKILLS = [
  {
    id: 'staff_strike',
    key: '1',
    name: 'Удар',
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
    cooldown: 3.4,
    range: 8.5,
    aoeRadius: 4.8,
    damage: 56,
    curseDelta: 24,
    requiresChain: 'fire',
    type: 'chain_aoe',
    color: 0xff2e2e,
    description: 'Цепочка I после [2]! Мощный огненный взрыв по площади.'
  },
  {
    id: 'light_spear',
    key: '4',
    name: 'Копьё',
    cooldown: 3.2,
    range: 13.5,
    damage: 28,
    curseDelta: -10,
    type: 'light',
    opensChain: 'light',
    chainWindow: 4.0,
    color: 0x7ce8ff,
    description: 'Дальнобойное копьё небесного света. Открывает Цепочку II [5]!'
  },
  {
    id: 'archangel_judgment',
    key: '5',
    name: 'Суд',
    cooldown: 5.5,
    range: 12.0,
    aoeRadius: 3.8,
    damage: 62,
    stunDuration: 2.2,
    curseDelta: -18,
    requiresChain: 'light',
    type: 'chain_stun',
    color: 0xfff099,
    description: 'Цепочка II после [4]! Небесный столб света: урон и оглушение на 2.2 сек!'
  },
  {
    id: 'light_seal',
    key: '6',
    name: 'Свет',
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
    cooldown: 11.5,
    range: 10.0,
    aoeRadius: 4.5,
    damage: 84,
    curseDelta: -15,
    type: 'ultimate',
    color: 0xffe484,
    description: 'Раскрывает призрачные крылья Архангела, ускоряет героя и обрушивает удар!'
  }
];

export const ITEMS = {
  // WEAPONS (Visibly attached in 3D to Hero's left hand!)
  temple_staff: {
    id: 'temple_staff',
    name: 'Посох Иконописца',
    slot: 'weapon',
    rarity: 'common',
    icon: '🪄',
    visual: 'staff',
    price: 0,
    stats: { damage: 4 },
    desc: 'Старый резной посох из родного храма.'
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
    desc: 'Кованый клинок Добрыни с золотой заточкой (+15 урона, +10% крит).'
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
    desc: 'Тяжёлая секира древних дружинников (+28 урона, +45 HP).'
  },
  archangel_grimoire: {
    id: 'archangel_grimoire',
    name: 'Гримуар Архангела',
    slot: 'weapon',
    rarity: 'legendary',
    icon: '📖',
    visual: 'grimoire',
    price: 220,
    stats: { damage: 38, crit: 0.15, lifesteal: 0.12 },
    desc: 'Священная книга небесного пламени (+38 урона, +15% крит, +12% вампиризм).'
  },

  // STIGMAS / OBERS (Aion Stigma Slot!)
  birch_amulet: {
    id: 'birch_amulet',
    name: 'Берестяной Оберег',
    slot: 'stigma',
    rarity: 'common',
    icon: '🌿',
    price: 0,
    stats: { maxHp: 20 },
    desc: 'Простой лесной оберег Отшельника (+20 HP).'
  },
  perun_seal: {
    id: 'perun_seal',
    name: 'Стигма Перуна',
    slot: 'stigma',
    rarity: 'rare',
    icon: '⚡',
    price: 85,
    stats: { damage: 12, crit: 0.08 },
    desc: 'Древняя руна грозы, усиливающая цепочки скиллов (+12 урона, +8% крит).'
  },
  archangel_shard: {
    id: 'archangel_shard',
    name: 'Стигма Крыла Архангела',
    slot: 'stigma',
    rarity: 'legendary',
    icon: '🪽',
    price: 180,
    stats: { maxHp: 55, lifesteal: 0.15, damage: 14 },
    desc: 'Осколок небесной души (+55 HP, +14 урона, +15% вампиризм от умений).'
  },

  // RELICS / CLOAKS
  novice_robe: {
    id: 'novice_robe',
    name: 'Ряса Послушника',
    slot: 'relic',
    rarity: 'common',
    icon: '👘',
    price: 0,
    stats: { defense: 0.05 },
    desc: 'Потрёпанная ряса храмового писца (+5% защиты).'
  },
  guard_mantle: {
    id: 'guard_mantle',
    name: 'Наплечье Дружинника',
    slot: 'relic',
    rarity: 'rare',
    icon: '🛡️',
    price: 90,
    stats: { defense: 0.16, maxHp: 40 },
    desc: 'Кольчужная накидка защитников Руси (+16% защиты, +40 HP).'
  },
  nav_cloak: {
    id: 'nav_cloak',
    name: 'Плащ Тени Нави',
    slot: 'relic',
    rarity: 'epic',
    icon: '🌑',
    price: 155,
    stats: { speed: 2.0, crit: 0.14, defense: 0.10 },
    desc: 'Лёгкий плащ межмирья (+20% скорости бега, +14% крит, +10% защиты).'
  }
};

export const ENEMY_TEMPLATES = {
  imp: {
    id: 'imp',
    name: 'Лесной Бес',
    level: 1,
    maxHp: 80,
    damage: 11,
    speed: 4.3,
    aggroRange: 12,
    attackRange: 2.5,
    attackCooldown: 1.5,
    xp: 35,
    goldMin: 14,
    goldMax: 24,
    isBoss: false
  },
  wolf: {
    id: 'wolf',
    name: 'Осквернённый Разбойник',
    level: 2,
    maxHp: 125,
    damage: 15,
    speed: 5.2,
    aggroRange: 13,
    attackRange: 2.7,
    attackCooldown: 1.35,
    xp: 55,
    goldMin: 24,
    goldMax: 38,
    isBoss: false
  },
  elite_knight: {
    id: 'elite_knight',
    name: 'Проклятый Витязь Погоста',
    level: 4,
    maxHp: 280,
    damage: 21,
    speed: 4.5,
    aggroRange: 15,
    attackRange: 3.1,
    attackCooldown: 1.55,
    xp: 140,
    goldMin: 65,
    goldMax: 95,
    isBoss: false,
    isElite: true,
    dropItem: 'nav_cloak'
  },
  boss_serpent: {
    id: 'boss_serpent',
    name: 'Владыка Пепла (Страж Разлома)',
    level: 5,
    maxHp: 620,
    damage: 25,
    speed: 3.7,
    aggroRange: 18,
    attackRange: 4.4,
    attackCooldown: 1.85,
    xp: 280,
    goldMin: 150,
    goldMax: 200,
    isBoss: true,
    dropItem: 'archangel_grimoire'
  }
};

export const WORLD_LOCATIONS = {
  hermitHut: { x: 0, z: 22, name: 'Избушка Отшельника' },
  outpost: { x: -30, z: 12, name: 'Кузница Добрыни (Острог)' },
  forestClearing: { x: -4, z: -2, name: 'Опушка Чёрного Бора' },
  oldPogost: { x: -38, z: -28, name: 'Старый Погост (Руины)' },
  ancientShrine: { x: 26, z: -18, name: 'Древнее Капище' },
  bossArena: { x: 0, z: -56, name: 'Святилище Разлома' }
};

export const QUEST_STAGES = {
  TALK_HERMIT_START: {
    title: 'Пробуждение в Чёрном Бору',
    objective: 'Поговорите с Отшельником у избы (E) или загляните в Кузницу Добрыни на западе'
  },
  KILL_IMPS: {
    title: 'Пробуждение в Чёрном Бору',
    objective: (progress) => `Одолейте Лесных Бесов на опушке: ${progress.impsKilled} / 3`
  },
  MORAL_CHOICE: {
    title: 'Выбор Души',
    objective: 'Найдите Пленённого Лесного Духа на Древнем Капище (восток) и решите его судьбу'
  },
  DEFEAT_BOSS: {
    title: 'Страж Разлома',
    objective: 'Снарядитесь у Кузнеца (запад) и победите Владыку Пепла в Святилище Разлома (север)!'
  },
  RETURN_HERMIT_FINALE: {
    title: 'Тайна Расколотой Души',
    objective: 'Вернитесь к Отшельнику и узнайте правду о своей крови'
  },
  COMPLETED: {
    title: 'Глава I завершена',
    objective: 'Исследуйте Старый Погост (северо-запад), собирайте сундуки и улучшайте экипировку!'
  }
};

export const DIALOGUES = {
  hermit_start: {
    speaker: 'Отшельник',
    role: 'Наставник Чёрного Бора',
    avatar: '🧙‍♂️',
    text:
      'Очнулся, иконописец? Три дня ты бредил у моего костра… Не бойся, рог твой и обгоревшая рука меня не пугают.\n\n' +
      'Хитрый Чёрт обманом подсунул тебе проклятые чернила, когда ты писал свою икону. Он хотел забрать всю твою душу, но она лишь раскололась пополам.\n\n' +
      'Теперь у тебя две цепочки силы: Огонь [2]→[3] и Небесный Свет [4]→[5] (оглушает врага!). А к западу в Остроге стоит Кузнец Добрыня — он выкует тебе оружие и стигмы за золото. Для начала изгони трёх Лесных Бесов на опушке!',
    choices: [
      { label: 'Я справлюсь! Иду на опушку', action: 'accept_imps', style: 'primary' }
    ]
  },
  hermit_during_imps: {
    speaker: 'Отшельник',
    role: 'Наставник Чёрного Бора',
    avatar: '🧙‍♂️',
    text:
      'Бесы рыщут к северу от избы. Бей [2]→[3] огнём или [4]→[5] светом! Собирай золото, открывай сундуки и загляни к Кузнецу Добрыне на западе.',
    choices: [{ label: 'Уже иду!', action: 'close', style: 'primary' }]
  },
  hermit_after_imps: {
    speaker: 'Отшельник',
    role: 'Наставник Чёрного Бора',
    avatar: '🧙‍♂️',
    text:
      'Силён ты, малый… К востоку, на Древнем Капище, бесы заковали Лесного Духа. Иди туда и реши его судьбу. Помни: твой выбор усилит либо Свет, либо Пепел.',
    choices: [{ label: 'Отправляюсь к Древнему Капищу', action: 'close', style: 'primary' }]
  },
  spirit_choice: {
    speaker: 'Пленённый Лесной Дух',
    role: 'Хранитель старого бора',
    avatar: '🌿',
    text:
      'Путник с одним рогом… Цепи Дьявола высасывают мою силу! Я чувствую в тебе свет, чуждый этим местам… и жгучий пепел.\n\n' +
      'Разбей мои оковы Светом — и я дарую тебе защиту бора. Или поглоти мою искру Обгоревшей рукой, чтобы стать вдвое свирепее.',
    choices: [
      { label: '✨ Освободить Духа Светом (Путь Света: +30% защиты и мощнее лечение)', action: 'choose_light', style: 'light-choice' },
      { label: '🔥 Поглотить силу Обгоревшей рукой (Путь Пепла: +30% урона огнём)', action: 'choose_dark', style: 'dark-choice' }
    ]
  },
  hermit_before_boss: {
    speaker: 'Отшельник',
    role: 'Наставник Чёрного Бора',
    avatar: '🧙‍♂️',
    text:
      'Дорога к Святилищу Разлома на севере открыта. Перед битвой с Владыкой Пепла советую заглянуть в Кузницу Добрыни на западе или испытать силы на Старом Погосте (северо-запад), чтобы добыть сильное снаряжение!',
    choices: [{ label: 'Я одолею Владыку Пепла!', action: 'close', style: 'primary' }]
  },
  devil_vision: {
    speaker: 'Дьявол (Видение из Разлома)',
    role: 'Искуситель и Владыка Сделки',
    avatar: '😈',
    text:
      'Ха-ха-ха! Простодушный писец одолел моего Стража! Неужели ты до сих пор не понял, ПОЧЕМУ моя сделка дала трещину?\n\n' +
      'Я должен был проглотить твою душу целиком в ту же секунду, как ты коснулся проклятых чернил! Но что-то внутри тебя обожгло даже меня…\n\n' +
      'Спроси своего старика-отшельника, чья кровь течёт в твоих жилах. Мы ещё встретимся в Княжем Граде!',
    choices: [{ label: 'Вернуться к Отшельнику за разгадкой!', action: 'after_devil_vision', style: 'primary' }]
  },
  hermit_finale: {
    speaker: 'Отшельник',
    role: 'Наставник Чёрного Бора',
    avatar: '🧙‍♂️',
    text:
      'Пришло время сказать правду, которую я почуял сразу.\n\n' +
      'В твоём роду течёт кровь самого АРХАНГЕЛА. Когда тьма попыталась забрать твою душу, небесная половина отбила удар и расколола проклятие.\n\n' +
      'Твой рог и обгоревшая рука — знак того, что в тебе сошлись Свет Небес и Пламя Бездны. Ты — единственный, кто способен достать Дьявола!',
    choices: [{ label: '✦ Завершить Главу I', action: 'trigger_finale', style: 'primary' }]
  }
};
