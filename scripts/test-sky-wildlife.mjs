// Run with Node 22.15+; resolve the browser import map locally.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
const vendor = new URL('../vendor/three/build/three.module.min.js', import.meta.url);
registerHooks({resolve(id, ctx, next) { return next(id === 'three' ? vendor.href : id, ctx); }});
const T = await import('three');
const { AtmosphereSystem } = await import('../src/systems/atmosphereSystem.js');
const { CONTINENTS } = await import('../src/data/continents.js');

const game = {scene:new T.Scene(), player:{pos:new T.Vector3()}, started:false};
const atmosphere = new AtmosphereSystem(game), wildlife = atmosphere.skyWildlife;
const meshes = wildlife.flocks.map(f => f.mesh);
const resources = meshes.map(m => [m.geometry,m.geometry.attributes.position,m.geometry.attributes.position.array,m.material]);
const visible = () => meshes.filter(m => m.visible);
assert.deepEqual(visible(),[]);
atmosphere.update(.01,0);
assert.deepEqual(visible(),[]);
game.started = true;
const p = game.player.pos, v = new T.Vector3();
const colors = new Set(), silhouettes = new Set();
for (const c of Object.values(CONTINENTS)) {
  p.set(c.dock.x,c.baseY+1,c.dock.z);
  atmosphere.update(0,0);
  assert.equal(visible().length,1);
  const [m] = visible(), f = wildlife.active, a = m.geometry.attributes.position;
  assert.equal(m.parent,game.scene);
  assert(m.isMesh && m.material.fog && m.material.depthTest);
  colors.add(m.material.color.getHex());
  const stride = a.count / (2*f.s.count);
  const point = (bird,k) => v.fromBufferAttribute(a,bird*stride+k).add(m.position).clone();
  // Distances on the rigid dorsal ridge, independent of heading and bank.
  silhouettes.add(point(0,0).distanceTo(point(0,1)).toFixed(2));
  if (c.id==='ice') {
    const center = j => point(j,2).lerp(point(j,3),.5);
    const lead = center(0), heading = point(0,1).sub(lead).setY(0).normalize();
    const right = new T.Vector3(heading.z,0,-heading.x);
    for (let j=1;j<7;j++) {
      const offset = center(j).sub(lead), rank = Math.ceil(j/2);
      assert(Math.abs(offset.dot(heading)+2.7*rank)<.02);
      assert(Math.abs(offset.dot(right)-(j%2?-1:1)*3*rank)<.02);
    }
  }
  if (c.id==='sky') assert(point(0,0).distanceTo(point(0,4))>3,'long manta tail');
  let min = Infinity, max = -Infinity, wingMin = Infinity, wingMax = -Infinity;
  const axis = new T.Vector3(c.castle.x-c.dock.x,0,c.castle.z-c.dock.z), len = axis.length();
  axis.normalize();
  for (let n=0;n<400;n++) {
    wildlife.update(.25);
    const dockBird = point(0,0), migrant = point(f.s.count,0);
    assert(dockBird.distanceTo(p)<43,'short circuit remains visible through regional fog');
    assert(dockBird.y>c.baseY+8 && migrant.y>c.baseY+15);
    const leg = migrant.sub(p).dot(axis)/len;
    min = Math.min(min,leg); max = Math.max(max,leg);
    const wing = point(0,8).y-dockBird.y;
    wingMin = Math.min(wingMin,wing); wingMax = Math.max(wingMax,wing);
    assert(a.array.every(Number.isFinite));
  }
  assert(min<.19 && max>.84,'migration traverses dock to castle and back');
  assert(wingMax-wingMin>.65,'wingtip moves relative to body');
}
assert.equal(colors.size,5); assert.equal(silhouettes.size,5);

// Compare the rendered lead bird on synchronized routes, with only proximity changed.
const controlGame = {scene:new T.Scene(),started:true,player:{pos:new T.Vector3()}};
const { SkyWildlife } = await import('../src/world/skyWildlife.js');
const control = new SkyWildlife(controlGame);
const c = CONTINENTS.rus;
p.set(c.cx,c.baseY,c.cz); controlGame.player.pos.copy(p);
wildlife.update(0); control.update(0);
const flock = wildlife.active, ref = control.active;
control.update(flock.time); // catch up while far from both circuits
const lead = f => new T.Vector3().fromBufferAttribute(f.position,0).add(f.mesh.position);
assert(lead(flock).distanceTo(lead(ref))<.001);
for (let i=0;i<60;i++) {
  p.copy(lead(ref)); wildlife.update(1/60); control.update(1/60);
}
assert(lead(flock).y-lead(ref).y>8);
p.copy(controlGame.player.pos);
const startled = lead(flock).distanceTo(lead(ref));
wildlife.update(1/60); control.update(1/60);
const recovering = lead(flock).distanceTo(lead(ref));
assert(recovering<startled && recovering>.95*startled,'no snap back');
for (let i=0;i<600;i++) { wildlife.update(1/60); control.update(1/60); }
assert(lead(flock).distanceTo(lead(ref))<.005);

game.activeDungeon = {id:'test'};
const version = flock.position.version;
atmosphere.update(.016,1);
assert.deepEqual(visible(),[]); assert.equal(flock.position.version,version);
game.activeDungeon = null;
atmosphere.update(.016,2); assert.deepEqual(visible(),[flock.mesh]);
p.set(400,0,500); atmosphere.update(.016,3); assert.deepEqual(visible(),[]);
meshes.forEach((m,i) => {
  assert.equal(wildlife.flocks[i].mesh,m);
  [m.geometry,m.geometry.attributes.position,m.geometry.attributes.position.array,m.material]
    .forEach((value,k) => assert.equal(value,resources[i][k]));
});
console.log('Sky wildlife: five regional routes, silhouettes, motion, recovery, suppression and pooling passed.');
