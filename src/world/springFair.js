import * as T from 'three';
import {painted} from '../engine/painted.js';

const tau=Math.PI*2;
const gold=0xffc257,wood=0x663747,ivory=0xfff1c0,azure=0x19b7c8,red=0xe63860;
const colors=[red,gold,azure,ivory,0x974aba];

function orchard(pink){
  const leaves=pink?[0xc54e79,0xf57d9c,0xffacc2,0xffd0db]:[0x187564,0x43af6e,0x91cf47,0xd4e35d];
  const parts=[['bell',wood,0,2,0,.49,2.1,.48],['bell',0x935335,0,.47,0,.76,.53,.74]];
  for(let i=0;i<7;i++){
    const a=2.4*i,x=Math.cos(a),z=Math.sin(a);
    parts.push(['bell',wood,x*.88,3.54,z*.88,.256,1.66,.25,0,-a,-.83]);
    for(let k=0;k<3;k++){
      const r=2.12-k*.58;
      parts.push(['puff',leaves[k],x*r,4.35+k*.84+Math.sin(i)*.45,z*r,1.94,1.37,1.97,a,i,.17]);
      parts.push(['bud',leaves[k+1],x*(r+1.31),4.67+k*.86+Math.sin(i)*.45,z*(r+1.31),.72,.59,.79]);
    }
  }
  parts.push(['bud',leaves[3],0,6.83,0,1.93,1.54,1.92]);
  for(let i=0;i<18;i++){
    const a=i*2.4,x=Math.cos(a),z=Math.sin(a);
    parts.push(['bud',0x38845d,x*1.04,.24,z*1.04,.51,.34,.47],
      ['bud',colors[i%4],x*1.23,.57,z*1.23,.17,.16,.17]);
  }
  return painted(parts);
}

function bunting(span){
  const list=[];
  for(const s of [-1,1]){
    list.push(['tube',wood,s*span,3,0,.095,3,.095],['gem',gold,s*span,6.16,0,.27,.54,.27]);
  }
  for(let i=0;i<22;i++){
    const f=(i+.5)/22,x=span*(2*f-1),y=5.94-1.23*Math.sin(Math.PI*f);
    const slope=-1.23*Math.PI*Math.cos(Math.PI*f)/(2*span);
    list.push(['cube',wood,x,y,0,span/20,.034,.034,0,0,slope],
      ['cone',colors[i%5],x,y-.39,0,span/25,.39,.048,0,0,Math.PI+slope]);
  }
  return painted(list);
}

export function marketStall(color=red){
  const parts=[['cube',wood,0,.57,.67,2.1,.56,.52],['cube',gold,0,1.14,.67,2.2,.06,.57],
    ['cube',wood,0,1.19,-1,2.08,.14,.33]];
  for(const s of [-1,1])for(const k of [-1,1]){
    parts.push(['tube',wood,s*2.08,1.54,k*1.04,.086,1.55,.086],
      ['tube',gold,s*2.08,2.72,k*1.04,.12,.1,.12]);
  }
  for(let i=0;i<9;i++){
    const x=(i-4)*.52,c=i%2?ivory:color;
    for(const s of [-1,1])parts.push(['cube',c,x,3.39,s*.83,.265,.08,.96,s*.46]);
    parts.push(['bud',c,x,2.97,1.67,.28,.27,.12]);
    const potion=[azure,red,gold][i%3];
    parts.push(['bud',potion,x*.87,1.59,-1,.18,.24,.18],['tube',gold,x*.87,1.85,-1,.09,.08,.09]);
  }
  for(let i=0;i<36;i++){
    const x=(i%12-5.5)*.32;
    parts.push(['bud',x<-.65?0x9bd843:x<.65?red:gold,x,1.34+.055*Math.sin(i),.33+Math.floor(i/12)*.32,.18,.17,.18]);
  }
  return painted(parts);
}

function balloon(color){
  const parts=[['oval',color,0,0,0,2.66,3.28,2.66],
    ['tube',gold,0,-.17,0,2.68,.112,2.68],
    ['bell',wood,0,-4.88,0,.94,.58,.94,Math.PI],
    ['tube',gold,0,-4.29,0,.98,.088,.98],
    ['bell',gold,0,-2.9,0,1.19,.33,1.19,Math.PI],
    ['gem',gold,0,3.39,0,.26,.56,.26]];
  for(let i=0;i<8;i++){
    const a=tau*i/8;
    parts.push(['oval',ivory,Math.sin(a)*1.3,0,Math.cos(a)*1.3,.51,3.12,1.48,0,a],
      ['tube',wood,Math.sin(a)*.89,-3.69,Math.cos(a)*.89,.038,.74,.038],
      ['gem',gold,Math.sin(a)*2.72,-.16,Math.cos(a)*2.72,.23,.47,.23]);
  }
  return painted(parts);
}

function fountain(scene,x,y,z,animations){
  const parts=[];
  for(const [r,h] of [[4.29,.94],[4.5,.32],[.75,2.23],[2.12,3.14]]){
    parts.push(['ring',gold,0,h,0,r,r,.82,Math.PI/2]);
  }
  for(let i=0;i<12;i++){
    const a=i*tau/12;
    parts.push(['gem',azure,Math.sin(a)*4.37,.64,Math.cos(a)*4.37,.24,.31,.2,0,a]);
  }
  for(let i=0;i<3;i++)parts.push(['ring',gold,0,4.41,0,1.24,1.24,.61,.41,i*Math.PI/3]);
  const trim=painted(parts);
  trim.position.set(x,y,z);
  scene.add(trim);
  const water=new T.InstancedMesh(new T.SphereGeometry(1,6,4),
    new T.MeshBasicMaterial({color:0x84f5ff,transparent:true,opacity:.78,depthWrite:false}),144);
  water.position.copy(trim.position);
  water.boundingSphere=new T.Sphere(new T.Vector3(0,2,0),5);
  const o=new T.Object3D();
  scene.add(water);
  animations.push(t=>{
    for(let i=0;i<144;i++){
      const a=Math.floor(i/12)*tau/12,u=(i%12+t*12)%12/12;
      const r=1.69+u*1.84;
      o.position.set(Math.sin(a)*r,3.24+u*2.5-u*u*4.68,Math.cos(a)*r);
      o.scale.set(.088,.09+.19*u,.088);
      o.updateMatrix();water.setMatrixAt(i,o.matrix);
    }
    water.instanceMatrix.needsUpdate=true;
  });
}

export function springFair(scene,height,colliders,animations,city){
  const trees=[orchard(false),orchard(true)];
  const set=(obj,x,z,h=0)=>{obj.position.set(x,height(x,z)+h,z);scene.add(obj)};
  const place=(x,z,i,scale)=>{
    if(colliders.some(c=>Math.hypot(x-c.x,z-c.z)<c.r+1))return;
    const tree=trees[i%2].clone();
    tree.rotation.y=i*1.2;
    tree.scale.setScalar(scale);
    set(tree,x,z);
    colliders.push({x,z,r:.58*scale});
  };
  const {x,z}=city;
  for(const s of [-1,1]){
    for(const [i,d] of [-32,-17,-5,9,24].entries())place(x+s*(i%2?17:12),z+d,i,1.19);
    for(let i=0;i<10;i++){
      const pz=60+i*14,px=s*(7+2*Math.sin(i));
      if(height(px,pz)>0)place(px,pz,i,.86+i%3*.13);
    }
  }
  for(const [i,[tx,tz]] of [[-5,24],[6,26],[8,43],[-12,39],[-14,57],[21,47],[23,68],[-22,36],[40,36],[51,21]].entries()){
    place(tx,tz,i,.78+i%3*.14);
  }
  for(const [cx,cz,w] of [[0,30,7],[x,z-10,11],[x,z+16,11],[34,68,9]]){
    set(bunting(w),cx,cz);
    for(const s of [-1,1])colliders.push({x:cx+s*w,z:cz,r:.13});
  }
  for(const side of [-1,1]){
    const shop=marketStall(side<0?azure:red);
    shop.rotation.y=-side*.89;
    set(shop,x+side*11,z+.5,.14);
    colliders.push({x:x+side*11,z:z+.5,r:1.75});
  }
  // Flower clusters along the approach and the town gardens.
  const bouquet=[];
  for(let i=0;i<8;i++){
    const x=Math.cos(i*2.4)*i*.092,z=Math.sin(i*2.4)*i*.092,h=.25+.09*Math.sin(i);
    bouquet.push(['bud',0x328c45,x,.06,z,.13,.22,.11,0,0,i%2 ? .42 : -.42],
      ['bud',i%3===0?ivory:i%3===1?gold:0xfa77ac,x,h,z,.112,.091,.112]);
  }
  const sprig=painted(bouquet);
  const flowers=new T.InstancedMesh(sprig.geometry,sprig.material,140);
  const o=new T.Object3D();
  let n=0;
  for(let i=0;i<70;i++)for(const side of [-1,1]){
    const z=21+i*2.52,x=side*(4.4+1.4*Math.cos(i*2.3)+i%4);
    const y=height(x,z);
    if(y<.3||Math.abs(height(x+.65,z)-y)>.18||Math.abs(height(x,z+.65)-y)>.18||colliders.some(c=>Math.hypot(x-c.x,z-c.z)<c.r+.9))continue;
    o.position.set(x,y,z);o.rotation.y=i;o.updateMatrix();
    flowers.setMatrixAt(n++,o.matrix);
  }
  flowers.count=n;
  scene.add(flowers);
  fountain(scene,x,height(x,z)+.12,z+6,animations);
  const balloons=[balloon(red),balloon(azure)];
  for(const [i,[bx,bz,h]] of [[-19,4,15],[24,88,22],[-13,205,20],[26,240,26],[-23,272,18],[42,-44,27]].entries()){
    const b=balloons[i%2].clone();
    set(b,bx,bz,h);
    const y=b.position.y;
    animations.push(t=>{b.position.y=y+Math.sin(t*.47+i)*1.14;b.rotation.y=t*.13+i;b.rotation.z=.064*Math.sin(t*.63+i)});
  }
}
