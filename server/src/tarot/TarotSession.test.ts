import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { TarotTopic } from '../../../shared/tarot-types.js';
import { QueueManager } from './QueueManager.js';
import { ReadingEngine } from './ReadingEngine.js';
import { TarotDeck } from './TarotDeck.js';
import { TarotSession } from './TarotSession.js';

function createSession() {
  let now = 1_000;
  const queue = new QueueManager({ now: () => now++ });
  const readingEngine = new ReadingEngine({ deck: new TarotDeck({ randomInt: () => 0 }), now: () => now++ });
  return new TarotSession({ queueManager: queue, readingEngine });
}
function comment(eventId: string, displayName: string, topic: TarotTopic = 'LOVE', question = 'Tôi nên chú ý điều gì?') {
  return { eventId, displayName, topic, question };
}
function gift(eventId: string, displayName: string, coinValue: number, repeatCount = 1) {
  return { eventId, displayName, giftName: 'Quà giả lập ' + coinValue + ' xu', coinValue, repeatCount };
}

test('comment creates FREE ticket and nickname maps to stable simulation identity', () => {
  const session = createSession();
  const first = session.addComment(comment('comment-1', 'Nguyễn An'));
  const second = session.addComment(comment('comment-2', 'Nguyễn An'));
  assert.equal(first.accepted, true);
  assert.equal(first.ticket?.tier, 'FREE');
  assert.equal(first.ticket?.userId, second.ticket?.userId);
  assert.equal(session.getSnapshot().queue.freeQueue.length, 2);
});

test('1 and 5 coin gifts upgrade to PRIORITY while 10 coins upgrades to PREMIUM', () => {
  const session = createSession();
  session.addComment(comment('free-1', 'Viewer One'));
  assert.equal(session.applyGift(gift('gift-1', 'Viewer One', 1)).ticket?.tier, 'PRIORITY');
  session.addComment(comment('free-2', 'Viewer Two'));
  assert.equal(session.applyGift(gift('gift-5', 'Viewer Two', 5)).ticket?.tier, 'PRIORITY');
  session.addComment(comment('free-3', 'Viewer Three'));
  const premium = session.applyGift(gift('gift-10', 'Viewer Three', 10));
  assert.equal(premium.ticket?.tier, 'PREMIUM');
  assert.equal(premium.ticket?.cardCount, 5);
  assert.equal(session.getSnapshot().queue.paidQueue[0]?.tier, 'PREMIUM');
});

test('gift without a waiting ticket is credited to the next comment', () => {
  const session = createSession();
  assert.equal(session.applyGift(gift('gift-pending', 'Viewer Credit', 5)).code, 'GIFT_PENDING');
  assert.equal(session.getSnapshot().queue.pendingGiftUsers, 1);
  const registered = session.addComment(comment('comment-after-gift', 'Viewer Credit', 'CAREER'));
  assert.equal(registered.ticket?.tier, 'PRIORITY');
  assert.equal(registered.ticket?.giftCoins, 5);
  assert.equal(session.getSnapshot().queue.pendingGiftUsers, 0);
});

test('repeat gifts accumulate coin value on the oldest waiting request', () => {
  const session = createSession();
  session.addComment(comment('repeat-comment', 'Viewer Repeat'));
  session.applyGift(gift('repeat-1', 'Viewer Repeat', 1, 5));
  const result = session.applyGift(gift('repeat-2', 'Viewer Repeat', 1, 5));
  assert.equal(result.ticket?.giftCoins, 10);
  assert.equal(result.ticket?.tier, 'PREMIUM');
  assert.equal(result.ticket?.cardCount, 5);
});

test('start next creates a three-card reading and reveals one card at a time', () => {
  const session = createSession();
  session.addComment(comment('free-reader', 'Free Reader'));
  const started = session.startNext();
  assert.equal(started.accepted, true);
  assert.equal(started.code, 'READING_STARTED');
  assert.equal(started.reading?.cardCount, 3);
  assert.equal(session.getSnapshot().revealedCardCount, 0);
  assert.equal(session.revealNextCard().code, 'CARD_REVEALED');
  assert.equal(session.getSnapshot().revealedCardCount, 1);
  assert.equal(session.revealNextCard().code, 'CARD_REVEALED');
  assert.equal(session.revealNextCard().code, 'CARD_REVEALED');
  assert.equal(session.revealNextCard().code, 'ALL_CARDS_REVEALED');
});

test('PREMIUM starts a five-card reading with detailed interpretation', () => {
  const session = createSession();
  session.addComment(comment('premium-reader', 'Premium Reader'));
  session.applyGift(gift('premium-gift', 'Premium Reader', 10));
  const started = session.startNext();
  assert.equal(started.reading?.tier, 'PREMIUM');
  assert.equal(started.reading?.cardCount, 5);
  assert.equal(started.reading?.interpretationDepth, 'DETAILED');
});

test('gift during active reading never mutates the current cards', () => {
  const session = createSession();
  session.addComment(comment('active-reader', 'Active Reader'));
  session.startNext();
  const before = session.getSnapshot();
  assert.equal(session.applyGift(gift('gift-while-active', 'Active Reader', 10)).code, 'GIFT_PENDING');
  const after = session.getSnapshot();
  assert.deepEqual(after.activeReading?.cards, before.activeReading?.cards);
  assert.equal(after.activeReading?.tier, 'FREE');
  session.finishActive();
  assert.equal(session.addComment(comment('active-next', 'Active Reader', 'SELF')).ticket?.tier, 'PREMIUM');
});

test('same viewer can submit unlimited distinct requests and finish successive readings', () => {
  const session = createSession();
  for (let i = 0; i < 5; i += 1) {
    assert.equal(session.addComment(comment('repeat-user-' + i, 'Repeat Viewer', 'SELF', 'Câu hỏi số ' + i)).accepted, true);
  }
  assert.equal(session.getSnapshot().queue.waitingCount, 5);
  session.startNext();
  session.finishActive();
  assert.equal(session.getSnapshot().completedCount, 1);
  assert.equal(session.getSnapshot().queue.waitingCount, 4);
});

test('duplicate event IDs are rejected and snapshots are defensive copies', () => {
  const session = createSession();
  session.addComment(comment('duplicate-comment', 'Viewer'));
  assert.equal(session.addComment(comment('duplicate-comment', 'Viewer')).code, 'DUPLICATE_EVENT');
  const snapshot = session.getSnapshot();
  snapshot.queue.freeQueue[0]!.displayName = 'Mutated';
  assert.equal(session.getSnapshot().queue.freeQueue[0]?.displayName, 'Viewer');
});

test('empty queue and invalid admin transitions return safe results', () => {
  const session = createSession();
  assert.equal(session.startNext().code, 'EMPTY_QUEUE');
  assert.equal(session.revealNextCard().code, 'NO_ACTIVE_READING');
  assert.equal(session.finishActive().code, 'NO_ACTIVE_READING');
});
