import { resetArena } from './arena.js';

export function activateFire(g) {
  const ad = g.activeDungeon;
  const fires = ad ? ad.campfires : g.world.campfires;
  const i = fires.findIndex(f=>f.distanceTo(g.player.pos)<4);
  if (i<0) return;
  if (ad) {
    if (ad.checkpoint?.room>=ad.roomIndex || ad.roomIndex!==ad.rooms.findIndex(r=>r.type==='sanctuary')) return;
    ad.checkpoint = {room:ad.roomIndex, fire:i};
  } else {
    if (g.progress.fire===i) return;
    g.progress.fire=i;
  }
  g.showBanner('Костёр активирован · точка возрождения сохранена');
  g.saveGame();
}

export function markRoom(g) {
  const a=g.activeDungeon;
  const previous=a.rooms[a.roomIndex-1];
  if (previous?.type.startsWith('miniboss') || a.rooms[a.roomIndex].type==='boss') {
    a.checkpoint={room:a.roomIndex};
    g.showBanner('Контрольная точка · зал '+(a.roomIndex+1));
  }
}

function atBoss(a) {
  return a && !a.cleared && a.rooms[a.roomIndex].type==='boss';
}

export function showDeath(g,label,amount) {
  const a=g.activeDungeon;
  const cause=g.ui.deathModal.querySelector('.dialogue-text');
  cause.textContent='Причина гибели — '+label+' · '+amount+' урона. '+(a ?
    'Пройденные залы сохранены.' : '');
  document.getElementById('btn-respawn').textContent=atBoss(a) ? 'Повторить бой с боссом' :
    a && a.checkpoint?.fire==null ? 'Вернуться к контрольной точке' :
    !a && g.progress.fire==null ? 'Очнуться у избы' : 'Очнуться у костра';
}

export function revive(g) {
  const a=g.activeDungeon, p=g.player;
  g.spells.clear();
  g.clearTelegraphs();
  g.keys={};
  p.invulnTimer=3;
  p.velY=p.dashTimer=p.attackAnimTimer=0;
  p.skillCooldowns.fill(0);
  p.potionCooldown=p.dashCooldown=p.stoneCooldown=0;
  if (!a) {
    const fire=g.world.campfires[g.progress.fire];
    if (fire) p.pos.copy(fire);
    else p.pos.set(0,g.getGroundY(0,42),42);
    return;
  }
  if (atBoss(a)) {
    resetArena(g);
    const boss=g.enemies.find(e=>e.dungeonRole==='mainboss');
    Object.assign(boss,{hp:boss.maxHp,omenIn:null,omenStep:0,phase:1,stagger:0,staggerStunned:false,
      stunTimer:0,attackTimer:1,specialTimer:2,casting:null});
    p.pos.set(0,a.baseY,a.rooms.at(-1).z+16);
  } else {
    const cp=a.checkpoint;
    const fire=a.campfires[cp?.fire];
    if (fire) p.pos.copy(fire);
    else if (cp) p.pos.set(0,a.baseY,a.rooms[cp.room].z+10);
    else p.pos.copy(a.spawnPos);
  }
  for (const e of g.enemies) if (e.alive) {
    e.pos.copy(e.home);
    e.model.root.position.copy(e.home);
    e.attackTimer=1;
  }
}
