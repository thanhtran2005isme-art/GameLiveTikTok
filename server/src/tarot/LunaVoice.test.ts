import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LUNA_GREETING_LINES } from '../../../shared/luna-voice.js';
import { selectLunaScript } from './LunaVoice.js';
import { TarotSession } from './TarotSession.js';

const voiceUrl = (path: string) => new URL('/api/tarot/voice/' + path, 'http://localhost');

test('Lu Na serves fixed speech cues and reads only revealed, server-authorized spreads', () => {
  const session = new TarotSession();
  assert.deepEqual(selectLunaScript(voiceUrl('greeting'), session.getSnapshot())?.lines, LUNA_GREETING_LINES);
  assert.ok(selectLunaScript(voiceUrl('sample'), session.getSnapshot())?.lines.length);
  assert.equal(selectLunaScript(voiceUrl('invalid'), session.getSnapshot()), undefined);

  session.addComment({ eventId: 'test-voice', displayName: 'Người kiểm tra', topic: 'SELF',
    question: 'Mình nên quan sát điều gì?' });
  const reading = session.startNext().reading!;
  const url = voiceUrl('reading?id=' + encodeURIComponent(reading.id));
  const first = new URL(url);
  first.searchParams.set('part', '0');
  assert.equal(selectLunaScript(url, session.getSnapshot()), undefined);
  assert.equal(selectLunaScript(first, session.getSnapshot()), undefined);
  for (let i = 0; i < reading.cardCount - 1; i++) session.revealNextCard();
  assert.equal(selectLunaScript(url, session.getSnapshot()), undefined);
  session.revealNextCard();
  const spoken = selectLunaScript(url, session.getSnapshot());
  assert.ok(spoken);
  for (const card of reading.cards) assert.ok(spoken.lines.some(line => line.includes(card.nameVi)));
  assert.ok(spoken.lines.every(line => !line.includes(reading.question) && !line.includes(reading.displayName)));
  assert.deepEqual(selectLunaScript(first, session.getSnapshot())?.lines, spoken.lines.slice(0, 1));
  const invalid = new URL(url);
  invalid.searchParams.set('part', '-1');
  assert.equal(selectLunaScript(invalid, session.getSnapshot()), undefined);
  assert.deepEqual(selectLunaScript(url, session.getSnapshot()), spoken);
  session.finishActive();
  assert.deepEqual(selectLunaScript(url, session.getSnapshot()), spoken);
  assert.equal(selectLunaScript(voiceUrl('reading?id=other'), session.getSnapshot()), undefined);
});
