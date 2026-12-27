import * as T from 'three';
import {createHeroModel} from '../entities/models.js';
import {dressScribe} from '../entities/scribe.js';
import {sound} from '../engine/audio.js';

export const hues={fire:0xff541e,light:0xffdb72,dark:0xbc5aff,lightning:0x74eaff,
  ice:0x99deff,water:0x418cff,air:0x63ffd9,blood:0xff255a};
const tau=Math.PI*2;
const geo={
  plume:new T.OctahedronGeometry(1),ring:new T.TorusGeometry(1,.018,5,52),
  slab:new T.BoxGeometry(1,1,1),paper:new T.PlaneGeometry(1,1),
  arc:new T.TorusGeometry(1,.038,5,30,4.7)
};
function sheet(){
  const c=document.createElement('canvas');c.width=192;c.height=256;
  const ctx=c.getContext('2d');
  ctx.fillStyle='#ffedbb';ctx.fillRect(0,0,192,256);
  ctx.strokeStyle='#aa732e';ctx.lineWidth=4;ctx.strokeRect(8,8,176,240);
  ctx.fillStyle='#6d3420';ctx.font='52px Georgia';ctx.fillText('✧',74,70);
  for(let i=0;i<10;i++){
    ctx.fillRect(28,i*15+86,95+Math.sin(i*3.7)*30,3);
  }
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex;
}

export class BattleArt{
  constructor(g){
    this.flashAt={};this.g=g;this.effects=[];this.paper=sheet();
    this.lamp=new T.PointLight(0xffbf55,0,11);
    g.scene.add(this.lamp);
    this.ghosts=[];
  }
  get intensity(){return this.g.settingsSys?.settings.battleFx??1}
  effect(seconds,fn){
    const group=new T.Group();
    this.g.scene.add(group);
    const item={group,seconds,fn,t:0};
    this.effects.push(item);
    if(this.effects.length>40){
      const index=this.effects.findIndex(v=>v.seconds<10);
      this.remove(this.effects.splice(index,1)[0]);
    }
    return group;
  }
  remove({group}){
    group.removeFromParent();
    group.traverse(o=>{if(o.geometry?.userData.transient)o.geometry.dispose();if(o.isMesh)o.material.dispose()});
  }
  mesh(group,key,color,opacity=1){
    const material=new T.MeshBasicMaterial({color,transparent:true,opacity,side:T.DoubleSide,
      depthWrite:false,map:key==='paper'?this.paper:null,blending:['paper','slab'].includes(key)?T.NormalBlending:T.AdditiveBlending});
    const m=new T.Mesh(geo[key],material);group.add(m);return m;
  }
  tick(dt){
    this.lamp.intensity*=Math.exp(-dt*13);
    for(let i=this.effects.length-1;i>=0;i--){
      const v=this.effects[i];
      v.t+=dt;
      if(v.t>=v.seconds){this.remove(v);this.effects.splice(i,1);continue}
      v.fn(v.t/v.seconds,v.group);
    }
    for(const ghost of this.ghosts){
      if(!ghost.root.visible)continue;
      ghost.life-=dt;
      ghost.root.visible=ghost.life>0;
      ghost.material.opacity=Math.min(.46,ghost.life*1.1);
      if(ghost.follow){
        ghost.root.position.copy(this.g.player.pos);ghost.root.position.x+=1.55;
        ghost.root.rotation.y=this.g.player.yaw;
        ghost.mixer?.update(dt);
      }
    }
  }
  clear(){
    this.flashAt={};
    this.effects.splice(0).forEach(v=>this.remove(v));
    this.ghosts.forEach(m=>m.root.visible=false);
    this.lamp.intensity=0;
  }
  ghost(seconds=.38,follow=false){
    if(!this.intensity&&!follow)return;
    const g=this.g;
    let m=this.ghosts.find(x=>!x.root.visible);
    if(!m){
      if(this.ghosts.length>=5)return;
      m=createHeroModel(g.models);
      m.dress=dressScribe(m,g.models.scribe);
      m.material=new T.MeshBasicMaterial({color:0x75eeff,transparent:true,depthWrite:false,opacity:.35});
      m.root.traverse(o=>{if(o.isMesh)o.material=m.material;if(o.isLight)o.visible=false});
      g.scene.add(m.root);this.ghosts.push(m);
    }
    m.dress?.(g.player,g.elapsed);m.life=seconds;m.follow=follow;m.root.visible=true;
    m.root.position.copy(g.player.pos);m.root.rotation.y=g.player.yaw;
    m.playAnim(follow?'Staff2':'Dodge_Forward',0);m.mixer?.update(.12);
  }
  impact(pos,color,heavy){
    const g=this.g;
    if(g.elapsed>=(this.soundAt||0)){
      sound.playTone(heavy?154:285,heavy?38:81,heavy ? .21 : .12,'triangle',heavy ? .19 : .09);
      sound.playNoise(.075,.07,heavy?940:1850);
      if(g.activeDungeon)sound.playTone(420,85,.33,'sine',.04);
      this.soundAt=g.elapsed+.09;
    }
    if(!this.intensity)return;
    this.lamp.position.copy(pos);this.lamp.position.y+=1.75;
    this.lamp.color.setHex(color);this.lamp.intensity=(heavy?13:6)*this.intensity;
    if(g.elapsed<(this.flareAt||0))return;
    this.flareAt=g.elapsed+.045;
    const group=this.effect(.26,(t,o)=>{
      o.scale.setScalar(.3+Math.sqrt(t)*(heavy?1.35:.86));
      for(const m of o.children)m.material.opacity=(1-t)*.78*this.intensity;
    });
    group.position.copy(pos);group.position.y+=1.4;group.quaternion.copy(g.camera.quaternion);
    for(let i=0;i<9;i++){
      const m=this.mesh(group,'plume',i%3?color:0xfffae7);
      const a=i*2.4;m.rotation.z=a;m.position.set(-Math.sin(a)*.58,Math.cos(a)*.58,0);
      m.scale.set(.055,.65,.055);
    }
  }
  eruption(pos,color,r=4){
    const g=this.g,center=pos.clone();
    if(!g.activeDungeon){
      g.world.bend?.set(pos.x,pos.z,g.elapsed);
      for(const obj of g.world.fragile||[]){
        if(!obj.visible||obj.position.distanceTo(pos)>r)continue;
        obj.visible=false;
        if(obj.userData.block)obj.userData.block.r=0;
        this.fragments(obj.position,0xb58154);
      }
      for(const tile of g.world.stream.tiles.values()){
        for(const m of tile.group.children){
          if(!m.userData.tree)continue;
          const mat=new T.Matrix4(),v=new T.Vector3();
          for(let i=0;i<m.count;i++){
            m.getMatrixAt(i,mat);v.setFromMatrixPosition(mat);
            if(v.distanceTo(pos)>r||!mat.elements[15])continue;
            m.setMatrixAt(i,new T.Matrix4().makeScale(0,0,0).setPosition(0,-500,0));
            m.instanceMatrix.needsUpdate=true;
            if(m.userData.trunk){
              const far=m.userData.farTree;
              m.getMatrixAt(i,mat);far.setMatrixAt(i,mat);far.instanceMatrix.needsUpdate=true;
              this.fragments(v,0x589953);
            }
          }
        }
      }
    }
    if(!this.intensity)return;
    const group=this.effect(1.7,(t,o)=>{
      for(const m of o.children)m.material.opacity=Math.min(.85,(1-t)*1.6)*this.intensity;
    });
    group.position.copy(center);group.position.y+=.09;
    for(let i=0;i<7;i++){
      let x=0,z=0;
      for(let j=0;j<3;j++){
        const a=i*tau/7+.45*Math.sin(i+j*3),len=r*(.22+.12*Math.random());
        const m=this.mesh(group,'slab',color);
        m.rotation.y=a;m.scale.set(.12-j*.035,.035,len);
        m.position.set(x+Math.sin(a)*len/2,0,z+Math.cos(a)*len/2);
        x+=Math.sin(a)*len;z+=Math.cos(a)*len;
      }
    }
    const ripple=this.effect(.52,(t,o)=>{
      o.scale.setScalar(.1+r*Math.sqrt(t));
      o.children[0].material.opacity=(1-t)*this.intensity;
    });
    ripple.position.copy(group.position);this.mesh(ripple,'ring',color).rotation.x=-Math.PI/2;
  }
  fragments(pos,color){
    if(!this.intensity)return;
    const group=this.effect(.8,(t,o)=>o.children.forEach((m,i)=>{
      m.position.set(Math.sin(i*4)*t*3,.3+Math.sin(Math.PI*t)*(2+i%4),Math.cos(i*4)*t*3);
      m.rotation.set(i+t*6,i-t*4,t*8);m.material.opacity=(1-t*t)*this.intensity;
    }));
    group.position.copy(pos);
    for(let i=0;i<10;i++)this.mesh(group,'slab',color).scale.set(.16,.18,.38+i%3*.16);
  }
  pages(pos){
    if(!this.intensity)return;
    const group=this.effect(1.1,(t,o)=>o.children.forEach((m,i)=>{
      const a=t*4+i*tau/8,r=1.1+t*2;
      m.position.set(Math.sin(a)*r,t*3+.4+Math.cos(a*2),Math.cos(a)*r);
      m.rotation.set(-.35,a,t);m.material.opacity=Math.sin(Math.PI*t)*this.intensity;
    }));
    group.position.copy(pos);
    for(let i=0;i<8;i++)this.mesh(group,'paper',0xffe6ac,0).scale.set(.7,1,1);
  }
  seal(pos,index){
    if(!this.intensity)return;
    const color=[hues.light,0xffdb9c,0x809cff,0x65efef,0xe39c4e,0xb078ff,hues.ice,
      hues.fire,hues.dark,0xffdd47,0xff3411,0xc33694,0xddaaff][index]||hues.light;
    const group=this.effect(1.35,(t,o)=>{
      o.rotation.y=t*3;
      for(const [i,m] of o.children.entries()){
        m.material.opacity=Math.sin(t*Math.PI)*this.intensity;
        if(i<2)m.scale.setScalar((i?4:3.3)*Math.min(1,t*6)*(1-t**4));
        else{
          const a=i*tau/12,r=3.5*(1-t**3);
          m.position.set(Math.sin(a)*r,.2+5*t**2,Math.cos(a)*r);
          m.rotation.set(.2,a,t*4);
        }
      }
    });
    group.position.copy(pos);group.position.y+=.13;
    for(let i=0;i<2;i++)this.mesh(group,'ring',color,0).rotation.x=Math.PI/2;
    for(let i=0;i<12;i++)this.mesh(group,i%3?'plume':'paper',color,0).scale.set(.4,.8,.36);
  }
  lance(e){
    if(!this.intensity)return;
    const o=this.effect(.48,(t,group)=>{
      group.position.y=e.pos.y+1+Math.pow(1-t,4)*10;
      group.children.forEach(m=>m.material.opacity=(1-t*t)*this.intensity);
    });
    o.position.copy(e.pos);o.position.y+=11;
    const shaft=this.mesh(o,'slab',0xffd055);
    shaft.scale.set(.07,4,.07);shaft.position.y=2.2;
    this.mesh(o,'plume',0xfff0a3).scale.set(.24,.91,.24);
    const cross=this.mesh(o,'plume',0xffd055);cross.position.y=.79;cross.scale.set(.63,.12,.1);
  }
  mantle(e,ice){
    if(!this.intensity)return;
    const token=e.mantle=(e.mantle||0)+1;
    const group=this.effect(ice?2.6:4.4,(t,o)=>{
      o.visible=e.alive&&e.mantle===token&&!!(ice?e.frost:e.burn);
      if(!o.visible)return;
      o.position.copy(e.model.root.position);
      o.children.forEach((m,i)=>{
        const a=i*2.4,h=(t*8+i*.37)%1;
        if(ice){
          m.position.set(.5*Math.sin(a),.75,.5*Math.cos(a));
          m.rotation.z=.24*Math.sin(a);
          m.material.opacity=.52*this.intensity*Math.min(1,e.frost*5);
        }else{
          m.position.set(.62*Math.sin(a+t*4),.28+h*1.8,.62*Math.cos(a+t*4));
          m.scale.set(.35*(1-h),.35+.55*Math.sin(h*Math.PI),.32*(1-h));
          m.material.opacity=(1-h*h)*this.intensity;
        }
      });
    });
    group.visible=false;
    for(let i=0;i<7;i++){
      const m=this.mesh(group,'plume',ice?0x59dfff:i%2?0xff4313:0xffae22,0);
      m.scale.set(.4,1+i%3*.24,.4);
      if(ice||i%3)m.material.blending=T.NormalBlending;
    }
  }
  finishBurst(pos,ice){
    if(!this.intensity)return;
    const color=ice?0x9feaff:0xff7623;
    const group=this.effect(.82,(t,o)=>o.children.forEach((m,i)=>{
      const a=i*2.4,r=(1-(1-t)**3)*(1.3+i%5*.44);
      m.position.set(Math.sin(a)*r,1+Math.sin(t*Math.PI)*(1+i%4*.55)-t*t,Math.cos(a)*r);
      m.rotation.set(a+t*8,a,t*10);
      m.material.opacity=(1-t*t)*this.intensity;
    }));
    group.position.copy(pos);
    for(let i=0;i<14;i++){
      const m=this.mesh(group,'plume',i%3?color:0xfff3c9);
      m.scale.set(.12,ice ? .5 : .23,.12);
      if(i%3)m.material.blending=T.NormalBlending;
    }
  }
  status(e,element){
    if(!e.isBoss&&!e.isDragon&&(element==="fire"||element==="ice"))return;
    if(!this.intensity||!hues[element])return;
    const tag=e.mark=(e.mark||0)+1;
    const group=this.effect(3,(t,o)=>{
      o.visible=e.alive&&e.mark===tag&&!!e.lastElement;
      o.position.copy(e.pos);o.rotation.y=t*6;
      o.children.forEach((m,i)=>{
        const h=(t*4+i*.28)%1;
        m.position.set(.66*Math.sin(i*2),element==='ice' ? .6 : h*1.85,.66*Math.cos(i*2));
        m.material.opacity=(1-t)*.72*this.intensity;
      });
    });
    for(let i=0;i<6;i++)this.mesh(group,'plume',hues[element],0).scale.set(.09,element==='ice' ? .85 : .32,.09);
  }
  reaction(pos,combo){
    const g=this.g;
    if(combo.id==='electro_shock')for(const e of g.enemies.filter(e=>e.alive&&e.pos.distanceTo(pos)<7).slice(0,5)){
      g.spawnLightningBolt(pos.clone().add(new T.Vector3(0,3,0)),e.pos.clone().add(new T.Vector3(0,1,0)));
    }
    if(combo.id==='soul_rend')this.pages(pos);
    if(combo.id==='shatter')this.fragments(pos,combo.color);
    if(!this.intensity)return;
    const swirl=['fire_tornado','blizzard'].includes(combo.id);
    const o=this.effect(swirl?1.5:.65,(t,group)=>group.children.forEach((m,i)=>{
      const u=swirl?(t*2+i*.14)%1:t;
      m.position.y=.2+u*(swirl?5:1.75);
      m.rotation.set(Math.PI/2+Math.sin(i)*.15,0,i+t*11);
      m.scale.setScalar(.45+u*(swirl?2:combo.aoeRadius));
      m.material.opacity=(1-u)*(1-t)*this.intensity;
    }));
    o.position.copy(pos);
    for(let i=0;i<7;i++)this.mesh(o,'arc',i%2?combo.color:0xffecd4,0);
  }
  ascend(light){
    const g=this.g;
    const kit=g.models.ascension?.scene;
    const template=kit?.getObjectByName(light?'AscensionWing':'AscensionHorn');
    const group=this.effect(15,(t,o)=>{
      o.position.copy(g.player.pos);o.rotation.y=g.player.yaw;
      o.children.forEach((m,i)=>{
        if(m.userData.ascended){
          const {sign,j}=m.userData;
          const f=Math.min(1,t*24,(1-t)*13);
          const size=(light? .86-j*.12:1)*f*(.65+.35*this.intensity);
          m.scale.set(sign*size,size,size);
          m.rotation.z=light?sign*(.57-j*.65+.12*Math.sin(t*46+j)):0;
          m.rotation.y=light?sign*(.35+.24*Math.cos(t*46+j)):0;
          return;
        }
        m.material.opacity=Math.min(1,t*20,(1-t)*20)*.64*this.intensity;
        if(i===0)m.rotation.z=t*12;
        else m.position.y=m.userData.y+.16*Math.sin(t*60+i*.12);
      });
    });
    const ring=this.mesh(group,'ring',light?hues.light:hues.fire,0);
    ring.position.set(0,2.1,-.72);ring.scale.setScalar(1.3);
    if(template){
      for(const sign of light?[-1,1]:[1])for(let j=0;j<(light?3:1);j++){
        const part=template.clone();
        part.userData={ascended:true,sign,j};
        if(light)part.position.set(.19*sign,1.78-j*.2,-.37);
        part.traverse(m=>{
          if(!m.isMesh)return;
          m.material=m.material.clone();
          m.material.side=T.DoubleSide;
          m.material.emissive.copy(m.material.color);
          m.material.emissiveIntensity=light ? .27 : 1.6;
        });
        group.add(part);
      }
      return;
    }
    for(const sign of [-1,1])for(let j=0;j<(light?3:1);j++)for(let i=0;i<7;i++){
      const m=this.mesh(group,'plume',light?(i%2?0xffdc74:0xfffbdc):0xff4815,0);
      const a=light ? .6+j*.76+i*.06 : .3+i*.06;
      const len=light?1.9-i*.13:.7;
      m.scale.set(.12,len,.09);m.rotation.z=-sign*a;
      m.position.set(sign*(.37+len*Math.sin(a)),1.6+len*Math.cos(a)+(light ? .75-j*.55 : .62),-.55-i*.09);
      m.userData.y=m.position.y;
    }
  }
}
