import {fitting} from './wardrobe.js';
import {buy,offers,stones,workshop,attune,redeem,difficulty,power} from './economy.js';
import {DUNGEONS} from '../data/dungeons.js';
import {mentors,nearbyMentor,trial,direct} from './mentors.js';
import {traders,discount,stock} from './traders.js';
import {restriction} from './journey.js';
import {RESOURCES} from '../data/crafting.js';

const skills={
  dragon:['Драконья магия','Огненные удары после первого урока Орма','+2% к огненному урону'],
  melee:['Ближний бой','Попадания в ближнем бою','+2% к урону серии'],
  magic:['Чародейство','Попадания заклинаниями','+2% к урону заклинаний'],
  guard:['Защита','Блок и парирование','−2% к расходу маны на блок'],
  ranged:['Стрельба','Попадания из лука','+4 к базовому урону стрелы'],
  crafting:['Ремесло','Сбор ресурсов и крафт','+5% к силе созданной экипировки']
};
const prices={herbs:7,honey:12,meat:9,iron_ore:11,frost_crystal:45,gold_ingot:70};

export function rank(p,id) {
  return p[id+'Level'] ?? p.school?.[id]?.level ?? 1;
}
function status(p,id) {
  const level=rank(p,id), state=p.school?.[id];
  const xp=p[id+'Xp'] ?? state?.xp ?? 0;
  const goal=p[id+'XpToNext'] ?? 30+level*15;
  return {level,xp,goal};
}
export function practice(g,id,amount=1) {
  const p=g.player;
  const {level,xp,goal}=status(p,id);
  if(level>=20 || (id==='dragon'&&!p.school.dragon&&amount<goal))return;
  if(level>=15 && trial(g,null,id,level))return;
  if(id==='ranged')return g.gainRangedXp(amount);
  if(id==='crafting')return g.gainCraftingXp(amount);
  const up=xp+amount>=goal;
  p.school[id]={xp:xp+amount-(up?goal:0),level:level+Number(up)};
  if(up)g.spawnFloatingText(p.pos,skills[id][0]+' · '+(level+1),'heal');
}
export function readSchool(data) {
  const result={};
  for(const id of ['melee','magic','guard','dragon']){
    const s=data?.[id];
    if(Number.isInteger(s?.level)&&s.level>=1&&s.level<=20&&Number.isInteger(s.xp)&&s.xp>=0&&s.xp<30+s.level*15)
      result[id]={level:s.level,xp:s.xp};
  }
  return result;
}

function el(parent,tag,cls,label) {
  const node=document.createElement(tag);
  node.className=cls;
  node.textContent=label;
  parent.append(node);
  return node;
}

export function market(g,key,tab='goods',notice='',weaponName='') {
  const p=g.player, wallet=!key, panel=g.ui.shopModal,list=g.ui.shopList;
  const shop=traders[key],teacher=mentors[key];
  const options=wallet?{goods:'Запасы',store:'Лавка Вечности',bosses:'Камни боссов',learn:'Навыки',guide:'Наставники'}:{};
  if(shop)Object.assign(options,{goods:'Купить',sell:'Продать',gear:'Снаряжение'});
  if(shop?.forge)options.seal='Гравировка';
  if(teacher)options.learn='Обучение';
  if(!Object.hasOwn(options,tab))tab=Object.keys(options)[0];
  if(!tab)return false;
  const tabs=document.getElementById('market-tabs');
  panel.classList.remove('hidden');
  panel.querySelector('.dialogue-speaker').textContent=shop?.name || teacher?.name || 'Кошелёк и мастерство';
  panel.querySelector('.dialogue-avatar').textContent=wallet?'◈':tab==='learn'?'✦':'⚒';
  g.ui.shopGold.textContent=p.gold+' золота · '+p.shards+' осколков'+(shop?.forge?' · '+p.resources.iron_ore+' руды · '+p.resources.gold_ingot+' слитков':'');
  const used=p.lessonLevel===p.level?p.lessons:0;
  const remaining=Math.max(0,5-used);
  const off=shop?discount(p,shop):0;
  const info={
    store:'Покупки за золото. Выбери нужный камень или открой случайный мешочек у ювелира [I].',
    bosses:'5 знаков одного босса → его камень. Одновременно действует один. Лишние знаки можно обменять на мешочки.',
    guide:'Выберите наставника для маршрута. Рядом нажмите «Обучение» или Ъ (клавиша ]).',
    seal:'На оружии действует одна печать. Новая заменяет прежнюю. Смена оружия сохраняет гравировку на старом.',
    learn:'До следующего уровня героя осталось уроков — '+remaining+' из 5. С 16-го ранга требуется испытание.',
    sell:'Продаётся одна единица. Сердца и чешуя драконов защищены.',
    goods:wallet?'Навыки растут с практикой. Найдите учителя во вкладке «Наставники».':'Лавка пополняется в 06:00 · сейчас '+String(Math.floor(g.world.weather.hour)).padStart(2,'0')+':'+String(Math.floor(g.world.weather.hour*60)%60).padStart(2,'0'),
    gear:shop?.forge?'Заточка и местное снаряжение':'Местное снаряжение · заточка доступна у кузнеца'
  };
  const rep=shop && ['gear','goods'].includes(tab)?' · Репутация '+(p.reputation[shop.region]||0)+' · Скидка '+off+'%':'';
  document.getElementById('market-note').textContent=(notice?notice+' · ':'')+info[tab]+rep;
  tabs.replaceChildren();
  list.replaceChildren();
  list.scrollTop=0;
  for(const [id,title] of Object.entries(options)){
    const b=el(tabs,'button','market-tab',title);
    b.setAttribute('aria-pressed',String(id===tab));
    b.onclick=()=>g.openShop(key,id);
  }
  if(tab==='gear')return true;
  function transaction(label,change,delta) {
    if(wallet || panel.classList.contains('hidden') || p.gold+delta<0)return;
    const top=list.scrollTop;
    p.gold+=delta;
    change();
    const saved=g.saveGame();
    g.openShop(key,tab,label+' · '+(delta>0?'+':'')+delta+' ◈'+(saved?'':' · Не удалось сохранить'));
    list.scrollTop=top;
  }
  function card(title,info,price,disabled,fn) {
    const row=el(list,'div','market-row','');
    el(row,'strong','',title);
    el(row,'small','',info);
    if(price){
      const b=el(row,'button','market-buy',price);
      b.disabled=disabled;
      b.onclick=()=>{if(b.isConnected && !b.disabled)fn();};
    }
    return row;
  }
  if(tab==='store'||tab==='bosses'){
    const w=workshop(p),m=difficulty(g.activeDungeon?.mode??g.settingsSys.settings.difficulty);
    const change=(title,fn)=>{
      const top=list.scrollTop,ok=fn();
      if(ok)g.getHeroStats();
      g.openShop(null,tab,ok?title:'Операция отменена · проверь сохранение и баланс');
      list.scrollTop=top;
    };
    panel.querySelector('.dialogue-speaker').textContent='Лавка Вечности · '+power(p,g.getHeroStats())+' БМ'+(w.active?' · '+stones[w.active-1][0]:'');
    if(tab==='store'){
      card('✦ 3D-примерочная','Крылья и питомцы за золото. Можно примерить бесплатно.','Открыть',false,()=>fitting(g));
      for(const [id,title,desc,cost] of offers)
        card(title,desc,'Купить · '+cost+' ◈',p.gold<cost,()=>change('Куплено · '+title,()=>buy(g,id)));
    }else{
      card(m.label+' · '+m.marks+' зн. за победу','Шанс получить камень сразу '+Math.round(100*m.drop)+'%. Сложность выбирается до входа в настройках.');
      for(const d of DUNGEONS){
        const i=d.index,[title,text]=stones[i-1],qty=w.marks[i]||0,owned=w.owned.includes(i);
        const row=card(title+' · '+qty+' зн.',d.shortName+' · '+text,
          w.active===i?'Снять':owned?'Активировать':'Получить и надеть · 5 зн.',!owned&&qty<5,
          ()=>change(title,()=>attune(g,i)));
        if(owned&&qty>=2){
          const b=el(row,'button','market-buy','Мешочек · 2 зн.');
          b.onclick=()=>{if(b.isConnected)change('Получен мешочек',()=>redeem(g,i))};
        }
      }
    }
    return false;
  }
  if(tab==='seal'){
    const weapon=p.equipped.weapon;
    const mark={blacksmith:['Знак сокола','+4 п. п. к шансу критического удара'],
      iceSmith:['Знак льда','+5 п. п. к защите'],goldSmith:['Знак солнца','+10% базового урона по боссам']};
    const [label,bonus]=mark[key];
    const current=p.engravings?.[weapon];
    const cost=Math.ceil(1800*(100-off)/100);
    const reason=current===key?'Печать уже нанесена':p.level<20?'Нужен уровень 20':p.gold<cost?'Недостаточно золота':'';
    const row=card(label,bonus+' · '+weaponName+' · '+cost+' ◈ · скидка '+off+'%',
      reason || (current?'Заменить печать':'Нанести печать'),!!reason,()=>{
        if(p.equipped.weapon!==weapon || p.engravings?.[weapon]===key)return;
        transaction(label,()=>{p.engravings??={};p.engravings[weapon]=key;g.getHeroStats();},-cost);
      });
    el(row,'small','',current?'На оружии — '+mark[current][0]:'Нет гравировки');
    return false;
  }
  if(tab==='guide'){
    for(const [id,m] of Object.entries(mentors)){
      const lock=g.activeDungeon?'Выйдите из подземелья':!g[id]?.root.visible?'Наставник отсутствует':restriction(m.region,g.progress);
      const lesson=Object.entries(m.teach).map(([skill,cap])=>skills[skill][0]+' до '+cap).join(' · ');
      const reason=lock || trial(g,id,Object.keys(m.teach)[0],1);
      card(m.name+' · '+m.place,lesson+(reason?' · '+reason:''),lock?'Недоступно':'Показать путь',!!lock,()=>direct(g,id));
    }
    return false;
  }
  if(tab==='learn'){
    for(const [id,[title,action,bonus]] of Object.entries(skills)){
      if(!wallet && !teacher?.teach[id])continue;
      const {level,xp,goal}=status(p,id);
      const price=25+level*level*5;
      const cap=teacher?.teach[id] || 20;
      const gate=level>=20?'':trial(g,key,id,level);
      const reason=level>=20?'Мастер':level>=cap?'Предел наставника':gate || (!remaining?'Лимит уроков':p.gold<price?'Не хватает золота':'');
      const row=card(title+' · '+level+'/20',action+' · '+bonus+' за ранг'+(teacher?' · Обучение до '+cap:'')+(gate?' · '+gate:''),
        wallet?'':reason && reason!==gate?reason:('+1 ранг · '+price+' ◈'),!!reason,()=>{
          if(nearbyMentor(g)!==key || trial(g,key,id,level))return;
          transaction(title+' · ранг '+(level+1),()=>{
            p.lessonLevel=p.level;
            p.lessons=used+1;
            practice(g,id,goal);
          },-price);
        });
      const bar=el(row,'progress','','');
      bar.max=goal;bar.value=level>=20?goal:xp;
      el(row,'small','',level>=20?'Мастер':xp+' / '+goal+' опыта');
    }
    return false;
  }
  const supplies={
    potions:['🧪 Зелье лечения',p,'+'+g.potionPower()+' здоровья [F]'],
    manaPotions:['💧 Эликсир маны',p,'+100 маны [B]'],
    potion_antiburn:['🧊 Ледяной настой',p.foodBag,'3 минуты защиты от жара [N]'],
    shards:['💎 Осколок заточки',p,'Редкость странствующего торговца']
  };
  const sell=tab==='sell';
  const goods=wallet?{...supplies,...prices}:shop.goods;
  for(const id of Object.keys(goods)){
    if(sell&&!prices[id])continue;
    const r=RESOURCES[id];
    const [title,bag,desc]=supplies[id] || [r.icon+' '+r.name,p.resources,'Материал для крафта [P]'];
    const count=bag[id]||0;
    if(wallet){card(title+' ×'+count,desc);continue;}
    const left=stock(g,key,id);
    const delta=sell?Math.floor(prices[id]*.45):-Math.ceil(goods[id]*(100-off)/100);
    card(title+' ×'+count,desc+(sell?'':' · В лавке '+left),
      !sell&&!left?'Раскуплено':(sell?'Продать · ':'Купить · ')+Math.abs(delta)+' ◈',
      sell?count<1:!left||p.gold< -delta,()=>{
        if(sell?(bag[id]||0)<1:!stock(g,key,id))return;
        transaction(title,()=>{
          bag[id]=(bag[id]||0)+(sell?-1:1);
          if(!sell){
            const ledger=g.progress.purchases??={};
            const sold=ledger[key]??={};
            sold[id]=(sold[id]||0)+1;
          }
        },delta);
      });
  }
  return false;
}
