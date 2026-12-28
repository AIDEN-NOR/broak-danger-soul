import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';

// Display-referred split toning. OutputPass already performed ACES and sRGB.
export function createColorGradePass(){
  const pass=new ShaderPass({
    name:'KingdomGrade',
    uniforms:{tDiffuse:{value:null},uDay:{value:1},uMix:{value:1}},
    vertexShader:`
      varying vec2 vUv;
      void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
      varying vec2 vUv;
      uniform sampler2D tDiffuse;
      uniform float uDay,uMix;
      void main(){
        vec4 src=texture2D(tDiffuse,vUv);
        vec3 c=src.rgb;
        float l=dot(c,vec3(.2126,.7152,.0722));
        float low=1.-smoothstep(.07,.53,l),high=smoothstep(.43,.92,l);
        vec3 cool=mix(vec3(.012,.024,.048),vec3(.004,.012,.022),uDay);
        c+=cool*low+vec3(.048,.024,-.018)*high*(1.-l)*2.;
        c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.+.16*uDay);
        c+=.055*(c-.5)*c*(1.-c);
        c*=1.-.065*smoothstep(.38,.78,length(vUv-.5));
        gl_FragColor=vec4(mix(src.rgb,clamp(c,0.,1.),uMix),src.a);
      }`
  });
  return {pass,uniforms:pass.uniforms,setIntensity(k){
    pass.uniforms.uMix.value=Math.max(0,Math.min(1,k));
  }};
}
