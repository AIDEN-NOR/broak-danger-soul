import * as THREE from 'three';
import { createAirshipMesh } from '../world/continentsBuilder.js';
import { sound } from '../engine/audio.js';

// Visual 3D Cinematic Cutscene: Construction & Maiden Launch of the Great Flying Ship "Фрегат Небес"!
export class ShipLaunchCutscene {
  constructor(scene, camera, anchorPos, onComplete) {
    this.scene = scene;
    this.camera = camera;
    this.anchorPos = anchorPos.clone();
    this.onComplete = onComplete;
    this.active = false;
    this.timer = 0;
    this.duration = 7.5;
    this.group = new THREE.Group();
    this.sparks = [];

    this.ui = {
      overlay: document.getElementById('cutscene-overlay'),
      speaker: document.getElementById('cutscene-speaker'),
      text: document.getElementById('cutscene-text'),
      btnNext: document.getElementById('btn-cutscene-next'),
      btnSkip: document.getElementById('btn-cutscene-skip')
    };
  }

  start() {
    this.active = true;
    this.timer = 0;
    this.group.clear();
    this.sparks = [];

    // Build the Grand Golden-Azure "Фрегат Небес" (1.6x scale flagship!)
    const flagship = createAirshipMesh(0xffd740);
    flagship.group.scale.setScalar(1.65);
    flagship.group.position.copy(this.anchorPos).add(new THREE.Vector3(0, 3.5, 0));

    // Add Golden Archangel Wings & Ethereal Core to the Flagship
    const wingMat = new THREE.MeshBasicMaterial({ color: 0xffe985, transparent: true, opacity: 0.78, side: THREE.DoubleSide });
    for (const sx of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 3.2), wingMat);
      wing.position.set(sx * 5.2, 5.8, 0.5);
      wing.rotation.z = sx * 0.25;
      flagship.group.add(wing);
    }
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.6, 1),
      new THREE.MeshBasicMaterial({ color: 0x7ce8ff })
    );
    core.position.set(0, 5.2, 4.8);
    flagship.group.add(core);
    this.flagship = flagship;
    this.group.add(flagship.group);

    // Celebratory golden sparks rising around the ship
    const sGeo = new THREE.OctahedronGeometry(0.32, 0);
    const sMat = new THREE.MeshBasicMaterial({ color: 0xffdf66 });
    for (let i = 0; i < 40; i++) {
      const m = new THREE.Mesh(sGeo, sMat);
      const a = Math.random() * Math.PI * 2;
      const r = 4 + Math.random() * 14;
      m.position.set(this.anchorPos.x + Math.cos(a) * r, this.anchorPos.y + 1 + Math.random() * 6, this.anchorPos.z + Math.sin(a) * r);
      this.group.add(m);
      this.sparks.push({ mesh: m, vy: 4 + Math.random() * 6 });
    }

    this.scene.add(this.group);
    sound.playQuestComplete();
    sound.playArchangelWing();

    this.ui.overlay?.classList.remove('hidden');
    if (this.ui.speaker) this.ui.speaker.textContent = '⛵✨ СПУСК В НЕБО · ВЕЛИКИЙ ЛЕТУЧИЙ КОРАБЛЬ «ФРЕГАТ НЕБЕС»';
    if (this.ui.text) {
      this.ui.text.textContent =
        'Учёный Архип запускает небесное ядро, команда Капитана Аскелада поднимает золотые паруса, а Император Святослав даёт сигнал к старту! «Фрегат Небес» взмывает над Солнцеградом — путь в Разлом (4-й Континент) и на Небесные Острова ОТКРЫТ!';
    }
    if (this.ui.btnNext) {
      this.ui.btnNext.textContent = 'В путь к Острову Морвэна! ⚔️';
      this._onNext = () => this.finish();
      this.ui.btnNext.addEventListener('click', this._onNext, { once: true });
    }
    if (this.ui.btnSkip) {
      this._onSkip = () => this.finish();
      this.ui.btnSkip.addEventListener('click', this._onSkip, { once: true });
    }
  }

  update(dt, elapsed) {
    if (!this.active) return;
    this.timer += dt;
    const t = Math.min(1, this.timer / this.duration);

    // Flagship rises majestically into the sky with spinning propeller
    this.flagship.group.position.y = this.anchorPos.y + 3.5 + t * 32;
    this.flagship.group.position.z = this.anchorPos.z - t * 24;
    this.flagship.propGroup.rotation.z = elapsed * 18;

    for (const s of this.sparks) {
      s.mesh.position.y += s.vy * dt;
      s.mesh.rotation.y += dt * 4;
    }

    // Sweeping cinematic orbit camera around the ascending flagship
    const ang = t * 1.45 - 0.5;
    const fp = this.flagship.group.position;
    this.camera.position.lerp(
      new THREE.Vector3(fp.x + Math.cos(ang) * 28, fp.y + 10, fp.z + Math.sin(ang) * 28),
      Math.min(1, dt * 3.5)
    );
    this.camera.lookAt(fp.x, fp.y + 4, fp.z);

    if (this.timer >= this.duration + 2.5) {
      this.finish();
    }
  }

  finish() {
    if (!this.active) return;
    this.active = false;
    this.scene.remove(this.group);
    this.ui.overlay?.classList.add('hidden');
    if (this.onComplete) this.onComplete();
  }
}
