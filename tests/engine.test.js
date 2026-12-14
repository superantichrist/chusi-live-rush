import test from 'node:test';
import assert from 'node:assert/strict';
import { LiveRushEngine, STAGE_W, PLAYER_Y, PLAYER_MIN_Y, PLAYER_MAX_Y } from '../engine.js';
import { makeTourRun } from '../journey.js';

test('no-jump horizontal steering and auto-firing res bullets work smoothly', () => {
  const events = [];
  const engine = new LiveRushEngine(e => events.push(e));
  engine.startStory(0, ['chusi']);

  engine.setTargetX(STAGE_W - 60);
  for (let i = 0; i < 30; i++) engine.step(0.03);

  assert.ok(engine.state.playerX > STAGE_W / 2 + 80, 'player moves smoothly right');
  assert.ok(engine.state.bullets.length > 0, 'auto-res fires bullets without jumping');
  assert.ok(events.some(e => e.type === 'shot'));
});

test('kingblade upgrades Lv1 to Lv4 and UO burst converts jijang otaku and destroys hazards', () => {
  const engine = new LiveRushEngine();
  engine.startStory(0, ['chusi', 'luna']);
  assert.equal(engine.state.kingbladeLv, 1);
  assert.equal(engine.state.shield, 1, 'Luna provides starting shield');

  // Collect 3 kingblades -> Lv.4 Rainbow
  for (let i = 0; i < 3; i++) {
    engine.collectItem({ type: 'kingblade', x: 200, y: PLAYER_Y });
  }
  assert.equal(engine.state.kingbladeLv, 4);

  // Add a jijang otaku and a hazard, then trigger UO burst
  engine.state.otakus.push({
    id: 999, type: 'jijang', x: 210, y: 240, vx: 0, speed: 100,
    hp: 3, maxHp: 3, radius: 29, converted: false, convertTimer: 0,
    hitFlash: 0, ddColorIndex: 0, ddTimer: 0, isBoss: false, wavePhase: 0, speech: ''
  });
  engine.state.hazards.push({
    id: 998, type: 'cable', x: 210, y: 320, vx: 0, width: 100, height: 22,
    speed: 150, destroyed: false, pulse: 0
  });

  const ok = engine.triggerBurst(true);
  assert.equal(ok, true);
  assert.ok(engine.state.uoTimer > 3);
  assert.equal(engine.state.otakus[0].converted, true, 'UO instantly converts jijang otaku');
  assert.equal(engine.state.hazards[0].destroyed, true, 'UO clears stage hazards');
});

test('guest idol joins mid-stage in Chapter 2 and cheki bonus time snaps score', () => {
  const events = [];
  const engine = new LiveRushEngine(e => events.push(e));
  engine.startStory(1, ['chusi']); // Ch.2 guest is Luna
  assert.equal(engine.state.squad.includes('luna'), false);

  // Advance past 30% of chapter duration
  engine.state.stageTime = engine.state.stageConfig.duration * 0.3;
  engine.step(0.02);
  assert.equal(engine.state.squad.includes('luna'), true, 'Luna joins dynamically mid-stage');
  assert.ok(events.some(e => e.type === 'idol_join' && e.idolId === 'luna'));

  // Simulate boss clear -> Cheki bonus time
  engine.state.chekiCount = 3;
  engine.onBossCleared();
  assert.equal(engine.state.mode, 'cheki');
  const before = engine.state.score;
  const snap = engine.tapCheki();
  assert.ok(snap && snap.points > 0);
  assert.ok(engine.state.score > before);
});

test('endless tour snapshot & resume preserves wave and score', () => {
  const run = makeTourRun({ dateKey: '2026-12-02', nonce: 'tour-snap' });
  const engine = new LiveRushEngine();
  engine.startTour(run, ['chusi', 'momo']);
  engine.state.score = 4500;
  engine.state.waveIndex = 2;
  engine.state.kingbladeLv = 3;
  const snap = engine.snapshot();

  const resumed = new LiveRushEngine();
  resumed.startTour(run, ['chusi', 'momo'], snap);
  assert.equal(resumed.state.waveIndex, 2);
  assert.equal(resumed.state.score, 4500);
  assert.equal(resumed.state.kingbladeLv, 3);
});

test('2D up/down/left/right movement clamps safely to lower combat arena and fires bullets from dynamic playerY', () => {
  const engine = new LiveRushEngine();
  engine.startStory(0, ['chusi', 'luna']);

  // Relative 2D drag upward + right
  engine.nudgePos(90, -400);
  assert.equal(engine.state.targetY, PLAYER_MIN_Y, 'upward drag clamps cleanly below boss zone');
  for (let i = 0; i < 30; i++) engine.step(0.03);
  assert.ok(engine.state.playerY < PLAYER_Y - 180, 'player advances forward smoothly');
  assert.ok(engine.state.playerY >= PLAYER_MIN_Y - 1);

  // Bullets fire from the new forward playerY
  engine.state.bullets = [];
  engine.fireRes();
  assert.ok(engine.state.bullets[0].y < PLAYER_Y - 180);

  // Downward key movement clamps above bottom dock
  engine.setKeyMove('down', true);
  for (let i = 0; i < 40; i++) engine.step(0.04);
  engine.setKeyMove('down', false);
  assert.equal(engine.state.targetY, PLAYER_MAX_Y, 'downward move clamps cleanly above bottom dock');
  assert.ok(engine.state.playerY <= PLAYER_MAX_Y + 1);
});

test('AAA arcade combat: Graze near-miss, Front-Row sweet spot, Heat Tiers, Telegraphed Beams, and Anime Cut-In', () => {
  const events = [];
  const engine = new LiveRushEngine(e => events.push(e));
  engine.startStory(5, ['chusi', 'coco'], undefined, { rivalRosters: { neon_blade: ['reina', 'karin'] } });
  engine.state.invulnTimer = 0;

  // 1. Front-Row Sweet Spot activates when player advances forward (playerY <= 445)
  engine.state.playerY = 410;
  engine.state.targetY = 410;
  engine.step(0.02);
  assert.equal(engine.state.frontRowHot, true);
  engine.state.bullets = [];
  engine.fireRes();
  assert.equal(engine.state.bullets[0].frontHot, true);

  // 2. Live Heat Tiers scale with combo (10 -> 1, 22 -> 2, 45 -> 3)
  engine.state.combo = 12;
  assert.equal(engine.getLiveHeatTier(), 1);
  engine.state.combo = 28;
  assert.equal(engine.getLiveHeatTier(), 2);
  engine.state.combo = 50;
  assert.equal(engine.getLiveHeatTier(), 3);

  // 3. Graze near-miss rewards Fever & Score without hurting player
  const scoreBefore = engine.state.score;
  const feverBefore = engine.state.fever;
  engine.state.hazards.push({
    id: 777, type: 'rival_wave',
    x: engine.state.playerX + 58, y: engine.state.playerY,
    vx: 0, width: 56, height: 22, speed: 0, destroyed: false, pulse: 0
  });
  engine.updateHazards(0.016, 1);
  assert.equal(engine.state.grazeCount, 1);
  assert.equal(engine.state.hp, 3, 'graze must not deal HP damage');
  assert.ok(engine.state.score > scoreBefore);
  assert.ok(engine.state.fever > feverBefore);
  assert.ok(events.some(e => e.type === 'graze'));

  // 4. Telegraphed Boss Spotlight Beam transitions warn -> fire and grants JUST DODGE graze when dodged closely
  engine.spawnBossTelegraphBeam(engine.state.playerX + 55, '#ff2e88', 56);
  assert.equal(engine.state.telegraphs[0].phase, 'warn');
  engine.updateTelegraphs(0.9);
  assert.equal(engine.state.telegraphs[0].phase, 'fire');
  assert.equal(engine.state.grazeCount, 2, 'closely dodging a firing boss beam triggers JUST DODGE graze');

  // 5. UO Burst triggers Anime Cut-In banner & micro hitstop
  engine.triggerBurst(true);
  assert.ok(engine.state.cutIn && engine.state.cutIn.timer > 1.0);
  assert.ok(engine.state.hitstopTimer > 0);
  assert.ok(events.some(e => e.type === 'cutin'));
});

test('v5.0 Encore Skill 3-choice picker and distinct rival boss signature bullet styles work cleanly', () => {
  const events = [];
  const engine = new LiveRushEngine(e => events.push(e));
  engine.startStory(5, ['chusi'], undefined, { rivalRosters: { neon_blade: ['reina', 'karin'] } });

  // Trigger 3-choice Encore Skill offer
  assert.equal(engine.offerEncoreSkills(), true);
  assert.equal(engine.state.mode, 'skill');
  assert.equal(engine.state.skillChoices.length, 3);
  assert.ok(events.some(e => e.type === 'skill_offer'));

  // Force choosing homing_hearts & verify homing bullets fire
  engine.state.skillChoices = [{ id: 'homing_hearts', icon: '💘', name: '호밍 하트', tag: '자동 추적', color: '#ff6ba9', desc: '' }];
  const chosen = engine.chooseEncoreSkill('homing_hearts');
  assert.equal(chosen.id, 'homing_hearts');
  assert.equal(engine.state.mode, 'play');
  assert.equal(engine.hasSkill('homing_hearts'), true);
  engine.state.bullets = [];
  engine.fireRes();
  assert.ok(engine.state.bullets.some(b => b.homing === true), 'homing_hearts fires auto-tracking hearts');

  // Verify each of the 3 rival teams spawns its own signature bullet style!
  const expected = [
    [5, 'neon_blade', 'cyber'],
    [11, 'crimson_hearts', 'flame'],
    [16, 'eclipse_moon', 'moon']
  ];
  for (const [chIdx, teamId, expectedStyle] of expected) {
    const e2 = new LiveRushEngine();
    e2.startStory(chIdx, ['chusi'], undefined, { rivalRosters: { [teamId]: undefined } });
    e2.spawnBossWave(e2.state.stageConfig.boss);
    e2.triggerRivalBossAttack();
    assert.ok(
      e2.state.hazards.some(h => h.type === 'rival_wave' && h.style === expectedStyle),
      `${teamId} boss must fire signature '${expectedStyle}' projectiles`
    );
  }
});
