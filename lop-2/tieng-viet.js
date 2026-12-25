// Câu hỏi Tiếng Việt học kỳ 1 lớp 2 (theo mạch kiến thức bộ Kết nối tri thức với cuộc sống).
// Đoạn đọc và câu hỏi do Tree Ebook tự soạn.
import { nn, chon, tron, lay, mc, mcGiu, taoLuot } from './chung.js';

/* ----- 1. Đọc hiểu ----- */
export const BAI_DOC = [
  { ten: 'Cây khế của ông', doan: ['Trước sân nhà Minh có một cây khế do ông trồng từ lâu. Mùa hè, cây nở những chùm hoa nhỏ màu tím. Đến mùa thu, quả khế chín vàng, trông như những ngôi sao.', 'Chiều nào Minh cũng cùng ông tưới nước cho cây. Khi khế chín, ông hái quả đem biếu các bác hàng xóm. Minh rất tự hào về cây khế của ông.'], hoi: [
    ['Ai đã trồng cây khế?', 'Ông của Minh', ['Bố của Minh', 'Bác hàng xóm'], 'Bài viết: “một cây khế do ông trồng từ lâu”.'],
    ['Hoa khế có màu gì?', 'Màu tím', ['Màu vàng', 'Màu trắng'], 'Bài viết: “những chùm hoa nhỏ màu tím”.'],
    ['Quả khế chín trông như gì?', 'Những ngôi sao', ['Những bông hoa', 'Những chiếc lá'], 'Bài viết: “quả khế chín vàng, trông như những ngôi sao”.'],
    ['Khi khế chín, ông làm gì?', 'Hái quả biếu hàng xóm', ['Đem quả ra chợ bán', 'Để quả rụng đầy sân'], 'Bài viết: “ông hái quả đem biếu các bác hàng xóm”.']] },
  { ten: 'Chiếc ô màu đỏ', doan: ['Tan học, trời bỗng đổ mưa. Lan có một chiếc ô màu đỏ rất đẹp. Vừa định ra về, Lan thấy Hà đứng nép bên cửa lớp vì quên mang áo mưa.', 'Lan liền gọi: “Hà ơi, đi chung ô với tớ nhé!”. Hai bạn nép vào nhau dưới chiếc ô nhỏ. Mưa vẫn rơi nhưng cả hai đều thấy thật ấm áp.'], hoi: [
    ['Chuyện xảy ra vào lúc nào?', 'Lúc tan học', ['Lúc ra chơi', 'Buổi sáng, lúc đến trường'], 'Câu đầu tiên của bài: “Tan học, trời bỗng đổ mưa”.'],
    ['Vì sao Hà đứng nép bên cửa lớp?', 'Vì Hà quên mang áo mưa', ['Vì Hà bị mệt', 'Vì Hà chờ cô giáo'], 'Bài viết: “vì quên mang áo mưa”.'],
    ['Lan đã làm gì giúp Hà?', 'Rủ Hà đi chung ô', ['Cho Hà mượn áo mưa', 'Gọi mẹ Hà đến đón'], 'Lan gọi: “Hà ơi, đi chung ô với tớ nhé!”.'],
    ['Câu chuyện cho thấy Lan là người bạn thế nào?', 'Biết quan tâm, giúp đỡ bạn', ['Thích khoe đồ đẹp', 'Nhút nhát, ít nói'], 'Lan thấy bạn gặp khó khăn và giúp bạn ngay.']] },
  { ten: 'Sóc Nâu tìm bạn', doan: ['Sóc Nâu mới chuyển đến khu rừng bên suối. Chú muốn có bạn nhưng lại nhút nhát, chỉ ngồi trên cành cây nhìn xuống.', 'Một hôm, Sóc Nâu thấy Thỏ Trắng bị rơi giỏ nấm. Chú vội chạy xuống nhặt nấm giúp Thỏ. Thỏ Trắng cảm ơn và rủ: “Chúng mình cùng chơi nhé!”. Từ đó, hai bạn trở nên thân thiết.'], hoi: [
    ['Lúc đầu, vì sao Sóc Nâu chưa có bạn?', 'Vì chú nhút nhát', ['Vì chú kiêu ngạo', 'Vì chú bận hái nấm'], 'Bài viết: “Chú muốn có bạn nhưng lại nhút nhát”.'],
    ['Thỏ Trắng bị rơi cái gì?', 'Giỏ nấm', ['Củ cà rốt', 'Hạt dẻ'], 'Bài viết: “Thỏ Trắng bị rơi giỏ nấm”.'],
    ['Sóc Nâu đã làm gì khi thấy Thỏ Trắng gặp chuyện?', 'Chạy xuống nhặt giúp', ['Ngồi yên trên cành', 'Gọi các bạn khác'], 'Bài viết: “Chú vội chạy xuống nhặt nấm giúp Thỏ”.'],
    ['Từ nào trong bài cho biết hai bạn rất thân nhau?', 'thân thiết', ['nhút nhát', 'vội'], 'Câu cuối: “hai bạn trở nên thân thiết”.']] },
  { ten: 'Bé Na trực nhật', doan: ['Hôm nay đến lượt Na trực nhật. Na đến lớp sớm hơn mọi ngày. Bạn quét lớp, lau bảng rồi kê lại bàn ghế cho ngay ngắn. Cuối cùng, Na tưới nước cho chậu hoa bên cửa sổ.', 'Khi các bạn đến, lớp học đã sạch bóng. Cô giáo mỉm cười khen: “Na làm việc chăm chỉ quá!”.'], hoi: [
    ['Hôm nay Na đến lớp như thế nào?', 'Sớm hơn mọi ngày', ['Muộn hơn mọi ngày', 'Cùng lúc với các bạn'], 'Bài viết: “Na đến lớp sớm hơn mọi ngày”.'],
    ['Na làm việc gì cuối cùng?', 'Tưới nước cho chậu hoa', ['Quét lớp', 'Lau bảng'], 'Bài viết: “Cuối cùng, Na tưới nước cho chậu hoa”.'],
    ['Khi các bạn đến, lớp học thế nào?', 'Sạch bóng', ['Rất ồn ào', 'Còn bừa bộn'], 'Bài viết: “lớp học đã sạch bóng”.'],
    ['Cô giáo khen Na điều gì?', 'Làm việc chăm chỉ', ['Viết chữ đẹp', 'Hát hay'], 'Cô khen: “Na làm việc chăm chỉ quá!”.']] },
  { ten: 'Nắng sớm', tho: true, doan: ['Nắng vàng tinh nghịch\nChạy khắp sân nhà\nGọi chú mèo mướp\nGọi cả vườn hoa.', 'Nắng qua cửa sổ\nChạm má bé yêu:\n“Dậy thôi, bạn nhỏ,\nHọc nhé, thật nhiều!”', 'Bé cười, tung chăn\nVươn vai chào nắng\nCặp sách lên vai\nĐường vui bước chân.'], hoi: [
    ['Nắng trong bài thơ có màu gì?', 'Màu vàng', ['Màu hồng', 'Màu trắng'], 'Dòng thơ đầu: “Nắng vàng tinh nghịch”.'],
    ['Nắng gọi những ai?', 'Chú mèo mướp và vườn hoa', ['Chú gà trống và đàn chim', 'Bà và mẹ'], 'Bài thơ: “Gọi chú mèo mướp, gọi cả vườn hoa”.'],
    ['Nắng nhắc bé làm gì?', 'Dậy đi học', ['Tưới hoa', 'Cho mèo ăn'], 'Nắng nói: “Dậy thôi, bạn nhỏ, học nhé, thật nhiều!”.'],
    ['Được nắng gọi, bé thế nào?', 'Vui vẻ dậy và đến trường', ['Ngủ tiếp', 'Khóc nhè'], 'Bé cười, tung chăn, rồi đeo cặp sách đi học.']] },
  { ten: 'Chiếc diều của Nam', doan: ['Nghỉ hè, Nam về quê thăm ông bà. Ông làm cho Nam một chiếc diều bằng tre và giấy. Chiếc diều có cái đuôi dài màu xanh.', 'Buổi chiều, hai ông cháu ra bờ đê thả diều. Lần đầu, diều vừa bay lên đã rơi xuống. Ông bảo: “Cháu cứ thử lại nhé!”. Nam thử thêm mấy lần nữa. Cuối cùng, chiếc diều cũng bay cao.'], hoi: [
    ['Ai làm diều cho Nam?', 'Ông', ['Bố', 'Nam tự làm'], 'Bài viết: “Ông làm cho Nam một chiếc diều”.'],
    ['Đuôi diều có màu gì?', 'Màu xanh', ['Màu đỏ', 'Màu vàng'], 'Bài viết: “cái đuôi dài màu xanh”.'],
    ['Hai ông cháu thả diều ở đâu?', 'Ở bờ đê', ['Ở sân trường', 'Ở bãi biển'], 'Bài viết: “hai ông cháu ra bờ đê thả diều”.'],
    ['Vì sao cuối cùng diều bay cao?', 'Vì Nam kiên trì thử lại', ['Vì Nam mua diều mới', 'Vì Nam nhờ bạn thả giúp'], 'Diều rơi nhưng Nam không bỏ cuộc, bạn thử thêm mấy lần nữa.']] },
  { ten: 'Đôi dép của em', doan: ['Bố đi công tác xa, mua về cho Bông một đôi dép màu hồng. Bông thích lắm, muốn đi ngay. Nhưng nhìn sang em Bi, Bông thấy dép của em đã cũ và chật.', 'Bông nói với bố: “Lần sau bố mua dép cho em Bi trước, bố nhé!”. Bố xoa đầu Bông rồi lấy trong túi ra thêm một đôi dép nhỏ màu xanh. Bi reo lên, ôm chầm lấy chị.'], hoi: [
    ['Bố mua cho Bông đôi dép màu gì?', 'Màu hồng', ['Màu xanh', 'Màu đỏ'], 'Bài viết: “mua về cho Bông một đôi dép màu hồng”. Đôi màu xanh là của Bi.'],
    ['Dép của em Bi thế nào?', 'Đã cũ và chật', ['Còn rất mới', 'Bị mất một chiếc'], 'Bài viết: “dép của em đã cũ và chật”.'],
    ['Bông nói với bố điều gì?', 'Lần sau mua dép cho em trước', ['Con muốn thêm một đôi nữa', 'Con không thích màu hồng'], 'Bông nói: “Lần sau bố mua dép cho em Bi trước, bố nhé!”.'],
    ['Qua câu chuyện, em thấy Bông là người chị thế nào?', 'Yêu thương em', ['Hay giận dỗi', 'Thích đồ chơi mới'], 'Có dép mới, Bông vẫn nghĩ đến em.']] },
  { ten: 'Quyển sách bị rách', doan: ['Tú mượn của thư viện một quyển truyện rất hay. Chẳng may, em bé làm rách một trang. Tú lo lắng lắm.', 'Mẹ hướng dẫn Tú dán lại trang sách cẩn thận. Hôm sau, Tú mang sách đến trả và nói: “Em xin lỗi cô vì đã để sách bị rách ạ”. Cô thư viện dịu dàng bảo: “Cảm ơn em đã nói thật và dán lại sách”.'], hoi: [
    ['Tú mượn truyện ở đâu?', 'Ở thư viện', ['Ở nhà bạn', 'Ở hiệu sách'], 'Bài viết: “Tú mượn của thư viện một quyển truyện”.'],
    ['Ai làm rách trang sách?', 'Em bé', ['Tú', 'Mẹ'], 'Bài viết: “em bé làm rách một trang”.'],
    ['Khi trả sách, Tú nói gì với cô?', 'Lời xin lỗi', ['Lời chúc mừng', 'Lời chào tạm biệt'], 'Tú nói: “Em xin lỗi cô vì đã để sách bị rách ạ”.'],
    ['Cô thư viện cảm ơn Tú vì điều gì?', 'Đã nói thật và dán lại sách', ['Đã tặng sách mới', 'Đã đọc nhiều sách'], 'Cô nói: “Cảm ơn em đã nói thật và dán lại sách”.']] },
];
export const cauDoc = (i) => {
  const b = BAI_DOC[i];
  return b.hoi.map(([q, d, s, vi]) => mc(q, d, s, vi, { doan: i, khoa: `doc${i}${q}` }));
};

/* ----- 2. Chính tả: c/k, g/gh, ng/ngh. Dấu _ là chỗ trống, chữ sau dấu _ là chữ đúng ----- */
const QUY_TAC = {
  k: ['cái _k|éo', 'con _k|iến', 'que _k|em', 'cặp _k|ính', 'cái _k|ẹo', '_k|ể chuyện', 'thước _k|ẻ', '_k|iên nhẫn'],
  c: ['cây _c|ầu', 'con _c|ua', 'quả _c|am', 'con _c|á', '_c|ô giáo', 'lá _c|ờ'],
  gh: ['cái _gh|ế', '_gh|i nhớ', '_gh|é thăm', 'xuồng _gh|e', 'gồ _gh|ề'],
  g: ['con _g|à', 'cái _g|ối', 'tủ _g|ỗ', 'nhà _g|a', '_g|ọn gàng'],
  ngh: ['_ngh|ỉ hè', '_ngh|e nhạc', 'củ _ngh|ệ', 'suy _ngh|ĩ', '_ngh|ề nghiệp', 'con _ngh|é'],
  ng: ['bắp _ng|ô', 'con _ng|ựa', '_ng|ủ trưa', '_ng|ôi sao', 'con _ng|ỗng', '_ng|ã tư'],
};
const DOI = { k: 'c', c: 'k', gh: 'g', g: 'gh', ngh: 'ng', ng: 'ngh' };
const HET = Object.entries(QUY_TAC).flatMap(([d, ds]) => ds.map((x) => [d, x]));
const cauQuyTac = (nhom) => () => {
  const [d, x] = chon(HET.filter(([k]) => nhom.includes(k)));
  const [truoc, sau] = x.split(`_${d}|`); const dai = ['k', 'gh', 'ngh'].includes(d) ? d : DOI[d]; const ngan = dai === d ? DOI[d] : d;
  return mcGiu(`Điền <b>${ngan}</b> hay <b>${dai}</b>?<br><b class="phep">${truoc}<i class="trong">…</i>${sau}</b>`, [ngan, dai], d,
    `Viết là “${truoc}${d}${sau}”. ${dai === d ? `Đứng trước i, e, ê thì viết ${dai}.` : `Chỉ viết ${dai} khi đứng trước i, e, ê.`}`, { khoa: x });
};
const DUNG_SAI = [['nghỉ ngơi', 'ngỉ ngơi', 'nghỉ nghơi'], ['ghi chép', 'gi chép', 'ghi trép'], ['kể chuyện', 'cể chuyện', 'kể truyện'], ['cái kẹo', 'cái cẹo', 'cái qẹo'], ['con nghé', 'con ngé', 'con nhgé'], ['gọn gàng', 'ghọn gàng', 'gọn ghàng'], ['ngoan ngoãn', 'nghoan ngoãn', 'ngoan nghoãn'], ['ngày nghỉ', 'nghày nghỉ', 'ngày ngỉ'], ['kiên trì', 'ciên trì', 'kiên chì'], ['ghế gỗ', 'gế gỗ', 'ghế ghỗ']];
const CT1 = [
  cauQuyTac(['k', 'c']), cauQuyTac(['gh', 'g']), cauQuyTac(['ngh', 'ng']), cauQuyTac(['k', 'c']), cauQuyTac(['gh', 'g']), cauQuyTac(['ngh', 'ng']),
  () => { const [d, ...s] = chon(DUNG_SAI); return mc('Từ nào viết <b>đúng chính tả</b>?', d, s, `Viết đúng là “${d}”.`); },
  () => { const [d, ngan] = chon([['k', 'c'], ['gh', 'g'], ['ngh', 'ng']]); return mcGiu(`Khi đứng trước <b>i, e, ê</b>, em viết ${ngan} hay ${d}?`, [ngan, d], d, `Trước i, e, ê: viết ${d}.`); },
];

/* ----- 3. Chính tả: âm đầu, vần, dấu thanh ----- */
// [cụm từ có … ở chỗ trống, chữ đúng, chữ sai]
const AM_DAU = [
  ['cây …', 'tre', 'che'], ['mặt …', 'trăng', 'chăng'], ['quả …', 'chuối', 'truối'], ['… học', 'trường', 'chường'], ['con …', 'chim', 'trim'], ['bức …', 'tranh', 'chanh'], ['… chỉ', 'chăm', 'trăm'], ['buổi …', 'chiều', 'triều'], ['Tết … thu', 'Trung', 'Chung'],
  ['hoa …', 'sen', 'xen'], ['ngôi …', 'sao', 'xao'], ['… đạp', 'xe', 'se'], ['dòng …', 'sông', 'xông'], ['quyển …', 'sách', 'xách'], ['mùa …', 'xuân', 'suân'], ['buổi …', 'sáng', 'xáng'], ['chim …', 'sẻ', 'xẻ'], ['… hàng', 'xếp', 'sếp'],
  ['… chín', 'lúa', 'núa'], ['quả …', 'na', 'la'], ['chiếc …', 'lá', 'ná'], ['… vàng', 'nắng', 'lắng'], ['cái …', 'nón', 'lón'], ['… học', 'lớp', 'nớp'], ['quả …', 'lê', 'nê'], ['… cơm', 'nấu', 'lấu'], ['… mắm', 'nước', 'lước'],
  ['… đình', 'gia', 'da'], ['quả …', 'dừa', 'giừa'], ['đôi …', 'dép', 'giép'], ['đôi …', 'giày', 'dày'], ['hàng …', 'rào', 'dào'], ['… sông', 'dòng', 'giòng'], ['… thổi', 'gió', 'dó'], ['… cây', 'rừng', 'dừng'], ['… đỡ', 'giúp', 'dúp'],
];
const THANH = [['đôi …', 'đũa', 'đủa'], ['vui …', 'vẻ', 'vẽ'], ['… tranh', 'vẽ', 'vẻ'], ['cửa …', 'sổ', 'sỗ'], ['… ngơi', 'nghỉ', 'nghĩ'], ['suy …', 'nghĩ', 'nghỉ'], ['chăm …', 'chỉ', 'chĩ'], ['sạch …', 'sẽ', 'sẻ'], ['chia …', 'sẻ', 'sẽ'], ['mạnh …', 'mẽ', 'mẻ'], ['quyển …', 'vở', 'vỡ'], ['… ong', 'tổ', 'tỗ']];
const VAN = [
  ['hoa …', 'lan', 'lang'], ['buổi …', 'sáng', 'sán'], ['… học', 'bàn', 'bàng'], ['mặt …', 'trăng', 'trăn'], ['con …', 'rắn', 'rắng'], ['… mặt', 'khăn', 'khăng'], ['… trường', 'sân', 'sâng'], ['vầng …', 'trăng', 'trăn'], ['nhà cao …', 'tầng', 'tần'],
  ['con …', 'hươu', 'hiêu'], ['thả …', 'diều', 'dươu'], ['ốc …', 'bươu', 'biêu'], ['cái …', 'kẻng', 'kẻn'], ['… ngợi', 'khen', 'kheng'], ['cái …', 'xẻng', 'xẻn'], ['quả …', 'lựu', 'lịu'], ['… dàng', 'dịu', 'dựu'], ['… mến', 'trìu', 'trừu'],
  ['bờ …', 'biển', 'biểng'], ['… hát', 'tiếng', 'tiến'], ['củ …', 'riềng', 'riền'], ['cái …', 'chuông', 'chuôn'], ['… rau', 'luống', 'luốn'], ['… hoa', 'vườn', 'vường'], ['con …', 'đường', 'đườn'], ['hạt …', 'sương', 'sươn'], ['… trăng', 'ngắm', 'ngắng'],
  ['… bay', 'máy', 'mái'], ['… cây', 'trái', 'tráy'], ['ngôi …', 'sao', 'sau'], ['… cải', 'rau', 'rao'], ['… hỏi', 'chào', 'chàu'], ['ca …', 'hát', 'hác'], ['củ …', 'lạc', 'lạt'], ['bãi …', 'cát', 'các'], ['đôi …', 'mắt', 'mắc'], ['màu …', 'sắc', 'sắt'], ['… thang', 'bậc', 'bật'], ['mật …', 'ong', 'ông'], ['quả …', 'gấc', 'gất'],
  ['… lặng', 'yên', 'iên'], ['kể …', 'chuyện', 'chiện'], ['con …', 'thuyền', 'thiền'], ['… thương', 'yêu', 'iêu'],
];
const cauChu = (kho) => () => {
  const [c, d, s] = chon(kho); const du = c.replace('…', d);
  return mc(`Chọn chữ viết đúng:<br><b class="phep">${c.replace('…', '<i class="trong">…</i>')}</b>`, d, [s], `Viết đúng là “${du}”.`, { khoa: `ct${du}` });
};
const CT2 = [cauChu(AM_DAU), cauChu(VAN), cauChu(AM_DAU), cauChu(VAN), cauChu(THANH)];

/* ----- 4. Từ chỉ sự vật, hoạt động, đặc điểm ----- */
const TU = {
  'sự vật': ['cô giáo', 'học sinh', 'bác sĩ', 'con mèo', 'quyển sách', 'cái bàn', 'cây bàng', 'bông hoa', 'ngôi trường', 'dòng sông', 'bút chì', 'chiếc cặp', 'đám mây', 'xe đạp', 'mái nhà', 'cánh đồng'],
  'hoạt động': ['chạy', 'nhảy', 'viết', 'vẽ', 'hát', 'quét nhà', 'nấu cơm', 'tưới cây', 'đá bóng', 'đọc sách', 'bơi', 'gấp quần áo', 'trồng cây', 'múa', 'rửa bát', 'xếp hàng'],
  'đặc điểm': ['xanh biếc', 'cao', 'thấp', 'tròn xoe', 'chăm chỉ', 'hiền', 'ngọt', 'mềm mại', 'đỏ tươi', 'dài', 'ngoan ngoãn', 'trắng tinh', 'nhanh nhẹn', 'nhỏ xíu', 'thơm', 'vàng óng'],
};
const LOAI = Object.keys(TU);
const GOI_Y = { 'sự vật': 'Từ chỉ sự vật gọi tên người, con vật, đồ vật, cây cối…', 'hoạt động': 'Từ chỉ hoạt động cho biết người hay vật làm gì.', 'đặc điểm': 'Từ chỉ đặc điểm cho biết màu sắc, hình dáng, tính nết…' };
const TRONG_CAU = [
  ['Đàn trâu gặm cỏ trên đồng.', 'hoạt động', 'gặm', ['đàn trâu', 'cỏ']], ['Mẹ đang nấu cơm.', 'hoạt động', 'nấu', ['mẹ', 'cơm']], ['Bé vẽ bông hoa.', 'hoạt động', 'vẽ', ['bé', 'bông hoa']], ['Chim hót trên cành cây.', 'hoạt động', 'hót', ['chim', 'cành cây']],
  ['Quả gấc chín đỏ tươi.', 'đặc điểm', 'đỏ tươi', ['quả gấc']], ['Mái tóc của mẹ dài.', 'đặc điểm', 'dài', ['mái tóc', 'mẹ']], ['Nước biển mặn.', 'đặc điểm', 'mặn', ['nước biển']], ['Em bé có đôi má hồng.', 'đặc điểm', 'hồng', ['em bé', 'đôi má']],
  ['Bạn Hùng đá bóng rất giỏi.', 'sự vật', 'bóng', ['đá', 'giỏi']], ['Ong bay đi tìm mật.', 'sự vật', 'ong', ['bay', 'tìm']], ['Bà nhổ cỏ, tưới rau.', 'sự vật', 'rau', ['nhổ', 'tưới']],
];
const LT = [
  () => { const l = chon(LOAI); const khac = LOAI.filter((x) => x !== l); const d = chon(TU[l]); return mc(`Từ nào là từ chỉ <b>${l}</b>?`, d, [chon(TU[khac[0]]), ...lay(TU[khac[1]], 2)], `“${d}” là từ chỉ ${l}. ${GOI_Y[l]}`); },
  () => { const l = chon(LOAI); const d = chon(TU[l]); return mcGiu(`Từ “<b>${d}</b>” là từ chỉ gì?`, ['Sự vật', 'Hoạt động', 'Đặc điểm'], l[0].toUpperCase() + l.slice(1), `“${d}” là từ chỉ ${l}. ${GOI_Y[l]}`); },
  () => { const [c, l, d, s] = chon(TRONG_CAU); return mc(`Trong câu “${c}”, từ nào chỉ <b>${l}</b>?`, d, s, `“${d}” là từ chỉ ${l}. ${GOI_Y[l]}`); },
  () => { const l = chon(LOAI); const khac = LOAI.filter((x) => x !== l); const dung = lay(TU[l], 3); const opts = tron([...dung, chon(TU[khac[0]]), ...lay(TU[khac[1]], 2)]); return { t: 'nhieu', q: `Chọn <b>3 từ</b> chỉ <b>${l}</b>:`, opts, a: dung.map((x) => opts.indexOf(x)), vi: `Từ chỉ ${l}: ${dung.join(', ')}.` }; },
  () => { const l = chon(LOAI); const khac = LOAI.filter((x) => x !== l); const d = chon(TU[chon(khac)]); const nhom = lay(TU[l], 3); return mc('Từ nào <b>khác nhóm</b> với các từ còn lại?', d, nhom, `${nhom.join(', ')} đều là từ chỉ ${l}, còn “${d}” thì không.`); },
];

/* ----- 5. Câu ----- */
const CAU = {
  'giới thiệu': ['Mẹ em là bác sĩ.', 'Bạn Lan là lớp trưởng lớp em.', 'Hà Nội là thủ đô của nước ta.', 'Môn học em yêu thích là môn Toán.', 'Bố em là công nhân.', 'Trường em là Trường Tiểu học Hoa Mai.'],
  'nêu hoạt động': ['Bé giúp mẹ nhặt rau.', 'Các bạn đá bóng ngoài sân.', 'Ông tưới cây trong vườn.', 'Chú mèo vồ cuộn len.', 'Đàn cá bơi dưới hồ.', 'Bà kể chuyện cho em nghe.'],
  'nêu đặc điểm': ['Mái tóc của bà bạc trắng.', 'Bầu trời hôm nay trong xanh.', 'Bạn Minh rất tốt bụng.', 'Chiếc cặp mới rất đẹp.', 'Đôi mắt của bé tròn xoe.', 'Con đường làng rộng và sạch.'],
};
const KIEU = Object.keys(CAU);
const VI_KIEU = { 'giới thiệu': 'Câu giới thiệu thường có từ “là”.', 'nêu hoạt động': 'Câu này cho biết ai (con gì) làm gì.', 'nêu đặc điểm': 'Câu này cho biết ai (cái gì) thế nào.' };
const BO_PHAN = [
  ['Mẹ em là bác sĩ.', 'Ai?', 'Mẹ em', ['là bác sĩ']], ['Bố em là công nhân.', 'Là gì?', 'là công nhân', ['Bố em']], ['Các bạn đá bóng ngoài sân.', 'Ai?', 'Các bạn', ['đá bóng ngoài sân']], ['Ông tưới cây trong vườn.', 'Làm gì?', 'tưới cây trong vườn', ['Ông']],
  ['Chú mèo vồ cuộn len.', 'Con gì?', 'Chú mèo', ['vồ cuộn len']], ['Chiếc cặp mới rất đẹp.', 'Thế nào?', 'rất đẹp', ['Chiếc cặp mới']], ['Đôi mắt của bé tròn xoe.', 'Cái gì?', 'Đôi mắt của bé', ['tròn xoe']], ['Bà kể chuyện cho em nghe.', 'Làm gì?', 'kể chuyện cho em nghe', ['Bà']],
];
// Các cụm cần xếp, và mọi cách xếp được chấp nhận
const XEP = [
  [['bạn Lan', 'là', 'học sinh lớp 2']], [['chú mèo', 'đang', 'rình', 'con chuột']], [['bà', 'kể chuyện', 'cho em', 'nghe']], [['mái tóc', 'của mẹ', 'rất', 'mượt mà']], [['bố', 'đang', 'sửa', 'xe đạp']],
  [['quả bưởi', 'rất', 'to', 'và tròn']], [['cô giáo', 'em', 'rất', 'hiền']], [['em', 'tưới nước', 'cho', 'cây hoa']], [['Hà Nội', 'là', 'thủ đô', 'của nước ta'], 'thủ đô của nước ta là Hà Nội'], [['đàn chim', 'đang bay', 'về tổ']],
];
const NOI = [['Con ong', 'chăm chỉ tìm mật.', ['là màu vàng.', 'rất cay.']], ['Quả ớt chín', 'có màu đỏ.', ['đang đọc sách.', 'là học sinh.']], ['Cô giáo', 'giảng bài cho chúng em.', ['nở hoa thơm ngát.', 'bơi dưới nước.']], ['Hoa hồng', 'tỏa hương thơm ngát.', ['chạy rất nhanh.', 'biết hát.']], ['Chú gà trống', 'gáy vang mỗi sáng.', ['nở nhiều cánh.', 'là đồ dùng học tập.']]];
const CC = [
  () => { const k = chon(KIEU); const c = chon(CAU[k]); return mcGiu(`Câu “<b>${c}</b>” là câu gì?`, ['Câu giới thiệu', 'Câu nêu hoạt động', 'Câu nêu đặc điểm'], `Câu ${k}`, VI_KIEU[k]); },
  () => { const k = chon(KIEU); return mc(`Câu nào là <b>câu ${k}</b>?`, chon(CAU[k]), KIEU.filter((x) => x !== k).map((x) => chon(CAU[x])), VI_KIEU[k]); },
  () => { const [c, h, d, s] = chon(BO_PHAN); return mc(`Trong câu “${c}”, phần nào trả lời câu hỏi <b>“${h}”</b>?`, d, s, `“${d}” trả lời cho câu hỏi “${h}”.`); },
  () => { const [d, ...khac] = chon(XEP); let opts; do opts = tron(d); while (opts.join() === d.join()); const c = d.join(' '); return { t: 'xep', q: 'Chạm vào các từ theo thứ tự để thành <b>câu</b>:', opts, a: [c, ...khac], vi: `Câu đúng: “${c[0].toUpperCase() + c.slice(1)}.”`, khoa: c }; },
  () => { const [dau, d, s] = chon(NOI); return mc(`Chọn phần còn lại để thành câu có nghĩa:<br><b>${dau} …</b>`, d, s, `Câu đúng: “${dau} ${d}”`); },
];

/* ----- 6. Dấu câu ----- */
const CUOI = {
  '.': ['Hôm nay là thứ Hai', 'Em đang làm bài tập', 'Chúng em chơi nhảy dây', 'Bà ngoại em sống ở quê', 'Mẹ em là cô giáo', 'Buổi tối, cả nhà em xem ti vi'],
  '?': ['Bạn tên là gì', 'Mấy giờ rồi hả mẹ', 'Con có muốn ăn kem không', 'Cậu thích môn học nào nhất', 'Vì sao hôm qua bạn nghỉ học', 'Ai là người trực nhật hôm nay'],
  '!': ['Ôi, bông hoa đẹp quá', 'A, mẹ đã về', 'Bức tranh này đẹp biết bao', 'Ôi, chiếc diều bay cao quá', 'Chao ôi, biển rộng quá'],
};
const TEN_DAU = { '.': 'Dấu chấm (.)', '?': 'Dấu chấm hỏi (?)', '!': 'Dấu chấm than (!)' };
const VI_DAU = { '.': 'Câu kể thì kết thúc bằng dấu chấm.', '?': 'Câu dùng để hỏi thì kết thúc bằng dấu chấm hỏi.', '!': 'Câu bộc lộ cảm xúc thì kết thúc bằng dấu chấm than.' };
const PHAY = [
  ['Mẹ mua cam, táo và nho.', 'Mẹ, mua cam táo và nho.', 'Mẹ mua, cam táo và nho.'], ['Em quét nhà, rửa bát, gấp quần áo.', 'Em, quét nhà rửa bát gấp quần áo.', 'Em quét, nhà rửa, bát gấp quần áo.'], ['Bạn Hoa chăm chỉ, ngoan ngoãn.', 'Bạn, Hoa chăm chỉ ngoan ngoãn.', 'Bạn Hoa chăm, chỉ ngoan ngoãn.'],
  ['Sách, vở, bút là đồ dùng học tập.', 'Sách vở bút, là đồ dùng học tập.', 'Sách, vở bút là đồ, dùng học tập.'], ['Đôi mắt bé to, tròn và đen láy.', 'Đôi mắt, bé to tròn và đen láy.', 'Đôi, mắt bé to tròn và đen láy.'], ['Các bạn nam đá cầu, đá bóng.', 'Các bạn, nam đá cầu đá bóng.', 'Các bạn nam đá, cầu đá bóng.'],
  ['Ông, bà và bố mẹ đều yêu em.', 'Ông bà và, bố mẹ đều yêu em.', 'Ông bà và bố, mẹ đều yêu em.'], ['Trong vườn có hoa hồng, hoa cúc.', 'Trong, vườn có hoa hồng hoa cúc.', 'Trong vườn có, hoa hồng hoa cúc.'],
];
const DC = [
  () => { const d = chon(['.', '?', '!']); const c = chon(CUOI[d]); return mcGiu(`Câu này kết thúc bằng dấu gì?<br><b>${c} <i class="trong">…</i></b>`, ['.', '?', '!'].map((x) => TEN_DAU[x]), TEN_DAU[d], VI_DAU[d]); },
  () => { const d = chon(['.', '?', '!']); const [c1, c2, c3] = [chon(CUOI['.']), chon(CUOI['?']), chon(CUOI['!'])]; const kia = d === '.' ? [`${c2}.`, `${c3}?`] : d === '?' ? [`${c1}?`, `${c3}?`] : [`${c1}?`, `${c2}!`]; const dung = `${{ '.': c1, '?': c2, '!': c3 }[d]}${d}`; return mc('Câu nào dùng <b>đúng dấu câu</b>?', dung, kia, VI_DAU[d]); },
  () => { const [d, ...s] = chon(PHAY); return mc('Câu nào đặt <b>dấu phẩy</b> đúng chỗ?', d, s, 'Dấu phẩy ngăn cách các từ cùng loại đứng cạnh nhau (các đồ vật, các việc làm, các đặc điểm).'); },
  () => { const [d] = chon(PHAY); const n = d.split(',').length - 1; return mcGiu(`Câu này còn thiếu mấy dấu phẩy?<br><b>${d.replaceAll(',', '')}</b>`, ['1 dấu phẩy', '2 dấu phẩy', '3 dấu phẩy'], `${n} dấu phẩy`, `Viết đúng: “${d}”`); },
];

/* ----- 7. Vốn từ, viết hoa ----- */
const VT_CAU = [
  ['Em trai của bố, em gọi là gì?', 'chú', ['bác', 'ông'], 'Em trai của bố là chú.'], ['Em gái của mẹ, em gọi là gì?', 'dì', ['chú', 'bà'], 'Em gái của mẹ là dì.'], ['Bố của bố em, em gọi là gì?', 'ông nội', ['ông ngoại', 'bác'], 'Bố mẹ của bố là ông bà nội.'], ['Mẹ của mẹ em, em gọi là gì?', 'bà ngoại', ['bà nội', 'dì'], 'Bố mẹ của mẹ là ông bà ngoại.'],
  ['Từ nào chỉ <b>tình cảm bạn bè</b>?', 'thân thiết', ['quyển vở', 'chạy nhảy'], '“Thân thiết” nói về tình cảm gần gũi giữa bạn bè.'], ['Từ nào chỉ <b>tình cảm gia đình</b>?', 'yêu thương', ['cái nồi', 'nấu cơm'], '“Yêu thương” là từ chỉ tình cảm.'], ['Từ nào có nghĩa giống từ “<b>chăm chỉ</b>”?', 'siêng năng', ['lười biếng', 'nhút nhát'], 'Chăm chỉ và siêng năng có nghĩa giống nhau.'], ['Từ nào có nghĩa giống từ “<b>ba</b>” (người sinh ra em)?', 'bố', ['anh', 'chú'], 'Có nơi gọi là ba, có nơi gọi là bố.'],
  ['Đồ vật nào là <b>đồ dùng học tập</b>?', 'thước kẻ', ['cái chảo', 'cái chổi'], 'Thước kẻ dùng để học.'], ['Đồ vật nào là <b>đồ dùng trong bếp</b>?', 'cái nồi', ['bút chì', 'quả bóng'], 'Cái nồi dùng để nấu ăn.'], ['Từ nào chỉ <b>đồ chơi</b>?', 'con quay', ['cái tủ', 'cái bát'], 'Con quay là đồ chơi.'],
  ['Điền từ còn thiếu:<br>“Chị ngã, em …”', 'nâng', ['cười', 'chạy'], 'Tục ngữ: “Chị ngã, em nâng” khuyên anh chị em giúp đỡ nhau.'], ['Điền từ còn thiếu:<br>“Kính trên, nhường …”', 'dưới', ['sau', 'ngoài'], '“Kính trên, nhường dưới”: kính trọng người trên, nhường nhịn người dưới.'],
  ['Bạn cho em mượn bút. Em nói gì?', 'Cảm ơn bạn nhé!', ['Xin lỗi bạn!', 'Chúc mừng bạn!'], 'Được giúp đỡ, em nói lời cảm ơn.'], ['Em lỡ làm rơi sách của bạn. Em nói gì?', 'Tớ xin lỗi bạn!', ['Cảm ơn bạn!', 'Chào bạn!'], 'Khi làm phiền người khác, em nói lời xin lỗi.'], ['Bạn em được giải vẽ tranh. Em nói gì?', 'Chúc mừng bạn!', ['Tớ xin lỗi bạn!', 'Tạm biệt bạn!'], 'Bạn có chuyện vui, em nói lời chúc mừng.'],
];
const VIET_HOA = [['Nguyễn Thị Mai', 'Nguyễn thị Mai', 'nguyễn Thị Mai'], ['Trần Quốc Bảo', 'Trần quốc bảo', 'trần Quốc Bảo'], ['Hà Nội', 'Hà nội', 'hà Nội'], ['Đà Nẵng', 'Đà nẵng', 'đà nẵng'], ['sông Hồng', 'sông hồng', 'Sông hồng'], ['Lê Minh Khôi', 'Lê Minh khôi', 'lê minh khôi'], ['Hải Phòng', 'hải Phòng', 'Hải phòng']];
const BANG = 'a ă â b c d đ e ê g h i k l m n o ô ơ p q r s t u ư v x y'.split(' ');
const TEN = ['An', 'Bình', 'Cường', 'Dũng', 'Giang', 'Hoa', 'Khánh', 'Lan', 'Mai', 'Nam', 'Phúc', 'Quân', 'Sơn', 'Tú', 'Vân', 'Yến'];
const cauVT = () => { const [q, d, s, vi] = chon(VT_CAU); return mc(q, d, s, vi, { khoa: q }); };
const VT = [
  cauVT, cauVT, cauVT,
  () => { const [d, ...s] = chon(VIET_HOA); return mc('Tên riêng nào viết hoa <b>đúng</b>?', d, s, d === 'sông Hồng' ? 'Tên của con sông là “Hồng” nên viết hoa chữ H, còn từ “sông” không viết hoa.' : `Viết hoa chữ cái đầu của mỗi tiếng trong tên riêng: ${d}.`); },
  () => { const i = nn(0, BANG.length - 2); const khac = BANG.filter((_, k) => k !== i && k !== i + 1 && Math.abs(k - i) < 6); return mc(`Trong bảng chữ cái, chữ nào đứng ngay sau chữ “<b>${BANG[i]}</b>”?`, BANG[i + 1], lay(khac, 2), `Thứ tự: … ${BANG.slice(Math.max(0, i - 1), i + 3).join(', ')} …`); },
  () => { const d = lay(TEN, 4).sort((a, b) => TEN.indexOf(a) - TEN.indexOf(b)); let opts; do opts = tron(d); while (opts.join() === d.join()); return { t: 'xep', q: 'Xếp tên các bạn theo <b>thứ tự bảng chữ cái</b>:', opts, a: [d.join(' ')], vi: `Thứ tự đúng: ${d.join(', ')}.` }; },
];

/* ----- 9. Viết đoạn văn ----- */
export const DE_VAN = [
  { ten: 'Kể việc em làm giúp bố mẹ', goiY: ['Em đã làm việc gì?', 'Em làm việc đó lúc nào?', 'Em làm như thế nào?', 'Làm xong, em cảm thấy thế nào?'], mau: 'Chiều thứ Bảy, em giúp mẹ quét nhà. Em lấy chổi quét từ trong ra ngoài. Em quét cả gầm bàn, gầm ghế. Sau đó, em hót rác đổ vào thùng. Nhà cửa sạch sẽ, mẹ khen em ngoan. Em rất vui.' },
  { ten: 'Tả một đồ dùng học tập', goiY: ['Em muốn tả đồ dùng nào?', 'Nó có hình dáng, màu sắc thế nào?', 'Em dùng nó để làm gì?', 'Em giữ gìn nó ra sao?'], mau: 'Em có một chiếc bút chì rất đẹp. Thân bút tròn, dài bằng gang tay em. Bút được sơn màu vàng, ở đầu có cục tẩy nhỏ. Em dùng bút để vẽ tranh. Viết xong, em luôn cất bút vào hộp cẩn thận.' },
  { ten: 'Giới thiệu một đồ chơi', goiY: ['Đồ chơi em thích là gì? Ai cho em?', 'Đồ chơi đó trông thế nào?', 'Em thường chơi lúc nào, với ai?', 'Vì sao em thích nó?'], mau: 'Em thích nhất là chú gấu bông bà ngoại tặng. Gấu có bộ lông màu nâu, mềm mượt. Đôi mắt gấu tròn và đen láy. Buổi tối, em ôm gấu đi ngủ. Em coi gấu bông như một người bạn thân.' },
  { ten: 'Kể về một giờ ra chơi', goiY: ['Giờ ra chơi, sân trường thế nào?', 'Em chơi với ai?', 'Các em chơi trò gì?', 'Em cảm thấy thế nào sau giờ ra chơi?'], mau: 'Trống báo giờ ra chơi, chúng em ùa ra sân. Em cùng Lan và Hà chơi nhảy dây. Hai bạn quay dây, em nhảy vào giữa. Các bạn đứng quanh đếm thật to. Giờ ra chơi làm em thấy vui và khỏe hơn.' },
  { ten: 'Nói về tình cảm với người thân', goiY: ['Em muốn viết về ai?', 'Người đó thường làm gì cho em?', 'Em nhớ nhất điều gì ở người đó?', 'Tình cảm của em với người đó thế nào?'], mau: 'Người em yêu quý nhất là bà nội. Bà năm nay đã già, mái tóc bạc trắng. Tối nào bà cũng kể chuyện cho em nghe. Khi em ốm, bà thức chăm em cả đêm. Em rất yêu bà. Em mong bà luôn khỏe mạnh.' },
  { ten: 'Kể một hoạt động em làm cùng bạn', goiY: ['Em và bạn cùng làm việc gì?', 'Việc đó diễn ra ở đâu, lúc nào?', 'Mỗi người làm gì?', 'Em cảm thấy thế nào?'], mau: 'Sáng thứ Sáu, tổ em chăm sóc bồn hoa của lớp. Bạn Nam nhổ cỏ, bạn Mai nhặt lá khô. Em xách nước tưới cho từng gốc cây. Chúng em vừa làm vừa trò chuyện vui vẻ. Bồn hoa sạch đẹp hơn, ai cũng thích.' },
];

export const CHU_DE = [
  { id: 'doc', ten: 'Đọc hiểu', phu: 'Đọc đoạn văn, bài thơ rồi trả lời', o: 'Đọc' },
  { id: 'nghe', ten: 'Nghe viết chính tả', phu: 'Nghe đọc, viết ra vở, chụp ảnh dò lỗi', o: 'Nghe', rieng: '#/nghe-viet' },
  { id: 'ct1', ten: 'c/k, g/gh, ng/ngh', phu: 'Quy tắc chính tả', o: 'ngh', dang: CT1 },
  { id: 'ct2', ten: 'Âm đầu, vần, dấu hỏi, dấu ngã', phu: 'ch/tr, s/x, l/n, r/d/gi…', o: 'tr', dang: CT2 },
  { id: 'lt', ten: 'Từ chỉ sự vật, hoạt động, đặc điểm', phu: 'Nhận ra và xếp nhóm từ', o: 'từ', dang: LT },
  { id: 'cc', ten: 'Câu', phu: 'Giới thiệu, nêu hoạt động, nêu đặc điểm', o: 'câu', dang: CC },
  { id: 'dc', ten: 'Dấu câu', phu: 'Dấu chấm, chấm hỏi, chấm than, dấu phẩy', o: ', . ?', dang: DC },
  { id: 'vt', ten: 'Vốn từ, viết hoa', phu: 'Gia đình, bạn bè, bảng chữ cái', o: 'Aa', dang: VT },
  { id: 'van', ten: 'Viết đoạn văn', phu: 'Gợi ý từng ý và bài mẫu', o: 'Viết', rieng: '#/viet-doan' },
];
export const luot = (id, baiDoc = nn(0, BAI_DOC.length - 1)) => (id === 'doc' ? cauDoc(baiDoc) : taoLuot(CHU_DE.find((c) => c.id === id).dang, 10));
export const deThi = () => [
  ...cauDoc(nn(0, BAI_DOC.length - 1)).map((c) => ({ ...c, cd: 'doc' })),
  ...[['ct1', CT1], ['ct2', CT2], ['lt', LT], ['cc', CC], ['dc', DC], ['vt', VT]].flatMap(([cd, d]) => taoLuot(d, 1).map((c) => ({ ...c, cd }))),
];
