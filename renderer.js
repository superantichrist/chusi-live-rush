import { IDOLS, IDOL_IDS, ITEM_TYPES, HAZARD_TYPES, RIVAL_TEAMS, AFFINITIES } from './data.js';
import { STAGE_W, STAGE_H, PLAYER_Y, DD_COLORS, NEKA_LANES, laneFromX } from './engine.js';

function drawHeart(ctx, x, y, size, color, stroke = null) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  const s = size;
  ctx.moveTo(0, s * 0.35);
  ctx.bezierCurveTo(-s * 0.95, -s * 0.35, -s * 0.55, -s * 1.05, 0, -s * 0.45);
  ctx.bezierCurveTo(s * 0.55, -s * 1.05, s * 0.95, -s * 0.35, 0, s * 0.35);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  ctx.restore();
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export class StageRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sprites = {};
    this.particles = [];
    this.time = 0;
    this.loadSprites();
  }

  loadSprites() {
    for (const id of IDOL_IDS) {
      const img = new Image();
      img.decoding = 'async';
      img.src = IDOLS[id].sprite;
      this.sprites[id] = img;
    }
  }

  spawnBurst(x, y, color, count = 12, kind = 'spark') {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const spd = 65 + Math.random() * 160;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 30,
        color,
        size: kind === 'heart' ? 6 + Math.random() * 5 : 3 + Math.random() * 4,
        kind,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.75
      });
    }
    if (this.particles.length > 140) this.particles.splice(0, this.particles.length - 140);
  }

  onEvent(event, state) {
    if (!event) return;
    const py = state.playerY ?? PLAYER_Y;
    if (event.type === 'otaku_satisfied') {
      this.spawnBurst(event.x, event.y, event.perfect ? '#4de1d6' : '#ffd83b', event.perfect ? 16 : 10, 'heart');
    } else if (event.type === 'item') {
      this.spawnBurst(state.playerX, py - 12, event.item?.color || '#ffd83b', 12, 'spark');
    } else if (event.type === 'uo_burst') {
      this.spawnBurst(state.playerX, py, '#ff7b00', 28, 'spark');
    } else if (event.type === 'fever') {
      this.spawnBurst(state.playerX, py, '#ff6ba9', 26, 'heart');
    } else if (event.type === 'idol_join') {
      const idol = IDOLS[event.idolId];
      this.spawnBurst(state.playerX, py - 10, idol?.color || '#fff', 22, 'heart');
    } else if (event.type === 'hurt') {
      this.spawnBurst(state.playerX, py, '#ff526b', 16, 'spark');
    } else if (event.type === 'chusi_revive') {
      this.spawnBurst(state.playerX, py - 6, '#ffd83b', 30, 'heart');
      this.spawnBurst(state.playerX, py - 6, '#ff6b00', 26, 'spark');
    } else if (event.type === 'neka_spot') {
      this.spawnBurst(event.x || STAGE_W / 2, 180, '#ffdf4d', 18, 'spark');
    } else if (event.type === 'neka_won') {
      this.spawnBurst(event.x, event.y, '#ffdf4d', 28, 'heart');
      this.spawnBurst(event.x, event.y, '#4de1d6', 18, 'spark');
    } else if (event.type === 'neka_stolen') {
      this.spawnBurst(event.x, event.y, '#ff4769', 22, 'spark');
    } else if (event.type === 'cheki_snap') {
      this.spawnBurst(STAGE_W / 2, STAGE_H * 0.44, '#ffd83b', 18, 'heart');
    }
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
  }

  render(engine, dt = 0.016) {
    this.time += dt;
    this.resize();
    const ctx = this.ctx;
    const s = engine.state;
    const cw = this.canvas.width;
    const ch = this.canvas.height;

    ctx.save();
    // Uniform scale mapping logical STAGE_W x STAGE_H into canvas with cover/fit
    const scaleX = cw / STAGE_W;
    const scaleY = ch / STAGE_H;
    ctx.scale(scaleX, scaleY);

    // Subtle screen shake
    if (s.shakeTimer > 0) {
      const mag = s.shakePower * (s.shakeTimer / 0.35);
      ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
    }

    this.drawBackdrop(ctx, s);
    this.drawCrowdSidelines(ctx, s);

    if (s.mode === 'idle') {
      this.drawIdleShowcase(ctx);
      ctx.restore();
      return;
    }

    // Hazards on stage floor
    for (const h of s.hazards) this.drawHazard(ctx, h);

    // Items
    for (const item of s.items) this.drawItem(ctx, item);

    // Draw regular crowd first, then Bosses & VIP Neka on top so bosses are NEVER hidden!
    for (const o of s.otakus) {
      if (!o.isBoss && o.type !== 'neka') this.drawOtaku(ctx, o, s);
    }
    for (const o of s.otakus) {
      if (o.isBoss || o.type === 'neka') this.drawOtaku(ctx, o, s);
    }

    // VIP Neka Rival-Hunt Tether & Live Lane Pointer Guide!
    this.drawNekaLocatorOverlay(ctx, s);

    // Res bullets
    for (const b of s.bullets) this.drawBullet(ctx, b);

    // Rabi color-sync, Coco orange spark & Miyu heal wave visuals
    const py = s.playerY ?? PLAYER_Y;
    if (s.rabiWaveFlash > 0) {
      const prog = 1 - s.rabiWaveFlash / 0.7;
      ctx.save();
      ctx.strokeStyle = `rgba(182, 133, 255, ${(1 - prog) * 0.8})`;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(s.playerX, py, 40 + prog * 360, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    if (s.cocoSparkFlash > 0) {
      const prog = 1 - s.cocoSparkFlash / 0.65;
      ctx.save();
      ctx.strokeStyle = `rgba(255, 138, 43, ${(1 - prog) * 0.9})`;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(s.playerX, py, 30 + prog * 340, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    if (s.miyuHealFlash > 0) {
      const prog = 1 - s.miyuHealFlash / 0.8;
      ctx.save();
      ctx.strokeStyle = `rgba(217, 228, 255, ${(1 - prog) * 0.85})`;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(s.playerX, py, 34 + prog * 180, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    if (s.serenaBeamFlash > 0) {
      const prog = 1 - s.serenaBeamFlash / 0.75;
      ctx.save();
      ctx.strokeStyle = `rgba(157, 78, 221, ${(1 - prog) * 0.9})`;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(s.playerX, py, 30 + prog * 400, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    if (s.gritFlash > 0) {
      const prog = 1 - s.gritFlash / 1.15;
      ctx.save();
      // Fiery golden shockwave rings from Chusi's Competitive Spirit!
      ctx.strokeStyle = `rgba(255, 216, 59, ${(1 - prog) * 0.95})`;
      ctx.lineWidth = 11 * (1 - prog * 0.5);
      ctx.beginPath();
      ctx.arc(s.playerX, py, 28 + prog * 460, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = `rgba(255, 92, 43, ${(1 - prog) * 0.85})`;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(s.playerX, py, 18 + prog * 340, 0, Math.PI * 2);
      ctx.stroke();
      // Warm golden screen flash border
      ctx.strokeStyle = `rgba(255, 190, 46, ${(1 - prog) * 0.75})`;
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, STAGE_W - 10, STAGE_H - 10);
      ctx.restore();
    }

    // Idol formation
    this.drawSquad(ctx, engine);

    // Particles
    this.updateAndDrawParticles(ctx, dt);

    // Popups
    this.drawPopups(ctx, s);

    // Banners (Boss HP & Audience Share bars are rendered in HTML #boss-hud above stage)
    if (s.bannerTimer > 0) this.drawBanner(ctx, s);

    // UO / Fever vignette & speedlines
    if (s.uoTimer > 0 || s.feverTimer > 0) this.drawBurstOverlay(ctx, s);

    ctx.restore();
  }

  drawBackdrop(ctx, s) {
    const theme = s.stageConfig?.theme || {
      style: 'basement',
      bgTop: '#19132b',
      bgBottom: '#2d1c45',
      lane: 'rgba(255, 216, 59, 0.14)',
      accent: '#ffd83b',
      neon: '#ff74b8',
      floorGlow: 'rgba(255, 216, 59, 0.22)'
    };

    const grad = ctx.createLinearGradient(0, 0, 0, STAGE_H);
    grad.addColorStop(0, s.uoTimer > 0 ? '#3b1502' : theme.bgTop);
    grad.addColorStop(1, s.uoTimer > 0 ? '#7a2b04' : theme.bgBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);

    // Sweeping concert spotlights from top corners
    const sweep = Math.sin(this.time * 1.4) * 58;
    const drawBeam = (ox, color) => {
      ctx.save();
      const bg = ctx.createLinearGradient(ox, 0, ox + sweep, STAGE_H * 0.72);
      bg.addColorStop(0, color);
      bg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(ox - 18, 0);
      ctx.lineTo(ox + 18, 0);
      ctx.lineTo(ox + sweep + 110, STAGE_H * 0.72);
      ctx.lineTo(ox + sweep - 110, STAGE_H * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };
    drawBeam(80, s.uoTimer > 0 ? 'rgba(255,140,26,0.22)' : 'rgba(255,216,59,0.13)');
    drawBeam(STAGE_W - 80, s.feverTimer > 0 ? 'rgba(255,107,169,0.22)' : 'rgba(77,225,214,0.12)');

    // Runway / stage lanes scrolling down
    const laneOffset = s.scrollY % 64;
    ctx.strokeStyle = s.uoTimer > 0 ? 'rgba(255, 165, 52, 0.26)' : theme.lane;
    ctx.lineWidth = 1.5;

    // 3 subtle vertical runway guides
    for (const lx of [140, 280]) {
      ctx.beginPath();
      ctx.setLineDash([12, 14]);
      ctx.lineDashOffset = -laneOffset;
      ctx.moveTo(lx, 0);
      ctx.lineTo(lx, STAGE_H);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Horizontal scrolling stage beats
    for (let y = laneOffset - 64; y < STAGE_H + 64; y += 64) {
      ctx.beginPath();
      ctx.moveTo(26, y);
      ctx.lineTo(STAGE_W - 26, y);
      ctx.stroke();
    }

    // Venue-specific atmosphere details
    if (theme.style === 'rainstreet') {
      ctx.strokeStyle = 'rgba(180, 240, 255, 0.22)';
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 20; i++) {
        const rx = ((i * 73 + this.time * 40) % STAGE_W);
        const ry = ((i * 97 + this.time * 480) % STAGE_H);
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 4, ry + 16);
        ctx.stroke();
      }
    } else if (theme.style === 'festival' || theme.style === 'mainhall') {
      for (let i = 0; i < 18; i++) {
        const sx = (i * 53 + 21) % STAGE_W;
        const sy = ((i * 89 + s.scrollY * 0.25) % (STAGE_H * 0.65));
        const a = 0.25 + 0.35 * Math.sin(this.time * 3 + i);
        ctx.fillStyle = `rgba(255, 244, 180, ${a})`;
        ctx.beginPath();
        ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Glowing side rails
    const railColor = s.uoTimer > 0 ? '#ff7b00' : theme.accent;
    ctx.fillStyle = railColor;
    ctx.globalAlpha = 0.45;
    ctx.fillRect(16, 0, 3, STAGE_H);
    ctx.fillRect(STAGE_W - 19, 0, 3, STAGE_H);
    ctx.globalAlpha = 1;

    // Mix Call hype floor text
    if (s.mixTimer > 0) {
      ctx.save();
      ctx.font = '900 28px "Pretendard", "Apple SD Gothic Neo", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255, 162, 66, 0.24)';
      const cy = ((s.scrollY * 0.8) % 190) + 120;
      ctx.fillText('타이가! 파이어! 사이바!', STAGE_W / 2, cy);
      ctx.fillText('화이바! 다이버! 바이바!', STAGE_W / 2, cy + 210);
      ctx.restore();
    }
  }

  drawCrowdSidelines(ctx, s) {
    // Swaying mini kingblade glows on the far left/right audience edges
    const colors = s.uoTimer > 0
      ? ['#ff7b00', '#ffaa2b', '#ff6200']
      : ['#ffd83b', '#4de1d6', '#ff6ba9', '#b685ff'];
    for (let i = 0; i < 9; i++) {
      const y = ((i * 92 + s.scrollY * 0.6) % (STAGE_H + 60)) - 20;
      const sway = Math.sin(this.time * 7 + i * 0.9) * 0.35;
      const col = colors[i % colors.length];
      for (const side of [0, 1]) {
        const x = side === 0 ? 10 : STAGE_W - 10;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(side === 0 ? 0.35 + sway : -0.35 - sway);
        ctx.strokeStyle = col;
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.globalAlpha = 0.65;
        ctx.beginPath();
        ctx.moveTo(0, 8);
        ctx.lineTo(0, -10);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  drawIdleShowcase(ctx) {
    // Gentle twinkling spotlight ambiance behind home screen
    for (let i = 0; i < 16; i++) {
      const x = ((i * 83 + this.time * 12) % STAGE_W);
      const y = ((i * 67 + Math.sin(this.time + i) * 20) % STAGE_H);
      const alpha = 0.22 + 0.25 * Math.sin(this.time * 2.5 + i);
      drawHeart(ctx, x, y, 6 + (i % 3) * 2, `rgba(255, 220, 95, ${alpha})`);
    }
  }

  drawHazard(ctx, h) {
    ctx.save();
    ctx.translate(h.x, h.y);
    const hw = h.width / 2;
    const hh = h.height / 2;

    if (h.type === 'cable') {
      ctx.strokeStyle = '#ff526b';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-hw, 0);
      for (let x = -hw; x <= hw; x += 14) {
        ctx.lineTo(x, Math.sin(x * 0.16 + h.pulse) * 6);
      }
      ctx.stroke();
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.font = '700 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe5e9';
      ctx.fillText('⚡ 마이크선', 0, -11);
    } else if (h.type === 'coffee') {
      ctx.fillStyle = 'rgba(110, 62, 34, 0.88)';
      ctx.beginPath();
      ctx.ellipse(0, 4, hw, hh * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#f4c69a';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.font = '700 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff2df';
      ctx.fillText('☕ 엎지른 아아', 0, 6);
    } else if (h.type === 'howling') {
      const r = 1 + 0.08 * Math.sin(h.pulse * 2);
      ctx.scale(r, r);
      drawRoundedRect(ctx, -hw, -hh, h.width, h.height, 14);
      ctx.fillStyle = 'rgba(255, 59, 92, 0.34)';
      ctx.fill();
      ctx.strokeStyle = '#ff5277';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.font = '800 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff';
      ctx.fillText('🔊 삐— 하우링!', 0, 4);
    } else if (h.type === 'rival_wave') {
      drawRoundedRect(ctx, -hw, -hh, h.width, h.height, 12);
      ctx.fillStyle = 'rgba(232, 56, 181, 0.38)';
      ctx.fill();
      ctx.strokeStyle = h.color || '#e838b5';
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.font = '900 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff';
      ctx.fillText('⚡ 오시헨 유혹!', 0, 4);
    } else {
      // Staff barrier
      drawRoundedRect(ctx, -hw, -hh, h.width, h.height, 8);
      ctx.fillStyle = '#2b2438';
      ctx.fill();
      ctx.strokeStyle = '#ffb703';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.font = '800 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffd83b';
      ctx.fillText('🚫 촬영금지 배리어', 0, 4);
    }

    ctx.restore();
  }

  drawItem(ctx, item) {
    const def = ITEM_TYPES[item.type];
    const bobY = Math.sin(item.bob) * 4;
    ctx.save();
    ctx.translate(item.x, item.y + bobY);

    // Outer neon halo
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, item.radius + 10);
    g.addColorStop(0, def.accent);
    g.addColorStop(0.55, def.color);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, item.radius + 10, 0, Math.PI * 2);
    ctx.fill();

    // Inner token pill
    ctx.fillStyle = '#1b1430';
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, item.radius - 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Item artwork (isolated transform so label stays horizontal)
    ctx.save();
    if (item.type === 'kingblade' || item.type === 'uo') {
      ctx.rotate(-0.45);
      // Handle
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(-3, 3, 6, 9);
      // Glowing tube
      ctx.fillStyle = def.color;
      drawRoundedRect(ctx, -4, -14, 8, 18, 4);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillRect(-1.5, -11, 2.5, 12);
    } else if (item.type === 'cheki') {
      ctx.fillStyle = '#fff';
      drawRoundedRect(ctx, -10, -12, 20, 24, 3);
      ctx.fill();
      ctx.fillStyle = '#ff6ba9';
      ctx.fillRect(-7.5, -9, 15, 13);
      drawHeart(ctx, 0, -2, 5, '#fff');
    } else if (item.type === 'flyer') {
      ctx.fillStyle = '#4de1d6';
      drawRoundedRect(ctx, -9, -11, 18, 22, 3);
      ctx.fill();
      ctx.fillStyle = '#102235';
      ctx.fillRect(-5, -6, 10, 2.5);
      ctx.fillRect(-5, -1, 8, 2.5);
      ctx.fillRect(-5, 4, 10, 2.5);
    } else if (item.type === 'mic') {
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(0, -5, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-2.8, 1, 5.6, 11);
    } else {
      // Honey drink
      ctx.fillStyle = '#ffbe4d';
      drawRoundedRect(ctx, -7, -9, 14, 19, 5);
      ctx.fill();
      ctx.fillStyle = '#fff7e0';
      ctx.fillRect(-4, -12, 8, 4);
      drawHeart(ctx, 0, 2, 4.5, '#ff5c8a');
    }
    ctx.restore();

    // Crisp horizontal bottom label
    ctx.font = '800 10.5px "Pretendard", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = 'rgba(15, 10, 30, 0.9)';
    ctx.lineWidth = 3;
    ctx.strokeText(def.short, 0, item.radius + 14);
    ctx.fillText(def.short, 0, item.radius + 14);

    ctx.restore();
  }

  drawOtaku(ctx, o, s) {
    ctx.save();
    ctx.translate(o.x, o.y);

    // Stay 100% opaque for the first 68% of convertTimer so mood shift bubbles are clearly readable!
    let alpha = 1;
    if (o.converted) {
      const maxT = o.convertMaxTimer || 1.65;
      const frac = Math.max(0, o.convertTimer / maxT);
      alpha = frac > 0.32 ? 1 : frac / 0.32;
    }
    ctx.globalAlpha = alpha;
    if (o.hitFlash > 0) {
      ctx.scale(1.12, 0.92);
    }

    const r = o.radius;
    const sway = Math.sin(this.time * 9 + o.wavePhase) * 0.28;

    // Rival Idol Boss rendered with actual 3D Chibi Idol Sprite!!
    if (o.bossIdolId && IDOLS[o.bossIdolId]) {
      const idol = IDOLS[o.bossIdolId];
      const aff = AFFINITIES[idol.affinity] || AFFINITIES.cool;
      const team = RIVAL_TEAMS[s.rivalTeamId];
      // Glowing rival halo
      ctx.fillStyle = idol.color;
      ctx.globalAlpha = 0.26;
      ctx.beginPath();
      ctx.arc(0, 0, r + 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = team?.color || idol.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, r + 4, 0, Math.PI * 2);
      ctx.stroke();

      const img = this.sprites[o.bossIdolId];
      if (img && img.complete && img.naturalWidth > 0) {
        const dh = 92;
        const dw = dh * (img.naturalWidth / img.naturalHeight);
        ctx.drawImage(img, -dw / 2, -dh / 2 - 4, dw, dh);
      }
      // Name + affinity badge
      ctx.font = '900 11px "Pretendard", sans-serif';
      ctx.textAlign = 'center';
      drawRoundedRect(ctx, -46, r + 2, 92, 18, 9);
      ctx.fillStyle = 'rgba(18, 10, 34, 0.9)';
      ctx.fill();
      ctx.strokeStyle = idol.color;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = idol.color;
      ctx.fillText(`${aff.icon} ${idol.name}`, 0, r + 15);

      if (o.speech) {
        ctx.font = '800 11px "Pretendard", sans-serif';
        const tw = ctx.measureText(o.speech).width + 14;
        drawRoundedRect(ctx, -tw / 2, -r - 30, tw, 20, 10);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
        ctx.fill();
        ctx.fillStyle = '#24143a';
        ctx.fillText(o.speech, 0, -r - 16);
      }
      ctx.restore();
      return;
    }

    // Camera (찍덕) DSLR focus ring indicator!
    if (o.type === 'camera' && !o.converted) {
      const focused = Math.sin((o.focusPhase || 0) * 4.5) > 0.35;
      ctx.strokeStyle = focused ? '#38bdf8' : 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = focused ? 3.2 : 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, r + (focused ? 8 : 4), 0, Math.PI * 2);
      ctx.stroke();
      if (focused) {
        ctx.font = '900 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#38bdf8';
        ctx.fillText('📸 초점 ON!', 0, -r - 9);
      }
    }

    // Tempted otaku urgent warning ring + countdown arc!
    if (o.mood === 'tempted' && !o.converted) {
      const denom = o.type === 'neka' ? 3.5 : 2.8;
      const ratio = Math.max(0, Math.min(1, (o.temptTimer || 0) / denom));
      ctx.save();
      ctx.strokeStyle = '#ff2e88';
      ctx.lineWidth = o.type === 'neka' ? 5 : 4;
      ctx.beginPath();
      ctx.arc(0, 0, r + 11, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 46, 136, 0.24)';
      ctx.beginPath();
      ctx.arc(0, 0, r + 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (o.type === 'neka' && !o.converted) {
      // Golden VIP Spotlight Halo & Radar Ring around Neka!
      ctx.save();
      const pulse = 0.72 + 0.28 * Math.sin(this.time * 7);
      const rg = ctx.createRadialGradient(0, 0, 8, 0, 0, r + 24);
      rg.addColorStop(0, `rgba(255, 223, 77, ${0.42 * pulse})`);
      rg.addColorStop(0.65, `rgba(255, 190, 46, ${0.18 * pulse})`);
      rg.addColorStop(1, 'rgba(255, 223, 77, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(0, 0, r + 24, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#ffdf4d';
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 5]);
      ctx.lineDashOffset = -this.time * 28;
      ctx.beginPath();
      ctx.arc(0, 0, r + 11, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    } else if (o.mood === 'wavering' && !o.converted) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 216, 59, 0.88)';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(0, 0, r + 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (o.mood === 'rescued' && !o.converted) {
      ctx.save();
      ctx.strokeStyle = 'rgba(77, 225, 214, 0.92)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, r + 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Oshihen wandering fan indicator
    if (o.type === 'oshihen' && !o.converted) {
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, r + 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // DD color-match ring indicator!
    let stickColor = '#ffd83b';
    if (o.type === 'dd') {
      const pool = o.ddPool || DD_COLORS;
      stickColor = pool[o.ddColorIndex % pool.length];
      const squadColors = s.squad.map(id => IDOLS[id]?.color);
      if (s.tourGuestId && IDOLS[s.tourGuestId]) squadColors.push(IDOLS[s.tourGuestId].color);
      const matched = squadColors.includes(stickColor);
      ctx.strokeStyle = stickColor;
      ctx.lineWidth = matched ? 3.5 : 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, r + (matched ? 7 : 4), 0, Math.PI * 2);
      ctx.stroke();
      if (matched && !o.converted) {
        ctx.font = '900 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = stickColor;
        ctx.fillText('★ 저격!', 0, -r - 9);
      }
    } else if (o.type === 'uo_fan') {
      stickColor = '#ff7b00';
      ctx.fillStyle = 'rgba(255, 123, 0, 0.24)';
      ctx.beginPath();
      ctx.arc(0, 0, r + 9, 0, Math.PI * 2);
      ctx.fill();
    } else if (o.type === 'mix') {
      stickColor = '#ff8a3d';
    } else if (o.type === 'frontrow') {
      stickColor = '#ffd83b';
    }

    // Body / T-shirt
    const shirtMap = {
      oshi: '#f7c625',
      jijang: o.converted ? '#ffd83b' : '#3a4256',
      dd: '#53437a',
      mix: '#e04f3e',
      uo_fan: '#ff881a',
      frontrow: '#ff4f8b',
      oshihen: '#7c2d6e',
      cheki_whale: '#43255e',
      camera: '#1e3a5f',
      newbie: '#2f6f52',
      kogi: '#2b1b47',
      overseas: '#9f1239',
      neka: '#26144d'
    };
    ctx.fillStyle = shirtMap[o.type] || '#4b5563';
    ctx.beginPath();
    ctx.arc(0, r * 0.45, r * 0.66, Math.PI, 0);
    ctx.fill();

    // Mix leader towel around neck
    if (o.type === 'mix') {
      ctx.strokeStyle = '#fff5b8';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(0, r * 0.14, r * 0.45, 0.15, Math.PI - 0.15);
      ctx.stroke();
    }

    // Chibi Head
    ctx.fillStyle = '#ffe2cf';
    ctx.strokeStyle = '#2a1d3d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -r * 0.14, r * 0.56, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Hair cap
    ctx.fillStyle = o.type === 'neka' ? '#1e1038' : o.type === 'frontrow' ? '#2c1845' : '#262335';
    ctx.beginPath();
    ctx.arc(0, -r * 0.26, r * 0.54, Math.PI * 1.05, Math.PI * -0.05);
    ctx.fill();

    // VIP Neka Golden Crown!
    if (o.type === 'neka') {
      ctx.save();
      ctx.translate(0, -r * 0.72);
      ctx.fillStyle = '#ffdf4d';
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-11, 5);
      ctx.lineTo(-13, -7);
      ctx.lineTo(-5, -1);
      ctx.lineTo(0, -10);
      ctx.lineTo(5, -1);
      ctx.lineTo(13, -7);
      ctx.lineTo(11, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Facial expression reflecting real-time emotional state
    const ey = -r * 0.12;
    const ex = r * 0.2;
    if (o.mood === 'stolen') {
      // Heartbroken / flipped to rival
      ctx.strokeStyle = '#ff4769';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-ex - 3, ey - 2);
      ctx.lineTo(-ex + 3, ey + 2);
      ctx.moveTo(ex + 3, ey - 2);
      ctx.lineTo(ex - 3, ey + 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, ey + 10, 4.5, Math.PI + 0.2, Math.PI * 2 - 0.2);
      ctx.stroke();
    } else if (o.converted) {
      // Heart eyes!
      drawHeart(ctx, -ex, ey, 5.2, '#ff4d8d');
      drawHeart(ctx, ex, ey, 5.2, '#ff4d8d');
      ctx.strokeStyle = '#d94872';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, ey + 7, 5, 0.1, Math.PI - 0.1);
      ctx.stroke();
    } else if (o.mood === 'tempted') {
      // Wide conflicted eyes + sweat drop!
      ctx.fillStyle = '#262335';
      ctx.beginPath();
      ctx.arc(-ex, ey, 3.2, 0, Math.PI * 2);
      ctx.arc(ex, ey, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#60a5fa';
      ctx.beginPath();
      ctx.arc(r * 0.42, ey - 4, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ff2e88';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-4, ey + 7);
      ctx.lineTo(4, ey + 7);
      ctx.stroke();
    } else if (o.type === 'jijang') {
      // Deadpan flat eyes + crossed arms!
      ctx.strokeStyle = '#262335';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-ex - 4, ey);
      ctx.lineTo(-ex + 4, ey);
      ctx.moveTo(ex - 4, ey);
      ctx.lineTo(ex + 4, ey);
      ctx.stroke();
      // Blush when taking res hits
      if (o.hp < o.maxHp) {
        ctx.fillStyle = 'rgba(255, 107, 157, 0.55)';
        ctx.beginPath();
        ctx.arc(-ex - 2, ey + 6, 4.5, 0, Math.PI * 2);
        ctx.arc(ex + 2, ey + 6, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      // Crossed arms
      ctx.strokeStyle = '#1f2636';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-r * 0.45, r * 0.34);
      ctx.lineTo(r * 0.42, r * 0.54);
      ctx.moveTo(r * 0.45, r * 0.34);
      ctx.lineTo(-r * 0.42, r * 0.54);
      ctx.stroke();
    } else {
      // Cheerful eyes
      ctx.fillStyle = '#262335';
      ctx.beginPath();
      ctx.arc(-ex, ey, 2.7, 0, Math.PI * 2);
      ctx.arc(ex, ey, 2.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c84b6b';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, ey + 6, 4, 0.1, Math.PI - 0.1);
      ctx.stroke();
    }

    // Kingblade(s) or Giant Uchiwa!
    const drawStick = (sx, sy, rot, col) => {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(rot);
      ctx.shadowColor = col;
      ctx.shadowBlur = 10;
      ctx.strokeStyle = col;
      ctx.lineWidth = 5.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 6);
      ctx.lineTo(0, -16);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, 2);
      ctx.lineTo(0, -14);
      ctx.stroke();
      ctx.restore();
    };

    if (o.type === 'frontrow') {
      // Giant glowing Uchiwa fan!
      ctx.save();
      ctx.translate(r * 0.85, -4);
      ctx.rotate(sway * 1.4);
      ctx.fillStyle = '#ffeb55';
      ctx.strokeStyle = '#ff4f8b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -14, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ff4f8b';
      ctx.fillRect(-3, 2, 6, 12);
      ctx.font = '900 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#2a123b';
      ctx.fillText('츄시♥', 0, -10);
      ctx.restore();
      drawStick(-r * 0.78, 2, -0.3 - sway, '#ffd83b');
    } else if (o.type === 'jijang' && !o.converted) {
      // No kingblade until converted!
    } else if (o.type === 'mix') {
      drawStick(-r * 0.72, 2, -0.45 - sway * 1.4, '#ff8a3d');
      drawStick(r * 0.72, 2, 0.45 + sway * 1.4, '#ffd83b');
    } else if (o.type === 'neka') {
      const col = o.mood === 'tempted' ? '#ff2e88' : '#ffdf4d';
      drawStick(-r * 0.82, 0, -0.42 - sway * 1.3, col);
      drawStick(r * 0.82, 0, 0.42 + sway * 1.3, '#4de1d6');
    } else {
      drawStick(r * 0.72, 2, 0.35 + sway, o.converted ? '#ffd83b' : stickColor);
    }

    // VIP Neka persistent Name & Location pill beneath feet!
    if (o.type === 'neka') {
      const laneInfo = NEKA_LANES[laneFromX(o.x)];
      const tag = `👑 네카 · ${laneInfo.short}`;
      ctx.font = '900 10.5px "Pretendard", sans-serif';
      const nw = ctx.measureText(tag).width + 14;
      drawRoundedRect(ctx, -nw / 2, r + 11, nw, 18, 9);
      ctx.fillStyle = o.mood === 'tempted' ? 'rgba(92, 10, 48, 0.95)' : 'rgba(24, 14, 48, 0.94)';
      ctx.fill();
      ctx.strokeStyle = o.mood === 'tempted' ? '#ff2e88' : '#ffdf4d';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = o.mood === 'tempted' ? '#ffd0e2' : '#ffdf4d';
      ctx.textAlign = 'center';
      ctx.fillText(tag, 0, r + 23.5);
    }

    // Mini HP bar for multi-hit non-converted fans
    if (!o.converted && o.maxHp > 1 && !o.isBoss) {
      const bw = r * 1.3;
      const pct = Math.max(0, o.hp / o.maxHp);
      ctx.fillStyle = 'rgba(15, 10, 30, 0.75)';
      drawRoundedRect(ctx, -bw / 2, r + 4, bw, 5, 3);
      ctx.fill();
      ctx.fillStyle = o.type === 'jijang' ? '#ffd83b' : '#ff6ba9';
      drawRoundedRect(ctx, -bw / 2, r + 4, bw * (1 - pct), 5, 3);
      ctx.fill();
    }

    // High-contrast mood-coded emotional shift bubble (clamped cleanly within stage bounds!)
    if (o.speech) {
      ctx.save();
      const moodStyles = {
        tempted: { bg: 'rgba(72, 10, 40, 0.96)', border: '#ff2e88', text: '#ffe1ee' },
        stolen: { bg: 'rgba(56, 8, 22, 0.96)', border: '#ff4769', text: '#ffd4dc' },
        rescued: { bg: 'rgba(11, 52, 56, 0.96)', border: '#4de1d6', text: '#dcfffb' },
        wavering: { bg: 'rgba(255, 248, 214, 0.97)', border: '#f59e0b', text: '#2a163f' },
        converted: { bg: 'rgba(255, 253, 244, 0.98)', border: '#ff6ba9', text: '#241238' },
        init: { bg: 'rgba(26, 16, 48, 0.92)', border: 'rgba(207, 196, 232, 0.55)', text: '#f4eeff' }
      };
      const st = moodStyles[o.mood] || moodStyles.init;
      const badge = o.moodBadge ? `${o.moodBadge} ` : '';
      const label = `${badge}${o.speech}`;
      const pop = o.moodFlash > 0 ? 1 + (o.moodFlash / 0.45) * 0.14 : 1;

      ctx.font = '800 11.5px "Pretendard", "Apple SD Gothic Neo", sans-serif';
      const tw = Math.min(STAGE_W - 24, ctx.measureText(label).width + 18);
      const bh = 23;
      // Keep bubble inside horizontal edges regardless of otaku x
      const minBx = -o.x + 8;
      const maxBx = STAGE_W - o.x - tw - 8;
      const bx = Math.max(minBx, Math.min(maxBx, -tw / 2));
      // Avoid clipping behind top HUD / Boss bar
      const topLimit = s.bossActive ? 174 : 112;
      const drawBelow = o.y - r - 36 < topLimit;
      const by = drawBelow ? r + 12 : -r - 34;

      if (pop !== 1) {
        ctx.translate(bx + tw / 2, by + bh / 2);
        ctx.scale(pop, pop);
        ctx.translate(-(bx + tw / 2), -(by + bh / 2));
      }

      drawRoundedRect(ctx, bx, by, tw, bh, 11);
      ctx.fillStyle = st.bg;
      ctx.fill();
      ctx.strokeStyle = st.border;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = st.text;
      ctx.textAlign = 'center';
      ctx.fillText(label, bx + tw / 2, by + 15.5, tw - 12);
      ctx.restore();
    }

    ctx.restore();
  }

  drawNekaLocatorOverlay(ctx, s) {
    const neka = s.otakus.find(o => o.type === 'neka' && !o.converted);
    if (!neka) return;

    ctx.save();
    // Vertical golden lane spotlight beam from top to Neka's exact position!
    const isDanger = neka.mood === 'tempted';
    const beamGrad = ctx.createLinearGradient(neka.x, 120, neka.x, PLAYER_Y - 30);
    beamGrad.addColorStop(0, isDanger ? 'rgba(255, 46, 136, 0.22)' : 'rgba(255, 223, 77, 0.16)');
    beamGrad.addColorStop(0.6, isDanger ? 'rgba(255, 46, 136, 0.08)' : 'rgba(255, 223, 77, 0.06)');
    beamGrad.addColorStop(1, 'rgba(255, 223, 77, 0)');
    ctx.fillStyle = beamGrad;
    ctx.fillRect(neka.x - 38, 120, 76, PLAYER_Y - 150);

    // If Rival Boss is tempting Neka, draw an unmistakable pulsing tether beam from Boss -> Neka!
    if (isDanger) {
      const boss = s.otakus.find(o => o.isBoss && !o.converted);
      if (boss) {
        ctx.strokeStyle = '#ff2e88';
        ctx.lineWidth = 3.5;
        ctx.setLineDash([8, 6]);
        ctx.lineDashOffset = -this.time * 60;
        ctx.beginPath();
        ctx.moveTo(boss.x, boss.y + 18);
        ctx.lineTo(neka.x, neka.y - 12);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Directional guide pill near player when Chusi isn't aligned with Neka's lane!
    const py = s.playerY ?? PLAYER_Y;
    const dx = neka.x - s.playerX;
    if (Math.abs(dx) > 46) {
      const dir = dx < 0 ? '◀' : '▶';
      const label = isDanger
        ? `${dir} 네카 유혹 중! 급히 이동 ${dir}`
        : `${dir} 네카 위치 (${NEKA_LANES[laneFromX(neka.x)].short}) ${dir}`;
      ctx.font = '900 11.5px "Pretendard", sans-serif';
      const w = ctx.measureText(label).width + 20;
      const gx = Math.max(12, Math.min(STAGE_W - w - 12, (s.playerX + neka.x) * 0.5 - w / 2));
      const gy = Math.max(260, py - 76);
      drawRoundedRect(ctx, gx, gy, w, 24, 12);
      ctx.fillStyle = isDanger ? 'rgba(92, 10, 48, 0.94)' : 'rgba(24, 15, 46, 0.92)';
      ctx.fill();
      ctx.strokeStyle = isDanger ? '#ff2e88' : '#ffdf4d';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = isDanger ? '#ffd0e2' : '#ffdf4d';
      ctx.textAlign = 'center';
      ctx.fillText(label, gx + w / 2, gy + 16);
    }
    ctx.restore();
  }

  drawBullet(ctx, b) {
    ctx.save();
    ctx.shadowColor = b.color;
    ctx.shadowBlur = 10;
    drawHeart(ctx, b.x, b.y, b.radius * 1.05, b.color, '#ffffff');
    ctx.restore();
  }

  drawSquad(ctx, engine) {
    const s = engine.state;
    const positions = engine.getFormationPositions();

    // Chusi Competitive Spirit golden flame aura during boss fights after revival!
    const py = s.playerY ?? PLAYER_Y;
    if (s.bossActive && s.gritRevives > 0) {
      ctx.save();
      const pulse = 0.55 + 0.35 * Math.sin(this.time * 10);
      const rg = ctx.createRadialGradient(s.playerX, py + 4, 8, s.playerX, py + 4, 54);
      rg.addColorStop(0, `rgba(255, 216, 59, ${0.42 * pulse})`);
      rg.addColorStop(0.6, `rgba(255, 115, 36, ${0.26 * pulse})`);
      rg.addColorStop(1, 'rgba(255, 115, 36, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(s.playerX, py + 4, 54, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Magnet aura ring
    if (s.magnetTimer > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(77, 225, 214, 0.45)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.arc(s.playerX, py, 64 + Math.sin(this.time * 8) * 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Blink briefly during post-hit invulnerability
    const blink = s.invulnTimer > 0 && Math.floor(this.time * 16) % 2 === 0;
    if (blink) ctx.globalAlpha = 0.55;

    // Draw back members first, lead Chusi on top
    const ordered = [...positions].sort((a, b) => (a.lead ? 1 : 0) - (b.lead ? 1 : 0));

    for (const pos of ordered) {
      const idol = IDOLS[pos.id];
      const bob = Math.sin(this.time * 11 + (pos.lead ? 0 : 1.7)) * 4;
      const tilt = Math.max(-0.18, Math.min(0.18, s.playerVx * 0.00045));
      const size = pos.lead ? 88 : 70;

      ctx.save();
      ctx.translate(pos.x, pos.y + bob);

      // Member-color spotlight ring beneath boots
      ctx.fillStyle = idol.color;
      ctx.globalAlpha *= 0.28;
      ctx.beginPath();
      ctx.ellipse(0, size * 0.44, size * 0.42, size * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = blink ? 0.55 : 1;

      ctx.rotate(tilt);

      const img = this.sprites[pos.id];
      if (img && img.complete && img.naturalWidth > 0) {
        const aspect = img.naturalWidth / img.naturalHeight;
        const dh = size;
        const dw = dh * aspect;
        ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
      } else {
        // Fallback cute glowing idol badge
        ctx.fillStyle = idol.color;
        ctx.beginPath();
        ctx.arc(0, 0, size * 0.36, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#201334';
        ctx.font = '800 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(idol.name, 0, 4);
      }

      ctx.restore();
    }

    ctx.globalAlpha = 1;

    // Protective In-Ear Shield bubble
    if (s.shield > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(77, 225, 214, 0.85)';
      ctx.fillStyle = 'rgba(77, 225, 214, 0.12)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(s.playerX, py + 2, 46 + Math.sin(this.time * 6) * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  updateAndDrawParticles(ctx, dt) {
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 120 * dt;
      const a = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      if (p.kind === 'heart') {
        drawHeart(ctx, p.x, p.y, p.size, p.color);
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    this.particles = this.particles.filter(p => p.life > 0);
  }

  drawPopups(ctx, s) {
    for (const p of s.popups) {
      const a = Math.max(0, Math.min(1, p.life / (p.maxLife * 0.45)));
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = `900 ${p.size}px "Pretendard", "Apple SD Gothic Neo", sans-serif`;
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(18, 10, 35, 0.9)';
      ctx.lineWidth = 4;
      ctx.strokeText(p.text, p.x, p.y);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
      ctx.restore();
    }
  }

  drawBossBar(ctx, s) {
    const pct = Math.max(0, Math.min(1, 1 - s.bossHp / Math.max(1, s.bossMaxHp)));
    const w = STAGE_W - 64;
    const x = 32;
    const y = 116;
    ctx.save();
    drawRoundedRect(ctx, x, y, w, 28, 14);
    ctx.fillStyle = 'rgba(20, 12, 38, 0.85)';
    ctx.fill();
    ctx.strokeStyle = s.bossPhase === 3 ? '#ff4769' : s.bossPhase === 2 ? '#ff8a2b' : '#ff6ba9';
    ctx.lineWidth = 2;
    ctx.stroke();

    drawRoundedRect(ctx, x + 4, y + 4, (w - 8) * pct, 20, 10);
    const g = ctx.createLinearGradient(x, y, x + w, y);
    g.addColorStop(0, '#ff6ba9');
    g.addColorStop(1, '#ffd83b');
    ctx.fillStyle = g;
    ctx.fill();

    const mins = Math.floor((s.bossElapsed || 0) / 60);
    const secs = String(Math.floor((s.bossElapsed || 0) % 60)).padStart(2, '0');
    const phaseTag = s.rivalTeamId ? `P${s.bossPhase}/3 · ${mins}:${secs} · ` : '';
    const gritTag = s.gritRevives > 0 ? ` · 🔥승부욕×${s.gritRevives}` : '';
    ctx.font = '800 10.5px "Pretendard", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.fillText(`${phaseTag}♥ ${Math.round(pct * 100)}% · ${s.bossTitle.slice(0, 16)}${gritTag}`, STAGE_W / 2, y + 18);

    // Live Audience Share Tug-of-War Bar during Rival Team Boss battles!
    if (s.rivalTeamId && RIVAL_TEAMS[s.rivalTeamId]) {
      const team = RIVAL_TEAMS[s.rivalTeamId];
      const share = Math.max(0, Math.min(100, Math.round(s.audienceShare)));
      const ty = y + 32;
      drawRoundedRect(ctx, x, ty, w, 18, 9);
      ctx.fillStyle = team.color;
      ctx.fill();
      drawRoundedRect(ctx, x, ty, w * (share / 100), 18, 9);
      ctx.fillStyle = share <= 25 ? '#ff4769' : '#ffd83b';
      ctx.fill();
      ctx.font = '900 10px "Pretendard", sans-serif';
      ctx.fillStyle = '#180d2e';
      ctx.fillText(`말랑 ${share}%  ⚔️  ${100 - share}% ${team.name}`, STAGE_W / 2, ty + 13);
    }
    ctx.restore();
  }

  drawBanner(ctx, s) {
    const a = Math.min(1, s.bannerTimer * 2.2);
    ctx.save();
    ctx.globalAlpha = a;
    const y = 250;
    drawRoundedRect(ctx, 24, y, STAGE_W - 48, 66, 18);
    ctx.fillStyle = 'rgba(22, 13, 42, 0.88)';
    ctx.fill();
    ctx.strokeStyle = s.bannerColor || '#ffd83b';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.font = '900 18px "Pretendard", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = s.bannerColor || '#ffd83b';
    ctx.fillText(s.bannerText, STAGE_W / 2, y + 29);

    if (s.bannerSub) {
      ctx.font = '600 12px "Pretendard", sans-serif';
      ctx.fillStyle = '#f4eeff';
      ctx.fillText(s.bannerSub, STAGE_W / 2, y + 50);
    }
    ctx.restore();
  }

  drawBurstOverlay(ctx, s) {
    ctx.save();
    const isUO = s.uoTimer > 0;
    // Speedlines along edges
    ctx.strokeStyle = isUO ? 'rgba(255, 165, 50, 0.45)' : 'rgba(255, 224, 102, 0.4)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 12; i++) {
      const side = i % 2 === 0 ? 12 + (i * 5) % 30 : STAGE_W - 12 - (i * 5) % 30;
      const y = ((this.time * 950 + i * 83) % (STAGE_H + 120)) - 60;
      ctx.beginPath();
      ctx.moveTo(side, y);
      ctx.lineTo(side, y + 48);
      ctx.stroke();
    }
    // Luminous frame border
    ctx.strokeStyle = isUO ? '#ff7b00' : '#ff6ba9';
    ctx.lineWidth = 6;
    ctx.globalAlpha = 0.55 + 0.25 * Math.sin(this.time * 16);
    ctx.strokeRect(3, 3, STAGE_W - 6, STAGE_H - 6);
    ctx.restore();
  }
}
