import {DUNGEONS} from '../data/dungeons.js';
import {ITEMS} from '../data/gameData.js';

export const modes={
  easy:{label:'Сюжет',enemyDmg:.65,enemyHp:.75,reward:1,marks:1,drop:.05},
  normal:{label:'Обычная',enemyDmg:1,enemyHp:1,reward:1,marks:1,drop:.10},
  heroic:{label:'Героическая',enemyDmg:1.2,enemyHp:1.22,reward:1.25,marks:2,drop:.18},
  nightmare:{label:'Кошмар',enemyDmg:1.45,enemyHp:1.45,reward:1.5,marks:3,drop:.28}
};
export const difficulty=id=>Object.hasOwn(modes,id)?modes[id]:modes.normal;
const count=(n,max=1e7)=>Number.isSafeInteger(n)&&n>=0?Math.min(n,max):0;
export function workshop(p){return p.workshop??={levels:{},heritage:{},marks:{},owned:[],active:0,ownedLooks:[],look:{}}}
export function loadWorkshop(p,d){
  const w=workshop(p),v=d.workshop;
  for(const id of p.inventory){
    if(!Object.hasOwn(ITEMS,id))continue;
    const slot=ITEMS[id].slot;
    const old=!v&&p.equipped[slot]===id?count(d.enhancements?.[slot],10):0;
    w.levels[id]=old||count(v?.levels?.[id],15);
    // Preserve the original 12% steps already purchased, including after reload.
    w.heritage[id]=Math.min(w.levels[id],old||count(v?.heritage?.[id],10));
  }
  for(const {index} of DUNGEONS){
    w.marks[index]=count(v?.marks?.[index]);
    if(Array.isArray(v?.owned)&&v.owned.includes(index))w.owned.push(index);
  }
  w.active=w.owned.includes(v?.active)?v.active:0;
  if(Array.isArray(v?.ownedLooks))w.ownedLooks=[...new Set(v.ownedLooks.filter(id=>typeof id==='string'&&/^(pet|wings)_[a-z0-9_]+$/.test(id)))];
  for(const k of ['pets','wings'])if(w.ownedLooks.includes(v?.look?.[k]))w.look[k]=v.look[k];
}
export function level(p,id){return p.workshop?.levels[id]||0}
export function boost(p,id,n=level(p,id)){
  return 5*n+(n===15?5:0)+7*(p.workshop?.heritage[id]||0);
}
export function multiplier(p,id){
  return (1+boost(p,id)/100)*(id.startsWith('craft_')?1+((p.craftingLevel||1)-1)*.05:1);
}
export function gearValue(p,id,stat){
  if(!id)return 0;
  const item=ITEMS[id],value=(item.stats?.[stat]||0)*multiplier(p,id);
  if(stat==='damage')return Math.round(value)+(item.slot==='weapon'?level(p,id):0);
  if(stat==='maxHp')return Math.round(value)+(item.slot!=='weapon'?level(p,id)*2:0);
  return value;
}
export function quote(p,id){
  const n=level(p,id);
  const gold=35+n*28+6*n*n,shards=1+Math.floor(n/3),ore=1+Math.floor(n/5);
  const ingots=n>=10?1:0;
  const price=gold+' зол. · '+shards+' оск. · '+ore+' руды'+(ingots?' · 1 слиток':'');
  const lock=n>=15?'Максимум':!ITEMS[id]?.stats||!p.inventory.includes(id)||p.equipped[ITEMS[id].slot]!==id?'Наденьте предмет':
    !(p.gold>=gold)?'Нужно золото':!(p.shards>=shards)?'Нужны осколки':
    !(p.resources.iron_ore>=ore)?'Нужна руда':ingots&&!(p.resources.gold_ingot>=ingots)?'Нужен слиток':'';
  return {n,gold,shards,ore,ingots,price,lock};
}
// Record just the edited fields, keeping references used by the inventory and combat systems.
export function transact(g,change){
  if(g.player.dead||g.airshipFlight||g.platformPaused)return false;
  const undo=[];
  const set=(obj,k,v)=>{
    const had=Object.hasOwn(obj,k),old=obj[k];
    undo.push(()=>{if(had)obj[k]=old;else delete obj[k]});
    obj[k]=v;
  };
  try{change(set);if(g.saveGame())return true}catch(e){console.warn(e)}
  for(const revert of undo.reverse())revert();
  return false;
}
export function forge(g,id,expected){
  const p=g.player,q=quote(p,id);
  if(q.lock||q.n!==expected)return false;
  return transact(g,set=>{
    set(p,'gold',p.gold-q.gold);set(p,'shards',p.shards-q.shards);
    set(p.resources,'iron_ore',p.resources.iron_ore-q.ore);
    if(q.ingots)set(p.resources,'gold_ingot',p.resources.gold_ingot-q.ingots);
    set(workshop(p).levels,id,q.n+1);
  });
}

// Power estimates effective health and the average output of a mixed melee/spell rotation.
export function power(p,s){
  const magic=(32+s.magicPower)*(1+s.magicCrit*.45)*(1+(s.precision||0))*(.75+.25*s.magicAccuracy);
  const melee=(18+s.bonusDamage)*(1+s.crit*.45);
  const offense=(magic+melee)*(1+.075*(p.level-1))*s.damageMult*(1+.35*(s.bossDamageMult-1))*(1+.4*s.cdr);
  const sustain=s.maxHp/(1-s.defense)*(1+Math.min(.4,s.lifesteal))+(p.maxMana-100)*.6+s.potionPower*.25;
  return Math.round(3*Math.sqrt(offense*sustain));
}

export const stones=[
  ['Перо дознавателя','+12 к силе магии'],
  ['Клык Скалозуба','+5% вампиризма'],
  ['Жемчужина прилива','+60 MP'],
  ['Сердце горна','+8 п. п. защиты'],
  ['Зеркало мага','−10% времени восстановления'],
  ['Ледяная корона','+160 HP'],
  ['Глаз дракона','+18% базового урона по боссам'],
  ['Нить сумерек','+10 п. п. магического крита'],
  ['Солнечная искра','+35% к лечению зельем'],
  ['Уголь ярости','+25 к урону и силе магии'],
  ['Парус бездны','+1,8 к скорости'],
  ['Последний росчерк','+12% урона, −10 п. п. защиты']
];
export function bossLoot(g,a,random=Math.random){
  if(a.lootGiven)return;
  a.lootGiven=true;
  const w=workshop(g.player),i=a.def.index,m=difficulty(a.mode);
  const found=!w.owned.includes(i)&&random()<m.drop;
  w.marks[i]=(w.marks[i]||0)+m.marks;
  if(found)w.owned.push(i);
  if(m.marks>1)g.gems.bags+=m.marks-1;
  g.spawnFloatingText(g.player.pos.clone().addScalar(1.7),
    (found?stones[i-1][0]+' · ':'')+'+'+m.marks+' зн. · Кошелёк','crit');
}
export const offers=[
  ['field','Дорожный запас','2 зелья здоровья и эликсир маны',72],
  ['bag','Мешочек ювелира','3 разных камня I ранга',320],
  ['ore','Набор кузнеца','3 железной руды и осколок заточки',169],
  ['hp','Рубин','+35 HP',155],['mp','Сапфир','+15 MP',155],
  ['crit','Аметист','+3 п. п. магического крита',155],['magic','Янтарь','+6 силы магии',155],
  ['aim','Топаз','+4 п. п. точности и +3% урона магии',155],['armor','Малахит','+2 п. п. защиты',155]
];
export function buy(g,id){
  const o=offers.find(v=>v[0]===id),p=g.player;
  if(!o||!(p.gold>=o[3]))return false;
  return transact(g,set=>{
    set(p,'gold',p.gold-o[3]);
    if(id==='field'){set(p,'potions',p.potions+2);set(p,'manaPotions',p.manaPotions+1)}
    else if(id==='bag')set(g.gems,'bags',g.gems.bags+1);
    else if(id==='ore'){set(p.resources,'iron_ore',p.resources.iron_ore+3);set(p,'shards',p.shards+1)}
    else set(g.gems.stock,id,(g.gems.stock[id]||0)+1);
  });
}
export function attune(g,i){
  const w=workshop(g.player);
  if(!Number.isInteger(i)||i<1||i>stones.length)return false;
  const owned=w.owned.includes(i);
  if(!owned&&!(w.marks[i]>=5))return false;
  return transact(g,set=>{
    if(!owned){
      set(w.marks,i,w.marks[i]-5);
      set(w,'owned',[...w.owned,i]);
    }
    set(w,'active',w.active===i?0:i);
  });
}
export function redeem(g,i){
  const w=workshop(g.player);
  if(!w.owned.includes(i)||!(w.marks[i]>=2))return false;
  return transact(g,set=>{
    set(w.marks,i,w.marks[i]-2);
    set(g.gems,'bags',g.gems.bags+1);
  });
}
