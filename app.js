import {
  IDOLS,
  IDOL_IDS,
  OTAKU_TYPES,
  OTAKU_IDS,
  ITEM_TYPES,
  ITEM_IDS,
  GOODS_COLLECTION,
  CHAPTERS
} from './data.js';
import { dailyFortune, localDateKey, makeTourRun } from './journey.js';
import { LiveRushEngine, STAGE_W } from './engine.js';
import { StageRenderer } from './renderer.js';
import { StoryPlayer } from './story.js';

const SAVE_KEY = 'chusi.liverush.v1';
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function defaultSave() {
  return {
    version: 1,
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
    daily: null
  };
}

function loadSave() {
  const base = defaultSave();
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (!raw || raw.version !== 1) return base;
    for (const k of ['sound', 'bgm', 'haptics']) {
      if (typeof raw.settings?.[k] === 'boolean') base.settings[k] = raw.settings[k];
    }
    if (Number.isFinite(raw.settings?.volume)) base.settings.volume = Math.max(0, Math.min(1, raw.settings.volume));
    if (Array.isArray(raw.unlockedIdols)) {
      base.unlockedIdols = [...new Set(['chusi', ...raw.unlockedIdols.filter(id => IDOL_IDS.includes(id))])];
    }
    if (Array.isArray(raw.selectedSquad)) {
      base.selectedSquad = [...new Set(['chusi', ...raw.selectedSquad.filter(id => base.unlockedIdols.includes(id))])].slice(0, 4);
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
    if (raw.daily && raw.daily.date === localDateKey()) {
      base.daily = raw.daily;
    }
  } catch (_) {}
  return base;
}

const save = loadSave();
const audio = window.LiveRushAudio;
const renderer = new StageRenderer($('stage-canvas'));
const engine = new LiveRushEngine(onEngineEvent);
const story = new StoryPlayer($('story-screen'));

let screen = 'home';
let dragging = false;
let dragStartY = 0;
let toastTimer = null;
let lastFrame = performance.now();
let albumTab = 'idols';
let resultPrimaryAction = null;
let resultSecondaryAction = null;

function persist() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch (_) {}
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

function updateNewsBadge() {
  const btn = $('news-btn');
  btn.hidden = save.unread === 0 || screen !== 'play';
  $('news-count').textContent = save.unread > 9 ? '9+' : String(save.unread);
}

function toast(msg) {
  clearTimeout(toastTimer);
  $('toast').textContent = msg;
  $('toast').classList.add('visible');
  toastTimer = setTimeout(() => $('toast').classList.remove('visible'), 2200);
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
  if (startMusic && save.settings.sound && save.settings.bgm) {
    audio?.startBgm(false);
  }
}

function setScreen(next) {
  screen = next;
  $('game-shell').dataset.screen = next;
  $('home-screen').hidden = next !== 'home';
  $('hud').hidden = next !== 'play';
  $('play-dock').hidden = next !== 'play';
  $('pause-screen').hidden = next !== 'pause';
  $('cheki-screen').hidden = next !== 'cheki';
  $('result-screen').hidden = next !== 'result';
  if (next !== 'play') {
    $('drag-hint').hidden = true;
    audio?.stopBgm();
  }
  updateNewsBadge();
}

function nextStoryChapterIndex() {
  for (let i = 0; i < CHAPTERS.length; i++) {
    if (!save.clearedChapters.includes(i)) return i;
  }
  return CHAPTERS.length - 1;
}

function updateHome() {
  ensureDaily();
  const f = dailyFortune();
  $('fortune-dot').style.background = f.color;
  $('fortune-dot').style.boxShadow = `0 0 10px ${f.color}`;
  $('home-fortune-text').textContent = `${f.weekdayName} · ${f.title} (${f.luckyColorName})`;

  const chIdx = nextStoryChapterIndex();
  const ch = CHAPTERS[chIdx];
  const allCleared = save.clearedChapters.length >= CHAPTERS.length;
  $('story-play-label').textContent = allCleared
    ? `▶ 앙코르 단독 라이브 · CH.${ch.number}`
    : `▶ 스토리 라이브 · CH.${ch.number}`;
  $('story-play-sub').textContent = ch.title;

  if (save.tourResume) {
    $('tour-play-label').textContent = `✦ 투어 바로 이어하기 · 웨이브 ${save.tourResume.waveIndex + 1}`;
    $('tour-play-sub').textContent = `저장된 점수 ${save.tourResume.score.toLocaleString('ko-KR')} · ${f.weekdayTheme.name}`;
  } else {
    $('tour-play-label').textContent = '✦ 무한 앙코르 투어 시작';
    $('tour-play-sub').textContent = `${f.weekdayTheme.name} · ${f.weekdayTheme.bonusText}`;
  }

  $('home-stats').textContent = `최고 관객 ${save.bestFans}명 · 동료 ${save.unlockedIdols.length} / 4 · 도감 ${save.foundGoods.length} / ${GOODS_COLLECTION.length}`;

  // Showcase active squad portraits on Home Screen!
  const showcase = $('home-members');
  const ordered = [];
  if (save.selectedSquad.includes('luna')) ordered.push({ id: 'luna', cls: 'side' });
  ordered.push({ id: 'chusi', cls: 'lead' });
  if (save.selectedSquad.includes('momo')) ordered.push({ id: 'momo', cls: 'side' });
  if (save.selectedSquad.includes('rabi')) ordered.push({ id: 'rabi', cls: 'side' });

  showcase.innerHTML = ordered
    .map(m => `<img src="${IDOLS[m.id].sprite}" class="hero-idol ${m.cls}" alt="${IDOLS[m.id].name}" draggable="false">`)
    .join('');
}

function updatePlayHUD() {
  const s = engine.state;
  const shortVenue = (s.stageConfig.venue || '').split('·')[0].trim();
  const stageName = s.kind === 'story' ? `CH.${s.stageConfig.number} ${shortVenue}` : s.stageConfig.title;
  $('hud-stage').textContent = stageName;
  const fullHearts = '♥'.repeat(Math.max(0, s.hp));
  const emptyHearts = '♡'.repeat(Math.max(0, s.maxHp - s.hp));
  const shieldMark = s.shield > 0 ? ' 🛡'.repeat(s.shield) : '';
  $('hud-hearts').textContent = `${fullHearts}${emptyHearts}${shieldMark}`;
  $('hud-score').textContent = s.score.toLocaleString('ko-KR');
  $('hud-fans').textContent = `관객 ${s.fans}명`;
  $('hud-cheki').textContent = `📸 체키권 ${s.chekiCount}`;

  const pct = s.bossActive ? 100 : Math.min(100, (s.stageTime / Math.max(1, s.stageConfig.duration)) * 100);
  $('hud-progress').style.width = `${pct}%`;

  const comboEl = $('hud-combo');
  comboEl.hidden = s.combo < 2;
  if (s.combo >= 2) comboEl.textContent = `${s.combo} COMBO!`;

  const kbNames = ['', '🔦 Lv.1 싱글 킹블', '🔦 Lv.2 더블 킹블', '✨ Lv.3 3갈래 킹블', '🌈 Lv.4 레인보우 MAX'];
  $('hud-kb').textContent = kbNames[s.kingbladeLv] || kbNames[1];

  $('hud-squad').innerHTML = s.squad
    .map(id => `<span class="squad-mini-chip" style="background:${IDOLS[id].color}">${IDOLS[id].name}</span>`)
    .join('');

  const feverPct = Math.round(s.fever);
  const ready = engine.isBurstReady();
  const activeBurst = s.uoTimer > 0 || s.feverTimer > 0;
  const burstBtn = $('burst-btn');
  burstBtn.classList.toggle('is-ready', ready || activeBurst);
  $('burst-ring').style.background = `conic-gradient(${s.uoTimer > 0 ? '#ff7b00' : '#ffd83b'} ${feverPct * 3.6}deg, rgba(255,255,255,0.16) 0deg)`;
  $('burst-label').textContent = s.uoTimer > 0 ? 'UO!!' : s.feverTimer > 0 ? 'FEVER!' : ready ? '터치!' : 'FEVER';
  $('burst-pct').textContent = activeBurst
    ? `${Math.max(s.uoTimer, s.feverTimer).toFixed(1)}s`
    : `${feverPct}%`;

  audio?.setBgmFast(s.uoTimer > 0 || s.feverTimer > 0 || s.mixTimer > 0);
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
  }
  if (ev.type === 'fever') {
    sfx('fever');
    if (save.settings.haptics && navigator.vibrate) navigator.vibrate([15, 20, 20]);
  }
  if (ev.type === 'mix_call') {
    sfx('mix');
    recordDiscovery('otaku', 'mix');
  }
  if (ev.type === 'idol_join') {
    sfx('join');
    addNews(`${IDOLS[ev.idolId].name} 무대 합류!`, `${IDOLS[ev.idolId].skillName} 스킬이 발동했어요.`);
  }
  if (ev.type === 'boss') {
    sfx('boss');
    recordDiscovery('otaku', 'frontrow');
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
    if (ev.waveIndex >= 2) recordDiscovery('goods', 'endless_star_acrylic');
    save.tourResume = engine.snapshot();
    persist();
  }
  if (ev.type === 'stage_clear') {
    handleStageClear(ev);
  }
  if (ev.type === 'stage_fail') {
    handleStageFail(ev);
  }
}

function launchStoryChapter(chapterIndex, playPreStory = true) {
  closeModal();
  const ch = CHAPTERS[chapterIndex];
  const beginStage = () => {
    activateAudio(true);
    engine.startStory(chapterIndex, save.selectedSquad, dailyFortune());
    setScreen('play');
    updatePlayHUD();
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
  engine.startTour(run, save.selectedSquad, resume);
  save.tourResume = engine.snapshot();
  persist();
  setScreen('play');
  updatePlayHUD();
  $('drag-hint').hidden = false;
  setTimeout(() => { if (screen === 'play') $('drag-hint').hidden = true; }, 2800);
}

function openChekiBonus() {
  setScreen('cheki');
  $('cheki-photo-img').src = IDOLS.chusi.sprite;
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
  $('cheki-photo-img').src = IDOLS[idolId].sprite;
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

function handleStageClear(ev) {
  save.bestScore = Math.max(save.bestScore, ev.score);
  save.bestFans = Math.max(save.bestFans, ev.fans);

  const ch = CHAPTERS[ev.chapterIndex];
  const unlockNotes = [];
  if (ev.kind === 'story' && ch) {
    if (!save.clearedChapters.includes(ev.chapterIndex)) {
      save.clearedChapters.push(ev.chapterIndex);
    }
    if (ch.unlockIdol && !save.unlockedIdols.includes(ch.unlockIdol)) {
      save.unlockedIdols.push(ch.unlockIdol);
      if (save.selectedSquad.length < 4 && !save.selectedSquad.includes(ch.unlockIdol)) {
        save.selectedSquad.push(ch.unlockIdol);
      }
      const idol = IDOLS[ch.unlockIdol];
      unlockNotes.push(`✨ 새 동료 합류: ${idol.name} (${idol.colorName})!`);
      addNews(`동료 ${idol.name} 정식 합류!`, `${idol.skillName} · 이제 편성해서 함께 달릴 수 있어요.`);
    }
    if (ch.rewardGoods) {
      recordDiscovery('goods', ch.rewardGoods);
      const g = GOODS_COLLECTION.find(item => item.id === ch.rewardGoods);
      if (g) unlockNotes.push(`📸 앨범 획득: ${g.name}`);
    }
  }
  persist();

  const showResultCard = () => {
    setScreen('result');
    $('result-eyebrow').textContent = `CH.${ch.number} LIVE CLEAR!`;
    $('result-title').textContent = ch.number === 5 ? '만석 단독 라이브 대성공!!' : `${ch.title} 클리어!`;
    $('result-img').src = ch.unlockIdol ? IDOLS[ch.unlockIdol].sprite : IDOLS.chusi.sprite;
    $('result-grid').innerHTML = `
      <div class="stat-tile"><small>총 점수</small><strong>${ev.score.toLocaleString('ko-KR')}</strong></div>
      <div class="stat-tile"><small>입덕 관객</small><strong>${ev.fans}명</strong></div>
      <div class="stat-tile"><small>최대 콤보</small><strong>${ev.maxCombo} COMBO</strong></div>
      <div class="stat-tile"><small>체키 보너스</small><strong>${ev.chekiSnaps}장 (+${ev.chekiBonusScore})</strong></div>
    `;
    const unlockBox = $('result-unlock');
    if (unlockNotes.length) {
      unlockBox.hidden = false;
      unlockBox.innerHTML = unlockNotes.map(esc).join('<br>');
    } else {
      unlockBox.hidden = true;
    }

    const hasNext = ev.chapterIndex + 1 < CHAPTERS.length;
    $('result-primary-btn').textContent = hasNext ? `▶ 다음 챕터 · CH.${ev.chapterIndex + 2}` : '✦ 무한 앙코르 투어 출발!';
    $('result-secondary-btn').textContent = '이 챕터 다시 뛰기';
    resultPrimaryAction = () => (hasNext ? launchStoryChapter(ev.chapterIndex + 1, true) : launchTour(false));
    resultSecondaryAction = () => launchStoryChapter(ev.chapterIndex, false);
  };

  if (ev.kind === 'story' && ch?.postStory?.length) {
    setScreen('story');
    story.play(`CH.${ch.number} 라이브 뒷풀이`, ch.postStory, showResultCard);
  } else {
    showResultCard();
  }
}

function handleStageFail(ev) {
  save.bestScore = Math.max(save.bestScore, ev.score);
  save.bestFans = Math.max(save.bestFans, ev.fans);
  if (ev.kind === 'tour') {
    save.bestTourWave = Math.max(save.bestTourWave, ev.waveIndex + 1);
    save.tourResume = null;
  }
  persist();

  setScreen('result');
  $('result-eyebrow').textContent = ev.kind === 'tour' ? 'TOUR ENCORE FINISHED' : 'CONDITION EMPTY';
  $('result-title').textContent = ev.kind === 'tour' ? `투어 웨이브 ${ev.waveIndex + 1}까지 열창!` : '잠깐 목이 쉬었어요! 다시 도전!';
  $('result-img').src = IDOLS.chusi.sprite;
  $('result-grid').innerHTML = `
    <div class="stat-tile"><small>획득 점수</small><strong>${ev.score.toLocaleString('ko-KR')}</strong></div>
    <div class="stat-tile"><small>입덕 관객</small><strong>${ev.fans}명</strong></div>
    <div class="stat-tile"><small>최대 콤보</small><strong>${ev.maxCombo} COMBO</strong></div>
    <div class="stat-tile"><small>모은 체키권</small><strong>${ev.chekiCount}장</strong></div>
  `;
  $('result-unlock').hidden = true;

  if (ev.kind === 'story') {
    $('result-primary-btn').textContent = '▶ 컨디션 풀충전! 바로 재도전';
    $('result-secondary-btn').textContent = '동료 편성 바꾸기';
    resultPrimaryAction = () => launchStoryChapter(ev.chapterIndex, false);
    resultSecondaryAction = () => { goHome(); openSquadModal(); };
  } else {
    $('result-primary-btn').textContent = '✦ 새 앙코르 투어 시작';
    $('result-secondary-btn').textContent = '도감 & 체키 앨범';
    resultPrimaryAction = () => launchTour(false);
    resultSecondaryAction = () => { goHome(); openAlbumModal(); };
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
  $('modal-eyebrow').textContent = eyebrow;
  $('modal-title').textContent = title;
  $('modal-body').innerHTML = html;
  $('modal-backdrop').hidden = false;
  $('modal-panel').focus({ preventScroll: true });
}

function closeModal() {
  $('modal-backdrop').hidden = true;
}

function openSquadModal() {
  const html = `
    <p class="modal-intro">해금한 동료 아이돌을 포메이션에 편성하면 무대 양옆에 함께 서서 고유 스킬과 합동 레스를 발사해요! (최대 4인 완전체)</p>
    ${IDOL_IDS.map(id => {
      const idol = IDOLS[id];
      const unlocked = save.unlockedIdols.includes(id);
      const selected = save.selectedSquad.includes(id);
      return `
        <article class="list-card ${selected ? 'selected' : ''} ${unlocked ? '' : 'locked'}">
          <div class="card-thumb"><img src="${idol.sprite}" alt="${idol.name}"></div>
          <div class="card-info">
            <span class="chip-tag" style="background:${idol.color}">${idol.colorName}</span>
            <strong>${idol.name} · ${idol.role}</strong>
            <small>${unlocked ? `${idol.skillName}: ${idol.skillDesc}` : `CH.${idol.unlockChapter} 클리어 시 정식 합류!`}</small>
          </div>
          ${unlocked ? `<button class="btn-mini" data-toggle-idol="${id}" ${id === 'chusi' ? 'disabled' : ''}>${id === 'chusi' ? '리더' : selected ? '편성중' : '편성'}</button>` : ''}
        </article>
      `;
    }).join('')}
  `;
  openModal('FORMATION', '말랑☆스타즈 편성', html);
  $('modal-body').querySelectorAll('[data-toggle-idol]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.toggleIdol;
      if (id === 'chusi') return;
      if (save.selectedSquad.includes(id)) {
        save.selectedSquad = save.selectedSquad.filter(x => x !== id);
      } else {
        save.selectedSquad.push(id);
      }
      persist();
      updateHome();
      openSquadModal();
    });
  });
}

function openChaptersModal() {
  const maxUnlocked = Math.min(CHAPTERS.length - 1, save.clearedChapters.length);
  const html = `
    <p class="modal-intro">관객 3명 지하 라이브하우스에서 단독 만석 공연까지! 클리어한 챕터는 언제든 다시 뛰거나 스토리만 감상할 수 있어요.</p>
    ${CHAPTERS.map((ch, idx) => {
      const unlocked = idx <= maxUnlocked;
      const cleared = save.clearedChapters.includes(idx);
      return `
        <article class="list-card ${unlocked ? '' : 'locked'}">
          <div class="card-thumb" style="border:2px solid ${ch.theme.accent}">CH.${ch.number}</div>
          <div class="card-info">
            <span class="chip-tag" style="background:${ch.theme.accent}">${cleared ? 'CLEAR ✓' : unlocked ? '도전 가능' : '잠금'}</span>
            <strong>${ch.title}</strong>
            <small>${ch.venue} · ${ch.subtitle}</small>
          </div>
          ${unlocked ? `<button class="btn-mini" data-play-ch="${idx}">출격</button>` : ''}
        </article>
      `;
    }).join('')}
  `;
  openModal('STORY MODE', '스토리 챕터 선택', html);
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
      const unlocked = save.unlockedIdols.includes(id);
      return `
        <article class="list-card ${unlocked ? '' : 'locked'}">
          <div class="card-thumb"><img src="${m.sprite}" alt="${m.name}"></div>
          <div class="card-info">
            <span class="chip-tag" style="background:${m.color}">${m.colorName}</span>
            <strong>${m.name} (${m.en})</strong>
            <small>${unlocked ? `${m.profile}<br><em>"${m.quote}"</em>` : `CH.${m.unlockChapter} 클리어 후 프로필 해금`}</small>
          </div>
        </article>
      `;
    }).join('');
  } else if (tab === 'otaku') {
    content = OTAKU_IDS.map(id => {
      const o = OTAKU_TYPES[id];
      const found = save.foundOtaku.includes(id);
      return `
        <article class="list-card ${found ? '' : 'locked'}">
          <div class="card-thumb" style="border:2px solid ${o.color}">${found ? '🔦' : '❓'}</div>
          <div class="card-info">
            <span class="chip-tag" style="background:${o.color}">${o.badge}</span>
            <strong>${found ? o.name : '미발견 오타'}</strong>
            <small>${found ? o.desc : '라이브 현장에서 만나면 도감에 기록돼요!'}</small>
          </div>
        </article>
      `;
    }).join('');
  } else if (tab === 'items') {
    content = ITEM_IDS.map(id => {
      const it = ITEM_TYPES[id];
      const found = save.foundItems.includes(id);
      return `
        <article class="list-card ${found ? '' : 'locked'}">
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
            <small>${found ? g.desc : '스토리 챕터와 무한 투어를 즐기며 모아보세요!'}</small>
          </div>
        </article>
      `;
    }).join('');
  }

  const html = `
    <div class="tab-bar">
      <button class="tab-btn ${tab === 'idols' ? 'active' : ''}" data-tab="idols">멤버</button>
      <button class="tab-btn ${tab === 'otaku' ? 'active' : ''}" data-tab="otaku">오타 (${save.foundOtaku.length}/6)</button>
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
    ${save.news.length ? save.news.slice(0, 12).map(n => `
      <div class="quest-card">
        <div class="quest-top"><span>${esc(n.title)}</span><small style="color:var(--text-dim)">${esc(n.date)}</small></div>
        <small style="color:var(--text-dim);font-size:11.5px;">${esc(n.detail)}</small>
      </div>
    `).join('') : '<p class="modal-intro">라이브 중 새로운 발견과 합류 소식이 조용히 여기에 쌓여요.</p>'}
  `;
  openModal('ARCHIVE', '오늘의 운세 & 모아보기', html);
}

function openSettingsModal() {
  const html = `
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
      <strong style="font-size:13px;">플레이 방법</strong>
      <small style="display:block;color:var(--text-dim);margin-top:4px;line-height:1.5;">
        • <b>좌우 드래그(또는 ←/→, A/D)</b>로 무대를 빠르게 누비며 자동 레스를 발사하세요.<br>
        • <b>노랑 킹블</b>을 먹으면 레스가 Lv.4 레인보우까지 진화하고, <b>지장 오타</b>를 집중 공략하면 입덕합니다!<br>
        • <b>DD 오타</b>는 킹블이 우리 멤버 색일 때 맞추면 저격 레스 2배!<br>
        • 피버 100%에서 <b>우측 하단 버튼(또는 Space / 위로 스와이프)</b>으로 유닛곡 피버를 터뜨리세요!
      </small>
    </div>
  `;
  openModal('SETTINGS', '라이브 설정 & 가이드', html);

  $('set-sound').addEventListener('change', e => {
    save.settings.sound = e.target.checked;
    syncAudioSettings();
    persist();
  });
  $('set-bgm').addEventListener('change', e => {
    save.settings.bgm = e.target.checked;
    syncAudioSettings();
    persist();
  });
  $('set-vol').addEventListener('input', e => {
    save.settings.volume = Number(e.target.value) / 100;
    $('vol-out').textContent = `${e.target.value}%`;
    syncAudioSettings();
    persist();
  });
  $('set-haptics').addEventListener('change', e => {
    save.settings.haptics = e.target.checked;
    persist();
  });
}

// Input binding: silky smooth touch/pointer drag + swipe-up burst + keyboard!
const canvas = $('stage-canvas');
function pointerToStageX(clientX) {
  const rect = canvas.getBoundingClientRect();
  return ((clientX - rect.left) / Math.max(1, rect.width)) * STAGE_W;
}

canvas.addEventListener('pointerdown', e => {
  if (screen !== 'play') return;
  activateAudio(true);
  dragging = true;
  dragStartY = e.clientY;
  canvas.setPointerCapture(e.pointerId);
  engine.setTargetX(pointerToStageX(e.clientX));
});

canvas.addEventListener('pointermove', e => {
  if (!dragging || screen !== 'play') return;
  engine.setTargetX(pointerToStageX(e.clientX));
  if (dragStartY - e.clientY > 65 && engine.isBurstReady()) {
    dragStartY = e.clientY;
    engine.triggerBurst(false);
  }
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
  if (screen === 'story' && (e.key === ' ' || e.key === 'Enter')) {
    e.preventDefault();
    story.advance();
    return;
  }
  if (screen === 'cheki' && (e.key === ' ' || e.key === 'Enter')) {
    e.preventDefault();
    triggerChekiTap();
    return;
  }
  if (screen !== 'play') return;
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') engine.setKeyMove('left', true);
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') engine.setKeyMove('right', true);
  if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
    e.preventDefault();
    engine.triggerBurst(false);
  }
});

window.addEventListener('keyup', e => {
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') engine.setKeyMove('left', false);
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') engine.setKeyMove('right', false);
});

// UI Button Events
$('story-play-btn').addEventListener('click', () => launchStoryChapter(nextStoryChapterIndex(), true));
$('tour-play-btn').addEventListener('click', () => launchTour(Boolean(save.tourResume)));
$('home-fortune-btn').addEventListener('click', openArchiveModal);
$('nav-squad').addEventListener('click', openSquadModal);
$('nav-chapters').addEventListener('click', openChaptersModal);
$('nav-album').addEventListener('click', () => openAlbumModal('idols'));
$('nav-archive').addEventListener('click', openArchiveModal);
$('home-settings-btn').addEventListener('click', openSettingsModal);
$('home-sound-btn').addEventListener('click', () => {
  save.settings.sound = !save.settings.sound;
  syncAudioSettings();
  persist();
  toast(save.settings.sound ? '사운드 ON 🔊' : '음소거 🔇');
});
$('hud-sound-btn').addEventListener('click', () => {
  save.settings.sound = !save.settings.sound;
  syncAudioSettings();
  if (save.settings.sound && save.settings.bgm && screen === 'play') audio?.startBgm(false);
  persist();
});
$('hud-pause-btn').addEventListener('click', pauseGame);
$('news-btn').addEventListener('click', openArchiveModal);
$('burst-btn').addEventListener('click', () => {
  if (!engine.triggerBurst(false)) {
    toast('피버 100%가 되면 터뜨릴 수 있어요!');
  }
});

$('cheki-tap-btn').addEventListener('click', triggerChekiTap);
$('pause-resume-btn').addEventListener('click', resumeGame);
$('pause-restart-btn').addEventListener('click', () => {
  if (engine.state.kind === 'story') launchStoryChapter(engine.state.chapterIndex, false);
  else launchTour(false);
});
$('pause-settings-btn').addEventListener('click', openSettingsModal);
$('pause-home-btn').addEventListener('click', goHome);
$('pause-finish-btn').addEventListener('click', () => {
  const s = engine.state;
  save.tourResume = null;
  persist();
  handleStageFail({
    kind: 'tour',
    waveIndex: s.waveIndex,
    score: s.score,
    fans: s.fans,
    maxCombo: s.maxCombo,
    chekiCount: s.chekiCount,
    wavesCleared: s.wavesCleared
  });
});

$('result-primary-btn').addEventListener('click', () => { if (resultPrimaryAction) resultPrimaryAction(); });
$('result-secondary-btn').addEventListener('click', () => { if (resultSecondaryAction) resultSecondaryAction(); });
$('result-home-btn').addEventListener('click', goHome);
$('modal-close-btn').addEventListener('click', closeModal);
$('modal-backdrop').addEventListener('click', e => { if (e.target === $('modal-backdrop')) closeModal(); });

document.addEventListener('visibilitychange', () => {
  if (document.hidden && screen === 'play') pauseGame();
});

// Main 60fps Loop
function loop(now) {
  const dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000));
  lastFrame = now;

  engine.step(dt);
  renderer.render(engine, dt);

  if (screen === 'play') {
    updatePlayHUD();
  } else if (screen === 'cheki') {
    $('cheki-timer').textContent = `${Math.max(0, engine.state.chekiTimer).toFixed(1)}s`;
  }

  requestAnimationFrame(loop);
}

syncAudioSettings();
updateHome();
setScreen('home');
requestAnimationFrame(loop);
