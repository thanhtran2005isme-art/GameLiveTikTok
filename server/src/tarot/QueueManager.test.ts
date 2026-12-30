import assert from 'node:assert/strict';
import { test } from 'node:test';
import { QueueManager } from './QueueManager.js';
import type { TarotGiftInput, TarotRequestInput } from '../../../shared/tarot-types.js';

function createHarness() {
  let now = 1_000;
  const manager = new QueueManager({ now: () => now });
  return {
    manager,
    advance(milliseconds = 1) { now += milliseconds; },
  };
}

function request(eventId: string, userId = eventId, overrides: Partial<TarotRequestInput> = {}): TarotRequestInput {
  return {
    eventId,
    userId,
    displayName: overrides.displayName ?? userId,
    topic: overrides.topic ?? 'LOVE',
    question: overrides.question ?? 'Tình cảm của tôi thời gian tới thế nào?',
    ...overrides,
  };
}

function gift(eventId: string, userId: string, coinValue: number, overrides: Partial<TarotGiftInput> = {}): TarotGiftInput {
  return {
    eventId,
    userId,
    displayName: overrides.displayName ?? userId,
    giftName: overrides.giftName ?? 'Rose',
    coinValue,
    ...overrides,
  };
}

function serve(manager: QueueManager) {
  const ticket = manager.startNext();
  assert.ok(ticket, 'Expected a waiting ticket.');
  manager.completeActive();
  return ticket;
}

test('FREE requests are served in FIFO order when no paid requests exist', () => {
  const { manager } = createHarness();
  manager.addRequest(request('free-1'));
  manager.addRequest(request('free-2'));
  manager.addRequest(request('free-3'));

  assert.deepEqual([serve(manager)?.eventId, serve(manager)?.eventId, serve(manager)?.eventId], [
    'free-1', 'free-2', 'free-3',
  ]);
  assert.equal(manager.startNext(), null);
});

test('two paid readings are followed by one FREE reading when FREE is waiting', () => {
  const { manager } = createHarness();
  manager.addRequest(request('free-1'));
  manager.addRequest(request('free-2'));
  manager.applyGift(gift('gift-1', 'paid-1', 1, { topic: 'CAREER', question: 'Có nên đổi việc?' }));
  manager.applyGift(gift('gift-2', 'paid-2', 1, { topic: 'MONEY', question: 'Tài chính sắp tới?' }));
  manager.applyGift(gift('gift-3', 'paid-3', 1, { topic: 'SELF', question: 'Tôi cần thay đổi gì?' }));

  assert.deepEqual([serve(manager)?.userId, serve(manager)?.userId, serve(manager)?.userId], [
    'paid-1', 'paid-2', 'free-1',
  ]);
  assert.equal(manager.getSnapshot().freeQueue[0]?.eventId, 'free-2');
});

test('PREMIUM is ahead of PRIORITY and FIFO is preserved inside each paid tier', () => {
  const { manager } = createHarness();
  manager.applyGift(gift('priority-1', 'priority-1', 1, { topic: 'LOVE', question: 'Q1' }));
  manager.applyGift(gift('priority-2', 'priority-2', 2, { topic: 'LOVE', question: 'Q2' }));
  manager.applyGift(gift('premium-1', 'premium-1', 10, { topic: 'LOVE', question: 'Q3' }));
  manager.applyGift(gift('premium-2', 'premium-2', 20, { topic: 'LOVE', question: 'Q4' }));

  assert.deepEqual([
    serve(manager)?.eventId,
    serve(manager)?.eventId,
    serve(manager)?.eventId,
    serve(manager)?.eventId,
  ], ['premium-1', 'premium-2', 'priority-1', 'priority-2']);
});

test('a FREE request is served after two paid readings even when more paid tickets wait', () => {
  const { manager } = createHarness();
  manager.applyGift(gift('paid-1', 'paid-1', 1, { topic: 'LOVE', question: 'Q1' }));
  manager.applyGift(gift('paid-2', 'paid-2', 1, { topic: 'LOVE', question: 'Q2' }));
  manager.applyGift(gift('paid-3', 'paid-3', 10, { topic: 'LOVE', question: 'Q3' }));
  manager.addRequest(request('free-1'));

  assert.equal(serve(manager)?.eventId, 'paid-3');
  assert.equal(serve(manager)?.eventId, 'paid-1');
  assert.equal(serve(manager)?.eventId, 'free-1');
});

test('paid readings continue when the FREE queue is empty; a later FREE request is not starved', () => {
  const { manager } = createHarness();
  manager.applyGift(gift('paid-1', 'paid-1', 1, { topic: 'LOVE', question: 'Q1' }));
  manager.applyGift(gift('paid-2', 'paid-2', 1, { topic: 'LOVE', question: 'Q2' }));
  manager.applyGift(gift('paid-3', 'paid-3', 1, { topic: 'LOVE', question: 'Q3' }));

  assert.equal(serve(manager)?.eventId, 'paid-1');
  assert.equal(serve(manager)?.eventId, 'paid-2');
  assert.equal(serve(manager)?.eventId, 'paid-3');

  manager.addRequest(request('free-late'));
  manager.applyGift(gift('paid-4', 'paid-4', 1, { topic: 'LOVE', question: 'Q4' }));
  assert.equal(serve(manager)?.eventId, 'free-late');
});

test('FREE requests continue FIFO when the paid queue is empty', () => {
  const { manager } = createHarness();
  manager.addRequest(request('free-1'));
  manager.addRequest(request('free-2'));
  assert.equal(serve(manager)?.eventId, 'free-1');
  assert.equal(serve(manager)?.eventId, 'free-2');
  assert.equal(manager.getSnapshot().consecutivePaidReadings, 0);
});

test('a one-coin gift upgrades a waiting FREE ticket to PRIORITY with three cards', () => {
  const { manager } = createHarness();
  const queued = manager.addRequest(request('request-1', 'viewer-1'));
  assert.equal(queued.ticket?.tier, 'FREE');

  const result = manager.applyGift(gift('gift-1', 'viewer-1', 1));
  assert.equal(result.code, 'UPGRADED');
  assert.equal(result.ticket?.tier, 'PRIORITY');
  assert.equal(result.ticket?.giftCoins, 1);
  assert.equal(result.ticket?.cardCount, 3);
  assert.equal(result.ticket?.interpretationDepth, 'STANDARD');
  assert.equal(manager.getSnapshot().freeQueue.length, 0);
  assert.equal(manager.getSnapshot().paidQueue.length, 1);
});

test('a ten-coin gift upgrades a waiting request to PREMIUM with five detailed cards', () => {
  const { manager } = createHarness();
  manager.addRequest(request('request-1', 'viewer-1'));

  const result = manager.applyGift(gift('gift-10', 'viewer-1', 10));
  assert.equal(result.code, 'UPGRADED');
  assert.equal(result.ticket?.tier, 'PREMIUM');
  assert.equal(result.ticket?.cardCount, 5);
  assert.equal(result.ticket?.interpretationDepth, 'DETAILED');
});

test('multiple gifts accumulate on the oldest waiting request and can upgrade its tier', () => {
  const { manager } = createHarness();
  manager.addRequest(request('request-1', 'viewer-1'));
  manager.addRequest(request('request-2', 'viewer-1'));

  manager.applyGift(gift('gift-1', 'viewer-1', 1));
  const upgraded = manager.applyGift(gift('gift-2', 'viewer-1', 9));
  assert.equal(upgraded.ticket?.eventId, 'request-1');
  assert.equal(upgraded.ticket?.giftCoins, 10);
  assert.equal(upgraded.ticket?.tier, 'PREMIUM');
  assert.equal(upgraded.ticket?.cardCount, 5);

  const snapshot = manager.getSnapshot();
  assert.equal(snapshot.paidQueue.length, 1);
  assert.equal(snapshot.freeQueue.length, 1);
  assert.equal(snapshot.freeQueue[0]?.eventId, 'request-2');
});

test('gift before a request is held and applied to the viewer next request', () => {
  const { manager } = createHarness();
  const pending = manager.applyGift(gift('gift-before-request', 'viewer-1', 10));
  assert.equal(pending.code, 'GIFT_PENDING');
  assert.equal(manager.getPendingGiftCoins('viewer-1'), 10);
  assert.equal(manager.getSnapshot().waitingCount, 0);

  const requestResult = manager.addRequest(request('request-after-gift', 'viewer-1'));
  assert.equal(requestResult.ticket?.tier, 'PREMIUM');
  assert.equal(requestResult.ticket?.giftCoins, 10);
  assert.equal(requestResult.ticket?.cardCount, 5);
  assert.equal(manager.getPendingGiftCoins('viewer-1'), 0);
});

test('gift with explicit topic and question can create a paid ticket without a prior comment', () => {
  const { manager } = createHarness();
  const result = manager.applyGift(gift('gift-with-context', 'viewer-1', 10, {
    topic: 'CAREER',
    question: 'Có nên nhận công việc mới không?',
  }));
  assert.equal(result.code, 'CREATED_FROM_GIFT');
  assert.equal(result.ticket?.topic, 'CAREER');
  assert.equal(result.ticket?.question, 'Có nên nhận công việc mới không?');
  assert.equal(result.ticket?.tier, 'PREMIUM');
  assert.equal(result.ticket?.cardCount, 5);
});

test('a gift during an active reading never mutates the active ticket', () => {
  const { manager } = createHarness();
  manager.addRequest(request('active-request', 'viewer-1'));
  const active = manager.startNext();
  assert.equal(active?.tier, 'FREE');

  const giftResult = manager.applyGift(gift('during-reading-gift', 'viewer-1', 10));
  assert.equal(giftResult.code, 'GIFT_PENDING');
  assert.equal(manager.getActiveTicket()?.tier, 'FREE');
  assert.equal(manager.getActiveTicket()?.giftCoins, 0);

  const nextRequest = manager.addRequest(request('next-request', 'viewer-1'));
  assert.equal(nextRequest.ticket?.tier, 'PREMIUM');
  assert.equal(nextRequest.ticket?.cardCount, 5);
  assert.equal(manager.getActiveTicket()?.eventId, 'active-request');
});

test('multiple requests from the same viewer are allowed without a per-user quota', () => {
  const { manager } = createHarness();
  const first = manager.addRequest(request('request-1', 'same-viewer', { question: 'Question one' }));
  const second = manager.addRequest(request('request-2', 'same-viewer', { question: 'Question two' }));
  const third = manager.addRequest(request('request-3', 'same-viewer', { question: 'Question three' }));

  assert.equal(first.accepted, true);
  assert.equal(second.accepted, true);
  assert.equal(third.accepted, true);
  assert.equal(new Set([first.ticket?.id, second.ticket?.id, third.ticket?.id]).size, 3);
  assert.deepEqual(manager.getSnapshot().freeQueue.map((ticket) => ticket.question), [
    'Question one', 'Question two', 'Question three',
  ]);
});

test('the same viewer can register again after completing an earlier reading', () => {
  const { manager } = createHarness();
  manager.addRequest(request('request-1', 'same-viewer'));
  assert.equal(manager.startNext()?.userId, 'same-viewer');
  assert.equal(manager.completeActive()?.eventId, 'request-1');

  const second = manager.addRequest(request('request-2', 'same-viewer'));
  assert.equal(second.accepted, true);
  assert.equal(manager.startNext()?.eventId, 'request-2');
});

test('duplicate request and gift event IDs never create or upgrade a ticket twice', () => {
  const { manager } = createHarness();
  const first = manager.addRequest(request('same-event', 'viewer-1'));
  const duplicateRequest = manager.addRequest(request('same-event', 'viewer-1'));
  assert.equal(first.accepted, true);
  assert.equal(duplicateRequest.code, 'DUPLICATE_EVENT');
  assert.equal(manager.getSnapshot().waitingCount, 1);

  const giftFirst = manager.applyGift(gift('same-gift-event', 'viewer-1', 1));
  const giftDuplicate = manager.applyGift(gift('same-gift-event', 'viewer-1', 9));
  assert.equal(giftFirst.ticket?.giftCoins, 1);
  assert.equal(giftDuplicate.code, 'DUPLICATE_EVENT');
  assert.equal(manager.getSnapshot().paidQueue[0]?.giftCoins, 1);
});

test('a gift upgrades only the oldest waiting request from that viewer', () => {
  const { manager } = createHarness();
  manager.addRequest(request('request-1', 'viewer-1'));
  manager.addRequest(request('request-2', 'viewer-1'));

  const result = manager.applyGift(gift('gift-oldest', 'viewer-1', 1));
  assert.equal(result.ticket?.eventId, 'request-1');
  assert.equal(manager.getSnapshot().paidQueue[0]?.eventId, 'request-1');
  assert.equal(manager.getSnapshot().freeQueue[0]?.eventId, 'request-2');
});

test('invalid requests and gifts are rejected without mutating queues', () => {
  const { manager } = createHarness();
  const invalidRequest = manager.addRequest(request('bad-request', 'viewer-1', { topic: 'UNKNOWN' as TarotRequestInput['topic'] }));
  const invalidGift = manager.applyGift(gift('bad-gift', 'viewer-1', -1));

  assert.equal(invalidRequest.code, 'INVALID_REQUEST');
  assert.equal(invalidGift.code, 'INVALID_GIFT');
  assert.equal(manager.getSnapshot().waitingCount, 0);
});

test('a gift with only half of its topic/question context is rejected', () => {
  const { manager } = createHarness();
  const result = manager.applyGift(gift('partial-context', 'viewer-1', 1, { topic: 'LOVE' }));
  assert.equal(result.code, 'INVALID_GIFT');
  assert.equal(manager.getPendingGiftCoins('viewer-1'), 0);
});

test('only one reading can be active at a time and completing it releases the next ticket', () => {
  const { manager } = createHarness();
  manager.addRequest(request('request-1'));
  manager.addRequest(request('request-2'));

  assert.equal(manager.startNext()?.eventId, 'request-1');
  assert.equal(manager.startNext(), null);
  assert.equal(manager.completeActive()?.eventId, 'request-1');
  assert.equal(manager.startNext()?.eventId, 'request-2');
});

test('queue snapshots are defensive copies and cannot mutate internal ordering', () => {
  const { manager } = createHarness();
  manager.addRequest(request('request-1'));
  const snapshot = manager.getSnapshot();
  snapshot.freeQueue[0]!.question = 'tampered';
  assert.equal(manager.getSnapshot().freeQueue[0]?.question, 'Tình cảm của tôi thời gian tới thế nào?');
});


test('paid FIFO uses the time a ticket enters its paid tier, not its original FREE registration time', () => {
  const { manager } = createHarness();
  manager.addRequest(request('free-registered-first', 'viewer-a'));
  manager.addRequest(request('free-registered-second', 'viewer-b'));

  manager.applyGift(gift('gift-viewer-b-first', 'viewer-b', 1));
  manager.applyGift(gift('gift-viewer-a-second', 'viewer-a', 1));

  assert.deepEqual(manager.getSnapshot().paidQueue.map((ticket) => ticket.eventId), [
    'free-registered-second',
    'free-registered-first',
  ]);
});

test('gift thresholds are inclusive at 1, 9 and 10 coins', () => {
  const { manager } = createHarness();
  const one = manager.applyGift(gift('threshold-one', 'viewer-one', 1, { topic: 'LOVE', question: 'Q1' }));
  const nine = manager.applyGift(gift('threshold-nine', 'viewer-nine', 9, { topic: 'CAREER', question: 'Q2' }));
  const ten = manager.applyGift(gift('threshold-ten', 'viewer-ten', 10, { topic: 'MONEY', question: 'Q3' }));

  assert.equal(one.ticket?.tier, 'PRIORITY');
  assert.equal(one.ticket?.cardCount, 3);
  assert.equal(nine.ticket?.tier, 'PRIORITY');
  assert.equal(nine.ticket?.cardCount, 3);
  assert.equal(ten.ticket?.tier, 'PREMIUM');
  assert.equal(ten.ticket?.cardCount, 5);
  assert.equal(ten.ticket?.interpretationDepth, 'DETAILED');
});

test('gift repeat count is multiplied by coin value before tier classification', () => {
  const { manager } = createHarness();
  const result = manager.applyGift(gift('repeat-gift', 'viewer-repeat', 1, {
    repeatCount: 10,
    topic: 'CAREER',
    question: 'Có nên nhận lời mời công việc mới?',
  }));

  assert.equal(result.ticket?.giftCoins, 10);
  assert.equal(result.ticket?.tier, 'PREMIUM');
  assert.equal(result.ticket?.cardCount, 5);
});
