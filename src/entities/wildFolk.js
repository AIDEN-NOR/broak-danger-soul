import * as T from 'three';
import {painted} from '../engine/painted.js';

const amber=0xffb637,ivory=0xffefbf,bark=0x6e3a32,ink=0x271531,leaf=0x57b943;
const templates=new Map();
function make(imp){
  const coat=imp?0x297460:0x38264f,trim=imp?0xe45221:0xd42e58;
  const face=[
    ['oval',coat,0,.09,-.05,.55,.53,.49],
    ['oval',imp?bark:ink,0,.04,.16,.49,.42,.394],
    ['gem',amber,0,.274,.51,.077,.124,.047],
    ['bud',ink,0,-.14,.533,.121,.046,.026]
  ];
  const body=[
    ['bell',coat,0,.84,0,.39,.39,.294],
    ['tube',bark,0,.707,0,.388,.079,.283],
    ['cube',amber,0,.706,.283,.071,.061,.03],
    ['oval',trim,0,1.165,0,.53,.16,.404],
    ['gem',amber,0,1.093,.393,.084,.111,.056]
  ];
  const limbs=[];
  for(const s of [-1,1]){
    face.push(['oval',imp?0xffdc53:0xff744b,s*.193,.052,.517,.106,.064,.043,0,s*.3,s*.39],
      ['bud',ivory,s*.19,.067,.554,.044,.026,.016],
      ['cone',ivory,s*.087,-.173,.55,.035,.063,.033,Math.PI],
      ['bud',imp?0x9b5932:0x727692,s*.32,.206,.436,.247,.067,.091,0,s*.25,s*.44],
      ['gem',imp?0xd48840:0x98b1c8,s*.391,-.105,.409,.098,.207,.096,0,s*.4,-s*.55]);
    // Branching leaf crown or a layered winter ruff.
    for(let i=0;i<3;i++){
      if(imp){
        face.push(['plume',[0x247e46,leaf,0xbfe355][i],s*(.33-.124*i),.479+i*.055,.199,
          .134,.286,.121,0,s*.28,-s*(.97-.366*i)]);
        body.push(['plume',i===1?0xf9cb42:leaf,s*(.113+.104*i),.947+i*.031,.335-i*.052,
          .093,.196,.064,0,s*.27,-s*(2.91-i*.32)]);
      }else{
        face.push(['plume',[0x8478aa,0xb5bce5,0xe4eeff][i],s*(.485-.069*i),.056-i*.094,.18+i*.102,
          .129,.219,.087,0,s*.34,-s*(1.93+i*.29)]);
        body.push(['plume',i===1?0x903059:trim,s*(.126+i*.128),1.089,.36-i*.058,
          .108,.188,.071,0,s*.24,-s*(2.99-i*.33)]);
      }
    }
    if(imp){
      face.push(['cone',leaf,s*.59,.145,0,.154,.349,.09,0,0,-s*1.25],
        ['bell',bark,s*.413,.491,-.08,.111,.284,.107,0,0,-s*.45],
        ['cone',ivory,s*.524,.803,-.082,.08,.157,.078,0,0,s*.07],
        ['cone',bark,s*.602,.62,-.08,.064,.185,.054,0,0,-s*.85],
        ['bud',0x91d645,s*.623,.742,-.093,.092,.17,.061,0,0,-s*.94]);
      for(let j=0;j<3;j++){
        body.push(['gem',j%2?leaf:0xbadb43,s*(.14+j*.113),.924,.27-j*.067,.14,.215,.086,0,0,s*.51]);
      }
    }else{
      face.push(['cone',coat,s*.335,.543,-.046,.224,.322,.2,0,0,-s*.25],
        ['cone',trim,s*.34,.57,.047,.131,.23,.133,0,0,-s*.25],
        ['gem',0xd6deec,s*.207,-.038,.501,.157,.059,.059,0,s*.26,s*.33]);
      body.push(['bell',0x493365,s*.38,1.091,0,.19,.132,.24,0,0,-s*.24]);
    }
    const arm=[['bell',coat,0,-.192,0,.146,.231,.155],
      ['tube',amber,0,-.32,0,.148,.036,.16],
      ['bud',imp?bark:ink,0,-.465,.025,.134,.159,.138]];
    if(!imp&&s===-1)arm.push(['tube',bark,0,-.442,.159,.045,.211,.045,1.34],
      ['cube',amber,0,-.411,.325,.189,.044,.054],
      ['gem',0xb7eaff,0,-.3,.687,.109,.42,.052,1.23],
      ['gem',ivory,0,-.16,.981,.06,.18,.036,.91]);
    if(imp)for(let k=-1;k<=1;k++)arm.push(['cone',ivory,k*.074,-.57,.108,.043,.1,.041,2.52]);
    limbs.push(painted(arm),painted([['tube',ink,0,-.163,0,.127,.19,.128],
      ['bell',bark,0,-.325,0,.151,.117,.158],['bud',imp?bark:ink,0,-.431,.061,.162,.106,.221]]));
  }
  if(imp)for(let j=-2;j<=2;j++)face.push(['bud',j%2?leaf:0xb4dc49,j*.128,.501,.184,.128,.249,.114,.4,0,-j*.41]);
  else body.push(['cube',trim,.37,1.015,-.46,.103,.057,.477,-.42,-.45],['gem',amber,.571,.822,-.886,.127,.101,.092]);
  return [painted(body),painted(face),...limbs];
}

let phase=0;
export function wildFolk(type){
  const imp=type==='imp';
  if(!templates.has(type))templates.set(type,make(imp));
  const [body,head,...limbs]=templates.get(type).map(m=>m.clone());
  const root=new T.Group(),meshRoot=new T.Group(),baseScale=imp ? .87:1.04;
  root.add(meshRoot);meshRoot.scale.setScalar(baseScale);
  meshRoot.add(body);body.add(head);head.position.y=1.54;
  limbs.forEach((m,i)=>{
    body.add(m);
    m.position.set((i<2?-1:1)*(i%2 ? .17:.425),i%2 ? .542:1.1,0);
  });
  let t=phase+=.73,running=false,attack=0;
  const mixer={update(dt){
    t+=dt;
    attack=Math.max(0,attack-dt);
    const step=running?Math.sin(10*t):0;
    const swing=Math.sin((1-attack/.68)*Math.PI);
    body.position.y=.022+.024*Math.sin(t*4)+.097*Math.abs(step);
    body.rotation.x=.07+(running ? .14:0)+swing*.25;
    head.rotation.z=.074*Math.sin(t*2.7);
    head.rotation.y=.12*Math.sin(t*1.8);
    limbs.forEach((m,i)=>{
      const s=i<2?-1:1;
      m.rotation.z=i%2?0:s*(.32+.075*Math.cos(t*3));
      m.rotation.x=i%2?s*step*.71:-.29-s*step*.53-swing*(i===0?1.86:.6);
    });
  }};
  mixer.update(0);
  return {root,meshRoot,baseScale,mixer,playAnim(name,fade,once){
    running=name.startsWith('Running');
    if(once||name.includes('Attack'))attack=.68;
  }};
}
