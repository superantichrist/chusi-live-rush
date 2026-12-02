export const IDOLS = Object.freeze({
  chusi: {
    id: 'chusi',
    name: '츄시',
    en: 'CHUSI',
    role: '리더 · 해피 에너자이저',
    colorName: '레몬 옐로',
    color: '#ffd83b',
    accent: '#fff5b8',
    deep: '#d69700',
    sprite: './assets/chusi.png',
    unlockChapter: 0,
    quote: '관객이 3명이어도 3만 명처럼! 오늘도 레스 폭격~!',
    skillName: '츄시 윙크 폭격',
    skillDesc: '노랑 킹블 오타 보너스 ×1.5 · 기본 부채꼴 레스 연사',
    callPhrase: '츄—시! 츄—시!',
    profile: '홍대 지하 2층 소극장에서 시작해 만석 단독 라이브를 꿈꾸는 노력파 지하돌. 특기는 3초 아이컨택으로 팔짱 낀 지장 오타 입덕시키기.'
  },
  luna: {
    id: 'luna',
    name: '루나',
    en: 'LUNA',
    role: '메인보컬 · 쿨뷰티 현실주의자',
    colorName: '민트 스카이',
    color: '#4de1d6',
    accent: '#ccfffb',
    deep: '#0e8e88',
    sprite: './assets/luna.png',
    unlockChapter: 2,
    quote: '음향 체크 끝났지? 자, 흔들리지 말고 노래하자.',
    skillName: '클리어 인이어 실드',
    skillDesc: '주기적 방어 실드 생성 + 주변 아이템·하트 자석 흡수',
    callPhrase: '루—나! 맑은 목소리!',
    profile: '빗속에서 전단지를 돌리던 츄시에게 반해 합류한 실력파 보컬. 차분해 보이지만 사실 무대 위에서 팬들 눈을 제일 꼼꼼히 맞춘다.'
  },
  momo: {
    id: 'momo',
    name: '모모',
    en: 'MOMO',
    role: '댄스 에이스 · 츤데레 굿즈 장인',
    colorName: '사쿠라 핑크',
    color: '#ff6ba9',
    accent: '#ffd4e7',
    deep: '#c42b6c',
    sprite: './assets/momo.png',
    unlockChapter: 3,
    quote: '흥, 내가 옆에 없으면 무대가 심심하잖아? 따라와!',
    skillName: '트윈 스텝 연사',
    skillDesc: '핑크 하트 추가 동시 발사 + 체키권 드롭률 대폭 상승',
    callPhrase: '모모짱! 최고야!',
    profile: '대반(타이반) 라이브에서 츄시와 불꽃 튀는 텐션 대결 끝에 의기투합한 댄스 에이스. 체키 데코와 굿즈 디자인까지 직접 맡는다.'
  },
  rabi: {
    id: 'rabi',
    name: '라비',
    en: 'RABI',
    role: '비주얼 · 4차원 오타 심리 마스터',
    colorName: '드림 라벤더',
    color: '#b685ff',
    accent: '#eadbff',
    deep: '#6e3bc4',
    sprite: './assets/rabi.png',
    unlockChapter: 4,
    quote: '저기 팔짱 낀 분… 지금 심장 뛰고 있는 거 다 보여요~',
    skillName: '컬러 싱크로 웨이브',
    skillDesc: 'DD 오타 킹블을 노랑으로 동기화 + 지장 오타 입덕 속도 2배',
    callPhrase: '라—비! 마법 걸어줘!',
    profile: '객석의 킹블 물결만 보고도 오타의 마음속을 꿰뚫어 보는 4차원 멤버. 합류와 함께 4인 완전체 「말랑☆스타즈」가 탄생한다.'
  }
});

export const IDOL_IDS = Object.freeze(['chusi', 'luna', 'momo', 'rabi']);

export const OTAKU_TYPES = Object.freeze({
  oshi: {
    id: 'oshi',
    name: '츄시오시 (단오시)',
    badge: '노랑 킹블',
    color: '#ffd83b',
    shirt: '#ffcb2b',
    hp: 1,
    points: 120,
    feverGain: 9,
    fansGain: 1,
    speed: 145,
    radius: 26,
    lines: ['츄시야!!', '오늘 의상 미쳤다!', '눈 마주쳤어!!', '노랑이 최고야!'],
    desc: '노랑 킹블을 힘차게 흔드는 든든한 단오시. 레스 한 방이면 곧장 대환호하며 피버 게이지를 듬뿍 채워줍니다.'
  },
  jijang: {
    id: 'jijang',
    name: '지장 오타 (팔짱 팬)',
    badge: '입덕 목표',
    color: '#9aa4b8',
    shirt: '#394154',
    hp: 3,
    points: 340,
    feverGain: 15,
    fansGain: 3,
    speed: 118,
    radius: 29,
    lines: ['…어? 잘하네?', '입덕 완료!!', '오늘부터 츄시오시!', '킹블 어디 뒀지?!'],
    desc: '처음엔 팔짱 끼고 무표정으로 서 있지만, 레스를 3번 이상 집중 투하하면 눈이 하트로 변하며 노랑 킹블을 켜고 입덕합니다!'
  },
  dd: {
    id: 'dd',
    name: 'DD 오타 (변색 킹블)',
    badge: '타이밍 저격',
    color: '#ff6ba9',
    shirt: '#4c3f6e',
    hp: 2,
    points: 280,
    feverGain: 14,
    fansGain: 2,
    speed: 136,
    radius: 27,
    lines: ['지금은 노랑!', '저격 레스 당했다!', '오시변 확정!!', '다 좋아도 오늘은 츄시!'],
    desc: '킹블 색을 쉴 새 없이 바꾸는 다레데모 다이스키(DD) 오타. 츄시(노랑)나 합류 동료의 색일 때 레스를 맞추면 PERFECT 저격 보너스!'
  },
  mix: {
    id: 'mix',
    name: '믹스 대장 (콜 리더)',
    badge: '콜 체인 버프',
    color: '#ff8a3d',
    shirt: '#d9483b',
    hp: 2,
    points: 260,
    feverGain: 20,
    fansGain: 2,
    speed: 132,
    radius: 28,
    lines: ['타이가! 파이어!', '사이바! 화이바!', '다이버! 바이바!', '쟈쟈!! 앙코르!!'],
    desc: '목에 타올을 두르고 양손 킹블로 객석 콜을 이끄는 분위기 메이커. 만족시키면 4초간 콜 체인 연사력·스피드 업!'
  },
  uo_fan: {
    id: 'uo_fan',
    name: 'UO 장인 (울트라 오렌지)',
    badge: '즉발 버스트',
    color: '#ff7b00',
    shirt: '#ff9c2a',
    hp: 2,
    points: 420,
    feverGain: 30,
    fansGain: 4,
    speed: 155,
    radius: 28,
    lines: ['지금이다—!!', 'UO 빠직!!', '오렌지 바다 가자!', '클라이맥스다!!'],
    desc: '주머니에 울트라 오렌지를 잔뜩 챙겨온 레어 오타! 레스를 맞추면 UO를 꺾어 무대로 투척해 즉시 주황빛 버스트를 터뜨립니다.'
  },
  frontrow: {
    id: 'frontrow',
    name: '최전열 우치와 오타',
    badge: '클라이맥스 보스',
    color: '#ffe36e',
    shirt: '#ff4f8b',
    hp: 14,
    points: 1400,
    feverGain: 35,
    fansGain: 12,
    speed: 80,
    radius: 44,
    lines: ['체키 10장 갈게요!!', '최전열 사수 완료!', '오늘 레전드 무대!!', '전원 입덕이다!!'],
    desc: '거대한 응원 부채(우치와)를 들고 최전열에서 열광하는 보스급 오타! 좌우로 움직이며 집중 레스를 요구하고, 만족 시 황금 체키권을 쏟습니다.'
  }
});

export const OTAKU_IDS = Object.freeze(Object.keys(OTAKU_TYPES));

export const ITEM_TYPES = Object.freeze({
  kingblade: {
    id: 'kingblade',
    name: '노랑 킹블레이드',
    short: '킹블 UP',
    color: '#ffd83b',
    accent: '#fff9c4',
    sound: '딸깍! 반짝!',
    desc: '레스 발사 단계를 Lv.1 싱글 → Lv.2 더블 → Lv.3 3갈래 → Lv.4 레인보우 킹블까지 강화합니다.'
  },
  uo: {
    id: 'uo',
    name: '울트라 오렌지 (UO)',
    short: 'UO 버스트!',
    color: '#ff7b00',
    accent: '#ffd8a8',
    sound: '빠직! 화르륵!',
    desc: '꺾는 순간 3.5초간 주황빛 초고속 무적 돌진! 화면 내 장애물을 날려버리고 모든 지장 오타를 즉시 입덕시킵니다.'
  },
  cheki: {
    id: 'cheki',
    name: '황금 체키권',
    short: '체키권 +1',
    color: '#ff74b8',
    accent: '#ffe0f0',
    sound: '찰칵! 위잉~',
    desc: '스테이지 종료 후 체키회 보너스 배율을 올리고, 체키 앨범과 도감을 채우는 소중한 특전권입니다.'
  },
  flyer: {
    id: 'flyer',
    name: '공연 플라이어',
    short: '홍보 자석!',
    color: '#4de1d6',
    accent: '#d4fffb',
    sound: '팔랑, 슈웅!',
    desc: '5초간 강력한 자석 효과로 주변 아이템·체키권을 빨아들이고 객석 팬 점수를 증폭시킵니다.'
  },
  mic: {
    id: 'mic',
    name: '무대 인이어 & 마이크',
    short: '실드 ON',
    color: '#8ec5ff',
    accent: '#e2f1ff',
    sound: '톡톡, 아-아-',
    desc: '음향 사고나 케이블 같은 현장 해프닝을 1회 완벽 방어하는 실드를 생성합니다.'
  },
  honey: {
    id: 'honey',
    name: '따뜻한 꿀물',
    short: '컨디션 회복',
    color: '#ffbe4d',
    accent: '#fff1cc',
    sound: '꿀꺽, 포근',
    desc: '목과 체력을 챙겨 잃어버린 컨디션 하트를 1칸 회복합니다. 이미 가득 차면 보너스 별을 줍니다.'
  }
});

export const ITEM_IDS = Object.freeze(Object.keys(ITEM_TYPES));

export const HAZARD_TYPES = Object.freeze({
  cable: {
    id: 'cable',
    name: '꼬인 마이크 케이블',
    color: '#ff526b',
    width: 112,
    height: 22,
    warning: '발밑 케이블 주의!',
    desc: '지하 라이브하우스 무대 바닥의 단골 복병. 빈 레인으로 쓱 피해 지나가세요.'
  },
  coffee: {
    id: 'coffee',
    name: '엎질러진 아아',
    color: '#8c5a3c',
    width: 78,
    height: 44,
    warning: '아아 미끄럼 주의!',
    desc: '대기실 앞 엎질러진 아이스 아메리카노. 밟으면 미끄러져 컨디션이 줄어듭니다.'
  },
  howling: {
    id: 'howling',
    name: '음향 하우링 파동',
    color: '#ff3b5c',
    width: 126,
    height: 30,
    warning: '삐— 하우링!',
    desc: '스피커에서 터지는 붉은 음파. 실드나 UO 버스트 상태라면 당당히 뚫고 나갈 수 있어요.'
  },
  barrier: {
    id: 'barrier',
    name: '촬영 금지 바리케이드',
    color: '#ffb703',
    width: 104,
    height: 34,
    warning: '스태프 배리어!',
    desc: '이동 중인 현장 스태프 바리케이드. 좌우로 피하거나 UO 버스트로 시원하게 돌파하세요.'
  }
});

export const CHEKI_POSES = Object.freeze([
  { label: '윙크 하트!', emoji: '💛', bonus: 90 },
  { label: '볼하트 뿅!', emoji: '🫶', bonus: 110 },
  { label: '꽃받침 레스!', emoji: '🌸', bonus: 100 },
  { label: '킹블 크로스!', emoji: '✨', bonus: 130 },
  { label: '고양이 귀!', emoji: '🐱', bonus: 115 },
  { label: '손키스 팡!', emoji: '💫', bonus: 140 }
]);

export const GOODS_COLLECTION = Object.freeze([
  {
    id: 'first_kingblade',
    name: '츄시 첫 레몬 킹블',
    tag: '굿즈',
    color: '#ffd83b',
    desc: '배터리 뚜껑에 노랑 스티커를 붙인 추억의 첫 킹블. 버튼 누르는 딸깍 소리가 일품.'
  },
  {
    id: 'ch1_cheki',
    name: '홍대 지하 2층 첫 핀체키',
    tag: '체키',
    color: '#ffe074',
    desc: '관객 3명으로 시작해 전원 입덕에 성공한 전설의 첫 라이브 기념 체키!'
  },
  {
    id: 'rain_flyer',
    name: '빗방울 묻은 손글씨 플라이어',
    tag: '굿즈',
    color: '#4de1d6',
    desc: '홍대 골목에서 루나와 처음 눈을 맞췄던 그날의 손글씨 공연 전단지.'
  },
  {
    id: 'luna_duet_cheki',
    name: '츄시×루나 투샷 체키',
    tag: '체키',
    color: '#4de1d6',
    desc: '음향 하우링을 무반주로 뚫어낸 뒤 대기실에서 찍은 반짝이는 민트·노랑 투샷!'
  },
  {
    id: 'momo_dance_cheki',
    name: '모모의 데코 핑크 란체키',
    tag: '체키',
    color: '#ff6ba9',
    desc: '모모가 반짝이 펜으로 하트를 스무 개나 그려준 츤데레 애정 가득 체키.'
  },
  {
    id: 'rabi_magic_towel',
    name: '말랑☆스타즈 슬로건 타올',
    tag: '굿즈',
    color: '#b685ff',
    desc: '네 멤버의 컬러가 한 줄로 이어진 첫 공식 굿즈! 믹스 대장들이 목에 두르고 다닌다.'
  },
  {
    id: 'soldout_encore_cheki',
    name: '단독 만석 앙코르 단체 체키',
    tag: '스페셜 체키',
    color: '#ff9e2c',
    desc: '객석을 가득 채운 오렌지빛 UO 바다를 등지고 4명이 함께 찍은 기적의 단체 체키!'
  },
  {
    id: 'endless_star_acrylic',
    name: '무한 투어 홀로그램 아크릴',
    tag: '레어 굿즈',
    color: '#79c5ff',
    desc: '무한 앙코르 투어에서 웨이브 3을 돌파한 팬에게만 주어지는 한정판 아크릴 스탠드.'
  }
]);

export const CHAPTERS = Object.freeze([
  {
    id: 'ch1',
    number: 1,
    title: '홍대 지하 2층, 관객은 딱 세 명',
    subtitle: '팔짱 낀 지장 오타 3인방을 입덕시켜 첫 체키 줄을 만들자!',
    venue: '홍대 지하 2층 · 스튜디오 말랑',
    theme: {
      style: 'basement',
      bgTop: '#19132b',
      bgBottom: '#2d1c45',
      lane: 'rgba(255, 216, 59, 0.14)',
      accent: '#ffd83b',
      neon: '#ff74b8',
      floorGlow: 'rgba(255, 216, 59, 0.22)'
    },
    duration: 36,
    baseSpeed: 1,
    guestIdol: null,
    unlockIdol: null,
    rewardGoods: 'ch1_cheki',
    spawn: {
      otakuInterval: 0.92,
      itemInterval: 3.1,
      hazardInterval: 3.8,
      otakuWeights: { oshi: 46, jijang: 36, dd: 8, mix: 10, uo_fan: 0 },
      hazards: ['cable', 'coffee']
    },
    boss: {
      title: '철벽 지장 오타 3인방 등장!',
      subtitle: '집중 레스로 마음을 열어 노랑 킹블을 켜게 하자!',
      kind: 'jijang_trio',
      hp: 10
    },
    preStory: [
      { speaker: 'chusi', mood: 'excited', text: '후우… 드디어 홍대 지하 2층 첫 솔로 오프닝! 무대 조명 켜졌다!' },
      { speaker: 'staff', name: '라이브하우스 매니저', text: '츄시 씨, 10초 뒤 입장입니다. 음… 오늘 객석엔 손님이 딱 세 분이네요.' },
      { speaker: 'chusi', mood: 'sparkle', text: '세 분이나 와주셨단 말이죠?! 헤헤, 관객이 3명이어도 3만 명처럼 뛰면 돼요!' },
      { speaker: 'otaku', name: '팔짱 낀 지장 오타', text: '(팔짱) …신인인가. 뭐 얼마나 잘하나 보고 가야지.' },
      { speaker: 'chusi', mood: 'wink', text: '좋아! 좌우로 빠르게 움직이면서 하트 레스 듬뿍 쏴드릴게요! 노랑 킹블 준비~!' }
    ],
    postStory: [
      { speaker: 'otaku', name: '입덕한 지장 오타', text: '…잠깐, 저 노랑이 눈 마주친 순간 심장 멎는 줄 알았어! 체키권 어디서 사요?!' },
      { speaker: 'chusi', mood: 'happy', text: '우와아!! 세 분 다 노랑 킹블 흔들어주셨어!! 첫 체키 줄이 생겼어요!!' },
      { speaker: 'staff', name: '라이브하우스 매니저', text: '오… 바닥이 들썩였는데? 다음 주 거리 홍보만 잘하면 소극장도 채우겠어.' },
      { speaker: 'chusi', mood: 'sparkle', text: '약속해요! 다음엔 더 많은 사람들 앞에서 반짝반짝 빛날게요!' }
    ]
  },
  {
    id: 'ch2',
    number: 2,
    title: '비 오는 날의 플라이어 & 민트빛 만남',
    subtitle: '홍대 거리 홍보와 음향 하우링 위기! 보컬 루나와 첫 합동 무대!',
    venue: '비 내리는 홍대 거리 → 소극장',
    theme: {
      style: 'rainstreet',
      bgTop: '#102235',
      bgBottom: '#1c3b52',
      lane: 'rgba(77, 225, 214, 0.16)',
      accent: '#4de1d6',
      neon: '#ffd83b',
      floorGlow: 'rgba(77, 225, 214, 0.24)'
    },
    duration: 42,
    baseSpeed: 1.08,
    guestIdol: 'luna',
    unlockIdol: 'luna',
    rewardGoods: 'luna_duet_cheki',
    spawn: {
      otakuInterval: 0.82,
      itemInterval: 2.9,
      hazardInterval: 3.1,
      otakuWeights: { oshi: 35, jijang: 30, dd: 15, mix: 15, uo_fan: 5 },
      hazards: ['cable', 'coffee', 'howling']
    },
    boss: {
      title: '음향 사고! 하우링 & 최전열 팬 돌파!',
      subtitle: '루나의 인이어 실드와 함께 끝까지 노래하자!',
      kind: 'frontrow_single',
      hp: 15
    },
    preStory: [
      { speaker: 'chusi', mood: 'excited', text: '비가 와도 멈출 수 없지! 안녕하세요~ 오늘 저녁 7시 지하 라이브 전단지예요!' },
      { speaker: 'luna', mood: 'cool', text: '…비 다 맞아가면서 전단지 돌리는 아이돌은 처음 보네. 목 상하면 어쩌려고.' },
      { speaker: 'chusi', mood: 'sparkle', text: '앗, 우산 나눠 써주시는 거예요? 혹시 노래하시는 분?! 목소리가 엄청 맑아요!' },
      { speaker: 'luna', mood: 'smile', text: '루나야. 마침 나도 설 무대가 필요했어. 음향 하우링만 조심하자, 옆은 내가 지킬게.' }
    ],
    postStory: [
      { speaker: 'luna', mood: 'smile', text: '휴… 스피커가 삐— 할 땐 아찔했는데, 네가 끝까지 웃으면서 레스 날려서 살았네.' },
      { speaker: 'chusi', mood: 'happy', text: '루나 언니 실드랑 보컬이 없었다면 못 버텼을걸요! 우리 둘이 팀 해요, 네?!' },
      { speaker: 'luna', mood: 'cool', text: '…뭐, 이 정도로 객석이 뜨거워진다면 나쁘지 않지. 정식으로 합류할게, 리더.' },
      { speaker: 'chusi', mood: 'wink', text: '만세!! 이제 노랑이랑 민트 킹블이 함께 빛난다!!' }
    ]
  },
  {
    id: 'ch3',
    number: 3,
    title: '대반(타이반) 라이브 전쟁! 핑크빛 스파크',
    subtitle: '합동 라이브의 열기 속, 댄스 에이스 모모와 불꽃 튀는 콜 체인!',
    venue: '네온 대반(타이반) 클럽 홀',
    theme: {
      style: 'taiban',
      bgTop: '#26102e',
      bgBottom: '#47154b',
      lane: 'rgba(255, 107, 169, 0.18)',
      accent: '#ff6ba9',
      neon: '#ffd83b',
      floorGlow: 'rgba(255, 107, 169, 0.28)'
    },
    duration: 46,
    baseSpeed: 1.15,
    guestIdol: 'momo',
    unlockIdol: 'momo',
    rewardGoods: 'momo_dance_cheki',
    spawn: {
      otakuInterval: 0.74,
      itemInterval: 2.75,
      hazardInterval: 2.8,
      otakuWeights: { oshi: 28, jijang: 24, dd: 20, mix: 20, uo_fan: 8 },
      hazards: ['cable', 'howling', 'barrier']
    },
    boss: {
      title: '대반 클라이맥스! 최전열 우치와 열전!',
      subtitle: '모모와 트윈 연사로 객석 콜을 폭발시키자!',
      kind: 'frontrow_single',
      hp: 20
    },
    preStory: [
      { speaker: 'momo', mood: 'tsun', text: '잠깐! 너희가 요즘 소문난 노랑·민트 듀오? 댄스 템포가 너무 느슨한 거 아냐?' },
      { speaker: 'chusi', mood: 'excited', text: '우와, 핑크 의상 완전 반짝여요! 대반 선배님이신가요?!' },
      { speaker: 'momo', mood: 'tsun', text: '선, 선배는 무슨! 모모야! 오늘 합동 무대 믹스 콜 누가 더 크게 터뜨리나 붙어보자고!' },
      { speaker: 'luna', mood: 'cool', text: '재밌네. 츄시, 믹스 대장 오타들을 집중 공략해서 속도를 끌어올리자.' }
    ],
    postStory: [
      { speaker: 'momo', mood: 'happy', text: '하아… 하아… 인정! 너희랑 같이 뛰니까 객석 콜 소리가 두 배는 커졌어!' },
      { speaker: 'chusi', mood: 'wink', text: '모모 님 핑크 하트 레스가 진짜 엄청 빨랐어요! 우리랑 같이 3인 유닛 해요!' },
      { speaker: 'momo', mood: 'tsun', text: '흥, 체키회 데코랑 안무 퀄리티가 걱정돼서 어쩔 수 없이 끼워주는 거니까 착각 마!' },
      { speaker: 'luna', mood: 'smile', text: '환영해, 모모. 이제 무대가 진짜 북적북적해졌네.' }
    ]
  },
  {
    id: 'ch4',
    number: 4,
    title: 'DD들의 바다와 보랏빛 마법',
    subtitle: '수백 명의 DD 오타 사이에서 우리 색을 찾아라! 4차원 멤버 라비 합류!',
    venue: '여름밤 야외 페스티벌 서브 스테이지',
    theme: {
      style: 'festival',
      bgTop: '#1a143a',
      bgBottom: '#352269',
      lane: 'rgba(182, 133, 255, 0.18)',
      accent: '#b685ff',
      neon: '#4de1d6',
      floorGlow: 'rgba(182, 133, 255, 0.3)'
    },
    duration: 50,
    baseSpeed: 1.22,
    guestIdol: 'rabi',
    unlockIdol: 'rabi',
    rewardGoods: 'rabi_magic_towel',
    spawn: {
      otakuInterval: 0.68,
      itemInterval: 2.6,
      hazardInterval: 2.55,
      otakuWeights: { oshi: 22, jijang: 20, dd: 32, mix: 16, uo_fan: 10 },
      hazards: ['cable', 'coffee', 'howling', 'barrier']
    },
    boss: {
      title: '페스 최전열 메가 우치와 보스!',
      subtitle: '라비의 컬러 싱크로로 모든 킹블을 우리 색으로!',
      kind: 'frontrow_single',
      hp: 26
    },
    preStory: [
      { speaker: 'momo', mood: 'tsun', text: '으악, 야외 페스 객석 좀 봐! 킹블 색을 1초마다 바꾸는 DD 오타들 천지잖아!' },
      { speaker: 'rabi', mood: 'dreamy', text: '후후… 색이 자주 바뀐다는 건, 그만큼 우리한테 빠질 준비가 됐다는 뜻이에요~' },
      { speaker: 'chusi', mood: 'sparkle', text: '우와?! 토끼 리본 언니는 누구예요? 분위기가 신비로워요!' },
      { speaker: 'rabi', mood: 'dreamy', text: '라비예요. 제 보랏빛 웨이브로 객석 파장을 맞춰드릴게요. 자, 4인 완전체로 나가볼까요?' }
    ],
    postStory: [
      { speaker: 'rabi', mood: 'dreamy', text: '보셨죠? DD 분들이 전부 노랑·민트·핑크·보라로 킹블을 고정했어요~' },
      { speaker: 'chusi', mood: 'happy', text: '우리 네 명 이름이 생겼어요! 「말랑☆스타즈」!! 어때요?!' },
      { speaker: 'luna', mood: 'smile', text: '귀엽고 기억에 딱 남네. 그리고 매니저님한테 연락 왔어—다음 달 단독 홀 대관이 잡혔대!' },
      { speaker: 'momo', mood: 'happy', text: '진심?! 드디어 우리만의 단독 만석 라이브다!!' }
    ]
  },
  {
    id: 'ch5',
    number: 5,
    title: '오늘 밤, 우리만의 단독 만석 라이브!',
    subtitle: '티켓 매진! 4인 완전체 포메이션과 UO 대합창으로 피날레를 장식하자!',
    venue: '스페셜 메인 홀 · SOLD OUT',
    theme: {
      style: 'mainhall',
      bgTop: '#24112c',
      bgBottom: '#4b1f3b',
      lane: 'rgba(255, 196, 61, 0.2)',
      accent: '#ffd83b',
      neon: '#ff7b00',
      floorGlow: 'rgba(255, 123, 0, 0.32)'
    },
    duration: 54,
    baseSpeed: 1.28,
    guestIdol: null,
    unlockIdol: null,
    rewardGoods: 'soldout_encore_cheki',
    spawn: {
      otakuInterval: 0.62,
      itemInterval: 2.45,
      hazardInterval: 2.4,
      otakuWeights: { oshi: 26, jijang: 20, dd: 20, mix: 20, uo_fan: 14 },
      hazards: ['cable', 'howling', 'barrier']
    },
    boss: {
      title: '앙코르 피날레! 전 객석 최전열 대합창!',
      subtitle: '말랑☆스타즈 전원 합동 피버와 UO로 기적을 완성하자!',
      kind: 'frontrow_finale',
      hp: 34
    },
    preStory: [
      { speaker: 'chusi', mood: 'excited', text: '커튼 너머 소리 들려요…? 홍대 지하 2층 세 명이었던 객석이 오늘은 꽉 찼어요!!' },
      { speaker: 'luna', mood: 'smile', text: '첫날 팔짱 끼고 있던 그 지장 오타 분도 맨 앞줄에 노랑 킹블 들고 와 계시더라.' },
      { speaker: 'momo', mood: 'happy', text: '오늘 체키 필름도 박스째 준비했어! 한 명도 안 놓치고 전원 레스 날리자!' },
      { speaker: 'rabi', mood: 'dreamy', text: '네 가지 색이 하나로 모이면… 오늘은 분명 오렌지빛 UO 바다가 열릴 거예요.' },
      { speaker: 'chusi', mood: 'wink', text: '하나, 둘, 셋— 말랑☆스타즈, 단독 만석 라이브 출발!!' }
    ],
    postStory: [
      { speaker: 'otaku', name: '만석 객석 대합창', text: '앙—코르!! 앙—코르!! 말랑☆스타즈 최고야!!' },
      { speaker: 'chusi', mood: 'happy', text: '진짜… 진짜로 해냈어요!! 노랑, 민트, 핑크, 보라, 그리고 오렌지빛까지 너무 예뻐요!!' },
      { speaker: 'luna', mood: 'smile', text: '이제부터가 진짜 시작이야. 내일도, 모레도, 무한 앙코르 투어가 기다리고 있잖아.' },
      { speaker: 'momo', mood: 'wink', text: '좋아! 매일 바뀌는 「무한 앙코르 투어」로 전국 방방곡곡 다 휩쓸어버리자!' }
    ]
  }
]);
