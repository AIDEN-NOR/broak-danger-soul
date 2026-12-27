import * as THREE from 'three';

const roles = [
  ['commander','Воевода',0xffaf55],
  ['berserker','Берсерк',0xf44128],
  ['guard','Щитоносец',0x66ccff],
  ['archer','Лучник',0xffce42],
  ['healer','Шаман',0x48ff93],
  ['bomber','Подрывник',0xff4b20],
  ['spider','Ткач паутины',0xdfedff],
  ['assassin','Убийца',0xee36a1],
  ['necro','Некромант',0xa06dff],
  ['silence','Заклинатель тишины',0x30eed3]
];
const gem = new THREE.OctahedronGeometry(.23);
const colors = roles.map(r=>new THREE.MeshBasicMaterial({color:r[2]}));

export function assignRole(a,e) {
  const i=(a.def.index-1+a.roomIndex*3+a.waveIndex*2+e.slot)%roles.length;
  const [role,title]=roles[i];
  e.role=role;
  e.name=title+' · '+e.name;
  e.wave=a.roomIndex+':'+a.waveIndex;
  const marker=new THREE.Mesh(gem,colors[i]);
  marker.position.y=2.65;
  e.model.root.add(marker);
  e.specialTimer=role==='necro' ? 6 : 3;
  if (role==='guard') e.speed*=.8;
  if (role==='assassin') e.speed*=1.32;
}

export function guarded(g,e) {
  if (e.role!=='guard'||e.shieldDown>g.elapsed||e.stunTimer>0) return false;
  const dir=g.player.pos.clone().sub(e.pos).setY(0).normalize();
  const yaw=e.model.root.rotation.y;
  return dir.x*Math.sin(yaw)+dir.z*Math.cos(yaw)>.5;
}

export function tactics(g,e,d,dt) {
  if (!e.role || d>=e.aggroRange) return false;
  const p=g.player.pos, dir=p.clone().sub(e.pos).setY(0).normalize();
  const move=(v,speed)=>{
    const next=e.pos.clone().addScaledVector(v,dt*speed);
    if (Math.abs(next.x)>Math.max(Math.abs(e.pos.x),10) || Math.abs(next.z-e.home.z)>20) return;
    e.pos.copy(next);
    e.model.root.position.copy(next);
    e.model.playAnim('Running_A',.15);
  };
  e.specialTimer-=dt;
  if(e.role==='commander'&&e.specialTimer<=0){
    e.specialTimer=7;
    for(const ally of g.enemies){
      if(ally.alive&&ally.role&&ally.pos.distanceTo(e.pos)<10){
        ally.rallyUntil=g.elapsed+4;
        ally.attackTimer=Math.min(ally.attackTimer,.5);
      }
    }
    g.spawnShockwave(e.pos,10,0xff9634);
    g.spawnFloatingText(e.pos,'Боевой клич','crit');
  }
  if(e.role==='berserker'&&d>4&&d<13&&e.specialTimer<=0){
    e.specialTimer=4;e.rushUntil=g.elapsed+.58;e.rushDir=dir;
    g.spawnTelegraph(p.x,p.z,2.6,.7,e.damage,'Наскок',e);
  }
  if(e.rushUntil>g.elapsed){move(e.rushDir,13);return true}
  if (e.role==='healer' && e.specialTimer<=0) {
    const ally=g.enemies.find(a=>a!==e && a.alive && a.role && a.hp<a.maxHp*.85 && a.pos.distanceTo(e.pos)<13);
    if (ally) {
      ally.hp=Math.min(ally.maxHp,ally.hp+Math.ceil(ally.maxHp*.18));
      g.spawnShockwave(ally.pos,2,0x48ff93);
      g.spawnFloatingText(ally.pos,'Лечение шамана','heal');
      e.specialTimer=6;
      return true;
    }
  }
  if (e.role==='necro' && !e.raised && e.specialTimer<=0) {
    const corpse=g.enemies.find(a=>!a.alive && a.wave===e.wave && !a.revived && a.role!=='necro');
    if (corpse) {
      e.raised=corpse.revived=corpse.alive=corpse.model.root.visible=true;
      corpse.hp=Math.ceil(corpse.maxHp*.32);
      corpse.attackTimer=1;
      g.spawnFloatingText(corpse.pos,'Воскрешение','crit');
      g.saveGame();
      return true;
    }
  }
  if (e.role==='assassin' && d>4 && d<12) {
    const side=e.slot%2?1:-1;
    move(new THREE.Vector3(dir.x+side*dir.z,0,dir.z-side*dir.x).normalize(),e.speed);
    return true;
  }
  if (e.role==='bomber' && d<4.2) {
    if (e.specialTimer<=0) {
      g.spawnTelegraph(e.pos.x,e.pos.z,5.5,1.3,Math.round(e.damage*1.6),'Взрыв',e);
      e.specialTimer=3.5;
    }
    return true;
  }
  if (!['archer','spider','silence'].includes(e.role) || d>16) return false;
  e.model.root.rotation.y=Math.atan2(dir.x,dir.z);
  if (e.role==='archer' && d<6) move(dir,-e.speed*.65);
  if (e.specialTimer<=0) {
    const arrow=e.role==='archer';
    e.model.playAnim('Spellcast_Shoot',.1,true);
    g.spawnTelegraph(p.x,p.z,arrow?1.6:2.7,arrow?.75:1.15,e.damage,e.name,e);
    e.specialTimer=arrow?2.6:4.8;
  }
  return true;
}
