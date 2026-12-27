// Each item has a selling price for the player below its cheapest purchase price.
export const traders={
  savva:{name:'Торговец Савва',region:'rus',goods:{potions:25,manaPotions:22,herbs:7,honey:12,meat:9,iron_ore:15},gear:['guard_mantle']},
  blacksmith:{name:'Кузнец Добрыня',region:'rus',forge:true,goods:{potions:30,manaPotions:25,iron_ore:10,herbs:10,honey:16,gold_ingot:105},gear:['dawn_blade','perun_seal','guard_mantle']},
  iceSmith:{name:'Ледяной Кузнец Бьёрн',region:'ice',forge:true,goods:{potions:36,manaPotions:28,potion_antiburn:70,frost_crystal:32,iron_ore:13,meat:12,honey:17,herbs:11},gear:['ice_mail','vityaz_axe','nav_cloak']},
  goldSmith:{name:'Золотой Мастер Мирослав',region:'gold',forge:true,goods:{potions:35,manaPotions:30,potion_antiburn:95,gold_ingot:48,iron_ore:16,frost_crystal:64,honey:14,herbs:12},gear:['gold_aegis','archangel_grimoire']},
  wanderer:{name:'Странствующий Торговец Редкостями',region:'rus',goods:{potions:30,manaPotions:25,potion_antiburn:80,gold_ingot:68,frost_crystal:48,shards:125},gear:['archangel_shard']}
};
export const gearRules={
  guard_mantle:[120,2,0],dawn_blade:[140,3,0],perun_seal:[160,4,0],
  vityaz_axe:[390,10,0],nav_cloak:[440,12,0],ice_mail:[560,13,25],
  gold_aegis:[1350,22,75],archangel_grimoire:[1750,25,100],archangel_shard:[1150,18,75]
};
export const limits={potions:8,manaPotions:6,potion_antiburn:3,frost_crystal:4,gold_ingot:4,shards:2,herbs:15,meat:10,honey:8,iron_ore:12};
export function discount(p,t){
  return Math.floor(Math.min(100,p.reputation[t.region]||0)/25)*3;
}
export function stock(g,key,id){
  const sold=g.progress.purchases?.[key]?.[id];
  return Math.max(0,limits[id]-(Number.isSafeInteger(sold)&&sold>0?sold:0));
}
export function restock(g,previous,hour){
  if(previous<6 && hour>=6){
    g.progress.purchases={};g.life?.dawn();
    if(g.started)g.saveGame();
  }
}
export function gearOffer(g,key,id){
  const t=traders[key],p=g.player;
  if(!t?.gear.includes(id))return null;
  const [base,lvl,rep]=gearRules[id];
  const price=Math.ceil(base*(100-discount(p,t))/100);
  const reason=p.inventory.includes(id)?'Уже в рюкзаке':p.level<lvl?'Нужен уровень '+lvl:
    (p.reputation[t.region]||0)<rep?'Нужна репутация '+rep+' из 100':p.gold<price?'Недостаточно золота':'';
  return {price,reason};
}
