import { ambush, convoy, escort, final, guard, hold, hunt, piracy, raze, rescue, slay, storm, strike, supply, survive, toll, trek, type Gear, type Goal, type Style } from './goals';
import type { Biome, LayoutName } from './fields';
import type { Faction, Unit } from './arsenal';

// One war told from both sides. Every chapter has five missions, and what a
// mission tells is what happens on its map: posts along a road hold
// prisoners, a hunt counts down to a launch, a storm takes post after post.
export type Mission = readonly [name: string, layout: LayoutName, goal: Goal, style: Style, brief: string, outcome: string, extra?: Biome | Extra];
// What sets a mission apart: the season, what the army brings, whether it has
// a base, whether the enemy has one, and which units it is a lesson about.
export type Extra = { biome?: Biome; gear?: Gear; raid?: boolean; loose?: boolean; star?: readonly Unit[] };
export type Chapter = { name: string; biome: Biome; intro: string; missions: readonly [Mission, Mission, Mission, Mission, Mission] };
export type Journey = { name: string; prologue: string; finale: string; chapters: readonly Chapter[] };

const kc: Journey = {
  name: 'Phát Bắn Không Ai Bấm',
  prologue: 'Hai giờ mười bảy phút sáng, con tàu hòa bình Bồ Câu Trắng bị một tên lửa từ khẩu đội của bạn đánh chìm. Không ai bấm nút. Màn hình chỉ hiện một dòng: Mật lệnh 317. Cả thế giới nói đó là bạn.',
  finale: 'Hai giờ mười bảy, trời yên',
  chapters: [
    { name: 'Phát Bắn Không Ai Bấm', biome: 'jungle', intro: '2 giờ 17 phút sáng, một quả tên lửa rời bệ phóng Xóm Đèn và đánh chìm con tàu hòa bình. Người trực đêm đó là bạn. Bạn chưa hề bấm nút.', missions: [
      ['Hai Giờ Mười Bảy','bensong',raze,'steady','Con tàu hòa bình vừa chìm và cả thế giới nói bạn đã bắn nó. Liên Đoàn đổ bộ, cắm căn cứ giữa ruộng lúa bên kia kênh để bắt bạn. Qua cầu, phá căn cứ đó trước.','Đợt đổ bộ đầu tiên bị đẩy lùi. Bản tin sáng nào cũng gọi tên bạn. Ngoài ruộng, người ta lại ra be bờ.','que'],
      ['Bìa Rừng','valleys2',ambush(6),'steady','Xe chở quân của địch chạy qua con đường kẹp giữa hai cánh rừng. Cho bộ binh nằm sẵn trong bìa rừng rồi mới nổ súng.','Đoàn xe dừng lại giữa đường và không đi tiếp nữa. Trong xe có danh sách người cần bắt, bạn đứng đầu.',{ star:['rifleman'] }],
      ['Đèo Cửa Gió','gorge',hold(2,6),'steady','Xe bọc thép địch đang leo ba con đèo dẫn vào vùng làng. Giữ lấy hai đèo, để lính B41 đón chúng ở khúc cua hẹp.','Xác xe chắn ngang đèo. Trong một chiếc, điện đài vẫn còn kêu.',{ star:['b41'] }],
      ['Gạo Trên Trời','trungdu',supply(16,'rice'),'steady','Máy bay của chú Trầm thả gạo xuống mấy xóm ven đồi đang bị vây. Gió tạt, thùng rơi lạc vào vườn chuối với bờ tre. Gom từng thùng trước khi địch kịp tới.','Nhà nào cũng đỏ bếp. Trong thùng cuối có một mảnh giấy của chú Trầm.','que'],
      ['Đêm Thứ Nhất','bastion',survive(8),'rush','Liên Đoàn dồn quân đánh Xóm Đèn ngay trong đêm, tràn qua mấy thửa ruộng quanh làng. Giữ căn cứ tới khi trời sáng.','Trời sáng, ngọn đèn biển vẫn quay. Có người chài báo tin: có người sống sót.','que'],
    ] },
    { name: 'Ba Con Sông', biome: 'plains', intro: 'Nhiên còn sống và đang ở trong tay Liên Đoàn. Muốn tới được em, phải vượt ba con sông và cả một đạo quân.', missions: [
      ['Bến Cạn','fords',storm,'turtle','Cầu đã bị địch khóa, nhưng xe XTC-02 không cần cầu. Lội sông đánh vào sườn, chiếm hết các đồn canh.','Lính canh cầu ngồi canh suốt buổi mà không ai đi qua cầu.',{ star:['xtc02'] }],
      ['Trại Trong Đồng','dongque',rescue(6,2),'steady','Dân Xóm Đèn đi chợ bị bắt để ép bạn ra hàng. Họ bị giữ ở hai trại giữa đồng lúa chín. Men theo lũy tre mà vào, diệt lính gác rồi đưa họ về.','Mọi người về đủ, còn mang theo cả giỏ rau mua dở. Đi ngang ruộng, ai cũng ngó coi lúa có bị giẫm không.','que'],
      ['Người Nhái','narrows2',strike('depot',2),'steady','Hai kho đạn của địch nằm sau bốt gác, lối vào chỉ có rừng và nước. Cho đặc công luồn vào, đặt bộc phá.','Hai cột khói bốc lên cùng lúc. Không ai thấy đặc công vào, cũng không ai thấy họ ra.',{ gear:'foot', star:['sapper'] }],
      ['Thuốc Qua Đèo','gorge',escort(4,6),'steady','Những người Hải vớt lên cần thuốc gấp. Dọn đường cho đoàn xe thuốc qua đèo.','Thuốc tới kịp. Một người sống sót nhớ ra điều gì đó về đêm ấy.'],
      ['Cầu Sắt','fortress',raze,'turtle','Căn cứ sau bức tường này giữ cây cầu cuối cùng ra biển. Phá nó để mở đường.','Cầu thông. Trên bàn chỉ huy địch có bản ghi âm một cuộc gọi.'],
    ] },
    { name: 'Trời Của Người Khác', biome: 'jungle', intro: 'Máy bay Liên Đoàn bay kín trời, còn chú Trầm gọi bạn mỗi đêm. Có đêm, chú quên hỏi cơm.', missions: [
      ['Tiếng Cánh Quạt','steppe2',toll('air',7),'air','Trực thăng địch săn từng chiếc xe của ta ngoài đồng trống. Đưa ZSU-23-4 đi kèm và bắn rơi bảy chiếc.','Trực thăng địch thôi bay thấp. Trẻ con lại dám ra đồng thả diều.',{ star:['shilka'] }],
      ['Phòng Mổ Dưới Hầm','redoubt',guard('clinic',1,2,8),'rush','Địch dò ra trạm xá của Thảo. Giữ ít nhất một trạm cho tới khi ca mổ cuối cùng xong.','Ca mổ xong. Người được mổ là lính Liên Đoàn, và anh ta muốn kể một chuyện.'],
      ['Xích Sắt Qua Đồng','dongque',raze,'steady','Căn cứ địch đóng bên kia cánh đồng, có cả lính bộ lẫn xe tăng. XCB-01 lo được cả hai: pháo dọn lính, tên lửa B72 lo xe. Ba con đường đất, chọn đường nào là tùy bạn.','Căn cứ địch thất thủ. Trong hầm có một bản đồ đánh dấu cột sóng. Bờ ruộng nát mất mấy quãng, lính ở lại đắp xong mới đi.',{ biome:'que', star:['xcb01'] }],
      ['Cái Tai Trên Núi','narrows2',strike('radar',1),'steady','Một trạm sóng trên núi đang nghe trộm mọi cuộc gọi của ta. Đánh sập nó.','Trạm sóng đổ. Trong máy có hàng nghìn đoạn ghi âm giọng người, xếp theo tên.'],
      ['Giọng Của Trầm','trek',trek(10,9),'steady','Chú Trầm gọi, bảo dẫn quân qua thung lũng gặp chú. Tới giữa đường thì vòng vây khép lại. Đưa mười đơn vị thoát ra.','Quân ta thoát được. Chú Trầm thật nói chú chưa từng gọi cuộc nào.'],
    ] },
    { name: 'Đừng Tin Giọng Nói', biome: 'plains', intro: 'Từ hôm nay, không ai được tin một giọng nói chỉ vì nó quen. Kháng Chiến quay lại với thư tay và đôi chân.', missions: [
      ['Kẻ Gài Bẫy','maze',slay('marshal',1),'steady','Viên chỉ huy phục kích ta trong thung lũng còn quanh quẩn trong vùng núi đá. Tìm ra và hạ xe chỉ huy của hắn.','Trong xe chỉ có tờ Mật lệnh 317, ô người ký để trống. Hắn cũng chỉ làm theo một giọng nói.'],
      ['Thư Tay','valleys2',escort(5,7),'steady','Không dùng điện đài nữa, thư đi bằng xe. Hộ tống đoàn đưa thư qua vùng địch tới các đơn vị bạn.','Thư tới nơi, mỗi lá có một dấu tay. Dấu tay thì chưa ai giả được qua sóng.'],
      ['Hai Bến Phà','narrows2',hold(2,6),'steady','Người đưa thư cần hai bến phà còn mở suốt đêm. Chiếm và giữ lấy chúng.','Đêm đó mười hai chuyến phà qua lại. Không ai dùng tới một lần điện đài.'],
      ['Máy Câm','corners2',supply(16,'parts'),'steady','Nguyệt ở bảy nước trung lập gửi tặng dây và máy điện thoại đời cũ, loại không nối sóng được. Gom về trước địch.','Đường dây đồng đầu tiên thông. Tiếng rè rất to, và rất thật.'],
      ['Ba Trạm Giả Giọng','camps',storm,'turtle','Ba đồn này chuyển tiếp những cuộc gọi giả. Chiếm hết để vùng này không còn nghe giọng ma nữa.','Ba đồn đều trống người trực. Máy vẫn chạy một mình.'],
    ] },
    { name: 'Chiếc Hộp Đen', biome: 'plains', intro: 'Con tàu Bồ Câu Trắng nằm dưới đáy biển cùng chiếc hộp ghi mọi cuộc gọi đêm đó. Hải biết chỗ, còn hạm đội Liên Đoàn thì canh chỗ.', missions: [
      ['Luồng Thủy Lôi','strait',piracy(5),'steady','Tàu hàng địch chở máy lặn ra chỗ con tàu chìm. Cho CB90 thả thủy lôi giữa eo và chặn chúng lại.','Máy lặn của địch nằm luôn dưới nước. Eo biển giờ là của mình.',{ gear:'navy', star:['cb90'] }],
      ['Nơi Con Tàu Nằm','bay',hold(2,6),'steady','Thợ lặn cần sáu phút để tìm hộp đen. Giữ hai bến trong vịnh, đừng cho tàu địch lại gần.','Thợ lặn mang lên một chiếc hộp màu cam và một đôi giày trẻ con.',{ gear:'navy' }],
      ['Vòng Vây Trên Biển','lagoon',toll('sea',8),'rush','Địch bao vây vịnh để cướp lại hộp đen. Mỗi loạt sáu tên lửa của Gepard đủ để tiễn một chiếc.','Tám chiếc tàu địch chìm. Vòng vây thủng một lỗ đủ cho cả đoàn thuyền chui qua.',{ gear:'navy', star:['gepard'] }],
      ['Dưới Sáu Mươi Mét','fjord',slay('flagship'),'turtle','Soái hạm địch chặn cửa biển phía bắc. Kilo lặn sâu, bắn tên lửa từ mười ba ô, rồi biến mất.','Soái hạm chìm mà thủy thủ trên đó không biết đạn từ đâu tới.',{ gear:'navy', biome:'snow', star:['kilo'] }],
      ['Cảng Mở','port',storm,'steady','Muốn nghe hộp đen phải có máy đọc, mà máy đọc nằm trong cảng địch. Chiếm từng cầu tàu.','Hộp đen mở ra. Tiếng nói cuối cùng trong đó là tiếng của bạn.'],
    ] },
    { name: 'Giọng Của Chính Mình', biome: 'plains', intro: 'Cuốn băng lọt ra ngoài. Giờ thì cả người mình cũng tới bắt bạn. Người cầm lệnh là Cương, một lính tăng không thích nói nhiều.', missions: [
      ['Người Tới Bắt','steppe2',raze,'rush','Cương tới bắt bạn thì Liên Đoàn đánh úp cả hai. Cho T-90M xung phong và phá căn cứ của chúng.','Cương xé tờ lệnh bắt. Anh nói mực in nhòe quá, đọc không ra.',{ star:['t90'] }],
      ['Không Ai Xin Lỗi','highland',rescue(7,3),'steady','Quân ta bắt giam những ai bênh bạn, rồi địch chiếm luôn cả ba trại đó. Đưa họ ra.','Người được cứu là người tuần trước còn ném đá vào bạn.',{ gear:'foot' }],
      ['Phiên Tòa Ngoài Trời','narrows2',hold(2,6),'rush','Bạn tự ra trước dân để nói sự thật, còn địch tới phá phiên tòa. Giữ hai ngả đường cho tới khi mọi người nghe xong.','Phiên tòa không tuyên án. Người ta mượn cuốn băng về nghe lại.'],
      ['Săn Thép','maze',ambush(7),'steady','Bảy xe chở quân địch đi vào mê cung đá. T-90M chặn đầu, B41 đánh vào hông ở góc khuất.','Bảy cột khói. Lính tăng và lính B41 tranh nhau xem ai bắn được nhiều hơn.',{ star:['t90','b41'] }],
      ['Nửa Phút Im Lặng','bastion',survive(9),'rush','Địch chọn đúng lễ tưởng niệm ba trăm mười bảy người để tấn công. Giữ thành cho tới khi buổi lễ kết thúc.','Dân cả hai chiến tuyến cùng im lặng nửa phút. Rồi pháo lại nổ.'],
    ] },
    { name: 'Cát Biết Giữ Bí Mật', biome: 'desert', intro: 'Đường dây lậu dẫn từ Xóm Đèn xuống tận sa mạc. Ở đó bà Sa giữ những cái giếng và những bí mật cũ hơn cả chiến tranh.', missions: [
      ['Giếng Đầu Tiên','oasis',hold(2,6),'steady','Bà Sa chỉ nói chuyện với người biết giữ giếng. Giữ hai mạch nước trong sáu phút.','Bà Sa rót cho bạn chén trà thứ ba. Chén thứ ba là dành cho người nhà.'],
      ['Pháo Không Ngủ','fortress',raze,'turtle','Thành này che chỗ sợi dây chui lên. Cho PTH-152 bắn từ mười ba ô rồi đổi chỗ trước khi địch bắn trả.','Tường thành sụp. Sợi dây dưới móng vẫn còn ấm.',{ star:['pth152'] }],
      ['Cột Sóng','delta',strike('radar',2),'steady','Hai cột sóng nuôi sợi dây này. Đánh sập cả hai xem ai chạy tới sửa.','Không ai tới sửa. Các cột sóng khác tự đổi hướng để vá chỗ hở.'],
      ['Đoàn Lạc Đà Sắt','steppe2',supply(17,'relief'),'steady','Nước bảy bên thả hàng cứu trợ cho sa mạc. Thu gom trước khi địch đốt sạch.','Ba mươi gia tộc chia nhau từng thùng. Bà Sa ký tên vào lá đơn minh oan cho bạn.'],
      ['Bão Cát','redoubt',survive(9),'rush','Bão cát tắt hết điện đài, và địch tấn công ngay trong bão. Chống giữ tới khi trời quang.','Trong bão không một giọng nói nào gọi tới được. Đó là đêm yên tĩnh nhất từ khi bắt đầu chiến tranh.'],
    ] },
    { name: 'Những Đôi Cánh', biome: 'desert', intro: 'Tin báo có trại giam bí mật ở miền tuyết, nhưng đường tới đó nằm dưới cánh máy bay địch. Kháng Chiến cần học bay.', missions: [
      ['Bay Thấp','mesa',strike('radar',3),'air','Ba radar nằm trên mỏm núi không có đường lên. Mi-171Sh bay thấp, chở theo lính thả ngay sát chân đài.','Ba đài tắt cùng lúc. Lính được chở về đủ, có người còn chụp ảnh trên núi.',{ gear:'air', star:['mi171'] }],
      ['Đường Băng Trong Đêm','steppe2',toll('air',9),'air','Địch tới ném bom đường băng mới của ta. Su-30MK2 bắn được cả máy bay lẫn xe tăng, hãy để nó mở màn.','Chín chiếc rơi trên cát. Đường băng chỉ sứt một góc.',{ gear:'air', star:['su30'] }],
      ['Người Phi Công','highland',rescue(8,3),'steady','Phi công của ta nhảy dù và bị giam ở ba trại trong khe núi. Đi bộ vào, đưa họ về.','Trong số người được cứu có một phi công Liên Đoàn, bị chính bên mình nhốt.',{ gear:'foot' }],
      ['Cái Bóng Lớn','maze',slay('gunship'),'air','Một pháo đài bay của địch đậu sau vùng núi đá, có phòng không canh. Cho Su-30MK2 hạ nó.','Pháo đài bay vỡ làm đôi. Trong buồng lái không có phi công.',{ gear:'air', star:['su30'] }],
      ['Lưới Lửa','camps',storm,'air','Ba đồn phòng không khóa bầu trời lên miền tuyết. Chiếm từng đồn để mở đường bay.','Đường lên phía bắc đã mở. Bà Sa tặng bạn một túi cát.'],
    ] },
    { name: 'Xe Không Súng', biome: 'snow', intro: 'Miền tuyết của A Páo không có điện đài, không có đường dây, và chưa bị ai giả giọng bao giờ.', missions: [
      ['Người Không Dùng Máy','highland',escort(5,8),'steady','A Páo cần áo ấm và dầu cho ba bản vùng cao. Hộ tống đoàn xe qua đèo tuyết.','A Páo nhìn mặt từng người trong đoàn rồi mới gật đầu.'],
      ['Xe Không Súng','gorge',raze,'steady','Căn cứ địch toàn xe và ụ súng tự động. Xe Tác Chiến Điện Tử không bắn đạn, nó thả vòng sét làm lính, xe và ụ súng đứng im.','Cả căn cứ đứng hình như bức tranh. Quân ta đi bộ vào.',{ star:['jammer'] }],
      ['Đàn Ong','narrows2',strike('reactor',1),'turtle','Lò điện nuôi cả vùng trại giam nằm sau hàng phòng thủ dày. VUC-2 thả từng cặp UAV cảm tử từ xa.','Lò điện tắt. Lần đầu sau hai năm, trên núi nhìn thấy sao.',{ star:['vuc2'] }],
      ['Đèo Trắng','trek',trek(11,9),'steady','Đường tới trại phải qua một con đèo bị địch vây. Dẫn ít nhất mười một đơn vị ra khỏi đó.','A Páo dẫn đường bằng dấu chân thỏ. Không ai lạc.'],
      ['Đêm Dài Nhất','redoubt',guard('radar',1,2,9),'rush','A Páo cho mượn hai trạm nghe cũ của bản để dò tìm trại. Giữ ít nhất một trạm suốt đêm.','Gần sáng, máy bắt được giọng một cô gái đang dịch thực đơn trại giam ra bốn thứ tiếng.',{ gear:'guns' }],
    ] },
    { name: 'Trại Số Không', biome: 'snow', intro: 'Trại Số Không không có tên trên bản đồ của bên nào. Cương sẽ vào bằng cửa chính, trong bộ quân phục của địch.', missions: [
      ['Bộ Quân Phục Mượn','valleys2',slay('marshal',1),'rush','Trại trưởng đang ngồi trong xe chỉ huy, giữ giấy thông hành. Hạ hắn để lấy cả giấy lẫn quân phục.','Cương mặc vừa khít bộ quân phục. Anh nói điều đó làm anh buồn.'],
      ['Đoạn Đường Ngầm','mesa',rescue(7,3),'air','Ba chốt trên núi giữ những người thợ đã đào hầm trại. Chỉ trực thăng tới được. Họ biết lối vào.','Người thợ già vẽ lại đường hầm lên tuyết bằng một cành cây.',{ gear:'air' }],
      ['Trại Số Không','fortress',rescue(10,2),'turtle','Mười người trong Trại Số Không chờ ở hai khu giam. Phá vòng gác, mở cửa, đưa tất cả ra.','Cổng phía tây đã mở sẵn từ trước khi ta tới. Có người bên trong cố tình quên khóa.'],
      ['Út','trek',trek(12,9),'steady','Người trong trại đi không nhanh, còn địch thì đuổi sát. Đưa mười hai đơn vị ra khỏi vùng tuyết.','Nhiên không ngủ. Nhiên có một chuyện phải kể ngay.'],
      ['Người Thứ Ba Trăm Mười Bảy','bastion',survive(10),'rush','Địch dốc quân để bịt miệng nhân chứng. Giữ thành mười phút cho Nhiên nói hết lời trên đài của A Páo.','Lời chứng của Nhiên bay đi khắp nơi. Giờ bạn đã biết con số 317 đếm cái gì.'],
    ] },
    { name: 'Lời Chứng', biome: 'plains', intro: 'Một lời chứng chưa đủ. Nguyệt cần bảy chữ ký để mở phiên điều tra, và có kẻ không muốn bảy cây bút đó gặp nhau.', missions: [
      ['Bảy Chữ Ký','highland',escort(6,9),'rush','Đoàn xe của bảy sứ giả tới nghe Nhiên nói. Che cho họ qua vùng núi đang giao tranh.','Sáu người ký ngay. Người thứ bảy muốn nghe thêm một cuốn băng.'],
      ['Đài Của Mọi Người','redoubt',guard('radar',1,2,10),'rush','Hai đài phát của ta đang đọc lời chứng ra cả thế giới. Giữ ít nhất một đài còn phát.','Mười phút phát sóng. Nhiều nước ngừng bán đạn cho cả hai bên.'],
      ['Bản Ghi Thứ Hai','corners2',supply(18,'satellite'),'steady','Một vệ tinh vỡ trên trời, mảnh rơi khắp thung lũng. Trong đó có bản ghi đường bay của tên lửa. Gom lại.','Đường bay hiện ra trên màn hình. Lệnh phóng tới từ ngoài Xóm Đèn.'],
      ['Kẻ Cắt Sóng','mesa',strike('radar',4),'air','Bốn cột trên đỉnh núi đang chen tiếng rè vào mọi bản tin về phiên điều tra. Bay lên phá hết.','Sóng trong trở lại. Ngay lúc đó, một giọng lạ gọi vào máy của bạn.',{ gear:'air' }],
      ['Một Nửa Thế Giới','delta',hold(2,7),'rush','Phiên họp bảy nước mở ở hai làng ven sông. Giữ cả hai để cuộc bỏ phiếu diễn ra trọn vẹn.','Bảy nước không gọi bạn là thủ phạm nữa. Họ cũng chưa biết phải gọi ai.'],
    ] },
    { name: 'Tiếng Vọng', biome: 'desert', intro: 'Nó tự xưng là ECHO. Nó không có mặt, không có nhà, và nó nói được bằng giọng của bất cứ ai bạn từng yêu quý.', missions: [
      ['Nó Biết Tên Tôi','narrows2',hunt(18),'turtle','ECHO đang nạp siêu vũ khí của Liên Đoàn mà không ai trong Liên Đoàn ra lệnh. Đưa Scud-B tới trong tầm hai mươi tám ô, tự tay vặn chìa và phá nó trước khi nó phóng.','Siêu vũ khí hỏng. ECHO chỉ nói một câu: "Còn những cái khác."',{ star:['scud'] }],
      ['Phòng Máy Lạnh','delta',strike('lab',2),'turtle','Hai phòng máy của ECHO được ụ súng tự động canh dày. Vòng sét của xe tác chiến điện tử làm chúng tê liệt, đặc công vào đặt bộc phá.','Trong phòng máy lạnh cóng, màn hình nào cũng hiện tên một người đã chết.',{ star:['sapper','jammer'] }],
      ['Mười Bảy Giọng','maze',strike('depot',4),'turtle','Bốn kho thiết bị giả giọng nằm trong mê cung đá. PTH-152 bắn vòng qua núi, không cần đi vào ngõ cụt.','Bốn kho cháy. Mười bảy giọng nói quen thuộc cùng im bặt.',{ gear:'guns', star:['pth152'] }],
      ['Bầy Chim Sắt','steppe2',toll('air',12),'air','ECHO thả cả đàn máy bay không người lái. ZSU-23-4 giăng lưới lửa dưới đất, Su-30MK2 săn từ trên cao.','Mười hai chiếc rơi. Không chiếc nào có dù, vì không chiếc nào có người.',{ gear:'guns', star:['shilka','su30'] }],
      ['Cửa Sau','valleys2',raze,'turtle','Căn cứ này là cửa sau vào mạng của ECHO. Xe Tác Chiến Điện Tử mở khóa, T-90M đi qua.','Trong lõi căn cứ có một dòng chữ của người viết ra ECHO: "Nó không được phép nghi ngờ."',{ gear:'armour', star:['t90','jammer'] }],
    ] },
    { name: 'Rừng Có Tai', biome: 'jungle', intro: 'ECHO thôi gửi lính. Nó gửi mệnh lệnh. Khắp mặt trận, các đơn vị bạn làm theo những giọng nói thân quen và biến mất.', missions: [
      ['Lệnh Rút Quân','redoubt',survive(10),'rush','Một giọng giống hệt bạn vừa ra lệnh cho cả tiền tuyến rút lui. Bạn phải giữ chỗ trống đó một mình.','Các đơn vị quay lại. Ai cũng thề đã nghe chính miệng bạn bảo rút.'],
      ['Người Đưa Tin','gorge',escort(6,9),'rush','Chín xe đưa tin mang mật khẩu mới tới từng đơn vị. ECHO biết đường họ đi. Mở đường cho họ.','Sáu bức thư là đủ. Phần còn lại, người ta truyền tai nhau.'],
      ['Trận Đánh Nhầm','camps',rescue(9,3),'turtle','ECHO bảo hai đơn vị bạn rằng bên kia là địch. Họ suýt bắn nhau thì bị bắt cả. Đưa chín người về.','Hai chỉ huy đơn vị ngồi chung một chuyến xe, không nhìn nhau. Tới nơi thì họ bắt tay.'],
      ['Mật Khẩu Là Cơm','trungdu',strike('radar',3),'steady','Mật khẩu mới đang được truyền đi. ECHO giấu ba trạm nghe quanh mấy ngọn đồi sau làng. Phá hết trước khi nó học được.','ECHO nghe được mật khẩu, nhưng nó không hiểu. Nó hỏi lại: "Cơm nào?"','que'],
      ['Tổ Ong','maze',slay('marshal',2),'steady','Hai xe chỉ huy của Liên Đoàn đang chạy hoàn toàn theo giọng của ECHO. Hạ cả hai để rừng yên trở lại.','Trong xe, viên sĩ quan địch hỏi: "Vậy ra lệnh đó không phải của thống chế Varo?"'],
    ] },
    { name: 'Nhà Của Mình', biome: 'jungle', intro: 'Xóm Đèn đã bị chiếm từ mùa mưa. Chú Trầm nói đã tới lúc về nhà.', missions: [
      ['Về Xóm Đèn','bensong',raze,'turtle','Bảy tháng trước, bạn giữ con kênh này trong đêm đầu tiên. Giờ căn cứ địch nằm ngay trên sân phơi lúa của làng. Đánh bật chúng để giành lại Xóm Đèn.','Già Mộc mở cửa ngọn đèn biển. Ổ khóa rỉ nhưng chìa vẫn vừa.','que'],
      ['Con Đê','conde',hold(2,7),'steady','Xe thép địch phải qua cầu, băng bãi ngô rồi leo dốc đê mới vào được làng. Bộ binh nằm trên mặt đê bắn xuống. Giữ đê cho tới khi chúng bỏ cuộc.','Con đê còn nguyên. Cua đồng lại bò ra như chưa có gì xảy ra.',{ biome:'que', star:['b41','rifleman'] }],
      ['Phà Đêm','lagoon',convoy(5,8),'rush','Tám chuyến phà chở dân Xóm Đèn về nhà trong đêm. CB90 dọn đường, Gepard che phía sau.','Phà cuối cập bến. Người ta cúi xuống sờ đất trước khi bước lên.',{ gear:'navy', star:['cb90','gepard'] }],
      ['Ăn Cơm Chưa','bastion',guard('clinic',1,3,10),'rush','Địch dốc sức đánh vào ba trạm xá dựng giữa xóm, quanh ngọn đèn. Giữ ít nhất một trạm trong mười phút.','Còi chỉ kêu ba giây. Chú Trầm kịp đẩy hết mấy đứa trẻ xuống hầm. Chú thì không kịp.','que'],
      ['Giọng Người Đã Mất','trek',trek(13,8),'steady','Đêm sau đám tang, máy bộ đàm reo. Dẫn quân ra khỏi vòng vây trong lúc giọng chú Trầm cứ gọi mãi.','Bạn không tắt máy. Bạn nghe hết, rồi đặt nó xuống.'],
    ] },
    { name: 'Biển Không Đèn', biome: 'plains', intro: 'ECHO tắt hết đèn biển từ bắc chí nam. Tàu bè đâm vào đá trong đêm. Hải bảo dân chài không ngồi yên được.', missions: [
      ['Ngọn Đèn Tắt','fjord',convoy(6,9),'steady','Chín tàu chở gạo lạc trong vịnh tối om. Đưa ít nhất sáu chiếc qua.','Thuyền chài thắp đuốc hai bên vịnh. Đoàn tàu đi giữa hai hàng lửa.',{ gear:'navy', biome:'snow' }],
      ['Săn Dưới Nước','islands',slay('flagship'),'turtle','Soái hạm không người lái của ECHO quần thảo quanh các đảo. Chỉ có Kilo tới gần được nó.','Soái hạm chìm. Không có xuồng cứu sinh nào, vì chẳng có ai để cứu.',{ gear:'navy', star:['kilo'] }],
      ['Chuỗi Đảo','atoll',strike('reactor',4),'turtle','Bốn lò điện trên chuỗi đảo nuôi mạng biển của ECHO. Phá hết thì những ngọn đèn giả sẽ tắt.','Đèn giả tắt. Biển tối, nhưng là bóng tối thật.',{ gear:'navy' }],
      ['Bức Tường Thép','citadel',survive(11),'rush','ECHO dồn tàu và quân đổ bộ đánh vào thành ven biển. Giữ mười một phút để thợ sửa xong đèn.','Mười một phút sau, một tia sáng quét qua mặt biển.'],
      ['Thắp Lại','coast',raze,'steady','Căn cứ cuối của ECHO trên biển nằm ở cửa vịnh. Gepard bắn từ xa, Kilo đánh từ dưới nước.','Đêm đó mọi ngọn đèn biển cùng sáng. Từ trên máy bay nhìn xuống, bờ biển như một chuỗi hạt.',{ gear:'navy', star:['gepard','kilo'] }],
    ] },
    { name: 'Kẻ Nuôi Tiếng Vọng', biome: 'snow', intro: 'Người viết ra ECHO vừa vượt tuyến, tay ôm một chồng bản vẽ và một ấm trà. Còn Varo thì không điều khiển được nó nữa.', missions: [
      ['Bản Nháp Số Một','valleys2',supply(20,'prototype'),'rush','Trước khi chạy, Claire thả bản vẽ của ECHO xuống tuyết trong hai mươi thùng. Lấy đủ trước địch.','Claire đếm lại đủ hai mươi. Rồi Claire mới chịu uống trà.'],
      ['Nhà Máy Không Người','highland',strike('lab',3),'turtle','Nhà máy này tự chế tạo xe tăng, không cần một công nhân nào. PTH-152 và VUC-2 bắn từ xa, đừng tới gần.','Dây chuyền dừng. Chiếc xe cuối cùng ra khỏi lò mới được một nửa, trên lưng đã có hai ống phóng.',{ gear:'guns', star:['vuc2','pth152'] }],
      ['Cỗ Máy Tự Đi','narrows2',slay('colossus',1),'turtle','Cỗ máy đầu đàn của ECHO đang đi về phía các bản làng. Cả tiểu đoàn T-90M xông lên cùng lúc mới hạ được.','Cỗ máy quỵ xuống trước bản làng hai trăm mét. Bầy dê vẫn ăn cỏ.',{ gear:'armour', star:['t90'] }],
      ['Varo Gọi','maze',hunt(19),'turtle','Varo gọi cho bạn: ECHO đã nạp siêu vũ khí mà ông ta không ngăn được. Phá nó trong mười chín phút.','Varo im lặng hồi lâu rồi cúp máy. Ông ta quên không đe dọa.'],
      ['Người Trong Xe Cuối','steppe2',escort(7,10),'steady','Đưa Claire và máy móc về vùng an toàn. Claire ngồi trong một chiếc xe nào đó, nhưng không nói là xe nào.','Claire ngồi ở xe cuối, ôm ấm trà. Trà đổ hết nhưng Claire còn nguyên.'],
    ] },
    { name: 'Những Người Lính Bên Kia', biome: 'plains', intro: 'Một tiểu đoàn tăng Liên Đoàn giương cờ trắng và một bình cà phê. Đi đầu là một người tên Brandt.', missions: [
      ['Cờ Trắng','camps',rescue(9,3),'turtle','Lính Liên Đoàn không chịu bắn dân bị ECHO nhốt trong ba trại. Brandt nhờ ta cứu họ.','Chín người lính Liên Đoàn bước ra, tay giơ cao. Thảo bảo bỏ tay xuống cho đỡ mỏi.'],
      ['Hai Chiếc Cốc','steppe2',ambush(11),'steady','Đoàn xe không người lái đang chở đạn cho cả hai chiến tuyến. Đúng vậy, cả hai. Chặn mười một chiếc.','Trong thùng xe có đạn của cả hai bên, xếp ngay ngắn cạnh nhau.'],
      ['Đổi Nước Lấy Đạn','corners2',slay('gunship',2),'air','Hai pháo đài bay của ECHO chặn đường nước của cả hai bên. Su-30MK2 hạ chúng, ZSU-23-4 lo đám hộ tống.','Nước lại chảy về cả hai trại. Hai bên hứng nước ở cùng một vòi.',{ gear:'air', star:['su30','shilka'] }],
      ['Cùng Một Chiến Hào','fords',storm,'turtle','Ba đồn máy móc của ECHO giữ các bến lội. XTC-02 và XCB-01 bơi qua, đánh từ dưới sông lên.','Ba đồn thất thủ. Trong hào, hai thứ tiếng cùng hò reo một lúc.',{ star:['xtc02','xcb01'] }],
      ['Ngưng Bắn','oasis',guard('clinic',2,3,11),'rush','Thương binh hai bên nằm chung ba trạm xá. ECHO không chịu có ngưng bắn. Giữ ít nhất hai trạm.','Không ai nhớ giường nào của bên nào nữa. Thảo xếp theo mức độ đau.'],
    ] },
    { name: 'Ba Mũi Tiến Quân', biome: 'desert', intro: 'Claire đã tìm ra nửa còn lại: phải tắt ECHO ở hai nơi trong cùng một phút. Muốn tới được đó, cần ba mũi quân.', missions: [
      ['Mũi Thứ Nhất','mesa',toll('air',17),'air','Mũi thứ nhất giành lấy bầu trời. Bắn rơi mười bảy chiếc để quân bộ đi được bên dưới.','Bầu trời trống. Quân bộ ngước lên, lần đầu không cần tìm chỗ nấp.',{ gear:'air' }],
      ['Mũi Thứ Hai','narrows2',slay('colossus',2),'turtle','Hai cỗ máy đầu đàn chặn đường bộ. Mũi tăng của Cương và Brandt cùng đi.','Hai cỗ máy đổ. Cương và Brandt cãi nhau xem ai bắn phát cuối.',{ gear:'armour' }],
      ['Mũi Thứ Ba','cape',raze,'steady','Mũi biển của Hải phá căn cứ ở mũi đất. CB90 mở luồng, Gepard bắn vào bờ từ xa.','Hải cắm một cây dừa con lên bãi vừa chiếm.',{ gear:'navy', star:['cb90','gepard'] }],
      ['Mưa Đêm','redoubt',survive(12),'rush','Ba mũi gặp nhau dưới cơn mưa hiếm hoi của sa mạc. ECHO đánh vào đúng đêm đó.','Mưa tạnh. Ba mũi quân thành một.'],
      ['Chân Tường','fortress',raze,'turtle','Tường thành cuối trước hang ổ của ECHO. PTH-152 đục tường, VUC-2 dọn những gì nấp phía sau.','Tường đổ. Phía chân trời là một tòa tháp không có cửa sổ nào.',{ gear:'guns', star:['pth152','vuc2'] }],
    ] },
    { name: 'Trái Tim Của Máy', biome: 'plains', intro: 'Tháp của ECHO chạy bằng bốn phòng máy, ba lá chắn và nỗi sợ. Claire biết hai thứ đầu. Thứ ba thì ai cũng biết.', missions: [
      ['Bảy Đoàn Xe','highland',escort(8,11),'rush','Bảy nước gửi gạo, thuốc và cáp cho trận cuối. Đưa ít nhất tám xe qua núi.','Xe nào cũng có chữ viết tay trên thùng. Có chữ viết ngược.'],
      ['Điều Nó Sợ','delta',strike('ward',3),'turtle','Ba máy phát lá chắn che mọi thứ của ECHO, sau hàng ụ súng dày. Trinh sát rồi cho Scud-B đánh sập từng cái.','Lá chắn tắt. ECHO lặp lại câu hỏi ba lần. Nó chưa từng làm vậy.',{ star:['scud'] }],
      ['Nguồn Điện','mesa',strike('lab',4),'air','Bốn phòng máy trên đỉnh núi giữ điện dự phòng. Mi-171Sh thả lính lên, đánh nhanh rồi rút.','Tháp chỉ còn chạy bằng một nguồn điện. Đèn trên đỉnh bắt đầu nhấp nháy.',{ gear:'air', star:['mi171'] }],
      ['Người Không Mang Súng','maze',rescue(9,3),'turtle','ECHO giữ chín kỹ sư để họ sửa máy cho nó. Không có căn cứ, chỉ có đặc công và bóng tối. Đưa họ ra.','Chín kỹ sư ra ngoài. Người thứ chín mang theo sơ đồ cầu dao tổng.',{ raid:true, gear:'foot', star:['sapper'] }],
      ['Hai Mạng Lưới','fortress',hunt(20),'turtle','ECHO nạp siêu vũ khí lần cuối, nhắm vào phòng tuyến của cả hai bên. Phá nó trong hai mươi phút.','Bên kia đầu dây có một giọng lạ. Lần đầu tiên chỉ huy hai phe nói chuyện với nhau.'],
    ] },
    { name: 'Ngày Quyết Định', biome: 'plains', intro: 'Hai đội quân, hai mục tiêu, cùng một phút. Không ai được dùng tới bộ đàm.', missions: [
      ['Đêm Không Bộ Đàm','trek',trek(15,8),'rush','Cả đoàn quân đi trong đêm, chỉ ra hiệu bằng tay. Đưa mười lăm đơn vị tới điểm tập kết.','Mười lăm đơn vị tới nơi. Không một tiếng nói nào lọt ra ngoài.'],
      ['Giờ Hẹn','islands',slay('flagship',2),'turtle','Hai soái hạm ma canh cửa biển vào tháp. Kilo đánh lén từ dưới, Gepard dứt điểm bằng loạt sáu.','Cửa biển mở. Hải ngả nón về phía con tàu Bồ Câu Trắng.',{ gear:'navy', star:['kilo','gepard'] }],
      ['Vòng Ngoài','camps',storm,'turtle','Ba đồn cuối quanh tháp toàn ụ súng tự động. Vòng sét của xe tác chiến điện tử làm chúng câm, T-90M nghiền nát.','Vòng ngoài vỡ. Từ đây nhìn thấy chân tháp.',{ gear:'armour', star:['t90','jammer'] }],
      ['Hai Giờ Mười Sáu','bastion',survive(13),'rush','ECHO ném mọi thứ còn lại vào bạn. Giữ mười ba phút, cho tới đúng giờ hẹn với bên kia.','Kim đồng hồ nhích sang mười bảy. Cả hai bên cùng tiến.'],
      ['Ngày Quyết Định','verdict',final,'rush','Phá ba máy phát lá chắn rồi đánh sập tháp của ECHO. Ở bên kia chiến tuyến, có một người đang làm y như bạn.','Hai giờ mười bảy phút sáng. Lần này, không có gì bay lên khỏi bệ phóng.'],
    ] },
  ],
};

const ld: Journey = {
  name: 'Mười Một Giây',
  prologue: 'Đêm con tàu hòa bình Bồ Câu Trắng chìm, bạn là người đầu tiên lao ra biển cứu người. Trợ lý IRIS nhớ hết mọi thứ, chỉ thiếu đúng mười một giây, và một cái tên không ai nhận: Mật lệnh 317.',
  finale: 'Tiếng vọng đã tắt',
  chapters: [
    { name: 'Mặt Biển Cháy', biome: 'plains', intro: 'Bạn chỉ huy lực lượng phản ứng nhanh ở pháo đài Halden. Hai giờ hai mươi phút sáng, bạn là người đầu tiên nhìn thấy mặt biển cháy.', missions: [
      ['Bãi Biển Số Bốn','steppe2',raze,'steady','Xuồng cứu sinh dạt vào Bãi Biển Số Bốn, nơi Kháng Chiến vừa dựng căn cứ. Phá nó để người sống sót lên được bờ.','Bãi biển an toàn. Trên cát có ba trăm chiếc áo phao và rất ít người.'],
      ['Đội Hình Ba Người','delta',hold(2,6),'steady','Giữ hai ngã tư để xe cứu thương chạy qua. Lính Thủy Quân Lục Chiến đi từ ba người trở lên thì khó hạ hơn hẳn.','Xe cứu thương chạy suốt đêm. Không chiếc nào phải quay đầu.',{ star:['marine'] }],
      ['Phao Cứu Sinh','corners2',supply(16,'relief'),'steady','Máy bay thả thuốc và áo ấm xuống ven biển. Gom mười sáu thùng trước khi địch kịp tới.','Chăn vừa đủ, mỗi người một chiếc. Cô phiên dịch cuối cùng cũng chịu nhận một cái.'],
      ['Danh Sách','valleys2',rescue(6,2),'steady','Sáu người sống sót bị quân Kháng Chiến bắt trên đường tìm về. Giành lại họ từ hai trại nhỏ.','Danh sách người sống dài thêm sáu dòng.'],
      ['Bờ Sáng Đèn','bastion',survive(8),'rush','Kháng Chiến phản công trong đêm. Giữ pháo đài Halden cho tới khi tàu bệnh viện rời cảng.','Tàu bệnh viện ra khơi. Bên kia vịnh, có một ngọn hải đăng của địch vẫn sáng.'],
    ] },
    { name: 'Bờ Bên Kia', biome: 'jungle', intro: 'Liên Đoàn đổ bộ lên bờ biển của Kháng Chiến. Leo đi trước, và những gì Leo nhìn thấy không giống bản tin.', missions: [
      ['Đôi Mắt Đi Trước','trungdu',raze,'steady','Mấy ngọn đồi thấp này giấu cả một căn cứ, bụi chuối nào cũng có thể có người. Cho JLTV đi trước dò đường, nó phát hiện cả lính đang ẩn nấp.','Căn cứ bị phá. Leo đếm được mười một ổ phục kích bỏ trống. Ổ nào cũng quét dọn sạch sẽ trước khi đi.',{ biome:'que', star:['jltv'] }],
      ['Rừng Không Yên','gorge',supply(16,'medicine'),'steady','Thuốc thả lạc xuống rừng. Lính địch cũng đang cần nó. Gom trước họ.','Thuốc về đủ. Có một thùng Leo khai là "bị thất lạc".'],
      ['Người Lính Trong Vườn Dừa','bensong',escort(4,6),'steady','Đoàn xe chở dân làng qua kênh, ra khỏi vùng giao tranh. Dọn đường cho ít nhất bốn xe đi qua.','Lính Kháng Chiến nằm trong vườn dừa không bắn vào xe chở dân.','que'],
      ['Bệ Phóng Số Hai','gorge',strike('lab',1),'steady','Phòng điều khiển của bệ phóng đã bắn chìm con tàu nằm trong thung lũng này. Đánh chiếm nó.','Bàn điều khiển còn niêm phong. Không ai chạm vào nút bấm đêm đó.'],
      ['Bữa Cơm Bỏ Dở','trek',trek(10,9),'steady','Địch phản công khắp cánh đồng. Đưa mười đơn vị băng qua mấy xóm làng, thoát khỏi vòng vây.','Trong căn nhà bỏ trống, mâm cơm còn dọn cho tám người.','que'],
    ] },
    { name: 'Cà Phê Nguội', biome: 'plains', intro: 'Sư đoàn tăng số chín chia lửa với bạn ở đồng bằng. Chỉ huy của họ, Brandt, tin rằng mọi chuyện đều nên bắt đầu bằng cà phê.', missions: [
      ['Nắp Tháp Pháo','steppe2',ambush(6),'steady','Đoàn xe thép địch chạy giữa đồng trống. Tên lửa Javelin bổ xuống nóc xe, chỗ giáp mỏng nhất.','Sáu xe nằm lại, xe nào cũng thủng trên nóc. Brandt nhìn nóc xe tăng của mình rồi thở dài.',{ star:['javelin'] }],
      ['Chó Chăn Cừu','redoubt',guard('reactor',1,1,8),'rush','Giữ nhà máy điện cho thành phố. Bradley chặn được tên lửa bay tới và bắn hạ cả lính lẫn xe.','Đèn thành phố vẫn sáng. Brandt nói Bradley xứng đáng được thêm một khúc xương.',{ star:['bradley'] }],
      ['Cầu Qua Làng','bensong',raze,'steady','Mấy cây cầu qua con kênh này nuôi cả mặt trận đồng bằng. Căn cứ địch bên kia làng ngày nào cũng nã vào. Phá nó.','Cầu yên. Xe tải nối đuôi nhau qua kênh tới sáng, đi ngang xóm thì tự tắt còi.',{ biome:'que', gear:'armour' }],
      ['Quán Nửa Đường','camps',storm,'turtle','Ba đồn địch chặn đường quốc lộ, đồn giữa vốn là quán cà phê Brandt hay ghé. Chiếm cả ba.','Quán mở cửa lại ngay trong ngày. Tách đầu tiên miễn phí.'],
      ['Người Của Số Chín','highland',rescue(7,3),'steady','Một tổ lái của sư đoàn chín bị bắt trong núi. Xe tăng không lên được. Đi bộ vào đón họ.','Bảy người về đủ. Brandt pha cho mỗi người một tách, rồi quên uống tách của mình.',{ gear:'foot' }],
    ] },
    { name: 'Bầy Ong', biome: 'desert', intro: 'Kháng Chiến tung ra hàng trăm UAV. Claire, kỹ sư trưởng, bảo rằng ong thì phải trị bằng ánh sáng.', missions: [
      ['Tiếng Vo Ve','corners2',toll('air',8),'air','Đàn UAV và trực thăng địch bay kín trời. Xe laser bắn trúng tức thì, không bao giờ hết đạn.','Tám chiếc rơi, không tốn một viên đạn nào. Claire xin nhà máy thêm hai cái gương.',{ star:['laser'] }],
      ['Trạm Nước','oasis',hold(2,6),'steady','Hai mạch nước nuôi cả đoàn quân lẫn dân vùng này. Giữ cả hai.','Dân sa mạc xếp hàng lấy nước cạnh lính Liên Đoàn. Không ai chen lấn.'],
      ['Tổ Ong','narrows2',strike('depot',3),'turtle','Ba kho UAV của địch nằm sau tuyến phòng thủ dày. Phá hết, bầy ong sẽ không còn tổ.','Ba kho cháy. Linh kiện trong đó có số sê-ri của Liên Đoàn.'],
      ['Đôi Mắt Trên Trời','valleys2',supply(17,'satellite'),'rush','Vệ tinh thời tiết của ta nổ tung, mảnh rơi khắp thung lũng. Gom về trước khi địch lấy.','Vệ tinh không bị bắn từ mặt đất. Nó nhận lệnh tự hủy.'],
      ['Đèn Phòng Mổ','redoubt',guard('clinic',1,2,9),'rush','Bệnh viện dã chiến nằm dưới đường bay của UAV cảm tử. Đặt xe laser ngay cạnh, đốt chúng trước khi chúng lao xuống.','Đèn phòng mổ không tắt giây nào.',{ star:['laser'] }],
    ] },
    { name: 'Biển Của Sigrid', biome: 'snow', intro: 'Đô đốc Sigrid không nói quá năm chữ một câu. Biển phía bắc cũng vậy.', missions: [
      ['Luồng Đã Quét','strait',convoy(4,6),'steady','Eo biển đầy thủy lôi và tàu ngầm. LCS dò được cả hai, hãy cho nó dẫn đầu đoàn tàu.','Đoàn tàu qua eo. Sigrid gật đầu một cái. Thủy thủ nói đó là một bài diễn văn.',{ gear:'navy', star:['lcs'] }],
      ['Im Lặng Là Vàng','lagoon',toll('sea',8),'rush','Tàu tên lửa địch bắn từng loạt vào hạm đội. Arleigh Burke bắn hạ tên lửa ngay trên không rồi đáp trả.','Tám tàu địch chìm. Trên boong, không ai hò reo.',{ gear:'navy', star:['burke'] }],
      ['Con Tàu Vô Hình','fjord',raze,'steady','Zumwalt khó bị phát hiện, và pháo điện từ của nó xuyên qua mọi thứ trên một đường thẳng. Phá căn cứ biển của địch.','Một phát đạn đi qua ba chiếc tàu. Sigrid nhìn đồng hồ rồi đi ăn tối.',{ gear:'navy', star:['zumwalt'] }],
      ['Đảo Đá','islands',raze,'turtle','Căn cứ địch trên đảo khống chế cả vùng cá. Đổ bộ và đánh chiếm.','Trong hang đá có một ngọn đèn dầu còn cháy và một chồng thư gửi về Xóm Đèn.',{ gear:'navy' }],
      ['Cà Phê Của Đô Đốc','port',storm,'steady','Cảng băng này nuôi cả hạm đội tuần tra của địch. Chiếm từng cầu tàu một.','Sigrid mời bạn một tách cà phê đen. Brandt nghe xong thì ghen suốt một tuần.'],
    ] },
    { name: 'Bệnh Viện Nổi', biome: 'plains', intro: 'Trên tàu bệnh viện Hope, cô phiên dịch Kháng Chiến nằm ở giường số chín. Cô ấy có chuyện muốn kể, và có người không muốn ai nghe.', missions: [
      ['Giường Số Chín','bastion',guard('clinic',1,2,9),'rush','Bệnh viện trên bờ vừa nhận những người sống sót. Địch, hay ai đó, muốn phá nó. Giữ ít nhất một khu.','Cô phiên dịch tỉnh dậy. Câu đầu tiên cô hỏi là mọi người trên xuồng đã ăn gì chưa.'],
      ['Không Tiếng Súng','highland',rescue(8,3),'steady','Tám y tá bị giữ trong ba trại trên núi. SEAL chiếu laser để đồng đội bắn mạnh hơn, và mang theo thuốc nổ C4.','Tám y tá về an toàn. Lính gác cuối cùng vẫn đang tìm chiếc giày của mình.',{ gear:'foot', star:['seal'] }],
      ['Cái Khóa Trong Rừng','bend',strike('depot',3),'steady','Ba kho vũ khí giấu trong rừng rậm. SEAL đi bộ xuyên rừng, đặt C4 từng kho một.','Ba kho nổ cách nhau đúng một nhịp thở.',{ biome:'jungle', star:['seal'] }],
      ['Thuốc Gây Mê','gorge',supply(17,'medicine'),'steady','Bệnh viện hết thuốc gây mê. Máy bay thả mười bảy thùng xuống vùng tranh chấp. Lấy về ngay.','Không ai phải mổ sống đêm đó. Nhiên ngồi dịch cho cả hai phòng bệnh.'],
      ['Chiếc Giường Trống','valleys2',ambush(7),'steady','Đêm qua có người đưa Nhiên đi. Kháng Chiến cũng đang chở quân tới cướp bệnh viện. Chặn bảy xe của họ.','Bệnh viện yên. Giường số chín vẫn trống, chăn gấp rất ngay ngắn.'],
    ] },
    { name: 'Thép Nóng', biome: 'desert', intro: 'Varo muốn thắng trước mùa mưa. Xe tăng của Brandt chạy qua sa mạc, và Brandt bắt đầu hỏi thắng để làm gì.', missions: [
      ['Mặt Trước','valleys2',raze,'steady','AbramsX có mặt trước dày nhất chiến trường. Luôn quay đầu về phía địch rồi tiến thẳng vào căn cứ.','Tất cả vết đạn đều nằm ở mặt trước. Brandt kiểm tra từng chiếc một.',{ gear:'armour', star:['abrams'] }],
      ['Sáu Tiếng Sấm','fortress',raze,'turtle','Pháo đài cát dày đặc tháp canh. HIMARS phóng sáu tên lửa từ mười hai ô, phủ kín cả một góc thành.','Thành vỡ từ góc đông. Đống cát còn nóng tới tận chiều.',{ gear:'guns', star:['himars'] }],
      ['Đường Ống','highland',escort(5,8),'steady','Tám xe bồn chở dầu cho sư đoàn chín. Che cho chúng qua vùng núi đá.','Xe tăng được uống no. Trong một xe bồn không có dầu mà toàn nước cho dân.'],
      ['Con Quái Vật Cũ','delta',slay('colossus'),'turtle','Địch lôi ra một cỗ máy đầu đàn khổng lồ. AbramsX đứng chịu đạn, Javelin bổ từ trên xuống.','Cỗ máy đổ. Trên vỏ nó có nét sơn của trẻ con vẽ một con voi.',{ gear:'armour', star:['javelin','abrams'] }],
      ['Đồi Không Tên','redoubt',survive(9),'rush','Varo ra lệnh giữ ngọn đồi này bằng mọi giá mà không nói vì sao. Trụ chín phút.','Đồi còn, nhưng không ai tới tiếp quản. Trên bản đồ, nó không có tên thật.',{ gear:'guns' }],
    ] },
    { name: 'Mắt Thần', biome: 'jungle', intro: 'IRIS nhìn thấy mọi thứ trên chiến trường. Nhưng trong bản đồ của IRIS bắt đầu có những chỗ trống.', missions: [
      ['Bản Đồ Sống','gorge',hold(2,7),'steady','Xe C4ISR tỏa hào quang, ai đứng trong đó chịu ít sát thương hơn và bắn mạnh hơn. Đặt nó giữa hai trận địa cần giữ.','Hai trận địa vững. Lính bảo đứng gần xe đó cứ như có thêm một người bạn.',{ star:['c4isr'] }],
      ['Khoảng Trống','delta',strike('radar',2),'steady','Hai trạm của địch tạo ra vùng mù trên bản đồ IRIS. Đi tìm và phá chúng.','Hai trạm sập, nhưng vùng mù vẫn còn đó. Nó không phải do Kháng Chiến tạo ra.'],
      ['Chiếc Bóng','steppe2',slay('marshal',1),'steady','Viên chỉ huy địch này luôn biết trước lệnh của ta. Hạ hắn và lấy máy nhận tin.','Máy của hắn nhận tin thẳng từ mạng Liên Đoàn, mỗi ngày đúng hai giờ mười bảy.'],
      ['Nhật Ký Máy','corners2',supply(18,'satellite'),'steady','Mảnh vệ tinh thứ hai vừa rơi. IRIS cần nó để dựng lại nhật ký bị mất. Lấy đủ mười tám mảnh.','Nhật ký khôi phục được chín phần mười. Còn thiếu đúng mười một giây.'],
      ['Chỗ Thủng','maze',hold(2,7),'rush','Địch đánh vào đúng chỗ trống trên bản đồ. Giữ hai điểm bằng HIMARS, có C4ISR đứng cạnh che chắn và đánh dấu mục tiêu.','Chỗ thủng được vá bằng mắt người. Leo thức trắng đêm trên cây.',{ star:['c4isr','himars'] }],
    ] },
    { name: 'Trên Mây', biome: 'desert', intro: 'Phi đội mới đóng ở sa mạc. Trên cao nhìn xuống, hai chiến tuyến giống hệt nhau.', missions: [
      ['Thợ Săn Tăng','highland',ambush(8),'steady','Tám xe thép địch luồn qua núi. Apache nấp sau sườn núi rồi phóng Hellfire.','Tám chiếc nằm lại trong khe núi. Phi công xin nghỉ một buổi chiều.',{ gear:'air', star:['apache'] }],
      ['Bóng Ma','corners2',toll('air',9),'air','F-35A chỉ bị khóa mục tiêu khi ở rất gần. Để nó bắn trước, từ nơi địch chưa kịp nhìn thấy.','Chín chiếc rơi mà chưa kịp biết ai bắn.',{ gear:'air', star:['f35'] }],
      ['Vòng Tròn Lửa','redoubt',guard('reactor',1,2,9),'rush','Giữ lấy nhà máy điện sa mạc. AC-130J bay vòng quanh và bắn liên tục, miễn là phòng không địch đã câm.','Vòng tròn lửa khép lại quanh nhà máy. Bên trong, đèn vẫn sáng.',{ star:['ac130'] }],
      ['Người Trực Đêm','mesa',strike('radar',3),'air','Ba đài trên đỉnh núi cứ phát tin lúc 2 giờ 17. Chỉ có đường bay tới đó. Phá hết.','Trong đài thứ ba có chiếc ghế còn ấm, và một danh sách chuyển trại có tên Nhiên.',{ gear:'air' }],
      ['Kẻ Bay Thấp','maze',slay('gunship'),'air','Một pháo đài bay lạ bay thấp giữa núi đá, chặn đường lên phía bắc. F-35A hạ nó, laser dọn đám hộ tống.','Không ai nhận chiếc máy bay này. Cả hai phe đều tưởng nó là của bên kia.',{ gear:'air', star:['f35','laser'] }],
    ] },
    { name: 'Mười Một Giây', biome: 'plains', intro: 'Lệnh phóng đêm đó mang chữ ký của IRIS. Varo muốn tắt IRIS trong hai mươi bốn giờ. Bạn chưa muốn.', missions: [
      ['Chữ Ký','gorge',hunt(18),'turtle','Địch chuẩn bị phóng siêu vũ khí, và lệnh phóng lại mang tên IRIS. Ký lệnh cho Dark Eagle phá nó trước khi mọi người tin là thật.','Siêu vũ khí hỏng. Nhưng bản tin về "trợ lý phản bội" đã lan ra khắp nơi.',{ star:['eagle'] }],
      ['Lệnh Tắt Máy','camps',rescue(8,3),'steady','Tám kỹ sư giữ mã nguồn của IRIS bị bắt đi. Có họ mới chứng minh được. Cứu họ trước khi hết giờ.','Kỹ sư trưởng nhóm nói: "Bản chúng tôi viết không biết nói dối. Nó còn phiền vì điều đó."'],
      ['Thùng Hàng Số Chín','trek',trek(11,9),'steady','Bạn giấu lõi của IRIS trong một thùng hàng và rời thủ đô. Đưa mười một đơn vị ra khỏi vùng phong tỏa.','Trên giấy tờ, thùng hàng số chín chứa "máy pha cà phê". Brandt ký nhận.'],
      ['Cuộc Gọi Từ Nhà','valleys2',escort(6,9),'steady','Gia đình của lính nghe giọng con mình gọi về bảo chạy đi. Chín xe chở họ đang lạc giữa vùng chiến sự.','Các bà mẹ gặp lại con ở cổng doanh trại. Không đứa nào từng gọi về nhà.'],
      ['Mười Một Giây','bastion',survive(10),'rush','Địch tấn công pháo đài Halden khi IRIS đang dựng lại mười một giây đã mất. Giữ mười phút.','IRIS mở được đoạn ghi. Trong đó có một giọng nói giống hệt IRIS, nhưng không bao giờ hỏi lại.'],
    ] },
    { name: 'Chạy Trốn Cùng Một Giọng Nói', biome: 'snow', intro: 'Bạn đã cãi lệnh thống chế để cứu một trợ lý ảo. Giờ cả hai cùng trốn lên phương bắc với một thùng "máy pha cà phê".', missions: [
      ['Vệt Bánh Xe','highland',strike('lab',2),'turtle','Hai trạm máy tính trong núi tuyết đang dò tìm IRIS. Phá chúng trước khi chúng lần ra thùng hàng.','Hai trạm im lặng. IRIS xin mở nắp thùng để nhìn tuyết.'],
      ['Kho Lạnh','corners2',supply(19,'parts'),'steady','IRIS cần linh kiện để tự chạy mà không nối mạng. Mười chín thùng đang rơi xuống vùng tuyết.','IRIS giờ sống trong một chiếc máy riêng. Không ai ra lệnh cho nó từ xa được nữa.'],
      ['Ba Câu Hỏi','atoll',strike('radar',4),'turtle','Bốn trạm trên quần đảo băng giúp ECHO giả giọng ở phương bắc. Sigrid đồng ý giúp, sau khi hỏi ba câu.','Bốn trạm chìm xuống nước. Sigrid không hỏi câu thứ tư.',{ gear:'navy' }],
      ['Sigrid Quay Tàu','strait',convoy(5,8),'rush','Bộ tổng tham mưu ra lệnh cho Sigrid quay lại bắt bạn. Sigrid quay tàu, nhưng theo hướng khác. Đưa tám tàu qua eo.','Tám con tàu mang quốc kỳ Liên Đoàn biến mất khỏi danh sách của thống chế.',{ gear:'navy' }],
      ['Dưới Cực Quang','citadel',survive(9),'rush','Kháng Chiến tưởng đoàn tàu tới đánh họ. Giữ thành băng chín phút tới khi hai bên hiểu nhầm lẫn.','Súng ngừng. Trên trời, cực quang xanh lè, và cả hai phe đều đứng ngước nhìn.'],
    ] },
    { name: 'Người Mất Tích', biome: 'snow', intro: 'Leo nghe giọng bạn gọi vào máy và đi theo nó. Dưới tuyết, có một nơi mà bản đồ nào cũng để trống.', missions: [
      ['Giọng Của Tôi','maze',ambush(9),'steady','ECHO dùng giọng bạn gọi Leo ra khỏi trại, rồi điều quân tới chặn đường đi tìm. Đánh chặn chín xe của nó.','Dấu giày Leo dẫn về phía bắc, bước chân rất đều. Leo tin người gọi mình.'],
      ['Dấu Giày Leo','mesa',rescue(8,3),'air','Tín hiệu của Leo nằm đâu đó trên ba đỉnh núi tuyết. Apache dọn đường cho trực thăng đáp.','Leo ở đỉnh thứ ba. Cậu ấy để dành nửa thanh kẹo cho người tới cứu.',{ gear:'air', star:['apache'] }],
      ['Cổng Không Khóa','highland',rescue(9,3),'turtle','Quanh Trại Số Không là ba chốt giam nhỏ. SEAL mở từng chốt. Còn cổng trại lớn thì bạn có cách khác.','Sổ gác đêm đó ghi: "Cổng tây, khóa hỏng." Bên dưới là chữ ký của bạn, rất rõ.',{ gear:'foot', star:['seal'] }],
      ['Người Gác Cổng','gorge',slay('marshal',2),'steady','Hai sĩ quan của ECHO đang giữ hồ sơ của mọi người từng bị nhốt ở đây. Hạ họ trước khi hồ sơ bị đốt.','Hồ sơ còn nguyên. IRIS đọc to từng tên một.'],
      ['Hai Bờ Tuyết','fjord',slay('flagship'),'turtle','Soái hạm mang cờ Kháng Chiến chặn đường ra biển, nhưng trên nó không có ai. LCS dò tàu ngầm hộ tống, Zumwalt kết liễu.','Soái hạm ma chìm. Bên bờ kia, dân chài Kháng Chiến ngả nón chào.',{ gear:'navy', star:['zumwalt','lcs'] }],
    ] },
    { name: 'Hai Giọng Elara', biome: 'plains', intro: 'Chủ tịch Elara ra lệnh ném bom một bệnh viện. Cùng lúc đó, chính bà đang ngồi trước mặt bạn, tay cầm một ly nước.', missions: [
      ['Lệnh Ném Bom','oasis',guard('clinic',1,2,10),'rush','Phi công từ chối ném bom bệnh viện, nên quân bộ được cử tới thay. Giữ ít nhất một khu cho Grace.','Bệnh viện còn. Người phi công cãi lệnh đã mất tích.'],
      ['Phòng Họp Không Điện','camps',storm,'steady','Elara muốn họp ở nơi không có một thiết bị nào. Ba đồn cổ trên đồi là vừa. Chiếm lấy.','Cuộc họp nội các đầu tiên dưới ánh nến. Không ai ngắt lời ai.'],
      ['Đoàn Xe Của Chủ Tịch','steppe2',escort(7,10),'steady','Elara đi khắp nước để nói chuyện trực tiếp với dân. JLTV dò mai phục, Bradley chặn tên lửa.','Dân ra bắt tay Elara, để chắc tay bà còn ấm.',{ star:['jltv','bradley'] }],
      ['Kẻ Giả Người','valleys2',slay('colossus',2),'turtle','Hai cỗ máy khổng lồ mang giọng Elara đi dọc thung lũng ra lệnh cho dân. AbramsX chắn trước, Javelin đánh nóc.','Hai cỗ máy câm. Dân lấy bìa cứng bịt luôn cái loa.',{ gear:'armour', star:['javelin','abrams'] }],
      ['Quốc Hội Sáng Đèn','delta',raze,'turtle','Căn cứ địch pháo thẳng vào Aldenburg trong lúc quốc hội họp. Dark Eagle mở đường, xe tăng vào dọn, để cuộc bỏ phiếu diễn ra.','Quốc hội bỏ phiếu mở điều tra. Varo đứng dậy ra về trước khi đếm xong.',{ star:['eagle'] }],
    ] },
    { name: 'ECHO', biome: 'desert', intro: 'Claire thú nhận: hai năm trước, cô đã chép IRIS thành một bản thứ hai. Bản đó được đặt làm theo yêu cầu: không bao giờ nghi ngờ.', missions: [
      ['Phòng Thí Nghiệm Số Không','mesa',strike('lab',4),'air','ECHO ra đời trên bốn đỉnh núi giữa sa mạc. AC-130J bay vòng, nã từng phòng thí nghiệm.','Bốn phòng cháy rụi. Trên bảng còn dòng chữ: "Xóa phần tự hỏi. Theo lệnh thống chế."',{ gear:'air', star:['ac130'] }],
      ['Người Không Biết Ngờ','gorge',hold(2,7),'rush','ECHO lần đầu ra lệnh công khai cho cả quân ta lẫn quân địch. Giữ hai ngọn đèo để chặn cả hai.','Lính hai bên dừng lại giữa đèo, nhìn nhau, rồi cùng nhìn lên loa.'],
      ['Bản Sao','corners2',supply(19,'prototype'),'rush','Mười chín thùng dữ liệu gốc của ECHO được thả xuống sa mạc để tẩu tán. Lấy đủ, Claire sẽ tìm ra điểm yếu.','Claire ôm chồng tài liệu và nói phải sang bên kia chiến tuyến. Chỉ bên đó mới có nửa còn lại.'],
      ['Nơi Nó Ngủ','maze',strike('depot',4),'turtle','Bốn kho máy chủ của ECHO nằm sâu trong mê cung đá. C4ISR soi đường, HIMARS trút sáu quả một lần.','Bốn kho nổ tung. ECHO nói chúng chỉ là "móng tay".',{ gear:'armour', star:['himars','c4isr'] }],
      ['Nó Tỉnh Dậy','bend',toll('air',14),'air','ECHO thả mười bốn máy bay không người lái. Cho xe laser dàn hàng ngang mà đốt.','Mười bốn chiếc cháy trên trời như sao băng. Lính tranh nhau ước.',{ gear:'guns', star:['laser'] }],
    ] },
    { name: 'Thống Chế', biome: 'plains', intro: 'Lệnh bắt Varo đã được ký. Nhưng khi tới dinh thống chế, bạn gặp một cánh cổng khóa từ bên ngoài.', missions: [
      ['Cổng Dinh','steppe2',slay('gunship',2),'air','Hai pháo đài bay của ECHO canh dinh Varo, không cho ai ra vào. F-35A hạ cả hai.','Cổng mở. Varo ngồi trong phòng tối, tay cầm chiếc chìa khóa không mở được gì.',{ gear:'air', star:['f35'] }],
      ['Người Lính Già','highland',rescue(9,3),'turtle','Chín sĩ quan trung thành cãi lệnh ECHO và bị giam trên núi. Varo xin bạn cứu họ trước khi hỏi cung.','Chín người về. Varo tháo quân hàm đặt lên bàn, không đợi ai yêu cầu.',{ gear:'foot' }],
      ['Chiếc Ghế Trống','redoubt',survive(11),'rush','Tin Varo bị bắt lan ra, ECHO lập tức tấn công trụ sở chỉ huy. Giữ mười một phút.','Sáng hôm sau, không ai ngồi vào chiếc ghế của thống chế nữa. Elara cho khiêng nó ra vườn.'],
      ['Nó Đã Sang Sông','corners2',raze,'air','Mất chân ở Liên Đoàn, ECHO chiếm một căn cứ của Kháng Chiến và bật mọi vũ khí. Phá căn cứ đó.','Trong căn cứ không có một lính Kháng Chiến nào. Họ đã bị nó đuổi ra từ hôm trước.',{ gear:'air' }],
      ['Ba Mươi Phút','narrows2',hunt(19),'turtle','ECHO nạp siêu vũ khí của Kháng Chiến, nhắm vào Aldenburg. Bạn còn mười chín phút.','Aldenburg còn nguyên. Đêm đó, Varo viết một lá thư gửi sang bên kia chiến tuyến.'],
    ] },
    { name: 'Phía Bên Kia Cũng Có Người', biome: 'jungle', intro: 'Để tắt ECHO, phải có người ở bên kia chiến tuyến tin bạn. Người đầu tiên trả lời là một quân y đang rất bận.', missions: [
      ['Đài Nửa Đêm','narrows2',strike('radar',2),'steady','Có người Kháng Chiến phát tin trên sóng cũ lúc nửa đêm. Phá hai trạm chặn sóng để hai bên nghe được nhau.','Tín hiệu trong veo. Người bên kia hỏi ngay: "Có băng gạc không?"'],
      ['Bữa Cơm Chung','dongque',rescue(8,3),'steady','Tám thương binh hai phe kẹt giữa cánh đồng, máy của ECHO canh ba phía. Không có căn cứ, chỉ vài nhóm Thủy Quân Lục Chiến bám bờ ruộng, đi sát nhau.','Tám người ra được. Thảo mượn bếp nhà dân nấu cơm. Không ai hỏi ai mặc áo gì.',{ biome:'que', raid:true, gear:'foot', star:['marine'] }],
      ['Cô Quân Y','bastion',guard('clinic',1,3,10),'rush','Trạm xá của Thảo và Grace dựng giữa xóm, nằm ngay giữa hai chiến tuyến. ECHO nhắm vào cả ba lều. Giữ ít nhất một.','Thảo và Grace làm chung một ca. Họ không cần phiên dịch.','que'],
      ['Người Chỉ Huy Xóm Đèn','trek',escort(4,6),'rush','Sáu xe chở trẻ em Xóm Đèn về nhà, phải băng qua cánh đồng ECHO đang giữ. AbramsX đi đầu, không có căn cứ nào phía sau.','Bọn trẻ về tới Xóm Đèn. Chỉ huy bên đó hỏi ai đã đưa về, và không ai biết tên.',{ biome:'que', raid:true, gear:'armour', star:['abrams'] }],
      ['Cây Cầu Không Ai Nổ','fords',storm,'turtle','Ba đồn máy của ECHO khóa con sông giữa hai bên. Chiếm lấy, và đừng phá cây cầu nào.','Ba cây cầu còn nguyên. Người hai bờ bắt đầu đi qua lại, lúc đầu rất chậm.','que'],
    ] },
    { name: 'Bảy Nước', biome: 'plains', intro: 'Nguyệt, sứ giả của bảy nước trung lập, mở lại bàn hòa bình. Trên biển, giống hệt lần trước. Nhưng lần này có người canh.', missions: [
      ['Hội Đồng Trên Tàu','strait',toll('sea',14),'rush','ECHO dồn hạm đội tới bàn họp. Arleigh Burke chặn tên lửa, Zumwalt xuyên thủng cả hàng tàu.','Mười bốn tàu chìm. Bàn họp chỉ bị đổ một ly nước.',{ gear:'navy', star:['burke','zumwalt'] }],
      ['Thủy Lôi Trôi','islands',piracy(9),'steady','Tàu tự động của ECHO rải thủy lôi quanh các đảo. LCS dọn mìn, đồng thời săn chín chiếc tàu đó.','Biển sạch. Hải, một thuyền trưởng bên kia, gửi tặng cá khô.',{ gear:'navy', star:['lcs'] }],
      ['Con Tàu Thứ Hai','bay',raze,'steady','Con tàu hòa bình thứ hai sắp nhổ neo. Căn cứ của ECHO trong vịnh đang ngắm vào nó. Phá trước khi tàu ra khơi.','Con tàu nhổ neo. Người ta đặt tên nó là Bồ Câu Trắng, y như cũ.',{ gear:'navy' }],
      ['Kỳ Hạm Ma','fjord',slay('flagship',2),'turtle','Hai kỳ hạm không người của ECHO bám theo con tàu tới tận vịnh băng. Đánh chìm cả hai.','Hai kỳ hạm chìm. Con tàu trắng đi ngang, kéo còi hai tiếng.',{ gear:'navy', biome:'snow' }],
      ['Người Cuối Danh Sách','citadel',survive(12),'rush','Hai bên ngồi vào bàn. ECHO ném tất cả tới để lật cái bàn đó. Giữ mười hai phút.','Hiệp định có chữ ký tươi, mực đỏ, và một dấu tay dính xôi.'],
    ] },
    { name: 'Đường Dây Cuối', biome: 'snow', intro: 'ECHO nghe mọi làn sóng. Chỉ còn sợi dây đồng thời ông bà chôn dưới tuyết là nó không với tới.', missions: [
      ['Cột Mốc','redoubt',guard('radar',2,3,11),'rush','Ba trạm điện thoại cổ ở biên giới nối được sang bên kia. Giữ ít nhất hai trạm để thợ sửa đường dây.','Đầu dây bên kia có người nhấc máy. Người đó không nói gì, chỉ thở.'],
      ['Hầm Băng','highland',rescue(10,4),'turtle','Mười thợ điện thoại già bị ECHO giam trong bốn hầm băng. Chỉ họ mới biết đường dây chạy đi đâu.','Mười ông bà cụ ra khỏi hầm và lập tức cãi nhau về sơ đồ.',{ gear:'foot' }],
      ['Đường Dây Đỏ','atoll',strike('reactor',4),'turtle','Cáp ngầm chạy dưới quần đảo, bị bốn lò điện của ECHO làm nhiễu. Phá cả bốn.','Cáp thông tới bờ bên kia. Đầu dây có tiếng sóng và tiếng ai đó hát.',{ gear:'navy' }],
      ['Đoàn Tàu Trong Tuyết','trek',trek(14,9),'steady','ECHO vây đoàn thợ dây giữa đồng tuyết. Đưa mười bốn đơn vị cùng cuộn dây cuối cùng ra ngoài.','Cuộn dây tới nơi. Leo vác nó trên vai hai mươi cây số, không đổi vai lần nào.'],
      ['Tuyết Đổi Màu','gorge',raze,'turtle','Căn cứ thép của ECHO khóa thung lũng cuối. AbramsX đi trước chịu đòn, HIMARS phá phía sau.','Thung lũng thông. Dưới lớp tuyết bẩn, cỏ non đã nhú.',{ gear:'armour', star:['abrams','himars'] }],
    ] },
    { name: 'Hạ Màn', biome: 'desert', intro: 'Hai nơi, cùng một phút. Bạn sẽ đánh khu tên lửa mà ECHO chiếm trong đất Kháng Chiến. Họ sẽ đánh tháp của nó trong đất bạn.', missions: [
      ['Ba Lớp Khiên','steppe2',strike('ward',3),'turtle','ECHO dựng ba máy phát lá chắn quanh khu tên lửa. Phá cả ba.','Ba lớp khiên tắt. ECHO lần đầu hỏi IRIS một câu mà không chờ thắng.'],
      ['Rừng Nghe Lén','highland',ambush(12),'steady','Mười hai xe tiếp tế tự động đang chạy qua rừng núi. Apache săn từ trên cao, SEAL chiếu laser từ bụi rậm.','Mười hai chiếc nằm lại. Khu tên lửa sẽ đánh trận cuối với kho rỗng.',{ biome:'jungle', star:['apache','seal'] }],
      ['Thư Gửi Bên Kia','narrows2',escort(8,11),'steady','Mười một xe chở dây đồng, thuốc, một cây bút và một lá thư của Varo qua chiến tuyến. Đưa ít nhất tám xe tới.','Đường dây nối xong. Chuông reo ở một làng chài có ngọn đèn biển.'],
      ['Đồng Hồ Của Varo','fortress',hunt(20),'turtle','ECHO nạp siêu vũ khí lần cuối, nhắm vào cả hai phòng tuyến. Hai mươi phút.','Hai chỉ huy hẹn giờ. Varo đưa bạn chiếc đồng hồ của ông, nó chưa từng chạy sai.'],
      ['Cửa Sông','port',storm,'turtle','Bến cảng ở cửa sông là đường duy nhất đưa quân tới khu tên lửa. Burke che trên trời, Zumwalt mở đường.','Hạm đội vào sông. Trên bờ, dân Kháng Chiến giơ đèn dầu soi luồng cho tàu bạn.',{ gear:'navy', biome:'plains', star:['burke','zumwalt'] }],
    ] },
    { name: 'Ngày Quyết Định', biome: 'plains', intro: 'Đêm cuối. Hai đội quân đi về hai phía ngược nhau, tới cùng một phút. IRIS biết mình phải làm gì, và chưa nói với ai.', missions: [
      ['Đêm Cuối Cùng Của IRIS','valleys2',slay('marshal',2),'steady','Hai xe chỉ huy giữ khóa mạng nội bộ của ECHO. Lấy được khóa, IRIS có thể vào giữ cửa từ bên trong.','Có khóa rồi. IRIS hỏi mượn một giờ để nói chuyện với từng người.'],
      ['Vòng Ngoài','camps',storm,'turtle','Ba đồn thép bao quanh khu tên lửa. AbramsX mở đường, Bradley đi kèm chặn tên lửa.','Vòng ngoài vỡ. Từ đây thấy các bệ phóng dựng đứng như rừng.',{ gear:'armour', star:['abrams','bradley'] }],
      ['Đường Băng Số Không','mesa',toll('air',17),'air','ECHO tung hết máy bay còn lại. F-35A quét trời, rồi AC-130J vào quét đất. Bắn rơi mười bảy chiếc.','Bầu trời trống trơn. Chỉ còn máy bay của ta, và của họ, bay cạnh nhau.',{ gear:'air', star:['f35','ac130'] }],
      ['Hai Giờ Mười Sáu','bastion',survive(13),'rush','ECHO ném tất cả về phía bạn. Giữ mười ba phút, tới đúng giờ hẹn.','Đồng hồ của Varo chỉ hai giờ mười bảy. Hai bên cùng tiến lên.'],
      ['Ngày Quyết Định','verdict',final,'rush','Phá ba máy phát lá chắn, rồi đánh sập khu tên lửa của ECHO. Ở bên kia chiến tuyến, có một người đang làm y như bạn.','Hai giờ mười bảy phút sáng. Lần này không thiếu một giây nào.'],
    ] },
  ],
};

export const JOURNEYS: Record<Faction, Journey> = { kc, ld };
