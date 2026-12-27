import * as THREE from 'three';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

/**
 * Cinematic color grade applied after bloom, before OutputPass (so it works in
 * linear light and OutputPass does tone-mapping + sRGB conversion afterwards).
 *
 * The source assets are extremely saturated and many accent lights are pure
 * neon. This pass pulls the image toward a moody "dark urban fantasy / noir"
 * look:
 *
 *   - desaturation (kills the neon flash while keeping structure)
 *   - subtle cool tint + slight S-curve (noir contrast, less muddy mids)
 *   - matte black lift (keeps shadows readable)
 *   - soft vignette (focal framing)
 *
 * setIntensity(t) scales everything 0..1 so the perf/settings system can tone
 * it down on weak hardware without touching the shader.
 */
export function createColorGradePass() {
  const uniforms = {
    tDiffuse: { value: null },
    uDesat: { value: 0.22 },
    uCool:  { value: 0.10 },
    uLift:  { value: 0.035 },
    uContrast: { value: 1.08 },
    uVignette: { value: 0.16 }
  };

  const vertexShader = /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `;

  const fragmentShader = /* glsl */ `
    precision highp float;
    varying vec2 vUv;
    uniform sampler2D tDiffuse;
    uniform float uDesat, uCool, uLift, uContrast, uVignette;

    void main() {
      vec4 tex = texture2D(tDiffuse, vUv);
      vec3 c = tex.rgb;

      // 1) partial desaturation — pull chroma toward luminance
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l), c, 1.0 - uDesat);

      // 2) cool cast in mids, warm rolloff in highlights
      c += uCool * (vec3(-0.018, 0.012, 0.020) + (c - 0.5) * vec3(0.030, 0.0, -0.030));

      // 3) soft S-curve around mid gray
      c = (c - 0.5) * uContrast + 0.5;

      // 4) matte black lift so shadowed areas stay readable
      c += uLift * (1.0 - smoothstep(0.0, 0.35, l));

      // 5) very gentle vignette
      float d = distance(vUv, vec2(0.5));
      c *= 1.0 - uVignette * smoothstep(0.40, 0.85, d);

      gl_FragColor = vec4(clamp(c, 0.0, 1.0), tex.a);
    }
  `;

  const pass = new ShaderPass({
    name: 'ColorGradePass',
    uniforms,
    vertexShader,
    fragmentShader
  });

  return {
    pass,
    uniforms,
    // intensity 0..1: 0 = off, 1 = full grade
    setIntensity(t) {
      const k = THREE.MathUtils.clamp(t, 0, 1);
      uniforms.uDesat.value = 0.22 * k;
      uniforms.uCool.value = 0.10 * k;
      uniforms.uLift.value = 0.035 * k;
      uniforms.uContrast.value = 1.0 + 0.08 * k;
      uniforms.uVignette.value = 0.16 * k;
    }
  };
}
