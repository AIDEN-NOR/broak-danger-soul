// Cost from level L to L+1. Keep the same fraction of a level on migration.
export function nextLevel(level) {
  const n = level-1;
  // Late campaign includes dragon hunts and the Empire's +35% XP gift.
  const late = Math.max(0,n-18);
  return Math.round(100 + 125*n + 1.5*n*n + 40*late*late);
}
export function restoreExperience(player,data) {
  player.xpToNext = nextLevel(player.level);
  player.xp = Math.min(player.xpToNext-1, Math.max(0,
    Math.round((data.xp || 0)/data.xpToNext*player.xpToNext)));
}
export const discoveryXp = dungeon => 45+5*dungeon.recLevel;
export const clearXp = dungeon => 150+30*dungeon.recLevel;
