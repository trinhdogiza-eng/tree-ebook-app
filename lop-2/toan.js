// Câu hỏi Toán học kỳ 1 lớp 2 (bài 1 đến bài 36, bộ Kết nối tri thức với cuộc sống).
// Số được lấy ngẫu nhiên và đáp án do máy tính ra, nên mỗi lượt là một đề mới.
import { nn, chon, tron, lay, mc, mcGiu, so, docSo, hoa, taoLuot } from './chung.js';
import * as ve from './ve.js';

// Dấu so sánh viết sẵn dạng an toàn cho HTML
const DAU = ['&gt;', '&lt;', '='];
const dauSS = (a, b) => (a > b ? DAU[0] : a < b ? DAU[1] : DAU[2]);
const tach = (n) => [Math.floor(n / 10), n % 10];
const haiChuSo = () => { let n; do n = nn(21, 98); while (n % 10 === 0 || n % 11 === 0); return n; };

/* ----- Lời giải từng bước ----- */
export function giaiCong20(a, b) {
  const [l, n] = a >= b ? [a, b] : [b, a]; const k = 10 - l;
  if (l + n <= 10) return `${a} + ${b} = ${a + b}.`;
  return `Tách ${n} thành ${k} và ${n - k}. Lấy ${l} + ${k} = 10, rồi 10 + ${n - k} = ${l + n}.`;
}
export function giaiTru20(a, b) {
  const k = a - 10;
  if (k >= b || k <= 0) return `${a} − ${b} = ${a - b}.`;
  return `Tách ${b} thành ${k} và ${b - k}. Lấy ${a} − ${k} = 10, rồi 10 − ${b - k} = ${a - b}.`;
}
export function giaiCongDoc(a, b) {
  const [ac, ad] = tach(a); const [bc, bd] = tach(b); const d = ad + bd; const nho = d >= 10;
  let s = `Hàng đơn vị: ${ad} cộng ${bd} bằng ${d}, viết ${d % 10}${nho ? ', nhớ 1' : ''}. `;
  s += bc ? `Hàng chục: ${ac} cộng ${bc} bằng ${ac + bc}${nho ? `, thêm 1 bằng ${ac + bc + 1}` : ''}. ` : `Hàng chục: ${nho ? `${ac} thêm 1 bằng ${ac + 1}` : `hạ ${ac}`}. `;
  return `${s}Kết quả là ${a + b}.`;
}
export function giaiTruDoc(a, b) {
  const [ac, ad] = tach(a); const [bc, bd] = tach(b); const nho = ad < bd;
  let s = nho ? `Hàng đơn vị: ${ad} không trừ được ${bd}, lấy ${ad + 10} trừ ${bd} bằng ${ad + 10 - bd}, viết ${ad + 10 - bd}, nhớ 1. ` : `Hàng đơn vị: ${ad} trừ ${bd} bằng ${ad - bd}. `;
  if (bc) s += nho ? `Hàng chục: ${bc} thêm 1 bằng ${bc + 1}, ${ac} trừ ${bc + 1} bằng ${ac - bc - 1}. ` : `Hàng chục: ${ac} trừ ${bc} bằng ${ac - bc}. `;
  else s += `Hàng chục: ${nho ? `${ac} trừ 1 bằng ${ac - 1}` : `hạ ${ac}`}. `;
  return `${s}Kết quả là ${a - b}.`;
}

/* ----- Chọn số cho phép tính ----- */
const cong20 = () => { let a; let b; do { a = nn(2, 9); b = nn(2, 9); } while (a + b < 11); return [a, b]; };
const tru20 = () => { const [a, b] = cong20(); return [a + b, b]; };
const congNho = () => { let a; let b; do { a = nn(14, 79); b = chon([nn(3, 9), nn(12, 69)]); } while (a + b > 99 || (a % 10) + (b % 10) < 10); return [a, b]; };
const truNho = () => { let a; let b; do { a = nn(21, 95); b = chon([nn(3, 9), nn(12, 79)]); } while (a - b < 3 || a % 10 >= b % 10); return [a, b]; };
const congKhongNho = () => { let a; let b; do { a = nn(11, 78); b = nn(11, 78); } while (a + b > 99 || (a % 10) + (b % 10) > 9); return [a, b]; };
const truKhongNho = () => { let a; let b; do { a = nn(25, 98); b = nn(11, 80); } while (a <= b || a % 10 < b % 10 || a - b < 10); return [a, b]; };

/* ----- 1. Các số đến 100 ----- */
const SO = [
  () => { const n = haiChuSo(); const [c, d] = tach(n); const kia = d * 10 + c; const [x, y] = [n < 90 ? n + 10 : n - 10, d < 9 ? n + 1 : n - 1];
    return mc(`Số <b>${n}</b> đọc là:`, hoa(docSo(n)), lay([...new Set([kia, x, y])], 3).map((v) => hoa(docSo(v))), `${n} đọc là “${docSo(n)}”.`); },
  () => { const n = nn(21, 99); return so(`Viết số: <b>${docSo(n)}</b>`, n, `“${hoa(docSo(n))}” viết là ${n}.`); },
  () => { const n = haiChuSo(); const [c, d] = tach(n); return so(`Số gồm <b>${c} chục</b> và <b>${d} đơn vị</b> là số nào?`, n, `${c} chục là ${c * 10}, thêm ${d} đơn vị là ${n}.`); },
  () => { const n = haiChuSo(); const [c, d] = tach(n); return mc(`Số <b>${n}</b> gồm:`, `${c} chục và ${d} đơn vị`, [`${d} chục và ${c} đơn vị`, `${c} chục và ${d === 9 ? 8 : d + 1} đơn vị`], `Trong số ${n}, chữ số ${c} chỉ chục, chữ số ${d} chỉ đơn vị.`); },
  () => { const n = nn(12, 98); return so(`Số liền trước của <b>${n}</b> là số nào?`, n - 1, `Số liền trước kém 1 đơn vị: ${n} − 1 = ${n - 1}.`); },
  () => { const n = nn(12, 98); return so(`Số liền sau của <b>${n}</b> là số nào?`, n + 1, `Số liền sau hơn 1 đơn vị: ${n} + 1 = ${n + 1}.`); },
  () => { const a = haiChuSo(); const [c, d] = tach(a); const b = chon([d * 10 + c, a, a < 90 ? a + 10 : a - 10, c * 10 + (d === 1 ? 2 : d - 1)]); const s = dauSS(a, b);
    return mcGiu(`Chọn dấu đúng: <b class="nowrap">${a} … ${b}</b>`, DAU, s, a === b ? 'Hai số giống nhau nên bằng nhau.' : `${tach(a)[0] === tach(b)[0] ? 'Số chục bằng nhau, ta so sánh số đơn vị' : 'So sánh số chục trước'}: ${a} ${s} ${b}.`); },
  () => { const ds = new Set(); while (ds.size < 4) ds.add(nn(11, 99)); const tang = nn(0, 1); const d = [...ds].sort((a, b) => (tang ? a - b : b - a)); let opts; do opts = tron(d); while (opts.join() === d.join());
    return { t: 'xep', q: `Chạm vào các số theo thứ tự từ <b>${tang ? 'bé đến lớn' : 'lớn đến bé'}</b>:`, opts: opts.map(String), a: [d.join(' ')], vi: `Thứ tự đúng: ${d.join(', ')}.` }; },
  () => { const ds = new Set(); while (ds.size < 4) ds.add(nn(11, 99)); const lon = nn(0, 1); const d = [...ds].sort((a, b) => (lon ? b - a : a - b)); return mc(`Số nào <b>${lon ? 'lớn nhất' : 'bé nhất'}</b>?`, String(d[0]), d.slice(1).map(String), `Xếp từ ${lon ? 'lớn đến bé' : 'bé đến lớn'}: ${d.join(', ')}.`); },
  () => { const buoc = chon([1, 2, 5, 10]); const dau = buoc >= 5 ? buoc * nn(0, 4) : nn(10, 80); const an = nn(1, 5); return so('Số nào bị che trên tia số?', dau + an * buoc, `Mỗi vạch hơn vạch trước ${buoc} đơn vị, nên số bị che là ${dau + an * buoc}.`, { hinh: ve.tiaSo(dau, buoc, 7, an) }); },
];

/* ----- 2. Cộng, trừ trong phạm vi 20 ----- */
const PV20 = [
  () => { const [a, b] = cong20(); return so(`<b class="phep">${a} + ${b} = ?</b>`, a + b, giaiCong20(a, b)); },
  () => { const [a, b] = cong20(); return so(`<b class="phep">${a} + ${b} = ?</b>`, a + b, giaiCong20(a, b)); },
  () => { const [a, b] = tru20(); return so(`<b class="phep">${a} − ${b} = ?</b>`, a - b, giaiTru20(a, b)); },
  () => { const [a, b] = tru20(); return so(`<b class="phep">${a} − ${b} = ?</b>`, a - b, giaiTru20(a, b)); },
  () => { const [a, b] = cong20(); return so(`Số nào điền vào dấu hỏi?<br><b class="phep">${a} + ? = ${a + b}</b>`, b, `Vì ${a} + ${b} = ${a + b}.`); },
  () => { const [a, b] = cong20(); const c = a + b + nn(-1, 1); const s = dauSS(a + b, c); return mcGiu(`Chọn dấu đúng: <b class="nowrap">${a} + ${b} … ${c}</b>`, DAU, s, `${a} + ${b} = ${a + b}, mà ${a + b} ${s} ${c}.`); },
  () => { const [a, b] = cong20(); const t = a + b; const sai = new Set(); while (sai.size < 3) { const [x, y] = cong20(); if (x + y !== t) sai.add(`${x} + ${y}`); } return mc(`Phép tính nào có kết quả bằng <b>${t}</b>?`, `${a} + ${b}`, [...sai], `${a} + ${b} = ${t}.`); },
  () => { const [a, b] = tru20(); const t = a - b; const sai = new Set(); while (sai.size < 3) { const [x, y] = tru20(); if (x - y !== t) sai.add(`${x} − ${y}`); } return mc(`Phép tính nào có kết quả bằng <b>${t}</b>?`, `${a} − ${b}`, [...sai], `${a} − ${b} = ${t}.`); },
  () => { const a = nn(4, 9); const c = nn(2, 8); return so(`<b class="phep">${a} + ${10 - a} + ${c} = ?</b>`, 10 + c, `${a} + ${10 - a} = 10, rồi 10 + ${c} = ${10 + c}.`); },
];

/* ----- 3. Cộng, trừ có nhớ trong phạm vi 100 ----- */
const dcong = (f) => () => { const [a, b] = f(); return so('Tính:', a + b, giaiCongDoc(a, b), { hinh: ve.datTinh(a, '+', b) }); };
const dtru = (f) => () => { const [a, b] = f(); return so('Tính:', a - b, giaiTruDoc(a, b), { hinh: ve.datTinh(a, '−', b) }); };
const PV100 = [
  dcong(congNho), dcong(congNho), dtru(truNho), dtru(truNho), dcong(congKhongNho), dtru(truKhongNho),
  () => { const [a, b] = congNho(); const c = nn(2, 9); return so(`<b class="phep">${a} + ${b} − ${c} = ?</b>`, a + b - c, `Tính từ trái sang phải: ${a} + ${b} = ${a + b}, rồi ${a + b} − ${c} = ${a + b - c}.`); },
  () => { const [a, b] = congNho(); const dung = nn(0, 1); const kq = dung ? a + b : a + b - 10; return mcGiu(`Bạn Nam tính: <b class="nowrap">${a} + ${b} = ${kq}</b>. Bạn tính đúng hay sai?`, ['Đúng', 'Sai'], dung ? 'Đúng' : 'Sai', `${dung ? '' : 'Bạn quên nhớ 1 sang hàng chục. '}${a} + ${b} = ${a + b}.`); },
  () => { const [a, b] = truNho(); const c = a - b + chon([0, 1, 10]); const s = dauSS(a - b, c); return mcGiu(`Chọn dấu đúng: <b class="nowrap">${a} − ${b} … ${c}</b>`, DAU, s, `${a} − ${b} = ${a - b}, mà ${a - b} ${s} ${c}.`); },
  () => { const a = nn(2, 7); const b = nn(1, 9 - a); return so(`<b class="phep">${a * 10} + ${b * 10} = ?</b>`, (a + b) * 10, `${a} chục cộng ${b} chục bằng ${a + b} chục, là ${(a + b) * 10}.`); },
];

/* ----- 4. Số hạng, tổng, số bị trừ, số trừ, hiệu ----- */
const TP = [
  () => { const [a, b] = congKhongNho(); const k = a === b ? 1 : nn(0, 2); const x = [a, b, a + b][k]; return mcGiu(`Trong phép tính <b class="nowrap">${a} + ${b} = ${a + b}</b>, số <b>${x}</b> gọi là gì?`, ['Số hạng', 'Tổng', 'Hiệu'], k === 2 ? 'Tổng' : 'Số hạng', `Trong phép cộng, ${a} và ${b} là số hạng, ${a + b} là tổng.`); },
  () => { let a; let b; do [a, b] = truKhongNho(); while (a - b === b); const k = nn(0, 2); return mcGiu(`Trong phép tính <b class="nowrap">${a} − ${b} = ${a - b}</b>, số <b>${[a, b, a - b][k]}</b> gọi là gì?`, ['Số bị trừ', 'Số trừ', 'Hiệu'], ['Số bị trừ', 'Số trừ', 'Hiệu'][k], `${a} là số bị trừ, ${b} là số trừ, ${a - b} là hiệu.`); },
  () => { const [a, b] = chon([congNho, congKhongNho])(); return so(`Hai số hạng là <b>${a}</b> và <b>${b}</b>. Tổng là bao nhiêu?`, a + b, `Muốn tính tổng, ta làm phép cộng: ${a} + ${b} = ${a + b}.`); },
  () => { const [a, b] = chon([truNho, truKhongNho])(); return so(`Số bị trừ là <b>${a}</b>, số trừ là <b>${b}</b>. Hiệu là bao nhiêu?`, a - b, `Muốn tính hiệu, ta làm phép trừ: ${a} − ${b} = ${a - b}.`); },
  () => { const [a, b] = chon([truNho, truKhongNho])(); return mc(`Phép tính nào có số bị trừ là <b>${a}</b> và số trừ là <b>${b}</b>?`, `${a} − ${b} = ${a - b}`, [`${a} + ${b} = ${a + b}`, `${a} − ${a - b} = ${b}`].filter((x) => a - b !== b || x.includes('+')), 'Số bị trừ đứng trước dấu trừ, số trừ đứng sau dấu trừ.'); },
  () => { const [a, b] = congKhongNho(); return mc(`Phép tính nào có <b>tổng</b> là ${a + b}?`, `${a} + ${b}`, [`${a + b} − ${b}`, `${a} + ${b + 1}`], `${a} + ${b} = ${a + b}. Tổng là kết quả của phép cộng.`); },
];

/* ----- 5. Bài toán có lời văn ----- */
const THEM = [
  ['Lan có {a} nhãn vở. Mẹ cho Lan thêm {b} nhãn vở.', 'Hỏi Lan có tất cả bao nhiêu nhãn vở?', 'nhãn vở'],
  ['Trong sân có {a} con gà. Có thêm {b} con gà chạy tới.', 'Hỏi trong sân có tất cả bao nhiêu con gà?', 'con gà'],
  ['Trên xe buýt có {a} hành khách. Đến bến, có thêm {b} người lên xe và không ai xuống.', 'Hỏi trên xe có tất cả bao nhiêu hành khách?', 'hành khách'],
  ['Lớp 2A có {a} bạn nữ và {b} bạn nam.', 'Hỏi lớp 2A có tất cả bao nhiêu bạn?', 'bạn', [12, 18]],
];
const BOT = [
  ['Cửa hàng có {a} quả bóng. Cửa hàng đã bán {b} quả bóng.', 'Hỏi cửa hàng còn lại bao nhiêu quả bóng?', 'quả bóng'],
  ['Trên cành có {a} con chim. Có {b} con chim bay đi.', 'Hỏi trên cành còn lại bao nhiêu con chim?', 'con chim'],
  ['Mẹ có {a} quả trứng. Mẹ đã dùng {b} quả để làm bánh.', 'Hỏi mẹ còn lại bao nhiêu quả trứng?', 'quả trứng'],
  ['Quyển truyện có {a} trang. Bình đã đọc {b} trang.', 'Hỏi Bình còn phải đọc bao nhiêu trang nữa?', 'trang'],
];
const NHIEU = [
  ['Tổ Một trồng được {a} cây. Tổ Hai trồng được nhiều hơn tổ Một {b} cây.', 'Hỏi tổ Hai trồng được bao nhiêu cây?', 'cây'],
  ['Mai gấp được {a} con hạc giấy. Hà gấp được nhiều hơn Mai {b} con.', 'Hỏi Hà gấp được bao nhiêu con hạc giấy?', 'con hạc'],
  ['Khối Một có {a} bạn học bơi. Khối Hai có nhiều hơn khối Một {b} bạn học bơi.', 'Hỏi khối Hai có bao nhiêu bạn học bơi?', 'bạn'],
];
const IT = [
  ['Bao thứ nhất có {a} bắp ngô. Bao thứ hai có ít hơn bao thứ nhất {b} bắp.', 'Hỏi bao thứ hai có bao nhiêu bắp ngô?', 'bắp ngô'],
  ['Nam có {a} viên bi. Việt có ít hơn Nam {b} viên bi.', 'Hỏi Việt có bao nhiêu viên bi?', 'viên bi'],
  ['Vườn nhà Hoa có {a} cây cam. Số cây bưởi ít hơn số cây cam {b} cây.', 'Hỏi vườn nhà Hoa có bao nhiêu cây bưởi?', 'cây bưởi'],
];
const HON = [
  ['Rổ to có {a} quả cam. Rổ nhỏ có {b} quả cam.', 'Hỏi rổ to có nhiều hơn rổ nhỏ bao nhiêu quả cam?', 'quả cam'],
  ['Đàn vịt có {a} con. Đàn ngỗng có {b} con.', 'Hỏi đàn ngỗng ít hơn đàn vịt bao nhiêu con?', 'con'],
  ['Năm nay bố {a} tuổi, Tú {b} tuổi.', 'Hỏi bố hơn Tú bao nhiêu tuổi?', 'tuổi', 'tuoi'],
];
const dien = (s, a, b) => s.replace('{a}', a).replace('{b}', b);
const loiVan = (kho, cong, vi) => () => {
  const [de, hoi, dv, rieng] = chon(kho); let a; let b;
  if (Array.isArray(rieng)) { a = nn(...rieng); b = nn(...rieng); } else if (rieng === 'tuoi') { a = nn(32, 45); b = nn(7, 8); } else [a, b] = chon(cong ? [congNho, cong20] : [truNho, tru20])();
  const kq = cong ? a + b : a - b;
  return so(`${dien(de, a, b)} ${hoi}`, kq, `${vi} ${a} ${cong ? '+' : '−'} ${b} = ${kq} (${dv}).`, { dv, dai: true });
};
const LV = [
  loiVan(THEM, true, 'Hỏi “tất cả” nên ta làm phép cộng:'), loiVan(BOT, false, 'Hỏi phần còn lại nên ta làm phép trừ:'),
  loiVan(NHIEU, true, '“Nhiều hơn” nên ta làm phép cộng:'), loiVan(IT, false, '“Ít hơn” nên ta làm phép trừ:'),
  loiVan(HON, false, 'Muốn biết hơn hay kém bao nhiêu, ta lấy số lớn trừ số bé:'),
  () => { const [de, hoi] = chon(NHIEU); const [a, b] = congNho(); return mc(`${dien(de, a, b)} ${hoi} Phép tính đúng là:`, `${a} + ${b} = ${a + b}`, [a > b ? `${a} − ${b} = ${a - b}` : `${b} − ${a} = ${b - a}`], '“Nhiều hơn” nên ta làm phép cộng.', { dai: true }); },
  () => { const [de, hoi] = chon(IT); const [a, b] = truNho(); return mc(`${dien(de, a, b)} ${hoi} Phép tính đúng là:`, `${a} − ${b} = ${a - b}`, [`${a} + ${b} = ${a + b}`], '“Ít hơn” nên ta làm phép trừ.', { dai: true }); },
];

/* ----- 6. Ki-lô-gam, lít ----- */
const DON_VI = [['Bao gạo cân nặng 10 …', 'kg'], ['Con lợn cân nặng 60 …', 'kg'], ['Bạn Tú cân nặng 25 …', 'kg'], ['Quả dưa hấu cân nặng 3 …', 'kg'], ['Can to đựng 10 … nước mắm', 'l'], ['Xô đựng được 8 … nước', 'l'], ['Bình xăng xe máy chứa 4 … xăng', 'l'], ['Chai to đựng 2 … nước ngọt', 'l']];
const DL = [
  () => { const [a, b] = chon([congNho, cong20])(); const dv = chon(['kg', 'l']); return so(`<b class="phep">${a} ${dv} + ${b} ${dv} = ? ${dv}</b>`, a + b, `${a} + ${b} = ${a + b}, viết thêm đơn vị: ${a + b} ${dv}.`, { dv }); },
  () => { const [a, b] = chon([truNho, tru20])(); const dv = chon(['kg', 'l']); return so(`<b class="phep">${a} ${dv} − ${b} ${dv} = ? ${dv}</b>`, a - b, `${a} − ${b} = ${a - b}, viết thêm đơn vị: ${a - b} ${dv}.`, { dv }); },
  () => { const [c, dv] = chon(DON_VI); return mcGiu(`Điền đơn vị thích hợp: <b>${c}</b>`, ['kg', 'l'], dv, dv === 'kg' ? 'Ki-lô-gam (kg) dùng để đo cân nặng.' : 'Lít (l) dùng để đo lượng nước, dầu, xăng… chứa trong đồ vật.'); },
  () => { const qua = lay([1, 2, 5, 10], nn(2, 3)); const t = qua.reduce((x, y) => x + y); const vat = chon(['ngô', 'gạo', 'lạc', 'đỗ']); return so(`Cân đang thăng bằng. Túi ${vat} nặng bao nhiêu ki-lô-gam?`, t, `Túi ${vat} nặng bằng các quả cân: ${qua.join(' + ')} = ${t} (kg).`, { hinh: ve.canThang(vat, qua), dv: 'kg' }); },
  () => { const [a, b] = truNho(); return so(`Can to đựng ${a} l dầu, can nhỏ đựng ${b} l dầu. Hỏi can to đựng nhiều hơn can nhỏ bao nhiêu lít dầu?`, a - b, `${a} − ${b} = ${a - b} (l).`, { dv: 'l', dai: true }); },
  () => { const [a, b] = congNho(); return so(`Buổi sáng cửa hàng bán ${a} kg gạo, buổi chiều bán ${b} kg gạo. Hỏi cả hai buổi bán được bao nhiêu ki-lô-gam gạo?`, a + b, `${a} + ${b} = ${a + b} (kg).`, { dv: 'kg', dai: true }); },
  () => { const a = nn(41, 75); const b = a - nn(9, 25); return so(`Con lợn nặng ${a} kg. Con chó nhẹ hơn con lợn ${b} kg. Hỏi con chó nặng bao nhiêu ki-lô-gam?`, a - b, `“Nhẹ hơn” nên ta làm phép trừ: ${a} − ${b} = ${a - b} (kg).`, { dv: 'kg', dai: true }); },
  () => { const a = nn(7, 9); const b = nn(3, 6); return mcGiu(`Rót nước từ ấm ra được ${b} cốc, từ bình ra được ${a} cốc (các cốc như nhau). Đồ vật nào đựng nhiều nước hơn?`, ['Cái ấm', 'Cái bình', 'Bằng nhau'], 'Cái bình', `${a} cốc nhiều hơn ${b} cốc nên cái bình đựng nhiều nước hơn.`); },
];

/* ----- 7. Hình phẳng ----- */
const bo3 = () => lay(['A', 'B', 'C', 'D', 'E', 'G', 'H', 'I', 'K', 'M', 'N', 'P'], 4);
const HP = [
  () => { const [k, ten, vi] = chon([['doan', 'Đoạn thẳng', 'Đoạn thẳng có hai điểm ở hai đầu.'], ['thang', 'Đường thẳng', 'Đường thẳng kéo dài mãi về hai phía.'], ['cong', 'Đường cong', 'Nét vẽ uốn cong nên là đường cong.'], ['gapKhuc', 'Đường gấp khúc', 'Đường gấp khúc gồm nhiều đoạn thẳng nối tiếp nhau.']]); return mcGiu('Hình vẽ dưới đây là gì?', ['Đoạn thẳng', 'Đường thẳng', 'Đường cong', 'Đường gấp khúc'], ten, vi, { hinh: ve.duong[k]() }); },
  () => { const t = bo3(); return mc('Ba điểm nào <b>thẳng hàng</b>?', `${t[0]}, ${t[1]}, ${t[2]}`, [`${t[0]}, ${t[1]}, ${t[3]}`, `${t[1]}, ${t[3]}, ${t[2]}`], `${t[0]}, ${t[1]}, ${t[2]} cùng nằm trên một đường thẳng.`, { hinh: ve.thangHang(t) }); },
  () => { const n = nn(2, 3); const d = Array.from({ length: n }, () => nn(2, 9)); const t = lay([['A', 'B', 'C', 'D'], ['M', 'N', 'P', 'Q'], ['G', 'H', 'I', 'K']], 1)[0]; const s = d.reduce((x, y) => x + y); return so(`Đường gấp khúc <b>${t.slice(0, n + 1).join('')}</b> dài bao nhiêu xăng-ti-mét?`, s, `Cộng độ dài các đoạn thẳng: ${d.join(' + ')} = ${s} (cm).`, { hinh: ve.gapKhucDai(t, d), dv: 'cm' }); },
  () => { const n = nn(2, 3); const t = ['A', 'B', 'C', 'D']; const d = Array.from({ length: n }, () => nn(3, 9)); return so(`Đường gấp khúc ${t.slice(0, n + 1).join('')} gồm mấy đoạn thẳng?`, n, `Các đoạn thẳng là ${t.slice(0, n).map((x, i) => x + t[i + 1]).join(', ')}.`, { hinh: ve.gapKhucDai(t, d) }); },
  () => mc('Hình nào là <b>hình tứ giác</b>?', ve.hinhPhang(chon(ve.TU_GIAC)), lay(['tamGiac', 'nguGiac', 'tron'], 3).map(ve.hinhPhang), 'Hình tứ giác có 4 cạnh.', { oHinh: true }),
  () => mc('Hình nào <b>không phải</b> hình tứ giác?', ve.hinhPhang(chon(ve.KHONG_TU_GIAC)), lay(ve.TU_GIAC, 3).map(ve.hinhPhang), 'Hình tứ giác có 4 cạnh. Hình vuông, hình chữ nhật cũng là hình tứ giác.', { oHinh: true }),
  () => { const n = nn(3, 12); return so('Đoạn thẳng màu đỏ dài bao nhiêu xăng-ti-mét?', n, `Một đầu ở vạch 0, đầu kia ở vạch ${n} nên đoạn thẳng dài ${n} cm.`, { hinh: ve.thuoc(n), dv: 'cm' }); },
  () => { const [k, hoi, a, vi] = chon([['doi', 'Có bao nhiêu <b>hình tứ giác</b>?', 3, 'Có 2 hình nhỏ và 1 hình lớn ghép từ 2 hình nhỏ.'], ['tamGiacCat', 'Có bao nhiêu <b>hình tam giác</b>?', 2, 'Có 1 tam giác nhỏ ở trên và 1 tam giác lớn.'], ['tamGiacCat', 'Có bao nhiêu <b>hình tứ giác</b>?', 1, 'Chỉ có phần bên dưới là hình tứ giác.'], ['cheo', 'Có bao nhiêu <b>hình tam giác</b>?', 2, 'Đoạn thẳng chia hình chữ nhật thành 2 hình tam giác.']]); return so(hoi, a, vi, { hinh: ve.demHinh[k]() }); },
];

/* ----- 8. Giờ, ngày, tháng ----- */
const docGio = (g, p) => `${g} giờ${p ? ` ${p} phút` : ''}`;
export const THU = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ nhật'];
const thuCua = (d, m, y) => (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
const THANG = [[9, 2026], [10, 2026], [11, 2026], [12, 2026], [1, 2027]];
const buoi = (h) => (h <= 18 ? 'chiều' : h <= 21 ? 'tối' : 'đêm');
const viGio = (g, p) => (p === 0 ? `Kim dài chỉ số 12, kim ngắn chỉ số ${g} nên là ${g} giờ.` : p === 15 ? `Kim ngắn vừa qua số ${g}, kim dài chỉ số 3 nên là ${g} giờ 15 phút.` : `Kim ngắn ở giữa số ${g} và số ${(g % 12) + 1}, kim dài chỉ số 6 nên là ${g} giờ 30 phút, còn gọi là ${g} giờ rưỡi.`);
const docDongHo = () => { const g = nn(1, 12); const p = chon([0, 15, 30, 30]); const khac = (g % 12) + 1; return mc('Đồng hồ chỉ mấy giờ?', docGio(g, p), [docGio(khac, p), docGio(g, p === 30 ? 15 : 30), docGio(p === 0 ? 12 : p === 15 ? 3 : 6, 0)].filter((x, i, r) => x !== docGio(g, p) && r.indexOf(x) === i), viGio(g, p), { hinh: ve.dongHo(g, p) }); };
const TG = [
  docDongHo, docDongHo,
  () => { const g = nn(1, 12); const p = chon([0, 15, 30]); const k = (g % 12) + 1; return mc(`Đồng hồ nào chỉ <b>${docGio(g, p)}</b>?`, ve.dongHo(g, p, true), [ve.dongHo(k, p, true), ve.dongHo(g, p === 30 ? 0 : 30, true), ve.dongHo(k, p === 15 ? 0 : 15, true)], viGio(g, p), { oHinh: true, khoa: `dh${g}-${p}` }); },
  () => { const h = nn(13, 23); const g = h - 12; return so(`<b>${h} giờ</b> hay còn gọi là mấy giờ ${buoi(h)}?`, g, `${h} giờ là ${g} giờ ${buoi(h)} (lấy ${h} − 12 = ${g}).`); },
  () => { const [m, y] = chon(THANG); const d = nn(1, 30); const t = thuCua(d, m, y); return mc(`Ngày <b class="nowrap">${d} tháng ${m}</b> là thứ mấy?`, THU[t], [THU[(t + 1) % 7], THU[(t + 6) % 7], THU[(t + 3) % 7]], `Tìm ô số ${d} rồi nhìn lên đầu cột: ${THU[t]}.`, { hinh: ve.lich(m, y) }); },
  () => { const [m, y] = chon(THANG); const n = new Date(Date.UTC(y, m, 0)).getUTCDate(); return so(`Tháng ${m} có bao nhiêu ngày?`, n, `Ngày cuối cùng trên tờ lịch là ngày ${n}, nên tháng ${m} có ${n} ngày.`, { hinh: ve.lich(m, y), dv: 'ngày' }); },
  () => { const d = nn(2, 21); const t = chon(THU); return so(`${t} tuần này là ngày <b>${d}</b>. ${t} tuần sau là ngày bao nhiêu (cùng tháng)?`, d + 7, `Một tuần có 7 ngày: ${d} + 7 = ${d + 7}.`); },
  () => { const [q, a, dv] = chon([['Một ngày có bao nhiêu giờ?', 24, 'giờ'], ['Một giờ có bao nhiêu phút?', 60, 'phút'], ['Một tuần có bao nhiêu ngày?', 7, 'ngày']]); return so(q, a, `Em nhớ nhé: 1 ngày = 24 giờ, 1 giờ = 60 phút, 1 tuần = 7 ngày.`, { dv }); },
];

export const CHU_DE = [
  { id: 'so', ten: 'Các số đến 100', phu: 'Đọc, viết, so sánh, số liền trước, liền sau', o: '58', dang: SO },
  { id: 'pv20', ten: 'Cộng, trừ trong phạm vi 20', phu: 'Phép tính qua 10', o: '9+5', dang: PV20 },
  { id: 'pv100', ten: 'Cộng, trừ trong phạm vi 100', phu: 'Đặt tính, có nhớ', o: '47+38', dang: PV100 },
  { id: 'tp', ten: 'Số hạng, tổng, hiệu', phu: 'Tên gọi trong phép cộng, phép trừ', o: 'a−b', dang: TP },
  { id: 'lv', ten: 'Giải bài toán', phu: 'Thêm, bớt, nhiều hơn, ít hơn', o: '?', dang: LV },
  { id: 'dl', ten: 'Ki-lô-gam, lít', phu: 'Cân nặng và lượng nước', o: 'kg', dang: DL },
  { id: 'hp', ten: 'Hình phẳng', phu: 'Đoạn thẳng, đường gấp khúc, hình tứ giác', o: 'ABC', dang: HP },
  { id: 'tg', ten: 'Giờ và ngày tháng', phu: 'Xem đồng hồ, xem lịch', o: '8:30', dang: TG },
];
export const luot = (id) => taoLuot(CHU_DE.find((c) => c.id === id).dang, 10);
// Đề tổng hợp 10 câu, mỗi câu 1 điểm
export function deThi() {
  const lay1 = (cd, n = 1) => taoLuot(CHU_DE.find((c) => c.id === cd).dang, n).map((c) => ({ ...c, cd }));
  return [...lay1('so', 2), ...lay1('pv20'), ...lay1('pv100', 2), ...lay1('tp'), ...lay1('dl'), ...lay1('hp'), ...lay1('tg'), ...lay1('lv')];
}
