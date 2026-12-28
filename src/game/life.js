import * as T from 'three';
import {createVillagerModel} from '../entities/models.js';
import {RESOURCES} from '../data/crafting.js';

const towns=[
  ['village','Слобода',0,36],['fort','Княжий форт',0,245],
  ['north','Североград',-720,-40],['sun','Солнцеград',720,-40]
].map(([id,name,x,z])=>({id,name,x,z}));
const sites=[
  ['fish','Рыбалка у моста',-19,55],['wood','Рубка леса',-7,30],['iron_ore','Добыча руды',-29,48]
];
const distance=(p,x,z)=>Math.hypot(p.x-x,p.z-z);
const labels=['Площадь','Промыслы','Мастерская','Дом','Таверна','Лавка','Закон','Архив'];
const clamp=n=>Math.max(-100,Math.min(100,n));
const fresh=()=>({cities:{},skills:{},crew:[],scrolls:0,temple:0,day:1});
const citizen=()=>({rep:0,fine:0,stash:{},goods:0});

export class Life{
  constructor(g){
    this.g=g;
    this.button=document.querySelector('#town-open');
    this.button.onclick=()=>this.show();
    this.panel=document.createElement('dialog');
    this.panel.id='town';
    this.panel.oncancel=e=>{e.preventDefault();this.close()};
    document.body.append(this.panel);
    this.guards=towns.map(t=>{
      const guard=this.knight();
      guard.root.position.set(t.x+5,g.getGroundY(t.x+5,t.z),t.z);
      return guard;
    });
    this.followers=[];
    this.ruin=new T.Group();
    this.ruin.position.set(-19,g.getGroundY(-19,67),67);
    g.scene.add(this.ruin);
    this.restore();
  }
  get data(){return this.g.progress.life??=fresh()}
  get fast(){return this.data.horse||this.data.rental}
  get bonus(){return (this.data.ring?6:0)+this.data.temple*2}
  state(t){return this.data.cities[t.id]??=citizen()}
  localVillage(){return this.state(towns[0])}
  local(){
    const p=this.g.player.pos;
    return towns.find(t=>distance(p,t.x,t.z)<(t.id==='village'?44:49));
  }
  knight(){
    const m=createVillagerModel(this.g.models,'guard');
    m.root.scale.setScalar(1.13);
    this.g.scene.add(m.root);
    m.playAnim('Idle');
    return m;
  }
  dawn(){this.data.day++;this.data.rental=false}
  sleep(){
    this.g.world.weather.hour=7;
    this.g.progress.purchases={};
    this.dawn();
    const p=this.g.player;
    p.hp=p.maxHp;p.mana=p.maxMana;
  }
  unsafe(){
    const g=this.g;
    return !g.started||g.player.dead||g.activeDungeon||g.airshipFlight||g.storyCutscenes?.active||
      g.shipCutscene?.active||g.wingFlightSys?.flying||g.enemies.some(e=>e.alive&&e.pos.distanceTo(g.player.pos)<10);
  }
  show(tab=0,arrest=false){
    if(this.g.modalOpen)return;
    if(this.unsafe())return this.g.showBanner('Поселения доступны на земле вне боя и подземелий');
    this.g.modalOpen=this.open=true;
    this.tab=tab;this.arrest=arrest;
    this.button.blur();
    document.body.classList.add('quiet-screen');
    this.panel.showModal();
    this.draw();
  }
  close(){
    if(this.arrest)return;
    this.cast=null;
    this.panel.close();
    this.open=this.g.modalOpen=false;
    this.room=null;
    this.g.saveGame();
  }
  scroll(){
    const g=this.g;
    if(!this.data.scrolls)return g.showBanner('Свиток оберега можно изготовить в мастерской');
    if(g.player.invulnTimer>0)return;
    this.data.scrolls--;
    g.player.invulnTimer=5;
    g.spawnBurst(g.player.pos,0x83eeff,32);
    g.showBanner('Оберег · 5 секунд неуязвимости');
    g.saveGame();
  }
  credit(enemy){
    const job=this.data.job;
    if(job&&job.count<3&&['imp','wolf','elite_knight'].includes(enemy.id)){
      job.count++;
      this.g.showBanner('Гильдия охотников · '+job.count+'/3 · '+job.name);
    }
  }
  update(dt){
    const g=this.g,p=g.player,d=this.data;
    const here=!g.activeDungeon&&this.local();
    const label=here?here.name+(this.state(here).fine?' · Розыск':''):'Промыслы';
    if(this.button.textContent!=='⌂ '+label)this.button.textContent='⌂ '+label;
    for(const [i,t] of towns.entries()){
      const m=this.guards[i],v=m.root.position;
      m.root.visible=!g.activeDungeon&&distance(p.pos,t.x,t.z)<100;
      if(!m.root.visible)continue;
      const chase=here===t&&this.state(t).fine;
      const x=chase?p.pos.x:t.x+5,z=chase?p.pos.z:t.z+Math.sin(g.elapsed*.35)*9;
      const r=distance(v,x,z);
      if(r>.1){
        const k=Math.min(1,dt*(chase?7:4)/r);
        m.root.rotation.y=Math.atan2(x-v.x,z-v.z);
        v.x+=(x-v.x)*k;v.z+=(z-v.z)*k;v.y=g.getGroundY(v.x,v.z);
      }
      m.mixer?.update(dt);
      m.playAnim(r>.12?'Running_A':'Idle');
      if(chase&&r<2.8&&!this.unsafe()){this.show(6,true);return}
    }
    while(this.followers.length<d.crew.length)this.followers.push(this.knight());
    for(const [i,m] of this.followers.entries()){
      m.root.visible=!g.activeDungeon&&!!d.crew[i];
      if(!m.root.visible)continue;
      const v=m.root.position;
      const enemy=g.enemies.find(e=>e.alive&&!e.untouchable&&e.pos.distanceTo(p.pos)<7);
      const target=enemy?.pos||p.pos;
      const next=target.clone();next.x+=i?1.6:-1.6;next.z+=1;
      v.lerp(next,v.distanceTo(next)>18?1:Math.min(1,dt*5));
      v.y=g.getGroundY(v.x,v.z);
      m.root.rotation.y=Math.atan2(target.x-v.x,target.z-v.z);
      m.mixer?.update(dt);
      m.playAnim(v.distanceTo(next)>.55?'Running_A':'Idle');
      const shield=m.root.getObjectByName('TownShield');
      if(shield)shield.rotation.x=Math.max(0,((m.next||0)-g.elapsed-2.25)*2);
      if(enemy&&v.distanceTo(target)<3&&g.elapsed>(m.next||0)){
        m.next=g.elapsed+2.6;
        g.spawnBurst(enemy.pos,0xffd68c,5);
        g.damageEnemy(enemy,8+p.level,false,'companion');
        if(g.modalOpen)return;
      }
    }
  }
  part(parent,name,x=0,z=0,y=0){
    const model=this.g.models.towns?.scene.getObjectByName('Town'+name)?.clone();
    if(model){model.position.set(x,y,z);parent.add(model)}
    return model;
  }
  restore(){
    const r=this.ruin;
    r.clear();
    for(let i=0;i<4;i++){
      const col=this.g.models.shrine_pillar?.scene.clone();
      if(!col)continue;
      col.position.set(i%2?4:-4,0,i<2?-3:3);
      if(!this.data.temple)col.rotation.z=(i%2?1:-1)*1.25;
      col.scale.setScalar(1.7);r.add(col);
    }
    if(this.data.temple>=2)this.part(r,'House');
    if(this.data.temple>=3)this.part(r,'Sun');
  }
  interior(){
    this.room=null;
    if(![3,4,5].includes(this.tab)||!this.local()||!this.g.models.towns)return;
    const s=this.room=new T.Scene();
    s.background=new T.Color(0x17121c);
    const c=this.camera=new T.PerspectiveCamera(42,innerWidth/innerHeight,.1,80);
    c.position.set(6,7,12);c.lookAt(innerWidth>850?-3:0,1,0);
    s.add(new T.HemisphereLight(0xffe8cb,0xac7081,2.1));
    const light=new T.PointLight(0xff8833,34,11);
    light.position.set(0,2,-1.7);s.add(light);
    this.part(s,'Room');
    const a=this.state(this.local());
    if(this.tab===3){
      if(a.house)this.part(s,'Chest',3,-2);
      if(a.bed)this.part(s,'Bed',-3,-1);
      if(a.table)this.part(s,'Table',1,1);
    }else{
      this.part(s,'Table',2,1);
      this.part(s,this.tab===5?'Shelf':'Table',-2.8,-1);
      this.part(s,'Shelf',3,-3);
    }
  }
  renderRoom(){
    if(!this.open)return;
    if(this.cast){
      const offset=performance.now()-this.cast.time;
      this.cast.display.value=offset<0?0:Math.min(100,offset/14);
      this.cast.button.textContent=offset<0?'Жди поклёвки…':offset<1400?'Подсечь!':'Попробовать ещё раз';
    }
    if(this.room)this.g.renderer.render(this.room,this.camera);
  }
  draw(note=''){
    const g=this.g,p=g.player,d=this.data,t=this.local(),a=t&&this.state(t);
    const panel=this.panel;
    this.cast=null;
    const wasInside=this.room;
    this.interior();
    if(wasInside&&!this.room)g.renderFrame();
    panel.replaceChildren();
    const el=(tag,text,parent=panel)=>{
      const node=document.createElement(tag);node.textContent=text;parent.append(node);return node;
    };
    el('small','ДЕНЬ '+d.day+'   /   '+String(Math.floor(g.world.weather.hour)).padStart(2,'0')+':'+String(Math.floor(g.world.weather.hour*60)%60).padStart(2,'0')+'   ·   '+p.gold+' зол.');
    el('h2',t?t.name:'Земли Переписчика');
    if(a)el('p','Репутация '+a.rep+'   ·   '+(a.fine?'Розыск · '+a.fine+' зол.':'Стража спокойна'));
    if(!this.arrest){
      const nav=el('nav','');
      labels.forEach((name,i)=>{
        if(!t&&i!==1)return;
        const b=el('button',name,nav);b.ariaPressed=String(i===this.tab);
        b.onclick=()=>{this.tab=i;this.draw()};
      });
      el('button','×  Выйти',nav).onclick=()=>this.close();
    }
    if(note)el('strong',note);
    const line=text=>el('p',text);
    const act=(title,fn,price=0,cost={},blocked=false)=>{
      const req=Object.entries(cost).map(([id,n])=>RESOURCES[id].icon+' '+(p.resources?.[id]||0)+'/'+n);
      if(price)req.push(price+' зол.');
      const b=el('button',[title,...req].join('  ·  '));
      b.disabled=blocked||p.gold<price||!g.hasResources(cost);
      b.onclick=()=>{
        if(!b.isConnected||b.disabled)return;
        p.gold-=price;g.spendResources(cost);
        const msg=fn();
        if(!this.open)return;
        g.saveGame();this.draw(msg||'Готово');
      };
    };
    const guide=(label,x,z)=>act('На компас · '+label,()=>{
      g.destination=null;
      g.sagaSys.setGuideTarget({chapter:'town',label,x,z});this.close();
    });
    const practice=id=>{
      d.skills[id]=(d.skills[id]||0)+1;
      g.gainCraftingXp(12);
    };
    const recipe=(skill,title,cost,fn,disabled=false)=>act(skill+' '+(d.skills[skill]||0)+' · '+title,()=>{
      practice(skill);fn();return title;
    },0,cost,disabled);
    if(!t||this.tab===1){
      line('Подойди к месту и открой «Промыслы». Каждый участок доступен раз в день.');
      for(const [id,name,x,z] of sites){
        if(distance(p.pos,x,z)>6){guide(name,x,z);continue}
        const qty=2+Math.min(3,Math.floor((d.skills[id]||0)/3));
        if(id==='fish'&&d[id]!==d.day){
          const button=el('button','Закинуть удочку · форель ×'+qty);
          const display=el('progress','');display.max=100;display.value=0;
          line('Подсекай, когда поплавок дрогнет и шкала начнёт расти.');
          button.onclick=()=>{
            const now=performance.now();
            if(!this.cast||now-this.cast.time>=1400){
              this.cast={display,button,time:now+900+Math.random()*2000};return;
            }
            if(now<this.cast.time)return this.draw('Слишком рано. Попробуй снова.');
            d[id]=d.day;practice(id);g.addResource(id,qty);g.saveGame();this.draw('Форель +'+qty);
          };
          continue;
        }
        act(name+' · '+RESOURCES[id].icon+' ×'+qty,()=>{
          d[id]=d.day;practice(id);g.addResource(id,qty);
          return RESOURCES[id].name+' +'+qty;
        },0,{},d[id]===d.day);
      }
      if(!t)guide('Слобода',0,36);
      return;
    }
    const price=n=>Math.ceil(n*(1-a.rep/500));
    if(this.tab===0){
      line('Местные цены · '+(100-a.rep/5).toFixed(1)+'% от обычных. Ночью в лавке работает скупщик.');
      line('Скакун ускоряет езду [G]. Аренда действует до рассвета.');
      if(!d.horse){
        if(!d.rental)act('Арендовать скакуна',()=>{d.rental=true},price(24));
        act('Купить скакуна',()=>{d.horse=true},price(290));
      }else line('Скакун куплен');
      line('Отряд · '+(d.crew.join(', ')||'нет наёмников')+'. Бьются рядом с тобой в открытом мире.');
      if(d.crew.length<2)act('Нанять · '+['Мирон','Рада'][d.crew.length],()=>{d.crew.push(d.crew.length?'Рада':'Мирон')},price(160+120*d.crew.length));
    }
    if(this.tab===2){
      line('Ремесло и число работ · в рецептах показаны запас и расход');
      recipe('Алхимия','Лечебное зелье',{herbs:2},()=>p.potions++);
      recipe('Кулинария','Уха · +80 здоровья',{fish:1,herbs:1},()=>{p.hp=Math.min(p.maxHp,p.hp+80)},p.hp>=p.maxHp);
      recipe('Кулинария','Форель в меду · полное восстановление',{fish:1,honey:1},()=>{p.hp=p.maxHp;p.mana=p.maxMana},p.hp>=p.maxHp&&p.mana>=p.maxMana);
      recipe('Кузнечное дело','Выковать оправу',{iron_ore:2,wood:1},()=>{d.frame=true},d.frame||d.ring);
      if(!d.ring)recipe('Ювелирное дело','Кольцо зари · нужна оправа · +6 урона',{gold_ingot:1},()=>{d.ring=true;d.frame=false},!d.frame);
      else line('Надето кольцо зари · +6 урона');
      recipe('Письмо','Свиток оберега [−] · 5 сек. защиты · в сумке '+d.scrolls,{wood:1,herbs:2},()=>d.scrolls++);
    }
    if(this.tab===3){
      if(!a.house){act('Купить дом с сундуком',()=>{a.house=true},price(190));return}
      if(!a.bed)act('Поставить кровать',()=>{a.bed=true},0,{wood:2});
      else act('Отдохнуть до утра',()=>this.sleep());
      if(!a.table)act('Сделать стол',()=>{a.table=true},0,{wood:2,iron_ore:1});
      else act('Сварить два зелья за столом',()=>{p.potions+=2;practice('Алхимия')},0,{herbs:3});
      line('Личный сундук · запасы остаются в этом городе');
      for(const id of Object.keys(RESOURCES)){
        if(id.startsWith('dragon'))continue;
        const count=a.stash[id]||0,name=RESOURCES[id].name;
        if(p.resources?.[id])act('Положить · '+name,()=>{a.stash[id]=count+1},0,{[id]:1});
        if(count)act('Взять · '+name+' ×'+count,()=>{a.stash[id]--;g.addResource(id)});
      }
    }
    if(this.tab===4){
      line('Ночлег восстанавливает здоровье и ману. На рассвете обновляются товары и заканчивается аренда.');
      act('Ночевать до 07:00',()=>this.sleep(),price(14));
      act('Сытный обед · +50 здоровья',()=>{p.hp=Math.min(p.maxHp,p.hp+50)},price(6),{},p.hp>=p.maxHp);
    }
    if(this.tab===5){
      for(const [id,n] of Object.entries({herbs:8,wood:11,iron_ore:15,honey:15,gold_ingot:110}))
        act('Купить · '+RESOURCES[id].name,()=>g.addResource(id),price(n));
      for(const id of ['fish','wood','iron_ore'])act('Продать · +7 зол.',()=>{p.gold+=7},0,{[id]:1});
      if(g.world.weather.isNight){
        line('Чёрный рынок · скупщик принимает краденое');
        act('Сбыть серебро · +35 зол.',()=>{a.goods--;p.gold+=35},0,{},!a.goods);
        act('Купить свиток оберега',()=>{d.scrolls++},42);
      }
    }
    if(this.tab===6){
      const seen=this.guards[towns.indexOf(t)].root.position.distanceTo(p.pos)<11||
        g.villagers.some(v=>!v.nightRest&&v.pos.distanceTo(p.pos)<10);
      if(a.fine){
        line('Стража требует ответа за кражу. Заключение займёт ночь, краденое конфискуют.');
        const free=()=>{a.fine=0;this.arrest=false};
        act('Выплатить штраф',()=>{free();a.rep=clamp(a.rep+4)},a.fine);
        act('Дать взятку · −8 репутации',()=>{free();a.rep=clamp(a.rep-8)},Math.ceil(a.fine*.6));
        act('Отбыть срок до утра',()=>{free();a.goods=0;this.sleep();return 'Утро. Стражник открыл дверь темницы.'});
        if(this.arrest)return;
      }else{
        line(seen?'Тебя видят. За кражу объявят розыск.':'Никто не смотрит.');
        act('Украсть серебро · −4 репутации',()=>{
          a.theft=d.day;a.goods++;a.rep=clamp(a.rep-4);
          if(seen){
            a.fine=60;a.rep=clamp(a.rep-12);
            g.spawnFloatingText(p.pos.clone().add(new T.Vector3(0,3,0)),'Вор! Стража!','crit');
            return 'Свидетель поднял тревогу. Стража идёт за тобой.';
          }
          return 'Серебро спрятано в сумке.';
        },0,{},a.theft===d.day);
      }
      line('Краденое серебро · '+a.goods+'   /   Гильдия охотников');
      if(!d.job)act('Взять заказ · 3 шипуна, волка или рыцаря',()=>{d.job={id:t.id,name:t.name,count:0}},0,{},!!a.fine);
      else act('Сдать заказ · '+d.job.name+' · '+d.job.count+'/3 · +85 зол. и +12 реп.',()=>{
        delete d.job;p.gold+=85;a.rep=clamp(a.rep+12);
      },0,{},d.job.id!==t.id||d.job.count<3||!!a.fine);
    }
    if(this.tab===7){
      line('За мостом в Слободе · '+d.temple+'/3 · каждый этап даёт +2 урона');
      if(distance(p.pos,-19,67)>9)guide('Развалины архива',-19,67);
      else if(d.temple<3)act(['Поднять колонны','Возвести стены','Позолотить купол'][d.temple],()=>{
        d.temple++;this.restore();
      },0,[{wood:2,iron_ore:2},{wood:5,iron_ore:3},{gold_ingot:2,wood:3}][d.temple]);
      else line('Архив восстановлен');
    }
  }
}
