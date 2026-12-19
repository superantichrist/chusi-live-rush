import { IDOLS, IDOL_IDS, OTAKU_TYPES, ITEM_TYPES, HAZARD_TYPES, RIVAL_TEAMS, AFFINITIES } from './data.js';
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

function drawStar(ctx, x, y, r, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    ctx.lineTo(Math.cos(a + Math.PI / 4) * r * 0.32, Math.sin(a + Math.PI / 4) * r * 0.32);
  }
  ctx.closePath();
  ctx.fill();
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
    this.seasonalSprites = {};
    this.otakuSprites = {};
    this.bgSprites = {};
    this.activeSeason = 'default';
    this.ambientMotes = Array.from({ length: 38 }, () => ({
      x: Math.random() * STAGE_W,
      y: Math.random() * STAGE_H,
      r: 1.8 + Math.random() * 3.4,
      spd: 24 + Math.random() * 44,
      drift: (Math.random() - 0.5) * 28,
      phase: Math.random() * Math.PI * 2
    }));
    this.particles = [];
    this.shockwaves = [];
    this.afterimages = [];
    this.afterimageTimer = 0;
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
    const otakuAssetMap = {
      neka: './assets/otaku_neka.png',
      jijang: './assets/otaku_jijang.png',
      mix: './assets/otaku_mix.png',
      camera: './assets/otaku_camera.png',
      cheki_whale: './assets/otaku_cheki_whale.png',
      kogi: './assets/otaku_kogi.png',
      oshi: './assets/otaku_oshi.png'
    };
    for (const [key, src] of Object.entries(otakuAssetMap)) {
      const img = new Image();
      img.decoding = 'async';
      img.src = src;
      this.otakuSprites[key] = img;
    }
    const bgAssetMap = {
      basement: './assets/bg_basement.jpg',
      rainstreet: './assets/bg_rainstreet.jpg',
      taiban: './assets/bg_taiban.jpg',
      festival: './assets/bg_festival.jpg',
      mainhall: './assets/bg_mainhall.jpg',
      christmas: './assets/bg_christmas.jpg',
      newyear: './assets/bg_newyear.jpg'
    };
    for (const [key, src] of Object.entries(bgAssetMap)) {
      const img = new Image();
      img.decoding = 'async';
      img.src = src;
      this.bgSprites[key] = img;
    }
    const seasonalAssetMap = {
      chusi_xmas: './assets/chusi_xmas.png',
      chusi_rudolph: './assets/chusi_rudolph.png',
      chusi_newyear: './assets/chusi_newyear.png',
      chusi_newyear_ride: './assets/chusi_newyear_ride.png'
    };
    for (const [key, src] of Object.entries(seasonalAssetMap)) {
      const img = new Image();
      img.decoding = 'async';
      img.src = src;
      this.seasonalSprites[key] = img;
    }
  }

  setActiveSeason(seasonId) {
    this.activeSeason = seasonId || 'default';
  }

  getChusiSprite(s) {
    if (s?.mountType === 'rudolph') return this.seasonalSprites.chusi_rudolph || this.sprites.chusi;
    if (s?.mountType === 'sunrise_sleigh') return this.seasonalSprites.chusi_newyear_ride || this.sprites.chusi;
    if (this.activeSeason === 'christmas') return this.seasonalSprites.chusi_xmas || this.sprites.chusi;
    if (this.activeSeason === 'newyear') return this.seasonalSprites.chusi_newyear || this.sprites.chusi;
    return this.sprites.chusi;
  }

  drawSeasonalAmbience(ctx, s, dt) {
    const mode = s?.stageConfig?.theme?.style === 'christmas' || this.activeSeason === 'christmas'
      ? 'christmas'
      : (s?.stageConfig?.theme?.style === 'newyear' || this.activeSeason === 'newyear')
        ? 'newyear'
        : null;
    if (!mode) return;

    ctx.save();
    for (const m of this.ambientMotes) {
      if (mode === 'christmas') {
        m.y += m.spd * dt;
        m.x += (m.drift + Math.sin(this.time * 1.6 + m.phase) * 18) * dt;
        if (m.y > STAGE_H + 12) { m.y = -12; m.x = Math.random() * STAGE_W; }
        if (m.x < -12) m.x = STAGE_W + 12;
        if (m.x > STAGE_W + 12) m.x = -12;
        ctx.globalAlpha = 0.52 + 0.32 * Math.sin(this.time * 2.5 + m.phase);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
        if (m.r > 3.7) {
          drawStar(ctx, m.x, m.y, m.r * 1.4, 'rgba(210, 245, 255, 0.85)');
        }
      } else {
        // New Year: gently rising golden sunrise embers & lucky petals!
        m.y -= m.spd * 0.72 * dt;
        m.x += (m.drift * 0.65 + Math.cos(this.time * 1.4 + m.phase) * 16) * dt;
        if (m.y < -12) { m.y = STAGE_H + 12; m.x = Math.random() * STAGE_W; }
        if (m.x < -12) m.x = STAGE_W + 12;
        if (m.x > STAGE_W + 12) m.x = -12;
        ctx.globalAlpha = 0.45 + 0.35 * Math.sin(this.time * 3 + m.phase);
        const col = m.phase > 3.14 ? '#ffd83b' : m.phase > 1.5 ? '#ff9e5e' : '#ff6ba9';
        drawStar(ctx, m.x, m.y, m.r * 1.35, col);
      }
    }
    ctx.restore();
  }

  getOtakuSprite(o) {
    if (o.type === 'jijang') return o.converted ? this.otakuSprites.oshi : this.otakuSprites.jijang;
    if (this.otakuSprites[o.type]) return this.otakuSprites[o.type];
    if (o.type === 'dd' || o.type === 'oshihen' || o.type === 'uo_fan' || o.type === 'overseas') return this.otakuSprites.mix;
    return this.otakuSprites.oshi;
  }

  spawnShockwave(x, y, color, maxRadius = 64, lineWidth = 4, life = 0.34) {
    this.shockwaves.push({ x, y, color, maxRadius, lineWidth, life, maxLife: life });
    if (this.shockwaves.length > 26) this.shockwaves.shift();
  }

  spawnBurst(x, y, color, count = 12, kind = 'spark') {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.55;
      const spd = kind === 'confetti' ? 85 + Math.random() * 190 : 65 + Math.random() * 175;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (kind === 'confetti' ? 95 : 34),
        color,
        size: kind === 'heart' ? 6 + Math.random() * 5 : kind === 'confetti' ? 5 + Math.random() * 4 : 3 + Math.random() * 4.5,
        kind,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 12,
        life: (kind === 'confetti' ? 0.85 : 0.42) + Math.random() * 0.35,
        maxLife: kind === 'confetti' ? 1.15 : 0.72
      });
    }
    if (this.particles.length > 190) this.particles.splice(0, this.particles.length - 190);
  }

  spawnConfettiShower(x, y, count = 16) {
    const palette = ['#ffd83b', '#ff6ba9', '#4de1d6', '#b685ff', '#ff9e2c', '#ffffff'];
    for (let i = 0; i < count; i++) {
      const col = palette[i % palette.length];
      this.spawnBurst(x + (Math.random() - 0.5) * 30, y, col, 1, 'confetti');
    }
  }

  onEvent(event, state) {
    if (!event) return;
    const py = state.playerY ?? PLAYER_Y;
    if (event.type === 'otaku_satisfied') {
      const col = event.perfect ? '#4de1d6' : '#ffd83b';
      this.spawnBurst(event.x, event.y, col, event.perfect ? 16 : 9, 'heart');
      this.spawnBurst(event.x, event.y, '#ffffff', event.perfect ? 8 : 4, 'star');
      this.spawnShockwave(event.x, event.y, col, event.perfect ? 66 : 44, event.perfect ? 4 : 2.5, 0.32);
    } else if (event.type === 'hit') {
      // Subtle impact sparkle handled lightly to keep 60fps silky
    } else if (event.type === 'graze') {
      this.spawnBurst(event.x, event.y, '#38bdf8', 10, 'star');
      this.spawnShockwave(event.x, event.y, '#38bdf8', 46, 3, 0.25);
    } else if (event.type === 'item') {
      const col = event.item?.color || '#ffd83b';
      this.spawnBurst(state.playerX, py - 12, col, 12, 'star');
      this.spawnShockwave(state.playerX, py - 10, col, 52, 3, 0.28);
    } else if (event.type === 'uo_burst') {
      this.spawnBurst(state.playerX, py, '#ff7b00', 28, 'spark');
      this.spawnConfettiShower(state.playerX, py - 20, 22);
      this.spawnShockwave(state.playerX, py, '#ff7b00', 220, 8, 0.45);
    } else if (event.type === 'fever') {
      this.spawnBurst(state.playerX, py, '#ff6ba9', 24, 'heart');
      this.spawnConfettiShower(state.playerX, py - 20, 20);
      this.spawnShockwave(state.playerX, py, '#ff6ba9', 200, 7, 0.42);
    } else if (event.type === 'idol_join') {
      const idol = IDOLS[event.idolId];
      this.spawnBurst(state.playerX, py - 10, idol?.color || '#fff', 20, 'heart');
      this.spawnConfettiShower(state.playerX, py - 20, 14);
      this.spawnShockwave(state.playerX, py, idol?.color || '#fff', 140, 5, 0.4);
    } else if (event.type === 'hurt') {
      this.spawnBurst(state.playerX, py, '#ff526b', 18, 'spark');
      this.spawnShockwave(state.playerX, py, '#ff526b', 95, 5, 0.34);
    } else if (event.type === 'chusi_revive') {
      this.spawnBurst(state.playerX, py - 6, '#ffd83b', 30, 'heart');
      this.spawnBurst(state.playerX, py - 6, '#ff6b00', 24, 'star');
      this.spawnConfettiShower(state.playerX, py - 30, 24);
      this.spawnShockwave(state.playerX, py, '#ffd83b', 280, 10, 0.55);
    } else if (event.type === 'neka_spot') {
      this.spawnBurst(event.x || STAGE_W / 2, 195, '#ffdf4d', 16, 'star');
      this.spawnShockwave(event.x || STAGE_W / 2, 195, '#ffdf4d', 90, 4, 0.4);
    } else if (event.type === 'neka_won') {
      this.spawnBurst(event.x, event.y, '#ffdf4d', 24, 'heart');
      this.spawnConfettiShower(event.x, event.y, 24);
      this.spawnShockwave(event.x, event.y, '#ffdf4d', 170, 7, 0.48);
    } else if (event.type === 'neka_stolen') {
      this.spawnBurst(event.x, event.y, '#ff4769', 22, 'spark');
      this.spawnShockwave(event.x, event.y, '#ff4769', 130, 6, 0.42);
    } else if (event.type === 'boss_clear') {
      this.spawnConfettiShower(STAGE_W / 2, 230, 32);
      this.spawnShockwave(STAGE_W / 2, 230, '#ffd83b', 280, 9, 0.55);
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
    ctx.scale(cw / STAGE_W, ch / STAGE_H);

    // Dynamic screen shake
    if (s.shakeTimer > 0) {
      const mag = s.shakePower * Math.min(1, s.shakeTimer / 0.32);
      ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
    }

    // 1. 3D Perspective Concert Stage, LED Equalizer & Volumetric Spotlights
    this.drawBackdrop(ctx, s);
    this.drawCrowdSidelines(ctx, s);

    if (s.mode === 'idle') {
      this.drawIdleShowcase(ctx);
      this.drawSeasonalAmbience(ctx, s, dt);
      ctx.restore();
      return;
    }

    // 2. Telegraphed Boss Spotlight Beams (under/around action)
    this.drawTelegraphs(ctx, s);

    // 3. Hazards on stage floor
    for (const h of s.hazards) this.drawHazard(ctx, h);

    // 4. Collectible Items
    for (const item of s.items) this.drawItem(ctx, item);

    // 5. Regular Crowd first, then Bosses & VIP Neka on top so bosses are NEVER hidden!
    for (const o of s.otakus) {
      if (!o.isBoss && o.type !== 'neka') this.drawOtaku(ctx, o, s);
    }
    for (const o of s.otakus) {
      if (o.isBoss || o.type === 'neka') this.drawOtaku(ctx, o, s);
    }

    // 6. VIP Neka Rival-Hunt Tether & Live Lane Pointer Guide
    this.drawNekaLocatorOverlay(ctx, s);

    // 7. Glowing Neon Res Bullets with Comet Trails (additive bloom!)
    for (const b of s.bullets) this.drawBullet(ctx, b);

    // 8. Squad Active Skill & Grit Revival Waves
    this.drawSkillWaves(ctx, s);

    // 9. Idol Formation + Motion Afterimages + Front-Row Aura + Shield
    this.drawSquad(ctx, engine, dt);

    // 10. Shockwaves, Particles & Confetti
    this.updateAndDrawShockwaves(ctx, dt);
    this.updateAndDrawParticles(ctx, dt);

    // 11. Floating Combat Popups
    this.drawPopups(ctx, s);

    // 12. Full-width Anime Cut-In & Stage Banners
    if (s.cutIn) this.drawCutIn(ctx, s.cutIn, s);
    if (s.bannerTimer > 0 && !s.cutIn) this.drawBanner(ctx, s);

    // 13. UO / Fever / Heat-Tier Vignette & Speedlines + Seasonal Snow/Sunrise Ambience
    this.drawSeasonalAmbience(ctx, s, dt);
    if (s.uoTimer > 0 || s.feverTimer > 0 || s.heatTier >= 2) this.drawBurstOverlay(ctx, s);

    ctx.restore();
  }

  drawBackdrop(ctx, s) {
    const theme = s.stageConfig?.theme || {
      style: 'basement',
      bgTop: '#160d2b',
      bgBottom: '#2d184a',
      lane: 'rgba(255, 216, 59, 0.16)',
      accent: '#ffd83b',
      neon: '#ff74b8',
      floorGlow: 'rgba(255, 216, 59, 0.24)'
    };
    const isUO = s.uoTimer > 0;
    const isFever = s.feverTimer > 0;
    const heat = s.heatTier || 0;
    const audioBeat = typeof window !== 'undefined' && window.LiveRushAudio?.getBeatPulse
      ? window.LiveRushAudio.getBeatPulse()
      : (0.5 + 0.5 * Math.sin(this.time * (isUO || isFever ? 16 : 9.2)));
    const beatPulse = audioBeat;

    // Deep concert hall sky gradient + Venue Illustration Backdrop (with beat-synced parallax!)
    const grad = ctx.createLinearGradient(0, 0, 0, STAGE_H);
    grad.addColorStop(0, isUO ? '#2e0d00' : theme.bgTop);
    grad.addColorStop(0.32, isUO ? '#571c03' : theme.bgBottom);
    grad.addColorStop(1, isUO ? '#220902' : '#0f081e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);

    const idleSeasonStyle = s.mode === 'idle' && (this.activeSeason === 'christmas' || this.activeSeason === 'newyear')
      ? this.activeSeason
      : null;
    const venueKey = idleSeasonStyle || theme.style;
    const venueImg = this.bgSprites[venueKey] || this.bgSprites.basement;
    if (venueImg && venueImg.complete && venueImg.naturalWidth > 0) {
      ctx.save();
      const zoom = 1.03 + beatPulse * 0.018;
      const panX = ((s.playerX || STAGE_W / 2) - STAGE_W / 2) * -0.04;
      const dw = STAGE_W * zoom;
      const dh = STAGE_H * zoom;
      ctx.globalAlpha = isUO ? 0.34 : 0.62;
      ctx.drawImage(venueImg, (STAGE_W - dw) / 2 + panX, (STAGE_H - dh) / 2, dw, dh);
      // Dark readability scrim so foreground bullets, otaku & idols pop crisply!
      const scrim = ctx.createLinearGradient(0, 0, 0, STAGE_H);
      scrim.addColorStop(0, 'rgba(12, 6, 26, 0.42)');
      scrim.addColorStop(0.45, 'rgba(14, 8, 30, 0.36)');
      scrim.addColorStop(1, 'rgba(10, 5, 22, 0.68)');
      ctx.globalAlpha = 1;
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);
      ctx.restore();
    }

    // Upper Concert Backstage LED Equalizer Wall (pulses dynamically to live energy!)
    const eqCount = 22;
    const eqW = (STAGE_W - 44) / eqCount;
    const eqBaseY = 176;
    ctx.save();
    for (let i = 0; i < eqCount; i++) {
      const wave = Math.abs(Math.sin(this.time * (5.5 + heat * 1.4) + i * 0.62) * Math.cos(this.time * 2.8 - i * 0.35));
      const barH = 12 + (wave * 0.65 + beatPulse * 0.45) * (36 + heat * 11 + (isFever || isUO ? 28 : 0));
      const bx = 22 + i * eqW + 2;
      const bg = ctx.createLinearGradient(0, eqBaseY - barH, 0, eqBaseY);
      bg.addColorStop(0, isUO ? 'rgba(255, 165, 52, 0.45)' : isFever ? 'rgba(255, 107, 169, 0.42)' : 'rgba(77, 225, 214, 0.28)');
      bg.addColorStop(1, 'rgba(255, 216, 59, 0.04)');
      ctx.fillStyle = bg;
      drawRoundedRect(ctx, bx, eqBaseY - barH, eqW - 4, barH, 3);
      ctx.fill();
    }
    ctx.restore();

    // Horizon Glow Line dividing LED wall & 3D Perspective Stage Runway
    ctx.save();
    const horizonY = 176;
    const hg = ctx.createRadialGradient(STAGE_W / 2, horizonY, 10, STAGE_W / 2, horizonY, 240);
    hg.addColorStop(0, isUO ? 'rgba(255, 140, 26, 0.55)' : isFever ? 'rgba(255, 107, 169, 0.45)' : theme.floorGlow);
    hg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = hg;
    ctx.fillRect(0, horizonY - 70, STAGE_W, 180);

    // 3D Perspective Stage Runway Floor
    const vpX = STAGE_W / 2;
    const vpY = 82; // vanishing point
    const floorGrad = ctx.createLinearGradient(0, horizonY, 0, STAGE_H);
    floorGrad.addColorStop(0, 'rgba(26, 14, 52, 0.72)');
    floorGrad.addColorStop(0.55, 'rgba(18, 10, 38, 0.55)');
    floorGrad.addColorStop(1, 'rgba(10, 6, 22, 0.88)');
    ctx.fillStyle = floorGrad;
    ctx.beginPath();
    ctx.moveTo(56, horizonY);
    ctx.lineTo(STAGE_W - 56, horizonY);
    ctx.lineTo(STAGE_W - 8, STAGE_H);
    ctx.lineTo(8, STAGE_H);
    ctx.closePath();
    ctx.fill();

    // Perspective converging neon lane guides
    const laneColor = isUO ? 'rgba(255, 165, 52, 0.36)' : isFever ? 'rgba(255, 107, 169, 0.34)' : theme.lane;
    ctx.strokeStyle = laneColor;
    ctx.lineWidth = 1.4;
    const bottomXs = [18, 118, 210, 302, 402];
    for (const bx of bottomXs) {
      const t = (horizonY - vpY) / (STAGE_H - vpY);
      const tx = vpX + (bx - vpX) * t;
      ctx.beginPath();
      ctx.moveTo(tx, horizonY);
      ctx.lineTo(bx, STAGE_H);
      ctx.stroke();
    }

    // Scrolling perspective horizontal stage floor beats (exponentially spaced for true 3D speed!)
    const scrollPhase = (s.scrollY % 80) / 80;
    const rows = 10;
    for (let i = 0; i < rows; i++) {
      const f = (i + scrollPhase) / rows;
      const p = f * f; // quadratic perspective spacing
      const y = horizonY + p * (STAGE_H - horizonY);
      const t = (y - vpY) / (STAGE_H - vpY);
      const leftX = vpX + (14 - vpX) * t;
      const rightX = vpX + (STAGE_W - 14 - vpX) * t;
      ctx.globalAlpha = 0.14 + p * 0.42;
      ctx.lineWidth = 1 + p * 1.4;
      ctx.beginPath();
      ctx.moveTo(leftX, y);
      ctx.lineTo(rightX, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Glowing luminous neon stage side rails (perspective!)
    const railCol = isUO ? '#ff7b00' : isFever ? '#ff6ba9' : theme.accent;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = railCol;
    ctx.lineWidth = 3.2;
    ctx.globalAlpha = 0.55 + beatPulse * 0.25;
    ctx.beginPath();
    ctx.moveTo(56, horizonY);
    ctx.lineTo(14, STAGE_H);
    ctx.moveTo(STAGE_W - 56, horizonY);
    ctx.lineTo(STAGE_W - 14, STAGE_H);
    ctx.stroke();
    ctx.restore();
    ctx.restore();

    // Volumetric Sweeping Concert Spotlights (Additive Blending!)
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const sweepA = Math.sin(this.time * 1.35) * 74;
    const sweepB = Math.cos(this.time * 1.15) * 68;
    const drawVolumetricBeam = (ox, sweep, spread, color) => {
      const bg = ctx.createLinearGradient(ox, 0, ox + sweep, STAGE_H * 0.78);
      bg.addColorStop(0, color);
      bg.addColorStop(0.55, color.replace(/[\d.]+\)$/, '0.07)'));
      bg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(ox - 12, 0);
      ctx.lineTo(ox + 12, 0);
      ctx.lineTo(ox + sweep + spread, STAGE_H * 0.78);
      ctx.lineTo(ox + sweep - spread, STAGE_H * 0.78);
      ctx.closePath();
      ctx.fill();
    };
    drawVolumetricBeam(68, sweepA, 96, isUO ? 'rgba(255,140,26,0.26)' : 'rgba(255,216,59,0.16)');
    drawVolumetricBeam(STAGE_W - 68, -sweepB, 96, isFever ? 'rgba(255,107,169,0.26)' : 'rgba(77,225,214,0.15)');
    if (heat >= 1 || isFever || isUO) {
      drawVolumetricBeam(STAGE_W / 2, Math.sin(this.time * 2.1) * 90, 82, 'rgba(182,133,255,0.16)');
    }

    // Floating Atmospheric Stage Bokeh Dust Motes
    const moteCount = 16 + heat * 4;
    for (let i = 0; i < moteCount; i++) {
      const mx = ((i * 67 + Math.sin(this.time * 0.8 + i) * 32) % STAGE_W + STAGE_W) % STAGE_W;
      const my = ((i * 93 + s.scrollY * (0.28 + (i % 3) * 0.1)) % STAGE_H);
      const mr = 1.6 + (i % 3) * 1.3;
      const ma = 0.18 + 0.24 * Math.sin(this.time * 3.2 + i * 1.3);
      ctx.fillStyle = i % 3 === 0 ? `rgba(255,232,128,${ma})` : i % 3 === 1 ? `rgba(77,225,214,${ma})` : `rgba(255,130,190,${ma})`;
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Venue Weather / Sparkles
    if (theme.style === 'rainstreet') {
      ctx.strokeStyle = 'rgba(180, 240, 255, 0.24)';
      ctx.lineWidth = 1.3;
      for (let i = 0; i < 22; i++) {
        const rx = ((i * 73 + this.time * 40) % STAGE_W);
        const ry = ((i * 97 + this.time * 520) % STAGE_H);
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 4, ry + 18);
        ctx.stroke();
      }
    }

    // Mix Call Hype Floor Hologram Text
    if (s.mixTimer > 0) {
      ctx.save();
      ctx.font = '900 26px "Pretendard", "Apple SD Gothic Neo", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255, 162, 66, 0.26)';
      const cy = ((s.scrollY * 0.85) % 210) + 190;
      ctx.fillText('타이가! 파이어! 사이바!', STAGE_W / 2, cy);
      ctx.fillText('화이바! 다이버! 바이바!', STAGE_W / 2, cy + 210);
      ctx.restore();
    }
  }

  drawCrowdSidelines(ctx, s) {
    // Layered glowing audience penlight ocean swaying along the left & right wings!
    const colors = s.uoTimer > 0
      ? ['#ff7b00', '#ffaa2b', '#ff5500']
      : ['#ffd83b', '#4de1d6', '#ff6ba9', '#b685ff'];
    ctx.save();
    for (let i = 0; i < 11; i++) {
      const y = 180 + ((i * 58 + s.scrollY * 0.55) % (STAGE_H - 160));
      const depth = (y - 180) / (STAGE_H - 180);
      const sway = Math.sin(this.time * 8 + i * 0.85) * 0.4;
      const col = colors[i % colors.length];
      for (const side of [0, 1]) {
        const edgeInset = 6 + (1 - depth) * 20;
        const x = side === 0 ? edgeInset : STAGE_W - edgeInset;
        // Audience silhouette bobbing
        ctx.fillStyle = 'rgba(12, 6, 26, 0.65)';
        ctx.beginPath();
        ctx.arc(x, y + 8, 6 + depth * 4, 0, Math.PI * 2);
        ctx.fill();
        // Glowing Kingblade arc
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(side === 0 ? 0.35 + sway : -0.35 - sway);
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = col;
        ctx.lineWidth = 4 + depth * 2;
        ctx.lineCap = 'round';
        ctx.globalAlpha = 0.5 + depth * 0.35;
        ctx.beginPath();
        ctx.moveTo(0, 7);
        ctx.lineTo(0, -10 - depth * 5);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0, 3);
        ctx.lineTo(0, -9 - depth * 4);
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  drawIdleShowcase(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 20; i++) {
      const x = ((i * 79 + this.time * 14) % STAGE_W);
      const y = ((i * 63 + Math.sin(this.time * 1.4 + i) * 24) % STAGE_H);
      const alpha = 0.22 + 0.28 * Math.sin(this.time * 2.8 + i);
      if (i % 2 === 0) {
        drawHeart(ctx, x, y, 5 + (i % 3) * 2, `rgba(255, 220, 95, ${alpha})`);
      } else {
        drawStar(ctx, x, y, 5 + (i % 3) * 2.5, `rgba(77, 225, 214, ${alpha})`);
      }
    }
    ctx.restore();
  }

  drawTelegraphs(ctx, s) {
    if (!s.telegraphs?.length) return;
    for (const t of s.telegraphs) {
      ctx.save();
      const hw = t.width / 2;
      if (t.phase === 'warn') {
        const prog = 1 - Math.max(0, t.timer / Math.max(0.01, t.maxWarn));
        const flash = 0.5 + 0.5 * Math.sin(this.time * 28);
        // Translucent danger corridor
        ctx.fillStyle = `rgba(255, 46, 136, ${0.12 + prog * 0.18})`;
        ctx.fillRect(t.x - hw, 165, t.width, STAGE_H - 165);
        // Converging inner lock-on rails
        const innerW = hw * (1 - prog * 0.72);
        ctx.strokeStyle = `rgba(255, 71, 105, ${0.55 + flash * 0.4})`;
        ctx.lineWidth = 2.4;
        ctx.setLineDash([10, 8]);
        ctx.lineDashOffset = -this.time * 90;
        ctx.strokeRect(t.x - hw, 165, t.width, STAGE_H - 165);
        ctx.setLineDash([]);
        ctx.strokeStyle = '#fff0f6';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(t.x - innerW, 165);
        ctx.lineTo(t.x - innerW, STAGE_H);
        ctx.moveTo(t.x + innerW, 165);
        ctx.lineTo(t.x + innerW, STAGE_H);
        ctx.stroke();

        // Crisp warning badge
        drawRoundedRect(ctx, t.x - 42, 310, 84, 22, 11);
        ctx.fillStyle = 'rgba(72, 8, 36, 0.92)';
        ctx.fill();
        ctx.strokeStyle = '#ff2e88';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.font = '900 10.5px "Pretendard", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffd0e2';
        ctx.fillText('⚠ 빔 주의!!', t.x, 325);
      } else {
        // BLAZING ADDITIVE RIVAL ENCORE BEAM!!
        const fade = Math.max(0, t.timer / Math.max(0.01, t.fireDuration));
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createLinearGradient(t.x - hw * 1.4, 0, t.x + hw * 1.4, 0);
        g.addColorStop(0, 'rgba(255,46,136,0)');
        g.addColorStop(0.25, `rgba(255,46,136,${0.75 * fade})`);
        g.addColorStop(0.5, `rgba(255,255,255,${0.95 * fade})`);
        g.addColorStop(0.75, `rgba(255,46,136,${0.75 * fade})`);
        g.addColorStop(1, 'rgba(255,46,136,0)');
        ctx.fillStyle = g;
        ctx.fillRect(t.x - hw * 1.4, 160, t.width * 1.4, STAGE_H - 160);
      }
      ctx.restore();
    }
  }

  drawHazard(ctx, h) {
    ctx.save();
    ctx.translate(h.x, h.y);
    const hw = h.width / 2;
    const hh = h.height / 2;

    if (h.type === 'cable') {
      // High-voltage crackling neon cable with animated sparks
      ctx.shadowColor = '#ff526b';
      ctx.shadowBlur = 10;
      ctx.strokeStyle = '#ff3860';
      ctx.lineWidth = 6.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-hw, 0);
      for (let x = -hw; x <= hw; x += 12) {
        ctx.lineTo(x, Math.sin(x * 0.18 + h.pulse) * 6.5);
      }
      ctx.stroke();
      ctx.strokeStyle = '#fff2a6';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      // Electric spark stars at ends
      drawStar(ctx, -hw, 0, 5.5 + Math.sin(h.pulse * 2) * 2, '#ffd83b');
      drawStar(ctx, hw, 0, 5.5 + Math.cos(h.pulse * 2) * 2, '#ffd83b');
      ctx.shadowBlur = 0;
      ctx.font = '800 10px "Pretendard", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe5ea';
      ctx.fillText('⚡ 케이블', 0, -11);
    } else if (h.type === 'coffee') {
      // Glossy iced americano puddle with ice cubes & highlight!
      const cg = ctx.createRadialGradient(-8, -2, 4, 0, 4, hw);
      cg.addColorStop(0, 'rgba(154, 96, 56, 0.92)');
      cg.addColorStop(1, 'rgba(62, 31, 14, 0.92)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.ellipse(0, 4, hw, hh * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 224, 188, 0.78)';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Floating translucent ice cubes
      ctx.fillStyle = 'rgba(225, 246, 255, 0.62)';
      drawRoundedRect(ctx, -16, -4, 10, 10, 2);
      ctx.fill();
      drawRoundedRect(ctx, 8, 1, 9, 9, 2);
      ctx.fill();
      ctx.font = '800 10px "Pretendard", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff2df';
      ctx.fillText('☕ 아아', 0, 6);
    } else if (h.type === 'howling') {
      // Concentric pulsing acoustic distortion wave!
      const r = 1 + 0.08 * Math.sin(h.pulse * 2.2);
      ctx.scale(r, r);
      const hg = ctx.createLinearGradient(-hw, 0, hw, 0);
      hg.addColorStop(0, 'rgba(255, 59, 92, 0.15)');
      hg.addColorStop(0.5, 'rgba(255, 59, 92, 0.55)');
      hg.addColorStop(1, 'rgba(255, 59, 92, 0.15)');
      drawRoundedRect(ctx, -hw, -hh, h.width, h.height, 14);
      ctx.fillStyle = hg;
      ctx.fill();
      ctx.strokeStyle = '#ff4d7d';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      // Inner jagged audio waveform
      ctx.strokeStyle = '#ffe5ec';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = -hw + 12; x <= hw - 12; x += 8) {
        const wy = Math.sin(x * 0.4 + h.pulse * 3) * (hh * 0.52);
        if (x === -hw + 12) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    } else if (h.type === 'rival_wave') {
      // Signature per-rival-team stylized projectiles!
      const col = h.color || '#e838b5';
      ctx.save();
      ctx.shadowColor = col;
      ctx.shadowBlur = 14;
      if (h.style === 'cyber') {
        // Neon Blade: Razor-sharp Cyber Diamond Shard!
        ctx.beginPath();
        ctx.moveTo(0, hh * 1.15);
        ctx.lineTo(-hw * 0.88, 0);
        ctx.lineTo(0, -hh * 0.95);
        ctx.lineTo(hw * 0.88, 0);
        ctx.closePath();
        const cg = ctx.createLinearGradient(0, -hh, 0, hh);
        cg.addColorStop(0, '#ffffff');
        cg.addColorStop(0.5, col);
        cg.addColorStop(1, '#6366f1');
        ctx.fillStyle = cg;
        ctx.fill();
        ctx.strokeStyle = '#e0faff';
        ctx.lineWidth = 1.8;
        ctx.stroke();
      } else if (h.style === 'flame') {
        // Crimson Hearts: Blazing Fire Chord Comet!
        const fg = ctx.createRadialGradient(0, 2, 3, 0, 0, hw * 0.72);
        fg.addColorStop(0, '#fff7cc');
        fg.addColorStop(0.45, '#ff8a2b');
        fg.addColorStop(1, '#ff1e56');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.moveTo(0, hh * 1.2);
        ctx.quadraticCurveTo(-hw * 0.82, 0, -hw * 0.36, -hh * 1.1);
        ctx.lineTo(0, -hh * 0.45);
        ctx.lineTo(hw * 0.36, -hh * 1.1);
        ctx.quadraticCurveTo(hw * 0.82, 0, 0, hh * 1.2);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#ffe875';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      } else if (h.style === 'moon') {
        // Eclipse Moon: Rotating Crescent Moon Mandala Blade!
        ctx.rotate(this.time * 7 * (h.curveSpin >= 0 ? 1 : -1));
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(0, 0, hw * 0.56, 0.35, Math.PI * 2 - 0.35);
        ctx.arc(hw * 0.18, 0, hw * 0.4, Math.PI * 2 - 0.55, 0.55, true);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#f3e8ff';
        ctx.lineWidth = 1.8;
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(-hw, -hh * 0.55);
        ctx.quadraticCurveTo(0, hh * 1.4, hw, -hh * 0.55);
        ctx.quadraticCurveTo(0, hh * 0.25, -hw, -hh * 0.55);
        ctx.closePath();
        const wg = ctx.createLinearGradient(0, -hh, 0, hh);
        wg.addColorStop(0, col);
        wg.addColorStop(0.65, '#ffffff');
        wg.addColorStop(1, col);
        ctx.fillStyle = wg;
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
      ctx.restore();
    } else {
      // Holographic black-and-gold animated barrier gate!
      drawRoundedRect(ctx, -hw, -hh, h.width, h.height, 9);
      ctx.fillStyle = 'rgba(28, 20, 44, 0.92)';
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = 'rgba(255, 190, 46, 0.26)';
      const offset = (this.time * 40) % 20;
      for (let sx = -hw - 20 + offset; sx < hw + 20; sx += 20) {
        ctx.beginPath();
        ctx.moveTo(sx, -hh);
        ctx.lineTo(sx + 10, -hh);
        ctx.lineTo(sx - 2, hh);
        ctx.lineTo(sx - 12, hh);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      drawRoundedRect(ctx, -hw, -hh, h.width, h.height, 9);
      ctx.strokeStyle = '#ffb703';
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.font = '900 10.5px "Pretendard", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe875';
      ctx.fillText('🚫 촬영금지', 0, 4);
    }

    ctx.restore();
  }

  drawItem(ctx, item) {
    const def = ITEM_TYPES[item.type];
    const bobY = Math.sin(item.bob) * 4.5;
    ctx.save();
    ctx.translate(item.x, item.y + bobY);

    // Additive radiant neon halo
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, item.radius + 14);
    g.addColorStop(0, def.accent);
    g.addColorStop(0.45, def.color);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, item.radius + 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Glossy glass jewel badge
    const bg = ctx.createLinearGradient(0, -item.radius, 0, item.radius);
    bg.addColorStop(0, '#2c1e4f');
    bg.addColorStop(1, '#120b24');
    ctx.fillStyle = bg;
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, item.radius - 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Specular glass highlight arc
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.ellipse(0, -item.radius * 0.42, item.radius * 0.58, item.radius * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();

    // Item artwork
    ctx.save();
    if (item.type === 'kingblade' || item.type === 'uo') {
      ctx.rotate(-0.45);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(-3, 3, 6, 9);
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
      ctx.fillStyle = '#ffbe4d';
      drawRoundedRect(ctx, -7, -9, 14, 19, 5);
      ctx.fill();
      ctx.fillStyle = '#fff7e0';
      ctx.fillRect(-4, -12, 8, 4);
      drawHeart(ctx, 0, 2, 4.5, '#ff5c8a');
    }
    ctx.restore();

    ctx.font = '800 10.5px "Pretendard", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = 'rgba(15, 10, 30, 0.92)';
    ctx.lineWidth = 3;
    ctx.strokeText(def.short, 0, item.radius + 14);
    ctx.fillText(def.short, 0, item.radius + 14);

    ctx.restore();
  }

  drawOtaku(ctx, o, s) {
    ctx.save();
    ctx.translate(o.x, o.y);

    // Stay 100% opaque for first 68% of convertTimer so emotional shifts read effortlessly!
    let alpha = 1;
    if (o.converted) {
      const maxT = o.convertMaxTimer || 1.65;
      const frac = Math.max(0, o.convertTimer / maxT);
      alpha = frac > 0.32 ? 1 : frac / 0.32;
    }
    ctx.globalAlpha = alpha;
    if (o.hitFlash > 0) {
      ctx.scale(1.13, 0.9);
    }

    const r = o.radius;
    const sway = Math.sin(this.time * 9 + o.wavePhase) * 0.28;

    // ==================== RIVAL IDOL BOSS (HEADLINER PRESENTATION!) ====================
    if (o.bossIdolId && IDOLS[o.bossIdolId]) {
      const idol = IDOLS[o.bossIdolId];
      const aff = AFFINITIES[idol.affinity] || AFFINITIES.cool;
      const team = RIVAL_TEAMS[s.rivalTeamId];
      const bossCol = team?.color || idol.color;
      const bob = Math.sin(this.time * 5.2 + o.wavePhase) * 4;

      // Rotating concert magic pedestal beneath Rival Boss
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const rg = ctx.createRadialGradient(0, 12, 8, 0, 12, r + 26);
      rg.addColorStop(0, bossCol);
      rg.addColorStop(0.55, 'rgba(255,255,255,0.12)');
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.globalAlpha = 0.42 * alpha;
      ctx.beginPath();
      ctx.arc(0, 6, r + 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Rotating segmented stage ring
      ctx.save();
      ctx.translate(0, r * 0.72);
      ctx.scale(1, 0.34);
      ctx.rotate(this.time * (s.bossPhase >= 3 ? 3.2 : 1.6));
      ctx.strokeStyle = s.bossPhase >= 3 ? '#ff4769' : bossCol;
      ctx.lineWidth = 4;
      ctx.setLineDash([16, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, r + 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      const img = this.sprites[o.bossIdolId];
      if (img && img.complete && img.naturalWidth > 0) {
        const dh = 100;
        const dw = dh * (img.naturalWidth / img.naturalHeight);
        ctx.save();
        ctx.shadowColor = bossCol;
        ctx.shadowBlur = s.bossPhase >= 2 ? 18 : 10;
        ctx.drawImage(img, -dw / 2, -dh / 2 - 6 + bob, dw, dh);
        ctx.restore();
      }

      // Glossy Boss Nameplate + Affinity Badge
      ctx.font = '900 11px "Pretendard", sans-serif';
      ctx.textAlign = 'center';
      drawRoundedRect(ctx, -50, r + 4, 100, 20, 10);
      ctx.fillStyle = 'rgba(16, 8, 32, 0.94)';
      ctx.fill();
      ctx.strokeStyle = idol.color;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.fillText(`${aff.icon} ${idol.name}`, 0, r + 18);

      if (o.speech) {
        ctx.font = '800 11px "Pretendard", sans-serif';
        const tw = Math.min(STAGE_W - 24, ctx.measureText(o.speech).width + 18);
        const minBx = -o.x + 8;
        const maxBx = STAGE_W - o.x - tw - 8;
        const bx = Math.max(minBx, Math.min(maxBx, -tw / 2));
        drawRoundedRect(ctx, bx, -r - 32 + bob, tw, 22, 11);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
        ctx.fill();
        ctx.strokeStyle = bossCol;
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.fillStyle = '#24143a';
        ctx.fillText(o.speech, bx + tw / 2, -r - 17 + bob, tw - 10);
      }
      ctx.restore();
      return;
    }

    // Soft grounded stage shadow
    ctx.fillStyle = 'rgba(8, 4, 18, 0.42)';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.62, r * 0.68, r * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Camera (찍덕) DSLR focus ring indicator!
    if (o.type === 'camera' && !o.converted) {
      const focused = Math.sin((o.focusPhase || 0) * 4.5) > 0.35;
      ctx.strokeStyle = focused ? '#38bdf8' : 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = focused ? 3.2 : 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, r + (focused ? 9 : 4), 0, Math.PI * 2);
      ctx.stroke();
      if (focused) {
        ctx.font = '900 10px "Pretendard", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#38bdf8';
        ctx.fillText('📸 초점 ON!', 0, -r - 10);
      }
    }

    // Tempted / VIP Neka / Wavering / Rescued status halos
    if (o.mood === 'tempted' && !o.converted) {
      const denom = o.type === 'neka' ? 3.5 : 2.8;
      const ratio = Math.max(0, Math.min(1, (o.temptTimer || 0) / denom));
      ctx.save();
      ctx.strokeStyle = '#ff2e88';
      ctx.lineWidth = o.type === 'neka' ? 5 : 4;
      ctx.beginPath();
      ctx.arc(0, 0, r + 11, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 46, 136, 0.22)';
      ctx.beginPath();
      ctx.arc(0, 0, r + 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (o.type === 'neka' && !o.converted) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const pulse = 0.72 + 0.28 * Math.sin(this.time * 7);
      const rg = ctx.createRadialGradient(0, 0, 8, 0, 0, r + 26);
      rg.addColorStop(0, `rgba(255, 223, 77, ${0.46 * pulse})`);
      rg.addColorStop(0.65, `rgba(255, 190, 46, ${0.2 * pulse})`);
      rg.addColorStop(1, 'rgba(255, 223, 77, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(0, 0, r + 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.strokeStyle = '#ffdf4d';
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 5]);
      ctx.lineDashOffset = -this.time * 30;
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

    if (o.type === 'oshihen' && !o.converted) {
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, r + 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // DD color-match ring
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
        ctx.font = '900 10px "Pretendard", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = stickColor;
        ctx.fillText('★ 저격!', 0, -r - 10);
      }
    } else if (o.type === 'uo_fan') {
      stickColor = '#ff7b00';
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255, 123, 0, 0.28)';
      ctx.beginPath();
      ctx.arc(0, 0, r + 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (o.type === 'mix') {
      stickColor = '#ff8a3d';
    } else if (o.type === 'frontrow') {
      stickColor = '#ffd83b';
    }

    // Render 3D Soft-Vinyl Chibi Otaku Sprite (cohesive AAA look matching our 15 idols!)
    const otakuImg = this.getOtakuSprite(o);
    if (otakuImg && otakuImg.complete && otakuImg.naturalWidth > 0) {
      const bob = Math.sin(this.time * 8 + o.wavePhase) * 2.5;
      const dh = o.type === 'neka' ? 88 : o.isBoss ? 86 : o.type === 'kogi' || o.type === 'cheki_whale' ? 72 : 64;
      const dw = dh * (otakuImg.naturalWidth / otakuImg.naturalHeight);
      ctx.save();
      ctx.rotate(sway * 0.25);
      if (o.type === 'neka') {
        ctx.shadowColor = o.mood === 'tempted' ? '#ff2e88' : '#ffdf4d';
        ctx.shadowBlur = 16;
      } else if (o.converted) {
        ctx.shadowColor = '#ffd83b';
        ctx.shadowBlur = 12;
      }
      ctx.drawImage(otakuImg, -dw / 2, -dh / 2 + bob, dw, dh);
      ctx.restore();

      // Overlay cute floating hearts when converted, broken heart if stolen, sweat if tempted!
      if (o.mood === 'stolen') {
        ctx.font = '900 18px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('💔', 0, -r * 0.85);
      } else if (o.converted) {
        drawHeart(ctx, -14, -r * 0.78, 6, '#ff4d8d', '#fff');
        drawHeart(ctx, 14, -r * 0.92, 5, '#ffd83b', '#fff');
      } else if (o.mood === 'tempted') {
        ctx.font = '900 15px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('💦', r * 0.62, -r * 0.55);
      }
    } else {
      // Lightweight fallback while PNG loads
      ctx.fillStyle = OTAKU_TYPES[o.type]?.color || '#ffd83b';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.65, 0, Math.PI * 2);
      ctx.fill();
    }

    // VIP Neka persistent Name & Location Pill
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

    // Mini conversion progress bar for multi-hit fans
    if (!o.converted && o.maxHp > 1 && !o.isBoss) {
      const bw = r * 1.3;
      const pct = Math.max(0, o.hp / o.maxHp);
      ctx.fillStyle = 'rgba(15, 10, 30, 0.78)';
      drawRoundedRect(ctx, -bw / 2, r + 4, bw, 5, 3);
      ctx.fill();
      ctx.fillStyle = o.type === 'neka' ? '#ffdf4d' : o.type === 'jijang' ? '#ffd83b' : '#ff6ba9';
      drawRoundedRect(ctx, -bw / 2, r + 4, bw * (1 - pct), 5, 3);
      ctx.fill();
    }

    // High-contrast mood-coded speech bubble (edge-clamped & boss-safe!)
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
      const minBx = -o.x + 8;
      const maxBx = STAGE_W - o.x - tw - 8;
      const bx = Math.max(minBx, Math.min(maxBx, -tw / 2));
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
    const isDanger = neka.mood === 'tempted';
    ctx.globalCompositeOperation = 'lighter';
    const beamGrad = ctx.createLinearGradient(neka.x, 120, neka.x, PLAYER_Y - 30);
    beamGrad.addColorStop(0, isDanger ? 'rgba(255, 46, 136, 0.25)' : 'rgba(255, 223, 77, 0.2)');
    beamGrad.addColorStop(0.6, isDanger ? 'rgba(255, 46, 136, 0.08)' : 'rgba(255, 223, 77, 0.07)');
    beamGrad.addColorStop(1, 'rgba(255, 223, 77, 0)');
    ctx.fillStyle = beamGrad;
    ctx.fillRect(neka.x - 38, 120, 76, PLAYER_Y - 150);
    ctx.globalCompositeOperation = 'source-over';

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
      const gy = Math.max(290, py - 76);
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
    // Glowing neon comet trail behind every Res heart!
    const tx = b.prevX ?? b.x;
    const ty = (b.prevY ?? b.y) + 18;
    ctx.globalCompositeOperation = 'lighter';
    const tg = ctx.createLinearGradient(b.x, b.y, tx, ty);
    tg.addColorStop(0, b.color);
    tg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.strokeStyle = tg;
    ctx.lineWidth = b.radius * (b.frontHot ? 0.95 : 0.72);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(tx, ty);
    ctx.stroke();

    // Soft outer bloom orb
    ctx.fillStyle = b.color;
    ctx.globalAlpha = 0.28;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius * 1.45, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    drawHeart(ctx, b.x, b.y, b.radius * 1.05, b.color, b.frontHot ? '#e0ffff' : '#ffffff');
    ctx.restore();
  }

  drawSkillWaves(ctx, s) {
    const py = s.playerY ?? PLAYER_Y;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (s.rabiWaveFlash > 0) {
      const prog = 1 - s.rabiWaveFlash / 0.7;
      ctx.strokeStyle = `rgba(182, 133, 255, ${(1 - prog) * 0.85})`;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(s.playerX, py, 40 + prog * 360, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (s.cocoSparkFlash > 0) {
      const prog = 1 - s.cocoSparkFlash / 0.65;
      ctx.strokeStyle = `rgba(255, 138, 43, ${(1 - prog) * 0.92})`;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(s.playerX, py, 30 + prog * 340, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (s.miyuHealFlash > 0) {
      const prog = 1 - s.miyuHealFlash / 0.8;
      ctx.strokeStyle = `rgba(217, 228, 255, ${(1 - prog) * 0.88})`;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(s.playerX, py, 34 + prog * 180, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (s.serenaBeamFlash > 0) {
      const prog = 1 - s.serenaBeamFlash / 0.75;
      ctx.strokeStyle = `rgba(157, 78, 221, ${(1 - prog) * 0.92})`;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(s.playerX, py, 30 + prog * 400, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (s.gritFlash > 0) {
      const prog = 1 - s.gritFlash / 1.15;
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
      ctx.strokeStyle = `rgba(255, 190, 46, ${(1 - prog) * 0.78})`;
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, STAGE_W - 10, STAGE_H - 10);
    }
    ctx.restore();
  }

  drawSquad(ctx, engine, dt = 0.016) {
    const s = engine.state;
    const positions = engine.getFormationPositions();
    const py = s.playerY ?? PLAYER_Y;

    // Record sleek motion afterimages when dashing fast or during Burst/UO!
    const speed = Math.hypot(s.playerVx || 0, s.playerVy || 0);
    this.afterimageTimer -= dt;
    if ((speed > 260 || s.uoTimer > 0 || s.feverTimer > 0) && this.afterimageTimer <= 0) {
      this.afterimageTimer = 0.055;
      this.afterimages.push({
        x: s.playerX,
        y: py,
        color: s.uoTimer > 0 ? '#ff7b00' : s.feverTimer > 0 ? '#ff6ba9' : '#ffd83b',
        life: 0.22,
        maxLife: 0.22
      });
      if (this.afterimages.length > 8) this.afterimages.shift();
    }
    for (const af of this.afterimages) {
      af.life -= dt;
      if (af.life <= 0) continue;
      const a = (af.life / af.maxLife) * 0.34;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = a;
      ctx.fillStyle = af.color;
      ctx.beginPath();
      ctx.ellipse(af.x, af.y + 8, 28, 34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    this.afterimages = this.afterimages.filter(af => af.life > 0);

    // Front-Row Sweet Spot Hologram Aura (when bravely pushing forward y <= 445!)
    if (s.frontRowHot) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const pulse = 0.7 + 0.3 * Math.sin(this.time * 12);
      ctx.strokeStyle = `rgba(77, 225, 214, ${0.72 * pulse})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(s.playerX, py + 36, 48, 15, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
      ctx.font = '900 9.5px "Pretendard", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#8ef9f3';
      ctx.fillText('⚡ 최전열 ×1.25', s.playerX, py + 58);
      ctx.restore();
    }

    // Graze Electric Spark Ring
    if (s.grazeFlash > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const a = s.grazeFlash / 0.28;
      ctx.strokeStyle = `rgba(56, 189, 248, ${a * 0.9})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(s.playerX, py, 44 + (1 - a) * 24, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Chusi Competitive Spirit golden flame aura during boss fights after revival!
    if (s.bossActive && s.gritRevives > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const pulse = 0.55 + 0.35 * Math.sin(this.time * 10);
      const rg = ctx.createRadialGradient(s.playerX, py + 4, 8, s.playerX, py + 4, 58);
      rg.addColorStop(0, `rgba(255, 216, 59, ${0.46 * pulse})`);
      rg.addColorStop(0.6, `rgba(255, 115, 36, ${0.28 * pulse})`);
      rg.addColorStop(1, 'rgba(255, 115, 36, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(s.playerX, py + 4, 58, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Magnet aura ring
    if (s.magnetTimer > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(77, 225, 214, 0.52)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.arc(s.playerX, py, 64 + Math.sin(this.time * 8) * 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    const blink = s.invulnTimer > 0 && Math.floor(this.time * 16) % 2 === 0;
    if (blink) ctx.globalAlpha = 0.55;

    const ordered = [...positions].sort((a, b) => (a.lead ? 1 : 0) - (b.lead ? 1 : 0));

    for (const pos of ordered) {
      const idol = IDOLS[pos.id];
      const isSleighLead = pos.lead && Boolean(s.mountType);
      const bob = Math.sin(this.time * (isSleighLead ? 8.5 : 11) + (pos.lead ? 0 : 1.7)) * (isSleighLead ? 5.5 : 4);
      const tilt = Math.max(-0.22, Math.min(0.22, s.playerVx * (isSleighLead ? 0.00058 : 0.00048)));
      const size = isSleighLead ? 124 : pos.lead ? 92 : 72;

      ctx.save();
      ctx.translate(pos.x, pos.y + bob);

      // Special Rudolph / Sunrise Cloud Sleigh glowing jet wake underneath!
      if (isSleighLead) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const trailCol = s.mountType === 'rudolph' ? 'rgba(255, 75, 110, 0.45)' : 'rgba(255, 216, 59, 0.52)';
        const trailGrad = ctx.createRadialGradient(0, size * 0.38, 6, 0, size * 0.42, size * 0.62);
        trailGrad.addColorStop(0, trailCol);
        trailGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = trailGrad;
        ctx.beginPath();
        ctx.ellipse(0, size * 0.4, size * 0.58, size * 0.24, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Luminous concert spotlight pedestal beneath boots
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = isSleighLead ? (s.mountType === 'rudolph' ? '#ff4b6e' : '#ffd83b') : idol.color;
      ctx.globalAlpha = (blink ? 0.16 : 0.34);
      ctx.beginPath();
      ctx.ellipse(0, size * 0.44, size * 0.46, size * 0.15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.globalAlpha = blink ? 0.55 : 1;

      ctx.rotate(tilt);

      const img = pos.id === 'chusi' ? this.getChusiSprite(s) : this.sprites[pos.id];
      if (img && img.complete && img.naturalWidth > 0) {
        const aspect = img.naturalWidth / img.naturalHeight;
        const dh = size;
        const dw = dh * aspect;
        ctx.shadowColor = idol.color;
        ctx.shadowBlur = pos.lead ? 12 : 6;
        ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
      } else {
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

    // Protective In-Ear Shield glossy dome
    if (s.shield > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(77, 225, 214, 0.88)';
      ctx.fillStyle = 'rgba(77, 225, 214, 0.13)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(s.playerX, py + 2, 46 + Math.sin(this.time * 6) * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  updateAndDrawShockwaves(ctx, dt) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const sw of this.shockwaves) {
      sw.life -= dt;
      if (sw.life <= 0) continue;
      const prog = 1 - sw.life / sw.maxLife;
      const ease = 1 - (1 - prog) * (1 - prog);
      ctx.strokeStyle = sw.color;
      ctx.globalAlpha = (1 - prog) * 0.85;
      ctx.lineWidth = Math.max(1, sw.lineWidth * (1 - prog * 0.65));
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, 8 + ease * sw.maxRadius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    this.shockwaves = this.shockwaves.filter(sw => sw.life > 0);
  }

  updateAndDrawParticles(ctx, dt) {
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.kind === 'confetti' ? 210 : 120) * dt;
      if (p.kind === 'confetti') {
        p.vx *= 0.97;
        p.rot += p.vrot * dt;
      }
      const a = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      if (p.kind === 'heart') {
        drawHeart(ctx, p.x, p.y, p.size, p.color);
      } else if (p.kind === 'star') {
        ctx.globalCompositeOperation = 'lighter';
        drawStar(ctx, p.x, p.y, p.size * 1.4, p.color);
      } else if (p.kind === 'confetti') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size, -p.size * 0.45, p.size * 2, p.size * 0.9);
      } else {
        ctx.globalCompositeOperation = 'lighter';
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
      const popScale = p.life > p.maxLife - 0.12 ? 1 + ((p.life - (p.maxLife - 0.12)) / 0.12) * 0.22 : 1;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(p.x, p.y);
      ctx.scale(popScale, popScale);
      ctx.font = `900 ${p.size}px "Pretendard", "Apple SD Gothic Neo", sans-serif`;
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(18, 10, 35, 0.94)';
      ctx.lineWidth = 4;
      ctx.strokeText(p.text, 0, 0);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, 0, 0);
      ctx.restore();
    }
  }

  drawCutIn(ctx, cutIn, s = null) {
    // Full-width Diagonal Anime Idol Cut-In Banner!!
    const prog = 1 - cutIn.timer / Math.max(0.01, cutIn.maxTimer);
    const enter = Math.min(1, prog / 0.16);
    const exit = prog > 0.78 ? Math.max(0, 1 - (prog - 0.78) / 0.22) : 1;
    const easeEnter = 1 - (1 - enter) * (1 - enter);
    const alpha = Math.min(enter, exit);
    const col = cutIn.color || '#ffd83b';
    const bandY = 300;
    const bandH = 92;

    ctx.save();
    ctx.globalAlpha = alpha;
    // Slight diagonal slash clip
    ctx.beginPath();
    ctx.moveTo(0, bandY + 12);
    ctx.lineTo(STAGE_W, bandY - 12);
    ctx.lineTo(STAGE_W, bandY + bandH - 12);
    ctx.lineTo(0, bandY + bandH + 12);
    ctx.closePath();

    const bg = ctx.createLinearGradient(0, bandY, STAGE_W, bandY + bandH);
    bg.addColorStop(0, 'rgba(18, 8, 36, 0.95)');
    bg.addColorStop(0.55, 'rgba(38, 16, 68, 0.94)');
    bg.addColorStop(1, 'rgba(18, 8, 36, 0.92)');
    ctx.fillStyle = bg;
    ctx.fill();

    ctx.save();
    ctx.clip();
    // Racing anime speed-lines inside cut-in strip
    ctx.strokeStyle = col;
    ctx.globalAlpha = 0.28 * alpha;
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 10; i++) {
      const ly = bandY + (i * 11) - 6;
      const lx = ((this.time * 750 + i * 67) % (STAGE_W + 140)) - 140;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx + 120, ly - 7);
      ctx.stroke();
    }
    // Dramatic Idol 3D Chibi Portrait sliding in from left!
    const img = cutIn.idolId === 'chusi' ? this.getChusiSprite(s) : this.sprites[cutIn.idolId];
    if (img && img.complete && img.naturalWidth > 0) {
      const dh = 136;
      const dw = dh * (img.naturalWidth / img.naturalHeight);
      const px = -40 + easeEnter * 105;
      ctx.globalAlpha = alpha;
      ctx.shadowColor = col;
      ctx.shadowBlur = 18;
      ctx.drawImage(img, px - dw / 2, bandY + bandH / 2 - dh / 2 + 8, dw, dh);
    }
    ctx.restore();

    // Glowing neon top & bottom diagonal trim
    ctx.strokeStyle = col;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(0, bandY + 12);
    ctx.lineTo(STAGE_W, bandY - 12);
    ctx.moveTo(0, bandY + bandH + 12);
    ctx.lineTo(STAGE_W, bandY + bandH - 12);
    ctx.stroke();

    // Bold Anime Cut-In Typography sliding from right
    const tx = STAGE_W * 0.62 + (1 - easeEnter) * 90;
    ctx.font = '900 19px "Pretendard", "Apple SD Gothic Neo", sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(12, 4, 24, 0.95)';
    ctx.lineWidth = 5;
    ctx.strokeText(cutIn.title, tx, bandY + 42);
    ctx.fillStyle = col;
    ctx.fillText(cutIn.title, tx, bandY + 42);

    if (cutIn.sub) {
      ctx.font = '800 11.5px "Pretendard", sans-serif';
      ctx.fillStyle = '#fff';
      ctx.fillText(cutIn.sub, tx, bandY + 65, 250);
    }
    ctx.restore();
  }

  drawBanner(ctx, s) {
    const a = Math.min(1, s.bannerTimer * 2.2);
    ctx.save();
    ctx.globalAlpha = a;
    const y = 264;
    drawRoundedRect(ctx, 22, y, STAGE_W - 44, 66, 18);
    const bg = ctx.createLinearGradient(22, y, STAGE_W - 22, y + 66);
    bg.addColorStop(0, 'rgba(24, 12, 48, 0.92)');
    bg.addColorStop(1, 'rgba(42, 18, 72, 0.9)');
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = s.bannerColor || '#ffd83b';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.font = '900 17.5px "Pretendard", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = s.bannerColor || '#ffd83b';
    ctx.fillText(s.bannerText, STAGE_W / 2, y + 29, STAGE_W - 68);

    if (s.bannerSub) {
      ctx.font = '700 12px "Pretendard", sans-serif';
      ctx.fillStyle = '#f4eeff';
      ctx.fillText(s.bannerSub, STAGE_W / 2, y + 50, STAGE_W - 68);
    }
    ctx.restore();
  }

  drawBurstOverlay(ctx, s) {
    ctx.save();
    const isUO = s.uoTimer > 0;
    const isFever = s.feverTimer > 0;
    const col = isUO ? 'rgba(255, 165, 50, 0.48)' : isFever ? 'rgba(255, 130, 195, 0.45)' : 'rgba(77, 225, 214, 0.25)';
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = col;
    ctx.lineWidth = isUO || isFever ? 2.6 : 1.6;
    const count = isUO || isFever ? 14 : 6;
    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? 10 + (i * 5) % 28 : STAGE_W - 10 - (i * 5) % 28;
      const y = ((this.time * (isUO || isFever ? 1050 : 720) + i * 83) % (STAGE_H + 120)) - 60;
      ctx.beginPath();
      ctx.moveTo(side, y);
      ctx.lineTo(side, y + 52);
      ctx.stroke();
    }
    if (isUO || isFever) {
      ctx.strokeStyle = isUO ? '#ff7b00' : '#ff6ba9';
      ctx.lineWidth = 6;
      ctx.globalAlpha = 0.55 + 0.25 * Math.sin(this.time * 16);
      ctx.strokeRect(3, 3, STAGE_W - 6, STAGE_H - 6);
    }
    ctx.restore();
  }
}
