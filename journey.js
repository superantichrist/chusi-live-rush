import { IDOLS, IDOL_IDS, RIVAL_TEAM_IDS, RIVAL_TEAMS } from './data.js';

const WEEKDAY_NAMES = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];

const WEEKDAY_THEMES = [
  { name: '선데이 야외 페스', bonusText: 'UO 장인 출현률 UP', bonusKey: 'uo', style: 'festival' },
  { name: '월요병 퇴치 라이브', bonusText: '꿀물·실드 드롭 UP', bonusKey: 'safety', style: 'basement' },
  { name: '화요 갓성비 대반', bonusText: '믹스 대장 콜 체인 UP', bonusKey: 'mix', style: 'taiban' },
  { name: '수요 빗속 낭만 공연', bonusText: '플라이어 자석 드롭 UP', bonusKey: 'flyer', style: 'rainstreet' },
  { name: '목요 킹블 컬러 데이', bonusText: '킹블 강화 드롭 UP', bonusKey: 'kingblade', style: 'festival' },
  { name: '불금 올나잇 대반', bonusText: '피버 충전 속도 +20%', bonusKey: 'fever', style: 'taiban' },
  { name: '주말 매진 앙코르 홀', bonusText: '체키권 & 보너스 점수 UP', bonusKey: 'cheki', style: 'mainhall' }
];

const FORTUNES = [
  ['레몬빛 입덕운', '오늘 첫 아이컨택에서 철벽 지장 오타들이 줄줄이 무너지는 날!'],
  ['오렌지 UO 대폭발', '클라이맥스 타이밍이 기가 막히게 맞아떨어지는 황금빛 라이브 운세.'],
  ['최전열 사수운', '객석 열기가 유난히 뜨거운 날! 콤보를 이어가면 별이 쏟아져요.'],
  ['민트빛 맑은 음향', '음향 사고 걱정 뚝! 실드와 회복 아이템이 든든하게 따라와요.'],
  ['체키 대박 행진', '공연 후 체키 줄이 끝없이 이어지는 날. 특전권이 반짝반짝 빛나요.'],
  ['콜 체인 하모니', '믹스 대장들과 호흡이 척척! 한 번 탄력 붙으면 멈출 수 없는 스피드.'],
  ['DD 저격의 신', '변덕스러운 DD 오타들의 킹블 색이 유독 내 타이밍에 딱딱 맞아요!'],
  ['말랑☆신체제 대운', '라이벌 보스전에서 영입 제의가 술술 풀리는 천운의 하루!']
];

const TOUR_VENUES = [
  { name: '홍대 지하 2층 앙코르', subtitle: '초심의 열기가 식지 않는 작은 라이브하우스', style: 'basement', bgTop: '#1a132c', bgBottom: '#311e4c', lane: 'rgba(255,216,59,0.14)', accent: '#ffd83b', neon: '#ff74b8', floorGlow: 'rgba(255,216,59,0.22)' },
  { name: '신촌 네온 스트리트 버스킹', subtitle: '반짝이는 거리 간판 아래 모여드는 유동 관객들', style: 'rainstreet', bgTop: '#102438', bgBottom: '#1c4057', lane: 'rgba(77,225,214,0.16)', accent: '#4de1d6', neon: '#ffd83b', floorGlow: 'rgba(77,225,214,0.24)' },
  { name: '성수 대반(타이반) 클럽', subtitle: '스피커가 울리는 뜨거운 합동 무대', style: 'taiban', bgTop: '#291032', bgBottom: '#4e1650', lane: 'rgba(255,107,169,0.18)', accent: '#ff6ba9', neon: '#ffd83b', floorGlow: 'rgba(255,107,169,0.28)' },
  { name: '한강 별빛 야외 페스', subtitle: '강바람과 다색 킹블이 넘실대는 밤 페스티벌', style: 'festival', bgTop: '#18143b', bgBottom: '#32226b', lane: 'rgba(182,133,255,0.18)', accent: '#b685ff', neon: '#4de1d6', floorGlow: 'rgba(182,133,255,0.3)' },
  { name: '도쿄 원정 라이브하우스', subtitle: '해외 오타들의 우렁찬 타이가 파이어 콜!', style: 'taiban', bgTop: '#241226', bgBottom: '#4a1b39', lane: 'rgba(255,140,66,0.18)', accent: '#ff8c42', neon: '#ff6ba9', floorGlow: 'rgba(255,140,66,0.26)' },
  { name: '드림 아레나 앙코르 홀', subtitle: '끝없는 킹블 은하수가 펼쳐지는 꿈의 메인 홀', style: 'mainhall', bgTop: '#23102d', bgBottom: '#51203d', lane: 'rgba(255,216,59,0.2)', accent: '#ffd83b', neon: '#ff7b00', floorGlow: 'rgba(255,123,0,0.32)' }
];

function hash(value) {
  let h = 2166136261;
  const text = String(value);
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d);
  h ^= h >>> 15;
  h = Math.imul(h, 0x846ca68b);
  return (h ^ (h >>> 16)) >>> 0;
}

export const randomAt = (seed, coord, salt) => hash(`${seed}|${coord}|${salt}`) / 4294967296;

export function localDateKey(date = new Date()) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function normalizeDateKey(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ''));
  if (!m) return localDateKey();
  const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
  const dt = new Date(Date.UTC(y, mo - 1, d, 12));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d ? m[0] : localDateKey();
}

function weekdayOf(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12)).getUTCDay();
}

export function dailyFortune(dateKey = localDateKey()) {
  const key = normalizeDateKey(dateKey);
  const weekday = weekdayOf(key);
  const seed = hash(`chusi-live-rush|${key}|${weekday}`);
  const [title, description] = FORTUNES[hash(`${seed}|fortune`) % FORTUNES.length];
  const luckyIdolId = IDOL_IDS[(hash(`${seed}|idol`) + weekday) % IDOL_IDS.length];
  const idol = IDOLS[luckyIdolId];
  const weekdayTheme = WEEKDAY_THEMES[weekday];
  return {
    dateKey: key,
    weekday,
    weekdayName: WEEKDAY_NAMES[weekday],
    title,
    description,
    luckyIdolId,
    luckyColorName: idol.colorName,
    color: idol.color,
    luck: 65 + (hash(`${seed}|luck`) % 35),
    weekdayTheme,
    note: '날짜·요일에 따라 오늘의 럭키 컬러와 투어 보너스가 바뀌어요.'
  };
}

function freshNonce() {
  try {
    const bytes = new Uint32Array(3);
    globalThis.crypto.getRandomValues(bytes);
    return Array.from(bytes, n => n.toString(36)).join('-');
  } catch (_) {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  }
}

export function makeTourRun(options = {}) {
  const dateKey = normalizeDateKey(options.dateKey || localDateKey());
  const nonce = options.nonce == null ? freshNonce() : String(options.nonce);
  const fortune = dailyFortune(dateKey);
  return {
    seed: hash(`live-rush-tour-v1|${dateKey}|${fortune.weekday}|${nonce}`),
    dateKey,
    weekday: fortune.weekday,
    nonce,
    fortune
  };
}

export function getTourWave(waveIndex, run) {
  const idx = Math.max(0, Math.floor(Number(waveIndex) || 0));
  const safeRun = run && Number.isFinite(Number(run.seed)) ? run : makeTourRun();
  const fortune = safeRun.fortune || dailyFortune(safeRun.dateKey);
  const seed = Number(safeRun.seed) >>> 0;

  const block = Math.floor(idx / TOUR_VENUES.length);
  const deck = TOUR_VENUES.map((_, i) => ({
    i,
    p: randomAt(seed, block, `venue|${i}`)
  }))
    .sort((a, b) => a.p - b.p)
    .map(v => v.i);

  const venue = TOUR_VENUES[deck[idx % TOUR_VENUES.length]];
  const isBossWave = (idx + 1) % 2 === 0;
  const isRivalWave = (idx + 1) % 3 === 0;
  const rivalTeamId = RIVAL_TEAM_IDS[Math.floor(idx / 3) % RIVAL_TEAM_IDS.length];
  const rivalTeam = RIVAL_TEAMS[rivalTeamId];

  const speedScale = Math.min(1.65, 1.05 + idx * 0.075);
  const otakuInterval = Math.max(0.46, 0.84 - idx * 0.032);
  const hazardInterval = Math.max(1.85, 3.15 - idx * 0.1);
  const uoBoost = fortune.weekdayTheme?.bonusKey === 'uo' ? 8 : 0;
  const mixBoost = fortune.weekdayTheme?.bonusKey === 'mix' ? 9 : 0;

  let boss = null;
  if (isRivalWave) {
    boss = {
      title: `투어 대반 보스! 「${rivalTeam.name}」 난입!`,
      subtitle: '오타 쟁탈전 승리 시 상대 멤버 영입 기회!',
      kind: 'rival_team',
      rivalTeamId,
      featuredBoss: rivalTeam.leader,
      targetSeconds: 46 + Math.min(14, idx * 2),
      difficulty: 1.05 + Math.min(0.45, idx * 0.05)
    };
  } else if (isBossWave) {
    boss = {
      title: `투어 ${idx + 1} 앙코르 최전열 보스!`,
      subtitle: '집중 레스로 객석을 정복하고 다음 도시로!',
      kind: 'frontrow_single',
      hp: 16 + idx * 4
    };
  }

  return {
    index: idx,
    number: idx + 1,
    title: `투어 웨이브 ${idx + 1} · ${venue.name}`,
    subtitle: venue.subtitle,
    venue: venue.name,
    theme: venue,
    duration: 28 + Math.min(14, idx * 2),
    baseSpeed: speedScale,
    isBossWave: Boolean(boss),
    spawn: {
      otakuInterval,
      itemInterval: Math.max(2.1, 2.8 - idx * 0.05),
      hazardInterval,
      otakuWeights: {
        oshi: 16,
        jijang: 12,
        dd: 14,
        oshihen: 14,
        camera: 10,
        cheki_whale: 10,
        newbie: 8,
        kogi: 8,
        overseas: 8,
        mix: 12 + mixBoost,
        uo_fan: 8 + uoBoost
      },
      hazards: idx === 0 ? ['cable', 'coffee'] : ['cable', 'coffee', 'howling', 'barrier']
    },
    boss
  };
}
