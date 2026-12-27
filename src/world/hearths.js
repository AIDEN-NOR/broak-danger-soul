import * as THREE from 'three';

// Shared materials and batched geometry for the three overworld checkpoints.
export function buildHearths(scene,sites,light) {
  const ash=new THREE.MeshStandardMaterial({roughness:1});
  const glow=new THREE.MeshBasicMaterial({toneMapped:false});
  const batch=(geometry,material,count)=>{
    const mesh=new THREE.InstancedMesh(geometry,material,count);
    scene.add(mesh);
    return mesh;
  };
  const stones=batch(new THREE.DodecahedronGeometry(1),ash,sites.length*12);
  const wood=batch(new THREE.CylinderGeometry(.085,.12,1.26,7),ash,sites.length*4);
  const flames=batch(new THREE.ConeGeometry(1,1,6),glow,sites.length*7);
  const sparks=batch(new THREE.OctahedronGeometry(1),glow,sites.length*14);
  const obj=new THREE.Object3D();
  const color=new THREE.Color();
  function place(mesh,i,p,x,y,z,w,h,d,pitch,yaw,roll,tint) {
    obj.position.set(p.x+x,p.y+y,p.z+z);
    obj.scale.set(w,h,d);
    obj.rotation.set(pitch,yaw,roll,'YXZ');
    obj.updateMatrix();
    mesh.setMatrixAt(i,obj.matrix);
    if (tint!=null && !mesh.userData.tinted) mesh.setColorAt(i,color.setHex(tint));
  }
  sites.forEach((p,k)=>{
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      place(stones,12*k+i,p,Math.sin(a)*.85,.08,Math.cos(a)*.85,.29,.17+.05*Math.sin(i),.2,0,a,.15,i%2?0x55474a:0x71605c);
    }
    for(let i=0;i<4;i++) place(wood,4*k+i,p,0,.2+i*.05,0,1,1,1,1.4,i*1.1,0,0x542a18);
  });
  const animate=t=>{
    light.intensity=10+Math.sin(11*t)+.75*Math.cos(17*t);
    sites.forEach((p,k)=>{
      for(let i=0;i<7;i++){
        const a=i*2.4, r=i*.058;
        const h=(1.34-r*2)*(.91+.14*Math.sin(t*7+a)+.09*Math.sin(t*13+i));
        place(flames,7*k+i,p,r*Math.sin(a),.28+h*.5,r*Math.cos(a),.21,h,.21,0,a,.13*Math.sin(t*6+a),i<3?0xffea85:0xff781f);
      }
      for(let i=0;i<14;i++){
        const f=(t*(.33+.025*i)+i*.618)%1, r=.028*(1-f);
        place(sparks,k*14+i,p,.24*Math.sin(i*7+t)+f*f*.85,.6+f*2.3,.28*Math.cos(i+t*2),r,r*1.8,r,0,0,0,0xffbb4a);
      }
    });
    flames.instanceMatrix.needsUpdate=sparks.instanceMatrix.needsUpdate=true;
  };
  animate(0);
  flames.userData.tinted=sparks.userData.tinted=true;
  return animate;
}
