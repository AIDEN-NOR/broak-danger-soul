import * as T from 'three';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';

// Integrate sunlit haze only between the eye and the first visible surface.
// Shadow texels use the packed directional depth from Three r168's PCF pass.
export class ScatteringPass extends ShaderPass {
  constructor(game){
    super({
      name:'SunlitHaze',
      uniforms:{tDiffuse:{value:null},depthMap:{value:null},sunMap:{value:null},
        invClip:{value:new T.Matrix4()},sunClip:{value:new T.Matrix4()},
        eye:{value:new T.Vector3()},lightDir:{value:new T.Vector3()},
        lightTint:{value:new T.Color()},density:{value:0}},
      vertexShader:`varying vec2 vUv;
        void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader:`
        #include <packing>
        uniform sampler2D tDiffuse,depthMap,sunMap;
        uniform mat4 invClip,sunClip;
        uniform vec3 eye,lightDir,lightTint;
        uniform float density;
        varying vec2 vUv;
        void main(){
          vec4 src=texture2D(tDiffuse,vUv);
          float depth=texture2D(depthMap,vUv).r;
          vec4 world=invClip*vec4(vUv*2.-1.,depth*2.-1.,1.);
          vec3 ray=world.xyz/world.w-eye;
          float d=length(ray);
          vec3 dir=ray/max(d,.001);
          float span=min(32.,d);
          vec3 start=(sunClip*vec4(eye,1.)).xyz;
          vec3 stepUV=(sunClip*vec4(dir*span,0.)).xyz/12.;
          float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
          vec3 sampleUV=start+stepUV*jitter;
          float visibility=0.;
          for(int i=0;i<12;i++){
            if(all(greaterThan(sampleUV,vec3(0.))) && all(lessThan(sampleUV,vec3(1.)))){
              float stored=unpackRGBAToDepth(texture2D(sunMap,sampleUV.xy));
              visibility+=smoothstep(-.001,.001,stored-sampleUV.z+.0003);
            }
            sampleUV+=stepUV;
          }
          float phase=.21+1.6*pow(max(0.,dot(dir,lightDir)),5.);
          float haze=(1.-exp(-density*span))*(visibility/12.);
          gl_FragColor=vec4(src.rgb*(1.-.24*haze)+lightTint*phase*haze,src.a);
        }`
    });
    this.game=game;
  }
  render(renderer,write,read,dt,mask){
    const {camera,world}=this.game,u=this.uniforms,sun=world.sunLight;
    u.depthMap.value=read.depthTexture;
    u.sunMap.value=sun.shadow.map?.texture||null;
    u.eye.value.copy(camera.position);
    u.invClip.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse);
    u.sunClip.value.copy(sun.shadow.matrix);
    u.lightDir.value.copy(world.skyUniforms.sunDir.value);
    u.lightTint.value.copy(sun.color);
    u.density.value=u.sunMap.value ? .0055*world.skyUniforms.daylight.value : 0;
    super.render(renderer,write,read,dt,mask);
  }
}
