export function freshProgress() {
  return {
    discovered: [],
    odinLeaf:false, odinStep:0,
    impsKilled: 0,
    wolfLeaderKilled: false,
    spiritResolved: false,
    eliteKnightKilled: false,
    bossDefeated: false,
    yaropolkGifted: false,
    zlataBlessed: false,
    kingQuestAccepted: false,
    priestDefeated: false,
    kingRewardClaimed: false,
    hermitPageClaimed: false,
    portals: [],
    altars: [],
    clearedDungeons: [],
    dungeonMinibosses: [],
    devilTrialsDone: 0,
    devilDefeated: false,
    skyQuestStep: 0,
    skyEchoKilled: false,
    soulRestored: false,
    jarlQuestAccepted: false,
    jarlRewardClaimed: false,
    emperorQuestAccepted: false,
    emperorRewardClaimed: false,
    peaceStep: 0, // 0..5: Kingdom I <-> II Peace/War Diplomacy Arc
    shipStep: 0,  // 0..5: Kingdom III Pirate Askeladd & Scientist Arkhip Flying Ship Arc
    defeatedDragons: [], // 0..7 Ancient Dragons defeated -> required to craft & enchant Dragon Cap Armor!
    towerBestFloor: 0,
    fortressLevel: 0,
    ngPlusLevel: 0,
    secretBossDefeated: false,
    introSeen: false
  };
}

// Construct a new snapshot without touching the live world until storage succeeds.
export function nextCampaign(data,position) {
  const old=data.progress;
  const progress=freshProgress();
  progress.introSeen=true;
  progress.odinLeaf=!!old.odinLeaf;
  progress.ngPlusLevel=(old.ngPlusLevel || 0)+1;
  progress.towerBestFloor=old.towerBestFloor || 0;
  progress.fortressLevel=old.fortressLevel || 0;

  // Preserve page ownership separately from the reset quest and portal flags.
  progress.inheritedPages=[...new Set([
    ...(old.inheritedPages || []), ...old.clearedDungeons, ...old.dungeonMinibosses,
    ...(old.hermitPageClaimed ? ['hermit'] : []),
    ...(old.odinLeaf ? ['odin'] : []),
    ...(old.kingRewardClaimed ? ['king'] : [])
  ])];
  return {
    ...data, mana:100, barrierRemaining:0, v1Systems:null, infusedArm:false, infusedHeart:false, hasBibleCover:false, peaceArtifacts:false, progress, position, storyIndex:0, run:null, yaw:Math.PI, camera:0,
    worldHour:8, openedChests:[], moralPath:null, trialBuffs:{}, reputation:{},
    hp:data.hp, curse:0, cooldowns:data.cooldowns.map(()=>0), food:null,
    talentPoints:data.talentPoints+5, stats:{...data.stats,darkPowerUses:0}
  };
}
