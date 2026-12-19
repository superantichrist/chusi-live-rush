// Zero-Server Real-Time Live Relay (WebRTC P2P via Trystero + Same-Browser BroadcastChannel Mirror)
// Uses free public signaling relays (Nostr primary, MQTT fallback) for handshake only;
// all live gameplay state, highlights, and encore cheers flow directly peer-to-peer!

export const DEFAULT_ROOM_CODE = 'GLOBAL';
const APP_ID = 'chusi-live-rush-p2p-v1';
const PEER_TTL_MS = 14000;
const HEARTBEAT_MS = 2200;
const CHEER_COOLDOWN_MS = 4000;

const TRYSTERO_SOURCES = [
  { name: 'Nostr P2P', url: 'https://cdn.jsdelivr.net/npm/trystero@0.27.0/+esm' },
  { name: 'Nostr P2P (esm.sh)', url: 'https://esm.sh/trystero@0.27.0' },
  { name: 'MQTT P2P', url: 'https://cdn.jsdelivr.net/npm/@trystero-p2p/mqtt@0.27.0/+esm' }
];

export function sanitizeRoomCode(raw) {
  const cleaned = String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 16);
  return cleaned || DEFAULT_ROOM_CODE;
}

export function sanitizeNickname(raw) {
  const cleaned = String(raw || '')
    .trim()
    .replace(/\s+/g, ' ')
    .slice(0, 14);
  return cleaned || '말랑프로듀서';
}

export function generateDefaultNickname(rand = Math.random) {
  const num = Math.floor(100 + rand() * 900);
  return `말랑팬#${num}`;
}

function makeSenderId() {
  return `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

async function defaultLoadTrystero() {
  let lastErr = null;
  for (const src of TRYSTERO_SOURCES) {
    try {
      const mod = await import(src.url);
      if (typeof mod?.joinRoom === 'function') {
        return { joinRoom: mod.joinRoom, transportName: src.name };
      }
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('Trystero CDN load failed');
}

export class LiveRelay {
  constructor(options = {}) {
    this.onUpdate = options.onUpdate || (() => {});
    this.onLiveEvent = options.onLiveEvent || (() => {});
    this.onCheer = options.onCheer || (() => {});
    this.onHouseSnapshot = options.onHouseSnapshot || (() => {});
    this.onHouseVisit = options.onHouseVisit || (() => {});
    this.loadTrystero = options.loadTrystero || defaultLoadTrystero;
    this.BroadcastChannelCtor = options.BroadcastChannelCtor
      ?? (typeof BroadcastChannel !== 'undefined' ? BroadcastChannel : null);
    this.now = options.now || (() => Date.now());

    this.selfId = options.selfId || makeSenderId();
    this.enabled = false;
    this.roomCode = DEFAULT_ROOM_CODE;
    this.nickname = generateDefaultNickname();
    this.status = 'offline'; // offline | connecting | online | local-only | error
    this.transportName = '';
    this.lastError = '';

    this.room = null;
    this.bc = null;
    this.senders = { state: null, event: null, cheer: null, bye: null, house: null, visit: null };
    this.peers = new Map(); // senderId -> peer info
    this.remoteHouses = new Map(); // senderId -> shared HouseSnapshot (online peers)
    this.houseSnapshot = null; // local HouseSnapshot when shareEnabled === true
    this.rtcPeerToSender = new Map(); // trystero peerId -> senderId
    this.seenMsgIds = new Set();
    this.feed = []; // recent live relay feed (max 20)
    this.heartbeatTimer = null;
    this.pruneTimer = null;
    this.lastCheerSentAt = 0;
    this.lastLocalState = null;
    this.connectEpoch = 0;
  }

  getPeers() {
    this.pruneStalePeers();
    return [...this.peers.values()].sort((a, b) => (b.score || 0) - (a.score || 0));
  }

  getOnlineCount() {
    return (this.enabled ? 1 : 0) + this.getPeers().length;
  }

  getSnapshot() {
    const peers = this.getPeers();
    return {
      enabled: this.enabled,
      status: this.status,
      transportName: this.transportName,
      roomCode: this.roomCode,
      nickname: this.nickname,
      selfId: this.selfId,
      peerCount: peers.length,
      onlineCount: (this.enabled ? 1 : 0) + peers.length,
      peers,
      remoteHouses: [...this.remoteHouses.values()].sort((a, b) => (b.appeal || 0) - (a.appeal || 0)),
      feed: [...this.feed],
      lastError: this.lastError
    };
  }

  pushFeed(entry) {
    this.feed.unshift({
      id: entry.id || `${this.now()}_${Math.random().toString(36).slice(2, 6)}`,
      kind: entry.kind || 'info',
      name: entry.name || '시스템',
      text: entry.text || '',
      at: this.now()
    });
    if (this.feed.length > 20) this.feed.length = 20;
  }

  markSeen(msgId) {
    if (!msgId) return false;
    if (this.seenMsgIds.has(msgId)) return true;
    this.seenMsgIds.add(msgId);
    if (this.seenMsgIds.size > 300) {
      const first = this.seenMsgIds.values().next().value;
      this.seenMsgIds.delete(first);
    }
    return false;
  }

  async connect({ roomCode, nickname, initialState } = {}) {
    const nextRoom = sanitizeRoomCode(roomCode ?? this.roomCode);
    const nextName = sanitizeNickname(nickname ?? this.nickname);
    this.disconnect({ keepDisabled: false });

    const epoch = ++this.connectEpoch;
    this.enabled = true;
    this.roomCode = nextRoom;
    this.nickname = nextName;
    this.status = 'connecting';
    this.lastError = '';
    if (initialState) this.lastLocalState = initialState;
    this.notify();

    // 1. Always attach Same-Browser BroadcastChannel for instant 0ms tab-to-tab relay
    this.setupBroadcastChannel(nextRoom);

    // 2. Start periodic heartbeat & stale peer cleanup
    this.heartbeatTimer = setInterval(() => {
      if (this.lastLocalState) this.publishState(this.lastLocalState);
    }, HEARTBEAT_MS);
    this.pruneTimer = setInterval(() => {
      if (this.pruneStalePeers()) this.notify();
    }, 3500);

    // 3. Connect WebRTC P2P via Trystero public free signaling relays
    try {
      const { joinRoom, transportName } = await this.loadTrystero();
      if (epoch !== this.connectEpoch || !this.enabled) return false;

      const room = joinRoom({ appId: APP_ID }, `room:${nextRoom}`);
      this.room = room;
      this.transportName = transportName;

      const [sendState, onState] = room.makeAction('lstate');
      const [sendEvent, onEvent] = room.makeAction('levent');
      const [sendCheer, onCheer] = room.makeAction('lcheer');
      const [sendBye, onBye] = room.makeAction('lbye');
      const [sendHouse, onHouse] = room.makeAction('lhouse');
      const [sendVisit, onVisit] = room.makeAction('lvisit');
      this.senders = { state: sendState, event: sendEvent, cheer: sendCheer, bye: sendBye, house: sendHouse, visit: sendVisit };

      onState((data, rtcPeerId) => this.handleIncomingState(data, rtcPeerId));
      onEvent((data, rtcPeerId) => this.handleIncomingEvent(data, rtcPeerId));
      onCheer((data, rtcPeerId) => this.handleIncomingCheer(data, rtcPeerId));
      onBye((data, rtcPeerId) => this.handleIncomingBye(data, rtcPeerId));
      onHouse((data, rtcPeerId) => this.handleIncomingHouse(data, rtcPeerId));
      onVisit((data, rtcPeerId) => this.handleIncomingVisit(data, rtcPeerId));

      const onJoin = (rtcPeerId) => {
        if (this.lastLocalState && this.senders.state) {
          try {
            const p1 = this.senders.state(this.buildStatePayload(this.lastLocalState), rtcPeerId);
            if (p1 && typeof p1.catch === 'function') p1.catch(() => {});
          } catch (_) {}
        }
        if (this.houseSnapshot && this.senders.house) {
          try {
            const p2 = this.senders.house(this.buildHousePayload(this.houseSnapshot), rtcPeerId);
            if (p2 && typeof p2.catch === 'function') p2.catch(() => {});
          } catch (_) {}
        }
      };
      const onLeave = (rtcPeerId) => {
        const sid = this.rtcPeerToSender.get(rtcPeerId);
        this.rtcPeerToSender.delete(rtcPeerId);
        if (sid) this.remoteHouses.delete(sid);
        if (sid && this.peers.has(sid)) {
          const left = this.peers.get(sid);
          this.peers.delete(sid);
          this.pushFeed({ kind: 'system', name: left.name, text: '라이브하우스에서 퇴장했어요.' });
          this.notify();
        }
      };

      if (typeof room.onPeerJoin === 'function') room.onPeerJoin(onJoin);
      else if (typeof room.onUserJoin === 'function') room.onUserJoin(onJoin);

      if (typeof room.onPeerLeave === 'function') room.onPeerLeave(onLeave);
      else if (typeof room.onUserLeave === 'function') room.onUserLeave(onLeave);

      this.status = 'online';
      this.pushFeed({
        kind: 'system',
        name: '중계 연결',
        text: `${nextRoom === DEFAULT_ROOM_CODE ? '공용 라이브하우스' : `방 [${nextRoom}]`} 입장 완료! (${transportName})`
      });
      if (this.lastLocalState) this.publishState(this.lastLocalState);
      if (this.houseSnapshot) this.publishHouse(this.houseSnapshot);
      this.notify();
      return true;
    } catch (err) {
      if (epoch !== this.connectEpoch || !this.enabled) return false;
      this.lastError = err?.message || 'P2P 릴레이 연결 지연';
      this.status = this.bc ? 'local-only' : 'error';
      this.transportName = this.bc ? '로컬 탭 중계' : '';
      if (this.lastLocalState) this.publishState(this.lastLocalState);
      if (this.houseSnapshot) this.publishHouse(this.houseSnapshot);
      this.notify();
      return false;
    }
  }

  setupBroadcastChannel(roomCode) {
    if (!this.BroadcastChannelCtor) return;
    try {
      const bc = new this.BroadcastChannelCtor(`${APP_ID}:${roomCode}`);
      bc.onmessage = (ev) => {
        const msg = ev?.data;
        if (!msg || typeof msg !== 'object') return;
        if (msg.channel === 'lstate') this.handleIncomingState(msg.payload, null);
        else if (msg.channel === 'levent') this.handleIncomingEvent(msg.payload, null);
        else if (msg.channel === 'lcheer') this.handleIncomingCheer(msg.payload, null);
        else if (msg.channel === 'lbye') this.handleIncomingBye(msg.payload, null);
        else if (msg.channel === 'lhouse') this.handleIncomingHouse(msg.payload, null);
        else if (msg.channel === 'lvisit') this.handleIncomingVisit(msg.payload, null);
      };
      this.bc = bc;
    } catch (_) {
      this.bc = null;
    }
  }

  disconnect({ keepDisabled = true, isUnloading = false } = {}) {
    this.connectEpoch++;
    if (this.enabled) {
      const byePayload = { sid: this.selfId, msgId: `${this.selfId}:bye:${this.now()}` };
      if (isUnloading) {
        // On tab/window close, avoid async WebRTC DataChannel writes that reject during teardown!
        if (this.bc) {
          try { this.bc.postMessage({ channel: 'lbye', payload: byePayload }); } catch (_) {}
        }
      } else {
        this.rawBroadcast('bye', 'lbye', byePayload);
      }
    }
    clearInterval(this.heartbeatTimer);
    clearInterval(this.pruneTimer);
    this.heartbeatTimer = null;
    this.pruneTimer = null;
    if (this.room) {
      try {
        const leaveRes = this.room.leave?.();
        if (leaveRes && typeof leaveRes.catch === 'function') leaveRes.catch(() => {});
      } catch (_) {}
      this.room = null;
    }
    if (this.bc) {
      try { this.bc.close?.(); } catch (_) {}
      this.bc = null;
    }
    this.senders = { state: null, event: null, cheer: null, bye: null, house: null, visit: null };
    this.peers.clear();
    this.remoteHouses.clear();
    this.rtcPeerToSender.clear();
    if (keepDisabled && !isUnloading) {
      this.enabled = false;
      this.status = 'offline';
      this.transportName = '';
      this.notify();
    }
  }

  setNickname(name) {
    this.nickname = sanitizeNickname(name);
    if (this.enabled && this.lastLocalState) this.publishState(this.lastLocalState);
    if (this.enabled && this.houseSnapshot) this.publishHouse(this.houseSnapshot);
    this.notify();
  }

  buildHousePayload(snapshot) {
    return {
      sid: this.selfId,
      isNpc: false,
      hidden: false,
      name: this.nickname,
      houseName: String(snapshot?.houseName || '스튜디오 말랑 지하 2층').slice(0, 20),
      appeal: Math.max(0, Math.floor(Number(snapshot?.appeal) || 0)),
      regimeNumber: Math.max(1, Math.floor(Number(snapshot?.regimeNumber) || 1)),
      bestScore: Math.max(0, Math.floor(Number(snapshot?.bestScore) || 0)),
      facilities: snapshot?.facilities && typeof snapshot.facilities === 'object' ? { ...snapshot.facilities } : { practice: 1 },
      featuredIdols: Array.isArray(snapshot?.featuredIdols) ? snapshot.featuredIdols.slice(0, 4) : ['chusi'],
      nekaHere: Boolean(snapshot?.nekaHere),
      wreaths: Math.max(0, Math.floor(Number(snapshot?.wreaths) || 0)),
      updatedAt: this.now()
    };
  }

  publishHouse(snapshot) {
    this.houseSnapshot = snapshot || null;
    if (!this.enabled) return;
    if (!snapshot) {
      this.rawBroadcast('house', 'lhouse', { sid: this.selfId, hidden: true, ts: this.now() });
      return;
    }
    this.rawBroadcast('house', 'lhouse', this.buildHousePayload(snapshot));
  }

  sendHouseVisit(targetSid, action = 'wreath') {
    if (!this.enabled || !targetSid || targetSid === this.selfId) return false;
    const now = this.now();
    const payload = {
      sid: this.selfId,
      msgId: `${this.selfId}:vis:${now}:${Math.random().toString(36).slice(2, 6)}`,
      targetSid: String(targetSid),
      fromName: this.nickname,
      action: action === 'help' ? 'help' : 'wreath',
      ts: now
    };
    this.markSeen(payload.msgId);
    this.rawBroadcast('visit', 'lvisit', payload);
    return true;
  }

  buildStatePayload(state) {
    return {
      sid: this.selfId,
      name: this.nickname,
      mode: String(state?.mode || 'home').slice(0, 12),
      stage: String(state?.stage || '로비 대기 중').slice(0, 28),
      score: Math.max(0, Math.floor(Number(state?.score) || 0)),
      fans: Math.max(0, Math.floor(Number(state?.fans) || 0)),
      combo: Math.max(0, Math.floor(Number(state?.combo) || 0)),
      squad: Array.isArray(state?.squad) ? state.squad.slice(0, 4) : ['chusi'],
      nekaWins: Math.max(0, Math.floor(Number(state?.nekaWins) || 0)),
      fever: Math.max(0, Math.min(100, Math.floor(Number(state?.fever) || 0))),
      bossActive: Boolean(state?.bossActive),
      ts: this.now()
    };
  }

  rawBroadcast(senderKey, channel, payload) {
    const fn = this.senders[senderKey];
    if (typeof fn === 'function') {
      try {
        const res = fn(payload);
        if (res && typeof res.catch === 'function') res.catch(() => {});
      } catch (_) {}
    }
    if (this.bc) {
      try { this.bc.postMessage({ channel, payload }); } catch (_) {}
    }
  }

  publishState(state) {
    this.lastLocalState = state;
    if (!this.enabled) return;
    const payload = this.buildStatePayload(state);
    this.rawBroadcast('state', 'lstate', payload);
  }

  publishEvent(kind, text, extra = {}) {
    if (!this.enabled) return;
    const payload = {
      sid: this.selfId,
      msgId: `${this.selfId}:ev:${this.now()}:${Math.random().toString(36).slice(2, 6)}`,
      name: this.nickname,
      kind: String(kind || 'highlight').slice(0, 20),
      text: String(text || '').slice(0, 80),
      stage: String(extra.stage || '').slice(0, 24),
      score: Math.max(0, Math.floor(Number(extra.score) || 0)),
      ts: this.now()
    };
    this.markSeen(payload.msgId);
    this.rawBroadcast('event', 'levent', payload);
  }

  sendCheer(text = '앙코르!! 끝까지 파이팅!! 💛') {
    if (!this.enabled) return { ok: false, reason: '먼저 실시간 중계를 켜주세요!' };
    const now = this.now();
    const remain = CHEER_COOLDOWN_MS - (now - this.lastCheerSentAt);
    if (remain > 0) {
      return { ok: false, reason: `${Math.ceil(remain / 1000)}초 뒤에 다시 응원할 수 있어요!` };
    }
    this.lastCheerSentAt = now;
    const payload = {
      sid: this.selfId,
      msgId: `${this.selfId}:ch:${now}:${Math.random().toString(36).slice(2, 6)}`,
      name: this.nickname,
      text: String(text).slice(0, 50),
      ts: now
    };
    this.markSeen(payload.msgId);
    this.rawBroadcast('cheer', 'lcheer', payload);
    this.pushFeed({ kind: 'cheer-self', name: `${this.nickname} (나)`, text: `📣 전원에게 앙코르 응원 전송! "${payload.text}"` });
    this.notify();
    return { ok: true, peerCount: this.getPeers().length };
  }

  handleIncomingState(data, rtcPeerId) {
    if (!data || !data.sid || data.sid === this.selfId) return;
    if (rtcPeerId) this.rtcPeerToSender.set(rtcPeerId, data.sid);
    const isNew = !this.peers.has(data.sid);
    const peer = {
      sid: String(data.sid),
      name: sanitizeNickname(data.name),
      mode: String(data.mode || 'home'),
      stage: String(data.stage || '로비'),
      score: Math.max(0, Math.floor(Number(data.score) || 0)),
      fans: Math.max(0, Math.floor(Number(data.fans) || 0)),
      combo: Math.max(0, Math.floor(Number(data.combo) || 0)),
      squad: Array.isArray(data.squad) ? data.squad.slice(0, 4) : ['chusi'],
      nekaWins: Math.max(0, Math.floor(Number(data.nekaWins) || 0)),
      fever: Math.max(0, Math.min(100, Math.floor(Number(data.fever) || 0))),
      bossActive: Boolean(data.bossActive),
      lastSeen: this.now()
    };
    this.peers.set(peer.sid, peer);
    if (isNew) {
      this.pushFeed({ kind: 'join', name: peer.name, text: `라이브하우스에 접속했어요! (${peer.stage})` });
      // Reply immediately so the new peer sees us right away
      if (this.lastLocalState) this.publishState(this.lastLocalState);
      if (this.houseSnapshot) this.publishHouse(this.houseSnapshot);
    }
    this.notify();
  }

  handleIncomingEvent(data, rtcPeerId) {
    if (!data || !data.sid || data.sid === this.selfId) return;
    if (this.markSeen(data.msgId)) return;
    if (rtcPeerId) this.rtcPeerToSender.set(rtcPeerId, data.sid);
    const ev = {
      sid: String(data.sid),
      msgId: data.msgId,
      name: sanitizeNickname(data.name),
      kind: String(data.kind || 'highlight'),
      text: String(data.text || '').slice(0, 80),
      stage: String(data.stage || ''),
      score: Math.max(0, Math.floor(Number(data.score) || 0))
    };
    this.pushFeed({ kind: 'event', name: ev.name, text: ev.text });
    this.onLiveEvent(ev);
    this.notify();
  }

  handleIncomingCheer(data, rtcPeerId) {
    if (!data || !data.sid || data.sid === this.selfId) return;
    if (this.markSeen(data.msgId)) return;
    if (rtcPeerId) this.rtcPeerToSender.set(rtcPeerId, data.sid);
    const cheer = {
      sid: String(data.sid),
      msgId: data.msgId,
      name: sanitizeNickname(data.name),
      text: String(data.text || '앙코르 파이팅!! 💛').slice(0, 50)
    };
    this.pushFeed({ kind: 'cheer', name: cheer.name, text: `📣 "${cheer.text}" (피버 +12% 지원!)` });
    this.onCheer(cheer);
    this.notify();
  }

  handleIncomingBye(data) {
    if (!data || !data.sid || data.sid === this.selfId) return;
    if (this.markSeen(data.msgId)) return;
    this.remoteHouses.delete(data.sid);
    const left = this.peers.get(data.sid);
    if (left) {
      this.peers.delete(data.sid);
      this.pushFeed({ kind: 'system', name: left.name, text: '라이브하우스에서 퇴장했어요.' });
      this.notify();
    }
  }

  handleIncomingHouse(data, rtcPeerId) {
    if (!data || !data.sid || data.sid === this.selfId) return;
    if (rtcPeerId) this.rtcPeerToSender.set(rtcPeerId, data.sid);
    const sid = String(data.sid);
    if (data.hidden) {
      this.remoteHouses.delete(sid);
      this.onHouseSnapshot({ sid, hidden: true });
      this.notify();
      return;
    }
    const snap = {
      sid,
      isNpc: false,
      name: sanitizeNickname(data.name),
      houseName: String(data.houseName || '말랑 라이브하우스').slice(0, 20),
      appeal: Math.max(0, Math.floor(Number(data.appeal) || 0)),
      regimeNumber: Math.max(1, Math.floor(Number(data.regimeNumber) || 1)),
      bestScore: Math.max(0, Math.floor(Number(data.bestScore) || 0)),
      facilities: data.facilities && typeof data.facilities === 'object' ? { ...data.facilities } : { practice: 1 },
      featuredIdols: Array.isArray(data.featuredIdols) ? data.featuredIdols.slice(0, 4) : ['chusi'],
      nekaHere: Boolean(data.nekaHere),
      wreaths: Math.max(0, Math.floor(Number(data.wreaths) || 0)),
      updatedAt: Number(data.updatedAt) || this.now()
    };
    this.remoteHouses.set(sid, snap);
    this.onHouseSnapshot(snap);
    this.notify();
  }

  handleIncomingVisit(data, rtcPeerId) {
    if (!data || !data.sid || data.sid === this.selfId) return;
    if (this.markSeen(data.msgId)) return;
    if (rtcPeerId) this.rtcPeerToSender.set(rtcPeerId, data.sid);
    if (data.targetSid && data.targetSid !== this.selfId) return;
    const visit = {
      sid: String(data.sid),
      msgId: data.msgId,
      targetSid: String(data.targetSid || this.selfId),
      fromName: sanitizeNickname(data.fromName),
      action: data.action === 'help' ? 'help' : 'wreath',
      ts: Number(data.ts) || this.now()
    };
    this.pushFeed({
      kind: 'cheer',
      name: visit.fromName,
      text: visit.action === 'help'
        ? '🧹 내 라이브하우스 굿즈샵 일손을 도와줬어요! (⭐+25 SP)'
        : '💐 내 라이브하우스에 축하 화환을 보냈어요! (⭐+25 SP)'
    });
    this.onHouseVisit(visit);
    this.notify();
  }

  pruneStalePeers() {
    const cutoff = this.now() - PEER_TTL_MS;
    let changed = false;
    for (const [sid, peer] of this.peers.entries()) {
      if ((peer.lastSeen || 0) < cutoff) {
        this.peers.delete(sid);
        this.remoteHouses.delete(sid);
        changed = true;
      }
    }
    return changed;
  }

  notify() {
    try { this.onUpdate(this.getSnapshot()); } catch (_) {}
  }
}
