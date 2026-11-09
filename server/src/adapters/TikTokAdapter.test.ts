import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GameEngine } from '../game/GameEngine.js';
import { TikTokAdapter, normalizeTikTokUsername, type TikTokLiveConnection } from './TikTokAdapter.js';

class FakeConnection implements TikTokLiveConnection {
  private readonly listeners = new Map<string, Array<(...args: unknown[]) => void>>();
  roomId = 'room-1';

  on(event: string, listener: (...args: unknown[]) => void): this {
    const listeners = this.listeners.get(event) ?? [];
    listeners.push(listener);
    this.listeners.set(event, listeners);
    return this;
  }

  emit(event: string, payload?: unknown): void {
    for (const listener of this.listeners.get(event) ?? []) listener(payload);
  }

  async connect(): Promise<unknown> {
    this.emit('connected', { roomId: this.roomId });
    return { roomId: this.roomId };
  }

  async disconnect(): Promise<void> {
    this.emit('disconnected', { code: 1000, reason: 'closed' });
  }
}

const tick = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

function chat(msgId: string, userId: string, displayId: string, content: string) {
  return {
    common: { msgId, roomId: 'room-1' },
    user: { id: userId, displayId, nickname: displayId },
    content,
  };
}

test('TikTok username accepts handles and LIVE URLs but rejects arbitrary URLs', () => {
  assert.equal(normalizeTikTokUsername('@streamer.name'), 'streamer.name');
  assert.equal(normalizeTikTokUsername('https://www.tiktok.com/@streamer/live'), 'streamer');
  assert.equal(normalizeTikTokUsername('https://example.com/@streamer'), null);
  assert.equal(normalizeTikTokUsername(''), null);
});

test('TikTok chat commands use stable platform IDs and the same GameEngine path', async () => {
  const engine = new GameEngine();
  const connection = new FakeConnection();
  const adapter = new TikTokAdapter(engine, () => connection, () => undefined, { likeMilestoneSize: 10 });

  try {
    await adapter.connect('@streamer');
    assert.equal(adapter.getStatus().state, 'CONNECTED');

    connection.emit('chat', chat('chat-1', '90071992547409931', 'alice', 'PLAYER'));
    connection.emit('chat', chat('chat-2', '90071992547409932', 'bob', 'BOSS'));
    await tick();

    assert.deepEqual(
      engine.getSnapshot().factionMembers.map((member) => member.id).sort(),
      ['tiktok:90071992547409931', 'tiktok:90071992547409932'],
    );
    assert.equal(adapter.getStatus().commandsApplied, 2);

    engine.startBattle();
    connection.emit('chat', chat('chat-3', '90071992547409931', 'alice', 'A'));
    await tick();
    assert.equal(engine.getSnapshot().players.find((player) => player.faction === 'BOSS')?.hp, 84);

    connection.emit('chat', chat('chat-1', '90071992547409931', 'alice', 'PLAYER'));
    await tick();
    assert.equal(engine.getSnapshot().factionMembers.length, 2);
    assert.equal(adapter.getStatus().duplicateEvents, 1);

    connection.emit('chat', chat('chat-4', '90071992547409933', 'charlie', 'hello everyone'));
    await tick();
    assert.equal(adapter.getStatus().commentsIgnored, 1);
  } finally {
    await adapter.disconnect();
  }
});

test('LIKE updates batch into configurable milestones and GIFT streaks count once', async () => {
  const engine = new GameEngine();
  const connection = new FakeConnection();
  const adapter = new TikTokAdapter(engine, () => connection, () => undefined, { likeMilestoneSize: 10 });

  try {
    await adapter.connect('streamer');
    connection.emit('like', {
      common: { msgId: 'like-1', roomId: 'room-1' },
      user: { id: '123', displayId: 'alice' },
      count: 12,
      total: 12,
    });
    assert.equal(adapter.getStatus().likesTotal, 12);
    assert.equal(adapter.getStatus().likeMilestones, 1);
    connection.emit('like', { user: { id: '123' }, count: 50 });
    assert.equal(adapter.getStatus().likesTotal, 12, 'unidentified like packets must not inflate totals');

    const gift = {
      common: { msgId: 'gift-msg', roomId: 'room-1' },
      groupId: 'gift-streak-1',
      giftId: 5655,
      gift: { type: 1, name: 'Rose' },
      repeatCount: 3,
      repeatEnd: 0,
      user: { id: '123', displayId: 'alice' },
    };
    connection.emit('gift', gift);
    assert.equal(adapter.getStatus().giftStreaksCompleted, 0);

    connection.emit('gift', { ...gift, repeatEnd: 1 });
    assert.equal(adapter.getStatus().giftStreaksCompleted, 1);
    assert.equal(adapter.getStatus().giftItemsCompleted, 3);

    connection.emit('gift', { ...gift, repeatEnd: 1 });
    assert.equal(adapter.getStatus().giftStreaksCompleted, 1);
    assert.equal(adapter.getStatus().duplicateEvents, 1);

    // Real gift telemetry is intentionally not converted into the demo +20 Energy.
    assert.equal(engine.getSnapshot().playerEnergy, 0);
    assert.equal(engine.getSnapshot().bossEnergy, 0);
  } finally {
    await adapter.disconnect();
  }
});

test('TikTok adapter reconnects after an unexpected WebSocket close', async () => {
  const engine = new GameEngine();
  const first = new FakeConnection();
  const second = new FakeConnection();
  let factoryCalls = 0;
  const adapter = new TikTokAdapter(engine, () => {
    factoryCalls += 1;
    return factoryCalls === 1 ? first : second;
  }, () => undefined, {
    baseReconnectDelayMs: 1,
    maxReconnectDelayMs: 5,
    maxReconnectAttempts: 2,
  });

  try {
    await adapter.connect('streamer');
    first.emit('disconnected', { code: 1006, reason: 'network interruption' });
    await new Promise<void>((resolve) => setTimeout(resolve, 650));
    assert.equal(factoryCalls, 2);
    assert.equal(adapter.getStatus().state, 'CONNECTED');
    assert.equal(adapter.getStatus().reconnectAttempt, 0);
    first.emit('chat', chat('late-event', '999', 'late-user', 'PLAYER'));
    await tick();
    assert.equal(engine.getSnapshot().factionMembers.length, 0, 'stale connection events must be ignored');
  } finally {
    await adapter.disconnect();
  }
});

test('missing platform user ID and missing stable chat message ID never create game identities', async () => {
  const engine = new GameEngine();
  const connection = new FakeConnection();
  const adapter = new TikTokAdapter(engine, () => connection);

  try {
    await adapter.connect('streamer');
    connection.emit('chat', { common: { roomId: 'room-1' }, user: { displayId: 'no-id' }, content: 'PLAYER' });
    connection.emit('chat', { common: { msgId: 'has-id' }, user: { displayId: 'no-platform-id' }, content: 'PLAYER' });
    connection.emit('chat', { common: { msgId: 'unsafe-user-id' }, user: { id: 90071992547409932, displayId: 'rounded-id' }, content: 'PLAYER' });
    connection.emit('chat', { common: { msgId: 90071992547409932 }, user: { id: '12345', displayId: 'rounded-message-id' }, content: 'PLAYER' });
    await tick();
    assert.equal(engine.getSnapshot().factionMembers.length, 0);
    assert.equal(adapter.getStatus().commentsIgnored, 4);
  } finally {
    await adapter.disconnect();
  }
});
