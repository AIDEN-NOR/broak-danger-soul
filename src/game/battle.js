import {knockback,react} from './reactions.js';
import {hitFlash} from './combatFx.js';
import {guildEvent} from './guilds.js';
import * as T from 'three';
import {BattleArt,hues} from './battleArt.js';
import {sound} from '../engine/audio.js';

const ranks=['D','C','B','A','S','SS','SSS'];
const affinities={fire:'Огонь',water:'Вода',air:'Ветер',lightning:'Молния',ice:'Лёд',blood:'Кровь',dark:'Тьма',light:'Свет'};
const scripts=[
  ['Стереть','Исчезает один обычный враг в радиусе 14 м'],
  ['Переписать время','Вернуть потерянное за последние 5 секунд здоровье'],
  ['Записать смерть','Повторить последний прямой удар'],
  ['Изменить стихию','Придать ударам выбранную стихию на 15 секунд'],
  ['Второй почерк','Копия повторяет 40% урона в течение 10 секунд'],
  ['Разорвать страницу','Ударить всех врагов в радиусе 10 м']
];
export function plated(e){return e.isElite&&!e.isBoss}
export class Battle{
  constructor(g){
    this.g=g;this.art=new BattleArt(g);
    this.soul=0;this.ink=0;this.style=0;this.history=[];this.kick=0;
    this.hud=document.createElement('div');this.hud.id='battle-script';
    this.hud.innerHTML='<button data-act="KeyZ"><i></i><span></span></button><button data-act="Digit9"><i></i><span></span></button><button data-act="KeyQ" hidden>Q　Добить</button>';
    g.ui.hud.append(this.hud);
    this.buttons=[...this.hud.children];
    for(const b of this.buttons)b.onclick=()=>{this.input(b.dataset.act);b.blur()};
    this.panel=document.createElement('dialog');this.panel.id='rewrite';
    document.body.append(this.panel);
    this.panel.onkeydown=e=>e.stopPropagation();
    this.panel.oncancel=e=>{e.preventDefault();this.close()};
    this.sigils=document.createElement('small');
    this.hud.append(this.sigils);
    this.plate=document.createElement('div');this.plate.id='battle-plate';
    this.plate.innerHTML='<i></i><b></b>';
    g.ui.targetFrame.append(this.plate);
    this.reset();
  }
  reset(){
    this.art.clear();this.history=[];this.style=0;this.last=null;this.lastHit=0;
    this.awake=this.copyUntil=this.attuned=this.critUntil=this.airEnd=this.cinema=this.trail=this.orbit=0;
    this.awardAt=this.pulse=this.nextHistory=this.crackAt=0;this.kick=0;
    this.g.focusUntil=0;this.juggle=null;
    this.g.strikeUntil=this.g.comboTimer=this.g.comboCount=0;
    this.hud.hidden=true;
    this.g.camera.fov=56;this.g.camera.updateProjectionMatrix();
  }
  get rank(){return ranks[Math.min(6,Math.floor(this.style/6))]}
  near(radius){
    const g=this.g;
    return g.enemies.filter(e=>e.alive&&!e.untouchable&&e.pos.distanceTo(g.player.pos)<=radius)
      .sort((a,b)=>a.pos.distanceToSquared(g.player.pos)-b.pos.distanceToSquared(g.player.pos));
  }
  finisher(){
    const g=this.g;
    const valid=e=>e?.alive&&!e.untouchable&&e.hp>0&&e.hp<=e.maxHp*.1&&e.pos.distanceTo(g.player.pos)<7;
    return valid(g.selectedTarget)?g.selectedTarget:g.enemies.find(valid);
  }
  input(code){
    const g=this.g,p=g.player;
    if(g.modalOpen||!g.started||p.dead||g.storyCutscenes?.active||g.shipCutscene?.active||g.airshipFlight||g.activeDungeon?.arena?.intro>0)return false;
    if(code==='Digit9'){this.menu();return true}
    if(g.wingFlightSys?.flying)return false;
    if(code==='KeyZ'&&this.soul>=100&&!this.awake){
      if(p.mounted)g.toggleMount(false);
      this.soul=0;this.awake=15;this.light=p.moralPath!=='dark';
      this.orbit=g.elapsed+1.1;this.pulse=0;
      g.hero.playAnim('Spellcast_Raise',.06,true);
      this.art.ascend(this.light);sound.playArchangelWing();
      this.art.eruption(p.pos,this.light?hues.light:hues.fire);
      this.updateHud();
      return true;
    }
    if(code!=='KeyQ')return false;
    const e=this.finisher();if(!e)return false;
    if(p.mounted)g.toggleMount(false);
    p.yaw=Math.atan2(e.pos.x-p.pos.x,e.pos.z-p.pos.z);
    const type=e.frost>0?'ice':e.burn?'fire':this.awake?(this.light?'light':'dark'):this.element('normal'),color=hues[type];
    this.cinema=g.elapsed+(e.isBoss?1.25:.72);this.subject=e.pos.clone();
    g.focusUntil=this.cinema;g.hero.playAnim('Staff5',.03,true);
    p.attackAnimTimer=.48;p.invulnTimer=Math.max(p.invulnTimer,.55);
    if(type==='lightning')g.spawnLightningBolt(e.pos.clone().add(new T.Vector3(0,14,0)),e.pos);
    else if(type==='ice'||type==='water')this.art.fragments(e.pos,hues.ice);
    else if(type==='dark'||type==='blood')g.spells.launch(e.model.root,{pos:p.pos,alive:true},'counter',color,()=>{});
    else if(type==='fire')g.spawnBurst(e.pos,color,48);
    else if(type==='air')this.art.reaction(e.pos,{id:'fire_tornado',color,aoeRadius:4});
    else this.art.lance(e);
    if(type==='ice'||type==='fire')this.art.finishBurst(e.pos,type==='ice');
    if(e.isBoss)this.art.pages(e.pos);
    this.art.eruption(e.pos,color);
    sound.playRiftBurst();
    g.damageEnemy(e,e.maxHp*2,true,'execute');
    return true;
  }
  close(){this.panel.close();this.g.modalOpen=false}
  menu(){
    const g=this.g,p=g.player,box=this.panel;
    g.modalOpen=true;g.keys={};box.replaceChildren();
    const add=(tag,text)=>{const a=document.createElement(tag);a.textContent=text;box.append(a);return a};
    add('button','× Закрыть').onclick=()=>this.close();
    add('h2','Переписать реальность');
    add('p','Чернила '+this.ink+' / 100 · за разные атаки шкала растёт быстрее. Цена одной записи — 100.');
    add('small','Стихия для записи «Изменить стихию»');
    const selector=add('select','');
    for(const [id,title] of Object.entries(affinities))selector.add(new Option(title,id));
    scripts.forEach(([title,desc],i)=>{
      const b=add('button',title+'  ·  '+desc);
      b.disabled=this.ink<100;
      b.onclick=()=>{
        if(this.ink<100||!box.open)return;
        const foes=this.near(14);
        const e=foes.includes(g.selectedTarget)?g.selectedTarget:foes[0];
        const rewind=this.history.find(v=>g.elapsed-v.t>=4.95);
        const normal=[e,...foes].find(v=>v&&!v.isBoss&&!v.isElite&&!v.isDragon&&!v.summon&&!v.warden&&!v.worldDragonId);
        if((i===0&&!normal)||(i===1&&(!rewind||rewind.hp<=p.hp))||(i===2&&(!this.lastHit||!e))||(i===5&&!this.near(10).length)){
          box.querySelector('p').textContent='Нет подходящей цели или потери здоровья. Чернила сохранены.';return;
        }
        this.close();this.ink=0;this.art.pages(p.pos);sound.playRiftBurst();
        if(i===0){this.art.pages(normal.pos);g.damageEnemy(normal,normal.maxHp*5,true,'execute')}
        if(i===1)p.hp=Math.min(p.maxHp,rewind.hp);
        if(i===2)g.damageEnemy(e,this.lastHit,false,'echo');
        if(i===3){this.affinity=selector.value;this.attuned=g.elapsed+15}
        if(i===4){this.copyUntil=g.elapsed+10;this.art.ghost(10,true)}
        if(i===5){
          this.art.eruption(p.pos,hues.dark,8);
          this.area(10,100+p.level*24+g.getHeroStats().magicPower*2);
        }
        g.saveGame();
      };
    });
    add('p','Реакции за 7 с · вода + молния, лёд + огонь, ветер + огонь, свет + тьма, лёд + молния, огонь + тьма, лёд + ветер, кровь + огонь. Третий удар посоха метит льдом, пятый — ветром.');
    box.showModal();
  }
  area(r,damage){
    for(const e of this.near(r)){
      if(this.g.modalOpen)break;
      this.g.damageEnemy(e,damage,false,'echo');
    }
  }
  element(style,skill){
    const g=this.g;
    if(this.attuned>g.elapsed)return this.affinity;
    if(this.awake&&skill?.strike)return this.light?'light':'dark';
    if(skill?.strike===3)return 'ice';
    if(skill?.strike===5)return 'air';
    if(skill?.type==='chain_stun')return 'lightning';
    if(skill?.type==='light'||skill?.type==='ultimate')return 'light';
    if(style==='fire')return 'fire';
    if(g.player.darkEntityTimer>0&&g.player.moralPath==='dark')return 'dark';
    if(g.player.specialization==='soul_eater'&&skill?.strike)return 'blood';
    return g.player.activeStone||'light';
  }
  perfect(source){
    const g=this.g,p=g.player;
    this.critUntil=g.elapsed+3;g.focusUntil=g.elapsed+1.5;
    p.mana=Math.min(p.maxMana,p.mana+20);
    if(g.activeDungeon)g.activeDungeon.feats.guard++;
    if(p.equipped.helm==='guild_order')p.hp=Math.min(p.maxHp,p.hp+Math.ceil(p.maxHp*.04));
    guildEvent(g,'order');
    if(g.progress.letters?.[1]===0)p.mana=Math.min(p.maxMana,p.mana+12);
    if(g.progress.letters?.[1]===1)this.ink=Math.min(100,this.ink+8);
    const gift=g.progress.odinGift;
    if(gift){
      if(gift==='huginn')this.ink=Math.min(100,this.ink+15);
      if(gift==='muninn')p.hp=Math.min(p.maxHp,p.hp+Math.ceil(p.maxHp*.05));
      g.spawnFloatingText(p.pos.clone().add(new T.Vector3(0,3,0)),gift==='huginn'?'Хугин · +15 чернил':'Мунин · +5% HP','heal');
      g.pantheon.flyRaven();
    }
    if(source){
      this.art.impact(source.pos,hues.light,true);
      source.shieldDown=g.elapsed+2;source.attackTimer=1.6;
      this.push(source,1.3);
    }else{this.trail=g.elapsed+.3;this.nextGhost=0}
  }
  push(e,d){knockback(this.g,e,d)}
  hit(e,dmg,critical,style,skill){
    const g=this.g,t=g.elapsed;
    if(!dmg)return;
    const element=this.element(style,skill),color=hues[element]||hues.light;
    const strong=critical||skill?.strike>=4||style==='execute';
    this.art.impact(e.pos,color,strong);
    hitFlash(this.art,e,element,critical);
    if(style==='echo'||style==='companion'||style==='reaction')return;
    if(style!=='execute'){
      this.lastHit=dmg;
      react(g,e,element,dmg,strong);
      if(e.hp>0 && (e.frost>0&&element==='ice'||e.burn&&element==='fire'))
        this.art.mantle(e,element==='ice');
    }
    if(t>=this.awardAt&&style!=='execute'){
      const id=skill?.strike||skill?.id||style;
      const bonus=this.last!==id?3:1;
      this.last=id;this.awardAt=t+.09;
      this.style=Math.min(40,this.style+bonus);
      if(!this.awake)this.soul=Math.min(100,this.soul+4+bonus*2);
      this.ink=Math.min(100,this.ink+2+bonus*2);
      this.kick=strong?1:.32;
      if(strong&&g.lootJuiceSys)g.lootJuiceSys.hitstopTimer=.065;
    }
    if(strong&&t>=this.crackAt){
      this.crackAt=t+.37;
      this.art.eruption(e.pos,color,skill?.strike===5?5:3);
    }
    if(!e.hp)return;
    if(skill?.strike===3&&!e.isBoss&&!e.isDragon){
      e.lift=t+.85;e.stunTimer=Math.max(e.stunTimer||0,.86);
      this.airEnd=e.lift;
      if(!this.juggle||g.selectedTarget===e)this.juggle={e,hit:t+.17,left:2,damage:dmg*.18};
    }
    if(skill?.strike===4&&e.lift>t){
      e.lift=this.airEnd=0;this.juggle=null;g.spawnShockwave(e.pos,5,color);
    }
    if(skill?.strike===5||critical&&!skill?.strike)this.push(e,skill?.strike===5?3:1);
    if(this.awake&&!this.light)g.player.hp=Math.min(g.player.maxHp,g.player.hp+Math.ceil(dmg*.12));
  }
  breakPlate(e){
    e.broken=true;e.shieldDown=Infinity;
    e.speed*=1.22;e.attackCooldown*=.78;
    const shield=e.model.root.getObjectByName('TownShield');
    if(shield)shield.visible=false;
  }
  armor(e,amount,skill){
    if(!plated(e))return amount;
    if(e.broken)return amount*1.22;
    e.armor??=100;
    e.armor=Math.max(0,e.armor-(skill?.strike===4?65:15));
    if(e.armor)return amount*.82;
    this.breakPlate(e);e.stunTimer=1.2;
    this.art.fragments(e.pos,0x90b4d7);
    this.g.spawnFloatingText(e.pos,'БРОНЯ РАЗБИТА · +22%','crit');
    return amount;
  }
  tick(dt){
    const g=this.g,p=g.player,t=g.elapsed;
    if(g.activeDungeon?.arena?.intro>0)return;
    if(p.dead){if(!this.dead)this.reset();this.dead=true;this.hud.hidden=true;return}
    this.dead=false;
    if(!g.comboTimer)this.style=0;
    if(t>=this.nextHistory){
      this.nextHistory=t+.1;this.history.push({t,hp:p.hp});
      while(this.history.length&&t-this.history[0].t>5.15)this.history.shift();
    }
    if(this.trail>t&&this.nextGhost<t){this.art.ghost();this.nextGhost=t+.08}
    if(this.airEnd>t&&!g.wingFlightSys?.flying){
      g.hero.root.position.y=p.pos.y+1.35*Math.sin((this.airEnd-t)/.85*Math.PI);
      const j=this.juggle;
      if(j&&j.e.alive&&j.hit<=t&&j.left&&j.e.pos.distanceTo(p.pos)<7){
        j.hit=t+.2;j.left--;
        g.hero.playAnim(j.left?'Staff2':'Staff3',.04,true);
        p.attackAnimTimer=.22;
        g.epicVfxSys?.spawnSlashArc(g.hero.root.position,p.yaw,hues.ice,j.left?2:3);
        g.damageEnemy(j.e,j.damage,false,'echo');
        if(g.modalOpen)return;
      }
    }else this.juggle=null;
    for(const e of g.enemies){
      if(!e.alive)continue;
      if(e.lift){
        e.model.root.position.y=e.pos.y+2.6*Math.sin(Math.max(0,e.lift-t)/.85*Math.PI);
        if(t>=e.lift)e.lift=0;
      }
      if(e.flinch){
        const f=e.flinch,k=f.strength*Math.sin(Math.PI*Math.max(0,e.hitFlash)/.18);
        e.model.root.rotation.x=k*f.pitch;
        e.model.root.rotation.z=k*f.roll;
        if(e.hitFlash<=0)e.flinch=null;
      }
    }
    if(this.awake){
      this.awake=Math.max(0,this.awake-dt);
      if(this.light&&!g.wingFlightSys?.flying)g.hero.root.position.y+=.36+.12*Math.sin(t*5);
      if(t>=this.pulse){
        this.pulse=t+1.4;
        if(this.light){
          p.hp=Math.min(p.maxHp,p.hp+Math.ceil(p.maxHp*.025));
          for(const e of this.near(14).slice(0,3)){
            if(g.modalOpen)break;
            this.art.lance(e);
            g.damageEnemy(e,30+p.level*5,false,'echo');
          }
        }else this.art.eruption(p.pos,hues.fire,2.4);
      }
      if(!this.awake&&!this.light&&!g.modalOpen){
        g.spawnShockwave(p.pos,10,hues.fire);this.area(10,150+p.level*20);
      }
    }
    this.art.tick(dt);
    this.updateHud();
  }
  updateHud(){
    const g=this.g,e=g.selectedTarget;
    this.hud.hidden=!(g.comboTimer>0||e?.alive||this.awake||this.ink>=100||this.soul>=100||this.attuned>g.elapsed||this.copyUntil>g.elapsed);
    const [z,nine,q]=this.buttons;
    const victim=this.finisher();
    q.hidden=!victim;
    if(victim){
      const label=victim.frost>0?'Q　Расколоть':victim.burn?'Q　Испепелить':'Q　Добить';
      if(q.textContent!==label)q.textContent=label;
    }
    if(this.hud.hidden)return;
    z.lastChild.textContent=this.awake?(this.light?'Свет ':'Пепел ')+Math.ceil(this.awake)+' с':'Z　Душа '+this.soul;
    nine.lastChild.textContent=this.attuned>g.elapsed?affinities[this.affinity]+' '+Math.ceil(this.attuned-g.elapsed)+' с':'9　Чернила '+this.ink;
    z.firstChild.style.width=(this.awake?this.awake/15*100:this.soul)+'%';
    nine.firstChild.style.width=this.ink+'%';
    const remaining=e?.lastElement?7-g.elapsed+e.lastElementTime:0;
    this.sigils.textContent=[
      remaining>0?affinities[e.lastElement]+' · '+Math.ceil(remaining)+' с':'',
      this.critUntil>g.elapsed?'Следующий удар — крит':'',
      this.copyUntil>g.elapsed?'Копия · '+Math.ceil(this.copyUntil-g.elapsed)+' с':''
    ].filter(Boolean).join('  /  ');
    this.plate.hidden=!e?.alive||!plated(e);
    if(!this.plate.hidden){
      this.plate.firstChild.style.width=(e.armor??100)+'%';
      this.plate.lastChild.textContent=e.broken?'Уязвимость +22%':'Броня '+(e.armor??100);
    }
  }
  camera(desired,target,dt){
    const g=this.g,t=g.elapsed;
    const k=g.cameraShake&&g.settingsSys.settings.cameraShake?this.art.intensity:0;
    const forward=target.clone().sub(desired).normalize();
    desired.addScaledVector(forward,k*this.kick*.72);
    if(this.cinema>t&&k){
      desired.lerp(this.subject.clone().add(new T.Vector3(5,2.6,3)),.78*k);
      target.lerp(this.subject.clone().add(new T.Vector3(0,1.5,0)),.72*k);
    }else if(this.orbit>t&&k){
      desired.sub(target).applyAxisAngle(new T.Vector3(0,1,0),Math.sin((this.orbit-t)/1.1*Math.PI)*k).add(target);
    }
    const fov=56+k*((g.player.dashTimer>0?9:0)-this.kick*6);
    g.camera.fov+=(fov-g.camera.fov)*Math.min(1,dt*13);g.camera.updateProjectionMatrix();
    this.kick*=Math.exp(-dt*9);
    return k;
  }
}
