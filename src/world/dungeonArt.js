import * as THREE from 'three';

export function buildFloorSigils(rooms, theme) {
  const positions = [], colors = [], indices = [];
  const stone = new THREE.Color(theme.floor);
  const ink = stone.clone().lerp(new THREE.Color(theme.accent), 0.5);
  const silver = ink.clone().lerp(new THREE.Color(0xe4ddca), 0.35);

  // Stitch pairs of inner/outer vertices into a flat, upward-facing ribbon.
  function band(z, radius, width, sides, color, valley = 1) {
    const start = positions.length / 3;
    for (let i = 0; i < sides; i++) {
      const angle = i * 2 * Math.PI / sides;
      const outer = radius * (i % 2 ? valley : 1);
      for (const r of [outer - width, outer]) {
        positions.push(r * Math.sin(angle), 0, z - r * Math.cos(angle));
        colors.push(color.r, color.g, color.b);
      }
      const a = start + 2 * i;
      const b = start + 2 * ((i + 1) % sides);
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }

  for (const room of rooms) {
    const r = Math.min(room.w, room.l) * 0.29;
    if (room.type === 'sanctuary') {
      // Quiet concentric halos around the healing fire.
      const hearthZ = room.z + 6;
      band(hearthZ, r * 0.7, 0.3, 48, ink);
      band(hearthZ, r * 0.56, 0.16, 48, silver);
    } else if (room.type === 'boss') {
      // An eight-point crown enclosing the throne seal.
      band(room.z, r, 0.75, 16, ink, 0.68);
      band(room.z, r * 0.49, 0.38, 8, silver);
    } else {
      // Compass diamonds mark the approach; each trial adds another rank.
      const ranks = room.type === 'miniboss2' ? 3 : room.type === 'miniboss1' ? 2 : 1;
      for (let i = 0; i < ranks; i++) {
        band(room.z, r * (0.82 - 0.22 * i), 0.36, 4, i % 2 ? silver : ink);
      }
    }
  }

  // Chevron inlays share the room mesh. Leave the walking lane uncluttered.
  for (let i = 1; i < rooms.length; i++) {
    const near = rooms[i-1].z - rooms[i-1].l / 2;
    const far = rooms[i].z + rooms[i].l / 2;
    const marks = Math.max(1, Math.floor((near - far) / 5));
    const tint = rooms[i].type === 'sanctuary' ? new THREE.Color(0x71d2ae) : silver;
    for (let j = 0; j < marks; j++) {
      const z = near + (far-near)*(j+0.5)/marks;
      for (const x of [-3.35,3.35]) {
        const start = positions.length / 3;
        for (const [dx,dz] of [[-0.7,0.5],[0,-0.5],[0.7,0.5],[-0.7,0.87],[0,-0.13],[0.7,0.87]]) {
          positions.push(x+dx,0,z+dz); colors.push(tint.r,tint.g,tint.b);
        }
        for (const k of [0,3,1,1,3,4,1,4,2,2,4,5]) indices.push(start+k);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  return new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true }));
}
