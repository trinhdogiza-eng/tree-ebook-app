// Các phép tính: can chi, mệnh nạp âm, cung mệnh Bát trạch, chấm điểm số điện thoại và biển số xe.
// Mọi thứ chạy trong trình duyệt, không gửi dữ liệu đi đâu.
import { solarToLunar } from './lich-am.js';

export const CAN = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
export const CHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
const CON_GIAP = ['Chuột', 'Trâu', 'Hổ', 'Mèo', 'Rồng', 'Rắn', 'Ngựa', 'Dê', 'Khỉ', 'Gà', 'Chó', 'Lợn'];

const NAP_AM = [
  ['Hải Trung Kim', 'Vàng trong biển'], ['Lư Trung Hỏa', 'Lửa trong lò'], ['Đại Lâm Mộc', 'Gỗ rừng già'],
  ['Lộ Bàng Thổ', 'Đất ven đường'], ['Kiếm Phong Kim', 'Vàng mũi kiếm'], ['Sơn Đầu Hỏa', 'Lửa trên núi'],
  ['Giản Hạ Thủy', 'Nước dưới khe'], ['Thành Đầu Thổ', 'Đất trên thành'], ['Bạch Lạp Kim', 'Vàng chân đèn'],
  ['Dương Liễu Mộc', 'Gỗ cây dương liễu'], ['Tuyền Trung Thủy', 'Nước trong suối'], ['Ốc Thượng Thổ', 'Đất mái nhà'],
  ['Tích Lịch Hỏa', 'Lửa sấm sét'], ['Tùng Bách Mộc', 'Gỗ tùng bách'], ['Trường Lưu Thủy', 'Nước chảy dài'],
  ['Sa Trung Kim', 'Vàng trong cát'], ['Sơn Hạ Hỏa', 'Lửa dưới núi'], ['Bình Địa Mộc', 'Gỗ đồng bằng'],
  ['Bích Thượng Thổ', 'Đất trên vách'], ['Kim Bạch Kim', 'Vàng pha bạc'], ['Phú Đăng Hỏa', 'Lửa đèn dầu'],
  ['Thiên Hà Thủy', 'Nước trên trời'], ['Đại Trạch Thổ', 'Đất đầm lớn'], ['Thoa Xuyến Kim', 'Vàng trang sức'],
  ['Tang Đố Mộc', 'Gỗ cây dâu'], ['Đại Khê Thủy', 'Nước khe lớn'], ['Sa Trung Thổ', 'Đất trong cát'],
  ['Thiên Thượng Hỏa', 'Lửa trên trời'], ['Thạch Lựu Mộc', 'Gỗ cây lựu'], ['Đại Hải Thủy', 'Nước biển lớn'],
];

export const HANH = ['Kim', 'Thủy', 'Mộc', 'Hỏa', 'Thổ']; // theo vòng tương sinh: Kim → Thủy → Mộc → Hỏa → Thổ → Kim
const sinhRa = (h) => HANH[(HANH.indexOf(h) + 1) % 5];   // h sinh ra hành này
const sinhBoi = (h) => HANH[(HANH.indexOf(h) + 4) % 5];  // hành sinh ra h
const khac = (h) => HANH[(HANH.indexOf(h) + 2) % 5];     // h khắc hành này
const biKhac = (h) => HANH[(HANH.indexOf(h) + 3) % 5];   // hành khắc h

const MAU = {
  Kim: 'trắng, bạc, xám', Thủy: 'đen, xanh dương', Mộc: 'xanh lá', Hỏa: 'đỏ, hồng, cam, tím', Thổ: 'vàng, nâu đất',
};

// Bát trạch: số quái → cung, nhóm, hướng tốt/xấu
const CUNG = {
  1: ['Khảm', 'Thủy', 'Đông'], 2: ['Khôn', 'Thổ', 'Tây'], 3: ['Chấn', 'Mộc', 'Đông'], 4: ['Tốn', 'Mộc', 'Đông'],
  6: ['Càn', 'Kim', 'Tây'], 7: ['Đoài', 'Kim', 'Tây'], 8: ['Cấn', 'Thổ', 'Tây'], 9: ['Ly', 'Hỏa', 'Đông'],
};
// Thứ tự: Sinh khí, Thiên y, Diên niên, Phục vị, Tuyệt mệnh, Ngũ quỷ, Lục sát, Họa hại
const HUONG = {
  1: ['Đông Nam', 'Đông', 'Nam', 'Bắc', 'Tây Nam', 'Đông Bắc', 'Tây Bắc', 'Tây'],
  2: ['Đông Bắc', 'Tây', 'Tây Bắc', 'Tây Nam', 'Bắc', 'Đông Nam', 'Nam', 'Đông'],
  3: ['Nam', 'Bắc', 'Đông Nam', 'Đông', 'Tây', 'Tây Bắc', 'Đông Bắc', 'Tây Nam'],
  4: ['Bắc', 'Nam', 'Đông', 'Đông Nam', 'Đông Bắc', 'Tây Nam', 'Tây', 'Tây Bắc'],
  6: ['Tây', 'Đông Bắc', 'Tây Nam', 'Tây Bắc', 'Nam', 'Đông', 'Bắc', 'Đông Nam'],
  7: ['Tây Bắc', 'Tây Nam', 'Đông Bắc', 'Tây', 'Đông', 'Nam', 'Đông Nam', 'Bắc'],
  8: ['Tây Nam', 'Tây Bắc', 'Tây', 'Đông Bắc', 'Đông Nam', 'Bắc', 'Đông', 'Nam'],
  9: ['Đông', 'Đông Nam', 'Bắc', 'Nam', 'Tây Bắc', 'Tây', 'Tây Nam', 'Đông Bắc'],
};
const TEN_HUONG = [
  ['Sinh khí', 'tài lộc, danh tiếng'], ['Thiên y', 'sức khỏe, quý nhân'], ['Diên niên', 'hòa thuận, bền lâu'],
  ['Phục vị', 'bình yên, vững vàng'], ['Tuyệt mệnh', 'xấu nhất, nên tránh'], ['Ngũ quỷ', 'thị phi, hao tài'],
  ['Lục sát', 'xích mích, kiện tụng'], ['Họa hại', 'trắc trở, việc không thành'],
];

const TAM_HOP = [[8, 0, 4], [2, 6, 10], [11, 3, 7], [5, 9, 1]];
const TU_XUNG = [[0, 6, 3, 9], [2, 8, 5, 11], [4, 10, 1, 7]];
const LUC_HOP = { 0: 1, 1: 0, 2: 11, 11: 2, 3: 10, 10: 3, 4: 9, 9: 4, 5: 8, 8: 5, 6: 7, 7: 6 };

const digitSum = (n) => String(n).split('').reduce((s, d) => s + +d, 0);
const reduce9 = (n) => { while (n > 9) n = digitSum(n); return n; };

/** Thông tin tuổi từ ngày sinh dương lịch. gioiTinh: 'nam' | 'nu' */
export function xemTuoi(ngay, thang, nam, gioiTinh) {
  const am = solarToLunar(ngay, thang, nam);
  const y = am.year;
  const can = (y + 6) % 10, chi = (y + 8) % 12;
  const [napAm, nghia] = NAP_AM[Math.floor(((y - 4) % 60 + 60) % 60 / 2)];
  const menh = napAm.split(' ').pop();

  const s = reduce9(digitSum(y));
  let q = gioiTinh === 'nu' ? reduce9(4 + s) : reduce9(11 - s);
  if (q === 5) q = gioiTinh === 'nu' ? 8 : 2;
  const [cung, hanhCung, nhom] = CUNG[q];
  const huong = HUONG[q].map((h, i) => ({ huong: h, ten: TEN_HUONG[i][0], y: TEN_HUONG[i][1], tot: i < 4 }));

  const tamHop = TAM_HOP.find((g) => g.includes(chi)).filter((c) => c !== chi).map((c) => CHI[c]);
  const tuXung = TU_XUNG.find((g) => g.includes(chi)).filter((c) => c !== chi).map((c) => CHI[c]);

  // Can chi ngày sinh (âm lịch)
  const canNgay = CAN[(am.jd + 9) % 10] + ' ' + CHI[(am.jd + 1) % 12];
  const canThang = CAN[(y * 12 + am.month + 3) % 10] + ' ' + CHI[(am.month + 1) % 12];

  return {
    am, canChi: `${CAN[can]} ${CHI[chi]}`, chi, conGiap: CON_GIAP[chi], canNgay, canThang,
    napAm, nghia, menh,
    menhSinh: sinhBoi(menh), menhKhac: biKhac(menh),
    mauHop: `${MAU[menh]} (bản mệnh), ${MAU[sinhBoi(menh)]} (${sinhBoi(menh)} sinh ${menh})`,
    mauKy: `${MAU[biKhac(menh)]} (${biKhac(menh)} khắc ${menh})`,
    cung, hanhCung, nhom: `${nhom} tứ mệnh`, huong,
    tamHop, lucHop: CHI[LUC_HOP[chi]], tuXung,
  };
}

// ---------- Kinh Dịch: lập quẻ từ dãy số ----------
// Bát quái theo số Tiên thiên: 1 Càn, 2 Đoài, 3 Ly, 4 Chấn, 5 Tốn, 6 Khảm, 7 Cấn, 8 Khôn
const QUAI = ['', 'Càn', 'Đoài', 'Ly', 'Chấn', 'Tốn', 'Khảm', 'Cấn', 'Khôn'];
const TUONG = { Càn: 'Thiên', Đoài: 'Trạch', Ly: 'Hỏa', Chấn: 'Lôi', Tốn: 'Phong', Khảm: 'Thủy', Cấn: 'Sơn', Khôn: 'Địa' };
// hào từ dưới lên (1 = dương)
const HAO = { Càn: [1, 1, 1], Đoài: [1, 1, 0], Ly: [1, 0, 1], Chấn: [1, 0, 0], Tốn: [0, 1, 1], Khảm: [0, 1, 0], Cấn: [0, 0, 1], Khôn: [0, 0, 0] };
// Bảng số quẻ Văn Vương: hàng = quẻ trên, cột = quẻ dưới
const THU_TU = ['Càn', 'Chấn', 'Khảm', 'Cấn', 'Khôn', 'Tốn', 'Ly', 'Đoài'];
const BANG = [
  [1, 25, 6, 33, 12, 44, 13, 10], [34, 51, 40, 62, 16, 32, 55, 54], [5, 3, 29, 39, 8, 48, 63, 60],
  [26, 27, 4, 52, 23, 18, 22, 41], [11, 24, 7, 15, 2, 46, 36, 19], [9, 42, 59, 53, 20, 57, 37, 61],
  [14, 21, 64, 56, 35, 50, 30, 38], [43, 17, 47, 31, 45, 28, 49, 58],
];
// [tên riêng, mức (2 cát, 1 bình, 0 hung), ý nghĩa]
const QUE = {
  1: ['Càn', 2, 'Trời cao mạnh mẽ, làm việc lớn, hanh thông'],
  2: ['Khôn', 2, 'Đất dày bao dung, thuận theo mà được việc'],
  3: ['Truân', 0, 'Khó khăn buổi đầu, việc gì cũng vất vả'],
  4: ['Mông', 1, 'Còn mờ mịt, cần học hỏi, có người dẫn dắt'],
  5: ['Nhu', 2, 'Chờ thời, kiên nhẫn ắt có kết quả tốt'],
  6: ['Tụng', 0, 'Tranh chấp, kiện tụng, nên nhường nhịn'],
  7: ['Sư', 1, 'Đông người, cần kỷ luật và người dẫn đầu giỏi'],
  8: ['Tỷ', 2, 'Gần gũi, đoàn kết, được người giúp'],
  9: ['Tiểu Súc', 1, 'Tích góp từng chút, chưa làm việc lớn được'],
  10: ['Lý', 1, 'Đi trên đường hiểm, cẩn trọng thì yên'],
  11: ['Thái', 2, 'Thông suốt, trên dưới hòa hợp, rất tốt'],
  12: ['Bĩ', 0, 'Bế tắc, trên dưới không thông'],
  13: ['Đồng Nhân', 2, 'Hợp tác, đồng lòng, được bạn bè giúp'],
  14: ['Đại Hữu', 2, 'Có nhiều, giàu có, thịnh vượng'],
  15: ['Khiêm', 2, 'Khiêm tốn mà được trọng, bền lâu'],
  16: ['Dự', 2, 'Vui vẻ, an lạc, có chuẩn bị trước'],
  17: ['Tùy', 2, 'Thuận theo thời thế, được lòng người'],
  18: ['Cổ', 0, 'Đổ nát, việc cũ hỏng cần sửa sang'],
  19: ['Lâm', 2, 'Tiến tới, việc đang lên'],
  20: ['Quan', 1, 'Quan sát, nhìn xa, chưa nên hành động vội'],
  21: ['Phệ Hạp', 1, 'Có trở ngại phải cắn đứt mới qua'],
  22: ['Bí', 1, 'Đẹp bề ngoài, cần chăm thực chất'],
  23: ['Bác', 0, 'Bóc lột, hao mòn, suy giảm'],
  24: ['Phục', 2, 'Trở lại, phục hồi, bắt đầu chu kỳ mới'],
  25: ['Vô Vọng', 1, 'Chân thật thì tốt, mưu mô thì hỏng'],
  26: ['Đại Súc', 2, 'Tích lũy lớn, tài lộc dồi dào'],
  27: ['Di', 1, 'Nuôi dưỡng, giữ gìn sức khỏe và lời nói'],
  28: ['Đại Quá', 0, 'Quá sức, gánh nặng, dễ đổ vỡ'],
  29: ['Khảm', 0, 'Hiểm trở chồng chất, nhiều nguy nan'],
  30: ['Ly', 2, 'Sáng sủa, rực rỡ, có danh tiếng'],
  31: ['Hàm', 2, 'Cảm thông, hòa hợp, tình cảm tốt'],
  32: ['Hằng', 2, 'Bền bỉ, lâu dài, ổn định'],
  33: ['Độn', 1, 'Lui về giữ mình, chờ thời'],
  34: ['Đại Tráng', 2, 'Mạnh mẽ, hưng thịnh, nhưng chớ kiêu'],
  35: ['Tấn', 2, 'Tiến lên, thăng tiến, mặt trời mọc'],
  36: ['Minh Di', 0, 'Ánh sáng bị che, gặp kẻ hại'],
  37: ['Gia Nhân', 2, 'Gia đạo êm ấm, người nhà đồng lòng'],
  38: ['Khuê', 0, 'Chia lìa, bất đồng, trái ý nhau'],
  39: ['Kiển', 0, 'Gian nan, đường đi trắc trở'],
  40: ['Giải', 2, 'Cởi bỏ khó khăn, mọi việc được giải'],
  41: ['Tổn', 1, 'Bớt đi trước, được lại sau'],
  42: ['Ích', 2, 'Có lợi, được thêm, làm ăn phát đạt'],
  43: ['Quải', 1, 'Quyết đoán, dứt khoát, chớ nóng vội'],
  44: ['Cấu', 1, 'Gặp gỡ bất ngờ, cần đề phòng'],
  45: ['Tụy', 2, 'Tụ họp, nhiều người cùng góp sức'],
  46: ['Thăng', 2, 'Đi lên từng bước vững chắc'],
  47: ['Khốn', 0, 'Khốn cùng, túng thiếu, bị bó buộc'],
  48: ['Tỉnh', 2, 'Giếng nước, nguồn lợi đều đặn'],
  49: ['Cách', 1, 'Thay đổi, cải cách, bỏ cũ theo mới'],
  50: ['Đỉnh', 2, 'Vững như vạc ba chân, thành tựu'],
  51: ['Chấn', 1, 'Sấm động, có biến nhưng không hại'],
  52: ['Cấn', 1, 'Dừng lại, tĩnh tại, biết đủ'],
  53: ['Tiệm', 2, 'Tiến dần dần, chắc chắn'],
  54: ['Quy Muội', 0, 'Sai trật tự, vội vàng thì hỏng'],
  55: ['Phong', 2, 'Thịnh vượng, đầy đủ, rực rỡ'],
  56: ['Lữ', 1, 'Xa nhà, đi lại, việc nhỏ thì được'],
  57: ['Tốn', 1, 'Mềm mỏng, thuận theo, len lỏi mà vào'],
  58: ['Đoài', 2, 'Vui vẻ, nói năng thuận lợi'],
  59: ['Hoán', 1, 'Tan rã rồi gom lại, đổi mới'],
  60: ['Tiết', 1, 'Tiết chế, có chừng mực thì tốt'],
  61: ['Trung Phu', 2, 'Thành tín, được người tin cậy'],
  62: ['Tiểu Quá', 1, 'Việc nhỏ thì được, việc lớn chớ làm'],
  63: ['Ký Tế', 2, 'Đã thành, việc xong xuôi'],
  64: ['Vị Tế', 1, 'Chưa xong, còn phải cố gắng'],
};
const MUC = ['Hung', 'Bình', 'Cát'];

function tenQue(tren, duoi) {
  const so = BANG[THU_TU.indexOf(tren)][THU_TU.indexOf(duoi)];
  const [rieng, muc, y] = QUE[so];
  const ten = tren === duoi ? `Thuần ${tren}` : `${TUONG[tren]} ${TUONG[duoi]} ${rieng}`;
  return { so, ten, muc, mucChu: MUC[muc], y };
}
const quaiTuHao = (h) => Object.keys(HAO).find((k) => HAO[k].join('') === h.join(''));

/** Lập quẻ Mai Hoa từ dãy chữ số: nửa đầu → quẻ trên, nửa sau → quẻ dưới, tổng → hào động. */
export function lapQue(digits) {
  const d = digits.split('').map(Number);
  const mid = Math.floor(d.length / 2);
  const sum = (a) => a.reduce((s, x) => s + x, 0);
  const tren = QUAI[sum(d.slice(0, mid)) % 8 || 8];
  const duoi = QUAI[sum(d.slice(mid)) % 8 || 8];
  const haoDong = sum(d) % 6 || 6;
  const chinh = tenQue(tren, duoi);
  const lines = [...HAO[duoi], ...HAO[tren]];
  lines[haoDong - 1] ^= 1;
  const bien = tenQue(quaiTuHao(lines.slice(3)), quaiTuHao(lines.slice(0, 3)));
  return { chinh, bien, haoDong };
}

// ---------- Ngũ hành của chữ số (Hà Đồ) ----------
const HANH_SO = ['Thổ', 'Thủy', 'Hỏa', 'Mộc', 'Kim', 'Thổ', 'Thủy', 'Hỏa', 'Mộc', 'Kim'];

function chamNguHanh(digits, menh) {
  const dem = { Kim: 0, Thủy: 0, Mộc: 0, Hỏa: 0, Thổ: 0 };
  let diem = 0, trongSo = 0;
  digits.split('').forEach((c, i) => {
    const h = HANH_SO[+c];
    const w = i === digits.length - 1 ? 2 : 1; // số cuối nặng gấp đôi
    dem[h] += 1;
    trongSo += w;
    if (h === sinhBoi(menh)) diem += w;            // sinh cho mệnh: tốt nhất
    else if (h === menh) diem += 0.8 * w;          // cùng hành: tốt
    else if (h === khac(menh)) diem += 0.5 * w;    // mệnh khắc nó: bình
    else if (h === sinhRa(menh)) diem += 0.3 * w;  // mệnh sinh ra nó: hao tổn
    // hành khắc mệnh: 0
  });
  const cuoi = HANH_SO[+digits.slice(-1)];
  return { ti: diem / trongSo, dem, cuoi, tot: sinhBoi(menh), ky: biKhac(menh) };
}

// ---------- Cặp số đẹp / xấu theo quan niệm dân gian ----------
const DEP = [
  ['1368', 'Nhất tài lộc phát'], ['8386', 'Phát tài phát lộc'], ['8683', 'Phát lộc phát tài'],
  ['6868', 'Lộc phát lộc phát'], ['6886', 'Lộc phát phát lộc'],
  ['68', 'Lộc phát'], ['86', 'Phát lộc'], ['39', 'Thần tài nhỏ'], ['79', 'Thần tài lớn'],
  ['38', 'Ông địa nhỏ'], ['78', 'Ông địa lớn'], ['66', 'Lộc lộc'], ['88', 'Phát phát'], ['99', 'Trường cửu'],
];
const XAU = [['49', '"49 chưa qua"'], ['53', '"53 đã tới"'], ['44', 'Tử tử'], ['04', 'Không tử'], ['13', 'Số 13 xui (quan niệm phương Tây)']];

function timCapSo(digits) {
  const dep = [], xau = [];
  let rest = digits;
  for (const [s, y] of DEP) if (rest.includes(s)) { dep.push(`${s}: ${y}`); rest = rest.split(s).join('-'); }
  for (const [s, y] of XAU) if (digits.includes(s)) xau.push(`${s}: ${y}`);
  // Tam hoa, tứ quý, sảnh tiến ở cuối
  const m = /(\d)\1{2,}$/.exec(digits);
  if (m) dep.push(`${m[0]}: ${m[0].length >= 4 ? 'Tứ quý' : 'Tam hoa'} ${m[1]}`);
  const duoi = digits.slice(-4);
  for (let n = Math.min(5, digits.length); n >= 3; n--) {
    const t = digits.slice(-n).split('').map(Number);
    if (t.every((x, i) => i === 0 || x === t[i - 1] + 1)) { dep.push(`${t.join('')}: Sảnh tiến (làm ăn đi lên)`); break; }
  }
  if (/^(\d)\1+$/.test(duoi)) { /* đã tính là tứ quý */ } else if (/(\d\d)\1$/.test(duoi)) dep.push(`${duoi}: Số lặp (dễ nhớ)`);
  else if (duoi[0] === duoi[3] && duoi[1] === duoi[2] && duoi[0] !== duoi[1]) dep.push(`${duoi}: Số gánh (cân bằng)`);
  return { dep, xau };
}

// ---------- Chấm điểm ----------
function chamChung(digits, menh, trongSo, rieng = digits) {
  // digits: dãy lập quẻ; rieng: phần số chính (tính nút, cặp số, ngũ hành)
  const que = lapQue(digits);
  const nut = digitSum(rieng) % 10 || 10;
  const chan = digits.split('').filter((c) => +c % 2 === 0).length;
  const tiAm = chan / digits.length;
  const capSo = timCapSo(rieng);

  const phan = [];
  const queTi = (que.chinh.muc / 2) * 0.75 + (que.bien.muc / 2) * 0.25;
  phan.push({ ten: 'Quẻ Kinh Dịch', diem: queTi * trongSo.que, toiDa: trongSo.que });
  const nutTi = nut >= 9 ? 1 : nut >= 7 ? 0.7 : nut >= 5 ? 0.4 : 0.2;
  phan.push({ ten: 'Số nút', diem: nutTi * trongSo.nut, toiDa: trongSo.nut });
  const amDuongTi = 1 - Math.min(1, Math.abs(tiAm - 0.5) * 2.5);
  phan.push({ ten: 'Cân bằng âm dương', diem: amDuongTi * trongSo.amDuong, toiDa: trongSo.amDuong });
  const capTi = Math.max(0, Math.min(1, 0.4 + 0.25 * capSo.dep.length - 0.35 * capSo.xau.length));
  phan.push({ ten: 'Cặp số đẹp', diem: capTi * trongSo.cap, toiDa: trongSo.cap });
  let nguHanh = null;
  if (menh) {
    nguHanh = chamNguHanh(rieng, menh);
    phan.push({ ten: `Hợp mệnh ${menh}`, diem: nguHanh.ti * trongSo.nguHanh, toiDa: trongSo.nguHanh });
  }
  const tong = phan.reduce((s, p) => s + p.diem, 0), toiDa = phan.reduce((s, p) => s + p.toiDa, 0);
  const diem = Math.round((tong / toiDa) * 100) / 10;
  const xepLoai = diem >= 8 ? 'Rất đẹp' : diem >= 6.5 ? 'Đẹp' : diem >= 5 ? 'Trung bình' : 'Chưa đẹp';
  return { digits, que, nut, chan, le: digits.length - chan, capSo, nguHanh, phan, diem, xepLoai };
}

/** Chuẩn hóa số điện thoại: bỏ ký tự lạ, +84 → 0. Trả về null nếu không hợp lệ. */
export function chuanHoaSdt(s) {
  let d = String(s).replace(/\D/g, '');
  if (d.startsWith('84') && d.length === 11) d = '0' + d.slice(2);
  return d.length >= 8 && d.length <= 12 ? d : null;
}

export function chamSdt(sdt, menh) {
  return chamChung(sdt, menh, { que: 4, nut: 1.5, amDuong: 1, cap: 1.5, nguHanh: 2 });
}

/** Tách biển số: "51G-123.45" → { tinh: '51', seri: 'G', so: '12345' }, "59-X1 123.45" → seri 'X1' */
export function tachBienSo(s) {
  const raw = String(s).toUpperCase().trim();
  const t = raw.replace(/[^0-9A-Z]/g, '');
  const m = /^(\d{2})([A-Z]{1,2})(\d{4,6})$/.exec(t);
  if (!m) return null;
  let [, tinh, seri, duoi] = m;
  // Có dấu cách/gạch thì nhóm cuối là phần số; không có thì 6 chữ số = 1 số seri + 5 số
  const nhomCuoi = (raw.split(/[\s-]+/).pop() || '').replace(/\D/g, '');
  const n = /^\d{4,5}$/.test(nhomCuoi) && nhomCuoi.length <= duoi.length ? nhomCuoi.length : duoi.length === 6 ? 5 : duoi.length;
  if (duoi.length - n > 1) return null;
  seri += duoi.slice(0, duoi.length - n);
  return { tinh, seri, so: duoi.slice(-n) };
}

export function chamBienSo(bien, menh) {
  // Quẻ lập từ mọi chữ số (mã tỉnh + seri + số), nút tính trên phần số đuôi
  const all = (bien.tinh + bien.seri + bien.so).replace(/\D/g, '');
  return chamChung(all, menh, { que: 3, nut: 2.5, amDuong: 0.5, cap: 2, nguHanh: 2 }, bien.so);
}
