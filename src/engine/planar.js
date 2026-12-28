import * as T from 'three';

export function mirrorUniforms(){
  return {uPlanar:{value:0},uReflection:{value:null},uProject:{value:new T.Matrix4()}};
}

export const reflectionGLSL=`
  uniform float uPlanar;
  uniform sampler2D uReflection;
  uniform mat4 uProject;
  vec3 reflected(vec3 base,vec3 world,vec2 warp,float weight){
    if(uPlanar<.5)return base;
    vec4 clip=uProject*vec4(world,1.);
    vec2 uv=clip.xy/max(.001,clip.w)*.5+.5+warp;
    vec2 edge=min(uv,1.-uv);
    float valid=smoothstep(.0,.055,min(edge.x,edge.y));
    return mix(base,texture2D(uReflection,uv).rgb,weight*valid);
  }
`;

// One virtual camera and one lazily allocated target for the nearest water plane.
export class PlanarWater {
  camera=new T.PerspectiveCamera();
  forward=new T.Vector3();
  clip=new T.Vector4();
  q=new T.Vector4();
  plane=new T.Plane();
  frustum=new T.Frustum();
  matrix=new T.Matrix4();
  update(g,enabled){
    const {renderer,world,scene,camera}=g;
    const {pond,ocean}=world;
    const lake=pond.material.uniforms,sea=world.oceanUniforms;
    lake.uPlanar.value=sea.uPlanar.value=0;
    if(!enabled||g.activeDungeon||g.airshipFlight)return;
    const eye=camera.position;
    camera.updateMatrixWorld();
    this.frustum.setFromProjectionMatrix(this.matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    pond.updateMatrixWorld();
    const local=eye.distanceToSquared(pond.position)<48**2&&this.frustum.intersectsObject(pond);
    const surface=local?pond:ocean,y=surface.position.y;
    if(eye.y<=y+.1||eye.y-y>38)return;
    if(!local){
      let visible=false;
      for(let i=0;i<12&&!visible;i++){
        const a=i*Math.PI/6,x=eye.x+Math.cos(a)*22,z=eye.z+Math.sin(a)*22;
        visible=g.getGroundY(x,z)<-1.6&&this.frustum.containsPoint(this.forward.set(x,y,z));
      }
      if(!visible&&g.getGroundY(eye.x,eye.z)>-1.6)return;
    }
    const u=local?lake:sea,now=performance.now();
    u.uPlanar.value=1;
    if(this.last===surface&&now-this.time<50)return;
    this.target??=new T.WebGLRenderTarget(512,288,{type:T.HalfFloatType});
    const mirror=this.camera;
    mirror.position.copy(eye);mirror.position.y=2*y-eye.y;
    camera.getWorldDirection(this.forward);this.forward.y*=-1;
    mirror.up.set(0,1,0).applyQuaternion(camera.quaternion);mirror.up.y*=-1;
    mirror.lookAt(this.forward.add(mirror.position));
    mirror.updateMatrixWorld();
    mirror.near=camera.near;mirror.far=camera.far;
    const projection=mirror.projectionMatrix.copy(camera.projectionMatrix);
    u.uProject.value.multiplyMatrices(projection,mirror.matrixWorldInverse);
    // Oblique near plane clips submerged terrain, including custom shaders.
    this.plane.normal.set(0,1,0);this.plane.constant=-y+.025;
    this.plane.applyMatrix4(mirror.matrixWorldInverse);
    const normal=this.plane.normal;
    const cp=this.clip.set(normal.x,normal.y,normal.z,this.plane.constant);
    const m=projection.elements;
    this.q.set((Math.sign(cp.x)+m[8])/m[0],(Math.sign(cp.y)+m[9])/m[5],-1,(1+m[10])/m[14]);
    cp.multiplyScalar(2/cp.dot(this.q));
    m[2]=cp.x;m[6]=cp.y;m[10]=cp.z+1;m[14]=cp.w;
    mirror.projectionMatrixInverse.copy(projection).invert();
    const prev=renderer.getRenderTarget(),shadow=renderer.shadowMap;
    const dirty=shadow.needsUpdate,auto=shadow.autoUpdate,shown=[pond.visible,ocean.visible];
    try{
      pond.visible=ocean.visible=false;
      shadow.autoUpdate=shadow.needsUpdate=false;
      renderer.setRenderTarget(this.target);
      renderer.render(scene,mirror);
      u.uReflection.value=this.target.texture;
      this.time=now;this.last=surface;
    }finally{
      renderer.setRenderTarget(prev);
      [pond.visible,ocean.visible]=shown;
      shadow.needsUpdate=dirty;shadow.autoUpdate=auto;
    }
  }
}
