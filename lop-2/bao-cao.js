// Lưu kết quả của bé trên máy và rút ra mảng nào yếu.
import { CHU_DE as TOAN } from './toan.js';
import { CHU_DE as TV } from './tieng-viet.js';

const KHOA = 'lop2-hk1';
const GAN = 20; // đánh giá theo 20 câu gần nhất của mỗi mảng, để bé tiến bộ thì báo cáo đổi theo
const DU = 5; // dưới 5 câu thì chưa đủ để kết luận
export const MON = { toan: { ten: 'Toán', cd: TOAN }, tv: { ten: 'Tiếng Việt', cd: TV } };

const trong = () => ({ ten: '', hoa: {}, kq: {}, sai: {}, diem: { toan: [], tv: [] }, nghe: {}, van: {} });
export function doc() { try { return { ...trong(), ...JSON.parse(localStorage.getItem(KHOA) || '{}') }; } catch { return trong(); } }
export function ghi(d) { try { localStorage.setItem(KHOA, JSON.stringify(d)); } catch { /* máy chặn lưu: vẫn làm bài được */ } }
export function xoa() { try { localStorage.removeItem(KHOA); } catch { /* bỏ qua */ } }

const boThe = (s) => s.replace(/<br>/g, ' ').replace(/<svg.*?<\/svg>/gs, '(hình)').replace(/<[^>]+>/g, '').replace(/&gt;/g, '>').replace(/&lt;/g, '<').trim();
export function chuTraLoi(c, tl) {
  if (tl === null || tl === undefined || tl === '') return 'bỏ trống';
  if (c.t === 'so') return `${tl}${c.dv ? ` ${c.dv}` : ''}`;
  if (c.t === 'mc') return boThe(c.opts[tl]);
  return tl.map((i) => c.opts[i]).join(c.t === 'xep' ? ' ' : ', ');
}
export const chuDapAn = (c) => (c.t === 'xep' ? c.a[0] : chuTraLoi(c, c.a));

export function ghiCau(d, mon, cd, c, tl, dung) {
  const k = `${mon}-${cd}`;
  d.kq[k] = [...(d.kq[k] || []), dung ? 1 : 0].slice(-GAN);
  if (dung) return;
  const phep = /class="dat-tinh"[^>]*aria-label="([^"]+)"/.exec(c.hinh || '')?.[1];
  const q = boThe(c.q) + (phep ? ` ${phep}` : c.hinh ? ' (có hình)' : '');
  d.sai[k] = [{ q, tl: chuTraLoi(c, tl), a: chuDapAn(c) }, ...(d.sai[k] || [])].slice(0, 3);
}

export function xepLoai(ds = []) {
  const n = ds.length; const dung = ds.reduce((x, y) => x + y, 0); const pt = n ? Math.round((dung / n) * 100) : 0;
  return { n, dung, pt, muc: n === 0 ? 'chua' : n < DU ? 'it' : pt >= 80 ? 'vung' : pt >= 60 ? 'can' : 'yeu' };
}
export const TEN_MUC = { chua: 'Chưa làm', it: 'Mới làm ít câu', vung: 'Nắm vững', can: 'Cần luyện thêm', yeu: 'Còn yếu' };

export function tongHop(d) {
  return Object.entries(MON).map(([mon, m]) => ({
    mon, ten: m.ten, diem: d.diem[mon] || [],
    mang: m.cd.filter((c) => !c.rieng).map((c) => ({ id: c.id, ten: c.ten, ...xepLoai(d.kq[`${mon}-${c.id}`]), sai: d.sai[`${mon}-${c.id}`] || [] })),
  }));
}
// Các mảng cần ôn, yếu nhất đứng trước
export const canOn = (d) => tongHop(d).flatMap((m) => m.mang.filter((x) => x.muc === 'yeu' || x.muc === 'can').map((x) => ({ ...x, mon: m.mon, tenMon: m.ten }))).sort((a, b) => a.pt - b.pt);

// Báo cáo dạng chữ để gửi qua Zalo, tin nhắn
export function vanBan(d, ngay = new Date()) {
  const dong = [`Kết quả ôn học kỳ 1 lớp 2${d.ten ? ` của ${d.ten}` : ''} (${ngay.toLocaleDateString('vi-VN')})`];
  const yeu = canOn(d);
  if (yeu.length) dong.push('', 'Cần ôn thêm:', ...yeu.map((x) => `- ${x.tenMon}, ${x.ten}: đúng ${x.dung}/${x.n} câu gần đây (${TEN_MUC[x.muc].toLowerCase()})`));
  for (const m of tongHop(d)) {
    dong.push('', `${m.ten}:`);
    if (m.diem.length) dong.push(`- Điểm đề tổng hợp gần đây: ${m.diem.slice(-5).join(', ')}`);
    const da = m.mang.filter((x) => x.n); const chua = m.mang.filter((x) => !x.n).map((x) => x.ten);
    da.forEach((x) => dong.push(`- ${x.ten}: ${x.dung}/${x.n}, ${TEN_MUC[x.muc].toLowerCase()}`));
    if (!da.length) dong.push('- Chưa làm bài nào'); else if (chua.length) dong.push(`- Chưa làm: ${chua.join('; ')}`);
  }
  const nghe = Object.values(d.nghe);
  if (nghe.length) dong.push('', 'Nghe viết chính tả:', ...nghe.map((x) => `- ${x.ten}: sai ${x.sai.length}/${x.tong} chữ${x.sai.length ? ` (${x.sai.join(', ')})` : ''}`));
  return dong.join('\n');
}
