import {validGuilds} from './guilds.js';
import { encounter } from './trials.js';
import { DUNGEONS } from '../data/dungeons.js';
import {queue,flush,revision,synchronize} from './cloud.js';
let prefix='';
const key = n => prefix+(n===1 ? 'bds_save_v8' : 'bds_save_v8_'+n);
export async function restoreSlots(player){
  if(player){
    try{
      const id=player.getUniqueID();
      if(!id)throw Error('Нет идентификатора игрока');
      prefix='yg.'+id+'.';
    }catch{player=null}
  }
  await synchronize(player,{key,readSlot,decode,writeSlot,clearSlot});
}
export const metricsKey=n=>key(n)+'.metrics';
function clearSlot(n,id){
  localStorage.removeItem(metricsKey(n));
  const k=key(n);
  localStorage.setItem(k+'.removed',id);
  localStorage.removeItem(k);
  localStorage.removeItem(k+'.backup');
}
const slotKey = 'bds_selected_slot';
const vector = v => Array.isArray(v) && v.length===3 && v.every(Number.isFinite);
function decode(raw) {
  if (!raw) return null;
  try {
    const d = JSON.parse(raw);
    if (d.version && d.version!==9) return null;
    if (!Number.isInteger(d.level) || d.level<1 || !d.progress || !Array.isArray(d.inventory) ||
        !d.equipped || !Number.isFinite(d.xpToNext) || d.xpToNext<1) return null;
    for (const k of ['clearedDungeons','dungeonMinibosses','defeatedDragons','portals','altars','discovered']) {
      if (d.progress[k] != null && !Array.isArray(d.progress[k])) return null;
    }
    if (d.version===9 && (!Number.isFinite(d.camera) || !Number.isInteger(d.pagesCount) ||
        d.pagesCount<0 || d.pagesCount>50 || !Array.isArray(d.progress.altars) ||
        !Array.isArray(d.progress.portals) || !Array.isArray(d.collectedPageIds))) return null;
    if(!validGuilds(d.progress.guilds))return null;
    const letters=d.progress.letters;
    if(letters!=null&&(!Array.isArray(letters)||letters.length>3||letters.some(n=>n!==0&&n!==1)))return null;
    if(d.progress.mastered!=null&&!Array.isArray(d.progress.mastered))return null;
    const book=d.stats?.almanac;
    if(book!=null&&(!Number.isSafeInteger(book.days)||book.days<0||!Number.isSafeInteger(book.last)||
       !Array.isArray(book.seals)||!Array.isArray(book.sets)||!book.orders||typeof book.orders!=='object'||
       !book.won||typeof book.won!=='object'))return null;
    const a = d.run;
    if(a?.feats&&(!Array.isArray(a.feats.moves)||!['guard','clean','chain'].every(k=>Number.isSafeInteger(a.feats[k])&&a.feats[k]>=0)))return null;
    if(a?.chosen!=null&&!Array.isArray(a.chosen))return null;
    const def = a && DUNGEONS.find(x=>x.id===a.id);
    if (d.progress.altars?.some((v,i)=>v!==i+1 || i>=3) ||
        d.progress.dungeonMinibosses?.some(k=>typeof k!=='string')) return null;
    if (a && (!def || !encounter({def}).waves[a.room]?.[a.wave] ||
        typeof a.puzzle?.done!=='boolean' || typeof a.cleared!=='boolean' ||
        !Number.isFinite(a.puzzle?.time) || !Number.isFinite(a.puzzle?.charge))) return null;
    if (d.version && (!vector(d.position) || !Number.isFinite(d.hp) || !Number.isFinite(d.yaw))) return null;
    if (a && (!Number.isInteger(a.room) || a.room<0 ||
        !Number.isInteger(a.wave) || a.wave<0 || a.wave>2 || !Array.isArray(a.foes) ||
        !a.foes.every(e=>Number.isInteger(e.slot) && vector(e.pos) && Number.isFinite(e.hp) && e.hp>0) || !Array.isArray(a.puzzle?.used))) return null;
    return d;
  } catch { return null; }
}

export function importSlot(n,raw){
  const data=decode(raw);
  if(data?.version!==9||!data.inventory.every(id=>typeof id==='string')||
     !Array.isArray(data.progress.clearedDungeons)||!Array.isArray(data.progress.dungeonMinibosses))throw Error('Формат сохранения');
  writeSlot(n,data);
}

export function readSlot(n) {
  const name = key(n);
  const primary = localStorage.getItem(name);
  const backup = localStorage.getItem(name+'.backup');
  const data = decode(primary);
  if (data) return {data};
  const copy = decode(backup);
  return {data:copy,recovered:!!copy,broken:!copy && !!(primary || backup)};
}

export function writeSlot(n,data,restoring=false) {
  if(!restoring&&prefix)data={...data,cloudId:revision(),savedAt:Date.now()};
  const name = key(n);
  const old = localStorage.getItem(name);
  const raw = JSON.stringify(data);
  if (!decode(raw)) throw Error('Некорректное состояние игры');
  // Never rotate a broken primary over a valid backup.
  if (decode(old)) localStorage.setItem(name+'.backup',old);
  else if (!decode(localStorage.getItem(name+'.backup'))) localStorage.setItem(name+'.backup',raw);
  localStorage.setItem(name,raw);
  if(prefix)localStorage.removeItem(name+".removed");
  if(!restoring&&prefix)queue(n,JSON.parse(raw));
}

export function setupSlots() {
  const n = [1,2,3].find(i=>String(i)===localStorage.getItem(slotKey)) || 1;
  const picker = document.getElementById('save-slots');
  const reset = document.getElementById('btn-reset-save');
  for (const i of [1,2,3]) {
    const {data,broken,recovered} = readSlot(i);
    const option = document.createElement('option');
    option.value = i;
    const run = data?.run;
    const location = run ? ' · '+DUNGEONS.find(d=>d.id===run.id).shortName+' · зал '+(run.room+1) : '';
    const cycle = data?.progress.ngPlusLevel ? 'НГ+'+data.progress.ngPlusLevel+' · ' : '';
    option.textContent = 'Слот '+i+' · '+cycle+(data ? 'Ур. '+data.level+' · '+data.pagesCount+'/50'+location :
      broken ? 'Повреждён' : 'Новая игра') + (recovered ? ' · Резервная копия' : '');
    picker.append(option);
  }
  picker.value = n;
  picker.onchange = () => {
    localStorage.setItem(slotKey,picker.value);
    location.reload();
  };
  const entry = readSlot(n);
  reset.classList.toggle('hidden',!entry.data && !entry.broken);
  reset.onclick = async () => {
    if (!confirm('Удалить слот '+n+' и его резервную копию? Остальные слоты сохранятся.')) return;
    reset.disabled=true;
    document.getElementById('btn-start').disabled=true;
    clearSlot(n,revision());
    if(prefix){queue(n,null);await flush()}
    location.reload();
  };
  const caption = entry.broken ? 'Выберите другой слот' : entry.recovered ? 'Продолжить из резерва' :
    entry.data ? 'Продолжить приключение' : 'Начать приключение';
  return {slot:n, caption, ...entry};
}
