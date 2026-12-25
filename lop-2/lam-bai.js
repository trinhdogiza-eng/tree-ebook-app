// Màn hình làm bài: ra câu hỏi, nhận câu trả lời, chấm và tổng kết.
import * as Toan from './toan.js';
import * as TV from './tieng-viet.js';
import { cham } from './chung.js';
import * as BC from './bao-cao.js';
import { $, $$, an, bongHoa, dau, hien, datPhim } from './khung.js';

export const NGUON = { toan: Toan, tv: TV };
const mayHoa = (dung, n) => { const t = dung / n; return t >= 0.9 ? 3 : t >= 0.7 ? 2 : t >= 0.5 ? 1 : 0; };
let baiDoc = Math.floor(Math.random() * TV.BAI_DOC.length);

// kho: { dl, luu }. sanCo: danh sách câu để làm lại (không tính vào báo cáo)
export function lamBai(kho, mon, id, sanCo) {
  const { dl, luu } = kho; const de = id === 'de'; const n = NGUON[mon];
  if (id === 'doc' && !sanCo) baiDoc = (baiDoc + 1) % TV.BAI_DOC.length;
  const ds = sanCo || (de ? n.deThi() : n.luot(id, baiDoc));
  const kq = []; let i = 0; let tl; let xong;
  const ten = de ? 'Đề tổng hợp' : n.CHU_DE.find((c) => c.id === id).ten;

  const oTraLoi = (c) => {
    const nut = (x, k, them = '') => `<button type="button" data-k="${k}"${them}>${x}</button>`;
    if (c.t === 'mc') {
      const ngan = c.opts.every((x) => x.replace(/&\w+;/g, '>').length < 9);
      return `<div class="lc${c.oHinh ? ' o-hinh' : ngan ? ' ngan' : ''}">${c.opts.map((x, k) => nut(x, k, c.oHinh ? ` aria-label="Hình ${k + 1}"` : '')).join('')}</div>`;
    }
    if (c.t === 'nhieu') return `<div class="lc nhieu">${c.opts.map((x, k) => nut(x, k, ' aria-pressed="false"')).join('')}</div>`;
    if (c.t === 'xep') return `<div class="dong" role="group" aria-label="Phần em đã xếp"></div><div class="kho">${c.opts.map((x, k) => nut(x, k)).join('')}</div>`;
    const phim = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((x) => `<button type="button" data-p="${x}">${x}</button>`).join('');
    return `<div class="nhap"><output class="o-so" aria-label="Số em nhập"></output>${c.dv ? `<span>${c.dv}</span>` : ''}</div><div class="phim">${phim}<button type="button" class="xoa-so" data-p="x">Xoá</button></div>`;
  };

  function ve() {
    const c = ds[i]; tl = c.t === 'mc' ? null : c.t === 'so' ? '' : []; xong = false;
    const b = c.doan === undefined ? null : TV.BAI_DOC[c.doan];
    const doan = b ? `<article class="doan${b.tho ? ' tho' : ''}"><h3>${b.ten}</h3>${b.doan.map((p) => `<p>${p.replaceAll('\n', '<br>')}</p>`).join('')}</article>` : '';
    const vach = (k) => (k < i ? (de ? 'da' : kq[k].dung ? 'dung' : 'sai') : k === i ? 'nay' : '');
    hien(`${dau(`#/${mon}`, ten, `<span class="dem">Câu ${i + 1}/${ds.length}</span>`)}
      <div class="tien" aria-hidden="true">${ds.map((_, k) => `<i class="${vach(k)}"></i>`).join('')}</div>
      <div class="bai${b ? ' co-doan' : ''}">${doan}<section class="cau"><h2${c.dai ? ' class="dai"' : ''}>${c.q}</h2>${c.hinh ? `<div class="hinh-ve">${c.hinh}</div>` : ''}${oTraLoi(c)}</section></div>
      <footer class="duoi"><div class="loi" aria-live="polite"></div><button type="button" class="chinh" id="tiep" disabled>${!de ? 'Kiểm tra' : i === ds.length - 1 ? 'Nộp bài' : 'Câu tiếp'}</button></footer>`, `lam ${mon}`);
    $('#tiep').addEventListener('click', bamTiep);
    $$('.lc button').forEach((x) => x.addEventListener('click', () => chonO(c, +x.dataset.k)));
    $$('.kho button').forEach((x) => x.addEventListener('click', () => { if (!xong) { tl.push(+x.dataset.k); veXep(c); } }));
    $$('.phim button').forEach((x) => x.addEventListener('click', () => bamSo(x.dataset.p)));
    if (!de && c.t === 'mc') $('#tiep').hidden = true; // chọn 1 đáp án thì chấm ngay khi chạm
  }
  const capNhat = () => { const c = ds[i]; $('#tiep').disabled = !(c.t === 'mc' ? tl !== null : c.t === 'xep' ? tl.length === c.opts.length : tl.length > 0); };
  function bamSo(p) {
    if (xong || ds[i].t !== 'so') return;
    if (p === 'x') tl = tl.slice(0, -1); else if (tl.length < 3) tl = String(Number(tl + p));
    $('.o-so').textContent = tl; capNhat();
  }
  function chonO(c, k) {
    if (xong) return;
    if (c.t === 'nhieu') {
      tl = tl.includes(k) ? tl.filter((x) => x !== k) : [...tl, k];
      $$('.lc button').forEach((b) => b.setAttribute('aria-pressed', tl.includes(+b.dataset.k)));
    } else {
      tl = k;
      if (!de) { traLoi(); return; }
      $$('.lc button').forEach((b) => b.classList.toggle('chon', +b.dataset.k === k));
    }
    capNhat();
  }
  function veXep(c) {
    $('.dong').innerHTML = tl.map((k, v) => `<button type="button" data-v="${v}">${c.opts[k]}</button>`).join('');
    $$('.dong button').forEach((b) => b.addEventListener('click', () => { if (!xong) { tl.splice(+b.dataset.v, 1); veXep(c); } }));
    $$('.kho button').forEach((b) => { b.disabled = tl.includes(+b.dataset.k); });
    capNhat();
  }
  function traLoi() {
    const c = ds[i]; const dung = cham(c, tl); xong = true;
    kq.push({ c, tl, dung });
    if (!sanCo) { BC.ghiCau(dl, mon, c.cd || id, c, tl, dung); luu(); }
    if (de) return;
    const chonDung = c.t === 'mc' ? [c.a] : c.a; const daChon = c.t === 'mc' ? [tl] : tl;
    $$('.lc button').forEach((b) => { const k = +b.dataset.k; b.disabled = true; b.classList.toggle('dung', chonDung.includes(k)); b.classList.toggle('sai', daChon.includes(k) && !chonDung.includes(k)); });
    const mau = dung ? 'dung' : 'sai';
    if (c.t === 'xep') { $('.dong').classList.add(mau); $('.kho').hidden = true; }
    if (c.t === 'so') { $('.nhap').classList.add(mau); $('.phim').hidden = true; }
    $('.duoi').classList.add(mau);
    const loi = dung ? ['Đúng rồi!', 'Giỏi lắm!', 'Chính xác!'][i % 3] : `Chưa đúng.${c.oHinh ? '' : ` Đáp án: ${an(BC.chuDapAn(c))}`}`;
    $('.loi').innerHTML = `<b>${loi}</b><p>${c.vi}</p>`;
    const t = $('#tiep'); t.hidden = false; t.disabled = false; t.textContent = i === ds.length - 1 ? 'Xem kết quả' : 'Câu tiếp'; t.focus({ preventScroll: true });
  }
  function bamTiep() {
    if (!xong) { traLoi(); if (!de) return; }
    i += 1;
    if (i < ds.length) ve(); else ketQua();
  }
  function ketQua() {
    datPhim(null);
    const sai = kq.filter((x) => !x.dung); const dung = ds.length - sai.length; const h = mayHoa(dung, ds.length);
    if (!sanCo) {
      if (de) dl.diem[mon] = [...dl.diem[mon], dung].slice(-20); else { const k = `${mon}-${id}`; dl.hoa[k] = Math.max(dl.hoa[k] || 0, h); }
      luu();
    }
    const loi = ['Mình cùng ôn lại nhé', 'Em cố thêm chút nữa nhé', 'Em làm tốt lắm', 'Xuất sắc'][h];
    const xemLai = ({ c, tl: t }) => `<li>${c.doan === undefined ? '' : `<small>Bài “${TV.BAI_DOC[c.doan].ten}”</small>`}<p>${c.q}</p>${c.hinh || ''}${c.oHinh ? `<div class="dap">Hình đúng: ${c.opts[c.a]}</div>` : `<p class="tl">Em trả lời: <s>${an(BC.chuTraLoi(c, t))}</s></p><p class="dap">Đáp án: <b>${an(BC.chuDapAn(c))}</b></p>`}<p class="vi">${c.vi}</p></li>`;
    hien(`${dau(`#/${mon}`, ten)}<div class="kq"><p class="diem-do"><b>${dung}</b><span>/${ds.length}</span></p><h2></h2>${bongHoa(h, 'to')}
      ${sai.length ? `<h3>Xem lại câu chưa đúng</h3><ol class="xem-lai">${sai.map(xemLai).join('')}</ol>` : ''}
      <div class="nut">${sai.length ? '<button type="button" class="chinh" id="lai-sai">Làm lại câu sai</button>' : ''}<button type="button" class="${sai.length ? 'phu' : 'chinh'}" id="lai">${de ? 'Làm đề khác' : id === 'doc' ? 'Đọc bài khác' : 'Làm lượt mới'}</button><a class="phu" href="#/${mon}">Chọn mảng khác</a></div></div>`, mon);
    $('.kq h2').textContent = `${loi}${dl.ten ? `, ${dl.ten}` : ''}!`;
    $('#lai').addEventListener('click', () => lamBai(kho, mon, id));
    $('#lai-sai')?.addEventListener('click', () => lamBai(kho, mon, id, sai.map((x) => x.c)));
  }
  datPhim((e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^\d$/.test(e.key)) bamSo(e.key);
    else if (e.key === 'Backspace') bamSo('x');
    else if (e.key === 'Enter' && !document.activeElement?.closest('button, a') && !$('#tiep').disabled) bamTiep();
  });
  ve();
}
