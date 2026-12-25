import * as THREE from 'three';

// Stylized painterly procedural textures (WoW / Aion aesthetic)
function makeCanvasTexture(size, drawFn, repeatX = 1, repeatY = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createStylizedTextures() {
  // Lush painterly Slavic forest grass with subtle moss & autumn leaves
  const grass = makeCanvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#334d2c';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 650; i++) {
      const x = Math.random() * s;
      const y = Math.random() * s;
      const r = 2 + Math.random() * 10;
      const palette = ['#2a4224', '#3d5c32', '#4a6b38', '#25391f', '#5a6332'];
      ctx.fillStyle = palette[Math.floor(Math.random() * palette.length)];
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Painterly grass blades & tiny golden blossoms
    ctx.globalAlpha = 0.7;
    for (let i = 0; i < 240; i++) {
      const x = Math.random() * s;
      const y = Math.random() * s;
      ctx.strokeStyle = Math.random() > 0.2 ? '#597d42' : '#c9a64b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (Math.random() - 0.5) * 6, y - 4 - Math.random() * 7);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }, 26, 26);

  // Ancient carved mossy stone (for shrine & boss arena)
  const stone = makeCanvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#50535c';
    ctx.fillRect(0, 0, s, s);
    // Stone blocks
    ctx.strokeStyle = '#2d3038';
    ctx.lineWidth = 3;
    for (let y = 0; y < s; y += 32) {
      const offset = (y / 32) % 2 === 0 ? 0 : 32;
      for (let x = -32; x < s; x += 64) {
        const shade = 70 + Math.floor(Math.random() * 26);
        ctx.fillStyle = `rgb(${shade}, ${shade + 2}, ${shade + 8})`;
        ctx.fillRect(x + offset, y, 64, 32);
        ctx.strokeRect(x + offset, y, 64, 32);
      }
    }
    // Moss patches
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = 'rgba(65, 98, 52, 0.35)';
      ctx.beginPath();
      ctx.arc(Math.random() * s, Math.random() * s, 4 + Math.random() * 12, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 4, 4);

  // Wooden log texture (for Hermit's Slavic izba)
  const wood = makeCanvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#634329';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 24) {
      const g = ctx.createLinearGradient(0, y, 0, y + 24);
      g.addColorStop(0, '#472d19');
      g.addColorStop(0.45, '#7a5434');
      g.addColorStop(1, '#3b2414');
      ctx.fillStyle = g;
      ctx.fillRect(0, y, s, 24);
    }
    ctx.strokeStyle = 'rgba(30, 16, 8, 0.35)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 70; i++) {
      const y = Math.random() * s;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(s, y + (Math.random() - 0.5) * 6);
      ctx.stroke();
    }
  }, 2, 2);

  // Pine bark
  const bark = makeCanvasTexture(128, (ctx, s) => {
    ctx.fillStyle = '#473121';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 80; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? '#362216' : '#5e402b';
      ctx.fillRect(Math.random() * s, Math.random() * s, 4 + Math.random() * 6, 18 + Math.random() * 28);
    }
  }, 1, 2);

  // Glowing charred lava skin (for hero's burned hand & boss accents)
  const charred = makeCanvasTexture(128, (ctx, s) => {
    ctx.fillStyle = '#1b1111';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = '#ff5a1f';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 24; i++) {
      ctx.beginPath();
      let x = Math.random() * s;
      let y = Math.random() * s;
      ctx.moveTo(x, y);
      for (let k = 0; k < 4; k++) {
        x += (Math.random() - 0.5) * 32;
        y += (Math.random() - 0.5) * 32;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }, 1, 1);

  return { grass, stone, wood, bark, charred };
}
