import { test } from 'node:test';
import assert from 'node:assert/strict';
import { estimateKaraokeWords, karaokeTokens, karaokeWordAt } from '../../../shared/luna-karaoke.js';

test('Vietnamese karaoke preserves exactly all punctuation, diacritics and spaces', () => {
  const text = 'Về tình yêu,  con có thể hy vọng! — 2027';
  const tokens = karaokeTokens(text);
  assert.equal(tokens.map(t => t.text).join(''), text);
  assert.deepEqual(tokens.filter(t => t.wordIndex !== null).map(t=>t.wordIndex), [0,1,2,3,4,5,6,7,8]);
  assert.equal(tokens.find(t=>t.text==='—')?.wordIndex,null);
});

test('word intervals follow audio clock, remain contiguous and stop at clip end', () => {
  const audio = new Float32Array(4000).fill(.1);
  const words = estimateKaraokeWords('Chào con nhé',audio,1000,1,4);
  assert.equal(words.length,3);
  assert.equal(words[0]?.start,1);
  assert.equal(words[2]?.end,4);
  assert.equal(words[0]?.end,words[1]?.start);
  assert.equal(karaokeWordAt(words,.99),-1);
  assert.equal(karaokeWordAt(words,1),0);
  assert.equal(karaokeWordAt(words,words[1]!.start),1);
  assert.equal(karaokeWordAt(words,3.99),2);
  assert.equal(karaokeWordAt(words,4),-1);
});

test('quiet passage shifts estimated boundary; all-silent and punctuation-only inputs are safe', () => {
  const audio = new Float32Array(3000).fill(.1);
  audio.fill(0,0,1000);
  const words = estimateKaraokeWords('một hai',audio,1000,0,3);
  assert.ok(words[0]!.end > 1.5);
  const silence = estimateKaraokeWords('một hai',new Float32Array(1000),1000,0,1);
  assert.equal(silence[0]?.end,.5);
  assert.deepEqual(estimateKaraokeWords('... —',audio,1000,0,1),[]);
  assert.deepEqual(estimateKaraokeWords('hello',audio,1000,2,1),[]);
});
