import * as THREE from 'three';

// Radius, arc height and flight time are tuned for the third-person camera.
const forms = {
  arrow: [0.115, 0.62, 0.24],
  staff_strike: [0.17, 0.35, 0.2],
  counter: [0.24, 0.6, 0.2],
  ash_claw: [0.34, 0.9, 0.33],
  rift_burst: [0.43, 1.65, 0.42],
  light_spear: [0.17, 0.22, 0.31],
  archangel_judgment: [0.3, 0, 0.45],
  archangel_wing: [0.24, 1.15, 0.43],
  meteor: [0.64, 0, 0.55],
  lightning: [0.16, 0.65, 0.22]
};

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(48,48,0,48,48,48);
  for (const [stop,alpha] of [[0,1],[0.2,0.8],[0.5,0.22],[1,0]]) {
    g.addColorStop(stop,'rgba(255,255,255,'+alpha+')');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0,0,96,96);
  return new THREE.CanvasTexture(c);
}

function sealTexture() {
  const c=document.createElement('canvas');
  c.width=c.height=256;
  const ctx=c.getContext('2d');
  ctx.translate(128,128);
  ctx.strokeStyle='#fff';
  ctx.shadowColor='#fff';
  ctx.shadowBlur=4;
  ctx.lineWidth=2;
  for(const r of [78,84,116]){
    ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke();
  }
  for(let i=0;i<16;i++){
    ctx.rotate(Math.PI/8);
    ctx.beginPath();
    ctx.moveTo(0,90);ctx.lineTo(0,109);
    ctx.moveTo(-7,98);ctx.lineTo(0,91);ctx.lineTo(7,98);
    if(i%2)ctx.lineTo(0,104);
    if(i%4===0){ctx.moveTo(-8,72);ctx.lineTo(0,45);ctx.lineTo(8,72)}
    ctx.stroke();
  }
  return new THREE.CanvasTexture(c);
}

export class Spells {
  constructor(scene, intensity=()=>1) {
    this.intensity=intensity;
    this.seal=sealTexture();
    this.plane=new THREE.PlaneGeometry(1,1);
    this.orbit=new THREE.TorusGeometry(1,.055,5,32);
    this.scene = scene;
    this.active = new Set();
    this.glow = glowTexture();
    this.ball = new THREE.SphereGeometry(1,14,10);
    this.shard = new THREE.OctahedronGeometry(1);
    this.rock = new THREE.IcosahedronGeometry(1,1);
  }

  launch(hand, target, type, color, impact, delay = 0, element = null) {
    const ice = element==='ice';
    const fire = !ice && (element==='fire'||['meteor','ash_claw','rift_burst'].includes(type));
    if(ice)color=0x5deaff;
    if(fire)color=0xff6419;
    const [radius,arc,time] = forms[type];
    const sky = type === 'meteor' || type === 'archangel_judgment';
    const duration = sky ? time : time * THREE.MathUtils.clamp(hand.getWorldPosition(new THREE.Vector3()).distanceTo(target.pos)/10,0.8,1.3);
    const group = new THREE.Group();
    const luminous = {transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, toneMapped:false};
    const halo = new THREE.SpriteMaterial({...luminous, map:this.glow, color});
    const core = new THREE.MeshBasicMaterial({color: ice?0xb5faff:fire?0xffdc67:0xfff8d7, toneMapped:false});
    const trail = new THREE.MeshBasicMaterial({transparent:true,opacity:0.72,depthWrite:false,toneMapped:false});
    const bolts = (type==='archangel_wing' ? [-1,0,1] : [0]).map(side => {
      const spear = ice || type==='arrow' || type==='light_spear' || type==='archangel_judgment' || type==='archangel_wing';
      const head = new THREE.Mesh(spear ? this.shard : fire ? this.rock : this.ball,core);
      const flare = new THREE.Sprite(halo);
      const tail = new THREE.InstancedMesh(this.ball,trail,18);
      tail.frustumCulled = false;
      const hot = new THREE.Color(color).lerp(new THREE.Color(0xfff6cd),0.65);
      const tint = new THREE.Color(color);
      for (let k=0;k<tail.count;k++) {
        tail.setColorAt(k,hot.clone().lerp(tint,Math.min(1,k/8)).multiplyScalar(1.25-k/22));
      }
      const sparks = new THREE.InstancedMesh(this.shard,trail,12);
      sparks.frustumCulled = false;
      for (let k=0;k<sparks.count;k++) sparks.setColorAt(k,k%2 ? tint : hot);
      tail.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      group.add(head,flare,tail,sparks);
      return {head,flare,tail,side,spear,sparks};
    });
    const strength = type==='arrow' ? 0 : this.intensity();
    const seal = strength && new THREE.Mesh(this.plane,new THREE.MeshBasicMaterial({
      ...luminous,map:this.seal,color,side:THREE.DoubleSide
    }));
    if(seal)group.add(seal);
    const smoke = strength && fire && new THREE.InstancedMesh(this.rock,
      new THREE.MeshBasicMaterial({transparent:true,opacity:.18*strength,color:0x493442,depthWrite:false}),12);
    if(smoke){
      smoke.frustumCulled=false;
      group.add(smoke);
    }
    const rings=[];
    if(strength && !fire && !bolts[0].spear){
      for(const tilt of [-.85,.85]){
        const ring=new THREE.Mesh(this.orbit,new THREE.MeshBasicMaterial({...luminous,color,opacity:strength}));
        ring.rotation.x=tilt;
        rings.push(ring);
        group.add(ring);
      }
    }
    this.scene.add(group);
    const start = new THREE.Vector3(), end = start.clone(), point = start.clone();
    const matrix = new THREE.Matrix4();
    let elapsed = -delay, launched = false;
    const path = (u,side) => {
      point.lerpVectors(start,end,u);
      const bow = Math.sin(Math.PI*u);
      const a = Math.atan2(end.z-start.z,end.x-start.x);
      point.x -= Math.sin(a)*side*bow*2;
      point.z += Math.cos(a)*side*bow*2;
      point.y += bow*(arc+Math.abs(side)*0.85);
      return point;
    };
    const flight = {
      dispose: () => {
        this.scene.remove(group);
        bolts.forEach(b => { b.tail.dispose(); b.sparks.dispose(); });
        if(seal)seal.material.dispose();
        if(smoke){smoke.dispose();smoke.material.dispose()}
        for(const ring of rings)ring.material.dispose();
        halo.dispose(); core.dispose(); trail.dispose();
        this.active.delete(flight);
      },
      step: dt => {
        if (type === 'arrow' && !target.alive) return flight.dispose();
        elapsed += dt;
        group.visible = elapsed >= 0;
        if (!group.visible) return;
        end.copy(target.pos);
        end.y += target.isBoss ? 2.7 : 1.1;
        if (!launched) {
          hand.getWorldPosition(start);
          if (sky) start.copy(end).add(new THREE.Vector3(type==='meteor'?4:0,10,0));
          launched = elapsed >= 0.1;
        }
        const t = THREE.MathUtils.clamp((elapsed-0.1)/duration,0,1);
        const u = sky ? t*t : t;
        const r = radius * Math.min(1,elapsed*10);
        if(seal){
          if(!seal.userData.placed){
            hand.getWorldPosition(seal.position);
            seal.lookAt(end);
            seal.translateZ(Math.min(1.05,start.distanceTo(end)*.29));
            seal.rotateY(.38);
            seal.userData.placed=true;
          }
          seal.rotateZ(dt*3);
          seal.scale.setScalar((type==='staff_strike'?1.45:2.4)*Math.min(1,elapsed*13));
          seal.material.opacity=strength*(1-t*t);
        }
        if(smoke){
          smoke.visible=u>0;
          for(let k=0;k<smoke.count;k++){
            const f=(k+1)/smoke.count;
            const p=path(u*(1-f)*.73,0);
            p.y+=f*.54+Math.sin(k*3)*r*.35;
            p.x+=Math.cos(k*5)*r*.6;
            const size=r*(.45+f)*Math.min(1,u*4)*(1-f*f);
            matrix.makeScale(size,size,size).setPosition(p);
            smoke.setMatrixAt(k,matrix);
          }
          smoke.instanceMatrix.needsUpdate=true;
        }
        for (const {head,flare,tail,side,spear,sparks} of bolts) {
          head.position.copy(path(u,side));
          head.lookAt(path(u+0.01,side));
          head.scale.set(r,r,ice?r*6:spear?r*4.5:r);
          if(fire)head.rotateZ(elapsed*13);
          for(const ring of rings){
            ring.position.copy(head.position);
            ring.scale.setScalar(r*2);
            ring.rotation.y=elapsed*10;
          }
          flare.position.copy(head.position);
          flare.scale.setScalar(r*8);
          tail.visible = u>0;
          for (let k=0;k<tail.count;k++) {
            const f=(k+1)/tail.count;
            const size=r*(1-f)*(ice ? .35 : fire ? 1.12 : .95);
            matrix.makeScale(size,size,size).setPosition(path(u-f*Math.min(u,0.5),side));
            tail.setMatrixAt(k,matrix);
          }
          tail.instanceMatrix.needsUpdate = true;
          sparks.visible = u>0;
          for (let k=0;k<sparks.count;k++) {
            const f=(k/sparks.count+elapsed*1.7)%1;
            const size=r*(1-f)*(ice ? .38 : .22);
            const p=path(u-f*Math.min(u,0.65),side);
            const angle=k*2.4+elapsed*4;
            p.x+=Math.cos(angle)*r*(1+f);
            p.y+=Math.sin(angle)*r*(1+f);
            p.z+=Math.sin(angle*2)*r;
            matrix.makeScale(size,size*1.6,size).setPosition(p);
            sparks.setMatrixAt(k,matrix);
          }
          sparks.instanceMatrix.needsUpdate = true;
        }
        if (t>=1) {
          flight.dispose();
          impact(end);
        }
      }
    };
    this.active.add(flight);
    flight.step(0);
  }

  update(dt) { for (const shot of this.active) shot.step(dt); }
  clear() { for (const shot of this.active) shot.dispose(); }
}
