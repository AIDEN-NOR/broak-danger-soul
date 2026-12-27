import * as T from 'three';
import {sound} from '../engine/audio.js';

const stone=new T.DodecahedronGeometry(1),box=new T.BoxGeometry(),crystal=new T.OctahedronGeometry(1);
const barrel=new T.CylinderGeometry(.56,.56,1,12);
const matte=new T.MeshStandardMaterial({roughness:.92,flatShading:true});
const lit=new T.MeshBasicMaterial({toneMapped:false});
const dummy=new T.Object3D();

// Bake static pieces per entrance, keeping the cap and the seal independently hideable.
function batch(parent,geometry,parts,material=matte){
  const mesh=new T.InstancedMesh(geometry,material,parts.length);
  parts.forEach(([x,y,z,w,h,d,color,spin=0,tilt=0],i)=>{
    dummy.position.set(x,y,z);
    dummy.rotation.set(0,spin,tilt);
    dummy.scale.set(w,h,d);
    dummy.updateMatrix();
    mesh.setMatrixAt(i,dummy.matrix);
    mesh.setColorAt(i,new T.Color(color));
  });
  parent.add(mesh);
  return mesh;
}
function cave(g,ice){
  const root=new T.Group();
  root.position.set(ice?-32:28,ice?1.2:g.getGroundY(28,56),ice?55:56);
  root.rotation.y=ice?Math.PI/2:0;
  g.scene.add(root);
  const local=(x,z)=>new T.Vector3(x,0,z).applyQuaternion(root.quaternion).add(root.position);
  function block(x,z,r){
    const p=local(x,z);
    const c={x:p.x,z:p.z,r};
    g.world.colliders.push(c);
    return c;
  }
  const rocks=[],cap=[],gems=[];
  const palette=ice?[0x385573,0x59748b,0x30445e]:[0x514550,0x735851,0x443746];
  const tint=ice?0x77edff:0xffac43;
  for(const sign of [-1,1]){
    for(let i=0;i<6;i++){
      const x=sign*(i===0?3.15:4.25),z=-i*1.35;
      rocks.push([x,1.3,z,1.95,3.7+.42*Math.cos(i),1.85,palette[i%3],i*.73,sign*.15]);
      block(x,z,1.36);
      gems.push([sign*2.35,.8,z,.24,.68+.28*Math.sin(i),.3,tint,i,.3*sign]);
    }
    for(let i=0;i<5;i++)gems.push([sign*(1.9+i*.12),4.3,.28,.22,.52+i*.1,.26,tint,i,sign*.3]);
  }
  for(let i=-2;i<=2;i++){
    rocks.push([i*1.6,1.6,-7.4,2.1,4.4,2,palette[(i+3)%3],i,0]);
    block(i*1.6,-7.4,1.4);
    cap.push([i*1.65,5.1-.24*Math.abs(i),-3.8,2.75,2.25,4.4,palette[(i+2)%3],i*.12,i*.16]);
    cap.push([i*1.53,4.75-.25*Math.abs(i),-.48,1.92,1.45,1.73,palette[(i+4)%3],i*.74,i*.29]);
  }
  batch(root,stone,rocks);
  const roof=batch(root,stone,cap);
  const paving=[];
  for(let i=0;i<6;i++){
    const v=local(0,-i);
    const y=g.getGroundY(v.x,v.z)-root.position.y+.02;
    paving.push([0,y-.12,-i,i?6:4,.25,1.06,palette[i%3]]);
  }
  batch(root,box,paving);
  batch(root,crystal,gems,lit);
  const wall=new T.Group();
  root.add(wall);
  const gate=block(0,0,1.85);
  const frozen=new T.Group();
  root.add(frozen);
  if(ice){
    const shards=[];
    for(const s of [-1,1])for(let i=0;i<6;i++)
      shards.push([s*(1.67+i*.13),1.6,0,.49,2.15+i*.18,.55,i%2?0xc1faff:0x61cefa,i,s*.17]);
    batch(frozen,crystal,shards);
    batch(roof,crystal,[[-.88,3.75,.1,.28,.66,.28,0x95edff],[.45,3.8,.1,.24,.46,.28,0xceffff]]);
    const streams=[];
    for(let i=0;i<16;i++)streams.push([(i-7.5)*.28,1.85,0,.31,4,.22,i%2?0x459ad0:0x4abde3]);
    batch(wall,box,streams);
    const foam=batch(wall,box,streams,lit);
    for(let i=0;i<16;i++)foam.setColorAt(i,new T.Color(0xc3ffff));
    g.world.animatedProps.push(t=>{
      if(!root.visible||!wall.visible)return;
      for(let i=0;i<16;i++){
        dummy.position.set((i-7.5)*.28,3.8-((t*4+i*1.63)%3.75),.15);
        dummy.scale.set(.095,.38+i%3*.15,.06);
        dummy.rotation.set(0,0,0);
        dummy.updateMatrix();
        foam.setMatrixAt(i,dummy.matrix);
      }
      foam.instanceMatrix.needsUpdate=true;
    });
  }else{
    const bricks=[];
    for(let j=0;j<6;j++)for(let i=-2;i<=2;i++)
      bricks.push([i*1.14+(j%2)*.51-.25,j*.68+.27,0,1.11,.65,.78,palette[(i+j+3)%3]]);
    batch(wall,box,bricks);
    const cracks=[];
    for(let i=0;i<9;i++)cracks.push([Math.sin(i*1.7)*.15,.28+i*.38,.41,.068,.51,.045,0xff9632,0,i%2 ? .54 : -.54]);
    batch(wall,box,cracks,lit);
  }
  const chest=new T.Group();
  const pos=local(0,-4.5);
  chest.position.set(0,g.getGroundY(pos.x,pos.z)-root.position.y,-4.5);
  pos.y+=chest.position.y;
  root.add(chest);
  batch(chest,box,[[0,.54,0,1.65,.97,1,0x553320],[0,1.08,0,1.64,.18,1,0xba8436],
    ...[-.58,.58].map(x=>[x,.56,0,.12,1.16,1.06,0xffcc62])]);
  batch(chest,crystal,[[0,.78,.56,.18,.24,.1,tint],[0,1.84,0,.28,.45,.28,tint]],lit);
  return {root,ice,wall,gate,frozen,roof,chest,pos,key:ice?'frost':'ash',name:ice?'Грот Слёз':'Пороховой склеп'};
}

export class Hollows{
  constructor(g){
    this.g=g;
    this.state=g.progress.hollows??={};
    this.sites=[cave(g,true),cave(g,false)];
    this.barrels=[];
    for(const [x,z] of [[28,57.5],[30,60],[32,62.5]]){
      const o=new T.Group();
      o.position.set(x,g.getGroundY(x,z),z);
      g.scene.add(o);
      batch(o,barrel,[[0,.69,0,1,1.38,1,0x9b291d],
        ...[.15,.68,1.23].map(y=>[0,y,0,1.08,.12,1.08,0x342c38])]);
      batch(o,crystal,[[0,1.54,0,.12,.27,.12,0xff9a26],[0,.7,.58,.22,.3,.08,0xffc457]],lit);
      const c={x,z,r:.55};g.world.colliders.push(c);
      this.barrels.push({o,c,pos:o.position,lit:0});
    }
    this.sync();
  }
  sync(){
    for(const s of this.sites){
      const open=!!this.state[s.key];
      s.wall.visible=!open;
      s.frozen.visible=s.ice&&open;
      s.gate.r=open?0:1.85;
      s.chest.visible=!this.state[s.key+'Loot'];
    }
    for(const [i,b] of this.barrels.entries()){
      b.used=!!(this.state.blasts&(1<<i));
      b.c.r=b.used?0:.55;
      if(b.used)b.o.visible=false;
    }
  }
  open(s){
    this.state[s.key]=true;
    this.sync();
    const g=this.g;
    g.battle.art.fragments(s.root.position,s.ice?0x9feaff:0xb88961);
    g.showBanner(s.name+' · проход открыт. Войди за печатью.');
    g.saveGame();
  }
  freeze(points){
    const s=this.sites[0];
    if(this.state.frost||!points.some(v=>v.distanceTo(s.root.position)<3))return false;
    this.open(s);
    return true;
  }
  light(pos,r=2.1){
    if(this.g.activeDungeon)return false;
    let found=false;
    for(const b of this.barrels){
      if(b.used||b.lit||pos.distanceTo(b.pos)>r)continue;
      b.lit=.65;
      found=true;
    }
    return found;
  }
  explode(b,i){
    const g=this.g,p=b.pos;
    this.state.blasts=(this.state.blasts||0)|(1<<i);
    this.sync();
    g.spawnShockwave(p,4.6,0xff7931);
    g.spawnBurst(p.clone().setY(p.y+1),0xff6818,38);
    g.battle.art.fragments(p,0xb45328);
    sound.playRiftBurst();
    this.light(p,3.8);
    if(!this.state.ash&&p.distanceTo(this.sites[1].root.position)<3)this.open(this.sites[1]);
    for(const e of g.enemies){
      if(e.alive&&!e.untouchable&&e.pos.distanceTo(p)<4.6){
        g.damageEnemy(e,65,false,'fire');
        if(g.modalOpen)break;
      }
    }
    if(!g.modalOpen&&g.player.pos.distanceTo(p)<4.6)g.damagePlayer(25,'Взрыв пороховой бочки');
  }
  nearby(){
    const g=this.g;
    if(g.activeDungeon||g.airshipFlight||g.player.dead)return;
    for(const s of this.sites){
      if(this.state[s.key]&&s.chest.visible&&s.pos.distanceTo(g.player.pos)<2.65)return s;
    }
  }
  label(){
    const s=this.nearby();
    if(s)return s.name+' · забрать сокровище';
  }
  claim(){
    const s=this.nearby();
    if(!s)return false;
    const g=this.g;
    this.state[s.key+'Loot']=true;
    this.sync();
    g.gems.bags++;
    g.player.gold+=90;
    g.gainXp(120);
    sound.playQuestComplete();
    g.spawnBurst(s.pos,0xffcb58,24);
    if(g.saveGame())g.showBanner(s.name+' · +90 золота, мешочек камней и опыт');
    return true;
  }
  tick(dt){
    const g=this.g,p=g.player.pos;
    const outside=!g.activeDungeon&&!g.airshipFlight;
    for(const s of this.sites){
      const d=p.distanceTo(s.root.position);
      s.root.visible=outside&&d<84;
      if(!s.root.visible)continue;
      s.roof.visible=!this.state[s.key]||d>6;
      if(!this.state[s.key]&&d<(s.ice?10:12)&&!s.hinted){
        g.showBanner(s.ice?'За водой мерцает лёд. Направь камеру на водопад и нажми [,].':
          'Трещины в кладке! Подожги фитиль [.] с 6 м и отойди.');
        s.hinted=true;
      }
    }
    for(const [i,b] of this.barrels.entries()){
      if(b.used)continue;
      b.o.visible=outside&&p.distanceTo(b.pos)<70;
      if(!outside)continue;
      if(!b.lit&&g.fields.fires.some(f=>f.distanceTo(b.pos)<2.3))b.lit=.65;
      if(!b.lit)continue;
      b.lit-=dt;
      b.o.scale.setScalar(1+.055*Math.sin(b.lit*40));
      if(b.lit<=0)this.explode(b,i);
      if(g.modalOpen)return;
    }
    // A save between detonations must not leave the chain broken.
    if(outside&&this.state.blasts&&this.state.blasts!==7){
      for(const b of this.barrels)if(b.used)this.light(b.pos,3.8);
    }
  }
}
