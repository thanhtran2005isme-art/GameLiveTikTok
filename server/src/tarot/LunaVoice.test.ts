import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LUNA_GREETING_LINES, lunaReadingParts } from '../../../shared/luna-voice.js';
import { selectLunaScript } from './LunaVoice.js';
import { ReadingEngine } from './ReadingEngine.js';
import { TarotDeck, getTarotCardById } from './TarotDeck.js';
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

test('Lu Na reads the oriented meaning and question interpretation in the same card cue', () => {
  const cards = ['three-of-swords', 'eight-of-cups', 'four-of-wands', 'eight-of-pentacles', 'the-sun']
    .map(id => getTarotCardById(id)!);
  for (const count of [3, 5]) {
    // Each pair selects the next card in order, then alternates its orientation.
    const randomValues = [0, 0, 0, 1, 0, 0, 0, 1, 0, 0].values();
    const deck = new TarotDeck({
      cards,
      randomInt: () => randomValues.next().value!,
    });
    const session = new TarotSession({ readingEngine: new ReadingEngine({ deck }) });
    const displayName = 'Khách thử Lu Na';
    session.addComment({ eventId: 'voice-cards', displayName, topic: 'CAREER', question: 'Có nên chuyển việc sắp tới không?' });
    if (count === 5) session.applyGift({ eventId: 'voice-premium', displayName, giftName: 'Mẫu', coinValue: 10 });

    const reading = session.startNext().reading!;
    assert.equal(reading.cardCount, count);
    for (let index = 0; index < count; index++) session.revealNextCard();
    const spoken = selectLunaScript(voiceUrl('reading?id=' + encodeURIComponent(reading.id)), session.getSnapshot())!;
    const parts = lunaReadingParts(reading);
    assert.deepEqual(parts.map(part => part.text), spoken.lines);
    const summaryStart = parts.findIndex(part => part.cardIndex === null);
    assert.ok(summaryStart > 0);
    assert.deepEqual([...new Set(parts.slice(0, summaryStart).map(part => part.cardIndex))],
      Array.from({ length: count }, (_, index) => index));
    assert.ok(parts.slice(summaryStart).every(part => part.cardIndex === null));
    const narration = spoken.lines.join(' ');
    let spokenPosition = -1;
    for (const [index, definition] of cards.slice(0, count).entries()) {
      const reversed = index % 2 === 1;
      const orientation = reversed ? 'REVERSED' : 'UPRIGHT';
      const card = reading.cards[index]!;
      assert.equal(card.cardId, definition.id);
      assert.equal(card.orientation, orientation);
      assert.equal(card.generalMeaning, definition.meanings[orientation]);
      assert.deepEqual(card.keywords, definition.keywords[orientation]);
      const spokenCard = `lá ${definition.nameVi}, ${reversed ? 'ngược' : 'xuôi'}. ${definition.meanings[orientation]} ${card.topicInterpretation}`;
      const cardParts = parts.filter(part => part.cardIndex === index);
      const cardNarration = cardParts.map(part => part.text).join(' ');
      assert.ok(cardNarration.includes(spokenCard), spokenCard);
      assert.deepEqual([...new Set(cardParts.map(part => part.section))], ['intro', 'meaning', 'interpretation']);
      assert.equal(cardParts.filter(part => part.section === 'meaning').map(part => part.text).join(' '), card.generalMeaning);
      assert.equal(cardParts.filter(part => part.section === 'interpretation').map(part => part.text).join(' '), card.topicInterpretation);
      const nextPosition = narration.indexOf(spokenCard);
      assert.ok(nextPosition > spokenPosition, spokenCard);
      spokenPosition = nextPosition;
    }
    assert.match(narration, /quyết định chuyển việc/);
    assert.ok(!narration.includes(reading.question));
  }
});


test('personalized greeting only reads current authorized nickname and question', () => {
  const session=new TarotSession();
  session.addComment({eventId:'auto-greet',displayName:'Ngọc Anh',topic:'LOVE',question:'Tình yêu sắp tới?'});
  const reading=session.startNext().reading!;
  const url=voiceUrl('greeting?id='+encodeURIComponent(reading.id));
  const script=selectLunaScript(url,session.getSnapshot())!;
  assert.ok(script.lines.some(line=>line.includes('Ngọc Anh')));
  assert.ok(script.lines.some(line=>line.includes('Tình yêu sắp tới?')));
  assert.equal(selectLunaScript(voiceUrl('greeting?id=wrong'),session.getSnapshot()),undefined);
  session.finishActive();
  assert.equal(selectLunaScript(url,session.getSnapshot()),undefined);
});
