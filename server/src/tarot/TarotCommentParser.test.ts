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
  for (const text of ['hello mọi người', 'xin bói tình yêu: có được không?', 'tôi thích LOVE | câu hỏi', 'bói toán hay quá', 'lovely: hello']) {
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
