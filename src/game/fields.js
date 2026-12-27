import * as T from 'three';

const near=(a,b,r)=>(a.x-b.x)**2+(a.z-b.z)**2<=r*r;
const canHit=e=>e.alive&&!e.untouchable;
const chest=p=>p.clone().add(new T.Vector3(0,1.3,0));

export class Fields {
  constructor(g){
    this.g=g;
    this.fires=[];
    this.clock=0;
    this.nextCast=0;
    this.wet=new WeakMap();
    this.tiles=new T.InstancedMesh(new T.CylinderGeometry(1,1,.16,6),
      new T.MeshStandardMaterial({color:0x9beaff,emissive:0x185478,roughness:.22,transparent:true,opacity:.88}),21);
    this.flames=new T.InstancedMesh(new T.OctahedronGeometry(1),
      new T.MeshBasicMaterial({transparent:true,depthWrite:false,opacity:.84}),120);
    this.dummy=new T.Object3D();
    for(const mesh of [this.tiles,this.flames]){
      mesh.count=0;
      mesh.frustumCulled=false;
      mesh.visible=false;
      g.scene.add(mesh);
    }
  }

  mount(bar){
    for(const [ice,text] of [[true,'❄ Ледяной мост [,]'],[false,'🔥 Поджечь траву [.]']]){
      const button=document.createElement('button');
      button.className='modern-btn';
      button.style.gridColumn='span 5';
      button.textContent=text;
      button.title=ice?'Направь камеру на воду · 12 маны':'Огонь перед героем · 12 маны. Ветер создаёт смерч.';
      button.onclick=()=>this.cast(ice);
      bar.append(button);
    }
  }

  clear(){
    this.fires.length=0;
    this.bridge=null;
    this.vortex=null;
    this.nextCast=0;
    this.wet=new WeakMap();
    this.tiles.visible=this.flames.visible=false;
  }

  water(x,z){
    const g=this.g;
    if(g.activeDungeon)return null;
    const river=g.world.river;
    if(river&&x>=river.min.x&&x<=river.max.x&&z>=river.min.z&&z<=river.max.z)return river.max.y;
    const h=g.getGroundY(x,z),p=g.world.pond.position;
    if((p.x-x)**2+(p.z-z)**2<7.8**2&&h<p.y+.15)return p.y;
    return h<-1.8 ? -1.84 : null;
  }

  floor(x,z){
    return this.bridge?.points.find(p=>(x-p.x)**2+(z-p.z)**2<1.17**2)?.y;
  }

  savePosition(){
    const p=this.g.player.pos;
    return this.bridge&&this.g.getGroundY(p.x,p.z)<-1.6 ? this.bridge.shore : p;
  }

  cast(ice){
    const g=this.g,p=g.player;
    if(!g.started||g.modalOpen||p.dead||g.airshipFlight||g.wingFlightSys?.flying||
      g.keys.guard||g.silentUntil>g.elapsed||this.nextCast>this.clock)return;
    if(g.activeDungeon)return g.showBanner('Заклинания местности доступны под открытым небом.');
    if(p.mana<12)return g.showBanner('Нужно 12 маны.');
    const at=i=>p.pos.clone().add(new T.Vector3(-Math.sin(g.camYaw)*i,0,-Math.cos(g.camYaw)*i));
    if(ice){
      if(g.getGroundY(p.pos.x,p.pos.z)<-1.6)return g.showBanner('Новый мост можно создать только с берега.');
      const points=[];
      for(let i=0;i<=20;i++){
        const v=at(i),y=this.water(v.x,v.z);
        if(y===null)continue;
        v.y=y+.2;
        points.push(v);
      }
      if(!points.length)return g.showBanner('Направь камеру на озеро или море.');
      this.bridge={shore:p.pos.clone(),points,end:this.clock+12};
      this.tiles.count=points.length;
      points.forEach((v,i)=>{
        this.dummy.position.copy(v);
        this.dummy.rotation.set(0,i*.7,0);
        this.dummy.scale.set(1.38,1,1.38);
        this.dummy.updateMatrix();
        this.tiles.setMatrixAt(i,this.dummy.matrix);
      });
      this.tiles.instanceMatrix.needsUpdate=true;
      this.tiles.visible=true;

      g.spawnShockwave(points[0],2.5,0x88eaff);
    }else{
      if([6,5,4,7,3].some(i=>g.hollows?.light(at(i)))){
        g.showBanner('Фитиль горит! Отойди от бочек.');
      }else if(![5,4,6,3,7].some(i=>this.ignite(at(i))))return g.showBanner('Нужна сухая трава перед героем.');
      else g.showBanner('Трава горит! Пятый удар или камень Воздуха создаст смерч.');
    }
    p.mana-=12;
    if(ice&&!g.hollows?.freeze(this.bridge.points))g.showBanner('Ледяной мост · 12 с. Успей вернуться на сушу!');
    this.nextCast=this.clock+2;
    g.hero.playAnim('Spellcast_Raise',.08,true);
  }

  ignite(pos,generation=0){
    const g=this.g;
    if(g.activeDungeon||this.fires.length>=9||this.water(pos.x,pos.z)!==null)return false;
    const grass=g.world.grassInst,mat=grass.instanceMatrix.array;
    let best=2.3**2,point;
    for(let i=0;i<grass.count;i++){
      const x=mat[16*i+12],z=mat[16*i+14],d=(pos.x-x)**2+(pos.z-z)**2;
      if(d>=best||this.fires.some(f=>near(f,{x,z},1.7))||this.water(x,z)!==null)continue;
      if(this.water(x+1.4,z)!==null||this.water(x-1.4,z)!==null||
        this.water(x,z+1.4)!==null||this.water(x,z-1.4)!==null)continue;
      point=new T.Vector3(x,g.getGroundY(x,z),z);
      best=d;
    }
    if(!point)return false;
    Object.assign(point,{end:this.clock+5,next:this.clock+.8,generation});
    this.fires.push(point);
    return true;
  }

  impact(type,pos,radius=3){
    const g=this.g;
    if(type==='fire'){g.hollows?.light(pos,radius);this.ignite(pos)}
    if(type==='water'){
      this.fires=this.fires.filter(f=>!near(f,pos,radius));
      if(this.vortex&&near(this.vortex,pos,radius))this.vortex=null;
      for(const e of g.enemies)if(canHit(e)&&near(e.pos,pos,radius)){
        e.burn=null;
        this.wet.set(e,this.clock+10);
      }
    }
    if(type==='air'){
      const source=this.fires.find(f=>near(f,pos,radius+1.6));
      if(!source)return;
      this.fires=this.fires.filter(f=>!near(f,source,4));
      const dir=source.clone().sub(g.player.pos).setY(0).normalize();
      this.vortex=Object.assign(source.clone(),{dir,end:this.clock+3,next:this.clock});
      g.showBanner('Огненный смерч · 3 с');
    }
    if(type==='lightning'){
      const wet=g.enemies.filter(e=>canHit(e)&&near(e.pos,pos,radius+5)&&
        (this.wet.get(e)>this.clock||this.water(e.pos.x,e.pos.z)!==null));
      let from=chest(pos);
      for(const e of wet.slice(0,6)){
        this.wet.delete(e);
        const to=chest(e.pos);
        if(from.distanceToSquared(to)<.1)from.y+=4;
        g.spawnLightningBolt(from,to);
        from=to;
        g.damageEnemy(e,18+g.player.level*2,false,'reaction');
        if(e.alive&&!e.isBoss&&!e.isDragon)e.stunTimer=Math.max(e.stunTimer||0,1.2);
      }
      if(wet.length)g.showBanner('Разряд по воде · целей '+Math.min(6,wet.length));
    }
  }

  update(dt){
    const g=this.g,p=g.player;
    this.clock+=dt;
    if(this.bridge){
      const left=this.bridge.end-this.clock;
      this.tiles.material.opacity=left<3 ? .58+.3*Math.cos(left*9):.88;
      if(left<3&&!this.bridge.warned){
        this.bridge.warned=true;
        g.showBanner('Лёд тает! Осталось 3 секунды.');
      }
      if(left<=0){
        if(!g.airshipFlight&&!g.wingFlightSys?.flying&&this.floor(p.pos.x,p.pos.z)!=null&&g.getGroundY(p.pos.x,p.pos.z)<-1.6){
          p.pos.copy(this.bridge.shore);
          p.velY=0;
          g.hero.root.position.copy(p.pos);
        }
        this.tiles.visible=false;
        this.bridge=null;
      }
    }
    if(!this.fires.length&&!this.vortex){this.flames.visible=false;return}
    const t=this.clock;
    this.fires=this.fires.filter(f=>f.end>t);
    for(const f of this.fires){
      if(f.generation<2&&!f.spread&&t>=f.next){
        f.spread=true;
        for(const sign of [-1,1])this.ignite({x:f.x+2.6*sign,z:f.z+1},f.generation+1);
      }
    }
    const v=this.vortex;
    if(v){
      v.addScaledVector(v.dir,dt*2.7);
      v.y=g.getGroundY(v.x,v.z);
      if(t>=v.end||this.water(v.x,v.z)!==null)this.vortex=null;
    }

    for(const zone of this.vortex?[this.vortex,...this.fires]:this.fires){
      if(t<zone.next)continue;
      const wind=zone===this.vortex;
      zone.next=t+(wind ? .5:.8);
      if(wind)g.battle.art.reaction(zone,{id:'fire_tornado',color:0xff651a,aoeRadius:3});
      for(const e of g.enemies){
        if(!canHit(e)||!near(e.pos,zone,wind?3:1.9)||e.fieldHit>t)continue;
        if(this.water(e.pos.x,e.pos.z)!==null||this.wet.get(e)>t)continue;
        e.fieldHit=t+.44;
        g.damageEnemy(e,(wind?12:4)+Math.floor(p.level*.6),false,'burn');
        if(g.modalOpen||g.activeDungeon)return;
      }
    }
    let n=0;
    const flame=(x,y,z,s,hue)=>{
      const o=this.dummy;
      o.position.set(x,y,z);
      o.scale.set(s*.38,s,s*.38);
      o.rotation.set(.16*Math.sin(n+t),t,.24*Math.cos(n+t));
      o.updateMatrix();
      this.flames.setMatrixAt(n,o.matrix);
      this.flames.setColorAt(n++,hue);
    };
    for(const f of this.fires)for(let i=0;i<9;i++){
      const a=i*2.4,r=i*.15,s=.48+.24*Math.sin(i+t*10);
      flame(f.x+Math.sin(a)*r,f.y+s*.63,f.z+Math.cos(a)*r,s,i%2?gold:red);
    }
    if(this.vortex)for(let i=0;i<36;i++){
      const h=(i/36+t*.8)%1,a=h*13+t*6,r=.4+h*1.6;
      flame(v.x+Math.sin(a)*r,v.y+h*4,v.z+Math.cos(a)*r,.65,i%3?red:gold);
    }
    this.flames.visible=n>0;
    this.flames.count=n;
    this.flames.instanceMatrix.needsUpdate=true;
    if(n)this.flames.instanceColor.needsUpdate=true;
  }
}
const gold=new T.Color(0xffbf32),red=new T.Color(0xff4711);
