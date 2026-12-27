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
  const weapons={staff:pieces.Pen,sword:pieces.Sword,axe:pieces.Axe,grimoire:pieces.Grimoire};
  // Hide duplicate floating gem/ring from base hero when Scribe kit provides real 3D weapons!
  hero.setWeaponVisual=(style)=>{
    for(const obj of Object.values(weapons)) {
      if (obj) obj.visible = obj === (weapons[style] || pieces.Pen);
    }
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
      pieces.Ledger.scale.setScalar(p.hasBibleCover?1.13:1);
      const tint=light?0xffefb5:ash?0xa0221b:p.moralPath==='dark'?0x7d263f:p.pagesCount>=30?0x218b9a:0x106570;
      for(const m of accents) m.color.setHex(m.name==='Silk'?tint:light?0xe4f6ff:ash?0x201228:0x182338);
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
