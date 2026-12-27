import * as T from 'three';
import { CONTINENTS } from '../data/continents.js';

// All dimensions are metres. Keep instance matrices local to each landmark so
// frustum culling one island never submits the other islands' architecture.
function workshop(name, x, z, terrain, material, shapes) {
  const root = new T.Group();
  root.name = name;
  root.position.set(x, terrain(x, z), z);
  const batches = new Map(), stamp = new T.Object3D();
  const ground = (dx, dz) => terrain(x + dx, z + dz) - root.position.y;
  function put(shape, color, px, py, pz, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
    stamp.position.set(px, py, pz);
    stamp.rotation.set(rx, ry, rz);
    stamp.scale.set(sx, sy, sz);
    stamp.updateMatrix();
    if (!batches.has(shape)) batches.set(shape, []);
    batches.get(shape).push([stamp.matrix.clone(), color]);
  }
  function finish() {
    for (const [shape, parts] of batches) {
      const mesh = new T.InstancedMesh(shapes[shape], material, parts.length);
      mesh.name = `${name}/${shape}`;
      parts.forEach(([matrix, tint], i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, new T.Color(tint));
      });
      mesh.computeBoundingBox();
      mesh.computeBoundingSphere();
      root.add(mesh);
    }
    return root;
  }
  return { put, ground, finish };
}

function iceOrgan({ put, ground }) {
  // Two ranks of flue pipes: a lifted central choir and shorter forward reeds.
  for (let rank = 0; rank < 2; rank++) {
    const n = rank ? 4 : 5;
    for (let i = -n; i <= n; i++) {
      const x = i * (rank ? 4.7 : 5.2), z = rank * 7 - Math.abs(i) * 0.8;
      const base = ground(x, z) - 0.8;
      const h = (rank ? 32 : 48) - Math.abs(i) * 4;
      const r = rank ? 1.8 : 2.45;
      put('pipe', rank ? 0x94e9ef : 0x64bedc, x, base, z, r, h, r);
      for (const y of [0.24, 0.79]) put('drum', 0xd7faff, x, base + h*y, z, r*1.12, 1, r*1.12);
      put('block', 0x244d74, x, base + h*0.68, z + r*0.95, r, 2.1, 0.38);
    }
  }
  for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
    const x = side*(27 + i*4), z = 7 - i*6, y = ground(x,z), h = 16 + i*8;
    put('drum', 0x416990, x,y+2,z, 4,7,4);
    put('spire', 0xc3f6ff, x,y+4+h/2,z, 4,h,4);
  }
}

function observatory({ put, ground }) {
  const stone = 0xc48951, gilt = 0xffce65;
  // Continuous level channel on spring arches; piers vary with the hillside.
  for (let i = -3; i <= 3; i++) {
    const x = i*11, base = ground(x,0)-1;
    put('block', stone, x,(base+9)/2,0, 3,9-base,4.6);
    put('block', gilt, x,8.6,0, 3.8,1,5.3);
    if (i === 3) break;
    put('arcade', 0xe7bd7f, x+5.5,9,0, 1,1,1);
    put('block', gilt, x+5.5,16.3,0, 11,0.8,4.8);
    put('block', 0x319997, x+5.5,16.8,0, 11,0.3,2.5);
  }
  put('drum', stone, 0,10,0, 6,22,6);
  put('drum', 0x287878, 0,20.5,0, 7.4,2.3,7.4);
  put('drum', gilt, 0,22.4,0, 6.5,1.6,6.5);
  // Armillary meridian, oblique ecliptic and equatorial hoop over a brass sun.
  put('ring', gilt, 0,33,0, 11,11,11, 0,-0.25);
  put('ring', 0x59aba0, 0,33,0, 10,10,10, 0.6,1.15);
  put('ring', gilt, 0,33,0, 13,13,13, 1.15,0,-0.28);
  put('sun', 0xffdf85, 0,33,0, 4,4,4);
  put('drum', gilt, 0,32,0, 0.55,24,0.55);
}

function fracturedCrown({ put, ground }) {
  // The missing front sector reveals the far tines through the hanging links.
  for (let i = 0; i <= 8; i++) {
    const a = 0.72 + i*(2*Math.PI-1.44)/8;
    const x = 20*Math.sin(a), z = 14*Math.cos(a), y = ground(x,z)-1;
    const h = 18 + (i*7 % 13);
    put('drum', 0x39263e, x,(y+16)/2,z, 4.8,16-y,4.8);
    put('drum', 0x995046, x,15,z, 5,1.4,5);
    put('spire', 0x281e32, x+1.6*Math.sin(a),16+h/2,z+1.6*Math.cos(a), 5.5,h,5.5,0,a,0.14);
    if (i < 8) {
      const b = a + (2*Math.PI-1.44)/8, dx = 20*Math.sin(b)-x, dz = 14*Math.cos(b)-z;
      put('block', 0x573747, x+dx/2,13,z+dz/2, Math.hypot(dx,dz),4,5,0,-Math.atan2(dz,dx));
    }
  }
  for (const tier of [0,1]) for (let i=0; i<=14; i++) {
    const t = i/7-1, span = 20*Math.sin(0.72), sag = tier ? 6 : 3.8;
    put('link', i%2 ? 0xb47c69 : 0x865d60, t*span, 17-tier*4-sag*(1-t*t),14*Math.cos(0.72),
      1.42,0.93,1, i%2 ? 1.02 : 0,0,Math.atan(2*sag*t/span));
  }
}

export function buildRegionalSkylines(terrain) {
  const profile = [[1,0],[1,1],[0.77,1],[0.77,0.83],[0,0.83]];
  const pipe = new T.LatheGeometry(profile.map(([r,y]) => new T.Vector2(r,y)), 10);
  // Bevel-cut open mouths present a dark well even from a low camera.
  const p = pipe.attributes.position;
  for (let i=0; i<p.count; i++) if (p.getY(i)>0.8) p.setY(i,p.getY(i)-0.055*(1+p.getZ(i)));
  pipe.computeVertexNormals();
  const arch = new T.Shape();
  arch.moveTo(-5.5,0); arch.lineTo(-4.4,0);
  arch.absarc(0,0,4.4,Math.PI,0,true); arch.lineTo(5.5,0);
  arch.lineTo(5.5,7); arch.lineTo(-5.5,7); arch.closePath();
  const shapes = {
    pipe, arcade: new T.ExtrudeGeometry(arch,{depth:4,bevelEnabled:false,curveSegments:8}).translate(0,0,-2),
    block: new T.BoxGeometry(), drum: new T.CylinderGeometry(1,1,1,10),
    spire: new T.ConeGeometry(1,1,5), ring: new T.TorusGeometry(1,0.065,6,36),
    sun: new T.IcosahedronGeometry(1,1), link: new T.TorusGeometry(1,0.19,6,12)
  };
  const material = new T.MeshStandardMaterial({roughness:0.55,metalness:0.18,flatShading:true});
  return [
    // Snow (.014 fog density) needs the closest backdrop; the gold arcade can
    // sit deeper in clear air. Offset the crown east of the axial trial gate.
    ['ice', 4,-101, iceOrgan], ['gold', 18,-118, observatory], ['devil', 65,-82, fracturedCrown]
  ].map(([id,dx,dz,build]) => {
    const {x,z} = CONTINENTS[id].castle;
    const station = workshop(`skyline-${id}`,x+dx,z+dz,terrain,material,shapes);
    build(station);
    return station.finish();
  });
}
