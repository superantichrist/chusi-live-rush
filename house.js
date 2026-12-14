// My Livehouse (마이 라이브하우스): Offline-friendly facility management, harvest,
// idle member guerrilla dispatches, and asynchronous P2P/NPC livehouse visiting!

import { IDOLS, IDOL_IDS } from './data.js';
import { localDateKey } from './journey.js';

export const FACILITY_MAX_LV = 5;

export const HOUSE_FACILITIES = Object.freeze([
  {
    id: 'practice',
    name: '🎤 보컬·댄스 연습실',
    short: '연습실',
    color: '#ffd83b',
    unlockCost: 0,
    upgradeCosts: [0, 0, 50, 110, 190, 300],
    spPerHour: [0, 24, 42, 66, 96, 135],
    appeal: [0, 20, 40, 65, 95, 130],
    desc: '시간이 지나면 자동으로 ⭐ 스타 포인트(SP)를 생산합니다. 대기 멤버를 배치하면 생산량 +50%!'
  },
  {
    id: 'photobooth',
    name: '📸 체키 포토부스 & 굿즈샵',
    short: '체키샵',
    color: '#ff6ba9',
    unlockCost: 45,
    upgradeCosts: [0, 45, 70, 130, 210, 320],
    spPerHour: [0, 16, 28, 44, 64, 90],
    shardsPerHarvest: [0, 1, 1, 2, 2, 3], // 5 shards -> +1 Scout Ticket!
    appeal: [0, 25, 50, 80, 115, 155],
    desc: '팬들이 들러 체키를 찍고 갑니다! 수확 시 ⭐ SP + 🎫 티켓 조각(5개당 티켓 +1) 획득!'
  },
  {
    id: 'cafe',
    name: '☕ 꿀물 & 라이브 카페',
    short: '꿀물카페',
    color: '#4de1d6',
    unlockCost: 80,
    upgradeCosts: [0, 80, 95, 160, 240, 350],
    spPerHour: [0, 18, 32, 50, 72, 100],
    startFeverBonus: [0, 5, 10, 15, 20, 25],
    appeal: [0, 30, 60, 95, 135, 180],
    desc: '하우스 매력도를 크게 높이고, 모든 라이브 시작 시 피버 게이지를 +5%~+25% 채워줍니다!'
  },
  {
    id: 'neka_lounge',
    name: '👑 네카 VIP 라운지',
    short: '네카라운지',
    color: '#ffdf4d',
    unlockCost: 130,
    upgradeCosts: [0, 130, 140, 220, 320, 460],
    spPerHour: [0, 28, 48, 75, 110, 155],
    nekaHeartBonus: [0, 1, 1, 2, 2, 3],
    appeal: [0, 50, 95, 145, 200, 270],
    desc: '전설의 VIP 오타 「네카」가 내 라이브하우스에 놀러 옵니다! 수확 시 대량 SP + 네카 마음 상승!'
  }
]);

export const DISPATCH_MISSIONS = Object.freeze([
  {
    id: 'hongdae_flyer',
    name: '🌧️ 홍대 거리 전단지 홍보',
    durationSec: 180, // 3 min
    rewardSp: 40,
    rewardShards: 1,
    rewardNekaHeart: 0,
    color: '#4de1d6',
    desc: '3분 · 대기 멤버가 홍대 거리에서 팬을 모아요! (⭐+40 SP · 티켓조각 +1)'
  },
  {
    id: 'seongsu_guest',
    name: '🎸 성수 록 페스 게스트 출연',
    durationSec: 600, // 10 min
    rewardSp: 105,
    rewardShards: 2,
    rewardNekaHeart: 1,
    color: '#ff6ba9',
    desc: '10분 · 대반 게스트로 출연해 대량 수익! (⭐+105 SP · 티켓조각 +2 · 네카마음 +1%)'
  },
  {
    id: 'neka_scout',
    name: '👑 VIP 네카 행방 탐문 원정',
    durationSec: 1200, // 20 min
    rewardSp: 185,
    rewardShards: 5, // full Scout Ticket!
    rewardNekaHeart: 3,
    color: '#ffdf4d',
    desc: '20분 · 네카의 비밀 스팟을 탐문! (⭐+185 SP · 🎫티켓 +1 · 네카마음 +3%)'
  }
]);

export const NPC_SHOWCASE_HOUSES = Object.freeze([
  {
    sid: 'npc_neon_blade',
    isNpc: true,
    name: '레이나 (네온☆블레이드)',
    houseName: '네온 사이버 스튜디오',
    appeal: 240,
    regimeNumber: 3,
    bestScore: 148000,
    facilities: { practice: 3, photobooth: 2, cafe: 2, neka_lounge: 1 },
    featuredIdols: ['reina', 'karin', 'sora'],
    nekaHere: true,
    wreaths: 18,
    greeting: '사이버 조명 세팅 완료! 화환 남기고 가면 답례 SP 드릴게.'
  },
  {
    sid: 'npc_crimson_hearts',
    isNpc: true,
    name: '스칼렛 (크림슨♥하츠)',
    houseName: '성수 블레이즈 록 아지트',
    appeal: 310,
    regimeNumber: 4,
    bestScore: 215000,
    facilities: { practice: 4, photobooth: 3, cafe: 2, neka_lounge: 2 },
    featuredIdols: ['scarlet', 'ruby', 'berry'],
    nekaHere: true,
    wreaths: 27,
    greeting: '스피커 풀볼륨 록 아지트다! 일손 돕고 체키 챙겨가라고!'
  },
  {
    sid: 'npc_eclipse_moon',
    isNpc: true,
    name: '세레나 (이클립스✦문)',
    houseName: '문라이트 그랜드 살롱',
    appeal: 420,
    regimeNumber: 5,
    bestScore: 340000,
    facilities: { practice: 5, photobooth: 4, cafe: 3, neka_lounge: 3 },
    featuredIdols: ['serena', 'noa', 'miyu'],
    nekaHere: true,
    wreaths: 42,
    greeting: '달빛 아래 고요한 살롱에 온 걸 환영해. 네카도 가끔 들르는 곳이지.'
  }
]);

export function defaultHouseState(now = Date.now()) {
  return {
    houseName: '스튜디오 말랑 지하 2층',
    shareEnabled: true, // Default ON, confirmed with 1-time prompt on first entry!
    sharePrompted: false,
    facilities: {
      practice: 1,
      photobooth: 0,
      cafe: 0,
      neka_lounge: 0
    },
    assignedIdols: {
      practice: 'chusi',
      photobooth: null,
      cafe: null,
      neka_lounge: null
    },
    lastHarvestAt: now,
    ticketShards: 0,
    wreathsReceived: 0,
    guestbook: [], // { name, action, text, date }
    dispatches: [], // { id, missionId, idolId, startedAt, endsAt }
    visitedToday: {}, // { [sid]: 'YYYY-MM-DD' }
    discoveredHouses: {} // { [sid]: HouseSnapshot }
  };
}

export function normalizeHouseState(raw, now = Date.now()) {
  const base = defaultHouseState(now);
  if (!raw || typeof raw !== 'object') return base;
  if (typeof raw.houseName === 'string' && raw.houseName.trim()) {
    base.houseName = raw.houseName.trim().slice(0, 20);
  }
  if (typeof raw.shareEnabled === 'boolean') base.shareEnabled = raw.shareEnabled;
  if (typeof raw.sharePrompted === 'boolean') base.sharePrompted = raw.sharePrompted;
  if (raw.facilities && typeof raw.facilities === 'object') {
    for (const f of HOUSE_FACILITIES) {
      const lv = Number(raw.facilities[f.id]);
      if (Number.isFinite(lv)) {
        base.facilities[f.id] = Math.max(f.id === 'practice' ? 1 : 0, Math.min(FACILITY_MAX_LV, Math.floor(lv)));
      }
    }
  }
  if (raw.assignedIdols && typeof raw.assignedIdols === 'object') {
    for (const f of HOUSE_FACILITIES) {
      const id = raw.assignedIdols[f.id];
      base.assignedIdols[f.id] = id && IDOL_IDS.includes(id) ? id : (f.id === 'practice' ? 'chusi' : null);
    }
  }
  if (Number.isFinite(raw.lastHarvestAt) && raw.lastHarvestAt > 0) base.lastHarvestAt = raw.lastHarvestAt;
  if (Number.isFinite(raw.ticketShards)) base.ticketShards = Math.max(0, Math.floor(raw.ticketShards));
  if (Number.isFinite(raw.wreathsReceived)) base.wreathsReceived = Math.max(0, Math.floor(raw.wreathsReceived));
  if (Array.isArray(raw.guestbook)) base.guestbook = raw.guestbook.slice(0, 24);
  if (Array.isArray(raw.dispatches)) {
    base.dispatches = raw.dispatches.filter(d => d && d.missionId && d.idolId && Number.isFinite(d.endsAt)).slice(0, 3);
  }
  if (raw.visitedToday && typeof raw.visitedToday === 'object') base.visitedToday = { ...raw.visitedToday };
  if (raw.discoveredHouses && typeof raw.discoveredHouses === 'object') {
    const entries = Object.entries(raw.discoveredHouses).slice(0, 20);
    base.discoveredHouses = Object.fromEntries(entries);
  }
  return base;
}

export function computeHouseAppeal(house) {
  let appeal = (house?.wreathsReceived || 0) * 5;
  for (const f of HOUSE_FACILITIES) {
    const lv = house?.facilities?.[f.id] || 0;
    appeal += f.appeal[lv] || 0;
  }
  return appeal;
}

export function computeHouseStartFever(house) {
  const cafeLv = house?.facilities?.cafe || 0;
  const def = HOUSE_FACILITIES.find(f => f.id === 'cafe');
  return def?.startFeverBonus?.[cafeLv] || 0;
}

export function previewHouseHarvest(house, now = Date.now()) {
  const elapsedMs = Math.max(0, now - (house?.lastHarvestAt || now));
  // Cap offline accumulation at 12 hours so returning players get a super juicy reward!
  const cappedHours = Math.min(12, elapsedMs / 3600000);
  let sp = 0;
  let shards = 0;
  let nekaHeart = 0;

  for (const f of HOUSE_FACILITIES) {
    const lv = house?.facilities?.[f.id] || 0;
    if (lv <= 0) continue;
    const assignedBoost = house?.assignedIdols?.[f.id] ? 1.5 : 1;
    sp += (f.spPerHour[lv] || 0) * cappedHours * assignedBoost;
    if (f.shardsPerHarvest && elapsedMs >= 60000) {
      shards += Math.floor((f.shardsPerHarvest[lv] || 0) * Math.max(1, cappedHours * 2));
    }
    if (f.nekaHeartBonus && elapsedMs >= 120000) {
      nekaHeart += f.nekaHeartBonus[lv] || 0;
    }
  }

  return {
    elapsedSec: Math.floor(elapsedMs / 1000),
    sp: Math.floor(sp),
    shards: Math.min(12, shards),
    nekaHeart: Math.min(5, nekaHeart),
    ready: Math.floor(sp) >= 1 || shards >= 1
  };
}

export function harvestHouse(save, now = Date.now()) {
  const house = save.house;
  const preview = previewHouseHarvest(house, now);
  if (!preview.ready) {
    return { ok: false, reason: '아직 수확할 스타 포인트가 모이는 중이에요! (잠시 뒤 다시 확인해 보세요)' };
  }
  house.lastHarvestAt = now;
  save.starPoints = (save.starPoints || 0) + preview.sp;
  let ticketsGained = 0;
  if (preview.shards > 0) {
    house.ticketShards = (house.ticketShards || 0) + preview.shards;
    while (house.ticketShards >= 5) {
      house.ticketShards -= 5;
      save.scoutTickets = (save.scoutTickets || 0) + 1;
      ticketsGained++;
    }
  }
  if (preview.nekaHeart > 0) {
    save.nekaHeart = Math.min(100, (save.nekaHeart ?? 50) + preview.nekaHeart);
  }
  const parts = [];
  if (preview.sp > 0) parts.push(`⭐+${preview.sp} SP`);
  if (preview.shards > 0) parts.push(`티켓조각 +${preview.shards}`);
  if (ticketsGained > 0) parts.push(`🎫스카우트 티켓 +${ticketsGained}!`);
  if (preview.nekaHeart > 0) parts.push(`👑네카 마음 +${preview.nekaHeart}%`);
  return {
    ok: true,
    ...preview,
    ticketsGained,
    message: `하우스 수확 완료! ${parts.join(' · ')}`
  };
}

export function upgradeFacility(save, facilityId) {
  const def = HOUSE_FACILITIES.find(f => f.id === facilityId);
  if (!def) return { ok: false, reason: '존재하지 않는 시설입니다.' };
  const house = save.house;
  const curLv = house.facilities[facilityId] || 0;
  if (curLv >= FACILITY_MAX_LV) return { ok: false, reason: `${def.short}은(는) 이미 MAX 레벨이에요!` };
  const cost = def.upgradeCosts[curLv + 1] || 999;
  if ((save.starPoints || 0) < cost) {
    return { ok: false, reason: `스타 포인트(⭐)가 부족해요! (필요 ${cost} SP / 보유 ${save.starPoints || 0} SP)` };
  }
  save.starPoints -= cost;
  house.facilities[facilityId] = curLv + 1;
  const verb = curLv === 0 ? '건설 완료!' : `Lv.${curLv + 1} 업그레이드!`;
  return { ok: true, level: curLv + 1, cost, message: `${def.name} ${verb}` };
}

export function assignIdolToFacility(save, facilityId, idolId) {
  const house = save.house;
  if (!house.facilities[facilityId]) return { ok: false, reason: '먼저 시설을 건설해 주세요!' };
  if (idolId && !IDOL_IDS.includes(idolId)) return { ok: false, reason: '잘못된 멤버입니다.' };
  // Clear idol from other facilities so one idol isn't cloned in two rooms
  if (idolId) {
    for (const f of HOUSE_FACILITIES) {
      if (house.assignedIdols[f.id] === idolId) house.assignedIdols[f.id] = null;
    }
  }
  house.assignedIdols[facilityId] = idolId || null;
  const name = idolId ? IDOLS[idolId].name : '없음';
  return { ok: true, message: `${HOUSE_FACILITIES.find(x => x.id === facilityId)?.short} 배치: ${name}` };
}

export function startDispatch(save, missionId, idolId, now = Date.now()) {
  const mission = DISPATCH_MISSIONS.find(m => m.id === missionId);
  if (!mission) return { ok: false, reason: '존재하지 않는 파견입니다.' };
  const st = save.memberStates?.[idolId];
  if (!st || st.status !== 'active') return { ok: false, reason: '현역 멤버만 파견할 수 있어요!' };
  const house = save.house;
  if (house.dispatches.length >= 3) return { ok: false, reason: '동시 파견은 최대 3팀까지 가능해요!' };
  if (house.dispatches.some(d => d.idolId === idolId)) {
    return { ok: false, reason: `${IDOLS[idolId].name}은(는) 이미 다른 파견 중이에요!` };
  }
  const dispatch = {
    id: `disp_${now}_${Math.random().toString(36).slice(2, 6)}`,
    missionId,
    idolId,
    startedAt: now,
    endsAt: now + mission.durationSec * 1000
  };
  house.dispatches.push(dispatch);
  return { ok: true, dispatch, message: `${IDOLS[idolId].name} · ${mission.name} 출발!` };
}

export function claimDispatch(save, dispatchId, now = Date.now()) {
  const house = save.house;
  const idx = house.dispatches.findIndex(d => d.id === dispatchId);
  if (idx < 0) return { ok: false, reason: '파견 정보를 찾을 수 없어요.' };
  const d = house.dispatches[idx];
  if (now < d.endsAt) {
    const rem = Math.ceil((d.endsAt - now) / 1000);
    return { ok: false, reason: `아직 복귀까지 ${rem}초 남았어요!` };
  }
  const mission = DISPATCH_MISSIONS.find(m => m.id === d.missionId);
  house.dispatches.splice(idx, 1);
  if (!mission) return { ok: false, reason: '미션 정보 오류' };

  save.starPoints = (save.starPoints || 0) + mission.rewardSp;
  house.ticketShards = (house.ticketShards || 0) + mission.rewardShards;
  let tickets = 0;
  while (house.ticketShards >= 5) {
    house.ticketShards -= 5;
    save.scoutTickets = (save.scoutTickets || 0) + 1;
    tickets++;
  }
  if (mission.rewardNekaHeart > 0) {
    save.nekaHeart = Math.min(100, (save.nekaHeart ?? 50) + mission.rewardNekaHeart);
  }
  const idolName = IDOLS[d.idolId]?.name || '멤버';
  const ticketTxt = tickets > 0 ? ` · 🎫티켓 +${tickets}!` : ` · 티켓조각 +${mission.rewardShards}`;
  return {
    ok: true,
    sp: mission.rewardSp,
    tickets,
    message: `${idolName} 파견 복귀!! ⭐+${mission.rewardSp} SP${ticketTxt}`
  };
}

export function buildMyHouseSnapshot(save, selfId, nickname) {
  const h = save.house;
  const featured = [
    ...new Set([
      ...Object.values(h.assignedIdols || {}).filter(Boolean),
      ...(save.selectedSquad || ['chusi'])
    ])
  ].slice(0, 4);
  return {
    sid: selfId,
    isNpc: false,
    name: nickname || '말랑프로듀서',
    houseName: h.houseName || '스튜디오 말랑 지하 2층',
    appeal: computeHouseAppeal(h),
    regimeNumber: save.regimeNumber || 1,
    bestScore: save.bestScore || 0,
    facilities: { ...h.facilities },
    featuredIdols: featured,
    nekaHere: (h.facilities?.neka_lounge || 0) >= 1,
    wreaths: h.wreathsReceived || 0,
    updatedAt: Date.now()
  };
}

export function visitRemoteHouse(save, targetHouse, action = 'wreath', todayKey = localDateKey()) {
  if (!targetHouse?.sid) return { ok: false, reason: '방문할 하우스가 없어요.' };
  const house = save.house;
  if (house.visitedToday[targetHouse.sid] === todayKey) {
    return { ok: false, reason: '오늘 이미 이 라이브하우스에 응원/방문을 마쳤어요! (내일 다시 가능)' };
  }
  house.visitedToday[targetHouse.sid] = todayKey;

  if (action === 'help') {
    save.starPoints = (save.starPoints || 0) + 18;
    house.ticketShards = (house.ticketShards || 0) + 1;
    let ticket = 0;
    if (house.ticketShards >= 5) {
      house.ticketShards -= 5;
      save.scoutTickets = (save.scoutTickets || 0) + 1;
      ticket = 1;
    }
    return {
      ok: true,
      action: 'help',
      sp: 18,
      ticket,
      message: `${targetHouse.houseName} 굿즈샵 일손 돕기 완료! ⭐+18 SP · 티켓조각 +1`
    };
  }

  save.starPoints = (save.starPoints || 0) + 25;
  return {
    ok: true,
    action: 'wreath',
    sp: 25,
    message: `${targetHouse.houseName}에 💐 축하 화환 전달! 답례 ⭐+25 SP 획득!`
  };
}

export function receiveHouseVisit(save, visit, todayKey = localDateKey()) {
  const house = save.house;
  house.wreathsReceived = (house.wreathsReceived || 0) + 1;
  save.starPoints = (save.starPoints || 0) + 25;
  const text = visit.action === 'help'
    ? '🧹 굿즈샵 일손을 도와주고 갔어요! (⭐+25 SP)'
    : '💐 축하 화환을 선물하고 갔어요! (⭐+25 SP)';
  house.guestbook.unshift({
    name: visit.fromName || '프로듀서',
    action: visit.action || 'wreath',
    text,
    date: todayKey
  });
  if (house.guestbook.length > 24) house.guestbook.length = 24;
  return { ok: true, sp: 25, text };
}
