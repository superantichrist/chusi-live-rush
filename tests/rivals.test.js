import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHAPTERS,
  IDOL_IDS,
  OTAKU_IDS,
  RIVAL_TEAM_IDS,
  affinityMultiplier,
  deckAdvantageAgainst
} from '../data.js';
import {
  migrateAndNormalizeSave,
  pickWaveringRival,
  calcRecruitChance,
  negotiateRecruit,
  negotiateRelease,
  negotiateAbsorbFans,
  applyBossDefeatDynamics,
  getActiveRivalRoster
} from '../regime.js';
import { LiveRushEngine } from '../engine.js';

test('20 chapters, 15 idols, 12 otaku, and cyclic affinities are properly defined', () => {
  assert.equal(CHAPTERS.length, 20);
  assert.equal(IDOL_IDS.length, 15);
  assert.equal(OTAKU_IDS.length, 12);
  assert.equal(RIVAL_TEAM_IDS.length, 3);

  // Cyclic RPS affinity multipliers: SUN > MYSTIC > PASSION > COOL > SUN
  assert.equal(affinityMultiplier('sun', 'mystic'), 1.35);
  assert.equal(affinityMultiplier('mystic', 'passion'), 1.35);
  assert.equal(affinityMultiplier('passion', 'cool'), 1.35);
  assert.equal(affinityMultiplier('cool', 'sun'), 1.35);
  assert.equal(affinityMultiplier('sun', 'cool'), 0.82);

  // Passion-heavy deck beats Cool rival Neon Blade
  assert.ok(deckAdvantageAgainst(['chusi', 'coco', 'berry', 'scarlet'], 'cool') > 1.15);
});

test('Sangokushi post-boss negotiation: release boosts goodwill, recruit accept/reject updates rosters cleanly', () => {
  const { save } = migrateAndNormalizeSave(null, '2026-12-09');
  save.scoutTickets = 5;

  // Karin (friendly trait) starts on neon_blade with goodwill 15
  assert.equal(save.memberStates.karin.status, 'rival');
  const beforeChance = calcRecruitChance(save, 'karin', 70, false);

  // 1. Release (쿨하게 배웅) massively increases goodwill (+40 for friendly trait!)
  const rel = negotiateRelease(save, 'karin', '2026-12-09');
  assert.equal(rel.ok, true);
  assert.equal(rel.goodwillGain, 40);
  const afterChance = calcRecruitChance(save, 'karin', 70, false);
  assert.ok(afterChance > beforeChance + 15, 'release raises future recruit chance dramatically');

  // 2. Rejected recruit still raises goodwill + grants ticket
  const rej = negotiateRecruit(save, 'karin', 70, false, () => 0.99, '2026-12-09');
  assert.equal(rej.accepted, false);
  assert.ok(rej.goodwillGain >= 12);

  // 3. Accepted recruit transfers Karin from neon_blade into active Mallang squad!
  const acc = negotiateRecruit(save, 'karin', 80, true, () => 0.01, '2026-12-09');
  assert.equal(acc.accepted, true);
  assert.equal(save.memberStates.karin.status, 'active');
  assert.equal(save.rivalTeams.neon_blade.members.includes('karin'), false);

  // 4. Absorb fans steals fans & cheki while lowering rival goodwill
  const abs = negotiateAbsorbFans(save, 'reina', 'neon_blade', '2026-12-09');
  assert.equal(abs.ok, true);
  assert.ok(abs.stolenFans >= 25);
});

test('boss defeat dynamics can defect a non-loyal member to the rival team and recapture prioritizes them', () => {
  const { save } = migrateAndNormalizeSave(null, '2026-12-09');
  save.memberStates.momo.status = 'active';
  save.selectedSquad = ['chusi', 'momo'];

  // Force deterministic defection roll (0.01 < ambition risk)
  const dyn = applyBossDefeatDynamics(save, 'neon_blade', ['chusi', 'momo'], () => 0.01, '2026-12-09');
  assert.equal(dyn.defectedIdolId, 'momo');
  assert.equal(save.memberStates.momo.status, 'rival');
  assert.equal(save.memberStates.momo.rivalTeamId, 'neon_blade');
  assert.ok(save.rivalTeams.neon_blade.members.includes('momo'));

  // Next time we beat neon_blade, Momo is prioritized as the wavering member to recapture!
  const wavering = pickWaveringRival(save, 'neon_blade', 'reina');
  assert.equal(wavering, 'momo');
  assert.ok(getActiveRivalRoster(save, 'neon_blade').includes('momo'));
});

test('rival team boss spawns real rival idol bosses and updates live audience share tug-of-war', () => {
  const engine = new LiveRushEngine();
  engine.startStory(9, ['chusi', 'coco', 'berry'], undefined, {
    rivalRosters: { neon_blade: ['reina', 'karin'] }
  }); // CH.10 Reina Boss!

  engine.spawnBossWave(engine.state.stageConfig.boss);
  assert.equal(engine.state.bossActive, true);
  assert.equal(engine.state.rivalTeamId, 'neon_blade');
  const bosses = engine.state.otakus.filter(o => o.isBoss);
  assert.equal(bosses.length, 2);
  assert.equal(bosses[0].bossIdolId, 'reina');
  assert.equal(bosses[1].bossIdolId, 'karin');
  assert.ok(engine.state.audienceShare >= 50, 'Passion deck starts with affinity advantage against Cool Neon Blade');
});

test('CH.6 boss dynamically scales to maxed Lv.4 4-idol squad (cannot be 1-second melted) and supports 3 phases + audience loss + otaku mood shifts', () => {
  const events = [];
  const engine = new LiveRushEngine(e => events.push(e));
  engine.startStory(5, ['chusi', 'sora', 'berry', 'coco'], undefined, {
    rivalRosters: { neon_blade: ['reina', 'karin'] }
  }); // CH.6!
  engine.state.kingbladeLv = 4;
  engine.spawnBossWave(engine.state.stageConfig.boss);

  // Verify dynamic HP is high enough that 6 seconds of full Lv.4 firing cannot insta-kill the boss!
  assert.ok(engine.state.bossMaxHp >= 1000, `expected dynamically scaled boss HP >= 1000, got ${engine.state.bossMaxHp}`);
  for (let i = 0; i < 180; i++) {
    engine.state.hp = 3; // simulate dodging during DPS check
    engine.state.audienceShare = 55;
    engine.step(0.033);
  }
  assert.equal(engine.state.bossActive, true, 'CH.6 boss must survive well past 6 seconds even against maxed Lv.4 squad');
  assert.ok(engine.state.bossHp > engine.state.bossMaxHp * 0.45, 'boss pacing targets ~50-60s fight');

  // Verify Phase 2 & Phase 3 transitions fire cleanly
  const bosses = engine.state.otakus.filter(o => o.isBoss);
  bosses.forEach(b => { b.hp = b.maxHp * 0.5; });
  engine.state.bossHp = engine.state.bossMaxHp * 0.5;
  engine.checkBossPhaseTransitions();
  assert.equal(engine.state.bossPhase, 2);

  bosses.forEach(b => { b.hp = b.maxHp * 0.25; });
  engine.state.bossHp = engine.state.bossMaxHp * 0.25;
  engine.checkBossPhaseTransitions();
  assert.equal(engine.state.bossPhase, 3);

  // Verify otaku emotional shift events fire (init -> wavering -> tempted -> rescued)
  const moodEvents = events.filter(e => e.type === 'otaku_mood');
  assert.ok(moodEvents.length > 0, 'otaku mood shifts emit live events');

  // Verify audience share dropping to 0% triggers rival boss defeat when Chusi's grit doesn't roll!
  engine.rand = () => 0.99;
  engine.state.audienceShare = 0.01;
  engine.state.rivalAdvantage = 0.85;
  engine.step(0.05);
  assert.equal(engine.state.mode, 'fail');
  assert.ok(events.some(e => e.type === 'stage_fail' && e.reason === 'audience_lost'));
});

test('Chusi Competitive Spirit revives probabilistically on boss defeat (hp_empty & audience_lost), recovers partial HP/share, clears hazards, and respects revive cap', () => {
  const events = [];
  const engine = new LiveRushEngine(e => events.push(e), () => 0.1);
  engine.startStory(5, ['chusi', 'coco'], undefined, {
    rivalRosters: { neon_blade: ['reina', 'karin'] }
  });

  // 1. Outside boss fight, fatal hit does NOT trigger boss grit revival
  engine.state.hp = 1;
  engine.state.shield = 0;
  engine.takeHazardHit({ type: 'cable' });
  assert.equal(engine.state.mode, 'fail');
  assert.equal(engine.state.gritRevives, 0);

  // 2. During boss fight, hp_empty triggers 1st revival -> recovers 2/3 HP, invuln, clears hazards
  events.length = 0;
  engine.startStory(5, ['chusi', 'coco'], undefined, {
    rivalRosters: { neon_blade: ['reina', 'karin'] }
  });
  engine.spawnBossWave(engine.state.stageConfig.boss);
  engine.state.hp = 1;
  engine.state.shield = 0;
  engine.state.hazards.push({ id: 999, type: 'rival_wave', x: 200, y: 500, vx: 0, width: 60, height: 22, speed: 200, destroyed: false, pulse: 0 });
  engine.takeHazardHit({ type: 'rival_wave' });

  assert.equal(engine.state.mode, 'play', 'Chusi should revive instead of failing');
  assert.equal(engine.state.gritRevives, 1);
  assert.equal(engine.state.hp, 2, '1st revival restores partial HP (2/3)');
  assert.ok(engine.state.invulnTimer >= 2.5);
  assert.ok(engine.state.gritFlash > 0);
  assert.equal(engine.state.hazards.every(h => h.destroyed), true, 'revival clears active hazards');
  assert.ok(events.some(e => e.type === 'chusi_revive' && e.reason === 'hp_empty' && e.hp === 2));

  // 3. Audience share loss triggers 2nd revival -> restores audience share & keeps play alive
  engine.state.invulnTimer = 0;
  engine.state.audienceShare = 0.01;
  engine.state.rivalAdvantage = 0.85;
  engine.step(0.05);
  assert.equal(engine.state.mode, 'play', '2nd miracle revival saves from audience loss');
  assert.equal(engine.state.gritRevives, 2);
  assert.ok(engine.state.audienceShare >= 28);
  assert.ok(events.some(e => e.type === 'chusi_revive' && e.reason === 'audience_lost'));

  // 4. After reaching maxGritRevives (2), next fatal blow properly fails the stage
  assert.equal(engine.getChusiGritChance(), 0);
  engine.state.hp = 1;
  engine.state.shield = 0;
  engine.state.invulnTimer = 0;
  engine.takeHazardHit({ type: 'rival_wave' });
  assert.equal(engine.state.mode, 'fail');
  assert.ok(events.some(e => e.type === 'stage_fail' && e.reason === 'hp_empty'));
});

test('otaku emotional shifts emit explicit transition badges and linger longer for clear readability', () => {
  const events = [];
  const engine = new LiveRushEngine(e => events.push(e));
  engine.startStory(5, ['chusi'], undefined, { rivalRosters: { neon_blade: ['reina', 'karin'] } });

  // Spawn a jijang otaku and damage into wavering -> converted
  const jijang = {
    id: 501, type: 'jijang', x: 200, y: 260, vx: 0, speed: 60,
    hp: 6, maxHp: 6, radius: 24, converted: false, convertTimer: 0, convertMaxTimer: 1.65,
    hitFlash: 0, ddPool: ['#ffd83b'], ddColorIndex: 0, ddTimer: 0, focusPhase: 0,
    mood: 'init', prevMood: 'init', moodBadge: '😑', moodFlash: 0, temptTimer: 0,
    isBoss: false, bossIdolId: null, wavePhase: 0, speech: '어디 보자'
  };
  engine.state.otakus.push(jijang);

  engine.hitOtaku(jijang, { power: 2.5, affinity: 'sun', crit: false });
  assert.equal(jijang.mood, 'wavering');
  assert.equal(jijang.prevMood, 'init');
  assert.equal(jijang.moodBadge, '😑→😳');

  engine.state.elapsed += 1.5; // advance past rate limiter
  engine.hitOtaku(jijang, { power: 10, affinity: 'sun', crit: false });
  assert.equal(jijang.converted, true);
  assert.equal(jijang.mood, 'converted');
  assert.equal(jijang.moodBadge, '😳→😍');
  assert.ok(jijang.convertTimer >= 1.6, 'converted otaku lingers >= 1.6s so player can read the mood shift');

  const moodEvents = events.filter(e => e.type === 'otaku_mood');
  assert.ok(moodEvents.some(e => e.transition === '😑→😳' && e.stage === 'wavering'));
  assert.ok(moodEvents.some(e => e.transition === '😳→😍' && e.stage === 'converted'));
  assert.ok(engine.state.moodFeed.length >= 2);
});
