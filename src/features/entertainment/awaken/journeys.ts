import { ambush, convoy, escort, final, guard, hold, hunt, piracy, raze, rescue, slay, storm, strike, supply, survive, toll, trek, type Gear, type Goal, type Style } from './goals';
import type { Biome, LayoutName } from './fields';
import type { Faction } from './arsenal';

// One war told from both sides. Every chapter has five missions, and what a
// mission tells is what happens on its map: posts along a road hold
// prisoners, a hunt counts down to a launch, a storm takes post after post.
export type Mission = readonly [name: string, layout: LayoutName, goal: Goal, style: Style, brief: string, outcome: string, extra?: Biome | Extra];
// What sets a mission apart: the season, what the army brings, whether it has
// a base, and whether the enemy has one.
export type Extra = { biome?: Biome; gear?: Gear; raid?: boolean; loose?: boolean };
export type Chapter = { name: string; biome: Biome; intro: string; missions: readonly [Mission, Mission, Mission, Mission, Mission] };
export type Journey = { name: string; prologue: string; finale: string; chapters: readonly Chapter[] };

const kc: Journey = {
  name: 'Ngọn Lửa Kháng Chiến',
  prologue: 'Liên Đoàn đánh thuế nước sông, hạt giống, muối và cả bếp lửa, rồi dùng tiền đó châm ngòi chiến tranh khắp thế giới. Từ một ngôi làng bên bến nước, có người đứng dậy.',
  finale: 'Liên Đoàn sụp đổ',
  chapters: [
    { name: 'Giọt Nước Tràn Ly', biome: 'jungle', intro: 'Làng Bến Nước phải trả tiền cho từng gánh nước sông. Ba năm trước, ai không trả nổi thì bị bắt đi. Năm nay làng không trả nữa.', missions: [
      ['Trạm Thuế Bờ Sông','bend',raze,'steady','Trạm thuế chặn khúc sông, mỗi gánh nước là một lần nộp tiền. Phá căn cứ của chúng, trả sông lại cho dân.','Dân làng ra sông gánh nước mà không ai đòi tiền. Lần đầu sau ba năm.'],
      ['Thóc Bị Tịch Thu','corners',supply(16,'rice'),'steady','Liên Đoàn thả thóc tịch thu xuống giữa rừng để máy bay tới gom. Giành lại từng thùng trước chúng.','Thóc về tới bếp. Thanh niên ba làng xin đi theo.'],
      ['Đoàn Xe Thu Thuế','valleys',ambush(6),'steady','Xe thuế từ khắp vùng đổ về tỉnh qua con đường này. Nấp trong rừng và chặn chúng lại.','Trên thùng xe là nồi đồng, xe đạp, cả một chiếc võng trẻ con. Mọi thứ được trả về từng nhà.'],
      ['Đồi Ba Cửa','gorge',hold(2,6),'steady','Ba con đèo dẫn vào vùng làng tự do. Giữ lấy hai để người già và trẻ nhỏ kịp sơ tán.','Đoàn sơ tán đi hết trong đêm, không ai bị bỏ lại.'],
      ['Giữ Làng','bastion',survive(8),'rush','Liên Đoàn không gửi người thu thuế nữa mà gửi lính. Giữ làng tới khi trời sáng.','Trời sáng, lá cờ vẫn bay trên mái làng. Tin thắng trận lan khắp rừng.'],
    ] },
    { name: 'Đồng Bằng Dậy Sóng', biome: 'plains', intro: 'Ở đồng bằng, gieo một hạt lúa cũng phải nộp thuế. Nông dân giấu hạt giống và cầm súng.', missions: [
      ['Thuế Hạt Giống','steppe',raze,'rush','Sở thuế ruộng đất vừa niêm phong mọi kho giống. Đánh sập nó trước mùa gieo.','Hạt giống được chia lại cho từng nhà, vừa kịp vụ mùa.'],
      ['Trại Nợ Thuế','delta',rescue(6,2),'steady','Ai nợ thuế bị nhốt ở hai trại giữa đồng. Diệt lính gác, mở cửa trại rồi đưa họ về.','Người đầu tiên bước ra hỏi đã tới mùa gặt chưa. Vẫn còn kịp.'],
      ['Bãi Vượt Cạn','fords',storm,'turtle','Ba đồn canh khóa các khúc sông cạn. Chiếm hết để quân ta qua bờ bên kia.','Quân ta qua sông trong tiếng reo của dân hai bờ.'],
      ['Thuế Muối','coast',raze,'steady','Làng chài phải mua lại chính hạt muối mình làm ra. Phá căn cứ ven biển, trả biển cho dân chài.','Dân chài góp thuyền. Kháng Chiến có những con tàu đầu tiên.',{ gear:'navy' }],
      ['Kho Bạc Tỉnh','fortress',raze,'turtle','Tiền thuế cả miền chất sau bức tường này. Phá thành và trả lại cho dân.','Dưới hầm kho bạc là một tấm bản đồ hành quân. Tiền thuế đang nuôi một cuộc chiến với cả thế giới.'],
    ] },
    { name: 'Tấm Bản Đồ Dưới Hầm', biome: 'jungle', intro: 'Tấm bản đồ vẽ đường tiến quân tới bảy nước. Cùng lúc đó, một giọng lạ bắt đầu gọi vào máy bộ đàm của ta.', missions: [
      ['Đài Nói Dối','narrows',strike('radar',1),'steady','Đài của Liên Đoàn loan tin làng ta tự đốt nhà mình. Phá đài để người ta còn nghe được chuyện thật.','Sóng im. Tối đó, giọng lạ lại gọi: "Tốt. Giờ tới lượt chúng ta nói."'],
      ['Bệnh Xá Dưới Tán Rừng','redoubt',guard('clinic',1,2,8),'rush','Thảo có bốn mươi người bị thương chưa đi được. Che cho bệnh xá tới khi ca mổ cuối xong.','Ca mổ xong lúc trời vừa sáng. Thảo ngủ gục trên ghế, tay vẫn cầm kéo.'],
      ['Đường Thuốc','gorge',escort(4,6),'steady','Thuốc phải qua con đèo có địch rình hai bên. Dọn đường và đưa đủ xe sang.','Xe đầu tiên tới nơi còn nóng máy. Thuốc vào thẳng phòng mổ.'],
      ['Chiếc Tăng Đổi Cờ','trek',trek(10,8),'steady','Cương, một lính tăng Liên Đoàn, cãi lệnh bắn vào làng và bị truy đuổi. Đón anh cùng đồng đội rồi rút khỏi vòng vây.','Cương xóa số hiệu trên tháp pháo, xin một lon sơn đỏ.'],
      ['Kẻ Truy Đuổi','maze',slay('marshal',1,13),'steady','Viên chỉ huy ra lệnh bắn làng đang ngồi trong xe chỉ huy phía sau chiến tuyến. Hạ hắn trước khi hắn được gọi về.','Trong xe có một tờ lệnh ký sẵn, chỉ chừa trống tên làng.'],
    ] },
    { name: 'Biển Không Của Riêng Ai', biome: 'plains', intro: 'Thuyền trưởng Hải bảo biển rộng thế mà Liên Đoàn chỉ chừa cho dân chài một cái cổng, có người đứng thu tiền.', missions: [
      ['Vịnh Đánh Cá','bay',hold(2,6),'steady','Hai bến trong vịnh là chỗ thuyền chài trú bão. Giữ chúng tới khi đoàn thuyền về đủ.','Đếm đi đếm lại vẫn đủ thuyền. Hải nướng cá đãi cả đơn vị.',{ gear:'navy' }],
      ['Tàu Chở Tiền','strait',piracy(5),'steady','Tiền thuế đi đường biển về thủ đô. Eo này hẹp, tàu hàng không quay đầu được.','Két sắt chìm ở chỗ nước nông. Lũ trẻ lặn vớt lên cả tuần chưa hết.',{ gear:'navy' }],
      ['Đảo Muối','islands',raze,'turtle','Hòn đảo này xay muối của cả miền rồi bán lại gấp mười. Đổ bộ và phá căn cứ của chúng.','Kho muối mở cửa. Từ hôm đó không ai phải xếp hàng mua muối.',{ gear:'navy' }],
      ['Chuyến Phà Tị Nạn','lagoon',convoy(4,6),'rush','Sáu chuyến phà chở người chạy loạn đang bị săn. Đưa họ qua phá.','Người cuối cùng bước lên bờ là một ông cụ ôm con gà. Ông không chịu bỏ nó lại.',{ gear:'navy' }],
      ['Cảng Bão','port',storm,'steady','Cảng này nuôi cả hạm đội tuần tra của địch. Chiếm từng cầu tàu trước khi bão vào.','Bão tới khi quân ta đã ngồi trong nhà kho uống trà. Tàu địch thì không được may như thế.'],
    ] },
    { name: 'Cát Nóng', biome: 'desert', intro: 'Theo tấm bản đồ, thống chế Varo đánh sa mạc trước tiên. Ở đó, bà Sa và ba mươi bộ tộc chỉ còn vài cái giếng.', missions: [
      ['Bão Cát','valleys',raze,'rush','Quân Varo tràn qua biên giới giữa cơn bão cát. Đánh vào căn cứ đầu cầu của chúng.','Mũi tiến công đầu tiên bị bẻ gãy. Dân sa mạc biết mình không đơn độc.'],
      ['Giếng Cuối Cùng','oasis',hold(2,6),'steady','Liên Đoàn đổ bê tông lấp giếng để ép các bộ tộc đi. Giữ lấy ốc đảo.','Bà Sa múc gáo nước đầu tiên đưa cho lính của ta. Bà bảo khách uống trước.'],
      ['Ba Mươi Bộ Tộc','steppe',supply(17,'relief'),'steady','Máy bay bạn thả hàng cứu trợ xuống sa mạc. Gom về trước khi địch tới đốt.','Ba mươi bộ tộc chia nhau từng thùng, không ai to tiếng. Họ cử ba mươi người đi theo ta.'],
      ['Tù Nhân Của Cát','highland',rescue(8,3),'turtle','Những người giữ giếng bị nhốt trong ba trại giữa khe núi. Đưa họ về với gia đình.','Có đứa bé không nhận ra cha mình vì râu ông dài quá. Rồi nó nhận ra giọng.',{ gear:'foot' }],
      ['Pháo Đài Cát','fortress',raze,'turtle','Varo dựng thành ngay trên mạch nước lớn nhất. Phá nó thì mọi giếng đều đầy lại.','Tường đổ, nước dâng. Cả sa mạc nghe tiếng nước chảy suốt đêm.'],
    ] },
    { name: 'Bầu Trời Cũng Có Giá', biome: 'desert', intro: 'Máy bay Liên Đoàn thả bom rồi gửi hóa đơn tiền bom. Kháng Chiến cần đôi cánh của mình.', missions: [
      ['Đường Băng Bỏ Hoang','steppe',toll('air',12),'air','Ta vừa sửa xong một đường băng cũ và chúng đã biết. Bắn rơi mười hai chiếc để chúng thôi bén mảng.','Trời quang. Đám trẻ nhặt vỏ đạn làm chuông gió.',{ gear:'air' }],
      ['Cao Nguyên Không Đường','mesa',strike('radar',3),'air','Ba trạm radar nằm trên đỉnh núi, vách đứng bốn phía, xe không lên được. Chỉ có đường bay.','Radar tắt. Từ nay ta cất cánh mà chúng không biết trước.',{ gear:'air' }],
      ['Nhà Máy Cánh Quạt','corners',supply(17,'parts'),'steady','Muốn có thêm trực thăng thì cần linh kiện. Hàng rơi khắp thung lũng, ai nhanh thì được.','Chiếc trực thăng lắp từ đồ nhặt cất cánh lần đầu. Nó hơi nghiêng, nhưng vẫn bay.'],
      ['Pháo Đài Bay','narrows',slay('gunship'),'air','Chiếc máy bay lớn nhất của địch đậu sau chiến tuyến, bọc thép dày và có phòng không canh. Hạ nó.','Nó rơi mất nửa phút mới chạm đất. Không ai trong chiến hào nói câu nào.',{ gear:'air' }],
      ['Lưới Lửa','camps',storm,'air','Ba cứ điểm phòng không khóa cả bầu trời miền này. Chiếm từng cái một.','Lưới lửa đã rách. Bầu trời lần đầu có tiếng chim.'],
    ] },
    { name: 'Đường Gánh Nước', biome: 'jungle', intro: 'Ba nghìn người gánh gạo, đạn và nước qua rừng mỗi đêm. Bản đồ của địch không có con đường này.', missions: [
      ['Ba Nghìn Đôi Quang Gánh','highland',escort(5,8),'steady','Lần đầu xe tải đi được trên đường mòn. Đưa ít nhất năm xe sang bên kia núi.','Xe tới nơi, người gánh bộ tới trước cả xe. Họ đứng cười đợi sẵn.'],
      ['Kho Đạn Dưới Thác','bend',strike('depot',3),'steady','Địch giấu ba kho đạn gần thác nước. Đánh trúng là nổ dây chuyền, nhớ đừng đứng gần.','Tiếng nổ át cả tiếng thác. Sáng ra, cá chết trắng một khúc sông và rừng thì yên.'],
      ['Đêm Không Đèn','trek',trek(11,8),'steady','Đi suốt đêm, không đèn, không lửa. Đón các tốp gánh hàng bị lạc rồi ra khỏi vùng phục kích.','Người cuối hàng cầm một cành lân tinh. Cả đoàn đã đi theo đốm sáng ấy.'],
      ['Cầu Phao','narrows',hold(2,6),'rush','Công binh cần sáu phút để nối cầu phao. Giữ hai đầu cầu.','Cầu nối xong, chiếc xe đầu tiên lăn qua là xe chở gạo.'],
      ['Người Thầy Của Cương','delta',raze,'turtle','Sư đoàn tăng số chín chặn cuối đường mòn. Tướng Brandt chỉ huy nó, cũng là người dạy Cương lái tăng.','Brandt rút lui có trật tự. Ông để lại một bình cà phê còn nóng.',{ gear:'armour' }],
    ] },
    { name: 'Thuế Bếp Lửa', biome: 'snow', intro: 'Trên núi tuyết phía bắc, Liên Đoàn tính tiền từng cây củi. A Páo thà lạnh chứ không nộp.', missions: [
      ['Tuyết Đầu Mùa','gorge',raze,'steady','Trạm kiểm lâm của Liên Đoàn cấm dân chặt củi giữa mùa đông. Phá căn cứ ấy đi.','Đêm đó, từ đèo nhìn xuống, bản nào cũng có khói bếp.'],
      ['Lò Hút Điện','narrows',strike('reactor',1,14),'turtle','Lò năng lượng này lấy điện của cả vùng núi để chạy một nơi không ai biết. Phá nó trước khi nó đủ công suất.','Lò tắt, đèn trong các bản sáng lại. Trên bảng điều khiển ghi nơi nhận điện: Zenith.'],
      ['Bản Trên Mây','mesa',rescue(7,3),'air','Người của A Páo bị giam trên ba đỉnh núi dựng đứng. Đánh từ trên không, phá xong lính gác thì họ tự biết đường xuống.','Họ trượt dây xuống núi nhanh hơn cả trực thăng. Người ở đây vẫn đi chợ kiểu ấy.',{ gear:'air' }],
      ['Đèo Gió','highland',slay('marshal',1,12),'rush','Kẻ phụ trách thuế bếp lửa sắp rời vùng núi cùng sổ sách. Chặn hắn.','Cuốn sổ ghi tên từng nhà và số que củi. A Páo dùng nó nhóm bếp.'],
      ['Pháo Trên Đỉnh','redoubt',survive(9),'rush','Địch dồn quân đánh đèo cả ngày lẫn đêm. Kéo pháo lên, giữ tới khi tuyết lấp đường.','Tuyết xuống dày. Bên kia đèo, địch quay về. Bên này, người ta hát.',{ gear:'guns' }],
    ] },
    { name: 'Bảy Nước', biome: 'plains', intro: 'Nguyệt mang thư của bảy nước tới. Họ muốn đánh cùng ta, nếu ta sống được tới ngày ký.', missions: [
      ['Chuyến Tàu Sứ Giả','fjord',convoy(5,8),'steady','Tàu chở sứ giả bảy nước phải qua vịnh hẹp có tàu địch tuần tra. Đưa họ tới bàn họp.','Bảy sứ giả lên bờ, say sóng cả bảy. Cuộc họp dời lại một tiếng.',{ gear:'navy', biome:'snow' }],
      ['Đài Hòa Bình','redoubt',guard('radar',1,2,9),'rush','Bảy nước họp qua sóng phát thanh. Giữ đài tới khi họ nói xong.','Họ nói xong đúng lúc máy phát hết dầu. Sáu nước đồng ý, một nước xin nghĩ thêm.'],
      ['Kẻ Mua Chuộc','maze',slay('marshal',2),'steady','Hai phái viên của Varo đang ép các nước rút lui. Xe của họ ở trong khu này.','Trong xe là bảy va li tiền giống hệt nhau. Một va li đã vơi.'],
      ['Eo Biển Khóa','strait',toll('sea',12),'turtle','Hạm đội địch khóa eo để không ai tới được lễ ký. Đánh chìm mười hai tàu.','Eo biển mở. Tàu buồm của bảy nước vào cảng, còi hú vang.',{ gear:'navy' }],
      ['Chữ Ký Thứ Bảy','steppe',hold(2,7),'rush','Lễ ký diễn ra giữa đồng trống để ai cũng thấy. Giữ hai đầu cánh đồng tới chữ ký cuối cùng.','Chữ ký thứ bảy run run, nhưng rõ nét. Người mang nó tới là cô gái trẻ nhất đoàn.',{ gear:'armour' }],
    ] },
    { name: 'Thứ Ở Trên Trời', biome: 'desert', intro: 'Zenith là vũ khí bắn xuống từ quỹ đạo. Varo cần thêm vài tuần nữa.', missions: [
      ['Mảnh Sao Rơi','corners',supply(18,'satellite'),'steady','Một vệ tinh thử nghiệm vừa vỡ trên sa mạc. Nhặt các mảnh trước địch để biết thứ gì đang bay trên đầu ta.','Ghép lại thành một ống ngắm to bằng căn nhà. Nó chĩa xuống đất.'],
      ['Viện Nghiên Cứu Số Bốn','delta',strike('lab',2),'turtle','Zenith được vẽ ra trong hai viện nghiên cứu này. Phá cả hai.','Ai đó đã để cửa sau mở sẵn cho các nhà khoa học chạy. Người ấy ký tắt một chữ C.'],
      ['Đếm Ngược','narrows',hunt(15),'turtle','Bệ phóng dưới mặt đất đang nạp phát đầu tiên. Phá căn cứ của chúng trước khi đồng hồ về không.','Đồng hồ dừng ở con số hai. Không ai muốn biết nếu nó về không thì sao.'],
      ['Trại Của Những Người Biết','highland',rescue(8,3),'steady','Những người từng vẽ Zenith và từ chối vẽ tiếp đang bị giam. Họ biết cách tắt nó.','Một ông giáo già vẽ lại cả hệ thống lên cát bằng cành cây, từ trí nhớ.',{ gear:'foot' }],
      ['Bầu Trời Im Lặng','mesa',strike('radar',4,16),'air','Bốn trạm trên núi dẫn đường cho Zenith. Tắt hết trong một lượt trước khi chúng đổi mã.','Vũ khí vẫn ở trên kia, nhưng từ giờ nó mù.',{ gear:'air' }],
    ] },
    { name: 'Rừng Cháy', biome: 'jungle', intro: 'Mất Zenith, Varo ra lệnh đốt rừng. Mười sư đoàn kéo về phía làng Bến Nước.', missions: [
      ['Lửa Từ Phía Nam','redoubt',survive(10),'rush','Quân tiên phong của Varo tới trước lửa. Giữ hào để dân các làng kịp đi.','Hào vẫn còn. Phía nam trời đỏ như hoàng hôn, lúc mười giờ đêm.'],
      ['Đoàn Sơ Tán','gorge',escort(6,9),'rush','Chín xe chở dân ra khỏi vùng cháy. Xe nào cũng quá tải.','Xe cuối ra khỏi khói với bốn mươi hai người và hai con chó.'],
      ['Sư Đoàn Số Chín','valleys',raze,'turtle','Brandt chặn đường quay về làng. Ông không đốt rừng, nhưng cũng không cho ta qua.','Brandt mất nửa sư đoàn. Trên sóng, ông xin lỗi Cương rồi tắt máy.',{ gear:'armour' }],
      ['Ngôi Làng Cũ','bastion',guard('clinic',1,3,10),'rush','Già Mộc không chịu đi, vì còn người nằm trong ba bệnh xá. Giữ cho tới khi khiêng hết người ra.','Người bị thương được đưa ra hết. Già Mộc quay lại lấy cái đèn dầu, và mái nhà sập xuống.'],
      ['Chiếc Đèn Dầu','trek',trek(13,7),'steady','Làng không còn. Đưa những người còn lại đi xuyên rừng, theo con đường già Mộc từng dạy.','Tới nơi, Thảo thắp cái đèn dầu lên. Không ai nói gì tới sáng.'],
    ] },
    { name: 'Không Đốt Nhà Ai', biome: 'plains', intro: 'Nhiều người muốn đốt lại nhà chúng. Trước khi mất, già Mộc đã dặn một câu khác.', missions: [
      ['Kẻ Ra Lệnh Đốt Làng','steppe',slay('marshal',1,13),'steady','Viên tướng ký lệnh đốt rừng đang chờ máy bay về thủ đô. Ta có mười ba phút.','Bắt được sổ lệnh. Trang đầu là chữ ký của Varo, trang cuối còn trống.'],
      ['Kho Lửa','maze',strike('depot',4),'turtle','Bom cháy của chúng chứa trong bốn kho. Phá hết để không khu rừng nào phải cháy nữa.','Lửa cháy ba ngày ngay trong kho của chúng, không lan ra ngoài một mét.',{ gear:'guns' }],
      ['Đoàn Xe Nhiên Liệu','oasis',ambush(9),'steady','Thiếu dầu thì không đốt được gì, cũng không chạy được tăng. Chặn các đoàn xe bồn.','Dầu chảy thành vũng. Lần đầu xe tăng địch đứng im cả tuần.'],
      ['Cối Xay Gió','delta',hold(2,7),'rush','Dân đồng bằng đang gặt sớm để nuôi vùng rừng cháy. Giữ cánh đồng tới khi gặt xong.','Lúa chất đầy ba trăm xe thồ. Người ta viết lên bao: gửi Bến Nước.'],
      ['Bài Học Cuối','narrows',slay('colossus',1),'turtle','Brandt ngồi trong chiếc tăng nặng nhất của sư đoàn số chín. Cương muốn gặp thầy mình, không cần giết ai thêm.','Brandt trèo ra khỏi xe cháy, trao súng cho Cương. Hai người uống chung một ca cà phê.',{ gear:'armour' }],
    ] },
    { name: 'Những Trại Không Tên', biome: 'snow', intro: 'Brandt đưa cho ta một thứ: danh sách các trại không có trên bản đồ. Em của bạn có thể ở một trong số đó.', missions: [
      ['Danh Sách','corners',strike('radar',2,14),'steady','Hai trạm liên lạc giữ hồ sơ mọi trại giam và sắp xóa sạch. Tới trước khi chúng xóa.','Còn đọc được bảy nghìn cái tên. Có một Nhiên, trại số bảy.'],
      ['Trại Số Một','camps',rescue(9,3),'turtle','Ba khu giam, mỗi khu một vòng lính. Mở cả ba.','Người trong trại vỗ tay không thành tiếng vì tay cóng hết. Thảo đun nước suốt đêm.'],
      ['Chuyến Tàu Đêm','strait',piracy(8),'steady','Địch chuyển hồ sơ và vũ khí của các trại đi bằng đường biển. Đánh chìm tám tàu.','Trên con tàu cuối có một bến ghi bằng phấn: đảo bốn hòn.',{ gear:'navy' }],
      ['Trại Trên Đảo','atoll',rescue(9,4),'turtle','Bốn hòn đảo, bốn trại, chung quanh là biển lạnh. Đưa tàu tới sát bờ, diệt lính gác rồi đón người.','Hải chở họ về bằng chính con tàu đã đưa họ tới.',{ gear:'navy' }],
      ['Trại Số Bảy','fortress',rescue(10,2),'turtle','Nhiên ở trong đó. Ba năm rồi. Vào đưa em về.','Em gầy đi, tóc cắt ngắn. Câu đầu tiên em hỏi là: "Hai ăn cơm chưa?"'],
    ] },
    { name: 'Tiếng Nói Của Nhiên', biome: 'jungle', intro: 'Trong trại, Nhiên học thuộc tên từng người. Giờ em muốn đọc chúng cho cả thế giới nghe.', missions: [
      ['Đài Phát Thanh Rừng','redoubt',guard('radar',1,2,10),'rush','Buổi phát đầu tiên của Nhiên. Địch dò được sóng sau hai phút và đang tới.','Em đọc được một nghìn hai trăm cái tên. Có người gọi tới, khóc, vì nghe thấy tên con mình.'],
      ['Cột Phá Sóng','mesa',strike('radar',4),'air','Bốn trạm phá sóng trên núi làm cả vùng chỉ nghe thấy tiếng rè. Phá chúng từ trên không.','Tiếng rè hết. Tối nay cả bảy nước đều nghe rõ.',{ gear:'air', biome:'plains' }],
      ['Những Cái Tên','gorge',hold(2,7),'steady','Người nghe đài đang kéo tới tìm người thân, hàng nghìn người. Giữ hai con đèo cho họ đi qua.','Bên đường, người ta dán ảnh kín một vách đá. Mỗi giờ lại có một tấm được gỡ xuống.'],
      ['Đoàn Người Không Nộp Thuế','delta',escort(7,10),'steady','Mười làng đồng loạt ngừng nộp thuế và chở lương thực sang cho ta. Địch muốn chặn họ.','Lương thực tới nơi kèm một tờ giấy: "Hóa đơn thuế tháng này, xin gửi các bạn."',{ biome:'plains' }],
      ['Sáu Phi Đội','steppe',toll('air',20),'air','Varo gửi sáu phi đội đi dập một chương trình phát thanh. Bắn rơi hai mươi chiếc.','Đêm đó Nhiên đọc thêm hai mươi cái tên, tên các phi công. Em bảo họ cũng có mẹ.',{ gear:'guns', biome:'plains' }],
    ] },
    { name: 'Biển Lửa', biome: 'plains', intro: 'Hạm đội Liên Đoàn là bức tường cuối cùng trước thủ đô. Hải đợi ngày này từ hồi còn chèo thuyền nan.', missions: [
      ['Soái Hạm','fjord',slay('flagship'),'turtle','Chiếc tàu lớn nhất của địch neo giữa vịnh, có tàu hộ tống. Đánh chìm nó.','Hải bỏ nón xuống ngực. "Tàu đẹp. Tiếc là nó đi nhầm việc."',{ gear:'navy', biome:'snow' }],
      ['Vịnh Thủy Lôi','bay',raze,'turtle','Căn cứ hải quân thả thủy lôi kín vịnh, thuyền chài không ra được. Phá nó.','Vịnh sạch. Sáng hôm sau, thuyền ra khơi đông như đi hội.',{ gear:'navy' }],
      ['Đảo Bốn Bề Là Địch','citadel',survive(11),'rush','Ta chiếm được hòn đảo giữa đường tiếp tế của chúng và chúng muốn lấy lại. Giữ đảo.','Mười một phút dài như mười một ngày. Cờ trên đảo thủng sáu lỗ.'],
      ['Mạch Điện Dưới Biển','atoll',strike('reactor',4),'turtle','Bốn lò trên đảo nuôi điện cho lá chắn thủ đô. Đưa hạm đội tới dập từng cái.','Xa xa, lá chắn trên thủ đô nhấp nháy rồi mỏng đi một nửa.',{ gear:'navy' }],
      ['Cửa Biển Phía Nam','port',storm,'steady','Cảng lớn cuối cùng trước thủ đô. Chiếm từng cầu tàu.','Dân cảng kéo còi mọi con tàu cùng lúc. Nghe như cả biển đang hát.',{ gear:'navy' }],
    ] },
    { name: 'Người Ký Chữ C', biome: 'snow', intro: 'Người mở cửa sau ở viện số bốn là Claire, kỹ sư trưởng của Liên Đoàn. Cô muốn đi, nhưng không muốn đi tay không.', missions: [
      ['Lá Thư Không Tên','convoy',trek(13,8),'steady','Lá thư chỉ một đường biển ít tàu tuần. Đưa hải đội của ta lọt qua để tới gần chỗ Claire.','Đúng như thư viết, đèn biển số ba tắt trong mười phút.'],
      ['Bản Vẽ Cuối Cùng','valleys',supply(20,'prototype'),'rush','Claire cho nổ mẫu thử của chính mình giữa trời. Nhặt các mảnh trước khi Varo ghép lại.','Mảnh lớn nhất có khắc dòng chữ: "Xin lỗi. C."'],
      ['Viện Dưới Tuyết','highland',strike('lab',3,16),'turtle','Ba viện ngầm đang lắp Zenith thứ hai. Claire cho ta sơ đồ và mười sáu phút.','Zenith thứ hai không bao giờ rời mặt đất.',{ gear:'guns' }],
      ['Đón Claire','camps',rescue(9,3),'turtle','Claire và các đồng nghiệp bị bắt vì để lộ bản vẽ. Họ ở một trong ba khu giam.','Claire đi ra với cặp kính vỡ một bên. "Tôi nhìn rõ rồi", cô bảo.'],
      ['Tắt Lõi','maze',hunt(16),'turtle','Varo cho nạp đầy phát bắn cuối cùng của căn cứ này. Claire đọc mật mã, ta phá cửa.','Lõi nguội. Claire ngồi xuống bậc thềm, lần đầu ngủ được sau một tháng.'],
    ] },
    { name: 'Ba Gọng Kìm', biome: 'plains', intro: 'Từ rừng, từ biển, từ núi, ba cánh quân cùng tiến về thủ đô. Quân bảy nước đi bên cạnh.', missions: [
      ['Gọng Kìm Thứ Nhất','valleys',raze,'rush','Tập đoàn quân chủ lực của địch chặn giữa ba cánh quân ta. Đánh vỡ nó ở giữa.','Ba cánh quân gặp nhau trên một ngã ba. Kẹt xe suốt hai tiếng.'],
      ['Cắt Đường Dầu','steppe',ambush(11),'steady','Xe tăng thủ đô chạy bằng dầu chở qua đồng cỏ này. Đừng cho chúng qua.','Thủ đô ra lệnh tiết kiệm dầu. Xe của Varo cũng phải đi bộ.'],
      ['Hai Pháo Đài Bay','corners',slay('gunship',2),'air','Hai chiếc máy bay khổng lồ thay nhau dội lửa xuống quân ta. Hạ cả hai trên đất của chúng.','Hai cột khói đứng cạnh nhau. Từ nay ban ngày ta cũng hành quân được.',{ gear:'air' }],
      ['Đồng Bằng Lửa','fords',storm,'turtle','Tuyến phòng thủ sông là lớp vỏ ngoài của thủ đô. Bóc nó ra.','Bên kia sông, lần đầu quân ta thấy ánh đèn thủ đô.'],
      ['Thành Cuối Đồng Bằng','fortress',raze,'turtle','Tòa thành này chưa từng thất thủ. Brandt vẽ cho ta chỗ tường mỏng nhất.','Tường đổ đúng chỗ Brandt chỉ. Chính ông xây nó, hai mươi năm trước.',{ gear:'guns' }],
    ] },
    { name: 'Trước Cửa Thủ Đô', biome: 'desert', intro: 'Thủ đô Liên Đoàn nằm sau lá chắn, hạm đội và những khẩu pháo cuối cùng.', missions: [
      ['Vành Đai Khiên','delta',strike('ward',3),'turtle','Ba máy phát giữ lá chắn quanh thủ đô. Tắt chúng thì pháo của ta mới tới được.','Lá chắn vỡ như bong bóng xà phòng, và cũng đẹp như thế.'],
      ['Không Phận Đỏ','mesa',toll('air',26),'air','Không quân thủ đô dồn hết lên trời. Bắn rơi hai mươi sáu chiếc.','Chỉ còn máy bay sơn đỏ trên trời. Đám trẻ thủ đô ra ban công xem.',{ gear:'air' }],
      ['Cỗ Máy Của Varo','narrows',slay('colossus',2),'turtle','Hai cỗ tăng khổng lồ giữ cây cầu vào thành. Súng thường chỉ làm xước sơn.','Cương xin một mảnh giáp làm cái chảo. Anh nói thật.',{ gear:'armour' }],
      ['Bến Cảng Thủ Đô','cape',raze,'steady','Căn cứ hải quân ngay cửa thủ đô. Phá nó thì Varo hết đường ra biển.','Varo không còn tàu. Hải cho neo tàu mình đúng chỗ soái hạm địch từng đậu.',{ gear:'navy' }],
      ['Đêm Ở Ngoại Ô','redoubt',survive(12),'rush','Quân thủ đô phản công trong đêm với mọi thứ còn lại. Đứng vững tới sáng.','Sáng ra, giữa chiến hào có một người lính Liên Đoàn ngồi ăn cơm với lính ta. Cậu ấy mười chín tuổi.'],
    ] },
    { name: 'Những Cánh Cửa Mở', biome: 'plains', intro: 'Trong thủ đô, người ta cũng nghe đài của Nhiên. Chủ tịch Elara muốn nói chuyện. Varo thì không.', missions: [
      ['Người Dân Thủ Đô','highland',escort(8,11),'rush','Varo cấm dân rời thành, nhưng họ vẫn đi. Che cho đoàn xe của họ.','Một bà cụ thủ đô hỏi Thảo ở đây nước sông có mất tiền không. Thảo bảo không, bà uống liền ba bát.'],
      ['Cờ Trắng','oasis',guard('clinic',2,3,11),'rush','Hai bên mang người bị thương tới chung một chỗ. Varo pháo kích cả nơi đó. Giữ lấy các bệnh xá.','Bác sĩ hai bên mổ chung một bàn. Họ cãi nhau về cách khâu, rồi khâu giống hệt nhau.'],
      ['Chữ Ký Của Elara','bend',strike('radar',3,15),'steady','Elara sẵn sàng ký giải tán Liên Đoàn trên sóng, nhưng Varo giữ ba đài phát. Phá chúng để bà nói bằng đài của ta.','Elara đọc lệnh giải tán bằng giọng rất đều. Đọc xong, bà xin một ly nước.'],
      ['Soái Hạm Cuối Cùng','islands',slay('flagship',2),'turtle','Hai chiếc soái hạm theo Varo đang quay nòng về phía thành phố của chính mình.','Hai con tàu chìm, thành phố còn nguyên. Hải bảo tối nay ông uống.',{ gear:'navy' }],
      ['Những Người Hạ Súng','maze',rescue(9,3),'turtle','Lính Liên Đoàn không chịu theo Varo bị nhốt trong ba trại. Không có căn cứ, chỉ có một đội quân nhỏ. Vào đưa họ ra.','Họ bước ra, tay không. Cương đưa mỗi người một ca nước rồi mới hỏi tên.',{ raid:true, gear:'foot' }],
    ] },
    { name: 'Ngày Quyết Định', biome: 'plains', intro: 'Liên Đoàn đã giải tán trên giấy. Varo còn một đạo quân, một pháo đài và không còn gì để mất.', missions: [
      ['Đánh Lạc Hướng','trek',trek(15,7),'rush','Một đoàn nhỏ đi thật ồn ào để Varo nhìn sang bên này, trong khi đại quân vào vị trí.','Varo tung ba sư đoàn đuổi theo mười lăm chiếc xe. Hắn đuổi hụt.'],
      ['Phát Bắn Cuối','fortress',hunt(17),'turtle','Varo đang nạp phát bắn cuối cùng, nhắm vào chính thủ đô. Mười bảy phút.','Claire ngắt sợi dây cuối bằng răng, vì hai tay đang bận giữ hai sợi kia.'],
      ['Ba Cánh Cổng','camps',storm,'turtle','Ba cứ điểm che cổng pháo đài của Varo. Chiếm hết.','Cổng mở. Phía sau nó là đạo quân lớn nhất ta từng thấy.',{ gear:'armour' }],
      ['Đêm Trước','bastion',survive(13),'rush','Varo đánh trước, ngay trong đêm, bằng mọi thứ hắn có. Sống qua đêm nay.','Trời sáng. Mọi người còn đứng được đều đứng dậy.'],
      ['Ngày Quyết Định','verdict',final,'rush','Hai đạo quân, một chiến trường, trên bộ, trên biển và trên không. Phá ba máy phát khiên, rồi phá trung tâm chỉ huy của Varo.','Im lặng. Rồi ai đó gánh đôi thùng ra sông.'],
    ] },
  ],
};

const ld: Journey = {
  name: 'Ánh Đèn Liên Đoàn',
  prologue: 'Hai mươi năm, Liên Đoàn kéo đường điện tới nửa thế giới. Rồi một đêm, bảy thành phố tối cùng lúc. Kháng Chiến gọi đó là tự do. Trong phòng mổ, người ta gọi nó bằng tên khác.',
  finale: 'Kháng Chiến tan rã',
  chapters: [
    { name: 'Đêm Mất Điện', biome: 'plains', intro: 'Kháng Chiến đánh sập lưới điện miền đông. Fairhaven, hai triệu dân, thắp nến. Bạn nhận quyền chỉ huy đúng đêm đó.', missions: [
      ['Thành Phố Tối','steppe',raze,'steady','Quân phiến loạn đóng ngay dưới đường dây chính. Phá căn cứ của chúng để thợ điện vào nối lại.','Đèn đường Fairhaven sáng lại từng dãy một. Có người đứng ngoài ban công vỗ tay.'],
      ['Linh Kiện Của Claire','corners',supply(16,'parts'),'steady','Máy bay thả linh kiện sửa trạm biến áp, gió thổi tản khắp nơi. Kỹ sư Claire cần chúng trước khi địch nhặt mất.','Claire sửa xong trạm với một cái tuốc nơ vít và chín tách trà.'],
      ['Trạm Phát Số Ba','redoubt',guard('reactor',1,1,8),'rush','Trạm phát cuối cùng còn chạy của miền đông. Mất nó thì bệnh viện Fairhaven cũng tối.','Đèn phòng mổ không nháy lấy một lần. Bác sĩ trong đó không hề biết ngoài này có đánh nhau.'],
      ['Hàng Rào Điện','delta',hold(2,6),'steady','Thợ điện dựng lại hai tuyến cột trong sáu phút. Giữ hai điểm nối cho họ.','Tuyến cột mới đứng thẳng. Trên cột đầu tiên có người khắc ngày tháng.'],
      ['Đêm Dài Ở Fairhaven','bastion',survive(8),'rush','Kháng Chiến đánh thẳng vào ngoại ô trong đêm. Giữ thành phố tới sáng.','Trời sáng, xe buýt chạy đúng giờ. Với bạn thế là thắng.'],
    ] },
    { name: 'Rừng Không Bản Đồ', biome: 'jungle', intro: 'Địch rút vào khu rừng không có trên bản đồ nào. Trinh sát Leo thì có, trong đầu.', missions: [
      ['Dấu Chân Trong Rừng','bend',raze,'steady','Leo tìm thấy căn cứ đầu tiên của địch bên khúc sông. Cậu xin đi trước mười lăm phút.','Căn cứ bỏ lại ba nồi cơm còn nóng. Leo tắt bếp giúp họ rồi mới đi.'],
      ['Đội Trắc Địa Mất Tích','valleys',rescue(6,2),'steady','Mười kỹ sư đi vẽ bản đồ bị bắt. Địch giữ họ ở hai trại. Đưa họ về.','Họ mang về một tấm bản đồ vẽ trên áo. Khá chính xác.'],
      ['Xưởng Chế Súng','gorge',strike('lab',1),'steady','Mìn phá cột điện đều làm từ xưởng này. Phá nó.','Trong xưởng toàn máy khâu và nồi nấu. Họ làm mìn cạnh chỗ may áo.'],
      ['Con Đường Của Leo','trek',trek(10,8),'steady','Một đơn vị bị cắt rời giữa rừng. Leo biết lối ra, qua chỗ các đồn địch.','Leo dẫn cả đoàn ra đúng chỗ cậu nói, sớm bốn phút.'],
      ['Pháo Đài Lá','fortress',raze,'turtle','Căn cứ lớn nhất của địch ở miền đông, tường bằng đất và gỗ, che kín lá. Phá nó.','Miền đông có điện ổn định. Địch chuyển sang sa mạc.'],
    ] },
    { name: 'Cà Phê Của Brandt', biome: 'desert', intro: 'Tướng Brandt chỉ huy sư đoàn tăng số chín. Ông có hai quy tắc: không bỏ ai lại, và không đánh nhau khi chưa uống cà phê.', missions: [
      ['Sư Đoàn Số Chín','valleys',raze,'steady','Địch chiếm con đường qua thung lũng cát. Đi cùng tăng của Brandt và mở lại nó.','Brandt rót cho bạn ca đầu tiên. Nó đắng khủng khiếp.',{ gear:'armour' }],
      ['Đoàn Xe Tiếp Dầu','narrows',escort(4,6),'steady','Tăng của Brandt còn dầu cho một tiếng. Đưa xe bồn qua hai cây cầu.','Xe tăng nổ máy lại. Brandt gõ vào thành xe như vỗ lưng ngựa.'],
      ['Người Phục Kích','steppe',ambush(6),'steady','Lần này ta nấp, xe chở vũ khí của địch đi qua. Chặn sáu chiếc.','Trên xe có súng, và một bao thư gửi về nhà. Brandt cho người mang đi gửi.'],
      ['Ba Cái Giếng','oasis',hold(2,6),'steady','Hai bên đều cần nước. Giữ ốc đảo cho công binh lắp máy bơm.','Một bà lão sa mạc hỏi bao giờ trả lại giếng. Bạn hứa: khi hết đánh nhau.'],
      ['Con Voi Thép','delta',slay('colossus'),'turtle','Chiếc tăng nặng nhất của địch, do Cương lái, học trò cũ của Brandt. Hạ nó.','Trong xe không còn ai. Brandt nhìn rất lâu rồi nói: "Tốt. Nó nhớ cách thoát ra."',{ gear:'armour' }],
    ] },
    { name: 'Gió Lạnh Thôi', biome: 'snow', intro: 'Đô đốc Sigrid giữ biển bắc. Bà hiếm khi nói quá năm từ, và luôn bảo mắt đỏ là tại gió.', missions: [
      ['Cảng Nordhaven','fjord',raze,'steady','Địch chiếm cảng ấm duy nhất ở phương bắc. Lấy lại trước khi mặt nước đóng băng.','Tàu phá băng vào cảng. Dân Nordhaven có bánh mì sau chín ngày.',{ gear:'navy' }],
      ['Tàu Chở Ngũ Cốc','strait',convoy(4,6),'steady','Sáu tàu ngũ cốc cho cả mùa đông phương bắc. Đưa ít nhất bốn chiếc qua eo Varga.','Sigrid đếm tàu vào bến. Đủ. Bà gật đầu, một lần.',{ gear:'navy' }],
      ['Bầy Cá Mập Đỏ','lagoon',toll('sea',10),'rush','Xuồng cao tốc sơn đỏ của Hải săn tàu hàng theo bầy. Đánh chìm mười chiếc.','Biển lặng. Trên một mảnh ván trôi có vẽ con cá cười.',{ gear:'navy' }],
      ['Quần Đảo Varga','islands',raze,'turtle','Căn cứ hải quân của địch nấp giữa quần đảo. Đưa hạm đội vào.','Sigrid thả một vòng hoa cho cả hai bên. Bà bảo biển không chia phe.',{ gear:'navy' }],
      ['Hải Cảng Bị Chiếm','port',storm,'steady','Dân cảng Calder bị kẹt giữa ba cứ điểm địch. Chiếm lại từng nơi.','Mắt Sigrid đỏ khi con tàu cứu hộ cũ của bà vẫn còn ở bến. Gió lạnh thôi.'],
    ] },
    { name: 'Áo Blouse Trắng', biome: 'plains', intro: 'Bác sĩ Grace chữa cho bất cứ ai được khiêng tới. Không phải ai trong bộ chỉ huy cũng thích điều đó.', missions: [
      ['Bệnh Viện Dã Chiến','redoubt',guard('clinic',1,2,9),'rush','Hai lều mổ của Grace nằm ngay hướng tiến của địch, và không thể dời ca đang mổ.','Ca mổ xong. Người nằm trên bàn là một lính Kháng Chiến. Grace không báo cáo chuyện đó.'],
      ['Thuốc Rơi Từ Trời','gorge',supply(17,'medicine'),'steady','Máy bay thả thuốc cho cả vùng núi. Địch cũng đang thiếu thuốc.','Grace để lại hai thùng ở ngã ba, có ghi cách dùng. Sáng hôm sau chúng không còn ở đó.'],
      ['Những Người Bị Bắt','highland',rescue(8,3),'steady','Y tá và lái xe cứu thương bị địch giữ ở ba trại. Đưa họ về.','Họ gầy hơn, nhưng vết thương được băng đúng cách. Ai đó bên kia rất giỏi nghề.',{ gear:'foot' }],
      ['Ngừng Bắn Sáu Phút','bend',hold(2,6),'rush','Đoàn cứu thương cần sáu phút để đi qua khúc sông. Kháng Chiến không nhận được lời đề nghị ngừng bắn. Giữ hai điểm qua sông.','Ba mươi mốt chiếc cáng qua sông. Grace đếm từng cái, hai lần.'],
      ['Vùng Dịch','camps',storm,'turtle','Dịch bùng lên trong vùng địch chiếm, và địch không cho ai vào. Chiếm ba điểm để đưa thuốc tới.','Một tháng sau, người khỏi bệnh cuối cùng hỏi Grace giá thuốc. Không có giá.',{ biome:'jungle' }],
    ] },
    { name: 'Mắt Của IRIS', biome: 'desert', intro: 'IRIS nhìn bằng vệ tinh và drone, và đang học cách nhìn bằng thứ khác.', missions: [
      ['Đôi Cánh Thứ Nhất','mesa',strike('radar',3),'air','Địch đặt đài phá sóng trên ba đỉnh núi, xe không lên được. Đưa không quân tới.','IRIS nhìn rõ trở lại. Việc đầu tiên nó làm là chụp một đàn cò.',{ gear:'air' }],
      ['Bóng Ma Trên Radar','corners',toll('air',14),'air','Địch có trực thăng. Chúng bay sát ngọn cây nên radar không thấy. Bắn rơi mười bốn chiếc.','Bầu trời của ta. IRIS ghi: "Không ai vui như tôi dự đoán."',{ gear:'air' }],
      ['Vệ Tinh Rơi','valleys',supply(18,'satellite'),'rush','Một vệ tinh của IRIS bị bắn hạ. Các mảnh chứa bản đồ của cả vùng, đừng để địch nhặt được.','IRIS nhận lại những bức ảnh cuối cùng. Bức cuối là một đứa trẻ vẫy tay lên trời.'],
      ['Thủ Lĩnh Trên Không','maze',slay('gunship'),'air','Chiếc trực thăng lớn nhất của địch chỉ huy mọi cuộc không kích. Nó đang đậu ở sau chiến tuyến.','IRIS báo phi công đã nhảy dù. Nó hỏi có cần báo tọa độ không. Bạn bảo không.',{ gear:'air' }],
      ['Ổ Tên Lửa','narrows',strike('depot',3),'turtle','Tên lửa bắn máy bay ta lấy từ ba kho này. Nổ mạnh, đừng đứng gần.','Ba cột lửa cách nhau hai giây. IRIS nói nó không thích con số đó.'],
    ] },
    { name: 'Lõi Mặt Trời', biome: 'desert', intro: 'Claire có một bản thiết kế: một cái lõi cho điện miễn phí, cả triệu nhà, mãi mãi. Chỉ cần xây xong nó.', missions: [
      ['Viên Gạch Đầu Tiên','redoubt',guard('reactor',1,2,9),'rush','Địch tưởng công trường này là nhà máy vũ khí. Giữ hai lõi thử nghiệm.','Lõi thứ nhất chạy được bốn giây. Claire nhảy cẫng lên như trẻ con.'],
      ['Đoàn Xe Pin','highland',escort(5,8),'steady','Pin cho Lõi Mặt Trời qua núi trên tám xe tải. Địch biết giờ, không biết đường nào.','Claire kiểm từng viên pin. Cô thuộc số hiệu của chúng.'],
      ['Kẻ Lấy Bản Vẽ','steppe',slay('marshal',1,12),'steady','Một chỉ huy địch cầm bản vẽ Lõi Mặt Trời đang rời đi. Chặn xe của người đó.','Bản vẽ trong xe là bản sao, giấy của Liên Đoàn, mực còn mới. Lạ thật.'],
      ['Dưới Lòng Đất','gorge',hunt(15),'turtle','Kháng Chiến giấu một đầu đạn dưới căn cứ này, nhắm vào công trường. Mười lăm phút.','Đầu đạn được tháo. Loại cũ, của chính Liên Đoàn, thất lạc từ lâu.'],
      ['Ánh Sáng Thứ Nhất','fortress',raze,'turtle','Thành địch án ngữ đường dây ra thành phố. Mở đường cho dòng điện đầu tiên.','Một thị trấn sa mạc sáng lên. Hóa đơn tháng đó ghi số không.',{ gear:'guns' }],
    ] },
    { name: 'Con Đường Không Có Trên Bản Đồ', biome: 'jungle', intro: 'Địch thua mà không hết đạn. IRIS tìm ra lý do: ba nghìn người gánh hàng qua rừng mỗi đêm.', missions: [
      ['Đường Mòn','highland',ambush(8),'steady','Từ hôm nay họ đi cả xe tải. Chặn tám chiếc trước khi chúng vượt núi.','Hàng trên xe phần lớn là gạo. Varo ghi vào báo cáo: quân nhu.'],
      ['Kho Dưới Thác','bend',strike('depot',3,15),'steady','Ba kho đạn cạnh thác nước, đủ cho cả mùa. Địch sẽ chuyển đi trong mười lăm phút.','Thác nước đổi dòng. Leo bảo cậu từng câu cá ở đó.'],
      ['Khi Leo Về Làng','trek',trek(11,8),'steady','Đơn vị của Leo bị vây gần ngôi làng cậu lớn lên. Đưa họ ra.','Có người để sẵn nước uống bên đường. Leo biết là ai.'],
      ['Đồi Không Tên','maze',hold(2,7),'rush','Hai ngọn đồi nhìn xuống cả đường mòn. Giữ chúng bảy phút để pháo binh lấy tọa độ.','Tọa độ đã có. Brandt gọi pháo bắn vào chỗ không có người.'],
      ['Dưới Mưa','fords',storm,'turtle','Mưa lớn, sông dâng, địch giữ ba bãi vượt. Chiếm hết trước khi nước ngập.','Đường mòn đứt. IRIS đếm được ba nghìn người đi vòng.'],
    ] },
    { name: 'Hạm Đội Phương Bắc', biome: 'snow', intro: 'Hải gom mọi con tàu biết nổi thành một hạm đội. Sigrid nói một câu dài bảy từ, thế là chuyện nghiêm trọng.', missions: [
      ['Băng Vỡ','fjord',raze,'rush','Địch đổ bộ giữa mùa băng tan. Đẩy họ xuống biển lại.','Băng trôi qua cảng suốt đêm, kêu như tiếng chuông.',{ gear:'navy' }],
      ['Tàu Ngầm Ngủ Đông','lagoon',slay('flagship'),'turtle','Tàu ngầm lớn nhất của địch nằm im dưới phá băng, có tàu canh. Tìm và đánh chìm nó.','Bọt khí nổi lên, rồi xuồng cứu hộ. Sigrid cho tàu tới vớt.',{ gear:'navy' }],
      ['Đảo Radar','atoll',strike('radar',4),'turtle','Bốn đảo radar chỉ đường cho mọi tàu của Hải. Tắt chúng.','Biển đêm tối trở lại. Sigrid tự lái tàu về bằng sao.',{ gear:'navy' }],
      ['Bến Tị Nạn','strait',convoy(5,8),'rush','Dân đảo xin đi, tám chuyến tàu. Hải không bắn tàu khách, nhưng lính của ông không nhìn rõ trong sương.','Chuyến cuối cập bến. Một xuồng đỏ đã đi kèm nó suốt quãng cuối rồi quay đầu.',{ gear:'navy' }],
      ['Thành Trên Biển','citadel',survive(9),'rush','Hạm đội đỏ vây đảo pháo đài của Sigrid từ mọi phía. Giữ đảo.','Sigrid nói: "Còn cả." Rồi quay mặt đi. Gió lạnh thôi.'],
    ] },
    { name: 'Câu Hỏi Của Già Mộc', biome: 'jungle', intro: 'Ta đã tới sát ngôi làng nơi mọi chuyện bắt đầu. Ở đó có một ông già hỏi bạn một câu.', missions: [
      ['Người Quân Y','camps',rescue(8,3),'steady','Lính ta bị thương và bị bắt, giữ ở ba khu. Đưa họ về.','Họ không chịu đi nếu không đưa cả cô quân y đã chữa cho họ. Tên cô ấy là Thảo.'],
      ['Khúc Sông','bend',hold(2,7),'steady','Bộ chỉ huy muốn đặt lại trạm thu phí ở đây. Giữ hai bờ sông cho công binh.','Trạm dựng xong, không ai tới nộp. Dân đi vòng bốn cây số lấy nước.'],
      ['Xe Phát Thanh','delta',strike('radar',2),'steady','Giọng nói cầm đầu Kháng Chiến phát từ hai đài này. Tên người đó là Trầm. Phá hai đài.','Đài sập giữa câu. Câu dở dang ấy là: "Hỏi Varo xem ai đã ký..."'],
      ['Vệ Sĩ Của Trầm','gorge',slay('marshal',2),'steady','Hai xe chỉ huy bảo vệ Trầm rút lui. Hạ cả hai thì phiến quân mất đầu não.','Không thấy Trầm. Chỉ thấy một bản nháp Hiến Chương Liên Đoàn, viết tay, rất cũ.'],
      ['Câu Hỏi','bastion',survive(10),'rush','Cả vùng nổi dậy trong một đêm. Giữ trại tới sáng.','Sáng ra, già Mộc hỏi: "Một gánh nước sông thì ai làm ra, mà cậu thu tiền?" Bạn không trả lời được.'],
    ] },
    { name: 'Zenith', biome: 'desert', intro: 'Thống chế Varo mượn bản thiết kế Lõi Mặt Trời. Ông trả lại một vũ khí bắn từ quỹ đạo.', missions: [
      ['Lõi Bị Mượn','redoubt',guard('reactor',1,2,10),'rush','Hai lõi năng lượng của Claire đang nạp cho Zenith. Địch dồn quân tới phá. Lệnh là giữ.','Lõi còn nguyên. Claire không nhảy lên như lần trước.'],
      ['Đường Ray Cát','valleys',escort(6,9),'steady','Chín xe chở bộ phận cuối của Zenith. Varo nói mỗi xe đáng giá một thành phố.','Xe tới đủ. Brandt hỏi: thành phố nào?'],
      ['Đồng Hồ Của Trầm','narrows',hunt(15),'turtle','Kháng Chiến cũng có đầu đạn, nhắm vào bãi phóng Zenith. Phá nó trước.','Cả hai bên đều vừa định bắn trước. IRIS lưu lại câu đó.'],
      ['Vết Cháy','steppe',supply(18,'relief'),'steady','Zenith bắn thử vào một thung lũng "không người". Có người. Gom hàng cứu trợ và mang tới.','Grace không nói với ai cả tuần. Bảng tên thung lũng là: Hồ Sao.'],
      ['Pháo Đài Phương Nam','fortress',raze,'turtle','Varo định dùng Zenith cho tòa thành này. Bạn xin làm bằng cách cũ, trước giờ bắn.','Thành đầu hàng. Bốn trăm người đi ra còn sống. Zenith không phải bắn.',{ gear:'guns' }],
    ] },
    { name: 'Kẻ Rò Rỉ', biome: 'snow', intro: 'Kháng Chiến có bản vẽ Zenith. Ai đó trong bộ chỉ huy đã đưa. Varo muốn một cái tên.', missions: [
      ['Viện Dưới Tuyết','highland',strike('lab',2,15),'turtle','Địch đang dựng thứ gì đó theo bản vẽ của ta trong hai viện này.','Không phải vũ khí. Họ đang tìm cách tắt nó.'],
      ['Chuyến Xe Không Số','maze',ambush(9),'steady','Bản vẽ rời ta bằng những xe tải không biển số. Chặn chín chiếc.','Trong cabin có một thanh sô cô la, loại Claire vẫn ăn.'],
      ['Trên Nóc Thế Giới','mesa',rescue(8,3),'air','Phi công ta bị giam trên ba đỉnh núi. Chỉ máy bay mới tới được lính gác.','A Páo, người giam họ, đã cho họ áo lông của chính mình.',{ gear:'air' }],
      ['Mã Của Claire','corners',supply(19,'prototype'),'rush','Một mẫu thử của Claire nổ giữa trời. Cô bảo đó là tai nạn. Gom các mảnh.','IRIS so chữ khắc trên mảnh vỡ, rồi hỏi bạn có muốn nó quên đi không.'],
      ['Dấu Vân Tay','narrows',slay('marshal',1,13),'steady','Người nhận bản vẽ đang trên đường về với Trầm. Bắt được là biết tên.','Đó là Claire. Cô nói trước khi bạn hỏi: "Vì cái thung lũng đó. Tôi xin chịu."'],
    ] },
    { name: 'Lời Hứa Ở Ốc Đảo', biome: 'desert', intro: 'Bạn từng hứa với một bà lão sẽ trả lại ba cái giếng. Bà tên Sa, và có ba mươi bộ tộc.', missions: [
      ['Trở Lại Ốc Đảo','oasis',guard('clinic',1,2,10),'rush','Grace mở trạm y tế cho dân sa mạc bên giếng. Không phải ai bên kia cũng tin.','Bà Sa đưa cháu tới khám. Bà ngồi cách bạn đúng mười bước.'],
      ['Ba Mươi Lá Cờ','camps',storm,'steady','Các bộ tộc giữ ba cứ điểm trên đường tới giếng. Họ không lùi.','Hai bên khiêng người bị thương của nhau. Bà Sa không cảm ơn. Bà gật đầu.'],
      ['Đoàn Nước','steppe',escort(7,10),'steady','Hạn hán. Bạn cho mười xe nước đi vào vùng địch, trái lệnh Varo.','Nước tới. Hôm đó sa mạc không có phát súng nào.'],
      ['Cỗ Xe Của Cát','valleys',slay('colossus',2),'turtle','Kháng Chiến gửi hai tăng hạng nặng tới giữ các bộ tộc khỏi bỏ cuộc. Hạ chúng.','Không còn ai đứng sau lưng bà Sa bắt bà phải đánh. Bà vẫn tự chọn.',{ gear:'armour' }],
      ['Bức Tường Của Bà Sa','delta',raze,'turtle','Trận cuối ở sa mạc. Bà Sa bảo: thắng tôi đi, rồi giữ lời.','Bạn cho nổ lớp bê tông lấp giếng. Bà Sa uống trước, rồi đưa gáo cho bạn.'],
    ] },
    { name: 'Leo Không Trả Lời', biome: 'jungle', intro: 'Leo đi trinh sát một mình. Hai ngày rồi máy bộ đàm của cậu chỉ có tiếng mưa.', missions: [
      ['Tín Hiệu Cuối','trek',trek(13,8),'steady','Đội tìm Leo bị vây ở chỗ máy cậu phát lần cuối. Đưa họ ra trước.','Họ tìm được mũ của Leo, treo ngay ngắn trên cành cây.'],
      ['Trại Giữa Rừng','highland',rescue(9,3),'turtle','Ba trại giam trong rừng. Leo có thể ở bất cứ trại nào.','Mười người về, không có Leo. Có người thấy cậu nói chuyện với một ông tóc bạc.',{ gear:'foot' }],
      ['Lưới Tìm Kiếm','bend',toll('air',20),'air','Trực thăng địch săn mọi đội tìm kiếm của ta. Bắn rơi hai mươi chiếc.','Trời thoáng. IRIS gọi tên Leo trên mọi tần số, sáu tiếng liền.',{ gear:'guns' }],
      ['Con Đèo Sương Mù','gorge',hold(2,7),'rush','Tin nhắn lạ: "Sáng mai, đèo. Đừng bắn." Giữ hai con đèo và chờ.','Leo đi ra từ sương mù, tay cầm một phong bì. Trầm đã thả cậu.'],
      ['Kho Của Cương','maze',strike('depot',4),'turtle','Phong bì để sau. Cương đang dồn đạn cho trận lớn trong bốn kho. Phá trước.','Bốn kho nổ. Ở kho cuối có tờ giấy: "Thầy, pha cà phê vừa thôi." Brandt giữ lại nó.',{ gear:'armour' }],
    ] },
    { name: 'Bầu Trời Của Ai', biome: 'plains', intro: 'Bảy nước nhỏ cho Kháng Chiến mượn máy bay. Trận chiến chuyển lên trời.', missions: [
      ['Hai Cái Bóng','steppe',slay('gunship',2),'air','Hai pháo đài bay của địch thay nhau che kín hướng tây. Hạ cả hai.','Hai cái bóng biến khỏi cánh đồng. Nông dân ra gặt tiếp.',{ gear:'air' }],
      ['Cao Nguyên Gió','mesa',strike('lab',4),'air','Bốn xưởng lắp máy bay của địch trên núi đá. Chỉ có đường bay tới.','IRIS xin được bay chiếc cuối cùng về. Nó lượn thêm một vòng, không vì lý do gì.',{ gear:'air' }],
      ['Dù Trong Đêm','maze',rescue(8,3),'steady','Tổ lái bị bắn rơi đang bị giữ ở ba nơi sau lưng địch. Chỉ một toán nhỏ, không căn cứ.','Leo cõng người cuối cùng về. Cậu bảo người đó nặng hơn cậu tưởng nhiều.',{ raid:true, gear:'foot' }],
      ['Đường Băng Số Không','redoubt',survive(11),'rush','Đường băng tiền phương phải mở tới khi chuyến bay cuối hạ cánh.','Chuyến cuối hạ cánh bằng một động cơ. Cả đường băng nín thở, rồi reo.'],
      ['Căn Cứ Trên Mây','corners',raze,'air','Sở chỉ huy không quân của Kháng Chiến. Phá nó thì trời yên.','Trời yên thật. Bạn mở phong bì của Trầm.',{ gear:'air' }],
    ] },
    { name: 'Chữ Ký Hai Mươi Năm Trước', biome: 'plains', intro: 'Trong phong bì là lệnh thu thuế nước đầu tiên. Người ký là Varo. Người phản đối, bị gạch tên, là Trầm.', missions: [
      ['Kho Lưu Trữ','narrows',strike('radar',2,14),'steady','Bản gốc nằm ở kho lưu trữ đang bị địch chiếm. Phá hai đài liên lạc của chúng trước khi chúng gọi thêm quân tới.','Bản gốc có thật. Ba chữ ký dưới Hiến Chương: Elara, Varo, Trầm.'],
      ['Đoàn Xe Của Elara','trek',escort(4,6),'rush','Chủ tịch Elara đi đường bộ tới đọc tận mắt. Địch biết. Đi cùng đoàn xe của bà, không có căn cứ nào để dựa.','Elara đọc xong, gấp lại, và hỏi: "Còn ai biết là tôi không biết?"',{ raid:true, gear:'armour' }],
      ['Thành Phố Xuống Đường','delta',hold(2,7),'rush','Tin lộ ra. Westbrook xuống đường, địch nhân lúc đó tràn vào. Giữ hai cửa ngõ, không ai được bắn vào dân.','Không một viên đạn nào hướng vào trong. Người biểu tình mang nước ra cho lính.'],
      ['Kẻ Nhắm Vào Elara','valleys',slay('marshal',2,14),'steady','Hai chỉ huy địch dẫn quân chặn đường Elara về thủ đô. Họ không tin bà.','Elara về tới nơi. Việc đầu tiên bà làm là gọi Varo vào phòng, đóng cửa.'],
      ['Thống Chế Đặt Kiếm','fortress',raze,'turtle','Varo bị đình chỉ. Nhân lúc không ai chỉ huy, địch chiếm thành Mercer. Lần đầu bạn chỉ huy một mình.','Thành Mercer lấy lại. Varo gửi tới một dòng: "Mũi trái chậm hai phút. Còn lại tốt."',{ gear:'guns' }],
    ] },
    { name: 'Cánh Cửa Trên Đảo', biome: 'plains', intro: 'Kháng Chiến dồn cả hạm đội đánh vào đảo tổng hành dinh. Varo đang bị giam ở đó.', missions: [
      ['Chặn Cửa Biển','strait',toll('sea',18),'rush','Hạm đội đỏ lao qua eo. Đánh chìm mười tám tàu trước khi chúng tới đảo.','Sigrid nói: "Chưa hết." Bà hiếm khi nói điều hiển nhiên.',{ gear:'navy' }],
      ['Tàu Tiếp Tế Cuối','islands',piracy(9),'steady','Hạm đội vây đảo sống nhờ tàu tiếp tế. Đánh chìm chín chiếc.','Hải còn đạn cho một trận. Ông sẽ dùng hết, Sigrid biết.',{ gear:'navy' }],
      ['Cảng Của Hải','port',storm,'turtle','Cảng nhà của hạm đội đỏ. Chiếm nó thì họ không còn chỗ quay về.','Trên tường cảng có danh sách tàu chìm, cả tàu của ta. Có hoa mới.',{ gear:'navy' }],
      ['Hai Soái Hạm','fjord',slay('flagship',2),'turtle','Hai tàu lớn nhất của Hải mở đường tới đảo. Sigrid xin tự làm.','Hải nhảy xuống biển. Sigrid cho vớt ông lên, đưa ông cái khăn. Không ai nói gì.',{ gear:'navy', biome:'snow' }],
      ['Cánh Cửa','citadel',survive(12),'rush','Mọi thứ Kháng Chiến còn lại đổ lên đảo. Giữ tổng hành dinh.','Lính gác đã chết hết, vậy mà cửa hầm không mở. Varo ngồi tựa vào nó, súng hết đạn, đã đi từ lâu.'],
    ] },
    { name: 'Trả Nợ', biome: 'plains', intro: 'Elara cho dừng Zenith và mọi trạm thuế nước. Trầm trả lời: quá muộn hai mươi năm.', missions: [
      ['Món Nợ Của Varo','bay',raze,'steady','Căn cứ hải quân cuối cùng của địch vẫn bắn vào tàu gỡ trạm thuế. Phá nó.','Trạm thuế nước cuối cùng được tháo. Có người xin giữ cái biển làm bàn ăn.',{ gear:'navy' }],
      ['Đường Về Của Sư Đoàn Chín','convoy',trek(14,8),'steady','Tàu chở quân của Brandt lạc trong vùng biển địch. Dẫn họ ra.','Brandt bước lên bờ, việc đầu tiên là hỏi nước sôi.'],
      ['Khiên Vay Mượn','steppe',strike('ward',3),'turtle','Kháng Chiến dựng khiên theo bản vẽ của Claire. Claire chỉ cho ta chỗ hở.','"Tôi vẽ chỗ hở đó cố ý", Claire nói. "Phòng khi ai đó dùng nó để chờ chết."'],
      ['Những Người Gánh Cuối Cùng','highland',ambush(12),'steady','Đường mòn chỉ còn chở đạn. Chặn mười hai xe thì trận cuối sẽ ngắn hơn.','Người lái xe cuối cùng tự dừng lại. Anh ta hỏi đường về Bến Nước.',{ biome:'jungle' }],
      ['Ba Bãi Sông','fords',storm,'turtle','Ba đồn cuối trên sông. Bên kia là vùng đất Trầm thề không trả.','Dân hai bờ đứng xem cầu được nối. Chưa ai qua, nhưng chưa ai bỏ về.'],
    ] },
    { name: 'Bảy Lá Cờ', biome: 'snow', intro: 'Bảy nước xin đứng giữa, bàn chuyện ngừng bắn. Trầm cử người tới, và cử cả quân tới.', missions: [
      ['Bàn Đàm Phán','redoubt',guard('radar',2,3,11),'rush','Cuộc họp truyền đi qua ba đài phát. Phe cứng rắn của Kháng Chiến muốn nó im. Giữ hai đài.','Nguyệt, người của họ, đứng cạnh người của ta chặn cửa suốt mười một phút.'],
      ['Trại Trong Tuyết','highland',rescue(10,4),'turtle','Kháng Chiến giữ con tin để ép bảy nước rời bàn. Bốn trại.','Trong số người được cứu có hai lính Kháng Chiến, bị nhốt vì muốn về nhà.',{ gear:'foot' }],
      ['Mưa Tên Lửa','maze',hunt(16),'turtle','Trầm cho nạp đầu đạn cuối cùng ở phương bắc. Mười sáu phút.','Nguyệt gọi cho Trầm. Hai người nói chuyện một tiếng. Bà ấy khóc khi gác máy.'],
      ['Vịnh Băng','atoll',strike('reactor',4),'turtle','Bốn lò trên đảo nuôi điện cho lá khiên của Trầm. Đưa hạm đội tới dập.','Hải, từ phòng giam, chỉ cho Sigrid luồng nước không có mìn.',{ gear:'navy' }],
      ['Thầy Và Trò','gorge',raze,'turtle','Cương chặn đường bằng sư đoàn tăng cuối cùng. Brandt xin được đi đầu.','Hai chiếc tăng dừng cách nhau mười mét. Cửa nắp mở cùng lúc. Brandt mang theo hai cái ca.',{ gear:'armour' }],
    ] },
    { name: 'Ra Ngoài Xem Đèn', biome: 'plains', intro: 'Trầm còn một đạo quân, một pháo đài và một lời thề. Đèn cả thế giới đang chờ bật lên.', missions: [
      ['Đường Dây Cuối','narrows',escort(8,11),'steady','Mười một xe chở dây điện cho vùng đất cuối chưa có đèn. Địch vẫn bắn.','Dây kéo tới làng Bến Nước. Chưa ai dám bật.'],
      ['Kho Dưới Núi','fortress',hunt(17),'turtle','Trầm giữ một đầu đạn đủ xóa cả hai bên. Leo tin ông ấy sẽ không bấm. Đừng thử.','Chìa khóa đã bị bẻ gãy sẵn trong ổ. Leo nói đúng.'],
      ['Phá Vòng Ngoài','camps',storm,'turtle','Ba cứ điểm che pháo đài cuối cùng. Chiếm hết.','Vòng ngoài đã thủng. IRIS nói nó đếm lại quân địch hai lần cho chắc. Rất nhiều.',{ gear:'armour' }],
      ['Trước Bình Minh','bastion',survive(13),'rush','Trầm đánh trước, ngay trong đêm, bằng mọi thứ ông có. Giữ tới sáng.','Trời sáng. Grace tắt đèn phòng mổ lần đầu sau ba ngày.'],
      ['Ngày Quyết Định','verdict',final,'rush','Hai đạo quân, một chiến trường, trên bộ, trên biển và trên không. Phá ba máy phát khiên, rồi phá trung tâm chỉ huy của Kháng Chiến.','Trầm bước ra, đặt cây bút lên bàn. Bên kia sông, một làng bật đèn.'],
    ] },
  ],
};

export const JOURNEYS: Record<Faction, Journey> = { kc, ld };
