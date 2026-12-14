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
  getActiveRivalRoster,
  levelUpIdol,
  toggleEquipGood,
  computeDeckBuffs
} from '../regime.js';
import { LiveRushEngine } from '../engine.js';

test('30 chapters (including CH.21-30 Neka Rivalry War), 15 idols, 13 otaku, and cyclic affinities are properly defined', () => {
  assert.equal(CHAPTERS.length, 30);
  assert.equal(IDOL_IDS.length, 15);
  assert.equal(OTAKU_IDS.length, 13);
  assert.ok(OTAKU_IDS.includes('neka'));
  assert.equal(RIVAL_TEAM_IDS.length, 3);

  // Verify ACT 5 (CH.21-25) & ACT 6 (CH.26-30) all have Neka spot metadata & rival boss battles
  const nekaChapters = CHAPTERS.slice(20);
  assert.equal(nekaChapters.length, 10);
  for (const ch of nekaChapters) {
    assert.ok(ch.act === 5 || ch.act === 6);
    assert.ok(ch.nekaSpot && ch.nekaSpot.zone, `CH.${ch.number} must have nekaSpot`);
    assert.equal(ch.nekaConfig?.enabled, true);
    assert.equal(ch.boss?.kind, 'rival_team');
  }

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

test('VIP otaku Neka spawns with tracked lane, relocates across zones, is prioritized by rival boss hunts, and swings audience share by +-18%', () => {
  const events = [];
  const engine = new LiveRushEngine(e => events.push(e), () => 0.5);
  engine.startStory(20, ['chusi', 'coco', 'berry'], undefined, {
    rivalRosters: { neon_blade: ['reina', 'karin'] }
  }); // CH.21 Neka Debut!

  assert.equal(engine.state.stageConfig.number, 21);
  assert.equal(engine.state.stageConfig.nekaSpot.lane, 'left');

  // Spawn Neka in left lane & verify live radar state
  const neka = engine.spawnNeka('left');
  assert.ok(neka);
  assert.equal(neka.nekaLane, 'left');
  assert.equal(engine.state.nekaCurrentLane, 'left');
  assert.equal(engine.state.nekaStatus, 'roaming');
  assert.ok(events.some(e => e.type === 'neka_spot' && e.lane === 'left'));

  // Let Neka glide in and relocate to a different lane after relocateTimer expires
  neka.y = 260;
  neka.relocateTimer = 0.02;
  engine.updateOtakus(0.04, 1);
  assert.notEqual(neka.nekaLane, 'left', 'Neka relocates to a different zone so player must track location');

  // Start Rival Boss battle -> boss attack must prioritize tempting Neka first!
  engine.spawnBossWave(engine.state.stageConfig.boss);
  engine.state.audienceShare = 50;
  engine.triggerRivalBossAttack();
  assert.equal(neka.mood, 'tempted');
  assert.equal(engine.state.nekaStatus, 'tempted');
  assert.ok(neka.temptTimer >= 3.4);

  // Rescuing & converting Neka grants massive +14% rescue + +18% conversion audience share swing & drops 2 golden chekis!
  engine.hitOtaku(neka, { power: 20, affinity: 'pop', crit: false });
  assert.equal(neka.converted, true);
  assert.equal(engine.state.nekaWins, 1);
  assert.ok(engine.state.audienceShare >= 80, `expected big share swing >= 80, got ${engine.state.audienceShare}`);
  assert.ok(events.some(e => e.type === 'neka_won'));
  assert.ok(engine.state.items.filter(i => i.type === 'cheki').length >= 2);

  // Spawn a 2nd Neka and let rival steal Neka -> massive -18% audience share drop!
  const neka2 = engine.spawnNeka('right');
  neka2.y = 280;
  engine.state.audienceShare = 60;
  engine.triggerRivalBossAttack();
  assert.equal(neka2.mood, 'tempted');
  neka2.temptTimer = 0.01;
  engine.updateOtakus(0.05, 1);
  assert.equal(neka2.mood, 'stolen');
  assert.equal(engine.state.nekaLost, 1);
  assert.equal(engine.state.audienceShare, 42);
  assert.ok(events.some(e => e.type === 'neka_stolen'));

  // Verify lossless save migration initializes & preserves Neka fields
  const { save } = migrateAndNormalizeSave({ version: 3, bestScore: 160000, clearedChapters: [0, 1, 20], nekaHeart: 78, nekaLocation: '성수 록 클럽' }, '2026-12-11');
  assert.equal(save.bestScore, 160000);
  assert.equal(save.nekaHeart, 78);
  assert.equal(save.nekaLocation, '성수 록 클럽');
  assert.ok(save.clearedChapters.includes(20));
});

test('Phase 5 & 6: Idol Lv.1-5 growth, 3-slot goods equipment, Climax 3-beat Rhythm Finisher QTE, and 3-round Rival Boss Rush', () => {
  // 1. Veteran save migration retroactively grants Star Points (SP)
  const { save } = migrateAndNormalizeSave({
    version: 3, bestScore: 180000, totalCheki: 25, clearedChapters: [0, 1, 2, 3, 4],
    foundGoods: ['first_kingblade', 'neka_golden_kb', 'eclipse_crown_cheki', 'neka_eternal_cheki']
  }, '2026-12-14');
  assert.ok(save.starPoints >= 500, `expected generous retroactive SP, got ${save.starPoints}`);

  // 2. Level up Chusi to Lv.5 MAX -> unlocks +12% grit & 3 max revives!
  for (let target = 2; target <= 5; target++) {
    const up = levelUpIdol(save, 'chusi', '2026-12-14');
    assert.equal(up.ok, true);
    assert.equal(up.level, target);
  }
  assert.equal(levelUpIdol(save, 'chusi').ok, false, 'cannot exceed Lv.5 MAX');

  // 3. Equip up to 3 goods & verify 4th is rejected until unequipping
  assert.equal(toggleEquipGood(save, 'neka_golden_kb').ok, true);
  assert.equal(toggleEquipGood(save, 'eclipse_crown_cheki').ok, true);
  assert.equal(save.equippedGoods.length, 3);
  assert.equal(toggleEquipGood(save, 'neka_eternal_cheki').ok, false, 'max 3 equip slots');

  const buffs = computeDeckBuffs(save);
  assert.ok(buffs.powerMult > 1.5, 'Lv.5 Chusi + golden KB boosts firepower strongly');
  assert.equal(buffs.maxGritAdd, 1, 'Lv.5 Chusi grants +1 max grit revive');
  assert.equal(buffs.equipBonus.startKingbladeLv, 2);

  // 4. Start Boss Rush with growth/equip buffs, test Climax 3-Beat Rhythm Call QTE, and clear all 3 rounds!
  const events = [];
  const engine = new LiveRushEngine(e => events.push(e));
  engine.startBossRush(['chusi'], undefined, {
    scoreMult: buffs.scoreMult,
    powerMult: buffs.powerMult,
    equipBonus: buffs.equipBonus,
    memberLevels: buffs.memberLevels,
    maxGritAdd: buffs.maxGritAdd,
    startFever: buffs.startFever
  });
  assert.equal(engine.state.kind, 'boss_rush');
  assert.equal(engine.state.maxGritRevives, 3);
  assert.equal(engine.state.bossRushRound, 0);

  // Spawn Round 1 boss and trigger Climax Rhythm Finisher QTE
  engine.spawnBossWave(engine.state.stageConfig.boss);
  engine.startBossFinisher();
  assert.equal(engine.state.mode, 'finisher');
  for (let beat = 0; beat < 3; beat++) {
    engine.state.finisher.beatProgress = 0.9; // exact PERFECT sweet spot!
    const res = engine.tapFinisher();
    assert.equal(res.grade, 'PERFECT');
  }
  assert.equal(engine.state.finisherPerfects, 3);
  assert.equal(engine.state.finisherBonusRecruit, 15);
  // After Round 1 boss clears, Boss Rush advances to Round 2 and offers Encore Skill!
  assert.equal(engine.state.bossRushRound, 1);
  assert.equal(engine.state.mode, 'skill');
  engine.chooseEncoreSkill(engine.state.skillChoices[0].id);
  assert.equal(engine.state.mode, 'play');

  // Clear Round 2 -> Round 3 -> Full Boss Rush Clear!
  engine.onBossCleared();
  assert.equal(engine.state.bossRushRound, 2);
  engine.chooseEncoreSkill(engine.state.skillChoices[0].id);
  engine.state.bossRushTotalTime = 118.4;
  engine.onBossCleared();
  assert.equal(engine.state.mode, 'clear');
  const clearEv = events.find(e => e.type === 'stage_clear' && e.kind === 'boss_rush');
  assert.ok(clearEv, 'Boss Rush emits stage_clear on Round 3 victory');
  assert.equal(clearEv.bossRushTime, 118.4);
});
