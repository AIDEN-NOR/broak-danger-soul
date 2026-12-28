import {ITEMS} from '../data/gameData.js';

const gems={
  hp:['Рубин','HP +35','#ff627c'],
  mp:['Сапфир','MP +15','#58acf9'],
  crit:['Аметист','М. крит +3 п.п.','#c797ff'],
  magic:['Янтарь','Сила магии +6','#ffb54c'],
  aim:['Топаз','Точность +4 п.п. · урон магии +3%','#fbe684'],
  armor:['Малахит','Защита +2 п.п.','#49d9a8']
};
const kinds=Object.keys(gems);
const base=k=>k.replace(/[2-5]$/,'');
const rank=k=>Number(k.slice(-1))||1;
for(const k of kinds.slice())for(let i=2;i<=5;i++){
  kinds.push(k+i);
  gems[k+i]=[gems[k][0]+' '+['','I','II','III','IV','V'][i],gems[k][1].replace(/\d+/,n=>n*i),gems[k][2]];
}
const tiers={common:['Белый',2],rare:['Синий',3],epic:['Золотой',4],legendary:['Рыжий',5]};
const capacity=id=>tiers[ITEMS[id]?.rarity]?.[1]||0;
const count=n=>Number.isSafeInteger(n)&&n>=0?n:0;
export function loadGems(g,save){
  const gear={};
  for(const id of g.player.inventory){
    const row=save?.gear?.[id];
    if(Array.isArray(row))gear[id]=row.slice(0,capacity(id)).map(k=>kinds.includes(k)?k:null);
  }
  g.gems={bags:save?count(save.bags):1,gear,stock:Object.fromEntries(kinds.map(k=>[k,count(save?.stock?.[k])]))};
}
export function gemStats(g){
  const n={hp:0,mp:0,crit:0,magic:0,aim:0,armor:0};
  for(const id of Object.values(g.player.equipped)){
    for(const k of g.gems?.gear[id]||[])if(k)n[base(k)]+=rank(k);
  }
  return {hp:n.hp*35,mp:n.mp*15,crit:n.crit*.03,magic:n.magic*6,
    aim:Math.min(1,.88+n.aim*.04),precision:Math.min(.18,n.aim*.03),armor:n.armor*.02};
}
export function questGear(g,id){
  if(!g.player.inventory.includes(id))g.player.inventory.push(id);
  g.gems.bags++;
  g.showBanner(ITEMS[id].name+' · 2 гнезда и мешочек магических камней [I]');
}
const pct=n=>Math.round(n*100)+'%';
export function statLine(g,s){
  return 'HP '+s.maxHp+'　 MP '+g.player.maxMana+'　 Защита '+pct(s.defense)+
    '<br>М. крит '+pct(s.magicCrit)+'　 Сила магии '+s.magicPower+'　 Точность '+pct(s.magicAccuracy)+'　 Усиление топазов +'+pct(s.precision);
}
export function socketLine(g,id){
  const row=g.gems.gear[id]||[];
  return Array.from({length:capacity(id)},(_,i)=>row[i]?
    '<span style="color:'+gems[row[i]][2]+'" title="'+gems[row[i]][1]+'">◆</span>':'◇').join(' ');
}
// PixelFX crystal-shard atlas, 11 columns of 64 × 76 pixels.
const hues={hp:164,mp:18,crit:75,magic:205,aim:222,armor:-38};
function revealGems(panel,keys){
  panel.setAttribute('role','status');
  panel.className='gem-reveal';
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const frames=Array.from({length:96},(_,i)=>({
    backgroundPosition:(-64*(i%11))+'px '+(-76*Math.floor(i/11))+'px',
    easing:'steps(1,end)'
  }));
  keys.forEach((key,i)=>{
    const [name,effect,color]=gems[key];
    const card=document.createElement('div');
    card.style.color=color;
    card.innerHTML='<i aria-hidden="true"></i><b>'+name+'</b><small>'+effect+'</small>';
    panel.append(card);
    const icon=card.firstChild;
    icon.style.filter='hue-rotate('+hues[key]+'deg)';
    if(!still&&icon.animate)icon.animate(frames,{duration:3200,delay:i*120,fill:'forwards'});
  });
  panel.scrollIntoView({block:'nearest'});
}

function openBag(g){
  if(!g.gems.bags)return;
  g.gems.bags--;
  const pool=kinds.slice(0,6),keys=[];
  for(let i=0;i<3;i++){
    const [key]=pool.splice(Math.floor(Math.random()*pool.length),1);
    g.gems.stock[key]++;
    keys.push(key);
  }
  return keys;
}

// The platform adapter must resolve true only on its confirmed reward event.
let pending=false;
export async function rewardBag(g,showRewarded){
  if(pending||typeof showRewarded!=='function')return false;
  const state=g.gems;
  pending=true;
  try{
    if(await showRewarded()!==true||g.gems!==state)return false;
    state.bags++;
    if(!g.saveGame()){state.bags--;return false}
    return true;
  }catch{return false}
  finally{pending=false}
}

export function jeweler(g,id=g.player.equipped.relic){
  const dialog=document.createElement('dialog');
  dialog.id='jeweler';
  document.body.append(dialog);
  dialog.onclose=()=>dialog.remove();
  dialog.onkeydown=e=>{
    e.stopPropagation();
    if(e.code==='KeyI')dialog.close();
  };
  const state=g.gems;
  let busy=false;
  dialog.oncancel=e=>{if(busy)e.preventDefault()};
  function draw(msg=''){
    const item=ITEMS[id],n=capacity(id),row=state.gear[id]??=[];
    dialog.replaceChildren();
    function add(tag,html,parent=dialog){
      const el=document.createElement(tag);el.innerHTML=html;parent.append(el);return el;
    }
    function button(parent,title,fn,disabled=false){
      const b=add('button',title,parent);
      b.disabled=disabled||busy;
      b.onclick=()=>{if(b.isConnected&&!busy)fn()};
      return b;
    }
    function commit(note){
      g.renderInventoryUI();
      draw(g.saveGame()?note:'Не удалось сохранить изменения. Повторите сохранение.');
    }
    const bar=add('header','<b>Магические камни</b>');
    button(bar,'Закрыть ×',()=>dialog.close());
    add('p',statLine(g,g.getHeroStats()));
    const tabs=add('nav','');
    for(const slot of Object.keys(g.player.equipped)){
      const key=g.player.equipped[slot];
      button(tabs,ITEMS[key].icon+' '+ITEMS[key].name,()=>{id=key;draw()}).ariaPressed=String(key===id);
    }
    add('h3',item.name+' · '+tiers[item.rarity][0]+' · '+n+' гн.');
    const slots=add('section','');
    for(let i=0;i<n;i++){
      const k=row[i];
      const b=button(slots,k?'◆':'◇',()=>{
        state.stock[k]++;row[i]=null;commit('Снят камень · '+gems[k][0]);
      },!k);
      if(k){b.style.color=gems[k][2];b.title='Снять · '+gems[k][1];b.ariaLabel=b.title}
    }
    add('small','Выбери камень для установки. Нажми на вставленный, чтобы бесплатно вернуть его в сумку.');
    const grid=add('article','');
    for(const k of kinds){
      if(rank(k)>1&&!state.stock[k])continue;
      const [name,effect,color]=gems[k];
      button(grid,'<b style="color:'+color+'">◆ '+name+' ×'+state.stock[k]+'</b><br>'+effect,()=>{
        let i=0;while(row[i])i++;
        if(i>=n||!state.stock[k])return;
        row[i]=k;state.stock[k]--;
        commit('Вставлен камень · '+name);
      },!state.stock[k]||row.filter(Boolean).length>=n);
    }
    add('small','Синтез освобождает гнёзда. Три одинаковых камня расходуются на один следующего ранга. Бонусы не суммируются.');
    const forge=add('nav','');
    for(const k of kinds)if(rank(k)<5&&state.stock[k]>=3){
      const next=base(k)+(rank(k)+1);
      button(forge,'3 × '+gems[k][0]+' → '+gems[next][0]+' · '+gems[next][1],()=>{
        state.stock[k]-=3;state.stock[next]++;commit('Создан камень · '+gems[next][0]);
      });
    }
    if(Array.isArray(msg))revealGems(add('div',''),msg);
    else add('p',msg||'Каждый мешочек содержит три разных камня.');
    const actions=add('nav','');
    button(actions,'Открыть мешочек · '+state.bags,()=>commit(openBag(g)),!state.bags);
    if(typeof g.showRewardedAd==='function')button(actions,'Смотреть рекламу · +1 мешочек',async()=>{
      busy=true;draw('Ожидание награды…');
      const ok=await rewardBag(g,()=>g.showRewardedAd());
      busy=false;g.renderInventoryUI();draw(ok?'Получен 1 мешочек':'Награда не получена');
    },pending);
    add('small','Мешочки дают за задания и первое прохождение подземелий. Точность определяет шанс полного урона заклинания. Скользящий удар наносит 75%. Топазы усиливают магию до +18%. Пределы — крит 85%, защита 75%, вампиризм 45%.');
  }
  draw();dialog.showModal();
}
