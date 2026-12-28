import assert from 'node:assert/strict';
import { test } from 'node:test';
import {registerHooks} from 'node:module';
registerHooks({resolve(id,ctx,next){
  if(id==='three')return next(new URL('../vendor/three/build/three.module.min.js',import.meta.url).href,ctx);
  if(id.startsWith('three/addons/'))return next(new URL('../vendor/three/examples/jsm/'+id.slice(13),import.meta.url).href,ctx);
  return next(id,ctx);
}});
const {MinimapSystem}=await import('../src/systems/minimapSystem.js');

// Exercise the real update loop with a recording canvas and a deterministic clock.
function fixture() {
  const calls = [];
  const ctx = { createRadialGradient: () => ({ addColorStop() {} }) };
  for (const op of 'drawImage clearRect save beginPath arc clip fillRect stroke moveTo lineTo restore translate rotate closePath fill fillText'.split(' ')) {
    ctx[op] = (...args) => calls.push([op, ...args]);
  }
  Object.defineProperty(ctx, 'globalAlpha', {set: alpha => calls.push(['alpha', alpha])});
  const canvas = { width: 148, height: 148, getContext: () => ctx };
  const elements = new Map([['v028-minimap-canvas', canvas]]);
  globalThis.document = {
    getElementById: id => elements.get(id), createElement: tag => tag==='canvas' ? {getContext:()=>({
      createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}
    })} : {style:{}},
    head: {appendChild() {}}, body: {appendChild: el => elements.set(el.id, el)}
  };
  const game = {started: true, player: {pos: {x: 100, z: 50}}};
  const map = new MinimapSystem(game);
  const frame = now => { calls.length = 0; map.update(now); };
  return {game, map, calls, frame};
}

test('world-space trail reprojects, fades, expires and stays bounded', () => {
  const {game, map, calls, frame} = fixture();
  frame(0);
  game.player.pos.x += 10;
  frame(200);
  assert.deepEqual(calls.find(c => c[0] === 'moveTo'), ['moveTo', 74 - 10*(70/135), 74]);
  const opacity = () => calls.find(c => c[0] === 'alpha')[1];
  const fresh = opacity();
  frame(7000);
  assert.ok(opacity() > 0 && opacity() < fresh);
  frame(15000);
  assert.equal(map.trail.length, 1);
  for (let i = 1; i <= 130; i++) {
    game.player.pos.z++;
    frame(15000 + i*100);
  }
  assert.equal(map.trail.length, 96);
  assert.equal(map.trail.at(-1).z, game.player.pos.z);
});

test('teleports, dungeon entry, dungeon replacement and exit start fresh trails', () => {
  const {game, map, frame} = fixture();
  frame(0);
  for (const change of [() => game.player.pos.x += 500, () => game.activeDungeon = {},
    () => game.activeDungeon = {}, () => game.activeDungeon = null]) {
    const now = map.trail.at(-1).time;
    game.player.pos.z += 3;
    frame(now + 100);
    assert.equal(map.trail.length, 2);
    change();
    frame(now + 200);
    assert.equal(map.trail.length, 1);
  }
});

test('Russian compass, offscreen bearing and metres; nearby route keeps its ring', () => {
  const {game, calls, frame} = fixture();
  const labels = () => calls.filter(c => c[0] === 'fillText').map(c => c[1]);
  game.routeTarget = {x: -200, z: -350};
  frame(0);
  assert.deepEqual(labels(), ['500 м', 'С', 'Ю', 'З', 'В']);
  assert.deepEqual(calls.find(c => c[0] === 'rotate'), ['rotate', Math.atan2(-400, -300)]);
  game.routeTarget = {x: 120, z: 50};
  frame(100);
  assert.ok(calls.some(([op,x,y,r]) => op === 'arc' && x > 74 && y === 74 && r === 6));
  assert.deepEqual(labels(), ['С', 'Ю', 'З', 'В']);
  game.activeDungeon = {};
  frame(200);
  assert.ok(!calls.some(([op,,,r]) => op === 'arc' && r === 6));
});
