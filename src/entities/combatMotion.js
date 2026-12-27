import * as THREE from 'three';

// Bake five independent staff swings from the hero's own skeleton.
// All variants finish inside the fastest possible attack interval.
export function staffClips(source) {
  const base=source.find(c=>c.name==='1H_Melee_Attack_Chop');
  if (!base) return [];
  const q=new THREE.Quaternion(),offset=new THREE.Quaternion(),rot=new THREE.Euler();
  return [1,2,3,4,5].map(n=>{
    const clip=base.clone();
    clip.name='Staff'+n;
    for (const track of clip.tracks) {
      if (track.name.endsWith('.quaternion')) {
        const joint=track.name.split('.')[0];
        for (let i=0;i<track.times.length;i++) {
          const t=track.times[i]/base.duration;
          const swing=Math.sin(t*Math.PI*2);
          const accent=Math.sin(t*Math.PI);
          const twist=[0,.18,-.46,.75,.05,-1.05][n];
          if (joint==='chest') rot.set(n===4 ? -.41*swing : 0,twist*swing,n===2 ? .18*accent : 0);
          else if (joint==='upperarmr') rot.set(.14*swing,twist*accent,n===4 ? -.42*accent : twist*swing*.5);
          else continue;
          q.fromArray(track.values,i*4).multiply(offset.setFromEuler(rot)).normalize().toArray(track.values,i*4);
        }
      }
      track.scale([0,.36,.35,.38,.43,.48][n]/base.duration);
    }
    return clip.resetDuration();
  });
}

export function combatPose(hero) {
  const shield=new THREE.Mesh(new THREE.SphereGeometry(1.15,24,12,0,Math.PI*2,0,Math.PI*.38),
    new THREE.MeshBasicMaterial({transparent:true,opacity:.26,side:THREE.DoubleSide,depthWrite:false}));
  shield.rotation.x=Math.PI/2;
  shield.position.set(0,1.05,.05);
  shield.visible=false;
  hero.root.add(shield);
  const orb=new THREE.Mesh(new THREE.IcosahedronGeometry(1,1),new THREE.MeshBasicMaterial({color:0xff9a34}));
  orb.visible=false;
  hero.root.add(orb);
  let lean=0;
  return (g,dt)=>{
    const guard=g.keys.guard && !g.player.mounted && g.player.dashTimer<=0;
    const parry=g.parryUntil>g.elapsed;
    shield.visible=!!guard;
    shield.material.color.setHex(parry?0xffef99:g.player.mana<5?0xc57970:0x42c7ff);
    shield.material.opacity=parry?.52:.18+.04*Math.sin(g.elapsed*6);
    lean=THREE.MathUtils.damp(lean,guard?.19:0,16,dt);
    hero.meshRoot.rotation.x=lean;
    orb.visible=g.chargeStart!=null && !guard;
    if (orb.visible) {
      const t=Math.min(1,(g.elapsed-g.chargeStart)/1.5);
      orb.scale.setScalar(.09+.33*t);
      orb.rotation.y+=dt*5;
      orb.position.set(.56,1.35+.4*t,.63);
      orb.material.color.setHex(t>.46?0xffdf75:0xff6e1d);
      hero.handGlow.intensity+=6*t;
    }
  };
}
