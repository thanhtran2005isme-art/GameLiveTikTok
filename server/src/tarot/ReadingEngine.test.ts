import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { TarotQueueTicket, TarotTier, TarotTopic } from '../../../shared/tarot-types.js';
import { ReadingEngine } from './ReadingEngine.js';
import { TarotDeck } from './TarotDeck.js';

function ticket(tier:TarotTier,topic:TarotTopic='LOVE',cardCount:3|5=tier==='PREMIUM'?5:3):TarotQueueTicket {
 return {id:'ticket-'+tier.toLowerCase(),eventId:'event-'+tier.toLowerCase(),sequence:1,queueSequence:1,userId:'viewer-1',displayName:'Người xem',topic,question:'Tôi nên chú ý điều gì trong thời gian tới?',tier,giftCoins:tier==='FREE'?0:tier==='PRIORITY'?1:10,cardCount,interpretationDepth:tier==='PREMIUM'?'DETAILED':'STANDARD',createdAt:100,updatedAt:100,queueEnteredAt:100};
}
function engine(){let now=500;return new ReadingEngine({deck:new TarotDeck({randomInt:()=>0}),now:()=>now++});}

test('FREE readings draw three unique cards with topic-specific spread positions',()=>{
 const result=engine().createReading(ticket('FREE','LOVE'));
 assert.equal(result.cardCount,3);assert.equal(result.cards.length,3);
 assert.equal(new Set(result.cards.map(card=>card.cardId)).size,3);
 assert.equal(result.spreadName,'Trải bài 3 lá — Tình yêu');
 assert.deepEqual(result.cards.map(card=>card.positionLabel),['Hiện trạng kết nối','Nhu cầu hoặc trở ngại cảm xúc','Lời khuyên cho mối quan hệ']);
});

test('PRIORITY readings also draw three cards',()=>{
 const result=engine().createReading(ticket('PRIORITY','CAREER'));
 assert.equal(result.tier,'PRIORITY');assert.equal(result.cardCount,3);assert.equal(result.cards.length,3);
});

test('PREMIUM readings draw five cards with detailed interpretation',()=>{
 const result=engine().createReading(ticket('PREMIUM','MONEY'));
 assert.equal(result.tier,'PREMIUM');assert.equal(result.cardCount,5);assert.equal(result.cards.length,5);
 assert.equal(result.spreadName,'Trải bài 5 lá — Tài chính');
 assert.equal(result.cards[4]?.positionLabel,'Bước quản lý tiếp theo');
 assert.ok(result.cards.every(card=>card.topicInterpretation.length>card.generalMeaning.length));
});

test('all supported topics produce distinct spread labels and contextual guidance',()=>{
 const topics:TarotTopic[]=['LOVE','CAREER','MONEY','FAMILY','SELF','FUTURE'];
 const results=topics.map(topic=>engine().createReading(ticket('FREE',topic)));
 assert.equal(new Set(results.map(result=>result.spreadName)).size,topics.length);
 assert.equal(new Set(results.map(result=>result.cards[0]?.topicInterpretation)).size,topics.length);
});

test('upright and reversed draws use the matching meaning and orientation label',()=>{
 const upright=new ReadingEngine({deck:new TarotDeck({randomInt:()=>0})}).createReading(ticket('FREE'));
 const reversed=new ReadingEngine({deck:new TarotDeck({randomInt:max=>max-1})}).createReading(ticket('FREE'));
 assert.equal(upright.cards[0]?.orientation,'UPRIGHT');assert.equal(upright.cards[0]?.orientationLabel,'Xuôi');
 assert.equal(reversed.cards[0]?.orientation,'REVERSED');assert.equal(reversed.cards[0]?.orientationLabel,'Ngược');
 assert.notEqual(upright.cards[0]?.generalMeaning,reversed.cards[0]?.generalMeaning);
});

test('LOVE, CAREER, MONEY, FAMILY and SELF support both three-card and five-card spreads',()=>{
 const topics:TarotTopic[]=['LOVE','CAREER','MONEY','FAMILY','SELF'];
 for(const topic of topics){
  assert.equal(engine().createReading(ticket('FREE',topic)).cards.length,3);
  assert.equal(engine().createReading(ticket('PREMIUM',topic)).cards.length,5);
 }
});

test('reading result includes ticket identity, question, synthesis, advice and disclaimer',()=>{
 const result=engine().createReading(ticket('FREE'));
 assert.equal(result.id,'reading:ticket-free');assert.equal(result.ticketId,'ticket-free');
 assert.equal(result.userId,'viewer-1');assert.equal(result.question,'Tôi nên chú ý điều gì trong thời gian tới?');
 assert.ok(result.summary.length>20);assert.ok(result.advice.length>20);
 assert.ok(result.disclaimer.includes('giải trí'));assert.equal(result.createdAt,500);
});

test('tier and card-count or interpretation-depth mismatches are rejected',()=>{
 assert.throws(()=>engine().createReading(ticket('FREE','LOVE',5)),/policy does not match/);
 assert.throws(()=>engine().createReading(ticket('PREMIUM','LOVE',3)),/policy does not match/);
 const wrongDepth={...ticket('PREMIUM'),interpretationDepth:'STANDARD' as const};
 assert.throws(()=>engine().createReading(wrongDepth),/policy does not match/);
});

test('invalid reading tickets are rejected',()=>{
 const invalid={...ticket('FREE'),question:'  '};
 assert.throws(()=>engine().createReading(invalid),/invalid queue ticket/);
});


test('PREMIUM adds a detailed interpretation layer beyond standard readings',()=>{
 const standard=engine().createReading(ticket('PRIORITY','LOVE'));
 const premium=engine().createReading(ticket('PREMIUM','LOVE'));
 assert.equal(standard.interpretationDepth,'STANDARD');
 assert.equal(premium.interpretationDepth,'DETAILED');
 assert.ok(premium.cards[0]!.topicInterpretation.length>standard.cards[0]!.topicInterpretation.length);
 assert.ok(premium.advice.length>standard.advice.length);
});
