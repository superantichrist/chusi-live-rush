import {
  IDOLS,
  IDOL_IDS,
  NEW_GEN_IDS,
  OTAKU_IDS,
  ITEM_IDS,
  GOODS_COLLECTION,
  CHAPTERS,
  evaluateSynergies
} from './data.js';
import { localDateKey } from './journey.js';

export const SAVE_KEY = 'chusi.liverush.v1';

export function defaultMemberStates() {
  const states = {};
  for (const id of IDOL_IDS) {
    states[id] = {
      status: id === 'chusi' ? 'active' : 'locked',
      appearances: 0,
      comebackRuns: 0,
      graduatedOnce: false
    };
  }
  return states;
}

export function defaultSave() {
  return {
    version: 2,
    v2Migrated: true,
    settings: { sound: true, bgm: true, volume: 0.55, haptics: true },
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
    // New Regime (신체제) v2 state
    scoutTickets: 2,
    chekiTicketProgress: 0,
    scoreMilestoneStep: 0,
    regimeNumber: 1,
    memberStates: defaultMemberStates(),
    releaseBoostReady: false,
    regimeHistory: []
  };
}

// Non-destructive v1 -> v2 migration that preserves 100% of existing player records!
export function migrateAndNormalizeSave(raw, todayKey = localDateKey()) {
  const base = defaultSave();
  if (!raw || typeof raw !== 'object' || ![1, 2].includes(raw.version)) {
    return { save: base, migratedFromV1: false, grantedTickets: 0 };
  }

  for (const k of ['sound', 'bgm', 'haptics']) {
    if (typeof raw.settings?.[k] === 'boolean') base.settings[k] = raw.settings[k];
  }
  if (Number.isFinite(raw.settings?.volume)) {
    base.settings.volume = Math.max(0, Math.min(1, raw.settings.volume));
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

  // Restore or initialize memberStates cleanly from unlockedIdols
  const validStatuses = ['locked', 'active', 'hiatus', 'graduated', 'transferred', 'released'];
  const states = defaultMemberStates();
  for (const id of IDOL_IDS) {
    const src = raw.memberStates?.[id];
    if (src && validStatuses.includes(src.status)) {
      states[id] = {
        status: id === 'chusi' ? 'active' : src.status,
        appearances: Math.max(0, Math.floor(Number(src.appearances) || 0)),
        comebackRuns: Math.max(0, Math.floor(Number(src.comebackRuns) || 0)),
        graduatedOnce: Boolean(src.graduatedOnce || src.status === 'graduated')
      };
    } else if (base.unlockedIdols.includes(id)) {
      states[id].status = 'active';
    }
  }
  base.memberStates = states;

  // Keep selectedSquad restricted to currently active members + leader Chusi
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

  let migratedFromV1 = false;
  let grantedTickets = 0;

  if (raw.version === 1 || !raw.v2Migrated) {
    migratedFromV1 = true;
    // Retroactively grant Scout Tickets based on existing player achievements (e.g. 160,000 pts -> 10+ tickets!)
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
      detail: `기존 기록 유지 · 신규 멤버 5명 추가 · 스카우트 티켓 ${grantedTickets}장 소급 지급!`,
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

  base.version = 2;
  base.v2Migrated = true;
  syncUnlockedList(base);
  return { save: base, migratedFromV1, grantedTickets };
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

export function computeDeckBuffs(save) {
  const synergies = evaluateSynergies(save.selectedSquad);
  const graduatedCount = IDOL_IDS.filter(id => id !== 'chusi' && save.memberStates[id]?.graduatedOnce).length;
  const legacyMult = 1 + graduatedCount * 0.08;
  const comebackMembers = save.selectedSquad.filter(id => (save.memberStates[id]?.comebackRuns || 0) > 0);
  const comebackMult = comebackMembers.length > 0 ? 1.25 : 1;
  const startFever = save.releaseBoostReady ? 50 : 0;

  return {
    synergies,
    graduatedCount,
    legacyMult,
    comebackMembers,
    comebackMult,
    scoreMult: Number((legacyMult * comebackMult).toFixed(3)),
    startFever
  };
}

export function recruitCostFor(save, idolId) {
  const idol = IDOLS[idolId];
  const st = save.memberStates[idolId];
  if (!idol || !st) return 99;
  if (st.status === 'locked') return idol.recruitCost;
  // Re-recruiting a graduated / transferred / released member costs just 1 ticket!
  if (['graduated', 'transferred', 'released'].includes(st.status)) return 1;
  return 0;
}

export function recruitMember(save, idolId, dateKey = localDateKey()) {
  const idol = IDOLS[idolId];
  const st = save.memberStates[idolId];
  if (!idol || !st || idolId === 'chusi') return { ok: false, reason: '잘못된 멤버예요.' };
  if (st.status === 'active') return { ok: false, reason: '이미 현역 활동 중인 멤버예요.' };
  if (st.status === 'hiatus') return resumeFromHiatus(save, idolId, dateKey);

  const cost = recruitCostFor(save, idolId);
  if (save.scoutTickets < cost) {
    return { ok: false, reason: `스카우트 티켓이 ${cost}장 필요해요. (보유 ${save.scoutTickets}장)` };
  }

  const prevStatus = st.status;
  save.scoutTickets -= cost;
  st.status = 'active';
  if (prevStatus === 'graduated') st.comebackRuns = Math.max(st.comebackRuns, 2);
  save.regimeNumber++;

  if (save.selectedSquad.length < 4 && !save.selectedSquad.includes(idolId)) {
    save.selectedSquad.push(idolId);
  }
  syncUnlockedList(save);

  if (NEW_GEN_IDS.includes(idolId) && !save.foundGoods.includes('new_regime_poster')) {
    save.foundGoods.push('new_regime_poster');
  }

  const verb = prevStatus === 'graduated'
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

export function transferOutMember(save, idolId, dateKey = localDateKey()) {
  const idol = IDOLS[idolId];
  const st = save.memberStates[idolId];
  if (!idol || !st || idolId === 'chusi' || !['active', 'hiatus'].includes(st.status)) {
    return { ok: false, reason: '현역/휴지 멤버만 타 팀으로 이적시킬 수 있어요.' };
  }
  st.status = 'transferred';
  save.selectedSquad = save.selectedSquad.filter(id => id !== idolId);
  save.regimeNumber++;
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
