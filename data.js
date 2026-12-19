import { CHAPTERS } from './chapters.js';

export { CHAPTERS };

// 5 Underground-Idol Affinities (Cyclic Rock-Paper-Scissors + All-Rounder POP)
// SUN > MYSTIC > PASSION > COOL > SUN
export const AFFINITIES = Object.freeze({
  sun: { id: 'sun', name: '해피', icon: '☀', color: '#ffd83b', strongAgainst: 'mystic', weakAgainst: 'cool' },
  mystic: { id: 'mystic', name: '몽환', icon: '🌙', color: '#b685ff', strongAgainst: 'passion', weakAgainst: 'sun' },
  passion: { id: 'passion', name: '열정', icon: '🔥', color: '#ff526b', strongAgainst: 'cool', weakAgainst: 'mystic' },
  cool: { id: 'cool', name: '쿨', icon: '❄', color: '#38bdf8', strongAgainst: 'sun', weakAgainst: 'passion' },
  pop: { id: 'pop', name: '팝', icon: '✨', color: '#ff6ba9', strongAgainst: null, weakAgainst: null }
});

export function affinityMultiplier(attackerAffinity, defenderAffinity) {
  const atk = AFFINITIES[attackerAffinity];
  if (!atk || !defenderAffinity) return 1;
  if (atk.id === 'pop' || defenderAffinity === 'pop') return 1.12;
  if (atk.strongAgainst === defenderAffinity) return 1.35;
  if (atk.weakAgainst === defenderAffinity) return 0.82;
  return 1;
}

export function deckAdvantageAgainst(squadIds = ['chusi'], targetAffinity = 'cool') {
  if (!squadIds.length) return 1;
  let total = 0;
  for (const id of squadIds) {
    const idol = IDOLS[id];
    total += affinityMultiplier(idol?.affinity || 'sun', targetAffinity);
  }
  return Number((total / squadIds.length).toFixed(2));
}

// Idol Traits affecting Boss Tug-of-War, Defection, Recruitment & Goodwill
export const TRAITS = Object.freeze({
  loyalty: { id: 'loyalty', name: '의리파', icon: '🛡', desc: '패배 시 타 팀 이적 확률 대폭 감소 · 단, 적 영입 시 수락 난이도 ↑' },
  ambition: { id: 'ambition', name: '야망가', icon: '👑', desc: '승리한 팀에 강하게 끌림! 적 영입 수락률 +18% · 패배 시 이적 위험 ↑' },
  magnet: { id: 'magnet', name: '오시헨 브레이커', icon: '🧲', desc: '보스전에서 상대 오타 점유율 탈취 속도 +35%!' },
  friendly: { id: 'friendly', name: '사교적', icon: '💌', desc: '쿨하게 배웅(해방) 시 호감도 상승량 1.6배 · 영입 친화력 ↑' },
  stageholic: { id: 'stageholic', name: '무대 중독', icon: '⚡', desc: '보스전·고콤보 화력 +15% · 열정적인 무대에 마음이 흔들림' }
});

export const RIVAL_TEAMS = Object.freeze({
  neon_blade: {
    id: 'neon_blade',
    name: '네온☆블레이드',
    en: 'NEON☆BLADE',
    affinity: 'cool',
    color: '#00d4ff',
    accent: '#6366f1',
    leader: 'reina',
    defaultMembers: ['reina', 'karin'],
    desc: '홍대 사이버 테크노 쿨뷰티 군단. 정밀한 칼군무와 쿨(COOL) 속성 압박으로 객석을 사로잡는다.'
  },
  crimson_hearts: {
    id: 'crimson_hearts',
    name: '크림슨♥하츠',
    en: 'CRIMSON♥HEARTS',
    affinity: 'passion',
    color: '#ff2e55',
    accent: '#e838b5',
    leader: 'scarlet',
    defaultMembers: ['scarlet', 'ruby'],
    desc: '성수동 록 클럽을 지배하는 열정(PASSION) 록 아이돌 군단. 강렬한 기타 사운드로 오시헨을 유발한다.'
  },
  eclipse_moon: {
    id: 'eclipse_moon',
    name: '이클립스✦문',
    en: 'ECLIPSE✦MOON',
    affinity: 'mystic',
    color: '#9d4edd',
    accent: '#2ec4b6',
    leader: 'serena',
    defaultMembers: ['serena', 'noa'],
    desc: '그랜드 아레나 최강의 몽환(MYSTIC) 제국. 압도적인 비주얼과 성좌 무대로 정점에 군림한다.'
  }
});

export const RIVAL_TEAM_IDS = Object.freeze(['neon_blade', 'crimson_hearts', 'eclipse_moon']);

export const IDOLS = Object.freeze({
  // --- 1기 오리지널 (4) ---
  chusi: {
    id: 'chusi', name: '츄시', en: 'CHUSI', gen: 1, team: 'mallang',
    affinity: 'sun', trait: 'loyalty',
    origin: '1기 오리지널 리더', role: '리더 · 해피 에너자이저',
    colorName: '레몬 옐로', color: '#ffd83b', accent: '#fff5b8', deep: '#d69700',
    sprite: './assets/chusi.png', unlockChapter: 0, recruitType: 'leader', recruitCost: 0,
    quote: '관객이 3명이어도 3만 명처럼! 신체제로도 레스 폭격~!',
    skillName: '츄시 윙크 폭격', skillDesc: '노랑 킹블 오타 보너스 ×1.5 · 부동의 센터 리더',
    legacyDesc: '리더는 졸업·이적·방출 없이 끝까지 팀을 지켜요!',
    profile: '홍대 지하 2층 소극장에서 시작해 그랜드 아레나 패권까지 도전하는 노력파 리더.'
  },
  luna: {
    id: 'luna', name: '루나', en: 'LUNA', gen: 1, team: 'mallang',
    affinity: 'cool', trait: 'loyalty',
    origin: '1기 오리지널', role: '메인보컬 · 쿨뷰티 현실주의자',
    colorName: '민트 스카이', color: '#4de1d6', accent: '#ccfffb', deep: '#0e8e88',
    sprite: './assets/luna.png', unlockChapter: 2, recruitType: 'story', recruitCost: 1,
    quote: '음향 체크 끝났지? 자, 흔들리지 말고 노래하자.',
    skillName: '클리어 인이어 실드', skillDesc: '주기적 방어 실드 생성 + 주변 아이템·하트 자석 흡수',
    legacyDesc: '졸업 응원: 영구 점수 +8% · 시작 실드 보조',
    profile: '빗속에서 전단지를 돌리던 츄시에게 반해 합류한 의리파 실력 보컬.'
  },
  momo: {
    id: 'momo', name: '모모', en: 'MOMO', gen: 1, team: 'mallang',
    affinity: 'pop', trait: 'ambition',
    origin: '1기 오리지널', role: '댄스 에이스 · 츤데레 굿즈 장인',
    colorName: '사쿠라 핑크', color: '#ff6ba9', accent: '#ffd4e7', deep: '#c42b6c',
    sprite: './assets/momo.png', unlockChapter: 3, recruitType: 'story', recruitCost: 1,
    quote: '흥, 내가 옆에 없으면 무대가 심심하잖아? 따라와!',
    skillName: '트윈 스텝 연사', skillDesc: '핑크 하트 2발 동시 발사 + 체키권 드롭률 대폭 상승',
    legacyDesc: '졸업 응원: 영구 점수 +8% · 체키 보너스 응원',
    profile: '대반 라이브에서 츄시와 텐션 대결 끝에 합류한 야망 넘치는 댄스 에이스.'
  },
  rabi: {
    id: 'rabi', name: '라비', en: 'RABI', gen: 1, team: 'mallang',
    affinity: 'mystic', trait: 'magnet',
    origin: '1기 오리지널', role: '비주얼 · 4차원 오타 심리 마스터',
    colorName: '드림 라벤더', color: '#b685ff', accent: '#eadbff', deep: '#6e3bc4',
    sprite: './assets/rabi.png', unlockChapter: 4, recruitType: 'story', recruitCost: 1,
    quote: '저기 팔짱 낀 분… 지금 심장 뛰고 있는 거 다 보여요~',
    skillName: '컬러 싱크로 웨이브', skillDesc: 'DD 오타 킹블을 노랑으로 동기화 + 지장 오타 입덕 2배',
    legacyDesc: '졸업 응원: 영구 점수 +8% · 입덕 기운 전달',
    profile: '객석의 킹블 파장만 보고도 오타의 마음을 꿰뚫는 몽환 속성 오시헨 브레이커.'
  },

  // --- 신체제 2기 & 이적생 (5) ---
  sora: {
    id: 'sora', name: '소라', en: 'SORA', gen: 2, team: 'mallang',
    affinity: 'cool', trait: 'stageholic',
    origin: '이적생 (구 네온☆블레이드)', role: '이적 에이스 · 스트라이커 보컬',
    colorName: '코발트 블루', color: '#4f8dff', accent: '#d4e4ff', deep: '#1d4ed8',
    sprite: './assets/sora.png', unlockChapter: 0, recruitType: 'transfer', recruitCost: 2,
    quote: '네온☆블레이드에서 이적해 온 소라야. 최전열까지 꿰뚫어주지!',
    skillName: '이적 에이스 피어싱 빔', skillDesc: '오타 3명을 관통하는 블루 레스 발사 + 보스 대미지 +35%',
    legacyDesc: '졸업 응원: 영구 점수 +8% · 관통 열정 전수',
    profile: '네온☆블레이드 출신 전격 이적 에이스. 직선 관통 레스로 보스전에서 압도적 화력을 낸다.'
  },
  coco: {
    id: 'coco', name: '코코', en: 'COCO', gen: 2, team: 'mallang',
    affinity: 'passion', trait: 'stageholic',
    origin: '2기 신멤버 (UO 장인 출신)', role: '열정 2기생 · 피버 메이커',
    colorName: '선셋 오렌지', color: '#ff8a2b', accent: '#ffe2c2', deep: '#c25100',
    sprite: './assets/coco.png', unlockChapter: 0, recruitType: 'scout', recruitCost: 2,
    quote: '오타 시절부터 UO만 1000개 꺾었어! 이제 무대 위에서 터뜨릴래!!',
    skillName: 'UO 스파크 차지', skillDesc: '피버 충전 속도 +30% + 11초마다 주황빛 광역 스파크 폭발',
    legacyDesc: '졸업 응원: 영구 점수 +8% · 피버 불씨 계승',
    profile: '열혈 UO 오타에서 2기생으로 데뷔! 쿨 속성 라이벌에게 특히 강력한 열정 멤버.'
  },
  yuzu: {
    id: 'yuzu', name: '유즈', en: 'YUZU', gen: 2, team: 'mallang',
    affinity: 'pop', trait: 'friendly',
    origin: '연구생 승격 멤버', role: '초고속 랩·콜 · 텐션 부스터',
    colorName: '네온 라임', color: '#8be84b', accent: '#e2ffbf', deep: '#3f8f13',
    sprite: './assets/yuzu.png', unlockChapter: 0, recruitType: 'scout', recruitCost: 3,
    quote: '연구생에서 정식 승격! 타이가 파이어 속도 2배로 올려줄게~!',
    skillName: '믹스 콜 오토 부스터', skillDesc: '전체 편대 연사 속도 +22% + 믹스 콜 지속시간 +50%',
    legacyDesc: '졸업 응원: 영구 점수 +8% · 템포 가속 응원',
    profile: '지하 연습실에서 믹스 콜을 갈고닦아 승격한 막내. 팀 전체 연사 속도를 끌어올린다.'
  },
  berry: {
    id: 'berry', name: '베리', en: 'BERRY', gen: 2, team: 'mallang',
    affinity: 'passion', trait: 'ambition',
    origin: '이적생 (구 크림슨♥하츠)', role: '록 아이돌 · 크리티컬 카리스마',
    colorName: '크림슨 레드', color: '#ff4769', accent: '#ffd0da', deep: '#b5173b',
    sprite: './assets/berry.png', unlockChapter: 0, recruitType: 'transfer', recruitCost: 3,
    quote: '크림슨♥하츠 출신 베리야. 콤보 끊길 걱정 마, 내가 잡아줄 테니까.',
    skillName: '크림슨 크리티컬 레스', skillDesc: '25% 확률 3배 크리티컬 하트 발사 + 피격 시 콤보 절반 보호',
    legacyDesc: '졸업 응원: 영구 점수 +8% · 록 스피릿 계승',
    profile: '크림슨♥하츠에서 이적한 카리스마 록 아이돌. 고득점 콤보 유지의 핵심.'
  },
  miyu: {
    id: 'miyu', name: '미유', en: 'MIYU', gen: 2, team: 'mallang',
    affinity: 'sun', trait: 'friendly',
    origin: '신체제 앙코르 요정', role: '치유계 비주얼 · 앙코르 힐러',
    colorName: '펄 화이트', color: '#d9e4ff', accent: '#ffffff', deep: '#6b7fc9',
    sprite: './assets/miyu.png', unlockChapter: 0, recruitType: 'scout', recruitCost: 4,
    quote: '오래 달려서 목이 아프시죠? 따뜻한 꿀물 힐링으로 끝까지 함께해요~',
    skillName: '꿀물 앙코르 힐', skillDesc: '18초마다 컨디션 하트 회복(최대 시 +450점) + 체키 보너스 +40%',
    legacyDesc: '졸업 응원: 영구 점수 +8% · 앙코르 축복',
    profile: '장기전 투어와 보스전을 버텨주는 천사 힐러. 몽환 속성 라이벌에게 상성 우위!'
  },

  // --- 라이벌 팀 아이돌 6인 (보스 출전 + 승리 후 영입 가능!) ---
  reina: {
    id: 'reina', name: '레이나', en: 'REINA', gen: 3, team: 'neon_blade',
    affinity: 'cool', trait: 'ambition',
    origin: '네온☆블레이드 리더', role: '사이버 에이스 · 레이저 스트라이커',
    colorName: '사이버 시안', color: '#00d4ff', accent: '#ccf6ff', deep: '#0077a8',
    sprite: './assets/reina.png', unlockChapter: 0, recruitType: 'rival', recruitCost: 4,
    quote: '강한 팀에만 서고 싶어. 말랑☆스타즈, 나를 납득시켜 봐!',
    skillName: '레이저 킹블 크로스', skillDesc: '초고속 X자 교차 관통 광선 2발 발사 + 보스 화력 +30%',
    legacyDesc: '졸업 응원: 영구 점수 +8% · 사이버 정밀도 전수',
    profile: '홍대 사이버 군단 네온☆블레이드의 야망가 리더. 진정으로 강한 무대 앞에서는 이적도 마다하지 않는다.',
    waverQuote: '…솔직히 인정할게. 너희 무대, 내 가슴을 뛰게 만들었어.',
    acceptQuote: '좋아! 말랑☆스타즈로 전격 이적할게. 같이 정점까지 가자!',
    rejectQuote: '아직은 네온☆블레이드 리더 자리를 내려놓을 수 없어… 다음 승부에서 또 보자.',
    releaseQuote: '쿨하게 보내주다니… 의외로 그릇이 크네, 츄시. 다음엔 더 진지하게 고민해 볼게.'
  },
  karin: {
    id: 'karin', name: '카린', en: 'KARIN', gen: 3, team: 'neon_blade',
    affinity: 'cool', trait: 'friendly',
    origin: '네온☆블레이드 멤버', role: '테크노 서포터 · 쿨 템포',
    colorName: '일렉트릭 인디고', color: '#6366f1', accent: '#dbe0ff', deep: '#3730a3',
    sprite: './assets/karin.png', unlockChapter: 0, recruitType: 'rival', recruitCost: 3,
    quote: '우와, 대반 무대 재밌다! 서로 팬들 뺏고 뺏기는 게 묘미지~',
    skillName: '쿨 다운 템포', skillDesc: '장애물 낙하 속도 25% 감속 + 주기적 실드 보강',
    legacyDesc: '졸업 응원: 영구 점수 +8% · 쿨 리듬 가호',
    profile: '네온☆블레이드의 사교적인 분위기 메이커. 쿨하게 배웅해 주면 호감도가 쑥쑥 오른다.',
    waverQuote: '방금 츄시랑 눈 마주쳤을 때… 나도 모르게 같이 춤출 뻔했어!',
    acceptQuote: '에헤헤, 좋아! 말랑☆스타즈로 이적해서 같이 신나게 뛰어볼래!',
    rejectQuote: '마음은 흔들리지만… 레이나 언니 두고 지금 당장은 못 가겠어. 미안해!',
    releaseQuote: '고마워 츄시! 이렇게 잘 배웅해 주니까 진짜 말랑☆스타즈가 좋아지네~ ♥'
  },
  scarlet: {
    id: 'scarlet', name: '스칼렛', en: 'SCARLET', gen: 3, team: 'crimson_hearts',
    affinity: 'passion', trait: 'stageholic',
    origin: '크림슨♥하츠 리더', role: '블레이즈 록 여왕 · 화염 보컬',
    colorName: '블레이즈 레드', color: '#ff2e55', accent: '#ffc9d4', deep: '#a30d2b',
    sprite: './assets/scarlet.png', unlockChapter: 0, recruitType: 'rival', recruitCost: 4,
    quote: '객석을 불태울 각오 없으면 무대에서 내려와! 록 스피릿 폭발!!',
    skillName: '블레이즈 록 웨이브', skillDesc: '관통 화염 하트 발사 + 피버/UO 충전 +25%',
    legacyDesc: '졸업 응원: 영구 점수 +8% · 불꽃 앙코르',
    profile: '성수 록 클럽의 여왕. 무대 위 뜨거운 혼에 반하면 곧바로 의기투합하는 열혈 리더.',
    waverQuote: '크흐… 이런 뜨거운 대반은 처음이야! 네 옆에서 노래하면 얼마나 미칠까?',
    acceptQuote: '결정했어! 크림슨의 불꽃을 말랑☆스타즈에 합칠게! 아레나를 태워버리자!!',
    rejectQuote: '아직 내 기타가 여기서 끝낼 수 없대! 한 번 더 붙어서 나를 꺾어봐!',
    releaseQuote: '하하! 화끈하게 보내주네! 마음에 들었어, 다음엔 훨씬 호의적으로 얘기해 보자고!'
  },
  ruby: {
    id: 'ruby', name: '루비', en: 'RUBY', gen: 3, team: 'crimson_hearts',
    affinity: 'pop', trait: 'magnet',
    origin: '크림슨♥하츠 멤버', role: '오시헨 마스터 · 매혹 기타리스트',
    colorName: '골드 마젠타', color: '#e838b5', accent: '#ffd4f2', deep: '#961572',
    sprite: './assets/ruby.png', unlockChapter: 0, recruitType: 'rival', recruitCost: 3,
    quote: '어머, 네 팬들 벌써 나한테 흔들리는데? 오시헨은 못 참지~',
    skillName: '유혹의 기타 솔로', skillDesc: '오시헨·DD 오타 즉석 매혹(×2 대미지) + 보스전 오타 탈취 +35%',
    legacyDesc: '졸업 응원: 영구 점수 +8% · 매혹 오라 전수',
    profile: '오타들의 마음을 단숨에 흔드는 오시헨 브레이커. 영입하면 반대로 적 팬들을 싹쓸이한다!',
    waverQuote: '어라? 남의 팬만 뺏다가 내가 말랑☆스타즈한테 입덕하게 생겼네…',
    acceptQuote: '어머 좋아! 이적 도장 쾅! 이제 다른 팀 오타들 내가 전부 뺏어와 줄게~ ♥',
    rejectQuote: '후훗, 그렇게 쉽게 넘어갈 줄 알았어? 조금만 더 나를 설레게 해봐!',
    releaseQuote: '쿨하게 놔주니까 오히려 더 신경 쓰이잖아~ 다음엔 먼저 연락할지도 몰라?'
  },
  serena: {
    id: 'serena', name: '세레나', en: 'SERENA', gen: 3, team: 'eclipse_moon',
    affinity: 'mystic', trait: 'loyalty',
    origin: '이클립스✦문 여제', role: '문라이트 여제 · 성좌 지휘자',
    colorName: '문라이트 바이올렛', color: '#9d4edd', accent: '#ebd4ff', deep: '#5a189a',
    sprite: './assets/serena.png', unlockChapter: 0, recruitType: 'rival', recruitCost: 5,
    quote: '달빛 아래 모든 킹블은 고요히 춤출 뿐… 정점의 품격을 보여주지.',
    skillName: '이클립스 문 빔', skillDesc: '10초마다 보라빛 성좌 광역 폭격 + 전체 점수 +25%',
    legacyDesc: '졸업 응원: 영구 점수 +8% · 여제의 품격',
    profile: '그랜드 아레나의 절대 여제. 의리파라 첫 영입은 어렵지만, 호감을 쌓아 영입하면 최강 전력이 된다!',
    waverQuote: '…믿기지 않아. 달빛을 넘어선 너희의 햇살, 가까이에서 지켜보고 싶어졌어.',
    acceptQuote: '이클립스의 왕관을 내려놓고 너희와 함께 걷겠어. 새로운 전설을 쓰자, 츄시.',
    rejectQuote: '여제가 단 한 번의 패배로 팀을 떠날 수는 없어. 다시 만날 때 네 진심을 증명해.',
    releaseQuote: '승자의 예의를 아는구나… 그 품격에 경의를 표하마. 다음에 다시 대화하자.'
  },
  noa: {
    id: 'noa', name: '노아', en: 'NOA', gen: 3, team: 'eclipse_moon',
    affinity: 'mystic', trait: 'friendly',
    origin: '이클립스✦문 멤버', role: '에메랄드 수호자 · 앙코르 실더',
    colorName: '실버 에메랄드', color: '#2ec4b6', accent: '#cbfbf5', deep: '#0f766e',
    sprite: './assets/noa.png', unlockChapter: 0, recruitType: 'rival', recruitCost: 3,
    quote: '고요한 달빛 실드 너머로… 말랑☆스타즈의 따뜻한 웃음이 들려요.',
    skillName: '미스틱 앙코르 실드', skillDesc: '주기적 실드 생성 + 오타 입덕 관객 수 +35%',
    legacyDesc: '졸업 응원: 영구 점수 +8% · 에메랄드 축복',
    profile: '이클립스✦문의 상냥한 수호자. 사교적인 성격 덕에 배웅으로 호감도를 쌓으면 기쁘게 합류한다.',
    waverQuote: '말랑☆스타즈 대기실은 언제나 웃음소리가 가득하네요… 저도 함께하고 싶어요.',
    acceptQuote: '기꺼이 이적할게요! 제 에메랄드 실드로 츄시와 동료들을 지켜드릴게요~',
    rejectQuote: '조금만 더 생각할 시간을 주세요… 아직 세레나 님께 인사를 못 드렸거든요.',
    releaseQuote: '따뜻하게 배웅해 주셔서 감사해요! 다음 무대 뒤에서 꼭 다시 이야기 나눠요 ♥'
  }
});

export const IDOL_IDS = Object.freeze(Object.keys(IDOLS));
export const NEW_GEN_IDS = Object.freeze(['sora', 'coco', 'yuzu', 'berry', 'miyu']);
export const RIVAL_IDOL_IDS = Object.freeze(['reina', 'karin', 'scarlet', 'ruby', 'serena', 'noa']);

export const MEMBER_STATUS_META = Object.freeze({
  locked: { label: '스카우트 대기', color: '#64748b', icon: '🔒' },
  rival: { label: '라이벌 팀 소속', color: '#f43f5e', icon: '⚔️' },
  active: { label: '현역 활동중', color: '#4de1d6', icon: '✨' },
  hiatus: { label: '휴지 (충전중)', color: '#f59e0b', icon: '🌙' },
  graduated: { label: '졸업 (레전드)', color: '#ffd83b', icon: '🎓' },
  transferred: { label: '타 팀 이적중', color: '#60a5fa', icon: '✈️' },
  released: { label: '방출 (계약종료)', color: '#f43f5e', icon: '📢' }
});

export const DECK_SYNERGIES = Object.freeze([
  {
    id: 'original_4', name: '오리지널 1기 완전체',
    desc: '루나 + 모모 + 라비 · 유닛 피버 +1.5초 & 점수 ×1.25',
    check: squad => ['luna', 'momo', 'rabi'].every(id => squad.includes(id)),
    bonus: { scoreMult: 1.25, feverDurationAdd: 1.5 }
  },
  {
    id: 'new_regime', name: '신체제 올스타',
    desc: '신규/이적 멤버 2인 이상 · 시작 킹블 Lv.2 & 입덕 +30%',
    check: squad => squad.filter(id => NEW_GEN_IDS.includes(id) || RIVAL_IDOL_IDS.includes(id)).length >= 2,
    bonus: { startKingbladeLv: 2, fanMult: 1.3 }
  },
  {
    id: 'firepower', name: '화력 폭격 덱',
    desc: '모모·소라·베리·스칼렛 중 2인+ · 레스 화력 +30%',
    check: squad => ['momo', 'sora', 'berry', 'scarlet'].filter(id => squad.includes(id)).length >= 2,
    bonus: { powerMult: 1.3 }
  },
  {
    id: 'fever_rush', name: '무한 UO 피버 덱',
    desc: '코코 + 유즈 (또는 스칼렛) · 피버 +35% & 믹스 콜 1.5배',
    check: squad => (squad.includes('coco') && squad.includes('yuzu')) || (squad.includes('coco') && squad.includes('scarlet')),
    bonus: { feverGainMult: 1.35, mixDurationMult: 1.5 }
  },
  {
    id: 'healing_shield', name: '철벽 힐링 덱',
    desc: '루나·미유·노아·카린 중 2인+ · 시작 실드 2개 & 점수 ×1.15',
    check: squad => ['luna', 'miyu', 'noa', 'karin'].filter(id => squad.includes(id)).length >= 2,
    bonus: { startShield: 2, scoreMult: 1.15 }
  },
  {
    id: 'rival_conqueror', name: '라이벌 영입 연합군',
    desc: '라이벌 팀 출신 2인 이상 · 보스전 화력 +35% & 점수 ×1.3!',
    check: squad => squad.filter(id => RIVAL_IDOL_IDS.includes(id)).length >= 2,
    bonus: { bossDmgMult: 1.35, scoreMult: 1.3 }
  },
  {
    id: 'grand_harmony', name: '4속성 그랜드 하모니',
    desc: '서로 다른 4가지 속성 편성 · 모든 점수 ×1.35 & 입덕 +25%!',
    check: squad => new Set(squad.map(id => IDOLS[id]?.affinity).filter(Boolean)).size >= 4,
    bonus: { scoreMult: 1.35, fanMult: 1.25 }
  }
]);

export function evaluateSynergies(squad = ['chusi']) {
  return DECK_SYNERGIES.filter(syn => syn.check(squad));
}

// ==================== 12 OTAKU TYPES (with Affinities & Oshihen Mechanics!) ====================
export const OTAKU_TYPES = Object.freeze({
  oshi: {
    id: 'oshi', name: '츄시오시 (단오시)', badge: '노랑 킹블 · 충성',
    affinity: 'sun', oshihenRisk: 0.1, sprite: './assets/otaku_oshi.png',
    color: '#ffd83b', shirt: '#ffcb2b', hp: 1, points: 120, feverGain: 9, fansGain: 1, speed: 145, radius: 26,
    lines: ['츄시야!!', '평생 단오시!', '눈 마주쳤어!!', '신체제 최고야!'],
    desc: '노랑 킹블을 힘차게 흔드는 충성 단오시. 오시헨 유혹에도 절대 흔들리지 않아요!'
  },
  jijang: {
    id: 'jijang', name: '지장 오타 (팔짱 팬)', badge: '입덕 목표',
    affinity: 'cool', oshihenRisk: 0.25, sprite: './assets/otaku_jijang.png',
    color: '#9aa4b8', shirt: '#394154', hp: 3, points: 340, feverGain: 15, fansGain: 3, speed: 118, radius: 29,
    lines: ['…어? 잘하네?', '입덕 완료!!', '오늘부터 츄시오시!', '신멤버 누구야?!'],
    desc: '처음엔 팔짱 끼고 무표정으로 서 있지만, 집중 레스 3방이면 노랑 킹블을 켜고 입덕!'
  },
  dd: {
    id: 'dd', name: 'DD 오타 (변색 킹블)', badge: '타이밍 저격',
    affinity: 'pop', oshihenRisk: 0.85,
    color: '#ff6ba9', shirt: '#4c3f6e', hp: 2, points: 280, feverGain: 14, fansGain: 2, speed: 136, radius: 27,
    lines: ['지금은 노랑!', '저격 레스 당했다!', '오시변 확정!!', '다 좋아도 오늘은 츄시!'],
    desc: '킹블 색을 쉴 새 없이 바꾸는 DD 오타. 현재 편성 멤버 색일 때 맞추면 PERFECT ×2!'
  },
  mix: {
    id: 'mix', name: '믹스 대장 (콜 리더)', badge: '콜 체인 버프',
    affinity: 'passion', oshihenRisk: 0.35, sprite: './assets/otaku_mix.png',
    color: '#ff8a3d', shirt: '#d9483b', hp: 2, points: 260, feverGain: 20, fansGain: 2, speed: 132, radius: 28,
    lines: ['타이가! 파이어!', '사이바! 화이바!', '다이버! 바이바!', '쟈쟈!! 앙코르!!'],
    desc: '양손 킹블과 타올로 객석 콜을 이끄는 리더! 만족시키면 콜 체인 연사력·스피드 급상승!'
  },
  uo_fan: {
    id: 'uo_fan', name: 'UO 장인 (울트라 오렌지)', badge: '즉발 버스트',
    affinity: 'passion', oshihenRisk: 0.3,
    color: '#ff7b00', shirt: '#ff9c2a', hp: 2, points: 420, feverGain: 30, fansGain: 4, speed: 155, radius: 28,
    lines: ['지금이다—!!', 'UO 빠직!!', '오렌지 바다 가자!', '클라이맥스다!!'],
    desc: '울트라 오렌지를 잔뜩 챙겨온 레어 오타! 만족 시 즉시 주황빛 UO 버스트 발동!'
  },
  frontrow: {
    id: 'frontrow', name: '최전열 우치와 오타', badge: '클라이맥스 보스',
    affinity: 'sun', oshihenRisk: 0.2,
    color: '#ffe36e', shirt: '#ff4f8b', hp: 14, points: 1400, feverGain: 35, fansGain: 12, speed: 80, radius: 44,
    lines: ['체키 10장 갈게요!!', '최전열 사수 완료!', '오늘 레전드 무대!!', '전원 입덕이다!!'],
    desc: '거대 우치와를 들고 최전열에서 열광하는 보스급 오타! 황금 체키권을 대량 드롭합니다.'
  },
  // --- NEW 6 OTAKU TYPES! ---
  oshihen: {
    id: 'oshihen', name: '오시헨 방랑 오타', badge: '오시헨 쟁탈!',
    affinity: 'pop', oshihenRisk: 1.0,
    color: '#f472b6', shirt: '#7c2d6e', hp: 2, points: 360, feverGain: 18, fansGain: 4, speed: 142, radius: 27,
    lines: ['어? 말랑☆스타즈로 오시헨!', '방금 레스 심쿵!!', '바로 갈아탑니다!!', '이 팀이 찐이네!'],
    desc: '양쪽 팀 사이를 오가는 오시헨 방랑 오타! 보스전에서 빨리 입덕시키면 점유율이 크게 오르지만 놓치면 적에게 뺏깁니다!'
  },
  cheki_whale: {
    id: 'cheki_whale', name: '체키 폭격 부호 오타', badge: '체키권 드롭!',
    affinity: 'mystic', oshihenRisk: 0.4, sprite: './assets/otaku_cheki_whale.png',
    color: '#fbbf24', shirt: '#43255e', hp: 3, points: 520, feverGain: 20, fansGain: 5, speed: 112, radius: 30,
    lines: ['전 멤버 5장씩이요!!', '체키권 싹쓸이!!', '오늘 한도 풀었어요!', '투샷 10장 예약!!'],
    desc: '체키권 다발을 들고 등장하는 VIP 부호 오타! 만족시키면 반드시 황금 체키권을 드롭합니다!'
  },
  camera: {
    id: 'camera', name: '찍덕 (대포 카메라)', badge: '셔터 타이밍 ×2.5',
    affinity: 'cool', oshihenRisk: 0.45, sprite: './assets/otaku_camera.png',
    color: '#38bdf8', shirt: '#1e3a5f', hp: 2, points: 380, feverGain: 18, fansGain: 3, speed: 126, radius: 28,
    lines: ['레전드 직캠 떴다!!', '초점 완벽! 찰칵!', '10만 뷰 확정!!', '보정 없이 원본 각!'],
    desc: '대포 카메라를 든 찍덕 오타! 초점 링이 반짝일 때 레스를 맞추면 베스트샷(×2.5 점수)!'
  },
  newbie: {
    id: 'newbie', name: '신규 머글 관객', badge: '초스피드 입덕',
    affinity: 'sun', oshihenRisk: 0.75,
    color: '#86efac', shirt: '#2f6f52', hp: 1, points: 160, feverGain: 12, fansGain: 2, speed: 138, radius: 25,
    lines: ['지나가다 입덕했어요!', '지하돌 처음인데 재밌다!', '킹블 하나 살래요!', '다음 공연 언제예요?!'],
    desc: '우연히 들렀다가 눈을 반짝이는 신규 유입 관객! 한 방에 쉽게 입덕하지만 라이벌 유혹에도 약해요.'
  },
  kogi: {
    id: 'kogi', name: '고인물 원조 오타', badge: '초강력 충성 버프',
    affinity: 'mystic', oshihenRisk: 0.0, sprite: './assets/otaku_kogi.png',
    color: '#c084fc', shirt: '#2b1b47', hp: 4, points: 620, feverGain: 26, fansGain: 6, speed: 105, radius: 31,
    lines: ['1기 지하 시절부터 봤지…', '초심 그대로군, 합격!', '평생 충성이다!!', '역대급 무대 인정!'],
    desc: '까다로운 안목의 고인물 원조 오타! 레스 4발로 입덕시키면 오시헨 완전 면역 + 대량 피버 & 점유율 급상승!'
  },
  overseas: {
    id: 'overseas', name: '원정 해외 오타', badge: '글로벌 팬덤',
    affinity: 'passion', oshihenRisk: 0.35,
    color: '#fb7185', shirt: '#9f1239', hp: 2, points: 480, feverGain: 22, fansGain: 5, speed: 152, radius: 28,
    lines: ['K-IDOL NUMBER ONE!!', 'FLYING TO SEOUL!!', 'CHUSI DAISUKI!!', 'BEST LIVE EVER!!'],
    desc: '비행기 타고 날아온 열정 해외 원정 오타! 빠르게 좌우로 움직이며 만족 시 대량 관객과 점수를 안겨줍니다.'
  },
  neka: {
    id: 'neka', name: '전설의 오타 「네카」', badge: '👑 VIP 키 오타 · 위치 주목!',
    affinity: 'pop', oshihenRisk: 0.95, sprite: './assets/otaku_neka.png',
    color: '#ffdf4d', shirt: '#1d1042', hp: 5, points: 1200, feverGain: 32, fansGain: 15, speed: 92, radius: 33,
    lines: ['네카의 위치를 찾아냈구나!!', '내 오시는 츄시야!!', '이 구역은 말랑☆스타즈 거다!!', '황금 킹블 풀파워!!'],
    desc: '라이브 업계 전설의 VIP 키 오타 「네카」! 객석 구역을 옮겨 다니며 어느 팀에 마음을 줄지 지켜본다. 네카의 위치를 포착해 먼저 입덕시키면 점유율 +18% & 황금 체키를 얻지만, 라이벌에게 유혹당하면 점유율 -18% 대위기!'
  }
});

export const OTAKU_IDS = Object.freeze(Object.keys(OTAKU_TYPES));

// Live Otaku Emotional Arc (초기 → 동요/흔들림 → 라이벌 유혹 → 구출 → 완전 입덕 → 오시헨 뺏김)
export const OTAKU_MOODS = Object.freeze({
  oshi: {
    init: ['💛 오늘도 최전열!', '💛 츄시만 보러 왔어'],
    wavering: ['💛 더 가까이 와줘!'],
    tempted: ['😰 잠깐, 저쪽 조명 뭐야?!'],
    rescued: ['😤 역시 내 오시는 츄시뿐!!'],
    converted: ['😍 평생 노랑 킹블!!', '😍 츄시 최고야!!']
  },
  jijang: {
    init: ['😑 신인인가… 팔짱', '😑 별로 기대 안 함'],
    wavering: ['😳 어…? 눈 마주쳤어!', '😳 심장 왜 뛰지…?'],
    tempted: ['😰 라이벌이 더 잘하는 듯?'],
    rescued: ['😤 아니야, 진심이 느껴졌어!'],
    converted: ['😍 입덕 완료!! 킹블 사야지!', '😍 오늘부터 츄시오시!!']
  },
  dd: {
    init: ['🤔 오늘 무슨 색 켜지?', '🤔 다 예뻐서 고민 중'],
    wavering: ['💓 잠깐, 노랑이 제일 빛나!'],
    tempted: ['😰 저쪽 팀 색으로 바꿀까?'],
    rescued: ['😤 오시변 취소! 여기 고정!!'],
    converted: ['😍 오늘은 말랑☆스타즈 고정!', '😍 저격 레스 심쿵!!']
  },
  oshihen: {
    init: ['👀 저쪽 팀도 예쁜데…', '👀 어디로 갈아탈까?'],
    wavering: ['💓 앗, 방금 윙크에 흔들려!'],
    tempted: ['😰 라이벌 카리스마 미쳤다…!'],
    rescued: ['😤 맘 정했어! 말랑으로 오시헨!'],
    converted: ['😍 오시헨 완료! 여기 뼈 묻는다!', '😍 이 팀이 진짜였어!!']
  },
  cheki_whale: {
    init: ['💳 지갑 열 가치 있나?', '💳 누구 체키 찍을까'],
    wavering: ['🤩 지갑이 저절로 열리는데?!', '🤩 전 멤버 투샷 각이다!'],
    tempted: ['😰 라이벌 굿즈가 탐나네…'],
    rescued: ['😤 한도 해제! 말랑에 올인!!'],
    converted: ['😍 체키 10장 결제 완료!!', '😍 오늘 굿즈 싹쓸이!!']
  },
  camera: {
    init: ['📸 각도 잡는 중…', '📸 언제 윙크하지?'],
    wavering: ['⚡ 지금이다!! 셔터 연사!!'],
    tempted: ['😰 라이벌 쪽 구도가 좋은데?'],
    rescued: ['😤 최고의 컷은 역시 츄시야!!'],
    converted: ['😍 레전드 직캠 10만 뷰 각!!', '😍 보정 없이 원본 저장!!']
  },
  newbie: {
    init: ['😮 지하돌 처음 와봐요!', '😮 와 소리 진짜 크다!'],
    wavering: ['💓 우와 나한테 손 흔들었어!'],
    tempted: ['😰 저쪽 언니가 부르는데…?'],
    rescued: ['😤 첫 입덕은 역시 여기로!!'],
    converted: ['😍 첫 공연에 완전 입덕!!', '😍 다음 라이브 또 올게요!!']
  },
  kogi: {
    init: ['🧐 1기 초심 있나 보자', '🧐 라이브 실력 채점 중…'],
    wavering: ['😲 오… 실력이 엄청 늘었네?', '😲 이 텐션, 진짜다…!'],
    tempted: ['😰 라이벌도 만만치 않군…'],
    rescued: ['😤 그래, 이 맛에 덕질하지!!'],
    converted: ['😍 합격!! 평생 충성한다!!', '😍 역대급 전설 무대 인정!!']
  },
  overseas: {
    init: ['✈️ SEOUL LIVE CHECK!', '✈️ WHO IS CENTER?'],
    wavering: ['💓 OMG SO CUTE!!'],
    tempted: ['😰 RIVAL TEAM COOL TOO…'],
    rescued: ['😤 CHUSI NUMBER ONE!!'],
    converted: ['😍 BEST K-IDOL EVER!!', '😍 FLYING AGAIN NEXT MONTH!!']
  },
  mix: {
    init: ['🔥 목 푸는 중… 아아!', '🔥 콜 넣을 준비 완료!'],
    wavering: ['🔥 슬슬 터뜨려볼까!!'],
    tempted: ['😰 라이벌 쪽 비트가 센데?'],
    rescued: ['😤 우리 팀 콜이 제일 크다!!'],
    converted: ['😍 타이가! 파이어! 사이바!!']
  },
  uo_fan: {
    init: ['🧡 UO 꺾을 각 재는 중…'],
    wavering: ['🧡 지금 꺾을까?! 두근두근!'],
    tempted: ['😰 저쪽 클라이맥스인가?!'],
    rescued: ['😤 지금이 진짜 클라이맥스!!'],
    converted: ['😍 UO 빠직!! 오렌지 바다!!']
  },
  frontrow: {
    init: ['👑 최전열 사수 완료!'],
    wavering: ['💓 심장이 터질 것 같아!'],
    tempted: ['😰 밀리면 안 돼!'],
    rescued: ['😤 최전열은 내 거다!!'],
    converted: ['😍 오늘 레전드! 체키 10장!!']
  },
  neka: {
    init: ['👑 오늘은 어느 자리가 명당이지…?', '👑 자, 내 위치를 제일 먼저 찾을 팀은?'],
    wavering: ['😳 어?! 츄시가 내 자리 바로 찾았어!!', '😳 이 시선 고정… 심장 뛰는데?!'],
    tempted: ['😰 라이벌이 내 구역으로 왔어… 흔들려!!', '😰 이쪽 무대 연출도 미쳤는데?!'],
    rescued: ['😤 역시 내 위치를 먼저 찾는 건 츄시야!!', '😤 유혹 거절! 네카는 말랑☆스타즈 편!!'],
    converted: ['😍 결정했어!! 네카의 오시는 츄시야!!', '😍 황금 킹블 점등!! 말랑☆스타즈 완승!!']
  }
});

export const ITEM_TYPES = Object.freeze({
  kingblade: { id: 'kingblade', name: '노랑 킹블레이드', short: '킹블 UP', color: '#ffd83b', accent: '#fff9c4', sound: '딸깍! 반짝!', desc: '레스 발사 단계를 Lv.1 싱글 → Lv.4 레인보우 킹블까지 강화합니다.' },
  uo: { id: 'uo', name: '울트라 오렌지 (UO)', short: 'UO 버스트!', color: '#ff7b00', accent: '#ffd8a8', sound: '빠직! 화르륵!', desc: '3.8초간 주황빛 초고속 무적 돌진 + 장애물 파괴 + 보스전 점유율 급상승!' },
  cheki: { id: 'cheki', name: '황금 체키권', short: '체키권 +1', color: '#ff74b8', accent: '#ffe0f0', sound: '찰칵! 위잉~', desc: '체키회 보너스 배율 UP & 5장마다 스카우트 티켓 +1 획득!' },
  flyer: { id: 'flyer', name: '공연 플라이어', short: '홍보 자석!', color: '#4de1d6', accent: '#d4fffb', sound: '팔랑, 슈웅!', desc: '5.5초간 강력한 자석 효과로 주변 아이템과 체키권을 빨아들입니다.' },
  mic: { id: 'mic', name: '무대 인이어 & 마이크', short: '실드 ON', color: '#8ec5ff', accent: '#e2f1ff', sound: '톡톡, 아-아-', desc: '음향 사고나 라이벌 탄막을 1회 방어하는 실드를 생성합니다.' },
  honey: { id: 'honey', name: '따뜻한 꿀물', short: '컨디션 회복', color: '#ffbe4d', accent: '#fff1cc', sound: '꿀꺽, 포근', desc: '잃어버린 컨디션 하트를 1칸 회복합니다.' }
});

export const ITEM_IDS = Object.freeze(Object.keys(ITEM_TYPES));

export const HAZARD_TYPES = Object.freeze({
  cable: { id: 'cable', name: '꼬인 마이크 케이블', color: '#ff526b', width: 112, height: 22, warning: '발밑 케이블 주의!' },
  coffee: { id: 'coffee', name: '엎질러진 아아', color: '#8c5a3c', width: 78, height: 44, warning: '아아 미끄럼 주의!' },
  howling: { id: 'howling', name: '음향 하우링 파동', color: '#ff3b5c', width: 126, height: 30, warning: '삐— 하우링!' },
  barrier: { id: 'barrier', name: '촬영 금지 바리케이드', color: '#ffb703', width: 104, height: 34, warning: '스태프 배리어!' },
  rival_wave: { id: 'rival_wave', name: '라이벌 매혹 파동', color: '#e838b5', width: 72, height: 24, warning: '오시헨 유혹 파동!' }
});

export const CHEKI_POSES = Object.freeze([
  { label: '윙크 하트!', emoji: '💛', bonus: 90 },
  { label: '볼하트 뿅!', emoji: '🫶', bonus: 110 },
  { label: '꽃받침 레스!', emoji: '🌸', bonus: 100 },
  { label: '킹블 크로스!', emoji: '✨', bonus: 130 },
  { label: '고양이 귀!', emoji: '🐱', bonus: 115 },
  { label: '손키스 팡!', emoji: '💫', bonus: 140 }
]);

export const IDOL_LEVEL_MAX = 5;
export const IDOL_LEVEL_COSTS = Object.freeze([0, 0, 40, 90, 160, 250]);

export const GOODS_COLLECTION = Object.freeze([
  { id: 'first_kingblade', name: '츄시 첫 레몬 킹블', tag: '굿즈', color: '#ffd83b', desc: '배터리 뚜껑에 노랑 스티커를 붙인 추억의 첫 킹블.', equipLabel: '시작 킹블 Lv.2', equipBonus: { startKingbladeLv: 2 } },
  { id: 'ch1_cheki', name: '홍대 지하 2층 첫 핀체키', tag: '체키', color: '#ffe074', desc: '관객 3명으로 시작해 전원 입덕에 성공한 전설의 첫 라이브 체키!', equipLabel: '입덕 관객 +15%', equipBonus: { fanMult: 1.15 } },
  { id: 'rain_flyer', name: '빗방울 묻은 손글씨 플라이어', tag: '굿즈', color: '#4de1d6', desc: '홍대 골목에서 루나와 처음 눈을 맞췄던 손글씨 공연 전단지.', equipLabel: '피버 충전 +15%', equipBonus: { feverGainMult: 1.15 } },
  { id: 'luna_duet_cheki', name: '츄시×루나 투샷 체키', tag: '체키', color: '#4de1d6', desc: '음향 하우링을 무반주로 뚫어낸 뒤 대기실에서 찍은 투샷!', equipLabel: '시작 실드 +1', equipBonus: { startShield: 1 } },
  { id: 'momo_dance_cheki', name: '모모의 데코 핑크 란체키', tag: '체키', color: '#ff6ba9', desc: '모모가 반짝이 펜으로 하트를 스무 개 그려준 애정 가득 체키.', equipLabel: '전체 화력 +12%', equipBonus: { powerMult: 1.12 } },
  { id: 'rabi_magic_towel', name: '말랑☆스타즈 슬로건 타올', tag: '굿즈', color: '#b685ff', desc: '네 멤버의 컬러가 이어진 첫 공식 굿즈!', equipLabel: '콜 지속 +25%', equipBonus: { mixDurationMult: 1.25 } },
  { id: 'soldout_encore_cheki', name: '단독 만석 앙코르 단체 체키', tag: '스페셜 체키', color: '#ff9e2c', desc: '오렌지빛 UO 바다를 등지고 함께 찍은 기적의 단체 체키!', equipLabel: '피버 +1.5초', equipBonus: { feverDurationAdd: 1.5 } },
  { id: 'endless_star_acrylic', name: '무한 투어 홀로그램 아크릴', tag: '레어 굿즈', color: '#79c5ff', desc: '무한 앙코르 투어 웨이브 3 돌파 한정판 아크릴 스탠드.', equipLabel: '점수 +15%', equipBonus: { scoreMult: 1.15 } },
  { id: 'new_regime_poster', name: '신체제(新体制) 피로연 포스터', tag: '신체제', color: '#4f8dff', desc: '말랑☆스타즈 신체제 개막 공식 기념 포스터!', equipLabel: '보스 화력 +15%', equipBonus: { bossDmgMult: 1.15 } },
  { id: 'graduation_bouquet_cheki', name: '눈물의 졸업 라이브 꽃다발 체키', tag: '레전드 체키', color: '#ffd83b', desc: '박수 속에 전당 입성한 졸업 멤버의 마지막 앙코르 꽃다발 체키.', equipLabel: '점수 +18%', equipBonus: { scoreMult: 1.18 } },
  { id: 'legend_100k_crown', name: '10만점 돌파 레전드 왕관 킹블', tag: '명예 굿즈', color: '#ff8a2b', desc: '10만점의 벽을 넘어선 찐 오타 프로듀서 헌정 황금 왕관 킹블!', equipLabel: '점수 +20% · 화력 +10%', equipBonus: { scoreMult: 1.2, powerMult: 1.1 } },
  { id: 'neon_victory_cheki', name: '네온☆블레이드 대반 승리 체키', tag: '대반 기념', color: '#00d4ff', desc: '홍대 사이버 결전에서 네온☆블레이드를 꺾은 합동 기념 체키!', equipLabel: '보스 화력 +18%', equipBonus: { bossDmgMult: 1.18 } },
  { id: 'crimson_victory_cheki', name: '크림슨♥하츠 록 아레나 체키', tag: '대반 기념', color: '#ff2e55', desc: '성수 록 아레나에서 스칼렛과 불꽃 승부를 마친 뒤 찍은 체키!', equipLabel: '시작 피버 +30%', equipBonus: { startFever: 30 } },
  { id: 'eclipse_crown_cheki', name: '그랜드 아레나 왕좌 정복 체키', tag: '최종 전설', color: '#9d4edd', desc: 'CH.20 이클립스✦문을 넘어 지하돌 정점에 오른 전설의 왕관 체키!', equipLabel: '보스 +25% · 실드 +1', equipBonus: { bossDmgMult: 1.25, startShield: 1 } },
  { id: 'neka_radar_pass', name: '네카 VIP 백스테이지 패스', tag: '네카 쟁탈전', color: '#ffdf4d', desc: 'ACT 5에서 달빛 미궁 속 네카의 위치를 찾아낸 팀에게 수여된 VIP 패스!', equipLabel: '네카 화력 +35%', equipBonus: { nekaDmgMult: 1.35 } },
  { id: 'neka_golden_kb', name: '네카 친필 각인 황금 킹블', tag: '네카 한정', color: '#ff9e2c', desc: '시크릿 루프탑에서 네카가 직접 건넨 "NEKA ★ CHUSI" 각인 한정판 킹블!', equipLabel: '화력 +18% · 피버 +25%', equipBonus: { powerMult: 1.18, startFever: 25 } },
  { id: 'neka_eternal_cheki', name: '네카×말랑☆스타즈 영원한 단오시 체키', tag: '시즌2 피날레', color: '#ffd83b', desc: 'CH.30 4팀 총력 쟁탈전 끝에 네카가 영원한 오시를 선언하며 남긴 전설의 체키!', equipLabel: '점수 +25% · 승부욕 +12%', equipBonus: { scoreMult: 1.25, gritBonus: 0.12 } },
  { id: 'xmas_rudolph_cheki', name: '🎄 산타 츄시 & 루돌프 성야 한정 체키', tag: '크리스마스 한정', color: '#ff4b6e', desc: '루돌프 썰매를 타고 눈꽃 성야 라이브를 돌파한 기념 크리스마스 한정 스페셜 체키!', equipLabel: '피버 +25% · 실드 +1', equipBonus: { feverGainMult: 1.25, startShield: 1 } },
  { id: 'newyear_sunrise_cheki', name: '🌅 한복 츄시 황금 해돋이 복주머니 체키', tag: '신년 한정', color: '#ffd83b', desc: '황금 해돋이 구름 썰매로 새해 첫 일출 무대를 제패한 신년 한정 기념 체키!', equipLabel: '점수 +22% · 화력 +15%', equipBonus: { scoreMult: 1.22, powerMult: 1.15 } },
  { id: 'world_sleigh_trophy', name: '🌍 월드 투어 3D 썰매 그랑프리 트로피', tag: '월드 그랑프리', color: '#4de1d6', desc: '서울·도쿄·파리·뉴욕·스위스 알프스·런던 6대 세계 도시 다운힐 레이스를 모두 1위로 제패한 전설의 트로피!', equipLabel: '점수 +25% · 피버 +25%', equipBonus: { scoreMult: 1.25, feverGainMult: 1.25 } }
]);

// Endgame 3-Round Consecutive Rival Boss Rush Configuration!
export const BOSS_RUSH_ROUNDS = Object.freeze([
  {
    round: 1,
    title: 'BOSS RUSH 1/3 · 네온☆블레이드',
    venue: '홍대 사이버 아레나 · RUSH 1',
    theme: { style: 'taiban', bgTop: '#081833', bgBottom: '#153a6e', lane: 'rgba(0,212,255,0.24)', accent: '#00d4ff', neon: '#ffd83b', floorGlow: 'rgba(0,212,255,0.34)' },
    baseSpeed: 1.3,
    nekaConfig: { enabled: true, firstDelay: 8, respawnInterval: 16, initialLane: 'left' },
    spawn: { otakuInterval: 0.66, itemInterval: 2.3, hazardInterval: 2.5, otakuWeights: { oshihen: 24, dd: 20, camera: 18, mix: 16, cheki_whale: 12, uo_fan: 10 }, hazards: ['cable', 'howling'] },
    boss: { title: 'RUSH 1 · 네온☆블레이드 「레이나」', subtitle: '사이버 쿨(COOL) 보스! 3연전 첫 관문!', kind: 'rival_team', rivalTeamId: 'neon_blade', featuredBoss: 'reina', targetSeconds: 42, difficulty: 1.18 }
  },
  {
    round: 2,
    title: 'BOSS RUSH 2/3 · 크림슨♥하츠',
    venue: '성수 록 아레나 · RUSH 2',
    theme: { style: 'taiban', bgTop: '#330812', bgBottom: '#701224', lane: 'rgba(255,46,85,0.25)', accent: '#ff2e55', neon: '#ffd83b', floorGlow: 'rgba(255,46,85,0.36)' },
    baseSpeed: 1.36,
    nekaConfig: { enabled: true, firstDelay: 7, respawnInterval: 15, initialLane: 'right' },
    spawn: { otakuInterval: 0.62, itemInterval: 2.2, hazardInterval: 2.3, otakuWeights: { oshihen: 24, mix: 20, kogi: 16, uo_fan: 16, camera: 12, cheki_whale: 12 }, hazards: ['cable', 'howling', 'barrier'] },
    boss: { title: 'RUSH 2 · 크림슨♥하츠 「스칼렛」', subtitle: '화염 록(PASSION) 보스! 멈추지 않는 2연전!', kind: 'rival_team', rivalTeamId: 'crimson_hearts', featuredBoss: 'scarlet', targetSeconds: 46, difficulty: 1.28 }
  },
  {
    round: 3,
    title: 'BOSS RUSH FINAL · 이클립스✦문',
    venue: '그랜드 파이널 돔 · RUSH FINAL',
    theme: { style: 'mainhall', bgTop: '#190830', bgBottom: '#4b1669', lane: 'rgba(255,216,59,0.28)', accent: '#ffd83b', neon: '#9d4edd', floorGlow: 'rgba(255,216,59,0.42)' },
    baseSpeed: 1.44,
    nekaConfig: { enabled: true, firstDelay: 5, respawnInterval: 13, initialLane: 'center' },
    spawn: { otakuInterval: 0.56, itemInterval: 2.1, hazardInterval: 2.1, otakuWeights: { oshihen: 24, overseas: 18, kogi: 18, cheki_whale: 16, uo_fan: 14, mix: 10 }, hazards: ['cable', 'coffee', 'howling', 'barrier'] },
    boss: { title: 'FINAL RUSH · 이클립스✦문 「세레나」', subtitle: '최후의 보스 러시! 3대 라이벌 제패 & 최단 기록에 도전!', kind: 'rival_team', rivalTeamId: 'eclipse_moon', featuredBoss: 'serena', targetSeconds: 52, difficulty: 1.4 }
  }
]);

// Roguelite In-Stage 3-Choice Encore Skill Cards (offered before Bosses / between Tour Waves!)
export const ENCORE_SKILLS = Object.freeze([
  {
    id: 'homing_hearts',
    icon: '💘',
    name: '호밍 하트 레스',
    tag: '자동 추적',
    color: '#ff6ba9',
    desc: '가장 가까운 오타·보스를 추적하는 핑크 유도 하트 추가 발사!'
  },
  {
    id: 'graze_counter',
    icon: '⚡',
    name: '그레이즈 카운터',
    tag: '회피 반격',
    color: '#38bdf8',
    desc: '그레이즈 성공 시 보스·오타를 향해 3발의 초고속 반격 레스 자동 발사!'
  },
  {
    id: 'frontrow_overdrive',
    icon: '🔥',
    name: '최전열 오버드라이브',
    tag: '근접 폭딜',
    color: '#ff9e2c',
    desc: '전방 구역 최전열 보너스가 ×1.25 → ×1.75 화력으로 대폭 각성!'
  },
  {
    id: 'shield_nova',
    icon: '🛡',
    name: '실드 노바 & 즉시 실드',
    tag: '방어 폭발',
    color: '#4de1d6',
    desc: '즉시 인이어 실드 +1! 실드 방어 시 화면의 모든 탄막을 폭파합니다!'
  },
  {
    id: 'fever_turbo',
    icon: '🌈',
    name: '무한 피버 엔진',
    tag: '피버 가속',
    color: '#ffd83b',
    desc: '피버 게이지 충전 +45% & 피버 타임 지속 시간 +1.5초 연장!'
  },
  {
    id: 'neka_magnet',
    icon: '👑',
    name: '네카 스포트라이트 록온',
    tag: '오시헨 저격',
    color: '#ffdf4d',
    desc: 'VIP 네카·오시헨 오타 대미지 ×2.0 & 입덕 시 객석 점유율 +6% 추가!'
  },
  {
    id: 'twin_laser',
    icon: '✨',
    name: '사이드 킹블 윙',
    tag: '광역 관통',
    color: '#b685ff',
    desc: '좌우 대각선으로 오타 2명을 관통하는 킹블 윙 빔 추가 발사!'
  },
  {
    id: 'encore_heal',
    icon: '🍯',
    name: '꿀물 맥스 컨디션',
    tag: '생존 강화',
    color: '#86efac',
    desc: '최대 컨디션 하트 +1 (최대 4♥) & 즉시 컨디션 ♥1 회복!'
  }
]);
