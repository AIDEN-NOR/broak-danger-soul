// Broak Danger Soul — v0.19: Crafting Profession, Crafting Mastery Level (1..20),
// Gathering Resources, Craftable Equipment & Cooking Food Buffs!

export const RESOURCES = {
  wood:{id:'wood',name:'Древесина',icon:'🪵'},
  fish:{id:'fish',name:'Форель',icon:'🐟'},
  iron_ore: { id: 'iron_ore', name: 'Железная руда', icon: '⛏️' },
  frost_crystal: { id: 'frost_crystal', name: 'Ледяной кристалл', icon: '❄️' },
  gold_ingot: { id: 'gold_ingot', name: 'Золотой слиток', icon: '☀️' },
  dragon_scale: { id: 'dragon_scale', name: 'Чешуя Дракона', icon: '🐉' },
  dragon_heart: { id: 'dragon_heart', name: 'Сердце Дракона (из 8)', icon: '❤️‍🔥' },
  herbs: { id: 'herbs', name: 'Лесные травы', icon: '🌿' },
  meat: { id: 'meat', name: 'Мясо дичи', icon: '🍖' },
  honey: { id: 'honey', name: 'Дикий мёд', icon: '🍯' }
};

// Craftable Equipment Items (registered into ITEMS dynamically or referenced by id)
export const CRAFTED_ITEMS = {
  craft_wanderer_staff: {
    id: 'craft_wanderer_staff',
    name: 'Кованый Посох Странника',
    slot: 'weapon',
    rarity: 'rare',
    icon: '🪄',
    visual: 'staff',
    price: 0,
    stats: { damage: 24, crit: 0.08 },
    desc: 'Собственноручно выкованный посох (+24 урона, +8% крит).'
  },
  craft_forest_charm: {
    id: 'craft_forest_charm',
    name: 'Рунический Оберег Леса',
    slot: 'stigma',
    rarity: 'rare',
    icon: '🧿',
    price: 0,
    stats: { maxHp: 75, defense: 0.08 },
    desc: 'Крафтовый оберег (+75 HP, +8% защиты).'
  },
  craft_iron_mail: {
    id: 'craft_iron_mail',
    name: 'Железная Кольчуга Дружины',
    slot: 'relic',
    rarity: 'rare',
    icon: '🛡️',
    price: 0,
    stats: { defense: 0.18, maxHp: 90 },
    desc: 'Прочная кованая кольчуга (+18% защиты, +90 HP).'
  },
  craft_frost_blade: {
    id: 'craft_frost_blade',
    name: 'Морозный Клинок Мастера',
    slot: 'weapon',
    rarity: 'epic',
    icon: '⚔️',
    visual: 'sword',
    price: 0,
    stats: { damage: 48, crit: 0.14 },
    desc: 'Выкован из ледяных кристаллов (+48 урона, +14% крит).'
  },
  craft_north_talisman: {
    id: 'craft_north_talisman',
    name: 'Ледяной Талисман Севера',
    slot: 'stigma',
    rarity: 'epic',
    icon: '❄️',
    price: 0,
    stats: { damage: 26, maxHp: 130, defense: 0.10 },
    desc: 'Талисман силы Северограда (+26 урона, +130 HP, +10% защиты).'
  },
  craft_sun_staff: {
    id: 'craft_sun_staff',
    name: 'Солнечный Посох Горна',
    slot: 'weapon',
    rarity: 'legendary',
    icon: '☀️',
    visual: 'staff',
    price: 0,
    stats: { damage: 72, crit: 0.20, lifesteal: 0.06 },
    desc: 'Золотой шедевр Солнцеграда (+72 урона, +20% крит, +6% вампиризма).'
  },
  craft_imperial_plate: {
    id: 'craft_imperial_plate',
    name: 'Золотая Кираса Империи',
    slot: 'relic',
    rarity: 'legendary',
    icon: '🏅',
    price: 0,
    stats: { defense: 0.30, maxHp: 220, speed: 1.2 },
    desc: 'Мастерская кираса (+30% защиты, +220 HP, +1.2 скорости).'
  },
  craft_archangel_blade: {
    id: 'craft_archangel_blade',
    name: 'Звёздный Меч Зари (Шедевр)',
    slot: 'weapon',
    rarity: 'legendary',
    icon: '🕊️',
    visual: 'sword',
    price: 0,
    stats: { damage: 110, crit: 0.26, lifesteal: 0.12, maxHp: 150 },
    desc: 'Вершина кузнечного искусства (+110 урона, +26% крит, +12% вампиризма, +150 HP)!'
  },
  craft_dragon_armor: {
    id: 'craft_dragon_armor',
    name: 'Драконья Броня · Незачарованный Каркас 🐉',
    slot: 'relic',
    rarity: 'epic',
    icon: '🐉',
    price: 0,
    stats: { defense: 0.36, maxHp: 300, damage: 22, crit: 0.10, speed: 1.6 },
    desc: 'Выкована из 4 Сердец Дракона (+36% защиты, +300 HP). Зачаруйте её всеми 7 Сердцами Дракона, чтобы получить Кап-Броню против Морвэна!'
  },
  craft_dragon_armor_enchanted: {
    id: 'craft_dragon_armor_enchanted',
    name: 'Зачарованная Драконья Броня (КАП · 8 Драконов) 🐉✨',
    slot: 'relic',
    rarity: 'legendary',
    icon: '🔥',
    price: 0,
    isDragonCapArmor: true,
    stats: { defense: 0.54, maxHp: 560, damage: 52, crit: 0.22, lifesteal: 0.10, speed: 2.3 },
    desc: 'АБСОЛЮТНЫЙ КАП БРОНИ (Сила всех 8 Драконов!). ТОЛЬКО в ней можно пробить Щит Разлома, победить 3 части Морвэна и искоренить зло!'
  }
};

export const GEAR_RECIPES = [
  { itemId: 'craft_wanderer_staff', reqLevel: 1, xp: 35, cost: { iron_ore: 3, herbs: 1 } },
  { itemId: 'craft_forest_charm',   reqLevel: 1, xp: 35, cost: { iron_ore: 2, herbs: 3 } },
  { itemId: 'craft_iron_mail',      reqLevel: 2, xp: 55, cost: { iron_ore: 5, honey: 1 } },
  { itemId: 'craft_frost_blade',    reqLevel: 3, xp: 80, cost: { iron_ore: 4, frost_crystal: 3 } },
  { itemId: 'craft_north_talisman', reqLevel: 4, xp: 95, cost: { frost_crystal: 4, honey: 2 } },
  { itemId: 'craft_sun_staff',      reqLevel: 5, xp: 130, cost: { gold_ingot: 4, frost_crystal: 2 } },
  { itemId: 'craft_imperial_plate', reqLevel: 6, xp: 160, cost: { gold_ingot: 5, iron_ore: 4 } },
  { itemId: 'craft_dragon_armor',          reqLevel: 7, xp: 350, cost: { dragon_heart: 4, dragon_scale: 4, gold_ingot: 5, frost_crystal: 4 } },
  { itemId: 'craft_dragon_armor_enchanted',reqLevel: 9, xp: 500, reqItem: 'craft_dragon_armor', reqAllEightDragons: true, cost: { dragon_heart: 4, dragon_scale: 6, gold_ingot: 6 } },
  { itemId: 'craft_archangel_blade',       reqLevel: 8, xp: 240, cost: { gold_ingot: 5, dragon_scale: 3, frost_crystal: 3 } }
];

// 5 Cooking / Food Recipes with Instant Heal + Timed Combat Buffs!
export const FOOD_RECIPES = [
  {
    id: 'food_hermit_soup',
    name: 'Похлёбка Отшельника',
    icon: '🍲',
    reqLevel: 1,
    xp: 25,
    cost: { herbs: 2, meat: 1 },
    heal: 90,
    duration: 180,
    buff: { regenHp: 5 },
    desc: '+90 HP сразу и +5 HP/сек регенерации на 3 мин.'
  },
  {
    id: 'food_hunter_roast',
    name: 'Жаркое Охотника',
    icon: '🍖',
    reqLevel: 2,
    xp: 40,
    cost: { meat: 3, herbs: 1 },
    heal: 120,
    duration: 240,
    buff: { damage: 22, crit: 0.10 },
    desc: '+120 HP сразу · +22 урона и +10% крит на 4 мин!'
  },
  {
    id: 'food_north_sbiten',
    name: 'Медовый Сбитень Севера',
    icon: '🍯',
    reqLevel: 3,
    xp: 55,
    cost: { honey: 2, herbs: 2 },
    heal: 140,
    duration: 240,
    buff: { defense: 0.18, maxHp: 120 },
    desc: '+140 HP сразу · +18% защиты и +120 Макс. HP на 4 мин!'
  },
  {
    id: 'food_falcon_tea',
    name: 'Эликсир Сокола',
    icon: '🍵',
    reqLevel: 4,
    xp: 70,
    cost: { herbs: 3, honey: 2, frost_crystal: 1 },
    heal: 110,
    duration: 300,
    buff: { speed: 2.5, cdr: 0.15 },
    desc: '+110 HP · +2.5 скорости бега и -15% перезарядки скиллов на 5 мин!'
  },
  {
    id: 'food_archangel_feast',
    name: 'Царский Пир Первого Писца',
    icon: '🍗',
    reqLevel: 6,
    xp: 120,
    cost: { meat: 3, honey: 3, herbs: 3, gold_ingot: 1 },
    heal: 9999,
    duration: 360,
    buff: { damage: 42, maxHp: 200, crit: 0.15, regenHp: 8 },
    desc: 'Полное HP · +42 урона, +200 HP, +15% крит и +8 HP/сек на 6 мин!'
  },
  // Essential Hell Survival & Combat Potions (Anti-Burn, Crafted Heal, Mana!)
  {
    id: 'potion_antiburn',
    name: 'Зелье Против Горения Разлома (3 мин)',
    icon: '🧊',
    reqLevel: 1,
    xp: 35,
    cost: { frost_crystal: 1, herbs: 2, honey: 1 },
    isAntiBurnPotion: true,
    heal: 60,
    duration: 180,
    buff: { fireImmune: true },
    desc: 'Полностью ЗАЩИЩАЕТ от урона горением Разлома (-10 HP/сек → 0) на 3 минуты!'
  },
  {
    id: 'potion_craft_heal',
    name: 'Большая Хилка (×2 Зелья HP)',
    icon: '🧪',
    reqLevel: 1,
    xp: 25,
    cost: { herbs: 2, honey: 1 },
    isHealPotionCraft: true,
    desc: 'Создаёт сразу +2 Зелья Исцеления [F] в вашу сумку!'
  },
  {
    id: 'potion_craft_mana',
    name: 'Эликсир Маны (×2 Зелья Маны)',
    icon: '💧',
    reqLevel: 1,
    xp: 25,
    cost: { herbs: 2, iron_ore: 1 },
    isManaPotionCraft: true,
    desc: 'Создаёт +2 Зелья Маны (+100 Маны при использовании на [B])!'
  }
];
