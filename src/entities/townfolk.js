import * as T from 'three';
import {painted} from '../engine/painted.js';

const gold=0xffbc47,cream=0xfff0ce,ink=0x291e36,boot=0x572f34;
const colors={
  monk:[0xe8c992,0x985424,0xad7147,0xfcc087],
  seer:[0x5c3497,0xe7af41,0xe0caff,0xffc7a6],
  hermit:[0x165773,0x33b8ae,0xe8e5d7,0xf7ba8a],
  merchant:[0x9b3346,0xf58d35,0x603434,0xffbb89],
  guard:[0x2a447d,0x90b9db,0x573545,0xcc855a],
  smith:[0x543448,0xb25425,0x4c2631,0xc9794f],
  scholar:[0x286a80,0x45dbbd,0xe77737,0xffc699],
  spy:[0x402452,0xab57ad,0x29233f,0xe8ae8a],
  citizen:[0x387985,0x65ccb1,0x72393c,0xffc698],
  artisan:[0x923e72,0xff8795,0xf3934c,0xd99065],
  baker:[0x986047,0xffdd85,0x503047,0xe59a71]
};

const kits=new Map();
function make(role){
  const [coat,trim,hair,skin]=colors[role];
  const elder=role==='hermit',guard=role==='guard',smith=role==='smith';
  const face=[
    ['oval',hair,0,.14,-.095,.498,.51,.452],
    ['oval',skin,0,.042,.034,.458,.422,.424],
    ['bud',skin,0,-.074,.458,.037,.031,.034],
    ['oval',0x943f49,0,-.163,.418,.071,.019,.016],
    ['oval',skin,0,-.142,.42,.071,.018,.017]
  ];
  const eyes=[];
  const body=[
    ['bell',coat,0,.856,0,.389,.373,.28],
    ['tube',trim,0,.513,0,.393,.042,.284],
    ['bell',trim,0,1.123,0,.435,.115,.315],
    ['tube',boot,0,.78,0,.343,.066,.26],
    ['cube',gold,0,.78,.27,.078,.059,.022],
    ['gem',0x63f9ee,0,1.05,.32,.073,.098,.038],
    ['oval',trim,0,1.202,0,.334,.087,.29]
  ];
  const limbs=[];
  for(const s of [-1,1]){
    // Tapered locks and overlapping collar panels follow the existing joints.
    for(let j=0;j<3;j++){
      face.push(['plume',hair,s*(.346+.041*j),.202-.057*j,.292-.096*j,
        .086,.176+.024*j,.072,0,s*.53,s*(2.79+.092*j)]);
      body.push(['plume',j===1?gold:trim,s*(.136+.096*j),1.087+j*.023,.284-.043*j,
        .078,.147-.014*j,.055,0,s*.24,-s*(2.87-.29*j)]);
    }
    body.push(['gem',gold,s*.178,.785,.232,.038,.043,.039]);
    face.push(['bud',skin,s*.435,.015,0,.096,.112,.069],
      ['bud',0xf48273,s*.26,-.097,.365,.071,.036,.023],
      ['oval',hair,s*.17,.144,.43,.09,.019,.016,0,s*.3,s*(guard||smith ? .19 : -.1)],
      ['oval',hair,s*.398,.15,.168,.085,.224,.151,0,0,s*.19]);
    for(let i=0;i<3;i++)
      face.push(['bud',hair,s*(.064+i*.123),.349-i*.034,.318-i*.037,.104,.163,.098,0,0,s*(.4+i*.12)]);
    eyes.push(['oval',ink,s*.168,.003,.43,.067,.098,.034,0,s*.35],
      ['bud',0x83463d,s*.168,-.032,.457,.046,.048,.014,0,s*.35],
      ['bud',0xffffff,s*.168-.017,.043,.46,.023,.025,.014]);
    if(elder||role==='merchant'||role==='scholar')
      face.push(['ring',gold,s*.168,.002,.473,.123,.119,.12,0,s*.22]);
    if(elder||smith)
      face.push(['oval',hair,s*.093,-.126,.429,.123,.053,.056,0,0,-s*.24]);
    if(role==='artisan'||role==='citizen'||role==='seer')
      face.push(['oval',hair,s*.461,-.041,-.189,.169,.31,.161,0,0,s*.27],
        ['bud',trim,s*.429,.141,-.085,.137,.073,.131]);
    body.push(['cube',gold,s*.14,.96,.272,.016,.166,.018,0,0,-s*.45],
      ['bud',gold,s*.26,1.17,.23,.043,.042,.042]);
    const arm=[['bell',coat,0,-.153,0,.148,.194,.154],
      ['tube',trim,0,-.325,0,.153,.047,.155],
      ['bud',guard?boot:skin,0,-.438,.026,.117,.133,.119]];
    if(s===-1&&guard)arm.push(['tube',boot,0,-.24,.17,.036,1.08,.036],
      ['gem',0xc2e9ff,0,1,.17,.113,.26,.07],['tube',gold,0,.76,.17,.068,.07,.07]);
    if(s===-1&&smith)arm.push(['tube',boot,0,-.36,.196,.05,.35,.05,.85],
      ['cube',0x535666,0,-.11,.47,.239,.123,.124],['cube',gold,0,-.11,.47,.034,.13,.132]);
    limbs.push(painted(arm),painted([['tube',ink,0,-.158,0,.127,.201,.135],
      ['tube',boot,0,-.341,0,.144,.126,.159],['tube',trim,0,-.255,0,.156,.033,.162],
      ['oval',boot,0,-.443,.055,.15,.105,.214]]));
  }
  if(elder||smith)face.push(['oval',hair,0,-.3,.227,.303,.215,.206],
    ['cone',hair,0,-.461,.243,.201,.179,.17,Math.PI]);
  if(elder||role==='spy'){
    face.push(['oval',coat,0,.45,0,.67,.092,.636,0,0,-.09],
      ['cone',coat,-.06,.759,0,.5,.456,.479,0,0,.27],
      ['bell',gold,-.014,.547,0,.486,.058,.482,0,0,-.09],
      ['gem',trim,-.188,1.196,0,.092,.122,.092]);
    body.push(['bell',coat,0,.607,-.108,.446,.379,.337],['tube',gold,0,.25,-.108,.45,.025,.34]);
  }else if(guard){
    face.push(['oval',trim,0,.36,0,.542,.313,.529],['oval',gold,0,.268,.012,.56,.052,.538],
      ['oval',0xc03949,0,.68,-.08,.075,.187,.351],['gem',gold,0,.37,.53,.106,.13,.052]);
    body.push(['bell',trim,0,.976,0,.365,.179,.295]);
  }else if(role==='merchant'||role==='baker'){
    face.push(['oval',coat,0,.426,-.018,.551,.235,.536,0,0,.15],
      ['oval',gold,0,.325,0,.526,.05,.493,0,0,.11],
      ['bud',cream,.367,.602,.192,.086,.297,.06,0,0,-.5],['gem',trim,.228,.366,.452,.087,.108,.054]);
    body.push(['cube',boot,0,.979,-.34,.353,.35,.174],
      ['tube',cream,0,1.33,-.377,.108,.461,.11,0,0,Math.PI/2],
      ['cube',boot,.33,.717,.184,.131,.147,.105],['bud',gold,.33,.744,.287,.043,.043,.033]);
  }else{
    face.push(['oval',hair,0,.332,-.044,.49,.263,.477],
      ['bud',trim,-.363,.352,.269,.126,.099,.063],['gem',gold,-.35,.351,.333,.061,.092,.035]);
    if(smith||role==='scholar')for(const s of [-1,1])face.push(
      ['oval',0x276079,s*.146,.344,.431,.129,.117,.053],
      ['ring',gold,s*.146,.344,.48,.127,.123,.13]);
  }
  if(elder||smith)for(let j=-2;j<=2;j++)
    face.push(['plume',hair,.092*j,-.365,.401-.026*Math.abs(j),.105,
      .27-.05*Math.abs(j),.07,0,0,Math.PI+j*.18]);
  body.push(['gem',gold,0,1.052,.319,.118,.141,.04],
    ['gem',0x36e4d8,0,1.052,.358,.078,.099,.042]);
  return [painted(body),painted(face),painted(eyes),...limbs];
}

let sequence=0;
export function townfolk(role){
  if(!kits.has(role))kits.set(role,make(role));
  const [body,head,eyes,...limbs]=kits.get(role).map(m=>m.clone());
  const root=new T.Group();
  root.add(body);body.add(head);head.add(eyes);
  head.position.y=1.585;
  limbs.forEach((m,i)=>{
    const side=i<2?-1:1;
    body.add(m);
    m.position.set(side*(i%2 ? .164 : .387),i%2 ? .556 : 1.101,0);
  });
  const scale=role==='smith'?1.1:role==='scholar' ? .9 : 1;
  body.scale.setScalar(scale);
  let t=(sequence++*1.73)%4,walk=0,speed=0;
  const mixer={update(dt){
    t+=dt;
    speed+=(walk-speed)*(1-Math.exp(-dt*12));
    const stride=speed*Math.sin(t*8);
    body.position.y=.018+Math.sin(t*2.6)*.012+Math.abs(stride)*.075;
    body.rotation.y=stride*.085;
    head.rotation.y=.18*Math.sin(t*1.3);
    head.rotation.z=.046*Math.sin(t*1.9);
    eyes.scale.y=1-.93*Math.max(0,1-Math.abs(t%4.1-2)*12);
    limbs.forEach((m,i)=>{
      const s=i<2?-1:1;
      m.rotation.z=i%2?0:s*(.204+.045*Math.sin(t*2.6));
      m.rotation.x=i%2?s*stride*.61:-.15-s*stride*.46+.067*Math.sin(t*2.3);
    });
  }};
  mixer.update(0);
  return {root,mixer,playAnim(name){walk=name==='Running_A'?1:0}};
}
