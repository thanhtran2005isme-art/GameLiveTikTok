import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseTarotComment } from './TarotCommentParser.js';

test('all six Vietnamese topics support accent-insensitive headers and preserve the question', () => {
  for (const [header, topic] of [
    ['bói tình yêu', 'LOVE'], ['BÓI SỰ NGHIỆP', 'CAREER'], ['boi tai chinh', 'MONEY'],
    ['bói gia đình', 'FAMILY'], ['bói bản thân', 'SELF'], ['bói tương lai', 'FUTURE'],
  ]) {
    assert.deepEqual(parseTarotComment(header + ':  Người ấy: nghĩ gì?  '), { kind: 'REQUEST', topic, question: 'Người ấy: nghĩ gì?' });
  }
});
test('documented English topic aliases and pipe syntax are supported', () => {
  for (const [header, topic] of [['LOVE','LOVE'],['EX','LOVE'],['WORK','CAREER'],['FINANCE','MONEY'],['GROWTH','SELF'],['FAMILY','FAMILY'],['FUTURE','FUTURE']]) {
    assert.deepEqual(parseTarotComment(header + ' | Câu hỏi?'), { kind: 'REQUEST', topic, question: 'Câu hỏi?' });
  }
});
test('ordinary conversations never become requests by keyword alone', () => {
  for (const text of ['hello mọi người', 'tôi thích LOVE | câu hỏi', 'bói toán hay quá', 'lovely: hello']) {
    const result = parseTarotComment(text);
    assert.notEqual(result.kind, 'REQUEST');
  }
});
test('missing/unsupported topic, empty, punctuation-only, oversized and invalid questions are rejected', () => {
  for (const text of ['bói', 'bói sức khỏe: sao?', 'bói tình yêu:', 'LOVE | ???', 'LOVE | ' + 'a'.repeat(501), 'LOVE | a\u0000b']) {
    assert.equal(parseTarotComment(text).kind, 'INVALID');
  }
  assert.equal(parseTarotComment('LOVE | ' + 'a'.repeat(500)).kind, 'REQUEST');
  assert.equal(parseTarotComment(null).kind, 'IGNORED');
});

test('natural Vietnamese questions, shorthand and name/date prefixes',()=>{
 const examples: [string,string,string?][] = [
  ['Nguyễn Văn A 26/3/213 và bạn B 17/8/213 có yêu nhau ko ạ','LOVE','có yêu nhau ko ạ'],
  ['Nguyễn Thị A 12/3/2014 chuyện tình cảm sắp tới ạ','LOVE','chuyện tình cảm sắp tới ạ'],
  ['Bạn A 06062011 nam chuyện tình cảm','LOVE','nam chuyện tình cảm'],
  ['A 12.6.213 chuyện hc tập','STUDY','chuyện hc tập'],
  ['Em với nyc có quay lại không ạ','LOVE'],
  ['CV sắp tới thế nào ạ','CAREER'],
  ['Thi cử sắp tới có thuận lợi ko','STUDY'],
  ['Bao giờ em có tiền?','MONEY'],
  ['Gia đình tháng tới ra sao','FAMILY'],
  ['Tình bạn sắp tới như thế nào?','FRIENDSHIP'],
  ['e có tiến bộ hay j k ạ','GENERAL'],
  ['Xem tổng quan cho em với','GENERAL'],
  ['Bản thân cần thay đổi gì?','SELF'],
  ['Tương lai của em thế nào?','FUTURE'],
  ['xin bói tình yêu: có được không?','LOVE','có được không?'],
  ['bói học tập: có đỗ không?','STUDY'],
  ['Tình cảm và công việc sắp tới','LOVE'],
 ];
 for(const [text,topic,question] of examples){
  const result=parseTarotComment(text);
  assert.equal(result.kind,'REQUEST',text);
  if(result.kind==='REQUEST'){assert.equal(result.topic,topic,text);if(question)assert.equal(result.question,question,text);}
 }
});
test('room logistics, ordinary chatter and name/date alone are ignored',()=>{
 for(const text of ['hello mọi người','em chị ơi','còn coi k ạ','tới lượt em chưa?','bao giờ tới lượt em?','tui','em đã tặng hoa','Nguyễn Văn A 12/3/2014','công việc hôm nay nhiều quá','bạn bè vui quá','bói toán hay quá']){
  assert.notEqual(parseTarotComment(text).kind,'REQUEST',text);
 }
});
test('explicit question privacy and unsupported predictions',()=>{
 assert.deepEqual(parseTarotComment('LOVE | Nguyễn Văn A 12/3/2014 chuyện tình cảm sắp tới'),{kind:'REQUEST',topic:'LOVE',question:'chuyện tình cảm sắp tới'});
 for(const text of ['sức khỏe sắp tới thế nào?','bói tình yêu: có mang thai không?','xem xổ số hôm nay','bao giờ chết?']) assert.equal(parseTarotComment(text).kind,'INVALID',text);
});

test('accentless progress is not confused with money',()=>{
 for(const q of ['e có tiến bộ hay j k ạ','em co tien bo khong?']) assert.deepEqual(parseTarotComment(q),{kind:'REQUEST',topic:'GENERAL',question:q});
 for(const q of ['Bao giờ em có tiền?','bao gio em co tien?']) assert.deepEqual(parseTarotComment(q),{kind:'REQUEST',topic:'MONEY',question:q});
});

test('relationship slang from live chat maps to LOVE after stripping two synthetic profiles',()=>{
 const cases=[
  ['Nguyễn Văn A 5/10/2011 Võ Văn B 15/10/2011 mqh này quen có chtay nhau k ạ','mqh này quen có chtay nhau k ạ'],
  ['mqh này có ctay nhau ko','mqh này có ctay nhau ko'],
  ['mqh này có ch tay nhau k','mqh này có ch tay nhau k'],
  ['em và nyc có qlai không','em và nyc có qlai không'],
  ['2 đứa có iu nhau k ạ','2 đứa có iu nhau k ạ'],
  ['tụi em quen nhau được bao lâu?','tụi em quen nhau được bao lâu?'],
  ['mqh này có tiến xa không?','mqh này có tiến xa không?']
 ];
 for(const [text,question] of cases) assert.deepEqual(parseTarotComment(text),{kind:'REQUEST',topic:'LOVE',question},text);
 assert.equal(parseTarotComment('mqh với đồng nghiệp sắp tới thế nào?').kind,'REQUEST');
 assert.deepEqual(parseTarotComment('mqh với đồng nghiệp sắp tới thế nào?'),{kind:'REQUEST',topic:'CAREER',question:'mqh với đồng nghiệp sắp tới thế nào?'});
 assert.deepEqual(parseTarotComment('mqh này thế nào?'),{kind:'REQUEST',topic:'GENERAL',question:'mqh này thế nào?'});
 assert.equal(parseTarotComment('hôm qua tụi nó chia tay').kind,'IGNORED');
});
