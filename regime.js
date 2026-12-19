import {
  IDOLS,
  IDOL_IDS,
  NEW_GEN_IDS,
  RIVAL_IDOL_IDS,
  RIVAL_TEAMS,
  RIVAL_TEAM_IDS,
  OTAKU_IDS,
  ITEM_IDS,
  GOODS_COLLECTION,
  IDOL_LEVEL_MAX,
  IDOL_LEVEL_COSTS,
  CHAPTERS,
  evaluateSynergies,
  deckAdvantageAgainst
} from './data.js';
import { localDateKey } from './journey.js';
import { defaultHouseState, normalizeHouseState, computeHouseStartFever } from './house.js';

export const SAVE_KEY = 'chusi.liverush.v1';

export function defaultMemberStates() {
  const states = {};
  for (const id of IDOL_IDS) {
    const isRival = RIVAL_IDOL_IDS.includes(id);
    states[id] = {
      status: id === 'chusi' ? 'active' : isRival ? 'rival' : 'locked',
      level: 1,
      appearances: 0,
      comebackRuns: 0,
      graduatedOnce: false,
      goodwill: isRival ? 15 : 30,
      rivalTeamId: isRival ? IDOLS[id].team : null
    };
  }
  return states;
}

export function defaultRivalTeams() {
  const teams = {};
  for (const tid of RIVAL_TEAM_IDS) {
    teams[tid] = {
      members: [...RIVAL_TEAMS[tid].defaultMembers],
      winsAgainstUs: 0,
      lossesAgainstUs: 0,
      fansStolen: 0
    };
  }
  return teams;
}

export function defaultSave() {
  return {
    version: 3,
    v2Migrated: true,
    v3Migrated: true,
    settings: { sound: true, bgm: true, volume: 0.55, haptics: true, seasonTheme: 'auto' },
    unlockedIdols: ['chusi'],
    selectedSquad: ['chusi'],
    clearedChapters: [],
    foundOtaku: [],
    foundItems: [],
    foundGoods: ['first_kingblade'],
    bestScore: 0,
    bestFans: 0,
    bestTourWave: 0,
    totalCheki: 0,
    tourResume: null,
    news: [],
    unread: 0,
    daily: null,
    // v2 New Regime state
    scoutTickets: 2,
    chekiTicketProgress: 0,
    scoreMilestoneStep: 0,
    regimeNumber: 1,
    memberStates: defaultMemberStates(),
    releaseBoostReady: false,
    regimeHistory: [],
    // v3 Rival Teams & Sangokushi Diplomacy state
    rivalTeams: defaultRivalTeams(),
    // v3.2 VIP Key Otaku "Neka" Rivalry Tracker (lossless additive fields)
    nekaHeart: 50,
    nekaLocation: '홍대 라이브 골목 · 좌측 2열 기둥 뒤 (CH.21 목격 제보!)',
    nekaWins: 0,
    nekaStolen: 0,
    // v3.3 Zero-Server P2P Live Relay settings
    relay: {
      enabled: true,
      nickname: '',
      roomCode: 'GLOBAL'
    },
    // v7.0 Phase 6 Growth, 3-Slot Goods Equip & Boss Rush records
    starPoints: 60,
    equippedGoods: ['first_kingblade'],
    bestBossRushTime: null,
    bestBossRushScore: 0,
    bossRushClears: 0,
    // v8.0 My Livehouse (Facilities, Idle Dispatches & P2P Shared Directory)
    house: defaultHouseState(),
    // v9.0~v10.0 Seasonal Special Stage clears & World Tour 3D Downhill records
    seasonalClears: { christmas: 0, newyear: 0 },
    bestSleighTimes: { christmas: null, newyear: null },
    worldTrackRecords: {}
  };
}

// Lossless v1 / v2 -> v3 migration preserving 100% of existing player records!
export function migrateAndNormalizeSave(raw, todayKey = localDateKey()) {
  const base = defaultSave();
  if (!raw || typeof raw !== 'object' || ![1, 2, 3].includes(raw.version)) {
    return { save: base, migratedFromV1: false, migratedToV3: false, grantedTickets: 0 };
  }

  for (const k of ['sound', 'bgm', 'haptics']) {
    if (typeof raw.settings?.[k] === 'boolean') base.settings[k] = raw.settings[k];
  }
  if (Number.isFinite(raw.settings?.volume)) {
    base.settings.volume = Math.max(0, Math.min(1, raw.settings.volume));
  }
  if (['auto', 'christmas', 'newyear', 'default'].includes(raw.settings?.seasonTheme)) {
    base.settings.seasonTheme = raw.settings.seasonTheme;
  }
  if (Array.isArray(raw.unlockedIdols)) {
    base.unlockedIdols = [...new Set(['chusi', ...raw.unlockedIdols.filter(id => IDOL_IDS.includes(id))])];
  }
  if (Array.isArray(raw.clearedChapters)) {
    base.clearedChapters = [...new Set(raw.clearedChapters.filter(n => Number.isInteger(n) && n >= 0 && n < CHAPTERS.length))];
  }
  if (Array.isArray(raw.foundOtaku)) base.foundOtaku = [...new Set(raw.foundOtaku.filter(id => OTAKU_IDS.includes(id)))];
  if (Array.isArray(raw.foundItems)) base.foundItems = [...new Set(raw.foundItems.filter(id => ITEM_IDS.includes(id)))];
  if (Array.isArray(raw.foundGoods)) {
    base.foundGoods = [...new Set(['first_kingblade', ...raw.foundGoods.filter(id => GOODS_COLLECTION.some(g => g.id === id))])];
  }
  for (const k of ['bestScore', 'bestFans', 'bestTourWave', 'totalCheki', 'unread']) {
    if (Number.isFinite(raw[k])) base[k] = Math.max(0, Math.floor(raw[k]));
  }
  if (Array.isArray(raw.news)) {
    base.news = raw.news.slice(0, 30).filter(n => n && typeof n.title === 'string');
  }
  if (raw.tourResume && Number.isInteger(raw.tourResume.waveIndex) && raw.tourResume.tourRun?.dateKey) {
    base.tourResume = raw.tourResume;
  }
  if (raw.daily && raw.daily.date === todayKey) {
    base.daily = raw.daily;
  }

  const validStatuses = ['locked', 'rival', 'active', 'hiatus', 'graduated', 'transferred', 'released'];
  const states = defaultMemberStates();
  for (const id of IDOL_IDS) {
    const src = raw.memberStates?.[id];
    const isRival = RIVAL_IDOL_IDS.includes(id);
    if (src && validStatuses.includes(src.status)) {
      states[id] = {
        status: id === 'chusi' ? 'active' : src.status,
        level: Number.isFinite(src.level) ? Math.max(1, Math.min(IDOL_LEVEL_MAX, Math.floor(src.level))) : 1,
        appearances: Math.max(0, Math.floor(Number(src.appearances) || 0)),
        comebackRuns: Math.max(0, Math.floor(Number(src.comebackRuns) || 0)),
        graduatedOnce: Boolean(src.graduatedOnce || src.status === 'graduated'),
        goodwill: Number.isFinite(src.goodwill) ? Math.max(0, Math.min(100, Math.floor(src.goodwill))) : (isRival ? 15 : 30),
        rivalTeamId: src.rivalTeamId && RIVAL_TEAM_IDS.includes(src.rivalTeamId) ? src.rivalTeamId : (src.status === 'rival' ? IDOLS[id].team : null)
      };
    } else if (base.unlockedIdols.includes(id)) {
      states[id].status = 'active';
      states[id].rivalTeamId = null;
    }
  }
  base.memberStates = states;

  // Restore or sync Rival Teams rosters cleanly
  const rTeams = defaultRivalTeams();
  if (raw.rivalTeams && typeof raw.rivalTeams === 'object') {
    for (const tid of RIVAL_TEAM_IDS) {
      const src = raw.rivalTeams[tid];
      if (!src) continue;
      rTeams[tid] = {
        members: Array.isArray(src.members) ? [...new Set(src.members.filter(id => IDOL_IDS.includes(id) && id !== 'chusi'))] : [...RIVAL_TEAMS[tid].defaultMembers],
        winsAgainstUs: Math.max(0, Math.floor(Number(src.winsAgainstUs) || 0)),
        lossesAgainstUs: Math.max(0, Math.floor(Number(src.lossesAgainstUs) || 0)),
        fansStolen: Math.max(0, Math.floor(Number(src.fansStolen) || 0))
      };
    }
  }
  base.rivalTeams = rTeams;

  if (Array.isArray(raw.selectedSquad)) {
    base.selectedSquad = [
      ...new Set(['chusi', ...raw.selectedSquad.filter(id => IDOL_IDS.includes(id) && states[id]?.status === 'active')])
    ].slice(0, 4);
  }

  if (Number.isFinite(raw.regimeNumber)) base.regimeNumber = Math.max(1, Math.floor(raw.regimeNumber));
  if (Number.isFinite(raw.chekiTicketProgress)) base.chekiTicketProgress = Math.max(0, Math.min(4, Math.floor(raw.chekiTicketProgress)));
  if (Number.isFinite(raw.scoreMilestoneStep)) base.scoreMilestoneStep = Math.max(0, Math.floor(raw.scoreMilestoneStep));
  if (typeof raw.releaseBoostReady === 'boolean') base.releaseBoostReady = raw.releaseBoostReady;
  if (Array.isArray(raw.regimeHistory)) base.regimeHistory = raw.regimeHistory.slice(0, 30);
  if (Number.isFinite(raw.nekaHeart)) base.nekaHeart = Math.max(0, Math.min(100, Math.floor(raw.nekaHeart)));
  if (typeof raw.nekaLocation === 'string' && raw.nekaLocation.trim()) base.nekaLocation = raw.nekaLocation.slice(0, 80);
  if (Number.isFinite(raw.nekaWins)) base.nekaWins = Math.max(0, Math.floor(raw.nekaWins));
  if (Number.isFinite(raw.nekaStolen)) base.nekaStolen = Math.max(0, Math.floor(raw.nekaStolen));
  if (raw.relay && typeof raw.relay === 'object') {
    if (typeof raw.relay.enabled === 'boolean') base.relay.enabled = raw.relay.enabled;
    if (typeof raw.relay.nickname === 'string') base.relay.nickname = raw.relay.nickname.slice(0, 14);
    if (typeof raw.relay.roomCode === 'string' && raw.relay.roomCode.trim()) base.relay.roomCode = raw.relay.roomCode.slice(0, 16);
  }
  if (Number.isFinite(raw.starPoints)) {
    base.starPoints = Math.max(0, Math.floor(raw.starPoints));
  } else {
    // Retroactively reward existing veteran players with Star Points for Idol Growth!
    base.starPoints = Math.max(60, Math.floor(base.bestScore / 450) + base.totalCheki * 8 + base.clearedChapters.length * 14);
  }
  if (Array.isArray(raw.equippedGoods)) {
    base.equippedGoods = [...new Set(raw.equippedGoods.filter(id => base.foundGoods.includes(id)))].slice(0, 3);
  } else {
    base.equippedGoods = base.foundGoods.includes('first_kingblade') ? ['first_kingblade'] : [];
  }
  if (Number.isFinite(raw.bestBossRushTime) && raw.bestBossRushTime > 0) base.bestBossRushTime = Number(raw.bestBossRushTime.toFixed(1));
  if (Number.isFinite(raw.bestBossRushScore)) base.bestBossRushScore = Math.max(0, Math.floor(raw.bestBossRushScore));
  if (Number.isFinite(raw.bossRushClears)) base.bossRushClears = Math.max(0, Math.floor(raw.bossRushClears));
  base.house = normalizeHouseState(raw.house);
  if (raw.seasonalClears && typeof raw.seasonalClears === 'object') {
    base.seasonalClears = {
      christmas: Math.max(0, Math.floor(Number(raw.seasonalClears.christmas) || 0)),
      newyear: Math.max(0, Math.floor(Number(raw.seasonalClears.newyear) || 0))
    };
  }
  if (raw.bestSleighTimes && typeof raw.bestSleighTimes === 'object') {
    const xt = Number(raw.bestSleighTimes.christmas);
    const nt = Number(raw.bestSleighTimes.newyear);
    base.bestSleighTimes = {
      christmas: Number.isFinite(xt) && xt > 0 ? Number(xt.toFixed(1)) : null,
      newyear: Number.isFinite(nt) && nt > 0 ? Number(nt.toFixed(1)) : null
    };
  }
  if (raw.worldTrackRecords && typeof raw.worldTrackRecords === 'object') {
    const clean = {};
    for (const [tid, rec] of Object.entries(raw.worldTrackRecords)) {
      if (!rec || typeof rec !== 'object') continue;
      const bt = Number(rec.bestTime);
      clean[String(tid).slice(0, 20)] = {
        bestTime: Number.isFinite(bt) && bt > 0 ? Number(bt.toFixed(1)) : null,
        bestRank: rec.bestRank === 1 ? 1 : 2,
        clears: Math.max(0, Math.floor(Number(rec.clears) || 0))
      };
    }
    base.worldTrackRecords = clean;
  }

  let migratedFromV1 = false;
  let migratedToV3 = false;
  let grantedTickets = 0;

  if (raw.version === 1 || !raw.v2Migrated) {
    migratedFromV1 = true;
    const scoreSteps = Math.floor(base.bestScore / 15000);
    const chekiBonus = Math.floor(base.totalCheki / 5);
    const progressBonus = base.clearedChapters.length + base.bestTourWave;
    grantedTickets = Math.max(2, scoreSteps + chekiBonus + progressBonus);
    base.scoutTickets = grantedTickets;
    base.scoreMilestoneStep = Math.floor(base.bestScore / 20000);
    base.chekiTicketProgress = base.totalCheki % 5;

    if (base.bestScore >= 100000 && !base.foundGoods.includes('legend_100k_crown')) {
      base.foundGoods.push('legend_100k_crown');
    }
    base.news.unshift({
      title: '신체제(新体制) 업데이트 완료!',
      detail: `기존 기록 유지 · 스카우트 티켓 ${grantedTickets}장 소급 지급!`,
      date: todayKey
    });
    base.unread = Math.min(99, base.unread + 1);
    base.regimeHistory.unshift({
      date: todayKey,
      badge: '신체제 개막',
      text: `기존 최고기록 ${base.bestScore.toLocaleString('ko-KR')}점 계승 · 스카우트 티켓 ${grantedTickets}장 지급!`
    });
  } else {
    base.scoutTickets = Number.isFinite(raw.scoutTickets) ? Math.max(0, Math.floor(raw.scoutTickets)) : 2;
  }

  if (raw.version < 3 || !raw.v3Migrated) {
    migratedToV3 = true;
    base.news.unshift({
      title: '20챕터 & 3대 라이벌 팀 보스전 개막!',
      detail: '오타 12종 · 속성 상성 · 라이벌 팀 보스전 승리 시 영입/배웅(삼국지식 처우) 시스템이 추가됐어요!',
      date: todayKey
    });
    base.unread = Math.min(99, base.unread + 1);
  }

  base.version = 3;
  base.v2Migrated = true;
  base.v3Migrated = true;
  syncUnlockedList(base);
  return { save: base, migratedFromV1, migratedToV3, grantedTickets };
}

export function syncUnlockedList(save) {
  save.unlockedIdols = IDOL_IDS.filter(id => save.memberStates[id]?.status === 'active');
  if (!save.unlockedIdols.includes('chusi')) save.unlockedIdols.unshift('chusi');
  save.selectedSquad = [
    ...new Set(['chusi', ...save.selectedSquad.filter(id => save.memberStates[id]?.status === 'active')])
  ].slice(0, 4);
}

export function pushRegimeLog(save, badge, text, dateKey = localDateKey()) {
  save.regimeHistory.unshift({ date: dateKey, badge, text });
  if (save.regimeHistory.length > 30) save.regimeHistory.length = 30;
}

export function idolLevelUpCost(currentLevel = 1) {
  const lv = Math.max(1, Math.floor(Number(currentLevel) || 1));
  if (lv >= IDOL_LEVEL_MAX) return null;
  return IDOL_LEVEL_COSTS[lv + 1] || 999;
}

export function levelUpIdol(save, idolId, dateKey = localDateKey()) {
  const idol = IDOLS[idolId];
  const st = save.memberStates?.[idolId];
  if (!idol || !st) return { ok: false, reason: '존재하지 않는 멤버입니다.' };
  const lv = Math.max(1, st.level || 1);
  const cost = idolLevelUpCost(lv);
  if (cost === null) return { ok: false, reason: `${idol.name}은(는) 이미 MAX 레벨(Lv.${IDOL_LEVEL_MAX})이에요!` };
  if ((save.starPoints || 0) < cost) {
    return { ok: false, reason: `스타 포인트(⭐)가 부족해요! (필요 ${cost} SP / 보유 ${save.starPoints || 0} SP)` };
  }
  save.starPoints -= cost;
  st.level = lv + 1;
  const msg = `${idol.name} Lv.${st.level} 각성 완료! (화력 +12% · 점수 +8%${st.level === 3 || st.level === 5 ? ' · 고유 스킬 강화!!' : ''})`;
  pushRegimeLog(save, `Lv.${st.level} 육성`, msg, dateKey);
  return { ok: true, level: st.level, cost, message: msg };
}

export function toggleEquipGood(save, goodsId) {
  if (!save.foundGoods?.includes(goodsId)) return { ok: false, reason: '아직 획득하지 않은 굿즈/체키입니다.' };
  if (!Array.isArray(save.equippedGoods)) save.equippedGoods = [];
  const g = GOODS_COLLECTION.find(x => x.id === goodsId);
  if (!g) return { ok: false, reason: '알 수 없는 굿즈입니다.' };

  if (save.equippedGoods.includes(goodsId)) {
    save.equippedGoods = save.equippedGoods.filter(id => id !== goodsId);
    return { ok: true, equipped: false, message: `${g.name} 장착 해제!` };
  }
  if (save.equippedGoods.length >= 3) {
    return { ok: false, reason: '굿즈 장비 슬롯(최대 3칸)이 가득 찼어요! 기존 굿즈를 먼저 해제해 주세요.' };
  }
  save.equippedGoods.push(goodsId);
  return { ok: true, equipped: true, message: `${g.name} 장착 완료! (${g.equipLabel})` };
}

export function computeDeckBuffs(save) {
  const synergies = evaluateSynergies(save.selectedSquad);
  const graduatedCount = IDOL_IDS.filter(id => id !== 'chusi' && save.memberStates[id]?.graduatedOnce).length;
  const legacyMult = 1 + graduatedCount * 0.08;
  const comebackMembers = save.selectedSquad.filter(id => (save.memberStates[id]?.comebackRuns || 0) > 0);
  const comebackMult = comebackMembers.length > 0 ? 1.25 : 1;

  // Squad Idol Level bonuses (Lv.1..5)
  let levelPowerMult = 1;
  let levelScoreMult = 1;
  let gritBonus = 0;
  let maxGritAdd = 0;
  const memberLevels = {};
  for (const id of save.selectedSquad) {
    const lv = Math.max(1, save.memberStates?.[id]?.level || 1);
    memberLevels[id] = lv;
    levelPowerMult += (lv - 1) * 0.12;
    levelScoreMult += (lv - 1) * 0.08;
    if (id === 'chusi') {
      if (lv >= 3) gritBonus += 0.12;
      if (lv >= 5) maxGritAdd += 1;
    }
  }

  // 3-Slot Equipped Goods bonuses!
  const equipBonus = {
    scoreMult: 1,
    powerMult: 1,
    bossDmgMult: 1,
    feverGainMult: 1,
    feverDurationAdd: 0,
    mixDurationMult: 1,
    fanMult: 1,
    startKingbladeLv: 1,
    startFever: Math.min(100, (save.releaseBoostReady ? 50 : 0) + computeHouseStartFever(save.house)),
    startShield: 0,
    nekaDmgMult: 1,
    gritBonus
  };

  for (const gid of (save.equippedGoods || []).slice(0, 3)) {
    const g = GOODS_COLLECTION.find(x => x.id === gid);
    const b = g?.equipBonus;
    if (!b) continue;
    if (b.scoreMult) equipBonus.scoreMult *= b.scoreMult;
    if (b.powerMult) equipBonus.powerMult *= b.powerMult;
    if (b.bossDmgMult) equipBonus.bossDmgMult *= b.bossDmgMult;
    if (b.feverGainMult) equipBonus.feverGainMult *= b.feverGainMult;
    if (b.feverDurationAdd) equipBonus.feverDurationAdd += b.feverDurationAdd;
    if (b.mixDurationMult) equipBonus.mixDurationMult *= b.mixDurationMult;
    if (b.fanMult) equipBonus.fanMult *= b.fanMult;
    if (b.startKingbladeLv) equipBonus.startKingbladeLv = Math.max(equipBonus.startKingbladeLv, b.startKingbladeLv);
    if (b.startFever) equipBonus.startFever = Math.min(100, equipBonus.startFever + b.startFever);
    if (b.startShield) equipBonus.startShield += b.startShield;
    if (b.nekaDmgMult) equipBonus.nekaDmgMult *= b.nekaDmgMult;
    if (b.gritBonus) equipBonus.gritBonus += b.gritBonus;
  }

  return {
    synergies,
    graduatedCount,
    legacyMult,
    comebackMembers,
    comebackMult,
    memberLevels,
    levelPowerMult: Number(levelPowerMult.toFixed(3)),
    levelScoreMult: Number(levelScoreMult.toFixed(3)),
    equipBonus,
    maxGritAdd,
    scoreMult: Number((legacyMult * comebackMult * levelScoreMult * equipBonus.scoreMult).toFixed(3)),
    powerMult: Number((levelPowerMult * equipBonus.powerMult).toFixed(3)),
    startFever: equipBonus.startFever
  };
}

export function recruitCostFor(save, idolId) {
  const idol = IDOLS[idolId];
  const st = save.memberStates[idolId];
  if (!idol || !st) return 99;
  if (st.status === 'locked') return idol.recruitCost;
  if (['graduated', 'transferred', 'released'].includes(st.status)) return 1;
  return 0;
}

export function recruitMember(save, idolId, dateKey = localDateKey(), free = false) {
  const idol = IDOLS[idolId];
  const st = save.memberStates[idolId];
  if (!idol || !st || idolId === 'chusi') return { ok: false, reason: '잘못된 멤버예요.' };
  if (st.status === 'active') return { ok: false, reason: '이미 현역 활동 중인 멤버예요.' };
  if (st.status === 'hiatus') return resumeFromHiatus(save, idolId, dateKey);

  const cost = free ? 0 : recruitCostFor(save, idolId);
  if (!free && st.status === 'rival') {
    return { ok: false, reason: '라이벌 팀 소속 멤버는 보스전에서 승리한 뒤 영입 제의를 해야 해요!' };
  }
  if (save.scoutTickets < cost) {
    return { ok: false, reason: `스카우트 티켓이 ${cost}장 필요해요. (보유 ${save.scoutTickets}장)` };
  }

  const prevStatus = st.status;
  const prevRivalTeam = st.rivalTeamId;
  save.scoutTickets -= cost;
  st.status = 'active';
  st.rivalTeamId = null;
  st.goodwill = Math.min(100, (st.goodwill || 20) + 20);
  if (prevStatus === 'graduated') st.comebackRuns = Math.max(st.comebackRuns, 2);
  save.regimeNumber++;

  // Remove from any rival team roster if recruited from a rival!
  if (prevRivalTeam && save.rivalTeams?.[prevRivalTeam]) {
    save.rivalTeams[prevRivalTeam].members = save.rivalTeams[prevRivalTeam].members.filter(x => x !== idolId);
  }
  for (const tid of RIVAL_TEAM_IDS) {
    if (save.rivalTeams?.[tid]) {
      save.rivalTeams[tid].members = save.rivalTeams[tid].members.filter(x => x !== idolId);
    }
  }

  if (save.selectedSquad.length < 4 && !save.selectedSquad.includes(idolId)) {
    save.selectedSquad.push(idolId);
  }
  syncUnlockedList(save);

  if ((NEW_GEN_IDS.includes(idolId) || RIVAL_IDOL_IDS.includes(idolId)) && !save.foundGoods.includes('new_regime_poster')) {
    save.foundGoods.push('new_regime_poster');
  }

  const verb = prevStatus === 'rival'
    ? '라이벌 전격 영입'
    : prevStatus === 'graduated'
      ? '앙코르 복귀'
      : prevStatus === 'transferred'
        ? '재이적 영입'
        : prevStatus === 'released'
          ? '재데뷔 영입'
          : idol.recruitType === 'transfer'
            ? '전격 이적 영입'
            : '신멤버 영입';

  const msg = `제${save.regimeNumber}체제 출범! ${idol.name} ${verb}!`;
  pushRegimeLog(save, verb, msg, dateKey);
  return { ok: true, verb, message: msg };
}

export function setMemberHiatus(save, idolId, dateKey = localDateKey()) {
  const idol = IDOLS[idolId];
  const st = save.memberStates[idolId];
  if (!idol || !st || idolId === 'chusi' || st.status !== 'active') {
    return { ok: false, reason: '현역 멤버만 휴지할 수 있어요.' };
  }
  st.status = 'hiatus';
  save.selectedSquad = save.selectedSquad.filter(id => id !== idolId);
  syncUnlockedList(save);
  const msg = `${idol.name}, 컨디션 충전 휴지(활동 중단) 선언! 복귀 시 +25% 버프 대기`;
  pushRegimeLog(save, '휴지 선언', msg, dateKey);
  return { ok: true, message: msg };
}

export function resumeFromHiatus(save, idolId, dateKey = localDateKey()) {
  const idol = IDOLS[idolId];
  const st = save.memberStates[idolId];
  if (!idol || !st || st.status !== 'hiatus') {
    return { ok: false, reason: '휴지 중인 멤버가 아니에요.' };
  }
  st.status = 'active';
  st.comebackRuns = 3;
  if (save.selectedSquad.length < 4 && !save.selectedSquad.includes(idolId)) {
    save.selectedSquad.push(idolId);
  }
  syncUnlockedList(save);
  const msg = `${idol.name} 전격 활동 재개! 3판 동안 복귀 버프(+25% 점수) 발동!`;
  pushRegimeLog(save, '활동 재개', msg, dateKey);
  return { ok: true, message: msg };
}

export function graduateMember(save, idolId, dateKey = localDateKey()) {
  const idol = IDOLS[idolId];
  const st = save.memberStates[idolId];
  if (!idol || !st || idolId === 'chusi' || !['active', 'hiatus'].includes(st.status)) {
    return { ok: false, reason: '현역/휴지 멤버만 졸업 라이브를 열 수 있어요.' };
  }
  st.status = 'graduated';
  const firstTime = !st.graduatedOnce;
  st.graduatedOnce = true;
  save.selectedSquad = save.selectedSquad.filter(id => id !== idolId);
  save.regimeNumber++;
  if (firstTime) save.scoutTickets += 1;
  if (!save.foundGoods.includes('graduation_bouquet_cheki')) {
    save.foundGoods.push('graduation_bouquet_cheki');
  }
  syncUnlockedList(save);
  const msg = `${idol.name} 졸업 라이브 성료! 전당 입성 (영구 점수 +8%${firstTime ? ' · 🎫+1' : ''})`;
  pushRegimeLog(save, '졸업 전당', msg, dateKey);
  return { ok: true, message: msg, firstTime };
}

export function transferOutMember(save, idolId, dateKey = localDateKey(), targetRivalTeamId = null) {
  const idol = IDOLS[idolId];
  const st = save.memberStates[idolId];
  if (!idol || !st || idolId === 'chusi' || !['active', 'hiatus'].includes(st.status)) {
    return { ok: false, reason: '현역/휴지 멤버만 타 팀으로 이적시킬 수 있어요.' };
  }
  save.selectedSquad = save.selectedSquad.filter(id => id !== idolId);
  save.regimeNumber++;

  if (targetRivalTeamId && save.rivalTeams?.[targetRivalTeamId]) {
    st.status = 'rival';
    st.rivalTeamId = targetRivalTeamId;
    if (!save.rivalTeams[targetRivalTeamId].members.includes(idolId)) {
      save.rivalTeams[targetRivalTeamId].members.push(idolId);
    }
    syncUnlockedList(save);
    const tName = RIVAL_TEAMS[targetRivalTeamId].name;
    const msg = `[속보] ${idol.name}, 라이벌 팀 「${tName}」으로 전격 이적! 보스전에서 승리해 탈환하세요!`;
    pushRegimeLog(save, '충격 이적', msg, dateKey);
    return { ok: true, message: msg, targetRivalTeamId };
  }

  st.status = 'transferred';
  const fee = Math.max(1, Math.ceil((idol.recruitCost || 2) * 0.6));
  save.scoutTickets += fee;
  syncUnlockedList(save);
  const msg = `${idol.name}, 타 지하돌 그룹으로 전격 이적! (이적료 🎫+${fee})`;
  pushRegimeLog(save, '타 팀 이적', msg, dateKey);
  return { ok: true, message: msg, fee };
}

export function releaseMember(save, idolId, dateKey = localDateKey()) {
  const idol = IDOLS[idolId];
  const st = save.memberStates[idolId];
  if (!idol || !st || idolId === 'chusi' || !['active', 'hiatus'].includes(st.status)) {
    return { ok: false, reason: '현역/휴지 멤버만 방출할 수 있어요.' };
  }
  st.status = 'released';
  save.selectedSquad = save.selectedSquad.filter(id => id !== idolId);
  save.regimeNumber++;
  const refund = Math.max(1, idol.recruitCost || 1);
  save.scoutTickets += refund;
  save.releaseBoostReady = true;
  syncUnlockedList(save);
  const msg = `[운영 공지] ${idol.name} 방출(계약 종료) · 🎫+${refund} 환급 & 다음 판 피버 50% 시작!`;
  pushRegimeLog(save, '방출 공지', msg, dateKey);
  return { ok: true, message: msg, refund };
}

export function consumeRunBuffs(save) {
  let consumedComeback = false;
  for (const id of save.selectedSquad) {
    const st = save.memberStates[id];
    if (!st) continue;
    st.appearances = (st.appearances || 0) + 1;
    if (st.comebackRuns > 0) {
      st.comebackRuns--;
      consumedComeback = true;
    }
  }
  const usedReleaseBoost = Boolean(save.releaseBoostReady);
  save.releaseBoostReady = false;
  return { consumedComeback, usedReleaseBoost };
}

// ==================== SANGOKUSHI-STYLE POST-BOSS NEGOTIATION & DEFECTION ====================
export function getActiveRivalRoster(save, teamId) {
  const team = save.rivalTeams?.[teamId];
  const list = team?.members?.filter(id => IDOLS[id] && save.memberStates[id]?.status === 'rival') || [];
  if (list.length) return list;
  // Fallback if all members already recruited: original leader returns as friendly guest rival!
  return [RIVAL_TEAMS[teamId]?.leader || 'reina'];
}

export function pickWaveringRival(save, teamId, featuredBossId = null) {
  const roster = save.rivalTeams?.[teamId]?.members?.filter(id => save.memberStates[id]?.status === 'rival') || [];
  if (!roster.length) return null;
  // Priority 1: Any former Mallang member who defected to this rival team!
  const defected = roster.find(id => !RIVAL_IDOL_IDS.includes(id));
  if (defected) return defected;
  // Priority 2: Featured boss if still on rival team
  if (featuredBossId && roster.includes(featuredBossId)) return featuredBossId;
  // Priority 3: Highest goodwill member on that rival team!
  return [...roster].sort((a, b) => (save.memberStates[b]?.goodwill || 0) - (save.memberStates[a]?.goodwill || 0))[0];
}

export function calcRecruitChance(save, idolId, audienceShare = 65, useTicketBoost = false) {
  const idol = IDOLS[idolId];
  const st = save.memberStates[idolId];
  if (!idol || !st) return 0;

  // Base chance depends on goodwill (0..100) + affinity advantage + trait + audience dominance!
  let chance = 26 + Math.round((st.goodwill || 15) * 0.55);
  const adv = deckAdvantageAgainst(save.selectedSquad, idol.affinity);
  if (adv >= 1.15) chance += 14;
  else if (adv <= 0.9) chance -= 8;

  if (idol.trait === 'ambition') chance += 18;
  if (idol.trait === 'friendly') chance += 10;
  if (idol.trait === 'stageholic') chance += 8;
  if (idol.trait === 'loyalty') chance -= 15;

  // Former Mallang member returning home is easier to persuade!
  if (!RIVAL_IDOL_IDS.includes(idolId)) chance += 20;

  // Dominant audience share (>70%) makes them waver harder
  if (audienceShare >= 75) chance += 10;
  if (useTicketBoost) chance += 22;

  return Math.max(12, Math.min(96, chance));
}

export function negotiateRecruit(save, idolId, audienceShare = 65, useTicketBoost = false, randFn = Math.random, dateKey = localDateKey()) {
  const idol = IDOLS[idolId];
  const st = save.memberStates[idolId];
  if (!idol || !st) return { ok: false, accepted: false, message: '대상 멤버를 찾을 수 없어요.' };
  if (useTicketBoost && save.scoutTickets < 1) {
    return { ok: false, accepted: false, message: '선물용 스카우트 티켓이 부족해요!' };
  }
  if (useTicketBoost) save.scoutTickets -= 1;

  const chance = calcRecruitChance(save, idolId, audienceShare, useTicketBoost);
  const roll = randFn() * 100;
  if (roll < chance) {
    const res = recruitMember(save, idolId, dateKey, true);
    return {
      ok: true,
      accepted: true,
      chance,
      quote: idol.acceptQuote || `${idol.name}: 좋아! 말랑☆스타즈로 합류할게!`,
      message: res.message
    };
  }

  // Rejected gracefully -> goodwill still rises so next battle is much easier!
  const gain = idol.trait === 'friendly' ? 16 : 12;
  st.goodwill = Math.min(100, (st.goodwill || 15) + gain);
  save.scoutTickets += 1;
  pushRegimeLog(save, '영입 거절', `${idol.name}, 영입 제의 거절… 하지만 호감도 +${gain} (현재 ♥${st.goodwill})`, dateKey);
  return {
    ok: true,
    accepted: false,
    chance,
    goodwillGain: gain,
    quote: idol.rejectQuote || `${idol.name}: 아직은 팀을 떠날 수 없어… 다음 승부에서 다시 보자!`,
    message: `${idol.name}이(가) 정중히 거절했습니다 (호감도 ♥+${gain} · 위로 티켓 🎫+1)`
  };
}

export function negotiateRelease(save, idolId, dateKey = localDateKey()) {
  const idol = IDOLS[idolId];
  const st = save.memberStates[idolId];
  if (!idol || !st) return { ok: false, message: '대상 멤버를 찾을 수 없어요.' };

  const gain = idol.trait === 'friendly' ? 40 : 28;
  st.goodwill = Math.min(100, (st.goodwill || 15) + gain);
  save.scoutTickets += 1;
  const msg = `${idol.name}을(를) 쿨하게 배웅! 호감도 대폭 상승 ♥+${gain} (현재 ♥${st.goodwill}) · 🎫+1`;
  pushRegimeLog(save, '쿨한 배웅', msg, dateKey);
  return {
    ok: true,
    goodwillGain: gain,
    quote: idol.releaseQuote || `${idol.name}: 멋지게 보내줘서 고마워! 다음 무대에서 또 만나자!`,
    message: msg
  };
}

export function negotiateAbsorbFans(save, idolId, teamId, dateKey = localDateKey()) {
  const idol = IDOLS[idolId];
  const st = save.memberStates[idolId];
  if (!idol || !st) return { ok: false, message: '대상 멤버를 찾을 수 없어요.' };

  st.goodwill = Math.max(0, (st.goodwill || 15) - 10);
  const stolenFans = 25 + (save.selectedSquad.some(id => IDOLS[id]?.trait === 'magnet') ? 15 : 0);
  save.bestFans += stolenFans;
  save.totalCheki += 3;
  save.scoutTickets += 1;
  const tName = RIVAL_TEAMS[teamId]?.name || '라이벌 팀';
  const msg = `${tName} 객석에서 오타 ${stolenFans}명 대거 오시헨 흡수! (체키 +3 · 🎫+1 · ${idol.name} 호감 -10)`;
  pushRegimeLog(save, '오시헨 흡수', msg, dateKey);
  return {
    ok: true,
    stolenFans,
    quote: `${idol.name}: 큭… 우리 팬들을 그렇게 데려가다니! 다음엔 절대 안 져!!`,
    message: msg
  };
}

// Boss Defeat Dynamics: Rival steals some fans & may poach a non-loyal member!
export function applyBossDefeatDynamics(save, teamId, activeSquad, randFn = Math.random, dateKey = localDateKey()) {
  const team = RIVAL_TEAMS[teamId];
  if (!team || !save.rivalTeams?.[teamId]) return { fansLost: 0, defectedIdolId: null, message: '' };

  const rState = save.rivalTeams[teamId];
  rState.winsAgainstUs++;
  const fansLost = 12 + Math.floor(randFn() * 14);
  rState.fansStolen += fansLost;

  // Check if any non-Chusi squad member defects to the winning rival team!
  const candidates = activeSquad.filter(id => id !== 'chusi' && save.memberStates[id]?.status === 'active');
  let defectedIdolId = null;
  if (candidates.length > 0) {
    // Score each candidate's defection probability by trait & affinity disadvantage!
    const adv = deckAdvantageAgainst(activeSquad, team.affinity);
    const ranked = candidates.map(id => {
      const idol = IDOLS[id];
      let risk = 0.28;
      if (idol.trait === 'loyalty') risk = 0.06;
      else if (idol.trait === 'ambition') risk = 0.48;
      else if (idol.trait === 'stageholic') risk = 0.34;
      if (adv < 1) risk += 0.12;
      return { id, risk };
    }).sort((a, b) => b.risk - a.risk);

    const top = ranked[0];
    if (randFn() < top.risk) {
      defectedIdolId = top.id;
      transferOutMember(save, defectedIdolId, dateKey, teamId);
    }
  }

  const msg = defectedIdolId
    ? `패배 충격! 오타 ${fansLost}명 오시헨 & ${IDOLS[defectedIdolId].name}이(가) 「${team.name}」으로 전격 이적!!`
    : `보스전 패배… ${team.name}에게 오타 ${fansLost}명을 뺏겼습니다! (멤버들은 의리를 지켰어요)`;
  if (!defectedIdolId) pushRegimeLog(save, '오타 유출', msg, dateKey);

  return { fansLost, defectedIdolId, message: msg };
}
