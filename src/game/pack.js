import {power,gearValue,level} from './economy.js';
import {slots as names} from './legacy.js';
import * as T from 'three';
import {ITEMS} from '../data/gameData.js';
import {createHeroModel} from '../entities/models.js';
import {dressScribe} from '../entities/scribe.js';
import {socketLine,jeweler,gemStats} from './gems.js';
import {sound} from '../engine/audio.js';

const levels=[1,5,12,22],sizes=[6,12,24,48];
const SELL_BASE={common:25,rare:75,epic:180,legendary:420};
export function sellValue(item){
  if(!item)return 0;
  const base=SELL_BASE[item.rarity]||25;
  return item.price?Math.max(base,Math.round(item.price*0.45)):base;
}
function sellItem(g,id){
  const p=g.player,item=ITEMS[id];
  if(!item||Object.values(p.equipped).includes(id))return 0;
  const idx=p.inventory.indexOf(id);
  if(idx<0)return 0;
  p.inventory.splice(idx,1);
  if(p.workshop){delete p.workshop.levels[id];delete p.workshop.heritage[id]}
  if(p.engravings)delete p.engravings[id];
  // Return any socketed gems safely to player's gem stock
  const row=g.gems?.gear?.[id];
  if(Array.isArray(row)){
    for(const k of row)if(k&&g.gems.stock)g.gems.stock[k]=(g.gems.stock[k]||0)+1;
    delete g.gems.gear[id];
  }
  const gold=sellValue(item);
  p.gold=(p.gold||0)+gold;
  return gold;
}

const colors={common:'#e1ecff',rare:'#58baff',epic:'#ffd45d',legendary:'#ff803c'};
const grade={common:'Белый',rare:'Синий',epic:'Золотой',legendary:'Рыжий'};
export function capacity(p){
  return sizes[Math.min(3,levels.filter(n=>p.level>=n).length-1+(p.packBonus||0))];
}
export function rollPack(g,e,random=Math.random){
  if(e.level!==15||e.summon||e.revived||e.isBoss||e.isDragon||random()>=.01)return false;
  const p=g.player;
  if(capacity(p)<48){
    p.packBonus=(p.packBonus||0)+1;
    g.showBanner('🎒 Рюкзак странника · открыто '+capacity(p)+' ячеек [I]');
  }else{
    g.gems.bags++;
    g.showBanner('🎒 Рюкзак уже максимальный · +1 мешочек камней [I]');
  }
  g.spawnFloatingText(e.pos.clone().add(new T.Vector3(0,3,0)),'Рюкзак странника!','crit');
  return true;
}
// Equipped gear always occupies a usable cell, even after importing an old save.
export function makeRoom(p,id){
  const n=capacity(p),from=p.inventory.indexOf(id);
  if(from<n)return;
  const worn=Object.values(p.equipped);
  const to=p.inventory.findIndex(key=>!worn.includes(key));
  if(to>=0&&to<n)[p.inventory[to],p.inventory[from]]=[id,p.inventory[to]];
}

function portrait(g){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(33,1,.1,30);
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,canvas:document.querySelector('#gear-hero')});
  renderer.setSize(480,480,false);
  const hero=createHeroModel(g.models),dress=dressScribe(hero,g.models.scribe);
  const sun=new T.DirectionalLight(0xffe6bc,2.4),rim=new T.DirectionalLight(0x5bcaff,3);
  sun.position.set(3,5,4);rim.position.set(-2,3,-2);
  scene.add(hero.root,sun,rim,new T.HemisphereLight(0xfffaff,0x697298,1.7));
  camera.position.set(0,1.65,5.6);camera.lookAt(0,1.38,0);
  hero.playAnim('Idle');hero.mixer?.update(.3);
  let angle=-.27;
  const paint=()=>{hero.root.rotation.y=angle;renderer.render(scene,camera)};
  const canvas=renderer.domElement;
  canvas.onpointerdown=e=>canvas.setPointerCapture(e.pointerId);
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){angle+=e.movementX*.017;paint()}};
  return ()=>{
    const p=g.player;
    hero.setWeaponVisual(ITEMS[p.equipped.weapon].visual||'staff',0xffc15a);
    hero.setArmorVisual?.(p.equipped.relic,p.equipped.weapon);
    dress?.(p,1);paint();
  };
}

const silhouettes={
 staff:'M10 55 38 22 32 10 43 14 56 5 51 21 41 25 14 59Z',
 sword:'M11 53 24 40 14 30 20 29 28 34 46 10 58 5 55 19 33 39 38 46 35 50 26 44 14 58Z',
 axe:'M8 54 37 22 26 13 40 8 56 22 53 40 42 27 13 59Z',
 relic:'M22 8 42 8 58 19 50 30 44 27 51 53 32 59 13 53 20 27 14 30 6 19Z',
 stigma:'M12 9 32 23 52 9 38 26 51 37 32 59 13 37 26 26Z',
 grimoire:'M9 10 51 6 56 51 14 58Z'
};
function icon(item){
  const kind=item.visual||item.slot;
  const s=silhouettes[kind]||silhouettes.sword;
  const gem=kind==='stigma'?'32 37':kind==='staff'?'44 17':kind==='axe'?'41 19':kind==='sword'?'28 39':'32 29';
  const hue=Object.keys(ITEMS).indexOf(item.id)*47%360;
  return '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="'+s+'" fill="hsl('+hue+',56%,42%)" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><g transform="translate('+gem+')"><path d="M0 -10 8 0 0 10 -8 0Z" fill="hsl('+hue+',88%,68%)" stroke="#ffe8a6"/><path d="M0 -9 0 3 -7 0Z" fill="white" opacity=".8"/></g></svg>';
}
function comparison(g,id){
  const p=g.player,item=ITEMS[id],old=ITEMS[p.equipped[item.slot]]||{stats:{}};
  if(item===old)return 'Сейчас надето';
  const gems=key=>gemStats({player:{equipped:{slot:key}},gems:g.gems});
  const a=gems(id),b=gems(old.id);
  const diff=(stat,scale=1)=>(gearValue(p,id,stat)-gearValue(p,old.id,stat))*scale;
  const rows=[['HP',diff('maxHp')+a.hp-b.hp],['MP',a.mp-b.mp],['Сила магии',diff('damage')+a.magic-b.magic],
    ['Защита',diff('defense',100)+(a.armor-b.armor)*100],['М. крит',diff('crit',100)+(a.crit-b.crit)*100],
    ['Точность',(a.aim-b.aim)*100]];
  return rows.map(([k,v],i)=>Math.round(v)?'<span style="color:'+(v>0?'#64e7b5':'#ff9193')+'">'+k+' '+(v>0?'+':'')+Math.round(v)+(i>2?'%':'')+'</span>':'').join(' ')||'Основные параметры совпадают';
}
export function drawPack(g,s){
  const p=g.player,n=capacity(p),ui=g.ui;
  const find=id=>document.getElementById(id);
  const gear=Object.values(p.equipped);
  gear.forEach(id=>makeRoom(p,id));
  const owned=p.inventory.filter(id=>ITEMS[id]);
  const tier=sizes.indexOf(n),next=levels[tier+1-(p.packBonus||0)];
  find('gear-level').textContent='УР. '+p.level+' · '+power(p,s)+' БМ · '+p.gold+' зол.';
  find('gear-level').title='Боевая мощь · оценка урона и выживаемости с текущими эффектами';
  find('pack-count').textContent=Math.min(owned.length,n)+' / '+n;
  find('pack-steps').innerHTML=sizes.map((v,i)=>'<span class="'+(i<=tier?'lit':'')+'">'+v+'</span>').join('');
  find('pack-next').textContent=n===48?'Максимальная вместимость':sizes[tier+1]+' яч. с '+next+' ур. или за рюкзак';
  ui.heroStatsBox.innerHTML=[['♥ HP',s.maxHp,'#ff838a'],['♦ MP',p.maxMana,'#66cfff'],['✦ М. крит',Math.round(s.magicCrit*100)+'%','#dfa1ff'],
    ['☀ Сила магии',s.magicPower,'#ffc177'],['◎ Точность',Math.round(s.magicAccuracy*100)+'%','#fee89c'],['⬟ Защита',Math.round(s.defense*100)+'%','#77edd0']]
    .map(([label,v,c])=>'<span style="color:'+c+'">'+label+' <b>'+v+'</b></span>').join('');
  find('gear-extra').textContent='Листы '+p.pagesCount+'/50 · Урон +'+s.bonusDamage+' · Крит '+Math.round(s.crit*100)+'% · Вампиризм '+Math.round(s.lifesteal*100)+'%';
  g.paperDoll??=portrait(g);g.paperDoll();
  const reserve=owned.slice(n);
  const reserveToggle=find('pack-reserve');
  if(!reserve.length)g.inReserve=false;
  reserveToggle.hidden=!reserve.length;
  reserveToggle.textContent=g.inReserve?'← Рюкзак':'Запас · '+reserve.length;
  reserveToggle.onclick=()=>{g.inReserve=!g.inReserve;g.inspect=null;drawPack(g,s)};
  const list=g.inReserve?reserve:owned.slice(0,n);
  const grid=ui.backpackList;
  const detail=find('gear-detail');
  // Bulk-sell button for unwanted common & rare unequipped gear
  let bulkBtn=find('pack-sell-junk');
  if(!bulkBtn && reserveToggle?.parentElement){
    bulkBtn=document.createElement('button');
    bulkBtn.id='pack-sell-junk';
    bulkBtn.type='button';
    bulkBtn.style.cssText='margin-left:8px;padding:4px 10px;border-radius:8px;border:1px solid rgba(255,208,102,0.45);background:rgba(120,76,18,0.42);color:#ffe49c;font-size:11.5px;font-weight:700;cursor:pointer;';
    reserveToggle.parentElement.appendChild(bulkBtn);
  }
  if(bulkBtn){
    const junk=owned.filter(id=>!gear.includes(id)&&!level(p,id)&&!p.engravings?.[id]&&!g.gems.gear[id]?.some(Boolean)&&['common','rare'].includes(ITEMS[id]?.rarity));
    const totalGold=junk.reduce((sum,id)=>sum+sellValue(ITEMS[id]),0);
    bulkBtn.hidden=!junk.length;
    bulkBtn.textContent='🪙 Продать лишнее ('+junk.length+') · +'+totalGold;
    bulkBtn.title='Только ненадетые белые и синие вещи без заточки, камней и гравировки';
    bulkBtn.onclick=()=>{
      let earned=0,sold=0;
      for(const id of junk){const v=sellItem(g,id);if(v){earned+=v;sold++;}}
      if(sold){
        sound.playCoinClink?.();
        g.showBanner('🪙 Продано вещей: '+sold+' · получено +'+earned+' зол.!');
        g.saveGame();g.renderInventoryUI();
      }
    };
  }
  function select(id){
    if(!id||!ITEMS[id]){detail.innerHTML='<small>Рюкзак</small><p>Выберите предмет</p>';return;}
    g.inspect=id;
    const item=ITEMS[id],worn=gear.includes(id);
    for(const b of grid.querySelectorAll('button'))b.ariaPressed=String(b.dataset.item===id);
    detail.style.setProperty('--tone',colors[item.rarity]);
    const price=sellValue(item);
    detail.innerHTML='<small>'+names[item.slot]+' · '+grade[item.rarity]+'　'+socketLine(g,id)+'</small><h3>'+item.name+(level(p,id)?' +'+level(p,id):'')+'</h3><p>'+item.desc+'</p><div>'+comparison(g,id)+'</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button data-act="main"></button>'+(!worn?'<button data-act="sell" style="background:rgba(130,82,20,0.55);border-color:rgba(255,208,102,0.55);color:#ffe49c">🪙 Продать · +'+price+'</button>':'')+'</div>';
    const action=detail.querySelector('[data-act="main"]');
    action.textContent=g.inReserve&&owned.slice(0,n).some(key=>!gear.includes(key))?'Обменять на вещь из рюкзака':worn?'◆ Вставить камни':'Надеть';
    action.onclick=()=>{
      if(worn)return jeweler(g,id);
      if(g.inReserve && owned.slice(0,n).some(key=>!gear.includes(key))){
        const choices=owned.slice(0,n).filter(key=>!gear.includes(key));
        detail.innerHTML='<small>Что отправить в запас?</small><select></select> <button>Обменять</button>';
        const menu=detail.querySelector('select');
        for(const key of choices)menu.add(new Option(ITEMS[key].name,key));
        detail.querySelector('button').onclick=()=>{
          const a=p.inventory.indexOf(id),b=p.inventory.indexOf(menu.value);
          if(a<n||b<0||b>=n||gear.includes(menu.value))return;
          [p.inventory[a],p.inventory[b]]=[p.inventory[b],p.inventory[a]];
          g.inReserve=false;g.saveGame();drawPack(g,s);
        };
        return;
      }
      g.equipItem(id);g.saveGame();g.renderInventoryUI();
    };
    const sellBtn=detail.querySelector('[data-act="sell"]');
    if(sellBtn){
      sellBtn.onclick=()=>{
        if((level(p,id)||p.engravings?.[id])&&!confirm('При продаже исчезнут заточка и гравировка. Продать предмет?'))return;
        const earned=sellItem(g,id);
        if(earned){
          sound.playCoinClink?.();
          g.showBanner('🪙 Продано «'+item.name+'» за +'+earned+' золотых!');
          g.inspect=null;
          g.saveGame();g.renderInventoryUI();
        }
      };
    }
  }
  ui.equippedSlots.replaceChildren();
  for(const [slot,label] of Object.entries(names)){
    const id=p.equipped[slot];
    if(!id){
      const empty=document.createElement('button');
      empty.disabled=true;empty.textContent='◇ '+label;
      ui.equippedSlots.append(empty);continue;
    }
    const it=ITEMS[id],b=document.createElement('button');
    b.style.setProperty('--tone',colors[it.rarity]);
    b.innerHTML=icon(it)+'<span>'+names[it.slot]+'<b>'+it.name+(level(p,id)?' +'+level(p,id):'')+'</b><i>'+socketLine(g,id)+'</i></span>';
    b.onclick=()=>jeweler(g,id);b.title=it.desc+' · Изменить камни';
    ui.equippedSlots.append(b);
  }
  grid.replaceChildren();
  for(let i=0;i<(g.inReserve?list.length:n);i++){
    const id=list[i],it=ITEMS[id],cell=document.createElement(it?'button':'span');
    grid.append(cell);
    if(!it){cell.textContent='✧';continue}
    cell.style.setProperty('--tone',colors[it.rarity]);
    cell.title=it.name;cell.dataset.item=id;
    cell.innerHTML=icon(it)+(gear.includes(id)?'<em>✓</em>':'')+'<i>'+socketLine(g,id)+'</i>';
    cell.onclick=()=>select(id);
  }
  select(list.includes(g.inspect)?g.inspect:list.find(id=>!gear.includes(id))||list[0]);
}
