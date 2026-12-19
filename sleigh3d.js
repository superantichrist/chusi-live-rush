// True 3D Pseudo-3D Downhill Sleigh Racing Engine (OutRun / SSX Alpine Chase-Cam!)
// Powers both Christmas Rudolph Sleigh Downhill & New Year Sunrise Cloud Sleigh Downhill!

export const COURSE_LENGTH = 4200; // default fallback (~70s thrilling downhill race!)
export const MEGA_JUMP_DISTS = Object.freeze([640, 1480, 2420, 3420]);
export const MAX_DRAW_DIST = 165;

// 6 Famous World Cities 3D Downhill Sleigh Tracks (4,200m ~ 5,500m · 3-Sector Grand Prix!)
export const WORLD_TRACKS = Object.freeze([
  {
    id: 'seoul',
    flag: '🇰🇷',
    city: '서울 · 남산',
    name: '서울 남산 & 한강 슬로프',
    landmark: '남산서울타워 · 롯데타워 · 청사초롱',
    stars: 2,
    courseLength: 4200,
    megaJumps: [640, 1480, 2420, 3420],
    curveFreqA: 0.0038,
    curveFreqB: 0.0086,
    curveAmp: 0.94,
    gradeMult: 1.02,
    rivalIdolId: 'reina',
    rivalName: '서울 레이나',
    rivalPace: 52.5,
    rewardSp: 140,
    scenery: 'seoul',
    accent: '#4de1d6',
    desc: '남산 정상에서 한강대로까지 4,200m 풀코스! 부드러운 S커브와 4대 빅에어 점프!',
    palette: {
      skyTop: '#0a1636', skyMid: '#1c3266', skyLow: '#4b5b94',
      outerA: '#8cb8e6', outerB: '#a7cdf2',
      roadA: '#f2f8ff', roadB: '#dceeff',
      curbA: '#ff3b6b', curbB: '#ffffff',
      dash: 'rgba(56, 189, 248, 0.42)'
    }
  },
  {
    id: 'tokyo',
    flag: '🇯🇵',
    city: '도쿄 · 후지산',
    name: '도쿄 시부야 & 후지산 다운힐',
    landmark: '후지산 설봉 · 도쿄타워 · 도리이',
    stars: 3,
    courseLength: 4500,
    megaJumps: [660, 1580, 2620, 3680],
    curveFreqA: 0.0046,
    curveFreqB: 0.0102,
    curveAmp: 1.12,
    gradeMult: 1.08,
    rivalIdolId: 'karin',
    rivalName: '시부야 카린',
    rivalPace: 54.5,
    rewardSp: 165,
    scenery: 'tokyo',
    accent: '#ff6ba9',
    desc: '만년설 후지산과 네온 도쿄타워를 배경으로 붉은 도리이 사이를 카빙하는 4,500m 테크니컬 슬라롬!',
    palette: {
      skyTop: '#16092e', skyMid: '#3a145c', skyLow: '#ff6ba9',
      outerA: '#9992d6', outerB: '#b5aef0',
      roadA: '#fff5fa', roadB: '#ffe2f0',
      curbA: '#ff2e63', curbB: '#ffd83b',
      dash: 'rgba(255, 107, 169, 0.44)'
    }
  },
  {
    id: 'paris',
    flag: '🇫🇷',
    city: '파리 · 에펠탑',
    name: '파리 에펠탑 & 샹젤리제 런',
    landmark: '황금 에펠탑 · 개선문 · 샹젤리제',
    stars: 3,
    courseLength: 4800,
    megaJumps: [620, 1460, 2360, 3260, 4120],
    curveFreqA: 0.0043,
    curveFreqB: 0.0098,
    curveAmp: 1.05,
    gradeMult: 1.12,
    rivalIdolId: 'ruby',
    rivalName: '샹젤리제 루비',
    rivalPace: 56.0,
    rewardSp: 185,
    scenery: 'paris',
    accent: '#ffd83b',
    desc: '반짝이는 황금 에펠탑과 샹젤리제 불빛 거리를 뚫고 5대 점프대를 날아오르는 로맨틱 고속 코스!',
    palette: {
      skyTop: '#141133', skyMid: '#35225e', skyLow: '#d49a52',
      outerA: '#8e88bd', outerB: '#a9a2d6',
      roadA: '#fffaf0', roadB: '#f7ead2',
      curbA: '#ffd83b', curbB: '#5c2d91',
      dash: 'rgba(255, 216, 59, 0.48)'
    }
  },
  {
    id: 'newyork',
    flag: '🇺🇸',
    city: '뉴욕 · 타임스퀘어',
    name: '뉴욕 타임스퀘어 & 브루클린',
    landmark: '엠파이어 스테이트 · 자유의 여신상 · 네온',
    stars: 4,
    courseLength: 5000,
    megaJumps: [660, 1520, 2460, 3420, 4320],
    curveFreqA: 0.0052,
    curveFreqB: 0.0114,
    curveAmp: 1.2,
    gradeMult: 1.18,
    rivalIdolId: 'scarlet',
    rivalName: '브로드웨이 스칼렛',
    rivalPace: 57.5,
    rewardSp: 210,
    scenery: 'newyork',
    accent: '#00d4ff',
    desc: '타임스퀘어 네온 빌딩 숲을 뚫고 초고속 부스트 패드와 5대 급강하 점프를 돌파하는 도심 풀코스!',
    palette: {
      skyTop: '#071126', skyMid: '#122b57', skyLow: '#2b5876',
      outerA: '#5f87b8', outerB: '#7aa1cf',
      roadA: '#eef8ff', roadB: '#d6ecff',
      curbA: '#00d4ff', curbB: '#ff4b6e',
      dash: 'rgba(0, 212, 255, 0.48)'
    }
  },
  {
    id: 'alps',
    flag: '🇨🇭',
    city: '스위스 · 알프스',
    name: '스위스 알프스 마터호른 익스트림',
    landmark: '마터호른 설봉 · 오로라 · 6대 점프!',
    stars: 4,
    courseLength: 5200,
    megaJumps: [560, 1320, 2120, 2940, 3780, 4560],
    curveFreqA: 0.005,
    curveFreqB: 0.011,
    curveAmp: 1.26,
    gradeMult: 1.44,
    rivalIdolId: 'noa',
    rivalName: '알프스 노아',
    rivalPace: 59.0,
    rewardSp: 235,
    scenery: 'alps',
    accent: '#38ef7d',
    desc: '가장 가파른 빙하 급경사와 무려 6곳의 초대형 스키점프 구간! 하늘을 나는 익스트림 알프스!',
    palette: {
      skyTop: '#041a2b', skyMid: '#0d475e', skyLow: '#38ef7d',
      outerA: '#7cc6e8', outerB: '#a1ddf7',
      roadA: '#f5fcff', roadB: '#dbf4ff',
      curbA: '#38ef7d', curbB: '#ffffff',
      dash: 'rgba(56, 239, 125, 0.48)'
    }
  },
  {
    id: 'london',
    flag: '🇬🇧',
    city: '런던 · 빅벤',
    name: '런던 빅벤 & 런던아이 그랑프리',
    landmark: '빅벤 · 회전 런던아이 · 타워브릿지',
    stars: 5,
    courseLength: 5500,
    megaJumps: [600, 1420, 2280, 3160, 4040, 4860],
    curveFreqA: 0.0056,
    curveFreqB: 0.0124,
    curveAmp: 1.32,
    gradeMult: 1.28,
    rivalIdolId: 'serena',
    rivalName: '그랑프리 세레나',
    rivalPace: 60.8,
    rewardSp: 280,
    scenery: 'london',
    accent: '#ff4769',
    desc: '빅벤·타워브릿지·런던아이 아래 5,500m 월드 투어 파이널! 6대 빅에어 점프와 세레나의 최종 결전!',
    palette: {
      skyTop: '#190a26', skyMid: '#45153b', skyLow: '#b53f5e',
      outerA: '#7a759e', outerB: '#9590ba',
      roadA: '#fff6f8', roadB: '#f7e1e8',
      curbA: '#e11d48', curbB: '#ffd83b',
      dash: 'rgba(225, 29, 72, 0.44)'
    }
  }
]);

export const WORLD_TRACK_IDS = Object.freeze(WORLD_TRACKS.map(t => t.id));

export function getWorldTrack(trackId = 'seoul') {
  return WORLD_TRACKS.find(t => t.id === trackId) || WORLD_TRACKS[0];
}

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

// Deterministic alpine S-curve curvature at any distance (m) tailored per World City!
export function getSlopeCurve(dist, track = null) {
  const fA = track?.curveFreqA || 0.0044;
  const fB = track?.curveFreqB || 0.0098;
  const amp = track?.curveAmp || 1.0;
  return (Math.sin(dist * fA) * 0.88 + Math.cos(dist * fB) * 0.42) * amp;
}

// Continuous downhill grade & dramatic cliff drop-offs after Mega Jump lips!
export function getSlopeDropRate(dist, track = null) {
  const gMult = track?.gradeMult || 1.0;
  const jumps = track?.megaJumps || MEGA_JUMP_DISTS;
  let drop = (0.24 + 0.14 * Math.sin(dist * 0.0065)) * gMult;
  for (const jd of jumps) {
    const d = dist - jd;
    if (d >= -28 && d < 0) {
      // Ski-jump ramp lip curving slightly upward right before launch!
      drop -= (1 - Math.abs(d) / 28) * 0.48;
    } else if (d >= 0 && d < 95) {
      // Dramatic steep alpine valley drop right after the jump lip!
      drop += Math.sin((d / 95) * Math.PI) * (0.92 * gMult);
    }
  }
  return drop;
}

// Project a 3D course point (trackX in [-1.5..1.5], worldDist in m, altY in m) to 2D screen coords
export function project3DPoint(worldTrackX, worldDist, altY, camera, stageW = 420, stageH = 760, track = null) {
  const dz = worldDist - camera.dist;
  if (dz <= 0.5) return null;

  const depth = dz + 11;
  const scale = 235 / depth; // ~19.5 at dz=1, ~1.3 at dz=170

  // Integrate gentle road curve & downhill drop between camera and point (3-sample Simpson approx)
  const midDist = camera.dist + dz * 0.5;
  const avgCurve = (getSlopeCurve(camera.dist, track) + 2 * getSlopeCurve(midDist, track) + getSlopeCurve(worldDist, track)) * 0.25;
  const curveShift = avgCurve * dz * dz * 0.0022;

  const avgDrop = (getSlopeDropRate(camera.dist, track) + 2 * getSlopeDropRate(midDist, track) + getSlopeDropRate(worldDist, track)) * 0.25;
  const hillShift = avgDrop * dz * 0.26;

  const horizonY = camera.horizonY;
  const roadHalfW = 166 * (scale / 10);
  const screenX = stageW * 0.5 + (worldTrackX - camera.x) * roadHalfW + curveShift * (scale / 10);
  const screenY = horizonY + ((camera.alt - altY) * 12.6 + hillShift) * scale;

  return {
    x: screenX,
    y: screenY,
    scale,
    roadHalfW,
    dz
  };
}

export function createSleighRaceState(seasonId = 'christmas', rand = Math.random, trackId = 'seoul') {
  const isXmas = seasonId !== 'newyear';
  const track = getWorldTrack(trackId);
  const courseLen = track.courseLength;
  const megaJumps = track.megaJumps;
  const objects = [];
  let nextObjId = 1;

  // 1. Place this city's MEGA JUMP ZONES + floating mid-air Sky Bonus Rings!
  for (let j = 0; j < megaJumps.length; j++) {
    const jd = megaJumps[j];
    objects.push({
      id: nextObjId++,
      kind: 'mega_ramp',
      trackX: 0,
      dist: jd,
      altY: 0,
      width: 1.9,
      hit: false,
      label: j === megaJumps.length - 1 ? `${track.flag} FINAL BIG JUMP!!` : `${track.flag} MEGA JUMP ${j + 1}!`
    });
    // 3 floating golden/festive sky rings suspended along the big-air parabola!
    const ringOffsets = [
      { d: 24, x: (j % 2 === 0 ? -0.22 : 0.22), alt: 2.8 },
      { d: 48, x: 0, alt: 4.1 },
      { d: 72, x: (j % 2 === 0 ? 0.22 : -0.22), alt: 2.9 }
    ];
    for (const ro of ringOffsets) {
      objects.push({
        id: nextObjId++,
        kind: 'sky_ring',
        trackX: ro.x,
        dist: jd + ro.d,
        altY: ro.alt,
        width: 0.42,
        hit: false
      });
    }
  }

  // 1b. Place 2 Dramatic Sector Checkpoint Arches (33% -> SECTOR 2, 67% -> FINAL SECTOR!)
  const checkpoints = [
    { dist: Math.round(courseLen * 0.34), sector: 2, label: `SECTOR 2 · ${track.flag} 시가지 고속 구간!` },
    { dist: Math.round(courseLen * 0.68), sector: 3, label: `FINAL SECTOR · ${track.flag} 피날레 질주!!` }
  ];
  for (const cp of checkpoints) {
    objects.push({
      id: nextObjId++,
      kind: 'checkpoint',
      trackX: 0,
      dist: cp.dist,
      altY: 0,
      width: 2.2,
      sector: cp.sector,
      label: cp.label,
      hit: false
    });
  }

  // 2. Populate winding downhill course (90m .. courseLen - 85m) with gates, boost pads, ramps, gifts, obstacles & cheering fans!
  const obstacleTypes = isXmas ? ['snowman', 'pine', 'ice_rock'] : ['drum_gate', 'cloud_rock', 'lantern_pillar'];
  const spacing = track.stars >= 4 ? 32 : 35;
  for (let d = 90; d < courseLen - 85; d += spacing) {
    // Keep Mega Jump launch/landing & Checkpoint arches clean of ground hazards!
    const nearMega = megaJumps.some(jd => d >= jd - 38 && d <= jd + 95);
    const nearCp = checkpoints.some(cp => Math.abs(d - cp.dist) < 34);
    if (nearMega || nearCp) continue;

    const r = rand();
    const lane = [-0.62, 0, 0.62][Math.floor(rand() * 3)];

    if (d % 140 === 90 || r < 0.21) {
      // Slalom Speed Gate!
      const gx = (rand() - 0.5) * 0.95;
      objects.push({
        id: nextObjId++,
        kind: 'gate',
        trackX: gx,
        dist: d,
        altY: 0,
        width: 0.56,
        hit: false
      });
      objects.push({
        id: nextObjId++,
        kind: 'gift',
        trackX: gx,
        dist: d + 12,
        altY: 0.25,
        width: 0.26,
        hit: false
      });
    } else if (r < 0.34) {
      // Glowing 3D Ice/Gold Boost Pad on the slope!
      objects.push({
        id: nextObjId++,
        kind: 'boost_pad',
        trackX: lane,
        dist: d,
        altY: 0,
        width: 0.44,
        hit: false
      });
      objects.push({
        id: nextObjId++,
        kind: 'gift',
        trackX: lane,
        dist: d + 14,
        altY: 0.25,
        width: 0.26,
        hit: false
      });
    } else if (r < 0.52) {
      // Single-lane Snow/Cloud Jump Ramp + obstacle behind it to vault over!
      objects.push({
        id: nextObjId++,
        kind: 'ramp',
        trackX: lane,
        dist: d,
        altY: 0,
        width: 0.46,
        hit: false
      });
      objects.push({
        id: nextObjId++,
        kind: 'obstacle',
        subType: obstacleTypes[Math.floor(rand() * obstacleTypes.length)],
        trackX: lane,
        dist: d + 18,
        altY: 0,
        width: 0.34,
        hit: false,
        grazed: false,
        smashed: false
      });
      objects.push({
        id: nextObjId++,
        kind: 'gift',
        trackX: lane,
        dist: d + 22,
        altY: 2.2,
        width: 0.32,
        hit: false
      });
    } else if (r < 0.78) {
      // Obstacle slalom + adjacent gift racing line
      objects.push({
        id: nextObjId++,
        kind: 'obstacle',
        subType: obstacleTypes[Math.floor(rand() * obstacleTypes.length)],
        trackX: lane,
        dist: d,
        altY: 0,
        width: 0.34,
        hit: false,
        grazed: false,
        smashed: false
      });
      const safeLane = lane === 0 ? (rand() < 0.5 ? -0.62 : 0.62) : 0;
      objects.push({
        id: nextObjId++,
        kind: 'gift',
        trackX: safeLane,
        dist: d + 4,
        altY: 0.25,
        width: 0.26,
        hit: false
      });
    } else {
      // Gift ribbon line of 3!
      const startX = (rand() - 0.5) * 0.8;
      for (let k = 0; k < 3; k++) {
        objects.push({
          id: nextObjId++,
          kind: 'gift',
          trackX: clamp(startX + (k - 1) * 0.14, -0.78, 0.78),
          dist: d + k * 9,
          altY: 0.25,
          width: 0.26,
          hit: false
        });
      }
    }

    // Roadside cheering otaku every ~105m
    if (d % 105 === 20) {
      const side = rand() < 0.5 ? -1.08 : 1.08;
      objects.push({
        id: nextObjId++,
        kind: 'fan_cheer',
        isNeka: false,
        trackX: side,
        dist: d + 10,
        altY: 0,
        width: 0.35,
        hit: false
      });
    }
  }

  // Guarantee 3 VIP Neka cheering spots along this full-length World City course!
  for (const frac of [0.26, 0.54, 0.82]) {
    const nd = Math.round(courseLen * frac);
    objects.push({
      id: nextObjId++,
      kind: 'fan_cheer',
      isNeka: true,
      trackX: frac === 0.54 ? 0.92 : -0.92,
      dist: nd,
      altY: 0,
      width: 0.45,
      hit: false
    });
  }

  // 3. Finish Line Arch at courseLen!
  objects.push({
    id: nextObjId++,
    kind: 'finish',
    trackX: 0,
    dist: courseLen,
    altY: 0,
    width: 2.2,
    hit: false
  });

  // Sort by distance for clean processing
  objects.sort((a, b) => a.dist - b.dist);

  return {
    seasonId,
    trackId: track.id,
    track,
    courseLength: courseLen,
    megaJumps,
    checkpoints: checkpoints.map(c => c.dist),
    sector: 1,
    dist: 0,
    speed: 36, // m/s (~72 km/h display = speed * 2.2)
    baseTopSpeed: 54 + (track.stars - 2) * 1.4,
    trackX: 0, // [-0.95..+0.95]
    targetTrackX: 0,
    steerVx: 0,
    tuckAmount: 0, // -1 (brake) .. +1 (aero tuck speed boost)
    driftCharge: 0, // 0..1 continuous carving drift charge -> Mini-Turbo on release!
    airY: 0, // altitude in meters above snow
    airVz: 0,
    airTime: 0,
    airStartDist: 0,
    currentJumpDist: 0,
    longestJump: 0,
    trickSpin: 0, // 0..1 animation progress for 360/720 air spin!
    tricksInJump: 0,
    maxTricksInJump: 1,
    trickDoneInJump: false,
    trickCount: 0,
    jumpCount: 0,
    gatesHit: 0,
    boostPadsHit: 0,
    closeCalls: 0,
    giftsCollected: 0,
    smashes: 0,
    turboTimer: 0,
    boostTimer: 0,
    spinoutTimer: 0,
    slipstreamTimer: 0,
    raceTime: 0,
    rank: 1, // 1 or 2
    finished: false,
    finishRank: 1,
    // Head-to-Head Rival Sleigh Racer tailored per World City!
    rivalIdolId: track.rivalIdolId,
    rivalName: track.rivalName,
    rivalPace: track.rivalPace,
    rivalDist: 24, // Rival starts slightly ahead so you chase & overtake!
    rivalX: 0.28,
    rivalAirY: 0,
    rivalSpeed: track.rivalPace - 3,
    rivalTaunt: '',
    rivalTauntTimer: 0,
    // 3D Carved Twin Runner Snow Tracks (stored in world coordinates!)
    tracks: [],
    // Track objects
    objects
  };
}

export function stepSleighRace(engine, dt) {
  const s = engine.state;
  const r = s.sleigh;
  if (!r) return;

  r.raceTime += dt;
  s.elapsed += dt;
  s.stageTime = r.raceTime;

  if (s.invulnTimer > 0) s.invulnTimer = Math.max(0, s.invulnTimer - dt);
  if (s.bannerTimer > 0) s.bannerTimer = Math.max(0, s.bannerTimer - dt);
  if (s.shakeTimer > 0) s.shakeTimer = Math.max(0, s.shakeTimer - dt);
  if (s.grazeFlash > 0) s.grazeFlash = Math.max(0, s.grazeFlash - dt);
  if (r.turboTimer > 0) r.turboTimer = Math.max(0, r.turboTimer - dt);
  if (r.boostTimer > 0) r.boostTimer = Math.max(0, r.boostTimer - dt);
  if (r.spinoutTimer > 0) r.spinoutTimer = Math.max(0, r.spinoutTimer - dt);
  if (r.rivalTauntTimer > 0) r.rivalTauntTimer = Math.max(0, r.rivalTauntTimer - dt);
  if (s.cutIn) {
    s.cutIn.timer -= dt;
    if (s.cutIn.timer <= 0) s.cutIn = null;
  }

  // Sync turboTimer with feverTimer/uoTimer so HUD & overlay stay coherent
  s.feverTimer = r.turboTimer;

  // 1. Steering & Tuck (Keyboard + Touch Drag mapped smoothly into trackX [-0.95..0.95])
  const kx = (s.moveRight ? 1 : 0) - (s.moveLeft ? 1 : 0);
  const ky = (s.moveDown ? 1 : 0) - (s.moveUp ? 1 : 0);
  if (kx !== 0) {
    r.targetTrackX = clamp(r.targetTrackX + kx * 1.95 * dt, -0.94, 0.94);
  }
  if (ky !== 0) {
    // Up = tuck forward (faster!), Down = lean back brake
    r.tuckAmount = clamp(r.tuckAmount - ky * 2.8 * dt, -0.7, 1.0);
  } else {
    r.tuckAmount *= Math.max(0, 1 - dt * 2.5);
  }

  // Silky snow-carve inertia (slightly floatier in Big Air!)
  const grip = r.airY > 0.05 ? 5.8 : 11.5;
  const prevTrackX = r.trackX;
  const desiredVx = (r.targetTrackX - r.trackX) * grip;
  r.steerVx += (desiredVx - r.steerVx) * Math.min(1, dt * (r.airY > 0.05 ? 7 : 13));
  r.trackX = clamp(r.trackX + r.steerVx * dt, -0.96, 0.96);
  // Also gently pull downhill along steep curve centrifugal force (subtle realism!)
  if (r.airY <= 0.05 && Math.abs(r.steerVx) < 0.25) {
    const curvePush = -getSlopeCurve(r.dist, r.track) * 0.055 * (r.speed / 55);
    r.trackX = clamp(r.trackX + curvePush * dt, -0.96, 0.96);
    r.targetTrackX = clamp(r.targetTrackX + curvePush * 0.5 * dt, -0.96, 0.96);
  }

  // Mirror trackX back to engine.state.playerX/playerVx for audio/renderer/tests!
  s.playerX = 210 + r.trackX * 165;
  s.playerVx = ((r.trackX - prevTrackX) / Math.max(0.001, dt)) * 165;

  // Carving hard on snow charges Turbo Gauge + Drift Mini-Turbo!
  if (r.airY <= 0.05 && Math.abs(r.steerVx) > 0.55) {
    if (r.turboTimer <= 0) s.fever = clamp(s.fever + Math.abs(r.steerVx) * 6.5 * dt, 0, 100);
    r.driftCharge = Math.min(1, r.driftCharge + dt * 0.95);
  } else {
    if (r.airY <= 0.05 && r.driftCharge >= 0.72) {
      // Release Drift Mini-Turbo!
      r.boostTimer = Math.max(r.boostTimer, 1.1);
      r.speed = Math.min(84, r.speed + 10);
      const dPts = Math.round(350 * (s.regimeBonus?.scoreMult || 1));
      s.score += dPts;
      engine.addPopup(s.playerX, 535, `🔥 DRIFT BOOST! +${dPts}`, '#ff9e2c', 15);
      engine.emit({ type: 'sleigh_gate', sky: false, x: s.playerX, y: 565 });
    }
    r.driftCharge = Math.max(0, r.driftCharge - dt * 2.6);
  }

  // 2. Downhill Speed Physics (Gravity + Tuck + Boosts + Slipstream + Off-track snowbank drag)
  const grade = getSlopeDropRate(r.dist, r.track);
  const offTrack = Math.abs(r.trackX) > 0.88 && r.airY <= 0.05;
  const slipstream = (r.rivalDist - r.dist > 5) && (r.rivalDist - r.dist < 34) && Math.abs(r.rivalX - r.trackX) < 0.36;
  r.slipstreamTimer = slipstream ? Math.min(1, r.slipstreamTimer + dt * 2.5) : Math.max(0, r.slipstreamTimer - dt * 3);

  let targetSpeed = r.baseTopSpeed * (s.stageConfig?.mountSpeedMult ? 0.92 + s.stageConfig.mountSpeedMult * 0.08 : 1);
  targetSpeed += Math.max(0, grade) * 14; // Steeper downhill = faster!
  targetSpeed += r.tuckAmount * 9;
  if (r.turboTimer > 0) targetSpeed = 88; // ~195 km/h BLAZING TURBO!
  else if (r.boostTimer > 0) targetSpeed = Math.max(targetSpeed + 18, 72);
  if (slipstream) targetSpeed += 10;
  if (r.spinoutTimer > 0) targetSpeed = 24;
  else if (offTrack) targetSpeed *= 0.78;

  const accelRate = targetSpeed > r.speed ? (r.turboTimer > 0 ? 55 : 22) : 28;
  r.speed += (targetSpeed - r.speed) * Math.min(1, (accelRate / 30) * dt * 2.2);
  r.speed = clamp(r.speed, 18, 92);

  const prevDist = r.dist;
  r.dist += r.speed * dt;
  s.scrollY += r.speed * 14 * dt;

  // Continuous distance score + combo heat
  s.score += Math.round(r.speed * 1.4 * dt * (s.regimeBonus?.scoreMult || 1));
  s.heatTier = r.turboTimer > 0 ? 3 : r.speed >= 68 ? 2 : r.speed >= 52 ? 1 : 0;

  // 3. 3D Jump & Gravity Physics (Big Air Distance Meter & 360/720 Air Tricks!)
  if (r.airY > 0 || r.airVz > 0) {
    r.airTime += dt;
    r.airY += r.airVz * dt;
    r.airVz -= 15.2 * dt; // crisp arcade ski-jump gravity!
    r.currentJumpDist = Math.max(0, Math.round(r.dist - r.airStartDist));
    if (r.trickSpin > 0 && r.trickSpin < 1) {
      r.trickSpin = Math.min(1, r.trickSpin + dt * 2.1);
    }
    if (r.airY <= 0) {
      r.airY = 0;
      r.airVz = 0;
      const landedDist = r.currentJumpDist;
      const bigLanding = r.airTime >= 0.85;
      if (landedDist > r.longestJump) r.longestJump = landedDist;
      r.airTime = 0;
      r.currentJumpDist = 0;
      r.trickSpin = 0;
      r.tricksInJump = 0;
      r.maxTricksInJump = 1;
      r.trickDoneInJump = false;
      if (bigLanding) {
        r.boostTimer = Math.max(r.boostTimer, 1.45);
        r.speed = Math.min(86, r.speed + 13);
        s.shakeTimer = 0.22;
        s.shakePower = 4.5;
        engine.addPopup(s.playerX, 530, `❄️ BIG AIR ${landedDist}m! 완벽 착지 +15 km/h`, '#4de1d6', 16);
        engine.emit({ type: 'sleigh_land', big: true });
      }
    }
  } else {
    // Record carved twin sled runner tracks on the snow!
    if (r.tracks.length === 0 || r.dist - r.tracks[r.tracks.length - 1].dist >= 2.2) {
      r.tracks.push({ trackX: r.trackX, dist: r.dist });
      if (r.tracks.length > 48) r.tracks.shift();
    }
  }

  // 4. Rival Sleigh Racer AI (Exciting rubber-banded downhill duel scaled to this World City!)
  const gap = r.dist - r.rivalDist;
  let rivalTargetSpd = (r.rivalPace || 53.5) + Math.sin(r.raceTime * 0.9) * 3.5;
  if (gap > 55) rivalTargetSpd += 8.5; // Catches up if far behind
  else if (gap < -70) rivalTargetSpd -= 7.5; // Gives you an exciting chance to overtake!
  r.rivalSpeed += (rivalTargetSpd - r.rivalSpeed) * Math.min(1, dt * 2.4);
  r.rivalDist += r.rivalSpeed * dt;
  r.rivalX = Math.sin(r.rivalDist * 0.011) * 0.56;
  // Rival also jumps off this city's Mega Jump lips in 3D!
  let rAir = 0;
  for (const jd of (r.megaJumps || MEGA_JUMP_DISTS)) {
    const d = r.rivalDist - jd;
    if (d > 0 && d < 85) {
      rAir = Math.sin((d / 85) * Math.PI) * 5.2;
    }
  }
  r.rivalAirY = rAir;

  const prevRank = r.rank;
  r.rank = r.dist >= r.rivalDist ? 1 : 2;
  if (r.rank === 1 && prevRank === 2 && r.rivalTauntTimer <= 0) {
    r.rivalTaunt = r.seasonId === 'christmas' ? '앗!! 루돌프 썰매가 너무 빨라!!' : '구름 썰매에 추월당했어?!';
    r.rivalTauntTimer = 2.6;
    engine.addPopup(210, 260, '🔥 라이벌 추월!! 1ST PLACE!!', '#ffd83b', 18);
    engine.emit({ type: 'perfect' });
  } else if (r.rank === 2 && prevRank === 1 && r.rivalTauntTimer <= 0) {
    r.rivalTaunt = r.seasonId === 'christmas' ? '후훗, 내가 먼저 골인할게!' : '여명의 1위는 내 거야!';
    r.rivalTauntTimer = 2.4;
  }

  // 5. Collisions with 3D Track Objects!
  for (const obj of r.objects) {
    if (obj.hit) continue;
    // Check if player crossed obj.dist this tick (or is right on it)
    const crossed = (prevDist <= obj.dist + 2.5) && (r.dist >= obj.dist - 2.5);
    if (!crossed) continue;

    const dx = Math.abs(r.trackX - obj.trackX);

    if (obj.kind === 'mega_ramp') {
      obj.hit = true;
      r.airVz = 16.0;
      r.airY = Math.max(r.airY, 0.38);
      r.airTime = 0;
      r.airStartDist = r.dist;
      r.currentJumpDist = 0;
      r.tricksInJump = 0;
      r.maxTricksInJump = 2; // Mega Jumps allow 360° -> 720° DOUBLE SUPER TRICK!!
      r.trickDoneInJump = false;
      r.jumpCount++;
      r.speed = Math.min(86, r.speed + 15);
      s.combo++;
      s.maxCombo = Math.max(s.maxCombo, s.combo);
      const pts = Math.round(1000 * (s.regimeBonus?.scoreMult || 1));
      s.score += pts;
      s.fever = clamp(s.fever + 20, 0, 100);
      engine.showBanner(`🚀 ${obj.label}`, '공중 스카이 링 돌파 & 연타로 720° 더블 트릭 도전!', '#4de1d6', 2.0);
      engine.addPopup(210, 420, `🚀 MEGA BIG AIR!! +${pts}`, '#4de1d6', 19);
      engine.emit({ type: 'sleigh_jump', mega: true, x: s.playerX, y: 560 });
    } else if (obj.kind === 'checkpoint') {
      obj.hit = true;
      r.sector = obj.sector || (r.sector + 1);
      r.boostTimer = Math.max(r.boostTimer, 1.6);
      r.speed = Math.min(84, r.speed + 12);
      const pts = Math.round(1500 * (s.regimeBonus?.scoreMult || 1));
      s.score += pts;
      s.fever = clamp(s.fever + 18, 0, 100);
      r.rivalTaunt = r.sector >= 3 ? '여기서부터가 진짜 피날레 승부야!!' : '체크포인트 통과! 놓치지 마!';
      r.rivalTauntTimer = 2.6;
      engine.showBanner(`🏁 ${obj.label}`, `구간 기록 ${r.raceTime.toFixed(1)}초 · ${r.rank === 1 ? '현재 1위 선두 질주 중!' : '라이벌 바짝 추격 중!'}`, r.sector >= 3 ? '#ff4b6e' : '#ffd83b', 2.2);
      engine.addPopup(210, 440, `⏱️ CHECKPOINT +${pts}!`, '#ffd83b', 18);
      engine.emit({ type: 'sleigh_gate', sky: true, x: 210, y: 480 });
    } else if (obj.kind === 'boost_pad' && dx <= obj.width * 0.72 && r.airY < 0.5) {
      obj.hit = true;
      r.boostPadsHit++;
      r.boostTimer = Math.max(r.boostTimer, 1.75);
      r.speed = Math.min(86, r.speed + 14);
      s.combo++;
      s.maxCombo = Math.max(s.maxCombo, s.combo);
      const pts = Math.round(550 * (s.regimeBonus?.scoreMult || 1));
      s.score += pts;
      s.fever = clamp(s.fever + 15, 0, 100);
      engine.addPopup(s.playerX, 510, `⚡ BOOST PAD! +${pts}`, '#00d4ff', 17);
      engine.emit({ type: 'sleigh_gate', sky: false, x: s.playerX, y: 560 });
    } else if (obj.kind === 'ramp' && dx <= obj.width * 0.72 && r.airY < 0.7) {
      obj.hit = true;
      r.airVz = 10.6;
      r.airY = Math.max(r.airY, 0.28);
      r.airTime = 0;
      r.airStartDist = r.dist;
      r.currentJumpDist = 0;
      r.tricksInJump = 0;
      r.maxTricksInJump = 1;
      r.trickDoneInJump = false;
      r.jumpCount++;
      r.speed = Math.min(82, r.speed + 8);
      s.combo++;
      s.maxCombo = Math.max(s.maxCombo, s.combo);
      const pts = Math.round(550 * (s.regimeBonus?.scoreMult || 1));
      s.score += pts;
      s.fever = clamp(s.fever + 12, 0, 100);
      engine.addPopup(s.playerX, 490, `🏂 JUMP!! +${pts}`, '#4de1d6', 17);
      engine.emit({ type: 'sleigh_jump', mega: false, x: s.playerX, y: 560 });
    } else if (obj.kind === 'sky_ring' && dx <= 0.42 && Math.abs(r.airY - obj.altY) <= 2.4) {
      obj.hit = true;
      r.giftsCollected++;
      s.chekiCount++;
      s.combo++;
      s.maxCombo = Math.max(s.maxCombo, s.combo);
      const pts = Math.round(950 * (s.regimeBonus?.scoreMult || 1));
      s.score += pts;
      s.fever = clamp(s.fever + 16, 0, 100);
      engine.addPopup(s.playerX, 430, `🌟 SKY RING!! +${pts}`, '#ffd83b', 18);
      engine.emit({ type: 'sleigh_gate', sky: true, x: s.playerX, y: 460 });
    } else if (obj.kind === 'gate' && dx <= obj.width * 0.62) {
      obj.hit = true;
      r.gatesHit++;
      r.boostTimer = Math.max(r.boostTimer, 1.8);
      r.speed = Math.min(84, r.speed + 15);
      s.combo++;
      s.maxCombo = Math.max(s.maxCombo, s.combo);
      const pts = Math.round(650 * (s.regimeBonus?.scoreMult || 1));
      s.score += pts;
      s.fever = clamp(s.fever + 18, 0, 100);
      engine.addPopup(s.playerX, 500, `⚡ SLALOM BOOST! +${pts}`, '#38ef7d', 17);
      engine.emit({ type: 'sleigh_gate', sky: false, x: s.playerX, y: 550 });
    } else if (obj.kind === 'gift' && dx <= 0.34 && Math.abs(r.airY - obj.altY) <= 1.8) {
      obj.hit = true;
      r.giftsCollected++;
      s.chekiCount++;
      s.combo++;
      s.maxCombo = Math.max(s.maxCombo, s.combo);
      const pts = Math.round(400 * (s.regimeBonus?.scoreMult || 1));
      s.score += pts;
      s.fever = clamp(s.fever + 10, 0, 100);
      const label = r.seasonId === 'christmas' ? `🎁 선물 +${pts}` : `🧧 복주머니 +${pts}`;
      engine.addPopup(s.playerX, 515, label, '#ffd83b', 15);
      engine.emit({ type: 'item', itemType: 'cheki', item: { color: '#ffd83b' } });
    } else if (obj.kind === 'fan_cheer' && dx <= 0.85) {
      obj.hit = true;
      const isNeka = Boolean(obj.isNeka);
      const fanGain = isNeka ? 18 : 6;
      const pts = Math.round((isNeka ? 1800 : 500) * (s.regimeBonus?.scoreMult || 1));
      s.fans += fanGain;
      s.score += pts;
      s.combo++;
      s.maxCombo = Math.max(s.maxCombo, s.combo);
      if (isNeka) {
        s.fever = 100;
        r.boostTimer = Math.max(r.boostTimer, 2.2);
        s.nekaWins++;
        engine.addPopup(210, 440, `👑 VIP 네카 응원!! TURBO 100%! +${pts}`, '#ffdf4d', 18);
        engine.emit({ type: 'neka_won', x: s.playerX, y: 520 });
      } else {
        s.fever = clamp(s.fever + 8, 0, 100);
        engine.addPopup(s.playerX, 505, `💛 연도 오타 입덕! +${fanGain}명`, '#ff6ba9', 15);
        engine.emit({ type: 'otaku_satisfied', otakuType: 'oshi', perfect: false, x: s.playerX, y: 540 });
      }
    } else if (obj.kind === 'obstacle' && dx > 0.27 && dx <= 0.5 && !obj.grazed && r.airY < 0.72) {
      // Thrilling Near-Miss Close-Call Carve!
      obj.grazed = true;
      r.closeCalls++;
      s.grazeCount++;
      s.grazeFlash = 0.28;
      s.combo++;
      s.maxCombo = Math.max(s.maxCombo, s.combo);
      const pts = Math.round(420 * (s.regimeBonus?.scoreMult || 1));
      s.score += pts;
      s.fever = clamp(s.fever + 12, 0, 100);
      engine.addPopup(s.playerX, 495, `⚡ CLOSE CALL!! +${pts}`, '#38bdf8', 16);
      engine.emit({ type: 'graze', x: s.playerX, y: 565 });
    } else if (obj.kind === 'obstacle' && dx <= 0.27) {
      if (r.airY >= 0.72) {
        // Cleanly jumped over!
        obj.hit = true;
        const pts = Math.round(450 * (s.regimeBonus?.scoreMult || 1));
        s.score += pts;
        engine.addPopup(s.playerX, 470, `✨ OVER JUMP! +${pts}`, '#4de1d6', 15);
      } else if (r.turboTimer > 0) {
        // Turbo Smash right through the obstacle!
        obj.hit = true;
        obj.smashed = true;
        r.smashes++;
        const pts = Math.round(500 * (s.regimeBonus?.scoreMult || 1));
        s.score += pts;
        s.shakeTimer = 0.16;
        s.shakePower = 4;
        engine.addPopup(s.playerX, 500, `💥 TURBO SMASH!! +${pts}`, '#ff7b00', 17);
        engine.emit({ type: 'graze', x: s.playerX, y: 560 });
      } else if (s.invulnTimer <= 0) {
        obj.hit = true;
        if (s.shield > 0) {
          s.shield--;
          s.invulnTimer = 1.2;
          s.shakeTimer = 0.2;
          s.shakePower = 4;
          engine.addPopup(s.playerX, 500, '🛡 실드 방어! 노 대미지!', '#4de1d6', 16);
          engine.emit({ type: 'shield_block' });
        } else {
          s.hp = Math.max(1, s.hp - 1); // Keep sledding fun — slows you down & breaks combo instead of harsh instant death unless out of HP? Actually let's decrement normally and allow 3 hearts!
          // Wait: allow normal HP depletion to 0 only if hp was already 1
          // Let's keep it thrilling & fair: lose 1 HP, spinout slowdown, invuln 1.5s!
          r.spinoutTimer = 0.95;
          r.speed = Math.max(22, r.speed * 0.45);
          s.combo = 0;
          s.invulnTimer = 1.6;
          s.shakeTimer = 0.34;
          s.shakePower = 7;
          engine.addPopup(s.playerX, 500, '💥 눈더미 충돌! 속도 급감!', '#ff526b', 17);
          engine.emit({ type: 'hurt', hp: s.hp });
        }
      }
    } else if (obj.kind === 'finish') {
      obj.hit = true;
      r.finished = true;
      r.finishRank = r.dist >= r.rivalDist ? 1 : 2;
      const winBonus = r.finishRank === 1 ? 18000 : 8000;
      s.score += Math.round(winBonus * (s.regimeBonus?.scoreMult || 1));
      s.fans += r.finishRank === 1 ? 95 : 45;
      engine.showBanner(
        r.finishRank === 1 ? '🏆 1ST PLACE FINISH!!' : '🥈 2ND PLACE FINISH!',
        `완주 기록 ${r.raceTime.toFixed(1)}초 · 점프 ${r.jumpCount}회 · 트릭 ${r.trickCount}회!`,
        r.finishRank === 1 ? '#ffd83b' : '#4de1d6',
        2.6
      );
      engine.emit({ type: 'boss_clear', kind: 'seasonal', rivalTeamId: null, audienceShare: r.finishRank === 1 ? 85 : 55 });
      s.mode = 'cheki';
      s.chekiTimer = 5.0;
      s.chekiSnaps = 0;
      s.chekiBonusScore = 0;
      engine.emit({ type: 'cheki_start', chekiCount: s.chekiCount });
      return;
    }
  }

  engine.updatePopups(dt);
}

export function triggerSleighAction(engine) {
  const s = engine.state;
  const r = s.sleigh;
  if (!r || s.mode !== 'play') return false;

  // 1. While airborne -> 360° Spin -> 720° DOUBLE SUPER TRICK on Mega Jumps!!
  const canTrick = r.airY > 0.42 && r.tricksInJump < (r.maxTricksInJump || 1);
  if (canTrick) {
    r.tricksInJump++;
    r.trickDoneInJump = r.tricksInJump >= (r.maxTricksInJump || 1);
    r.trickSpin = 0.01;
    r.trickCount++;
    const isDouble = r.tricksInJump >= 2;
    r.airVz = Math.max(r.airVz, isDouble ? 4.2 : 3.4); // Stylish hang-time pop!
    s.combo += isDouble ? 3 : 2;
    s.maxCombo = Math.max(s.maxCombo, s.combo);
    const pts = Math.round((isDouble ? 2400 : 1500) * (s.regimeBonus?.scoreMult || 1));
    s.score += pts;
    s.fever = clamp(s.fever + (isDouble ? 34 : 26), 0, 100);
    const trickName = isDouble
      ? '🔥 720° 더블 슈퍼 트릭!!'
      : (r.seasonId === 'christmas' ? '✨ 360° 루돌프 에어 트릭!!' : '✨ 360° 황금 구름 에어 트릭!!');
    engine.addPopup(s.playerX, isDouble ? 395 : 415, `${trickName} +${pts}`, isDouble ? '#ff7b00' : '#ffe875', isDouble ? 19 : 18);
    engine.emit({ type: 'sleigh_trick', double: isDouble, x: s.playerX, y: 450 });
    return true;
  }

  // 2. On ground with Turbo 100% -> Blazing Downhill Turbo Rush!!
  if (s.fever >= 100 && r.turboTimer <= 0) {
    s.fever = 0;
    r.turboTimer = 3.8;
    r.speed = 88;
    s.shakeTimer = 0.25;
    s.shakePower = 5;
    engine.triggerCutIn(
      'chusi',
      r.seasonId === 'christmas' ? '🦌 루돌프 하이퍼 터보!!' : '🌅 해돋이 황금 터보!!',
      '195 km/h 초고속 돌파 · 장애물 전부 파괴!!',
      r.seasonId === 'christmas' ? '#ff4b6e' : '#ffd83b',
      1.35
    );
    engine.emit({ type: 'uo_burst', x: s.playerX, y: 580 });
    return true;
  }

  return false;
}
