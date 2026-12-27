import * as THREE from 'three';
import { createDevilBossModel } from '../entities/models.js';
import { sound } from '../engine/audio.js';

// Interactive 3D Opening Cutscene:
// 1. Hero writing the Holy Bible at a candlelit temple desk
// 2. Huge Demon teleports in a crimson rift & offers to help finish the book
// 3. Book finishes glowing -> Demon laughs, TEARS the Bible into 50 glowing pages
//    and scatters them flying across the sky to all continents & dungeons!
// 4. Smooth handoff to live gameplay at Hermit's Izba!

export class IntroCutscene {
  constructor(scene, camera, hero, models, onComplete) {
    this.scene = scene;
    this.camera = camera;
    this.hero = hero;
    this.models = models;
    this.onComplete = onComplete;
    this.active = false;
    this.stage = 0; // 0: writing, 1: devil teleports, 2: devil helps finish, 3: tears & scatters pages
    this.timer = 0;
    this.group = new THREE.Group();
    this.pages = [];
    this.origin = new THREE.Vector3(0, 140, 0); // Isolated high-altitude temple stage

    this.ui = {
      overlay: document.getElementById('cutscene-overlay'),
      speaker: document.getElementById('cutscene-speaker'),
      text: document.getElementById('cutscene-text'),
      btnNext: document.getElementById('btn-cutscene-next'),
      btnSkip: document.getElementById('btn-cutscene-skip')
    };

    this.ui.btnNext?.addEventListener('click', () => this.advance());
    this.ui.btnSkip?.addEventListener('click', () => this.finish());
  }

  start() {
    this.active = true;
    this.stage = 0;
    this.timer = 0;
    this.buildStage();
    this.scene.add(this.group);
    // Start inside the temple, without flying through the floor from the village.
    this.camera.position.set(this.origin.x+3.8,this.origin.y+3.2,this.origin.z+5.8);
    this.camera.lookAt(this.origin.x,this.origin.y+1.6,this.origin.z+1.2);

    // Position hero at the temple desk
    this.savedHeroPos = this.hero.root.position.clone();
    this.savedHeroRot = this.hero.root.rotation.y;
    this.hero.root.position.set(this.origin.x, this.origin.y, this.origin.z + 2.6);
    this.hero.root.rotation.y = Math.PI;
    this.hero.playAnim('Idle', 0.1);

    this.ui.overlay?.classList.remove('hidden');
    this.showStageUI(
      'ПРОЛОГ · ХРАМ ПЕРЕПИСЧИКА',
      'Древняя Русь… Ты — простодушный служитель храма, который день и ночь переписывает Священную Библию. Остались последние главы, но силы на исходе…',
      'Продолжить письмо ✒️'
    );
  }

  buildStage() {
    this.group.clear();
    this.pages = [];
    const o = this.origin;

    // Candlelit Stone Temple Floor & Pillars
    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(16, 16, 1, 32),
      new THREE.MeshStandardMaterial({ color: 0x261f2e, roughness: 0.85 })
    );
    floor.position.set(o.x, o.y - 0.5, o.z);
    this.group.add(floor);
    this.pillars=[];
    const rock=new THREE.MeshStandardMaterial({color:0x88748b});
    const gold=new THREE.MeshStandardMaterial({color:0xd9a858});
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5, tower=new THREE.Group();
      tower.position.set(Math.sin(a)*10,o.y,Math.cos(a)*10);
      tower.rotation.y=a;
      for(const [r,h,y,mat] of [[.66,9,4.5,rock],[1,.55,.3,gold],[1,.6,9,gold],[.8,.24,7.9,gold]]){
        const part=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,8),mat);
        part.position.y=y;tower.add(part);
      }
      this.pillars.push(tower);this.group.add(tower);
    }
    this.blast=new THREE.Mesh(new THREE.TorusGeometry(1,.05,8,48),new THREE.MeshBasicMaterial({color:0xffe185}));
    this.blast.rotation.x=Math.PI/2;
    this.blast.position.set(0,o.y+1,2.6);
    this.blast.visible=false;
    this.group.add(this.blast);

    const warmLight = new THREE.PointLight(0xffcf70, 6.5, 32);
    warmLight.position.set(o.x, o.y + 6, o.z + 2);
    this.group.add(warmLight);

    // Wooden Lectern / Writing Desk
    const desk = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 1.3, 1.2),
      new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.8 })
    );
    desk.position.set(o.x, o.y + 0.65, o.z + 0.8);
    this.group.add(desk);

    // Glowing 3D Holy Bible resting on the desk
    this.bookGroup = new THREE.Group();
    this.bookGroup.position.set(o.x, o.y + 1.55, o.z + 0.8);
    const cover = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.24, 0.85),
      new THREE.MeshStandardMaterial({ color: 0xd4a024, emissive: 0x7a4e05, emissiveIntensity: 0.65, metalness: 0.5, roughness: 0.3 })
    );
    const pageBlock = new THREE.Mesh(
      new THREE.BoxGeometry(1.04, 0.28, 0.78),
      new THREE.MeshBasicMaterial({ color: 0xfff5d6 })
    );
    this.bookLight = new THREE.PointLight(0xffe073, 4.5, 14);
    this.bookLight.position.y = 0.6;
    this.bookGroup.add(cover, pageBlock, this.bookLight);
    this.group.add(this.bookGroup);

    // Crimson Rift Portal (hidden until Stage 1)
    this.portalRing = new THREE.Mesh(
      new THREE.TorusGeometry(4.2, 0.32, 12, 36),
      new THREE.MeshBasicMaterial({ color: 0xff1e3c })
    );
    this.portalRing.position.set(o.x, o.y + 4.4, o.z - 5.2);
    this.portalRing.visible = false;
    this.group.add(this.portalRing);

    // HUGE 3D Demon (Blender devil_boss.glb with skeletal animations & wings!)
    this.devil = createDevilBossModel(this.models);
    this.devil.root.position.set(o.x, o.y, o.z - 4.8);
    this.devil.root.scale.setScalar(1.35);
    this.devil.root.visible = false;
    this.group.add(this.devil.root);

    // 50 Glowing Bible Pages ready to burst into the sky in Stage 3!
    const pageGeo = new THREE.PlaneGeometry(0.45, 0.62);
    const pageMat = new THREE.MeshBasicMaterial({ color: 0xffe994, side: THREE.DoubleSide });
    for (let i = 0; i < 50; i++) {
      const m = new THREE.Mesh(pageGeo, pageMat);
      m.position.copy(this.bookGroup.position);
      m.visible = false;
      const a = (i / 50) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
      const spd = 7 + Math.random() * 14;
      const up = 5 + Math.random() * 11;
      this.group.add(m);
      this.pages.push({
        mesh: m,
        vel: new THREE.Vector3(Math.cos(a) * spd, up, Math.sin(a) * spd),
        rotSpd: new THREE.Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6)
      });
    }
  }

  showStageUI(speaker, text, btnLabel) {
    if (this.ui.speaker) this.ui.speaker.textContent = speaker;
    if (this.ui.text) this.ui.text.textContent = text;
    if (this.ui.btnNext) this.ui.btnNext.textContent = btnLabel;
  }

  advance() {
    if (!this.active) return;
    if(this.stage===4 && this.timer<2.6)return;
    this.stage += 1;
    this.timer = 0;

    if (this.stage === 1) {
      // Huge Demon teleports in!
      this.portalRing.visible = true;
      this.devil.root.visible = true;
      sound.playBossRoar();
      this.showStageUI(
        'Дьявол · Владыка Пепла',
        '«Твой труд длится годами, наивный переписчик… Зачем мучить себя? Я помогу тебе дописать твою Книгу за ОДНО МГНОВЕНИЕ! Просто прими искру моей силы — и перо само закончит Библию!»',
        'Поверить и принять помощь Демона 🔥'
      );
    } else if (this.stage === 2) {
      // Demon helps finish the book -> golden-fire burst!
      this.hero.playAnim('Spellcast_Raise', 0.1, true);
      this.bookLight.intensity = 12;
      this.bookLight.color.setHex(0xff7722);
      sound.playArchangelWing();
      this.showStageUI(
        '✨ КНИГА ДОПИСАНА… НО ЭТО ЛОВУШКА!',
        'Последняя строка вспыхивает ослепительным огнём! Твоя рука обгорает чёрным пламенем, а по камню бегут трещины. Огромный Демон хохочет: «Ха-ха-ха!! Книга готова… и теперь я РАЗОРВУ её и твою душу!»',
        '«Нет! Остановись!!» 😱'
      );
    } else if (this.stage === 3) {
      // Demon TEARS the Bible into 50 tiny pieces and scatters them across the universe!
      this.bookGroup.visible = false;
      this.pages.forEach((p) => { p.mesh.visible = true; });
      sound.playRiftBurst();
      sound.playBossRoar();
      this.showStageUI(
        '📜 БИБЛИЯ РАЗОРВАНА НА 50 ЧАСТЕЙ!',
        'Демон разрывает Библию в клочья — 50 сияющих листов разлетаются по всем континентам, подземельям и мирам! «Кровь Архангела спасла половину твоей души… Попробуй теперь найти ВСЕ 50 частей во вселенной!»',
        '[7] Высвободить силу Архангела'
      );
    } else if(this.stage===4){
      this.blast.visible=true;
      this.hero.wingsGroup.visible=true;
      this.hero.playAnim('Spellcast_Raise',.05,true);
      this.bookLight.intensity=80;
      sound.playArchangelWing();
      this.ui.btnNext.disabled=true;
      this.showStageUI('Крыло Архангела','Золотая волна отбрасывает Дьявола. Свод храма не выдерживает удара.','Храм рушится…');
    } else {
      this.finish();
    }
  }

  update(dt, elapsed) {
    if (!this.active) return;
    this.timer += dt;
    const o = this.origin;

    if (this.bookGroup?.visible) {
      this.bookGroup.position.y = o.y + 1.55 + Math.sin(elapsed * 2.4) * 0.08 + (this.stage === 2 ? 0.65 : 0);
      this.bookGroup.rotation.y = this.stage === 2 ? elapsed * 2.5 : Math.sin(elapsed) * 0.12;
    }
    if (this.portalRing?.visible) {
      this.portalRing.rotation.z = elapsed * 2.4;
    }
    if (this.devil?.root.visible) {
      if (this.devil.mixer) this.devil.mixer.update(dt);
      if (this.devil.animateDragon) this.devil.animateDragon(elapsed);
    }

    // Animate 50 torn pages flying outward across the universe!
    if (this.stage === 3) {
      for (const p of this.pages) {
        p.mesh.position.addScaledVector(p.vel, dt);
        p.mesh.rotation.x += p.rotSpd.x * dt;
        p.mesh.rotation.y += p.rotSpd.y * dt;
        p.mesh.rotation.z += p.rotSpd.z * dt;
      }
    }

    if(this.stage===4){
      const t=this.timer;
      this.camera.position.set(4,o.y+5,9);
      this.camera.lookAt(0,o.y+2,0);
      this.blast.scale.setScalar(.3+t*10);
      this.blast.visible=t<1.6;
      this.devil.root.position.z=-4.8-Math.max(0,t-.35)*13;
      this.portalRing.scale.setScalar(Math.max(.01,1-t*.7));
      this.pillars.forEach((v,i)=>{
        const f=Math.max(0,t-.5-(i%3)*.18);
        v.rotation.x=-Math.min(1.54,f*f*1.6);
        v.position.y=o.y-Math.min(6,f*f*.55);
      });
      if(t>=2.6 && this.ui.btnNext.disabled){
        this.hero.wingsGroup.visible=false;
        this.ui.btnNext.disabled=false;
        this.showStageUI('Последняя искра','Крылья гаснут. Ты слышишь крик послушника под обломками. Вдали уже идут слуги Пепла.','Открыть глаза у избы');
      }
    }
    // Smooth cinematic camera choreography per stage
    if (this.stage === 0) {
      this.camera.position.lerp(new THREE.Vector3(o.x + 3.8, o.y + 3.2, o.z + 5.8), Math.min(1, dt * 3));
      this.camera.lookAt(o.x, o.y + 1.6, o.z + 1.2);
    } else if (this.stage === 1) {
      this.camera.position.lerp(new THREE.Vector3(o.x + 6.5, o.y + 4.8, o.z + 7.5), Math.min(1, dt * 3));
      this.camera.lookAt(o.x, o.y + 3.8, o.z - 2.5);
    } else if (this.stage === 2) {
      this.camera.position.lerp(new THREE.Vector3(o.x - 5.2, o.y + 3.8, o.z + 6.2), Math.min(1, dt * 3));
      this.camera.lookAt(o.x, o.y + 2.4, o.z + 0.5);
    } else if (this.stage === 3) {
      this.camera.position.lerp(new THREE.Vector3(o.x, o.y + 10.5, o.z + 15.5), Math.min(1, dt * 2.2));
      this.camera.lookAt(o.x, o.y + 6.5, o.z - 2.0);
    }
  }

  finish() {
    if (!this.active) return;
    this.active = false;
    this.ui.btnNext.disabled=false;
    this.hero.wingsGroup.visible=false;
    this.scene.remove(this.group);
    this.ui.overlay?.classList.add('hidden');
    if (this.savedHeroPos) {
      this.hero.root.position.copy(this.savedHeroPos);
      this.hero.root.rotation.y = this.savedHeroRot;
    }
    if (this.onComplete) this.onComplete();
  }
}
