import {
  IDOLS,
  OTAKU_TYPES,
  ITEM_TYPES,
  HAZARD_TYPES,
  CHAPTERS,
  CHEKI_POSES
} from './data.js';
import { getTourWave, dailyFortune } from './journey.js';

export const STAGE_W = 420;
export const STAGE_H = 760;
export const PLAYER_Y = 612;
const DD_COLORS = ['#ffd83b', '#4de1d6', '#ff6ba9', '#b685ff', '#ff526b'];

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const dist2 = (ax, ay, bx, by) => {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
};

function weightedPick(weights, rand = Math.random) {
  const entries = Object.entries(weights).filter(([, w]) => w > 0);
  const total = entries.reduce((sum, [, w]) => sum + w, 0);
  if (total <= 0) return entries[0]?.[0] || 'oshi';
  let cursor = rand() * total;
  for (const [key, w] of entries) {
    cursor -= w;
    if (cursor <= 0) return key;
  }
  return entries[entries.length - 1][0];
}

export class LiveRushEngine {
  constructor(onEvent = () => {}) {
    this.onEvent = onEvent;
    this.nextId = 1;
    this.state = this.createEmptyState();
  }

  createEmptyState() {
    return {
      mode: 'idle', // idle | play | pause | cheki | clear | fail
      kind: 'story', // story | tour
      chapterIndex: 0,
      waveIndex: 0,
      tourRun: null,
      fortune: dailyFortune(),
      stageConfig: CHAPTERS[0],
      elapsed: 0,
      stageTime: 0,
      scrollY: 0,
      // Player
      playerX: STAGE_W / 2,
      targetX: STAGE_W / 2,
      playerVx: 0,
      hp: 3,
      maxHp: 3,
      shield: 0,
      invulnTimer: 0,
      kingbladeLv: 1,
      fever: 0,
      uoTimer: 0,
      feverTimer: 0,
      mixTimer: 0,
      magnetTimer: 0,
      lunaShieldTimer: 0,
      rabiSyncTimer: 0,
      rabiWaveFlash: 0,
      // Squad formation
      squad: ['chusi'],
      pendingGuest: null,
      guestJoined: false,
      // Stats
      score: 0,
      fans: 0,
      combo: 0,
      maxCombo: 0,
      chekiCount: 0,
      convertedJijang: 0,
      perfectDD: 0,
      uoCount: 0,
      wavesCleared: 0,
      // Entities
      bullets: [],
      otakus: [],
      items: [],
      hazards: [],
      popups: [],
      // Spawners
      fireTimer: 0,
      otakuTimer: 0.6,
      itemTimer: 2.2,
      hazardTimer: 3.0,
      // Boss / Climax
      bossActive: false,
      bossDefeated: false,
      bossTitle: '',
      bossSubtitle: '',
      bossMaxHp: 0,
      bossHp: 0,
      bossBannerTimer: 0,
      // Cheki bonus time
      chekiTimer: 0,
      chekiSnaps: 0,
      chekiBonusScore: 0,
      chekiPoseIndex: 0,
      // Feedback banners
      bannerText: '',
      bannerSub: '',
      bannerColor: '#ffd83b',
      bannerTimer: 0,
      shakeTimer: 0,
      shakePower: 0,
      // Keyboard flags
      moveLeft: false,
      moveRight: false
    };
  }

  emit(event) {
    try {
      this.onEvent(event);
    } catch (_) {
      // Keep simulation resilient to UI listener errors
    }
  }

  startStory(chapterIndex, squadIds = ['chusi'], fortune = dailyFortune()) {
    const idx = clamp(Math.floor(Number(chapterIndex) || 0), 0, CHAPTERS.length - 1);
    const chapter = CHAPTERS[idx];
    const s = this.createEmptyState();
    s.mode = 'play';
    s.kind = 'story';
    s.chapterIndex = idx;
    s.fortune = fortune || dailyFortune();
    s.stageConfig = chapter;
    // Start with Chusi + unlocked selected squad (except the guest idol who joins dramatically mid-stage!)
    const initialSquad = ['chusi'];
    for (const id of squadIds) {
      if (id !== 'chusi' && IDOLS[id] && id !== chapter.guestIdol && !initialSquad.includes(id)) {
        initialSquad.push(id);
      }
    }
    s.squad = initialSquad.slice(0, 4);
    s.pendingGuest = chapter.guestIdol && !s.squad.includes(chapter.guestIdol) ? chapter.guestIdol : null;
    if (s.squad.includes('luna')) s.shield = 1;
    this.state = s;
    this.showBanner(`CH.${chapter.number} ${chapter.title}`, chapter.venue, chapter.theme.accent, 2.5);
    this.emit({ type: 'start', kind: 'story', chapterIndex: idx, stage: chapter });
  }

  startTour(tourRun, squadIds = ['chusi'], resumeSnapshot = null) {
    const s = this.createEmptyState();
    s.mode = 'play';
    s.kind = 'tour';
    s.tourRun = tourRun;
    s.fortune = tourRun?.fortune || dailyFortune();
    const initialSquad = ['chusi'];
    for (const id of squadIds) {
      if (id !== 'chusi' && IDOLS[id] && !initialSquad.includes(id)) initialSquad.push(id);
    }
    s.squad = initialSquad.slice(0, 4);
    if (resumeSnapshot && Number.isFinite(resumeSnapshot.waveIndex)) {
      s.waveIndex = Math.max(0, Math.floor(resumeSnapshot.waveIndex));
      s.score = Math.max(0, Math.floor(resumeSnapshot.score || 0));
      s.fans = Math.max(0, Math.floor(resumeSnapshot.fans || 0));
      s.chekiCount = Math.max(0, Math.floor(resumeSnapshot.chekiCount || 0));
      s.kingbladeLv = clamp(Math.floor(resumeSnapshot.kingbladeLv || 1), 1, 4);
      s.hp = clamp(Math.floor(resumeSnapshot.hp || 3), 1, 3);
      s.wavesCleared = Math.max(0, Math.floor(resumeSnapshot.wavesCleared || s.waveIndex));
      s.maxCombo = Math.max(0, Math.floor(resumeSnapshot.maxCombo || 0));
    }
    s.stageConfig = getTourWave(s.waveIndex, s.tourRun);
    if (s.squad.includes('luna')) s.shield = 1;
    this.state = s;
    this.showBanner(s.stageConfig.title, `${s.fortune.weekdayTheme.name} · ${s.fortune.weekdayTheme.bonusText}`, s.stageConfig.theme.accent, 2.8);
    this.emit({ type: 'start', kind: 'tour', waveIndex: s.waveIndex, stage: s.stageConfig });
  }

  snapshot() {
    const s = this.state;
    if (s.kind !== 'tour' || !s.tourRun) return null;
    return {
      waveIndex: s.waveIndex,
      score: s.score,
      fans: s.fans,
      chekiCount: s.chekiCount,
      kingbladeLv: s.kingbladeLv,
      hp: s.hp,
      wavesCleared: s.wavesCleared,
      maxCombo: s.maxCombo,
      tourRun: {
        dateKey: s.tourRun.dateKey,
        nonce: s.tourRun.nonce
      }
    };
  }

  pause() {
    if (this.state.mode !== 'play') return false;
    this.state.mode = 'pause';
    this.state.moveLeft = false;
    this.state.moveRight = false;
    return true;
  }

  resume() {
    if (this.state.mode !== 'pause') return false;
    this.state.mode = 'play';
    return true;
  }

  setTargetX(x) {
    this.state.targetX = clamp(x, 38, STAGE_W - 38);
  }

  nudgeX(delta) {
    this.state.targetX = clamp(this.state.targetX + delta, 38, STAGE_W - 38);
  }

  setKeyMove(dir, active) {
    if (dir === 'left') this.state.moveLeft = Boolean(active);
    if (dir === 'right') this.state.moveRight = Boolean(active);
  }

  showBanner(text, sub = '', color = '#ffd83b', duration = 2.0) {
    this.state.bannerText = text;
    this.state.bannerSub = sub;
    this.state.bannerColor = color;
    this.state.bannerTimer = duration;
  }

  addPopup(x, y, text, color = '#fff', size = 16) {
    this.state.popups.push({
      id: this.nextId++,
      x: clamp(x, 48, STAGE_W - 48),
      y: Math.max(114, y),
      text,
      color,
      size,
      life: 0.95,
      maxLife: 0.95
    });
    if (this.state.popups.length > 36) this.state.popups.shift();
  }

  getFormationPositions() {
    const s = this.state;
    const n = s.squad.length;
    const cx = s.playerX;
    const cy = PLAYER_Y;
    if (n === 1) return [{ id: s.squad[0], x: cx, y: cy, lead: true }];
    if (n === 2) {
      return [
        { id: s.squad[0], x: clamp(cx - 24, 34, STAGE_W - 34), y: cy, lead: true },
        { id: s.squad[1], x: clamp(cx + 28, 34, STAGE_W - 34), y: cy + 10, lead: false }
      ];
    }
    if (n === 3) {
      return [
        { id: s.squad[1], x: clamp(cx - 46, 28, STAGE_W - 28), y: cy + 16, lead: false },
        { id: s.squad[0], x: cx, y: cy - 4, lead: true },
        { id: s.squad[2], x: clamp(cx + 46, 28, STAGE_W - 28), y: cy + 16, lead: false }
      ];
    }
    return [
      { id: s.squad[1], x: clamp(cx - 56, 26, STAGE_W - 26), y: cy + 20, lead: false },
      { id: s.squad[0], x: cx, y: cy - 8, lead: true },
      { id: s.squad[2], x: clamp(cx + 56, 26, STAGE_W - 26), y: cy + 20, lead: false },
      { id: s.squad[3], x: cx, y: cy + 36, lead: false }
    ];
  }

  isBurstReady() {
    return this.state.fever >= 100 && this.state.feverTimer <= 0 && this.state.uoTimer <= 0;
  }

  triggerBurst(fromUO = false) {
    const s = this.state;
    if (s.mode !== 'play') return false;
    if (!fromUO && s.fever < 100) return false;

    if (fromUO) {
      s.uoTimer = Math.max(s.uoTimer, 3.8);
      s.uoCount++;
      this.showBanner('울트라 오렌지 (UO) 버스트!!', '무적 돌진 + 전원 즉시 입덕!', '#ff7b00', 2.2);
      this.emit({ type: 'uo_burst' });
    } else {
      s.fever = 0;
      const isUnit = s.squad.length >= 2;
      s.feverTimer = isUnit ? 4.8 : 4.0;
      const label = isUnit
        ? `유닛곡 센터 피버! (${s.squad.length}인 합체)`
        : '츄시 레몬 피버 타임!!';
      const sub = isUnit
        ? `점수 ×${s.squad.length >= 4 ? 3 : 2} · 전 객석 하트 웨이브!`
        : '점수 ×2 · 초고속 레스 난사!';
      this.showBanner(label, sub, isUnit ? '#ff6ba9' : '#ffd83b', 2.4);
      this.emit({ type: 'fever', unit: isUnit, count: s.squad.length });
    }

    s.shakeTimer = 0.35;
    s.shakePower = 7;

    // Instantly convert regular jijang otaku and clear current hazards!
    for (const o of s.otakus) {
      if (!o.converted && o.type === 'jijang') {
        o.hp = 0;
        this.satisfyOtaku(o, true);
      } else if (!o.converted && o.isBoss) {
        o.hp = Math.max(1, o.hp - 3);
        this.addPopup(o.x, o.y - 26, '버스트 대미지!!', '#ff9e2c', 16);
      }
    }
    for (const h of s.hazards) {
      if (!h.destroyed) {
        h.destroyed = true;
        s.score += 120;
        this.addPopup(h.x, h.y, '돌파 +120!', '#ffd83b', 14);
      }
    }
    return true;
  }

  tapCheki() {
    const s = this.state;
    if (s.mode !== 'cheki') return null;
    s.chekiSnaps++;
    s.chekiPoseIndex = (s.chekiPoseIndex + 1) % CHEKI_POSES.length;
    const pose = CHEKI_POSES[s.chekiPoseIndex];
    const mult = 1 + Math.min(2.5, s.chekiCount * 0.18);
    const pts = Math.round(pose.bonus * mult);
    s.chekiBonusScore += pts;
    s.score += pts;
    s.fans += 1;
    s.shakeTimer = 0.08;
    s.shakePower = 3;
    this.emit({ type: 'cheki_snap', pose, points: pts, snaps: s.chekiSnaps });
    return { pose, points: pts, snaps: s.chekiSnaps };
  }

  step(dt) {
    const clampedDt = clamp(Number(dt) || 0, 0, 0.05);
    const s = this.state;

    if (s.mode === 'cheki') {
      s.chekiTimer -= clampedDt;
      if (s.shakeTimer > 0) s.shakeTimer = Math.max(0, s.shakeTimer - clampedDt);
      if (s.chekiTimer <= 0) {
        s.mode = 'clear';
        this.emit({
          type: 'stage_clear',
          kind: s.kind,
          chapterIndex: s.chapterIndex,
          waveIndex: s.waveIndex,
          score: s.score,
          fans: s.fans,
          maxCombo: s.maxCombo,
          chekiCount: s.chekiCount,
          chekiSnaps: s.chekiSnaps,
          chekiBonusScore: s.chekiBonusScore
        });
      }
      return;
    }

    if (s.mode !== 'play') return;

    s.elapsed += clampedDt;
    s.stageTime += clampedDt;

    // Timers
    if (s.invulnTimer > 0) s.invulnTimer = Math.max(0, s.invulnTimer - clampedDt);
    if (s.uoTimer > 0) s.uoTimer = Math.max(0, s.uoTimer - clampedDt);
    if (s.feverTimer > 0) s.feverTimer = Math.max(0, s.feverTimer - clampedDt);
    if (s.mixTimer > 0) s.mixTimer = Math.max(0, s.mixTimer - clampedDt);
    if (s.magnetTimer > 0) s.magnetTimer = Math.max(0, s.magnetTimer - clampedDt);
    if (s.bannerTimer > 0) s.bannerTimer = Math.max(0, s.bannerTimer - clampedDt);
    if (s.bossBannerTimer > 0) s.bossBannerTimer = Math.max(0, s.bossBannerTimer - clampedDt);
    if (s.shakeTimer > 0) s.shakeTimer = Math.max(0, s.shakeTimer - clampedDt);
    if (s.rabiWaveFlash > 0) s.rabiWaveFlash = Math.max(0, s.rabiWaveFlash - clampedDt);

    // Passive skills from squad members
    if (s.squad.includes('luna') && s.shield < 1) {
      s.lunaShieldTimer += clampedDt;
      if (s.lunaShieldTimer >= 13) {
        s.lunaShieldTimer = 0;
        s.shield = 1;
        this.addPopup(s.playerX, PLAYER_Y - 46, '루나 인이어 실드 ON!', '#4de1d6', 15);
        this.emit({ type: 'shield' });
      }
    }

    if (s.squad.includes('rabi')) {
      s.rabiSyncTimer += clampedDt;
      if (s.rabiSyncTimer >= 5.5) {
        s.rabiSyncTimer = 0;
        s.rabiWaveFlash = 0.7;
        let affected = 0;
        for (const o of s.otakus) {
          if (!o.converted && o.type === 'dd') {
            o.ddColorIndex = 0; // Sync to Chusi Yellow!
            o.ddTimer = -2.2;
            affected++;
          }
        }
        if (affected > 0) {
          this.addPopup(s.playerX, PLAYER_Y - 56, '라비 컬러 싱크로!!', '#b685ff', 15);
        }
      }
    }

    // Story mid-stage guest idol dramatic arrival!
    if (s.pendingGuest && !s.guestJoined && s.stageTime >= s.stageConfig.duration * 0.28) {
      s.guestJoined = true;
      const idol = IDOLS[s.pendingGuest];
      s.squad.push(idol.id);
      if (idol.id === 'luna') s.shield = Math.max(1, s.shield);
      this.showBanner(`${idol.name} 무대 합류!!`, `${idol.skillName} 발동!`, idol.color, 2.4);
      this.addPopup(s.playerX, PLAYER_Y - 64, `${idol.name} JOIN!`, idol.color, 18);
      this.emit({ type: 'idol_join', idolId: idol.id });
    }

    // Horizontal movement (smooth & snappy)
    const keySpeed = 430;
    if (s.moveLeft) s.targetX = clamp(s.targetX - keySpeed * clampedDt, 38, STAGE_W - 38);
    if (s.moveRight) s.targetX = clamp(s.targetX + keySpeed * clampedDt, 38, STAGE_W - 38);
    const prevX = s.playerX;
    const follow = 1 - Math.exp(-20 * clampedDt);
    s.playerX += (s.targetX - s.playerX) * follow;
    s.playerVx = (s.playerX - prevX) / Math.max(0.001, clampedDt);

    // Dynamic scroll speed (feels fast and escalates with combo + buffs!)
    const comboBoost = Math.min(0.42, s.combo * 0.012);
    const burstBoost = s.uoTimer > 0 ? 0.62 : s.feverTimer > 0 ? 0.38 : 0;
    const mixBoost = s.mixTimer > 0 ? 0.25 : 0;
    const speedMult = (s.stageConfig.baseSpeed || 1) + comboBoost + burstBoost + mixBoost;
    s.scrollY += 235 * speedMult * clampedDt;

    // Auto-fire Res (hearts / wink beams)
    const baseFire = s.kingbladeLv >= 4 ? 0.16 : s.kingbladeLv === 3 ? 0.19 : 0.22;
    const fireSpeedMult = (s.uoTimer > 0 || s.feverTimer > 0 ? 1.55 : 1) * (s.mixTimer > 0 ? 1.32 : 1);
    s.fireTimer -= clampedDt * fireSpeedMult;
    if (s.fireTimer <= 0) {
      s.fireTimer = baseFire;
      this.fireRes();
    }

    // Spawners (pause regular wave spawns once story boss is defeated)
    const cfg = s.stageConfig;
    const bossReady = !s.bossActive && !s.bossDefeated && s.stageTime >= cfg.duration;
    if (bossReady) {
      if (cfg.boss) {
        this.spawnBossWave(cfg.boss);
      } else {
        // Tour non-boss wave completes smoothly into next wave!
        this.advanceTourWave();
        return;
      }
    }

    s.otakuTimer -= clampedDt;
    if (s.otakuTimer <= 0) {
      const interval = (cfg.spawn.otakuInterval / Math.min(1.4, 0.92 + speedMult * 0.18)) * (s.bossActive ? 1.55 : 1);
      s.otakuTimer = Math.max(0.36, interval);
      this.spawnOtaku();
    }

    s.itemTimer -= clampedDt;
    if (s.itemTimer <= 0) {
      s.itemTimer = cfg.spawn.itemInterval * (0.82 + Math.random() * 0.36);
      this.spawnItem();
    }

    s.hazardTimer -= clampedDt;
    if (s.hazardTimer <= 0) {
      const hInt = cfg.spawn.hazardInterval * (s.bossActive ? 1.25 : 1);
      s.hazardTimer = Math.max(1.5, hInt * (0.8 + Math.random() * 0.35));
      this.spawnHazard();
    }

    // Update entities
    this.updateBullets(clampedDt);
    this.updateOtakus(clampedDt, speedMult);
    this.updateItems(clampedDt, speedMult);
    this.updateHazards(clampedDt, speedMult);
    this.updatePopups(clampedDt);

    // Check boss clear condition
    if (s.bossActive) {
      const activeBosses = s.otakus.filter(o => o.isBoss && !o.converted);
      s.bossHp = activeBosses.reduce((sum, b) => sum + Math.max(0, b.hp), 0);
      if (activeBosses.length === 0) {
        s.bossActive = false;
        s.bossDefeated = true;
        this.onBossCleared();
      }
    }
  }

  fireRes() {
    const s = this.state;
    const isBurst = s.uoTimer > 0 || s.feverTimer > 0;
    const mainColor = s.uoTimer > 0 ? '#ff8c1a' : s.kingbladeLv >= 4 ? '#ffeb55' : '#ffd83b';
    const power = (s.uoTimer > 0 || s.feverTimer > 0 ? 1.6 : 1) * (s.kingbladeLv >= 4 ? 1.25 : 1);
    const spawnBullet = (x, y, vx, vy, color, idolId, big = false) => {
      s.bullets.push({
        id: this.nextId++,
        x,
        y,
        vx,
        vy,
        color,
        idolId,
        power,
        radius: big ? 11 : 8,
        alive: true
      });
    };

    const y = PLAYER_Y - 30;
    if (s.kingbladeLv === 1) {
      spawnBullet(s.playerX, y, 0, -680, mainColor, 'chusi', isBurst);
    } else if (s.kingbladeLv === 2) {
      spawnBullet(s.playerX - 13, y, -16, -700, mainColor, 'chusi', isBurst);
      spawnBullet(s.playerX + 13, y, 16, -700, mainColor, 'chusi', isBurst);
    } else if (s.kingbladeLv === 3) {
      spawnBullet(s.playerX, y - 4, 0, -720, mainColor, 'chusi', true);
      spawnBullet(s.playerX - 16, y, -110, -680, '#ffe875', 'chusi', isBurst);
      spawnBullet(s.playerX + 16, y, 110, -680, '#ffe875', 'chusi', isBurst);
    } else {
      // Lv.4 Rainbow Kingblade!
      spawnBullet(s.playerX - 8, y - 4, -36, -750, '#ffd83b', 'chusi', true);
      spawnBullet(s.playerX + 8, y - 4, 36, -750, '#4de1d6', 'chusi', true);
      spawnBullet(s.playerX - 20, y, -155, -700, '#ff6ba9', 'chusi', true);
      spawnBullet(s.playerX + 20, y, 155, -700, '#b685ff', 'chusi', true);
    }

    // Fellow idol formation shots!
    const positions = this.getFormationPositions();
    for (const pos of positions) {
      if (pos.lead) continue;
      const idol = IDOLS[pos.id];
      if (pos.id === 'momo') {
        spawnBullet(pos.x - 6, pos.y - 24, -45, -700, idol.color, 'momo', isBurst);
        spawnBullet(pos.x + 6, pos.y - 24, 45, -700, idol.color, 'momo', isBurst);
      } else {
        spawnBullet(pos.x, pos.y - 24, (pos.x - s.playerX) * 0.7, -690, idol.color, pos.id, isBurst);
      }
    }

    this.emit({ type: 'shot' });
  }

  spawnOtaku() {
    const s = this.state;
    const type = weightedPick(s.stageConfig.spawn.otakuWeights);
    const def = OTAKU_TYPES[type];
    const x = 44 + Math.random() * (STAGE_W - 88);
    s.otakus.push({
      id: this.nextId++,
      type,
      x,
      y: -36,
      vx: type === 'dd' ? (Math.random() < 0.5 ? -36 : 36) : 0,
      speed: def.speed * (0.92 + Math.random() * 0.16),
      hp: def.hp,
      maxHp: def.hp,
      radius: def.radius,
      converted: false,
      convertTimer: 0,
      hitFlash: 0,
      ddColorIndex: Math.floor(Math.random() * DD_COLORS.length),
      ddTimer: 0,
      isBoss: false,
      wavePhase: Math.random() * Math.PI * 2,
      speech: ''
    });
  }

  spawnBossWave(bossCfg) {
    const s = this.state;
    s.bossActive = true;
    s.bossTitle = bossCfg.title;
    s.bossSubtitle = bossCfg.subtitle;
    s.bossBannerTimer = 2.6;
    this.showBanner(bossCfg.title, bossCfg.subtitle, '#ff6ba9', 2.6);
    this.emit({ type: 'boss', title: bossCfg.title });

    if (bossCfg.kind === 'jijang_trio') {
      const xs = [STAGE_W * 0.24, STAGE_W * 0.5, STAGE_W * 0.76];
      const eachHp = Math.max(4, Math.ceil(bossCfg.hp / 3));
      s.bossMaxHp = eachHp * 3;
      s.bossHp = s.bossMaxHp;
      xs.forEach((bx, idx) => {
        s.otakus.push({
          id: this.nextId++,
          type: 'jijang',
          x: bx,
          y: -40 - idx * 14,
          targetY: 165 + (idx === 1 ? -18 : 12),
          vx: (idx - 1) * 28,
          speed: 120,
          hp: eachHp,
          maxHp: eachHp,
          radius: 34,
          converted: false,
          convertTimer: 0,
          hitFlash: 0,
          ddColorIndex: 0,
          ddTimer: 0,
          isBoss: true,
          wavePhase: idx * 1.4,
          speech: '…어디 한 번 보자'
        });
      });
    } else {
      const count = bossCfg.kind === 'frontrow_finale' ? 2 : 1;
      const eachHp = count === 2 ? Math.ceil(bossCfg.hp * 0.58) : bossCfg.hp;
      s.bossMaxHp = eachHp * count;
      s.bossHp = s.bossMaxHp;
      for (let i = 0; i < count; i++) {
        s.otakus.push({
          id: this.nextId++,
          type: 'frontrow',
          x: count === 2 ? STAGE_W * (i === 0 ? 0.32 : 0.68) : STAGE_W * 0.5,
          y: -55,
          targetY: 168 + i * 24,
          vx: (i === 0 ? 1 : -1) * 95,
          speed: 115,
          hp: eachHp,
          maxHp: eachHp,
          radius: 44,
          converted: false,
          convertTimer: 0,
          hitFlash: 0,
          ddColorIndex: 0,
          ddTimer: 0,
          isBoss: true,
          wavePhase: i * Math.PI,
          speech: '최전열 사수!!'
        });
      }
    }
  }

  spawnItem(forcedType = null, forcedX = null, forcedY = -28) {
    const s = this.state;
    const bonusKey = s.fortune?.weekdayTheme?.bonusKey;
    const weights = {
      kingblade: s.kingbladeLv < 4 ? (bonusKey === 'kingblade' ? 38 : 26) : 8,
      cheki: (s.squad.includes('momo') ? 34 : 24) + (bonusKey === 'cheki' ? 12 : 0),
      flyer: bonusKey === 'flyer' ? 24 : 16,
      mic: s.shield === 0 ? (bonusKey === 'safety' ? 24 : 15) : 5,
      honey: s.hp < s.maxHp ? (bonusKey === 'safety' ? 28 : 19) : 5,
      uo: bonusKey === 'uo' ? 15 : 9
    };
    const type = forcedType || weightedPick(weights);
    s.items.push({
      id: this.nextId++,
      type,
      x: forcedX == null ? 46 + Math.random() * (STAGE_W - 92) : forcedX,
      y: forcedY,
      vy: 148,
      radius: 21,
      bob: Math.random() * Math.PI * 2,
      alive: true
    });
  }

  spawnHazard() {
    const s = this.state;
    const pool = s.stageConfig.spawn.hazards || ['cable', 'coffee'];
    const type = pool[Math.floor(Math.random() * pool.length)];
    const def = HAZARD_TYPES[type];
    const half = def.width / 2 + 16;
    const x = half + Math.random() * (STAGE_W - half * 2);
    s.hazards.push({
      id: this.nextId++,
      type,
      x,
      y: -36,
      vx: type === 'barrier' ? (Math.random() < 0.5 ? -42 : 42) : 0,
      width: def.width,
      height: def.height,
      speed: type === 'howling' ? 225 : 178,
      destroyed: false,
      pulse: 0
    });
  }

  updateBullets(dt) {
    const s = this.state;
    for (const b of s.bullets) {
      if (!b.alive) continue;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y < 88 || b.x < -30 || b.x > STAGE_W + 30) {
        b.alive = false;
        continue;
      }

      for (const o of s.otakus) {
        if (o.converted || o.y < 92) continue;
        const r = b.radius + o.radius;
        if (dist2(b.x, b.y, o.x, o.y) <= r * r) {
          b.alive = false;
          this.hitOtaku(o, b);
          break;
        }
      }
    }
    s.bullets = s.bullets.filter(b => b.alive);
  }

  hitOtaku(o, bullet) {
    const s = this.state;
    let dmg = bullet.power || 1;
    // Rabi passive: double conversion progress against Jijang otaku!
    if (o.type === 'jijang' && s.squad.includes('rabi')) dmg *= 1.85;

    let ddPerfect = false;
    if (o.type === 'dd') {
      const currentHex = DD_COLORS[o.ddColorIndex];
      const squadColors = s.squad.map(id => IDOLS[id].color);
      if (squadColors.includes(currentHex)) {
        ddPerfect = true;
        dmg *= 1.8;
      }
    }

    o.hp -= dmg;
    o.hitFlash = 0.14;

    if (o.hp <= 0) {
      this.satisfyOtaku(o, false, ddPerfect);
    } else {
      this.emit({ type: 'hit', otakuType: o.type });
      if (o.type === 'jijang' && o.hp <= Math.ceil(o.maxHp * 0.5) && !o.speech) {
        o.speech = '…어? 괜찮네?';
      }
    }
  }

  satisfyOtaku(o, fromBurst = false, ddPerfect = false) {
    const s = this.state;
    if (o.converted) return;
    o.converted = true;
    o.convertTimer = 0.72;
    const def = OTAKU_TYPES[o.type];
    o.speech = def.lines[Math.floor(Math.random() * def.lines.length)];

    s.combo++;
    if (s.combo > s.maxCombo) s.maxCombo = s.combo;

    let mult = 1 + Math.min(1.5, s.combo * 0.04);
    if (s.uoTimer > 0) mult *= 2;
    else if (s.feverTimer > 0) mult *= s.squad.length >= 4 ? 3 : 2;
    if (s.mixTimer > 0) mult *= 1.25;
    if (s.magnetTimer > 0) mult *= 1.15;
    if (o.type === 'oshi') mult *= 1.5; // Chusi passive!
    if (ddPerfect) {
      mult *= 2;
      s.perfectDD++;
    }

    const pts = Math.round(def.points * mult);
    s.score += pts;
    s.fans += def.fansGain;
    if (o.type === 'jijang') s.convertedJijang++;

    const feverMult = s.fortune?.weekdayTheme?.bonusKey === 'fever' ? 1.25 : 1;
    if (s.feverTimer <= 0 && s.uoTimer <= 0) {
      s.fever = clamp(s.fever + def.feverGain * feverMult, 0, 100);
    }

    const tag = ddPerfect
      ? `저격 레스! +${pts}`
      : o.type === 'jijang'
        ? `입덕 완료! +${pts}`
        : `+${pts}`;
    this.addPopup(o.x, o.y - 18, tag, ddPerfect ? '#4de1d6' : '#ffd83b', ddPerfect || o.isBoss ? 17 : 14);

    if (o.type === 'mix') {
      s.mixTimer = 4.6;
      this.showBanner('타이가! 파이어! 사이바!', '콜 체인 발동 · 연사력 & 스피드 UP!', '#ff8a3d', 1.8);
      this.emit({ type: 'mix_call' });
    } else if (o.type === 'uo_fan' && !fromBurst) {
      this.triggerBurst(true);
    } else {
      this.emit({
        type: 'otaku_satisfied',
        otakuType: o.type,
        perfect: ddPerfect,
        points: pts,
        x: o.x,
        y: o.y
      });
    }

    // Boss drops golden cheki tickets!
    if (o.isBoss) {
      for (let i = -1; i <= 1; i++) {
        this.spawnItem('cheki', clamp(o.x + i * 36, 40, STAGE_W - 40), o.y);
      }
    }
  }

  updateOtakus(dt, speedMult) {
    const s = this.state;
    for (const o of s.otakus) {
      if (o.hitFlash > 0) o.hitFlash = Math.max(0, o.hitFlash - dt);
      if (o.converted) {
        o.convertTimer -= dt;
        o.y -= 54 * dt; // Cheerful bounce upward!
        continue;
      }

      if (o.type === 'dd') {
        o.ddTimer += dt;
        if (o.ddTimer >= 1.35) {
          o.ddTimer = 0;
          o.ddColorIndex = (o.ddColorIndex + 1) % DD_COLORS.length;
        }
      }

      if (o.isBoss) {
        if (o.y < o.targetY) {
          o.y += o.speed * dt;
        } else {
          o.wavePhase += dt * 1.9;
          o.x += Math.cos(o.wavePhase) * 110 * dt;
          o.x = clamp(o.x, 54, STAGE_W - 54);
        }
      } else {
        o.y += o.speed * speedMult * dt;
        o.x += o.vx * dt;
        if (o.x < 34 || o.x > STAGE_W - 34) o.vx *= -1;
      }

      // Close pass cheers friendly oshi fans or converts anyone during UO Burst!
      const closeR = o.radius + 30;
      if (dist2(o.x, o.y, s.playerX, PLAYER_Y) <= closeR * closeR) {
        if (s.uoTimer > 0 || o.type === 'oshi') {
          o.hp = 0;
          this.satisfyOtaku(o, s.uoTimer > 0);
        }
      }
    }

    s.otakus = s.otakus.filter(o => (o.converted ? o.convertTimer > 0 : o.y < STAGE_H + 60));
  }

  updateItems(dt, speedMult) {
    const s = this.state;
    const magnetRange = s.magnetTimer > 0 ? 260 : s.squad.includes('luna') ? 135 : 68;

    for (const item of s.items) {
      if (!item.alive) continue;
      item.bob += dt * 5;
      item.y += item.vy * Math.min(1.45, speedMult) * dt;

      const d2 = dist2(item.x, item.y, s.playerX, PLAYER_Y);
      if (d2 < magnetRange * magnetRange) {
        const dx = s.playerX - item.x;
        const dy = PLAYER_Y - item.y;
        const d = Math.max(1, Math.hypot(dx, dy));
        const pull = s.magnetTimer > 0 ? 520 : 310;
        item.x += (dx / d) * pull * dt;
        item.y += (dy / d) * pull * dt;
      }

      if (dist2(item.x, item.y, s.playerX, PLAYER_Y) <= (item.radius + 32) ** 2) {
        item.alive = false;
        this.collectItem(item);
      } else if (item.y > STAGE_H + 50) {
        item.alive = false;
      }
    }
    s.items = s.items.filter(i => i.alive);
  }

  collectItem(item) {
    const s = this.state;
    const def = ITEM_TYPES[item.type];
    if (item.type === 'kingblade') {
      if (s.kingbladeLv < 4) {
        s.kingbladeLv++;
        const names = ['', '싱글 킹블', '더블 킹블!', '3갈래 킹블!', '레인보우 킹블 MAX!'];
        this.addPopup(item.x, item.y - 16, names[s.kingbladeLv], '#ffd83b', 17);
      } else {
        s.score += 300;
        s.fever = clamp(s.fever + 15, 0, 100);
        this.addPopup(item.x, item.y - 16, '레인보우 보너스 +300!', '#ffd83b', 16);
      }
    } else if (item.type === 'uo') {
      this.triggerBurst(true);
    } else if (item.type === 'cheki') {
      s.chekiCount++;
      s.score += 180;
      this.addPopup(item.x, item.y - 16, `체키권 +1! (${s.chekiCount})`, '#ff74b8', 16);
    } else if (item.type === 'flyer') {
      s.magnetTimer = 5.5;
      s.score += 140;
      this.addPopup(item.x, item.y - 16, '홍보 플라이어 자석 ON!', '#4de1d6', 16);
    } else if (item.type === 'mic') {
      s.shield = Math.min(2, s.shield + 1);
      s.score += 120;
      this.addPopup(item.x, item.y - 16, '인이어 실드 ON!', '#8ec5ff', 16);
    } else if (item.type === 'honey') {
      if (s.hp < s.maxHp) {
        s.hp++;
        this.addPopup(item.x, item.y - 16, '꿀물 컨디션 회복 ♥', '#ffbe4d', 16);
      } else {
        s.score += 240;
        this.addPopup(item.x, item.y - 16, '목 컨디션 최상 +240!', '#ffbe4d', 16);
      }
    }

    this.emit({ type: 'item', itemType: item.type, item: def });
  }

  updateHazards(dt, speedMult) {
    const s = this.state;
    for (const h of s.hazards) {
      if (h.destroyed) continue;
      h.pulse += dt * 6;
      h.y += h.speed * speedMult * dt;
      h.x += h.vx * dt;
      if (h.x < h.width / 2 + 12 || h.x > STAGE_W - h.width / 2 - 12) h.vx *= -1;

      const hitX = Math.abs(h.x - s.playerX) < h.width * 0.44 + 18;
      const hitY = Math.abs(h.y - PLAYER_Y) < h.height * 0.46 + 18;
      if (hitX && hitY) {
        if (s.uoTimer > 0 || s.feverTimer > 0) {
          h.destroyed = true;
          s.score += 150;
          s.shakeTimer = 0.1;
          s.shakePower = 4;
          this.addPopup(h.x, h.y, '피버 돌파 +150!', '#ff9e2c', 15);
          this.emit({ type: 'hazard_smash' });
        } else if (s.invulnTimer <= 0) {
          h.destroyed = true;
          this.takeHazardHit(h);
        }
      }
    }
    s.hazards = s.hazards.filter(h => !h.destroyed && h.y < STAGE_H + 60);
  }

  takeHazardHit(h) {
    const s = this.state;
    if (s.shield > 0) {
      s.shield--;
      s.invulnTimer = 1.0;
      s.shakeTimer = 0.14;
      s.shakePower = 4;
      this.addPopup(s.playerX, PLAYER_Y - 36, '실드 완벽 방어!', '#4de1d6', 16);
      this.emit({ type: 'shield_block', hazardType: h.type });
      return;
    }

    s.hp = Math.max(0, s.hp - 1);
    s.combo = 0;
    s.invulnTimer = 1.5;
    s.shakeTimer = 0.28;
    s.shakePower = 8;
    const def = HAZARD_TYPES[h.type];
    this.addPopup(s.playerX, PLAYER_Y - 36, `${def.name}!`, '#ff526b', 16);
    this.emit({ type: 'hurt', hp: s.hp, hazardType: h.type });

    if (s.hp <= 0) {
      s.mode = 'fail';
      this.emit({
        type: 'stage_fail',
        kind: s.kind,
        chapterIndex: s.chapterIndex,
        waveIndex: s.waveIndex,
        score: s.score,
        fans: s.fans,
        maxCombo: s.maxCombo,
        chekiCount: s.chekiCount,
        wavesCleared: s.wavesCleared
      });
    }
  }

  onBossCleared() {
    const s = this.state;
    s.wavesCleared++;
    s.score += 600;
    this.emit({ type: 'boss_clear', kind: s.kind });

    if (s.kind === 'story') {
      // Launch 5-second Cheki Bonus Time!
      s.mode = 'cheki';
      s.chekiTimer = 5.0;
      s.chekiSnaps = 0;
      s.chekiBonusScore = 0;
      this.emit({ type: 'cheki_start', chekiCount: s.chekiCount });
    } else {
      this.advanceTourWave();
    }
  }

  advanceTourWave() {
    const s = this.state;
    s.wavesCleared = Math.max(s.wavesCleared, s.waveIndex + 1);
    s.waveIndex++;
    s.stageTime = 0;
    s.bossActive = false;
    s.bossDefeated = false;
    s.stageConfig = getTourWave(s.waveIndex, s.tourRun);
    if (s.hp < s.maxHp) s.hp++;
    this.showBanner(s.stageConfig.title, '컨디션 +1 회복 · 다음 도시로!', s.stageConfig.theme.accent, 2.5);
    this.emit({ type: 'tour_wave', waveIndex: s.waveIndex, stage: s.stageConfig });
  }

  updatePopups(dt) {
    const s = this.state;
    for (const p of s.popups) {
      p.life -= dt;
      p.y -= 42 * dt;
    }
    s.popups = s.popups.filter(p => p.life > 0);
  }
}

export { DD_COLORS };
