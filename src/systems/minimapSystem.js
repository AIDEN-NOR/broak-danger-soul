import {regionAt,dungeonLock} from '../game/journey.js';
import {CONTINENTS} from '../data/continents.js';
import {getTerrainHeight} from '../world/worldBuilder.js';
const TRAIL_MS = 14000;
const MAX_SAMPLES = 96;
const JUMP_METRES = 35;
export class MinimapSystem {
  constructor(game) {
    this.game = game;
    this.radiusPx = 76;
    this.worldRange = 135; // meters visible from center to rim
    this.trail = [];
    this.trailDungeon = null;
    this.canvas = null;
    this.ctx = null;
    this.terrainCache = null;
    this.cacheCenter = { x: 1e9, z: 1e9 };
    this.mount();
  }

  refreshTerrainCache(px, pz, inHell, inSky) {
    if (!this.terrainCache) {
      this.terrainCache = document.createElement('canvas');
      this.terrainCache.width = 74;
      this.terrainCache.height = 74;
    }
    const c = this.terrainCache;
    const tctx = c.getContext('2d');
    const S = c.width;
    const img = tctx.createImageData(S, S);
    const data = img.data;
    const span = this.worldRange * 2;
    const half = S / 2;
    for (let gy = 0; gy < S; gy++) {
      for (let gx = 0; gx < S; gx++) {
        const wx = px + ((gx - half) / half) * this.worldRange;
        const wz = pz + ((gy - half) / half) * this.worldRange;
        const h = getTerrainHeight(wx, wz);
        let r, g, b;
        if (inSky) {
          if (h > 40) { r = 228; g = 218; b = 186; }
          else { r = 48; g = 92; b = 148; }
        } else if (h < -1.85) {
          // Flyff-style crisp sky-blue inland lake & ocean water
          const deep = Math.min(1, Math.max(0, (-1.85 - h) / 4.2));
          r = Math.round(92 - deep * 44);
          g = Math.round(176 - deep * 56);
          b = Math.round(224 - deep * 42);
        } else if (inHell) {
          const elev = Math.min(1, Math.max(0, h / 12));
          r = Math.round(86 + elev * 48);
          g = Math.round(34 + elev * 18);
          b = Math.round(38 + elev * 16);
        } else if (wx < -420) {
          // Ice Kingdom
          const elev = Math.min(1, Math.max(0, h / 12));
          r = Math.round(168 + elev * 52);
          g = Math.round(202 + elev * 38);
          b = Math.round(224 + elev * 24);
        } else if (wx > 420) {
          // Golden Empire
          const elev = Math.min(1, Math.max(0, h / 12));
          r = Math.round(196 + elev * 24);
          g = Math.round(158 + elev * 22);
          b = Math.round(88 + elev * 18);
        } else {
          // Flyff-style painted green valleys + ochre/brown hills + dark ridges
          if (h < 1.2) {
            r = 104; g = 146; b = 74;
          } else if (h < 4.8) {
            const t = (h - 1.2) / 3.6;
            r = Math.round(104 + t * 62);
            g = Math.round(146 - t * 18);
            b = Math.round(74 - t * 8);
          } else {
            const t = Math.min(1, (h - 4.8) / 8.0);
            r = Math.round(166 - t * 44);
            g = Math.round(128 - t * 40);
            b = Math.round(66 - t * 22);
          }
        }
        const idx = (gy * S + gx) * 4;
        data[idx] = r; data[idx + 1] = g; data[idx + 2] = b; data[idx + 3] = 255;
      }
    }
    tctx.putImageData(img, 0, 0);
    this.cacheCenter.x = px;
    this.cacheCenter.z = pz;
  }

  mount() {
    if (document.getElementById('minimap-wrap')) return;
    const style = document.createElement('style');
    style.id = 'v028-minimap-css';
    style.textContent = `
      .minimap-modern { display: none !important; }
      #minimap-wrap {
        position: fixed; top: 14px; right: 14px; z-index: 42;
        width: 158px; height: 158px; border-radius: 50%;
        background: radial-gradient(circle, rgba(16, 22, 34, 0.92), rgba(8, 10, 18, 0.96));
        border: 2.5px solid rgba(255, 206, 102, 0.72);
        box-shadow: 0 8px 26px rgba(0, 0, 0, 0.65), inset 0 0 18px rgba(0,0,0,0.8);
        display: flex; align-items: center; justify-content: center;
        pointer-events: none;
      }
      #v028-minimap-canvas { width: 148px; height: 148px; border-radius: 50%; }
      #minimap-zone-lbl {
        position: absolute; bottom: -20px; left: 50%; transform: translateX(-50%);
        background: rgba(10, 12, 20, 0.85); border: 1px solid rgba(255,206,102,0.4);
        color: #ffe3a3; font-size: 10.5px; font-weight: 700; padding: 2px 9px;
        border-radius: 99px; white-space: nowrap; font-family: system-ui, sans-serif;
      }
    `;
    document.head.appendChild(style);

    const wrap = document.createElement('div');
    wrap.id = 'minimap-wrap';
    wrap.innerHTML = `
      <canvas id="v028-minimap-canvas" width="148" height="148"></canvas>
      <div id="minimap-zone-lbl">Старинная Русь</div>
    `;
    document.body.appendChild(wrap);
    this.canvas = document.getElementById('v028-minimap-canvas');
    this.ctx = this.canvas.getContext('2d');
  }

  sampleTrail(x, z, now) {
    const trail = this.trail;
    const dungeon = this.game.activeDungeon;
    let last = trail[trail.length - 1];
    if (this.trailDungeon !== dungeon || (last && Math.hypot(x-last.x, z-last.z) > JUMP_METRES)) {
      trail.length = 0;
    }
    this.trailDungeon = dungeon;
    while (trail.length && now - trail[0].time >= TRAIL_MS) trail.shift();
    last = trail[trail.length - 1];
    if (!last || (now-last.time >= 100 && Math.hypot(x-last.x, z-last.z) >= 1)) {
      if (trail.length === MAX_SAMPLES) trail.shift();
      trail.push({x, z, time: now});
    }
  }

  update(now = performance.now()) {
    const wrap = document.getElementById('minimap-wrap');
    if (wrap) wrap.style.display = this.game.started ? 'flex' : 'none';
    if (!this.ctx || !this.game.player?.pos || !this.game.started) {
      this.trail.length = 0;
      return;
    }
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;
    const cx = W / 2;
    const cy = H / 2;
    const R = W / 2 - 4;
    const px = this.game.player.pos.x;
    const pz = this.game.player.pos.z;
    this.sampleTrail(px, pz, now);

    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.clip();

    // Flyff-style painted terrain Navigator (green valleys, brown ridges, blue lake/coast)
    const inHell = (!this.game.activeDungeon && pz < -560) || Boolean(this.game.activeDungeon?.def?.isDevilDungeon);
    const inSky = Boolean(this.game.player.pos.y > 40);
    if (this.game.activeDungeon) {
      const bgGrad = ctx.createRadialGradient(cx, cy, 8, cx, cy, R);
      bgGrad.addColorStop(0, inHell ? '#3a100c' : '#241e30');
      bgGrad.addColorStop(1, '#100c18');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);
    } else {
      if (Math.hypot(px - this.cacheCenter.x, pz - this.cacheCenter.z) > 14 || !this.terrainCache) {
        this.refreshTerrainCache(px, pz, inHell, inSky);
      }
      ctx.imageSmoothingEnabled = true;
      const offX = (this.cacheCenter.x - px) * (R / this.worldRange);
      const offY = (this.cacheCenter.z - pz) * (R / this.worldRange);
      ctx.drawImage(this.terrainCache, cx - R + offX, cy - R + offY, R * 2, R * 2);
      // Soft dark edge vignette so icons pop cleanly
      const vig = ctx.createRadialGradient(cx, cy, R * 0.62, cx, cy, R);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(10,12,18,0.42)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);
    }

    // Subtle radar rings
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    for (const frac of [0.35, 0.7]) {
      ctx.beginPath();
      ctx.arc(cx, cy, R * frac, 0, Math.PI * 2);
      ctx.stroke();
    }

    const scale = R / this.worldRange;
    // Project the world-space trail without rim clamping; the circular clip trims it.
    ctx.save();
    ctx.strokeStyle = '#dfc18b';
    ctx.lineWidth = 1.5;
    for (let i = 1; i < this.trail.length; i++) {
      const a = this.trail[i-1], b = this.trail[i];
      ctx.globalAlpha = 0.65 * (1 - (now-a.time) / TRAIL_MS);
      ctx.beginPath();
      ctx.moveTo(cx + (a.x-px)*scale, cy + (a.z-pz)*scale);
      ctx.lineTo(cx + (b.x-px)*scale, cy + (b.z-pz)*scale);
      ctx.stroke();
    }
    ctx.restore();
    const toScreen = (wx, wz) => {
      const dx = (wx - px) * scale;
      const dz = (wz - pz) * scale;
      const dist = Math.hypot(dx, dz);
      if (dist > R - 5) {
        return { x: cx + (dx / dist) * (R - 5), y: cy + (dz / dist) * (R - 5), clamped: true };
      }
      return { x: cx + dx, y: cy + dz, clamped: false };
    };

    // 1. Gatherable resource nodes (small green dots)
    const nodes = this.game.gatherableSystem?.nodes || [];
    for (const n of nodes) {
      if (!n.available) continue;
      const pt = toScreen(n.x, n.z);
      if (pt.clamped) continue;
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Dungeon Portals (purple squares)
    for (const d of this.game.world?.dungeonPortals || []) {
      if (this.game.activeDungeon || dungeonLock(d,this.game.progress)) continue;
      const pos = d.pos || d.mesh?.position;
      if (!pos) continue;
      const pt = toScreen(pos.x, pos.z);
      if (pt.clamped) continue;
      ctx.fillStyle = '#c084fc';
      ctx.fillRect(pt.x - 3, pt.y - 3, 6, 6);
    }

    // 3. Enemies & Bosses / Dragons
    for (const e of this.game.enemies || []) {
      if (!e.alive || !e.pos) continue;
      const pt = toScreen(e.pos.x, e.pos.z);
      if (pt.clamped || e.untouchable) continue;
      if (e.isDragon || e.isBoss) {
        ctx.fillStyle = e.isDragon ? '#fb923c' : '#f43f5e';
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y - 5);
        ctx.lineTo(pt.x + 5, pt.y);
        ctx.lineTo(pt.x, pt.y + 5);
        ctx.lineTo(pt.x - 5, pt.y);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 4. Key NPCs (gold dots)
    const npcList = [
      this.game.hermit, this.game.king, this.game.blacksmith, this.game.seraphim,
      this.game.askeladd, this.game.scientist, this.game.savvaMerchant
    ].filter(Boolean);
    for (const npc of npcList) {
      if (this.game.activeDungeon || !npc.root?.visible) continue;
      const pos = npc.root?.position;
      if (!pos) continue;
      const pt = toScreen(pos.x, pos.z);
      if (pt.clamped) continue;
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }

    const goal=this.game.routeTarget;
    if (goal && !this.game.activeDungeon) {
      const pt=toScreen(goal.x,goal.z);
      ctx.strokeStyle='#6bffed';
      ctx.lineWidth=2;
      if (pt.clamped) {
        const dx = goal.x-px, dz = goal.z-pz;
        const dist = Math.hypot(dx, dz), ux = dx/dist, uz = dz/dist;
        ctx.save();
        ctx.translate(cx + ux*(R-14), cy + uz*(R-14));
        ctx.rotate(Math.atan2(dz, dx));
        ctx.fillStyle = '#6bffed';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-8, -4);
        ctx.lineTo(-8, 4);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        ctx.font = 'bold 9px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#a4fff3';
        ctx.fillText(`${Math.round(dist)} м`, cx + ux*(R-38), cy + uz*(R-38)+3);
      } else {
        ctx.beginPath();
        ctx.arc(pt.x,pt.y,6,0,Math.PI*2);
        ctx.stroke();
      }
    }
    // 5. Player directional arrow at center
    const yaw = this.game.player.yaw ?? 0;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.PI-yaw);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(5, 6);
    ctx.lineTo(0, 3);
    ctx.lineTo(-5, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.restore();

    // Etched brass graduations, leaving gaps for the cardinal letters.
    ctx.strokeStyle = 'rgba(207, 169, 99, 0.65)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    for (let i = 0; i < 48; i++) {
      if (i % 12 === 0) continue;
      const angle = i * Math.PI / 24, x = Math.cos(angle), y = Math.sin(angle);
      const inner = R - (i % 3 === 0 ? 5 : 2);
      ctx.moveTo(cx + x*inner, cy + y*inner);
      ctx.lineTo(cx + x*R, cy + y*R);
    }
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 228, 148, 0.9)';
    ctx.font = 'bold 9px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('С', cx, 11);
    ctx.fillText('Ю', cx, H - 3);
    ctx.fillText('З', 8, cy + 3);
    ctx.fillText('В', W - 8, cy + 3);

    const lbl = document.getElementById('minimap-zone-lbl');
    if (lbl) {
      const region=CONTINENTS[regionAt(px,pz)];
      lbl.textContent=this.game.activeDungeon?.def.shortName || region?.name.split('·').pop().trim() || 'В пути';
    }
  }
}
