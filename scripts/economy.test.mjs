#!/usr/bin/env node
// Headless integration run. Resolve the same local Three modules as index.html.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
const root=new URL('../',import.meta.url);
const html=readFileSync(new URL('index.html',root),'utf8');
const {imports}=JSON.parse(html.match(/<script type="importmap">(.*?)<\/script>/s)[1]);
registerHooks({resolve(id,ctx,next){
  if(imports[id]) return next(new URL(imports[id],root).href,ctx);
  if(id.startsWith('three/addons/')) return next(new URL(imports['three/addons/']+id.slice(13),root).href,ctx);
  return next(id,ctx);
}});
const {BroakDangerSoulGame}=await import('../src/game/game.js');
const {DUNGEONS}=await import('../src/data/dungeons.js');
const {Vector3}=await import('three');
const {loadGems}=await import('../src/game/gems.js');
const {purchase}=await import('../src/game/wardrobe.js');
const {buy,forge,attune,redeem,bossLoot,loadWorkshop,boost,level,workshop,power,difficulty}=await import('../src/game/economy.js');
const p={pos:new Vector3(),level:1,baseMaxHp:140,hp:160,mana:100,pagesCount:0,
  gold:50000,shards:100,resources:{iron_ore:100,gold_ingot:10},talents:{},
  inventory:['temple_staff','dawn_blade','birch_amulet','novice_robe'],
  equipped:{weapon:'temple_staff',stigma:'birch_amulet',relic:'novice_robe'}};
const g=Object.assign(Object.create(BroakDangerSoulGame.prototype),{
  player:p,progress:{},saveGame:()=>false,spawnFloatingText(){}
});
loadGems(g);
loadWorkshop(p,{});
const snapshot=()=>JSON.stringify([p,g.gems]);
const before=snapshot();
assert(!forge(g,'temple_staff',0));
assert(!buy(g,'bag'));
assert(!purchase(g,{category:'pets',id:'pet_baby_dragon',priceDemo:1900}));
assert.equal(snapshot(),before);
g.saveGame=()=>true;
assert(!buy(g,'unknown'));
const base=g.getHeroStats();
for(let i=0;i<15;i++){
  const prev=g.getHeroStats().bonusDamage;
  assert(forge(g,'temple_staff',i));
  assert(!forge(g,'temple_staff',i));
  assert(g.getHeroStats().bonusDamage>prev);
}
assert(!forge(g,'temple_staff',15));
assert.equal(boost(p,'temple_staff'),80);
p.equipped.weapon='dawn_blade';
assert.equal(level(p,p.equipped.weapon),0);
const oldPlayer={equipped:{weapon:'temple_staff'},inventory:p.inventory};
loadWorkshop(oldPlayer,{enhancements:{weapon:10}});
assert.equal(boost(oldPlayer,'temple_staff'),120);
assert.equal(level(oldPlayer,'dawn_blade'),0);
const pet={category:'pets',id:'pet_baby_dragon',priceDemo:1900};
assert(purchase(g,pet));assert(!purchase(g,pet));
for(const d of DUNGEONS){
  const run={def:d,mode:'normal'};
  bossLoot(g,run,()=>1);bossLoot(g,run,()=>1);
  assert.equal(p.workshop.marks[d.index],1);
  assert(!attune(g,d.index));
  for(let n=0;n<4;n++)bossLoot(g,{def:d,mode:'normal'},()=>1);
  assert(attune(g,d.index));
  const stats=g.getHeroStats();
  assert(Number.isFinite(power(p,stats)));
  assert.equal(p.workshop.marks[d.index],0);
  bossLoot(g,{def:d,mode:'heroic'},()=>1);
  assert(redeem(g,d.index));assert(!redeem(g,d.index));
}
assert.equal(workshop(p).owned.length,12);
assert.equal(difficulty('nightmare').reward,1.5);
assert.equal(difficulty('missing').reward,1);
const loaded={inventory:p.inventory,equipped:p.equipped};
loadWorkshop(loaded,JSON.parse(JSON.stringify(p)));
assert.equal(loaded.workshop.active,12);
assert.equal(loaded.workshop.look.pets,pet.id);
assert.equal(level(loaded,'temple_staff'),15);
const expected=s=>(32+s.magicPower)*(.75+.25*s.magicAccuracy)*(1+s.precision)*(1+.45*s.magicCrit);
p.equipped.weapon='dawn_blade';
const bare=g.getHeroStats();
g.gems.gear.dawn_blade=['aim','aim','aim'];
const set=g.getHeroStats();
assert.equal(set.magicAccuracy,1);
assert(expected(set)/expected(bare)>1.12);
console.log('Forge, rollback, migration, all 12 stones, duplicate protection and cosmetics OK');
console.log('Base power',power(p,base),'3 topaz expected spell gain',Math.round((expected(set)/expected(bare)-1)*1000)/10+'%');
const {weeklyAttack}=await import('../src/game/almanac.js');
const hits=new Set();
g.spawnTelegraph=(x,z,r,d,t,label)=>hits.add(label);
g.showBanner=()=>{};
g.activeDungeon={mode:'heroic',def:DUNGEONS[0]};
const e={pos:new Vector3(1,0,0),damage:35,hp:51,maxHp:100};
weeklyAttack(g,e,12);assert.equal(hits.size,0);
e.hp=50;weeklyAttack(g,e,3);assert.equal(hits.size,1);
g.activeDungeon.mode='nightmare';
for(let n=0;n<3;n++)weeklyAttack(g,e,11);
assert.equal(hits.size,3);
