import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  SEASON_CONFIGS,
  getKstDateParts,
  getAutoSeasonId,
  resolveActiveSeason,
  getChusiSpriteForSeason
} from '../season.js';
import { COURSE_LENGTH, MEGA_JUMP_DISTS, WORLD_TRACKS, WORLD_TRACK_IDS, getWorldTrack, project3DPoint } from '../sleigh3d.js';
import { GOODS_COLLECTION } from '../data.js';
import { LiveRushEngine } from '../engine.js';
import { migrateAndNormalizeSave } from '../regime.js';

test('KST seasonal cutoff switches strictly at Dec 26 23:59:59 KST -> Dec 27 00:00:00 KST', () => {
  // Dec 19 2026 KST -> christmas
  assert.equal(getAutoSeasonId(new Date('2026-12-19T14:09:29+09:00')), 'christmas');

  // Dec 26 23:59:59 KST (14:59:59 UTC) -> still christmas!
  const lastSecXmas = new Date('2026-12-26T14:59:59Z');
  assert.deepEqual(getKstDateParts(lastSecXmas), { year: 2026, month: 12, day: 26, hour: 23, minute: 59 });
  assert.equal(getAutoSeasonId(lastSecXmas), 'christmas');

  // Dec 27 00:00:00 KST (15:00:00 UTC on Dec 26!) -> flips to newyear!
  const firstSecNewYear = new Date('2026-12-26T15:00:00Z');
  assert.deepEqual(getKstDateParts(firstSecNewYear), { year: 2026, month: 12, day: 27, hour: 0, minute: 0 });
  assert.equal(getAutoSeasonId(firstSecNewYear), 'newyear');

  // Jan 1 & Jan 31 KST -> newyear; Feb 1 KST -> default
  assert.equal(getAutoSeasonId(new Date('2027-01-01T00:00:00+09:00')), 'newyear');
  assert.equal(getAutoSeasonId(new Date('2027-01-31T23:59:59+09:00')), 'newyear');
  assert.equal(getAutoSeasonId(new Date('2027-02-01T00:00:00+09:00')), 'default');

  // Manual override works regardless of current date
  assert.equal(resolveActiveSeason('newyear', lastSecXmas), 'newyear');
  assert.equal(resolveActiveSeason('christmas', firstSecNewYear), 'christmas');
  assert.equal(resolveActiveSeason('auto', lastSecXmas), 'christmas');
  assert.equal(resolveActiveSeason('auto', firstSecNewYear), 'newyear');
});

test('all seasonal sprites, stage backgrounds, and limited goods exist and resolve properly', () => {
  assert.equal(getChusiSpriteForSeason('christmas'), './assets/chusi_xmas.png');
  assert.equal(getChusiSpriteForSeason('newyear'), './assets/chusi_newyear.png');
  assert.equal(getChusiSpriteForSeason('default'), './assets/chusi.png');

  const requiredAssets = [
    'assets/chusi_xmas.png',
    'assets/chusi_rudolph.png',
    'assets/bg_christmas.jpg',
    'assets/chusi_newyear.png',
    'assets/chusi_newyear_ride.png',
    'assets/bg_newyear.jpg'
  ];
  for (const rel of requiredAssets) {
    const full = path.resolve(process.cwd(), rel);
    assert.ok(fs.existsSync(full), `Missing seasonal asset: ${rel}`);
    assert.ok(fs.statSync(full).size > 10_000, `Asset looks too small: ${rel}`);
  }

  assert.ok(GOODS_COLLECTION.some(g => g.id === 'xmas_rudolph_cheki'));
  assert.ok(GOODS_COLLECTION.some(g => g.id === 'newyear_sunrise_cheki'));
});

test('3D downhill sleigh racing launches Mega Jumps, performs 360 air tricks, leaves tracks, and finishes 2400m race', () => {
  // Verify 3D perspective projection math (near > far scale, higher altY projects higher on screen!)
  const cam = { dist: 100, x: 0, alt: 2.35, horizonY: 234 };
  const pNear = project3DPoint(0, 115, 0, cam);
  const pFar = project3DPoint(0, 210, 0, cam);
  const pSky = project3DPoint(0, 130, 4.0, cam);
  const pGround = project3DPoint(0, 130, 0, cam);
  assert.ok(pNear.scale > pFar.scale);
  assert.ok(pNear.y > pFar.y);
  assert.ok(pSky.y < pGround.y, 'Sky bonus ring must project higher in the sky than the snow below');

  for (const sid of ['christmas', 'newyear']) {
    const events = [];
    const engine = new LiveRushEngine(ev => events.push(ev), () => 0.5);
    const stageCfg = SEASON_CONFIGS[sid].specialStage;
    engine.startSeasonalStage(stageCfg, ['chusi', 'momo']);

    assert.equal(engine.state.kind, 'seasonal');
    assert.equal(engine.state.seasonId, sid);
    assert.ok(engine.state.sleigh !== null);
    const seoulTrack = getWorldTrack('seoul');
    assert.equal(engine.state.sleigh.courseLength, seoulTrack.courseLength);

    // Carve right -> trackX shifts and snow tracks record
    engine.setKeyMove('right', true);
    for (let i = 0; i < 20; i++) engine.step(0.05);
    assert.ok(engine.state.sleigh.trackX > 0.25);
    assert.ok(engine.state.sleigh.tracks.length > 0);
    engine.setKeyMove('right', false);

    // Jump straight onto Mega Jump 1 -> launches into Big Air -> perform 360 Air Trick!
    engine.state.sleigh.dist = seoulTrack.megaJumps[0] - 2;
    engine.step(0.08);
    assert.ok(engine.state.sleigh.airY > 0.2, 'Mega Jump must launch sleigh into the air');
    assert.ok(engine.state.sleigh.jumpCount >= 1);

    // Climb slightly higher then execute 360° -> 720° DOUBLE SUPER AIR TRICK!
    engine.step(0.08);
    assert.equal(engine.isBurstReady(), true);
    assert.equal(engine.triggerBurst(false), true);
    assert.equal(engine.state.sleigh.trickCount, 1);
    assert.equal(engine.isBurstReady(), true);
    assert.equal(engine.triggerBurst(false), true);
    assert.equal(engine.state.sleigh.trickCount, 2);

    // Cross Sector 2 Checkpoint -> sector increments!
    const cp1 = engine.state.sleigh.checkpoints[0];
    engine.state.sleigh.dist = cp1 - 2;
    engine.step(0.08);
    assert.equal(engine.state.sleigh.sector, 2);

    // Race across Finish Line -> finishes race & triggers Cheki Bonus!
    engine.state.sleigh.dist = seoulTrack.courseLength - 2;
    engine.state.sleigh.rivalDist = seoulTrack.courseLength - 35;
    engine.step(0.08);
    assert.equal(engine.state.sleigh.finished, true);
    assert.equal(engine.state.sleigh.finishRank, 1);
    assert.equal(engine.state.mode, 'cheki');
  }
});

test('all 6 famous world city tracks have unique courses, landmarks, Mega Jumps, rivals, and lossless save records', () => {
  assert.equal(WORLD_TRACKS.length, 6);
  assert.deepEqual(WORLD_TRACK_IDS, ['seoul', 'tokyo', 'paris', 'newyork', 'alps', 'london']);
  assert.ok(GOODS_COLLECTION.some(g => g.id === 'world_sleigh_trophy'));

  for (const tr of WORLD_TRACKS) {
    const engine = new LiveRushEngine(() => {}, () => 0.4);
    engine.startSeasonalStage(SEASON_CONFIGS.christmas.specialStage, ['chusi'], null, { trackId: tr.id });
    assert.equal(engine.state.sleigh.trackId, tr.id);
    assert.equal(engine.state.sleigh.courseLength, tr.courseLength);
    assert.equal(engine.state.sleigh.rivalIdolId, tr.rivalIdolId);
    assert.ok(engine.state.sleigh.megaJumps.length >= 3);
    // Step 10 ticks cleanly on every world city track
    for (let i = 0; i < 10; i++) engine.step(0.05);
    assert.ok(engine.state.sleigh.dist > 10);
  }

  // Full-length courses (4200m..5500m), Swiss Alps & London finale feature 6 Mega Jump zones!
  assert.ok(getWorldTrack('seoul').courseLength >= 4200);
  assert.equal(getWorldTrack('alps').megaJumps.length, 6);
  assert.equal(getWorldTrack('london').megaJumps.length, 6);
});

test('save migration preserves seasonalTheme, seasonalClears, bestSleighTimes, and worldTrackRecords losslessly', () => {
  const raw = {
    version: 3,
    v2Migrated: true,
    v3Migrated: true,
    bestScore: 210000,
    settings: { sound: true, bgm: true, volume: 0.6, haptics: true, seasonTheme: 'newyear' },
    seasonalClears: { christmas: 2, newyear: 1 },
    bestSleighTimes: { christmas: 41.2, newyear: 39.8 },
    worldTrackRecords: {
      paris: { bestTime: 44.5, bestRank: 1, clears: 3 },
      london: { bestTime: 51.2, bestRank: 2, clears: 1 }
    }
  };
  const { save } = migrateAndNormalizeSave(raw, '2026-12-19');
  assert.equal(save.bestScore, 210000);
  assert.equal(save.settings.seasonTheme, 'newyear');
  assert.deepEqual(save.seasonalClears, { christmas: 2, newyear: 1 });
  assert.deepEqual(save.bestSleighTimes, { christmas: 41.2, newyear: 39.8 });
  assert.deepEqual(save.worldTrackRecords.paris, { bestTime: 44.5, bestRank: 1, clears: 3 });
  assert.deepEqual(save.worldTrackRecords.london, { bestTime: 51.2, bestRank: 2, clears: 1 });
});
