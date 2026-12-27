import * as THREE from 'three';
import { CONTINENTS } from '../data/continents.js';

// Half-wing outlines, from shoulder around the tip to the hip (span, forward).
const species = {
  rus: { name: 'Forest swallows', color: 0x294e69, count: 7, beat: 13, speed: .18,
    nose: .65, tail: .95, fork: .34, wing: [[.66,.35],[1.35,-.48],[.54,-.22]] },
  ice: { name: 'Snow geese', color: 0xe9f0e2, count: 7, beat: 5, speed: .105,
    nose: 1.45, tail: .78, fork: .12, wing: [[.95,.42],[1.95,-.08],[1.68,-.46],[.75,-.53]] },
  gold: { name: 'Steppe kites', color: 0x885327, count: 4, beat: 2.4, speed: .09,
    nose: .72, tail: 1.02, fork: .3, wing: [[1.14,.42],[2.25,.25],[2.03,-.05],[2.18,-.21],[.88,-.52]] },
  devil: { name: 'Ash bats', color: 0x472a46, count: 8, beat: 15, speed: .16,
    nose: .42, tail: .6, fork: .08, wing: [[.62,.57],[1.42,.09],[.94,-.12],[.83,-.52],[.56,-.3],[.36,-.59]] },
  sky: { name: 'Sky mantas', color: 0x368f99, count: 4, beat: 1.9, speed: .078,
    nose: 1.12, tail: 3.25, fork: .025, wing: [[.92,.8],[2.65,.31],[2.28,-.18],[.65,-.84]] },
};

function buildFlock(region, s) {
  // Local coordinates: x across the wings, y up, z toward the beak.
  const shape = [0,.16,0, 0,0,s.nose, .18,0,-.35, -.18,0,-.35,
    s.fork,0,-s.tail, -s.fork,0,-s.tail, 0,0,-s.tail*.58];
  const faces = [0,1,2, 0,3,1, 0,2,3, 2,4,6, 3,6,5, 2,6,3];
  for (const sign of [-1,1]) {
    let prev = 1;
    for (const [x,z] of s.wing) {
      const tip = shape.length / 3;
      shape.push(sign*x,0,z);
      faces.push(0,prev,tip);
      prev = tip;
    }
    faces.push(0,prev,sign > 0 ? 2 : 3);
  }
  const count = 2*s.count, indices = [];
  for (let i=0; i<count; i++) for (const f of faces) indices.push(f+i*shape.length/3);
  const geometry = new THREE.BufferGeometry();
  const position = new THREE.BufferAttribute(new Float32Array(count*shape.length),3);
  geometry.setAttribute('position',position.setUsage(THREE.DynamicDrawUsage));
  geometry.setIndex(indices);
  const mesh = new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({color:s.color,side:THREE.DoubleSide}));
  mesh.name = s.name;
  mesh.visible = false;
  mesh.position.set(region.dock.x,region.baseY,region.dock.z);
  const dx = region.castle.x-region.dock.x, dz = region.castle.z-region.dock.z;
  const length = Math.hypot(dx,dz);
  // All animated vertices stay inside this dock-relative sphere, including flight responses.
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(),length+60);
  return { region,s,mesh,shape,position,length,ux:dx/length,uz:dz/length,
    time:0, alarm:new Float32Array(count) };
}

export class SkyWildlife {
  constructor(game) {
    this.game = game;
    this.flocks = Object.values(CONTINENTS).map(c => buildFlock(c,species[c.id]));
    for (const f of this.flocks) game.scene?.add(f.mesh);
    this.active = null;
  }

  update(dt) {
    const game = this.game, p = game.player?.pos;
    let next = null;
    if (game.started && !game.activeDungeon && p) {
      for (let i=0; i<this.flocks.length; i++) {
        const f = this.flocks[i], c = f.region;
        if ((p.x-c.cx)**2+(p.z-c.cz)**2 < c.radius**2) { next = f; break; }
      }
    }
    if (next !== this.active) {
      if (this.active) this.active.mesh.visible = false;
      this.active = next;
      if (next) { next.alarm.fill(0); next.mesh.visible = true; }
    }
    if (!next) return;
    const {region:c,s,shape,position,ux,uz,length,alarm} = next;
    const t = next.time += dt;
    for (let i=0; i<alarm.length; i++) {
      // One short dock circuit and one long circuit up the dock–castle corridor.
      const migrant = i >= s.count, j = i%s.count, seed = j*2.39996;
      const a = t*s.speed + (migrant ? 1.35 : 0);
      const radius = migrant ? length*.42 : 13, width = migrant ? 13 : 9;
      let along = (migrant ? length*.5 : 17)-radius*Math.cos(a);
      let across = width*Math.sin(a), va = radius*Math.sin(a)*s.speed, vb = width*Math.cos(a)*s.speed;
      let height = (migrant ? 22 : 14)+2*Math.sin(a+.4);
      if (c.id === 'gold') {
        const orbit = t*.6+seed;
        along += 6*Math.cos(orbit); across += 6*Math.sin(orbit);
        va -= 3.6*Math.sin(orbit); vb += 3.6*Math.cos(orbit);
        height += 3*Math.sin(orbit*.999);
      } else if (c.id === 'devil' || c.id === 'rus') {
        const rate = c.id === 'devil' ? 2.7 : 1.4, dart = t*rate+seed;
        across += 1.2*Math.sin(dart); vb += 1.2*rate*Math.cos(dart);
        height += Math.sin(dart*1.35);
      } else if (c.id === 'sky') height += 1.6*Math.sin(t*.65+seed);

      const speed = Math.hypot(va,vb) || 1;
      const fx = (ux*va-uz*vb)/speed, fz = (uz*va+ux*vb)/speed;
      const rank = (j+1)>>1, side = j%2 ? -1 : 1;
      const spread = c.id === 'ice' ? side*rank*3 : 4*Math.sin(seed);
      const trail = c.id === 'ice' ? -rank*2.7 : -j*1.8;
      let x = ux*along-uz*across+fx*trail+fz*spread;
      let z = uz*along+ux*across+fz*trail-fx*spread;
      const d2 = (p.x-c.dock.x-x)**2+(p.y-c.baseY-height)**2+(p.z-c.dock.z-z)**2;
      const target = Math.max(0,1-d2/(23*23));
      const fear = alarm[i] += (target-alarm[i])*(-Math.expm1(-dt*(target>alarm[i] ? 4 : .85)));
      height += fear*9;
      x += fz*side*fear*5; z -= fx*side*fear*5;
      const flap = Math.sin(t*s.beat+seed)*(.33+fear*.25);
      const bank = .16*Math.cos(a)+.11*Math.sin(t*s.speed*3+seed)+side*fear*.4;
      const cb = Math.cos(bank), sb = Math.sin(bank);
      for (let k=0, out=i*shape.length; k<shape.length; k+=3,out+=3) {
        let lateral = shape[k];
        const forward = shape[k+2];
        let up = shape[k+1];
        if (k>=21) up += Math.abs(lateral)*flap;
        else if (c.id==='sky' && forward < -1) lateral += .28*Math.sin(t*2+seed+forward);
        const wing = lateral*cb-up*sb;
        position.array[out] = x+wing*fz+forward*fx;
        position.array[out+1] = height+lateral*sb+up*cb;
        position.array[out+2] = z-wing*fx+forward*fz;
      }
    }
    position.needsUpdate = true;
  }
}
