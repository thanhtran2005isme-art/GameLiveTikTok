import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GameEngine } from './GameEngine.js';

test('GameEngine serializes commands and rejects duplicate event IDs', async () => {
  const engine = new GameEngine();
  const join = await engine.submitCommand({
    eventId: 'join-event-1',
    userId: 'user-1',
    displayName: 'Thanh',
    action: 'JOIN',
  });
  assert.equal(join.accepted, true);

  const duplicate = await engine.submitCommand({
    eventId: 'join-event-1',
    userId: 'user-1',
    displayName: 'Thanh',
    action: 'JOIN',
  });
  assert.equal(duplicate.code, 'DUPLICATE_EVENT');
  assert.equal(engine.getSnapshot().players.length, 1);
});

test('GameEngine applies a global event rate limit', async () => {
  const engine = new GameEngine(() => undefined, { maxEventsPerSecond: 1 });
  const first = await engine.submitCommand({
    eventId: 'e1', userId: 'u1', displayName: 'One', action: 'JOIN',
  });
  const second = await engine.submitCommand({
    eventId: 'e2', userId: 'u2', displayName: 'Two', action: 'JOIN',
  });
  assert.equal(first.accepted, true);
  assert.equal(second.code, 'RATE_LIMITED');
});
