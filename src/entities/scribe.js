import {painted} from '../engine/painted.js';
import * as THREE from 'three';

export function dressScribe(hero,kit) {
  if (!kit?.scene || !hero.mixer) return;
  const rig=hero.meshRoot;
  const bone=name=>rig.getObjectByName(name) || rig.getObjectByName(name.replace('.','')) || rig;
  const pieces={}, cloth=[], fire=[], accents=[];
  const old=['Mage_Hat','Mage_Head','Mage_Body','Mage_Cape','Spellbook','Spellbook_open','1H_Wand','2H_Staff'];
  rig.traverse(o=>{if(old.includes(o.name)) o.visible=false;});
  for (const child of kit.scene.children) {
    const obj=child.clone(true), name=child.name.slice(6);
    pieces[name]=obj;
    const mount={Cowl:'head',Pen:'hand.r',Sword:'hand.r',Axe:'hand.r',Grimoire:'hand.r',Gauntlet:'lowerarm.r'}[name];
    (mount ? bone(mount) : rig).add(obj);
    obj.traverse(m=>{
      if(!m.isMesh)return;
      m.castShadow=true;
      m.material=m.material.clone();
      const mat=m.material;
      if(mat.name==='Fire') fire.push(mat);
      if(mat.name==='Rune' || mat.name==='Edge') {
        mat.emissive.copy(mat.color);
        mat.emissiveIntensity=mat.name==='Rune'?1:.22;
      }
      if(mat.name==='Silk' || mat.name==='Indigo') accents.push(mat);
      if(name==='Mantle' || name==='Seal') {
        m.geometry=m.geometry.clone();
        const pos=m.geometry.attributes.position;
        pos.setUsage(THREE.DynamicDrawUsage);
        cloth.push([pos,pos.array.slice()]);
      }
    });
  }
  // Quill, enamel clasps and shoulder braid follow the original Scribe rig.
  const gold=0xffbd4b,pearl=0xffefba,teal=0x22d5cb,blue=0x293d71;
  const hood=[],coat=[];
  for(const s of [-1,1]){
    hood.push(['bud',gold,.466*s,.302,.277,.072,.089,.073],
      ['gem',teal,.477*s,.165,.29,.052,.11,.056],
      ['gem',pearl,.47*s,.04,.282,.028,.054,.03],
      ['cube',gold,s*.193,.645,.485,.221,.022,.024,0,0,-s*.49],
      ['oval',0x91ffff,s*.175,.369,.56,.091,.036,.034,0,s*.14,s*.19]);
    coat.push(['bell',blue,s*.43,1.123,.013,.196,.137,.25,0,0,-s*.35],
      ['tube',gold,s*.47,1.016,.01,.202,.028,.25,0,0,-s*.35],
      ['cube',gold,s*.134,.945,.356,.018,.213,.019,0,0,-s*.61],
      ['gem',teal,s*.328,.738,.253,.055,.086,.055]);
  }
  for(let i=0;i<5;i++){
    hood.push(['bud',i%2?gold:pearl,.54+i*.068,.633+i*.112,-.115,.086,.181,.039,0,0,-.7]);
  }
  hood.push(['gem',teal,0,.733,.501,.065,.09,.047],
    ['gem',0x90ffff,0,.47,-.61,.062,.105,.039]);
  coat.push(['gem',teal,0,1.09,.427,.068,.103,.051],
    ['tube',gold,0,.691,0,.434,.024,.401],
    ['tube',gold,0,.367,0,.471,.025,.397]);
  // The split wing crest is visible from both camera directions.
  for(const s of [-1,1]){
    for(let i=0;i<3;i++){
      hood.push(['plume',i===1?pearl:gold,s*(.133+.046*i),.478-.059*i,-.575,
        .043,.15-.019*i,.045,0,Math.PI,s*(1.02+.22*i)]);
      coat.push(['plume',i===1?pearl:gold,s*(.462+.029*i),1.166-.074*i,.147,
        .065,.187-.022*i,.079,0,0,-s*(.95+.31*i)]);
      hood.push(['plume',i===1?0x167e96:teal,s*(.423+.047*i),.258-.067*i,.317,
        .072,.155,.05,0,0,-s*(2.91-.28*i)]);
    }
    coat.push(['plume',blue,s*.138,.513,.378,.106,.167,.04,0,0,s*2.99],
      ['plume',gold,s*.138,.526,.414,.028,.131,.026,0,0,s*2.99]);
  }
  coat.push(['gem',gold,0,1.083,.419,.146,.155,.073],
    ['gem',teal,0,1.083,.477,.094,.112,.052],
    ['gem',pearl,0,.689,.409,.081,.081,.037]);
  hood.push(['gem',gold,0,.478,-.611,.112,.181,.039],
    ['gem',teal,0,.478,-.647,.079,.13,.048]);
  const hoodArt=painted(hood),coatArt=painted(coat);
  bone('head').add(hoodArt);rig.add(coatArt);
  // Thin stitched chevrons track the same wind displacement as the cape.
  const stitches=[];
  for(const sign of [-1,1])for(let i=0;i<10;i++){
    const u=sign*(i+.5)*.084,t=.845-.19*Math.abs(u);
    stitches.push(['cube',gold,-.095*t+u*(.42+.14*t),1.16-t*(1.04-.16*Math.abs(u)),
      -.411-.17*t+.154*u*u+.035*Math.sin(11*u+t),.029,.017,.018,0,0,sign*.55]);
  }
  const hem=painted(stitches);
  rig.add(hem);
  const stitchPos=hem.geometry.attributes.position;
  cloth.push([stitchPos,stitchPos.array.slice()]);
  const weapons={staff:pieces.Pen,sword:pieces.Sword,axe:pieces.Axe,grimoire:pieces.Grimoire};
  // Hide duplicate floating gem/ring from base hero when Scribe kit provides real 3D weapons!
  hero.setWeaponVisual=(style)=>{
    hero.weaponMesh=weapons[style]||pieces.Pen;
    for(const obj of Object.values(weapons)) {
      if (obj) obj.visible = obj === (weapons[style] || pieces.Pen);
    }
    if (pieces.Ledger) pieces.Ledger.visible = style !== 'grimoire';
  };
  hero.setWeaponVisual('staff');
  // Prevent Z-fighting / clipping on floating back emblems
  for (const k of ['Dawn','Cinder','Frost','Drake','Sun','Seal']) {
    if (pieces[k]) pieces[k].visible = false;
  }
  const feather=[hero.leftWing,hero.rightWing].map(w=>w.children[0].material);
  const arm=rig.getObjectByName('Mage_ArmRight');
  let last='';
  return (p,time,moving=false)=>{
    const form=p.darkEntityTimer>0 ? (p.moralPath==='light'?'light':'ash') : '';
    const relic=p.equipped.relic;
    const key=[form,relic,p.equipped.weapon,p.pagesCount,p.hasBibleCover,p.moralPath].join('/');
    if(last!==key) {
      last=key;
      const light=form==='light',ash=form==='ash';
      pieces.Dawn.visible=light;
      pieces.Cinder.visible=ash;
      pieces.Frost.visible=relic==='ice_mail';
      pieces.Drake.visible=relic?.includes('dragon_armor') || relic==='amber_cloak';
      pieces.Sun.visible=relic==='gold_aegis' || light;
      pieces.Seal.visible=p.pagesCount>=10;
      pieces.Seal.scale.y=.25+.75*p.pagesCount/50;
      pieces.Seal.position.y=.94*(1-pieces.Seal.scale.y);
      if (pieces.Ledger) {
        pieces.Ledger.visible = hero.weaponMesh !== pieces.Grimoire && !pieces.Grimoire?.visible;
        pieces.Ledger.scale.setScalar(p.hasBibleCover?1.13:1);
      }
      const tint=light?0xffefb5:ash?0xa0221b:p.moralPath==='dark'?0x7d263f:p.pagesCount>=30?0x218b9a:0x11858a;
      for(const m of accents) m.color.setHex(m.name==='Silk'?tint:light?0xe4f6ff:ash?0x201228:0x283563);
      feather.forEach((m,i)=>m.color.setHex(light?0xffecad:ash?0xf94217:i?0xff6229:0xfff0a8));
      hero.darkEntityLight.color.setHex(light?0xffdb87:0xff1e4d);
    }
    const pulse=.5+.5*Math.sin(time*4);
    if(arm?.material) arm.material.emissiveIntensity=.2+.32*pulse;
    for(const m of fire) {
      m.emissive.setHex(form==='light'?0xffce52:0xff380a);
      m.emissiveIntensity=.8+pulse*1.6;
    }
    const wind=moving ? .26 : .07;
    pieces.Ledger.position.z=moving ? -.1 : 0;
    for(const [pos,base] of cloth) {
      for(let i=0;i<base.length;i+=3) {
        const f=Math.max(0,1-base[i+1]/1.16);
        const wave=Math.sin(time*(moving?8:3)+base[i]*3-f*4);
        pos.array[i]=base[i]+f*.05*wave;
        pos.array[i+1]=base[i+1]+wind*f*f*(.4+.24*wave);
        pos.array[i+2]=base[i+2]-wind*f*(1+.58*wave);
      }
      pos.needsUpdate=true;
    }
  };
}
