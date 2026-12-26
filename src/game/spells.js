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

export class Spells {
  constructor(scene) {
    this.scene = scene;
    this.active = new Set();
    this.glow = glowTexture();
    this.ball = new THREE.SphereGeometry(1,14,10);
    this.shard = new THREE.OctahedronGeometry(1);
    this.rock = new THREE.IcosahedronGeometry(1,1);
  }

  launch(hand, target, type, color, impact, delay = 0) {
    const [radius,arc,time] = forms[type];
    const sky = type === 'meteor' || type === 'archangel_judgment';
    const duration = sky ? time : time * THREE.MathUtils.clamp(hand.getWorldPosition(new THREE.Vector3()).distanceTo(target.pos)/10,0.8,1.3);
    const group = new THREE.Group();
    const luminous = {transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, toneMapped:false};
    const halo = new THREE.SpriteMaterial({...luminous, map:this.glow, color});
    const core = new THREE.MeshBasicMaterial({color: type==='meteor'?0xff6724:0xfff8d7, toneMapped:false});
    const trail = new THREE.MeshBasicMaterial({transparent:true,opacity:0.72,depthWrite:false,toneMapped:false});
    const bolts = (type==='archangel_wing' ? [-1,0,1] : [0]).map(side => {
      const spear = type==='arrow' || type==='light_spear' || type==='archangel_judgment' || type==='archangel_wing';
      const head = new THREE.Mesh(spear ? this.shard : type==='meteor' ? this.rock : this.ball,core);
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
        for (const {head,flare,tail,side,spear,sparks} of bolts) {
          head.position.copy(path(u,side));
          head.lookAt(path(u+0.01,side));
          head.scale.set(r,r,spear?r*4.5:r);
          flare.position.copy(head.position);
          flare.scale.setScalar(r*8);
          tail.visible = u>0;
          for (let k=0;k<tail.count;k++) {
            const f=(k+1)/tail.count;
            const size=r*(1-f)*0.95;
            matrix.makeScale(size,size,size).setPosition(path(u-f*Math.min(u,0.5),side));
            tail.setMatrixAt(k,matrix);
          }
          tail.instanceMatrix.needsUpdate = true;
          sparks.visible = u>0;
          for (let k=0;k<sparks.count;k++) {
            const f=(k/sparks.count+elapsed*1.7)%1;
            const size=r*(1-f)*0.22;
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
