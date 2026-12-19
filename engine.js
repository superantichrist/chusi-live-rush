import {
  IDOLS,
  NEW_GEN_IDS,
  RIVAL_TEAMS,
  OTAKU_TYPES,
  OTAKU_MOODS,
  ITEM_TYPES,
  HAZARD_TYPES,
  CHAPTERS,
  CHEKI_POSES,
  AFFINITIES,
  ENCORE_SKILLS,
  BOSS_RUSH_ROUNDS,
  evaluateSynergies,
  affinityMultiplier,
  deckAdvantageAgainst
} from './data.js';
import { getTourWave, dailyFortune } from './journey.js';
import { createSleighRaceState, stepSleighRace, triggerSleighAction } from './sleigh3d.js';

export const STAGE_W = 420;
export const STAGE_H = 760;
export const PLAYER_Y = 612;
export const PLAYER_MIN_Y = 345;
export const PLAYER_MAX_Y = 635;
const BASE_DD_COLORS = ['#ffd83b', '#4de1d6', '#ff6ba9', '#b685ff', '#4f8dff', '#ff8a2b', '#8be84b', '#ff4769', '#00d4ff', '#9d4edd'];

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const dist2 = (ax, ay, bx, by) => {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
};
const pick = arr => arr[Math.floor(Math.random() * arr.length)];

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

const MOOD_STAGE_META = {
  init: { icon: '👀', label: '관망' },
  wavering: { icon: '😳', label: '흔들림' },
  tempted: { icon: '😰', label: '유혹 위기!' },
  rescued: { icon: '😤', label: '오시헨 저지!' },
  converted: { icon: '😍', label: '입덕 완료!' },
  stolen: { icon: '💔', label: '오시헨 탈주!' },
  revive: { icon: '🔥', label: '승부욕 감동!' }
};

export const NEKA_LANES = Object.freeze({
  left: { id: 'left', x: 82, label: '◀ 좌측 구역', short: '◀ 좌측' },
  center: { id: 'center', x: 210, label: '▲ 중앙 구역', short: '▲ 중앙' },
  right: { id: 'right', x: 338, label: '▶ 우측 구역', short: '▶ 우측' }
});
const NEKA_LANE_IDS = ['left', 'center', 'right'];

export function laneFromX(x) {
  if (x < STAGE_W * 0.36) return 'left';
  if (x > STAGE_W * 0.64) return 'right';
  return 'center';
}

function moodIconFor(otakuType, stage) {
  if (stage === 'init') {
    if (otakuType === 'neka') return '👑';
    if (otakuType === 'jijang' || otakuType === 'kogi') return '😑';
    if (otakuType === 'oshihen' || otakuType === 'camera' || otakuType === 'newbie') return '👀';
    return '🙂';
  }
  return MOOD_STAGE_META[stage]?.icon || '💬';
}

export class LiveRushEngine {
  constructor(onEvent = () => {}, randFn = Math.random) {
    this.onEvent = onEvent;
    this.rand = typeof randFn === 'function' ? randFn : Math.random;
    this.nextId = 1;
    this.state = this.createEmptyState();
  }

  createEmptyState() {
    return {
      mode: 'idle',
      kind: 'story',
      seasonId: null,
      mountType: null,
      sleigh: null,
      chapterIndex: 0,
      waveIndex: 0,
      tourRun: null,
      fortune: dailyFortune(),
      stageConfig: CHAPTERS[0],
      rivalRosters: {},
      elapsed: 0,
      stageTime: 0,
      scrollY: 0,
      playerX: STAGE_W / 2,
      targetX: STAGE_W / 2,
      playerVx: 0,
      playerY: PLAYER_Y,
      targetY: PLAYER_Y,
      playerVy: 0,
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
      cocoSparkTimer: 0,
      cocoSparkFlash: 0,
      miyuHealTimer: 0,
      miyuHealFlash: 0,
      serenaBeamTimer: 0,
      serenaBeamFlash: 0,
      squad: ['chusi'],
      synergies: [],
      regimeBonus: {
        scoreMult: 1,
        powerMult: 1,
        bossDmgMult: 1,
        feverGainMult: 1,
        feverDurationAdd: 0,
        mixDurationMult: 1,
        fanMult: 1,
        startKingbladeLv: 1,
        startFever: 0,
        startShield: 0,
        nekaDmgMult: 1,
        gritBonus: 0
      },
      memberLevels: {},
      pendingGuest: null,
      guestJoined: false,
      tourGuestId: null,
      score: 0,
      fans: 0,
      fansStolenByRival: 0,
      combo: 0,
      maxCombo: 0,
      chekiCount: 0,
      convertedJijang: 0,
      perfectDD: 0,
      uoCount: 0,
      wavesCleared: 0,
      bullets: [],
      otakus: [],
      items: [],
      hazards: [],
      telegraphs: [],
      popups: [],
      grazeCount: 0,
      grazeFlash: 0,
      frontRowHot: false,
      heatTier: 0,
      hitstopTimer: 0,
      cutIn: null,
      activeSkills: [],
      skillChoices: [],
      skillOfferedForStage: false,
      fireTimer: 0,
      otakuTimer: 0.6,
      itemTimer: 2.2,
      hazardTimer: 3.0,
      // Boss / 3-Phase Rival Team Battle
      bossActive: false,
      bossDefeated: false,
      bossPhase: 1,
      bossPhaseGuard: 0,
      bossElapsed: 0,
      bossDifficulty: 1,
      bossTitle: '',
      bossSubtitle: '',
      bossMaxHp: 0,
      bossHp: 0,
      bossBannerTimer: 0,
      rivalTeamId: null,
      rivalFeaturedBoss: null,
      rivalAffinity: null,
      rivalAdvantage: 1,
      audienceShare: 50,
      rivalAttackTimer: 1.8,
      rivalPatternStep: 0,
      // Chusi's Competitive Spirit (승부욕) boss revival state
      gritRevives: 0,
      maxGritRevives: 2,
      gritFlash: 0,
      // VIP Key Otaku "Neka" live location & tug-of-war tracker
      nekaSpawnTimer: 999,
      nekaCurrentLane: null,
      nekaStatus: 'none', // none | roaming | tempted | won | stolen
      nekaZoneText: '',
      nekaAlertTimer: 0,
      nekaWins: 0,
      nekaLost: 0,
      // Live Otaku Mood Feed state
      lastMoodLog: '',
      moodFeed: [],
      lastMoodEmitTime: -10,
      lastMoodPriority: 0,
      // Boss Rush & Climax 3-Beat Rhythm Call QTE Finisher state
      bossRushRound: 0,
      bossRushTotalRounds: 3,
      bossRushTotalTime: 0,
      finisher: null,
      finisherDone: false,
      finisherPerfects: 0,
      finisherBonusRecruit: 0,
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
      moveLeft: false,
      moveRight: false,
      moveUp: false,
      moveDown: false
    };
  }

  emit(event) {
    try { this.onEvent(event); } catch (_) {}
  }

  hasMember(id) {
    return this.state.squad.includes(id) || this.state.tourGuestId === id;
  }

  hasSkill(id) {
    return this.state.activeSkills.includes(id);
  }

  offerEncoreSkills() {
    const s = this.state;
    const pool = ENCORE_SKILLS.filter(sk => !s.activeSkills.includes(sk.id));
    if (!pool.length) return false;
    const shuffled = [...pool].sort(() => this.rand() - 0.5);
    const choices = shuffled.slice(0, Math.min(3, shuffled.length));
    s.skillOfferedForStage = true;
    s.skillChoices = choices;
    s.mode = 'skill';
    s.moveLeft = false;
    s.moveRight = false;
    s.moveUp = false;
    s.moveDown = false;
    this.emit({ type: 'skill_offer', choices });
    return true;
  }

  chooseEncoreSkill(skillId) {
    const s = this.state;
    if (s.mode !== 'skill') return null;
    const picked = s.skillChoices.find(c => c.id === skillId) || s.skillChoices[0];
    if (!picked) {
      s.mode = 'play';
      return null;
    }
    if (!s.activeSkills.includes(picked.id)) {
      s.activeSkills.push(picked.id);
    }
    if (picked.id === 'shield_nova') {
      s.shield = Math.min(3, s.shield + 1);
    } else if (picked.id === 'encore_heal') {
      s.maxHp = Math.min(5, s.maxHp + 1);
      s.hp = Math.min(s.maxHp, s.hp + 1);
    }
    s.skillChoices = [];
    s.mode = 'play';
    s.invulnTimer = Math.max(s.invulnTimer, 0.9);
    this.showBanner(`${picked.icon} ${picked.name} 장착!!`, picked.desc, picked.color, 2.1);
    this.addPopup(s.playerX, s.playerY - 56, `${picked.icon} ${picked.name}!`, picked.color, 17);
    this.emit({ type: 'skill_chosen', skill: picked });
    return picked;
  }

  // Dynamically estimates current player DPS so rival bosses ALWAYS deliver an exciting ~50-60s challenge!
  estimateSquadDps(targetAffinity = null) {
    const s = this.state;
    const baseFire = s.kingbladeLv >= 4 ? 0.16 : s.kingbladeLv === 3 ? 0.19 : 0.22;
    const shotsPerSec = (1 / baseFire) * (this.hasMember('yuzu') ? 1.22 : 1) * 1.15;
    const chusiBullets = s.kingbladeLv >= 4 ? 3.5 : s.kingbladeLv; // effective bullets hitting boss width
    const kbPower = s.kingbladeLv >= 4 ? 1.25 : 1;

    let volleyDmg = chusiBullets * kbPower * affinityMultiplier('sun', targetAffinity);
    for (const id of s.squad) {
      if (id === 'chusi') continue;
      const aff = affinityMultiplier(IDOLS[id]?.affinity || 'sun', targetAffinity);
      if (id === 'momo') volleyDmg += 1.8 * aff;
      else if (id === 'reina') volleyDmg += 2.2 * aff;
      else if (id === 'berry') volleyDmg += 1.65 * aff;
      else if (id === 'sora' || id === 'scarlet') volleyDmg += 1.45 * aff;
      else volleyDmg += 1.0 * aff;
    }

    let bossMult = s.regimeBonus.powerMult * s.regimeBonus.bossDmgMult;
    if (this.hasMember('sora') || this.hasMember('reina')) bossMult *= 1.3;
    const rawDps = shotsPerSec * volleyDmg * bossMult;
    const aoeDps = (this.hasMember('serena') ? 0.6 : 0) + (this.hasMember('coco') ? 0.25 : 0);
    return Math.max(14, rawDps + aoeDps);
  }

  triggerCutIn(idolId, title, sub = '', color = '#ffd83b', duration = 1.45) {
    this.state.cutIn = {
      idolId: idolId && IDOLS[idolId] ? idolId : 'chusi',
      title,
      sub,
      color,
      timer: duration,
      maxTimer: duration
    };
    this.emit({ type: 'cutin', idolId: this.state.cutIn.idolId, title });
  }

  getLiveHeatTier() {
    const c = this.state.combo || 0;
    if (c >= 45) return 3;
    if (c >= 22) return 2;
    if (c >= 10) return 1;
    return 0;
  }

  getChusiGritChance() {
    const s = this.state;
    if (!s.bossActive || s.gritRevives >= s.maxGritRevives) return 0;
    const base = s.gritRevives === 0 ? 0.5 : s.gritRevives === 1 ? 0.25 : 0.18;
    const phaseBonus = s.bossPhase >= 3 ? 0.08 : s.bossPhase === 2 ? 0.04 : 0;
    const comboBonus = s.combo >= 15 ? 0.07 : 0;
    const growthBonus = s.regimeBonus?.gritBonus || 0;
    return Math.min(0.85, base + phaseBonus + comboBonus + growthBonus);
  }

  tryChusiGritRevive(reason) {
    const s = this.state;
    if (!s.bossActive) return false;
    const chance = this.getChusiGritChance();
    if (chance <= 0) return false;
    const roll = this.rand();
    if (roll >= chance) return false;

    s.gritRevives++;
    const isSecond = s.gritRevives >= 2;
    const targetHp = isSecond ? 1 : Math.min(s.maxHp, 2);
    s.hp = reason === 'hp_empty' ? targetHp : Math.max(s.hp, 1);

    if (s.rivalTeamId) {
      const targetShare = reason === 'audience_lost' ? (isSecond ? 30 : 38) : (isSecond ? 28 : 34);
      s.audienceShare = Math.max(s.audienceShare, targetShare);
    }

    s.invulnTimer = 2.8;
    s.gritFlash = 1.15;
    s.hitstopTimer = 0.045;
    s.shakeTimer = 0.42;
    s.shakePower = 9;
    if (s.feverTimer <= 0 && s.uoTimer <= 0) {
      s.fever = clamp(s.fever + 25, 0, 100);
    }

    // Clear all active hazards & telegraphed beams so revival feels heroic and never causes an instant re-hit
    for (const h of s.hazards) {
      if (!h.destroyed) h.destroyed = true;
    }
    s.telegraphs = [];

    const title = isSecond ? '⚡ 츄시 초각성!! 기적의 2차 부활!!' : '🔥 츄시의 승부욕 발동!!';
    const sub = reason === 'audience_lost'
      ? `아직 안 끝났어! 객석 점유율 ${Math.round(s.audienceShare)}% 반격 · 무적 돌진!`
      : `포기 못 해! 컨디션 ♥${s.hp}/${s.maxHp} 회복 · 무적 반격!`;
    this.triggerCutIn('chusi', isSecond ? 'CHUSI OVERDRIVE!!' : '츄시의 승부욕 발동!!', sub, '#ff9e2c', 1.65);
    this.showBanner(title, sub, '#ff9e2c', 2.9);
    this.addPopup(s.playerX, s.playerY - 58, `🔥 승부욕 부활! ♥+${s.hp}`, '#ffd83b', 19);
    this.reportOtakuMood('oshi', 'revive', '츄시가 끝까지 안 포기해!! 눈물 나!! 🔥', { fromStage: 'wavering', priority: 3 });

    this.emit({
      type: 'chusi_revive',
      reason,
      revives: s.gritRevives,
      hp: s.hp,
      maxHp: s.maxHp,
      audienceShare: Math.round(s.audienceShare),
      chance
    });
    return true;
  }

  reportOtakuMood(otakuType, stage, text, opts = {}) {
    const s = this.state;
    const def = OTAKU_TYPES[otakuType] || OTAKU_TYPES.oshi;
    const fromStage = opts.fromStage || null;
    const toIcon = moodIconFor(otakuType, stage);
    const fromIcon = fromStage && fromStage !== stage ? moodIconFor(otakuType, fromStage) : null;
    const stageLabel = MOOD_STAGE_META[stage]?.label || '반응';
    const transition = fromIcon ? `${fromIcon}→${toIcon}` : toIcon;
    const priority = opts.priority ?? (
      stage === 'stolen' || stage === 'tempted' || stage === 'rescued' || stage === 'revive' ? 3
        : stage === 'wavering' || (stage === 'converted' && ['jijang', 'kogi', 'oshihen', 'cheki_whale', 'camera', 'overseas'].includes(otakuType)) ? 2
          : 1
    );

    // Rate-limit noisy low-priority spam so dramatic emotional shifts stay readable!
    const since = s.elapsed - s.lastMoodEmitTime;
    if (priority < 3 && since < 0.85 && priority <= s.lastMoodPriority) return;

    s.lastMoodEmitTime = s.elapsed;
    s.lastMoodPriority = priority;
    const line = `${transition} ${def.name}: "${text}"`;
    s.lastMoodLog = line;
    const entry = {
      id: this.nextId++,
      otakuType,
      otakuName: def.name,
      fromStage,
      stage,
      fromIcon,
      toIcon,
      transition,
      stageLabel,
      text,
      line,
      priority,
      at: s.elapsed
    };
    s.moodFeed.unshift(entry);
    if (s.moodFeed.length > 6) s.moodFeed.length = 6;
    this.emit({ type: 'otaku_mood', ...entry });
  }

  setOtakuMood(o, nextStage, text, opts = {}) {
    const prev = o.mood || 'init';
    o.prevMood = prev;
    o.mood = nextStage;
    o.moodBadge = prev !== nextStage ? `${moodIconFor(o.type, prev)}→${moodIconFor(o.type, nextStage)}` : moodIconFor(o.type, nextStage);
    o.moodFlash = 0.45;
    o.speech = text;
    if (opts.report !== false) {
      this.reportOtakuMood(o.type, nextStage, text, { fromStage: prev, priority: opts.priority });
    }
  }

  applyRegimeAndSynergies(s, options = {}) {
    const synergies = evaluateSynergies(s.squad);
    s.synergies = synergies.map(x => x.id);
    const eb = options.equipBonus || {};
    const b = {
      scoreMult: Number(options.scoreMult) > 0 ? Number(options.scoreMult) : 1,
      powerMult: Number(options.powerMult) > 0 ? Number(options.powerMult) : 1,
      bossDmgMult: Number(eb.bossDmgMult) > 0 ? Number(eb.bossDmgMult) : 1,
      feverGainMult: Number(eb.feverGainMult) > 0 ? Number(eb.feverGainMult) : 1,
      feverDurationAdd: Number(eb.feverDurationAdd) || 0,
      mixDurationMult: Number(eb.mixDurationMult) > 0 ? Number(eb.mixDurationMult) : 1,
      fanMult: Number(eb.fanMult) > 0 ? Number(eb.fanMult) : 1,
      startKingbladeLv: Math.max(1, Math.floor(Number(eb.startKingbladeLv) || 1)),
      startFever: Math.max(0, Math.min(100, Number(options.startFever) || 0)),
      startShield: ((s.squad.includes('luna') || s.squad.includes('noa') || s.squad.includes('karin')) ? 1 : 0) + (Number(eb.startShield) || 0),
      nekaDmgMult: Number(eb.nekaDmgMult) > 0 ? Number(eb.nekaDmgMult) : 1,
      gritBonus: Number(eb.gritBonus) || 0
    };

    if (s.squad.includes('serena')) b.scoreMult *= 1.25;
    if (s.squad.includes('noa')) b.fanMult *= 1.35;
    if (s.squad.some(id => IDOLS[id]?.trait === 'stageholic')) b.bossDmgMult *= 1.15;

    for (const syn of synergies) {
      if (syn.bonus.scoreMult) b.scoreMult *= syn.bonus.scoreMult;
      if (syn.bonus.powerMult) b.powerMult *= syn.bonus.powerMult;
      if (syn.bonus.bossDmgMult) b.bossDmgMult *= syn.bonus.bossDmgMult;
      if (syn.bonus.feverGainMult) b.feverGainMult *= syn.bonus.feverGainMult;
      if (syn.bonus.feverDurationAdd) b.feverDurationAdd += syn.bonus.feverDurationAdd;
      if (syn.bonus.mixDurationMult) b.mixDurationMult *= syn.bonus.mixDurationMult;
      if (syn.bonus.fanMult) b.fanMult *= syn.bonus.fanMult;
      if (syn.bonus.startKingbladeLv) b.startKingbladeLv = Math.max(b.startKingbladeLv, syn.bonus.startKingbladeLv);
      if (syn.bonus.startShield) b.startShield = Math.max(b.startShield, syn.bonus.startShield);
    }

    s.regimeBonus = b;
    s.memberLevels = options.memberLevels || {};
    s.maxGritRevives = 2 + (Number(options.maxGritAdd) || 0);
    s.rivalRosters = options.rivalRosters || {};
    s.kingbladeLv = Math.max(s.kingbladeLv, Math.min(4, b.startKingbladeLv));
    s.fever = Math.max(s.fever, b.startFever);
    s.shield = Math.max(s.shield, Math.min(3, b.startShield));
  }

  startStory(chapterIndex, squadIds = ['chusi'], fortune = dailyFortune(), options = {}) {
    const idx = clamp(Math.floor(Number(chapterIndex) || 0), 0, CHAPTERS.length - 1);
    const chapter = CHAPTERS[idx];
    const s = this.createEmptyState();
    s.mode = 'play';
    s.kind = 'story';
    s.chapterIndex = idx;
    s.fortune = fortune || dailyFortune();
    s.stageConfig = chapter;
    const initialSquad = ['chusi'];
    for (const id of squadIds) {
      if (id !== 'chusi' && IDOLS[id] && id !== chapter.guestIdol && !initialSquad.includes(id)) initialSquad.push(id);
    }
    s.squad = initialSquad.slice(0, 4);
    s.pendingGuest = chapter.guestIdol && !s.squad.includes(chapter.guestIdol) ? chapter.guestIdol : null;
    if (chapter.boss?.rivalTeamId) {
      s.rivalTeamId = chapter.boss.rivalTeamId;
      s.rivalFeaturedBoss = chapter.boss.featuredBoss || RIVAL_TEAMS[chapter.boss.rivalTeamId]?.leader || null;
    }
    if (chapter.nekaConfig?.enabled) {
      s.nekaSpawnTimer = Number(chapter.nekaConfig.firstDelay) || 4.0;
      s.nekaZoneText = chapter.nekaSpot?.zone || '객석 탐색 중…';
    }
    this.applyRegimeAndSynergies(s, options);
    this.state = s;
    const synLine = s.synergies.length ? ` · 시너지 ${s.synergies.length}종 ON` : '';
    const subText = chapter.nekaSpot ? `🔍 네카 목격: ${chapter.nekaSpot.zone}` : `${chapter.venue}${synLine}`;
    this.showBanner(`CH.${chapter.number} ${chapter.title}`, subText, chapter.theme.accent, 2.7);
    this.emit({ type: 'start', kind: 'story', chapterIndex: idx, stage: chapter });
  }

  startTour(tourRun, squadIds = ['chusi'], resumeSnapshot = null, options = {}) {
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
    s.nekaSpawnTimer = 18;
    if (s.stageConfig.boss?.rivalTeamId) {
      s.rivalTeamId = s.stageConfig.boss.rivalTeamId;
      s.rivalFeaturedBoss = s.stageConfig.boss.featuredBoss || null;
    }
    this.applyRegimeAndSynergies(s, options);
    this.state = s;
    const regimeTag = options.regimeNumber ? `제${options.regimeNumber}체제 · ` : '';
    this.showBanner(s.stageConfig.title, `${regimeTag}${s.fortune.weekdayTheme.name}`, s.stageConfig.theme.accent, 2.8);
    this.emit({ type: 'start', kind: 'tour', waveIndex: s.waveIndex, stage: s.stageConfig });
  }

  startBossRush(squadIds = ['chusi'], fortune = dailyFortune(), options = {}) {
    const s = this.createEmptyState();
    s.mode = 'play';
    s.kind = 'boss_rush';
    s.fortune = fortune || dailyFortune();
    s.bossRushRound = 0;
    s.bossRushTotalRounds = BOSS_RUSH_ROUNDS.length;
    s.bossRushTotalTime = 0;
    const initialSquad = ['chusi'];
    for (const id of squadIds) {
      if (id !== 'chusi' && IDOLS[id] && !initialSquad.includes(id)) initialSquad.push(id);
    }
    s.squad = initialSquad.slice(0, 4);
    const roundCfg = BOSS_RUSH_ROUNDS[0];
    s.stageConfig = { ...roundCfg, duration: 2.2 };
    s.rivalTeamId = roundCfg.boss.rivalTeamId;
    s.rivalFeaturedBoss = roundCfg.boss.featuredBoss;
    s.nekaSpawnTimer = roundCfg.nekaConfig?.firstDelay || 8;
    s.skillOfferedForStage = true; // Offer skill BETWEEN rounds in Boss Rush!
    this.applyRegimeAndSynergies(s, options);
    s.kingbladeLv = Math.max(s.kingbladeLv, 3); // Start Boss Rush battle-ready at Lv.3+!
    this.state = s;
    this.showBanner('🔥 3대 라이벌 보스 러시 개막!!', '네온 → 크림슨 → 이클립스 3연전 타임어택!', '#ff4769', 2.4);
    this.emit({ type: 'start', kind: 'boss_rush', round: 1, stage: s.stageConfig });
  }

  startSeasonalStage(stageConfig, squadIds = ['chusi'], fortune = dailyFortune(), options = {}) {
    if (!stageConfig) return;
    const s = this.createEmptyState();
    s.mode = 'play';
    s.kind = 'seasonal';
    s.seasonId = stageConfig.seasonId || 'christmas';
    s.mountType = stageConfig.mountType || 'rudolph';
    s.fortune = fortune || dailyFortune();
    s.stageConfig = stageConfig;
    const initialSquad = ['chusi'];
    for (const id of squadIds) {
      if (id !== 'chusi' && IDOLS[id] && !initialSquad.includes(id)) initialSquad.push(id);
    }
    s.squad = initialSquad.slice(0, 4);
    if (stageConfig.boss?.rivalTeamId) {
      s.rivalTeamId = stageConfig.boss.rivalTeamId;
      s.rivalFeaturedBoss = stageConfig.boss.featuredBoss || RIVAL_TEAMS[stageConfig.boss.rivalTeamId]?.leader || null;
    }
    if (stageConfig.nekaConfig?.enabled) {
      s.nekaSpawnTimer = Number(stageConfig.nekaConfig.firstDelay) || 12;
      s.nekaZoneText = s.seasonId === 'christmas' ? '🎄 성야 특설 객석 탐색 중…' : '🌅 해돋이 객석 탐색 중…';
    }
    this.applyRegimeAndSynergies(s, options);
    // Initialize True 3D Downhill Sleigh Racing State for the chosen World City Track!
    const trackId = options.trackId || stageConfig.trackId || 'seoul';
    s.sleigh = createSleighRaceState(s.seasonId, this.rand, trackId);
    const tr = s.sleigh.track;
    s.regimeBonus.feverGainMult *= (stageConfig.mountFeverGainMult || 1.2);
    s.regimeBonus.scoreMult *= (stageConfig.mountScoreMult || 1.2);
    s.shield = Math.min(3, s.shield + 1);
    s.kingbladeLv = Math.max(s.kingbladeLv, 2);
    this.state = s;
    const cutTitle = `${tr.flag} ${tr.city} 3D 다운힐!!`;
    const cutSub = `${tr.landmark} · ${tr.megaJumps.length}대 빅에어 점프 · vs ${tr.rivalName}!`;
    this.triggerCutIn('chusi', cutTitle, cutSub, tr.accent || stageConfig.theme.accent, 1.75);
    this.showBanner(`${tr.flag} ${tr.name}`, `${tr.courseLength.toLocaleString('ko-KR')}m 3D 레이스 · 점프대에서 360° 트릭!`, tr.accent || stageConfig.theme.accent, 2.8);
    this.emit({ type: 'start', kind: 'seasonal', seasonId: s.seasonId, mountType: s.mountType, trackId: tr.id, stage: stageConfig });
  }

  startBossFinisher() {
    const s = this.state;
    s.finisherDone = true;
    s.mode = 'finisher';
    s.moveLeft = false;
    s.moveRight = false;
    s.moveUp = false;
    s.moveDown = false;
    s.hazards = [];
    s.telegraphs = [];
    s.finisher = {
      step: 0,
      calls: ['타이가!!', '파이어!!', '사이바!! 앙코르!!'],
      beatProgress: 0,
      beatSpeed: 1.02,
      perfects: 0,
      greats: 0,
      results: [],
      rivalTeamId: s.rivalTeamId
    };
    this.emit({ type: 'finisher_start', finisher: s.finisher });
  }

  tapFinisher() {
    const s = this.state;
    if (s.mode !== 'finisher' || !s.finisher) return null;
    const f = s.finisher;
    const dist = Math.abs(f.beatProgress - 0.9);
    let grade = 'GOOD';
    let bonus = 350;
    if (dist <= 0.18) {
      grade = 'PERFECT';
      bonus = 1500;
      f.perfects++;
    } else if (dist <= 0.36) {
      grade = 'GREAT';
      bonus = 850;
      f.greats++;
    }
    const call = f.calls[f.step] || '앙코르!!';
    f.results.push(grade);
    s.score += Math.round(bonus * s.regimeBonus.scoreMult);
    s.shakeTimer = 0.18;
    s.shakePower = grade === 'PERFECT' ? 8 : 5;
    this.emit({ type: 'finisher_beat', step: f.step, call, grade, bonus, perfects: f.perfects });

    f.step++;
    f.beatProgress = 0;
    if (f.step >= f.calls.length) {
      this.completeBossFinisher();
    }
    return { grade, call, bonus, perfects: f.perfects, done: !s.finisher };
  }

  completeBossFinisher() {
    const s = this.state;
    const f = s.finisher;
    if (!f) return;
    s.finisherPerfects = f.perfects;
    s.finisherBonusRecruit = f.perfects >= 2 ? 15 : f.perfects === 1 ? 7 : 0;
    s.chekiCount += f.perfects >= 2 ? 2 : 1;
    s.finisher = null;
    s.mode = 'play';
    this.triggerCutIn('chusi', f.perfects >= 2 ? 'PERFECT ENCORE FINISH!!' : 'LIVE ENCORE FINISH!!', `퍼펙트 ${f.perfects}/3 · 영입 보너스 +${s.finisherBonusRecruit}%!`, '#ffd83b', 1.2);
    this.emit({ type: 'finisher_complete', perfects: s.finisherPerfects, bonusRecruit: s.finisherBonusRecruit });
    s.bossActive = false;
    s.bossDefeated = true;
    this.onBossCleared();
  }

  snapshot() {
    const s = this.state;
    if (s.kind !== 'tour' || !s.tourRun) return null;
    return {
      waveIndex: s.waveIndex, score: s.score, fans: s.fans, chekiCount: s.chekiCount,
      kingbladeLv: s.kingbladeLv, hp: s.hp, wavesCleared: s.wavesCleared, maxCombo: s.maxCombo,
      tourRun: { dateKey: s.tourRun.dateKey, nonce: s.tourRun.nonce }
    };
  }

  pause() {
    if (this.state.mode !== 'play') return false;
    this.state.mode = 'pause';
    this.state.moveLeft = false;
    this.state.moveRight = false;
    this.state.moveUp = false;
    this.state.moveDown = false;
    return true;
  }

  resume() {
    if (this.state.mode !== 'pause') return false;
    this.state.mode = 'play';
    return true;
  }

  setTargetX(x) { this.state.targetX = clamp(x, 38, STAGE_W - 38); }
  setTargetY(y) { this.state.targetY = clamp(y, PLAYER_MIN_Y, PLAYER_MAX_Y); }
  setTargetPos(x, y) {
    this.setTargetX(x);
    this.setTargetY(y);
  }
  nudgeX(delta) { this.state.targetX = clamp(this.state.targetX + delta, 38, STAGE_W - 38); }
  nudgePos(dx, dy) {
    if (this.state.kind === 'seasonal' && this.state.sleigh) {
      this.state.sleigh.targetTrackX = clamp(this.state.sleigh.targetTrackX + dx / 155, -0.94, 0.94);
      this.state.sleigh.tuckAmount = clamp(this.state.sleigh.tuckAmount - dy / 75, -0.7, 1.0);
      return;
    }
    this.state.targetX = clamp(this.state.targetX + dx, 38, STAGE_W - 38);
    this.state.targetY = clamp(this.state.targetY + dy, PLAYER_MIN_Y, PLAYER_MAX_Y);
  }
  setKeyMove(dir, active) {
    if (dir === 'left') this.state.moveLeft = Boolean(active);
    if (dir === 'right') this.state.moveRight = Boolean(active);
    if (dir === 'up') this.state.moveUp = Boolean(active);
    if (dir === 'down') this.state.moveDown = Boolean(active);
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
      y: Math.max(134, y),
      text, color, size, life: 0.95, maxLife: 0.95
    });
    if (this.state.popups.length > 36) this.state.popups.shift();
  }

  getFormationPositions() {
    const s = this.state;
    const active = [...s.squad];
    if (s.tourGuestId && !active.includes(s.tourGuestId)) active.push(s.tourGuestId);
    const n = active.length;
    const cx = s.playerX;
    const cy = s.playerY;
    if (n === 1) return [{ id: active[0], x: cx, y: cy, lead: true }];
    if (n === 2) {
      return [
        { id: active[0], x: clamp(cx - 24, 34, STAGE_W - 34), y: cy, lead: true },
        { id: active[1], x: clamp(cx + 28, 34, STAGE_W - 34), y: cy + 10, lead: false }
      ];
    }
    if (n === 3) {
      return [
        { id: active[1], x: clamp(cx - 46, 28, STAGE_W - 28), y: cy + 16, lead: false },
        { id: active[0], x: cx, y: cy - 4, lead: true },
        { id: active[2], x: clamp(cx + 46, 28, STAGE_W - 28), y: cy + 16, lead: false }
      ];
    }
    if (n === 4) {
      return [
        { id: active[1], x: clamp(cx - 56, 26, STAGE_W - 26), y: cy + 20, lead: false },
        { id: active[0], x: cx, y: cy - 8, lead: true },
        { id: active[2], x: clamp(cx + 56, 26, STAGE_W - 26), y: cy + 20, lead: false },
        { id: active[3], x: cx, y: cy + 36, lead: false }
      ];
    }
    return [
      { id: active[1], x: clamp(cx - 60, 24, STAGE_W - 24), y: cy + 18, lead: false },
      { id: active[0], x: cx, y: cy - 10, lead: true },
      { id: active[2], x: clamp(cx + 60, 24, STAGE_W - 24), y: cy + 18, lead: false },
      { id: active[3], x: clamp(cx - 28, 28, STAGE_W - 28), y: cy + 38, lead: false },
      { id: active[4], x: clamp(cx + 28, 28, STAGE_W - 28), y: cy + 38, lead: false }
    ];
  }

  isBurstReady() {
    const s = this.state;
    if (s.kind === 'seasonal' && s.sleigh) {
      if (s.sleigh.airY > 0.42 && (s.sleigh.tricksInJump || 0) < (s.sleigh.maxTricksInJump || 1)) return true;
      return s.fever >= 100 && s.sleigh.turboTimer <= 0;
    }
    return s.fever >= 100 && s.feverTimer <= 0 && s.uoTimer <= 0;
  }

  receiveExternalCheer(fromName = '동료 팬', text = '앙코르 파이팅!!') {
    const s = this.state;
    if (s.mode !== 'play') return false;
    if (s.feverTimer <= 0 && s.uoTimer <= 0) {
      s.fever = clamp(s.fever + 12, 0, 100);
    }
    if (s.bossActive && s.rivalTeamId) {
      s.audienceShare = clamp(s.audienceShare + 4, 0, 100);
    }
    this.addPopup(s.playerX, s.playerY - 62, `📣 ${fromName} 응원! 피버 +12%`, '#4de1d6', 16);
    this.emit({ type: 'peer_cheer', fromName, text });
    return true;
  }

  triggerBurst(fromUO = false) {
    const s = this.state;
    if (s.mode !== 'play') return false;
    if (s.kind === 'seasonal' && s.sleigh) {
      return triggerSleighAction(this);
    }
    if (!fromUO && s.fever < 100) return false;

    const totalCount = s.squad.length + (s.tourGuestId && !s.squad.includes(s.tourGuestId) ? 1 : 0);

    if (fromUO) {
      s.uoTimer = Math.max(s.uoTimer, 3.8);
      s.uoCount++;
      s.hitstopTimer = 0.04;
      this.triggerCutIn(this.hasMember('coco') ? 'coco' : 'chusi', 'ULTRA ORANGE BURST!!', '전 객석 주황빛 바다 · 무적 돌진!', '#ff7b00', 1.45);
      this.showBanner('울트라 오렌지 (UO) 버스트!!', '무적 돌진 + 전원 입덕 + 점유율 급상승!', '#ff7b00', 2.2);
      this.emit({ type: 'uo_burst' });
    } else {
      s.fever = 0;
      const isUnit = totalCount >= 2;
      s.feverTimer = (isUnit ? 4.8 : 4.0) + (s.regimeBonus.feverDurationAdd || 0) + (this.hasSkill('fever_turbo') ? 1.5 : 0);
      const label = isUnit ? `유닛곡 센터 피버! (${totalCount}인 합체)` : '츄시 레몬 피버 타임!!';
      const sub = isUnit ? `점수 ×${totalCount >= 4 ? 3 : 2} · 전 객석 하트 웨이브!` : '점수 ×2 · 초고속 레스 난사!';
      const cutId = isUnit && s.squad[1] ? s.squad[1] : 'chusi';
      s.hitstopTimer = 0.035;
      this.triggerCutIn(cutId, isUnit ? `${totalCount}인 합동 피버!!` : 'CHUSI LEMON FEVER!!', sub, isUnit ? '#ff6ba9' : '#ffd83b', 1.4);
      this.showBanner(label, sub, isUnit ? '#ff6ba9' : '#ffd83b', 2.4);
      this.emit({ type: 'fever', unit: isUnit, count: totalCount });
    }

    s.shakeTimer = 0.35;
    s.shakePower = 7;

    if (s.bossActive && s.rivalTeamId) {
      s.audienceShare = clamp(s.audienceShare + 12, 0, 100);
    }

    const burstBossChunk = s.bossMaxHp > 0 ? Math.max(4, Math.round(s.bossMaxHp * 0.05)) : 4;
    for (const o of s.otakus) {
      if (!o.converted && o.type === 'jijang') {
        o.hp = 0;
        this.satisfyOtaku(o, true);
      } else if (!o.converted && o.isBoss && s.bossPhaseGuard <= 0) {
        o.hp = Math.max(1, o.hp - burstBossChunk);
        this.addPopup(o.x, o.y - 26, '버스트 타격!!', '#ff9e2c', 16);
      }
    }
    for (const h of s.hazards) {
      if (!h.destroyed) {
        h.destroyed = true;
        s.score += Math.round(120 * s.regimeBonus.scoreMult);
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
    const miyuBonus = this.hasMember('miyu') ? 1.4 : 1;
    const mult = (1 + Math.min(2.5, s.chekiCount * 0.18)) * miyuBonus * s.regimeBonus.scoreMult;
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
    let clampedDt = clamp(Number(dt) || 0, 0, 0.05);
    const s = this.state;

    if (s.mode === 'finisher' && s.finisher) {
      const f = s.finisher;
      f.beatProgress += clampedDt * f.beatSpeed;
      if (s.shakeTimer > 0) s.shakeTimer = Math.max(0, s.shakeTimer - clampedDt);
      if (f.beatProgress >= 1.32) {
        // Missed timing window -> auto-complete beat as GOOD so player is never stuck
        this.tapFinisher();
      }
      return;
    }

    if (s.mode === 'cheki') {
      s.chekiTimer -= clampedDt;
      if (s.shakeTimer > 0) s.shakeTimer = Math.max(0, s.shakeTimer - clampedDt);
      if (s.chekiTimer <= 0) {
        s.mode = 'clear';
        this.emit({
          type: 'stage_clear',
          kind: s.kind, seasonId: s.seasonId, mountType: s.mountType,
          chapterIndex: s.chapterIndex, waveIndex: s.waveIndex,
          score: s.score, fans: s.fans, maxCombo: s.maxCombo,
          chekiCount: s.chekiCount, chekiSnaps: s.chekiSnaps, chekiBonusScore: s.chekiBonusScore,
          rivalTeamId: s.rivalTeamId, rivalFeaturedBoss: s.rivalFeaturedBoss,
          audienceShare: Math.round(s.audienceShare),
          nekaWins: s.nekaWins, nekaLost: s.nekaLost,
          grazeCount: s.grazeCount, hp: s.hp, maxHp: s.maxHp,
          activeSkills: [...s.activeSkills],
          finisherPerfects: s.finisherPerfects,
          finisherBonusRecruit: s.finisherBonusRecruit,
          bossRushTime: s.kind === 'boss_rush' ? Number(s.bossRushTotalTime.toFixed(1)) : null,
          sleighRaceTime: s.sleigh ? Number(s.sleigh.raceTime.toFixed(1)) : null,
          sleighFinishRank: s.sleigh?.finishRank || null,
          sleighTrackId: s.sleigh?.trackId || 'seoul',
          sleighJumps: s.sleigh?.jumpCount || 0,
          sleighTricks: s.sleigh?.trickCount || 0,
          sleighLongestJump: s.sleigh?.longestJump || 0,
          sleighCloseCalls: s.sleigh?.closeCalls || 0,
          sleighGates: s.sleigh?.gatesHit || 0
        });
      }
      return;
    }

    if (s.mode !== 'play') return;

    // Micro hitstop for crunchy AAA impact on big moments (revival, burst, phase shift)
    if (s.hitstopTimer > 0) {
      const consumed = Math.min(clampedDt, s.hitstopTimer);
      s.hitstopTimer = Math.max(0, s.hitstopTimer - consumed);
      if (s.cutIn) {
        s.cutIn.timer -= consumed;
        if (s.cutIn.timer <= 0) s.cutIn = null;
      }
      if (s.shakeTimer > 0) s.shakeTimer = Math.max(0, s.shakeTimer - consumed);
      clampedDt -= consumed;
      if (clampedDt <= 0.0001) return;
    }

    // Dedicated True 3D Downhill Sleigh Racing physics loop!
    if (s.kind === 'seasonal' && s.sleigh) {
      stepSleighRace(this, clampedDt);
      return;
    }

    s.elapsed += clampedDt;
    s.stageTime += clampedDt;
    if (s.kind === 'boss_rush') s.bossRushTotalTime += clampedDt;

    if (s.invulnTimer > 0) s.invulnTimer = Math.max(0, s.invulnTimer - clampedDt);
    if (s.uoTimer > 0) s.uoTimer = Math.max(0, s.uoTimer - clampedDt);
    if (s.feverTimer > 0) s.feverTimer = Math.max(0, s.feverTimer - clampedDt);
    if (s.mixTimer > 0) s.mixTimer = Math.max(0, s.mixTimer - clampedDt);
    if (s.magnetTimer > 0) s.magnetTimer = Math.max(0, s.magnetTimer - clampedDt);
    if (s.bannerTimer > 0) s.bannerTimer = Math.max(0, s.bannerTimer - clampedDt);
    if (s.bossBannerTimer > 0) s.bossBannerTimer = Math.max(0, s.bossBannerTimer - clampedDt);
    if (s.bossPhaseGuard > 0) s.bossPhaseGuard = Math.max(0, s.bossPhaseGuard - clampedDt);
    if (s.shakeTimer > 0) s.shakeTimer = Math.max(0, s.shakeTimer - clampedDt);
    if (s.rabiWaveFlash > 0) s.rabiWaveFlash = Math.max(0, s.rabiWaveFlash - clampedDt);
    if (s.cocoSparkFlash > 0) s.cocoSparkFlash = Math.max(0, s.cocoSparkFlash - clampedDt);
    if (s.miyuHealFlash > 0) s.miyuHealFlash = Math.max(0, s.miyuHealFlash - clampedDt);
    if (s.serenaBeamFlash > 0) s.serenaBeamFlash = Math.max(0, s.serenaBeamFlash - clampedDt);
    if (s.gritFlash > 0) s.gritFlash = Math.max(0, s.gritFlash - clampedDt);
    if (s.nekaAlertTimer > 0) s.nekaAlertTimer = Math.max(0, s.nekaAlertTimer - clampedDt);
    if (s.grazeFlash > 0) s.grazeFlash = Math.max(0, s.grazeFlash - clampedDt);
    if (s.cutIn) {
      s.cutIn.timer -= clampedDt;
      if (s.cutIn.timer <= 0) s.cutIn = null;
    }
    s.frontRowHot = s.playerY <= 445;
    s.heatTier = this.getLiveHeatTier();

    // Squad passives (Lv.3+ support idols reduce cooldown by 25%!)
    const shieldSupportLv = Math.max(s.memberLevels?.luna || 1, s.memberLevels?.noa || 1, s.memberLevels?.karin || 1);
    const shieldCooldown = shieldSupportLv >= 3 ? 10.5 : 14;
    if ((this.hasMember('luna') || this.hasMember('noa') || this.hasMember('karin')) && s.shield < 1) {
      s.lunaShieldTimer += clampedDt;
      if (s.lunaShieldTimer >= shieldCooldown) {
        s.lunaShieldTimer = 0;
        s.shield = 1;
        this.addPopup(s.playerX, s.playerY - 46, '실드 자동 생성 ON!', '#4de1d6', 15);
        this.emit({ type: 'shield' });
      }
    }

    if (this.hasMember('rabi')) {
      s.rabiSyncTimer += clampedDt;
      if (s.rabiSyncTimer >= 5.5) {
        s.rabiSyncTimer = 0;
        s.rabiWaveFlash = 0.7;
        let affected = 0;
        for (const o of s.otakus) {
          if (!o.converted && o.type === 'dd') {
            o.ddColorIndex = 0;
            o.ddTimer = -2.2;
            affected++;
          }
        }
        if (affected > 0) this.addPopup(s.playerX, s.playerY - 56, '라비 컬러 싱크로!!', '#b685ff', 15);
      }
    }

    if (this.hasMember('coco')) {
      s.cocoSparkTimer += clampedDt;
      if (s.cocoSparkTimer >= 11) {
        s.cocoSparkTimer = 0;
        s.cocoSparkFlash = 0.65;
        let zapped = 0;
        for (const o of s.otakus) {
          if (!o.converted && !o.isBoss && o.y >= 92 && o.y <= STAGE_H - 40) {
            o.hp -= 2;
            o.hitFlash = 0.16;
            zapped++;
            if (o.hp <= 0) this.satisfyOtaku(o, false, false);
          }
        }
        if (zapped > 0) {
          this.addPopup(s.playerX, s.playerY - 52, '코코 UO 스파크!! 🔥', '#ff8a2b', 16);
          this.emit({ type: 'mix_call' });
        }
      }
    }

    if (this.hasMember('serena')) {
      s.serenaBeamTimer += clampedDt;
      if (s.serenaBeamTimer >= 10) {
        s.serenaBeamTimer = 0;
        s.serenaBeamFlash = 0.75;
        let hit = 0;
        const bossHit = s.bossMaxHp > 0 ? Math.max(3, Math.round(s.bossMaxHp * 0.03)) : 3.5;
        for (const o of s.otakus) {
          if (!o.converted && o.y >= 90) {
            if (o.isBoss && s.bossPhaseGuard > 0) continue;
            o.hp -= o.isBoss ? bossHit : 3;
            o.hitFlash = 0.18;
            hit++;
            if (o.hp <= 0) this.satisfyOtaku(o, false, false);
          }
        }
        if (hit > 0) {
          this.addPopup(s.playerX, s.playerY - 58, '세레나 이클립스 문 빔! 🌙', '#9d4edd', 16);
          this.emit({ type: 'fever', unit: true, count: s.squad.length });
        }
      }
    }

    if (this.hasMember('miyu')) {
      s.miyuHealTimer += clampedDt;
      const miyuCd = (s.memberLevels?.miyu || 1) >= 3 ? 13.5 : 18;
      if (s.miyuHealTimer >= miyuCd) {
        s.miyuHealTimer = 0;
        s.miyuHealFlash = 0.8;
        if (s.hp < s.maxHp) {
          s.hp++;
          this.addPopup(s.playerX, s.playerY - 52, '미유 앙코르 힐 ♥', '#d9e4ff', 16);
        } else {
          const pts = Math.round(450 * s.regimeBonus.scoreMult);
          s.score += pts;
          this.addPopup(s.playerX, s.playerY - 52, `미유 축복 +${pts}! ✨`, '#d9e4ff', 15);
        }
        this.emit({ type: 'shield' });
      }
    }

    // Story mid-stage guest idol arrival
    if (s.pendingGuest && !s.guestJoined && s.stageTime >= s.stageConfig.duration * 0.28) {
      s.guestJoined = true;
      const idol = IDOLS[s.pendingGuest];
      if (!s.squad.includes(idol.id) && s.squad.length < 4) s.squad.push(idol.id);
      if (idol.id === 'luna') s.shield = Math.max(1, s.shield);
      this.showBanner(`${idol.name} 무대 합류!!`, `${idol.skillName} 발동!`, idol.color, 2.4);
      this.addPopup(s.playerX, s.playerY - 64, `${idol.name} JOIN!`, idol.color, 18);
      this.emit({ type: 'idol_join', idolId: idol.id });
    }

    // Smooth 2D movement (left/right/up/down within lower combat arena, boosted on Special Sleigh Mount!)
    const keySpeed = 430 * (s.mountType ? (s.stageConfig?.mountSpeedMult || 1.24) : 1);
    let kx = (s.moveRight ? 1 : 0) - (s.moveLeft ? 1 : 0);
    let ky = (s.moveDown ? 1 : 0) - (s.moveUp ? 1 : 0);
    if (kx !== 0 && ky !== 0) {
      kx *= 0.7071;
      ky *= 0.7071;
    }
    if (kx !== 0) s.targetX = clamp(s.targetX + kx * keySpeed * clampedDt, 38, STAGE_W - 38);
    if (ky !== 0) s.targetY = clamp(s.targetY + ky * keySpeed * clampedDt, PLAYER_MIN_Y, PLAYER_MAX_Y);
    const prevX = s.playerX;
    const prevY = s.playerY;
    const follow = 1 - Math.exp(-20 * clampedDt);
    s.playerX += (s.targetX - s.playerX) * follow;
    s.playerY += (s.targetY - s.playerY) * follow;
    s.playerVx = (s.playerX - prevX) / Math.max(0.001, clampedDt);
    s.playerVy = (s.playerY - prevY) / Math.max(0.001, clampedDt);

    const comboBoost = Math.min(0.42, s.combo * 0.012);
    const burstBoost = s.uoTimer > 0 ? 0.62 : s.feverTimer > 0 ? 0.38 : 0;
    const mixBoost = s.mixTimer > 0 ? 0.25 : 0;
    const speedMult = (s.stageConfig.baseSpeed || 1) + comboBoost + burstBoost + mixBoost;
    s.scrollY += 235 * speedMult * clampedDt;

    // Auto-fire Res
    const baseFire = s.kingbladeLv >= 4 ? 0.16 : s.kingbladeLv === 3 ? 0.19 : 0.22;
    const yuzuBoost = this.hasMember('yuzu') ? 1.22 : 1;
    const fireSpeedMult = (s.uoTimer > 0 || s.feverTimer > 0 ? 1.55 : 1) * (s.mixTimer > 0 ? 1.32 : 1) * yuzuBoost;
    s.fireTimer -= clampedDt * fireSpeedMult;
    if (s.fireTimer <= 0) {
      s.fireTimer = baseFire;
      this.fireRes();
    }

    // Boss Spawn check + pre-boss Roguelite 3-Choice Encore Skill Card offer!
    const cfg = s.stageConfig;
    if (!s.bossActive && !s.bossDefeated && !s.skillOfferedForStage && s.stageTime >= cfg.duration * 0.62 && cfg.duration >= 12) {
      if (this.offerEncoreSkills()) return;
    }
    const bossReady = !s.bossActive && !s.bossDefeated && s.stageTime >= cfg.duration;
    if (bossReady) {
      if (cfg.boss) this.spawnBossWave(cfg.boss);
      else { this.advanceTourWave(); return; }
    }

    // Rival 3-Phase Boss Pressure & Tug-of-War!
    if (s.bossActive) {
      s.bossElapsed += clampedDt;
      if (s.rivalTeamId) {
        s.rivalAttackTimer -= clampedDt;
        if (s.rivalAttackTimer <= 0) {
          const baseCadence = s.bossPhase === 3 ? 1.15 : s.bossPhase === 2 ? 1.48 : 1.85;
          s.rivalAttackTimer = Math.max(0.95, baseCadence / Math.max(0.95, s.bossDifficulty));
          this.triggerRivalBossAttack();
        }
        // Continuous rival stage pressure on Audience Share (forces active crowd management!)
        const phasePressure = s.bossPhase === 3 ? -2.9 : s.bossPhase === 2 ? -2.1 : -1.4;
        const advAdjust = s.rivalAdvantage >= 1.15 ? 0.7 : s.rivalAdvantage <= 0.9 ? -0.9 : 0;
        s.audienceShare = clamp(s.audienceShare + (phasePressure + advAdjust) * clampedDt, 0, 100);

        if (s.audienceShare <= 0) {
          if (this.tryChusiGritRevive('audience_lost')) return;
          s.mode = 'fail';
          this.emit({
            type: 'stage_fail',
            reason: 'audience_lost',
            kind: s.kind, chapterIndex: s.chapterIndex, waveIndex: s.waveIndex,
            score: s.score, fans: s.fans, maxCombo: s.maxCombo,
            chekiCount: s.chekiCount, wavesCleared: s.wavesCleared,
            rivalTeamId: s.rivalTeamId, activeSquad: [...s.squad],
            nekaWins: s.nekaWins, nekaLost: s.nekaLost
          });
          return;
        }
      }
    }

    s.otakuTimer -= clampedDt;
    if (s.otakuTimer <= 0) {
      const interval = (cfg.spawn.otakuInterval / Math.min(1.4, 0.92 + speedMult * 0.18)) * (s.bossActive ? 1.25 : 1);
      s.otakuTimer = Math.max(0.38, interval);
      this.spawnOtaku();
    }

    // VIP Key Otaku "Neka" spawn timer (guaranteed in CH.21-30 and periodic VIP guest in Tour!)
    const activeNeka = s.otakus.find(o => o.type === 'neka' && !o.converted);
    if (!activeNeka && (cfg.nekaConfig?.enabled || s.kind === 'tour')) {
      s.nekaSpawnTimer -= clampedDt;
      if (s.nekaSpawnTimer <= 0) {
        const respawn = Number(cfg.nekaConfig?.respawnInterval) || 24;
        s.nekaSpawnTimer = respawn;
        this.spawnNeka(s.nekaWins === 0 && s.nekaLost === 0 ? cfg.nekaConfig?.initialLane : null);
      }
    }

    s.itemTimer -= clampedDt;
    if (s.itemTimer <= 0) {
      s.itemTimer = cfg.spawn.itemInterval * (s.bossActive ? 1.15 : 0.95) * (0.82 + Math.random() * 0.36);
      this.spawnItem();
    }

    s.hazardTimer -= clampedDt;
    if (s.hazardTimer <= 0) {
      const hInt = cfg.spawn.hazardInterval * (s.bossActive ? 1.55 : 1);
      s.hazardTimer = Math.max(1.5, hInt * (0.8 + Math.random() * 0.35));
      this.spawnHazard();
    }

    this.updateBullets(clampedDt);
    this.updateOtakus(clampedDt, speedMult);
    this.updateItems(clampedDt, speedMult);
    this.updateHazards(clampedDt, speedMult);
    this.updateTelegraphs(clampedDt);
    this.updatePopups(clampedDt);

    if (s.bossActive) {
      const activeBosses = s.otakus.filter(o => o.isBoss && !o.converted);
      s.bossHp = activeBosses.reduce((sum, b) => sum + Math.max(0, b.hp), 0);
      this.checkBossPhaseTransitions();
      if (activeBosses.length === 0) {
        if (s.rivalTeamId && !s.finisherDone) {
          this.startBossFinisher();
        } else {
          s.bossActive = false;
          s.bossDefeated = true;
          this.onBossCleared();
        }
      }
    }
  }

  checkBossPhaseTransitions() {
    const s = this.state;
    if (!s.rivalTeamId || s.bossMaxHp <= 0) return;
    const hpRatio = s.bossHp / s.bossMaxHp;
    const team = RIVAL_TEAMS[s.rivalTeamId];

    if (s.bossPhase === 1 && hpRatio <= 0.66) {
      s.bossPhase = 2;
      s.bossPhaseGuard = 0.85;
      s.hitstopTimer = 0.04;
      s.shakeTimer = 0.3;
      s.shakePower = 6;
      this.triggerCutIn(s.rivalFeaturedBoss || team.leader, `PHASE 2 · ${team.name}`, '3갈래 유혹 파동 & 앙코르 빔 개방!', team.color, 1.45);
      this.showBanner(`🔥 PHASE 2 · ${team.name} 피버 돌입!!`, '3갈래 유혹 파동 & 오시헨 공세 강화!', team.color, 2.3);
      this.reportOtakuMood('oshihen', 'tempted', `${team.name} 피버 터졌다!! 흔들려!!`, { fromStage: 'init', priority: 3 });
      this.emit({ type: 'boss', title: 'PHASE 2' });
    } else if (s.bossPhase === 2 && hpRatio <= 0.33) {
      s.bossPhase = 3;
      s.bossPhaseGuard = 0.85;
      s.hitstopTimer = 0.045;
      s.shakeTimer = 0.35;
      s.shakePower = 7;
      this.triggerCutIn(s.rivalFeaturedBoss || team.leader, 'FINAL PHASE · CLIMAX!!', '최후의 앙코르 데스매치 돌입!', '#ff4769', 1.55);
      this.showBanner(`⚡ FINAL PHASE · 최후의 앙코르 데스매치!!`, '탄막을 피하고 객석 점유율을 사수하라!', '#ff4769', 2.4);
      this.reportOtakuMood('kogi', 'wavering', '양 팀 다 미쳤다!! 누가 이길지 모르겠어!!', { fromStage: 'init', priority: 3 });
      this.emit({ type: 'boss', title: 'PHASE 3' });
    }
  }

  triggerRivalBossAttack() {
    const s = this.state;
    const bosses = s.otakus.filter(o => o.isBoss && !o.converted);
    if (!bosses.length) return;
    const b = bosses[s.rivalPatternStep % bosses.length];
    s.rivalPatternStep++;
    const teamColor = RIVAL_TEAMS[s.rivalTeamId]?.color || '#e838b5';
    const spdBase = (210 + s.bossPhase * 24) * Math.min(1.25, s.bossDifficulty);
    const teamStyle = s.rivalTeamId === 'neon_blade' ? 'cyber' : s.rivalTeamId === 'crimson_hearts' ? 'flame' : 'moon';

    const spawnWave = (x, y, vx, speed, width = 62, extra = {}) => {
      s.hazards.push({
        id: this.nextId++, type: 'rival_wave',
        style: extra.style || teamStyle,
        curveSpin: extra.curveSpin || 0,
        x: clamp(x, 36, STAGE_W - 36), y, vx, width, height: 22,
        speed, color: extra.color || teamColor, destroyed: false, pulse: 0
      });
    };

    // Signature per-rival-team bullet patterns!
    if (s.rivalTeamId === 'neon_blade') {
      // NEON BLADE (COOL): Precision Cyber X-Cross Laser Grid & Fast Aimed Shards
      const aimVx = clamp((s.playerX - b.x) * 0.55, -135, 135);
      if (s.bossPhase === 1) {
        spawnWave(b.x, b.y + 24, aimVx, spdBase * 1.06, 54);
        spawnWave(b.x, b.y + 24, -aimVx * 0.65, spdBase * 0.96, 50);
      } else if (s.bossPhase === 2) {
        [-120, 0, 120].forEach(vx => spawnWave(b.x, b.y + 24, vx, spdBase * 1.05, 52));
        if (s.rivalPatternStep % 3 === 0) {
          this.spawnBossTelegraphBeam(s.playerX, '#00d4ff', 54);
        }
      } else {
        // Phase 3 Cyber Grid: twin parallel beams + crisp cross shards!
        if (s.rivalPatternStep % 2 === 0) {
          this.spawnBossTelegraphBeam(clamp(s.playerX - 68, 56, STAGE_W - 56), '#00d4ff', 48);
          this.spawnBossTelegraphBeam(clamp(s.playerX + 68, 56, STAGE_W - 56), '#6366f1', 48);
        }
        [-135, -45, 45, 135].forEach(vx => spawnWave(b.x, b.y + 24, vx, spdBase * 1.1, 48));
      }
    } else if (s.rivalTeamId === 'crimson_hearts') {
      // CRIMSON HEARTS (PASSION): Expanding Radial Guitar-Chord Fire Burst + Sweeping Rock Beam
      if (s.bossPhase === 1) {
        [-80, 0, 80].forEach(vx => spawnWave(b.x, b.y + 24, vx, spdBase * 0.98, 58));
      } else if (s.bossPhase === 2) {
        [-130, -65, 0, 65, 130].forEach((vx, idx) => {
          spawnWave(b.x, b.y + 24, vx, spdBase * (idx % 2 === 0 ? 1.04 : 0.9), 52);
        });
        if (s.rivalPatternStep % 3 === 0) {
          this.spawnBossTelegraphBeam(s.playerX, '#ff2e55', 62);
        }
      } else {
        // Phase 3 Rock Riff: alternating flame wall + heavy center blaze!
        if (s.rivalPatternStep % 2 === 0) {
          const safeLane = s.rivalPatternStep % 4 === 0 ? 1 : 2;
          [68, 162, 258, 352].forEach((lx, idx) => {
            if (idx !== safeLane) spawnWave(lx, b.y + 22, 0, spdBase * 1.08, 62);
          });
        } else {
          [-145, -72, 0, 72, 145].forEach(vx => spawnWave(b.x, b.y + 24, vx, spdBase * 1.06, 50));
          this.spawnBossTelegraphBeam(s.playerX, '#ff8a2b', 60);
        }
      }
    } else {
      // ECLIPSE MOON (MYSTIC): Curving Crescent Moonlight Mandala Spirals + Moon-Pillar Beams
      const spinDir = s.rivalPatternStep % 2 === 0 ? 1 : -1;
      if (s.bossPhase === 1) {
        spawnWave(b.x - 16, b.y + 24, -70 * spinDir, spdBase * 0.96, 56, { curveSpin: 95 * spinDir });
        spawnWave(b.x + 16, b.y + 24, 70 * spinDir, spdBase * 0.96, 56, { curveSpin: -95 * spinDir });
      } else if (s.bossPhase === 2) {
        [-115, 0, 115].forEach((vx, i) => {
          spawnWave(b.x, b.y + 24, vx, spdBase * 0.98, 54, { curveSpin: (i - 1) * -75 * spinDir });
        });
        if (s.rivalPatternStep % 3 === 0) {
          this.spawnBossTelegraphBeam(s.playerX, '#9d4edd', 60);
        }
      } else {
        // Phase 3 Moonlight Mandala: curving 4-arc spiral + twin moon pillars!
        [-130, -45, 45, 130].forEach(vx => {
          spawnWave(b.x, b.y + 24, vx, spdBase * 1.02, 52, { curveSpin: 110 * spinDir });
        });
        if (s.rivalPatternStep % 3 === 0) {
          this.spawnBossTelegraphBeam(s.playerX, '#9d4edd', 58);
          this.spawnBossTelegraphBeam(STAGE_W - s.playerX, '#2ec4b6', 54);
        }
      }
    }

    // Rival Bosses actively HUNT Neka's position first! Otherwise tempt another vulnerable otaku
    const activeNeka = s.otakus.find(o => o.type === 'neka' && !o.converted && o.mood !== 'tempted' && o.y > 130);
    const target = activeNeka || s.otakus.find(o => !o.converted && !o.isBoss && o.mood !== 'tempted' && o.y > 130 && o.y < 520 && (OTAKU_TYPES[o.type]?.oshihenRisk || 0) >= 0.35);
    if (target) {
      const isNeka = target.type === 'neka';
      target.temptTimer = isNeka ? 3.5 : 2.8;
      const moods = OTAKU_MOODS[target.type] || OTAKU_MOODS.oshihen;
      const laneTag = isNeka ? `[${NEKA_LANES[laneFromX(target.x)].short}] ` : '';
      const line = `${laneTag}${pick(moods.tempted)}`;
      this.setOtakuMood(target, 'tempted', line, { priority: 3 });
      if (isNeka) {
        s.nekaStatus = 'tempted';
        s.nekaAlertTimer = 1.2;
        this.addPopup(target.x, target.y - 34, `🚨 네카 유혹 위기! (${NEKA_LANES[laneFromX(target.x)].short})`, '#ff2e88', 16);
      }
    }
  }

  spawnBossTelegraphBeam(targetX, color = '#ff2e88', width = 60) {
    const s = this.state;
    if (s.telegraphs.length >= 2) return;
    s.telegraphs.push({
      id: this.nextId++,
      x: clamp(targetX, 46, STAGE_W - 46),
      width,
      color,
      phase: 'warn', // warn -> fire
      timer: 0.85,
      maxWarn: 0.85,
      fireDuration: 0.36,
      hitApplied: false,
      grazed: false
    });
  }

  updateTelegraphs(dt) {
    const s = this.state;
    if (!s.telegraphs.length) return;
    for (const t of s.telegraphs) {
      t.timer -= dt;
      if (t.phase === 'warn' && t.timer <= 0) {
        t.phase = 'fire';
        t.timer = t.fireDuration;
        s.shakeTimer = Math.max(s.shakeTimer, 0.18);
        s.shakePower = Math.max(s.shakePower, 5);
      }
      if (t.phase === 'fire') {
        const dist = Math.abs(s.playerX - t.x);
        const hitHalf = t.width * 0.44 + 14;
        if (!t.hitApplied && dist < hitHalf) {
          t.hitApplied = true;
          if (s.uoTimer > 0 || s.feverTimer > 0) {
            s.score += Math.round(200 * s.regimeBonus.scoreMult);
            this.addPopup(t.x, s.playerY - 24, '피버 빔 상쇄 +200!', '#ffd83b', 15);
          } else if (s.invulnTimer <= 0) {
            this.takeHazardHit({ type: 'rival_wave' });
          }
        } else if (!t.hitApplied && !t.grazed && dist >= hitHalf && dist < hitHalf + 42) {
          t.grazed = true;
          this.triggerGraze((t.x + s.playerX) * 0.5, s.playerY - 12, true);
        }
      }
    }
    s.telegraphs = s.telegraphs.filter(t => t.timer > 0);
  }

  triggerGraze(gx, gy, isBeam = false) {
    const s = this.state;
    s.grazeCount++;
    s.grazeFlash = 0.28;
    const heatMult = 1 + (s.heatTier || 0) * 0.12;
    const pts = Math.round((isBeam ? 240 : 150) * heatMult * s.regimeBonus.scoreMult);
    s.score += pts;
    if (s.feverTimer <= 0 && s.uoTimer <= 0) {
      s.fever = clamp(s.fever + (isBeam ? 9 : 6), 0, 100);
    }
    if (s.bossActive && s.rivalTeamId) {
      s.audienceShare = clamp(s.audienceShare + 2, 0, 100);
    }
    this.addPopup(gx, gy - 14, isBeam ? `⚡ JUST DODGE! +${pts}` : `⚡ GRAZE! +${pts}`, '#38bdf8', 14);
    if (this.hasSkill('graze_counter')) {
      for (const offset of [-140, 0, 140]) {
        s.bullets.push({
          id: this.nextId++, x: s.playerX, y: s.playerY - 26, prevX: s.playerX, prevY: s.playerY - 26,
          vx: offset, vy: -760, color: '#38bdf8', idolId: 'chusi', affinity: 'pop',
          power: 1.8 * s.regimeBonus.powerMult, radius: 10, pierce: 1, hitIds: new Set(),
          crit: false, homing: true, frontHot: true, alive: true
        });
      }
    }
    this.emit({ type: 'graze', x: gx, y: gy, points: pts, isBeam });
  }

  fireRes() {
    const s = this.state;
    const isBurst = s.uoTimer > 0 || s.feverTimer > 0;
    const frontMult = s.frontRowHot ? (this.hasSkill('frontrow_overdrive') ? 1.75 : 1.25) : 1;
    const heatMult = 1 + (s.heatTier || 0) * 0.08;
    const mainColor = s.uoTimer > 0 ? '#ff8c1a' : s.frontRowHot ? '#4de1d6' : s.kingbladeLv >= 4 ? '#ffeb55' : '#ffd83b';
    const power = (s.uoTimer > 0 || s.feverTimer > 0 ? 1.5 : 1) * (s.kingbladeLv >= 4 ? 1.25 : 1) * frontMult * heatMult * s.regimeBonus.powerMult;
    const spawnBullet = (x, y, vx, vy, color, idolId, opts = {}) => {
      s.bullets.push({
        id: this.nextId++, x, y, prevX: x, prevY: y, vx, vy, color, idolId,
        affinity: IDOLS[idolId]?.affinity || 'sun',
        power: opts.power || power,
        radius: opts.big ? 11 : 8,
        pierce: opts.pierce || 0,
        hitIds: opts.pierce ? new Set() : null,
        crit: Boolean(opts.crit),
        homing: Boolean(opts.homing),
        frontHot: s.frontRowHot,
        alive: true
      });
    };

    const y = s.playerY - 30;
    const mountPal = s.mountType && Array.isArray(s.stageConfig?.mountBulletPalette) ? s.stageConfig.mountBulletPalette : null;
    const mCol = (idx, fallback) => (mountPal ? mountPal[idx % mountPal.length] : fallback);
    const mPierce = s.mountType ? 1 : 0;
    if (s.kingbladeLv === 1) {
      spawnBullet(s.playerX, y, 0, -680, mCol(0, mainColor), 'chusi', { big: isBurst, pierce: mPierce });
    } else if (s.kingbladeLv === 2) {
      spawnBullet(s.playerX - 13, y, -16, -700, mCol(0, mainColor), 'chusi', { big: isBurst, pierce: mPierce });
      spawnBullet(s.playerX + 13, y, 16, -700, mCol(1, mainColor), 'chusi', { big: isBurst, pierce: mPierce });
    } else if (s.kingbladeLv === 3) {
      spawnBullet(s.playerX, y - 4, 0, -720, mCol(0, mainColor), 'chusi', { big: true, pierce: mPierce });
      spawnBullet(s.playerX - 16, y, -110, -680, mCol(1, '#ffe875'), 'chusi', { big: isBurst, pierce: mPierce });
      spawnBullet(s.playerX + 16, y, 110, -680, mCol(2, '#ffe875'), 'chusi', { big: isBurst, pierce: mPierce });
    } else {
      spawnBullet(s.playerX - 8, y - 4, -36, -750, mCol(0, '#ffd83b'), 'chusi', { big: true, pierce: mPierce });
      spawnBullet(s.playerX + 8, y - 4, 36, -750, mCol(1, '#4de1d6'), 'chusi', { big: true, pierce: mPierce });
      spawnBullet(s.playerX - 20, y, -155, -700, mCol(2, '#ff6ba9'), 'chusi', { big: true, pierce: mPierce });
      spawnBullet(s.playerX + 20, y, 155, -700, mCol(3, '#b685ff'), 'chusi', { big: true, pierce: mPierce });
    }

    const positions = this.getFormationPositions();
    for (const pos of positions) {
      if (pos.lead) continue;
      const idol = IDOLS[pos.id];
      if (!idol) continue;
      if (pos.id === 'momo') {
        spawnBullet(pos.x - 6, pos.y - 24, -45, -700, idol.color, 'momo', { big: isBurst });
        spawnBullet(pos.x + 6, pos.y - 24, 45, -700, idol.color, 'momo', { big: isBurst });
      } else if (pos.id === 'sora') {
        const extraP = (s.memberLevels?.sora || 1) >= 3 ? 1 : 0;
        spawnBullet(pos.x, pos.y - 26, 0, -790, idol.color, 'sora', { big: true, pierce: 3 + extraP, power: power * 1.15 });
      } else if (pos.id === 'reina') {
        const extraP = (s.memberLevels?.reina || 1) >= 3 ? 1 : 0;
        spawnBullet(pos.x - 8, pos.y - 24, 48, -780, idol.color, 'reina', { big: true, pierce: 2 + extraP, power: power * 1.15 });
        spawnBullet(pos.x + 8, pos.y - 24, -48, -780, idol.color, 'reina', { big: true, pierce: 2 + extraP, power: power * 1.15 });
      } else if (pos.id === 'scarlet') {
        const extraP = (s.memberLevels?.scarlet || 1) >= 3 ? 1 : 0;
        spawnBullet(pos.x, pos.y - 26, 0, -760, idol.color, 'scarlet', { big: true, pierce: 2 + extraP, power: power * 1.25 });
      } else if (pos.id === 'berry') {
        const isCrit = Math.random() < 0.25;
        spawnBullet(pos.x, pos.y - 24, (pos.x - s.playerX) * 0.5, -720, isCrit ? '#ff1e56' : idol.color, 'berry', {
          big: isCrit || isBurst, crit: isCrit, power: isCrit ? power * 3 : power * 1.1
        });
      } else if (pos.id === 'yuzu') {
        spawnBullet(pos.x, pos.y - 24, (pos.x - s.playerX) * 0.65, -760, idol.color, 'yuzu', { big: isBurst });
      } else {
        spawnBullet(pos.x, pos.y - 24, (pos.x - s.playerX) * 0.7, -690, idol.color, pos.id, { big: isBurst });
      }
    }

    // Active Encore Skill weapon add-ons!
    if (this.hasSkill('homing_hearts')) {
      spawnBullet(s.playerX, y - 6, 0, -640, '#ff6ba9', 'chusi', { big: true, homing: true, power: power * 1.15 });
    }
    if (this.hasSkill('twin_laser')) {
      spawnBullet(s.playerX - 18, y, -165, -760, '#b685ff', 'chusi', { pierce: 2, power: power * 0.95 });
      spawnBullet(s.playerX + 18, y, 165, -760, '#b685ff', 'chusi', { pierce: 2, power: power * 0.95 });
    }
    this.emit({ type: 'shot' });
  }

  spawnNeka(forcedLane = null) {
    const s = this.state;
    if (s.otakus.some(o => o.type === 'neka' && !o.converted)) return null;
    const laneId = forcedLane && NEKA_LANES[forcedLane] ? forcedLane : NEKA_LANE_IDS[Math.floor(this.rand() * NEKA_LANE_IDS.length)];
    const lane = NEKA_LANES[laneId];
    const def = OTAKU_TYPES.neka;
    const moods = OTAKU_MOODS.neka;
    const scaledHp = s.stageConfig?.act >= 6 ? 7 : s.stageConfig?.act === 5 ? 6 : def.hp;
    const targetY = s.bossActive ? 338 + Math.round(this.rand() * 52) : 255 + Math.round(this.rand() * 75);
    const neka = {
      id: this.nextId++,
      type: 'neka',
      x: lane.x,
      y: -36,
      targetX: lane.x,
      targetY,
      vx: 0,
      speed: def.speed,
      hp: scaledHp,
      maxHp: scaledHp,
      radius: def.radius,
      converted: false,
      convertTimer: 0,
      convertMaxTimer: 1.9,
      hitFlash: 0,
      ddPool: BASE_DD_COLORS,
      ddColorIndex: 0,
      ddTimer: 0,
      focusPhase: 0,
      mood: 'init',
      prevMood: 'init',
      moodBadge: '👑',
      moodFlash: 0.45,
      temptTimer: 0,
      isBoss: false,
      bossIdolId: null,
      wavePhase: 0,
      nekaLane: laneId,
      relocateTimer: 3.6,
      roamTimer: 14.5,
      speech: `[${lane.short}] ${pick(moods.init)}`
    };
    s.otakus.push(neka);
    s.nekaCurrentLane = laneId;
    s.nekaStatus = 'roaming';
    s.nekaZoneText = lane.label;
    s.nekaAlertTimer = 1.2;
    this.addPopup(lane.x, 195, `👑 네카 포착! ${lane.short}`, '#ffdf4d', 17);
    this.reportOtakuMood('neka', 'init', `📍 [${lane.label}]에 전설의 오타 네카 출현!!`, { priority: 3 });
    this.emit({ type: 'neka_spot', lane: laneId, zoneLabel: lane.label, x: lane.x });
    return neka;
  }

  spawnOtaku() {
    const s = this.state;
    const type = weightedPick(s.stageConfig.spawn.otakuWeights);
    const def = OTAKU_TYPES[type] || OTAKU_TYPES.oshi;
    const moods = OTAKU_MOODS[type] || OTAKU_MOODS.oshi;
    const x = 44 + Math.random() * (STAGE_W - 88);
    const squadHexes = [...new Set(s.squad.map(id => IDOLS[id]?.color).filter(Boolean))];
    const ddPool = [...squadHexes, '#ff526b', '#4de1d6'].slice(0, 5);
    const horizSpeed = type === 'overseas' ? (Math.random() < 0.5 ? -86 : 86) : type === 'dd' || type === 'oshihen' ? (Math.random() < 0.5 ? -38 : 38) : 0;
    // Show opening thought on interesting types so player sees their initial skepticism/curiosity!
    const showInitSpeech = ['jijang', 'oshihen', 'kogi', 'cheki_whale', 'camera', 'newbie'].includes(type) && Math.random() < 0.78;
    s.otakus.push({
      id: this.nextId++,
      type, x, y: -36, vx: horizSpeed,
      speed: def.speed * (0.92 + Math.random() * 0.16),
      hp: def.hp, maxHp: def.hp, radius: def.radius,
      converted: false, convertTimer: 0, convertMaxTimer: 1.65, hitFlash: 0,
      ddPool, ddColorIndex: Math.floor(Math.random() * ddPool.length), ddTimer: 0,
      focusPhase: Math.random() * 2,
      mood: 'init', // init | wavering | tempted | rescued | converted | stolen
      prevMood: 'init',
      moodBadge: moodIconFor(type, 'init'),
      moodFlash: 0,
      temptTimer: 0,
      isBoss: false, bossIdolId: null,
      wavePhase: Math.random() * Math.PI * 2,
      speech: showInitSpeech ? pick(moods.init) : ''
    });
  }

  spawnBossWave(bossCfg) {
    const s = this.state;
    s.bossActive = true;
    s.bossPhase = 1;
    s.bossPhaseGuard = 0.6;
    s.bossElapsed = 0;
    s.bossDifficulty = Number(bossCfg.difficulty) || 1.0;
    s.bossTitle = bossCfg.title;
    s.bossSubtitle = bossCfg.subtitle;
    s.bossBannerTimer = 2.6;

    if (bossCfg.kind === 'rival_team') {
      const tid = bossCfg.rivalTeamId || 'neon_blade';
      const team = RIVAL_TEAMS[tid];
      const roster = (s.rivalRosters[tid]?.length ? s.rivalRosters[tid] : team.defaultMembers).slice(0, 2);
      s.rivalTeamId = tid;
      s.rivalFeaturedBoss = bossCfg.featuredBoss || roster[0];
      s.rivalAffinity = team.affinity;
      s.rivalAdvantage = deckAdvantageAgainst(s.squad, team.affinity);
      s.audienceShare = s.rivalAdvantage >= 1.15 ? 55 : s.rivalAdvantage <= 0.9 ? 44 : 50;
      s.rivalAttackTimer = 1.4;
      s.rivalPatternStep = 0;

      // Dynamic HP scaling based on live squad DPS so the battle genuinely lasts ~50-60 seconds!
      const estDps = this.estimateSquadDps(team.affinity);
      const targetSec = Number(bossCfg.targetSeconds) || 52;
      const totalScaledHp = Math.max(220, Math.round(estDps * targetSec * 0.56 * s.bossDifficulty));

      const advLabel = s.rivalAdvantage >= 1.15
        ? `상성 우위 ×${s.rivalAdvantage}`
        : s.rivalAdvantage <= 0.9
          ? `상성 열세 ×${s.rivalAdvantage} (위험!)`
          : `상성 호각 (${AFFINITIES[team.affinity].icon}${AFFINITIES[team.affinity].name})`;
      this.showBanner(`⚔️ ${team.name} 3페이즈 보스전!`, `${advLabel} · 1분 총력 오타 쟁탈전!`, team.color, 2.8);
      this.reportOtakuMood('oshihen', 'init', `${team.name} 등장!! 어느 쪽을 응원하지?!`, { priority: 3 });
      this.emit({ type: 'boss', title: bossCfg.title, rivalTeamId: tid });

      const eachHp = roster.length >= 2 ? Math.ceil(totalScaledHp * 0.52) : totalScaledHp;
      s.bossMaxHp = eachHp * roster.length;
      s.bossHp = s.bossMaxHp;

      roster.forEach((idolId, idx) => {
        const idol = IDOLS[idolId] || IDOLS.reina;
        s.otakus.push({
          id: this.nextId++, type: 'frontrow',
          x: roster.length >= 2 ? STAGE_W * (idx === 0 ? 0.3 : 0.7) : STAGE_W * 0.5,
          y: -60, targetY: 238 + idx * 14,
          vx: (idx === 0 ? 1 : -1) * 105, speed: 135,
          hp: eachHp, maxHp: eachHp, radius: 44,
          converted: false, convertTimer: 0, hitFlash: 0,
          ddPool: BASE_DD_COLORS, ddColorIndex: 0, ddTimer: 0, focusPhase: 0,
          mood: 'init', temptTimer: 0,
          isBoss: true, bossIdolId: idol.id,
          wavePhase: idx * Math.PI,
          speech: idol.quote.slice(0, 18)
        });
      });
      return;
    }

    // Standard (non-rival) bosses also get gentle dynamic floor so they don't instantly vanish!
    const estDps = this.estimateSquadDps(null);
    const dynamicMinHp = Math.round(estDps * 9);
    const totalHp = Math.max(bossCfg.hp || 20, dynamicMinHp);

    this.showBanner(bossCfg.title, bossCfg.subtitle, '#ff6ba9', 2.6);
    this.emit({ type: 'boss', title: bossCfg.title });

    if (bossCfg.kind === 'jijang_trio') {
      const xs = [STAGE_W * 0.24, STAGE_W * 0.5, STAGE_W * 0.76];
      const eachHp = Math.max(5, Math.ceil(totalHp / 3));
      s.bossMaxHp = eachHp * 3;
      s.bossHp = s.bossMaxHp;
      xs.forEach((bx, idx) => {
        s.otakus.push({
          id: this.nextId++, type: 'jijang', x: bx, y: -40 - idx * 14,
          targetY: 226 + (idx === 1 ? -10 : 12), vx: (idx - 1) * 28, speed: 135,
          hp: eachHp, maxHp: eachHp, radius: 34, converted: false, convertTimer: 0,
          hitFlash: 0, ddPool: BASE_DD_COLORS, ddColorIndex: 0, ddTimer: 0, focusPhase: 0,
          mood: 'init', temptTimer: 0, isBoss: true, bossIdolId: null, wavePhase: idx * 1.4, speech: '😑 어디 한 번 보자'
        });
      });
    } else {
      const count = bossCfg.kind === 'frontrow_finale' ? 2 : 1;
      const eachHp = count === 2 ? Math.ceil(totalHp * 0.58) : totalHp;
      s.bossMaxHp = eachHp * count;
      s.bossHp = s.bossMaxHp;
      for (let i = 0; i < count; i++) {
        s.otakus.push({
          id: this.nextId++, type: 'frontrow',
          x: count === 2 ? STAGE_W * (i === 0 ? 0.32 : 0.68) : STAGE_W * 0.5,
          y: -55, targetY: 232 + i * 20, vx: (i === 0 ? 1 : -1) * 95, speed: 130,
          hp: eachHp, maxHp: eachHp, radius: 44, converted: false, convertTimer: 0,
          hitFlash: 0, ddPool: BASE_DD_COLORS, ddColorIndex: 0, ddTimer: 0, focusPhase: 0,
          mood: 'init', temptTimer: 0, isBoss: true, bossIdolId: null, wavePhase: i * Math.PI, speech: '👑 최전열 사수!!'
        });
      }
    }
  }

  spawnItem(forcedType = null, forcedX = null, forcedY = -28) {
    const s = this.state;
    const bonusKey = s.fortune?.weekdayTheme?.bonusKey;
    const weights = {
      kingblade: s.kingbladeLv < 4 ? (bonusKey === 'kingblade' ? 38 : 26) : 8,
      cheki: (this.hasMember('momo') ? 34 : 24) + (bonusKey === 'cheki' ? 12 : 0),
      flyer: bonusKey === 'flyer' ? 24 : 16,
      mic: s.shield === 0 ? (bonusKey === 'safety' ? 22 : 14) : 4,
      honey: s.hp < s.maxHp ? (bonusKey === 'safety' ? 24 : 16) : 4,
      uo: bonusKey === 'uo' ? 14 : 8
    };
    const type = forcedType || weightedPick(weights);
    s.items.push({
      id: this.nextId++, type,
      x: forcedX == null ? 46 + Math.random() * (STAGE_W - 92) : forcedX,
      y: forcedY, vy: 148, radius: 21, bob: Math.random() * Math.PI * 2, alive: true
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
      id: this.nextId++, type, x, y: -36,
      vx: type === 'barrier' ? (Math.random() < 0.5 ? -42 : 42) : 0,
      width: def.width, height: def.height,
      speed: type === 'howling' ? 225 : 178,
      destroyed: false, pulse: 0
    });
  }

  updateBullets(dt) {
    const s = this.state;
    for (const b of s.bullets) {
      if (!b.alive) continue;
      b.prevX = b.x;
      b.prevY = b.y;
      if (b.homing) {
        let best = null;
        let bestD2 = Infinity;
        for (const o of s.otakus) {
          if (o.converted || o.y < 92) continue;
          const d2 = dist2(b.x, b.y, o.x, o.y);
          if (d2 < bestD2) { bestD2 = d2; best = o; }
        }
        if (best) {
          const dx = best.x - b.x;
          const dy = best.y - b.y;
          const d = Math.max(1, Math.hypot(dx, dy));
          const spd = Math.hypot(b.vx, b.vy) || 680;
          b.vx += ((dx / d) * spd - b.vx) * Math.min(1, dt * 8.5);
          b.vy += ((dy / d) * spd - b.vy) * Math.min(1, dt * 8.5);
        }
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y < 88 || b.x < -30 || b.x > STAGE_W + 30) {
        b.alive = false;
        continue;
      }

      for (const o of s.otakus) {
        if (o.converted || o.y < 92) continue;
        if (b.hitIds && b.hitIds.has(o.id)) continue;
        const r = b.radius + o.radius;
        if (dist2(b.x, b.y, o.x, o.y) <= r * r) {
          this.hitOtaku(o, b);
          if (b.pierce > 0 && b.hitIds) {
            b.hitIds.add(o.id);
            b.pierce--;
          } else {
            b.alive = false;
            break;
          }
        }
      }
    }
    s.bullets = s.bullets.filter(b => b.alive);
  }

  hitOtaku(o, bullet) {
    const s = this.state;
    if (o.isBoss && s.bossPhaseGuard > 0) return;

    let dmg = bullet.power || 1;
    const targetAff = o.bossIdolId ? IDOLS[o.bossIdolId]?.affinity : OTAKU_TYPES[o.type]?.affinity;
    const affMult = affinityMultiplier(bullet.affinity, targetAff);
    dmg *= affMult;

    if (o.type === 'jijang' && this.hasMember('rabi')) dmg *= 1.85;
    if ((o.type === 'oshihen' || o.type === 'dd') && this.hasMember('ruby')) dmg *= 2.0;
    if ((o.type === 'neka' || o.type === 'oshihen') && this.hasSkill('neka_magnet')) dmg *= 2.0;
    if ((o.type === 'neka' || o.type === 'oshihen') && s.regimeBonus.nekaDmgMult > 1) dmg *= s.regimeBonus.nekaDmgMult;
    if (o.isBoss && (this.hasMember('sora') || this.hasMember('reina'))) dmg *= 1.3;
    if (o.isBoss) dmg *= s.regimeBonus.bossDmgMult;

    let specialPerfect = false;
    let specialLabel = '';

    // Rescuing a tempted otaku right before they flip to the rival!
    if (!o.isBoss && o.mood === 'tempted') {
      o.temptTimer = 0;
      const moods = OTAKU_MOODS[o.type] || OTAKU_MOODS.oshihen;
      const line = pick(moods.rescued);
      this.setOtakuMood(o, 'rescued', line, { priority: 3 });
      specialPerfect = true;
      specialLabel = o.type === 'neka' ? '👑 네카 구출!!' : '오시헨 저지!';
      dmg *= 2.5;
      if (o.type === 'neka') {
        s.nekaStatus = 'roaming';
        if (s.rivalTeamId) s.audienceShare = clamp(s.audienceShare + 14, 0, 100);
      } else if (s.rivalTeamId) {
        s.audienceShare = clamp(s.audienceShare + 9, 0, 100);
      }
    } else if (o.type === 'dd') {
      const pool = o.ddPool || BASE_DD_COLORS;
      const currentHex = pool[o.ddColorIndex % pool.length];
      const squadColors = s.squad.map(id => IDOLS[id]?.color);
      if (s.tourGuestId && IDOLS[s.tourGuestId]) squadColors.push(IDOLS[s.tourGuestId].color);
      if (squadColors.includes(currentHex)) {
        specialPerfect = true;
        specialLabel = '저격 레스!';
        dmg *= 1.8;
      }
    } else if (o.type === 'camera') {
      if (Math.sin(o.focusPhase * 4.5) > 0.35) {
        specialPerfect = true;
        specialLabel = '베스트샷 ×2.5!';
        dmg *= 2.2;
      }
    }

    if (bullet.crit) this.addPopup(o.x, o.y - 24, 'CRIT ×3!!', '#ff4769', 16);

    o.hp -= dmg;
    o.hitFlash = 0.14;

    if (o.isBoss && s.rivalTeamId) {
      const magnetBoost = s.squad.some(id => IDOLS[id]?.trait === 'magnet') ? 1.35 : 1;
      s.audienceShare = clamp(s.audienceShare + 0.14 * affMult * magnetBoost, 0, 100);
    }

    if (o.hp <= 0) {
      this.satisfyOtaku(o, false, specialPerfect, specialLabel);
    } else {
      this.emit({ type: 'hit', otakuType: o.type });
      // Live Emotional Shift: init -> wavering when below 72% HP!
      if (!o.isBoss && o.mood === 'init' && o.hp <= o.maxHp * 0.72) {
        const moods = OTAKU_MOODS[o.type] || OTAKU_MOODS.jijang;
        const line = pick(moods.wavering);
        this.setOtakuMood(o, 'wavering', line, { priority: 2 });
      }
    }
  }

  satisfyOtaku(o, fromBurst = false, specialPerfect = false, specialLabel = '') {
    const s = this.state;
    if (o.converted) return;
    o.converted = true;
    o.convertTimer = 1.65;
    o.convertMaxTimer = 1.65;
    const def = OTAKU_TYPES[o.type] || OTAKU_TYPES.oshi;
    const moods = OTAKU_MOODS[o.type] || OTAKU_MOODS.oshi;
    const convLine = o.bossIdolId
      ? (IDOLS[o.bossIdolId]?.waverQuote?.slice(0, 20) || '…완패야!')
      : pick(moods.converted);
    const shouldReport = !o.isBoss && (['neka', 'jijang', 'oshihen', 'kogi', 'cheki_whale', 'camera', 'overseas', 'newbie'].includes(o.type) || specialPerfect);
    this.setOtakuMood(o, 'converted', convLine, {
      report: shouldReport,
      priority: o.type === 'neka' ? 3 : specialPerfect || ['jijang', 'kogi', 'oshihen'].includes(o.type) ? 2 : 1
    });

    s.combo++;
    if (s.combo > s.maxCombo) s.maxCombo = s.combo;

    const totalCount = s.squad.length + (s.tourGuestId && !s.squad.includes(s.tourGuestId) ? 1 : 0);
    const heatScoreMult = 1 + (s.heatTier || 0) * 0.12;
    let mult = (1 + Math.min(1.5, s.combo * 0.04)) * heatScoreMult * s.regimeBonus.scoreMult;
    if (s.uoTimer > 0) mult *= 2;
    else if (s.feverTimer > 0) mult *= totalCount >= 4 ? 3 : 2;
    if (s.mixTimer > 0) mult *= 1.25;
    if (s.magnetTimer > 0) mult *= 1.15;
    if (o.type === 'oshi') mult *= 1.5;
    if (specialPerfect) {
      mult *= o.type === 'camera' ? 2.5 : 2;
      s.perfectDD++;
    }

    const pts = Math.round(def.points * mult);
    const fansEarned = Math.max(1, Math.round(def.fansGain * s.regimeBonus.fanMult));
    s.score += pts;
    s.fans += fansEarned;
    if (o.type === 'jijang') s.convertedJijang++;

    if (s.bossActive && s.rivalTeamId) {
      const magnetBoost = s.squad.some(id => IDOLS[id]?.trait === 'magnet') ? 1.35 : 1;
      const nekaSkillAdd = this.hasSkill('neka_magnet') && (o.type === 'neka' || o.type === 'oshihen') ? 6 : 0;
      const gain = ((o.type === 'neka' ? 18 : o.type === 'kogi' ? 12 : o.type === 'oshihen' ? 8 : o.isBoss ? 15 : 3) + nekaSkillAdd) * magnetBoost;
      s.audienceShare = clamp(s.audienceShare + gain, 0, 100);
    }

    const feverMult = (s.fortune?.weekdayTheme?.bonusKey === 'fever' ? 1.25 : 1)
      * (s.frontRowHot ? 1.25 : 1)
      * (this.hasSkill('fever_turbo') ? 1.45 : 1)
      * (this.hasMember('coco') ? 1.3 : 1)
      * (this.hasMember('scarlet') ? 1.25 : 1)
      * s.regimeBonus.feverGainMult;
    if (s.feverTimer <= 0 && s.uoTimer <= 0) {
      s.fever = clamp(s.fever + def.feverGain * feverMult, 0, 100);
    }

    const tag = specialLabel
      ? `${specialLabel} +${pts}`
      : o.type === 'neka'
        ? `👑 네카 마음 획득! +${pts}`
        : o.type === 'jijang'
          ? `입덕 완료! +${pts}`
          : o.type === 'kogi'
            ? `고인물 인정! +${pts}`
            : o.type === 'oshihen'
              ? `오시헨 성공! +${pts}`
              : `+${pts}`;
    this.addPopup(o.x, o.y - 18, tag, o.type === 'neka' ? '#ffdf4d' : specialPerfect ? '#4de1d6' : '#ffd83b', o.type === 'neka' || specialPerfect || o.isBoss ? 17 : 14);

    if (o.type === 'neka') {
      s.nekaWins++;
      s.nekaStatus = 'won';
      s.nekaCurrentLane = null;
      s.hitstopTimer = 0.038;
      this.spawnItem('cheki', clamp(o.x - 22, 42, STAGE_W - 42), o.y);
      this.spawnItem('cheki', clamp(o.x + 22, 42, STAGE_W - 42), o.y - 12);
      this.triggerCutIn('chusi', '👑 네카의 마음 획득!!', '점유율 +18% · 황금 체키 ×2 드롭!', '#ffdf4d', 1.35);
      if (s.bannerTimer <= 0.2) {
        this.showBanner('👑 네카의 마음 획득!!', s.bossActive && s.rivalTeamId ? '객석 점유율 +18% 대역전 · 황금 체키 ×2!' : '전설의 VIP 네카 입덕 · 황금 체키 ×2!', '#ffdf4d', 2.0);
      }
      this.emit({ type: 'neka_won', x: o.x, y: o.y, lane: o.nekaLane });
    } else if (o.type === 'cheki_whale') {
      this.spawnItem('cheki', clamp(o.x, 42, STAGE_W - 42), o.y);
    }

    if (o.type === 'mix') {
      const mixDur = 4.6 * (this.hasMember('yuzu') ? 1.5 : 1) * s.regimeBonus.mixDurationMult;
      s.mixTimer = mixDur;
      this.showBanner('타이가! 파이어! 사이바!', '콜 체인 발동 · 연사력 & 스피드 UP!', '#ff8a3d', 1.8);
      this.emit({ type: 'mix_call' });
    } else if (o.type === 'uo_fan' && !fromBurst) {
      this.triggerBurst(true);
    } else {
      this.emit({
        type: 'otaku_satisfied', otakuType: o.type, perfect: specialPerfect,
        points: pts, x: o.x, y: o.y
      });
    }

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
      if (o.moodFlash > 0) o.moodFlash = Math.max(0, o.moodFlash - dt);
      o.focusPhase += dt;
      if (o.converted) {
        o.convertTimer -= dt;
        o.y -= 24 * dt;
        continue;
      }

      // Tempted otaku countdown: if player doesn't rescue them with Res, they flip to the rival!
      if (o.mood === 'tempted' && o.temptTimer > 0) {
        o.temptTimer -= dt;
        if (o.temptTimer <= 0) {
          o.converted = true;
          o.convertTimer = 1.9;
          o.convertMaxTimer = 1.9;
          const isNeka = o.type === 'neka';
          const loss = isNeka ? 18 : 11;
          this.setOtakuMood(o, 'stolen', isNeka ? '이번엔 라이벌 구역 무대에 끌렸어…!' : '미안… 라이벌 쪽으로 갈게!', { priority: 3 });
          s.fansStolenByRival++;
          s.audienceShare = clamp(s.audienceShare - loss, 0, 100);
          this.addPopup(o.x, o.y - 16, isNeka ? '💔 네카 뺏김!! -18%' : '오시헨 뺏김! -11%', '#ff4769', isNeka ? 17 : 15);
          if (isNeka) {
            s.nekaLost++;
            s.nekaStatus = 'stolen';
            s.nekaCurrentLane = null;
            this.emit({ type: 'neka_stolen', x: o.x, y: o.y, lane: o.nekaLane });
          }
          continue;
        }
      }

      if (o.type === 'dd') {
        const pool = o.ddPool || BASE_DD_COLORS;
        o.ddTimer += dt;
        if (o.ddTimer >= 1.35) {
          o.ddTimer = 0;
          o.ddColorIndex = (o.ddColorIndex + 1) % pool.length;
        }
      }

      if (o.isBoss) {
        if (o.y < o.targetY) {
          o.y += o.speed * dt;
        } else {
          const phaseSpd = s.bossPhase === 3 ? 2.7 : s.bossPhase === 2 ? 2.25 : 1.75;
          o.wavePhase += dt * phaseSpd;
          o.x += Math.cos(o.wavePhase) * (105 + s.bossPhase * 18) * dt;
          o.x = clamp(o.x, 54, STAGE_W - 54);
        }
      } else if (o.type === 'neka') {
        // VIP Key Otaku "Neka": hovers in mid-field and relocates across left/center/right lanes!
        o.roamTimer -= dt;
        if (o.roamTimer <= 0 && o.mood !== 'tempted') {
          o.y += 185 * dt;
        } else {
          o.y += (o.targetY - o.y) * Math.min(1, dt * 4.2);
          o.y += Math.sin(s.elapsed * 3.5) * 14 * dt;
          if (o.mood !== 'tempted') {
            o.relocateTimer -= dt;
            if (o.relocateTimer <= 0) {
              o.relocateTimer = s.stageConfig?.act >= 6 ? 3.1 : 3.7;
              const others = NEKA_LANE_IDS.filter(l => l !== o.nekaLane);
              const nextLane = others[Math.floor(this.rand() * others.length)];
              o.nekaLane = nextLane;
              o.targetX = NEKA_LANES[nextLane].x;
              s.nekaCurrentLane = nextLane;
              s.nekaZoneText = NEKA_LANES[nextLane].label;
              s.nekaAlertTimer = 0.9;
              o.speech = `📍 ${NEKA_LANES[nextLane].short}으로 자리 이동!`;
              o.moodFlash = 0.45;
              this.addPopup(o.targetX, o.y - 26, `📍 네카 이동! ${NEKA_LANES[nextLane].short}`, '#ffdf4d', 15);
            }
          }
          o.x += (o.targetX - o.x) * Math.min(1, dt * 4.6);
          s.nekaCurrentLane = laneFromX(o.x);
          s.nekaStatus = o.mood === 'tempted' ? 'tempted' : 'roaming';
          s.nekaZoneText = NEKA_LANES[s.nekaCurrentLane].label;
        }
      } else {
        o.y += o.speed * speedMult * dt;
        o.x += o.vx * dt;
        if (o.x < 34 || o.x > STAGE_W - 34) o.vx *= -1;
      }

      const closeR = o.radius + 30;
      if (dist2(o.x, o.y, s.playerX, s.playerY) <= closeR * closeR) {
        if (s.uoTimer > 0 || o.type === 'oshi' || o.type === 'newbie') {
          o.hp = 0;
          this.satisfyOtaku(o, s.uoTimer > 0);
        }
      }
    }

    s.otakus = s.otakus.filter(o => (o.converted ? o.convertTimer > 0 : o.y < STAGE_H + 60));
    if (!s.otakus.some(o => o.type === 'neka' && !o.converted)) {
      s.nekaCurrentLane = null;
      if (s.nekaStatus === 'roaming' || s.nekaStatus === 'tempted') s.nekaStatus = 'none';
    }
  }

  updateItems(dt, speedMult) {
    const s = this.state;
    const magnetRange = s.magnetTimer > 0 ? 260 : this.hasMember('luna') ? 135 : 68;
    for (const item of s.items) {
      if (!item.alive) continue;
      item.bob += dt * 5;
      item.y += item.vy * Math.min(1.45, speedMult) * dt;
      const d2 = dist2(item.x, item.y, s.playerX, s.playerY);
      if (d2 < magnetRange * magnetRange) {
        const dx = s.playerX - item.x;
        const dy = s.playerY - item.y;
        const d = Math.max(1, Math.hypot(dx, dy));
        const pull = s.magnetTimer > 0 ? 520 : 310;
        item.x += (dx / d) * pull * dt;
        item.y += (dy / d) * pull * dt;
      }
      if (dist2(item.x, item.y, s.playerX, s.playerY) <= (item.radius + 32) ** 2) {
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
        s.score += Math.round(300 * s.regimeBonus.scoreMult);
        s.fever = clamp(s.fever + 15, 0, 100);
        this.addPopup(item.x, item.y - 16, '레인보우 보너스 +300!', '#ffd83b', 16);
      }
    } else if (item.type === 'uo') {
      this.triggerBurst(true);
    } else if (item.type === 'cheki') {
      s.chekiCount++;
      const pts = Math.round(180 * (this.hasMember('miyu') ? 1.4 : 1) * s.regimeBonus.scoreMult);
      s.score += pts;
      this.addPopup(item.x, item.y - 16, `체키권 +1! (${s.chekiCount})`, '#ff74b8', 16);
    } else if (item.type === 'flyer') {
      s.magnetTimer = 5.5;
      s.score += Math.round(140 * s.regimeBonus.scoreMult);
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
        s.score += Math.round(240 * s.regimeBonus.scoreMult);
        this.addPopup(item.x, item.y - 16, '목 컨디션 최상 +240!', '#ffbe4d', 16);
      }
    }
    this.emit({ type: 'item', itemType: item.type, item: def });
  }

  updateHazards(dt, speedMult) {
    const s = this.state;
    const karinSlow = this.hasMember('karin') ? 0.75 : 1;
    for (const h of s.hazards) {
      if (h.destroyed) continue;
      h.pulse += dt * 6;
      if (h.curveSpin) h.vx += h.curveSpin * dt;
      h.y += h.speed * speedMult * karinSlow * dt;
      h.x += h.vx * dt;
      if (h.x < h.width / 2 + 12 || h.x > STAGE_W - h.width / 2 - 12) h.vx *= -1;

      const hitX = Math.abs(h.x - s.playerX) < h.width * 0.44 + 18;
      const hitY = Math.abs(h.y - s.playerY) < h.height * 0.46 + 18;
      if (hitX && hitY) {
        if (s.uoTimer > 0 || s.feverTimer > 0) {
          h.destroyed = true;
          s.score += Math.round(150 * s.regimeBonus.scoreMult);
          s.shakeTimer = 0.1;
          s.shakePower = 4;
          this.addPopup(h.x, h.y, '피버 돌파 +150!', '#ff9e2c', 15);
          this.emit({ type: 'hazard_smash' });
        } else if (s.invulnTimer <= 0) {
          h.destroyed = true;
          this.takeHazardHit(h);
        }
      } else if (!h.grazed && s.uoTimer <= 0 && s.feverTimer <= 0 && s.invulnTimer <= 0) {
        const grazeX = Math.abs(h.x - s.playerX) < h.width * 0.56 + 44;
        const grazeY = Math.abs(h.y - s.playerY) < h.height * 0.55 + 42;
        if (grazeX && grazeY) {
          h.grazed = true;
          this.triggerGraze((h.x + s.playerX) * 0.5, (h.y + s.playerY) * 0.5, false);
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
      if (this.hasSkill('shield_nova')) {
        for (const hz of s.hazards) hz.destroyed = true;
        for (const o of s.otakus) {
          if (!o.converted && !o.isBoss && o.y >= 92) {
            o.hp -= 3;
            if (o.hp <= 0) this.satisfyOtaku(o, false, false);
          }
        }
        this.addPopup(s.playerX, s.playerY - 36, '🛡 실드 노바 대폭발!!', '#4de1d6', 17);
      } else {
        this.addPopup(s.playerX, s.playerY - 36, '실드 완벽 방어!', '#4de1d6', 16);
      }
      this.emit({ type: 'shield_block', hazardType: h.type });
      return;
    }

    s.hp = Math.max(0, s.hp - 1);
    s.combo = this.hasMember('berry') ? Math.floor(s.combo * 0.5) : 0;
    s.invulnTimer = 1.35;
    s.shakeTimer = 0.28;
    s.shakePower = 8;
    if (s.bossActive && s.rivalTeamId) {
      s.audienceShare = clamp(s.audienceShare - 9, 0, 100);
    }
    const def = HAZARD_TYPES[h.type] || HAZARD_TYPES.cable;
    const msg = this.hasMember('berry') ? `${def.name}! (베리 콤보 보호)` : `${def.name}!`;
    this.addPopup(s.playerX, s.playerY - 36, msg, '#ff526b', 16);
    this.emit({ type: 'hurt', hp: s.hp, hazardType: h.type });

    if (s.hp <= 0) {
      if (this.tryChusiGritRevive('hp_empty')) return;
      s.mode = 'fail';
      this.emit({
        type: 'stage_fail',
        reason: 'hp_empty',
        kind: s.kind, chapterIndex: s.chapterIndex, waveIndex: s.waveIndex,
        score: s.score, fans: s.fans, maxCombo: s.maxCombo,
        chekiCount: s.chekiCount, wavesCleared: s.wavesCleared,
        rivalTeamId: s.rivalTeamId, activeSquad: [...s.squad],
        nekaWins: s.nekaWins, nekaLost: s.nekaLost
      });
    }
  }

  onBossCleared() {
    const s = this.state;
    s.wavesCleared++;
    s.score += Math.round(600 * s.regimeBonus.scoreMult);
    const defeatedRivalTeam = s.rivalTeamId;
    const featured = s.rivalFeaturedBoss;
    const share = Math.round(s.audienceShare);
    this.emit({
      type: 'boss_clear', kind: s.kind,
      rivalTeamId: defeatedRivalTeam, rivalFeaturedBoss: featured, audienceShare: share
    });

    if (s.kind === 'boss_rush') {
      if (s.bossRushRound + 1 < BOSS_RUSH_ROUNDS.length) {
        this.advanceBossRushRound();
      } else {
        s.mode = 'clear';
        this.emit({
          type: 'stage_clear',
          kind: 'boss_rush',
          chapterIndex: 0, waveIndex: s.bossRushRound,
          score: s.score, fans: s.fans, maxCombo: s.maxCombo,
          chekiCount: s.chekiCount, chekiSnaps: 0, chekiBonusScore: 0,
          rivalTeamId: defeatedRivalTeam, rivalFeaturedBoss: featured,
          audienceShare: share, nekaWins: s.nekaWins, nekaLost: s.nekaLost,
          grazeCount: s.grazeCount, hp: s.hp, maxHp: s.maxHp,
          activeSkills: [...s.activeSkills],
          finisherPerfects: s.finisherPerfects,
          finisherBonusRecruit: s.finisherBonusRecruit,
          bossRushTime: Number(s.bossRushTotalTime.toFixed(1))
        });
      }
      return;
    }

    if (s.kind === 'story') {
      s.mode = 'cheki';
      s.chekiTimer = 5.0;
      s.chekiSnaps = 0;
      s.chekiBonusScore = 0;
      this.emit({ type: 'cheki_start', chekiCount: s.chekiCount });
    } else {
      this.advanceTourWave();
    }
  }

  advanceBossRushRound() {
    const s = this.state;
    s.bossRushRound++;
    const nextCfg = BOSS_RUSH_ROUNDS[s.bossRushRound];
    s.stageTime = 0;
    s.bossActive = false;
    s.bossDefeated = false;
    s.finisherDone = false;
    s.gritRevives = 0;
    s.hazards = [];
    s.telegraphs = [];
    s.stageConfig = { ...nextCfg, duration: 2.2 };
    s.rivalTeamId = nextCfg.boss.rivalTeamId;
    s.rivalFeaturedBoss = nextCfg.boss.featuredBoss;
    s.nekaSpawnTimer = nextCfg.nekaConfig?.firstDelay || 7;
    if (s.hp < s.maxHp) s.hp++;
    if (s.shield < 1) s.shield = 1;
    this.showBanner(`🔥 ROUND ${s.bossRushRound + 1}/3 · ${nextCfg.title}`, '컨디션 +1 · 실드 재충전 · 스킬 선택!', nextCfg.theme.accent, 2.4);
    this.offerEncoreSkills();
  }

  advanceTourWave() {
    const s = this.state;
    s.wavesCleared = Math.max(s.wavesCleared, s.waveIndex + 1);
    s.waveIndex++;
    s.stageTime = 0;
    s.bossActive = false;
    s.bossDefeated = false;
    s.finisherDone = false;
    s.skillOfferedForStage = false;
    s.gritRevives = 0;
    s.gritFlash = 0;
    s.stageConfig = getTourWave(s.waveIndex, s.tourRun);
    s.rivalTeamId = s.stageConfig.boss?.rivalTeamId || null;
    s.rivalFeaturedBoss = s.stageConfig.boss?.featuredBoss || null;
    if (s.hp < s.maxHp) s.hp++;

    const candidates = NEW_GEN_IDS.filter(id => !s.squad.includes(id));
    if (s.waveIndex % 2 === 1 && candidates.length) {
      const guestId = candidates[Math.floor(s.waveIndex / 2) % candidates.length];
      s.tourGuestId = guestId;
      const g = IDOLS[guestId];
      this.showBanner(`깜짝 게스트 ${g.name} 합류!!`, `${g.origin} · 이번 웨이브 지원!`, g.color, 2.6);
      this.emit({ type: 'tour_guest', idolId: guestId, waveIndex: s.waveIndex });
    } else {
      s.tourGuestId = null;
      this.showBanner(s.stageConfig.title, '컨디션 +1 회복 · 스카우트 티켓 +1!', s.stageConfig.theme.accent, 2.5);
    }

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

export { BASE_DD_COLORS as DD_COLORS };
