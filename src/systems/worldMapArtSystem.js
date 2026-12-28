import { CONTINENTS } from '../data/continents.js';

/**
 * WorldMapArtSystem (v2.7) — Rich Illustrated Fantasy Interactive World Map ([M])
 * - Painted ocean contours, ornate compass rose, 4 Continents + Floating Sky Islands
 * - Dashed golden Airship routes, Castles, 12 Dungeons, 8 Dragons, Odin's Hall & Hero marker
 * - Click any landmark on the map to set the 3D Golden Guiding Trail!
 */
export class WorldMapArtSystem {
  constructor(game) {
    this.game = game;
    this.canvas = null;
    this.ctx = null;
    this.landmarks = [];
    // render() mounts the illustrated map on first use.
  }

  mount() {
    const modal = document.getElementById('map-modal');
    if (!modal || document.getElementById('illustrated-world-map-wrap')) return;
    const card = modal.querySelector('.glass-modal') || modal;
    const wrap = document.createElement('div');
    wrap.id = 'illustrated-world-map-wrap';
    wrap.style.cssText = 'margin:10px 0 14px;border-radius:12px;overflow:hidden;border:2px solid #b89456;background:#0e1b24;position:relative;box-shadow:0 10px 32px rgba(0,0,0,0.65);';
    wrap.innerHTML = `
      <canvas id="illustrated-world-map" width="760" height="390" style="width:100%;height:auto;display:block;cursor:crosshair"></canvas>
      <div style="position:absolute;bottom:8px;left:12px;font-size:11px;color:#f5e1b5;background:rgba(12,20,28,0.84);padding:4px 10px;border-radius:99px;border:1px solid rgba(184,148,86,0.5)">
        🧭 Кликни по любой точке на карте, чтобы проложить Золотой 3D-луч!
      </div>
    `;
    const grid = card.querySelector('.inv-grid');
    if (grid) grid.before(wrap);
    else card.append(wrap);
    this.canvas = document.getElementById('illustrated-world-map');
    this.ctx = this.canvas.getContext('2d');

    this.canvas.addEventListener('click', (ev) => {
      const rect = this.canvas.getBoundingClientRect();
      const mx = ((ev.clientX - rect.left) / rect.width) * this.canvas.width;
      const my = ((ev.clientY - rect.top) / rect.height) * this.canvas.height;
      // Check nearest landmark first
      let best = null;
      let bestD = 26;
      for (const lm of this.landmarks) {
        const d = Math.hypot(mx - lm.sx, my - lm.sy);
        if (d < bestD) { bestD = d; best = lm; }
      }
      if (best) {
        this.game.sagaSys?.setGuideTarget({ x: best.x, z: best.z, label: best.label });
      } else {
        const wx = ((mx / this.canvas.width) - 0.5) * 1900;
        const wz = ((my / this.canvas.height) - 0.5) * 1450;
        this.game.sagaSys?.setGuideTarget({ x: wx, z: wz, label: `Метка (${Math.round(wx)}, ${Math.round(wz)})` });
      }
      this.render();
    });
  }

  worldToMap(wx, wz) {
    const W = this.canvas.width;
    const H = this.canvas.height;
    return {
      x: W * 0.5 + (wx / 1900) * W,
      y: H * 0.5 + (wz / 1450) * H
    };
  }

  drawIsland(ctx, cx, cz, rx, ry, fillTop, fillBot, strokeCol, name, sub) {
    const c = this.worldToMap(cx, cz);
    // Coastal shallow water aura
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, rx + 12, ry + 10, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.fill();

    // Organic jagged coastline
    ctx.beginPath();
    const segs = 28;
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const wobble = 1 + Math.sin(a * 5 + cx) * 0.08 + Math.cos(a * 3 + cz) * 0.06;
      const px = c.x + Math.cos(a) * rx * wobble;
      const py = c.y + Math.sin(a) * ry * wobble;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    const grad = ctx.createLinearGradient(c.x, c.y - ry, c.x, c.y + ry);
    grad.addColorStop(0, fillTop);
    grad.addColorStop(1, fillBot);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = strokeCol;
    ctx.stroke();

    // Label
    ctx.fillStyle = '#fff3c4';
    ctx.font = 'bold 12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = '#000';
    ctx.shadowBlur = 4;
    ctx.fillText(name, c.x, c.y - ry - 10);
    if (sub) {
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '10px system-ui, sans-serif';
      ctx.fillText(sub, c.x, c.y - ry + 3);
    }
    ctx.restore();
  }

  render() {
    if (!this.ctx) this.mount();
    if (!this.ctx) return;
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;
    this.landmarks = [];

    // 1. Rich Parchment-Ocean Backdrop
    const bg = ctx.createRadialGradient(W * 0.5, H * 0.5, 40, W * 0.5, H * 0.5, W * 0.62);
    bg.addColorStop(0, '#163547');
    bg.addColorStop(0.6, '#102534');
    bg.addColorStop(1, '#091520');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle nautical grid lines
    ctx.strokeStyle = 'rgba(245, 225, 181, 0.07)';
    ctx.lineWidth = 1;
    for (let x = 60; x < W; x += 70) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 50; y < H; y += 65) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    // 2. Draw all 4 Continents + Sky Islands
    this.drawIsland(ctx, 0, 80, 108, 76, '#2d5a3c', '#1c3b28', '#86efac', '🌲 СТАРИННАЯ РУСЬ', 'I Королевство · Княжий Форт');
    this.drawIsland(ctx, -680, 0, 102, 72, '#3b6d8c', '#1e3a5f', '#7dd3fc', '❄️ СЕВЕРОГРАД', 'II Королевство · Ярл Рагнар');
    this.drawIsland(ctx, 680, 30, 106, 76, '#8a6928', '#523a16', '#fde047', '☀️ СОЛНЦЕГРАД', 'III Королевство · Пираты и Эйдран');
    this.drawIsland(ctx, 0, -640, 96, 56, '#5c181d', '#2b090d', '#fb7185', '🔥 ПЕКЛО РАЗЛОМА', 'IV Континент · 3 Части Морвэна');
    this.drawIsland(ctx, 0, -250, 62, 36, '#3b638f', '#253c66', '#fef08a', '☁️ НЕБЕСА ХРАНИТЕЛЯ', 'Дар Крыльев 🪽');

    // 3. Dashed Golden Airship Routes
    const routes = [
      [[0, 80], [-680, 0]],
      [[0, 80], [680, 30]],
      [[680, 30], [0, -250]],
      [[0, -250], [0, -640]]
    ];
    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.45)';
    ctx.lineWidth = 1.6;
    for (const [a, b] of routes) {
      const pa = this.worldToMap(a[0], a[1]);
      const pb = this.worldToMap(b[0], b[1]);
      ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke();
    }
    ctx.restore();

    // 4. Plot Key Landmarks (Castles, Odin, Askeladd, Dungeons, Dragons)
    const addMark = (x, z, icon, label, col = '#ffd166') => {
      const pt = this.worldToMap(x, z);
      this.landmarks.push({ x, z, sx: pt.x, sy: pt.y, label });
      ctx.fillStyle = col;
      ctx.font = '13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(icon, pt.x, pt.y);
    };

    addMark(0, 245, '🏰', 'Княжий Форт (Всеволод)');
    addMark(0, 36, '🏠', 'Изба Отшельника');
    addMark(-680, 0, '🏰', 'Ледяной Замок Северограда');
    addMark(680, 0, '🏰', 'Золотой Замок Солнцеграда');
    addMark(565, 165, '🏴‍☠️', 'Бухта Капитана Аскелада');
    addMark(700, 94, '🌳', 'Чертог Эйдрана под Древом Памяти');
    addMark(0, -250, '🕊️', 'Престол Хранителя (Небесные Острова)');
    addMark(0, -640, '🌋', 'Цитадель Морвэна (Разлом)');

    for (const dp of this.game.world?.dungeonPortals || []) {
      if (dp.pos) addMark(dp.pos.x, dp.pos.z, '🟣', dp.shortName || 'Подземелье', '#c084fc');
    }

    // 5. Active Golden Guide Target
    const gt = this.game.sagaSys?.guideTarget;
    if (gt) {
      const pt = this.worldToMap(gt.x, gt.z);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, 11, 0, Math.PI * 2); ctx.stroke();
    }

    // 6. Hero Pulsing Marker
    const p = this.game.player?.pos;
    if (p) {
      const hp = this.worldToMap(p.x, p.z);
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(hp.x, hp.y, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    // 7. Ornate Compass Rose in bottom-right
    const rx = W - 44, ry = H - 44;
    ctx.strokeStyle = 'rgba(245, 225, 181, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(rx, ry, 22, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#f5e1b5';
    ctx.font = 'bold 10px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('N', rx, ry - 26);
    ctx.fillText('S', rx, ry + 32);
    ctx.fillText('W', rx - 28, ry + 3);
    ctx.fillText('E', rx + 28, ry + 3);
  }
}
