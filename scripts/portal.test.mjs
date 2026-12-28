import assert from 'node:assert/strict';
import {connect,gameReady,gameplay,dungeonBreak} from '../src/game/portal.js';
import {queue,flush,synchronize} from '../src/game/cloud.js';
import {sound} from '../src/engine/audio.js';

const events={},calls=[],db={},cache=new Map();
let video,full,choice;
const player={getData:async()=>structuredClone(db),setData:async patch=>Object.assign(db,patch)};
const sdk={
  environment:{i18n:{lang:'ru'}},getPlayer:async()=>player,
  on(name,callback){events[name]=callback},
  adv:{
    showRewardedVideo({callbacks}){video=callbacks},
    showFullscreenAdv({callbacks}){full=callbacks}
  },
  features:{
    LoadingAPI:{ready(){calls.push('ready')}},
    GameplayAPI:{start(){calls.push('start')},stop(){calls.push('stop')}}
  }
};
globalThis.window={addEventListener(){},YaGames:{init:async()=>sdk}};
globalThis.document={
  documentElement:{},getElementById:()=>true,addEventListener(){},querySelectorAll:()=>[],
  body:{append(){}},createElement:()=>({
    children:[],append(b){this.children.push(b)},close(){},remove(){},
    showModal(){this.children[choice].onclick()}
  })
};
globalThis.localStorage={
 getItem:k=>cache.get(k)??null,setItem:(k,v)=>cache.set(k,v)
};
const g={player:{},clock:{getDelta(){}},stats:{playSeconds:2000}};
assert.equal(await connect(g),player);
gameReady();gameReady();gameplay(true);gameplay(true);
assert.deepEqual(calls,['ready','start']);
dungeonBreak();assert.equal(full,undefined);
g.stats.playSeconds+=730;
g.modalOpen=true;dungeonBreak();assert.equal(full,undefined);
g.modalOpen=false;dungeonBreak();assert(g.platformPaused&&sound.paused);
full.onError();assert(!g.platformPaused);
const earned=g.showRewardedAd();
assert.equal(await g.showRewardedAd(),false);
events.game_api_pause();
video.onRewarded();video.onRewarded();video.onClose();
assert.equal(await earned,true);
assert(g.platformPaused);
events.game_api_resume();assert(!g.platformPaused&&!sound.paused);
const cancelled=g.showRewardedAd();video.onClose();assert.equal(await cancelled,false);
let data=null;
const access={key:n=>'slot'+n,readSlot:n=>({data:n===1?data:null}),decode:JSON.parse,
 writeSlot(n,v){data=v},clearSlot(){data=null}};
await synchronize(player,access);
const record={cloudId:'first',level:5,pagesCount:3,savedAt:Date.now()};
queue(1,record);await flush();
assert.equal(db.archive1.id,'first');
cache.clear();
await synchronize(player,access);
assert.deepEqual(data,record);
data={...record,cloudId:'offline',level:6};
const other={...record,cloudId:'second',level:7};
db.archive1={id:other.cloudId,payload:JSON.stringify(other)};
choice=1;
await synchronize(player,access);
assert.deepEqual(data,other);
console.log('SDK pause, reward, break, cloud restore and conflict OK');
