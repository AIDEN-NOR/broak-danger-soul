// Broak Danger Soul — 4 Continents + Floating Sky Islands, 3 Kingdoms, Airship Network,
// 3-Branch Talent Tree, Devil's Hard Moral Choices & God's Sky Island Quests

export const CONTINENTS = {
  rus: {
    id: 'rus',
    name: 'Континент I · Русь Света',
    kingdomName: 'Княжий Форт Всеволода',
    cx: 0,
    cz: 0,
    radius: 365,
    baseY: 0,
    dock: { x: -92, z: 235, name: 'Пристань «Светлая Гавань» (Русь Света)' },
    castle: { x: 0, z: 245, name: 'Княжий Форт Всеволода' },
    color: '#66d98a',
    desc: 'Центральный континент лесов, Избы Отшельника и Княжьего Форта. 3 данжа.'
  },
  ice: {
    id: 'ice',
    name: 'Континент II · Ледяное Королевство',
    kingdomName: 'Замок Северограда',
    cx: -720,
    cz: -40,
    radius: 260,
    baseY: 0.4,
    dock: { x: -575, z: -20, name: 'Ледяная Пристань (Североград)' },
    castle: { x: -720, z: -40, name: 'Великий Замок Северограда' },
    color: '#7ce8ff',
    desc: 'Западный материк вечных льдов и Великого Замка Северограда. 3 данжа.'
  },
  gold: {
    id: 'gold',
    name: 'Континент III · Золотая Империя',
    kingdomName: 'Замок Солнцеграда',
    cx: 720,
    cz: -40,
    radius: 260,
    baseY: 0.4,
    dock: { x: 575, z: -20, name: 'Золотой Порт (Солнцеград)' },
    castle: { x: 720, z: -40, name: 'Золотой Замок Солнцеграда' },
    color: '#ffd24d',
    desc: 'Восточный материк золотых степей, Императора Святослава и Гнезда Дракона. 3 данжа.'
  },
  devil: {
    id: 'devil',
    name: 'Континент IV · Остров Морвэна',
    kingdomName: 'Чёрная Цитадель Бездны',
    cx: 0,
    cz: -760,
    radius: 210,
    baseY: 0.5,
    dock: { x: 0, z: -615, name: 'Пепельный Причал (Остров Морвэна)' },
    castle: { x: 0, z: -760, name: 'Чёрная Цитадель Морвэна' },
    color: '#ff3b3b',
    desc: 'Северный проклятый континент. Пройди 3 тяжёлых выбора, чтобы сразиться с самим Морвэном!'
  },
  sky: {
    id: 'sky',
    name: 'Небесные Острова · Царство Хранителя',
    kingdomName: 'Престол Хранителя',
    cx: 0,
    cz: 720,
    radius: 170,
    baseY: 85,
    isSky: true,
    dock: { x: 0, z: 625, name: 'Небесная Пристань Облаков' },
    castle: { x: 0, z: 720, name: 'Престол Хранителя' },
    color: '#fff2a6',
    desc: 'Парящие острова в облаках. Прилетай на Фрегате и пройди испытания у Престола, чтобы получить крылья.'
  }
};

// 3-Branch RPG Talent Tree (12 Talents, each 1..5 ranks)
export const TALENT_TREE = [
  // Branch 1: Light of the Archangel (Defense & Healing)
  {
    id: 'light_vitality',
    branch: 'Свет Первого Писца',
    icon: '💛',
    name: 'Кровь Херувима',
    maxRank: 5,
    desc: '+45 к Макс. HP за ранг.',
    effect: (r) => ({ maxHp: r * 45 })
  },
  {
    id: 'light_aegis',
    branch: 'Свет Первого Писца',
    icon: '🛡️',
    name: 'Небесный Щит',
    maxRank: 5,
    desc: '+4% к защите от любого урона за ранг.',
    effect: (r) => ({ defense: r * 0.04 })
  },
  {
    id: 'light_grace',
    branch: 'Свет Первого Писца',
    icon: '✨',
    name: 'Сияние Исцеления',
    maxRank: 3,
    desc: '+25% к силе лечения и зелий за ранг.',
    effect: (r) => ({ healMult: r * 0.25 })
  },
  {
    id: 'light_purity',
    branch: 'Свет Первого Писца',
    icon: '🕊️',
    name: 'Чистота Души',
    maxRank: 3,
    desc: 'Замедляет рост Проклятия и усиливает регенерацию HP.',
    effect: (r) => ({ regenHp: r * 3 })
  },

  // Branch 2: Flame of Ash (Damage & Crit)
  {
    id: 'ash_might',
    branch: 'Пламя Пепла',
    icon: '🔥',
    name: 'Ярость Обгоревшей Руки',
    maxRank: 5,
    desc: '+12 к урону всех атак и магии за ранг.',
    effect: (r) => ({ damage: r * 12 })
  },
  {
    id: 'ash_crit',
    branch: 'Пламя Пепла',
    icon: '⚡',
    name: 'Искра Казни',
    maxRank: 5,
    desc: '+5% к шансу критического удара за ранг.',
    effect: (r) => ({ crit: r * 0.05 })
  },
  {
    id: 'ash_leech',
    branch: 'Пламя Пепла',
    icon: '🩸',
    name: 'Поглощение Пепла',
    maxRank: 3,
    desc: '+4% вампиризма от нанесённого урона за ранг.',
    effect: (r) => ({ lifesteal: r * 0.04 })
  },
  {
    id: 'ash_slayer',
    branch: 'Пламя Пепла',
    icon: '🐉',
    name: 'Убийца Драконов и Разорителей',
    maxRank: 3,
    desc: '+15% дополнительного урона по боссам за ранг.',
    effect: (r) => ({ bossDamageMult: r * 0.15 })
  },

  // Branch 3: Wanderer's Will (Speed, Cooldowns & Fortune)
  {
    id: 'will_stride',
    branch: 'Воля Странника',
    icon: '🌪️',
    name: 'Шаг Ветра',
    maxRank: 5,
    desc: '+0.7 к скорости бега за ранг.',
    effect: (r) => ({ speed: r * 0.7 })
  },
  {
    id: 'will_haste',
    branch: 'Воля Странника',
    icon: '⏳',
    name: 'Быстрое Чтение Свитков',
    maxRank: 4,
    desc: '-7% перезарядки всех скиллов за ранг.',
    effect: (r) => ({ cdr: r * 0.07 })
  },
  {
    id: 'will_fortune',
    branch: 'Воля Странника',
    icon: '🪙',
    name: 'Удача Купца',
    maxRank: 3,
    desc: '+25% к получаемому опыту и золоту за ранг.',
    effect: (r) => ({ xpGoldMult: r * 0.25 })
  },
  {
    id: 'will_dark_mastery',
    branch: 'Воля Странника',
    icon: '🌋',
    name: 'Власть над Тёмной Сущностью',
    maxRank: 3,
    desc: '+5 сек. длительности формы Тёмной Сущности [8] за ранг.',
    effect: (r) => ({ darkBonusSec: r * 5 })
  }
];

// 3 Hard Moral Trials at the Devil's Gate (Continent IV) before Dungeon X unlocks!
export const DEVIL_TRIALS = [
  {
    id: 'trial_sacrifice',
    title: 'Испытание I · Цена Силы',
    speaker: 'Страж Врат Бездны',
    avatar: '⚖️',
    text:
      'Перед тобой Врата самого Морвэна. Просто так сюда не войти — ты должен принести жертву на маяк.\n\n' +
      'Что ты отдашь, чтобы сломать первую печать?',
    choices: [
      {
        label: '🩸 Отдать часть жизненной силы (-15% макс. HP, но +35 к урону навсегда)',
        effect: 'blood_pact',
        summary: 'Клятва Крови: +35 урона, -15% макс. HP'
      },
      {
        label: '🪙 Отдать половину золота и 2 зелья (сохранить чистоту, +12% защиты навсегда)',
        effect: 'gold_tithe',
        summary: 'Обет Нестяжания: +12% защиты'
      }
    ]
  },
  {
    id: 'trial_truth',
    title: 'Испытание II · Выбор Памяти',
    speaker: 'Зеркало Морвэна',
    avatar: '🪞',
    text:
      'Морвэн показывает тебе сожжённый архив, где ты писал Кодекс. В огне кричат твои товарищи, а рядом горит последняя реликвия.\n\n' +
      'Что ты признаёшь своей главной виной?',
    choices: [
      {
        label: '🔥 «Я доверился Морвэну ради гордыни» (+15% крит, +1 Очко Таланта)',
        effect: 'confess_pride',
        summary: 'Признание Гордыни: +15% крит, +1 Талант'
      },
      {
        label: '✨ «Я не смог защитить невинных» (+120 макс. HP, +1 Очко Таланта)',
        effect: 'confess_mercy',
        summary: 'Признание Милосердия: +120 HP, +1 Талант'
      }
    ]
  },
  {
    id: 'trial_blood',
    title: 'Испытание III · Кровь Первого Писца',
    speaker: 'Голос Морвэна из Бездны',
    avatar: '🌋',
    text:
      'Последняя печать! Ты — потомок Первого Писца, но в твоей руке горит мой огонь.\n\n' +
      'С каким обетом ты переступишь порог моего Тронного Зала?',
    choices: [
      {
        label: '⚔️ «Я сожгу тебя твоим же пламенем!» (+25% урона по боссам, Врата открыты!)',
        effect: 'oath_wrath',
        summary: 'Обет Возмездия: +25% урона по боссам'
      },
      {
        label: '🕊️ «Я иду к Хранителю на Небесные Острова за искуплением» (+15% вампиризма и +15% защиты, Врата открыты!)',
        effect: 'oath_redemption',
        summary: 'Обет Искупления: +15% вампиризма и защиты'
      }
    ]
  }
];

// 5 Sacred Quests from God on the Floating Sky Islands (after defeating the Devil!)
export const SKY_GOD_QUESTS = [
  {
    id: 'sky_q1',
    index: 1,
    title: 'Испытание I · Смирение Света',
    desc: 'Дотронься до Западного Небесного Маяка Смирения на парящих островах.',
    target: { x: -58, z: 715 },
    rewardXp: 400,
    rewardTalent: 1
  },
  {
    id: 'sky_q2',
    index: 2,
    title: 'Испытание II · Печать Истины',
    desc: 'Зажги Восточный Небесный Маяк Истины на краю облаков.',
    target: { x: 58, z: 715 },
    rewardXp: 450,
    rewardTalent: 1
  },
  {
    id: 'sky_q3',
    index: 3,
    title: 'Испытание III · Очищение Обгоревшей Руки',
    desc: 'Омой проклятую руку в Небесном Источнике на северном выступе островов.',
    target: { x: 0, z: 785 },
    rewardXp: 500,
    rewardTalent: 1
  },
  {
    id: 'sky_q4',
    index: 4,
    title: 'Испытание IV · Эхо Собственной Тени',
    desc: 'Срази Стража Небесного Суда (испытание духа), появившегося перед Престолом.',
    target: { x: 0, z: 745 },
    requiresBossKill: true,
    rewardXp: 700,
    rewardTalent: 2
  },
  {
    id: 'sky_q5',
    index: 5,
    title: 'Испытание V · Восстановление Души',
    desc: 'Вернись к Престолу Хранителя и заверши ритуал воссоединения твоей расколотой души!',
    target: { x: 0, z: 720 },
    rewardXp: 1500,
    rewardTalent: 3
  }
];
