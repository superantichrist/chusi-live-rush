import test from 'node:test';
import assert from 'node:assert/strict';
import {
  migrateAndNormalizeSave,
  computeDeckBuffs,
  recruitMember,
  setMemberHiatus,
  resumeFromHiatus,
  graduateMember,
  transferOutMember,
  releaseMember,
  consumeRunBuffs
} from '../regime.js';
import { LiveRushEngine } from '../engine.js';
import { makeTourRun } from '../journey.js';

test('v1 -> v2 migration preserves 160,000-point player save with zero data loss and grants retroactive scout tickets', () => {
  const legacyV1Save = {
    version: 1,
    settings: { sound: true, bgm: false, volume: 0.72, haptics: true },
    unlockedIdols: ['chusi', 'luna', 'momo', 'rabi'],
    selectedSquad: ['chusi', 'luna', 'momo', 'rabi'],
    clearedChapters: [0, 1, 2, 3, 4],
    foundOtaku: ['oshi', 'jijang', 'dd', 'mix', 'uo_fan', 'frontrow'],
    foundItems: ['kingblade', 'uo', 'cheki', 'flyer', 'mic', 'honey'],
    foundGoods: ['first_kingblade', 'ch1_cheki', 'soldout_encore_cheki'],
    bestScore: 162400,
    bestFans: 840,
    bestTourWave: 9,
    totalCheki: 22,
    tourResume: {
      waveIndex: 4,
      score: 48200,
      fans: 220,
      chekiCount: 6,
      kingbladeLv: 4,
      hp: 3,
      wavesCleared: 4,
      maxCombo: 65,
      tourRun: { dateKey: '2026-12-08', nonce: 'live-player' }
    },
    news: [{ title: '기존 소식', detail: '보존돼야 함', date: '2026-12-07' }],
    unread: 2,
    daily: { date: '2026-12-08', fans: 12, jijang: 3, cheki: 2, claimed: [] }
  };

  const { save, migratedFromV1, grantedTickets } = migrateAndNormalizeSave(legacyV1Save, '2026-12-08');
  assert.equal(migratedFromV1, true);
  assert.equal(save.version, 3);
  assert.equal(save.bestScore, 162400);
  assert.equal(save.bestFans, 840);
  assert.equal(save.bestTourWave, 9);
  assert.equal(save.totalCheki, 22);
  assert.deepEqual(save.clearedChapters, [0, 1, 2, 3, 4]);
  assert.deepEqual(save.selectedSquad, ['chusi', 'luna', 'momo', 'rabi']);
  assert.equal(save.tourResume.score, 48200);
  assert.equal(save.settings.bgm, false);
  assert.ok(grantedTickets >= 15, `expected >= 15 retroactive tickets, got ${grantedTickets}`);
  assert.equal(save.scoutTickets, grantedTickets);
  assert.ok(save.foundGoods.includes('legend_100k_crown'));

  // Re-loading the migrated v2 save is idempotent and does NOT re-grant tickets
  const second = migrateAndNormalizeSave(save, '2026-12-08');
  assert.equal(second.migratedFromV1, false);
  assert.equal(second.save.scoutTickets, grantedTickets);
  assert.equal(second.save.bestScore, 162400);
});

test('full member lifecycle: recruit, hiatus/resume comeback buff, graduate legacy, transfer out, release boost, re-recruit', () => {
  const { save } = migrateAndNormalizeSave(null, '2026-12-08');
  save.scoutTickets = 12;

  // Recruit Sora (transfer-in) and Coco (2nd gen) -> triggers New Regime All-Star synergy!
  assert.equal(recruitMember(save, 'sora').ok, true);
  assert.equal(recruitMember(save, 'coco').ok, true);
  assert.ok(save.selectedSquad.includes('sora'));
  assert.ok(save.selectedSquad.includes('coco'));
  assert.ok(save.foundGoods.includes('new_regime_poster'));

  let buffs = computeDeckBuffs(save);
  assert.ok(buffs.synergies.some(s => s.id === 'new_regime'));

  // Hiatus & Resume -> grants 3-run comeback buff (+25% score)!
  assert.equal(setMemberHiatus(save, 'sora').ok, true);
  assert.equal(save.memberStates.sora.status, 'hiatus');
  assert.equal(save.selectedSquad.includes('sora'), false);
  assert.equal(resumeFromHiatus(save, 'sora').ok, true);
  assert.equal(save.memberStates.sora.comebackRuns, 3);
  buffs = computeDeckBuffs(save);
  assert.equal(buffs.comebackMult, 1.25);

  // Graduate Coco -> permanent +8% legacy score mult + graduation cheki!
  assert.equal(graduateMember(save, 'coco').ok, true);
  assert.equal(save.memberStates.coco.status, 'graduated');
  assert.ok(save.foundGoods.includes('graduation_bouquet_cheki'));
  buffs = computeDeckBuffs(save);
  assert.equal(buffs.graduatedCount, 1);
  assert.ok(buffs.legacyMult > 1.07);

  // Transfer out Sora -> refunds fee; Release Berry after recruiting -> refunds + sets 50% start fever!
  const beforeTransfer = save.scoutTickets;
  assert.equal(transferOutMember(save, 'sora').ok, true);
  assert.ok(save.scoutTickets > beforeTransfer);

  assert.equal(recruitMember(save, 'berry').ok, true);
  assert.equal(releaseMember(save, 'berry').ok, true);
  assert.equal(save.releaseBoostReady, true);
  assert.equal(computeDeckBuffs(save).startFever, 50);

  // Consuming run buffs resets release boost and ticks comeback runs
  const consumed = consumeRunBuffs(save);
  assert.equal(consumed.usedReleaseBoost, true);
  assert.equal(save.releaseBoostReady, false);

  // Encore re-recruit graduated Coco works for 1 ticket!
  assert.equal(recruitMember(save, 'coco').ok, true);
  assert.equal(save.memberStates.coco.status, 'active');
});

test('new-gen idols activate synergies, piercing/combo-protection skills, and tour surprise guests', () => {
  const events = [];
  const engine = new LiveRushEngine(e => events.push(e));
  const run = makeTourRun({ dateKey: '2026-12-08', nonce: 'regime-test' });
  engine.startTour(run, ['chusi', 'sora', 'berry', 'coco'], null, { scoreMult: 1.2, startFever: 50 });

  assert.equal(engine.state.kingbladeLv, 2, 'New Regime All-Star synergy starts at Lv.2 Kingblade');
  assert.equal(engine.state.fever, 50, 'Release boost starts at 50% Fever');

  // Berry protects half of combo on hazard hit
  engine.state.combo = 20;
  engine.state.shield = 0;
  engine.takeHazardHit({ type: 'cable' });
  assert.equal(engine.state.combo, 10, 'Berry keeps 50% combo on hit');

  // Advancing to wave 1 summons a rotating New-Gen Guest Idol!
  engine.advanceTourWave();
  assert.ok(engine.state.tourGuestId !== null, 'Tour summons rotating guest idol');
  assert.ok(events.some(e => e.type === 'tour_guest'));
});
