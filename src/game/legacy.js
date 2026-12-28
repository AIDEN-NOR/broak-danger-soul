import {ITEMS} from '../data/gameData.js';

export const slots={weapon:'Оружие',stigma:'Амулет',relic:'Доспех',helm:'Шлем',shoulder:'Наплечники',hand:'Перчатки',legs:'Поножи',feet:'Сапоги',book:'Гримуар',cape:'Плащ',left:'Левое кольцо',right:'Правое кольцо'};
export const sets=['Заря','Вьюга'];
export const parts=Object.keys(slots).slice(3);
export const key=(set,slot)=>'rune_'+set+'_'+slot;
export function restore(g,data={}){
  const a=g.legacy={rolls:{},path:[],pet:0,bond:0,town:[],stock:0,time:0,wins:0,...data};
  for(const [i,set] of sets.entries())for(const slot of parts){
    const id=key(i,slot),v=a.rolls[id]||0;
    const stats=i?{maxHp:10+v*3,damage:1}:{damage:2+v,maxHp:5};
    ITEMS[id]={id,slot,icon:i?'❄':'☀',visual:slot==='left'||slot==='right'||slot==='book'?'stigma':'relic',
      name:slots[slot]+' · '+set,rarity:v===3?'legendary':v===2?'epic':'rare',stats,
      desc:'+'+stats.damage+' урон · +'+stats.maxHp+' HP. '+(i?'3 вещи +60 HP · 6 дают +5% защиты':'3 вещи +10 урона · 6 дают +6% крита')};
  }
}
export function drop(g,e){
  if(e.summon||e.revived)return;
  const chance=e.isBoss||e.isDragon?.45:e.isElite?.14:.015;
  if(Math.random()>=chance)return;
  const a=g.legacy,ids=sets.flatMap((_,i)=>parts.map(slot=>key(i,slot))).filter(id=>!g.player.inventory.includes(id));
  if(!ids.length){if(e.isBoss)g.gems.bags++;return}
  const id=ids[Math.floor(Math.random()*ids.length)];
  // Weighted rarity: orange (legendary = 3) is genuinely rare (3% mobs/elites, 12% bosses)
  const r=Math.random();
  const isBoss=Boolean(e.isBoss||e.isDragon);
  a.rolls[id]=isBoss?(r<.12?3:r<.45?2:1):(r<.03?3:r<.20?2:1);
  restore(g,a);
  g.player.inventory.push(id);
  g.spawnFloatingText(e.pos.clone().addScalar(1),ITEMS[id].name+' [I]','crit');
}
export function bonuses(g){
  const a=g.legacy,has=i=>Number(!!a?.path.includes(i));
  const [sun,ice]=sets.map((_,i)=>Object.values(g.player.equipped).filter(id=>id?.startsWith('rune_'+i+'_')).length);
  return {damage:6*has(0)+(sun>=3?10:0)+(a?.pet===1?4:0),hp:40*has(3)+(ice>=3?60:0)+(a?.pet===2?30:0),
    crit:.04*has(1)+(sun>=6?.06:0),armor:.03*has(4)+(ice>=6?.05:0),boss:.12*has(2),life:.035*has(5)};
}
