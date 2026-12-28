import * as THREE from 'three';

const TAU=Math.PI*2;
const clamp=(v,n)=>Math.max(-n,Math.min(n,v));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const point=(x,y,z)=>new THREE.Vector3(x,y,z);

function mesh(group,geo,color,pos,opacity=1) {
  const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({
    color,opacity,transparent:opacity<1,depthWrite:opacity===1,side:THREE.DoubleSide
  }));
  m.position.copy(pos);
  group.add(m);
  return m;
}
function box(group,pos,w,h,d,color,alpha) {
  return mesh(group,new THREE.BoxGeometry(w,h,d),color,pos,alpha);
}
function ring(group,pos,r,color) {
  const m=mesh(group,new THREE.RingGeometry(r-.23,r,64),color,pos,.9);
  m.rotation.x=-Math.PI/2;
  m.position.y+=.16;
  return m;
}
function dispose(group) {
  group.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.dispose();}});
  group.removeFromParent();
}
function move(b,x,z) {
  b.pos.x=clamp(x,19);
  b.pos.z=b.home.z+8+clamp(z-b.home.z-8,19);
  b.model.root.position.copy(b.pos);
}

function removeAdds(g) {
  for(const e of g.enemies) if(e.summon) {
    e.alive=false;
    if(g.selectedTarget===e) g.selectedTarget=null;
    e.model.root.removeFromParent();
    if(e.bones) dispose(e.bones);
  }
  g.enemies=g.enemies.filter(e=>!e.summon);
}
function summon(s,kind,x,z) {
  const {g,b}=s;
  const wolf=kind==='wolf', illusion=kind==='illusion';
  const type=wolf?'wolf':illusion?'boss_serpent':'imp';
  const e=g.spawnDungeonEnemy({type,alreadyScaled:true,level:b.level,name:wolf?'Волк стаи':illusion?'Отражение Архимага':'Костяной страж',
    hp:illusion?1:Math.round(b.maxHp*.065),damage:Math.ceil(.4*b.damage),
    speed:wolf?6:3,scale:illusion?b.model.baseScale:1.1},clamp(x,18),s.z+clamp(z-s.z,18));
  e.summon=true;
  if(!wolf && !illusion) {
    e.model.meshRoot.visible=false;
    const bones=e.bones=new THREE.Group();
    e.model.root.add(bones);
    const bone=(x,y,w,h)=>box(bones,point(x,y,0),w,h,.22,0xffebc3);
    bone(0,2,.56,.52); bone(0,1.22,.13,1.1);
    for(let i=0;i<3;i++) bone(0,1.15+.19*i,.76-i*.07,.09);
    for(const dir of [-1,1]) {
      bone(dir*.2,.45,.16,.9); bone(dir*.52,1.2,.13,.9);
      box(bones,point(dir*.13,2,.13),.1,.1,.06,0xff2200);
    }
  }
}

function endCast(s) {
  if(s.fx) dispose(s.fx);
  s.fx=null;
  s.action=null;
  s.b.model.root.visible=s.b.alive;
  s.b.model.root.position.copy(s.b.pos);
  s.b.casting=null;
  s.b.untouchable=false;
  s.b.specialTimer=s.b.phase>1?2.1:3.3;
}
export function resetArena(g) {
  const a=g.activeDungeon;
  if(!a?.arena) return;
  const s=a.arena;
  endCast(s);
  dispose(s.stage);
  removeAdds(g);
  a.arena=null;
}

function cast(s,name,duration,tick) {
  const {g,b}=s;
  s.fx=new THREE.Group();
  s.stage.add(s.fx);
  s.action=tick;
  b.casting={name,duration,elapsed:0};
  b.model.playAnim('Spellcast_Raise',.12,true);
  g.showBanner(name);
}
function hurt(s,label,mult=1) {
  if(s.cool>0) return;
  s.g.damagePlayer(Math.round(s.b.damage*mult),label);
  s.cool=.75;
}
function pack(s,wolf) {
  removeAdds(s.g);
  for(const dir of [-1,1]) summon(s,wolf?'wolf':'bones',s.b.pos.x+dir*4,s.b.pos.z+1);
}
function cage(s) {
  const center=s.p.clone().setY(s.y);
  let trapped;
  pack(s,false);
  cast(s,'Костяная клетка · выйдите из круга до замыкания',4.2,t=>{
    for(const bar of bars) bar.scale.y=Math.max(.01,Math.min(1,(t-1)*5));
    if(trapped===undefined && t>=1) trapped=dist(s.p,center)<4;
    if(trapped) {
      const d=dist(s.p,center);
      if(d>3.5) {
        s.p.x=center.x+(s.p.x-center.x)*3.5/d;
        s.p.z=center.z+(s.p.z-center.z)*3.5/d;
      }
    }
  });
  ring(s.fx,center,4,0xffba70);
  const bars=Array.from({length:16},(_,i)=>
    box(s.fx,point(center.x+4*Math.sin(i*TAU/16),s.y+1.6,center.z+4*Math.cos(i*TAU/16)),.24,3.2,.24,0xffedcd));
  bars.forEach(m=>m.scale.y=.01);
  s.g.spawnTelegraph(center.x,center.z,4,3.8,s.b.damage,'Костяная клетка',s.b);
}
function rush(s) {
  pack(s,true);
  const start=s.b.pos.clone(), dir=s.p.clone().sub(start).setY(0);
  if(!dir.lengthSq()) dir.z=1;
  dir.normalize();
  const length=Math.min(34,dist(start,s.p)+6);
  cast(s,'Бросок стаи · уйдите с линии',1.65,t=>{
    if(t<1.05) return;
    const l=length*(t-1.05)/.6;
    move(s.b,start.x+dir.x*l,start.z+dir.z*l);
    if(dist(s.p,s.b.pos)<2.5) hurt(s,'Бросок Скалозуба',1.4);
  });
  const lane=box(s.fx,start.clone().addScaledVector(dir,length/2),4.8,.12,length,0xff572a,.5);
  lane.position.y+=.16;
  lane.rotation.y=Math.atan2(dir.x,dir.z);
}
function flood(s) {
  cast(s,'Прилив · доберитесь до бирюзового острова',5,t=>{
    sea.position.y=s.y+Math.min(.62,-.3+t*.34);
    if(t>2.6 && !pads.some(p=>dist(s.p,p)<4)) hurt(s,'Глубины Глубин',.6);
  });
  const sea=box(s.fx,point(0,s.y-.3,s.z),44,.18,44,0x126fdf,.55);
  const pads=[[-10,7],[9,6],[0,-9]].map(([x,z])=>point(x,s.y+.75,s.z+z));
  for(const p of pads) {
    mesh(s.fx,new THREE.CylinderGeometry(4,4,.7,36),0x298782,p.clone().setY(s.y+.4));
    ring(s.fx,p,4,0x80ffda);
  }
}
function quake(s) {
  const center=s.pillars.shift();
  const origin=center?.position.clone().setY(s.y) || s.b.pos.clone();
  cast(s,'Раскол колонны · перепрыгните волну',4,t=>{
    if(t<1.15) return;
    if(center?.visible) {
      center.visible=false;
      s.g.spawnBurst(origin,0xffb04a,32);
    }
    const r=(t-1.15)*15;
    wave.scale.set(r,1,r);
    if(Math.abs(dist(s.p,origin)-r)<1 && s.p.y<s.y+.68) hurt(s,'Сейсмическая волна',1.15);
  });
  if(center) center.material.color.setHex(0xff6a24);
  const wave=mesh(s.fx,new THREE.TorusGeometry(1,.025,8,64),0xffbd4a,origin);
  wave.geometry.rotateX(Math.PI/2);
  wave.position.y+=.35;
}
function mirror(s) {
  removeAdds(s.g);
  const n=Math.floor(Math.random()*3);
  for(let i=0;i<3;i++) {
    const x=Math.sin(i*TAU/3)*12,z=s.z+Math.cos(i*TAU/3)*12;
    if(i===n) move(s.b,x,z);
    else summon(s,'illusion',x,z);
  }
  cast(s,'Зеркала · настоящего мага выдаёт фиолетовая печать',2.2,()=>{});
  ring(s.fx,s.b.pos,2.4,0xc96bff);
  for(const e of s.g.enemies.filter(e=>e.summon || e===s.b))
    s.g.spawnTelegraph(s.p.x+(e.pos.x/3),s.p.z,3,2,s.b.damage,'Разлом зеркала',e);
}
function ice(s) {
  let vx=0,vz=0,x=s.p.x,z=s.p.z;
  cast(s,'Ледяной плен · проскользните к разрыву в стене',5,(t,dt)=>{
    vx=vx*.91+(s.p.x-x)*.12; vz=vz*.91+(s.p.z-z)*.12;
    s.p.x=clamp(s.p.x+vx,20);
    s.p.z=s.z+clamp(s.p.z+vz-s.z,20);
    for(const w of walls) {
      const delta=s.p.x-w.position.x;
      if(Math.abs(delta)<1.25 && Math.abs(s.p.z-w.position.z)<7.5)
        s.p.x=w.position.x+(x<w.position.x?-1.26:1.26);
    }
    x=s.p.x; z=s.p.z;
  });
  box(s.fx,point(0,s.y+.06,s.z),43,.1,43,0x82e0ff,.45);
  const walls=[-1,1].map(d=>box(s.fx,point(d*5,s.y+2,s.z+d*3),1.3,4,14,0x89eaff,.76));
  s.g.spawnTelegraph(s.p.x,s.p.z,6,2.1,s.b.damage,'Морозная печать',s.b);
}
function flight(s) {
  let count=0;
  cast(s,'Огненный налёт · бегите, затем атакуйте при посадке',5,t=>{
    s.b.model.root.position.y=s.y+9*Math.min(1,t,5-t);
    if(count<5 && t>.55+count*.68) {
      count++;
      s.g.spawnTelegraph(s.p.x,s.p.z,4,1.15,s.b.damage,'Огненный дождь',s.b);
    }
  });
  s.b.untouchable=true;
}
function vanish(s) {
  let ambush=false;
  cast(s,'Засада · уклонитесь при появлении тени',2.8,t=>{
    if(t<1.55 || ambush) return;
    ambush=true;
    move(s.b,s.p.x-3*Math.sin(s.g.player.yaw),s.p.z-3*Math.cos(s.g.player.yaw));
    s.b.model.root.visible=true;
    s.b.untouchable=false;
    s.g.spawnTelegraph(s.b.pos.x,s.b.pos.z,5.5,1.15,s.b.damage*1.35,'Удар из тени',s.b);
  });
  s.b.untouchable=true;
  s.b.model.root.visible=false;
  s.g.selectedTarget=null;
  box(s.fx,point(0,s.y+.15,s.z),44,.15,44,0x130626,.86);
}
function beams(s) {
  cast(s,'Затмение · двигайтесь между лучами',6,t=>{
    rays.rotation.y=t*.85;
    for(const ray of rays.children) {
      const a=rays.rotation.y+ray.rotation.y;
      const d=Math.abs(s.p.x*Math.sin(a)+(s.p.z-s.z)*Math.cos(a));
      ray.material.opacity=t<1?.22:.92;
      if(t>=1 && d<.95) hurt(s,'Солнечный луч',.8);
    }
  });
  const rays=new THREE.Group();
  s.fx.add(rays);
  rays.position.set(0,s.y+.8,s.z);
  for(let i=0;i<s.b.phase;i++) box(rays,point(0,0,0),61,1,1.45,0xffc525,.8).rotation.y=i*Math.PI/s.b.phase;
}
function devil(s) {
  const phase=s.b.phase;
  if(phase===1) {
    pack(s,false);
    cast(s,'Договор · уведите стражей от печатей',2.3,()=>{});
    for(const x of [-5,0,5]) s.g.spawnTelegraph(s.p.x+x,s.p.z,3,2,s.b.damage,'Печать Морвэна',s.b);
  } else if(phase===2) {
    removeAdds(s.g);
    const center=point(0,s.y,s.z);
    const hole=ring(s.stage,center,5,0xff5000);
    cast(s,'Воронка Бездны · бегите от центра',4.5,(t,dt)=>{
      const r=dist(center,s.p);
      const pull=Math.min(r,dt*(t<1?2:6));
      if(r>0) {
        s.p.x-=pull*s.p.x/r;
        s.p.z-=pull*(s.p.z-s.z)/r;
      }
      hole.rotation.z+=dt*3;
      if(t>1 && r<5) hurt(s,'Воронка Бездны',.8);
    });
    s.fx.add(hole);
    for(let i=0;i<8;i++) {
      const m=box(hole,point(4*Math.sin(i*TAU/8),4*Math.cos(i*TAU/8),0),.35,2,.1,0xffbb33);
      m.rotation.z=-i*TAU/8;
    }
  } else {
    beams(s);
    s.b.casting.name='Последний круг · уклоняйтесь от лучей';
    s.g.showBanner('Последний круг · удержитесь внутри кольца и избегайте лучей');
  }
}
const attacks=[cage,rush,flood,quake,mirror,ice,flight,vanish,beams,devil,
  s=>[flood,mirror,devil][s.b.phase-1](s),
  s=>[vanish,devil,finalStorm][s.b.phase-1](s)
];

function finalStorm(s) {
  beams(s);
  s.b.casting.name='Последняя печать · лучи и падающий пепел';
  const sweep=s.action;
  let next=1;
  s.action=(t,dt)=>{
    sweep(t,dt);
    if(t>=next && next<=4) {
      next+=1.5;
      s.g.spawnTelegraph(s.p.x,s.p.z,3,1.3,s.b.damage,'Пепел Отшельника',s.b);
    }
  };
}

export function arenaCamera(g) {
  const s=g.activeDungeon?.arena;
  if(!s || s.intro<=0) return false;
  const p=s.b.pos;
  g.camera.position.set(p.x+5*s.intro,p.y+3,p.z+8);
  g.camera.lookAt(p.x,p.y+2,p.z);
  return true;
}

export function tickArena(g,dt) {
  const a=g.activeDungeon;
  if(!a || a.cleared || a.rooms[a.roomIndex].type!=='boss') return;
  const b=g.enemies.find(e=>e.alive && e.dungeonRole==='mainboss');
  if(!b) return;
  const p=g.player.pos,z=a.rooms.at(-1).z,y=a.baseY;
  if(!a.arena) {
    b.busy=b.untouchable=true;
    if(p.z>z+20) return;
    const stage=new THREE.Group();
    a.group.add(stage);
    const intro=a.introduced?0:1.6;
    a.introduced=true;
    const pillars=[];
    if(a.def.index===4) for(const x of [-11,11]) for(const offset of [-9,9])
      pillars.push(box(stage,point(x,y+3,z+offset),2,6,2,0xa38972));
    a.arena={g,b,p,z,y,stage,intro,pillars,cool:0};
    b.specialTimer=Math.min(1.6,b.specialTimer);
    if(intro) {
      g.showBanner(b.name);
      g.spawnBurst(b.pos,a.def.theme.accent,35);
      b.model.playAnim('Spellcast_Raise',.15,true);
    }
  }
  const s=a.arena;
  p.z=Math.min(z+20,p.z);
  if(s.intro>0) {
    s.intro-=dt;
    g.player.invulnTimer=Math.max(g.player.invulnTimer,.45);
    return;
  }
  s.cool-=dt;
  if(!s.action) b.untouchable=false;
  if(a.def.isDevilDungeon && s.phase!==b.phase) {
    if(s.action) endCast(s);
    removeAdds(g);
    if(s.border) dispose(s.border);
    s.phase=b.phase;
    s.radius=[0,25,17,11][b.phase];
    s.border=ring(s.stage,point(0,y,z),s.radius,0xff3d16);
    if(b.phase>1) {
      g.showBanner('Фаза '+b.phase+' · за кольцом пылает бездна');
      b.specialTimer=1.6;
      move(b,0,z);
    }
  }
  if(s.phase>1 && Math.hypot(p.x,p.z-z)>s.radius) hurt(s,'Пламя бездны',.45);
  if(b.stunTimer>0 || (s.action && !b.casting)) {
    if(s.action) endCast(s);
    b.busy=false;
    return;
  }
  if(s.action) {
    b.casting.elapsed+=dt;
    s.action(b.casting.elapsed,dt);
    if(b.casting.elapsed>=b.casting.duration) endCast(s);
  } else {
    b.specialTimer-=dt;
    if(b.specialTimer<=0) attacks[a.def.index-1](s);
  }
  b.busy=!!s.action;
}
