import * as THREE from 'three';

// Stylized 3D character & creature builders (WoW / Aion proportions & readability)

export function createHeroModel(textures) {
  const root = new THREE.Group();

  // Tattered Temple Robe (Cream/Ivory with Gold Trim)
  const robeMat = new THREE.MeshStandardMaterial({ color: 0xd9cdb8, roughness: 0.78 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xd4a442, roughness: 0.4, metalness: 0.55 });
  const darkClothMat = new THREE.MeshStandardMaterial({ color: 0x2a202b, roughness: 0.85 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe6bfa0, roughness: 0.7 });
  const burnedMat = new THREE.MeshStandardMaterial({
    map: textures.charred,
    emissive: 0xff4514,
    emissiveIntensity: 0.85,
    roughness: 0.6
  });

  // Torso / Robe Body
  const robeLower = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.62, 1.05, 10), robeMat);
  robeLower.position.y = 0.55;
  robeLower.castShadow = true;
  root.add(robeLower);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.4, 0.85, 10), darkClothMat);
  torso.position.y = 1.38;
  torso.castShadow = true;
  root.add(torso);

  // Gold temple stole / sash
  const sash = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.35, 0.88), trimMat);
  sash.position.set(0, 1.12, 0);
  root.add(sash);

  // Shoulder Mantle
  const mantle = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.52, 0.25, 10), robeMat);
  mantle.position.y = 1.72;
  root.add(mantle);

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), skinMat);
  head.position.y = 2.12;
  head.castShadow = true;
  root.add(head);

  // Hair / Hood edge
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.34, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
    new THREE.MeshStandardMaterial({ color: 0x261a14, roughness: 0.9 })
  );
  hair.position.y = 2.15;
  root.add(hair);

  // ICONIC FEATURE 1: ONE CURVED DEMONIC HORN (Right side of head)
  const hornGroup = new THREE.Group();
  hornGroup.position.set(0.18, 2.34, 0.08);
  hornGroup.rotation.z = -0.45;
  hornGroup.rotation.x = 0.25;
  const hornBase = new THREE.Mesh(
    new THREE.ConeGeometry(0.09, 0.48, 8),
    new THREE.MeshStandardMaterial({
      color: 0x3b1214,
      emissive: 0x991f14,
      emissiveIntensity: 0.45,
      roughness: 0.5
    })
  );
  hornBase.position.y = 0.22;
  hornGroup.add(hornBase);
  root.add(hornGroup);

  // Left Arm (Normal + Blessed Temple Staff / Icon-Brush)
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.56, 1.68, 0);
  const leftSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.72, 8), robeMat);
  leftSleeve.position.y = -0.32;
  leftArm.add(leftSleeve);

  const staff = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 2.35, 8),
    new THREE.MeshStandardMaterial({ color: 0x5c3a1e, roughness: 0.8 })
  );
  staff.position.set(0, -0.35, 0.25);
  staff.rotation.x = 0.28;
  leftArm.add(staff);

  const staffOrb = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.18, 0),
    new THREE.MeshBasicMaterial({ color: 0xffe484 })
  );
  staffOrb.position.set(0, 0.8, 0.58);
  leftArm.add(staffOrb);
  root.add(leftArm);

  // ICONIC FEATURE 2: CHARRED BURNED RIGHT ARM (Glowing Ash & Fire)
  const rightArm = new THREE.Group();
  rightArm.position.set(0.56, 1.68, 0);
  const burnedArmMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.76, 8), burnedMat);
  burnedArmMesh.position.y = -0.34;
  rightArm.add(burnedArmMesh);

  const burnedHand = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), burnedMat);
  burnedHand.position.y = -0.76;
  rightArm.add(burnedHand);

  const handGlow = new THREE.PointLight(0xff551a, 2.2, 7);
  handGlow.position.set(0, -0.75, 0.15);
  rightArm.add(handGlow);
  root.add(rightArm);

  // Spectral Archangel Wings (Hidden until Skill [5] is used!)
  const wingsGroup = new THREE.Group();
  wingsGroup.position.set(0, 1.62, -0.32);
  wingsGroup.visible = false;

  const wingLeftMat = new THREE.MeshBasicMaterial({
    color: 0xffe694,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.85
  });
  const wingRightMat = new THREE.MeshBasicMaterial({
    color: 0xff6229,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.85
  });

  const makeWing = (side, mat) => {
    const w = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const feather = new THREE.Mesh(new THREE.ConeGeometry(0.22 - i * 0.03, 1.9 - i * 0.22, 4), mat);
      feather.rotation.z = side * (1.1 + i * 0.24);
      feather.position.set(side * (0.95 + i * 0.12), 0.35 - i * 0.28, -0.15 * i);
      w.add(feather);
    }
    return w;
  };
  const leftWing = makeWing(-1, wingLeftMat);
  const rightWing = makeWing(1, wingRightMat);
  wingsGroup.add(leftWing, rightWing);
  root.add(wingsGroup);

  // Subtle Moral Choice Aura Ring under hero
  const auraRing = new THREE.Mesh(
    new THREE.RingGeometry(0.75, 0.98, 28),
    new THREE.MeshBasicMaterial({ color: 0xffd27d, side: THREE.DoubleSide, transparent: true, opacity: 0.0 })
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.08;
  root.add(auraRing);

  return {
    root,
    leftArm,
    rightArm,
    handGlow,
    wingsGroup,
    leftWing,
    rightWing,
    auraRing
  };
}

export function createHermitModel() {
  const group = new THREE.Group();
  const cloakMat = new THREE.MeshStandardMaterial({ color: 0x4d3a2c, roughness: 0.9 });
  const beardMat = new THREE.MeshStandardMaterial({ color: 0xe6e0d5, roughness: 0.85 });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.68, 1.7, 10), cloakMat);
  body.position.y = 0.85;
  body.castShadow = true;
  group.add(body);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.3, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xdfb898, roughness: 0.8 })
  );
  head.position.y = 1.98;
  group.add(head);

  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.65, 8), beardMat);
  beard.position.set(0, 1.65, 0.2);
  beard.rotation.x = Math.PI;
  group.add(beard);

  const staff = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.05, 2.4, 6),
    new THREE.MeshStandardMaterial({ color: 0x3b2414 })
  );
  staff.position.set(0.58, 1.2, 0.25);
  group.add(staff);

  const lantern = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.16, 0),
    new THREE.MeshBasicMaterial({ color: 0xffd166 })
  );
  lantern.position.set(0.58, 2.35, 0.25);
  group.add(lantern);

  // Floating Golden WoW-style Quest Marker "!"
  const questMarker = new THREE.Group();
  questMarker.position.y = 3.1;
  const bar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.05, 0.55, 8),
    new THREE.MeshBasicMaterial({ color: 0xffd740 })
  );
  bar.position.y = 0.28;
  const dot = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffd740 })
  );
  dot.position.y = -0.15;
  questMarker.add(bar, dot);
  group.add(questMarker);

  return { root: group, questMarker };
}

export function createSpiritModel() {
  const group = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.75, 1),
    new THREE.MeshBasicMaterial({ color: 0x6ef2ff, transparent: true, opacity: 0.9 })
  );
  core.position.y = 2.1;
  group.add(core);

  const chains = new THREE.Mesh(
    new THREE.TorusGeometry(1.15, 0.07, 6, 20),
    new THREE.MeshStandardMaterial({ color: 0x261229, emissive: 0x6e1455, emissiveIntensity: 0.7 })
  );
  chains.position.y = 2.1;
  chains.rotation.x = 0.6;
  group.add(chains);

  return { root: group, core, chains };
}

export function createEnemyModel(type, textures) {
  const group = new THREE.Group();

  if (type === 'imp') {
    const body = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.58, 0),
      new THREE.MeshStandardMaterial({ color: 0x5c2028, roughness: 0.75 })
    );
    body.position.y = 0.95;
    body.castShadow = true;
    group.add(body);

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.36, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0x732732, roughness: 0.7 })
    );
    head.position.y = 1.62;
    group.add(head);

    // Two little horns & glowing eyes
    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(
        new THREE.ConeGeometry(0.08, 0.34, 6),
        new THREE.MeshStandardMaterial({ color: 0x1a0d10 })
      );
      horn.position.set(side * 0.2, 1.96, 0.05);
      horn.rotation.z = -side * 0.35;
      group.add(horn);

      const eye = new THREE.Mesh(
        new THREE.SphereGeometry(0.06, 6, 6),
        new THREE.MeshBasicMaterial({ color: 0xffaa22 })
      );
      eye.position.set(side * 0.13, 1.66, 0.31);
      group.add(eye);
    }
    return { root: group, hitMeshes: [body, head] };
  }

  if (type === 'wolf') {
    const wolfMat = new THREE.MeshStandardMaterial({ color: 0x2d2838, roughness: 0.85 });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.72, 1.65), wolfMat);
    torso.position.y = 0.85;
    torso.castShadow = true;
    group.add(torso);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.5, 0.65), wolfMat);
    head.position.set(0, 1.15, 0.95);
    group.add(head);

    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(
        new THREE.SphereGeometry(0.06, 6, 6),
        new THREE.MeshBasicMaterial({ color: 0xff3b3b })
      );
      eye.position.set(side * 0.16, 1.24, 1.26);
      group.add(eye);
    }
    return { root: group, hitMeshes: [torso, head] };
  }

  // EPIC CHAPTER 1 BOSS: Three-Headed Black Serpent (Mushoku Tensei inspired!)
  const scaleMat = new THREE.MeshStandardMaterial({
    map: textures.charred,
    color: 0x2b1d26,
    emissive: 0x59120a,
    emissiveIntensity: 0.55,
    roughness: 0.55,
    metalness: 0.25
  });

  const mainBody = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.3, 3.6, 12), scaleMat);
  mainBody.position.y = 1.8;
  mainBody.castShadow = true;
  group.add(mainBody);

  // Coiled tail base
  const coil = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.75, 10, 20), scaleMat);
  coil.rotation.x = Math.PI / 2;
  coil.position.y = 0.65;
  group.add(coil);

  const heads = [];
  const headConfigs = [
    { x: -1.65, y: 4.3, z: 0.6, rotY: 0.25 },
    { x: 0, y: 5.1, z: 1.0, rotY: 0 },
    { x: 1.65, y: 4.3, z: 0.6, rotY: -0.25 }
  ];

  headConfigs.forEach((cfg) => {
    const neckGroup = new THREE.Group();
    neckGroup.position.set(cfg.x * 0.55, 3.1, 0.3);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 2.1, 8), scaleMat);
    neck.position.set(cfg.x * 0.35, 0.9, 0.3);
    neck.rotation.z = -cfg.x * 0.18;
    neckGroup.add(neck);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.78, 1.45), scaleMat);
    head.position.set(cfg.x * 0.55, 1.9, 0.75);
    head.rotation.y = cfg.rotY;
    head.castShadow = true;
    neckGroup.add(head);

    // Glowing fiery jaws & eyes
    const jawGlow = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.22, 0.85),
      new THREE.MeshBasicMaterial({ color: 0xff5511 })
    );
    jawGlow.position.set(cfg.x * 0.55, 1.62, 1.05);
    neckGroup.add(jawGlow);

    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xffd23f })
      );
      eye.position.set(cfg.x * 0.55 + side * 0.32, 2.08, 1.38);
      neckGroup.add(eye);
    }

    group.add(neckGroup);
    heads.push(neckGroup);
  });

  return { root: group, heads, hitMeshes: [mainBody, coil] };
}
