// Luận giải tự động lá số: tổng quan, cách cục, 12 cung, đại vận, năm xem, lời khuyên.
import { CAN, CHI, napAm, saoChieuMenh, tamTaiYears } from '../js/tu-vi.js';
import { CHINH_TINH, PHU_TINH, TU_HOA, THAN_CU, KHOA_CUNG, LINH_VUC } from './la-so-loi.js';

const HANH = ['Kim', 'Mộc', 'Thủy', 'Hỏa', 'Thổ']; // thứ tự của js/tu-vi.js
const SINH = { Kim: 'Thủy', Thủy: 'Mộc', Mộc: 'Hỏa', Hỏa: 'Thổ', Thổ: 'Kim' };
const KHAC = { Kim: 'Mộc', Mộc: 'Thổ', Thổ: 'Thủy', Thủy: 'Hỏa', Hỏa: 'Kim' };
const CAN_HANH = ['Mộc', 'Mộc', 'Hỏa', 'Hỏa', 'Thổ', 'Thổ', 'Kim', 'Kim', 'Thủy', 'Thủy'];
const CHI_HANH = ['Thủy', 'Thổ', 'Mộc', 'Mộc', 'Thổ', 'Hỏa', 'Hỏa', 'Thổ', 'Kim', 'Kim', 'Thổ', 'Thủy'];
const SANG_TOT = { M: 2, V: 2, Đ: 1, L: 1, B: 0, H: -1.5, '': 0.5 };
const PHU_MANH = new Set(['Tả Phù', 'Hữu Bật', 'Văn Xương', 'Văn Khúc', 'Thiên Khôi', 'Thiên Việt', 'Lộc Tồn', 'Hóa Lộc']);
const mod = (n, m) => ((n % m) + m) % m;
const list = (a) => (a.length <= 1 ? a.join('') : `${a.slice(0, -1).join(', ')} và ${a[a.length - 1]}`);
const hoa = (s) => (s.hoa ? ` hóa ${s.hoa}` : '');
const tenSao = (s) => `${s.ten}${hoa(s)}`;

/** Điểm một cung: chính tinh sáng/hãm, cát tinh, sát tinh, tứ hóa, Tuần Triệt */
export function diemCung(c, ls) {
  let d = 0;
  const chinh = c.chinh.length ? c.chinh : ls.theoChi(c.chiIdx + 6).chinh;
  for (const s of chinh) d += (SANG_TOT[s.sang] ?? 0.5) * (c.chinh.length ? 1 : 0.6);
  if (!c.chinh.length) d -= 0.5;
  for (const s of [...c.chinh, ...c.phu]) {
    if (s.hoa === 'Lộc' || s.hoa === 'Quyền' || s.hoa === 'Khoa') d += 1.5;
    if (s.hoa === 'Kỵ') d -= 2;
  }
  for (const s of c.phu) {
    if (s.sat) d -= 1.2;
    else if (PHU_MANH.has(s.ten)) d += 1;
    else if (s.tot) d += 0.4;
    else d -= 0.3;
  }
  if (c.tuan) d -= 0.7;
  if (c.triet) d -= 0.9;
  return Math.round(d * 10) / 10;
}
export const xepLoaiCung = (d) => (d >= 5 ? 'Rất tốt' : d >= 2.5 ? 'Tốt' : d >= 0 ? 'Trung bình' : 'Cần lưu ý');

/** Lời luận một cung */
export function luanCung(c, ls) {
  const k = KHOA_CUNG[c.ten];
  const cau = [];
  let chinh = c.chinh;
  if (!chinh.length) {
    const doi = ls.theoChi(c.chiIdx + 6);
    chinh = doi.chinh;
    cau.push(`Vô chính diệu, mượn ${list(chinh.map((s) => s.ten))} từ cung ${doi.ten} chiếu sang nên tác dụng yếu hơn.`);
  }
  for (const s of chinh) {
    const L = CHINH_TINH[s.ten];
    if (!L) continue;
    if (k === 'menh') cau.push(`${s.ten}${s.sang ? ` (${s.sang === 'H' ? 'hãm' : s.sang === 'B' ? 'bình' : 'sáng'})` : ''}: ${s.sang === 'H' || s.sang === 'B' ? L.ham : L.sang}`);
    else cau.push(`${s.ten}${s.sang === 'H' ? ' (hãm)' : ''}: ${L[k]}${s.sang === 'H' ? ' Sao ở thế hãm nên điều tốt giảm, dễ trắc trở.' : ''}`);
  }
  const lv = LINH_VUC[k];
  for (const s of [...c.chinh, ...c.phu].filter((x) => x.hoa)) cau.push(`${s.ten} hóa ${s.hoa}: ${TU_HOA[s.hoa](lv)}.`);
  const cat = c.phu.filter((s) => s.tot && PHU_TINH[s.ten]);
  const sat = c.phu.filter((s) => !s.tot && PHU_TINH[s.ten]);
  const gom = (arr) => {
    const m = new Map();
    for (const s of arr) { const y = PHU_TINH[s.ten]; m.set(y, [...(m.get(y) || []), s.ten]); }
    return [...m].map(([y, ten]) => `${list(ten)} (${y})`);
  };
  if (cat.length) cau.push(`Cát tinh: ${gom(cat).join('; ')}.`);
  if (sat.length) cau.push(`Cần lưu ý: ${gom(sat).join('; ')}.`);
  if (c.tuan) cau.push('Tuần đóng: việc thuộc cung này đến chậm, về sau mới tốt dần.');
  if (c.triet) cau.push('Triệt đóng: tuổi trẻ bị cản trở, sau khoảng 30 tuổi giảm dần.');
  const diem = diemCung(c, ls);
  return { cung: c, diem, xepLoai: xepLoaiCung(diem), cau };
}

/** Các cách cục thường gặp quanh cung Mệnh */
function cachCuc(ls) {
  const m = ls.menh;
  const tp = [0, 4, 8, 6].map((x) => ls.theoChi(m.chiIdx + x)); // Mệnh, Tài(+4)... theo tam hợp và xung chiếu
  const sao = (cs) => cs.flatMap((c) => [...c.chinh, ...c.phu]);
  const tenTp = new Set(sao(tp).map((s) => s.ten));
  const tenMenh = new Set(sao([m]).map((s) => s.ten));
  const co = (arr, set = tenTp) => arr.filter((x) => set.has(x)).length;
  const kq = [];
  const nhom = (ten, arr, y) => { if (co(arr, tenMenh) && co(arr) >= 3) kq.push({ ten, y, tot: true }); };
  nhom('Tử Phủ Vũ Tướng', ['Tử Vi', 'Thiên Phủ', 'Vũ Khúc', 'Thiên Tướng'], 'người có tầm vóc, hợp làm chủ, quản lý, sự nghiệp vững.');
  nhom('Sát Phá Tham', ['Thất Sát', 'Phá Quân', 'Tham Lang'], 'người dám làm, thích đổi mới, đời nhiều thăng trầm nhưng làm nên việc lớn.');
  nhom('Cơ Nguyệt Đồng Lương', ['Thiên Cơ', 'Thái Âm', 'Thiên Đồng', 'Thiên Lương'], 'người làm việc bằng trí óc, giỏi lập kế hoạch, hợp công việc ổn định, chuyên môn.');
  if (co(['Cự Môn', 'Thái Dương'], tenMenh) && co(['Cự Môn', 'Thái Dương']) === 2) kq.push({ ten: 'Cự Nhật', y: 'nổi danh nhờ lời nói, chuyên môn; hợp giảng dạy, truyền thông.', tot: true });
  const hoaTp = sao(tp).map((s) => s.hoa).filter(Boolean);
  if (['Lộc', 'Quyền', 'Khoa'].every((h) => hoaTp.includes(h))) kq.push({ ten: 'Tam Hóa liên châu', y: 'Lộc, Quyền, Khoa cùng hội về Mệnh: có tiền, có quyền, có danh.', tot: true });
  else if (hoaTp.filter((h) => h !== 'Kỵ').length >= 2) kq.push({ ten: `Hóa ${list([...new Set(hoaTp.filter((h) => h !== 'Kỵ'))])} hội Mệnh`, y: 'được nâng đỡ, dễ thành công hơn người cùng cảnh.', tot: true });
  if (tp.some((c) => c.phu.some((s) => s.ten === 'Thiên Mã') && [...c.chinh, ...c.phu].some((s) => s.ten === 'Lộc Tồn' || s.hoa === 'Lộc'))) kq.push({ ten: 'Lộc Mã giao trì', y: 'tiền bạc đến từ đi lại, làm ăn xa, buôn bán.', tot: true });
  for (const [a, b, ten, y] of [['Tả Phù', 'Hữu Bật', 'Tả Hữu', 'nhiều người giúp sức'], ['Văn Xương', 'Văn Khúc', 'Xương Khúc', 'học giỏi, khéo chữ nghĩa'], ['Thiên Khôi', 'Thiên Việt', 'Khôi Việt', 'gặp quý nhân']]) {
    if (tenTp.has(a) && tenTp.has(b)) kq.push({ ten: `${ten} hội chiếu`, y: `${y}.`, tot: true });
  }
  const truoc = ls.theoChi(m.chiIdx - 1), sau = ls.theoChi(m.chiIdx + 1);
  const giap = (a, b) => (truoc.phu.some((s) => s.ten === a) && sau.phu.some((s) => s.ten === b)) || (truoc.phu.some((s) => s.ten === b) && sau.phu.some((s) => s.ten === a));
  if (giap('Kình Dương', 'Đà La')) kq.push({ ten: 'Kình Đà giáp Mệnh', y: 'hay bị kẹp giữa hai bên, chịu áp lực từ người xung quanh.', tot: false });
  if (giap('Địa Không', 'Địa Kiếp')) kq.push({ ten: 'Không Kiếp giáp Mệnh', y: 'dễ bị hao tán bất ngờ, nên giữ an toàn tài chính.', tot: false });
  if (co(['Địa Không', 'Địa Kiếp']) >= 1) {
    kq.push({ ten: 'Không Kiếp ở tam phương Mệnh', y: 'đời có những cú lên xuống bất ngờ, không hợp đầu cơ; hợp nghề sáng tạo, kỹ thuật.', tot: false });
  }
  if (!m.chinh.length) kq.push({ ten: 'Mệnh vô chính diệu', y: 'tính cách linh hoạt, chịu ảnh hưởng nhiều từ môi trường, hợp ra ngoài lập nghiệp.', tot: null });
  return kq;
}

/** Mệnh nạp âm với Cục */
function menhCuc(ls) {
  const { canNam, chiNam, cuc } = ls.thongTin;
  const na = napAm(canNam, chiNam);
  const m = HANH[na.hanh];
  const c = cuc.split(' ')[0];
  let y;
  if (SINH[c] === m) y = `Cục ${c} sinh Mệnh ${m}: được hoàn cảnh nâng đỡ, rất tốt.`;
  else if (c === m) y = `Mệnh Cục cùng hành ${m}: bình hòa, thuận lợi.`;
  else if (SINH[m] === c) y = `Mệnh ${m} sinh Cục ${c}: hay vì người khác mà hao sức.`;
  else if (KHAC[m] === c) y = `Mệnh ${m} khắc Cục ${c}: phải tự thân vất vả mới thành, nhưng làm chủ được hoàn cảnh.`;
  else y = `Cục ${c} khắc Mệnh ${m}: hoàn cảnh nhiều trở ngại, cần bền bỉ.`;
  return { napAm: na.name, nghia: na.nghia, menh: m, cuc: c, y };
}

/** Tứ trụ sơ bộ: đếm ngũ hành, thân vượng hay nhược, hỷ dụng thần */
function tuTru(ls) {
  const tru = ls.thongTin.tuTru.map((x) => x.split(' '));
  const dem = { Kim: 0, Mộc: 0, Thủy: 0, Hỏa: 0, Thổ: 0 };
  tru.forEach(([can, chi]) => { dem[CAN_HANH[CAN.indexOf(can)]] += 1; dem[CHI_HANH[CHI.indexOf(chi)]] += 1; });
  const nhat = CAN_HANH[CAN.indexOf(tru[2][0])];
  const an = Object.keys(SINH).find((h) => SINH[h] === nhat);
  let luc = 0;
  tru.forEach(([can, chi], i) => {
    const w = i === 1 ? 3 : 1;
    for (const [h, ww] of [[CAN_HANH[CAN.indexOf(can)], i === 2 ? 0 : 1], [CHI_HANH[CHI.indexOf(chi)], w]]) luc += (h === nhat || h === an ? 1 : -1) * ww;
  });
  const vuong = luc >= 0;
  const quan = Object.keys(KHAC).find((h) => KHAC[h] === nhat);
  const hy = vuong ? [quan, SINH[nhat], KHAC[nhat]] : [an, nhat];
  return { tru: ls.thongTin.tuTru, dem, nhat, vuong, hy: [...new Set(hy)], thieu: Object.keys(dem).filter((h) => !dem[h]) };
}

export function luanLaSo(ls, tuoi) {
  const cung12 = ls.cung.map((c) => luanCung(c, ls));
  const theoTen = Object.fromEntries(cung12.map((x) => [x.cung.ten, x]));
  const xep = [...cung12].sort((a, b) => b.diem - a.diem);
  const mc = menhCuc(ls);
  const tt = tuTru(ls);
  const cc = cachCuc(ls);

  // Đại vận
  const namSinhAm = tuoi.am.year;
  const daiVan = [...ls.cung].filter((c) => c.dv[0] <= 84).sort((a, b) => a.dv[0] - b.dv[0]).map((c) => {
    const x = theoTen[c.ten];
    const chinh = c.chinh.length ? c.chinh : ls.theoChi(c.chiIdx + 6).chinh;
    const van = chinh.map((s) => CHINH_TINH[s.ten]?.van).filter(Boolean);
    // Vận xét cả tam phương tứ chính: cung vận + 0,35 × (hai cung tam hợp và cung xung chiếu)
    const dVan = Math.round((x.diem + 0.35 * [4, 8, 6].reduce((t, o) => t + diemCung(ls.theoChi(c.chiIdx + o), ls), 0)) * 10) / 10;
    return {
      tuoi: `${c.dv[0]}–${c.dv[1]}`, nam: `${namSinhAm + c.dv[0] - 1}–${namSinhAm + c.dv[1] - 1}`, cung: c.ten,
      sao: chinh.map(tenSao).join(', ') + (c.chinh.length ? '' : ' (mượn)'), xepLoai: xepLoaiCung(dVan), diem: dVan,
      y: `${van.length ? `${list([...new Set(van)])}. ` : ''}Lĩnh vực nổi bật: ${LINH_VUC[KHOA_CUNG[c.ten]]}.`.replace(/^./, (ch) => ch.toUpperCase()),
      hienTai: c === ls.namXem.daiVan,
    };
  });

  // Năm xem
  const nx = ls.namXem;
  const chiNam = ls.thongTin.chiNam;
  const tamTai = tamTaiYears(chiNam).includes(mod(nx.nam + 8, 12));
  const sao = saoChieuMenh(nx.tuoi, ls.p.nam);
  const nam = {
    ...nx, tamTai, sao,
    dong: [
      { muc: 'Lưu Thái Tuế', cung: nx.thaiTue.ten, y: `Trọng tâm năm là ${LINH_VUC[KHOA_CUNG[nx.thaiTue.ten]]}. Cung này xếp loại ${theoTen[nx.thaiTue.ten].xepLoai.toLowerCase()}.` },
      { muc: 'Tiểu hạn', cung: nx.tieuHan.ten, y: `Việc thuộc ${LINH_VUC[KHOA_CUNG[nx.tieuHan.ten]]} nổi lên trong năm. ${nx.tieuHan.phu.some((s) => s.ten === 'Thiên Mã') || nx.ma === nx.tieuHan ? 'Có Thiên Mã: đi lại nhiều.' : ''}` },
      { muc: 'Đại vận đang đi', cung: nx.daiVan.ten, y: `Vận ${nx.daiVan.dv.join('–')} tuổi, xếp loại ${theoTen[nx.daiVan.ten].xepLoai.toLowerCase()}.` },
      ...nx.tuHoa.filter((x) => x.cung).map((x) => ({ muc: `Lưu hóa ${x.hoa} (${x.sao})`, cung: x.cung.ten, y: `${TU_HOA[x.hoa](LINH_VUC[KHOA_CUNG[x.cung.ten]])}.`.replace(/^./, (c) => c.toUpperCase()) })),
      { muc: 'Lưu Lộc Tồn', cung: nx.lucTon.ten, y: `Có lộc về ${LINH_VUC[KHOA_CUNG[nx.lucTon.ten]]}.` },
      { muc: 'Lưu Kình Dương, Đà La', cung: `${nx.kinh.ten}, ${nx.da.ten}`, y: 'Hai nơi dễ có va chạm, chậm trễ trong năm.' },
      { muc: 'Sao chiếu mệnh', cung: sao.name, y: `${sao.tot === 'tốt' ? 'Sao tốt' : sao.tot === 'xấu' ? 'Sao xấu' : 'Sao trung bình'}: ${sao.loi}` },
      { muc: 'Tam tai', cung: tamTai ? 'Có' : 'Không', y: tamTai ? `Tuổi ${CHI[chiNam]} gặp tam tai năm ${nx.canChi}, nên thận trọng việc lớn.` : 'Không phạm tam tai.' },
    ],
  };

  return {
    tongQuan: {
      mc, tt, cc,
      menh: theoTen['Mệnh'],
      than: THAN_CU[ls.than.ten] || `Thân cư ${ls.than.ten}.`,
      manh: xep.slice(0, 3).map((x) => x.cung.ten), yeu: xep.slice(-2).map((x) => x.cung.ten),
    },
    cung12: ['Mệnh', 'Phụ Mẫu', 'Phúc Đức', 'Điền Trạch', 'Quan Lộc', 'Nô Bộc', 'Thiên Di', 'Tật Ách', 'Tài Bạch', 'Tử Nữ', 'Phu Thê', 'Huynh Đệ'].map((t) => theoTen[t]),
    daiVan, nam,
    khuyen: {
      huongTot: tuoi.huong.filter((h) => h.tot).map((h) => `${h.huong} (${h.ten})`),
      huongXau: tuoi.huong.filter((h) => !h.tot).map((h) => `${h.huong} (${h.ten})`),
      cung: tuoi.cung, nhom: tuoi.nhom,
      mau: tuoi.mauHop, mauKy: tuoi.mauKy,
      hyDung: tt.hy,
      tuoiHop: `${list(tuoi.tamHop)} (tam hợp), ${tuoi.lucHop} (lục hợp)`, tuoiKy: `${list(tuoi.tuXung)} (tứ hành xung)`,
      nghe: [...new Set(ls.menh.chinh.concat(ls.cung.find((c) => c.ten === 'Quan Lộc').chinh).map((s) => CHINH_TINH[s.ten]?.nghe).filter(Boolean))].join('; '),
    },
  };
}
