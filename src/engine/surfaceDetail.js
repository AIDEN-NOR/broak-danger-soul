import * as T from 'three';

const library=new Map();
// Tileable micro-height -> tangent-space normals and linear roughness.
export function surfaceDetail(paving=false){
  if(library.has(paving))return library.get(paving);
  const n=256,heights=new Float32Array(n*n);
  const normals=new Uint8Array(n*n*4),rough=new Uint8Array(n*n*4);
  let seed=127;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=y*n+x,u=x*Math.PI/128,v=y*Math.PI/128;
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const grit=seed/4294967296;
    const wave=Math.sin(9*u+3*Math.sin(v*5))*Math.cos(v*14+Math.cos(u*11));
    const joint=paving?Math.max(0,1-Math.min(x%64,y%64,63-x%64,63-y%64)/4):0;
    heights[i]=(grit*.22+wave*.21)*(paving ? .36 : 1)-joint*1.6;
    rough.set([0,Math.round(paving?147+grit*35+joint*65:205+grit*42),0,255],i*4);
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=y*n+x,dx=heights[y*n+((x+1)%n)]-heights[y*n+((x+n-1)%n)];
    const dy=heights[((y+1)%n)*n+x]-heights[((y+n-1)%n)*n+x];
    const k=127/Math.hypot(dx,dy,1);
    normals.set([128-dx*k,128-dy*k,128+k,255],4*i);
  }
  function map(data){
    const t=new T.DataTexture(data,n,n);
    t.wrapS=t.wrapT=T.RepeatWrapping;
    t.repeat.setScalar(paving?11:18);
    t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;
    t.magFilter=T.LinearFilter;t.needsUpdate=true;
    return t;
  }
  const maps={normalMap:map(normals),normalScale:new T.Vector2(.65,.65),roughnessMap:map(rough)};
  library.set(paving,maps);
  return maps;
}

// One seeded, batched reed bed with amber seed heads around the bank.
export function bankReeds(scene,pond,height){
  const blades=new T.InstancedMesh(new T.ConeGeometry(1,1,5),new T.MeshStandardMaterial({roughness:.89}),480);
  const o=new T.Object3D(),c=new T.Color();
  let n=0;
  for(let i=0;i<80;i++){
    const a=i*2.399963, r=7.1+.63*Math.cos(i*13.4);
    if(Math.cos(a)>.64||Math.sin(5*a)>.66)continue;
    for(let j=0;j<6;j++){
      const x=pond.position.x+r*Math.cos(a)+.21*Math.sin(j*2.4);
      const z=pond.position.z+r*Math.sin(a)+.21*Math.cos(j*2.4);
      const h=.55+.49*Math.abs(Math.sin(j*15+i));
      o.position.set(x,height(x,z)+h*.44,z);
      o.scale.set(.055,h,.046);
      o.rotation.set(.22*Math.cos(j),a,.36*Math.sin(j*2));
      o.updateMatrix();
      blades.setMatrixAt(n,o.matrix);
      blades.setColorAt(n++,c.setHex(j===0?0xd89e39:j%2?0x77bb4e:0x28856c));
    }
  }
  blades.count=n;blades.receiveShadow=true;
  scene.add(blades);
}
