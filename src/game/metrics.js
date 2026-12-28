import {calendar} from './almanac.js';
import {DUNGEONS} from '../data/dungeons.js';

// Device-only summaries. Never included in player.setData or a network request.
export class Metrics{
  constructor(key){
    this.key=key;
    try{this.data=JSON.parse(localStorage.getItem(key))}catch{}
    if(!Array.isArray(this.data?.days))this.data={days:[],first:{},dungeons:{},seconds:0};
    this.buffer=0;
  }
  write(){
    try{localStorage.setItem(this.key,JSON.stringify(this.data))}catch{}
  }
  today(){
    const day=calendar().day,days=this.data.days;
    if(days.at(-1)?.day!==day){
      days.push({day,seconds:0});
      if(days.length>90)days.shift();
    }
    return days.at(-1);
  }
  event(key,d){
    const row=this.today();
    row[key]=(row[key]||0)+1;
    this.data.first[key]??=Math.round(this.data.seconds);
    if(d){
      const counts=this.data.dungeons[d.id]??={};
      counts[key]=(counts[key]||0)+1;
    }
    this.write();
  }
  tick(seconds){
    this.buffer+=Math.min(seconds,1);
    if(this.buffer<1)return;
    const t=Math.floor(this.buffer);this.buffer-=t;
    this.today().seconds+=t;this.data.seconds+=t;
    if(this.data.seconds%15===0)this.write();
  }
  render(parent){
    const box=document.createElement('details');
    parent.append(box);
    const add=(tag,text)=>{
      const node=document.createElement(tag);node.textContent=text;box.append(node);return node;
    };
    add('summary','Статистика пути · на этом устройстве');
    const days=this.data.days,total=k=>days.reduce((a,r)=>a+(r[k]||0),0);
    add('p','Последние '+days.length+' игровых дней · '+total('start')+' входов · '+Math.floor(total('seconds')/60)+' мин · '+total('death')+' смертей · '+total('hunt')+' побед в охоте');
    const first=this.data.first;
    const time=k=>first[k]==null?'—':first[k]+' с';
    add('p','С начала наблюдения · первая победа над врагом '+time('kill')+' · вход в подземелье '+time('enter')+' · босс '+time('victory'));
    for(const d of DUNGEONS){
      const c=this.data.dungeons[d.id];
      if(c)add('small',d.shortName+' · входов '+(c.enter||0)+' · смертей '+(c.death||0)+' · побед '+(c.victory||0));
    }
    const btn=add('button','Скачать статистику JSON');
    btn.className='fantasy-btn small-btn';
    btn.onclick=()=>{
      const a=document.createElement('a');
      a.href=URL.createObjectURL(new Blob([JSON.stringify(this.data,null,2)],{type:'application/json'}));
      a.download='journey.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
    };
  }
}
