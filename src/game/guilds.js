import * as T from 'three';
import {ITEMS} from '../data/gameData.js';
import {DUNGEONS} from '../data/dungeons.js';
import {regionAt,restriction} from './journey.js';

export const guilds=[
  {
    id:'mages', rival:'ash', name:'Гильдия магов', icon:'✧', color:'#88ccff', mentor:'Мирра, хранительница имён',
    ranks:['Ученик','Толкователь','Архивариус','Архимаг'],
    trial:'Порази врагов Копьём [4] или Судом [5]',goal:6,
    story:['На полях книги каждую ночь возникает имя умершего. На рассвете оно исчезает. Научи чернила удерживать свет.',
      'Теперь вижу две строки. Одну оставил мой брат, вторую написала я сама. Не помню, когда. Найди обе половины его линзы.',
      'Через линзу видны нити, тянущиеся от страниц к Башне. Пока жив её хозяин, люди будут терять воспоминания.',
      'За каждой страницей стоит человек. Пепельники хотят сжечь архив. Помоги мне вернуть людям голос.'],
    sites:[[-42,92,'Осколок линзы у старой дороги'],[-581,38,'Оправа на ледяном берегу']], dungeon:5,
    item:{slot:'book',name:'Атлас утренних звёзд',stats:{damage:10},desc:'+10 урона. При попадании Разломом [3] верни 12 MP.'},
    oath:'Открыть архив семьям · −8 п.п. к времени перезарядки (общий предел 45%)',
    end:'Мирра разложила письма на площади. Впервые за сорок зим она узнала голос брата. Культ унёс пустую жаровню.'
  },
  {
    id:'ash',rival:'mages',name:'Культ Пепла',icon:'♨',color:'#ff9969',mentor:'Сава, последний угольщик',
    ranks:['Искра','Угольщик','Хранитель жара','Глас костра'],
    trial:'Порази врагов Когтем [2] или Разломом [3]',goal:8,
    story:['Писцы вынули из меня память о пожаре. Теперь каждый раз, когда кто-то открывает книгу, я горю заново. Покажи, что владеешь пламенем.',
      'Мои товарищи оставили по углю в двух местах, где начинали новую жизнь. Принеси их, пока нас опять не вписали в книгу.',
      'Эти угли холодны. В кузне ярла всё ещё работает печать, которой нас привязали к страницам. Уничтожь её хозяина.',
      'Мирра услышит брата, если прочтёт книгу. А он снова услышит крики из огня. Дай нам забыть.'],
    sites:[[95,-33,'Уголь у соснового тракта'],[-783,14,'Уголь у чёрного льда']],dungeon:4,
    item:{slot:'left',name:'Перстень тлеющих букв',stats:{crit:.04},desc:'+4 п.п. крита. Огненные атаки лечат на 4% нанесённого урона.'},
    oath:'Сжечь архив · +4% вампиризма',
    end:'Сава спал всю ночь без крика. На рассвете Мирра пришла за последним письмом брата. Ты отдал ей горсть золы.'
  },
  {
    id:'order',rival:'pirates',name:'Орден инквизиторов',icon:'⚜',color:'#ffda80',mentor:'Дознавательница Рада',
    ranks:['Послушник','Дозорный','Дознаватель','Верховный судья'],
    trial:'Выполни точное уклонение или парирование',goal:3,
    story:['Я отказалась подписать приговор матросам. Покажи, что умеешь ждать удара, прежде чем ответить.',
      'Кто-то продал один и тот же корабль дважды. Найди подлинники договоров. На них должен остаться след соли.',
      'Обе подписи принадлежат казначею. Сокровищница в Янтарных пещерах оплатит возвращение пленных. Освободи её.',
      'На суде матросы назовут хозяев корабля. Если отпустить свидетелей сейчас, на их место наберут новых пленников.'],
    sites:[[-62,196,'Расписка княжеской таможни'],[620,-65,'Книга портовых сборов']],dungeon:8,
    item:{slot:'helm',name:'Венец немого суда',stats:{maxHp:65},desc:'+65 HP. Точная защита восстанавливает 4% здоровья.'},
    oath:'Доставить свидетелей на суд · +100 HP',
    end:'Казначея лишили печати. В порту распахнули ворота долговой тюрьмы. Двенадцать свидетелей прождали суда целую зиму.'
  },
  {
    id:'pirates',rival:'order',name:'Братство пиратов',icon:'⚓',color:'#5de0cb',mentor:'Штурман Аста',
    ranks:['Юнга','Канонир','Штурман','Вольный капитан'],
    trial:'Попади по врагам дальними выстрелами [X]',goal:10,
    story:['Двенадцать матросов спрятались в трюме. Пока стража обыскивает порт, научись прикрывать нас с берега.',
      'Нам нужен путь в обход таможни. Сними отметки с двух старых буёв. Их ставил ещё отец Аскелада.',
      'На карте проступил проход у Храма Солнца. Страж храма выдаст нас по первому удару колокола. Открой пролив.',
      'Рада обещает честный суд. Но имя каждого свидетеля уже вывесили у ворот. Выведи людей в море до рассвета.'],
    sites:[[603,31,'Веха у западной отмели'],[735,122,'Веха у бухты Аскелада']],dungeon:9,
    item:{slot:'cape',name:'Плащ попутного ветра',stats:{speed:.7},desc:'+0,7 к скорости. Выстрел [X] стоит 8 MP вместо 12.'},
    oath:'Вывести корабль в море · +20% урона выстрела [X]',
    end:'К рассвету все двенадцать ступили на свободный берег. Казначей остался при должности. На его двери появилась чёрная метка.'
  }
];
for(const f of guilds){
  const id='guild_'+f.id;
  ITEMS[id]={...f.item,id,rarity:'legendary',icon:f.icon,visual:['book','left'].includes(f.item.slot)?'stigma':'relic'};
}
export function validGuilds(data){
  if(data==null)return true;
  if(typeof data!=='object'||Array.isArray(data))return false;
  return guilds.every(f=>{
    const s=data[f.id];
    if(s===undefined)return true;
    return s&&[1,2,3,4].includes(s.rank)&&Number.isInteger(s.hits)&&s.hits>=0&&s.hits<=f.goal&&
      (s.rank===1?s.found===0:s.hits===f.goal)&&
      (s.rank===2?[0,1].includes(s.found):s.rank===1||s.found===2)&&
      (!s.claimed||s.rank>=3)&&(s.rank!==4||(s.claimed===true&&data[f.rival]?.rank!==4));
  });
}
const state=(g,f)=>g.progress.guilds?.[f.id];
export const sworn=(g,key)=>g.progress.guilds?.[key]?.rank===4;
const lock=(g,f)=>f.id==='pirates'?restriction('gold',g.progress):'';
export function guildEvent(g,id){
  const f=guilds.find(x=>x.id===id),s=state(g,f);
  if(s?.rank!==1||s.hits>=f.goal||g.player.dead)return;
  if(++s.hits===f.goal){
    g.showBanner(f.name+' · испытание пройдено [J → Гильдии]');
    g.saveGame();
  }
}
function target(g,f){
  const s=state(g,f);
  if(s?.rank===2){
    const [x,z,label]=f.sites[s.found];
    return {x,z,label,chapter:'guild_'+f.id};
  }
  if(s?.rank===3){
    const d=DUNGEONS[f.dungeon-1];
    if(!g.progress.clearedDungeons.includes(d.id))return {...d.portal,label:d.shortName,chapter:'guild_'+f.id};
  }
}
export function advance(g,f,action){
  const p=g.progress,hero=g.player;
  if(g.airshipFlight||hero.dead||!g.started||lock(g,f))return false;
  const s=state(g,f);
  if(action==='join'&&!s){
    (p.guilds??={})[f.id]={rank:1,hits:0,found:0};
  }else if(action==='report'&&s?.rank===1&&s.hits>=f.goal){
    s.rank=2;hero.gold+=100;g.gainXp(250);
  }else if(action==='search'&&s?.rank===2&&near(g,f)){
    s.found++;
    if(s.found===2){s.rank=3;g.gems.bags++;g.gainXp(600)}
  }else if(action==='claim'&&s?.rank===3&&!s.claimed&&!target(g,f)){
    s.claimed=true;
    const id='guild_'+f.id;
    if(!hero.inventory.includes(id))hero.inventory.push(id);
    g.gainXp(1200);
  }else if(action==='swear'&&s?.rank===3&&s.claimed&&!sworn(g,f.rival)){
    s.rank=4;g.getHeroStats();
  }else return false;
  if(g.sagaSys?.guideTarget?.chapter==='guild_'+f.id)g.sagaSys.setGuideTarget(null);
  g.saveGame();
  return true;
}
function near(g,f){
  const t=target(g,f);
  return t&&!g.activeDungeon&&!g.airshipFlight&&!g.wingFlightSys?.flying&&!restriction(regionAt(t.x,t.z),g.progress)&&
    Math.hypot(g.player.pos.x-t.x,g.player.pos.z-t.z)<5;
}
export class GuildSites{
  constructor(g){
    this.g=g;
    this.beacons=guilds.map(f=>{
      const m=new T.Mesh(new T.OctahedronGeometry(.55),new T.MeshBasicMaterial({color:f.color}));
      m.scale.y=1.6;m.visible=false;g.scene.add(m);return m;
    });
  }
  update(){
    const g=this.g;this.current=null;
    guilds.forEach((f,i)=>{
      const m=this.beacons[i],s=state(g,f);
      m.visible=false;
      if(s?.rank!==2||g.activeDungeon)return;
      const t=target(g,f);
      if(Math.hypot(g.player.pos.x-t.x,g.player.pos.z-t.z)>85)return;
      m.visible=true;m.rotation.y=g.elapsed;
      m.position.set(t.x,g.getGroundY(t.x,t.z)+1.55+.18*Math.sin(g.elapsed*2),t.z);
      if(near(g,f))this.current=f;
    });
  }
  interact(){
    this.update();
    const f=this.current;
    if(!f||!advance(this.g,f,'search'))return false;
    this.g.spawnBurst(this.beacons[guilds.indexOf(f)].position.clone(),Number(f.color.replace('#','0x')),16);
    this.update();
    this.g.journalSys.activeTab='guilds';this.g.journalSys.guild=f.id;
    this.g.toggleQuestLog(true);return true;
  }
}

export function guildBook(j,body){
  const g=j.game,f=guilds.find(o=>o.id===j.guild)||guilds[0],s=state(g,f);
  const rival=guilds.find(o=>o.id===f.rival),lost=sworn(g,f.rival);
  const add=(tag,text,parent=body)=>{
    const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;
  };
  const button=(label,fn,parent=body)=>{
    const b=add('button',label,parent);b.className='fantasy-btn small-btn';
    b.onclick=()=>{if(b.isConnected&&!b.disabled)fn()};return b;
  };
  const refresh=()=>{j.render();document.getElementById('quest-log-list').scrollTop=0};
  const action=(name,label,box)=>button(label,()=>{
    if(advance(g,f,name))refresh();
  },box);
  const nav=add('div','');
  nav.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:7px';
  for(const o of guilds){
    const b=button(o.icon+'  '+o.name,()=>{j.guild=o.id;refresh()},nav);
    b.style.cssText='color:'+o.color+';white-space:normal;padding:11px 6px;border-color:'+o.color+(o===f?'':'44')+';background:'+o.color+(o===f?'26':'09');
    add('small',o.ranks[(state(g,o)?.rank||0)-1]||'Вступление',b).style.cssText='display:block;opacity:.8;margin-top:4px';
  }
  const box=add('section','');
  box.style.cssText='padding:18px;border:1px solid '+f.color+'55;border-radius:12px;background:linear-gradient(120deg,'+f.color+'18,#111724);line-height:1.55;color:#e5e9f4';
  const rank=s?.rank||0,index=s?.claimed?3:Math.max(0,rank-1);
  add('small',f.mentor,box).style.color=f.color;
  add('h3',f.icon+'  '+['Испытание','След на карте','За печатью','Цена клятвы'][index],box).style.margin='5px 0';
  if(rank===4)add('p',f.end,box);
  else add('p','«'+f.story[index]+'»',box);
  const objective=text=>{add('p',text,box).style.color=f.color};
  if(rank<2){
    objective(f.trial+' · '+(s?.hits||0)+' / '+f.goal+'  ·  100 золота и 250 опыта');
    if(!s){
      const reason=lock(g,f);
      if(reason)objective(reason);
      else action('join','Вступить · '+f.ranks[0],box);
    }else if(s.hits>=f.goal)action('report','Доложить наставнику',box);
  }else if(rank===2||!s.claimed){
    const t=target(g,f);
    if(t){
      const reason=restriction(regionAt(t.x,t.z),g.progress);
      objective(rank===2?'Поиск [E] · '+s.found+'/2 · '+t.label+' · мешочек и 600 опыта':'Пройди '+t.label);
      if(reason)objective(reason);
      else if(g.activeDungeon)objective('Маршрут доступен после выхода из подземелья.');
      else button('Вести лучом',()=>{
        g.destination=null;g.sagaSys.setGuideTarget(t);g.toggleQuestLog(false);g.saveGame();
      },box);
    }else action('claim','Получить реликвию и 1200 опыта',box);
  }else if(rank===4)objective('Клятва исполнена · '+f.oath);
  else if(lost)objective('Совет уже решил спор в пользу другой стороны. Последний ранг закрыт до НГ+.');
  else{
    objective(f.oath);
    const ask=button('Рассмотреть клятву',()=>{
      ask.remove();
      objective('Соперник — '+rival.name+'. Его клятва — '+rival.oath+'.');
      add('p','До конца кампании высший ранг будет закрыт для соперника. Решение нельзя отменить.',box);
      action('swear','Подтвердить · '+f.ranks[3],box);
      button('Отложить',refresh,box);
    },box);
  }
  add('p',(s?.claimed?'✓ Получено [I] · ':'Реликвия · ')+f.item.name+' · 5 гнёзд. '+f.item.desc,box).style.color='#ffc68b';
  add('small','Соперник — '+rival.name+'. Можно выполнять все поручения и получить все четыре реликвии. Высший ранг доступен одной стороне в каждой паре.',box);
}
