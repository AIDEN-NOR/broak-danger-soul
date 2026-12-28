import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Single vertex-painted draw per rigid part. Bake primitive transforms only once.
// Closed, swept diamond sections. The front ridge curls out toward the tip.
function plume(){
  const vertices=[],indices=[];
  const profile=[[-1,.16,0],[-.48,.93,.04],[.06,1,.18],[.64,.52,.62]];
  for(const [y,r,z] of profile){
    const i=vertices.length/3;
    vertices.push(r,y,z, 0,y,z+.78*r, -r,y,z, 0,y,z-.52*r);
    if(i)for(let k=0;k<4;k++){
      const a=i+k,b=i+(k+1)%4;
      indices.push(a-4,a,b,b,b-4,a-4);
    }
  }
  const tip=vertices.length/3;
  vertices.push(0,1,1);
  indices.push(0,1,2,0,2,3);
  for(let k=0;k<4;k++)indices.push(tip-4+k,tip,tip-4+(k+1)%4);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setIndex(indices);
  const facets=g.toNonIndexed();
  facets.computeVertexNormals();
  return facets;
}

const base={
  plume:plume(),
  oval:new T.SphereGeometry(1,12,9),bud:new T.SphereGeometry(1,7,5),
  cube:new T.BoxGeometry(2,2,2),cone:new T.CylinderGeometry(.06,1,2,12),
  bell:new T.CylinderGeometry(.68,1,2,12),tube:new T.CylinderGeometry(1,1,2,12),
  ring:new T.TorusGeometry(1,.085,6,24),gem:new T.OctahedronGeometry(1),
  puff:new T.DodecahedronGeometry(1,0)
};
const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.79});
export function painted(parts){
  const geos=parts.map(([kind,color,x,y,z,w,h,d,rx=0,ry=0,rz=0])=>{
    const b=base[kind],geo=b.index?b.toNonIndexed():b.clone();
    geo.deleteAttribute('uv');
    geo.scale(w,h,d).rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);
    const c=new T.Color(color),rgb=new Float32Array(geo.attributes.position.count*3);
    for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i);
    geo.setAttribute('color',new T.BufferAttribute(rgb,3));
    return geo;
  });
  const result=new T.Mesh(mergeGeometries(geos),paint);
  result.castShadow=result.receiveShadow=true;
  return result;
}
