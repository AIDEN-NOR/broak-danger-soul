import assert from 'node:assert/strict';
import {book,calendar,claim,targets,contract,trophy,weeklyAttack} from '../src/game/almanac.js';
import {DUNGEONS} from '../src/data/dungeons.js';
const monday=Date.UTC(2026,11,28),{day,week}=calendar(monday);
assert.equal(calendar(monday-1).week+1,week);
assert.equal(calendar(monday-1).day+1,day);
assert.equal(new Set([...targets(week),...targets(week+1),...targets(week+2)]).size,9);
const g={player:{gold:10,shards:0,pos:{clone(){},x:0,z:0}},stats:{},gems:{bags:0},
  progress:{clearedDungeons:DUNGEONS.slice(0,3).map(d=>d.id)},saveGame:()=>false,spawnFloatingText(){}};
assert.equal(claim(g,null,day),false);
assert.equal(g.player.gold,10);
g.saveGame=()=>true;
assert(claim(g,null,day));
assert(!claim(g,null,day));
assert(!claim(g,null,day-1));
for(let i=2;i<=7;i++)assert(claim(g,null,day+i));
assert.equal(g.gems.bags,3);
assert(claim(g,0));
assert(!claim(g,0));
assert(!claim(g,1));
assert.equal(g.gems.bags,4);
const strikes=[];
g.spawnTelegraph=(...args)=>strikes.push(args);
for(const def of targets(week)){
  assert.equal(contract(g,def,week),null);
  book(g).orders[def.id]=week;
  const ad=g.activeDungeon={def:{...def},hunt:week};
  assert.equal(contract(g,ad.def,week),week);
  assert.equal(contract(g,ad.def,week+1),null);
  weeklyAttack(g,{damage:20,pos:{x:1,z:0,distanceTo:()=>1}},7);
  trophy(g,ad);trophy(g,ad);
  assert.equal(contract(g,def,week),null);
}
assert.equal(g.gems.bags,10);
assert.equal(strikes.length,9);
console.log('Calendar, rollback, sets, three weekly attacks and unique rewards OK');
