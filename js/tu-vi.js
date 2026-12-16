// Tử vi: vận trình hằng ngày cho 12 con giáp + lá số cơ bản theo ngày giờ sinh.
// Tự tính hoàn toàn trên máy (không cần mạng): lịch âm theo thuật toán của Hồ Ngọc Đức (múi giờ +7),
// can chi ngày/tháng/năm/giờ, mệnh nạp âm, cung phi, sao chiếu mệnh, tam tai.
// Vận trình ngày dựa trên quan hệ giữa chi của ngày với tuổi (hợp, xung, hình, hại, phá) và ngũ hành
// của can ngày, cộng thêm phần biến thiên cố định theo ngày → cùng một ngày luôn ra cùng kết quả.
// Nội dung mang tính tham khảo, giải trí.

/* ================= Lịch âm (Hồ Ngọc Đức) ================= */
const INT = Math.floor;
const PI = Math.PI;
const TZ = 7;

export function jdFromDate(dd, mm, yy) {
  const a = INT((14 - mm) / 12);
  const y = yy + 4800 - a;
  const m = mm + 12 * a - 3;
  let jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - INT(y / 100) + INT(y / 400) - 32045;
  if (jd < 2299161) jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - 32083;
  return jd;
}

export function jdToDate(jd) {
  let b, c;
  if (jd > 2299160) { const a = jd + 32044; b = INT((4 * a + 3) / 146097); c = a - INT((b * 146097) / 4); } else { b = 0; c = jd + 32082; }
  const d = INT((4 * c + 3) / 1461);
  const e = c - INT((1461 * d) / 4);
  const m = INT((5 * e + 2) / 153);
  return [e - INT((153 * m + 2) / 5) + 1, m + 3 - 12 * INT(m / 10), b * 100 + d - 4800 + INT(m / 10)];
}

function newMoon(k) {
  const T = k / 1236.85, T2 = T * T, T3 = T2 * T, dr = PI / 180;
  let jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
  jd1 += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
  const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
  const Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
  const F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
  let C1 = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M);
  C1 = C1 - 0.4068 * Math.sin(Mpr * dr) + 0.0161 * Math.sin(dr * 2 * Mpr);
  C1 -= 0.0004 * Math.sin(dr * 3 * Mpr);
  C1 = C1 + 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + Mpr));
  C1 = C1 - 0.0074 * Math.sin(dr * (M - Mpr)) + 0.0004 * Math.sin(dr * (2 * F + M));
  C1 = C1 - 0.0004 * Math.sin(dr * (2 * F - M)) - 0.0006 * Math.sin(dr * (2 * F + Mpr));
  C1 = C1 + 0.0010 * Math.sin(dr * (2 * F - Mpr)) + 0.0005 * Math.sin(dr * (2 * Mpr + M));
  const deltat = T < -11
    ? 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3
    : -0.000278 + 0.000265 * T + 0.000262 * T2;
  return jd1 + C1 - deltat;
}

function sunLongitude(jdn) {
  const T = (jdn - 2451545.0) / 36525, T2 = T * T, dr = PI / 180;
  const M = 357.52910 + 35999.05030 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
  const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
  let DL = (1.914600 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M);
  DL = DL + (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.000290 * Math.sin(dr * 3 * M);
  let L = (L0 + DL) * dr;
  L -= PI * 2 * INT(L / (PI * 2));
  return L;
}

const getSunLongitude = (dayNumber) => INT(sunLongitude(dayNumber - 0.5 - TZ / 24) / PI * 6);
const getNewMoonDay = (k) => INT(newMoon(k) + 0.5 + TZ / 24);

function getLunarMonth11(yy) {
  const off = jdFromDate(31, 12, yy) - 2415021;
  const k = INT(off / 29.530588853);
  let nm = getNewMoonDay(k);
  if (getSunLongitude(nm) >= 9) nm = getNewMoonDay(k - 1);
  return nm;
}

function getLeapMonthOffset(a11) {
  const k = INT((a11 - 2415021.076998695) / 29.530588853 + 0.5);
  let last, i = 1;
  let arc = getSunLongitude(getNewMoonDay(k + i));
  do { last = arc; i++; arc = getSunLongitude(getNewMoonDay(k + i)); } while (arc !== last && i < 14);
  return i - 1;
}

/** Dương lịch → âm lịch: { day, month, year, leap } */
export function solarToLunar(dd, mm, yy) {
  const dayNumber = jdFromDate(dd, mm, yy);
  const k = INT((dayNumber - 2415021.076998695) / 29.530588853);
  let monthStart = getNewMoonDay(k + 1);
  if (monthStart > dayNumber) monthStart = getNewMoonDay(k);
  let a11 = getLunarMonth11(yy), b11 = a11, lunarYear;
  if (a11 >= monthStart) { lunarYear = yy; a11 = getLunarMonth11(yy - 1); } else { lunarYear = yy + 1; b11 = getLunarMonth11(yy + 1); }
  const day = dayNumber - monthStart + 1;
  const diff = INT((monthStart - a11) / 29);
  let leap = false, month = diff + 11;
  if (b11 - a11 > 365) {
    const leapMonthDiff = getLeapMonthOffset(a11);
    if (diff >= leapMonthDiff) { month = diff + 10; if (diff === leapMonthDiff) leap = true; }
  }
  if (month > 12) month -= 12;
  if (month >= 11 && diff < 4) lunarYear -= 1;
  return { day, month, year: lunarYear, leap };
}

/** Âm lịch → dương lịch: [ngày, tháng, năm], hoặc null nếu tháng nhuận không có */
export function lunarToSolar(day, month, year, leap = false) {
  let a11, b11;
  if (month < 11) { a11 = getLunarMonth11(year - 1); b11 = getLunarMonth11(year); } else { a11 = getLunarMonth11(year); b11 = getLunarMonth11(year + 1); }
  const k = INT(0.5 + (a11 - 2415021.076998695) / 29.530588853);
  let off = month - 11;
  if (off < 0) off += 12;
  if (b11 - a11 > 365) {
    const leapOff = getLeapMonthOffset(a11);
    let leapMonth = leapOff - 2;
    if (leapMonth < 0) leapMonth += 12;
    if (leap && month !== leapMonth) return null;
    if (leap || off >= leapOff) off += 1;
  } else if (leap) return null;
  const monthStart = getNewMoonDay(k + off);
  return jdToDate(monthStart + day - 1);
}

/* ================= Can chi, ngũ hành ================= */
export const CAN = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
export const CHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
export const CON_GIAP = ['Chuột', 'Trâu', 'Hổ', 'Mèo', 'Rồng', 'Rắn', 'Ngựa', 'Dê', 'Khỉ', 'Gà', 'Chó', 'Lợn'];
const EMOJI = ['🐭', '🐮', '🐯', '🐱', '🐲', '🐍', '🐴', '🐐', '🐵', '🐔', '🐶', '🐷'];
const HANH = ['Kim', 'Mộc', 'Thủy', 'Hỏa', 'Thổ'];
const CAN_HANH = [1, 1, 3, 3, 4, 4, 0, 0, 2, 2];                 // Giáp Ất Mộc, Bính Đinh Hỏa…
const CHI_HANH = [2, 4, 1, 1, 4, 3, 3, 4, 0, 0, 4, 2];           // Tý Thủy, Sửu Thổ, Dần Mão Mộc…
const SINH = { 0: 2, 2: 1, 1: 3, 3: 4, 4: 0 };                    // Kim sinh Thủy, Thủy sinh Mộc…
const KHAC = { 0: 1, 1: 4, 4: 2, 2: 3, 3: 0 };                    // Kim khắc Mộc, Mộc khắc Thổ…
const HANH_MAU = ['trắng, bạc, xám', 'xanh lá', 'đen, xanh dương', 'đỏ, hồng, tím', 'vàng, nâu đất'];
const GIO = ['23h–1h', '1h–3h', '3h–5h', '5h–7h', '7h–9h', '9h–11h', '11h–13h', '13h–15h', '15h–17h', '17h–19h', '19h–21h', '21h–23h'];

const canChi = (can, chi) => `${CAN[can]} ${CHI[chi]}`;
const mod = (n, m) => ((n % m) + m) % m;
const motherOf = (h) => Number(Object.keys(SINH).find((k) => SINH[k] === h));

export const dayCanChi = (jd) => ({ can: mod(jd + 9, 10), chi: mod(jd + 1, 12) });
export const yearCanChi = (y) => ({ can: mod(y + 6, 10), chi: mod(y + 8, 12) });
export const monthCanChi = (m, y) => ({ can: mod(y * 12 + m + 3, 10), chi: mod(m + 1, 12) });
export const hourCanChi = (dayCan, hourChi) => ({ can: mod((dayCan % 5) * 2 + hourChi, 10), chi: hourChi });
export const hourChiOf = (h) => INT(((h + 1) % 24) / 2);

const NAP_AM = [
  'Hải Trung Kim', 'Lư Trung Hỏa', 'Đại Lâm Mộc', 'Lộ Bàng Thổ', 'Kiếm Phong Kim', 'Sơn Đầu Hỏa',
  'Giản Hạ Thủy', 'Thành Đầu Thổ', 'Bạch Lạp Kim', 'Dương Liễu Mộc', 'Tuyền Trung Thủy', 'Ốc Thượng Thổ',
  'Tích Lịch Hỏa', 'Tùng Bách Mộc', 'Trường Lưu Thủy', 'Sa Trung Kim', 'Sơn Hạ Hỏa', 'Bình Địa Mộc',
  'Bích Thượng Thổ', 'Kim Bạch Kim', 'Phú Đăng Hỏa', 'Thiên Hà Thủy', 'Đại Trạch Thổ', 'Thoa Xuyến Kim',
  'Tang Đố Mộc', 'Đại Khê Thủy', 'Sa Trung Thổ', 'Thiên Thượng Hỏa', 'Thạch Lựu Mộc', 'Đại Hải Thủy',
];
const NAP_AM_NGHIA = {
  'Hải Trung Kim': 'Vàng trong biển', 'Lư Trung Hỏa': 'Lửa trong lò', 'Đại Lâm Mộc': 'Gỗ rừng già', 'Lộ Bàng Thổ': 'Đất ven đường',
  'Kiếm Phong Kim': 'Vàng mũi kiếm', 'Sơn Đầu Hỏa': 'Lửa trên núi', 'Giản Hạ Thủy': 'Nước dưới khe', 'Thành Đầu Thổ': 'Đất trên thành',
  'Bạch Lạp Kim': 'Vàng chân đèn', 'Dương Liễu Mộc': 'Gỗ cây dương liễu', 'Tuyền Trung Thủy': 'Nước giữa dòng suối', 'Ốc Thượng Thổ': 'Đất mái nhà',
  'Tích Lịch Hỏa': 'Lửa sấm sét', 'Tùng Bách Mộc': 'Gỗ tùng bách', 'Trường Lưu Thủy': 'Nước chảy mạnh', 'Sa Trung Kim': 'Vàng trong cát',
  'Sơn Hạ Hỏa': 'Lửa dưới chân núi', 'Bình Địa Mộc': 'Gỗ đồng bằng', 'Bích Thượng Thổ': 'Đất tò vò', 'Kim Bạch Kim': 'Vàng pha bạc',
  'Phú Đăng Hỏa': 'Lửa ngọn đèn', 'Thiên Hà Thủy': 'Nước trên trời', 'Đại Trạch Thổ': 'Đất nền nhà', 'Thoa Xuyến Kim': 'Vàng trang sức',
  'Tang Đố Mộc': 'Gỗ cây dâu', 'Đại Khê Thủy': 'Nước khe lớn', 'Sa Trung Thổ': 'Đất pha cát', 'Thiên Thượng Hỏa': 'Lửa trên trời',
  'Thạch Lựu Mộc': 'Gỗ cây thạch lựu', 'Đại Hải Thủy': 'Nước biển lớn',
};
export function napAm(can, chi) {
  const idx60 = [...Array(60).keys()].find((i) => i % 10 === can && i % 12 === chi);
  const name = NAP_AM[INT(idx60 / 2)];
  return { name, nghia: NAP_AM_NGHIA[name], hanh: HANH.findIndex((h) => name.endsWith(h)) };
}

/* ----- Quan hệ giữa 2 địa chi ----- */
const LUC_HOP = [[0, 1], [2, 11], [3, 10], [4, 9], [5, 8], [6, 7]];
const TAM_HOP = [[8, 0, 4], [2, 6, 10], [5, 9, 1], [11, 3, 7]];
const HAI = [[0, 7], [1, 6], [2, 5], [3, 4], [8, 11], [9, 10]];
const HINH = [[0, 3], [2, 5], [5, 8], [2, 8], [1, 10], [10, 7], [1, 7]];
const PHA = [[0, 9], [6, 3], [8, 5], [2, 11], [4, 1], [10, 7]];
const pairIn = (list, a, b) => list.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
export const tamHopOf = (chi) => TAM_HOP.find((g) => g.includes(chi));

export function chiRelation(day, tuoi) {
  if (day === tuoi) return { key: 'trung', label: 'trùng tuổi', score: 0 };
  if (pairIn(LUC_HOP, day, tuoi)) return { key: 'luchop', label: 'Lục hợp', score: 1.4 };
  if (tamHopOf(day).includes(tuoi)) return { key: 'tamhop', label: 'Tam hợp', score: 1 };
  if (mod(day - tuoi, 12) === 6) return { key: 'xung', label: 'Lục xung', score: -1.4 };
  if (pairIn(HAI, day, tuoi)) return { key: 'hai', label: 'Tương hại', score: -0.9 };
  if (pairIn(HINH, day, tuoi)) return { key: 'hinh', label: 'Tương hình', score: -0.8 };
  if (pairIn(PHA, day, tuoi)) return { key: 'pha', label: 'Tương phá', score: -0.5 };
  return { key: 'binh', label: '', score: 0 };
}

/* ----- Giờ hoàng đạo theo chi của ngày ----- */
const HOANG_DAO = [
  [0, 1, 3, 6, 8, 9], [2, 3, 5, 8, 10, 11], [0, 1, 4, 5, 7, 10], [0, 2, 3, 6, 7, 9], [2, 4, 5, 8, 9, 11], [1, 4, 6, 7, 10, 11],
];
export const gioHoangDao = (dayChi) => HOANG_DAO[dayChi % 6];

/* ================= Số giả ngẫu nhiên cố định theo ngày ================= */
function seedOf(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function rng(str) {
  let a = seedOf(str);
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (r, arr) => arr[INT(r() * arr.length)];

/* ================= Vận trình hằng ngày ================= */
export const MUC = [
  { key: 'su-nghiep', label: 'Sự nghiệp' },
  { key: 'tai-loc', label: 'Tài lộc' },
  { key: 'suc-khoe', label: 'Sức khỏe' },
  { key: 'tinh-cam', label: 'Tình cảm' },
];
const LOI = {
  'su-nghiep': [
    ['Công việc dễ gặp trở ngại, nên làm chắc từng bước, tránh quyết định vội.', 'Hạn chế tranh luận với cấp trên, việc lớn nên để ngày khác.', 'Dễ bị chậm tiến độ, kiểm tra kỹ giấy tờ trước khi gửi đi.'],
    ['Công việc bình ổn, làm tốt phần việc của mình là đủ.', 'Không có biến động lớn, hợp để sắp xếp lại kế hoạch.', 'Mọi việc đi đúng hướng nhưng cần thêm kiên nhẫn.'],
    ['Công việc hanh thông, ý tưởng mới dễ được ủng hộ.', 'Thuận lợi để bàn việc, ký kết hoặc trình bày kế hoạch.', 'Có quý nhân giúp sức, cơ hội thể hiện năng lực.'],
  ],
  'tai-loc': [
    ['Chi tiêu dễ vượt dự tính, tránh cho vay mượn và đầu tư mạo hiểm.', 'Cẩn thận khi giao dịch tiền bạc, dễ hao tài vặt.', 'Không nên mua sắm theo cảm hứng hôm nay.'],
    ['Tài chính ổn định, thu chi cân bằng.', 'Tiền bạc không dư dả nhưng đủ dùng, nên tiết kiệm thêm.', 'Có khoản thu nhỏ, chi tiêu có kế hoạch là ổn.'],
    ['Tài lộc khởi sắc, có thể có khoản thu ngoài dự kiến.', 'Làm ăn có lời, hợp để chốt các giao dịch đã chuẩn bị kỹ.', 'Tiền vào đều tay, chuyện tiền nong thuận lợi.'],
  ],
  'suc-khoe': [
    ['Dễ mệt mỏi, căng thẳng; nên nghỉ ngơi sớm và ăn uống điều độ.', 'Chú ý đường tiêu hoá và giấc ngủ, tránh thức khuya.', 'Đi lại cẩn thận, không nên làm việc quá sức.'],
    ['Sức khỏe bình thường, giữ thói quen vận động nhẹ.', 'Thể trạng ổn, nên uống đủ nước và thư giãn mắt.', 'Không có gì đáng lo, chỉ cần ngủ đủ giấc.'],
    ['Tinh thần sảng khoái, năng lượng dồi dào.', 'Sức khỏe tốt, hợp để tập luyện hoặc vận động ngoài trời.', 'Cơ thể khỏe khoắn, tâm trạng vui vẻ cả ngày.'],
  ],
  'tinh-cam': [
    ['Dễ có hiểu lầm nhỏ, nên nhường nhịn và nói chuyện nhẹ nhàng.', 'Tránh nhắc chuyện cũ, giữ bình tĩnh khi bất đồng.', 'Cảm xúc thất thường, nên dành thời gian lắng nghe người thân.'],
    ['Tình cảm êm đềm, không có biến động.', 'Quan hệ gia đình hoà thuận, nên quan tâm nhau nhiều hơn.', 'Mối quan hệ ổn định, một lời hỏi thăm sẽ làm người kia vui.'],
    ['Tình cảm ngọt ngào, dễ nhận được sự quan tâm.', 'Người độc thân có cơ hội gặp người hợp ý.', 'Gia đình đầm ấm, hợp để hẹn hò hay sum họp.'],
  ],
};
const TOM_TAT = [
  [4.3, 'Vận trình rất tốt'], [3.6, 'Vận trình hanh thông'], [2.9, 'Vận trình khá ổn định'],
  [2.2, 'Vận trình có chút trắc trở'], [-Infinity, 'Vận trình kém, nên thận trọng'],
];

export function ymdOf(date) { return [date.getDate(), date.getMonth() + 1, date.getFullYear()]; }
export const fmtDate = ([d, m, y]) => `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;

/** Thông tin chung của 1 ngày dương lịch */
export function dayInfo(d, m, y) {
  const jd = jdFromDate(d, m, y);
  const lunar = solarToLunar(d, m, y);
  const ngay = dayCanChi(jd);
  return {
    jd, solar: [d, m, y], lunar, ngay,
    thang: monthCanChi(lunar.month, lunar.year),
    nam: yearCanChi(lunar.year),
    hoangDao: gioHoangDao(ngay.chi),
  };
}

/** Vận trình của tuổi (chi) trong ngày dương lịch d/m/y */
export function dailyFortune(chi, d, m, y) {
  const info = dayInfo(d, m, y);
  const rel = chiRelation(info.ngay.chi, chi);
  const canH = CAN_HANH[info.ngay.can], tuoiH = CHI_HANH[chi];
  let hanhScore = 0, hanhNote = '';
  if (SINH[canH] === tuoiH) { hanhScore = 0.5; hanhNote = `can ngày (${HANH[canH]}) sinh bản mệnh (${HANH[tuoiH]})`; }
  else if (KHAC[canH] === tuoiH) { hanhScore = -0.5; hanhNote = `can ngày (${HANH[canH]}) khắc bản mệnh (${HANH[tuoiH]})`; }
  const r = rng(`tuvi:${fmtDate([d, m, y])}:${chi}`);
  const base = 3 + rel.score + hanhScore;
  const stars = {};
  for (const { key } of MUC) stars[key] = Math.max(1, Math.min(5, Math.round(base + (r() * 2.2 - 1.1))));
  const avg = MUC.reduce((s, { key }) => s + stars[key], 0) / MUC.length;
  const summary = TOM_TAT.find(([min]) => avg >= min)[1];
  const advice = {};
  for (const { key } of MUC) advice[key] = pick(r, LOI[key][stars[key] <= 2 ? 0 : stars[key] === 3 ? 1 : 2]);
  const nums = new Set();
  while (nums.size < 3) nums.add(1 + INT(r() * 99));
  const mauHanh = r() < 0.5 ? tuoiH : motherOf(tuoiH);
  // Giờ tốt cho tuổi: giờ hoàng đạo của ngày, bỏ giờ xung với tuổi
  const gioTot = info.hoangDao.filter((h) => mod(h - chi, 12) !== 6);
  const why = [rel.label && `Ngày ${CHI[info.ngay.chi]} ${rel.key === 'trung' ? 'trùng tuổi' : `${rel.label.toLowerCase()} với tuổi ${CHI[chi]}`}`, hanhNote].filter(Boolean).join('; ');
  return {
    chi, name: CHI[chi], animal: CON_GIAP[chi], emoji: EMOJI[chi], info, rel, stars, avg, summary, advice,
    lucky: [...nums].sort((a, b) => a - b), color: HANH_MAU[mauHanh], gioTot, why,
  };
}

/* ================= Tử vi theo ngày giờ sinh ================= */
const CUNG = { 1: ['Khảm', 2, 'Đông'], 2: ['Khôn', 4, 'Tây'], 3: ['Chấn', 1, 'Đông'], 4: ['Tốn', 1, 'Đông'], 6: ['Càn', 0, 'Tây'], 7: ['Đoài', 0, 'Tây'], 8: ['Cấn', 4, 'Tây'], 9: ['Ly', 3, 'Đông'] };
const SINH_KHI = { Khảm: 'Đông Nam', Ly: 'Đông', Chấn: 'Nam', Tốn: 'Bắc', Càn: 'Tây', Đoài: 'Tây Bắc', Cấn: 'Tây Nam', Khôn: 'Đông Bắc' };
const HUONG_TU_MENH = { Đông: 'Đông, Đông Nam, Nam, Bắc', Tây: 'Tây, Tây Bắc, Tây Nam, Đông Bắc' };
export function cungPhi(lunarYear, male) {
  const r = lunarYear % 9;
  let n = male ? mod(11 - r, 9) : mod(r + 4, 9);
  if (n === 0) n = 9;
  if (n === 5) n = male ? 2 : 8;
  const [name, hanh, nhom] = CUNG[n];
  return { name, hanh: HANH[hanh], nhom: `${nhom} tứ mệnh`, huongTot: HUONG_TU_MENH[nhom], sinhKhi: SINH_KHI[name] };
}

const SAO = {
  'La Hầu': ['xấu', 'Dễ gặp chuyện thị phi, kiện tụng, tai nạn; nam giới cần đặc biệt cẩn trọng.'],
  'Thổ Tú': ['trung bình', 'Dễ gặp tiểu nhân, chuyện nhà không yên; nên hạn chế đi xa.'],
  'Thủy Diệu': ['tốt', 'Phúc lộc tinh, tài lộc khá; nên cẩn thận khi đi sông nước, nữ giới kỵ hơn.'],
  'Thái Bạch': ['xấu', 'Dễ hao tài tốn của, nên làm ăn thận trọng và giữ sức khỏe.'],
  'Thái Dương': ['tốt', 'Nhiều may mắn, công việc thăng tiến, nam giới càng tốt.'],
  'Vân Hán': ['trung bình', 'Dễ nóng nảy, gặp chuyện giấy tờ, kiện cáo; nên nhẫn nại.'],
  'Kế Đô': ['xấu', 'Hay gặp chuyện buồn phiền, thị phi; nữ giới cần cẩn trọng hơn.'],
  'Thái Âm': ['tốt', 'Mọi việc như ý, tiền tài khá, nữ giới càng tốt (kỵ tháng 9 âm).'],
  'Mộc Đức': ['tốt', 'Gặp nhiều điều lành, gia đạo êm ấm, công việc thuận lợi.'],
};
const SAO_NAM = ['Mộc Đức', 'La Hầu', 'Thổ Tú', 'Thủy Diệu', 'Thái Bạch', 'Thái Dương', 'Vân Hán', 'Kế Đô', 'Thái Âm'];
const SAO_NU = ['Thủy Diệu', 'Kế Đô', 'Vân Hán', 'Mộc Đức', 'Thái Âm', 'Thổ Tú', 'La Hầu', 'Thái Dương', 'Thái Bạch'];
export function saoChieuMenh(tuoiMu, male) {
  const name = (male ? SAO_NAM : SAO_NU)[tuoiMu % 9];
  return { name, tot: SAO[name][0], loi: SAO[name][1] };
}
const TAM_TAI = { 8: [2, 3, 4], 2: [8, 9, 10], 5: [11, 0, 1], 11: [5, 6, 7] };
export const tamTaiYears = (chi) => TAM_TAI[tamHopOf(chi)[0]];

/**
 * Lá số cơ bản.
 * p: { calendar: 'duong'|'am', d, m, y, leap, hourChi (0..11 hoặc -1 nếu không rõ), male }
 * today: [d, m, y]
 */
export function personalReading(p, today) {
  let solar;
  if (p.calendar === 'am') { solar = lunarToSolar(p.d, p.m, p.y, !!p.leap); if (!solar) return { error: `Năm ${p.y} không có tháng ${p.m} nhuận âm lịch.` }; }
  else solar = [p.d, p.m, p.y];
  const dt = new Date(solar[2], solar[1] - 1, solar[0]);
  if (dt.getDate() !== solar[0] || dt.getMonth() !== solar[1] - 1) return { error: 'Ngày sinh không hợp lệ.' };
  const birth = dayInfo(...solar);
  if (p.calendar === 'am' && (birth.lunar.day !== p.d || birth.lunar.month !== p.m)) return { error: `Tháng ${p.m} âm lịch năm ${p.y} không có ngày ${p.d}.` };
  const now = dayInfo(...today);
  const tuoi = birth.nam.chi;
  const menh = napAm(birth.nam.can, birth.nam.chi);
  const tuoiMu = now.lunar.year - birth.lunar.year + 1;
  const gio = p.hourChi >= 0 ? hourCanChi(birth.ngay.can, p.hourChi) : null;
  const hop = [...new Set([...tamHopOf(tuoi), LUC_HOP.find((x) => x.includes(tuoi)).find((c) => c !== tuoi)])].filter((c) => c !== tuoi);
  const ky = [mod(tuoi + 6, 12), ...HAI.filter((x) => x.includes(tuoi)).map((x) => x.find((c) => c !== tuoi)), ...HINH.filter((x) => x.includes(tuoi)).map((x) => x.find((c) => c !== tuoi))];
  const tamTai = tamTaiYears(tuoi);
  return {
    solar, lunar: birth.lunar, birth, tuoi, animal: CON_GIAP[tuoi], emoji: EMOJI[tuoi],
    namCanChi: canChi(birth.nam.can, birth.nam.chi),
    thangCanChi: canChi(birth.thang.can, birth.thang.chi),
    ngayCanChi: canChi(birth.ngay.can, birth.ngay.chi),
    gioCanChi: gio ? `${canChi(gio.can, gio.chi)} (${GIO[gio.chi]})` : null,
    menh, menhMau: HANH_MAU[menh.hanh], menhMauSinh: HANH_MAU[motherOf(menh.hanh)],
    menhKy: HANH_MAU[Number(Object.keys(KHAC).find((k) => KHAC[k] === menh.hanh))],
    menhSinh: HANH[motherOf(menh.hanh)], menhKhac: HANH[Number(Object.keys(KHAC).find((k) => KHAC[k] === menh.hanh))],
    hanhName: HANH[menh.hanh],
    cung: cungPhi(birth.lunar.year, p.male),
    namNay: { year: now.lunar.year, canChi: canChi(now.nam.can, now.nam.chi), tuoiMu },
    sao: tuoiMu > 0 ? saoChieuMenh(tuoiMu, p.male) : null,
    tamTai: tamTai.map((c) => CHI[c]), tamTaiNow: tamTai.includes(now.nam.chi),
    hop: [...new Set(hop)].map((c) => CHI[c]), ky: [...new Set(ky)].map((c) => CHI[c]),
    today: dailyFortune(tuoi, ...today),
  };
}

/* ================= Giao diện ================= */
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const starsHtml = (n) => `<span class="tv-stars" aria-label="${n} trên 5 sao">${'<i class="on">★</i>'.repeat(n)}${'<i>★</i>'.repeat(5 - n)}</span>`;
const lunarText = (l) => `${l.day}/${l.month}${l.leap ? ' (nhuận)' : ''} năm ${canChi(yearCanChi(l.year).can, yearCanChi(l.year).chi)}`;
const K_PROFILE = 'tuvi.profile';
const WEEKDAY = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

function cardHtml(f, big = false) {
  const rows = MUC.map(({ key, label }) => `<div class="tv-row"><span>${label}</span>${starsHtml(f.stars[key])}</div>${big ? `<p class="tv-advice">${esc(f.advice[key])}</p>` : ''}`).join('');
  return `<div class="tv-medal" aria-hidden="true">${f.emoji}</div>
    <h3>Tuổi ${f.name}</h3>
    <p class="tv-sum">${f.summary}</p>
    <div class="tv-rows">${rows}</div>
    <p class="tv-lucky">Con số may mắn: <b>${f.lucky.join(', ')}</b></p>
    ${big ? `<p class="tv-extra">Màu hợp: <b>${f.color}</b><br>Giờ tốt: <b>${f.gioTot.map((h) => `${CHI[h]} (${GIO[h]})`).join(', ')}</b>${f.why ? `<br><span class="tv-why">${esc(f.why)}.</span>` : ''}</p>` : ''}`;
}

/* ----- Vẽ thẻ thành ảnh (để lưu/chia sẻ) ----- */
export function drawCardImage(f) {
  const W = 1080, H = 1350;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  const bg = g.createRadialGradient(W / 2, H * 0.35, 80, W / 2, H * 0.5, H * 0.8);
  bg.addColorStop(0, '#8e1a1f'); bg.addColorStop(1, '#330508');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const gold = '#f4cf72';
  g.strokeStyle = 'rgba(244,207,114,.55)'; g.lineWidth = 4; g.strokeRect(36, 36, W - 72, H - 72);
  g.strokeStyle = 'rgba(244,207,114,.25)'; g.lineWidth = 2; g.strokeRect(52, 52, W - 104, H - 104);
  // Huy hiệu con giáp
  g.beginPath(); g.arc(W / 2, 250, 150, 0, PI * 2); g.fillStyle = 'rgba(0,0,0,.25)'; g.fill();
  g.lineWidth = 6; g.strokeStyle = gold; g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
  g.font = '170px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; g.fillText(f.emoji, W / 2, 262);
  g.textBaseline = 'alphabetic';
  g.fillStyle = gold; g.font = '800 96px -apple-system,"Segoe UI",Roboto,Arial,sans-serif'; g.fillText(`TUỔI ${f.name.toUpperCase()}`, W / 2, 530);
  g.font = '600 54px -apple-system,"Segoe UI",Roboto,Arial,sans-serif'; g.fillStyle = '#fff3d6';
  g.fillText(`NGÀY ${fmtDate(f.info.solar)}`, W / 2, 620);
  g.font = '500 36px -apple-system,"Segoe UI",Roboto,Arial,sans-serif'; g.fillStyle = 'rgba(255,243,214,.75)';
  g.fillText(`Âm lịch ${lunarText(f.info.lunar)}`, W / 2, 672);
  g.fillStyle = gold; g.font = '700 54px -apple-system,"Segoe UI",Roboto,Arial,sans-serif'; g.fillText(f.summary.toUpperCase(), W / 2, 765);
  MUC.forEach(({ key, label }, i) => {
    const y = 870 + i * 90;
    g.textAlign = 'left'; g.fillStyle = '#fff3d6'; g.font = '700 46px -apple-system,"Segoe UI",Roboto,Arial,sans-serif';
    g.fillText(`${label.toUpperCase()}:`, 190, y);
    g.font = '64px sans-serif';
    for (let s = 0; s < 5; s++) { g.fillStyle = s < f.stars[key] ? '#ffd84a' : 'rgba(255,216,74,.22)'; g.fillText('★', 560 + s * 72, y + 6); }
  });
  g.textAlign = 'center'; g.fillStyle = gold; g.font = '700 46px -apple-system,"Segoe UI",Roboto,Arial,sans-serif';
  g.fillText(`CON SỐ MAY MẮN: ${f.lucky.join(', ')}`, W / 2, 1225);
  g.fillStyle = 'rgba(255,243,214,.55)'; g.font = '500 28px -apple-system,"Segoe UI",Roboto,Arial,sans-serif';
  g.fillText('Tree Ebook · Tử vi hằng ngày · mang tính tham khảo', W / 2, 1278);
  return c;
}

/* ----- Bài đăng hằng ngày (Facebook): chữ + ảnh tổng hợp 12 con giáp ----- */
const STAR_TXT = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);
export function dailyPostText(d, m, y, link = 'https://app.dvt-treebook.com/tu-vi/') {
  const info = dayInfo(d, m, y);
  const lines = [
    `🔮 TỬ VI 12 CON GIÁP NGÀY ${fmtDate([d, m, y])}`,
    `Âm lịch ${lunarText(info.lunar)} · ngày ${canChi(info.ngay.can, info.ngay.chi)}`,
    `Giờ hoàng đạo: ${info.hoangDao.map((h) => `${CHI[h]} (${GIO[h]})`).join(', ')}`,
    '',
  ];
  for (let chi = 0; chi < 12; chi++) {
    const f = dailyFortune(chi, d, m, y);
    const tt = f.summary.replace(/^Vận trình /, '');
    lines.push(`${f.emoji} Tuổi ${f.name}: ${tt[0].toUpperCase()}${tt.slice(1)}`);
    lines.push(`Sự nghiệp ${STAR_TXT(f.stars['su-nghiep'])} · Tài lộc ${STAR_TXT(f.stars['tai-loc'])}`);
    lines.push(`Sức khỏe ${STAR_TXT(f.stars['suc-khoe'])} · Tình cảm ${STAR_TXT(f.stars['tinh-cam'])}`);
    lines.push(`Con số may mắn: ${f.lucky.join(', ')}`, '');
  }
  lines.push(`👉 Xem lời khuyên chi tiết từng tuổi và tử vi theo ngày giờ sinh (mệnh, cung, sao chiếu mệnh năm nay) trong mục Tử vi của Tree Ebook: ${link}`);
  lines.push('', 'Nội dung mang tính tham khảo, giải trí.', '#tuvi #tuvihangngay #12congiap #TreeEbook');
  return lines.join('\n');
}

/** Ảnh 1080×1350: 12 con giáp trong 1 ngày (chạy trong trình duyệt) */
export function drawDailyGridImage(d, m, y) {
  const W = 1080, H = 1350, F = '-apple-system,"Segoe UI",Roboto,Arial,sans-serif';
  const EF = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  const bg = g.createRadialGradient(W / 2, H * 0.3, 80, W / 2, H * 0.5, H * 0.85);
  bg.addColorStop(0, '#8e1a1f'); bg.addColorStop(1, '#330508');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const gold = '#f4cf72', cream = '#fff3d6';
  g.strokeStyle = 'rgba(244,207,114,.55)'; g.lineWidth = 4; g.strokeRect(24, 24, W - 48, H - 48);
  const info = dayInfo(d, m, y);
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.fillStyle = gold; g.font = `800 60px ${F}`; g.fillText('TỬ VI 12 CON GIÁP', W / 2, 100);
  g.fillStyle = cream; g.font = `700 40px ${F}`; g.fillText(`NGÀY ${fmtDate([d, m, y])}`, W / 2, 152);
  g.fillStyle = 'rgba(255,243,214,.75)'; g.font = `500 28px ${F}`;
  g.fillText(`Âm lịch ${lunarText(info.lunar)} · ngày ${canChi(info.ngay.can, info.ngay.chi)}`, W / 2, 194);
  const cols = 3, cw = 324, ch = 248, gx = 18, gy = 12, x0 = (W - cols * cw - (cols - 1) * gx) / 2, y0 = 216;
  const short = ['Sự nghiệp', 'Tài lộc', 'Sức khỏe', 'Tình cảm'];
  for (let chi = 0; chi < 12; chi++) {
    const f = dailyFortune(chi, d, m, y);
    const x = x0 + (chi % cols) * (cw + gx), yy = y0 + INT(chi / cols) * (ch + gy);
    g.fillStyle = 'rgba(0,0,0,.22)'; g.strokeStyle = 'rgba(244,207,114,.45)'; g.lineWidth = 2;
    g.beginPath(); g.roundRect(x, yy, cw, ch, 18); g.fill(); g.stroke();
    g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
    g.font = `46px ${EF}`; g.fillText(f.emoji, x + 16, yy + 40);
    g.fillStyle = gold; g.font = `800 34px ${F}`; g.fillText(`TUỔI ${f.name.toUpperCase()}`, x + 76, yy + 30);
    g.fillStyle = cream; g.font = `600 19px ${F}`; g.fillText(f.summary.replace(/^Vận trình /, '').toUpperCase(), x + 76, yy + 62);
    MUC.forEach(({ key }, i) => {
      const ry = yy + 100 + i * 33;
      g.fillStyle = cream; g.font = `600 21px ${F}`; g.fillText(short[i], x + 18, ry);
      g.font = `26px ${F}`;
      for (let s = 0; s < 5; s++) { g.fillStyle = s < f.stars[key] ? '#ffd84a' : 'rgba(255,216,74,.22)'; g.fillText('★', x + 150 + s * 32, ry); }
    });
    g.fillStyle = gold; g.font = `700 21px ${F}`; g.fillText(`Số may mắn: ${f.lucky.join(', ')}`, x + 18, yy + ch - 22);
  }
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.fillStyle = 'rgba(255,243,214,.6)'; g.font = `500 24px ${F}`;
  g.fillText('Xem chi tiết: app.dvt-treebook.com/tu-vi · mang tính tham khảo', W / 2, H - 46);
  return c;
}

/**
 * Gắn mục Tử vi vào phần tử root.
 * opts: { toast(msg), track(name) }
 */
export function initTuVi(root, opts = {}) {
  const say = opts.toast || (() => {});
  const track = opts.track || (() => {});
  let offset = 0;           // số ngày so với hôm nay đang xem
  let shownKey = '';        // ngày đang hiện (để tự đổi khi sang ngày mới)
  let openChi = null;       // thẻ đang mở rộng
  let mode = 'ngay';        // 'ngay' | 'ca-nhan'

  root.innerHTML = `
    <div class="tv-tabs" role="tablist">
      <button type="button" role="tab" data-mode="ngay" class="on">12 con giáp hôm nay</button>
      <button type="button" role="tab" data-mode="ca-nhan">Tử vi theo ngày sinh</button>
    </div>
    <a class="tv-sodep" href="tu-vi/" id="tvSoDep">
      <span class="tv-sodep-icon" aria-hidden="true">🔢</span>
      <span><b>Lá số, xông đất, số đẹp</b><small>Lập lá số tử vi có luận giải, chọn tuổi xông đất Tết, chấm điểm số điện thoại, biển số xe</small></span>
      <span class="tv-sodep-go" aria-hidden="true">›</span>
    </a>
    <div class="tv-pane" data-mode="ngay">
      <div class="tv-daybar">
        <button type="button" class="icon" data-step="-1" aria-label="Ngày trước">‹</button>
        <div class="tv-day"><b id="tvDate"></b><span id="tvLunar"></span></div>
        <button type="button" class="icon" data-step="1" aria-label="Ngày sau">›</button>
      </div>
      <p class="tv-today-info" id="tvDayInfo"></p>
      <div class="tv-grid" id="tvGrid"></div>
      <p class="tv-note">Vận trình tính theo quan hệ can chi của ngày với từng tuổi, tự đổi khi sang ngày mới. Nội dung mang tính tham khảo, giải trí.</p>
    </div>
    <div class="tv-pane" data-mode="ca-nhan" hidden>
      <form class="tv-form" id="tvForm">
        <label class="tv-f wide">Họ tên (không bắt buộc)<input name="hoten" maxlength="60" autocomplete="name"></label>
        <div class="tv-f wide tv-seg" role="radiogroup" aria-label="Giới tính">
          <label><input type="radio" name="sex" value="nam" checked><span>Nam</span></label>
          <label><input type="radio" name="sex" value="nu"><span>Nữ</span></label>
        </div>
        <div class="tv-f wide tv-seg" role="radiogroup" aria-label="Loại lịch">
          <label><input type="radio" name="cal" value="duong" checked><span>Dương lịch</span></label>
          <label><input type="radio" name="cal" value="am"><span>Âm lịch</span></label>
        </div>
        <label class="tv-f">Ngày<select name="d"></select></label>
        <label class="tv-f">Tháng<select name="m"></select></label>
        <label class="tv-f">Năm<select name="y"></select></label>
        <label class="tv-f tv-leap" hidden><input type="checkbox" name="leap"> Tháng nhuận</label>
        <label class="tv-f wide">Giờ sinh<select name="h"></select></label>
        <button class="btn primary wide" type="submit">Xem tử vi</button>
        <p class="tv-note wide">Thông tin chỉ lưu trên máy này để lần sau mở lại xem ngay.</p>
      </form>
      <div id="tvResult"></div>
    </div>`;
  const q = (sel) => root.querySelector(sel);
  const form = q('#tvForm');

  // Ô chọn ngày/tháng/năm/giờ
  const opt = (v, t) => `<option value="${v}">${t}</option>`;
  form.d.innerHTML = [...Array(31)].map((_, i) => opt(i + 1, i + 1)).join('');
  form.m.innerHTML = [...Array(12)].map((_, i) => opt(i + 1, `Tháng ${i + 1}`)).join('');
  const thisYear = new Date().getFullYear();
  form.y.innerHTML = [...Array(thisYear - 1900 + 1)].map((_, i) => thisYear - i).map((y) => opt(y, y)).join('');
  form.h.innerHTML = opt(-1, 'Không rõ') + CHI.map((c, i) => opt(i, `Giờ ${c} (${GIO[i]})`)).join('');
  form.y.value = 1990;

  const todayParts = () => {
    const t = new Date();
    t.setDate(t.getDate() + offset);
    return { parts: ymdOf(t), weekday: WEEKDAY[t.getDay()] };
  };

  function renderDaily() {
    const { parts, weekday } = todayParts();
    shownKey = `${fmtDate(ymdOf(new Date()))}|${offset}`;
    const info = dayInfo(...parts);
    q('#tvDate').textContent = `${offset === 0 ? 'Hôm nay, ' : ''}${weekday} ${fmtDate(parts)}`;
    q('#tvLunar').textContent = `Âm lịch ${lunarText(info.lunar)}`;
    q('#tvDayInfo').innerHTML = `Ngày <b>${canChi(info.ngay.can, info.ngay.chi)}</b> · tháng ${canChi(info.thang.can, info.thang.chi)} · năm ${canChi(info.nam.can, info.nam.chi)}<br>Giờ hoàng đạo: ${info.hoangDao.map((h) => `${CHI[h]} (${GIO[h]})`).join(', ')}`;
    const grid = q('#tvGrid');
    grid.innerHTML = '';
    for (let chi = 0; chi < 12; chi++) {
      const f = dailyFortune(chi, ...parts);
      const el = document.createElement('article');
      el.className = `tv-card${openChi === chi ? ' open' : ''}`;
      el.dataset.chi = chi;
      el.innerHTML = `${cardHtml(f, openChi === chi)}${openChi === chi ? '<button type="button" class="btn small tv-save">Lưu ảnh để chia sẻ</button>' : ''}`;
      el.onclick = (e) => {
        if (e.target.closest('.tv-save')) { saveImage(f); return; }
        openChi = openChi === chi ? null : chi;
        renderDaily();
        if (openChi === chi) root.querySelector(`.tv-card[data-chi="${chi}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      };
      grid.appendChild(el);
    }
  }

  async function saveImage(f) {
    const canvas = drawCardImage(f);
    const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
    const name = `tu-vi-tuoi-${f.animal.toLowerCase()}-${fmtDate(f.info.solar).replace(/\//g, '-')}.png`;
    const file = new File([blob], name, { type: 'image/png' });
    track('tu-vi/luu-anh');
    try {
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: `Tử vi tuổi ${f.name}` }); return; }
    } catch (e) { if (e?.name === 'AbortError') return; }
    const url = URL.createObjectURL(file);
    if (window.Capacitor) {
      // App Android (WebView) không tải tệp blob về được → hiện ảnh to để chụp màn hình lưu lại
      const ov = document.createElement('div');
      ov.className = 'tv-overlay';
      ov.innerHTML = `<img alt="Ảnh tử vi tuổi ${f.name}" src="${url}"><p>Chụp màn hình để lưu ảnh · chạm để đóng</p>`;
      ov.onclick = () => { ov.remove(); URL.revokeObjectURL(url); };
      document.body.appendChild(ov);
      return;
    }
    const a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 30000);
    say(`Đã lưu ảnh “${name}”`);
  }

  function renderPersonal(p, scroll = true) {
    const box = q('#tvResult');
    const r = personalReading(p, ymdOf(new Date()));
    if (r.error) { box.innerHTML = `<p class="tv-err">${esc(r.error)}</p>`; return; }
    const t = r.today;
    const sao = r.sao ? `<b>${r.sao.name}</b> (${r.sao.tot}) — ${esc(r.sao.loi)}` : '—';
    box.innerHTML = `
      <article class="tv-card big tv-person">
        <div class="tv-medal" aria-hidden="true">${r.emoji}</div>
        <h3>${p.name ? esc(p.name) : `Tuổi ${r.namCanChi}`}</h3>
        <p class="tv-sum">${p.male ? 'Nam' : 'Nữ'} · tuổi ${r.namCanChi} (${r.animal}) · mệnh ${r.hanhName}</p>
      </article>
      <section class="tv-sec">
        <h4>Ngày giờ sinh</h4>
        <dl>
          <dt>Dương lịch</dt><dd>${fmtDate(r.solar)}</dd>
          <dt>Âm lịch</dt><dd>${lunarText(r.lunar)}</dd>
          <dt>Năm</dt><dd>${r.namCanChi}</dd>
          <dt>Tháng</dt><dd>${r.thangCanChi}</dd>
          <dt>Ngày</dt><dd>${r.ngayCanChi}</dd>
          <dt>Giờ</dt><dd>${r.gioCanChi || 'Không rõ'}</dd>
        </dl>
      </section>
      <section class="tv-sec">
        <h4>Bản mệnh</h4>
        <dl>
          <dt>Mệnh</dt><dd><b>${r.menh.name}</b> (${r.menh.nghia}) — hành ${r.hanhName}</dd>
          <dt>Tương sinh</dt><dd>${r.menhSinh} sinh ${r.hanhName}</dd>
          <dt>Tương khắc</dt><dd>${r.menhKhac} khắc ${r.hanhName}</dd>
          <dt>Màu hợp</dt><dd>${r.menhMau}; ${r.menhMauSinh}</dd>
          <dt>Màu kỵ</dt><dd>${r.menhKy}</dd>
          <dt>Cung mệnh</dt><dd><b>${r.cung.name}</b> (${r.cung.hanh}) · ${r.cung.nhom}</dd>
          <dt>Hướng tốt</dt><dd>${r.cung.huongTot} (Sinh khí: ${r.cung.sinhKhi})</dd>
          <dt>Tuổi hợp</dt><dd>${r.hop.join(', ')}</dd>
          <dt>Tuổi kỵ</dt><dd>${r.ky.join(', ')}</dd>
        </dl>
      </section>
      <section class="tv-sec">
        <h4>Năm ${r.namNay.canChi} (${r.namNay.year})</h4>
        <dl>
          <dt>Tuổi mụ</dt><dd>${r.namNay.tuoiMu}</dd>
          <dt>Sao chiếu mệnh</dt><dd>${sao}</dd>
          <dt>Tam tai</dt><dd>${r.tamTaiNow ? '<b>Đang gặp hạn Tam tai</b> năm nay' : 'Năm nay không phạm'} (các năm ${r.tamTai.join(', ')})</dd>
        </dl>
      </section>
      <section class="tv-sec">
        <h4>Vận trình hôm nay ${fmtDate(t.info.solar)}</h4>
        <div class="tv-card big inline">${cardHtml(t, true)}</div>
      </section>`;
    if (scroll) box.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }

  const readForm = () => ({
    name: form.hoten.value.trim(), male: form.sex.value === 'nam', calendar: form.cal.value,
    d: +form.d.value, m: +form.m.value, y: +form.y.value, leap: form.leap.checked, hourChi: +form.h.value,
  });
  for (const r of form.querySelectorAll('input[name="cal"]')) r.onchange = () => { q('.tv-leap').hidden = form.cal.value !== 'am'; };
  form.onsubmit = (e) => {
    e.preventDefault();
    const p = readForm();
    try { localStorage.setItem(K_PROFILE, JSON.stringify(p)); } catch { /* bỏ qua */ }
    track('tu-vi/ca-nhan');
    renderPersonal(p);
  };
  // Mở lại: điền thông tin đã lưu
  try {
    const p = JSON.parse(localStorage.getItem(K_PROFILE) || 'null');
    if (p) {
      form.hoten.value = p.name || '';
      form.querySelector(`input[name="sex"][value="${p.male ? 'nam' : 'nu'}"]`).checked = true;
      form.querySelector(`input[name="cal"][value="${p.calendar === 'am' ? 'am' : 'duong'}"]`).checked = true;
      form.d.value = p.d; form.m.value = p.m; form.y.value = p.y; form.leap.checked = !!p.leap; form.h.value = p.hourChi;
      q('.tv-leap').hidden = p.calendar !== 'am';
    }
  } catch { /* bỏ qua */ }

  const setMode = (m) => {
    mode = m;
    for (const b of root.querySelectorAll('.tv-tabs [data-mode]')) { b.classList.toggle('on', b.dataset.mode === m); b.setAttribute('aria-selected', b.dataset.mode === m); }
    for (const p of root.querySelectorAll('.tv-pane')) p.hidden = p.dataset.mode !== m;
    if (m === 'ca-nhan' && !q('#tvResult').innerHTML) {
      try { const p = JSON.parse(localStorage.getItem(K_PROFILE) || 'null'); if (p) renderPersonal(p, false); } catch { /* bỏ qua */ }
    }
  };
  for (const b of root.querySelectorAll('.tv-tabs [data-mode]')) b.onclick = () => setMode(b.dataset.mode);
  for (const b of root.querySelectorAll('.tv-daybar [data-step]')) b.onclick = () => { offset += Number(b.dataset.step); openChi = null; renderDaily(); };

  // Sang ngày mới (app mở qua nửa đêm hoặc thức dậy sau khi ngủ) → tự đổi
  const refreshIfNewDay = () => {
    if (root.hidden || root.offsetParent === null) return;
    if (shownKey !== `${fmtDate(ymdOf(new Date()))}|${offset}`) {
      renderDaily();
      if (mode === 'ca-nhan' && q('#tvResult').innerHTML) renderPersonal(readForm(), false);
    }
  };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refreshIfNewDay(); });
  setInterval(refreshIfNewDay, 60000);

  renderDaily();
  return {
    show() { if (shownKey !== `${fmtDate(ymdOf(new Date()))}|${offset}`) renderDaily(); track('tu-vi/mo'); },
  };
}
