// Lập lá số tử vi: an sao bằng thư viện iztro (MIT), rồi chỉnh theo cách an của sách Tử vi Việt Nam:
// Hỏa Tinh, Linh Tinh, Tuần, Triệt, Mệnh chủ, Thân chủ, thêm Thiên La, Địa Võng, Lưu Hà, đổi tên vòng Thái Tuế.
import { CAN, CHI } from '../js/tu-vi.js';

const IZTRO_URL = 'https://cdn.jsdelivr.net/npm/iztro@2.7.1/dist/iztro.min.js';
let loading = null;

/** Tải thư viện iztro (khoảng 500 KB, chỉ tải khi mở thẻ Lá số) */
export function taiIztro() {
  if (window.iztro) return Promise.resolve(window.iztro);
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = IZTRO_URL;
      s.crossOrigin = 'anonymous';
      s.onload = () => (window.iztro ? resolve(window.iztro) : reject(new Error('Không tải được thư viện an sao')));
      s.onerror = () => { loading = null; reject(new Error('Không tải được thư viện an sao, kiểm tra mạng rồi thử lại')); };
      document.head.appendChild(s);
    });
  }
  return loading;
}

const mod = (n, m) => ((n % m) + m) % m;
const BR = { 'Miếu': 'M', 'Vượng': 'V', 'Đắc': 'Đ', 'Lợi': 'L', 'Bình': 'B', 'Bất': 'B', 'Hãm': 'H' };
export const HANH_SAO = {
  'Tử Vi': 'Thổ', 'Thiên Cơ': 'Mộc', 'Thái Dương': 'Hỏa', 'Vũ Khúc': 'Kim', 'Thiên Đồng': 'Thủy', 'Liêm Trinh': 'Hỏa', 'Thiên Phủ': 'Thổ',
  'Thái Âm': 'Thủy', 'Tham Lang': 'Thủy', 'Cự Môn': 'Thủy', 'Thiên Tướng': 'Thủy', 'Thiên Lương': 'Mộc', 'Thất Sát': 'Kim', 'Phá Quân': 'Thủy',
};
export const CAT_TINH = new Set(['Tả Phù', 'Hữu Bật', 'Văn Xương', 'Văn Khúc', 'Thiên Khôi', 'Thiên Việt', 'Lộc Tồn', 'Thiên Mã', 'Long Trì',
  'Phụng Các', 'Hoa Cái', 'Ân Quang', 'Thiên Quý', 'Tam Thai', 'Bát Tọa', 'Thiên Quan', 'Thiên Phúc', 'Thiên Đức', 'Nguyệt Đức', 'Giải Thần',
  'Niên Giải', 'Thiên Hỷ', 'Hồng Loan', 'Thiên Tài', 'Thiên Thọ', 'Phong Cáo', 'Thiên Trù', 'Đài Phụ', 'Thiên Vu', 'Quốc Ấn', 'Đường Phù']);
export const SAT_TINH = new Set(['Kình Dương', 'Đà La', 'Hỏa Tinh', 'Linh Tinh', 'Địa Không', 'Địa Kiếp']);
const THAI_TUE = {
  'Tuế Kiện': 'Thái Tuế', 'Hối Khí': 'Thiếu Dương', 'Tang Môn': 'Tang Môn', 'Quán Tác': 'Thiếu Âm', 'Quan Phù': 'Quan Phù', 'Tiểu Hao': 'Tử Phù',
  'Đại Hao': 'Tuế Phá', 'Long Đức': 'Long Đức', 'Bạch Hổ': 'Bạch Hổ', 'Thiên Đức': 'Phúc Đức', 'Điếu Khách': 'Điếu Khách', 'Bệnh Phù': 'Trực Phù',
};
const MENH_CHU = ['Tham Lang', 'Cự Môn', 'Lộc Tồn', 'Văn Khúc', 'Liêm Trinh', 'Vũ Khúc', 'Phá Quân', 'Vũ Khúc', 'Liêm Trinh', 'Văn Khúc', 'Lộc Tồn', 'Cự Môn'];
const THAN_CHU = ['Hỏa Tinh', 'Thiên Tướng', 'Thiên Lương', 'Thiên Đồng', 'Văn Xương', 'Thiên Cơ', 'Hỏa Tinh', 'Thiên Tướng', 'Thiên Lương', 'Thiên Đồng', 'Văn Xương', 'Thiên Cơ'];
const TRIET = [[8, 9], [6, 7], [4, 5], [2, 3], [0, 1]]; // theo can năm: Giáp Kỷ, Ất Canh, Bính Tân, Đinh Nhâm, Mậu Quý
const LUU_HA = [9, 10, 7, 8, 5, 6, 4, 3, 11, 2];
// Hỏa Tinh, Linh Tinh khởi theo nhóm tam hợp của chi năm
const HOA_LINH = { 2: [1, 3], 6: [1, 3], 10: [1, 3], 8: [2, 10], 0: [2, 10], 4: [2, 10], 5: [3, 10], 9: [3, 10], 1: [3, 10], 11: [9, 10], 3: [9, 10], 7: [9, 10] };
const LOC_TON = [2, 3, 5, 6, 5, 6, 8, 9, 11, 0];
const MA = { 8: 2, 0: 2, 4: 2, 2: 8, 6: 8, 10: 8, 5: 11, 9: 11, 1: 11, 11: 5, 3: 5, 7: 5 };

const GIO = ['Tý (23h–1h)', 'Sửu (1h–3h)', 'Dần (3h–5h)', 'Mão (5h–7h)', 'Thìn (7h–9h)', 'Tỵ (9h–11h)', 'Ngọ (11h–13h)', 'Mùi (13h–15h)',
  'Thân (15h–17h)', 'Dậu (17h–19h)', 'Tuất (19h–21h)', 'Hợi (21h–23h)'];
export { GIO };

/**
 * Lập lá số. p = { d, m, y (dương lịch), gio (0..11 theo chi), nam (true/false), namXem }
 * Trả về dữ liệu đã chuẩn hóa để vẽ và luận.
 */
export function lapLaSo(iztro, p) {
  const a = iztro.astro.bySolar(`${p.y}-${p.m}-${p.d}`, p.gio, p.nam ? '男' : '女', true, 'vi-VN');
  const [yNam, yThang, yNgay, yGio] = a.chineseDate.split(' - ');
  const canNam = CAN.indexOf(yNam.split(' ')[0]);
  const chiNam = CHI.indexOf(yNam.split(' ')[1]);
  const duongNam = canNam % 2 === 0;
  const thuan = (duongNam && p.nam) || (!duongNam && !p.nam);

  const cung = a.palaces.map((x) => {
    const chiIdx = CHI.indexOf(x.earthlyBranch);
    return {
      ten: x.name, can: x.heavenlyStem, chi: x.earthlyBranch, chiIdx, than: x.isBodyPalace,
      dv: x.decadal.range,
      chinh: x.majorStars.map((s) => ({ ten: s.name, sang: BR[s.brightness] || '', hoa: s.mutagen || '', hanh: HANH_SAO[s.name] })),
      phu: [...x.minorStars, ...x.adjectiveStars]
        .filter((s) => !['Tuần Không', 'Triệt Lộ', 'Hỏa Tinh', 'Linh Tinh'].includes(s.name))
        .map((s) => ({ ten: s.name, sang: BR[s.brightness] || '', hoa: s.mutagen || '' })),
      ts: x.changsheng12, bs: x.boshi12, tt: THAI_TUE[x.suiqian12] || x.suiqian12,
      tuan: false, triet: false,
    };
  });
  const theoChi = (c) => cung.find((x) => x.chiIdx === mod(c, 12));

  // Hỏa Tinh, Linh Tinh theo sách Việt: dương nam, âm nữ thì Hỏa thuận Linh nghịch; ngược lại Hỏa nghịch Linh thuận
  const [hoa0, linh0] = HOA_LINH[chiNam];
  theoChi(thuan ? hoa0 + p.gio : hoa0 - p.gio).phu.push({ ten: 'Hỏa Tinh', sang: '', hoa: '' });
  theoChi(thuan ? linh0 - p.gio : linh0 + p.gio).phu.push({ ten: 'Linh Tinh', sang: '', hoa: '' });
  theoChi(4).phu.push({ ten: 'Thiên La', sang: '', hoa: '' });
  theoChi(10).phu.push({ ten: 'Địa Võng', sang: '', hoa: '' });
  theoChi(LUU_HA[canNam]).phu.push({ ten: 'Lưu Hà', sang: '', hoa: '' });
  for (const c of TRIET[canNam % 5]) theoChi(c).triet = true;
  const dauTuan = mod(chiNam - canNam, 12);
  theoChi(dauTuan + 10).tuan = true;
  theoChi(dauTuan + 11).tuan = true;
  for (const c of cung) {
    c.phu.forEach((s) => { s.tot = CAT_TINH.has(s.ten); s.sat = SAT_TINH.has(s.ten); });
    c.phu.sort((x, y) => (y.sat - x.sat) || (y.tot - x.tot));
  }

  const menh = cung.find((c) => c.ten === 'Mệnh');
  const than = cung.find((c) => c.than);
  const am = a.lunarDate;

  // Vận hạn năm xem
  const namXem = p.namXem;
  const h = a.horoscope(`${namXem}-7-1`);
  const canXem = mod(namXem + 6, 10), chiXem = mod(namXem + 8, 12);
  const tuHoaNam = h.yearly.mutagen; // [Lộc, Quyền, Khoa, Kỵ]
  const dvCung = cung[h.decadal.index];
  const tuHoaVan = h.decadal.mutagen;
  const timSao = (ten) => cung.find((c) => c.chinh.some((s) => s.ten === ten) || c.phu.some((s) => s.ten === ten));
  const namXemInfo = {
    nam: namXem, canChi: `${CAN[canXem]} ${CHI[chiXem]}`, tuoi: h.age.nominalAge,
    thaiTue: theoChi(chiXem), tieuHan: cung[h.age.index], daiVan: dvCung,
    tuHoa: ['Lộc', 'Quyền', 'Khoa', 'Kỵ'].map((hoa, i) => ({ hoa, sao: tuHoaNam[i], cung: timSao(tuHoaNam[i]) })),
    tuHoaVan: ['Lộc', 'Quyền', 'Khoa', 'Kỵ'].map((hoa, i) => ({ hoa, sao: tuHoaVan[i], cung: timSao(tuHoaVan[i]) })),
    lucTon: theoChi(LOC_TON[canXem]), kinh: theoChi(LOC_TON[canXem] + 1), da: theoChi(LOC_TON[canXem] - 1), ma: theoChi(MA[chiXem]),
  };

  return {
    p, cung, menh, than, theoChi,
    thongTin: {
      duong: `${String(p.d).padStart(2, '0')}/${String(p.m).padStart(2, '0')}/${p.y}`,
      am, gio: GIO[p.gio], tuTru: [yNam, yThang, yNgay, yGio],
      canNam, chiNam, amDuong: `${duongNam ? 'Dương' : 'Âm'} ${p.nam ? 'nam' : 'nữ'}`, thuan,
      cuc: a.fiveElementsClass, menhChu: MENH_CHU[chiNam], thanChu: THAN_CHU[chiNam],
    },
    namXem: namXemInfo,
  };
}
