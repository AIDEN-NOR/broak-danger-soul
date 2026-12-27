import * as T from 'three';

const box = () => new T.BoxGeometry();
const drum = (top = .5, bottom = .5, n = 8) => new T.CylinderGeometry(top, bottom, 1, n);
const jewel = () => new T.OctahedronGeometry(.5);
// A shield-shaped plate with a raised central ridge, facing local +Z.
function shield() {
  const rim = [[0,.5],[-.5,.32],[-.4,-.17],[0,-.5],[.4,-.17],[.5,.32]];
  const vertices = [];
  for (let i = 0; i < rim.length; i++) {
    const a = rim[i], b = rim[(i+1)%rim.length];
    vertices.push(...a,0,...b,0,0,.13,.5, ...b,0,...a,0,0,.13,-.5);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  g.computeVertexNormals();
  return g;
}

function pivot(parent, name, x=0, y=0, z=0) {
  const node = new T.Group();
  node.name = name;
  node.position.set(x,y,z);
  parent.add(node);
  return node;
}

// Bake rigid pieces in pivot-local space. Vertex tint variations don't cost draws.
function workshop(name, light, roughness) {
  const root = new T.Group(), body = pivot(root, name);
  const metal = new T.MeshStandardMaterial({vertexColors:true, flatShading:true, roughness, metalness:.38});
  const lit = new T.MeshBasicMaterial({vertexColors:true});
  const batches = new Map();
  function part(node, source, tint, x,y,z, w,h,d, rz=0, rx=0, ry=0, luminous=false) {
    const mat = luminous ? lit : metal;
    if (!batches.has(node)) batches.set(node, new Map());
    const bin = batches.get(node);
    if (!bin.has(mat)) bin.set(mat, {position:[], normal:[], color:[]});
    const arrays = bin.get(mat), color = new T.Color(tint);
    source.scale(w,h,d).rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);
    const {position, normal} = source.attributes;
    for (let i=0; i<(source.index?.count ?? position.count); i++) {
      const j = source.index ? source.index.getX(i) : i;
      arrays.position.push(position.getX(j), position.getY(j), position.getZ(j));
      arrays.normal.push(normal.getX(j), normal.getY(j), normal.getZ(j));
      arrays.color.push(color.r,color.g,color.b);
    }
    source.dispose();
  }
  function finish(animateDragon) {
    for (const [node, bin] of batches) for (const [mat, arrays] of bin) {
      const g = new T.BufferGeometry();
      for (const [key, values] of Object.entries(arrays)) g.setAttribute(key,new T.Float32BufferAttribute(values,3));
      node.add(new T.Mesh(g,mat));
    }
    root.add(light);
    return {root, meshRoot:body, mixer:null, playAnim:()=>{}, baseScale:1, animateDragon};
  }
  return {body, part, finish};
}

export function createIceGiantBossModel() {
  const light = new T.PointLight(0x6ee7ff,8,26);
  light.position.set(0,4.5,1.2);
  const {body,part:p,finish} = workshop('Glacier knight',light,.32);
  const mail=0x203955, blue=0x397aa2, ice=0x83c8de, edge=0xc6edf1, rune=0x90f4ff;
  const legs=pivot(body,'Greaves'), chest=pivot(body,'Cuirass',0,2.1,0);
  for (const s of [-1,1]) {
    const x=s*.65;
    p(legs,drum(.39,.5),blue,x,.23,.17,1.1,.46,1.58);
    p(legs,drum(.41,.32),mail,x,1.28,0,1.05,1.95,1.06);
    p(legs,shield(),ice,x,.89,.38,.84,1.24,.42);
    p(legs,shield(),edge,x,1.51,.44,.7,.62,.38);
    p(chest,shield(),blue,x,-.08,.29,.98,1.18,.66,s*.12);
  }
  p(chest,drum(.5,.36),mail,0,.95,0,2.18,2.04,1.46);
  for (let i=0;i<3;i++) p(chest,shield(),i===2?ice:blue,0,.41+i*.45,.45+i*.08,1.55+i*.24,1.04+i*.12,.56);
  // Lancet windows on the breastplate, each with a dark stone surround.
  for (const s of [-1,0,1]) {
    const y=1.36-Math.abs(s)*.12, z=.89-Math.abs(s)*.09;
    p(chest,jewel(),mail,s*.34,y,z,.31,.79,.19);
    p(chest,jewel(),rune,s*.34,y,z+.08,.13,.54,.08,0,0,0,true);
  }
  const helm=pivot(chest,'Visored helm',0,2.63,0);
  p(helm,drum(.35,.5),blue,0,0,0,1.35,.93,1.18);
  p(helm,shield(),mail,0,-.02,.52,1.05,.88,.36);
  for (const s of [-1,1]) {
    p(helm,box(),rune,s*.245,.09,.636,.38,.064,.08,s*.13,0,0,true);
    p(helm,shield(),ice,s*.49,-.13,.32,.32,.82,.39,s*-.17);
  }
  p(helm,shield(),edge,0,.25,.58,.21,.76,.25);
  // Swept blade crest continues down the back of the helmet.
  for (let i=0;i<3;i++) p(helm,jewel(),i?ice:edge,0,.68-i*.12,-i*.25,.26,1.03-i*.11,.57,-.06,-.27);
  const arms=[];
  for (const s of [-1,1]) {
    const arm=pivot(chest,s<0?'Bastion arm':'Hammer arm',s*1.27,1.85,0);
    arms.push(arm);
    p(arm,drum(.44,.33),mail,s*.13,-.78,.07,.95,1.62,1);
    p(arm,shield(),blue,s*.16,-1.16,.33,.74,1.04,.42);
    p(arm,drum(),mail,s*.17,-1.65,.34,.62,.49,.79);
    for (let i=0;i<3;i++) p(arm,drum(.36,.5),i===2?ice:blue,s*(.13-i*.045),-.47+i*.26,0,(s<0?1.57:1.04)-i*.09,.49,1.16-i*.07,s*.13);
    if (s<0) for (let i=0;i<3;i++) {
      const h=1.3-i*.28;
      p(arm,drum(0,.5,5),i===0?edge:ice,-.46+i*.33,.18+h*.39,-.07,.42,h,.45,.29-i*.1);
    }
  }
  const haft=pivot(arms[1],'Pole hammer',.2,-1.63,.65);
  haft.rotation.z=-.22;
  haft.rotation.x=.22;
  p(haft,drum(),mail,0,.58,0,.17,3.54,.17);
  for (const y of [-1.12,-.32,.32,1.78,2.32]) p(haft,drum(),edge,0,y,0,.25,.13,.25);
  p(haft,drum(.4,.4),blue,0,2.17,0,.97,1.31,.91,Math.PI/2);
  for (const s of [-1,1]) p(haft,drum(.5,.46),ice,s*.66,2.17,0,.98,.28,.96,s*Math.PI/2);
  p(haft,shield(),edge,0,2.14,.36,.48,.73,.26);
  return finish(t=>{
    chest.rotation.y=.028*Math.sin(t*.78);
    helm.rotation.y=.065*Math.sin(t*.61);
    arms[1].rotation.x=-.026*Math.sin(t*.86);
  });
}

export function createFireGolemBossModel() {
  const light = new T.PointLight(0xff4d14,8.5,28);
  light.position.set(0,3.4,1.5);
  const {body,part:p,finish}=workshop('Walking furnace',light,.76);
  const soot=0x27252a, iron=0x4b4445, rim=0x82716a, brass=0xb47c4b, coal=0xdb4219, flame=0xffac37;
  const legs=pivot(body,'Piledriver boots'), boiler=pivot(body,'Boiler',0,1.75,0);
  for (const s of [-1,1]) {
    const x=s*.8;
    p(legs,drum(.45,.5),iron,x,.28,.16,1.24,.56,1.64);
    p(legs,drum(.35,.47),soot,x,1.15,-.06,1.08,1.6,1.12);
    for (const y of [.64,.83,1.65]) p(legs,drum(),rim,x,y,-.04,1,.13,1.01);
    p(legs,drum(),iron,x,1.32,.42,.76,.27,.76,0,Math.PI/2);
  }
  p(boiler,drum(.5,.34,10),soot,0,1.42,-.15,3.2,2.71,2.24,0,.13);
  p(boiler,drum(.43,.5,10),iron,0,2.58,.04,3.14,.67,2.26,0,.13);
  p(boiler,drum(),rim,0,.39,-.18,2.42,.24,1.82);
  // Recessed firebox: a bright inner bed behind two banks of sloping grate bars.
  p(boiler,drum(),iron,0,1.36,.71,2.16,.53,2.28,0,Math.PI/2);
  p(boiler,drum(),coal,0,1.36,1.002,1.83,.09,1.94,0,Math.PI/2,0,true);
  const fire=pivot(boiler,'Firebed',0,1.36,1.08);
  p(fire,jewel(),flame,0,0,0,1.32,1.64,.24,0,0,0,true);
  for (const s of [-1,1]) {
    for (let i=0;i<4;i++) {
      const w=i===0||i===3?.71:.95;
      p(boiler,box(),iron,s*(w*.5+.09),.72+i*.42,1.19,w,.14,.23,s*.21);
      p(boiler,box(),brass,s*(w+.025),.77+i*.42,1.32,.09,.095,.07);
    }
    // Asymmetric-height exhausts; recessed coals inside open flared lips.
    const x=s*.89, h=s<0?1.59:1.22;
    p(boiler,drum(.39,.49),iron,x,2.68+(h-.14)*.5,-.59,.94,h-.14,.94);
    for (const dy of [.09,h-.25]) p(boiler,drum(),brass,x,2.68+dy,-.59,.87,.13,.87);
    p(boiler,new T.CylinderGeometry(.49,.39,.33,8,1,true),rim,x,2.68+h,-.59,1,1,1);
    p(boiler,drum(),soot,x,2.68+h-.11,-.59,.87,.04,.87);
    p(boiler,drum(),coal,x,2.68+h-.08,-.59,.55,.02,.55,0,0,0,true);
  }
  // Low projecting hood and a slotted foundry-mask, below the shoulder line.
  p(boiler,drum(.44,.5,6),iron,0,2.81,.75,1.48,.76,1.56,0,.2);
  p(boiler,box(),soot,0,2.69,1.36,1.07,.48,.31);
  for (let i=-2;i<=2;i++) p(boiler,box(),flame,i*.18,2.68,1.53,.083,.32-Math.abs(i)*.047,.05,0,0,0,true);
  const fists=[];
  for (const s of [-1,1]) {
    p(boiler,drum(),iron,s*1.51,2.14,.03,1.53,.95,1.59,s*Math.PI/2);
    p(boiler,drum(),rim,s*1.94,2.14,.03,1.18,.19,1.24,s*Math.PI/2);
    p(boiler,drum(),brass,s*2.05,2.14,.03,.53,.13,.55,s*Math.PI/2);
    p(boiler,drum(.39,.33),soot,s*1.84,1.44,.15,1.14,1.27,1.15,s*.16,-.19);
    const fist=pivot(boiler,s<0?'Port ram':'Starboard ram',s*1.97,1.07,.31);
    fists.push(fist);
    p(fist,drum(),brass,0,-.03,0,.83,.3,.85);
    p(fist,drum(.45,.5),iron,s*.08,-.59,.13,1.29,.99,1.39);
    for (let i=-1;i<=1;i++) {
      p(fist,box(),rim,s*.08+i*.34,-.67,.67,.29,.59,.37,0,-.12);
      p(fist,box(),soot,s*.08+i*.34,-.98,.49,.3,.29,.47);
    }
    p(fist,box(),iron,-s*.44,-.43,.34,.36,.61,.54,s*.28);
  }
  return finish(t=>{
    const draft=Math.sin(t*1.54);
    boiler.rotation.x=.024*draft;
    fists[0].rotation.z=.055*Math.sin(t*1.54-.48);
    fists[1].rotation.x=-.067*Math.sin(t*1.54+.34);
    fire.scale.x=.94+.055*draft;
    fire.scale.y=.94+.065*Math.sin(t*3.08);
  });
}
