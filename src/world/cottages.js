import * as T from 'three';
import {painted} from '../engine/painted.js';

const kits=new Map();
const wood=0x613943,frame=0x914933,gold=0xffb640,cream=0xffe6af,stone=0x75647b;
const glass=new T.MeshStandardMaterial({vertexColors:true,emissive:0xff9a30,emissiveIntensity:2.55});
export function cottage(key,region){
  const id=key+region;
  if(kits.has(id))return kits.get(id).clone();
  const inn=key==='city_tavern',hut=key==='izba',tall=inn||key==='city_house_b';
  const roof=region==='ice'?0x457cad:region==='gold'?0x229c99:hut?0x287a98:inn?0xb73456:tall?0x70489f:0xd85435;
  const edge=region==='ice'?0xc2ecff:hut?0x39b6b9:inn?0xf46d52:gold;
  const w=hut?3.16:inn?4.7:3.85,d=hut?2.89:3.66,h=tall?5.96:3.84;
  const pieces=[],panes=[];
  const block=(c,x,y,z,a,b,f,rot=0)=>pieces.push(['cube',c,x,y,z,a,b,f,0,0,rot]);
  block(stone,0,.24,0,w+.12,.41,d+.12);
  block(cream,0,h/2+.24,0,w,h/2-.24,d);
  if(tall)block(0xffda95,0,4.59,0,w+.21,1.39,d+.21);
  for(const sign of [-1,1]){
    for(const k of [-1,1]){
      block(wood,sign*w,h/2,k*d,.164,h/2,.165);
      if(tall)block(wood,sign*(w+.21),4.59,k*(d+.21),.154,1.43,.154);
    }
    for(const y of [.72,3.15,h-.15]){
      block(wood,0,y,sign*(d+.1),w+.32,.114,.19);
      block(wood,sign*(w+.1),y,0,.19,.114,d+.31);
    }
  }
  function windowAt(x,y,z,side){
    const c=Math.cos(side),s=Math.sin(side);
    function part(list,kind,color,dx,dy,dz,a,b,f){
      list.push([kind,color,x+dx*c+dz*s,y+dy,z-dx*s+dz*c,a,b,f,0,side]);
    }
    part(pieces,'cube',wood,0,0,0,.658,.808,.13);
    part(panes,'cube',0xffda73,0,0,.134,.54,.67,.023);
    part(pieces,'cube',frame,0,0,.18,.054,.691,.046);
    part(pieces,'cube',frame,0,.166,.18,.579,.055,.046);
    part(pieces,'cube',roof,0,.85,.115,.808,.105,.36);
    part(pieces,'cube',frame,0,-.8,.18,.73,.147,.31);
    for(let i=-2;i<=2;i++){
      part(pieces,'bud',0x398951,i*.252,-.6,.37,.22,.155,.2);
      part(pieces,'bud',i%2?0xff7185:0xffcd38,i*.252,-.48,.43,.127,.118,.123);
    }
  }
  for(const s of [-1,1]){
    for(const k of [-1,1]){
      windowAt(s*(w-.94),1.95,k*(d+.04),k===1?0:Math.PI);
      windowAt(s*(w+.04),1.95,k*1.52,s*Math.PI/2);
      if(tall)windowAt(s*(w+.25),4.61,k*1.52,s*Math.PI/2);
    }
    if(tall)for(const k of [-1,0,1])windowAt(k*w*.62,4.61,s*(d+.25),s===1?0:Math.PI);
    block(wood,0,1.4,d+.06,1.02,1.41,.148);
    block(wood,s*1.22,h*.5,d+.09,.112,h*.5,.135);
    block(wood,s*(w-1.42),h-.71,d+.29,.095,.793,.108,-s*.75);
  }
  for(let i=-3;i<=3;i++)block(frame,i*.252,1.33,d+.22,.118,1.29,.041);
  block(stone,0,.107,d+.54,1.26,.152,.59);
  pieces.push(['bud',gold,.54,1.31,d+.341,.114,.114,.114]);
  block(roof,0,2.95,d+.575,1.4,.15,.86);
  block(gold,0,2.9,d+1.42,1.42,.054,.048);
  // Stepped gables sit under overlapping pitched roof courses.
  const tan=.755,ang=Math.atan(tan),ridge=h+w*tan;
  for(let i=0;i<16;i++){
    const step=w*tan/16;
    block(cream,0,h+(i+.5)*step,0,w*(1-i/16),step*.515,d+.03);
  }
  for(const s of [-1,1]){
    block(wood,0,h,d*s,w+.62,.156,.25);
    for(let i=0;i<7;i++){
      const dx=(w+.78)/7,x=(i+.5)*dx,y=ridge-x*tan;
      block(roof,s*x,y,0,dx*.727,.18,d+.82,-s*ang);
      block(i===6?edge:roof,s*(x+dx*.44),y-dx*.44*tan+.09,0,dx*.141,.125,d+.86,-s*ang);
    }
    for(const k of [-1,1])
      block(wood,s*(w+.71)*.5,ridge-(w+.71)*tan*.5,k*(d+.84),(w+.79)*.63,.143,.104,-s*ang);
    const y=h+1.08,z=s*(d+.16);
    panes.push(['tube',0xffed94,0,y,z,.59,.056,.59,Math.PI/2]);
    pieces.push(['ring',wood,0,y,z+s*.068,.68,.68,1.25]);
    for(const k of [-1,1])block(wood,0,y,z+s*.13,.046,.64,.06,k*.785);
    pieces.push(['gem',gold,0,ridge+.13,s*(d+.75),.18,.54,.18]);
  }
  block(wood,0,ridge+.09,0,.208,.18,d+.92);
  block(stone,w*.53,ridge-.63,-1.18,.446,1.62,.453);
  block(frame,w*.53,ridge+1,-1.18,.552,.149,.56);
  if(inn||hut){
    block(wood,1.48,3.18,d+.93,.069,.08,1.14);
    block(roof,1.48,2.54,d+1.77,.57,.511,.095);
    pieces.push(['ring',gold,1.48,2.54,d+1.89,.44,.44,.62],
      ['bud',cream,1.48,2.54,d+1.97,.115,.352,.04,0,0,-.54]);
  }
  const building=painted(pieces),windows=painted(panes);
  windows.material=glass;
  building.add(windows);
  kits.set(id,building);
  return building.clone();
}
