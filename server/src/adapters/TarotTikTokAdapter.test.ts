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
    user: { userId: '90071992547409939', uniqueId: 'viewer9', nickname: 'Viewer Nine' },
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


function liveGiftFixture() {
  let now = 1000;
  const connection = new FakeConnection();
  const session = new TarotSession();
  const adapter = new TarotTikTokAdapter(() => connection, undefined, {
    now: () => now, onCommentRequest: input => session.addLiveComment(input), onGiftRequest: input => session.applyLiveGift(input),
  });
  let sequence = 0;
  const chat = (id: string, question = 'LOVE | Câu hỏi?') => {
    connection.emit('chat', { common: { msgId: 'c' + ++sequence, roomId: 'room-42' }, user: { id, nickname: 'Same Name' }, content: question });
  };
  const gift = (id: unknown, patch: Record<string, unknown> = {}) => {
    const seq = ++sequence;
    connection.emit('gift', {
      common: { msgId: 'g' + seq, roomId: 'room-42' }, groupId: 'group' + seq,
      giftId: 5655, giftDetails: { giftType: 1, giftName: 'Rose', diamondCount: 1 },
      repeatCount: 1, repeatEnd: true, user: { id, nickname: 'Same Name' }, ...patch,
    });
    return adapter.getSnapshot().recentEvents[0]?.giftOutcome;
  };
  return { adapter, connection, session, chat, gift, advance: (ms: number) => { now += ms; } };
}

test('P4.3 real gift upgrades only oldest waiting ticket, independent of nickname; 1, 9 and 10 boundaries', async () => {
  const x = liveGiftFixture();
  await x.adapter.connect('tarot.host');
  try {
    x.chat('123'); x.chat('456'); x.advance(5000); x.chat('123','CAREER | Câu thứ hai?');
    assert.equal(x.gift('123')?.tier, 'PRIORITY');
    assert.equal(x.gift('123', { repeatCount: 8 })?.giftCoins, 9);
    assert.equal(x.gift('123')?.tier, 'PREMIUM');
    const q = x.session.getSnapshot().queue;
    assert.equal(q.paidQueue[0]?.giftCoins, 10);
    assert.equal(q.paidQueue[0]?.cardCount, 5);
    assert.equal(q.paidQueue[0]?.topic, 'LOVE');
    assert.deepEqual(q.freeQueue.map(t => t.userId), ['tiktok:456','tiktok:123']);
  } finally { await x.adapter.disconnect(); }
});

test('P4.3 gift before comment and during active reading becomes pending, never changes drawn cards', async () => {
  const x = liveGiftFixture();
  await x.adapter.connect('tarot.host');
  try {
    assert.equal(x.gift('123', { repeatCount: 10 })?.status, 'PENDING');
    assert.equal(x.session.getSnapshot().queue.waitingCount, 0);
    x.chat('123');
    assert.equal(x.session.getSnapshot().queue.paidQueue[0]?.tier, 'PREMIUM');
    x.session.startNext();
    const reading = x.session.getSnapshot().activeReading;
    assert.equal(x.gift('123')?.status, 'PENDING');
    assert.deepEqual(x.session.getSnapshot().activeReading, reading);
    x.advance(5000); x.chat('123');
    assert.equal(x.session.getSnapshot().queue.paidQueue[0]?.giftCoins, 1);
    assert.equal(x.session.getSnapshot().queue.paidQueue[0]?.tier, 'PRIORITY');
  } finally { await x.adapter.disconnect(); }
});

test('P4.3 streaks are credited once even after TTL and reconnect; distinct non-streak messages count independently', async () => {
  const x = liveGiftFixture();
  await x.adapter.connect('tarot.host');
  try {
    x.chat('123');
    x.gift('123',{groupId:'combo1',repeatCount:1,repeatEnd:false});
    x.gift('123',{groupId:'combo1',repeatCount:5,repeatEnd:false});
    assert.equal(x.session.getSnapshot().queue.freeQueue[0]?.giftCoins,0);
    x.gift('123',{groupId:'combo1',repeatCount:5});
    x.gift('123',{groupId:'combo1',repeatCount:5});
    assert.equal(x.session.getSnapshot().queue.paidQueue[0]?.giftCoins,5);
    x.advance(130000);
    assert.equal(x.gift('123',{groupId:'combo1',repeatCount:5})?.status,'DUPLICATE');
    assert.equal(new Set(x.adapter.getSnapshot().recentEvents.map(e => e.id)).size, x.adapter.getSnapshot().recentEvents.length);
    await x.adapter.disconnect(); await x.adapter.connect('tarot.host');
    assert.equal(x.gift('123',{groupId:'combo1',repeatCount:5})?.status,'DUPLICATE');
    x.gift('123',{groupId:'0',giftDetails:{giftType:2,diamondCount:1}});
    x.gift('123',{groupId:'0',giftDetails:{giftType:2,diamondCount:1}});
    assert.equal(x.session.getSnapshot().queue.paidQueue[0]?.giftCoins,7);
    x.gift('123',{groupId:'combo2',repeatCount:3});
    assert.equal(x.session.getSnapshot().queue.paidQueue[0]?.tier,'PREMIUM');
  } finally { await x.adapter.disconnect(); }
});

test('P4.3 rejects malformed gift amounts, missing stable identity, unknown type and missing combo ID', async () => {
  const x = liveGiftFixture();
  await x.adapter.connect('tarot.host');
  try {
    x.chat('123');
    for (const patch of [
      {giftDetails:{giftType:1}}, {giftDetails:{giftType:1,diamondCount:0}},
      {giftDetails:{giftType:1,diamondCount:-1}}, {giftDetails:{giftType:1,diamondCount:1.5}},
      {giftDetails:{diamondCount:1}}, {repeatCount:0}, {repeatCount:undefined}, {repeatCount:100001},
      {groupId:'0'}, {giftId:undefined},
      {giftDetails:{giftType:1,diamondCount:Number.MAX_SAFE_INTEGER},repeatCount:2},
    ]) assert.equal(x.gift('123',patch)?.status,'REJECTED');
    assert.equal(x.gift(undefined)?.status,'REJECTED');
    assert.equal(x.gift(90071992547409932)?.status,'REJECTED');
    assert.equal(x.session.getSnapshot().queue.freeQueue[0]?.giftCoins,0);
    x.gift('123',{groupId:'repair',giftDetails:{giftType:1}});
    assert.equal(x.gift('123',{groupId:'repair'})?.status,'UPGRADED');
    assert.equal(x.session.getSnapshot().queue.paidQueue[0]?.giftCoins,1);
  } finally { await x.adapter.disconnect(); }
});

test('P4.3 real gifts preserve two paid then one free fairness', async () => {
  const x = liveGiftFixture();
  await x.adapter.connect('tarot.host');
  try {
    for (const id of ['123','456','789','999']) x.chat(id);
    x.gift('123',{repeatCount:1}); x.gift('456',{repeatCount:10}); x.gift('789',{repeatCount:10});
    const order = [];
    for(let i=0;i<4;i++){
      const result = x.session.startNext();
      order.push(result.ticket?.userId);
      x.session.finishActive();
    }
    assert.deepEqual(order,['tiktok:456','tiktok:789','tiktok:999','tiktok:123']);
  } finally { await x.adapter.disconnect(); }
});


test('P4.3 accepts legacy gift payload and rejects non-streak without message ID', async () => {
  const x = liveGiftFixture();
  await x.adapter.connect('tarot.host');
  try {
    x.chat('123');
    const legacy = { giftDetails: undefined, gift: { id: '5655', type: 2, name: 'Rose', diamond_count: '5' }, giftId: undefined, repeatCount: undefined, combo_count: '2', groupId: '0' };
    assert.equal(x.gift('123',{...legacy,common:{roomId:'room-42'}})?.status,'REJECTED');
    assert.equal(x.gift('123',legacy)?.tier,'PREMIUM');
    assert.equal(x.session.getSnapshot().queue.paidQueue[0]?.giftCoins,10);
  } finally { await x.adapter.disconnect(); }
});

test('realtime feeds keep chat and gifts visible through join bursts; combo metrics count items not packets', async () => {
  let now = 1000;
  const connection = new FakeConnection();
  const adapter = new TarotTikTokAdapter(() => connection, undefined, { now: () => now });
  await adapter.connect('tarot.host');
  try {
    connection.emit('chat', { common: { msgId: 'chat-a' }, user: { id: '123' }, content: 'hello' });
    const gift = { common: { msgId: 'gift-a' }, groupId: 'combo-a', giftId: 5655, giftDetails: { giftType: 1, diamondCount: 1 }, repeatCount: 3, user: { id: '123' } };
    connection.emit('gift', { ...gift, repeatEnd: false });
    assert.equal(adapter.getSnapshot().status.giftItemsReceived, 0);
    connection.emit('gift', { ...gift, repeatEnd: true });
    connection.emit('gift', { ...gift, repeatEnd: true });
    for (let i=0;i<100;i++) connection.emit('member', { common: { msgId: 'join-'+i }, user: { id: String(1000+i) } });
    now += 5000;
    connection.emit('roomUser', { viewerCount: 14 });
    const s = adapter.getSnapshot();
    assert.equal(s.status.viewerCount,14);
    assert.equal(s.status.viewerCountSource,'ROOM_USER');
    assert.equal(s.status.viewerUpdatedAt,6000);
    assert.equal(s.status.giftsReceived,1);
    assert.equal(s.status.giftItemsReceived,3);
    assert.equal(s.status.giftDiamondsReceived,3);
    assert.equal(s.recentChats[0]?.text,'hello');
    assert.equal(s.recentGifts[0]?.gift?.repeatCount,3);
    assert.equal(s.recentEvents.length,80);
    assert.equal(s.status.membersJoined,100);
  } finally { await adapter.disconnect(); }
});

test('initial room info never overwrites a newer push during connect', async () => {
  class PushFirst extends FakeConnection {
    async connect() { this.emit('roomUser', { viewerCount: 14 }); return super.connect(); }
  }
  const adapter = new TarotTikTokAdapter(() => new PushFirst());
  try {
    const result = await adapter.connect('tarot.host');
    assert.equal(result.snapshot.status.viewerCount,14);
    assert.equal(result.snapshot.status.viewerCountSource,'ROOM_USER');
  } finally { await adapter.disconnect(); }
});

test('viewer fallback refreshes stale initial count without pretending it is a websocket event', async () => {
  let now = 1000, calls = 0;
  class PollConnection extends FakeConnection {
    async fetchRoomInfo(roomId?: string) {
      assert.equal(roomId, 'room-42'); calls++;
      return { data: { id_str: 'room-42', stats: { user_count: '22', total_user: 5000 } } };
    }
  }
  const connection = new PollConnection();
  const adapter = new TarotTikTokAdapter(() => connection, undefined, { now: () => now });
  await adapter.connect('tarot.host');
  try {
    await adapter.refreshViewerCount(); assert.equal(calls, 0);
    now += 20000;
    await adapter.refreshViewerCount();
    const s = adapter.getSnapshot().status;
    assert.equal(s.viewerCount, 22); assert.equal(s.viewerCountSource, 'ROOM_INFO');
    assert.equal(s.viewerUpdatedAt, now); assert.equal(s.lastEventAt, null);
    assert.equal(s.eventsReceived, 0); assert.equal(calls, 1);
    await adapter.refreshViewerCount(); assert.equal(calls, 1);
    now += 10000; connection.emit('roomUser', { viewerCount: 23 });
    now += 10000; await adapter.refreshViewerCount(); assert.equal(calls, 1);
  } finally { await adapter.disconnect(); }
});

test('viewer fallback ignores response after fresh push, disconnect and missing data; retries with backoff', async () => {
  let now = 1000, calls = 0;
  let resolvePoll: (value: unknown) => void = () => {};
  class PollConnection extends FakeConnection {
    fetchRoomInfo(): Promise<unknown> {
      calls++; return new Promise(resolve => { resolvePoll = resolve; });
    }
  }
  const connection = new PollConnection();
  const adapter = new TarotTikTokAdapter(() => connection, undefined, { now: () => now });
  await adapter.connect('tarot.host');
  try {
    now += 20000;
    const first = adapter.refreshViewerCount();
    await adapter.refreshViewerCount(); assert.equal(calls, 1);
    connection.emit('roomUser', { viewerCount: 25 });
    resolvePoll({ data: { user_count: 19 } }); await first;
    assert.equal(adapter.getSnapshot().status.viewerCount, 25);
    now += 20000;
    const missing = adapter.refreshViewerCount();
    resolvePoll({ data: { stats: { total_user: 10000 } } }); await missing;
    assert.equal(adapter.getSnapshot().status.viewerCount, 25);
    assert.ok(adapter.getSnapshot().status.viewerRefreshError);
    now += 20000; await adapter.refreshViewerCount(); assert.equal(calls, 2);
    now += 20000;
    const last = adapter.refreshViewerCount();
    assert.equal(calls, 3);
    await adapter.disconnect();
    resolvePoll({ data: { user_count: 99 } }); await last;
    assert.equal(adapter.getSnapshot().status.viewerCount, 25);
    await adapter.refreshViewerCount(); assert.equal(calls, 3);
  } finally { await adapter.disconnect(); }
});

test('natural live request keeps platform identity and strips profile prefix before queueing',async()=>{
 const x=liveGiftFixture(); await x.adapter.connect('tarot.host');
 try{
  x.chat('123','Nguyễn Văn A 12/3/2014 chuyện hc tập sắp tới ạ');
  const ticket=x.session.getSnapshot().queue.freeQueue[0];
  assert.equal(ticket?.topic,'STUDY');
  assert.equal(ticket?.userId,'tiktok:123');
  assert.equal(ticket?.question,'chuyện hc tập sắp tới ạ');
  assert.equal(x.gift('123',{repeatCount:10})?.tier,'PREMIUM');
  assert.equal(x.session.getSnapshot().queue.paidQueue[0]?.topic,'STUDY');
 }finally{await x.adapter.disconnect();}
});

test('natural relationship slang queues once per live event using platform identity',async()=>{
 const x=liveGiftFixture();await x.adapter.connect('tarot.host');
 try{
  x.chat('123','Nguyễn Văn A 5/10/2011 Võ Văn B 15/10/2011 mqh này quen có chtay nhau k ạ');
  const ticket=x.session.getSnapshot().queue.freeQueue[0];
  assert.equal(ticket?.topic,'LOVE');
  assert.equal(ticket?.question,'mqh này quen có chtay nhau k ạ');
  assert.equal(ticket?.userId,'tiktok:123');
  assert.equal(x.gift('123',{repeatCount:10})?.tier,'PREMIUM');
 }finally{await x.adapter.disconnect();}
});
