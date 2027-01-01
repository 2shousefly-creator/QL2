W='https://en.wikipedia.org/wiki/'
N={
'day':('Wikipedia, ánh sáng ban ngày',W+'Daylight'),'lux':('Wikipedia, các mức độ rọi',W+'Orders_of_magnitude_(illuminance)'),
'pen':('Đại học Stony Brook, bóng và nửa tối của Mặt Trời','https://www.stonybrook.edu/laser/_mar/spring12/abstract.html'),
'arm':('Arm, bóng đổ trên điện thoại (SIGGRAPH 2016)','https://community.arm.com:443/cfs-file/__key/communityserver-blogs-components-weblogfiles/00-00-00-20-66/3_2D00_mmg_2D00_siggraph2016_2D00_shadows_2D00_marius.pdf'),
'cum':('Lane và cộng sự 2002, kích thước mây tích','https://kguirguis.scrippsprofiles.ucsd.edu/wp-content/uploads/sites/481/2020/08/Lane2002_JClim.pdf'),
'dohn':('Dohn và cộng sự 2017, cây mọc thành cụm','https://www.ars.usda.gov/ARSUserFiles/40259/56.%20Dohn_et_al-2017-Ecology.pdf'),
'sahara':('Wikipedia, Sahara',W+'Sahara'),'oasis':('Wikipedia, ốc đảo',W+'Oasis'),'cactus':('Wikipedia, xương rồng',W+'Cactus'),
'pole':('Wikipedia, cột điện',W+'Utility_pole'),
'brown':('NASA, bụi cuốn khi trực thăng hạ cánh','https://rotorcraft.arc.nasa.gov/Research/Programs/brownout.html'),
'vawr':('Viện Khoa học Thủy lợi, khảo sát 700 thửa ruộng đồng bằng sông Hồng (2019)','https://vawr.org.vn/Upload/BaibaoKH/ENG/assoc_prof_doan-doan-tuan-2019.pdf'),
'lang':('VietNamNet, cấu trúc làng Việt truyền thống','https://vietnamnet.vn/en/the-structure-of-a-traditional-viet-village-E171254.html'),
'vov':('VOV, các thành phần của làng quê Việt Nam','https://vovworld.vn/village-life/village-and-components-to-make-vietnamese-villages-look-1448561.vov5'),
'ird':('IRD, làng nghề châu thổ sông Hồng','https://horizon.documentation.ird.fr/exl-doc/pleins_textes/divers15-09/010024653.pdf'),
'biggs':('David Biggs, ảnh hàng không và làng xã','https://davidbiggs.net/wp-content/uploads/2018/09/2011b_Biggs_AirPhotog.pdf'),
'gsapp':('Đại học Columbia, Cần Thơ nhìn từ nước','https://www.arch.columbia.edu/books/reader/419-water-urbanism-can-tho'),
'critica':('Crítica Urbana, kênh đào miền Tây','https://criticaurbana.com/filaments-waterways-wrestled-from-the-mekong-deltas-quagmire'),
'muong':('Viện Khoa học Thủy lợi, kích thước ruộng và mương nội đồng','https://vawr.org.vn/images/File/ThS.%20Dao%20Kim%20Luu.pdf'),
'trungdu':('Trung du Bắc Bộ, đặc điểm địa hình','https://luatminhkhue.vn/trung-du-bac-bo-la-gi-trung-du-mien-nui-la-gi-dac-diem-dia-hinh.aspx'),
'hive':('Hive Workshop, cách làm map đấu đối kháng','https://wiki.hiveworkshop.com/index.php/Making_Melee_Maps'),
'choke':('TL.net, cửa hẹp trong map StarCraft II','https://tl.net/forum/sc2-maps/319776-map-design-understanding-choke-points'),
'hon':('Finnigan 1979, sóng trên đồng lúa mì','https://scinapse.io/papers/2114926612'),
}
GROUPS=[
('nhe','Nhẹ máy trước đã','Đây là phần mày dặn kỹ nhất: điện thoại đời cũ vẫn phải mượt. Bóng đổ hiện chiếm khoảng một phần mười thời gian vẽ mỗi khung hình. Phần nặng hơn nhiều là số điểm ảnh phải tô.'),
('bong','Bóng giống thật hơn','Hướng, độ dài và màu xanh của bóng đã đúng. Cái còn sai là bóng cây và bóng vật đang sống ở hai thế giới khác nhau, không cái nào phủ lên cái nào.'),
('nang','Nắng, mây, gió','Nắng đã có, nhưng đứng yên tuyệt đối. Ngoài đời không có cánh đồng nào đứng yên.'),
('canh','Cảnh vật và chướng ngại vật','Nguyên tắc chung: vật gì nằm ở đâu thì phải có lý do để nằm ở đó.'),
('song','Cho cảnh sống động','Những thứ mày chưa nhắc nhưng thiếu thì bản đồ trông như mô hình.'),
('thuat','Làm lại bốn map hay gặp nhất','Bốn sơ đồ này gánh khoảng 49 trong 200 màn, mà giữa bản đồ gần như trống. Bản mới thêm cao điểm, đèo, đường vòng, ổ phục kích. Đường, gò, núi, trạm, làng của nửa này là bản xoay 180 độ của nửa kia nên hai phe có địa thế như nhau. Chỉ cây lẻ và đá nhỏ là rải ngẫu nhiên.'),
('que','Map miền quê Việt Nam','Bản nháp cũ mày chê nhồi nhét là đúng. Tao bỏ hết, xem ảnh vệ tinh và tài liệu về làng, ruộng, kênh rồi dựng lại từ đầu. Luật đặt ra cho mọi map này: không cờ Việt Nam, không ngôi sao, không chữ trên cổng hay mái nhà.'),
('bot','Dạy bot chơi trên map mới','Map có điểm chiến thuật mà bot không biết dùng thì chỉ người chơi được lợi.'),
]
P=[]
def p(n,g,t,now,real,fix,src=(),sure='',note='',figs=(),vuong=None,do=''): P.append(dict(n=n,g=g,t=t,now=now,real=real,fix=fix,src=src,sure=sure,note=note,figs=figs,vuong=vuong,do=do))
# ---------------- nhẹ máy
p(34,'nhe','Ba mức hình, game tự chọn theo sức máy',
 'Điện thoại nào cũng vẽ cùng một mức: bóng 1536 điểm, màn hình tới 2 lần điểm ảnh. Game chỉ tự giảm hình trong lúc có mây siêu vũ khí. Đánh nhau bình thường mà giật thì không có gì giảm cả.',
 'Trên điện thoại yếu, số điểm ảnh phải tô mới là thứ nặng nhất, rồi tới bóng mềm nhiều lần đọc.',
 'Thêm ba mức Cao, Vừa, Nhẹ. Vào trận chạy thử vài giây, khung hình chậm thì tự hạ một mức, không hỏi gì người chơi. Mức Nhẹ dùng bóng 1024 điểm, đọc một lần, màn hình 1,35 lần điểm ảnh, bỏ phần bóng lá trên xe. Chữ và nút vẫn nét vì nằm ở lớp riêng. Trong Cài đặt có chỗ chọn tay.',
 ('arm',),'Cao','Chưa đo được trên điện thoại thật.',
 figs=[('muc','Cả màn hình điện thoại: trước là mức Cao, sau là mức Nhẹ'),('mucgan','Phóng to giữa màn hình: mức Cao và mức Nhẹ')],do='@BANGDO')
p(35,'nhe','Chỉ tô bóng ở chỗ có bóng',
 'Một tấm phẳng phủ kín cả màn hình để nhận bóng. Chỗ nắng trống cũng bị tính như chỗ có bóng.',
 '',
 'Chia mặt đất thành ô nhỏ, ô nào có vật đổ bóng thì mới tô. Trong cảnh 90 đơn vị chỉ còn phải tô 70% số ô, lúc vắng còn ít hơn nhiều. Hình không đổi một điểm nào.',
 (),'Cao')
p(36,'nhe','Mép bóng mịn hơn mà nhẹ hơn',
 'Mỗi điểm đọc bóng 5 lần, rải ngẫu nhiên. Phóng to thấy mép bóng lấm tấm răng cưa.',
 'Bóng nòng pháo cao 2 m chỉ nhòe khoảng 2 cm ở mép, nên bóng sát đất phải gọn và sắc.',
 'Đọc 4 lần ở vị trí tính sẵn. Mép mịn đều, và cả khung hình nhẹ đi khoảng 6%.',
 ('pen','arm'),'Cao',figs=[('mep','Bóng nòng pháo và xích xe, phóng to')])
# ---------------- bóng
p(37,'bong','Một màu bóng cho tất cả',
 'Bóng cây vẽ sẵn trên đất sáng khoảng 1/5 chỗ nắng. Bóng xe và nhà lại tối hơn, khoảng 1/7,5. Hai bóng chồng lên nhau thì tối gấp đôi.',
 'Nắng trưa khoảng 100.000–120.000 lux, chỗ râm dưới trời xanh khoảng 20.000 lux. Tức là bóng bằng 1/5 tới 1/6 chỗ nắng, và hai bóng chồng nhau không tối thêm.',
 'Mọi bóng về cùng một mức 1/5,5 và cùng sắc xanh. Chồng lên nhau thì lấy bóng tối hơn chứ không nhân đôi. Vẫn giữ nắng mạnh, bóng sâu như đã chốt ở V3.5.',
 ('day','lux'),'Cao',figs=[('motmau','Xe và lính đứng cạnh rừng')],vuong=2)
p(38,'bong','Bóng cây rõ mép và phủ lên xe, lính, nhà',
 'Xe chạy vào bóng cây vẫn sáng trưng như ngoài nắng. Bóng cây thì mờ như vết ố.',
 'Vào bóng râm là tối lại ngay. Dưới tán có đốm nắng lọt qua kẽ lá.',
 'Bóng cây có mép rõ và đốm nắng. Xe, lính, nhà đứng trong đó thì tối theo. Tầm nhìn và luật ẩn nấp không đổi.',
 (),'Cao','Mức Nhẹ bỏ phần này trên xe, chỉ giữ trên mặt đất.',figs=[('bongcay2','Xe và lính đứng nửa trong nửa ngoài bóng cây'),('bongcay','Bìa rừng, nhìn rộng hơn')])
p(39,'bong','Bóng máy bay, xe, nhà đổ lên tán cây và đá',
 'Trực thăng bay ngang rừng thì bóng của nó biến mất, ra khỏi rừng lại hiện.',
 'Bóng bám theo mọi thứ nó đi qua.',
 'Bóng đổ lên cả tán cây, tảng đá, vách núi.',
 (),'Cao',figs=[('bongla','Hai trực thăng bay thấp trên rừng, nhìn sát bên phải thân máy bay')])
# ---------------- nắng
p(41,'nang','Nắng trên đất sáng đúng theo từng vùng',
 'Đồng cỏ đạt độ sáng 81, rừng nhiệt đới chỉ 65 trên 255, trông như trời sắp mưa. Sa mạc 149 và tuyết 193 thì đẹp rồi.',
 'Cỏ giữa trưa sáng rõ, chỉ bóng râm mới tối.',
 'Tăng nắng trên cỏ thêm khoảng 20%, trên rừng khoảng 30%, ngả vàng nhẹ. Bóng giữ nguyên nên nắng và râm tách hẳn nhau. Không đụng tới tuyết và sa mạc.',
 ('day',),'Cao','',figs=[('nang-rung','Rừng nhiệt đới'),('nang-dongco','Đồng cỏ')],vuong=1)
p(40,'nang','Nước sông ra màu nước',
 'Sông trên đồng cỏ và trong rừng xanh lơ như nước hồ bơi, chói hơn mọi thứ xung quanh.',
 'Sông nội đồng có phù sa. Chỗ nông thấy nền bùn, chỗ sâu thì sẫm và soi màu cây, màu trời.',
 'Bờ nông ngả nâu, lòng sông xanh rêu sẫm, mặt nước lấp lánh nhẹ. Biển, sông ở sa mạc và vùng tuyết giữ nguyên.',
 (),'Cao','Dựa trên quan sát thông thường, không có nguồn riêng.',figs=[('nuoc','Khúc sông giữa đồng cỏ')])
p(42,'nang','Bóng mây trôi qua chiến trường',
 'Trời luôn trong veo, nắng đều từ đầu này tới đầu kia.',
 'Mây tích ngày đẹp trời rộng từ 200 m tới 4 km, trôi vài mét mỗi giây. Vệt râm của nó lướt trên đồng ai cũng từng thấy.',
 'Vài mảng râm rất nhạt, mềm mép, trôi chậm theo gió, phủ lên đất, cây, xe, nhà như nhau. Nhạt tới mức không làm khó nhìn quân.',
 ('cum',),'Cao','Đây là hiệu ứng tốn máy nhất trong báo cáo, khoảng 5% thời gian vẽ, sau khi đã tính sẵn thành một tấm. Mức Nhẹ bỏ bóng mây trên xe và nhà.',figs=[('may','Nhìn rộng')])
p(43,'nang','Gió thổi từng đợt',
 'Cây lắc rất nhẹ, cây nào cũng lắc đều một kiểu, không có đợt gió nào.',
 'Gió đi thành từng đợt. Trên đồng lúa nó chạy thành sóng, người Nhật có hẳn một từ cho cảnh đó là honami.',
 'Cứ vài giây một đợt gió lùa qua bản đồ theo cùng một hướng với mây và khói. Cây ngả rồi bật lại, lúa nổi sóng.',
 ('hon',),'Cao','Gần như không tốn máy vì tính ngay trong card đồ họa.',figs=[('gio','Vườn dừa và ruộng lúa, ảnh động')])
# ---------------- cảnh vật
p(44,'canh','Gò đồi có dáng đồi',
 'Gò nào cũng tròn vo, vách đá đều như bánh quy, trên phẳng dưới phẳng.',
 'Đồi thấp có sườn thoai thoải phủ cỏ, đá chỉ lộ ra từng vạt ở chỗ dốc đứng.',
 'Viền méo tự nhiên, sườn cỏ xen vạt đá, đá lở dưới chân. Vùng đứng được và lối lên giữ nguyên từng ô.',
 (),'Cao',figs=[('doi','Đồng cỏ'),('doi2','Một gò khác')],vuong=1)
p(45,'canh','Dãy núi uốn khúc, thon ở hai đầu',
 'Dãy núi là một vạch thẳng, dày đều. Núi bàn ở sa mạc rỗng ruột như bánh vòng.',
 'Dãy núi cong, chỗ cao chỗ thấp, có nhánh phụ, tới cuối thì thấp dần.',
 'Uốn khúc, thêm nhánh, thon ở hai đầu. Đèo và lối đi giữ đúng chỗ cũ.',
 (),'Cao','Vùng chặn đường thay đổi nhẹ nên phải tăng số phiên bản bản đồ, trận đang lưu dở vẫn chơi trên bản cũ.',figs=[('nui-tuyet','Núi tuyết'),('nui-rung','Núi rừng')])
p(46,'canh','Làng có ngõ, có vườn, có ruộng',
 'Nhà rải quanh một khoảng trống, không đường vào, mái nhà nào cũng giống nhau.',
 'Làng bám theo đường. Nhà quay mặt ra ngõ, kho ở phía sau, ruộng nằm ngoài cùng.',
 'Từ đường lớn rẽ vào một ngõ, nhà hai bên, kho sau nhà, ruộng vòng ngoài. Nhà có vài màu mái và cỡ khác nhau.',
 ('lang',),'Cao',figs=[('lang','Rừng nhiệt đới'),('lang-tuyet','Vùng tuyết')])
p(47,'canh','Cây mọc thành cụm',
 'Cây lẻ rải đều khắp bản đồ như chấm bi.',
 'Cây ngoài đồng trống mọc túm lại, khoảng cách trong túm chỉ 1–5 m, giữa các túm là khoảng trống lớn.',
 'Gom thành cụm 4–8 cây, cây to ở giữa, cây nhỏ và bụi quanh gốc. Tổng số cây giảm một chút, đất trống rộng ra.',
 ('dohn',),'Cao',figs=[('cay2','Cùng một vùng rừng thưa, nhìn rộng')])
p(48,'canh','Sa mạc mọc đúng cây sa mạc',
 'Xương rồng châu Mỹ, chà là, chuối và dương xỉ mọc lẫn trên cùng một cồn cát.',
 'Ở Sahara, keo gai mọc theo lòng suối cạn, chà là chỉ có ở ốc đảo nơi có nước ngầm. Xương rồng là cây gốc châu Mỹ.',
 'Ngoài cát chỉ còn keo gai, bụi khô, cỏ rơm, thưa và bạc màu. Chà là chỉ mọc cạnh nước.',
 ('sahara','oasis','cactus'),'Cao',figs=[('samac','Chân núi sa mạc')])
p(49,'canh','Đá tảng và vách đá mới',
 'Nhiều tảng đá trông như đứng trên chân, vách đá giống san hô.',
 'Đá nằm chìm một phần trong đất, vách nứt theo thớ, dưới chân có đá vụn.',
 'Dựng lại đá tảng, mỏm đá và vách đá cho cả bốn khí hậu. Dung lượng tải không tăng.',
 (),'Cao','Đá mới có sẵn trong mọi ảnh sau của mục 44, 45, 48.',figs=[('da-cat','Sa mạc'),('da-co','Đồng cỏ')])
p(50,'canh','Viền bản đồ và thảm lá mềm hơn',
 'Rừng bao quanh bản đồ là một dải thẳng băng như hàng rào. Thảm lá dưới rừng có mép cắt cứng.',
 'Bìa rừng chỗ lấn ra chỗ lùi vào, lá khô thưa dần ra cỏ.',
 'Bìa rừng lồi lõm, chỗ dày chỗ thưa. Thảm lá tan dần.',
 (),'Cao',figs=[('vien','Rìa phía nam bản đồ')])
p(51,'canh','Sân căn cứ bị xe cày mòn',
 'Căn cứ đặt thẳng lên cỏ xanh mướt, như vừa thả từ trên trời xuống.',
 'Chỗ nào xe xích quay đầu cả ngày cũng trơ đất.',
 'Sân trước căn cứ trơ đất ở giữa, loang dần ra cỏ.',
 (),'Cao',figs=[('san','Sân căn cứ địch')],vuong=1)
p(52,'canh','Trạm chiếm thành một trạm gác thật',
 'Trạm là cái đĩa tròn với hai khối xanh và tấm biển vàng, trông như đồ thay tạm.',
 'Trạm gác dã chiến có vòng bao cát, lều bạt, hòm đạn, cột ăng-ten.',
 'Dựng đúng như vậy. Kích thước, vùng chiếm và màu báo phe giữ nguyên. Cờ đuôi nheo trơn màu vàng, không hình không chữ.',
 (),'Cao',figs=[('tram','Trạm giữa bản đồ')])
p(53,'canh','Cột điện dọc đường làng',
 'Hai bên đường trống trơn.',
 'Đường quê có hàng cột điện gỗ, ngoài thành phố thường cách nhau tới 100 m.',
 'Một hàng cột dọc đường chính, dây võng, vài cột nghiêng. Cột cách nhau 13 ô cho hợp tỉ lệ game. Chỉ là cảnh, không chặn đường và không chắn đạn. Xe tăng đè qua thì đổ.',
 ('pole',),'Vừa','Cột nằm sát mép đường có thể vướng mắt khi quân đông. Tao khuyên chỉ dùng ở map miền quê và đồng cỏ.',figs=[('cot','Đường chính')])
# ---------------- sống động
p(54,'song','Bụi sau xe, tuyết sau xích, gió cánh quạt',
 'Xe tăng chạy hết tốc lực trên cát khô mà không có hạt bụi nào. Trực thăng bay thấp cũng vậy.',
 'Cánh quạt thổi luồng gió xuống rồi tỏa ra ngang mặt đất, cuốn bụi thành vòng. Ở sa mạc bụi dày tới mức phi công không thấy đất.',
 'Bụi thấp sau đuôi xe, dày trên cát, mỏng trên đường đất, gần như không có trên cỏ. Tuyết thì tung bột trắng. Trực thăng thổi một vòng bụi bên dưới. Giữ mỏng, tan trong khoảng một giây rưỡi để không che quân.',
 ('brown',),'Cao','Mức Nhẹ giảm còn một nửa số đám bụi.',figs=[('bui-cat','Cát'),('bui-dat','Đường đất'),('bui-tuyet','Tuyết'),('quat','Trực thăng trên cát')])
p(55,'song','Xác xe âm ỉ khói, bếp nhà có khói',
 'Xác xe trên bản đồ nguội lạnh. Nhà dân không có dấu hiệu người ở.',
 '',
 'Một nửa số xác xe bốc khói mỏng. Ở map miền quê, vài mái bếp có khói lam chiều.',
 (),'Cao',figs=[('khoi','Xác xe giữa đường'),('khoi-bep','Khói bếp')])
p(56,'song','Tiếng của nơi đó',
 'Giữa hai loạt súng là im lặng hoàn toàn. Xe tăng chạy và trực thăng bay cũng không có tiếng.',
 'Rừng có ve và chim, đồng quê có gà, chó sủa xa và ếch, sa mạc có gió, tuyết thì gió hú. Xe tăng nghe thấy trước khi nhìn thấy.',
 'Mỗi khí hậu một lớp tiếng nền rất nhỏ. Xe xích, xe bánh, cánh quạt, tàu có tiếng máy to nhỏ theo khoảng cách tới giữa màn hình, tối đa 4 nguồn một lúc. Tất cả do game tự tổng hợp như tiếng súng hiện nay nên không tải thêm file. Tiếng súng nổ thì tiếng nền tự nhỏ đi.',
 (),'Vừa','Không có ảnh để xem. Mục này nên nghe thử rồi mày quyết.')
# ---------------- map chiến thuật: [tên, sơ đồ cũ, số màn, hiện tại, sửa, [(số, x, z, mô tả)]]  toạ độ vẽ 162x80
MAP=[
(57,'thuat','Thảo Nguyên: cao điểm nhìn xuống làng giữa','steppe',13,
 'Đã có ba con đường, nhưng gò nào cũng nằm bên sân nhà. Giữa bản đồ chỉ có một trạm trơ trọi, hai đường ngoài mở toang, không có chỗ nào để chặn.',
 'Giữa bản đồ thành một làng để giành, hai gò hai bên bắn xuống được. Ở đường bắc và đường nam có núi ép sát đường, thành chỗ thắt dễ chặn.',
 [(1,0,0,'Trạm giữa làng, có nhà và tường để nấp'),(2,-27,16,'Gò nhìn xuống làng, lên từ phía tây hoặc đông bắc. Đứng trên bắn xa hơn 10%'),(3,-6,-47,'Chỗ thắt phía bắc: một bên là núi, một bên là làng'),(4,-26,-68,'Rừng phục kích cạnh chỗ thắt, chỉ bộ binh Kháng Chiến vào được'),(5,-20,-31,'Đống đá chắn khe giữa rừng và ruộng, bắn vỡ thì từ đường bắc vào thẳng làng'),(6,-42,-50,'Trạm phụ, mỗi phe gần một cái')]),
(58,'thuat','Thung Lũng: hai khe núi nối ba con đường','valleys',12,
 'Hai dãy núi chia bản đồ thành ba hành lang, mỗi dãy chỉ hở một khe ngay giữa. Ai giữ khe giữa là khóa luôn cả ba đường.',
 'Ngoài khe giữa, mỗi dãy núi có thêm hai khe. Một khe mở, có gò canh. Một khe bị đá chặn, phá ra thì đánh được vào sườn.',
 [(1,0,0,'Ngã tư giữa, có tường đổ và xác xe quanh trạm'),(2,-52,11,'Gò canh cả khe lẫn đường giữa'),(3,-49,-25,'Khe bị đá chặn, bắn vỡ thì thông'),(4,-52,26,'Khe mở, đổi đường giữa chừng ở đây'),(5,-8,-39,'Gò trên đường bắc, che cho trạm phụ'),(6,-60,-68,'Đường rừng men biên cho bộ binh')]),
(59,'thuat','Hai Góc: hai gò đối nhau qua trạm giữa','corners',11,
 'Gò gần nhất cũng cách trạm giữa khá xa, nên trạm đó không ai canh được từ trên cao. Hai góc trống không có lý do gì để tới.',
 'Hai gò nằm hai bên trạm giữa, mỗi phe gần một gò. Có lối vòng qua hai góc trống, dài hơn nhưng khuất.',
 [(1,0,0,'Trạm giữa, nằm trong tầm bắn của cả hai gò'),(2,-15,14,'Gò tây'),(3,15,-14,'Gò đông, đối xứng với gò tây'),(4,-60,46,'Trạm ở góc trống, trên đường vòng'),(5,-74,56,'Làng nhỏ giữ đường vòng'),(6,-26,-28,'Rừng phục kích cạnh đường bắc')]),
(60,'thuat','Sông Hẹp: thêm một cây cầu lớn ở giữa','narrows',13,
 'Chỉ có hai cây cầu hẹp ở hai đầu, đường thẳng nhất giữa hai căn cứ lại không có cầu. Ai chặn được hai đầu cầu là trận đứng lại.',
 'Thêm cầu lớn ở giữa có trạm trên cầu và nhà ở hai bờ. Hai cầu nhỏ thành đường đánh vòng.',
 [(1,0,0,'Cầu lớn, trạm ngay trên cầu'),(2,-27,17,'Gò nhìn xuống đầu cầu, bắn tới giữa cầu'),(3,-10,-54,'Cầu nhỏ phía bắc, đường đánh vòng'),(4,-36,-42,'Gò sau cầu bắc, giữ được thì không ai qua lén'),(5,-26,-26,'Rừng ven sông, phục kích đầu cầu'),(6,-50,36,'Trạm phụ')]),
]
QUE=[
(62,'que','Đồng Ruộng','dongque','Đồng bằng Bắc Bộ. Một làng lớn ở giữa, lũy tre bọc bốn góc, ao và cây đa đầu làng. Hai bên là cánh đồng lúa xanh và lúa chín, chia nhau bằng đường đất và mương.',
 'Ai giữ làng thì khóa được đường giữa, vì nhà cửa chắn đạn bắn thẳng. Không vào được làng thì vòng qua đồng lúa: nhanh nhưng trống trải, trên gò nhìn thấy hết.',
 [(1,0,0,'Trạm ngay giữa làng, nhà hai bên đỡ đạn'),(2,-20,-32,'Lũy tre, chỉ bộ binh Kháng Chiến nấp được'),(3,-54,25,'Gò nhìn xuống đường giữa và cánh đồng nam'),(4,56,-64,'Cánh đồng lúa chín, trống trải, đường đánh vòng'),(5,-46,-45,'Trạm phụ, ở phía nam có một cái đối xứng'),(6,-76,-52,'Xóm nhỏ gần căn cứ')]),
(63,'que','Con Đê','conde','Sông cái chảy giữa hai con đê. Trong đê là bãi bồi trồng ngô khoai, ngoài đê là làng và ruộng.',
 'Mỗi phe giữ một con đê. Mặt đê cao nên bắn xa hơn, thân đê chặn đạn bắn thẳng. Muốn qua thì phải xuống bãi bồi, qua cầu, rồi leo lên đê của đối phương dưới làn đạn. Xe nào cũng leo được đê, ở bất cứ chỗ nào.',
 [(1,0,0,'Cầu lớn, trạm trên cầu'),(2,-22,10,'Mặt đê phía mình: cao điểm dài suốt bản đồ'),(3,-12,24,'Bãi bồi, không có gì che'),(4,17,-52,'Cầu nhỏ, đường đánh vòng phía bắc'),(5,-54,18,'Làng dưới chân đê, chỗ tập kết kín'),(6,-64,-36,'Trạm phụ giữa đồng')]),
(64,'que','Bến Sông','bensong','Miền Tây. Kênh đào thẳng tắp, nhà quay mặt ra kênh, dừa hai bờ, ruộng dài vuông góc với kênh.',
 'Năm cây cầu, không ai giữ hết được. Hai đường dọc sau dãy nhà cho phép đổi cầu giữa chừng mà bên kia không thấy. Phải có trinh sát.',
 [(1,0,0,'Cầu lớn, trạm trên cầu'),(2,0,-29,'Cầu ván, mỗi bờ hai cái'),(3,-17,-42,'Đường làng sau dãy nhà, đổi cầu kín đáo'),(4,-46,15,'Gò nhìn ra hai cầu'),(5,-27,-46,'Vườn dừa, chỗ nấp của bộ binh Kháng Chiến'),(6,-58,-20,'Trạm phụ')]),
(65,'que','Làng Ven Đồi','trungdu','Trung du. Mười quả đồi thấp, ruộng nước nằm trong lòng thung, chè men chân đồi, nhà bám một bên đường.',
 'Đồi nào cũng có chỗ cao hơn hoặc gần đường hơn để giành. Thung lũng ruộng nước là đường tắt nối ba con đường, nhưng hai bên đều có đồi nhìn xuống.',
 [(1,0,0,'Trạm giữa bốn ngọn đồi'),(2,-27,27,'Đồi sát đường giữa'),(3,-49,-14,'Thung lũng ruộng nước, đường tắt bị hai đồi kẹp'),(4,-66,40,'Đồi chè che đường vòng ngoài'),(5,-62,-46,'Trạm phụ đầu xóm'),(6,-23,-20,'Đồi nhìn xuống trạm giữa')]),
]
# ---------------- miền quê
p(61,'que','Khí hậu thứ năm: Miền Quê',
 'Game có bốn khí hậu: đồng cỏ, rừng nhiệt đới, sa mạc, tuyết. Chưa có chỗ nào ra dáng quê mình.',
 'Ở đồng bằng sông Hồng, hơn 80% thửa ruộng rộng 20–40 m, hơn 90% dài 50–100 m, thửa nào cũng méo. Làng có lũy tre bọc quanh, cổng làng, đường làng uốn cong.',
 'Bản nháp đầu hỏng vì tao rải từng mảnh ruộng lên bãi cỏ nên nhìn như vá áo. Tao bỏ hết, xem ảnh vệ tinh thật của Thái Bình, Cần Thơ, Phú Thọ rồi vẽ lại từ đầu. Giờ ruộng là nền đất: cánh đồng liền một khối, chạy tới tận mép đường, mép sông, chân làng, thửa xuôi theo một hướng, bờ chỉ là vạch cỏ mảnh. Thêm mương, ao làng, con đê, vườn rau, luống chè, bãi ngô. Nhà ngói ba gian có sân phơi lúa, nhà tranh, lũy tre, chuối, cau, dừa, cây đa, cây phượng. Không cờ, không sao, không chữ.',
 ('vawr','muong','vov','ird'),'Cao','Ruộng đi qua được và xây nhà lên được như cỏ thường. Phải tải thêm khoảng 2 MB, chỉ khi vào map miền quê.',figs=['@QUE'])
p(66,'que','Đổi 17 màn sang miền quê và viết lại truyện',
 'Xóm Đèn trong truyện có bà Tư bán rau, có sân phơi lúa, có con đê, nhưng trên bản đồ chỉ thấy rừng và cỏ.',
 '',
 'Đổi 9 màn Kháng Chiến và 8 màn Liên Đoàn. 11 màn dùng bốn map mới, 6 màn giữ sơ đồ cũ vì nhiệm vụ cần, chỉ đổi cảnh. Lời giao, lời thoại, kết màn viết lại cho khớp, các mạch truyện cũ giữ nguyên. Toàn văn nằm ngay dưới.',
 (),'Cao')
# ---------------- bot
p(67,'bot','Bản đồ mang theo ghi chú chiến thuật',
 'Bot chỉ biết ba thứ về mặt đất: các con đường, gò gần căn cứ của nó, và mép bản đồ để đánh vòng. Nó không biết đâu là đèo, đầu cầu, ổ phục kích hay lối tắt.',
 '',
 'Mỗi bản đồ kèm danh sách điểm: cao điểm, cửa đèo, đầu cầu, rừng phục kích, lối tắt bị chặn, làng, đường vòng. Map mới ghi sẵn khi vẽ. Map cũ thì game tự tìm lúc vào trận: quét mặt đất, chỗ nào hẹp dưới ba xe là đèo hoặc đầu cầu. Gò thì có sẵn rồi.',
 (),'Cao','Mỗi trận tính một lần lúc tải, không tốn gì thêm khi đánh.')
p(68,'bot','Bot dùng những ghi chú đó như người thật',
 'Tao cho bot hiện tại tự đánh trên tám map nháp, mỗi map 5–7 phút. Xe không kẹt ở đâu, nhưng quân nó đứng trên gò giữa bản đồ chưa tới 2% thời gian. Ở Thung Lũng có trận nó dồn 71% quân vào đúng một đường. Nói gọn: nó đi qua mọi điểm chiến thuật mà không dùng cái nào.',
 '',
 '<ol><li><strong>Giành cao điểm.</strong> Cho 2–3 đơn vị tầm xa lên gò gần đường đang đánh, kể cả gò giữa bản đồ và mặt đê. Bị ép thì rút.</li><li><strong>Giữ cửa hẹp khi yếu thế.</strong> Ít quân hơn thì lùi về đèo hoặc đầu cầu, đặt lính chống tăng và mìn.</li><li><strong>Qua cầu, qua đèo một lượt.</strong> Gom đủ quân bên này, cho trinh sát nhìn trước, rồi qua cả đội thay vì từng xe một.</li><li><strong>Đánh vòng.</strong> Đường giữa đông địch thì đi khe núi, cầu nhỏ, hoặc bắn vỡ đá chặn lối tắt.</li><li><strong>Phục kích và chống phục kích.</strong> Kháng Chiến cho bộ binh nằm trong rừng, lũy tre ven đường. Liên Đoàn cho xe nhẹ hoặc drone dò trước, nghi thì bắn dọn rừng.</li><li><strong>Ở Con Đê.</strong> Pháo đứng trên mặt đê, không đội nào dừng lại ở bãi bồi.</li><li><strong>Ở làng.</strong> Bộ binh vào nhà cửa, xe ở ngoài yểm trợ.</li><li><strong>Theo độ khó.</strong> Các màn đầu vẫn đánh đơn giản như bây giờ, càng về sau càng dùng nhiều chiêu.</li></ol>',
 (),'Vừa','Bot vẫn chỉ biết những gì trinh sát của nó thấy, không nhìn xuyên sương, không thêm tiền, không thêm máu.')
p(69,'bot','Chứng minh công bằng trước khi phát hành',
 'Lần trước đổi luật, tao chỉ chơi thử và đo vài trận.',
 '',
 'Mỗi map mới chạy ít nhất 40 trận mô phỏng, đổi bên qua lại. Tỉ lệ thắng giữa hai đầu bản đồ phải nằm trong 45–55%. Ghi lại xe kẹt ở đê, đầu cầu, chỗ đá chặn. Thời gian bot suy nghĩ không được tăng quá 10%. Map nào không đạt thì sửa rồi đo lại, chưa đạt thì chưa phát hành.',
 (),'Cao')

QUE_ANH=[('que-lang','Làng giữa đồng, map Đồng Ruộng'),('que-lua','Cánh đồng lúa chín và mương'),('que-de','Con đê, bãi bồi trồng màu, cầu'),('que-kenh','Nhà quay ra kênh, vườn dừa, map Bến Sông'),('que-thung','Ruộng nước trong lòng thung'),('que-che','Đồi chè men chân đồi')]
VT=[('vt-thaibinh','Thái Bình'),('vt-cantho','Cần Thơ'),('vt-phutho','Phú Thọ')]
VUONG=[
('Nền đẹp rồi, không tự ý đổi mặt đất','Mục 41 làm cỏ và rừng sáng hơn, 44 đổi dáng gò, 51 làm mòn sân căn cứ. Không duyệt ba mục này thì mặt đất giữ nguyên như bây giờ.'),
('Nắng mạnh, bóng sâu và rõ (V3.5)','Mục 37 làm bóng xe và nhà nhạt đi một chút cho bằng bóng cây. Đổi lại nắng sáng hơn ở mục 41, nên chênh lệch giữa nắng và râm vẫn giữ.'),
('Bãi đánh nhau để thoáng','Mục 57–60 đưa gò, làng, tường đổ vào gần giữa bản đồ. Quanh trạm giữa vẫn chừa khoảng trống cho một đội xe quay đầu.'),
]
TOT=[('Hướng và độ dài bóng','Khớp giữa xe, nhà, cây, máy bay. Nắng xế khoảng 43 độ, bóng dài vừa.'),('Màu bóng','Ngả xanh đúng như ngoài trời, vì chỗ râm chỉ còn ánh trời.'),('Bóng máy bay','Lệch xa dần theo độ cao, đúng vật lý.'),('Bóng công trình','Đúng hình, kể cả ống khói, cần cẩu, ăng-ten.'),('Cát và tuyết','Vân gió, độ sáng, vết xích và dấu chân đều đạt.'),('Giảm chi tiết khi nhìn xa','Model nhẹ dần theo khoảng cách, không thấy giật hình.')]
BO=[('Viền sẫm dưới gầm xe, chân lính','Đã thử trên bản nháp, không nhìn ra khác biệt ở cỡ khi chơi.'),('Sương mờ theo độ cao','Nhìn từ trên xuống, bản đồ chỉ rộng cỡ 1 km, ngoài đời cũng không thấy.'),('Cập nhật bóng cách khung','Chỉ bớt khoảng 5% mà bóng xe chạy sẽ giật.'),('Đêm, mưa, hoàng hôn','Mày chưa yêu cầu. Cây và đất vẽ sẵn theo một góc nắng nên phải vẽ lại gần hết.'),('Trâu, gà, người dân đi lại','Dễ nhầm với quân. Mới là gợi ý cho sau này.')]
