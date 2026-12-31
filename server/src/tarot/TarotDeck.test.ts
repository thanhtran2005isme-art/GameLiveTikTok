import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { RWS_MEANINGS } from './RiderWaiteSmith.js';
import { TAROT_DECK, TarotDeck, getTarotCardById } from './TarotDeck.js';

test('catalogue contains all 78 cards: 22 Major and 56 Minor Arcana',()=>{
 assert.equal(TAROT_DECK.length,78);
 assert.equal(new Set(TAROT_DECK.map(card=>card.id)).size,78);
 assert.equal(new Set(TAROT_DECK.map(card=>card.imagePath)).size,78);
 assert.equal(TAROT_DECK.filter(card=>card.arcana==='MAJOR').length,22);
 assert.equal(TAROT_DECK.filter(card=>card.arcana==='MINOR').length,56);
 for(const card of TAROT_DECK){
  assert.ok(card.nameEn);assert.ok(card.nameVi);
  assert.ok(card.keywords.UPRIGHT.length>=3);assert.ok(card.keywords.REVERSED.length>=3);
  assert.ok(card.meanings.UPRIGHT.length>20);assert.ok(card.meanings.REVERSED.length>20);
  assert.equal(card.imagePath, '/assets/tarot/cards/' + card.id + '.webp');
 }
});

test('all 78 cards have distinct Vietnamese readings and keywords for both orientations', () => {
  assert.deepEqual(Object.keys(RWS_MEANINGS).sort(), TAROT_DECK.map(card => card.id).sort());
  const readings = new Set<string>();
  for (const card of TAROT_DECK) {
    for (const orientation of ['UPRIGHT', 'REVERSED'] as const) {
      const meaning = card.meanings[orientation];
      const keywords = card.keywords[orientation];
      assert.equal(readings.has(meaning), false, card.id + ' ' + orientation);
      assert.equal(new Set(keywords).size, keywords.length);
      assert.ok(keywords.every(keyword => keyword.length > 0 && keyword === keyword.trim()));
      readings.add(meaning);
    }
  }
  assert.equal(readings.size, 156);
});

test('Rider–Waite–Smith reference cards retain their own meanings, including favorable reversals', () => {
  const examples = [
    ['three-of-swords', /chia ly/, /rối bời/],
    ['three-of-cups', /kết thúc thuận lợi/, /hưởng thụ/],
    ['eight-of-cups', /rời đi/, /ăn mừng/],
    ['eight-of-pentacles', /trau dồi qua thực hành/, /mánh khóe/],
    ['four-of-wands', /hòa thuận/, /thịnh vượng/],
    ['the-sun', /mãn nguyện/, /mức nhẹ hơn/],
  ] as const;
  for (const [id, upright, reversed] of examples) {
    const card = getTarotCardById(id)!;
    assert.match(card.meanings.UPRIGHT, upright, id);
    assert.match(card.meanings.REVERSED, reversed, id);
  }
});

test('every catalogue card has a local classic WebP face',async()=>{
 for(const card of TAROT_DECK){
  const image=await readFile(new URL('../../../public'+card.imagePath,import.meta.url));
  assert.equal(image.toString('ascii', 0, 4), 'RIFF', card.id);
  assert.equal(image.toString('ascii', 8, 12), 'WEBP', card.id);
  assert.equal(image.readUInt32LE(4) + 8, image.length, card.id);
 }
});

test('minor arcana contains 14 cards in each of the four suits',()=>{
 for(const suit of ['WANDS','CUPS','SWORDS','PENTACLES'])assert.equal(TAROT_DECK.filter(card=>card.suit===suit).length,14);
});

test('drawing three or five cards never repeats a card',()=>{
 const deck=new TarotDeck({randomInt:()=>0});
 for(const count of [3,5]){
  const draws=deck.draw(count);assert.equal(draws.length,count);
  assert.equal(new Set(draws.map(draw=>draw.card.id)).size,count);
  assert.ok(draws.every(draw=>['UPRIGHT','REVERSED'].includes(draw.orientation)));
 }
});

test('drawing the full deck returns every card exactly once',()=>{
 const draws=new TarotDeck({randomInt:max=>max-1}).draw(78);
 assert.equal(draws.length,78);assert.equal(new Set(draws.map(draw=>draw.card.id)).size,78);
});

test('invalid draw counts are rejected',()=>{
 const deck=new TarotDeck();
 for(const count of [0,-1,1.5,79,Number.NaN])assert.throws(()=>deck.draw(count),RangeError);
});

test('invalid random sources are rejected',()=>{
 const deck=new TarotDeck({randomInt:()=>99});
 assert.throws(()=>deck.draw(3),/outside its requested range/);
});

test('duplicate card IDs in a custom deck are rejected',()=>{
 const card=TAROT_DECK[0]!;
 assert.throws(()=>new TarotDeck({cards:[card,card,card,card,card]}),/duplicate IDs/);
});
