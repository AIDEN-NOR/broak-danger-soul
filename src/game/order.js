import {forge,stylesPanel} from './chronicle.js';
import * as T from 'three';
import {createEnemyModel} from '../entities/models.js';
import {getTerrainHeight as height} from '../world/worldBuilder.js';
import {drop,sets} from './legacy.js';

const targets=[null,{x:700,z:51,label:'Аэтергард · круг судеб'},{x:34,z:64,label:'Орден Переписчиков'}];
const nodes=['Искра · +6 урона','Прицел · +4% крита','Гром · +12% против боссов','Кора · +40 HP','Щит · +3% защиты','Корни · +3,5% вампиризма'];
const houses=['Скрипторий','Рудник','Дозорная башня'];
const story=[
  'Эйдран велел стереть имя Эйры. На полях проступил другой почерк. Твой. Кайр улыбается. «Скажи ему, кто первым написал слово Раскол».',
  'Маска Кайр раскололась. Под ней — твоя подпись. Нэя держит список тех, кого ты вычеркнул в обмен на лишний год для Аэтергарда. Разбей печать холода.',
  'Нэя раскрывает книгу. «Мёртвые требуют права на собственную историю. Кому доверишь последнее слово?»',
  'Эйра читает вслух имена погибших. На ступенях трона Эйдран впервые склоняет голову. Память Эйры даёт +60 HP.',
  'Эйдран отдаёт ворона и сжигает пророчество. Теперь никто не знает дня Раскола. Свободное перо даёт +12 урона.'
];
function shape(root,geo,color,x,y,z,glow=false){
  const mesh=new T.Mesh(geo,glow?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.48,metalness:.28}));
  mesh.position.set(x,y,z);root.add(mesh);return mesh;
}
function build(g){
  const [,north,home]=targets;
  const hall=new T.Group();g.scene.add(hall);
  hall.position.set(north.x,height(north.x,north.z),north.z);
  for(const r of [12,12.5,15]){
    shape(hall,new T.RingGeometry(r,r+.13,96),r===15?0x66ffef:0xffce70,0,.09,0,true).rotation.x=-Math.PI/2;
  }
  for(let i=0;i<16;i++){
    if(i===0)continue;
    const a=i*Math.PI/8,x=16*Math.sin(a),z=16*Math.cos(a),h=7-3*Math.cos(a);
    shape(hall,new T.CylinderGeometry(.55,.95,h,8),0x293853,x,h/2,z);
    for(const y of [.5,h-1,h])shape(hall,new T.CylinderGeometry(1,1,.28,8),0xbd8542,x,y,z);
    shape(hall,new T.OctahedronGeometry(.8),0x72ffef,x,h+1.4,z,true).scale.y=1.6;
  }
  const town=new T.Group();town.position.set(home.x,height(home.x,home.z),home.z);g.scene.add(town);
  shape(town,new T.CylinderGeometry(1.4,1.8,1,8),0x524466,0,.45,0);
  shape(town,new T.OctahedronGeometry(.7),0xffcf68,0,2,0,true);
  const buildings=houses.map((_,i)=>{
    const b=new T.Group();town.add(b);
    const x=[0,-10,10][i],z=i?0:-11;
    b.position.set(x,height(home.x+x,home.z+z)-town.position.y,z);
    b.rotation.y=[0,Math.PI/2,-Math.PI/2][i];
    const h=[5,4,9][i];
    shape(b,new T.BoxGeometry(6,h+1,6),0x765040,0,h/2-.5,0);
    for(const side of [-1,1]){
      shape(b,new T.BoxGeometry(.55,h+1,.55),0x34293a,side*2.85,h/2,3);
      shape(b,new T.BoxGeometry(.85,1.4,.15),0xffb345,side*1.95,h-1.6,3,true);
    }
    shape(b,new T.BoxGeometry(1.9,3,.2),0x241d31,0,1.5,3);
    shape(b,new T.ConeGeometry(5.8,4,4),[0x207080,0x964036,0x3a4379][i],0,h+2,0).rotation.y=Math.PI/4;
    shape(b,new T.SphereGeometry(.38),0xffcb61,0,h+4,0,true);
    return b;
  });
  const pet=new T.Group();g.scene.add(pet);
  const core=shape(pet,new T.OctahedronGeometry(.31),0xffa146,0,0,0,true);
  const wings=[-1,1].map(s=>shape(pet,new T.ConeGeometry(.18,.65,4),0xffecba,s*.39,.06,0,true));
  return {hall,town,buildings,pet,core,wings};
}
export class Order{
  constructor(g){
    this.g=g;Object.assign(this,build(g));this.sync();
    this.panel=document.createElement('dialog');this.panel.id='order-book';
    document.body.append(this.panel);
    this.panel.onkeydown=e=>{e.stopPropagation();if(e.code==='Semicolon')this.panel.close()};
    this.panel.onclose=()=>{if(!this.panel.open&&!g.player.dead)g.modalOpen=false};
    const b=document.createElement('button');b.className='fantasy-btn small-btn';b.textContent='Орден [Ж]';
    document.querySelector('.gear-heading').append(b);
    b.onclick=()=>{g.toggleInventory();this.open()};
  }
  sync(){
    this.buildings.forEach((b,i)=>{
      b.visible=this.g.legacy.town.includes(i);
      if(b.visible&&!b.userData.solid){
        const {x,z}=b.getWorldPosition(new T.Vector3());
        this.g.world.colliders.push({x,z,r:3.3});
        b.userData.solid=true;
      }
    });
    this.hall.visible=!!this.g.progress.odinGift;
  }
  site(){
    if(this.fight)return 0;
    if(this.g.progress.odinGift&&this.near(1))return 1;
    return this.near(2)?2:0;
  }
  near(tab){
    const g=this.g,t=targets[tab];
    return !g.activeDungeon&&!g.airshipFlight&&!g.wingFlightSys?.flying&&Math.hypot(g.player.pos.x-t.x,g.player.pos.z-t.z)<17;
  }
  open(tab=0){
    const g=this.g,p=g.player,a=g.legacy,q=g.progress,d=this.panel;
    if(p.dead||this.fight)return;
    if(!d.open){g.modalOpen=true;g.keys={};g.autoRun=false;d.showModal()}
    d.replaceChildren();
    function line(tag,txt){
      const el=document.createElement(tag);el.textContent=txt;d.append(el);return el;
    }
    const button=(txt,fn,disabled=false,commit=true)=>{
      const b=line('button',txt);b.disabled=disabled;
      b.onclick=()=>{
        if(!b.isConnected||b.disabled)return;
        fn();
        if(commit){this.sync();g.getHeroStats();g.saveGame();this.open(tab)}
      };
      return b;
    };
    button('× Закрыть',()=>d.close(),false,false).style.float='right';
    line('small','ЛЕТОПИСЬ   /   '+p.gold+' золота   ·   '+p.resources.iron_ore+' руды');
    ['Путь мастера','Раскол','Орден','Приёмы','Перековка'].forEach((name,i)=>button(name,()=>this.open(i),false,false).ariaPressed=String(i===tab));
    if(tab===3)return stylesPanel(g,button,line);
    if(tab===4)return forge(g,button,line);
    if(!tab){
      const points=Math.min(6,1+Math.floor(p.level/5))-a.path.length;
      line('h2','Школы пера · '+points+' очк.');
      line('p','Новое очко каждые 5 уровней. Изучи предыдущий узел ветви, чтобы открыть следующий.');
      nodes.forEach((name,i)=>{
        if(i%3===0)line('small',i?'II    ХРАНИТЕЛЬ':'I    ОХОТНИК');
        const got=a.path.includes(i);
        button((got?'✓ ':'')+name,()=>a.path.push(i),got||points<=0||!!(i%3&&!a.path.includes(i-1)));
      });
      line('h2','Спутники');
      ['Отпустить','Жар-птица · +4 урона','Ледяной дух · +30 HP'].forEach((n,i)=>button(n,()=>a.pet=i,i===a.pet));
      const rank=Math.min(5,Math.floor(a.bond/12));
      line('p','Дух Света · ранг '+(rank+1)+' / 6 · '+a.bond+' совместных побед. За ранг +6 урона и +4 лечения. Появляется к уровню 2. Управление кнопкой «Спутник».');
      line('small','КОМПЛЕКТЫ   /   БОНУСЫ ЗА 3 И 6 ВЕЩЕЙ');
      sets.forEach((name,i)=>line('p',name+' · '+Object.values(p.equipped).filter(id=>id.startsWith('rune_'+i+'_')).length+'/9   '+(i?'+60 HP  /  +5% защиты':'+10 урона  /  +6% крита')));
      return;
    }
    const here=this.near(tab);
    line('h2',targets[tab].label);
    if(tab===1&&!q.odinGift){line('p','Получи дар Эйдрана в зале совета у бухты Аскелада.');return}
    if(!here)button('Проложить путь · на месте нажми Ж',()=>{g.sagaSys.setGuideTarget({...targets[tab]});d.close()},!!g.activeDungeon,false);
    if(tab===1){
      const stage=q.ragnarok||0;
      line('p',story[stage]);
      if(stage<2)button(stage?'Нэя · покинь ледяной круг':'Кайр · следи за спиной',()=>{d.close();this.start(tab)},!here,false);
      if(stage===2)for(const i of [3,4])button(i===3?'Отдать книгу Эйре · +60 HP':'Довериться Эйдрану · +12 урона',()=>q.ragnarok=i,!here);
      return;
    }
    line('p','Каждую минуту игры скрипторий печатает свиток стоимостью 25 золотых. Рудник добавляет 2 руды. Склад вмещает 8 партий.');
    houses.forEach((name,i)=>{
      const cost=[80,160,240][i],ore=[2,3,6][i],built=a.town.includes(i);
      button(name+(built?' ✓':' · '+cost+' зол. + '+ore+' руды'),()=>{
        p.gold-=cost;p.resources.iron_ore-=ore;a.town.push(i);
        if(i===1)a.mineStart=a.stock;
      },built||!here||p.gold<cost||p.resources.iron_ore<ore||i>a.town.length);
    });
    button('Продать свитки и собрать руду · '+a.stock+'/8',()=>{
      p.gold+=25*a.stock;if(a.town.includes(1))p.resources.iron_ore+=2*(a.stock-(a.mineStart||0));
      a.stock=a.mineStart=0;
    },!here||!a.stock);
    line('h2','Осады · '+a.wins+' отражено');
    line('p','Выдержи две волны за 90 с. Башня бьёт врагов каждые 3 с. Победа приносит мешочек камней. Отступление или поражение прерывает бой.');
    button('Поднять тревогу',()=>{d.close();this.start(tab)},!here||!a.town.length,false);
  }
  start(tab){
    if(this.fight||!this.near(tab))return;
    this.fight={tab,wave:1,left:90,tower:3};
    this.wave();
  }
  wave(){
    const g=this.g,{tab,wave}=this.fight,boss=tab===1,hel=!!g.progress.ragnarok;
    const t=targets[tab],level=boss?22:Math.min(35,g.player.level+g.legacy.wins);
    for(let i=0;i<(boss?1:wave+2);i++){
      const type=boss&&hel?'devil_boss':'elite_knight',model=createEnemyModel(type,g.models,type);
      const x=t.x+(boss?0:(i-1.5)*3),z=t.z+(boss?-7:10),pos=new T.Vector3(x,height(x,z),z);
      model.root.position.copy(pos);g.scene.add(model.root);
      const hp=boss?(hel?6200:4600):55+level*14;
      g.registerEnemy({id:boss?(hel?'hel':'loki'):'siege_'+wave+'_'+i,order:true,
        name:boss?(hel?'Нэя · Госпожа мёртвых':'Кайр · Ложное перо'):'Похититель свитков',level,
        maxHp:hp,hp,damage:boss?(hel?85:66):8+level*2,speed:boss?5:3.6,aggroRange:55,attackRange:3,
        attackCooldown:1.9,xp:0,goldMin:0,goldMax:0,isBoss:boss,model,pos,home:pos.clone(),alive:true,
        stunTimer:0,attackTimer:1,specialTimer:2,casting:null,phase:1,hitFlash:0,respawnTimer:9999});
    }
    g.showBanner(boss?(hel?'Нэя · беги из кольца холода!':'Кайр · не поворачивайся спиной!'):'Осада · волна '+wave+' / 2');
  }
  cast(e){
    const g=this.g,p=g.player.pos;
    if(e.id==='loki'){
      const x=p.x-4*Math.sin(g.player.yaw),z=p.z-4*Math.cos(g.player.yaw);
      g.spawnBurst(e.pos,0x71ffbf,20);e.pos.set(x,height(x,z),z);e.model.root.position.copy(e.pos);
      g.spawnTelegraph(x,z,5,1.25,e.damage,'Удар Кайр',e);
    }else{
      g.spawnTelegraph(p.x,p.z,6,2,e.damage,'Могильный лёд',e);
      for(let i=0;i<6;i++)g.spawnTelegraph(p.x+8*Math.sin(i*Math.PI/3),p.z+8*Math.cos(i*Math.PI/3),2.6,1.5,e.damage,'Оковы Нэя',e);
    }
    e.specialTimer=e.phase===2?3:5;
  }
  stop(){
    if(!this.fight)return;
    const g=this.g;
    for(const e of g.enemies)if(e.order){
      e.alive=false;g.scene.remove(e.model.root);
      if(g.selectedTarget===e)g.selectedTarget=null;
    }
    g.enemies=g.enemies.filter(e=>!e.order);
    this.fight=null;
  }
  victory(e){
    const g=this.g,f=this.fight;
    if(!f||g.enemies.some(m=>m.order&&m.alive))return;
    if(f.tab===2&&f.wave===1){f.wave++;this.wave();return}
    this.stop();
    if(f.tab===1){
      g.progress.ragnarok=(g.progress.ragnarok||0)+1;
      drop(g,e);g.gainXp(800);g.showBanner('Печать снята · открой Раскол [Ж]');
    }else{
      g.legacy.wins++;g.gems.bags++;g.showBanner('Орден выстоял · +1 мешочек камней');
    }
    g.saveGame();
  }
  update(dt){
    const g=this.g,p=g.player,a=g.legacy,f=this.fight;
    this.hall.visible=!!g.progress.odinGift&&!g.activeDungeon;
    this.town.visible=!g.activeDungeon;
    this.pet.visible=!!a.pet;
    if(a.pet){
      this.core.material.color.setHex(a.pet===1?0xff821d:0x65eaff);
      this.pet.position.copy(p.pos);this.pet.position.x+=1.2;this.pet.position.y+=1.8+.24*Math.sin(g.elapsed*3);
      this.wings.forEach((w,i)=>w.rotation.z=(i?1:-1)*(.9+.6*Math.sin(g.elapsed*9)));
    }
    if(a.town.length&&a.stock<8&&(a.time+=dt)>=60){a.time-=60;a.stock=Math.min(8,a.stock+(g.progress.letters?.[2]===0?2:1))}
    if(!f)return;
    if(!this.near(f.tab)||(f.tab===2&&(f.left-=dt)<=0)){
      this.stop();g.showBanner('Бой прерван · повтори через Ж');return;
    }
    if(f.tab===2&&a.town.includes(2)&&(f.tower-=dt)<=0){
      f.tower=3;
      const e=g.enemies.find(m=>m.order&&m.alive);
      if(e){g.spawnLightningBolt(this.buildings[2].getWorldPosition(new T.Vector3()).add(new T.Vector3(0,13,0)),e.pos);g.damageEnemy(e,40+p.level*5,false,'companion')}
    }
  }
}
