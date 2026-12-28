// The release builder injects /sdk.js into the Yandex archive only.
import {sound} from '../engine/audio.js';

function deadline(p,ms=6500){
  let timer;
  return Promise.race([p,new Promise((_,reject)=>{
    timer=setTimeout(()=>reject(Error('Таймаут платформы')),ms);
  })]).finally(()=>clearTimeout(timer));
}

const holds=new Set();
let game,sdk,playing=false,ready=false,ad=false,lastBreak=0;
export function gameplay(active){
  const next=!!active&&!holds.size;
  if(next===playing)return;
  playing=next;
  try{sdk?.features.GameplayAPI?.[next?'start':'stop']()}catch(e){console.warn(e)}
}
function hold(reason,on){
  if(on)holds.add(reason);else holds.delete(reason);
  if(!game)return;
  game.platformPaused=holds.size>0;
  if(game.platformPaused){
    game.keys={};game.autoRun=false;game.isOrbiting=false;
    game.chargeStart=game.pendingCast=null;
    gameplay(false);
  }
  game.clock.getDelta();
  sound.setPaused(game.platformPaused);
}
// Count only active gameplay, never menu or cutscene time.
export function dungeonBreak(){
  const seconds=game?.stats?.playSeconds||0;
  if(!sdk?.adv?.showFullscreenAdv || ad || holds.size || !playing ||
    game.modalOpen || game.player.dead || game.storyCutscenes?.active ||
    game.shipCutscene?.active || seconds-lastBreak<720)return;
  lastBreak=seconds;
  ad=true;hold('video',true);
  let closed=false;
  const close=()=>{
    if(closed)return;
    closed=true;ad=false;hold('video',false);
  };
  try{
    sdk.adv.showFullscreenAdv({callbacks:{onClose:close,onError:close,onOffline:close}})?.catch?.(close);
  }catch{close()}
}
function reward(){
  if(ad||holds.size)return Promise.resolve(false);
  lastBreak=game.stats.playSeconds||0;
  ad=true;hold('video',true);
  return new Promise(resolve=>{
    let earned=false,closed=false;
    function finish(ok){
      if(closed)return;
      closed=true;ad=false;hold('video',false);resolve(ok);
    }
    try{
      const result=sdk.adv.showRewardedVideo({callbacks:{
        onRewarded(){earned=true},
        onClose(){finish(earned)},
        onError(){finish(false)}
      }});
      result?.catch?.(()=>finish(false));
    }catch{finish(false)}
  });
}
export async function connect(g){
  game=g;
  const visibility=()=>hold('hidden',document.hidden);
  document.addEventListener('visibilitychange',visibility);
  window.addEventListener('blur',()=>hold('focus',true));
  window.addEventListener('focus',()=>hold('focus',false));
  visibility();
  if(!document.getElementById('portal-sdk'))return null;
  try{
    sdk=await deadline(window.YaGames.init());
    const lang=sdk.environment.i18n.lang;
    // The only available campaign translation is Russian.
    document.documentElement.lang=['ru'].includes(lang)?lang:'ru';
    sdk.on('game_api_pause',()=>hold('portal',true));
    sdk.on('game_api_resume',()=>hold('portal',false));
    if(sdk.adv?.showRewardedVideo)g.showRewardedAd=reward;
    return await deadline(sdk.getPlayer());
  }catch(e){console.warn('Локальный режим',e);return null}
}
export function gameReady(){
  if(ready||!sdk)return;
  ready=true;lastBreak=game.stats.playSeconds||0;
  try{sdk.features.LoadingAPI.ready()}catch(e){console.warn(e)}
}
export function serverNow(){
  try{
    const now=sdk?.serverTime?.();
    if(Number.isFinite(now)&&now>0)return now;
  }catch{}
  return Date.now();
}
export {deadline};
