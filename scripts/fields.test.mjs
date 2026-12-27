import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {Vector3,Box3,Scene} from '../vendor/three/build/three.module.min.js';
registerHooks({resolve(id,ctx,next){
  return next(id==='three'?new URL('../vendor/three/build/three.module.min.js',import.meta.url).href:id,ctx);
}});
const {Fields}=await import('../src/game/fields.js');
function setup(){
  const grass=new Float32Array(16*6);
  for(let i=0;i<6;i++)grass.set([i*2.7,0,-5],16*i+12);
  const g={started:true,keys:{},camYaw:0,scene:new Scene(),hero:{root:{position:new Vector3()},playAnim(){}},
    player:{pos:new Vector3(),mana:100,level:1},enemies:[],getGroundY:(x,z)=>z<-10?-6:0,
    world:{river:new Box3(new Vector3(3,0,-3),new Vector3(9,1,-1)),pond:{position:new Vector3(40,1,40)},
      grassInst:{count:6,instanceMatrix:{array:grass}}},
    showBanner(){},spawnShockwave(){},spawnLightningBolt(){},damageEnemy(e,d){e.hp-=d},
    battle:{art:{reaction(){}}}};
  return {g,f:new Fields(g)};
}
test('Bridge supports a crossing but keeps save point on shore',()=>{
  const {g,f}=setup();
  f.cast(true);
  assert.equal(g.player.mana,88);
  assert.ok(f.floor(0,-15)>-1.8);
  g.player.pos.z=-15;
  assert.equal(f.savePosition().z,0);
  f.update(13);
  assert.equal(g.player.pos.z,0);
  assert.equal(f.floor(0,-15),undefined);
});
test('River rejects fire, admits ice and conducts electricity',()=>{
  const {g,f}=setup();
  const e={alive:true,hp:100,pos:new Vector3(5,0,-2)};
  g.enemies=[e];
  g.player.pos.x=5;
  assert.equal(f.ignite(e.pos),false);
  f.cast(true);
  assert.ok(f.floor(5,-2)>1);
  f.impact('lightning',e.pos);
  assert.equal(e.hp,80);
  assert.ok(e.stunTimer>0);
});
test('Grass spreads, wind consumes flames and water puts the vortex out',()=>{
  const {g,f}=setup();
  f.cast(false);
  f.update(.9);
  assert.ok(f.fires.length>1);
  const e={alive:true,hp:100,pos:new Vector3(0,0,-5)};
  g.enemies=[e];
  f.impact('air',g.player.pos,6.5);
  assert.ok(f.vortex);
  f.update(.1);
  assert.ok(e.hp<100);
  f.impact('water',e.pos,8);
  assert.equal(f.vortex,null);
  assert.equal(f.fires.length,0);
  f.impact('lightning',e.pos);
  assert.equal(f.wet.has(e),false);
  const hp=e.hp;
  f.impact('lightning',e.pos);
  assert.equal(e.hp,hp);
});
