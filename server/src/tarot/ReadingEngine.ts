import type { TarotCardOrientation, TarotQueueTicket, TarotReadingCard, TarotReadingResult, TarotTopic } from '../../../shared/tarot-types.js';
import { TarotDeck, type TarotDraw } from './TarotDeck.js';

interface TopicSpread { label:string; three:[string,string,string]; five:[string,string,string,string,string]; }
const SPREADS:Record<TarotTopic,TopicSpread>={
 LOVE:{label:'Tình yêu',three:['Hiện trạng kết nối','Nhu cầu hoặc trở ngại cảm xúc','Lời khuyên cho mối quan hệ'],five:['Năng lượng hiện tại','Điều chưa được nói ra','Thử thách chính','Hướng phát triển có thể','Lời khuyên cho mối quan hệ']},
 CAREER:{label:'Sự nghiệp',three:['Vị trí công việc hiện tại','Ảnh hưởng hoặc trở ngại','Bước đi nghề nghiệp tiếp theo'],five:['Bức tranh công việc','Nguồn lực chưa khai thác','Thử thách chính','Cơ hội phát triển','Bước đi tiếp theo']},
 MONEY:{label:'Tài chính',three:['Bức tranh tài chính hiện tại','Thói quen hoặc rủi ro cần chú ý','Hành động thận trọng tiếp theo'],five:['Dòng tiền hiện tại','Nguồn lực hoặc thói quen ẩn','Rủi ro cần cân nhắc','Cơ hội cải thiện','Bước quản lý tiếp theo']},
 FAMILY:{label:'Gia đình',three:['Không khí gia đình hiện tại','Nhu cầu hoặc điểm căng thẳng','Cách tiếp cận nên thử'],five:['Bức tranh gia đình','Điều chưa được chia sẻ','Nguồn gốc bất đồng','Cơ hội kết nối','Cách ứng xử tiếp theo']},
 SELF:{label:'Bản thân',three:['Trạng thái nội tâm','Mẫu hình đang ảnh hưởng','Bước phát triển tiếp theo'],five:['Năng lượng hiện tại','Điểm mạnh chưa nhận ra','Mẫu hình cản trở','Cơ hội trưởng thành','Thực hành nên bắt đầu']},
 FUTURE:{label:'Định hướng tương lai',three:['Xu hướng hiện tại','Yếu tố cần quan sát','Lời khuyên cho chặng tới'],five:['Dòng chảy hiện tại','Yếu tố chưa rõ','Thử thách có thể gặp','Cơ hội có thể mở ra','Lời khuyên cho chặng tới']},
};
const TOPIC_GUIDANCE:Record<TarotTopic,Record<TarotCardOrientation,string>>={
 LOVE:{UPRIGHT:'Trong tình cảm, hãy chú ý sự chân thành, giao tiếp hai chiều và ranh giới được tôn trọng.',REVERSED:'Trong tình cảm, nên kiểm tra kỳ vọng, nỗi sợ hoặc cách giao tiếp chưa cân bằng trước khi kết luận về người khác.'},
 CAREER:{UPRIGHT:'Trong công việc, hãy chuyển gợi ý này thành mục tiêu, kỹ năng hoặc bước hợp tác có thể kiểm chứng.',REVERSED:'Trong công việc, hãy rà soát kế hoạch, tải công việc và những quyết định vội trước khi thay đổi lớn.'},
 MONEY:{UPRIGHT:'Về tài chính, hãy liên hệ thông điệp với ngân sách, dòng tiền và tính bền vững của lựa chọn.',REVERSED:'Về tài chính, tránh quyết định vội; kiểm tra chi phí, nghĩa vụ và rủi ro bằng dữ kiện thực tế.'},
 FAMILY:{UPRIGHT:'Trong gia đình, ưu tiên lắng nghe, chia sẻ trách nhiệm và tôn trọng ranh giới của mỗi người.',REVERSED:'Trong gia đình, hãy quan sát hiểu lầm, kỳ vọng chưa nói rõ và cách phân chia trách nhiệm.'},
 SELF:{UPRIGHT:'Với bản thân, hãy nhận diện điểm mạnh và chọn một hành động nhỏ, thực tế để phát triển.',REVERSED:'Với bản thân, hãy quan sát thói quen cũ, sự tự phê bình và nhu cầu nghỉ ngơi hoặc tìm hỗ trợ.'},
 FUTURE:{UPRIGHT:'Với định hướng sắp tới, hãy xem đây là một khả năng để chuẩn bị, không phải kết quả chắc chắn.',REVERSED:'Với định hướng sắp tới, hãy giữ linh hoạt và kiểm chứng thông tin trước khi cam kết.'},
};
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
  const positions=cardCount===5?spread.five:spread.three;
  const detailed=ticket.interpretationDepth==='DETAILED';
  const cards=this.deck.draw(cardCount).map((draw,index)=>this.toReadingCard(draw,index,positions[index]!,ticket.topic,detailed));
  const flow=cards.map(card=>card.positionLabel+': '+card.nameVi).join(' → ');
  const summary=cardCount===3
   ?'Bức tranh tổng quan của chủ đề '+spread.label.toLowerCase()+': '+flow+'. Các lá bài là gợi ý để bạn xem lại bối cảnh, ảnh hưởng và lựa chọn tiếp theo.'
   :'Bức tranh chuyên sâu của chủ đề '+spread.label.toLowerCase()+': '+flow+'. Hãy đối chiếu mối liên hệ giữa các lá bài với hoàn cảnh thực tế, không xem chúng như kết luận cố định.';
  const final=cards[cards.length-1]!;
  return {
   id:'reading:'+ticket.id,ticketId:ticket.id,userId:ticket.userId,displayName:ticket.displayName,
   topic:ticket.topic,question:ticket.question,tier:ticket.tier,interpretationDepth:ticket.interpretationDepth,spreadName:'Trải bài '+cardCount+' lá — '+spread.label,
   cardCount,cards,summary,
   advice:final.topicInterpretation+' Hãy chọn điều phù hợp với hoàn cảnh thực tế của bạn.'+(detailed?' Có thể ghi lại một việc bạn kiểm soát được, thông tin còn thiếu và một bước nhỏ có thể kiểm chứng.':''),
   disclaimer:'Tarot là công cụ giải trí và tự suy ngẫm; nội dung không phải dự đoán chắc chắn hay tư vấn chuyên môn.',
   createdAt:this.now(),
  };
 }

 private toReadingCard(draw:TarotDraw,index:number,positionLabel:string,topic:TarotTopic,detailed:boolean):TarotReadingCard {
  const {card,orientation}=draw,meaning=card.meanings[orientation];
  return {
   position:index+1,positionLabel,cardId:card.id,nameEn:card.nameEn,nameVi:card.nameVi,imagePath:card.imagePath,
   orientation,orientationLabel:orientation==='UPRIGHT'?'Xuôi':'Ngược',
   keywords:card.keywords[orientation],generalMeaning:meaning,
   topicInterpretation:meaning+' '+TOPIC_GUIDANCE[topic][orientation]+(detailed?' Ở vị trí “'+positionLabel.toLowerCase()+'”, hãy đối chiếu lá này với các lá trước và sau để nhận ra điểm nhất quán, khác biệt và điều cần tìm hiểu thêm.':''),
  };
 }
}
