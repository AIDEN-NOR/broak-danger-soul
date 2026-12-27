import * as T from 'three';

// Short transparent PixelFX sequences. Frame geometry and texture are shared
// by concurrent hits, so each billboard can advance independently.
const sheets = {
  fire: {cols:5, rows:6, count:30, width:8.2, aspect:300/240, seconds:.72, y:2.55},
  ice:  {cols:4, rows:8, count:32, width:6, aspect:2, seconds:.61, y:1.85},
  crit: {cols:4, rows:4, count:15, width:5, aspect:216/136, seconds:.37, y:1.6}
};

function loadSheet(name,s) {
  const url = new URL('../../assets/pixelfx/'+name+'.png',import.meta.url);
  s.map = new T.TextureLoader().load(url.href);
  s.map.colorSpace = T.SRGBColorSpace;
  s.map.minFilter = s.map.magFilter = T.NearestFilter;
  s.map.generateMipmaps = false;
  s.frames = Array.from({length:s.count}, (_,i)=>{
    const plane = new T.PlaneGeometry(s.width,s.width/s.aspect);
    plane.translate(name==="ice" ? .92 : name==="crit" ? .5 : 0,0,0);
    const uv = plane.attributes.uv;
    for(let j=0;j<uv.count;j++){
      uv.setXY(j,(i%s.cols+uv.getX(j))/s.cols,
        1-(Math.floor(i/s.cols)+1-uv.getY(j))/s.rows);
    }
    return plane;
  });
}

export function hitFlash(art,enemy,element,critical) {
  if(!art.intensity)return;
  for(const name of [element,critical?'crit':null]){
    const s = sheets[name];
    if(!s || (art.flashAt[name]??0)>art.g.elapsed)continue;
    art.flashAt[name] = art.g.elapsed+.075;
    if(!s.map)loadSheet(name,s);
    const mesh = new T.Mesh(s.frames[0],new T.MeshBasicMaterial({
      map:s.map, transparent:true, depthWrite:false, toneMapped:false,
      blending:name==='crit'?T.AdditiveBlending:T.NormalBlending
    }));
    const group = art.effect(s.seconds,t=>{
      mesh.geometry = s.frames[Math.floor(t*s.count)];
      mesh.quaternion.copy(art.g.camera.quaternion);
      mesh.material.opacity = Math.min(1,art.intensity)*Math.min(1,(1-t)*4);
    });
    group.position.copy(enemy.pos);
    group.position.y += s.y+(enemy.isBoss?1:0);
    mesh.quaternion.copy(art.g.camera.quaternion);
    mesh.renderOrder = name==='crit'?3:2;
    group.add(mesh);
  }
}

// One shared path for the hot core and the wider blue corona.
export function lightning(art,from,to,color=0x65baff) {
  if(!art.intensity || from.distanceToSquared(to)<.001)return;
  const path = new T.CurvePath();
  const steps = Math.min(24,Math.ceil(from.distanceTo(to)*2)+2);
  let prev = from.clone();
  for(let i=1;i<=steps;i++){
    const p = from.clone().lerp(to,i/steps);
    if(i<steps){
      p.x+=Math.random()*.8-.4;
      p.y+=Math.random()*.7-.35;
      p.z+=Math.random()*.8-.4;
    }
    path.add(new T.LineCurve3(prev,p));
    prev=p;
  }
  const group = art.effect(.31,t=>{
    const power = Math.min(1,art.intensity)*(1-t)*(t>.28 && t<.42 ? .58 : 1);
    core.material.opacity = power;
    glow.material.opacity = power*.55;
  });
  function strand(radius,tint){
    const geometry = new T.TubeGeometry(path,steps*2,radius,5,false);
    geometry.userData.transient = true;
    const mesh = new T.Mesh(geometry,new T.MeshBasicMaterial({
      color:tint,transparent:true,depthWrite:false,blending:T.AdditiveBlending
    }));
    group.add(mesh);
    return mesh;
  }
  const core = strand(.035,0xeaffff);
  const glow = strand(.155,color);
  glow.material.blending = T.NormalBlending;
  glow.renderOrder = 1;
  glow.material.opacity = .55;
}
