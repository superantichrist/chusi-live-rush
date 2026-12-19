// True 3D Pseudo-3D Downhill Sleigh Racing Engine (OutRun / SSX Alpine Chase-Cam!)
// Powers both Christmas Rudolph Sleigh Downhill & New Year Sunrise Cloud Sleigh Downhill!

export const COURSE_LENGTH = 2400; // meters to Finish Arch
export const MEGA_JUMP_DISTS = Object.freeze([580, 1300, 1920]);
export const MAX_DRAW_DIST = 165;

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

// Deterministic alpine S-curve curvature at any distance (m)
export function getSlopeCurve(dist) {
  return Math.sin(dist * 0.0044) * 0.88 + Math.cos(dist * 0.0098) * 0.42;
}

// Continuous downhill grade & dramatic cliff drop-offs after Mega Jump lips!
export function getSlopeDropRate(dist) {
  let drop = 0.24 + 0.14 * Math.sin(dist * 0.0065);
  for (const jd of MEGA_JUMP_DISTS) {
    const d = dist - jd;
    if (d >= -28 && d < 0) {
      // Ski-jump ramp lip curving slightly upward right before launch!
      drop -= (1 - Math.abs(d) / 28) * 0.48;
    } else if (d >= 0 && d < 95) {
      // Dramatic steep alpine valley drop right after the jump lip!
      drop += Math.sin((d / 95) * Math.PI) * 0.92;
    }
  }
  return drop;
}

// Project a 3D course point (trackX in [-1.5..1.5], worldDist in m, altY in m) to 2D screen coords
export function project3DPoint(worldTrackX, worldDist, altY, camera, stageW = 420, stageH = 760) {
  const dz = worldDist - camera.dist;
  if (dz <= 0.5) return null;

  const depth = dz + 11;
  const scale = 235 / depth; // ~19.5 at dz=1, ~1.3 at dz=170

  // Integrate gentle road curve & downhill drop between camera and point (3-sample Simpson approx)
  const midDist = camera.dist + dz * 0.5;
  const avgCurve = (getSlopeCurve(camera.dist) + 2 * getSlopeCurve(midDist) + getSlopeCurve(worldDist)) * 0.25;
  const curveShift = avgCurve * dz * dz * 0.0022;

  const avgDrop = (getSlopeDropRate(camera.dist) + 2 * getSlopeDropRate(midDist) + getSlopeDropRate(worldDist)) * 0.25;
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

export function createSleighRaceState(seasonId = 'christmas', rand = Math.random) {
  const isXmas = seasonId !== 'newyear';
  const objects = [];
  let nextObjId = 1;

  // 1. Place the 3 signature MEGA JUMP ZONES + floating mid-air Sky Bonus Rings!
  for (let j = 0; j < MEGA_JUMP_DISTS.length; j++) {
    const jd = MEGA_JUMP_DISTS[j];
    objects.push({
      id: nextObjId++,
      kind: 'mega_ramp',
      trackX: 0,
      dist: jd,
      altY: 0,
      width: 1.9,
      hit: false,
      label: j === 2 ? 'FINAL BIG JUMP!!' : `MEGA JUMP ${j + 1}!`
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

  // 2. Populate winding downhill course (90m .. COURSE_LENGTH - 80m) with gates, ramps, gifts, obstacles & cheering fans!
  const obstacleTypes = isXmas ? ['snowman', 'pine', 'ice_rock'] : ['drum_gate', 'cloud_rock', 'lantern_pillar'];
  for (let d = 90; d < COURSE_LENGTH - 75; d += 34) {
    // Keep Mega Jump launch & landing zones clean of ground hazards!
    const nearMega = MEGA_JUMP_DISTS.some(jd => d >= jd - 38 && d <= jd + 95);
    if (nearMega) continue;

    const r = rand();
    const lane = [-0.62, 0, 0.62][Math.floor(rand() * 3)];

    if (d % 136 === 90 || r < 0.24) {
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
      // Bonus gift right behind the gate
      objects.push({
        id: nextObjId++,
        kind: 'gift',
        trackX: gx,
        dist: d + 12,
        altY: 0.25,
        width: 0.26,
        hit: false
      });
    } else if (r < 0.44) {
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
    } else if (r < 0.72) {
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

    // Roadside cheering otaku every ~110m
    if (d % 102 === 22) {
      const side = rand() < 0.5 ? -1.08 : 1.08;
      objects.push({
        id: nextObjId++,
        kind: 'fan_cheer',
        isNeka: d > 850 && d < 1050,
        trackX: side,
        dist: d + 10,
        altY: 0,
        width: 0.35,
        hit: false
      });
    }
  }

  // Guarantee VIP Neka cheering spot at 980m & 1660m!
  for (const nd of [980, 1660]) {
    objects.push({
      id: nextObjId++,
      kind: 'fan_cheer',
      isNeka: true,
      trackX: nd === 980 ? -0.92 : 0.92,
      dist: nd,
      altY: 0,
      width: 0.45,
      hit: false
    });
  }

  // 3. Finish Line Arch at COURSE_LENGTH!
  objects.push({
    id: nextObjId++,
    kind: 'finish',
    trackX: 0,
    dist: COURSE_LENGTH,
    altY: 0,
    width: 2.2,
    hit: false
  });

  // Sort by distance for clean processing
  objects.sort((a, b) => a.dist - b.dist);

  return {
    seasonId,
    courseLength: COURSE_LENGTH,
    dist: 0,
    speed: 36, // m/s (~72 km/h display = speed * 2.2)
    baseTopSpeed: 54,
    trackX: 0, // [-0.95..+0.95]
    targetTrackX: 0,
    steerVx: 0,
    tuckAmount: 0, // -1 (brake) .. +1 (aero tuck speed boost)
    airY: 0, // altitude in meters above snow
    airVz: 0,
    airTime: 0,
    trickSpin: 0, // 0..1 animation progress for 360 air spin!
    trickDoneInJump: false,
    trickCount: 0,
    jumpCount: 0,
    gatesHit: 0,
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
    // Head-to-Head Rival Sleigh Racer!
    rivalIdolId: isXmas ? 'reina' : 'serena',
    rivalName: isXmas ? '스노우 레이나' : '문라이트 세레나',
    rivalDist: 24, // Rival starts slightly ahead so you chase & overtake!
    rivalX: 0.28,
    rivalAirY: 0,
    rivalSpeed: 49,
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
    const curvePush = -getSlopeCurve(r.dist) * 0.055 * (r.speed / 55);
    r.trackX = clamp(r.trackX + curvePush * dt, -0.96, 0.96);
    r.targetTrackX = clamp(r.targetTrackX + curvePush * 0.5 * dt, -0.96, 0.96);
  }

  // Mirror trackX back to engine.state.playerX/playerVx for audio/renderer/tests!
  s.playerX = 210 + r.trackX * 165;
  s.playerVx = ((r.trackX - prevTrackX) / Math.max(0.001, dt)) * 165;

  // Carving hard on snow charges Turbo Gauge!
  if (r.airY <= 0.05 && Math.abs(r.steerVx) > 0.55 && r.turboTimer <= 0) {
    s.fever = clamp(s.fever + Math.abs(r.steerVx) * 6.5 * dt, 0, 100);
  }

  // 2. Downhill Speed Physics (Gravity + Tuck + Boosts + Slipstream + Off-track snowbank drag)
  const grade = getSlopeDropRate(r.dist);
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

  // 3. 3D Jump & Gravity Physics (Big Air & 360 Air Trick!)
  if (r.airY > 0 || r.airVz > 0) {
    r.airTime += dt;
    r.airY += r.airVz * dt;
    r.airVz -= 15.2 * dt; // crisp arcade ski-jump gravity!
    if (r.trickSpin > 0 && r.trickSpin < 1) {
      r.trickSpin = Math.min(1, r.trickSpin + dt * 1.85);
    }
    if (r.airY <= 0) {
      r.airY = 0;
      r.airVz = 0;
      const bigLanding = r.airTime >= 0.85;
      r.airTime = 0;
      r.trickSpin = 0;
      r.trickDoneInJump = false;
      if (bigLanding) {
        r.boostTimer = Math.max(r.boostTimer, 1.35);
        r.speed = Math.min(84, r.speed + 12);
        s.shakeTimer = 0.22;
        s.shakePower = 4.5;
        engine.addPopup(s.playerX, 535, '❄️ 완벽 착지 부스트!! +15 km/h', '#4de1d6', 16);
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

  // 4. Rival Sleigh Racer AI (Exciting rubber-banded downhill duel!)
  const gap = r.dist - r.rivalDist;
  let rivalTargetSpd = 53.5 + Math.sin(r.raceTime * 0.9) * 3.5;
  if (gap > 55) rivalTargetSpd += 8.5; // Catches up if far behind
  else if (gap < -70) rivalTargetSpd -= 7.5; // Gives you an exciting chance to overtake!
  r.rivalSpeed += (rivalTargetSpd - r.rivalSpeed) * Math.min(1, dt * 2.4);
  r.rivalDist += r.rivalSpeed * dt;
  r.rivalX = Math.sin(r.rivalDist * 0.011) * 0.56;
  // Rival also jumps off Mega Jump lips in 3D!
  let rAir = 0;
  for (const jd of MEGA_JUMP_DISTS) {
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
      r.airVz = 15.6;
      r.airY = Math.max(r.airY, 0.38);
      r.airTime = 0;
      r.trickDoneInJump = false;
      r.jumpCount++;
      r.speed = Math.min(85, r.speed + 14);
      s.combo++;
      s.maxCombo = Math.max(s.maxCombo, s.combo);
      const pts = Math.round(1000 * (s.regimeBonus?.scoreMult || 1));
      s.score += pts;
      s.fever = clamp(s.fever + 20, 0, 100);
      engine.showBanner(`🚀 ${obj.label}`, '공중에서 스카이 링을 통과 & [트릭!] 터치로 360° 회전!', '#4de1d6', 2.0);
      engine.addPopup(210, 420, `🚀 MEGA BIG AIR!! +${pts}`, '#4de1d6', 19);
      engine.emit({ type: 'sleigh_jump', mega: true, x: s.playerX, y: 560 });
    } else if (obj.kind === 'ramp' && dx <= obj.width * 0.72 && r.airY < 0.7) {
      obj.hit = true;
      r.airVz = 10.6;
      r.airY = Math.max(r.airY, 0.28);
      r.airTime = 0;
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

  // 1. While airborne -> 360° Air Trick!!
  if (r.airY > 0.45 && !r.trickDoneInJump) {
    r.trickDoneInJump = true;
    r.trickSpin = 0.01;
    r.trickCount++;
    r.airVz = Math.max(r.airVz, 3.2); // Stylish little hang-time pop!
    s.combo += 2;
    s.maxCombo = Math.max(s.maxCombo, s.combo);
    const pts = Math.round(1500 * (s.regimeBonus?.scoreMult || 1));
    s.score += pts;
    s.fever = clamp(s.fever + 26, 0, 100);
    const trickName = r.seasonId === 'christmas' ? '✨ 360° 루돌프 에어 트릭!!' : '✨ 360° 황금 구름 에어 트릭!!';
    engine.addPopup(s.playerX, 415, `${trickName} +${pts}`, '#ffe875', 18);
    engine.emit({ type: 'sleigh_trick', x: s.playerX, y: 450 });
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
