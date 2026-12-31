import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { test } from 'node:test';
import { io as createClient, type Socket } from 'socket.io-client';
import type { ActionResult, AdminResult, ClientToServerEvents, GameSnapshot, ServerToClientEvents, SimulationCommentRequest, SimulationCommentResult, SimulationStatus } from '../../shared/types.js';
import { createGameServer } from './createGameServer.js';
import type { TikTokLiveConnection } from './adapters/TikTokAdapter.js';

type ClientSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

function nextSnapshot(socket: ClientSocket): Promise<GameSnapshot> {
  return new Promise((resolve) => socket.once('game:snapshot', resolve));
}

function nextActionResult(socket: ClientSocket): Promise<ActionResult> {
  return new Promise((resolve) => socket.once('game:action-result', resolve));
}

function nextAdminResult(socket: ClientSocket): Promise<AdminResult> {
  return new Promise((resolve) => socket.once('game:admin-result', resolve));
}

function nextTarotSnapshot(socket: ClientSocket) {
  return new Promise<import('../../shared/tarot-types.js').TarotSessionSnapshot>((resolve) => socket.once('tarot:snapshot', resolve));
}

function nextTikTokSnapshot(socket: ClientSocket, predicate: (snapshot: import('../../shared/types.js').TarotTikTokSnapshot) => boolean) {
  return new Promise<import('../../shared/types.js').TarotTikTokSnapshot>((resolve) => {
    const handler = (snapshot: import('../../shared/types.js').TarotTikTokSnapshot) => {
      if (!predicate(snapshot)) return;
      socket.off('tarot:tiktok:snapshot', handler);
      resolve(snapshot);
    };
    socket.on('tarot:tiktok:snapshot', handler);
  });
}

function nextSimulationStatus(socket: ClientSocket): Promise<SimulationStatus> {
  return new Promise((resolve) => socket.once('simulation:status', resolve));
}

function nextConnect(socket: ClientSocket): Promise<void> {
  return new Promise((resolve) => socket.once('connect', () => resolve()));
}

test('runtime starts disconnected in Simulation Mode and does not auto-connect TikTok', async () => {
  const server = createGameServer();
  assert.equal(server.tarotTikTokAdapter.getSnapshot().status.state, 'DISCONNECTED');

  await new Promise<void>((resolve) => server.httpServer.listen(0, '127.0.0.1', resolve));
  const address = server.httpServer.address() as AddressInfo;

  try {
    const response = await fetch(`http://127.0.0.1:${address.port}/api/health`);
    const health = await response.json() as {
      phase?: string;
      inputMode?: string;
      simulation?: SimulationStatus;
      tiktokLive?: unknown;
    };

    assert.equal(response.status, 200);
    assert.equal(health.phase, 'mvp2.6');
    assert.equal(health.inputMode, 'simulation');
    assert.deepEqual(health.simulation, { running: false, viewerCount: 0, intervalMs: 2_500 });
    assert.equal('tiktokLive' in health, false);
  } finally {
    await new Promise<void>((resolve) => server.io.close(() => resolve()));
  }
});

test('two Socket.IO clients receive the same authoritative match snapshot', async () => {
  const server = createGameServer();
  await new Promise<void>((resolve) => server.httpServer.listen(0, '127.0.0.1', resolve));
  const address = server.httpServer.address() as AddressInfo;
  const url = `http://127.0.0.1:${address.port}`;

  const dashboard = createClient(url, { forceNew: true, autoConnect: false, transports: ['websocket'] }) as ClientSocket;
  const display = createClient(url, { forceNew: true, autoConnect: false, transports: ['websocket'] }) as ClientSocket;

  try {
    const dashboardInitial = nextSnapshot(dashboard);
    const displayInitial = nextSnapshot(display);
    const dashboardConnected = nextConnect(dashboard);
    const displayConnected = nextConnect(display);
    dashboard.connect();
    display.connect();
    await Promise.all([dashboardConnected, displayConnected]);
    const initial = await Promise.all([dashboardInitial, displayInitial]);
    assert.equal(initial[0].status, 'LOBBY');
    assert.equal(initial[1].status, 'LOBBY');

    const displayAfterJoin = nextSnapshot(display);
    const joinResult = nextActionResult(dashboard);
    dashboard.emit('game:command', {
      eventId: 'integration-join-1',
      userId: 'integration-user-1',
      displayName: 'Integration Viewer',
      action: 'JOIN',
    });
    const joinAck = await joinResult;
    const joinedSnapshot = await displayAfterJoin;
    assert.equal(joinAck.accepted, true);
    assert.equal(joinedSnapshot.players.length, 1);

    const displayBossJoined = nextSnapshot(display);
    const bossJoinResult = nextActionResult(dashboard);
    dashboard.emit('game:command', { eventId: 'integration-boss-join', userId: 'integration-boss', displayName: 'Boss Fighter', action: 'JOIN_BOSS' });
    assert.equal((await bossJoinResult).accepted, true);
    assert.equal((await displayBossJoined).players.length, 2);
    const startResult = nextAdminResult(dashboard);
    const displayAfterStart = nextSnapshot(display);
    dashboard.emit('admin:start');
    const started = await startResult;
    const battleSnapshot = await displayAfterStart;
    assert.equal(started.accepted, true);
    assert.equal(battleSnapshot.status, 'BATTLE');

    const displayAfterAttack = nextSnapshot(display);
    const attackResult = nextActionResult(dashboard);
    dashboard.emit('game:command', {
      eventId: 'integration-attack-1',
      userId: 'integration-user-1',
      displayName: 'Integration Viewer',
      action: 'ATTACK',
    });
    const attackAck = await attackResult;
    const updatedDisplay = await displayAfterAttack;

    assert.equal(attackAck.accepted, true);
    assert.equal(updatedDisplay.bossHp, 100 - 16);
    assert.equal(updatedDisplay.latestActorId, 'integration-user-1');
    assert.equal(updatedDisplay.combatEvents.at(-1)?.playerId, 'integration-user-1');
    assert.equal(server.engine.getSnapshot().bossHp, updatedDisplay.bossHp);

    const displayAfterSkill = nextSnapshot(display);
    const skillResult = nextActionResult(dashboard);
    dashboard.emit('game:command', {
      eventId: 'integration-skill-1',
      userId: 'integration-user-1',
      displayName: 'Integration Viewer',
      action: 'SKILL',
    });
    const skillAck = await skillResult;
    const skillSnapshot = await displayAfterSkill;
    assert.equal(skillAck.accepted, true);
    assert.equal(skillSnapshot.latestAction, 'SKILL');
    assert.equal(skillSnapshot.bossHp, 100 - 16 - 30);
    assert.equal(server.engine.getSnapshot().bossHp, skillSnapshot.bossHp);
  } finally {
    dashboard.disconnect();
    display.disconnect();
    await new Promise<void>((resolve) => server.io.close(() => resolve()));
  }
});


test('Dashboard can start and stop Simulation Mode through Socket.IO', async () => {
  const server = createGameServer();
  await new Promise<void>((resolve) => server.httpServer.listen(0, '127.0.0.1', resolve));
  const address = server.httpServer.address() as AddressInfo;
  const url = `http://127.0.0.1:${address.port}`;
  const dashboard = createClient(url, {
    forceNew: true,
    autoConnect: false,
    transports: ['websocket'],
  }) as ClientSocket;

  try {
    const initialStatus = nextSimulationStatus(dashboard);
    const connected = nextConnect(dashboard);
    dashboard.connect();
    await connected;
    assert.equal((await initialStatus).running, false);

    const startedStatus = nextSimulationStatus(dashboard);
    dashboard.emit('admin:simulation:start', 3);
    const started = await startedStatus;
    assert.equal(started.running, true);
    assert.equal(started.viewerCount, 3);
    assert.equal(server.engine.getSnapshot().players.length, 3);
    assert.equal(server.engine.getSnapshot().players[0].id, 'simulation:viewer-01');

    const stoppedStatus = nextSimulationStatus(dashboard);
    dashboard.emit('admin:simulation:stop');
    const stopped = await stoppedStatus;
    assert.equal(stopped.running, false);
    assert.equal(stopped.viewerCount, 3);
  } finally {
    server.simulationAdapter.stop();
    dashboard.disconnect();
    await new Promise<void>((resolve) => server.io.close(() => resolve()));
  }
});


test('Dashboard can send TikTok-style text comments and receive parsed action results', async () => {
  const server = createGameServer();
  await new Promise<void>((resolve) => server.httpServer.listen(0, '127.0.0.1', resolve));
  const address = server.httpServer.address() as AddressInfo;
  const url = 'http://127.0.0.1:' + address.port;
  const dashboard = createClient(url, { forceNew: true, autoConnect: false, transports: ['websocket'] }) as ClientSocket;
  const sendComment = (request: SimulationCommentRequest): Promise<SimulationCommentResult> =>
    new Promise((resolve) => dashboard.emit('simulation:comment:send', request, resolve));

  try {
    const connected = nextConnect(dashboard);
    dashboard.connect();
    await connected;

    const join = await sendComment({ eventId: 'socket-chat-join', displayName: 'Chat Viewer', text: 'JOIN' });
    assert.equal(join.status, 'APPLIED');
    assert.equal(join.action, 'JOIN');
    assert.equal(server.engine.getSnapshot().players.length, 1);

    const boss = await sendComment({ eventId: 'socket-chat-boss', displayName: 'Boss Bot', text: 'B' });
    assert.equal(boss.status, 'APPLIED');
    assert.equal(server.engine.startBattle().accepted, true);
    const attack = await sendComment({ eventId: 'socket-chat-attack', displayName: 'Chat Viewer', text: 'A' });
    assert.equal(attack.status, 'APPLIED');
    assert.equal(attack.action, 'ATTACK');
    assert.equal(server.engine.getSnapshot().bossHp, 100 - 16);

    const ordinary = await sendComment({ eventId: 'socket-chat-normal', displayName: 'Another Viewer', text: 'xin chào mọi người' });
    assert.equal(ordinary.status, 'IGNORED');
    assert.equal(ordinary.action, null);
  } finally {
    server.simulationAdapter.stop();
    dashboard.disconnect();
    await new Promise<void>((resolve) => server.io.close(() => resolve()));
  }
});


test('Socket.IO comments assign both factions, lock switching and route gifts to the chosen side', async () => {
  const server = createGameServer();
  await new Promise<void>((resolve) => server.httpServer.listen(0, '127.0.0.1', resolve));
  const address = server.httpServer.address() as AddressInfo;
  const url = 'http://127.0.0.1:' + address.port;
  const dashboard = createClient(url, { forceNew: true, autoConnect: false, transports: ['websocket'] }) as ClientSocket;
  const sendComment = (request: SimulationCommentRequest): Promise<SimulationCommentResult> =>
    new Promise((resolve) => dashboard.emit('simulation:comment:send', request, resolve));

  try {
    const connected = nextConnect(dashboard);
    dashboard.connect();
    await connected;

    const bossJoin = await sendComment({ eventId: 'faction-boss-join', displayName: 'Boss Supporter', text: 'B' });
    assert.equal(bossJoin.status, 'APPLIED');
    assert.equal(bossJoin.action, 'JOIN_BOSS');
    assert.equal(server.engine.getSnapshot().players.length, 1);
    assert.equal(server.engine.getSnapshot().players[0]?.faction, 'BOSS');
    assert.equal(server.engine.getSnapshot().factionMembers[0]?.faction, 'BOSS');

    const bossGift = await sendComment({ eventId: 'faction-boss-gift', displayName: 'Boss Supporter', text: 'GIFT' });
    assert.equal(bossGift.status, 'APPLIED');
    assert.equal(server.engine.getSnapshot().bossEnergy, 20);
    assert.equal(server.engine.getSnapshot().playerEnergy, 0);

    const switchedToPlayer = await sendComment({ eventId: 'faction-boss-switch', displayName: 'Boss Supporter', text: 'PLAYER' });
    assert.equal(switchedToPlayer.status, 'REJECTED');
    assert.equal(switchedToPlayer.actionAccepted, false);

    const playerJoin = await sendComment({ eventId: 'faction-player-join', displayName: 'Player Fighter', text: 'P' });
    assert.equal(playerJoin.status, 'APPLIED');
    assert.equal(server.engine.getSnapshot().players.length, 2);
    assert.equal(server.engine.getSnapshot().players[1]?.characterId, 'zoro');

    const playerGift = await sendComment({ eventId: 'faction-player-gift', displayName: 'Player Fighter', text: 'GIFT' });
    assert.equal(playerGift.status, 'APPLIED');
    assert.equal(server.engine.getSnapshot().playerEnergy, 20);
    assert.equal(server.engine.getSnapshot().bossEnergy, 20);
  } finally {
    server.simulationAdapter.stop();
    dashboard.disconnect();
    await new Promise<void>((resolve) => server.io.close(() => resolve()));
  }
});


test('P0 regression: 1v1, 3v3, 6v6 and overflow rosters resync on reconnect and reset', async () => {
  const server = createGameServer();
  await new Promise<void>(resolve => server.httpServer.listen(0, '127.0.0.1', resolve));
  const address = server.httpServer.address() as AddressInfo;
  const url = 'http://127.0.0.1:' + address.port;
  const makeClient = () => createClient(url, {
    forceNew: true, autoConnect: false, transports: ['websocket'],
  }) as ClientSocket;
  const dashboard = makeClient();
  let display: ClientSocket | undefined;

  try {
    const initial = nextSnapshot(dashboard);
    const ready = nextConnect(dashboard);
    dashboard.connect();
    await ready;
    assert.equal((await initial).status, 'LOBBY');

    for (const teamSize of [1, 3, 6, 8]) {
      const existing = server.engine.getSnapshot().players.filter(p => p.faction === 'PLAYER').length;
      for (let i = existing; i < teamSize; i++) {
        for (const faction of ['PLAYER', 'BOSS'] as const) {
          const id = 'p0-' + faction.toLowerCase() + '-' + i;
          const result = nextActionResult(dashboard);
          dashboard.emit('game:command', {
            eventId: 'p0-join-' + id,
            userId: id,
            displayName: id,
            action: faction === 'PLAYER' ? 'JOIN' : 'JOIN_BOSS',
          });
          assert.equal((await result).accepted, true);
        }
      }

      const lobby = server.engine.getSnapshot();
      assert.equal(lobby.players.length, teamSize * 2);
      assert.ok(lobby.players.every(p => p.characterId === 'zoro' && p.hp === 100));
      assert.equal(lobby.players.filter(p => p.faction === 'PLAYER').length, teamSize);
      assert.equal(lobby.players.filter(p => p.faction === 'BOSS').length, teamSize);

      const startedSnapshot = nextSnapshot(dashboard);
      const startAck = nextAdminResult(dashboard);
      dashboard.emit('admin:start');
      assert.equal((await startAck).accepted, true);
      const authoritative = server.engine.getSnapshot();
      assert.equal(authoritative.status, 'BATTLE');
      assert.deepEqual(await startedSnapshot, authoritative);

      // A display opened or refreshed mid-battle must see the full roster,
      // not just the 6-per-side visual window, with no stale previous round.
      display?.disconnect();
      display = makeClient();
      const initialDisplay = nextSnapshot(display);
      const displayReady = nextConnect(display);
      display.connect();
      await displayReady;
      assert.deepEqual(await initialDisplay, authoritative);
      assert.equal(authoritative.players.length, teamSize * 2);

      const resetSnapshot = nextSnapshot(display);
      const resetAck = nextAdminResult(dashboard);
      dashboard.emit('admin:reset');
      assert.equal((await resetAck).accepted, true);
      const reset = await resetSnapshot;
      assert.deepEqual(reset, server.engine.getSnapshot());
      assert.equal(reset.status, 'LOBBY');
      assert.equal(reset.players.length, teamSize * 2);
      assert.equal(reset.playerEnergy, 0);
      assert.equal(reset.bossEnergy, 0);
      assert.ok(reset.players.every(p => p.hp === p.maxHp && p.shield === 0));
    }
  } finally {
    server.simulationAdapter.stop();
    dashboard.disconnect();
    display?.disconnect();
    await new Promise<void>(resolve => server.io.close(() => resolve()));
  }
});


test('Internal test fixture sends Tarot comments, gifts, queue and card reveals to the live overlay', async () => {
  const server = createGameServer({ enableTarotSimulationForTests: true });
  await new Promise<void>((resolve) => server.httpServer.listen(0, '127.0.0.1', resolve));
  const address = server.httpServer.address() as AddressInfo;
  const url = 'http://127.0.0.1:' + address.port;
  const dashboard = createClient(url, { forceNew: true, autoConnect: false, transports: ['websocket'] }) as ClientSocket;
  const overlay = createClient(url, { forceNew: true, autoConnect: false, transports: ['websocket'] }) as ClientSocket;

  try {
    const dashboardInitial = nextTarotSnapshot(dashboard);
    const overlayInitial = nextTarotSnapshot(overlay);
    const dashboardReady = nextConnect(dashboard);
    const overlayReady = nextConnect(overlay);
    dashboard.connect();
    overlay.connect();
    await Promise.all([dashboardReady, overlayReady]);
    assert.equal((await dashboardInitial).queue.waitingCount, 0);
    assert.equal((await overlayInitial).queue.waitingCount, 0);

    const queuedSnapshot = nextTarotSnapshot(overlay);
    const queued = await new Promise<any>((resolve) => dashboard.emit('tarot:comment:send', {
      eventId: 'tarot-comment-live-1',
      displayName: 'Live Viewer',
      topic: 'LOVE',
      question: 'Mối quan hệ này cần chú ý điều gì?',
    }, resolve));
    assert.equal(queued.accepted, true);
    assert.equal(queued.ticket.tier, 'FREE');
    assert.equal((await queuedSnapshot).queue.freeQueue.length, 1);

    const giftedSnapshot = nextTarotSnapshot(overlay);
    const gifted = await new Promise<any>((resolve) => dashboard.emit('tarot:gift:send', {
      eventId: 'tarot-gift-live-1',
      displayName: 'Live Viewer',
      giftName: 'Hoa hồng mô phỏng',
      coinValue: 10,
      repeatCount: 1,
    }, resolve));
    assert.equal(gifted.ticket.tier, 'PREMIUM');
    assert.equal((await giftedSnapshot).queue.paidQueue[0]?.cardCount, 5);

    const startedSnapshot = nextTarotSnapshot(overlay);
    const started = await new Promise<any>((resolve) => dashboard.emit('tarot:admin:next', resolve));
    assert.equal(started.accepted, true);
    assert.equal(started.reading.cardCount, 5);
    const active = await startedSnapshot;
    assert.equal(active.activeReading?.tier, 'PREMIUM');
    assert.equal(active.revealedCardCount, 0);

    const revealedSnapshot = nextTarotSnapshot(overlay);
    const revealed = await new Promise<any>((resolve) => dashboard.emit('tarot:admin:reveal-next', resolve));
    assert.equal(revealed.code, 'CARD_REVEALED');
    assert.equal((await revealedSnapshot).revealedCardCount, 1);

    const completedSnapshot = nextTarotSnapshot(overlay);
    const completed = await new Promise<any>((resolve) => dashboard.emit('tarot:admin:finish', resolve));
    assert.equal(completed.code, 'READING_COMPLETED');
    const finalSnapshot = await completedSnapshot;
    assert.equal(finalSnapshot.activeReading, null);
    assert.equal(finalSnapshot.completedCount, 1);
    assert.equal(finalSnapshot.lastCompletedReading?.cards.length, 5);

    const health = await fetch(url + '/api/tarot/snapshot');
    assert.equal(health.status, 200);
    assert.equal((await health.json() as { completedCount: number }).completedCount, 1);
  } finally {
    dashboard.disconnect();
    overlay.disconnect();
    await new Promise<void>((resolve) => server.io.close(() => resolve()));
  }
});


class FakeTarotTikTokConnection implements TikTokLiveConnection {
  private readonly listeners = new Map<string, Array<(...args: unknown[]) => void>>();
  roomId = 'tarot-room-integration';
  on(event: string, listener: (...args: unknown[]) => void): this {
    const values = this.listeners.get(event) ?? [];
    values.push(listener); this.listeners.set(event, values); return this;
  }
  emit(event: string, payload: unknown): void {
    for (const listener of this.listeners.get(event) ?? []) listener(payload);
  }
  async connect(): Promise<unknown> {
    this.emit('connected', { roomId: this.roomId });
    return { roomId: this.roomId, roomInfo: { stats: { user_count: 23 } } };
  }
  async disconnect(): Promise<void> { this.emit('disconnected', { code: 1000 }); }
}

test('Tarot Dashboard receives real TikTok connection status, avatar, chat, gift and viewer count snapshots', async () => {
  const connection = new FakeTarotTikTokConnection();
  const server = createGameServer({ tiktokConnectionFactory: () => connection });
  await new Promise<void>((resolve) => server.httpServer.listen(0, '127.0.0.1', resolve));
  const address = server.httpServer.address() as AddressInfo;
  const dashboard = createClient(`http://127.0.0.1:${address.port}`, { forceNew: true, autoConnect: false, transports: ['websocket'] }) as ClientSocket;

  try {
    const initial = nextTikTokSnapshot(dashboard, snapshot => snapshot.status.state === 'DISCONNECTED');
    const ready = nextConnect(dashboard);
    dashboard.connect();
    await ready;
    assert.equal((await initial).status.viewerCount, 0);

    const connectedSnapshot = nextTikTokSnapshot(dashboard, snapshot => snapshot.status.state === 'CONNECTED' && snapshot.status.viewerCount === 23);
    const connectResult = await new Promise<import('../../shared/types.js').TarotTikTokControlResult>(resolve => {
      dashboard.emit('tarot:tiktok:connect', '@tarot.host', resolve);
    });
    assert.equal(connectResult.accepted, true);
    const connected = await connectedSnapshot;
    assert.equal(connected.status.roomId, 'tarot-room-integration');
    assert.equal(connected.status.viewerCount, 23);

    const queueSnapshot = nextTarotSnapshot(dashboard);
    const chatSnapshot = nextTikTokSnapshot(dashboard, snapshot => snapshot.status.commentsReceived === 1);
    connection.emit('chat', {
      common: { msgId: 'integration-chat-1', roomId: 'tarot-room-integration' },
      user: { userId: '90071992547409931', uniqueId: 'ngoc_anh', nickname: 'Ngọc Anh', profilePictureUrl: 'https://example.com/avatar.webp' },
      comment: 'bói tình yêu: Người ấy có thật lòng không?',
    });
    const chat = await chatSnapshot;
    assert.equal(chat.recentEvents[0]?.user?.id, '90071992547409931');
    assert.equal(chat.recentEvents[0]?.user?.avatarUrl, 'https://example.com/avatar.webp');
    assert.equal(chat.recentEvents[0]?.commentOutcome?.status, 'QUEUED');
    const queued = await queueSnapshot;
    assert.equal(queued.queue.freeQueue[0]?.userId, 'tiktok:90071992547409931');
    assert.equal(queued.queue.freeQueue[0]?.topic, 'LOVE');
    assert.equal(queued.queue.freeQueue[0]?.question, 'Người ấy có thật lòng không?');
    const ordinary = nextTikTokSnapshot(dashboard, snapshot => snapshot.status.commentsReceived === 2);
    connection.emit('chat', { common: { msgId: 'normal-chat', roomId: 'tarot-room-integration' }, user: { userId: '90071992547409931' }, comment: 'hello mọi người' });
    assert.equal((await ordinary).recentEvents[0]?.commentOutcome?.status, 'IGNORED');

    const upgradedSnapshot = nextTarotSnapshot(dashboard);
    const giftSnapshot = nextTikTokSnapshot(dashboard, snapshot => snapshot.status.giftsReceived === 1);
    connection.emit('gift', {
      common: { msgId: 'integration-gift-1', roomId: 'tarot-room-integration' },
      groupId: 'integration-gift-group',
      giftId: 5655,
      giftDetails: { giftType: 1, giftName: 'Rose', diamondCount: 1 },
      repeatCount: 10,
      repeatEnd: 1,
      user: { userId: '90071992547409931', uniqueId: 'ngoc_anh', nickname: 'Ngọc Anh' },
    });
    const gift = await giftSnapshot;
    assert.equal(gift.recentEvents[0]?.gift?.totalDiamonds, 10);
    assert.equal(gift.recentEvents[0]?.giftOutcome?.status, 'UPGRADED');
    assert.equal(gift.status.giftsApplied, 1);
    const upgraded = await upgradedSnapshot;
    assert.equal(upgraded.queue.freeQueue.length, 0);
    assert.equal(upgraded.queue.paidQueue[0]?.tier, 'PREMIUM');
    assert.equal(upgraded.queue.paidQueue[0]?.cardCount, 5);

    const viewerSnapshot = nextTikTokSnapshot(dashboard, snapshot => snapshot.status.viewerCount === 456);
    connection.emit('roomUser', { viewerCount: 456 });
    assert.equal((await viewerSnapshot).status.viewerCount, 456);

    const disconnectedSnapshot = nextTikTokSnapshot(dashboard, snapshot => snapshot.status.state === 'DISCONNECTED');
    const disconnectResult = await new Promise<import('../../shared/types.js').TarotTikTokControlResult>(resolve => {
      dashboard.emit('tarot:tiktok:disconnect', resolve);
    });
    assert.equal(disconnectResult.accepted, true);
    assert.equal((await disconnectedSnapshot).status.username, null);
    assert.equal(server.tarotSession.getSnapshot().queue.waitingCount, 1);
    assert.equal(server.tarotSession.getSnapshot().queue.paidQueue[0]?.giftCoins, 10);
  } finally {
    dashboard.disconnect();
    await new Promise<void>(resolve => server.io.close(() => resolve()));
  }
});


test('P4.4 auto socket flow uses one ready overlay and rejects manual/stale commands', { timeout: 10000 }, async () => {
  const server=createGameServer({ enableTarotSimulationForTests: true });
  await new Promise<void>(resolve=>server.httpServer.listen(0,'127.0.0.1',resolve));
  const address=server.httpServer.address() as AddressInfo;
  const url='http://127.0.0.1:'+address.port;
  const dashboard=createClient(url,{forceNew:true,autoConnect:false,transports:['websocket']}) as ClientSocket;
  const overlay=createClient(url,{forceNew:true,autoConnect:false,transports:['websocket']}) as ClientSocket;
  type AutoResult=import('../../shared/tarot-types.js').TarotAutoResult;
  type AutoCommand=import('../../shared/tarot-types.js').TarotAutoCommand;
  try {
    const ready=Promise.all([nextConnect(dashboard),nextConnect(overlay)]);
    dashboard.connect();overlay.connect();await ready;
    const control=(command:AutoCommand)=>new Promise<AutoResult>(resolve=>dashboard.emit('tarot:auto:control',command,resolve));
    const claim=(socket:ClientSocket)=>new Promise<AutoResult>(resolve=>socket.emit('tarot:auto:overlay-ready',true,resolve));
    await new Promise(resolve=>dashboard.emit('tarot:comment:send',{eventId:'auto-socket-chat',displayName:'Viewer',topic:'LOVE',question:'Câu hỏi?'},resolve));
    assert.equal((await control('AUTO')).accepted,true);
    assert.equal(server.tarotSession.getSnapshot().activeReading,null);
    assert.equal((await claim(overlay)).accepted,true);
    assert.equal((await claim(dashboard)).accepted,false);
    const step=server.tarotAutoRunner.getSnapshot().step!;
    const manual=await new Promise<import('../../shared/tarot-types.js').TarotSessionOperationResult>(resolve=>dashboard.emit('tarot:admin:reveal-next',resolve));
    assert.equal(manual.code,'AUTO_ACTIVE');
    const wrong=await new Promise<AutoResult>(resolve=>dashboard.emit('tarot:auto:step-done',{...step,success:true},resolve));
    assert.equal(wrong.accepted,false);
    for(let i=0;i<6;i++){
      const current=server.tarotAutoRunner.getSnapshot().step!;
      assert.ok(current);
      const result=await new Promise<AutoResult>(resolve=>overlay.emit('tarot:auto:step-done',{...current,success:true},resolve));
      assert.equal(result.accepted,true);
    }
    assert.equal(server.tarotSession.getSnapshot().completedCount,1);
    assert.equal(server.tarotAutoRunner.getSnapshot().step,null);
    const stale=await new Promise<AutoResult>(resolve=>overlay.emit('tarot:auto:step-done',{...step,success:true},resolve));
    assert.equal(stale.accepted,false);
  } finally { dashboard.disconnect();overlay.disconnect();await new Promise<void>(resolve=>server.io.close(()=>resolve())); }
});


test('P4.5 server restart preserves queue and accepted gift; history endpoint is durable', {timeout:10000}, async()=>{
  const {mkdtempSync,rmSync}=await import('node:fs');
  const {tmpdir}=await import('node:os');
  const {join}=await import('node:path');
  const dir=mkdtempSync(join(tmpdir(),'tarot-realtime-'));
  const path=join(dir,'test.sqlite');
  try {
    for(let run=0;run<2;run++){
      const server=createGameServer({tarotDatabasePath:path,enableTarotSimulationForTests:true});
      await new Promise<void>(resolve=>server.httpServer.listen(0,'127.0.0.1',resolve));
      const url='http://127.0.0.1:'+(server.httpServer.address() as AddressInfo).port;
      const client=createClient(url,{forceNew:true,autoConnect:false,transports:['websocket']}) as ClientSocket;
      try {
        const ready=nextConnect(client);client.connect();await ready;
        const input={eventId:'persistent-comment',displayName:'Viewer',topic:'LOVE' as const,question:'Câu hỏi?'};
        const result=await new Promise<import('../../shared/tarot-types.js').TarotSessionOperationResult>(resolve=>client.emit('tarot:comment:send',input,resolve));
        assert.equal(result.code,run===0?'QUEUED':'DUPLICATE_EVENT');
        const gift={eventId:'persistent-gift',displayName:'Viewer',giftName:'Rose',coinValue:10};
        const credited=await new Promise<import('../../shared/tarot-types.js').TarotSessionOperationResult>(resolve=>client.emit('tarot:gift:send',gift,resolve));
        assert.equal(credited.code,run===0?'UPGRADED':'DUPLICATE_EVENT');
        assert.equal(server.tarotSession.getSnapshot().queue.paidQueue[0]?.giftCoins,10);
        const response=await fetch(url+'/api/tarot/history');
        assert.equal(response.status,200);
        const history=await response.json() as {gifts:number;acceptedEvents:number;viewers:number};
        assert.equal(history.gifts,1);assert.equal(history.acceptedEvents,2);assert.equal(history.viewers,1);
      } finally {client.disconnect();await new Promise<void>(resolve=>server.io.close(()=>resolve()));}
    }
  } finally {rmSync(dir,{recursive:true,force:true});}
});

test('P4.6 normal runtime refuses fake Tarot comments and gifts without touching the queue, even when disconnected', { timeout: 10000 }, async () => {
  const server = createGameServer();
  await new Promise<void>(resolve => server.httpServer.listen(0, '127.0.0.1', resolve));
  const address = server.httpServer.address() as AddressInfo;
  const client = createClient('http://127.0.0.1:' + address.port, { forceNew: true, autoConnect: false, transports: ['websocket'] }) as ClientSocket;
  try {
    const ready = nextConnect(client); client.connect(); await ready;
    const before = server.tarotSession.getSnapshot();
    const comment = await new Promise<import('../../shared/tarot-types.js').TarotSessionOperationResult>(resolve => client.emit('tarot:comment:send', { eventId: 'fake-comment', displayName: 'Viewer', topic: 'LOVE', question: 'Câu hỏi?' }, resolve));
    const gift = await new Promise<import('../../shared/tarot-types.js').TarotSessionOperationResult>(resolve => client.emit('tarot:gift:send', { eventId: 'fake-gift', displayName: 'Viewer', giftName: 'Rose', coinValue: 10 }, resolve));
    assert.equal(comment.accepted, false); assert.equal(comment.code, 'SIMULATION_DISABLED');
    assert.equal(gift.accepted, false); assert.equal(gift.code, 'SIMULATION_DISABLED');
    assert.deepEqual(server.tarotSession.getSnapshot(), before);
  } finally { client.disconnect(); await new Promise<void>(resolve => server.io.close(() => resolve())); }
});
