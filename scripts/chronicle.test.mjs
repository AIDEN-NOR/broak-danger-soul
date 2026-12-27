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
const {mastery,awardMastery,applyStyle,tale}=await import('../src/game/chronicle.js');
const {nextLevel}=await import('../src/game/progression.js');
const {QuestChainSystem}=await import('../src/systems/questChainSystem.js');
const {DUNGEONS}=await import('../src/data/dungeons.js');
const {Vector3}=await import('three');
const g={player:{level:32,pos:new Vector3(254,1,62),mana:0,maxMana:100,skillCooldowns:[1,2,3,4]},
 progress:{clearedDungeons:[]},legacy:{styles:{0:0,1:0,2:0,3:1}},spawnFloatingText(){}};
const q=Object.assign(Object.create(QuestChainSystem.prototype),{game:g,counters:{},claimed:new Set()});
q.recordEvent('regionalKills');
assert.equal(q.getStatValue('goldKills'),0);
g.activeDungeon={def:DUNGEONS[3]};
q.recordEvent('regionalKills');
assert.equal(q.getStatValue('iceKills'),1);
assert.equal(tale(g).target.x,52);
g.progress.letterRead=true;
assert.equal(tale(g).target.x,DUNGEONS[2].portal.x);
g.progress.clearedDungeons.push(DUNGEONS[2].id);
assert.equal(tale(g).target.x,52);
for(const def of DUNGEONS){
  const ad={def,feats:{chain:0,guard:0,moves:[],clean:0}};
  const [,score,goal]=mastery(ad);
  assert.ok(score<goal);
  awardMastery(g,ad);assert.equal(g.progress.inks||0,def.index-1);
  ad.feats={chain:20,guard:4,moves:[1,2,3,4,5],clean:4};
  awardMastery(g,ad);awardMastery(g,ad);
  assert.equal(g.progress.inks,def.index);
}
applyStyle(g,{strike:5});assert.equal(g.player.mana,20);
applyStyle(g,{type:'chain_aoe'});assert.equal(g.player.lightChainTimer,4);
applyStyle(g,{type:'ultimate'});assert.equal(g.player.fireChainTimer,5);
for(let i=2;i<=36;i++)assert.ok(nextLevel(i)>nextLevel(i-1));
console.log('✓ Письма, регионы, мастерство, приёмы, уровни');
