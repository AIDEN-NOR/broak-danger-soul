import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from '../vendor/three/build/three.module.min.js';
import {knockback,advancePush,react,advanceStatus,resetReactions} from '../src/game/reactions.js';

function setup(){
  const g={player:{pos:new Vector3()},world:{colliders:[]},getGroundY:()=>0};
  const e={alive:true,hp:100,pos:new Vector3(1,0,0),model:{root:{position:new Vector3(),rotation:{y:0}}}};
  return {g,e};
}
test('Knockback covers the same distance at 30, 60 and 144 fps',()=>{
  for(const fps of [30,60,144]){
    const {g,e}=setup();
    knockback(g,e,3);
    for(let i=0;i<fps;i++)advancePush(g,e,1/fps);
    assert.ok(Math.abs(e.pos.x-4)<1e-6);
    assert.equal(e.impulse,null);
  }
});
test('A long frame cannot skip a world collider or room boundary',()=>{
  for(const dungeon of [false,true]){
    const {g,e}=setup();
    if(dungeon)g.activeDungeon={rooms:[{w:6,l:8,z:0}],roomIndex:0};
    else g.world.colliders.push({x:2.6,z:0,r:.2});
    knockback(g,e,3);
    advancePush(g,e,.4);
    assert.ok(e.pos.x<=2&&e.pos.x>1.8);
    assert.equal(e.impulse,null);
  }
});
test('Repeated fire refreshes instead of stacking. Frost cancels burn and expires.',()=>{
  const {g,e}=setup();
  let total=0;
  g.damageEnemy=(_,d)=>total+=d;
  react(g,e,'fire',50,false);
  advanceStatus(g,e,.5);
  react(g,e,'fire',50,false);
  advanceStatus(g,e,.2);
  assert.equal(total,4);
  advanceStatus(g,e,2);
  assert.equal(total,12);
  react(g,e,'fire',50,false);
  react(g,e,'ice',10,false);
  assert.ok(e.frost>0);
  advanceStatus(g,e,1.2);
  assert.equal(e.frost,0);
  assert.equal(total,12);
  react(g,e,'ice',10,false);
  assert.equal(e.frost,0);
  resetReactions(e);
  assert.equal(e.frostLock,0);
});
test('Bosses and dragons resist forced movement, freezing and burning',()=>{
  for(const flag of ['isBoss','isDragon']){
    const {g,e}=setup();
    e[flag]=true;
    knockback(g,e,3);
    react(g,e,'fire',50,true);
    react(g,e,'ice',50,true);
    assert.ok(!e.impulse&&!e.frost&&!e.burn);
  }
});
