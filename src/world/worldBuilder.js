import {mirrorUniforms,reflectionGLSL} from '../engine/planar.js';
import {surfaceDetail,bankReeds} from '../engine/surfaceDetail.js';
import {cottage} from './cottages.js';
import {springFair,marketStall} from './springFair.js';
import {buildHearths} from './hearths.js';
import { createWeather } from './weather.js';
import { createStream } from './stream.js';
import { TILE_SIZE } from '../data/frontier.js';
import * as THREE from 'three';
import { WORLD_LOCATIONS } from '../data/gameData.js';
import { DUNGEONS } from '../data/dungeons.js';
import { CONTINENTS } from '../data/continents.js';
import { buildContinentsAndOcean } from './continentsBuilder.js';
import { buildFlyffCanopyTrees } from './flyffTrees.js';
import { buildFlyffTownPlaza } from './flyffTownArt.js';
import { cloneModelScene } from '../engine/assetLoader.js';

// Multi-Continent Stylized Slavic RPG World: Ocean + 4 Continents + Floating Sky Islands!
const locs = [
  [WORLD_LOCATIONS.royalCity, 62, 0.3],
  [CONTINENTS.ice.castle, 60, 0.4],
  [CONTINENTS.gold.castle, 60, 0.4],
  [{x:700,z:94},68,.4],
  [{x:700,z:51},34,.4],
  [{x:34,z:64},31,.3],
  [CONTINENTS.devil.castle, 52, 0.5],
  [CONTINENTS.rus.dock, 16, 0.4],
  [CONTINENTS.ice.dock, 16, 0.4],
  [CONTINENTS.gold.dock, 16, 0.4],
  [CONTINENTS.devil.dock, 16, 0.4],
  [WORLD_LOCATIONS.hermitHut, 40, 0.2],
  [WORLD_LOCATIONS.chapel, 15, 0.35],
  [WORLD_LOCATIONS.westCastle, 22, 0.4],
  [WORLD_LOCATIONS.pogostCastle, 22, 0.35],
  [WORLD_LOCATIONS.ancientShrine, 13, 0.45],
  [WORLD_LOCATIONS.wolfDen, 16, 0.35],
  [WORLD_LOCATIONS.goldenGrove, 18, 0.45],
  [WORLD_LOCATIONS.frostPass, 18, 0.65],
  [WORLD_LOCATIONS.bossCastle, 26, 0.55]
];
for (const d of DUNGEONS) {
  locs.push([d.portal, 16, 0.4]);
}

export function getTerrainHeight(x, z) {
  // Floating Sky Islands (Kingdom of God, y = +85!)
  const sky = CONTINENTS.sky;
  if (Math.hypot(x - sky.cx, z - sky.cz) < sky.radius) {
    return sky.baseY;
  }

  // Compute island elevation mask across the 4 sea continents (ocean surface is y = -1.9)
  let islandMask = 0;
  for (const key of ['rus', 'ice', 'gold', 'devil']) {
    const c = CONTINENTS[key];
    const dist = Math.hypot(x - c.cx, z - c.cz);
    if (dist < c.radius) {
      const edge = Math.max(0, Math.min(1, (c.radius - dist) / 48));
      islandMask = Math.max(islandMask, edge * edge * (3 - 2 * edge));
    }
  }
  if (islandMask <= 0.001) return -6.5;

  if(Math.abs(x+22)<14&&Math.abs(z-55)<6)return 1.2;
  // Flyff-inspired sweeping hills, broad valleys & dramatic earthen ridges
  const macroHill =
    Math.sin(x * 0.017 + 0.6) * Math.cos(z * 0.015 - 0.3) * 6.8 +
    Math.cos(x * 0.029 - z * 0.024) * 4.2;
  const ridge = Math.pow(Math.abs(Math.sin(x * 0.013 - z * 0.018 + 1.1)), 1.6) * 5.2;
  let h =
    macroHill + ridge * 0.55 +
    Math.sin(x * 0.048) * Math.cos(z * 0.048) * 1.6 +
    Math.sin(x * 0.095 + z * 0.075) * 0.45;

  // Scenic sunken inland valley lake in eastern Rus (x=86, z=-34, naturally filled by y=-1.9 water!)
  const lakeDist = Math.hypot((x - 86) * 0.85, (z + 34) * 1.15);
  const lakeBasin = 1 - Math.max(0, Math.min(1, (lakeDist - 22) / 26));
  const lakeSmooth = lakeBasin * lakeBasin * (3 - 2 * lakeBasin);
  h -= lakeSmooth * 9.5;

  // Keep main roads gently graded so walking never hits vertical cliffs
  const roadW = getPathFactor(x, z);
  if (roadW > 0.01) {
    h = h * (1 - roadW * 0.72) + 0.65 * (roadW * 0.72);
  }

  for (const [loc, radius, targetH] of locs) {
    if(Math.abs(x-loc.x)>=radius||Math.abs(z-loc.z)>=radius)continue;
    const dist = Math.hypot(x - loc.x, z - loc.z);
    if (dist < radius) {
      const t = Math.max(0, Math.min(1, (dist - radius * 0.52) / (radius * 0.48)));
      const smooth = t * t * (3 - 2 * t);
      h = targetH * (1 - smooth) + h * smooth;
    }
  }
  // The shrine pond needs a basin with a continuous rim on the hillside.
  const bank=Math.hypot(x-33,z+14);
  if(bank<17){
    const t=THREE.MathUtils.smoothstep(bank,8,17);
    h=THREE.MathUtils.lerp(.18+.34*THREE.MathUtils.smoothstep(bank,6.6,8.3),h,t);
  }
  const landY = lakeSmooth > 0.35 ? Math.max(-4.3, h + 1.1) : Math.max(0.15, h + 1.2);
  return -6.5 * (1 - islandMask) + landY * islandMask;
}

function getPathFactor(x, z) {
  if (Math.abs(x) > 130 || z < -130 || z > 270) return 0;
  const segDist = (ax, az, bx, bz) => {
    const vx = bx - ax, vz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz)));
    return Math.hypot(x - (ax + t * vx), z - (az + t * vz));
  };

  const L = WORLD_LOCATIONS;
  const d = Math.min(
    segDist(L.royalCity.x, L.royalCity.z - 48, L.hermitHut.x, L.hermitHut.z),
    segDist(L.hermitHut.x, L.hermitHut.z, L.forestClearing.x, L.forestClearing.z),
    segDist(L.forestClearing.x, L.forestClearing.z, L.bossCastle.x, L.bossCastle.z + 18),
    segDist(L.hermitHut.x, L.hermitHut.z, L.chapel.x, L.chapel.z),
    segDist(L.hermitHut.x, L.hermitHut.z, L.westCastle.x, L.westCastle.z),
    segDist(L.westCastle.x, L.westCastle.z, L.pogostCastle.x, L.pogostCastle.z),
    segDist(L.forestClearing.x, L.forestClearing.z, L.ancientShrine.x, L.ancientShrine.z),
    segDist(L.ancientShrine.x, L.ancientShrine.z, L.wolfDen.x, L.wolfDen.z),
    segDist(L.chapel.x, L.chapel.z, L.goldenGrove.x, L.goldenGrove.z),
    segDist(L.pogostCastle.x, L.pogostCastle.z, L.frostPass.x, L.frostPass.z)
  );
  return Math.max(0, Math.min(1, 1 - (d - 2.3) / 3.0));
}

export async function buildWorld(scene, textures, models,breathe) {
  const animatedProps = [];

  // 1. Physically-Motivated Rayleigh/Mie Sky Dome + Backlit High-Altitude Clouds
  const skyGeo = new THREE.SphereGeometry(320, 40, 28);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x0a1124) },
      midColor: { value: new THREE.Color(0x3a2947) },
      horizonColor: { value: new THREE.Color(0xc9834c) },
      fogColor: { value: new THREE.Color(0x2f2436) },
      daylight: { value: 1 },
      uTime: { value: 0 },
      sunDir: { value: new THREE.Vector3(-0.52, 0.24, -0.82).normalize() }
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      uniform vec3 fogColor;
      uniform vec3 sunDir;
      uniform float daylight;
      uniform float uTime;
      varying vec3 vDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.345);
        return fract(p.x * p.y);
      }

      float skyNoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      float fbmClouds(vec2 p) {
        float v = 0.0;
        float a = 0.52;
        for (int i = 0; i < 4; i++) {
          v += a * skyNoise(p);
          p = p * 2.07 + vec2(17.3, -9.1);
          a *= 0.48;
        }
        return v;
      }

      // Henyey-Greenstein phase function for realistic Mie solar aureole
      float hgPhase(float cosTheta, float g) {
        float g2 = g * g;
        float denom = max(1.0 + g2 - 2.0 * g * cosTheta, 0.001);
        return (1.0 - g2) / (4.0 * 3.14159265 * pow(denom, 1.5));
      }

      void main() {
        vec3 ray = normalize(vDir);
        float h = clamp(ray.y, 0.0, 1.0);

        // Rayleigh vertical atmospheric gradient
        vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.24, h));
        col = mix(col, topColor, smoothstep(0.18, 0.72, h));

        // Sun & Moon directional alignment
        float cosTheta = dot(ray, sunDir);
        float sunAmt = max(cosTheta, 0.0);
        float moonAmt = max(dot(ray, -sunDir), 0.0);
        float duskBand = (1.0 - smoothstep(0.0, 0.36, abs(sunDir.y))) * daylight;

        // Mie forward scattering aureole (warm golden near dusk, crisp white-gold at noon)
        float mieWide = hgPhase(cosTheta, 0.62) * 0.48;
        float mieCore = hgPhase(cosTheta, 0.90) * 0.16;
        vec3 mieTint = mix(vec3(1.0, 0.88, 0.72), vec3(1.0, 0.56, 0.24), duskBand);
        col += mieTint * (mieWide + mieCore) * daylight * (0.45 + 0.55 * smoothstep(-0.08, 0.18, ray.y));

        // Limb-darkened 0.53-deg solar disc
        float disc = smoothstep(0.9990, 0.99965, sunAmt);
        float limb = mix(0.75, 1.0, smoothstep(0.9990, 0.9999, sunAmt));
        col += vec3(2.3, 1.95, 1.35) * disc * limb * daylight;

        // Moon disc + cool atmospheric lunar halo at night
        float nightW = 1.0 - daylight;
        col += vec3(0.76, 0.87, 1.0) * (smoothstep(0.9990, 0.99945, moonAmt) * 1.35 + 0.30 * pow(moonAmt, 75.0)) * nightW;

        // Subtle Milky Way dust ribbon + crisp twinkling stars at night
        if (nightW > 0.02 && h > 0.02) {
          float mwBand = exp(-pow(abs(dot(ray, normalize(vec3(0.45, 0.62, -0.64)))) * 3.8, 2.0));
          float mwDetail = fbmClouds(ray.xz * 3.5 + ray.y * 2.2);
          col += vec3(0.11, 0.15, 0.26) * mwBand * mwDetail * nightW * smoothstep(0.04, 0.35, h);

          vec3 grid = ray * 135.0;
          vec3 cell = floor(grid);
          float star = fract(sin(dot(cell, vec3(3.13, 52.61, 91.46))) * 21351.0);
          float twinkle = 0.72 + 0.28 * sin(uTime * (2.0 + star * 4.0) + star * 40.0);
          float spark = step(0.962, star) * (1.0 - smoothstep(0.03, 0.21, length(fract(grid) - 0.5)));
          vec3 starCol = mix(vec3(0.82, 0.89, 1.0), vec3(1.0, 0.90, 0.74), fract(star * 17.3));
          col += starCol * spark * twinkle * nightW * smoothstep(0.03, 0.25, h);
        }

        // Layered banks of sunlit cumulus. Use a single world-space direction so
        // cloud silhouettes stay continuous as the camera passes north.
        if (ray.y > 0.015) {
          vec2 uv=ray.xz/(ray.y+.19)*1.46+vec2(uTime*.011,uTime*.004);
          float billow=fbmClouds(uv);
          float mask=smoothstep(.444,.515,billow)*smoothstep(.015,.16,h);
          float lightBand=smoothstep(.48,.62,billow+.085*skyNoise(uv*2.7+sunDir.xz*.19));
          vec3 shade=mix(vec3(.39,.60,.83),vec3(.87,.41,.42),duskBand);
          vec3 cloud=mix(shade,mix(vec3(1.,.992,.94),vec3(1.,.83,.56),duskBand),lightBand);
          float rim=(1.-smoothstep(.46,.51,billow))*smoothstep(.43,.465,billow);
          cloud+=rim*.26+mieTint*pow(sunAmt,12.)*.33;
          col=mix(col,mix(topColor*.86,cloud,daylight),mask*.95);
        }
        // Distant ridges are painted behind actual terrain, never in the play area.
        float mist=1.-smoothstep(-.06,.15,ray.y);
        col=mix(col,fogColor,mist*.73);
        for(int i=0;i<2;i++){
          float fi=float(i);
          vec2 arc=normalize(ray.xz+vec2(.00001))*vec2(4.5,5.1)+fi*17.;
          float folds=skyNoise(arc)*.68+skyNoise(arc*3.1)*.25+skyNoise(arc*8.)*.07;
          float ridge=.013+folds*(.226-.082*fi);
          float cover=1.-smoothstep(ridge-.002,ridge+.002,ray.y);
          vec3 blue=mix(vec3(.235,.338,.58),vec3(.118,.23,.39),fi);
          vec3 mountain=mix(topColor*.56,blue,daylight);
          mountain=mix(mountain,horizonColor,.21+.23*(1.-fi)+.27*(1.-smoothstep(.0,.13,h)));
          col=mix(col,mountain,cover*(1.-smoothstep(20.,80.,cameraPosition.y)));
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  scene.add(sky);
  animatedProps.push((t) => {
    skyMat.uniforms.uTime.value = t;
  });

  const cloudGroup = new THREE.Group();
  const cloudPalette = [0xffc387, 0xd98fa6, 0x9b7bb8];
  for (let i = 0; i < 30; i++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: textures.softCloud,
        color: cloudPalette[i % cloudPalette.length],
        transparent: true,
        opacity: 0.28,
        depthWrite: false
      })
    );
    const angle = (i / 30) * Math.PI * 2;
    const radius = 115 + (i % 5) * 32;
    sp.position.set(Math.cos(angle) * radius, 44 + (i % 4) * 10, Math.sin(angle) * radius - 22);
    sp.scale.set(55 + (i % 4) * 16, 22 + (i % 3) * 6, 1);
    cloudGroup.add(sp);
  }
  scene.add(cloudGroup);
  animatedProps.push((t) => {
    cloudGroup.rotation.y = t * 0.005;
  });

  scene.fog = new THREE.FogExp2(0x2f2436, 0.0065);

  const ambient = new THREE.HemisphereLight(0x9bb4ff, 0x3b281c, 0.62);
  scene.add(ambient);
  const sunLight = new THREE.DirectionalLight(0xffd292, 1.92);
  sunLight.position.set(-75, 58, -95);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 25;
  sunLight.shadow.camera.far = 215;
  sunLight.shadow.bias = -0.00018;
  sunLight.shadow.normalBias = 0.042;
  const d = 52;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  scene.add(sunLight, sunLight.target);

  const rimLight = new THREE.DirectionalLight(0x7c9aff, 0.42);
  rimLight.position.set(65, 32, 75);
  scene.add(rimLight);

  const terrainTimeUniform = { value: 0 };
  animatedProps.push((t) => { terrainTimeUniform.value = t; });
  const terrainMat = new THREE.MeshStandardMaterial({ ...surfaceDetail(), roughness: 1, metalness: 0, vertexColors: true });
  terrainMat.onBeforeCompile = (shader) => {
    const zone = c => ({value:new THREE.Vector3(c.cx,c.cz,c.radius)});
    shader.uniforms.iceZone = zone(CONTINENTS.ice);
    shader.uniforms.goldZone = zone(CONTINENTS.gold);
    shader.uniforms.ashZone = zone(CONTINENTS.devil);
    shader.uniforms.uTerrainTime = terrainTimeUniform;
    shader.uniforms.uGrass = { value: textures.grass };
    shader.uniforms.uDirt = { value: textures.dirt };
    shader.uniforms.uStone = { value: textures.stone };
    shader.uniforms.uAsh = { value: textures.ash };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWorldPos;\nvarying vec3 vWorldNorm;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvWorldNorm = normalize(mat3(modelMatrix) * objectNormal);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 iceZone; uniform vec3 goldZone; uniform vec3 ashZone; uniform float uTerrainTime; uniform sampler2D uGrass;\nuniform sampler2D uDirt;\nuniform sampler2D uStone;\nuniform sampler2D uAsh;\nvarying vec3 vWorldPos;\nvarying vec3 vWorldNorm;\nfloat gCrack = 0.0;')
      .replace(
        '#include <color_fragment>',
        `
        vec2 uvG = vWorldPos.xz * 0.13;
        vec2 uvD = vWorldPos.xz * 0.17;
        vec3 cG = mix(texture2D(uGrass, uvG).rgb,texture2D(uGrass, uvG.yx*.37).rgb,.36);
        cG *= vec3(.8,.96,.89);
        vec3 cD = texture2D(uDirt, uvD).rgb;
        vec3 cS = texture2D(uStone, uvD * 0.85).rgb;
        vec3 cA = texture2D(uAsh, uvD * 0.9).rgb;
        float wD = clamp(vColor.r, 0.0, 1.0);
        float wS = clamp(vColor.g, 0.0, 1.0);
        float wA = clamp(vColor.b, 0.0, 1.0);
        float wG = clamp(1.0 - wD - wS - wA, 0.0, 1.0);
        float macro = 0.90 + 0.14 * sin(vWorldPos.x * 0.05) * cos(vWorldPos.z * 0.05);
        float flatSlope = clamp(vWorldNorm.y, 0.0, 1.0);
        float rockMask = 1.0 - smoothstep(0.72, 0.92, flatSlope);

        // Rus base: Flyff-inspired mossy-olive valley meadows + stratified brown-ochre cliff slopes
        vec3 valleyGrass = mix(cG * vec3(0.98, 1.26, 0.91), cD * vec3(0.82, 0.74, 0.58), 0.13);
        diffuseColor.rgb = (valleyGrass * wG + cD * wD + cS * wS + cA * wA) * macro;
        float strata = 0.84 + 0.16 * sin(vWorldPos.y * 1.55 + cS.r * 3.8 + sin(vWorldPos.x * 0.08) * 1.4);
        vec3 earthenCliff = mix(vec3(0.36, 0.28, 0.20), vec3(0.49, 0.40, 0.29), cS.r) * strata * macro;
        float steepSlope = 1.0 - smoothstep(0.68, 0.91, flatSlope);
        diffuseColor.rgb = mix(diffuseColor.rgb, earthenCliff, steepSlope * 0.86);

        // Continent II (Severograd): slope-driven snow deposition over dark glacier slate
        float iceW = 1.0 - smoothstep(0.80, 1.0, length(vWorldPos.xz - iceZone.xy) / iceZone.z);
        vec3 glacierRock = vec3(0.18, 0.27, 0.38) * (0.72 + cS.r * 0.55);
        vec3 freshSnow = vec3(0.76, 0.87, 0.97) * (0.82 + cS.r * 0.34);
        float snowCover = smoothstep(0.70, 0.91, flatSlope + (cS.r - 0.5) * 0.12);
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(glacierRock, freshSnow, snowCover) * macro, iceW);

        // Continent III (Solntsegrad): sunlit golden steppe, wind-rippled ochre dunes & sandstone
        float goldW = 1.0 - smoothstep(0.80, 1.0, length(vWorldPos.xz - goldZone.xy) / goldZone.z);
        float ripple = 0.5 + 0.5 * sin(vWorldPos.x * 0.32 + sin(vWorldPos.z * 0.11) * 2.4);
        vec3 goldenSand = mix(vec3(0.76, 0.60, 0.34), vec3(0.90, 0.76, 0.48), ripple * 0.65 + cD.r * 0.35);
        vec3 sandstone = vec3(0.56, 0.40, 0.25) * (0.78 + cS.r * 0.45);
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(goldenSand, sandstone, rockMask * 0.85) * macro, goldW);

        // Continent IV (Devil's Isle): fractured volcanic obsidian + pulsing magma fissures
        float cinder = 1.0 - smoothstep(0.80, 1.0, length(vWorldPos.xz - ashZone.xy) / ashZone.z);
        vec3 obsidian = (cA * 0.52 + vec3(0.06, 0.025, 0.032)) * macro;
        float veinA = abs(sin(vWorldPos.x * 0.14 + sin(vWorldPos.z * 0.11) * 1.9));
        float veinB = abs(cos(vWorldPos.z * 0.16 - sin(vWorldPos.x * 0.09) * 1.7));
        float fissure = smoothstep(0.11, 0.015, min(veinA, veinB)) * smoothstep(2.2, -0.4, vWorldPos.y);
        float pulse = 0.68 + 0.32 * sin(uTerrainTime * 2.2 + vWorldPos.x * 0.08 + vWorldPos.z * 0.08);
        gCrack = cinder * fissure * pulse;
        diffuseColor.rgb = mix(diffuseColor.rgb, obsidian, cinder);

        // Wet coastal shoreline shingle/sand near sea level (y = -1.9)
        float wetShore = 1.0 - smoothstep(-1.75, -0.45, vWorldPos.y);
        vec3 shoreTint = mix(vec3(0.28, 0.24, 0.18), vec3(0.18, 0.22, 0.28), iceW);
        shoreTint = mix(shoreTint, vec3(0.12, 0.07, 0.07), cinder);
        diffuseColor.rgb = mix(diffuseColor.rgb, shoreTint * (0.75 + cS.r * 0.4), wetShore * 0.82);
        `
      )
      .replace(
        '#include <emissivemap_fragment>',
        `
        #include <emissivemap_fragment>
        if (gCrack > 0.01) {
          totalEmissiveRadiance += vec3(1.85, 0.36, 0.04) * gCrack * 0.95;
        }
        `
      );
  };
  function ground(cx, cz) {
    const terrainGeo = new THREE.PlaneGeometry(TILE_SIZE, TILE_SIZE, 40, 40);
    terrainGeo.rotateX(-Math.PI / 2);
    terrainGeo.translate(cx, 0, cz);
    const posAttr = terrainGeo.attributes.position;
    const splatColors = new Float32Array(posAttr.count * 3);

    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const z = posAttr.getZ(i);
      // Sky traversal uses the bridge elevation, but only islands and clouds are visible.
      const y = getTerrainHeight(x,z);
      posAttr.setY(i, y === CONTINENTS.sky.baseY ? -6.5 : y);

      const wDirt = getPathFactor(x, z);
      let wStone = 0;
      const stoneZones = Math.abs(x)<100 && Math.abs(z)<120 ? [
        [WORLD_LOCATIONS.chapel, 12],
        [WORLD_LOCATIONS.westCastle, 18],
        [WORLD_LOCATIONS.pogostCastle, 18],
        [WORLD_LOCATIONS.ancientShrine, 11],
        [WORLD_LOCATIONS.wolfDen, 12],
        [WORLD_LOCATIONS.bossCastle, 22]
      ] : [];
      for (const [loc, rad] of stoneZones) {
        const dist = Math.hypot(x - loc.x, z - loc.z);
        if (dist < rad) wStone = Math.max(wStone, Math.min(1, 1 - (dist - rad * 0.68) / (rad * 0.32)));
      }

      const dBoss = Math.hypot(x - WORLD_LOCATIONS.bossCastle.x, z - WORLD_LOCATIONS.bossCastle.z);
      const wAsh = dBoss < 15 ? Math.min(0.85, Math.max(0, 1 - (dBoss - 5) / 10)) : 0;

      splatColors[i * 3] = wDirt * (1 - wStone);
      splatColors[i * 3 + 1] = wStone * (1 - wAsh * 0.65);
      splatColors[i * 3 + 2] = wAsh;
    }
    terrainGeo.setAttribute('color', new THREE.BufferAttribute(splatColors, 3));
    terrainGeo.computeVertexNormals();

    const mesh = new THREE.Mesh(terrainGeo, terrainMat);
    mesh.receiveShadow = true;
    return mesh;
  }

  // Helper to place props cleanly + register real 3D physical colliders for walls, houses, castles & trees!
  const colliders = [],fragile=[];
  const COLLIDER_BASE_RADIUS = {
    castle_keep: 1.32,
    castle_church: 1.22,
    city_tower: 0.72,
    city_house_a: 1.55,
    city_house_b: 1.55,
    city_tavern: 1.75,
    city_market: 1.65,
    sf_house: 3.4,
    sf_watchtower: 3.4,
    izba: 4.4,
    ruin_arch: 1.55,
    shrine_pillar: 0.95,
    smith_table: 1.35,
    barrel: 0.82,
    chest_gold: 0.9,
    lantern_post: 0.55,
    rock_mossy: 1.35,
    tree_pine: 1.05,
    tree_birch: 0.95
  };
  const addProp = (modelKey, x, z, rotY = 0, scale = 1.0) => {
    const house=['izba','city_house_a','city_house_b','city_tavern'].includes(modelKey);
    const m=house ? cottage(modelKey,x < -350 ? 'ice' : x>350 ? 'gold' : 'rus')
      : modelKey==='city_market' ? marketStall() : cloneModelScene(models[modelKey]);
    if (!m) return null;
    m.position.set(x, getTerrainHeight(x, z) - 0.06, z);
    m.rotation.y = rotY;
    m.scale.setScalar(modelKey==='city_market'||house&&modelKey!=='izba' ? scale/5 : scale);
    scene.add(m);
    if (COLLIDER_BASE_RADIUS[modelKey]) {
      colliders.push({ x, z, r: modelKey==='city_market' ? scale*.38 : house ? (modelKey==='city_tavern'?4.46:3.74)*m.scale.x : COLLIDER_BASE_RADIUS[modelKey]*scale });
    }
    if(['barrel','shrine_pillar','tree_birch','tree_pine'].includes(modelKey)){
      if(COLLIDER_BASE_RADIUS[modelKey])m.userData.block=colliders.at(-1);
      fragile.push(m);
    }
    return m;
  };

  await breathe();
  // 3. WIND-SWAYING CROSSED GRASS TUFTS (InstancedMesh)
  const makeCrossedTuftGeo = () => {
    const positions = [], normals = [], uvs = [], indices = [];
    let vOff = 0;
    // A fan of curved blades with separate roots and asymmetric tips.
    for (let i=0;i<7;i++) {
      const a=i*2.4, x=Math.cos(a), z=Math.sin(a);
      const h=.34+.32*(.5+.5*Math.sin(i*7));
      const base=i*.043,w=.043+.014*(i%3);
      for (const [rise,bend,side] of [[0,0,-1],[0,0,1],[.58,.08,-.62],[.58,.08,.62],[1,.29,0]]) {
        positions.push(x*(base+bend)-z*w*side,h*rise,z*(base+bend)+x*w*side);
        normals.push(0,1,0);
        uvs.push(.5+.5*side,rise);
      }
      for (const n of [0,1,2,1,3,2,2,3,4]) indices.push(vOff+n);
      vOff+=5;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(indices);
    return g;
  };
  const bend=new THREE.Vector3(0,0,-10);
  const grassUniforms = { uTime: { value: 0 } };
  const grassMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, side: THREE.DoubleSide });
  grassMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = grassUniforms.uTime;
    shader.uniforms.bend={value:bend};
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime; uniform vec3 bend;\nvarying float vBladeH;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBladeH = clamp(position.y / 0.65, 0.0, 1.0);\nvec4 iw = instanceMatrix * vec4(0.0,0.0,0.0,1.0);\nfloat sway = sin(uTime * 2.1 + iw.x * 0.35 + iw.z * 0.28) * 0.22 * vBladeH * vBladeH;\ntransformed.x += sway; transformed.z += sway * 0.6; vec2 delta=iw.xz-bend.xy; float impulse=max(0.,1.-abs(length(delta)-(uTime-bend.z)*10.)/2.)*max(0.,1.-length(delta)/9.); transformed.xz+=delta/(length(delta)+0.01)*impulse*vBladeH;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vBladeH;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(vec3(0.028,0.074,0.034), vec3(0.215,0.334,0.083), vBladeH);');
  };

  let seed = 7777;
  const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  const grassInst = new THREE.InstancedMesh(makeCrossedTuftGeo(), grassMat, 5200);
  const dummy = new THREE.Object3D();
  let placed = 0;
  for (let i = 0; i < 11000 && placed < 5200; i++) {
    const x = (rand() - 0.5) * 230;
    const z = -115 + rand() * 195;
    if (getPathFactor(x, z) > 0.22) continue;
    let blocked = false;
    for (const loc of Object.values(WORLD_LOCATIONS)) {
      if (Math.hypot(x - loc.x, z - loc.z) < 8) { blocked = true; break; }
    }
    if (blocked) continue;
    dummy.position.set(x, getTerrainHeight(x, z) - 0.05, z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    const sc = 0.68 + rand() * 0.60;
    dummy.scale.set(sc, sc * (0.8 + rand() * 0.45), sc);
    dummy.updateMatrix();
    grassInst.setMatrixAt(placed++, dummy.matrix);
  }
  grassInst.count = placed;
  grassInst.instanceMatrix.needsUpdate = true;
  scene.add(grassInst);
  animatedProps.push((t) => { grassUniforms.uTime.value = t; });

  // 4. HERMIT'S IZBA + CAMPFIRE
  const hx = WORLD_LOCATIONS.hermitHut.x - 6.8;
  const hz = WORLD_LOCATIONS.hermitHut.z + 4.5;
  addProp('city_tavern',-11,25,.5,5);
  addProp('city_market',12,25,-.65,5);
  addProp('city_house_a',13,45,-1.7,5);
  addProp('tree_birch',-7,30,1,1.3);
  addProp('tree_pine',17,39,1,1.4);
  addProp('rock_mossy',-29,48,1,.85);
  let river;
  if(models.towns){
    const bridge=models.towns.scene.getObjectByName('TownBridge').clone();
    bridge.position.set(-19,1.51,55);scene.add(bridge);
    const slab=(x,y,z,w,h,d,color)=>{
      const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color}));
      mesh.position.set(x,y,z);scene.add(mesh);return mesh;
    };
    river=new THREE.Box3().setFromObject(slab(-22,1.26,55,22,.15,5,0x218b9a));
    // The waterfall curtain and cliff belong to the ice grotto.
    for(let i=10;i<34;i++){
      const m=slab(-31.7,1.37,53.1+i%8*.53,.32+i%4*.18,.04,.11,0xc0fbff);
      animatedProps.push(t=>{
        m.position.x=-31.4+(t*1.6+i*3.79)%20;
      });
    }
  }
  addProp('izba', hx, hz, 0.48, 1.0);
  const crate=models.ascension?.scene.getObjectByName('AscensionCrate');
  if(crate)for(const [x,z] of [[-5,6],[9,1],[20,25],[-14,23],[6,91],[10,135]]){
    const box=crate.clone();box.position.set(x,getTerrainHeight(x,z),z);
    box.rotation.y=x;scene.add(box);fragile.push(box);
  }
  addProp('barrel', hx + 4.5, hz + 1.8, 0.4, 1.15);
  addProp('torch_lit', WORLD_LOCATIONS.hermitHut.x - 2.6, WORLD_LOCATIONS.hermitHut.z - 1.2, 0.2, 1.15);
  const fireX = WORLD_LOCATIONS.hermitHut.x + 2.2, fireZ = WORLD_LOCATIONS.hermitHut.z - 0.5;
  const fireLight = new THREE.PointLight(0xff8429, 6.5, 22);
  fireLight.position.set(fireX, getTerrainHeight(fireX, fireZ) + 1.8, fireZ);
  scene.add(fireLight);

  // 5. BUILD 3 CASTLES / FORTRESSES (Each Castle holds 3 Bible Pages = 9 Castle Pages!)
  const buildCastleRing = (loc, radius, bannerKey, lightColor, archCount = 8) => {
    const cy = getTerrainHeight(loc.x, loc.z);
    for (let i = 0; i < archCount; i++) {
      // Leave south entrance gate open
      const a = (i / archCount) * Math.PI * 2;
      if (Math.abs(Math.sin(a) - 1) < 0.28) continue;
      const px = loc.x + Math.cos(a) * radius;
      const pz = loc.z + Math.sin(a) * radius;
      addProp(i % 2 === 0 ? 'ruin_arch' : 'shrine_pillar', px, pz, a + Math.PI / 2, i % 2 === 0 ? 1.55 : 1.35);
      if (i % 2 === 0) addProp(bannerKey, loc.x + Math.cos(a) * (radius - 2.4), loc.z + Math.sin(a) * (radius - 2.4), a, 1.5);
    }
    addProp('torch_lit', loc.x - 5.5, loc.z + radius - 1.5, 0.2, 1.4);
    addProp('torch_lit', loc.x + 5.5, loc.z + radius - 1.5, -0.2, 1.4);
    const l = new THREE.PointLight(lightColor, 7.5, 34);
    l.position.set(loc.x, cy + 5.0, loc.z);
    scene.add(l);
    return l;
  };

  // Castle 1: West Outpost Castle (Blacksmith Dobrynya)
  buildCastleRing(WORLD_LOCATIONS.westCastle, 15.5, 'banner_blue', 0xff9b3d, 10);
  addProp('smith_table', WORLD_LOCATIONS.westCastle.x - 3.5, WORLD_LOCATIONS.westCastle.z - 2.5, 0.35, 1.35);

  // Castle 2: Old Pogost Fortress (Elite Knight)
  buildCastleRing(WORLD_LOCATIONS.pogostCastle, 16.0, 'banner_red', 0x9b4dff, 10);

  // Castle 3: Citadel of the Rift (Northern Final Boss Castle)
  const riftLight = buildCastleRing(WORLD_LOCATIONS.bossCastle, 20.0, 'banner_red', 0xd13dff, 12);
  const bx = WORLD_LOCATIONS.bossCastle.x, bz = WORLD_LOCATIONS.bossCastle.z, by = getTerrainHeight(bx, bz);
  const riftRing = new THREE.Mesh(new THREE.TorusGeometry(5.0, 0.4, 14, 40), new THREE.MeshBasicMaterial({ color: 0xd93dff }));
  riftRing.position.set(bx, by + 5.8, bz - 15.5);
  scene.add(riftRing);
  animatedProps.push((t) => { riftRing.rotation.z = t * 0.85; });

  // 6. ABANDONED CHAPEL (SE), ANCIENT SHRINE & SPIRIT POND (E), WOLF'S DEN (NE)
  buildCastleRing(WORLD_LOCATIONS.chapel, 10.5, 'banner_blue', 0xffe082, 6);
  addProp('smith_table', WORLD_LOCATIONS.chapel.x, WORLD_LOCATIONS.chapel.z - 2.5, 0, 1.15);

  buildCastleRing(WORLD_LOCATIONS.ancientShrine, 8.5, 'banner_blue', 0x4be8ff, 6);
  buildCastleRing(WORLD_LOCATIONS.wolfDen, 11.5, 'banner_red', 0xff4d29, 6);

  // NEW REGION 9: GOLDEN GROVE OF STRIBOG (Far East — Golden Birch Sanctuary!)
  const gg = WORLD_LOCATIONS.goldenGrove;
  buildCastleRing(gg, 13.0, 'banner_blue', 0xffd25a, 6);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    addProp('tree_birch', gg.x + Math.cos(a) * 18, gg.z + Math.sin(a) * 18, a, 1.15 + (i % 3) * 0.2);
  }

  // NEW REGION 10: FROST PASS OF NAV' (Far North-West — Icy Blue-Violet Ruins!)
  const fp = WORLD_LOCATIONS.frostPass;
  buildCastleRing(fp, 14.0, 'banner_blue', 0x6ee7ff, 8);

  // =========================================================================
  // LARGE FORTIFIED CITY ("КНЯЖИЙ ФОРТ ВСЕВОЛОДА") — LONG JOURNEY SOUTH (z=245)
  // =========================================================================
  const rc = WORLD_LOCATIONS.royalCity;
  const rcy = getTerrainHeight(rc.x, rc.z);

  // Road lanterns & guard milestones along the long 200m King's Road from Hermit Hut to Fort
  for (let rz = 65; rz <= 185; rz += 30) {
    addProp('lantern_post', -5.5, rz, 0, 1.2);
    addProp('lantern_post', 5.5, rz, Math.PI, 1.2);
    if (rz === 125) {
      addProp('banner_blue', -7.5, rz, 0, 1.55);
      addProp('banner_blue', 7.5, rz, 0, 1.55);
    }
  }

  // Huge Solid 3D Cobblestone Fort Plinth (radius 58, embedded 7.5m deep — ZERO floating floor!)
  const fortPlinthH = 7.5;
  const plaza = new THREE.Mesh(
    new THREE.CylinderGeometry(58, 63, fortPlinthH, 48),
    new THREE.MeshStandardMaterial({ map: textures.stone, roughness: 0.88 })
  );
  plaza.position.set(rc.x, rcy + 0.06 - fortPlinthH / 2, rc.z);
  plaza.receiveShadow = true;
  scene.add(plaza);

  // Massive Outer Fort Walls & Watchtowers (radius 53, wide North Gate!)
  const cityR = 53;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    if (Math.sin(a) < -0.84) continue;
    const wx = rc.x + Math.cos(a) * cityR;
    const wz = rc.z + Math.sin(a) * cityR;
    addProp(i % 2 === 0 ? 'city_tower' : 'ruin_arch', wx, wz, a + Math.PI / 2, i % 2 === 0 ? 5.6 : 2.15);
  }
  // Grand Fort North Gatehouse
  addProp('city_tower', rc.x - 13, rc.z - cityR + 2, 0, 6.4);
  addProp('city_tower', rc.x + 13, rc.z - cityR + 2, 0, 6.4);
  addProp('banner_blue', rc.x - 9, rc.z - cityR + 4, 0, 2.0);
  addProp('banner_blue', rc.x + 9, rc.z - cityR + 4, 0, 2.0);
  addProp('torch_lit', rc.x - 8, rc.z - cityR + 6, 0, 1.5);
  addProp('torch_lit', rc.x + 8, rc.z - cityR + 6, 0, 1.5);

  // South Center: Grand Royal Fort Keep behind King Vsevolod
  addProp('castle_keep', rc.x, rc.z + 32, Math.PI, 8.2);
  addProp('banner_blue', rc.x - 10, rc.z + 20, 0, 2.0);
  addProp('banner_blue', rc.x + 10, rc.z + 20, 0, 2.0);
  addProp('torch_lit', rc.x - 7.5, rc.z + 18, 0, 1.5);
  addProp('torch_lit', rc.x + 7.5, rc.z + 18, 0, 1.5);

  // West Fort District: Tavern, Barracks & Houses along cobblestone street
  addProp('city_tavern', rc.x - 28, rc.z - 22, Math.PI / 2, 6.0);
  addProp('city_house_a', rc.x - 32, rc.z - 4, Math.PI / 2, 5.6);
  addProp('city_house_b', rc.x - 30, rc.z + 14, Math.PI / 2, 5.5);
  addProp('city_house_a', rc.x - 24, rc.z + 30, Math.PI / 3, 5.2);
  addProp('barrel', rc.x - 18, rc.z - 18, 0.4, 1.3);
  addProp('smith_table', rc.x - 20, rc.z + 6, 0.4, 1.3);
  addProp('lantern_post', rc.x - 14, rc.z - 24, 0, 1.25);
  addProp('lantern_post', rc.x - 14, rc.z - 4, 0, 1.25);
  addProp('lantern_post', rc.x - 14, rc.z + 14, 0, 1.25);

  // East Fort District: Market Square, Houses & THE FORT CHURCH (Possessed Priest Boss!)
  addProp('city_market', rc.x + 26, rc.z - 24, -Math.PI / 2, 6.0);
  addProp('city_house_b', rc.x + 32, rc.z - 10, -Math.PI / 2, 5.4);
  addProp('city_house_a', rc.x + 26, rc.z + 28, -Math.PI / 3, 5.2);
  addProp('lantern_post', rc.x + 14, rc.z - 24, Math.PI, 1.25);
  addProp('lantern_post', rc.x + 14, rc.z - 4, Math.PI, 1.25);
  addProp('lantern_post', rc.x + 14, rc.z + 14, Math.PI, 1.25);

  // Inner Fort Church (East Courtyard — possessed violet glow!)
  const chx = WORLD_LOCATIONS.royalChurch.x + 5;
  const chz = WORLD_LOCATIONS.royalChurch.z + 4;
  addProp('castle_church', chx, chz, -Math.PI / 2, 7.2);
  addProp('torch_lit', chx - 8, chz - 5, 0, 1.5);
  addProp('torch_lit', chx - 8, chz + 5, 0, 1.5);
  const churchDarkLight = new THREE.PointLight(0xb23bff, 8.5, 28);
  churchDarkLight.position.set(WORLD_LOCATIONS.royalChurch.x, rcy + 5.0, WORLD_LOCATIONS.royalChurch.z);
  scene.add(churchDarkLight);

  const citySunLight = new THREE.PointLight(0xffcf70, 7.5, 68);
  citySunLight.position.set(rc.x, rcy + 16, rc.z);
  scene.add(citySunLight);

  // =========================================================================
  // 8 EPIC DUNGEON ENTRANCE PORTALS ACROSS THE WORLD (including Dragon Nest!)
  // =========================================================================
  const dungeonPortals = [];
  for (const d of DUNGEONS) {
    const px = d.portal.x;
    const pz = d.portal.z;
    const py = getTerrainHeight(px, pz);
    if (d.index!==12) {
    addProp('ruin_arch', px, pz - 3.5, 0, 2.2);
    addProp('shrine_pillar', px - 5.5, pz, 0, 1.7);
    addProp('shrine_pillar', px + 5.5, pz, 0, 1.7);
    addProp('torch_lit', px - 4.2, pz + 2.5, 0, 1.4);
    addProp('torch_lit', px + 4.2, pz + 2.5, 0, 1.4);

    }
    const pGroup = new THREE.Group();
    pGroup.visible=d.index!==12;
    pGroup.position.set(px, py + 2.8, pz - 1.2);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.6, 0.28, 12, 32),
      new THREE.MeshBasicMaterial({ color: d.theme.accent })
    );
    const core = new THREE.Mesh(
      new THREE.CircleGeometry(2.3, 24),
      new THREE.MeshBasicMaterial({ color: d.theme.accent, transparent: true, opacity: 0.42, side: THREE.DoubleSide })
    );
    const pLight = new THREE.PointLight(d.theme.accent, 6.0, 26);
    pGroup.add(ring, core, pLight);
    scene.add(pGroup);
    animatedProps.push((t) => {
      ring.rotation.z = t * (1.2 + d.index * 0.12);
      core.scale.setScalar(0.92 + Math.sin(t * 3 + d.index) * 0.08);
    });
    dungeonPortals.push({
      ...d,
      pos: new THREE.Vector3(px, py, pz),
      ring,
      pLight
    });
  }

  // Shimmering Spirit Pond near Ancient Shrine
  const pondX = WORLD_LOCATIONS.ancientShrine.x - 11, pondZ = WORLD_LOCATIONS.ancientShrine.z + 10;
  const waterUniforms = { ...mirrorUniforms(), uTime:{value:0}, day:skyMat.uniforms.daylight };
  const pond = new THREE.Mesh(
    new THREE.CircleGeometry(7.8, 32),
    new THREE.ShaderMaterial({
      transparent: true,
      uniforms: waterUniforms,
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vWorld;
        void main(){
          vUv=uv;
          vec4 w=modelMatrix*vec4(position,1.);
          vWorld=w.xyz;
          gl_Position=projectionMatrix*viewMatrix*w;
        }`,
      fragmentShader: `
        ${reflectionGLSL}
        uniform float uTime,day;
        varying vec2 vUv;
        varying vec3 vWorld;
        void main(){
          float d=length(vUv-.5)*2.;
          vec2 ripple=sin(vWorld.xz*4.2+uTime*1.6)+cos(vWorld.zx*2.7-uTime);
          vec3 col=mix(vec3(.016,.18,.27),vec3(.11,.57,.54),d*d)*(.24+.76*day);
          float angle=1.-abs(normalize(cameraPosition-vWorld).y);
          col=reflected(col,vWorld,.003*ripple,.27+.57*angle*angle);
          gl_FragColor=vec4(col,(1.-smoothstep(.88,1.,d))*.91);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    })
  );
  pond.rotation.x = -Math.PI / 2;
  pond.position.set(pondX, getTerrainHeight(pondX, pondZ) + 0.15, pondZ);
  scene.add(pond);
  bankReeds(scene,pond,getTerrainHeight);
  animatedProps.push((t) => { waterUniforms.uTime.value = t; });

  // 7. FOREST TREES, ROCKS, DISTANT MOUNTAINS & LANTERN POSTS
  const TOWN_CLEAR_ZONES = [
    { x: WORLD_LOCATIONS.royalCity.x, z: WORLD_LOCATIONS.royalCity.z, r: 58 },
    { x: CONTINENTS.ice.castle.x, z: CONTINENTS.ice.castle.z, r: 60 },
    { x: CONTINENTS.gold.castle.x, z: CONTINENTS.gold.castle.z, r: 60 },
    { x: CONTINENTS.devil.castle.x, z: CONTINENTS.devil.castle.z, r: 48 },
    { x: CONTINENTS.rus.dock.x, z: CONTINENTS.rus.dock.z, r: 18 },
    { x: CONTINENTS.ice.dock.x, z: CONTINENTS.ice.dock.z, r: 18 },
    { x: CONTINENTS.gold.dock.x, z: CONTINENTS.gold.dock.z, r: 18 },
    { x: CONTINENTS.devil.dock.x, z: CONTINENTS.devil.dock.z, r: 18 }
  ];
  const isClear = (x, z) => {
    if(Math.hypot(x-700,z-51)<19||Math.hypot(x-34,z-64)<17||Math.hypot(x-700,z-94)<39||Math.hypot(x-646,z-124)<6)return false;
    const y = getTerrainHeight(x,z);
    if (y < 0 || y === CONTINENTS.sky.baseY || getPathFactor(x, z) > 0.12) return false;
    for (const tz of TOWN_CLEAR_ZONES) {
      if (Math.hypot(x - tz.x, z - tz.z) < tz.r) return false;
    }
    for (const loc of Object.values(WORLD_LOCATIONS)) {
      if (Math.hypot(x - loc.x, z - loc.z) < 20) return false;
    }
    return true;
  };
  await breathe();
  const stream = createStream(scene, models, ground, getTerrainHeight, isClear);
  function follow(pos,quality) {
    stream.update(pos.x, pos.z,quality);
    sky.position.copy(pos);
    cloudGroup.position.set(pos.x, 0, pos.z);
  }

  // NO scattered Bible pages on the ground!
  // All 50 Bible pages are hard-earned: 1 from Hermit's first quest, 1 from Fort Church Priest/King,
  // and 48 from the ten dungeons (9 × 5 + 3).
  const biblePages = [];
  const wc = WORLD_LOCATIONS.westCastle;
  const pc = WORLD_LOCATIONS.pogostCastle;
  const bc = WORLD_LOCATIONS.bossCastle;

  // 9. Interactive Treasure Chests (Gold, Potions & Gear — NO free Bible Pages!)
  const chestConfigs = [
    { id: 'c_west', x: wc.x + 7, z: wc.z + 6, gold: 85, potions: 2, pages: 0, item: null, label: 'Сундук Западного Острога' },
    { id: 'c_shrine', x: WORLD_LOCATIONS.ancientShrine.x + 4, z: WORLD_LOCATIONS.ancientShrine.z + 4, gold: 85, potions: 2, pages: 0, item: 'perun_seal', label: 'Сундук Городища' },
    { id: 'c_pogost', x: pc.x - 5, z: pc.z - 5, gold: 120, potions: 3, pages: 0, item: 'guard_mantle', label: 'Сундук Крепости Погоста' },
    { id: 'c_wolf', x: WORLD_LOCATIONS.wolfDen.x + 5, z: WORLD_LOCATIONS.wolfDen.z - 5, gold: 110, potions: 3, pages: 0, item: 'dawn_blade', label: 'Сундук Волчьей Чащи' },
    { id: 'c_grove', x: gg.x + 4, z: gg.z - 5, gold: 130, potions: 3, pages: 0, item: 'vityaz_axe', label: 'Сундук Золотой Рощи' },
    { id: 'c_frost', x: fp.x - 4, z: fp.z - 5, gold: 160, potions: 3, pages: 0, item: 'archangel_shard', label: 'Сундук Ледяного Перевала' },
    { id: 'c_boss_castle', x: bc.x + 11, z: bc.z - 6, gold: 200, potions: 3, pages: 0, item: null, label: 'Сундук Северной Цитадели' }
  ];
  const chests = [];
  chestConfigs.forEach((cfg) => {
    const mesh = addProp('chest_gold', cfg.x, cfg.z, 0, 1.25);
    if (!mesh) return;
    const cy = getTerrainHeight(cfg.x, cfg.z);
    const glow = new THREE.PointLight(0xffd24d, 3.2, 9);
    glow.position.set(cfg.x, cy + 1.4, cfg.z);
    scene.add(glow);
    chests.push({ ...cfg, pos: new THREE.Vector3(cfg.x, cy, cfg.z), mesh, glow, opened: false });
  });

  // Ambient Fireflies
  const sporePos = new Float32Array(360 * 3);
  for (let i = 0; i < 360; i++) {
    sporePos[i * 3] = (Math.random() - 0.5) * 220;
    sporePos[i * 3 + 1] = 1.2 + Math.random() * 12;
    sporePos[i * 3 + 2] = -110 + Math.random() * 185;
  }
  const sGeo = new THREE.BufferGeometry();
  sGeo.setAttribute('position', new THREE.BufferAttribute(sporePos, 3));
  const spores = new THREE.Points(sGeo, new THREE.PointsMaterial({ map: textures.glowDot, color: 0xffd27d, size: 0.6, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
  scene.add(spores);
  animatedProps.push((t) => { spores.position.y = Math.sin(t * 0.7) * 0.65; });

  // 10. LIVING FAUNA: CIRCLING FLOCKS OF DARK FOREST RAVENS OVERHEAD
  const birdMat = new THREE.MeshBasicMaterial({ color: 0x16121f, side: THREE.DoubleSide });
  const birds = [];
  for (let i = 0; i < 14; i++) {
    const bird = new THREE.Group();
    const wingL = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.35), birdMat);
    wingL.position.x = -0.45;
    const wingR = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.35), birdMat);
    wingR.position.x = 0.45;
    bird.add(wingL, wingR);
    scene.add(bird);
    birds.push({
      group: bird, wingL, wingR,
      cx: (i % 3 === 0 ? 0 : i % 3 === 1 ? -48 : 42),
      cz: (i % 3 === 0 ? -45 : i % 3 === 1 ? -18 : 6),
      rad: 22 + (i % 4) * 9,
      height: 22 + (i % 5) * 4,
      speed: 0.25 + (i % 3) * 0.08,
      phase: i * 1.1
    });
  }
  animatedProps.push((t) => {
    birds.forEach((b) => {
      const a = t * b.speed + b.phase;
      b.group.position.set(b.cx + Math.cos(a) * b.rad, b.height + Math.sin(t * 1.3 + b.phase) * 1.2, b.cz + Math.sin(a) * b.rad);
      b.group.rotation.y = -a;
      const flap = Math.sin(t * 9.5 + b.phase) * 0.55;
      b.wingL.rotation.z = flap;
      b.wingR.rotation.z = -flap;
    });
  });

  // 11. HEALING CAMPFIRES (Rest near fire to restore HP!)
  const campfires = [
    new THREE.Vector3(fireX, getTerrainHeight(fireX, fireZ), fireZ),
    new THREE.Vector3(WORLD_LOCATIONS.westCastle.x - 2, getTerrainHeight(WORLD_LOCATIONS.westCastle.x - 2, WORLD_LOCATIONS.westCastle.z - 2), WORLD_LOCATIONS.westCastle.z - 2),
    new THREE.Vector3(WORLD_LOCATIONS.chapel.x, getTerrainHeight(WORLD_LOCATIONS.chapel.x, WORLD_LOCATIONS.chapel.z + 3), WORLD_LOCATIONS.chapel.z + 3)
  ];

  animatedProps.push(buildHearths(scene,campfires,fireLight));
  // Build Ocean + Continents II/III/IV Castles + Floating Sky Islands + 5 Airship Docks!
  springFair(scene,getTerrainHeight,colliders,animatedProps,WORLD_LOCATIONS.royalCity);
  const multiWorld = buildContinentsAndOcean(scene, textures, addProp, getTerrainHeight, animatedProps, models);
  buildFlyffCanopyTrees(scene, getTerrainHeight, getPathFactor, colliders, textures);
  // Flyff-inspired Fairytale Town Plazas, Central Fountains, Twin Streetlamps & Village Props
  buildFlyffTownPlaza(scene, WORLD_LOCATIONS.royalCity.x, WORLD_LOCATIONS.royalCity.z, 46, getTerrainHeight, colliders, animatedProps, { withFountain: true, lanternCount: 8 });
  buildFlyffTownPlaza(scene, 34, 64, 18, getTerrainHeight, colliders, animatedProps, { withFountain: false, lanternCount: 4 });
  buildFlyffTownPlaza(scene, CONTINENTS.ice.castle.x, CONTINENTS.ice.castle.z, 46, getTerrainHeight, colliders, animatedProps, { withFountain: true, lanternCount: 8 });
  buildFlyffTownPlaza(scene, CONTINENTS.gold.castle.x, CONTINENTS.gold.castle.z, 46, getTerrainHeight, colliders, animatedProps, { withFountain: true, lanternCount: 8 });

  // Quaternius CC0 Iconic Medieval Landmarks (Windmills, Blacksmith Forges, Village Wells & Carts)
  const qLandmarks = [
    ['q_mill', -54, 224, 0.5, 1.0, 4.2],
    ['q_mill', 56, 56, -0.7, 0.92, 3.8],
    ['q_mill', 666, -16, 0.9, 1.0, 4.2],
    ['q_blacksmith', -25, 260, 0.8, 1.0, 3.4],
    ['q_blacksmith', -745, -20, 0.6, 1.0, 3.4],
    ['q_well', 34, 64, 0, 1.0, 1.6],
    ['q_well', 12, 34, 0.4, 0.95, 1.5],
    ['q_cart', 24, 58, 0.9, 1.0, 1.5],
    ['q_cart', -14, 226, -0.5, 1.0, 1.5],
    ['q_cart', 704, -18, 0.4, 1.0, 1.5]
  ];
  for (const [key, lx, lz, rot, sc, rad] of qLandmarks) {
    const lm = cloneModelScene(models[key]);
    if (!lm) continue;
    lm.position.set(lx, getTerrainHeight(lx, lz) - 0.08, lz);
    lm.rotation.y = rot;
    lm.scale.setScalar(sc);
    scene.add(lm);
    colliders.push({ x: lx, z: lz, r: rad });
  }

  return {
    weather: createWeather(scene, {sun:sunLight, ambient, rim:rimLight, sky:skyMat.uniforms, clouds:cloudGroup, ocean:multiWorld.oceanUniforms}, textures),
    sunLight, pond, river, grassInst, follow, stream, fragile, bend, animatedProps, riftLight, chests, biblePages, campfires,
    skyUniforms: skyMat.uniforms, churchDarkLight, dungeonPortals, colliders,
    ...multiWorld
  };
}
