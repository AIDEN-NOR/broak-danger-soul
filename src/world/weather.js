import * as THREE from 'three';
import { CONTINENTS } from '../data/continents.js';

const DAY_SECONDS = 1200;
const climates = {
  ice:   { label: 'Снег', top: 0x3b8ce0, mist: 0xc8ebff, ground: 0x8eb8d6, density: .0065 },
  devil: { label: 'Огненный пепел', top: 0x451c36, mist: 0xe86238, ground: 0x6b2c22, density: .0075 },
  sky:   { label: 'Золотая пыльца', top: 0x3d98f5, mist: 0xfff2cc, ground: 0xc2b294, density: .0042 },
  gold:  { label: 'Ясно', top: 0x2e88e6, mist: 0xffe4ad, ground: 0xb8925a, density: .0042 },
  rus:   { label: 'Ясно', top: 0x2884e8, mist: 0xc2eaff, ground: 0x7a6948, density: .0042 }
};

// A single draw call per climate. Wrap world-space particles around the camera
// so walking and turning never drag the weather along with the player.
function precipitation(kind, count) {
  const geo = new THREE.BufferGeometry();
  const seeds = new Float32Array(count*3);
  for (let i=0; i<seeds.length; i++) seeds[i] = Math.random();
  geo.setAttribute('position',new THREE.BufferAttribute(seeds,3));
  const mat = new THREE.ShaderMaterial({
    defines: { [kind.toUpperCase()]: 1 },
    uniforms: { seconds:{value:0}, strength:{value:0}, pixels:{value:720} },
    transparent:true, depthWrite:false,
    blending:kind==='devil' ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader:`
      uniform float seconds, strength, pixels;
      varying float alpha, seed;
      void main(){
        float t = seconds;
        seed = fract(position.x*173.7 + position.z*51.1);
        float a = 6.283*position.y;
        vec3 span = vec3(42.,24.,42.);
        vec3 p = position*span;
        #ifdef ICE
          p += vec3(t*.86 + sin(a+t*.84), -t*(1.9+seed*2.2), .6*cos(t+a));
          float diameter = .035+.085*seed;
        #elif defined(DEVIL)
          p += vec3(t*2.6+sin(t+a), t*(1.2+seed*2.)+.5*sin(a+t*3.), t*.65+cos(a+t));
          float diameter = .10+.19*seed;
        #else
          p += vec3(.32*t+sin(t*.72+a), t*(.16+.42*seed)+.5*sin(t+a), cos(a+t*.48));
          float diameter = .18+.24*seed;
        #endif
        vec3 d = mod(p-cameraPosition+span*.5,span)-span*.5;
        float dist = length(d);
        alpha = strength*smoothstep(1.1,3.8,dist)*(1.-smoothstep(12.,20.,dist))*(1.-smoothstep(9.,12.,abs(d.y)));
        vec4 eye = viewMatrix*vec4(cameraPosition+d,1.);
        gl_Position = projectionMatrix*eye;
        gl_PointSize = clamp(pixels*diameter/max(1.,-eye.z),1.5,42.);
      }`,
    fragmentShader:`
      uniform float seconds;
      varying float alpha, seed;
      void main(){
        vec2 p = gl_PointCoord*2.-1.;
        float r = length(p);
        float pulse = .72+.28*sin(seconds*3.+seed*83.);
        #ifdef ICE
          gl_FragColor = vec4(.87,.96,1.,alpha*(1.-smoothstep(.26,1.,r)));
        #elif defined(DEVIL)
          float coal = length(vec2(p.x+.5*p.y,p.y*.65));
          float hot = 1.-smoothstep(.04,.31,coal);
          vec3 c = mix(vec3(1.,.045,.002),vec3(3.,.84,.045),hot);
          gl_FragColor = vec4(c,alpha*pulse*(hot+.56*pow(max(0.,1.-r),2.)));
        #else
          float star = max(0.,1.-min(abs(p.x),abs(p.y))*13.)*max(0.,1.-r);
          float glow = pow(max(0.,1.-r),3.);
          gl_FragColor = vec4(mix(vec3(1.,.34,.005),vec3(2.,1.12,.035),star),alpha*pulse*min(1.3,glow*2.7+star));
        #endif
      }`
  });
  const points = new THREE.Points(geo,mat);
  points.frustumCulled = false;
  points.renderOrder = 4;
  points.visible = false;
  return points;
}

function cloudSea() {
  const material = new THREE.ShaderMaterial({
    uniforms: { time:{value:0}, light:{value:1} },
    vertexShader:`
      varying vec2 uvCloud;
      void main(){
        uvCloud = position.xy;
        gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 uvCloud;
      uniform float time, light;
      float hash(vec2 p){
        vec3 v = fract(p.xyx*vec3(.1031,.1030,.0973));
        v += dot(v,v.yzx+33.33);
        return fract((v.x+v.y)*v.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p), f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                   mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      void main(){
        vec2 p=uvCloud*.064+vec2(time*.021,time*.009);
        float n=noise(p)*.54+noise(p*2.3)*.26+noise(p*5.2)*.14+noise(p*11.)*.06;
        vec3 c=mix(vec3(.095,.21,.53),vec3(.93,.88,.86),smoothstep(.18,.71,n));
        gl_FragColor=vec4(c*mix(.17,1.,light),1.);
      }`
  });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(590,590),material);
  sea.rotation.x = -Math.PI/2;
  const {cx,cz,baseY} = CONTINENTS.sky;
  sea.position.set(cx,baseY-9,cz);
  return sea;
}

export function createWeather(scene, lights, textures) {
  const {sun,ambient,rim,sky,clouds,ocean} = lights;
  const _up = new THREE.Vector3(0, 1, 0);
  const _lightDir = new THREE.Vector3();
  const _lightRight = new THREE.Vector3();
  const _lightUp = new THREE.Vector3();
  const _snappedTarget = new THREE.Vector3();
  const snapSunToTexelGrid = (anchor, dir) => {
    _lightDir.copy(dir).normalize();
    _lightRight.crossVectors(_up, _lightDir);
    if (_lightRight.lengthSq() < 1e-4) _lightRight.set(1, 0, 0);
    else _lightRight.normalize();
    _lightUp.crossVectors(_lightDir, _lightRight).normalize();
    const mapW = sun.shadow?.mapSize?.x || 2048;
    const camSpan = (sun.shadow?.camera?.right || 52) - (sun.shadow?.camera?.left || -52);
    const texel = camSpan / mapW;
    const tx = Math.round(anchor.dot(_lightRight) / texel) * texel;
    const ty = Math.round(anchor.dot(_lightUp) / texel) * texel;
    const tz = anchor.dot(_lightDir);
    _snappedTarget.set(0, 0, 0)
      .addScaledVector(_lightRight, tx)
      .addScaledVector(_lightUp, ty)
      .addScaledVector(_lightDir, tz);
    sun.target.position.copy(_snappedTarget);
    sun.position.copy(_snappedTarget).addScaledVector(_lightDir, 115);
    sun.target.updateMatrixWorld();
  };
  const fields = {ice:precipitation('ice',4800),devil:precipitation('devil',2400),sky:precipitation('sky',2100)};
  const sea = cloudSea();
  const wisps = new THREE.Group();
  const home = CONTINENTS.sky;
  const vapor = new THREE.SpriteMaterial({map:textures.softCloud,transparent:true,opacity:.8,depthWrite:false});
  for (let i=0;i<110;i++) {
    const puff = new THREE.Sprite(vapor);
    const angle = i*2.4, radius = Math.sqrt(i/110)*175;
    puff.position.set(home.cx+radius*Math.cos(angle),home.baseY-5-i%3,home.cz+radius*Math.sin(angle));
    puff.scale.set(33+i%7*4,11+i%5,1);
    wisps.add(puff);
  }
  scene.add(sea,wisps,...Object.values(fields));
  const tint = new THREE.Color(), night = new THREE.Color(0x101936);
  const sunset = new THREE.Color(0xff8840), moon = new THREE.Color(0x94baff);
  let region, underground = false;
  return {
    hour: 15, fields, sea,
    get isNight() { return this.hour>=18 || this.hour<6; },
    update(pos,dt,elapsed,inside,mood,pixels) {
      this.hour = (this.hour+24*dt/DAY_SECONDS)%24;
      const phase = (this.hour-6)*Math.PI/12;
      const height = Math.sin(phase);
      const day = THREE.MathUtils.smoothstep(height,-.16,.33);
      const dusk = 1-THREE.MathUtils.smoothstep(Math.abs(height),.02,.43);
      region = Object.values(CONTINENTS).find(c=>Math.hypot(pos.x-c.cx,pos.z-c.cz)<c.radius);
      const id = region?.id;
      const climate = climates[id] || climates.rus;
      this.region = region;
      const minutes = Math.floor(this.hour*60);
      this.label = String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0')+
        ' · '+(inside?'Подземелье':region?climate.label:'Океан');
      for (const [key,points] of Object.entries(fields)) {
        const c = CONTINENTS[key];
        const weight = THREE.MathUtils.smoothstep(c.radius-Math.hypot(pos.x-c.cx,pos.z-c.cz),0,32);
        points.visible = !inside && weight>0;
        if (!points.visible) continue;
        const u = points.material.uniforms;
        u.strength.value = weight;
        u.seconds.value = elapsed;
        u.pixels.value = pixels;
      }
      sea.visible = wisps.visible = !inside && Math.hypot(pos.x-home.cx,pos.z-home.cz)<home.radius+85;
      if (inside) {
        if (!underground) {
          ambient.color.setHex(0x9bb4ff); ambient.groundColor.setHex(0x3b281c);
          ambient.intensity=.68; rim.intensity=.42; scene.environmentIntensity=.45;
          sun.color.setHex(0xffc97d); sun.intensity=1.65;
        }
        sun.target.position.copy(pos);
        sun.target.updateMatrixWorld();
        this.bloom = .52;
        underground = true;
        return;
      }
      const blend = underground || !this.initialized ? 1 : 1-Math.exp(-dt*3);
      underground = false;
      this.initialized = true;
      sea.material.uniforms.time.value = elapsed;
      sea.material.uniforms.light.value = day;
      vapor.color.setHex(0xffffff).lerp(moon,1-day).multiplyScalar(.42+.75*day);
      wisps.position.x = 7*Math.sin(elapsed*.055);
      wisps.position.z = 5*Math.cos(elapsed*.041);
      const local = id==='rus' ? mood : null;
      tint.setHex(climate.mist).lerp(sunset,dusk*.8).lerp(night,(1-day)*.9);
      if (id==='devil') tint.lerp(sunset,.23);
      sky.horizonColor.value.lerp(tint,blend);
      if (local) tint.lerp(new THREE.Color(local.fog),.28);
      scene.fog.color.lerp(tint,blend);
      scene.fog.density += ((local?.fogDensity || climate.density)*(id==="rus" ? 1-.22*day : 1)-scene.fog.density)*blend;
      sky.topColor.value.lerp(tint.setHex(climate.top).lerp(night,1-day),blend);
      sky.midColor.value.copy(sky.topColor.value).lerp(sky.horizonColor.value,.44);
      if (sky.fogColor) sky.fogColor.value.copy(scene.fog.color);
      sky.sunDir.value.set(Math.cos(phase),height,-.43).normalize();
      sky.daylight.value = day;
      // Texel-snapped directional shadow light aligned to single-sun (or moon at night)
      _lightDir.copy(sky.sunDir.value).multiplyScalar(height>=0 ? 1 : -1);
      if (_lightDir.y < 0.14) { _lightDir.y = 0.14; _lightDir.normalize(); }
      snapSunToTexelGrid(pos, _lightDir);
      sun.color.setHex(0xfff0c8).lerp(sunset,dusk*.55).lerp(moon,1-day);
      const bright = id==='sky' || id==='ice';
      this.bloom = bright ? .12 : .22 - .06*day;
      // Hemisphere light + single warm directional sun (rim disabled for clean 3-step toon contrast)
      ambient.color.setHex(0xb4e4ff).lerp(moon,1-day);
      ambient.groundColor.setHex(climate.ground || 0x7a6948).lerp(night,(1-day)*.78);
      sun.intensity = (.55+day*(bright ? 1.05 : 1.35))*(1-.38*dusk);
      ambient.intensity = .58+day*.42;
      rim.intensity = 0.0;
      scene.environmentIntensity = .18+day*.14;
      // Lock ocean optics uniforms to the exact same single-sun, sky & fog state
      if (ocean) {
        ocean.uSunDir.value.copy(sky.sunDir.value);
        ocean.uSunColor.value.copy(sun.color);
        ocean.uSkyTop.value.copy(sky.topColor.value);
        ocean.uSkyHorizon.value.copy(sky.horizonColor.value);
        ocean.uFogColor.value.copy(scene.fog.color);
        ocean.uFogDensity.value = scene.fog.density;
        ocean.uDaylight.value = day;
      }
      clouds.position.y = pos.y;
      for (const cloud of clouds.children) cloud.material.opacity = .06+.22*day;
    }
  };
}
