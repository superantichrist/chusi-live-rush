import {
  IDOLS,
  IDOL_IDS,
  RIVAL_TEAMS,
  RIVAL_TEAM_IDS,
  AFFINITIES,
  TRAITS,
  MEMBER_STATUS_META,
  OTAKU_TYPES,
  OTAKU_IDS,
  ITEM_TYPES,
  ITEM_IDS,
  GOODS_COLLECTION,
  IDOL_LEVEL_MAX,
  CHAPTERS,
  ENCORE_SKILLS
} from './data.js';
import { dailyFortune, localDateKey, makeTourRun } from './journey.js';
import { LiveRushEngine, STAGE_W, STAGE_H, NEKA_LANES } from './engine.js';
import { StageRenderer } from './renderer.js';
import { StoryPlayer } from './story.js';
import {
  LiveRelay,
  DEFAULT_ROOM_CODE,
  sanitizeRoomCode,
  sanitizeNickname,
  generateDefaultNickname
} from './live-relay.js';
import {
  SAVE_KEY,
  migrateAndNormalizeSave,
  syncUnlockedList,
  computeDeckBuffs,
  recruitCostFor,
  recruitMember,
  setMemberHiatus,
  resumeFromHiatus,
  graduateMember,
  transferOutMember,
  releaseMember,
  consumeRunBuffs,
  pushRegimeLog,
  idolLevelUpCost,
  levelUpIdol,
  toggleEquipGood,
  getActiveRivalRoster,
  pickWaveringRival,
  calcRecruitChance,
  negotiateRecruit,
  negotiateRelease,
  negotiateAbsorbFans,
  applyBossDefeatDynamics
} from './regime.js';
import {
  FACILITY_MAX_LV,
  HOUSE_FACILITIES,
  DISPATCH_MISSIONS,
  NPC_SHOWCASE_HOUSES,
  computeHouseAppeal,
  computeHouseStartFever,
  previewHouseHarvest,
  harvestHouse,
  upgradeFacility,
  assignIdolToFacility,
  startDispatch,
  claimDispatch,
  buildMyHouseSnapshot,
  visitRemoteHouse,
  receiveHouseVisit
} from './house.js';
import {
  SEASON_CONFIGS,
  resolveActiveSeason,
  getAutoSeasonId,
  getSeasonConfig,
  getChusiSpriteForSeason,
  getSpecialStageForSeason,
  getSeasonScheduleHint
} from './season.js';
import { WORLD_TRACKS, WORLD_TRACK_IDS, getWorldTrack } from './sleigh3d.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function loadSaveSafe() {
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (_) {}
  const res = migrateAndNormalizeSave(raw, localDateKey());
  if (res.migratedFromV1 || res.migratedToV3) {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(res.save)); } catch (_) {}
  }
  return res;
}

const loaded = loadSaveSafe();
const save = loaded.save;
if (!save.relay) save.relay = { enabled: true, nickname: '', roomCode: DEFAULT_ROOM_CODE };
if (!save.relay.nickname) {
  save.relay.nickname = generateDefaultNickname();
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (_) {}
}
// Support direct room invite links: ?room=NEKA77
try {
  const urlRoom = new URLSearchParams(window.location.search).get('room');
  if (urlRoom) {
    save.relay.roomCode = sanitizeRoomCode(urlRoom);
    save.relay.enabled = true;
  }
} catch (_) {}

const audio = window.LiveRushAudio;
const renderer = new StageRenderer($('stage-canvas'));
const engine = new LiveRushEngine(onEngineEvent);
const story = new StoryPlayer($('story-screen'));
let relayModalOpen = false;
let houseModalOpen = false;
let houseTab = 'my';
let visitingHouse = null;
let houseRefreshTimer = null;
const relay = new LiveRelay({
  onUpdate: onRelayUpdate,
  onLiveEvent: onRelayLiveEvent,
  onCheer: onRelayCheer,
  onHouseSnapshot: onRelayHouseSnapshot,
  onHouseVisit: onRelayHouseVisit
});

let screen = 'home';
let dragging = false;
let lastPointerX = 0;
let lastPointerY = 0;
let toastTimer = null;
let lastFrame = performance.now();
let albumTab = 'idols';
let regimeTab = 'deck';
let chapterAct = 1;
let selectedWorldMount = null; // null = follow active season ('christmas' | 'newyear')
let resultPrimaryAction = null;
let resultSecondaryAction = null;

function activeSeasonId() {
  return resolveActiveSeason(save.settings?.seasonTheme || 'auto', new Date());
}

function chusiSprite() {
  return getChusiSpriteForSeason(activeSeasonId());
}

function idolSprite(id) {
  if (id === 'chusi') return chusiSprite();
  return IDOLS[id]?.sprite || './assets/chusi.png';
}

function applySeasonalTheme() {
  const sid = activeSeasonId();
  const cfg = getSeasonConfig(sid);
  const shell = $('game-shell');
  if (shell) shell.dataset.season = sid;
  renderer.setActiveSeason(sid);
  story.setChusiSprite(cfg.chusiSkin);

  const prefixEl = $('home-title-prefix');
  if (prefixEl) prefixEl.textContent = cfg.homeTitlePrefix || '츄시의';
  const subEl = $('home-sub');
  if (subEl) subEl.textContent = cfg.homeSub;

  const pill = $('home-season-btn');
  if (pill) {
    const autoId = getAutoSeasonId(new Date());
    const overrideTag = save.settings?.seasonTheme && save.settings.seasonTheme !== 'auto' ? ' (수동)' : '';
    pill.textContent = `${cfg.shortBadge}${overrideTag} · 테마/특집 ▸`;
    pill.hidden = false;
  }

  const playBtn = $('season-play-btn');
  const stageSid = sid === 'newyear' ? 'newyear' : 'christmas';
  const stageCfg = SEASON_CONFIGS[stageSid];
  if (playBtn && stageCfg) {
    const thumbEl = $('season-btn-thumb');
    const lblEl = $('season-play-label');
    const subBtnEl = $('season-play-sub');
    if (thumbEl) thumbEl.src = stageCfg.rideSkin;
    const wonCities = WORLD_TRACK_IDS.filter(id => save.worldTrackRecords?.[id]?.bestRank === 1).length;
    if (lblEl) {
      lblEl.textContent = stageSid === 'newyear'
        ? '🌍 3D 월드 투어 해돋이 썰매 · 6대 도시!'
        : '🌍 3D 월드 투어 루돌프 썰매 · 6대 도시!';
    }
    if (subBtnEl) {
      subBtnEl.textContent = wonCities > 0
        ? `🏆 1위 제패 ${wonCities}/6 도시 · 서울·도쿄·파리·뉴욕·알프스·런던!`
        : '서울·도쿄·파리·뉴욕·알프스·런던 3D 다운힐 점프 레이스!';
    }
  }
}

function persist() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (_) {}
}

function ensureDaily() {
  const today = localDateKey();
  if (!save.daily || save.daily.date !== today) {
    save.daily = { date: today, fans: 0, jijang: 0, cheki: 0, claimed: [] };
  }
  return save.daily;
}

function dailyQuests() {
  const d = ensureDaily();
  return [
    { title: '오늘의 입덕 행진', detail: '관객 30명 모으기', value: d.fans, target: 30 },
    { title: '지장 오타 공략가', detail: '지장 오타 5명 입덕', value: d.jijang, target: 5 },
    { title: '체키회 단골 아이돌', detail: '체키권 5장 모으기', value: d.cheki, target: 5 }
  ];
}

function addNews(title, detail) {
  save.news.unshift({ title, detail, date: localDateKey() });
  if (save.news.length > 30) save.news.length = 30;
  save.unread = Math.min(99, save.unread + 1);
  updateNewsBadge();
  persist();
}

function grantScoutTickets(count, reason) {
  if (!count || count <= 0) return;
  save.scoutTickets += count;
  addNews(`스카우트 티켓 +${count}!`, `${reason} · 신체제·덱에서 새 멤버를 영입·이적해 보세요!`);
}

function checkScoreMilestones(score) {
  if (score >= 100000) recordDiscovery('goods', 'legend_100k_crown');
  const step = Math.floor(score / 20000);
  if (step > save.scoreMilestoneStep) {
    const gained = step - save.scoreMilestoneStep;
    save.scoreMilestoneStep = step;
    grantScoutTickets(gained, `누적 최고점 ${(step * 20000).toLocaleString('ko-KR')}점 돌파`);
  }
}

function updateNewsBadge() {
  const btn = $('news-btn');
  btn.hidden = save.unread === 0 || screen !== 'play';
  $('news-count').textContent = save.unread > 9 ? '9+' : String(save.unread);
}

function toast(msg) {
  clearTimeout(toastTimer);
  $('toast').textContent = msg;
  $('toast').classList.add('visible');
  toastTimer = setTimeout(() => $('toast').classList.remove('visible'), 2600);
}

function syncAudioSettings() {
  audio?.setMuted(!save.settings.sound);
  audio?.setBgmEnabled(save.settings.bgm);
  audio?.setVolume(save.settings.volume);
  const icon = save.settings.sound ? '🔊' : '🔇';
  $('home-sound-btn').textContent = icon;
  $('hud-sound-btn').textContent = icon;
}

function activateAudio(startMusic = false) {
  audio?.unlock();
  syncAudioSettings();
  if (startMusic && save.settings.sound && save.settings.bgm) audio?.startBgm(false);
}

function getLocalRelayState() {
  const s = engine.state;
  const stageLabel = screen === 'play' || screen === 'pause' || screen === 'cheki'
    ? (s.kind === 'story' ? `CH.${s.stageConfig?.number || 1} ${s.bossActive ? '보스전!' : '라이브'}` : `투어 W.${s.waveIndex + 1}`)
    : '로비 대기 중';
  return {
    mode: screen,
    stage: stageLabel,
    score: screen === 'home' ? save.bestScore : s.score,
    fans: screen === 'home' ? save.bestFans : s.fans,
    combo: screen === 'play' ? s.combo : 0,
    squad: screen === 'play' ? s.squad : save.selectedSquad,
    nekaWins: screen === 'play' ? s.nekaWins : (save.nekaWins || 0),
    fever: screen === 'play' ? s.fever : 0,
    bossActive: screen === 'play' && s.bossActive
  };
}

function updateRelayBadges(snap = relay.getSnapshot()) {
  const pill = $('home-relay-btn');
  const txt = $('home-relay-text');
  if (pill && txt) {
    pill.classList.toggle('is-online', snap.status === 'online');
    pill.classList.toggle('is-connecting', snap.status === 'connecting');
    pill.classList.toggle('is-local', snap.status === 'local-only');
    if (!snap.enabled) {
      txt.textContent = '📡 LIVE OFF';
    } else if (snap.status === 'connecting') {
      txt.textContent = '📡 LIVE 연결중…';
    } else if (snap.status === 'online') {
      const roomTag = snap.roomCode === DEFAULT_ROOM_CODE ? '' : ` [${snap.roomCode}]`;
      txt.textContent = `📡 LIVE ${snap.onlineCount}명${roomTag}`;
    } else if (snap.status === 'local-only') {
      txt.textContent = `📡 로컬 ${snap.onlineCount}명`;
    } else {
      txt.textContent = '📡 LIVE 재시도';
    }
  }
  const hudBtn = $('hud-relay-btn');
  if (hudBtn) {
    const showHud = snap.enabled && snap.peerCount > 0 && screen === 'play';
    hudBtn.hidden = !showHud;
    if (showHud) {
      hudBtn.textContent = `📡 동접 ${snap.onlineCount}명 · 📣응원`;
    }
  }
}

function onRelayUpdate(snap) {
  updateRelayBadges(snap);
  if (relayModalOpen && !$('modal-backdrop').hidden) {
    renderRelayModalBody(snap);
  }
}

function onRelayLiveEvent(ev) {
  if (screen === 'play') {
    toast(`📡 ${ev.name}: ${ev.text}`);
  }
}

function onRelayCheer(cheer) {
  if (screen === 'play') {
    engine.receiveExternalCheer(cheer.name, cheer.text);
    if (save.settings.sound) audio?.cue('perfect');
    toast(`📣 ${cheer.name} 응원: "${cheer.text}" (피버 +12%!)`);
  } else {
    if (save.settings.sound) audio?.cue('perfect');
    toast(`📣 ${cheer.name}님의 앙코르 응원: "${cheer.text}"`);
  }
}

function syncMyHouseToRelay() {
  if (!save.house) return;
  if (save.house.shareEnabled) {
    relay.publishHouse(buildMyHouseSnapshot(save, relay.selfId, save.relay?.nickname));
  } else {
    relay.publishHouse(null);
  }
}

function onRelayHouseSnapshot(snap) {
  if (!snap?.sid || !save.house) return;
  if (!save.house.discoveredHouses) save.house.discoveredHouses = {};
  if (snap.hidden) {
    delete save.house.discoveredHouses[snap.sid];
  } else {
    save.house.discoveredHouses[snap.sid] = snap;
    const keys = Object.keys(save.house.discoveredHouses);
    if (keys.length > 20) {
      keys
        .sort((a, b) => (save.house.discoveredHouses[a]?.updatedAt || 0) - (save.house.discoveredHouses[b]?.updatedAt || 0))
        .slice(0, keys.length - 20)
        .forEach(k => delete save.house.discoveredHouses[k]);
    }
  }
  persist();
  if (houseModalOpen && houseTab === 'visit' && !visitingHouse && !$('modal-backdrop').hidden) {
    openHouseModal('visit');
  }
}

function onRelayHouseVisit(visit) {
  if (!save.house) return;
  const res = receiveHouseVisit(save, visit);
  if (save.settings.sound) audio?.cue('perfect');
  addNews('💐 마이 하우스 방문 도착!', `${visit.fromName}님이 ${res.text}`);
  persist();
  updateHome();
  syncMyHouseToRelay();
  toast(`💐 ${visit.fromName}: ${res.text}`);
  if (houseModalOpen && houseTab === 'my' && !$('modal-backdrop').hidden) {
    openHouseModal('my');
  }
}

function setScreen(next) {
  screen = next;
  $('game-shell').dataset.screen = next;
  $('home-screen').hidden = next !== 'home';
  $('hud').hidden = next !== 'play' && next !== 'skill';
  $('play-dock').hidden = next !== 'play';
  $('skill-screen').hidden = next !== 'skill';
  $('finisher-screen').hidden = next !== 'finisher';
  $('pause-screen').hidden = next !== 'pause';
  $('cheki-screen').hidden = next !== 'cheki';
  $('result-screen').hidden = next !== 'result';
  if (next !== 'play' && next !== 'skill' && next !== 'finisher') {
    $('drag-hint').hidden = true;
    audio?.stopBgm();
  }
  updateNewsBadge();
  updateRelayBadges();
  relay.publishState(getLocalRelayState());
  if (next === 'home') checkForNewAppVersion();
}

function nextStoryChapterIndex() {
  for (let i = 0; i < CHAPTERS.length; i++) {
    if (!save.clearedChapters.includes(i)) return i;
  }
  return CHAPTERS.length - 1;
}

function hasAffordableRecruit() {
  return IDOL_IDS.some(id => {
    if (id === 'chusi') return false;
    const st = save.memberStates[id]?.status;
    return st === 'locked' && save.scoutTickets >= recruitCostFor(save, id);
  });
}

function updateHome() {
  ensureDaily();
  syncUnlockedList(save);
  applySeasonalTheme();
  const f = dailyFortune();
  $('fortune-dot').style.background = f.color;
  $('fortune-dot').style.boxShadow = `0 0 10px ${f.color}`;
  $('home-fortune-text').textContent = `${f.weekdayName} · ${f.title} (${f.luckyColorName})`;

  const chIdx = nextStoryChapterIndex();
  const ch = CHAPTERS[chIdx];
  const allCleared = save.clearedChapters.length >= CHAPTERS.length;
  $('story-play-label').textContent = allCleared
    ? `▶ 운명의 파이널 · CH.${ch.number} 「네카」`
    : `▶ 스토리 라이브 · CH.${ch.number} / ${CHAPTERS.length}`;
  $('story-play-sub').textContent = ch.nekaSpot ? `👑 네카 목격: ${ch.nekaSpot.zone}` : ch.title;

  if (save.tourResume) {
    $('tour-play-label').textContent = `✦ 투어 이어하기 W.${save.tourResume.waveIndex + 1}`;
    $('tour-play-sub').textContent = `${save.tourResume.score.toLocaleString('ko-KR')}점 · 제${save.regimeNumber}체제`;
  } else {
    $('tour-play-label').textContent = '✦ 무한 앙코르 투어';
    $('tour-play-sub').textContent = `${f.weekdayTheme.name}`;
  }
  const rushSub = $('rush-play-sub');
  if (rushSub) {
    rushSub.textContent = save.bestBossRushTime
      ? `최단 ${save.bestBossRushTime}s · ${save.bossRushClears || 0}회 제패`
      : '3대 라이벌 연속 타임어택';
  }

  const activeCount = IDOL_IDS.filter(id => save.memberStates[id]?.status === 'active').length;
  const appVer = document.documentElement.dataset.appVersion || '7.0.0';
  $('home-stats').textContent = `v${appVer} · ⭐${save.starPoints || 0} SP · 최고 ${save.bestScore.toLocaleString('ko-KR')}점 · 🎫${save.scoutTickets}`;

  const dot = $('nav-squad-dot');
  if (dot) {
    const canRecruit = hasAffordableRecruit();
    dot.hidden = !canRecruit;
    dot.textContent = `🎫${save.scoutTickets}`;
  }

  const houseDot = $('nav-house-dot');
  if (houseDot && save.house) {
    const now = Date.now();
    const readyDispatch = (save.house.dispatches || []).some(d => now >= d.endsAt);
    const harvestPreview = previewHouseHarvest(save.house, now);
    if (readyDispatch) {
      houseDot.hidden = false;
      houseDot.textContent = '복귀!';
    } else if (harvestPreview.sp >= 5 || harvestPreview.shards >= 1) {
      houseDot.hidden = false;
      houseDot.textContent = '수확!';
    } else if (!save.house.sharePrompted) {
      houseDot.hidden = false;
      houseDot.textContent = 'NEW';
    } else {
      houseDot.hidden = true;
    }
  }

  const showcase = $('home-members');
  const others = save.selectedSquad.filter(id => id !== 'chusi');
  const ordered = [];
  if (others[0]) ordered.push({ id: others[0], cls: 'side' });
  ordered.push({ id: 'chusi', cls: 'lead' });
  if (others[1]) ordered.push({ id: others[1], cls: 'side' });
  if (others[2]) ordered.push({ id: others[2], cls: 'side' });

  showcase.innerHTML = ordered
    .map(m => `<img src="${idolSprite(m.id)}" class="hero-idol ${m.cls}" alt="${IDOLS[m.id].name}" draggable="false">`)
    .join('');
}

function updatePlayHUD() {
  const s = engine.state;
  const r = s.kind === 'seasonal' ? s.sleigh : null;
  const shortVenue = (s.stageConfig.venue || '').split('·')[0].trim();
  const stageName = r
    ? `${r.track?.flag || '🌍'} ${r.rank === 1 ? '🏆1ST' : '🥈2ND'} · ${Math.min(r.courseLength, Math.floor(r.dist))}m/${r.courseLength}m`
    : s.kind === 'story'
      ? `CH.${s.stageConfig.number} ${shortVenue}`
      : s.kind === 'boss_rush'
        ? `🔥 RUSH ${s.bossRushRound + 1}/3 · ${s.bossRushTotalTime.toFixed(1)}s`
        : s.stageConfig.title;
  $('hud-stage').textContent = stageName;
  const fullHearts = '♥'.repeat(Math.max(0, s.hp));
  const emptyHearts = '♡'.repeat(Math.max(0, s.maxHp - s.hp));
  const shieldMark = s.shield > 0 ? ' 🛡'.repeat(s.shield) : '';
  $('hud-hearts').textContent = `${fullHearts}${emptyHearts}${shieldMark}`;
  $('hud-score').textContent = s.score.toLocaleString('ko-KR');
  if (r) {
    const kmh = Math.round(r.speed * 2.2);
    $('hud-fans').textContent = r.airY > 0.35 ? `✈️ BIG AIR! · ${kmh} km/h` : `🛷 ${kmh} km/h`;
    $('hud-cheki').textContent = `${r.seasonId === 'christmas' ? '🎁' : '🧧'} ${r.giftsCollected} · 🏂점프 ${r.jumpCount}`;
  } else {
    $('hud-fans').textContent = `관객 ${s.fans}명`;
    $('hud-cheki').textContent = `📸 체키권 ${s.chekiCount}`;
  }
  const gritEl = $('hud-grit');
  if (gritEl) {
    gritEl.hidden = !s.bossActive;
    if (s.bossActive) {
      const pctChance = Math.round(engine.getChusiGritChance() * 100);
      gritEl.textContent = s.gritRevives > 0
        ? (pctChance > 0 ? `🔥 승부욕×${s.gritRevives} (${pctChance}%)` : `🔥 승부욕×${s.gritRevives} MAX`)
        : `🔥 승부욕 ${pctChance}%`;
    }
  }
  const nekaEl = $('hud-neka');
  if (nekaEl) {
    const showNeka = !r && Boolean(s.nekaCurrentLane || s.stageConfig?.nekaConfig?.enabled);
    nekaEl.hidden = !showNeka;
    if (showNeka) {
      const danger = s.nekaStatus === 'tempted';
      nekaEl.classList.toggle('is-danger', danger);
      if (s.nekaCurrentLane && NEKA_LANES[s.nekaCurrentLane]) {
        nekaEl.textContent = danger
          ? `🚨 네카 유혹! ${NEKA_LANES[s.nekaCurrentLane].short}`
          : `👑 네카 ${NEKA_LANES[s.nekaCurrentLane].short}`;
      } else {
        nekaEl.textContent = s.nekaWins > 0 ? `👑 네카 확보×${s.nekaWins}` : '🔍 네카 탐색중';
      }
    }
  }

  const showBossHud = s.bossActive && s.bossMaxHp > 0;
  const subrow = $('hud-subrow');
  const bossHud = $('boss-hud');
  if (subrow) subrow.hidden = showBossHud;
  if (bossHud) {
    bossHud.hidden = !showBossHud;
    if (showBossHud) {
      const bossPct = Math.max(0, Math.min(100, Math.round((1 - s.bossHp / Math.max(1, s.bossMaxHp)) * 100)));
      const hpTrack = $('boss-hp-track');
      hpTrack.classList.toggle('phase-2', s.bossPhase === 2);
      hpTrack.classList.toggle('phase-3', s.bossPhase >= 3);
      $('boss-hp-fill').style.width = `${bossPct}%`;
      const mins = Math.floor((s.bossElapsed || 0) / 60);
      const secs = String(Math.floor((s.bossElapsed || 0) % 60)).padStart(2, '0');
      const phaseTag = s.rivalTeamId ? `P${s.bossPhase}/3 · ${mins}:${secs} · ` : '';
      const gritTag = s.gritRevives > 0 ? ` · 🔥×${s.gritRevives}` : '';
      $('boss-hp-text').textContent = `${phaseTag}♥ ${bossPct}% · ${s.bossTitle.slice(0, 18)}${gritTag}`;

      const shareTrack = $('boss-share-track');
      if (s.rivalTeamId && RIVAL_TEAMS[s.rivalTeamId]) {
        const team = RIVAL_TEAMS[s.rivalTeamId];
        const share = Math.max(0, Math.min(100, Math.round(s.audienceShare)));
        shareTrack.hidden = false;
        shareTrack.style.background = team.color;
        const shareFill = $('boss-share-fill');
        shareFill.style.width = `${share}%`;
        shareFill.classList.toggle('is-danger', share <= 25);
        $('boss-share-text').textContent = `말랑 ${share}%  ⚔️  ${100 - share}% ${team.name}`;
      } else {
        shareTrack.hidden = true;
      }
    }
  }

  const pct = r
    ? Math.min(100, (r.dist / Math.max(1, r.courseLength)) * 100)
    : s.bossActive ? 100 : Math.min(100, (s.stageTime / Math.max(1, s.stageConfig.duration)) * 100);
  $('hud-progress').style.width = `${pct}%`;

  const comboEl = $('hud-combo');
  comboEl.hidden = showBossHud || s.combo < 2;
  if (s.combo >= 2) {
    const heatTag = s.heatTier >= 3 ? ' · 🌟LEGEND' : s.heatTier === 2 ? ' · ⚡SUPER' : s.heatTier === 1 ? ' · 🔥HYPE' : '';
    comboEl.textContent = `${s.combo} COMBO${heatTag}`;
    comboEl.classList.toggle('heat-2', s.heatTier === 2);
    comboEl.classList.toggle('heat-3', s.heatTier >= 3);
  }

  const kbNames = ['', '🔦 Lv.1 싱글 킹블', '🔦 Lv.2 더블 킹블', '✨ Lv.3 3갈래 킹블', '🌈 Lv.4 레인보우 MAX'];
  const kbEl = $('hud-kb');
  if (r) {
    const statusTxt = r.turboTimer > 0
      ? '🔥 HYPER TURBO!!'
      : r.airY > 0.45
        ? '🌀 공중 트릭 가능!'
        : r.slipstreamTimer > 0.2
          ? '💨 슬립스트림 가속!'
          : `⛳ 게이트 ${r.gatesHit} · 트릭 ${r.trickCount}`;
    kbEl.textContent = `${s.stageConfig?.mountName || '3D 썰매'} · ${statusTxt}`;
    kbEl.classList.toggle('is-front-hot', r.turboTimer > 0 || r.airY > 0.45);
  } else {
    const mountPrefix = s.mountType ? `${s.stageConfig?.mountName || '썰매'} · ` : '';
    kbEl.textContent = s.frontRowHot
      ? `⚡ 최전열 ×1.25 · ${mountPrefix}${kbNames[s.kingbladeLv] || kbNames[1]}`
      : `${mountPrefix}${kbNames[s.kingbladeLv] || kbNames[1]}`;
    kbEl.classList.toggle('is-front-hot', Boolean(s.frontRowHot));
  }

  const activeIds = [...s.squad];
  if (s.tourGuestId && !activeIds.includes(s.tourGuestId)) activeIds.push(s.tourGuestId);
  $('hud-squad').innerHTML = activeIds
    .map(id => `<span class="squad-mini-chip" style="background:${IDOLS[id].color}">${IDOLS[id].name}${id === s.tourGuestId ? '★' : ''}</span>`)
    .join('');

  const skillsEl = $('hud-skills');
  if (skillsEl) {
    skillsEl.hidden = !s.activeSkills?.length;
    if (s.activeSkills?.length) {
      skillsEl.innerHTML = s.activeSkills.map(id => {
        const sk = ENCORE_SKILLS.find(x => x.id === id);
        return sk ? `<span class="skill-mini-badge" style="border-color:${sk.color}">${sk.icon} ${sk.tag}</span>` : '';
      }).join('');
    }
  }

  const feverPct = Math.round(s.fever);
  const ready = engine.isBurstReady();
  const activeBurst = s.uoTimer > 0 || s.feverTimer > 0;
  const burstBtn = $('burst-btn');
  burstBtn.classList.toggle('is-ready', ready || activeBurst);
  if (r) {
    const canAirTrick = r.airY > 0.42 && (r.tricksInJump || 0) < (r.maxTricksInJump || 1);
    const isDoubleNext = canAirTrick && (r.tricksInJump || 0) >= 1;
    $('burst-ring').style.background = `conic-gradient(${isDoubleNext ? '#ff7b00' : canAirTrick ? '#4de1d6' : r.turboTimer > 0 ? '#ff7b00' : '#ffd83b'} ${(canAirTrick ? 100 : feverPct) * 3.6}deg, rgba(255,255,255,0.16) 0deg)`;
    $('burst-label').textContent = isDoubleNext ? '720°!!' : canAirTrick ? 'TRICK!' : r.turboTimer > 0 ? 'TURBO!' : ready ? 'TURBO!' : 'TURBO';
    $('burst-pct').textContent = isDoubleNext ? 'DOUBLE!' : canAirTrick ? '360°!' : r.turboTimer > 0 ? `${r.turboTimer.toFixed(1)}s` : `${feverPct}%`;
  } else {
    $('burst-ring').style.background = `conic-gradient(${s.uoTimer > 0 ? '#ff7b00' : '#ffd83b'} ${feverPct * 3.6}deg, rgba(255,255,255,0.16) 0deg)`;
    $('burst-label').textContent = s.uoTimer > 0 ? 'UO!!' : s.feverTimer > 0 ? 'FEVER!' : ready ? '터치!' : 'FEVER';
    $('burst-pct').textContent = activeBurst ? `${Math.max(s.uoTimer, s.feverTimer).toFixed(1)}s` : `${feverPct}%`;
  }

  // Dynamic 6-theme BGM Switching (Seasonal Xmas/NewYear vs Live vs Cyber/Rock/Eclipse Boss!)
  const curSeason = activeSeasonId();
  const bgmTheme = s.kind === 'seasonal'
    ? (s.seasonId === 'newyear' ? 'newyear' : 'xmas')
    : !s.bossActive
      ? (curSeason === 'christmas' ? 'xmas' : curSeason === 'newyear' ? 'newyear' : 'live')
      : s.rivalTeamId === 'neon_blade'
        ? 'boss_cyber'
        : s.rivalTeamId === 'crimson_hearts'
          ? 'boss_rock'
          : s.rivalTeamId === 'eclipse_moon'
            ? 'boss_eclipse'
            : 'live';
  audio?.setBgmTheme?.(bgmTheme);
  audio?.setBgmFast(r ? (r.turboTimer > 0 || r.boostTimer > 0 || r.sector >= 3 || r.speed >= 68) : (s.uoTimer > 0 || s.feverTimer > 0 || s.mixTimer > 0 || s.bossPhase >= 3));
}

function recordDiscovery(type, id) {
  if (type === 'otaku' && OTAKU_IDS.includes(id) && !save.foundOtaku.includes(id)) {
    save.foundOtaku.push(id);
    addNews('새로운 오타 발견!', `${OTAKU_TYPES[id].name} · 도감에 기록됐어요.`);
  }
  if (type === 'item' && ITEM_IDS.includes(id) && !save.foundItems.includes(id)) {
    save.foundItems.push(id);
    addNews('지하돌 아이템 발견!', `${ITEM_TYPES[id].name} · ${ITEM_TYPES[id].sound}`);
  }
  if (type === 'goods' && !save.foundGoods.includes(id)) {
    const g = GOODS_COLLECTION.find(item => item.id === id);
    if (g) {
      save.foundGoods.push(id);
      addNews('체키/굿즈 획득!', `${g.name}이(가) 앨범에 보관됐어요.`);
    }
  }
}

function checkDailyProgress(fansDelta = 0, jijangDelta = 0, chekiDelta = 0) {
  const d = ensureDaily();
  d.fans += fansDelta;
  d.jijang += jijangDelta;
  d.cheki += chekiDelta;
  dailyQuests().forEach((q, idx) => {
    if (q.value >= q.target && !d.claimed.includes(idx)) {
      d.claimed.push(idx);
      engine.state.score += 500;
      addNews('일일 라이브 도전 완료!', `${q.title} 달성 · 보너스 +500점 자동 적용!`);
    }
  });
}

function onEngineEvent(ev) {
  renderer.onEvent(ev, engine.state);
  const sfx = name => { if (save.settings.sound) audio?.cue(name); };

  if (ev.type === 'shot') sfx('shot');
  if (ev.type === 'hit') sfx('hit');
  if (ev.type === 'graze') {
    sfx('graze');
    if (save.settings.haptics && navigator.vibrate) navigator.vibrate(9);
  }
  if (ev.type === 'sleigh_jump') {
    sfx('jump');
    if (save.settings.haptics && navigator.vibrate) navigator.vibrate(ev.mega ? [14, 18, 22] : 12);
  }
  if (ev.type === 'sleigh_trick') {
    sfx('trick');
    if (save.settings.haptics && navigator.vibrate) navigator.vibrate([12, 16, 20]);
  }
  if (ev.type === 'sleigh_gate') {
    sfx('gate');
  }
  if (ev.type === 'sleigh_land' || ev.type === 'perfect') {
    sfx('perfect');
  }
  if (ev.type === 'cutin') {
    sfx('cutin');
  }
  if (ev.type === 'skill_offer') {
    sfx('skill');
    openSkillPicker(ev.choices || []);
  }
  if (ev.type === 'skill_chosen') {
    sfx('perfect');
    setScreen('play');
    updatePlayHUD();
  }
  if (ev.type === 'finisher_start') {
    sfx('mix');
    openFinisherOverlay(ev.finisher);
  }
  if (ev.type === 'finisher_beat') {
    sfx(ev.grade === 'PERFECT' ? 'perfect' : 'convert');
    if (save.settings.haptics && navigator.vibrate) navigator.vibrate(ev.grade === 'PERFECT' ? 22 : 12);
    updateFinisherBeatFeedback(ev);
  }
  if (ev.type === 'finisher_complete') {
    sfx('uo');
    if (screen === 'finisher') setScreen('play');
  }
  if (ev.type === 'otaku_satisfied') {
    sfx(ev.perfect ? 'perfect' : 'convert');
    recordDiscovery('otaku', ev.otakuType);
    checkDailyProgress(OTAKU_TYPES[ev.otakuType]?.fansGain || 1, ev.otakuType === 'jijang' ? 1 : 0, 0);
    if (save.settings.haptics && navigator.vibrate && ev.perfect) navigator.vibrate(14);
  }
  if (ev.type === 'item') {
    recordDiscovery('item', ev.itemType);
    if (ev.itemType === 'kingblade') sfx('kingblade');
    else if (ev.itemType === 'cheki') {
      sfx('cheki');
      save.totalCheki++;
      save.chekiTicketProgress = (save.chekiTicketProgress || 0) + 1;
      if (save.chekiTicketProgress >= 5) {
        save.chekiTicketProgress = 0;
        grantScoutTickets(1, '황금 체키권 5장 누적');
      }
      checkDailyProgress(0, 0, 1);
    } else if (ev.itemType === 'mic') sfx('shield');
    else if (ev.itemType === 'honey') sfx('heal');
    else if (ev.itemType === 'flyer') {
      sfx('perfect');
      recordDiscovery('goods', 'rain_flyer');
    }
  }
  if (ev.type === 'uo_burst') {
    sfx('uo');
    if (save.settings.haptics && navigator.vibrate) navigator.vibrate([18, 25, 25]);
    relay.publishEvent('uo_burst', '🧡 울트라 오렌지(UO) 버스트 폭발!!', { score: engine.state.score });
  }
  if (ev.type === 'fever') {
    sfx('fever');
    if (save.settings.haptics && navigator.vibrate) navigator.vibrate([15, 20, 20]);
    if (ev.unit) relay.publishEvent('fever', `✨ ${ev.count}인 유닛 합동 피버 돌입!`, { score: engine.state.score });
  }
  if (ev.type === 'mix_call') {
    sfx('mix');
    recordDiscovery('otaku', 'mix');
  }
  if (ev.type === 'idol_join') {
    sfx('join');
    addNews(`${IDOLS[ev.idolId].name} 무대 합류!`, `${IDOLS[ev.idolId].skillName} 스킬이 발동했어요.`);
  }
  if (ev.type === 'tour_guest') {
    sfx('join');
    const g = IDOLS[ev.idolId];
    addNews(`투어 깜짝 게스트 ${g.name}!`, `${g.origin} · 신체제·덱에서 정식 영입할 수 있어요!`);
  }
  if (ev.type === 'chusi_revive') {
    sfx('uo');
    if (save.settings.haptics && navigator.vibrate) navigator.vibrate([25, 30, 45]);
    toast(`🔥 츄시의 승부욕 발동!! 컨디션 ♥${ev.hp}/${ev.maxHp} 회복!`);
    addNews('🔥 츄시의 승부욕 기적 부활!', `보스전 절체절명의 위기에서 컨디션 일부 회복(${ev.hp}/${ev.maxHp})으로 반격했어요!`);
    relay.publishEvent('chusi_revive', `🔥 츄시의 승부욕 발동! 기적의 ${ev.revives}차 부활!!`, { score: engine.state.score });
  }
  if (ev.type === 'neka_spot') {
    sfx('perfect');
    recordDiscovery('otaku', 'neka');
  }
  if (ev.type === 'neka_won') {
    sfx('uo');
    recordDiscovery('otaku', 'neka');
    save.nekaWins = (save.nekaWins || 0) + 1;
    save.nekaHeart = Math.min(100, (save.nekaHeart ?? 50) + 7);
    persist();
    if (save.settings.haptics && navigator.vibrate) navigator.vibrate([16, 20, 24]);
    relay.publishEvent('neka_won', '👑 전설의 오타 「네카」의 마음을 획득!!', { score: engine.state.score });
  }
  if (ev.type === 'neka_stolen') {
    sfx('hurt');
    save.nekaStolen = (save.nekaStolen || 0) + 1;
    save.nekaHeart = Math.max(0, (save.nekaHeart ?? 50) - 8);
    persist();
    relay.publishEvent('neka_stolen', '💔 라이벌에게 네카를 뺏겼습니다…!', { score: engine.state.score });
  }
  if (ev.type === 'boss') {
    sfx('boss');
    recordDiscovery('otaku', 'frontrow');
  }
  if (ev.type === 'boss_clear') {
    if (ev.rivalTeamId && RIVAL_TEAMS[ev.rivalTeamId]) {
      relay.publishEvent('boss_clear', `⚔️ ${RIVAL_TEAMS[ev.rivalTeamId].name} 보스 격파!! (${ev.audienceShare || 50}%)`, { score: engine.state.score });
    }
  }
  if (ev.type === 'boss_clear' && ev.kind === 'tour' && ev.rivalTeamId) {
    // Pause Endless Tour cleanly to trigger Sangokushi Post-Boss Negotiation!
    if (save.rivalTeams?.[ev.rivalTeamId]) save.rivalTeams[ev.rivalTeamId].lossesAgainstUs++;
    const waveringId = pickWaveringRival(save, ev.rivalTeamId, ev.rivalFeaturedBoss);
    if (waveringId) {
      setTimeout(() => {
        if (screen === 'play') {
          openRivalNegotiationModal(ev.rivalTeamId, waveringId, ev.audienceShare || 65, () => resumeGame());
        }
      }, 280);
    }
  }
  if (ev.type === 'hurt') {
    sfx('hurt');
    if (save.settings.haptics && navigator.vibrate) navigator.vibrate(35);
  }
  if (ev.type === 'shield' || ev.type === 'shield_block') sfx('shield');

  if (ev.type === 'cheki_start') {
    sfx('clear');
    openChekiBonus();
  }
  if (ev.type === 'cheki_snap') {
    sfx('cheki');
    if (save.settings.haptics && navigator.vibrate) navigator.vibrate(10);
  }
  if (ev.type === 'tour_wave') {
    sfx('clear');
    save.bestTourWave = Math.max(save.bestTourWave, ev.waveIndex);
    save.bestScore = Math.max(save.bestScore, engine.state.score);
    save.bestFans = Math.max(save.bestFans, engine.state.fans);
    grantScoutTickets(1, `투어 웨이브 ${ev.waveIndex} 돌파`);
    checkScoreMilestones(save.bestScore);
    if (ev.waveIndex >= 2) recordDiscovery('goods', 'endless_star_acrylic');
    save.tourResume = engine.snapshot();
    persist();
  }
  if (ev.type === 'stage_clear') {
    if (ev.kind === 'seasonal') {
      const sCfg = SEASON_CONFIGS[ev.seasonId] || SEASON_CONFIGS.christmas;
      relay.publishEvent('stage_clear', `${sCfg.specialStage.mountName} 특집 클리어!! (${ev.score.toLocaleString('ko-KR')}점)`, { score: ev.score });
    } else {
      const ch = CHAPTERS[ev.chapterIndex];
      if (ch) relay.publishEvent('stage_clear', `🎉 CH.${ch.number} 클리어! (${ev.score.toLocaleString('ko-KR')}점)`, { score: ev.score });
    }
    handleStageClear(ev);
  }
  if (ev.type === 'stage_fail') handleStageFail(ev);
}

function buildRunOptions() {
  const buffs = computeDeckBuffs(save);
  consumeRunBuffs(save);
  const rivalRosters = {};
  for (const tid of RIVAL_TEAM_IDS) {
    rivalRosters[tid] = getActiveRivalRoster(save, tid);
  }
  persist();
  return {
    scoreMult: buffs.scoreMult,
    powerMult: buffs.powerMult,
    equipBonus: buffs.equipBonus,
    memberLevels: buffs.memberLevels,
    maxGritAdd: buffs.maxGritAdd,
    startFever: buffs.startFever,
    regimeNumber: save.regimeNumber,
    rivalRosters
  };
}

function launchStoryChapter(chapterIndex, playPreStory = true) {
  closeModal();
  const ch = CHAPTERS[chapterIndex];
  const beginStage = () => {
    activateAudio(true);
    const opts = buildRunOptions();
    engine.startStory(chapterIndex, save.selectedSquad, dailyFortune(), opts);
    setScreen('play');
    updatePlayHUD();
    $('drag-hint').textContent = '✦ 상하좌우 드래그로 자유 이동 & 레스 발사! ✦';
    $('drag-hint').hidden = false;
    setTimeout(() => { if (screen === 'play') $('drag-hint').hidden = true; }, 3200);
  };

  if (playPreStory && ch.preStory?.length) {
    setScreen('story');
    story.play(`CH.${ch.number} 대기실 · ${ch.venue}`, ch.preStory, beginStage);
  } else {
    beginStage();
  }
}

function launchTour(useResume = true) {
  closeModal();
  activateAudio(true);
  const resume = useResume ? save.tourResume : null;
  const run = resume?.tourRun ? makeTourRun(resume.tourRun) : makeTourRun();
  const opts = buildRunOptions();
  engine.startTour(run, save.selectedSquad, resume, opts);
  save.tourResume = engine.snapshot();
  persist();
  setScreen('play');
  updatePlayHUD();
  $('drag-hint').hidden = false;
  setTimeout(() => { if (screen === 'play') $('drag-hint').hidden = true; }, 2800);
}

function launchBossRush() {
  closeModal();
  activateAudio(true);
  const opts = buildRunOptions();
  engine.startBossRush(save.selectedSquad, dailyFortune(), opts);
  setScreen('play');
  updatePlayHUD();
  $('drag-hint').hidden = false;
  setTimeout(() => { if (screen === 'play') $('drag-hint').hidden = true; }, 2400);
}

function launchSeasonalStage(seasonId = null, playIntro = false, trackId = 'seoul') {
  closeModal();
  const sid = seasonId === 'newyear' || seasonId === 'christmas'
    ? seasonId
    : (activeSeasonId() === 'newyear' ? 'newyear' : 'christmas');
  const sCfg = SEASON_CONFIGS[sid];
  const stageCfg = sCfg.specialStage;
  const track = getWorldTrack(trackId);
  story.setChusiSprite(sCfg.chusiSkin);

  const begin = () => {
    activateAudio(true);
    audio?.setBgmTheme?.(sCfg.bgmTheme);
    const opts = { ...buildRunOptions(), trackId: track.id };
    engine.startSeasonalStage(stageCfg, save.selectedSquad, dailyFortune(), opts);
    setScreen('play');
    updatePlayHUD();
    const hint = $('drag-hint');
    hint.textContent = `✦ ${track.flag} ${track.city} · 좌우 드래그 3D 카빙 · 점프 중 360° 트릭! ✦`;
    hint.hidden = false;
    setTimeout(() => { if (screen === 'play') hint.hidden = true; }, 3800);
  };

  const isFirstEver = (save.seasonalClears?.[sid] || 0) === 0;
  if (playIntro && isFirstEver && stageCfg.intro?.length) {
    setScreen('story');
    story.play(`${sCfg.label} · ${track.flag} ${track.city}`, stageCfg.intro, begin);
  } else {
    begin();
  }
}

function openFinisherOverlay(fin) {
  if (!fin) return;
  $('finisher-call-text').textContent = fin.calls[0] || '타이가!!';
  $('finisher-grade-pop').textContent = 'TAP!';
  for (let i = 0; i < 3; i++) {
    const dot = $(`fin-dot-${i}`);
    if (dot) {
      dot.className = 'fin-dot';
      dot.textContent = String(i + 1);
    }
  }
  setScreen('finisher');
}

function updateFinisherBeatFeedback(ev) {
  const dot = $(`fin-dot-${ev.step}`);
  if (dot) {
    dot.className = `fin-dot is-${ev.grade.toLowerCase()}`;
    dot.textContent = ev.grade === 'PERFECT' ? '★' : ev.grade === 'GREAT' ? '◎' : '○';
  }
  $('finisher-grade-pop').textContent = ev.grade === 'PERFECT' ? 'PERFECT!!' : ev.grade === 'GREAT' ? 'GREAT!' : 'GOOD!';
  const f = engine.state.finisher;
  if (f && f.calls[ev.step + 1]) {
    $('finisher-call-text').textContent = f.calls[ev.step + 1];
  }
}

function openSkillPicker(choices) {
  const list = $('skill-card-list');
  if (!list || !choices?.length) {
    engine.chooseEncoreSkill(null);
    return;
  }
  list.innerHTML = choices.map((sk, idx) => `
    <button class="skill-choice-card" data-pick-skill="${sk.id}" style="border-color:${sk.color}" type="button">
      <div class="skill-choice-icon" style="border:1.5px solid ${sk.color}">${sk.icon}</div>
      <div class="skill-choice-info">
        <span class="chip-tag" style="background:${sk.color}">${idx + 1}. ${esc(sk.tag)}</span>
        <strong>${esc(sk.name)}</strong>
        <small>${esc(sk.desc)}</small>
      </div>
    </button>
  `).join('');
  list.querySelectorAll('[data-pick-skill]').forEach(btn => {
    btn.addEventListener('click', () => engine.chooseEncoreSkill(btn.dataset.pickSkill));
  });
  setScreen('skill');
}

function computeLiveRank(ev) {
  let pts = 0;
  if ((ev.maxCombo || 0) >= 40) pts += 35;
  else if ((ev.maxCombo || 0) >= 20) pts += 24;
  else if ((ev.maxCombo || 0) >= 10) pts += 14;
  if ((ev.hp || 0) >= (ev.maxHp || 3)) pts += 25;
  else if ((ev.hp || 0) >= 2) pts += 16;
  else pts += 8;
  pts += Math.min(20, (ev.grazeCount || 0) * 5);
  if ((ev.audienceShare || 50) >= 75) pts += 25;
  else if ((ev.audienceShare || 50) >= 55) pts += 15;
  if ((ev.nekaWins || 0) >= 1) pts += 15;
  if (pts >= 80) return { letter: 'S+', label: 'LEGEND', cls: 'rank-s' };
  if (pts >= 60) return { letter: 'S', label: 'PERFECT', cls: 'rank-s' };
  if (pts >= 38) return { letter: 'A', label: 'GREAT', cls: 'rank-a' };
  return { letter: 'B', label: 'GOOD', cls: 'rank-b' };
}

function openChekiBonus() {
  setScreen('cheki');
  $('cheki-photo-img').src = engine.state.mountType
    ? (SEASON_CONFIGS[engine.state.seasonId]?.rideSkin || chusiSprite())
    : chusiSprite();
  $('cheki-pose-label').textContent = '화면을 연타해서 체키 찰칵! 💛';
  $('cheki-snaps-label').textContent = '촬영 0장';
  $('cheki-bonus-label').textContent = '+0 PT';
  $('cheki-timer').textContent = '5.0s';
}

function triggerChekiTap() {
  const res = engine.tapCheki();
  if (!res) return;
  const squad = engine.state.squad;
  const idolId = squad[res.snaps % squad.length];
  $('cheki-photo-img').src = idolId === 'chusi' && engine.state.mountType
    ? (SEASON_CONFIGS[engine.state.seasonId]?.rideSkin || chusiSprite())
    : idolSprite(idolId);
  $('cheki-pose-label').textContent = `${IDOLS[idolId].name}: ${res.pose.label} ${res.pose.emoji}`;
  $('cheki-snaps-label').textContent = `촬영 ${res.snaps}장`;
  $('cheki-bonus-label').textContent = `+${engine.state.chekiBonusScore.toLocaleString('ko-KR')} PT`;

  const frame = $('polaroid-frame');
  const flash = $('cheki-flash');
  frame.classList.remove('snap-pop');
  flash.classList.remove('flash-on');
  void frame.offsetWidth;
  frame.classList.add('snap-pop');
  flash.classList.add('flash-on');
  setTimeout(() => frame.classList.remove('snap-pop'), 90);
}

// ==================== SANGOKUSHI POST-BOSS NEGOTIATION MODAL ====================
function openRivalNegotiationModal(teamId, idolId, audienceShare, onComplete, bonusRecruit = 0) {
  const idol = IDOLS[idolId];
  const team = RIVAL_TEAMS[teamId];
  const st = save.memberStates[idolId];
  if (!idol || !team || !st) {
    if (onComplete) onComplete();
    return;
  }

  const aff = AFFINITIES[idol.affinity] || AFFINITIES.cool;
  const tr = TRAITS[idol.trait] || TRAITS.friendly;
  const effectiveShare = Math.min(100, (audienceShare || 65) + Math.round((bonusRecruit || 0) * 1.4));
  const chanceFree = calcRecruitChance(save, idolId, effectiveShare, false);
  const chanceBoost = calcRecruitChance(save, idolId, effectiveShare, true);
  const releaseGain = idol.trait === 'friendly' ? 40 : 28;
  const isReturningMallang = !['reina', 'karin', 'scarlet', 'ruby', 'serena', 'noa'].includes(idolId);

  const html = `
    <div class="nego-hero">
      <img src="${idol.sprite}" alt="${idol.name}">
      <div>
        <span class="chip-tag" style="background:${team.color}">${team.name}</span>
        <span class="chip-tag" style="background:${aff.color}">${aff.icon} ${aff.name}</span>
        <span class="chip-tag" style="background:#e2e8f0">${tr.icon} ${tr.name}</span>
      </div>
      <strong style="font-size:17px;">${idol.name} ${isReturningMallang ? '(전 동료 탈환 기회!)' : '(마음이 흔들리고 있어요!)'}</strong>
      <div style="width:100%;">
        <div style="display:flex;justify-content:space-between;font-size:11.5px;font-weight:800;margin-bottom:4px;">
          <span>♥ 현재 호감도</span><span>${st.goodwill} / 100</span>
        </div>
        <div class="goodwill-bar"><i style="width:${st.goodwill}%"></i></div>
      </div>
      <p class="nego-quote">"${esc(idol.waverQuote || '말랑☆스타즈의 무대… 조금 부러웠어…')}"</p>
      <small style="color:var(--text-dim);font-size:11.5px;">객석 점유율 ${audienceShare}% 승리${bonusRecruit ? ` · ⚡ 피니셔 보너스 +${bonusRecruit}%!` : ''} · 스킬: ${idol.skillName}</small>
    </div>

    <div class="nego-choices">
      <button class="btn btn-primary" id="nego-recruit-free" type="button">
        <span class="btn-main">🤝 영입 제의 (등용 · 예상 성공률 ${chanceFree}%)</span>
        <span class="btn-sub">수락 시 즉시 합류 · 거절해도 호감도 ♥+12 &amp; 🎫+1</span>
      </button>
      <button class="btn btn-tour" id="nego-recruit-boost" type="button" ${save.scoutTickets < 1 ? 'disabled style="opacity:0.45"' : ''}>
        <span class="btn-main">💎 티켓 선물 영입 (성공률 ${chanceBoost}% · 🎫-1)</span>
        <span class="btn-sub">보유 티켓 ${save.scoutTickets}장 · 성공률 +22% 대폭 상승!</span>
      </button>
      <button class="btn btn-secondary" id="nego-release" type="button">
        <span class="btn-main">🕊️ 쿨하게 배웅 (해방 · 호감도 ♥+${releaseGain} · 🎫+1)</span>
        <span class="btn-sub">호감도를 크게 올려 다음 승부에서 확실하게 영입!</span>
      </button>
      <button class="btn btn-quiet" id="nego-absorb" type="button">
        <span class="btn-main">🔥 라이벌 객석 오시헨 흡수 (+관객 대폭 · 체키+3 · 🎫+1)</span>
        <span class="btn-sub">상대 팀 팬덤 대거 탈취 (대신 ${idol.name} 호감도 -10)</span>
      </button>
    </div>
  `;

  openModal('RIVAL NEGOTIATION', '⚔️ 대반 승리 · 흔들린 멤버 처우', html);

  const showOutcome = (title, quote, detail, accentColor) => {
    $('modal-title').textContent = title;
    $('modal-body').innerHTML = `
      <div class="nego-hero" style="border-color:${accentColor}">
        <img src="${idol.sprite}" alt="${idol.name}">
        <strong style="font-size:17px;color:${accentColor}">${esc(title)}</strong>
        <p class="nego-quote">"${esc(quote)}"</p>
        <p class="modal-intro" style="color:#fff;">${esc(detail)}</p>
      </div>
      <button class="btn btn-primary" id="nego-done-btn" type="button">확인하고 계속하기</button>
    `;
    $('nego-done-btn').addEventListener('click', () => {
      closeModal();
      updateHome();
      if (onComplete) onComplete();
    });
  };

  $('nego-recruit-free').addEventListener('click', () => {
    const res = negotiateRecruit(save, idolId, effectiveShare, false);
    if (save.settings.sound) audio?.cue(res.accepted ? 'join' : 'cheki');
    addNews(res.accepted ? `라이벌 ${idol.name} 전격 영입!` : `${idol.name} 영입 거절`, res.message);
    persist();
    showOutcome(res.accepted ? `✨ ${idol.name} 영입 성공!!` : `💔 ${idol.name} 영입 거절`, res.quote, res.message, res.accepted ? '#4de1d6' : '#ff6ba9');
  });

  $('nego-recruit-boost').addEventListener('click', () => {
    const res = negotiateRecruit(save, idolId, effectiveShare, true);
    if (!res.ok) { toast(res.message); return; }
    if (save.settings.sound) audio?.cue(res.accepted ? 'join' : 'cheki');
    addNews(res.accepted ? `라이벌 ${idol.name} 전격 영입!` : `${idol.name} 영입 거절`, res.message);
    persist();
    showOutcome(res.accepted ? `✨ ${idol.name} 영입 성공!!` : `💔 ${idol.name} 영입 거절`, res.quote, res.message, res.accepted ? '#4de1d6' : '#ff6ba9');
  });

  $('nego-release').addEventListener('click', () => {
    const res = negotiateRelease(save, idolId);
    if (save.settings.sound) audio?.cue('perfect');
    addNews(`${idol.name} 쿨하게 배웅!`, res.message);
    persist();
    showOutcome(`🕊️ ${idol.name} 호감도 급상승!`, res.quote, res.message, '#ffd83b');
  });

  $('nego-absorb').addEventListener('click', () => {
    const res = negotiateAbsorbFans(save, idolId, teamId);
    if (save.settings.sound) audio?.cue('mix');
    addNews(`${team.name} 오시헨 대거 흡수!`, res.message);
    persist();
    showOutcome(`🔥 오시헨 흡수 성공!`, res.quote, res.message, '#ff8a2b');
  });
}

function handleStageClear(ev) {
  save.bestScore = Math.max(save.bestScore, ev.score);
  save.bestFans = Math.max(save.bestFans, ev.fans);
  checkScoreMilestones(save.bestScore);

  const ch = CHAPTERS[ev.chapterIndex];
  const sCfg = ev.kind === 'seasonal' ? (SEASON_CONFIGS[ev.seasonId] || SEASON_CONFIGS.christmas) : null;
  const racedTrack = ev.kind === 'seasonal' ? getWorldTrack(ev.sleighTrackId || 'seoul') : null;
  const unlockNotes = [];
  const spGain = ev.kind === 'seasonal'
    ? (racedTrack?.rewardSp || sCfg?.specialStage?.rewardSp || 120) + (ev.sleighFinishRank === 1 ? 60 : 0) + (ev.sleighTricks || 0) * 15
    : ev.kind === 'boss_rush'
      ? 150
      : (ev.rivalTeamId ? 45 : 25) + (ev.finisherPerfects || 0) * 10;
  save.starPoints = (save.starPoints || 0) + spGain;
  unlockNotes.push(`⭐ 육성 스타 포인트 +${spGain} SP 획득! (보유 ${save.starPoints} SP)`);

  if (ev.kind === 'seasonal' && sCfg && racedTrack) {
    if (!save.seasonalClears) save.seasonalClears = { christmas: 0, newyear: 0 };
    if (!save.bestSleighTimes) save.bestSleighTimes = { christmas: null, newyear: null };
    if (!save.worldTrackRecords) save.worldTrackRecords = {};
    const prevClears = save.seasonalClears[sCfg.id] || 0;
    save.seasonalClears[sCfg.id] = prevClears + 1;

    const prevRec = save.worldTrackRecords[racedTrack.id];
    const nextBestTime = ev.sleighRaceTime && (!prevRec?.bestTime || ev.sleighRaceTime < prevRec.bestTime)
      ? ev.sleighRaceTime
      : (prevRec?.bestTime || ev.sleighRaceTime || null);
    const nextBestRank = (prevRec?.bestRank === 1 || ev.sleighFinishRank === 1) ? 1 : 2;
    const isNewTrackBest = Boolean(ev.sleighRaceTime && (!prevRec?.bestTime || ev.sleighRaceTime < prevRec.bestTime));
    save.worldTrackRecords[racedTrack.id] = {
      bestTime: nextBestTime,
      bestRank: nextBestRank,
      clears: (prevRec?.clears || 0) + 1
    };

    if (ev.sleighFinishRank === 1) {
      unlockNotes.push(`🏆 ${racedTrack.flag} ${racedTrack.city} 1위 우승 보너스! (+60 SP · ${ev.sleighRaceTime}초)`);
    }
    if (isNewTrackBest) {
      unlockNotes.push(`⏱️ ${racedTrack.flag} ${racedTrack.city} 최단 기록 갱신: ${ev.sleighRaceTime}초!!`);
    }
    if (ev.sleighRaceTime && (!save.bestSleighTimes[sCfg.id] || ev.sleighRaceTime < save.bestSleighTimes[sCfg.id])) {
      save.bestSleighTimes[sCfg.id] = ev.sleighRaceTime;
    }
    if (prevClears === 0 && sCfg.specialStage.rewardTicket) {
      grantScoutTickets(sCfg.specialStage.rewardTicket, `${sCfg.label} 특별 스테이지 최초 완주!`);
      unlockNotes.push(`🎫 스카우트 티켓 +${sCfg.specialStage.rewardTicket} 획득!`);
    }
    if (sCfg.specialStage.rewardGoodsId) {
      recordDiscovery('goods', sCfg.specialStage.rewardGoodsId);
      const g = GOODS_COLLECTION.find(x => x.id === sCfg.specialStage.rewardGoodsId);
      if (g) unlockNotes.push(`📸 시즌 한정 체키 획득: ${g.name}`);
    }
    // World Grand Prix Trophy: 1st Place across all 6 Famous World Cities!
    const allSixWon = WORLD_TRACK_IDS.every(id => save.worldTrackRecords[id]?.bestRank === 1);
    if (allSixWon && !save.foundGoods.includes('world_sleigh_trophy')) {
      recordDiscovery('goods', 'world_sleigh_trophy');
      grantScoutTickets(2, '🌍 월드 투어 6대 도시 3D 썰매 그랑프리 완전 제패!!');
      unlockNotes.push('🌍 6대 세계 도시 올 1위 달성!! 트로피 + 🎫2장 지급!!');
    }
    if (ev.rivalTeamId && save.rivalTeams?.[ev.rivalTeamId]) {
      save.rivalTeams[ev.rivalTeamId].lossesAgainstUs++;
    }
  }

  if (ev.kind === 'seasonal') {
    const sid = engine.state.seasonId || 'christmas';
    const tid = engine.state.sleigh?.trackId || 'seoul';
    const tr = getWorldTrack(tid);
    $('result-primary-btn').textContent = `${tr.flag} ${tr.city} 다시 출발!`;
    $('result-secondary-btn').textContent = '🌍 6대 세계 도시 트랙 선택';
    resultPrimaryAction = () => launchSeasonalStage(sid, false, tid);
    resultSecondaryAction = () => { goHome(); openWorldTrackModal(sid); };
  } else if (ev.kind === 'boss_rush') {
    save.bossRushClears = (save.bossRushClears || 0) + 1;
    save.bestBossRushScore = Math.max(save.bestBossRushScore || 0, ev.score);
    if (ev.bossRushTime && (!save.bestBossRushTime || ev.bossRushTime < save.bestBossRushTime)) {
      save.bestBossRushTime = ev.bossRushTime;
      unlockNotes.push(`⏱️ 보스 러시 최단 신기록 달성: ${ev.bossRushTime}초!!`);
    }
    grantScoutTickets(2, '3대 라이벌 보스 러시 완전 제패!');
    unlockNotes.push('🎫 스카우트 티켓 +2 획득!');
  }

  if (ev.kind === 'story' && ch) {
    const firstClear = !save.clearedChapters.includes(ev.chapterIndex);
    if (firstClear) {
      save.clearedChapters.push(ev.chapterIndex);
      grantScoutTickets(1, `CH.${ch.number} 최초 클리어`);
      unlockNotes.push('🎫 스카우트 티켓 +1 획득!');
    }
    if (ch.unlockIdol && save.memberStates[ch.unlockIdol]?.status === 'locked') {
      save.memberStates[ch.unlockIdol].status = 'active';
      if (save.selectedSquad.length < 4 && !save.selectedSquad.includes(ch.unlockIdol)) {
        save.selectedSquad.push(ch.unlockIdol);
      }
      syncUnlockedList(save);
      const idol = IDOLS[ch.unlockIdol];
      unlockNotes.push(`✨ 새 동료 합류: ${idol.name} (${idol.colorName})!`);
      pushRegimeLog(save, '스토리 합류', `${idol.name}, CH.${ch.number} 라이브를 통해 정식 합류!`);
      addNews(`동료 ${idol.name} 정식 합류!`, `${idol.skillName} · 이제 신체제·덱에 편성할 수 있어요.`);
    }
    if (ch.rewardGoods) {
      recordDiscovery('goods', ch.rewardGoods);
      const g = GOODS_COLLECTION.find(item => item.id === ch.rewardGoods);
      if (g) unlockNotes.push(`📸 앨범 획득: ${g.name}`);
    }
    if (ev.rivalTeamId && save.rivalTeams?.[ev.rivalTeamId]) {
      save.rivalTeams[ev.rivalTeamId].lossesAgainstUs++;
    }
    if (ch.nekaSpot) {
      const nextCh = CHAPTERS[ev.chapterIndex + 1];
      save.nekaHeart = ch.number === 30 ? 100 : Math.min(100, (save.nekaHeart ?? 50) + 6 + (ev.nekaWins || 0) * 2);
      save.nekaLocation = ch.number === 30
        ? '💛 말랑☆스타즈 최전열 고정! (영원한 단오시 선언)'
        : nextCh?.nekaSpot
          ? `${nextCh.venue} · ${nextCh.nekaSpot.zone} (CH.${nextCh.number})`
          : `${ch.venue} · ${ch.nekaSpot.zone}`;
      unlockNotes.push(`👑 네카의 마음 ${save.nekaHeart}% · 다음 행방 포착!`);
    }
  }
  persist();

  const showResultCard = () => {
    setScreen('result');
    const rank = computeLiveRank(ev);
    const stamp = $('result-rank-stamp');
    if (stamp) {
      stamp.hidden = false;
      stamp.className = `rank-stamp ${rank.cls}`;
      $('result-rank-letter').textContent = rank.letter;
      $('result-rank-label').textContent = rank.label;
      if (save.settings.sound) audio?.cue('rank');
    }
    $('result-eyebrow').textContent = ev.kind === 'seasonal' && racedTrack
      ? (ev.sleighFinishRank === 1 ? `🏆 1ST PLACE · ${racedTrack.flag} ${racedTrack.city}` : `🥈 2ND PLACE · ${racedTrack.flag} ${racedTrack.city}`)
      : ev.kind === 'boss_rush'
        ? '🔥 BOSS RUSH ALL CLEAR!!'
        : `CH.${ch.number} LIVE CLEAR!`;
    $('result-title').textContent = ev.kind === 'seasonal' && racedTrack
      ? `${racedTrack.flag} ${racedTrack.name} 완주! (${ev.sleighRaceTime || 0}초)`
      : ev.kind === 'boss_rush'
        ? `3대 라이벌 제패! (${ev.bossRushTime || 0}초)`
        : ch.number === 30
          ? '👑 네카의 영원한 오시 등극!!'
          : ch.number === 20 ? '그랜드 아레나 전설의 챔피언!!' : `${ch.title} 클리어!`;
    $('result-img').src = ev.kind === 'seasonal'
      ? sCfg.rideSkin
      : (ev.kind === 'story' && ch?.unlockIdol)
        ? idolSprite(ch.unlockIdol)
        : chusiSprite();
    $('result-grid').innerHTML = ev.kind === 'seasonal' ? `
      <div class="stat-tile"><small>총 점수</small><strong>${ev.score.toLocaleString('ko-KR')}</strong></div>
      <div class="stat-tile"><small>최종 순위 · 기록</small><strong>${ev.sleighFinishRank === 1 ? '🏆 1위' : '🥈 2위'} · ${ev.sleighRaceTime || 0}s</strong></div>
      <div class="stat-tile"><small>최장 점프 · 트릭</small><strong>✈️ ${ev.sleighLongestJump || 0}m · 🌀 ${ev.sleighTricks || 0}회</strong></div>
      <div class="stat-tile"><small>슬라롬 · 아슬아슬</small><strong>⚡ ${ev.sleighGates || 0}회 · 💨 ${ev.sleighCloseCalls || 0}회</strong></div>
    ` : `
      <div class="stat-tile"><small>총 점수</small><strong>${ev.score.toLocaleString('ko-KR')}</strong></div>
      <div class="stat-tile"><small>입덕 관객</small><strong>${ev.fans}명</strong></div>
      <div class="stat-tile"><small>최대 콤보 · 그레이즈</small><strong>${ev.maxCombo}C · ⚡${ev.grazeCount || 0}</strong></div>
      <div class="stat-tile"><small>${ev.kind === 'boss_rush' ? '클리어 타임' : '체키 · 피니셔'}</small><strong>${ev.kind === 'boss_rush' ? `${ev.bossRushTime || 0}s` : `${ev.chekiSnaps}장 · ★${ev.finisherPerfects || 0}/3`}</strong></div>
    `;
    const unlockBox = $('result-unlock');
    if (unlockNotes.length) {
      unlockBox.hidden = false;
      unlockBox.innerHTML = unlockNotes.map(esc).join('<br>');
    } else {
      unlockBox.hidden = true;
    }

    if (ev.kind === 'seasonal' && sCfg && racedTrack) {
      const curIdx = WORLD_TRACK_IDS.indexOf(racedTrack.id);
      const nextTrack = curIdx >= 0 && curIdx + 1 < WORLD_TRACKS.length ? WORLD_TRACKS[curIdx + 1] : null;
      $('result-primary-btn').textContent = nextTrack
        ? `▶ 다음 도시 출격: ${nextTrack.flag} ${nextTrack.city}!`
        : `${racedTrack.flag} ${racedTrack.city} 신기록 재도전!`;
      $('result-secondary-btn').textContent = '🌍 6대 세계 도시 트랙 선택';
      resultPrimaryAction = () => launchSeasonalStage(sCfg.id, false, nextTrack ? nextTrack.id : racedTrack.id);
      resultSecondaryAction = () => { goHome(); openWorldTrackModal(sCfg.id); };
    } else if (ev.kind === 'boss_rush') {
      $('result-primary-btn').textContent = '🔥 보스 러시 신기록 재도전!';
      $('result-secondary-btn').textContent = '💎 아이돌 육성 · 굿즈 장착';
      resultPrimaryAction = () => launchBossRush();
      resultSecondaryAction = () => { goHome(); openSquadModal('growth'); };
    } else {
      const hasNext = ev.chapterIndex + 1 < CHAPTERS.length;
      $('result-primary-btn').textContent = hasNext ? `▶ 다음 챕터 · CH.${ev.chapterIndex + 2}` : '🔥 3대 라이벌 보스 러시!';
      $('result-secondary-btn').textContent = '💎 아이돌 육성 · 굿즈 장착';
      resultPrimaryAction = () => (hasNext ? launchStoryChapter(ev.chapterIndex + 1, true) : launchBossRush());
      resultSecondaryAction = () => { goHome(); openSquadModal('growth'); };
    }
  };

  const maybeNegotiateThenResult = () => {
    if (ev.rivalTeamId) {
      const waveringId = pickWaveringRival(save, ev.rivalTeamId, ev.rivalFeaturedBoss);
      if (waveringId) {
        showResultCard();
        openRivalNegotiationModal(ev.rivalTeamId, waveringId, ev.audienceShare || 65, () => {}, ev.finisherBonusRecruit || 0);
        return;
      }
    }
    showResultCard();
  };

  if (ev.kind === 'seasonal' && sCfg?.specialStage?.outro?.length) {
    setScreen('story');
    story.setChusiSprite(sCfg.chusiSkin);
    story.play(`${sCfg.label} 엔딩 앙코르`, sCfg.specialStage.outro, maybeNegotiateThenResult);
  } else if (ev.kind === 'story' && ch?.postStory?.length) {
    setScreen('story');
    story.play(`CH.${ch.number} 라이브 뒷풀이`, ch.postStory, maybeNegotiateThenResult);
  } else {
    maybeNegotiateThenResult();
  }
}

function handleStageFail(ev) {
  save.bestScore = Math.max(save.bestScore, ev.score);
  save.bestFans = Math.max(save.bestFans, ev.fans);
  checkScoreMilestones(save.bestScore);

  let defeatNote = '';
  if (ev.kind !== 'seasonal' && ev.rivalTeamId && RIVAL_TEAMS[ev.rivalTeamId]) {
    const dyn = applyBossDefeatDynamics(save, ev.rivalTeamId, ev.activeSquad || save.selectedSquad);
    defeatNote = dyn.message;
    const ch = CHAPTERS[ev.chapterIndex];
    if (ch?.nekaSpot) {
      save.nekaHeart = Math.max(0, (save.nekaHeart ?? 50) - 9);
      save.nekaLocation = `🚨 ${RIVAL_TEAMS[ev.rivalTeamId].name} 구역으로 이동 중… (${ch.nekaSpot.zone})`;
      defeatNote += ` · 👑 네카의 마음이 ${RIVAL_TEAMS[ev.rivalTeamId].name} 쪽으로 기울었습니다! (네카 마음 ${save.nekaHeart}%)`;
    }
    addNews(dyn.defectedIdolId ? '🚨 충격! 동료 라이벌 이적!' : '보스전 패배 · 오타 유출', dyn.message);
  } else if (ev.kind === 'seasonal') {
    defeatNote = '🎄/🌅 시즌 특집은 멤버 이적 페널티 없이 언제든 다시 도전할 수 있어요!';
  }

  if (ev.kind === 'tour') {
    save.bestTourWave = Math.max(save.bestTourWave, ev.waveIndex + 1);
    save.tourResume = null;
  }
  persist();

  setScreen('result');
  const failStamp = $('result-rank-stamp');
  if (failStamp) failStamp.hidden = true;
  $('result-eyebrow').textContent = ev.rivalTeamId ? (ev.reason === 'audience_lost' ? 'AUDIENCE SHARE LOST!' : 'RIVAL BATTLE DEFEAT') : ev.kind === 'tour' ? 'TOUR ENCORE FINISHED' : 'CONDITION EMPTY';
  $('result-title').textContent = ev.rivalTeamId
    ? (ev.reason === 'audience_lost' ? `${RIVAL_TEAMS[ev.rivalTeamId].name}에게 객석 완패…` : `${RIVAL_TEAMS[ev.rivalTeamId].name}에게 패배…`)
    : ev.kind === 'tour' ? `투어 웨이브 ${ev.waveIndex + 1}까지 열창!` : '잠깐 목이 쉬었어요! 다시 도전!';
  $('result-img').src = chusiSprite();
  $('result-grid').innerHTML = `
    <div class="stat-tile"><small>획득 점수</small><strong>${ev.score.toLocaleString('ko-KR')}</strong></div>
    <div class="stat-tile"><small>입덕 관객</small><strong>${ev.fans}명</strong></div>
    <div class="stat-tile"><small>최대 콤보</small><strong>${ev.maxCombo} COMBO</strong></div>
    <div class="stat-tile"><small>보유 티켓</small><strong>🎫 ${save.scoutTickets}장</strong></div>
  `;
  const unlockBox = $('result-unlock');
  if (defeatNote) {
    unlockBox.hidden = false;
    unlockBox.style.borderColor = '#ff4769';
    unlockBox.style.background = 'rgba(255, 71, 105, 0.2)';
    unlockBox.innerHTML = esc(defeatNote);
  } else {
    unlockBox.hidden = true;
  }

  if (ev.kind === 'seasonal') {
    const sid = engine.state.seasonId || 'christmas';
    const tid = engine.state.sleigh?.trackId || 'seoul';
    const tr = getWorldTrack(tid);
    $('result-primary-btn').textContent = `${tr.flag} ${tr.city} 다시 출발!`;
    $('result-secondary-btn').textContent = '🌍 6대 세계 도시 트랙 선택';
    resultPrimaryAction = () => launchSeasonalStage(sid, false, tid);
    resultSecondaryAction = () => { goHome(); openWorldTrackModal(sid); };
  } else if (ev.kind === 'boss_rush') {
    $('result-primary-btn').textContent = '🔥 보스 러시 다시 도전!';
    $('result-secondary-btn').textContent = '💎 아이돌 육성 · 굿즈 장착';
    resultPrimaryAction = () => launchBossRush();
    resultSecondaryAction = () => { goHome(); openSquadModal('growth'); };
  } else if (ev.kind === 'story') {
    $('result-primary-btn').textContent = '▶ 상성 덱 정비 후 재도전!';
    $('result-secondary-btn').textContent = '👑 신체제·덱 & 라이벌 확인';
    resultPrimaryAction = () => launchStoryChapter(ev.chapterIndex, false);
    resultSecondaryAction = () => { goHome(); openSquadModal('rivals'); };
  } else {
    $('result-primary-btn').textContent = '✦ 새 앙코르 투어 시작';
    $('result-secondary-btn').textContent = '👑 신멤버 영입·덱 편성';
    resultPrimaryAction = () => launchTour(false);
    resultSecondaryAction = () => { goHome(); openSquadModal('scout'); };
  }
}

function goHome() {
  if (engine.state.kind === 'tour' && ['play', 'pause'].includes(engine.state.mode)) {
    save.tourResume = engine.snapshot();
    persist();
  }
  engine.state.mode = 'idle';
  closeModal();
  setScreen('home');
  updateHome();
}

function pauseGame() {
  if (screen !== 'play' || !engine.pause()) return;
  if (engine.state.kind === 'tour') {
    save.tourResume = engine.snapshot();
    persist();
  }
  $('pause-finish-btn').hidden = engine.state.kind !== 'tour';
  $('pause-desc').textContent = engine.state.kind === 'tour'
    ? '현재 투어 웨이브가 자동 저장돼요. 나중에 바로 이어할 수 있어요.'
    : '잠깐 쉬었다가 바로 이어서 레스를 날려요!';
  setScreen('pause');
}

function resumeGame() {
  if (!engine.resume()) return;
  activateAudio(true);
  setScreen('play');
}

// Modals
function openModal(eyebrow, title, html) {
  if (screen === 'play') pauseGame();
  relayModalOpen = false;
  houseModalOpen = false;
  clearInterval(houseRefreshTimer);
  houseRefreshTimer = null;
  $('modal-eyebrow').textContent = eyebrow;
  $('modal-title').textContent = title;
  $('modal-body').innerHTML = html;
  $('modal-backdrop').hidden = false;
  $('modal-panel').focus({ preventScroll: true });
}

function closeModal() {
  relayModalOpen = false;
  houseModalOpen = false;
  visitingHouse = null;
  clearInterval(houseRefreshTimer);
  houseRefreshTimer = null;
  $('modal-backdrop').hidden = true;
}

// ==================== ZERO-SERVER P2P LIVE RELAY MODAL ====================
function renderRelayModalBody(snap = relay.getSnapshot()) {
  const statusBadge = !snap.enabled
    ? '⚪ 중계 꺼짐 (오프라인)'
    : snap.status === 'online'
      ? `🟢 P2P 연결됨 · ${snap.transportName} (서버 0원)`
      : snap.status === 'connecting'
        ? '🟡 공개 P2P 릴레이 연결 중…'
        : snap.status === 'local-only'
          ? '🔵 로컬 탭 중계 활성 (외부 P2P 지연)'
          : '🔴 연결 지연 · 방 재접속으로 재시도';

  const peersHtml = snap.peers.length
    ? snap.peers.map(p => {
        const squadNames = (p.squad || ['chusi']).map(id => IDOLS[id]?.name || id).join('·');
        const modeTag = p.mode === 'play' ? (p.bossActive ? '⚔️ 보스전 중!' : '🎤 라이브 중!') : '🏠 로비';
        const feverTag = p.mode === 'play' ? ` · ⚡피버 ${p.fever || 0}%` : '';
        return `
          <article class="relay-peer-card">
            <div>
              <strong>${esc(p.name)} <span style="color:var(--luna);font-size:11px;">${modeTag}</span></strong>
              <small>${esc(p.stage)}${feverTag} · 덱: ${esc(squadNames)}${p.nekaWins ? ` · 👑네카×${p.nekaWins}` : ''}</small>
            </div>
            <div class="relay-peer-score">
              <b>${p.score.toLocaleString('ko-KR')}점</b>
              <span>${p.combo > 1 ? `${p.combo} COMBO` : `관객 ${p.fans}`}</span>
            </div>
          </article>
        `;
      }).join('')
    : `<p class="modal-intro">아직 같은 방에 다른 동시 접속자가 없어요.<br>같은 URL을 새 탭이나 친구 휴대폰에서 열면 <b>서버 없이 자동으로 실시간 연결</b>됩니다!</p>`;

  const feedHtml = snap.feed.length
    ? snap.feed.slice(0, 8).map(item => `
        <div class="quest-card">
          <div class="quest-top">
            <span style="color:var(--luna);font-size:12px;">${esc(item.name)}</span>
            <small style="color:var(--text-dim);font-size:10.5px;">${new Date(item.at).toLocaleTimeString('ko-KR', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })}</small>
          </div>
          <small style="color:#fff;font-size:11.5px;">${esc(item.text)}</small>
        </div>
      `).join('')
    : '<p class="modal-intro">다른 플레이어의 UO 버스트, 승부욕 부활, 네카 확보, 앙코르 응원이 실시간으로 중계됩니다!</p>';

  const liveArea = $('relay-live-area');
  if (liveArea) {
    liveArea.innerHTML = `
      <div class="quest-card" style="border:1px solid rgba(77,225,214,0.35);">
        <div class="quest-top">
          <span>${esc(statusBadge)}</span>
          <span style="color:var(--chusi)">동접 ${snap.onlineCount}명</span>
        </div>
        <small style="color:var(--text-dim);font-size:11px;">현재 방: <b>${snap.roomCode === DEFAULT_ROOM_CODE ? '🌐 공용 라이브하우스 (GLOBAL)' : `🔒 비공개 방 [${esc(snap.roomCode)}]`}</b></small>
      </div>
      <h3 style="margin:6px 0 0;font-size:13.5px;">👥 실시간 동시 라이브 목록 (${snap.peerCount}명)</h3>
      ${peersHtml}
      <h3 style="margin:6px 0 0;font-size:13.5px;">📡 실시간 중계 피드</h3>
      ${feedHtml}
    `;
  }
}

function openRelayModal() {
  const snap = relay.getSnapshot();
  const html = `
    <p class="modal-intro">
      <b>완전 무서버 WebRTC P2P 중계!</b> 백엔드 서버 없이 같은 방에 접속한 플레이어끼리 실시간 상태·하이라이트를 중계하고 <b>📣 앙코르 응원(피버 +12%)</b>을 주고받습니다.
    </p>

    <label class="setting-row">
      <span><strong>📡 실시간 P2P 중계 켜기</strong><small>같은 방 플레이어와 실시간 연결</small></span>
      <input type="checkbox" id="relay-toggle" ${save.relay.enabled ? 'checked' : ''}>
    </label>

    <div class="relay-form-row">
      <input class="relay-input" id="relay-nick-input" type="text" maxlength="14" value="${esc(save.relay.nickname)}" placeholder="프로듀서 닉네임">
      <button class="btn-mini" id="relay-nick-save" type="button">이름 저장</button>
    </div>

    <div class="relay-form-row">
      <input class="relay-input" id="relay-room-input" type="text" maxlength="16" value="${esc(save.relay.roomCode)}" placeholder="방 코드 (예: GLOBAL, NEKA77)">
      <button class="btn-mini" id="relay-room-join" type="button">방 입장</button>
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
      <button class="btn btn-secondary" id="relay-global-btn" type="button" style="padding:9px 10px;font-size:12px;">🌐 공용 로비 (GLOBAL)</button>
      <button class="btn btn-secondary" id="relay-copy-link" type="button" style="padding:9px 10px;font-size:12px;">🔗 방 초대 링크 복사</button>
    </div>

    <button class="btn btn-primary" id="relay-cheer-btn" type="button">
      <span class="btn-main">📣 접속자 전원에게 앙코르 응원 보내기!</span>
      <span class="btn-sub">상대방 화면에 실시간 응원 + 피버 게이지 +12% 지원!</span>
    </button>

    <div id="relay-live-area" style="display:flex;flex-direction:column;gap:8px;"></div>
  `;

  openModal('SERVERLESS P2P LIVE', '📡 실시간 무서버 라이브 중계실', html);
  relayModalOpen = true;
  renderRelayModalBody(snap);

  $('relay-toggle').addEventListener('change', (e) => {
    save.relay.enabled = e.target.checked;
    persist();
    if (save.relay.enabled) {
      relay.connect({ roomCode: save.relay.roomCode, nickname: save.relay.nickname, initialState: getLocalRelayState() }).then(() => syncMyHouseToRelay());
      syncMyHouseToRelay();
      toast('📡 실시간 P2P 중계 연결 시작!');
    } else {
      relay.disconnect({ keepDisabled: true });
      toast('실시간 중계를 껐어요.');
    }
  });

  $('relay-nick-save').addEventListener('click', () => {
    const next = sanitizeNickname($('relay-nick-input').value);
    $('relay-nick-input').value = next;
    save.relay.nickname = next;
    persist();
    relay.setNickname(next);
    toast(`닉네임 변경: ${next}`);
  });

  $('relay-room-join').addEventListener('click', () => {
    const code = sanitizeRoomCode($('relay-room-input').value);
    $('relay-room-input').value = code;
    save.relay.roomCode = code;
    save.relay.enabled = true;
    $('relay-toggle').checked = true;
    persist();
    relay.connect({ roomCode: code, nickname: save.relay.nickname, initialState: getLocalRelayState() });
    toast(`📡 방 [${code}] 입장 중…`);
  });

  $('relay-global-btn').addEventListener('click', () => {
    $('relay-room-input').value = DEFAULT_ROOM_CODE;
    save.relay.roomCode = DEFAULT_ROOM_CODE;
    save.relay.enabled = true;
    $('relay-toggle').checked = true;
    persist();
    relay.connect({ roomCode: DEFAULT_ROOM_CODE, nickname: save.relay.nickname, initialState: getLocalRelayState() });
    toast('🌐 공용 라이브하우스 입장!');
  });

  $('relay-copy-link').addEventListener('click', async () => {
    const u = new URL(window.location.href);
    u.searchParams.set('room', save.relay.roomCode || DEFAULT_ROOM_CODE);
    try {
      await navigator.clipboard.writeText(u.toString());
      toast(`🔗 방 [${save.relay.roomCode}] 초대 링크 복사 완료!`);
    } catch (_) {
      toast(`초대 주소: ?room=${save.relay.roomCode}`);
    }
  });

  $('relay-cheer-btn').addEventListener('click', () => {
    const res = relay.sendCheer('앙코르!! 말랑☆스타즈 파이팅!! 💛');
    if (!res.ok) { toast(res.reason); return; }
    if (save.settings.sound) audio?.cue('mix');
    toast(res.peerCount > 0 ? `📣 ${res.peerCount}명에게 앙코르 응원을 보냈어요!` : '📣 앙코르 콜 발사! (접속자가 오면 바로 전달돼요)');
  });
}

// ==================== MY LIVEHOUSE (v8.0) ====================
function formatCountdownSec(sec) {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function renderHouseDioramaHtml(houseObj, opts = {}) {
  const { editable = false, ownerLabel = '' } = opts;
  const fac = houseObj.facilities || { practice: 1 };
  const featured = (houseObj.featuredIdols || ['chusi']).filter(id => IDOLS[id]).slice(0, 4);
  const nekaHere = Boolean(houseObj.nekaHere || (fac.neka_lounge || 0) >= 1);
  const cafeFever = HOUSE_FACILITIES.find(f => f.id === 'cafe')?.startFeverBonus?.[fac.cafe || 0] || 0;

  const castHtml = [
    ...featured.map(id => `
      <div class="house-idol-slot">
        <img class="house-idol-sprite" src="${idolSprite(id)}" alt="${esc(IDOLS[id].name)}" draggable="false">
        <span class="house-idol-tag">${esc(IDOLS[id].name)}</span>
      </div>
    `),
    ...(nekaHere ? [`
      <div class="house-idol-slot is-neka">
        <img class="house-idol-sprite" src="./assets/otaku_neka.png" alt="VIP 네카" draggable="false">
        <span class="house-idol-tag" style="color:#ffdf4d;border-color:rgba(255,223,77,0.7);">👑 네카</span>
      </div>
    `] : [])
  ].join('');

  const facPills = HOUSE_FACILITIES.map(f => {
    const lv = fac[f.id] || 0;
    return `<span class="house-fac-pill ${lv > 0 ? 'active' : ''}">${f.short} ${lv > 0 ? `Lv.${lv}` : '미건설'}</span>`;
  }).join('');

  return `
    <section class="house-diorama">
      <div class="house-diorama-top">
        <div class="house-title-wrap">
          <strong>🏠 ${esc(houseObj.houseName || '스튜디오 말랑 지하 2층')}</strong>
          ${editable ? '<button class="house-rename-btn" id="house-rename-btn" type="button">✏️ 이름변경</button>' : ''}
          ${ownerLabel ? `<small style="color:#d6c8ff;font-size:11px;font-weight:800;width:100%;">프로듀서: ${esc(ownerLabel)}</small>` : ''}
        </div>
        <div class="house-diorama-badges">
          <span class="ticket-pill">✨ 매력 ${houseObj.appeal ?? 0}</span>
          <span class="ticket-pill">💐 ${houseObj.wreaths ?? 0}</span>
          ${cafeFever > 0 ? `<span class="ticket-pill" style="background:rgba(77,225,214,0.25);color:#4de1d6;">☕ 피버 +${cafeFever}%</span>` : ''}
        </div>
      </div>
      <div class="house-stage-cast">${castHtml}</div>
      <div class="house-facility-strip">${facPills}</div>
    </section>
  `;
}

function getMergedP2PHouses() {
  const snap = relay.getSnapshot();
  const onlineMap = new Map((snap.remoteHouses || []).map(h => [h.sid, h]));
  const cached = save.house?.discoveredHouses || {};
  const list = [];

  for (const h of onlineMap.values()) {
    list.push({ ...h, isOnline: true });
  }
  for (const [sid, h] of Object.entries(cached)) {
    if (!onlineMap.has(sid) && h && h.sid && sid !== relay.selfId) {
      list.push({ ...h, isOnline: false });
    }
  }
  return list.sort((a, b) => Number(b.isOnline) - Number(a.isOnline) || (b.updatedAt || 0) - (a.updatedAt || 0));
}

function openHouseModal(tab = houseTab, visitTarget = null) {
  houseModalOpen = true;
  houseTab = tab;
  visitingHouse = visitTarget;
  clearInterval(houseRefreshTimer);
  houseRefreshTimer = null;

  const h = save.house;
  const now = Date.now();
  const appeal = computeHouseAppeal(h);
  const startFever = computeHouseStartFever(h);
  const activeMembers = IDOL_IDS.filter(id => save.memberStates[id]?.status === 'active');
  const p2pHouses = getMergedP2PHouses();
  const readyDispatches = (h.dispatches || []).filter(d => now >= d.endsAt).length;

  const tabsHtml = `
    <div class="tab-bar tab-bar-3" style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;">
      <button class="tab-btn ${tab === 'my' ? 'active' : ''}" data-htab="my">🏠 내 하우스</button>
      <button class="tab-btn ${tab === 'dispatch' ? 'active' : ''}" data-htab="dispatch">🚐 파견 (${(h.dispatches || []).length}/3${readyDispatches ? '!' : ''})</button>
      <button class="tab-btn ${tab === 'visit' ? 'active' : ''}" data-htab="visit">🌐 방문 (${p2pHouses.length + NPC_SHOWCASE_HOUSES.length})</button>
    </div>
  `;

  let bodyHtml = '';

  if (tab === 'my') {
    const preview = previewHouseHarvest(h, now);
    const mySnap = buildMyHouseSnapshot(save, relay.selfId, save.relay?.nickname);
    const consentHtml = !h.sharePrompted ? `
      <section class="house-consent-card">
        <strong>📡 내 라이브하우스를 P2P 목록에 공개할까요?</strong>
        <p>기본으로 <b>공개 ON</b> 상태예요! 공개해 두면 초대 코드 없이도 다른 P2P 프로듀서 목록에 내 하우스가 표시되어 화환(⭐+25 SP)을 주고받을 수 있어요. (언제든 변경 가능)</p>
        <div class="house-consent-actions">
          <button class="btn-mini" id="house-consent-yes" type="button" style="width:100%;padding:9px;background:linear-gradient(135deg,#ffe875,#4de1d6);">✨ 네, 공개할게요</button>
          <button class="btn-mini" id="house-consent-no" type="button" style="width:100%;padding:9px;background:rgba(255,255,255,0.16);color:#fff;">🔒 비공개로 할게요</button>
        </div>
      </section>
    ` : '';

    const elapsedMin = Math.floor(preview.elapsedSec / 60);
    const harvestDetail = preview.ready
      ? `⭐+${preview.sp} SP${preview.shards ? ` · 🎫조각 +${preview.shards}` : ''}${preview.nekaHeart ? ` · 👑네카 +${preview.nekaHeart}%` : ''}`
      : '시설에서 스타 포인트를 차곡차곡 모으는 중… (최대 12시간 누적)';

    const facilitiesHtml = HOUSE_FACILITIES.map(f => {
      const lv = h.facilities[f.id] || 0;
      const isMax = lv >= FACILITY_MAX_LV;
      const cost = isMax ? null : f.upgradeCosts[lv + 1];
      const canAfford = cost !== null && (save.starPoints || 0) >= cost;
      const assigned = h.assignedIdols[f.id];
      const rate = lv > 0 ? Math.round((f.spPerHour[lv] || 0) * (assigned ? 1.5 : 1)) : f.spPerHour[1];
      const pips = '●'.repeat(lv) + '○'.repeat(FACILITY_MAX_LV - lv);
      const optionsHtml = [
        `<option value="">배치 안함</option>`,
        ...activeMembers.map(id => `<option value="${id}" ${assigned === id ? 'selected' : ''}>${esc(IDOLS[id].name)} (+50%)</option>`)
      ].join('');

      return `
        <article class="house-facility-card" style="border-color:${lv > 0 ? `${f.color}66` : 'rgba(255,255,255,0.14)'}">
          <div class="house-facility-head">
            <div>
              <span class="chip-tag" style="background:${f.color}">${lv > 0 ? `Lv.${lv} ${pips}` : '미건설'}</span>
              <strong style="display:block;font-size:13.5px;margin-top:3px;">${f.name}</strong>
              <small style="color:var(--text-dim);font-size:11px;line-height:1.35;display:block;margin-top:2px;">${f.desc}</small>
            </div>
            <button class="btn-mini" data-upgrade-fac="${f.id}" ${isMax ? 'disabled style="opacity:0.5"' : canAfford ? '' : 'style="opacity:0.45"'}>
              ${isMax ? 'MAX' : lv === 0 ? `건설 ⭐${cost}` : `강화 ⭐${cost}`}
            </button>
          </div>
          <div class="house-facility-foot">
            <small style="color:var(--chusi);font-weight:800;font-size:11px;">
              ${lv > 0 ? `⏱ 시간당 ⭐${rate} SP${assigned ? ' (배치 +50%!)' : ''}` : `건설 시 시간당 ⭐${rate} SP 생산`}
            </small>
            ${lv > 0 ? `<select class="house-assign-select" data-assign-fac="${f.id}" aria-label="${f.short} 담당 멤버">${optionsHtml}</select>` : ''}
          </div>
        </article>
      `;
    }).join('');

    const guestbookHtml = (h.guestbook || []).length
      ? h.guestbook.slice(0, 8).map(g => `
          <div class="quest-card">
            <div class="quest-top">
              <span style="color:var(--chusi);font-size:12px;">${esc(g.name)}</span>
              <small style="color:var(--text-dim);font-size:10.5px;">${esc(g.date || '')}</small>
            </div>
            <small style="color:#f5eeff;font-size:11.5px;">${esc(g.text)}</small>
          </div>
        `).join('')
      : '<p class="modal-intro">아직 방명록이 비어 있어요! P2P 공유를 켜두면 다른 프로듀서들이 놀러 와 화환과 ⭐25 SP를 남겨주고 갑니다.</p>';

    bodyHtml = `
      ${consentHtml}
      ${renderHouseDioramaHtml(mySnap, { editable: true })}
      <div class="house-harvest-bar ${preview.ready ? 'is-ready' : ''}">
        <div class="house-harvest-info">
          <strong>🎁 오프라인 하우스 수확 (보유 ⭐${save.starPoints || 0} SP)</strong>
          <small>${harvestDetail} · 조각 ${h.ticketShards || 0}/5 (${elapsedMin}분 경과)</small>
        </div>
        <button class="btn-mini" id="house-harvest-btn" type="button" ${preview.ready ? '' : 'disabled style="opacity:0.45"'}>
          ${preview.ready ? `수확 ⭐+${preview.sp}` : '대기중'}
        </button>
      </div>
      <div class="regime-top" style="padding:0 2px;">
        <h3 style="margin:0;font-size:13.5px;color:var(--chusi);">🏗️ 라이브하우스 시설 관리</h3>
        <small style="color:var(--luna);font-weight:800;font-size:11px;">${startFever > 0 ? `☕ 라이브 시작 피버 +${startFever}% 적용중!` : '꿀물카페 건설 시 시작 피버 UP!'}</small>
      </div>
      ${facilitiesHtml}
      <label class="setting-row">
        <div>
          <strong>📡 내 라이브하우스 P2P 목록에 공개</strong>
          <small>${h.shareEnabled ? '공개 ON · P2P 프로듀서 방문 목록에 자동 노출됩니다' : '비공개 OFF · 내 하우스가 다른 사람 목록에 보이지 않아요'}</small>
        </div>
        <input type="checkbox" id="house-share-toggle" ${h.shareEnabled ? 'checked' : ''}>
      </label>
      <h3 style="margin:4px 0 0;font-size:13.5px;">📖 방명록 &amp; 받은 화환 (${h.wreathsReceived || 0}개)</h3>
      ${guestbookHtml}
    `;
  } else if (tab === 'dispatch') {
    const busyIds = new Set((h.dispatches || []).map(d => d.idolId));
    const availableIdols = activeMembers.filter(id => !busyIds.has(id));

    const activeListHtml = (h.dispatches || []).length
      ? h.dispatches.map(d => {
          const m = DISPATCH_MISSIONS.find(x => x.id === d.missionId);
          const idol = IDOLS[d.idolId];
          const remSec = Math.max(0, (d.endsAt - now) / 1000);
          const totalSec = Math.max(1, (d.endsAt - d.startedAt) / 1000);
          const pct = Math.min(100, Math.round((1 - remSec / totalSec) * 100));
          const done = remSec <= 0;
          return `
            <article class="house-dispatch-card ${done ? 'is-done' : ''}">
              <div class="house-dir-top">
                <div style="display:flex;align-items:center;gap:8px;">
                  <img src="${idol?.sprite || './assets/chusi.png'}" alt="${esc(idol?.name || '')}" style="width:38px;height:38px;object-fit:contain;">
                  <div>
                    <strong style="font-size:13px;display:block;">${esc(idol?.name || '멤버')} · ${esc(m?.name || '파견')}</strong>
                    <small style="color:var(--text-dim);font-size:11px;" data-dispatch-rem="${d.id}" data-ends-at="${d.endsAt}">
                      ${done ? '✨ 복귀 완료! 보상을 수령하세요!' : `⏱ 남은 시간 ${formatCountdownSec(remSec)}`}
                    </small>
                  </div>
                </div>
                <button class="btn-mini" data-claim-dispatch="${d.id}" ${done ? '' : 'disabled style="opacity:0.45"'}>
                  ${done ? '🎁 수확!' : formatCountdownSec(remSec)}
                </button>
              </div>
              <div class="quest-bar"><i style="width:${pct}%"></i></div>
            </article>
          `;
        }).join('')
      : '<p class="modal-intro">현재 출동 중인 파견 팀이 없어요! 아래 게릴라 홍보에 멤버를 보내 ⭐ SP와 🎫 스카우트 티켓을 모아보세요.</p>';

    const missionCardsHtml = DISPATCH_MISSIONS.map(m => {
      const idolOptions = availableIdols.map(id => {
        const inDeck = save.selectedSquad.includes(id);
        return `<option value="${id}">${esc(IDOLS[id].name)}${inDeck ? ' (덱 편성중)' : ' (대기중 ✨)'}</option>`;
      }).join('');
      const canStart = (h.dispatches || []).length < 3 && availableIdols.length > 0;
      return `
        <article class="house-dispatch-card" style="border-color:${m.color}55;">
          <div>
            <span class="chip-tag" style="background:${m.color}">${Math.round(m.durationSec / 60)}분 원정</span>
            <strong style="display:block;font-size:13.5px;margin-top:3px;">${m.name}</strong>
            <small style="color:var(--text-dim);font-size:11px;display:block;margin-top:2px;">${m.desc}</small>
          </div>
          <div class="house-facility-foot">
            <select class="house-assign-select" data-dispatch-idol="${m.id}" ${canStart ? '' : 'disabled'}>
              ${availableIdols.length ? idolOptions : '<option value="">파견 가능한 멤버 없음</option>'}
            </select>
            <button class="btn-mini" data-start-dispatch="${m.id}" ${canStart ? '' : 'disabled style="opacity:0.45"'}>🚐 파견 출발</button>
          </div>
        </article>
      `;
    }).join('');

    bodyHtml = `
      <p class="modal-intro">현역 멤버를 게릴라 홍보·원정에 파견하면 오프라인 중에도 ⭐ SP, 🎫 티켓 조각(5개=티켓 1장), 👑 네카 마음을 챙겨 돌아옵니다! (최대 3팀 · 라이브 덱 출격에도 지장 없어요)</p>
      <h3 style="margin:2px 0 0;font-size:13.5px;color:var(--chusi);">⏱ 진행 중인 파견 (${(h.dispatches || []).length} / 3)</h3>
      ${activeListHtml}
      <h3 style="margin:6px 0 0;font-size:13.5px;color:var(--luna);">🗺️ 게릴라 홍보·원정 목록 (보유 조각 ${h.ticketShards || 0}/5)</h3>
      ${missionCardsHtml}
    `;
  } else {
    // Visit Tab: either Visit View for a selected house, or P2P Shared Directory + NPC Showcases!
    const todayKey = localDateKey();
    if (visitingHouse) {
      const target = visitingHouse;
      const visited = h.visitedToday?.[target.sid] === todayKey;
      const statusPill = target.isNpc
        ? '👑 라이벌 쇼케이스'
        : target.isOnline
          ? '🟢 P2P 실시간 접속중'
          : '🕒 최근 P2P 공유 (오프라인 방문)';
      bodyHtml = `
        <button class="text-btn" id="house-visit-back" type="button" style="text-align:left;">← 프로듀서 목록으로 돌아가기</button>
        ${renderHouseDioramaHtml(target, { ownerLabel: `${target.name} · ${statusPill}` })}
        <div class="quest-card">
          <div class="quest-top">
            <span>제${target.regimeNumber || 1}체제 · 최고 ${(target.bestScore || 0).toLocaleString('ko-KR')}점</span>
            <span style="color:var(--chusi)">✨ 매력 ${target.appeal || 0}</span>
          </div>
          <small style="color:#f3ebff;font-size:11.5px;">${esc(target.greeting || '반가워요! 내 라이브하우스에 화환이나 일손을 남겨주고 가세요!')}</small>
        </div>
        <div class="house-visit-actions">
          <button class="house-visit-btn wreath" id="house-act-wreath" type="button" ${visited ? 'disabled' : ''}>
            <span>💐 축하 화환 보내기</span>
            <small>${visited ? '오늘 방문 완료 ✓' : '답례 ⭐+25 SP (상대도 +25 SP!)'}</small>
          </button>
          <button class="house-visit-btn help" id="house-act-help" type="button" ${visited ? 'disabled' : ''}>
            <span>🧹 굿즈샵 일손 돕기</span>
            <small>${visited ? '오늘 방문 완료 ✓' : '⭐+18 SP · 🎫티켓조각 +1'}</small>
          </button>
        </div>
      `;
    } else {
      const renderDirCard = (houseItem) => {
        const visited = h.visitedToday?.[houseItem.sid] === todayKey;
        const badgeHtml = houseItem.isNpc
          ? '<span class="chip-tag" style="background:#ff6ba9">👑 라이벌 쇼케이스</span>'
          : houseItem.isOnline
            ? '<span class="chip-tag" style="background:#4de1d6">🟢 P2P 접속중</span>'
            : '<span class="chip-tag" style="background:#b685ff">🕒 최근 공유</span>';
        const avatars = (houseItem.featuredIdols || ['chusi'])
          .filter(id => IDOLS[id])
          .slice(0, 4)
          .map(id => `<img src="${IDOLS[id].sprite}" alt="${esc(IDOLS[id].name)}">`)
          .join('');
        return `
          <article class="house-dir-card ${houseItem.isNpc ? 'is-npc' : ''}">
            <div class="house-dir-top">
              <div>
                ${badgeHtml}
                <strong style="display:block;font-size:13.5px;margin-top:3px;">🏠 ${esc(houseItem.houseName)}</strong>
                <small style="color:var(--text-dim);font-size:11px;">${esc(houseItem.name)} · ✨매력 ${houseItem.appeal || 0} · 💐화환 ${houseItem.wreaths || 0}</small>
              </div>
              <button class="btn-mini" data-visit-sid="${esc(houseItem.sid)}" style="${visited ? 'opacity:0.65;background:#4de1d6;' : ''}">
                ${visited ? '구경하기 ✓' : '방문 💐'}
              </button>
            </div>
            <div class="house-dir-avatars">
              ${avatars}
              ${houseItem.nekaHere ? '<img src="./assets/otaku_neka.png" alt="네카" title="VIP 네카 방문중!">' : ''}
            </div>
          </article>
        `;
      };

      const p2pHtml = p2pHouses.length
        ? p2pHouses.map(renderDirCard).join('')
        : `<div class="quest-card" style="border:1px dashed rgba(77,225,214,0.45);">
            <strong style="font-size:12.5px;color:var(--luna);">📡 P2P 공유 프로듀서 탐색 중…</strong>
            <small style="display:block;margin-top:4px;color:var(--text-dim);font-size:11.5px;line-height:1.45;">
              초대 코드 입력 없이도, P2P 공개가 켜진 다른 프로듀서가 접속하면 이곳에 자동으로 라이브하우스가 등록되어 오프라인 상태에서도 방문할 수 있어요!<br>
              (지금 바로 새 브라우저 탭을 열면 내 부계정 하우스가 1초 만에 뜹니다 ✨)
            </small>
          </div>`;

      bodyHtml = `
        <div class="quest-card" style="border:1px solid rgba(77,225,214,0.35);">
          <div class="quest-top">
            <span>📡 P2P 공유 하우스 목록 (${p2pHouses.length}곳)</span>
            <span style="color:${h.shareEnabled ? 'var(--luna)' : 'var(--text-dim)'}">${h.shareEnabled ? '내 하우스 공개 ON' : '내 하우스 비공개'}</span>
          </div>
          <small style="color:var(--text-dim);font-size:11px;">매일 각 하우스에 1회 화환(⭐+25 SP) 또는 일손 돕기(⭐+18 SP · 조각+1)로 보상을 받을 수 있어요!</small>
        </div>
        <h3 style="margin:2px 0 0;font-size:13.5px;color:var(--luna);">🌐 P2P 프로듀서 라이브하우스</h3>
        ${p2pHtml}
        <h3 style="margin:6px 0 0;font-size:13.5px;color:#ff6ba9;">👑 라이벌 공식 쇼케이스 하우스 (매일 방문 가능)</h3>
        ${NPC_SHOWCASE_HOUSES.map(renderDirCard).join('')}
      `;
    }
  }

  openModal('MY LIVEHOUSE', `마이 라이브하우스 · ✨매력 ${appeal}`, tabsHtml + bodyHtml);
  houseModalOpen = true;

  // Bind tab navigation
  $('modal-body').querySelectorAll('[data-htab]').forEach(btn => {
    btn.addEventListener('click', () => openHouseModal(btn.dataset.htab));
  });

  if (tab === 'my') {
    $('house-consent-yes')?.addEventListener('click', () => {
      h.shareEnabled = true;
      h.sharePrompted = true;
      persist();
      syncMyHouseToRelay();
      updateHome();
      if (save.settings.sound) audio?.cue('perfect');
      toast('📡 내 라이브하우스가 P2P 프로듀서 목록에 공개되었어요!');
      openHouseModal('my');
    });
    $('house-consent-no')?.addEventListener('click', () => {
      h.shareEnabled = false;
      h.sharePrompted = true;
      persist();
      syncMyHouseToRelay();
      updateHome();
      toast('🔒 비공개로 설정했어요! (언제든 하단 스위치로 다시 공개 가능)');
      openHouseModal('my');
    });
    $('house-rename-btn')?.addEventListener('click', () => {
      const next = window.prompt('라이브하우스 이름을 입력하세요 (최대 20자):', h.houseName);
      if (next && next.trim()) {
        h.houseName = next.trim().slice(0, 20);
        persist();
        syncMyHouseToRelay();
        toast(`🏠 하우스 이름이 「${h.houseName}」(으)로 변경됐어요!`);
        openHouseModal('my');
      }
    });
    $('house-harvest-btn')?.addEventListener('click', () => {
      const res = harvestHouse(save);
      if (!res.ok) { toast(res.reason); return; }
      if (save.settings.sound) audio?.cue('clear');
      persist();
      updateHome();
      toast(res.message);
      openHouseModal('my');
    });
    $('modal-body').querySelectorAll('[data-upgrade-fac]').forEach(btn => {
      btn.addEventListener('click', () => {
        const res = upgradeFacility(save, btn.dataset.upgradeFac);
        if (!res.ok) { toast(res.reason); return; }
        if (save.settings.sound) audio?.cue('skill');
        addNews('🏗️ 라이브하우스 증축!', res.message);
        persist();
        updateHome();
        syncMyHouseToRelay();
        toast(res.message);
        openHouseModal('my');
      });
    });
    $('modal-body').querySelectorAll('[data-assign-fac]').forEach(sel => {
      sel.addEventListener('change', () => {
        const res = assignIdolToFacility(save, sel.dataset.assignFac, sel.value || null);
        if (!res.ok) { toast(res.reason); return; }
        if (save.settings.sound) audio?.cue('kingblade');
        persist();
        syncMyHouseToRelay();
        toast(res.message);
        openHouseModal('my');
      });
    });
    $('house-share-toggle')?.addEventListener('change', e => {
      h.shareEnabled = e.target.checked;
      h.sharePrompted = true;
      persist();
      syncMyHouseToRelay();
      updateHome();
      toast(h.shareEnabled ? '📡 내 하우스 P2P 공개 ON!' : '🔒 내 하우스 비공개 OFF!');
      openHouseModal('my');
    });
  } else if (tab === 'dispatch') {
    $('modal-body').querySelectorAll('[data-start-dispatch]').forEach(btn => {
      btn.addEventListener('click', () => {
        const mid = btn.dataset.startDispatch;
        const sel = $('modal-body').querySelector(`[data-dispatch-idol="${mid}"]`);
        const idolId = sel?.value;
        if (!idolId) { toast('파견할 멤버를 선택해 주세요!'); return; }
        const res = startDispatch(save, mid, idolId);
        if (!res.ok) { toast(res.reason); return; }
        if (save.settings.sound) audio?.cue('join');
        persist();
        updateHome();
        toast(res.message);
        openHouseModal('dispatch');
      });
    });
    $('modal-body').querySelectorAll('[data-claim-dispatch]').forEach(btn => {
      btn.addEventListener('click', () => {
        const res = claimDispatch(save, btn.dataset.claimDispatch);
        if (!res.ok) { toast(res.reason); return; }
        if (save.settings.sound) audio?.cue('clear');
        addNews('🚐 멤버 파견 복귀!', res.message);
        persist();
        updateHome();
        toast(res.message);
        openHouseModal('dispatch');
      });
    });
    if ((h.dispatches || []).length > 0) {
      houseRefreshTimer = setInterval(() => {
        if (!houseModalOpen || houseTab !== 'dispatch' || $('modal-backdrop').hidden) {
          clearInterval(houseRefreshTimer);
          houseRefreshTimer = null;
          return;
        }
        const t = Date.now();
        let becameReady = false;
        $('modal-body').querySelectorAll('[data-dispatch-rem]').forEach(el => {
          const endsAt = Number(el.dataset.endsAt || 0);
          const rem = (endsAt - t) / 1000;
          if (rem <= 0) becameReady = true;
          else el.textContent = `⏱ 남은 시간 ${formatCountdownSec(rem)}`;
        });
        if (becameReady) {
          updateHome();
          openHouseModal('dispatch');
        }
      }, 1000);
    }
  } else if (visitingHouse) {
    const target = visitingHouse;
    $('house-visit-back')?.addEventListener('click', () => openHouseModal('visit', null));
    const performVisit = (action) => {
      const res = visitRemoteHouse(save, target, action);
      if (!res.ok) { toast(res.reason); return; }
      if (!target.isNpc) {
        relay.sendHouseVisit(target.sid, action);
        if (save.house.discoveredHouses?.[target.sid]) {
          save.house.discoveredHouses[target.sid].wreaths = (save.house.discoveredHouses[target.sid].wreaths || 0) + 1;
        }
      }
      target.wreaths = (target.wreaths || 0) + 1;
      if (save.settings.sound) audio?.cue('perfect');
      persist();
      updateHome();
      toast(res.message);
      openHouseModal('visit', target);
    };
    $('house-act-wreath')?.addEventListener('click', () => performVisit('wreath'));
    $('house-act-help')?.addEventListener('click', () => performVisit('help'));
  } else {
    const allVisitTargets = [...p2pHouses, ...NPC_SHOWCASE_HOUSES];
    $('modal-body').querySelectorAll('[data-visit-sid]').forEach(btn => {
      btn.addEventListener('click', () => {
        const found = allVisitTargets.find(x => x.sid === btn.dataset.visitSid);
        if (found) openHouseModal('visit', { ...found });
      });
    });
  }
}

// 4-Tab New Regime & Rival Diplomacy Producer Hub
function openSquadModal(tab = regimeTab) {
  regimeTab = tab;
  syncUnlockedList(save);
  const buffs = computeDeckBuffs(save);
  const activeMembers = IDOL_IDS.filter(id => save.memberStates[id]?.status === 'active');
  const recruitPool = IDOL_IDS.filter(id => {
    if (id === 'chusi') return false;
    const st = save.memberStates[id]?.status;
    return ['locked', 'graduated', 'transferred', 'released'].includes(st);
  });
  const managedMembers = IDOL_IDS.filter(id => {
    if (id === 'chusi') return false;
    const st = save.memberStates[id]?.status;
    return ['active', 'hiatus'].includes(st);
  });

  const summaryHtml = `
    <section class="regime-summary">
      <div class="regime-top">
        <strong>👑 말랑☆스타즈 제${save.regimeNumber}체제</strong>
        <span class="ticket-pill">⭐ ${save.starPoints || 0} SP · 🎫 ${save.scoutTickets}</span>
      </div>
      <div class="aff-chart">속성 상성: ☀해피 &gt; 🌙몽환 &gt; 🔥열정 &gt; ❄쿨 &gt; ☀해피 (✨팝 만능)</div>
      <div class="synergy-list">
        <span class="synergy-chip">⚡ 화력 ×${buffs.powerMult} · 점수 ×${buffs.scoreMult}</span>
        ${buffs.synergies.map(sy => `<span class="synergy-chip" title="${esc(sy.desc)}">✦ ${esc(sy.name)}</span>`).join('')}
        ${buffs.graduatedCount > 0 ? `<span class="synergy-chip legacy">🎓 졸업 응원 +${buffs.graduatedCount * 8}%</span>` : ''}
        ${buffs.comebackMembers.length > 0 ? `<span class="synergy-chip boost">✨ 복귀 버프 +25%</span>` : ''}
        ${buffs.startFever > 0 ? `<span class="synergy-chip boost">🔥 시작 피버 ${buffs.startFever}%</span>` : ''}
      </div>
    </section>
    <div class="tab-bar tab-bar-5">
      <button class="tab-btn ${tab === 'deck' ? 'active' : ''}" data-rtab="deck">덱 (${save.selectedSquad.length}/4)</button>
      <button class="tab-btn ${tab === 'growth' ? 'active' : ''}" data-rtab="growth">💎육성·굿즈</button>
      <button class="tab-btn ${tab === 'scout' ? 'active' : ''}" data-rtab="scout">영입·이적</button>
      <button class="tab-btn ${tab === 'rivals' ? 'active' : ''}" data-rtab="rivals">⚔️라이벌</button>
      <button class="tab-btn ${tab === 'life' ? 'active' : ''}" data-rtab="life">운영·졸업</button>
    </div>
  `;

  let bodyHtml = '';

  if (tab === 'deck') {
    bodyHtml = `
      <p class="modal-intro">리더 츄시 + 현역 동료 최대 3명으로 4인 덱을 편성하세요! 라이벌 보스 속성에 강한 상성을 맞추면 화력 +35% &amp; 영입 확률 UP!</p>
      ${activeMembers.map(id => {
        const idol = IDOLS[id];
        const st = save.memberStates[id];
        const aff = AFFINITIES[idol.affinity];
        const tr = TRAITS[idol.trait];
        const selected = save.selectedSquad.includes(id);
        const full = save.selectedSquad.length >= 4 && !selected;
        return `
          <article class="list-card ${selected ? 'selected' : ''}">
            <div class="card-thumb"><img src="${idol.sprite}" alt="${idol.name}"></div>
            <div class="card-info">
              <span class="chip-tag" style="background:${aff.color}">${aff.icon}${aff.name}</span>
              <span class="chip-tag" style="background:#e2e8f0">${tr.icon}${tr.name}</span>
              <strong>${idol.name} <em style="color:var(--chusi);font-style:normal;font-size:11.5px;">Lv.${st.level || 1}</em> ${st.comebackRuns > 0 ? `<em style="color:#ff74b8;font-style:normal;font-size:11px;">복귀 ${st.comebackRuns}판!</em>` : ''}</strong>
              <small>${idol.skillName}: ${idol.skillDesc}</small>
            </div>
            <button class="btn-mini" data-toggle-idol="${id}" ${id === 'chusi' || full ? 'disabled' : ''}>
              ${id === 'chusi' ? '리더' : selected ? '편성중' : full ? '4/4' : '편성'}
            </button>
          </article>
        `;
      }).join('')}
    `;
  } else if (tab === 'growth') {
    const equipped = save.equippedGoods || [];
    const unlockedGoods = GOODS_COLLECTION.filter(g => save.foundGoods.includes(g.id));
    const slotHtml = [0, 1, 2].map(i => {
      const gid = equipped[i];
      const g = gid ? GOODS_COLLECTION.find(x => x.id === gid) : null;
      return g
        ? `<div class="equip-slot-pill filled">📸 ${esc(g.name.slice(0, 8))}<br><span style="color:var(--chusi);font-size:9.5px;">${esc(g.equipLabel)}</span></div>`
        : `<div class="equip-slot-pill">슬롯 ${i + 1}<br>비어있음</div>`;
    }).join('');

    bodyHtml = `
      <h3 style="margin:2px 0 0;font-size:13.5px;color:var(--chusi);">🎒 체키·굿즈 장비 슬롯 (${equipped.length} / 3)</h3>
      <div class="equip-slot-row">${slotHtml}</div>
      ${unlockedGoods.map(g => {
        const isEq = equipped.includes(g.id);
        return `
          <article class="list-card ${isEq ? 'selected' : ''}" style="padding:9px 11px;">
            <div class="card-info">
              <span class="chip-tag" style="background:${g.color}">${esc(g.equipLabel)}</span>
              <strong>${esc(g.name)}</strong>
            </div>
            <button class="btn-mini" data-equip-good="${g.id}" style="${isEq ? 'background:#4de1d6' : ''}">${isEq ? '장착중 ✓' : '장착'}</button>
          </article>
        `;
      }).join('')}

      <h3 style="margin:8px 0 0;font-size:13.5px;color:var(--luna);">⭐ 아이돌 레벨업 육성 (보유 ${save.starPoints || 0} SP)</h3>
      <p class="modal-intro">Lv.1 → Lv.${IDOL_LEVEL_MAX} MAX까지 영구 강화! 레벨당 화력 +12% · 점수 +8%, Lv.3/5에 고유 스킬 각성!</p>
      ${activeMembers.map(id => {
        const idol = IDOLS[id];
        const st = save.memberStates[id];
        const lv = st.level || 1;
        const cost = idolLevelUpCost(lv);
        const canUp = cost !== null && (save.starPoints || 0) >= cost;
        const perk = id === 'chusi'
          ? 'Lv.3 승부욕 +12% · Lv.5 최대 3회 부활!'
          : ['sora', 'reina', 'scarlet'].includes(id)
            ? 'Lv.3 관통 +1 · Lv.5 보스 화력 대폭 상승!'
            : ['luna', 'miyu', 'noa', 'karin'].includes(id)
              ? 'Lv.3 실드/힐 쿨타임 -25% 단축!'
              : 'Lv.3·5 전 스탯 초각성!';
        return `
          <article class="list-card">
            <div class="card-thumb"><img src="${idol.sprite}" alt="${idol.name}"></div>
            <div class="card-info">
              <span class="chip-tag" style="background:${idol.color}">Lv.${lv} / ${IDOL_LEVEL_MAX}</span>
              <strong>${idol.name} · 화력 +${(lv - 1) * 12}%</strong>
              <small>${perk}</small>
            </div>
            <button class="btn-mini" data-levelup-idol="${id}" ${cost === null ? 'disabled style="opacity:0.5"' : canUp ? '' : 'style="opacity:0.45"'}>
              ${cost === null ? 'MAX' : `⭐${cost}`}
            </button>
          </article>
        `;
      }).join('')}
    `;
  } else if (tab === 'scout') {
    bodyHtml = `
      <p class="modal-intro">스카우트 티켓(🎫)으로 신규 2기생·이적생을 영입하거나 졸업·이적·방출 멤버를 다시 부르세요! (라이벌 팀 6인은 보스전 승리 후 영입 가능!)</p>
      ${recruitPool.length ? recruitPool.map(id => {
        const idol = IDOLS[id];
        const st = save.memberStates[id];
        const aff = AFFINITIES[idol.affinity];
        const tr = TRAITS[idol.trait];
        const cost = recruitCostFor(save, id);
        const canBuy = save.scoutTickets >= cost;
        const btnLabel = st.status === 'graduated' ? `앙코르 🎫${cost}` : st.status === 'transferred' ? `재이적 🎫${cost}` : st.status === 'released' ? `재데뷔 🎫${cost}` : idol.recruitType === 'transfer' ? `이적 🎫${cost}` : `영입 🎫${cost}`;
        return `
          <article class="list-card">
            <div class="card-thumb"><img src="${idol.sprite}" alt="${idol.name}"></div>
            <div class="card-info">
              <span class="chip-tag" style="background:${aff.color}">${aff.icon}${aff.name}</span>
              <span class="chip-tag" style="background:#e2e8f0">${tr.icon}${tr.name}</span>
              <strong>${idol.name} · ${idol.origin}</strong>
              <small>${idol.skillName}: ${idol.skillDesc}</small>
            </div>
            <button class="btn-mini" data-recruit-idol="${id}" ${canBuy ? '' : 'style="opacity:0.45"'}>${btnLabel}</button>
          </article>
        `;
      }).join('') : '<p class="modal-intro">일반 스카우트 멤버가 모두 합류했어요! ⚔️ 라이벌 탭에서 3대 라이벌 팀 멤버들을 영입해 보세요!</p>'}
    `;
  } else if (tab === 'rivals') {
    bodyHtml = `
      <p class="modal-intro">스토리 보스전(CH.6, 8, 10, 12, 14, 15, 17~20)이나 무한 투어 3웨이브마다 라이벌 팀과 격돌합니다! 승리하면 흔들린 멤버를 <b>영입 / 쿨한 배웅(호감도↑) / 팬 흡수</b>할 수 있어요.</p>
      ${RIVAL_TEAM_IDS.map(tid => {
        const team = RIVAL_TEAMS[tid];
        const rt = save.rivalTeams[tid];
        const aff = AFFINITIES[team.affinity];
        const members = rt?.members || [];
        return `
          <section class="rival-team-card" style="border-color:${team.color}">
            <div class="regime-top">
              <strong style="color:${team.color}">⚔️ ${team.name} (${aff.icon}${aff.name})</strong>
              <small style="color:var(--text-dim);font-weight:800;">전적 ${rt?.lossesAgainstUs || 0}승 ${rt?.winsAgainstUs || 0}패</small>
            </div>
            <small style="color:var(--text-dim);font-size:11.5px;">${team.desc}</small>
            <div class="rival-roster-row">
              ${members.length ? members.map(mid => {
                const m = IDOLS[mid];
                const st = save.memberStates[mid];
                return `<span class="rival-member-pill"><img src="${m.sprite}" alt="${m.name}"><span>${m.name} · ♥${st?.goodwill || 0}</span></span>`;
              }).join('') : '<span class="synergy-chip">✨ 전원 말랑☆스타즈 영입 완료!</span>'}
            </div>
          </section>
        `;
      }).join('')}
    `;
  } else {
    bodyHtml = `
      <p class="modal-intro">
        <b>🌙 휴지</b>: 복귀 시 3판 +25% 버프 · <b>🎓 졸업</b>: 영구 +8% 레거시<br>
        <b>✈️ 이적</b>: 이적료 환급 · <b>📢 방출</b>: 전액 환급 + 다음 판 피버 50%
      </p>
      ${managedMembers.length ? managedMembers.map(id => {
        const idol = IDOLS[id];
        const st = save.memberStates[id];
        const meta = MEMBER_STATUS_META[st.status];
        const tr = TRAITS[idol.trait];
        return `
          <article class="list-card lifecycle-card">
            <div class="lifecycle-head">
              <div class="card-thumb"><img src="${idol.sprite}" alt="${idol.name}"></div>
              <div class="card-info">
                <span class="chip-tag" style="background:${meta.color}">${meta.icon} ${meta.label}</span>
                <span class="chip-tag" style="background:#e2e8f0">${tr.icon} ${tr.name}</span>
                <strong>${idol.name} · 출전 ${st.appearances || 0}회 ${st.graduatedOnce ? '🎓' : ''}</strong>
                <small>${tr.desc}</small>
              </div>
            </div>
            <div class="lifecycle-actions">
              ${st.status === 'hiatus'
                ? `<button class="btn-life resume" data-life="resume:${id}" type="button">✨ 활동 재개 (+25%)</button>`
                : `<button class="btn-life hiatus" data-life="hiatus:${id}" type="button">🌙 휴지</button>`}
              <button class="btn-life graduate" data-life="graduate:${id}" type="button">🎓 졸업</button>
              <button class="btn-life transfer" data-life="transfer:${id}" type="button">✈️ 이적</button>
              <button class="btn-life release" data-life="release:${id}" type="button">📢 방출</button>
            </div>
          </article>
        `;
      }).join('') : '<p class="modal-intro">현재 운영할 동료가 없어요. 영입·이적 탭이나 라이벌 보스전에서 새 멤버를 데려오세요!</p>'}
      <h3 style="margin:6px 0 0;font-size:13.5px;">📜 말랑☆스타즈 체제 연표</h3>
      ${save.regimeHistory.length ? save.regimeHistory.slice(0, 12).map(h => `
        <div class="quest-card">
          <div class="quest-top"><span style="color:var(--chusi)">[${esc(h.badge)}]</span><small style="color:var(--text-dim)">${esc(h.date)}</small></div>
          <small style="color:#f3ebff;font-size:11.5px;">${esc(h.text)}</small>
        </div>
      `).join('') : '<p class="modal-intro">신체제 영입·이적·졸업·보스전 기록이 연표로 쌓입니다.</p>'}
    `;
  }

  openModal('NEW REGIME & DIPLOMACY', '신체제 · 덱 & 라이벌 외교', summaryHtml + bodyHtml);

  $('modal-body').querySelectorAll('[data-rtab]').forEach(btn => {
    btn.addEventListener('click', () => openSquadModal(btn.dataset.rtab));
  });
  $('modal-body').querySelectorAll('[data-toggle-idol]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.toggleIdol;
      if (id === 'chusi') return;
      if (save.selectedSquad.includes(id)) save.selectedSquad = save.selectedSquad.filter(x => x !== id);
      else if (save.selectedSquad.length < 4) save.selectedSquad.push(id);
      persist();
      updateHome();
      openSquadModal('deck');
    });
  });
  $('modal-body').querySelectorAll('[data-levelup-idol]').forEach(btn => {
    btn.addEventListener('click', () => {
      const res = levelUpIdol(save, btn.dataset.levelupIdol);
      if (!res.ok) { toast(res.reason); return; }
      if (save.settings.sound) audio?.cue('skill');
      addNews('⭐ 아이돌 육성 각성!', res.message);
      persist();
      updateHome();
      toast(res.message);
      openSquadModal('growth');
    });
  });
  $('modal-body').querySelectorAll('[data-equip-good]').forEach(btn => {
    btn.addEventListener('click', () => {
      const res = toggleEquipGood(save, btn.dataset.equipGood);
      if (!res.ok) { toast(res.reason); return; }
      if (save.settings.sound) audio?.cue('kingblade');
      persist();
      updateHome();
      toast(res.message);
      openSquadModal('growth');
    });
  });
  $('modal-body').querySelectorAll('[data-recruit-idol]').forEach(btn => {
    btn.addEventListener('click', () => {
      const res = recruitMember(save, btn.dataset.recruitIdol);
      if (!res.ok) { toast(res.reason); return; }
      if (save.settings.sound) audio?.cue('join');
      addNews(`신체제 ${res.verb}!`, res.message);
      persist();
      updateHome();
      toast(res.message);
      openSquadModal('deck');
    });
  });
  $('modal-body').querySelectorAll('[data-life]').forEach(btn => {
    btn.addEventListener('click', () => {
      const [action, id] = btn.dataset.life.split(':');
      let res = { ok: false, reason: '' };
      if (action === 'hiatus') res = setMemberHiatus(save, id);
      else if (action === 'resume') res = resumeFromHiatus(save, id);
      else if (action === 'graduate') res = graduateMember(save, id);
      else if (action === 'transfer') res = transferOutMember(save, id);
      else if (action === 'release') res = releaseMember(save, id);
      if (!res.ok) { toast(res.reason); return; }
      if (save.settings.sound) audio?.cue(action === 'graduate' ? 'clear' : action === 'resume' ? 'join' : 'cheki');
      addNews('말랑☆스타즈 운영 공지', res.message);
      persist();
      updateHome();
      toast(res.message);
      openSquadModal('life');
    });
  });
}

// 30-Chapter 6-Act Story Selector (ACT 5~6: Season 2 VIP Neka Rivalry War!)
function openChaptersModal(act = chapterAct) {
  chapterAct = act;
  const maxAct14Unlocked = Math.min(19, save.clearedChapters.filter(i => i < 20).length);
  const maxAct56Cleared = save.clearedChapters.filter(i => i >= 20).reduce((m, i) => Math.max(m, i), 19);
  const maxAct56Unlocked = Math.min(CHAPTERS.length - 1, Math.max(20, maxAct56Cleared + 1));
  const actList = CHAPTERS.filter(ch => ch.act === act);
  const actTitles = {
    1: 'ACT 1 (1~5) · 홍대 지하 2층 → 단독 만석',
    2: 'ACT 2 (6~10) · 네온☆블레이드 격돌!',
    3: 'ACT 3 (11~15) · 크림슨♥하츠 록 전쟁!',
    4: 'ACT 4 (16~20) · 이클립스✦문 최종 왕좌전!',
    5: 'ACT 5 (21~25) · 👑 전설의 오타 「네카」 탐색전!',
    6: 'ACT 6 (26~30) · 👑 네카 마음 4팀 총력 쟁탈전!'
  };

  const nekaHeart = Math.max(0, Math.min(100, save.nekaHeart ?? 50));
  const nekaStatusLabel = nekaHeart >= 85
    ? '💛 말랑☆스타즈 열렬 오시 상태!'
    : nekaHeart >= 55
      ? '✨ 말랑☆스타즈 쪽으로 기우는 중!'
      : nekaHeart >= 40
        ? '⚖️ 4팀 팽팽한 저울질 중…'
        : '🚨 라이벌 팀 쪽으로 흔들리는 위기!';

  const nekaCardHtml = act >= 5 ? `
    <section class="neka-tracker-card">
      <div class="regime-top">
        <strong style="color:#ffdf4d;">👑 VIP 키 오타 「네카」 실시간 행방</strong>
        <span class="ticket-pill">마음 ${nekaHeart}%</span>
      </div>
      <small style="color:#fff;font-weight:800;font-size:12px;">📍 목격 위치: ${esc(save.nekaLocation || '홍대 라이브 골목 · 좌측 2열')}</small>
      <div class="neka-heart-bar"><i style="width:${nekaHeart}%"></i></div>
      <small style="color:var(--text-dim);font-size:11px;">${nekaStatusLabel} · 무대 확보 ${save.nekaWins || 0}회 / 뺏김 ${save.nekaStolen || 0}회</small>
    </section>
  ` : '';

  const html = `
    <div class="tab-bar tab-bar-6">
      <button class="tab-btn ${act === 1 ? 'active' : ''}" data-act="1">ACT 1</button>
      <button class="tab-btn ${act === 2 ? 'active' : ''}" data-act="2">ACT 2</button>
      <button class="tab-btn ${act === 3 ? 'active' : ''}" data-act="3">ACT 3</button>
      <button class="tab-btn ${act === 4 ? 'active' : ''}" data-act="4">ACT 4</button>
      <button class="tab-btn ${act === 5 ? 'active' : ''}" data-act="5">👑 ACT 5</button>
      <button class="tab-btn ${act === 6 ? 'active' : ''}" data-act="6">👑 ACT 6</button>
    </div>
    ${nekaCardHtml}
    <p class="modal-intro"><b>${actTitles[act]}</b> · 총 ${save.clearedChapters.length} / ${CHAPTERS.length} 클리어</p>
    ${actList.map(ch => {
      const idx = ch.number - 1;
      const unlocked = idx >= 20 ? idx <= maxAct56Unlocked : idx <= maxAct14Unlocked;
      const cleared = save.clearedChapters.includes(idx);
      const rTeam = ch.boss?.rivalTeamId ? RIVAL_TEAMS[ch.boss.rivalTeamId] : null;
      const rAff = rTeam ? AFFINITIES[rTeam.affinity] : null;
      return `
        <article class="list-card ${unlocked ? '' : 'locked'}">
          <div class="card-thumb" style="border:2px solid ${ch.theme.accent};font-size:13px;font-weight:900;">CH.${ch.number}</div>
          <div class="card-info">
            <span class="chip-tag" style="background:${ch.theme.accent}">${cleared ? 'CLEAR ✓' : unlocked ? (idx === 20 ? '시즌2 개막!' : '도전 가능') : '잠금'}</span>
            ${rTeam ? `<span class="chip-tag" style="background:${rTeam.color}">⚔️ ${rTeam.name} (${rAff.icon}${rAff.name})</span>` : ''}
            ${ch.nekaSpot ? `<span class="chip-tag" style="background:#ffdf4d">📍 ${esc(ch.nekaSpot.zone)}</span>` : ''}
            <strong>${ch.title}</strong>
            <small>${ch.subtitle}</small>
          </div>
          ${unlocked ? `<button class="btn-mini" data-play-ch="${idx}">출격</button>` : ''}
        </article>
      `;
    }).join('')}
  `;
  openModal('30-CHAPTER STORY', '스토리 챕터 선택 (1~30)', html);
  $('modal-body').querySelectorAll('[data-act]').forEach(btn => {
    btn.addEventListener('click', () => openChaptersModal(Number(btn.dataset.act)));
  });
  $('modal-body').querySelectorAll('[data-play-ch]').forEach(btn => {
    btn.addEventListener('click', () => launchStoryChapter(Number(btn.dataset.playCh), true));
  });
}

function openAlbumModal(tab = albumTab) {
  albumTab = tab;
  let content = '';
  if (tab === 'idols') {
    content = IDOL_IDS.map(id => {
      const m = IDOLS[id];
      const st = save.memberStates[id];
      const aff = AFFINITIES[m.affinity];
      const tr = TRAITS[m.trait];
      const known = st && st.status !== 'locked';
      const meta = MEMBER_STATUS_META[st?.status || 'locked'];
      return `
        <article class="list-card ${known ? '' : 'locked'}">
          <div class="card-thumb"><img src="${m.sprite}" alt="${m.name}"></div>
          <div class="card-info">
            <span class="chip-tag" style="background:${aff.color}">${aff.icon}${aff.name}</span>
            <span class="chip-tag" style="background:${meta.color}">${meta.label}</span>
            <strong>${m.name} (${m.en}) · ${tr.icon}${tr.name}</strong>
            <small>${known ? `${m.profile}<br><em>"${m.quote}"</em>` : `${m.origin} · 신체제·덱에서 영입 시 해금`}</small>
          </div>
        </article>
      `;
    }).join('');
  } else if (tab === 'otaku') {
    content = OTAKU_IDS.map(id => {
      const o = OTAKU_TYPES[id];
      const aff = AFFINITIES[o.affinity];
      const found = save.foundOtaku.includes(id);
      const thumbHtml = found && o.sprite
        ? `<img src="${o.sprite}" alt="${o.name}">`
        : (found ? (id === 'neka' ? '👑' : '🔦') : '❓');
      return `
        <article class="list-card ${found ? '' : 'locked'}">
          <div class="card-thumb" style="border:2px solid ${o.color}">${thumbHtml}</div>
          <div class="card-info">
            <span class="chip-tag" style="background:${o.color}">${o.badge}</span>
            <span class="chip-tag" style="background:${aff.color}">${aff.icon}${aff.name}</span>
            <strong>${found ? o.name : '미발견 오타'}</strong>
            <small>${found ? o.desc : '라이브 현장에서 만나면 도감에 기록돼요!'}</small>
          </div>
        </article>
      `;
    }).join('');
  } else if (tab === 'items') {
    content = ITEM_IDS.map(id => {
      const it = ITEM_TYPES[id];
      return `
        <article class="list-card">
          <div class="card-thumb" style="border:2px solid ${it.color}">✨</div>
          <div class="card-info">
            <span class="chip-tag" style="background:${it.color}">${it.sound}</span>
            <strong>${it.name}</strong>
            <small>${it.desc}</small>
          </div>
          <button class="btn-mini" data-hear-item="${id}">소리</button>
        </article>
      `;
    }).join('');
  } else {
    content = GOODS_COLLECTION.map(g => {
      const found = save.foundGoods.includes(g.id);
      return `
        <article class="list-card ${found ? '' : 'locked'}">
          <div class="card-thumb" style="border:2px solid ${g.color}">${found ? '📸' : '🔒'}</div>
          <div class="card-info">
            <span class="chip-tag" style="background:${g.color}">${g.tag}</span>
            <strong>${found ? g.name : '아직 미획득 체키/굿즈'}</strong>
            <small>${found ? g.desc : '20챕터 스토리·라이벌 보스전·무한 투어에서 모아보세요!'}</small>
          </div>
        </article>
      `;
    }).join('');
  }

  const html = `
    <div class="tab-bar">
      <button class="tab-btn ${tab === 'idols' ? 'active' : ''}" data-tab="idols">멤버 (${IDOL_IDS.length})</button>
      <button class="tab-btn ${tab === 'otaku' ? 'active' : ''}" data-tab="otaku">오타 (${save.foundOtaku.length}/${OTAKU_IDS.length})</button>
      <button class="tab-btn ${tab === 'items' ? 'active' : ''}" data-tab="items">아이템</button>
      <button class="tab-btn ${tab === 'goods' ? 'active' : ''}" data-tab="goods">체키 (${save.foundGoods.length}/${GOODS_COLLECTION.length})</button>
    </div>
    ${content}
  `;
  openModal('COLLECTION', '지하돌 도감 & 체키 앨범', html);

  $('modal-body').querySelectorAll('[data-tab]').forEach(btn => {
    btn.addEventListener('click', () => openAlbumModal(btn.dataset.tab));
  });
  $('modal-body').querySelectorAll('[data-hear-item]').forEach(btn => {
    btn.addEventListener('click', async () => {
      await audio?.unlock();
      audio?.setMuted(false);
      const id = btn.dataset.hearItem;
      const map = { kingblade: 'kingblade', uo: 'uo', cheki: 'cheki', flyer: 'perfect', mic: 'shield', honey: 'heal' };
      audio?.cue(map[id] || 'convert');
      toast(`${ITEM_TYPES[id].name} · ${ITEM_TYPES[id].sound}`);
    });
  });
}

function openArchiveModal() {
  const f = dailyFortune();
  const quests = dailyQuests();
  save.unread = 0;
  persist();
  updateNewsBadge();

  const html = `
    <section class="fortune-box">
      <small>${f.dateKey} · ${f.weekdayName} · 행운 지수 ${f.luck}</small>
      <h3>${f.title} (${f.luckyColorName})</h3>
      <p>${f.description}</p>
      <p style="margin-top:6px;color:#4de1d6;font-weight:800;">오늘의 투어: ${f.weekdayTheme.name} — ${f.weekdayTheme.bonusText}</p>
    </section>

    <h3 style="margin:4px 0 0;font-size:14px;">오늘의 작은 도전 (자동 누적 &amp; 자동 보상)</h3>
    ${quests.map((q, idx) => `
      <div class="quest-card">
        <div class="quest-top">
          <span>${save.daily.claimed.includes(idx) ? '✅ ' : ''}${q.title}</span>
          <span>${Math.min(q.value, q.target)} / ${q.target}</span>
        </div>
        <small style="color:var(--text-dim);font-size:11.5px;">${q.detail} · +500점</small>
        <div class="quest-bar"><i style="width:${Math.min(100, (q.value / q.target) * 100)}%"></i></div>
      </div>
    `).join('')}

    <h3 style="margin:4px 0 0;font-size:14px;">차곡차곡 쌓인 새소식</h3>
    ${save.news.length ? save.news.slice(0, 14).map(n => `
      <div class="quest-card">
        <div class="quest-top"><span>${esc(n.title)}</span><small style="color:var(--text-dim)">${esc(n.date)}</small></div>
        <small style="color:var(--text-dim);font-size:11.5px;">${esc(n.detail)}</small>
      </div>
    `).join('') : '<p class="modal-intro">라이브 중 새로운 발견과 대반 외교 소식이 여기에 쌓여요.</p>'}
  `;
  openModal('ARCHIVE', '오늘의 운세 & 모아보기', html);
}

function openWorldTrackModal(mountSeason = null) {
  const activeMount = mountSeason === 'christmas' || mountSeason === 'newyear'
    ? mountSeason
    : (selectedWorldMount || (activeSeasonId() === 'newyear' ? 'newyear' : 'christmas'));
  selectedWorldMount = activeMount;
  const sCfg = SEASON_CONFIGS[activeMount];
  const recs = save.worldTrackRecords || {};
  const wonCount = WORLD_TRACK_IDS.filter(id => recs[id]?.bestRank === 1).length;

  const html = `
    <div class="quest-card" style="border:1.5px solid rgba(77,225,214,0.5);">
      <div class="quest-top">
        <span>🌍 월드 투어 3D 썰매 그랑프리</span>
        <span style="color:var(--chusi)">🏆 1위 제패 ${wonCount} / ${WORLD_TRACKS.length}</span>
      </div>
      <small style="color:var(--text-dim);font-size:11px;display:block;margin-top:3px;">
        6대 세계 도시 트랙을 모두 1위로 제패하면 <b>🌍 월드 그랑프리 트로피(점수+25% · 피버+25%) + 🎫2장</b> 획득!
      </small>
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
      <button class="tab-btn ${activeMount === 'christmas' ? 'active' : ''}" id="wt-mount-xmas" type="button" style="padding:9px 6px;">
        🦌 루돌프 썰매 (크리스마스)
      </button>
      <button class="tab-btn ${activeMount === 'newyear' ? 'active' : ''}" id="wt-mount-ny" type="button" style="padding:9px 6px;">
        🌅 해돋이 썰매 (신년)
      </button>
    </div>

    ${WORLD_TRACKS.map(tr => {
      const rec = recs[tr.id];
      const stars = '★'.repeat(tr.stars) + '☆'.repeat(5 - tr.stars);
      const medal = rec?.bestRank === 1 ? '🏆 1위 제패' : rec?.clears ? '🥈 완주' : '미도전';
      const medalCol = rec?.bestRank === 1 ? '#ffd83b' : rec?.clears ? '#4de1d6' : '#64748b';
      const rival = IDOLS[tr.rivalIdolId];
      return `
        <article class="season-card" style="border-color:${tr.accent}88;background:linear-gradient(135deg,${tr.palette.skyTop}dd,${tr.palette.skyMid}aa);">
          <div class="house-dir-top">
            <div style="min-width:0;">
              <span class="chip-tag" style="background:${medalCol}">${medal}</span>
              <span class="chip-tag" style="background:${tr.accent}">${stars}</span>
              <span class="chip-tag" style="background:#e2e8f0">🏂 점프 ${tr.megaJumps.length}곳</span>
              <strong style="display:block;font-size:14.5px;margin-top:4px;color:#fff;">${tr.flag} ${esc(tr.name)}</strong>
              <small style="display:block;color:#e2d8ff;font-size:11px;margin-top:2px;">🏛️ ${esc(tr.landmark)} · ${tr.courseLength.toLocaleString('ko-KR')}m · ⭐+${tr.rewardSp} SP</small>
              <small style="display:block;color:var(--text-dim);font-size:11px;margin-top:2px;">${esc(tr.desc)}</small>
            </div>
            <div style="display:flex;flex-direction:column;align-items:center;gap:4px;flex-shrink:0;">
              ${rival ? `<img src="${rival.sprite}" alt="${esc(tr.rivalName)}" style="width:42px;height:42px;object-fit:contain;">` : ''}
              <small style="font-size:10px;color:#ffe875;font-weight:800;">vs ${esc(tr.rivalName)}</small>
              <button class="btn-mini" data-wt-play="${tr.id}" style="background:${tr.accent};">출발 🛷</button>
            </div>
          </div>
          ${rec?.bestTime ? `<small style="color:#ffe875;font-weight:800;font-size:11px;">⏱️ 최고 완주 기록: ${rec.bestTime}초 (${rec.clears}회 완주)</small>` : ''}
        </article>
      `;
    }).join('')}
  `;

  openModal('WORLD TOUR 3D RACING', `${sCfg.specialStage.mountName} · 6대 세계 도시`, html);
  $('wt-mount-xmas')?.addEventListener('click', () => openWorldTrackModal('christmas'));
  $('wt-mount-ny')?.addEventListener('click', () => openWorldTrackModal('newyear'));
  $('modal-body').querySelectorAll('[data-wt-play]').forEach(btn => {
    btn.addEventListener('click', () => launchSeasonalStage(activeMount, true, btn.dataset.wtPlay));
  });
}

function openSeasonHubModal() {
  const curSetting = save.settings?.seasonTheme || 'auto';
  const curActive = activeSeasonId();
  const hint = getSeasonScheduleHint(new Date());
  const xmas = SEASON_CONFIGS.christmas;
  const ny = SEASON_CONFIGS.newyear;

  const html = `
    <div class="quest-card" style="border:1.5px solid rgba(255,216,59,0.5);">
      <div class="quest-top">
        <span>🗓️ 한국시간(KST) 시즌 자동 전환</span>
        <span style="color:var(--chusi)">${esc(getSeasonConfig(curActive).label)} 적용중</span>
      </div>
      <small style="color:#f5eeff;font-size:11.5px;display:block;margin-top:4px;line-height:1.45;">
        ${esc(hint)}<br>
        • <b>~ 12월 26일(KST)</b>: 🎄 크리스마스 산타 스킨 &amp; 눈꽃 테마 자동 적용<br>
        • <b>12월 27일(KST) ~</b>: 🌅 신년 한복 스킨 &amp; 황금 일출 테마 자동 전환
      </small>
    </div>

    <section class="season-card" style="border-color:rgba(255,75,110,0.65);background:linear-gradient(135deg,rgba(214,40,72,0.16),rgba(29,138,86,0.14));">
      <div class="season-card-head">
        <img src="${xmas.rideSkin}" alt="루돌프 썰매 산타 츄시">
        <div>
          <span class="chip-tag" style="background:#ff4b6e">🎄 ~12/26 KST 특집</span>
          <strong style="display:block;font-size:14px;margin-top:3px;">${xmas.specialStage.title}</strong>
          <small style="color:var(--text-dim);font-size:11px;display:block;margin-top:2px;">${xmas.specialStage.mountPerk}</small>
        </div>
      </div>
      <button class="btn btn-season" id="hub-play-xmas" type="button" style="justify-content:center;padding:10px;">
        <span class="btn-main">🦌 루돌프 썰매 특별 스테이지 출격! (${save.seasonalClears?.christmas || 0}회 완주)</span>
      </button>
    </section>

    <section class="season-card" style="border-color:rgba(255,216,59,0.7);background:linear-gradient(135deg,rgba(201,24,74,0.18),rgba(255,152,43,0.16));">
      <div class="season-card-head">
        <img src="${ny.rideSkin}" alt="해돋이 구름 썰매 한복 츄시">
        <div>
          <span class="chip-tag" style="background:#ffd83b">🌅 12/27~ KST 특집</span>
          <strong style="display:block;font-size:14px;margin-top:3px;">${ny.specialStage.title}</strong>
          <small style="color:var(--text-dim);font-size:11px;display:block;margin-top:2px;">${ny.specialStage.mountPerk}</small>
        </div>
      </div>
      <button class="btn btn-primary" id="hub-play-ny" type="button" style="padding:10px;background:linear-gradient(135deg,#c9184a,#ff7b3b,#ffd83b);color:#fff;">
        <span class="btn-main" style="color:#fff;text-shadow:0 1px 4px rgba(0,0,0,0.6);">🌅 신년 해돋이 썰매 특별 스테이지 출격! (${save.seasonalClears?.newyear || 0}회 완주)</span>
      </button>
    </section>

    <label class="setting-row">
      <div>
        <strong>🎨 홈 테마 &amp; 츄시 스킨 선택</strong>
        <small>자동(한국시간 기준) 또는 원하는 특집 스킨 미리보기</small>
      </div>
      <select class="house-assign-select" id="hub-season-select">
        <option value="auto" ${curSetting === 'auto' ? 'selected' : ''}>🗓️ 자동 (KST)</option>
        <option value="christmas" ${curSetting === 'christmas' ? 'selected' : ''}>🎄 크리스마스</option>
        <option value="newyear" ${curSetting === 'newyear' ? 'selected' : ''}>🌅 신년 특집</option>
        <option value="default" ${curSetting === 'default' ? 'selected' : ''}>✨ 기본</option>
      </select>
    </label>
  `;

  openModal('SEASONAL SPECIAL', '🎄 크리스마스 & 🌅 신년 특집', html);
  $('hub-play-xmas')?.addEventListener('click', () => openWorldTrackModal('christmas'));
  $('hub-play-ny')?.addEventListener('click', () => openWorldTrackModal('newyear'));
  $('hub-season-select')?.addEventListener('change', e => {
    save.settings.seasonTheme = e.target.value;
    persist();
    updateHome();
    toast(`🎨 시즌 테마 변경: ${getSeasonConfig(activeSeasonId()).label}`);
    openSeasonHubModal();
  });
}

function openSettingsModal() {
  const curSeasonPref = save.settings?.seasonTheme || 'auto';
  const html = `
    <label class="setting-row">
      <span><strong>🎨 시즌 스킨 &amp; 테마 (한국시간 KST)</strong><small>${esc(getSeasonScheduleHint(new Date()))}</small></span>
      <select class="house-assign-select" id="set-season">
        <option value="auto" ${curSeasonPref === 'auto' ? 'selected' : ''}>🗓️ 자동 (KST)</option>
        <option value="christmas" ${curSeasonPref === 'christmas' ? 'selected' : ''}>🎄 크리스마스</option>
        <option value="newyear" ${curSeasonPref === 'newyear' ? 'selected' : ''}>🌅 신년 특집</option>
        <option value="default" ${curSeasonPref === 'default' ? 'selected' : ''}>✨ 기본</option>
      </select>
    </label>
    <label class="setting-row">
      <span><strong>현장 ASMR 효과음</strong><small>킹블 딸깍, UO 빠직, 체키 찰칵 사운드</small></span>
      <input type="checkbox" id="set-sound" ${save.settings.sound ? 'checked' : ''}>
    </label>
    <label class="setting-row">
      <span><strong>라이브 신스 비트 (BGM)</strong><small>피버·콜 체인에 맞춰 템포가 빨라져요</small></span>
      <input type="checkbox" id="set-bgm" ${save.settings.bgm ? 'checked' : ''}>
    </label>
    <label class="volume-row">
      <span>소리 크기 <strong id="vol-out">${Math.round(save.settings.volume * 100)}%</strong></span>
      <input type="range" id="set-vol" min="0" max="100" value="${Math.round(save.settings.volume * 100)}">
    </label>
    <label class="setting-row">
      <span><strong>손맛 진동</strong><small>모바일 기기에서 UO·체키 반응 진동</small></span>
      <input type="checkbox" id="set-haptics" ${save.settings.haptics ? 'checked' : ''}>
    </label>
    <div class="quest-card">
      <strong style="font-size:13px;">상성 · 라이벌 보스전 가이드</strong>
      <small style="display:block;color:var(--text-dim);margin-top:4px;line-height:1.5;">
        • <b>속성 상성</b>: ☀해피 &gt; 🌙몽환 &gt; 🔥열정 &gt; ❄쿨 &gt; ☀해피 (✨팝 만능).<br>
        • <b>라이벌 보스전 승리 시</b>: 흔들린 상대 멤버에게 <b>영입 제의</b>(수락/거절) 또는 <b>쿨하게 배웅</b>(호감도 대폭 UP!)·<b>오시헨 흡수</b>를 선택하세요!<br>
        • <b>보스전 패배 시</b>: 오타 일부가 오시헨되고, 의리파가 아닌 동료가 라이벌 팀으로 이적할 수 있습니다(다시 이기면 탈환 가능!).<br>
        • <b>👑 VIP 오타 「네카」 (CH.21~30)</b>: 객석 좌·중·우 구역을 이동하는 핵심 오타! 위치를 포착해 먼저 입덕시키면 점유율 +18% &amp; 체키 ×2, 라이벌에게 유혹당해 뺏기면 점유율 -18%!
      </small>
    </div>
    <button class="btn btn-secondary" id="set-force-refresh" type="button" style="padding:10px 12px;font-size:12.5px;">
      🔄 최신 버전 새로고침 (저장 기록 100% 유지 · v${esc(document.documentElement.dataset.appVersion || '3.4.0')})
    </button>
  `;
  openModal('SETTINGS', '라이브 설정 & 가이드', html);

  $('set-sound').addEventListener('change', e => { save.settings.sound = e.target.checked; syncAudioSettings(); persist(); });
  $('set-season')?.addEventListener('change', e => {
    save.settings.seasonTheme = e.target.value;
    persist();
    updateHome();
    toast(`🎨 시즌 테마 적용: ${getSeasonConfig(activeSeasonId()).label}`);
  });
  $('set-bgm').addEventListener('change', e => { save.settings.bgm = e.target.checked; syncAudioSettings(); persist(); });
  $('set-vol').addEventListener('input', e => {
    save.settings.volume = Number(e.target.value) / 100;
    $('vol-out').textContent = `${e.target.value}%`;
    syncAudioSettings();
    persist();
  });
  $('set-haptics').addEventListener('change', e => { save.settings.haptics = e.target.checked; persist(); });
  $('set-force-refresh').addEventListener('click', () => {
    persist();
    const u = new URL(window.location.href);
    u.searchParams.set('v', String(Date.now()));
    window.location.replace(u.toString());
  });
}

// Input binding (Smooth 2D Relative Drag so finger never blocks Chusi + WASD/Arrow keys!)
const canvas = $('stage-canvas');
function pointerToStageX(clientX) {
  const rect = canvas.getBoundingClientRect();
  return ((clientX - rect.left) / Math.max(1, rect.width)) * STAGE_W;
}
function pointerToStageY(clientY) {
  const rect = canvas.getBoundingClientRect();
  return ((clientY - rect.top) / Math.max(1, rect.height)) * STAGE_H;
}

canvas.addEventListener('pointerdown', e => {
  if (screen !== 'play') return;
  activateAudio(true);
  dragging = true;
  lastPointerX = pointerToStageX(e.clientX);
  lastPointerY = pointerToStageY(e.clientY);
  canvas.setPointerCapture(e.pointerId);
});

canvas.addEventListener('pointermove', e => {
  if (!dragging || screen !== 'play') return;
  const px = pointerToStageX(e.clientX);
  const py = pointerToStageY(e.clientY);
  const dx = px - lastPointerX;
  const dy = py - lastPointerY;
  lastPointerX = px;
  lastPointerY = py;
  engine.nudgePos(dx * 1.12, dy * 1.12);
});

canvas.addEventListener('pointerup', () => { dragging = false; });
canvas.addEventListener('pointercancel', () => { dragging = false; });

window.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (!$('modal-backdrop').hidden) { closeModal(); return; }
    if (screen === 'play') pauseGame();
    else if (screen === 'pause') resumeGame();
    return;
  }
  if (screen === 'story' && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); story.advance(); return; }
  if (screen === 'skill' && ['1', '2', '3'].includes(e.key)) {
    const pick = engine.state.skillChoices[Number(e.key) - 1];
    if (pick) engine.chooseEncoreSkill(pick.id);
    return;
  }
  if (screen === 'cheki' && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); triggerChekiTap(); return; }
  if (screen === 'finisher' && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); engine.tapFinisher(); return; }
  if (screen !== 'play') return;
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') engine.setKeyMove('left', true);
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') engine.setKeyMove('right', true);
  if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); engine.setKeyMove('up', true); }
  if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); engine.setKeyMove('down', true); }
  if (e.key === ' ') { e.preventDefault(); engine.triggerBurst(false); }
});

window.addEventListener('keyup', e => {
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') engine.setKeyMove('left', false);
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') engine.setKeyMove('right', false);
  if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') engine.setKeyMove('up', false);
  if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') engine.setKeyMove('down', false);
});

// UI Button Events (null-safe so stale cached HTML can never halt initialization!)
$('home-season-btn')?.addEventListener('click', openSeasonHubModal);
$('season-play-btn')?.addEventListener('click', () => openWorldTrackModal());
$('story-play-btn')?.addEventListener('click', () => launchStoryChapter(nextStoryChapterIndex(), true));
$('tour-play-btn')?.addEventListener('click', () => launchTour(Boolean(save.tourResume)));
$('rush-play-btn')?.addEventListener('click', launchBossRush);
$('finisher-tap-btn')?.addEventListener('click', () => engine.tapFinisher());
$('home-fortune-btn')?.addEventListener('click', openArchiveModal);
$('nav-house')?.addEventListener('click', () => openHouseModal('my'));
$('nav-squad')?.addEventListener('click', () => openSquadModal(hasAffordableRecruit() ? 'scout' : 'deck'));
$('nav-chapters')?.addEventListener('click', () => openChaptersModal(CHAPTERS[nextStoryChapterIndex()]?.act || 1));
$('nav-album')?.addEventListener('click', () => openAlbumModal('idols'));
$('nav-archive')?.addEventListener('click', openArchiveModal);
$('home-settings-btn')?.addEventListener('click', openSettingsModal);
$('home-relay-btn')?.addEventListener('click', openRelayModal);
$('hud-relay-btn')?.addEventListener('click', () => {
  const res = relay.sendCheer('라이브 파이팅!! 앙코르!! 🔥');
  if (!res.ok) { toast(res.reason); return; }
  if (save.settings.sound) audio?.cue('perfect');
  toast(`📣 동접 ${res.peerCount}명에게 실시간 앙코르 응원 발사!!`);
});
$('home-sound-btn')?.addEventListener('click', () => {
  save.settings.sound = !save.settings.sound;
  syncAudioSettings();
  persist();
  toast(save.settings.sound ? '사운드 ON 🔊' : '음소거 🔇');
});
$('hud-sound-btn')?.addEventListener('click', () => {
  save.settings.sound = !save.settings.sound;
  syncAudioSettings();
  if (save.settings.sound && save.settings.bgm && screen === 'play') audio?.startBgm(false);
  persist();
});
$('hud-pause-btn')?.addEventListener('click', pauseGame);
$('news-btn')?.addEventListener('click', openArchiveModal);
$('burst-btn')?.addEventListener('click', () => {
  if (!engine.triggerBurst(false)) {
    toast(engine.state.sleigh
      ? '점프 공중에서 360° 트릭! 또는 터보 100% 달성 시 발동해요!'
      : '피버 100%가 되면 터뜨릴 수 있어요!');
  }
});

$('cheki-tap-btn')?.addEventListener('click', triggerChekiTap);
$('pause-resume-btn')?.addEventListener('click', resumeGame);
$('pause-restart-btn')?.addEventListener('click', () => {
  if (engine.state.kind === 'story') launchStoryChapter(engine.state.chapterIndex, false);
  else if (engine.state.kind === 'seasonal') launchSeasonalStage(engine.state.seasonId, false, engine.state.sleigh?.trackId || 'seoul');
  else if (engine.state.kind === 'boss_rush') launchBossRush();
  else launchTour(false);
});
$('pause-settings-btn')?.addEventListener('click', openSettingsModal);
$('pause-home-btn')?.addEventListener('click', goHome);
$('pause-finish-btn')?.addEventListener('click', () => {
  const s = engine.state;
  save.tourResume = null;
  persist();
  handleStageFail({
    kind: 'tour', waveIndex: s.waveIndex, score: s.score, fans: s.fans,
    maxCombo: s.maxCombo, chekiCount: s.chekiCount, wavesCleared: s.wavesCleared,
    rivalTeamId: null, activeSquad: [...s.squad]
  });
});

$('result-primary-btn')?.addEventListener('click', () => { if (resultPrimaryAction) resultPrimaryAction(); });
$('result-secondary-btn')?.addEventListener('click', () => { if (resultSecondaryAction) resultSecondaryAction(); });
$('result-home-btn')?.addEventListener('click', goHome);
$('modal-close-btn')?.addEventListener('click', closeModal);
$('modal-backdrop')?.addEventListener('click', e => { if (e.target === $('modal-backdrop')) closeModal(); });

document.addEventListener('visibilitychange', () => {
  if (document.hidden && screen === 'play') pauseGame();
  else if (!document.hidden) checkForNewAppVersion();
});

let lastRelayPush = 0;
// Main 60fps Loop
function loop(now) {
  const dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000));
  lastFrame = now;
  engine.step(dt);
  renderer.render(engine, dt);
  if (screen === 'play') {
    updatePlayHUD();
    if (now - lastRelayPush >= 2200) {
      lastRelayPush = now;
      relay.publishState(getLocalRelayState());
    }
  } else if (screen === 'finisher' && engine.state.finisher) {
    const f = engine.state.finisher;
    const ring = $('finisher-ring');
    const target = $('finisher-target');
    const sc = Math.max(0.55, 2.25 - f.beatProgress * 1.38);
    if (ring) ring.style.transform = `scale(${sc.toFixed(3)})`;
    if (target) target.classList.toggle('is-sweet', Math.abs(f.beatProgress - 0.9) <= 0.18);
  } else if (screen === 'cheki') {
    $('cheki-timer').textContent = `${Math.max(0, engine.state.chekiTimer).toFixed(1)}s`;
  }
  requestAnimationFrame(loop);
}

let isPageUnloading = false;
window.addEventListener('pagehide', () => {
  isPageUnloading = true;
  try { relay.disconnect({ keepDisabled: false, isUnloading: true }); } catch (_) {}
});
window.addEventListener('unhandledrejection', (e) => {
  if (isPageUnloading) {
    e.preventDefault();
  }
});

// Proactive version check (startup + every 60s + visibility resume + Home return) — visible right on Home without opening Settings!
let pendingRemoteVersion = '';
let notifiedRemoteVersion = '';

function applyAppUpdate(targetVer = pendingRemoteVersion) {
  persist();
  const u = new URL(window.location.href);
  u.searchParams.set('v', `${targetVer || 'latest'}_${Date.now()}`);
  window.location.replace(u.toString());
}

$('home-update-btn')?.addEventListener('click', () => applyAppUpdate(pendingRemoteVersion));

async function checkForNewAppVersion() {
  if (!/^https?:$/.test(window.location.protocol)) return;
  const localVer = document.documentElement.dataset.appVersion || '';
  if (!localVer) return;
  try {
    const res = await fetch(`./index.html?_=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return;
    const html = await res.text();
    const match = html.match(/data-app-version="([^"]+)"/);
    const remoteVer = match?.[1];
    const btn = $('home-update-btn');
    const txt = $('home-update-text');
    if (remoteVer && remoteVer !== localVer) {
      pendingRemoteVersion = remoteVer;
      if (btn) btn.hidden = false;
      if (txt) txt.textContent = `🚀 새 버전 v${remoteVer} 출시! 터치해서 업데이트 (저장 유지)`;
      if (notifiedRemoteVersion !== remoteVer && screen !== 'play') {
        notifiedRemoteVersion = remoteVer;
        toast(`🚀 새 버전 v${remoteVer}가 나왔어요! 홈 상단 버튼으로 바로 업데이트!`);
      }
    } else if (btn) {
      btn.hidden = true;
    }
  } catch (_) {}
}

setInterval(() => {
  if (!document.hidden && screen !== 'play') checkForNewAppVersion();
}, 60000);

syncAudioSettings();
updateHome();
setScreen('home');
window.__LIVERUSH_BOOTED = true;
checkForNewAppVersion();
if (save.relay.enabled) {
  relay.connect({
    roomCode: save.relay.roomCode,
    nickname: save.relay.nickname,
    initialState: getLocalRelayState()
  }).then(() => syncMyHouseToRelay()).catch(() => {});
  syncMyHouseToRelay();
} else {
  updateRelayBadges();
}
if (loaded.migratedFromV1) {
  toast(`신체제 & 20챕터 업데이트! 기존 기록 유지 · 🎫 ${loaded.grantedTickets}장 소급 지급!`);
} else if (loaded.migratedToV3) {
  toast('20챕터 & 3대 라이벌 팀 보스전 업데이트 완료! 기존 기록 100% 유지!');
}
requestAnimationFrame(loop);
