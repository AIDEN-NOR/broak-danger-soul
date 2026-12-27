import * as THREE from 'three';
import { cloneModelScene } from '../engine/assetLoader.js';
import { buildFloorSigils } from './dungeonArt.js';

import { encounter } from '../game/trials.js';

export const DUNGEON_ORIGIN_Y = -200;

export function buildDungeonInstance(dungeonDef, textures, models) {
  const group = new THREE.Group();
  const baseY = DUNGEON_ORIGIN_Y;
  const theme = dungeonDef.theme;

  const floorMat = new THREE.MeshStandardMaterial({
    map: textures.stone,
    color: theme.floor,
    roughness: 0.88,
    metalness: 0.12
  });
  const wallMat = new THREE.MeshStandardMaterial({
    map: textures.stone,
    color: theme.wall,
    roughness: 0.9,
    metalness: 0.1
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: theme.accent,
    emissive: theme.accent,
    emissiveIntensity: 0.4,
    roughness: 0.4
  });

  // Ambient + directional lights inside dungeon
  const hemi = new THREE.HemisphereLight(theme.light, 0x120c18, 0.9);
  hemi.position.set(0, baseY + 30, -100);
  group.add(hemi);

  // Room layout along -Z: 5 chambers separated by corridors
  // Centers: z = 0, -48, -96, -144, -204
  const rooms = [
    { index: 0, name: 'Зал I · Входной Авангард', z: 0, w: 28, l: 28, type: 'vanguard' },
    { index: 1, name: 'Зал II · Зал Испытаний (Мини-Босс I)', z: -48, w: 32, l: 30, type: 'miniboss1' },
    { index: 2, name: 'Зал III · Алтарь Передышки и Тени', z: -96, w: 30, l: 30, type: 'sanctuary' },
    { index: 3, name: 'Зал IV · Зал Стражей (Мини-Босс II)', z: -144, w: 32, l: 30, type: 'miniboss2' },
    { index: 4, name: `Зал V · Тронный Зал (${dungeonDef.boss.name})`, z: -206, w: 46, l: 46, type: 'boss' }
  ];

  // Narrow approaches, broad arenas and longer sanctuaries share door anchors.
  const [entry,arena,length] = [
    [26,32,28],[34,36,32],[30,28,38],[38,28,34],[26,38,28],
    [36,26,38],[40,36,36],[28,40,28],[34,34,40],[38,40,34],[34,38,38],[40,36,36]
  ][dungeonDef.index-1];
  rooms[0].w = entry;
  rooms[1].w = rooms[3].w = arena;
  rooms[2].l = length;
  rooms[2].w = entry+2;
  const count = encounter({def:dungeonDef}).waves.length;
  if (count===4) rooms.splice(2,1);
  if (count===6) rooms.splice(4,0,{type:'guard',w:arena,l:30});
  rooms.forEach((room,i)=>{
    room.index = i;
    room.z = -48*i - (room.type==='boss' ? 14 : 0);
  });
  const sigils = buildFloorSigils(rooms, theme);
  sigils.position.y = baseY + 0.02;
  group.add(sigils);
  const barriers = [];
  const animated = [];
  const campfires = [];
  const ribMatrices = [];
  const sconceMatrices = [];
  const _ribObj = new THREE.Object3D();

  const addBox = (w, h, d, x, y, z, mat) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, baseY + y, z);
    m.receiveShadow = true;
    m.castShadow = false;
    group.add(m);
    return m;
  };

  // Build chambers
  for (let i = 0; i < rooms.length; i++) {
    const r = rooms[i];
    // Floor
    addBox(r.w, 1, r.l, 0, -0.5, r.z, floorMat);
    // Side walls (left & right)
    const wallH = r.type === 'boss' ? 14 : 9.5;
    addBox(2.2, wallH, r.l, -r.w / 2 - 1.1, wallH / 2, r.z, wallMat);
    addBox(2.2, wallH, r.l, r.w / 2 + 1.1, wallH / 2, r.z, wallMat);

    // Back wall for Room 0 (south) and the throne (north)
    if (i === 0) {
      addBox(r.w + 4.4, wallH, 2.2, 0, wallH / 2, r.z + r.l / 2 + 1.1, wallMat);
    }
    if (i === rooms.length - 1) {
      addBox(r.w + 4.4, wallH, 2.2, 0, wallH / 2, r.z - r.l / 2 - 1.1, wallMat);
    }

    // Glowing trim strips along floor edges
    addBox(0.45, 0.25, r.l - 2, -r.w / 2 + 0.6, 0.14, r.z, trimMat);
    addBox(0.45, 0.25, r.l - 2, r.w / 2 - 0.6, 0.14, r.z, trimMat);

    // Architectural stone buttress ribs + glowing wall sconces along chamber walls
    const ribCount = r.type === 'boss' ? 4 : 3;
    for (let k = 0; k < ribCount; k++) {
      const rz = r.z - r.l * 0.36 + (k / Math.max(1, ribCount - 1)) * (r.l * 0.72);
      for (const sx of [-1, 1]) {
        _ribObj.position.set(sx * (r.w / 2 - 0.35), baseY + wallH * 0.5, rz);
        _ribObj.rotation.set(0, 0, 0);
        _ribObj.scale.set(1.15, wallH, 1.35);
        _ribObj.updateMatrix();
        ribMatrices.push(_ribObj.matrix.clone());

        _ribObj.position.set(sx * (r.w / 2 - 1.0), baseY + 4.2, rz);
        _ribObj.scale.set(0.32, 1.1, 0.32);
        _ribObj.updateMatrix();
        sconceMatrices.push(_ribObj.matrix.clone());
      }
      // Overhead stone arch beam framing the vaulted chamber
      _ribObj.position.set(0, baseY + wallH - 0.65, rz);
      _ribObj.scale.set(r.w + 1.2, 1.15, 1.2);
      _ribObj.updateMatrix();
      ribMatrices.push(_ribObj.matrix.clone());
    }

    // Decorative pillars & braziers inside each room
    const px = r.w / 2 - 4.2;
    const pzOff = r.l / 2 - 5.5;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const pillarX = sx * px;
        const pillarZ = r.z + sz * pzOff;
        if (models.shrine_pillar) {
          const p = cloneModelScene(models.shrine_pillar);
          if (p) {
            p.position.set(pillarX, baseY, pillarZ);
            p.scale.setScalar(r.type === 'boss' ? 2.1 : 1.5);
            group.add(p);
          }
        } else {
          addBox(1.6, wallH - 1, 1.6, pillarX, (wallH - 1) / 2, pillarZ, wallMat);
        }
        // Glowing torch crystal on top
        const flame = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.55, 0),
          new THREE.MeshBasicMaterial({ color: theme.accent })
        );
        flame.position.set(pillarX, baseY + (r.type === 'boss' ? 6.2 : 4.2), pillarZ);
        group.add(flame);
        animated.push((t) => {
          flame.rotation.y = t * 2.2 + pillarX;
          flame.position.y = baseY + (r.type === 'boss' ? 6.2 : 4.2) + Math.sin(t * 4 + pillarZ) * 0.18;
        });
      }
    }

    // PointLight for each room
    const roomLight = new THREE.PointLight(theme.light, r.type === 'boss' ? 4.5 : 3.0, r.type === 'boss' ? 48 : 34);
    roomLight.position.set(0, baseY + (r.type === 'boss' ? 10 : 7), r.z);
    group.add(roomLight);

    // Sanctuary campfire in Room 2 (heals player between battles!)
    if (r.type === 'sanctuary') {
      const firePos = new THREE.Vector3(0, baseY, r.z + 6);
      campfires.push(firePos);
      const fireMesh = new THREE.Mesh(
        new THREE.ConeGeometry(0.85, 2.0, 8),
        new THREE.MeshBasicMaterial({ color: 0x55ffbb, transparent: true, opacity: 0.9 })
      );
      fireMesh.position.set(0, baseY + 1.0, r.z + 6);
      group.add(fireMesh);
      const healLight = new THREE.PointLight(0x55ffbb, 3.8, 16);
      healLight.position.set(0, baseY + 2.4, r.z + 6);
      group.add(healLight);
      animated.push((t) => {
        fireMesh.scale.y = 0.85 + Math.sin(t * 7) * 0.2;
        fireMesh.rotation.y = t * 2;
      });
    }

    // Corridor connecting room i -> room i+1
    if (i < rooms.length - 1) {
      const nextR = rooms[i + 1];
      const zStart = r.z - r.l / 2;
      const zEnd = nextR.z + nextR.l / 2;
      const corrLen = Math.abs(zEnd - zStart);
      const corrZ = (zStart + zEnd) / 2;
      const corrW = 10;

      // Front/back wall segments flanking the corridor opening
      const flankW = (r.w - corrW) / 2 + 1.1;
      addBox(flankW, wallH, 2.2, -(corrW / 2 + flankW / 2), wallH / 2, zStart, wallMat);
      addBox(flankW, wallH, 2.2, (corrW / 2 + flankW / 2), wallH / 2, zStart, wallMat);

      const nextWallH = nextR.type === 'boss' ? 14 : 9.5;
      const nextFlankW = (nextR.w - corrW) / 2 + 1.1;
      addBox(nextFlankW, nextWallH, 2.2, -(corrW / 2 + nextFlankW / 2), nextWallH / 2, zEnd, wallMat);
      addBox(nextFlankW, nextWallH, 2.2, (corrW / 2 + nextFlankW / 2), nextWallH / 2, zEnd, wallMat);

      // Corridor floor & side walls
      addBox(corrW, 1, corrLen + 2, 0, -0.5, corrZ, floorMat);
      addBox(2.0, 8.5, corrLen + 2, -corrW / 2 - 1.0, 4.25, corrZ, wallMat);
      addBox(2.0, 8.5, corrLen + 2, corrW / 2 + 1.0, 4.25, corrZ, wallMat);

      // Sealable glowing rune barrier blocking entry to next room until current room is cleared!
      const barrierMat = new THREE.MeshBasicMaterial({
        color: theme.accent,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide
      });
      const barrierMesh = new THREE.Mesh(new THREE.PlaneGeometry(corrW - 0.5, 7.5), barrierMat);
      barrierMesh.position.set(0, baseY + 3.75, zStart - 1.5);
      group.add(barrierMesh);
      barriers.push({
        roomIndex: i,
        zBlock: zStart - 1.5,
        mesh: barrierMesh,
        open: false
      });
      animated.push((t) => {
        if (barrierMesh.visible) {
          barrierMat.opacity = 0.42 + Math.sin(t * 4.5 + i) * 0.16;
        }
      });
    }
  }

  // Commit instanced architectural stone ribs & glowing wall sconces (2 draw calls total)
  if (ribMatrices.length > 0) {
    const ribMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), wallMat, ribMatrices.length);
    ribMesh.receiveShadow = true;
    ribMatrices.forEach((m, idx) => ribMesh.setMatrixAt(idx, m));
    group.add(ribMesh);
  }
  if (sconceMatrices.length > 0) {
    const sconceMesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.65, 0), trimMat, sconceMatrices.length);
    sconceMatrices.forEach((m, idx) => sconceMesh.setMatrixAt(idx, m));
    group.add(sconceMesh);
  }

  // Exit Portal in Boss Room (appears after Main Boss dies!)
  const exitPortalGroup = new THREE.Group();
  exitPortalGroup.position.set(0, baseY + 2.4, rooms.at(-1).z - 15);
  const exitRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.4, 0.28, 12, 32),
    new THREE.MeshBasicMaterial({ color: 0x3fd6a0 })
  );
  const exitCore = new THREE.Mesh(
    new THREE.CircleGeometry(2.15, 24),
    new THREE.MeshBasicMaterial({ color: 0x22cc88, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
  );
  const exitLight = new THREE.PointLight(0x3fd6a0, 4.5, 18);
  exitPortalGroup.add(exitRing, exitCore, exitLight);
  exitPortalGroup.visible = false;
  group.add(exitPortalGroup);
  animated.push((t) => {
    if (exitPortalGroup.visible) {
      exitRing.rotation.z = t * 1.8;
    }
  });

  // Entrance Return Portal behind spawn in Room 0 (always usable to retreat)
  const backPortalPos = new THREE.Vector3(0, baseY, 10.5);
  const backRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.7, 0.2, 10, 24),
    new THREE.MeshBasicMaterial({ color: 0x7ce8ff })
  );
  backRing.position.set(0, baseY + 2.0, 11.2);
  group.add(backRing);
  animated.push((t) => { backRing.rotation.z = -t * 1.4; });

  return {
    group,
    baseY,
    rooms,
    barriers,
    animated,
    campfires,
    spawnPos: new THREE.Vector3(0, baseY, 2),
    exitPortalGroup,
    exitPortalPos: new THREE.Vector3(0, baseY, rooms.at(-1).z - 15),
    backPortalPos
  };
}
