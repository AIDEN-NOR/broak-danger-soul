// Broak Danger Soul — 8 Epic Multi-Chamber Dungeons (~10 min each, 15h RPG scale)
// Total Bible Pages = 1 (Hermit Quest) + 1 (Fort Possessed Priest) + 8 dungeons * 6 pages (1 + 1 + 4) = 50 Pages!

export const DUNGEONS = [
  {
    id: 'dungeon_catacombs',
    index: 1,
    name: 'Катакомбы Пепельного Монастыря',
    shortName: 'Данж I · Катакомбы',
    recLevel: 3,
    portal: { x: -118, z: 92 },
    theme: {
      wall: 0x3b3545,
      floor: 0x26222e,
      accent: 0xff8c42,
      fog: 0x181322,
      light: 0xff9b54
    },
    mobTemplate: 'imp',
    eliteTemplate: 'wolf',
    miniBoss1: { name: 'Страж Склепа · Костяной Монах', hp: 340, damage: 22, modelKey: 'elite_knight', scale: 1.25 },
    miniBoss2: { name: 'Хранитель Реликвий · Чёрный Дьякон', hp: 430, damage: 26, modelKey: 'elite_knight', scale: 1.35 },
    boss: {
      id: 'boss_inquisitor',
      name: 'Архи-Инквизитор Костей',
      hp: 920,
      damage: 34,
      speed: 4.5,
      modelKey: 'boss_serpent',
      scale: 1.45,
      xp: 380,
      gold: 260,
      isDragon: false
    }
  },
  {
    id: 'dungeon_wolf_lair',
    index: 2,
    name: 'Волчье Логово Чёрного Бора',
    shortName: 'Данж II · Логово',
    recLevel: 6,
    portal: { x: 138, z: -78 },
    theme: {
      wall: 0x2d382c,
      floor: 0x1e241c,
      accent: 0x7be06b,
      fog: 0x101c12,
      light: 0x92f078
    },
    mobTemplate: 'wolf',
    eliteTemplate: 'wolf_leader',
    miniBoss1: { name: 'Кровавый Клык · Альфа-Охотник', hp: 520, damage: 28, modelKey: 'wolf', scale: 1.35 },
    miniBoss2: { name: 'Лютый Волкодлак Чащи', hp: 640, damage: 33, modelKey: 'wolf', scale: 1.45 },
    boss: {
      id: 'boss_fenrir',
      name: 'Древний Вожак Фенрир',
      hp: 1350,
      damage: 42,
      speed: 5.4,
      modelKey: 'wolf',
      scale: 1.85,
      xp: 520,
      gold: 340,
      isDragon: false
    }
  },
  {
    id: 'dungeon_sunken_crypt',
    index: 3,
    name: 'Затопленный Склеп Утопленников',
    shortName: 'Данж III · Склеп',
    recLevel: 10,
    portal: { x: 185, z: 118 },
    theme: {
      wall: 0x223845,
      floor: 0x16242e,
      accent: 0x45d4ff,
      fog: 0x0b1c26,
      light: 0x52dcff
    },
    mobTemplate: 'imp',
    eliteTemplate: 'elite_knight',
    miniBoss1: { name: 'Утопленный Сотник', hp: 720, damage: 36, modelKey: 'elite_knight', scale: 1.3 },
    miniBoss2: { name: 'Ведьмак Болотных Вод', hp: 860, damage: 41, modelKey: 'boss_serpent', scale: 1.2 },
    boss: {
      id: 'boss_depths',
      name: 'Воевода Глубин Нави',
      hp: 1820,
      damage: 50,
      speed: 4.6,
      modelKey: 'elite_knight',
      scale: 1.8,
      xp: 680,
      gold: 440,
      isDragon: false
    }
  },
  {
    id: 'dungeon_cursed_forge',
    index: 4,
    name: 'Кузница Проклятого Железа',
    shortName: 'Данж IV · Кузница',
    recLevel: 14,
    portal: { x: -225, z: 105 },
    theme: {
      wall: 0x3d2420,
      floor: 0x261714,
      accent: 0xff5a1f,
      fog: 0x210e0a,
      light: 0xff6b2e
    },
    mobTemplate: 'wolf',
    eliteTemplate: 'elite_knight',
    miniBoss1: { name: 'Молотобоец Пекла', hp: 960, damage: 44, modelKey: 'elite_knight', scale: 1.4 },
    miniBoss2: { name: 'Надсмотрщик Плавильни', hp: 1120, damage: 49, modelKey: 'elite_knight', scale: 1.5 },
    boss: {
      id: 'boss_golem',
      name: 'Железный Голем-Палач',
      hp: 2350,
      damage: 58,
      speed: 4.1,
      modelKey: 'elite_knight',
      scale: 2.05,
      xp: 860,
      gold: 560,
      isDragon: false
    }
  },
  {
    id: 'dungeon_stargazer_tower',
    index: 5,
    name: 'Башня Забытых Звездочётов',
    shortName: 'Данж V · Башня',
    recLevel: 18,
    portal: { x: -188, z: -178 },
    theme: {
      wall: 0x2a244a,
      floor: 0x1a1530,
      accent: 0xb678ff,
      fog: 0x120b26,
      light: 0xc28cff
    },
    mobTemplate: 'imp',
    eliteTemplate: 'elite_knight',
    miniBoss1: { name: 'Ученик Звёздного Разлома', hp: 1220, damage: 52, modelKey: 'boss_serpent', scale: 1.25 },
    miniBoss2: { name: 'Хранитель Астролябии', hp: 1420, damage: 58, modelKey: 'boss_serpent', scale: 1.35 },
    boss: {
      id: 'boss_archmage',
      name: 'Архимаг Разлома · Чернокнижник',
      hp: 2950,
      damage: 66,
      speed: 4.8,
      modelKey: 'boss_serpent',
      scale: 1.75,
      xp: 1050,
      gold: 680,
      isDragon: false
    }
  },
  {
    id: 'dungeon_amber_caves',
    index: 6,
    name: 'Пещеры Кровавого Янтаря',
    shortName: 'Данж VI · Пещеры',
    recLevel: 22,
    portal: { x: 235, z: -215 },
    theme: {
      wall: 0x45222c,
      floor: 0x2b131b,
      accent: 0xff3d6e,
      fog: 0x240b14,
      light: 0xff5480
    },
    mobTemplate: 'wolf',
    eliteTemplate: 'elite_knight',
    miniBoss1: { name: 'Янтарный Палач', hp: 1520, damage: 60, modelKey: 'elite_knight', scale: 1.45 },
    miniBoss2: { name: 'Тёмная Княжна Нави', hp: 1750, damage: 66, modelKey: 'boss_serpent', scale: 1.4 },
    boss: {
      id: 'boss_shadow_queen',
      name: 'Королева Кровавых Теней',
      hp: 3600,
      damage: 74,
      speed: 5.3,
      modelKey: 'boss_serpent',
      scale: 1.85,
      xp: 1280,
      gold: 820,
      isDragon: false
    }
  },
  {
    id: 'dungeon_dragon_nest',
    index: 7,
    name: 'Гнездо Древнего Дракона (Огненная Пропасть)',
    shortName: 'Данж VII · Дракон 🐉',
    recLevel: 26,
    portal: { x: 0, z: -295 },
    theme: {
      wall: 0x3d1c16,
      floor: 0x24100c,
      accent: 0xff4500,
      fog: 0x240a05,
      light: 0xff5e1a
    },
    mobTemplate: 'imp',
    eliteTemplate: 'elite_knight',
    miniBoss1: { name: 'Драконий Жрец Пламени', hp: 1900, damage: 68, modelKey: 'boss_serpent', scale: 1.4 },
    miniBoss2: { name: 'Рыцарь Драконьей Крови', hp: 2200, damage: 74, modelKey: 'elite_knight', scale: 1.6 },
    boss: {
      id: 'boss_ancient_dragon',
      name: 'Огнекрылый Древний Дракон · Змей-Горыныч',
      hp: 5200,
      damage: 88,
      speed: 5.0,
      modelKey: 'dragon_boss',
      scale: 1.45,
      xp: 1800,
      gold: 1200,
      isDragon: true
    }
  },
  {
    id: 'dungeon_shattered_citadel',
    index: 8,
    name: 'Цитадель Расколотой Души (Врата Дьявола)',
    shortName: 'Данж VIII · Врата',
    recLevel: 30,
    portal: { x: -295, z: -310 },
    theme: {
      wall: 0x24172b,
      floor: 0x150d1a,
      accent: 0xd926ff,
      fog: 0x14081c,
      light: 0xe14dff
    },
    mobTemplate: 'wolf',
    eliteTemplate: 'elite_knight',
    miniBoss1: { name: 'Судья Пепельного Трона', hp: 2350, damage: 76, modelKey: 'elite_knight', scale: 1.6 },
    miniBoss2: { name: 'Падший Херувим Бездны', hp: 2700, damage: 84, modelKey: 'boss_serpent', scale: 1.6 },
    boss: {
      id: 'boss_devil_herald',
      name: 'Вестник Дьявола · Князь Пепла',
      hp: 6400,
      damage: 98,
      speed: 5.2,
      modelKey: 'boss_serpent',
      scale: 2.1,
      xp: 2500,
      gold: 1800,
      isDragon: false
    }
  }
];
