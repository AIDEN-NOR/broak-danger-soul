import {mirrorUniforms,reflectionGLSL} from '../engine/planar.js';
import * as THREE from 'three';
import { CONTINENTS } from '../data/continents.js';

/**
 * Analytic multi-band Ocean Optics (following threejs-water-optics + aerial-perspective):
 * - 4 directional wave bands shared between vertex displacement and analytic normal derivation
 * - fwidth()-damped micro-ripple normal bands to prevent distant specular aliasing
 * - Side-aware Schlick Fresnel blending analytic sky reflection & Beer-Lambert depth absorption
 * - Continent-aware shallow turquoise zones & rolling shoreline surf foam
 * - Sun & Moon GGX-style specular glints locked to the single-sun weather direction
 * - Matched exponential horizon fog so ocean melts seamlessly into sky
 */
export function createOceanOptics(scene, animatedProps) {
  const oceanUniforms = {
    ...mirrorUniforms(),
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(-0.52, 0.24, -0.82).normalize() },
    uSunColor: { value: new THREE.Color(0xffe6bc) },
    uSkyTop: { value: new THREE.Color(0x162b4d) },
    uSkyHorizon: { value: new THREE.Color(0xc9834c) },
    uFogColor: { value: new THREE.Color(0x2f2436) },
    uFogDensity: { value: 0.0065 },
    uDaylight: { value: 1.0 },
    uRus: { value: new THREE.Vector3(CONTINENTS.rus.cx, CONTINENTS.rus.cz, CONTINENTS.rus.radius) },
    uIce: { value: new THREE.Vector3(CONTINENTS.ice.cx, CONTINENTS.ice.cz, CONTINENTS.ice.radius) },
    uGold: { value: new THREE.Vector3(CONTINENTS.gold.cx, CONTINENTS.gold.cz, CONTINENTS.gold.radius) },
    uDevil: { value: new THREE.Vector3(CONTINENTS.devil.cx, CONTINENTS.devil.cz, CONTINENTS.devil.radius) }
  };

  // Higher subdivision for smooth crest displacement while remaining light on mobile/WebGL
  const oceanGeo = new THREE.PlaneGeometry(3400, 3400, 128, 128);
  oceanGeo.rotateX(-Math.PI / 2);

  const oceanMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: true,
    uniforms: oceanUniforms,
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vWorldPos;
      varying float vCrest;

      // 4 shared directional wave bands (dir.xy, frequency, amplitude, speed)
      float waveHeight(vec2 p, float t, out float crest) {
        float p1 = dot(p, vec2(0.84, 0.54)) * 0.042 + t * 1.15;
        float p2 = dot(p, vec2(-0.62, 0.78)) * 0.068 + t * 1.48;
        float p3 = dot(p, vec2(0.28, -0.96)) * 0.115 + t * 1.92;
        float p4 = dot(p, vec2(-0.92, -0.39)) * 0.175 + t * 2.35;

        float h = sin(p1) * 0.34
                + sin(p2) * 0.22
                + sin(p3) * 0.11
                + sin(p4) * 0.06;

        // Shared crest metric for foam & subsurface scatter
        crest = clamp(
          (sin(p1) * 0.5 + 0.5) * 0.48 +
          (sin(p2) * 0.5 + 0.5) * 0.32 +
          (sin(p3) * 0.5 + 0.5) * 0.20,
          0.0, 1.0
        );
        return h;
      }

      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        float crest = 0.0;
        wp.y += waveHeight(wp.xz, uTime, crest);
        vWorldPos = wp.xyz;
        vCrest = crest;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      ${reflectionGLSL}

      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uSkyTop;
      uniform vec3 uSkyHorizon;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform float uDaylight;
      uniform vec3 uRus;
      uniform vec3 uIce;
      uniform vec3 uGold;
      uniform vec3 uDevil;

      varying vec3 vWorldPos;
      varying float vCrest;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      // Exact analytic gradient of the 4 vertex waves + derivative-filtered micro-ripples
      vec3 analyticWaterNormal(vec2 p, float t, float distFilter) {
        vec2 d1 = vec2(0.84, 0.54);
        vec2 d2 = vec2(-0.62, 0.78);
        vec2 d3 = vec2(0.28, -0.96);
        vec2 d4 = vec2(-0.92, -0.39);

        float p1 = dot(p, d1) * 0.042 + t * 1.15;
        float p2 = dot(p, d2) * 0.068 + t * 1.48;
        float p3 = dot(p, d3) * 0.115 + t * 1.92;
        float p4 = dot(p, d4) * 0.175 + t * 2.35;

        vec2 grad = d1 * (cos(p1) * 0.042 * 0.34)
                  + d2 * (cos(p2) * 0.068 * 0.22)
                  + d3 * (cos(p3) * 0.115 * 0.11)
                  + d4 * (cos(p4) * 0.175 * 0.06);

        // High-frequency capillary ripples damped smoothly by screen-space footprint
        float microFade = clamp(1.0 - distFilter * 1.6, 0.0, 1.0);
        if (microFade > 0.01) {
          vec2 m1 = vec2(0.71, -0.70);
          vec2 m2 = vec2(-0.45, -0.89);
          float mp1 = dot(p, m1) * 0.52 + t * 2.8;
          float mp2 = dot(p, m2) * 0.88 - t * 3.2;
          float n1 = vnoise(p * 0.35 + vec2(t * 0.45, -t * 0.32)) - 0.5;
          float n2 = vnoise(p * 0.62 - vec2(t * 0.38, t * 0.51)) - 0.5;
          grad += (m1 * cos(mp1) * 0.048 + m2 * cos(mp2) * 0.036 + vec2(n1, n2) * 0.095) * microFade;
        }

        return normalize(vec3(-grad.x * 2.6, 1.0, -grad.y * 2.6));
      }

      // Signed distance to nearest sea continent shoreline (0 at shore, positive into ocean)
      float continentShoreDist(vec2 p, out float iceW, out float devilW) {
        float dRus   = length(p - uRus.xy)   - uRus.z;
        float dIce   = length(p - uIce.xy)   - uIce.z;
        float dGold  = length(p - uGold.xy)  - uGold.z;
        float dDevil = length(p - uDevil.xy) - uDevil.z;
        iceW   = 1.0 - smoothstep(0.0, 190.0, max(dIce, 0.0));
        devilW = 1.0 - smoothstep(0.0, 190.0, max(dDevil, 0.0));
        return min(min(dRus, dIce), min(dGold, dDevil));
      }

      void main() {
        vec3 viewVec = cameraPosition - vWorldPos;
        float dist = length(viewVec);
        vec3 V = viewVec / max(dist, 0.001);

        // Screen-space derivative filter so distant ripples never shimmer/alias
        float foot = length(fwidth(vWorldPos.xz));
        float distFilter = clamp(foot * 0.14 + dist * 0.0022, 0.0, 1.0);

        vec3 N = analyticWaterNormal(vWorldPos.xz, uTime, distFilter);
        float NdotV = clamp(dot(N, V), 0.0, 1.0);

        // Side-aware Schlick Fresnel (water F0 = 0.02)
        float fresnel = 0.02 + 0.98 * pow(1.0 - NdotV, 5.0);
        fresnel = clamp(fresnel * 0.88 + 0.04, 0.04, 0.94);

        // Analytic sky reflection using the exact same sky & sun uniforms as weather.js
        vec3 R = reflect(-V, N);
        float rElev = clamp(R.y, 0.0, 1.0);
        vec3 skyRefl = mix(uSkyHorizon, uSkyTop, smoothstep(0.0, 0.62, rElev));
        float reflSun = max(dot(R, uSunDir), 0.0);
        skyRefl += uSunColor * pow(reflSun, 14.0) * 0.42 * uDaylight;

        // Beer-Lambert depth absorption from analytic continent distance (ocean vs inland lake)
        float iceW = 0.0, devilW = 0.0;
        float shoreDist = continentShoreDist(vWorldPos.xz, iceW, devilW);
        float isInlandLake = smoothstep(-10.0, -24.0, shoreDist);
        float estDepth = mix(clamp(max(shoreDist + 10.0, 0.2) * 0.16, 0.12, 18.0), 4.8, isInlandLake);
        vec3 transmittance = exp(-estDepth * vec3(0.42, 0.15, 0.095));

        vec3 deepWater = mix(vec3(0.028, 0.095, 0.185), vec3(0.075, 0.145, 0.185), isInlandLake);
        vec3 shallowBed = mix(vec3(0.11, 0.38, 0.44), vec3(0.14, 0.26, 0.30), isInlandLake);
        // Subtle regional tinting near Ice Kingdom and Devil's Isle
        shallowBed = mix(shallowBed, vec3(0.16, 0.46, 0.58), iceW * 0.6);
        deepWater  = mix(deepWater,  vec3(0.09, 0.035, 0.055), devilW * 0.65);

        vec3 waterBody = mix(deepWater, shallowBed, transmittance);
        // Scale water body luminance with daylight so night ocean stays moody
        waterBody *= mix(0.26, 1.0, uDaylight);

        // Subsurface crest scatter when sun back-lights a wave crest
        float sunForward = pow(max(dot(V, -uSunDir), 0.0), 3.0);
        float sss = clamp(vCrest * (0.28 + 0.72 * sunForward) * uDaylight, 0.0, 1.0);
        waterBody += vec3(0.05, 0.24, 0.28) * sss * 0.42;

        // Combine refracted/absorbed water body with Fresnel sky reflection
        vec3 col = mix(waterBody, skyRefl, fresnel * mix(1.0, 0.65, isInlandLake));

        float planeWeight=(.17+.54*fresnel)*(1.-smoothstep(25.,65.,length(viewVec)));
        col=reflected(col,vec3(vWorldPos.x,-1.9,vWorldPos.z),N.xz*.052,planeWeight);
        // Sun & Moon crisp specular glints (filtered by distFilter to avoid sparkle noise)
        float rough = mix(0.055, 0.22, distFilter);
        float specPow = mix(240.0, 28.0, rough);
        vec3 Hsun = normalize(uSunDir + V);
        float sunSpec = pow(max(dot(N, Hsun), 0.0), specPow) * (1.0 - distFilter * 0.55);
        col += uSunColor * sunSpec * 1.45 * uDaylight;

        vec3 moonDir = normalize(-uSunDir);
        vec3 Hmoon = normalize(moonDir + V);
        float moonSpec = pow(max(dot(N, Hmoon), 0.0), specPow * 0.7) * (1.0 - distFilter * 0.5);
        col += vec3(0.58, 0.74, 0.96) * moonSpec * 0.62 * (1.0 - uDaylight);

        // Shoreline rolling surf foam (outer coast only!) + gentle wave crest whitecaps
        float foamNoise = vnoise(vWorldPos.xz * 0.22 + vec2(uTime * 0.35, -uTime * 0.24));
        float surfBand = smoothstep(-10.0, 0.0, shoreDist) * smoothstep(26.0, -2.0, shoreDist);
        float surfRipples = sin(shoreDist * 0.55 - uTime * 2.2 + foamNoise * 3.8) * 0.5 + 0.5;
        float shoreFoam = surfBand * smoothstep(0.45, 0.85, surfRipples * 0.7 + foamNoise * 0.55);
        float crestFoam = smoothstep(0.76, 0.94, vCrest + (foamNoise - 0.5) * 0.24) * 0.28 * (1.0 - distFilter * 0.7) * (1.0 - isInlandLake * 0.65);
        float foam = clamp(shoreFoam * 0.85 + crestFoam, 0.0, 0.92);
        vec3 foamColor = mix(vec3(0.28, 0.36, 0.48), vec3(0.88, 0.93, 0.96), uDaylight);
        col = mix(col, foamColor, foam);

        // Seamless FogExp2 aerial perspective matching scene.fog
        float fogFactor = 1.0 - exp(-pow(dist * uFogDensity, 2.0));
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

        // Gently transparent right along shallow shore, solid in deep water & inland lake
        float alpha = clamp(mix(0.82, 0.96, smoothstep(-3.0, 18.0, shoreDist) + isInlandLake * 0.5 + foam * 0.3), 0.82, 0.98);
        gl_FragColor = vec4(col, alpha);
      }
    `
  });

  const ocean = new THREE.Mesh(oceanGeo, oceanMat);
  ocean.position.y = -1.9;
  ocean.renderOrder = 1;
  scene.add(ocean);

  animatedProps.push((t) => {
    oceanUniforms.uTime.value = t;
  });

  return { ocean, oceanUniforms };
}
