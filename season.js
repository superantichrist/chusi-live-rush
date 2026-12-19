// KST (Asia/Seoul, UTC+9) Seasonal Theme, Chusi Skin & Special Ride Stage Engine
// Until Dec 26 23:59:59 KST -> Christmas Special (Santa Chusi + Rudolph Sleigh Stage)
// From Dec 27 00:00:00 KST -> New Year Special (Hanbok Chusi + Sunrise Lucky Sleigh Stage)

export function getKstDateParts(now = new Date()) {
  const ms = now instanceof Date ? now.getTime() : Number(now);
  const kst = new Date(ms + 9 * 3600 * 1000);
  return {
    year: kst.getUTCFullYear(),
    month: kst.getUTCMonth() + 1,
    day: kst.getUTCDate(),
    hour: kst.getUTCHours(),
    minute: kst.getUTCMinutes()
  };
}

export function getAutoSeasonId(now = new Date()) {
  const { month, day } = getKstDateParts(now);
  if (month === 12 && day <= 26) return 'christmas';
  if ((month === 12 && day >= 27) || month === 1) return 'newyear';
  return 'default';
}

export function resolveActiveSeason(override = 'auto', now = new Date()) {
  if (override === 'christmas' || override === 'newyear' || override === 'default') {
    return override;
  }
  return getAutoSeasonId(now);
}

export function getSeasonScheduleHint(now = new Date()) {
  const { month, day } = getKstDateParts(now);
  const autoId = getAutoSeasonId(now);
  if (autoId === 'christmas') {
    const daysLeft = Math.max(0, 26 - day);
    return daysLeft === 0
      ? '오늘(12/26 KST)까지 크리스마스 특집! 내일부터 신년 특집 개막 🌅'
      : `12/26(KST)까지 크리스마스 특집 (D-${daysLeft}) · 12/27부터 신년 특집 자동 전환!`;
  }
  if (autoId === 'newyear') {
    return `한국시간 ${month}/${day} · 신년 해돋이 특집 진행 중! 🌅`;
  }
  return '자동 시즌 대기 중 (설정에서 크리스마스/신년 특집 상시 체험 가능!)';
}

export const SEASON_CONFIGS = Object.freeze({
  christmas: {
    id: 'christmas',
    label: '🎄 크리스마스 특집',
    shortBadge: '🎄 X-MAS 특집 (~12/26 KST)',
    homeTitlePrefix: '산타 츄시의',
    homeSub: '눈 내리는 성야 라이브! 산타 스킨 & 루돌프 썰매 특급 스테이지 출동!',
    chusiSkin: './assets/chusi_xmas.png',
    rideSkin: './assets/chusi_rudolph.png',
    stageBg: './assets/bg_christmas.jpg',
    bgmTheme: 'xmas',
    ambientParticle: 'snow',
    accent: '#ff4b6e',
    gold: '#ffe066',
    mint: '#38ef7d',
    buttonLabel: '🦌 3D 눈썰매 다운힐 · 루돌프 레이스!',
    buttonSub: '진짜 3D 설원 질주 · 점프 구간 360° 트릭 · 라이벌 추월 대결!',
    specialStage: {
      id: 'xmas_rudolph',
      seasonId: 'christmas',
      number: 'X-MAS',
      act: 7,
      title: '🦌 루돌프 3D 눈썰매 다운힐 레이스!',
      subtitle: '가파른 3D 설원 슬로프를 미끄러져 내려가며 점프 & 슬라롬으로 1위 골인!',
      venue: '3D 알파인 눈꽃 슬로프 · 2,400m 다운힐',
      duration: 54,
      mountType: 'rudolph',
      mountName: '🦌 루돌프 3D 썰매',
      mountSpeedMult: 1.24,
      mountFeverGainMult: 1.25,
      mountScoreMult: 1.2,
      mountBulletPalette: ['#ff4b6e', '#38ef7d', '#ffe066', '#ffffff'],
      mountPerk: '🏂 3D 다운힐 눈썰매: 카빙 드리프트 · 슬라롬 가속 · 3대 빅에어 점프 구간 & 360° 트릭!',
      spawn: {
        otakuInterval: 0.72,
        itemInterval: 2.6,
        hazardInterval: 3.1,
        otakuWeights: { oshi: 22, mix: 16, camera: 12, cheki_whale: 14, dd: 12, jijang: 12, uo_fan: 8, newbie: 4 },
        hazards: ['cable', 'coffee', 'howling']
      },
      baseSpeed: 1.18,
      nekaConfig: { enabled: true, firstDelay: 12, respawnInterval: 17, initialLane: 'center' },
      rewardSp: 120,
      rewardTicket: 1,
      rewardGoodsId: 'xmas_rudolph_cheki',
      theme: {
        style: 'christmas',
        bgTop: '#0d1b36',
        bgBottom: '#2d1233',
        lane: 'rgba(255, 224, 102, 0.24)',
        accent: '#ff4b6e',
        neon: '#38ef7d',
        floorGlow: 'rgba(255, 75, 110, 0.36)'
      },
      boss: {
        kind: 'rival_team',
        rivalTeamId: 'neon_blade',
        featuredBoss: 'reina',
        title: '🎄 성야의 산타 라이벌 · 스노우 레이나!',
        subtitle: '루돌프 썰매로 눈보라를 뚫고 크리스마스 앙코르를 쟁취하라!',
        targetSeconds: 40,
        difficulty: 1.12
      },
      intro: [
        { speaker: 'chusi', name: '산타 츄시', text: '메리 크리스마스!! 오늘은 특별히 루돌프 썰매를 타고 무대 위로 출격해요! 🦌🎄' },
        { speaker: 'momo', name: '모모', text: '우와아! 츄시 산타 복장 너무 잘 어울려!! 하늘에서 선물 레스를 뿌리면 오타들이 난리 나겠어!' },
        { speaker: 'reina', name: '레이나', text: '흥, 크리스마스 이브 메인 무대를 말랑☆스타즈한테 넘길 순 없지! 눈보라 레이저로 승부하자!' }
      ],
      outro: [
        { speaker: 'chusi', name: '산타 츄시', text: '루돌프야 고마워!! 눈 내리는 밤하늘에 가득 찬 킹블 물결… 최고의 크리스마스 선물이야! 🎁💛' },
        { speaker: 'neka', name: 'VIP 네카', text: '루돌프 타고 날아다니는 산타 츄시라니… 평생 오시 확정이다!! 메리 크리스마스!! 👑🎄' }
      ]
    }
  },
  newyear: {
    id: 'newyear',
    label: '🌅 신년 해돋이 특집',
    shortBadge: '🌅 신년 특집 (12/27~ KST)',
    homeTitlePrefix: '한복 츄시의',
    homeSub: '새해 복 많이 받으세요! 한복 스킨 & 황금 해돋이 썰매 특급 스테이지!',
    chusiSkin: './assets/chusi_newyear.png',
    rideSkin: './assets/chusi_newyear_ride.png',
    stageBg: './assets/bg_newyear.jpg',
    bgmTheme: 'newyear',
    ambientParticle: 'sunrise',
    accent: '#ff7b3b',
    gold: '#ffd83b',
    mint: '#ff6ba9',
    buttonLabel: '🌅 3D 해돋이 썰매 · 신년 다운힐 레이스!',
    buttonSub: '3D 황금 구름 슬로프 질주 · 점프 구간 360° 트릭 · 세레나 추월!',
    specialStage: {
      id: 'newyear_sunrise',
      seasonId: 'newyear',
      number: '신년',
      act: 7,
      title: '🌅 황금 해돋이 3D 구름 썰매 다운힐!',
      subtitle: '한복 츄시가 3D 황금 일출 슬로프를 미끄러져 내려가며 새해 첫 1위 골인!',
      venue: '3D 동해 일출 구름 슬로프 · 2,400m 다운힐',
      duration: 56,
      mountType: 'sunrise_sleigh',
      mountName: '☁️ 해돋이 3D 썰매',
      mountSpeedMult: 1.26,
      mountFeverGainMult: 1.2,
      mountScoreMult: 1.28,
      mountBulletPalette: ['#ffd83b', '#ff7b3b', '#ff6ba9', '#fff4cc'],
      mountPerk: '🌅 3D 해돋이 다운힐: 황금 구름 카빙 · 복주머니 스카이 링 · 3대 빅에어 점프 & 360° 트릭!',
      spawn: {
        otakuInterval: 0.68,
        itemInterval: 2.5,
        hazardInterval: 2.9,
        otakuWeights: { oshi: 20, mix: 16, camera: 10, cheki_whale: 16, dd: 12, jijang: 12, uo_fan: 10, overseas: 4 },
        hazards: ['cable', 'howling', 'barrier']
      },
      baseSpeed: 1.22,
      nekaConfig: { enabled: true, firstDelay: 11, respawnInterval: 16, initialLane: 'right' },
      rewardSp: 140,
      rewardTicket: 1,
      rewardGoodsId: 'newyear_sunrise_cheki',
      theme: {
        style: 'newyear',
        bgTop: '#260b2e',
        bgBottom: '#6e1d36',
        lane: 'rgba(255, 216, 59, 0.26)',
        accent: '#ffd83b',
        neon: '#ff7b3b',
        floorGlow: 'rgba(255, 168, 52, 0.38)'
      },
      boss: {
        kind: 'rival_team',
        rivalTeamId: 'eclipse_moon',
        featuredBoss: 'serena',
        title: '🌅 신년 여명의 라이벌 · 문라이트 세레나!',
        subtitle: '황금 해돋이 구름 썰매로 새해 첫 앙코르와 복주머니를 차지하라!',
        targetSeconds: 44,
        difficulty: 1.18
      },
      intro: [
        { speaker: 'chusi', name: '한복 츄시', text: '새해 복 많이 받으세요!! 한복 차려입고 황금 해돋이 구름 썰매 타고 왔어요! 🌅✨' },
        { speaker: 'luna', name: '루나', text: '동해 수평선 위로 첫해가 떠오르고 있어… 복주머니 레스로 올해도 만석 기원하자!' },
        { speaker: 'serena', name: '세레나', text: '새해 첫 여명의 무대는 우리 이클립스✦문이 장식하겠어. 구름 위에서 정면 승부야!' }
      ],
      outro: [
        { speaker: 'chusi', name: '한복 츄시', text: '해돋이 구름 썰매 대성공!! 프로듀서님, 올 한 해도 말랑☆스타즈와 반짝반짝 달려요! 🌅💛' },
        { speaker: 'neka', name: 'VIP 네카', text: '한복 츄시의 첫해 라이브라니… 올해 복주머니는 전부 말랑☆스타즈에 바친다!! 👑🧧' }
      ]
    }
  },
  default: {
    id: 'default',
    label: '✨ 기본 테마',
    shortBadge: '✨ 기본 라이브 테마',
    homeTitlePrefix: '츄시의',
    homeSub: '점프는 안녕! 킹블·오타 입덕·동료 합동 피버로 만석 라이브까지!',
    chusiSkin: './assets/chusi.png',
    rideSkin: './assets/chusi.png',
    stageBg: './assets/bg_basement.jpg',
    bgmTheme: 'live',
    ambientParticle: null,
    accent: '#ffd83b',
    gold: '#ffd83b',
    mint: '#4de1d6',
    buttonLabel: '🦌 특별 스테이지 · 루돌프 썰매 질주!',
    buttonSub: '시즌 특집 스페셜 스테이지 도전!',
    specialStage: null
  }
});

export function getSeasonConfig(seasonId) {
  return SEASON_CONFIGS[seasonId] || SEASON_CONFIGS.default;
}

export function getChusiSpriteForSeason(seasonId) {
  return (SEASON_CONFIGS[seasonId] || SEASON_CONFIGS.default).chusiSkin;
}

export function getSpecialStageForSeason(seasonId) {
  if (seasonId === 'newyear') return SEASON_CONFIGS.newyear.specialStage;
  return SEASON_CONFIGS.christmas.specialStage;
}
