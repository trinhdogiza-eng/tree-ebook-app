// Xông đất đầu năm: chọn tuổi người xông đất hợp với gia chủ và hợp với năm mới.
// Dùng chung lịch âm, can chi, nạp âm, giờ hoàng đạo với mục Tử vi trong app (js/tu-vi.js).
import {
  CAN, CHI, CON_GIAP, yearCanChi, dayCanChi, napAm, chiRelation, tamTaiYears, gioHoangDao,
  lunarToSolar, jdFromDate,
} from '../js/tu-vi.js';

const HANH = ['Kim', 'Mộc', 'Thủy', 'Hỏa', 'Thổ']; // cùng thứ tự với js/tu-vi.js
const SINH = { 0: 2, 2: 1, 1: 3, 3: 4, 4: 0 };    // Kim sinh Thủy, Thủy sinh Mộc, Mộc sinh Hỏa, Hỏa sinh Thổ, Thổ sinh Kim
const KHAC = { 0: 1, 1: 4, 4: 2, 2: 3, 3: 0 };    // Kim khắc Mộc, Mộc khắc Thổ, Thổ khắc Thủy, Thủy khắc Hỏa, Hỏa khắc Kim
const GIO = ['23h–1h', '1h–3h', '3h–5h', '5h–7h', '7h–9h', '9h–11h', '11h–13h', '13h–15h', '15h–17h', '17h–19h', '19h–21h', '21h–23h'];
const THU = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
// Hướng xuất hành theo can của ngày
const HY_THAN = ['Đông Bắc', 'Tây Bắc', 'Tây Nam', 'Nam', 'Đông Nam', 'Đông Bắc', 'Tây Bắc', 'Tây Nam', 'Nam', 'Đông Nam'];
const TAI_THAN = ['Đông Nam', 'Đông Nam', 'Đông', 'Đông', 'Bắc', 'Nam', 'Tây Nam', 'Tây Nam', 'Tây', 'Tây Bắc'];

const mod = (n, m) => ((n % m) + m) % m;

export function thongTinNam(y) {
  const { can, chi } = yearCanChi(y);
  const na = napAm(can, chi);
  return { y, can, chi, canChi: `${CAN[can]} ${CHI[chi]}`, conGiap: CON_GIAP[chi], napAm: na.name, hanh: na.hanh, hanhTen: HANH[na.hanh] };
}

/** Quan hệ ngũ hành của khách (k) với chủ (c), điểm 0..1 */
function nguHanh(k, c, tenK, tenC) {
  if (SINH[k] === c) return { ti: 1, y: `${HANH[k]} sinh ${HANH[c]}: ${tenK} mang sinh khí cho ${tenC}`, tot: true };
  if (k === c) return { ti: 0.7, y: `Cùng hành ${HANH[k]}: hòa hợp`, tot: true };
  if (KHAC[c] === k) return { ti: 0.35, y: `${HANH[c]} khắc ${HANH[k]}: ${tenC} chế ngự được, không hại`, tot: null };
  if (SINH[c] === k) return { ti: 0.3, y: `${HANH[c]} sinh ${HANH[k]}: ${tenC} bị hao (sinh xuất)`, tot: null };
  return { ti: 0, y: `${HANH[k]} khắc ${HANH[c]}: ${tenK} khắc ${tenC}`, tot: false };
}

/** Ngũ hành của khách với năm mới: khách hợp hoặc sinh cho năm là tốt, được năm sinh cũng tốt */
function nguHanhNam(k, n) {
  if (k === n) return { ti: 1, y: `Cùng hành ${HANH[k]} với năm mới: hòa hợp`, tot: true };
  if (SINH[k] === n) return { ti: 1, y: `${HANH[k]} sinh ${HANH[n]}: khách mang sinh khí cho năm mới`, tot: true };
  if (SINH[n] === k) return { ti: 0.75, y: `${HANH[n]} sinh ${HANH[k]}: khách được năm mới nâng đỡ`, tot: true };
  if (KHAC[n] === k) return { ti: 0.3, y: `${HANH[n]} khắc ${HANH[k]}: khách bị năm mới khắc`, tot: false };
  return { ti: 0, y: `${HANH[k]} khắc ${HANH[n]}: khách khắc năm mới`, tot: false };
}

/** Quan hệ thiên can, điểm 0..1 */
function thienCan(k, c) {
  const d = mod(k - c, 10);
  if (d === 5) return { ti: 1, y: `${CAN[k]} hợp ${CAN[c]}`, tot: true };
  if (d === 4 || d === 6) return { ti: 0, y: `${CAN[k]} xung ${CAN[c]}`, tot: false };
  return { ti: 0.5, y: `${CAN[k]} với ${CAN[c]}: bình hòa`, tot: null };
}

/** Quan hệ địa chi, điểm 0..1 */
function diaChi(k, c) {
  const r = chiRelation(k, c);
  const ti = { luchop: 1, tamhop: 0.9, trung: 0.45, binh: 0.5, pha: 0.25, hinh: 0.15, hai: 0.1, xung: 0 }[r.key];
  const label = r.key === 'binh' ? 'bình hòa' : r.key === 'trung' ? 'cùng tuổi' : r.label.toLowerCase();
  return { ti, y: `${CHI[k]} với ${CHI[c]}: ${label}`, tot: ti >= 0.9 ? true : ti <= 0.25 ? false : null };
}

/**
 * Chấm tuổi xông đất. chuYear, khachYear: năm sinh âm lịch; nam: năm mới (âm lịch).
 * Trọng số: hợp gia chủ 7 điểm (ngũ hành 3, can 1.5, chi 2.5), hợp năm 3 điểm (ngũ hành 1.5, chi 1.5); phạm tam tai trừ 1.5.
 */
export function chamXongDat(chuYear, khachYear, nam) {
  const c = thongTinNam(chuYear), k = thongTinNam(khachYear), n = thongTinNam(nam);
  const phan = [
    { nhom: 'Với gia chủ', ten: 'Ngũ hành', toiDa: 3, ...nguHanh(k.hanh, c.hanh, 'khách', 'gia chủ') },
    { nhom: 'Với gia chủ', ten: 'Thiên can', toiDa: 1.5, ...thienCan(k.can, c.can) },
    { nhom: 'Với gia chủ', ten: 'Địa chi', toiDa: 2.5, ...diaChi(k.chi, c.chi) },
    { nhom: `Với năm ${n.canChi}`, ten: 'Ngũ hành', toiDa: 1.5, ...nguHanhNam(k.hanh, n.hanh) },
    { nhom: `Với năm ${n.canChi}`, ten: 'Địa chi', toiDa: 1.5, ...diaChi(k.chi, n.chi) },
  ];
  for (const p of phan) p.diem = p.ti * p.toiDa;
  const tamTai = tamTaiYears(k.chi).includes(n.chi);
  let diem = phan.reduce((s, p) => s + p.diem, 0) - (tamTai ? 1.5 : 0);
  diem = Math.max(0, Math.round(diem * 10) / 10);
  const xepLoai = diem >= 7.5 ? 'Rất hợp' : diem >= 6 ? 'Hợp' : diem >= 4.5 ? 'Tạm được' : 'Không nên';
  return { chu: c, khach: k, nam: n, phan, tamTai, diem, xepLoai };
}

/** Gợi ý các tuổi xông đất, từ 18 đến 70 tuổi (tuổi âm). Trả về danh sách đã xếp theo điểm. */
export function goiYXongDat(chuYear, nam, tuTuoi = 18, denTuoi = 70) {
  const ds = [];
  for (let y = nam - denTuoi + 1; y <= nam - tuTuoi + 1; y++) ds.push({ ...chamXongDat(chuYear, y, nam), tuoi: nam - y + 1 });
  return ds.sort((a, b) => b.diem - a.diem || a.tuoi - b.tuoi);
}

/** Ba ngày Tết: ngày dương, can chi ngày, giờ hoàng đạo, hướng xuất hành */
export function ngayTet(nam) {
  return [1, 2, 3].map((mung) => {
    const [d, m, y] = lunarToSolar(mung, 1, nam);
    const jd = jdFromDate(d, m, y);
    const { can, chi } = dayCanChi(jd);
    return {
      mung, d, m, y, thu: THU[mod(jd + 1, 7)], canChi: `${CAN[can]} ${CHI[chi]}`,
      gio: gioHoangDao(chi).map((h) => `${CHI[h]} (${GIO[h]})`),
      hyThan: HY_THAN[can], taiThan: TAI_THAN[can],
    };
  });
}
