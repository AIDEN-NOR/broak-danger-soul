// Preserve early costs, then ease the late climb to match the first-clear XP budget.
export function nextLevel(level) {
  const n = level-1;
  const late = Math.max(0,n-15);
  return late ? 4260 + 180*late + late*late : Math.round(165 + 210*n + 4.2*n*n);
}
export function restoreExperience(player,data) {
  player.xpToNext = nextLevel(player.level);
  player.xp = Math.min(player.xpToNext-1, Math.max(0,
    Math.round((data.xp || 0)/data.xpToNext*player.xpToNext)));
}
export const discoveryXp = dungeon => 35+4*dungeon.recLevel;
export const clearXp = dungeon => 120+24*dungeon.recLevel;
