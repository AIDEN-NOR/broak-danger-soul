// Broak Danger Soul — 10 Epic Multi-Chamber Dungeons (~10 min each):
// 3 Dungeons on Continent I (Rus) + 3 on Continent II (Ice Kingdom) + 3 on Continent III (Golden Empire, incl. Ancient Dragon!)
// + Dungeon X on Continent IV (Devil's Sanctum — unlocked after 3 Hard Moral Trials!)

export const DUNGEONS = [
  // ===== CONTINENT I: РУСЬ СВЕТА (3 Dungeons) =====
  {
    id: 'dungeon_catacombs',
    index: 1,
    continent: 'rus',
    name: 'Катакомбы Пепельного Монастыря',
    shortName: 'Данж I · Катакомбы',
    recLevel: 3,
    portal: { x: -118, z: 92 },
    theme: { wall: 0x3b3545, floor: 0x26222e, accent: 0xff8c42, fog: 0x181322, light: 0xff9b54 },
    mobTemplate: 'imp',
    eliteTemplate: 'wolf',
    miniBoss1: { name: 'Страж Склепа · Костяной Монах', hp: 340, damage: 22, modelKey: 'elite_knight', scale: 1.25 },
    miniBoss2: { name: 'Хранитель Реликвий · Чёрный Дьякон', hp: 430, damage: 26, modelKey: 'elite_knight', scale: 1.35 },
    boss: { id: 'boss_inquisitor', name: 'Архи-Инквизитор Костей', hp: 920, damage: 34, speed: 4.5, modelKey: 'boss_serpent', scale: 1.45, xp: 380, gold: 260, isDragon: false }
  },
  {
    id: 'dungeon_wolf_lair',
    index: 2,
    continent: 'rus',
    name: 'Волчье Логово Чёрного Бора',
    shortName: 'Данж II · Логово',
    recLevel: 6,
    portal: { x: 138, z: -78 },
    theme: { wall: 0x2d382c, floor: 0x1e241c, accent: 0x7be06b, fog: 0x101c12, light: 0x92f078 },
    mobTemplate: 'wolf',
    eliteTemplate: 'wolf_leader',
    miniBoss1: { name: 'Кровавый Клык · Альфа-Охотник', hp: 520, damage: 28, modelKey: 'wolf', scale: 1.35 },
    miniBoss2: { name: 'Лютый Волкодлак Чащи', hp: 640, damage: 33, modelKey: 'wolf', scale: 1.45 },
    boss: { id: 'boss_fenrir', name: 'Древний Вожак Фенрир', hp: 1350, damage: 42, speed: 5.4, modelKey: 'wolf', scale: 1.85, xp: 520, gold: 340, isDragon: false }
  },
  {
    id: 'dungeon_sunken_crypt',
    index: 3,
    continent: 'rus',
    name: 'Затопленный Склеп Утопленников',
    shortName: 'Данж III · Склеп',
    recLevel: 9,
    portal: { x: 185, z: 118 },
    theme: { wall: 0x223845, floor: 0x16242e, accent: 0x45d4ff, fog: 0x0b1c26, light: 0x52dcff },
    mobTemplate: 'imp',
    eliteTemplate: 'elite_knight',
    miniBoss1: { name: 'Утопленный Сотник', hp: 720, damage: 36, modelKey: 'elite_knight', scale: 1.3 },
    miniBoss2: { name: 'Ведьмак Болотных Вод', hp: 860, damage: 41, modelKey: 'boss_serpent', scale: 1.2 },
    boss: { id: 'boss_depths', name: 'Воевода Глубин Нави', hp: 1820, damage: 50, speed: 4.6, modelKey: 'elite_knight', scale: 1.8, xp: 680, gold: 440, isDragon: false }
  },

  // ===== CONTINENT II: ЛЕДЯНОЕ КОРОЛЕВСТВО СЕВЕРОГРАДА (3 Dungeons) =====
  {
    id: 'dungeon_cursed_forge',
    index: 4,
    continent: 'ice',
    name: 'Кузница Проклятого Железа',
    shortName: 'Данж IV · Кузница (Лёд)',
    recLevel: 12,
    portal: { x: -835, z: 75 },
    theme: { wall: 0x3d2420, floor: 0x261714, accent: 0xff5a1f, fog: 0x210e0a, light: 0xff6b2e },
    mobTemplate: 'wolf',
    eliteTemplate: 'elite_knight',
    miniBoss1: { name: 'Молотобоец Пекла', hp: 960, damage: 44, modelKey: 'elite_knight', scale: 1.4 },
    miniBoss2: { name: 'Надсмотрщик Плавильни', hp: 1120, damage: 49, modelKey: 'elite_knight', scale: 1.5 },
    boss: { id: 'boss_golem', name: 'Железный Голем-Палач', hp: 2350, damage: 58, speed: 4.1, modelKey: 'fire_golem_boss', scale: 1.35, xp: 860, gold: 560, isDragon: false, dropItem: 'forge_hammer' }
  },
  {
    id: 'dungeon_stargazer_tower',
    index: 5,
    continent: 'ice',
    name: 'Башня Забытых Звездочётов',
    shortName: 'Данж V · Башня (Лёд)',
    recLevel: 15,
    portal: { x: -640, z: -175 },
    theme: { wall: 0x2a244a, floor: 0x1a1530, accent: 0xb678ff, fog: 0x120b26, light: 0xc28cff },
    mobTemplate: 'imp',
    eliteTemplate: 'elite_knight',
    miniBoss1: { name: 'Ученик Звёздного Разлома', hp: 1220, damage: 52, modelKey: 'boss_serpent', scale: 1.25 },
    miniBoss2: { name: 'Хранитель Астролябии', hp: 1420, damage: 58, modelKey: 'boss_serpent', scale: 1.35 },
    boss: { id: 'boss_archmage', name: 'Архимаг Разлома · Чернокнижник', hp: 2950, damage: 66, speed: 4.8, modelKey: 'boss_serpent', scale: 1.75, xp: 1050, gold: 680, isDragon: false, dropItem: 'star_staff' }
  },
  {
    id: 'dungeon_frost_tomb',
    index: 6,
    continent: 'ice',
    name: 'Ледяная Гробница Древних Ярлов',
    shortName: 'Данж VI · Гробница (Лёд)',
    recLevel: 18,
    portal: { x: -855, z: -145 },
    theme: { wall: 0x1e3c5c, floor: 0x102238, accent: 0x6ee7ff, fog: 0x091628, light: 0x80efff },
    mobTemplate: 'wolf',
    eliteTemplate: 'elite_knight',
    miniBoss1: { name: 'Морозный Берсерк', hp: 1450, damage: 58, modelKey: 'elite_knight', scale: 1.45 },
    miniBoss2: { name: 'Ведьма Вечной Вьюги', hp: 1680, damage: 64, modelKey: 'boss_serpent', scale: 1.4 },
    boss: { id: 'boss_frost_jarl', name: 'Ледяной Ярл Снежной Бури', hp: 3450, damage: 72, speed: 4.9, modelKey: 'ice_giant_boss', scale: 1.35, xp: 1220, gold: 780, isDragon: false, dropItem: 'jarl_ice_blade' }
  },

  // ===== CONTINENT III: ЗОЛОТАЯ ИМПЕРИЯ СОЛНЦЕГРАДА (3 Dungeons, incl. DRAGON!) =====
  {
    id: 'dungeon_dragon_nest',
    index: 7,
    continent: 'gold',
    name: 'Гнездо Древнего Дракона (Огненная Пропасть)',
    shortName: 'Данж VII · Дракон 🐉 (Золото)',
    recLevel: 21,
    portal: { x: 845, z: -140 },
    theme: { wall: 0x3d1c16, floor: 0x24100c, accent: 0xff4500, fog: 0x240a05, light: 0xff5e1a },
    mobTemplate: 'imp',
    eliteTemplate: 'elite_knight',
    miniBoss1: { name: 'Драконий Жрец Пламени', hp: 1850, damage: 66, modelKey: 'boss_serpent', scale: 1.4 },
    miniBoss2: { name: 'Рыцарь Драконьей Крови', hp: 2150, damage: 72, modelKey: 'elite_knight', scale: 1.6 },
    boss: { id: 'boss_ancient_dragon', name: 'Огнекрылый Древний Дракон · Змей-Горыныч', hp: 5000, damage: 85, speed: 5.0, modelKey: 'dragon_boss', scale: 1.45, xp: 1800, gold: 1200, isDragon: true, dropItem: 'dragon_flame_staff' }
  },
  {
    id: 'dungeon_amber_caves',
    index: 8,
    continent: 'gold',
    name: 'Пещеры Кровавого Янтаря',
    shortName: 'Данж VIII · Янтарь (Золото)',
    recLevel: 24,
    portal: { x: 850, z: 80 },
    theme: { wall: 0x45222c, floor: 0x2b131b, accent: 0xff3d6e, fog: 0x240b14, light: 0xff5480 },
    mobTemplate: 'wolf',
    eliteTemplate: 'elite_knight',
    miniBoss1: { name: 'Янтарный Палач', hp: 2150, damage: 74, modelKey: 'elite_knight', scale: 1.5 },
    miniBoss2: { name: 'Тёмная Княжна Нави', hp: 2450, damage: 80, modelKey: 'boss_serpent', scale: 1.5 },
    boss: { id: 'boss_shadow_queen', name: 'Королева Кровавых Теней', hp: 5400, damage: 90, speed: 5.3, modelKey: 'boss_serpent', scale: 1.9, xp: 2000, gold: 1350, isDragon: false, dropItem: 'amber_cloak' }
  },
  {
    id: 'dungeon_sun_temple',
    index: 9,
    continent: 'gold',
    name: 'Храм Забытого Солнца',
    shortName: 'Данж IX · Храм (Золото)',
    recLevel: 27,
    portal: { x: 645, z: -185 },
    theme: { wall: 0x4a3818, floor: 0x2b200d, accent: 0xffd24d, fog: 0x241908, light: 0xffe073 },
    mobTemplate: 'imp',
    eliteTemplate: 'elite_knight',
    miniBoss1: { name: 'Золотой Страж Сварога', hp: 2400, damage: 80, modelKey: 'elite_knight', scale: 1.6 },
    miniBoss2: { name: 'Пророк Солнечного Затмения', hp: 2750, damage: 86, modelKey: 'boss_serpent', scale: 1.6 },
    boss: { id: 'boss_sun_titan', name: 'Падший Титан Затмения', hp: 6000, damage: 96, speed: 5.0, modelKey: 'fire_golem_boss', scale: 1.5, xp: 2300, gold: 1550, isDragon: false, dropItem: 'eclipse_crown' }
  },

  // ===== CONTINENT IV: ОСТРОВ ДЬЯВОЛА — ФИНАЛЬНЫЙ ДАНЖ X (После 3 сложных выборов!) =====
  {
    id: 'dungeon_devil_sanctum',
    index: 10,
    continent: 'devil',
    requiresDevilTrials: true,
    isDevilDungeon: true,
    name: 'Чертоги Дьявола · Тронный Зал Бездны',
    shortName: 'Данж X · САМ ДЬЯВОЛ 😈',
    recLevel: 30,
    portal: { x: 0, z: -835 },
    theme: { wall: 0x240b18, floor: 0x14050d, accent: 0xff1a3c, fog: 0x1a030a, light: 0xff2e4d },
    mobTemplate: 'imp',
    eliteTemplate: 'elite_knight',
    miniBoss1: { name: 'Архидемон Искушения', hp: 2800, damage: 88, modelKey: 'boss_serpent', scale: 1.65 },
    miniBoss2: { name: 'Палач Расколотых Душ', hp: 3200, damage: 95, modelKey: 'elite_knight', scale: 1.8 },
    boss: {
      id: 'boss_the_devil',
      name: 'ДЬЯВОЛ · Владыка Проклятой Сделки',
      hp: 7800,
      damage: 112,
      speed: 5.5,
      modelKey: 'devil_boss',
      scale: 1.45,
      xp: 4000,
      gold: 3000,
      isDragon: false,
      isDevilBoss: true,
      dropItem: 'abyss_blade'
    }
  }
];
