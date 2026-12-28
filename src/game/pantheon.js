import * as T from 'three';
import {sound} from '../engine/audio.js';
import {cloneModelScene} from '../engine/assetLoader.js';

const sites={
  odin:[700,87,'Эйдран · трон под Древом Памяти'],
  freya:[690,98,'Лира · западная галерея'],
  bell:[646,124,'Затонувший колокол · южнее бухты'],
  thor:[710,98,'Бран · восточная галерея'],
  sea:[724,106,'Волна'],oak:[732,96,'Дуб'],star:[724,86,'Звезда']
};
const order=['sea','star','oak'];
const steps=['odin','freya','bell','freya','thor',...order,'odin'];
const objectives=[
  'Узнай, почему вороны унесли лист с корабля Аскелада.',
  'Спроси Лиру, кто пропал из судового списка.',
  'Найди судовой колокол на берегу у бухты Аскелада.',
  'Прочитай Лире имя, найденное на колоколе.',
  'Попроси Брана вернуть колоколу голос.',
  'Разбуди три камня грома к востоку от зала. Вспомни слова Брана.',
  'Волна прозвучала. Куда теперь смотрит кормчий?',
  'Звезда ответила. Из чего корабел вытесал киль?',
  'Вернись к Эйдрану и реши судьбу памяти экипажа.'
];
const gifts={
  huginn:'Хугин · точная защита даёт 15 чернил',
  muninn:'Мунин · точная защита исцеляет на 5% здоровья'
};
export function norseTarget(p){
  if(p.odinGift||!(p.shipStep>=4))return null;
  const step=p.odinStep||0;
  if(step>=5&&step<=7)return {x:727,z:96,label:'Камни грома · '+(step-5)+'/3',chapter:'odin'};
  const [x,z,label]=sites[steps[step]||'odin'];
  return {x,z,label,chapter:'odin'};
}
export function norseChapter(p){
  const step=p.odinStep||0;
  return {id:'odin',title:'Сага пиратов · Имя, которое смыло море',done:!!p.odinGift,
    desc:gifts[p.odinGift]||(!(p.shipStep>=4)?'Заключи договор с Аскеладом.':objectives[step]),
    progressText:p.odinGift?'Дар Главы Совета получен':(p.odinLeaf?'Лист в Книге':'Лист у Эйдрана')+' · '+Math.min(8,step)+'/8',
    target:norseTarget(p)};
}

export class Pantheon {
  constructor(g){
    this.g=g;
    this.base=g.getGroundY(700,94);
    this.group=new T.Group();g.scene.add(this.group);
    const kit=g.models.pantheon?.scene;
    const add=(name,x,z,y=0)=>{
      const obj=kit?.getObjectByName('Saga'+name)?.clone()||new T.Group();
      obj.position.set(x,g.getGroundY(x,z)+y,z);
      this.group.add(obj);
      return obj;
    };
    kit?.traverse(m=>{
      if(!m.isMesh)return;
      if(['Rune','Edge'].includes(m.material.name)){
        m.material.emissive.copy(m.material.color);
        m.material.emissiveIntensity=m.material.name==='Rune'?1.8:.36;
      }
    });
    this.hall=add('Hall',700,94);
    this.roof=add('Roof',700,94);
    add('Tree',700,69);
    add('Throne',700,82);
    this.mixers=[];
    const addLivingGod=(modelKey,fallbackName,x,z,y=0,scale=1.32,lightHex=0xffe484)=>{
      const gltf=g.models[modelKey];
      if(gltf?.scene){
        const root=cloneModelScene(gltf,true);
        root.scale.setScalar(scale);
        root.position.set(x,g.getGroundY(x,z)+y,z);
        if(gltf.animations?.length){
          const mx=new T.AnimationMixer(root);
          const clip=gltf.animations.find(a=>a.name==='Idle')||gltf.animations[0];
          mx.clipAction(clip).play();
          this.mixers.push(mx);
        }
        const aura=new T.PointLight(lightHex,4.2,14);
        aura.position.set(0,2.8,0.8);
        root.add(aura);
        this.group.add(root);
        return root;
      }
      return add(fallbackName,x,z,y);
    };
    this.odin=addLivingGod('odin_god','Odin',700,82,0.35,1.42,0x7dd3fc);
    const inscription=document.createElement('canvas');
    inscription.width=384;inscription.height=64;
    const pen=inscription.getContext('2d');
    pen.fillStyle='#182a36';pen.fillRect(0,0,384,64);
    pen.strokeStyle='#ffcf73';pen.lineWidth=4;pen.strokeRect(2,2,380,60);
    pen.font='bold 40px Georgia';pen.textAlign='center';pen.fillStyle='#ffe9ad';
    pen.fillText('✦  Э Й Р А  ✦',192,46);
    this.plaque=new T.Mesh(new T.PlaneGeometry(5.2,.88),new T.MeshBasicMaterial({map:new T.CanvasTexture(inscription)}));
    this.plaque.position.set(700,this.base+10,112.62);
    this.group.add(this.plaque);
    this.plaque.visible=g.progress.odinGift==='huginn';
    this.thor=addLivingGod('thor_god','Thor',710,96,0.14,1.34,0x38bdf8);
    this.freya=addLivingGod('freya_god','Freya',690,96,0.14,1.28,0xfbbf24);
    this.thor.rotation.y=-.63;this.freya.rotation.y=.63;
    this.bell=add('Bell',646,124);
    this.bell.rotation.z=.23;
    this.birds=[add('Raven',697.25,81,8.68),add('Raven',702.75,81,8.68)];
    this.birds.forEach((v,i)=>{v.scale.setScalar(1.48);v.rotation.y=i?-.78:.78});
    const block=(x,z,r)=>g.world.colliders.push({x,z,r});
    for(const k of [-1,1]){
      for(let z=76;z<=112;z+=2)block(700+15*k,z,1);
      for(const z of [76,112])block(700+k*6.8,z,.8);
      block(700+k*10,96,1);
    }
    block(700,82,3.8);block(700,69,4.4);
    this.marks={};
    const ring=new T.TorusGeometry(.61,.046,6,40);
    for(const [key,[x,z]] of Object.entries(sites)){
      const stone=order.includes(key),y=g.getGroundY(x,z);
      if(stone){
        const plinth=new T.Mesh(new T.CylinderGeometry(.63,1.08,2,6),new T.MeshStandardMaterial({color:0x263344}));
        plinth.position.set(x,y+1,z);this.group.add(plinth);
        const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
        const c=canvas.getContext('2d');c.font='88px serif';c.textAlign='center';c.fillStyle='#ffdc87';
        c.fillText({sea:'≋',oak:'ᛉ',star:'✦'}[key],64,92);
        const sprite=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(canvas),depthWrite:false}));
        sprite.position.set(x,y+2.94,z);sprite.scale.setScalar(1.7);this.group.add(sprite);
        block(x,z,.8);
      }
      const m=new T.Mesh(ring,new T.MeshBasicMaterial({color:0xffde78,transparent:true,opacity:.9}));
      m.position.set(x,y+(stone?3:2.8),z);this.group.add(m);
      this.marks[key]=m;
    }
    this.light=new T.PointLight(0xffc972,90,18);
    this.light.position.set(703,this.base+7,88);this.group.add(this.light);
    const seeds=new Float32Array(540);
    for(let i=0;i<seeds.length;i+=3)seeds.set([(Math.random()-.5)*32,Math.random()*18,(Math.random()-.5)*32],i);
    const dust=new T.BufferGeometry();dust.setAttribute('position',new T.BufferAttribute(seeds,3));
    this.dust=new T.Points(dust,new T.PointsMaterial({color:0xffed9b,size:.103,transparent:true,opacity:.76,depthWrite:false}));
    this.group.add(this.dust);
    this.panel=document.createElement('dialog');this.panel.id='norse';
    this.panel.oncancel=e=>{e.preventDefault();this.close()};
    this.panel.onkeydown=e=>e.stopPropagation();
    document.body.append(this.panel);
    this.update();
  }
  get step(){return this.g.progress.odinStep||0}
  update(){
    const g=this.g,p=g.player.pos,t=g.elapsed||0;
    this.group.visible=!g.activeDungeon&&Math.hypot(p.x-700,p.z-94)<210;
    if(!this.group.visible)return;
    const inside=Math.abs(p.x-700)<17&&Math.abs(p.z-94)<20;
    this.roof.visible=!inside||g.camera.position.y<this.base+9;
    this.dust.position.set(700,this.base+Math.sin(t*.6),81);this.dust.rotation.y=t*.043;
    this.light.intensity=85+8*Math.sin(t*2.7);
    this.birds.forEach((m,i)=>m.rotation.y=(i?-.75:.75)+Math.sin(t*1.6+i)*.32);
    this.bell.visible=this.step<=2;
    this.plaque.visible=g.progress.odinGift==='huginn';
    const target=norseTarget(g.progress);
    for(const [key,m] of Object.entries(this.marks)){
      const stone=order.includes(key);
      m.visible=stone||!!target&&key===steps[this.step];
      m.quaternion.copy(g.camera.quaternion);
      if(stone)m.material.color.setHex(this.step>5+order.indexOf(key)?0x6affea:0xa99e7e);
      else m.scale.setScalar(.68+.09*Math.sin(t*3));
    }
  }
  flyRaven(){
    const g=this.g;
    if(!g.battle.art.intensity)return;
    const raven=this.birds[0].clone();
    raven.traverse(o=>{if(o.isMesh)o.material=o.material.clone()});
    const group=g.battle.art.effect(1,(t,node)=>{
      const a=t*Math.PI*2;
      node.position.copy(g.player.pos);
      raven.position.set(1.7*Math.sin(a),1.6+t*2.7,1.7*Math.cos(a));
      raven.rotation.y=a+Math.PI/2;
      raven.scale.setScalar(Math.sin(Math.PI*t)*1.48);
    });
    raven.position.set(0,0,0);group.position.copy(g.player.pos);
    group.add(raven);
  }
  nearby(){
    const g=this.g,p=g.player.pos;
    if(g.activeDungeon||g.wingFlightSys?.flying||Math.abs(p.y-this.base)>9)return;
    return Object.keys(sites).find(id=>{
      const [x,z]=sites[id];
      return (id!=='bell'||this.step<=2)&&Math.hypot(p.x-x,p.z-z)<(id==='odin'?6:4.7);
    });
  }
  prompt(){
    const id=this.nearby();
    if(!id)return '';
    return order.includes(id)?'Камень грома · '+sites[id][2]:sites[id][2];
  }
  invitation(duel){
    const g=this.g;
    this.guide();g.saveGame();
    const words=duel?'Бьёрн признал тебя. Бери паруса и мой дар двойного залпа.':'Сделка есть сделка. Чертежи парусов твои.';
    this.speak('vista','Аскелад · Клятва у корней',words+' А теперь посмотри на восток. Там, под Древом Памяти, мы даём первую клятву. В день шторма я нарушил свою. Эйдран хранит твой лист и мою тайну.',[
      ['Найти Эйдрана',()=>{this.close();this.guide();g.saveGame()}],
      ['Сначала отнести чертежи Архипу',()=>{
        this.close();
        const {x,z}=g.scientist.root.position;
        g.sagaSys.setGuideTarget({chapter:'ch3',label:'Архип · Фрегат Небес',x,z});g.saveGame();
      }]
    ]);
  }
  frame(dt){
    if(this.mixers&&dt>0)this.mixers.forEach(m=>m.update(dt));
    if(!this.panel.open||this.vista==null||this.vista>5)return;
    const g=this.g;
    this.vista+=dt;
    const f=Math.sin(Math.min(1,this.vista/5)*Math.PI*.5);
    g.camera.position.set(752-36*f,24-10*f,144+4*f);
    g.camera.lookAt(700,8-4*f,91);
    this.dust.rotation.y+=dt*.15;
    g.renderFrame();
  }
  guide(){
    const g=this.g,target=norseTarget(g.progress);
    if(target){g.destination=null;g.sagaSys.setGuideTarget(target)}
    else if(g.sagaSys.guideTarget?.chapter==='odin')g.sagaSys.setGuideTarget(null);
  }
  close(){
    const g=this.g;
    this.vista=null;this.panel.close();g.modalOpen=false;
    document.body.classList.remove('in-pantheon');
    if(this.camera){
      g.camera.position.copy(this.camera.position);g.camera.quaternion.copy(this.camera.quaternion);
      g.hero.root.visible=this.camera.hero;
      this.camera=null;
    }
    this.update();
  }
  speak(id,title,story,answers){
    const g=this.g,box=this.panel;
    if(!box.open){
      g.modalOpen=true;g.keys={};g.autoRun=false;
      document.body.classList.add('in-pantheon');
      box.showModal();
      const model=id==='vista'?this.hall:this[id];
      if(model?.position){
        this.camera={position:g.camera.position.clone(),quaternion:g.camera.quaternion.clone(),hero:g.hero.root.visible};
        g.hero.root.visible=false;
        if(id==='vista'){
          this.group.visible=true;this.roof.visible=true;this.vista=0;this.frame(0);
        }else{
        const focus=model.position.clone(),wide=id==='odin';
        const dir=new T.Vector3(0,0,1).applyQuaternion(model.quaternion);
        focus.y+=wide?5.7:id==='bell' ? .8 : 3.1;
        g.camera.position.copy(focus).addScaledVector(dir,wide?12.5:6.5);
        g.camera.position.y-=wide?1.6:.6;
        g.camera.lookAt(focus.x,focus.y-(wide?1.35:1),focus.z);
        g.renderFrame();
        }
      }
    }
    box.replaceChildren();
    function line(tag,txt){const el=document.createElement(tag);el.textContent=txt;box.append(el);return el}
    line('small','САГА ПИРАТОВ   /   ИМЯ, КОТОРОЕ СМЫЛО МОРЕ');
    line('h2',title);line('p',story);
    for(const [label,action] of answers){
      line('button',label).onclick=ev=>{
        if(!box.open||!ev.currentTarget.isConnected)return;
        if(typeof action==='function')return action();
        this.close();
        if(action===this.step+1)this.advance(action);
      };
    }
  }
  advance(step){
    const g=this.g;
    g.progress.odinStep=step;
    this.guide();this.update();g.saveGame();
    sound.playQuestComplete();
  }
  gift(choice){
    const g=this.g,p=g.progress;
    if(p.odinGift||this.step!==8)return;
    const owned=p.odinLeaf||p.inheritedPages?.includes('odin')||g.player.pagesCount>=50;
    p.odinGift=choice;p.odinLeaf=true;p.odinStep=9;
    this.guide();
    if(!owned)g.awardBiblePages(1,'Клятва Эйдрана');
    g.awardReputation('pirates',choice==='muninn'?30:15);
    g.gainXp(950);g.saveGame();
    this.close();sound.playQuestComplete();
    g.battle.art.pages(g.player.pos);
    g.showBanner((owned?'Лист уже в Книге':'Лист Эйдрана · +1')+'  ✦  '+gifts[choice]);
  }
  interact(){
    const g=this.g,p=g.progress,id=this.nearby(),step=this.step;
    if(!id)return false;
    const say=(title,body,answers)=>this.speak(id,title,body,answers);
    const back=[['Вернуться в зал']];
    if(!(p.shipStep>=4)||p.peaceStep<5){
      g.showBanner('В этот зал входят по слову Аскелада. Получи у него чертежи парусов.');
    }else if(p.odinGift){
      say(sites[id][2],p.odinGift==='huginn'?'На балке над троном вырезано имя Эйры. Теперь каждый капитан читает его перед выходом в море.':'В бухте больше не бьют в колокол на рассвете. В этот час Эйра идёт домой.',[[gifts[p.odinGift]]]);
    }else if(id!==steps[step]&&!(order.includes(id)&&step>=5&&step<=7)){
      this.guide();g.showBanner(objectives[step]);
    }else if(step===0){
      say('Эйдран · Глава Совета','Я узнал твою руку, Переписчик. На этом листе ты однажды оставил пустую строку. Видишь, как сквозь неё проступает соль? Один из моих воронов принёс его с корабля Аскелада. Верни имя, которое капитан выскоблил из списка команды. Тогда я верну тебе часть души.',[['Кто помнит погибших? Найду Лиру.',1],['Мне нужно время']]);
    }else if(step===1){
      say('Лира · Хранительница павших','В шторм один человек остался у колокола. Пока он звонил, лодки шли на звук. Все выжили, кроме звонаря. Капитан велел записать его беглецом. Найди колокол на берегу к югу от бухты. Прочти насечку изнутри.',[['Спущусь к воде',2]]);
    }else if(step===2){
      say('Колокол «Серой чайки»','Под слоем соли видны две надписи. На ободе — «Торвальд, литейщик». Внутри, там, где язычок выбил в бронзе борозду, — «Эйра. Если потеряешь берег, иди на мой голос».',[['Снять оттиск и отнести колокол Лире',3]]);
    }else if(step===3){
      const retry=()=>say('Лира','Ты прочёл не ту строку. На ободе имя мастера. Изнутри вырезано «Эйра. Если потеряешь берег, иди на мой голос».',back);
      say('Лира','Кого я должна встретить у моста? Назови имя того, кто не покинул корабль.',[['Торвальд',retry],['Эйра',4],['Аскелад',retry]]);
    }else if(step===4){
      say('Бран · Владыка грома','Аскелад забрал последнюю лодку. Он слышал, как Эйра звонила за кормой, и всё же перерезал канат. Я могу вернуть бронзе голос. Но ритм задашь ты. Сначала волна поднимает ладью. Потом звезда показывает путь. И лишь тогда дубовый киль касается земли. Коснись трёх камней к востоку от зала в этом порядке.',[['Волна, звезда, дуб. Я запомнил.',5]]);
    }else if(step<8){
      if(id!==order[step-5]){
        p.odinStep=5;this.guide();g.saveGame();this.update();
        g.showBanner('Гром умолк. Повтори с начала · Волна → Звезда → Дуб');
      }else{
        const m=this.marks[id];
        g.spawnLightningBolt(m.position.clone().add(new T.Vector3(0,15,0)),m.position);
        g.spawnShockwave(g.player.pos,4,0x55ffe0);
        this.advance(step+1);
        g.showBanner(step===7?'Колокол отозвался. Эйдран ждёт у корней Древа Памяти.':objectives[step+1]);
      }
    }else{
      const leaf=p.odinLeaf?'Твой лист уже в Книге. Осталось выбрать дар.':'Лист твой в любом случае.';
      say('Эйдран · Цена памяти','Сорок зим я веду журнал пропавших кораблей. Но даже я не знаю, чего хотела Эйра. Если впишешь её имя в Книгу, мир узнает о трусости капитана. Если отдашь имя морю, она уйдёт с миром, а судить Аскелада придётся его людям. '+leaf,[
        ['Вписать имя · '+gifts.huginn,()=>this.gift('huginn')],
        ['Отдать имя морю · '+gifts.muninn,()=>this.gift('muninn')]
      ]);
    }
    return true;
  }
}
