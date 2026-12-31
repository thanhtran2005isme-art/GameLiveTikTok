import type { TarotTopic } from '../../../shared/tarot-types.js';

export type TarotCommentParseResult =
  | { kind: 'IGNORED' }
  | { kind: 'INVALID'; message: string }
  | { kind: 'REQUEST'; topic: TarotTopic; question: string };

const TOPICS = new Map<string, TarotTopic>([
  ['tinh yeu','LOVE'],['tinh cam','LOVE'],['love','LOVE'],['ex','LOVE'],
  ['su nghiep','CAREER'],['cong viec','CAREER'],['career','CAREER'],['work','CAREER'],
  ['tai chinh','MONEY'],['money','MONEY'],['finance','MONEY'],
  ['gia dinh','FAMILY'],['family','FAMILY'],['ban than','SELF'],['self','SELF'],['growth','SELF'],
  ['tuong lai','FUTURE'],['future','FUTURE'],['hoc tap','STUDY'],['thi cu','STUDY'],['study','STUDY'],['education','STUDY'],
  ['ban be','FRIENDSHIP'],['tinh ban','FRIENDSHIP'],['friendship','FRIENDSHIP'],['tong quan','GENERAL'],['general','GENERAL'],
]);
function normalize(value: string): string {
  return value.normalize('NFD').replace(/\p{M}/gu,'').replace(/đ/gi,'d').toLowerCase().trim().replace(/\s+/g,' ');
}
function words(value: string): string {
  return normalize(value).replace(/[^a-z0-9]+/g,' ').trim()
    .replace(/\b(?:ko|hong|hok|k|kh)\b/g,'khong')
    .replace(/\b(?:nyc|ny cu)\b/g,'nguoi yeu cu').replace(/\bny\b/g,'nguoi yeu')
    .replace(/\b(?:tc|tcam)\b/g,'tinh cam').replace(/\bhc tap\b/g,'hoc tap')
    .replace(/\bcv\b/g,'cong viec').replace(/\bmqh\b/g,'moi quan he').replace(/\bnt\b/g,'nhan tin');
}
const RULES: readonly [TarotTopic, RegExp][] = [
 ['LOVE',/\b(tinh yeu|tinh cam|nguoi yeu|nguoi cu|nguoi moi|crush|yeu nhau|co yeu|co thich|thich minh|thich em|that long|quay lai|tai hop|chia tay|doc than|hen ho|ket hon|hon nhan|vo chong|ngoai tinh|phan boi|tinh duyen|tinh cu|nhan tin lai)\b/],
 ['STUDY',/\b(hoc tap|viec hoc|hoc hanh|hoc luc|thi cu|thi dai hoc|thi tot nghiep|thi cap 3|thi vao|on thi|diem so|diem thi|qua mon|rot mon|dau dai hoc|do dai hoc|hoc bong|chuyen truong|chon nganh|du hoc|tuyen sinh|bai kiem tra|thi lai)\b/],
 ['CAREER',/\b(cong viec|su nghiep|viec lam|xin viec|tim viec|doi viec|nghi viec|phong van|ung tuyen|thang chuc|thang tien|dong nghiep|sep|tang luong|kinh doanh|lam an|khoi nghiep|doi nghe|chuyen nganh)\b/],
 ['MONEY',/\b(tai chinh|tien bac|thu nhap|kiem tien|co tien(?! bo\b)|het tien|tiet kiem|chi tieu|vay tien|tra no|khoan no|tai loc|dau tu|ngan sach|no nan)\b/],
 ['FAMILY',/\b(gia dinh|cha me|bo me|ba me|me em|bo em|anh chi em|nguoi than|trong nha|con cai|cha con|me con)\b/],
 ['FRIENDSHIP',/\b(ban be|tinh ban|ban cung lop|ban trong lop|ban choi|nghi choi|hoi ban|ket ban|ban moi|ban cu|bi co lap)\b/],
 ['SELF',/\b(ban than|dong luc|tu tin|ky luat|thoi quen|cai thien minh|noi tam)\b/],
 ['GENERAL',/\b(tong quan|tong the|moi mat|cuoc song|van trinh|van may|tien bo|thay doi gi|can chu y gi|nen lam gi|co gi moi)\b/],
 ['FUTURE',/\b(tuong lai|dinh huong|huong di|chang toi|ke hoach|nam toi|nam moi)\b/],
];
const ASK = /\b(co nen|co the|co duoc|co phai|co .* khong|khong a|the nao|ra sao|bao gio|khi nao|lieu|nen .* gi|muon xem|xem giup|xem cho|boi cho|boi giup|xin xem|xin boi|cho em xem|cho minh xem|xem ve|boi ve)\b/;
const OUTLOOK = /\b(sap toi|sap den|thoi gian toi|thang toi|tuan toi|nam toi|tuong lai|hien tai|sap sua)\b/;
const HIGH_STAKES = /\b(suc khoe|benh|ung thu|co thai|mang thai|say thai|tu vong|bao gio chet|tu tu|tu sat|tu hai|so de|lo de|xo so|danh bac|ca do|chan doan|chua benh|thuoc|kien tung|di tu)\b/;
const DATE = /\b(?:\d{1,2}\s*[/.\-@]\s*\d{1,2}\s*[/.\-@]\s*\d{2,4}|\d{8}|\d{1,2}\s+tháng\s+\d{1,2}\s+năm\s+\d{2,4})\b/giu;
function stripIdentifiers(text: string) {
  const dates = [...text.matchAll(DATE)];
  let question = text;
  if (dates.length) {
    const before = text.slice(0, dates[0]!.index).trim();
    const prefix = words(before);
    if (!/[?？]/u.test(before) && !ASK.test(prefix) && !RULES.some(([,re])=>re.test(prefix))) {
      const last = dates.at(-1)!;
      question = text.slice(last.index!+last[0].length).trim();
    }
    question = question.replace(DATE,' ').replace(/^(?:\s*[-,:;|–—]+\s*)+/u,'');
  }
  question = question.replace(/(?:\+84|0)(?:[\s.\-]*\d){8,10}\b/gu,' ').replace(/\s+/gu,' ').trim();
  return {question,hasDate:dates.length>0};
}
function request(topic: TarotTopic, question: string): TarotCommentParseResult {
  if (!question || question.length>500 || !/[\p{L}\p{N}]/u.test(question)) return {kind:'INVALID',message:'Nhập câu hỏi hoặc chủ đề hợp lệ (1–500 ký tự).'};
  if (HIGH_STAKES.test(words(question))) return {kind:'INVALID',message:'Tarot chỉ để giải trí; không nhận dự đoán sức khỏe, an toàn, pháp lý hoặc cờ bạc.'};
  return {kind:'REQUEST',topic,question};
}
export function parseTarotComment(value: unknown): TarotCommentParseResult {
  if(typeof value!=='string'||!value.trim()) return {kind:'IGNORED'};
  const text=value.trim();
  if(/[\u0000-\u001f\u007f]/u.test(text)) return {kind:'INVALID',message:'Bình luận chứa ký tự không hợp lệ.'};
  const separator=text.search(/[:：|｜]/u);
  if(separator!==-1){
    const rawHeader=normalize(text.slice(0,separator));
    const topic=TOPICS.get(rawHeader.replace(/^(?:xin )?boi /,''));
    if(topic) return request(topic,stripIdentifiers(text.slice(separator+1).trim()).question);
    if(/^(?:xin )?boi\b/.test(rawHeader)) return {kind:'INVALID',message:'Chủ đề không được hỗ trợ; hãy hỏi một chủ đề Tarot giải trí.'};
  }
  const {question,hasDate}=stripIdentifiers(text);
  const normalized=words(question);
  if(!normalized) return {kind:'IGNORED'};
  if(!hasDate && /^(?:(?:chi|ba|co|em|con|minh) )?(?:con (?:coi|xem)|(?:coi|xem) (?:duoc |tiep )?khong|(?:toi|den) luot|bao gio (?:toi|den) luot|da tang|tang qua|em oi|chi oi|em chi oi|cam on|hello|chao)\b/.test(normalized)) return {kind:'IGNORED'};
  const bare=TOPICS.get(normalized.replace(/^(?:xin )?(?:boi|xem) /,''));
  const explicit=/^(?:xin )?(?:boi|xem|tarot)\b/.test(normalized);
  const intent=ASK.test(normalized)||/[?？]/u.test(question)||explicit||OUTLOOK.test(normalized)||hasDate||/\b(chuyen|hoi ve|muon hoi|cho em|cho con|minh muon|giup em|giup con)\b/.test(normalized);
  if(HIGH_STAKES.test(normalized)&&(intent||bare)) return {kind:'INVALID',message:'Câu hỏi này cần nguồn hỗ trợ phù hợp, không dùng Tarot để dự đoán.'};
  if(bare) return request(bare,question);
  if(!intent) return {kind:'IGNORED'};
  const matches=RULES.map(([topic,re])=>({topic,index:normalized.search(re)})).filter(x=>x.index>=0);
  // Vietnamese "bạn thân" and "bản thân" share an accentless form.
  if(/\bbạn thân\b/iu.test(question)){
    const self=matches.find(x=>x.topic==='SELF');
    if(self) self.topic='FRIENDSHIP';
  }
  const specific=matches.filter(x=>x.topic!=='GENERAL'&&x.topic!=='FUTURE');
  const best=(specific.length?specific:matches).sort((a,b)=>a.index-b.index)[0];
  if(best) return request(best.topic,question);
  if(explicit && !/^(?:xin )?(?:boi|xem|tarot)$/.test(normalized) && !/\b(boi toan hay|xem live|xem video)\b/.test(normalized)) return request('GENERAL',question);
  if(explicit && /^(?:xin )?(?:boi|xem|tarot)$/.test(normalized)) return {kind:'INVALID',message:'Hãy thêm câu hỏi hoặc chủ đề muốn xem.'};
  return {kind:'IGNORED'};
}
