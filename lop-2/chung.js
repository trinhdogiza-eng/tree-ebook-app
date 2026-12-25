// Hàm dùng chung cho trang ôn tập lớp 2: ngẫu nhiên, đọc số, chấm câu trả lời.
//
// Một câu hỏi có dạng:
//   { t: 'mc',    q, hinh?, opts: [...], a: chỉ số đúng, vi }    chọn 1 đáp án
//   { t: 'so',    q, hinh?, a: số, dv?, vi }                     bấm số
//   { t: 'nhieu', q, opts: [...], a: [các chỉ số đúng], vi }     chọn nhiều đáp án
//   { t: 'xep',   q, opts: [...], a: ['chuỗi đúng', ...], vi }   chạm lần lượt để xếp
// "vi" là lời giải thích hiện ra sau khi bé trả lời.

export const nn = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
export const chon = (ds) => ds[nn(0, ds.length - 1)];
export function tron(ds) {
  const r = [...ds];
  for (let i = r.length - 1; i > 0; i--) { const j = nn(0, i); [r[i], r[j]] = [r[j], r[i]]; }
  return r;
}
export const lay = (ds, n) => tron(ds).slice(0, n);

// Câu chọn 1 đáp án: đưa đáp án đúng vào trước, hàm tự trộn
export function mc(q, dung, sai, vi, them = {}) {
  const opts = tron([dung, ...sai]);
  return { t: 'mc', q, opts, a: opts.indexOf(dung), vi, ...them };
}
// Như trên nhưng giữ nguyên thứ tự các lựa chọn (>, <, = ; Đúng, Sai…)
export const mcGiu = (q, opts, dung, vi, them = {}) => ({ t: 'mc', q, opts, a: opts.indexOf(dung), vi, giu: true, ...them });
export const so = (q, a, vi, them = {}) => ({ t: 'so', q, a, vi, ...them });

const CHU = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
export function docSo(n) {
  if (n === 100) return 'một trăm';
  if (n < 10) return CHU[n];
  const c = Math.floor(n / 10); const d = n % 10;
  const dau = c === 1 ? 'mười' : `${CHU[c]} mươi`;
  if (d === 0) return dau;
  if (d === 5) return `${dau} lăm`;
  if (c > 1 && d === 1) return `${dau} mốt`;
  if (c > 1 && d === 4) return `${dau} tư`;
  return `${dau} ${CHU[d]}`;
}
export const hoa = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export function cham(cau, tl) {
  if (tl === null || tl === undefined) return false;
  if (cau.t === 'mc') return tl === cau.a;
  if (cau.t === 'so') return tl !== '' && Number(tl) === cau.a;
  if (cau.t === 'nhieu') return tl.length === cau.a.length && cau.a.every((x) => tl.includes(x));
  return tl.length === cau.opts.length && cau.a.includes(tl.map((i) => cau.opts[i]).join(' '));
}

// Tạo n câu không trùng nhau, lần lượt qua các dạng để mỗi lượt đều đủ dạng bài
export function taoLuot(dang, n) {
  const ra = []; const daCo = new Set();
  let hang = tron(dang);
  for (let thu = 0; ra.length < n && thu < 400; thu++) {
    if (!hang.length) hang = tron(dang);
    const c = hang.pop()();
    const khoa = c.khoa || `${c.q}|${c.hinh || ''}|${c.giu || c.t === 'so' ? '' : [...c.opts].sort().join('|')}`;
    if (daCo.has(khoa)) continue;
    daCo.add(khoa); ra.push(c);
  }
  return ra;
}
