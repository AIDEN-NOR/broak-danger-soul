import {PointLight,Vector3} from 'three';

// Three generates a separate shader program for each light count. Keep the
// count stable when a spell expires, a dungeon opens or a character disappears.
export function localLights(scene){
  const pool=Array.from({length:8},()=>{
    const light=new PointLight(0xffffff,0,1);
    light.userData.localSlot=true;
    scene.add(light);
    return light;
  });
  const point=new Vector3(),sources=[];
  return (camera,quality)=>{
    const limit=quality==='high'?8:quality==='medium'?5:3;
    sources.length=0;
    scene.traverseVisible(light=>{
      if(!light.isPointLight||light.userData.localSlot)return;
      light.layers.disable(0);
      if(light.intensity<=0)return;
      light.getWorldPosition(point);
      const d=point.distanceToSquared(camera.position);
      if(light.distance&&d>(light.distance+55)**2)return;
      light.userData.localScore=light.intensity/(9+d);
      sources.push(light);
    });
    sources.sort((a,b)=>b.userData.localScore-a.userData.localScore);
    for(let i=0;i<pool.length;i++){
      const target=pool[i],source=sources[i];
      target.visible=i<limit;
      target.intensity=0;
      if(!source||!target.visible)continue;
      target.position.setFromMatrixPosition(source.matrixWorld);
      target.color.copy(source.color);
      target.intensity=source.intensity;
      target.distance=source.distance;
      target.decay=source.decay;
    }
  };
}
