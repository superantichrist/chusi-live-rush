import test from 'node:test';
import assert from 'node:assert/strict';

import {
  HOUSE_FACILITIES,
  DISPATCH_MISSIONS,
  NPC_SHOWCASE_HOUSES,
  defaultHouseState,
  computeHouseAppeal,
  computeHouseStartFever,
  previewHouseHarvest,
  harvestHouse,
  upgradeFacility,
  assignIdolToFacility,
  startDispatch,
  claimDispatch,
  buildMyHouseSnapshot,
  visitRemoteHouse,
  receiveHouseVisit
} from '../house.js';
import { defaultSave, migrateAndNormalizeSave, computeDeckBuffs } from '../regime.js';
import { LiveRelay } from '../live-relay.js';

function createMockBroadcastChannelClass() {
  const buses = new Map();
  return class MockBroadcastChannel {
    constructor(name) {
      this.name = name;
      this.onmessage = null;
      if (!buses.has(name)) buses.set(name, new Set());
      buses.get(name).add(this);
    }
    postMessage(data) {
      const peers = buses.get(this.name) || new Set();
      for (const peer of peers) {
        if (peer !== this && typeof peer.onmessage === 'function') {
          peer.onmessage({ data: structuredClone(data) });
        }
      }
    }
    close() {
      buses.get(this.name)?.delete(this);
    }
  };
}

test('default house starts with P2P sharing ON and 1-time prompt pending + lossless migration preserves veteran records', () => {
  const veteranRaw = {
    version: 3,
    v2Migrated: true,
    v3Migrated: true,
    bestScore: 164200,
    bestFans: 520,
    totalCheki: 45,
    scoutTickets: 4,
    starPoints: 250,
    unlockedIdols: ['chusi', 'momo', 'sora'],
    selectedSquad: ['chusi', 'momo', 'sora']
  };
  const { save } = migrateAndNormalizeSave(veteranRaw, '2026-12-15');
  assert.equal(save.bestScore, 164200);
  assert.equal(save.starPoints, 250);
  assert.equal(save.house.shareEnabled, true);
  assert.equal(save.house.sharePrompted, false);
  assert.equal(save.house.facilities.practice, 1);
  assert.equal(save.house.assignedIdols.practice, 'chusi');
  assert.ok(computeHouseAppeal(save.house) >= 20);
});

test('facility upgrades, assigned idol +50% harvest, ticket shards conversion & cafe startFever buff', () => {
  const t0 = 1_700_000_000_000;
  const save = defaultSave();
  save.starPoints = 500;
  save.house = defaultHouseState(t0);

  // Build photobooth & cafe
  const pbRes = upgradeFacility(save, 'photobooth');
  assert.equal(pbRes.ok, true);
  assert.equal(save.house.facilities.photobooth, 1);

  const cafeRes = upgradeFacility(save, 'cafe');
  assert.equal(cafeRes.ok, true);
  assert.equal(save.house.facilities.cafe, 1);
  assert.equal(computeHouseStartFever(save.house), 5);

  // Cafe bonus should feed directly into computeDeckBuffs startFever!
  const buffs = computeDeckBuffs(save);
  assert.ok(buffs.startFever >= 5);

  // Assign chusi to photobooth (moves from practice cleanly so no cloning)
  const assignRes = assignIdolToFacility(save, 'photobooth', 'chusi');
  assert.equal(assignRes.ok, true);
  assert.equal(save.house.assignedIdols.photobooth, 'chusi');
  assert.equal(save.house.assignedIdols.practice, null);

  // Simulate 3 hours elapsed -> should accumulate SP + shards -> convert 5 shards to +1 Scout Ticket!
  const t3h = t0 + 3 * 3600 * 1000;
  const prev = previewHouseHarvest(save.house, t3h);
  assert.equal(prev.ready, true);
  assert.ok(prev.sp >= 150);
  assert.ok(prev.shards >= 5);

  const ticketsBefore = save.scoutTickets;
  const spBefore = save.starPoints;
  const harv = harvestHouse(save, t3h);
  assert.equal(harv.ok, true);
  assert.equal(save.starPoints, spBefore + prev.sp);
  assert.ok(save.scoutTickets >= ticketsBefore + 1);
});

test('idle member dispatches enforce active status, lock duplicates, block early claim, and pay full rewards', () => {
  const t0 = 1_700_000_000_000;
  const save = defaultSave();
  save.house = defaultHouseState(t0);
  const startRes = startDispatch(save, 'neka_scout', 'chusi', t0);
  assert.equal(startRes.ok, true);

  // Duplicate idol blocked
  const dupRes = startDispatch(save, 'hongdae_flyer', 'chusi', t0 + 1000);
  assert.equal(dupRes.ok, false);

  // Early claim blocked
  const earlyRes = claimDispatch(save, startRes.dispatch.id, t0 + 60_000);
  assert.equal(earlyRes.ok, false);

  // After 20 minutes -> full reward (185 SP, 5 shards = 1 Scout Ticket, +3 Neka Heart)
  const spBefore = save.starPoints;
  const ticketsBefore = save.scoutTickets;
  const nekaBefore = save.nekaHeart;
  const claimRes = claimDispatch(save, startRes.dispatch.id, t0 + 1200 * 1000);
  assert.equal(claimRes.ok, true);
  assert.equal(save.starPoints, spBefore + 185);
  assert.equal(save.scoutTickets, ticketsBefore + 1);
  assert.equal(save.nekaHeart, Math.min(100, nekaBefore + 3));
  assert.equal(save.house.dispatches.length, 0);
});

test('visiting NPC showcase and receiving a visit update rewards, daily limit, wreaths, and guestbook', () => {
  const save = defaultSave();
  const npc = NPC_SHOWCASE_HOUSES[0];
  const spBefore = save.starPoints;

  const v1 = visitRemoteHouse(save, npc, 'wreath', '2026-12-15');
  assert.equal(v1.ok, true);
  assert.equal(save.starPoints, spBefore + 25);

  // Same day repeat visit blocked
  const v2 = visitRemoteHouse(save, npc, 'help', '2026-12-15');
  assert.equal(v2.ok, false);

  // Next day allowed!
  const v3 = visitRemoteHouse(save, npc, 'help', '2026-12-16');
  assert.equal(v3.ok, true);
  assert.equal(save.house.ticketShards, 1);

  // Receiving a visit increments wreaths, adds +25 SP, and records guestbook
  const spBeforeRecv = save.starPoints;
  const rec = receiveHouseVisit(save, { fromName: '네카팬', action: 'wreath' }, '2026-12-16');
  assert.equal(rec.ok, true);
  assert.equal(save.starPoints, spBeforeRecv + 25);
  assert.equal(save.house.wreathsReceived, 1);
  assert.equal(save.house.guestbook.length, 1);
  assert.equal(save.house.guestbook[0].name, '네카팬');
});

test('P2P LiveRelay shares Livehouse directory snapshots, honors private toggle, and delivers wreath visits', async () => {
  const MockBC = createMockBroadcastChannelClass();
  const failTrystero = async () => { throw new Error('offline test'); };

  const discoveredByB = [];
  const visitsReceivedByA = [];

  const relayA = new LiveRelay({
    selfId: 'prod_A',
    BroadcastChannelCtor: MockBC,
    loadTrystero: failTrystero,
    onHouseVisit: (v) => visitsReceivedByA.push(v)
  });
  const relayB = new LiveRelay({
    selfId: 'prod_B',
    BroadcastChannelCtor: MockBC,
    loadTrystero: failTrystero,
    onHouseSnapshot: (snap) => discoveredByB.push(snap)
  });

  await relayA.connect({ roomCode: 'GLOBAL', nickname: '츄시오시A' });
  await relayB.connect({ roomCode: 'GLOBAL', nickname: '네카오시B' });

  const saveA = defaultSave();
  saveA.house.houseName = '츄시 별빛 지하실';
  saveA.house.facilities.neka_lounge = 2;

  // A publishes shared livehouse -> B discovers it in remoteHouses!
  relayA.publishHouse(buildMyHouseSnapshot(saveA, relayA.selfId, '츄시오시A'));
  assert.equal(relayB.getSnapshot().remoteHouses.length, 1);
  assert.equal(relayB.getSnapshot().remoteHouses[0].houseName, '츄시 별빛 지하실');
  assert.equal(relayB.getSnapshot().remoteHouses[0].nekaHere, true);
  assert.equal(discoveredByB.length, 1);

  // B sends a wreath visit to A -> A receives it!
  const sent = relayB.sendHouseVisit('prod_A', 'wreath');
  assert.equal(sent, true);
  assert.equal(visitsReceivedByA.length, 1);
  assert.equal(visitsReceivedByA[0].fromName, '네카오시B');
  assert.equal(visitsReceivedByA[0].action, 'wreath');

  // A turns sharing OFF -> B removes A from live remoteHouses & receives hidden notice!
  relayA.publishHouse(null);
  assert.equal(relayB.getSnapshot().remoteHouses.length, 0);
  assert.equal(discoveredByB[discoveredByB.length - 1].hidden, true);

  relayA.disconnect();
  relayB.disconnect();
});

test('LiveRelay disconnect with isUnloading safely swallows rejecting WebRTC send/leave promises without error', async () => {
  const relay = new LiveRelay({
    selfId: 'unload_test',
    BroadcastChannelCtor: null,
    loadTrystero: async () => ({
      transportName: 'MockRTC',
      joinRoom: () => ({
        makeAction: () => [
          () => Promise.reject(new Error('RTCDataChannel closed during unload')),
          () => {}
        ],
        onPeerJoin: () => {},
        onPeerLeave: () => {},
        leave: () => Promise.reject(new Error('WebSocket closing during unload'))
      })
    })
  });
  await relay.connect({ roomCode: 'GLOBAL', nickname: '테스트' });
  // Must not throw or leave unhandled promise rejections!
  assert.doesNotThrow(() => relay.disconnect({ keepDisabled: false, isUnloading: true }));
  await new Promise(r => setTimeout(r, 10));
});
