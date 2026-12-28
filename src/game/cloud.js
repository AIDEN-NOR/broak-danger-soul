import {deadline} from './portal.js';

const slots=[1,2,3], field=n=>'archive'+n;
const revision=()=>crypto.randomUUID?.()||Date.now()+'-'+Math.random();
const size=obj=>new TextEncoder().encode(JSON.stringify(obj)).length;
const changed=new Map();
let player,keys,remote={},timer,running,last=0;
function status(text){
  for(const node of document.querySelectorAll('[data-sync]'))node.textContent=text;
}
async function encode(data){
  const raw=JSON.stringify(data);
  if(!globalThis.CompressionStream)return raw;
  const stream=new Blob([raw]).stream().pipeThrough(new CompressionStream('gzip'));
  const bytes=new Uint8Array(await new Response(stream).arrayBuffer());
  let s='';
  for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return 'gz:'+btoa(s);
}
async function unpack(raw){
  if(!raw.startsWith('gz:'))return raw;
  const bytes=Uint8Array.from(atob(raw.slice(3)),c=>c.charCodeAt(0));
  return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
}
function choose(n,local,cloud){
  const box=document.createElement('dialog');
  box.className='archive-choice';
  box.textContent='Слот '+n+' · Выбери сохранение для обоих устройств';
  const label=d=>d?'Ур. '+d.level+' · '+d.pagesCount+'/50 · '+new Date(d.savedAt).toLocaleString('ru'):'Удалён';
  return new Promise(resolve=>{
    for(const [name,d] of [['На устройстве',local],['В облаке',cloud]]){
      const b=document.createElement('button');
      b.className='fantasy-btn';b.textContent=name+' · '+label(d);
      b.onclick=()=>{box.close();box.remove();resolve(name==='В облаке')};
      box.append(b);
    }
    box.oncancel=e=>e.preventDefault();
    document.body.append(box);box.showModal();
  });
}
export async function synchronize(p,access){
  if(!p){status('Сохранения на устройстве');return}
  keys=access;
  try{
    remote=await deadline(p.getData(slots.map(field)));
    for(const n of slots){
      const key=keys.key(n),r=remote[field(n)],base=localStorage.getItem(key+'.base');
      const entry=keys.readSlot(n),local=entry.data;
      const removed=localStorage.getItem(key+'.removed');
      const id=local?.cloudId||removed;
      if(r){
        if(!r.id||(!r.deleted&&typeof r.payload!=='string'))throw Error('Формат облака');
        if(id===r.id){localStorage.setItem(key+'.base',r.id);continue}
        if(base!==r.id){
          const data=r.deleted?null:keys.decode(await unpack(r.payload));
          if(!r.deleted&&(!data||data.cloudId!==r.id))throw Error('Повреждён облачный слот');
          if((!local&&!removed)||(base&&base===id)||await choose(n,local,data)){
            if(data)keys.writeSlot(n,data,true);
            else keys.clearSlot(n,r.id);
            localStorage.setItem(key+'.base',r.id);
            continue;
          }
        }
      }
      if(local||removed)changed.set(n,local||null);
    }
    player=p;
    status('☁ Облачные сохранения');
    if(changed.size)await flush();
  }catch(e){console.warn(e);status('Облако недоступно · сохранения на устройстве')}
}
export function queue(n,data){
  if(!player)return;
  changed.set(n,data);
  status('На устройстве · ожидает отправки');
  if(!timer)timer=setTimeout(flush,12000);
}
export function flush(){
  clearTimeout(timer);timer=null;
  if(!player||!changed.size)return;
  if(running){timer=setTimeout(flush,4000);return running;}
  if(Date.now()-last<4000){timer=setTimeout(flush,4000);return}
  last=Date.now();
  running=send().finally(()=>{running=null});
  return running;
}
async function send(){
  const batch=new Map(changed);
  try{
    const latest=await deadline(player.getData(slots.map(field)));
    const patch={};
    for(const [n,data] of batch){
      const k=field(n);
      if(latest[k]?.id!==remote[k]?.id){
        player=null;
        status('Другая версия в облаке · выбери копию после перезапуска');
        return;
      }
      patch[k]=data?{id:data.cloudId,payload:await encode(data)}:
        {id:localStorage.getItem(keys.key(n)+'.removed'),deleted:true};
    }
    if(size({...latest,...patch})>199000)throw Error('Нет места в облаке');
    await deadline(player.setData(patch,true));
    Object.assign(remote,patch);
    for(const [n,data] of batch){
      localStorage.setItem(keys.key(n)+'.base',patch[field(n)].id);
      if(changed.get(n)===data)changed.delete(n);
    }
    status(changed.size?'На устройстве · ожидает отправки':'☁ Синхронизировано');
  }catch(e){
    console.warn(e);status('Только на устройстве · повтор синхронизации через минуту');
    clearTimeout(timer);timer=setTimeout(flush,60000);
  }
}
export {revision};
