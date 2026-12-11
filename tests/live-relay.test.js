import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LiveRelay,
  DEFAULT_ROOM_CODE,
  sanitizeRoomCode,
  sanitizeNickname
} from '../live-relay.js';
import { LiveRushEngine } from '../engine.js';
import { migrateAndNormalizeSave } from '../regime.js';

// In-memory mock Trystero mesh bus to verify true multi-peer P2P state, highlights, cheering, & dedup
function createMockTrysteroHub() {
  const rooms = new Map();
  let peerSeq = 1;

  return {
    createLoader(transportName = 'Mock Nostr P2P') {
      return async () => ({
        transportName,
        joinRoom(_cfg, roomId) {
          if (!rooms.has(roomId)) rooms.set(roomId, new Set());
          const members = rooms.get(roomId);
          const rtcPeerId = `rtc_${peerSeq++}`;
          const handlers = new Map();
          const joinListeners = [];
          const leaveListeners = [];

          const node = {
            rtcPeerId,
            receive(action, data, fromId) {
              const fn = handlers.get(action);
              if (fn) fn(data, fromId);
            },
            notifyJoin(otherId) { joinListeners.forEach(fn => fn(otherId)); },
            notifyLeave(otherId) { leaveListeners.forEach(fn => fn(otherId)); }
          };

          for (const existing of members) existing.notifyJoin(rtcPeerId);
          members.add(node);

          return {
            makeAction(name) {
              const send = (payload, targetId = null) => {
                for (const m of members) {
                  if (m.rtcPeerId === rtcPeerId) continue;
                  if (targetId && m.rtcPeerId !== targetId) continue;
                  m.receive(name, payload, rtcPeerId);
                }
              };
              const onReceive = (fn) => handlers.set(name, fn);
              return [send, onReceive];
            },
            onPeerJoin(fn) { joinListeners.push(fn); },
            onPeerLeave(fn) { leaveListeners.push(fn); },
            leave() {
              members.delete(node);
              for (const other of members) other.notifyLeave(rtcPeerId);
            }
          };
        }
      });
    }
  };
}

// In-memory mock BroadcastChannel to verify dual-transport deduplication
function createMockBroadcastChannelCtor() {
  const channels = new Map();
  return class MockBC {
    constructor(name) {
      this.name = name;
      this.onmessage = null;
      if (!channels.has(name)) channels.set(name, new Set());
      channels.get(name).add(this);
    }
    postMessage(data) {
      for (const peer of channels.get(this.name) || []) {
        if (peer !== this && typeof peer.onmessage === 'function') {
          peer.onmessage({ data });
        }
      }
    }
    close() {
      channels.get(this.name)?.delete(this);
    }
  };
}

test('two LiveRelay peers sync real-time state, highlights, and cheers without duplicates across WebRTC + BroadcastChannel', async () => {
  const hub = createMockTrysteroHub();
  const MockBC = createMockBroadcastChannelCtor();
  let clock = 10000;

  const eventsB = [];
  const cheersB = [];

  const relayA = new LiveRelay({
    selfId: 'peer_A',
    loadTrystero: hub.createLoader(),
    BroadcastChannelCtor: MockBC,
    now: () => clock
  });
  const relayB = new LiveRelay({
    selfId: 'peer_B',
    loadTrystero: hub.createLoader(),
    BroadcastChannelCtor: MockBC,
    now: () => clock,
    onLiveEvent: ev => eventsB.push(ev),
    onCheer: ch => cheersB.push(ch)
  });

  await relayA.connect({
    roomCode: 'neka77',
    nickname: '네카팬',
    initialState: { mode: 'play', stage: 'CH.21 보스전!', score: 45200, fans: 88, combo: 24, squad: ['chusi', 'coco'], nekaWins: 1, bossActive: true }
  });
  await relayB.connect({
    roomCode: 'NEKA77',
    nickname: '츄시프로듀서',
    initialState: { mode: 'play', stage: 'CH.22 라이브', score: 12000, fans: 30, combo: 5, squad: ['chusi'], nekaWins: 0, bossActive: false }
  });

  assert.equal(relayA.status, 'online');
  assert.equal(relayB.status, 'online');
  assert.equal(relayA.roomCode, 'NEKA77');
  assert.equal(relayB.getPeers().length, 1);
  assert.equal(relayB.getOnlineCount(), 2);
  assert.equal(relayB.getPeers()[0].name, '네카팬');
  assert.equal(relayB.getPeers()[0].score, 45200);
  assert.equal(relayB.getPeers()[0].nekaWins, 1);

  // Highlight event sent over BOTH WebRTC + BroadcastChannel must arrive ONCE (deduplicated)
  relayA.publishEvent('neka_won', '👑 네카의 마음을 획득!!', { score: 48000 });
  assert.equal(eventsB.length, 1);
  assert.equal(eventsB[0].kind, 'neka_won');

  // Cheer with cooldown + engine Fever/Share boost
  const res1 = relayA.sendCheer('파이팅 츄시!! 💛');
  assert.equal(res1.ok, true);
  assert.equal(cheersB.length, 1, 'cheer must be deduplicated across transports');

  const resCooldown = relayA.sendCheer('연타 시도');
  assert.equal(resCooldown.ok, false, '4s cheer cooldown protects against spam');

  const engine = new LiveRushEngine();
  engine.startStory(20, ['chusi', 'coco'], undefined, { rivalRosters: { neon_blade: ['reina', 'karin'] } });
  engine.spawnBossWave(engine.state.stageConfig.boss);
  engine.state.fever = 20;
  engine.state.audienceShare = 50;
  const applied = engine.receiveExternalCheer(cheersB[0].name, cheersB[0].text);
  assert.equal(applied, true);
  assert.equal(engine.state.fever, 32);
  assert.equal(engine.state.audienceShare, 54);

  // Clean disconnect removes peer immediately
  relayA.disconnect({ keepDisabled: true });
  assert.equal(relayB.getPeers().length, 0);
  relayB.disconnect({ keepDisabled: true });
});

test('LiveRelay falls back gracefully to local-only when CDN fails, and save migration preserves relay settings', async () => {
  const MockBC = createMockBroadcastChannelCtor();
  const relay = new LiveRelay({
    selfId: 'offline_peer',
    loadTrystero: async () => { throw new Error('offline'); },
    BroadcastChannelCtor: MockBC
  });

  const ok = await relay.connect({ roomCode: '!!@@', nickname: '   ', initialState: { mode: 'home' } });
  assert.equal(ok, false);
  assert.equal(relay.status, 'local-only');
  assert.equal(relay.roomCode, DEFAULT_ROOM_CODE);
  assert.equal(sanitizeRoomCode('  neka-01!! '), 'NEKA-01');
  assert.equal(sanitizeNickname('  츄시  최고  '), '츄시 최고');
  relay.disconnect({ keepDisabled: true });

  const { save } = migrateAndNormalizeSave({
    version: 3,
    bestScore: 160000,
    relay: { enabled: true, nickname: '네카', roomCode: 'NEKA77' }
  }, '2026-12-12');
  assert.equal(save.bestScore, 160000);
  assert.equal(save.relay.nickname, '네카');
  assert.equal(save.relay.roomCode, 'NEKA77');
});
