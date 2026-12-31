import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { TikTokLiveConnection } from './TikTokAdapter.js';
import { TarotSession } from '../tarot/TarotSession.js';
import { TarotTikTokAdapter } from './TarotTikTokAdapter.js';

class FakeConnection implements TikTokLiveConnection {
  private readonly listeners = new Map<string, Array<(...args: unknown[]) => void>>();
  roomId = 'room-42';
  on(event: string, listener: (...args: unknown[]) => void): this {
    const values = this.listeners.get(event) ?? [];
    values.push(listener); this.listeners.set(event, values); return this;
  }
  emit(event: string, payload: unknown): void { for (const listener of this.listeners.get(event) ?? []) listener(payload); }
  async connect(): Promise<unknown> {
    this.emit('connected', { roomId: this.roomId });
    return { roomId: this.roomId, roomInfo: { stats: { user_count: 17 } } };
  }
  async disconnect(): Promise<void> { this.emit('disconnected', { code: 1000 }); }
}
const tick = () => new Promise<void>(resolve => setTimeout(resolve, 0));

test('connect accepts @username and publishes room id plus initial viewer count', async () => {
  const connection = new FakeConnection();
  const adapter = new TarotTikTokAdapter(() => connection);
  const result = await adapter.connect('https://www.tiktok.com/@tarot.host/live');
  assert.equal(result.accepted, true);
  assert.equal(result.snapshot.status.state, 'CONNECTED');
  assert.equal(result.snapshot.status.username, 'tarot.host');
  assert.equal(result.snapshot.status.roomId, 'room-42');
  assert.equal(result.snapshot.status.viewerCount, 17);
  await adapter.disconnect();
});

test('CHAT preserves platform user ID, nickname, handle and avatar without queueing it yet', async () => {
  const connection = new FakeConnection();
  const adapter = new TarotTikTokAdapter(() => connection);
  await adapter.connect('tarot.host');
  connection.emit('chat', {
    common: { msgId: 'chat-1', roomId: 'room-42' },
    user: {
      userId: '90071992547409931', uniqueId: 'ngoc_anh', nickname: 'Ngọc Anh',
      profilePictureUrl: 'https://p16-sign.tiktokcdn.com/avatar.webp',
    },
    comment: 'bói tình yêu: Người ấy có thật lòng không?',
  });
  const snapshot = adapter.getSnapshot();
  assert.equal(snapshot.recentEvents[0]?.kind, 'CHAT');
  assert.equal(snapshot.recentEvents[0]?.user?.id, '90071992547409931');
  assert.equal(snapshot.recentEvents[0]?.user?.nickname, 'Ngọc Anh');
  assert.equal(snapshot.recentEvents[0]?.user?.avatarUrl, 'https://p16-sign.tiktokcdn.com/avatar.webp');
  assert.equal(snapshot.recentViewers[0]?.comments, 1);
  assert.equal(snapshot.status.commentsReceived, 1);
  await adapter.disconnect();
});

test('ROOM_USER updates viewer count and MEMBER adds a viewer activity', async () => {
  const connection = new FakeConnection();
  const adapter = new TarotTikTokAdapter(() => connection);
  await adapter.connect('tarot.host');
  connection.emit('roomUser', { viewerCount: 321 });
  connection.emit('member', {
    common: { msgId: 'member-1', roomId: 'room-42' },
    user: { userId: 'viewer-7', uniqueId: 'viewer7', nickname: 'Viewer Seven' },
  });
  const snapshot = adapter.getSnapshot();
  assert.equal(snapshot.status.viewerCount, 321);
  assert.equal(snapshot.status.membersJoined, 1);
  assert.equal(snapshot.recentViewers[0]?.id, 'viewer-7');
  assert.equal(snapshot.recentEvents[0]?.kind, 'MEMBER');
  await adapter.disconnect();
});

test('gift streak counts only the final combo packet and deduplicates group id', async () => {
  const connection = new FakeConnection();
  const adapter = new TarotTikTokAdapter(() => connection);
  await adapter.connect('tarot.host');
  const gift = {
    common: { msgId: 'gift-message-1', roomId: 'room-42' },
    groupId: 'gift-streak-9',
    giftId: 5655,
    giftDetails: { giftType: 1, giftName: 'Rose', diamondCount: 1 },
    repeatCount: 5,
    repeatEnd: 0,
    user: { userId: 'viewer-9', uniqueId: 'viewer9', nickname: 'Viewer Nine' },
  };
  connection.emit('gift', gift);
  assert.equal(adapter.getSnapshot().status.giftsReceived, 0);
  connection.emit('gift', { ...gift, repeatEnd: 1 });
  const snapshot = adapter.getSnapshot();
  assert.equal(snapshot.status.giftsReceived, 1);
  assert.equal(snapshot.recentEvents[0]?.gift?.totalDiamonds, 5);
  assert.equal(snapshot.recentEvents[0]?.gift?.repeatCount, 5);
  connection.emit('gift', { ...gift, msgId: 'gift-message-2', repeatEnd: 1 });
  assert.equal(adapter.getSnapshot().status.duplicateEvents, 1);
  await adapter.disconnect();
});

test('manual disconnect suppresses reconnect and stale events', async () => {
  const connection = new FakeConnection();
  const adapter = new TarotTikTokAdapter(() => connection, undefined, { baseReconnectDelayMs: 1 });
  await adapter.connect('tarot.host');
  await adapter.disconnect();
  connection.emit('chat', { common: { msgId: 'late' }, user: { userId: 'late-user' }, comment: 'late comment' });
  await tick();
  assert.equal(adapter.getSnapshot().status.state, 'DISCONNECTED');
  assert.equal(adapter.getSnapshot().recentEvents.length, 0);
});

test('P4.2 uses stable platform IDs, rejects missing or unsafe IDs, throttles spam and deduplicates after reconnect', async () => {
  let now = 1000;
  const connection = new FakeConnection();
  const session = new TarotSession();
  const adapter = new TarotTikTokAdapter(() => connection, undefined, { now: () => now, onCommentRequest: input => session.addLiveComment(input) });
  await adapter.connect('tarot.host');
  function send(msgId: unknown, userId: unknown, comment: string, nickname = 'Same name') {
    connection.emit('chat', { common: { msgId, roomId: 'room-42' }, user: { userId, nickname, uniqueId: 'same_handle' }, comment });
    return adapter.getSnapshot().recentEvents[0]?.commentOutcome?.status;
  }
  try {
    assert.equal(send('c1', '90071992547409931', 'bói tình yêu: A?'), 'QUEUED');
    assert.equal(send('c2', '90071992547409932', 'boi su nghiep: B?'), 'QUEUED');
    assert.equal(send('c3', '90071992547409931', 'MONEY | C?'), 'COOLDOWN');
    assert.equal(send('c4', '90071992547409931', 'hello mọi người'), 'IGNORED');
    assert.equal(send('c5', undefined, 'LOVE | D?'), 'REJECTED');
    assert.equal(send('c6', 90071992547409932, 'LOVE | E?'), 'REJECTED');
    assert.equal(send(undefined, '123', 'LOVE | F?'), 'REJECTED');
    assert.equal(send('c7', '123', 'bói tình yêu:'), 'INVALID');
    now += 5000;
    assert.equal(send('c8', '90071992547409931', 'MONEY | C?', 'New nickname'), 'QUEUED');
    assert.deepEqual(session.getSnapshot().queue.freeQueue.map(t => [t.userId,t.topic]), [
      ['tiktok:90071992547409931','LOVE'], ['tiktok:90071992547409932','CAREER'], ['tiktok:90071992547409931','MONEY'],
    ]);
    send('c8', '90071992547409931', 'MONEY | C?');
    assert.equal(adapter.getSnapshot().status.duplicateEvents, 1);
    assert.equal(session.getSnapshot().queue.waitingCount, 3);
    now += 130000;
    assert.equal(send('c1', '90071992547409931', 'bói tình yêu: A?'), 'DUPLICATE');
    assert.equal(session.getSnapshot().queue.waitingCount, 3);
  } finally { await adapter.disconnect(); }
});
