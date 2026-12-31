import type { TarotCardOrientation } from '../../../shared/tarot-types.js';

type CardReading = readonly [keywords: string, meaning: string];
type CardReadings = Readonly<Record<TarotCardOrientation, CardReading>>;

// A. E. Waite, The Pictorial Key to the Tarot, Part III §§ 2–3, with Smith's imagery.
// Two of Cups has no reversal in § 2, so its reversed reading follows § 4.
// https://en.wikisource.org/wiki/The_Pictorial_Key_to_the_Tarot/Part_3
export const RWS_MEANINGS = {
  'the-fool': {
    UPRIGHT: ['tự do;phiêu lưu;bồng bột', 'Người lữ hành bước tới mép vực với tâm thế tự do và háo hức. Một hành trình mới có sức hút riêng, nhưng sự hồn nhiên cũng có thể khiến mình đánh giá thấp rủi ro.'],
    REVERSED: ['sơ suất;thờ ơ;thiếu chuẩn bị', 'Sự lơ là hoặc thiếu chuẩn bị có thể làm hỏng một bước khởi đầu. Hãy xem mình đang bỏ sót điều gì trước khi đi tiếp.'],
  },
  'the-magician': {
    UPRIGHT: ['kỹ năng;ý chí;khéo léo', 'Nhà Ảo Thuật biết dùng những gì có trên bàn. Lá này nhấn mạnh kỹ năng, sự khéo léo và ý chí biến một ý định thành hành động.'],
    REVERSED: ['bất an;mất thể diện;nghi ngờ năng lực', 'Sự bất an hoặc sợ mất thể diện có thể làm mình mất bình tĩnh khi vận dụng kỹ năng. Hãy nhìn thẳng vào phần việc khiến mình thiếu tự tin.'],
  },
  'the-high-priestess': {
    UPRIGHT: ['bí ẩn;tĩnh lặng;trí tuệ', 'Nữ Tư Tế giữ điều còn kín sau tấm màn. Lắng nghe trực giác và quan sát trong im lặng có thể giúp mình hiểu dần những gì chưa được hé lộ.'],
    REVERSED: ['nóng lòng;tự phụ;hiểu biết hời hợt', 'Cảm xúc mạnh hoặc sự tự tin vào một hiểu biết còn hời hợt dễ dẫn đến kết luận sớm. Hãy cho điều mình chưa rõ thêm thời gian.'],
  },
  'the-empress': {
    UPRIGHT: ['sinh sôi;nuôi dưỡng;chủ động', 'Khu vườn của Hoàng Hậu gợi sức sống và sự chăm sóc. Sáng kiến được nuôi dưỡng bằng hành động đều đặn có thể đơm hoa kết trái.'],
    REVERSED: ['sáng tỏ;tháo gỡ;do dự', 'Việc rối ren có cơ hội sáng tỏ khi điều còn kín được nói ra. Một cách đọc khác của lá này nhấn mạnh sự lưỡng lự khi đã đến lúc quyết định.'],
  },
  'the-emperor': {
    UPRIGHT: ['ổn định;quyền hạn;bảo vệ', 'Hoàng Đế tượng trưng cho trật tự và sự bảo hộ. Dùng lý trí và quyền hạn có trách nhiệm giúp tạo một nền tảng vững chắc.'],
    REVERSED: ['khoan dung;cản trở;non nớt', 'Ở chiều ngược, vị thế có thể được dùng với lòng khoan dung. Lá này cũng nhắc tới sự cản trở hoặc non nớt trong cách thực thi quyền hạn.'],
  },
  'the-hierophant': {
    UPRIGHT: ['truyền thống;cam kết;chỉ dẫn', 'Một lời cam kết, nghi thức hoặc lời chỉ dẫn từ người mình tin cậy có thể cho mình điểm tựa. Lá này cũng gợi những ràng buộc đi kèm khi gia nhập một tập thể.'],
    REVERSED: ['hòa thuận;thiện chí;quá cả nể', 'Thiện chí và sự đồng thuận có thể làm dịu tình thế. Hãy để ý lúc mình nhượng bộ quá mức chỉ để giữ hòa khí.'],
  },
  'the-lovers': {
    UPRIGHT: ['thu hút;tình yêu;vượt thử thách', 'Tình Nhân nói về sức hút và một mối gắn kết có ý nghĩa. Lá này cũng gợi thử thách được vượt qua khi đôi bên đối diện với lựa chọn của mình.'],
    REVERSED: ['lỡ cam kết;bất đồng;lựa chọn thiếu cân nhắc', 'Một cam kết có thể vấp trở ngại vì bất đồng hoặc một lựa chọn thiếu suy xét. Hãy xem kỳ vọng của hai bên đang lệch nhau ở đâu.'],
  },
  'the-chariot': {
    UPRIGHT: ['tiến lên;chiến thắng;tự chủ', 'Người đánh xe giữ hướng đi giữa những lực kéo trái chiều. Có thể vượt trở ngại nhờ tự chủ và ý chí, dù chiến thắng dễ kéo theo sự tự mãn.'],
    REVERSED: ['xung đột;tranh chấp;thất thế', 'Khi những lực kéo trái chiều vượt khỏi tầm kiểm soát, nỗ lực tiến lên dễ chuyển thành tranh chấp. Có lúc dừng đối đầu giúp tránh thất thế thêm.'],
  },
  strength: {
    UPRIGHT: ['can đảm;điềm tĩnh;rộng lượng', 'Hình ảnh người phụ nữ thuần phục sư tử gợi lòng can đảm đi cùng sự dịu dàng. Sức mạnh thể hiện ở cách mình kiềm chế phản ứng và hành động rộng lượng.'],
    REVERSED: ['lạm quyền;yếu thế;bất hòa', 'Sức mạnh dùng để áp đặt dễ tạo bất hòa. Lá này cũng gợi lúc mình yếu thế và cần lấy lại sự vững vàng trước khi phản ứng.'],
  },
  'the-hermit': {
    UPRIGHT: ['thận trọng;suy ngẫm;soi đường', 'Chiếc đèn của Ẩn Sĩ rọi đủ sáng cho bước kế tiếp. Tạm lùi lại để cân nhắc giúp mình nhận ra cách tiến thận trọng.'],
    REVERSED: ['che giấu;sợ hãi;dè chừng quá mức', 'Nỗi sợ hoặc ý định che giấu điều gì có thể biến sự thận trọng thành né tránh. Hãy xác định điều gì đáng dè chừng và điều gì chỉ do mình lo xa.'],
  },
  'wheel-of-fortune': {
    UPRIGHT: ['vận may;bước ngoặt;thăng tiến', 'Bánh Xe Số Phận gợi lúc hoàn cảnh đổi chiều và mở ra cơ hội. Một bước tiến có thể đến từ việc nhận ra đúng thời điểm.'],
    REVERSED: ['gia tăng;dồi dào;dư thừa', 'Waite liên hệ chiều ngược với sự gia tăng, từ dồi dào đến dư thừa. Điều đáng cân nhắc là mình có thể quản lý phần tăng thêm ấy ra sao.'],
  },
  justice: {
    UPRIGHT: ['công bằng;chính trực;cân nhắc chứng cứ', 'Cán cân của Công Lý nhắc mình cân nhắc chứng cứ và hành xử chính trực. Hãy nhìn xem từng lựa chọn có hệ quả gì với những người liên quan.'],
    REVERSED: ['thiên vị;rắc rối;khắc nghiệt', 'Một phán xét có thể bị lệch vì định kiến hoặc cách áp dụng quy tắc quá khắc nghiệt. Nếu việc đang phức tạp, hãy rà lại bằng chứng và tiêu chí đánh giá.'],
  },
  'the-hanged-man': {
    UPRIGHT: ['hy sinh;thử thách;nhìn khác đi', 'Người Treo Ngược chấp nhận ở yên trong một tư thế khác thường. Khoảng dừng hoặc sự hy sinh có chủ đích có thể đem lại một cách nhìn sáng suốt hơn.'],
    REVERSED: ['vị kỷ;áp lực đám đông;mối lợi riêng', 'Khi mối lợi riêng hoặc áp lực của đám đông lấn át, việc mình chấp nhận hy sinh dễ mất ý nghĩa. Hãy xem ai thực sự được lợi từ sự nhượng bộ đó.'],
  },
  death: {
    UPRIGHT: ['khép lại;kết thúc;chuyển tiếp', 'Lá này nói về sự kết thúc của một giai đoạn, thói quen hoặc cách sống đã đi tới giới hạn. Chấp nhận đoạn kết tạo chỗ cho một chặng khác.'],
    REVERSED: ['trì trệ;tê liệt;nản lòng', 'Tình thế như đứng yên vì quán tính hoặc vì mình đã nản lòng. Có thể bắt đầu bằng việc nhận ra phần nào đã kết thúc mà mình vẫn đang níu giữ.'],
  },
  temperance: {
    UPRIGHT: ['điều độ;tiết kiệm;điều hòa', 'Dòng nước giữa hai cốc gợi cách phối hợp các phần theo tỷ lệ vừa phải. Kiên nhẫn điều chỉnh và quản lý nguồn lực giúp chúng đi cùng nhau.'],
    REVERSED: ['rạn nứt;xung đột lợi ích;phối hợp lệch', 'Những lợi ích khó dung hòa hoặc một sự kết hợp thiếu ăn ý đang làm công việc rời rạc. Hãy xác định phần nào cần bớt hoặc cần sắp xếp lại.'],
  },
  'the-devil': {
    UPRIGHT: ['ràng buộc;sức ép;cường độ', 'Sợi xích của Ác Quỷ gợi sức ép của một ràng buộc hoặc ham muốn mạnh. Hãy nhận ra điều gì đang chi phối mình và kéo theo nỗ lực quá sức.'],
    REVERSED: ['mù quáng;yếu lòng;nhỏ nhen', 'Cách đọc của Waite nhấn mạnh điểm yếu và sự mù quáng trước ảnh hưởng có hại. Hãy xem mình đang làm ngơ trước mắt xích nào của vấn đề.'],
  },
  'the-tower': {
    UPRIGHT: ['biến cố;sụp đổ;đổ vỡ bất ngờ', 'Cú sét đánh vào tháp gợi biến cố bất ngờ làm một cấu trúc lung lay hoặc sụp đổ. Việc trước mắt là xác định điều gì còn đứng vững.'],
    REVERSED: ['sức ép hạn chế;dư chấn;áp chế', 'Biến động có thể diễn ra ở mức nhẹ hơn, hoặc để lại cảm giác bị giữ trong hoàn cảnh ngột ngạt. Hãy nhìn xem quyền lựa chọn của mình đang bị giới hạn ở đâu.'],
  },
  'the-star': {
    UPRIGHT: ['hy vọng;triển vọng;hồi sức', 'Hình ảnh nước được rót dưới trời sao gợi hy vọng và triển vọng sáng hơn. Waite cũng ghi nhận cách đọc về mất mát, vì vậy bối cảnh của các lá bên cạnh rất đáng chú ý.'],
    REVERSED: ['kiêu ngạo;bất lực;kỳ vọng quá cao', 'Sự kiêu ngạo hoặc cảm giác bất lực có thể khiến triển vọng trước mắt trở nên khó nắm bắt. Hãy đối chiếu kỳ vọng với phần việc mình thực sự làm được.'],
  },
  'the-moon': {
    UPRIGHT: ['mơ hồ;lo âu;lầm tưởng', 'Con đường dưới ánh trăng làm sự việc khó nhìn rõ. Cảm giác bất an, tin đồn hoặc thông tin đánh lạc hướng đều là lý do để kiểm chứng trước khi hành động.'],
    REVERSED: ['thiếu ổn định;im lặng;nhầm lẫn còn sót', 'Sự nhầm lẫn hoặc che giấu có thể nhẹ đi nhưng tình thế vẫn thiếu ổn định. Chỗ còn im lặng cần được xác minh trước khi mình yên tâm.'],
  },
  'the-sun': {
    UPRIGHT: ['niềm vui;mãn nguyện;hạnh phúc', 'Mặt Trời gợi niềm vui giản dị, sự mãn nguyện và hạnh phúc có thể nhận ra trong đời sống. Một mối gắn kết thuận hòa cũng là hình ảnh của lá này.'],
    REVERSED: ['niềm vui dịu hơn;hài lòng vừa phải;thuận lợi nhỏ', 'Ánh sáng của Mặt Trời vẫn hiện diện ở mức nhẹ hơn. Có thể tìm thấy sự hài lòng trong một thuận lợi nhỏ hoặc một niềm vui chưa trọn vẹn.'],
  },
  judgement: {
    UPRIGHT: ['đổi vị thế;đổi mới;kết quả', 'Tiếng kèn của Phán Xét báo hiệu một sự thức tỉnh và đổi mới. Một việc đã đi đến kết quả có thể khiến mình nhìn lại vai trò của mình và bước sang vị thế khác.'],
    REVERSED: ['chần chừ;cân nhắc;phán định', 'Sự thiếu quyết đoán dễ kéo dài lúc phải đưa ra phán định. Lá này cũng nhấn mạnh chính quá trình cân nhắc trước khi đi đến quyết định.'],
  },
  'the-world': {
    UPRIGHT: ['hoàn thành;thành quả;dịch chuyển', 'Vòng hoa của Thế Giới gợi một chu kỳ đã hoàn thành và thành quả xứng đáng. Lá này còn liên hệ với hành trình hoặc sự thay đổi nơi chốn.'],
    REVERSED: ['trì trệ;cố định;mắc kẹt', 'Nếp cũ giữ tình thế đứng yên và làm chậm việc khép lại một chu kỳ. Hãy nhận ra điều gì đang bị giữ cố định lâu hơn cần thiết.'],
  },

  'ace-of-wands': {
    UPRIGHT: ['khởi sự;sáng tạo;phát kiến', 'Cây gậy mới nhú lá tượng trưng cho sức sáng tạo và nguồn lực để khởi sự. Một ý tưởng có thể thành hình khi mình bắt tay vào thử.'],
    REVERSED: ['suy giảm;khởi sự hụt hơi;niềm vui lu mờ', 'Một khởi đầu có thể mất đà hoặc niềm vui ban đầu bị lu mờ. Hãy xem nguồn lực nào đang cạn trước khi cố vực dậy sáng kiến.'],
  },
  'two-of-wands': {
    UPRIGHT: ['tầm nhìn;thành tựu;băn khoăn', 'Người cầm quả địa cầu nhìn ra xa từ nơi mình đã gây dựng. Thành tựu và vị thế có thể đi cùng băn khoăn về hướng đi tiếp theo.'],
    REVERSED: ['bất ngờ;ngỡ ngàng;nỗi lo', 'Một diễn biến bất ngờ có thể khơi lên cả tò mò lẫn nỗi lo. Hãy để cảm xúc lắng xuống trước khi quyết định mình sẽ đi về hướng nào.'],
  },
  'three-of-wands': {
    UPRIGHT: ['mở rộng;giao thương;hợp tác', 'Những con tàu ra khơi gợi công việc đã có nền tảng để mở rộng. Trao đổi và hợp tác với người có năng lực có thể đưa nỗ lực đi xa hơn.'],
    REVERSED: ['khó khăn lắng xuống;qua trở ngại;hết nhọc nhằn', 'Một đợt khó khăn hoặc thất vọng có thể đang đi đến hồi kết. Khi sức ép lắng xuống, hãy nhìn lại phần việc đã được tháo gỡ.'],
  },
  'four-of-wands': {
    UPRIGHT: ['sum họp;an ổn;hòa thuận', 'Vòng hoa trên bốn cây gậy gợi nơi trú yên, sự hòa thuận và dịp mừng công. Có thể dừng lại để tận hưởng thành quả đã gây dựng cùng nhau.'],
    REVERSED: ['thịnh vượng;niềm vui;vun đắp', 'Niềm vui và sự thịnh vượng vẫn là trọng tâm ở chiều ngược. Lá này gợi việc vun đắp hoặc làm đẹp thêm một nơi chốn đang đem lại sự an ổn.'],
  },
  'five-of-wands': {
    UPRIGHT: ['cạnh tranh;cọ xát;thử sức', 'Những cây gậy đan nhau như một cuộc đấu tập. Lá này gợi sự ganh đua nhiều nỗ lực, nơi mình có thể thử sức và nhận ra cách phối hợp tốt hơn.'],
    REVERSED: ['tranh chấp;mâu thuẫn;mánh khóe', 'Cuộc ganh đua có thể chuyển thành tranh cãi, mâu thuẫn kéo dài hoặc dùng mánh khóe. Hãy xác định điểm bất đồng cụ thể trước khi tranh luận thêm.'],
  },
  'six-of-wands': {
    UPRIGHT: ['chiến thắng;tin vui;được công nhận', 'Người cưỡi ngựa đội vòng nguyệt quế gợi chiến thắng hoặc tin tốt được công bố. Nỗ lực đã qua có thể được ghi nhận và đem lại niềm vui như mong đợi.'],
    REVERSED: ['lo ngại;thiếu trung thành;chậm trễ', 'Việc chờ một kết quả có thể kéo dài vì lo ngại hoặc vì người đồng hành không giữ cam kết. Hãy kiểm tra nơi mình đang đặt niềm tin.'],
  },
  'seven-of-wands': {
    UPRIGHT: ['giữ vị thế;can đảm;thương lượng', 'Người đứng trên cao có lợi thế dù phải đối mặt với nhiều phía. Lá này nói về sự can đảm bảo vệ lập trường, kể cả trong cạnh tranh và thương lượng.'],
    REVERSED: ['bối rối;lo âu;thiếu quyết đoán', 'Sức ép từ nhiều phía dễ làm mình bối rối và chần chừ. Hãy chọn điều cần bảo vệ trước khi quyết định đáp lại từng ý kiến.'],
  },
  'eight-of-wands': {
    UPRIGHT: ['tốc độ;tin đến nhanh;sắp tới đích', 'Tám cây gậy đang bay về đích. Tin tức hoặc công việc đã khởi động có thể tiến nhanh, đòi hỏi mình sẵn sàng đón diễn biến tới.'],
    REVERSED: ['ghen tuông;bất hòa;cắn rứt', 'Ở chiều ngược, sức bật của những cây gậy có thể thành lời qua tiếng lại. Ghen tuông, cắn rứt hoặc bất hòa trong nhà là điều cần được nói rõ.'],
  },
  'nine-of-wands': {
    UPRIGHT: ['phòng thủ;bền bỉ;tạm hoãn', 'Người gác chống gậy và chuẩn bị đối diện sức ép. Lá này gợi sức chịu đựng và khả năng giữ vững vị trí, dù có thể phải tạm dừng hoặc chờ thêm.'],
    REVERSED: ['trở ngại;nghịch cảnh;phòng tuyến chịu sức ép', 'Các trở ngại đang đặt khả năng chống đỡ của mình dưới sức ép. Hãy nhìn xem phòng tuyến nào cần củng cố và nơi nào có thể xin hỗ trợ.'],
  },
  'ten-of-wands': {
    UPRIGHT: ['gánh nặng;quá tải;cái giá của thành công', 'Người ôm cả mười cây gậy oằn mình dưới sức nặng. Thành quả hoặc trách nhiệm đã nhận có thể trở thành gánh quá lớn nếu mình ôm hết.'],
    REVERSED: ['khó khăn;việc trái ý;khuất tất', 'Gánh nặng phức tạp hơn vì những việc trái ý hoặc những vướng mắc chưa được nói rõ. Tháo gỡ từng đầu việc giúp mình thấy điều gì đang làm tình thế khó thêm.'],
  },
  'page-of-wands': {
    UPRIGHT: ['sứ giả;tin mới;tin cậy', 'Tiểu Đồng đứng như sắp loan báo một điều lạ. Lá này gợi tin mới, đôi khi từ gia đình hoặc từ một người đưa tin có thiện chí.'],
    REVERSED: ['tin bất lợi;do dự;thiếu ổn định', 'Thông báo đến có thể gây bất an, trong khi mình vẫn phân vân phải làm gì. Hãy xác minh tin trước khi để sự do dự kéo dài.'],
  },
  'knight-of-wands': {
    UPRIGHT: ['khởi hành;dịch chuyển;nhanh nhẹn', 'Kỵ Sĩ thúc ngựa lên đường. Lá này gợi một chuyến đi, sự rời chỗ ở hoặc thay đổi diễn ra với nhịp nhanh và khí thế mạnh.'],
    REVERSED: ['gián đoạn;chia rẽ;bất hòa', 'Đà đi tới bị ngắt vì chia rẽ hoặc bất đồng. Một chuyến đi hay kế hoạch đang chạy có thể cần tạm dừng để xử lý điểm đứt gãy.'],
  },
  'queen-of-wands': {
    UPRIGHT: ['ấm áp;sức hút;thuận lợi kinh doanh', 'Hoàng Hậu Gậy gợi một tính cách ấm áp, cuốn hút và có thiện chí. Sự tự tin và khả năng thu hút người khác có thể hỗ trợ công việc.'],
    REVERSED: ['biết vun vén;đối kháng;ghen tị', 'Sự tháo vát và sẵn lòng giúp đỡ vẫn có thể hiện diện. Khi bối cảnh có đối kháng, hãy để ý ghen tị hoặc thiện chí bị dùng để che giấu động cơ khác.'],
  },
  'king-of-wands': {
    UPRIGHT: ['chính trực;nhiệt thành;có trách nhiệm', 'Vua Gậy gợi một người nhiệt thành, thân thiện và coi trọng chữ tín. Ảnh hưởng của họ đến từ lối cư xử có trách nhiệm và ngay thẳng.'],
    REVERSED: ['nghiêm nghị;kỷ luật;khoan dung', 'Sự nghiêm nghị có thể đi cùng ý tốt và lòng khoan dung. Lá này gợi cách giữ chuẩn mực chặt chẽ mà vẫn dành chỗ cho hoàn cảnh của người khác.'],
  },

  'ace-of-cups': {
    UPRIGHT: ['niềm vui;nuôi dưỡng;đầy lòng', 'Chiếc cốc tràn nước gợi niềm vui, sự mãn nguyện và nguồn nuôi dưỡng rộng mở. Điều chân thành có thể làm một nơi chốn hay mối quan hệ trở nên ấm áp.'],
    REVERSED: ['bất ổn;đổi thay;thiếu chân thành', 'Chiếc cốc từng đầy có thể xáo động vì đổi thay hoặc thiếu chân thành. Hãy xem điều gì đang làm cảm giác an yên mất chỗ dựa.'],
  },
  'two-of-cups': {
    UPRIGHT: ['tương hợp;gắn kết;đồng lòng', 'Hai người nâng cốc với nhau, gợi sự thu hút, tình bạn và thiện chí có qua có lại. Một sự kết hợp có thể nảy nở khi hai phía thật lòng đáp lời.'],
    REVERSED: ['đam mê;cảm xúc mãnh liệt;sức hút', 'Waite bổ sung đam mê cho chiều ngược của lá này. Sức hút có thể rất mạnh, vì vậy hãy để ý mức độ cảm xúc đang chi phối cách hai bên đáp lại nhau.'],
  },
  'three-of-cups': {
    UPRIGHT: ['ăn mừng;viên mãn;an ủi', 'Ba chiếc cốc nâng lên đánh dấu một việc kết thúc thuận lợi. Niềm vui được sẻ chia cũng có thể đem lại sự an ủi sau một giai đoạn khó khăn.'],
    REVERSED: ['hoàn tất nhanh;mải vui;quá chén', 'Một việc có thể được thúc nhanh tới hồi kết. Hình ảnh cuộc vui ở chiều ngược cũng nhắc tới lúc mình đi quá giới hạn trong hưởng thụ.'],
  },
  'four-of-cups': {
    UPRIGHT: ['chán chường;bão hòa;bỏ qua lời mời', 'Người ngồi dưới cây mải nhìn ba chiếc cốc trước mặt đến mức hờ hững với cốc đang được đưa tới. Sự chán chường có thể làm một lời mời mới khó lọt vào mắt mình.'],
    REVERSED: ['điều mới;học hỏi;quan hệ mới', 'Điều mới có thể đánh thức sự quan tâm, từ một bài học đến một mối quan hệ vừa xuất hiện. Lá này gợi lúc mình sẵn sàng đón nhận trải nghiệm khác.'],
  },
  'five-of-cups': {
    UPRIGHT: ['mất mát;thất vọng;điều còn lại', 'Ba cốc đã đổ, hai cốc vẫn đứng sau lưng người đang buồn. Lá này thừa nhận điều đã mất và nhắc mình còn có gì để nương vào.'],
    REVERSED: ['tin tức;trở về;nối lại liên hệ', 'Tin tức, sự trở về hoặc một liên hệ cũ có thể thay đổi cách mình nhìn vào chuyện đã mất. Hãy xem lời hẹn nối lại có cơ sở thực tế đến đâu.'],
  },
  'six-of-cups': {
    UPRIGHT: ['hoài niệm;tuổi thơ;kỷ niệm đẹp', 'Những chiếc cốc đầy hoa trong khu vườn cũ gợi tình cảm và niềm vui từ ký ức. Điều đã qua có thể đem lại sự dịu dàng cho hiện tại.'],
    REVERSED: ['đổi mới;tương lai;điều sắp đến', 'Sự chú ý chuyển khỏi ký ức sang tương lai gần. Lá này gợi một sự đổi mới hoặc điều sắp diễn ra để mình hướng tới.'],
  },
  'seven-of-cups': {
    UPRIGHT: ['tưởng tượng;viễn cảnh;thiếu thực chất', 'Bảy chiếc cốc hiện ra với đủ hình ảnh cuốn hút. Có nhiều viễn cảnh để suy nghĩ, nhưng chúng vẫn cần được thử bằng điều kiện thực tế.'],
    REVERSED: ['ý muốn;quyết tâm;kế hoạch', 'Mong muốn bắt đầu có hình dạng rõ hơn khi mình chọn một việc để theo đuổi. Quyết tâm và một kế hoạch cụ thể giúp biến hình dung thành hành động.'],
  },
  'eight-of-cups': {
    UPRIGHT: ['rời đi;thôi gắn bó;giảm ý nghĩa', 'Người lữ hành bỏ lại những chiếc cốc từng có ý nghĩa. Một việc có thể đã suy giảm hoặc nhẹ cân hơn mình từng nghĩ, khiến việc rời đi trở nên hợp lý.'],
    REVERSED: ['hân hoan;mãn nguyện;tiệc vui', 'Ở chiều ngược, Waite nhấn mạnh niềm vui lớn, sự mãn nguyện và dịp ăn mừng. Hãy để ý điều gì đáng tận hưởng trọn vẹn ở hiện tại.'],
  },
  'nine-of-cups': {
    UPRIGHT: ['hài lòng;thuận lợi;mãn nguyện', 'Nhân vật ngồi trước những chiếc cốc đã đầy, hài lòng với điều mình có. Lá này gợi sự thỏa nguyện, thuận lợi và niềm vui khi một ước mong được đáp ứng.'],
    REVERSED: ['thành thật;trung thành;điều chưa trọn', 'Waite ghi nhận sự thành thật và lòng trung thành, đồng thời nêu cách đọc về sai sót hoặc điều chưa hoàn hảo. Hãy nhìn rõ mình hài lòng ở điểm nào và còn vướng ở đâu.'],
  },
  'ten-of-cups': {
    UPRIGHT: ['mái ấm;hòa hợp;an lòng', 'Cầu vồng cốc phủ lên khung cảnh gia đình, gợi sự yên lòng, tình yêu và tình bạn bền chặt. Giá trị nằm ở cảm giác được an trú cùng nhau.'],
    REVERSED: ['hòa khí mong manh;phẫn uất;xung đột', 'Sự yên ổn bề ngoài có thể che một nỗi bực tức hoặc xung đột trong mái ấm. Hãy để ý điều gì khiến mọi người khó thật lòng với nhau.'],
  },
  'page-of-cups': {
    UPRIGHT: ['tin nhắn;chiêm nghiệm;tưởng tượng', 'Con cá hiện lên trong cốc gợi một hình dung bất ngờ thành hình. Lá này nói về tin nhắn, sự suy ngẫm hoặc một người trẻ có thiện chí giúp mình.'],
    REVERSED: ['mê đắm;bị quyến dụ;vẻ ngoài đánh lừa', 'Cảm tình mạnh dễ kéo mình về phía điều có vẻ hấp dẫn. Hãy để ý sự quyến dụ hoặc vẻ ngoài bóng bẩy có thể khiến mình phán đoán sai.'],
  },
  'knight-of-cups': {
    UPRIGHT: ['lời mời;đề nghị;tiến tới', 'Kỵ Sĩ mang cốc đến gần với dáng điềm đạm. Lá này gợi một lời mời, lời đề nghị hoặc người chủ động tiến tới bằng thiện chí.'],
    REVERSED: ['mưu mẹo;hai mặt;lời mời thiếu thật lòng', 'Một lời mời khéo léo có thể giấu điều khoản hoặc động cơ khác. Hãy kiểm tra lời hứa bằng hành động và thỏa thuận cụ thể.'],
  },
  'queen-of-cups': {
    UPRIGHT: ['thấu cảm;tận tâm;trực giác', 'Hoàng Hậu chăm chú nhìn chiếc cốc, gợi sự thấu cảm và trí tuệ đi cùng tình thương. Lá này còn nhấn mạnh sự tận tâm được thể hiện qua hành động.'],
    REVERSED: ['lòng tin thiếu chắc;tình cảm khó đoán;thiếu nhất quán', 'Cách đọc chiều ngược của Waite có nhiều dị bản, trong đó có người nổi bật nhưng khó đặt lòng tin. Hãy quan sát sự nhất quán giữa cách họ bày tỏ tình cảm và cách họ hành xử.'],
  },
  'king-of-cups': {
    UPRIGHT: ['trách nhiệm;công tâm;trí sáng tạo', 'Vua Cốc ngồi vững trên biển, gợi một người có trách nhiệm, công tâm và sẵn lòng giúp đỡ. Trí sáng tạo và cách ứng xử bình tĩnh giúp họ giữ vững vai trò.'],
    REVERSED: ['hai mặt;bất công;lợi dụng', 'Người có vị thế có thể lợi dụng lòng tin hoặc xử sự bất công. Hãy xem sự giúp đỡ có kèm đòi hỏi quá đáng hay không.'],
  },

  'ace-of-swords': {
    UPRIGHT: ['quyết liệt;chiến thắng;sức mạnh', 'Thanh kiếm đội vương miện gợi chiến thắng bằng sức mạnh và quyết tâm. Một quyết định dứt khoát có thể mở đường, đồng thời tạo sức ép lớn.'],
    REVERSED: ['sức mạnh quá mức;hệ quả;xung đột leo thang', 'Cùng một sức mạnh có thể để lại hậu quả nặng nề khi được dùng quá mức. Hãy cân nhắc tác động trước khi đẩy cuộc đối đầu xa hơn.'],
  },
  'two-of-swords': {
    UPRIGHT: ['cân bằng mong manh;đình chiến;giữ thế', 'Hai thanh kiếm được giữ cân bằng trong khi người cầm vẫn bịt mắt. Một sự hòa hoãn có thể duy trì, dù đôi bên còn dè chừng và chưa thấy toàn cảnh.'],
    REVERSED: ['giả dối;hai mặt;thất tín', 'Thế cân bằng bị đe dọa khi có thông tin sai, lời nói hai mặt hoặc thất tín. Hãy kiểm tra điều hai bên thực sự đã thống nhất.'],
  },
  'three-of-swords': {
    UPRIGHT: ['chia ly;đổ vỡ;đau lòng', 'Ba thanh kiếm xuyên qua trái tim dưới mưa, gợi nỗi đau của xa cách, chia ly hoặc một sự đổ vỡ. Dành thời gian gọi đúng tên điều đang khiến mình đau lòng.'],
    REVERSED: ['rối trí;sai lầm;mất mát', 'Nỗi đau có thể đi kèm suy nghĩ rối bời, sao nhãng hoặc những nhận định sai. Gỡ từng chuyện một giúp mình thấy rõ mất mát nào cần được nhìn nhận.'],
  },
  'four-of-swords': {
    UPRIGHT: ['tĩnh dưỡng;rút lui;một mình', 'Tư thế nằm yên của người hiệp sĩ gợi thời gian lui về, tĩnh dưỡng và ở một mình. Một khoảng lặng có chủ đích cho mình cơ hội hồi sức.'],
    REVERSED: ['tính trước;tiết kiệm;thận trọng', 'Kết quả khả quan có thể đến từ cách thu xếp chừng mực và biết phòng xa. Hãy dùng khoảng lặng để tính việc và giữ nguồn lực cần thiết.'],
  },
  'five-of-swords': {
    UPRIGHT: ['mất mát;mất thể diện;cái giá của thắng lợi', 'Người giữ kiếm đứng nhìn những người thua cuộc rời đi. Lá này gợi một cuộc thắng thua để lại tổn thất hoặc mất thể diện cho những người liên quan.'],
    REVERSED: ['nỗi buồn;hậu quả;tổn thất còn lại', 'Dư âm của xung đột vẫn còn, nhất là nỗi buồn và phần mất mát cần được thừa nhận. Hãy nhìn xem cuộc đối đầu đã để lại điều gì.'],
  },
  'six-of-swords': {
    UPRIGHT: ['qua bờ;chuyến đi;lối đi khả thi', 'Người lái đò đưa hành khách sang bờ bên kia. Lá này gợi một cuộc dịch chuyển hoặc một lối đi thiết thực giúp đưa tình thế qua chặng hiện tại.'],
    REVERSED: ['bộc bạch;thú nhận;công khai', 'Một điều giữ riêng có thể cần được nói ra hoặc công khai. Lời bộc bạch có thể là bước cần thiết để hiểu chuyện gì đang diễn ra.'],
  },
  'seven-of-swords': {
    UPRIGHT: ['mưu tính;thử vận;kế hoạch dễ hỏng', 'Người mang kiếm đi để lại hai thanh phía sau. Lá này gợi một kế hoạch khéo hoặc kín, kèm nguy cơ tranh cãi và thất bại nếu bỏ sót phần quan trọng.'],
    REVERSED: ['lời khuyên;chỉ dẫn;đồn thổi', 'Một lời chỉ dẫn tốt có thể giúp mình nhìn ra chỗ hở của kế hoạch. Hãy phân biệt lời khuyên có căn cứ với chuyện đồn thổi.'],
  },
  'eight-of-swords': {
    UPRIGHT: ['bị kìm giữ;khủng hoảng;chỉ trích', 'Người bị bịt mắt đứng giữa các thanh kiếm, tượng trưng cho một tình thế bó buộc. Xung đột hoặc lời chỉ trích có thể làm mình khó thấy lối ra còn khả thi.'],
    REVERSED: ['bất an;chống đối;chuyện ngoài dự liệu', 'Một trở ngại hoặc sự chống đối ngoài dự liệu có thể làm tình thế thêm bất an. Hãy tính đến phần việc mình chưa chuẩn bị trước.'],
  },
  'nine-of-swords': {
    UPRIGHT: ['mất ngủ;tuyệt vọng;thất vọng', 'Người ngồi ôm mặt trên giường gợi những đêm bị đè nặng bởi buồn bã hoặc thất vọng. Hãy để ý điều mình đang day dứt một mình.'],
    REVERSED: ['nghi ngờ;xấu hổ;nỗi sợ có căn nguyên', 'Nỗi nghi ngờ, xấu hổ hoặc một lo ngại có nguyên do có thể khiến mình thu mình lại. Hãy phân biệt nỗi sợ có căn cứ với điều mình chỉ đang hình dung.'],
  },
  'ten-of-swords': {
    UPRIGHT: ['đau đớn;kiệt quệ;cú gục ngã', 'Nhân vật ngã xuống gợi một cú gục ngã, đau đớn hoặc cảm giác đã chạm đáy. Hãy thừa nhận mức độ tổn thương và dành chỗ để hồi sức.'],
    REVERSED: ['thuận lợi tạm thời;lợi thế ngắn hạn;cơ hội hồi phục', 'Một lợi thế hoặc kết quả thuận lợi có thể xuất hiện trong thời gian ngắn. Lá này gợi tận dụng cơ hội đó vì điều kiện hiện tại có thể không kéo dài.'],
  },
  'page-of-swords': {
    UPRIGHT: ['cảnh giác;quan sát;xem xét', 'Tiểu Đồng cầm kiếm và nhìn quanh, sẵn sàng phát hiện biến động. Lá này gợi việc quan sát, thẩm tra hoặc giám sát kỹ thông tin.'],
    REVERSED: ['dò xét;thiếu chuẩn bị;bất ngờ', 'Sự cảnh giác có thể thành dò xét quá mức, trong khi điều quan trọng lại đến bất ngờ. Hãy chuẩn bị cho việc mình chưa dự tính.'],
  },
  'knight-of-swords': {
    UPRIGHT: ['quả cảm;nhanh trí;đối đầu', 'Kỵ Sĩ lao tới với kiếm rút sẵn, gợi kỹ năng, sự quả cảm và khả năng tự vệ. Nhịp hành động mạnh cũng dễ đẩy sự việc tới đối đầu.'],
    REVERSED: ['liều lĩnh;thiếu năng lực;quá đà', 'Tốc độ và quyết liệt dễ biến thành liều lĩnh khi mình chưa đủ khả năng xử lý hệ quả. Hãy kiểm tra mức chuẩn bị trước khi lao vào.'],
  },
  'queen-of-swords': {
    UPRIGHT: ['từng trải;xa cách;nỗi buồn', 'Gương mặt nghiêm của Hoàng Hậu gợi người từng quen với chia cách và nỗi buồn. Lá này nhấn mạnh những thiếu vắng đã làm mình trở nên dè dặt.'],
    REVERSED: ['ác ý;định kiến;lừa dối', 'Sự nghiêm khắc có thể biến thành định kiến, lời dùng để làm đau hoặc sự lừa dối. Hãy rà lại động cơ và lời lẽ trước khi phán xét.'],
  },
  'king-of-swords': {
    UPRIGHT: ['phán đoán;quyền lực;luật lệ', 'Vua Kiếm cầm biểu tượng của quyền phán định. Lá này gợi năng lực xét đoán, quyền hạn và trách nhiệm dùng nguyên tắc để ra quyết định.'],
    REVERSED: ['tàn nhẫn;ác ý;lạm dụng quyền hạn', 'Quyền phán định có thể bị dùng một cách tàn nhẫn hoặc có ác ý. Hãy xem ai đang nắm quyền và quyền đó được sử dụng ra sao.'],
  },

  'ace-of-pentacles': {
    UPRIGHT: ['đủ đầy;lộc vật chất;thỏa lòng', 'Đồng xu được đưa ra như một phần lộc, gợi đủ đầy và thỏa lòng trong đời sống vật chất. Hãy nhìn vào nguồn lực hoặc sự thuận tiện hiện đang có trong tay.'],
    REVERSED: ['mặt trái của của cải;tin xấu;lợi ích cần xem lại', 'Sự sung túc vẫn có thể hiện diện, nhưng cách đạt được hoặc sử dụng của cải có thể dẫn tới hệ quả xấu. Hãy xem phần lợi trước mắt có đi cùng cái giá nào.'],
  },
  'two-of-pentacles': {
    UPRIGHT: ['xoay xở;vui chơi;xáo động', 'Người nhảy múa xoay hai đồng xu trong vòng dây. Hình ảnh gợi sự linh hoạt và vui chơi, đồng thời có chỗ cho tin tức hoặc việc phát sinh làm nhịp sống xáo động.'],
    REVERSED: ['gượng vui;thư từ;giấy tờ trao đổi', 'Có thể mình đang cố tỏ ra vui vẻ trong khi phải xoay xở. Waite cũng liên hệ chiều ngược với thư từ và giấy tờ, nên hãy đọc kỹ điều được ghi lại.'],
  },
  'three-of-pentacles': {
    UPRIGHT: ['tay nghề;lao động;danh tiếng', 'Người thợ đã qua thời học việc và đang thực hiện một công trình thật. Lá này gợi tay nghề được vận dụng nghiêm túc và có thể được ghi nhận.'],
    REVERSED: ['chất lượng tầm thường;non tay;tiểu tiết', 'Tay nghề chưa chín hoặc cách làm vụn vặt có thể kéo chất lượng công việc xuống. Hãy xem phần nào cần được làm lại cho chắc.'],
  },
  'four-of-pentacles': {
    UPRIGHT: ['giữ của;tài sản;nền tảng sở hữu', 'Nhân vật ôm chặt đồng xu mình có. Lá này gợi sự bảo toàn tài sản, cảm giác an toàn từ sở hữu hoặc của cải được trao lại.'],
    REVERSED: ['chờ đợi;trì hoãn;cản trở', 'Việc giữ hoặc sử dụng nguồn lực có thể bị đình lại vì chậm trễ hoặc gặp sự phản đối. Hãy kiểm tra nguyên nhân khiến mọi việc còn treo.'],
  },
  'five-of-pentacles': {
    UPRIGHT: ['thiếu thốn;khó khăn vật chất;chật vật', 'Hai người đi qua cửa sổ sáng trong bão tuyết, gợi cảnh thiếu thốn hoặc khó khăn vật chất. Hãy xem nhu cầu thiết thực nào đang cần được đáp ứng trước.'],
    REVERSED: ['rối ren;bất hòa;phung phí', 'Khó khăn có thể đi cùng rối ren, bất hòa hoặc nguồn lực bị tiêu tán. Hãy nhận ra phần hỗn loạn nào đang khiến tình thế thêm chật vật.'],
  },
  'six-of-pentacles': {
    UPRIGHT: ['cho và nhận;quà tặng;hỗ trợ', 'Người cầm cân phân phát tiền cho người cần giúp. Lá này nói về quà tặng, hỗ trợ và cách cân nhắc việc chia sẻ nguồn lực mình đang có.'],
    REVERSED: ['tham muốn;ganh tị;ảo tưởng', 'Việc cho và nhận có thể bị chi phối bởi tham muốn, ganh tị hoặc kỳ vọng mơ hồ. Hãy xem động cơ thực sự phía sau cách chia phần.'],
  },
  'seven-of-pentacles': {
    UPRIGHT: ['đánh giá thành quả;tiền bạc;công sức', 'Người làm vườn dừng lại nhìn những đồng xu trên cây. Lá này hướng sự chú ý vào tiền bạc, trao đổi và giá trị đang hình thành từ công sức đã bỏ ra.'],
    REVERSED: ['lo về tiền;khoản cho vay;băn khoăn', 'Lá này nhấn mạnh nỗi lo về một khoản tiền định cho vay. Hãy làm rõ điều kiện hoàn trả và phần nguồn lực mình có thể xoay xở.'],
  },
  'eight-of-pentacles': {
    UPRIGHT: ['rèn nghề;công việc;tay nghề', 'Người thợ khắc từng đồng xu, thể hiện việc làm và kỹ năng được trau dồi qua thực hành. Sự tỉ mỉ ở giai đoạn chuẩn bị có thể nâng chất lượng về sau.'],
    REVERSED: ['tham vọng hụt;hám lợi;dùng sai kỹ năng', 'Tham vọng có thể đi chệch khi tay nghề được dùng cho mánh khóe hoặc lợi ích vội. Hãy nhìn lại mục đích của công việc và tiêu chuẩn mình đang giữ.'],
  },
  'nine-of-pentacles': {
    UPRIGHT: ['an toàn;thành tựu;sáng suốt', 'Khu vườn trù phú gợi thành quả, sự an toàn và khả năng hưởng giá trị đã gây dựng. Sự thận trọng và biết chọn lọc góp phần tạo nên nền tảng này.'],
    REVERSED: ['thiếu thiện chí;kế hoạch đổ bể;gian dối', 'Một dự định có thể mất giá trị vì gian dối hoặc thiếu thiện chí. Hãy xác minh lời cam kết trước khi dựa vào thành quả được hứa hẹn.'],
  },
  'ten-of-pentacles': {
    UPRIGHT: ['gia sản;nền tảng gia đình;di sản', 'Nhiều thế hệ tụ họp dưới cổng nhà, gợi gia sản, nguồn cội và điều được truyền lại. Thành quả được nhìn trong thời gian dài và trong bối cảnh gia đình.'],
    REVERSED: ['hên xui;mất mát;rủi ro tài sản', 'Sự ổn định của gia sản có thể bị thử thách bởi lựa chọn may rủi, thất thoát hoặc chuyện phân chia. Hãy nhìn rõ phần nguồn lực đang đặt vào rủi ro.'],
  },
  'page-of-pentacles': {
    UPRIGHT: ['học tập;chuyên tâm;quản lý', 'Tiểu Đồng chú tâm vào đồng xu đang nâng trước mặt. Lá này gợi việc học, suy xét và đem sự chuyên tâm vào một việc thực tế.'],
    REVERSED: ['hoang phí;xa xỉ;tin bất lợi', 'Nguồn lực dành cho việc thực tế có thể bị tiêu tán vào sự xa xỉ hoặc chuyện ngoài kế hoạch. Một tin bất lợi cũng có thể là dịp xem lại cách phân bổ.'],
  },
  'knight-of-pentacles': {
    UPRIGHT: ['trách nhiệm;đáng tin;hữu ích', 'Kỵ Sĩ trên con ngựa đi chậm gợi sự bền bỉ, ngay thẳng và ý thức trách nhiệm. Giá trị nằm ở việc làm hữu ích được thực hiện đều đặn.'],
    REVERSED: ['trì trệ;nản chí;cẩu thả', 'Nhịp chậm có thể biến thành trì trệ hoặc làm mình bỏ bê việc cần làm. Hãy xem sự nản chí đang ảnh hưởng tới trách nhiệm nào.'],
  },
  'queen-of-pentacles': {
    UPRIGHT: ['hào phóng;an toàn;sung túc', 'Hoàng Hậu nâng đồng xu giữa cảnh trù phú, gợi sự sung túc, an toàn và lòng hào phóng. Có thể dùng nguồn lực sẵn có để tạo điều kiện cho người khác.'],
    REVERSED: ['ngờ vực;bất an;chờ đợi', 'Cảm giác an toàn có thể lung lay vì ngờ vực hoặc vì việc quan trọng còn bỏ ngỏ. Hãy xem sự bất an bắt nguồn từ thiếu thông tin hay thiếu lòng tin.'],
  },
  'king-of-pentacles': {
    UPRIGHT: ['đầu óc thực tế;năng lực kinh doanh;thành công', 'Vua Đồng Xu gợi trí tuệ biết biến khả năng thành kết quả cụ thể. Lá này nhấn mạnh năng lực kinh doanh và sự vững vàng khi quản lý việc thực tế.'],
    REVERSED: ['tha hóa;yếu điểm;rủi ro', 'Năng lực thực tế có thể bị dùng sai khi sự vụ lợi lấn át trách nhiệm. Hãy nhận ra điểm yếu hoặc dấu hiệu tha hóa có thể gây nguy cho phần đã gây dựng.'],
  },
} as const satisfies Record<string, CardReadings>;
