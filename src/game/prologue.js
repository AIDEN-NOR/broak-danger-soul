import {SKILLS,skillMana,skillReach,shotMana} from '../data/gameData.js';
import {createEnemyModel} from '../entities/models.js';
import {sound} from '../engine/audio.js';

export function beginTrial(g){
  if(g.progress.opening!=='hunt' || g.enemies.some(e=>e.warden))return;
  const model=createEnemyModel('elite_knight',g.models);
  const pos=g.player.pos.clone().set(23,g.getGroundY(23,28),28);
  model.root.position.copy(pos);
  g.scene.add(model.root);
  g.registerEnemy({id:'cinder_warden',name:'Смотритель Пепла',warden:true,
    hp:310,maxHp:310,level:2,xp:120,damage:14,goldMin:25,goldMax:35,
    attackTimer:1.6,attackCooldown:2.6,attackRange:3.7,aggroRange:13,speed:2.7,
    alive:true,isBoss:true,isElite:true,phase:1,hitFlash:0,stunTimer:0,specialTimer:6,
    model,pos,home:pos.clone()});
}

export function rescue(g){
  if(g.progress.opening!=='rescue'||g.activeDungeon||g.player.dead)return;
  g.life.localVillage();
  g.modalOpen=true;
  const u=g.ui;
  u.dialogueModal.classList.remove('hidden');
  u.dialogueAvatar.textContent='✧';
  u.dialogueSpeaker.textContent='Ученик Фома';
  u.dialogueRole.textContent='Редкая награда · Печать уцелевшего архива (+24 HP, +4 урона)';
  u.dialogueText.textContent='«В мешке стража последнее лекарство. Моя сестра обожглась, когда мы бежали из архива. Отдашь его мне?»';
  u.dialogueChoices.replaceChildren();
  for(const [id,title] of [['mercy','Отдать лекарство · +20 к репутации Руси'],['profit','Продать лекарство · +65 золота, −10 к репутации']]){
    const b=document.createElement('button');
    b.className='fantasy-btn';b.textContent=title;
    b.onclick=()=>{
      if(g.progress.opening!=='rescue')return;
      g.progress.opening=id;
      const city=g.life.data.cities.village;
      city.rep=Math.max(-100,Math.min(100,city.rep+(id==='mercy'?20:-10)));
      if(id==='mercy')g.awardReputation('rus',20);
      else {g.player.gold+=65;g.player.reputation.rus=Math.max(0,g.player.reputation.rus-10);}
      u.dialogueModal.classList.add('hidden');
      g.modalOpen=false;
      g.player.invulnTimer=3;
      g.saveGame();
      g.showBanner(id==='mercy'?'Фома запомнит твою помощь. Путь к мастерской открыт.':'Фома уходит без лекарства. Леван ждёт у мастерской.');
    };
    u.dialogueChoices.append(b);
  }
}
export function defeatWarden(g){
  g.progress.opening='rescue';
  g.gainXp(120);
  if(!g.player.inventory.includes('temple_sigil'))g.player.inventory.push('temple_sigil');
  g.equipItem('temple_sigil');
  g.clearTelegraphs();
  g.spells.clear();
  g.player.hp=g.player.maxHp;
  sound.playQuestComplete();
  g.saveGame();
  rescue(g);
}
export function openingTarget(g){
  if(g.activeDungeon||g.progress.opening!=='hunt')return;
  const e=g.enemies.find(v=>v.warden&&v.alive);
  if(!e)return;
  const d=e.pos.distanceTo(g.player.pos);
  g.ui.storyStepTitle.textContent='Пролог · Смотритель Пепла';
  g.ui.storyStepObj.textContent=wardenHint(g,e,d);
  return e.pos;
}

export function wardenHint(g,e,d){
  const p=g.player;
  const ready=i=>p.level>=SKILLS[i].unlockLevel && p.skillCooldowns[i]<=0 &&
    p.mana>=skillMana(i) && (!SKILLS[i].range || d<=skillReach(SKILLS[i],e));
  if(e.casting || g.telegraphs.some(t=>t.owner===e||t.label===e.name))
    return p.dashCooldown>0?'Выйди из красного круга. Рывок восстанавливается.':'Уходи из красного круга рывком [Shift].';
  if(p.hp<p.maxHp*.5){
    if(ready(5))return 'Восстанови здоровье печатью Света [6].';
    if(p.potions>0 && p.potionCooldown<=0)return 'Выпей зелье здоровья [F].';
  }
  if(p.fireChainTimer>0 && ready(2))return 'Коготь открыл цепочку! Нажми [3] для Разлома.';
  if(ready(1))return 'Удерживай [2] и отпусти, чтобы усилить Коготь.';
  if(d<=skillReach(SKILLS[0],e))return 'Удерживай [1] для серии ударов и восстановления маны.';
  if(d<=g.shotRange(e) && p.mana>=shotMana(p) && p.rangedCooldown<=0){
    const key=(g.settingsSys?.settings.keybinds?.ranged||'KeyX').replace(/^Key/,'');
    return 'Выбери Смотрителя [Tab] и стреляй ['+key+'].';
  }
  return 'Иди к мастерской по следу. Сократи расстояние до Смотрителя.';
}
