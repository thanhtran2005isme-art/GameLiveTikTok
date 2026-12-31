import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { TarotQueueTicket, TarotTier, TarotTopic } from '../../../shared/tarot-types.js';
import { ReadingEngine } from './ReadingEngine.js';
import { getTarotCardById, TarotDeck } from './TarotDeck.js';

function ticket(tier:TarotTier,topic:TarotTopic='LOVE',cardCount:3|5=tier==='PREMIUM'?5:3):TarotQueueTicket {
 return {id:'ticket-'+tier.toLowerCase(),eventId:'event-'+tier.toLowerCase(),sequence:1,queueSequence:1,userId:'viewer-1',displayName:'Người xem',topic,question:'Tôi nên chú ý điều gì trong thời gian tới?',tier,giftCoins:tier==='FREE'?0:tier==='PRIORITY'?1:10,cardCount,interpretationDepth:tier==='PREMIUM'?'DETAILED':'STANDARD',createdAt:100,updatedAt:100,queueEnteredAt:100};
}
function engine(){let now=500;return new ReadingEngine({deck:new TarotDeck({randomInt:()=>0}),now:()=>now++});}

test('FREE readings draw three unique cards with topic-specific spread positions',()=>{
 const result=engine().createReading(ticket('FREE','LOVE'));
 assert.equal(result.cardCount,3);assert.equal(result.cards.length,3);
 assert.equal(new Set(result.cards.map(card=>card.cardId)).size,3);
 assert.equal(result.spreadName,'Trải bài 3 lá — Tình yêu');
 assert.deepEqual(result.cards.map(card=>card.positionLabel),['Tình cảm hiện tại','Xu hướng tình cảm sắp tới','Bước nên làm trong tình cảm']);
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
 assert.ok(result.cards.slice(0, 4).every(card=>card.topicInterpretation.includes('Có thể nhìn rõ hơn khi mình')));
});

test('all supported topics produce distinct spread labels and contextual guidance',()=>{
 const topics:TarotTopic[]=['LOVE','CAREER','MONEY','FAMILY','SELF','FUTURE','STUDY','FRIENDSHIP','GENERAL'];
 const results=topics.map(topic=>engine().createReading(ticket('FREE',topic)));
 assert.equal(new Set(results.map(result=>result.spreadName)).size,topics.length);
 assert.equal(new Set(results.map(result=>result.cards[0]?.topicInterpretation)).size,topics.length);
});

test('a question about upcoming love reads both the outlook and the advice in a relationship context', () => {
 const ids = ['three-of-swords', 'two-of-cups', 'three-of-pentacles', 'the-sun', 'the-emperor'];
 const cards = ids.map(id => getTarotCardById(id)!);
 const reader = new ReadingEngine({ deck: new TarotDeck({ cards, randomInt: () => 0 }) });
 const question = 'Mình muốn xem về tình cảm sắp tới';
 const reading = reader.createReading({ ...ticket('FREE'), question });
 assert.deepEqual(reading.cards.map(card => card.cardId), ids.slice(0, 3));
 assert.match(reading.cards[0]!.topicInterpretation, /nỗi buồn.*xa cách/);
 assert.match(reading.cards[1]!.topicInterpretation, /Ở chặng tới.*hai bên cùng đáp lại/);
 assert.match(reading.cards[2]!.topicInterpretation, /cùng giữ/);
 assert.match(reading.summary, /^Về tình cảm sắp tới/);
 assert.match(reading.summary, /hai bên cùng đáp lại/);
 assert.match(reading.advice, /lắng nghe và đáp lại nhau/);
 assert.doesNotMatch(reading.cards[2]!.topicInterpretation, /tay nghề|thu nhập|giao thương/);
 assert.equal(reading.cards[2]!.generalMeaning, cards[2]!.meanings.UPRIGHT);
 const premium = reader.createReading({ ...ticket('PREMIUM'), question });
 assert.equal(premium.cards[3]?.positionLabel, 'Xu hướng tình cảm sắp tới');
 assert.match(premium.cards[3]!.topicInterpretation, /niềm vui.*người kia/);
 const financial = reader.createReading({ ...ticket('FREE', 'MONEY'), question: 'Tài chính tháng tới ra sao?' });
 assert.deepEqual(financial.cards.map(card => card.cardId), reading.cards.map(card => card.cardId));
 assert.match(financial.cards[2]!.topicInterpretation, /thu chi/);
 assert.match(financial.summary, /^Về tài chính sắp tới/);
});

test('love synthesis and advice distinguish reconnecting with an ex from meeting someone new', () => {
 const reader = engine();
 const ex = reader.createReading({ ...ticket('FREE'), question: 'Có nên quay lại với người cũ không?' });
 const next = reader.createReading({ ...ticket('FREE'), question: 'Độc thân, sắp tới có cơ hội gặp người mới không?' });
 assert.match(ex.summary, /^Về khả năng kết nối lại với người cũ/);
 assert.match(ex.advice, /nguyên nhân từng khiến hai người xa nhau/);
 assert.match(next.summary, /^Về cơ hội mở lòng với người mới sắp tới/);
 assert.match(next.advice, /dịp làm quen/);
 assert.match(ex.cards[0]!.topicInterpretation, /kết nối lại với người cũ/);
 assert.match(next.cards[0]!.topicInterpretation, /mở lòng với người mới/);
});

test('different questions about work change the interpretation while keeping the same oriented card meanings', () => {
 const reader = engine();
 const job = ticket('FREE', 'CAREER');
 const switchJob = reader.createReading({ ...job, question: 'Có nên chuyển việc?' });
 const interview = reader.createReading({ ...job, question: 'Cần chuẩn bị gì cho buổi phỏng vấn?' });
 assert.deepEqual(switchJob.cards.map(card => card.generalMeaning), interview.cards.map(card => card.generalMeaning));
 assert.match(switchJob.cards[0]!.topicInterpretation, /quyết định chuyển việc/);
 assert.match(interview.cards[0]!.topicInterpretation, /tìm việc và ứng tuyển/);
 assert.match(switchJob.advice, /vai trò, điều kiện làm việc/);
 assert.match(interview.advice, /mô tả công việc/);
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
 assert.ok(premium.cards.some(card => /Có thể nhìn rõ hơn/.test(card.topicInterpretation)));
});

test('study and friendship readings have contextual advice',()=>{
 const reader=engine();
 const study=reader.createReading({...ticket('PREMIUM','STUDY'),question:'Thi cử sắp tới thế nào?'});
 const friends=reader.createReading({...ticket('FREE','FRIENDSHIP'),question:'Bạn bè có hiểu lầm em không?'});
 assert.equal(study.cardCount,5);assert.match(study.summary,/chuẩn bị thi cử/);assert.match(study.advice,/giáo viên/);assert.match(friends.spreadName,/Bạn bè/);assert.match(friends.cards[0]!.topicInterpretation,/bạn/);
});

test('breakup shorthand receives relationship stability reflection without predicting the outcome',()=>{
 const reading=engine().createReading({...ticket('FREE','LOVE'),question:'mqh này quen có chtay nhau k ạ'});
 assert.match(reading.summary,/sự ổn định của mối quan hệ/);
 assert.match(reading.advice,/Không ai có thể biết chắc/);
 assert.equal(reading.cardCount,3);
});
