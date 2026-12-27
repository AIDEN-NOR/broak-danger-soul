// Exponent-free ease-out: integrate the same distance at any frame rate.
export function knockback(g,e,distance){
  if(e.isBoss||e.isDragon||!e.alive)return;
  const dir=e.pos.clone().sub(g.player.pos).setY(0).normalize();
  e.impulse={dir,distance,time:0,duration:Math.sqrt(distance/45)};
}

export function advancePush(g,e,dt){
  const k=e.impulse;
  if(!k)return false;
  const before=1-k.time/k.duration;
  k.time=Math.min(k.duration,k.time+dt);
  const after=1-k.time/k.duration;
  const length=k.distance*(before*before-after*after);
  const steps=Math.max(1,Math.ceil(length/.14));
  const room=g.activeDungeon?.rooms[g.activeDungeon.roomIndex];
  const p=e.pos;
  for(let i=0;i<steps;i++){
    const x=p.x+k.dir.x*length/steps,z=p.z+k.dir.z*length/steps;
    const y=room?p.y:g.getGroundY(x,z);
    const blocked=room
      ? Math.abs(x)>=room.w/2-1 || Math.abs(z-room.z)>=room.l/2-1
      : !Number.isFinite(y)||Math.abs(y-p.y)>.55||g.world.colliders.some(o=>
          o.r>0 && (x-o.x)**2+(z-o.z)**2<(o.r+.4)**2);
    if(blocked){e.impulse=null;break}
    p.set(x,y,z);
  }
  if(!after)e.impulse=null;
  e.model.root.position.copy(p);
  return true;
}

export function react(g,e,element,damage,strong){
  if(e.isBoss||e.isDragon||e.hp<=0)return;
  const angle=Math.atan2(e.pos.x-g.player.pos.x,e.pos.z-g.player.pos.z)-e.model.root.rotation.y;
  e.flinch={pitch:Math.cos(angle),roll:-Math.sin(angle),strength:strong ? .46 : .23};
  if(element==='ice'){
    e.burn=null;
    if(!(e.frostLock>0)){
      e.frost=1.15;
      e.frostLock=3.5;
      e.stunTimer=Math.max(e.stunTimer||0,e.frost);
      e.casting=null;
    }
  }else if(element==='fire'){
    if(e.frost>0&&e.stunTimer<=e.frost+.001)e.stunTimer=0;
    e.frost=0;
    // Refresh without postponing the next tick or stacking multiple burns.
    e.burn={left:3,next:e.burn?.next??.65,damage:Math.max(1,Math.round(damage*.08))};
  }
}

export function advanceStatus(g,e,dt){
  if(e.frostLock>0)e.frostLock=Math.max(0,e.frostLock-dt);
  if(e.frost>0)e.frost=Math.max(0,e.frost-dt);
  const burn=e.burn;
  if(!burn)return;
  burn.next-=dt;
  while(burn.next<=0 && e.alive && e.burn===burn){
    burn.next+=.65;
    if(--burn.left<=0)e.burn=null;
    g.damageEnemy(e,burn.damage,false,'burn');
  }
}

export function resetReactions(e){
  e.burn=e.impulse=e.flinch=null;
  e.frost=e.frostLock=e.stunTimer=e.hitFlash=0;
  if(!e.isBoss&&!e.isDragon)e.model.root.rotation.x=e.model.root.rotation.z=0;
}
