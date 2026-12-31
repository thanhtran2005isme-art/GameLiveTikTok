import type { TarotQueueTicket, TarotReadingCard, TarotReadingResult, TarotTopic } from '../../../shared/tarot-types.js';
import { TarotDeck, type TarotDraw } from './TarotDeck.js';
import { words } from './TarotVietnameseText.js';
import { topicLens } from './TarotReadingTopics.js';

interface TopicSpread { label:string; three:[string,string,string]; five:[string,string,string,string,string]; }
const SPREADS:Record<TarotTopic,TopicSpread>={
 LOVE:{label:'Tình yêu',three:['Hiện trạng kết nối','Nhu cầu hoặc trở ngại cảm xúc','Lời khuyên cho mối quan hệ'],five:['Năng lượng hiện tại','Điều chưa được nói ra','Thử thách chính','Hướng phát triển có thể','Lời khuyên cho mối quan hệ']},
 CAREER:{label:'Sự nghiệp',three:['Vị trí công việc hiện tại','Ảnh hưởng hoặc trở ngại','Bước đi nghề nghiệp tiếp theo'],five:['Bức tranh công việc','Nguồn lực chưa khai thác','Thử thách chính','Cơ hội phát triển','Bước đi tiếp theo']},
 MONEY:{label:'Tài chính',three:['Bức tranh tài chính hiện tại','Thói quen hoặc rủi ro cần chú ý','Hành động thận trọng tiếp theo'],five:['Dòng tiền hiện tại','Nguồn lực hoặc thói quen ẩn','Rủi ro cần cân nhắc','Cơ hội cải thiện','Bước quản lý tiếp theo']},
 FAMILY:{label:'Gia đình',three:['Không khí gia đình hiện tại','Nhu cầu hoặc điểm căng thẳng','Cách tiếp cận nên thử'],five:['Bức tranh gia đình','Điều chưa được chia sẻ','Nguồn gốc bất đồng','Cơ hội kết nối','Cách ứng xử tiếp theo']},
 SELF:{label:'Bản thân',three:['Trạng thái nội tâm','Mẫu hình đang ảnh hưởng','Bước phát triển tiếp theo'],five:['Năng lượng hiện tại','Điểm mạnh chưa nhận ra','Mẫu hình cản trở','Cơ hội trưởng thành','Thực hành nên bắt đầu']},
 STUDY:{label:'Học tập',three:['Tình hình học tập','Khó khăn cần chú ý','Bước học tập tiếp theo'],five:['Nền tảng hiện tại','Điểm mạnh học tập','Trở ngại học tập','Hướng cải thiện','Kế hoạch học tiếp']},
 FRIENDSHIP:{label:'Bạn bè',three:['Kết nối bạn bè hiện tại','Điều cần hiểu trong tình bạn','Cách ứng xử tiếp theo'],five:['Không khí tình bạn','Điều chưa chia sẻ','Thử thách','Cơ hội kết nối','Cách ứng xử']},
 GENERAL:{label:'Tổng quan',three:['Hiện trạng','Điều cần chú ý','Bước tiếp theo'],five:['Hiện trạng','Nguồn lực','Thử thách','Hướng phát triển','Bước tiếp theo']},
 FUTURE:{label:'Định hướng tương lai',three:['Xu hướng hiện tại','Yếu tố cần quan sát','Lời khuyên cho chặng tới'],five:['Dòng chảy hiện tại','Yếu tố chưa rõ','Thử thách có thể gặp','Cơ hội có thể mở ra','Lời khuyên cho chặng tới']},
};
const TOPIC_REFLECTION: Record<TarotTopic, string> = {
 LOVE: 'Hãy dựa vào cách hai bên dành thời gian, lắng nghe và đáp lại nhau trong thực tế.',
 CAREER: 'Hãy đối chiếu hướng đi với vai trò, nguồn lực và điều kiện công việc thực tế của mình.',
 MONEY: 'Hãy kiểm lại ngân sách, khoản cần trả và các con số thực tế trước khi quyết định.',
 FAMILY: 'Hãy chọn cách ứng xử phù hợp với ranh giới và nhu cầu thực tế của mọi người trong nhà.',
 SELF: 'Hãy bắt đầu với một việc nhỏ và quan sát xem nó thay đổi cảm giác của mình ra sao.',
 STUDY: 'Hãy đối chiếu với kết quả học thực tế, chia nhỏ mục tiêu và nhờ thầy cô góp ý.',
 FRIENDSHIP: 'Hãy quan sát cách bạn bè đối xử trong thực tế, nói rõ ranh giới và tôn trọng lựa chọn của nhau.',
 GENERAL: 'Hãy chọn một việc thiết thực mình có thể làm, dựa trên tình hình thực tế thay vì dự đoán.',
 FUTURE: 'Hãy chọn bước mình có thể làm trước, rồi điều chỉnh khi hoàn cảnh thay đổi.',
};
const LOVE_OUTLOOK = {
 three: ['Tình cảm hiện tại', 'Xu hướng tình cảm sắp tới', 'Bước nên làm trong tình cảm'],
 five: ['Tình cảm hiện tại', 'Nhu cầu chưa nói ra', 'Thử thách tình cảm', 'Xu hướng tình cảm sắp tới', 'Bước nên làm trong tình cảm'],
};

const QUESTION_INTENTS = {
 LOVE: [
  [/\b(chia tay|ben nhau|tien xa|co ben lau|yeu lau dai|quen duoc bao lau|co ket qua)\b/, 'sự ổn định của mối quan hệ', 'Hãy nhìn vào sự tôn trọng, cách hai bên trao đổi và cảm giác an toàn của mình. Không ai có thể biết chắc hai người sẽ chia tay hay ở bên nhau chỉ từ trải bài.'],
  [/\b(nguoi cu|nguoi yeu cu|tinh cu|quay lai|tai hop|noi lai)\b/, 'khả năng kết nối lại với người cũ',
   'Hãy nhìn xem nguyên nhân từng khiến hai người xa nhau đã thực sự thay đổi chưa.'],
  [/\b(doc than|nguoi moi|gap ai|moi quen|lam quen|mo long|chua co nguoi yeu|chua yeu)\b/, 'cơ hội mở lòng với người mới',
   'Khi có dịp làm quen, hãy quan sát xem người mới có đáp lại sự chủ động và tôn trọng nhịp của mình.'],
  [/\b(that long|chan thanh|co yeu|yeu nhau|co thich|co tinh cam|nghi gi ve)\b/, 'mức độ chân thành trong mối quan hệ',
   'Hãy nhìn vào những gì người ấy tự nguyện chia sẻ và việc họ làm đều đặn. Một cuộc trò chuyện thẳng thắn sẽ cho mình thêm dữ kiện.'],
  [/\b(gian nhau|cai nhau|mau thuan|bat dong|lam hoa|gian doi)\b/, 'cách hàn gắn sau bất đồng',
   'Chọn lúc cả hai bình tĩnh và nói về một chuyện cụ thể, rồi nghe xem bên kia cần gì.'],
 ],
 CAREER: [
  [/\b(phong van|ung tuyen|xin viec|tim viec)\b/, 'việc tìm việc và ứng tuyển',
   'Chọn một yêu cầu trong mô tả công việc và chuẩn bị ví dụ cụ thể cho thấy mình đã làm được.'],
  [/\b(doi viec|doi cong viec|chuyen viec|nghi viec|chuyen nganh)\b/, 'quyết định chuyển việc',
   'So sánh vai trò, điều kiện làm việc và điều mình muốn học ở chỗ hiện tại và lựa chọn mới.'],
  [/\b(thang chuc|thang tien|tang luong|de bat)\b/, 'cơ hội thăng tiến',
   'Hỏi rõ tiêu chí được ghi nhận và chọn một kết quả mình có thể trình bày bằng ví dụ cụ thể.'],
 ],
 MONEY: [
  [/\b(tra no|khoan no|vay tien|vay no|vay von)\b/, 'việc vay hoặc trả nợ',
   'Đối chiếu kỳ hạn, chi phí và mức có thể trả dựa trên các khoản thu chi thực tế.'],
  [/\b(tiet kiem|tich luy|chi tieu|ngan sach)\b/, 'việc chi tiêu và tích lũy',
   'Ghi lại một khoản chi có thể điều chỉnh và thử để riêng khoản tiết kiệm trong khả năng.'],
 ],
 FAMILY: [
  [/\b(mau thuan|cai nhau|bat dong|gian nhau|xung dot|gan ket|gan gui)\b/, 'cách cải thiện kết nối trong nhà',
   'Nói về một tình huống cụ thể và hỏi người thân muốn mình thay đổi điều gì trước.'],
 ],
 SELF: [
  [/\b(thoi quen|ky luat|dong luc|tri hoan|tap trung)\b/, 'việc xây lại nhịp sinh hoạt và động lực',
   'Thử một thay đổi nhỏ trong vài ngày và xem khi nào mình dễ duy trì nhất.'],
 ],
 STUDY: [
  [/\b(thi cu|thi vao|on thi|diem thi|thi lai|tuyen sinh|dau dai hoc|do dai hoc)\b/, 'việc chuẩn bị thi cử', 'Hãy luyện theo đề, ghi lại phần còn yếu và hỏi giáo viên cách cải thiện.'],
  [/\b(chon nganh|du hoc|chuyen truong)\b/, 'lựa chọn hướng học tập', 'Hãy so sánh yêu cầu, sở thích và điều kiện thực tế của từng lựa chọn.'],
 ],
 FRIENDSHIP: [
  [/\b(nghi choi|cai nhau|mau thuan|gian nhau|co lap)\b/, 'cách xử lý bất đồng với bạn bè', 'Hãy nói chuyện khi bình tĩnh và tìm người lớn tin cậy nếu bị bắt nạt.'],
 ],
 GENERAL: [],
 FUTURE: [],
} satisfies Record<TarotTopic, readonly (readonly [RegExp, string, string])[]>;

function questionFocus(topic: TarotTopic, question: string) {
 const normalized = words(question);
 const upcoming = /\b(sap toi|sap den|thoi gian toi|thoi gian sap|tuong lai|tuan toi|thang toi|nam toi|toi day|\d+ (ngay|tuan|thang|nam) toi)\b/.test(normalized);
 const intent = QUESTION_INTENTS[topic].find(([pattern]) => pattern.test(normalized));
 return {
  upcoming,
  subject: intent?.[1] ?? (topic === 'LOVE' ? 'tình cảm' : SPREADS[topic].label.toLowerCase()),
  reflection: intent?.[2] ?? TOPIC_REFLECTION[topic],
 };
}

function interpretCard(
  [signal, action]: ReturnType<typeof topicLens>,
  index: number,
  count: 3 | 5,
  focus: ReturnType<typeof questionFocus>,
): string {
 if (index === count - 1) return `Lá này nhấn mạnh ${signal}. Một bước thiết thực là ${action}.`;
 const outlook = index === count - 2 && (focus.upcoming || count === 5);
 const lead = outlook ? `Ở chặng tới, khi nhìn về ${focus.subject}, điều có thể nổi lên là`
  : index === 0 ? `Với câu hỏi về ${focus.subject}, điều đáng chú ý lúc này là`
  : count === 5 && index === 2 ? 'Khi nhìn vào trở ngại, hãy để ý đến' : 'Một ảnh hưởng cần để ý là';
 return `${lead} ${signal}.` + (count === 5 ? ` Có thể nhìn rõ hơn khi mình ${action}.` : '');
}

export interface ReadingEngineOptions { deck?:TarotDeck; now?:()=>number; }
function expectedCardCount(tier:TarotQueueTicket['tier']):3|5{return tier==='PREMIUM'?5:3;}
function isTopic(value:string):value is TarotTopic{return Object.prototype.hasOwnProperty.call(SPREADS,value);}

export class ReadingEngine {
 private readonly deck:TarotDeck;
 private readonly now:()=>number;
 constructor(options:ReadingEngineOptions={}){this.deck=options.deck??new TarotDeck();this.now=options.now??Date.now;}

 createReading(ticket:TarotQueueTicket):TarotReadingResult {
  if(!ticket||!ticket.id||!ticket.userId||!ticket.displayName||!ticket.question?.trim()||!isTopic(ticket.topic)||!['FREE','PRIORITY','PREMIUM'].includes(ticket.tier)){
   throw new Error('Cannot create a reading from an invalid queue ticket.');
  }
  const cardCount=expectedCardCount(ticket.tier);
  const expectedDepth=ticket.tier==='PREMIUM'?'DETAILED':'STANDARD';
  if(ticket.cardCount!==cardCount||ticket.interpretationDepth!==expectedDepth)throw new Error('Queue ticket tier policy does not match its reading tier.');
  const spread=SPREADS[ticket.topic];
  const focus = questionFocus(ticket.topic, ticket.question);
  const labels = ticket.topic === 'LOVE' && focus.upcoming ? LOVE_OUTLOOK : spread;
  const positions = cardCount === 5 ? labels.five : labels.three;
  const draws = this.deck.draw(cardCount);
  const lenses = draws.map(draw => topicLens(draw, ticket.topic));
  const cards = draws.map((draw, index) => this.toReadingCard(draw, index, positions[index]!,
    interpretCard(lenses[index]!, index, cardCount, focus)));
  const current = lenses[0]![0];
  const outlook = lenses[cardCount - 2]![0];
  const time = focus.upcoming && ticket.topic !== 'FUTURE' ? ' sắp tới' : '';
  const transition = outlook === current
    ? 'Điều này xuất hiện ở cả hiện tại lẫn hướng đi tiếp theo.'
    : `Khi nhìn về chặng tới, hãy để ý thêm ${outlook}.`;
  const summary = `Về ${focus.subject}${time}, trải bài gợi ${current}. ${transition}` +
    (cardCount === 5 && lenses[2]![0] !== current && lenses[2]![0] !== outlook
      ? ` Trước khi tiến xa hơn, cần nhìn kỹ ${lenses[2]![0]}.` : '');
  return {
   id:'reading:'+ticket.id,ticketId:ticket.id,userId:ticket.userId,displayName:ticket.displayName,
   topic:ticket.topic,question:ticket.question,tier:ticket.tier,interpretationDepth:ticket.interpretationDepth,spreadName:'Trải bài '+cardCount+' lá — '+spread.label,
   cardCount,cards,summary,
   advice:focus.reflection,
   disclaimer:'Tarot là công cụ giải trí và tự suy ngẫm; nội dung không phải dự đoán chắc chắn hay tư vấn chuyên môn.',
   createdAt:this.now(),
  };
 }

 private toReadingCard(draw:TarotDraw,index:number,positionLabel:string,topicInterpretation:string):TarotReadingCard {
  const {card,orientation}=draw,meaning=card.meanings[orientation];
  return {
   position:index+1,positionLabel,cardId:card.id,nameEn:card.nameEn,nameVi:card.nameVi,imagePath:card.imagePath,
   orientation,orientationLabel:orientation==='UPRIGHT'?'Xuôi':'Ngược',
   keywords:card.keywords[orientation],generalMeaning:meaning,
   topicInterpretation,
  };
 }
}
