// 30-Chapter Grand Underground-Idol Story Campaign (Act 1 ~ Act 6: Season 2 Neka Rivalry War!)
export const CHAPTERS = Object.freeze([
  // ==================== ACT 1 (CH.1 ~ CH.5) ====================
  {
    id: 'ch1', number: 1, act: 1,
    title: '홍대 지하 2층, 관객은 딱 세 명',
    subtitle: '팔짱 낀 지장 오타 3인방을 입덕시켜 첫 체키 줄을 만들자!',
    venue: '홍대 지하 2층 · 스튜디오 말랑',
    theme: { style: 'basement', bgTop: '#19132b', bgBottom: '#2d1c45', lane: 'rgba(255,216,59,0.14)', accent: '#ffd83b', neon: '#ff74b8', floorGlow: 'rgba(255,216,59,0.22)' },
    duration: 34, baseSpeed: 1.0, guestIdol: null, unlockIdol: null, rewardGoods: 'ch1_cheki',
    spawn: { otakuInterval: 0.92, itemInterval: 3.1, hazardInterval: 3.8, otakuWeights: { oshi: 42, jijang: 32, newbie: 12, dd: 6, mix: 8 }, hazards: ['cable', 'coffee'] },
    boss: { title: '철벽 지장 오타 3인방 등장!', subtitle: '집중 레스로 마음을 열어 노랑 킹블을 켜게 하자!', kind: 'jijang_trio', hp: 10 },
    preStory: [
      { speaker: 'chusi', text: '후우… 드디어 홍대 지하 2층 첫 솔로 오프닝! 무대 조명 켜졌다!' },
      { speaker: 'staff', name: '라이브하우스 매니저', text: '츄시 씨, 10초 뒤 입장입니다. 음… 오늘 객석엔 손님이 딱 세 분이네요.' },
      { speaker: 'chusi', text: '세 분이나 와주셨단 말이죠?! 헤헤, 관객이 3명이어도 3만 명처럼 뛰면 돼요!' },
      { speaker: 'otaku', name: '팔짱 낀 지장 오타', text: '(팔짱) …신인인가. 뭐 얼마나 잘하나 보고 가야지.' }
    ],
    postStory: [
      { speaker: 'otaku', name: '입덕한 지장 오타', text: '…잠깐, 저 노랑이 눈 마주친 순간 심장 멎는 줄 알았어! 체키권 어디서 사요?!' },
      { speaker: 'chusi', text: '우와아!! 세 분 다 노랑 킹블 흔들어주셨어!! 첫 체키 줄이 생겼어요!!' }
    ]
  },
  {
    id: 'ch2', number: 2, act: 1,
    title: '비 오는 날의 플라이어 & 민트빛 만남',
    subtitle: '홍대 거리 홍보와 음향 하우링 위기! 보컬 루나와 첫 합동 무대!',
    venue: '비 내리는 홍대 거리 → 소극장',
    theme: { style: 'rainstreet', bgTop: '#102235', bgBottom: '#1c3b52', lane: 'rgba(77,225,214,0.16)', accent: '#4de1d6', neon: '#ffd83b', floorGlow: 'rgba(77,225,214,0.24)' },
    duration: 38, baseSpeed: 1.06, guestIdol: 'luna', unlockIdol: 'luna', rewardGoods: 'luna_duet_cheki',
    spawn: { otakuInterval: 0.84, itemInterval: 2.9, hazardInterval: 3.2, otakuWeights: { oshi: 32, jijang: 26, newbie: 14, dd: 12, mix: 12, uo_fan: 4 }, hazards: ['cable', 'coffee', 'howling'] },
    boss: { title: '음향 사고! 하우링 & 최전열 팬 돌파!', subtitle: '루나의 인이어 실드와 함께 끝까지 노래하자!', kind: 'frontrow_single', hp: 14 },
    preStory: [
      { speaker: 'chusi', text: '비가 와도 멈출 수 없지! 안녕하세요~ 오늘 저녁 7시 지하 라이브 전단지예요!' },
      { speaker: 'luna', text: '…비 다 맞아가면서 전단지 돌리는 아이돌은 처음 보네. 목 상하면 어쩌려고.' },
      { speaker: 'chusi', text: '앗, 우산 나눠 써주시는 거예요? 혹시 노래하시는 분?!' },
      { speaker: 'luna', text: '루나야. 마침 나도 설 무대가 필요했어. 음향 하우링만 조심하자, 옆은 내가 지킬게.' }
    ],
    postStory: [
      { speaker: 'luna', text: '휴… 스피커가 삐— 할 땐 아찔했는데, 네가 끝까지 웃으면서 레스 날려서 살았네.' },
      { speaker: 'chusi', text: '루나 언니랑 둘이 팀 해요! 이제 노랑이랑 민트 킹블이 함께 빛난다!!' }
    ]
  },
  {
    id: 'ch3', number: 3, act: 1,
    title: '대반(타이반) 라이브 전쟁! 핑크빛 스파크',
    subtitle: '합동 라이브의 열기 속, 댄스 에이스 모모와 불꽃 튀는 콜 체인!',
    venue: '네온 대반(타이반) 클럽 홀',
    theme: { style: 'taiban', bgTop: '#26102e', bgBottom: '#47154b', lane: 'rgba(255,107,169,0.18)', accent: '#ff6ba9', neon: '#ffd83b', floorGlow: 'rgba(255,107,169,0.28)' },
    duration: 40, baseSpeed: 1.12, guestIdol: 'momo', unlockIdol: 'momo', rewardGoods: 'momo_dance_cheki',
    spawn: { otakuInterval: 0.76, itemInterval: 2.75, hazardInterval: 2.85, otakuWeights: { oshi: 26, jijang: 20, dd: 18, mix: 20, camera: 8, uo_fan: 8 }, hazards: ['cable', 'howling', 'barrier'] },
    boss: { title: '대반 클라이맥스! 최전열 우치와 열전!', subtitle: '모모와 트윈 연사로 객석 콜을 폭발시키자!', kind: 'frontrow_single', hp: 18 },
    preStory: [
      { speaker: 'momo', text: '잠깐! 너희가 요즘 소문난 노랑·민트 듀오? 댄스 템포가 너무 느슨한 거 아냐?' },
      { speaker: 'chusi', text: '우와, 핑크 의상 완전 반짝여요! 같이 무대 서요!!' },
      { speaker: 'momo', text: '모모야! 오늘 합동 무대 믹스 콜 누가 더 크게 터뜨리나 붙어보자고!' }
    ],
    postStory: [
      { speaker: 'momo', text: '하아… 인정! 너희랑 같이 뛰니까 객석 콜 소리가 두 배는 커졌어! 3인 유닛 끼워줄게!' },
      { speaker: 'luna', text: '환영해, 모모. 이제 무대가 진짜 북적북적해졌네.' }
    ]
  },
  {
    id: 'ch4', number: 4, act: 1,
    title: 'DD들의 바다와 보랏빛 마법',
    subtitle: '수백 명의 DD 오타 사이에서 우리 색을 찾아라! 4차원 멤버 라비 합류!',
    venue: '여름밤 야외 페스티벌 서브 스테이지',
    theme: { style: 'festival', bgTop: '#1a143a', bgBottom: '#352269', lane: 'rgba(182,133,255,0.18)', accent: '#b685ff', neon: '#4de1d6', floorGlow: 'rgba(182,133,255,0.3)' },
    duration: 42, baseSpeed: 1.18, guestIdol: 'rabi', unlockIdol: 'rabi', rewardGoods: 'rabi_magic_towel',
    spawn: { otakuInterval: 0.7, itemInterval: 2.6, hazardInterval: 2.6, otakuWeights: { oshi: 20, jijang: 18, dd: 28, oshihen: 10, mix: 14, uo_fan: 10 }, hazards: ['cable', 'coffee', 'howling', 'barrier'] },
    boss: { title: '페스 최전열 메가 우치와 보스!', subtitle: '라비의 컬러 싱크로로 모든 킹블을 우리 색으로!', kind: 'frontrow_single', hp: 23 },
    preStory: [
      { speaker: 'momo', text: '으악, 야외 페스 객석 좀 봐! 킹블 색을 1초마다 바꾸는 DD 오타들 천지잖아!' },
      { speaker: 'rabi', text: '후후… 라비예요. 제 보랏빛 웨이브로 객석 파장을 맞춰드릴게요. 4인 완전체로 나가볼까요?' }
    ],
    postStory: [
      { speaker: 'chusi', text: '우리 네 명 이름이 생겼어요! 「말랑☆스타즈」!! 다음 달엔 첫 단독 홀 대관이래요!' },
      { speaker: 'momo', text: '진심?! 드디어 우리만의 단독 만석 라이브다!!' }
    ]
  },
  {
    id: 'ch5', number: 5, act: 1,
    title: '오늘 밤, 우리만의 단독 만석 라이브!',
    subtitle: '티켓 매진! 4인 완전체 포메이션과 UO 대합창으로 1부 피날레!',
    venue: '스페셜 메인 홀 · SOLD OUT',
    theme: { style: 'mainhall', bgTop: '#24112c', bgBottom: '#4b1f3b', lane: 'rgba(255,196,61,0.2)', accent: '#ffd83b', neon: '#ff7b00', floorGlow: 'rgba(255,123,0,0.32)' },
    duration: 44, baseSpeed: 1.22, guestIdol: null, unlockIdol: null, rewardGoods: 'soldout_encore_cheki',
    spawn: { otakuInterval: 0.65, itemInterval: 2.45, hazardInterval: 2.5, otakuWeights: { oshi: 22, jijang: 16, dd: 18, mix: 18, cheki_whale: 12, uo_fan: 14 }, hazards: ['cable', 'howling', 'barrier'] },
    boss: { title: '앙코르 피날레! 전 객석 최전열 대합창!', subtitle: '말랑☆스타즈 합동 피버와 UO로 기적을 완성하자!', kind: 'frontrow_finale', hp: 30 },
    preStory: [
      { speaker: 'chusi', text: '지하 2층 세 명이었던 객석이 오늘은 꽉 찼어요!! 하나, 둘, 셋— 단독 만석 라이브 출발!!' },
      { speaker: 'rabi', text: '네 가지 색이 하나로 모이면… 오렌지빛 UO 바다가 열릴 거예요.' }
    ],
    postStory: [
      { speaker: 'chusi', text: '해냈어요!! 그런데 대기실 밖에 다른 대형 지하돌 팀에서 도전장이 왔대요?!' },
      { speaker: 'reina', text: '(도전장) 「단독 공연 축하해. 하지만 홍대 최강은 우리 네온☆블레이드야. 다음 대반에서 객석 오타를 걸고 승부하자.」' }
    ]
  },

  // ==================== ACT 2 (CH.6 ~ CH.10): 네온☆블레이드 격돌! ====================
  {
    id: 'ch6', number: 6, act: 2,
    title: '신체제 개막! 네온☆블레이드의 정찰전',
    subtitle: '라이벌 팀 「네온☆블레이드」 카린 등장! 첫 오타 쟁탈 보스전!',
    venue: '홍대 사이버 클럽 · 대반 1차전',
    theme: { style: 'taiban', bgTop: '#0d1d38', bgBottom: '#1a3860', lane: 'rgba(0,212,255,0.18)', accent: '#00d4ff', neon: '#6366f1', floorGlow: 'rgba(0,212,255,0.28)' },
    duration: 16, baseSpeed: 1.18, guestIdol: null, unlockIdol: null, rewardGoods: 'new_regime_poster',
    spawn: { otakuInterval: 0.72, itemInterval: 2.6, hazardInterval: 2.65, otakuWeights: { oshi: 20, dd: 20, oshihen: 22, newbie: 14, mix: 14, uo_fan: 10 }, hazards: ['cable', 'howling'] },
    boss: { title: '라이벌 보스! 네온☆블레이드 「카린」', subtitle: '오시헨 방랑 오타들을 뺏기지 말고 압도하라! 승리 시 영입/배웅 선택!', kind: 'rival_team', rivalTeamId: 'neon_blade', featuredBoss: 'karin', targetSeconds: 48, difficulty: 1.0 },
    preStory: [
      { speaker: 'karin', text: '안녕, 말랑☆스타즈! 네온☆블레이드 카린이야. 너희 팬들이 우리 무대에 오시헨하지 않게 조심해~' },
      { speaker: 'chusi', text: '으악, 오시헨 방랑 오타들이 흔들리고 있어요! 우리도 질 수 없죠! 상성과 덱 조합으로 맞서요!' }
    ],
    postStory: [
      { speaker: 'chusi', text: '후우… 라이벌 아이돌이랑 직접 오타를 두고 겨루니까 심장이 터질 것 같아요!' },
      { speaker: 'luna', text: '앞으로는 상대 팀 속성에 맞는 덱을 짜는 게 중요해. 쿨(COOL) 속성엔 열정(PASSION) 멤버가 강해!' }
    ]
  },
  {
    id: 'ch7', number: 7, act: 2,
    title: '찍덕 대포 부대와 소라의 옛 동료들',
    subtitle: '대포 카메라 오타들이 몰려온다! 셔터 타이밍에 맞춘 베스트샷 레스!',
    venue: '신촌 야외 광장 · 포토존 라이브',
    theme: { style: 'rainstreet', bgTop: '#132440', bgBottom: '#294870', lane: 'rgba(79,141,255,0.18)', accent: '#4f8dff', neon: '#ffd83b', floorGlow: 'rgba(79,141,255,0.26)' },
    duration: 40, baseSpeed: 1.22, guestIdol: null, unlockIdol: null, rewardGoods: null,
    spawn: { otakuInterval: 0.68, itemInterval: 2.55, hazardInterval: 2.55, otakuWeights: { oshi: 18, camera: 26, dd: 18, oshihen: 14, mix: 14, uo_fan: 10 }, hazards: ['cable', 'coffee', 'barrier'] },
    boss: { title: '대포 찍덕 군단 & 최전열 포토타임!', subtitle: '초점 링이 빛날 때 레스를 날려 레전드 짤을 남기자!', kind: 'frontrow_single', hp: 30 },
    preStory: [
      { speaker: 'sora', text: '네온☆블레이드 시절 팬들까지 대포 카메라 들고 왔네… 내가 이적한 선택이 틀리지 않았단 걸 보여주자.' },
      { speaker: 'chusi', text: '찍덕 오타님들 초점이 반짝일 때 윙크 레스 발사!!' }
    ],
    postStory: [
      { speaker: 'otaku', name: '대포 찍덕 오타', text: '미쳤다… 오늘 직캠 10만 뷰 각이다!! 바로 공유할게요!!' }
    ]
  },
  {
    id: 'ch8', number: 8, act: 2,
    title: '네온☆블레이드 합동 대반! 냉철한 파동',
    subtitle: '카린과 레이나의 협공! 오타 점유율 줄다리기를 뚫어내라!',
    venue: '홍대 테크노 돔 · 2MAN LIVE',
    theme: { style: 'taiban', bgTop: '#0b1633', bgBottom: '#1c2f63', lane: 'rgba(99,102,241,0.2)', accent: '#6366f1', neon: '#00d4ff', floorGlow: 'rgba(99,102,241,0.3)' },
    duration: 16, baseSpeed: 1.24, guestIdol: null, unlockIdol: null, rewardGoods: null,
    spawn: { otakuInterval: 0.66, itemInterval: 2.5, hazardInterval: 2.45, otakuWeights: { oshi: 16, jijang: 16, oshihen: 20, camera: 18, dd: 18, uo_fan: 12 }, hazards: ['howling', 'barrier'] },
    boss: { title: '라이벌 팀전! 네온☆블레이드 출격!', subtitle: '패배 시 오타 유출·멤버 이적 위기! 승리 시 영입 기회!', kind: 'rival_team', rivalTeamId: 'neon_blade', featuredBoss: 'karin', targetSeconds: 52, difficulty: 1.1 },
    preStory: [
      { speaker: 'reina', text: '흥, 소라를 데려갔다고 들었어. 과연 우리 네온☆블레이드의 정밀한 칼군무를 버틸 수 있을까?' },
      { speaker: 'karin', text: '이번엔 진심으로 갈게! 객석 점유율 승부 시작이야!' }
    ],
    postStory: [
      { speaker: 'reina', text: '…제법이네. 하지만 다음 10챕터 메인 스테이지에선 내가 직접 너희 객석을 통째로 가져가겠어.' }
    ]
  },
  {
    id: 'ch9', number: 9, act: 2,
    title: '황금 체키 부호들의 밤',
    subtitle: '체키 폭격 부호 오타 대거 출현! 스카우트 티켓과 군자금을 모으자!',
    venue: '강남 VIP 라운지 라이브',
    theme: { style: 'festival', bgTop: '#241438', bgBottom: '#4b2566', lane: 'rgba(255,216,59,0.2)', accent: '#ffd83b', neon: '#ff6ba9', floorGlow: 'rgba(255,216,59,0.28)' },
    duration: 42, baseSpeed: 1.25, guestIdol: null, unlockIdol: null, rewardGoods: null,
    spawn: { otakuInterval: 0.66, itemInterval: 2.35, hazardInterval: 2.5, otakuWeights: { cheki_whale: 28, oshi: 18, dd: 18, camera: 16, mix: 12, uo_fan: 8 }, hazards: ['coffee', 'barrier'] },
    boss: { title: 'VIP 최전열 체키 부호 러시!', subtitle: '만족시키면 황금 체키권이 폭포수처럼 쏟아진다!', kind: 'frontrow_single', hp: 34 },
    preStory: [
      { speaker: 'momo', text: '어머, 오늘 객석에 체키권 다발 들고 온 부호 오타님들이 잔뜩 계셔! 체키 필름 풀장전!' },
      { speaker: 'chusi', text: '내일 레이나 씨와의 결전을 앞두고 덱도 최강으로 강화해요!!' }
    ],
    postStory: [
      { speaker: 'momo', text: '체키 완판!! 이 기세 그대로 네온☆블레이드 본진을 뚫어버리자!' }
    ]
  },
  {
    id: 'ch10', number: 10, act: 2,
    title: 'ACT 2 결전! 사이버 에이스 「레이나」',
    subtitle: '네온☆블레이드 총력전! 리더 레이나의 마음을 흔들어 승부를 가리자!',
    venue: '홍대 메인 아레나 · 사이버 결전',
    theme: { style: 'mainhall', bgTop: '#081833', bgBottom: '#153a6e', lane: 'rgba(0,212,255,0.24)', accent: '#00d4ff', neon: '#ffd83b', floorGlow: 'rgba(0,212,255,0.34)' },
    duration: 16, baseSpeed: 1.28, guestIdol: null, unlockIdol: null, rewardGoods: 'neon_victory_cheki',
    spawn: { otakuInterval: 0.62, itemInterval: 2.4, hazardInterval: 2.35, otakuWeights: { oshihen: 24, dd: 20, camera: 16, mix: 16, cheki_whale: 12, uo_fan: 12 }, hazards: ['cable', 'howling', 'barrier'] },
    boss: { title: 'ACT 2 보스! 네온☆블레이드 리더 「레이나」', subtitle: '사이버 쿨(COOL) 속성 보스! 열정(PASSION) 멤버가 상성 우위!', kind: 'rival_team', rivalTeamId: 'neon_blade', featuredBoss: 'reina', targetSeconds: 56, difficulty: 1.2 },
    preStory: [
      { speaker: 'reina', text: '여기까지 올라온 건 인정해, 츄시. 하지만 홍대 지하돌 정점은 단 한 팀뿐이야!' },
      { speaker: 'chusi', text: '레이나 씨의 무대도 멋지지만, 우리 말랑☆스타즈의 진심은 절대 지지 않아요! 승부해요!!' }
    ],
    postStory: [
      { speaker: 'reina', text: '…내가 졌어. 네 팬들이 흔드는 노랑 킹블의 열기, 생각보다 훨씬 뜨겁구나.' },
      { speaker: 'scarlet', text: '(난입!) 하하하! 쿨한 척하던 네온☆블레이드가 무너졌다고? 그럼 다음엔 우리 성수 록 군단 「크림슨♥하츠」 차례네!!' }
    ]
  },

  // ==================== ACT 3 (CH.11 ~ CH.15): 크림슨♥하츠 록 전쟁! ====================
  {
    id: 'ch11', number: 11, act: 3,
    title: '성수 록 클럽 원정 & 신규 머글 유입!',
    subtitle: '성수동 거리에서 시작된 록 전쟁! 신규 관객들을 빠르게 입덕시켜라!',
    venue: '성수동 인더스트리얼 록 클럽',
    theme: { style: 'taiban', bgTop: '#2b0d19', bgBottom: '#57152c', lane: 'rgba(255,46,85,0.2)', accent: '#ff2e55', neon: '#ff8a2b', floorGlow: 'rgba(255,46,85,0.3)' },
    duration: 40, baseSpeed: 1.28, guestIdol: null, unlockIdol: null, rewardGoods: null,
    spawn: { otakuInterval: 0.64, itemInterval: 2.45, hazardInterval: 2.4, otakuWeights: { newbie: 26, oshihen: 20, mix: 20, dd: 14, uo_fan: 12, cheki_whale: 8 }, hazards: ['cable', 'howling'] },
    boss: { title: '성수 록 클럽 열광 최전열!', subtitle: '폭주하는 기타 사운드 속 신규 머글들을 전원 입덕!', kind: 'frontrow_single', hp: 38 },
    preStory: [
      { speaker: 'chusi', text: '와아… 성수동 록 클럽은 스피커 울림부터 장난 아니에요! 지나가던 머글 분들도 구경 오셨다!' },
      { speaker: 'berry', text: '크림슨♥하츠는 열정(PASSION) 속성 일색이야. 몽환(MYSTIC) 속성 멤버를 데려가면 상성으로 찍어 누를 수 있어!' }
    ],
    postStory: [
      { speaker: 'ruby', text: '어머~ 귀엽네? 근데 내 유혹의 기타 솔로 한 방이면 너희 오타들 다 넘어올걸?' }
    ]
  },
  {
    id: 'ch12', number: 12, act: 3,
    title: '루비의 유혹! 오시헨 게릴라 대반',
    subtitle: '크림슨♥하츠 「루비」 난입! 오시헨 브레이커의 파동을 막아라!',
    venue: '성수 네온 언더그라운드 스테이지',
    theme: { style: 'taiban', bgTop: '#330c28', bgBottom: '#661449', lane: 'rgba(232,56,181,0.22)', accent: '#e838b5', neon: '#ffd83b', floorGlow: 'rgba(232,56,181,0.32)' },
    duration: 16, baseSpeed: 1.3, guestIdol: null, unlockIdol: null, rewardGoods: null,
    spawn: { otakuInterval: 0.62, itemInterval: 2.4, hazardInterval: 2.35, otakuWeights: { oshihen: 28, dd: 20, newbie: 18, mix: 16, camera: 8, uo_fan: 10 }, hazards: ['howling', 'barrier'] },
    boss: { title: '라이벌 보스! 크림슨♥하츠 「루비」', subtitle: '오시헨 오타가 대거 몰려온다! 상성으로 역전하자!', kind: 'rival_team', rivalTeamId: 'crimson_hearts', featuredBoss: 'ruby', targetSeconds: 52, difficulty: 1.15 },
    preStory: [
      { speaker: 'ruby', text: '크림슨♥하츠 루비야~ 윙크 한 번이면 저기 흔들리는 오타들 전부 내 거지롱!' },
      { speaker: 'chusi', text: '안 돼요!! 우리 소중한 팬분들은 절대 못 뺏겨요! 츄시도 지지 않고 레스 폭격!!' }
    ],
    postStory: [
      { speaker: 'ruby', text: '우와, 진짜 끈질기네?! 오히려 내가 너희 팀 팬 될 것 같잖아…!' }
    ]
  },
  {
    id: 'ch13', number: 13, act: 3,
    title: '고인물 원조 오타의 시험',
    subtitle: '1기 지하 시절부터 지켜본 고인물 오타들 등장! 4연속 레스로 인정받자!',
    venue: '신촌 올드스쿨 라이브하우스',
    theme: { style: 'basement', bgTop: '#1f122b', bgBottom: '#422052', lane: 'rgba(182,133,255,0.2)', accent: '#b685ff', neon: '#ffd83b', floorGlow: 'rgba(182,133,255,0.3)' },
    duration: 42, baseSpeed: 1.3, guestIdol: null, unlockIdol: null, rewardGoods: null,
    spawn: { otakuInterval: 0.62, itemInterval: 2.35, hazardInterval: 2.3, otakuWeights: { kogi: 26, jijang: 20, oshi: 18, mix: 16, cheki_whale: 10, uo_fan: 10 }, hazards: ['cable', 'coffee', 'howling'] },
    boss: { title: '전설의 고인물 오타 원정단!', subtitle: '고인물 오타를 입덕시키면 오시헨 완전 면역 버프!', kind: 'frontrow_single', hp: 46 },
    preStory: [
      { speaker: 'otaku', name: '고인물 원조 오타', text: '허허… 신체제라니 좋지만, 초심의 라이브 감각을 잃지 않았는지 내가 직접 채점하지.' },
      { speaker: 'chusi', text: '언제나 초심 그대로예요! 고인물 오타님, 오늘 최고의 앙코르 보여드릴게요!' }
    ],
    postStory: [
      { speaker: 'otaku', name: '고인물 원조 오타', text: '합격이다!! 이 정도면 스칼렛의 록 폭풍 앞에서도 객석이 안 흔들리겠어!' }
    ]
  },
  {
    id: 'ch14', number: 14, act: 3,
    title: '불타는 성수 대반 전야제',
    subtitle: '크림슨♥하츠 총공세! UO 장인들과 함께 화염 무대를 뚫어라!',
    venue: '성수 팩토리 홀 · 전야제',
    theme: { style: 'taiban', bgTop: '#360d14', bgBottom: '#6b1a24', lane: 'rgba(255,123,0,0.22)', accent: '#ff7b00', neon: '#ff2e55', floorGlow: 'rgba(255,123,0,0.34)' },
    duration: 16, baseSpeed: 1.33, guestIdol: null, unlockIdol: null, rewardGoods: null,
    spawn: { otakuInterval: 0.6, itemInterval: 2.3, hazardInterval: 2.25, otakuWeights: { mix: 22, uo_fan: 18, oshihen: 20, kogi: 16, cheki_whale: 12, camera: 12 }, hazards: ['cable', 'howling', 'barrier'] },
    boss: { title: '라이벌 팀전! 크림슨♥하츠 「루비」 재격돌!', subtitle: '스칼렛 결전 직전! 상대 전력을 흔들어 놓자!', kind: 'rival_team', rivalTeamId: 'crimson_hearts', featuredBoss: 'ruby', targetSeconds: 54, difficulty: 1.2 },
    preStory: [
      { speaker: 'scarlet', text: '전야제부터 분위기가 미쳤군! 루비, 쟤네 기선을 확실히 눌러놔!' },
      { speaker: 'coco', text: 'UO 대결이라면 나도 절대 안 져!! 주황빛 바다로 덮어버리자!!' }
    ],
    postStory: [
      { speaker: 'scarlet', text: '좋아, 몸이 제대로 달아올랐어. 다음 무대에서 내가 직접 상대해 주마!' }
    ]
  },
  {
    id: 'ch15', number: 15, act: 3,
    title: 'ACT 3 결전! 블레이즈 록 여왕 「스칼렛」',
    subtitle: '크림슨♥하츠 최종 결전! 열정(PASSION)의 폭풍을 넘어 승리를 쟁취하라!',
    venue: '성수 록 아레나 · 블레이즈 스테이지',
    theme: { style: 'mainhall', bgTop: '#330812', bgBottom: '#701224', lane: 'rgba(255,46,85,0.24)', accent: '#ff2e55', neon: '#ffd83b', floorGlow: 'rgba(255,46,85,0.36)' },
    duration: 16, baseSpeed: 1.36, guestIdol: null, unlockIdol: null, rewardGoods: 'crimson_victory_cheki',
    spawn: { otakuInterval: 0.58, itemInterval: 2.3, hazardInterval: 2.2, otakuWeights: { oshihen: 22, mix: 20, uo_fan: 16, kogi: 16, camera: 14, cheki_whale: 12 }, hazards: ['cable', 'howling', 'barrier'] },
    boss: { title: 'ACT 3 보스! 크림슨♥하츠 리더 「스칼렛」', subtitle: '열정(PASSION) 속성! 몽환(MYSTIC) 멤버로 상성 우위를 잡자!', kind: 'rival_team', rivalTeamId: 'crimson_hearts', featuredBoss: 'scarlet', targetSeconds: 58, difficulty: 1.3 },
    preStory: [
      { speaker: 'scarlet', text: '드디어 맞붙는군, 말랑☆스타즈! 베리를 데려간 대가, 오늘 무대 화력으로 증명해 봐!' },
      { speaker: 'chusi', text: '우리 팀의 반짝임은 절대 꺼지지 않아요! 말랑☆스타즈, 전력으로 가요!!' }
    ],
    postStory: [
      { speaker: 'scarlet', text: '크하하… 완패다! 이렇게 뜨겁고 즐거운 라이브는 오랜만이었어!' },
      { speaker: 'serena', text: '(달빛 통신) 「네온과 크림슨을 모두 넘었군… 흥미로워. 전국 페스 최종 무대에서 우리 「이클립스✦문」이 기다리겠어.」' }
    ]
  },

  // ==================== ACT 4 (CH.16 ~ CH.20): 이클립스✦문 최종 왕좌전! ====================
  {
    id: 'ch16', number: 16, act: 4,
    title: '국제 페스 개막 & 원정 해외 오타 상륙!',
    subtitle: '세계 각지에서 날아온 원정 해외 오타들! 스피디한 횡이동 레스 승부!',
    venue: '한강 그랜드 국제 페스티벌',
    theme: { style: 'festival', bgTop: '#10193d', bgBottom: '#233b6e', lane: 'rgba(46,196,182,0.22)', accent: '#2ec4b6', neon: '#ffd83b', floorGlow: 'rgba(46,196,182,0.32)' },
    duration: 44, baseSpeed: 1.36, guestIdol: null, unlockIdol: null, rewardGoods: null,
    spawn: { otakuInterval: 0.58, itemInterval: 2.25, hazardInterval: 2.2, otakuWeights: { overseas: 28, camera: 18, cheki_whale: 16, oshihen: 14, mix: 14, uo_fan: 10 }, hazards: ['coffee', 'howling', 'barrier'] },
    boss: { title: '글로벌 원정 오타 최전열 군단!', subtitle: '원정 해외 오타들을 사로잡아 세계급 팬덤으로 도약하자!', kind: 'frontrow_single', hp: 56 },
    preStory: [
      { speaker: 'otaku', name: '원정 해외 오타', text: 'K-지하돌 보러 비행기 타고 왔어요!! CHUSI NUMBER ONE!!' },
      { speaker: 'chusi', text: '와아!! 해외에서도 와주셨어!! 말은 달라도 하트 레스는 만국 공통이죠!!' }
    ],
    postStory: [
      { speaker: 'noa', text: '참 따뜻한 무대네요… 하지만 달빛의 질서 앞에서도 그 빛을 지킬 수 있을까요?' }
    ]
  },
  {
    id: 'ch17', number: 17, act: 4,
    title: '이클립스✦문 선전포고! 에메랄드 「노아」',
    subtitle: '최강 몽환 제국 「이클립스✦문」의 수호자 노아와 정면 대결!',
    venue: '문라이트 돔 · 서브 아레나',
    theme: { style: 'festival', bgTop: '#170f38', bgBottom: '#331d6b', lane: 'rgba(157,78,221,0.24)', accent: '#9d4edd', neon: '#2ec4b6', floorGlow: 'rgba(157,78,221,0.34)' },
    duration: 16, baseSpeed: 1.38, guestIdol: null, unlockIdol: null, rewardGoods: null,
    spawn: { otakuInterval: 0.56, itemInterval: 2.25, hazardInterval: 2.15, otakuWeights: { oshihen: 22, overseas: 20, kogi: 18, camera: 16, cheki_whale: 12, uo_fan: 12 }, hazards: ['cable', 'howling', 'barrier'] },
    boss: { title: '라이벌 보스! 이클립스✦문 「노아」', subtitle: '몽환(MYSTIC) 속성! 해피(SUN) 속성인 츄시가 상성 우위!', kind: 'rival_team', rivalTeamId: 'eclipse_moon', featuredBoss: 'noa', targetSeconds: 56, difficulty: 1.25 },
    preStory: [
      { speaker: 'noa', text: '이클립스✦문의 노아예요. 세레나 님께 닿기 전에 먼저 제 문라이트 실드를 넘어보세요.' },
      { speaker: 'chusi', text: '몽환 속성엔 해피(SUN) 속성이 강하대요! 내 레몬빛 에너지로 정면 돌파할게요!!' }
    ],
    postStory: [
      { speaker: 'noa', text: '어머… 햇살처럼 포근한 무대네요. 조금 마음이 흔들릴지도 몰라요…' }
    ]
  },
  {
    id: 'ch18', number: 18, act: 4,
    title: '달빛과 사이버의 연합 대반전!',
    subtitle: '이클립스✦문 & 네온☆블레이드 연합 스테이지! 모든 오타 유형 총출동!',
    venue: '그랜드 문라이트 페스 · 8강전',
    theme: { style: 'mainhall', bgTop: '#101238', bgBottom: '#341e66', lane: 'rgba(0,212,255,0.22)', accent: '#9d4edd', neon: '#00d4ff', floorGlow: 'rgba(157,78,221,0.34)' },
    duration: 16, baseSpeed: 1.4, guestIdol: null, unlockIdol: null, rewardGoods: null,
    spawn: { otakuInterval: 0.55, itemInterval: 2.2, hazardInterval: 2.1, otakuWeights: { oshihen: 20, dd: 16, overseas: 18, kogi: 16, cheki_whale: 16, uo_fan: 14 }, hazards: ['cable', 'coffee', 'howling', 'barrier'] },
    boss: { title: '연합 라이벌 보스! 「이클립스✦문」 정예전!', subtitle: '초고밀도 오타 쟁탈전! 시너지 덱으로 압도하라!', kind: 'rival_team', rivalTeamId: 'eclipse_moon', featuredBoss: 'noa', targetSeconds: 58, difficulty: 1.3 },
    preStory: [
      { speaker: 'serena', text: '기대 이상이구나, 말랑☆스타즈. 그렇다면 최정상급 합동 무대의 무게를 견뎌보아라.' },
      { speaker: 'miyu', text: '모두 지치지 않게 제가 힐링 앙코르로 지켜드릴게요! 끝까지 웃어요!' }
    ],
    postStory: [
      { speaker: 'chusi', text: '이제 준결승과 최종 왕좌전, 딱 두 무대 남았어요!!' }
    ]
  },
  {
    id: 'ch19', number: 19, act: 4,
    title: '그랜드 아레나 준결승! 올스타 대격돌',
    subtitle: '지금까지 만난 모든 라이벌과 오타 12종이 한자리에 모이는 꿈의 준결승!',
    venue: '그랜드 아레나 · SEMI-FINAL',
    theme: { style: 'mainhall', bgTop: '#290d2e', bgBottom: '#591b4c', lane: 'rgba(255,216,59,0.24)', accent: '#ff6ba9', neon: '#ffd83b', floorGlow: 'rgba(255,107,169,0.36)' },
    duration: 16, baseSpeed: 1.42, guestIdol: null, unlockIdol: null, rewardGoods: null,
    spawn: { otakuInterval: 0.54, itemInterval: 2.15, hazardInterval: 2.05, otakuWeights: { oshihen: 18, overseas: 18, kogi: 16, cheki_whale: 16, camera: 14, uo_fan: 18 }, hazards: ['cable', 'howling', 'barrier'] },
    boss: { title: '준결승 라이벌 보스! 크림슨·네온 연합 공세!', subtitle: '최강 화력으로 아레나 결승 티켓을 거머쥐자!', kind: 'rival_team', rivalTeamId: 'crimson_hearts', featuredBoss: 'scarlet', targetSeconds: 60, difficulty: 1.35 },
    preStory: [
      { speaker: 'scarlet', text: '결승 문턱에서 다시 만났군! 온 힘을 다해 부딪쳐보자고, 츄시!!' },
      { speaker: 'chusi', text: '모두 함께 여기까지 왔어요! 최고의 신체제 덱으로 결승전 티켓을 따낼게요!!' }
    ],
    postStory: [
      { speaker: 'chusi', text: '결승 진출!! 드디어 마지막 20챕터, 이클립스✦문 여제 세레나 씨와의 왕좌전이에요!!' }
    ]
  },
  {
    id: 'ch20', number: 20, act: 4,
    title: '최종 결전! 이클립스✦문 여제 「세레나」',
    subtitle: '지하 2층 3명에서 시작된 기적의 끝! 만석 그랜드 아레나 왕좌를 차지하라!',
    venue: '그랜드 아레나 메인 돔 · FINAL CROWN',
    theme: { style: 'mainhall', bgTop: '#190830', bgBottom: '#4b1669', lane: 'rgba(255,216,59,0.28)', accent: '#ffd83b', neon: '#9d4edd', floorGlow: 'rgba(255,216,59,0.4)' },
    duration: 18, baseSpeed: 1.45, guestIdol: null, unlockIdol: null, rewardGoods: 'eclipse_crown_cheki',
    spawn: { otakuInterval: 0.52, itemInterval: 2.1, hazardInterval: 2.0, otakuWeights: { oshihen: 18, overseas: 18, kogi: 18, cheki_whale: 16, mix: 14, uo_fan: 16 }, hazards: ['cable', 'coffee', 'howling', 'barrier'] },
    boss: { title: '최종 보스! 이클립스✦문 여제 「세레나」', subtitle: '몽환(MYSTIC) 최강 보스! 모든 동료와 UO로 전설을 완성하라!', kind: 'rival_team', rivalTeamId: 'eclipse_moon', featuredBoss: 'serena', targetSeconds: 62, difficulty: 1.45 },
    preStory: [
      { speaker: 'serena', text: '홍대 지하 2층에서 시작해 여기까지 올라온 유일한 팀… 말랑☆스타즈.' },
      { speaker: 'serena', text: '오늘 밤 그랜드 아레나의 모든 킹블을 걸고, 진정한 지하돌의 정점을 가리자.' },
      { speaker: 'chusi', text: '관객 3명이었던 첫날부터 지금까지, 동료들과 오타님들 덕분에 여기까지 왔어요!' },
      { speaker: 'chusi', text: '세레나 씨! 우리들의 반짝임으로 아레나 끝까지 물들여 보일게요!! 최종 결전 출발!!' }
    ],
    postStory: [
      { speaker: 'serena', text: '…완벽한 패배로구나. 달빛조차 너희의 햇살 같은 웃음에는 닿지 못했어.' },
      { speaker: 'otaku', name: '그랜드 아레나 3만 관객', text: '말랑☆스타즈!! 츄시!! 전설의 라이브 최고야!! 앙—코르!!' },
      { speaker: 'chusi', text: '여러분, 정말 고마워요!! 이제 전설의 챔피언으로서… 어? 대기실에 특급 속보가 왔대요?!' },
      { speaker: 'neka', text: '(목격 제보) 「전설의 키 오타 『네카』, 홍대 지하 라이브 구역에 출현. 어느 팀이 네카의 마음을 얻을 것인가—!」' }
    ]
  },

  // ==================== ACT 5 (CH.21 ~ CH.25): 전설의 오타 「네카」 탐색전! ====================
  {
    id: 'ch21', number: 21, act: 5,
    title: '전설의 오타 「네카」, 홍대에 나타나다!',
    subtitle: '업계 최강 VIP 오타 「네카」 목격! 좌측 구역에서 네온☆블레이드보다 먼저 네카를 찾아라!',
    venue: '홍대 라이브 골목 · 네카 목격지 #1',
    nekaSpot: { zone: '좌측 2열 기둥 뒤', lane: 'left', rival: 'neon_blade', note: '홍대 좌측 2열에서 네카 첫 목격!' },
    nekaConfig: { enabled: true, firstDelay: 4.5, respawnInterval: 15, initialLane: 'left' },
    theme: { style: 'taiban', bgTop: '#16113a', bgBottom: '#2d1c63', lane: 'rgba(255,223,77,0.22)', accent: '#ffdf4d', neon: '#00d4ff', floorGlow: 'rgba(255,223,77,0.34)' },
    duration: 18, baseSpeed: 1.24, guestIdol: null, unlockIdol: null, rewardGoods: null,
    spawn: { otakuInterval: 0.68, itemInterval: 2.5, hazardInterval: 2.55, otakuWeights: { oshihen: 24, dd: 20, camera: 16, oshi: 16, mix: 14, uo_fan: 10 }, hazards: ['cable', 'howling'] },
    boss: { title: '네카 쟁탈 1차전! 네온☆블레이드 「카린」', subtitle: '네카의 위치(좌/중/우)를 추적해 라이벌 유혹을 막고 마음을 뺏어라!', kind: 'rival_team', rivalTeamId: 'neon_blade', featuredBoss: 'karin', targetSeconds: 50, difficulty: 1.1 },
    preStory: [
      { speaker: 'luna', text: '큰일이야, 츄시! 아이돌 업계에서 「네카가 오시 선언한 팀은 무조건 전설이 된다」는 전설의 키 오타… 네카가 홍대에 떴대!' },
      { speaker: 'chusi', text: '네카 님이요?! 지금 어디 계신대요?!' },
      { speaker: 'karin', text: '메롱~ 네온☆블레이드가 먼저 위치 제보 입수했지롱! 좌측 2열 기둥 뒤! 네카 님은 우리 거야!' },
      { speaker: 'neka', text: '후후… 어느 팀이 내 위치를 먼저 찾아내고 진심 어린 레스를 날려줄지, 여기서 지켜보고 있을게.' }
    ],
    postStory: [
      { speaker: 'neka', text: '오… 좌측 구역까지 바로 눈 맞춘 건 말랑☆스타즈 쪽이네. 흥미로운데?' },
      { speaker: 'karin', text: '으악, 놓쳤다! 레이나 언니한테 바로 보고해서 다음 공연장에서 포위할 거야!' }
    ]
  },
  {
    id: 'ch22', number: 22, act: 5,
    title: '사이버 스캔 작전! 네카의 시선을 훔쳐라',
    subtitle: '레이나의 레이저 객석 스캔! 중앙 구역으로 이동한 네카를 두고 정면 격돌!',
    venue: '신촌 사이버 홀 · VIP 발코니',
    nekaSpot: { zone: '중앙 VIP 발코니', lane: 'center', rival: 'neon_blade', note: '신촌 사이버 홀 중앙석에 네카 착석!' },
    nekaConfig: { enabled: true, firstDelay: 4.0, respawnInterval: 14, initialLane: 'center' },
    theme: { style: 'taiban', bgTop: '#081b38', bgBottom: '#163c6e', lane: 'rgba(0,212,255,0.24)', accent: '#00d4ff', neon: '#ffdf4d', floorGlow: 'rgba(0,212,255,0.34)' },
    duration: 18, baseSpeed: 1.28, guestIdol: null, unlockIdol: null, rewardGoods: null,
    spawn: { otakuInterval: 0.64, itemInterval: 2.45, hazardInterval: 2.4, otakuWeights: { oshihen: 24, camera: 20, dd: 18, jijang: 14, mix: 14, uo_fan: 10 }, hazards: ['cable', 'howling', 'barrier'] },
    boss: { title: '네카 포위전! 네온☆블레이드 「레이나」', subtitle: '레이나가 네카의 위치에 집중 유혹을 퍼붓는다! 네카를 사수하라!', kind: 'rival_team', rivalTeamId: 'neon_blade', featuredBoss: 'reina', targetSeconds: 54, difficulty: 1.2 },
    preStory: [
      { speaker: 'reina', text: '객석 스캔 완료. 전설의 오타 네카는 중앙 VIP 발코니에 있어. 오늘 네온☆블레이드의 완벽한 칼군무로 마음을 끝내주지.' },
      { speaker: 'chusi', text: '레이나 씨가 네카 님 자리를 알아냈어요! 우리도 중앙 구역으로 집중 레스 날려요!!' },
      { speaker: 'neka', text: '네온의 정밀함도 대단하지만… 츄시, 네가 내 자리 변화를 놓치지 않고 따라올 수 있을까?' }
    ],
    postStory: [
      { speaker: 'neka', text: '자리를 옮겼는데도 바로 찾아오네… 말랑☆스타즈, 진짜 나를 보고 노래하는구나.' },
      { speaker: 'reina', text: '칫… 하지만 다음 성수 구역에선 크림슨♥하츠가 네카를 노리고 있을 거야.' }
    ]
  },
  {
    id: 'ch23', number: 23, act: 5,
    title: '성수 록 게릴라! 네카를 향한 유혹의 기타',
    subtitle: '우측 최전열로 이동한 네카! 오시헨 마스터 루비의 유혹에서 네카를 구출하라!',
    venue: '성수 록 클럽 · 우측 스피커 최전열',
    nekaSpot: { zone: '우측 스피커 옆 최전열', lane: 'right', rival: 'crimson_hearts', note: '성수 록 클럽 우측 최전열에서 네카 포착!' },
    nekaConfig: { enabled: true, firstDelay: 3.8, respawnInterval: 13.5, initialLane: 'right' },
    theme: { style: 'taiban', bgTop: '#330c26', bgBottom: '#661442', lane: 'rgba(232,56,181,0.24)', accent: '#e838b5', neon: '#ffdf4d', floorGlow: 'rgba(232,56,181,0.34)' },
    duration: 18, baseSpeed: 1.3, guestIdol: null, unlockIdol: null, rewardGoods: null,
    spawn: { otakuInterval: 0.62, itemInterval: 2.4, hazardInterval: 2.35, otakuWeights: { oshihen: 28, dd: 18, newbie: 16, mix: 16, cheki_whale: 12, uo_fan: 10 }, hazards: ['howling', 'barrier'] },
    boss: { title: '네카 유혹전! 크림슨♥하츠 「루비」', subtitle: '루비가 네카를 오시헨시키려 한다! 레이더로 위치를 확인해 구출하자!', kind: 'rival_team', rivalTeamId: 'crimson_hearts', featuredBoss: 'ruby', targetSeconds: 54, difficulty: 1.22 },
    preStory: [
      { speaker: 'ruby', text: '어머~ 우측 스피커 옆에 계신 분, 전설의 네카 님 맞으시죠? 제 윙크 한 방이면 크림슨으로 오시헨 확정~ ♥' },
      { speaker: 'neka', text: '허허, 루비의 기타 솔로 꽤 치명적인데? 잠깐 마음이 흔들릴지도…' },
      { speaker: 'chusi', text: '안 돼요 네카 님!! 우측 구역 확인 완료! 지금 바로 구출 레스 날릴게요!!' }
    ],
    postStory: [
      { speaker: 'neka', text: '방금 하마터면 넘어갈 뻔했는데, 츄시가 딱 맞춰 구해주네. 이 쫄깃한 기분 오랜만이야!' },
      { speaker: 'ruby', text: '에이~ 거의 다 넘어왔는데! 스칼렛 언니, 네카 님 만만치 않아요!' }
    ]
  },
  {
    id: 'ch24', number: 24, act: 5,
    title: '블레이즈 포위망! 네카가 선택한 열정의 자리',
    subtitle: '스칼렛의 화염 대반! 런웨이를 누비는 네카의 동선을 따라가며 열기로 압도하라!',
    venue: '성수 팩토리 아레나 · 중앙 런웨이',
    nekaSpot: { zone: '중앙 런웨이 끝자락', lane: 'center', rival: 'crimson_hearts', note: '스칼렛의 불꽃 무대 정중앙에 네카 등장!' },
    nekaConfig: { enabled: true, firstDelay: 3.5, respawnInterval: 13, initialLane: 'center' },
    theme: { style: 'mainhall', bgTop: '#360914', bgBottom: '#731325', lane: 'rgba(255,46,85,0.25)', accent: '#ff2e55', neon: '#ffdf4d', floorGlow: 'rgba(255,46,85,0.36)' },
    duration: 18, baseSpeed: 1.33, guestIdol: null, unlockIdol: null, rewardGoods: null,
    spawn: { otakuInterval: 0.6, itemInterval: 2.35, hazardInterval: 2.25, otakuWeights: { oshihen: 24, mix: 20, kogi: 16, uo_fan: 16, camera: 12, cheki_whale: 12 }, hazards: ['cable', 'howling', 'barrier'] },
    boss: { title: '네카 열정전! 크림슨♥하츠 「스칼렛」', subtitle: '네카의 이동 경로를 쫓아 스칼렛보다 먼저 마음을 사로잡아라!', kind: 'rival_team', rivalTeamId: 'crimson_hearts', featuredBoss: 'scarlet', targetSeconds: 56, difficulty: 1.28 },
    preStory: [
      { speaker: 'scarlet', text: '네카! 록 스피릿으로 네 심장을 불태워주마! 말랑☆스타즈 따위한테 네 킹블을 줄 순 없지!' },
      { speaker: 'neka', text: '좋아, 오늘 런웨이를 이리저리 옮겨 다니며 지켜볼게. 내 자리를 끝까지 놓치지 않는 팀이 이기는 거야.' },
      { speaker: 'chusi', text: '어디로 옮기시든 제가 제일 먼저 찾아낼게요!! 말랑☆스타즈, 전력 돌격!!' }
    ],
    postStory: [
      { speaker: 'neka', text: '대단해… 록 폭풍 속에서도 내 시선을 정확히 잡아냈어. 이제 마지막 한 팀, 이클립스✦문만 확인하면 되겠군.' },
      { speaker: 'scarlet', text: '크윽… 인정한다! 하지만 달빛 아래선 네카의 위치조차 안 보일걸?!' }
    ]
  },
  {
    id: 'ch25', number: 25, act: 5,
    title: '달빛 미궁! 사라진 네카의 행방을 찾아라',
    subtitle: 'ACT 5 결전! 노아의 달빛 실드 너머 숨은 네카를 포착해 VIP 패스를 쟁취하라!',
    venue: '문라이트 돔 · 음향 부스 뒤 비밀 구역',
    nekaSpot: { zone: '음향 부스 뒤 좌측 은신 구역', lane: 'left', rival: 'eclipse_moon', note: '달빛 안개 속 좌측 구역에서 네카 반응 감지!' },
    nekaConfig: { enabled: true, firstDelay: 3.5, respawnInterval: 12.5, initialLane: 'left' },
    theme: { style: 'festival', bgTop: '#160d38', bgBottom: '#351c6e', lane: 'rgba(157,78,221,0.25)', accent: '#9d4edd', neon: '#ffdf4d', floorGlow: 'rgba(157,78,221,0.36)' },
    duration: 18, baseSpeed: 1.35, guestIdol: null, unlockIdol: null, rewardGoods: 'neka_radar_pass',
    spawn: { otakuInterval: 0.58, itemInterval: 2.3, hazardInterval: 2.2, otakuWeights: { oshihen: 24, kogi: 18, overseas: 16, camera: 16, cheki_whale: 14, uo_fan: 12 }, hazards: ['cable', 'coffee', 'howling', 'barrier'] },
    boss: { title: 'ACT 5 보스! 이클립스✦문 「노아」', subtitle: '숨어 있는 네카의 위치를 레이더로 파악해 먼저 입덕시켜라!', kind: 'rival_team', rivalTeamId: 'eclipse_moon', featuredBoss: 'noa', targetSeconds: 58, difficulty: 1.32 },
    preStory: [
      { speaker: 'noa', text: '후후… 네카 님은 저희 달빛 커튼 뒤에 모셔두었어요. 과연 말랑☆스타즈가 네카 님의 위치를 찾아낼 수 있을까요?' },
      { speaker: 'rabi', text: '츄시, 내 라벤더 파장에 걸렸어! 음향 부스 뒤 좌측 구역에 네카 님의 황금 기운이 빛나고 있어!' },
      { speaker: 'neka', text: '오호, 여기 숨어있는 걸 알아챘어? 자, 그렇다면 내 마음을 뺏을 준비는 됐지?' }
    ],
    postStory: [
      { speaker: 'neka', text: '완벽하게 찾아냈구나! 이건 내 VIP 백스테이지 패스야. 하지만 진짜 쟁탈전은 지금부터다!' },
      { speaker: 'serena', text: '(선전포고) 「네카의 마음을 둘러싼 예선은 끝났다. 이제 4팀 총력 쟁탈전— ACT 6에서 정면으로 겨루자!」' }
    ]
  },

  // ==================== ACT 6 (CH.26 ~ CH.30): 네카의 마음을 건 4팀 총력 쟁탈전! ====================
  {
    id: 'ch26', number: 26, act: 6,
    title: '여제의 초대장! 네카 VIP 전용석 쟁탈전',
    subtitle: '세레나가 마련한 황금 VIP석! 달빛 여제의 유혹을 뚫고 네카의 시선을 되찾아라!',
    venue: '한강 문라이트 테라스 · VIP 전용석',
    nekaSpot: { zone: '테라스 최전열 센터 VIP석', lane: 'center', rival: 'eclipse_moon', note: '세레나가 초대한 센터 VIP석에 네카 착석!' },
    nekaConfig: { enabled: true, firstDelay: 3.2, respawnInterval: 12, initialLane: 'center' },
    theme: { style: 'mainhall', bgTop: '#140b33', bgBottom: '#3f1966', lane: 'rgba(157,78,221,0.26)', accent: '#b685ff', neon: '#ffdf4d', floorGlow: 'rgba(157,78,221,0.38)' },
    duration: 18, baseSpeed: 1.38, guestIdol: null, unlockIdol: null, rewardGoods: null,
    spawn: { otakuInterval: 0.56, itemInterval: 2.25, hazardInterval: 2.15, otakuWeights: { oshihen: 24, overseas: 18, kogi: 18, cheki_whale: 16, camera: 12, uo_fan: 12 }, hazards: ['cable', 'howling', 'barrier'] },
    boss: { title: 'VIP석 쟁탈전! 이클립스✦문 「세레나」', subtitle: '세레나의 성좌 유혹으로부터 네카의 마음을 지켜내라!', kind: 'rival_team', rivalTeamId: 'eclipse_moon', featuredBoss: 'serena', targetSeconds: 58, difficulty: 1.35 },
    preStory: [
      { speaker: 'serena', text: '네카, 이 황금 VIP석은 오직 당신만을 위해 준비했어. 달빛의 여제가 바치는 무대에 오시 선언을 해주겠어?' },
      { speaker: 'neka', text: '와… 대접이 엄청난데? 츄시, 이 정도 공세를 뚫고 내 마음을 돌릴 수 있어?' },
      { speaker: 'chusi', text: 'VIP석보다 더 눈부신 진심으로 승부할게요!! 네카 님, 여기 보세요!!' }
    ],
    postStory: [
      { speaker: 'neka', text: '화려한 초대장보다… 땀 흘리며 내 자리까지 뛰어와 주는 츄시의 진심이 자꾸 마음에 남네.' },
      { speaker: 'serena', text: '흥… 아직 끝나지 않았어. 네카가 어떤 자리에서도 나를 보게 만들겠다.' }
    ]
  },
  {
    id: 'ch27', number: 27, act: 6,
    title: '네온×크림슨 협공! 네카 좌우 포위 대반',
    subtitle: '좌우를 빠르게 넘나드는 네카! 네온☆블레이드의 협공 속 네카의 동선을 완벽히 읽어라!',
    venue: '홍대×성수 연합 페스 · 크로스 스테이지',
    nekaSpot: { zone: '좌측↔우측 고속 횡단 중!', lane: 'right', rival: 'neon_blade', note: '네카가 양 팀 무대 사이를 빠르게 이동 중!' },
    nekaConfig: { enabled: true, firstDelay: 3.0, respawnInterval: 11.5, initialLane: 'right' },
    theme: { style: 'taiban', bgTop: '#0b1838', bgBottom: '#30174f', lane: 'rgba(0,212,255,0.25)', accent: '#00d4ff', neon: '#ff2e55', floorGlow: 'rgba(0,212,255,0.36)' },
    duration: 18, baseSpeed: 1.4, guestIdol: null, unlockIdol: null, rewardGoods: null,
    spawn: { otakuInterval: 0.55, itemInterval: 2.2, hazardInterval: 2.1, otakuWeights: { oshihen: 26, dd: 18, camera: 16, overseas: 16, mix: 12, uo_fan: 12 }, hazards: ['cable', 'coffee', 'howling', 'barrier'] },
    boss: { title: '좌우 포위전! 네온☆블레이드 완전체!', subtitle: '네카의 실시간 위치를 놓치지 마라! 한순간 방심하면 점유율 역전!', kind: 'rival_team', rivalTeamId: 'neon_blade', featuredBoss: 'reina', targetSeconds: 60, difficulty: 1.38 },
    preStory: [
      { speaker: 'reina', text: '말랑☆스타즈에게 네카를 넘길 순 없어. 좌우 양쪽에서 협공해 네카의 시선을 완전히 차단한다!' },
      { speaker: 'karin', text: '네카 님, 왼쪽도 오른쪽도 다 우리 무대예요~!' },
      { speaker: 'neka', text: '하하, 이쪽저쪽 다 뛰어다녀야겠네! 츄시, 내 발걸음 따라올 자신 있지?!' }
    ],
    postStory: [
      { speaker: 'neka', text: '와… 진짜 한 번도 시선을 안 놓치네! 말랑☆스타즈 쪽으로 마음이 70%는 기울었어!' },
      { speaker: 'reina', text: '…완벽하게 읽혔어. 네카의 시선은 이미 너희 쪽을 향하고 있군.' }
    ]
  },
  {
    id: 'ch28', number: 28, act: 6,
    title: '한밤의 시크릿 앙코르! 네카의 진짜 조건',
    subtitle: '네카가 내건 각인 황금 킹블! 크림슨♥하츠 총공세를 뚫고 네카의 시험을 통과하라!',
    venue: '성수 시크릿 루프탑 · 심야 앙코르',
    nekaSpot: { zone: '루프탑 중앙 스포트라이트', lane: 'center', rival: 'crimson_hearts', note: '황금 킹블을 든 네카, 루프탑 중앙 대기!' },
    nekaConfig: { enabled: true, firstDelay: 3.0, respawnInterval: 11, initialLane: 'center' },
    theme: { style: 'mainhall', bgTop: '#2b0918', bgBottom: '#63152e', lane: 'rgba(255,158,44,0.26)', accent: '#ff9e2c', neon: '#ff2e55', floorGlow: 'rgba(255,158,44,0.38)' },
    duration: 18, baseSpeed: 1.42, guestIdol: null, unlockIdol: null, rewardGoods: 'neka_golden_kb',
    spawn: { otakuInterval: 0.54, itemInterval: 2.15, hazardInterval: 2.05, otakuWeights: { oshihen: 24, mix: 18, uo_fan: 18, kogi: 16, cheki_whale: 14, camera: 10 }, hazards: ['cable', 'howling', 'barrier'] },
    boss: { title: '황금 킹블 쟁탈! 크림슨♥하츠 총력전!', subtitle: '스칼렛과 루비의 맹공 속 네카의 위치를 사수해 황금 킹블을 얻어라!', kind: 'rival_team', rivalTeamId: 'crimson_hearts', featuredBoss: 'scarlet', targetSeconds: 60, difficulty: 1.42 },
    preStory: [
      { speaker: 'neka', text: '오늘 밤 이 루프탑에서 나를 가장 뜨겁게 만든 팀에게, 내 친필 각인 「황금 킹블」을 맡길게!' },
      { speaker: 'scarlet', text: '드디어 마지막 승부수군! 루비, 크림슨♥하츠의 모든 불꽃을 네카 앞에 쏟아부어라!!' },
      { speaker: 'chusi', text: '승부욕 100% 풀충전!! 네카 님의 황금 킹블은 반드시 말랑☆스타즈가 받을게요!!' }
    ],
    postStory: [
      { speaker: 'neka', text: '받아, 츄시! 「NEKA ★ CHUSI」 각인 황금 킹블이야. 이제 마지막 두 무대만 남았네.' },
      { speaker: 'scarlet', text: '크하하! 졌지만 후회는 없다! 가서 이클립스✦문까지 꺾고 네카의 마음을 완전히 가져가라!' }
    ]
  },
  {
    id: 'ch29', number: 29, act: 6,
    title: '최후의 전초전! 3대 라이벌 총출동 네카 쟁탈',
    subtitle: '모든 팀이 네카의 행방을 쫓는 그랜드 돔 전야제! 실시간 위치 쟁탈전 돌파!',
    venue: '그랜드 파이널 돔 · 전야제 스테이지',
    nekaSpot: { zone: '그랜드 돔 전 구역 실시간 이동!', lane: 'left', rival: 'eclipse_moon', note: '전야제 객석 전 구역을 누비는 네카!' },
    nekaConfig: { enabled: true, firstDelay: 2.8, respawnInterval: 10.5, initialLane: 'left' },
    theme: { style: 'mainhall', bgTop: '#1a0c38', bgBottom: '#4a1b6e', lane: 'rgba(255,223,77,0.26)', accent: '#ffdf4d', neon: '#9d4edd', floorGlow: 'rgba(255,223,77,0.38)' },
    duration: 18, baseSpeed: 1.44, guestIdol: null, unlockIdol: null, rewardGoods: null,
    spawn: { otakuInterval: 0.53, itemInterval: 2.15, hazardInterval: 2.0, otakuWeights: { oshihen: 24, overseas: 18, kogi: 16, cheki_whale: 16, uo_fan: 14, camera: 12 }, hazards: ['cable', 'coffee', 'howling', 'barrier'] },
    boss: { title: '전야제 총력전! 이클립스✦문 「노아 & 세레나」', subtitle: '네카의 위치를 끝까지 지켜내야 내일 최종 파이널에서 유리하다!', kind: 'rival_team', rivalTeamId: 'eclipse_moon', featuredBoss: 'noa', targetSeconds: 60, difficulty: 1.44 },
    preStory: [
      { speaker: 'noa', text: '세레나 님을 위해서라도… 오늘 전야제에서 네카 님의 마음을 반드시 달빛으로 되돌려 놓겠어요!' },
      { speaker: 'neka', text: '모든 팀이 이렇게까지 진심으로 나를 향해 노래해 주다니… 오타로서 최고의 밤이야!' },
      { speaker: 'chusi', text: '네카 님이 어디에 계시든, 제 노랑 킹블 빛은 꼭 닿을 거예요! 파이널 전야제 가자!!' }
    ],
    postStory: [
      { speaker: 'neka', text: '내일 밤, 그랜드 파이널 돔 센터 최전열에서… 내 영원한 오시를 공식 선언할게!' },
      { speaker: 'chusi', text: '드디어 마지막 CH.30!! 네카 님의 마음을 건 운명의 최종전이에요!!' }
    ]
  },
  {
    id: 'ch30', number: 30, act: 6,
    title: '운명의 파이널! 「네카」가 고른 영원한 오시',
    subtitle: '4팀 총력 쟁탈전의 대단원! 네카의 위치를 지켜내고 영원한 단오시 선언을 받아내라!',
    venue: '그랜드 파이널 돔 · NEKA ETERNAL STAGE',
    nekaSpot: { zone: '운명의 센터 최전열 (전 구역 순회)', lane: 'center', rival: 'eclipse_moon', note: '최종 결전! 네카의 영원한 오시가 지금 결정된다!' },
    nekaConfig: { enabled: true, firstDelay: 2.5, respawnInterval: 10, initialLane: 'center' },
    theme: { style: 'mainhall', bgTop: '#240b36', bgBottom: '#61224a', lane: 'rgba(255,216,59,0.32)', accent: '#ffd83b', neon: '#ff6ba9', floorGlow: 'rgba(255,216,59,0.45)' },
    duration: 18, baseSpeed: 1.48, guestIdol: null, unlockIdol: null, rewardGoods: 'neka_eternal_cheki',
    spawn: { otakuInterval: 0.52, itemInterval: 2.05, hazardInterval: 1.98, otakuWeights: { oshihen: 22, overseas: 18, kogi: 18, cheki_whale: 16, mix: 12, uo_fan: 14 }, hazards: ['cable', 'coffee', 'howling', 'barrier'] },
    boss: { title: '최종 쟁탈전! 여제 「세레나」 vs 츄시', subtitle: '네카의 위치를 포착하고 유혹을 막아내 영원한 단오시 선언을 완성하라!', kind: 'rival_team', rivalTeamId: 'eclipse_moon', featuredBoss: 'serena', targetSeconds: 62, difficulty: 1.5 },
    preStory: [
      { speaker: 'serena', text: '네온도, 크림슨도 넘고 결국 나와 마주했구나, 츄시. 오늘 밤 네카의 킹블 색을 두고 마지막 승부를 내자.' },
      { speaker: 'neka', text: '홍대 지하에서 시작해 내 위치를 한 번도 놓치지 않았던 말랑☆스타즈… 그리고 최강 이클립스✦문.' },
      { speaker: 'neka', text: '지금부터 무대 위에서 내 마음을 완전히 훔친 팀의 색으로, 평생 킹블을 흔들겠어!!' },
      { speaker: 'chusi', text: '네카 님!! 어떤 구역에 계셔도 제가 제일 먼저 찾아가서 최고의 레스 드릴게요!! 운명의 파이널 출발!!' }
    ],
    postStory: [
      { speaker: 'neka', text: '(노랑 황금 킹블을 높이 들며) 결정했어!! 전설의 오타 네카의 영원한 오시는— 츄시와 「말랑☆스타즈」다!!' },
      { speaker: 'serena', text: '…완벽한 패배야. 네카의 눈빛이 저렇게 빛나는 건 처음 봐. 축하해, 츄시.' },
      { speaker: 'chusi', text: '네카 님!! 정말 감사해요!! 네카 님이 계신 곳이 바로 우리의 센터예요! 앞으로도 영원히 함께 달려요!!' }
    ]
  }
]);
