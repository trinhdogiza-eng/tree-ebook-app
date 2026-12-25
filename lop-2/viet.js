// Hai phần viết ra vở: nghe viết chính tả (chụp ảnh, tự dò lỗi) và viết đoạn văn.
import { BAI } from './nghe-viet.js';
import { DE_VAN } from './tieng-viet.js';
import { chamAnh, docMa, ghiMa, MAY_CHU, soChu } from './cham-anh.js';
import { $, $$, bongHoa, dau, dongDs, hien, LOA, phat } from './khung.js';

let anh = null; // địa chỉ tạm của ảnh bài viết; ảnh chỉ rời máy khi bấm "Nhờ AI chấm"

function dsNghe({ dl }) {
  const phu = (b) => { const k = dl.nghe[b.id]; return k ? `Lần trước sai ${k.sai.length}/${k.tong} chữ` : `${b.loi.split(' ').length} chữ`; };
  hien(`${dau('#/tv', 'Nghe viết chính tả')}<p class="dan">Em chuẩn bị vở và bút, rồi chọn một bài.</p><ul class="ds">${BAI.map((b) => dongDs(`#/nghe-viet/${b.id}`, LOA, b.ten, phu(b))).join('')}</ul>`, 'tv');
}

export function ngheViet(kho, id) {
  const b = BAI.find((x) => x.id === id);
  if (!b) { dsNghe(kho); return; }
  const { dl, luu } = kho; let cham = true;
  const khung = (buoc, than) => hien(`${dau('#/nghe-viet', b.ten, `<span class="dem">Bước ${buoc}/4</span>`)}<div class="nghe">${than}<p class="bao-loi" role="status"></p></div>`, 'tv');
  const nutLoa = (chu) => `<button type="button" class="loa" id="loa">${LOA}<span>${chu}</span></button>`;
  const doc = (tep, c) => phat(tep, c, $('#loa'), () => { const p = $('.bao-loi'); if (p) p.textContent = 'Chưa tải được giọng đọc. Em kiểm tra mạng rồi bấm nghe lại nhé.'; });

  function ngheCaBai() {
    khung(1, `<h2>Em nghe cả bài một lần, chưa viết vội</h2>${nutLoa('Nghe cả bài')}<button type="button" class="chinh" id="toi">Em bắt đầu viết</button>`);
    $('#loa').addEventListener('click', () => doc(b.id, false)); $('#toi').addEventListener('click', () => vietCum(0));
  }
  function vietCum(k) {
    const c = b.cum[k]; const cuoi = c.at(-1); const het = k === b.cum.length - 1;
    const nhac = [(k === 0 || b.cum[k - 1].endsWith('.')) && 'Đầu câu, em nhớ viết hoa.', c.slice(0, -1).includes(',') && 'Trong cụm này có dấu phẩy.', cuoi === ',' && 'Cuối cụm viết dấu phẩy.', cuoi === '.' && 'Cuối cụm viết dấu chấm.'].filter(Boolean).join(' ');
    khung(2, `<h2>Nghe từng cụm rồi viết vào vở</h2><p class="cum">Cụm ${k + 1}/${b.cum.length}</p>${nutLoa('Nghe lại')}<p class="nhac-dau">${nhac}</p>
      <label class="cham"><input type="checkbox" id="cham"${cham ? ' checked' : ''}> Đọc chậm</label>
      <div class="hai-nut"><button type="button" class="phu" id="truoc"${k ? '' : ' disabled'}>Cụm trước</button><button type="button" class="chinh" id="toi">${het ? 'Em viết xong' : 'Cụm tiếp'}</button></div>`);
    const nghe = () => doc(`${b.id}-${k + 1}`, cham);
    $('#loa').addEventListener('click', nghe); $('#cham').addEventListener('change', (e) => { cham = e.target.checked; nghe(); });
    $('#truoc').addEventListener('click', () => vietCum(k - 1)); $('#toi').addEventListener('click', () => (het ? chupAnh() : vietCum(k + 1)));
    nghe();
  }
  function chupAnh() {
    khung(3, `<h2>Nghe lại cả bài để soát lỗi, rồi chụp ảnh bài viết</h2>${nutLoa('Nghe cả bài')}
      <label class="chinh chup">Chụp hoặc chọn ảnh<input type="file" accept="image/*" id="anh"></label><button type="button" class="phu" id="khong">Dò bài không cần ảnh</button>
      <p class="rieng">${MAY_CHU ? 'Ảnh ở trên máy này, chỉ gửi cho AI khi em bấm Nhờ AI chấm.' : 'Ảnh chỉ mở trên máy này, không gửi đi đâu.'}</p>`);
    $('#loa').addEventListener('click', () => doc(b.id, false));
    $('#anh').addEventListener('change', (e) => { const t = e.target.files[0]; if (!t) return; if (anh) URL.revokeObjectURL(anh); anh = URL.createObjectURL(t); doLoi(true); });
    $('#khong').addEventListener('click', () => doLoi(false));
  }
  function doLoi(coAnh) {
    const chu = b.loi.split(' '); const sai = new Set();
    khung(4, `<h2>So bài viết với bài mẫu. Chữ nào em viết sai, chạm vào chữ đó</h2>${coAnh && MAY_CHU ? '<div class="ai" id="ai"></div>' : ''}
      <div class="do-bai${coAnh ? ' co-anh' : ''}">${coAnh ? '<div class="anh"><div class="cuon"><img alt="Ảnh bài viết của em"></div><button type="button" class="phu" id="phong">Phóng to</button></div>' : ''}
      <div class="mau"><h3>${b.ten}</h3><p>${chu.map((c, k) => `<button type="button" data-k="${k}" aria-pressed="false">${c}</button>`).join(' ')}</p></div></div>
      <p class="dem-loi" aria-live="polite">Chưa đánh dấu lỗi nào</p><button type="button" class="chinh" id="toi">Chấm xong</button>`);
    if (coAnh) {
      const h = $('.anh img'); h.addEventListener('error', () => { $('.bao-loi').textContent = 'Máy không mở được ảnh này. Em chọn ảnh khác hoặc dò trên vở nhé.'; }); h.src = anh;
      $('#phong').addEventListener('click', (e) => { e.target.textContent = $('.anh').classList.toggle('to') ? 'Thu nhỏ' : 'Phóng to'; });
    }
    const ve = () => { $$('.mau button').forEach((x) => x.setAttribute('aria-pressed', sai.has(+x.dataset.k))); $('.dem-loi').textContent = sai.size ? `Sai ${sai.size} chữ` : 'Chưa đánh dấu lỗi nào'; };
    $$('.mau button').forEach((x) => x.addEventListener('click', () => { const k = +x.dataset.k; if (!sai.delete(k)) sai.add(k); ve(); }));
    if (coAnh && MAY_CHU) nhoAi($('#ai'), chu, sai, ve);
    $('#toi').addEventListener('click', () => ketQua([...sai].sort((x, y) => x - y).map((k) => chu[k].replace(/[.,]/g, '')), chu.length));
  }
  // AI chỉ đánh dấu sẵn; bé và bố mẹ vẫn chạm để sửa trước khi bấm Chấm xong
  function nhoAi(o, chu, sai, ve) {
    const moi = (loi = '') => {
      o.innerHTML = `${docMa() ? '' : '<form><label for="ma">Mã gia đình (bố mẹ nhập một lần)</label><input id="ma" type="password" autocomplete="off" required></form>'}
        <button type="button" class="chinh" id="nho">Nhờ AI chấm</button><p class="rieng">Bấm nút này thì ảnh được gửi tới dịch vụ AI Claude để đọc chữ. Chỉ chụp trang vở, không để lộ mặt hay tên của em.</p><p class="bao-loi" role="alert"></p>`;
      o.querySelector('.bao-loi').textContent = loi;
      o.querySelector('form')?.addEventListener('submit', (e) => { e.preventDefault(); gui(); });
      $('#nho').addEventListener('click', gui);
    };
    const gui = async () => {
      const m = $('#ma');
      if (m) { if (!m.value.trim()) { m.focus(); return; } ghiMa(m.value.trim()); }
      o.innerHTML = '<p class="cho" role="status">AI đang đọc bài của em, chờ khoảng một phút nhé…</p>';
      const kq = await chamAnh(anh, b.id);
      if (!o.isConnected) return;
      if (kq.loi) { moi(kq.loi); return; }
      let ngo = 0; let loi = 0;
      kq.chu.forEach((c, k) => {
        const s = soChu(chu[k], c); if (s === 'dung') return;
        const x = $(`.mau button[data-k="${k}"]`); const ghi = document.createElement('small');
        ghi.textContent = c.viet ? `em viết: ${c.viet}` : s === 'sai' ? 'viết thiếu' : 'chưa rõ';
        x.append(ghi);
        if (s === 'sai') { sai.add(k); loi += 1; } else { x.classList.add('ngo'); ngo += 1; }
      });
      ve();
      o.innerHTML = '<p class="xong-ai" role="status"></p>';
      o.firstChild.textContent = `${loi ? `AI thấy ${loi} chữ sai, đã tô đỏ.` : 'AI không thấy chữ nào sai.'}${ngo ? ` Còn ${ngo} chữ viền vàng AI chưa chắc, em tự xem lại.` : ''} AI có thể nhầm: chữ nào chưa đúng, chạm vào để đổi.`;
    };
    moi();
  }
  function ketQua(sai, tong) {
    const h = sai.length <= 1 ? 3 : sai.length <= 4 ? 2 : 1;
    dl.nghe[b.id] = { ten: b.ten, sai, tong }; dl.hoa['tv-nghe'] = Math.max(dl.hoa['tv-nghe'] || 0, h); luu();
    const diem = String(Math.max(0, 10 - sai.length * 0.5)).replace('.', ',');
    hien(`${dau('#/nghe-viet', b.ten)}<div class="kq"><p class="diem-do"><b>${diem}</b><span>/10</span></p><p class="giua">${sai.length ? `Sai ${sai.length} chữ, mỗi chữ trừ nửa điểm.` : 'Em viết đúng cả bài!'}</p>${bongHoa(h, 'to')}
      ${sai.length ? `<h3>Em viết lại mỗi chữ này một dòng</h3><p class="chu-sai">${[...new Set(sai)].map((x) => `<span>${x}</span>`).join('')}</p>` : ''}
      <div class="nut"><a class="chinh" href="#/nghe-viet">Chọn bài khác</a><a class="phu" href="#/tv">Về Tiếng Việt</a></div></div>`, 'tv');
  }
  ngheCaBai();
}

export function vietDoan({ dl, luu }, i) {
  const d = DE_VAN[i];
  if (!d) {
    hien(`${dau('#/tv', 'Viết đoạn văn')}<p class="dan">Chọn một đề, viết 4 đến 5 câu vào vở.</p><ul class="ds">${DE_VAN.map((x, k) => dongDs(`#/viet-doan/${k}`, k + 1, x.ten, dl.van[k] ? 'Em đã viết' : 'Chưa viết')).join('')}</ul>`, 'tv');
    return;
  }
  const kt = ['Đầu câu viết hoa', 'Cuối câu có dấu chấm', 'Các câu nói về cùng một việc', 'Chữ viết sạch, dễ đọc'];
  hien(`${dau('#/viet-doan', 'Viết đoạn văn')}<div class="van"><h2>${d.ten}</h2><h3>Trả lời lần lượt, mỗi ý một câu</h3><ol>${d.goiY.map((x) => `<li>${x}</li>`).join('')}</ol>
    <h3>Viết xong, em tự kiểm tra</h3><ul>${kt.map((x) => `<li><label class="cham"><input type="checkbox"> ${x}</label></li>`).join('')}</ul>
    <details><summary>Xem một bài mẫu để tham khảo</summary><p>${d.mau}</p></details><button type="button" class="chinh" id="xong">Em viết xong rồi</button></div>`, 'tv');
  $('#xong').addEventListener('click', () => { dl.van[i] = 1; dl.hoa['tv-van'] = Math.min(3, Math.ceil(Object.keys(dl.van).length / 2)); luu(); location.hash = '#/viet-doan'; });
}
