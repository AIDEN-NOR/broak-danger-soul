import * as T from 'three';
import {DUNGEONS} from '../data/dungeons.js';
import {restriction} from './journey.js';
import {restore} from './legacy.js';
import {ITEMS} from '../data/gameData.js';

const tales=[
  {place:'Почтовый костёр',x:52,z:32,region:'rus',dungeon:2,
   text:'Угли ещё тёплые. На мешке с письмами твоя печать. «Брат, если меня забудут, отнеси маме хотя бы мой голос». Воск хранит три звука.',
   clue:'Сперва лошадь тронулась с места. У переправы ударили в колокол. К вечеру занялась крыша.',
   signs:['Пламя','Копыто','Колокол'],code:[1,2,0],
   choice:['Вернуть письма семьям · +30 HP','Сохранить печать для погони · +5 урона']},
  {place:'Северная переправа',x:-633,z:30,region:'ice',dungeon:5,
   text:'Паромщик узнал твою печать. «Я возил этих ребят через пролив. За каждого мне платили дважды. Один раз за переправу, второй за молчание».',
   clue:'Последним пришёл лёд. Перед ним дважды кричала птица. А начиналось всё с первого взмаха весла.',
   signs:['Ворон','Лёд','Весло'],code:[2,0,0,1],
   choice:['Спрятать паромщика · точная защита возвращает ещё 12 MP','Забрать его список · точная защита даёт 8 чернил']},
  {place:'Склад безымянных',x:783,z:46,region:'gold',dungeon:8,
   text:'Внутри стоят пустые доспехи. За воротом каждого спрятано письмо. Ты вычеркнул людей из книги, чтобы война их не нашла. Но вместе с войной их забыли дома.',
   clue:'Дважды ударь в щит. Затем повтори звон монеты, шелест пера и снова звон монеты.',
   signs:['Монета','Перо','Щит'],code:[2,2,0,1,0],
   choice:['Вписать имена в летопись · +1 партия за минуту в Ордене','Дать им новые имена · +8% урона по боссам']}
];
const memories=[
 ['Семьи зажгли в окнах свечи.','Печать на мешке совпала с клеймом контрабандистов.'],
 ['Паромщик привёл пропавших к берегу.','В списке ты нашёл имена всех пассажиров.'],
 ['У ворот Ордена открыли дом для вернувшихся.','Бывшие солдаты стали твоими разведчиками.']
];
export function tale(g){
  const answers=g.progress.letters||[],i=answers.length,t=tales[i];
  const past=answers.map((a,j)=>memories[j][a]).join(' ');
  if(!t)return {id:'letters',title:'Письма забытых',desc:past,done:true,progressText:'Три судьбы восстановлены'};
  const lock=restriction(t.region,g.progress);
  const dungeon=DUNGEONS[t.dungeon];
  const need=g.progress.letterRead&&!g.progress.clearedDungeons.includes(dungeon.id);
  const target=need?{...dungeon.portal,label:dungeon.shortName}:{x:t.x,z:t.z,label:t.place};
  return {id:'letters',title:'Письма забытых · '+t.place,done:false,
    desc:[past,lock||(need?'Верни утраченное имя из подземелья. Затем вернись к письму.':'Найди золотое перо и прочти письмо [E].')].join(' '),
    progressText:(i+1)+'/3 · '+target.label,target:lock?null:{...target,chapter:'letters'}};
}
export function mastery(ad){
  const m=ad.feats,i=ad.def.index;
  const n=1+Math.floor((i-1)/4);
  switch(i%4){
    case 1:return ['Серия ударов',m.chain,4+n*2];
    case 2:return ['Точная защита',m.guard,n];
    case 3:return ['Разные приёмы',m.moves.length,n+1];
    default:return ['Зал без зелья здоровья',m.clean,n];
  }
}
export function awardMastery(g,ad){
  const [,score,goal]=mastery(ad);
  const won=g.progress.mastered??=[];
  if(score<goal||won.includes(ad.def.id))return;
  won.push(ad.def.id);
  g.progress.inks=(g.progress.inks||0)+1;
  g.spawnFloatingText(g.player.pos.clone().add(new T.Vector3(0,5,0)),'Мастерство · +1 руна перековки [Ж]','crit');
}
export function forge(g,button,line){
  const p=g.progress;
  line('small','МАСТЕРСТВО · '+(p.mastered?.length||0)+'/12   /   РУНЫ ПЕРЕКОВКИ · '+(p.inks||0));
  line('p','Выполни цель подземелья и победи главного босса за один поход. Первая победа с отметкой в каждом подземелье даёт руну. Она повышает качество одной вещи на ступень.');
  const ids=g.player.inventory.filter(id=>g.legacy.rolls[id]&&g.legacy.rolls[id]<3);
  if(p.inks)for(const id of ids)button(ITEMS[id].name+' → '+(g.legacy.rolls[id]===1?'золото':'легенда'),()=>{
    if(!p.inks||g.legacy.rolls[id]>=3)return;
    p.inks--;g.legacy.rolls[id]++;restore(g,g.legacy);
  });
  if(p.inks&&!ids.length)button('Обменять руну на 3 мешочка камней',()=>{
    if(p.inks>0){p.inks--;g.gems.bags+=3}
  });
  for(const d of DUNGEONS){
    const [label,,goal]=mastery({def:d,feats:{moves:[]}});
    line('p',(p.mastered?.includes(d.id)?'✓ ':'◇ ')+d.shortName+' · '+label+' ×'+goal);
  }
}
export class Letters{
  constructor(g){
    this.g=g;
    this.marker=new T.Group();
    g.scene.add(this.marker);
    const gold=new T.MeshBasicMaterial({color:0xffd074});
    const tip=new T.Mesh(new T.OctahedronGeometry(.63),gold);
    tip.scale.set(.55,1.8,.22);tip.rotation.z=-.55;tip.position.y=2.3;
    this.marker.add(tip);
    const ring=new T.Mesh(new T.RingGeometry(1.7,1.8,40),gold);
    ring.rotation.x=-Math.PI/2;ring.position.y=.2;this.marker.add(ring);
    this.panel=document.createElement('dialog');
    this.panel.id='letters-dialog';document.body.append(this.panel);
    this.panel.onkeydown=e=>e.stopPropagation();
    this.panel.onclose=()=>{if(!this.panel.open)g.modalOpen=false};
    this.update();
  }
  update(){
    const g=this.g,t=tales[g.progress.letters?.length||0];
    this.near=null;
    this.marker.visible=false;
    if(!t||g.activeDungeon||g.airshipFlight||g.wingFlightSys?.flying)return;
    if(Math.hypot(g.player.pos.x-t.x,g.player.pos.z-t.z)>95||restriction(t.region,g.progress))return;
    this.marker.visible=true;
    this.marker.position.set(t.x,g.getGroundY(t.x,t.z),t.z);
    this.marker.rotation.y=g.elapsed;
    if(g.player.pos.distanceTo(this.marker.position)<5)this.near=t;
  }
  open(){
    this.update();
    if(!this.near)return false;
    const t=this.near,g=this.g,p=g.progress,d=this.panel,chapter=p.letters?.length||0;
    g.modalOpen=true;g.keys={};g.autoRun=false;
    const line=(tag,text)=>{
      const el=document.createElement(tag);el.textContent=text;d.append(el);return el;
    };
    const btn=(text,action)=>{
      const b=line('button',text);
      b.onclick=()=>{if(d.open&&b.isConnected)action()};
    };
    const draw=(prefix=[],wrong=false)=>{
      d.replaceChildren();
      line('small','ПИСЬМА ЗАБЫТЫХ   /   '+(chapter+1)+' ИЗ 3');
      line('h2',t.place);
      if(chapter)line('p',memories[chapter-1][p.letters[chapter-1]]);
      line('p',t.text);
      if(!p.letterRead){
        line('p',t.clue);
        line('small',wrong?'Печать остыла. Попробуй другую последовательность.':prefix.map(k=>t.signs[k]).join(' · ')||'Повтори звуки по порядку');
        t.signs.forEach((name,k)=>btn(name,()=>{
          if(k!==t.code[prefix.length])return draw([],true);
          if(prefix.length+1===t.code.length){p.letterRead=true;g.saveGame();return draw()}
          draw([...prefix,k]);
        }));
      }else if(!p.clearedDungeons.includes(DUNGEONS[t.dungeon].id)){
        line('p','Имя соскоблено. Найди оттиск у хранителя, затем вернись сюда.');
        btn('Вести · '+tale(g).target.label,()=>{g.sagaSys.setGuideTarget(tale(g).target);d.close()});
      }else{
        line('small','Решение останется до конца кампании');
        t.choice.forEach((name,i)=>btn(name,()=>{
          (p.letters??=[]).push(i);p.letterRead=false;
          g.gems.bags++;g.gainXp([350,900,1700][chapter]);g.getHeroStats();
          g.sagaSys.setGuideTarget(tale(g).target||null);
          g.saveGame();this.update();d.close();
          g.showBanner(memories[chapter][i]+' +1 мешочек камней');
        }));
      }
      btn('Закрыть',()=>d.close());
    };
    draw();d.showModal();return true;
  }
}

const styles=[
  ['Пятый удар возвращает 20 MP','Пятый удар притягивает обычных врагов в радиусе 9 м'],
  ['Разлом [3] также открывает Суд [5]','Суд [5] также открывает Разлом [3]'],
  ['Свет [6] сразу возвращает рывок','Свет [6] даёт 1,2 с неуязвимости'],
  ['Крылья [7] возвращают оба начальных заклинания [2, 4]','Крылья [7] открывают обе завершающие атаки [3, 5]']
];
export function stylesPanel(g,button,line){
  const a=g.legacy;
  line('h2','Почерк Переписчика');
  line('p','Выбери один приём в каждой строке. Менять их можно бесплатно.');
  styles.forEach((names,i)=>{
    const level=8*(i+1);
    line('small','УРОВЕНЬ '+level);
    names.forEach((name,j)=>{
      const selected=a.styles?.[i]===j;
      button((selected?'✓ ':'')+name,()=>{(a.styles??={})[i]=j},selected||g.player.level<level);
    });
  });
}
export function applyStyle(g,skill){
  const p=g.player,s=g.legacy?.styles;
  if(!s)return;
  if(skill.strike===5&&p.level>=8){
    if(s[0]===0)p.mana=Math.min(p.maxMana,p.mana+20);
    if(s[0]===1){
      g.spawnShockwave(p.pos,9,0x68eaff);
      for(const e of g.enemies){
        if(!e.alive||e.isBoss||e.untouchable||e.pos.distanceToSquared(p.pos)>81)continue;
        e.pos.lerp(p.pos,.55);
        e.pos.y=g.getGroundY(e.pos.x,e.pos.z);
        e.model.root.position.copy(e.pos);
      }
    }
  }
  if(p.level>=16){
    if(skill.type==='chain_aoe'&&s[1]===0)p.lightChainTimer=4;
    if(skill.type==='chain_stun'&&s[1]===1)p.fireChainTimer=4;
  }
  if(p.level>=24&&skill.type==='heal'){
    if(s[2]===0)p.dashCooldown=0;
    if(s[2]===1)p.invulnTimer=Math.max(p.invulnTimer||0,1.2);
  }
  if(p.level>=32&&skill.type==='ultimate'){
    if(s[3]===0)p.skillCooldowns[1]=p.skillCooldowns[3]=0;
    if(s[3]===1)p.fireChainTimer=p.lightChainTimer=5;
  }
}
