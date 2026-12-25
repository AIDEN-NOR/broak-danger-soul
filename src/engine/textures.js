import * as THREE from 'three';

// Painterly WoW / Aion hand-crafted canvas textures + bump maps + atmospheric sprites
function makeCanvasTexture(size, drawFn, repeatX = 1, repeatY = 1, isColor = true) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createStylizedTextures() {
  // 1. Lush Hand-Painted Slavic Meadow Grass (WoW Grizzly Hills / Elwynn vibe)
  const grass = makeCanvasTexture(512, (ctx, s) => {
    ctx.fillStyle = '#2d4b26';
    ctx.fillRect(0, 0, s, s);
    // Broad painterly patches
    const patches = ['#243e1f', '#35582c', '#426b32', '#4c7335', '#294524', '#5c6a32'];
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = patches[Math.floor(Math.random() * patches.length)];
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.ellipse(
        Math.random() * s,
        Math.random() * s,
        6 + Math.random() * 24,
        4 + Math.random() * 14,
        Math.random() * Math.PI,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    // Crisp painterly blade strokes & wildflowers
    ctx.globalAlpha = 0.72;
    for (let i = 0; i < 650; i++) {
      const x = Math.random() * s;
      const y = Math.random() * s;
      ctx.strokeStyle = Math.random() > 0.16 ? '#5e8844' : '#d6b44c';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (Math.random() - 0.5) * 9, y - 5 - Math.random() * 11);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }, 1, 1, true);

  // 2. Warm Earthy Forest Trail Dirt (with pebbles & fallen autumn pine needles)
  const dirt = makeCanvasTexture(512, (ctx, s) => {
    ctx.fillStyle = '#624830';
    ctx.fillRect(0, 0, s, s);
    const tones = ['#503924', '#74563a', '#856544', '#46321f', '#6b4f34'];
    for (let i = 0; i < 800; i++) {
      ctx.fillStyle = tones[Math.floor(Math.random() * tones.length)];
      ctx.globalAlpha = 0.42;
      ctx.beginPath();
      ctx.arc(Math.random() * s, Math.random() * s, 4 + Math.random() * 18, 0, Math.PI * 2);
      ctx.fill();
    }
    // Stylized pebbles
    ctx.globalAlpha = 0.75;
    for (let i = 0; i < 160; i++) {
      const x = Math.random() * s;
      const y = Math.random() * s;
      ctx.fillStyle = Math.random() > 0.5 ? '#8f8375' : '#4a3d33';
      ctx.beginPath();
      ctx.ellipse(x, y, 2 + Math.random() * 5, 1.5 + Math.random() * 3.5, Math.random() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }, 1, 1, true);

  // 3. Ancient Mossy Slavic Flagstone (Shrine & Boss Sanctuary)
  const stone = makeCanvasTexture(512, (ctx, s) => {
    ctx.fillStyle = '#2e313a';
    ctx.fillRect(0, 0, s, s);
    const step = 64;
    for (let y = 0; y < s; y += step) {
      const shift = ((y / step) % 2) * 32;
      for (let x = -step; x < s + step; x += step) {
        const v = 72 + Math.floor(Math.random() * 28);
        ctx.fillStyle = `rgb(${v}, ${v + 4}, ${v + 12})`;
        ctx.fillRect(x + shift + 3, y + 3, step - 6, step - 6);
        // Hand-painted highlight bevel
        ctx.strokeStyle = 'rgba(180, 195, 220, 0.22)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + shift + 5, y + 5, step - 10, step - 10);
      }
    }
    // Moss in cracks
    for (let i = 0; i < 180; i++) {
      ctx.fillStyle = 'rgba(62, 108, 48, 0.35)';
      ctx.beginPath();
      ctx.arc(Math.random() * s, Math.random() * s, 5 + Math.random() * 16, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 1, 1, true);

  // 4. Charred Rift Ash (Dark glowing cracks around the Rift & Boss Arena center)
  const ash = makeCanvasTexture(512, (ctx, s) => {
    ctx.fillStyle = '#22181c';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 450; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? '#2e2026' : '#171014';
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.arc(Math.random() * s, Math.random() * s, 5 + Math.random() * 18, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 0.85;
    ctx.strokeStyle = '#d9481c';
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 28; i++) {
      ctx.beginPath();
      let x = Math.random() * s;
      let y = Math.random() * s;
      ctx.moveTo(x, y);
      for (let k = 0; k < 5; k++) {
        x += (Math.random() - 0.5) * 44;
        y += (Math.random() - 0.5) * 44;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }, 1, 1, true);

  // 5. Soft Radial Cloud / Smoke / Mist Sprite Texture
  const softCloud = makeCanvasTexture(256, (ctx, s) => {
    ctx.clearRect(0, 0, s, s);
    const drawPuff = (cx, cy, r, alpha) => {
      const g = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
      g.addColorStop(0, `rgba(255,255,255,${alpha})`);
      g.addColorStop(0.55, `rgba(255,255,255,${alpha * 0.45})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    };
    drawPuff(s * 0.5, s * 0.5, s * 0.38, 0.8);
    drawPuff(s * 0.34, s * 0.56, s * 0.28, 0.65);
    drawPuff(s * 0.66, s * 0.55, s * 0.28, 0.65);
    drawPuff(s * 0.48, s * 0.38, s * 0.24, 0.55);
  }, 1, 1, true);
  softCloud.wrapS = THREE.ClampToEdgeWrapping;
  softCloud.wrapT = THREE.ClampToEdgeWrapping;

  // 6. Soft Glow Particle Texture (for embers, fireflies, sun halo)
  const glowDot = makeCanvasTexture(128, (ctx, s) => {
    const g = ctx.createRadialGradient(s / 2, s / 2, 2, s / 2, s / 2, s / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,220,160,0.65)');
    g.addColorStop(1, 'rgba(255,150,50,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  }, 1, 1, true);
  glowDot.wrapS = THREE.ClampToEdgeWrapping;
  glowDot.wrapT = THREE.ClampToEdgeWrapping;

  return { grass, dirt, stone, ash, softCloud, glowDot };
}
