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
const {tickTrial,hint}=await import('../src/game/trials.js');
const {Vector3,Group,Color}=await import('three');
const noop=()=>{};
const portals=DUNGEONS.map(d=>({...d,ring:{parent:{visible:true}},pos:new Vector3(d.portal.x,0,d.portal.z)}));
const overworld=[{alive:true,model:{root:new Group()}}];
const g=Object.assign(Object.create(BroakDangerSoulGame.prototype),{
  world:{dungeonPortals:portals},enemies:overworld,models:{},textures:{stone:null},scene:new Group(),
  player:{pos:new Vector3(),pagesCount:3,hp:100,maxHp:100,inventory:[],potions:0,reputation:{gold:0},equipped:{relic:'craft_dragon_armor_enchanted'},gold:0,level:36},
  progress:{peaceStep:5,shipStep:5,godGiftWings:true,defeatedDragons:['a','b','c','d'],devilTrialsDone:3,clearedDungeons:[],portals:[]},
  gems:{bags:0},stats:{},legacy:{rolls:{}},hermit:{root:new Group()},hero:{root:new Group()},spells:{clear:noop},battle:{reset:noop,hit:noop,armor:(_,n)=>n,element:noop,art:{seal:noop}},
  elapsed:0,endgameSys:{getUnlockedEnding:()=>({id:'true_ending'})},saveGame:noop,showBanner:noop,
  clearTelegraphs:noop,spawnFloatingText:noop,spawnTelegraph:noop,addResource:noop,gainXp:n=>n,
  awardBiblePages(n){this.player.pagesCount+=n},spawnBurst:noop,getHeroStats:()=>({}),
  pantheon:{interact:()=>false},order:{site:()=>null,stop:noop}
});
g.scene.fog={color:new Color()};
g.player.pos.copy(portals[11].pos);g.tryInteract();assert.ok(!g.activeDungeon,'Последняя часть пока закрыта');
g.player.pos.copy(portals[0].pos);g.tryInteract();
// Simulate restoring a save after lighting all three torches but before the last kill.
const torchRun={room:0,wave:0,puzzle:{used:[0,1,2],time:5,charge:0,done:true},
  foes:g.enemies.slice(-1).map(e=>({slot:e.slot,pos:e.pos.toArray(),hp:1}))};
g.exitDungeon(true);g.enterDungeon(portals[0],torchRun);
assert.ok(!g.activeDungeon.nodes);assert.equal(g.enemies.filter(e=>e.alive).length,1);
assert.equal(g.enemies.find(e=>e.alive).hp,1);
g.player.pos.copy(g.activeDungeon.backPortalPos);g.tryInteract();assert.equal(g.activeDungeon,null);
assert.equal(g.progress.clearedDungeons.length,0);
function defeat(e){for(let hit=0;hit<4&&e.alive;hit++)g.damageEnemy(e,e.maxHp*10,false,'melee');assert.equal(e.alive,false,e.name)}
function solve(a){
  const at=i=>g.player.pos.copy(a.nodes[i].group.position);
  const use=i=>{at(i);g.tryInteract()};
  const step=i=>{at(i);tickTrial(g,.05)};
  switch(a.puzzle.kind){
    case 'torch':case 'eggs':case 'forge':[0,1,2].forEach(use);break;
    case 'den':at(0);tickTrial(g,8);break;
    case 'steps':[0,2,1,0].forEach(step);break;
    case 'stars':[1,0,2,1].forEach(use);break;
    case 'frost':at(0);tickTrial(g,18);break;
    case 'amber':[0,2].forEach(use);break;
    case 'sun':for(let i=0;i<200&&!a.puzzle.done;i++)step(Math.floor((a.puzzle.time+.05)/4)%3);break;
    case 'pact':use(1);assert.equal(g.player.hp,70);break;
    case 'relay':use(0);tickTrial(g,8);assert.deepEqual(a.puzzle.used,[]);use(0);use(2);break;
    case 'throne':use(0);use(2);use(1);assert.equal(a.puzzle.done,false);
      g.enemies.filter(e=>e.alive).forEach(defeat);use(1);break;
    default:assert.fail('Нет маршрута для '+a.puzzle.kind);
  }
  assert.ok(a.puzzle.done, hint(a));
}
for(const d of [...portals,portals[0]]){
  g.player.pos.copy(d.pos);g.tryInteract();
  const a=g.activeDungeon;assert.equal(a.def,d);assert.equal(overworld[0].model.root.visible,false);
  g.tryInteract();assert.equal(g.activeDungeon,a,'Вход не должен сразу выводить наружу');
  const visited=new Set();
  for(let turn=0;turn<150&&!a.cleared;turn++){
    visited.add(a.roomIndex);
    assert.ok(a.barriers.every(b=>b.open===(b.roomIndex<a.roomIndex)));
    assert.equal(a.exitPortalGroup.visible,false);
    if(a.nodes&&!a.puzzle.done){solve(a);continue}
    const enemy=g.enemies.find(e=>e.alive);assert.ok(enemy,`${d.shortName}: ${hint(a)}`);defeat(enemy);
  }
  assert.equal(visited.size,a.rooms.length);assert.ok(a.cleared && a.exitPortalGroup.visible);
  g.player.pos.copy(a.exitPortalPos);g.tryInteract();assert.equal(g.activeDungeon,null);
  assert.equal(g.enemies,overworld);assert.ok(overworld[0].model.root.visible);
  assert.equal(g.player.pos.z,d.portal.z+8);
  console.log('✓',d.shortName,`(${visited.size})`);
}
assert.equal(g.progress.clearedDungeons.length,12);assert.ok(g.gems.bags>=12);
assert.equal(g.progress.dungeonMinibosses.length,24);assert.equal(g.player.pagesCount,50);
assert.equal(g.progress.devilPartsDefeated,3);assert.ok(g.player.hasBibleCover);
