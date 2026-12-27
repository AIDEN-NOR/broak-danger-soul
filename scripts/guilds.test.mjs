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
const {guilds,advance,guildEvent,validGuilds}=await import('../src/game/guilds.js');
const {DUNGEONS}=await import('../src/data/dungeons.js');
for(const first of guilds){
 const g={started:true,progress:{peaceStep:5,clearedDungeons:DUNGEONS.map(d=>d.id)},player:{pos:{},gold:0,inventory:[]},gems:{bags:0},gainXp(){},saveGame(){},getHeroStats(){},showBanner(){}};
 const rival=guilds.find(f=>f.id===first.rival);
 for(const f of [first,rival]){
  assert.ok(advance(g,f,'join'));
  assert.ok(!advance(g,f,'report'));
  for(let i=0;i<f.goal;i++)guildEvent(g,f.id);
  assert.ok(advance(g,f,'report'));
  assert.ok(!advance(g,f,'search'));
  for(const [x,z] of f.sites){g.player.pos={x,z};assert.ok(advance(g,f,'search'))}
  assert.ok(advance(g,f,'claim'));
  assert.ok(!advance(g,f,'claim'));
 }
 assert.ok(advance(g,first,'swear'));
 assert.ok(!advance(g,rival,'swear'));
 assert.equal(g.player.inventory.length,2);
 assert.equal(g.gems.bags,2);
 assert.ok(validGuilds(g.progress.guilds));
 g.progress.guilds[rival.id].rank=4;
 assert.ok(!validGuilds(g.progress.guilds));
}
console.log('✓ Все клятвы, ранги, соперники, однократная выдача реликвий');
