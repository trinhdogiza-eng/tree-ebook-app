// Nhờ AI đọc ảnh bài chính tả. Máy chủ ở may-chu/cham-chinh-ta. Để trống địa chỉ thì trang chỉ có cách tự dò.
export const MAY_CHU = '';
const KHOA_MA = 'lop2-ma-cham';
export const docMa = () => { try { return localStorage.getItem(KHOA_MA) || ''; } catch { return ''; } };
export const ghiMa = (s) => { try { if (s) localStorage.setItem(KHOA_MA, s); else localStorage.removeItem(KHOA_MA); } catch { /* bỏ qua */ } };

// So chữ mẫu với chữ AI đọc được: 'dung', 'sai' hoặc 'ngo' (chưa rõ, để người dò quyết định)
// Dấu thanh tách riêng để "hoà" và "hòa" là một; khác mỗi chữ hoa, chữ thường thì để người dò xem vì viết tay dễ lẫn.
const DAU = /[\u0300\u0301\u0303\u0309\u0323]/g;
const sach = (s) => { const d = s.normalize('NFD').replace(/[.,!?:;\s]/g, ''); return d.replace(DAU, '').normalize('NFC') + (d.match(DAU) || []).join(''); };
export function soChu(mau, { viet, ro }) {
  const a = sach(mau); const b = sach(viet);
  if (!ro) return 'ngo';
  if (a === b) return 'dung';
  return a.toLowerCase() === b.toLowerCase() ? 'ngo' : 'sai';
}

// Thu nhỏ ảnh thành JPEG trước khi gửi: nhẹ hơn và bỏ luôn vị trí chụp ghi kèm trong ảnh
async function thuNho(diaChi) {
  const h = new Image(); h.src = diaChi; await h.decode();
  const ti = Math.min(1, 1568 / Math.max(h.naturalWidth, h.naturalHeight)); const c = document.createElement('canvas');
  c.width = Math.round(h.naturalWidth * ti); c.height = Math.round(h.naturalHeight * ti);
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(h, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.85).split(',')[1];
}

const LOI = { ma: 'Mã gia đình chưa đúng. Nhờ bố mẹ nhập lại.', 'qua-nhanh': 'Đang có nhiều bài quá. Em chờ một phút rồi thử lại nhé.', 'anh-lon': 'Ảnh lớn quá. Em chụp lại ảnh khác nhé.' };
export async function chamAnh(diaChi, bai, mayChu = MAY_CHU) {
  let r; let kq;
  try {
    const anh = await thuNho(diaChi);
    r = await fetch(mayChu, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Ma': docMa() }, body: JSON.stringify({ bai, anh }), signal: AbortSignal.timeout(120_000) });
    kq = await r.json();
  } catch { return { loi: 'Chưa chấm được. Em kiểm tra mạng rồi thử lại, hoặc tự dò bên dưới.' }; }
  if (r.status === 401) ghiMa('');
  if (!r.ok) return { loi: LOI[kq.loi] || 'AI đang bận. Em thử lại sau, hoặc tự dò bên dưới.', saiMa: r.status === 401 };
  if (!kq.doc_duoc) return { loi: 'AI chưa đọc được bài trong ảnh. Em chụp thẳng, đủ sáng, thấy cả bài rồi thử lại.' };
  return { chu: kq.chu };
}
