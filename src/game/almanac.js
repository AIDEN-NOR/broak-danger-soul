import {DUNGEONS} from '../data/dungeons.js';
import {dungeonLock} from './journey.js';
import {serverNow} from './portal.js';

const dayMs=86400000;
export function calendar(ms=serverNow()){
  const day=Math.floor(ms/dayMs),week=Math.floor((day+3)/7);
  return {day,week,daysLeft:(week+1)*7-3-day};
}
const gifts=[
  ['30 монет',30,0,0],['1 осколок',0,1,0],['1 мешочек',0,0,1],
  ['60 монет',60,0,0],['2 осколка',0,2,0],['90 монет',90,0,0],['2 мешочка',0,0,2]
];
const names=['Костяной ключ','Лунный клык','Жемчужина глубин','Сердце горна','Осколок зеркала','Корона метели',
  'Чешуя зари','Шёлк сумерек','Диск затмения','Перо углей','Чёрный парус','Последняя строка'];
const glyphs=['⚿','☾','◉','⚒','◇','❄','♢','☽','☀','✒','◩','✦'];
const omens=[
  ['След кометы','Три удара вдоль линии атаки. Уходи в сторону.'],
  ['Кольцо бурь','Четыре удара вокруг тебя. Останься в центре.'],
  ['Двойное эхо','Два удара в одну точку. Не возвращайся сразу.']
];
export function book(g){
  const b=g.stats.almanac??={days:0,last:-1,won:{},seals:[],sets:[],orders:{}};
  for(const d of DUNGEONS){
    if(!b.seals.includes(d.id)&&(g.progress.clearedDungeons?.includes(d.id)||g.progress.inheritedPages?.includes(d.id)))b.seals.push(d.id);
  }
  return b;
}
export function targets(week){
  return [0,1,2].map(i=>DUNGEONS[3*i+(week+i)%3]);
}
export function contract(g,d,week=calendar().week){
  const b=book(g);
  return targets(week).some(t=>t.id===d.id)&&b.orders[d.id]===week&&!(b.won[d.id]>=week)?week:null;
}
export function claim(g,set=null,day=calendar().day){
  const b=book(g),p=g.player;
  if(set===null?day<=b.last:!Number.isInteger(set)||set<0||set>3||b.sets.includes(set)||
    !DUNGEONS.slice(set*3,set*3+3).every(d=>b.seals.includes(d.id)))return false;
  const old=structuredClone(b),gold=p.gold,shards=p.shards,bags=g.gems.bags;
  const [,coins,stones,packs]=set===null?gifts[b.days%7]:['',100,3,1];
  if(set===null){b.last=day;b.days++}else b.sets.push(set);
  p.gold=(gold||0)+coins;p.shards=(shards||0)+stones;g.gems.bags+=packs;
  if(!g.saveGame()){
    g.stats.almanac=old;p.gold=gold;p.shards=shards;g.gems.bags=bags;
    return false;
  }
  g.refreshGift?.();g.metrics?.event(set===null?'daily':'set');
  return true;
}
export function trophy(g,ad){
  const d=ad.def,b=book(g);
  if(!b.seals.includes(d.id))b.seals.push(d.id);
  g.metrics?.event('victory',d);
  if(!Number.isInteger(ad.hunt)||contract(g,d,ad.hunt)!==ad.hunt)return;
  b.won[d.id]=ad.hunt;
  g.gems.bags+=2;g.player.shards=(g.player.shards||0)+3;
  g.metrics?.event('hunt',d);
  g.spawnFloatingText(g.player.pos.clone(),'Охота · +2 мешочка · +3 осколка','crit');
}
export function weeklyAttack(g,e,dt){
  const ad=g.activeDungeon;
  const hunt=Number.isInteger(ad?.hunt),nightmare=ad?.mode==='nightmare';
  const enraged=ad?.mode==='heroic'&&e.hp<=e.maxHp*.5;
  if(!(hunt||nightmare||enraged)||e.busy||e.untouchable||e.pos.distanceTo(g.player.pos)>30)return;
  e.omenIn=(e.omenIn??(enraged?2:6))-dt;
  if(e.omenIn>0)return;
  // A weekly order shares this timer so the boss never stacks two patterns.
  e.omenIn=nightmare?8:10;
  const {x,z}=g.player.pos,i=((hunt?ad.hunt:0)+ad.def.index+(e.omenStep||0))%3;
  if(nightmare&&!hunt)e.omenStep=((e.omenStep||0)+1)%3;
  if(!hunt)g.showBanner(omens[i][0]+' · '+omens[i][1]);
  const strike=(dx,dz,time)=>g.spawnTelegraph(x+dx,z+dz,2.4,time,Math.ceil(e.damage*.55),omens[i][0],e);
  if(i===0){
    const a=Math.atan2(z-e.pos.z,x-e.pos.x);
    for(const k of [-4,0,4])strike(k*Math.cos(a),k*Math.sin(a),1.7);
  }else if(i===1){
    for(const k of [-4,4]){strike(k,0,1.9);strike(0,k,1.9)}
  }else{strike(0,0,1.6);strike(0,0,3.2)}
}
function add(parent,tag,text,cls=''){
  const n=document.createElement(tag);n.className=cls;n.textContent=text;parent.append(n);return n;
}
export function almanac(j,body){
  const g=j.game,b=book(g),{day,week,daysLeft}=calendar();
  const panel=add(body,'section','','almanac');
  const rerender=()=>{j.render()};
  const button=(p,label,action,locked=false)=>{
    const btn=add(p,'button',label,'fantasy-btn small-btn');
    btn.disabled=locked;btn.onclick=()=>{if(btn.isConnected&&!btn.disabled)action()};
  };
  const ready=b.last<day,step=(b.days+(ready?0:6))%7;
  const top=add(panel,'header','');
  add(top,'strong','✦ Дары Переписчика');
  button(top,ready?'Забрать · '+gifts[step][0]:'Дар получен ✓',()=>{claim(g);rerender()},!ready);
  const row=add(panel,'div','','gifts');
  gifts.forEach(([label],i)=>{
    const done=i<step||(!ready&&i===step);
    const card=add(row,'div',done?'✓':'День '+(i+1),done?'done':i===step?'today':'');
    add(card,'b',label);
  });
  add(panel,'small','Новый дар в 00:00 UTC. Пропущенные дни не сбрасывают путь. После седьмого дара круг повторится.');
  add(panel,'h3','Охота недели · до понедельника '+daysLeft+' дн.');
  add(panel,'p','Прими заказ до входа. У босса +20% здоровья и особая атака. За каждую цель — 2 мешочка и 3 осколка.');
  for(const d of targets(week)){
    const lock=dungeonLock(d,g.progress),won=b.won[d.id]>=week,active=b.orders[d.id]===week;
    const [name,hint]=omens[(week+d.index)%3];
    const line=add(panel,'article',''),info=add(line,'div','');
    add(info,'strong',d.boss.name+' · ур. '+d.recLevel);
    add(info,'small',d.shortName+' · '+name+' · '+hint);
    if(lock)add(info,'small',lock);
    button(line,won?'Победа ✓':lock?'Закрыто':active?'Отменить':'Взять заказ',()=>{
      if(calendar().week!==week||g.activeDungeon||dungeonLock(d,g.progress))return rerender();
      const prev=b.orders[d.id];
      if(active)delete b.orders[d.id];else b.orders[d.id]=week;
      const oldGuide=g.sagaSys.guideTarget;
      const goal=active?(oldGuide?.huntId===d.id?null:oldGuide):
        {...d.portal,chapter:'hunt',huntId:d.id,label:d.shortName};
      g.sagaSys.guideTarget=goal;
      if(!g.saveGame()){b.orders[d.id]=prev;g.sagaSys.guideTarget=oldGuide;return}
      if(goal!==oldGuide)g.sagaSys.setGuideTarget(goal);
      if(!active)g.toggleQuestLog(false);
      else rerender();
    },!!(won||lock||g.activeDungeon));
  }
  if(g.activeDungeon)add(panel,'small','Управление заказами доступно после выхода из подземелья.');
  add(panel,'h3','Печати побеждённых · '+b.seals.length+'/12');
  add(panel,'p','Собери три печати в одной строке, чтобы получить 100 монет, 3 осколка и мешочек.');
  for(let i=0;i<4;i++){
    const line=add(panel,'div','','seals');
    const ds=DUNGEONS.slice(i*3,i*3+3);
    for(const d of ds){
      const on=b.seals.includes(d.id);
      const c=add(line,'div',on?glyphs[d.index-1]+' '+names[d.index-1]:'◇ Не найдено',on?'today':'');
      add(c,'small',d.shortName);c.title=d.boss.name;
    }
    const collected=b.sets.includes(i),n=ds.filter(d=>b.seals.includes(d.id)).length;
    button(line,collected?'✓':n===3?'Забрать':n+'/3',()=>{claim(g,i);rerender()},collected||n<3);
  }
  g.metrics?.render(panel);
}
