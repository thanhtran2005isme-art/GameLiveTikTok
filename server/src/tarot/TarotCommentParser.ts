import type { TarotTopic } from '../../../shared/tarot-types.js';

export type TarotCommentParseResult =
  | { kind: 'IGNORED' }
  | { kind: 'INVALID'; message: string }
  | { kind: 'REQUEST'; topic: TarotTopic; question: string };

const TOPICS = new Map<string, TarotTopic>([
  ['tinh yeu', 'LOVE'], ['love', 'LOVE'], ['ex', 'LOVE'],
  ['su nghiep', 'CAREER'], ['cong viec', 'CAREER'], ['career', 'CAREER'], ['work', 'CAREER'],
  ['tai chinh', 'MONEY'], ['money', 'MONEY'], ['finance', 'MONEY'],
  ['gia dinh', 'FAMILY'], ['family', 'FAMILY'],
  ['ban than', 'SELF'], ['self', 'SELF'], ['growth', 'SELF'],
  ['tuong lai', 'FUTURE'], ['future', 'FUTURE'],
]);

function normalize(value: string): string {
  return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/đ/gi, 'd').toLowerCase().trim().replace(/\s+/g, ' ');
}

export function parseTarotComment(value: unknown): TarotCommentParseResult {
  if (typeof value !== 'string' || !value.trim()) return { kind: 'IGNORED' };
  const text = value.trim();
  const separator = text.search(/[:：|｜]/u);
  const header = normalize(separator === -1 ? text : text.slice(0, separator));
  const explicit = header === 'boi' || header.startsWith('boi ');
  const topic = TOPICS.get(explicit ? header.slice(3).trim() : header);
  if (!topic && !explicit) return { kind: 'IGNORED' };
  if (!topic) return { kind: 'INVALID', message: 'Chủ đề không hợp lệ. Chọn tình yêu, sự nghiệp, tài chính, gia đình, bản thân hoặc tương lai.' };
  const question = separator === -1 ? '' : text.slice(separator + 1).trim();
  if (!question || question.length > 500 || !/[\p{L}\p{N}]/u.test(question) || /[\u0000-\u001f\u007f]/u.test(question)) {
    return { kind: 'INVALID', message: 'Nhập câu hỏi hợp lệ (1–500 ký tự) sau dấu : hoặc |.' };
  }
  return { kind: 'REQUEST', topic, question };
}
