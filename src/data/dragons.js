// Broak Danger Soul — 7 Ancient Dragons across all 4 Continents (15-Hour RPG Progression!)
// Defeating all 7 Dragons grants 7 Dragon Hearts -> required to Craft & ENCHANT the Dragon Cap Armor
// to pierce the Devil's Hellfire Shield and eradicate evil!

export const SEVEN_DRAGONS = [
  {
    id: 'dragon_1_forest',
    index: 1,
    continent: 'Континент I · Русь Света',
    name: 'Дракон I · Виверна Чёрного Бора',
    level: 8,
    hp: 2200,
    damage: 44,
    speed: 4.8,
    scale: 1.15,
    x: -145,
    z: -135,
    xp: 650,
    gold: 420
  },
  {
    id: 'dragon_2_coast',
    index: 2,
    continent: 'Континент I · Русь Света',
    name: 'Дракон II · Огненный Змей Южного Берега',
    level: 12,
    hp: 2900,
    damage: 54,
    speed: 4.9,
    scale: 1.22,
    x: 155,
    z: 225,
    xp: 850,
    gold: 540
  },
  {
    id: 'dragon_3_frost_peak',
    index: 3,
    continent: 'Континент II · Североград',
    name: 'Дракон III · Ледяной Дракон Вершин',
    level: 16,
    hp: 3600,
    damage: 64,
    speed: 5.0,
    scale: 1.28,
    x: -790,
    z: -185,
    xp: 1100,
    gold: 680
  },
  {
    id: 'dragon_4_blizzard',
    index: 4,
    continent: 'Континент II · Североград',
    name: 'Дракон IV · Дракон Вечной Вьюги',
    level: 19,
    hp: 4300,
    damage: 72,
    speed: 5.1,
    scale: 1.32,
    x: -640,
    z: 135,
    xp: 1350,
    gold: 820
  },
  {
    id: 'dragon_5_sun',
    index: 5,
    continent: 'Континент III · Солнцеград',
    name: 'Дракон V · Золотой Дракон Солнцеграда',
    level: 23,
    hp: 5100,
    damage: 82,
    speed: 5.2,
    scale: 1.38,
    x: 785,
    z: 135,
    xp: 1650,
    gold: 980
  },
  {
    id: 'dragon_6_nest',
    index: 6,
    continent: 'Континент III · Гнездо Дракона (Данж VII)',
    name: 'Дракон VI · Огнекрылый Змей-Горыныч',
    level: 26,
    hp: 5600,
    damage: 88,
    speed: 5.2,
    scale: 1.45,
    x: 845,
    z: -140,
    inDungeonId: 'dungeon_dragon_nest', // Counted automatically when defeating Dungeon VII Dragon Boss!
    xp: 1900,
    gold: 1200
  },
  {
    id: 'dragon_7_abyss',
    index: 7,
    continent: 'Континент IV · Остров Дьявола',
    name: 'Дракон VII · Чёрный Дракон Пепла Бездны',
    level: 29,
    hp: 6800,
    damage: 98,
    speed: 5.4,
    scale: 1.55,
    x: 95,
    z: -745,
    xp: 2500,
    gold: 1600
  }
];
